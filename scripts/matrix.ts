// Writes a matrix of QR images plus their expected payloads for independent decoding.
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { encodeQR, dataCodewords, type ECLevel } from "../src/core/qr";
import { DEFAULT_DESIGN, TEMPLATES, PATTERNS, EYES, applyTemplate, type Design } from "../src/core/design";
import { buildScene, toSVG } from "../src/core/render";
import { encodeContent } from "../src/core/payloads";

const sharp = createRequire(import.meta.url)("sharp");
const out = process.argv[2]!;
mkdirSync(out, { recursive: true });
const manifest: { file: string; payload: string; group: string }[] = [];

const logoPng = await sharp({ create: { width: 64, height: 64, channels: 4, background: "#9b8afb" } }).png().toBuffer();
const logo = `data:image/png;base64,${logoPng.toString("base64")}`;

async function emit(group: string, name: string, payload: string, d: Design, px = 800) {
  const qr = encodeQR(payload, d.ec);
  const scene = buildScene(qr, d);
  const file = `${group}-${name}.png`;
  await sharp(Buffer.from(toSVG(scene, d, px))).flatten({ background: "#ffffff" }).png().toFile(`${out}/${file}`);
  manifest.push({ file, payload, group });
}

const url = "https://example.com/menu?table=12";
for (const ec of ["L", "M", "Q", "H"] as ECLevel[])
  for (let v = 1; v <= 40; v++) {
    const len = dataCodewords(v, ec) - (v <= 9 ? 2 : 3);
    const payload = "qivaro test payload ".repeat(200).slice(0, len);
    await emit("version", `${ec}${v}`, payload, { ...DEFAULT_DESIGN, ec }, (v * 4 + 25) * 6);
  }
for (const pattern of PATTERNS)
  for (const e of EYES) await emit("style", `${pattern}-${e}`, url, { ...DEFAULT_DESIGN, pattern, outerEye: e, innerEye: e });
for (const t of TEMPLATES) await emit("template", t.id, url, applyTemplate(DEFAULT_DESIGN, t));
for (const ec of ["Q", "H"] as ECLevel[])
  for (const size of [0.15, 0.2, 0.25])
    await emit("logo", `${ec}-${size * 100}`, url, { ...DEFAULT_DESIGN, ec, logo, logoSize: size });
const samples: [string, Record<string, string>][] = [
  ["wifi", { ssid: 'Cafe; "Guest"', password: "p@ss;word,123" }],
  ["contact", { first: "Asha", last: "Rai", org: "Himal, Co", phone: "+977 1 5550100", email: "a@example.com" }],
  ["event", { title: "Launch", start: "2027-01-10T10:00", end: "2027-01-10T11:00", zone: "Asia/Kathmandu" }],
  ["email", { to: "a@example.com", subject: "Hello there", body: "Line 1\nLine 2" }],
  ["text", { text: "नमस्ते दुनिया — ünïcode ✓" }],
];
for (const [type, values] of samples) {
  const r = encodeContent(type, values);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  await emit("content", type, r.payload, DEFAULT_DESIGN);
}
writeFileSync(`${out}/manifest.json`, JSON.stringify(manifest));
console.log(manifest.length, "images");
