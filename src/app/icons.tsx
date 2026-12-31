/** Small line icons, one per content type. */
const PATHS: Record<string, string> = {
  url: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18",
  text: "M5 6h14M5 11h14M5 16h9",
  wifi: "M3 9a13 13 0 0 1 18 0M6 13a8.5 8.5 0 0 1 12 0M9.5 16.5a3.5 3.5 0 0 1 5 0M12 20h.01",
  email: "M3 6h18v12H3zM3 7l9 7 9-7",
  phone: "M6 3h4l2 5-3 2a12 12 0 0 0 5 5l2-3 5 2v4a2 2 0 0 1-2 2A17 17 0 0 1 4 5a2 2 0 0 1 2-2",
  sms: "M4 4h16v12H10l-5 4v-4H4zM8 10h.01M12 10h.01M16 10h.01",
  contact: "M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8M4 21c1-9 15-9 16 0",
  location: "M12 21S5 14 5 9a7 7 0 0 1 14 0c0 5-7 12-7 12M12 7a2 2 0 1 0 0 4 2 2 0 0 0 0-4",
  youtube: "M3 6h18v12H3zM10 9l6 3-6 3z",
  "social-media": "M6 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6M18 3a3 3 0 1 0 0 6 3 3 0 0 0 0-6M18 15a3 3 0 1 0 0 6 3 3 0 0 0 0-6M9 11l6-4M9 13l6 4",
  event: "M4 5h16v16H4zM4 10h16M8 3v4M16 3v4",
  image: "M4 4h16v16H4zM4 17l5-5 4 4 3-3 4 4M9 8h.01",
  video: "M3 6h12v12H3zM15 10l6-3v10l-6-3",
  document: "M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h7",
  app: "M7 3h10v18H7zM11 18h2",
  advanced: "M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16",
};
export const Icon = ({ name }: { name: string }) => (
  <svg className="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={PATHS[name] ?? PATHS.url} />
  </svg>
);
