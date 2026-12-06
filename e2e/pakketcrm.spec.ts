import { test, expect } from "@playwright/test";

test.describe("PAKKETCRM Core SaaS Flows", () => {
  test("loads Dashboard with KPIs and 5 charts", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: /Yönetici Özeti/i })).toBeVisible();
    await expect(page.getByText("Aylık Satış Grafiği")).toBeVisible();
    await expect(page.getByText("Teklif Dönüşüm Oranı")).toBeVisible();
    await expect(page.getByText("Sipariş Durumları")).toBeVisible();
    await expect(page.getByText("Müşteri Kazanım Grafiği")).toBeVisible();
    await expect(page.getByText("Ürün Kategorisi Dağılımı")).toBeVisible();
  });

  test("navigates across Customers, Quotes, Orders, and Files", async ({ page }) => {
    await page.goto("/customers");
    await expect(page.getByRole("heading", { name: /Müşteri Yönetimi/i })).toBeVisible();

    await page.goto("/quotes");
    await expect(page.getByRole("heading", { name: /Teklifler & PDF/i })).toBeVisible();

    await page.goto("/orders");
    await expect(page.getByRole("heading", { name: /Sipariş & Üretim/i })).toBeVisible();

    await page.goto("/files");
    await expect(page.getByRole("heading", { name: /Teknik Çizimler/i })).toBeVisible();
  });
});
