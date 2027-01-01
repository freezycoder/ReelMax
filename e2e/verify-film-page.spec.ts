import { expect, test } from "@playwright/test";

test.describe("375px film detail", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("film page loads after programme is stored", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    await page.getByTestId("primary-cta").click();
    await expect(page.getByRole("heading", { name: "The Grand Budapest Hotel" })).toBeVisible({
      timeout: 15_000,
    });

    await page.goto("/film/120467", { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { name: "The Grand Budapest Hotel" })).toBeVisible();

    const overflow = await page.evaluate(() => {
      const doc = document.documentElement;
      return doc.scrollWidth <= doc.clientWidth + 1;
    });
    expect(overflow).toBe(true);
  });
});
