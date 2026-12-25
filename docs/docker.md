# With Docker

Copy the commands one by one.

If you are logged in as `root`, leave out `sudo`.

## 1. Connect to the server

From your computer, open a terminal (on Windows: Start menu → **PowerShell**), and type, with your own user name and the address of the server:

```
ssh user@192.168.1.50
```

Type `yes` the first time, then your password. Nothing shows while you type it: that's normal.

## 2. Install Docker

Check whether it's already there:

```
docker compose version
```

If a version number appears, go to step 3. Otherwise, on Debian, Ubuntu or Raspberry Pi OS:

```
curl -fsSL https://get.docker.com | sudo sh
```

This is Docker's official script. It takes a few minutes.

## 3. Download Boxspine's settings

This creates a `boxspine` folder with one small file in it, `compose.yaml`:

```
mkdir -p ~/boxspine && cd ~/boxspine
curl -fLO https://raw.githubusercontent.com/Ruddy942/Boxspine/main/compose.yaml
```

## 4. Start it

```
sudo docker compose up -d
```

Docker downloads Boxspine and starts it. It will also start by itself when the server restarts.

Your collection is stored on the server, in a Docker volume named `boxspine`.

## 5. Check

```
sudo docker ps --filter name=boxspine
```

After a few seconds, the status should be `Up … (healthy)`. You can now [open Boxspine](open.md).

## Everyday commands

Run them from the folder: `cd ~/boxspine`

| To… | Command |
|---|---|
| Update | `sudo docker compose pull && sudo docker compose up -d` |
| Stop | `sudo docker compose stop` |
| Start again | `sudo docker compose start` |
| See what's going on | `sudo docker compose logs --tail 50` |
| Uninstall, keeping your collection | `sudo docker compose down` |
| Uninstall and **erase your collection** | `sudo docker compose down --volumes` |

---

[← All the ways to install](install.md)
