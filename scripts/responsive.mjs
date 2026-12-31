// Layout audit of every page at many sizes. Usage: node scripts/responsive.mjs (preview server running).
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const url = process.env.URL ?? "http://localhost:4173";
const PATHS = ["/", "/generator/", "/templates/", "/history/", "/image-tools/", "/image-tools/compress/", "/image-tools/resize/", "/image-tools/convert/", "/features/", "/how-to-use/", "/faq/", "/about/", "/privacy-policy/", "/terms-of-use/", "/qr-code/", "/qr-code/wifi/", "/qr-code/contact/", "/qr-code/event/", "/nope/"];
const SIZES = [[280, 653], [320, 568], [360, 740], [375, 667], [390, 844], [412, 915], [430, 932], [540, 720], [600, 960], [768, 1024], [820, 1180], [912, 1368], [1024, 768], [1280, 720], [1536, 730], [568, 320], [667, 375], [844, 390]];
// Classic scrollbars, as on Windows, so scrollbar-related overflow shows up.
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, ignoreDefaultArgs: ["--hide-scrollbars"] });
const problems = new Map();
const note = (what, where) => problems.set(what, [...(problems.get(what) ?? []), where]);
let checked = 0;
for (const [width, height] of SIZES) {
  const page = await browser.newPage({ viewport: { width, height }, reducedMotion: "reduce", hasTouch: width < 1000 });
  page.on("pageerror", (e) => note(`error: ${e.message}`, `${width}`));
  for (const path of PATHS) {
    await page.goto(url + path);
    await page.evaluate(() => document.querySelectorAll("details").forEach((d) => (d.open = true)));
    if (path.startsWith("/generator") || /^\/qr-code\/[a-z-]+\/$/.test(path)) {
      const example = page.getByRole("button", { name: "Fill an example" });
      if (await example.count()) await example.click();
      else await page.locator(".config input, .config textarea").first().fill("https://example.com/a-rather-long-address/without-any-spaces-at-all-to-wrap-on");
    }
    for (const y of [0, 0.5, 1]) {
      await page.evaluate((f) => scrollTo(0, document.documentElement.scrollHeight * f), y);
      await page.waitForTimeout(60);
    }
    checked++;
    const found = await page.evaluate(() => {
      const out = [];
      const root = document.documentElement;
      const name = (e) => e.tagName.toLowerCase() + (typeof e.className === "string" && e.className ? "." + e.className.split(" ")[0] : "");
      const scroller = (e) => {
        for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) if (/(auto|scroll|hidden)/.test(getComputedStyle(p).overflowX)) return true;
        return false;
      };
      if (root.scrollWidth > root.clientWidth + 1) out.push("page scrolls sideways");
      for (const e of document.querySelectorAll("body *")) {
        const r = e.getBoundingClientRect();
        if (!r.width || !r.height || e.closest("#preloader, .skip, .sr, dialog:not([open])")) continue;
        if ((r.right > root.clientWidth + 1 || r.left < -1) && !scroller(e) && !e.closest("nav[data-open=false], .toast, .progress")) out.push(`off screen: ${name(e)}`);
        if (e.matches("main p, main h1, main h2, footer p") && r.left < 8 && getComputedStyle(e).position === "static") out.push(`touches the edge: ${name(e)}`);
        if (innerWidth < 1000 && e.matches("input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=file]):not([type=color]), select, textarea") && parseFloat(getComputedStyle(e).fontSize) < 16) out.push(`iOS would zoom on focus: ${name(e)}`);
        if (innerWidth < 1000 && e.matches("button, .btn, summary, .types button") && !e.matches(".pager button") && (r.height < 40 || r.width < 40)) out.push(`small touch target: ${name(e)}`);
      }
      for (const e of document.querySelectorAll(".preview, .story-view")) {
        const s = getComputedStyle(e);
        if (s.position === "sticky" && s.display !== "none" && e.getBoundingClientRect().height > innerHeight - 70) out.push(`sticky panel taller than screen: ${name(e)}`);
      }
      return [...new Set(out)];
    });
    found.forEach((f) => note(f, `${width}x${height} ${path}`));
  }
  await page.close();
}
await browser.close();
console.log(`${checked} page and size combinations checked`);
for (const [what, where] of problems) console.log(`- ${what} (${where.length}), e.g. ${where.slice(0, 3).join("; ")}`);
if (!problems.size) console.log("no layout problems found");
