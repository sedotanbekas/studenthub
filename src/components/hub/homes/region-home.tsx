"use client";
import { useEffect, useState } from "react";
import { LinkButton } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/state";
import { Stat } from "@/components/ui/stat";
import { number, rupiah } from "@/lib/frontend/format";
import { firstName, topArrears } from "@/lib/frontend/home-rules";
import { pctText } from "@/lib/frontend/school-chart-rules";
import type { Envelope } from "@/lib/frontend/types";
import type { SppAnalytics } from "@/lib/frontend/spp-analytics-rules";
import { useHub } from "../context";
import { schoolOptionsOf, type SchoolOption } from "../shell/school-ref";
import { CountStat, LoadBody, useCan, useHomeLoad, type HomeLoad } from "./home-parts";
import { parseSppHome, SPP_HOME_PATH } from "./home-spp";

const SEARCH_DEBOUNCE_MS = 250;
const SEARCH_LIMIT = 5;
const ARREARS_LIMIT = 5;
const parseOptions = (response: Envelope): SchoolOption[] => schoolOptionsOf(response.data);

function useDebounced(value: string, delayMs: number): string {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);
  return debounced;
}

/** Tiga angka SPP wilayah; galat satu endpoint ini menggantikan ketiganya dengan satu pesan (kartu angka sekolah tetap). */
function SppStats({ spp, retry }: { readonly spp: HomeLoad<SppAnalytics>; readonly retry: () => void }) {
  if (spp.status === "error") return <div className="stat-card home-span-all"><div><span>SPP wilayah</span></div><ErrorState message={spp.message} onRetry={retry} /></div>;
  const totals = spp.status === "ready" ? spp.data.totals : null;
  const loading = !totals;
  return <>
    <Stat label="Tingkat penagihan" icon="chart" value={totals ? pctText(totals.collectionRate) : "—"} loading={loading} note="3 bulan terakhir" />
    <Stat label="Siswa menunggak" icon="alert" value={totals ? number(totals.overdueStudents) : "—"} loading={loading} />
    <Stat label="Total tunggakan" icon="wallet" value={totals ? rupiah(totals.overdue.amount) : "—"} loading={loading} />
  </>;
}

/** Satu baris tunggakan: sekolah -> pilih sekolah lalu Tagihan; kabupaten/kota -> Analitik SPP. */
function ArrearsRow({ row, childLevel }: { readonly row: SppAnalytics["breakdown"][number]; readonly childLevel: SppAnalytics["scope"]["childLevel"] }) {
  const { setSchool } = useHub();
  const isSchool = childLevel === "school";
  return <li className="home-row">
    <div className="home-row-text"><strong>{row.label}</strong><small>{number(row.overdueStudents)} siswa menunggak</small></div>
    <b className="home-amount">{rupiah(row.overdue.amount)}</b>
    <LinkButton href={isSchool ? "/hub/billing" : "/hub/spp-analytics"} size="sm" aria-label={`Pantau ${row.label}`} className="home-row-action"
      onClick={isSchool ? () => setSchool({ id: row.key, name: row.label }) : undefined}>Pantau</LinkButton>
  </li>;
}

function ArrearsCard({ spp, retry }: { readonly spp: HomeLoad<SppAnalytics>; readonly retry: () => void }) {
  const childLevel = spp.status === "ready" ? spp.data.scope.childLevel : "school";
  const title = childLevel === "school" ? "Sekolah dengan tunggakan terbesar" : "Kabupaten/kota dengan tunggakan terbesar";
  return <Card title={title}>
    <LoadBody state={spp} retry={retry}>{data => {
      const rows = topArrears(data.breakdown, ARREARS_LIMIT);
      return rows.length === 0 ? <EmptyState size="panel" icon="check-circle" title="Tidak ada tunggakan." />
        : <ul className="home-list">{rows.map(row => <ArrearsRow key={row.key} row={row} childLevel={data.scope.childLevel} />)}</ul>;
    }}</LoadBody>
  </Card>;
}

/** "Cari sekolah": hasil dibatasi lima; "Pantau" memilih sekolah lalu membuka daftar siswanya. */
function SchoolSearchCard() {
  const { setSchool } = useHub();
  const [query, setQuery] = useState("");
  const q = useDebounced(query.replace(/\s+/g, " ").trim(), SEARCH_DEBOUNCE_MS);
  const path = `/region/schools?limit=${SEARCH_LIMIT}${q ? `&q=${encodeURIComponent(q)}` : ""}`;
  const { state, retry } = useHomeLoad(path, parseOptions);
  return <Card title="Cari sekolah">
    <Field label="Nama sekolah atau NPSN"><Input type="search" autoComplete="off" placeholder="Mulai mengetik…" value={query} onChange={e => setQuery(e.target.value)} /></Field>
    {state.status === "loading" && <Skeleton label="Memuat daftar sekolah" lines={3} />}
    {state.status === "error" && <ErrorState message={state.message} onRetry={retry} />}
    {state.status === "ready" && (state.data.length === 0 ? <p className="muted">Tidak ada sekolah yang cocok.</p>
      : <ul className="home-list" aria-label="Hasil pencarian sekolah">{state.data.map(option => <li key={option.id} className="home-row">
        <div className="home-row-text"><strong>{option.name}</strong>{option.detail && <small>{option.detail}</small>}</div>
        <LinkButton href="/hub/students" size="sm" aria-label={`Pantau ${option.name}`} className="home-row-action" onClick={() => setSchool({ id: option.id, name: option.name })}>Pantau</LinkButton>
      </li>)}</ul>)}
  </Card>;
}

const longDate = () => new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date());

/** Beranda Admin Pemda (06-ui-ux §7.4): angka wilayah -> tunggakan terbesar -> cari sekolah. */
export function RegionHome() {
  const { me } = useHub();
  const can = useCan();
  const { state: spp, retry: retrySpp } = useHomeLoad(can("billing.read") ? SPP_HOME_PATH : null, parseSppHome);
  const region = me.region?.cityName ?? me.region?.provinceName ?? null;
  return <div className="dashboard">
    <PageHeader title={`Selamat datang, ${firstName(me.user.name)}`} description={region ? `${region} · ${longDate()}` : longDate()} />
    <div className="stat-grid">
      {can("region.monitor") && <CountStat label="Sekolah di wilayah" icon="school" path="/region/schools?limit=1" />}
      {can("billing.read") && <SppStats spp={spp} retry={retrySpp} />}
    </div>
    {can("billing.read") && <ArrearsCard spp={spp} retry={retrySpp} />}
    {can("region.monitor") && <SchoolSearchCard />}
  </div>;
}
