import { expect, test, type Page } from "@playwright/test";

async function selectAndHatch(page: Page, pair = "mixed"): Promise<void> {
  await page.locator(`[data-pair="${pair}"]`).check();
  await page.locator("[data-roll]").click();
}

async function finishHatching(page: Page): Promise<void> {
  const roll = page.locator("[data-roll]");
  while (await roll.isVisible()) await roll.click();
}

test("lets a first-hatch Full House score while its opening goal is still short", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Math.random = (): number => 0;
  });
  await page.goto("/");
  const scorecard = page.locator("[data-scorecard]");
  await expect(page.getByRole("progressbar", { name: "0 of 2 contracts resolved" })).toBeVisible();
  await expect(scorecard.getByText("Open · 65 points")).toBeVisible();

  await page.getByRole("radio", { name: "Focused" }).check();
  await page.evaluate(() => {
    // A is fixed by Focused. The second active family makes three common and
    // two alternate siblings, a Full House that misses the three-match goal.
    const draws = [0, 0, 0, 0, 0, 0, 0, 0.99, 0, 0.99];
    let index = 0;
    Math.random = (): number => draws[index++] ?? 0;
  });
  await page.locator("[data-roll]").click();

  await expect(page.locator("[data-intro-progress]")).toContainText(/2\/3 opening matches/);
  await expect(scorecard.getByText("Ready to score", { exact: true })).toBeVisible();
  await expect(scorecard.getByText("Open · 15 points")).toBeVisible();
  await expect(page.locator("[data-score='full-house']")).toBeEnabled();
  await expect(page.locator("[data-score='full-house']")).toContainText(/score.*65/i);
  for (const index of [0, 1, 2, 3, 4]) await page.locator(`[data-hold="${index}"]`).click();
  await expect(page.locator("[data-roll]")).toBeDisabled();
  await expect(page.locator("[data-score-shortcut]")).toContainText(/score full house.*65/i);
  await page.locator("[data-score-shortcut]").click();
  await expect(page.locator("[data-turn-heading]")).toBeFocused();
  await expect(page.getByRole("status")).toContainText(/Full House.*65/i);
  await expect(scorecard.getByText("Scored 65 points", { exact: true })).toBeVisible();
  const openFill = await scorecard
    .locator(".contract")
    .filter({ hasText: "Opening Challenge" })
    .evaluate((card) => getComputedStyle(card).backgroundColor);
  await expect(scorecard.locator(".contract").filter({ hasText: "Full House" })).not.toHaveCSS(
    "background-color",
    openFill,
  );
  await expect(
    page.getByRole("progressbar", { name: "1 of 2 contracts resolved" }),
  ).toHaveAttribute("value", "1");

  await selectAndHatch(page, "focused");
  await page.locator("[data-roll]").click();
  await page.locator("[data-roll]").click();
  const scratch = page.getByRole("button", { name: "Scratch · 0 points for Opening Challenge" });
  await scratch.click();
  await expect(page.getByRole("heading", { name: "Round 1 complete!" })).toBeVisible();
  await expect(page.getByText("65 points this round")).toBeVisible();
});

test("keeps selected family information, comparison, and holds stable through a reroll", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Math.random = (): number => 0;
  });
  await page.goto("/");
  await expect(page.locator("main")).toHaveCount(1);
  await expect(page.getByRole("status")).toHaveCount(1);
  await expect(page.getByRole("group", { name: "Choose parents" })).toBeVisible();

  const focused = page.getByRole("radio", { name: "Focused" });
  await expect(focused).toHaveAccessibleDescription(
    /Left parent genotype\. A: Body color AA B: Horns Bb Right parent genotype\. A: Body color AA B: Horns bb/,
  );
  await focused.focus();
  await page.keyboard.press("Space");
  await expect(focused).toBeChecked();
  const comparison = page.locator(".squares");
  const locus = page.locator("[data-locus]");
  const comparisonNode = await comparison.elementHandle();
  const locusNode = await locus.elementHandle();
  await page.getByText("Compare inheritance").click();
  await expect(comparison.locator("table")).toBeVisible();
  await expect(locus.locator("option")).toHaveText(["A: Body color", "B: Horns"]);

  await page.locator("[data-roll]").click();
  await expect(page.locator("[data-hold]")).toHaveCount(5);
  await expect(
    page.locator("#genotype-focused-left").getByText("Bb", { exact: true }),
  ).toBeVisible();
  await expect(
    page.locator("#genotype-focused-right").getByText("bb", { exact: true }),
  ).toBeVisible();
  await expect(page.locator("[data-trait-summary]").first()).toHaveText("A: Purple / B: Horned");
  const held = page.locator("[data-hold='0']");
  const heldNode = await held.elementHandle();
  await held.click();
  await expect(held).toHaveAttribute("aria-pressed", "true");
  await expect(held).toContainText(/held|release/i);
  await page.locator("[data-roll]").click();
  expect(await held.evaluate((node, original) => node === original, heldNode)).toBe(true);
  await expect(held).toHaveAttribute("aria-pressed", "true");
  expect(await comparison.evaluate((node, original) => node === original, comparisonNode)).toBe(
    true,
  );
  expect(await locus.evaluate((node, original) => node === original, locusNode)).toBe(true);
  await expect(locus.locator("option")).toHaveCount(2);
  await page.reload();
  await expect(page.locator("[data-hold='0']")).toHaveAttribute("aria-pressed", "true");
});

test("keeps theme preferences and makes reset cancellation and confirmation safe", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  await page.getByRole("button", { name: "Switch to light mode" }).click();
  await page.reload();
  await expect(page.locator("html")).toHaveCSS("color-scheme", "light");
  await selectAndHatch(page);
  await page.getByRole("button", { name: "Reset game" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("button", { name: "Keep playing" }).click();
  await expect(page.locator("[data-hold]")).toHaveCount(5);
  await page.getByRole("button", { name: "Reset game" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Reset game" }).click();
  await expect(page.locator("[data-hold]")).toHaveCount(0);
  await expect(page.locator("[data-turn-heading]")).toBeFocused();
});

test("remains usable at compact and wide viewports and completes a full scorecard", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Math.random = (): number => 0;
  });
  for (const width of [320, 390, 840, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/");
    await expect(page.getByRole("main")).toBeVisible();
    expect(await page.locator("body").evaluate((body) => body.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
    if (width === 320) {
      await selectAndHatch(page);
      await expect(page.getByRole("button", { name: /hold offspring 1/i })).toBeVisible();
      expect(await page.locator("body").evaluate((body) => body.scrollWidth)).toBeLessThanOrEqual(
        width,
      );
    }
  }
  const roundLabels = new Set<string>();
  const completedRounds: string[] = [];
  const roundComplete = page.getByRole("heading", { name: /^round \d+ complete!$/i });
  const scorecard = page.getByRole("complementary", { name: "Scorecard" });
  await page.setViewportSize({ width: 1280, height: 800 });
  for (let turn = 0; turn < 13; turn += 1) {
    const header = await page.locator("[data-round]").innerText();
    roundLabels.add(header.replace(/ · \d+ points$/, ""));
    await selectAndHatch(page);
    await finishHatching(page);
    await expect(scorecard).toBeInViewport({ ratio: 1 });
    await scorecard.locator("[data-score]").first().click();
    if (await roundComplete.isVisible()) {
      await expect(roundComplete).toBeFocused();
      completedRounds.push(await roundComplete.innerText());
      const contractCount = completedRounds.length === 1 ? 2 : 4;
      const progress = page.getByRole("progressbar", {
        name: `${contractCount} of ${contractCount} contracts resolved`,
      });
      await expect(progress).toHaveAttribute("value", String(contractCount));
      const nextRound = completedRounds.length + 1;
      await expect(page.getByText(`Next round tests ${nextRound + 1} genes.`)).toBeVisible();
      const next = page.getByRole("button", { name: `Continue to round ${nextRound}` });
      if (nextRound === 2) {
        await page.setViewportSize({ width: 320, height: 600 });
        await page.reload();
        await expect(roundComplete).toBeVisible();
        await expect(progress).toBeVisible();
        expect(await page.locator("body").evaluate((body) => body.scrollWidth)).toBeLessThanOrEqual(
          320,
        );
      }
      await next.press("Enter");
      await expect(page.getByRole("heading", { name: "Choose parents" })).toBeFocused();
      await expect(
        page.getByRole("progressbar", { name: /^0 of \d+ contracts resolved$/ }),
      ).toHaveAttribute("value", "0");
      if (nextRound === 2) await page.setViewportSize({ width: 1280, height: 800 });
    }
    if (await page.locator("[data-final-heading]").isVisible()) break;
  }
  expect(completedRounds).toEqual(["Round 1 complete!", "Round 2 complete!", "Round 3 complete!"]);
  await expect(page.locator("[data-final-heading]")).toBeVisible();
  await expect(page.locator("[data-final-heading]")).toBeFocused();
  expect([...roundLabels]).toEqual([
    "Round 1 · 2 genes tested",
    "Round 2 · 3 genes tested",
    "Round 3 · 4 genes tested",
    "Round 4 · 5 genes tested",
  ]);
  const results = page.locator("[data-final-scorecard]");
  await expect(results.getByText("Scratched (0)", { exact: true }).first()).toBeVisible();
  await expect(results.getByText(/^Scored \d+ points$/).first()).toBeVisible();
  const scratchedFill = await results
    .locator('[data-status="scratched"]')
    .first()
    .evaluate((card) => getComputedStyle(card).backgroundColor);
  await expect(results.locator('[data-status="fulfilled"]').first()).not.toHaveCSS(
    "background-color",
    scratchedFill,
  );
});

test("uses the desktop workspace for a full clutch", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.addInitScript(() => {
    Math.random = (): number => 0;
  });
  await page.goto("/");
  const startingParent = await page.locator(".pair-monsters .monster").first().boundingBox();
  const opening = page.locator(".contract").filter({ hasText: "Opening Challenge" });
  await expect(opening.locator(".contract-art svg")).toHaveCount(3);
  for (const trait of ["A: Purple", "B: Hornless"]) {
    const icon = opening.getByText(trait, { exact: true }).locator(".trait-icon");
    await expect(icon).toBeVisible();
    await expect(icon).toHaveAttribute("aria-hidden", "true");
  }
  const fullHouse = page.locator(".contract").filter({ hasText: "Full House" });
  await expect(fullHouse.locator(".contract-group").first().locator("svg")).toHaveCount(3);
  await expect(fullHouse.locator(".contract-group").last().locator("svg")).toHaveCount(2);
  await page.getByRole("radio", { name: "Focused" }).check();
  await page.evaluate(() => {
    const draws = [0, 0, 0, 0, 0, 0, 0, 0.99, 0, 0.99];
    let index = 0;
    Math.random = (): number => draws[index++] ?? 0;
  });
  await page.locator("[data-roll]").click();

  await expect(page.locator("[data-score-shortcut]")).toBeVisible();
  await expect(page.locator("[data-roll]")).toBeVisible();
  const hatchedParent = await page.locator(".pair.selected .monster").first().boundingBox();
  expect(hatchedParent!.width).toBeLessThan(startingParent!.width);
  const geometry = await page.evaluate(() => {
    const box = (selector: string): DOMRect =>
      document.querySelector(selector)!.getBoundingClientRect();
    const offspring = [...document.querySelectorAll(".offspring")].map((element) =>
      element.getBoundingClientRect(),
    );
    return {
      clutch: box(".offspring-grid"),
      offspring,
      parents: box(".pair-picker"),
      scorecard: box(".scorecard"),
      actions: box(".actions"),
      scrollY,
      viewportHeight: innerHeight,
    };
  });

  expect(geometry.scrollY).toBe(0);
  expect(geometry.offspring).toHaveLength(5);
  expect(
    geometry.offspring.every((card) => Math.abs(card.top - geometry.offspring[0]!.top) < 2),
  ).toBe(true);
  expect(geometry.parents.bottom).toBeLessThanOrEqual(geometry.clutch.top);
  expect(geometry.scorecard.left >= geometry.clutch.right).toBe(true);
  expect(geometry.actions.bottom).toBeLessThanOrEqual(geometry.viewportHeight);

  const reroll = page.getByRole("button", { name: "Reroll unheld offspring" });
  await reroll.click();
  await page.evaluate(() => {
    const draws = [0, 0, 0, 0, 0, 0, 0, 0.99, 0, 0.99];
    let index = 0;
    Math.random = (): number => draws[index++] ?? 0;
  });
  await reroll.click();

  const score = fullHouse.getByRole("button", { name: "Score · 65 points for Full House" });
  const scratch = opening.getByRole("button", { name: "Scratch · 0 points for Opening Challenge" });
  await expect(score).toBeFocused();
  await expect(scratch).toBeVisible();
  const scoreFill = await score.evaluate((button) => getComputedStyle(button).backgroundColor);
  await expect(scratch).not.toHaveCSS("background-color", scoreFill);
});

test("hatches eggs on rolled cards and respects holds and reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await page.getByRole("radio", { name: "Mixed" }).check();
  const hatchAndCountAnimations = (): Promise<{ eggs: number; monsters: number }> =>
    page.locator("[data-roll]").evaluate((button: HTMLButtonElement) => {
      button.click();
      const animated = (selector: string): number =>
        [...document.querySelectorAll(selector)].filter((element) => element.getAnimations().length)
          .length;
      return { eggs: animated(".hatch-egg"), monsters: animated(".offspring svg") };
    });

  expect(await hatchAndCountAnimations()).toEqual({ eggs: 5, monsters: 5 });
  await page.evaluate(() => document.getAnimations().forEach((animation) => animation.finish()));
  await page.getByRole("button", { name: "Hold offspring 1" }).click();
  expect(await hatchAndCountAnimations()).toEqual({ eggs: 4, monsters: 4 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(await hatchAndCountAnimations()).toEqual({ eggs: 0, monsters: 0 });
});

test("reflows the hatchery at 200% text size with the fallback font", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await page.route("**/*.woff2", (route) => route.abort());
  await page.addInitScript(() => {
    Math.random = (): number => 0;
  });
  await page.goto("/");
  await page.addStyleTag({ content: "html { font-size: 200%; }" });
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator("html")).toHaveCSS("font-size", "32px");
  await expect(page.getByRole("heading", { name: "Monster Yahtzee" })).toBeVisible();
  await selectAndHatch(page);
  await expect(page.getByRole("button", { name: /hold offspring 1/i })).toBeVisible();
  expect(await page.locator("html").evaluate((root) => root.scrollWidth <= root.clientWidth)).toBe(
    true,
  );
});
