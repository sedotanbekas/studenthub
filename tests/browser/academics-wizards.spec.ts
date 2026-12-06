import { expect, test, type Page } from "@playwright/test";
import { operations } from "../../src/lib/frontend/catalog";
import { markSignedIn } from "./session-cookie";

/**
 * Akademik (tab, penjaga "Buang perubahan?"), layar akhir wizard (hasil + langkah berikutnya + Selesai), dan
 * Analitik SPP di HP. API di-mock agar deterministik; simpan di mode demo diblokir sehingga wizard memakai sesi tiruan.
 */
const envelope = (data: unknown, meta: unknown = null) => ({ success: true, data, error: null, meta });
const identity = { user: { id: "user1", name: "Admin Sekolah", email: "admin@example.test", role: "SCHOOL_ADMIN", mustChangePassword: false, totpEnrollmentRequired: false }, school: { id: "school1", name: "Sekolah Pengujian", timezone: "WIB" }, sponsor: null, permissions: [...new Set(operations.map(o => o.action))] };
const year = { id: "y1", name: "2026/2027", startDate: "2026-07-13", endDate: "2027-06-26", terms: [{ id: "t1", academicYearId: "y1", semester: "GANJIL", label: "Semester Ganjil 2026/2027", startDate: "2026-07-13", endDate: "2026-12-19", isActive: true }] };
const profile = { educationLevel: "SMA", timezone: "WIB", checkInCloseMinute: 600, setupChecklist: { today: "2026-10-05" } };
const bulk = { dryRun: false, created: 3, totalAmount: 450000, invoiceNoFrom: "INV-001", invoiceNoTo: "INV-003", skippedCount: 0, skipped: [] };

const bucket = (count: number, amount: number) => ({ count, amount });
const trendRow = (period: string, overdue: number) => ({ period, onTime: bucket(20, 3e6), late: bucket(2, 3e5), overdue: bucket(overdue, overdue * 1e5), notDue: bucket(0, 0), billed: 4e6, paid: 3e6, outstanding: 1e6, collectionRate: 75 });
const spp = {
  scope: { level: "school", label: "Sekolah Pengujian", childLevel: "class", provinceCode: null, cityCode: null, schoolId: "school1" }, period: { from: "2026-08", to: "2026-10", months: 3 }, asOf: "2026-10-05",
  totals: { ...trendRow("x", 12), invoices: 104, students: 90, overdueStudents: 9, lateStudents: 4 },
  trend: [trendRow("2026-08", 3), trendRow("2026-09", 5), trendRow("2026-10", 4)],
  breakdown: [{ ...trendRow("x", 4), key: "k1", label: "X IPA 1", students: 30, overdueStudents: 3 }], students: [],
};

async function mockApi(page: Page) {
  await markSignedIn(page);
  await page.route("**/api/web/**", route => {
    const url = new URL(route.request().url());
    const path = url.pathname.replace("/api/web", "");
    if (path === "/auth/me") return route.fulfill({ json: envelope(identity) });
    if (path === "/analytics/spp") return route.fulfill({ json: envelope(spp) });
    if (path === "/school/invoices/bulk") return route.fulfill({ json: envelope({ ...bulk, dryRun: JSON.parse(route.request().postData() ?? "{}").dryRun === true }) });
    const data = path === "/notifications/unread-count" ? { total: 0 }
      : path === "/school/academic-years" ? [year]
      : path === "/school/classes" ? [{ id: "c1", academicYearId: "y1", academicYearName: "2026/2027", name: "X IPA 1", gradeLevel: 10, isActive: true, activeStudentCount: 30, subjectCount: 2 }]
      : path === "/school/subjects" ? [{ id: "s1", code: "MTK", name: "Matematika", kkm: 75, sortOrder: 1, isActive: true }]
      : path === "/school/profile" ? profile : [];
    return route.fulfill({ json: envelope(data, { page: 1, total: Array.isArray(data) ? data.length : 0, totalPages: 1 }) });
  });
}

test("Akademik: tab roving dan penjaga Buang perubahan? di dialog", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await mockApi(page);
  await page.goto("/hub/academics");
  await expect(page.getByRole("heading", { level: 1, name: "Akademik" })).toBeVisible();
  const tabs = page.getByRole("tablist", { name: "Bagian akademik" });
  await expect(tabs.getByRole("tab")).toHaveText(["Tahun ajaran & semester", "Kelas", "Mata pelajaran"]);
  await page.screenshot({ path: ".tmp-shots/d2-akademik-1280.png" });
  await tabs.getByRole("tab", { name: "Kelas" }).click();
  await page.keyboard.press("ArrowRight");
  await expect(tabs.getByRole("tab", { name: "Mata pelajaran" })).toHaveAttribute("aria-selected", "true");
  await page.getByRole("button", { name: "Mapel baru" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Kode").fill("IPA");
  await page.keyboard.press("Escape");
  const warning = dialog.getByRole("alertdialog", { name: "Buang perubahan?" });
  await expect(warning).toBeVisible();
  await warning.getByRole("button", { name: "Kembali mengisi" }).click();
  await expect(dialog.getByLabel("Kode")).toHaveValue("IPA");
  await dialog.getByRole("button", { name: "Batal" }).click();
  await dialog.getByRole("button", { name: "Buang perubahan" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("button", { name: "Mapel baru" }).click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("wizard tagihan massal berakhir di hasil, langkah berikutnya, dan Selesai", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await mockApi(page);
  await page.goto("/hub/billing");
  await page.getByRole("button", { name: "Tagihan SPP massal" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText("Tagihan", { exact: true }).first()).toBeVisible();
  await dialog.getByLabel("Nominal SPP").fill("150000");
  await dialog.getByRole("button", { name: "Pilih penerima" }).click();
  await dialog.getByRole("button", { name: "Lihat pratinjau" }).click();
  await dialog.getByRole("button", { name: "Lanjut terbitkan" }).click();
  await dialog.getByRole("button", { name: /Terbitkan 3 tagihan/ }).click();
  const outcome = dialog.getByRole("status").filter({ hasText: "3 tagihan terbit" });
  await expect(outcome).toBeVisible();
  await expect(outcome.getByText("Langkah berikutnya")).toBeVisible();
  await expect(outcome.getByRole("link")).toHaveCount(2);
  await page.screenshot({ path: ".tmp-shots/d2-wizard-outcome-1280.png" });
  await dialog.getByRole("button", { name: "Selesai" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("Analitik SPP di HP: kepala halaman, kontrol segmen, tanpa luapan", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await mockApi(page);
  await page.goto("/hub/spp-analytics");
  await expect(page.getByRole("heading", { level: 1, name: "Analitik SPP" })).toBeVisible();
  await expect(page.getByRole("radiogroup", { name: "Rentang bulan tagihan" }).getByRole("radio")).toHaveCount(3);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: ".tmp-shots/d2-spp-390.png", fullPage: true });
});
