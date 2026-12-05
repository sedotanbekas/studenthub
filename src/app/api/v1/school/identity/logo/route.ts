import { requirePrincipal } from "@/lib/auth/principal";
import { defineRoute } from "@/lib/http/route";
import { removeSchoolLogoContract, uploadSchoolLogoContract } from "@/lib/schools/identity-contracts";
import { removeSchoolLogo, uploadSchoolLogo } from "@/lib/schools/identity-logo-service";
import { resolveSchoolScope } from "@/lib/tenant/scope";

export const runtime = "nodejs";

export const POST = defineRoute(uploadSchoolLogoContract, async ({ query, body }, ctx) => ({
  data: await uploadSchoolLogo(resolveSchoolScope(requirePrincipal(ctx), query.schoolId), body, ctx),
}));

export const DELETE = defineRoute(removeSchoolLogoContract, async ({ query }, ctx) => ({
  data: await removeSchoolLogo(resolveSchoolScope(requirePrincipal(ctx), query.schoolId), ctx),
}));
