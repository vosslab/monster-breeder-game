import assert from "node:assert/strict";
import test from "node:test";

import {
  LOCI,
  createPunnettBoard,
  isGenotype,
  isRoundGenotype,
  phenotypeFor,
  randomIndex,
  sampleGenotype,
  sampleRoundGenotype,
} from "../src/genetics.ts";

function parent() {
  return {
    A: ["A", "a"],
    B: ["B", "b"],
    C: ["C", "c"],
    D: ["D", "d"],
    E: ["E", "e"],
    F: ["F", "f"],
    T: ["T", "w"],
    H: ["H", "h"],
    I: ["I", "i"],
    L: ["L", "l"],
    N: ["N", "n"],
    P: ["P", "p"],
    Q: ["Q", "q"],
    S: ["S", "s"],
    X: ["X", "x"],
    Y: ["Y", "y"],
  };
}

test("the atlas still receives a complete canonical genome", () => {
  const offspring = sampleGenotype(parent(), parent(), () => 0.99);
  assert.deepEqual(Object.keys(offspring), LOCI);
  assert.equal(isGenotype(offspring), true);
  assert.equal(phenotypeFor(offspring).T, "waxy");
});

test("a hatch samples exactly the selected equal families", () => {
  const loci = ["I", "Q", "T"];
  const offspring = sampleRoundGenotype(parent(), parent(), loci, () => 0.99);
  assert.deepEqual(Object.keys(offspring), loci);
  assert.equal(isRoundGenotype(offspring, loci), true);
  assert.deepEqual(phenotypeFor(offspring), { I: "frosted", Q: "quacking", T: "waxy" });
  assert.equal(isRoundGenotype(offspring, ["I", "Q"]), false);
  assert.equal(isRoundGenotype({ ...offspring, A: ["A", "A"] }, loci), false);
});

test("finish remains a single exclusive family", () => {
  const specimen = sampleRoundGenotype(parent(), parent(), ["T"], () => 0.99);
  assert.deepEqual(phenotypeFor(specimen), { T: "waxy" });
  assert.equal(phenotypeFor({ T: ["g", "g"] }).T, "gooey");
});

test("ordinary parents retain Punnett-square inheritance", () => {
  const board = createPunnettBoard("A", parent(), parent());
  assert.deepEqual(
    board.cells.map((cell) => [cell.genotype, cell.outcome]),
    [
      [["A", "A"], "purple"],
      [["A", "a"], "purple"],
      [["A", "a"], "purple"],
      [["a", "a"], "green"],
    ],
  );
});

test("random index rejects values outside its unit interval", () => {
  assert.equal(
    randomIndex(4, () => 0),
    0,
  );
  assert.equal(
    randomIndex(4, () => 0.9999),
    3,
  );
  assert.throws(() => randomIndex(0, () => 0));
  assert.throws(() => randomIndex(4, () => Number.NaN));
  assert.throws(() => randomIndex(4, () => -0.01));
  assert.throws(() => randomIndex(4, () => 1));
});
