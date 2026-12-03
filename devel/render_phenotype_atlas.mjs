/**
 * Render a deterministic visual audit of the production phenotype catalog.
 *
 * Run from the repository root:
 *   node devel/render_phenotype_atlas.mjs
 *
 * The page imports the production portrait renderer and serves its SVG sprite
 * at the same origin. Requires Playwright Chromium and cwebp.
 */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright";

const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));
const SOURCE_SPRITE = resolve(ROOT, "src/monsters.svg");
const SOURCE_FONT = resolve(ROOT, "src/fonts/atkinson_hyperlegible_next.woff2");
const DIST_SPRITE = resolve(ROOT, "dist/monsters.svg");
const OUTPUT = resolve(ROOT, "docs/screenshots/monster-contact-sheet.webp");

function fragmentIds(svg) {
  return [...svg.matchAll(/\sid=["']([^"']+)["']/g)].map((match) => match[1]);
}

function localReferences(svg) {
  return [...svg.matchAll(/\s(?:href|xlink:href)=["']#([^"']+)["']/g)].map((match) => match[1]);
}

function validateSprite(svg, name) {
  assert.match(svg, /<svg\b/, `${name} must have an SVG root`);
  const ids = fragmentIds(svg);
  assert.equal(new Set(ids).size, ids.length, `${name} contains duplicate SVG IDs`);
  for (const reference of localReferences(svg)) {
    assert(ids.includes(reference), `${name} references missing #${reference}`);
  }
  return new Set(ids);
}

async function servedPage(bundle) {
  const [sourceSprite, sourceFont] = await Promise.all([
    readFile(SOURCE_SPRITE, "utf8"),
    readFile(SOURCE_FONT),
  ]);
  const page = `<!doctype html>
<meta charset="utf-8">
<title>Monster Yahtzee — phenotype atlas</title>
<style>
  @font-face { font-family: "Atkinson Hyperlegible Next"; src: url("/fonts/atkinson_hyperlegible_next.woff2") format("woff2"); font-display: swap; }
  * { box-sizing: border-box; }
  body { margin: 0; padding: 32px; color: #241d35; background: #fff9eb; font: 14px/1.35 "Atkinson Hyperlegible Next", system-ui, sans-serif; }
  h1, h2, p { margin: 0; }
  h1 { font-size: 30px; } h2 { margin-top: 34px; font-size: 19px; }
  .lede { margin-top: 4px; color: #60546e; }
  .outcomes, .clutches { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; margin-top: 14px; }
  .specimen, .clutch { min-height: 174px; padding: 10px; border: 2px solid #ddcfe6; border-radius: 14px; background: #fff; }
  .specimen h3, .clutch h3 { margin: 0; font-size: 15px; }
  .specimen p, .clutch p { margin: 2px 0 6px; color: #60546e; font-size: 12px; }
  .monster-atlas { display: block; width: 116px; height: 116px; margin: auto; }
  .portrait-row { display: flex; justify-content: space-between; gap: 3px; align-items: end; }
  .portrait-row .monster-atlas { width: 62px; height: 62px; }
  .portrait-row span { display: block; text-align: center; font-size: 10px; color: #60546e; }
  .key { display: inline-block; padding: 1px 5px; border-radius: 99px; color: #56316d; background: #f1e6f5; font-weight: 700; }
</style>
<main id="atlas"></main>
<script type="module">
  import { LOCI, OUTCOME_LABELS, TRAIT_CATALOG, phenotypeFor, portrait, sampleRoundGenotype } from "/atlas.js";
  const atlas = document.querySelector("#atlas");
  const baseline = Object.fromEntries(LOCI.map((locus) => [locus, TRAIT_CATALOG[locus].outcomes[0]]));
  const labelFor = (outcome) => OUTCOME_LABELS[outcome] ?? outcome;
  const picture = (phenotype) => portrait(phenotype, "monster monster-atlas");
  const specimen = (locus, outcome) => {
    const phenotype = { ...baseline, [locus]: outcome };
    return '<article class="specimen"><h3><span class="key">' + locus + '</span> ' + TRAIT_CATALOG[locus].label + '</h3><p>' + labelFor(outcome) + '</p>' + picture(phenotype) + '</article>';
  };
  const genotype = (overrides = {}) => Object.fromEntries(LOCI.map((locus) => {
    const pair = overrides[locus] ?? (TRAIT_CATALOG[locus].alleles[0] + TRAIT_CATALOG[locus].alleles[0]);
    return [locus, [...pair]];
  }));
  const clutch = (left, right, loci, draws) => draws.map((draw) => phenotypeFor(sampleRoundGenotype(left, right, loci, () => draw)));
  const families = [
    { name: "Two-family clutch", note: "A realistic first-round roster demonstrates horns and wings.", loci: ["B", "C"], parents: [genotype({ B: "Bb", C: "Cc" }), genotype({ B: "Bb", C: "Cc" })] },
    { name: "Compatible surprise", note: "A three-family roster lets Icy, Quacky, and finish outcomes combine.", loci: ["I", "Q", "T"], parents: [genotype({ I: "Ii", Q: "Qq", T: "Tw" }), genotype({ I: "Ii", Q: "Qq", T: "wg" })] },
    { name: "Five-family clutch", note: "A realistic late roster keeps five visible family outcomes legible together.", loci: ["A", "D", "E", "H", "P"], parents: [genotype({ A: "Aa", D: "Dd", E: "Ee", H: "Hh", P: "Pp" }), genotype({ A: "Aa", D: "Dd", E: "Ee", H: "Hh", P: "Pp" })] },
  ];
  atlas.innerHTML = '<h1>Monster Yahtzee · Phenotype atlas</h1><p class="lede">Every inherited outcome rendered by the production portrait and sprite. Individual and pairwise plates are art coverage. The clutch examples use playable round rosters.</p><h2>Every trait outcome</h2><section class="outcomes">' + LOCI.flatMap((locus) => TRAIT_CATALOG[locus].outcomes.map((outcome) => specimen(locus, outcome))).join("") + '</section><h2>Playable roster examples</h2><section class="clutches">' + families.map((family) => { const offspring = clutch(family.parents[0], family.parents[1], family.loci, [.1, .4, .8]); return '<article class="clutch"><h3>' + family.name + '</h3><p>' + family.note + '</p><div class="portrait-row">' + family.parents.map((parent, index) => '<span>' + picture(phenotypeFor(Object.fromEntries(family.loci.map((locus) => [locus, parent[locus]])))) + 'parent ' + (index + 1) + '</span>').join("") + offspring.map((child, index) => '<span>' + picture(child) + 'offspring ' + (index + 1) + '</span>').join("") + '</div></article>'; }).join("") + '</section>';
  const pairwiseMarkup = [];
  for (const [index, left] of LOCI.entries()) {
    for (const right of LOCI.slice(index + 1)) {
      for (const leftOutcome of TRAIT_CATALOG[left].outcomes) {
        for (const rightOutcome of TRAIT_CATALOG[right].outcomes) {
          pairwiseMarkup.push(picture({ ...baseline, [left]: leftOutcome, [right]: rightOutcome }));
        }
      }
    }
  }
  const geometryDocument = new DOMParser().parseFromString(await fetch("/monsters.svg").then((response) => response.text()), "image/svg+xml");
  const geometryStage = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  geometryStage.setAttribute("width", "1"); geometryStage.setAttribute("height", "1");
  geometryStage.style.cssText = "position:absolute;left:-10000px;top:-10000px;overflow:visible";
  geometryStage.append(document.importNode(geometryDocument.querySelector("defs"), true));
  const displayedPortraits = [...document.querySelectorAll(".specimen svg, .clutch svg")];
  geometryStage.append(...displayedPortraits.map((portraitNode) => portraitNode.cloneNode(true)));
  geometryStage.insertAdjacentHTML("beforeend", pairwiseMarkup.join(""));
  const geometryPortraits = [...geometryStage.children].slice(1);
  const ids = [];
  for (const portraitNode of geometryPortraits) {
    for (const use of portraitNode.querySelectorAll("use")) {
      const href = use.getAttribute("href");
      ids.push(href);
      use.setAttribute("href", href.replace("monsters.svg", ""));
    }
  }
  document.body.append(geometryStage);
  const invisible = geometryPortraits.filter((portraitNode) => {
    const box = portraitNode.getBBox();
    return !(box.width > 0 && box.height > 0);
  }).length;
  geometryStage.remove();
  window.atlasReady = {
    ids,
    invisible,
    pairwiseCount: geometryPortraits.length - displayedPortraits.length,
    expectedPairwiseCount: pairwiseMarkup.length,
    specimenCount: document.querySelectorAll(".specimen").length,
    expectedSpecimens: LOCI.reduce((count, locus) => count + TRAIT_CATALOG[locus].outcomes.length, 0),
  };
</script>`;

  const server = createServer((request, response) => {
    const path = new URL(request.url ?? "/", "http://localhost").pathname;
    const files = {
      "/": ["text/html; charset=utf-8", page],
      "/atlas.js": ["text/javascript; charset=utf-8", bundle],
      "/monsters.svg": ["image/svg+xml", sourceSprite],
      "/fonts/atkinson_hyperlegible_next.woff2": ["font/woff2", sourceFont],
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
  await new Promise((resolveServer) => server.listen(0, "127.0.0.1", resolveServer));
  const address = server.address();
  assert(address && typeof address !== "string", "could not allocate an atlas server port");
  return {
    close: () => new Promise((done) => server.close(done)),
    url: `http://127.0.0.1:${address.port}/`,
  };
}

async function main() {
  const source = await readFile(SOURCE_SPRITE, "utf8");
  const sourceIds = validateSprite(source, "src/monsters.svg");
  try {
    const dist = await readFile(DIST_SPRITE, "utf8");
    assert.equal(
      dist,
      source,
      "dist/monsters.svg differs from src/monsters.svg; rebuild before publishing evidence",
    );
  } catch (error) {
    if (error && error.code !== "ENOENT") throw error;
  }
  const bundle = (
    await build({
      absWorkingDir: ROOT,
      bundle: true,
      format: "esm",
      platform: "browser",
      sourcemap: false,
      stdin: {
        contents:
          'export * from "./src/genetics.ts"; export { portrait } from "./src/monster_art.ts";',
        resolveDir: ROOT,
      },
      write: false,
    })
  ).outputFiles[0].text;
  const server = await servedPage(bundle);
  let browser;
  try {
    browser = await chromium.launch();
    const page = await browser.newPage({
      viewport: { width: 1500, height: 1000 },
      deviceScaleFactor: 1,
    });
    let pageError = "";
    page.on("pageerror", (error) => {
      pageError = error.stack || error.message || String(error);
    });
    await page.goto(server.url, { waitUntil: "networkidle" });
    const evidence = await page.evaluate(() => window.atlasReady);
    if (pageError) throw new Error(pageError);
    assert(evidence, "atlas page did not finish rendering");
    const xml = await page.evaluate(async () => {
      const source = await fetch("/monsters.svg").then((response) => response.text());
      const document = new DOMParser().parseFromString(source, "image/svg+xml");
      return {
        parserError: document.querySelector("parsererror")?.textContent ?? "",
        root: document.documentElement.localName,
      };
    });
    assert.equal(xml.parserError, "", "monsters.svg is not well-formed XML");
    assert.equal(xml.root, "svg", "monsters.svg has no SVG document root");
    assert.equal(
      evidence.specimenCount,
      evidence.expectedSpecimens,
      "atlas omitted a catalog outcome",
    );
    assert.equal(
      evidence.pairwiseCount,
      evidence.expectedPairwiseCount,
      "atlas geometry check omitted a pairwise portrait",
    );
    assert.equal(evidence.invisible, 0, "an atlas portrait has an empty rendered SVG bounding box");
    for (const href of evidence.ids) {
      const match = /^monsters\.svg#(.+)$/.exec(href ?? "");
      assert(match, `portrait emitted an invalid sprite reference: ${href}`);
      assert(sourceIds.has(match[1]), `portrait referenced missing sprite fragment #${match[1]}`);
    }
    const screenshot = await page.screenshot({ type: "png", fullPage: true });
    execFileSync("cwebp", ["-quiet", "-q", "90", "-o", OUTPUT, "--", "-"], {
      input: screenshot,
    });
    process.stdout.write(
      `Wrote ${OUTPUT} (${evidence.specimenCount} labeled outcome specimens, ${evidence.pairwiseCount} pairwise portraits checked).\n`,
    );
  } finally {
    await browser?.close();
    await server.close();
  }
}

main().catch((error) => {
  process.stderr.write(`${error?.stack ?? error}\n`);
  process.exitCode = 1;
});
