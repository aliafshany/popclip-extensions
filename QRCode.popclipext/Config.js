// #popclip
// name: QR Code
// identifier: com.ali.popclip.qr
// description: Make a QR code from the selection with the QR generator built into macOS. Click opens it in Preview (or copies the image, or saves it to the Desktop; see "Click does"). Shift-click copies, Option-click saves. By default the button shows only for links (https, vless, ss and other schemes) and Wi-Fi join strings; set "Show for" to any text.
// icon: symbol:qrcode
// entitlements: [script]
// language: javascript

// Links of any scheme (https, vless, vmess, ss, trojan, tg…) or a Wi-Fi join string.
const LINK = /^\s*(?:[a-z][a-z0-9+.-]*:\/\/\S+|WIFI:\S.*)\s*$/is;

async function make(input, options) {
  const text = input.text.trim();
  const mode = popclip.modifiers.shift ? "copy" : popclip.modifiers.option ? "desktop" : options.click || "preview";
  try {
    const { stdout } = await popclip.runShellScriptFile("qr.zsh", {
      interpreter: "/bin/zsh",
      env: { QR_TEXT: text },
      arguments: [mode],
    });
    // A checkmark, not showText: showText also copies its text, which would replace the image.
    if (stdout === "copied") popclip.showSuccess();
  } catch (e) {
    const err = `${e.stderr ?? ""}`;
    const why = /too long/.test(err) ? "text too long for a QR code (max about 2,950 bytes)" : err || e.message || String(e);
    popclip.showText(`QR Code: ${why.trim().slice(0, 140)}`);
  }
}

defineExtension({
  options: [
    { identifier: "click", label: "Click does", type: "multiple", values: ["preview", "copy", "desktop"],
      valueLabels: ["Open in Preview", "Copy the image", "Save to the Desktop"], defaultValue: "preview" },
    { identifier: "scope", label: "Show for", type: "multiple", values: ["links", "any"],
      valueLabels: ["Links only (https, vless, ss, WIFI: …)", "Any text up to 2,900 characters"], defaultValue: "links" },
  ],
  actions: [
    { requirements: ["text", "option-scope=links"], regex: LINK, code: make },
    { requirements: ["text", "option-scope=any"], regex: /^[\s\S]{1,2900}$/, code: make },
  ],
});
