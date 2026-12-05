import type { ChecklistStep } from "./onboarding-rules";

/** Aturan murni beranda staf (spesifikasi 06-ui-ux §7.6): "Perlu ditindaklanjuti", kemajuan persiapan, antrean tinjauan. */
export interface AttentionFacts {
  readonly pendingLeave: number | null;
  readonly unreviewedAnomalies: number | null;
  readonly pendingPayments: number | null;
  readonly draftStudents: number | null;
  readonly unpublishedReports: number | null;
}
export interface AttentionItem { readonly key: keyof AttentionFacts; readonly title: string; readonly note: string; readonly count: number; readonly href: string; readonly icon: string }

type AttentionText = Omit<AttentionItem, "key" | "count">;
const ATTENTION: ReadonlyArray<readonly [keyof AttentionFacts, AttentionText]> = [
  ["pendingLeave", { title: "Izin & sakit menunggu persetujuan", note: "Setujui atau tolak sebelum rekap harian.", href: "/hub/attendance", icon: "clipboard" }],
  ["unreviewedAnomalies", { title: "Absen beranomali belum ditinjau", note: "Periksa foto & lokasi yang ditandai.", href: "/hub/attendance", icon: "alert" }],
  ["pendingPayments", { title: "Bukti transfer menunggu verifikasi", note: "Cocokkan dengan mutasi rekening.", href: "/hub/billing", icon: "receipt" }],
  ["draftStudents", { title: "Siswa masih draf", note: "Lengkapi data lalu aktifkan akunnya.", href: "/hub/students", icon: "graduation" }],
  ["unpublishedReports", { title: "Rapor belum diterbitkan", note: "Periksa nilai sebelum menerbitkan.", href: "/hub/reports", icon: "report" }],
];

const hasCount = (value: number | null): value is number => value !== null && value > 0;

/** Hal yang menunggu admin; hitungan null (belum termuat) atau 0 dibuang. */
export function attentionItems(facts: AttentionFacts): AttentionItem[] {
  return ATTENTION.flatMap(([key, text]) => { const count = facts[key]; return hasCount(count) ? [{ key, count, ...text }] : []; });
}

/** Kemajuan daftar persiapan: "4 dari 6 selesai" + langkah berikutnya (todo pertama). */
export function setupProgress(steps: readonly ChecklistStep[]): { readonly done: number; readonly total: number; readonly next: ChecklistStep | null } {
  return { done: steps.filter((step) => step.status === "done").length, total: steps.length, next: steps.find((step) => step.status === "todo") ?? null };
}

export interface QueueCounts { readonly pendingAds: number | null; readonly pendingTopups: number | null; readonly pendingSponsors: number | null }
export interface QueueItem { readonly key: keyof QueueCounts; readonly title: string; readonly count: number; readonly href: string; readonly icon: string }

const QUEUE: ReadonlyArray<readonly [keyof QueueCounts, Omit<QueueItem, "key" | "count">]> = [
  ["pendingAds", { title: "Iklan menunggu tinjauan", href: "/hub/ad-review", icon: "image" }],
  ["pendingTopups", { title: "Top-up menunggu verifikasi", href: "/hub/topups", icon: "banknote" }],
  ["pendingSponsors", { title: "Sponsor menunggu persetujuan", href: "/hub/sponsors", icon: "heart" }],
];

/** Antrean tinjauan super admin; hitungan null atau 0 dibuang. */
export function platformQueue(counts: QueueCounts): QueueItem[] {
  return QUEUE.flatMap(([key, text]) => { const count = counts[key]; return hasCount(count) ? [{ key, count, ...text }] : []; });
}

/** Tunggakan terbesar lebih dulu (nominal > 0); urutan seri tetap (stabil); masukan tidak diubah. */
export function topArrears<T extends { readonly overdue: { readonly amount: number } }>(rows: readonly T[], limit: number): T[] {
  return rows.filter((row) => row.overdue.amount > 0).sort((a, b) => b.overdue.amount - a.overdue.amount).slice(0, Math.max(0, limit));
}

/** Kata pertama nama lengkap untuk sapaan ("Adinda Putri" -> "Adinda"). */
export function firstName(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] ?? "";
}
