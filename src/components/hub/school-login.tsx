"use client";
import "@/styles/pages/login.css";
import "@/styles/pages/school-login.css";
import { useEffect } from "react";
import { SchoolLogo, logoSrc } from "@/components/ui/avatar";
import { ProviderCredit } from "@/components/ui/provider-credit";
import { APPEARANCE_STORAGE_KEY, buildAppearance, identityAttributes, identityVariables, monogram, serializeAppearance } from "@/lib/schools/identity-rules";
import type { PublicSchoolDto } from "@/lib/schools/identity-schemas";
import { resolveTheme } from "@/lib/schools/theme-rules";
import { useGuest } from "./guest-context";
import { LoginInstallLink } from "./install";
import { LoginForm, LoginNoticeBox } from "./login-form";

const LOGO_PX = 128;

/** Cache tampilan (kunci studenthub_identity): setelah masuk dari sini, kerangka langsung bernuansa sekolah (tanpa kedip) dan splash memakai logo & namanya. */
function rememberAppearance(school: PublicSchoolDto): void {
  const { displayName, shortName, tagline, shape, density, fontPair, colors, logoUrl, loginPath } = school;
  const identity = { displayName, shortName, tagline, shape, density, fontPair };
  try { localStorage.setItem(APPEARANCE_STORAGE_KEY, serializeAppearance(buildAppearance({ colors: resolveTheme(colors), identity, logoUrl, loginPath }))); } catch { /* penyimpanan diblokir: tampilan sekolah tetap tampil di halaman ini */ }
}

/** Logo sekolah = kandidat LCP bersama h1: ukuran tetap + prioritas tinggi; tanpa logo = monogram. */
function IdentityLogo({ school }: { school: PublicSchoolDto }) {
  // eslint-disable-next-line @next/next/no-img-element -- logo publik sudah dikecilkan server & dicache immutable.
  if (school.logoUrl) return <img className="school-logo" src={logoSrc(school.logoUrl, LOGO_PX)} width={LOGO_PX} height={LOGO_PX} alt="" decoding="async" fetchPriority="high" />;
  return <SchoolLogo name={school.displayName} logoUrl={null} fallback={monogram(school.displayName)} size={LOGO_PX} />;
}

/**
 * Halaman masuk sekolah `/s/<npsn>` (spesifikasi 06-ui-ux §5.8): identitas sekolah dominan (banner, logo, nama, tagline,
 * kota), formulir masuk yang sama dengan login umum, tanpa pilihan demo. Warna sekolah hanya di <main> ini
 * (`data-identity-scope`), tidak pernah di :root untuk tamu.
 */
export function SchoolLogin({ school }: { school: PublicSchoolDto }) {
  const { notice, onLogin } = useGuest();
  useEffect(() => { rememberAppearance(school); }, [school]);
  return <main className="login-page school-login" data-identity-scope {...identityAttributes(school)} style={identityVariables(school.colors)}>
    <section className="login-identity">
      <IdentityLogo school={school} />
      <h1>{school.displayName}</h1>
      {school.tagline && <p className="login-tagline">{school.tagline}</p>}
      {school.city && <small className="login-city">{school.city}</small>}
      <ProviderCredit tone="on-banner" />
    </section>
    <section className="login-form-side"><div className="login-box">
      <h2>Masuk ke {school.shortName}</h2>
      <p>Siswa masuk dengan NISN; admin sekolah dengan NPSN atau email.</p>
      <LoginNoticeBox notice={notice} />
      <LoginForm onLogin={onLogin} origin={school.loginPath} identifierLabel="NISN, NPSN, atau email" />
      <LoginInstallLink />
    </div></section>
  </main>;
}
