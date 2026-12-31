/** Turns a QR matrix and a design into vector shapes. SVG, raster and PDF all use these. */
import type { QRMatrix } from "./qr";
import type { Design } from "./design";

export interface Scene {
  width: number; // in module units
  height: number;
  shapes: { d: string; fill: string; paint?: boolean }[];
  logo?: { x: number; y: number; w: number; h: number };
  frameText?: { text: string; x: number; y: number; size: number; fill: string };
}

const n = (v: number) => +v.toFixed(3);
const K = 0.5523;

/** Rectangle with independent corner radii [tl, tr, br, bl], clockwise. */
function box(x: number, y: number, w: number, h: number, r: [number, number, number, number]): string {
  const [a, b, c, d] = r;
  const corner = (r1: number, x0: number, y0: number, cx: number, cy: number, x1: number, y1: number) =>
    r1 ? `C${n(x0 + (cx - x0) * K)} ${n(y0 + (cy - y0) * K)} ${n(x1 + (cx - x1) * K)} ${n(y1 + (cy - y1) * K)} ${n(x1)} ${n(y1)}` : "";
  return (
    `M${n(x + a)} ${n(y)}L${n(x + w - b)} ${n(y)}` +
    corner(b, x + w - b, y, x + w, y, x + w, y + b) +
    `L${n(x + w)} ${n(y + h - c)}` +
    corner(c, x + w, y + h - c, x + w, y + h, x + w - c, y + h) +
    `L${n(x + d)} ${n(y + h)}` +
    corner(d, x + d, y + h, x, y + h, x, y + h - d) +
    `L${n(x)} ${n(y + a)}` +
    corner(a, x, y + a, x, y, x + a, y) +
    "Z"
  );
}

/** Same outline drawn anticlockwise, so it cuts a hole under both fill rules (PDF uses nonzero). */
function hole(x: number, y: number, w: number, h: number, [a, b, c, d]: [number, number, number, number]): string {
  const corner = (r: number, x0: number, y0: number, cx: number, cy: number, x1: number, y1: number) =>
    r ? `C${n(x0 + (cx - x0) * K)} ${n(y0 + (cy - y0) * K)} ${n(x1 + (cx - x1) * K)} ${n(y1 + (cy - y1) * K)} ${n(x1)} ${n(y1)}` : "";
  return (
    `M${n(x + a)} ${n(y)}` + corner(a, x + a, y, x, y, x, y + a) +
    `L${n(x)} ${n(y + h - d)}` + corner(d, x, y + h - d, x, y + h, x + d, y + h) +
    `L${n(x + w - c)} ${n(y + h)}` + corner(c, x + w - c, y + h, x + w, y + h, x + w, y + h - c) +
    `L${n(x + w)} ${n(y + b)}` + corner(b, x + w, y + b, x + w, y, x + w - b, y) + "Z"
  );
}

function eye(shape: Design["outerEye"], x: number, y: number, s: number, cut = false): string {
  const r = shape === "circle" ? s / 2 : shape === "rounded" ? s * 0.28 : shape === "leaf" ? s * 0.36 : 0;
  return (cut ? hole : box)(x, y, s, s, shape === "leaf" ? [r, 0, r, 0] : [r, r, r, r]);
}

export function buildScene(qr: QRMatrix, design: Design): Scene {
  const { size, modules, reserved } = qr;
  const q = design.quiet;
  const inner = size + q * 2;
  const framed = design.frame.trim().length > 0;
  const pad = framed ? 1 : 0;
  const banner = framed ? Math.max(5, inner * 0.16) : 0;
  const width = inner + pad * 2;
  const height = inner + pad * 2 + banner;
  const o = q + pad;
  const shapes: Scene["shapes"] = [];

  if (framed) shapes.push({ d: box(0, 0, width, height, [2, 2, 2, 2]), fill: design.frameColor });
  if (!design.transparent) shapes.push({ d: box(pad, pad, inner, inner, [0, 0, 0, 0]), fill: design.bg });
  else if (framed) {
    // Cut a window out of the frame so the background really is transparent.
    shapes[0]!.d += hole(pad, pad, inner, inner, [0, 0, 0, 0]);
  }

  // Logo area, snapped outwards to whole modules.
  let logo: Scene["logo"];
  let clear: [number, number, number, number] | null = null;
  if (design.logo) {
    const max = size * design.logoSize;
    const w = design.logoAspect >= 1 ? max : max * design.logoAspect;
    const h = design.logoAspect >= 1 ? max / design.logoAspect : max;
    logo = { x: o + (size - w) / 2, y: o + (size - h) / 2, w, h };
    const m = design.logoPlate ? 0.75 : 0;
    clear = [logo.x - m - o, logo.y - m - o, logo.x + w + m - o, logo.y + h + m - o];
  }

  const inFinder = (x: number, y: number) => (x < 7 && y < 7) || (x >= size - 7 && y < 7) || (x < 7 && y >= size - 7);
  const dark = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= size || y >= size || !modules[y]![x] || inFinder(x, y)) return false;
    if (clear && !reserved[y]![x] && x + 0.5 > clear[0] && y + 0.5 > clear[1] && x + 0.5 < clear[2] && y + 0.5 < clear[3]) return false;
    return true;
  };

  let data = "";
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (!dark(x, y)) continue;
      const X = x + o;
      const Y = y + o;
      // Function patterns stay square so decoders can rely on them.
      const style = reserved[y]![x] ? "square" : design.pattern;
      const up = dark(x, y - 1), down = dark(x, y + 1), left = dark(x - 1, y), right = dark(x + 1, y);
      if (style === "square") data += box(X, Y, 1, 1, [0, 0, 0, 0]);
      else if (style === "dots") data += box(X + 0.06, Y + 0.06, 0.88, 0.88, [0.44, 0.44, 0.44, 0.44]);
      else {
        const tl = !up && !left, tr = !up && !right, br = !down && !right, bl = !down && !left;
        const classy = style === "classy" || style === "classy-rounded";
        const r = style === "rounded" || style === "classy" ? 0.35 : 0.5;
        data += box(X, Y, 1, 1, [tl ? r : 0, tr && !classy ? r : 0, br ? r : 0, bl && !classy ? r : 0]);
      }
    }
  }
  shapes.push({ d: data, fill: design.fg, paint: true });

  for (const [fx, fy] of [[0, 0], [size - 7, 0], [0, size - 7]] as const) {
    const x = fx + o;
    const y = fy + o;
    // Outer ring is drawn with an even-odd hole.
    shapes.push({ d: eye(design.outerEye, x, y, 7) + eye(design.outerEye, x + 1, y + 1, 5, true), fill: design.outerColor });
    shapes.push({ d: eye(design.innerEye, x + 2, y + 2, 3), fill: design.innerColor });
  }

  if (logo && design.logoPlate) {
    const m = 0.6;
    shapes.push({
      d: box(logo.x - m, logo.y - m, logo.w + m * 2, logo.h + m * 2, [1, 1, 1, 1]),
      fill: design.transparent ? "#ffffff" : design.bg,
    });
  }

  let frameText: Scene["frameText"];
  if (framed) {
    const text = design.frame.trim();
    const size_ = Math.min(banner * 0.55, (width * 0.9) / (text.length * 0.62));
    const light = parseInt(design.frameColor.slice(1, 3), 16) * 0.3 + parseInt(design.frameColor.slice(3, 5), 16) * 0.59 + parseInt(design.frameColor.slice(5), 16) * 0.11 > 150;
    frameText = { text, x: width / 2, y: inner + pad * 2 + banner / 2 - 0.3, size: size_, fill: light ? "#101113" : "#ffffff" };
  }

  return { width, height, shapes, logo, frameText };
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function toSVG(scene: Scene, design: Design, pixelWidth: number): string {
  const { width, height } = scene;
  const pixelHeight = Math.round((pixelWidth * height) / width);
  let defs = "";
  if (design.gradient !== "none") {
    const stops = `<stop offset="0" stop-color="${design.fg}"/><stop offset="1" stop-color="${design.fg2}"/>`;
    const cx = width / 2;
    const cy = width / 2;
    if (design.gradient === "linear") {
      const a = (design.rotation * Math.PI) / 180;
      const dx = (Math.cos(a) * width) / 2;
      const dy = (Math.sin(a) * width) / 2;
      defs = `<defs><linearGradient id="g" gradientUnits="userSpaceOnUse" x1="${n(cx - dx)}" y1="${n(cy - dy)}" x2="${n(cx + dx)}" y2="${n(cy + dy)}">${stops}</linearGradient></defs>`;
    } else {
      defs = `<defs><radialGradient id="g" gradientUnits="userSpaceOnUse" cx="${cx}" cy="${cy}" r="${n(width * 0.6)}">${stops}</radialGradient></defs>`;
    }
  }
  const paths = scene.shapes
    .map((s) => `<path fill="${s.paint && design.gradient !== "none" ? "url(#g)" : s.fill}" fill-rule="evenodd" d="${s.d}"/>`)
    .join("");
  const logo = scene.logo && design.logo
    ? `<image href="${design.logo}" x="${n(scene.logo.x)}" y="${n(scene.logo.y)}" width="${n(scene.logo.w)}" height="${n(scene.logo.h)}"/>`
    : "";
  const f = scene.frameText;
  const text = f
    ? `<text x="${n(f.x)}" y="${n(f.y)}" font-family="Inter, system-ui, Arial, sans-serif" font-weight="700" font-size="${n(f.size)}" text-anchor="middle" dominant-baseline="central" fill="${f.fill}">${esc(f.text)}</text>`
    : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n(width)} ${n(height)}" width="${pixelWidth}" height="${pixelHeight}">${defs}${paths}${logo}${text}</svg>`;
}
