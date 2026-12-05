import { writeAudit } from "@/lib/audit";
import type { ActionContext } from "@/lib/auth/principal";
import { prisma, type Tx } from "@/lib/db";
import { notFound } from "@/lib/http/errors";
import type { SchoolScope } from "@/lib/tenant/scope";
import { lockKey, withTx } from "@/lib/tx";
import { SCHOOL_IDENTITY_SELECT, storedIdentityOf, toIdentityAudit, toSchoolIdentityDto } from "./identity-dto";
import { DEFAULT_IDENTITY, sameStoredIdentity, type StoredIdentity } from "./identity-rules";
import type { SchoolIdentityDto, UpdateSchoolIdentityInput } from "./identity-schemas";
import { invalidatePublicSchools } from "./public-school-service";
import { SCHOOL_NOT_FOUND_MESSAGE } from "./queries";
import { schoolConfigLockKey } from "./service";

/**
 * Identitas tampilan sekolah (GET/PUT /school/identity). Scope sudah diverifikasi resolveSchoolScope; kunci baris
 * SchoolIdentity = scope.schoolId (bukan id dari input). Mutasi: kunci school-config (sama dengan tema) -> baca ->
 * bandingkan -> tulis -> audit di transaksi yang sama. Tidak berubah -> tanpa tulis & tanpa audit.
 */
export async function getSchoolIdentity(scope: SchoolScope): Promise<SchoolIdentityDto> {
  const row = await prisma.school.findFirst({ where: { id: scope.schoolId }, select: SCHOOL_IDENTITY_SELECT });
  if (!row) throw notFound(SCHOOL_NOT_FOUND_MESSAGE, "SCHOOL_NOT_FOUND");
  return toSchoolIdentityDto(row);
}

function storedFromInput(input: UpdateSchoolIdentityInput): StoredIdentity {
  return {
    displayName: input.displayName,
    shortName: input.shortName,
    tagline: input.tagline,
    shape: input.shape,
    density: input.density,
    fontPair: input.fontPair,
  };
}

async function assertSchoolExists(tx: Tx, schoolId: string): Promise<void> {
  const school = await tx.school.findFirst({ where: { id: schoolId }, select: { id: true } });
  if (!school) throw notFound(SCHOOL_NOT_FOUND_MESSAGE, "SCHOOL_NOT_FOUND");
}

/** Bentuk/kepadatan/huruf kosong sama artinya dengan bawaan: tanpa baris SchoolIdentity pun PUT bawaan = tanpa perubahan. */
const withDefaults = (s: StoredIdentity): StoredIdentity => ({
  ...s,
  shape: s.shape ?? DEFAULT_IDENTITY.shape,
  density: s.density ?? DEFAULT_IDENTITY.density,
  fontPair: s.fontPair ?? DEFAULT_IDENTITY.fontPair,
});

async function replaceIdentity(tx: Tx, schoolId: string, next: StoredIdentity, ctx: ActionContext): Promise<void> {
  await lockKey(tx, schoolConfigLockKey(schoolId));
  await assertSchoolExists(tx, schoolId);
  const row = await tx.schoolIdentity.findFirst({ where: { schoolId } });
  const current = storedIdentityOf(row);
  if (sameStoredIdentity(withDefaults(current), withDefaults(next))) return;
  await tx.schoolIdentity.upsert({ where: { schoolId }, create: { schoolId, ...next }, update: next });
  await writeAudit(
    tx,
    {
      action: "school.identity_update",
      entityType: "SchoolIdentity",
      entityId: schoolId,
      schoolId,
      before: toIdentityAudit(current),
      after: toIdentityAudit(next),
    },
    ctx,
  );
}

/** PUT: ganti utuh identitas teks/bentuk/kepadatan/huruf (logo lewat identity-logo-service). Audit `school.identity_update`. */
export async function updateSchoolIdentity(scope: SchoolScope, input: UpdateSchoolIdentityInput, ctx: ActionContext): Promise<SchoolIdentityDto> {
  await withTx((tx) => replaceIdentity(tx, scope.schoolId, storedFromInput(input), ctx));
  invalidatePublicSchools();
  return getSchoolIdentity(scope);
}
