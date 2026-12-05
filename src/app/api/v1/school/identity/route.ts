import { requirePrincipal } from "@/lib/auth/principal";
import { defineRoute } from "@/lib/http/route";
import { getSchoolIdentityContract, updateSchoolIdentityContract } from "@/lib/schools/identity-contracts";
import { getSchoolIdentity, updateSchoolIdentity } from "@/lib/schools/identity-service";
import { resolveSchoolScope } from "@/lib/tenant/scope";

export const runtime = "nodejs";

export const GET = defineRoute(getSchoolIdentityContract, async ({ query }, ctx) => ({
  data: await getSchoolIdentity(resolveSchoolScope(requirePrincipal(ctx), query.schoolId)),
}));

export const PUT = defineRoute(updateSchoolIdentityContract, async ({ query, body }, ctx) => ({
  data: await updateSchoolIdentity(resolveSchoolScope(requirePrincipal(ctx), query.schoolId), body, ctx),
}));
