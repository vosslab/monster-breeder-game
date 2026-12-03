import {
  createPunnettBoard,
  LOCI,
  OUTCOME_LABELS,
  phenotypeFor,
  phenotypeLabel,
  randomIndex,
  sampleRoundGenotype,
  TRAIT_CATALOG,
} from "./genetics";
import type { Genotype, Locus, Outcome, Phenotype, RoundGenotype } from "./genetics";

export const DICE_PER_ROUND = 5;
export const ROLLS_PER_ROUND = 3;
export const ROUND_FAMILY_COUNTS = [2, 3, 4, 5] as const;
export const ROUNDS_PER_GAME = ROUND_FAMILY_COUNTS.length;

export type PairId = "mixed" | "recessive" | "focused";
export type Pair = { id: PairId; left: Genotype; right: Genotype };
export type ContractId =
  | "opening-challenge"
  | "full-house"
  | "hornless-trio"
  | "purple-parade"
  | "horn-club"
  | "green-trio"
  | "green-hornless"
  | "flying-greens"
  | "flightless-herd"
  | "triple-recessive"
  | "bumpy-herd"
  | "monster-zoo"
  | "identical-quintuplets";

export type Target = { locus: Locus; outcome: Outcome };
export type Opening = readonly [Target, Target];
type MatchRule = { kind: "match"; targets: readonly Target[]; needed: number };
type AllRule = { kind: "all"; target: Target };
type TraitsRule = { kind: "traits"; targets: readonly Target[] };
type WholeRule = { kind: "full-house" | "monster-zoo" | "identical-quintuplets" };
export type ContractRule = MatchRule | AllRule | TraitsRule | WholeRule;
export type Contract = {
  id: ContractId;
  name: string;
  description: string;
  points: number;
  round: number;
  rule: ContractRule;
};
type ContractDefinition = Pick<Contract, "id" | "points" | "round">;

export const CONTRACTS: readonly ContractDefinition[] = [
  { id: "opening-challenge", round: 1, points: 15 },
  { id: "full-house", round: 1, points: 65 },
  { id: "hornless-trio", round: 2, points: 15 },
  { id: "purple-parade", round: 2, points: 5 },
  { id: "horn-club", round: 2, points: 5 },
  { id: "green-trio", round: 2, points: 15 },
  { id: "green-hornless", round: 3, points: 40 },
  { id: "flying-greens", round: 3, points: 25 },
  { id: "flightless-herd", round: 3, points: 50 },
  { id: "triple-recessive", round: 3, points: 30 },
  { id: "bumpy-herd", round: 4, points: 50 },
  { id: "monster-zoo", round: 4, points: 10 },
  { id: "identical-quintuplets", round: 4, points: 100 },
];

export type Offspring = { genotype: RoundGenotype; held: boolean };
export type Results = Partial<Record<ContractId, "fulfilled" | "scratched">>;
export type Turn =
  | { kind: "choosing" }
  | { kind: "ready"; pairId: PairId }
  | { kind: "rolled"; pairId: PairId; rollNumber: 1 | 2 | 3; offspring: readonly Offspring[] }
  | { kind: "round-complete" }
  | { kind: "finished" };
export type GameState = {
  roundLoci: readonly (readonly Locus[])[];
  turn: Turn;
  results: Results;
};

function definition(id: ContractId): ContractDefinition {
  const found = CONTRACTS.find((contract) => contract.id === id);
  if (!found) throw new Error(`Unknown contract ${id}.`);
  return found;
}

function drawRoundLoci(count: number, random: () => number): readonly Locus[] {
  const pool = [...LOCI];
  const drawn: Locus[] = [];
  while (drawn.length < count) drawn.push(pool.splice(randomIndex(pool.length, random), 1)[0]!);
  return drawn;
}

export function activeLoci(state: GameState, round = getRound(state)): readonly Locus[] {
  const loci = state.roundLoci[round - 1];
  if (!loci) throw new Error(`Missing trait families for round ${round}.`);
  return loci;
}

function target(locus: Locus, index: number): Target {
  const outcomes = TRAIT_CATALOG[locus].outcomes;
  const outcome = outcomes[index < 0 ? outcomes.length + index : index];
  if (!outcome) throw new Error(`Missing outcome for ${locus}.`);
  return { locus, outcome } as Target;
}

function label(value: Target): string {
  return phenotypeLabel(value.locus, value.outcome);
}

export function openingTargets(state: GameState): Opening {
  return openingTargetsFor(activeLoci(state, 1));
}

function openingTargetsFor(loci: readonly Locus[]): Opening {
  const [first, second] = loci;
  if (!first || !second) throw new Error("The opening needs two trait families.");
  return [target(first, 0), target(second, -1)];
}

function resolved(id: ContractId, name: string, description: string, rule: ContractRule): Contract {
  return { ...definition(id), name, description, rule };
}

function traitContract(id: ContractId, loci: readonly Locus[]): Contract {
  const [first, second, third] = loci;
  if (!first || !second) throw new Error(`Round for ${id} needs two trait families.`);
  if (id === "opening-challenge") {
    const targets = openingTargetsFor(loci);
    return resolved(
      id,
      "Opening Challenge",
      `Three monsters matching ${targets.map(label).join(" and ")}`,
      {
        kind: "match",
        targets,
        needed: 3,
      },
    );
  }
  if (id === "hornless-trio" || id === "green-trio") {
    const value = target(first, id === "hornless-trio" ? -1 : 0);
    return resolved(
      id,
      `${OUTCOME_LABELS[value.outcome]} Trio`,
      `At least three monsters with ${label(value)}`,
      {
        kind: "match",
        targets: [value],
        needed: 3,
      },
    );
  }
  if (
    id === "purple-parade" ||
    id === "horn-club" ||
    id === "flightless-herd" ||
    id === "bumpy-herd"
  ) {
    const locus = id === "purple-parade" ? second : id === "bumpy-herd" ? first : (third ?? second);
    const value = target(locus, id === "purple-parade" || id === "horn-club" ? 0 : -1);
    return resolved(
      id,
      `${OUTCOME_LABELS[value.outcome]} Herd`,
      `Five monsters with ${label(value)}`,
      {
        kind: "all",
        target: value,
      },
    );
  }
  if (id === "green-hornless" || id === "flying-greens") {
    const targets: readonly Target[] =
      id === "green-hornless"
        ? [target(first, -1), target(second, -1)]
        : [target(first, 0), target(third ?? second, 0)];
    return resolved(
      id,
      `${OUTCOME_LABELS[targets[0]!.outcome]} and ${OUTCOME_LABELS[targets[1]!.outcome]}`,
      `At least three monsters matching ${targets.map(label).join(" and ")}`,
      {
        kind: "match",
        targets,
        needed: 3,
      },
    );
  }
  if (id === "triple-recessive") {
    if (!third) throw new Error("Triple Traits needs three trait families.");
    const targets = [target(first, -1), target(second, -1), target(third, -1)];
    return resolved(id, "Triple Traits", `One monster matching ${targets.map(label).join(", ")}`, {
      kind: "traits",
      targets,
    });
  }
  throw new Error(`No trait rule for ${id}.`);
}

export function allContracts(state: GameState): readonly Contract[] {
  return CONTRACTS.map((base) => resolveContract(state, base));
}

function resolveContract(state: GameState, base: ContractDefinition): Contract {
  if (base.id === "full-house")
    return resolved(base.id, "Full House", "Three and two of distinct visible phenotypes", {
      kind: "full-house",
    });
  if (base.id === "monster-zoo")
    return resolved(base.id, "Monster Zoo", "Five distinct visible phenotypes", {
      kind: "monster-zoo",
    });
  if (base.id === "identical-quintuplets")
    return resolved(base.id, "Identical Quintuplets", "Five identical visible phenotypes", {
      kind: "identical-quintuplets",
    });
  return traitContract(base.id, activeLoci(state, base.round));
}

export function roundContracts(state: GameState, round = getRound(state)): readonly Contract[] {
  return CONTRACTS.filter((contract) => contract.round === round).map((contract) =>
    resolveContract(state, contract),
  );
}

function parentGenotype(profile: PairId, side: "left" | "right", focused: Locus): Genotype {
  const genotype = Object.fromEntries(
    LOCI.map((locus) => {
      const [dominant] = TRAIT_CATALOG[locus].alleles;
      const recessive = TRAIT_CATALOG[locus].alleles[TRAIT_CATALOG[locus].alleles.length - 1]!;
      if (profile === "focused" && locus === focused)
        return [locus, side === "left" ? [dominant, recessive] : [recessive, recessive]];
      if (profile === "focused") return [locus, [dominant, dominant]];
      if (profile === "recessive" && side === "right") return [locus, [recessive, recessive]];
      return [locus, [dominant, recessive]];
    }),
  ) as unknown as Genotype;
  if (profile === "mixed") genotype.T = side === "left" ? ["w", "g"] : ["T", "g"];
  if (profile === "recessive") genotype.T = side === "left" ? ["T", "g"] : ["g", "g"];
  return genotype;
}

export function availablePairs(state: GameState): readonly Pair[] {
  const active = activeLoci(state);
  const focused = active[1] ?? active[0];
  if (!focused) throw new Error("A round needs a trait family.");
  return (["mixed", "recessive", "focused"] as const).map((id) => ({
    id,
    left: parentGenotype(id, "left", focused),
    right: parentGenotype(id, "right", focused),
  }));
}

export function getPair(state: GameState, id: string): Pair {
  const pair = availablePairs(state).find((candidate) => candidate.id === id);
  if (!pair) throw new Error("Choose an offered breeding pair.");
  return pair;
}

export function openingChance(pair: Pair, targets: readonly Target[]): number {
  return targets.reduce((chance, { locus, outcome }) => {
    const cells = createPunnettBoard(locus, pair.left, pair.right).cells;
    return (chance * cells.filter((cell) => cell.outcome === outcome).length) / cells.length;
  }, 1);
}

export function chanceToFinish(needed: number, dice: number, probability: number): number {
  if (needed <= 0) return 1;
  if (needed > dice) return 0;
  return (
    probability * chanceToFinish(needed - 1, dice - 1, probability) +
    (1 - probability) * chanceToFinish(needed, dice - 1, probability)
  );
}

export function createNewGame(random: () => number = Math.random): GameState {
  return {
    roundLoci: ROUND_FAMILY_COUNTS.map((count) => drawRoundLoci(count, random)),
    turn: { kind: "choosing" },
    results: {},
  };
}

export function getRound(state: GameState): number {
  for (let round = 1; round <= ROUNDS_PER_GAME; round += 1)
    if (
      CONTRACTS.some(
        (contract) => contract.round === round && state.results[contract.id] === undefined,
      )
    )
      return round;
  return ROUNDS_PER_GAME;
}

export function isOpening(state: GameState): boolean {
  return state.results["opening-challenge"] === undefined;
}

export type TurnActions = {
  canSelectPair: boolean;
  canHold: boolean;
  canRoll: boolean;
  rollCount: number;
  scoreable: ContractId[];
};

export function getTurnActions(state: GameState): TurnActions {
  const { turn } = state;
  const actions: TurnActions = {
    canSelectPair: turn.kind === "choosing" || turn.kind === "ready",
    canHold: false,
    canRoll: turn.kind === "ready",
    rollCount: 0,
    scoreable: [],
  };
  if (turn.kind !== "rolled") return actions;
  actions.rollCount = turn.rollNumber;
  const unfilled = roundContracts(state).filter(
    (contract) => state.results[contract.id] === undefined,
  );
  actions.canHold = turn.rollNumber < ROLLS_PER_ROUND;
  actions.canRoll = actions.canHold && turn.offspring.some((monster) => !monster.held);
  actions.scoreable = unfilled
    .filter(
      (contract) => turn.rollNumber === ROLLS_PER_ROUND || meetsContract(contract, turn.offspring),
    )
    .map((contract) => contract.id);
  return actions;
}

export function selectPair(state: GameState, id: string): GameState {
  if (!getTurnActions(state).canSelectPair)
    throw new Error("Finish this turn before choosing parents.");
  return { ...state, turn: { kind: "ready", pairId: getPair(state, id).id } };
}

export function rollUnheld(state: GameState, random: () => number = Math.random): GameState {
  const { turn } = state;
  if (turn.kind !== "ready" && turn.kind !== "rolled")
    throw new Error("Choose parents before rolling.");
  if (!getTurnActions(state).canRoll) {
    if (turn.kind === "rolled" && turn.rollNumber === ROLLS_PER_ROUND)
      throw new Error("All rolls are used. Pick a contract.");
    if (turn.kind === "rolled" && turn.offspring.every((monster) => monster.held))
      throw new Error("Release a monster before rerolling.");
    throw new Error("Pick a completed contract or reroll an unheld monster.");
  }
  const pair = getPair(state, turn.pairId);
  const hatch = (): Offspring => ({
    genotype: sampleRoundGenotype(pair.left, pair.right, activeLoci(state), random),
    held: false,
  });
  const offspring =
    turn.kind === "ready"
      ? Array.from({ length: DICE_PER_ROUND }, hatch)
      : turn.offspring.map((monster) => (monster.held ? monster : hatch()));
  const rollNumber = turn.kind === "ready" ? 1 : turn.rollNumber === 1 ? 2 : 3;
  return { ...state, turn: { kind: "rolled", pairId: turn.pairId, rollNumber, offspring } };
}

export function toggleHeld(state: GameState, index: number): GameState {
  const { turn } = state;
  if (turn.kind !== "rolled" || !getTurnActions(state).canHold)
    throw new Error("Holding is only available between rolls.");
  if (!Number.isInteger(index) || index < 0 || index >= turn.offspring.length)
    throw new Error("That monster is not in this roll.");
  return {
    ...state,
    turn: {
      ...turn,
      offspring: turn.offspring.map((monster, current) =>
        current === index ? { ...monster, held: !monster.held } : monster,
      ),
    },
  };
}

function matchesTargets(phenotype: Partial<Phenotype>, targets: readonly Target[]): boolean {
  return targets.every(({ locus, outcome }) => phenotype[locus] === outcome);
}

export function matchesOpening(monster: Offspring, opening: Opening): boolean {
  return matchesTargets(phenotypeFor(monster.genotype), opening);
}

function phenotypeKey(genotype: RoundGenotype): string {
  const phenotype = phenotypeFor(genotype);
  return LOCI.filter((locus) => locus in genotype)
    .map((locus) => phenotype[locus])
    .join("|");
}

export function contractProgress(
  contract: Contract,
  offspring: readonly Offspring[],
): [number, number] {
  const phenotypes = offspring.map(({ genotype }) => phenotypeFor(genotype));
  const count = (predicate: (phenotype: Partial<Phenotype>) => boolean): number =>
    phenotypes.filter(predicate).length;
  const rule = contract.rule;
  switch (rule.kind) {
    case "match":
      return [count((phenotype) => matchesTargets(phenotype, rule.targets)), rule.needed];
    case "all":
      return [count((phenotype) => matchesTargets(phenotype, [rule.target])), DICE_PER_ROUND];
    case "traits":
      return [
        Math.max(
          0,
          ...phenotypes.map(
            (phenotype) =>
              rule.targets.filter(({ locus, outcome }) => phenotype[locus] === outcome).length,
          ),
        ),
        rule.targets.length,
      ];
    case "full-house":
    case "monster-zoo":
    case "identical-quintuplets": {
      const groups = new Map<string, number>();
      for (const monster of offspring) {
        const key = phenotypeKey(monster.genotype);
        groups.set(key, (groups.get(key) ?? 0) + 1);
      }
      if (rule.kind === "monster-zoo") return [groups.size, DICE_PER_ROUND];
      const [first = 0, second = 0] = [...groups.values()].sort((left, right) => right - left);
      if (rule.kind === "identical-quintuplets") return [first, DICE_PER_ROUND];
      return [Math.min(3, first) + Math.min(2, second), DICE_PER_ROUND];
    }
  }
}

export function meetsContract(contract: Contract, offspring: readonly Offspring[]): boolean {
  if (offspring.length !== DICE_PER_ROUND) return false;
  const [matched, needed] = contractProgress(contract, offspring);
  return matched >= needed;
}

export function scoreContract(state: GameState, id: ContractId): GameState {
  const { turn } = state;
  if (turn.kind !== "rolled" || !getTurnActions(state).scoreable.includes(id))
    throw new Error("Choose an available contract on the scorecard.");
  const contract = allContracts(state).find((candidate) => candidate.id === id);
  if (!contract) throw new Error("Choose an available contract on the scorecard.");
  const results: Results = {
    ...state.results,
    [id]: meetsContract(contract, turn.offspring) ? "fulfilled" : "scratched",
  };
  const roundComplete = CONTRACTS.every(
    (base) => base.round !== contract.round || results[base.id] !== undefined,
  );
  if (!roundComplete) return { ...state, results, turn: { kind: "choosing" } };
  const kind = contract.round === ROUNDS_PER_GAME ? "finished" : "round-complete";
  return { ...state, results, turn: { kind } };
}

export function continueToNextRound(state: GameState): GameState {
  if (state.turn.kind !== "round-complete") throw new Error("Finish the round before continuing.");
  return { ...state, turn: { kind: "choosing" } };
}

export function totalScore(state: GameState): number {
  return CONTRACTS.reduce(
    (total, contract) => total + (state.results[contract.id] === "fulfilled" ? contract.points : 0),
    0,
  );
}
