/**
 * Identitas tampilan sekolah (rombak UI 2026-12): GET/PUT /school/identity, unggah/hapus logo, logo publik berversi,
 * audit & no-op, matriks peran (admin utama saja), validasi, dan `school.identity` + `school.loginPath` di /auth/me.
 */
import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { GET as publicLogoRoute } from "@/app/api/v1/public/schools/[ref]/logo/route";
import { GET as getIdentity, PUT as putIdentityRoute } from "@/app/api/v1/school/identity/route";
import { DELETE as deleteLogo, POST as uploadLogoRoute } from "@/app/api/v1/school/identity/logo/route";
import { resetAllLimiters } from "@/lib/http/rate-limits";
import { resolveIdentity } from "@/lib/schools/identity-rules";
import { callMultipart } from "../ads/fixtures";
import { me } from "../auth/helpers";
import { disconnect, prisma } from "../helpers/db";
import { createSchool, createSchoolAdmin, createStudent } from "../helpers/factories";
import { callRoute, type Envelope } from "../helpers/request";
import { actor, uniqNpsn, setupTwoSchools, type Actor, type TwoSchools } from "./fixtures";

interface IdentityBody {
  schoolId: string;
  schoolName: string;
  npsn: string | null;
  displayName: string;
  shortName: string;
  tagline: string | null;
  shape: string;
  density: string;
  fontPair: string;
  isCustom: boolean;
  logoUrl: string | null;
  logoUpdatedAt: string | null;
  loginPath: string | null;
  updatedAt: string | null;
}

const INPUT = { displayName: "SMAN 1 Bandung", shortName: "SMANSA", tagline: "Unggul dan berkarakter", shape: "bulat", density: "ringkas", fontPair: "ramah" };
const DEFAULT_INPUT = { displayName: null, shortName: null, tagline: null, shape: "seimbang", density: "lega", fontPair: "modern" };

let fx: TwoSchools;

before(async () => {
  resetAllLimiters();
  fx = await setupTwoSchools();
});
after(disconnect);

const url = (query = "") => `/api/v1/school/identity${query}`;
const read = (token: string, query = "") => callRoute<Envelope<IdentityBody>>(getIdentity, { method: "GET", url: url(query), bearer: token });
const put = (token: string, json: unknown, query = "") => callRoute<Envelope<IdentityBody>>(putIdentityRoute, { method: "PUT", url: url(query), bearer: token, json });
const removeLogo = (token: string, query = "") => callRoute<Envelope<IdentityBody>>(deleteLogo, { method: "DELETE", url: `/api/v1/school/identity/logo${query}`, bearer: token });
const auditCount = (schoolId: string, action: string) => prisma.auditLog.count({ where: { entityId: schoolId, action } });

/** Sekolah baru ber-NPSN dengan admin utama (primarySchoolId = sekolahnya) & admin tambahan. */
async function freshSchool(): Promise<{ schoolId: string; npsn: string; primary: Actor; extra: Actor }> {
  const npsn = uniqNpsn();
  const school = await createSchool({ data: { npsn } });
  const primaryUser = await prisma.user.update({ where: { id: (await createSchoolAdmin(school.id)).id }, data: { primarySchoolId: school.id } });
  return { schoolId: school.id, npsn, primary: await actor(primaryUser), extra: await actor(await createSchoolAdmin(school.id)) };
}

const png = (width: number, height: number, color = { r: 20, g: 120, b: 220 }) =>
  sharp({ create: { width, height, channels: 3, background: color } }).png().toBuffer();

async function upload(token: string, width: number, height: number, color?: { r: number; g: number; b: number }, query = "") {
  const form = new FormData();
  form.set("file", new Blob([new Uint8Array(await png(width, height, color))], { type: "image/png" }), "logo.png");
  return callMultipart<Envelope<IdentityBody>>(uploadLogoRoute, { url: `/api/v1/school/identity/logo${query}`, form, bearer: token });
}

const publicLogo = (schoolId: string, query: string) =>
  callRoute<Envelope>(publicLogoRoute, { method: "GET", url: `/api/v1/public/schools/${schoolId}/logo${query}`, params: { ref: schoolId } });

describe("GET /school/identity", () => {
  test("sekolah baru: identitas bawaan dari nama resmi, bukan kustom, tanpa logo", async () => {
    const { schoolId, npsn, primary } = await freshSchool();
    const res = await read(primary.token);
    assert.equal(res.status, 200);
    const name = (await prisma.school.findUniqueOrThrow({ where: { id: schoolId } })).name;
    const expected = resolveIdentity(null, name);
    assert.deepEqual(res.body?.data, {
      schoolId,
      schoolName: name,
      npsn,
      ...expected,
      isCustom: false,
      logoUrl: null,
      logoUpdatedAt: null,
      loginPath: `/s/${npsn}`,
      updatedAt: null,
    });
  });

  test("super admin tanpa schoolId ditolak 400; id tak dikenal 404 SCHOOL_NOT_FOUND; dengan id sah 200", async () => {
    const noId = await read(fx.sa.token);
    assert.equal(noId.status, 400);
    assert.equal(noId.body?.error?.code, "SCHOOL_ID_REQUIRED");
    const unknown = await read(fx.sa.token, "?schoolId=tidak-ada");
    assert.equal(unknown.status, 404);
    assert.equal(unknown.body?.error?.code, "SCHOOL_NOT_FOUND");
    const ok = await read(fx.sa.token, `?schoolId=${fx.schoolA.id}`);
    assert.equal(ok.status, 200);
    assert.equal(ok.body?.data.schoolId, fx.schoolA.id);
  });

  test("admin sekolah A ke sekolah B -> 403 SCOPE_MISMATCH; siswa & sponsor 403", async () => {
    const cross = await read(fx.adminA.token, `?schoolId=${fx.schoolB.id}`);
    assert.equal(cross.status, 403);
    assert.equal(cross.body?.error?.code, "SCOPE_MISMATCH");
    assert.equal((await read(fx.student.token)).status, 403);
    assert.equal((await read(fx.sponsor.token)).status, 403);
    assert.equal((await callRoute<Envelope>(getIdentity, { method: "GET", url: url() })).status, 401);
  });
});

describe("PUT /school/identity", () => {
  test("admin utama menyimpan + tepat 1 audit; PUT sama -> tanpa audit baru; admin tambahan & siswa 403", async () => {
    const { schoolId, primary, extra } = await freshSchool();
    const res = await put(primary.token, INPUT);
    assert.equal(res.status, 200, JSON.stringify(res.body?.error));
    const data = res.body!.data;
    assert.deepEqual([data.displayName, data.shortName, data.tagline, data.shape, data.density, data.fontPair, data.isCustom], [
      "SMAN 1 Bandung", "SMANSA", "Unggul dan berkarakter", "bulat", "ringkas", "ramah", true,
    ]);
    assert.ok(data.updatedAt);
    assert.equal(await auditCount(schoolId, "school.identity_update"), 1);
    const audit = await prisma.auditLog.findFirstOrThrow({ where: { entityId: schoolId, action: "school.identity_update" } });
    assert.equal(audit.actorId, primary.user.id);
    assert.equal(audit.entityType, "SchoolIdentity");
    assert.deepEqual(audit.after, { ...INPUT });
    assert.deepEqual(audit.before, { displayName: null, shortName: null, tagline: null, shape: null, density: null, fontPair: null });

    const again = await put(primary.token, { ...INPUT, displayName: "  SMAN   1 Bandung " });
    assert.equal(again.status, 200);
    assert.equal(await auditCount(schoolId, "school.identity_update"), 1);
    assert.equal(again.body?.data.updatedAt, data.updatedAt);

    const forbidden = await put(extra.token, DEFAULT_INPUT);
    assert.equal(forbidden.status, 403);
    assert.equal(forbidden.body?.error?.code, "PRIMARY_ADMIN_ONLY");
    assert.equal((await put(fx.student.token, INPUT)).status, 403);
    assert.equal((await read(extra.token)).status, 200, "admin tambahan tetap boleh membaca");
  });

  test("nilai bawaan (null) kembali ke nama resmi; super admin boleh mengubah sekolah mana pun", async () => {
    const { schoolId, primary } = await freshSchool();
    await put(primary.token, INPUT);
    const reset = await put(primary.token, DEFAULT_INPUT);
    assert.equal(reset.status, 200);
    const name = (await prisma.school.findUniqueOrThrow({ where: { id: schoolId } })).name;
    assert.equal(reset.body?.data.displayName, name);
    assert.equal(reset.body?.data.tagline, null);
    assert.equal(await auditCount(schoolId, "school.identity_update"), 2);
    const bySa = await put(fx.sa.token, { ...INPUT, shape: "tegas" }, `?schoolId=${schoolId}`);
    assert.equal(bySa.status, 200);
    assert.equal(bySa.body?.data.shape, "tegas");
  });

  test("validasi: nama 1 huruf, shape tak dikenal, kunci asing/kurang, tagline baris baru -> 400, data tetap", async () => {
    const { schoolId, primary } = await freshSchool();
    const { fontPair: _omitted, ...missingFont } = INPUT;
    const bodies: unknown[] = [
      { ...INPUT, displayName: "A" },
      { ...INPUT, displayName: "x".repeat(61) },
      { ...INPUT, displayName: "<b>x</b>" },
      { ...INPUT, shortName: "x".repeat(25) },
      { ...INPUT, shape: "kotak" },
      { ...INPUT, density: "padat" },
      { ...INPUT, fontPair: "comic" },
      { ...INPUT, tagline: "Unggul\nBerkarakter" },
      { ...INPUT, tagline: "x".repeat(101) },
      { ...INPUT, warna: "merah" },
      missingFont,
      {},
    ];
    for (const body of bodies) {
      const res = await put(primary.token, body);
      assert.equal(res.status, 400, JSON.stringify(body));
      assert.equal(res.body?.error?.code, "VALIDATION_FAILED");
    }
    assert.equal(await prisma.schoolIdentity.count({ where: { schoolId } }), 0);
    const nameError = await put(primary.token, { ...INPUT, displayName: "A" });
    assert.equal(nameError.body?.error?.message, "Nama tampilan 2–60 karakter, satu baris, tanpa tanda < >.");
  });
});

describe("logo sekolah", () => {
  test("unggah PNG 128px -> logoUrl berversi; logo publik ukuran 128 immutable bila v cocok, 5 menit bila v lain; size salah 400", async () => {
    const { schoolId, primary } = await freshSchool();
    const res = await upload(primary.token, 128, 128);
    assert.equal(res.status, 200, JSON.stringify(res.body?.error));
    const data = res.body!.data;
    assert.ok(data.logoUrl);
    assert.match(data.logoUrl, new RegExp(`^/api/v1/public/schools/${schoolId}/logo\\?v=\\d+$`));
    assert.ok(data.logoUpdatedAt);
    const version = data.logoUrl.split("v=")[1]!;

    const ok = await publicLogo(schoolId, `?v=${version}&size=128`);
    assert.equal(ok.status, 200);
    assert.equal(ok.headers.get("content-type"), "image/webp");
    assert.equal(ok.headers.get("cache-control"), "public, max-age=31536000, immutable");
    const meta = await sharp(new Uint8Array(await ok.response.arrayBuffer())).metadata();
    assert.deepEqual([meta.width, meta.height, meta.format], [128, 128, "webp"]);

    const stale = await publicLogo(schoolId, `?v=1&size=256`);
    assert.equal(stale.status, 200);
    assert.equal(stale.headers.get("cache-control"), "public, max-age=300");
    const noVersion = await publicLogo(schoolId, "");
    assert.equal(noVersion.headers.get("cache-control"), "public, max-age=300");

    const badSize = await publicLogo(schoolId, `?v=${version}&size=999`);
    assert.equal(badSize.status, 400);
    assert.equal(badSize.body?.error?.code, "VALIDATION_FAILED");
  });

  test("logo 32px -> 422 LOGO_INVALID (tidak tersimpan); admin tambahan 403", async () => {
    const { schoolId, primary, extra } = await freshSchool();
    const small = await upload(primary.token, 32, 32);
    assert.equal(small.status, 422);
    assert.equal(small.body?.error?.code, "LOGO_INVALID");
    assert.equal(await prisma.schoolLogo.count({ where: { schoolId } }), 0);
    const denied = await upload(extra.token, 128, 128);
    assert.equal(denied.status, 403);
    assert.equal(denied.body?.error?.code, "PRIMARY_ADMIN_ONLY");
  });

  test("berkas sama dua kali -> audit sekali & versi tetap; berkas lain -> audit kedua, versi baru", async () => {
    const { schoolId, primary } = await freshSchool();
    const first = await upload(primary.token, 200, 200);
    const second = await upload(primary.token, 200, 200);
    assert.equal(second.status, 200);
    assert.equal(second.body?.data.logoUrl, first.body?.data.logoUrl);
    assert.equal(await auditCount(schoolId, "school.logo_update"), 1);
    const audit = await prisma.auditLog.findFirstOrThrow({ where: { entityId: schoolId, action: "school.logo_update" } });
    const after = audit.after as { hasLogo: boolean; sha256: string; width: number; height: number };
    assert.deepEqual([after.hasLogo, after.sha256.length, after.width, after.height], [true, 64, 200, 200]);
    assert.ok(!JSON.stringify(audit.after).includes("data"), "audit tanpa byte logo");
    await new Promise((r) => setTimeout(r, 5));
    const third = await upload(primary.token, 200, 200, { r: 200, g: 30, b: 30 });
    assert.equal(third.status, 200);
    assert.notEqual(third.body?.data.logoUrl, first.body?.data.logoUrl);
    assert.equal(await auditCount(schoolId, "school.logo_update"), 2);
    assert.equal(await prisma.schoolLogo.count({ where: { schoolId } }), 1);
  });

  test("DELETE -> audit school.logo_remove, logo publik 404 LOGO_NOT_FOUND; DELETE kedua no-op; admin tambahan 403", async () => {
    const { schoolId, primary, extra } = await freshSchool();
    await upload(primary.token, 128, 128);
    assert.equal((await removeLogo(extra.token)).status, 403);
    const res = await removeLogo(primary.token);
    assert.equal(res.status, 200);
    assert.equal(res.body?.data.logoUrl, null);
    assert.equal(res.body?.data.logoUpdatedAt, null);
    assert.equal(await auditCount(schoolId, "school.logo_remove"), 1);
    assert.equal(await prisma.schoolLogo.count({ where: { schoolId } }), 0);
    const gone = await publicLogo(schoolId, "?size=128");
    assert.equal(gone.status, 404);
    assert.equal(gone.body?.error?.code, "LOGO_NOT_FOUND");
    assert.equal((await removeLogo(primary.token)).status, 200);
    assert.equal(await auditCount(schoolId, "school.logo_remove"), 1);
  });

  test("logo sekolah nonaktif & id tak dikenal -> 404 LOGO_NOT_FOUND seragam", async () => {
    const { schoolId, primary } = await freshSchool();
    await upload(primary.token, 128, 128);
    await prisma.school.update({ where: { id: schoolId }, data: { isActive: false } });
    const off = await publicLogo(schoolId, "?size=128");
    const unknown = await publicLogo("tidak-ada", "?size=128");
    assert.deepEqual([off.status, unknown.status], [404, 404]);
    assert.deepEqual([off.body?.error?.code, off.body?.error?.message], [unknown.body?.error?.code, unknown.body?.error?.message]);
  });
});

describe("GET /auth/me memuat identitas", () => {
  test("admin & siswa: school.identity & school.loginPath (bawaan lalu kustom)", async () => {
    const { schoolId, npsn, primary } = await freshSchool();
    const student = await actor((await createStudent(schoolId)).user);
    const before = await me(primary.token);
    const name = (await prisma.school.findUniqueOrThrow({ where: { id: schoolId } })).name;
    const base = resolveIdentity(null, name);
    assert.deepEqual(before.body?.data.school && (before.body.data.school as unknown as { identity: unknown }).identity, { ...base, logoUrl: null });
    assert.equal((before.body?.data.school as unknown as { loginPath: string }).loginPath, `/s/${npsn}`);

    assert.equal((await put(primary.token, INPUT)).status, 200);
    const logo = await upload(primary.token, 128, 128);
    for (const who of [primary, student]) {
      const res = await me(who.token);
      const school = res.body?.data.school as unknown as { identity: Record<string, unknown>; loginPath: string };
      assert.deepEqual(school.identity, {
        displayName: "SMAN 1 Bandung",
        shortName: "SMANSA",
        tagline: "Unggul dan berkarakter",
        shape: "bulat",
        density: "ringkas",
        fontPair: "ramah",
        logoUrl: logo.body?.data.logoUrl,
      });
      assert.equal(school.loginPath, `/s/${npsn}`);
    }
  });

  test("sekolah tanpa NPSN: loginPath null", async () => {
    const res = await me(fx.adminA.token);
    assert.equal((res.body?.data.school as unknown as { loginPath: string | null }).loginPath, fx.schoolA.npsn ? `/s/${fx.schoolA.npsn}` : null);
  });
});
