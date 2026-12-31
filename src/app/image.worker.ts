import { processImage, type ImageJob } from "./image";

self.onmessage = async (e: MessageEvent<ImageJob>) => {
  try {
    self.postMessage({ result: await processImage(e.data) });
  } catch (err) {
    self.postMessage({ error: err instanceof Error ? err.message : "The image could not be processed." });
  }
};
