"use client";
import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import type { LoginNotice } from "@/lib/frontend/identity-confirm-rules";
import { api, ApiError } from "@/lib/frontend/api";
import { loginDeviceId } from "@/lib/frontend/attendance";
import { identifierHint, identifierKind, normalizeIdentifier } from "@/lib/frontend/login-rules";
import { LOGIN_ORIGIN_KEY, forgotPasswordHelp } from "@/lib/frontend/school-login-rules";
import { Icon } from "./icon";
import { PasswordInput } from "./password-input";
import { loadSections } from "./sections";
import { cancelSplash, centerOf, playLoginSplash } from "./splash";

const noSubscription = () => () => {};
/** false di HTML server & saat hidrasi, true setelahnya. */
function useHydrated(): boolean {
  return useSyncExternalStore(noSubscription, () => true, () => false);
}

/** Asal masuk: halaman /s/<npsn> tempat sesi dimulai (keluar kembali ke sana); login umum menghapusnya. */
function rememberOrigin(origin: string | null): void {
  try {
    if (origin) localStorage.setItem(LOGIN_ORIGIN_KEY, origin);
    else localStorage.removeItem(LOGIN_ORIGIN_KEY);
  } catch { /* penyimpanan diblokir: keluar kembali ke halaman masuk umum */ }
}

/** Pesan di atas formulir (mis. setelah "Bukan saya", A2); tidak hilang sendiri. */
export function LoginNoticeBox({ notice }: { notice: LoginNotice | null | undefined }) {
  if (!notice) return null;
  return <div className="info-message login-notice" role="status" id="login-notice"><span><strong>{notice.title}</strong><small>{notice.note}</small></span></div>;
}

interface LoginFormProps {
  readonly onLogin: (covered: Promise<void>) => Promise<void>;
  /** "/s/<npsn>" untuk halaman masuk sekolah; null = login umum. */
  readonly origin?: string | null;
  readonly identifierLabel: string;
  readonly autoFocus?: boolean;
}

/**
 * Formulir masuk bersama `/hub` dan `/s/<npsn>` (spesifikasi 06-ui-ux §8.10). Dirender server untuk tamu: sebelum JS
 * aktif tombol Masuk belum bertipe submit (form dengan 2 isian tanpa tombol submit tidak terkirim lewat Enter), jadi
 * kredensial tidak pernah terkirim sebagai form biasa; method="post" = pengaman bila browser tetap mengirimnya.
 */
export function LoginForm({ onLogin, origin = null, identifierLabel, autoFocus = false }: LoginFormProps) {
  const hydrated = useHydrated();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [totp, setTotp] = useState(false);
  const [typed, setTyped] = useState("");
  const identifierInput = useRef<HTMLInputElement>(null);
  // Isian tak terkendali: teks yang diketik/diisi otomatis sebelum hidrasi tidak boleh terhapus; petunjuk menyusul dari nilainya.
  useEffect(() => { setTyped(identifierInput.current?.value ?? ""); }, []);
  const kind = identifierKind(typed);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    const values = new FormData(event.currentTarget);
    const identifier = normalizeIdentifier(String(values.get("identifier") ?? ""));
    rememberOrigin(origin);
    // Siswa (NISN) dari browser HP mendaftarkan HP ini sebagai perangkat absen.
    const deviceId = loginDeviceId(identifier, navigator.userAgent, localStorage, () => crypto.randomUUID());
    try {
      await api("/auth/login", { method: "POST", body: JSON.stringify({ identifier, password: values.get("password"), platform: "WEB", deviceName: "studenthub.id Web", ...(deviceId ? { deviceId } : {}), ...(totp ? { totpCode: values.get("totpCode"), ...(values.get("rememberDevice") ? { rememberDevice: true } : {}) } : {}) }) });
      // Tirai splash melingkar dari tombol Masuk; beranda disingkap masker logo setelah identitas dimuat.
      await onLogin(playLoginSplash(centerOf((event.nativeEvent as SubmitEvent).submitter)));
    } catch (e) { cancelSplash(); if (e instanceof ApiError && ["TOTP_REQUIRED", "TOTP_INVALID"].includes(e.code)) setTotp(true); setError(e instanceof Error ? e.message : "Gagal masuk."); }
    finally { setBusy(false); }
  }
  return <>
    <form method="post" onSubmit={submit} onInput={() => void loadSections()}>
      <div className="field">
        <label className="field-label" htmlFor="login-identifier">{identifierLabel}</label>
        <input id="login-identifier" name="identifier" autoComplete="username" inputMode="text" autoCapitalize="none" spellCheck={false} aria-describedby="identifier-hint" required autoFocus={autoFocus} ref={identifierInput} onChange={e => setTyped(e.currentTarget.value)} />
        <small id="identifier-hint" className="field-hint login-hint" aria-live="polite">{identifierHint(kind)}</small>
      </div>
      <label className="field">Kata sandi<PasswordInput name="password" autoComplete="current-password" placeholder="Masukkan kata sandi" required /></label>
      {totp && <label className="field">Kode autentikator<input name="totpCode" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} placeholder="6 digit kode verifikasi" autoComplete="one-time-code" required onChange={e => { e.currentTarget.value = e.currentTarget.value.replace(/\D/g, "").slice(0, 6); }} /></label>}
      {totp && <label className="check-field"><input type="checkbox" name="rememberDevice" value="1" /><span>Ingat perangkat ini selama 30 hari<small>Browser ini tidak meminta kode autentikator lagi. Jangan dipakai di komputer bersama.</small></span></label>}
      {error && <div className="error-message" role="alert">{error}</div>}
      <button type={hydrated ? "submit" : "button"} className="button primary block large" disabled={busy}>{busy ? "Sedang masuk…" : "Masuk"}<Icon name="arrow" size={20} /></button>
    </form>
    <p className="login-help">{forgotPasswordHelp(kind)}</p>
  </>;
}
