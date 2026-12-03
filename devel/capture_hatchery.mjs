/**
 * Capture the README's deterministic 16:10 mid-turn hatchery view.
 *
 * Usage:
 *   node devel/capture_hatchery.mjs [url] [webp-output]
 *   node devel/capture_hatchery.mjs --demo [url] [webp-output]
 *
 * Without a URL, this serves dist/ on a temporary localhost port.
 * Static captures require cwebp. The demo also requires ImageMagick and img2webp.
 * To save the scored view:
 *   magick demo.webp -coalesce -delete 0-2 -quality 90 scored_full_house.webp
 */
import { createServer } from "node:http";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { existsSync } from "node:fs";
import { execFile, execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { extname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { chromium } from "playwright";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const dist = resolve(root, "dist");
const argumentsAfterNode = process.argv.slice(2);
const demo = argumentsAfterNode[0] === "--demo";
const [suppliedUrl, suppliedOutput] = demo ? argumentsAfterNode.slice(1) : argumentsAfterNode;
const output = resolve(
  suppliedOutput ??
    (demo
      ? "/tmp/monster_yahtzee_hold_and_hatch_demo.webp"
      : "/tmp/monster_yahtzee_held_roll.webp"),
);
if (extname(output) !== ".webp") throw new Error("Capture output must use a .webp filename.");
const run = promisify(execFile);
const mime = {
  ".css": "text/css",
  ".html": "text/html",
  ".js": "text/javascript",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
};

let server;
let url = suppliedUrl;
if (!url) {
  server = createServer(async (request, response) => {
    try {
      const pathname = request.url === "/" ? "/index.html" : request.url;
      const file = resolve(dist, `.${pathname}`);
      if (!file.startsWith(`${dist}${sep}`) || !existsSync(file)) {
        response.writeHead(404).end();
        return;
      }
      response.writeHead(200, {
        "content-type": mime[extname(file)] ?? "application/octet-stream",
      });
      response.end(await readFile(file));
    } catch {
      response.writeHead(500).end();
    }
  });
  await new Promise((ready) => server.listen(0, "127.0.0.1", ready));
  url = `http://127.0.0.1:${server.address().port}/`;
}

async function setRandomDraws(page, draws) {
  await page.evaluate((nextDraws) => {
    let index = 0;
    Math.random = () => nextDraws[index++] ?? 0;
  }, draws);
}

async function captureStatic(page) {
  await page.locator('[data-pair="mixed"]').check();
  await page.getByText("Compare inheritance", { exact: true }).click();
  await setRandomDraws(page, [0, 0.99, 0, 0.99, 0, 0.99, 0.99, 0, 0.99, 0]);
  await page.locator("[data-roll]").click();
  for (const index of [0, 1, 2]) await page.locator(`[data-hold="${index}"]`).click();
  if ((await page.locator("[data-hold]").count()) !== 5)
    throw new Error("Expected five offspring.");
  if ((await page.getByRole("button", { name: "Release" }).count()) !== 3)
    throw new Error("Expected three held offspring.");
  if (!(await page.locator("[data-score-shortcut]").isVisible()))
    throw new Error("Expected an available score action.");
  await page.evaluate(() => scrollTo(0, 0));
  const screenshot = await page.screenshot({ type: "png" });
  execFileSync("cwebp", ["-quiet", "-q", "90", "-o", output, "--", "-"], { input: screenshot });
}

async function captureDemo(page) {
  const frameDirectory = await mkdtemp(join(tmpdir(), "monster-yahtzee-demo-"));
  const frame = (number) => join(frameDirectory, `frame-${number}.png`);
  const sourceFrame = (number) => join(frameDirectory, `source-${number}.png`);
  const captureFrame = async (number) => {
    await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
    await page.screenshot({
      path: sourceFrame(number),
      clip: { x: 0, y: 0, width: 1600, height: 720 },
    });
    await run("magick", [sourceFrame(number), "-resize", "1200x", frame(number)]);
  };
  try {
    await page.locator('[data-pair="mixed"]').check();
    await setRandomDraws(page, [0, 0.99, 0, 0.99, 0, 0, 0.99, 0, 0.99, 0]);
    await page.locator("[data-roll]").click();
    await page
      .locator("[data-intro-progress]")
      .filter({ hasText: "2/3 opening matches" })
      .waitFor();
    await captureFrame(1);

    for (const index of [0, 1]) await page.locator(`[data-hold="${index}"]`).click();
    if ((await page.getByRole("button", { name: "Release" }).count()) !== 2)
      throw new Error("Expected the two matching offspring to be held.");
    await captureFrame(2);

    await setRandomDraws(page, [0, 0.99, 0.99, 0, 0.99, 0]);
    await page.locator("[data-roll]").click();
    await page
      .locator("[data-intro-progress]")
      .filter({ hasText: "3/3 opening matches" })
      .waitFor();
    if (!(await page.locator("[data-score-shortcut]").isVisible()))
      throw new Error("Expected a score to become ready after rerolling.");
    await captureFrame(3);
    await page.locator('[data-score="full-house"]').click();
    await page.getByText("Scored 65 points", { exact: true }).waitFor();
    await captureFrame(4);

    await run("img2webp", [
      "-loop",
      "1",
      "-lossy",
      "-q",
      "90",
      "-d",
      "750",
      frame(1),
      "-d",
      "750",
      frame(2),
      "-d",
      "1000",
      frame(3),
      "-d",
      "1000",
      frame(4),
      "-o",
      output,
    ]);
  } finally {
    await rm(frameDirectory, { force: true, recursive: true });
  }
}

let browser;
try {
  browser = await chromium.launch();
  const page = await browser.newPage({
    colorScheme: "dark",
    reducedMotion: "reduce",
    viewport: { width: 1600, height: 1000 },
  });
  await page.addInitScript(() => {
    const draws = [0, 0, 0, 0.99, 0, 0.99, 0, 0.99, 0.99, 0, 0.99, 0];
    let index = 0;
    Math.random = () => draws[index++] ?? 0;
  });
  await page.goto(url, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  if (demo) await captureDemo(page);
  else await captureStatic(page);
  process.stdout.write(`Captured ${output} from ${url}\n`);
} finally {
  if (browser) await browser.close();
  if (server) await new Promise((closed) => server.close(closed));
}
