<p align="center"><img src="static/icone.svg" width="96" alt=""></p>
<h1 align="center">Boxspine</h1>
<p align="center"><b>Ton étagère de jeux, toujours avec toi.</b><br>Tes jeux en boîte sur une vraie étagère, tranche par tranche. Chez toi, sans abonnement.</p>
<p align="center"><a href="README.md">English</a> · Français</p>

<p align="center"><a href="https://github.com/Ruddy942/Boxspine/releases/latest/download/Boxspine.exe"><img src="docs/images/button-windows.fr.png" height="48" alt="Télécharger pour Windows"></a>&nbsp;&nbsp;<a href="#installer"><img src="docs/images/button-install.fr.png" height="48" alt="Installer"></a>&nbsp;&nbsp;<a href="https://ko-fi.com/ruddy942"><img src="docs/images/button-coffee.fr.png" height="48" alt="M'offrir un café"></a></p>

![Boxspine sur ordinateur et téléphone](docs/images/hero.webp)

## Ton étagère, tranche par tranche

Comme celle de ton salon : chaque tranche prend les couleurs de sa jaquette, avec sa console en haut.

![Gros plan sur l'étagère](docs/images/shelf.webp)

## Toutes tes consoles et tous tes accessoires

![Les consoles sur ordinateur et les accessoires sur téléphone](docs/images/consoles.webp)

- **PlayStation, Nintendo, Xbox, Sega et PC** : 29 consoles sont prêtes à l'emploi, de la NES à la Switch 2.
- **Neo Geo, Atari, PC Engine…** : tape le nom dans les Réglages et la console s'ajoute, avec ses jaquettes.
- **Plus de 150 photos** de consoles et d'accessoires sont fournies.

## Ou toutes tes jaquettes d'un coup d'œil

Un bouton passe de l'étagère aux jaquettes. Chaque jeu avec sa jaquette et sa console, trié par licence, par année ou par note. Repère ce qui est fini, ce qui attend et ce que tu as prêté.

![Toutes les jaquettes d'une collection](docs/images/covers.webp)

## Chaque jeu a sa page

- **Le jeu** : images, résumé, durée, ta note.
- **Ton exemplaire** : boîte, notice, état du disque, édition, prix payé. Il manque la notice ? Son icône passe en rouge.
- **La licence** : vois les jeux qui te manquent et ajoute-les à tes envies.

![La page d'un jeu, et un jeu sans notice sur téléphone](docs/images/game.webp)

## Dans ta poche

- **En brocante** : tape le titre ou scanne le code-barres, et tu vois tout de suite si tu l'as déjà.
- **Sur le canapé** : laisse Boxspine choisir le jeu de ce soir.
- **En décembre** : revois ton année.

![Je l'ai déjà, jeu au hasard et bilan de l'année, sur téléphone](docs/images/phones.webp)

## Et aussi

- **Prêts** : qui a emprunté quoi, et depuis quand.
- **Import** de ta liste Excel ou CSV, export quand tu veux.
- **Profils** pour toute la famille, avec un mot de passe facultatif.
- **Thèmes et boutons de manette** : PlayStation, Xbox, Nintendo, clair, sombre…
- **Français et anglais.**

## Installer

Boxspine marche avec ou sans Docker. Choisis selon ce que tu as :

| Tu as… | Comment l'installer |
|---|---|
| 🪟 **Un PC Windows** | Télécharge [Boxspine.exe](https://github.com/Ruddy942/Boxspine/releases/latest/download/Boxspine.exe) et double-clique dessus ([détails](docs/install.fr.md#sur-un-pc-windows)) |
| 📦 **Proxmox (conteneur LXC)** | [Directement dans un conteneur, sans Docker](#sans-docker) |
| 🐧 **Linux : Debian, Ubuntu…** | [Sans Docker](#sans-docker), ou [avec Docker](docs/install.fr.md#en-ligne-de-commande) |
| 🐳 **Docker** | [Trois commandes](#avec-docker) |
| 🗄️ **Un NAS : Synology, Portainer…** | [Un fichier à coller, sans ligne de commande](docs/install.fr.md#sans-ligne-de-commande) |
| 🍓 **Un Raspberry Pi** (système 64 bits) | [Avec Docker](docs/install.fr.md#en-ligne-de-commande) |
| ☁️ **Un serveur loué (VPS)** | [En HTTPS, ouvert de partout](docs/install.fr.md#sur-un-vps) |

**Tu n'as jamais fait ça ?** Suis le [guide pas à pas](docs/install.fr.md), en partant de zéro.

**Que faut-il comme machine ?** 1 cœur, 512 Mo de mémoire et 8 Go de disque suffisent largement, pour environ 13 000 jeux ([configuration conseillée](docs/install.fr.md#configuration-conseillée)).

**Tu veux l'ouvrir hors de chez toi ?** Utilise un [VPN personnel](docs/install.fr.md#hors-de-chez-toi), ou installe-le sur un [VPS](docs/install.fr.md#sur-un-vps).

### Sans Docker

Dans la console d'un conteneur Proxmox (LXC), ou sur Debian et Ubuntu, en `root` :

```
apt update
apt install -y git python3-venv
git clone https://github.com/Ruddy942/Boxspine.git /opt/boxspine
python3 -m venv /opt/boxspine/venv
/opt/boxspine/venv/bin/pip install -r /opt/boxspine/requirements.txt
useradd --system --no-create-home boxspine
cp /opt/boxspine/boxspine.service /etc/systemd/system/
systemctl enable --now boxspine
```

Ouvre ensuite `http://adresse-du-serveur:8090`, avec l'adresse du conteneur si tu es sur Proxmox. La suite est dans le [guide](docs/install.fr.md#sans-docker).

### Avec Docker

```
mkdir -p ~/boxspine && cd ~/boxspine
curl -fLO https://raw.githubusercontent.com/Ruddy942/Boxspine/main/compose.yaml
sudo docker compose up -d
```

Ouvre ensuite `http://adresse-du-serveur:8090`.

## Jaquettes

Les jaquettes et les infos viennent d'[IGDB](https://www.igdb.com), avec une clé gratuite. Réglages → **Jaquettes en ligne** explique comment l'obtenir.

Sans clé, tout s'ajoute à la main, avec tes propres photos.

## Importer ta liste

Une ligne par jeu, avec une colonne « Titre » et une colonne « Console ». La plupart des autres listes marchent telles quelles.

[Guide d'import](docs/import.fr.md) : colonnes et valeurs reconnues.

## Tes données

Ta collection est stockée **en local, sur ta machine** : une base SQLite et un dossier d'images. Pas de compte, pas de cloud, pas de pistage, pas de pub.

| Installé… | Ta collection est dans |
|---|---|
| Sur un PC Windows | `%LOCALAPPDATA%\Boxspine` |
| Avec Docker | le volume `boxspine` |
| Sans Docker | `/var/lib/boxspine` |

Réglages → **Copie de ma collection** enregistre tout dans un seul fichier.

Boxspine ne va en ligne que pour chercher des infos :

- **IGDB** : infos et jaquettes.
- **Wikipédia** : résumés.
- **UPCitemdb** : codes-barres et photos d'accessoires.
- **GitHub** : y a-t-il une nouvelle version ? Une fois par jour, désactivable dans les Réglages.

## Un problème, une idée ?

[Écris-le ici](https://github.com/Ruddy942/Boxspine/issues/new/choose), en français ou en anglais.

## Soutenir Boxspine

Boxspine est gratuit et le restera. Si tu l'aimes bien, tu peux m'offrir un café.

<a href="https://ko-fi.com/ruddy942"><img src="docs/images/button-coffee.fr.png" height="48" alt="M'offrir un café"></a>

## Sous le capot

- Python et SQLite côté serveur, JavaScript simple dans le navigateur.
- Deux dépendances : Pillow (images) et zxing-cpp (codes-barres).
- Rien à compiler.

Pour lancer les tests :

```
pip install -r requirements.txt
python -m unittest discover tests
```

Les textes anglais sont dans `static/langue-en.js`. Les tests signalent ceux qui ne sont pas traduits.

## Licence

Boxspine est gratuit pour un usage non commercial.

- **Tu peux** le modifier pour toi, proposer des améliorations ici et partager des extensions gratuites.
- **Tu ne peux pas** le vendre ni le redistribuer : partage plutôt le lien de cette page.

Voir la [licence](LICENSE.md) (en anglais).

## Crédits

- Infos des jeux : [IGDB](https://www.igdb.com).
- Résumés : [Wikipédia](https://www.wikipedia.org) (CC BY-SA).
- Photos du matériel : Wikimedia Commons, [sous leurs propres licences](static/credits.txt).

Les jaquettes et les noms des jeux appartiennent à leurs propriétaires.
