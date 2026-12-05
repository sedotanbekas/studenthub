import { publicImageResponse } from "@/lib/app-settings/image-response";
import { defineRoute } from "@/lib/http/route";
import { getPublicSchoolLogoContract } from "@/lib/schools/identity-contracts";
import { readPublicSchoolLogo } from "@/lib/schools/identity-logo-service";

export const runtime = "nodejs";

export const GET = defineRoute(getPublicSchoolLogoContract, async ({ params, query }) => {
  const { file, cacheControl } = await readPublicSchoolLogo(params.ref, query);
  return publicImageResponse(file, cacheControl);
});
