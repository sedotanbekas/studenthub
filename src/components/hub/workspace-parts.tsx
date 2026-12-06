"use client";
import "@/styles/patterns/page-header.css";
import "@/styles/patterns/filter-bar.css";
import "@/styles/patterns/data-table.css";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { ActiveFilters, FilterChips, type ActiveFilter } from "@/components/ui/filter-chips";
import { quickChipOptions } from "./workspace-view-rules";
import { IconButton } from "@/components/ui/icon-button";
import { Input } from "@/components/ui/field";
import { Tabs } from "@/components/ui/tabs";
import { api, downloadApiFile, scoped } from "@/lib/frontend/api";
import { demoRows } from "@/lib/frontend/demo";
import { demoPersonaForUser } from "@/lib/frontend/demo-personas";
import { label, number } from "@/lib/frontend/format";
import type { Envelope, Operation, Row } from "@/lib/frontend/types";
import { ACTION_LABELS, splitActions, VIEW_LABELS, type QuickFilter, type ViewNote } from "@/lib/frontend/workspace-rules";
import { actionLabel, actionTitle, buildPath } from "./action-dialog";
import { useHub } from "./context";
import { Icon } from "./icon";

/**
 * Bagian halaman generik: tab tampilan (bukan dropdown "Pilih tampilan"), tombol aksi halaman yang menyebut
 * objeknya, dan menu "Lainnya" berisi aksi jarang dipakai beserta satu kalimat penjelasan.
 */
export const viewLabel = (op: Operation): string => VIEW_LABELS[op.id] ?? actionTitle(op);

export function ViewTabs({ views, current, onChange }: { views: readonly Operation[]; current: Operation | undefined; onChange: (op: Operation) => void }) {
  const options = views.map(op => ({ value: op.id, label: viewLabel(op) }));
  return <Tabs label="Tampilan data" idPrefix="view-tab" panelId="view-panel" options={options} value={current?.id} onChange={id => { const next = views.find(op => op.id === id); if (next) onChange(next); }} />;
}

/** Templat impor diunduh langsung (bukan dialog); aksi lain membuka dialog formulir. */
function useRunAction(onOpen: (op: Operation) => void): (op: Operation) => void {
  const { schoolId, toast } = useHub();
  return (op) => {
    if (!op.id.includes("Template")) { onOpen(op); return; }
    downloadApiFile(scoped(op.path, schoolId), "template-siswa.xlsx")
      .catch((e: unknown) => toast(e instanceof Error ? e.message : "Unduhan gagal."));
  };
}

interface PageActionsProps {
  readonly create: Operation | undefined;
  readonly secondary: readonly Operation[];
  readonly disabled: boolean;
  readonly onOpen: (op: Operation) => void;
  /** Id operasi yang sedang berjalan langsung (tombolnya sibuk). */
  readonly runningId?: string | null;
}

/** Isi kepala halaman: satu tombol utama bernama objek, maksimal dua sekunder, sisanya di menu "Lainnya". */
export function PageActions({ create, secondary, disabled, onOpen, runningId = null }: PageActionsProps) {
  const run = useRunAction(onOpen);
  const { visible, overflow } = splitActions(secondary);
  return <>
    {create && <Button variant="primary" icon="plus" disabled={disabled} busy={runningId === create.id} onClick={() => onOpen(create)}>{actionLabel(create)}</Button>}
    {visible.map(op => <Button key={op.id} disabled={disabled} busy={runningId === op.id} title={ACTION_LABELS[op.id]?.hint} icon={op.id.includes("Template") ? "download" : undefined} onClick={() => run(op)}>{actionLabel(op)}</Button>)}
    {overflow.length > 0 && <ActionMenu actions={overflow} disabled={disabled} onSelect={run} />}
  </>;
}

function ActionMenu({ actions, disabled, onSelect }: { actions: readonly Operation[]; disabled: boolean; onSelect: (op: Operation) => void }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const outside = (event: MouseEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
    const escape = (event: globalThis.KeyboardEvent) => { if (event.key === "Escape") { setOpen(false); root.current?.querySelector<HTMLButtonElement>(".action-menu-toggle")?.focus(); } };
    document.addEventListener("mousedown", outside);
    document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("mousedown", outside); document.removeEventListener("keydown", escape); };
  }, [open]);
  // Pola disclosure (bukan role="menu"): tombol + daftar tombol biasa; Tab berjalan wajar, fokus keluar = tutup.
  return <div className="action-menu" ref={root} onBlur={(event) => { if (!root.current?.contains(event.relatedTarget as Node | null)) setOpen(false); }}>
    <Button className="action-menu-toggle" icon="more" iconEnd="down" disabled={disabled} aria-expanded={open} aria-controls="action-menu-list" onClick={() => setOpen((value) => !value)}>Lainnya</Button>
    {open && <ul className="action-menu-list" id="action-menu-list" aria-label="Tindakan lainnya">{actions.map((op) => <li key={op.id}>
      <button type="button" onClick={() => { setOpen(false); onSelect(op); }}><strong>{actionLabel(op)}</strong>{ACTION_LABELS[op.id]?.hint && <small>{ACTION_LABELS[op.id]!.hint}</small>}</button>
    </li>)}</ul>}
  </div>;
}

/** Catatan kecil di bawah tabel (mis. atribusi sumber data yang diwajibkan lisensinya). */
export function ViewNoteLine({ note }: { note: ViewNote | undefined }) {
  if (!note) return null;
  return <p className="view-note">{note.text}{note.link && <> <a className="text-link" href={note.link.href} target="_blank" rel="noreferrer">{note.link.label}</a></>}</p>;
}

interface ViewDataArgs {
  readonly view: Operation | undefined;
  readonly filters: Row;
  readonly query: string;
  readonly version: number;
  /** false = menunggu pilihan (sekolah/periode) sebelum memuat. */
  readonly enabled: boolean;
}

export interface ViewData {
  readonly data: unknown;
  readonly meta: Envelope["meta"];
  readonly loading: boolean;
  readonly error: string;
  readonly clear: () => void;
}

/** Contoh lokal (mode demo): pencarian menyaring baris secara lokal. */
function demoView(view: Operation, userId: string, params: Row, query: string): unknown {
  const rows = demoRows(view.path, demoPersonaForUser(userId), params);
  return Array.isArray(rows) && query ? rows.filter(row => JSON.stringify(row).toLowerCase().includes(query.toLowerCase())) : rows;
}

/** Memuat data tampilan; muat ulang MEMPERTAHANKAN data lama (hanya `clear` yang mengosongkan, mis. saat ganti tab). */
export function useViewData({ view, filters, query, version, enabled }: ViewDataArgs): ViewData {
  const { schoolId, demo, me } = useHub();
  const [data, setData] = useState<unknown>(undefined);
  const [meta, setMeta] = useState<Envelope["meta"]>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!view || !enabled) return;
    let active = true;
    const timer = setTimeout(() => {
      setLoading(true); setError("");
      const params = { ...filters, ...(view.parameters.some(p => p.name === "q") && query ? { q: query } : {}) };
      if (demo) {
        const rows = demoView(view, me.user.id, params, query);
        setData(rows); setMeta({ total: Array.isArray(rows) ? rows.length : undefined, page: 1, totalPages: 1 }); setLoading(false);
        return;
      }
      api(scoped(buildPath(view, params), schoolId)).then(result => { if (active) { setData(result.data); setMeta(result.meta); } }).catch(e => { if (active) { setError(e.message); setData(undefined); } }).finally(() => { if (active) setLoading(false); });
    }, query ? 300 : 0);
    return () => { active = false; clearTimeout(timer); };
  }, [view, filters, schoolId, demo, version, enabled, query, me.user.id]);
  return { data, meta, loading, error, clear: () => { setData(undefined); setMeta(undefined); } };
}

interface ViewToolbarProps {
  readonly view: Operation;
  readonly query: string;
  readonly loading: boolean;
  readonly canFilter: boolean;
  readonly filterOpen: boolean;
  readonly onQuery: (value: string) => void;
  readonly onToggleFilter: () => void;
  readonly onRefresh: () => void;
}

/** Pencarian ("Cari data", hanya bila tampilan mendukung `q`), tombol Filter (hanya bila ada filter lain), dan muat ulang. */
export function ViewToolbar({ view, query, loading, canFilter, filterOpen, onQuery, onToggleFilter, onRefresh }: ViewToolbarProps) {
  const searchable = view.parameters.some(p => p.name === "q");
  return <div className="table-toolbar">
    {searchable && <div className="table-search"><Icon name="search" size={17} /><Input aria-label="Cari data" placeholder="Cari nama atau nomor…" value={query} onChange={e => onQuery(e.target.value)} /></div>}
    <div className="toolbar-actions">
      {canFilter && <Button size="sm" icon="filter" selected={filterOpen} onClick={onToggleFilter}>Filter</Button>}
      <IconButton label="Muat ulang data" icon="refresh" disabled={loading} onClick={onRefresh} />
    </div>
  </div>;
}

interface FilterBarProps {
  readonly quick: QuickFilter | null;
  readonly quickValue: string;
  readonly baselineValue: unknown;
  readonly active: readonly ActiveFilter[];
  readonly onQuick: (value: string) => void;
  readonly onRemove: (key: string) => void;
  readonly onClear: () => void;
}

/** Status ber-enum kecil sebagai chip di atas tabel + filter aktif sebagai chip yang bisa dihapus. */
export function FilterBar({ quick, quickValue, baselineValue, active, onQuick, onRemove, onClear }: FilterBarProps) {
  if (!quick && active.length === 0) return null;
  const options = quick ? quickChipOptions(quick, baselineValue) : [];
  return <div className="filter-bar">
    {quick && <FilterChips label={label(quick.param)} options={options} value={quickValue} onChange={onQuick} />}
    <ActiveFilters filters={active} onRemove={onRemove} onClear={onClear} />
  </div>;
}

interface PaginationProps {
  readonly rowCount: number;
  readonly meta: Envelope["meta"];
  readonly page: number;
  readonly loading: boolean;
  readonly onPrevious: () => void;
  readonly onNext: () => void;
}

export function Pagination({ rowCount, meta, page, loading, onPrevious, onNext }: PaginationProps): ReactNode {
  const total = meta?.total !== undefined ? `${number(meta.total)} data` : `${rowCount} data pada halaman ini`;
  return <div className="pagination"><span>{total}{meta?.page ? ` · Halaman ${meta.page} dari ${meta.totalPages ?? 1}` : ""}</span><div>
    <Button size="sm" disabled={loading || page <= 1} onClick={onPrevious}>Sebelumnya</Button>
    <Button size="sm" iconEnd="chevron" disabled={loading || (!meta?.hasMore && page >= (meta?.totalPages ?? 1))} onClick={onNext}>Berikutnya</Button>
  </div></div>;
}
