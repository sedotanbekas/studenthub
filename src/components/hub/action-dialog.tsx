"use client";
import { useState, type FormEvent } from "react";
import { api, scoped } from "@/lib/frontend/api";
import { resolveSchema } from "@/lib/frontend/catalog";
import type { Operation, Row, Schema } from "@/lib/frontend/types";
import { ACTION_LABELS, IMMEDIATE_SUCCESS, isDangerAction, isDirty, keepsResultView } from "@/lib/frontend/workspace-rules";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogFooter } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/field";
import { affectsUnreadBadge } from "@/lib/frontend/badge-poll-rules";
import { unreadBadge } from "@/lib/frontend/unread-badge";
import { prefsSavedMessage } from "@/lib/frontend/notification-prefs-rules";
import type { AdminMutableCategory } from "@/lib/notifications/rules";
import { useHub } from "./context";
import { Fields, defaults } from "./fields";
import { Details } from "./data-view";
import { useDiscardGuard } from "./academics/form-kit";
import { Icon } from "./icon";

/** Teks tombol/judul yang menyebut objeknya (src/lib/frontend/workspace-rules.ts), cadangan: judul operasi. */
export function actionLabel(op: Operation): string {
  return ACTION_LABELS[op.id]?.label ?? actionTitle(op);
}
export function actionTitle(op: Operation) {
  const endings: Record<string, string> = { activate: "Aktifkan", deactivate: "Nonaktifkan", approve: "Setujui", reject: "Tolak", cancel: "Batalkan", publish: "Terbitkan", unpublish: "Tarik penerbitan", pause: "Jeda", resume: "Lanjutkan", submit: "Ajukan tinjauan", withdraw: "Tarik pengajuan", archive: "Arsipkan", void: "Batalkan", restore: "Pulihkan", "reset-password": "Reset kata sandi", "revoke-sessions": "Cabut semua sesi", "read-all": "Tandai semua dibaca", read: "Tandai sudah dibaca" };
  return endings[op.path.split("/").pop()!] ?? op.title.replace(/\s*\([^)]*\)/g, "").replace(/ \+ /g, " & ").replace("multipart", "").replace("DRAFT", "draf").replace("Ledger", "Riwayat");
}
export function parameterSchema(op: Operation, location?: string): Schema {
  const params = op.parameters.filter(p => p.name !== "schoolId" && (!location || p.in === location));
  const resource = op.path.split("/{")[0]!;
  const lookup = resource === "/school/terms" ? "/school/academic-years#terms" : operationsWithList(resource) ? resource : undefined;
  return { type: "object", properties: Object.fromEntries(params.map(p => [p.name, p.in === "path" && p.name === "id" && lookup ? { ...p.schema, lookup } : p.schema])), required: params.filter(p => p.required).map(p => p.name) };
}
function operationsWithList(resource: string) { return ["students", "classes", "subjects", "academic-years", "report-cards", "invoices", "leave-requests", "payment-submissions", "announcements", "schools", "users", "sponsors", "topups", "ads", "holidays", "sessions"].some(name => resource.endsWith(`/${name}`)); }
export function buildPath(op: Operation, values: Row): string {
  let path = op.path;
  const query = new URLSearchParams();
  for (const p of op.parameters) {
    const value = values[p.name];
    if (value === undefined || value === null || value === "") continue;
    if (p.in === "path") path = path.replace(`{${p.name}}`, encodeURIComponent(String(value)));
    else if (p.in === "query") query.set(p.name, String(value));
  }
  return `${path}${query.size ? `?${query}` : ""}`;
}
export function cleanBody(value: Row, input: Schema): Row {
  const schema = resolveSchema(input, value);
  return Object.fromEntries(Object.entries(schema.properties ?? {}).flatMap(([key, item]) => {
    const stored = value[key];
    const field = resolveSchema(item, stored && typeof stored === "object" && !Array.isArray(stored) ? stored as Row : undefined);
    const v = field.const ?? value[key];
    if (v === undefined || v === "") return [];
    if (field.format === "date-time" && typeof v === "string") return [[key, new Date(v).toISOString()]];
    if (field.type === "object" && v && typeof v === "object") return [[key, cleanBody(v as Row, field)]];
    if (field.type === "array" && Array.isArray(v) && resolveSchema(field.items).type === "object") return [[key, v.map(row => cleanBody(row as Row, field.items!))]];
    return [[key, v]];
  }));
}
function makeBody(values: Row, op: Operation): BodyInit | undefined {
  if (!op.body) return undefined;
  const cleaned = cleanBody(values, op.body);
  if (!op.multipart) return JSON.stringify(cleaned);
  const form = new FormData();
  for (const [key, value] of Object.entries(cleaned)) if (value !== undefined && value !== null) form.set(key, value instanceof File ? value : typeof value === "object" ? JSON.stringify(value) : String(value));
  return form;
}
export interface ActionDialogProps { readonly op: Operation; readonly initial?: Row; readonly onClose: () => void; readonly onDone: () => void }
/** Pesan sukses: pilihan kabar sekolah (N2) memakai kalimat sebab-akibat yang sama dengan kartu Notifikasi. */
function successText(op: Operation, data: unknown): string {
  if (op.id === "updateSchoolAdminNotificationPreferences") {
    const muted = (data as { mutedCategories?: AdminMutableCategory[] } | null)?.mutedCategories ?? [];
    return prefsSavedMessage(muted);
  }
  return op.method === "GET" ? "Data berhasil dimuat." : "Perubahan berhasil disimpan.";
}

const DEMO_FORM_NOTICE = "Mode demo digunakan untuk menjelajahi formulir. Keluar dari demo dan masuk dengan akun untuk menyimpan data.";
const DEMO_DIRECT_NOTICE = "Mode demo hanya untuk melihat-lihat, jadi tidak ada yang disimpan.";

/** Aksi ringan (IMMEDIATE_ACTIONS) dijalankan tanpa dialog: tombol sibuk, sukses = toast sebab-akibat, galat = toast pesan server. */
export function useRunDirect(onDone: () => void): { running: string | null; run: (op: Operation, initial?: Row) => Promise<void> } {
  const { schoolId, demo, toast } = useHub();
  const [running, setRunning] = useState<string | null>(null);
  const run = async (op: Operation, initial: Row = {}) => {
    if (demo) { toast(DEMO_DIRECT_NOTICE); return; }
    setRunning(op.id);
    try {
      await api(scoped(buildPath(op, { ...defaults(parameterSchema(op)), ...initial }), schoolId), { method: op.method });
      toast(IMMEDIATE_SUCCESS[op.id] ?? "Perubahan berhasil disimpan.");
      if (affectsUnreadBadge(op.id)) unreadBadge.refresh();
      onDone();
    } catch (e) { toast(e instanceof Error ? e.message : "Permintaan gagal."); }
    finally { setRunning(null); }
  };
  return { running, run };
}

/** Dialog formulir generik (katalog API): isi tampil sebagai Fields; hasil berisi rahasia/GET tetap terlihat, selain itu ditutup + toast. */
export function ActionDialog({ op, initial = {}, onClose, onDone }: ActionDialogProps) {
  const { schoolId, demo, toast, reloadMe } = useHub();
  const [initialValues] = useState<Row>(() => defaults(op.body ?? {}, initial));
  const [initialParams] = useState<Row>(() => ({ ...defaults(parameterSchema(op)), ...initial }));
  const [values, setValues] = useState<Row>(initialValues);
  const [params, setParams] = useState<Row>(initialParams);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<unknown>(undefined);
  const [errorDetails, setErrorDetails] = useState<unknown>(undefined);
  const guard = useDiscardGuard(isDirty(initialValues, values) || isDirty(initialParams, params), onClose);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setErrorDetails(undefined);
    if (demo) { setError(DEMO_FORM_NOTICE); return; }
    setBusy(true);
    try {
      const response = await api(scoped(buildPath(op, params), schoolId), { method: op.method, body: makeBody(values, op) });
      onDone(); toast(successText(op, response.data));
      if (affectsUnreadBadge(op.id)) unreadBadge.refresh(); // N1: badge langsung turun, tanpa menunggu 30 detik
      if (op.path === "/auth/change-password" || op.path === "/me/totp/confirm") await reloadMe();
      if (op.path === "/auth/logout-all") window.dispatchEvent(new Event("studenthub:expired"));
      if (keepsResultView(op, response.data)) setResult(response.data ?? { message: "Perubahan berhasil disimpan." });
      else onClose();
    } catch (e) { setError(e instanceof Error ? e.message : "Permintaan gagal."); if (e && typeof e === "object" && "details" in e) setErrorDetails(e.details); }
    finally { setBusy(false); }
  }
  const editableParams = parameterSchema({ ...op, parameters: op.parameters.filter(p => !(p.in === "path" && initial[p.name])) });
  return <Dialog title={actionLabel(op)} eyebrow={op.method === "GET" ? "LIHAT INFORMASI" : "KELOLA DATA"} closeLabel="Tutup dialog" busy={busy} onClose={result === undefined ? guard.request : onClose}>
    {result !== undefined ? <ResultView op={op} result={result} onClose={onClose} /> : <form onSubmit={submit}>
      <DialogBody>
        <ActionFields op={op} initial={initial} demo={demo} editableParams={editableParams} params={params} values={values} onParams={setParams} onValues={setValues} />
        {error && <div className="error-message" role="alert">{error}</div>}{errorDetails !== undefined && <Details value={errorDetails} />}
        {guard.notice}
      </DialogBody>
      <ActionFooter op={op} busy={busy} hasFields={Boolean(op.body) || Object.keys(editableParams.properties ?? {}).length > 0} onCancel={guard.request} />
    </form>}
  </Dialog>;
}

function ResultView({ op, result, onClose }: { op: Operation; result: unknown; onClose: () => void }) {
  return <>
    <DialogBody><div className="success-message"><Icon name="check" size={19} />{op.method === "GET" ? "Informasi berhasil dimuat." : "Berhasil. Perubahanmu sudah tersimpan."}</div><Details value={result} /></DialogBody>
    <DialogFooter>
      <Button icon="download" onClick={() => window.print()}>Cetak / PDF</Button>
      <Button variant="primary" data-autofocus onClick={onClose}>Selesai</Button>
    </DialogFooter>
  </>;
}

interface ActionFieldsProps { op: Operation; initial: Row; demo: boolean; editableParams: Schema; params: Row; values: Row; onParams: (value: Row) => void; onValues: (value: Row) => void }

function ActionFields({ op, initial, demo, editableParams, params, values, onParams, onValues }: ActionFieldsProps) {
  const noFields = !op.body && Object.keys(editableParams.properties ?? {}).length === 0;
  return <>
    {demo && <div className="info-message">Kamu sedang melihat formulir demo. Masuk dengan akun untuk menyimpan data.</div>}
    {op.id === "importSchoolStudents" && <div className="info-message">Mulai dengan pratinjau untuk memeriksa berkas. Setelah hasilnya sesuai, nonaktifkan pratinjau untuk menyimpan.</div>}
    {op.id === "setupMyTotp" && <p>Siapkan aplikasi autentikator. Kunci rahasia akan ditampilkan satu kali; tambahkan kunci ke aplikasi, lalu gunakan tindakan “Konfirmasi pendaftaran TOTP” untuk memasukkan kodenya.</p>}
    <Fields schema={editableParams} value={params} onChange={onParams} />{op.body && <Fields schema={op.body} value={values} onChange={onValues} />}
    {noFields && <><p>Jalankan tindakan <strong>{actionLabel(op).toLowerCase()}</strong>{initial.name ? ` untuk ${String(initial.name)}` : ""}?</p>{ACTION_LABELS[op.id]?.hint && <p className="field-hint">{ACTION_LABELS[op.id]?.hint}</p>}</>}
    {isDangerAction(op) && <div className="danger-confirm"><Checkbox required label="Saya memahami dampaknya dan ingin melanjutkan tindakan ini." /></div>}
  </>;
}

function ActionFooter({ op, busy, hasFields, onCancel }: { op: Operation; busy: boolean; hasFields: boolean; onCancel: () => void }) {
  const danger = isDangerAction(op);
  // Tanpa isian: fokus awal di tombol aman (Batal untuk aksi bahaya, tombol utama untuk konfirmasi biasa).
  const focusCancel = !hasFields && danger;
  const focusSubmit = !hasFields && !danger;
  const label = danger ? actionLabel(op) : op.method === "GET" ? "Tampilkan" : "Simpan & lanjutkan";
  return <DialogFooter>
    <Button disabled={busy} onClick={onCancel} data-autofocus={focusCancel || undefined}>Batal</Button>
    <Button type="submit" variant={danger ? "danger" : "primary"} busy={busy} iconEnd="arrow" data-autofocus={focusSubmit || undefined}>{label}</Button>
  </DialogFooter>;
}
