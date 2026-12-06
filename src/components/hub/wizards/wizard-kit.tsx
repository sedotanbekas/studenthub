"use client";
import "@/styles/patterns/wizard.css";
import "@/styles/pages/wizards.css";
import { useCallback, useState, type ReactNode } from "react";
import { api, ApiError, scoped } from "@/lib/frontend/api";
import { demoRows } from "@/lib/frontend/demo";
import { demoPersonaForUser } from "@/lib/frontend/demo-personas";
import { Dialog, DialogBody } from "@/components/ui/dialog";
import { CloseWarning } from "../discard-guard";
import { Why } from "../academics/form-kit";
import { stepProgress } from "../workspace-view-rules";
import { useHub } from "../context";
import { HubLink } from "../hub-link";
import { Icon } from "../icon";

/**
 * Kerangka wizard di dalam dialog (impor siswa, tagihan massal, rapor, daftarkan sekolah): bilah langkah di atas,
 * isi langkah dengan satu kalimat sebab-akibat, dan tautan ke formulir lengkap lama untuk kebutuhan lanjutan.
 */
export interface CustomActionProps {
  readonly onClose: () => void;
  /** Data halaman perlu dimuat ulang (dipanggil setelah simpan berhasil). */
  readonly onDone: () => void;
  /** Buka formulir lengkap generik (semua kolom API) sebagai jalan keluar. */
  readonly onFallback?: () => void;
}

export interface StepDef { readonly key: string; readonly title: string }

interface WizardDialogProps {
  readonly eyebrow: string;
  readonly title: string;
  readonly steps: readonly StepDef[];
  readonly index: number;
  /** Langkah terjauh yang boleh dibuka (langkah berikutnya butuh hasil langkah sebelumnya). */
  readonly reachable: number;
  /** Langkah sebelum indeks ini terkunci karena hasilnya sudah tersimpan (mencegah simpan ganda/ubah diam-diam). */
  readonly lockedBefore?: number;
  /** Peringatan tutup dari useCloseGuard, tampil di bawah isi langkah. */
  readonly notice?: ReactNode;
  readonly onStep: (index: number) => void;
  readonly onClose: () => void;
  readonly busy?: boolean;
  readonly fallback?: { label: string; onClick: () => void };
  readonly children: ReactNode;
}

export function WizardDialog({ eyebrow, title, steps, index, reachable, lockedBefore = 0, notice, onStep, onClose, busy = false, fallback, children }: WizardDialogProps) {
  const progress = stepProgress(steps, index);
  return <Dialog eyebrow={eyebrow} title={title} size="lg" className="wizard-dialog" busy={busy} onClose={onClose}>
    <div className="wizard-progress-head">
      <p className="wizard-count">{progress.text}</p>
      <div className="wizard-meter" role="progressbar" aria-label="Kemajuan panduan" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress.percent}><span style={{ width: `${progress.percent}%` }} /></div>
    </div>
    <ol className="wizard-steps-bar">{steps.map((step, i) => <li key={step.key}>
      <button type="button" className={i < index ? "done" : i === index ? "current" : ""} aria-current={i === index ? "step" : undefined} disabled={busy || i > reachable || i < lockedBefore} onClick={() => onStep(i)}>
        <span className="step-mark" aria-hidden="true">{i < index ? "✓" : i + 1}</span><span>{step.title}</span>
      </button>
    </li>)}</ol>
    <DialogBody className="wizard-dialog-body">{children}{notice}</DialogBody>
    {fallback && <div className="wizard-fallback"><button type="button" className="text-button" disabled={busy} onClick={fallback.onClick}>{fallback.label}</button></div>}
  </Dialog>;
}

/** Layar akhir wizard: hasil + "Langkah berikutnya" (1-2 tautan); tombol utama "Selesai" dipasang pemanggil di StepActions. */
export function WizardOutcome({ title, children, next = [], onNavigate }: { title: string; children?: ReactNode; next?: readonly { readonly label: string; readonly href: string }[]; onNavigate: () => void }) {
  return <div className="wizard-outcome" role="status">
    <strong>{title}</strong>
    {children}
    {next.length > 0 && <><p>Langkah berikutnya</p><ul className="wizard-next">{next.slice(0, 2).map(item => <li key={item.href}><HubLink href={item.href} onClick={event => { onNavigate(); if (item.href === window.location.pathname) event.preventDefault(); }}>{item.label}<Icon name="arrow" size={15} /></HubLink></li>)}</ul></>}
  </div>;
}

/** Judul langkah + satu kalimat kenapa/akibatnya. */
export function StepIntro({ title, why, tone }: { title: string; why: ReactNode; tone?: "info" | "warning" | "success" }) {
  return <div className="wizard-step-intro"><h3>{title}</h3><Why tone={tone}>{why}</Why></div>;
}

/** Baris tombol bawah langkah: kiri kembali, kanan aksi utama. */
export function StepActions({ back, children }: { back?: () => void; children: ReactNode }) {
  return <div className="wizard-actions">{back && <button type="button" className="text-button wizard-back" onClick={back}><Icon name="back" size={15} />Kembali</button>}<span className="wizard-actions-main">{children}</span></div>;
}

export const DEMO_BLOCKED = "Mode demo hanya untuk melihat-lihat, jadi tidak ada yang disimpan. Masuk dengan akun asli untuk menyimpan.";

type Method = "POST" | "PUT" | "PATCH";

/** Akses API wizard: mode demo membaca data contoh dan menolak penyimpanan dengan pesan jelas. */
export function useWizardApi(): { demo: boolean; get: <T>(path: string) => Promise<T>; send: <T>(path: string, method: Method, body: unknown) => Promise<T> } {
  const { schoolId, demo, me } = useHub();
  const get = useCallback(async <T,>(path: string): Promise<T> => {
    if (demo) return demoRows(path.split("?")[0] ?? path, demoPersonaForUser(me.user.id)) as T;
    return (await api(scoped(path, schoolId))).data as T;
  }, [demo, me.user.id, schoolId]);
  const send = useCallback(async <T,>(path: string, method: Method, body: unknown): Promise<T> => {
    if (demo) throw new ApiError(DEMO_BLOCKED, "DEMO");
    const payload = body instanceof FormData ? body : JSON.stringify(body);
    return (await api(scoped(path, schoolId), { method, body: payload })).data as T;
  }, [demo, schoolId]);
  return { demo, get, send };
}

/** Simpan teks sebagai berkas unduhan (mis. CSV kata sandi awal). */
export function saveTextFile(text: string, filename: string, type = "text/csv;charset=utf-8"): void {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement("a");
  link.href = url; link.download = filename; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Penjaga tutup: bila menutup akan menghilangkan sesuatu (kata sandi yang hanya tampil sekali, akun admin yang belum
 * dibuat), tutup pertama memunculkan peringatan di dalam dialog alih-alih langsung menutup.
 */
export function useCloseGuard(onClose: () => void, warning: string | null): { request: () => void; notice: ReactNode } {
  const [confirming, setConfirming] = useState(false);
  const request = () => { if (warning) setConfirming(true); else onClose(); };
  const notice = confirming && warning ? <CloseWarning title="Tutup panduan?" text={warning} stayLabel="Kembali" leaveLabel="Tetap tutup" onStay={() => setConfirming(false)} onLeave={onClose} /> : null;
  return { request, notice };
}
