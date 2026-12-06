"use client";
import "@/styles/pages/academics.css";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { Dialog, DialogBody, DialogFooter } from "@/components/ui/dialog";
import { useDiscardGuard } from "../discard-guard";
import { Icon } from "../icon";

/**
 * Kerangka formulir Akademik. Satu formulir dipakai di dua tempat: di dalam dialog (tab) dan menempel di
 * langkah wizard ("inline"); hanya pembungkus body/footer yang berbeda.
 */
export type FormVariant = "dialog" | "inline";

interface ModalGuard { readonly setDirty: (dirty: boolean) => void; readonly request: () => void; readonly notice: ReactNode }
const ModalGuardContext = createContext<ModalGuard | null>(null);

/** Formulir melaporkan isiannya berubah; Modal lalu menanyakan "Buang perubahan?" sebelum menutup. */
export function useReportDirty(dirty: boolean): void {
  const guard = useContext(ModalGuardContext);
  const setDirty = guard?.setDirty;
  useEffect(() => { setDirty?.(dirty); return () => setDirty?.(false); }, [dirty, setDirty]);
}

export function Modal({ eyebrow, title, onClose, busy = false, children }: { eyebrow: string; title: string; onClose: () => void; busy?: boolean; children: ReactNode }) {
  const [dirty, setDirty] = useState(false);
  const { request, notice } = useDiscardGuard(dirty, onClose);
  return <ModalGuardContext.Provider value={{ setDirty, request, notice }}>
    <Dialog eyebrow={eyebrow} title={title} onClose={request} busy={busy} className="acad-dialog">{children}</Dialog>
  </ModalGuardContext.Provider>;
}

export function FormFrame({ variant, onSubmit, children, footer }: { variant: FormVariant; onSubmit: () => void; children: ReactNode; footer: ReactNode }) {
  const notice = useContext(ModalGuardContext)?.notice;
  return <form className={`acad-form ${variant}`} noValidate onSubmit={e => { e.preventDefault(); onSubmit(); }}>
    {variant === "dialog" ? <DialogBody>{children}{notice}</DialogBody> : <div className="acad-form-body">{children}</div>}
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
  const request = useContext(ModalGuardContext)?.request;
  return <>
    {extra && <span className="acad-footer-extra">{extra}</span>}
    {onCancel && <button type="button" className="button secondary" disabled={busy} onClick={request ?? onCancel}>{cancelLabel}</button>}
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
