/** Content types: form definitions, validation and payload encoding. */
export type Values = Record<string, string>;
export interface Field {
  name: string;
  label: string;
  kind?: "text" | "url" | "email" | "tel" | "textarea" | "select" | "checkbox" | "datetime-local" | "password";
  required?: boolean;
  placeholder?: string;
  options?: string[];
  help?: string;
}
export type Encoded = { ok: true; payload: string } | { ok: false; errors: Record<string, string> };

export interface QRType {
  id: string;
  label: string;
  blurb: string;
  note?: string;
  fields: Field[];
  build: (v: Values) => string;
  check?: (v: Values) => Record<string, string>;
}

const val = (v: Values, k: string) => (v[k] ?? "").trim();

export function checkWebUrl(input: string): string | null {
  let url: URL;
  try {
    url = new URL(input);
  } catch {
    return "Enter a full web address, starting with https:// or http://.";
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return "Only http and https links are allowed.";
  if (!/^https?:\/\//i.test(input) || /\s/.test(input)) return "Check the address for typos or spaces.";
  return null;
}
const isEmail = (s: string) => /^[^\s@<>(),;]+@[^\s@<>(),;]+\.[^\s@<>(),;]+$/.test(s);
const isPhone = (s: string) => /^\+?[\d\s().-]{3,25}$/.test(s) && /\d{3}/.test(s.replace(/\D/g, ""));
const dialable = (s: string) => s.replace(/[\s().-]/g, "");

export const escapeWifi = (s: string) => s.replace(/([\\;,":])/g, "\\$1");
export const escapeText = (s: string) =>
  s.replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/;/g, "\\;").replace(/,/g, "\\,");

/** Folds vCard / iCalendar content lines at 75 octets without splitting a character. */
export function foldLine(line: string): string {
  const enc = new TextEncoder();
  let out = "";
  let used = 0;
  for (const ch of line) {
    const n = enc.encode(ch).length;
    if (used + n > 75) {
      out += "\r\n ";
      used = 1;
    }
    out += ch;
    used += n;
  }
  return out;
}
const lines = (rows: (string | false)[]) => rows.filter(Boolean).map((r) => foldLine(r as string)).join("\r\n");

const urlChecks = (v: Values, ...names: string[]) => {
  const e: Record<string, string> = {};
  for (const n of names) {
    const x = val(v, n);
    const problem = x ? checkWebUrl(x) : null;
    if (problem) e[n] = problem;
  }
  return e;
};
const linkType = (id: string, label: string, blurb: string, fieldLabel: string, placeholder: string, note?: string): QRType => ({
  id,
  label,
  blurb,
  note,
  fields: [{ name: "url", label: fieldLabel, kind: "url", required: true, placeholder }],
  build: (v) => val(v, "url"),
  check: (v) => urlChecks(v, "url"),
});

function icsDate(local: string): string {
  return local.replace(/[-:]/g, "") + "00";
}

/** Converts a wall-clock time in an IANA zone to a UTC iCalendar stamp. */
export function zonedToUtc(local: string, timeZone: string): string {
  const asUtc = Date.parse(`${local}:00Z`);
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit",
  });
  const offset = (t: number) => {
    const p = Object.fromEntries(fmt.formatToParts(t).map((x) => [x.type, x.value]));
    return Date.UTC(+p.year!, +p.month! - 1, +p.day!, +p.hour!, +p.minute!, +p.second!) - t;
  };
  let t = asUtc - offset(asUtc);
  t = asUtc - offset(t);
  return new Date(t).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

const validZone = (z: string) => {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: z });
    return true;
  } catch {
    return false;
  }
};

export const QR_TYPES: QRType[] = [
  linkType("url", "Website", "Open a web page.", "Website address", "https://your-site.com"),
  {
    id: "text",
    label: "Text",
    blurb: "Show plain text on the phone.",
    fields: [{ name: "text", label: "Text", kind: "textarea", required: true, placeholder: "Anything you want to show" }],
    build: (v) => v.text ?? "",
  },
  {
    id: "wifi",
    label: "Wi-Fi",
    blurb: "Join a network without typing the password.",
    note: "Anyone who scans this code can read the network name and password.",
    fields: [
      { name: "ssid", label: "Network name (SSID)", required: true },
      { name: "security", label: "Security", kind: "select", options: ["WPA", "WEP", "None"] },
      { name: "password", label: "Password", kind: "password" },
      { name: "hidden", label: "This is a hidden network", kind: "checkbox" },
    ],
    check: (v) => {
      const e: Record<string, string> = {};
      const sec = v.security || "WPA";
      if (sec === "WPA" && (v.password ?? "").length < 8) e.password = "WPA passwords have at least 8 characters.";
      if (sec === "WEP" && !v.password) e.password = "Enter the WEP key.";
      return e;
    },
    build: (v) => {
      const sec = v.security || "WPA";
      const pass = sec === "None" ? "" : `P:${escapeWifi(v.password ?? "")};`;
      return `WIFI:T:${sec === "None" ? "nopass" : sec};S:${escapeWifi(v.ssid ?? "")};${pass}${v.hidden === "true" ? "H:true;" : ""};`;
    },
  },
  {
    id: "email",
    label: "Email",
    blurb: "Start an email with the details filled in.",
    fields: [
      { name: "to", label: "Recipient", kind: "email", required: true, placeholder: "name@company.com" },
      { name: "subject", label: "Subject" },
      { name: "body", label: "Message", kind: "textarea" },
    ],
    check: (v): Record<string, string> => (val(v, "to") && !isEmail(val(v, "to")) ? { to: "That does not look like an email address." } : {}),
    build: (v) => {
      const q = (["subject", "body"] as const)
        .filter((k) => v[k])
        .map((k) => `${k}=${encodeURIComponent(v[k]!.replace(/\r?\n/g, "\r\n"))}`)
        .join("&");
      return `mailto:${encodeURIComponent(val(v, "to")).replace("%40", "@")}${q ? `?${q}` : ""}`;
    },
  },
  {
    id: "phone",
    label: "Phone",
    blurb: "Dial a number.",
    fields: [{ name: "number", label: "Phone number with country code", kind: "tel", required: true, placeholder: "+977 1 5550100" }],
    check: (v): Record<string, string> => (val(v, "number") && !isPhone(val(v, "number")) ? { number: "Use digits, spaces and an optional leading +." } : {}),
    build: (v) => `tel:${dialable(val(v, "number"))}`,
  },
  {
    id: "sms",
    label: "SMS",
    blurb: "Start a text message.",
    note: "Some phones open the message without pre-filling the text.",
    fields: [
      { name: "number", label: "Phone number with country code", kind: "tel", required: true },
      { name: "message", label: "Message", kind: "textarea" },
    ],
    check: (v): Record<string, string> => (val(v, "number") && !isPhone(val(v, "number")) ? { number: "Use digits, spaces and an optional leading +." } : {}),
    build: (v) => `SMSTO:${dialable(val(v, "number"))}:${v.message ?? ""}`,
  },
  {
    id: "contact",
    label: "Contact",
    blurb: "Share a contact card (vCard 3.0).",
    note: "Long cards make dense codes. Keep only what people need.",
    fields: [
      { name: "first", label: "First name", required: true },
      { name: "last", label: "Last name" },
      { name: "org", label: "Organization" },
      { name: "title", label: "Job title" },
      { name: "phone", label: "Phone", kind: "tel" },
      { name: "email", label: "Email", kind: "email" },
      { name: "website", label: "Website", kind: "url" },
      { name: "address", label: "Address" },
      { name: "notes", label: "Notes", kind: "textarea" },
    ],
    check: (v) => {
      const e = urlChecks(v, "website");
      if (val(v, "email") && !isEmail(val(v, "email"))) e.email = "That does not look like an email address.";
      if (val(v, "phone") && !isPhone(val(v, "phone"))) e.phone = "Use digits, spaces and an optional leading +.";
      return e;
    },
    build: (v) => {
      const t = (k: string) => escapeText(val(v, k));
      return lines([
        "BEGIN:VCARD",
        "VERSION:3.0",
        `N:${t("last")};${t("first")};;;`,
        `FN:${escapeText([val(v, "first"), val(v, "last")].filter(Boolean).join(" "))}`,
        !!t("org") && `ORG:${t("org")}`,
        !!t("title") && `TITLE:${t("title")}`,
        !!t("phone") && `TEL;TYPE=CELL:${t("phone")}`,
        !!t("email") && `EMAIL:${t("email")}`,
        !!t("website") && `URL:${val(v, "website")}`,
        !!t("address") && `ADR:;;${t("address")};;;;`,
        !!t("notes") && `NOTE:${t("notes")}`,
        "END:VCARD",
      ]);
    },
  },
  {
    id: "location",
    label: "Location",
    blurb: "Open a place on a map.",
    note: "Uses an OpenStreetMap link unless you paste your own map link. Your live location is never requested.",
    fields: [
      { name: "lat", label: "Latitude", placeholder: "27.7172" },
      { name: "lon", label: "Longitude", placeholder: "85.3240" },
      { name: "label", label: "Label (saved as the project name)" },
      { name: "url", label: "Or a public map link", kind: "url" },
    ],
    check: (v) => {
      const e = urlChecks(v, "url");
      if (val(v, "url")) return e;
      const num = (k: string, max: number, name: string) => {
        const n = Number(val(v, k));
        if (!val(v, k) || !Number.isFinite(n) || Math.abs(n) > max) e[k] = `${name} must be between -${max} and ${max}.`;
      };
      num("lat", 90, "Latitude");
      num("lon", 180, "Longitude");
      return e;
    },
    build: (v) =>
      val(v, "url") ||
      `https://www.openstreetmap.org/?mlat=${Number(val(v, "lat"))}&mlon=${Number(val(v, "lon"))}#map=17/${Number(val(v, "lat"))}/${Number(val(v, "lon"))}`,
  },
  {
    ...linkType("youtube", "YouTube", "Open a video, channel or playlist.", "YouTube link", "https://youtu.be/…"),
    check: (v) => {
      const e = urlChecks(v, "url");
      if (!e.url && val(v, "url")) {
        const host = new URL(val(v, "url")).hostname.replace(/^(www|m|music)\./, "");
        if (host !== "youtube.com" && host !== "youtu.be") e.url = "This is not a youtube.com or youtu.be link.";
      }
      return e;
    },
  },
  linkType("social-media", "Social", "Link a public profile or page.", "Profile link", "https://instagram.com/yourname", "Works with Instagram, Facebook, TikTok, LinkedIn, X, WhatsApp (wa.me), Telegram, Pinterest and any web link."),
  {
    id: "event",
    label: "Event",
    blurb: "Add an event to a calendar.",
    note: "Phone camera support for calendar codes varies. Test with the devices your guests use.",
    fields: [
      { name: "title", label: "Event title", required: true },
      { name: "start", label: "Starts", kind: "datetime-local", required: true },
      { name: "end", label: "Ends", kind: "datetime-local", required: true },
      { name: "zone", label: "Time zone", placeholder: "Asia/Kathmandu", help: "Leave empty to use each guest's local time." },
      { name: "place", label: "Location" },
      { name: "url", label: "Website", kind: "url" },
      { name: "description", label: "Description", kind: "textarea" },
    ],
    check: (v) => {
      const e = urlChecks(v, "url");
      if (v.start && v.end && v.end <= v.start) e.end = "The end must be after the start.";
      if (val(v, "zone") && !validZone(val(v, "zone"))) e.zone = "Unknown time zone. Use a name like Europe/London.";
      return e;
    },
    build: (v) => {
      const zone = val(v, "zone");
      const at = (s: string) => (zone ? zonedToUtc(s, zone) : icsDate(s));
      const t = (k: string) => escapeText(val(v, k));
      return lines([
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//Qivaro//EN",
        "BEGIN:VEVENT",
        `SUMMARY:${t("title")}`,
        `DTSTART:${at(v.start!)}`,
        `DTEND:${at(v.end!)}`,
        !!t("place") && `LOCATION:${t("place")}`,
        !!t("description") && `DESCRIPTION:${t("description")}`,
        !!t("url") && `URL:${val(v, "url")}`,
        "END:VEVENT",
        "END:VCALENDAR",
      ]);
    },
  },
  linkType("image", "Image", "Link an image that is already online.", "Public image address", "https://…/photo.jpg", "Qivaro does not host files. Publish the image with a service you choose, then paste its public link. The image tools can shrink it first."),
  linkType("video", "Video", "Link a video that is already online.", "Public video address", "https://…", "Qivaro does not host video, and playback depends on the destination and the phone."),
  linkType("document", "Document", "Link a PDF or shared document.", "Public document address", "https://…/menu.pdf", "Check the file's sharing permissions so people who scan can open it."),
  {
    id: "app",
    label: "App download",
    blurb: "Link to an app's download page.",
    note: "One code opens one link. It cannot send iPhone and Android users to different stores.",
    fields: [
      { name: "name", label: "App name" },
      { name: "platform", label: "Platform", kind: "select", options: ["Android", "iOS", "Web", "Desktop"] },
      { name: "url", label: "Download link", kind: "url", required: true },
    ],
    check: (v) => urlChecks(v, "url"),
    build: (v) => val(v, "url"),
  },
  {
    id: "advanced",
    label: "Raw data",
    blurb: "Encode your own payload exactly as typed.",
    note: "Scanners decide what to do with custom data. Nothing is checked or rewritten.",
    fields: [{ name: "data", label: "Payload", kind: "textarea", required: true }],
    build: (v) => v.data ?? "",
  },
];

export const typeById = (id: string): QRType => QR_TYPES.find((t) => t.id === id) ?? QR_TYPES[0]!;

export function encodeContent(typeId: string, values: Values): Encoded {
  const type = typeById(typeId);
  const errors: Record<string, string> = {};
  for (const f of type.fields) if (f.required && !val(values, f.name)) errors[f.name] = `${f.label} is required.`;
  Object.assign(errors, type.check?.(values) ?? {});
  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, payload: type.build(values) };
}

export function safeFilename(name: string, fallback: string, ext: string): string {
  const clean = name
    .normalize("NFKC")
    .replace(/[^\p{L}\p{M}\p{N} _-]+/gu, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 80);
  return `${clean || fallback}.${ext}`;
}
