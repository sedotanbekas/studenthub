"use client";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Dialog, DialogBody, DialogFooter } from "@/components/ui/dialog";
import { Icon } from "../icon";

/**
 * Kerangka formulir Akademik. Satu formulir dipakai di dua tempat: di dalam dialog (tab) dan menempel di
 * langkah wizard ("inline"); hanya pembungkus body/footer yang berbeda.
 */
export type FormVariant = "dialog" | "inline";

export function Modal({ eyebrow, title, onClose, busy = false, children }: { eyebrow: string; title: string; onClose: () => void; busy?: boolean; children: ReactNode }) {
  return <Dialog eyebrow={eyebrow} title={title} onClose={onClose} busy={busy} className="acad-dialog">{children}</Dialog>;
}

export function FormFrame({ variant, onSubmit, children, footer }: { variant: FormVariant; onSubmit: () => void; children: ReactNode; footer: ReactNode }) {
  return <form className={`acad-form ${variant}`} noValidate onSubmit={e => { e.preventDefault(); onSubmit(); }}>
    {variant === "dialog" ? <DialogBody>{children}</DialogBody> : <div className="acad-form-body">{children}</div>}
    {variant === "dialog" ? <DialogFooter wrap>{footer}</DialogFooter> : <div className="acad-form-footer">{footer}</div>}
  </form>;
}

interface FooterProps {
  readonly busy: boolean;
  readonly submitLabel: string;
  readonly disabled?: boolean;
  readonly onCancel?: () => void;
  readonly cancelLabel?: string;
  /** Tombol tambahan di kiri (mis. Hapus). */
  readonly extra?: ReactNode;
  /** Sekunder bila langkah wizard sudah punya tombol utama sendiri (mis. "Lanjut"). */
  readonly quiet?: boolean;
}

export function FormFooter({ busy, submitLabel, disabled = false, onCancel, cancelLabel = "Batal", extra, quiet = false }: FooterProps) {
  return <>
    {extra && <span className="acad-footer-extra">{extra}</span>}
    {onCancel && <button type="button" className="button secondary" disabled={busy} onClick={onCancel}>{cancelLabel}</button>}
    <button type="submit" className={`button ${quiet ? "secondary" : "primary"}`} disabled={busy || disabled}>{busy ? "Menyimpan…" : submitLabel}</button>
  </>;
}

/** Galat server/validasi di bawah formulir (role=alert agar dibacakan pembaca layar). */
export function FormError({ text }: { text: string }) {
  return text ? <div className="error-message" role="alert"><Icon name="help" size={18} />{text}</div> : null;
}

/** Satu kalimat sebab-akibat (bukan paragraf). */
export function Why({ children, tone = "info" }: { children: ReactNode; tone?: "info" | "warning" | "success" }) {
  return <p className={`acad-why ${tone}`}><Icon name={tone === "success" ? "check" : tone === "warning" ? "help" : "spark"} size={16} />{children}</p>;
}

/** Konfirmasi hapus dua langkah di dalam formulir (tanpa dialog bertumpuk). */
export function DeleteButton({ label, busy, armed, onArm, onConfirm, blockedReason }: { label: string; busy: boolean; armed: boolean; onArm: () => void; onConfirm: () => void; blockedReason?: string | null }) {
  if (blockedReason) return <span className="acad-delete-blocked"><button type="button" className="button danger-outline small-button" disabled>{label}</button><small>{blockedReason}</small></span>;
  return armed
    ? <button type="button" className="button danger small-button" disabled={busy} onClick={onConfirm}>Ya, {label.toLowerCase()}</button>
    : <button type="button" className="button danger-outline small-button" disabled={busy} onClick={onArm}>{label}</button>;
}

interface CloseWarningProps {
  readonly title: string;
  readonly text: string;
  readonly stayLabel: string;
  readonly leaveLabel: string;
  readonly onStay: () => void;
  readonly onLeave: () => void;
}

/** Peringatan di dalam dialog sebelum menutup (fokus awal = tombol aman "kembali"). */
export function CloseWarning({ title, text, stayLabel, leaveLabel, onStay, onLeave }: CloseWarningProps) {
  const stay = useRef<HTMLButtonElement>(null);
  const uid = useId();
  useEffect(() => { stay.current?.focus(); }, []);
  return <div className="danger-confirm wizard-close-warning" role="alertdialog" aria-labelledby={`${uid}-title`} aria-describedby={`${uid}-text`}>
    <strong id={`${uid}-title`}>{title}</strong>
    <p id={`${uid}-text`}>{text}</p>
    <div className="confirm-buttons">
      <button ref={stay} type="button" className="button secondary small-button" onClick={onStay}>{stayLabel}</button>
      <button type="button" className="button danger small-button" onClick={onLeave}>{leaveLabel}</button>
    </div>
  </div>;
}

/** Penjaga tutup formulir kotor: tutup pertama memunculkan "Buang perubahan?" alih-alih menutup (generalisasi useCloseGuard). */
export function useDiscardGuard(dirty: boolean, onClose: () => void): { request: () => void; notice: ReactNode } {
  const [confirming, setConfirming] = useState(false);
  const request = () => { if (dirty) setConfirming(true); else onClose(); };
  const notice = confirming && dirty
    ? <CloseWarning title="Buang perubahan?" text="Isian yang belum disimpan akan hilang." stayLabel="Kembali mengisi" leaveLabel="Buang perubahan" onStay={() => setConfirming(false)} onLeave={onClose} />
    : null;
  return { request, notice };
}
