import { test } from "node:test";
import assert from "node:assert/strict";
import { isKnownSection, isRestricted, modulesFor, resolveSection, sectionAllowed, sectionDetailId, sectionFromPath, tabItems } from "./modules";

test("beranda selalu boleh; modul hanya untuk peran pemiliknya", () => {
  assert.equal(sectionAllowed("STUDENT", "dashboard"), true);
  assert.equal(sectionAllowed("STUDENT", "my-reports"), true);
  assert.equal(sectionAllowed("STUDENT", "attendance"), false, "halaman kehadiran admin bukan milik siswa");
  assert.equal(sectionAllowed("SCHOOL_ADMIN", "attendance"), true);
  assert.equal(sectionAllowed("SCHOOL_ADMIN", "my-attendance"), false);
  assert.equal(sectionAllowed("SPONSOR", "students"), false);
  assert.equal(sectionAllowed("SUPER_ADMIN", "students"), true);
  assert.equal(sectionAllowed("STUDENT", "tidak-ada"), false);
});

test("tema sekolah hanya untuk admin sekolah & super admin", () => {
  assert.ok(modulesFor("SCHOOL_ADMIN").some(m => m.key === "school-theme"));
  assert.ok(modulesFor("SUPER_ADMIN").some(m => m.key === "school-theme"));
  assert.equal(modulesFor("STUDENT").some(m => m.key === "school-theme"), false);
  assert.equal(modulesFor("SPONSOR").some(m => m.key === "school-theme"), false);
});

test("resolveSection: beranda, modul milik peran, modul peran lain = tidak ditemukan, akun terbatas -> keamanan", () => {
  assert.deepEqual(resolveSection("STUDENT", false, "dashboard"), { home: true, module: undefined });
  assert.equal(resolveSection("STUDENT", false, "my-reports").module?.key, "my-reports");
  assert.deepEqual(resolveSection("STUDENT", false, "attendance"), { home: false, module: undefined });
  assert.equal(resolveSection("SCHOOL_ADMIN", true, "students").module?.key, "security");
  assert.equal(resolveSection("SCHOOL_ADMIN", true, "dashboard").home, false);
});

test("tab bar HP: beranda + 3 tujuan utama per peran, semuanya modul milik peran itu", () => {
  const expected: Record<string, string[]> = {
    STUDENT: ["dashboard", "my-attendance", "my-reports", "my-billing"],
    SCHOOL_ADMIN: ["dashboard", "attendance", "students", "billing"],
    REGION_ADMIN: ["dashboard", "region-schools", "spp-analytics", "attendance"],
    SPONSOR: ["dashboard", "campaigns", "analytics", "balance"],
    SUPER_ADMIN: ["dashboard", "schools", "users", "sponsors"],
  };
  for (const [role, keys] of Object.entries(expected)) {
    const items = tabItems(role as "STUDENT");
    assert.deepEqual(items.map(i => i.key), keys, role);
    assert.ok(items.every(i => sectionAllowed(role as "STUDENT", i.key) && i.label.length <= 10), role);
    assert.equal(items[0]!.href, "/hub");
  }
});

test("sectionDetailId: /hub/x/<id> -> id (didekode); tanpa id atau lebih dalam -> null", () => {
  assert.equal(sectionDetailId("/hub/schools/abc123"), "abc123");
  assert.equal(sectionDetailId("/hub/schools/a%20b/"), "a b");
  assert.equal(sectionDetailId("/hub/schools"), null);
  assert.equal(sectionDetailId("/hub/schools/abc/extra"), null);
  assert.equal(sectionDetailId("/hub"), null);
});

test("sectionFromPath: /hub -> beranda, /hub/x/y -> x", () => {
  assert.equal(sectionFromPath("/hub"), "dashboard");
  assert.equal(sectionFromPath("/hub/"), "dashboard");
  assert.equal(sectionFromPath("/hub/my-reports"), "my-reports");
  assert.equal(sectionFromPath("/hub/students/extra"), "students");
});

test("isKnownSection: modul peran mana pun dikenal; alamat asal-asalan tidak", () => {
  assert.equal(isKnownSection("students"), true);
  assert.equal(isKnownSection("my-billing"), true);
  assert.equal(isKnownSection("campaigns"), true);
  assert.equal(isKnownSection("dashboard"), true);
  assert.equal(isKnownSection("tidak-ada"), false);
});

test("isRestricted: wajib ganti sandi atau wajib TOTP", () => {
  const user = { mustChangePassword: false, totpEnrollmentRequired: false };
  assert.equal(isRestricted({ user }), false);
  assert.equal(isRestricted({ user: { ...user, mustChangePassword: true } }), true);
  assert.equal(isRestricted({ user: { ...user, totpEnrollmentRequired: true } }), true);
});

test("RBAC: aksi tiap modul = aksi operasi utamanya di katalog API (menu tersaring hak peran akses)", async () => {
  const { MODULE_ACTIONS } = await import("./modules");
  const { operations } = await import("./catalog");
  for (const role of ["SCHOOL_ADMIN", "SUPER_ADMIN", "SPONSOR", "STUDENT"] as const) {
    for (const m of modulesFor(role)) {
      const op = operations.find(o => o.id === m.primary);
      assert.ok(op, `${m.key}: operasi ${m.primary}`);
      assert.equal(MODULE_ACTIONS[m.key], op.action, m.key);
    }
  }
});

test("Pengaturan aplikasi (App Setting): tampil dengan hak nama & logo ATAU hak bagian iklan/absensi di dalamnya", () => {
  const settings = (permissions: string[]) => modulesFor("SUPER_ADMIN", permissions).some(m => m.key === "platform-settings");
  assert.equal(modulesFor("SUPER_ADMIN").find(m => m.key === "platform-settings")?.title, "Pengaturan aplikasi");
  assert.equal(settings(["auth.self", "app.settings"]), true);
  assert.equal(settings(["auth.self", "sponsor.admin"]), true);
  assert.equal(settings(["auth.self", "attendance.test_mode"]), true);
  assert.equal(settings(["auth.self", "schools.manage"]), false);
});

test("RBAC: modul tanpa hak tersembunyi; daftar hak kosong (persona demo) = semua modul", () => {
  const limited = ["auth.self", "notification.self", "students.read"];
  assert.deepEqual(modulesFor("SCHOOL_ADMIN", limited).map(m => m.key), ["students", "notifications", "security"]);
  assert.equal(sectionAllowed("SCHOOL_ADMIN", "billing", limited), false);
  assert.equal(sectionAllowed("SCHOOL_ADMIN", "students", limited), true);
  assert.deepEqual(tabItems("SCHOOL_ADMIN", limited).map(t => t.key), ["dashboard", "students"]);
  assert.equal(modulesFor("SCHOOL_ADMIN", []).length, modulesFor("SCHOOL_ADMIN").length);
  assert.equal(resolveSection("SCHOOL_ADMIN", true, "billing", limited).module?.key, "security");
  assert.ok(modulesFor("SUPER_ADMIN").some(m => m.key === "access-roles"));
  assert.equal(modulesFor("SCHOOL_ADMIN").some(m => m.key === "access-roles"), false);
});

const TITLES: Readonly<Record<string, string>> = {
  students: "Siswa", attendance: "Kehadiran", academics: "Akademik", reports: "Rapor", billing: "Tagihan", "spp-analytics": "Analitik SPP",
  announcements: "Pengumuman", calendar: "Kalender", "school-admins": "Admin & guru", "school-settings": "Pengaturan sekolah", "school-theme": "Identitas sekolah",
  audit: "Riwayat aktivitas", schools: "Sekolah", users: "Pengguna", sponsors: "Sponsor", "ad-review": "Tinjauan iklan", topups: "Tinjauan top-up",
  "national-calendar": "Kalender nasional", "platform-settings": "Pengaturan aplikasi", "platform-audit": "Riwayat aktivitas platform", "login-history": "Riwayat masuk",
  "access-roles": "Peran & hak akses", "region-schools": "Sekolah wilayah", campaigns: "Kampanye", analytics: "Analitik", balance: "Saldo", company: "Profil perusahaan",
  "my-attendance": "Kehadiran", "my-leave": "Izin & sakit", "my-reports": "Rapor", "my-billing": "Tagihan", "my-calendar": "Kalender", "my-profile": "Profil",
  notifications: "Notifikasi", security: "Keamanan akun",
};
const ICONS: Readonly<Record<string, string>> = {
  students: "graduation", attendance: "check", academics: "book", reports: "report", billing: "receipt", "spp-analytics": "chart", announcements: "megaphone",
  calendar: "calendar", "school-admins": "key", "school-settings": "settings", "school-theme": "palette", audit: "history", schools: "school", users: "users",
  sponsors: "heart", "ad-review": "image", topups: "banknote", "national-calendar": "calendar", "platform-settings": "settings", "platform-audit": "history",
  "login-history": "log-in", "access-roles": "shield", "region-schools": "school", campaigns: "target", analytics: "chart", balance: "wallet", company: "building",
  "my-attendance": "check", "my-leave": "clipboard", "my-reports": "report", "my-billing": "receipt", "my-calendar": "calendar", "my-profile": "user",
  notifications: "bell", security: "lock",
};
const ALL_ROLES = ["SCHOOL_ADMIN", "SUPER_ADMIN", "SPONSOR", "STUDENT", "REGION_ADMIN"] as const;

test("glosarium (6.2): judul & ikon tiap modul persis spesifikasi; istilah pensiun tidak muncul", () => {
  const seen = new Set<string>();
  for (const role of ALL_ROLES) for (const m of modulesFor(role)) {
    seen.add(m.key);
    assert.equal(m.title, TITLES[m.key], `judul ${m.key}`);
    assert.equal(m.icon, ICONS[m.key], `ikon ${m.key}`);
    assert.doesNotMatch(m.title, /saya$/i, m.key);
  }
  assert.deepEqual([...seen].sort(), Object.keys(TITLES).sort());
  const retired = ["Data siswa", "Rapor siswa", "Tagihan & pembayaran", "Kalender sekolah", "Kalender belajar", "Tema sekolah", "Audit platform", "Moderasi iklan", "Verifikasi top-up", "Libur nasional", "Absensi", "Kampanye saya", "Saldo & top-up", "Profil saya"];
  for (const role of ALL_ROLES) for (const m of modulesFor(role)) assert.ok(!retired.includes(m.title), m.title);
});

test("kunci, URL (paths), dan primary modul tidak berubah; Identitas sekolah punya jalur /school/identity", () => {
  const theme = modulesFor("SCHOOL_ADMIN").find(m => m.key === "school-theme")!;
  assert.deepEqual(theme.paths, ["/school/theme", "/school/identity"]);
  assert.equal(theme.primary, "getSchoolTheme");
  assert.equal(modulesFor("STUDENT").find(m => m.key === "my-attendance")!.primary, "getOwnAttendanceToday");
  assert.deepEqual(modulesFor("SPONSOR").find(m => m.key === "campaigns")!.paths, ["/sponsor/ads", "/sponsor/banners", "/sponsor/targeting"]);
});

test("grup lama per modul sesuai 6.2 dan modul tertaut hak identitas sekolah", async () => {
  const { MODULE_ALT_ACTIONS } = await import("./modules");
  assert.deepEqual(MODULE_ALT_ACTIONS["school-theme"], ["schools.identity.read"]);
  const groupOf = (role: "STUDENT" | "SCHOOL_ADMIN" | "SUPER_ADMIN" | "SPONSOR", key: string) => modulesFor(role).find(m => m.key === key)?.group;
  assert.equal(groupOf("STUDENT", "my-attendance"), "BELAJAR");
  assert.equal(groupOf("STUDENT", "my-profile"), "AKUN");
  assert.equal(groupOf("SCHOOL_ADMIN", "attendance"), "HARIAN");
  assert.equal(groupOf("SCHOOL_ADMIN", "billing"), "KEUANGAN");
  assert.equal(groupOf("SUPER_ADMIN", "ad-review"), "TINJAUAN");
  assert.equal(groupOf("SUPER_ADMIN", "platform-audit"), "PEMANTAUAN");
  assert.equal(groupOf("SPONSOR", "balance"), "IKLAN");
});

test("tab bar: label persis 6.2 per peran", () => {
  const labels = (role: "STUDENT" | "SCHOOL_ADMIN" | "SPONSOR" | "SUPER_ADMIN" | "REGION_ADMIN") => tabItems(role).map(t => t.label);
  assert.deepEqual(labels("STUDENT"), ["Beranda", "Kehadiran", "Rapor", "Tagihan"]);
  assert.deepEqual(labels("SCHOOL_ADMIN"), ["Beranda", "Kehadiran", "Siswa", "Tagihan"]);
  assert.deepEqual(labels("SPONSOR"), ["Beranda", "Kampanye", "Analitik", "Saldo"]);
  assert.deepEqual(labels("SUPER_ADMIN"), ["Beranda", "Sekolah", "Pengguna", "Sponsor"]);
  assert.deepEqual(labels("REGION_ADMIN"), ["Beranda", "Sekolah", "SPP", "Kehadiran"]);
});

test("Admin Pemda: modul sekolah dibatasi 8 modul baca-saja walau daftar hak kosong (tak bisa buka lewat URL)", () => {
  const keys = modulesFor("REGION_ADMIN", []).map(m => m.key).sort();
  assert.deepEqual(keys, [
    "academics", "announcements", "attendance", "billing", "calendar", "notifications", "region-schools",
    "reports", "school-settings", "security", "spp-analytics", "students",
  ]);
  for (const hidden of ["school-theme", "school-admins", "audit"]) {
    assert.equal(sectionAllowed("REGION_ADMIN", hidden, []), false, hidden);
    assert.equal(sectionAllowed("REGION_ADMIN", hidden, undefined), false, hidden);
  }
  assert.equal(sectionAllowed("REGION_ADMIN", "students", []), true);
});
