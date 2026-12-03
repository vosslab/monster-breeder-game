import {
  CONTRACTS,
  activeLoci,
  type CoreLocus,
  PAIRS,
  ROUNDS_PER_GAME,
  availablePairs,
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

export const SAVE_KEY = "monster-yahtzee.game";
export const SAVE_VERSION = 5;
export type SavedGame = { version: typeof SAVE_VERSION; state: GameState };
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
function genotype(value: unknown, loci: Locus[]): value is RoundGenotype {
  return (
    record(value) &&
    Object.keys(value).length === loci.length &&
    loci.every((locus) => gene(value[locus], locus))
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
function child(value: unknown, loci: Locus[]): value is Offspring {
  return (
    record(value) &&
    genotype(value.genotype, loci) &&
    phenotype(value.phenotype) &&
    typeof value.held === "boolean" &&
    value.phenotype.color === phenotypeFor(value.genotype).color &&
    value.phenotype.horns === phenotypeFor(value.genotype).horns &&
    value.phenotype.wings === phenotypeFor(value.genotype).wings &&
    value.phenotype.bumpy === phenotypeFor(value.genotype).bumpy
  );
}

function validResults(value: unknown): value is GameState["results"] {
  return (
    record(value) &&
    Object.entries(value).every(
      ([id, result]) =>
        CONTRACTS.some((contract) => contract.id === id) &&
        (result === "fulfilled" || result === "scratched"),
    )
  );
}

function phaseMatchesRound(state: GameState): boolean {
  const pending = CONTRACTS.filter((contract) => state.results[contract.id] === undefined);
  if ((state.phase === "game-over") !== (pending.length === 0)) return false;
  if (
    state.round !==
    (pending.length ? Math.min(...pending.map((contract) => contract.round)) : ROUNDS_PER_GAME)
  )
    return false;
  if (
    CONTRACTS.some(
      (contract) => contract.round > state.round && state.results[contract.id] !== undefined,
    )
  )
    return false;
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

function validState(value: unknown): value is GameState {
  if (
    !record(value) ||
    !integer(value.round) ||
    value.round < 1 ||
    value.round > ROUNDS_PER_GAME ||
    !integer(value.rollNumber) ||
    value.rollNumber > 3 ||
    !phase(value.phase) ||
    !validResults(value.results) ||
    !Array.isArray(value.offspring) ||
    !Array.isArray(value.opening) ||
    value.opening.length !== 2 ||
    new Set(value.opening).size !== 2 ||
    !value.opening.every((locus) => CORE_LOCI.includes(locus)) ||
    !Array.isArray(value.extras) ||
    value.extras.length !== (value.round === 1 || value.phase === "game-over" ? 0 : 1) ||
    new Set(value.extras).size !== value.extras.length ||
    !value.extras.every((locus) => EXTRA_LOCI.includes(locus)) ||
    !value.offspring.every((die) =>
      child(
        die,
        activeLoci(
          value.round as number,
          value.extras as ExtraLocus[],
          value.opening as CoreLocus[],
        ),
      ),
    )
  )
    return false;
  if (value.selectedPairId !== undefined && !PAIRS.some((pair) => pair.id === value.selectedPairId))
    return false;
  const state = value as GameState;
  return phaseMatchesRound(state);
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
    return record(saved) && saved.version === SAVE_VERSION && validState(saved.state)
      ? { kind: "saved", game: saved as SavedGame }
      : { kind: "invalid" };
  } catch {
    return { kind: "invalid" };
  }
}
export function saveGame(state: GameState): boolean {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({ version: SAVE_VERSION, state }));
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
