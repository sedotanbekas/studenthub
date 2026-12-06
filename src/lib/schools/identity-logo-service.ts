import { createHash } from "node:crypto";
import { Prisma } from "@prisma/client";
import { writeAudit } from "@/lib/audit";
import type { ActionContext } from "@/lib/auth/principal";
import { prisma, type Tx } from "@/lib/db";
import type { IconVariant } from "@/lib/app-settings/icon-rules";
import { imageSemaphore } from "@/lib/storage/sharp-runtime";
import { processLogo, renderIcon, splashMaskGeometry, type ProcessedLogo } from "@/lib/app-settings/logo-image";
import { notFound } from "@/lib/http/errors";
import type { SchoolScope } from "@/lib/tenant/scope";
import { lockKey, withTx } from "@/lib/tx";
import { getSchoolIdentity } from "./identity-service";
import type { PublicLogoQuery, SchoolIdentityDto, UploadSchoolLogoInput } from "./identity-schemas";
import { invalidatePublicSchools } from "./public-school-service";
import { SCHOOL_NOT_FOUND_MESSAGE } from "./queries";
import { schoolConfigLockKey } from "./service";

/**
 * Logo sekolah: unggah/hapus (admin utama) dan baca publik per ukuran. Byte WebP hasil re-encode di SchoolLogo; metadata
 * (versi = logoUpdatedAt, geometri masker splash, ukuran) di SchoolIdentity. Varian 128/256/512 dirender sekali per
 * versi dan disimpan di memori proses.
 */
export const SCHOOL_LOGO_VARIANT = (size: number): IconVariant =>
  Object.freeze({ size, ratio: 0.94, background: null, silhouette: false, format: "webp" });

const LOGO_NOT_FOUND_MESSAGE = "Logo sekolah tidak ditemukan.";
const MAX_CACHED_SCHOOLS = 200;
const IMMUTABLE_CACHE = "public, max-age=31536000, immutable";
const REVALIDATE_CACHE = "public, max-age=300";
const GEOMETRY_SIZE = 512;

interface LogoAuditView {
  readonly hasLogo: boolean;
  readonly logoUpdatedAt: Date | null;
  readonly sha256: string | null;
  readonly width: number | null;
  readonly height: number | null;
}

export interface SchoolLogoFile {
  readonly data: Buffer;
  readonly mimeType: string;
}

const variantCache = new Map<string, { version: number; files: Map<number, Promise<SchoolLogoFile>> }>();

function forgetVariants(schoolId: string): void {
  variantCache.delete(schoolId);
}

function cacheEntry(schoolId: string, version: number): Map<number, Promise<SchoolLogoFile>> {
  const existing = variantCache.get(schoolId);
  if (existing?.version === version) return existing.files;
  variantCache.delete(schoolId);
  if (variantCache.size >= MAX_CACHED_SCHOOLS) {
    const oldest = variantCache.keys().next();
    if (!oldest.done) variantCache.delete(oldest.value);
  }
  const files = new Map<number, Promise<SchoolLogoFile>>();
  variantCache.set(schoolId, { version, files });
  return files;
}

async function assertSchoolExists(tx: Tx, schoolId: string): Promise<void> {
  const school = await tx.school.findFirst({ where: { id: schoolId }, select: { id: true } });
  if (!school) throw notFound(SCHOOL_NOT_FOUND_MESSAGE, "SCHOOL_NOT_FOUND");
}

async function currentLogoView(tx: Tx, schoolId: string): Promise<LogoAuditView> {
  const [identity, logo] = await Promise.all([
    tx.schoolIdentity.findFirst({ where: { schoolId }, select: { logoUpdatedAt: true, logoWidth: true, logoHeight: true } }),
    tx.schoolLogo.findFirst({ where: { schoolId }, select: { sha256: true } }),
  ]);
  return {
    hasLogo: logo !== null && identity?.logoUpdatedAt != null,
    logoUpdatedAt: identity?.logoUpdatedAt ?? null,
    sha256: logo?.sha256 ?? null,
    width: identity?.logoWidth ?? null,
    height: identity?.logoHeight ?? null,
  };
}

interface PreparedLogo {
  readonly logo: ProcessedLogo;
  readonly sha256: string;
  readonly geometry: Prisma.InputJsonValue | typeof Prisma.DbNull;
}

/** Di LUAR transaksi: validasi + re-encode + hash + geometri masker (kerja CPU/IO gambar). */
async function prepareLogo(file: UploadSchoolLogoInput["file"]): Promise<PreparedLogo> {
  const logo = await processLogo(new Uint8Array(await file.arrayBuffer()));
  const geometry = await splashMaskGeometry(await renderIcon(logo.data, SCHOOL_LOGO_VARIANT(GEOMETRY_SIZE)));
  return { logo, sha256: createHash("sha256").update(logo.data).digest("hex"), geometry: geometry ? { ...geometry } : Prisma.DbNull };
}

async function storeLogo(tx: Tx, schoolId: string, prepared: PreparedLogo, ctx: ActionContext): Promise<void> {
  await lockKey(tx, schoolConfigLockKey(schoolId));
  await assertSchoolExists(tx, schoolId);
  const before = await currentLogoView(tx, schoolId);
  if (before.hasLogo && before.sha256 === prepared.sha256) return;
  const { logo } = prepared;
  const bytes = new Uint8Array(logo.data);
  // Urutan kunci (src/lib/tx.ts): SchoolIdentity -> SchoolLogo -> AuditLog.
  const columns = { logoUpdatedAt: ctx.now, logoGeometry: prepared.geometry, logoWidth: logo.width, logoHeight: logo.height };
  await tx.schoolIdentity.upsert({ where: { schoolId }, create: { schoolId, ...columns }, update: columns });
  await tx.schoolLogo.upsert({
    where: { schoolId },
    create: { schoolId, data: bytes, mimeType: logo.mimeType, sha256: prepared.sha256 },
    update: { data: bytes, mimeType: logo.mimeType, sha256: prepared.sha256 },
  });
  const after: LogoAuditView = { hasLogo: true, logoUpdatedAt: ctx.now, sha256: prepared.sha256, width: logo.width, height: logo.height };
  await writeAudit(tx, { action: "school.logo_update", entityType: "SchoolIdentity", entityId: schoolId, schoolId, before, after }, ctx);
}

/** POST /school/identity/logo: logo baru menggantikan yang lama. Berkas sama dengan tersimpan -> no-op tanpa audit. */
export async function uploadSchoolLogo(scope: SchoolScope, input: UploadSchoolLogoInput, ctx: ActionContext): Promise<SchoolIdentityDto> {
  const prepared = await prepareLogo(input.file);
  await withTx((tx) => storeLogo(tx, scope.schoolId, prepared, ctx));
  forgetVariants(scope.schoolId);
  invalidatePublicSchools();
  return getSchoolIdentity(scope);
}

async function dropLogo(tx: Tx, schoolId: string, ctx: ActionContext): Promise<void> {
  await lockKey(tx, schoolConfigLockKey(schoolId));
  await assertSchoolExists(tx, schoolId);
  const before = await currentLogoView(tx, schoolId);
  const hasRows = before.hasLogo || before.sha256 !== null || before.logoUpdatedAt !== null;
  if (!hasRows) return;
  await tx.schoolIdentity.updateMany({
    where: { schoolId },
    data: { logoUpdatedAt: null, logoGeometry: Prisma.DbNull, logoWidth: null, logoHeight: null },
  });
  await tx.schoolLogo.deleteMany({ where: { schoolId } });
  const after: LogoAuditView = { hasLogo: false, logoUpdatedAt: null, sha256: null, width: null, height: null };
  await writeAudit(tx, { action: "school.logo_remove", entityType: "SchoolIdentity", entityId: schoolId, schoolId, before, after }, ctx);
}

/** DELETE /school/identity/logo: kembali tanpa logo. Sudah tanpa logo -> no-op tanpa audit. */
export async function removeSchoolLogo(scope: SchoolScope, ctx: ActionContext): Promise<SchoolIdentityDto> {
  await withTx((tx) => dropLogo(tx, scope.schoolId, ctx));
  forgetVariants(scope.schoolId);
  invalidatePublicSchools();
  return getSchoolIdentity(scope);
}

async function renderVariant(schoolId: string, size: number): Promise<SchoolLogoFile> {
  const stored = await prisma.schoolLogo.findFirst({ where: { schoolId }, select: { data: true } });
  if (!stored) throw notFound(LOGO_NOT_FOUND_MESSAGE, "LOGO_NOT_FOUND");
  return { data: await renderIcon(stored.data, SCHOOL_LOGO_VARIANT(size)), mimeType: "image/webp" };
}

/**
 * Logo publik (sekolah aktif + ada logo) untuk ukuran tertentu. `v` = versi sekarang -> cache immutable 1 tahun,
 * selain itu 5 menit. Selain itu -> 404 LOGO_NOT_FOUND seragam.
 */
export async function readPublicSchoolLogo(
  schoolId: string,
  query: PublicLogoQuery,
): Promise<{ readonly file: SchoolLogoFile; readonly cacheControl: string }> {
  const school = await prisma.school.findFirst({ where: { id: schoolId, isActive: true }, select: { identity: { select: { logoUpdatedAt: true } } } });
  const updatedAt = school?.identity?.logoUpdatedAt ?? null;
  if (!updatedAt) throw notFound(LOGO_NOT_FOUND_MESSAGE, "LOGO_NOT_FOUND");
  const version = updatedAt.getTime();
  const size = Number(query.size);
  const files = cacheEntry(schoolId, version);
  let pending = files.get(size);
  if (!pending) {
    // Janji disimpan SEBELUM menunggu: permintaan serentak berbagi satu render (dibatasi semafor gambar).
    pending = imageSemaphore.run(() => renderVariant(schoolId, size));
    files.set(size, pending);
    const started = pending;
    started.catch(() => {
      if (files.get(size) === started) files.delete(size);
    });
  }
  const file = await pending;
  return { file, cacheControl: query.v === String(version) ? IMMUTABLE_CACHE : REVALIDATE_CACHE };
}
