export const TRAIT_CATALOG = {
  A: { label: "Body color", alleles: ["A", "a"], outcomes: ["purple", "green"] },
  B: { label: "Horns", alleles: ["B", "b"], outcomes: ["horned", "hornless"] },
  C: { label: "Wings", alleles: ["C", "c"], outcomes: ["winged", "wingless"] },
  D: { label: "Skin texture", alleles: ["D", "d"], outcomes: ["smooth", "bumpy"] },
  E: { label: "Limbs", alleles: ["E", "e"], outcomes: ["straight-limbs", "crooked-limbs"] },
  F: { label: "Coat", alleles: ["F", "f"], outcomes: ["bare", "fuzzy"] },
  T: { label: "Finish", alleles: ["T", "w", "g"], outcomes: ["plain", "waxy", "gooey"] },
  H: { label: "Build", alleles: ["H", "h"], outcomes: ["light", "hefty"] },
  I: { label: "Frost", alleles: ["I", "i"], outcomes: ["unfrosted", "frosted"] },
  L: { label: "Markings", alleles: ["L", "l"], outcomes: ["unmarked", "leafy"] },
  N: { label: "Eyes", alleles: ["N", "n"], outcomes: ["regular-eyes", "wide-eyes"] },
  P: { label: "Prickles", alleles: ["P", "p"], outcomes: ["unprickly", "prickly"] },
  Q: { label: "Voice", alleles: ["Q", "q"], outcomes: ["quiet", "quacking"] },
  S: { label: "Heat", alleles: ["S", "s"], outcomes: ["mild", "spicy"] },
  X: { label: "Glow", alleles: ["X", "x"], outcomes: ["unlit", "yellow-glow"] },
  Y: { label: "Odor", alleles: ["Y", "y"], outcomes: ["unscented", "pungent"] },
} as const;

export type Locus = keyof typeof TRAIT_CATALOG;
type Catalog = typeof TRAIT_CATALOG;
type AlleleFor<L extends Locus> = Catalog[L]["alleles"][number];
type OutcomeFor<L extends Locus> = Catalog[L]["outcomes"][number];
export type Allele = AlleleFor<Locus>;
export type Outcome = OutcomeFor<Locus>;
export type GeneGenotype<L extends Locus = Locus> = readonly [AlleleFor<L>, AlleleFor<L>];
export type Genotype = { [L in Locus]: GeneGenotype<L> };
export type RoundGenotype = Partial<Genotype>;
export type Phenotype = { [L in Locus]: OutcomeFor<L> };

function catalogLoci(): readonly Locus[] {
  // Object-key enumeration preserves this literal catalog's declared order.
  return Object.keys(TRAIT_CATALOG) as Locus[];
}

export const LOCI: readonly Locus[] = catalogLoci();

export const OUTCOME_LABELS: Record<Outcome, string> = {
  purple: "Purple",
  green: "Green",
  horned: "Horned",
  hornless: "Hornless",
  winged: "Winged",
  wingless: "Wingless",
  smooth: "Smooth",
  bumpy: "Bumpy",
  "straight-limbs": "Straight limbs",
  "crooked-limbs": "Crooked limbs",
  bare: "Bare",
  fuzzy: "Fuzzy",
  plain: "Plain",
  waxy: "Waxy",
  gooey: "Gooey",
  light: "Light",
  hefty: "Hefty",
  unfrosted: "Unfrosted",
  frosted: "Icy",
  unmarked: "Unmarked",
  leafy: "Leafy",
  "regular-eyes": "Regular eyes",
  "wide-eyes": "Wide eyes",
  unprickly: "Unprickly",
  prickly: "Prickly",
  quiet: "Quiet",
  quacking: "Quacky",
  mild: "Mild",
  spicy: "Spicy",
  unlit: "Unlit",
  "yellow-glow": "Yellow glow",
  unscented: "Unscented",
  pungent: "Pungent",
};

export function geneLabel(locus: Locus): string {
  return `${locus}: ${TRAIT_CATALOG[locus].label}`;
}

export function phenotypeLabel(locus: Locus, outcome: Outcome): string {
  return `${locus}: ${OUTCOME_LABELS[outcome]}`;
}

export type PunnettCell<L extends Locus = Locus> = {
  column: number;
  genotype: GeneGenotype<L>;
  outcome: OutcomeFor<L>;
  row: number;
};
export type PunnettBoard<L extends Locus = Locus> = {
  cells: PunnettCell<L>[];
  columns: AlleleFor<L>[];
  locus: L;
  rows: AlleleFor<L>[];
};

function catalogFor<L extends Locus>(locus: L): Catalog[L] {
  return TRAIT_CATALOG[locus];
}
function alleleIndex<L extends Locus>(locus: L, allele: AlleleFor<L>): number {
  const alleles = catalogFor(locus).alleles as readonly AlleleFor<L>[];
  const index = alleles.indexOf(allele);
  if (index < 0) throw new Error(`Invalid allele ${allele} for ${locus}.`);
  return index;
}
function canonicalPair<L extends Locus>(
  locus: L,
  first: AlleleFor<L>,
  second: AlleleFor<L>,
): GeneGenotype<L> {
  const pair =
    alleleIndex(locus, first) <= alleleIndex(locus, second) ? [first, second] : [second, first];
  // Both values passed the locus-specific allele lookup; this contains the tuple adapter.
  return pair as unknown as GeneGenotype<L>;
}
function outcomeForPair<L extends Locus>(locus: L, genotype: GeneGenotype<L>): OutcomeFor<L> {
  const outcomeIndex = Math.min(alleleIndex(locus, genotype[0]), alleleIndex(locus, genotype[1]));
  const outcome = catalogFor(locus).outcomes[outcomeIndex];
  if (outcome === undefined) throw new Error(`Missing outcome for ${locus}.`);
  return outcome as OutcomeFor<L>;
}
function hasAllele<L extends Locus>(locus: L, value: unknown): value is AlleleFor<L> {
  const alleles: readonly string[] = catalogFor(locus).alleles;
  return typeof value === "string" && alleles.includes(value);
}
function setPhenotype<L extends Locus>(
  phenotype: Partial<Phenotype>,
  locus: L,
  outcome: OutcomeFor<L>,
): void {
  // This is the mapped-record adapter used while iterating dynamic catalog keys.
  const outcomes = phenotype as Record<Locus, Outcome>;
  outcomes[locus] = outcome;
}
function setGenotype<L extends Locus>(
  genotype: RoundGenotype,
  locus: L,
  pair: GeneGenotype<L>,
): void {
  // This is the mapped-record adapter used while iterating dynamic catalog keys.
  const pairs = genotype as Record<Locus, GeneGenotype>;
  pairs[locus] = pair;
}

export function allelePairLabel(genotype: GeneGenotype): string {
  return genotype.join("");
}
export function randomIndex(length: number, random: () => number): number {
  if (!Number.isSafeInteger(length) || length < 1)
    throw new Error("The random index length must be a positive safe integer.");
  const value = random();
  if (!Number.isFinite(value) || value < 0 || value >= 1)
    throw new Error("The random source must return a finite value from 0 up to 1.");
  return Math.floor(value * length);
}
export function phenotypeFor(genotype: Genotype): Phenotype;
export function phenotypeFor(genotype: RoundGenotype): Partial<Phenotype>;
export function phenotypeFor(genotype: RoundGenotype): Partial<Phenotype> {
  const phenotype: Partial<Phenotype> = {};
  for (const locus of LOCI) {
    const pair = genotype[locus];
    if (pair !== undefined) setPhenotype(phenotype, locus, outcomeForPair(locus, pair));
  }
  return phenotype;
}
export function createPunnettBoard<L extends Locus>(
  locus: L,
  left: Genotype,
  right: Genotype,
): PunnettBoard<L> {
  const rows = [...left[locus]];
  const columns = [...right[locus]];
  const cells: PunnettCell<L>[] = [];
  for (let row = 0; row < rows.length; row += 1)
    for (let column = 0; column < columns.length; column += 1) {
      const rowAllele = rows[row];
      const columnAllele = columns[column];
      if (rowAllele === undefined || columnAllele === undefined)
        throw new Error("Missing parent allele.");
      const genotype = canonicalPair(locus, rowAllele, columnAllele);
      cells.push({ column, genotype, outcome: outcomeForPair(locus, genotype), row });
    }
  return { cells, columns, locus, rows };
}
export function sampleGenotype(left: Genotype, right: Genotype, random: () => number): Genotype {
  return sampleRoundGenotype(left, right, LOCI, random) as Genotype;
}
export function sampleRoundGenotype(
  left: Genotype,
  right: Genotype,
  loci: readonly Locus[],
  random: () => number,
): RoundGenotype {
  const genotype: RoundGenotype = {};
  for (const locus of loci) {
    const board = createPunnettBoard(locus, left, right);
    const cell = board.cells[randomIndex(board.cells.length, random)];
    if (cell === undefined) throw new Error("Could not select a Punnett cell.");
    setGenotype(genotype, locus, cell.genotype);
  }
  return genotype;
}
export function isGenotype(value: unknown): value is Genotype {
  return isRoundGenotype(value, LOCI);
}
export function isRoundGenotype(value: unknown, loci: readonly Locus[]): value is RoundGenotype {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const candidate = value as Record<string, unknown>;
  const keys = Object.keys(candidate);
  if (
    new Set(loci).size !== loci.length ||
    keys.length !== loci.length ||
    !keys.every((key) => loci.includes(key as Locus))
  )
    return false;
  return loci.every((locus) => {
    const pair = candidate[locus];
    if (
      !Array.isArray(pair) ||
      pair.length !== 2 ||
      !hasAllele(locus, pair[0]) ||
      !hasAllele(locus, pair[1])
    )
      return false;
    return alleleIndex(locus, pair[0]) <= alleleIndex(locus, pair[1]);
  });
}
