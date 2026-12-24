<p align="center"><img src="static/icone.svg" width="96" alt=""></p>
<h1 align="center">Boxspine</h1>
<p align="center">A self-hosted home for your physical video game collection.<br>English · <a href="README.fr.md">Français</a></p>

![The collection, sorted by series](docs/images/collection.webp)

## Features

- **Games, consoles and accessories**, with cover art, for any platform.
- **What you really own**: box, manual, disc condition, edition, price paid. Incomplete games get their own tab.
- **A real shelf**: see your games as spines, sorted by series, year or rating.
- **Do I have it?** Scan or type a barcode in the shop and find out.
- **Progress**: to play, playing, finished or dropped, with ratings and statistics. Can't decide? Pick a random game.
- **Series**: see which games you're missing, and add them to your wishlist.
- **Loans**: remember who borrowed what.
- **Import** an existing Excel or CSV list, export it whenever you want.
- **Profiles**, each with its own collection and an optional password.
- English and French, on computers and phones.

<p align="center">
  <img src="docs/images/shelf.webp" width="49%" alt="Shelf view">
  <img src="docs/images/game.webp" width="49%" alt="Game page">
</p>
<p align="center">
  <img src="docs/images/stats.webp" width="70%" alt="Statistics">
  <img src="docs/images/phone.webp" width="20.2%" alt="On a phone">
</p>

## Install

With Docker, download this repository, then run this in its folder:

```
docker compose up -d
```

Open `http://your-server:8090`. That's it.

[Installation guide](docs/install.md): without Docker, updates, passwords, dashboard widget.

## Covers

Covers and game details come from [IGDB](https://www.igdb.com), with a free key. Settings → **Online covers** explains how to get one. Without a key, you can still add everything by hand, with your own photos.

## Import your list

One row per game, with a "Title" column and a "Console" column. Most other lists work as they are.

[Import guide](docs/import.md): recognized columns and values.

## Your data

Your collection stays on your server: one SQLite database and a folder of images. No account, no tracking, no ads. Settings → **Backup** saves everything to a single file.

Boxspine only goes online to look things up: IGDB (game details and covers), Wikipedia (summaries) and UPCitemdb (barcodes and accessory photos).

## Under the hood

Python and SQLite on the server, plain JavaScript in the browser. Two dependencies: Pillow (images) and zxing-cpp (barcodes). No build step.

```
pip install -r requirements.txt
python -m unittest discover tests
```

The English texts are in `static/langue-en.js`. The tests list anything left untranslated.

## License

Boxspine is free for noncommercial use. You can change it for yourself, propose improvements here, and share free add-ons. You can't sell it or redistribute it: share the link to this page instead. See the [license](LICENSE.md).

## Credits

Game data from [IGDB](https://www.igdb.com). Summaries from [Wikipedia](https://www.wikipedia.org) (CC BY-SA). Hardware photos from Wikimedia Commons, [under their own licenses](static/credits.txt). Game covers and names belong to their owners.
