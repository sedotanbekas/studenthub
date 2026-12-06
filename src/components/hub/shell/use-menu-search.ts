"use client";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

/**
 * Keadaan "Cari menu" + pintasan global Ctrl+K / ⌘K (hanya saat `enabled` = sudah masuk).
 * Pola listener global: dipasang SEKALI saat mount, status terbaru dibaca lewat ref yang diisi di useLayoutEffect —
 * tidak ada jendela tanpa listener saat efek dipasang ulang (balapan Ctrl+K sesaat setelah masuk).
 */
export function useMenuSearch(enabled: boolean): { open: boolean; show: () => void; hide: () => void } {
  const [open, setOpen] = useState(false);
  const enabledRef = useRef(enabled);
  useLayoutEffect(() => { enabledRef.current = enabled; }, [enabled]);
  const show = useCallback(() => setOpen(true), []);
  const hide = useCallback(() => setOpen(false), []);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      // keydown autofill Chrome tidak membawa `key`.
      if (!enabledRef.current || typeof event.key !== "string") return;
      if (event.key.toLowerCase() !== "k" || !(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) return;
      event.preventDefault();
      setOpen(true);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);
  return { open: enabled && open, show, hide };
}
