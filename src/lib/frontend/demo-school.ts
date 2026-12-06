import type { PublicSchoolDto } from "@/lib/schools/identity-schemas";
import { THEME_PRESETS } from "@/lib/schools/theme-rules";

/** Sekolah demo untuk /s/00000000 (hanya di luar produksi): NPSN cadangan tak pernah milik sekolah nyata. */
const MADANI = THEME_PRESETS.find(preset => preset.key === "madani")?.colors ?? THEME_PRESETS[0]!.colors;

export const DEMO_PUBLIC_SCHOOL: PublicSchoolDto = {
  npsn: "00000000",
  displayName: "SMA Cendekia Nusantara",
  shortName: "SMA Cendekia",
  tagline: "Belajar tekun, tumbuh bersama.",
  city: "Kota Bandung",
  logoUrl: null,
  colors: MADANI,
  shape: "bulat",
  density: "lega",
  fontPair: "ramah",
  loginPath: "/s/00000000",
};
