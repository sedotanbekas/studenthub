"use client";
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogFooter } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/field";
import { Icon } from "@/components/ui/icon";
import { ErrorState, Skeleton } from "@/components/ui/state";
import { api } from "@/lib/frontend/api";
import { demoRows } from "@/lib/frontend/demo";
import { useHub } from "../context";
import { SCHOOL_SWITCHER_EVENT, schoolOptionsOf, schoolSearchPath, type SchoolOption, type SchoolRef } from "./school-ref";

const SEARCH_DEBOUNCE_MS = 250;

/** Membuka dialog "Pilih sekolah" (dipasang sekali di HubShell). Dipakai beranda SA, Workspace, dan editor identitas. */
export function openSchoolSwitcher(): void {
  window.dispatchEvent(new CustomEvent(SCHOOL_SWITCHER_EVENT));
}

/** Tombol di sidebar SA/Pemda: sekolah terpilih saat ini + ikon ganti. */
export function SchoolSwitcherButton({ school, onOpen }: { readonly school: SchoolRef | null; readonly onOpen: () => void }) {
  return <button type="button" className="school-switcher" aria-haspopup="dialog" onClick={() => { onOpen(); openSchoolSwitcher(); }}>
    <span><small>Sekolah terpilih</small><strong>{school ? (school.name || "Sekolah dipilih") : "Belum ada sekolah terpilih"}</strong></span>
    <Icon name="switch" size={18} />
  </button>;
}

interface SearchState { readonly options: readonly SchoolOption[]; readonly loading: boolean; readonly error: string | null }

/** Hasil pencarian sekolah (debounce); demo memakai data contoh tanpa jaringan. */
function useSchoolSearch(role: "SUPER_ADMIN" | "REGION_ADMIN", demo: boolean, query: string, attempt: number): SearchState {
  const [state, setState] = useState<SearchState>({ options: [], loading: true, error: null });
  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      if (demo) {
        const needle = query.trim().toLowerCase();
        const rows = schoolOptionsOf(demoRows("/platform/schools")).filter(o => !needle || `${o.name} ${o.detail}`.toLowerCase().includes(needle));
        setState({ options: rows, loading: false, error: null });
        return;
      }
      setState(prev => ({ ...prev, loading: true, error: null }));
      api(schoolSearchPath(role, query))
        .then(result => { if (active) setState({ options: schoolOptionsOf(result.data), loading: false, error: null }); })
        .catch((error: unknown) => { if (active) setState({ options: [], loading: false, error: error instanceof Error ? error.message : "Daftar sekolah belum berhasil dimuat." }); });
    }, query ? SEARCH_DEBOUNCE_MS : 0);
    return () => { active = false; clearTimeout(timer); };
  }, [role, demo, query, attempt]);
  return state;
}

function SchoolResults({ state, onPick, onRetry }: { readonly state: SearchState; readonly onPick: (option: SchoolOption) => void; readonly onRetry: () => void }) {
  if (state.error) return <ErrorState message={state.error} onRetry={onRetry} />;
  if (state.loading && state.options.length === 0) return <Skeleton lines={4} label="Memuat daftar sekolah" />;
  if (state.options.length === 0) return <p className="muted">Tidak ada sekolah yang cocok.</p>;
  return <ul className="school-options" aria-label="Hasil pencarian sekolah">
    {state.options.map(option => <li key={option.id}><button type="button" className="school-option" onClick={() => onPick(option)}><strong>{option.name}</strong>{option.detail && <small>{option.detail}</small>}</button></li>)}
  </ul>;
}

function SchoolSwitcherDialog({ role, onClose }: { readonly role: "SUPER_ADMIN" | "REGION_ADMIN"; readonly onClose: () => void }) {
  const { demo, school, setSchool } = useHub();
  const [query, setQuery] = useState("");
  const [attempt, setAttempt] = useState(0);
  const state = useSchoolSearch(role, demo, query, attempt);
  const choose = (next: SchoolRef | null) => { setSchool(next); onClose(); };
  return <Dialog title="Pilih sekolah" variant="sheet" onClose={onClose}>
    <DialogBody>
      <Field label="Cari sekolah"><Input type="search" autoFocus autoComplete="off" placeholder="Nama sekolah atau NPSN" value={query} onChange={e => setQuery(e.target.value)} /></Field>
      <SchoolResults state={state} onPick={option => choose({ id: option.id, name: option.name })} onRetry={() => setAttempt(n => n + 1)} />
    </DialogBody>
    {school && <DialogFooter><Button variant="ghost" onClick={() => choose(null)}>Hapus pilihan</Button></DialogFooter>}
  </Dialog>;
}

/** Dipasang SEKALI di HubShell (bukan di dalam laci): mendengarkan `studenthub:open-school-switcher`. */
export function SchoolSwitcherHost({ role }: { readonly role: "SUPER_ADMIN" | "REGION_ADMIN" }) {
  const [open, setOpen] = useState(false);
  const show = useCallback(() => setOpen(true), []);
  useEffect(() => {
    window.addEventListener(SCHOOL_SWITCHER_EVENT, show);
    return () => window.removeEventListener(SCHOOL_SWITCHER_EVENT, show);
  }, [show]);
  return open ? <SchoolSwitcherDialog role={role} onClose={() => setOpen(false)} /> : null;
}
