import {
  DEFAULT_IDENTITY,
  defaultShortName,
  normalizeDisplayName,
  normalizeShortName,
  normalizeTagline,
  resolveIdentity,
  type Density,
  type FontPair,
  type SchoolIdentity,
  type Shape,
} from "@/lib/schools/identity-rules";
import { THEME_PRESETS, sameTheme, type SchoolThemeColors } from "@/lib/schools/theme-rules";

/**
 * Aturan murni editor "Identitas sekolah": bentuk draf isian, badan PUT /school/identity, deteksi perubahan, dan
 * pemeriksaan berkas logo. Tanpa React/IO (dipakai identity/use-identity-editor.ts dan diuji di sebelahnya).
 */
export const LOGO_MAX_BYTES = 2 * 1024 * 1024;
export const LOGO_ACCEPT = "image/png,image/jpeg,image/webp";
const LOGO_TYPES: readonly string[] = ["image/png", "image/jpeg", "image/webp"];

/** Pesan sama persis dengan validasi server (identity-schemas.ts). */
export const DISPLAY_NAME_ERROR = "Nama tampilan 2–60 karakter, satu baris, tanpa tanda < >.";
export const SHORT_NAME_ERROR = "Nama singkat 2–24 karakter, satu baris, tanpa tanda < >.";
export const TAGLINE_ERROR = "Tagline maksimal 100 karakter dan satu baris.";

/** Isian editor: teks apa adanya (boleh kosong = bawaan), pilihan, dan lima warna. */
export interface IdentityDraft {
  readonly displayName: string;
  readonly shortName: string;
  readonly tagline: string;
  readonly shape: Shape;
  readonly density: Density;
  readonly fontPair: FontPair;
  readonly colors: SchoolThemeColors;
}

export interface IdentityBody {
  readonly displayName: string | null;
  readonly shortName: string | null;
  readonly tagline: string | null;
  readonly shape: Shape;
  readonly density: Density;
  readonly fontPair: FontPair;
}

export interface IdentityFieldErrors {
  readonly displayName?: string;
  readonly shortName?: string;
  readonly tagline?: string;
}

type IdentityFields = Pick<SchoolIdentity, "displayName" | "shortName" | "shape" | "density" | "fontPair"> & { readonly tagline: string | null };

const squeeze = (value: string): string => value.replace(/\s+/g, " ").trim();

export function draftFromDto(identity: IdentityFields, colors: SchoolThemeColors): IdentityDraft {
  return {
    displayName: identity.displayName,
    // Nama singkat turunan bawaan = kosong (mengikuti nama tampilan; tidak membeku saat nama tampilan diubah).
    shortName: identity.shortName === defaultShortName(identity.displayName) ? "" : identity.shortName,
    tagline: identity.tagline ?? "",
    shape: identity.shape,
    density: identity.density,
    fontPair: identity.fontPair,
    colors,
  };
}

/** Nama tampilan yang sedang berlaku untuk draf (kosong = nama resmi). */
function effectiveDisplayName(draft: IdentityDraft, schoolName: string): string {
  return squeeze(draft.displayName) || squeeze(schoolName);
}

/** Badan PUT /school/identity: nilai yang sama dengan bawaan dikirim `null` (server memakai bawaan). */
export function identityBody(draft: IdentityDraft, schoolName: string): IdentityBody {
  const display = squeeze(draft.displayName);
  const shortName = squeeze(draft.shortName);
  const tagline = squeeze(draft.tagline);
  return {
    displayName: display === "" || display === squeeze(schoolName) ? null : display,
    shortName: shortName === "" || shortName === defaultShortName(effectiveDisplayName(draft, schoolName)) ? null : shortName,
    tagline: tagline === "" ? null : tagline,
    shape: draft.shape,
    density: draft.density,
    fontPair: draft.fontPair,
  };
}

/** Badan "Kembalikan bawaan": semua teks null dan pilihan bawaan. */
export function resetBody(): IdentityBody {
  return { displayName: null, shortName: null, tagline: null, shape: DEFAULT_IDENTITY.shape, density: DEFAULT_IDENTITY.density, fontPair: DEFAULT_IDENTITY.fontPair };
}

export const colorsChanged = (a: IdentityDraft, b: IdentityDraft): boolean => !sameTheme(a.colors, b.colors);

/** Perubahan selain warna (warna disimpan lewat /school/theme). Spasi ekstra tidak dihitung. */
export function identityChanged(a: IdentityDraft, b: IdentityDraft): boolean {
  return (
    squeeze(a.displayName) !== squeeze(b.displayName) ||
    squeeze(a.shortName) !== squeeze(b.shortName) ||
    squeeze(a.tagline) !== squeeze(b.tagline) ||
    a.shape !== b.shape ||
    a.density !== b.density ||
    a.fontPair !== b.fontPair
  );
}

/** Galat isian untuk ditampilkan saat mengetik. Kosong = bawaan; nama resmi tidak dipersoalkan walau panjang. */
export function identityFieldErrors(draft: IdentityDraft, schoolName = ""): IdentityFieldErrors {
  const display = squeeze(draft.displayName);
  const shortName = squeeze(draft.shortName);
  const tagline = normalizeTagline(draft.tagline);
  return {
    ...(display !== "" && display !== squeeze(schoolName) && normalizeDisplayName(display) === null ? { displayName: DISPLAY_NAME_ERROR } : {}),
    ...(shortName !== "" && normalizeShortName(shortName) === null ? { shortName: SHORT_NAME_ERROR } : {}),
    ...(!tagline.ok ? { tagline: TAGLINE_ERROR } : {}),
  };
}

/** Identitas untuk pratinjau: isian tak sah jatuh ke bawaan agar pratinjau tidak rusak saat mengetik. */
export function previewIdentity(draft: IdentityDraft, schoolName: string): SchoolIdentity {
  return resolveIdentity({
    displayName: draft.displayName, shortName: draft.shortName, tagline: draft.tagline,
    shape: draft.shape, density: draft.density, fontPair: draft.fontPair,
  }, schoolName);
}

/** Kunci preset yang warnanya persis sama dengan `colors`; null = kustom. */
export const presetKeyOf = (colors: SchoolThemeColors): string | null => THEME_PRESETS.find(p => sameTheme(p.colors, colors))?.key ?? null;

/** Pemeriksaan awal berkas logo di peramban; server tetap memeriksa ulang (isi gambar, sisi terpendek). */
export function logoFileProblem(file: { readonly type: string; readonly size: number }): string | null {
  if (!LOGO_TYPES.includes(file.type)) return "Logo harus berupa gambar JPEG, PNG, atau WebP.";
  if (file.size > LOGO_MAX_BYTES) return "Ukuran logo maksimal 2 MB.";
  return null;
}
