"use client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import type { CheckInResultDto, CheckOutResultDto } from "@/lib/attendance/student-schemas";
import type { LateReasonDraft } from "@/lib/attendance/late-reason-rules";
import { DoneLateReason } from "./late-reason-form";

/** Hasil absen + penanda mode, agar layar "tercatat" tahu bentuknya. */
export type FlowResult = { readonly mode: "in"; readonly result: CheckInResultDto } | { readonly mode: "out"; readonly result: CheckOutResultDto };

/** Kalimat "Langkah berikutnya" (Peak-End): kapan bisa absen pulang, atau salam pulang. */
export function nextStepText(done: FlowResult, checkOutOpensAt: string | null): string {
  if (done.mode === "out") return "Sampai jumpa besok.";
  return checkOutOpensAt ? `Absen pulang dibuka pukul ${checkOutOpensAt}.` : "Absen pulang dibuka setelah jam belajar.";
}

interface SuccessProps { readonly done: FlowResult; readonly draft: LateReasonDraft; readonly checkOutOpensAt: string | null; readonly onFinish: () => void }

/** Layar sukses absen: jam tercatat besar, status, langkah berikutnya, lalu "Selesai". */
export function CheckInSuccess({ done, draft, checkOutOpensAt, onFinish }: SuccessProps) {
  const checkIn = done.mode === "in" ? done.result.attendance : null;
  const late = checkIn?.status === "TERLAMBAT";
  const time = done.mode === "out" ? done.result.attendance.checkOutTimeLocal : done.result.attendance.checkInTimeLocal;
  const title = done.mode === "out" ? "Kamu sudah absen pulang" : late ? `Tercatat terlambat ${checkIn?.lateMinutes ?? 0} menit` : "Kamu hadir tepat waktu";
  const badge = done.mode === "out" ? "Pulang tercatat" : late ? "Terlambat" : "Tepat waktu";
  return <section className="checkin-step-body done-step">
    <span className={`done-icon ${late ? "late" : ""}`}><Icon name={done.mode === "out" ? "logout" : "check"} size={44} /></span>
    <h2>{title}</h2>
    <p className="done-time">Pukul {time}</p>
    <Badge tone={late ? "warning" : "success"}>{badge}</Badge>
    <p>{done.result.message}</p>
    <p className="done-next"><strong>Langkah berikutnya:</strong>{nextStepText(done, checkOutOpensAt)}</p>
    {late && checkIn && <DoneLateReason attendance={checkIn} draft={draft} />}
    <Button variant="primary" size="lg" block onClick={onFinish}>Selesai</Button>
  </section>;
}
