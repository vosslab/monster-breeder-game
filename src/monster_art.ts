import { DICE_PER_ROUND, type ContractRule } from "./game";
import { TRAIT_CATALOG, type Locus, type Phenotype } from "./genetics";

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
  ["P", "prickly", "trait-P"],
  ["Q", "quacking", "trait-Q"],
  ["S", "spicy", "trait-S"],
  ["Y", "pungent", "trait-Y"],
];

function use(symbol: string): string {
  return `<use href="monsters.svg#${symbol}"></use>`;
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
  const finish = phenotype.T === "waxy" ? "waxy" : phenotype.T === "gooey" ? "gooey" : "";
  const overlays = OVERLAYS.filter(([locus, value]) => phenotype[locus] === value)
    .map(([, , symbol]) => use(symbol))
    .join("");
  const glowAura = phenotype.X === "yellow-glow" ? use("glow-aura") : "";
  const glowMarks = phenotype.X === "yellow-glow" ? use("trait-X") : "";
  const frost = phenotype.I === "frosted" ? use("trait-I") : "";

  return `<svg class="${safeClassName(className)}" viewBox="0 0 128 128" aria-hidden="true" focusable="false">${glowAura}${wings}${horns}${use(`body-${color}`)}${finish ? use(`trait-T-${finish}`) : ""}${overlays}${glowMarks}${frost}${finish ? use(`finish-${finish}`) : ""}</svg>`;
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
