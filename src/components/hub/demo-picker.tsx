"use client";
import "@/styles/pages/login-demo.css";
import { useEffect } from "react";
import { DEMO_PERSONAS } from "@/lib/frontend/demo-personas";
import { EARLY_DEMO, takeEarlyDemo } from "@/lib/frontend/early-demo";
import { Icon } from "./icon";
import { loadSections } from "./sections";
import { centerOf, playLoginSplash } from "./splash";

const earlyStore = () => window as unknown as Record<string, unknown>;
const PERSONA_KEYS = DEMO_PERSONAS.map(p => p.key);
const PERSONA_ICONS: Record<string, string> = { SCHOOL_ADMIN: "school", STUDENT: "users", SPONSOR: "heart", SUPER_ADMIN: "shield" };

/** Masuk demo sekali klik (tanpa kata sandi, data contoh di browser). */
export function DemoPicker({ onDemo }: { onDemo: (personaKey: string, covered: Promise<void>) => void }) {
  // Tombol demo yang diketuk sebelum JS aktif (dicatat skrip sebaris, early-demo.ts) dijalankan begitu pilihan ini terhidrasi:
  // penanda "terhidrasi" baru dipasang di sini (bukan di Login) agar ketukan di antara hidrasi Login & pilihan ini tidak hilang.
  useEffect(() => {
    const key = takeEarlyDemo(earlyStore(), PERSONA_KEYS);
    if (key) onDemo(key, playLoginSplash(centerOf(document.querySelector(`[${EARLY_DEMO.attribute}="${key}"]`))));
  }, [onDemo]);
  // Niat memilih demo (arahkan/sentuh/fokus) = mulai unduh isi bagian hub, sebelum tirai dimulai.
  const warm = () => void loadSections();
  return <section className="demo-picker" aria-labelledby="demo-title" onPointerEnter={warm} onFocus={warm}><h3 id="demo-title">Coba tanpa login <small>mode demo · data contoh</small></h3>
    <div className="demo-grid">{DEMO_PERSONAS.map(p => <button key={p.key} type="button" className="demo-persona" aria-label={`Masuk demo sebagai ${p.label}`} {...{ [EARLY_DEMO.attribute]: p.key }} onClick={e => { takeEarlyDemo(earlyStore(), []); onDemo(p.key, playLoginSplash(centerOf(e.currentTarget))); }}><span className="demo-icon"><Icon name={PERSONA_ICONS[p.identity.user.role] ?? "users"} size={20} /></span><span><strong>{p.label}</strong><small>{p.caption}</small></span></button>)}</div>
  </section>;
}
