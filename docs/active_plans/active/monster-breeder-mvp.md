# Plan: Monster Yahtzee three-gene prototype

**Status.** Superseded by
[modernize_monster_yahtzee.md](modernize_monster_yahtzee.md). The current game
uses a full-clutch trait catalog rather than a three-gene prototype.

## Context

Monster Breeder now uses a Yahtzee-style scorecard. Players choose parent pairs
to control each round's genetic odds, then hold and reroll five complete
offspring.

## Objectives

- Make independent assortment visible through three compact Punnett squares.
- Preserve genetic probabilities while holding existing offspring and replacing
  only unheld offspring.
- Make each scored contract a meaningful choice from a completed five-monster
  roll.

## Design philosophy

Apply the repository's Keep it simple (KISS) principle. Three independently
assorting complete-dominance genes create expressive monsters and varied odds
without adding advanced inheritance models or a resource economy.

## Scope

- Model `A/a`, `B/b`, and `C/c` genes for body color, horns, and wings.
- Present five whole-offspring dice, up to three rolls per round, and individual
  hold controls.
- Run ten rounds with one scored or scratched contract per round.
- Offer a scorecard with Purple Parade, Horn Club, Green Trio, Flying Greens,
  Flightless Herd, Full House, Monster Zoo, Identical Quintuplets, Triple
  Recessive, and Crowned Greens.
- Save an in-progress game in local browser storage.

## Non-goals

- Add gold, storage, a persistent breeding collection, account sync, or server
  state.
- Add more genes, linkage, incomplete dominance, codominance, or mutation.

## Architecture boundaries and ownership

### Mapping (milestones -> components)

| Component | Responsibility |
| --- | --- |
| Genetics | Create three boards and independently sample each locus. |
| Game rules | Roll, hold, reroll, and score five whole offspring. |
| Persistence | Validate and restore a versioned local scorecard. |
| Presentation | Render pairs, dice, boards, scorecard, and final summary. |
| Artwork | Compose the eight phenotype combinations from editable shared SVG parts. |

### File scope

- `src/genetics.ts`, `src/game.ts`, and `src/save.ts` contain the pure model and
  saved-state boundary.
- `src/main.ts`, `src/index.html`, and `src/style.css` provide the browser UI.
- `src/monsters.svg` supplies editable phenotype art.
- `tests/` protects probability, round state, persistence, and browser behavior.

## Test and verification strategy

- Enumerate all board cells for every locus and verify the expected odds for
  representative parent pairs.
- Verify holds survive a reroll, unheld offspring change, and a fourth roll is
  unavailable.
- Verify each contract can score once, scratches advance a round, and ten rounds
  end the game.
- Run TypeScript, lint, formatting, unit, build, and browser checks.
- Inspect desktop and narrow-screen layouts, keyboard holds, reduced-motion
  behavior, and the eight art variants.

## Assumptions

- Each offspring is a newly generated complete genotype. Rerolls never alter a
  held monster.
- Contracts score from the final current roll, with no gold or collection
  system in the prototype.
