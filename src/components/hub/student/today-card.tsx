"use client";
import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/icon";
import type { IconName } from "@/components/ui/icon-paths";
import { LinkButton } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/state";
import type { TodayDto } from "@/lib/attendance/student-schemas";
import { schoolClock, type Headline } from "@/lib/frontend/attendance";
import { dayProgress, homeCta, type HomeCtaKind } from "@/lib/frontend/student-home-rules";

/** Ikon tombol utama per jenis aksi (konsep ikon: spesifikasi 06-ui-ux §4.17). */
const CTA_ICON: Readonly<Record<HomeCtaKind, IconName>> = { "check-in": "location", "check-out": "logout", "late-reason": "clipboard" };

function Clock({ zone }: { readonly zone: string }) {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => { const tick = () => setNow(new Date()); tick(); const timer = setInterval(tick, 1000); return () => clearInterval(timer); }, []);
  if (!now) return <div className="clock" aria-hidden="true"><strong>--:--</strong></div>;
  const c = schoolClock(now, zone);
  return <div className="clock"><div><strong><time dateTime={`${c.hours}:${c.minutes}`}>{c.hours}:{c.minutes}</time></strong><span className="clock-seconds" aria-hidden="true">:{c.seconds}</span><small>{c.zoneLabel}</small></div><span className="date-chip">{c.date}</span></div>;
}

interface StepProps { readonly label: string; readonly done: boolean; readonly time: string | null | undefined }

function ProgressStep({ label, done, time }: StepProps) {
  return <li className={done ? "is-done" : undefined}>
    {done ? <Icon name="check-circle" size={20} /> : <span className="day-dot" aria-hidden="true" />}
    <span><strong>{label}</strong><small>{done ? time ?? "Selesai" : "Belum"}</small></span>
  </li>;
}

interface TodayCardProps {
  readonly zone: string;
  readonly headline: Headline | null;
  readonly today: TodayDto | null;
  readonly error?: string | null;
  readonly onRetry?: () => void;
}

/** Kartu "Hari ini": jam sekolah, status, titik Masuk -> Pulang, dan SATU tombol utama dari `homeCta`. */
export function TodayCard({ zone, headline, today, error = null, onRetry }: TodayCardProps) {
  const progress = today ? dayProgress(today) : null;
  const cta = today ? homeCta(today) : null;
  const tone = headline?.tone ?? "neutral";
  return <section className={`home-today tone-${tone}`} aria-labelledby="home-today-title">
    <h2 id="home-today-title" className="kicker">Hari ini</h2>
    <Clock zone={zone} />
    {error ? <ErrorState size="inline" message={error} onRetry={onRetry} /> : <p className="today-status" role="status"><Icon name={tone === "success" || tone === "warning" ? "check-circle" : "clock"} size={20} /><span><strong>{headline?.title ?? "Memuat status absen…"}</strong>{headline && <small>{headline.note}</small>}</span></p>}
    {progress && <ol className="day-progress" aria-label="Kemajuan hari ini">
      <ProgressStep label="Masuk" done={progress.checkedIn} time={today?.record?.checkInTimeLocal} />
      <ProgressStep label="Pulang" done={progress.checkedOut} time={today?.record?.checkOutTimeLocal} />
    </ol>}
    {cta && <LinkButton href={cta.href} variant="primary" size="lg" block icon={CTA_ICON[cta.kind]}>{cta.label}</LinkButton>}
  </section>;
}
