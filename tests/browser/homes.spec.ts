import { expect, test, type Locator, type Page } from "@playwright/test";
import { operations } from "../../src/lib/frontend/catalog";
import { demoSummary } from "../../src/lib/frontend/demo";
import { demoAnalyticsRows } from "../../src/lib/frontend/demo-analytics";
import { markSignedIn } from "./session-cookie";

/**
 * Beranda staf per peran (spesifikasi 06-ui-ux §7.2-§7.4) dengan API tiruan: antrean tinjauan super admin, galat per
 * kartu, beranda Admin Pemda, dan urutan kartu admin sekolah. Waktu dipatok agar data grafik deterministik.
 */
const NOW = new Date("2026-09-26T03:00:00Z");
const TODAY = "2026-09-26";
const permissions = [...new Set(operations.map(o => o.action))];
const envelope = (data: unknown, total?: number) => ({ success: true, data, error: null, meta: total === undefined ? null : { page: 1, total, totalPages: 1 } });
const failure = { status: 500, json: { success: false, error: { code: "INTERNAL", message: "Layanan sedang bermasalah." } } };

const superAdmin = { user: { id: "sa1", name: "Dimas Wicaksono", email: "sa@example.test", role: "SUPER_ADMIN", mustChangePassword: false, totpEnrollmentRequired: false }, school: null, sponsor: null, permissions };
const regionAdmin = { user: { id: "rg1", name: "Sari Pemda", email: "pemda@example.test", role: "REGION_ADMIN", mustChangePassword: false, totpEnrollmentRequired: false }, school: null, sponsor: null, region: { provinceCode: "32", provinceName: "Jawa Barat", cityCode: "32.73", cityName: "Kota Bandung" }, permissions };
const schoolAdmin = { user: { id: "ad1", name: "Adinda Putri", email: "admin@example.test", role: "SCHOOL_ADMIN", mustChangePassword: false, totpEnrollmentRequired: false }, school: { id: "school1", name: "Sekolah Pengujian", timezone: "WIB" }, sponsor: null, permissions };

const bucket = (count: number, amount: number) => ({ count, amount });
const sppFor = (childLevel: string, rows: { key: string; label: string; amount: number; students: number }[]) => ({
  scope: { level: "all", label: "Kota Bandung", childLevel, provinceCode: null, cityCode: null, schoolId: null },
  totals: { onTime: bucket(80, 2e7), late: bucket(7, 7e6), overdue: bucket(12, 6_200_000), notDue: bucket(5, 1e6), billed: 4e7, paid: 35e6, outstanding: 5e6, collectionRate: 87.5, invoices: 104, students: 90, overdueStudents: 9, lateStudents: 4 },
  trend: [],
  breakdown: rows.map(r => ({ key: r.key, label: r.label, onTime: bucket(1, 1), late: bucket(0, 0), overdue: bucket(1, r.amount), notDue: bucket(0, 0), billed: 1, paid: 1, outstanding: 1, collectionRate: 50, students: 30, overdueStudents: r.students })),
  students: [],
});

type Handler = (path: string, url: URL) => ReturnType<typeof envelope> | { status: number; json: unknown } | undefined;
async function mockApi(page: Page, identity: unknown, handler: Handler) {
  const queries: string[] = [];
  await page.clock.setFixedTime(NOW);
  await markSignedIn(page);
  await page.route("**/api/web/**", route => {
    const url = new URL(route.request().url());
    const path = url.pathname.replace("/api/web", "");
    queries.push(`${path}${url.search}`);
    if (path === "/auth/me") return route.fulfill({ json: envelope(identity) });
    const result = handler(path, url);
    if (result && "status" in result) return route.fulfill(result);
    return route.fulfill({ json: result ?? envelope(path === "/notifications/unread-count" ? { total: 0 } : [], 0) });
  });
  return queries;
}

const card = (page: Page, title: string): Locator => page.locator("section.panel", { has: page.getByRole("heading", { name: title, exact: true }) });
const row = (scope: Locator, text: string): Locator => scope.locator("li.home-row", { hasText: text });

function superAdminHandler(counts: { ads: number; topups: number; sponsors: number }, overrides: Handler = () => undefined): Handler {
  return (path, url) => {
    const custom = overrides(path, url);
    if (custom) return custom;
    if (path === "/platform/ads") return envelope([], counts.ads);
    if (path === "/platform/topups") return envelope([], counts.topups);
    if (path === "/platform/sponsors") return envelope([], url.searchParams.get("status") === "PENDING" ? counts.sponsors : 4);
    if (path === "/platform/schools") return envelope([], 5);
    if (path === "/platform/users") return envelope([], 1200);
    if (path === "/analytics/spp") return envelope(sppFor("province", []));
    return undefined;
  };
}

test("super admin: antrean tinjauan berangka, 'Tinjau' ke halaman yang benar, tombol primer hanya baris pertama", async ({ page }) => {
  const queries = await mockApi(page, superAdmin, superAdminHandler({ ads: 2, topups: 1, sponsors: 3 }));
  await page.goto("/hub");
  await expect(page.getByRole("heading", { level: 1, name: "Selamat datang, Dimas" })).toBeVisible();
  const queue = card(page, "Perlu ditinjau");
  await expect(row(queue, "Iklan menunggu tinjauan").locator(".home-count")).toHaveText("2");
  await expect(row(queue, "Top-up menunggu verifikasi").locator(".home-count")).toHaveText("1");
  await expect(row(queue, "Sponsor menunggu persetujuan").locator(".home-count")).toHaveText("3");
  await expect(row(queue, "Iklan").getByRole("link", { name: "Tinjau" })).toHaveAttribute("href", "/hub/ad-review");
  await expect(row(queue, "Top-up").getByRole("link", { name: "Tinjau" })).toHaveAttribute("href", "/hub/topups");
  await expect(row(queue, "Sponsor").getByRole("link", { name: "Tinjau" })).toHaveAttribute("href", "/hub/sponsors");
  await expect(row(queue, "Iklan").getByRole("link", { name: "Tinjau" })).toHaveClass(/primary/);
  await expect(row(queue, "Top-up").getByRole("link", { name: "Tinjau" })).toHaveClass(/secondary/);
  await expect(page.locator(".stat-card", { hasText: "Sekolah aktif" })).toContainText("5");
  await expect(page.locator(".stat-card", { hasText: "Siswa aktif" })).toContainText("1.200");
  await expect(page.locator(".stat-card", { hasText: "Sponsor aktif" })).toContainText("4");
  const spp = card(page, "SPP 3 bulan terakhir");
  await expect(spp.locator(".stat-card", { hasText: "Tingkat penagihan" })).toContainText("87,5%");
  await expect(spp.locator(".stat-card", { hasText: "Menunggak" })).toContainText("9 siswa");
  await expect(spp.getByRole("link", { name: "Buka Analitik SPP" })).toHaveAttribute("href", "/hub/spp-analytics");
  await expect(page.getByRole("link", { name: "Daftarkan sekolah" })).toHaveAttribute("href", "/hub/schools");
  expect(queries).toContain("/platform/ads?status=PENDING_REVIEW&limit=1");
  expect(queries).toContain("/platform/topups?status=PENDING&limit=1");
  expect(queries).toContain("/platform/sponsors?status=PENDING&limit=1");
  expect(queries).toContain("/analytics/spp?scope=all&months=3");
  await page.getByRole("button", { name: "Buka sekolah" }).click();
  await expect(page.getByRole("dialog", { name: "Pilih sekolah" })).toBeVisible();
});

test("super admin: semua antrean 0 -> 'Tidak ada yang menunggu tinjauan.'", async ({ page }) => {
  await mockApi(page, superAdmin, superAdminHandler({ ads: 0, topups: 0, sponsors: 0 }));
  await page.goto("/hub");
  const queue = card(page, "Perlu ditinjau");
  await expect(queue).toContainText("Tidak ada yang menunggu tinjauan.");
  await expect(queue.locator("li.home-row")).toHaveCount(0);
});

test("super admin: satu endpoint 500 hanya merobohkan kartunya; 'Coba lagi' memulihkannya", async ({ page }) => {
  let failSpp = true;
  await mockApi(page, superAdmin, superAdminHandler({ ads: 2, topups: 0, sponsors: 0 }, path => (path === "/analytics/spp" && failSpp ? failure : undefined)));
  await page.goto("/hub");
  const spp = card(page, "SPP 3 bulan terakhir");
  await expect(spp.getByRole("alert")).toContainText("Layanan sedang bermasalah.");
  await expect(card(page, "Perlu ditinjau").locator("li.home-row")).toHaveCount(1);
  await expect(page.locator(".stat-card", { hasText: "Sekolah aktif" })).toContainText("5");
  expect(await page.getByRole("button", { name: "Coba lagi" }).count()).toBe(1);
  failSpp = false;
  await spp.getByRole("button", { name: "Coba lagi" }).click();
  await expect(spp.locator(".stat-card", { hasText: "Tingkat penagihan" })).toContainText("87,5%");
  await expect(page.getByRole("button", { name: "Coba lagi" })).toHaveCount(0);
});

test("Admin Pemda: statistik wilayah, tunggakan terbesar (nominal menurun, 0 dibuang), 'Pantau' memilih sekolah", async ({ page }) => {
  const spp = sppFor("school", [{ key: "sc-a", label: "SMP Negeri 1", amount: 1_500_000, students: 4 }, { key: "sc-b", label: "SMP Negeri 2", amount: 4_000_000, students: 7 }, { key: "sc-c", label: "SMP Lunas", amount: 0, students: 0 }]);
  const queries = await mockApi(page, regionAdmin, (path, url) => {
    if (path === "/region/schools") {
      const q = url.searchParams.get("q");
      return envelope(q ? [{ id: "sc-z", name: "SMA Cendekia", npsn: "20123456", city: { code: "32.73", name: "Kota Bandung" } }] : [], 12);
    }
    if (path === "/analytics/spp") return envelope(spp);
    return undefined;
  });
  await page.goto("/hub");
  await expect(page.getByRole("heading", { level: 1, name: "Selamat datang, Sari" })).toBeVisible();
  await expect(page.getByText(/Kota Bandung ·/)).toBeVisible();
  await expect(page.locator(".stat-card", { hasText: "Sekolah di wilayah" })).toContainText("12");
  await expect(page.locator(".stat-card", { hasText: "Tingkat penagihan" })).toContainText("87,5%");
  await expect(page.locator(".stat-card", { hasText: "Siswa menunggak" })).toContainText("9");
  await expect(page.locator(".stat-card", { hasText: "Total tunggakan" })).toContainText("6.200.000");
  const arrears = card(page, "Sekolah dengan tunggakan terbesar");
  await expect(arrears.locator("li.home-row")).toHaveCount(2);
  await expect(arrears.locator("li.home-row").first()).toContainText("SMP Negeri 2");
  await expect(arrears.locator("li.home-row").first()).toContainText("7 siswa menunggak");
  await arrears.locator("li.home-row").first().getByRole("link", { name: "Pantau" }).click();
  await expect(page).toHaveURL(/\/hub\/billing$/);
  expect(JSON.parse((await page.evaluate(() => sessionStorage.getItem("studenthub_school"))) ?? "null")).toEqual({ id: "sc-b", name: "SMP Negeri 2" });
  await page.getByRole("link", { name: "Beranda" }).first().click();
  await expect(page).toHaveURL(/\/hub$/);
  await page.getByLabel("Nama sekolah atau NPSN").fill("cendekia");
  await expect(page.getByRole("list", { name: "Hasil pencarian sekolah" })).toContainText("SMA Cendekia");
  expect(queries).toContain("/region/schools?limit=5&q=cendekia");
  await page.getByRole("list", { name: "Hasil pencarian sekolah" }).getByRole("link", { name: "Pantau" }).click();
  await expect(page).toHaveURL(/\/hub\/students$/);
  expect(JSON.parse((await page.evaluate(() => sessionStorage.getItem("studenthub_school"))) ?? "null")).toEqual({ id: "sc-z", name: "SMA Cendekia" });
});

const incompleteProfile = { educationLevel: null, checkInOpenMinute: 360, startMinute: 435, lateToleranceMinutes: 15, checkInCloseMinute: 600, dayEndMinute: 900, schoolDaysMask: 31, bankName: null, schedule: { checkInOpen: "06:00", checkInClose: "10:00" }, setupChecklist: { hasTermToday: false, nextTermStartDate: null, classCount: 0, subjectCount: 0, activeStudentCount: 0, holidayCount: 0 } };
const zeroSummary = { ...demoSummary, students: { ...demoSummary.students, draft: 0 }, billing: { ...demoSummary.billing, pendingVerification: 0 }, reportCards: { ...demoSummary.reportCards, published: demoSummary.reportCards.activeStudents } };

function adminHandler(summary: unknown, counts: { leave: number; anomalies: number }, profile: unknown): Handler {
  return (path, url) => {
    if (path === "/school/dashboard/summary") return envelope(summary);
    if (path === "/school/profile") return envelope(profile);
    if (path === "/school/leave-requests") return envelope([], counts.leave);
    if (path === "/school/attendance/anomalies") return envelope([], counts.anomalies);
    if (path === "/school/announcements") return envelope([{ id: "n1", title: "Libur semester", status: "PUBLISHED" }]);
    const data = demoAnalyticsRows(`${path}${url.search}`, TODAY);
    return data === undefined ? undefined : envelope(data);
  };
}

test("admin sekolah: urutan checklist -> Perlu ditindaklanjuti -> Kehadiran hari ini; hanya langkah berikutnya primer; baris 0 disembunyikan", async ({ page }) => {
  await mockApi(page, schoolAdmin, adminHandler(demoSummary, { leave: 2, anomalies: 0 }, incompleteProfile));
  await page.goto("/hub");
  const checklist = card(page, "Siapkan sekolahmu");
  await expect(checklist.getByText("2 dari 6 selesai")).toBeVisible();
  await expect(checklist.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "2");
  await expect(checklist.locator("a.button.primary")).toHaveCount(1);
  await expect(checklist.locator("a.button.primary")).toHaveAttribute("href", "/hub/academics");
  const attention = card(page, "Perlu ditindaklanjuti");
  await expect(row(attention, "Izin & sakit menunggu persetujuan").locator(".home-count")).toHaveText("2");
  await expect(row(attention, "Izin & sakit").getByRole("link", { name: "Tinjau" })).toHaveAttribute("href", "/hub/attendance");
  await expect(row(attention, "Bukti transfer menunggu verifikasi").locator(".home-count")).toHaveText("8");
  await expect(row(attention, "Siswa masih draf").locator(".home-count")).toHaveText("12");
  await expect(row(attention, "Rapor belum diterbitkan").locator(".home-count")).toHaveText("204");
  await expect(attention).not.toContainText("Absen beranomali");
  const today = page.locator(".sc-today");
  await expect(today.getByRole("heading", { name: "Kehadiran hari ini" })).toBeVisible();
  await expect(today.getByRole("link", { name: "Lihat peta kehadiran" })).toHaveAttribute("href", "/hub/attendance");
  const [checklistBox, attentionBox, todayBox, statBox, chartBox] = await Promise.all([checklist, attention, today, page.locator(".stat-grid").first(), page.locator(".school-charts")].map(l => l.boundingBox()));
  expect(checklistBox!.y).toBeLessThan(attentionBox!.y);
  expect(attentionBox!.y).toBeLessThanOrEqual(todayBox!.y + 1);
  expect(todayBox!.y + todayBox!.height).toBeLessThanOrEqual(statBox!.y + 1);
  expect(statBox!.y).toBeLessThan(chartBox!.y);
  await expect(page.getByRole("heading", { name: "Pengumuman terbaru" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Pengumuman baru" })).toHaveAttribute("href", "/hub/announcements");
});

test("admin sekolah: semua hitungan 0 -> 'Semua beres hari ini.'", async ({ page }) => {
  await mockApi(page, schoolAdmin, adminHandler(zeroSummary, { leave: 0, anomalies: 0 }, []));
  await page.goto("/hub");
  const attention = card(page, "Perlu ditindaklanjuti");
  await expect(attention).toContainText("Semua beres hari ini.");
  await expect(attention.locator("li.home-row")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Siapkan sekolahmu" })).toHaveCount(0);
});

test("admin sekolah: ringkasan 500 hanya merobohkan kartu yang bergantung padanya; grafik tetap tampil", async ({ page }) => {
  await mockApi(page, schoolAdmin, (path, url) => (path === "/school/dashboard/summary" ? failure : adminHandler(demoSummary, { leave: 1, anomalies: 0 }, [])(path, url)));
  await page.goto("/hub");
  await expect(card(page, "Perlu ditindaklanjuti").getByRole("alert")).toContainText("Layanan sedang bermasalah.");
  await expect(page.locator(".sc-today").getByRole("alert")).toContainText("Layanan sedang bermasalah.");
  await expect(row(card(page, "Perlu ditindaklanjuti"), "Izin & sakit")).toBeVisible();
  await expect(page.locator(".sc-classes .bar-row")).toHaveCount(6);
});

test("HP 390px: beranda admin & super admin tanpa luapan horizontal", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await mockApi(page, superAdmin, superAdminHandler({ ads: 2, topups: 1, sponsors: 3 }));
  await page.goto("/hub");
  await expect(card(page, "Perlu ditinjau").locator("li.home-row")).toHaveCount(3);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
