# Design decisions

<!-- VENDORED HEADER: START -->

Record each durable decision about how this code and repository are shaped, once it is settled, with
the reasoning a later reader needs. Guidance Neil Voss states belongs in
[HUMAN_GUIDANCE.md](HUMAN_GUIDANCE.md), dated history in `docs/CHANGELOG.md`, open discussion in
`docs/active_plans/decisions/`. [PROPAGATED HEADER - ENTRIES BELOW ARE YOURS]
<!-- VENDORED HEADER: END -->

### Equal round-family deals

**Decision.** Each round deals two, three, four, then five distinct families
from the full catalog. Every hatchling in that round inherits exactly that shared
set, and every family is equally eligible for each deal.

**Why.** The earlier core-and-extra split favored some families. A full
16-family clutch replaced that bias with visual clutter and made useful pattern
contracts implausible. A round roster preserves the intended progression while
letting any compatible families, including Quacky and Icy, combine.

**Consequence.** Saves record the four dealt rosters. A whole-phenotype contract
compares the active outcomes in its clutch. The renderer receives a partial
phenotype and treats unselected families as absent.

**Owner.** `src/genetics.ts`, `src/game.ts`, and `src/save.ts`.

### Finish and Build dominance

**Decision.** Finish outcomes follow the dominance order plain, waxy, then
gooey. Build outcomes follow the order standard, crooked limbs, then hefty.

**Why.** Waxy and gooey depict incompatible surfaces. Crooked limbs and hefty
depict competing limb shapes. One gene per family lets inheritance choose which
artwork to show.

**Consequence.** A hatchling expresses one finish or build outcome per selected
family. Mixed parents can produce all three outcomes in each family.

**Owner.** `src/genetics.ts` and `src/game.ts`.

### Shared portrait renderer

**Decision.** Game cards and the phenotype atlas compose the same external SVG
sprite through one pure portrait renderer.

**Why.** Player-visible art and reference art stay synchronized as traits
change.

**Consequence.** Trait SVG IDs are an integration contract and need structural
coverage when changed.

**Owner.** `src/monster_art.ts` and `src/monsters.svg`.

### Immediate contract scoring

**Decision.** A completed contract is scoreable after every hatch. Scratching
an unfinished contract is available on the third hatch.

**Why.** A completed Full House must have a visible way to collect its points,
regardless of the opening challenge's current match count.

**Consequence.** The opening challenge is a normal round-one contract. The
scorecard distinguishes scoreable, waiting, and scratchable rows.

**Owner.** `src/game.ts` and `src/main.ts`.

### Pre-production save cutover

**Decision.** Version 9 saves store the four round-family deals, partial
offspring genotypes, and turn state. Version 8 saves resume if they pass the
current validation.

**Why.** The Limbs and Build merge changes how some older rosters and offspring
genotypes are interpreted.

**Consequence.** Version 9 writes to a separate storage key to preserve older
snapshots. The browser announces a fresh game when a snapshot is incompatible.

**Owner.** `src/save.ts`.

Write each decision as a level-three heading with these four fields. `Owner` names the
authoritative code or contract document, rather than a person.

```markdown
### <decision title>

**Decision.** <the durable direction>

**Why.** <the reason it was chosen>

**Consequence.** <the constraint a future change preserves>

**Owner.** <the authoritative code or contract doc>
```
