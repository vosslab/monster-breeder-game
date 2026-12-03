import assert from "node:assert/strict";
import test from "node:test";
import { genome } from "../src/genetics.ts";
import {
  roundContracts,
  contractProgress,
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
  assert.equal(
    meetsContract("hornless-trio", [hornless, recessive, recessive, purple, purple]),
    true,
  );
  assert.equal(
    meetsContract("green-hornless", [hornless, recessive, recessive, green, green]),
    false,
  );
  assert.equal(
    meetsContract("green-hornless", [recessive, recessive, recessive, purple, purple]),
    true,
  );
  const bumpy = {
    ...purple,
    genotype: { ...purple.genotype, D: "dd" },
    phenotype: { ...purple.phenotype, bumpy: true },
  };
  assert.equal(meetsContract("bumpy-herd", Array(5).fill(bumpy)), true);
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
    meetsContract("opening-challenge", [green, green, green, purple, purple], ["A", "B"]),
    true,
  );
});

test("a scorecard contract is consumed even when used as a scratch", () => {
  let state = selectPair(
    createNewGame(() => 0),
    "all-mixed",
  );
  state = rollUnheld(state, () => 0);
  assert.throws(() => scoreContract(state, "triple-recessive"), /offered|contract/i);
  state = scoreContract(state, "opening-challenge");
  assert.equal(state.round, 1);
  assert.equal(totalScore(state), 0);
  assert.deepEqual(state.results, { "opening-challenge": "scratched" });
});

test("only a filled scorecard advances the round and deals new genes", () => {
  let state = createNewGame(() => 0);
  for (let round = 1; round <= ROUNDS_PER_GAME; round++) {
    const loci = activeLoci(round, state.extras, state.opening);
    assert.equal(loci.length, round + 1);
    const contracts = roundContracts(round);
    for (const contract of contracts) {
      assert.equal(state.round, round);
      state = rollUnheld(selectPair(state, "recessive-hunt"), () => 0.99);
      assert.deepEqual(Object.keys(state.offspring[0].genotype), loci);
      state = scoreContract(state, contract.id);
    }
  }
  assert.equal(state.phase, "game-over");
});

test("full house progress counts only monsters that fit the three and two slots", () => {
  const a = monster("aa", "bb", "cc"),
    b = monster("AA", "BB", "CC");
  assert.deepEqual(contractProgress("full-house", [a, a, a, a, a]), [3, 5]);
  assert.deepEqual(contractProgress("full-house", [a, a, a, a, b]), [4, 5]);
  assert.deepEqual(contractProgress("full-house", [a, a, a, b, b]), [5, 5]);
});
