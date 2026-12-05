import { test } from "node:test";
import assert from "node:assert/strict";
import { attentionItems, firstName, platformQueue, setupProgress, topArrears } from "./home-rules";
import type { ChecklistStep } from "./onboarding-rules";

const NONE = { pendingLeave: null, unreviewedAnomalies: null, pendingPayments: null, draftStudents: null, unpublishedReports: null };

test("attentionItems: null/0 dibuang, urutan tetap, judul & tautan persis", () => {
  assert.deepEqual(attentionItems(NONE), []);
  assert.deepEqual(attentionItems({ ...NONE, pendingLeave: 0, draftStudents: 0 }), []);
  const all = attentionItems({ pendingLeave: 3, unreviewedAnomalies: 2, pendingPayments: 5, draftStudents: 7, unpublishedReports: 1 });
  assert.deepEqual(all.map((i) => i.key), ["pendingLeave", "unreviewedAnomalies", "pendingPayments", "draftStudents", "unpublishedReports"]);
  assert.deepEqual(all.map((i) => i.count), [3, 2, 5, 7, 1]);
  assert.deepEqual(all[0], { key: "pendingLeave", title: "Izin & sakit menunggu persetujuan", note: "Setujui atau tolak sebelum rekap harian.", count: 3, href: "/hub/attendance", icon: "clipboard" });
  assert.deepEqual(all[1], { key: "unreviewedAnomalies", title: "Absen beranomali belum ditinjau", note: "Periksa foto & lokasi yang ditandai.", count: 2, href: "/hub/attendance", icon: "alert" });
  assert.deepEqual(all[2], { key: "pendingPayments", title: "Bukti transfer menunggu verifikasi", note: "Cocokkan dengan mutasi rekening.", count: 5, href: "/hub/billing", icon: "receipt" });
  assert.deepEqual(all[3], { key: "draftStudents", title: "Siswa masih draf", note: "Lengkapi data lalu aktifkan akunnya.", count: 7, href: "/hub/students", icon: "graduation" });
  assert.deepEqual(all[4], { key: "unpublishedReports", title: "Rapor belum diterbitkan", note: "Periksa nilai sebelum menerbitkan.", count: 1, href: "/hub/reports", icon: "report" });
  assert.deepEqual(attentionItems({ ...NONE, unpublishedReports: 4, pendingLeave: 1 }).map((i) => i.key), ["pendingLeave", "unpublishedReports"]);
});

const step = (key: string, status: ChecklistStep["status"]): ChecklistStep => ({ key, title: key, why: "", status, summary: "", href: null, cta: "" });

test("setupProgress: done = langkah selesai, total = semua, next = todo pertama", () => {
  const steps = [step("a", "done"), step("b", "done"), step("c", "optional"), step("d", "todo"), step("e", "done"), step("f", "todo")];
  const progress = setupProgress(steps);
  assert.equal(progress.done, 3);
  assert.equal(progress.total, 6);
  assert.equal(progress.next?.key, "d");
  const four = setupProgress([step("1", "done"), step("2", "done"), step("3", "done"), step("4", "done"), step("5", "todo"), step("6", "waiting")]);
  assert.deepEqual({ done: four.done, total: four.total, next: four.next?.key }, { done: 4, total: 6, next: "5" });
  assert.deepEqual(setupProgress([step("a", "done"), step("b", "done")]), { done: 2, total: 2, next: null });
  assert.deepEqual(setupProgress([]), { done: 0, total: 0, next: null });
});

test("platformQueue: null/0 dibuang, urutan iklan, top-up, sponsor", () => {
  assert.deepEqual(platformQueue({ pendingAds: null, pendingTopups: 0, pendingSponsors: null }), []);
  const queue = platformQueue({ pendingAds: 2, pendingTopups: 4, pendingSponsors: 1 });
  assert.deepEqual(queue, [
    { key: "pendingAds", title: "Iklan menunggu tinjauan", count: 2, href: "/hub/ad-review", icon: "image" },
    { key: "pendingTopups", title: "Top-up menunggu verifikasi", count: 4, href: "/hub/topups", icon: "banknote" },
    { key: "pendingSponsors", title: "Sponsor menunggu persetujuan", count: 1, href: "/hub/sponsors", icon: "heart" },
  ]);
  assert.deepEqual(platformQueue({ pendingAds: 0, pendingTopups: 3, pendingSponsors: null }).map((i) => i.key), ["pendingTopups"]);
});

test("topArrears: nominal 0 dibuang, urut menurun, stabil, dibatasi limit", () => {
  const row = (name: string, amount: number) => ({ name, overdue: { amount } });
  const rows = [row("a", 0), row("b", 50), row("c", 200), row("d", 50), row("e", 120)];
  assert.deepEqual(topArrears(rows, 10).map((r) => r.name), ["c", "e", "b", "d"]);
  assert.deepEqual(topArrears(rows, 2).map((r) => r.name), ["c", "e"]);
  assert.deepEqual(topArrears([], 3), []);
  assert.deepEqual(rows.map((r) => r.name), ["a", "b", "c", "d", "e"], "masukan tidak diubah");
});

test("firstName: kata pertama nama tanpa spasi tepi", () => {
  assert.equal(firstName("  Adinda Putri "), "Adinda");
  assert.equal(firstName("Bima"), "Bima");
  assert.equal(firstName(""), "");
  assert.equal(firstName("   "), "");
});
