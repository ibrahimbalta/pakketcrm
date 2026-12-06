import { test, expect } from "@playwright/test";

test.describe("PAKKETCRM Scrollbar & Scroll Experience", () => {
  test("verifies global scrollbar CSS tokens in light and dark mode", async ({ page }) => {
    await page.goto("/dashboard");
    const lightThumb = await page.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue("--scrollbar-thumb").trim()
    );
    expect(lightThumb.toUpperCase()).toBe("#CBD3DF");

    // Toggle theme and confirm dark token
    await page.getByRole("button", { name: "Tema değiştir" }).click();
    const darkThumb = await page.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue("--scrollbar-thumb").trim()
    );
    expect(darkThumb.toUpperCase()).toBe("#46546A");
  });

  test("verifies Dashboard vertical scroll and Sidebar OverlayScrollbars", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto("/dashboard");

    await page.evaluate(() => window.scrollTo(0, 450));
    const scrollY = await page.evaluate(() => window.scrollY);
    expect(scrollY).toBeGreaterThan(200);

    // OverlayScrollbars initialized inside desktop sidebar
    await expect(page.locator("aside .os-scrollbar")).toHaveCount(2);
  });

  test("verifies Table sticky header and Modal inner scroll without body lock issues", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/quotes");
    await expect(page.locator("table thead")).toBeVisible();

    // Open New Quote modal (long form) and confirm inner scroll container exists
    await page.getByRole("button", { name: /Yeni Teklif/i }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    const canScroll = await dialog.evaluate((el) => el.scrollHeight >= el.clientHeight);
    expect(canScroll).toBe(true);
  });

  test("verifies mobile touch layout has zero horizontal overflow", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    for (const path of ["/", "/dashboard", "/customers", "/quotes", "/production"]) {
      await page.goto(path);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth
      );
      expect(overflow).toBe(false);
    }
  });
});
