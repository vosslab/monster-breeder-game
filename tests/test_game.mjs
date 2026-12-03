import assert from "node:assert/strict";
import test from "node:test";
import { genome } from "../src/genetics.ts";
import {
  CONTRACTS,
  GENE_COUNTS,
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
  let state = selectPair(createNewGame(), "all-mixed");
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
  let state = selectPair(createNewGame(), "all-mixed");
  state = selectPair(state, "green-horns");
  assert.equal(state.selectedPairId, "green-horns");
  state = rollUnheld(state, () => 0);
  assert.throws(() => selectPair(state, "all-mixed"), /Finish this round/);
});

test("every round offers a cross with even odds for each recessive trait", () => {
  for (let round = 1; round <= ROUNDS_PER_GAME; round += 1) {
    const pairs = availablePairs({ ...createNewGame(), round });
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
    meetsContract("identical-quintuplets", Array(5).fill(monster("Aa", "Bb", "Cc"))),
    true,
  );
  assert.equal(
    meetsContract("triple-recessive", [recessive, purple, purple, purple, purple]),
    true,
  );
  assert.equal(meetsContract("crowned-greens", [green, green, green, purple, purple]), true);
});

test("a scorecard contract is consumed even when used as a scratch", () => {
  let state = selectPair(createNewGame(), "all-mixed");
  state = rollUnheld(state, () => 0);
  state = scoreContract(state, "triple-recessive");
  assert.equal(new Set(state.extras).size, 2);
  const next = rollUnheld(selectPair(state, "all-mixed"), () => 0);
  assert.deepEqual(Object.keys(next.offspring[0].genotype), ["A", "B", "C", "D", ...state.extras]);
  assert.equal(totalScore(state), 0);
  assert.deepEqual(state.results, { "triple-recessive": "scratched" });
  assert.throws(() => scoreContract(state, "triple-recessive"), /Roll before scoring/);
});

test("each round deals fresh traits at the chosen size through the final contract", () => {
  for (const size of GENE_COUNTS) {
    let state = createNewGame(size);
    let previous = [];
    for (const contract of CONTRACTS) {
      assert.equal(new Set(state.extras).size, size - 4);
      assert.ok(state.extras.every((locus) => !previous.includes(locus)));
      previous = state.extras;
      state = rollUnheld(selectPair(state, "recessive-hunt"), () => 0.99);
      state = scoreContract(state, contract.id);
    }
    assert.equal(state.phase, "game-over");
    for (const id of ["feature-trio", "feature-herd", "green-specialists"]) {
      assert.equal(state.results[id], "fulfilled");
    }
  }
});
