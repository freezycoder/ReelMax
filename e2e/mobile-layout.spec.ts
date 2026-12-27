import { expect, test } from "@playwright/test";

const pages = ["/", "/auth", "/watchlist?preview=1", "/import?preview=1", "/for-you?preview=1"];

test.describe("375px layout", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  for (const path of pages) {
    test(`${path} has no horizontal overflow`, async ({ page }) => {
      await page.goto(path, { waitUntil: "networkidle" });
      const overflow = await page.evaluate(() => {
        const doc = document.documentElement;
        return {
          scrollWidth: doc.scrollWidth,
          clientWidth: doc.clientWidth,
        };
      });
      expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.clientWidth + 1);
    });
  }

  test("home CTA does not cover page content", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    const cta = page.getByTestId("primary-cta");
    await expect(cta).toBeVisible();

    const overlapping = await page.evaluate(() => {
      const ctaEl = document.querySelector("[data-testid='primary-cta']");
      const main = document.querySelector("[data-testid='page-main']");
      if (!ctaEl || !main) return true;
      const ctaBox = ctaEl.getBoundingClientRect();
      const sticky = getComputedStyle(ctaEl.closest("[data-testid='primary-cta-bar']") ?? ctaEl);
      if (sticky.position === "fixed" || sticky.position === "sticky") {
        const results = document.querySelector("[data-testid='results']");
        if (!results) return true;
        const resultsBox = results.getBoundingClientRect();
        const overlap =
          ctaBox.bottom > resultsBox.top &&
          ctaBox.top < resultsBox.bottom &&
          ctaBox.right > resultsBox.left &&
          ctaBox.left < resultsBox.right;
        return overlap;
      }
      return false;
    });

    expect(overlapping).toBe(false);
  });

  test("finding films shows a shortlist without a covering sticky bar", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    await page.getByTestId("primary-cta").click();
    await expect(page.getByRole("heading", { name: "Programme" })).toBeVisible({
      timeout: 15_000,
    });

    const overlap = await page.evaluate(() => {
      const bar = document.querySelector("[data-testid='primary-cta-bar']");
      const results = document.querySelector("[data-testid='results']");
      if (!bar || !results) return true;
      const style = getComputedStyle(bar);
      if (style.position !== "fixed" && style.position !== "sticky") return false;
      const a = bar.getBoundingClientRect();
      const b = results.getBoundingClientRect();
      return a.bottom > b.top && a.top < b.bottom && a.right > b.left && a.left < b.right;
    });
    expect(overlap).toBe(false);

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(overflow).toBeLessThanOrEqual(376);
  });

  test("reduced motion still shows the programme", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/", { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { name: "Programme" })).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByRole("heading", { name: "The Grand Budapest Hotel" })).toBeVisible();
    await expect(page.locator("img[alt$='poster']").first()).toBeVisible();

    const hidden = await page.evaluate(() => {
      const nodes = [...document.querySelectorAll("[data-testid='results'] *")];
      return nodes.some((node) => {
        const style = getComputedStyle(node);
        return style.opacity === "0" || style.visibility === "hidden";
      });
    });
    expect(hidden).toBe(false);
  });
});
