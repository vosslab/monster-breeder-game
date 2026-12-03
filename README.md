# Monster Yahtzee

Choose parents to set the odds, then roll five monster offspring. In this browser
dice game, Mendelian genetics helps you decide which monsters to hold and which
contract to score.

**[Play Monster Yahtzee in your browser](https://vosslab.github.io/monster-breeder-game/)**

<!-- screenshots:begin (managed by screenshot-docs) -->
![Two green offspring with horns held for the first challenge, with three purple offspring ready to reroll](docs/screenshots/held_roll.webp)
<!-- screenshots:end -->

## Your first challenge

Breed three monsters matching both opening traits. Each game draws two distinct genes from body color, horns, wings, and coat. Compare each pair's chance of producing
that combination, then roll five offspring. Hold the matches and reroll the
others. Collect 15 points when three match,
or move on for zero after the last roll. That finishes the opening turn. Fill the remaining contract to advance to round two.

## Read the dice

Round one uses the two illustrated genes drawn for your opening challenge. Round two uses color, horns, and a randomly drawn spotlight trait.
Round three adds wings, and round four adds coat. The remaining rounds use five genes,
with a fresh spotlight each round for Spotlight Trio, Feature Sweep, and Green Specialists.
All five offspring share that round’s gene set. Rerolling samples fresh alleles
at those genes. Expressed features appear on the cards and count toward
Full House and Monster Zoo.

| Gene  | Dominant phenotype | Recessive phenotype |
| ----- | ------------------ | ------------------- |
| `A/a` | Purple body        | Green body          |
| `B/b` | Horns              | No horns            |
| `C/c` | Wings              | No wings            |
| `D/d` | Smooth coat        | Bumpy coat          |

You get up to three rolls per turn. Score one unused contract after any roll,
or scratch it for zero. The 13 contracts are split across four rounds. Each round keeps its gene set until every contract on its scorecard has been scored or scratched. Full House looks for
three monsters of one appearance and two of another. Identical Quintuplets
requires all five to share every expressed trait, including the spotlight trait when active.

## Play locally

Install the pinned development tools once:

```sh
./devel/setup_typescript.sh
```

Start the local game preview:

```sh
PORT=8123 ./run_web_server.sh
```

The script builds the GitHub Pages artifact, then serves it at the selected
localhost port. Use the same `PORT` value to keep the same browser save between
preview sessions.

## Checks and build

```sh
./check_codebase.sh
./build_github_pages.sh
./run_playwright_tests.sh
```

`dist/` is the production artifact for GitHub Pages. The editable monster art
lives in [src/monsters.svg](src/monsters.svg) and is copied into that artifact during the build.

See [src/genetics.ts](src/genetics.ts) for how each die samples the round’s active loci and
[src/game.ts](src/game.ts) for the breeding pairs and contract rules.

## License

Source code: [LICENSE.MIT](LICENSE.MIT).
