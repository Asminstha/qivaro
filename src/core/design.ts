import { z } from "zod";

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/);
export const PATTERNS = ["square", "dots", "rounded", "extra-rounded", "classy", "classy-rounded"] as const;
export const EYES = ["square", "rounded", "circle", "leaf"] as const;

export const designSchema = z.object({
  fg: hex,
  bg: hex,
  transparent: z.boolean(),
  pattern: z.enum(PATTERNS),
  outerEye: z.enum(EYES),
  innerEye: z.enum(EYES),
  outerColor: hex,
  innerColor: hex,
  gradient: z.enum(["none", "linear", "radial"]),
  fg2: hex,
  rotation: z.number().min(0).max(360),
  ec: z.enum(["L", "M", "Q", "H"]),
  quiet: z.number().int().min(0).max(10),
  logo: z.string().regex(/^data:image\/png;base64,[A-Za-z0-9+/=]+$/).nullable(),
  logoAspect: z.number().positive(),
  logoSize: z.number().min(0.05).max(0.35),
  logoPlate: z.boolean(),
  frame: z.string().max(28),
  frameColor: hex,
});
export type Design = z.infer<typeof designSchema>;

export const DEFAULT_DESIGN: Design = {
  fg: "#101113", bg: "#ffffff", transparent: false, pattern: "square",
  outerEye: "square", innerEye: "square", outerColor: "#101113", innerColor: "#101113",
  gradient: "none", fg2: "#3b2f8f", rotation: 45, ec: "M", quiet: 4,
  logo: null, logoAspect: 1, logoSize: 0.18, logoPlate: true, frame: "", frameColor: "#101113",
};

export interface Template {
  id: string;
  name: string;
  category: "Business" | "Social" | "Creative" | "Everyday";
  design: Partial<Design>;
}

const t = (id: string, name: string, category: Template["category"], fg: string, bg: string, extra: Partial<Design> = {}): Template => ({
  id, name, category,
  design: { fg, bg, outerColor: fg, innerColor: fg, frameColor: fg, ...extra },
});

export const TEMPLATES: Template[] = [
  t("minimal", "Minimal", "Everyday", "#101113", "#ffffff"),
  t("monochrome", "Monochrome", "Everyday", "#22252b", "#f8f8f5", { pattern: "rounded", outerEye: "rounded" }),
  t("corporate", "Corporate", "Business", "#12315c", "#ffffff", { outerEye: "rounded", frame: "Get in touch" }),
  t("retail", "Retail", "Business", "#7a1230", "#fff7f4", { pattern: "rounded", outerEye: "rounded", innerEye: "rounded", frame: "Scan me" }),
  t("restaurant", "Restaurant", "Business", "#4a2412", "#fff8ec", { pattern: "classy", outerEye: "leaf", innerEye: "leaf", frame: "View menu" }),
  t("premium", "Premium", "Business", "#2b2417", "#f4ecd8", { pattern: "classy-rounded", outerEye: "leaf", innerEye: "circle", ec: "Q" }),
  t("digital", "Digital", "Creative", "#14161a", "#d5fa52", { pattern: "square", outerEye: "rounded" }),
  t("creative", "Creative", "Creative", "#3b2f8f", "#ffffff", { pattern: "extra-rounded", outerEye: "circle", innerEye: "circle", gradient: "linear", fg2: "#8c1d5b" }),
  t("neon", "Neon", "Creative", "#0b3d2e", "#d9ffe9", { pattern: "dots", outerEye: "rounded", innerEye: "circle", ec: "Q" }),
  t("social", "Social", "Social", "#5b1a8b", "#ffffff", { pattern: "dots", outerEye: "circle", innerEye: "circle", gradient: "radial", fg2: "#a3124a", frame: "Follow us" }),
  t("event", "Event", "Social", "#1d1b4b", "#f1efff", { pattern: "rounded", outerEye: "leaf", innerEye: "rounded", frame: "Visit website" }),
  t("education", "Education", "Everyday", "#0e4a4f", "#f3fbfb", { pattern: "rounded", outerEye: "square" }),
];

/** Templates change appearance only; an uploaded logo and the quiet zone survive. */
export function applyTemplate(current: Design, template: Template): Design {
  return {
    ...DEFAULT_DESIGN,
    ...template.design,
    logo: current.logo,
    logoAspect: current.logoAspect,
    logoSize: current.logoSize,
    logoPlate: current.logoPlate,
    ec: current.logo ? "H" : (template.design.ec ?? DEFAULT_DESIGN.ec),
  };
}

export function luminance(color: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(color.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}
export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
  return (x! + 0.05) / (y! + 0.05);
}

export interface Readiness {
  status: "Ready to test" | "Review recommended" | "Configuration issue";
  notes: { level: "warn" | "issue"; text: string }[];
}

/** Rule-based checks. These are not a prediction of scan success. */
export function readiness(d: Design, version: number, size: number, pixels: number): Readiness {
  const notes: Readiness["notes"] = [];
  const add = (level: "warn" | "issue", text: string) => notes.push({ level, text });
  const bg = d.transparent ? "#ffffff" : d.bg;
  const inks = [d.fg, d.outerColor, d.innerColor, ...(d.gradient === "none" ? [] : [d.fg2])];
  const worst = Math.min(...inks.map((c) => contrast(c, bg)));
  if (inks.some((c) => luminance(c) >= luminance(bg))) add("issue", "Code colors are lighter than the background. Many scanners cannot read inverted codes.");
  else if (worst < 3) add("issue", `Contrast is too low (${worst.toFixed(1)}:1). Darken the code or lighten the background.`);
  else if (worst < 4.5) add("warn", `Contrast is modest (${worst.toFixed(1)}:1). Aim for 4.5:1 or more.`);
  if (d.quiet < 2) add("issue", "The quiet zone is under 2 modules. Scanners may not find the code.");
  else if (d.quiet < 4) add("warn", "The quiet zone is under the recommended 4 modules.");
  if (d.logo) {
    if (d.logoSize > 0.25) add("issue", "The logo is very large and may hide too much data.");
    else if (d.logoSize > 0.2) add("warn", "The logo is large. Test on several phones.");
    if (d.ec === "L" || d.ec === "M") add("warn", "Use error correction Q or H with a logo.");
  }
  if (version > 15) add("warn", "Long content makes a dense code. Shorten it or print larger.");
  if (pixels / (size + d.quiet * 2) < 4) add("warn", "The download is small for this much data. Choose more pixels.");
  if (d.transparent) add("warn", "Transparent codes need a light, plain surface behind them.");
  if (d.gradient !== "none") add("warn", "Gradients can lower reliability. Test before printing.");
  const status = notes.some((n) => n.level === "issue") ? "Configuration issue" : notes.length ? "Review recommended" : "Ready to test";
  return { status, notes };
}

export const projectSchema = z.object({
  schema: z.literal(1),
  id: z.string().min(1).max(64),
  name: z.string().max(120),
  type: z.string().max(32),
  values: z.record(z.string().max(5000)),
  design: designSchema,
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type Project = z.infer<typeof projectSchema>;
