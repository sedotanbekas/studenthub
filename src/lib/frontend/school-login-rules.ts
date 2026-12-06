/** Aturan murni halaman masuk sekolah /s/<NPSN> (spesifikasi 06-ui-ux §5.8): asal masuk, tujuan keluar, prapilih sekolah. */
import type { IdentifierKind } from "./login-rules";
import type { Role } from "./types";

/** localStorage: halaman masuk tempat sesi dimulai; keluar kembali ke sana. Login umum /hub menghapusnya. */
export const LOGIN_ORIGIN_KEY = "studenthub_login_origin";

const ORIGIN_PATTERN = /^\/s\/(\d{8})$/;
const DEFAULT_DESTINATION = "/hub";

/** Nilai tersimpan sah (`/s/<8 digit>`) atau null — nilai lain (mis. URL luar) tidak pernah dipakai sebagai tujuan. */
export function parseLoginOrigin(raw: string | null): string | null {
  return raw !== null && ORIGIN_PATTERN.test(raw) ? raw : null;
}

export function logoutDestination(raw: string | null): string {
  return parseLoginOrigin(raw) ?? DEFAULT_DESTINATION;
}

export function originNpsn(origin: string | null): string | null {
  return origin?.match(ORIGIN_PATTERN)?.[1] ?? null;
}

const textOf = (value: unknown): string => (typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "");

/** Baris daftar sekolah (bentuk API) -> {id,name} dari baris ber-NPSN persis; payload publik tidak membawa id. */
export function pickSchoolByNpsn(rows: unknown, npsn: string): { readonly id: string; readonly name: string } | null {
  if (!Array.isArray(rows)) return null;
  for (const row of rows) {
    if (typeof row !== "object" || row === null) continue;
    const r = row as Record<string, unknown>;
    if (textOf(r.npsn) !== npsn) continue;
    const id = textOf(r.id);
    return id ? { id, name: textOf(r.name) } : null;
  }
  return null;
}

export type LandingPlan =
  | { readonly kind: "none" }
  | { readonly kind: "other-school" }
  | { readonly kind: "preselect"; readonly npsn: string; readonly role: "SUPER_ADMIN" | "REGION_ADMIN" };

/** Setelah masuk dari /s/<npsn>: SA/Pemda memilih sekolah itu; siswa/admin sekolah lain mendarat di sekolahnya sendiri. */
export function schoolLandingPlan(me: { readonly role: Role; readonly loginPath: string | null }, origin: string | null): LandingPlan {
  const npsn = originNpsn(origin);
  if (!npsn) return { kind: "none" };
  if (me.role === "SUPER_ADMIN" || me.role === "REGION_ADMIN") return { kind: "preselect", npsn, role: me.role };
  if (me.role === "STUDENT" || me.role === "SCHOOL_ADMIN") return me.loginPath === origin ? { kind: "none" } : { kind: "other-school" };
  return { kind: "none" };
}

const FORGOT_DEFAULT = "Lupa kata sandi? Hubungi admin sekolah.";
const FORGOT_BY_KIND: Readonly<Partial<Record<IdentifierKind, string>>> = {
  nisn: "Lupa kata sandi? Minta admin sekolah mengatur ulang kata sandimu.",
  npsn: "Lupa kata sandi? Hubungi admin utama sekolah atau tim studenthub.id.",
  email: "Lupa kata sandi? Hubungi admin utama sekolah atau tim studenthub.id.",
};

/** Teks bantuan "Lupa kata sandi?" mengikuti jenis akun yang sedang diketik (belum ada alur mandiri: admin yang mengatur ulang). */
export function forgotPasswordHelp(kind: IdentifierKind): string {
  return FORGOT_BY_KIND[kind] ?? FORGOT_DEFAULT;
}
