import { DEFAULT_DESIGN, TEMPLATES, applyTemplate, type Design } from "../core/design";
import { encodeQR } from "../core/qr";
import { buildScene, toSVG } from "../core/render";

/** A real, scannable code as an image source. */
export function qrSrc(payload: string, design: Design = DEFAULT_DESIGN): string {
  const scene = buildScene(encodeQR(payload, design.ec), design);
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(toSVG(scene, design, 400))}`;
}

export const styled = (id: string, extra: Partial<Design> = {}): Design => ({
  ...applyTemplate(DEFAULT_DESIGN, TEMPLATES.find((t) => t.id === id)!),
  ...extra,
});
