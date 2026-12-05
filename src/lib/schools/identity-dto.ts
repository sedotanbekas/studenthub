import type { Prisma } from "@prisma/client";
import {
  EMPTY_STORED_IDENTITY,
  resolveIdentity,
  schoolLoginPath,
  schoolLogoUrl,
  type StoredIdentity,
} from "./identity-rules";
import type { MeSchoolIdentityDto, SchoolIdentityDto } from "./identity-schemas";

/** Pemetaan baris SchoolIdentity <-> identitas tersimpan <-> DTO (dipakai /school/identity, /auth/me, DTO publik). */
export const IDENTITY_COLUMNS_SELECT = {
  displayName: true,
  shortName: true,
  tagline: true,
  shape: true,
  density: true,
  fontPair: true,
  logoUpdatedAt: true,
  updatedAt: true,
} as const satisfies Prisma.SchoolIdentitySelect;

/** Kolom identitas untuk GET /auth/me (tanpa updatedAt). */
export const ME_IDENTITY_SELECT = {
  displayName: true,
  shortName: true,
  tagline: true,
  shape: true,
  density: true,
  fontPair: true,
  logoUpdatedAt: true,
} as const satisfies Prisma.SchoolIdentitySelect;

export const SCHOOL_IDENTITY_SELECT = {
  id: true,
  name: true,
  npsn: true,
  identity: { select: IDENTITY_COLUMNS_SELECT },
} as const satisfies Prisma.SchoolSelect;

export interface SchoolIdentityRow {
  readonly id: string;
  readonly name: string;
  readonly npsn: string | null;
  readonly identity: {
    readonly displayName: string | null;
    readonly shortName: string | null;
    readonly tagline: string | null;
    readonly shape: string | null;
    readonly density: string | null;
    readonly fontPair: string | null;
    readonly logoUpdatedAt: Date | null;
    readonly updatedAt: Date;
  } | null;
}

export function storedIdentityOf(row: SchoolIdentityRow["identity"]): StoredIdentity {
  if (!row) return EMPTY_STORED_IDENTITY;
  return {
    displayName: row.displayName,
    shortName: row.shortName,
    tagline: row.tagline,
    shape: row.shape,
    density: row.density,
    fontPair: row.fontPair,
  };
}

const isCustomStored = (s: StoredIdentity): boolean => Object.values(s).some((value) => value !== null);

export function toSchoolIdentityDto(row: SchoolIdentityRow): SchoolIdentityDto {
  const stored = storedIdentityOf(row.identity);
  const resolved = resolveIdentity(stored, row.name);
  const logoUpdatedAt = row.identity?.logoUpdatedAt ?? null;
  return {
    schoolId: row.id,
    schoolName: row.name,
    npsn: row.npsn,
    ...resolved,
    isCustom: isCustomStored(stored),
    logoUrl: schoolLogoUrl(row.id, logoUpdatedAt),
    logoUpdatedAt: logoUpdatedAt?.toISOString() ?? null,
    loginPath: schoolLoginPath(row.npsn),
    updatedAt: row.identity?.updatedAt.toISOString() ?? null,
  };
}

/** `school.identity` di GET /auth/me. */
export function toMeIdentity(
  schoolId: string,
  schoolName: string,
  identity: Partial<StoredIdentity> & { readonly logoUpdatedAt?: Date | null } | null | undefined,
): MeSchoolIdentityDto {
  const r = resolveIdentity(identity, schoolName);
  return { ...r, logoUrl: schoolLogoUrl(schoolId, identity?.logoUpdatedAt ?? null) };
}

/** Bentuk audit before/after: 6 kolom tersimpan. */
export const toIdentityAudit = (s: StoredIdentity): StoredIdentity => ({ ...s });
