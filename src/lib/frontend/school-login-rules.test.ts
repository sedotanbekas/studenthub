import { test } from "node:test";
import assert from "node:assert/strict";
import { DEMO_PUBLIC_SCHOOL } from "./demo-school";
import { LOGIN_ORIGIN_KEY, forgotPasswordHelp, logoutDestination, originNpsn, parseLoginOrigin, pickSchoolByNpsn, schoolLandingPlan } from "./school-login-rules";
import { RESERVED_PUBLIC_NPSN, isPublicNpsn, parseAppearance, schoolLoginPath, serializeAppearance, buildAppearance, resolveIdentity } from "../schools/identity-rules";
import { resolveTheme } from "../schools/theme-rules";

test("kunci asal masuk persis", () => assert.equal(LOGIN_ORIGIN_KEY, "studenthub_login_origin"));

test("parseLoginOrigin: hanya /s/<8 digit>; selain itu null", () => {
  assert.equal(parseLoginOrigin("/s/20219183"), "/s/20219183");
  for (const bad of [null, "", "/hub", "/s/123", "/s/20219183/x", "https://evil.test/s/20219183", "//evil.test", "/s/2021918a"]) assert.equal(parseLoginOrigin(bad), null, String(bad));
});

test("logoutDestination: asal sah -> asal, selain itu /hub", () => {
  assert.equal(logoutDestination("/s/00000000"), "/s/00000000");
  assert.equal(logoutDestination(null), "/hub");
  assert.equal(logoutDestination("/hub/students"), "/hub");
});

test("originNpsn mengambil NPSN dari asal", () => {
  assert.equal(originNpsn("/s/20219183"), "20219183");
  assert.equal(originNpsn(null), null);
});

test("pickSchoolByNpsn: baris ber-NPSN persis; id/nama dirapikan; tak ada -> null", () => {
  const rows = [{ id: "a", name: "SMA A", npsn: "20219183x" }, { id: "b", name: "  SMA   B ", npsn: "20219183" }, { id: "c", name: "SMA C", npsn: "11111111" }];
  assert.deepEqual(pickSchoolByNpsn(rows, "20219183"), { id: "b", name: "SMA B" });
  assert.equal(pickSchoolByNpsn(rows, "99999999"), null);
  assert.equal(pickSchoolByNpsn("bukan daftar", "20219183"), null);
  assert.equal(pickSchoolByNpsn([{ id: "", name: "x", npsn: "20219183" }], "20219183"), null);
});

test("schoolLandingPlan: SA/Pemda prapilih; staf sekolah lain diberi tahu; sekolah sendiri / tanpa asal tidak", () => {
  const own = { role: "STUDENT", loginPath: "/s/20219183" } as const;
  assert.deepEqual(schoolLandingPlan({ role: "SUPER_ADMIN", loginPath: null }, "/s/20219183"), { kind: "preselect", npsn: "20219183", role: "SUPER_ADMIN" });
  assert.deepEqual(schoolLandingPlan({ role: "REGION_ADMIN", loginPath: null }, "/s/20219183"), { kind: "preselect", npsn: "20219183", role: "REGION_ADMIN" });
  assert.deepEqual(schoolLandingPlan(own, "/s/20219183"), { kind: "none" });
  assert.deepEqual(schoolLandingPlan(own, "/s/11111111"), { kind: "other-school" });
  assert.deepEqual(schoolLandingPlan({ role: "SCHOOL_ADMIN", loginPath: null }, "/s/11111111"), { kind: "other-school" });
  assert.deepEqual(schoolLandingPlan({ role: "SPONSOR", loginPath: null }, "/s/11111111"), { kind: "none" });
  assert.deepEqual(schoolLandingPlan(own, null), { kind: "none" });
});

test("sekolah demo: NPSN cadangan, bukan NPSN publik nyata, jalur masuk /s/00000000, cache tampilan sah", () => {
  assert.equal(DEMO_PUBLIC_SCHOOL.npsn, RESERVED_PUBLIC_NPSN);
  assert.equal(isPublicNpsn(DEMO_PUBLIC_SCHOOL.npsn), false);
  assert.equal(DEMO_PUBLIC_SCHOOL.displayName, "SMA Cendekia Nusantara");
  assert.equal(DEMO_PUBLIC_SCHOOL.loginPath, schoolLoginPath("00000000"));
  const { colors, shape, density, fontPair, shortName, displayName, tagline, logoUrl, loginPath } = DEMO_PUBLIC_SCHOOL;
  const identity = { ...resolveIdentity(null, displayName), shortName, tagline, shape, density, fontPair };
  const appearance = buildAppearance({ colors: resolveTheme(colors), identity, logoUrl, loginPath });
  assert.deepEqual(parseAppearance(serializeAppearance(appearance)), appearance);
});

test("forgotPasswordHelp menyesuaikan jenis akun yang diketik", () => {
  assert.equal(forgotPasswordHelp("empty"), "Lupa kata sandi? Hubungi admin sekolah.");
  assert.equal(forgotPasswordHelp("text"), "Lupa kata sandi? Hubungi admin sekolah.");
  assert.equal(forgotPasswordHelp("nisn"), "Lupa kata sandi? Minta admin sekolah mengatur ulang kata sandimu.");
  assert.equal(forgotPasswordHelp("npsn"), "Lupa kata sandi? Hubungi admin utama sekolah atau tim studenthub.id.");
  assert.equal(forgotPasswordHelp("email"), forgotPasswordHelp("npsn"));
});
