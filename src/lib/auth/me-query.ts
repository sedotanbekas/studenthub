import { prisma } from "@/lib/db";
import { notFound } from "@/lib/http/errors";
import { ME_IDENTITY_SELECT } from "@/lib/schools/identity-dto";
import { SCHOOL_THEME_SELECT } from "@/lib/schools/theme-dto";
import type { MeDto } from "./auth-schemas";
import { toMe } from "./dto";
import { loadImpersonation } from "./impersonation-service";
import { listAllowedActions } from "./policy";
import { requirePrincipal, type ActionContext } from "./principal";

/** GET /auth/me: identitas, cakupan (sekolah/siswa/sponsor), dan daftar aksi POLICY yang diizinkan. */
export async function getMe(ctx: ActionContext): Promise<MeDto> {
  const principal = requirePrincipal(ctx);
  const user = await prisma.user.findUnique({
    where: { id: principal.userId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      mustChangePassword: true,
      primarySchoolId: true,
      totpEnabledAt: true,
      lastLoginAt: true,
      school: { select: { id: true, name: true, npsn: true, timezone: true, ...SCHOOL_THEME_SELECT, identity: { select: ME_IDENTITY_SELECT } } },
      student: { select: { id: true, nisn: true, nis: true, status: true, currentClass: { select: { name: true } } } },
      sponsor: { select: { id: true, companyName: true, status: true } },
      regionProvince: { select: { code: true, name: true } },
      regionCity: { select: { code: true, name: true } },
    },
  });
  if (!user) throw notFound("Akun tidak ditemukan.");
  return { ...toMe(user, listAllowedActions(principal), principal.totpEnrollmentRequired), impersonation: await loadImpersonation(principal) };
}
