export const MAX_BYTES = 10 * 1024 * 1024;
export const MAX_FILES = 5;
export const MAX_PIXELS = 24_000_000;

export interface ImageJob {
  file: File;
  type: "image/png" | "image/jpeg" | "image/webp";
  quality: number;
  width?: number;
  height?: number;
  percent?: number;
}
export interface ImageResult {
  blob: Blob;
  width: number;
  height: number;
  sourceWidth: number;
  sourceHeight: number;
}

/** Runs in a worker when OffscreenCanvas exists, otherwise on the page. */
export async function processImage(job: ImageJob): Promise<ImageResult> {
  const bmp = await createImageBitmap(job.file);
  try {
    if (bmp.width * bmp.height > MAX_PIXELS) throw new Error("This image is over 24 megapixels.");
    const scale = (job.percent ?? 100) / 100;
    let width = job.width ?? (job.height ? (bmp.width * job.height) / bmp.height : bmp.width * scale);
    let height = job.height ?? (job.width ? (bmp.height * job.width) / bmp.width : bmp.height * scale);
    width = Math.max(1, Math.round(width));
    height = Math.max(1, Math.round(height));
    if (width * height > MAX_PIXELS) throw new Error("The output would be over 24 megapixels.");
    const canvas: any = typeof OffscreenCanvas !== "undefined" ? new OffscreenCanvas(width, height) : Object.assign(document.createElement("canvas"), { width, height });
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Not enough memory for this size.");
    if (job.type === "image/jpeg") {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, width, height);
    }
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bmp, 0, 0, width, height);
    const blob: Blob | null = canvas.convertToBlob
      ? await canvas.convertToBlob({ type: job.type, quality: job.quality })
      : await new Promise((r) => canvas.toBlob(r, job.type, job.quality));
    if (!blob || blob.type !== job.type) throw new Error("This browser cannot create that format.");
    return { blob, width, height, sourceWidth: bmp.width, sourceHeight: bmp.height };
  } finally {
    bmp.close();
  }
}
