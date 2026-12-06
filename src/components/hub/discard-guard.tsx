"use client";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";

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
