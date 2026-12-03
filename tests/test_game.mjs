import assert from "node:assert/strict";
import test from "node:test";
import { genome } from "../src/genetics.ts";
import {
  CONTRACTS,
  activeLoci,
  availablePairs,
  boardsForPair,
  createNewGame,
  totalScore,
  ROUNDS_PER_GAME,
  meetsContract,
  rollUnheld,
  scoreContract,
  selectPair,
  toggleHeld,
} from "../src/game.ts";

const sequence = (...values) => {
  let current = 0;
  return () => values[current++ % values.length];
};

test("a round rolls five offspring and rerolls only released monsters", () => {
  let state = selectPair(
    createNewGame(() => 0),
    "all-mixed",
  );
  state = rollUnheld(
    state,
    sequence(0, 0, 0, 0.99, 0.99, 0.99, 0.5, 0.5, 0.5, 0.25, 0.25, 0.25, 0.75, 0.75, 0.75),
  );
  assert.equal(state.offspring.length, 5);
  state = toggleHeld(state, 0);
  const held = state.offspring[0];
  state = rollUnheld(state, () => 0.99);
  assert.deepEqual(state.offspring[0], held);
  assert.equal(state.offspring[1].genotype.A, "aa");
});

test("parents can be compared until the first roll", () => {
  let state = selectPair(
    createNewGame(() => 0),
    "all-mixed",
  );
  state = selectPair(state, "green-horns");
  assert.equal(state.selectedPairId, "green-horns");
  state = rollUnheld(state, () => 0);
  assert.throws(() => selectPair(state, "all-mixed"), /Finish this round/);
});

test("every round offers a cross with even odds for each recessive trait", () => {
  for (let round = 1; round <= ROUNDS_PER_GAME; round += 1) {
    const pairs = availablePairs({ ...createNewGame(() => 0), round });
    assert.ok(
      pairs.some((pair) =>
        boardsForPair(pair.id).every(
          (board) =>
            board.cells.filter((cell) => cell.genotype === board.locus.toLowerCase().repeat(2))
              .length === 2,
        ),
      ),
    );
  }
});

function monster(A, B, C) {
  return {
    genotype: genome({ A, B, C, D: "Dd" }),
    phenotype: {
      color: A === "aa" ? "green" : "purple",
      horns: B !== "bb",
      wings: C !== "cc",
      bumpy: false,
    },
    held: false,
  };
}

test("each contract recognizes its distinct genetics pattern", () => {
  const purple = monster("AA", "BB", "CC");
  const green = monster("aa", "BB", "CC");
  const wingless = monster("AA", "BB", "cc");
  const greenWinged = monster("aa", "BB", "CC");
  const hornless = monster("AA", "bb", "CC");
  const recessive = monster("aa", "bb", "cc");
  assert.equal(meetsContract("purple-parade", Array(5).fill(purple)), true);
  assert.equal(meetsContract("horn-club", Array(5).fill(purple)), true);
  assert.equal(meetsContract("green-trio", [green, green, green, purple, purple]), true);
  assert.equal(
    meetsContract("flying-greens", [greenWinged, greenWinged, greenWinged, purple, purple]),
    true,
  );
  assert.equal(meetsContract("flightless-herd", Array(5).fill(wingless)), true);
  assert.equal(meetsContract("full-house", [purple, purple, purple, green, green]), true);
  assert.equal(meetsContract("monster-zoo", [purple, green, hornless, wingless, recessive]), true);
  assert.equal(
    meetsContract("identical-quintuplets", [
      purple,
      purple,
      purple,
      purple,
      monster("Aa", "Bb", "Cc"),
    ]),
    true,
  );
  const fuzzy = { ...purple, genotype: { ...purple.genotype, F: "ff" } };
  assert.equal(
    meetsContract("identical-quintuplets", [purple, purple, purple, purple, fuzzy]),
    false,
  );
  assert.equal(
    meetsContract("triple-recessive", [recessive, purple, purple, purple, purple]),
    true,
  );
  assert.equal(
    meetsContract("opening-challenge", [green, green, green, purple, purple], undefined, [
      "A",
      "B",
    ]),
    true,
  );
});

test("a scorecard contract is consumed even when used as a scratch", () => {
  let state = selectPair(
    createNewGame(() => 0),
    "all-mixed",
  );
  state = rollUnheld(state, () => 0);
  state = scoreContract(state, "triple-recessive");
  assert.equal(new Set(state.extras).size, 1);
  const next = rollUnheld(selectPair(state, "all-mixed"), () => 0);
  assert.deepEqual(Object.keys(next.offspring[0].genotype), ["A", "B", ...state.extras]);
  assert.equal(totalScore(state), 0);
  assert.deepEqual(state.results, { "triple-recessive": "scratched" });
  assert.throws(() => scoreContract(state, "triple-recessive"), /Roll before scoring/);
});

test("rounds roll two, three, four, then five genes and refresh the spotlight", () => {
  let state = createNewGame(() => 0);
  let previous;
  for (const contract of [...CONTRACTS].sort(
    (a, b) => Number(b.id === "opening-challenge") - Number(a.id === "opening-challenge"),
  )) {
    const loci = activeLoci(state.round, state.extras, state.opening);
    assert.equal(loci.length, Math.min(5, state.round + 1));
    if (previous) assert.notEqual(previous, state.extras[0]);
    previous = state.extras[0];
    state = rollUnheld(selectPair(state, "recessive-hunt"), () => 0.99);
    assert.deepEqual(Object.keys(state.offspring[0].genotype), loci);
    if (state.round < 3) assert.equal(meetsContract("flightless-herd", state.offspring), false);
    state = scoreContract(state, contract.id);
  }
  assert.equal(state.phase, "game-over");
});
