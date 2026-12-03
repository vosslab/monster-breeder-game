# monster-breeder-game

Monster Yahtzee is a browser game about Mendelian genetics, selective
breeding, and making the most of a three-roll turn. Each die is a whole
offspring, sampled from the probabilities of the parents' three independent
genes.

The game has three complete-dominance traits:

| Gene  | Dominant phenotype | Recessive phenotype |
| ----- | ------------------ | ------------------- |
| `A/a` | Purple body        | Green body          |
| `B/b` | Horns              | No horns            |
| `C/c` | Wings              | No wings            |

Choose a parent pair at the start of each round. The game shows one small 2 by
2 Punnett square per gene. Roll five offspring, hold useful results, and reroll
only the others up to two times. After the final roll, score one unused contract
or scratch the round. A matching contract can also be scored after either earlier
roll. Ten rounds complete a game.

The scorecard includes phenotype, genotype, diversity, and recessive-trait
contracts. A contract may be scored only once. Parent choices determine the
probability distribution of every replacement offspring, so the genetics drives
the Yahtzee-style decisions.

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
lives in `src/monsters.svg` and is copied into that artifact during the build.

## License

Source code: [LICENSE.MIT](LICENSE.MIT).
