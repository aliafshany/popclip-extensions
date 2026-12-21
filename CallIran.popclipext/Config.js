// #popclip
// name: Call Iran
// identifier: com.ali.popclip.call-iran
// description: Call the selected phone number through your iPhone. The button shows only for Iranian mobile and landline numbers (09…, 021…, +98…, in Latin or Persian digits) and for international numbers that start with +, so it stays out of the way on prices and other plain numbers.
// icon: symbol:phone
// language: javascript

const D = "[0-9\\u06F0-\\u06F9\\u0660-\\u0669]"; // Latin, Persian and Arabic-Indic digits
const SEP = "[\\s\\-.]";
// Iranian: 0 or +98 / 0098, then 9 (mobile) or 1–8 (landline area code), then exactly 9 more digits.
// Single spaces, dashes, dots or brackets may sit between digits: 0912 345 67 89, (021) 8877-6655, +98 (0)912…
const IR =
  `(?<!${D}${SEP}?)` +
  `(?:(?:\\+|00|[\\u06F0\\u0660]{2})${SEP}?(?:98|\\u06F9\\u06F8|\\u0669\\u0668)${SEP}?(?:\\(?[0\\u06F0\\u0660]\\)?${SEP}?)?\\(?|\\(?[0\\u06F0\\u0660]${SEP}?\\(?)` +
  `(?:[1-9]|[\\u06F1-\\u06F9]|[\\u0661-\\u0669])(?:[\\s\\-.)]{0,2}${D}){9}` +
  `(?!${SEP}?${D})`;
// Any other country: a leading +, 7 to 14 digits.
const INTL = `(?<![\\w+])\\+(?!${SEP}?98)[1-9](?:[\\s\\-.()]{0,2}[0-9]){6,13}(?!${SEP}?[0-9])`;
const PHONE = new RegExp(`${IR}|${INTL}`);

const toLatin = (s) =>
  s.replace(/[\u06F0-\u06F9]/g, (c) => String(c.charCodeAt(0) - 0x06f0)).replace(/[\u0660-\u0669]/g, (c) => String(c.charCodeAt(0) - 0x0660));

// "+98 (0)912 345 67 89" -> "+989123456789"; "۰۲۱-۸۸۷۷۶۶۵۵" -> "02188776655"
function dialable(match) {
  let n = toLatin(match).replace(/[^\d+]/g, "");
  if (n.startsWith("00")) n = "+" + n.slice(2);
  if (n.startsWith("+980")) n = "+98" + n.slice(4);
  return n;
}

defineExtension({
  action: {
    title: "Call",
    regex: PHONE,
    code(input) {
      popclip.openUrl("tel:" + dialable(input.regexResult[0]));
    },
  },
});
