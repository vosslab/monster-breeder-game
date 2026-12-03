import { expect, test } from "@playwright/test";

test("a held offspring survives a reroll and the scorecard advances", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => localStorage.clear());
  await page.reload();

  await expect(page.getByRole("heading", { name: "Monster Yahtzee" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Contract scorecard" })).toBeVisible();
  await page.screenshot({ path: "/private/tmp/monster-yahtzee-opening.png", fullPage: true });
  await page.locator("[data-pair]").first().click();
  await page.getByRole("button", { name: "Roll five offspring" }).click();
  await expect(page.locator("[data-die]")).toHaveCount(5);
  await page.waitForTimeout(500);
  await page.screenshot({ path: "/private/tmp/monster-yahtzee-first-roll.png", fullPage: true });

  const held = page.locator("[data-die]").first();
  const genotype = await held.locator("strong").innerText();
  await held.click();
  await expect(held).toHaveClass(/held/);
  await expect(held).toContainText("Held");

  await page.getByRole("button", { name: /Reroll unheld/ }).click();
  await expect(held.locator("strong")).toHaveText(genotype);
  await expect(held).toHaveClass(/held/);

  await page.reload();
  await expect(page.locator("[data-die]")).toHaveCount(5);
  await expect(page.locator("[data-die]").first()).toHaveClass(/held/);

  await page.getByRole("button", { name: /Reroll unheld/ }).click();
  await expect(page.getByRole("heading", { name: "Choose a contract" })).toBeVisible();
  const scratch = page.getByRole("button", { name: "Scratch 0" }).first();
  await expect(scratch).toBeEnabled();
  await scratch.click();
  await expect(page.getByText("Round 2 of 10")).toBeVisible();
});

test("the game remains usable on a narrow screen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.evaluate(() => localStorage.clear());
  await page.reload();

  await page.locator("[data-pair]").first().click();
  await page.getByRole("button", { name: "Roll five offspring" }).click();
  await expect(page.locator("[data-die]").first()).toBeVisible();
  await expect(page.locator("svg.monster").first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "Three small Punnett squares" })).toBeVisible();
});

test("theme follows the system and remembers a player override", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  const theme = page.getByLabel("Theme", { exact: true });
  const root = page.locator("html");
  const dark = "rgb(32, 27, 41)";
  const light = "rgb(248, 242, 231)";
  await expect(root).toHaveCSS("background-color", dark);
  await theme.selectOption("light");
  await expect(root).toHaveCSS("background-color", light);
  await page.reload();
  await expect(theme).toHaveValue("light");
  await expect(root).toHaveCSS("background-color", light);
  await page.emulateMedia({ colorScheme: "light" });
  await theme.selectOption("dark");
  await expect(root).toHaveCSS("background-color", dark);
  await theme.selectOption("system");
  await expect(root).toHaveCSS("background-color", light);
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(root).toHaveCSS("background-color", dark);
});
