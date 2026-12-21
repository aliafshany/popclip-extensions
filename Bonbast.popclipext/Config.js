// #popclip
// name: Bonbast
// identifier: com.ali.popclip.bonbast
// description: Convert money at bonbast.com rates. Select "100 USD", "$100", "۵۰ لیر" etc. to get Toman; a plain number counts as Turkish lira by default; select a Toman (or Rial) amount to get USD, EUR and TRY. Currencies, rate and units are in this extension's settings. Click the result to paste it. Needs the bonbast CLI (pipx install bonbast).
// icon: symbol:dollarsign.circle
// entitlements: [script]
// language: javascript

const FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const CODES = "USD EUR GBP CHF CAD AUD SEK NOK RUB THB SGD HKD AZN AMD DKK AED JPY TRY CNY SAR INR MYR AFN KWD IQD BHD OMR QAR".split(" ");
// Symbols and names, matched case-insensitively. Longer names first where one contains another.
const ALIASES = [
  ["US$", "USD"], ["$", "USD"], ["€", "EUR"], ["£", "GBP"], ["₺", "TRY"], ["¥", "JPY"], ["₽", "RUB"], ["₹", "INR"],
  ["dollars", "USD"], ["dollar", "USD"], ["دلار", "USD"],
  ["euros", "EUR"], ["euro", "EUR"], ["یورو", "EUR"],
  ["pounds", "GBP"], ["pound", "GBP"], ["پوند", "GBP"],
  ["liras", "TRY"], ["lira", "TRY"], ["tl", "TRY"], ["لیره", "TRY"], ["لیر", "TRY"],
  ["dirhams", "AED"], ["dirham", "AED"], ["درهم", "AED"],
  ["ریال عمان", "OMR"], ["omani rial", "OMR"],
  ["yen", "JPY"], ["ین", "JPY"], ["yuan", "CNY"], ["یوان", "CNY"], ["rubles", "RUB"], ["ruble", "RUB"], ["روبل", "RUB"],
  ["dinar", "IQD"], ["دینار", "IQD"],
];
const TOMAN = /^(تومان|تومن|toman|tomans|t)$/i;
const RIAL = /^(ریال|rial|rials|irr|rls?\.?|﷼)$/i;
const SYMBOL = { USD: "$", EUR: "€", GBP: "£", TRY: "₺", JPY: "¥", RUB: "₽", INR: "₹" };

function unitOf(word) {
  const w = word.trim();
  if (!w) return { kind: "none" };
  if (TOMAN.test(w)) return { kind: "toman" };
  if (RIAL.test(w)) return { kind: "rial" };
  const up = w.toUpperCase();
  if (CODES.includes(up)) return { kind: "fx", code: up };
  const hit = ALIASES.find(([a]) => a.toLowerCase() === w.toLowerCase());
  return hit ? { kind: "fx", code: hit[1] } : null;
}

// "1,250.50", "1.250,50", "45,90", "1.250" (TRY: thousands) -> number, else NaN.
// With both separators the last one is the decimal point. A lone comma before 1-2 digits is
// decimal (Turkish style); commas before groups of 3 are thousands. A lone dot is decimal,
// except before exactly 3 digits for TRY, where Turkish prices use it for thousands.
function toNumber(raw, tr) {
  let s = raw.replace(/[\u066C\u060C]/g, ",").replace(/[.,]+$/, "");
  const dots = (s.match(/\./g) || []).length;
  const commas = (s.match(/,/g) || []).length;
  if (dots && commas) {
    const dec = s.lastIndexOf(".") > s.lastIndexOf(",") ? "." : ",";
    s = s.split(dec === "." ? "," : ".").join("").replace(dec, ".");
  } else if (commas) {
    if (/^\d{1,3}(,\d{3})+$/.test(s)) s = s.replace(/,/g, "");
    else if (commas === 1 && /,\d{1,2}$/.test(s)) s = s.replace(",", ".");
    else return NaN;
  } else if (dots > 1 || (dots === 1 && tr && /^\d{1,3}\.\d{3}$/.test(s))) {
    if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
    else return NaN;
  }
  return /^\d+(\.\d+)?$/.test(s) ? Number(s) : NaN;
}

// Parse "100 USD", "$100", "۵۰ لیر", "1.250,50 TL", "1,250,000 تومان", "1250". Null if not money.
// A plain number is read as the "plain" setting: a currency code (default TRY), toman or rial.
function parse(raw, plain) {
  const text = raw.trim();
  if (text.length > 40) return null;
  const persian = /[\u06F0-\u06F9\u0660-\u0669]/.test(text);
  const t = text
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x6f0))
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x660))
    .replace(/٫/g, ".");
  const m = t.match(/^(.*?)\s*(\d[\d.,\u066C\u060C]*)\s*(.*?)$/);
  if (!m) return null;
  const [, before, num, after] = m;
  if (before && after) return null;
  let unit = unitOf(before || after);
  if (!unit) return null;
  const bare = unit.kind === "none";
  if (bare) {
    const p = (plain || "TRY").trim();
    unit = /^toman$/i.test(p) ? { kind: "toman" } : /^rial$/i.test(p) ? { kind: "rial" } : { kind: "fx", code: p.toUpperCase() };
  }
  const value = toNumber(num, unit.code === "TRY");
  if (!(value > 0)) return null;
  if (bare) {
    const int = num.replace(/[.,\u066C\u060C].*$/, "");
    if (/^0\d{6,}/.test(int) || int.length > 15) return null; // phone numbers, ids
    if (unit.kind !== "fx") {
      // Toman/Rial: only money-sized numbers, and not a year.
      if (value < 1000) return null;
      if (/^\d{4}$/.test(num) && ((value >= 1300 && value < 1500) || (value >= 1900 && value < 2100))) return null;
    }
  }
  return { ...unit, value, persian };
}

function fmt(n, persian, maxFrac) {
  const s = n.toLocaleString("en-US", { maximumFractionDigits: maxFrac ?? (n < 10 ? 2 : n < 1000 ? 1 : 0) });
  return persian ? s.replace(/\d/g, (d) => FA_DIGITS[d]).replace(/,/g, "٬").replace(/\./g, "٫") : s;
}

async function rates(side, cacheMinutes) {
  let { stdout } = await popclip.runShellScriptFile("bonbast.zsh", {
    interpreter: "/bin/zsh",
    env: { TTL_MIN: String(cacheMinutes ?? "10") },
  });
  if (stdout === "NOBONBAST") throw new Error("bonbast CLI not found: pipx install bonbast");
  if (stdout === "NETWORK") throw new Error("bonbast.com unreachable, direct and through 127.0.0.1:1082");
  // bonbast.com unreachable: the script falls back to the last cached rates.
  let note = "";
  if (stdout.startsWith("STALE ")) {
    const cut = stdout.indexOf("\n");
    const when = new Date(Number(stdout.slice(6, cut)) * 1000);
    note = ` (offline, rates from ${when.toLocaleString("en-GB", { dateStyle: "short", timeStyle: "short" })})`;
    stdout = stdout.slice(cut + 1);
  }
  const data = JSON.parse(stdout);
  // Toman per ONE unit: some currencies are quoted per 10 or per 100 ("10 Japanese Yen").
  const rate = (code) => {
    const r = data[code];
    if (!r) throw new Error(`no rate for ${code}`);
    const per = Number((r.name.match(/^(\d+)\s/) || [, 1])[1]);
    return r[side === "sell" ? "sell" : "buy"] / per;
  };
  return { rate, note };
}

async function convert(p, o) {
  const { rate, note } = await rates(o.rate, o.cache);
  const rial = o.unit === "rial";
  const label = (persian) => (rial ? (persian ? "ریال" : "Rial") : persian ? "تومان" : "Toman");
  if (p.kind === "fx") {
    const toman = p.value * rate(p.code);
    const out = Math.round(rial ? toman * 10 : toman);
    return `${fmt(p.value, p.persian, 2)} ${p.code} = ${fmt(out, p.persian, 0)} ${label(p.persian)}${note}`;
  }
  const toman = p.kind === "rial" ? p.value / 10 : p.value;
  const codes = (o.show || "USD, EUR, TRY").toUpperCase().split(/[\s,]+/).filter(Boolean);
  const parts = codes.map((code) => {
    const v = fmt(toman / rate(code), false);
    return SYMBOL[code] ? `${SYMBOL[code]}${v}` : `${v} ${code}`;
  });
  return `${fmt(rial ? toman * 10 : toman, false, 0)} ${label(false)} = ${parts.join(" · ")}${note}`;
}

// PopClip does not allow dynamic actions together with scripts, so a pattern decides
// when the button shows: a number, with or without a currency before or after it.
// parse() makes the final call at click time.
const N = "[0-9۰-۹٠-٩]";
const NUM = `${N}[0-9۰-۹٠-٩,٬،.٫]*`;

const PRE = "(?:US\\$|[$€£₺¥₽₹]|[A-Za-z]{3})";
const POST = "(?:[$€£₺¥₽₹]|[A-Za-z\\u0600-\\u06FF][A-Za-z\\u0600-\\u06FF .]{0,11})";

defineExtension({
  options: [
    { identifier: "show", label: "Currencies for a Toman amount", type: "string", defaultValue: "USD, EUR, TRY",
      description: "Codes separated by commas, e.g. USD, EUR, TRY, AED, GBP, OMR." },
    { identifier: "rate", label: "Rate", type: "multiple", values: ["buy", "sell"],
      valueLabels: ["Buy", "Sell"], defaultValue: "buy" },
    { identifier: "plain", label: "A plain number is in", type: "multiple", allowOther: true,
      values: ["TRY", "USD", "EUR", "AED", "toman", "rial"],
      valueLabels: ["Turkish Lira", "US Dollar", "Euro", "UAE Dirham", "Toman", "Rial"], defaultValue: "TRY",
      description: "Other: any currency code bonbast.com lists, e.g. GBP or OMR." },
    { identifier: "unit", label: "Show Iranian amounts in", type: "multiple", values: ["toman", "rial"],
      valueLabels: ["Toman", "Rial"], defaultValue: "toman" },
    { identifier: "cache", label: "Cache rates for", type: "multiple", values: ["0", "5", "10", "15", "30", "60"],
      valueLabels: ["Off (fetch every time)", "5 minutes", "10 minutes", "15 minutes", "30 minutes", "1 hour"],
      defaultValue: "10" },
  ],
  regex: new RegExp(`^\\s*(?:${PRE}\\s*${NUM}|${NUM}\\s*${POST}|${NUM})\\s*$`, "u"),
  async action(input, options) {
    try {
      const p = parse(input.text, options.plain);
      if (!p) return popclip.showText("Bonbast: not a money amount");
      popclip.showText(await convert(p, options), { preview: true });
    } catch (e) {
      popclip.showText(`Bonbast: ${e.message ?? e}`);
    }
  },
});
