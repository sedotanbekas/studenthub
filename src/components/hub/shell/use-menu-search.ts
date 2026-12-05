"use client";
import { useCallback, useEffect, useState } from "react";

/** Keadaan "Cari menu" + pintasan global Ctrl+K / ⌘K (hanya saat `enabled` = sudah masuk). */
export function useMenuSearch(enabled: boolean): { open: boolean; show: () => void; hide: () => void } {
  const [open, setOpen] = useState(false);
  const show = useCallback(() => setOpen(true), []);
  const hide = useCallback(() => setOpen(false), []);
  useEffect(() => {
    if (!enabled) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== "k" || !(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) return;
      event.preventDefault();
      setOpen(true);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [enabled]);
  return { open: enabled && open, show, hide };
}
