/** Aturan murni isian masuk (spesifikasi 06-ui-ux §7.6 & §8.10): NISN/NPSN/email, toleran spasi dan tanda hubung. */
export type IdentifierKind = "empty" | "nisn" | "npsn" | "email" | "digits" | "text";

const NUMERIC_ONLY = /^[\d\s.-]+$/;
const NISN_LENGTH = 10;
const NPSN_LENGTH = 8;

/** Hanya angka/spasi/'-'/'.' -> semua pemisah dibuang; selain itu cukup trim (email & nama dibiarkan). */
export function normalizeIdentifier(raw: string): string {
  const trimmed = raw.trim();
  return NUMERIC_ONLY.test(trimmed) ? trimmed.replace(/[\s.-]/g, "") : trimmed;
}

export function identifierKind(raw: string): IdentifierKind {
  const value = normalizeIdentifier(raw);
  if (value === "") return "empty";
  if (/^\d+$/.test(value)) {
    if (value.length === NISN_LENGTH) return "nisn";
    return value.length === NPSN_LENGTH ? "npsn" : "digits";
  }
  return value.includes("@") ? "email" : "text";
}

const HINTS: Readonly<Record<IdentifierKind, string | null>> = {
  empty: null,
  text: null,
  nisn: "Masuk sebagai siswa (NISN).",
  npsn: "Masuk sebagai admin sekolah (NPSN).",
  email: "Masuk dengan email.",
  digits: "NISN 10 digit, NPSN 8 digit.",
};

export const identifierHint = (kind: IdentifierKind): string | null => HINTS[kind];

/** Halaman masuk per sekolah: /s/<NPSN 8 digit>. */
export const isSchoolLoginPath = (pathname: string): boolean => /^\/s\/\d{8}$/.test(pathname);
