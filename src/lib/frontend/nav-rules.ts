import { modulesFor } from "./modules";
import type { Module, Role } from "./types";

/**
 * Susunan menu per peran (spesifikasi 06-ui-ux §6.3–§6.4), murni: sidebar, tab bar "Menu", dan "Cari menu"
 * membaca daftar yang sama dari sini. Kunci modul, URL, dan hak akses tetap milik `modules.ts`.
 */
export type NavGroupId = "home" | "belajar" | "harian" | "data-sekolah" | "keuangan" | "pengaturan" | "platform" | "tinjauan" | "pemantauan" | "sekolah-terpilih" | "wilayah" | "iklan" | "akun";
export interface NavItem { readonly key: string; readonly label: string; readonly icon: string; readonly href: string; readonly description: string }
export interface NavGroup {
  readonly id: NavGroupId;
  readonly label: string | null;
  readonly items: readonly NavItem[];
  readonly collapsible: boolean;
  readonly defaultOpen: boolean;
  readonly needsSchool: boolean;
  readonly readOnly: boolean;
}
export interface NavContext { readonly schoolSelected: boolean; readonly demo: boolean }

interface GroupSpec { readonly id: NavGroupId; readonly label: string; readonly keys: readonly string[] }

const SCHOOL_WIDE: readonly string[] = ["attendance", "announcements", "students", "reports", "calendar", "academics", "billing", "school-settings", "school-theme", "school-admins", "audit"];
const ACCOUNT: readonly string[] = ["notifications", "security"];

const SPECS: Readonly<Record<Role, readonly GroupSpec[]>> = {
  STUDENT: [
    { id: "belajar", label: "BELAJAR", keys: ["my-attendance", "my-leave", "my-reports", "my-billing", "my-calendar"] },
    { id: "akun", label: "AKUN", keys: ["my-profile", ...ACCOUNT] },
  ],
  SCHOOL_ADMIN: [
    { id: "harian", label: "HARIAN", keys: ["attendance", "announcements"] },
    { id: "data-sekolah", label: "DATA SEKOLAH", keys: ["students", "reports", "calendar", "academics"] },
    { id: "keuangan", label: "KEUANGAN", keys: ["billing", "spp-analytics"] },
    { id: "pengaturan", label: "PENGATURAN", keys: ["school-settings", "school-theme", "school-admins", "audit"] },
    { id: "akun", label: "AKUN", keys: ACCOUNT },
  ],
  SUPER_ADMIN: [
    { id: "platform", label: "PLATFORM", keys: ["schools", "users", "sponsors"] },
    { id: "tinjauan", label: "TINJAUAN", keys: ["ad-review", "topups"] },
    { id: "pemantauan", label: "PEMANTAUAN", keys: ["spp-analytics", "platform-audit", "login-history"] },
    { id: "sekolah-terpilih", label: "SEKOLAH TERPILIH", keys: SCHOOL_WIDE },
    { id: "pengaturan", label: "PENGATURAN", keys: ["platform-settings", "national-calendar", "access-roles"] },
    { id: "akun", label: "AKUN", keys: ACCOUNT },
  ],
  REGION_ADMIN: [
    { id: "wilayah", label: "WILAYAH", keys: ["region-schools", "spp-analytics"] },
    { id: "sekolah-terpilih", label: "SEKOLAH TERPILIH", keys: ["attendance", "announcements", "students", "reports", "calendar", "academics", "billing", "school-settings"] },
    { id: "akun", label: "AKUN", keys: ACCOUNT },
  ],
  SPONSOR: [
    { id: "iklan", label: "IKLAN", keys: ["campaigns", "analytics", "balance"] },
    { id: "akun", label: "AKUN", keys: ["company", ...ACCOUNT] },
  ],
};

const HOME_GROUP: NavGroup = {
  id: "home", label: null, collapsible: false, defaultOpen: true, needsSchool: false, readOnly: false,
  items: [{ key: "dashboard", label: "Beranda", icon: "grid", href: "/hub", description: "" }],
};

const toItem = (entry: Module): NavItem => ({ key: entry.key, label: entry.title, icon: entry.icon, href: `/hub/${entry.key}`, description: entry.description });

function buildGroup(spec: GroupSpec, role: Role, available: ReadonlyMap<string, Module>, ctx: NavContext): NavGroup | null {
  const items = spec.keys.flatMap((key) => { const entry = available.get(key); return entry ? [toItem(entry)] : []; });
  if (items.length === 0) return null;
  const isSchoolScope = spec.id === "sekolah-terpilih";
  const collapsible = (spec.id === "pengaturan" && (role === "SCHOOL_ADMIN" || role === "SUPER_ADMIN")) || (isSchoolScope && role === "SUPER_ADMIN");
  const defaultOpen = isSchoolScope && role === "SUPER_ADMIN" ? ctx.schoolSelected || ctx.demo : spec.id !== "pengaturan" || !collapsible;
  return { id: spec.id, label: spec.label, items, collapsible, defaultOpen, needsSchool: isSchoolScope, readOnly: isSchoolScope && role === "REGION_ADMIN" };
}

/** Grup menu peran ini, sudah disaring hak akses; grup kosong tidak ada. */
export function navGroupsFor(role: Role, permissions: readonly string[] | undefined, ctx: NavContext): NavGroup[] {
  const available = new Map(modulesFor(role, permissions).map((entry) => [entry.key, entry] as const));
  const groups = SPECS[role].flatMap((spec) => { const group = buildGroup(spec, role, available, ctx); return group ? [group] : []; });
  return [HOME_GROUP, ...groups];
}

/** Grup terbuka bila tidak bisa dilipat, berisi halaman aktif, atau (tersimpan / bawaan). */
export function isGroupOpen(group: NavGroup, currentKey: string, stored: Readonly<Record<string, boolean>>): boolean {
  if (!group.collapsible) return true;
  if (group.items.some((item) => item.key === currentKey)) return true;
  return stored[group.id] ?? group.defaultOpen;
}

/** Kata kunci (sudah dinormalkan) -> kunci modul; membantu "Cari menu" menemukan istilah sehari-hari. */
export const SEARCH_SYNONYMS: Readonly<Record<string, readonly string[]>> = {
  absen: ["attendance", "my-attendance"], absensi: ["attendance", "my-attendance"], presensi: ["attendance", "my-attendance"], hadir: ["attendance", "my-attendance"],
  spp: ["billing", "my-billing", "spp-analytics"], bayar: ["billing", "my-billing", "spp-analytics"], pembayaran: ["billing", "my-billing", "spp-analytics"], tagihan: ["billing", "my-billing", "spp-analytics"],
  guru: ["school-admins"], "wali kelas": ["school-admins"], admin: ["school-admins"],
  tema: ["school-theme"], logo: ["school-theme"], warna: ["school-theme"], identitas: ["school-theme"],
  audit: ["audit", "platform-audit"], log: ["audit", "platform-audit"],
  libur: ["calendar", "my-calendar", "national-calendar"],
  nilai: ["reports", "my-reports"],
  iklan: ["ad-review", "campaigns"],
  "top-up": ["topups", "balance"], topup: ["topups", "balance"], saldo: ["topups", "balance"],
  izin: ["my-leave", "attendance"], sakit: ["my-leave", "attendance"],
  murid: ["students"], siswa: ["students"],
  kelas: ["academics"], mapel: ["academics"], semester: ["academics"], "tahun ajaran": ["academics"],
  "kata sandi": ["security"], password: ["security"], sesi: ["security"],
};

/** Huruf kecil, tanpa diakritik, spasi dirapatkan. */
export function normalizeQuery(query: string): string {
  return query.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
}

const SCORE_LABEL_PREFIX = 3;
const SCORE_WORD_PREFIX = 2;
const SCORE_SYNONYM = 2;
const SCORE_CONTAINS = 1;
const DEFAULT_SEARCH_LIMIT = 8;

function synonymMatches(query: string, key: string): boolean {
  return Object.entries(SEARCH_SYNONYMS).some(([word, keys]) => keys.includes(key) && (word === query || word.startsWith(query)));
}

function scoreItem(query: string, item: NavItem): number {
  const label = normalizeQuery(item.label);
  if (label.startsWith(query)) return SCORE_LABEL_PREFIX;
  if (label.split(/[^a-z0-9]+/).some((word) => word.startsWith(query))) return SCORE_WORD_PREFIX;
  if (synonymMatches(query, item.key)) return SCORE_SYNONYM;
  return label.includes(query) || normalizeQuery(item.description).includes(query) ? SCORE_CONTAINS : 0;
}

/** Cari item menu: skor tertinggi dulu, seri mengikuti urutan menu; kueri kosong = tidak ada hasil. */
export function searchModules(query: string, groups: readonly NavGroup[], limit = DEFAULT_SEARCH_LIMIT): NavItem[] {
  const q = normalizeQuery(query);
  if (!q) return [];
  const seen = new Set<string>();
  const scored = groups.flatMap((group) => group.items).filter((item) => !seen.has(item.key) && !!seen.add(item.key))
    .map((item, order) => ({ item, order, score: scoreItem(q, item) }))
    .filter((entry) => entry.score > 0);
  return scored.sort((a, b) => b.score - a.score || a.order - b.order).slice(0, Math.max(0, limit)).map((entry) => entry.item);
}
