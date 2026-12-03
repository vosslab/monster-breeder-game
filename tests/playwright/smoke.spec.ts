import { expect, test } from "@playwright/test";

test("first challenge teaches holding and awards the matching contract", async ({ page }) => {
  await page.addInitScript(() => {
    Math.random = (): number => 0;
  });
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Breed 3 monsters: green and horned" }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "Contract scorecard" })).toHaveCount(0);
  await page.locator('[data-pair="green-horns"]').click();
  await page.getByText("Compare the Punnett squares").click();
  await expect(page.locator("table")).toHaveCount(2);
  await page.evaluate(() => {
    const values = [3, 0, 3, 0, 0, 0, 0, 0, 0, 0];
    let i = 0;
    Math.random = (): number => (values[i++ % values.length]! + 0.5) / 4;
  });
  await page.getByRole("button", { name: "Roll five offspring" }).click();
  await expect(page.locator("[data-die]").first()).toContainText("green, horned");
  await expect(page.getByText("2 of 3 matching")).toBeVisible();
  for (const index of [0, 1]) await page.locator("[data-die]").nth(index).click();
  await page.reload();
  await expect(page.locator(".offspring.held")).toHaveCount(2);
  await expect(page.locator(".clutch .monster")).toHaveCount(2);
  await expect(page.getByText("87.5%", { exact: true })).toBeVisible();
  await page.evaluate(() => {
    Math.random = (): number => 0.9;
  });
  await page.getByRole("button", { name: "Reroll 3 monsters" }).click();
  await page.getByRole("button", { name: "Collect 15 points" }).click();
  await expect(page.getByText("Round 1 of 4")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Contract scorecard" })).toBeVisible();
  await expect(page.locator('[data-score="opening-challenge"]')).toHaveText("15 points");
  await page.reload();
  await page.locator('[data-pair="all-mixed"]').click();
  await page.locator("[data-roll]").click();
  await page.locator('[data-score="full-house"]').click();
  await expect(page.getByText("Round 2 of 4")).toBeVisible();
});

test("a missed challenge opens the scorecard on mobile in dark mode", async ({ page }) => {
  await page.addInitScript(() => {
    Math.random = (): number => 0.99;
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Breed 3 monsters: winged and bumpy" }),
  ).toBeVisible();
  await page.evaluate(() => {
    Math.random = (): number => 0;
  });
  await page.locator("[data-pair]").first().click();
  await page.getByRole("button", { name: "Roll five offspring" }).click();
  await page.getByRole("button", { name: "Reroll 5 monsters" }).click();
  await page.getByRole("button", { name: "Reroll 5 monsters" }).click();
  await page.screenshot({ path: "/tmp/monster-guide-mobile.png", fullPage: true });
  await page.getByRole("button", { name: "Continue with 0 points" }).click();
  await expect(page.getByText("Round 1 of 4")).toBeVisible();
});

test("theme follows the system and remembers a player override", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  await page.getByRole("button", { name: "Switch to light mode" }).click();
  await page.reload();
  await expect(page.locator("html")).toHaveCSS("background-color", "rgb(248, 242, 231)");
  await page.getByRole("button", { name: "Switch to dark mode" }).click();
  await expect(page.locator("html")).toHaveCSS("background-color", "rgb(32, 27, 41)");
});

test("reset can be canceled and clears the saved game on confirmation", async ({ page }) => {
  await page.goto("/");
  await page.locator("[data-pair]").first().click();
  await page.locator("[data-roll]").click();
  await page.getByRole("button", { name: "Reset game" }).click();
  await page.getByRole("button", { name: "Keep playing" }).click();
  await expect(page.locator("[data-die]")).toHaveCount(5);
  await page.getByRole("button", { name: "Reset game" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Reset game" }).click();
  await page.reload();
  await expect(page.locator("[data-die]")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Choose parents" })).toBeVisible();
});
