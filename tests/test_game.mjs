import assert from "node:assert/strict";
import test from "node:test";

import {
  CONTRACTS,
  DICE_PER_ROUND,
  ROUND_FAMILY_COUNTS,
  activeLoci,
  allContracts,
  availablePairs,
  continueToNextRound,
  contractProgress,
  createNewGame,
  getRound,
  getTurnActions,
  meetsContract,
  openingTargets,
  rollUnheld,
  roundContracts,
  scoreContract,
  selectPair,
  toggleHeld,
} from "../src/game.ts";
import { LOCI, createPunnettBoard, phenotypeFor } from "../src/genetics.ts";

const low = () => 0;

function draws(...values) {
  let index = 0;
  return () => values[index++] ?? 0;
}

test("each round draws a small unique family set from the one catalog", () => {
  const state = createNewGame(low);
  assert.deepEqual(
    state.roundLoci.map((loci) => loci.length),
    ROUND_FAMILY_COUNTS,
  );
  for (const loci of state.roundLoci) {
    assert.equal(new Set(loci).size, loci.length);
    assert.ok(loci.every((locus) => LOCI.includes(locus)));
  }
  assert.deepEqual(activeLoci(state), state.roundLoci[0]);
  assert.deepEqual(
    openingTargets(state).map(({ locus }) => locus),
    state.roundLoci[0],
  );
});

test("every trait family can appear in the opening round", () => {
  let earlierDraws = 0;
  for (const count of ROUND_FAMILY_COUNTS) {
    const seen = new Set();
    for (let index = 0; index < LOCI.length; index += 1) {
      const state = createNewGame(
        draws(...Array(earlierDraws).fill(0), (index + 0.01) / LOCI.length),
      );
      seen.add(state.roundLoci.find((loci) => loci.length === count)?.[0]);
    }
    assert.deepEqual(seen, new Set(LOCI));
    earlierDraws += count;
  }
});

test("each offered pair gives the opening families a live breeding route", () => {
  for (const [index, first] of LOCI.entries()) {
    for (const second of LOCI.slice(index + 1)) {
      const state = {
        ...createNewGame(low),
        roundLoci: [
          [first, second],
          ["A", "B", "C"],
          ["A", "B", "C", "D"],
          ["A", "B", "C", "D", "F"],
        ],
      };
      const opening = openingTargets(state);
      for (const pair of availablePairs(state)) {
        assert.ok(
          opening.every(({ locus, outcome }) =>
            createPunnettBoard(locus, pair.left, pair.right).cells.some(
              (cell) => cell.outcome === outcome,
            ),
          ),
          `${pair.id} has no route to ${opening.map(({ locus, outcome }) => `${locus}:${outcome}`).join(", ")}`,
        );
      }
    }
  }
});

test("a hatch expresses its selected traits together and holds preserve their genes", () => {
  let state = selectPair(createNewGame(low), "recessive");
  const active = activeLoci(state);
  state = rollUnheld(state, () => 0.99);
  const first = state.turn.offspring[0];
  assert.deepEqual(Object.keys(first.genotype), active);
  assert.deepEqual(Object.keys(phenotypeFor(first.genotype)), active);

  state = toggleHeld(state, 0);
  const rerolled = rollUnheld(state, low);
  assert.deepEqual(rerolled.turn.offspring[0], { ...first, held: true });
  assert.deepEqual(Object.keys(rerolled.turn.offspring[1].genotype), active);
});

test("Quacky and Icy coexist when both equal families are selected", () => {
  const roundLoci = [
    ["I", "Q"],
    ["A", "B", "C"],
    ["A", "B", "C", "D"],
    ["A", "B", "C", "D", "F"],
  ];
  const state = selectPair({ ...createNewGame(low), roundLoci }, "recessive");
  const hatched = rollUnheld(state, () => 0.99);
  const phenotype = phenotypeFor(hatched.turn.offspring[0].genotype);
  assert.deepEqual(phenotype, { I: "frosted", Q: "quacking" });
});

test("Mixed parents hatch three exclusive build outcomes alongside other traits", () => {
  const initial = createNewGame(low);
  const roundLoci = [["H", "F"], ...initial.roundLoci.slice(1)];
  const state = selectPair({ ...initial, roundLoci }, "mixed");
  const hatched = rollUnheld(state, draws(0, 0.99, 0.3, 0.99, 0.99, 0.99));
  assert.deepEqual(
    hatched.turn.offspring.slice(0, 3).map(({ genotype }) => phenotypeFor(genotype)),
    [
      { F: "fuzzy", H: "standard-build" },
      { F: "fuzzy", H: "crooked-limbs" },
      { F: "fuzzy", H: "hefty" },
    ],
  );
});

test("a completed Full House can cash out while the opening target remains incomplete", () => {
  const state = createNewGame(low);
  const fullHouse = roundContracts(state).find((contract) => contract.id === "full-house");
  assert.ok(fullHouse);
  const ready = selectPair(state, "focused");
  const active = activeLoci(ready);
  const varied = active[1];
  assert.ok(varied);
  let drawsUsed = 0;
  const hatched = rollUnheld(ready, () => {
    const monster = Math.floor(drawsUsed / active.length);
    const locus = active[drawsUsed % active.length];
    drawsUsed += 1;
    return locus === varied && monster >= 3 ? 0.99 : 0;
  });
  assert.equal(hatched.turn.offspring.length, DICE_PER_ROUND);
  assert.equal(meetsContract(fullHouse, hatched.turn.offspring), true);
  assert.ok(getTurnActions(hatched).scoreable.includes("full-house"));
  const scored = scoreContract(hatched, "full-house");
  assert.equal(scored.results["full-house"], "fulfilled");
  assert.equal(scored.results["opening-challenge"], undefined);
});

test("a final hatch offers every remaining contract as a scratch route", () => {
  let state = selectPair(createNewGame(low), "mixed");
  state = rollUnheld(state, low);
  state = rollUnheld(state, low);
  state = rollUnheld(state, low);
  assert.equal(getTurnActions(state).canRoll, false);
  assert.deepEqual(
    new Set(getTurnActions(state).scoreable),
    new Set(roundContracts(state).map(({ id }) => id)),
  );
});

test("all round contracts resolve during a complete game", () => {
  let state = createNewGame(low);
  const completedRounds = [];
  for (let turn = 0; turn < CONTRACTS.length; turn += 1) {
    const round = getRound(state);
    state = rollUnheld(selectPair(state, availablePairs(state)[0].id), low);
    while (getTurnActions(state).scoreable.length === 0) state = rollUnheld(state, low);
    const contract = getTurnActions(state).scoreable[0];
    assert.ok(contract);
    state = scoreContract(state, contract);
    if (getRound(state) !== round) {
      assert.equal(state.turn.kind, "round-complete");
      assert.equal(getTurnActions(state).canSelectPair, false);
      completedRounds.push(round);
      state = continueToNextRound(state);
      assert.equal(getTurnActions(state).canSelectPair, true);
    }
  }
  assert.deepEqual(completedRounds, [1, 2, 3]);
  assert.equal(Object.keys(state.results).length, allContracts(state).length);
  assert.equal(getRound(state), 4);
  assert.equal(state.turn.kind, "finished");
});

test("contract progress is defined from the active round's visible families", () => {
  const state = createNewGame(low);
  for (const contract of roundContracts(state)) {
    const [matched, needed] = contractProgress(contract, []);
    assert.equal(matched, 0);
    assert.ok(needed > 0);
  }
});
