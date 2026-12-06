import { test } from "node:test";
import assert from "node:assert/strict";
import { isKnownSection, modulesFor } from "./modules";
import { isGroupOpen, navGroupsFor, normalizeQuery, searchModules, SEARCH_SYNONYMS, type NavGroup } from "./nav-rules";
import type { Role } from "./types";

const NONE = { schoolSelected: false, demo: false };
const ids = (groups: readonly NavGroup[]): string[] => groups.map((g) => g.id);
const labels = (group: NavGroup | undefined): string[] => (group?.items ?? []).map((i) => i.label);
const pick = (groups: readonly NavGroup[], id: string): NavGroup | undefined => groups.find((g) => g.id === id);

const MONITORS = ["students.read", "attendance.monitor", "academics.read", "reportCards.read", "billing.read", "announcements.read", "calendar.read", "schools.profile.read", "region.monitor", "notification.self", "auth.self"];

test("admin sekolah: urutan grup & label item persis 6.3; Pengaturan bisa dilipat dan tertutup bawaan", () => {
  const groups = navGroupsFor("SCHOOL_ADMIN", [], NONE);
  assert.deepEqual(ids(groups), ["home", "harian", "data-sekolah", "keuangan", "pengaturan", "akun"]);
  assert.deepEqual(labels(pick(groups, "home")), ["Beranda"]);
  assert.deepEqual(labels(pick(groups, "harian")), ["Kehadiran", "Pengumuman"]);
  assert.deepEqual(labels(pick(groups, "data-sekolah")), ["Siswa", "Rapor", "Kalender", "Akademik"]);
  assert.deepEqual(labels(pick(groups, "keuangan")), ["Tagihan", "Analitik SPP"]);
  assert.deepEqual(labels(pick(groups, "pengaturan")), ["Pengaturan sekolah", "Identitas sekolah", "Admin & guru", "Riwayat aktivitas"]);
  assert.deepEqual(labels(pick(groups, "akun")), ["Notifikasi", "Keamanan akun"]);
  const pengaturan = pick(groups, "pengaturan")!;
  assert.equal(pengaturan.collapsible, true);
  assert.equal(pengaturan.defaultOpen, false);
  assert.equal(pengaturan.label, "PENGATURAN");
  assert.equal(pick(groups, "home")!.label, null);
  assert.equal(pick(groups, "home")!.items[0]!.href, "/hub");
  assert.equal(pick(groups, "home")!.items[0]!.key, "dashboard");
  assert.equal(pick(groups, "harian")!.items[0]!.href, "/hub/attendance");
});

test("siswa: Beranda, BELAJAR, AKUN", () => {
  const groups = navGroupsFor("STUDENT", undefined, NONE);
  assert.deepEqual(ids(groups), ["home", "belajar", "akun"]);
  assert.deepEqual(labels(pick(groups, "belajar")), ["Kehadiran", "Izin & sakit", "Rapor", "Tagihan", "Kalender"]);
  assert.deepEqual(labels(pick(groups, "akun")), ["Profil", "Notifikasi", "Keamanan akun"]);
});

test("super admin: Sekolah terpilih 11 item, terlipat sampai ada sekolah (atau demo)", () => {
  const groups = navGroupsFor("SUPER_ADMIN", [], NONE);
  assert.deepEqual(ids(groups), ["home", "platform", "tinjauan", "pemantauan", "sekolah-terpilih", "pengaturan", "akun"]);
  assert.deepEqual(labels(pick(groups, "platform")), ["Sekolah", "Pengguna", "Sponsor"]);
  assert.deepEqual(labels(pick(groups, "tinjauan")), ["Tinjauan iklan", "Tinjauan top-up"]);
  assert.deepEqual(labels(pick(groups, "pemantauan")), ["Analitik SPP", "Riwayat aktivitas platform", "Riwayat masuk"]);
  assert.deepEqual(labels(pick(groups, "pengaturan")), ["Pengaturan aplikasi", "Kalender nasional", "Peran & hak akses"]);
  const scoped = pick(groups, "sekolah-terpilih")!;
  assert.equal(scoped.items.length, 11);
  assert.deepEqual(labels(scoped), ["Kehadiran", "Pengumuman", "Siswa", "Rapor", "Kalender", "Akademik", "Tagihan", "Pengaturan sekolah", "Identitas sekolah", "Admin & guru", "Riwayat aktivitas"]);
  assert.equal(scoped.collapsible, true);
  assert.equal(scoped.defaultOpen, false);
  assert.equal(scoped.needsSchool, true);
  assert.equal(scoped.readOnly, false);
  const visibleClosed = groups.filter((g) => !g.collapsible || g.defaultOpen).reduce((n, g) => n + g.items.length, 0);
  assert.ok(visibleClosed <= 11, `terlihat ${visibleClosed}`);
  assert.equal(pick(navGroupsFor("SUPER_ADMIN", [], { schoolSelected: true, demo: false }), "sekolah-terpilih")!.defaultOpen, true);
  assert.equal(pick(navGroupsFor("SUPER_ADMIN", [], { schoolSelected: false, demo: true }), "sekolah-terpilih")!.defaultOpen, true);
  assert.equal(pick(groups, "pengaturan")!.defaultOpen, false);
});

test("Admin Pemda dengan izin pantau: Sekolah terpilih baca-saja tanpa Identitas/Admin & guru/Riwayat aktivitas", () => {
  const groups = navGroupsFor("REGION_ADMIN", MONITORS, NONE);
  assert.deepEqual(ids(groups), ["home", "wilayah", "sekolah-terpilih", "akun"]);
  assert.deepEqual(labels(pick(groups, "wilayah")), ["Sekolah wilayah", "Analitik SPP"]);
  const scoped = pick(groups, "sekolah-terpilih")!;
  assert.equal(scoped.readOnly, true);
  assert.equal(scoped.needsSchool, true);
  assert.equal(scoped.collapsible, false);
  assert.equal(scoped.defaultOpen, true);
  assert.deepEqual(labels(scoped), ["Kehadiran", "Pengumuman", "Siswa", "Rapor", "Kalender", "Akademik", "Tagihan", "Pengaturan sekolah"]);
  for (const unwanted of ["Identitas sekolah", "Admin & guru", "Riwayat aktivitas"]) assert.ok(!labels(scoped).includes(unwanted), unwanted);
});

test("sponsor: Beranda, IKLAN, AKUN", () => {
  const groups = navGroupsFor("SPONSOR", [], NONE);
  assert.deepEqual(ids(groups), ["home", "iklan", "akun"]);
  assert.deepEqual(labels(pick(groups, "iklan")), ["Kampanye", "Analitik", "Saldo"]);
  assert.deepEqual(labels(pick(groups, "akun")), ["Profil perusahaan", "Notifikasi", "Keamanan akun"]);
});

test("RBAC: admin tanpa billing.read tidak punya grup Keuangan; grup kosong tidak dirender", () => {
  const perms = ["auth.self", "notification.self", "students.read", "attendance.monitor"];
  const groups = navGroupsFor("SCHOOL_ADMIN", perms, NONE);
  assert.equal(pick(groups, "keuangan"), undefined);
  assert.equal(pick(groups, "pengaturan"), undefined);
  assert.ok(groups.every((g) => g.items.length > 0));
});

test("invarian: himpunan kunci menu = himpunan kunci modulesFor (tanpa hilang/ganda) dan semuanya dikenal", () => {
  const cases: [Role, readonly string[] | undefined][] = [["SCHOOL_ADMIN", undefined], ["SUPER_ADMIN", undefined], ["SPONSOR", undefined], ["STUDENT", undefined], ["REGION_ADMIN", MONITORS], ["REGION_ADMIN", undefined], ["REGION_ADMIN", []]];
  for (const [role, perms] of cases) {
    const keys = navGroupsFor(role, perms, NONE).flatMap((g) => g.items.map((i) => i.key)).filter((k) => k !== "dashboard");
    assert.equal(new Set(keys).size, keys.length, `${role}: tanpa ganda`);
    assert.deepEqual([...keys].sort(), modulesFor(role, perms).map((m) => m.key).sort(), role);
    assert.ok(keys.every(isKnownSection), role);
  }
});

test("item menu: ikon & deskripsi dari modulesFor", () => {
  const item = pick(navGroupsFor("SCHOOL_ADMIN", [], NONE), "keuangan")!.items[0]!;
  assert.equal(item.icon, "receipt");
  assert.equal(item.href, "/hub/billing");
  assert.ok(item.description.length > 0);
});

test("isGroupOpen: tidak bisa dilipat = terbuka; berisi halaman aktif = terbuka; tersimpan dihormati; selain itu bawaan", () => {
  const groups = navGroupsFor("SCHOOL_ADMIN", [], NONE);
  const pengaturan = pick(groups, "pengaturan")!;
  const harian = pick(groups, "harian")!;
  assert.equal(isGroupOpen(harian, "x", { harian: false }), true);
  assert.equal(isGroupOpen(pengaturan, "school-theme", { pengaturan: false }), true);
  assert.equal(isGroupOpen(pengaturan, "students", { pengaturan: true }), true);
  assert.equal(isGroupOpen(pengaturan, "students", { pengaturan: false }), false);
  assert.equal(isGroupOpen(pengaturan, "students", {}), false);
  const sa = pick(navGroupsFor("SUPER_ADMIN", [], { schoolSelected: true, demo: false }), "sekolah-terpilih")!;
  assert.equal(isGroupOpen(sa, "schools", {}), true);
});

test("normalizeQuery: huruf kecil, tanpa diakritik, spasi dirapatkan", () => {
  assert.equal(normalizeQuery("  KALÉNDER   Nasional "), "kalender nasional");
  assert.equal(normalizeQuery(""), "");
});

test("searchModules: sinonim, label, diakritik, kueri kosong/tak cocok, limit", () => {
  const admin = navGroupsFor("SCHOOL_ADMIN", [], NONE);
  assert.equal(searchModules("absen", admin)[0]?.label, "Kehadiran");
  const spp = searchModules("SPP", admin).map((i) => i.label);
  assert.ok(spp.includes("Tagihan") && spp.includes("Analitik SPP"));
  assert.equal(searchModules("guru", admin)[0]?.label, "Admin & guru");
  assert.equal(searchModules("KALÉNDER", admin)[0]?.label, "Kalender");
  assert.deepEqual(searchModules("", admin), []);
  assert.deepEqual(searchModules("   ", admin), []);
  assert.deepEqual(searchModules("zzz", admin), []);
  assert.equal(searchModules("a", admin, 3).length, 3);
  assert.ok(searchModules("a", admin).length <= 8);
  assert.equal(searchModules("kata sandi", admin)[0]?.label, "Keamanan akun");
  const student = navGroupsFor("STUDENT", [], NONE);
  assert.equal(searchModules("presensi", student)[0]?.key, "my-attendance");
  assert.equal(searchModules("libur", student)[0]?.key, "my-calendar");
});

test("SEARCH_SYNONYMS memuat kata kunci minimal dan menunjuk kunci modul yang ada", () => {
  for (const word of ["absen", "absensi", "presensi", "hadir", "spp", "bayar", "pembayaran", "tagihan", "guru", "wali kelas", "admin", "tema", "logo", "warna", "identitas", "audit", "log", "libur", "nilai", "iklan", "top-up", "topup", "saldo", "izin", "sakit", "murid", "siswa", "kelas", "mapel", "semester", "tahun ajaran", "kata sandi", "password", "sesi"]) {
    assert.ok(SEARCH_SYNONYMS[word], word);
  }
  for (const keys of Object.values(SEARCH_SYNONYMS)) for (const key of keys) assert.ok(isKnownSection(key), key);
  assert.deepEqual([...SEARCH_SYNONYMS["libur"]!], ["calendar", "my-calendar", "national-calendar"]);
});
