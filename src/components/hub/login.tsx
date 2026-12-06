"use client";
import "@/styles/pages/login.css";
import dynamic from "next/dynamic";
import { Suspense } from "react";
import { demoAllowed, type AppEnv } from "@/lib/frontend/app-env";
import type { LoginNotice } from "@/lib/frontend/identity-confirm-rules";
import { EnvSwitch } from "./env-switch";
import { LoginInstallLink } from "./install";
import { Brand } from "./icon";
import { LoginForm, LoginNoticeBox } from "./login-form";
import { SchoolArt } from "./school-art";

/** Pilihan demo dimuat terpisah: CSS-nya (login-demo.css) hanya ikut halaman bila pilihan itu dirender (bukan di produksi). */
const DemoPicker = dynamic(() => import("./demo-picker").then(m => m.DemoPicker));

interface LoginProps { env: AppEnv | null; notice?: LoginNotice | null; onLogin: (covered: Promise<void>) => Promise<void>; onDemo: (personaKey: string, covered: Promise<void>) => void }

/**
 * Halaman masuk umum (`/hub`) — dirender server untuk pengunjung tanpa sesi, tanpa splash, bermerek studenthub.id
 * (tidak pernah memakai warna sekolah). Formulirnya dipakai bersama halaman masuk sekolah (login-form.tsx).
 */
export function Login({ env, notice, onLogin, onDemo }: LoginProps) {
  return <main className="login-page">
    <section className="login-story" aria-hidden="true"><Brand /><div><h1>Sekolah dan siswa, dalam satu tempat.</h1><p>Kehadiran, rapor, tagihan, dan pengumuman sekolah.</p></div><SchoolArt className="login-art" /></section>
    <section className="login-form-side"><div className="login-box"><h2>Senang bertemu lagi.</h2><p>Masuk dengan NISN (siswa), NPSN (admin sekolah), atau email.</p>
      <LoginNoticeBox notice={notice} />
      <LoginForm onLogin={onLogin} identifierLabel="NISN, NPSN, atau email" autoFocus />
      <LoginInstallLink />{demoAllowed(env) && <Suspense fallback={null}><DemoPicker onDemo={onDemo} /></Suspense>}<EnvSwitch env={env} className="login-env" /></div><p className="login-copyright">© 2026 SYSD. All Rights Reserved.</p></section>
  </main>;
}
