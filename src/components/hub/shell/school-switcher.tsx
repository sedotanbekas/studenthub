"use client";
import { Suspense, lazy, useCallback, useEffect, useState } from "react";
import { Icon } from "@/components/ui/icon";
import { SCHOOL_SWITCHER_EVENT, type SchoolRef } from "./school-ref";

// Dialog + CSS-nya dimuat malas saat pertama dibuka (bukan bagian bundel kerangka).
const SchoolSwitcherDialog = lazy(() => import("./school-switcher-dialog"));

/** Membuka dialog "Pilih sekolah" (dipasang sekali di HubShell). Dipakai beranda SA, Workspace, dan editor identitas. */
export function openSchoolSwitcher(): void {
  window.dispatchEvent(new CustomEvent(SCHOOL_SWITCHER_EVENT));
}

/** Tombol di sidebar SA/Pemda: sekolah terpilih saat ini + ikon ganti. */
export function SchoolSwitcherButton({ school, onOpen }: { readonly school: SchoolRef | null; readonly onOpen: () => void }) {
  return <button type="button" className="school-switcher" aria-haspopup="dialog" onClick={onOpen}>
    <span><small>Sekolah terpilih</small><strong>{school ? (school.name || "Sekolah dipilih") : "Belum ada sekolah terpilih"}</strong></span>
    <Icon name="switch" size={18} />
  </button>;
}

/** Dipasang SEKALI di HubShell (bukan di dalam laci): mendengarkan `studenthub:open-school-switcher`. */
export function SchoolSwitcherHost({ role }: { readonly role: "SUPER_ADMIN" | "REGION_ADMIN" }) {
  const [open, setOpen] = useState(false);
  const show = useCallback(() => setOpen(true), []);
  useEffect(() => {
    window.addEventListener(SCHOOL_SWITCHER_EVENT, show);
    return () => window.removeEventListener(SCHOOL_SWITCHER_EVENT, show);
  }, [show]);
  return open ? <Suspense fallback={null}><SchoolSwitcherDialog role={role} onClose={() => setOpen(false)} /></Suspense> : null;
}
