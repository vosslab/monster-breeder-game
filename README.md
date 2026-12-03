# Monster Yahtzee

Breed five ridiculous monster offspring in a browser dice game where parent genetics set the odds,
every hold matters, and a perfectly timed reroll can turn a weird little clutch into a score.

**[Play the published game](https://vosslab.github.io/monster-breeder-game/)**

[Hatch your first clutch](#your-first-clutch) | [Meet the monsters](#meet-the-monsters) |
[View the phenotype atlas (WebP)](docs/screenshots/monster-contact-sheet.webp) |
[View the phenotype matrix (WebP)](docs/screenshots/phenotype-matrix.webp)

## From parents to hatchlings

The opening screen shows how many genes are tested, each parent's genotype, and the two
contracts you can aim for. The hatch preview shows five spotted eggs cracking open.

<details open>
<summary>Opening screen, hatch animation, and contract icons</summary>

<!-- screenshots:begin (managed by screenshot-docs) -->
![Three illustrated parent pairs with their genotypes and odds, above the opening contracts with inline trait icons](docs/screenshots/choose_parents.webp)
![Five spotted eggs wobble, split open, and reveal purple and green monsters](docs/screenshots/egg_hatch.webp)
![Round three contracts with a yellow sparkle for Glow, an ice cube for Icy, and a tuft for Fuzzy](docs/screenshots/contract_traits.webp)
<!-- screenshots:end -->

</details>

## Your first clutch

1. Choose **Mixed**, **Recessive**, or **Focused**. Check the genotypes under the portraits,
   or open **Compare inheritance** to see a Punnett square for one gene.
2. Select **Hatch five offspring**. Hold the hatchlings that fit your target and reroll the rest.
   You get up to three hatches per turn.
3. Collect a contract marked **Ready to score** as soon as it matches. After the last hatch,
   you can scratch an open contract to move on.

In the example turn, Mixed parents hatch two purple hornless offspring. Hold those two and
reroll the other three. The next clutch completes the opening goal and a Full House. Scoring
Full House earns 65 points.

[See an active turn](docs/screenshots/held_roll.webp) | [Replay the example](docs/screenshots/hold_and_hatch_demo.webp) | [See the scored Full House](docs/screenshots/scored_full_house.webp)

Each round deals a shared roster of two, three, four, then five trait families from the same
15-family catalog. Every family is equally eligible. Quacky and Icy can land on one
monster. Each monster expresses one Finish and one Build outcome when those families are tested.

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

Open `http://localhost:8123/`, choose a pair, and hatch your first clutch. Keep the same port
to keep the same browser save between previews.

## Meet the monsters

The [illustrated lineup](docs/screenshots/hatchery_lineup.webp), in-game cards, and both
reference sheets share the editable [src/monsters.svg](src/monsters.svg) artwork.

- The [phenotype atlas](docs/screenshots/monster-contact-sheet.webp) shows traits across all
  16 combinations of body color, horns, wings, and skin texture.
- The [phenotype matrix](docs/screenshots/phenotype-matrix.webp) puts the 17 alternate
  outcomes on both axes. The dominant baseline appears once at the top of the reference
  column, which shows each row trait alone. Find the Pungent row and the Fuzzy column
  to see both traits on one monster. Dashes mark incompatible pairs.

Regenerate both sheets after changing the artwork.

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

Each tested gene keeps the same letter across rounds and contributes one visible outcome.
Compatible traits combine on the same monster.

| Gene | Family | Outcomes |
| --- | --- | --- |
| A | Body color | Purple, green |
| B | Horns | Horned, hornless |
| C | Wings | Winged, wingless |
| D | Skin texture | Smooth, bumpy |
| F | Coat | Bare, fuzzy |
| T | Finish | Plain, waxy, gooey |
| H | Build | Standard, crooked limbs, hefty |
| I | Frost | Unfrosted, icy |
| L | Markings | Unmarked, leafy |
| N | Eyes | Regular eyes, wide eyes |
| P | Prickles | Unprickly, prickly |
| Q | Voice | Quiet, quacky |
| S | Heat | Mild, spicy |
| X | Glow | Unlit, yellow glow |
| Y | Odor | Unscented, pungent |

For Finish, plain (`T`) is dominant to waxy (`w`), and waxy is dominant to gooey (`g`).
For Build, standard (`H`) is dominant to crooked limbs (`e`), and crooked limbs are dominant
to hefty (`h`).
The other families use one dominant and one recessive visible outcome.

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
Browser saves preserve the pre-dealt family roster and an in-progress version 9 scorecard.
Version 8 saves that fit the current trait rules can resume. Incompatible saves start a fresh
game, with the older snapshot kept in browser storage.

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
