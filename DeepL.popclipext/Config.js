// #popclip
// name: DeepL
// identifier: com.ali.popclip.deepl
// description: Translate the selection with DeepL. By default any language is auto-detected and translated into English, and English text goes to Persian. Set the input language, output language and the fallback in this extension's settings. Click shows the result (click it to paste); Shift-click replaces the selection. Needs a DeepL API key (free tier works).
// icon: symbol:translate
// entitlements: [script]
// language: javascript

// [DeepL code, label]. Source codes have no region; target codes do for EN, PT, ZH.
const SOURCES = [
  ["auto", "Auto-detect"], ["EN", "English"], ["FA", "Persian"], ["TR", "Turkish"], ["AR", "Arabic"],
  ["DE", "German"], ["FR", "French"], ["ES", "Spanish"], ["IT", "Italian"], ["NL", "Dutch"], ["PT", "Portuguese"],
  ["RU", "Russian"], ["UK", "Ukrainian"], ["ZH", "Chinese"], ["JA", "Japanese"], ["KO", "Korean"],
];
const TARGETS = [
  ["EN-US", "English (US)"], ["EN-GB", "English (UK)"], ["FA", "Persian"], ["TR", "Turkish"], ["AR", "Arabic"],
  ["DE", "German"], ["FR", "French"], ["ES", "Spanish"], ["IT", "Italian"], ["NL", "Dutch"],
  ["PT-BR", "Portuguese (Brazil)"], ["PT-PT", "Portuguese (Portugal)"], ["RU", "Russian"], ["UK", "Ukrainian"],
  ["ZH-HANS", "Chinese (simplified)"], ["JA", "Japanese"], ["KO", "Korean"],
];
const choice = (identifier, label, list, defaultValue, description) => ({
  identifier, label, description, type: "multiple", defaultValue, allowOther: true,
  values: list.map((t) => t[0]), valueLabels: list.map((t) => t[1]),
});

const base = (code) => code.split("-")[0].toUpperCase().replace(/^PRS$/, "FA");
const ARABIC_LETTERS = /[\u0621-\u064A\u0671-\u06D3\u06FA-\u06FC]/g;
const LATIN_LETTERS = /[A-Za-z\u00C0-\u024F]/g;

// Share of words that pass the macOS English spell check (first 40 words).
let enCode;
function englishShare(text) {
  if (enCode === undefined) {
    const codes = util.getSpellingLanguages().map((l) => l.code);
    enCode = codes.find((c) => c === "en") ?? codes.find((c) => c.startsWith("en")) ?? null;
  }
  const words = text.split(/\s+/).filter((w) => /[A-Za-z]/.test(w)).slice(0, 40);
  if (!enCode || words.length === 0) return 0;
  return words.filter((w) => util.checkSpelling(w, { language: enCode })).length / words.length;
}

// Cheap local guess of the source (FA, EN or null), to skip a wasted call when the text
// is already in the output language. DeepL's own detection is the final word.
function guessSource(text) {
  const arabic = (text.match(ARABIC_LETTERS) || []).length;
  const latin = (text.match(LATIN_LETTERS) || []).length;
  if (arabic > latin) return "FA";
  // Any other script mixed in (e.g. Chinese with one English word): let DeepL detect it.
  if (/[^\P{L}\p{Script=Latin}]/u.test(text)) return null;
  return englishShare(text) >= 0.6 ? "EN" : null;
}

async function translate(text, target, source, apikey) {
  const { stdout } = await popclip.runShellScriptFile("deepl.zsh", {
    interpreter: "/bin/zsh",
    env: { TEXT: text, TARGET: target, SOURCE: source === "auto" ? "" : source, DEEPL_KEY: apikey || "" },
  });
  if (stdout === "NOKEY") {
    popclip.showSettings();
    throw new Error("add your DeepL API key in this extension's settings");
  }
  if (stdout === "NETWORK") throw new Error("DeepL unreachable, direct and through 127.0.0.1:1082");
  const cut = stdout.lastIndexOf("\n");
  const code = stdout.slice(cut + 1);
  const body = stdout.slice(0, cut);
  if (code === "456") throw new Error("DeepL monthly quota used up");
  if (code === "403") throw new Error("DeepL rejected the API key");
  if (code === "400") throw new Error(`DeepL refused the language settings: ${body.slice(0, 160)}`);
  if (code !== "200") throw new Error(`DeepL error ${code}: ${body.slice(0, 160)}`);
  return JSON.parse(body).translations[0];
}

// "never" means always use the bar; a typed number is used as is; anything else falls back to 500.
function fullscreenLimit(value) {
  if (`${value ?? ""}`.trim().toLowerCase() === "never") return Infinity;
  const n = parseInt(`${value ?? ""}`.replace(/[,\s]/g, ""), 10);
  return Number.isFinite(n) && n > 0 ? n : 500;
}

async function run(input, options) {
  const text = input.text.trim();
  const source = options.source || "auto";
  const output = options.target || "EN-US";
  const fallback = options.fallback || "none";
  const known = source !== "auto" ? base(source) : guessSource(text);

  let target = output;
  if (known === base(output)) {
    if (fallback === "none") return popclip.showText("DeepL: already in the output language");
    target = fallback;
  }
  let t = await translate(text, target, source, options.apikey);
  // DeepL found the text is already in the output language: use the fallback once.
  if (target === output && base(t.detected_source_language) === base(output) && fallback !== "none") {
    target = fallback;
    t = await translate(text, target, source, options.apikey);
  }

  const result = t.text;
  if (popclip.modifiers.shift) {
    await popclip.pasteText(result);
  } else if (result.length <= fullscreenLimit(options.fullscreen)) {
    popclip.showText(result, { preview: true });
  } else {
    await popclip.copyText(result);
    popclip.showText(result, { style: "large" });
  }
}

defineExtension({
  options: [
    { identifier: "apikey", label: "DeepL API key", type: "secret", keychain: "local",
      description: "Free or Pro key from https://www.deepl.com/your-account/keys. Leave empty to use the key file of the Alfred Translate workflow (~/Library/Application Support/Alfred/Workflow Data/com.ali.translate/deepl.key)." },
    choice("source", "Input language", SOURCES, "auto"),
    choice("target", "Output language", TARGETS, "EN-US"),
    choice("fallback", "If the text is already in the output language, translate it to",
      [["none", "Nothing (show a note)"], ...TARGETS], "FA"),
    choice("fullscreen", "Show fullscreen when the translation is longer than",
      [["160", "160 characters"], ["300", "300 characters"], ["500", "500 characters"], ["1000", "1,000 characters"],
       ["2000", "2,000 characters"], ["never", "Never (always show in the bar)"]], "500",
      "Shorter results show in the PopClip bar (click to paste). Longer ones are copied and shown in Large Type. Choose Other to type any number."),
  ],
  regex: /\p{L}/u,
  async action(input, options) {
    try {
      await run(input, options);
    } catch (e) {
      popclip.showText(`DeepL: ${e.message ?? e}`);
    }
  },
});
