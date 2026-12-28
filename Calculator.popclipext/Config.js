// #popclip
// name: Calculator
// identifier: com.ali.popclip.calc
// description: Select a calculation and the answer appears as the button ("= 42"). Click replaces the selection with the answer and leaves the clipboard alone (where the text cannot be edited, it copies the answer instead); Shift-click copies the answer; Option-click copies "expression = answer". Understands + - * / // % ^ ×, ÷, x between numbers, 15% (a + 15% adds 15 percent), 15% of 80, 5!, sqrt abs floor ceil ln log sin cos tan round min max, pi, e, Persian digits, "5000 to 6000" (percent change), "15 as % of 80" and "255 in hex|bin|oct".
// icon: symbol:equal.circle
// entitlements: [dynamic]
// language: javascript

// A port of the Alfred Calculator Copy evaluator (calc.py): same syntax, same percent rules.

const FA = "۰۱۲۳۴۵۶۷۸۹";
const AR = "٠١٢٣٤٥٦٧٨٩";
const FUNCS = {
  sqrt: Math.sqrt, abs: Math.abs, floor: Math.floor, ceil: Math.ceil,
  ln: Math.log, log: Math.log10, sin: Math.sin, cos: Math.cos, tan: Math.tan,
};

function normalize(expr) {
  return expr
    .replace(/[۰-۹]/g, (d) => String(FA.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String(AR.indexOf(d)))
    .replace(/٫/g, ".")
    .replace(/\^/g, "**")
    .replace(/×/g, "*")
    .replace(/÷/g, "/")
    .replace(/(?<=\d)\s*[xX]\s*(?=\d)/g, "*")
    .replace(/(?<=\d)[,٬](?=\d{3}(?!\d))/g, "") // thousands separators
    .replace(/%\s+of\s+/gi, " / 100 * ");
}

function tokenize(s) {
  const toks = [];
  let i = 0;
  while (i < s.length) {
    const rest = s.slice(i);
    let m;
    if ((m = /^\s+/.exec(rest))) { i += m[0].length; continue; }
    if ((m = /^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/.exec(rest))) {
      if (/^0\d/.test(m[0]) && !/^0\./.test(m[0])) throw new Error("leading zero"); // 0912… is not a number
      toks.push({ t: "num", v: Number(m[0]) }); i += m[0].length; continue;
    }
    if ((m = /^[A-Za-z_]\w*/.exec(rest))) { toks.push({ t: "name", v: m[0] }); i += m[0].length; continue; }
    if ((m = /^(\*\*|\/\/|[-+*/(),!])/.exec(rest))) { toks.push({ t: m[0] }); i += m[0].length; continue; }
    if (rest[0] === "%") {
      // % before an operand is modulo; anywhere else it is a postfix percent.
      toks.push({ t: /^%\s*[\d.(\w]/.test(rest) ? "mod" : "pct" }); i += 1; continue;
    }
    throw new Error(`unexpected "${rest[0]}"`);
  }
  return toks;
}

function finite(v) {
  if (typeof v !== "number" || !Number.isFinite(v)) throw new Error("result out of range");
  return v;
}

function roundHalfEven(x, nd = 0) {
  const f = 10 ** nd;
  const y = x * f;
  let r = Math.round(y);
  if (Math.abs(Math.abs(y % 1) - 0.5) < 1e-9) r = 2 * Math.round(y / 2);
  return r / f;
}

// Recursive descent with Python's precedence. A node is { v } or, for a bare b%, { v: b/100, pct: b }.
function evaluate(src, stats) {
  const toks = tokenize(normalize(src));
  let p = 0;
  const peek = () => toks[p]?.t;
  const take = (t) => {
    if (peek() !== t) throw new Error(`expected ${t}`);
    return toks[p++];
  };

  function expr() {
    let left = term();
    while (peek() === "+" || peek() === "-") {
      const op = toks[p++].t;
      const right = term();
      stats.ops++;
      // Raycast percent rules: a + b% -> a*(1+b/100), a - b% -> a*(1-b/100)
      if (right.pct !== undefined) left = { v: finite(left.v * (op === "+" ? 1 + right.pct / 100 : 1 - right.pct / 100)) };
      else left = { v: finite(op === "+" ? left.v + right.v : left.v - right.v) };
    }
    return left;
  }
  function term() {
    let left = unary();
    while (["*", "/", "//", "mod"].includes(peek())) {
      const op = toks[p++].t;
      const r = unary().v;
      const l = left.v;
      stats.ops++;
      if ((op === "/" || op === "//" || op === "mod") && r === 0) throw new Error("division by zero");
      left = { v: finite(op === "*" ? l * r : op === "/" ? l / r : op === "//" ? Math.floor(l / r) : ((l % r) + r) % r) };
    }
    return left;
  }
  function unary() {
    if (peek() === "+" || peek() === "-") {
      const op = toks[p++].t;
      const n = unary();
      return { v: op === "-" ? -n.v : n.v };
    }
    return power();
  }
  function power() {
    const base = postfix();
    if (peek() !== "**") return base;
    p++;
    const ex = unary().v;
    stats.ops++;
    if (Math.abs(ex) > 10000) throw new Error("exponent too large");
    return { v: finite(base.v ** ex) };
  }
  function postfix() {
    let n = primary();
    for (;;) {
      if (peek() === "!") {
        p++; stats.ops++;
        const k = n.v;
        if (!Number.isInteger(k) || k < 0 || k > 170) throw new Error("factorial needs a whole number from 0 to 170");
        let f = 1;
        for (let i = 2; i <= k; i++) f *= i;
        n = { v: f };
      } else if (peek() === "pct") {
        p++; stats.ops++;
        n = { v: n.v / 100, pct: n.v };
      } else return n;
    }
  }
  function primary() {
    const tok = toks[p++];
    if (!tok) throw new Error("incomplete expression");
    if (tok.t === "num") { stats.nums++; return { v: tok.v }; }
    if (tok.t === "(") {
      const n = expr();
      take(")");
      return n;
    }
    if (tok.t === "name") {
      const name = tok.v;
      if (peek() !== "(") {
        if (name === "pi") return { v: Math.PI };
        if (name === "e") return { v: Math.E };
        throw new Error(`unknown name ${name}`);
      }
      p++;
      const args = [];
      if (peek() !== ")") {
        args.push(expr().v);
        while (peek() === ",") { p++; args.push(expr().v); }
      }
      take(")");
      stats.ops++;
      if (FUNCS[name]) {
        if (args.length !== 1) throw new Error(`${name}() takes 1 argument`);
        return { v: finite(FUNCS[name](args[0])) };
      }
      if (name === "round") {
        if (args.length < 1 || args.length > 2) throw new Error("round() takes 1 or 2 arguments");
        return { v: roundHalfEven(args[0], args.length === 2 ? Math.trunc(args[1]) : 0) };
      }
      if (name === "min" || name === "max") {
        if (!args.length) throw new Error(`${name}() needs an argument`);
        return { v: Math[name](...args) };
      }
      throw new Error(`unknown function ${name}`);
    }
    throw new Error("unexpected token");
  }

  const result = expr();
  if (p !== toks.length) throw new Error("unexpected text at the end");
  return result.v;
}

// Python's format_result + format_display_title: exact integers, otherwise 12 significant digits.
function display(v) {
  if (v === 0 || Object.is(v, -0)) return "0";
  if (Number.isSafeInteger(v)) return v.toLocaleString("en-US"); // exact, like Python ints
  if (Math.abs(v) >= 1e15) {
    const [m, e] = v.toExponential(11).split("e");
    const ex = Number(e);
    return `${m.replace(/\.?0+$/, "")}e${ex < 0 ? "-" : "+"}${String(Math.abs(ex)).padStart(2, "0")}`;
  }
  return Number(v.toPrecision(12)).toLocaleString("en-US", { maximumSignificantDigits: 12 });
}

const IN_BASE = /^(.+?)\s+in\s+(hex|bin|oct)$/i;
const PCT_OF = /^(.+?)\s+(?:as\s*%|is\s+what\s*%)\s+of\s+(.+?)\s*\??$/i;
const PCT_CHANGE = /^(.+?)\s+to\s+(.+)$/i;
const DATE = /^\s*(?:\d{4}[-/.]\d{1,2}[-/.]\d{1,2}|\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4})\s*$/;

// Returns the answer text, or null when the selection is not a calculation worth showing.
function compute(raw) {
  const s = raw.trim();
  if (!s || s.length > 200 || /\n/.test(s)) return null;
  const latin = normalize(s);
  if (!/\d/.test(latin) || DATE.test(latin)) return null;
  const stats = { ops: 0, nums: 0 };
  try {
    let m;
    if ((m = IN_BASE.exec(s))) {
      const v = evaluate(m[1], stats);
      if (!Number.isInteger(v)) return null;
      const prefix = { hex: "0x", bin: "0b", oct: "0o" }[m[2].toLowerCase()];
      const base = { hex: 16, bin: 2, oct: 8 }[m[2].toLowerCase()];
      return (v < 0 ? "-" : "") + prefix + Math.abs(v).toString(base);
    }
    if ((m = PCT_OF.exec(s))) {
      const a = evaluate(m[1], stats);
      const b = evaluate(m[2], stats);
      if (b === 0) return null;
      return display(roundHalfEven(finite((a / b) * 100), 2)) + "%";
    }
    if ((m = PCT_CHANGE.exec(s))) {
      const a = evaluate(m[1], stats);
      const b = evaluate(m[2], stats);
      if (a === 0) return null;
      const v = roundHalfEven(finite(((b - a) / Math.abs(a)) * 100), 2);
      return (v > 0 ? "+" : "") + display(v) + "%";
    }
    const v = evaluate(s, stats);
    // A bare number ("42", "-5") is not a calculation.
    if (stats.ops === 0) return null;
    return display(v);
  } catch {
    return null;
  }
}

function toPersian(text) {
  if (/^-?0[xbo]/.test(text)) return text;
  return text.replace(/\d/g, (d) => FA[d]).replace(/,/g, "٬").replace(/\./g, "٫");
}

defineExtension({
  actions(input) {
    let answer = compute(input.text);
    if (answer === null) return;
    if (/[۰-۹٠-٩]/.test(input.text)) answer = toPersian(answer);
    const line = `${input.text.trim()} = ${answer}`;
    return {
      title: `= ${answer}`,
      icon: null,
      code() {
        if (popclip.modifiers.option) return popclip.copyText(line);
        if (popclip.modifiers.shift || !popclip.context.canPaste) return popclip.copyText(answer);
        return popclip.pasteText(answer, { restore: true });
      },
    };
  },
});
