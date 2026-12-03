import {
  activeLoci,
  availablePairs,
  CONTRACTS,
  DICE_PER_ROUND,
  getRound,
  ROUND_FAMILY_COUNTS,
  type GameState,
  type Offspring,
  type Results,
} from "./game";
import { createPunnettBoard, isRoundGenotype, LOCI } from "./genetics";

export const SAVE_VERSION = 9;
const LEGACY_SAVE_KEY = "monster-yahtzee.game";
const LEGACY_SAVE_VERSION = 8;
export const SAVE_KEY = `${LEGACY_SAVE_KEY}.v${SAVE_VERSION}`;

export type SavedGame = { version: typeof SAVE_VERSION; state: GameState };
export type LoadResult =
  | { kind: "empty" }
  | { kind: "invalid" }
  | { kind: "outdated" }
  | { kind: "unavailable" }
  | { kind: "saved"; game: SavedGame };

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasKeys(value: Record<string, unknown>, keys: readonly string[]): boolean {
  const valueKeys = Object.keys(value);
  return valueKeys.length === keys.length && keys.every((key) => key in value);
}

function validRoundLoci(value: unknown): boolean {
  if (!Array.isArray(value) || value.length !== ROUND_FAMILY_COUNTS.length) return false;
  return value.every((round, index) => {
    const expected = ROUND_FAMILY_COUNTS[index];
    return (
      Array.isArray(round) &&
      round.length === expected &&
      round.every(
        (locus) => typeof locus === "string" && LOCI.includes(locus as (typeof LOCI)[number]),
      ) &&
      new Set(round).size === round.length
    );
  });
}

function validResults(value: unknown): value is Results {
  if (!record(value)) return false;
  return Object.entries(value).every(
    ([id, result]) =>
      CONTRACTS.some((contract) => contract.id === id) &&
      (result === "fulfilled" || result === "scratched"),
  );
}

function validOffspring(value: unknown, state: GameState): value is Offspring {
  return (
    record(value) &&
    hasKeys(value, ["genotype", "held"]) &&
    isRoundGenotype(value.genotype, activeLoci(state)) &&
    typeof value.held === "boolean"
  );
}

function validTurn(value: unknown, state: GameState): boolean {
  if (!record(value)) return false;
  if (value.kind === "choosing" || value.kind === "round-complete" || value.kind === "finished")
    return hasKeys(value, ["kind"]);
  if (value.kind === "ready")
    return hasKeys(value, ["kind", "pairId"]) && typeof value.pairId === "string";
  if (value.kind !== "rolled") return false;
  return (
    hasKeys(value, ["kind", "pairId", "rollNumber", "offspring"]) &&
    typeof value.pairId === "string" &&
    (value.rollNumber === 1 || value.rollNumber === 2 || value.rollNumber === 3) &&
    Array.isArray(value.offspring) &&
    value.offspring.length === DICE_PER_ROUND &&
    value.offspring.every((offspring) => validOffspring(offspring, state))
  );
}

function resultsAreReachable(results: Results, round: number): boolean {
  return CONTRACTS.every(
    (contract) => contract.round <= round || results[contract.id] === undefined,
  );
}

function offspringAreReachable(state: GameState): boolean {
  const { turn } = state;
  if (turn.kind !== "rolled") return true;
  const pair = availablePairs(state).find(({ id }) => id === turn.pairId);
  if (!pair) return false;
  return activeLoci(state).every((locus) => {
    const inherited = createPunnettBoard(locus, pair.left, pair.right).cells.map(
      (cell) => cell.genotype,
    );
    return turn.offspring.every(({ genotype }) => {
      const offspringPair = genotype[locus];
      return (
        offspringPair !== undefined &&
        inherited.some(
          (candidate) => candidate[0] === offspringPair[0] && candidate[1] === offspringPair[1],
        )
      );
    });
  });
}

function validState(value: unknown): value is GameState {
  if (!record(value) || !hasKeys(value, ["roundLoci", "turn", "results"])) return false;
  if (!validRoundLoci(value.roundLoci) || !validResults(value.results)) return false;
  const state = value as GameState;
  const round = getRound(state);
  if (!resultsAreReachable(state.results, round) || !validTurn(state.turn, state)) return false;
  const complete = CONTRACTS.every((contract) => state.results[contract.id] !== undefined);
  if (complete !== (state.turn.kind === "finished")) return false;
  const { turn } = state;
  if (turn.kind === "round-complete")
    return (
      round > 1 &&
      CONTRACTS.every(
        (contract) => contract.round !== round || state.results[contract.id] === undefined,
      )
    );
  if (turn.kind === "ready") return availablePairs(state).some(({ id }) => id === turn.pairId);
  return offspringAreReachable(state);
}

function parsedLoad(raw: string): LoadResult {
  let saved: unknown;
  try {
    saved = JSON.parse(raw);
  } catch {
    return { kind: "invalid" };
  }
  if (
    !record(saved) ||
    typeof saved.version !== "number" ||
    !Number.isSafeInteger(saved.version) ||
    saved.version < 0
  )
    return { kind: "invalid" };
  if (saved.version !== SAVE_VERSION && saved.version !== LEGACY_SAVE_VERSION)
    return { kind: "outdated" };
  if (!hasKeys(saved, ["version", "state"]) || !validState(saved.state))
    return { kind: saved.version === SAVE_VERSION ? "invalid" : "outdated" };
  return { kind: "saved", game: { version: SAVE_VERSION, state: saved.state } };
}

export function loadGame(): LoadResult {
  let raw: string | null;
  try {
    raw = localStorage.getItem(SAVE_KEY) ?? localStorage.getItem(LEGACY_SAVE_KEY);
  } catch {
    return { kind: "unavailable" };
  }
  if (raw === null) return { kind: "empty" };
  return parsedLoad(raw);
}

export function saveGame(state: GameState): boolean {
  try {
    localStorage.setItem(
      SAVE_KEY,
      JSON.stringify({ version: SAVE_VERSION, state } satisfies SavedGame),
    );
    return true;
  } catch {
    return false;
  }
}
