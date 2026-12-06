"use client";
import { useState, type ReactNode } from "react";
import { lateReasonAdminView } from "@/lib/attendance/late-reason-rules";
import type { RecordDetailDto } from "@/lib/attendance/monitor-schemas";
import { display, initials } from "@/lib/frontend/format";
import { useHub } from "../context";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogFooter } from "@/components/ui/dialog";
import { ErrorState, Skeleton } from "@/components/ui/state";
import { Icon } from "../icon";
import { AnomalyReviewPanel } from "./anomaly-review-panel";
import { AttPill } from "./att-pill";
import { formatAccuracy, formatDistance } from "./monitor-rules";
import { useRecordDetail } from "./use-monitor-data";

/** Dialog detail satu catatan kehadiran (selfie, lokasi, anomali, percobaan ditolak). */

const SOURCE_LABEL: Record<RecordDetailDto["source"], string> = { CHECKIN: "Absen mandiri (lokasi & selfie)", LEAVE: "Pengajuan izin/sakit", AUTO_ALPHA: "Alpa otomatis", ADMIN: "Dicatat admin" };
const SEVERITY_LABEL: Record<RecordDetailDto["flags"][number]["severity"], string> = { LOW: "Info", MEDIUM: "Sedang", HIGH: "Tinggi" };

export interface DetailTarget { readonly id: string; readonly name: string }

interface DetailDialogProps {
  readonly target: DetailTarget;
  /** Hanya untuk data demo (detail asli dimuat menurut id). */
  readonly date: string;
  readonly onClose: () => void;
  /** Setelah tinjau anomali tersimpan (peta/daftar dimuat ulang). */
  readonly onReviewed?: () => void;
  /** Buka Koreksi absensi untuk siswa & tanggal catatan ini (diambil dari detail yang dimuat). */
  readonly onCorrect?: (detail: RecordDetailDto) => void;
}

export function RecordDetailDialog({ target, date, onClose, onReviewed, onCorrect }: DetailDialogProps) {
  const [retry, setRetry] = useState(0);
  const { data, error } = useRecordDetail(target.id, date, retry);
  return <Dialog variant="sheet" className="detail-dialog monitor-detail" eyebrow="Detail kehadiran" title={target.name} closeLabel="Tutup detail" onClose={onClose}>
    <DialogBody>
      {data && <p className="monitor-detail-sub">{[data.className ?? "Tanpa kelas", `NIS ${data.student.nis}`, display(data.date)].join(" · ")}</p>}
      {error ? <ErrorState message={error} onRetry={() => setRetry(v => v + 1)} />
        : data ? <DetailBody data={data} review={<AnomalyReviewPanel data={data} onReviewed={() => { setRetry(v => v + 1); onReviewed?.(); }} onCorrect={() => onCorrect?.(data)} />} />
        : <Skeleton label="Memuat detail" lines={4} />}
    </DialogBody>
    <DialogFooter><Button variant="primary" onClick={onClose}>Selesai</Button></DialogFooter>
  </Dialog>;
}

function DetailBody({ data, review }: { data: RecordDetailDto; review: ReactNode }) {
  const mocked = data.isMocked === null ? "—" : data.isMocked ? "Terdeteksi" : "Tidak terdeteksi";
  const coordinate = data.latitude !== null && data.longitude !== null ? `${data.latitude.toFixed(5)}, ${data.longitude.toFixed(5)}` : "—";
  const reason = lateReasonAdminView(data);
  return <div className="monitor-detail-grid">
    <Selfie data={data} />
    <div className="monitor-detail-main">
      <div className="monitor-detail-status"><AttPill status={data.status} />{data.lateMinutes ? <span className="muted">Terlambat {data.lateMinutes} menit</span> : null}</div>
      {reason && <p className="monitor-note monitor-late-reason"><strong>{reason.title}:</strong> {reason.text}</p>}
      <dl className="monitor-facts">
        <Fact label="Jam masuk" value={data.checkInTimeLocal ?? "—"} />
        <Fact label="Jam pulang" value={data.checkOut?.timeLocal ?? "Belum absen pulang"} />
        <Fact label="Sumber" value={SOURCE_LABEL[data.source]} />
        <Fact label="Jarak ke sekolah" value={formatDistance(data.distanceM)} />
        <Fact label="Akurasi GPS" value={formatAccuracy(data.accuracyM)} />
        <Fact label="Lokasi palsu" value={mocked} />
        <Fact label="Koordinat" value={coordinate} />
        {data.checkOut && <Fact label="Jarak saat pulang" value={formatDistance(data.checkOut.distanceM)} />}
      </dl>
      {data.flags.length > 0 && <section aria-labelledby="monitor-flags-title"><h3 id="monitor-flags-title" className="monitor-subhead">Catatan pemeriksaan</h3><ul className="monitor-flags">{data.flags.map(f => <li key={f.code} className={`sev-${f.severity.toLowerCase()}`}><span className="sev">{SEVERITY_LABEL[f.severity]}</span>{f.label}</li>)}</ul></section>}
      {review}
      {data.note && <p className="monitor-note"><strong>Catatan:</strong> {data.note}</p>}
      {data.rejectionsSameDay.length > 0 && <section aria-labelledby="monitor-rejects-title"><h3 id="monitor-rejects-title" className="monitor-subhead">Percobaan ditolak hari itu</h3><ul className="monitor-rejects">{data.rejectionsSameDay.map(r => <li key={r.id}><strong>{r.timeLocal}</strong> · {r.reasonLabel} · {formatDistance(r.distanceM)}</li>)}</ul></section>}
    </div>
  </div>;
}

function Fact({ label, value }: { label: string; value: string }) {
  return <div><dt>{label}</dt><dd>{value}</dd></div>;
}

function Selfie({ data }: { data: RecordDetailDto }) {
  const { demo } = useHub();
  if (!data.selfie) return <figure className="monitor-selfie is-empty"><Icon name="camera" size={28} /><figcaption>Tanpa foto selfie</figcaption></figure>;
  if (demo) return <figure className="monitor-selfie is-placeholder"><span className="monitor-selfie-initials" aria-hidden="true">{initials(data.student.name)}</span><figcaption>Foto contoh — selfie asli tampil di sini</figcaption></figure>;
  if (data.selfie.purged) return <figure className="monitor-selfie is-empty"><Icon name="image" size={28} /><figcaption>Foto sudah dihapus sesuai masa simpan</figcaption></figure>;
  return <figure className="monitor-selfie">
    {/* eslint-disable-next-line @next/next/no-img-element -- berkas privat lewat proxy sesi /api/web/files, tidak bisa dioptimasi next/image */}
    <img src={`/api/web/files/${encodeURIComponent(data.selfie.fileId)}`} alt={`Selfie ${data.student.name} saat absen`} loading="lazy" />
    <figcaption>Selfie saat absen</figcaption>
  </figure>;
}
