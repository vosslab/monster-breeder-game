import assert from "node:assert/strict";
import test from "node:test";

import { genome, CORE_LOCI, LOCI, sampleGenotype } from "../src/genetics.ts";

test("four independent heterozygous loci produce the 1:2:1 product distribution", () => {
  const parent = genome({ A: "Aa", B: "Bb", C: "Cc", D: "Dd" });
  const counts = new Map();
  for (let A = 0; A < 4; A += 1) {
    for (let B = 0; B < 4; B += 1) {
      for (let C = 0; C < 4; C += 1) {
        for (let D = 0; D < 4; D++) {
          const values = [(A + 0.5) / 4, (B + 0.5) / 4, (C + 0.5) / 4, (D + 0.5) / 4];
          const offspring = sampleGenotype(parent, parent, () => values.shift() ?? 0.99);
          assert.equal(Object.keys(offspring).length, 26);
          assert.ok(
            LOCI.slice(4).every((locus) => offspring[locus] === locus.toLowerCase().repeat(2)),
          );
          const label = CORE_LOCI.map((locus) => offspring[locus]).join(" ");
          counts.set(label, (counts.get(label) ?? 0) + 1);
        }
      }
    }
  }

  assert.equal(counts.size, 81);
  assert.equal(counts.get("AA BB CC DD"), 1);
  assert.equal(counts.get("Aa Bb Cc Dd"), 16);
  assert.equal(counts.get("aa bb cc dd"), 1);
  assert.equal(
    [...counts.values()].reduce((sum, count) => sum + count, 0),
    256,
  );
});
