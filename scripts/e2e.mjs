// Browser run against the production build. Usage: node scripts/e2e.mjs <outdir> (serve dist/ first).
import { createRequire } from "node:module";
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const sharp = require("sharp");
const out = process.argv[2];
const url = process.env.URL ?? "http://localhost:4173";
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined });
const context = await browser.newContext({ acceptDownloads: true, viewport: { width: 1440, height: 950 }, colorScheme: "dark" });
const page = await context.newPage();
const errors = [];
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
page.on("pageerror", (e) => errors.push(e.message));
page.on("dialog", (d) => d.accept());
const results = [];
const step = async (name, fn) => {
  try { await fn(); results.push(`PASS ${name}`); }
  catch (e) { results.push(`FAIL ${name}: ${e.message.split("\n")[0]}`); }
};
const manifest = [];
const payload = "https://example.com/menu?table=12";
const logoFile = `${out}/logo.svg`;
writeFileSync(logoFile, '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><circle cx="50" cy="50" r="48" fill="#526b00"/></svg>');

async function grab(format, tag) {
  await page.getByRole("button", { name: "Download", exact: true }).first().click();
  const dlg = page.locator("dialog[open]");
  await dlg.locator("label", { hasText: new RegExp(`^${format}$`, "i") }).click();
  const [dl] = await Promise.all([page.waitForEvent("download", { timeout: 15000 }), dlg.locator("button.wide").click()]);
  const file = `${out}/${tag}-${dl.suggestedFilename()}`;
  await dl.saveAs(file);
  return file;
}
async function register(file, name) {
  const png = `${name}.png`;
  if (file.endsWith(".pdf")) {
    require("node:child_process").execFileSync("pdftoppm", ["-r", "150", "-png", "-singlefile", file, `${out}/${name}`]);
  } else await sharp(file).flatten({ background: "#ffffff" }).png().toFile(`${out}/${png}`);
  manifest.push({ file: png, payload, group: name.split("-")[0] });
}

await step("home renders and hydrates", async () => {
  await page.goto(url);
  await page.getByLabel("Type and scan it").fill("hello");
  await page.locator("#preloader").waitFor({ state: "hidden" });
  await page.screenshot({ path: `${out}/home-desktop.png` });
});
await step("preloader shows once, then is skipped", async () => {
  const fresh = await browser.newPage();
  await fresh.goto(url);
  if (!(await fresh.locator("#preloader").isVisible())) throw new Error("not shown on first visit");
  await fresh.waitForTimeout(500);
  await fresh.screenshot({ path: `${out}/preloader.png` });
  await fresh.locator("#preloader").waitFor({ state: "hidden", timeout: 4000 });
  await fresh.reload();
  if (await fresh.locator("#preloader").isVisible()) throw new Error("replayed");
  await fresh.close();
});
await step("carousel, pause and use-style", async () => {
  await page.getByRole("button", { name: "Next use case" }).click();
  await page.getByRole("button", { name: "Show Business cards" }).and(page.locator("[aria-current=true]")).waitFor();
  await page.getByRole("button", { name: "Pause" }).click();
  await page.getByRole("button", { name: "Play" }).waitFor();
  await page.locator(".carousel li").first().getByRole("button", { name: "Use this style" }).click();
  await page.getByRole("button", { name: "Fill an example" }).click();
  await page.locator(".preview img").waitFor();
});
await step("home sections", async () => {
  await page.goto(url);
  const n = await page.locator("main section").count();
  for (let i = 0; i < n; i++) {
    await page.locator("main section").nth(i).evaluate((e) => e.scrollIntoView({ behavior: "instant" }));
    await page.waitForTimeout(900);
    await page.screenshot({ path: `${out}/section-${i}.png` });
  }
});
await step("invalid URL shows an error", async () => {
  await page.goto(`${url}/generator/`);
  await page.getByLabel(/Website address/).fill("javascript:alert(1)");
  await page.getByText("Only http and https links are allowed.").waitFor();
});
await step("valid URL shows preview", async () => {
  await page.getByLabel(/Website address/).fill(payload);
  await page.locator(".preview img").waitFor();
  await page.screenshot({ path: `${out}/generator-desktop.png` });
});
for (const f of ["png", "svg", "jpeg", "webp", "pdf"]) await step(`export ${f}`, async () => register(await grab(f, "plain"), `plain-${f}`));
await step("logo, frame and pattern", async () => {
  await page.locator("summary", { hasText: "Style" }).locator("..").getByRole("button", { name: "Restaurant" }).click();
  await page.locator("summary", { hasText: "Logo" }).click();
  await page.locator('input[type=file][accept*="svg"]').setInputFiles(logoFile);
  await page.getByText("Remove logo").waitFor();
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${out}/generator-styled.png` });
});
for (const f of ["png", "svg", "pdf"]) await step(`styled export ${f}`, async () => register(await grab(f, "styled"), `styled-${f}`));
await step("save, reload, edit, rename data persists", async () => {
  await page.getByRole("button", { name: "Save locally" }).click();
  await page.getByText("Saved in this browser.").waitFor();
  await page.goto(`${url}/history/`);
  await page.locator(".projects li").first().waitFor();
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Export JSON" }).click()]);
  await dl.saveAs(`${out}/projects.json`);
  await page.getByRole("button", { name: "Clear all local data" }).click();
  await page.getByText("Nothing saved yet.").waitFor();
  await page.locator('input[type=file]').setInputFiles(`${out}/projects.json`);
  await page.locator(".projects li").first().waitFor();
  await page.getByRole("button", { name: "Edit" }).click();
  if ((await page.getByLabel(/Website address/).inputValue()) !== payload) throw new Error("content not restored");
});
await step("template keeps content", async () => {
  await page.locator("header").getByRole("link", { name: "Templates" }).click();
  await page.getByRole("button", { name: /Neon/ }).click();
  await page.getByRole("button", { name: "Apply template" }).click();
  if ((await page.getByLabel(/Website address/).inputValue()) !== payload) throw new Error("content lost");
});
await step("image resize through worker", async () => {
  await sharp({ create: { width: 800, height: 600, channels: 3, background: "#9b8afb" } }).jpeg().toFile(`${out}/photo.jpg`);
  await page.goto(`${url}/image-tools/resize/`);
  await page.locator(".drop input").setInputFiles(`${out}/photo.jpg`);
  await page.getByLabel("Width (px)").fill("400");
  await page.getByRole("button", { name: "Resize images" }).click();
  await page.getByText(/400×300/).waitFor();
});
await step("type landing page preselects type", async () => {
  await page.goto(`${url}/qr-code/wifi/`);
  await page.getByLabel(/Network name/).waitFor();
  await page.getByRole("heading", { name: "Common questions" }).waitFor();
});
await step("404 page", async () => {
  const r = await page.goto(`${url}/nope`);
  if (r.status() !== 404) throw new Error(`status ${r.status()}`);
  await page.getByRole("heading", { name: "Page not found" }).waitFor();
});
const expected404 = errors.filter((e) => e.includes("404"));
const overflow = [];
for (const theme of ["dark", "light"]) for (const width of [320, 390, 768, 1024, 1920]) {
  await page.setViewportSize({ width, height: 850 });
  for (const path of ["/", "/generator/", "/templates/", "/image-tools/resize/", "/history/", "/faq/"]) {
    await page.goto(url + path);
    await page.evaluate((t) => (document.documentElement.dataset.theme = t), theme);
    const extra = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    if (extra > 1) overflow.push(`${theme} ${width} ${path} +${extra}px`);
    if ((width === 390 && theme === "light" && ["/", "/generator/"].includes(path))) await page.screenshot({ path: `${out}/mobile-${path === "/" ? "home" : "generator"}.png`, fullPage: false });
  }
}
writeFileSync(`${out}/manifest.json`, JSON.stringify(manifest));
console.log(results.join("\n"));
console.log("overflow:", overflow);
console.log("console errors:", errors.filter((e) => !expected404.includes(e)));
await browser.close();
