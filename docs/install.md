# Installing Boxspine

## With Docker

In the Boxspine folder:

```
docker compose up -d
```

The app is at `http://your-server:8090`. To use another port, change the first `8090` in `compose.yaml`.

Everything (games, images, profiles) is kept in the `boxspine` volume. It stays in place when the container is updated or removed.

**Updating**: get the new version, then

```
docker compose up -d --build
```

## Without Docker

You need Python 3.11 or later.

```
pip install -r requirements.txt
DATA_DIR=./data PORT=8090 python3 app.py
```

`boxspine.service` is a sample systemd service (app in `/opt/boxspine`, data in `/var/lib/boxspine`).

## Profiles and passwords

Each profile has its own collection, settings and avatar. The password is optional. With a single profile and no password, the app opens directly.

Forgotten password:

```
docker exec boxspine python app.py reset-password "Profile name"
```

The IGDB key and the list of consoles are shared by all profiles.

Boxspine is made for a home network. Before opening it to the Internet, set a password on every profile and put it behind an HTTPS proxy.

## Dashboard (Homepage, etc.)

`/api/stats` returns the numbers of the first profile, `/api/stats?profil=Name` those of another one. If the profile has a password, send its name and password with HTTP Basic authentication.

```yaml
widget:
  type: customapi
  url: http://your-server:8090/api/stats
  mappings:
    - field: jeux
      label: Games
    - field: consoles
      label: Consoles
```

Fields: `jeux` (games), `consoles`, `accessoires` (accessories), `envies` (wishlist), `pretes` (lent out), `depense` (money spent).
