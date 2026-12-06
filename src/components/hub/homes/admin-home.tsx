"use client";
import { LinkButton } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/state";
import { Stat } from "@/components/ui/stat";
import type { DashboardSummaryDto } from "@/lib/dashboard/schemas";
import { demoRows, demoSummary } from "@/lib/frontend/demo";
import { DEMO_PENDING_LEAVE, demoUnreviewedAnomalies } from "@/lib/frontend/demo-homes";
import { number, rupiah } from "@/lib/frontend/format";
import { attentionItems, firstName, type AttentionFacts } from "@/lib/frontend/home-rules";
import { pctText } from "@/lib/frontend/school-chart-rules";
import type { Envelope, Row } from "@/lib/frontend/types";
import { useHub } from "../context";
import { SchoolCharts } from "../dashboard-charts";
import { HubLink } from "../hub-link";
import { SchoolSetupPanel } from "../school-setup";
import { TodayPanel } from "../school-charts/today-panel";
import { countOf, LoadBody, QueueCard, useCan, useHomeLoad, type HomeLoad } from "./home-parts";

const SUMMARY_ERROR = "Ringkasan sekolah tidak dapat dibaca. Coba muat ulang.";
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

function parseSummary(response: Envelope): DashboardSummaryDto {
  const d = response.data;
  if (!isRecord(d) || !isRecord(d.students) || !isRecord(d.attendanceToday) || !isRecord(d.billing) || !isRecord(d.reportCards)) throw new Error(SUMMARY_ERROR);
  return d as unknown as DashboardSummaryDto;
}
const demoSummaryData = (): DashboardSummaryDto => demoSummary as DashboardSummaryDto;
const parseRows = (response: Envelope): Row[] => (Array.isArray(response.data) ? response.data as Row[] : []);
const demoAnnouncements = (): Row[] => demoRows("/school/announcements") as Row[];
const demoLeaveCount = (): number => DEMO_PENDING_LEAVE;

const ACTION_LABEL: Readonly<Record<string, string>> = { pendingLeave: "Tinjau", unreviewedAnomalies: "Tinjau", pendingPayments: "Verifikasi", draftStudents: "Lengkapi", unpublishedReports: "Periksa" };
const ATTENTION_FROM_SUMMARY = ["billing.read", "students.read", "reportCards.read"] as const;

const readyValue = <T,>(load: HomeLoad<T>): T | null => (load.status === "ready" ? load.data : null);

function attentionFacts(can: (action: string) => boolean, leave: number | null, anomalies: number | null, summary: DashboardSummaryDto | null): AttentionFacts {
  const from = <T,>(action: string, pick: (s: DashboardSummaryDto) => T): T | null => (summary && can(action) ? pick(summary) : null);
  return {
    pendingLeave: leave, unreviewedAnomalies: anomalies,
    pendingPayments: from("billing.read", s => s.billing.pendingVerification),
    draftStudents: from("students.read", s => s.students.draft),
    unpublishedReports: from("reportCards.read", s => Math.max(0, s.reportCards.activeStudents - s.reportCards.published)),
  };
}

interface SummaryProps { readonly summary: HomeLoad<DashboardSummaryDto>; readonly retrySummary: () => void }

/** "Perlu ditindaklanjuti": paling atas beranda; baris bernilai 0 disembunyikan, tiap baris bertombol aksi di sebelahnya. */
function AttentionCard({ summary, retrySummary }: SummaryProps) {
  const can = useCan();
  const leave = useHomeLoad(can("leave.review") ? "/school/leave-requests?status=PENDING&limit=1" : null, countOf, demoLeaveCount);
  const anomalies = useHomeLoad(can("attendance.monitor") ? "/school/attendance/anomalies?review=UNREVIEWED&limit=1" : null, countOf, demoUnreviewedAnomalies);
  const items = attentionItems(attentionFacts(can, readyValue(leave.state), readyValue(anomalies.state), readyValue(summary)));
  const retry = () => {
    if (leave.state.status === "error") leave.retry();
    if (anomalies.state.status === "error") anomalies.retry();
    if (summary.status === "error") retrySummary();
  };
  return <QueueCard title="Perlu ditindaklanjuti" items={items} loads={[leave.state, anomalies.state, summary]} retry={retry}
    actionFor={item => ACTION_LABEL[item.key] ?? "Buka"} emptyTitle="Semua beres hari ini." className="home-attention" />;
}

/** Empat angka ringkas; galat ringkasan hanya mengganti baris ini. */
function SchoolStats({ summary, retrySummary }: SummaryProps) {
  return <LoadBody state={summary} retry={retrySummary} lines={2}>{s => <div className="stat-grid">
    <Stat label="Siswa aktif" value={number(s.students.active)} icon="users" note={`${number(s.students.draft)} siswa masih draf`} />
    <Stat label="Kehadiran hari ini" value={pctText(s.attendanceToday.presentPct)} icon="check" note={`${number(s.attendanceToday.present + s.attendanceToday.late)} siswa sudah hadir`} />
    <Stat label="SPP terkumpul" value={rupiah(s.billing.period?.collectedAmount ?? 0)} icon="wallet" note="Periode bulan berjalan" />
    <Stat label="Rapor diterbitkan" value={number(s.reportCards.published)} icon="report" note={s.reportCards.term?.label ?? "Semester aktif"} />
  </div>}</LoadBody>;
}

function AnnouncementsCard() {
  const can = useCan();
  const { state, retry } = useHomeLoad("/school/announcements?limit=3", parseRows, demoAnnouncements);
  const actions = <>
    {can("announcements.manage") && <LinkButton href="/hub/announcements" icon="plus" size="sm">Pengumuman baru</LinkButton>}
    <LinkButton href="/hub/announcements" variant="ghost" size="sm" iconEnd="arrow">Lihat semua</LinkButton>
  </>;
  return <Card title="Pengumuman terbaru" actions={<div className="home-card-actions">{actions}</div>}>
    <LoadBody state={state} retry={retry}>{rows => rows.length === 0
      ? <EmptyState size="panel" icon="megaphone" title="Belum ada pengumuman." />
      : <ul className="home-news">{rows.slice(0, 3).map(a => <li key={String(a.id)}><HubLink href="/hub/announcements"><strong>{String(a.title)}</strong><small>{a.status === "DRAFT" ? "Draf" : "Terbit"}</small></HubLink></li>)}</ul>}</LoadBody>
  </Card>;
}

const longDate = () => new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date());

/** Beranda admin sekolah (06-ui-ux §7.2): persiapan -> tugas -> kehadiran hari ini -> angka -> grafik -> pengumuman. */
export function AdminHome() {
  const { me, demo } = useHub();
  const can = useCan();
  const { state: summary, retry: retrySummary } = useHomeLoad(can("dashboard.read") ? "/school/dashboard/summary" : null, parseSummary, demoSummaryData);
  const showAttention = can("leave.review") || can("attendance.monitor") || (can("dashboard.read") && ATTENTION_FROM_SUMMARY.some(can));
  const data = readyValue(summary);
  const error = summary.status === "error" ? summary.message : null;
  return <div className="dashboard">
    <PageHeader title={`Selamat datang, ${firstName(me.user.name)}`} description={longDate()} />
    {!demo && can("schools.profile.read") && <SchoolSetupPanel />}
    <div className="home-top">
      {showAttention && <AttentionCard summary={summary} retrySummary={retrySummary} />}
      {can("dashboard.read") && <TodayPanel summary={data} error={error} onRetry={retrySummary} />}
    </div>
    {can("dashboard.read") && !error && <SchoolStats summary={summary} retrySummary={retrySummary} />}
    {can("attendance.monitor") && <SchoolCharts />}
    {can("announcements.read") && <AnnouncementsCard />}
  </div>;
}

