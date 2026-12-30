"""Lecture d'une liste de jeux Excel (.xlsx) ou CSV : trouve les colonnes et traduit les valeurs, sans rien enregistrer."""
import csv
import io
import posixpath
import re
import unicodedata
import xml.etree.ElementTree as ET
import zipfile
import zlib
from datetime import date, datetime, timedelta

MAX_ROWS, MAX_COLUMNS, MAX_XML = 5000, 60, 60_000_000


class Illisible(Exception):
    """Fichier que l'on ne sait pas lire, avec le message à montrer et ses valeurs."""

    def __init__(self, message, **values):
        super().__init__(message)
        self.values = values


def normal(text):
    text = unicodedata.normalize("NFKD", text.lower())
    return re.sub(r"[^a-z0-9]+", " ", "".join(c for c in text if not unicodedata.combining(c))).strip()


# ------------------------------------------------------------------ colonnes
# Champ -> en-têtes reconnus, en français et en anglais (sans accents ni ponctuation)
HEADERS = {
    "titre": "titre|titres|titre du jeu|jeu|jeux|jeux video|nom|nom du jeu|title|titles|game|games|game title|game name|name|product name",
    "console": "console|consoles|plateforme|plateformes|plate forme|platform|platforms|support|systeme|system|machine|console name",
    "type": "type|categorie|category",
    "liste": "liste|list|envie|envies|wishlist",
    "format": "format|physique numerique|physical digital",
    "boite": "boite|boitier|box|case",
    "notice": "notice|manuel|livret|manual",
    "hs": "hs|disque hs|cartouche hs|en panne|broken|disc broken|not working",
    "etat": "etat|etat du jeu|condition",
    "edition": "edition|version|variant",
    "code_barres": "code barres|code barre|codes barres|ean|ean13|upc|barcode|gtin",
    "prix": "prix|prix paye|prix d achat|prix achat|cout|price|price paid|paid|purchase price|cost",
    "date_achat": "date achat|date d achat|achete le|achat|purchase date|date purchased|bought|acquired|date acquired",
    "avancement": "avancement|statut|status|progression|progress|fini|finis|termine|termines|finished|completed|beaten|completion|play status",
    "note": "note|ma note|notation|note sur 10|rating|my rating|score",
    "prete_a": "prete a|prete|pret|loaned to|lent to|borrower",
    "prete_le": "prete le|date pret|date du pret|loan date|lent on",
    "fini_le": "fini le|termine le|date de fin|date fin|date finished|finish date|completion date|completed on",
    "annee": "annee|annee de sortie|sortie|date de sortie|year|release year|release date|released",
    "genre": "genre|genres",
    "developpeur": "developpeur|developpeurs|studio|developer|developers",
    "editeur": "editeur|editeurs|publisher|publishers",
    "notes": "notes|mes notes|commentaire|commentaires|remarque|remarques|comment|comments|description",
    "licence": "licence|serie|saga|franchise|series",
    "etiquettes": "etiquettes|etiquette|tags|tag",
    "quantite": "quantite|qte|nombre|quantity|qty|copies",
    "duree": "duree|duree du jeu|temps|heures|playtime|hours|time to beat",
}
HEADERS = {name: field for field, names in HEADERS.items() for name in names.split("|")}
HEADERS |= {field.replace("_", " "): field for field in set(HEADERS.values())}

YES = {"oui", "o", "x", "1", "vrai", "true", "yes", "y", "ok"}
NO = {"non", "n", "0", "faux", "false", "no"}
WORDS = {
    "type": {"jeu": "jeu jeux game games", "console": "console consoles system systems",
             "accessoire": "accessoire accessoires manette manettes accessory accessories controller controllers"},
    "liste": {"collection": "collection possede owned", "envie": "envie envies souhait souhaits wishlist wanted"},
    "format": {"physique": "physique boite disque cartouche physical disc cartridge",
               "numerique": "numerique demat dematerialise digital download psn steam eshop"},
    "etat": {"neuf": "neuf|sous blister|new|sealed|mint", "tres_bon": "tres bon|tres bon etat|tbe|comme neuf|very good|like new|excellent|near mint",
             "bon": "bon|bon etat|be|good", "moyen": "moyen|etat moyen|correct|acceptable|fair|ok", "abime": "abime|mauvais|mauvais etat|poor|bad|damaged"},
    "avancement": {"fini": "fini|finis|termine|terminee|complete|completed|finished|beaten|done|platine|100|mastered",
                   "en_cours": "en cours|commence|playing|in progress|started|ongoing|now playing",
                   "abandonne": "abandonne|arrete|dropped|abandoned|shelved|retired",
                   "a_faire": "a faire|a finir|pas fini|pas commence|non commence|non fini|backlog|unplayed|not started|to play|unfinished"},
}
WORDS = {field: {normal(word): key for key, words in choices.items() for word in [key, *(words.split("|") if "|" in words else words.split())]}
         for field, choices in WORDS.items()}


def as_date(value, month_first=False):
    if isinstance(value, float):  # Excel compte les jours depuis fin 1899
        return (date(1899, 12, 30) + timedelta(days=int(value))).isoformat() if 20000 < value < 80000 else None
    text = re.split(r"[T ]\d", value.strip())[0]
    if month_first:
        text = re.sub(r"^(\d{1,2})([/.-])(\d{1,2})(?=[/.-]\d)", r"\3\2\1", text)
    for pattern in ("%Y-%m-%d", "%d/%m/%Y", "%d/%m/%y", "%d-%m-%Y", "%d.%m.%Y", "%Y/%m/%d"):
        try:
            return datetime.strptime(text, pattern).date().isoformat()
        except ValueError:
            pass
    return None


def months_first(cells, default):
    """12/24/2025 ou 24/12/2025 ? Un nombre au-dessus de 12 dans la colonne donne la réponse, sinon c'est l'habitude du pays."""
    pairs = [(int(m[1]), int(m[2])) for c in cells if isinstance(c, str) and (m := re.match(r"(\d{1,2})[/.-](\d{1,2})[/.-]\d", c.strip()))]
    if any(first > 12 for first, _ in pairs):
        return False
    return default or any(second > 12 for _, second in pairs)


def as_number(value):
    if isinstance(value, float):
        return value
    text = re.sub(r"[^\d.,-]", "", value)
    if "," in text and "." in text:  # le dernier signe est celui des décimales
        text = text.replace("." if text.rfind(",") > text.rfind(".") else ",", "")
    try:
        return float(text.replace(",", "."))
    except ValueError:
        return None


def as_text(value):
    if isinstance(value, float):
        return str(int(value)) if value.is_integer() else str(value)
    value = value.strip()
    return value[1:] if re.match(r"'[=+\-@]", value) else value  # apostrophe ajoutée par notre export


def translate(field, value, month_first=False):
    """Valeur d'une cellule -> champs de l'appli, ou None si on ne la comprend pas."""
    text = as_text(value)
    word = normal(text)
    if field in ("date_achat", "prete_le", "fini_le"):
        found = as_date(value, month_first)
        return found and {field: found}
    if field == "avancement":
        if found := as_date(value, month_first):
            return {"avancement": "fini", "fini_le": found}
        word = "fini" if word in YES else "a faire" if word in NO else word
    if field == "liste" and word in YES | NO:
        return {"liste": "envie" if word in YES else "collection"}
    if field == "etat" and word in ("complet", "complete", "cib"):
        return {"boite": True, "notice": True}
    if field == "etat" and word in ("loose", "sans boite"):
        return {"boite": False, "notice": False}
    if field == "etat" and word in ("hs", "disque hs", "cartouche hs", "en panne", "ne marche plus", "broken", "not working", "for parts"):
        return {"hs": True}
    if field in WORDS:
        return {field: WORDS[field][word]} if word in WORDS[field] else None
    if field in ("boite", "notice", "hs"):
        return {field: word in YES} if word in YES | NO else None
    if field == "annee":
        found = as_date(value, month_first) or (match[0] if (match := re.search(r"(19[5-9]|20\d)\d", text)) else None)
        return found and {"annee": int(found[:4])}
    if field == "note":
        if match := re.fullmatch(r"([\d.,]+)\s*/\s*(\d+)", text):
            number, top = as_number(match[1]), int(match[2])
        else:
            number, top = as_number(value), 100 if "%" in text else 10
        if number is None or not top or not 0 <= number <= top:
            return None
        return {"note": int(number / top * 10 + 0.5)}
    if field in ("prix", "quantite", "duree"):
        low, high = {"prix": (0, 1_000_000), "quantite": (1, 99), "duree": (0.1, 5000)}[field]
        number = as_number(value)
        return {field: int(number) if field == "quantite" else round(number, 2)} if number is not None and low <= number <= high else None
    if field == "code_barres":
        digits = re.sub(r"\D", "", text)
        return {field: digits} if 6 <= len(digits) <= 14 else None
    if field == "prete_a" and word in NO:
        return {}
    return {field: text}


# ------------------------------------------------------------------ fichiers
def read_csv(raw):
    for encoding in (["utf-16"] if raw[:2] in (b"\xff\xfe", b"\xfe\xff") else ["utf-8-sig", "cp1252", "latin-1"]):
        try:
            text = raw.decode(encoding)
            break
        except UnicodeDecodeError:
            continue
    else:
        raise Illisible("Fichier illisible.")
    if "\0" in text:
        raise Illisible("Format non pris en charge. Utilise un fichier Excel (.xlsx) ou CSV.")
    lines = [line for line in text.splitlines()[:20] if line.strip()]
    sep = max(";\t,|", key=lambda c: (sum(c in line for line in lines), sum(line.count(c) for line in lines)))
    headed = lines and any(normal(cell) in HEADERS for cell in lines[0].split(sep)) and sep in lines[0]
    if not headed and sum(sep in line for line in lines) < max(1, len(lines) * 0.8):  # une simple liste de titres, qui peuvent contenir des virgules
        return [("", [[line] for line in text.splitlines()])]
    try:
        return [("", list(csv.reader(io.StringIO(text), delimiter=sep)))]
    except csv.Error:
        raise Illisible("Fichier illisible.") from None


def read_xlsx(raw):
    def tree(name):
        if archive.getinfo(name).file_size > MAX_XML:
            raise Illisible("Fichier trop gros.")
        content = archive.read(name)
        if b"<!DOCTYPE" in content[:2000]:
            raise ValueError
        root = ET.fromstring(content)
        for node in root.iter():
            node.tag = node.tag.rpartition("}")[2]
        return root

    def words(node):  # sans les indications de prononciation (rPh)
        return "".join(t.text or "" for part in ([node] + node.findall("r")) for t in part.findall("t"))

    try:
        with zipfile.ZipFile(io.BytesIO(raw)) as archive:
            names = set(archive.namelist())
            book = tree("xl/workbook.xml")
            links = {r.get("Id"): r.get("Target") for r in tree("xl/_rels/workbook.xml.rels")}
            strings = [words(si) for si in tree("xl/sharedStrings.xml").findall("si")] if "xl/sharedStrings.xml" in names else []
            settings = book.find("workbookPr")
            shift = 1462 if settings is not None and settings.get("date1904") in ("1", "true") else 0
            pages = []
            for sheet in book.iter("sheet"):
                target = links.get(next((v for k, v in sheet.attrib.items() if k.endswith("}id")), ""), "")
                path = target.lstrip("/") if target.startswith("/") else posixpath.normpath(f"xl/{target}")
                if sheet.get("state", "visible") != "visible" or path not in names or "worksheets/" not in path:
                    continue
                rows = []
                for row in tree(path).iter("row"):
                    cells = {}
                    for index, cell in enumerate(row.findall("c")):
                        letters = re.match(r"[A-Z]+", cell.get("r", ""))
                        if letters:
                            index = 0
                            for letter in letters[0]:
                                index = index * 26 + ord(letter) - 64
                            index -= 1
                        kind, value = cell.get("t", "n"), cell.findtext("v")
                        if index >= MAX_COLUMNS or kind == "e":
                            continue
                        if kind == "inlineStr":
                            cells[index] = words(cell.find("is"))
                        elif value is None:
                            continue
                        elif kind == "s":
                            cells[index] = strings[int(value)]
                        elif kind == "n":
                            number = float(value)
                            cells[index] = number + shift if shift and 20000 < number < 80000 else number
                        else:
                            cells[index] = value
                    rows.append([cells.get(i, "") for i in range(max(cells, default=-1) + 1)])
                pages.append((sheet.get("name", ""), rows))
            return pages
    except (zipfile.BadZipFile, zlib.error, KeyError, IndexError, ValueError, AttributeError, TypeError, ET.ParseError, NotImplementedError, RuntimeError, EOFError):
        raise Illisible("Ce fichier Excel est illisible. Enregistre-le à nouveau en .xlsx, ou en CSV.") from None


def find_columns(rows, is_console):
    """(numéro de la première ligne de jeux, {colonne: champ})"""
    for start, row in enumerate(rows[:15]):
        fields = {}
        for i, cell in enumerate(row):
            field = HEADERS.get(normal(as_text(cell)))
            if field and field not in fields.values():
                fields[i] = field
        # Une seule colonne reconnue peut aussi être un jeu qui s'appelle « Games » : on ne l'accepte qu'en première ligne
        if "titre" in fields.values() and (len(fields) > 1 or start == 0):
            return start + 1, fields
    # Pas d'en-têtes : la colonne des consoles se reconnaît à son contenu, les titres sont la première autre colonne de texte
    filled = {}
    for row in rows:
        for i, cell in enumerate(row):
            if as_text(cell):
                filled.setdefault(i, []).append(cell)
    consoles = [i for i, cells in filled.items() if sum(is_console(as_text(c)) for c in cells) > len(cells) * 0.6]
    texts = [i for i, cells in sorted(filled.items()) if i not in consoles and sum(isinstance(c, str) and bool(re.search(r"[^\W\d]", c)) for c in cells) > len(cells) * 0.5]
    if not texts:
        return 0, {}
    return 0, {texts[0]: "titre", **({consoles[0]: "console"} if consoles else {})}


def read(raw, is_console, month_first=False):
    """Le contenu d'un fichier : ([{titre, console, ...}], [cellules non comprises])"""
    if raw[:4] == b"PK\x03\x04":
        pages = read_xlsx(raw)
    elif raw[:4] in (b"\xd0\xcf\x11\xe0", b"%PDF"):
        raise Illisible("Format non pris en charge. Utilise un fichier Excel (.xlsx) ou CSV.")
    else:
        pages = read_csv(raw)
    found, unknown = [], []
    for page, rows in pages:
        for start, row in enumerate(rows[:15]):  # une colonne de titres par console
            heads = {i: as_text(cell) for i, cell in enumerate(row) if as_text(cell)}
            if len(set(heads.values())) > 1 and all(is_console(h) for h in heads.values()):
                rows = [["Titre", "Console"], *([line[i], head] for i, head in heads.items() for line in rows[start + 1:] if i < len(line))]
                break
        start, columns = find_columns(rows, is_console)
        american = {i: months_first([row[i] for row in rows[start:] if i < len(row)], month_first) for i in columns}
        for row in rows[start:]:
            item = {}
            for i, field in columns.items():
                cell = row[i] if i < len(row) else ""
                if as_text(cell) == "":
                    continue
                value = translate(field, cell, american[i])
                if value is None:
                    unknown.append((field, as_text(cell)[:60]))
                else:
                    item = {**value, **item} if field == "avancement" else {**item, **value}
            if not item.get("titre"):
                continue
            if item.get("fini_le"):
                item.setdefault("avancement", "fini")
            if not item.get("console"):  # un onglet par console
                item["console"] = page if is_console(page) else ""
            found.append(item)
            if len(found) > MAX_ROWS:
                raise Illisible("Liste trop longue ({n} lignes maximum).", n=MAX_ROWS)
    if not found:
        raise Illisible("Aucun jeu trouvé dans ce fichier. Il faut au moins une colonne « Titre ».")
    return found, unknown
