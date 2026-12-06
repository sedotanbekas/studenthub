import { DEFAULT_THEME, HEX_COLOR_PATTERN, resolveTheme, themeVariables, type SchoolThemeColors } from "./theme-rules";

/**
 * Aturan murni identitas tampilan sekolah (rombak UI 2026-12): nama tampilan/singkat, tagline, bentuk, kepadatan,
 * pasangan huruf, URL logo, dan cache tampilan klien (`Appearance`). Tanpa Prisma/IO; dipakai server & klien.
 */
export const SHAPES = ["tegas", "seimbang", "bulat"] as const;
export type Shape = (typeof SHAPES)[number];
export const DENSITIES = ["lega", "ringkas"] as const;
export type Density = (typeof DENSITIES)[number];
export const FONT_PAIRS = ["modern", "ramah", "jelas", "klasik", "teknik"] as const;
export type FontPair = (typeof FONT_PAIRS)[number];

export const DISPLAY_NAME_MIN = 2;
export const DISPLAY_NAME_MAX = 60;
export const SHORT_NAME_MIN = 2;
export const SHORT_NAME_MAX = 24;
export const TAGLINE_MAX = 100;
export const PUBLIC_LOGO_SIZES = [128, 256, 512] as const;
export const APPEARANCE_STORAGE_KEY = "studenthub_identity";
export const LOGO_PATH_PATTERN = /^\/api\/v1\/public\/schools\/[a-z0-9]+\/logo\?v=\d+$/;
export const SCHOOL_NPSN_PATTERN = /^\d{8}$/;
const LOGIN_PATH_PATTERN = /^\/s\/\d{8}$/;
/** NPSN cadangan untuk sekolah demo; tidak pernah dilayani halaman/rute publik. */
export const RESERVED_PUBLIC_NPSN = "00000000";
export const isPublicNpsn = (ref: string): boolean => SCHOOL_NPSN_PATTERN.test(ref) && ref !== RESERVED_PUBLIC_NPSN;
/** Kontrol C0/C1, penimpa arah teks (bidi), dan karakter lebar-nol. */
const CONTROL_PATTERN = /[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]/;
const ANGLE_PATTERN = /[<>]/;

/** Nama variabel CSS tema (urutan = themeVariables). */
export const THEME_VARIABLE_NAMES: readonly string[] = Object.freeze(Object.keys(themeVariables(DEFAULT_THEME)));

export interface StoredIdentity {
  readonly displayName: string | null;
  readonly shortName: string | null;
  readonly tagline: string | null;
  readonly shape: string | null;
  readonly density: string | null;
  readonly fontPair: string | null;
}

export interface SchoolIdentity {
  readonly displayName: string;
  readonly shortName: string;
  readonly tagline: string | null;
  readonly shape: Shape;
  readonly density: Density;
  readonly fontPair: FontPair;
}

export const DEFAULT_IDENTITY: { readonly shape: Shape; readonly density: Density; readonly fontPair: FontPair } = Object.freeze({
  shape: "seimbang",
  density: "lega",
  fontPair: "modern",
});

export const EMPTY_STORED_IDENTITY: StoredIdentity = Object.freeze({
  displayName: null,
  shortName: null,
  tagline: null,
  shape: null,
  density: null,
  fontPair: null,
});

export const isShape = (v: unknown): v is Shape => typeof v === "string" && (SHAPES as readonly string[]).includes(v);
export const isDensity = (v: unknown): v is Density => typeof v === "string" && (DENSITIES as readonly string[]).includes(v);
export const isFontPair = (v: unknown): v is FontPair => typeof v === "string" && (FONT_PAIRS as readonly string[]).includes(v);

const squeeze = (input: string): string => input.replace(/\s+/g, " ").trim();
const hasForbidden = (input: string): boolean => CONTROL_PATTERN.test(input) || ANGLE_PATTERN.test(input);

function normalizeText(input: string, min: number, max: number): string | null {
  if (hasForbidden(input)) return null;
  const value = squeeze(input);
  return value.length >= min && value.length <= max ? value : null;
}

/** Nama tampilan 2-60 karakter satu baris tanpa `<`/`>`; null = tidak sah. */
export const normalizeDisplayName = (input: string): string | null => normalizeText(input, DISPLAY_NAME_MIN, DISPLAY_NAME_MAX);

/** Nama singkat 2-24 karakter satu baris tanpa `<`/`>`; null = tidak sah. */
export const normalizeShortName = (input: string): string | null => normalizeText(input, SHORT_NAME_MIN, SHORT_NAME_MAX);

export type TaglineResult = { readonly ok: true; readonly value: string | null } | { readonly ok: false };

/** Tagline <= 100 karakter, satu baris; kosong -> `{ok:true, value:null}`. */
export function normalizeTagline(input: string): TaglineResult {
  if (/[\r\n]/.test(input) || hasForbidden(input)) return { ok: false };
  const value = squeeze(input);
  if (value.length === 0) return { ok: true, value: null };
  return value.length > TAGLINE_MAX ? { ok: false } : { ok: true, value };
}

/** Nama singkat otomatis: <= 24 apa adanya; selain itu kata-kata awal (<= 23 huruf) + `…`. */
export function defaultShortName(name: string): string {
  const clean = squeeze(name);
  if (clean.length <= SHORT_NAME_MAX) return clean;
  const limit = SHORT_NAME_MAX - 1;
  const words = clean.split(" ");
  let result = "";
  for (const word of words) {
    const next = result === "" ? word : `${result} ${word}`;
    if (next.length > limit) break;
    result = next;
  }
  return `${result === "" ? [...(words[0] ?? "")].slice(0, limit).join("") : result}…`;
}

/** Identitas efektif: nilai tersimpan yang sah, selain itu bawaan (nama resmi, seimbang/lega/modern). */
export function resolveIdentity(stored: Partial<StoredIdentity> | null | undefined, schoolName: string): SchoolIdentity {
  const displayName = normalizeDisplayName(stored?.displayName ?? "") ?? squeeze(schoolName);
  const shortName = normalizeShortName(stored?.shortName ?? "") ?? defaultShortName(displayName);
  const tagline = normalizeTagline(stored?.tagline ?? "");
  return {
    displayName,
    shortName,
    tagline: tagline.ok ? tagline.value : null,
    shape: isShape(stored?.shape) ? stored.shape : DEFAULT_IDENTITY.shape,
    density: isDensity(stored?.density) ? stored.density : DEFAULT_IDENTITY.density,
    fontPair: isFontPair(stored?.fontPair) ? stored.fontPair : DEFAULT_IDENTITY.fontPair,
  };
}

export function sameStoredIdentity(a: StoredIdentity, b: StoredIdentity): boolean {
  return (
    a.displayName === b.displayName &&
    a.shortName === b.shortName &&
    a.tagline === b.tagline &&
    a.shape === b.shape &&
    a.density === b.density &&
    a.fontPair === b.fontPair
  );
}

/** Monogram 1-2 huruf (lambang cadangan bila belum ada logo). */
export function monogram(name: string): string {
  const words = name
    .split(/\s+/)
    .map((word) => word.replace(/[^\p{L}\p{N}]/gu, ""))
    .filter((word) => word.length > 0);
  const first = words[0];
  if (first === undefined) return "S";
  const chars = (word: string): string[] => [...word];
  const second = words[1];
  const letters = second !== undefined ? `${chars(first)[0] ?? ""}${chars(second)[0] ?? ""}` : chars(first).slice(0, 2).join("");
  return letters.toLocaleUpperCase("id-ID");
}

export function identityAttributes(i: Pick<SchoolIdentity, "shape" | "density" | "fontPair">): {
  readonly "data-shape": Shape;
  readonly "data-density": Density;
  readonly "data-font": FontPair;
} {
  return { "data-shape": i.shape, "data-density": i.density, "data-font": i.fontPair };
}

export function identityVariables(colors: SchoolThemeColors): Record<string, string> {
  return themeVariables(resolveTheme(colors));
}

/** URL logo publik berversi; null bila belum ada logo. */
export function schoolLogoUrl(schoolId: string, logoUpdatedAt: Date | null): string | null {
  return logoUpdatedAt ? `/api/v1/public/schools/${schoolId}/logo?v=${logoUpdatedAt.getTime()}` : null;
}

/** Halaman masuk sekolah `/s/<npsn>` bila NPSN 8 digit. */
export function schoolLoginPath(npsn: string | null): string | null {
  return npsn !== null && SCHOOL_NPSN_PATTERN.test(npsn) ? `/s/${npsn}` : null;
}

/** Cache tampilan di localStorage klien (dipakai skrip boot tanpa kedip). */
export interface Appearance {
  readonly v: 1;
  readonly shape: Shape;
  readonly density: Density;
  readonly font: FontPair;
  readonly vars: Readonly<Record<string, string>>;
  readonly logo: string | null;
  readonly name: string;
  readonly loginPath: string | null;
}

export function buildAppearance(input: {
  readonly colors: SchoolThemeColors;
  readonly identity: SchoolIdentity;
  readonly logoUrl: string | null;
  readonly loginPath: string | null;
}): Appearance {
  const { identity } = input;
  return {
    v: 1,
    shape: identity.shape,
    density: identity.density,
    font: identity.fontPair,
    vars: identityVariables(input.colors),
    logo: input.logoUrl,
    name: identity.shortName,
    loginPath: input.loginPath,
  };
}

export const serializeAppearance = (a: Appearance): string => JSON.stringify(a);

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

function validVars(raw: unknown): Record<string, string> | null {
  if (!isRecord(raw)) return null;
  const keys = Object.keys(raw);
  if (keys.length !== THEME_VARIABLE_NAMES.length) return null;
  const out: Record<string, string> = {};
  for (const name of THEME_VARIABLE_NAMES) {
    const value = raw[name];
    if (typeof value !== "string" || !HEX_COLOR_PATTERN.test(value)) return null;
    out[name] = value;
  }
  return out;
}

function validName(raw: unknown): raw is string {
  return typeof raw === "string" && raw.length >= 1 && raw.length <= DISPLAY_NAME_MAX && !hasForbidden(raw);
}

/** Parse ketat; apa pun yang tidak sah -> null seluruhnya (gagal tertutup). */
export function parseAppearance(raw: string | null): Appearance | null {
  if (raw === null) return null;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isRecord(data) || data.v !== 1) return null;
  const { shape, density, font, logo, name, loginPath } = data;
  const vars = validVars(data.vars);
  if (!isShape(shape) || !isDensity(density) || !isFontPair(font) || vars === null) return null;
  if (logo !== null && !(typeof logo === "string" && LOGO_PATH_PATTERN.test(logo))) return null;
  if (!validName(name)) return null;
  if (loginPath !== null && !(typeof loginPath === "string" && LOGIN_PATH_PATTERN.test(loginPath))) return null;
  return { v: 1, shape, density, font, vars, logo, name, loginPath };
}

function hslOf(hex: string): { h: number; s: number; l: number } {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return { h: 0, s: 0, l };
  const s = d / (1 - Math.abs(2 * l - 1));
  const sector = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: sector * 60, s, l };
}

/** Warna primer yang mirip merah bahaya (membingungkan status): saturasi tinggi, terang menengah, hue merah. */
export function primaryClash(hex: string): boolean {
  if (!HEX_COLOR_PATTERN.test(hex)) return false;
  const { h, s, l } = hslOf(hex);
  return s >= 0.45 && l >= 0.2 && l <= 0.65 && (h <= 15 || h >= 345);
}
