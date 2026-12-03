# Monster Yahtzee

Breed five ridiculous monster offspring in a browser dice game where parent genetics set the odds,
every hold matters, and a perfectly timed reroll can turn a weird little clutch into a score.

**[Play the published game](https://vosslab.github.io/monster-breeder-game/)**

[Hatch your first clutch](#your-first-clutch) | [Meet the monsters](#meet-the-monsters)

## See the clutch change

Meet four illustrated hatchlings from the game's own artwork, then watch two held hatchlings help
land a Full House in a real turn.

<!-- screenshots:begin (managed by screenshot-docs) -->
![Four illustrated monsters, including a glowing duck-billed hatchling in an ice cube](docs/screenshots/hatchery_lineup.webp)
![Two purple hornless hatchlings stay held, a reroll adds a third, and Full House scores 65 points](docs/screenshots/hold_and_hatch_demo.webp)
![The wide hatchery view with three held hatchlings, parent odds, and a ready score action](docs/screenshots/held_roll.webp)
<!-- screenshots:end -->

## Your first clutch

The demo starts with Mixed parents and a Purple + Hornless opening goal. Its first hatch has two
purple hornless offspring, one purple horned offspring, and two green horned offspring. Hold the
purple hornless pair, reroll the other three, and the next hatch adds a third purple hornless
offspring alongside two green horned siblings. Both contracts are ready, and the demo cashes in
Full House for 65 points.

[Replay the turn](docs/screenshots/hold_and_hatch_demo.webp) | [See the scored Full House](docs/screenshots/scored_full_house.webp)

Each clutch has up to three hatches. Look at the parent odds, hold the offspring that fit your
contract, and reroll the rest. Collect any ready contract as soon as it appears.

Each round deals a shared roster of two, three, four, then five trait families from the same
16-family catalog. Every family is equally eligible. That means compatible outcomes such as Quacky
and Icy can land on one monster, while Finish always chooses exactly one of plain, waxy, or gooey.

Choose the parent pair that makes the next score plausible.

| Pair | What it changes | Good moment to choose it |
| --- | --- | --- |
| Mixed | Usually favors common outcomes | Build a common-outcome contract |
| Recessive | Raises alternate-outcome odds | Chase an alternate outcome |
| Focused | Splits one active family while the others stay fixed | Shape a Full House or Quintuplets |

## Play it locally

The play link opens the published build. To play the checkout shown in the captures, start a local
preview with Node, npm, and Python 3.

```sh
./devel/setup_typescript.sh
PORT=8123 ./run_web_server.sh
```

Open `http://localhost:8123/`. Keep the same port to keep the same browser save between previews.

## Meet the monsters

The in-game cards and the [phenotype atlas](docs/screenshots/monster-contact-sheet.webp) share the
editable [src/monsters.svg](src/monsters.svg) artwork. The atlas displays individual outcomes and
sample clutches. Regenerate it after changing art or portrait composition.

```sh
node devel/render_phenotype_atlas.mjs
```

It requires installed npm dependencies, local Playwright Chromium (`npm run setup:playwright`),
and `cwebp` from the WebP command-line tools.

## Rules and references

Use these when you want to look behind the cards.

- [docs/DESIGN_DECISIONS.md](docs/DESIGN_DECISIONS.md) explains the equal family deals, Finish
  dominance, immediate scoring, and save cutover.
- [tests/TESTS_TYPESCRIPT_README.md](tests/TESTS_TYPESCRIPT_README.md) maps the fast and browser
  test commands.
- [docs/PLAYWRIGHT_USAGE.md](docs/PLAYWRIGHT_USAGE.md) covers local browser-test setup.

<details>
<summary>Full trait and scorecard reference</summary>

### Trait families

Each selected family contributes one visible outcome. Compatible families combine on the same
monster.

| Family | Outcomes |
| --- | --- |
| Body color | Purple, green |
| Horns | Horned, hornless |
| Wings | Winged, wingless |
| Skin texture | Smooth, bumpy |
| Limbs | Straight limbs, crooked limbs |
| Coat | Bare, fuzzy |
| Finish | Plain, waxy, gooey |
| Build | Light, hefty |
| Frost | Unfrosted, icy |
| Markings | Unmarked, leafy markings |
| Eyes | Regular eyes, wide eyes |
| Prickles | Unprickly, prickly |
| Voice | Quiet, quacky |
| Heat | Mild, spicy |
| Glow | Unlit, yellow glow |
| Odor | Unscented, pungent |

Plain is dominant to waxy, and waxy is dominant to gooey. The other families use one dominant and
one recessive visible outcome.

### Scorecard

Each game begins with a two-trait opening challenge from the first round's deal. You can score any
completed contract after each hatch. On the third hatch, you can also scratch an unused contract.
The 13 contracts fill a four-round scorecard. Full House, Monster Zoo, and Identical Quintuplets
compare every active family in that clutch.

| Round | Contracts |
| --- | --- |
| 1 | Opening Challenge and Full House |
| 2 | Two trios and two herds based on selected families |
| 3 | Two paired-trait trios, one herd, and Triple Traits |
| 4 | One herd, Monster Zoo, and Identical Quintuplets |

You get up to three hatches per turn. Holding every hatchling disables reroll until you release one.
Browser saves preserve the pre-dealt family roster and an in-progress version 8 scorecard. Earlier
prototype saves start a new game because they cannot represent the round roster.

</details>

## Check a change

```sh
./check_codebase.sh
./build_github_pages.sh
./run_playwright_tests.sh
```

`dist/` is the GitHub Pages artifact. The build copies the editable SVG and locally bundled
Atkinson Hyperlegible Next font into it.

## License

The source code uses [LICENSE.MIT](LICENSE.MIT). The bundled font uses the
[SIL Open Font License](src/fonts/OFL.txt).
