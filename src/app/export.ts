import type { Design } from "../core/design";
import { toSVG, type Scene } from "../core/render";
import { canvasBlob, loadImage } from "./files";

export type Format = "png" | "svg" | "jpeg" | "webp" | "pdf";
export interface ExportOptions {
  format: Format;
  pixels: number;
  quality: number;
  page: "a4" | "letter";
  widthMm: number;
}

async function raster(scene: Scene, design: Design, pixels: number, type: string, quality: number): Promise<Blob> {
  const img = await loadImage(new Blob([toSVG(scene, design, pixels)], { type: "image/svg+xml" }));
  const canvas = document.createElement("canvas");
  canvas.width = pixels;
  canvas.height = Math.round((pixels * scene.height) / scene.width);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Not enough memory for this size.");
  if (type === "image/jpeg") {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvasBlob(canvas, type, quality);
}

/** Returns the file plus a note when the PDF had to embed a raster image instead of vectors. */
async function pdf(scene: Scene, design: Design, o: ExportOptions): Promise<{ blob: Blob; note?: string }> {
  const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib");
  const doc = await PDFDocument.create();
  const [pw, ph] = o.page === "a4" ? [595.28, 841.89] : [612, 792];
  const page = doc.addPage([pw, ph]);
  const margin = 36;
  let w = (o.widthMm / 25.4) * 72;
  w = Math.min(w, pw - margin * 2, ((ph - margin * 2) * scene.width) / scene.height);
  const unit = w / scene.width;
  const left = (pw - w) / 2;
  const top = (ph + scene.height * unit) / 2;
  const color = (h: string) => rgb(parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5), 16) / 255);

  const font = await doc.embedFont(StandardFonts.HelveticaBold);
  let textFits = true;
  try {
    if (scene.frameText) font.encodeText(scene.frameText.text);
  } catch {
    textFits = false;
  }

  let note: string | undefined;
  if (design.gradient !== "none" || !textFits) {
    const png = await doc.embedPng(await (await raster(scene, design, 2048, "image/png", 1)).arrayBuffer());
    page.drawImage(png, { x: left, y: top - scene.height * unit, width: w, height: scene.height * unit });
    note = "This design uses a gradient or special characters, so the PDF holds a 2048 px image, not vectors.";
  } else {
    for (const s of scene.shapes) if (s.d) page.drawSvgPath(s.d, { x: left, y: top, scale: unit, color: color(s.fill), borderWidth: 0 });
    if (scene.logo && design.logo) {
      const l = scene.logo;
      const png = await doc.embedPng(design.logo);
      page.drawImage(png, { x: left + l.x * unit, y: top - (l.y + l.h) * unit, width: l.w * unit, height: l.h * unit });
    }
    const f = scene.frameText;
    if (f) {
      const size = f.size * unit;
      page.drawText(f.text, { x: left + f.x * unit - font.widthOfTextAtSize(f.text, size) / 2, y: top - f.y * unit - size * 0.36, size, font, color: color(f.fill) });
    }
  }
  return { blob: new Blob([(await doc.save()) as BlobPart], { type: "application/pdf" }), note };
}

export async function exportQR(scene: Scene, design: Design, o: ExportOptions): Promise<{ blob: Blob; note?: string }> {
  if (o.format === "svg") return { blob: new Blob([toSVG(scene, design, o.pixels)], { type: "image/svg+xml" }) };
  if (o.format === "pdf") return pdf(scene, design, o);
  return { blob: await raster(scene, design, o.pixels, `image/${o.format}`, o.quality) };
}
