// Development mode: build, serve, and rebuild whenever a source file changes.
import { spawn } from "node:child_process";
import { watch } from "node:fs";

const run = (file) => spawn(process.execPath, [file], { stdio: "inherit" });
const build = () => new Promise((done) => run("scripts/build.mjs").on("exit", done));

let server;
let timer;
let building = false;
let again = false;

async function rebuild() {
  if (building) return void (again = true);
  building = true;
  const code = await build();
  building = false;
  if (again) return void ((again = false), rebuild());
  if (code !== 0) return console.error("Build failed. Fix the error above and save again.");
  server ??= run("scripts/serve.mjs");
  console.log("Ready. Refresh the browser to see changes.");
}

await rebuild();
for (const dir of ["src", "public"])
  watch(dir, { recursive: true }, () => {
    clearTimeout(timer);
    timer = setTimeout(rebuild, 200);
  });
process.on("exit", () => server?.kill());
process.on("SIGINT", () => process.exit());
