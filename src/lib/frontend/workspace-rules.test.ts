import { test } from "node:test";
import assert from "node:assert/strict";
import { operations } from "./catalog";
import type { Operation } from "./types";
import { modulesFor } from "./modules";
import { ACTION_LABELS, detailBase, HIDDEN_VIEWS, IMMEDIATE_ACTIONS, IMMEDIATE_SUCCESS, isDangerAction, isDirty, isHiddenField, keepsResultView, NESTED_DETAIL_BASES, PANEL_OPERATIONS, pageActions, quickFilterFor, runsImmediately, splitActions, VIEW_LABELS, viewsFor } from "./workspace-rules";

const op = (id: string, method: string, path: string): Operation => ({ id, method, path, title: id, action: "", parameters: [], multipart: false });

test("tampilan: hanya GET tanpa {id}, tampilan utama di depan, tampilan teknis disembunyikan", () => {
  const ops = [op("listNotifications", "GET", "/notifications"), op("getUnreadNotificationCount", "GET", "/notifications/unread-count"), op("getNotification", "GET", "/notifications/{id}")];
  assert.deepEqual(viewsFor(ops, "listNotifications").map((v) => v.id), ["listNotifications"]);
  const billing = [op("listSchoolPaymentSubmissions", "GET", "/school/payment-submissions"), op("listSchoolInvoices", "GET", "/school/invoices")];
  assert.deepEqual(viewsFor(billing, "listSchoolInvoices").map((v) => v.id), ["listSchoolInvoices", "listSchoolPaymentSubmissions"]);
});

test("aksi halaman: tombol utama = buat untuk tampilan ini; aksi per baris TIDAK masuk halaman", () => {
  const ops = [
    op("listSchoolStudents", "GET", "/school/students"), op("createSchoolStudent", "POST", "/school/students"), op("importSchoolStudents", "POST", "/school/students/import"),
    op("downloadStudentImportTemplate", "GET", "/school/students/import/template"), op("activateSchoolStudent", "POST", "/school/students/{id}/activate"),
  ];
  const actions = pageActions(ops, "/school/students");
  assert.equal(actions.create?.id, "createSchoolStudent");
  assert.deepEqual(actions.secondary.map((a) => a.id), ["importSchoolStudents", "downloadStudentImportTemplate"]);
});

test("aksi halaman tanpa buat di tampilan aktif: tidak ada tombol utama palsu", () => {
  const ops = [op("listSchoolPaymentSubmissions", "GET", "/school/payment-submissions"), op("createSchoolInvoice", "POST", "/school/invoices")];
  const actions = pageActions(ops, "/school/payment-submissions");
  assert.equal(actions.create, undefined);
  assert.deepEqual(actions.secondary.map((a) => a.id), ["createSchoolInvoice"]);
});

test("aksi milik tampilan yang dibuka didahulukan agar tidak terselip di menu Lainnya", () => {
  const ops = [
    op("getAdSettings", "GET", "/platform/settings/ads"), op("updateAdSettings", "PATCH", "/platform/settings/ads"),
    op("recloseAttendanceDay", "POST", "/platform/attendance/close-day"), op("getAttendanceTestMode", "GET", "/platform/attendance/test-mode"),
    op("enableAttendanceTestMode", "POST", "/platform/attendance/test-mode"), op("disableAttendanceTestMode", "DELETE", "/platform/attendance/test-mode"),
  ];
  const testMode = pageActions(ops, "/platform/attendance/test-mode");
  assert.equal(testMode.create?.id, "enableAttendanceTestMode");
  assert.deepEqual(splitActions(testMode.secondary).visible.map((a) => a.id), ["disableAttendanceTestMode", "updateAdSettings"]);
  assert.deepEqual(pageActions(ops, "/platform/settings/ads").secondary.map((a) => a.id)[0], "updateAdSettings");
});

test("konfirmasi bahaya: hapus/nonaktifkan/reset; membuka mode uji absensi berbahaya, menguncinya kembali tidak", () => {
  assert.equal(isDangerAction(op("deleteHoliday", "DELETE", "/school/holidays/{id}")), true);
  assert.equal(isDangerAction(op("resetPassword", "POST", "/school/students/{id}/reset-password")), true);
  assert.equal(isDangerAction(op("createSchoolClass", "POST", "/school/classes")), false);
  assert.equal(isDangerAction(op("enableAttendanceTestMode", "POST", "/platform/attendance/test-mode")), true);
  assert.equal(isDangerAction(op("disableAttendanceTestMode", "DELETE", "/platform/attendance/test-mode")), false);
});

test("aksi sekunder: maks 2 tampil sebagai tombol, sisanya ke menu Lainnya", () => {
  const ids = ["a", "b", "c", "d"].map((id) => op(id, "POST", `/x/${id}`));
  assert.deepEqual(splitActions(ids).visible.map((o) => o.id), ["a", "b"]);
  assert.deepEqual(splitActions(ids).overflow.map((o) => o.id), ["c", "d"]);
  assert.deepEqual(splitActions(ids.slice(0, 3)).overflow.map((o) => o.id), ["c"]);
});

test("kolom/detail id mentah disembunyikan; tautan berkas tetap tampil", () => {
  for (const key of ["id", "academicYearId", "classIds", "schoolId"]) assert.equal(isHiddenField(key), true, key);
  for (const key of ["proofFileId", "name", "nisn", "paidAt"]) assert.equal(isHiddenField(key), false, key);
});

test("setiap tombol tambah & tampilan di menu punya teks spesifik (bukan 'Tambah baru')", () => {
  const creates = operations.filter((o) => o.method === "POST" && /^create/.test(o.id) && !o.path.includes("{"));
  for (const create of creates.filter((o) => /^\/(school|platform|sponsor|student)\//.test(o.path))) {
    assert.ok(ACTION_LABELS[create.id]?.label, `label tombol untuk ${create.id}`);
    assert.doesNotMatch(ACTION_LABELS[create.id]!.label, /^Tambah baru$/);
  }
  assert.equal(VIEW_LABELS.listSchoolInvoices, "Tagihan");
});

test("operasi berparameter selain {id} (koreksi absensi, tren siswa/kelas) jadi aksi halaman", () => {
  const ops = [
    op("monitorAttendanceDaily", "GET", "/school/attendance/daily"),
    op("correctStudentAttendanceDay", "PUT", "/school/attendance/students/{studentId}/days/{date}"),
    op("monitorAttendanceClassTrend", "GET", "/school/attendance/analytics/classes/{classId}/trend"),
    op("getAttendanceRecord", "GET", "/school/attendance/{id}"),
  ];
  assert.deepEqual(pageActions(ops, "/school/attendance/daily").secondary.map((a) => a.id), ["correctStudentAttendanceDay", "monitorAttendanceClassTrend"]);
});

test("id yang bermakna bagi admin tetap tampil (rujukan audit, sidik perangkat)", () => {
  assert.equal(isHiddenField("entityId"), false);
  assert.equal(isHiddenField("deviceId"), false);
});

test("setiap operasi menu terjangkau: tampilan, aksi halaman, atau jendela detail baris", () => {
  const dedicated = new Set(["my-attendance", "school-theme", "campaigns", "analytics", "balance", "ad-review", "topups", "academics"]);
  const unreachable: string[] = [];
  for (const entry of (["SCHOOL_ADMIN", "SUPER_ADMIN", "SPONSOR", "STUDENT"] as const).flatMap((role) => modulesFor(role))) {
    if (dedicated.has(entry.key)) continue;
    const available = operations.filter((o) => entry.paths.some((path) => o.path === path || o.path.startsWith(`${path}/`)));
    const views = viewsFor(available, entry.primary);
    const pageLevel = new Set(views.flatMap((v) => { const a = pageActions(available, v.path); return [a.create, ...a.secondary]; }).filter((o): o is Operation => Boolean(o)).map((o) => o.id));
    const bases = [...views.map((v) => detailBase(v.path)), ...NESTED_DETAIL_BASES];
    for (const candidate of available) {
      const ok = views.includes(candidate) || pageLevel.has(candidate.id) || HIDDEN_VIEWS.has(candidate.id) || PANEL_OPERATIONS.has(candidate.id) || bases.some((base) => candidate.path.startsWith(`${base}/{id}`));
      if (!ok) unreachable.push(`${entry.key}:${candidate.id}`);
    }
  }
  assert.deepEqual(unreachable, []);
});

test("rekap bulanan (A3): kedua operasi ada di katalog (proxy /api/web hanya meneruskan isi katalog) dan tidak jadi tab generik", () => {
  for (const id of ["monitorAttendanceMonthlyRecap", "exportAttendanceMonthlyRecap"]) {
    assert.ok(operations.some((op) => op.id === id), id);
    assert.ok(HIDDEN_VIEWS.has(id), id);
  }
});

test("operasi berkartu sendiri (pengingat absen, N5) bukan tab maupun tombol halaman", () => {
  const ops = [op("getSchoolProfile", "GET", "/school/profile"), op("updateSchoolSettings", "PATCH", "/school/settings"), op("getAttendanceReminderSettings", "GET", "/school/settings/attendance-reminder"), op("updateAttendanceReminderSettings", "PUT", "/school/settings/attendance-reminder")];
  assert.deepEqual(viewsFor(ops, "getSchoolProfile").map((v) => v.id), ["getSchoolProfile"]);
  assert.deepEqual(pageActions(ops, "/school/profile").secondary.map((a) => a.id), ["updateSchoolSettings"]);
  assert.ok(PANEL_OPERATIONS.has("getAttendanceReminderSettings"));
});

const byId = (id: string): Operation => {
  const found = operations.find((o) => o.id === id);
  assert.ok(found, id);
  return found;
};

test("quickFilterFor: status/review ber-enum 2..5 nilai -> chip berlabel; selain itu null", () => {
  const leave = quickFilterFor(byId("listSchoolLeaveRequests"));
  assert.equal(leave?.param, "status");
  assert.deepEqual(leave?.options.map((o) => o.value), ["PENDING", "APPROVED", "REJECTED", "CANCELLED", "ALL"]);
  assert.equal(leave?.options[0]?.label, "Menunggu");
  assert.equal(quickFilterFor(byId("listSchoolStudents")), null, "status tanpa enum");
  assert.equal(quickFilterFor(byId("monitorAttendanceDaily")), null, "enum 6 nilai");
  assert.equal(quickFilterFor(byId("monitorAttendanceAnomalies"))?.param, "review");
  assert.equal(quickFilterFor(undefined), null);
  assert.equal(quickFilterFor(op("x", "GET", "/x")), null);
});

test("runsImmediately: hanya aksi ringan reversibel; aksi bahaya tidak pernah langsung", () => {
  for (const id of ["markNotificationRead", "markAllNotificationsRead", "activatePlatformUser", "reactivatePlatformSchool", "activateSchoolAdmin", "reactivateSponsor"]) {
    assert.ok(IMMEDIATE_ACTIONS.has(id), id);
    assert.equal(runsImmediately(byId(id)), true, id);
    assert.ok(IMMEDIATE_SUCCESS[id]?.endsWith("."), `toast ${id}`);
  }
  assert.equal(runsImmediately(byId("createSchoolStudent")), false);
  assert.equal(runsImmediately(byId("deactivatePlatformUser")), false);
  assert.equal(runsImmediately({ ...byId("markNotificationRead"), method: "DELETE" }), false, "bahaya menang");
  assert.equal(IMMEDIATE_SUCCESS.markAllNotificationsRead, "Semua notifikasi ditandai dibaca.");
  assert.equal(IMMEDIATE_SUCCESS.markNotificationRead, "Notifikasi ditandai dibaca.");
});

test("keepsResultView: GET, rahasia bersarang, dan impor siswa mempertahankan hasil; lainnya tidak", () => {
  assert.equal(keepsResultView(op("a", "GET", "/x"), { id: "1" }), true);
  assert.equal(keepsResultView(op("a", "POST", "/x"), { id: "1" }), false);
  assert.equal(keepsResultView(op("a", "POST", "/x"), { id: "1", user: { temporaryPassword: "abc" } }), true);
  assert.equal(keepsResultView(op("a", "POST", "/x"), { list: [{ otpauthUri: "otpauth://" }] }), true);
  assert.equal(keepsResultView(op("a", "POST", "/x"), { Secret: "x" }), true);
  assert.equal(keepsResultView(op("a", "POST", "/x"), { apiToken: "x" }), true);
  assert.equal(keepsResultView(op("a", "POST", "/x"), null), false);
  assert.equal(keepsResultView(op("importSchoolStudents", "POST", "/school/students/import"), { created: 3 }), true);
});

test("isDirty: banding dalam; kosong, undefined, dan null setara", () => {
  assert.equal(isDirty({ a: "" }, {}), false);
  assert.equal(isDirty({ a: null }, { a: undefined }), false);
  assert.equal(isDirty({}, {}), false);
  assert.equal(isDirty({ a: 1 }, { a: 2 }), true);
  assert.equal(isDirty({ a: 1 }, { a: 1 }), false);
  assert.equal(isDirty({ a: "" }, { a: "x" }), true);
  assert.equal(isDirty({ a: [1, 2] }, { a: [1, 2] }), false);
  assert.equal(isDirty({ a: [1, 2] }, { a: [2, 1] }), true);
  assert.equal(isDirty({ a: [1] }, { a: [1, 2] }), true);
  assert.equal(isDirty({ a: { b: { c: "" } } }, { a: { b: {} } }), false);
  assert.equal(isDirty({ a: { b: 1 } }, { a: { b: 2 } }), true);
  assert.equal(isDirty({ a: false }, { a: undefined }), true, "false bukan kosong");
  assert.equal(isDirty({ a: 0 }, {}), true, "0 bukan kosong");
});

test("istilah pensiun (6.1) tidak ada di label tombol & tampilan", () => {
  assert.equal(ACTION_LABELS.createSchoolHoliday?.label, "Libur baru");
  assert.equal(ACTION_LABELS.createNationalHoliday?.label, "Libur baru");
  assert.equal(ACTION_LABELS.correctStudentAttendanceDay?.label, "Koreksi absensi");
  assert.equal(ACTION_LABELS.createSchoolInvoice?.label, "Tagihan baru");
  assert.equal(ACTION_LABELS.bulkCreateSchoolInvoices?.label, "Tagihan SPP massal");
  assert.equal(VIEW_LABELS.listPlatformAuditLogs, "Riwayat aktivitas platform");
  assert.equal(VIEW_LABELS.listNationalHolidays, "Kalender nasional");
  assert.equal(VIEW_LABELS.listOwnReportCards, "Rapor");
  assert.equal(VIEW_LABELS.getOwnStudentProfile, "Profil");
  const all = [...Object.values(ACTION_LABELS).map((a) => a.label), ...Object.values(VIEW_LABELS)];
  for (const retired of ["Audit platform", "Libur nasional", "Rapor saya", "Profil saya", "Tagihan saya", "Kalender sekolah", "Tema sekolah", "Data siswa"]) assert.ok(!all.includes(retired), retired);
});
