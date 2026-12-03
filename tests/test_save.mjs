import assert from "node:assert/strict";
import test from "node:test";

const values = new Map();
globalThis.localStorage = {
  getItem(key) {
    return values.get(key) ?? null;
  },
  removeItem(key) {
    values.delete(key);
  },
  setItem(key, value) {
    values.set(key, value);
  },
};

const game = await import("../src/game.ts");
const { LOCI } = await import("../src/genetics.ts");
const { SAVE_KEY, SAVE_VERSION, loadGame, saveGame } = await import("../src/save.ts");

function resetStorage() {
  values.clear();
}

function rolledGame(pairId = "mixed") {
  const initial = game.createNewGame(() => 0);
  return game.rollUnheld(game.selectPair(initial, pairId), () => 0);
}

function assertRestores(state) {
  assert.equal(saveGame(state), true);
  const loaded = loadGame();
  assert.equal(loaded.kind, "saved");
  assert.deepEqual(loaded.game.state, state);
  return loaded.game.state;
}

function assertInvalid(snapshot) {
  const raw = JSON.stringify(snapshot);
  values.set(SAVE_KEY, raw);
  assert.deepEqual(loadGame(), { kind: "invalid" });
  assert.equal(values.get(SAVE_KEY), raw);
}

test("restores a uniformly dealt family roster and a fully held first clutch", () => {
  resetStorage();
  let state = rolledGame();
  for (let index = 0; index < state.turn.offspring.length; index += 1)
    state = game.toggleHeld(state, index);
  const restored = assertRestores(state);
  assert.deepEqual(
    restored.roundLoci.map((loci) => loci.length),
    [2, 3, 4, 5],
  );
  assert.deepEqual(restored.roundLoci[0], ["A", "B"]);
  assert.equal(restored.turn.kind, "rolled");
  assert.equal(
    restored.turn.offspring.every(({ held }) => held),
    true,
  );
  assert.equal(game.getTurnActions(restored).canRoll, false);
});

test("restores a Full House result before the opening challenge", () => {
  resetStorage();
  const state = game.createNewGame(() => 0);
  const afterFullHouse = { ...state, results: { "full-house": "fulfilled" } };
  const restored = assertRestores(afterFullHouse);
  assert.deepEqual(restored.results, { "full-house": "fulfilled" });
});

test("restores a round completion only at a round boundary", () => {
  resetStorage();
  const state = game.createNewGame(() => 0);
  const completion = { ...state, turn: { kind: "round-complete" } };
  assertInvalid({ version: SAVE_VERSION, state: completion });
  const results = { "full-house": "fulfilled", "opening-challenge": "scratched" };
  assertRestores({ ...completion, results });
  assertInvalid({
    version: SAVE_VERSION,
    state: { ...completion, results: { ...results, "green-trio": "scratched" } },
  });
  assertRestores({ ...state, results });
});

test("rejects malformed deals and extra or missing offspring families", () => {
  resetStorage();
  const state = rolledGame();
  assertInvalid({
    version: SAVE_VERSION,
    state: { ...state, roundLoci: [["A", "A"], ...state.roundLoci.slice(1)] },
  });
  const loci = game.activeLoci(state);
  const extra = LOCI.find((locus) => !loci.includes(locus));
  assert.ok(extra);
  const withExtra = structuredClone(state.turn.offspring);
  withExtra[0].genotype[extra] = [extra, extra.toLowerCase()];
  assertInvalid({
    version: SAVE_VERSION,
    state: { ...state, turn: { ...state.turn, offspring: withExtra } },
  });
  const withMissing = structuredClone(state.turn.offspring);
  delete withMissing[0].genotype[loci[0]];
  assertInvalid({
    version: SAVE_VERSION,
    state: { ...state, turn: { ...state.turn, offspring: withMissing } },
  });
});

test("rejects a family genotype unavailable from the selected parents", () => {
  resetStorage();
  const state = rolledGame("focused");
  const loci = game.activeLoci(state);
  const fixed = loci[0];
  assert.ok(fixed);
  const offspring = structuredClone(state.turn.offspring);
  offspring[0].genotype[fixed] =
    fixed === "T" ? ["g", "g"] : [fixed.toLowerCase(), fixed.toLowerCase()];
  assertInvalid({ version: SAVE_VERSION, state: { ...state, turn: { ...state.turn, offspring } } });
});

test("reports earlier versions as outdated and writes one approved snapshot", (context) => {
  resetStorage();
  const setItem = context.mock.method(globalThis.localStorage, "setItem");
  const state = game.createNewGame(() => 0);
  assert.equal(saveGame(state), true);
  assert.deepEqual(
    setItem.mock.calls.map((call) => call.arguments),
    [[SAVE_KEY, JSON.stringify({ version: SAVE_VERSION, state })]],
  );
  values.set(SAVE_KEY, JSON.stringify({ version: SAVE_VERSION - 1, state: {} }));
  assert.deepEqual(loadGame(), { kind: "outdated" });
  assert.equal(setItem.mock.calls.length, 1);
});

test("restores compatible version 8 saves and preserves the original snapshot", () => {
  resetStorage();
  const legacyKey = "monster-yahtzee.game";
  const state = rolledGame();
  values.set(legacyKey, JSON.stringify({ version: 8, state }));
  assert.deepEqual(loadGame(), { kind: "saved", game: { version: SAVE_VERSION, state } });
  assert.equal(values.has(SAVE_KEY), false);

  const roundLoci = [...state.roundLoci.slice(0, 3), ["A", "B", "C", "D", "E"]];
  const incompatible = JSON.stringify({ version: 8, state: { ...state, roundLoci } });
  values.set(legacyKey, incompatible);
  assert.deepEqual(loadGame(), { kind: "outdated" });
  assert.equal(saveGame(state), true);
  assert.equal(values.get(legacyKey), incompatible);
  assert.deepEqual(loadGame(), { kind: "saved", game: { version: SAVE_VERSION, state } });
});

test("keeps the prior snapshot when browser storage denies a write", (context) => {
  resetStorage();
  const state = game.createNewGame(() => 0);
  assert.equal(saveGame(state), true);
  const raw = values.get(SAVE_KEY);
  context.mock.method(globalThis.localStorage, "setItem", () => {
    throw new Error("blocked");
  });
  assert.equal(saveGame(rolledGame()), false);
  assert.equal(values.get(SAVE_KEY), raw);
  context.mock.method(globalThis.localStorage, "getItem", () => {
    throw new Error("blocked");
  });
  assert.deepEqual(loadGame(), { kind: "unavailable" });
});
