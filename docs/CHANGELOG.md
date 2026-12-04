## 2026-12-03

### Additions and New Features

- Widen the Yellow glow halo and subtly brighten the artwork inside it.

- Give Quacky an open duck bill with a broad, rounded tip.

- Separate overlapping traits in monster portraits. Move Pungent behind the
  face and limbs, fit hatchlings inside a clearer ice enclosure, and give
  fleece, bumps, leaves, drips, and fire their own space.

- Color Gooey slime bubblegum pink and Pungent clouds muted ochre so both stand
  apart from green Leafy markings.

- Make Standard, Crooked limbs, and Hefty exclusive outcomes of the Build gene.
  Resume compatible version 8 games and preserve earlier browser snapshots.

- Separate Prickly spikes from the wing tips, enlarge the Glow halo, and restore
  the solid candle cap, fleece, and slime. Strengthen the ice edges while keeping
  the face visible through the front.

- Give Prickly monsters sharper spikes in a darker shade of their body color.

- Widen the desktop scorecard into two columns after the final hatch so all
  of the round's contracts and their actions fit in view.

- Give scored contracts a full teal background in the scorecard and final results.

- Use outlined Scratch buttons and move focus to an earned Score button when available.

- Show each parent's allele pairs in a compact pill under its portrait.

- Put small trait illustrations beside the gene labels in contract requirements.

- Show contract progress during play and an illustrated round completion screen
  with the points earned and the next round's gene count.

- Use the same gene letters on parent genotypes, hatchling traits, inheritance
  comparisons, and contract targets.

- Show each parent's genotype under its portrait for the genes tested in the
  current round.

- Show how many genes are tested beside the round number.

- Label the contract states explicitly so players can distinguish open,
  ready-to-score, scored, and scratched cards at a glance.

- Show wobbling spotted eggs on rolls. Their shells split open to reveal the
  newly hatched monsters while any held monsters stay put.

- Give parent selection the full width before hatching. Move the selected
  pair above the clutch and the contracts beside it on wide screens. Illustrate
  each contract with the number of monsters and the matching pattern it requires.

- Animate newly hatched monsters with a quick roll and bounce. Held monsters
  stay in place, and the animation follows the browser's reduced-motion setting.

- Put large playable monster portraits first on the parent cards and shorten
  the opening instructions. After hatching, the selected parents become a
  compact reference beside the clutch.

- Illustrate live contracts and final results with the dealt traits or an
  example of the required matching pattern.

- Unified the 16-family catalog. Each round draws an equal-chance roster of
  two, three, four, or five trait families. Compatible outcomes such as Quacky
  and Icy can appear together. The finish family yields plain, waxy, or gooey.

- Made earned contracts collectible after every hatch, including a Full House
  completed while the opening challenge remains incomplete. Earlier saves now
  start a version 8 game because they lack the round roster.

- Added Mixed, Recessive, and Focused parent profiles so each turn offers a
  choice between unpredictable clutches and deliberate scorecard breeding.

- Refreshed the hatchery presentation and restored visible parent and trait
  information, clear hold and release actions, and an earned score action
  beside the clutch. Added a local font, responsive cards, keyboard flow, and
  light and dark palettes.

- Generated the phenotype atlas through the same portrait renderer used by
  playable hatchlings.

- Arranged parent selection, the clutch, and the scorecard side by side on
  wide screens so a 16:10 desktop view shows the hatch and scoring controls.
  Refreshed the README screenshot with a reproducible desktop capture.

- Rebuilt the README around a lineup drawn from playable monster art, a
  hold-and-reroll demo, and screenshots that show the clutch and scorecard.

- Replaced the phenotype atlas PNG with a quality-90 WebP and made the atlas
  and desktop capture helpers export WebP directly. Removed the obsolete
  scorecard capture script, which depended on retired die controls.

### Developer Tests and Notes

- Audit the phenotype matrix for overlapping artwork and recommended paint order.

- Add a separate phenotype matrix with alternate outcomes on both axes and one
  dominant baseline reference column. Link both reference sheets from the README.

- Link directly to the phenotype atlas from the top of the README.

- Arrange the phenotype atlas as a 16-by-16 matrix for comparing traits across
  body colors, horns, wings, and skin textures. Refresh the README lineup and
  scorecard close-up.

- Refresh the README gameplay captures for inline trait icons and add a
  scorecard close-up. Reproduce it with `node devel/capture_hatchery.mjs --contracts`.

- Refresh the README and gameplay captures to show parent genotypes, gene
  letters, hatching, and the current contract states.

- Slow the README hatch preview to half speed and repeat it every five seconds.

- Added a tightly cropped animated WebP of the first hatch to the README.
  Reproduce it with `node devel/capture_hatchery.mjs --hatch`.

- Aligned the screenshot and atlas helpers with their documented `node`
  invocation by removing the executable shebangs.

- Added coverage for uniform family deals, compatible traits, immediate Full
  House scoring, mutually exclusive finishes, parent odds, held-clutch rerolls,
  version 8 saves, SVG references, keyboard controls, and 200% text reflow at
  320 CSS pixels with the bundled font unavailable.

- Verified the local Pages build, 20 Node tests, 924 Python tests, and 18
  Playwright cases across Chromium, Firefox, and WebKit. The WebP atlas regenerated
  with SHA-256 `940b25ed05b976aacd6efdbf5f1677f43f9e2ba9dec3e1df989a9836d49b21a8`.

## 2026-12-02

### Additions and New Features

- Added a full phenotype contact sheet covering all 224 active visual combinations.

- Gave Crooked Limbs long zigzag arms and Hefty oversized red boxing gloves.

- Removed Grooved and Uneven Markings from the gene pool and monster art.

- Enlarged the Spicy flame and Wide Eyes silhouette for small monster cards.

- Removed Jerky Gait, Curved Back, Squishy, Slender Build, Rust Spots, Zippy, and Wobbly Gait from the gene pool and monster art.

- Exaggerated inherited silhouettes, including a fleece ruff, dripping slime, a broad duck bill, and squashed and stilt-like body proportions.

- Give contract cards a color-coded edge tab and a matching count based on the scoring rule.

- Removed spotlight scoring. All active genes share one display, with explicit phenotype goals for Hornless Trio, Bumpy Herd, and Green and Hornless.

- Enclose frosted hatchlings in a translucent ice cube sized around their horns and wings.

- Draw all 22 spotlight traits directly on the hatchling and enlarge the bumpy coat scales.

- Group contracts into four gene-level scorecards. Finish one contract per turn and advance only when the round card is filled.

- Score Identical Quintuplets when all five offspring share their whole phenotype.

- Raised Full House to 65 points to account for its difficulty on diverse crosses. Flightless Herd remains 50 points.

- Draw the opening challenge from six illustrated two-gene combinations and calculate the goal and breeding odds from that draw.

- Sort contracts by point value on the live and final scorecards.

- Introduce genes over rounds in a 2, 3, 4, 5 progression, then refresh the fifth trait.

- Choose 5-8 genes per round. Draw featured traits from the first challenge onward and play three additional spotlight contracts.

- Store contract outcomes once and derive points from the current contract catalog. Start fresh with a single prototype save format.

- Ranked contract rewards by three-roll completion odds using the best available cross for each category.

- Added a rotating pair with BB and DD parents that guarantees horned, smooth offspring.

- Draw two featured genes per scorecard round from the 22 optional traits.

- Expanded inheritance to 26 genes and added an optional E-Z trait inspector.

- Replaced the one-gene nursery prototype with Monster Yahtzee, a ten-round
  scorecard game with five rerollable offspring per round.
- Added three independently assorting complete-dominance genes for body color,
  horns, and wings, with three small Punnett squares for probability previews.
- Added reusable editable SVG phenotypes that combine the visible traits.
- Redrew the hatchlings with swept horns, scalloped wings, and a tilted grin.
- Added local browser saves for in-progress games.

- Added the live game link and an illustrated Green Trio walkthrough to the README.

- Offer a triple-recessive parent every round and preview each pair's chances of green,
  hornless, and wingless offspring before rolling.

- Added a theme selector with system, light, and dark appearance and a saved preference.

- Introduced a guided Crowned Greens opening round with pair-specific odds and visible
  matches. Enlarged horns, wings, and offspring portraits.

- Show held Crowned Greens in a three-place nest and preview the probability of finishing
  with the next reroll.

- Added an always-available game reset with confirmation and a sun/moon theme button.

- Added a fourth independent gene for smooth and bumpy coats, inspired by the hypothetical
  fly phenotype catalog. Existing saved offspring resume as smooth carriers.

### Developer Tests and Notes

- Added genetics, game-rule, persistence, and browser coverage for holding,
  rerolling, scoring, and a narrow-screen game.
