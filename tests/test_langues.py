"""Chaque texte de l'appli a sa traduction dans static/langue-*.js, avec les mêmes {valeurs}, et aucune ne sert plus à rien."""
import ast
import json
import re
import unittest
from html.parser import HTMLParser
from pathlib import Path

APPLI = Path(__file__).parent.parent
CHAINE = r'"((?:[^"\\]|\\.)*)"'
SANS = {"PlayStation", "Xbox", "Nintendo", "Boxspine", "Français", "English", "dev.twitch.tv", "http://localhost", "+", "−", "Neo Geo, Atari 2600…"}


def lire(nom):
    return (APPLI / nom).read_text(encoding="utf-8")


def dictionnaire(fichier):
    return json.loads("{" + fichier.read_text(encoding="utf-8").split("{", 1)[1].rstrip("; \n"))


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.textes, self.dans = set(), []

    def handle_starttag(self, balise, attributs):
        self.dans.append(balise)
        self.textes |= {v for k, v in attributs if k in ("aria-label", "title", "placeholder") and v}

    def handle_endtag(self, balise):
        while self.dans and self.dans.pop() != balise:
            pass

    def handle_data(self, texte):
        if "body" in self.dans and texte.strip():
            self.textes.add(" ".join(texte.split()))


def textes_page():
    page = Page()
    page.feed(lire("static/index.html"))
    return page.textes


def textes_script():
    code, trouves = lire("static/app.js"), set()
    chaines = lambda morceau: [json.loads(m[0]) for m in re.finditer(CHAINE, morceau) if not morceau[:m.start()].endswith("== ")]
    for appel in re.finditer(r"(?<![\w.])(t|pluriel)\(", code):
        debut = fin = appel.end()
        niveau, dans, virgule = 1, False, None
        while niveau:
            c = code[fin]
            if c == '"' and code[fin - 1] != "\\":
                dans = not dans
            elif not dans:
                niveau += (c in "([{") - (c in ")]}")
                virgule = virgule or (fin if c == "," and niveau == 1 else None)
            fin += 1
        if appel[1] == "t":
            trouves.update(chaines(code[debut:virgule or fin]))
        elif virgule:
            mots = chaines(code[virgule:fin])
            trouves.update(mots if len(mots) != 1 else [mots[0], mots[0] + "s"])
    for mots in re.findall(r"\[([^]]*)\]", re.search(r"const NOMS = (.*);", code)[1]):
        mots = chaines(mots)
        trouves.update(mots if len(mots) != 1 else [mots[0], mots[0] + "s"])
    trouves.update(chaines(re.search(r"const \[support, nom\] = (.*);", code)[1]))
    return {x for x in trouves if re.search(r"[A-ZÀ-Ý]| |^\w{4,}$", x)} - {"console", "accessoire"} | {"jeu", "console", "accessoire"}


def textes_serveur():
    trouves = set()
    for fichier in ("app.py", "liste.py"):
        for n in ast.walk(ast.parse(lire(fichier))):
            if isinstance(n, ast.Call) and getattr(n.func, "id", "") in ("Refus", "Illisible") and n.args:
                trouves |= {c.value for c in ast.walk(n.args[0]) if isinstance(c, ast.Constant) and isinstance(c.value, str)}
            if isinstance(n, ast.Assign) and isinstance(n.targets[0], ast.Subscript) and ast.unparse(n.targets[0]) == "out['message']":
                trouves.add(n.value.value)
            if isinstance(n, ast.Assign) and getattr(n.targets[0], "id", "") in ("GENRES", "FIELD_NAMES"):
                trouves |= {v.value for v in n.value.values}
    trouves.add("Quelque chose n'a pas marché. Réessaie.")
    return trouves


class Langues(unittest.TestCase):
    def test_tout_est_traduit(self):
        voulus = (textes_page() | textes_script() | textes_serveur()) - SANS
        for fichier in (APPLI / "static").glob("langue-*.js"):
            textes = dictionnaire(fichier)
            self.assertEqual((sorted(voulus - set(textes)), sorted(set(textes) - voulus)), ([], []), f"{fichier.name} : (manquants, en trop)")

    def test_memes_valeurs(self):
        for fichier in (APPLI / "static").glob("langue-*.js"):
            for texte, traduit in dictionnaire(fichier).items():
                self.assertEqual(set(re.findall(r"\{\w+\}", texte)), set(re.findall(r"\{\w+\}", traduit)), texte)


if __name__ == "__main__":
    unittest.main()
