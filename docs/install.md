# Installing Boxspine

Boxspine opens in the browser of your computer or phone. The simplest way is to run it on your Windows PC: it works while the PC is on.

To open it at any time, put it on a machine that stays on: a server, a NAS, a Raspberry Pi, or a small rented server (VPS).

## Pick yours

| You have… | Follow |
|---|---|
| A Windows PC | [On a Windows PC](windows.md) |
| Proxmox | [In a Proxmox container (LXC)](proxmox.md) |
| A NAS or a server with a web interface (Synology, Portainer…) | [On a NAS](nas.md) |
| A Raspberry Pi, a Linux server or a virtual machine | [With Docker](docker.md) |
| A Linux machine where you don't want Docker | [Without Docker](linux.md) |
| Nothing at home, or you want an address that opens from anywhere | [On a VPS](vps.md) |

Not sure about the machine? See the [recommended specs](specs.md).

## Once installed

- [Open Boxspine](open.md), on a computer and a phone, and what to do if the page doesn't open
- [Open it away from home](away.md)

## Back up

Settings → **Backup** saves the whole collection, images included, to one file. "Restore a backup" puts it back, even on another machine.

To do it from the command line (for a profile without a password):

```
curl -fo boxspine.zip http://localhost:8090/api/copie.zip
```

## Profiles and passwords

Each profile has its own collection, settings and avatar. The password is optional. With a single profile and no password, the app opens directly. The IGDB key and the list of consoles are shared by all profiles.

Forgotten password, with Docker:

```
sudo docker exec boxspine python app.py reset-password "Profile name"
```

On Windows, in PowerShell, from the folder of the program:

```
.\Boxspine.exe reset-password "Profile name"
```

Without Docker:

```
sudo -u boxspine env DATA_DIR=/var/lib/boxspine /opt/boxspine/venv/bin/python /opt/boxspine/app.py reset-password "Profile name"
```

## Dashboard (Homepage, etc.)

`/api/stats` returns the numbers of the first profile, `/api/stats?profil=Name` those of another one. If the profile has a password, send its name and password with HTTP Basic authentication.

```yaml
widget:
  type: customapi
  url: http://192.168.1.50:8090/api/stats
  mappings:
    - field: jeux
      label: Games
    - field: consoles
      label: Consoles
```

Fields: `jeux` (games), `consoles`, `accessoires` (accessories), `envies` (wishlist), `pretes` (lent out), `depense` (money spent).
