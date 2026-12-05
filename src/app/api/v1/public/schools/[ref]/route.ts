import { defineRoute } from "@/lib/http/route";
import { getPublicSchoolContract } from "@/lib/schools/identity-contracts";
import { getPublicSchool } from "@/lib/schools/public-school-service";

export const runtime = "nodejs";

export const GET = defineRoute(getPublicSchoolContract, async ({ params }) => ({
  data: await getPublicSchool(params.ref),
  headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=300" },
}));
