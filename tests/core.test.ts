import { test } from "node:test";
import assert from "node:assert/strict";
import { encodeQR, dataCodewords, CapacityError } from "../src/core/qr";
import { encodeContent, escapeWifi, foldLine, safeFilename, zonedToUtc, checkWebUrl } from "../src/core/payloads";
import { DEFAULT_DESIGN, TEMPLATES, applyTemplate, contrast, readiness, projectSchema } from "../src/core/design";

const payload = (type: string, values: Record<string, string>) => {
  const r = encodeContent(type, values);
  assert.ok(r.ok, JSON.stringify(r));
  return r.payload;
};

test("capacity tables match the published limits", () => {
  assert.equal(dataCodewords(1, "L"), 19);
  assert.equal(dataCodewords(10, "M"), 216);
  assert.equal(dataCodewords(40, "L"), 2956);
  assert.equal(dataCodewords(40, "H"), 1276);
  assert.equal(encodeQR("a".repeat(2953), "L").version, 40);
  assert.throws(() => encodeQR("a".repeat(2954), "L"), CapacityError);
});

test("URL validation rejects dangerous and partial addresses", () => {
  for (const bad of ["javascript:alert(1)", "data:text/html,x", "example.com", "https:/x", "https://a b.com"]) assert.ok(checkWebUrl(bad), bad);
  assert.equal(checkWebUrl("https://example.com/a?b=1"), null);
  assert.equal(encodeContent("url", { url: "javascript:alert(1)" }).ok, false);
});

test("Wi-Fi escaping", () => {
  assert.equal(escapeWifi('a;b,c:d"e\\f'), 'a\\;b\\,c\\:d\\"e\\\\f');
  assert.equal(payload("wifi", { ssid: "Cafe;1", password: "secret12", hidden: "true" }), "WIFI:T:WPA;S:Cafe\\;1;P:secret12;H:true;;");
  assert.equal(payload("wifi", { ssid: "Open", security: "None", password: "x" }), "WIFI:T:nopass;S:Open;;");
});

test("email, phone and SMS", () => {
  assert.equal(payload("email", { to: "a@b.co", subject: "Hi & bye", body: "1\n2" }), "mailto:a@b.co?subject=Hi%20%26%20bye&body=1%0D%0A2");
  assert.equal(encodeContent("email", { to: "nope" }).ok, false);
  assert.equal(payload("phone", { number: "+977 (1) 555-0100" }), "tel:+97715550100");
  assert.equal(payload("sms", { number: "555 0100", message: "a:b" }), "SMSTO:5550100:a:b");
});

test("vCard is escaped and folded", () => {
  const v = payload("contact", { first: "A;B", last: "C,D", notes: "n".repeat(200) });
  assert.match(v, /^BEGIN:VCARD\r\nVERSION:3.0\r\nN:C\\,D;A\\;B;;;/);
  for (const line of v.split("\r\n")) assert.ok(Buffer.byteLength(line) <= 75);
  assert.equal(foldLine("é".repeat(50)).split("\r\n ").join(""), "é".repeat(50));
});

test("events convert zones and require the end after the start", () => {
  assert.equal(zonedToUtc("2027-01-10T10:00", "Asia/Kathmandu"), "20270110T041500Z");
  assert.equal(zonedToUtc("2027-07-01T12:00", "Europe/London"), "20270701T110000Z");
  assert.equal(encodeContent("event", { title: "x", start: "2027-01-02T10:00", end: "2027-01-01T10:00" }).ok, false);
});

test("location ranges", () => {
  assert.equal(encodeContent("location", { lat: "91", lon: "0" }).ok, false);
  assert.match(payload("location", { lat: "27.7", lon: "85.3" }), /openstreetmap\.org\/\?mlat=27\.7&mlon=85\.3/);
});

test("filenames are sanitised and keep non-Latin letters", () => {
  assert.equal(safeFilename("../My: menu?", "qr", "png"), "My-menu.png");
  assert.equal(safeFilename("मेनु", "qr", "svg"), "मेनु.svg");
  assert.equal(safeFilename("///", "qivaro-website-qr", "pdf"), "qivaro-website-qr.pdf");
});

test("contrast, readiness, templates and project schema", () => {
  assert.equal(Math.round(contrast("#000000", "#ffffff")), 21);
  assert.equal(readiness(DEFAULT_DESIGN, 2, 25, 1024).status, "Ready to test");
  assert.equal(readiness({ ...DEFAULT_DESIGN, fg: "#ffffff", bg: "#000000" }, 2, 25, 1024).status, "Configuration issue");
  for (const t of TEMPLATES) assert.notEqual(readiness(applyTemplate(DEFAULT_DESIGN, t), 3, 29, 1024).status, "Configuration issue", t.id);
  const p = { schema: 1, id: "a", name: "n", type: "url", values: {}, design: DEFAULT_DESIGN, createdAt: "x", updatedAt: "x" };
  assert.ok(projectSchema.safeParse(p).success);
  assert.ok(!projectSchema.safeParse({ ...p, design: { ...DEFAULT_DESIGN, fg: '"><script>' } }).success);
  assert.ok(!projectSchema.safeParse({ ...p, design: { ...DEFAULT_DESIGN, logo: "https://evil.example/x.png" } }).success);
});

test("every type page has its own long-form content", async () => {
  const { LANDING } = await import("../src/app/content");
  const { DETAILS } = await import("../src/app/details");
  assert.deepEqual(Object.keys(DETAILS).sort(), Object.keys(LANDING).sort());
  const uses = Object.values(DETAILS).map((d) => d.use);
  assert.equal(new Set(uses).size, uses.length);
});
