"use client";
import "@/styles/legacy/review.css";
import "@/styles/pages/attendance.css";
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import type { LateReasonDto } from "@/lib/attendance/late-reason-rules";
import type { LateReasonResultDto } from "@/lib/attendance/late-reason-schemas";
import type { HistoryDto, TodayDto } from "@/lib/attendance/student-schemas";
import { isMobileBrowserAgent } from "@/lib/auth/device";
import { api, ApiError } from "@/lib/frontend/api";
import { todayHeadline } from "@/lib/frontend/attendance";
import { demoHistory, demoTodayFor, withDemoCheckOut } from "@/lib/frontend/demo";
import { demoPersonaForUser } from "@/lib/frontend/demo-personas";
import { display, label } from "@/lib/frontend/format";
import { useHub } from "../context";
import { Status } from "../data-view";
import { Icon } from "../icon";
import { afterPageSlide } from "../page-slide";
import { CheckInFlow, type FlowMode } from "./check-in-flow";
import { LateReasonPanel } from "./late-reason-form";

/**
 * Halaman "Kehadiran" siswa: status hari ini + tombol absen masuk / absen pulang (alur layar penuh yang sama) + riwayat
 * bulanan. `?absen=1` membuka absen masuk, `?pulang=1` membuka absen pulang, `?alasan=1` membuka formulir alasan terlambat
 * (pintasan tombol "Hari ini" di beranda siswa).
 */
type TodayState = { kind: "loading" } | { kind: "ready"; today: TodayDto } | { kind: "error"; code: string; message: string };

function useToday(version: number): TodayState {
  const { demo, me } = useHub();
  const [state, setState] = useState<TodayState>({ kind: "loading" });
  useEffect(() => {
    let active = true;
    const load = demo ? Promise.resolve(demoTodayFor(demoPersonaForUser(me.user.id)?.key ?? "STUDENT")) : api("/student/attendance/today").then(r => r.data as TodayDto);
    load.then(today => { if (active) setState({ kind: "ready", today }); })
      .catch(e => { if (active) setState({ kind: "error", code: e instanceof ApiError ? e.code : "", message: e instanceof Error ? e.message : "Status absensi belum dapat dimuat." }); });
    return () => { active = false; };
  }, [demo, me.user.id, version]);
  return state;
}

/** Buka alur dari pintasan URL (?absen=1 / ?pulang=1 / ?alasan=1) setelah halaman selesai bergeser masuk. */
function useShortcut(param: string, allowed: boolean, open: () => void): void {
  useEffect(() => {
    if (!allowed || new URLSearchParams(window.location.search).get(param) !== "1") return;
    window.history.replaceState(null, "", window.location.pathname);
    // Alur absen dibuka setelah halaman selesai bergeser masuk, agar dialog tidak ikut tercampur transisi.
    return afterPageSlide(open);
  }, [param, allowed, open]);
}

export function AttendancePage() {
  const { demo, me } = useHub();
  const [version, setVersion] = useState(0);
  const [mode, setMode] = useState<FlowMode | null>(null);
  // Mode demo: absen pulang disimulasikan di state lokal (muat ulang = hilang).
  const [demoCheckOut, setDemoCheckOut] = useState<string | null>(null);
  // Konfirmasi akun (A2) diingat per kunjungan halaman & per akun: muat ulang / ganti persona = tanya lagi.
  const [confirmedFor, setConfirmedFor] = useState<string | null>(null);
  // Mode demo tidak menyimpan: alasan yang baru diisi ditampilkan dari state lokal (muat ulang = hilang).
  const [demoReason, setDemoReason] = useState<LateReasonDto | null>(null);
  const loaded = useToday(version);
  const state: TodayState = loaded.kind === "ready" && demo ? { kind: "ready", today: withDemoCheckOut(loaded.today, demoCheckOut) } : loaded;
  const onReasonSaved = (result: LateReasonResultDto) => { if (demo) setDemoReason(result.lateReason); else setVersion(v => v + 1); };
  // Pintasan ?alasan=1: panel alasan dipasang ulang (key) dengan formulir langsung terbuka.
  const [reasonShortcut, setReasonShortcut] = useState(0);
  const openReason = useCallback(() => setReasonShortcut(n => n + 1), []);
  const openIn = useCallback(() => setMode("in"), []);
  const openOut = useCallback(() => setMode("out"), []);
  useShortcut("absen", state.kind === "ready" && state.today.canCheckIn, openIn);
  useShortcut("pulang", state.kind === "ready" && state.today.canCheckOut, openOut);
  useShortcut("alasan", state.kind === "ready" && state.today.record?.lateReasonEditable === true, openReason);
  const onFlowDone = (done: { checkOutTimeLocal: string | null }) => { if (demo && done.checkOutTimeLocal) setDemoCheckOut(done.checkOutTimeLocal); else setVersion(v => v + 1); };
  return <div className="workspace-page attendance-page">
    <PageHeader title="Kehadiran" description="Absen masuk dan absen pulang dengan lokasi dan foto wajah dari HP." />
    {state.kind === "loading" ? <div className="panel"><div className="skeleton" /><div className="skeleton" /></div>
      : state.kind === "error" ? state.code === "CHECKIN_MOBILE_ONLY" ? <MobileOnly /> : <div className="error-message" role="alert">{state.message}<button className="text-button" onClick={() => setVersion(v => v + 1)}>Coba lagi</button></div>
      : <TodayCard today={state.today} reasonShortcut={reasonShortcut} demoReason={demoReason} onStart={openIn} onCheckOut={openOut} onReasonSaved={onReasonSaved} />}
    <HistoryPanel version={version} />
    {mode && state.kind === "ready" && <CheckInFlow today={state.today} mode={mode} identityConfirmed={confirmedFor === me.user.id} onIdentityConfirmed={() => setConfirmedFor(me.user.id)} onClose={() => setMode(null)} onDone={onFlowDone} />}
  </div>;
}

interface TodayCardProps { today: TodayDto; reasonShortcut: number; demoReason: LateReasonDto | null; onStart: () => void; onCheckOut: () => void; onReasonSaved: (result: LateReasonResultDto) => void }

function TodayCard({ today, reasonShortcut, demoReason, onStart, onCheckOut, onReasonSaved }: TodayCardProps) {
  const headline = todayHeadline(today);
  const record = today.record;
  const late = record?.status === "TERLAMBAT";
  return <section className={`today-card tone-${headline.tone}`} aria-labelledby="today-title">
    <div><span className="kicker">Hari ini</span><h2 id="today-title">{headline.title}</h2><p>{headline.note}</p>
      {today.pendingLeave && <p className="today-leave">Pengajuan {label(today.pendingLeave.type).toLowerCase()} kamu masih menunggu persetujuan. Absen masuk akan menggantikannya.</p>}</div>
    {today.canCheckIn && <Button variant="primary" size="lg" icon="location" onClick={onStart}>Absen masuk</Button>}
    {today.canCheckOut && <Button variant="primary" size="lg" icon="logout" onClick={onCheckOut}>Absen pulang</Button>}
    {late && record && <LateReasonPanel key={reasonShortcut} initialOpen={reasonShortcut > 0} reason={demoReason ?? record.lateReason} editable={record.lateReasonEditable} onSaved={onReasonSaved} />}
  </section>;
}

function MobileOnly() {
  const { logout } = useHub();
  const phone = typeof navigator !== "undefined" && isMobileBrowserAgent(navigator.userAgent);
  return <section className="today-card tone-neutral"><div><span className="kicker">Absensi dari HP</span><h2>{phone ? "Masuk ulang untuk mengaktifkan absensi" : "Buka studenthub.id dari HP kamu"}</h2>
    <p>{phone ? "Sesi ini dibuat sebelum absensi web aktif. Keluar lalu masuk kembali dengan NISN dari HP ini agar HP terdaftar sebagai perangkat absen." : "Absensi memakai GPS dan kamera depan, jadi hanya bisa dilakukan dari HP (browser HP atau aplikasi studenthub.id)."}</p></div>
    {phone && <button className="button primary large" onClick={() => void logout()}><Icon name="logout" size={19} />Keluar & masuk ulang</button>}
  </section>;
}

/** Keterangan baris riwayat: jam masuk (+ terlambat) dan jam pulang bila ada. */
function historyNote(day: HistoryDto["days"][number]): string {
  if (!day.checkInTimeLocal) return label(day.source);
  const late = day.lateMinutes ? ` · terlambat ${day.lateMinutes} menit` : "";
  const out = day.checkOutTimeLocal ? ` · Pulang ${day.checkOutTimeLocal}` : "";
  return `Masuk ${day.checkInTimeLocal}${late}${out}`;
}

function monthOf(offset: number): string {
  const now = new Date();
  const date = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function HistoryPanel({ version }: { version: number }) {
  const { demo } = useHub();
  const [month, setMonth] = useState(() => monthOf(0));
  const [history, setHistory] = useState<{ data: HistoryDto; prev: string | null; next: string | null } | null>(null);
  const [error, setError] = useState("");
  const load = useCallback(() => demo ? Promise.resolve({ data: demoHistory as unknown as HistoryDto, prev: null, next: null })
    : api(`/student/attendance?month=${month}`).then(r => ({ data: r.data as HistoryDto, prev: (r.meta as { prevMonth?: string | null } | undefined)?.prevMonth ?? null, next: (r.meta as { nextMonth?: string | null } | undefined)?.nextMonth ?? null })), [demo, month]);
  useEffect(() => {
    let active = true;
    load().then(h => { if (active) { setHistory(h); setError(""); } }).catch(e => { if (active) setError(e instanceof Error ? e.message : "Riwayat belum dapat dimuat."); });
    return () => { active = false; };
  }, [load, version]);
  const title = new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric" }).format(new Date(`${month}-01T00:00:00`));
  const s = history?.data.summary;
  return <section className="panel" id="riwayat" aria-labelledby="history-title">
    <div className="panel-heading"><h2 id="history-title">Riwayat {title}</h2><div className="month-nav"><button className="icon-button" aria-label="Bulan sebelumnya" disabled={!history?.prev} onClick={() => history?.prev && setMonth(history.prev)}><Icon name="chevron" size={18} style={{ transform: "rotate(180deg)" }} /></button><button className="icon-button" aria-label="Bulan berikutnya" disabled={!history?.next} onClick={() => history?.next && setMonth(history.next)}><Icon name="chevron" size={18} /></button></div></div>
    {error && <p className="error-message" role="alert">{error}</p>}
    {s && <dl className="summary-strip"><div><dt>Hadir</dt><dd>{s.present}</dd></div><div><dt>Terlambat</dt><dd>{s.late}</dd></div><div><dt>Izin/Sakit</dt><dd>{s.izin + s.sakit}</dd></div><div><dt>Alpa</dt><dd>{s.alpha}</dd></div></dl>}
    {history && (history.data.days.length ? <ul className="history-list">{[...history.data.days].reverse().map(day => <li key={day.date}><span><strong>{display(day.date)}</strong><small>{historyNote(day)}</small></span><Status value={day.status} /></li>)}</ul> : <p className="muted">Belum ada catatan kehadiran di bulan ini.</p>)}
  </section>;
}
