import {
  boardsFor,
  CORE_LOCI,
  type Locus,
  EXTRA_LOCI,
  type ExtraLocus,
  type RoundGenotype,
  genome,
  phenotypeFor,
  sampleGenotype,
  type Genotype,
  type Phenotype,
  type PunnettBoard,
} from "./genetics";

export const DICE_PER_ROUND = 5;
export const ROLLS_PER_ROUND = 3;

export type Pair = { id: string; left: Genotype; right: Genotype };

export const PAIRS: readonly Pair[] = [
  {
    id: "all-mixed",
    left: genome({ A: "Aa", B: "Bb", C: "Cc", D: "Dd" }),
    right: genome({ A: "Aa", B: "Bb", C: "Cc", D: "Dd" }),
  },
  {
    id: "green-horns",
    left: genome({ A: "Aa", B: "BB", C: "Cc", D: "Dd" }),
    right: genome({ A: "aa", B: "Bb", C: "Cc", D: "dd" }, "recessive"),
  },
  {
    id: "purple-flight",
    left: genome({ A: "AA", B: "Bb", C: "CC", D: "Dd" }, "dominant"),
    right: genome({ A: "AA", B: "bb", C: "CC", D: "DD" }, "dominant"),
  },
  {
    id: "horns-smooth",
    left: genome({ A: "aa", B: "BB", C: "Cc", D: "dd" }),
    right: genome({ A: "Aa", B: "bb", C: "cc", D: "DD" }),
  },
  {
    id: "recessive-hunt",
    left: genome({ A: "Aa", B: "Bb", C: "Cc", D: "Dd" }),
    right: genome({ A: "aa", B: "bb", C: "cc", D: "dd" }, "recessive"),
  },
];

export type ContractId =
  | "feature-trio"
  | "feature-herd"
  | "green-specialists"
  | "purple-parade"
  | "horn-club"
  | "green-trio"
  | "flying-greens"
  | "flightless-herd"
  | "full-house"
  | "monster-zoo"
  | "identical-quintuplets"
  | "triple-recessive"
  | "opening-challenge";
export type Contract = {
  id: ContractId;
  name: string;
  description: string;
  points: number;
  round: number;
};
export const CONTRACTS: readonly Contract[] = [
  {
    id: "feature-trio",
    round: 2,
    name: "Spotlight Trio",
    description: "Three monsters expressing the spotlight trait",
    points: 15,
  },
  {
    id: "feature-herd",
    round: 4,
    name: "Feature Sweep",
    description: "All five expressing the spotlight trait",
    points: 50,
  },
  {
    id: "green-specialists",
    round: 3,
    name: "Green Specialists",
    description: "Three green monsters expressing the spotlight trait",
    points: 40,
  },
  {
    id: "purple-parade",
    round: 2,
    name: "Purple Parade",
    description: "Five purple monsters",
    points: 5,
  },
  { id: "horn-club", round: 2, name: "Horn Club", description: "Five horned monsters", points: 5 },
  {
    id: "green-trio",
    round: 2,
    name: "Green Trio",
    description: "At least three green monsters",
    points: 15,
  },
  {
    id: "flying-greens",
    round: 3,
    name: "Flying Greens",
    description: "At least three green winged monsters",
    points: 25,
  },
  {
    id: "flightless-herd",
    round: 3,
    name: "Flightless Herd",
    description: "Five wingless monsters",
    points: 50,
  },
  {
    id: "full-house",
    round: 1,
    name: "Full House",
    description: "Three and two of distinct phenotypes",
    points: 65,
  },
  {
    id: "monster-zoo",
    round: 4,
    name: "Monster Zoo",
    description: "Five distinct phenotypes",
    points: 10,
  },
  {
    id: "identical-quintuplets",
    round: 4,
    name: "Identical Quintuplets",
    description: "Five identical whole phenotypes",
    points: 100,
  },
  {
    id: "triple-recessive",
    round: 3,
    name: "Triple Recessive",
    description: "At least one aabbcc monster, either coat",
    points: 30,
  },
  {
    id: "opening-challenge",
    round: 1,
    name: "Opening Challenge",
    description: "Three monsters matching both opening traits",
    points: 15,
  },
];

export const ROUNDS_PER_GAME = Math.max(...CONTRACTS.map((contract) => contract.round));
export function roundContracts(round: number): readonly Contract[] {
  return CONTRACTS.filter((contract) => contract.round === round);
}

export type Offspring = { genotype: RoundGenotype; phenotype: Phenotype; held: boolean };
export type Phase = "choose-pair" | "rolling" | "score" | "game-over";
export type GameState = {
  opening: CoreLocus[];
  extras: ExtraLocus[];
  round: number;
  rollNumber: number;
  phase: Phase;
  selectedPairId?: string;
  offspring: Offspring[];
  results: Partial<Record<ContractId, "fulfilled" | "scratched">>;
};

export type CoreLocus = (typeof CORE_LOCI)[number];
export const openingTraits = { A: "green", B: "horned", C: "winged", D: "bumpy" } as const;
export function openingMatch(locus: CoreLocus, genotype: RoundGenotype): boolean {
  const call = genotype[locus];
  if (!call) return false;
  const recessive = call === locus.toLowerCase().repeat(2);
  return locus === "A" || locus === "D" ? recessive : !recessive;
}
export function coreForRound(round: number, opening: CoreLocus[]): CoreLocus[] {
  if (round === 1) return opening;
  return CORE_LOCI.slice(0, Math.min(4, Math.max(2, round)));
}
export function activeLoci(round: number, extras: ExtraLocus[], opening: CoreLocus[]): Locus[] {
  return [...coreForRound(round, opening), ...extras];
}
export function createNewGame(random: () => number = Math.random): GameState {
  const pool = [...CORE_LOCI];
  const draw = (): CoreLocus => pool.splice(Math.floor(random() * pool.length), 1)[0]!;
  return {
    opening: [draw(), draw()].sort(),
    extras: [],
    round: 1,
    rollNumber: 0,
    phase: "choose-pair",
    offspring: [],
    results: {},
  };
}
export function getPair(id: string): Pair {
  const pair = PAIRS.find((candidate) => candidate.id === id);
  if (!pair) throw new Error("Choose an offered breeding pair.");
  return pair;
}
export function boardsForPair(id: string): PunnettBoard[] {
  const pair = getPair(id);
  return boardsFor(pair.left, pair.right);
}
export function availablePairs(state: GameState): readonly Pair[] {
  const rotatingPair = PAIRS[1 + ((state.round - 1) % 3)]!;
  return [PAIRS[0]!, rotatingPair, getPair("recessive-hunt")];
}
export function selectPair(state: GameState, pairId: string): GameState {
  if (state.phase !== "choose-pair" && (state.phase !== "rolling" || state.rollNumber !== 0))
    throw new Error("Finish this round before choosing parents.");
  if (!availablePairs(state).some((pair) => pair.id === pairId))
    throw new Error("That pair is not offered this round.");
  return { ...state, phase: "rolling", selectedPairId: pairId };
}

function sample(pairId: string, random: () => number, loci: Locus[]): Offspring {
  const pair = getPair(pairId);
  const genotype = sampleGenotype(pair.left, pair.right, random, loci);
  return { genotype, phenotype: phenotypeFor(genotype), held: false };
}
export function rollUnheld(state: GameState, random: () => number = Math.random): GameState {
  if (state.phase !== "rolling" || !state.selectedPairId)
    throw new Error("Choose parents before rolling.");
  if (state.rollNumber >= ROLLS_PER_ROUND) throw new Error("All rolls are used. Pick a contract.");
  const loci = activeLoci(state.round, state.extras, state.opening);
  const offspring =
    state.offspring.length === 0
      ? Array.from({ length: DICE_PER_ROUND }, () => sample(state.selectedPairId!, random, loci))
      : state.offspring.map((monster) =>
          monster.held ? monster : sample(state.selectedPairId!, random, loci),
        );
  const rollNumber = state.rollNumber + 1;
  return {
    ...state,
    offspring,
    rollNumber,
    phase: rollNumber === ROLLS_PER_ROUND ? "score" : "rolling",
  };
}
export function toggleHeld(state: GameState, index: number): GameState {
  if (state.rollNumber === 0 || state.phase === "game-over")
    throw new Error("Roll before holding monsters.");
  if (!Number.isInteger(index) || index < 0 || index >= state.offspring.length)
    throw new Error("That monster is not in this roll.");
  return {
    ...state,
    offspring: state.offspring.map((monster, current) =>
      current === index ? { ...monster, held: !monster.held } : monster,
    ),
  };
}
export function phenotypeKey({ phenotype, genotype }: Offspring): string {
  const expressed = EXTRA_LOCI.filter((locus) => genotype[locus] === locus.toLowerCase().repeat(2));
  return `${phenotype.color}-${phenotype.horns}-${phenotype.wings}-${phenotype.bumpy}-${expressed.join("")}`;
}
export function spotlightCount(
  offspring: Offspring[],
  locus: ExtraLocus | undefined,
  greenOnly: boolean,
): number {
  if (!locus) return 0;
  return offspring.filter(
    (die) =>
      die.genotype[locus] === locus.toLowerCase().repeat(2) &&
      (!greenOnly || die.phenotype.color === "green"),
  ).length;
}
export function meetsContract(
  id: ContractId,
  offspring: Offspring[],
  spotlight?: ExtraLocus,
  opening: CoreLocus[] = [],
): boolean {
  if (offspring.length !== DICE_PER_ROUND) return false;
  const count = (predicate: (monster: Offspring) => boolean): number =>
    offspring.filter(predicate).length;
  const phenotypes = offspring.map(phenotypeKey);
  const frequency = (items: string[]): number[] =>
    Object.values(
      items.reduce<Record<string, number>>(
        (all, item) => ({ ...all, [item]: (all[item] ?? 0) + 1 }),
        {},
      ),
    ).sort((left, right) => left - right);
  switch (id) {
    case "feature-trio":
      return spotlightCount(offspring, spotlight, false) >= 3;
    case "feature-herd":
      return spotlightCount(offspring, spotlight, false) === 5;
    case "green-specialists":
      return spotlightCount(offspring, spotlight, true) >= 3;
    case "purple-parade":
      return count((monster) => monster.phenotype.color === "purple") === 5;
    case "horn-club":
      return count((monster) => monster.phenotype.horns) === 5;
    case "green-trio":
      return count((monster) => monster.phenotype.color === "green") >= 3;
    case "flying-greens":
      return (
        count((monster) => monster.phenotype.color === "green" && monster.phenotype.wings) >= 3
      );
    case "flightless-herd":
      return count((monster) => monster.genotype.C === "cc") === 5;
    case "full-house":
      return frequency(phenotypes).join(",") === "2,3";
    case "monster-zoo":
      return new Set(phenotypes).size === 5;
    case "identical-quintuplets":
      return new Set(phenotypes).size === 1;
    case "triple-recessive":
      return offspring.some(
        ({ genotype }) => genotype.A === "aa" && genotype.B === "bb" && genotype.C === "cc",
      );
    case "opening-challenge":
      return (
        opening.length === 2 &&
        count((monster) => opening.every((locus) => openingMatch(locus, monster.genotype))) >= 3
      );
  }
}
export function totalScore(state: GameState): number {
  return CONTRACTS.reduce(
    (total, contract) => total + (state.results[contract.id] === "fulfilled" ? contract.points : 0),
    0,
  );
}

export function scoreContract(state: GameState, id: ContractId): GameState {
  if ((state.phase !== "rolling" && state.phase !== "score") || state.rollNumber === 0)
    throw new Error("Roll before scoring.");
  if (state.results[id] !== undefined) throw new Error("That contract is already used.");
  const contract = roundContracts(state.round).find((candidate) => candidate.id === id);
  if (!contract) throw new Error("Choose a contract on the scorecard.");
  const results: GameState["results"] = {
    ...state.results,
    [id]: meetsContract(id, state.offspring, state.extras[0], state.opening)
      ? "fulfilled"
      : "scratched",
  };
  const complete = roundContracts(state.round).every(
    (contract) => results[contract.id] !== undefined,
  );
  const gameOver = complete && state.round === ROUNDS_PER_GAME;
  return {
    ...state,
    extras: gameOver ? [] : complete ? nextFeatures(state.extras) : state.extras,
    round: complete && !gameOver ? state.round + 1 : state.round,
    rollNumber: 0,
    phase: gameOver ? "game-over" : "choose-pair",
    selectedPairId: undefined,
    offspring: [],
    results,
  };
}

function nextFeatures(previous: ExtraLocus[]): ExtraLocus[] {
  const pool = EXTRA_LOCI.filter((locus) => !previous.includes(locus));
  return [pool[Math.floor(Math.random() * pool.length)]!];
}
