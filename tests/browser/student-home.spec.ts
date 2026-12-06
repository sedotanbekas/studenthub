import { expect, test, type Page } from "@playwright/test";
import { operations } from "../../src/lib/frontend/catalog";
import { markSignedIn } from "./session-cookie";

/**
 * Beranda siswa dengan API tiruan: galat status hari ini tampil dengan "Coba lagi" (bukan menyamar jadi "Absen lewat HP"),
 * 403 CHECKIN_MOBILE_ONLY memang arahan HP, dan pintasan `?alasan=1` membuka formulir alasan terlambat (review #3).
 */
const envelope = (data: unknown, meta: unknown = null) => ({ success: true, data, error: null, meta });
const failure = (status: number, code: string) => ({ status, json: { success: false, data: null, error: { code, message: "Layanan sedang bermasalah." } } });
const student = {
  user: { id: "student1", name: "Alya Putri", email: "alya@example.test", role: "STUDENT", mustChangePassword: false, totpEnrollmentRequired: false },
  school: { id: "school1", name: "SMA Pengujian", timezone: "WIB", loginPath: null },
  sponsor: null,
  permissions: [...new Set(operations.map(o => o.action))],
};

async function mockApi(page: Page, today: { status: number; json: unknown }): Promise<void> {
  await markSignedIn(page);
  await page.route("**/api/web/**", route => {
    const path = new URL(route.request().url()).pathname.replace("/api/web", "");
    if (path === "/auth/me") return route.fulfill({ json: envelope(student) });
    if (path === "/student/attendance/today") return route.fulfill(today);
    if (path === "/notifications/unread-count") return route.fulfill({ json: envelope({ total: 0 }) });
    return route.fulfill({ json: envelope([], { page: 1, total: 0, limit: 20, totalPages: 0 }) });
  });
}

test("status hari ini gagal (500): galat dengan Coba lagi, bukan 'Absen lewat HP'", async ({ page }) => {
  await mockApi(page, failure(500, "INTERNAL"));
  await page.goto("/hub");
  await expect(page.getByRole("heading", { level: 1, name: "Alya Putri" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Coba lagi" })).toBeVisible();
  await expect(page.getByText("Absen lewat HP")).toHaveCount(0);
});

test("403 CHECKIN_MOBILE_ONLY: arahan 'Absen lewat HP' tampil", async ({ page }) => {
  await mockApi(page, failure(403, "CHECKIN_MOBILE_ONLY"));
  await page.goto("/hub");
  await expect(page.getByText("Absen lewat HP")).toBeVisible();
});

test("demo Citra terlambat tanpa alasan: tombol 'Isi alasan' di beranda membuka formulir lewat ?alasan=1", async ({ page }) => {
  // Jendela isi alasan bergantung jam: kunci ke Senin 08:00 WIB agar tes sama di jam berapa pun.
  await page.clock.setFixedTime(new Date("2026-12-07T01:00:00Z"));
  await page.goto("/hub");
  await page.getByRole("button", { name: "Masuk demo sebagai Siswa · Citra" }).click();
  await page.getByRole("link", { name: "Isi alasan" }).click();
  await expect(page).toHaveURL(/\/hub\/my-attendance/);
  await expect(page.getByRole("radiogroup", { name: "Alasan terlambat" })).toBeVisible();
});
