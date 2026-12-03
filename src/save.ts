import {
  CONTRACTS,
  PAIRS,
  ROUNDS_PER_GAME,
  availablePairs,
  type ContractId,
  type GameState,
  type Offspring,
  type Phase,
} from "./game";
import {
  EXTRA_LOCI,
  CORE_LOCI,
  type ExtraLocus,
  type Locus,
  phenotypeFor,
  type RoundGenotype,
  type Phenotype,
} from "./genetics";

export const SAVE_KEY = "monster-yahtzee-v3";
export type SavedGame = { version: 6; state: GameState };
export type LoadResult =
  | { kind: "empty" }
  | { kind: "invalid" }
  | { kind: "unavailable" }
  | { kind: "saved"; game: SavedGame };
function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function gene(value: unknown, locus: Locus): boolean {
  const lower = locus.toLowerCase();
  return (
    value === `${locus}${locus}` || value === `${locus}${lower}` || value === `${lower}${lower}`
  );
}
function genotype(value: unknown, extras: ExtraLocus[]): value is RoundGenotype {
  return (
    record(value) &&
    Object.keys(value).length === CORE_LOCI.length + extras.length &&
    [...CORE_LOCI, ...extras].every((locus) => gene(value[locus], locus))
  );
}
function phenotype(value: unknown): value is Phenotype {
  return (
    record(value) &&
    (value.color === "purple" || value.color === "green") &&
    typeof value.horns === "boolean" &&
    typeof value.wings === "boolean" &&
    typeof value.bumpy === "boolean"
  );
}
function integer(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}
function phase(value: unknown): value is Phase {
  return (
    value === "choose-pair" || value === "rolling" || value === "score" || value === "game-over"
  );
}
function child(value: unknown, extras: ExtraLocus[]): value is Offspring {
  return (
    record(value) &&
    genotype(value.genotype, extras) &&
    phenotype(value.phenotype) &&
    typeof value.held === "boolean" &&
    value.phenotype.color === phenotypeFor(value.genotype).color &&
    value.phenotype.horns === phenotypeFor(value.genotype).horns &&
    value.phenotype.wings === phenotypeFor(value.genotype).wings &&
    value.phenotype.bumpy === phenotypeFor(value.genotype).bumpy
  );
}

// Completed rows keep the reward they earned before the odds-based rebalance.
const previousPoints: Record<ContractId, number> = {
  "purple-parade": 10,
  "horn-club": 10,
  "green-trio": 20,
  "flying-greens": 30,
  "flightless-herd": 40,
  "full-house": 40,
  "monster-zoo": 50,
  "identical-quintuplets": 75,
  "triple-recessive": 100,
  "crowned-greens": 30,
};

function scoredContracts(
  value: unknown,
  usedContracts: ContractId[],
): value is GameState["scoredContracts"] {
  if (!record(value)) return false;
  const keys = Object.keys(value);
  if (
    keys.length !== usedContracts.length ||
    !keys.every((id) => usedContracts.includes(id as ContractId))
  )
    return false;
  return keys.every((id) => {
    const contract = CONTRACTS.find((candidate) => candidate.id === id);
    const earned = value[id];
    return (
      contract !== undefined &&
      (earned === 0 || earned === contract.points || earned === previousPoints[contract.id])
    );
  });
}

function phaseMatchesRound(state: GameState): boolean {
  const expectedRound =
    state.phase === "game-over" ? ROUNDS_PER_GAME : state.usedContracts.length + 1;
  if (state.round !== expectedRound) return false;
  if (state.phase === "choose-pair")
    return (
      state.rollNumber === 0 && state.selectedPairId === undefined && state.offspring.length === 0
    );
  if (state.phase === "game-over")
    return (
      state.rollNumber === 0 && state.selectedPairId === undefined && state.offspring.length === 0
    );
  if (
    state.selectedPairId === undefined ||
    !availablePairs(state).some((pair) => pair.id === state.selectedPairId)
  )
    return false;
  if (state.phase === "rolling")
    return (
      state.rollNumber < 3 &&
      (state.rollNumber === 0 ? state.offspring.length === 0 : state.offspring.length === 5)
    );
  return state.rollNumber === 3 && state.offspring.length === 5;
}

function scoreMatches(state: GameState): boolean {
  const earned = Object.values(state.scoredContracts).reduce((total, value) => total + value, 0);
  return state.score === earned;
}

function validState(value: unknown): value is GameState {
  if (
    !record(value) ||
    !integer(value.round) ||
    value.round < 1 ||
    value.round > ROUNDS_PER_GAME ||
    !integer(value.rollNumber) ||
    value.rollNumber > 3 ||
    !phase(value.phase) ||
    !integer(value.score) ||
    !Array.isArray(value.offspring) ||
    !Array.isArray(value.extras) ||
    !(value.extras.length === 0 || value.extras.length === 2) ||
    new Set(value.extras).size !== value.extras.length ||
    !value.extras.every((locus) => EXTRA_LOCI.includes(locus)) ||
    !value.offspring.every((die) => child(die, value.extras as ExtraLocus[])) ||
    !Array.isArray(value.usedContracts) ||
    !value.usedContracts.every((id): id is ContractId =>
      CONTRACTS.some((contract) => contract.id === id),
    ) ||
    new Set(value.usedContracts).size !== value.usedContracts.length ||
    value.usedContracts.length > ROUNDS_PER_GAME ||
    !scoredContracts(value.scoredContracts, value.usedContracts)
  )
    return false;
  if (value.selectedPairId !== undefined && !PAIRS.some((pair) => pair.id === value.selectedPairId))
    return false;
  const state = value as GameState;
  return phaseMatchesRound(state) && scoreMatches(state);
}
export function loadGame(): LoadResult {
  let raw: string | null;
  try {
    raw = localStorage.getItem(SAVE_KEY);
  } catch {
    return { kind: "unavailable" };
  }
  if (raw === null) return { kind: "empty" };
  try {
    const saved: unknown = JSON.parse(raw);
    if (
      record(saved) &&
      (saved.version === 3 || saved.version === 4 || saved.version === 5) &&
      record(saved.state) &&
      Array.isArray(saved.state.offspring)
    ) {
      const extras = saved.state.round === 1 ? [] : EXTRA_LOCI.slice(0, 2);
      saved.state.extras = extras;
      for (const die of saved.state.offspring) {
        if (!record(die) || !record(die.genotype) || !record(die.phenotype))
          return { kind: "invalid" };
        if (saved.version === 3 && die.genotype.D === undefined) {
          die.genotype.D = "Dd";
          die.phenotype.bumpy = false;
        }
        for (const locus of EXTRA_LOCI) {
          if (!extras.includes(locus)) delete die.genotype[locus];
          else if (saved.version !== 5) die.genotype[locus] = locus + locus.toLowerCase();
        }
      }
      saved.version = 6;
    }
    return record(saved) && saved.version === 6 && validState(saved.state)
      ? { kind: "saved", game: saved as SavedGame }
      : { kind: "invalid" };
  } catch {
    return { kind: "invalid" };
  }
}
export function saveGame(state: GameState): boolean {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({ version: 6, state }));
    return true;
  } catch {
    return false;
  }
}
export function clearGame(): boolean {
  try {
    localStorage.removeItem(SAVE_KEY);
    return true;
  } catch {
    return false;
  }
}
