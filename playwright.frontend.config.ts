import { defineConfig } from "@playwright/test";
// Port dapat diatur agar beberapa worktree menjalankan uji browser bersamaan.
const port = Number(process.env.PW_FRONTEND_PORT ?? 3030);
export default defineConfig({
  testDir: "./tests/browser",
  workers: 1,
  timeout: 45000,
  reporter: "list",
  use: {
    baseURL: `http://localhost:${port}`,
    viewport: { width: 1440, height: 1000 },
    // /sw.js punya handler fetch (halaman offline) & didaftarkan untuk akun yang masuk; permintaan dari halaman yang
    // dikendalikan service worker tidak dicegat page.route (mock /api/web). Uji SW sendiri: tests/browser/offline.spec.ts.
    serviceWorkers: "block",
    launchOptions: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE } : {},
    screenshot: "only-on-failure",
  },
  webServer: { command: `pnpm dev -p ${port}`, url: `http://localhost:${port}`, reuseExistingServer: true, timeout: 120000, env: { TZ: "UTC" } },
});
