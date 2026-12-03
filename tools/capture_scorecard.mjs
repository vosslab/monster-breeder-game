import { chromium } from "playwright";

// Run against the local preview after starting PORT=8123 ./run_web_server.sh.
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 960 },
    reducedMotion: "reduce",
  });
  await page.addInitScript(() => {
    Math.random = () => 0;
  });
  await page.goto("http://localhost:8123");
  await page.locator("[data-pair]").nth(1).click();
  // Fix the first roll so every capture shows the same Green Trio decision.
  await page.evaluate(() => {
    const cells = [3, 0, 0, 0, 0, 0, 3, 0, 0, 0];
    let draw = 0;
    Math.random = () => (cells[draw++ % cells.length] + 0.5) / 4;
  });
  await page.locator("[data-roll]").click();
  for (const index of [0, 3]) await page.locator("[data-die]").nth(index).click();
  await page.screenshot({ path: "/tmp/monster_held_roll.png", fullPage: true });
} finally {
  await browser.close();
}
