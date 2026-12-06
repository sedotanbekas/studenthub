"use client";
import { useMemo, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cx } from "@/components/ui/cx";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/state";
import { picksSchool } from "@/lib/frontend/modules";
import { operations } from "@/lib/frontend/catalog";
import type { Module, Operation, Row } from "@/lib/frontend/types";
import { useHub } from "./context";
import { DataTable, Details } from "./data-view";
import { Fields, defaults } from "./fields";
import { ActionDialog, actionLabel, parameterSchema, useRunDirect } from "./action-dialog";
import { FilterBar, Pagination, PageActions, ViewNoteLine, ViewTabs, ViewToolbar, useViewData } from "./workspace-parts";
import { RecordDialog } from "./record-dialog";
import { WIZARD_ACTIONS } from "./wizards/registry";
import { pageActions, quickFilterFor, runsImmediately, VIEW_COLUMNS, VIEW_NOTES, viewsFor } from "@/lib/frontend/workspace-rules";
import { activeFilters, cleanFilterPatch } from "./workspace-view-rules";
import { CalendarView, FeedView, GradeSheet } from "./domain-views";
import type { SheetDto } from "@/lib/report-cards/schemas";
import { AttendanceReminderCard } from "./attendance-reminder-card";
import { NotificationPrefsCard } from "./notification-prefs";
import { SecurityPanel } from "./security-panel";
import { useLeaveIntent } from "./use-url-intent";

/** Dialog baris khusus halaman pemilik (mis. detail kehadiran + tinjau anomali); null = dialog generik. */
export type RecordDialogRenderer = (args: { row: Row; viewPath: string | undefined; onClose: () => void; onChanged: () => void }) => ReactNode | null;

type ActionState = { op: Operation; initial?: Row; fallback?: boolean };
/** Parameter query yang bukan filter (pencarian & paginasi). */
const NON_FILTER_PARAMS = ["q", "cursor", "page", "limit"];

/** Operasi berpanduan dibuka sebagai wizard; sisanya (dan "formulir lengkap" dari wizard) memakai formulir generik. */
function renderAction(action: ActionState, setAction: (next: ActionState | null) => void, refresh: () => void) {
  const wizard = WIZARD_ACTIONS[action.op.id];
  if (wizard && !action.fallback && !action.initial) return wizard({ onClose: () => setAction(null), onDone: refresh, onFallback: () => setAction({ op: action.op, fallback: true }) });
  return <ActionDialog key={action.op.id} op={action.op} initial={action.initial} onClose={() => setAction(null)} onDone={refresh} />;
}

/** Aksi ringan tanpa isian wajib dijalankan langsung; selain itu membuka dialog/wizard. */
const needsInput = (op: Operation, initial: Row | undefined): boolean =>
  Boolean(op.body?.required?.length) || op.parameters.some(p => p.in === "path" && p.required && !initial?.[p.name]);

function calendarMonth(filters: Row): string {
  if (typeof filters.month === "string" && filters.month.includes("-")) return filters.month;
  return `${filters.year ?? new Date().getFullYear()}-${String(filters.month ?? new Date().getMonth() + 1).padStart(2, "0")}`;
}

interface ViewContentProps {
  readonly module: Module;
  readonly view: Operation | undefined;
  readonly filters: Row;
  readonly data: unknown;
  readonly error: string;
  readonly awaiting: boolean;
  readonly needsSchool: boolean;
  readonly requiredMissing: boolean;
  readonly filtered: boolean;
  readonly version: number;
  readonly create: Operation | undefined;
  readonly onCreate: () => void;
  readonly onRetry: () => void;
  readonly onClearFilters: () => void;
  readonly onSelect: (row: Row) => void;
  readonly onGradesDone: () => void;
}

/** Isi daftar: pilih sekolah/periode, memuat pertama (skeleton), galat (Coba lagi), kosong (satu kalimat + tombol buat), lalu data. */
function ViewContent(p: ViewContentProps): ReactNode {
  const path = p.view?.path ?? "";
  if (p.needsSchool) return <EmptyState icon="school" title="Pilih sekolah untuk memulai" text="Gunakan pemilih sekolah di atas untuk membuka data sekolah." />;
  if (p.requiredMissing) return <EmptyState icon="calendar" title="Lengkapi pilihan di atas" text="Pilih periode atau data yang ingin kamu tampilkan." />;
  if (p.error) return <ErrorState size="page" message={p.error} onRetry={p.onRetry} />;
  if (p.awaiting) return <div className="table-loading"><Skeleton label="Memuat data" lines={5} /></div>;
  if (p.data === undefined) return <EmptyState icon="grid" title="Siap untuk memulai" text="Pilih tindakan di atas untuk mengelola informasi." />;
  if (/holidays|calendar/.test(path)) return <CalendarView key={JSON.stringify(p.filters)} monthHint={calendarMonth(p.filters)} data={p.data} onSelect={p.onSelect} />;
  if (p.view?.id === "getReportCardGradeSheet" && p.data) return <GradeSheet key={p.version} sheet={p.data as SheetDto} onDone={p.onGradesDone} />;
  if (!Array.isArray(p.data)) return <div className="object-content"><Details value={p.data} /></div>;
  if (p.data.length === 0) return <EmptyList {...p} />;
  const rows = p.data as Row[];
  return /announcements|notifications/.test(path) ? <FeedView rows={rows} onSelect={p.onSelect} /> : <DataTable rows={rows} onSelect={p.onSelect} columns={VIEW_COLUMNS[path]} />;
}

/** Kosong: satu kalimat + tombol buat di sebelahnya; hasil filter kosong menawarkan "Hapus filter". */
function EmptyList({ filtered, create, onCreate, onClearFilters }: ViewContentProps): ReactNode {
  if (filtered) return <EmptyState icon="search" title="Tidak ada data yang cocok." action={<Button onClick={onClearFilters}>Hapus filter</Button>} />;
  return <EmptyState icon="report" title="Belum ada data." action={create && <Button variant="primary" icon="plus" onClick={onCreate}>{actionLabel(create)}</Button>} />;
}

interface WorkspaceProps { readonly module: Module; readonly embedded?: boolean; readonly recordDialog?: RecordDialogRenderer; readonly onRowSelect?: (row: Row) => void }

/** Model filter tampilan: chip pintas, filter aktif, dan skema panel Filter (tanpa pencarian, paginasi, & parameter chip). */
function filterModel(view: Operation | undefined, filters: Row, baseline: Row, query: string) {
  const quick = quickFilterFor(view);
  const panelParams = view ? view.parameters.filter(p => !NON_FILTER_PARAMS.includes(p.name) && p.name !== quick?.param) : [];
  const schema = view ? parameterSchema({ ...view, parameters: panelParams }, "query") : {};
  return { quick, active: activeFilters(view, filters, baseline, query), schema, canFilter: Object.keys(schema.properties ?? {}).length > 0 };
}

/** Kartu khusus modul tertentu yang tampil di atas daftar (keamanan, pilihan notifikasi, pengingat absen). */
function ModuleCards({ module, needsSchool, version }: { module: Module; needsSchool: boolean; version: number }) {
  const { me, schoolId } = useHub();
  return <>
    {module.key === "security" && <SecurityPanel />}
    {module.key === "notifications" && me.user.role === "SCHOOL_ADMIN" && <div className="security-panel"><NotificationPrefsCard /></div>}
    {module.key === "school-settings" && !needsSchool && <div className="security-panel"><AttendanceReminderCard key={`${schoolId}:${version}`} /></div>}
  </>;
}

/** Status & turunan halaman daftar: tampilan aktif, filter, query, muat ulang, dialog aktif. */
function useWorkspace({ module, recordDialog, onRowSelect }: WorkspaceProps) {
  const { me, schoolId, demo } = useHub();
  const available = operations.filter(op => module.paths.some(path => op.path === path || op.path.startsWith(`${path}/`)) && (demo || !op.action || me.permissions.includes(op.action)));
  const views = viewsFor(available, module.primary);
  const [view, setView] = useState<Operation | undefined>(views[0]);
  const baseline = useMemo<Row>(() => view ? defaults(parameterSchema(view, "query")) : {}, [view]);
  const [filters, setFilters] = useState<Row>(baseline);
  const [query, setQuery] = useState("");
  const [version, setVersion] = useState(0);
  const [action, setAction] = useState<ActionState | null>(null);
  const [selected, setSelected] = useState<{ row: Row; path?: string } | null>(null);
  const refresh = () => setVersion(v => v + 1);
  const direct = useRunDirect(refresh);
  useLeaveIntent(module.key === "my-leave" && available.some(op => op.id === "createOwnLeaveRequest"), setAction);
  const needsSchool = picksSchool(me.user.role) && module.paths.some(p => p.startsWith("/school/")) && !schoolId && !demo;
  const requiredMissing = Boolean(view?.parameters.some(p => p.required && !filters[p.name]));
  const result = useViewData({ view, filters, query, version, enabled: !needsSchool && !requiredMissing });
  const openAction = (op: Operation, initial?: Row) => { if (runsImmediately(op) && !needsInput(op, initial)) void direct.run(op, initial); else setAction({ op, initial }); };
  const changeView = (op: Operation) => { setView(op); setFilters(defaults(parameterSchema(op, "query"))); setQuery(""); result.clear(); };
  // Halaman pemilik boleh mengganti dialog baris (mis. kehadiran: detail + tinjau anomali); null = dialog generik.
  const customRecord = selected && !selected.path ? recordDialog?.({ row: selected.row, viewPath: view?.path, onClose: () => setSelected(null), onChanged: refresh }) : null;
  return { available, views, view, baseline, filters, setFilters, query, setQuery, version, refresh, action, setAction, selected, setSelected, running: direct.running, needsSchool, requiredMissing, result, openAction, changeView, customRecord, selectRow: (row: Row) => (onRowSelect ? onRowSelect(row) : setSelected({ row })) };
}

/**
 * `embedded`: dipasang di dalam halaman khusus yang sudah punya judul -> judul & deskripsi modul disembunyikan.
 * `onRowSelect`: halaman pemilik membuka halamannya sendiri untuk baris (mis. detail sekolah), bukan dialog detail.
 */
export function Workspace(props: WorkspaceProps) {
  const { module, embedded = false } = props;
  const w = useWorkspace(props);
  const [filterOpen, setFilterOpen] = useState(false);
  const { view, filters, query, result, needsSchool, requiredMissing } = w;
  const { data, meta, loading, error } = result;
  const { create, secondary } = pageActions(w.available, view?.path);
  const fm = filterModel(view, filters, w.baseline, query);
  const clearFilters = () => { w.setFilters(w.baseline); w.setQuery(""); };
  const rows = Array.isArray(data) ? data as Row[] : null;
  const awaiting = Boolean(view) && !needsSchool && !requiredMissing && data === undefined && !error;
  const changePage = (step: number) => w.setFilters(f => step > 0 && meta?.nextCursor ? { ...f, cursor: meta.nextCursor } : { ...f, page: Number(f.page ?? 1) + step });
  return <div className="workspace-page">
    <PageHeader title={module.title} description={module.description} embedded={embedded} actions={create || secondary.length ? <PageActions create={create} secondary={secondary} disabled={needsSchool} runningId={w.running} onOpen={op => w.openAction(op)} /> : undefined} />
    <ModuleCards module={module} needsSchool={needsSchool} version={w.version} />
    {w.views.length > 1 && <ViewTabs views={w.views} current={view} onChange={op => { setFilterOpen(false); w.changeView(op); }} />}
    <section className="panel data-panel" {...(w.views.length > 1 && view ? { role: "tabpanel", id: "view-panel", "aria-labelledby": `view-tab-${view.id}` } : {})}>
      {view && <ViewToolbar view={view} query={query} loading={loading} canFilter={fm.canFilter} filterOpen={filterOpen} onQuery={value => { w.setQuery(value); w.setFilters(f => ({ ...f, page: 1, cursor: undefined })); }} onToggleFilter={() => setFilterOpen(!filterOpen)} onRefresh={w.refresh} />}
      <FilterBar quick={fm.quick} quickValue={String(fm.quick ? filters[fm.quick.param] ?? "" : "")} baselineValue={fm.quick ? w.baseline[fm.quick.param] : undefined} active={fm.active} onQuick={value => fm.quick && w.setFilters(cleanFilterPatch(filters, fm.quick.param, value))} onRemove={key => key === "q" ? w.setQuery("") : w.setFilters(cleanFilterPatch(filters, key, String(w.baseline[key] ?? "")))} onClear={clearFilters} />
      {(filterOpen || requiredMissing) && <div className="filter-panel"><Fields schema={fm.schema} value={filters} onChange={v => w.setFilters({ ...v, page: 1, cursor: undefined })} />{fm.active.length > 0 && <button type="button" className="text-button" onClick={clearFilters}>Reset filter</button>}</div>}
      <div className={cx(loading && data !== undefined && "is-refreshing")} aria-busy={loading || undefined}>
        <ViewContent module={module} view={view} filters={filters} data={data} error={error} awaiting={awaiting} needsSchool={needsSchool} requiredMissing={requiredMissing} filtered={fm.active.length > 0} version={w.version} create={create} onCreate={() => create && w.openAction(create)} onRetry={w.refresh} onClearFilters={clearFilters} onSelect={w.selectRow} onGradesDone={w.refresh} />
      </div>
      {rows && rows.length > 0 && <Pagination rowCount={rows.length} meta={meta} page={Number(filters.page ?? 1)} loading={loading} onPrevious={() => changePage(-1)} onNext={() => changePage(1)} />}
      {view && <ViewNoteLine note={VIEW_NOTES[view.path]} />}
    </section>
    {w.customRecord ?? (w.selected && <RecordDialog key={String(w.selected.row.id ?? w.selected.path ?? "record")} row={w.selected.row} view={w.selected.path && view ? { ...view, path: w.selected.path } : view} available={w.available} onNested={(row, path) => w.setSelected({ row, path })} onClose={() => w.setSelected(null)} onAction={(op, row) => { w.setSelected(null); w.openAction(op, row); }} />)}
    {w.action && renderAction(w.action, w.setAction, w.refresh)}
  </div>;
}
