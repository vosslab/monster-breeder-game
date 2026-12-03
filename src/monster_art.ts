import { DICE_PER_ROUND, type ContractRule, type Target } from "./game";
import { TRAIT_CATALOG, type Locus, type Outcome, type Phenotype } from "./genetics";

/**
 * Classes deliberately accepted by the renderer.  The artwork is emitted as
 * HTML, so callers cannot turn a styling convenience into an attribute
 * injection surface.
 */
const PORTRAIT_CLASSES = new Set([
  "monster",
  "monster monster-target",
  "monster monster-atlas",
  "monster monster-hatching",
]);

type VisibleTrait = keyof Phenotype;

const OVERLAYS: readonly [VisibleTrait, string, string][] = [
  ["D", "bumpy", "bumps"],
  ["E", "crooked-limbs", "trait-E"],
  ["F", "fuzzy", "trait-F"],
  ["H", "hefty", "trait-H"],
  ["L", "leafy", "trait-L"],
  ["N", "wide-eyes", "trait-N"],
  ["Q", "quacking", "trait-Q"],
  ["S", "spicy", "trait-S"],
  ["Y", "pungent", "trait-Y"],
];

type SpriteCrop = readonly [symbol: string, viewBox: string];
const TRAIT_ICON_ART: Record<Exclude<Locus, "A">, SpriteCrop> = {
  B: ["left-horn", "15 -1 49 51"],
  C: ["left-wing", "-4 26 53 77"],
  D: ["bumps", "32 86 65 26"],
  E: ["trait-E", "0 72 46 56"],
  F: ["fleece-tuft", "0 0 24 24"],
  T: ["finish-gooey", "5 75 65 48"],
  H: ["boxing-glove", "-4 46 57 62"],
  I: ["ice-cube-icon", "0 0 24 24"],
  L: ["trait-L", "12 69 109 46"],
  N: ["trait-N", "15 19 96 65"],
  P: ["trait-P", "32 0 60 44"],
  Q: ["trait-Q", "32 51 81 39"],
  S: ["trait-S", "65 3 57 123"],
  X: ["trait-X", "81 69 37 40"],
  Y: ["trait-Y", "0 15 62 98"],
};
const OTHER_ICON_ART: Partial<Record<Outcome, SpriteCrop>> = {
  waxy: ["finish-waxy", "89 19 40 62"],
  "regular-eyes": ["face", "32 35 59 34"],
  "straight-limbs": ["straight-arm", "0 0 24 24"],
};
const ABSENT_FEATURES = new Set<Outcome>([
  "hornless",
  "wingless",
  "smooth",
  "bare",
  "plain",
  "light",
  "unfrosted",
  "unmarked",
  "unprickly",
  "quiet",
  "mild",
  "unlit",
  "unscented",
]);

function use(symbol: string): string {
  return `<use href="monsters.svg#${symbol}"></use>`;
}

export function traitIcon({ locus, outcome }: Target): string {
  let art: string;
  if (locus === "A") {
    const fill = outcome === "green" ? "#78ba69" : "#a76bd3";
    art = `<circle cx="12" cy="12" r="9" fill="${fill}" stroke="#36263e" stroke-width="2"/>`;
  } else {
    const [symbol, viewBox] = OTHER_ICON_ART[outcome] ?? TRAIT_ICON_ART[locus];
    art = `<svg x="1" y="1" width="22" height="22" viewBox="${viewBox}"><use href="monsters.svg#${symbol}" width="128" height="128"/></svg>`;
    if (ABSENT_FEATURES.has(outcome)) {
      art += `<path d="M4 20L20 4" stroke="#fff9f0" stroke-width="4" stroke-linecap="round"/>
        <path d="M4 20L20 4" stroke="#392a42" stroke-width="2" stroke-linecap="round"/>`;
    }
  }
  return `<svg class="trait-icon" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${art}</svg>`;
}

function safeClassName(className: string): string {
  return PORTRAIT_CLASSES.has(className) ? className : "monster";
}

/**
 * Return a decorative 128-unit hatchling portrait for any complete or partial
 * phenotype. Missing loci intentionally produce a neutral field-guide body,
 * which lets contract cards show just the traits required by the goal.
 */
export function portrait(phenotype: Partial<Phenotype>, className = "monster"): string {
  const color = phenotype.A === "green" ? "green" : phenotype.A === "purple" ? "purple" : "neutral";
  const horns = phenotype.B === "horned" ? use("horns") : "";
  const wings = phenotype.C === "winged" ? use("wings") : "";
  const prickles =
    phenotype.P === "prickly" ? use(color === "neutral" ? "trait-P" : `trait-P-${color}`) : "";
  const finish = phenotype.T === "waxy" ? "waxy" : phenotype.T === "gooey" ? "gooey" : "";
  const overlays = OVERLAYS.filter(([locus, value]) => phenotype[locus] === value)
    .map(([, , symbol]) => use(symbol))
    .join("");
  const glowAura = phenotype.X === "yellow-glow" ? use("glow-aura") : "";
  const glowMarks = phenotype.X === "yellow-glow" ? use("trait-X") : "";
  const frost = phenotype.I === "frosted" ? use("trait-I") : "";

  return `<svg class="${safeClassName(className)}" viewBox="0 0 128 128" aria-hidden="true" focusable="false">${glowAura}${wings}${prickles}${horns}${use(`body-${color}`)}${finish ? use(`trait-T-${finish}`) : ""}${overlays}${glowMarks}${frost}${finish ? use(`finish-${finish}`) : ""}</svg>`;
}

function examplePortrait(loci: readonly Locus[], alternateTraits: readonly number[] = []): string {
  const phenotype = Object.fromEntries(
    loci.map((locus, index) => {
      const outcomes = TRAIT_CATALOG[locus].outcomes;
      const alternate = alternateTraits.includes(index);
      return [locus, outcomes[alternate ? outcomes.length - 1 : 0]] as const;
    }),
  );
  return portrait(phenotype);
}

export function contractArtwork(rule: ContractRule, loci: readonly Locus[]): string {
  let monsters: string;
  switch (rule.kind) {
    case "all":
      monsters = portrait({ [rule.target.locus]: rule.target.outcome }).repeat(DICE_PER_ROUND);
      break;
    case "match":
    case "traits":
      monsters = portrait(
        Object.fromEntries(rule.targets.map(({ locus, outcome }) => [locus, outcome])),
      ).repeat(rule.kind === "match" ? rule.needed : 1);
      break;
    case "full-house":
      monsters = `<span class="contract-group">${examplePortrait(loci).repeat(3)}</span>
        <span class="contract-group">${examplePortrait(loci, [0, 1]).repeat(2)}</span>`;
      break;
    case "monster-zoo":
      monsters = [[], [0], [1], [2], [0, 1, 2]]
        .map((variant) => examplePortrait(loci, variant))
        .join("");
      break;
    case "identical-quintuplets":
      monsters = examplePortrait(loci, [0, 1, 2]).repeat(DICE_PER_ROUND);
      break;
  }
  return `<div class="contract-art" aria-hidden="true">${monsters}</div>`;
}
