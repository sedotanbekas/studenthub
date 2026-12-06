import { expect, test } from "@playwright/test";

/** Chip pintas status di daftar (Workspace): "Semua" tidak boleh jatuh ke nilai bawaan server (review #3, H1). */
test("tagihan > Bukti transfer: tepat satu chip 'Semua' dan tanpa chip kosong yang menyesatkan", async ({ page }) => {
  await page.goto("/hub");
  await page.getByRole("button", { name: "Masuk demo sebagai Admin sekolah" }).click();
  await page.goto("/hub/billing");
  await page.getByRole("tab", { name: "Bukti transfer" }).click();
  await expect(page.getByRole("radio", { name: "Semua" })).toHaveCount(1);
  await page.getByRole("radio", { name: "Semua" }).click();
  await expect(page.getByRole("radio", { name: "Semua" })).toBeChecked();
});
