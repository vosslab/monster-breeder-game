/**
 * Render the README's illustrative hatchery lineup from production art.
 *
 * Run from the repository root:
 *   node devel/render_hatchery_lineup.mjs
 *
 * Uses the game portrait renderer and SVG sprite. Requires Playwright Chromium
 * and cwebp.
 */
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { copyFile, mkdtemp, readFile, rm } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { build } from "esbuild";
import { chromium } from "playwright";

const run = promisify(execFile);
const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));
const SOURCE_SPRITE = resolve(ROOT, "src/monsters.svg");
const SOURCE_FONT = resolve(ROOT, "src/fonts/atkinson_hyperlegible_next.woff2");
const OUTPUT = resolve(ROOT, "docs/screenshots/hatchery_lineup.webp");

function fragmentIds(svg) {
  return new Set([...svg.matchAll(/\sid=["']([^"']+)["']/g)].map((match) => match[1]));
}

async function servedPage(bundle, sprite, font) {
  const page = `<!doctype html>
<meta charset="utf-8">
<title>Hatchery lineup illustration</title>
<style>
  @font-face { font-family: Atkinson; src: url("/fonts/atkinson_hyperlegible_next.woff2") format("woff2"); font-display: block; }
  :root { color: #fff9ee; background: #201626; font-family: Atkinson, system-ui, sans-serif; }
  * { box-sizing: border-box; }
  body { width: 1600px; height: 1000px; margin: 0; overflow: hidden; background: #201626; }
  main { position: relative; isolation: isolate; width: 100%; height: 100%; overflow: hidden; padding: 68px 92px 58px; }
  .halo { position: absolute; z-index: -2; border-radius: 50%; filter: blur(1px); opacity: .92; }
  .halo-one { width: 720px; height: 720px; top: -345px; left: 420px; background: radial-gradient(circle, #9160bf 0 20%, #553578 51%, transparent 71%); }
  .halo-two { width: 650px; height: 650px; right: -185px; bottom: -280px; background: radial-gradient(circle, #f3b34c 0 13%, #b25f50 38%, transparent 70%); }
  .starfield { position: absolute; inset: 0; z-index: -1; opacity: .36; background-image: radial-gradient(circle at 12% 21%, #fff9ee 0 2px, transparent 2.5px), radial-gradient(circle at 89% 15%, #f5d8ff 0 2px, transparent 2.5px), radial-gradient(circle at 74% 74%, #fff9ee 0 1.5px, transparent 2px), radial-gradient(circle at 31% 87%, #f9c85c 0 2px, transparent 2.5px); }
  header { position: relative; max-width: 700px; }
  .eyebrow { margin: 0 0 11px; color: #9ee6dd; font-size: 17px; font-weight: 800; letter-spacing: .16em; text-transform: uppercase; }
  h1 { max-width: 660px; margin: 0; font-size: 69px; line-height: .95; letter-spacing: -.055em; }
  .lede { width: 500px; margin: 18px 0 0; color: #e8dbea; font-size: 23px; line-height: 1.32; }
  .lineup { position: absolute; right: 78px; bottom: 64px; left: 78px; display: flex; align-items: end; justify-content: space-between; gap: 12px; }
  .specimen { position: relative; display: grid; justify-items: center; width: 244px; min-height: 435px; padding: 25px 18px 17px; border: 1px solid rgba(255,249,238,.38); border-radius: 30px 30px 21px 21px; background: linear-gradient(155deg, rgba(255,255,255,.16), rgba(255,255,255,.045)); box-shadow: 0 18px 0 rgba(14,8,20,.17), 0 24px 52px rgba(8,4,12,.28); backdrop-filter: blur(5px); }
  .specimen::after { position: absolute; right: 18px; bottom: 67px; left: 18px; height: 1px; content: ""; background: rgba(255,249,238,.22); }
  .monster-atlas { display: block; width: 223px; height: 223px; margin: auto; filter: drop-shadow(0 11px 8px rgba(21,10,25,.32)); }
  .specimen h2 { align-self: end; margin: 7px 0 0; font-size: 26px; line-height: 1; letter-spacing: -.035em; }
  .specimen p { margin: 9px 0 0; color: #e9dced; font-size: 15px; font-weight: 700; letter-spacing: .02em; }
  .specimen.hero { width: 385px; min-height: 525px; padding-top: 19px; border: 3px solid #a5f0e5; border-radius: 48px 48px 26px 26px; background: linear-gradient(160deg, #63418a 0%, #3d2858 68%, #33223f); box-shadow: 0 22px 0 rgba(11,6,16,.2), 0 29px 70px rgba(10,5,16,.43), inset 0 0 0 1px rgba(255,255,255,.18); transform: translateY(-12px); }
  .specimen.hero::after { bottom: 73px; left: 29px; right: 29px; background: rgba(165,240,229,.46); }
  .specimen.hero .monster-atlas { width: 298px; height: 298px; margin-top: 28px; }
  .specimen.hero h2 { font-size: 36px; }
  .specimen.hero p { color: #c4f5ef; font-size: 17px; }
  .specimen.warm { background: linear-gradient(155deg, rgba(195,95,75,.69), rgba(92,42,61,.78)); }
  .specimen.forest { background: linear-gradient(155deg, rgba(76,125,105,.72), rgba(38,65,64,.84)); }
  .specimen.violet { background: linear-gradient(155deg, rgba(116,71,154,.72), rgba(55,33,80,.86)); }
</style>
<main>
  <div class="halo halo-one"></div><div class="halo halo-two"></div><div class="starfield"></div>
  <header><p class="eyebrow">A hatchery field guide</p><h1>A clutch full of surprises.</h1><p class="lede">Mix a handful of trait families and see what kind of wonderfully odd offspring hatches next.</p></header>
  <section class="lineup" aria-label="Illustrated specimen lineup"></section>
</main>
<script type="module">
  import { portrait } from "/lineup.js";
  const specimens = [
    { name: "Gooey spark", note: "gooey · spicy · crooked", style: "warm", traits: { A: "green", B: "horned", E: "crooked-limbs", S: "spicy", T: "gooey" } },
    { name: "Frosty quack", note: "quacky · icy · glowing", style: "hero", traits: { A: "purple", C: "winged", I: "frosted", Q: "quacking", X: "yellow-glow" } },
    { name: "Garden guard", note: "fuzzy · leafy · prickly", style: "forest", traits: { A: "green", F: "fuzzy", L: "leafy", N: "wide-eyes", P: "prickly" } },
    { name: "Bumpy buddy", note: "hefty · pungent · waxy", style: "violet", traits: { A: "purple", D: "bumpy", H: "hefty", T: "waxy", Y: "pungent" } },
  ];
  document.querySelector(".lineup").innerHTML = specimens.map(({ name, note, style, traits }) => '<article class="specimen ' + style + '">' + portrait(traits, "monster monster-atlas") + '<h2>' + name + '</h2><p>' + note + '</p></article>').join("");
  await document.fonts.ready;
  window.lineupReady = {
    portraitCount: document.querySelectorAll(".specimen svg").length,
    references: [...document.querySelectorAll(".specimen use")].map((node) => node.getAttribute("href")),
  };
</script>`;
  const server = createServer((request, response) => {
    const path = new URL(request.url ?? "/", "http://localhost").pathname;
    const files = {
      "/": ["text/html; charset=utf-8", page],
      "/lineup.js": ["text/javascript; charset=utf-8", bundle],
      "/monsters.svg": ["image/svg+xml", sprite],
      "/fonts/atkinson_hyperlegible_next.woff2": ["font/woff2", font],
    };
    const file = files[path];
    if (!file) {
      response.writeHead(404);
      response.end("Not found");
      return;
    }
    response.writeHead(200, { "content-type": file[0] });
    response.end(file[1]);
  });
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  const address = server.address();
  assert(address && typeof address !== "string", "could not allocate lineup server port");
  return {
    close: () => new Promise((done) => server.close(done)),
    url: `http://127.0.0.1:${address.port}/`,
  };
}

async function main() {
  const [sprite, font] = await Promise.all([
    readFile(SOURCE_SPRITE, "utf8"),
    readFile(SOURCE_FONT),
  ]);
  const spriteIds = fragmentIds(sprite);
  for (const requiredId of [
    "body-green",
    "body-purple",
    "trait-I",
    "trait-Q",
    "trait-X",
    "finish-gooey",
    "trait-F",
    "trait-P",
    "trait-T-waxy",
  ]) {
    assert(spriteIds.has(requiredId), `production sprite is missing #${requiredId}`);
  }
  const bundle = (
    await build({
      absWorkingDir: ROOT,
      bundle: true,
      format: "esm",
      platform: "browser",
      write: false,
      stdin: { contents: 'export { portrait } from "./src/monster_art.ts";', resolveDir: ROOT },
    })
  ).outputFiles[0].text;
  const server = await servedPage(bundle, sprite, font);
  let browser;
  let captureDirectory;
  try {
    captureDirectory = await mkdtemp(join(tmpdir(), "monster-hatchery-lineup-"));
    const png = join(captureDirectory, "lineup.png");
    const webp = join(captureDirectory, "lineup.webp");
    browser = await chromium.launch();
    const page = await browser.newPage({
      viewport: { width: 1600, height: 1000 },
      deviceScaleFactor: 1,
    });
    let pageError = "";
    page.on("pageerror", (error) => {
      pageError = error.stack || error.message || String(error);
    });
    await page.goto(server.url, { waitUntil: "networkidle" });
    const evidence = await page.evaluate(() => window.lineupReady);
    if (pageError) throw new Error(pageError);
    assert(evidence, "lineup page did not finish rendering");
    assert.equal(evidence.portraitCount, 4, "lineup must render four production portraits");
    for (const href of evidence.references) {
      const fragment = /^monsters\.svg#(.+)$/.exec(href ?? "")?.[1];
      assert(
        fragment && spriteIds.has(fragment),
        `portrait referenced missing sprite fragment: ${href}`,
      );
    }
    await page.screenshot({ path: png });
    await run("cwebp", ["-q", "90", png, "-o", webp]);
    await copyFile(webp, OUTPUT);
    process.stdout.write(`Wrote ${OUTPUT} (1600x1000 production-art lineup).\n`);
  } finally {
    await browser?.close();
    await server.close();
    if (captureDirectory) await rm(captureDirectory, { recursive: true, force: true });
  }
}

main().catch((error) => {
  process.stderr.write(`${error?.stack ?? error}\n`);
  process.exitCode = 1;
});
