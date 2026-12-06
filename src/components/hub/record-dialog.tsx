"use client";
import "@/styles/patterns/detail.css";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogFooter } from "@/components/ui/dialog";
import { api, scoped } from "@/lib/frontend/api";
import { demoDetail } from "@/lib/frontend/demo";
import { demoPersonaForUser } from "@/lib/frontend/demo-personas";
import type { Operation, Row } from "@/lib/frontend/types";
import { ACTION_LABELS, detailBase } from "@/lib/frontend/workspace-rules";
import { actionLabel } from "./action-dialog";
import { useHub } from "./context";
import { Details } from "./data-view";
import { ReportCardDocument, isReportCardDetail } from "./report-card";
import { partitionRowActions, rowTitle } from "./workspace-view-rules";

interface RecordDialogProps {
  readonly row: Row;
  readonly view?: Operation;
  readonly available: readonly Operation[];
  readonly onClose: () => void;
  readonly onAction: (op: Operation, row: Row) => void;
  readonly onNested: (row: Row, path: string) => void;
}

/** Label tombol aksi baris: label katalog, selain itu "Ubah"/"Hapus" menurut metode, cadangan judul operasi. */
const rowActionLabel = (op: Operation): string => ACTION_LABELS[op.id]?.label ?? (op.method === "PATCH" ? "Ubah" : op.method === "DELETE" ? "Hapus" : actionLabel(op));

/** Detail baris: GET `{base}/{id}` dimuat ulang (mode demo: dari data persona), tabel bersarang membuka detailnya sendiri. */
function useRecordData(row: Row, base: string | undefined, getPath: string | undefined): { data: unknown; error: string; id: unknown } {
  const { demo, schoolId, me } = useHub();
  const [data, setData] = useState<unknown>(row);
  const [error, setError] = useState("");
  const id = row.id ?? (row.attendance as Row | undefined)?.id;
  useEffect(() => {
    let active = true;
    // Mode demo: detail hanya dari data milik persona (siswa tidak pernah melihat rekaman siswa lain).
    if (demo) { const detail = id && base ? demoDetail(base, String(id), demoPersonaForUser(me.user.id)) : null; if (detail) Promise.resolve().then(() => { if (active) setData(detail); }); }
    else if (getPath && id) api(scoped(getPath.replace("{id}", encodeURIComponent(String(id))), schoolId)).then(r => { if (active) setData(r.data); }).catch(e => { if (active) setError(e.message); });
    return () => { active = false; };
  }, [getPath, id, demo, schoolId, base, me.user.id]);
  return { data, error, id };
}

/** Lembar bawah di HP: isi detail + aksi baris (Ubah -> aksi lain -> bahaya terpisah) + Cetak/PDF + Selesai. */
export function RecordDialog({ row, view, available, onClose, onAction, onNested }: RecordDialogProps) {
  const base = detailBase(view?.path);
  const related = available.filter(op => op.path.startsWith(`${base}/{id}`));
  const get = related.find(op => op.method === "GET" && op.path === `${base}/{id}`);
  const { data, error, id } = useRecordData(row, base, get?.path);
  const initial = { ...row, ...(data && typeof data === "object" && !Array.isArray(data) ? data as Row : {}), id };
  const parts = partitionRowActions(related, get?.id);
  const open = (op: Operation) => () => onAction(op, initial);
  const nested = (next: Row, field: string) => onNested(next, `${base?.startsWith("/student/") ? "/student" : "/school"}/${field === "submissions" ? "payment-submissions" : field}`);
  return <Dialog variant="sheet" className="detail-dialog" eyebrow="INFORMASI LENGKAP" title={rowTitle(row)} closeLabel="Tutup detail" onClose={onClose}>
    <DialogBody>
      {error && <div className="error-message" role="alert">{error}</div>}
      {isReportCardDetail(data) ? <ReportCardDocument card={data} /> : <Details value={data} onSelect={nested} />}
    </DialogBody>
    <DialogFooter wrap>
      {Boolean(id) && <>
        <div className="detail-actions">
          {parts.primary && <Button variant="primary" size="sm" data-autofocus onClick={open(parts.primary)}>{rowActionLabel(parts.primary)}</Button>}
          {parts.others.map(op => <Button key={op.id} size="sm" onClick={open(op)}>{rowActionLabel(op)}</Button>)}
        </div>
        {parts.danger.length > 0 && <div className="detail-danger">{parts.danger.map(op => <Button key={op.id} variant="danger-outline" size="sm" onClick={open(op)}>{rowActionLabel(op)}</Button>)}</div>}
      </>}
      <div className="detail-close">
        <Button variant="ghost" size="sm" icon="print" onClick={() => window.print()}>{isReportCardDetail(data) ? "Cetak rapor" : "Cetak / PDF"}</Button>
        <Button variant={parts.primary ? "secondary" : "primary"} size="sm" data-autofocus={parts.primary ? undefined : true} onClick={onClose}>Selesai</Button>
      </div>
    </DialogFooter>
  </Dialog>;
}
