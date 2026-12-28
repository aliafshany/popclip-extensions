# PopClip extensions

[PopClip](https://www.popclip.app) extensions for people who work in Persian and English.

| Extension | What it does |
|---|---|
| **Persian Fix** | Fixes text typed on the wrong keyboard layout, cleans up Persian text, swaps digits |
| **DeepL** | Translates the selection with your DeepL API key, auto-detecting the language |
| **Bonbast** | Converts money between Toman and foreign currencies at [bonbast.com](https://www.bonbast.com) rates |
| **Calculator** | Shows the answer to a selected calculation as the button itself |
| **QR Code** | Turns a selected link (https, vless, ss, Wi-Fi…) or text into a QR code |
| **Call Iran** | Calls a selected phone number through your iPhone; shows only on Iranian and +international numbers |

## Install

1. Download this repository (Code → Download ZIP) and unzip it.
2. Double-click a `.popclipext` folder. PopClip opens it.
3. PopClip warns that the extension is not signed by Pilotmoon. Click **Install**.

Settings for each extension are in PopClip's settings, under Actions.

## Persian Fix

Only the buttons that apply to the selection appear.

- **Fix layout** (keyboard icon): text typed on the wrong layout, in either direction, between U.S. and Persian – Standard (ISIRI 2901). `sghl o,fd` becomes `سلام خوبی`; Persian letters that spell an English word become that word. The key map was read from macOS's own layouts. The button shows only when at least half the words fail the macOS English spell check, so ordinary English text does not get it. Mixed text converts only the Latin words.
- **Fix Persian** (wand icon): Arabic `ي` `ى` `ك` become Persian `ی` `ک`, Arabic-Indic digits become Persian digits, and half-spaces (ZWNJ) go where they belong: `می شود` → `می‌شود`, `کتاب ها` → `کتاب‌ها`, `بزرگ ترین` → `بزرگ‌ترین`. Shown only when something would change.
- **Swap digits** (123 icon): Persian ↔ Latin digits. Shown for Persian text, text with Persian digits, or a bare number.

Each action replaces the selection (or copies the result where pasting is not possible).

## DeepL

Click: the translation appears in PopClip; click it to paste. Shift-click: replace the selection. Results longer than 500 characters are copied and shown in Large Type; change the cutoff with **Show fullscreen when the translation is longer than** (any number, or Never).

Settings:

- **DeepL API key**: free or Pro key from [deepl.com](https://www.deepl.com/your-account/keys). It is stored in the Keychain and passed to `curl` through a temporary header file, never on a command line.
- **Input language**: Auto-detect (default) or a fixed language.
- **Output language**: English (US) by default.
- **If the text is already in the output language, translate it to**: Persian by default, so English text goes to Persian. Or "Nothing".

A local guess (script and the macOS English spell checker) avoids a wasted call when the text is already in the output language; DeepL's own detection corrects the guess, at the cost of one extra call. If the direct request fails, it is retried once through an HTTP proxy on `127.0.0.1:1082`, if one is running.

## Bonbast

Select an amount and click the dollar icon.

- A foreign amount gives Toman: `100 USD`, `$100`, `€50`, `500 lira`, `1000 AED`, `۵۰ لیر`, `۱۰۰ دلار`, `100 ریال عمان`. Any of the 28 currency codes bonbast.com lists works.
- A plain number counts as Turkish lira by default (setting: any currency code, Toman or Rial): `500`, `45,90`, `1.250,50` → Toman. Turkish (`1.250,50`) and English (`1,250.50`) number formats are both understood.
- A Toman amount gives foreign currencies: `12,500,000` → `12,500,000 Toman = $43.3 · €40.4 · ₺2,232`. `تومان`/`toman` and `ریال`/`rial`/`IRR` units are understood.

Settings: which currencies to show for a Toman amount (default `USD, EUR, TRY`), buy or sell rate, what a plain number means (default Turkish lira), whether to show Iranian amounts in Toman or Rial, and how long to cache rates (default 10 minutes; a cached click takes about 20 ms instead of about 1 s). If bonbast.com cannot be reached, the last cached rates are used and the result says when they are from.

Needs the [bonbast](https://github.com/SamadiPour/bonbast) command-line tool: `pipx install bonbast`. It is looked for in `~/.local/bin`, `/opt/homebrew/bin` and `/usr/local/bin`.

## Calculator

Select a calculation and the button shows the answer, e.g. `= 42`. No click needed to see it. Click replaces the selection with `expression = answer` and leaves your clipboard alone; where the text cannot be edited, it copies that instead. Shift-click copies `expression = answer`, Option-click copies the answer only.

It understands `+ - * / // % ^ **`, `×` `÷`, `x` between numbers, thousands commas, Persian digits (the answer then comes back in Persian digits), `5!`, `sqrt abs floor ceil ln log sin cos tan round min max`, `pi`, `e`, and percentages the way Raycast does them: `100 + 15%` = 115, `100 - 15%` = 85, `15% of 80` = 12. Three phrases too: `5000 to 6000` → `+20%`, `15 as % of 80` → `18.75%`, `255 in hex` → `0xff` (also `bin`, `oct`).

A bare number, a date like `2026-12-21` or `21/12/2026`, and anything that does not parse get no button. Pure JavaScript: no Python or other software needed.

## QR Code

Click opens the QR code in Preview; the **Click does** setting can make it copy the image or save a PNG to the Desktop instead. Shift-click copies, Option-click saves. By default the button shows only for links of any scheme (`https://`, `vless://`, `ss://`, `tg://`…) and Wi-Fi join strings (`WIFI:T:WPA;S:name;P:password;;`); set **Show for** to "Any text" to get it on every selection up to about 2,900 characters.

The code is drawn with Core Image's built-in QR generator through JavaScript for Automation, so there is no binary to install or approve.

## Call Iran

Calls the selected number through your iPhone (macOS "Calls from iPhone" must be on in FaceTime settings). Unlike PopClip's own Call, the button shows only on real phone numbers, so it does not appear next to prices and calculations:

- Iranian mobiles and landlines, in Latin, Persian or Arabic-Indic digits, with any common spacing: `09121234567`, `0912 345 67 89`, `(021) 8877-6655`, `+98 912 123 4567`, `0098…`, `+98 (0)21…`, `۰۹۱۲۱۲۳۴۵۶۷`.
- Any other number that starts with `+`: `+90 532 123 45 67`, `+1 (415) 555-0123`.

The number is found inside a longer selection too, such as a line from a contact page. Card numbers, IBANs, dates and IP addresses are ignored.

## License

MIT
