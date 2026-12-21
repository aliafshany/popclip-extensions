#!/usr/bin/osascript -l JavaScript
// Makes a QR code PNG with macOS's built-in Core Image, no extra software.
// Usage: qr.js <out.png> [copy]   text comes from $QR_TEXT.
// With "copy", the PNG is also put on the clipboard. Prints the PNG path.
ObjC.import("Foundation");
ObjC.import("AppKit");
ObjC.import("CoreImage");

function run(argv) {
  const out = argv[0];
  const env = $.NSProcessInfo.processInfo.environment;
  const text = ObjC.unwrap(env.objectForKey("QR_TEXT")) || "";
  if (!text.trim()) throw new Error("empty text");

  const filter = $.CIFilter.filterWithName("CIQRCodeGenerator");
  filter.setValueForKey($(text).dataUsingEncoding($.NSUTF8StringEncoding), "inputMessage");
  filter.setValueForKey($("M"), "inputCorrectionLevel");
  let qr = filter.outputImage;
  if (qr.isNil()) {
    filter.setValueForKey($("L"), "inputCorrectionLevel");
    qr = filter.outputImage;
  }
  if (qr.isNil()) throw new Error("text too long for a QR code (max about 2,950 bytes)");

  // Scale with hard pixel edges to about 512 px, on white with a 4-module quiet zone.
  const modules = qr.extent.size.width;
  const scale = Math.max(1, Math.floor(512 / (modules + 8)));
  const quiet = 4 * scale;
  const side = modules * scale + 2 * quiet;
  qr = qr.imageBySamplingNearest
    .imageByApplyingTransform($.CGAffineTransformMake(scale, 0, 0, scale, quiet, quiet));
  const white = $.CIImage.imageWithColor($.CIColor.colorWithRedGreenBlue(1, 1, 1))
    .imageByCroppingToRect($.CGRectMake(0, 0, side, side));
  const img = qr.imageByCompositingOverImage(white);

  const ctx = $.CIContext.context;
  const cg = ctx.createCGImageFromRect(img, $.CGRectMake(0, 0, side, side));
  const rep = $.NSBitmapImageRep.alloc.initWithCGImage(cg);
  const png = rep.representationUsingTypeProperties($.NSBitmapImageFileTypePNG, $());
  if (!png.writeToFileAtomically(out, true)) throw new Error("could not write " + out);

  if (argv[1] === "copy") {
    const pb = $.NSPasteboard.generalPasteboard;
    pb.clearContents;
    pb.setDataForType(png, "public.png");
  }
  return out;
}
