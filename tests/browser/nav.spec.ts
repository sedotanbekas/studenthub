import { expect, test, type Page } from "@playwright/test";
import { operations } from "../../src/lib/frontend/catalog";
import { buildAppearance, resolveIdentity, serializeAppearance } from "../../src/lib/schools/identity-rules";
import { DEFAULT_THEME, resolveTheme } from "../../src/lib/schools/theme-rules";
import { markSignedIn } from "./session-cookie";

/**
 * Kerangka baru (spesifikasi 06-ui-ux §6.3, §6.5-§6.7, §5.7): sidebar bergrup & auto-buka, pengalih sekolah,
 * Cari menu (Ctrl+K), sakelar kontras, tab bar HP, dan tampilan sekolah tanpa kedip.
 */
const envelope = (data: unknown, meta: unknown = null) => ({ success: true, data, error: null, meta });
const permissions = [...new Set(operations.map(o => o.action))];
const superAdmin = { user: { id: "sa1", name: "Super Admin", email: "sa@example.test", role: "SUPER_ADMIN", mustChangePassword: false, totpEnrollmentRequired: false }, school: null, sponsor: null, permissions };
const schoolAdmin = {
  user: { id: "ad1", name: "Admin Sekolah", email: "admin@example.test", role: "SCHOOL_ADMIN", mustChangePassword: false, totpEnrollmentRequired: false },
  school: { id: "school1", name: "Sekolah Pengujian", timezone: "WIB" }, sponsor: null, permissions,
};

async function demoAs(page: Page, label: string) {
  await page.goto("/hub");
  await page.getByRole("button", { name: `Masuk demo sebagai ${label}` }).click();
}
const sidebar = (page: Page) => page.getByRole("navigation", { name: "Navigasi utama" });

test("admin demo: urutan grup persis; PENGATURAN tertutup lalu terbuka otomatis di halaman Identitas sekolah", async ({ page }) => {
  await demoAs(page, "Admin sekolah");
  await expect(page.getByRole("heading", { name: /Selamat datang/ })).toBeVisible();
  await expect(sidebar(page).locator(".nav-label")).toHaveText(["HARIAN", "DATA SEKOLAH", "KEUANGAN", "PENGATURAN", "AKUN"]);
  const toggle = sidebar(page).getByRole("button", { name: /PENGATURAN/ });
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(sidebar(page).getByRole("link", { name: "Identitas sekolah" })).toBeHidden();
  await page.goto("/hub/school-theme");
  await expect(sidebar(page).getByRole("button", { name: /PENGATURAN/ })).toHaveAttribute("aria-expanded", "true");
  await expect(sidebar(page).getByRole("link", { name: "Identitas sekolah" })).toHaveAttribute("aria-current", "page");
  // Dibuka manual lalu disimpan: tetap terbuka setelah muat ulang di halaman lain.
  await page.goto("/hub/students");
  await sidebar(page).getByRole("button", { name: /PENGATURAN/ }).click();
  await expect(sidebar(page).getByRole("link", { name: "Pengaturan sekolah" })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("studenthub_nav_groups"))).toContain("\"pengaturan\":true");
});

async function mockSuperAdmin(page: Page) {
  await markSignedIn(page);
  await page.route("**/api/web/**", route => {
    const url = new URL(route.request().url());
    const path = url.pathname.replace("/api/web", "");
    if (path === "/auth/me") return route.fulfill({ json: envelope(superAdmin) });
    if (path === "/platform/schools") {
      const q = url.searchParams.get("q") ?? "";
      const rows = [{ id: "sc9", name: "SMA Contoh Sembilan", npsn: "20999999", city: { code: "3273", name: "Bandung" }, isActive: true }];
      return route.fulfill({ json: envelope(rows.filter(r => r.name.toLowerCase().includes(q.toLowerCase())), { page: 1, total: 1, totalPages: 1 }) });
    }
    return route.fulfill({ json: envelope(path === "/notifications/unread-count" ? { total: 0 } : [], { page: 1, total: 0, totalPages: 1 }) });
  });
}

test("super admin tanpa sekolah: 'Pilih sekolah dulu'; pengalih mencari, memilih, lalu grup terbuka dan pilihan tersimpan", async ({ page }) => {
  await mockSuperAdmin(page);
  await page.goto("/hub");
  await expect(sidebar(page).getByRole("button", { name: /SEKOLAH TERPILIH/ })).toContainText("Pilih sekolah dulu");
  await expect(sidebar(page).getByRole("button", { name: /SEKOLAH TERPILIH/ })).toHaveAttribute("aria-expanded", "false");
  await page.getByRole("button", { name: /Sekolah terpilih/ }).click();
  const dialog = page.getByRole("dialog", { name: "Pilih sekolah" });
  await expect(dialog).toBeVisible();
  await dialog.getByLabel("Cari sekolah").fill("contoh");
  await dialog.getByRole("button", { name: /SMA Contoh Sembilan/ }).click();
  await expect(dialog).toHaveCount(0);
  await expect(sidebar(page).getByRole("button", { name: /SEKOLAH TERPILIH/ })).toHaveAttribute("aria-expanded", "true");
  await expect(sidebar(page).getByRole("button", { name: /SEKOLAH TERPILIH/ })).toContainText("SMA Contoh Sembilan");
  expect(JSON.parse((await page.evaluate(() => sessionStorage.getItem("studenthub_school"))) ?? "null")).toEqual({ id: "sc9", name: "SMA Contoh Sembilan" });
  // Event kontrak antar-paket membuka dialog yang sama.
  await page.evaluate(() => window.dispatchEvent(new CustomEvent("studenthub:open-school-switcher")));
  await expect(page.getByRole("dialog", { name: "Pilih sekolah" })).toBeVisible();
  await page.getByRole("button", { name: "Hapus pilihan" }).click();
  expect(await page.evaluate(() => sessionStorage.getItem("studenthub_school"))).toBeNull();
});

test("Ctrl+K membuka Cari menu; 'absen' -> Kehadiran pertama; Enter berpindah; tanpa hasil ada petunjuk", async ({ page }) => {
  await demoAs(page, "Admin sekolah");
  await expect(page.getByRole("heading", { name: /Selamat datang/ })).toBeVisible();
  await page.keyboard.press("Control+k");
  const dialog = page.getByRole("dialog", { name: "Cari menu" });
  await expect(dialog).toBeVisible();
  const box = dialog.getByRole("combobox");
  // Fokus pertama dialog = kolom cari (data-autofocus), jadi ketikan langsung masuk.
  await expect(box).toBeFocused();
  await page.keyboard.type("zzz");
  await expect(box).toHaveValue("zzz");
  await expect(dialog.getByText("Tidak ada menu yang cocok.")).toBeVisible();
  await expect(dialog.getByText("Coba kata lain, mis. absen, SPP, atau guru.")).toBeVisible();
  await box.press("Control+a");
  await page.keyboard.type("absen");
  await expect(dialog.getByRole("option").first()).toContainText("Kehadiran");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/hub\/attendance$/);
  await expect(dialog).toHaveCount(0);
  await page.getByRole("button", { name: "Cari menu", exact: true }).first().click();
  await expect(page.getByRole("dialog", { name: "Cari menu" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("sakelar kontras: html[data-contrast=more] bertahan setelah muat ulang; kunci kaca lama dimigrasi sekali", async ({ page }) => {
  await demoAs(page, "Admin sekolah");
  await expect(page.getByRole("heading", { name: /Selamat datang/ })).toBeVisible();
  await page.getByRole("switch", { name: "Tampilan kontras tinggi" }).check();
  await expect(page.locator("html")).toHaveAttribute("data-contrast", "more");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-contrast", "more");
  await expect(page.getByRole("switch", { name: "Tampilan kontras tinggi" })).toBeChecked();
  await page.getByRole("switch", { name: "Tampilan kontras tinggi" }).uncheck();
  await expect(page.locator("html")).not.toHaveAttribute("data-contrast", "more");
  expect(await page.evaluate(() => localStorage.getItem("studenthub_contrast"))).toBeNull();
  await page.evaluate(() => localStorage.setItem("studenthub_glass", "off"));
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-contrast", "more");
  expect(await page.evaluate(() => [localStorage.getItem("studenthub_contrast"), localStorage.getItem("studenthub_glass")])).toEqual(["more", null]);
});

test("HP 390px siswa: tab bar Beranda, Kehadiran, Rapor, Tagihan, Menu; tanpa luapan horizontal", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await demoAs(page, "Siswa · Alya");
  await expect(page.getByRole("heading", { level: 1, name: "Alya Putri Ramadhani" })).toBeVisible();
  const bar = page.getByRole("navigation", { name: "Navigasi cepat" });
  await expect(bar.locator(".tab-item")).toHaveText(["Beranda", "Kehadiran", "Rapor", "Tagihan", "Menu"]);
  await expect(bar.getByRole("button", { name: "Menu, buka navigasi" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await bar.getByRole("button", { name: "Menu, buka navigasi" }).click();
  await expect(sidebar(page).getByRole("link", { name: "Keamanan akun" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("Ctrl+K tepat setelah kerangka muncul tidak terlewat (listener dipasang sekali saat mount)", async ({ page }) => {
  await page.addInitScript(() => {
    const fire = () => {
      if (!document.querySelector(".app-shell")) return false;
      const event = new KeyboardEvent("keydown", { key: "k", ctrlKey: true, bubbles: true, cancelable: true });
      document.dispatchEvent(event);
      (window as unknown as { __ctrlKPrevented: boolean }).__ctrlKPrevented = event.defaultPrevented;
      return true;
    };
    const watch = new MutationObserver(() => { if (fire()) watch.disconnect(); });
    document.addEventListener("DOMContentLoaded", () => watch.observe(document.documentElement, { childList: true, subtree: true }));
  });
  await demoAs(page, "Admin sekolah");
  await expect(page.getByRole("dialog", { name: "Cari menu" })).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { __ctrlKPrevented?: boolean }).__ctrlKPrevented)).toBe(true);
});

test("HP 390px: laci memfokuskan Beranda; Escape mengembalikan fokus ke tombol Menu; Cari menu dari laci kembali ke tombol Menu", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await demoAs(page, "Siswa · Alya");
  await expect(page.getByRole("heading", { level: 1, name: "Alya Putri Ramadhani" })).toBeVisible();
  const menu = page.getByRole("navigation", { name: "Navigasi cepat" }).getByRole("button", { name: "Menu, buka navigasi" });
  await menu.click();
  await expect(sidebar(page).getByRole("link", { name: "Beranda" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(menu).toBeFocused();
  await menu.click();
  await page.locator(".sidebar .menu-search-trigger").click();
  await expect(page.getByRole("dialog", { name: "Cari menu" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(menu).toBeFocused();
});

const cache = () => serializeAppearance(buildAppearance({
  colors: resolveTheme({ ...DEFAULT_THEME, primaryColor: "#15803d" }),
  identity: { ...resolveIdentity(null, "Sekolah Pengujian"), shape: "bulat", density: "ringkas", fontPair: "ramah" },
  logoUrl: null, loginPath: null,
}));
const captureAtDomReady = (page: Page, raw: string) => page.addInitScript(stored => {
  localStorage.setItem("studenthub_identity", stored);
  document.addEventListener("DOMContentLoaded", () => {
    const root = document.documentElement;
    (window as unknown as { __boot: unknown }).__boot = { shape: root.dataset.shape ?? null, font: root.dataset.font ?? null, primary: root.style.getPropertyValue("--primary") };
  });
}, raw);

test("tanpa kedip: cache sah + penanda sesi -> data-shape & warna sekolah sudah terpasang saat DOMContentLoaded", async ({ page }) => {
  await captureAtDomReady(page, cache());
  await markSignedIn(page);
  await page.route("**/api/web/**", route => {
    const path = new URL(route.request().url()).pathname.replace("/api/web", "");
    return route.fulfill({ json: envelope(path === "/auth/me" ? schoolAdmin : path === "/notifications/unread-count" ? { total: 0 } : [], { page: 1, total: 0, totalPages: 1 }) });
  });
  await page.goto("/hub");
  expect(await page.evaluate(() => (window as unknown as { __boot: unknown }).__boot)).toEqual({ shape: "bulat", font: "ramah", primary: "#15803d" });
});

test("tamu tidak pernah menerima tampilan sekolah, walau cache ada", async ({ page }) => {
  await captureAtDomReady(page, cache());
  await page.goto("/hub");
  await expect(page.getByRole("heading", { name: "Senang bertemu lagi." })).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { __boot: unknown }).__boot)).toEqual({ shape: null, font: null, primary: "" });
  await expect(page.locator("html")).not.toHaveAttribute("data-shape", /.+/);
});
