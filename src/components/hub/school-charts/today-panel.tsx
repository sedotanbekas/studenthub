"use client";
import { LinkButton } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ErrorState } from "@/components/ui/state";
import type { DashboardSummaryDto } from "@/lib/dashboard/schemas";
import { number } from "@/lib/frontend/format";
import { pctText, todayCaption, todaySegments } from "@/lib/frontend/school-chart-rules";
import { DonutChart } from "../charts/donut-chart";
import { PanelEmpty, PanelSkeleton } from "./panel-state";

/**
 * Kartu "Kehadiran hari ini": donat enam status (hover/tap segmen atau legenda -> disorot, angka tengah berganti)
 * + "Lihat peta kehadiran". Angka tengah = hadir tepat waktu + terlambat (segmen "Hadir" hanya yang tepat waktu),
 * jadi labelnya menyebut keduanya. Data dari ringkasan dasbor (props); galat ringkasan tampil di kartu ini saja.
 */
export function TodayPanel({ summary, error, onRetry }: { readonly summary: DashboardSummaryDto | null; readonly error?: string | null; readonly onRetry?: () => void }) {
  const today = summary?.attendanceToday;
  const body = error ? <ErrorState message={error} onRetry={onRetry} />
    : !today ? <PanelSkeleton block lines={2} />
      : today.isSchoolDay ? <DonutChart
        segments={todaySegments(today)}
        centerValue={pctText(today.presentPct)}
        centerLabel="hadir + terlambat"
        ariaLabel={`Kehadiran hari ini: ${pctText(today.presentPct)} hadir (tepat waktu + terlambat) dari ${number(today.eligible)} siswa aktif`}
      />
        : <PanelEmpty icon="calendar" text="Hari ini bukan hari sekolah, jadi tidak ada absensi. Tren hari sebelumnya tetap bisa dilihat di grafik tren." />;
  return <Card title="Kehadiran hari ini" description={today ? todayCaption(today) : "Memuat data hari ini…"} className="sc-panel sc-today">
    {body}
    <LinkButton href="/hub/attendance" icon="map" className="sc-link">Lihat peta kehadiran</LinkButton>
  </Card>;
}
