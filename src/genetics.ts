export const CORE_LOCI = ["A", "B", "C", "D"] as const;
export const EXTRA_TRAITS = {
  E: "Crooked limbs",
  F: "Fuzzy",
  G: "Gooey",
  H: "Hefty",
  I: "Frosted",
  J: "Jerky gait",
  K: "Curved back",
  L: "Leafy markings",
  M: "Squishy",
  N: "Wide eyes",
  O: "Slender build",
  P: "Prickly",
  Q: "Quacking",
  R: "Rust spots",
  S: "Spicy scent",
  T: "Wobbly gait",
  U: "Uneven markings",
  V: "Grooved",
  W: "Waxy",
  X: "Yellow glow",
  Y: "Pungent",
  Z: "Zippy",
} as const;
export type Locus = (typeof CORE_LOCI)[number] | keyof typeof EXTRA_TRAITS;
export type Allele = Locus | Lowercase<Locus>;
export type GeneGenotype = {
  [L in Locus]: `${L}${L}` | `${L}${Lowercase<L>}` | `${Lowercase<L>}${Lowercase<L>}`;
}[Locus];
export const EXTRA_LOCI = Object.keys(EXTRA_TRAITS) as (keyof typeof EXTRA_TRAITS)[];
export const LOCI = [...CORE_LOCI, ...EXTRA_LOCI];

export function genome(
  core: Pick<Genotype, (typeof CORE_LOCI)[number]>,
  extra: "mixed" | "dominant" | "recessive" = "mixed",
): Genotype {
  const result = { ...core } as Genotype;
  for (const locus of EXTRA_LOCI) {
    const lower = locus.toLowerCase();
    result[locus] = canonicalGenotype(
      locus,
      extra === "recessive" ? lower : locus,
      extra === "dominant" ? locus : lower,
    );
  }
  return result;
}

export type Genotype = Record<Locus, GeneGenotype>;
export type RoundGenotype = Pick<Genotype, (typeof CORE_LOCI)[number]> & Partial<Genotype>;
export type ExtraLocus = keyof typeof EXTRA_TRAITS;
export type Phenotype = {
  color: "purple" | "green";
  horns: boolean;
  wings: boolean;
  bumpy: boolean;
};

export type PunnettCell = { column: number; genotype: GeneGenotype; row: number };
export type PunnettBoard = {
  locus: Locus;
  cells: PunnettCell[];
  columns: string[];
  rows: string[];
};

export function allelesFor(genotype: GeneGenotype): [string, string] {
  return [genotype[0]!, genotype[1]!];
}

export function canonicalGenotype(locus: Locus, first: string, second: string): GeneGenotype {
  const dominant = locus;
  if (first === dominant && second === dominant) return `${dominant}${dominant}` as GeneGenotype;
  if (first !== second) return `${dominant}${dominant.toLowerCase()}` as GeneGenotype;
  return `${dominant.toLowerCase()}${dominant.toLowerCase()}` as GeneGenotype;
}

export function createPunnettBoard(
  locus: Locus,
  left: GeneGenotype,
  right: GeneGenotype,
): PunnettBoard {
  const rows = allelesFor(left);
  const columns = allelesFor(right);
  const cells: PunnettCell[] = [];
  rows.forEach((rowAllele, row) =>
    columns.forEach((columnAllele, column) => {
      cells.push({ column, genotype: canonicalGenotype(locus, rowAllele, columnAllele), row });
    }),
  );
  return { locus, cells, columns, rows };
}

export function phenotypeFor(genotype: RoundGenotype): Phenotype {
  return {
    color: genotype.A === "aa" ? "green" : "purple",
    horns: genotype.B !== "bb",
    wings: genotype.C !== "cc",
    bumpy: genotype.D === "dd",
  };
}

export function sampleGenotype(
  left: Genotype,
  right: Genotype,
  random: () => number,
  extras: readonly ExtraLocus[] = EXTRA_LOCI,
): RoundGenotype {
  const result = {} as RoundGenotype;
  for (const locus of [...CORE_LOCI, ...extras]) {
    const value = random();
    if (value < 0 || value >= 1)
      throw new Error("The random source must return a value from 0 up to 1.");
    result[locus] = createPunnettBoard(locus, left[locus], right[locus]).cells[
      Math.floor(value * 4)
    ]!.genotype;
  }
  return result;
}

export function genotypeLabel(genotype: RoundGenotype): string {
  return LOCI.map((locus) => genotype[locus])
    .filter(Boolean)
    .join(" ");
}

export function boardsFor(left: Genotype, right: Genotype): PunnettBoard[] {
  return LOCI.map((locus) => createPunnettBoard(locus, left[locus], right[locus]));
}
