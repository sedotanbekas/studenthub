import { test } from "node:test";
import assert from "node:assert/strict";
import { dayProgress, homeCta, nextStepText, successCopy, type HomeCtaInput } from "./student-home-rules";

const base: HomeCtaInput = {
  schoolDay: { isSchoolDay: true, reason: "SCHOOL_DAY", holidayName: null },
  window: { opensAt: "06:00", lateAfter: "07:15", closesAt: "10:00", state: "OPEN", checkOutOpensAt: "14:00" },
  record: null,
  canCheckIn: true,
  blockReason: null,
};
const present: HomeCtaInput["record"] = { status: "HADIR", checkInTimeLocal: "06:45", lateMinutes: null, checkOutTimeLocal: null };

test("belum absen & jendela buka -> Absen masuk", () => {
  assert.deepEqual(homeCta(base), { kind: "check-in", label: "Absen masuk", href: "/hub/my-attendance?absen=1" });
});

test("jendela belum dibuka (tidak bisa absen) -> tanpa tombol", () => {
  assert.equal(homeCta({ ...base, canCheckIn: false, blockReason: "WINDOW_NOT_OPEN", window: { ...base.window, state: "NOT_OPEN" } }), null);
});

test("hadir sebelum jam pulang dibuka -> tanpa tombol", () => {
  assert.equal(homeCta({ ...base, record: present, canCheckIn: false, blockReason: "ALREADY_CHECKED_IN", canCheckOut: false }), null);
});

test("hadir setelah pulang dibuka -> Absen pulang", () => {
  assert.deepEqual(homeCta({ ...base, record: present, canCheckIn: false, canCheckOut: true }), { kind: "check-out", label: "Absen pulang", href: "/hub/my-attendance?pulang=1" });
});

test("terlambat tanpa alasan & masih bisa diisi -> Isi alasan", () => {
  const late = { status: "TERLAMBAT", checkInTimeLocal: "07:31", lateMinutes: 16, checkOutTimeLocal: null, lateReason: null, lateReasonEditable: true };
  assert.deepEqual(homeCta({ ...base, record: late, canCheckIn: false, canCheckOut: false }), { kind: "late-reason", label: "Isi alasan", href: "/hub/my-attendance?alasan=1" });
  assert.deepEqual(homeCta({ ...base, record: { ...late, lateReason: undefined }, canCheckIn: false })?.kind, "late-reason");
  assert.equal(homeCta({ ...base, record: { ...late, lateReason: "Ban bocor" }, canCheckIn: false }), null);
  assert.equal(homeCta({ ...base, record: { ...late, lateReasonEditable: false }, canCheckIn: false }), null);
});

test("pulang lebih dahulu dari alasan terlambat bila keduanya mungkin", () => {
  const late = { status: "TERLAMBAT", checkInTimeLocal: "07:31", lateMinutes: 16, checkOutTimeLocal: null, lateReason: null, lateReasonEditable: true };
  assert.equal(homeCta({ ...base, record: late, canCheckIn: false, canCheckOut: true })?.kind, "check-out");
});

test("sudah pulang -> tanpa tombol", () => {
  const done = { ...present, checkOutTimeLocal: "14:05" };
  assert.equal(homeCta({ ...base, record: done, canCheckIn: false, canCheckOut: true }), null);
  const lateDone = { status: "TERLAMBAT", checkInTimeLocal: "07:31", lateMinutes: 16, checkOutTimeLocal: "14:02", lateReason: "x", lateReasonEditable: false };
  assert.equal(homeCta({ ...base, record: lateDone, canCheckIn: false }), null);
});

test("mode uji (canCheckIn true di luar jam) -> Absen masuk", () => {
  assert.equal(homeCta({ ...base, testMode: true, canCheckIn: true, window: { ...base.window, state: "CLOSED" } })?.kind, "check-in");
});

test("hari libur -> tanpa tombol", () => {
  assert.equal(homeCta({ ...base, canCheckIn: false, blockReason: "NOT_SCHOOL_DAY", schoolDay: { isSchoolDay: false, reason: "HOLIDAY", holidayName: "Maulid Nabi" } }), null);
});

test("dayProgress: masuk bila HADIR/TERLAMBAT, pulang bila jam pulang terisi", () => {
  assert.deepEqual(dayProgress(base), { checkedIn: false, checkedOut: false });
  assert.deepEqual(dayProgress({ ...base, record: present }), { checkedIn: true, checkedOut: false });
  assert.deepEqual(dayProgress({ ...base, record: { ...present, status: "TERLAMBAT", checkOutTimeLocal: "14:00" } }), { checkedIn: true, checkedOut: true });
  assert.deepEqual(dayProgress({ ...base, record: { ...present, status: "IZIN" } }), { checkedIn: false, checkedOut: false });
  assert.deepEqual(dayProgress({ ...base, record: { ...present, status: "ALPHA", checkInTimeLocal: null } }), { checkedIn: false, checkedOut: false });
});

test("langkah berikutnya (Peak-End): absen masuk dengan jam pulang, tanpa jam pulang, dan absen pulang", () => {
  assert.equal(nextStepText("in", "15:00"), "Absen pulang dibuka pukul 15:00.");
  assert.equal(nextStepText("in", null), "Absen pulang dibuka setelah jam belajar.");
  assert.equal(nextStepText("out", "15:00"), "Sampai jumpa besok.");
});

test("judul & lencana layar absen tercatat: tepat waktu, terlambat (menit), pulang", () => {
  assert.deepEqual(successCopy("in", false, 0), { title: "Kamu hadir tepat waktu", badge: "Tepat waktu" });
  assert.deepEqual(successCopy("in", true, 12), { title: "Tercatat terlambat 12 menit", badge: "Terlambat" });
  assert.deepEqual(successCopy("out", false, 0), { title: "Kamu sudah absen pulang", badge: "Pulang tercatat" });
});
