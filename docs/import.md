# Importing a list

Settings → **Import a list**. You get a preview before anything is added, and you can undo the import right after.

## The file

An **Excel (`.xlsx`)** or **CSV** file (Google Sheets, LibreOffice, Numbers: "Export as CSV"), with one row per game.

| Title | Console | Status | Rating |
|---|---|---|---|
| Bloodborne | PS4 | Finished | 9/10 |
| Metroid Dread | Switch | To play | |

- Columns can be in any order, with English or French headers.
- Only the title is required. If a console is missing or unknown, you choose it in the preview.
- These work too: one Excel sheet per console, one column of titles per console, or a plain list of titles.
- You can download a template in the same place.
- Limits: 5,000 rows, 25 MB. The old `.xls` format isn't supported.

## Recognized columns

| Column | Possible headers (examples) | Values |
|---|---|---|
| Title | Title, Game, Name | text |
| Console | Console, Platform, System | PS4, PlayStation 4, Switch, Genesis… |
| Status | Status, Progress, Completed, Beaten | To play, Playing, Finished, Dropped, Backlog, Completed, yes/no, or the date you finished it |
| Rating | Rating, Score | 8, 8/10, 4/5, 80% |
| Box, Manual | Box, Case, Manual | yes/no, x, 1/0 ("yes" if there is no such column) |
| Disc not working | Disc broken, Broken, Not working | yes/no |
| Condition | Condition | New, Very good, Good, Fair, Poor, CIB, Loose |
| Edition | Edition, Version, Variant | text |
| Price | Price, Price paid, Cost | $19.99 or 19,99 |
| Dates | Purchase date, Date finished | 2025-12-24, 12/24/2025 or 24/12/2025 |
| Loans | Lent to, Lent on | name, date |
| List | List, Wishlist | Collection or Wishlist |
| Type | Type, Category | Game, Console, Accessory |
| Format | Format | Physical, Digital |
| Others | Release year, Genre, Developer, Publisher, Series, Hours, Quantity, Barcode, Notes, Tags | |

The "List only, for Excel" file exported by Boxspine can be imported back as it is.
