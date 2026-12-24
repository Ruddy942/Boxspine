<p align="center"><img src="static/icone.svg" width="96" alt=""></p>
<h1 align="center">Boxspine</h1>
<p align="center">Ta collection de jeux vidéo physiques, hébergée chez toi.<br><a href="README.md">English</a> · Français</p>

![La collection, triée par licence](docs/images/collection.webp)

## Ce que fait Boxspine

- **Jeux, consoles et accessoires**, avec les jaquettes, pour toutes les plateformes.
- **Ce que tu possèdes vraiment** : boîte, notice, état du disque, édition, prix payé. Les jeux incomplets ont leur onglet.
- **Une vraie étagère** : tes jeux vus par la tranche, triés par licence, année ou note.
- **Je l'ai déjà ?** Scanne ou tape un code-barres en magasin pour le savoir.
- **Avancement** : à faire, en cours, fini ou abandonné, avec notes et statistiques. Pas d'idée ? Un jeu est tiré au hasard.
- **Licences** : vois les jeux qui te manquent et ajoute-les à tes envies.
- **Prêts** : retrouve qui t'a emprunté quoi.
- **Import** d'une liste Excel ou CSV, export quand tu veux.
- **Profils**, chacun avec sa collection et un mot de passe facultatif.
- En français et en anglais, sur ordinateur et téléphone.

<p align="center">
  <img src="docs/images/shelf.webp" width="49%" alt="Vue étagère">
  <img src="docs/images/game.webp" width="49%" alt="Fiche d'un jeu">
</p>
<p align="center">
  <img src="docs/images/stats.webp" width="70%" alt="Statistiques">
  <img src="docs/images/phone.webp" width="20.2%" alt="Sur téléphone">
</p>

## Installer

Avec Docker, télécharge ce dépôt, puis lance dans son dossier :

```
docker compose up -d
```

Ouvre `http://adresse-du-serveur:8090`. C'est tout.

[Guide d'installation](docs/install.fr.md) : sans Docker, mises à jour, mots de passe, tableau de bord.

## Jaquettes

Les jaquettes et les infos viennent d'[IGDB](https://www.igdb.com), avec une clé gratuite. Réglages → **Jaquettes en ligne** explique comment l'obtenir. Sans clé, tout s'ajoute à la main, avec tes propres photos.

## Importer ta liste

Une ligne par jeu, avec une colonne « Titre » et une colonne « Console ». La plupart des autres listes marchent telles quelles.

[Guide d'import](docs/import.fr.md) : colonnes et valeurs reconnues.

## Tes données

Ta collection reste sur ton serveur : une base SQLite et un dossier d'images. Pas de compte, pas de pistage, pas de pub. Réglages → **Copie de ma collection** enregistre tout dans un seul fichier.

Boxspine ne va en ligne que pour chercher des infos : IGDB (infos et jaquettes), Wikipédia (résumés) et UPCitemdb (codes-barres et photos d'accessoires).

## Sous le capot

Python et SQLite côté serveur, JavaScript simple dans le navigateur. Deux dépendances : Pillow (images) et zxing-cpp (codes-barres). Rien à compiler.

```
pip install -r requirements.txt
python -m unittest discover tests
```

Les textes anglais sont dans `static/langue-en.js`. Les tests signalent ceux qui ne sont pas traduits.

## Licence

Boxspine est gratuit pour un usage non commercial. Tu peux le modifier pour toi, proposer des améliorations ici et partager des extensions gratuites. Tu ne peux ni le vendre ni le redistribuer : partage plutôt le lien de cette page. Voir la [licence](LICENSE.md) (en anglais).

## Crédits

Infos des jeux : [IGDB](https://www.igdb.com). Résumés : [Wikipédia](https://www.wikipedia.org) (CC BY-SA). Photos du matériel : Wikimedia Commons, [sous leurs propres licences](static/credits.txt). Les jaquettes et les noms des jeux appartiennent à leurs propriétaires.
