"use client";
import "@/styles/patterns/data-table.css";
import "@/styles/patterns/list-row.css";
import "@/styles/patterns/detail.css";
import { lateReasonShort, type LateReasonCode } from "@/lib/attendance/late-reason-rules";
import { display, initials, label } from "@/lib/frontend/format";
import type { Row } from "@/lib/frontend/types";
import { isHiddenField } from "@/lib/frontend/workspace-rules";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Icon } from "./icon";

/** Nada status: LIVE/ACTIVE/... hijau; ditolak/batal/berhenti merah; menunggu/draf kuning; selainnya netral. */
function statusTone(text: string): BadgeTone {
  // Status tayang iklan: LIVE = tayang (hijau); SCHEDULED/PAUSED menunggu (kuning); saldo habis/sponsor nonaktif = berhenti tayang (merah).
  if (/^(ACTIVE|APPROVED|PAID|PUBLISHED|HADIR|LUNAS|LIVE|SUCCESS)$/.test(text)) return "success";
  if (/^(REJECTED|ALPHA|VOID|SUSPENDED|JATUH_TEMPO|DIBATALKAN|NO_BALANCE|SPONSOR_INACTIVE|FAILED)$/.test(text)) return "danger";
  if (/PENDING|PARTIAL|UNPAID|TERLAMBAT|DRAFT|BELUM_BAYAR|SEBAGIAN|MENUNGGU|SCHEDULED|PAUSED/.test(text)) return "warning";
  return "neutral";
}
export function Status({ value }: { value: unknown }) {
  return <Badge tone={statusTone(String(value ?? ""))}>{display(value)}</Badge>;
}
function Cell({ value, name }: { value: unknown; name: string }) {
  if (name === "status" || name === "displayStatus") return <Status value={value} />;
  if (name === "name" || name === "student") return <span className="person-cell"><span className="avatar table-avatar">{initials(display(value))}</span><span><strong>{display(value)}</strong>{typeof value === "object" && value && <small>{String((value as Row).nisn ?? (value as Row).className ?? "")}</small>}</span></span>;
  if (name === "attendance" && value && typeof value === "object") return <AttendanceCell row={value as Row} />;
  return <span className="cell-text">{display(value, name)}</span>;
}
/** Status + jam masuk; siswa terlambat yang mengisi alasan: "07:31 · Hujan / cuaca" (A1). */
function AttendanceCell({ row }: { row: Row }) {
  const reason = row.status === "TERLAMBAT" ? (row.lateReason as { category: LateReasonCode } | null | undefined) ?? null : null;
  const time = String(row.checkInTimeLocal ?? "");
  // Absen pulang (2026-10-07): "07:12–14:05".
  const span = row.checkOutTimeLocal ? `${time}–${String(row.checkOutTimeLocal)}` : time;
  const text = reason ? [span, lateReasonShort(reason)].filter(Boolean).join(" · ") : span;
  return <span className="attendance-cell"><Status value={row.status} /><small>{text}</small></span>;
}
/** Kolom pilihan per tampilan; selain itu 6 kolom pertama data. Di HP (<=760px) tiap baris menjadi kartu (CSS saja, label dari data-label). */
export function DataTable({ rows, onSelect, columns }: { rows: Row[]; onSelect?: (row: Row) => void; columns?: readonly string[] }) {
  const keys = columns?.filter(k => rows.some(r => k in r)) ?? Object.keys(rows[0] ?? {}).filter(k => k !== "mustChangePassword" && !isHiddenField(k)).slice(0, 6);
  return <div className="table-scroll"><table className="data-table"><thead><tr>{keys.map(k => <th key={k} scope="col">{label(k)}</th>)}{onSelect && <th scope="col"><span className="sr-only">Detail</span></th>}</tr></thead><tbody>{rows.map((row, i) => <tr key={String(row.id ?? i)} className={onSelect ? "clickable-row" : undefined} onClick={onSelect ? () => onSelect(row) : undefined}>{keys.map(k => <td key={k} data-label={label(k)}><Cell name={k} value={row[k]} /></td>)}{onSelect && <td data-label=""><button type="button" className="table-detail" onClick={e => { e.stopPropagation(); onSelect(row); }} aria-label={`Lihat detail ${display(row.name ?? row.title ?? row.student ?? row.termLabel ?? row.invoiceNo ?? i + 1)}`}><Icon name="arrow" size={17} /></button></td>}</tr>)}</tbody></table></div>;
}
/** Teks daftar kosong yang bermakna (bukan "Belum ada data."). */
const EMPTY_LIST_TEXT: Readonly<Record<string, string>> = { mutedCategories: "Tidak ada — semua kabar sekolah dikirim." };

export function Details({ value, depth = 0, field = "", onSelect }: { value: unknown; depth?: number; field?: string; onSelect?: (row: Row, field: string) => void }) {
  if (value === null || value === undefined) return <p className="muted">Belum ada informasi.</p>;
  if (Array.isArray(value)) return value.length ? typeof value[0] === "object" ? <DataTable rows={value as Row[]} onSelect={onSelect && ["terms", "payments", "submissions"].includes(field) ? row => onSelect(row, field) : undefined} /> : <div className="tag-list">{value.map((v, i) => <span className="pill" key={i}>{display(v)}</span>)}</div> : <p className="muted">{EMPTY_LIST_TEXT[field] ?? "Belum ada data."}</p>;
  if (typeof value !== "object") return <p className="detail-text">{display(value)}</p>;
  return <div className={`details-grid depth-${depth}`}>{Object.entries(value as Row).filter(([key]) => !isHiddenField(key)).map(([key, item]) => {
    const nested = item !== null && typeof item === "object";
    return <div className={`detail-field ${nested ? "full-width" : ""} ${/password|secret/i.test(key) ? "sensitive-field" : ""}`} key={key}><span className="detail-label">{label(key)}</span>{nested ? <Details value={item} depth={depth + 1} field={key} onSelect={onSelect} /> : key === "status" ? <Status value={item} /> : /FileId$/.test(key) && item ? <a className="text-link" target="_blank" rel="noreferrer" href={`/api/web/files/${encodeURIComponent(String(item))}`}><Icon name="image" size={17} />Lihat berkas</a> : key === "otpauthUri" && String(item).startsWith("otpauth://") ? <a className="text-link" href={String(item)}>Buka aplikasi autentikator</a> : <strong className="detail-value">{display(item, key)}</strong>}</div>;
  })}</div>;
}
