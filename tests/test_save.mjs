import assert from "node:assert/strict";
import test from "node:test";
const values = new Map();
globalThis.localStorage = {
  getItem: (key) => values.get(key) ?? null,
  removeItem: (key) => values.delete(key),
  setItem: (key, value) => values.set(key, value),
};
const { createNewGame, selectPair, rollUnheld, scoreContract, totalScore } =
  await import("../src/game.ts");
const { SAVE_VERSION, SAVE_KEY, clearGame, loadGame, saveGame } = await import("../src/save.ts");
test("a valid versioned scorecard is restored", () => {
  clearGame();
  const state = createNewGame(() => 0);
  assert.equal(saveGame(state), true);
  assert.deepEqual(loadGame(), { kind: "saved", game: { version: SAVE_VERSION, state } });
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
  const state = createNewGame(() => 0);
  state.phase = "score";
  state.rollNumber = 3;
  state.selectedPairId = "all-mixed";
  state.offspring = Array.from({ length: 5 }, () => ({
    genotype: { A: "AA", B: "BB", C: "CC", D: "DD" },
    phenotype: { color: "green", horns: true, wings: true, bumpy: false },
    held: false,
  }));
  values.set(SAVE_KEY, JSON.stringify({ version: SAVE_VERSION, state }));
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

test("saved contract outcomes use the catalog reward on reload", () => {
  const rolled = rollUnheld(
    selectPair(
      createNewGame(() => 0),
      "green-horns",
    ),
    () => 0.99,
  );
  const scored = scoreContract(rolled, "opening-challenge");
  saveGame(scored);
  const restored = loadGame().game.state;
  assert.deepEqual(restored.results, { "opening-challenge": "fulfilled" });
  assert.equal(totalScore(restored), 15);
});
