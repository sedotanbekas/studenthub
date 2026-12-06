import assert from "node:assert/strict";
import test from "node:test";
import type { Operation } from "@/lib/frontend/types";
import { activeFilters, cleanFilterPatch, partitionRowActions, quickChipOptions, rowTitle, stepProgress } from "./workspace-view-rules";

const op = (id: string, method: string, path: string, params: Operation["parameters"] = []): Operation => ({ id, method, path, title: id, action: "", parameters: params, multipart: false });
const query = (name: string, schema: Operation["parameters"][number]["schema"] = {}) => ({ name, in: "query", schema });

test("filter aktif: nilai bawaan, kosong, paginasi, dan pencarian tidak dihitung; pencarian jadi satu chip", () => {
  const view = op("listLeave", "GET", "/school/leave-requests", [query("status", { enum: ["PENDING", "APPROVED"] }), query("page"), query("limit"), query("q")]);
  assert.deepEqual(activeFilters(view, { page: 1, limit: 20 }, { page: 1, limit: 20 }, ""), []);
  const result = activeFilters(view, { status: "PENDING", page: 3, limit: 20 }, { page: 1, limit: 20 }, "alya");
  assert.deepEqual(result.map(f => f.key), ["status", "q"]);
  assert.equal(result[0]?.label, "Status: Menunggu");
  assert.equal(result[1]?.label, "Cari: alya");
});

test("filter aktif: nilai sama dengan bawaan tidak aktif, bukan-parameter diabaikan", () => {
  const view = op("listX", "GET", "/school/x", [query("status", { enum: ["A", "B"], default: "A" })]);
  assert.deepEqual(activeFilters(view, { status: "A", stray: "z" }, { status: "A" }, "  "), []);
  assert.equal(activeFilters(view, { status: "B" }, { status: "A" }, "").length, 1);
});

test("cleanFilterPatch: menghapus kunci mengembalikan halaman 1 tanpa kursor; nilai kosong dibuang", () => {
  assert.deepEqual(cleanFilterPatch({ status: "PENDING", page: 4, cursor: "abc", limit: 20 }, "status", ""), { page: 1, cursor: undefined, limit: 20 });
  assert.deepEqual(cleanFilterPatch({ page: 2 }, "status", "APPROVED"), { status: "APPROVED", page: 1, cursor: undefined });
});

test("aksi baris: Ubah dahulu, lalu aksi lain, bahaya dipisah di akhir", () => {
  const ops = [
    op("deactivateSchoolAdmin", "POST", "/school/admins/{id}/deactivate"),
    op("resetSchoolAdminPassword", "POST", "/school/admins/{id}/reset-password"),
    op("revokeSchoolAdminSessions", "POST", "/school/admins/{id}/revoke-sessions"),
    op("updateSchoolAdmin", "PATCH", "/school/admins/{id}"),
    op("updateSchoolAdminNotificationPreferences", "PUT", "/school/admins/{id}/notification-preferences"),
    op("getSchoolAdmin", "GET", "/school/admins/{id}"),
  ];
  const parts = partitionRowActions(ops, "getSchoolAdmin");
  assert.equal(parts.primary?.id, "updateSchoolAdmin");
  assert.deepEqual(parts.others.map(o => o.id), ["updateSchoolAdminNotificationPreferences"]);
  assert.deepEqual(parts.danger.map(o => o.id), ["deactivateSchoolAdmin", "resetSchoolAdminPassword", "revokeSchoolAdminSessions"]);
});

test("aksi baris: tanpa PATCH, satu-satunya aksi biasa menjadi utama; tanpa aksi = kosong", () => {
  const only = partitionRowActions([op("approveSchoolPaymentSubmission", "POST", "/school/payment-submissions/{id}/approve"), op("get", "GET", "/school/payment-submissions/{id}")], "get");
  assert.equal(only.primary?.id, "approveSchoolPaymentSubmission");
  const none = partitionRowActions([op("get", "GET", "/x/{id}")], "get");
  assert.deepEqual({ primary: none.primary, others: none.others, danger: none.danger }, { primary: undefined, others: [], danger: [] });
  const two = partitionRowActions([op("approveSponsor", "POST", "/platform/sponsors/{id}/approve"), op("listSponsorLedgerPlatform", "GET", "/platform/sponsors/{id}/ledger")], undefined);
  assert.equal(two.primary, undefined);
  assert.equal(two.others.length, 2);
});

test("judul baris: nama, lalu judul, siswa, semester, nomor tagihan; cadangan 'Detail data'", () => {
  assert.equal(rowTitle({ name: "Alya" }), "Alya");
  assert.equal(rowTitle({ invoiceNo: "INV-1" }), "INV-1");
  assert.equal(rowTitle({}), "Detail data");
});

test("kemajuan langkah wizard: 'Langkah n dari N · nama' dan persen bilah", () => {
  const steps = [{ key: "a", title: "Unggah" }, { key: "b", title: "Periksa" }, { key: "c", title: "Simpan" }, { key: "d", title: "Selesai" }];
  assert.deepEqual(stepProgress(steps, 0), { text: "Langkah 1 dari 4 · Unggah", percent: 25 });
  assert.deepEqual(stepProgress(steps, 3), { text: "Langkah 4 dari 4 · Selesai", percent: 100 });
  assert.deepEqual(stepProgress(steps, 9), { text: "Langkah 4 dari 4 · Selesai", percent: 100 });
  assert.deepEqual(stepProgress([], 0), { text: "", percent: 0 });
});

const opt = (value: string, label = value) => ({ value, label });
const quickOf = (...values: string[]) => ({ param: "status", options: values.map(v => opt(v, v === "ALL" || v.startsWith("ALL_") ? "Semua" : v)) });

test("chip pintas: tanpa bawaan & tanpa ALL (pengajuan izin sendiri) -> 'Semua' kosong di depan", () => {
  const chips = quickChipOptions(quickOf("PENDING", "APPROVED", "REJECTED"), "");
  assert.deepEqual(chips[0], { value: "", label: "Semua" });
  assert.equal(chips.length, 4);
});

test("chip pintas: bawaan PENDING + nilai ALL (izin sekolah) -> tanpa '' dan ALL paling depan, label unik", () => {
  const chips = quickChipOptions(quickOf("PENDING", "APPROVED", "ALL"), "PENDING");
  assert.equal(chips.some(c => c.value === ""), false);
  assert.equal(chips[0]!.value, "ALL");
  assert.equal(new Set(chips.map(c => c.label)).size, chips.length);
  assert.equal(chips.filter(c => c.label === "Semua").length, 1);
});

test("chip pintas: bawaan PENDING tanpa ALL (isi saldo) -> tanpa ''", () => {
  const chips = quickOf("PENDING", "APPROVED", "REJECTED");
  assert.equal(quickChipOptions(chips, "PENDING").some(c => c.value === ""), false);
});

test("chip pintas: bawaan UNREVIEWED + ALL_ANOMALIES -> tanpa '' dan ALL_ANOMALIES paling depan", () => {
  const chips = quickChipOptions(quickOf("UNREVIEWED", "REVIEWED", "ALL_ANOMALIES"), "UNREVIEWED");
  assert.equal(chips.some(c => c.value === ""), false);
  assert.equal(chips[0]!.value, "ALL_ANOMALIES");
});

test("chip pintas: ALL tanpa bawaan -> tanpa '' (tidak ada chip 'Semua' ganda)", () => {
  assert.equal(quickChipOptions(quickOf("PENDING", "ALL"), "").some(c => c.value === ""), false);
});
