"use client";
import "@/styles/pages/school-charts.css";
import { monthOf, schoolToday } from "@/lib/frontend/school-chart-rules";
import { useHub } from "./context";
import { ClassPanel } from "./school-charts/class-panel";
import { MonthTile } from "./school-charts/month-tile";
import { TrendPanel } from "./school-charts/trend-panel";

/**
 * Grafik beranda admin sekolah: kartu bulan ini + tren, lalu kehadiran per kelas selebar penuh. Donat "hari ini"
 * ada di kartu `TodayPanel` tersendiri (admin-home). Tiap panel memuat datanya sendiri sehingga satu panel yang
 * gagal tidak menyembunyikan panel lain. "Hari ini" mengikuti zona waktu sekolah.
 */
export function SchoolCharts() {
  const { me } = useHub();
  const today = schoolToday(me.school?.timezone);
  const month = monthOf(today);
  return <div className="school-charts">
    <div className="sc-col-main">
      <MonthTile month={month} />
      <TrendPanel today={today} />
    </div>
    <ClassPanel month={month} />
  </div>;
}
