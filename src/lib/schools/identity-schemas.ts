import { z } from "zod";
import {
  DENSITIES,
  DISPLAY_NAME_MAX,
  DISPLAY_NAME_MIN,
  FONT_PAIRS,
  PUBLIC_LOGO_SIZES,
  SHAPES,
  SHORT_NAME_MAX,
  SHORT_NAME_MIN,
  TAGLINE_MAX,
  normalizeDisplayName,
  normalizeShortName,
  normalizeTagline,
} from "./identity-rules";
import { HEX_COLOR_PATTERN } from "./theme-rules";

/**
 * Skema zod identitas sekolah (rombak UI 2026-12). Modul kecil terpisah agar auth-schemas (/auth/me) bisa memakai
 * `MeSchoolIdentity` tanpa menarik kontrak/servis.
 */
const dateTime = z.string().meta({ format: "date-time" });

export const DISPLAY_NAME_MESSAGE = `Nama tampilan ${DISPLAY_NAME_MIN}–${DISPLAY_NAME_MAX} karakter, satu baris, tanpa tanda < >.`;
export const SHORT_NAME_MESSAGE = `Nama singkat ${SHORT_NAME_MIN}–${SHORT_NAME_MAX} karakter, satu baris, tanpa tanda < >.`;
export const TAGLINE_MESSAGE = `Tagline maksimal ${TAGLINE_MAX} karakter dan satu baris.`;

function nullableText<T>(normalize: (value: string) => T | null, message: string, description: string) {
  return z
    .string()
    .max(200)
    .nullable()
    .transform((value, ctx): T | null => {
      if (value === null) return null;
      const result = normalize(value);
      if (result === null) {
        ctx.addIssue({ code: "custom", message });
        return z.NEVER;
      }
      return result;
    })
    .meta({ description });
}

const taglineField = z
  .string()
  .max(200)
  .nullable()
  .transform((value, ctx): string | null => {
    if (value === null) return null;
    const result = normalizeTagline(value);
    if (!result.ok) {
      ctx.addIssue({ code: "custom", message: TAGLINE_MESSAGE });
      return z.NEVER;
    }
    return result.value;
  })
  .meta({ description: `Tagline (maks ${TAGLINE_MAX} karakter, satu baris). null/kosong = tanpa tagline.` });

/** PUT = ganti utuh: keenam kunci wajib; null = pakai bawaan. */
export const updateSchoolIdentityBody = z
  .strictObject({
    displayName: nullableText(normalizeDisplayName, DISPLAY_NAME_MESSAGE, "Nama tampilan. null = nama resmi sekolah."),
    shortName: nullableText(normalizeShortName, SHORT_NAME_MESSAGE, "Nama singkat (sidebar, tab HP). null = diturunkan dari nama tampilan."),
    tagline: taglineField,
    shape: z.enum(SHAPES).meta({ description: "Bentuk sudut: tegas, seimbang (bawaan), bulat." }),
    density: z.enum(DENSITIES).meta({ description: "Kepadatan: lega (bawaan) atau ringkas." }),
    fontPair: z.enum(FONT_PAIRS).meta({ description: "Pasangan huruf: modern (bawaan), ramah, jelas, klasik, teknik." }),
  })
  .meta({ id: "UpdateSchoolIdentityInput" });
export type UpdateSchoolIdentityInput = z.output<typeof updateSchoolIdentityBody>;

export const uploadSchoolLogoBody = z
  .strictObject({
    file: z.file().min(1, "Berkas logo wajib diisi.").meta({ description: "JPEG/PNG/WebP statis, sisi terpendek >= 64 px, maks 2 MB. Disimpan WebP <= 512 px (transparansi dipertahankan) tanpa EXIF." }),
  })
  .meta({ id: "UploadSchoolLogoInput" });
export type UploadSchoolLogoInput = z.output<typeof uploadSchoolLogoBody>;

export const schoolIdentitySchema = z
  .object({
    schoolId: z.string(),
    schoolName: z.string().meta({ description: "Nama resmi sekolah (tidak berubah lewat identitas)." }),
    npsn: z.string().nullable(),
    displayName: z.string().meta({ description: "Hasil resolveIdentity: nilai tersimpan atau nama resmi." }),
    shortName: z.string(),
    tagline: z.string().nullable(),
    shape: z.enum(SHAPES),
    density: z.enum(DENSITIES),
    fontPair: z.enum(FONT_PAIRS),
    isCustom: z.boolean().meta({ description: "true = ada kolom identitas yang diatur sekolah (non-null)." }),
    logoUrl: z.string().nullable().meta({ description: "URL logo publik berversi (?v=). null = belum ada logo." }),
    logoUpdatedAt: dateTime.nullable(),
    loginPath: z.string().nullable().meta({ description: "Halaman masuk sekolah `/s/<NPSN>`; null bila belum ber-NPSN." }),
    updatedAt: dateTime.nullable().meta({ description: "null bila sekolah belum pernah mengatur identitas." }),
  })
  .meta({ id: "SchoolIdentity" });
export type SchoolIdentityDto = z.input<typeof schoolIdentitySchema>;

/** Bagian identitas di GET /auth/me (`school.identity`). */
export const meSchoolIdentitySchema = z
  .object({
    displayName: z.string(),
    shortName: z.string(),
    tagline: z.string().nullable(),
    shape: z.enum(SHAPES),
    density: z.enum(DENSITIES),
    fontPair: z.enum(FONT_PAIRS),
    logoUrl: z.string().nullable(),
  })
  .meta({ id: "MeSchoolIdentity" });
export type MeSchoolIdentityDto = z.input<typeof meSchoolIdentitySchema>;

const publicColor = z.string().regex(HEX_COLOR_PATTERN);

export const publicSchoolSchema = z
  .object({
    npsn: z.string(),
    displayName: z.string(),
    shortName: z.string(),
    tagline: z.string().nullable(),
    city: z.string().nullable().meta({ description: "Nama kabupaten/kota." }),
    logoUrl: z.string().nullable(),
    colors: z.object({
      primaryColor: publicColor,
      secondaryColor: publicColor,
      bannerColor: publicColor,
      animationColor: publicColor,
      logoColor: publicColor,
    }),
    shape: z.enum(SHAPES),
    density: z.enum(DENSITIES),
    fontPair: z.enum(FONT_PAIRS),
    loginPath: z.string(),
  })
  .meta({ id: "PublicSchool" });
export type PublicSchoolDto = z.input<typeof publicSchoolSchema>;

export const publicSchoolParams = z.object({
  ref: z.string().max(32).meta({ description: "NPSN sekolah (8 digit)." }),
});

export const publicLogoParams = z.object({
  ref: z.string().max(64).meta({ description: "ID sekolah (dari `logoUrl`)." }),
});

export const publicLogoQuery = z.object({
  v: z.string().regex(/^\d{1,20}$/).optional().meta({ description: "Versi logo (ms). Sama dengan versi sekarang -> cache immutable 1 tahun." }),
  size: z
    .enum(PUBLIC_LOGO_SIZES.map(String) as [string, ...string[]])
    .default("256")
    .meta({ description: "Sisi kanvas persegi (px): 128, 256 (bawaan), atau 512." }),
});
export type PublicLogoQuery = z.output<typeof publicLogoQuery>;
