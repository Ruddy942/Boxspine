# Importer une liste

Réglages → **Importer une liste**. Un aperçu s'affiche avant l'ajout, et l'import peut être annulé juste après.

## Le fichier

Un tableau **Excel (`.xlsx`)** ou **CSV** (Google Sheets, LibreOffice, Numbers : « Exporter en CSV »), avec une ligne par jeu.

| Titre | Console | Avancement | Note |
|---|---|---|---|
| Bloodborne | PS4 | Fini | 9/10 |
| Metroid Dread | Switch | À faire | |

- L'ordre des colonnes ne compte pas, et les en-têtes peuvent être en français ou en anglais.
- Seul le titre est obligatoire. Une console absente ou inconnue se choisit dans l'aperçu.
- Marchent aussi : un onglet Excel par console, une colonne de titres par console, ou une simple liste de titres.
- Le modèle à remplir se télécharge au même endroit.
- Limites : 5 000 lignes, 25 Mo. L'ancien format `.xls` n'est pas lu.

## Colonnes reconnues

| Colonne | En-têtes possibles (exemples) | Valeurs |
|---|---|---|
| Titre | Titre, Jeu, Nom, Title, Game | texte |
| Console | Console, Plateforme, Platform, System | PS4, PlayStation 4, Switch, Genesis… |
| Avancement | Avancement, Statut, Status, Fini, Completed | À faire, En cours, Fini, Abandonné, Backlog, Playing, Completed, Dropped, oui/non, ou la date de fin |
| Note | Note, Rating, Score | 8, 8/10, 4/5, 80 % |
| Boîte, Notice | Boîte, Box, Notice, Manual | oui/non, x, 1/0 (« oui » si la colonne manque) |
| Disque HS | Disque HS, HS, Broken | oui/non |
| État | État, Condition | Neuf, Très bon, Bon, Moyen, Abîmé, HS, CIB, Loose |
| Édition | Édition, Version | texte |
| Prix | Prix, Price | 19,99 ou $19.99 |
| Date d'achat, Fini le | Date d'achat, Purchase date, Fini le, Date finished | 24/12/2025 ou 2025-12-24 |
| Prêté à, Prêté le | Prêté à, Loaned to, Prêté le | nom, date |
| Liste | Liste, Wishlist | Collection ou Envie |
| Type | Type, Category | Jeu, Console, Accessoire |
| Format | Format | Physique, Numérique, Digital |
| Autres | Année, Genre, Développeur, Éditeur, Licence, Durée, Quantité, Code-barres, Notes, Étiquettes | |

Le fichier « Liste seule, pour Excel » exporté par Boxspine se réimporte tel quel.
