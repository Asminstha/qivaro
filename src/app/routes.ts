import { ARTICLES, LANDING } from "./content";

export interface Meta { title: string; description: string }

const STATIC: Record<string, [string, string]> = {
  "/": ["Qivaro: Free Custom QR Code Generator", "Create customizable static QR codes for websites, Wi-Fi, contacts and more. Add your logo and download in multiple formats without signing up."],
  "/generator": ["QR code generator with logo and vector export | Qivaro", "Design a static QR code in your browser with live preview, logo, frames and PNG, SVG or PDF download."],
  "/qr-code": ["All QR code types | Qivaro", "Choose from website, Wi-Fi, contact, event, location and other static QR code generators."],
  "/templates": ["QR code design templates | Qivaro", "Ready-made QR styles for menus, retail, events and social profiles that you can customize."],
  "/image-tools": ["Private browser image tools | Qivaro", "Compress, resize and convert images on your own device without uploading them."],
  "/image-tools/compress": ["Compress images in your browser | Qivaro", "Shrink JPEG and WebP files on your device and compare sizes before downloading."],
  "/image-tools/resize": ["Resize images in your browser | Qivaro", "Set exact dimensions or a percentage for PNG, JPEG and WebP images without uploading."],
  "/image-tools/convert": ["Convert PNG, JPEG and WebP | Qivaro", "Convert image formats locally in your browser."],
  "/history": ["Saved QR projects | Qivaro", "Projects you saved in this browser."],
  "/faq": ["QR code questions and answers | Qivaro", "Answers about static QR codes, expiry, logos, formats, privacy and troubleshooting."],
};

export const ROUTES: string[] = [
  ...Object.keys(STATIC),
  ...Object.keys(ARTICLES),
  ...Object.keys(LANDING).map((id) => `/qr-code/${id}`),
];

export function routeMeta(path: string): Meta {
  const s = STATIC[path];
  if (s) return { title: s[0], description: s[1] };
  const a = ARTICLES[path];
  if (a) return { title: `${a.title.replace(/\.$/, "")} | Qivaro`, description: `${a.title.replace(/\.$/, "")}. ${a.lead}` };
  const l = path.startsWith("/qr-code/") ? LANDING[path.slice(9)] : undefined;
  if (l) return { title: `${l[0]} | Qivaro`, description: `${l[1]} ${l[2]}` };
  return { title: "Page not found | Qivaro", description: "This page does not exist." };
}
