# PopClip extensions

Three [PopClip](https://www.popclip.app) extensions for people who work in Persian and English.

| Extension | What it does |
|---|---|
| **Persian Fix** | Fixes text typed on the wrong keyboard layout, cleans up Persian text, swaps digits |
| **DeepL** | Translates the selection with your DeepL API key, auto-detecting the language |
| **Bonbast** | Converts money between Toman and foreign currencies at [bonbast.com](https://www.bonbast.com) rates |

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

Click: the translation appears in PopClip; click it to paste. Shift-click: replace the selection. Results longer than 160 characters are copied and shown in Large Type.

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

## License

MIT
