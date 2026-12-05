import type { Metadata, Viewport } from "next";
import { FONT_CLASSNAMES } from "@/lib/frontend/fonts";
import "../styles/layers.css";
import "../styles/tokens/primitives.css";
import "../styles/tokens/school.css";
import "../styles/tokens/semantic.css";
import "../styles/tokens/modes.css";
import "../styles/base/reset.css";
import "../styles/base/typography.css";
import "../styles/base/forms.css";
import "../styles/base/focus.css";
import "../styles/components/avatar.css";
import "../styles/components/badge.css";
import "../styles/components/button.css";
import "../styles/components/card.css";
import "../styles/components/dialog.css";
import "../styles/components/field.css";
import "../styles/components/stat.css";
import "../styles/components/state.css";
import "../styles/components/tabs.css";
import "../styles/components/toast.css";
import "../styles/shell/app-shell.css";
import "../styles/shell/sidebar.css";
import "../styles/shell/topbar.css";
import "../styles/shell/tab-bar.css";
import "../styles/shell/identity.css";
import "../styles/shell/transitions.css";
import "../styles/legacy/login.css";
import "../styles/legacy/content.css";
import "../styles/legacy/student.css";
import "../styles/legacy/charts.css";
import "../styles/legacy/ads.css";
import "../styles/legacy/sponsor.css";
import "../styles/legacy/spp.css";
import "../styles/legacy/monitor.css";
import "../styles/legacy/campaigns.css";
import "../styles/legacy/review.css";
import "../styles/legacy/accounts.css";
import "../styles/legacy/school-charts.css";
import "../styles/legacy/academics.css";
import "../styles/legacy/wizards.css";
import "../styles/legacy/login-art.css";
import "../styles/legacy/roles.css";
import "../styles/legacy/splash.css";
import "../styles/legacy/install.css";
import "../styles/print.css";

export const metadata: Metadata = {
  // Judul tab: nama merek + apa isinya (permintaan pemilik 2026-10-07; dulu "studenthub.id").
  title: { default: "Student Hub - Absensi, Rapor & Tagihan Sekolah", template: "%s - Student Hub" },
  applicationName: "Student Hub",
  // Dibuka dari ikon layar utama iPhone = aplikasi mandiri (syarat Web Push iOS 16.4+, N3).
  appleWebApp: { title: "Student Hub", capable: true, statusBarStyle: "default" },
  description: "Absensi, rapor, tagihan, dan pengumuman sekolah dalam satu tempat.",
  // Ikon bawaan lewat metadata (bukan berkas app/icon.png yang selalu menang): /hub menggantinya dengan logo unggahan.
  icons: { icon: [{ url: "/brand/icon-96.png", type: "image/png", sizes: "96x96" }], apple: [{ url: "/brand/apple-icon-180.png", sizes: "180x180" }] },
};
/** theme-color dikelola saat runtime oleh applyAppearance (warna banner tema sekolah), bukan di sini. */
export const viewport: Viewport = { width: "device-width", initialScale: 1 };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  // Skrip boot (app/(shell)/layout.tsx) memasang data-splash, warna splash, dan tampilan sekolah di <html> sebelum hidrasi.
  return <html lang="id" className={FONT_CLASSNAMES} suppressHydrationWarning><body>{children}</body></html>;
}
