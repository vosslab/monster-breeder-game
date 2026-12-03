# Monster Yahtzee

Choose parents to set the odds, then roll five monster offspring. In this browser
dice game, Mendelian genetics helps you decide which monsters to hold and which
contract to score.

**[Play Monster Yahtzee in your browser](https://vosslab.github.io/monster-breeder-game/)**

<!-- screenshots:begin (managed by screenshot-docs) -->
![Two green offspring with horns held for the first challenge, with three purple offspring ready to reroll](docs/screenshots/held_roll.webp)
<!-- screenshots:end -->

## Your first challenge

Breed three green monsters with horns. Compare each pair's chance of producing
that combination, then roll five offspring. Hold the matches and reroll the
others. Wings are optional for this contract. Collect 30 points when three match,
or move on for zero after the last roll. Round two opens the full scorecard.

## Read the dice

Each replacement offspring inherits one allele from each parent at each of
four independent genes. The four Punnett squares show the possible outcomes.

| Gene  | Dominant phenotype | Recessive phenotype |
| ----- | ------------------ | ------------------- |
| `A/a` | Purple body        | Green body          |
| `B/b` | Horns              | No horns            |
| `C/c` | Wings              | No wings            |
| `D/d` | Smooth coat        | Bumpy coat          |

You get up to three rolls per round. Score one unused contract after any roll,
or scratch it for zero. Ten rounds fill the scorecard. Full House looks for
three monsters of one appearance and two of another. Identical Quintuplets
requires all five to match at every gene.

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

See [src/genetics.ts](src/genetics.ts) for how each die samples the four squares and
[src/game.ts](src/game.ts) for the breeding pairs and contract rules.

## License

Source code: [LICENSE.MIT](LICENSE.MIT).
