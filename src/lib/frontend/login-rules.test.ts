import { test } from "node:test";
import assert from "node:assert/strict";
import { identifierHint, identifierKind, isSchoolLoginPath, normalizeIdentifier } from "./login-rules";

test("normalizeIdentifier: angka/spasi/tanda hubung/titik dirapatkan; selain itu hanya trim", () => {
  assert.equal(normalizeIdentifier(" 0012 3456 78 "), "0012345678");
  assert.equal(normalizeIdentifier("2021-9183"), "20219183");
  assert.equal(normalizeIdentifier("2021.9183"), "20219183");
  assert.equal(normalizeIdentifier("Admin@Sekolah.id"), "Admin@Sekolah.id");
  assert.equal(normalizeIdentifier("  budi santoso "), "budi santoso");
  assert.equal(normalizeIdentifier("   "), "");
  assert.equal(normalizeIdentifier(""), "");
});

test("identifierKind: kosong, nisn, npsn, email, digits, text", () => {
  assert.equal(identifierKind(" 0012 3456 78 "), "nisn");
  assert.equal(identifierKind("2021-9183"), "npsn");
  assert.equal(identifierKind("Admin@Sekolah.id"), "email");
  assert.equal(identifierKind("12345"), "digits");
  assert.equal(identifierKind("budi"), "text");
  assert.equal(identifierKind(""), "empty");
  assert.equal(identifierKind("   "), "empty");
  assert.equal(identifierKind("123456789"), "digits");
});

test("identifierHint: teks persis per jenis", () => {
  assert.equal(identifierHint("nisn"), "Masuk sebagai siswa (NISN).");
  assert.equal(identifierHint("npsn"), "Masuk sebagai admin sekolah (NPSN).");
  assert.equal(identifierHint("email"), "Masuk dengan email.");
  assert.equal(identifierHint("digits"), "NISN 10 digit, NPSN 8 digit.");
  assert.equal(identifierHint("empty"), null);
  assert.equal(identifierHint("text"), null);
});

test("isSchoolLoginPath: hanya /s/<8 digit>", () => {
  assert.equal(isSchoolLoginPath("/s/20219183"), true);
  assert.equal(isSchoolLoginPath("/s/123"), false);
  assert.equal(isSchoolLoginPath("/hub"), false);
  assert.equal(isSchoolLoginPath("/s/20219183/x"), false);
  assert.equal(isSchoolLoginPath("/s/20219183/"), false);
  assert.equal(isSchoolLoginPath("/s/2021918a"), false);
});
