import { z } from "zod";
import { LOGO_MAX_INPUT_BYTES } from "@/lib/app-settings/rules";
import { defineContract, type AnyContract } from "@/lib/http/contract";
import {
  publicLogoParams,
  publicLogoQuery,
  publicSchoolParams,
  publicSchoolSchema,
  schoolIdentitySchema,
  updateSchoolIdentityBody,
  uploadSchoolLogoBody,
} from "./identity-schemas";
import { schoolScopeQuery } from "./schemas";

/** Kontrak identitas sekolah (rombak UI 2026-12): /school/identity* (admin) dan /public/schools/{ref}* (publik). */
const TAG = "Sekolah";
const SCOPE_NOTE = "SUPER_ADMIN wajib menyebut `?schoolId=`; admin sekolah memakai sekolahnya sendiri (schoolId lain -> 403 `SCOPE_MISMATCH`).";
const UPLOAD_ERRORS = ["LENGTH_REQUIRED", "PAYLOAD_TOO_LARGE", "UNSUPPORTED_MEDIA_TYPE", "HEIC_NOT_SUPPORTED", "IMAGE_UNREADABLE"] as const;
/** Ruang header multipart di atas batas berkas 2 MB. */
const LOGO_MAX_BODY_BYTES = LOGO_MAX_INPUT_BYTES + 64 * 1024;

export const getSchoolIdentityContract = defineContract({
  id: "getSchoolIdentity",
  method: "GET",
  path: "/api/v1/school/identity",
  tag: TAG,
  summary: "Identitas tampilan sekolah (nama, logo, bentuk, kepadatan, huruf)",
  description: ["Nilai bawaan dipakai bila sekolah belum mengatur (`isCustom=false`). Warna ada di `GET /school/theme`.", SCOPE_NOTE].join(" "),
  action: "schools.identity.read",
  query: schoolScopeQuery,
  response: schoolIdentitySchema,
  errors: ["SCHOOL_NOT_FOUND"],
});

export const updateSchoolIdentityContract = defineContract({
  id: "updateSchoolIdentity",
  method: "PUT",
  path: "/api/v1/school/identity",
  tag: TAG,
  summary: "Ganti identitas tampilan sekolah (utuh)",
  description: [
    "Keenam kunci wajib; `null` pada nama/tagline = pakai bawaan. Isi sama dengan yang tersimpan -> 200 tanpa audit. Diaudit sebagai",
    "`school.identity_update`. Khusus admin utama (admin tambahan -> 403 `PRIMARY_ADMIN_ONLY`).",
    SCOPE_NOTE,
  ].join(" "),
  action: "schools.identity.update",
  query: schoolScopeQuery,
  body: updateSchoolIdentityBody,
  response: schoolIdentitySchema,
  errors: ["PRIMARY_ADMIN_ONLY", "IMPERSONATION_FORBIDDEN", "SCHOOL_NOT_FOUND"],
});

export const uploadSchoolLogoContract = defineContract({
  id: "uploadSchoolLogo",
  method: "POST",
  path: "/api/v1/school/identity/logo",
  tag: TAG,
  summary: "Unggah logo sekolah (multipart)",
  description: [
    "JPEG/PNG/WebP statis, sisi terpendek >= 64 px, maks 2 MB -> WebP <= 512 px tanpa EXIF (transparansi dipertahankan).",
    "Berkas yang sama dengan yang tersimpan -> 200 tanpa audit. Diaudit sebagai `school.logo_update`. Gagal aturan -> 422 `LOGO_INVALID` {reason}.",
    SCOPE_NOTE,
  ].join(" "),
  action: "schools.identity.update",
  query: schoolScopeQuery,
  body: uploadSchoolLogoBody,
  bodyType: "multipart",
  maxBodyBytes: LOGO_MAX_BODY_BYTES,
  response: schoolIdentitySchema,
  rateLimit: { limiter: "UPLOAD", key: "user" },
  errors: ["LOGO_INVALID", ...UPLOAD_ERRORS, "RATE_LIMITED", "PRIMARY_ADMIN_ONLY", "SCHOOL_NOT_FOUND"],
});

export const removeSchoolLogoContract = defineContract({
  id: "removeSchoolLogo",
  method: "DELETE",
  path: "/api/v1/school/identity/logo",
  tag: TAG,
  summary: "Hapus logo sekolah",
  description: ["Diaudit sebagai `school.logo_remove`; sudah tanpa logo -> 200 tanpa audit.", SCOPE_NOTE].join(" "),
  action: "schools.identity.update",
  query: schoolScopeQuery,
  response: schoolIdentitySchema,
  errors: ["PRIMARY_ADMIN_ONLY", "SCHOOL_NOT_FOUND"],
});

export const getPublicSchoolContract = defineContract({
  id: "getPublicSchool",
  method: "GET",
  path: "/api/v1/public/schools/{ref}",
  tag: TAG,
  summary: "Data publik sekolah per NPSN (halaman masuk /s/<NPSN>)",
  description: [
    "Hanya field non-sensitif (nama tampilan, tagline, kota, logo, warna, bentuk, kepadatan, huruf). Sekolah tak ada, nonaktif, atau NPSN",
    "salah format -> 404 `SCHOOL_NOT_FOUND` seragam. Cache publik 60 dtk.",
  ].join(" "),
  action: "public",
  params: publicSchoolParams,
  response: publicSchoolSchema,
  rateLimit: { limiter: "PUBLIC_SCHOOL", key: "ip" },
  errors: ["SCHOOL_NOT_FOUND", "RATE_LIMITED"],
});

export const getPublicSchoolLogoContract = defineContract({
  id: "getPublicSchoolLogo",
  method: "GET",
  path: "/api/v1/public/schools/{ref}/logo",
  tag: TAG,
  summary: "Gambar logo sekolah (publik, WebP)",
  description: [
    "`ref` = ID sekolah (dari `logoUrl`). `size` 128/256/512 (bawaan 256). `v` sama dengan versi sekarang -> Cache-Control immutable 1 tahun,",
    "selain itu 5 menit. Tanpa logo / sekolah nonaktif -> 404 `LOGO_NOT_FOUND`.",
  ].join(" "),
  action: "public",
  params: publicLogoParams,
  query: publicLogoQuery,
  response: z.unknown(),
  binary: true,
  binaryMediaTypes: ["image/webp"],
  rateLimit: { limiter: "PUBLIC_SCHOOL_LOGO", key: "ip" },
  errors: ["LOGO_NOT_FOUND", "RATE_LIMITED"],
});

export const schoolIdentityContracts: readonly AnyContract[] = [
  getSchoolIdentityContract,
  updateSchoolIdentityContract,
  uploadSchoolLogoContract,
  removeSchoolLogoContract,
  getPublicSchoolContract,
  getPublicSchoolLogoContract,
];
