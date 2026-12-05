"use client";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogFooter } from "@/components/ui/dialog";

/** Klik biasa (tanpa tombol pengubah, tab sama) pada tautan di dalam situs. */
function internalHref(event: MouseEvent): string | null {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return null;
  const anchor = (event.target as Element | null)?.closest?.("a[href]");
  if (!(anchor instanceof HTMLAnchorElement) || (anchor.target && anchor.target !== "_self") || anchor.hasAttribute("download")) return null;
  const url = new URL(anchor.href, window.location.href);
  if (url.origin !== window.location.origin) return null;
  return url.pathname === window.location.pathname && url.search === window.location.search ? null : `${url.pathname}${url.search}${url.hash}`;
}

/**
 * Penjaga perubahan belum tersimpan: tutup tab/muat ulang (beforeunload) dan tautan di dalam aplikasi
 * (dialog "Buang perubahan?"). Navigasi tombol kembali browser tidak dapat dicegat dengan andal.
 */
export function useUnsavedGuard(dirty: boolean) {
  const router = useRouter();
  const [pending, setPending] = useState<string | null>(null);
  const leaving = useRef(false);
  useEffect(() => {
    if (!dirty) return;
    const beforeUnload = (event: BeforeUnloadEvent) => { if (!leaving.current) event.preventDefault(); };
    const onClick = (event: MouseEvent) => {
      const href = internalHref(event);
      if (!href) return;
      event.preventDefault(); event.stopPropagation();
      setPending(href);
    };
    window.addEventListener("beforeunload", beforeUnload);
    document.addEventListener("click", onClick, true);
    return () => { window.removeEventListener("beforeunload", beforeUnload); document.removeEventListener("click", onClick, true); };
  }, [dirty]);
  const stay = useCallback(() => setPending(null), []);
  const leave = useCallback(() => {
    const href = pending;
    leaving.current = true;
    setPending(null);
    if (href) router.push(href);
  }, [pending, router]);
  return { pending: pending !== null, stay, leave };
}

interface UnsavedDialogProps { readonly onStay: () => void; readonly onLeave: () => void }

/** Jendela (ms) setelah dibuka tempat event `close` susulan dari simulasi unmount StrictMode (dev) diabaikan. */
const STRICT_MODE_CLOSE_WINDOW_MS = 150;

export function UnsavedDialog({ onStay, onLeave }: UnsavedDialogProps) {
  const openedAt = useRef(0);
  useLayoutEffect(() => { openedAt.current = performance.now(); }, []);
  // Dialog (ui) memanggil onClose untuk event native `close`; di dev StrictMode event itu datang tepat setelah dibuka.
  const onClose = () => { if (performance.now() - openedAt.current > STRICT_MODE_CLOSE_WINDOW_MS) onStay(); };
  return <Dialog title="Buang perubahan?" role="alertdialog" size="md" onClose={onClose}>
    <DialogBody><p>Isian yang belum disimpan akan hilang.</p></DialogBody>
    <DialogFooter>
      <Button autoFocus onClick={onStay}>Kembali mengisi</Button>
      <Button variant="danger" onClick={onLeave}>Buang perubahan</Button>
    </DialogFooter>
  </Dialog>;
}
