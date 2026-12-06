import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_THEME, THEME_PRESETS } from "@/lib/schools/theme-rules";
import {
  LOGO_MAX_BYTES,
  colorsChanged,
  draftFromDto,
  identityBody,
  identityChanged,
  identityFieldErrors,
  logoFileProblem,
  presetKeyOf,
  previewIdentity,
  resetBody,
  type IdentityDraft,
} from "./identity-editor-rules";

const SCHOOL = "SMA Negeri 1 Bandung";
const dto = { displayName: SCHOOL, shortName: SCHOOL, tagline: null, shape: "seimbang", density: "lega", fontPair: "modern" } as const;
const base = (): IdentityDraft => draftFromDto(dto, DEFAULT_THEME);

test("draftFromDto: tagline null menjadi string kosong dan warna ikut dibawa", () => {
  const draft = base();
  assert.equal(draft.tagline, "");
  assert.equal(draft.displayName, SCHOOL);
  assert.deepEqual(draft.colors, DEFAULT_THEME);
});

test("identityBody: nilai sama dengan bawaan dikirim sebagai null", () => {
  assert.deepEqual(identityBody(base(), SCHOOL), {
    displayName: null, shortName: null, tagline: null, shape: "seimbang", density: "lega", fontPair: "modern",
  });
});

test("identityBody: nilai khusus dikirim dirapikan; tagline kosong menjadi null", () => {
  const draft: IdentityDraft = { ...base(), displayName: "  SMAN   1 Bandung ", shortName: "SMANSA", tagline: " Unggul ", shape: "bulat", density: "ringkas", fontPair: "klasik" };
  assert.deepEqual(identityBody(draft, SCHOOL), {
    displayName: "SMAN 1 Bandung", shortName: "SMANSA", tagline: "Unggul", shape: "bulat", density: "ringkas", fontPair: "klasik",
  });
  assert.equal(identityBody({ ...base(), tagline: "   " }, SCHOOL).tagline, null);
});

test("identityBody: nama singkat bawaan mengikuti nama tampilan yang sedang dipakai", () => {
  const draft: IdentityDraft = { ...base(), displayName: "SMAN 1 Bandung", shortName: "SMAN 1 Bandung" };
  assert.equal(identityBody(draft, SCHOOL).shortName, null);
  assert.equal(identityBody({ ...draft, displayName: "", shortName: "" }, SCHOOL).displayName, null);
  assert.equal(identityBody({ ...draft, displayName: "", shortName: "" }, SCHOOL).shortName, null);
});

test("identityBody: nama singkat bawaan dari nama resmi panjang dipotong seperti server", () => {
  const long = "SMP Islam Terpadu Harapan Bangsa Depok";
  const draft = draftFromDto({ ...dto, displayName: long, shortName: "SMP Islam Terpadu…" }, DEFAULT_THEME);
  const body = identityBody(draft, long);
  assert.equal(body.displayName, null);
  assert.equal(body.shortName, null);
});

test("identityChanged: spasi ekstra tidak dihitung, kolom lain dihitung; warna dipisah", () => {
  const a = base();
  assert.equal(identityChanged(a, { ...a, displayName: ` ${SCHOOL}  ` }), false);
  assert.equal(identityChanged(a, { ...a, tagline: "x" }), true);
  assert.equal(identityChanged(a, { ...a, shape: "bulat" }), true);
  assert.equal(identityChanged(a, { ...a, density: "ringkas" }), true);
  assert.equal(identityChanged(a, { ...a, fontPair: "teknik" }), true);
  assert.equal(identityChanged(a, { ...a, colors: { ...DEFAULT_THEME, primaryColor: "#15803d" } }), false);
  assert.equal(colorsChanged(a, { ...a, colors: { ...DEFAULT_THEME, primaryColor: "#15803d" } }), true);
  assert.equal(colorsChanged(a, { ...a, shape: "bulat" }), false);
});

test("identityFieldErrors: pesan sama dengan server; kosong dianggap bawaan", () => {
  assert.deepEqual(identityFieldErrors(base()), {});
  assert.deepEqual(identityFieldErrors({ ...base(), displayName: "", shortName: "", tagline: "" }), {});
  assert.equal(identityFieldErrors({ ...base(), displayName: "A" }).displayName, "Nama tampilan 2–60 karakter, satu baris, tanpa tanda < >.");
  assert.equal(identityFieldErrors({ ...base(), displayName: "<b>x</b>" }).displayName, "Nama tampilan 2–60 karakter, satu baris, tanpa tanda < >.");
  assert.equal(identityFieldErrors({ ...base(), shortName: "x".repeat(25) }).shortName, "Nama singkat 2–24 karakter, satu baris, tanpa tanda < >.");
  assert.equal(identityFieldErrors({ ...base(), tagline: "x".repeat(101) }).tagline, "Tagline maksimal 100 karakter dan satu baris.");
  assert.equal(identityFieldErrors({ ...base(), tagline: "a\nb" }).tagline, "Tagline maksimal 100 karakter dan satu baris.");
});

test("logoFileProblem: tipe dan ukuran", () => {
  assert.equal(logoFileProblem({ type: "image/png", size: 1000 }), null);
  assert.equal(logoFileProblem({ type: "image/jpeg", size: LOGO_MAX_BYTES }), null);
  assert.equal(logoFileProblem({ type: "image/webp", size: 10 }), null);
  assert.equal(logoFileProblem({ type: "image/gif", size: 10 }), "Logo harus berupa gambar JPEG, PNG, atau WebP.");
  assert.equal(logoFileProblem({ type: "", size: 10 }), "Logo harus berupa gambar JPEG, PNG, atau WebP.");
  assert.equal(logoFileProblem({ type: "image/png", size: LOGO_MAX_BYTES + 1 }), "Ukuran logo maksimal 2 MB.");
});

test("presetKeyOf & resetBody", () => {
  assert.equal(presetKeyOf(THEME_PRESETS[1]!.colors), "madani");
  assert.equal(presetKeyOf({ ...DEFAULT_THEME, primaryColor: "#123456" }), null);
  assert.deepEqual(resetBody(), { displayName: null, shortName: null, tagline: null, shape: "seimbang", density: "lega", fontPair: "modern" });
});

test("previewIdentity: nilai tak sah jatuh ke nama resmi sehingga pratinjau tidak rusak", () => {
  const preview = previewIdentity({ ...base(), displayName: "A", shortName: "", tagline: "a\nb" }, SCHOOL);
  assert.equal(preview.displayName, SCHOOL);
  assert.equal(preview.tagline, null);
  const custom = previewIdentity({ ...base(), displayName: "SMANSA Bandung", shortName: "", tagline: "Unggul" }, SCHOOL);
  assert.equal(custom.displayName, "SMANSA Bandung");
  assert.equal(custom.shortName, "SMANSA Bandung");
  assert.equal(custom.tagline, "Unggul");
});

test("draftFromDto: nama singkat turunan bawaan menjadi kosong (tidak membeku)", () => {
  assert.equal(draftFromDto(dto, DEFAULT_THEME).shortName, "");
  assert.equal(draftFromDto({ ...dto, shortName: "SMANSA" }, DEFAULT_THEME).shortName, "SMANSA");
});

test("identityBody: mengubah nama tampilan tanpa menyentuh nama singkat mengirim null (mengikuti)", () => {
  const draft: IdentityDraft = { ...draftFromDto(dto, DEFAULT_THEME), displayName: "SMANSA Bandung" };
  assert.equal(identityBody(draft, SCHOOL).shortName, null);
});
