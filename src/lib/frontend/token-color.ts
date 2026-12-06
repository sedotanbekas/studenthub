/** Membaca warna dari token CSS saat runtime (Leaflet butuh nilai warna, bukan `var()`); `fallback` bila token kosong/SSR. */
export function readTokenColor(token: string, fallback: string): string {
  if (typeof document === "undefined") return fallback;
  const value = getComputedStyle(document.documentElement).getPropertyValue(token).trim();
  return value || fallback;
}

/** Warna aksen sekolah (`--primary`) untuk titik dan area sekolah di peta. */
export const readSchoolAccent = (): string => readTokenColor("--primary", "#1d4ed8");
