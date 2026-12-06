import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { SchoolLogin } from "@/components/hub/school-login";
import { appEnvOfHost, demoAllowed } from "@/lib/frontend/app-env";
import { DEMO_PUBLIC_SCHOOL } from "@/lib/frontend/demo-school";
import { readSessionHint } from "@/lib/frontend/session-hint";
import { RESERVED_PUBLIC_NPSN, SCHOOL_NPSN_PATTERN, isPublicNpsn } from "@/lib/schools/identity-rules";
import type { PublicSchoolDto } from "@/lib/schools/identity-schemas";
import { getPublicSchoolOrNull } from "@/lib/schools/public-school-service";

/**
 * Halaman masuk sekolah (spesifikasi 06-ui-ux §5.8): identitas dibaca langsung dari layanan (bukan lewat HTTP). NPSN
 * sekolah demo (00000000) hanya ada di luar produksi; format salah / tak dikenal / nonaktif = halaman "tidak ditemukan".
 */
interface PageProps { readonly params: Promise<{ npsn: string }> }

async function loadSchool(npsn: string): Promise<PublicSchoolDto | null> {
  if (npsn === RESERVED_PUBLIC_NPSN) return demoAllowed(appEnvOfHost((await headers()).get("host"))) ? DEMO_PUBLIC_SCHOOL : null;
  return isPublicNpsn(npsn) ? getPublicSchoolOrNull(npsn) : null;
}

const NO_INDEX = { index: false, follow: false } as const;

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { npsn } = await params;
  const school = SCHOOL_NPSN_PATTERN.test(npsn) ? await loadSchool(npsn) : null;
  return { title: { absolute: school ? `${school.displayName} — Masuk` : "Sekolah tidak ditemukan" }, robots: NO_INDEX };
}

export default async function Page({ params }: PageProps) {
  const { npsn } = await params;
  if (!SCHOOL_NPSN_PATTERN.test(npsn)) notFound();
  const jar = await cookies();
  const hint = readSessionHint(name => jar.get(name)?.value);
  if (hint.account || hint.demo) redirect("/hub");
  const school = await loadSchool(npsn);
  if (!school) notFound();
  return <SchoolLogin school={school} />;
}
