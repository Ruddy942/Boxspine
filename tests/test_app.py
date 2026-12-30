"""Tests sans Internet : python3 -m unittest discover tests"""
import base64
import http.client
import io
import json
import os
import sqlite3
import sys
import tempfile
import threading
import unittest
import zipfile
from pathlib import Path

DOSSIER = tempfile.TemporaryDirectory(ignore_cleanup_errors=True)
os.environ["DATA_DIR"] = DOSSIER.name
sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).parent.parent))
import app  # noqa: E402
from PIL import Image  # noqa: E402

app.igdb.keys = lambda: None  # aucune recherche en ligne
app.latest["until"] = float("inf")


class Navigateur:
    """Un navigateur : garde son cookie d'une requête à l'autre."""

    def __init__(self):
        self.cookie = ""

    def __call__(self, methode, url, corps=None, **entetes):
        con = http.client.HTTPConnection("127.0.0.1", serveur.server_port, timeout=20)
        entetes = {"X-Boxspine": "1", **{k.replace("_", "-"): v for k, v in entetes.items()}}
        if self.cookie:
            entetes["Cookie"] = self.cookie
        if corps is not None and not isinstance(corps, bytes):
            corps = json.dumps(corps).encode()
        con.request(methode, url, corps, entetes)
        r = con.getresponse()
        contenu = r.read()
        if nouveau := r.getheader("Set-Cookie"):
            self.pose = nouveau
            self.cookie = "" if "Max-Age=0" in nouveau else nouveau.split(";")[0]
        con.close()
        return r.status, json.loads(contenu) if "json" in r.getheader("Content-Type", "") else contenu


def photo(couleur="red"):
    out = io.BytesIO()
    Image.new("RGB", (300, 400), couleur).save(out, "JPEG")
    return out.getvalue()


def setUpModule():
    global serveur
    app.prepare()
    serveur = app.ThreadingHTTPServer(("127.0.0.1", 0), app.Handler)
    threading.Thread(target=serveur.serve_forever, daemon=True).start()


def tearDownModule():
    serveur.shutdown()
    serveur.server_close()
    DOSSIER.cleanup()


class Tests(unittest.TestCase):
    def setUp(self):
        with app.base() as con:
            for table in ("objets", "sessions", "profils"):
                con.execute(f"DELETE FROM {table}")
        app.essais.clear()
        app.prepare()
        self.nav = Navigateur()
        self.un = self.nav("GET", "/api/profils")[1]["profils"][0]["id"]

    def ajoute(self, nav, titre="Jeu", **plus):
        code, o = nav("POST", "/api/objets", {"titre": titre, "console_id": 1, **plus})
        self.assertEqual(code, 200, o)
        return o

    def cree(self, nav, **profil):
        """Crée un profil, puis ouvre ce navigateur avec."""
        code, p = nav("POST", "/api/profils", profil)
        self.assertEqual(code, 200, p)
        self.assertEqual(nav("POST", "/api/session", {"profil": p["id"], "mdp": profil.get("mdp")})[0], 200)
        return p

    def titres(self, nav):
        return sorted(o["titre"] for o in nav("GET", "/api/tout")[1]["objets"])

    def test_un_seul_profil_ouvre_directement(self):
        self.ajoute(self.nav, "A")
        self.assertEqual(self.titres(Navigateur()), ["A"])
        self.assertNotIn("profil", self.nav("GET", "/api/tout")[1]["objets"][0])

    def test_collections_separees(self):
        a = self.ajoute(self.nav, "A", code_barres="12345678")
        self.nav("POST", f"/api/objets/{a['id']}/jaquette", photo())
        lea = Navigateur()
        self.assertEqual(lea("POST", "/api/profils", {"nom": "Tom"})[0], 200)
        self.assertEqual(self.titres(lea), ["A"])  # créer un profil ne change pas celui qu'on utilise
        profil = self.cree(lea, nom="Léa", avatar="coeur:3")
        self.assertEqual((profil["nom"], profil["avatar"], profil["protege"]), ("Léa", "coeur:3", False))
        self.assertEqual(self.titres(lea), [])
        self.ajoute(lea, "B", liste="envie")
        # Un nouveau venu doit choisir : rien ne sort avant
        inconnu = Navigateur()
        for methode, url in (("GET", "/api/tout"), ("GET", "/api/export.csv"), ("GET", "/api/copie.zip"), ("GET", f"/api/objets/{a['id']}/licence"),
                             ("PUT", f"/api/objets/{a['id']}"), ("POST", "/api/objets"), ("POST", "/api/profils"), ("POST", "/api/liste"),
                             ("DELETE", "/api/igdb"), ("GET", "/jaquettes/1-0123456789.jpg"), ("GET", "/apercu/abcd"), ("DELETE", "/api/profil")):
            self.assertEqual(inconnu(methode, url, {} if methode != "GET" else None)[0], 401, url)
        self.assertEqual(inconnu("POST", "/api/session", {"profil": self.un})[0], 200)
        self.assertEqual(self.titres(inconnu), ["A"])
        # Léa ne peut ni lire, ni modifier, ni supprimer le jeu de l'autre
        for methode, url, corps in (("PUT", "", {"titre": "X"}), ("DELETE", "", None), ("POST", "/jaquette", photo()), ("DELETE", "/jaquette", None),
                                    ("POST", "/fiche", {}), ("GET", "/licence", None), ("POST", "/auto", {})):
            self.assertEqual(lea(methode, f"/api/objets/{a['id']}{url}", corps)[0], 404, url)
        self.assertEqual(lea("PUT", f"/api/objets/{lea('GET', '/api/tout')[1]['objets'][0]['id']}", {"profil": self.un})[0], 200)
        self.assertEqual(self.titres(lea), ["B"])
        self.assertNotIn(b"A;", lea("GET", "/api/export.csv")[1])
        self.assertEqual(lea("GET", "/api/stats")[1]["jeux"], 0)
        self.assertEqual(lea("GET", "/api/stats")[1]["envies"], 1)
        self.assertEqual(lea("POST", "/api/liste", "Titre;Console\nA;PS5".encode())[1]["lignes"][0].get("deja"), None)

    def test_mot_de_passe(self):
        self.ajoute(self.nav, "A")
        self.assertEqual(self.nav("PUT", "/api/profil/mdp", {"nouveau": "abc"})[0], 400)
        code, p = self.nav("PUT", "/api/profil/mdp", {"nouveau": "secret1"})
        self.assertEqual((code, p["protege"]), (200, True))
        self.assertIn("HttpOnly", self.nav.pose)
        self.assertIn("SameSite=Strict", self.nav.pose)
        self.assertEqual(self.titres(self.nav), ["A"])
        autre = Navigateur()
        self.assertEqual(autre("GET", "/api/tout")[0], 401)
        self.assertEqual(autre("GET", "/api/stats")[0], 403)
        self.assertNotIn("mdp", autre("GET", "/api/profils")[1]["profils"][0])
        self.assertEqual(autre("POST", "/api/session", {"profil": self.un})[0], 403)
        self.assertEqual(autre("POST", "/api/session", {"profil": self.un, "mdp": "secret1"})[0], 200)
        # Changer : il faut l'ancien, et les autres appareils sont déconnectés
        self.assertEqual(self.nav("PUT", "/api/profil/mdp", {"ancien": "faux", "nouveau": "secret2"})[0], 403)
        self.assertEqual(self.nav("PUT", "/api/profil/mdp", {"ancien": "secret1", "nouveau": "secret2"})[0], 200)
        self.assertEqual(autre("GET", "/api/tout")[0], 401)
        self.assertEqual(self.nav("GET", "/api/tout")[0], 200)
        # Tableau de bord
        basic = "Basic " + base64.b64encode("Player 1:secret2".encode()).decode()
        self.assertEqual(Navigateur()("GET", "/api/stats", Authorization=basic)[1]["jeux"], 1)
        self.assertEqual(Navigateur()("GET", "/api/tout", Authorization=basic)[0], 401)
        # Enlever
        self.assertEqual(self.nav("PUT", "/api/profil/mdp", {"nouveau": ""})[0], 403)
        self.assertEqual(self.nav("PUT", "/api/profil/mdp", {"ancien": "secret2", "nouveau": ""})[1]["protege"], False)
        self.assertEqual(Navigateur()("GET", "/api/tout")[0], 200)

    def test_essais_limites(self):
        self.nav("PUT", "/api/profil/mdp", {"nouveau": "secret1"})
        autre = Navigateur()
        codes = [autre("POST", "/api/session", {"profil": self.un, "mdp": "non"})[0] for _ in range(6)]
        self.assertEqual(codes, [403] * 5 + [429])
        self.assertEqual(autre("POST", "/api/session", {"profil": self.un, "mdp": "secret1"})[0], 429)

    def test_deconnexion_et_cookie_faux(self):
        self.nav("PUT", "/api/profil/mdp", {"nouveau": "secret1"})
        ancien = self.nav.cookie
        self.assertEqual(self.nav("DELETE", "/api/session")[0], 200)
        self.nav.cookie = ancien
        self.assertEqual(self.nav("GET", "/api/tout")[0], 401)
        self.nav.cookie = "boxspine=nimporte; a=b"
        self.assertEqual(self.nav("GET", "/api/tout")[0], 401)
        with app.base() as con:
            self.assertFalse([r for r in con.execute("SELECT jeton FROM sessions") if r["jeton"] in ancien])

    def test_supprimer_profil(self):
        self.assertEqual(self.nav("DELETE", "/api/profil", {})[0], 400)  # le seul
        self.ajoute(self.nav, "A")
        lea = Navigateur()
        self.cree(lea, nom="Léa", mdp="motdepasse")
        b = self.ajoute(lea, "B")
        jaquette = lea("POST", f"/api/objets/{b['id']}/jaquette", photo())[1]["jaquette"]
        avatar = lea("POST", "/api/profil/photo", photo("blue"))[1]["avatar"]
        self.assertEqual(Navigateur()("GET", f"/avatars/{avatar}")[1][:3], b"\xff\xd8\xff")
        self.assertEqual(lea("DELETE", "/api/profil", {"mdp": "faux"})[0], 403)
        self.assertEqual(self.titres(lea), ["B"])
        self.assertEqual(lea("DELETE", "/api/profil", {"mdp": "motdepasse"})[0], 200)
        self.assertFalse((app.COVERS / jaquette).exists())
        self.assertFalse((app.AVATARS / avatar).exists())
        self.assertEqual(self.titres(self.nav), ["A"])
        self.assertEqual(self.titres(lea), ["A"])  # il ne reste qu'un profil, sans mot de passe

    def test_nom_et_avatar(self):
        self.assertEqual(self.nav("PUT", "/api/profil", {"nom": "  Ma   Pomme "})[1]["nom"], "Ma Pomme")
        self.assertEqual(self.nav("PUT", "/api/profil", {"nom": " "})[0], 400)
        for faux in ("../x", "photo-00.jpg", "coeur:9", 3):
            self.assertEqual(self.nav("PUT", "/api/profil", {"avatar": faux})[0], 400)
        self.assertEqual(self.nav("POST", "/api/profils", {"nom": "ma pomme"})[0], 400)
        a = self.nav("POST", "/api/profil/photo", photo())[1]["avatar"]
        self.nav("PUT", "/api/profil", {"avatar": "coeur:1"})
        self.assertFalse((app.AVATARS / a).exists())
        self.assertEqual(self.nav("POST", "/api/profil/photo", b"rien")[0], 400)
        for chemin in ("/avatars/../boxspine.db", "/avatars/..%2fboxspine.db", "/avatars/photo-x.jpg"):
            self.assertEqual(self.nav("GET", chemin)[0], 404)

    def test_autre_onglet(self):
        self.cree(self.nav, nom="Léa")
        self.assertEqual(self.nav("POST", "/api/objets", {"titre": "A", "console_id": 1}, X_Profil=str(self.un))[0], 409)
        self.assertEqual(self.titres(self.nav), [])

    def test_apparence_par_profil(self):
        self.nav("POST", "/api/apparence", {"theme": "xbox"})
        lea = Navigateur()
        self.cree(lea, nom="Léa")
        self.assertEqual(lea("GET", "/api/tout")[1]["apparence"]["theme"], "sombre")
        self.nav("POST", "/api/session", {"profil": self.un})
        self.assertEqual(self.nav("GET", "/api/tout")[1]["apparence"]["theme"], "xbox")

    def test_boutons(self):
        self.assertEqual(self.nav("GET", "/api/tout")[1]["apparence"]["boutons"], "neutre")  # choix de départ
        for style in ("auto", "neutre", "playstation", "xbox", "nintendo"):
            self.assertEqual(self.nav("POST", "/api/apparence", {"boutons": style})[0], 200)
            self.assertEqual(self.nav("GET", "/api/tout")[1]["apparence"]["boutons"], style)
        self.assertEqual(self.nav("POST", "/api/apparence", {"boutons": "autre"})[0], 400)

    def test_copie_d_un_profil_dans_un_autre(self):
        for i, titre in enumerate(("C", "A", "B")):
            o = self.ajoute(self.nav, titre)
            if i < 2:
                self.nav("POST", f"/api/objets/{o['id']}/jaquette", photo())
        copie = self.nav("GET", "/api/copie.zip")[1]
        self.assertNotIn("mdp", zipfile.ZipFile(io.BytesIO(copie)).read("boxspine.json").decode())
        lea = Navigateur()
        self.cree(lea, nom="Léa")
        self.ajoute(lea, "Z")
        self.assertEqual(lea("POST", "/api/copie", copie), (200, {"objets": 3, "perdues": 0}))
        siens = sorted(lea("GET", "/api/tout")[1]["objets"], key=lambda o: o["id"])
        self.assertEqual([o["titre"] for o in siens], ["C", "A", "B"])  # l'ordre d'ajout reste le même
        self.nav("POST", "/api/session", {"profil": self.un})
        miens = self.nav("GET", "/api/tout")[1]["objets"]
        self.assertFalse({o["jaquette"] for o in siens if o["jaquette"]} & {o["jaquette"] for o in miens})
        self.assertFalse({o["id"] for o in siens} & {o["id"] for o in miens})
        lea("DELETE", "/api/profil", {})
        for o in miens:
            if o["jaquette"]:
                self.assertEqual(self.nav("GET", f"/jaquettes/{o['jaquette']}")[0], 200)
        # Et dans le même profil : les numéros et les images ne changent pas
        self.assertEqual(self.nav("POST", "/api/copie", copie)[0], 200)
        self.assertEqual({(o["id"], o["jaquette"]) for o in self.nav("GET", "/api/tout")[1]["objets"]}, {(o["id"], o["jaquette"]) for o in miens})
        self.assertEqual(len(list(app.COVERS.iterdir())), 2)

    def test_langue(self):
        self.assertEqual(self.nav("GET", "/api/tout")[1]["apparence"]["langue"], "")  # celle du navigateur
        self.assertEqual(self.nav("POST", "/api/apparence", {"langue": "en", "monnaie": "USD"})[1]["langue"], "en")
        self.assertEqual(self.nav("POST", "/api/apparence", {"langue": "xx"})[0], 400)
        erreur = self.nav("POST", "/api/objets", {"titre": "A", "console_id": 1, "note": 11})[1]
        self.assertEqual(erreur["erreur"], "« Note » doit être entre 0 et 10.")
        self.assertEqual((erreur["modele"], erreur["valeurs"]), ("« {champ} » doit être entre {min} et {max}.", {"champ": "Note", "min": 0, "max": 10}))

    def test_resume_dans_la_langue(self):
        articles = {("fr", "Halo"): ("Halo", "jeu vidéo de 2001", "Un jeu."), ("en", "Halo"): ("Halo", "2001 video game", "A game."), ("fr", "Seul"): ("Seul", "jeu vidéo", "Texte.")}

        def wikipedia(langue, gsrsearch, **autres):
            titre, sujet, texte = articles.get((langue, gsrsearch.split()[0]), ("Halo (franchise)", "Video game series", "Non."))
            return [{"title": titre, "description": sujet, "extract": texte, "fullurl": f"https://{langue}.wikipedia.org/wiki/{titre}"}]
        vrai, app.wikipedia = app.wikipedia, wikipedia
        self.addCleanup(setattr, app, "wikipedia", vrai)
        halo, seul = self.ajoute(self.nav, "Halo")["id"], self.ajoute(self.nav, "Seul")["id"]
        with app.base() as con:
            image = app.store_image(halo, photo(), (100, 100))
            con.execute("UPDATE objets SET images=?, fiche_le='2026' WHERE id=?", (json.dumps([image]), halo))
        fiche = lambda i, langue: self.nav("POST", f"/api/objets/{i}/fiche", {"langue": langue})[1]
        self.assertEqual([fiche(halo, x)["resume"] for x in ("en", "en", "fr")], ["A game.", "A game.", "Un jeu."])
        self.assertEqual(json.loads(fiche(halo, "en")["images"]), [image])  # les images restent
        self.assertTrue((app.COVERS / image).exists())
        self.assertEqual([fiche(seul, x)["resume"] for x in ("fr", "en")], ["Texte."] * 2)  # pas d'article anglais : on garde le français
        for sujet, bon in (("Action-adventure game", True), ("2005 video game", True), ("Video game franchise", False), ("", False)):
            self.assertEqual(app.about_game("en", sujet, ""), bon, sujet)

    def test_vendu_en_boite(self):
        boite, demat = {"external_games": [{"game_release_format": 2}, {}]}, {"external_games": [{"game_release_format": 1}, {}], "first_release_date": 1400000000}
        for jeu, attendu in (({"game_type": 0} | demat, True), ({"game_type": 4} | demat, False), ({"game_type": 4} | boite, True), ({"game_type": 4}, True),
                             ({"game_type": 9, "parent_game": {"game_type": 4}} | demat, False), ({"game_type": 9, "parent_game": {"game_type": 0}} | demat, True)):
            self.assertEqual(app.boxed(jeu), attendu, jeu)

    def test_genres_enregistres_en_francais(self):
        for texte, attendu in (("Adventure, Role-playing (RPG)", "Aventure, Jeu de rôle"), ("Tir,Perso", "Tir, Perso"), ("", "")):
            self.assertEqual(self.ajoute(self.nav, genre=texte)["genre"], attendu)
        for genre in app.GENRES.values():  # affiché en anglais puis enregistré, un genre reste le même
            self.assertEqual(app.clean({"genre": app.TRADUCTIONS["en"][genre]})["genre"], genre)

    def test_export_anglais_reimporte(self):
        champs = {"format": "numerique", "etat": "tres_bon", "avancement": "fini", "edition": "Collector", "code_barres": "12345678", "prete_a": "Tom",
                  "prete_le": "2025-03-04", "genre": "Jeu de rôle, Tir", "developpeur": "D", "editeur": "E", "notes": "=1+1", "licence": "L", "prix": 19.99,
                  "date_achat": "2025-01-02", "fini_le": "2025-02-03", "note": 8, "annee": 2020, "duree": 12.5, "boite": 0, "notice": 1, "hs": 1}
        avant = self.ajoute(self.nav, "Un, deux", **champs)
        self.ajoute(self.nav, "Pad", type="accessoire", liste="envie", quantite=3)
        for url in ("/api/export.csv", "/api/export.csv?langue=en"):
            contenu = self.nav("GET", url)[1]
            code, lu = self.nav("POST", "/api/liste?mois=1", contenu)
            self.assertEqual((code, lu["illisibles"], len(lu["lignes"])), (200, 0, 2), url)
            jeu, manette = sorted(lu["lignes"], key=lambda ligne: ligne["titre"], reverse=True)
            self.assertEqual({k: jeu[k] for k in champs} | {"genre": app.clean(jeu)["genre"]}, {k: avant[k] for k in champs}, url)
            self.assertEqual((manette["type"], manette["liste"], manette["quantite"]), ("accessoire", "envie", 3))
        self.assertIn(b"Title,Console,Type", contenu)

    def test_dates_americaines(self):
        lire = lambda dates, mois: [ligne["date_achat"] for ligne in app.liste.read(("Titre;Date d'achat\n" + "\n".join(f"J;{d}" for d in dates)).encode(), lambda x: False, mois)[0]]
        self.assertEqual(lire(["03/04/2025"], False), ["2025-04-03"])
        self.assertEqual(lire(["03/04/2025"], True), ["2025-03-04"])
        self.assertEqual(lire(["03/04/2025", "12/24/2025"], False), ["2025-03-04", "2025-12-24"])  # une seule date suffit à trancher
        self.assertEqual(lire(["03/04/2025", "24/12/2025"], True), ["2025-04-03", "2025-12-24"])
        self.assertEqual(lire(["2025-03-04"], True), ["2025-03-04"])

    def test_modeles_a_remplir(self):
        for nom in ("modele-boxspine.csv", "boxspine-template.csv"):
            lignes, inconnues = app.liste.read((app.STATIC / nom).read_bytes(), lambda x: False)
            self.assertEqual((len(lignes), inconnues), (2, []), nom)
            self.assertEqual((lignes[0]["avancement"], lignes[0]["note"], lignes[0]["prix"], lignes[0]["hs"], lignes[1]["notice"]), ("fini", 8, 19.99, False, False))

    def test_autre_site_refuse(self):
        self.assertEqual(self.nav("POST", "/api/objets", {"titre": "A", "console_id": 1}, X_Boxspine="0")[0], 403)

    def test_nouvelle_version(self):
        self.addCleanup(app.latest.update, version="", until=float("inf"))
        self.addCleanup(setattr, app, "http", app.http)
        def sortie(tag):
            def http(url, **_):
                self.appels += 1
                if tag is None:
                    raise OSError
                return json.dumps({"tag_name": tag}).encode()
            self.appels, app.http = 0, http
            app.latest.update(version="", until=0)
            return self.nav("GET", "/api/nouveautes")[1]["nouvelle"]
        major, minor, patch = app.numbers(app.VERSION)
        self.assertEqual(sortie(f"v{major}.{minor + 10}.0"), f"{major}.{minor + 10}.0")
        self.nav("GET", "/api/nouveautes")
        self.assertEqual(self.appels, 1)  # une fois par jour
        for tag in (f"v{app.VERSION}", "v0.9.9", "n'importe quoi", None):
            self.assertIsNone(sortie(tag), tag)
        self.nav("POST", "/api/apparence", {"nouveautes": "non"})
        self.assertIsNone(sortie("v99.0.0"))
        self.assertEqual(self.appels, 0)
        self.assertEqual(self.nav("GET", "/api/tout")[1]["version"], app.VERSION)

    def test_mot_de_passe_oublie(self):
        self.nav("PUT", "/api/profil/mdp", {"nouveau": "secret1"})
        import subprocess
        r = subprocess.run([sys.executable, str(Path(app.__file__)), "sans-mot-de-passe", "player", "1"], capture_output=True, text=True,
                           env={**os.environ, "PYTHONIOENCODING": "utf8"}, encoding="utf8")
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertIn("enlevé", r.stdout)
        self.assertEqual(Navigateur()("GET", "/api/tout")[0], 200)


    def test_envie_possedee(self):
        """Ajouter à la collection un jeu attendu le retire des envies, pas ceux d'une autre console."""
        envie = self.ajoute(self.nav, "Grand Jeu : Zéro", liste="envie", notes="pour Noël")
        autre = self.ajoute(self.nav, "Grand Jeu Zéro", liste="envie", console_id=2)
        neuf = self.ajoute(self.nav, "grand jeu zero")
        self.assertEqual(neuf["envies_retirees"], [envie["id"]])
        self.assertEqual(neuf["notes"], "pour Noël")
        ids = [o["id"] for o in self.nav("GET", "/api/tout")[1]["objets"]]
        self.assertNotIn(envie["id"], ids)
        self.assertIn(autre["id"], ids)


class Migration(unittest.TestCase):
    def test_ancienne_base(self):
        """Une collection d'avant les profils se retrouve dans le premier."""
        with app.base() as con:
            con.execute("DELETE FROM objets")
            con.execute("DROP INDEX objets_profil")
            con.execute("ALTER TABLE objets DROP COLUMN profil")
            con.execute("DROP TABLE sessions")
            con.execute("DROP TABLE profils")
            con.execute("INSERT INTO objets(titre, console_id, ajoute_le) VALUES ('Vieux', 1, '2020')")
        app.prepare()
        self.assertEqual([o["titre"] for o in Navigateur()("GET", "/api/tout")[1]["objets"]], ["Vieux"])


if __name__ == "__main__":
    unittest.main()
