"use client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import type { CheckInResultDto, CheckOutResultDto } from "@/lib/attendance/student-schemas";
import type { LateReasonDraft } from "@/lib/attendance/late-reason-rules";
import { nextStepText, successCopy } from "@/lib/frontend/student-home-rules";
import { DoneLateReason } from "./late-reason-form";

/** Hasil absen + penanda mode, agar layar "tercatat" tahu bentuknya. */
export type FlowResult = { readonly mode: "in"; readonly result: CheckInResultDto } | { readonly mode: "out"; readonly result: CheckOutResultDto };

interface SuccessProps { readonly done: FlowResult; readonly draft: LateReasonDraft; readonly checkOutOpensAt: string | null; readonly onFinish: () => void }

/** Layar sukses absen: jam tercatat besar, status, langkah berikutnya, lalu "Selesai". */
export function CheckInSuccess({ done, draft, checkOutOpensAt, onFinish }: SuccessProps) {
  const checkIn = done.mode === "in" ? done.result.attendance : null;
  const late = checkIn?.status === "TERLAMBAT";
  const time = done.mode === "out" ? done.result.attendance.checkOutTimeLocal : done.result.attendance.checkInTimeLocal;
  const { title, badge } = successCopy(done.mode, late, checkIn?.lateMinutes ?? 0);
  return <section className="checkin-step-body done-step">
    <span className={`done-icon ${late ? "late" : ""}`}><Icon name={done.mode === "out" ? "logout" : "check"} size={44} /></span>
    <h2>{title}</h2>
    <p className="done-time">Pukul {time}</p>
    <Badge tone={late ? "warning" : "success"}>{badge}</Badge>
    <p>{done.result.message}</p>
    <p className="done-next"><strong>Langkah berikutnya:</strong>{nextStepText(done.mode, checkOutOpensAt)}</p>
    {late && checkIn && <DoneLateReason attendance={checkIn} draft={draft} />}
    <Button variant="primary" size="lg" block onClick={onFinish}>Selesai</Button>
  </section>;
}
