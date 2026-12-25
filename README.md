<p align="center"><img src="static/icone.svg" width="96" alt=""></p>
<h1 align="center">Boxspine</h1>
<p align="center"><b>Your game shelf, always with you.</b><br>Your boxed games on a real shelf, spine by spine. On your own machine, no subscription.</p>
<p align="center">English · <a href="README.fr.md">Français</a></p>

<p align="center"><a href="https://github.com/Ruddy942/Boxspine/releases/latest/download/Boxspine.exe"><img src="docs/images/button-windows.png" height="48" alt="Download for Windows"></a>&nbsp;&nbsp;<a href="#install"><img src="docs/images/button-install.png" height="48" alt="Install"></a>&nbsp;&nbsp;<a href="https://ko-fi.com/ruddy942"><img src="docs/images/button-coffee.png" height="48" alt="Buy me a coffee"></a></p>

![Boxspine on a computer and a phone](docs/images/hero.webp)

## Your shelf, spine by spine

Like the one in your living room: every spine takes the colors of its cover, with its console on top.

![Close-up of the shelf](docs/images/shelf.webp)

## All your consoles and accessories

![Consoles on a computer, accessories on a phone](docs/images/consoles.webp)

- **PlayStation, Nintendo, Xbox, Sega and PC**: 29 consoles are ready to use, from the NES to the Switch 2.
- **Neo Geo, Atari, PC Engine…**: type the name in Settings, and the console is added, with its covers.
- **More than 150 photos** of consoles and accessories are included.

## Or all your covers at a glance

One button switches between the shelf and the covers. Every game with its cover and its console, sorted by series, by year or by rating. Spot what's finished, what's waiting, and what you lent to a friend.

![All the covers of a collection](docs/images/covers.webp)

## Every game has its page

- **The game**: artwork, summary, playtime, your rating.
- **Your copy**: box, manual, disc condition, edition, price paid. A missing manual? Its icon turns red.
- **The series**: see which games you're missing, and add them to your wishlist.

![The page of a game, and one with a missing manual on a phone](docs/images/game.webp)

## In your pocket

- **At the flea market**: type the title or scan the barcode, and see right away if you already have it.
- **On the couch**: let Boxspine pick tonight's game.
- **In December**: look back on your year.

![Do I have it, random game and year in review, on a phone](docs/images/phones.webp)

## And also

- **Loans**: who borrowed what, and since when.
- **Import** your Excel or CSV list, export it whenever you want.
- **Profiles** for the whole family, with an optional password.
- **Themes and controller buttons**: PlayStation, Xbox, Nintendo, light, dark…
- **English and French.**

## Install

Boxspine runs with or without Docker. Pick what you have:

| You have… | How to install it |
|---|---|
| 🪟 **A Windows PC** | Download [Boxspine.exe](https://github.com/Ruddy942/Boxspine/releases/latest/download/Boxspine.exe) and double-click it ([details](docs/install.md#on-a-windows-pc)) |
| 📦 **Proxmox (LXC container)** | [Directly in a container, without Docker](#without-docker) |
| 🐧 **Linux: Debian, Ubuntu…** | [Without Docker](#without-docker), or [with Docker](docs/install.md#with-the-command-line) |
| 🐳 **Docker** | [Three commands](#with-docker) |
| 🗄️ **A NAS: Synology, Portainer…** | [Paste one file, no command line](docs/install.md#without-the-command-line) |
| 🍓 **A Raspberry Pi** (64-bit system) | [With Docker](docs/install.md#with-the-command-line) |
| ☁️ **A rented server (VPS)** | [With HTTPS, opens from anywhere](docs/install.md#on-a-vps) |

**Never done this before?** Follow the [step-by-step guide](docs/install.md), from scratch.

**What does it need?** 1 core, 512 MB of memory and 8 GB of disk are plenty, for about 13,000 games ([recommended specs](docs/install.md#recommended-specs)).

**Want to open it away from home?** Use a [personal VPN](docs/install.md#away-from-home), or install it on a [VPS](docs/install.md#on-a-vps).

### Without Docker

In the console of a Proxmox container (LXC), or on Debian and Ubuntu, as `root`:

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

Then open `http://your-server:8090`, or `http://address-of-the-container:8090`. More in the [guide](docs/install.md#without-docker).

### With Docker

```
mkdir -p ~/boxspine && cd ~/boxspine
curl -fLO https://raw.githubusercontent.com/Ruddy942/Boxspine/main/compose.yaml
sudo docker compose up -d
```

Then open `http://your-server:8090`.

## Covers

Covers and game details come from [IGDB](https://www.igdb.com), with a free key. Settings → **Online covers** explains how to get one.

Without a key, you can still add everything by hand, with your own photos.

## Import your list

One row per game, with a "Title" column and a "Console" column. Most other lists work as they are.

[Import guide](docs/import.md): recognized columns and values.

## Your data

Your collection is stored **locally, on your own machine**: one SQLite database and a folder of images. No account, no cloud, no tracking, no ads.

| Installed… | Your collection is in |
|---|---|
| On a Windows PC | `%LOCALAPPDATA%\Boxspine` |
| With Docker | the `boxspine` volume |
| Without Docker | `/var/lib/boxspine` |

Settings → **Backup** saves everything to a single file.

Boxspine only goes online to look things up:

- **IGDB**: game details and covers.
- **Wikipedia**: summaries.
- **UPCitemdb**: barcodes and accessory photos.
- **GitHub**: is there a new version? Once a day, can be turned off in Settings.

## A problem, an idea?

[Tell us here](https://github.com/Ruddy942/Boxspine/issues/new/choose), in English or French.

## Support Boxspine

Boxspine is free and stays free. If you like it, you can buy me a coffee.

<a href="https://ko-fi.com/ruddy942"><img src="docs/images/button-coffee.png" height="48" alt="Buy me a coffee"></a>

## Under the hood

- Python and SQLite on the server, plain JavaScript in the browser.
- Two dependencies: Pillow (images) and zxing-cpp (barcodes).
- No build step.

To run the tests:

```
pip install -r requirements.txt
python -m unittest discover tests
```

The English texts are in `static/langue-en.js`. The tests list anything left untranslated.

## License

Boxspine is free for noncommercial use.

- **You can** change it for yourself, propose improvements here, and share free add-ons.
- **You can't** sell it or redistribute it: share the link to this page instead.

See the [license](LICENSE.md).

## Credits

- Game data: [IGDB](https://www.igdb.com).
- Summaries: [Wikipedia](https://www.wikipedia.org) (CC BY-SA).
- Hardware photos: Wikimedia Commons, [under their own licenses](static/credits.txt).

Game covers and names belong to their owners.
