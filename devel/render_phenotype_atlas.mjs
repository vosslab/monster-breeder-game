/**
 * Render the phenotype atlas and pairwise matrix from production artwork.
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
const CAPTURES = [
  { path: "/", width: 1740, file: "monster-contact-sheet.webp" },
  { path: "/matrix", width: 1740, file: "phenotype-matrix.webp" },
];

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
  body { margin: 0; padding: 24px; color: #241d35; background: #fff9eb; font: 15px/1.25 "Atkinson Hyperlegible Next", system-ui, sans-serif; }
  h1, p { margin: 0; }
  h1 { font-size: 32px; }
  p { margin-top: 4px; color: #60546e; }
  table { inline-size: 100%; margin-top: 14px; border-collapse: collapse; table-layout: fixed; }
  th, td { border: 1px solid #c9bfcd; }
  th[scope="row"] { padding-inline: 9px; text-align: start; }
  thead th { padding-block: 4px; background: #eee6ef; }
  thead th:first-child { inline-size: 148px; }
  th[data-color="purple"] { background: #e8d6f2; }
  th[data-color="green"] { background: #cfe6c6; }
  tbody th { background: #fffaf4; }
  tbody td { padding: 3px; background: #faf5fc; }
  tbody td[data-color="green"] { background: #f3f9ee; }
  .monster-atlas { display: block; inline-size: 100%; aspect-ratio: 1; }
  .matrix thead th { height: 64px; padding: 5px 2px; line-height: 1.15; }
  .matrix tbody th { white-space: nowrap; }
  .matrix .trait-icon { vertical-align: middle; margin-inline-end: 6px; }
  .matrix thead .trait-icon { display: block; margin: 0 auto 3px; }
  .matrix thead .monster-atlas { width: 34px; margin: 0 auto 2px; }
  .matrix td { background: #fffdf8; }
  .matrix .band td { background: #f6f2f8; }
  .matrix th.baseline, .matrix td.baseline { background: #e9d8f3; }
  .matrix td.diagonal { background: #eee9ee; }
  .matrix td.incompatible { background: #eee9ee; text-align: center; color: #6a596f; font-size: 22px; }
  .matrix [data-family-start] { border-inline-start: 2px solid #aaa0b3; }
  .matrix tr[data-family-start] > * { border-block-start: 2px solid #aaa0b3; }
</style>
<main id="atlas"></main>
<script type="module">
  import { LOCI, OUTCOME_LABELS, TRAIT_CATALOG, portrait, traitIcon } from "/atlas.js";
  const atlas = document.querySelector("#atlas");
  const baseline = Object.fromEntries(LOCI.map((locus) => [locus, TRAIT_CATALOG[locus].outcomes[0]]));
  const baselineLabel = "Dominant baseline";
  const labelFor = (outcome) => OUTCOME_LABELS[outcome] ?? outcome;
  const picture = (phenotype) => portrait(phenotype, "monster monster-atlas");
  function renderAtlas() {
    const columnLoci = ["A", "B", "C", "D"];
    const columns = columnLoci.reduce((combinations, locus) => combinations.flatMap(traits =>
      TRAIT_CATALOG[locus].outcomes.map(outcome => ({ ...traits, [locus]: outcome }))
    ), [{}]);
    const rows = [
      ["Core traits only", {}],
      ...LOCI.filter(locus => !columnLoci.includes(locus)).flatMap(locus =>
        TRAIT_CATALOG[locus].outcomes.slice(1).map(outcome => [labelFor(outcome), { [locus]: outcome }])
      ),
      ["Prickly + Fuzzy", { P: "prickly", F: "fuzzy" }],
      ["Yellow glow + Icy", { X: "yellow-glow", I: "frosted" }],
    ];
    const headers = columnLoci.map((locus, index) => {
      const span = columnLoci.slice(index + 1).reduce((size, family) => size * TRAIT_CATALOG[family].outcomes.length, 1);
      const cells = columns.filter((_, column) => column % span === 0).map(traits => {
        const color = locus === "A" ? ' data-color="' + traits.A + '"' : "";
        return '<th scope="col" colspan="' + span + '"' + color + '>' + labelFor(traits[locus]) + '</th>';
      }).join("");
      return '<tr><th scope="row">' + TRAIT_CATALOG[locus].label + '</th>' + cells + '</tr>';
    }).join("");
    const specimens = rows.map(([label, extra]) => {
      const cells = columns.map(traits =>
        '<td data-color="' + traits.A + '">' + picture({ ...baseline, ...traits, ...extra }) + '</td>'
      ).join("");
      return '<tr><th scope="row">' + label + '</th>' + cells + '</tr>';
    }).join("");
    return '<h1>Monster Yahtzee · Phenotype atlas</h1><p>Follow a trait across the row to compare all 16 combinations of body color, horns, wings, and skin texture.</p><table aria-label="Phenotype comparison matrix"><thead>' + headers + '</thead><tbody>' + specimens + '</tbody></table>';
  }

  function renderMatrix() {
    const outcomes = LOCI.flatMap((locus, familyIndex) =>
      TRAIT_CATALOG[locus].outcomes.slice(1).map((outcome, index) => ({
        locus,
        outcome,
        traits: { [locus]: outcome },
        label: labelFor(outcome),
        boundary: index === 0 ? ' data-family-start' : '',
        band: familyIndex % 2 === 0 ? ' class="band"' : '',
      }))
    );
    const label = (trait) => traitIcon(trait) + '<span>' + trait.label + '</span>';
    const columnHeaders = outcomes.map(trait =>
      '<th scope="col"' + trait.boundary + '>' + label(trait) + '</th>'
    ).join("");
    const rows = outcomes.map(row => {
      const cells = outcomes.map(column => {
        const pair = row.label + ' + ' + column.label;
        const attrs = column.boundary + ' title="' + pair + '"';
        if (row === column) {
          return '<td class="diagonal"' + attrs + ' aria-label="See the baseline column"></td>';
        }
        if (row.locus === column.locus) {
          return '<td class="incompatible"' + attrs + ' aria-label="Incompatible outcomes">—</td>';
        }
        return '<td' + attrs + '>' + picture({ ...baseline, ...row.traits, ...column.traits }) + '</td>';
      }).join("");
      const reference = '<td class="baseline">' + picture({ ...baseline, ...row.traits }) + '</td>';
      return '<tr' + row.boundary + row.band + '><th scope="row">' + label(row) + '</th>' + reference + cells + '</tr>';
    }).join("");
    const referenceHeader = '<th scope="col" class="baseline">' + picture(baseline) + '<span>' + baselineLabel + '</span></th>';
    return '<h1>Monster Yahtzee · Phenotype matrix</h1><p>Use the baseline column to see each row trait alone. Cross two different traits to see them together. Dashes mark incompatible pairs.</p><table class="matrix" aria-label="Pairwise phenotype matrix"><thead><tr><th>Row × Column</th>' + referenceHeader + columnHeaders + '</tr></thead><tbody>' + rows + '</tbody></table>';
  }

  const matrix = location.pathname === "/matrix";
  atlas.innerHTML = matrix ? renderMatrix() : renderAtlas();
  const geometryDocument = new DOMParser().parseFromString(await fetch("/monsters.svg").then((response) => response.text()), "image/svg+xml");
  if (geometryDocument.querySelector("parsererror") || geometryDocument.documentElement.localName !== "svg") {
    throw new Error("monsters.svg is not a well-formed SVG document");
  }
  const geometryStage = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  geometryStage.setAttribute("width", "1"); geometryStage.setAttribute("height", "1");
  geometryStage.style.cssText = "position:absolute;left:-10000px;top:-10000px;overflow:visible";
  geometryStage.append(document.importNode(geometryDocument.querySelector("defs"), true));
  const displayedPortraits = [...document.querySelectorAll("tbody td svg")];
  geometryStage.append(...[...document.querySelectorAll(".monster-atlas")].map((portraitNode) => portraitNode.cloneNode(true)));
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
  const invisible = [...geometryStage.querySelectorAll(".monster-atlas use")].filter((spriteUse) => {
    const box = spriteUse.getBBox();
    return !(box.width > 0 && box.height > 0);
  }).length;
  geometryStage.remove();
  const rows = [...document.querySelectorAll("tbody tr")];
  window.atlasReady = {
    ids,
    invisible,
    matrixRows: rows.length,
    rowWidths: rows.map(row => row.querySelectorAll("td").length),
    specimenCount: displayedPortraits.length,
    ...(matrix ? {
      rowLabels: rows.map(row => row.querySelector("th span").textContent),
      columnLabels: [...document.querySelectorAll("thead th[scope=col] span")].map(label => label.textContent),
      expectedLabels: LOCI.flatMap(locus => TRAIT_CATALOG[locus].outcomes.slice(1).map(labelFor)),
      referenceCount: document.querySelectorAll("td.baseline svg").length,
      diagonalCount: document.querySelectorAll("td.diagonal").length,
      baseCount: document.querySelectorAll("thead .monster-atlas").length,
      expectedIncompatible: LOCI.reduce((count, locus) => {
        const size = TRAIT_CATALOG[locus].outcomes.length - 1;
        return count + size * (size - 1);
      }, 0),
      incompatible: document.querySelectorAll("td.incompatible").length,
    } : {}),
  };
</script>`;

  const server = createServer((request, response) => {
    const path = new URL(request.url ?? "/", "http://localhost").pathname;
    const files = {
      "/": ["text/html; charset=utf-8", page],
      "/matrix": ["text/html; charset=utf-8", page],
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
          'export * from "./src/genetics.ts"; export { portrait, traitIcon } from "./src/monster_art.ts";',
        resolveDir: ROOT,
      },
      write: false,
    })
  ).outputFiles[0].text;
  const server = await servedPage(bundle);
  let browser;
  try {
    browser = await chromium.launch();
    const page = await browser.newPage({ deviceScaleFactor: 1 });
    let pageError = "";
    page.on("pageerror", (error) => {
      pageError = error.stack || error.message || String(error);
    });
    for (const capture of CAPTURES) {
      const matrix = capture.path === "/matrix";
      pageError = "";
      await page.setViewportSize({ width: capture.width, height: 1000 });
      await page.goto(new URL(capture.path, server.url).href, { waitUntil: "networkidle" });
      const evidence = await page.evaluate(() => window.atlasReady);
      if (pageError) throw new Error(pageError);
      assert(evidence, `${capture.file} did not finish rendering`);
      const columnCount = evidence.matrixRows + (matrix ? 1 : 0);
      assert(
        evidence.rowWidths.every((width) => width === columnCount),
        "unexpected grid width",
      );
      assert.equal(
        evidence.invisible,
        0,
        "a portrait layer has an empty rendered SVG bounding box",
      );
      for (const href of evidence.ids) {
        const match = /^monsters\.svg#(.+)$/.exec(href ?? "");
        assert(match, `portrait emitted an invalid sprite reference: ${href}`);
        assert(sourceIds.has(match[1]), `portrait referenced missing sprite fragment #${match[1]}`);
      }
      if (matrix) {
        assert.deepEqual(evidence.rowLabels, evidence.expectedLabels);
        assert.deepEqual(evidence.columnLabels, ["Dominant baseline", ...evidence.expectedLabels]);
        assert.equal(evidence.baseCount, 1);
        assert.equal(evidence.referenceCount, evidence.matrixRows);
        assert.equal(evidence.diagonalCount, evidence.matrixRows);
        assert.equal(evidence.incompatible, evidence.expectedIncompatible);
        for (const pair of ["Pungent + Fuzzy", "Fuzzy + Pungent"]) {
          const refs = await page
            .locator(`td[title="${pair}"] svg use`)
            .evaluateAll((uses) => uses.map((spriteUse) => spriteUse.getAttribute("href")));
          assert(
            refs.includes("monsters.svg#trait-F") && refs.includes("monsters.svg#trait-Y"),
            pair,
          );
        }
      }
      assert.equal(
        evidence.specimenCount + (evidence.incompatible ?? 0) + (evidence.diagonalCount ?? 0),
        evidence.matrixRows * columnCount,
      );
      const output = resolve(ROOT, "docs/screenshots", capture.file);
      const screenshot = await page.screenshot({ type: "png", fullPage: true });
      execFileSync("cwebp", ["-quiet", "-q", "90", "-o", output, "--", "-"], { input: screenshot });
      process.stdout.write(
        `Wrote ${output} (${evidence.matrixRows} × ${columnCount}, ${evidence.specimenCount} cell portraits checked).\n`,
      );
    }
  } finally {
    await browser?.close();
    await server.close();
  }
}

main().catch((error) => {
  process.stderr.write(`${error?.stack ?? error}\n`);
  process.exitCode = 1;
});
