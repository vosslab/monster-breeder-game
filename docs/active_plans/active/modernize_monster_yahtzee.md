# Plan: Modernize Monster Yahtzee

## Context

Monster Yahtzee has passing model and browser checks, browser saves, editable SVG hatchlings, and a four-round scorecard. Its core/extra split limits surprise because each turn activates only two to five loci. The browser rebuilds its game root after actions, losing focus, allowing a no-op all-held reroll, and nesting main landmarks.

The project is pre-production. Prototype saves can be replaced rather than migrated.

The [course correction](#course-correction) records the follow-up trait model,
scoring rules, and verification.

## Objectives

- Make each round deal an equal-chance roster from the complete trait catalog and express compatible traits together.
- Model Waxy and Gooey as mutually exclusive outcomes of one trait family.
- Preserve meaningful parent choices and attainable contracts.
- Deliver accessible, readable field-guide presentation and reproducible art evidence.
- Complete implementation and verification without human-dependent gates.

## Design philosophy

Prefer one equal family pool over core and extra categories. A round roster is
the game contract, rather than a presentation exception. Deterministic model
fixtures establish roster fairness and legal scoring, then browser playthroughs
and rendered-art review establish player-facing behavior.

## Scope

- Replace core and extra loci with one complete typed catalog and a pre-dealt round roster.
- Add finish locus T with Plain, Waxy, and Gooey outcomes.
- Rebuild pair odds, opening goals, score comparisons, saves, portraits, and UI around active round phenotypes.
- Refresh responsive layout, local typography, color roles, focus continuity, and motion.
- Generate a phenotype atlas from the production renderer.

## Non-goals

- Do not add accounts, networking, cloud saves, collectibles, or replay.
- Do not change five offspring, three rolls, four scorecard rounds, named contracts, or rewards.
- Do not preserve version 7 and earlier save compatibility.
- Do not add runtime dependencies or publish Pages.

## Current state summary

Observations before modernization:

- src/genetics.ts separates four core loci from thirteen extra loci, and phenotypeFor derives only four visible outcomes.
- src/game.ts samples activeLoci, persists rotating extras, and increments a roll when all five monsters are held.
- src/main.ts replaces the gameplay root, dropping focus. Persistent main#game contains generated nested main.
- TypeScript, Node tests, and Chromium, Firefox, and WebKit Playwright runs passed before this plan.

Current decisions:

- Each round samples a distinct two-, three-, four-, or five-family roster from the equal catalog.
- Whole-phenotype contracts compare the round's expressed outcome vector.
- The unified locus keys are A, B, C, D, E, F, T, H, I, L, N, P, Q, S, X, and Y. The T locus carries T, w, and g alleles, with plain over waxy over gooey phenotype dominance.
- Parent offers use three stable crosses for the active round roster.
- Version 8 replaces prototype snapshots with a fresh game.

## Architecture boundaries and ownership

### Mapping (milestones -> components)

| Milestone | Component                     | Review boundary                                 |
| --------- | ----------------------------- | ----------------------------------------------- |
| M1-M2     | Trait catalog and inheritance | Typed loci, alleles, phenotype truth            |
| M3-M5     | Rules and saves               | Pair odds, legal actions, scoring, storage      |
| M6-M8     | Renderer and SVG              | Renderer-to-sprite ID contract and readability  |
| M9-M10    | Browser interface             | Semantics, focus, responsive and theme behavior |
| M11-M12   | Evidence and integration      | Reproducibility, build artifact, player route   |

### File scope

| File or directory                                             | Intended change                                                   | Canonical source, for generated output                              |
| ------------------------------------------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------- |
| src/genetics.ts                                               | Catalog, locus-specific genotypes, sampling, phenotype derivation | Trait and genotype source                                           |
| src/game.ts                                                   | Pairs, goals, legal actions, scoring, turn transitions            | Game-rule source                                                    |
| src/save.ts                                                   | Version 7 validation and obsolete-save recovery                   | Browser save boundary                                               |
| src/monster_art.ts                                            | Pure complete-phenotype SVG composition                           | Browser portrait and atlas source                                   |
| src/main.ts, src/index.html, src/style.css                    | Stable semantic controls and presentation                         | Pages UI source                                                     |
| src/monsters.svg                                              | Editable symbols and stable renderer IDs                          | Authored sprite copied by build                                     |
| src/fonts/atkinson_hyperlegible_next.woff2, src/fonts/OFL.txt | Atkinson Hyperlegible Next and SIL OFL                            | Upstream font release                                               |
| devel/, docs/screenshots/                                     | Atlas generator and generated atlas                               | Production renderer                                                 |
| docs/PALETTE_CONTRAST_AUDIT.md                                | Current semantic color-pair evidence for light and dark schemes   | Measured rendered foreground/background role pairs from current CSS |
| build_github_pages.sh, dist/                                  | Build contract and publishable Pages artifact                     | Source bundle and copied assets from src/                           |
| tests/                                                        | Model, save, SVG-contract, and browser routes                     | Durable behavior contracts                                          |
| README.md, docs/CHANGELOG.md, docs/DESIGN_DECISIONS.md        | Explanation and close-out                                         | Verified product behavior                                           |
| docs/active_plans/active/monster-breeder-mvp.md               | Retained prototype record with a superseded marker                | This active modernization plan                                      |

## Milestone plan

| M   | Title                 | Summary                                         | Goal                                             | Status    |
| --- | --------------------- | ----------------------------------------------- | ------------------------------------------------ | --------- |
| M1  | Trait catalog         | Define inherited families and finish outcomes.  | Every visual trait has one typed owner.          | Verified. |
| M2  | Complete inheritance  | Sample and derive full phenotypes.              | First hatch can express compatible combinations. | Verified. |
| M3  | Parent profiles       | Offer three stable crosses.                     | Parent choice changes odds.                      | Verified. |
| M4  | Opening goals         | Draw feasible two-family targets.               | Every family can be an opening target.           | Verified. |
| M5  | Turns and saves       | Replace invalid transitions and v6 persistence. | Legal moves and reloads remain playable.         | Verified. |
| M6  | Portrait renderer     | Compose phenotypes outside browser UI.          | Browser and atlas use one renderer.              | Verified. |
| M7  | Shared sprite         | Update hatchling construction and symbols.      | Common traits read at card scale.                | Verified. |
| M8  | Dense combinations    | Resolve overlays and finish art.                | Scored traits remain visible together.           | Verified. |
| M9  | Accessible route      | Keep browser controls stable.                   | Keyboard play preserves focus and status.        | Verified. |
| M10 | Responsive theme      | Apply layout, type, palette, and motion.        | Game works at supported widths and preferences.  | Verified. |
| M11 | Atlas evidence        | Generate and validate portrait combinations.    | Sprite breakage is detected before release.      | Verified. |
| M12 | Integration close-out | Build, review, and document work.               | Verified artifact satisfies this plan.           | Verified. |

### Trait catalog

- Milestone ID: M1.

- Depends on: none.
- Deliverables: typed metadata for all sixteen loci, projected phenotype outcomes, and exclusive T outcome rules.
- Workstreams: genetics contract.
- Entry criteria: current catalog and SVG IDs inventoried.
- Exit criteria: TypeScript accepts only locus-specific allele pairs, and tests prove w and g cannot coexpress.
- Parallel-plan ready: yes. M6 may define the renderer API after this catalog lands.

### Complete inheritance

- Milestone ID: M2.

- Depends on: M1, because sampling and phenotype calculation consume the catalog.
- Deliverables: bounded random draw helper, complete offspring genotype, canonical phenotype projection.
- Workstreams: genetics and model tests.
- Entry criteria: M1 catalog and outcome IDs accepted.
- Exit criteria: fixtures prove compatible traits express on first roll, held genotypes survive rerolls, and invalid draws fail before indexing.
- Parallel-plan ready: no. M3-M5 share the resulting game contract.

### Parent profiles

- Milestone ID: M3.

- Depends on: M2, because pair construction and odds use full genotypes.
- Deliverables: the three stable crosses, probability helpers, and pair descriptions.
- Workstreams: rules and contract tests.
- Entry criteria: M2 checks pass.
- Exit criteria: fixtures demonstrate distinct target odds and retain a two-phenotype route for Full House and Identical Quintuplets.
- Parallel-plan ready: yes. M4 and M5 proceed after shared APIs settle.

### Opening goals

- Milestone ID: M4.

- Depends on: M3, because goals pair with offered-cross odds.
- Deliverables: distinct-family target draw and target matching.
- Workstreams: game rules and opening tests.
- Entry criteria: M3 pair tests pass.
- Exit criteria: deterministic enumeration confirms each family appears in eligible goals and every selected goal has an offered chance from 25% through 56.25%.
- Parallel-plan ready: yes. Isolated from M5 after game APIs settle.

### Turns and saves

- Milestone ID: M5.

- Depends on: M2 and M3, because state contains full genotypes and pairs.
- Deliverables: discriminated turn state, active-roster action queries, whole-active-phenotype scoring, v8 validator, obsolete-save replacement, and one-write reset.
- Workstreams: rules, persistence, and Node tests.
- Entry criteria: M2 and M3 tests pass.
- Exit criteria: all-held reroll is unavailable, earned contracts score in deterministic fixtures, and v8, obsolete, malformed, and unavailable storage follow the declared contract.
- Parallel-plan ready: yes. M6-M8 do not mutate game state; M9 waits for action queries.

### Portrait renderer

- Milestone ID: M6.

- Depends on: M1 and M2, because its input is the catalog phenotype.
- Deliverables: pure monster_art.ts composition API and complete visible-trait labels.
- Workstreams: renderer and contract tests.
- Entry criteria: catalog names and phenotype output are stable.
- Exit criteria: renderer has no browser-global dependency, emits valid same-origin SVG references, and supports simple and dense fixtures.
- Parallel-plan ready: yes. M7 and M9 consume the signature without shared files.

### Shared sprite

- Milestone ID: M7.

- Depends on: M6, because symbols satisfy declared IDs and draw order.
- Deliverables: refreshed body, face, appendage, coat, and finish symbols.
- Workstreams: SVG and structural checks.
- Entry criteria: M6 test identifies required IDs.
- Exit criteria: XML parses, IDs are unique, references resolve, and independent rendered review recognizes primary outcomes at 44, 80, and 112 pixels.
- Parallel-plan ready: no. M8 changes the same sprite.

### Dense combinations

- Milestone ID: M8.

- Depends on: M7, because overlays use shared geometry.
- Deliverables: compatible overlay symbols, composition order, and dense-state transforms.
- Workstreams: SVG and browser render evidence.
- Entry criteria: M7 structural and actual-size review accepts base symbols.
- Exit criteria: representative dense combinations retain an identifying cue for every scored trait, and finish outcomes remain exclusive.
- Parallel-plan ready: yes. M9 integrates complete renderer while M11 prepares generation.

### Accessible browser route

- Milestone ID: M9.

- Depends on: M5 and M6, because rendering uses legal state and portraits.
- Deliverables: one main landmark, stable controls, native parent radios, hold buttons, details, reset dialog, status region, and intentional focus destinations.
- Workstreams: browser behavior and Playwright coverage.
- Entry criteria: M5 action queries and M6 renderer exported.
- Exit criteria: keyboard and pointer routes select, roll, hold, release, score, reload, and reset with successor focus and concise status.
- Parallel-plan ready: no. M10 shares UI integration.

### Responsive theme

- Milestone ID: M10.

- Depends on: M9, because CSS targets final semantic structure.
- Deliverables: field-guide system, local font and OFL, contrast-audited palette, wrapping hatchling grid, and no-preference motion.
- Workstreams: CSS, font assets, contrast audit, viewport checks.
- Entry criteria: M9 semantic route passes.
- Exit criteria: captures and style checks pass at 320, 390, 840, and 1280 CSS pixels in both
  schemes, with no page overflow, 5.5:1 in-scope text contrast, and reduced-motion static hatching.
  At 320 CSS pixels with the root font size set to 200% and the bundled font blocked, the parent
  selection, inheritance comparison, and first hatch remain usable without horizontal page overflow.
- Parallel-plan ready: yes. M11 can generate atlas from M8 independently.

### Atlas evidence

- Milestone ID: M11.

- Depends on: M3, M6, and M8, because generation covers live possibilities through final renderer.
- Deliverables: generator, generated atlas, XML/reference validation, and asset-copy check.
- Workstreams: maintainer generator and evidence.
- Entry criteria: M8 sprite and M6 renderer checks pass.
- Exit criteria: clean generation is reproducible, sprite fragments resolve, and independent review finds simple and dense portraits legible at card scale.
- Parallel-plan ready: yes. Only generated evidence overlaps documentation close-out.

### Integration close-out

- Milestone ID: M12.

- Depends on: M5, M10, and M11, because it composes model, browser, and art.
- Deliverables: rebuilt dist, documentation, changelog, and review evidence.
- Workstreams: integration and documentation.
- Entry criteria: prior milestone exits and change-focused reviews pass.
- Exit criteria: `check_codebase.sh`, `build_github_pages.sh`, the repository pytest suite, and
  all-browser Playwright pass. A fresh independent agent review accepts plan coverage and the built
  assets match their sources.
- Parallel-plan ready: no. Final acceptance composes all workstreams.

#### Verification evidence

- `check_codebase.sh` passed TypeScript, lint, formatting, and 22 Node tests.
  `build_github_pages.sh` passed, and the repository pytest suite passed all 924 tests.
- Playwright passed five cases in each of Chromium, Firefox, and WebKit for 15 total runs.
  The reflow case confirms a 32 CSS pixel root font size with the bundled font blocked at a
  320 CSS pixel viewport. A separate Chromium probe confirmed reflow under browser zoom.
- The independent integration recheck accepted the plan coverage after verifying the goal-match
  label and stable held cards.
- Source and built copies of the HTML, CSS, sprite, font, and font license matched byte for byte.
  A local HTTP server returned the built HTML, JavaScript, CSS, SVG, font, and license unchanged.
- Two render runs produced the same 1,500 x 2,223
  [monster-contact-sheet.webp](../../screenshots/monster-contact-sheet.webp). Its SHA-256 is
  `940b25ed05b976aacd6efdbf5f1677f43f9e2ba9dec3e1df989a9836d49b21a8`.
- The [PALETTE_CONTRAST_AUDIT.md](../../PALETTE_CONTRAST_AUDIT.md) records 58 passing rendered
  color pairs across the light and dark schemes.

## Test and verification strategy

- Retain permanent tests only for stable inheritance, action, save, SVG-ID, and player-route contracts. Put exploratory probes in ignored tests/_temp/.
- Run check_codebase.sh after model, save, renderer, and test changes. A failure returns to the owning milestone.
- Run build_github_pages.sh before browser or generated-art acceptance. Verify source-to-dist SVG and font assets; retain the generated atlas under docs/screenshots/. Default handoff is the local Pages build only.
- Run `source source_me.sh && python3 -m pytest tests/` after building for integration close-out.
- Run `source source_me.sh && bash run_playwright_tests.sh --build --browser=all --workers=2` after
  M9 and M10. Cover compact-width reflow with enlarged text and the font asset unavailable.
  Failed controls, focus, reflow, or themes return to their UI owner.
- Parse SVG and inspect captures for opening, mixed clutch, dense clutch, later scorecard, and final score. Independent review routes supported readability findings to M7, M8, or M10.
- Generate [PALETTE_CONTRAST_AUDIT.md](../../PALETTE_CONTRAST_AUDIT.md) from current colors.
  A failed pair blocks M10 until corrected and re-audited.

## Migration and compatibility policy

Version 8 is a clean break. `loadGame` identifies a version 7 or older snapshot as outdated and
returns an explicit fallback result. The browser begins a fresh game and performs its normal single
snapshot write when storage is available. It does not invent a round roster for an older save.
Malformed or unreachable v8 data follows the same fresh-game recovery. Storage-unavailable sessions
remain playable without persistence.

## Risk register

| Risk                                                              | Impact                                                    | Trigger                                                                                        | Owner                 | Mitigation                                                                                                                                                                           |
| ----------------------------------------------------------------- | --------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Dense art hides a scored cue                                      | Players make poor holds                                   | Review cannot identify a trait                                                                 | SVG owner             | Adjust order or geometry and re-render.                                                                                                                                              |
| Whole phenotypes make contracts rare                              | Scorecard loses fair choices                              | No focused route in fixtures                                                                   | Rules owner           | Tune pair profiles while retaining full inheritance.                                                                                                                                 |
| State and saves drift                                             | Illegal controls or bad restores                          | Reachable state fails reload                                                                   | Rules and save owners | Share turn contract and test every phase.                                                                                                                                            |
| Asset copy breaks Pages                                           | Portrait or font disappears                               | Built dist lacks reference                                                                     | Build owner           | Extend source-to-dist assertion before review.                                                                                                                                       |
| Plan implementation drifts                                        | Required behavior omitted                                 | Integration review finds a gap                                                                 | Manager               | Return finding to its milestone before closure.                                                                                                                                      |
| Work expands beyond the approved catalog, contracts, or scorecard | Unverified features delay the playable refresh            | A task proposes a new locus, scoring rule, persistence feature, account, or network dependency | Manager               | Keep this plan's approved scope as the acceptance boundary and record future work separately.                                                                                        |
| Dependent work integrates before its upstream contract settles    | Browser, save, and atlas work diverge or must be repeated | A downstream task needs a changing API or a focused prerequisite check fails                   | Manager               | Follow M1-M2 catalog and model, M3-M5 rules and saves, M6-M8 renderer and sprite, M9-M10 interface, then M11-M12 evidence and integration; return affected work to its prerequisite. |

## Rollout and release checklist

- [x] Run model, save, renderer, and browser checks from a clean build.
- [x] Generate and inspect the atlas from current sources.
- [x] Rebuild `dist/` and verify static references over HTTP.
- [x] Record verified changes in [CHANGELOG.md](../../CHANGELOG.md).
- [x] Prepare the local Pages build and test evidence for handoff.

## Documentation close-out requirements

- This plan records milestone status and release evidence.
- [CHANGELOG.md](../../CHANGELOG.md) records unified inheritance, the presentation refresh, the
  save reset, and the atlas.
- [monster-breeder-mvp.md](monster-breeder-mvp.md) records its supersession. M12 retains the
  modernization evidence.
- No plan-specific checks remain under `tests/_temp/`.
- [README.md](../../../README.md) and [DESIGN_DECISIONS.md](../../DESIGN_DECISIONS.md) explain
  equal round rosters, parent selection, immediate scoring, the local reset, and the atlas source.

## Open questions and decisions needed

- Manager/subagent decision procedure:
  - Decision owner or dedicated class: the manager owns trade-offs within this approved plan.
  - Evidence and decision rule: choose the smallest design meeting trait, odds, and visible-cue exits. Escalate only a product change beyond approved catalog, contracts, or score.

## Course correction

The initial implementation put all 16 families on every hatchling and required
the opening challenge to be resolved before Full House could score. The game now
deals a shared roster of two, three, four, then five distinct families for the
four rounds. Each family has an equal chance to be selected. All earned contracts
are collectible after any hatch. These rules supersede the earlier inheritance
and opening-flow decisions in M2 and M5. [Player rules](../../../README.md) and
[design decisions](../../DESIGN_DECISIONS.md) describe the updated model.

| Step | Goal                                     | Acceptance evidence                                                                                                                             |
| ---- | ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| C1   | Deal equal round rosters                 | Domain tests cover the 2/3/4/5 family draws, every family's eligibility, and combined Quacky and Icy.                                           |
| C2   | Collect earned contracts                 | The 320px browser replay collects a 65-point Full House after the first hatch while the opening goal is short and the clutch is fully held.     |
| C3   | Restore decision support                 | Browser checks cover visible traits, the round's Punnett choices, keyboard access, stable controls, 200% text reflow, and a complete scorecard. |
| C4   | Replace persistence and update the atlas | Version 8 restores exact rosters and rejects earlier saves. The reproducible atlas includes gameplay-sized 2/3/5-family samples.                |

### Hatch and score review

The agent assessment covered parent choice, the first hatch, and a fully held
clutch with a Full House and an unfinished opening goal. Scores run from 0
(the task is blocked) to 4 (the interface supports the task clearly).

| Nielsen heuristic              | Before | After | Observed change                                                                    |
| ------------------------------ | -----: | ----: | ---------------------------------------------------------------------------------- |
| Visibility of system status    |      1 |     4 | The scorecard says when a contract is ready and held cards identify their state.   |
| Match with player expectations |      1 |     4 | A 3+2 Full House earns 65 points as soon as it appears.                            |
| Player control                 |      0 |     4 | A player can collect that score before completing Opening Challenge.               |
| Consistency                    |      2 |     4 | The clutch and scorecard use the same scoring action and point value.              |
| Error prevention               |      1 |     4 | Every offered opening pair has a viable route. All-held rerolls stay disabled.     |
| Recognition over recall        |      2 |     4 | Round families and offspring outcomes appear without opening details.              |
| Flexibility and efficiency     |      2 |     4 | A single ready contract can be collected beside the clutch, with keyboard access.  |
| Visual hierarchy               |      2 |     3 | A compact selected-parent row leaves room for portraits and scoring.               |
| Recovery                       |      2 |     4 | The all-held cue explains how to release an offspring or score the ready contract. |
| Help and documentation         |      3 |     4 | Parent odds say they apply per offspring, and Punnett choices match the round.     |

The local build passed 20 Node tests, 924 Python tests, and 15 Playwright runs
across Chromium, Firefox, and WebKit. Chromium axe-core reported zero automated
WCAG 2.1 AA violations in the parent-choice and held-clutch fixtures across six
viewport/theme combinations from 320 to 1920 CSS pixels. A separate rendered
check confirmed visible goal-match text at 7.78:1 in light mode and 10.97:1 in
dark mode. [Palette audit](../../PALETTE_CONTRAST_AUDIT.md)
