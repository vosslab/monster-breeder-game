import assert from "node:assert/strict";
import test from "node:test";
const values = new Map();
globalThis.localStorage = {
  getItem: (key) => values.get(key) ?? null,
  removeItem: (key) => values.delete(key),
  setItem: (key, value) => values.set(key, value),
};
const { createNewGame } = await import("../src/game.ts");
const { SAVE_KEY, clearGame, loadGame, saveGame } = await import("../src/save.ts");
test("a valid versioned scorecard is restored", () => {
  clearGame();
  const state = createNewGame();
  assert.equal(saveGame(state), true);
  assert.deepEqual(loadGame(), { kind: "saved", game: { version: 6, state } });
});
test("invalid local state remains until reset", () => {
  clearGame();
  values.set(SAVE_KEY, '{"version":3,"state":"broken"}');
  assert.deepEqual(loadGame(), { kind: "invalid" });
  assert.equal(values.has(SAVE_KEY), true);
  clearGame();
  assert.deepEqual(loadGame(), { kind: "empty" });
});

test("impossible rounds and phenotype mismatches are rejected", () => {
  clearGame();
  const state = createNewGame();
  state.phase = "score";
  state.rollNumber = 3;
  state.selectedPairId = "all-mixed";
  state.offspring = Array.from({ length: 5 }, () => ({
    genotype: { A: "AA", B: "BB", C: "CC" },
    phenotype: { color: "green", horns: true, wings: true },
    held: false,
  }));
  values.set(SAVE_KEY, JSON.stringify({ version: 3, state }));
  assert.deepEqual(loadGame(), { kind: "invalid" });
});

test("unavailable storage is distinct from malformed storage", () => {
  const { getItem } = globalThis.localStorage;
  globalThis.localStorage.getItem = () => {
    throw new Error("blocked");
  };
  assert.deepEqual(loadGame(), { kind: "unavailable" });
  globalThis.localStorage.getItem = getItem;
});

test("malformed JSON is invalid and storage reset is safe when unavailable", () => {
  values.set(SAVE_KEY, "not json");
  assert.deepEqual(loadGame(), { kind: "invalid" });
  const { removeItem } = globalThis.localStorage;
  globalThis.localStorage.removeItem = () => {
    throw new Error("blocked");
  };
  assert.equal(clearGame(), false);
  globalThis.localStorage.removeItem = removeItem;
});

test("a held three-gene offspring resumes as a smooth carrier", () => {
  const state = createNewGame();
  state.phase = "rolling";
  state.rollNumber = 1;
  state.selectedPairId = "all-mixed";
  state.offspring = Array.from({ length: 5 }, () => ({
    genotype: { A: "aa", B: "Bb", C: "cc" },
    phenotype: { color: "green", horns: true, wings: false },
    held: true,
  }));
  values.set(SAVE_KEY, JSON.stringify({ version: 3, state }));
  const restored = loadGame();
  assert.equal(restored.kind, "saved");
  const die = restored.game.state.offspring[0];
  assert.equal(die.genotype.D, "Dd");
  assert.equal(die.genotype.Z, undefined);
  assert.equal(die.phenotype.bumpy, false);
  assert.equal(die.held, true);
});

test("previously awarded contract points survive the scoring rebalance", () => {
  const state = {
    ...createNewGame(),
    round: 2,
    score: 30,
    usedContracts: ["crowned-greens"],
    scoredContracts: { "crowned-greens": 30 },
  };
  saveGame(state);
  assert.deepEqual(loadGame().game.state, state);
});
