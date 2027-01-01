<p align="center"><img src="static/icone.svg" width="96" alt=""></p>
<h1 align="center">Boxspine</h1>
<p align="center"><b>Your game shelf, always with you.</b><br>Your boxed games on a real shelf, spine by spine. On your own machine, no subscription.</p>
<p align="center">English · <a href="README.fr.md">Français</a></p>

<p align="center"><a href="#install"><img src="docs/images/button-install.png" height="48" alt="Install"></a>&nbsp;&nbsp;<a href="https://ko-fi.com/ruddy942"><img src="docs/images/button-coffee.png" height="48" alt="Buy me a coffee"></a></p>

![Boxspine on a computer and a phone](docs/images/hero.webp)

## Your shelf, spine by spine

Like the one in your living room: every spine takes the colors of its cover, with its console on top.

![Close-up of the shelf](docs/images/shelf.webp)

## Or all your covers at a glance

One button switches between the shelf and the covers. Every game with its cover and its console, sorted by series, by year or by rating. Spot what's finished, what's waiting, and what you lent to a friend.

![All the covers of a collection](docs/images/covers.webp)

## All your consoles and accessories

![Consoles on a computer, accessories on a phone](docs/images/consoles.webp)

- **PlayStation, Nintendo, Xbox, Sega and PC**: 29 consoles are ready to use, from the NES to the Switch 2.
- **Neo Geo, Atari, PC Engine…**: type the name in Settings, and the console is added, with its covers.
- **More than 150 photos** of consoles and accessories are included.

## Every game has its page

- **The game**: artwork, summary, playtime, your rating.
- **Your copy**: box, manual, disc condition, edition, price paid.
- **A missing manual?** Its icon turns red.
- **The series**: see which games you're missing, and add them to your wishlist.

![The page of a game, and one with a missing manual on a phone](docs/images/game.webp)

## In your pocket

- **At the flea market**: type the title or scan the barcode, and see right away if you already have it.
- **On the couch**: let Boxspine pick tonight's game, among the ones you haven't played yet.
- **In December**: look back on your year.

![Do I have it, random game and year in review, on a phone](docs/images/phones.webp)

## And also

- **Loans**: who borrowed what, and since when.
- **Several at once**: select games to tag, mark or delete them together.
- **No duplicates**: Boxspine tells you if you already have it.
- **Offline list**: one file for your phone, to check your collection anywhere.
- **Tags**: "to sell", "favourite" or your own, with a filter.
- **Sharing**: your shelf as a picture, and your wishlist as a picture or text for gift ideas.
- **Import and export**: import your Excel or CSV list, and export your collection whenever you want.
- **Profiles** for the whole family, with an optional password.
- **Themes and controller buttons**: PlayStation, Xbox, Nintendo, light, dark…
- **English and French.**

## Install

Pick what you have:

| You have… | How to install it |
|---|---|
| 🪟 **A Windows PC** | Download [Boxspine.exe](https://github.com/Ruddy942/Boxspine/releases/latest/download/Boxspine.exe) and double-click it ([details](docs/windows.md)) |
| 📦 **Proxmox (LXC container)** | [Directly in a container, without Docker](docs/proxmox.md) |
| 🐧 **Linux: Debian, Ubuntu…** | [Without Docker](docs/linux.md), or [with Docker](docs/docker.md) |
| 🐳 **Docker** | [A few commands to copy](docs/docker.md) |
| 🗄️ **A NAS: Synology, Portainer…** | [Paste one file, no command line](docs/nas.md) |
| 🍓 **A Raspberry Pi** (64-bit system) | [With Docker](docs/docker.md) |
| ☁️ **A rented server (VPS)** | [With HTTPS, opens from anywhere](docs/vps.md) |

**Never done this before?**<br>
Follow the [step-by-step guide](docs/install.md), from scratch.

**What does it need?**<br>
1 core, 512 MB of memory and 8 GB of disk are plenty, for about 13,000 games ([recommended specs](docs/specs.md)).

**Want to open it away from home?**<br>
Use a [personal VPN](docs/away.md), or install it on a [VPS](docs/vps.md).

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
