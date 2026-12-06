import { demoPlatformSponsors, demoPlatformTopUps, demoReviewAds } from "./demo-ads";
import { demoAnomalyRows } from "./demo-monitor";
import { demoMonths, demoSppAnalytics } from "./demo-spp";
import type { SppAnalytics } from "./spp-analytics-rules";

/**
 * Angka beranda staf untuk mode demo (spesifikasi 06-ui-ux §7.3): tanpa jaringan, diturunkan dari data demo lain
 * (iklan/top-up/sponsor, antrean anomali, Analitik SPP) agar konsisten dengan halaman tujuannya.
 */
export interface DemoPlatformHome {
  readonly pendingAds: number;
  readonly pendingTopups: number;
  readonly pendingSponsors: number;
  readonly schoolsActive: number;
  readonly studentsActive: number;
  readonly sponsorsActive: number;
}

/** Izin & sakit menunggu persetujuan pada beranda admin demo (belum ada data demo pengajuan izin). */
export const DEMO_PENDING_LEAVE = 3;

/** Antrean tinjauan super admin + angka ringkas platform. */
export function demoPlatformHome(): DemoPlatformHome {
  return {
    pendingAds: demoReviewAds("PENDING_REVIEW").length,
    pendingTopups: demoPlatformTopUps("PENDING").length,
    pendingSponsors: demoPlatformSponsors().filter(s => s.status === "PENDING").length,
    schoolsActive: 2,
    studentsActive: 1284,
    sponsorsActive: 1,
  };
}

/** Anomali absen yang belum ditinjau (sama dengan antrean di halaman Kehadiran demo). */
export const demoUnreviewedAnomalies = (): number => demoAnomalyRows("UNREVIEWED").length;

/** "SPP 3 bulan terakhir" lingkup seluruh platform, dari data yang sama dengan halaman Analitik SPP. */
export function demoHomeSpp(now: Date = new Date()): SppAnalytics {
  return demoSppAnalytics({ scope: "all", provinceCode: "", cityCode: "", schoolId: "", months: 3 }, demoMonths(now, 3));
}
