// Static production build: client bundle, prerendered pages, SEO files and host config.
import { createRequire } from "node:module";
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { delimiter, resolve } from "node:path";

const require = createRequire(import.meta.url);
const esbuild = require("esbuild");
// Settings come from site.config.json; environment variables override them.
const config = JSON.parse(readFileSync("site.config.json", "utf8"));
const base = (process.env.BASE_PATH ?? config.basePath ?? "").replace(/\/+$/, "");
const site = (process.env.SITE_URL ?? config.siteUrl ?? "").replace(/\/+$/, "");
if (site && !/^https:\/\/[^/]+$/.test(site)) throw new Error("siteUrl must look like https://example.com, with no path.");
if (base && !/^\/[A-Za-z0-9._~\/-]+$/.test(base)) throw new Error("basePath must look like /folder.");
// Search engine ownership codes: only the content="..." value from their meta tag.
const verification = [["google-site-verification", config.googleSiteVerification], ["msvalidate.01", config.bingSiteVerification]].filter(([, v]) => v);
if (verification.some(([, v]) => !/^[A-Za-z0-9_-]+$/.test(v))) throw new Error("Verification values are the content of the meta tag, not the whole tag.");
const nodePaths = process.env.NODE_PATH?.split(delimiter).filter(Boolean) ?? [];
rmSync("dist", { recursive: true, force: true });
rmSync(".ssr", { recursive: true, force: true });
mkdirSync("dist", { recursive: true });
cpSync("public", "dist", { recursive: true });

const common = {
  bundle: true, jsx: "automatic", nodePaths, logLevel: "warning",
  define: { __BASE__: JSON.stringify(base), __SITE_URL__: JSON.stringify(site), "process.env.NODE_ENV": '"production"' },
};
const client = await esbuild.build({
  ...common, entryPoints: { app: "src/main.tsx" }, outdir: "dist/assets", format: "esm", splitting: true,
  minify: true, target: "es2022", entryNames: "[name]-[hash]", chunkNames: "chunk-[hash]", metafile: true,
});
await esbuild.build({ ...common, entryPoints: ["src/app/image.worker.ts"], outfile: "dist/assets/image.worker.js", format: "esm", minify: true });
await esbuild.build({ entryPoints: ["src/styles/app.css"], outfile: "dist/assets/app.css", minify: true, bundle: true, external: ["*.woff"], logLevel: "warning" });
await esbuild.build({ ...common, entryPoints: ["src/entry-server.tsx"], outfile: ".ssr/server.cjs", platform: "node", format: "cjs" });

const script = Object.keys(client.metafile.outputs).find((f) => /\/app-[A-Z0-9]+\.js$/.test(f)).replace("dist", "");
const { render, routeMeta, ROUTES, FAQ, DETAILS } = require(resolve(".ssr/server.cjs"));
const esc = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const ld = (data) => `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`;

function page(path, noindex = false) {
  const { title, description } = routeMeta(path);
  const url = site && path !== "/404" ? `${site}${base}${path === "/" ? "/" : `${path}/`}` : "";
  const data = [];
  if (path === "/") data.push({ "@context": "https://schema.org", "@type": "WebApplication", name: "Qivaro", applicationCategory: "UtilitiesApplication", operatingSystem: "Any modern browser", description, offers: { "@type": "Offer", price: "0", priceCurrency: "USD" }, ...(url && { url }) });
  if (path === "/") data.push({ "@context": "https://schema.org", "@type": "WebSite", name: "Qivaro", ...(url && { url }) });
  if (path === "/how-to-use") data.push({ "@context": "https://schema.org", "@type": "Article", headline: title.split(" |")[0], description, ...(url && { mainEntityOfPage: url }) });
  const detail = path.startsWith("/qr-code/") ? DETAILS[path.slice(9)] : undefined;
  if (detail) data.push({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: detail.faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) });
  if (path === "/faq") data.push({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: FAQ.flatMap((g) => g.items).map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) });
  if (url && path !== "/") data.push({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: path.split("/").filter(Boolean).map((_, i, all) => ({ "@type": "ListItem", position: i + 1, name: routeMeta(`/${all.slice(0, i + 1).join("/")}`).title.split(/ \||:/)[0], item: `${site}${base}/${all.slice(0, i + 1).join("/")}/` })) });
  return `<!doctype html>
<html lang="en" data-theme="dark">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Qivaro">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#101113">
${path === "/" ? verification.map(([n, v]) => `<meta name="${n}" content="${v}">`).join("") : ""}
${url ? `<link rel="canonical" href="${url}"><meta property="og:url" content="${url}"><meta property="og:image" content="${site}${base}/og.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">` : ""}
${noindex ? '<meta name="robots" content="noindex">' : ""}
<link rel="icon" href="${base}/favicon.svg" type="image/svg+xml">
<link rel="manifest" href="${base}/site.webmanifest">
<script src="${base}/theme.js"></script>
<link rel="stylesheet" href="${base}/assets/app.css">
${data.map(ld).join("\n")}
</head>
<body>
<div id="preloader" aria-hidden="true">
<svg viewBox="0 0 21 21">
<path class="pl-corner pl-a" fill-rule="evenodd" d="M0 0h7v7H0zM1 1v5h5V1zM2 2h3v3H2z"/>
<path class="pl-corner pl-b" fill-rule="evenodd" d="M14 0h7v7h-7zM15 1v5h5V1zM16 2h3v3h-3z"/>
<path class="pl-corner pl-c" fill-rule="evenodd" d="M0 14h7v7H0zM1 15v5h5v-5zM2 16h3v3H2z"/>
${[[9,0],[11,1],[9,3],[12,4],[9,6],[11,8],[0,9],[2,9],[4,11],[6,9],[8,10],[10,11],[13,9],[15,11],[17,9],[19,10],[9,13],[11,15],[13,13],[9,17],[12,19],[15,15],[17,17],[19,14],[19,19],[14,18]].map(([x, y], i) => `<rect class="pl-cell" x="${x}" y="${y}" width="1.9" height="1.9" style="animation-delay:${250 + ((i * 7) % 26) * 24}ms"/>`).join("")}
</svg>
<p>Qivaro</p>
<span class="pl-bar"></span>
</div>
<noscript><p style="padding:16px">The pages can be read without JavaScript, but the generator and image tools need it.</p></noscript>
<div id="root">${render(path)}</div>
<script type="module" src="${base}${script}"></script>
</body>
</html>`;
}

for (const path of ROUTES) {
  mkdirSync(`dist${path}`, { recursive: true });
  writeFileSync(`dist${path === "/" ? "" : path}/index.html`, page(path, path === "/history"));
}
writeFileSync("dist/404.html", page("/404", true));

writeFileSync("dist/site.webmanifest", JSON.stringify({ name: "Qivaro", short_name: "Qivaro", start_url: `${base}/`, display: "standalone", background_color: "#101113", theme_color: "#101113", icons: [{ src: `${base}/favicon.svg`, sizes: "any", type: "image/svg+xml" }] }));
writeFileSync("dist/robots.txt", `User-agent: *\nAllow: /\n${site ? `Sitemap: ${site}${base}/sitemap.xml\n` : ""}`);
if (site) writeFileSync("dist/sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${ROUTES.filter((p) => p !== "/history").map((p) => `<url><loc>${site}${base}${p === "/" ? "/" : `${p}/`}</loc></url>`).join("\n")}\n</urlset>\n`);
else console.warn("SITE_URL not set: no sitemap.xml or canonical links were written.");

const csp = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self' data:; worker-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'";
writeFileSync("dist/_headers", `/*\n  Content-Security-Policy: ${csp}\n  Referrer-Policy: strict-origin-when-cross-origin\n  X-Content-Type-Options: nosniff\n  X-Frame-Options: DENY\n  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()\n  Strict-Transport-Security: max-age=31536000\n  Cross-Origin-Opener-Policy: same-origin\n\n${base}/fonts/*\n  Cache-Control: public, max-age=604800\n\n${base}/assets/chunk-*\n  Cache-Control: public, max-age=31536000, immutable\n\n${base}/assets/app-*\n  Cache-Control: public, max-age=31536000, immutable\n`);
rmSync(".ssr", { recursive: true, force: true });
console.log(`Built ${ROUTES.length} pages + 404 into dist/`);
