import type { TodayView } from "./attendance";

/** Aturan murni beranda siswa (spesifikasi 06-ui-ux §7.6): satu tombol utama "hari ini" dan kemajuan Masuk -> Pulang. */
export type HomeCtaKind = "check-in" | "check-out" | "late-reason";
export interface HomeCta { readonly kind: HomeCtaKind; readonly label: "Absen masuk" | "Absen pulang" | "Isi alasan"; readonly href: string }
export interface DayProgress { readonly checkedIn: boolean; readonly checkedOut: boolean }
/** Respons hari ini + alasan terlambat (opsional; belum selalu ada di respons lama). */
export type HomeCtaInput = TodayView & { readonly record: (NonNullable<TodayView["record"]> & { readonly lateReason?: unknown; readonly lateReasonEditable?: boolean }) | null };

const isBlank = (value: unknown): boolean => value === null || value === undefined || (typeof value === "string" && value.trim() === "");

/** Aksi berikutnya: pulang > isi alasan terlambat > absen masuk > tidak ada. */
export function homeCta(today: HomeCtaInput): HomeCta | null {
  const { record } = today;
  if (record && !record.checkOutTimeLocal && today.canCheckOut === true) return { kind: "check-out", label: "Absen pulang", href: "/hub/my-attendance?pulang=1" };
  if (record?.status === "TERLAMBAT" && isBlank(record.lateReason) && record.lateReasonEditable === true) return { kind: "late-reason", label: "Isi alasan", href: "/hub/my-attendance?alasan=1" };
  if (today.canCheckIn) return { kind: "check-in", label: "Absen masuk", href: "/hub/my-attendance?absen=1" };
  return null;
}

/** Titik Masuk dan Pulang pada kartu "Hari ini". */
export function dayProgress(today: HomeCtaInput): DayProgress {
  const { record } = today;
  return { checkedIn: record?.status === "HADIR" || record?.status === "TERLAMBAT", checkedOut: Boolean(record?.checkOutTimeLocal) };
}

/** Kalimat "Langkah berikutnya" (Peak-End): kapan bisa absen pulang, atau salam pulang. */
export function nextStepText(mode: "in" | "out", checkOutOpensAt: string | null): string {
  if (mode === "out") return "Sampai jumpa besok.";
  return checkOutOpensAt ? `Absen pulang dibuka pukul ${checkOutOpensAt}.` : "Absen pulang dibuka setelah jam belajar.";
}

/** Judul & lencana layar "absen tercatat". */
export function successCopy(mode: "in" | "out", late: boolean, lateMinutes: number): { readonly title: string; readonly badge: string } {
  if (mode === "out") return { title: "Kamu sudah absen pulang", badge: "Pulang tercatat" };
  return late ? { title: `Tercatat terlambat ${lateMinutes} menit`, badge: "Terlambat" } : { title: "Kamu hadir tepat waktu", badge: "Tepat waktu" };
}
