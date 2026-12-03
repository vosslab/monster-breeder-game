import assert from "node:assert/strict";
import test from "node:test";

import { genotypeLabel, sampleGenotype } from "../src/genetics.ts";

test("three independent heterozygous loci produce the 1:2:1 product distribution", () => {
  const parent = { A: "Aa", B: "Bb", C: "Cc" };
  const counts = new Map();
  for (let A = 0; A < 4; A += 1) {
    for (let B = 0; B < 4; B += 1) {
      for (let C = 0; C < 4; C += 1) {
        const values = [(A + 0.5) / 4, (B + 0.5) / 4, (C + 0.5) / 4];
        const offspring = sampleGenotype(parent, parent, () => values.shift());
        const label = genotypeLabel(offspring);
        counts.set(label, (counts.get(label) ?? 0) + 1);
      }
    }
  }

  assert.equal(counts.size, 27);
  assert.equal(counts.get("AA BB CC"), 1);
  assert.equal(counts.get("Aa Bb Cc"), 8);
  assert.equal(counts.get("aa bb cc"), 1);
  assert.equal(
    [...counts.values()].reduce((sum, count) => sum + count, 0),
    64,
  );
});
