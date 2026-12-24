# Installer Boxspine

## Avec Docker

Dans le dossier de Boxspine :

```
docker compose up -d
```

L'appli est sur `http://adresse-du-serveur:8090`. Pour un autre port, change le premier `8090` dans `compose.yaml`.

Tout (fiches, images, profils) est gardé dans le volume `boxspine`. Il reste en place quand le conteneur est mis à jour ou supprimé.

**Mettre à jour** : récupère la nouvelle version, puis

```
docker compose up -d --build
```

## Sans Docker

Il faut Python 3.11 ou plus récent.

```
pip install -r requirements.txt
DATA_DIR=./donnees PORT=8090 python3 app.py
```

`boxspine.service` est un exemple de service systemd (appli dans `/opt/boxspine`, données dans `/var/lib/boxspine`).

## Profils et mot de passe

Chaque profil a sa collection, ses réglages et son avatar. Le mot de passe est facultatif. Sans profil supplémentaire ni mot de passe, l'appli s'ouvre directement.

Mot de passe oublié :

```
docker exec boxspine python app.py sans-mot-de-passe "Nom du profil"
```

La clé IGDB et la liste des consoles sont communes à tous les profils.

Boxspine est prévu pour un réseau domestique. Pour l'ouvrir sur Internet, mets un mot de passe à chaque profil et passe par un proxy HTTPS.

## Tableau de bord (Homepage, etc.)

`/api/stats` donne les chiffres du premier profil, `/api/stats?profil=Nom` ceux d'un autre. Si le profil a un mot de passe, envoie son nom et son mot de passe en authentification HTTP « Basic ».

```yaml
widget:
  type: customapi
  url: http://adresse-du-serveur:8090/api/stats
  mappings:
    - field: jeux
      label: Jeux
    - field: consoles
      label: Consoles
```
