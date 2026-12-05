import { prisma } from "@/lib/db";
import { notFound } from "@/lib/http/errors";
import { log, safeErrorFields } from "@/lib/log";
import { IDENTITY_COLUMNS_SELECT, storedIdentityOf } from "./identity-dto";
import { SCHOOL_NPSN_PATTERN, resolveIdentity, schoolLoginPath, schoolLogoUrl } from "./identity-rules";
import type { PublicSchoolDto } from "./identity-schemas";
import { SCHOOL_THEME_SELECT, toSchoolThemeDto } from "./theme-dto";

/**
 * Data publik sekolah per NPSN (GET /public/schools/{npsn}, halaman /s/<npsn>): hanya field non-sensitif. Cache
 * dalam proses (TTL 60 dtk, maks 1.000 entri, hasil 404 ikut di-cache); setiap perubahan identitas/tema/sekolah
 * memanggil invalidatePublicSchools() SETELAH transaksi sukses. Sekolah tak ada / nonaktif / NPSN salah format ->
 * 404 seragam tanpa membedakan sebabnya.
 */
const TTL_MS = 60_000;
const MAX_ENTRIES = 1_000;
export const PUBLIC_SCHOOL_NOT_FOUND_MESSAGE = "Sekolah tidak ditemukan.";

const PUBLIC_SCHOOL_SELECT = {
  id: true,
  npsn: true,
  name: true,
  isActive: true,
  city: { select: { name: true } },
  identity: { select: IDENTITY_COLUMNS_SELECT },
  ...SCHOOL_THEME_SELECT,
} as const;

const cache = new Map<string, { at: number; value: PublicSchoolDto | null }>();

export function invalidatePublicSchools(): void {
  cache.clear();
}

function remember(npsn: string, value: PublicSchoolDto | null, now: number): void {
  if (!cache.has(npsn) && cache.size >= MAX_ENTRIES) {
    const oldest = cache.keys().next();
    if (!oldest.done) cache.delete(oldest.value);
  }
  cache.set(npsn, { at: now, value });
}

async function loadPublicSchool(npsn: string): Promise<PublicSchoolDto | null> {
  const row = await prisma.school.findFirst({ where: { npsn, isActive: true }, select: PUBLIC_SCHOOL_SELECT });
  if (!row?.npsn) return null;
  const { preset: _preset, isCustom: _isCustom, updatedAt: _updatedAt, ...colors } = toSchoolThemeDto(row);
  const identity = resolveIdentity(storedIdentityOf(row.identity), row.name);
  return {
    npsn: row.npsn,
    displayName: identity.displayName,
    shortName: identity.shortName,
    tagline: identity.tagline,
    city: row.city.name,
    logoUrl: schoolLogoUrl(row.id, row.identity?.logoUpdatedAt ?? null),
    colors,
    shape: identity.shape,
    density: identity.density,
    fontPair: identity.fontPair,
    loginPath: schoolLoginPath(row.npsn) ?? `/s/${row.npsn}`,
  };
}

/** DTO publik atau null (tidak ada / nonaktif / format salah). Galat DB dilempar. */
async function readPublicSchool(ref: string, now: number): Promise<PublicSchoolDto | null> {
  if (!SCHOOL_NPSN_PATTERN.test(ref)) return null;
  const hit = cache.get(ref);
  if (hit && now - hit.at <= TTL_MS) return hit.value;
  const value = await loadPublicSchool(ref);
  remember(ref, value, now);
  return value;
}

/** Route publik: tidak ditemukan -> 404 SCHOOL_NOT_FOUND seragam. */
export async function getPublicSchool(ref: string, now: number = Date.now()): Promise<PublicSchoolDto> {
  const value = await readPublicSchool(ref, now);
  if (!value) throw notFound(PUBLIC_SCHOOL_NOT_FOUND_MESSAGE, "SCHOOL_NOT_FOUND");
  return value;
}

/** Halaman /s/<npsn>: tidak ditemukan atau galat DB -> null (galat dicatat), halaman tidak boleh jatuh. */
export async function getPublicSchoolOrNull(ref: string, now: number = Date.now()): Promise<PublicSchoolDto | null> {
  try {
    return await readPublicSchool(ref, now);
  } catch (error) {
    log.error("public_school.read_failed", safeErrorFields(error));
    return null;
  }
}
