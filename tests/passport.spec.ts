import { test, expect } from "@playwright/test";

test("passport grid alignment", async ({ page }, testInfo) => {
  await page.goto("/passport");
  const grid = page.getByTestId("passport-grid");
  await grid.waitFor({ state: "visible" });
  // Wait for stamp cells to render so the screenshot is stable.
  await expect(page.getByTestId("stamp-cell").first()).toBeVisible();
  await page.waitForTimeout(300);
  await expect(page).toHaveScreenshot(`passport-${testInfo.project.name}.png`, {
    maxDiffPixelRatio: 0.01,
    animations: "disabled",
  });
});

for (const vp of [
  { name: "mobile-390", width: 390, height: 844 },
  { name: "tablet-768", width: 768, height: 1024 },
  { name: "desktop-1280", width: 1280, height: 800 },
]) {
  test(`passport at ${vp.name}`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.goto("/passport");
    const grid = page.getByTestId("passport-grid");
    await grid.waitFor({ state: "visible" });
    await expect(page.getByTestId("stamp-cell").first()).toBeVisible();
    await page.waitForTimeout(300);
    await expect(page).toHaveScreenshot(
      `passport-${vp.name}-${testInfo.project.name}.png`,
      { maxDiffPixelRatio: 0.01, animations: "disabled" },
    );
  });
}