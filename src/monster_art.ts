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

type SpriteCrop = readonly [symbol: string, viewBox: string];
const TRAIT_ICON_ART: Record<Exclude<Locus, "A">, SpriteCrop> = {
  B: ["left-horn", "15 -1 49 51"],
  C: ["left-wing", "-4 26 53 77"],
  D: ["bumps", "32 86 65 26"],
  F: ["fleece-tuft", "0 0 24 24"],
  T: ["finish-gooey", "16 86 50 41"],
  H: ["boxing-glove", "-4 46 57 62"],
  I: ["ice-cube-icon", "0 0 24 24"],
  L: ["trait-L", "12 69 109 46"],
  N: ["trait-N", "15 19 96 65"],
  P: ["trait-P", "32 0 60 44"],
  Q: ["trait-Q", "33 58 93 46"],
  S: ["trait-S", "82 31 46 94"],
  X: ["trait-X", "93 6 35 37"],
  Y: ["trait-Y", "0 15 62 98"],
};
const OTHER_ICON_ART: Partial<Record<Outcome, SpriteCrop>> = {
  "standard-build": ["straight-arm", "0 0 24 24"],
  "crooked-limbs": ["trait-E", "0 72 46 56"],
  waxy: ["trait-T-waxy", "43 0 40 40"],
  "regular-eyes": ["face", "32 35 59 34"],
};
const ABSENT_FEATURES = new Set<Outcome>([
  "hornless",
  "wingless",
  "smooth",
  "bare",
  "plain",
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
 * Return a decorative hatchling portrait for any complete or partial
 * phenotype. Missing loci intentionally produce a neutral field-guide body,
 * which lets contract cards show just the traits required by the goal.
 */
export function portrait(phenotype: Partial<Phenotype>, className = "monster"): string {
  const color = phenotype.A === "green" ? "green" : phenotype.A === "purple" ? "purple" : "neutral";
  const finish = phenotype.T === "waxy" ? "waxy" : phenotype.T === "gooey" ? "gooey" : "";
  const icy = phenotype.I === "frosted";
  const pungent = phenotype.Y === "pungent";
  const spicy = phenotype.S === "spicy";
  const leafy = phenotype.L === "leafy";
  const prickly = phenotype.P === "prickly";
  const crooked = phenotype.H === "crooked-limbs";
  const glow = phenotype.X === "yellow-glow";

  const creature = [
    phenotype.C === "winged" ? use("wings") : "",
    pungent && !icy ? use("trait-Y") : "",
    prickly ? use(color === "neutral" ? "trait-P" : `trait-P-${color}`) : "",
    phenotype.B === "horned" ? use("horns") : "",
    crooked ? use("crooked-arm-roots") : "",
    use(`body-${color}`),
    phenotype.D === "bumpy" ? use("bumps") : "",
    phenotype.F === "fuzzy" ? use("trait-F") : "",
    leafy ? use("trait-L") : "",
    finish ? use(`trait-T-${finish}`) : "",
    leafy ? use(finish || prickly ? "leafy-shoulders" : "leafy-shoots") : "",
    finish === "gooey" ? use("finish-gooey") : "",
    spicy && !icy ? use("trait-S") : "",
    crooked ? use("trait-E") : "",
    phenotype.H === "hefty" ? use("trait-H") : "",
    phenotype.N === "wide-eyes" ? use("trait-N") : "",
    phenotype.Q === "quacking" ? use("trait-Q") : "",
  ].join("");
  const scene = icy
    ? [
        use("icy-back"),
        `<g transform="translate(8 12) scale(.83)">${creature}</g>`,
        use("trait-I"),
        pungent ? use("pungent-outside") : "",
        spicy ? use("spicy-outside") : "",
      ].join("")
    : creature;

  const viewBox = glow ? "-10 -10 148 148" : "0 0 128 128";
  const artwork = glow
    ? `${use("glow-aura")}<g filter="url(monsters.svg#glow-light)">${scene}</g>${use("trait-X")}`
    : scene;
  return `<svg class="${safeClassName(className)}" viewBox="${viewBox}" aria-hidden="true" focusable="false">${artwork}</svg>`;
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
