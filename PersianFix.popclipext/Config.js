// #popclip
// name: Persian Fix
// identifier: com.ali.popclip.persian-fix
// description: Fix text typed on the wrong keyboard layout (U.S. ↔ Persian Standard), normalize Persian (Arabic ي/ك, half-spaces), and swap Persian/Latin digits.
// icon: symbol:keyboard
// entitlements: [dynamic]
// language: javascript

// Key map read from the two layouts enabled on Ali's Mac with UCKeyTranslate
// (com.apple.keylayout.US and com.apple.keylayout.Persian-ISIRI2901), 2026-12-21.
// Digits are left out on purpose: the Digits action handles them.
const US_TO_FA = {
  a: "ش", A: "ؤ", s: "س", S: "ئ", d: "ی", D: "ي", f: "ب", F: "إ",
  g: "ل", G: "أ", h: "ا", H: "آ", j: "ت", J: "ة", k: "ن", K: "»",
  l: "م", L: "«", ";": "ک", "'": "گ", '"': "؛",
  z: "ظ", Z: "ك", x: "ط", X: "\u0653", c: "ز", C: "ژ", v: "ر", V: "\u0670",
  b: "ذ", B: "\u200c", n: "د", N: "\u0654", m: "پ", M: "ء", ",": "و", "?": "؟",
  q: "ض", Q: "\u0652", w: "ص", W: "\u064c", e: "ث", E: "\u064d", r: "ق", R: "\u064b",
  t: "ف", T: "\u064f", y: "غ", Y: "\u0650", u: "ع", U: "\u064e", i: "ه", I: "\u0651",
  o: "خ", O: "]", p: "ح", P: "[", "[": "ج", "{": "}", "]": "چ", "}": "{",
  "@": "\u066c", "#": "\u066b", $: "\ufdfc", "%": "\u066a", "^": "×", "&": "،",
  "(": ")", ")": "(", _: "ـ",
};
const FA_TO_US = Object.fromEntries(Object.entries(US_TO_FA).map(([k, v]) => [v, k]));

const FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";
for (let i = 0; i < 10; i++) {
  FA_TO_US[FA_DIGITS[i]] = String(i);
  FA_TO_US[AR_DIGITS[i]] = String(i);
}

const LATIN = /[A-Za-z]/;
const LATIN_G = /[A-Za-z]/g;
const ARABIC_LETTER = /[\u0621-\u064A\u0671-\u06D3\u06FA-\u06FC]/;
const ARABIC_LETTER_G = /[\u0621-\u064A\u0671-\u06D3\u06FA-\u06FC]/g;
const ANY_DIGIT = /[0-9\u06F0-\u06F9\u0660-\u0669]/;
const FA_OR_AR_DIGIT = /[\u06F0-\u06F9\u0660-\u0669]/;

const mapChars = (s, table) => Array.from(s, (ch) => table[ch] ?? ch).join("");

// Spell-check language for English, picked once from what this Mac offers.
let enCode;
function english() {
  if (enCode === undefined) {
    const codes = util.getSpellingLanguages().map((l) => l.code);
    enCode = codes.find((c) => c === "en") ?? codes.find((c) => c.startsWith("en")) ?? null;
  }
  return enCode;
}
// Share of words (tokens holding a Latin letter, first 40) that pass an English spell check.
function englishShare(text) {
  const lang = english();
  const words = text.split(/\s+/).filter((w) => LATIN.test(w)).slice(0, 40);
  if (!lang || words.length === 0) return 0;
  const ok = words.filter((w) => util.checkSpelling(w, { language: lang })).length;
  return ok / words.length;
}

// Text that should never get the layout button: links, emails, code-ish tokens.
function looksLikeCode(text) {
  return /:\/\/|www\.|\S@\S+\.\S/.test(text) ||
    text.split(/\s+/).some((tok) => /[a-z][A-Z]|_|\/|\\|[A-Za-z]\d|\d[A-Za-z]/.test(tok));
}

// Returns the converted text, or null if the layout button should not appear.
function layoutFix(text) {
  if (text.length > 2000 || looksLikeCode(text)) return null;
  const latin = (text.match(LATIN_G) || []).length;
  const arabic = (text.match(ARABIC_LETTER_G) || []).length;
  if (latin >= 2 && arabic === 0) {
    // Whole selection typed on U.S. while meaning Persian: most words are not English.
    if (englishShare(text) > 0.5) return null;
    return mapChars(text, US_TO_FA);
  }
  if (arabic >= 2 && latin === 0) {
    // Typed on Persian while meaning English: show only if the result is real English.
    const out = mapChars(text, FA_TO_US);
    return (out.match(LATIN_G) || []).length >= 2 && englishShare(out) >= 0.7 ? out : null;
  }
  if (latin >= 2 && arabic >= 2) {
    // Mixed: convert only the Latin words, and only if they are not English.
    const tokens = text.split(/(\s+)/);
    if (englishShare(text) > 0.5) return null;
    return tokens.map((t) => (LATIN.test(t) ? mapChars(t, US_TO_FA) : t)).join("");
  }
  return null;
}

// Letters that never join to the next letter: no half-space is needed after them.
const NON_JOINING = "اآأإدذرزژوؤةء";
const PL = "\u0600-\u06FF"; // Arabic-script block, used inside character classes
const SUFFIX = "هایشان|هایتان|هایمان|هایی|هایم|هایت|هایش|های|ها|ترین|تر";

function normalize(text) {
  let t = text
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[\u0660-\u0669]/g, (d) => FA_DIGITS[d.charCodeAt(0) - 0x660]);
  // A half-space with spaces around it was meant as a half-space.
  t = t.replace(/\u200c+/g, "\u200c").replace(/ *\u200c */g, "\u200c");
  // می / نمی prefix: "می شود" -> "می‌شود"
  t = t.replace(new RegExp(`(^|[^${PL}\\u200c])(ن?می) +(?=[${PL}])`, "g"), "$1$2\u200c");
  // ها / های / تر / ترین suffix: "کتاب ها" -> "کتاب‌ها"
  t = t.replace(
    new RegExp(`([${PL}]) +(${SUFFIX})(?=$|[^${PL}\\u200c])`, "g"),
    (_, last, suf) => last + (NON_JOINING.includes(last) ? "" : "\u200c") + suf,
  );
  // Half-spaces at a word edge do nothing; drop them.
  t = t.replace(new RegExp(`(^|[^${PL}])\\u200c`, "g"), "$1").replace(new RegExp(`\\u200c(?=$|[^${PL}])`, "g"), "");
  return t;
}

function swapDigits(text) {
  if (FA_OR_AR_DIGIT.test(text)) {
    return text.replace(/[\u06F0-\u06F9\u0660-\u0669]/g, (d) => FA_TO_US[d]);
  }
  return text.replace(/[0-9]/g, (d) => FA_DIGITS[d]);
}

defineExtension({
  actions(input) {
    const text = input.text;
    const out = [];

    const fixed = layoutFix(text);
    if (fixed !== null && fixed !== text) {
      out.push({ title: "Fix layout", icon: "symbol:keyboard", code: () => popclip.pasteText(fixed) });
    }

    if (ARABIC_LETTER.test(text)) {
      const norm = normalize(text);
      if (norm !== text) {
        out.push({ title: "Fix Persian", icon: "symbol:wand.and.stars", code: () => popclip.pasteText(norm) });
      }
    }

    // Digits: only for Persian text, text with Persian digits, or a bare number.
    if (ANY_DIGIT.test(text) && (ARABIC_LETTER.test(text) || FA_OR_AR_DIGIT.test(text) || /^[\s\d.,٫٬،+\-/:]+$/.test(text))) {
      const swapped = swapDigits(text);
      if (swapped !== text) {
        out.push({ title: "Swap digits", icon: "symbol:textformat.123", code: () => popclip.pasteText(swapped) });
      }
    }
    return out;
  },
});
