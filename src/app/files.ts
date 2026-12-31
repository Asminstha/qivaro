export function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function loadImage(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => (URL.revokeObjectURL(url), resolve(img));
    img.onerror = () => (URL.revokeObjectURL(url), reject(new Error("This image could not be read.")));
    img.src = url;
  });
}

export const canvasBlob = (canvas: HTMLCanvasElement, type: string, quality?: number) =>
  new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (b) => (b && b.type === type ? resolve(b) : reject(new Error("This browser cannot create that format."))),
      type,
      quality,
    ),
  );

/** Rasterises an uploaded logo to a small PNG. SVG is flattened here, so scripts and remote links never survive. */
export async function readLogo(file: File): Promise<{ logo: string; logoAspect: number }> {
  if (!["image/png", "image/jpeg", "image/webp", "image/svg+xml"].includes(file.type)) throw new Error("Use a PNG, JPEG, WebP or SVG image.");
  if (file.size > 2 * 1024 * 1024) throw new Error("Logos must be 2 MB or smaller.");
  const img = await loadImage(file);
  const w = img.naturalWidth || 512;
  const h = img.naturalHeight || 512;
  if (w * h > 40_000_000) throw new Error("This image has too many pixels.");
  const scale = Math.min(1, 512 / Math.max(w, h));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(w * scale));
  canvas.height = Math.max(1, Math.round(h * scale));
  canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
  return { logo: canvas.toDataURL("image/png"), logoAspect: canvas.width / canvas.height };
}
