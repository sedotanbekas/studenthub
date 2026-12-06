import type { Envelope } from "@/lib/frontend/types";
import type { SppAnalytics } from "@/lib/frontend/spp-analytics-rules";

/** Ringkasan "SPP 3 bulan terakhir" beranda super admin & Admin Pemda (`scope=all` = lingkup akun itu). */
export const SPP_HOME_PATH = "/analytics/spp?scope=all&months=3";

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;
const isBucket = (value: unknown, key: "amount" | "count"): boolean => isRecord(value) && typeof value[key] === "number";

/** Penjaga bentuk respons Analitik SPP yang dipakai beranda; bentuk asing = galat kartu, bukan layar kosong. */
export function parseSppHome(response: Envelope): SppAnalytics {
  const d = response.data;
  const totals = isRecord(d) ? d.totals : null;
  const valid = isRecord(totals) && isBucket(totals.overdue, "amount") && isBucket(totals.late, "count")
    && typeof totals.overdueStudents === "number" && (totals.collectionRate === null || typeof totals.collectionRate === "number");
  if (!valid || !isRecord(d) || !Array.isArray(d.breakdown) || !isRecord(d.scope)) throw new Error("Data SPP tidak dapat dibaca. Coba muat ulang.");
  return d as unknown as SppAnalytics;
}
