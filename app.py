"""Boxspine : suivi local d'une collection de jeux vidéo.

Tout est stocké dans DATA_DIR : boxspine.db (SQLite), jaquettes/, avatars/ et igdb.json (clé IGDB).
Seules sorties vers Internet : IGDB et Wikipédia (titres cherchés), UPCitemdb (codes-barres cherchés),
GitHub (dernière version sortie, une fois par jour, si le réglage est actif).
Les photos de consoles et d'accessoires (static/materiel) sont fournies avec l'appli.

Mot de passe oublié : python3 app.py sans-mot-de-passe "Nom du profil"
Forgotten password:   python3 app.py reset-password "Profile name"

Les textes sont en français dans le code ; static/langue-en.js donne leur traduction, faite par le navigateur.
"""
import base64
import binascii
import csv
import hashlib
import hmac
import io
import ipaddress
import json
import mimetypes
import os
import re
import secrets
import shutil
import socket
import sqlite3
import sys
import tempfile
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
import uuid
import zipfile
import zlib
from contextlib import contextmanager
from datetime import datetime, timedelta, timezone
from http.cookies import CookieError, SimpleCookie
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from PIL import Image, ImageOps

import liste
from liste import normal

try:
    import zxingcpp
except ImportError:  # l'appli marche sans, la lecture sur photo est juste indisponible
    zxingcpp = None

VERSION = "1.3.0"  # le numéro de l'étiquette git, sans le v
RELEASES = "https://api.github.com/repos/Ruddy942/Boxspine/releases/latest"
DATA = Path(os.environ.get("DATA_DIR", "/data"))
HOST = os.environ.get("HOST", "0.0.0.0")
PORT = int(os.environ.get("PORT", "8090"))
STATIC = Path(__file__).parent / "static"
COVERS = DATA / "jaquettes"
AVATARS = DATA / "avatars"
IGDB_FILE = DATA / "igdb.json"
# Le premier choix de chaque liste est celui de départ
TRADUCTIONS = {p.stem[7:]: json.loads("{" + p.read_text(encoding="utf-8").split("{", 1)[1].rstrip("; \n")) for p in STATIC.glob("langue-*.js")}
LOOKS = {"theme": ("sombre", "noir", "clair", "playstation", "xbox", "nintendo"),
         "boutons": ("neutre", "auto", "playstation", "xbox", "nintendo"),
         "langue": ("", "fr", *TRADUCTIONS),  # vide : celle du navigateur
         "monnaie": ("", "EUR", "USD", "GBP", "CAD", "AUD", "CHF", "JPY"),
         "nouveautes": ("oui", "non")}  # prévenir quand une nouvelle version sort
LANGUAGES = LOOKS["langue"][1:]
MAX_BODY = 25 * 1024 * 1024
Image.MAX_IMAGE_PIXELS = 80_000_000

# (nom, abrégé, id IGDB)
PLATFORMS = [
    ("PlayStation 5", "PS5", 167), ("PlayStation 4", "PS4", 48), ("PlayStation 3", "PS3", 9),
    ("PlayStation 2", "PS2", 8), ("PlayStation", "PS1", 7), ("PS Vita", "Vita", 46), ("PSP", "PSP", 38),
    ("Nintendo Switch 2", "Switch 2", 508), ("Nintendo Switch", "Switch", 130), ("Wii U", "Wii U", 41),
    ("Wii", "Wii", 5), ("GameCube", "GameCube", 21), ("Nintendo 64", "N64", 4),
    ("Super Nintendo", "SNES", 19), ("NES", "NES", 18), ("Nintendo 3DS", "3DS", 37),
    ("Nintendo DS", "DS", 20), ("Game Boy Advance", "GBA", 24), ("Game Boy Color", "GBC", 22),
    ("Game Boy", "GB", 33), ("Xbox Series X|S", "Series X|S", 169), ("Xbox One", "Xbox One", 49),
    ("Xbox 360", "Xbox 360", 12), ("Xbox", "Xbox", 11), ("Dreamcast", "Dreamcast", 23),
    ("Saturn", "Saturn", 32), ("Mega Drive", "Mega Drive", 29), ("Master System", "Master Sys.", 64),
    ("Game Gear", "Game Gear", 35), ("PC", "PC", 6),
]

SCHEMA = """
CREATE TABLE IF NOT EXISTS consoles (
  id INTEGER PRIMARY KEY, nom TEXT NOT NULL UNIQUE COLLATE NOCASE, court TEXT NOT NULL,
  igdb INTEGER, ajoutee INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS objets (
  id INTEGER PRIMARY KEY,
  type TEXT NOT NULL DEFAULT 'jeu', titre TEXT NOT NULL,
  console_id INTEGER NOT NULL REFERENCES consoles(id),
  liste TEXT NOT NULL DEFAULT 'collection', format TEXT NOT NULL DEFAULT 'physique',
  boite INTEGER NOT NULL DEFAULT 1, notice INTEGER NOT NULL DEFAULT 0,
  etat TEXT NOT NULL DEFAULT '', edition TEXT NOT NULL DEFAULT '', code_barres TEXT NOT NULL DEFAULT '',
  prix REAL, date_achat TEXT NOT NULL DEFAULT '', avancement TEXT NOT NULL DEFAULT 'a_faire', note INTEGER,
  prete_a TEXT NOT NULL DEFAULT '', prete_le TEXT NOT NULL DEFAULT '',
  annee INTEGER, genre TEXT NOT NULL DEFAULT '', developpeur TEXT NOT NULL DEFAULT '', editeur TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '', jaquette TEXT NOT NULL DEFAULT '', ajoute_le TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS profils (
  id INTEGER PRIMARY KEY AUTOINCREMENT, nom TEXT NOT NULL UNIQUE COLLATE NOCASE,
  avatar TEXT NOT NULL, mdp TEXT NOT NULL DEFAULT '', apparence TEXT NOT NULL DEFAULT '{}');
CREATE TABLE IF NOT EXISTS sessions (
  jeton TEXT PRIMARY KEY, profil INTEGER NOT NULL REFERENCES profils(id) ON DELETE CASCADE, vu_le TEXT NOT NULL);
"""

CHOICES = {
    "type": {"jeu", "console", "accessoire"},
    "liste": {"collection", "envie"},
    "format": {"physique", "numerique"},
    "etat": {"", "neuf", "tres_bon", "bon", "moyen", "abime"},
    "avancement": {"a_faire", "en_cours", "fini", "abandonne"},
}
TEXTS = {"titre": 200, "edition": 100, "code_barres": 20, "prete_a": 80, "genre": 200,
         "developpeur": 150, "editeur": 150, "notes": 5000, "licence": 80, "etiquettes": 200}
DATES = ("date_achat", "prete_le", "fini_le")
FIELDS = [*CHOICES, *TEXTS, *DATES, "console_id", "boite", "notice", "hs", "prix", "note", "annee", "quantite", "duree"]
FIELD_NAMES = {"quantite": "Nombre", "duree": "Durée", "prix": "Prix payé", "note": "Note", "annee": "Année de sortie", "console_id": "Console"}
# Remplis par l'appli pour la page de présentation (images : liste JSON de fichiers)
PRESENTATION = {"igdb_id": "INTEGER", "modele": "TEXT NOT NULL DEFAULT ''", "resume": "TEXT NOT NULL DEFAULT ''",
                "resume_url": "TEXT NOT NULL DEFAULT ''", "images": "TEXT NOT NULL DEFAULT '[]'", "fiche_le": "TEXT NOT NULL DEFAULT ''",
                "resume_langue": "TEXT NOT NULL DEFAULT 'fr'",
                "duree_le": "TEXT NOT NULL DEFAULT ''"}  # duree_le : date à laquelle IGDB a été interrogé


class Refus(Exception):
    """Erreur à montrer à l'utilisateur. Le navigateur traduit le message, puis y met les valeurs."""

    def __init__(self, message, code=400, **values):
        super().__init__(message.format(**values) if values else message)
        self.code = code
        self.details = {"modele": message, "valeurs": values} if values else {}


# ------------------------------------------------------------------ base de données
@contextmanager
def base():
    con = sqlite3.connect(DATA / "boxspine.db", timeout=15)
    con.row_factory = sqlite3.Row
    con.execute("PRAGMA foreign_keys=ON")
    try:
        with con:
            yield con
    finally:
        con.close()


def prepare():
    COVERS.mkdir(parents=True, exist_ok=True)
    AVATARS.mkdir(exist_ok=True)
    with base() as con:
        con.execute("PRAGMA journal_mode=WAL")
        con.executescript(SCHEMA)
        present = {r["name"] for r in con.execute("PRAGMA table_info(objets)")}
        for name, kind in {**PRESENTATION, "licence": "TEXT NOT NULL DEFAULT ''",
                           "etiquettes": "TEXT NOT NULL DEFAULT ''",
                           "quantite": "INTEGER NOT NULL DEFAULT 1", "duree": "REAL",
                           "hs": "INTEGER NOT NULL DEFAULT 0", "profil": "INTEGER NOT NULL DEFAULT 1",
                           "fini_le": "TEXT NOT NULL DEFAULT ''"}.items():
            if name not in present:
                con.execute(f"ALTER TABLE objets ADD COLUMN {name} {kind}")
        con.executemany("INSERT OR IGNORE INTO consoles(nom, court, igdb) VALUES (?,?,?)", PLATFORMS)
        con.execute("CREATE INDEX IF NOT EXISTS objets_profil ON objets(profil)")
        if not con.execute("SELECT 1 FROM profils").fetchone():
            con.execute("INSERT INTO profils(id, nom, avatar) VALUES (1, 'Player 1', 'manette:0')")
        con.execute("DELETE FROM sessions WHERE vu_le < ?", (f"{datetime.now(timezone.utc) - timedelta(days=SESSION_DAYS):%Y-%m-%d}",))


# ------------------------------------------------------------------ profils
SESSION_DAYS = 365
AVATAR = re.compile(r"[a-z]{2,12}:[0-7]")
PHOTO = re.compile(r"photo-[0-9a-f]{20}\.jpg")
actuel = threading.local()  # chaque requête a son propre fil : le profil qui la fait y est noté
essais, essais_lock, calculs = {}, threading.Lock(), threading.Semaphore(2)


def moi():
    """Le profil de la requête en cours. Tout ce qui lit ou écrit une collection passe par ici."""
    if not getattr(actuel, "id", None):
        raise Refus("Choisis ton profil.", 401)
    return actuel.id


def public(profile):
    return {"id": profile["id"], "nom": profile["nom"], "avatar": profile["avatar"], "protege": bool(profile["mdp"])}


def profiles():
    with base() as con:
        return [public(p) for p in con.execute("SELECT * FROM profils ORDER BY id")]


def get_profile(con, profile_id):
    profile = con.execute("SELECT * FROM profils WHERE id=?", (profile_id,)).fetchone()
    if not profile:
        raise Refus("Ce profil n'existe plus.", 404)
    return profile


def derive(password, salt):
    with calculs:  # volontairement lourd, donc jamais trop à la fois
        return hashlib.scrypt(password.encode(), salt=salt, n=2**14, r=8, p=1).hex()


def seal(password):
    if not password:
        return ""
    if not 4 <= len(password) <= 200:
        raise Refus("Le mot de passe doit avoir au moins 4 caractères.")
    salt = secrets.token_bytes(16)
    return f"{salt.hex()}${derive(password, salt)}"


def check_password(profile, password, ip):
    """Refuse si le mot de passe est faux. Après 5 erreurs, il faut attendre une minute."""
    if not profile["mdp"]:
        return
    key = (ip, profile["id"])
    with essais_lock:
        count, last = essais.get(key, (0, 0))
        if time.time() - last > 60:
            count = 0
        if count >= 5:
            raise Refus("Trop d'essais. Attends une minute.", 429)
        if len(essais) > 1000:
            essais.clear()
        essais[key] = (count + 1, time.time())
    salt, wanted = profile["mdp"].split("$")
    if not hmac.compare_digest(derive(str(password or "")[:200], bytes.fromhex(salt)), wanted):
        raise Refus("Mot de passe incorrect.", 403)
    with essais_lock:
        essais.pop(key, None)


def digest(token):
    return hashlib.sha256(token.encode()).hexdigest()


def open_session(h, profile_id):
    """Remplace la session du navigateur par une nouvelle, pour ce profil."""
    token = secrets.token_urlsafe(32)
    with base() as con:
        con.execute("DELETE FROM sessions WHERE jeton=?", (digest(h.token()),))
        con.execute("INSERT INTO sessions VALUES (?,?,?)", (digest(token), profile_id, f"{datetime.now(timezone.utc):%Y-%m-%d}"))
    h.cookie = f"boxspine={token}; Max-Age={SESSION_DAYS * 86400}; Path=/; HttpOnly; SameSite=Strict"


def close_session(h):
    with base() as con:
        con.execute("DELETE FROM sessions WHERE jeton=?", (digest(h.token()),))
    h.cookie = "boxspine=; Max-Age=0; Path=/; HttpOnly; SameSite=Strict"
    return {"ok": True}


def identify(h):
    """Le profil de la session. Sans session : le seul profil, s'il n'a pas de mot de passe."""
    today = f"{datetime.now(timezone.utc):%Y-%m-%d}"
    with base() as con:
        if token := h.token():
            found = con.execute("SELECT * FROM sessions WHERE jeton=?", (digest(token),)).fetchone()
            if found:
                if found["vu_le"] != today:
                    con.execute("UPDATE sessions SET vu_le=? WHERE jeton=?", (today, found["jeton"]))
                return found["profil"]
        rows = con.execute("SELECT id, mdp FROM profils LIMIT 2").fetchall()
    return rows[0]["id"] if len(rows) == 1 and not rows[0]["mdp"] else None


def login(h):
    data = h.json()
    with base() as con:
        profile = get_profile(con, data.get("profil"))
    check_password(profile, data.get("mdp"), h.client_address[0])
    open_session(h, profile["id"])
    return public(profile)


def profile_fields(data):
    out = {}
    if "nom" in data:
        out["nom"] = re.sub(r"\s+", " ", str(data["nom"] or "")).strip()[:30]
        if not out["nom"]:
            raise Refus("Il manque le nom du profil.")
    if "avatar" in data:
        if not AVATAR.fullmatch(str(data["avatar"])):
            raise Refus("Avatar inconnu.")
        out["avatar"] = data["avatar"]
    return out


def add_profile(h):
    data = h.json()
    fields = {"avatar": "manette:0", **profile_fields({"nom": "", **data}), "mdp": seal(str(data.get("mdp") or ""))}
    try:
        with base() as con:
            if con.execute("SELECT COUNT(*) FROM profils").fetchone()[0] >= 20:
                raise Refus("20 profils au maximum.")
            new = con.execute("INSERT INTO profils(nom, avatar, mdp) VALUES (:nom, :avatar, :mdp)", fields).lastrowid
            profile = public(get_profile(con, new))
    except sqlite3.IntegrityError:
        raise Refus("Ce nom est déjà pris.") from None
    if len(profiles()) == 2:  # à deux, il faut désormais choisir : ce navigateur garde le profil qu'il avait
        open_session(h, moi())
    return profile


def edit_profile(fields):
    try:
        with base() as con:
            old = get_profile(con, moi())
            if fields:
                con.execute(f"UPDATE profils SET {','.join(f'{k}=?' for k in fields)} WHERE id=?", [*fields.values(), moi()])
            profile = public(get_profile(con, moi()))
    except sqlite3.IntegrityError:
        raise Refus("Ce nom est déjà pris.") from None
    if old["avatar"] != profile["avatar"]:
        remove_avatar(old["avatar"])
    return profile


def remove_avatar(name):
    if PHOTO.fullmatch(name):
        (AVATARS / name).unlink(missing_ok=True)


def profile_photo(raw):
    image = open_image(raw).convert("RGBA")
    image = ImageOps.fit(Image.alpha_composite(Image.new("RGBA", image.size, "white"), image).convert("RGB"), (320, 320))
    name = f"photo-{secrets.token_hex(10)}.jpg"
    image.save(AVATARS / name, "JPEG", quality=88, optimize=True)
    try:
        return edit_profile({"avatar": name})
    except Exception:
        remove_avatar(name)
        raise


def change_password(h):
    """Met, change ou enlève (nouveau vide) le mot de passe. Les autres appareils doivent se reconnecter."""
    data = h.json()
    with base() as con:
        profile = get_profile(con, moi())
    check_password(profile, data.get("ancien"), h.client_address[0])
    sealed = seal(str(data.get("nouveau") or ""))
    with base() as con:
        con.execute("UPDATE profils SET mdp=? WHERE id=?", (sealed, profile["id"]))
        con.execute("DELETE FROM sessions WHERE profil=?", (profile["id"],))
    open_session(h, profile["id"])
    return {**public(profile), "protege": bool(sealed)}


def delete_profile(h):
    """Supprime le profil en cours avec toute sa collection."""
    data = h.json()
    with base() as con:
        profile = get_profile(con, moi())
    check_password(profile, data.get("mdp"), h.client_address[0])
    with presentation_lock, base() as con:
        con.execute("BEGIN IMMEDIATE")
        if con.execute("SELECT COUNT(*) FROM profils").fetchone()[0] < 2:
            raise Refus("C'est le seul profil : il ne peut pas être supprimé.")
        files = [n for r in con.execute("SELECT jaquette, images FROM objets WHERE profil=?", (profile["id"],)) for n in [r["jaquette"], *json.loads(r["images"])]]
        con.execute("DELETE FROM objets WHERE profil=?", (profile["id"],))
        con.execute("DELETE FROM profils WHERE id=?", (profile["id"],))
    for name in files:
        remove_file(name)
    remove_avatar(profile["avatar"])
    return close_session(h)


def stats_for(h):
    """Les chiffres pour un tableau de bord : ceux du profil demandé (?profil=Nom), sinon du premier.
    Un profil protégé demande son nom et son mot de passe (authentification HTTP « Basic »)."""
    name, password = h.arg("profil"), None
    kind, _, code = h.headers.get("Authorization", "").partition(" ")
    if kind.lower() == "basic":
        try:
            name, _, password = base64.b64decode(code, validate=True).decode().partition(":")
        except (binascii.Error, UnicodeDecodeError):
            raise Refus("Mot de passe incorrect.", 403) from None
    with base() as con:
        if name:
            profile = con.execute("SELECT * FROM profils WHERE nom=?", (name,)).fetchone()
        else:
            profile = con.execute("SELECT * FROM profils ORDER BY id=? DESC, id", (getattr(actuel, "id", None) or 0,)).fetchone()
    if not profile:
        raise Refus("Ce profil n'existe pas.", 404)
    if profile["id"] != getattr(actuel, "id", None):
        check_password(profile, password, h.client_address[0])
    actuel.id = profile["id"]
    return stats()



def clean(data):
    """Valide les champs reçus et ne garde que ceux qui existent."""
    out = {}
    for key, allowed in CHOICES.items():
        if key in data:
            if data[key] not in allowed:
                raise Refus("Valeur inconnue pour « {champ} ».", champ=key)
            out[key] = data[key]
    for key, size in TEXTS.items():
        if key in data:
            out[key] = str(data[key] or "").strip()[:size]
    if "genre" in out:  # toujours enregistrés en français, l'écran les traduit
        out["genre"] = ", ".join(GENRE_NAMES.get(normal(g), g.strip()) for g in out["genre"].split(",") if g.strip())
    if "etiquettes" in out:  # séparées par des virgules, sans doublon
        uniques = {e.strip().lower(): e.strip() for e in reversed(out["etiquettes"].split(",")) if e.strip()}
        out["etiquettes"] = ", ".join(reversed(list(uniques.values())))
    for key in DATES:
        if key in data:
            value = str(data[key] or "")
            if value:
                try:
                    datetime.strptime(value, "%Y-%m-%d")
                except ValueError:
                    raise Refus("Date invalide.") from None
            out[key] = value
    for key in ("boite", "notice", "hs"):
        if key in data:
            out[key] = int(bool(data[key]))
    for key, low, high, kind in (("quantite", 1, 99, int), ("duree", 0.1, 5000, float), ("prix", 0, 1_000_000, float), ("note", 0, 10, int),
                                 ("annee", 1950, 2100, int), ("console_id", 1, 10**9, int), ("igdb_id", 1, 10**9, int)):
        if key in data:
            if data[key] in (None, ""):
                out[key] = 1 if key == "quantite" else None
                continue
            try:
                out[key] = kind(data[key])
            except (TypeError, ValueError, OverflowError):
                raise Refus("Nombre invalide pour « {champ} ».", champ=FIELD_NAMES.get(key, key)) from None
            if not low <= out[key] <= high:
                raise Refus("« {champ} » doit être entre {min} et {max}.", champ=FIELD_NAMES.get(key, key), min=low, max=high)
    if "modele" in data:
        out["modele"] = data["modele"] if data["modele"] in MODELS else ""
    if "titre" in out and not out["titre"]:
        raise Refus("Il manque le titre.")
    if "console_id" in out:
        with base() as con:
            if not con.execute("SELECT 1 FROM consoles WHERE id=?", (out["console_id"],)).fetchone():
                raise Refus("Choisis une console.")
    return out


def get_item(con, item_id):
    row = con.execute("SELECT * FROM objets WHERE id=? AND profil=?", (item_id, moi())).fetchone()
    if not row:
        raise Refus("Cet élément n'existe plus.", 404)
    return without_profile(row)


def without_profile(row):
    return {k: row[k] for k in row.keys() if k != "profil"}


def retirer_envies(con, item_id):
    """Ce qui entre dans la collection quitte la liste d'envies : même titre (ou même fiche IGDB), même console."""
    neuf = get_item(con, item_id)
    if neuf["liste"] != "collection":
        return []
    titre = lambda t: re.sub(r"[^a-z0-9]", "", normal(t))
    envies = [dict(r) for r in con.execute("SELECT * FROM objets WHERE profil=? AND liste='envie' AND type=? AND console_id=?",
                                           (moi(), neuf["type"], neuf["console_id"]))
              if titre(r["titre"]) == titre(neuf["titre"]) or (neuf["igdb_id"] and r["igdb_id"] == neuf["igdb_id"])]
    for envie in envies:
        # La jaquette, les notes et les étiquettes de l'envie suivent le jeu s'il n'en a pas
        repris = {k: envie[k] for k in ("jaquette", "notes", "etiquettes") if envie[k] and not neuf[k]}
        if repris:
            con.execute(f"UPDATE objets SET {','.join(f'{k}=?' for k in repris)} WHERE id=?", [*repris.values(), item_id])
            neuf.update(repris)
        con.execute("DELETE FROM objets WHERE id=?", (envie["id"],))
        for name in [envie["jaquette"] if envie["jaquette"] != neuf["jaquette"] else "", *json.loads(envie["images"] or "[]")]:
            remove_file(name)
    return [e["id"] for e in envies]


def save_item(data, item_id=None):
    fields = clean(data)
    retirees = []
    with base() as con:
        if item_id is None:
            if not fields.get("titre") or not fields.get("console_id"):
                raise Refus("Il manque le titre ou la console.")
            fields["ajoute_le"], fields["profil"] = datetime.now(timezone.utc).isoformat(timespec="seconds"), moi()
            names = ",".join(fields)
            cur = con.execute(f"INSERT INTO objets({names}) VALUES ({','.join('?' * len(fields))})", list(fields.values()))
            item_id = cur.lastrowid
            retirees = retirer_envies(con, item_id)
        else:
            old = get_item(con, item_id)
            if any(k in fields and fields[k] != old[k] for k in ("titre", "console_id", "type", "igdb_id", "modele")):
                fields["fiche_le"] = ""  # la présentation sera refaite à la prochaine ouverture
            if "igdb_id" in fields and fields["igdb_id"] != old["igdb_id"]:
                fields["duree_le"] = ""
            if fields.get("avancement", old["avancement"]) != "fini":
                fields["fini_le"] = ""
            elif old["avancement"] != "fini" and not fields.get("fini_le"):
                fields["fini_le"] = f"{datetime.now():%Y-%m-%d}"
            if fields:
                con.execute(f"UPDATE objets SET {','.join(f'{k}=?' for k in fields)} WHERE id=?", [*fields.values(), item_id])
        item = get_item(con, item_id)
    if item["igdb_id"] and item["duree"] is None and not item["duree_le"]:
        threading.Thread(target=fill_durations, daemon=True).start()
    return {**item, "envies_retirees": retirees} if retirees else item


def delete_item(item_id):
    with base() as con:
        item = get_item(con, item_id)
        con.execute("DELETE FROM objets WHERE id=?", (item_id,))
    for name in [item["jaquette"], *json.loads(item["images"])]:
        remove_file(name)
    return {"ok": True}


def stats():
    with base() as con:
        one = lambda sql: con.execute(sql).fetchone()[0]
        owned = f"FROM objets WHERE profil={int(moi())} AND liste='collection'"
        by = {r["court"]: r["n"] for r in con.execute(
            "SELECT c.court, COUNT(*) n FROM objets o JOIN consoles c ON c.id=o.console_id "
            "WHERE o.profil=? AND o.liste='collection' AND o.type='jeu' GROUP BY c.id", (moi(),))}
        return {
            "jeux": one(f"SELECT COUNT(*) {owned} AND type='jeu'"),
            "materiel": one(f"SELECT COALESCE(SUM(quantite),0) {owned} AND type<>'jeu'"),
            **{f"{kind}s": one(f"SELECT COALESCE(SUM(quantite),0) {owned} AND type='{kind}'") for kind in ("console", "accessoire")},
            "ps5": by.get("PS5", 0), "ps4": by.get("PS4", 0), "ps3": by.get("PS3", 0),
            "envies": one(f"SELECT COUNT(*) FROM objets WHERE profil={int(moi())} AND liste='envie'"),
            "pretes": one(f"SELECT COUNT(*) {owned} AND prete_a<>''"),
            "depense": round(one(f"SELECT COALESCE(SUM(prix),0) {owned}"), 2),
        }


EXPORT_EN = {
    "titre": "Title", "console": "Console", "type": "Type", "liste": "List", "format": "Format", "etat": "Condition", "avancement": "Status",
    "edition": "Edition", "code_barres": "Barcode", "prete_a": "Lent to", "genre": "Genre", "developpeur": "Developer", "editeur": "Publisher",
    "notes": "Notes", "licence": "Series", "etiquettes": "Tags", "date_achat": "Purchase date", "prete_le": "Lent on", "fini_le": "Date finished", "boite": "Box",
    "notice": "Manual", "hs": "Broken", "prix": "Price", "note": "Rating", "annee": "Year", "quantite": "Quantity", "duree": "Hours", "ajoute_le": "Added on",
}
VALUES_EN = {
    "type": {"jeu": "Game", "accessoire": "Accessory"}, "liste": {"envie": "Wishlist"}, "format": {"physique": "Physical", "numerique": "Digital"},
    "etat": {"neuf": "New", "tres_bon": "Very good", "bon": "Good", "moyen": "Fair", "abime": "Poor"},
    "avancement": {"a_faire": "To play", "en_cours": "Playing", "fini": "Finished", "abandonne": "Dropped"},
}


def export_csv(language=""):
    """La liste pour un tableur, qui se réimporte telle quelle."""
    english = language == "en"
    columns = ["titre", "console", *[f for f in FIELDS if f not in ("titre", "console_id")], "ajoute_le"]
    out = io.StringIO()
    writer = csv.writer(out, delimiter="," if english else ";")
    writer.writerow([EXPORT_EN[c] for c in columns] if english else columns)
    with base() as con:
        for row in con.execute("SELECT o.*, c.nom console FROM objets o JOIN consoles c ON c.id=o.console_id WHERE o.profil=? ORDER BY o.titre COLLATE NOCASE", (moi(),)):
            # L'apostrophe évite qu'un tableur exécute un texte qui ressemble à une formule
            values = [row[c] for c in columns]
            if english:
                values = [VALUES_EN.get(c, {}).get(v, v) for c, v in zip(columns, values)]
                values[columns.index("genre")] = ", ".join(TRADUCTIONS["en"].get(g, g) for g in row["genre"].split(", "))
            writer.writerow(["'" + v if isinstance(v, str) and v[:1] in "=+-@" and v else v for v in values])
    return ("\ufeff" + out.getvalue()).encode()


# ------------------------------------------------------------------ import d'une liste
CONSOLE_ALIASES = {
    "PlayStation": "ps psx ps1 psone playstation1", "PS Vita": "psvita vita playstationvita", "PSP": "playstationportable",
    "Nintendo Switch": "ns nsw", "Nintendo Switch 2": "ns2 nsw2", "GameCube": "gc ngc", "Super Nintendo": "snes supernes superfamicom superfamicon sfc",
    "NES": "nintendoentertainmentsystem famicom", "Nintendo DS": "nds ds dsi", "Nintendo 3DS": "3ds 2ds new3ds", "Nintendo 64": "n64",
    "Game Boy Advance": "gba", "Game Boy Color": "gbc", "Game Boy": "gb", "Xbox": "xbox1 originalxbox xboxoriginal", "Xbox 360": "x360 xb360",
    "Xbox One": "xone xb1 xbone", "Xbox Series X|S": "xboxseries xboxseriesx xboxseriess xboxseriesxs seriesx seriess xsx xss",
    "Mega Drive": "genesis segagenesis megadrivegenesis genesismegadrive md", "Master System": "sms", "Dreamcast": "dc", "PC": "windows steam pcwindows microsoftwindows",
}


def console_finder():
    """Fonction qui retrouve une console d'après le nom écrit dans une liste, sinon None."""
    short = lambda text: normal(text).replace(" ", "")
    with base() as con:
        rows = con.execute("SELECT id, nom, court FROM consoles").fetchall()
    known = {}
    for r in rows:
        for word in CONSOLE_ALIASES.get(r["nom"], "").split():
            known[word] = r["id"]
    for r in rows:  # les vrais noms passent avant les surnoms
        known[short(r["nom"])] = known[short(r["court"])] = r["id"]

    def find(text):
        text = short(text)
        return known.get(text) or known.get(re.sub("^(sony|nintendo|microsoft|sega)", "", text))
    return find


def read_list(raw, month_first=False):
    """Aperçu d'un fichier, sans rien enregistrer. « deja » : on a déjà ce jeu sur cette console."""
    find = console_finder()
    try:
        rows, unknown = liste.read(raw, lambda text: find(text) is not None, month_first)
    except liste.Illisible as exc:
        raise Refus(exc.args[0], **exc.values) from None
    owned = {}
    with base() as con:
        for r in con.execute("SELECT type, titre, console_id, liste FROM objets WHERE profil=?", (moi(),)):
            key = (r["type"], normal(r["titre"]) or r["titre"], r["console_id"], r["liste"])
            owned[key] = owned.get(key, 0) + 1
    for row in rows:
        row["console_id"] = find(row["console"])
        kept = row.setdefault("liste", "collection")
        row.setdefault("boite", True)  # sans précision, un jeu est complet, comme dans le formulaire
        row.setdefault("notice", True)
        # Un même jeu écrit deux fois dans la liste compte pour deux exemplaires
        for where in dict.fromkeys((kept, "collection")):
            key = (row.get("type", "jeu"), normal(row["titre"]) or row["titre"], row["console_id"], where)
            if owned.get(key):
                owned[key] -= 1
                row["deja"] = True
                break
    return {"lignes": rows, "illisibles": len(unknown)}


def add_list(data):
    """Enregistre les lignes choisies, toutes ou aucune."""
    rows = data.get("objets")
    if not isinstance(rows, list) or not 0 < len(rows) <= liste.MAX_ROWS or not all(isinstance(r, dict) for r in rows):
        raise Refus("Requête illisible.")
    now = datetime.now(timezone.utc).isoformat(timespec="seconds")
    ready = []
    for row in rows:
        fields = clean({k: v for k, v in row.items() if k in FIELDS and k != "console_id"})
        console = row.get("console_id")
        if not fields.get("titre") or not isinstance(console, int):
            raise Refus("Il manque le titre ou la console.")
        ready.append({**fields, "console_id": console, "ajoute_le": now, "profil": moi()})
    try:
        with base() as con:
            ids = [con.execute(f"INSERT INTO objets({','.join(f)}) VALUES ({','.join('?' * len(f))})", list(f.values())).lastrowid for f in ready]
            retirees = [e for i in ids for e in retirer_envies(con, i)]
            return {"objets": [get_item(con, i) for i in ids if i not in retirees], "envies_retirees": retirees}
    except sqlite3.IntegrityError:
        raise Refus("Choisis une console.") from None


# ------------------------------------------------------------------ copie complète
COVER_NAME = r"\d+-[0-9a-f]{10}\.jpg"
KEPT = [*PRESENTATION, "jaquette", "ajoute_le"]  # en plus de FIELDS, ce que clean() ne traite pas


def backup():
    """Un zip avec toutes les fiches et toutes les images. La clé IGDB n'y est pas."""
    data = {"boxspine": 1, "date": datetime.now(timezone.utc).isoformat(timespec="seconds"), "apparence": look()}
    with base() as con:
        con.execute("BEGIN")
        data["consoles"] = [dict(r) for r in con.execute("SELECT * FROM consoles")]
        data["objets"] = [without_profile(r) for r in con.execute("SELECT * FROM objets WHERE profil=?", (moi(),))]
    out = tempfile.TemporaryFile(dir=DATA)
    try:
        with zipfile.ZipFile(out, "w") as archive:  # les JPEG sont déjà compressés
            archive.writestr("boxspine.json", json.dumps(data, ensure_ascii=False, indent=1), zipfile.ZIP_DEFLATED)
            for name in sorted({n for o in data["objets"] for n in [o["jaquette"], *json.loads(o["images"])] if n}):
                if (COVERS / name).is_file():
                    archive.write(COVERS / name, f"jaquettes/{name}")
    except BaseException:
        out.close()
        raise
    return out


def restore(h):
    """Remplace toute la collection du profil par une copie. Rien ne change si la copie a un défaut."""
    size = h.headers.get("Content-Length", "")
    if not size.isdigit() or int(size) * 2 + 100_000_000 > shutil.disk_usage(DATA).free:
        h.close_connection = True
        raise Refus("Pas assez de place sur le serveur pour cette copie.", 413)
    h.consumed = True
    wrong = Refus("Ce fichier n'est pas une copie de Boxspine, ou il est abîmé. Rien n'a été changé.")
    with tempfile.TemporaryFile(dir=DATA) as tmp:
        left = int(size)
        while left:
            block = h.rfile.read(min(left, 1 << 20))
            if not block:
                h.close_connection = True
                raise wrong
            tmp.write(block)
            left -= len(block)
        try:
            with zipfile.ZipFile(tmp) as archive:
                return load_backup(archive)
        except Refus as exc:
            raise exc if exc.code == 413 else wrong from None
        except (zipfile.BadZipFile, zlib.error, KeyError, TypeError, ValueError, AttributeError, NotImplementedError,
                RuntimeError, EOFError, sqlite3.IntegrityError):
            raise wrong from None


def load_backup(archive):
    if archive.getinfo("boxspine.json").file_size > 100_000_000:
        raise ValueError
    data = json.loads(archive.read("boxspine.json"))
    if data["boxspine"] != 1:
        raise ValueError
    files = {i.filename[10:]: i for i in archive.infolist() if re.fullmatch("jaquettes/" + COVER_NAME, i.filename)}
    rows, used = [], set()
    for o in data["objets"]:
        row = clean({k: o[k] for k in FIELDS if k in o and k != "console_id"} | {k: o[k] for k in ("igdb_id", "modele") if k in o})
        row |= {k: str(o.get(k) or "") for k in KEPT if k not in ("igdb_id", "modele")}
        if not re.match(r"https://(fr|en)\.wikipedia\.org/", row["resume_url"]):
            row["resume_url"] = ""
        if row["resume_langue"] not in LANGUAGES:
            row["resume_langue"] = "fr"
        images = [n for n in json.loads(row["images"] or "[]") if n in files]
        row["images"] = json.dumps(images)
        row["jaquette"] = row["jaquette"] if row["jaquette"] in files else ""
        used.update(images, [row["jaquette"]] if row["jaquette"] else [])
        rows.append({**row, "id": int(o["id"]), "console_id": int(o["console_id"])})
    if sum(files[n].file_size for n in used) + 100_000_000 > shutil.disk_usage(DATA).free:
        raise Refus("Pas assez de place sur le serveur pour cette copie.", 413)
    written, lost = [], set()
    with presentation_lock:
        with base() as con:
            others = con.execute("SELECT id, jaquette, images FROM objets WHERE profil<>?", (moi(),)).fetchall()
        # Une image déjà utilisée par un autre profil est recopiée sous un autre nom : chacun peut ainsi supprimer la sienne
        taken = {n for r in others for n in [r["jaquette"], *json.loads(r["images"])]}
        renamed = {n: f"{n.split('-')[0]}-{uuid.uuid4().hex[:10]}.jpg" for n in used if n in taken}
        files |= {new: files[old] for old, new in renamed.items()}
        used = {renamed.get(n, n) for n in used}
        for row in rows:
            row["images"] = json.dumps([renamed.get(n, n) for n in json.loads(row["images"])])
            row["jaquette"] = renamed.get(row["jaquette"], row["jaquette"])
        if {r["id"] for r in others} & {row["id"] for row in rows}:  # numéros déjà pris : on en redonne, dans le même ordre
            rows.sort(key=lambda row: row.pop("id"))
        try:
            for name in used:
                if (COVERS / name).exists():  # nom unique : c'est la même image
                    continue
                try:
                    content = archive.read(files[name]) if files[name].file_size <= MAX_BODY else b""
                except (zipfile.BadZipFile, zlib.error, EOFError):
                    content = b""
                if not content.startswith(b"\xff\xd8\xff"):
                    lost.add(name)  # une image abîmée ne doit pas empêcher de retrouver tout le reste
                    continue
                written.append(name)
                (COVERS / name).write_bytes(content)
            for row in rows:
                row["images"] = json.dumps([n for n in json.loads(row["images"]) if n not in lost])
                row["jaquette"] = "" if row["jaquette"] in lost else row["jaquette"]
            with base() as con:
                con.execute("DELETE FROM objets WHERE profil=?", (moi(),))
                ids = {}
                for c in data["consoles"]:
                    name = str(c["nom"]).strip()[:60]
                    con.execute("INSERT OR IGNORE INTO consoles(nom, court, igdb, ajoutee) VALUES (?,?,?,?)",
                                (name, str(c["court"])[:14], c["igdb"] and int(c["igdb"]), int(bool(c["ajoutee"]))))
                    ids[int(c["id"])] = con.execute("SELECT id FROM consoles WHERE nom=?", (name,)).fetchone()[0]
                for row in rows:
                    row["console_id"], row["profil"] = ids[row["console_id"]], moi()
                    con.execute(f"INSERT INTO objets({','.join(row)}) VALUES ({','.join('?' * len(row))})", list(row.values()))
        except BaseException:
            for name in written:
                remove_file(name)
            raise
        for path in COVERS.iterdir():
            if path.name not in used | taken:
                path.unlink(missing_ok=True)
    try:
        save_look(data.get("apparence") or {})
    except (Refus, TypeError):
        pass
    threading.Thread(target=fill_durations, daemon=True).start()
    return {"objets": len(rows), "perdues": len(lost)}


# ------------------------------------------------------------------ jaquettes
def remove_file(name):
    if name:
        (COVERS / name).unlink(missing_ok=True)


def open_image(raw):
    try:
        image = Image.open(io.BytesIO(raw), formats=("JPEG", "PNG", "WEBP"))
        image.draft(None, (2400, 2400))  # une photo de 50 Mpx est lue déjà réduite : 4 fois moins de mémoire
        return ImageOps.exif_transpose(image)
    except (OSError, ValueError, SyntaxError, Image.DecompressionBombError):
        raise Refus("Image illisible : utilise une photo JPEG, PNG ou WebP.") from None


def store_image(item_id, raw, size):
    image = open_image(raw)
    if image.mode in ("RGBA", "LA", "P"):  # fond transparent : on le met en blanc
        image = image.convert("RGBA")
        image = Image.alpha_composite(Image.new("RGBA", image.size, "white"), image)
    image = image.convert("RGB")
    image.thumbnail(size)
    name = f"{item_id}-{uuid.uuid4().hex[:10]}.jpg"
    image.save(COVERS / name, "JPEG", quality=86, optimize=True)
    return name


def set_cover(item_id, raw):
    name = store_image(item_id, raw, (720, 960)) if raw is not None else ""
    try:
        with base() as con:
            old = get_item(con, item_id)["jaquette"]
            con.execute("UPDATE objets SET jaquette=? WHERE id=?", (name, item_id))
            item = get_item(con, item_id)
    except Exception:
        remove_file(name)
        raise
    remove_file(old)
    return item


# ------------------------------------------------------------------ IGDB
def http(url, data=None, headers=None, timeout=15):
    req = urllib.request.Request(url, data=data, headers={"User-Agent": "boxspine/1.0", **(headers or {})})
    with urllib.request.urlopen(req, timeout=timeout) as res:
        return res.read(MAX_BODY)


class Igdb:
    def __init__(self):
        self.lock = threading.Lock()
        self.token, self.expires, self.last = "", 0.0, 0.0

    def keys(self):
        try:
            data = json.loads(IGDB_FILE.read_text())
            return data["id"], data["secret"]
        except (OSError, ValueError, KeyError):
            return None

    def new_token(self, client_id, secret):
        body = urllib.parse.urlencode({"client_id": client_id, "client_secret": secret, "grant_type": "client_credentials"})
        try:
            data = json.loads(http("https://id.twitch.tv/oauth2/token", body.encode()))
        except urllib.error.HTTPError as exc:
            exc.close()
            raise Refus("Twitch refuse cette clé : vérifie l'identifiant et le secret." if exc.code in (400, 401, 403)
                        else "Twitch ne répond pas correctement (erreur {code_erreur}).", 502, code_erreur=exc.code) from None
        except (OSError, ValueError):
            raise Refus("Impossible de joindre Twitch. Vérifie la connexion Internet du serveur.", 502) from None
        return data["access_token"], time.time() + data.get("expires_in", 3600) - 300

    def save(self, client_id, secret):
        client_id, secret = str(client_id or "").strip(), str(secret or "").strip()
        if not re.fullmatch(r"[A-Za-z0-9]{10,80}", client_id) or not re.fullmatch(r"[A-Za-z0-9]{10,80}", secret):
            raise Refus("L'identifiant ou le secret n'a pas la bonne forme.")
        token, expires = self.new_token(client_id, secret)
        tmp = IGDB_FILE.with_suffix(".tmp")
        with os.fdopen(os.open(tmp, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600), "w") as f:
            json.dump({"id": client_id, "secret": secret}, f)
        tmp.replace(IGDB_FILE)
        with self.lock:
            self.token, self.expires = token, expires

    def forget(self):
        IGDB_FILE.unlink(missing_ok=True)
        with self.lock:
            self.token, self.expires = "", 0.0

    def query(self, body, what="games"):
        keys = self.keys()
        if not keys:
            raise Refus("La recherche en ligne n'est pas encore configurée (Réglages).", 409)
        with self.lock:  # IGDB accepte 4 requêtes par seconde
            for attempt in (1, 2):
                if time.time() > self.expires:
                    self.token, self.expires = self.new_token(*keys)
                time.sleep(max(0, self.last + 0.27 - time.time()))
                self.last = time.time()
                try:
                    return json.loads(http(f"https://api.igdb.com/v4/{what}", body.encode(),
                                           {"Client-ID": keys[0], "Authorization": f"Bearer {self.token}"}))
                except urllib.error.HTTPError as exc:
                    exc.close()
                    if exc.code == 401 and attempt == 1:
                        self.expires = 0.0
                        continue
                    raise Refus("La recherche en ligne ne répond pas. Réessaie dans un instant.", 502) from None
                except (OSError, ValueError):
                    raise Refus("La recherche en ligne ne répond pas. Réessaie dans un instant.", 502) from None


igdb = Igdb()
GENRES = {
    "Adventure": "Aventure", "Role-playing (RPG)": "Jeu de rôle", "Shooter": "Tir", "Racing": "Course",
    "Platform": "Plateforme", "Fighting": "Combat", "Puzzle": "Réflexion", "Strategy": "Stratégie",
    "Real Time Strategy (RTS)": "Stratégie temps réel", "Turn-based strategy (TBS)": "Stratégie au tour par tour",
    "Tactical": "Tactique", "Simulator": "Simulation", "Music": "Musique", "Indie": "Indépendant",
    "Hack and slash/Beat 'em up": "Beat'em all", "Quiz/Trivia": "Quiz", "Visual Novel": "Roman visuel",
    "Card & Board Game": "Cartes et plateau", "Pinball": "Flipper", "Point-and-click": "Pointer-cliquer",
}
# Noms anglais (ceux d'IGDB, des autres listes et de notre traduction) -> nom enregistré
GENRE_NAMES = {normal(name): kept for name, kept in GENRES.items()} | {
    "role playing": "Jeu de rôle", "rpg": "Jeu de rôle", "real time strategy": "Stratégie temps réel", "rts": "Stratégie temps réel",
    "turn based strategy": "Stratégie au tour par tour", "beat em up": "Beat'em all", "cards board": "Cartes et plateau", "platformer": "Plateforme"}
IMAGE_ID = re.compile(r"[a-z0-9_]{3,40}")


# DLC, mods, saisons et mises à jour : pas des jeux que l'on possède en boîte
IGDB_EXCLUDED = {1, 5, 7, 14}
search_cache = {}


GAME_FIELDS = ("fields name,first_release_date,cover.image_id,genres.name,involved_companies.developer,"
               "involved_companies.publisher,involved_companies.company.name,platforms.id,platforms.abbreviation,"
               "platforms.name,alternative_names.name,release_dates.platform,release_dates.y,total_rating_count,game_type;")


def our_platforms():
    """{id IGDB: id de la console chez nous}"""
    with base() as con:
        return {r["igdb"]: r["id"] for r in con.execute("SELECT id, igdb FROM consoles WHERE igdb IS NOT NULL")}


def describe(g, ours, platform=None):
    """Un jeu IGDB avec les noms de champs de l'appli."""
    companies = g.get("involved_companies", [])
    names = lambda role: ", ".join(dict.fromkeys(c["company"]["name"] for c in companies if c.get(role) and c.get("company")))
    years = [r["y"] for r in g.get("release_dates", []) if r.get("y") and r.get("platform") == platform]
    if not years and g.get("first_release_date"):
        years = [datetime.fromtimestamp(g["first_release_date"], timezone.utc).year]
    return {
        "igdb_id": g["id"], "titre": g["name"], "annee": min(years) if years else None, "image": g.get("cover", {}).get("image_id"),
        "genre": ", ".join(GENRES.get(x["name"], x["name"]) for x in g.get("genres", [])),
        "developpeur": names("developer"), "editeur": names("publisher"),
        "consoles": [p.get("abbreviation") or p.get("name", "") for p in g.get("platforms", [])],
        "console_ids": [ours[p["id"]] for p in g.get("platforms", []) if p["id"] in ours],
    }


def search(title, console_id=None):
    """Jeux dont le nom contient le texte (même incomplet), complétés par la recherche d'IGDB."""
    title = re.sub(r'["\\\\;*\r\n]', " ", title)
    title = re.sub(r"\s+", " ", title).strip()[:120]
    if not title:
        raise Refus("Écris d'abord le titre.")
    ours = our_platforms()
    platform = next((p for p, i in ours.items() if str(i) == str(console_id)), None)
    key = (normal(title), platform)
    if key in search_cache and time.time() - search_cache[key][0] < 900:
        return search_cache[key][1]
    fields = GAME_FIELDS
    wanted = normal(title)

    def ask(where_platform):
        extra = f" & platforms = ({platform})" if where_platform else ""
        found = igdb.query(f'{fields} where name ~ *"{title}"*{extra}; sort total_rating_count desc; limit 30;')
        if len(found) < 8 and not any(normal(g["name"]) == wanted for g in found):
            where = f" where platforms = ({platform});" if where_platform else ""
            found += igdb.query(f'search "{title}"; {fields} limit 30;{where}')
        return list({g["id"]: g for g in found if g.get("game_type") not in IGDB_EXCLUDED}.values())

    games = ask(bool(platform))
    exact_platform = bool(platform and games)
    if platform and not games:
        games = ask(False)
    results = []
    for g in games:
        name = normal(g["name"])
        others = [normal(a.get("name", "")) for a in g.get("alternative_names", [])]
        rank = 0 if name == wanted else 1 if wanted in others else 2 if wanted in name else 3
        results.append((rank, not g.get("cover"), -(g.get("total_rating_count") or 0), {
            **describe(g, ours, platform),
            "exact": rank < 2 and (exact_platform or not platform),
        }))
    results = [r[-1] for r in sorted(results, key=lambda r: r[:3])][:20]
    if len(search_cache) > 300:
        search_cache.clear()
    search_cache[key] = (time.time(), results)
    return results


# Jeu de base, extension autonome, remake, remaster, version enrichie
IGDB_FULL_GAMES = "(0,4,8,9,10)"
series_cache = {}


def boxed(g):
    """Faux pour ce qui n'est pas sorti en boîte : épisodes à télécharger, démos, modes en ligne vendus à part."""
    if g.get("game_type") != 4 and g.get("parent_game", {}).get("game_type") not in (1, 2, 4):
        return True
    return (any(e.get("game_release_format") == 2 for e in g.get("external_games", []))
            or g.get("first_release_date", 0) < 1167609600)  # avant 2007, tout sortait en boîte


def series(item_id):
    """Les jeux de la même licence, sur les consoles que l'on a."""
    with base() as con:
        item = get_item(con, item_id)
        mine = {r[0] for r in con.execute("SELECT DISTINCT c.igdb FROM objets o JOIN consoles c ON c.id=o.console_id "
                                          "WHERE o.profil=? AND o.liste='collection' AND c.igdb IS NOT NULL", (moi(),))}
    if item["type"] != "jeu" or not item["igdb_id"] or not mine:
        return []
    key = (item["igdb_id"], frozenset(mine))
    if key in series_cache and time.time() - series_cache[key][0] < 86400:
        return series_cache[key][1]
    found = igdb.query(f"fields collections,franchises; where id = {item['igdb_id']};")
    results = []
    for kind in ("collections", "franchises"):  # la série d'abord : une franchise peut être très large
        if results or not found or not found[0].get(kind):
            continue
        games = igdb.query(f"{GAME_FIELDS[:-1]},parent_game.game_type,external_games.game_release_format; where {kind} = ({','.join(map(str, found[0][kind]))}) & platforms = ({','.join(map(str, mine))})"
                           f" & version_parent = null & game_type = {IGDB_FULL_GAMES} & first_release_date < {int(time.time())};"
                           " sort first_release_date asc; limit 150;")
        ours = {p: i for p, i in our_platforms().items() if p in mine}
        results = [describe(g, ours) for g in games if g["id"] != item["igdb_id"] and boxed(g)]
    if len(series_cache) > 300:
        series_cache.clear()
    series_cache[key] = (time.time(), results)
    return results


durations_lock = threading.Lock()


def fill_durations():
    """Temps pour finir chaque jeu, en heures. Une durée écrite à la main n'est jamais remplacée."""
    if not igdb.keys():
        return
    now = datetime.now(timezone.utc)
    with durations_lock:
        with base() as con:
            ids = [r[0] for r in con.execute("SELECT DISTINCT igdb_id FROM objets WHERE type='jeu' AND igdb_id IS NOT NULL "
                                             "AND duree IS NULL AND duree_le < ?", ((now - timedelta(days=90)).isoformat(),))]
        for start in range(0, len(ids), 200):
            part = ids[start:start + 200]
            try:
                found = igdb.query(f"fields game_id,hastily,normally; where game_id = ({','.join(map(str, part))}); limit 500;", "game_time_to_beats")
            except Refus:
                return  # on réessaiera au prochain démarrage ou au prochain ajout
            hours = {g["game_id"]: round((g.get("normally") or g.get("hastily") or 0) / 3600, 1) for g in found}
            with base() as con:
                con.executemany("UPDATE objets SET duree=?, duree_le=? WHERE igdb_id=? AND duree IS NULL",
                                [(hours.get(i) or None, now.isoformat(timespec="seconds"), i) for i in part])


def igdb_image(image_id, size="cover_big_2x"):
    if not IMAGE_ID.fullmatch(str(image_id or "")):
        raise Refus("Jaquette inconnue.")
    try:
        return http(f"https://images.igdb.com/igdb/image/upload/t_{size}/{image_id}.jpg")
    except OSError:
        raise Refus("La jaquette n'a pas pu être téléchargée.", 502) from None


def auto_cover(item_id):
    """Jaquette et infos manquantes, seulement si le titre correspond exactement."""
    with base() as con:
        item = get_item(con, item_id)
    match = next((r for r in search(item["titre"], item["console_id"]) if r["exact"] and r["image"]), None)
    if not match:
        return {"trouve": False}
    fill = {k: match[k] for k in ("igdb_id", "annee", "genre", "developpeur", "editeur") if match[k] and not item[k]}
    raw = igdb_image(match["image"])
    if fill:
        save_item(fill, item_id)
    return {"trouve": True, "objet": set_cover(item_id, raw) if not item["jaquette"] else item}


# ------------------------------------------------------------------ consoles et accessoires
def load_models():
    """Catalogue fourni avec l'appli : {identifiant: {nom, type, console, annee, wiki, photo, alias}}"""
    models = json.loads((STATIC / "materiel.json").read_text(encoding="utf-8"))
    return {m["id"]: m for m in models}


MODELS = load_models()


def use_model(item_id, model_id):
    model = MODELS.get(model_id)
    if not model or not model["photo"]:
        raise Refus("Pas de photo pour ce modèle.")
    return set_cover(item_id, (STATIC / "materiel" / f"{model_id}.jpg").read_bytes())


# Photos de produits du commerce : pour les éditions spéciales, dont il n'existe pas de photo libre
PRODUCTS, SEARCHES, PRODUCTS_LOCK = {}, {}, threading.Lock()  # {jeton: adresse}, {recherche: résultat}
TRANSLATE = {"manette": "controller", "casque": "headset", "telecommande": "remote", "chargeur": "charger", "volant": "racing wheel",
             "edition": "", "speciale": "", "limitee": "limited edition", "camera": "camera", "anniversaire": "anniversary"}


class PublicOnly(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        check_public(newurl)
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def check_public(url):
    """Ces adresses viennent d'un service extérieur : elles ne doivent jamais viser le réseau de la maison"""
    parts = urllib.parse.urlsplit(url)
    try:
        if parts.scheme not in ("http", "https") or parts.port not in (None, 80, 443):
            raise ValueError
        if not all(ipaddress.ip_address(a[4][0]).is_global for a in socket.getaddrinfo(parts.hostname, None)):
            raise ValueError
    except (OSError, ValueError, TypeError):
        raise Refus("Photo introuvable.", 404) from None


def guess_console(text):
    """Console citée dans le texte. « PlayStation » ou « Xbox » tout court désignent la marque, pas la première console."""
    short = split_product(text)[1]
    return None if short == "Xbox" or short == "PS1" and not re.search(r"\b(ps1|psx|playstation 1)\b", normal(text)) else short


def products(text):
    words = [TRANSLATE.get(w, w) for w in normal(text).split()]
    query = " ".join(w for w in words if w)[:100]
    if not query:
        raise Refus("Écris d'abord le nom.")
    with PRODUCTS_LOCK:
        if query in SEARCHES:
            return SEARCHES[query]
    try:
        url = "https://api.upcitemdb.com/prod/trial/search?" + urllib.parse.urlencode({"s": query, "type": "product"})
        items = json.loads(http(url)).get("items", [])
    except urllib.error.HTTPError as exc:
        exc.close()
        if exc.code == 404:
            items = []
        else:
            raise Refus("Trop de recherches d'un coup. Réessaie dans une minute." if exc.code == 429 else "La recherche de photos ne répond pas.", 502) from None
    except (OSError, ValueError):
        raise Refus("La recherche de photos ne répond pas.", 502) from None
    wanted = set(query.split())

    def rank(item):
        title = set(normal(item.get("title", "")).split())
        return len(wanted & title) - (1.5 if title & {"bundle", "extra", "skin", "case", "cover", "charger", "sticker", "decal"} - wanted else 0)
    # Le service répond toujours quelque chose : on écarte ce qui n'a presque aucun mot en commun
    items = [i for i in items if 5 * len(wanted & set(normal(i.get("title", "")).split())) >= 2 * len(wanted)]
    found, seen = [], set()
    for item in sorted(items, key=rank, reverse=True):
        for address in [a for a in item.get("images", []) if isinstance(a, str) and a.startswith("http")][:3]:
            token = hashlib.sha256(address.encode()).hexdigest()[:20]
            if token not in seen and len(found) < 18:
                seen.add(token)
                found.append({"photo": token, "titre": item.get("title", "")[:200], "console": guess_console(text) or guess_console(item.get("title", "")), "adresse": address})
    with PRODUCTS_LOCK:
        if len(SEARCHES) > 300:
            SEARCHES.clear()
            PRODUCTS.clear()
        PRODUCTS.update({f["photo"]: f.pop("adresse") for f in found})
        SEARCHES[query] = found
    return found


def product_photo(token):
    with PRODUCTS_LOCK:
        address = PRODUCTS.get(token)
    if not address:
        raise Refus("Photo introuvable. Relance la recherche.", 404)
    check_public(address)
    try:
        request = urllib.request.Request(address, headers={"User-Agent": "Mozilla/5.0 (compatible; boxspine/1.0)", "Accept": "image/jpeg,image/png,image/webp"})
        with urllib.request.build_opener(PublicOnly).open(request, timeout=10) as res:
            raw = res.read(MAX_BODY)
    except urllib.error.HTTPError as exc:
        exc.close()
        raise Refus("Photo introuvable.", 404) from None
    except (OSError, ValueError):
        raise Refus("Photo introuvable.", 404) from None
    image = open_image(raw)
    if min(image.size) < 120:
        raise Refus("Photo trop petite.", 404)
    image.thumbnail((720, 720))
    image = image.convert("RGBA")
    square = Image.new("RGB", (max(image.size),) * 2, "white")
    square.paste(image, ((square.width - image.width) // 2, (square.height - image.height) // 2), image)
    out = io.BytesIO()
    square.save(out, "JPEG", quality=85)
    return out.getvalue()


# ------------------------------------------------------------------ page de présentation
def wikipedia(language, **params):
    query = urllib.parse.urlencode({"action": "query", "format": "json", "formatversion": 2, "prop": "extracts|description|info",
                                    "exintro": 1, "explaintext": 1, "exlimit": 8, "inprop": "url", **params})
    data = json.loads(http(f"https://{language}.wikipedia.org/w/api.php?{query}"))
    if "error" in data:
        raise ValueError(data["error"].get("code"))
    return sorted(data.get("query", {}).get("pages", []), key=lambda p: p.get("index", 0))


def tidy(text):
    text = re.sub(r"\s*\([^()]*[\u3040-\u30ff\u4e00-\u9fff][^()]*\)", "", text)  # titres japonais entre parenthèses
    text = re.sub(r"[ \u00a0]+([.,)])", r"\1", re.sub(r"\(\s*[;,]?\s*\)", "", text))
    return re.sub(r"\n{2,}", "\n", re.sub(r"[ \t]{2,}", " ", text)).strip()[:4000]


def about_game(language, about, text):
    """L'article parle-t-il d'un jeu, et pas d'une série, d'un studio ou d'un personnage ?"""
    if language == "fr":
        return about.startswith("jeu vidéo") if about else "est un jeu" in text
    if about:
        return bool(re.search(r"\bgame\b", about)) and not re.search(r"series|franchise|soundtrack|character|compan|developer|publisher|console|level|board|card", about)
    return bool(re.search(r"\bis an? [^.]*\bgame\b", text))


def summary(names, year, language):
    """Introduction de l'article Wikipédia du jeu : même titre, et l'année départage les homonymes."""
    wanted = {normal(n) for n in names if normal(n)}
    found = []
    for page in wikipedia(language, generator="search", gsrsearch=f"{names[0]} {'jeu vidéo' if language == 'fr' else 'video game'}", gsrlimit=8):
        about = (page.get("description") or "").lower()
        if page.get("extract") and about_game(language, about, page["extract"][:400]) and normal(re.sub(r"\s*\([^)]*\)$", "", page["title"])) in wanted:
            years = [int(y) for y in re.findall(r"\b(?:19|20)\d\d\b", about + " " + page["title"])]
            found.append((min((abs(y - year) for y in years), default=3) if year else 0, page))
    if not found:
        return "", ""
    gap, page = min(found, key=lambda f: f[0])
    # Une sortie sur console peut suivre l'original de quelques années, pas une homonyme de dix ans
    return (tidy(page["extract"]), page.get("fullurl", "")) if gap <= 6 else ("", "")


presentation_lock = threading.Lock()


def english_titles(title):
    """Le titre de l'article anglais qui correspond à un article français."""
    pages = wikipedia("fr", titles=title, redirects=1, prop="langlinks", lllang="en")
    return [link["title"] for p in pages for link in p.get("langlinks", [])]


def presentation(item_id, language="fr"):
    """Va chercher une seule fois le résumé et les images, puis les garde sur le serveur.
    Si seule la langue a changé, les images restent."""
    language = language if language in LANGUAGES else "fr"
    with presentation_lock:
        with base() as con:
            item = get_item(con, item_id)
            console = dict(con.execute("SELECT * FROM consoles WHERE id=?", (item["console_id"],)).fetchone())
        if item["fiche_le"] and item["resume_langue"] == language:
            return item
        text_only = bool(item["fiche_le"])
        new, images, complete = {"resume": "", "resume_url": "", "resume_langue": language}, [], True
        if item["type"] == "jeu":
            names, year, english = [item["titre"]], item["annee"], ""
            if igdb.keys():
                try:
                    game_id = item["igdb_id"] or next((r["igdb_id"] for r in search(item["titre"], item["console_id"]) if r["exact"]), None)
                    if game_id:
                        found = igdb.query("fields name,summary,first_release_date,alternative_names.name,artworks.image_id,artworks.width,"
                                           f"screenshots.image_id; where id = {int(game_id)};")
                        if found:
                            g = found[0]
                            new["igdb_id"] = game_id
                            names += [g["name"], *[a.get("name", "") for a in g.get("alternative_names", [])]]
                            english = g.get("summary", "")
                            if g.get("first_release_date"):
                                year = datetime.fromtimestamp(g["first_release_date"], timezone.utc).year
                            shots = [s["image_id"] for s in g.get("screenshots", [])]
                            wide = [a["image_id"] for a in g.get("artworks", []) if a.get("width", 0) >= 1000]
                            for image_id in [] if text_only else [*wide[:1], *shots[:6 if wide else 7]]:
                                try:
                                    images.append(store_image(item_id, igdb_image(image_id, "1080p"), (1280, 1280)))
                                except Refus:
                                    complete = False
                except Refus:
                    complete = False
            try:
                new["resume"], new["resume_url"] = summary(names, year, language)
            except (OSError, ValueError):
                complete = False
            if not new["resume"] and english:
                new["resume"] = english[:4000]
        else:
            model = MODELS.get(item["modele"])
            titles = [model["wiki"]] if model else [item["titre"], console["nom"]] if item["type"] == "console" else []
            try:
                if model and language == "en":
                    titles = english_titles(model["wiki"]) or titles
                for title in titles:
                    page = next((p for p in wikipedia(language, titles=title, redirects=1) if p.get("extract")), None)
                    if page and not re.search("peut désigner|may (also )?refer to", page["extract"][:300]):
                        new["resume"], new["resume_url"] = tidy(page["extract"]), page.get("fullurl", "")
                        break
            except (OSError, ValueError):
                complete = False
        if complete:
            new["fiche_le"] = datetime.now(timezone.utc).isoformat(timespec="seconds")
        elif not new["resume"]:  # réseau en panne : on garde l'ancienne et on réessaiera
            for name in images:
                remove_file(name)
            return item
        if text_only and not new["resume"]:
            new = {"resume_langue": language}  # rien dans cette langue : l'ancien texte vaut mieux que rien
        if not text_only:
            new["images"] = json.dumps(images)
        try:
            with base() as con:
                old = get_item(con, item_id)
                con.execute(f"UPDATE objets SET {','.join(f'{k}=?' for k in new)} WHERE id=?", [*new.values(), item_id])
                item = get_item(con, item_id)
        except Exception:
            for name in images:
                remove_file(name)
            raise
        for name in [] if text_only else json.loads(old["images"]):
            remove_file(name)
    if item["igdb_id"] and item["duree"] is None and not item["duree_le"]:
        fill_durations()
        with base() as con:
            item = get_item(con, item_id)
    return item


# ------------------------------------------------------------------ codes-barres
ALIASES = {
    "PS5": ["playstation 5", "ps5"], "PS4": ["playstation 4", "ps4"], "PS3": ["playstation 3", "ps3"],
    "PS2": ["playstation 2", "ps2"], "PS1": ["playstation 1", "ps1", "psx", "playstation"],
    "Vita": ["playstation vita", "ps vita", "psvita"], "PSP": ["playstation portable", "psp"],
    "Switch 2": ["nintendo switch 2", "switch 2"], "Switch": ["nintendo switch", "switch"],
    "Wii U": ["wii u"], "Wii": ["nintendo wii", "wii"], "GameCube": ["nintendo gamecube", "gamecube"],
    "N64": ["nintendo 64", "n64"], "3DS": ["nintendo 3ds", "3ds"], "DS": ["nintendo ds", "nds"],
    "GBA": ["game boy advance", "gba"], "Series X|S": ["xbox series x s", "xbox series x", "xbox series s", "xbox series"],
    "Xbox One": ["xbox one"], "Xbox 360": ["xbox 360"], "Xbox": ["xbox"], "Dreamcast": ["dreamcast"],
}
NOISE = r"\b(video ?games?|jeux? vid[ée]o|jeu|sony|microsoft|pal|ntsc|import|neuf|new|sealed|version fran[çc]aise|vf|fr|eu)\b"


def split_product(name):
    """« Gran Turismo 7 - PlayStation 5 » -> (« Gran Turismo 7 », « PS5 »)"""
    flat = f" {normal(name)} "
    found = [(len(a), short, a) for short, names in ALIASES.items() for a in names if f" {a} " in flat]
    short = max(found)[1] if found else None
    title = name
    for alias in sorted((a for names in ALIASES.values() for a in names), key=len, reverse=True):
        if alias == "switch" and short != "Switch":
            continue
        if found:
            title = re.sub(r"\b" + re.escape(alias).replace(r"\ ", r"[\s|/-]*") + r"\b", " ", title, flags=re.I)
    title = re.sub(NOISE, " ", title, flags=re.I)
    title = re.sub(r"[(\[][\s,/|-]*[)\]]", " ", title)
    title = re.sub(r"\s+([-–—|,:/])(?=\s|$)(\s*[-–—|,:/])*", r" \1", title)
    title = re.sub(r"\s+", " ", title).strip(" -–—|,:/")
    return title or name, short


def valid_ean(code):
    if not re.fullmatch(r"\d{8}|\d{12,14}", code):
        return False
    digits = [int(c) for c in reversed(code)]
    return sum(d * (3 if i % 2 else 1) for i, d in enumerate(digits)) % 10 == 0


def barcode(code):
    code = re.sub(r"\s", "", code)
    if not valid_ean(code):
        raise Refus("Ce code-barres n'est pas valide : vérifie les chiffres.")
    out = {"code": code, "titre": "", "console_id": None, "message": "", "deja": []}
    with base() as con:
        out["deja"] = [r["id"] for r in con.execute("SELECT id FROM objets WHERE profil=? AND ltrim(code_barres,'0')=ltrim(?,'0')", (moi(), code))]
        if out["deja"]:
            return out
        try:
            items = json.loads(http(f"https://api.upcitemdb.com/prod/trial/lookup?upc={code}")).get("items", [])
        except urllib.error.HTTPError as exc:
            exc.close()
            items = []
            if exc.code == 429:
                out["message"] = "Limite de recherches atteinte (100 par jour). Tape le titre."
        except (OSError, ValueError):
            items = []
            out["message"] = "Le service de codes-barres ne répond pas. Tape le titre."
        if items and items[0].get("title"):
            out["titre"], short = split_product(items[0]["title"])
            row = con.execute("SELECT id FROM consoles WHERE court=?", (short,)).fetchone()
            out["console_id"] = row and row["id"]
        elif not out["message"]:
            out["message"] = "Code lu, mais inconnu. Tape le titre."
    return out


def read_photo(raw):
    if zxingcpp is None:
        raise Refus("La lecture sur photo n'est pas disponible. Tape le code.", 501)
    image = open_image(raw).convert("L")
    image.thumbnail((2400, 2400))
    for found in zxingcpp.read_barcodes(image):
        if valid_ean(found.text):
            return {"code": found.text}
    raise Refus("Pas de code-barres lisible. Reprends la photo de plus près, bien nette et sans reflet.")


# ------------------------------------------------------------------ serveur web
PLATFORM_FIELDS = "fields name,abbreviation,alternative_name,platform_type,versions.platform_version_release_dates.y"
NOT_CONSOLES = {3, 4}  # boutiques et services en ligne, systèmes d'exploitation


def describe_platform(p):
    years = [d["y"] for v in p.get("versions", []) for d in v.get("platform_version_release_dates", []) if d.get("y")]
    return {"igdb": p["id"], "nom": p["name"][:60], "court": (p["name"] if (p.get("abbreviation") or "").islower() else p.get("abbreviation") or p["name"])[:14].strip(), "annee": min(years) if years else None}


def platforms(title):
    """Consoles connues d'IGDB et absentes de notre liste : les nouvelles y sont ajoutées par IGDB"""
    words = normal(title).split()[:6]
    if not words:
        raise Refus("Écris d'abord le nom.")
    ours = our_platforms()
    match = " & ".join(f'(name ~ *"{w}"* | alternative_name ~ *"{w}"*)' for w in words)
    found = [p for p in igdb.query(f"{PLATFORM_FIELDS}; where {match}; limit 40;", "platforms")
             if p["id"] not in ours and p.get("platform_type") not in NOT_CONSOLES]
    found.sort(key=lambda p: (normal(p["name"]) != " ".join(words), not normal(p["name"]).startswith(words[0]), p["name"]))
    return [describe_platform(p) for p in found[:12]]


def add_console(data):
    name, number = str(data.get("nom") or "").strip()[:60], data.get("igdb")
    short = name[:14].strip()
    if number is not None:
        if type(number) is not int or not 0 < number < 10**9:
            raise Refus("Console introuvable.")
        found = igdb.query(f"{PLATFORM_FIELDS}; where id = {number};", "platforms")
        if not found:
            raise Refus("Console introuvable.", 404)
        name, short = (describe_platform(found[0])[k] for k in ("nom", "court"))
    elif name and igdb.keys():
        # Nom écrit à la main : s'il existe chez IGDB, ses jeux seront reconnus
        try:
            number, name, short = next(((p["igdb"], p["nom"], p["court"]) for p in platforms(name) if normal(p["nom"]) == normal(name)), (None, name, short))
        except Refus:
            pass
    if not name:
        raise Refus("Il manque le nom de la console.")
    search_cache.clear()  # les jeux déjà cherchés ne connaissent pas encore cette console
    try:
        with base() as con:
            old = con.execute("SELECT * FROM consoles WHERE igdb=? OR nom=? COLLATE NOCASE", (number, name)).fetchone() if number else None
            if old:
                if old["igdb"] is None:
                    con.execute("UPDATE consoles SET igdb=? WHERE id=?", (number, old["id"]))
                return dict(con.execute("SELECT * FROM consoles WHERE id=?", (old["id"],)).fetchone())
            cur = con.execute("INSERT INTO consoles(nom, court, igdb, ajoutee) VALUES (?,?,?,1)", (name, short, number))
            return dict(con.execute("SELECT * FROM consoles WHERE id=?", (cur.lastrowid,)).fetchone())
    except sqlite3.IntegrityError:
        raise Refus("Cette console est déjà dans la liste.") from None


def delete_console(console_id):
    try:
        with base() as con:
            if not con.execute("DELETE FROM consoles WHERE id=? AND ajoutee=1", (console_id,)).rowcount:
                raise Refus("Cette console ne peut pas être retirée.")
    except sqlite3.IntegrityError:
        raise Refus("Des éléments utilisent encore cette console.") from None
    return {"ok": True}


def look():
    with base() as con:
        saved = json.loads(get_profile(con, moi())["apparence"])
    return {key: saved[key] if saved.get(key) in allowed else allowed[0] for key, allowed in LOOKS.items()}


def save_look(data):
    new = look()
    for key, allowed in LOOKS.items():
        if key in data:
            if data[key] not in allowed:
                raise Refus("Apparence inconnue.")
            new[key] = data[key]
    with base() as con:
        con.execute("UPDATE profils SET apparence=? WHERE id=?", (json.dumps(new), moi()))
    return new


def everything():
    with base() as con:
        return {"consoles": [dict(r) for r in con.execute("SELECT * FROM consoles ORDER BY ajoutee, id")],
                "objets": [without_profile(r) for r in con.execute("SELECT * FROM objets WHERE profil=?", (moi(),))],
                "igdb": igdb.keys() is not None, "version": VERSION, "photo": zxingcpp is not None, "apparence": look(), "profil": moi(), "profils": profiles()}


latest = {"version": "", "until": 0.0}
latest_lock = threading.Lock()


def numbers(version):
    return tuple(int(n) for n in version.split("."))


def new_version():
    """La version sortie depuis celle-ci, ou rien. GitHub est interrogé une fois par jour au plus."""
    if look()["nouveautes"] != "oui":
        return {"nouvelle": None}
    with latest_lock:
        if time.time() > latest["until"]:
            latest["until"] = time.time() + 86400
            try:
                tag = str(json.loads(http(RELEASES, timeout=6)).get("tag_name") or "")
                latest["version"] = tag[1:] if re.fullmatch(r"v\d{1,4}(\.\d{1,4}){2}", tag) else ""
            except (OSError, ValueError, AttributeError):  # hors ligne : on garde ce que l'on savait
                latest["until"] = time.time() + 3600
        found = latest["version"]
    return {"nouvelle": found if found and numbers(found) > numbers(VERSION) else None}


def save_igdb(h):
    data = h.json()
    igdb.save(data.get("id"), data.get("secret"))
    return {"igdb": True}


def forget_igdb(h):
    igdb.forget()
    return {"igdb": False}


ROUTES = [
    ("GET", r"/api/sante", lambda h: {"ok": True}),
    ("GET", r"/api/stats", stats_for),
    ("GET", r"/api/profils", lambda h: {"profils": profiles()}),
    ("POST", r"/api/session", login),
    ("DELETE", r"/api/session", close_session),
    ("POST", r"/api/profils", add_profile),
    ("PUT", r"/api/profil", lambda h: edit_profile(profile_fields(h.json()))),
    ("POST", r"/api/profil/photo", lambda h: profile_photo(h.body())),
    ("PUT", r"/api/profil/mdp", change_password),
    ("DELETE", r"/api/profil", delete_profile),
    ("GET", r"/api/tout", lambda h: everything()),
    ("GET", r"/api/nouveautes", lambda h: new_version()),
    ("GET", r"/api/recherche", lambda h: search(h.arg("q"), h.arg("console"))),
    ("GET", r"/api/code/(\d{1,20})", lambda h, code: barcode(code)),
    ("POST", r"/api/code/photo", lambda h: read_photo(h.body())),
    ("POST", r"/api/objets", lambda h: save_item(h.json())),
    ("PUT", r"/api/objets/(\d{1,15})", lambda h, i: save_item(h.json(), int(i))),
    ("DELETE", r"/api/objets/(\d{1,15})", lambda h, i: delete_item(int(i))),
    ("POST", r"/api/objets/(\d{1,15})/jaquette", lambda h, i: set_cover(int(i), h.body())),
    ("DELETE", r"/api/objets/(\d{1,15})/jaquette", lambda h, i: set_cover(int(i), None)),
    ("POST", r"/api/objets/(\d{1,15})/igdb", lambda h, i: set_cover(int(i), igdb_image(h.json().get("image")))),
    ("POST", r"/api/objets/(\d{1,15})/auto", lambda h, i: auto_cover(int(i))),
    ("POST", r"/api/objets/(\d{1,15})/modele", lambda h, i: use_model(int(i), h.json().get("modele"))),
    ("GET", r"/api/plateformes", lambda h: platforms(h.arg("q"))),
    ("GET", r"/api/produits", lambda h: products(h.arg("q"))),
    ("POST", r"/api/objets/(\d{1,15})/produit", lambda h, i: set_cover(int(i), product_photo(h.json().get("photo")))),
    ("POST", r"/api/objets/(\d{1,15})/fiche", lambda h, i: presentation(int(i), h.json().get("langue"))),
    ("GET", r"/api/objets/(\d{1,15})/licence", lambda h, i: series(int(i))),
    ("POST", r"/api/copie", restore),
    ("POST", r"/api/liste", lambda h: read_list(h.body(), h.arg("mois") == "1")),
    ("POST", r"/api/liste/ajout", lambda h: add_list(h.json())),
    ("POST", r"/api/consoles", lambda h: add_console(h.json())),
    ("DELETE", r"/api/consoles/(\d{1,15})", lambda h, i: delete_console(int(i))),
    ("POST", r"/api/apparence", lambda h: save_look(h.json())),
    ("POST", r"/api/igdb", save_igdb),
    ("DELETE", r"/api/igdb", forget_igdb),
]
# Tout le reste demande d'avoir choisi un profil
OPEN_ROUTES = {("GET", "/api/sante"), ("GET", "/api/stats"), ("GET", "/api/profils"), ("POST", "/api/session"), ("DELETE", "/api/session")}
ROUTES = [(m, re.compile(p), f) for m, p, f in ROUTES]


class Handler(BaseHTTPRequestHandler):
    server_version, sys_version, protocol_version, timeout = "boxspine", "", "HTTP/1.1", 60

    def log_message(self, fmt, *args):
        if len(args) > 1 and str(args[1]).startswith("5"):
            super().log_message(fmt, *args)

    def arg(self, name):
        return self.query.get(name, [""])[0]

    def token(self):
        try:
            found = SimpleCookie(self.headers.get("Cookie", "")).get("boxspine")
        except CookieError:
            return ""
        return found.value if found else ""

    def body(self):
        size = self.headers.get("Content-Length", "")
        if not size.isdigit() or int(size) > MAX_BODY:
            self.close_connection = True
            raise Refus("Fichier trop gros (25 Mo maximum).", 413)
        self.consumed = True
        return self.rfile.read(int(size))

    def json(self):
        try:
            data = json.loads(self.body() or b"{}")
        except ValueError:
            data = None
        if not isinstance(data, dict):
            raise Refus("Requête illisible.")
        return data

    def reply(self, content, kind="application/json; charset=utf-8", code=200, extra=()):
        stream = hasattr(content, "read")
        if not stream and not isinstance(content, bytes):
            content = json.dumps(content, ensure_ascii=False).encode()
        if not self.consumed and self.headers.get("Content-Length", "0") != "0":
            self.close_connection = True
        self.send_response(code)
        self.send_header("Content-Type", kind)
        self.send_header("Content-Length", str(content.seek(0, os.SEEK_END) if stream else len(content)))
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Content-Security-Policy", "default-src 'self'; img-src 'self' blob: data:; object-src 'none'; base-uri 'none'")
        if self.close_connection:
            self.send_header("Connection", "close")
        if self.cookie:
            secure = "; Secure" if self.headers.get("X-Forwarded-Proto") == "https" else ""
            self.send_header("Set-Cookie", self.cookie + secure)
        for key, value in extra or [("Cache-Control", "no-cache")]:
            self.send_header(key, value)
        self.end_headers()
        if self.command == "HEAD":
            return
        if stream:
            content.seek(0)
            shutil.copyfileobj(content, self.wfile, 1 << 20)
        else:
            self.wfile.write(content)

    def handle_any(self):
        self.consumed, self.cookie, actuel.id = False, "", None
        url = urllib.parse.urlsplit(self.path)
        self.query = urllib.parse.parse_qs(url.query)
        method = "GET" if self.command == "HEAD" else self.command
        try:
            # Un autre site ouvert dans le navigateur ne peut pas envoyer cet en-tête à notre place
            if method != "GET" and self.headers.get("X-Boxspine") != "1":
                raise Refus("Requête refusée.", 403)
            actuel.id = identify(self)
            # Profil changé dans un autre onglet : cette page montre encore l'ancien, elle ne doit rien enregistrer
            if method != "GET" and url.path != "/api/session" and actuel.id and self.headers.get("X-Profil") not in (None, str(actuel.id)):
                raise Refus("Le profil a changé dans un autre onglet. Recharge la page.", 409)
            for verb, pattern, action in ROUTES:
                match = pattern.fullmatch(url.path)
                if verb == method and match:
                    if (method, url.path) not in OPEN_ROUTES:
                        moi()
                    return self.reply(action(self, *match.groups()))
            if method != "GET":
                raise Refus("Introuvable.", 404)
            if re.match(r"/(api|apercu|produit|jaquettes)/", url.path):
                moi()
            if url.path == "/api/export.csv":
                name = f"boxspine-{datetime.now():%Y-%m-%d}.csv"
                return self.reply(export_csv(self.arg("langue")), "text/csv; charset=utf-8", extra=[
                    ("Content-Disposition", f'attachment; filename="{name}"'), ("Cache-Control", "no-store")])
            if url.path == "/api/copie.zip":
                name = f"boxspine-{datetime.now():%Y-%m-%d}.zip"
                with backup() as archive:
                    return self.reply(archive, "application/zip", extra=[
                        ("Content-Disposition", f'attachment; filename="{name}"'), ("Cache-Control", "no-store")])
            if match := re.fullmatch(r"/apercu/([a-z0-9_]{3,40})", url.path):
                return self.reply(igdb_image(match[1], "cover_big"), "image/jpeg", extra=[("Cache-Control", "max-age=86400")])
            if match := re.fullmatch(r"/produit/([0-9a-f]{20})", url.path):
                return self.reply(product_photo(match[1]), "image/jpeg", extra=[("Cache-Control", "max-age=86400")])
            if match := re.fullmatch(rf"/jaquettes/({COVER_NAME})", url.path):
                return self.send_file(COVERS / match[1], [("Cache-Control", "private, max-age=31536000, immutable")])
            if (match := re.fullmatch(r"/avatars/(.+)", url.path)) and PHOTO.fullmatch(match[1]):
                return self.send_file(AVATARS / match[1], [("Cache-Control", "max-age=31536000, immutable")])
            if (match := re.fullmatch(r"/materiel/([a-z0-9-]{1,40})\.jpg", url.path)) and match[1] in MODELS:
                return self.send_file(STATIC / "materiel" / f"{match[1]}.jpg", [("Cache-Control", "max-age=86400")])
            name = "index.html" if url.path == "/" else url.path[1:]
            if name in FILES:
                return self.send_file(STATIC / name)
            raise Refus("Introuvable.", 404)
        except Refus as exc:
            self.reply({"erreur": str(exc), **exc.details}, code=exc.code)
        except (BrokenPipeError, ConnectionResetError, TimeoutError):
            self.close_connection = True
        except Exception as exc:  # noqa: BLE001 - une requête ratée ne doit pas arrêter l'appli
            self.log_error("Erreur sur %s : %r", url.path, exc)
            self.reply({"erreur": "Quelque chose n'a pas marché. Réessaie."}, code=500)

    def send_file(self, path, extra=()):
        try:
            content = path.read_bytes()
        except FileNotFoundError:
            raise Refus("Introuvable.", 404) from None
        kind = {".js": "text/javascript", ".webmanifest": "application/manifest+json"}.get(path.suffix) or mimetypes.guess_type(path.name)[0]
        self.reply(content, kind + ("; charset=utf-8" if "image/png" not in kind and "jpeg" not in kind else ""), extra=extra)

    do_GET = do_HEAD = do_POST = do_PUT = do_DELETE = handle_any


FILES = {p.name for p in STATIC.iterdir() if p.is_file()}

def reset_password(name):
    with base() as con:
        return con.execute("UPDATE profils SET mdp='' WHERE nom=?", (name,)).rowcount > 0


if __name__ == "__main__":
    prepare()
    if sys.argv[1:2] in (["sans-mot-de-passe"], ["reset-password"]):
        if not reset_password(" ".join(sys.argv[2:])):
            sys.exit("Aucun profil de ce nom. / No profile with this name.")
        print("Mot de passe enlevé. / Password removed.")
        sys.exit()
    threading.Thread(target=fill_durations, daemon=True).start()
    print(f"Boxspine: http://localhost:{PORT}", flush=True)
    ThreadingHTTPServer((HOST, PORT), Handler).serve_forever()
