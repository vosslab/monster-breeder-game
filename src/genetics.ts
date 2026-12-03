export type Allele = "A" | "a" | "B" | "b" | "C" | "c" | "D" | "d";
export type Locus = "A" | "B" | "C" | "D";
export type GeneGenotype =
  "AA" | "Aa" | "aa" | "BB" | "Bb" | "bb" | "CC" | "Cc" | "cc" | "DD" | "Dd" | "dd";
export type Genotype = Record<Locus, GeneGenotype>;
export type Phenotype = {
  color: "purple" | "green";
  horns: boolean;
  wings: boolean;
  bumpy: boolean;
};

export const LOCI: readonly Locus[] = ["A", "B", "C", "D"];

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

export function phenotypeFor(genotype: Genotype): Phenotype {
  return {
    color: genotype.A === "aa" ? "green" : "purple",
    horns: genotype.B !== "bb",
    wings: genotype.C !== "cc",
    bumpy: genotype.D === "dd",
  };
}

export function sampleGenotype(left: Genotype, right: Genotype, random: () => number): Genotype {
  const result = {} as Genotype;
  for (const locus of LOCI) {
    const value = random();
    if (value < 0 || value >= 1)
      throw new Error("The random source must return a value from 0 up to 1.");
    result[locus] = createPunnettBoard(locus, left[locus], right[locus]).cells[
      Math.floor(value * 4)
    ]!.genotype;
  }
  return result;
}

export function genotypeLabel(genotype: Genotype): string {
  return LOCI.map((locus) => genotype[locus]).join(" ");
}

export function boardsFor(left: Genotype, right: Genotype): PunnettBoard[] {
  return LOCI.map((locus) => createPunnettBoard(locus, left[locus], right[locus]));
}
