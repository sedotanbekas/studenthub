import { display, label } from "@/lib/frontend/format";
import type { Operation, Row } from "@/lib/frontend/types";
import { isDangerAction } from "@/lib/frontend/workspace-rules";

/**
 * Aturan murni tampilan daftar (Workspace), jendela detail baris, dan wizard: filter aktif sebagai chip, urutan aksi
 * di kaki detail baris, judul baris, dan kemajuan langkah wizard.
 */

/** Parameter query yang BUKAN filter (pencarian, paginasi). */
const NON_FILTER_PARAMS: ReadonlySet<string> = new Set(["q", "cursor", "page", "limit"]);

export interface ActiveFilter {
  readonly key: string;
  /** Mis. "Status: Menunggu". */
  readonly label: string;
}

const isBlank = (value: unknown): boolean => value === undefined || value === null || value === "";

/** Filter yang menyimpang dari nilai bawaan (+ pencarian) sebagai daftar chip yang bisa dihapus satu per satu. */
export function activeFilters(view: Operation | undefined, filters: Row, baseline: Row, query: string): ActiveFilter[] {
  if (!view) return [];
  const result: ActiveFilter[] = view.parameters
    .filter(p => p.in === "query" && !NON_FILTER_PARAMS.has(p.name) && p.name !== "schoolId")
    .flatMap(p => {
      const value = filters[p.name];
      if (isBlank(value) || String(value) === String(baseline[p.name] ?? "")) return [];
      return [{ key: p.name, label: `${label(p.name)}: ${display(value, p.name)}` }];
    });
  const text = query.trim();
  return text ? [...result, { key: "q", label: `Cari: ${text}` }] : result;
}

/** Salinan filter dengan satu kunci diganti (kosong = dihapus), kembali ke halaman 1 tanpa kursor. */
export function cleanFilterPatch(filters: Row, key: string, value: string): Row {
  const next: Row = { ...filters, page: 1, cursor: undefined };
  if (value === "") delete next[key];
  else next[key] = value;
  return next;
}

export interface RowActionParts {
  /** Aksi utama (Ubah); undefined bila tidak ada satu pun aksi biasa yang jelas. */
  readonly primary: Operation | undefined;
  readonly others: readonly Operation[];
  /** Aksi berbahaya: tampil terpisah setelah aksi lain. */
  readonly danger: readonly Operation[];
}

/**
 * Urutan kaki detail baris: Ubah (PATCH) -> aksi lain -> aksi berbahaya. Bila tidak ada PATCH dan hanya ada SATU aksi
 * biasa, aksi itu menjadi aksi utama. `getId` = operasi GET detail (bukan aksi); GET lain (mis. riwayat) tetap aksi.
 */
export function partitionRowActions(related: readonly Operation[], getId: string | undefined): RowActionParts {
  const actions = related.filter(op => op.id !== getId);
  const danger = actions.filter(op => isDangerAction(op));
  const safe = actions.filter(op => !isDangerAction(op));
  const edit = safe.find(op => op.method === "PATCH");
  const primary = edit ?? (safe.length === 1 ? safe[0] : undefined);
  return { primary, others: safe.filter(op => op !== primary), danger };
}

/** Judul jendela detail: bidang nama yang lazim; cadangan "Detail data". */
export function rowTitle(row: Row): string {
  return display(row.name ?? row.title ?? row.student ?? row.termLabel ?? row.invoiceNo ?? "Detail data");
}

export interface StepProgress {
  readonly text: string;
  readonly percent: number;
}

/** "Langkah n dari N · nama" + persen bilah kemajuan wizard (indeks di luar rentang dijepit). */
export function stepProgress(steps: readonly { readonly title: string }[], index: number): StepProgress {
  if (steps.length === 0) return { text: "", percent: 0 };
  const at = Math.min(Math.max(index, 0), steps.length - 1);
  return { text: `Langkah ${at + 1} dari ${steps.length} · ${steps[at]!.title}`, percent: Math.round(((at + 1) / steps.length) * 100) };
}

export interface QuickOption { readonly value: string; readonly label: string }

const isAllValue = (value: string): boolean => value === "ALL" || value.startsWith("ALL_");

/**
 * Pilihan chip pintas. Chip "Semua" kosong (= tanpa parameter) hanya dibuat bila skema TIDAK punya bawaan dan tidak ada
 * nilai ALL sendiri; bila tidak, kosong akan jatuh ke bawaan server (mis. PENDING) dan chip "Semua" menyesatkan.
 */
export function quickChipOptions(quick: { readonly options: readonly QuickOption[] }, baselineValue: unknown): QuickOption[] {
  const hasAll = quick.options.some(o => isAllValue(o.value));
  if (hasAll || !isBlank(baselineValue)) {
    return [...quick.options.filter(o => isAllValue(o.value)), ...quick.options.filter(o => !isAllValue(o.value))];
  }
  return [{ value: "", label: "Semua" }, ...quick.options];
}
