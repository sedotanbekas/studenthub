import { expect, test, type Page } from "@playwright/test";
import { operations } from "../../src/lib/frontend/catalog";
import { demoSummary } from "../../src/lib/frontend/demo";
import { DEMO_PUBLIC_SCHOOL } from "../../src/lib/frontend/demo-school";
import { markSignedIn } from "./session-cookie";

/**
 * Halaman masuk sekolah /s/<NPSN> (06-ui-ux §5.8, §8.10): identitas sekolah dominan, tanpa demo, noindex, tidak ditemukan
 * ramah, dialihkan bila sudah bersesi, asal masuk -> keluar kembali ke /s, petunjuk jenis akun, dan cache tampilan yang tidak
 * terhapus oleh kerangka. Sekolah demo /s/00000000 ada di luar produksi; API web di-mock.
 */
const DEMO_PATH = "/s/00000000";
const MADANI_PRIMARY = DEMO_PUBLIC_SCHOOL.colors.primaryColor;
const envelope = (data: unknown, meta: unknown = null) => ({ success: true, data, error: null, meta });

const student = {
  user: { id: "student1", name: "Alya Putri", email: "alya@example.test", role: "STUDENT", mustChangePassword: false, totpEnrollmentRequired: false },
  school: {
    id: "school1", name: DEMO_PUBLIC_SCHOOL.displayName, timezone: "WIB", loginPath: DEMO_PATH,
    identity: { displayName: DEMO_PUBLIC_SCHOOL.displayName, shortName: DEMO_PUBLIC_SCHOOL.shortName, tagline: DEMO_PUBLIC_SCHOOL.tagline, shape: "bulat", density: "lega", fontPair: "ramah", logoUrl: null },
    theme: { preset: "madani", isCustom: false, updatedAt: null, ...DEMO_PUBLIC_SCHOOL.colors },
  },
  sponsor: null,
  permissions: [...new Set(operations.map(o => o.action))],
};
const otherSchoolStudent = { ...student, school: { ...student.school, name: "SMA Lain", loginPath: "/s/11111111" } };
const superAdmin = { user: { ...student.user, id: "sa1", name: "Super Admin", role: "SUPER_ADMIN" }, school: null, sponsor: null, permissions: student.permissions };

/** API web tiruan: tamu tanpa sesi lama; POST /auth/login memasang sesi `identity`; keluar mengosongkannya. */
async function mockApi(page: Page, identity: unknown, extra: (path: string) => unknown = () => undefined): Promise<{ calls: string[] }> {
  const calls: string[] = [];
  let active = false;
  await page.route("**/api/web/**", route => {
    const url = new URL(route.request().url());
    const path = url.pathname.replace("/api/web", "");
    calls.push(`${route.request().method()} ${path}${url.search}`);
    if (path === "/auth/login") { active = true; return route.fulfill({ json: envelope({ ok: true }) }); }
    if (path === "/auth/logout") { active = false; return route.fulfill({ json: envelope({ ok: true }) }); }
    if (path === "/session") return route.fulfill({ json: envelope({ active }) });
    if (path === "/auth/me") return route.fulfill({ json: envelope(identity) });
    const custom = extra(path);
    if (custom !== undefined) return route.fulfill({ json: envelope(custom, { page: 1, total: 0, limit: 20, totalPages: 0 }) });
    const data = path === "/school/dashboard/summary" ? demoSummary : path === "/notifications/unread-count" ? { total: 0 } : [];
    return route.fulfill({ json: envelope(data, { page: 1, total: 0, limit: 20, totalPages: 0 }) });
  });
  return { calls };
}

async function signIn(page: Page, identifier = "1234567890") {
  await page.getByLabel("NISN, NPSN, atau email").fill(identifier);
  await page.locator('input[name="password"]').fill("rahasia123");
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
}

test("identitas sekolah: h1 nama, tagline, kota, didukung studenthub.id, noindex, tanpa demo picker; warna hanya di halaman ini", async ({ page }) => {
  await page.goto(DEMO_PATH);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("SMA Cendekia Nusantara");
  await expect(page.getByText("Belajar tekun, tumbuh bersama.")).toBeVisible();
  await expect(page.getByText("Kota Bandung")).toBeVisible();
  await expect(page.locator(".login-identity").getByText("didukung studenthub.id")).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "Masuk ke SMA Cendekia" })).toBeVisible();
  await expect(page.getByLabel("NISN, NPSN, atau email")).toBeVisible();
  await expect(page).toHaveTitle("SMA Cendekia Nusantara — Masuk");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  await expect(page.getByRole("button", { name: /Masuk demo sebagai/ })).toHaveCount(0);
  await expect(page.getByText("Coba tanpa login")).toHaveCount(0);
  const scope = page.locator("main[data-identity-scope]");
  await expect(scope).toHaveAttribute("data-shape", "bulat");
  expect(await scope.evaluate(el => getComputedStyle(el).getPropertyValue("--primary").trim())).toBe(MADANI_PRIMARY);
  const root = await page.evaluate(() => ({ primary: document.documentElement.style.getPropertyValue("--primary"), shape: document.documentElement.dataset.shape ?? null }));
  expect(root, "tamu: tidak ada warna/bentuk sekolah di :root").toEqual({ primary: "", shape: null });
});

test("cache tampilan ditulis halaman /s dan tidak dihapus kerangka tamu", async ({ page }) => {
  await page.goto(DEMO_PATH);
  await page.waitForLoadState("networkidle");
  const cache = await page.evaluate(() => localStorage.getItem("studenthub_identity"));
  expect(cache).not.toBeNull();
  expect(JSON.parse(cache ?? "{}")).toMatchObject({ v: 1, shape: "bulat", font: "ramah", name: "SMA Cendekia", loginPath: DEMO_PATH });
});

test("NPSN salah format / tidak dikenal: halaman ramah dengan tautan ke halaman masuk", async ({ page }) => {
  for (const path of ["/s/123", "/s/99999999"]) {
    await page.goto(path);
    await expect(page.getByText("Halaman sekolah tidak ditemukan", { exact: true })).toBeVisible();
    await expect(page.getByText("Periksa NPSN di alamat")).toBeVisible();
    await expect(page.getByRole("link", { name: "Ke halaman masuk" })).toHaveAttribute("href", "/hub");
    await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);
  }
});

test("penanda sesi: /s dialihkan ke /hub", async ({ page }) => {
  await markSignedIn(page);
  await mockApi(page, student);
  await page.goto(DEMO_PATH);
  await expect(page).toHaveURL(/\/hub$/);
});

test("petunjuk jenis akun mengikuti ketikan (spasi diabaikan) dan teks lupa kata sandi menyesuaikan", async ({ page }) => {
  await page.goto(DEMO_PATH);
  const hint = page.locator("#identifier-hint");
  const identifier = page.getByLabel("NISN, NPSN, atau email");
  await expect(page.getByText("Lupa kata sandi? Hubungi admin sekolah.")).toBeVisible();
  await identifier.fill(" 0012 3456 78 ");
  await expect(hint).toHaveText("Masuk sebagai siswa (NISN).");
  await expect(page.getByText("Minta admin sekolah mengatur ulang kata sandimu.")).toBeVisible();
  await identifier.fill("2021-9183");
  await expect(hint).toHaveText("Masuk sebagai admin sekolah (NPSN).");
  await expect(page.getByText("Hubungi admin utama sekolah atau tim studenthub.id.")).toBeVisible();
  await identifier.fill("admin@sekolah.id");
  await expect(hint).toHaveText("Masuk dengan email.");
  await identifier.fill("12345");
  await expect(hint).toHaveText("NISN 10 digit, NPSN 8 digit.");
  await expect(hint).toHaveAttribute("aria-live", "polite");
});

test("login umum /hub memakai formulir yang sama (petunjuk NISN) dan tidak memakai warna sekolah", async ({ page }) => {
  await page.goto("/hub");
  await expect(page.getByRole("heading", { name: "Senang bertemu lagi." })).toBeVisible();
  await page.getByLabel("NISN, NPSN, atau email").fill("0012345678");
  await expect(page.locator("#identifier-hint")).toHaveText("Masuk sebagai siswa (NISN).");
  expect(await page.evaluate(() => ({ shape: document.documentElement.dataset.shape ?? null, scope: document.querySelector("[data-identity-scope]") !== null }))).toEqual({ shape: null, scope: false });
});

test("masuk dari /s: kerangka bernuansa sekolah tanpa kedip, keluar kembali ke /s; login umum menghapus asal", async ({ page }) => {
  await mockApi(page, student);
  await page.goto(DEMO_PATH);
  await signIn(page);
  await expect(page).toHaveURL(/\/hub$/);
  await expect(page.locator("html")).toHaveAttribute("data-shape", "bulat");
  expect(await page.evaluate(() => localStorage.getItem("studenthub_login_origin"))).toBe(DEMO_PATH);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("studenthub_identity") ?? "null")?.name)).toBe("SMA Cendekia");
  await page.getByRole("button", { name: /Keluar dari akun/ }).click();
  await expect(page).toHaveURL(new RegExp(`${DEMO_PATH}$`));
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("SMA Cendekia Nusantara");
  expect(await page.evaluate(() => localStorage.getItem("studenthub_identity")), "cache sekolah ditulis ulang oleh halaman /s").not.toBeNull();
  expect(await page.evaluate(() => localStorage.getItem("studenthub_login_origin")), "asal dipakai sekali").toBeNull();
});

test("masuk dari /hub (umum): keluar kembali ke /hub", async ({ page }) => {
  await mockApi(page, student);
  await page.goto("/hub");
  await page.getByLabel("NISN, NPSN, atau email").fill("1234567890");
  await page.locator('input[name="password"]').fill("rahasia123");
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("data-shape", "bulat");
  await page.getByRole("button", { name: /Keluar dari akun/ }).click();
  await expect(page).toHaveURL(/\/hub$/);
  await expect(page.getByRole("heading", { name: "Senang bertemu lagi." })).toBeVisible();
});

test("siswa sekolah lain masuk dari /s: mendarat di sekolahnya sendiri dengan toast", async ({ page }) => {
  await mockApi(page, otherSchoolStudent);
  await page.goto(DEMO_PATH);
  await signIn(page);
  await expect(page.getByRole("status").filter({ hasText: "Akunmu terdaftar di SMA Lain" })).toBeVisible();
  await expect(page).toHaveURL(/\/hub$/);
  expect(await page.evaluate(() => localStorage.getItem("studenthub_login_origin")), "asal = halaman masuk sekolahnya sendiri").toBe("/s/11111111");
  await page.getByRole("button", { name: /Keluar dari akun/ }).click();
  await expect(page).toHaveURL(/\/s\/11111111$/);
});

test("super admin masuk dari /s: sekolah itu terpilih lewat pencarian NPSN; di luar cakupan -> toast", async ({ page }) => {
  const { calls } = await mockApi(page, superAdmin, path => path === "/platform/schools" ? [{ id: "school-x", name: "SMA Cendekia Nusantara", npsn: "00000000", city: { name: "Kota Bandung" } }] : undefined);
  await page.goto(DEMO_PATH);
  await signIn(page, "admin@studenthub.id");
  await expect(page).toHaveURL(/\/hub$/);
  expect(calls.some(c => c.startsWith("GET /platform/schools?") && c.includes("q=00000000"))).toBe(true);
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem("studenthub_school"))).toBe(JSON.stringify({ id: "school-x", name: "SMA Cendekia Nusantara" }));
});

test("super admin tanpa sekolah itu di daftar: toast di luar cakupan, tanpa sekolah terpilih", async ({ page }) => {
  await mockApi(page, superAdmin, path => path === "/platform/schools" ? [] : undefined);
  await page.goto(DEMO_PATH);
  await signIn(page, "admin@studenthub.id");
  await expect(page.getByRole("status").filter({ hasText: "Sekolah ini di luar cakupan akunmu." })).toBeVisible();
  expect(await page.evaluate(() => sessionStorage.getItem("studenthub_school"))).toBeNull();
});

test("HP 390px: panel identitas di atas formulir, tanpa luapan horizontal", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(DEMO_PATH);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const [identity, form] = await Promise.all([page.locator(".login-identity").boundingBox(), page.locator(".login-box").boundingBox()]);
  expect(identity && form && identity.y < form.y).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
