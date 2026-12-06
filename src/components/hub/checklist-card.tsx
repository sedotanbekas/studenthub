"use client";
import { useId } from "react";
import "@/styles/patterns/checklist.css";
import { LinkButton } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { setupProgress } from "@/lib/frontend/home-rules";
import type { ChecklistStep } from "@/lib/frontend/onboarding-rules";
import { HubLink } from "./hub-link";

/**
 * Kartu persiapan di Beranda (sekolah baru, sponsor baru): "n dari N selesai" + bilah progres; HANYA langkah
 * berikutnya bertombol primer, langkah lain tautan teks. Disembunyikan pemanggil bila sudah selesai.
 */
const STATUS_TEXT: Readonly<Record<ChecklistStep["status"], string>> = { done: "selesai", waiting: "menunggu", todo: "belum", optional: "opsional" };

function StepAction({ step, isNext }: { readonly step: ChecklistStep; readonly isNext: boolean }) {
  if (!step.href || step.status === "done") return null;
  if (isNext) return <LinkButton href={step.href} variant="primary" size="sm" iconEnd="arrow" className="checklist-action">{step.cta}</LinkButton>;
  return <HubLink href={step.href} className="text-link checklist-action">{step.cta}</HubLink>;
}

export function ChecklistCard({ eyebrow, title, intro, steps }: { readonly eyebrow: string; readonly title: string; readonly intro: string; readonly steps: readonly ChecklistStep[] }) {
  const headingId = useId();
  const { done, total, next } = setupProgress(steps);
  return <section className="panel checklist-card" aria-labelledby={headingId}>
    <header className="checklist-head">
      <div><span className="eyebrow">{eyebrow}</span><h2 id={headingId}>{title}</h2><p>{intro}</p></div>
      <div className="checklist-progress">
        <strong>{done} dari {total} selesai</strong>
        <div className="progress-bar" role="progressbar" aria-label="Kemajuan persiapan" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}><span style={{ width: `${(done / Math.max(total, 1)) * 100}%` }} /></div>
      </div>
    </header>
    <ol className="checklist-steps">{steps.map((step, i) => <li key={step.key} className={`checklist-step ${step.status}${step === next ? " is-next" : ""}`}>
      <span className="checklist-mark" aria-hidden="true">{step.status === "done" ? <Icon name="check" size={16} /> : i + 1}</span>
      <div className="checklist-text">
        <strong>{step.title}{step.status === "optional" && <em className="step-optional">Opsional</em>}<span className="sr-only"> ({STATUS_TEXT[step.status]})</span></strong>
        <small>{step.summary}</small>
        {step === next && <p className="checklist-why">{step.why}</p>}
      </div>
      <StepAction step={step} isNext={step === next} />
    </li>)}</ol>
  </section>;
}
