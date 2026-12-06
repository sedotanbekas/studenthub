"use client";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { accountBadge, resetRequest, shortDateTime, type AccountRow } from "@/lib/frontend/account-rules";
import { api } from "@/lib/frontend/api";
import { IMPERSONATION_RETURN_KEY } from "@/lib/frontend/impersonation-view";
import { isOwnDialogCancel } from "@/lib/frontend/dialog-events";
import { display } from "@/lib/frontend/format";
import { useHub } from "../../context";
import { Icon } from "../../icon";
import { useModalDialog } from "../review-dialog-focus";
import { errorText } from "../review-hooks";
import { CopyValue } from "./copy-value";

/** Kerangka dialog akun: judul + isi + tombol bawah; Escape/tutup dicegah selama memproses. */
export function AccountDialog({ eyebrow, title, busy = false, onClose, footer, children }: { eyebrow: string; title: string; busy?: boolean; onClose: () => void; footer: ReactNode; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useModalDialog(dialog);
  const close = () => { if (!busy) onClose(); };
  // Esc ganda Chrome menutup dialog tanpa `cancel`: close basi (sudah terbuka/terlepas) diabaikan; selain itu buka lagi, lalu tutup lewat pemanggil bila tidak sibuk.
  const onNativeClose = () => {
    const element = dialog.current;
    if (!element || element.open || !element.isConnected) return;
    element.showModal();
    if (!busy) onClose();
  };
  return <dialog ref={dialog} className="action-dialog account-dialog" aria-labelledby={titleId} aria-busy={busy || undefined} onCancel={e => { if (!isOwnDialogCancel(e)) return; e.preventDefault(); close(); }} onClose={onNativeClose}>
    <div className="dialog-heading"><div><span className="eyebrow">{eyebrow}</span><h2 id={titleId}>{title}</h2></div><button type="button" className="icon-button" aria-label="Tutup" disabled={busy} onClick={close}><Icon name="close" /></button></div>
    <div className="dialog-body">{children}</div>
    <div className="dialog-footer">{footer}</div>
  </dialog>;
}

/** Reset kata sandi lalu tampilkan kata sandi baru apa adanya (bawaan siswa / sementara acak) agar bisa disalin. */
export function ResetPasswordDialog({ account, onClose, onDone }: { account: AccountRow; onClose: () => void; onDone: () => void }) {
  const { demo } = useHub();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<string | null>(null);
  async function reset() {
    if (demo) { setError("Mode demo: reset kata sandi hanya bisa dilakukan dengan akun sungguhan."); return; }
    setBusy(true); setError("");
    try {
      const request = resetRequest(account);
      const response = await api(request.path, { method: "POST", ...(request.body ? { body: request.body } : {}) });
      setResult(String((response.data as { temporaryPassword?: string } | null)?.temporaryPassword ?? ""));
    } catch (e) {
      setError(errorText(e, "Kata sandi belum berhasil di-reset. Silakan coba lagi."));
    } finally { setBusy(false); }
  }
  // Daftar dimuat ulang SETELAH dialog ditutup agar kata sandi baru sempat dibaca & disalin.
  const finish = () => { onClose(); if (result !== null) onDone(); };
  const footer = result !== null
    ? <button type="button" className="button primary" onClick={finish}>Selesai</button>
    : <><button type="button" className="button secondary" disabled={busy} onClick={onClose}>Batal</button><button type="button" className="button danger" disabled={busy} onClick={reset}>{busy ? "Memproses…" : "Reset kata sandi"}</button></>;
  return <AccountDialog eyebrow="KELOLA AKUN" title={`Reset kata sandi ${account.name}`} busy={busy} onClose={finish} footer={footer}>
    {result === null
      ? <p>Kata sandi lama tidak berlaku lagi dan <strong>semua perangkat yang sedang masuk akan dikeluarkan</strong>. Pengguna wajib mengganti kata sandi baru saat masuk.</p>
      : <div className="success-message"><Icon name="check" size={19} /><span>Berhasil. {result ? <>Kata sandi baru: <CopyValue label="Kata sandi" value={result} /></> : "Kata sandi baru sudah ditetapkan."}</span></div>}
    {error && <div className="error-message" role="alert">{error}</div>}
  </AccountDialog>;
}

const IMPERSONATED_HOME = "/hub";

/**
 * "Masuk sebagai": konfirmasi lalu buka akun ini di browser ini (proxy web menyimpan sesi super admin). Alamat halaman
 * sekarang disimpan agar "Kembali ke super admin" pulang ke sini.
 */
export function ImpersonateDialog({ account, onClose }: { account: AccountRow; onClose: () => void }) {
  const { demo } = useHub();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function start() {
    if (demo) { setError("Mode demo: Masuk sebagai hanya bisa dilakukan dengan akun sungguhan."); return; }
    setBusy(true); setError("");
    try { sessionStorage.setItem(IMPERSONATION_RETURN_KEY, `${window.location.pathname}${window.location.search}`); } catch { /* diblokir: kembali ke halaman Pengguna */ }
    try {
      await api(`/platform/users/${encodeURIComponent(account.id)}/impersonate`, { method: "POST" });
      // Muat ulang PENUH (bukan router.push): identitas berganti, seluruh keadaan super admin di tab ini harus hilang.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- muat ulang penuh disengaja (lihat atas)
      window.location.assign(IMPERSONATED_HOME);
    } catch (e) {
      setError(errorText(e, "Belum berhasil masuk sebagai akun ini. Silakan coba lagi."));
      setBusy(false);
    }
  }
  const footer = <><button type="button" className="button secondary" disabled={busy} onClick={onClose}>Batal</button><button type="button" className="button primary" disabled={busy} onClick={start}>{busy ? "Membuka akun…" : "Masuk sebagai"}</button></>;
  return <AccountDialog eyebrow="MASUK SEBAGAI" title={`${account.name} · ${accountBadge(account)}`} busy={busy} onClose={onClose} footer={footer}>
    <p>Kamu akan membuka akun ini <strong>di browser ini selama 30 menit</strong> tanpa kata sandinya, untuk melihat persis apa yang dilihat pemiliknya.</p>
    <ul className="impersonate-notes">
      <li><strong>Mode lihat:</strong> semua halaman bisa dibuka, tetapi data tidak bisa diubah atas nama pemiliknya. Untuk mengubah data, pakai akun super admin (Kelola data sekolah).</li>
      <li>Sesi asli pemilik akun tidak terganggu dan tidak dikeluarkan.</li>
      <li>Mulai & akhir sesi ini tercatat di riwayat aktivitas sekolah atas namamu.</li>
    </ul>
    {error && <div className="error-message" role="alert">{error}</div>}
  </AccountDialog>;
}

interface LoginEventRow { id: string; occurredAt: string; status: "SUCCESS" | "FAILED"; failureReason: string | null; device: string; location: string | null; ipAddress: string | null; isNewDevice: boolean }

function useLoginHistory(userId: string): { rows: LoginEventRow[] | null; error: string } {
  const { demo } = useHub();
  const [state, setState] = useState<{ rows: LoginEventRow[] | null; error: string }>({ rows: null, error: "" });
  useEffect(() => {
    let active = true;
    const load = demo ? Promise.resolve([] as LoginEventRow[]) : api(`/platform/login-history?userId=${encodeURIComponent(userId)}&limit=20`).then(r => (r.data ?? []) as LoginEventRow[]);
    load.then(rows => { if (active) setState({ rows, error: "" }); }).catch(e => { if (active) setState({ rows: [], error: errorText(e, "Riwayat masuk belum berhasil dimuat.") }); });
    return () => { active = false; };
  }, [userId, demo]);
  return state;
}

function LoginEventItem({ event }: { event: LoginEventRow }) {
  const ok = event.status === "SUCCESS";
  return <li className={`login-event ${ok ? "ok" : "failed"}`}>
    <span className={`status ${ok ? "green" : "red"}`}><i />{ok ? "Berhasil" : `Gagal · ${display(event.failureReason ?? "OTHER")}`}</span>
    <strong>{shortDateTime(event.occurredAt)}</strong>
    <small>{event.device}{event.isNewDevice ? " · perangkat baru" : ""}</small>
    <small>{[event.location, event.ipAddress].filter(Boolean).join(" · ") || "Lokasi tidak diketahui"}</small>
  </li>;
}

/** 20 percobaan masuk terakhir satu akun (berhasil & gagal beserta alasannya). */
export function LoginHistoryDialog({ account, onClose }: { account: AccountRow; onClose: () => void }) {
  const { rows, error } = useLoginHistory(account.id);
  return <AccountDialog eyebrow="RIWAYAT MASUK" title={account.name} onClose={onClose} footer={<button type="button" className="button secondary" onClick={onClose}>Tutup</button>}>
    {error && <div className="error-message" role="alert">{error}</div>}
    {rows === null ? <div className="table-loading" role="status" aria-label="Memuat riwayat masuk"><div className="skeleton" /><div className="skeleton" /></div>
      : rows.length === 0 ? <p className="muted">Belum ada percobaan masuk yang tercatat. Riwayat semua peran dicatat sejak 5 Okt 2026.</p>
        : <ul className="login-events">{rows.map(event => <LoginEventItem key={event.id} event={event} />)}</ul>}
    <p className="field-hint">Lokasi adalah perkiraan dari IP (IP Geolocation by <a href="https://db-ip.com" target="_blank" rel="noreferrer">DB-IP</a>), bukan GPS.</p>
  </AccountDialog>;
}

interface RoleOption { readonly id: string; readonly name: string; readonly isSystem: boolean }

/** Pasang peran akses RBAC (2026-10-07): pilihan = peran berjenis akun sama; peran bawaan = kembali ke peran sistem. */
export function AccessRoleDialog({ account, onClose, onDone }: { account: AccountRow; onClose: () => void; onDone: () => void }) {
  const { demo, toast } = useHub();
  const [roles, setRoles] = useState<RoleOption[] | null>(demo ? [] : null);
  const [value, setValue] = useState(account.accessRole?.id ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (demo) return;
    let active = true;
    api(`/access-roles?baseRole=${account.role}`).then(r => { if (active) setRoles(r.data as RoleOption[]); }).catch(e => { if (active) setError(errorText(e, "Daftar peran gagal dimuat.")); });
    return () => { active = false; };
  }, [account.role, demo]);
  async function save() {
    if (demo) { setError("Mode demo: peran hanya bisa diubah dengan akun sungguhan."); return; }
    setBusy(true); setError("");
    try {
      await api(`/platform/users/${encodeURIComponent(account.id)}/access-role`, { method: "PUT", body: JSON.stringify({ accessRoleId: value || null }) });
      toast("Peran akses diperbarui. Berlaku seketika."); onClose(); onDone();
    } catch (e) { setError(errorText(e, "Peran belum berhasil dipasang.")); setBusy(false); }
  }
  const footer = <><button type="button" className="button secondary" disabled={busy} onClick={onClose}>Batal</button><button type="button" className="button primary" disabled={busy || !roles} onClick={() => void save()}>{busy ? "Menyimpan…" : "Pasang peran"}</button></>;
  return <AccountDialog eyebrow="PERAN & HAK AKSES" title={`Peran ${account.name}`} busy={busy} onClose={onClose} footer={footer}>
    <p>Hak akses akun mengikuti centang peran yang dipasang. Atur centangnya di menu <strong>Peran &amp; hak akses</strong>.</p>
    <label className="field">Peran akses<select value={value} disabled={!roles || busy} onChange={e => setValue(e.target.value)}>
      <option value="">Peran bawaan (sesuai jenis akun)</option>
      {(roles ?? []).filter(r => !r.isSystem).map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
    </select></label>
    {error && <div className="error-message" role="alert">{error}</div>}
  </AccountDialog>;
}
