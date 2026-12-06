import assert from "node:assert/strict";
import { test } from "node:test";
import {
  APPEARANCE_STORAGE_KEY,
  DEFAULT_IDENTITY,
  DENSITIES,
  DISPLAY_NAME_MAX,
  DISPLAY_NAME_MIN,
  EMPTY_STORED_IDENTITY,
  FONT_PAIRS,
  LOGO_PATH_PATTERN,
  PUBLIC_LOGO_SIZES,
  RESERVED_PUBLIC_NPSN,
  SCHOOL_NPSN_PATTERN,
  SHAPES,
  SHORT_NAME_MAX,
  SHORT_NAME_MIN,
  TAGLINE_MAX,
  THEME_VARIABLE_NAMES,
  buildAppearance,
  defaultShortName,
  identityAttributes,
  identityVariables,
  isDensity,
  isFontPair,
  isPublicNpsn,
  isShape,
  monogram,
  normalizeDisplayName,
  normalizeShortName,
  normalizeTagline,
  parseAppearance,
  primaryClash,
  resolveIdentity,
  sameStoredIdentity,
  schoolLoginPath,
  schoolLogoUrl,
  serializeAppearance,
  type Appearance,
  type StoredIdentity,
} from "./identity-rules";
import { DEFAULT_THEME, themeVariables } from "./theme-rules";

const letters = (n: number): string => "a".repeat(n);

test("konstanta enum & batas persis", () => {
  assert.deepEqual([...SHAPES], ["tegas", "seimbang", "bulat"]);
  assert.deepEqual([...DENSITIES], ["lega", "ringkas"]);
  assert.deepEqual([...FONT_PAIRS], ["modern", "ramah", "jelas", "klasik", "teknik"]);
  assert.deepEqual([DISPLAY_NAME_MIN, DISPLAY_NAME_MAX, SHORT_NAME_MIN, SHORT_NAME_MAX, TAGLINE_MAX], [2, 60, 2, 24, 100]);
  assert.deepEqual([...PUBLIC_LOGO_SIZES], [128, 256, 512]);
  assert.equal(APPEARANCE_STORAGE_KEY, "studenthub_identity");
  assert.deepEqual(DEFAULT_IDENTITY, { shape: "seimbang", density: "lega", fontPair: "modern" });
  assert.deepEqual(EMPTY_STORED_IDENTITY, { displayName: null, shortName: null, tagline: null, shape: null, density: null, fontPair: null });
  assert.deepEqual([...THEME_VARIABLE_NAMES], Object.keys(themeVariables(DEFAULT_THEME)));
});

test("penjaga enum", () => {
  assert.ok(isShape("tegas") && !isShape("kotak") && !isShape(1));
  assert.ok(isDensity("ringkas") && !isDensity("padat"));
  assert.ok(isFontPair("klasik") && !isFontPair(undefined));
});

test("resolveIdentity: bawaan dari nama resmi", () => {
  assert.deepEqual(resolveIdentity(null, "SMA Negeri 1 Bandung"), {
    displayName: "SMA Negeri 1 Bandung",
    shortName: "SMA Negeri 1 Bandung",
    tagline: null,
    shape: "seimbang",
    density: "lega",
    fontPair: "modern",
  });
});

test("resolveIdentity: enum tak dikenal -> bawaan; nama tersimpan tak sah -> nama resmi", () => {
  const r = resolveIdentity({ shape: "kotak", displayName: " X ", shortName: "S", tagline: "a\nb" }, "SMP Harapan");
  assert.equal(r.shape, "seimbang");
  assert.equal(r.displayName, "SMP Harapan");
  assert.equal(r.shortName, "SMP Harapan");
  assert.equal(r.tagline, null);
});

test("resolveIdentity: nilai tersimpan yang sah dipakai", () => {
  const r = resolveIdentity(
    { displayName: "SMAN 1 Bandung", shortName: "SMANSA", tagline: "Unggul", shape: "bulat", density: "ringkas", fontPair: "ramah" },
    "SMA Negeri 1 Bandung",
  );
  assert.deepEqual(r, { displayName: "SMAN 1 Bandung", shortName: "SMANSA", tagline: "Unggul", shape: "bulat", density: "ringkas", fontPair: "ramah" });
});

test("defaultShortName", () => {
  assert.equal(defaultShortName("SMP Islam Terpadu Harapan Bangsa Depok"), "SMP Islam Terpadu…");
  assert.equal(defaultShortName(letters(30)), `${letters(23)}…`);
  assert.equal(defaultShortName("  SMAN   1  "), "SMAN 1");
  assert.equal(defaultShortName(letters(24)), letters(24));
});

test("normalizeDisplayName", () => {
  assert.equal(normalizeDisplayName("  SMAN   1 "), "SMAN 1");
  assert.equal(normalizeDisplayName("A"), null);
  assert.equal(normalizeDisplayName(letters(60)), letters(60));
  assert.equal(normalizeDisplayName(letters(61)), null);
  assert.equal(normalizeDisplayName("<b>x</b>"), null);
  assert.equal(normalizeDisplayName("a\u0007b"), null);
  assert.equal(normalizeDisplayName("baris\nbaru"), null);
});

test("normalizeShortName: 24 sah, 25 tidak", () => {
  assert.equal(normalizeShortName(letters(24)), letters(24));
  assert.equal(normalizeShortName(letters(25)), null);
  assert.equal(normalizeShortName("x"), null);
  assert.equal(normalizeShortName("a>b"), null);
});

test("normalizeTagline", () => {
  assert.deepEqual(normalizeTagline("Unggul\nBerkarakter"), { ok: false });
  assert.deepEqual(normalizeTagline("Unggul\rBerkarakter"), { ok: false });
  assert.deepEqual(normalizeTagline("   "), { ok: true, value: null });
  assert.deepEqual(normalizeTagline(letters(100)), { ok: true, value: letters(100) });
  assert.deepEqual(normalizeTagline(letters(101)), { ok: false });
  assert.deepEqual(normalizeTagline("<i>x"), { ok: false });
  assert.deepEqual(normalizeTagline("  Unggul   dan  hebat "), { ok: true, value: "Unggul dan hebat" });
});

test("monogram", () => {
  assert.equal(monogram("SMA Negeri 1 Bandung"), "SN");
  assert.equal(monogram("SMAN 1 Depok"), "S1");
  assert.equal(monogram("Al-Azhar"), "AL");
  assert.equal(monogram("  "), "S");
  assert.equal(monogram("Sekolah Ñandú"), "SÑ");
  assert.equal(monogram("A"), "A");
});

test("identityAttributes & identityVariables", () => {
  assert.deepEqual(identityAttributes({ shape: "tegas", density: "ringkas", fontPair: "teknik" }), {
    "data-shape": "tegas",
    "data-density": "ringkas",
    "data-font": "teknik",
  });
  assert.deepEqual(identityVariables(DEFAULT_THEME), themeVariables(DEFAULT_THEME));
});

test("schoolLogoUrl & schoolLoginPath", () => {
  assert.equal(schoolLogoUrl("abc", new Date(5)), "/api/v1/public/schools/abc/logo?v=5");
  assert.equal(schoolLogoUrl("abc", null), null);
  assert.equal(schoolLoginPath("20219183"), "/s/20219183");
  assert.equal(schoolLoginPath("123"), null);
  assert.equal(schoolLoginPath(null), null);
  assert.ok(SCHOOL_NPSN_PATTERN.test("00000000") && !SCHOOL_NPSN_PATTERN.test("abc"));
  assert.ok(LOGO_PATH_PATTERN.test("/api/v1/public/schools/cm1x/logo?v=5") && !LOGO_PATH_PATTERN.test("javascript:alert(1)"));
});

const sample = (): Appearance =>
  buildAppearance({
    colors: DEFAULT_THEME,
    identity: resolveIdentity({ shape: "bulat" }, "SMA Negeri 1 Bandung dan Sekitarnya Raya"),
    logoUrl: "/api/v1/public/schools/abc/logo?v=5",
    loginPath: "/s/20219183",
  });

test("buildAppearance: name = shortName, vars dari tema", () => {
  const a = sample();
  assert.equal(a.v, 1);
  assert.equal(a.shape, "bulat");
  assert.equal(a.font, "modern");
  assert.ok(a.name.length <= 24);
  assert.deepEqual(a.vars, themeVariables(DEFAULT_THEME));
});

test("round-trip serialize/parse", () => {
  const a = sample();
  assert.deepEqual(parseAppearance(serializeAppearance(a)), a);
  const noLogo = buildAppearance({ colors: DEFAULT_THEME, identity: resolveIdentity(null, "SMAN 1"), logoUrl: null, loginPath: null });
  assert.deepEqual(parseAppearance(serializeAppearance(noLogo)), noLogo);
});

function tampered(change: (o: Record<string, unknown>) => void): string {
  const o = JSON.parse(serializeAppearance(sample())) as Record<string, unknown>;
  change(o);
  return JSON.stringify(o);
}

test("parseAppearance gagal tertutup", () => {
  const firstVar = THEME_VARIABLE_NAMES[0]!;
  assert.equal(parseAppearance(null), null);
  assert.equal(parseAppearance("{rusak"), null);
  assert.equal(parseAppearance(tampered((o) => { o.v = 2; })), null);
  assert.equal(parseAppearance(tampered((o) => { o.shape = "kotak"; })), null);
  assert.equal(parseAppearance(tampered((o) => { (o.vars as Record<string, string>)["--x;color:red"] = "#000000"; })), null);
  assert.equal(parseAppearance(tampered((o) => { (o.vars as Record<string, string>)[firstVar] = "red"; })), null);
  assert.equal(parseAppearance(tampered((o) => { delete (o.vars as Record<string, string>)[firstVar]; })), null);
  assert.equal(parseAppearance(tampered((o) => { o.logo = "javascript:alert(1)"; })), null);
  assert.equal(parseAppearance(tampered((o) => { o.name = letters(61); })), null);
  assert.equal(parseAppearance(tampered((o) => { o.name = ""; })), null);
  assert.equal(parseAppearance(tampered((o) => { o.loginPath = "/s/12"; })), null);
});

test("teks identitas menolak kontrol C0/C1, bidi, lebar nol, dan <>", () => {
  const bad = ["Sekolah\u202EX", "Sekolah\u200BX", "Sekolah\u0085X", "Sekolah\u2066X", "Sekolah\uFEFFX", "Sekolah\nX", "<b>Sekolah</b>"];
  for (const value of bad) {
    assert.equal(normalizeDisplayName(value), null, JSON.stringify(value));
    assert.equal(normalizeShortName(value.slice(0, 20)), null, JSON.stringify(value));
    assert.deepEqual(normalizeTagline(value), { ok: false }, JSON.stringify(value));
    assert.equal(parseAppearance(tampered((o) => { o.name = value; })), null, JSON.stringify(value));
  }
});

test("isPublicNpsn: 8 digit kecuali NPSN demo cadangan", () => {
  assert.equal(RESERVED_PUBLIC_NPSN, "00000000");
  assert.equal(isPublicNpsn("20219123"), true);
  assert.equal(isPublicNpsn("00000000"), false);
  assert.equal(isPublicNpsn("0000000"), false);
  assert.equal(isPublicNpsn("abcdefgh"), false);
});

test("primaryClash", () => {
  for (const hex of ["#b91c1c", "#dc2626", "#ef4444", "#7f1d1d"]) assert.equal(primaryClash(hex), true, hex);
  for (const hex of ["#1d4ed8", "#c2410c", "#fecaca", "#64748b", "merah"]) assert.equal(primaryClash(hex), false, hex);
});

test("sameStoredIdentity membedakan setiap kolom", () => {
  const base: StoredIdentity = { displayName: "a", shortName: "b", tagline: "c", shape: "tegas", density: "lega", fontPair: "modern" };
  assert.equal(sameStoredIdentity(base, { ...base }), true);
  for (const key of Object.keys(base) as (keyof StoredIdentity)[]) {
    assert.equal(sameStoredIdentity(base, { ...base, [key]: "zzz" }), false, key);
    assert.equal(sameStoredIdentity(base, { ...base, [key]: null }), false, key);
  }
});
