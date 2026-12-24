# Installing Boxspine

Boxspine opens in the browser of your computer or phone. The simplest way is to run it on your Windows PC: it works while the PC is on.

To open it at any time, put it on a machine that stays on: a server, a NAS, a Raspberry Pi, or a small rented server (VPS).

| You have… | Follow |
|---|---|
| A Windows PC | [On a Windows PC](#on-a-windows-pc) |
| A NAS or a server with a web interface (Synology, Portainer…) | [Without the command line](#without-the-command-line) |
| A Linux server, a Raspberry Pi, a virtual machine | [With the command line](#with-the-command-line) |
| A Linux machine where you don't want Docker, or a Proxmox container | [Without Docker](#without-docker) |
| Nothing at home, or you want an address that opens from anywhere | [On a VPS](#on-a-vps) |

Already installed at home? See how to [open it away from home](#away-from-home).

## Recommended specs

Boxspine is light: a Raspberry Pi or an old PC is plenty.

### In its own container (Proxmox, LXC)

| | What it really uses | Recommended |
|---|---|---|
| **Processor** | almost nothing | 1 core |
| **Memory** | 40 MB, up to 200 MB while it handles a very large photo | 512 MB |
| **Disk** | 1 GB, with the system and 300 games | 8 GB |

Measured on a Debian container with 300 games, covers and screenshots included.

**How many games does that hold?** A game takes about 0.5 MB:

| Container disk | Games |
|---|---|
| 2 GB | about 2,000 |
| 4 GB | about 6,000 |
| 8 GB | about 13,000 |

### With Docker, on a machine you already have

Nothing to set aside: Boxspine shares the machine with everything else. Just make sure there is room:

- **Memory**: 256 MB free. It's less than for a container because the system is already running.
- **Disk**: 1 GB free, enough for Boxspine and about 1,000 games.

### On a virtual machine or a VPS

1 core, 1 GB of memory and 10 GB of disk, because it also runs a whole system and Docker. The smallest offers are enough.

In every case, the processor must be 64-bit: Intel, AMD or ARM.

## On a Windows PC

For Windows 10 and 11. Nothing else to install.

1. Download [Boxspine.exe](https://github.com/Ruddy942/Boxspine/releases/latest/download/Boxspine.exe) and put it where you like, for example in Documents.
2. Double-click it.
3. Windows may show a blue screen, "Windows protected your PC", because the program isn't signed (a signature costs money). Click **More info**, then **Run anyway**.
4. Windows may also ask about the network. To open Boxspine on your phone, allow **private networks** only. Otherwise, click Cancel.

After a few seconds, Boxspine opens in your browser, along with this small window:

![The Boxspine window, with the address for this PC and the one for the phone](images/windows.png)

- **On your phone**, type the second address. The phone must be on the same Wi-Fi.
- **To stop**, close the small window. **To start again**, double-click `Boxspine.exe`.
- **Your collection** is stored on this PC, in `%LOCALAPPDATA%\Boxspine`. Paste this in the address bar of File Explorer to open it.
- **To update**: a red dot on the Settings button means a new version is out. Close Boxspine, download the new file and replace the old one. Your collection stays.
- **To uninstall**, delete `Boxspine.exe`. To erase your collection too, delete its folder.

Moving to a server later? Settings → **Backup** on the PC, then "Restore a backup" on the server.

## Without the command line

For anything that can run a Docker "project" or "stack".

1. Open the Docker app of your NAS:
   - **Synology**: Container Manager → Project → Create.
   - **Portainer**: Stacks → Add stack.
2. Name it `boxspine`.
3. Paste this in the editor:

   ```yaml
   services:
     boxspine:
       image: ghcr.io/ruddy942/boxspine:latest
       container_name: boxspine
       ports:
         - "8090:8090"
       volumes:
         - boxspine:/data
       restart: unless-stopped

   volumes:
     boxspine:
       name: boxspine
   ```

4. Start it, then [open Boxspine](#open-boxspine).

## With the command line

Copy the commands one by one. If you are logged in as `root`, leave out `sudo`.

### 1. Connect to the server

From your computer, open a terminal (on Windows: Start menu → **PowerShell**), and type, with your own user name and the address of the server:

```
ssh user@192.168.1.50
```

Type `yes` the first time, then your password. Nothing shows while you type it: that's normal.

### 2. Install Docker

Check whether it's already there:

```
docker compose version
```

If a version number appears, go to step 3. Otherwise, on Debian, Ubuntu or Raspberry Pi OS:

```
curl -fsSL https://get.docker.com | sudo sh
```

This is Docker's official script. It takes a few minutes.

### 3. Download Boxspine's settings

This creates a `boxspine` folder with one small file in it, `compose.yaml`:

```
mkdir -p ~/boxspine && cd ~/boxspine
curl -fLO https://raw.githubusercontent.com/Ruddy942/Boxspine/main/compose.yaml
```

### 4. Start it

```
sudo docker compose up -d
```

Docker downloads Boxspine and starts it. It will also start by itself when the server restarts.

Your collection is stored on the server, in a Docker volume named `boxspine`.

### 5. Check

```
sudo docker ps --filter name=boxspine
```

After a few seconds, the status should be `Up … (healthy)`. You can now [open Boxspine](#open-boxspine).

### Everyday commands

Run them from the folder: `cd ~/boxspine`

| To… | Command |
|---|---|
| Update | `sudo docker compose pull && sudo docker compose up -d` |
| Stop | `sudo docker compose stop` |
| Start again | `sudo docker compose start` |
| See what's going on | `sudo docker compose logs --tail 50` |
| Uninstall, keeping your collection | `sudo docker compose down` |
| Uninstall and **erase your collection** | `sudo docker compose down --volumes` |

## Without Docker

For Debian 12, Ubuntu 24.04 or later (Python 3.11 at least). On Proxmox, create a Debian container (unprivileged, 1 core, 512 MB of memory, 8 GB of disk) and run these in its console, without `sudo`.

```
sudo apt update
sudo apt install -y git python3-venv
sudo git clone https://github.com/Ruddy942/Boxspine.git /opt/boxspine
sudo python3 -m venv /opt/boxspine/venv
sudo /opt/boxspine/venv/bin/pip install -r /opt/boxspine/requirements.txt
sudo useradd --system --no-create-home boxspine
sudo cp /opt/boxspine/boxspine.service /etc/systemd/system/
sudo systemctl enable --now boxspine
```

Check that it answers `active`:

```
systemctl is-active boxspine
```

Your collection is in `/var/lib/boxspine`.

**Update:**

```
sudo git -C /opt/boxspine pull
sudo /opt/boxspine/venv/bin/pip install -r /opt/boxspine/requirements.txt
sudo systemctl restart boxspine
```

## On a VPS

You rent a small server, install Boxspine on it, and open it like any website. The page is visible to the whole Internet, so these steps also add HTTPS and a password.

You need:

- a VPS with Debian or Ubuntu, with nothing else on it that uses ports 80 and 443,
- a domain name (or a subdomain) that points to the address of the VPS: an `A` record, at the company where you bought the name.

### 1. Install Docker

Connect to the VPS and install Docker: steps 1 and 2 of [With the command line](#with-the-command-line).

### 2. Download the settings

Replace `games.example.com` with your own name:

```
mkdir -p ~/boxspine && cd ~/boxspine
curl -fL -o compose.yaml https://raw.githubusercontent.com/Ruddy942/Boxspine/main/compose.vps.yaml
echo "DOMAIN=games.example.com" > .env
```

### 3. Start Boxspine, still hidden

```
sudo docker compose up -d boxspine
```

For now, only the VPS itself can open it.

### 4. Set your password

On **your computer**, open a second terminal. This command gives you private access to the VPS; leave it open:

```
ssh -L 8090:localhost:8090 user@address-of-the-vps
```

Open `http://localhost:8090` in your browser, click your avatar at the top right, and set a **long password**. If you add other profiles, give each of them one too.

Port 8090 already in use on your computer? Type `-L 8091:localhost:8090` and open `:8091`.

### 5. Put it online

On the VPS:

```
cd ~/boxspine
sudo docker compose up -d
```

Open `https://games.example.com`: Boxspine asks for your password. The certificate is requested and renewed automatically; the first time can take a minute.

If the page doesn't open, check that the name points to the VPS, that ports 80 and 443 are open at your host, then look at `sudo docker compose logs --tail 50 https`.

The [everyday commands](#everyday-commands) are the same. Remember to update the VPS itself too: `sudo apt update && sudo apt upgrade`.

## Open Boxspine

In the browser of any device on the same network, type the address of the server followed by `:8090`, for example:

```
http://192.168.1.50:8090
```

Don't know the address? Type `hostname -I` on the server: it's the first number.

**On a phone**, open the same address, then "Add to Home screen" in the browser menu: Boxspine gets its own icon, like an app.

**For the covers**, go to Settings → **Online covers** and follow the steps to get a free key. You can also start without it.

## Away from home

At home, there is nothing to set up. To open Boxspine from outside, pick one:

| | Where your collection is | How you open it |
|---|---|---|
| **Personal VPN** | At home | You turn the VPN on, then open the usual address |
| **VPS** | On a small rented server | You open a web page, from anywhere |

**Personal VPN**

- [WireGuard](https://www.wireguard.com/) is often built into the router or the NAS.
- [Tailscale](https://tailscale.com/) works without opening a port on the router. Use the address it gives to the server, followed by `:8090`.
- A VPN subscription bought to hide your address (NordVPN and the like) does not do this.

**VPS**

Install Boxspine directly [on the VPS](#on-a-vps). Already have a collection at home? Settings → **Backup** on the old one, then "Restore a backup" on the new one.

**Don't open port 8090 directly on your router**: the connection isn't encrypted, passwords included.

## If something goes wrong

- **The page doesn't open.** Check that the address starts with `http://` (not `https://`) and ends with `:8090`, and that your device is on the same network. If the server has a firewall: `sudo ufw allow 8090/tcp`.
- **"port is already allocated".** Another app uses port 8090. In `compose.yaml`, change `"8090:8090"` to `"8091:8090"`, start it again, and open `:8091`.
- **"permission denied" with Docker.** Add `sudo` in front of the command.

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
