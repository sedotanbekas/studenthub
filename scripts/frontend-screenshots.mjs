/** Jalankan sesudah pnpm dev; screenshot memakai data demo, tanpa kredensial atau mutasi API. */
import { mkdir } from "node:fs/promises";
import { chromium } from "@playwright/test";

const output = "docs/frontend/screenshots";
const base = process.env.FRONTEND_BASE_URL ?? "http://localhost:3030";
await mkdir(output, { recursive: true });
const browser = await chromium.launch(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE } : {});
const page = await browser.newPage({ viewport: { width: 1440, height: 1050 }, deviceScaleFactor: 1 });
const errors = [];
page.on("pageerror", error => errors.push(error.message));
async function capture(name) {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => !document.documentElement.dataset.splash); // splash screen selesai
  await page.locator(".skeleton").first().waitFor({ state: "hidden" });
  await page.screenshot({ path: `${output}/${name}.png`, fullPage: true, animations: "disabled" });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
  if (overflow) throw new Error(`Halaman ${name} meluap secara horizontal.`);
  console.log(`Screenshot: ${output}/${name}.png`);
}
try {
  await page.goto(base);
  await page.getByRole("heading", { name: "Senang bertemu lagi." }).waitFor();
  await capture("01-login-desktop");
  // Halaman masuk sekolah (demo /s/00000000 hanya ada di luar produksi); tamu, sebelum masuk demo.
  await page.goto(`${base}/s/00000000`);
  await page.getByRole("heading", { level: 1, name: "SMA Cendekia Nusantara", exact: true }).waitFor();
  await capture("13-login-sekolah-desktop");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${base}/s/00000000`);
  await page.getByRole("heading", { level: 1, name: "SMA Cendekia Nusantara", exact: true }).waitFor();
  await capture("14-login-sekolah-mobile");
  await page.setViewportSize({ width: 1440, height: 1050 });
  await page.goto(base);
  await page.getByRole("heading", { name: "Senang bertemu lagi." }).waitFor();
  await page.getByRole("button", { name: "Masuk demo sebagai Admin sekolah" }).click();
  await page.getByRole("heading", { name: /Selamat datang/ }).waitFor();
  await capture("02-dashboard-desktop");
  for (const [route, title, name] of [["students", "Siswa", "03-siswa-desktop"], ["announcements", "Pengumuman", "05-pengumuman-desktop"], ["calendar", "Kalender", "06-kalender-desktop"]]) {
    await page.goto(`${base}/hub/${route}`);
    await page.getByRole("heading", { level: 1, name: title, exact: true }).waitFor();
    await page.locator(".data-panel .skeleton").first().waitFor({ state: "hidden" });
    await page.waitForTimeout(350);
    await capture(name);
    if (route === "students") {
      await page.getByRole("button", { name: "Siswa baru" }).click();
      await page.getByRole("dialog").waitFor();
      await capture("04-formulir-siswa-desktop");
      await page.keyboard.press("Escape");
    }
  }
  await page.goto(`${base}/hub`);
  await page.getByRole("combobox", { name: "Peran demo" }).selectOption("SPONSOR");
  await page.getByRole("navigation").getByRole("link", { name: "Kampanye", exact: true }).click();
  await page.getByRole("heading", { level: 1, name: "Kampanye", exact: true }).waitFor();
  await capture("07-sponsor-desktop");
  await page.getByRole("combobox", { name: "Peran demo" }).selectOption("SCHOOL_ADMIN");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${base}/hub`);
  await page.getByRole("heading", { name: /Selamat datang/ }).waitFor();
  await capture("08-dashboard-mobile");
  await page.goto(`${base}/hub/students`);
  await page.getByRole("button", { name: "Siswa baru" }).click();
  await page.getByRole("dialog").waitFor();
  await capture("09-formulir-mobile");
  await page.keyboard.press("Escape");
  // Beranda siswa (persona Alya) di HP.
  await page.goto(`${base}/hub`);
  await page.getByRole("combobox", { name: "Peran demo" }).selectOption("STUDENT");
  await page.getByRole("heading", { level: 1, name: "Alya Putri Ramadhani" }).waitFor();
  await capture("10-beranda-siswa-mobile");
  // Beranda super admin di desktop.
  await page.setViewportSize({ width: 1440, height: 1050 });
  await page.getByRole("combobox", { name: "Peran demo" }).selectOption("SUPER_ADMIN");
  await page.getByRole("heading", { level: 1, name: /Selamat datang/ }).waitFor();
  await capture("15-beranda-super-admin-desktop");
  // Editor "Identitas sekolah" (admin sekolah demo). Kombinasi bentuk/kepadatan/huruf diatur lewat radio editor
  // (pratinjau panel saja; demo tidak menyimpan), bukan lewat atribut html.
  await page.getByRole("combobox", { name: "Peran demo" }).selectOption("SCHOOL_ADMIN");
  await page.goto(`${base}/hub/school-theme`);
  await page.getByRole("heading", { level: 1, name: "Identitas sekolah", exact: true }).waitFor();
  await capture("16-identitas-sekolah-desktop");
  const choose = name => page.getByRole("radio", { name, exact: true }).check({ force: true });
  await choose("Tegas"); await choose("Ringkas"); await choose("Modern (bawaan)");
  await capture("17-identitas-tegas-ringkas-desktop");
  await choose("Bulat"); await choose("Lega (bawaan)"); await choose("Ramah");
  await capture("18-identitas-bulat-ramah-desktop");
  // Tampilan kontras tinggi lewat sakelar di sidebar (disimpan per perangkat; dimatikan lagi sesudahnya).
  await page.goto(`${base}/hub`);
  await page.getByRole("heading", { name: /Selamat datang/ }).waitFor();
  const contrast = page.getByRole("switch", { name: "Tampilan kontras tinggi" });
  await contrast.check({ force: true });
  await page.waitForFunction(() => document.documentElement.dataset.contrast === "more");
  await capture("19-kontras-tinggi-desktop");
  await contrast.uncheck({ force: true });
  if (errors.length) throw new Error(errors.join("\n"));
} finally { await browser.close(); }
