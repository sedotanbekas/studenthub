/** Sekolah terpilih (super admin / admin Pemda) disimpan per tab di sessionStorage (spesifikasi 06-ui-ux §6.5). */
export interface SchoolRef { readonly id: string; readonly name: string }
export const SCHOOL_STORAGE_KEY = "studenthub_school";

/** `{"id","name"}`; nilai lama berupa id polos tetap dibaca (`name: ""`). Tidak sah -> null. */
export function parseSchoolRef(raw: string | null): SchoolRef | null {
  if (!raw) return null;
  if (!raw.trimStart().startsWith("{") && !raw.trimStart().startsWith("[") && !raw.trimStart().startsWith("\"")) return { id: raw, name: "" };
  try {
    const data: unknown = JSON.parse(raw);
    if (typeof data !== "object" || data === null || Array.isArray(data)) return null;
    const { id, name } = data as Record<string, unknown>;
    if (typeof id !== "string" || id === "") return null;
    return { id, name: typeof name === "string" ? name.replace(/\s+/g, " ").trim() : "" };
  } catch {
    return null;
  }
}

export const serializeSchoolRef = (ref: SchoolRef | null): string | null => (ref ? JSON.stringify({ id: ref.id, name: ref.name }) : null);

/** Kontrak antar-paket (ID-2, beranda SA, Workspace): event ini membuka dialog "Pilih sekolah". */
export const SCHOOL_SWITCHER_EVENT = "studenthub:open-school-switcher";
export const SCHOOL_SEARCH_LIMIT = 10;

/** Jalur daftar sekolah untuk pengalih: SA hanya sekolah aktif, Pemda sekolah di wilayahnya; `q` dilewati saat kosong. */
export function schoolSearchPath(role: "SUPER_ADMIN" | "REGION_ADMIN", query: string): string {
  const params = new URLSearchParams();
  const q = query.replace(/\s+/g, " ").trim();
  if (q) params.set("q", q);
  if (role === "SUPER_ADMIN") params.set("isActive", "true");
  params.set("limit", String(SCHOOL_SEARCH_LIMIT));
  return `${role === "SUPER_ADMIN" ? "/platform/schools" : "/region/schools"}?${params.toString()}`;
}

export interface SchoolOption { readonly id: string; readonly name: string; readonly detail: string }

const textOf = (value: unknown): string => (typeof value === "string" ? value.trim() : "");

/** Baris daftar sekolah (bentuk API/demo) -> pilihan; baris tanpa id/nama dibuang. Detail = `NPSN · kota`. */
export function schoolOptionsOf(rows: unknown): SchoolOption[] {
  if (!Array.isArray(rows)) return [];
  return rows.flatMap((row): SchoolOption[] => {
    if (typeof row !== "object" || row === null) return [];
    const r = row as Record<string, unknown>;
    const id = textOf(r.id);
    const name = textOf(r.name);
    if (!id || !name) return [];
    const city = typeof r.city === "object" && r.city !== null ? textOf((r.city as Record<string, unknown>).name) : textOf(r.city ?? r.cityName);
    return [{ id, name, detail: [textOf(r.npsn), city].filter(Boolean).join(" · ") }];
  });
}
