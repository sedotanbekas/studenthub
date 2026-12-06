"use client";
import "@/styles/tokens/domain-monitor.css";
import "@/styles/pages/monitor.css";
import "@/styles/legacy/review.css";
import { useCallback, useState } from "react";
import type { Module } from "@/lib/frontend/types";
import { useHub } from "../context";
import { PageHeader } from "@/components/ui/page-header";
import { Tabs, type TabOption } from "@/components/ui/tabs";
import { Workspace } from "../workspace";
import type { MonitorFilterValue } from "./monitor-filters";
import { attendanceTargetOf, todayLocal } from "./monitor-rules";
import { MonitorView } from "./monitor-view";
import { MonthlyRecapView, type RecapFilterValue } from "./monthly-recap-view";
import { RecordHost } from "./record-host";
import { useUrlDateIntent } from "../use-url-intent";

/**
 * Kehadiran admin sekolah: tab "Peta & daftar" (peta check-in berkelompok + daftar siswa), "Rekap bulanan"
 * (matriks satu kelas satu bulan + unduh Excel, A3), dan "Data lengkap" (Workspace generik: harian, izin/sakit,
 * anomali, rekap, koreksi). `?tanggal=` (tombol rekap harian, N4) membuka peta pada tanggal itu.
 */

type Tab = "map" | "recap" | "data";
const TAB_OPTIONS: readonly TabOption<Tab>[] = [{ value: "map", label: "Peta & daftar" }, { value: "recap", label: "Rekap bulanan" }, { value: "data", label: "Data lengkap" }];

export function AttendanceMonitorPage({ module }: { module: Module }) {
  const { me, schoolId } = useHub();
  const [tab, setTab] = useState<Tab>("map");
  const [filter, setFilter] = useState<MonitorFilterValue>(() => ({ date: todayLocal(new Date(), me.school?.timezone), classId: "", query: "", statuses: [] }));
  const [recap, setRecap] = useState<RecapFilterValue>(() => ({ classId: "", month: todayLocal(new Date(), me.school?.timezone).slice(0, 7) }));
  // ?tanggal=YYYY-MM-DD dari rekap harian (N4): peta pada tanggal itu; tanggal depan diabaikan.
  const timezone = me.school?.timezone;
  const openDate = useCallback((date: string) => {
    if (date > todayLocal(new Date(), timezone)) return;
    setFilter(f => ({ ...f, date }));
    setTab("map");
  }, [timezone]);
  useUrlDateIntent("tanggal", openDate);
  return <div className="workspace-page monitor-page">
    <PageHeader title={module.title} description={module.description} />
    <Tabs label="Tampilan kehadiran" options={TAB_OPTIONS} value={tab} onChange={setTab} idPrefix="monitor-tab" panelId={`monitor-panel-${tab}`} />
    <div role="tabpanel" id={`monitor-panel-${tab}`} aria-labelledby={`monitor-tab-${tab}`} className="monitor-tabpanel">
      {tab === "map" ? <MonitorView filter={filter} onFilter={setFilter} />
        // Ganti sekolah (super admin) -> pasang ulang agar kelas sekolah lama tidak pernah dikirim ke sekolah baru.
        : tab === "recap" ? <MonthlyRecapView key={schoolId} value={recap} onChange={setRecap} />
        : <Workspace module={module} embedded recordDialog={({ row, viewPath, onClose, onChanged }) => {
        // Baris harian/anomali -> dialog kehadiran (detail + tinjau anomali + Koreksi dari detail); lainnya generik.
        const target = attendanceTargetOf(row, viewPath);
        return target && <RecordHost target={target} date={target.date ?? todayLocal(new Date(), me.school?.timezone)} onClose={onClose} onChanged={onChanged} />;
      }} />}
    </div>
  </div>;
}
