"use client";
import { useId, useLayoutEffect, useRef, type ReactNode, type SyntheticEvent } from "react";
import { isOwnDialogCancel } from "@/lib/frontend/dialog-events";
import { cx } from "./cx";
import { IconButton } from "./icon-button";

export interface DialogProps {
  readonly title: ReactNode;
  readonly eyebrow?: string;
  readonly onClose: () => void;
  /** Esc/X/tutup native diabaikan selama busy. */
  readonly busy?: boolean;
  /** md = --dialog-w, lg = --dialog-w-lg, full = layar penuh di ≤760px. */
  readonly size?: "md" | "lg" | "full";
  /** sheet = lembar bawah di ≤760px (modal di layar lebar). */
  readonly variant?: "modal" | "sheet";
  readonly closeLabel?: string;
  readonly role?: "dialog" | "alertdialog";
  /** Class lama tambahan: "detail-dialog", "wizard-dialog", "acad-dialog". */
  readonly className?: string;
  readonly children: ReactNode;
}

export interface DialogBodyProps {
  readonly className?: string;
  readonly children: ReactNode;
}

export interface DialogFooterProps {
  readonly wrap?: boolean;
  readonly children: ReactNode;
}

/** `<dialog>` native: showModal saat mount, close saat unmount; Esc/tutup native menghormati `busy`. */
export function Dialog({ title, eyebrow, onClose, busy = false, size = "md", variant = "modal", closeLabel = "Tutup", role, className, children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  // Layout effect: opener diambil sebelum fokus pindah; saat ditutup fokus dikembalikan ke pemicu bila masih ada.
  useLayoutEffect(() => {
    const element = ref.current;
    const opener = document.activeElement;
    element?.showModal();
    // React `autoFocus` tidak jalan di dalam <dialog>; elemen bertanda data-autofocus mendapat fokus pertama.
    element?.querySelector<HTMLElement>("[data-autofocus]")?.focus({ preventScroll: true });
    return () => {
      if (element?.open) element.close();
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);
  const onCancel = (e: SyntheticEvent<HTMLDialogElement>) => {
    if (!isOwnDialogCancel(e)) return;
    e.preventDefault();
    if (!busy) onClose();
  };
  // Esc ganda Chrome menutup dialog tanpa `cancel`: selalu buka lagi; bila tidak sibuk, pemanggil memutuskan (unmount membersihkan).
  const onNativeClose = (e: SyntheticEvent<HTMLDialogElement>) => {
    if (!isOwnDialogCancel(e)) return;
    // Close basi (cleanup StrictMode dev menutup lalu mount ulang membuka lagi): dialog sudah terbuka = abaikan.
    if (ref.current?.open) return;
    ref.current?.showModal();
    if (!busy) onClose();
  };
  return <dialog ref={ref} className={cx("action-dialog", className)} data-size={size} data-variant={variant} aria-labelledby={titleId} role={role === "alertdialog" ? "alertdialog" : undefined} onCancel={onCancel} onClose={onNativeClose}>
    <div className="dialog-heading">
      <div>{eyebrow && <span className="eyebrow">{eyebrow}</span>}<h2 id={titleId}>{title}</h2></div>
      <IconButton label={closeLabel} icon="close" disabled={busy} onClick={onClose} />
    </div>
    {children}
  </dialog>;
}

export function DialogBody({ className, children }: DialogBodyProps) {
  return <div className={cx("dialog-body", className)}>{children}</div>;
}

export function DialogFooter({ wrap, children }: DialogFooterProps) {
  return <div className={cx("dialog-footer", wrap && "wrap")}>{children}</div>;
}
