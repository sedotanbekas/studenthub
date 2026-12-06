import { expect, test, type Page, type Route } from "@playwright/test";
import { markSignedIn } from "./session-cookie";

const envelope = (data: unknown) => ({ success: true, data, error: null, meta: null });
const rootPrimary = (page: Page) => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--primary").trim());
const previewPrimary = (page: Page) => page.getByLabel("Pratinjau", { exact: true }).evaluate(el => getComputedStyle(el).getPropertyValue("--primary").trim());

const SCHOOL_NAME = "SMA Negeri 1 Bandung";
const ALL_PERMISSIONS = ["schools.theme.read", "schools.theme.update", "schools.identity.read", "schools.identity.update"];
const THEME = { primaryColor: "#1d4ed8", secondaryColor: "#0f766e", bannerColor: "#1e3a8a", animationColor: "#38bdf8", logoColor: "#1d4ed8", preset: "nusantara", isCustom: false, updatedAt: null };
const IDENTITY = {
  schoolId: "school1", schoolName: SCHOOL_NAME, npsn: "20219183", displayName: SCHOOL_NAME, shortName: SCHOOL_NAME, tagline: null,
  shape: "seimbang", density: "lega", fontPair: "modern", isCustom: false, logoUrl: null, logoUpdatedAt: null, loginPath: "/s/20219183", updatedAt: null,
};
const PNG_1X1 = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=", "base64");

interface Calls { identityBody?: unknown; themeBody?: unknown; logoRequest?: { contentType: string; body: string } }

/** Sesi akun tiruan (admin utama atau tanpa hak ubah) dengan API /school/identity & /school/theme dipalsukan. */
async function mockAdmin(page: Page, baseURL: string | undefined, permissions: string[] = ALL_PERMISSIONS): Promise<Calls> {
  const calls: Calls = {};
  await markSignedIn(page, baseURL);
  const me = { user: { id: "user1", name: "Admin Sekolah", email: "admin@example.test", role: "SCHOOL_ADMIN", mustChangePassword: false, totpEnrollmentRequired: false }, school: { id: "school1", name: SCHOOL_NAME, timezone: "WIB" }, sponsor: null, permissions };
  await page.route("**/api/web/**", async (route: Route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname.replace("/api/web", "");
    if (path === "/school/identity" && request.method() === "PUT") { calls.identityBody = request.postDataJSON(); return route.fulfill({ json: envelope({ ...IDENTITY, ...(calls.identityBody as object) }) }); }
    if (path === "/school/theme" && request.method() === "PUT") { calls.themeBody = request.postDataJSON(); return route.fulfill({ json: envelope(THEME) }); }
    if (path === "/school/identity/logo" && request.method() === "POST") {
      calls.logoRequest = { contentType: request.headers()["content-type"] ?? "", body: request.postDataBuffer()?.toString("latin1") ?? "" };
      return route.fulfill({ json: envelope({ ...IDENTITY, logoUrl: "/api/v1/public/schools/school1/logo?v=1" }) });
    }
    const data = path === "/auth/me" ? me : path === "/school/identity" ? IDENTITY : path === "/school/theme" ? THEME : path === "/notifications/unread-count" ? { total: 0 } : [];
    return route.fulfill({ json: envelope(data) });
  });
  return calls;
}

test("demo: pratinjau hanya di panel, simpan warna berlaku untuk siswa dan hilang saat keluar demo", async ({ page }) => {
  await page.goto("/hub");
  await page.getByRole("button", { name: "Masuk demo sebagai Admin sekolah" }).click();
  await page.goto("/hub/school-theme");
  await expect(page.getByRole("heading", { level: 1, name: "Identitas sekolah" })).toBeVisible();
  await page.getByRole("button", { name: "Hijau Madani" }).click();
  expect(await previewPrimary(page)).toBe("#15803d");
  expect(await rootPrimary(page)).toBe("#1d4ed8");
  await page.getByRole("button", { name: "Simpan identitas" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Warna demo diterapkan" })).toBeVisible();
  await page.getByRole("combobox", { name: "Peran demo" }).selectOption("STUDENT");
  await expect(page.getByRole("heading", { level: 1, name: "Alya Putri Ramadhani" })).toBeVisible();
  expect(await rootPrimary(page)).toBe("#15803d");
  await page.getByRole("button", { name: "Keluar demo" }).click();
  await expect(page.getByRole("heading", { name: "Senang bertemu lagi." })).toBeVisible();
  expect(await rootPrimary(page)).toBe("#1d4ed8");
});

test("bentuk, kepadatan, dan huruf hanya mengubah pratinjau (atribut :root tidak berubah)", async ({ page, baseURL }) => {
  await mockAdmin(page, baseURL);
  await page.goto("/hub/school-theme");
  const preview = page.getByLabel("Pratinjau", { exact: true });
  await expect(preview).toHaveAttribute("data-shape", "seimbang");
  await page.getByRole("radio", { name: "Bulat" }).check();
  await page.getByRole("radio", { name: "Ringkas" }).check();
  await page.getByRole("radio", { name: /^Klasik/ }).check();
  await expect(preview).toHaveAttribute("data-shape", "bulat");
  await expect(preview).toHaveAttribute("data-density", "ringkas");
  await expect(preview).toHaveAttribute("data-font", "klasik");
  expect(await page.evaluate(() => document.documentElement.dataset.shape ?? null)).not.toBe("bulat");
});

test("simpan: PUT /school/identity berisi enam kunci; nilai bawaan dikirim null", async ({ page, baseURL }) => {
  const calls = await mockAdmin(page, baseURL);
  await page.goto("/hub/school-theme");
  const save = page.getByRole("button", { name: "Simpan identitas" });
  await expect(save).toBeDisabled();
  await page.getByLabel("Tagline").fill("Unggul dan berkarakter");
  await expect(page.getByText("22/100")).toBeVisible();
  await save.click();
  await expect(page.getByRole("status").filter({ hasText: "Identitas sekolah disimpan" })).toBeVisible();
  expect(calls.identityBody).toEqual({ displayName: null, shortName: null, tagline: "Unggul dan berkarakter", shape: "seimbang", density: "lega", fontPair: "modern" });
  expect(calls.themeBody).toBeUndefined();
  await expect(save).toBeDisabled();
});

test("simpan warna dan nama khusus: tema lalu identitas; pilihan non-bawaan ikut terkirim", async ({ page, baseURL }) => {
  const calls = await mockAdmin(page, baseURL);
  await page.goto("/hub/school-theme");
  await page.getByRole("button", { name: "Hijau Madani" }).click();
  await page.getByLabel("Nama tampilan").fill("SMANSA Bandung");
  await page.getByLabel("Nama singkat").fill("SMANSA");
  await page.getByRole("radio", { name: "Tegas" }).check();
  await page.getByRole("button", { name: "Simpan identitas" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Identitas sekolah disimpan" })).toBeVisible();
  expect(calls.themeBody).toMatchObject({ primaryColor: "#15803d", preset: "madani" });
  expect(calls.identityBody).toEqual({ displayName: "SMANSA Bandung", shortName: "SMANSA", tagline: null, shape: "tegas", density: "lega", fontPair: "modern" });
});

test("logo: berkas salah ditolak di tempat; unggahan sah dikirim multipart dengan kolom file", async ({ page, baseURL }) => {
  const calls = await mockAdmin(page, baseURL);
  await page.goto("/hub/school-theme");
  const file = page.getByTestId("logo-file");
  await file.setInputFiles({ name: "logo.gif", mimeType: "image/gif", buffer: Buffer.from("GIF89a") });
  await expect(page.getByRole("alert").filter({ hasText: "Logo harus berupa gambar JPEG, PNG, atau WebP." })).toBeVisible();
  expect(calls.logoRequest).toBeUndefined();
  await file.setInputFiles({ name: "logo.png", mimeType: "image/png", buffer: PNG_1X1 });
  await expect(page.getByRole("status").filter({ hasText: "Logo sekolah diperbarui." })).toBeVisible();
  expect(calls.logoRequest?.contentType).toContain("multipart/form-data");
  expect(calls.logoRequest?.body).toContain('name="file"');
  await expect(page.getByRole("button", { name: "Ganti logo" })).toBeVisible();
});

test("tanpa hak ubah identitas: isian nonaktif dan ada penjelasan admin utama", async ({ page, baseURL }) => {
  await mockAdmin(page, baseURL, ["schools.theme.read", "schools.theme.update", "schools.identity.read"]);
  await page.goto("/hub/school-theme");
  await expect(page.getByText("Hanya admin utama sekolah yang dapat mengubah identitas sekolah.")).toBeVisible();
  await expect(page.getByLabel("Nama tampilan")).toBeDisabled();
  await expect(page.getByRole("button", { name: "Hijau Madani" })).toBeDisabled();
  await expect(page.getByRole("button", { name: "Unggah logo" })).toBeDisabled();
});

test("warna primer mirip merah bahaya menampilkan peringatan", async ({ page, baseURL }) => {
  await mockAdmin(page, baseURL);
  await page.goto("/hub/school-theme");
  await expect(page.getByText("Warna primer mirip merah tanda bahaya.")).toHaveCount(0);
  await page.getByLabel("Warna primer", { exact: true }).fill("#b91c1c");
  await expect(page.getByText("Warna primer mirip merah tanda bahaya. Tombol utama bisa disangka tombol hapus.")).toBeVisible();
});

test("nama tampilan tak sah: galat di tempat dan tombol simpan nonaktif", async ({ page, baseURL }) => {
  await mockAdmin(page, baseURL);
  await page.goto("/hub/school-theme");
  await page.getByLabel("Nama tampilan").fill("A");
  await expect(page.getByRole("alert").filter({ hasText: "Nama tampilan 2–60 karakter" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Simpan identitas" })).toBeDisabled();
});

test("perubahan belum tersimpan: tautan keluar meminta konfirmasi 'Buang perubahan?'", async ({ page, baseURL }) => {
  await mockAdmin(page, baseURL);
  await page.goto("/hub/school-theme");
  await page.getByLabel("Tagline").fill("Belum disimpan");
  await page.locator('a[href="/hub"]:visible').first().click();
  const dialog = page.getByRole("alertdialog", { name: "Buang perubahan?" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Kembali mengisi" })).toBeFocused();
  await dialog.getByRole("button", { name: "Kembali mengisi" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page).toHaveURL(/\/hub\/school-theme$/);
  await page.locator('a[href="/hub"]:visible').first().click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Buang perubahan" }).click();
  await expect(page).toHaveURL(/\/hub$/);
});

test("Cari menu (Ctrl+K, Enter) tidak melewati penjaga perubahan belum tersimpan", async ({ page, baseURL }) => {
  await mockAdmin(page, baseURL);
  await page.goto("/hub/school-theme");
  await page.getByLabel("Tagline").fill("Belum disimpan");
  await page.keyboard.press("Control+k");
  await expect(page.getByRole("combobox")).toBeFocused();
  await page.keyboard.type("beranda");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("alertdialog", { name: "Buang perubahan?" })).toBeVisible();
  await expect(page).toHaveURL(/\/hub\/school-theme$/);
});

test("nama singkat bawaan tampil sebagai placeholder dan tidak membeku saat nama tampilan diubah", async ({ page, baseURL }) => {
  const calls = await mockAdmin(page, baseURL);
  await page.goto("/hub/school-theme");
  const short = page.getByLabel("Nama singkat");
  await expect(short).toHaveValue("");
  await expect(short).toHaveAttribute("placeholder", /\S/);
  await page.getByLabel("Nama tampilan").fill("SMANSA Bandung");
  await page.getByRole("button", { name: "Simpan identitas" }).click();
  await expect.poll(() => (calls.identityBody as { shortName?: unknown } | undefined)?.shortName).toBeNull();
});

test("super admin tanpa sekolah terpilih: ajakan memilih sekolah membuka pengalih sekolah", async ({ page, baseURL }) => {
  await markSignedIn(page, baseURL);
  const me = { user: { id: "sa1", name: "Super Admin", email: "sa@example.test", role: "SUPER_ADMIN", mustChangePassword: false, totpEnrollmentRequired: false }, school: null, sponsor: null, permissions: ALL_PERMISSIONS };
  await page.route("**/api/web/**", route => {
    const path = new URL(route.request().url()).pathname.replace("/api/web", "");
    return route.fulfill({ json: envelope(path === "/auth/me" ? me : []) });
  });
  await page.goto("/hub/school-theme");
  await expect(page.getByRole("heading", { name: "Pilih sekolah untuk mengatur identitasnya" })).toBeVisible();
  await page.evaluate(() => { (window as unknown as { __opened: number }).__opened = 0; window.addEventListener("studenthub:open-school-switcher", () => { (window as unknown as { __opened: number }).__opened += 1; }); });
  await page.getByRole("main").getByRole("button", { name: "Pilih sekolah", exact: true }).click();
  expect(await page.evaluate(() => (window as unknown as { __opened: number }).__opened)).toBe(1);
});
