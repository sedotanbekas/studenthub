/**
 * Endpoint publik sekolah per NPSN (rombak UI 2026-12): field non-sensitif, header cache, 404 seragam (tak ada /
 * nonaktif / format salah), cache dibersihkan saat tema/identitas/sekolah berubah, dan batas laju per IP.
 */
import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { GET as publicSchoolRoute } from "@/app/api/v1/public/schools/[ref]/route";
import { PUT as putIdentityRoute } from "@/app/api/v1/school/identity/route";
import { PUT as putThemeRoute } from "@/app/api/v1/school/theme/route";
import { PATCH as patchPlatformSchool, } from "@/app/api/v1/platform/schools/[id]/route";
import { POST as createSchoolRoute } from "@/app/api/v1/platform/schools/route";
import { POST as reactivateRoute } from "@/app/api/v1/platform/schools/[id]/reactivate/route";
import { POST as deactivateRoute } from "@/app/api/v1/platform/schools/[id]/deactivate/route";
import { RATE_LIMITS, resetAllLimiters } from "@/lib/http/rate-limits";
import { DEFAULT_THEME } from "@/lib/schools/theme-rules";
import { disconnect, prisma } from "../helpers/db";
import { createSchool, createSchoolAdmin } from "../helpers/factories";
import { callRoute, type Envelope } from "../helpers/request";
import { actor, newSchoolBody, setupTwoSchools, uniqNpsn, type Actor, type TwoSchools } from "./fixtures";

interface PublicBody {
  npsn: string;
  displayName: string;
  shortName: string;
  tagline: string | null;
  city: string | null;
  logoUrl: string | null;
  colors: Record<string, string>;
  shape: string;
  density: string;
  fontPair: string;
  loginPath: string;
}

const NEW_THEME = { primaryColor: "#15803d", secondaryColor: "#a16207", bannerColor: "#14532d", animationColor: "#4ade80", logoColor: "#15803d" };
const ALLOWED_KEYS = ["city", "colors", "density", "displayName", "fontPair", "loginPath", "logoUrl", "npsn", "shape", "shortName", "tagline"];

let fx: TwoSchools;

before(async () => {
  resetAllLimiters();
  fx = await setupTwoSchools();
});
after(disconnect);

const getPublic = (ref: string) =>
  callRoute<Envelope<PublicBody>>(publicSchoolRoute, { method: "GET", url: `/api/v1/public/schools/${encodeURIComponent(ref)}`, params: { ref } });

async function freshSchool(): Promise<{ schoolId: string; npsn: string; primary: Actor }> {
  const npsn = uniqNpsn();
  const school = await createSchool({ data: { npsn } });
  const user = await prisma.user.update({ where: { id: (await createSchoolAdmin(school.id)).id }, data: { primarySchoolId: school.id } });
  return { schoolId: school.id, npsn, primary: await actor(user) };
}

describe("GET /public/schools/{ref}", () => {
  test("NPSN sah: 200 tanpa token, header cache publik, hanya field non-sensitif, tema bawaan", async () => {
    const { npsn, schoolId } = await freshSchool();
    const res = await getPublic(npsn);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("cache-control"), "public, max-age=60, stale-while-revalidate=300");
    const data = res.body!.data;
    assert.deepEqual(Object.keys(data).sort(), ALLOWED_KEYS);
    assert.equal(data.npsn, npsn);
    assert.equal(data.city, "Kota Bandung");
    assert.equal(data.loginPath, `/s/${npsn}`);
    assert.equal(data.logoUrl, null);
    assert.deepEqual(data.colors, DEFAULT_THEME);
    assert.deepEqual([data.shape, data.density, data.fontPair, data.tagline], ["seimbang", "lega", "modern", null]);
    const row = await prisma.school.findUniqueOrThrow({ where: { id: schoolId } });
    assert.equal(data.displayName, row.name);
    const text = JSON.stringify(res.body);
    for (const secret of [schoolId, "latitude", "longitude", "bank", "geofence"]) assert.ok(!text.includes(secret), secret);
  });

  test("tidak ada / nonaktif / 'abc' / '00000000' / terlalu panjang -> 404 SCHOOL_NOT_FOUND dengan badan identik", async () => {
    const { schoolId, npsn } = await freshSchool();
    await prisma.school.update({ where: { id: schoolId }, data: { isActive: false } });
    const refs = [npsn, uniqNpsn(), "abc", "00000000", "1234567"];
    const results = await Promise.all(refs.map(getPublic));
    for (const res of results) {
      assert.equal(res.status, 404);
      assert.equal(res.body?.error?.code, "SCHOOL_NOT_FOUND");
      assert.equal(res.body?.error?.message, "Sekolah tidak ditemukan.");
      assert.equal(res.headers.get("cache-control"), "no-store");
    }
    const shapes = new Set(results.map((r) => JSON.stringify({ ...r.body, error: { ...r.body?.error, requestId: null } })));
    assert.equal(shapes.size, 1);
    const tooLong = await getPublic("9".repeat(33));
    assert.equal(tooLong.status, 400);
  });

  test("PUT tema -> GET publik langsung memuat warna baru (cache dibersihkan); PUT identitas & nonaktif/aktif idem", async () => {
    const { schoolId, npsn, primary } = await freshSchool();
    assert.deepEqual((await getPublic(npsn)).body?.data.colors, DEFAULT_THEME);

    const theme = await callRoute<Envelope>(putThemeRoute, { method: "PUT", url: "/api/v1/school/theme", bearer: primary.token, json: NEW_THEME });
    assert.equal(theme.status, 200);
    assert.deepEqual((await getPublic(npsn)).body?.data.colors, NEW_THEME);

    const identity = await callRoute<Envelope>(putIdentityRoute, {
      method: "PUT",
      url: "/api/v1/school/identity",
      bearer: primary.token,
      json: { displayName: "SMA Pilihan", shortName: "Pilihan", tagline: "Maju", shape: "tegas", density: "ringkas", fontPair: "klasik" },
    });
    assert.equal(identity.status, 200);
    const after = (await getPublic(npsn)).body!.data;
    assert.deepEqual([after.displayName, after.shortName, after.tagline, after.shape, after.density, after.fontPair], ["SMA Pilihan", "Pilihan", "Maju", "tegas", "ringkas", "klasik"]);

    const rename = await callRoute<Envelope>(patchPlatformSchool, { method: "PATCH", url: `/api/v1/platform/schools/${schoolId}`, bearer: fx.sa.token, params: { id: schoolId }, json: { name: "SMA Nama Resmi Baru" } });
    assert.equal(rename.status, 200, JSON.stringify(rename.body?.error));
    assert.equal(await prisma.school.findUniqueOrThrow({ where: { id: schoolId } }).then((s) => s.name), "SMA Nama Resmi Baru");

    const off = await callRoute<Envelope>(deactivateRoute, { method: "POST", url: `/api/v1/platform/schools/${schoolId}/deactivate`, bearer: fx.sa.token, params: { id: schoolId }, json: { reason: "uji nonaktif" } });
    assert.equal(off.status, 200, JSON.stringify(off.body?.error));
    assert.equal((await getPublic(npsn)).status, 404, "nonaktif langsung hilang dari cache");
  });

  test("hasil 404 ikut di-cache; sekolah dibuat lewat API resmi (POST /platform/schools) membersihkan cache -> 200", async () => {
    const npsn = uniqNpsn();
    assert.equal((await getPublic(npsn)).status, 404);
    const direct = uniqNpsn();
    await createSchool({ data: { npsn: direct } });
    assert.equal((await getPublic(direct)).status, 200, "disisipkan langsung ke DB tanpa cache lama -> terbaca");
    const created = await callRoute<Envelope<{ id: string }>>(createSchoolRoute, {
      method: "POST",
      url: "/api/v1/platform/schools",
      bearer: fx.sa.token,
      json: newSchoolBody({ npsn }),
    });
    assert.equal(created.status, 201, JSON.stringify(created.body?.error));
    const res = await getPublic(npsn);
    assert.equal(res.status, 200, "404 lama di cache dibersihkan oleh layanan pembuatan sekolah");
    assert.equal(res.body?.data.npsn, npsn);
  });

  test("sekolah ber-NPSN cadangan 00000000 (disisipkan langsung ke DB) -> 404 seragam, identik dengan NPSN tak dikenal", async () => {
    const school = await createSchool({ data: { npsn: "00000000" } });
    try {
      const reserved = await getPublic("00000000");
      const unknown = await getPublic(uniqNpsn());
      assert.equal(reserved.status, 404);
      assert.equal(reserved.body?.error?.code, "SCHOOL_NOT_FOUND");
      const scrub = (r: typeof reserved) => JSON.stringify({ ...r.body, error: { ...r.body?.error, requestId: null } });
      assert.equal(scrub(reserved), scrub(unknown));
    } finally {
      await prisma.school.delete({ where: { id: school.id } });
    }
  });

  test("POST /platform/schools dengan NPSN 00000000 ditolak (NPSN_RESERVED)", async () => {
    const res = await callRoute<Envelope>(createSchoolRoute, {
      method: "POST",
      url: "/api/v1/platform/schools",
      bearer: fx.sa.token,
      json: newSchoolBody({ npsn: "00000000" }),
    });
    assert.ok(res.status >= 400 && res.status < 500, String(res.status));
    assert.ok(JSON.stringify(res.body).includes("NPSN_RESERVED"), JSON.stringify(res.body));
  });

  test("nonaktifkan lalu aktifkan kembali lewat API: 404 lalu 200 langsung (cache dibersihkan saat aktif kembali)", async () => {
    const { schoolId, npsn } = await freshSchool();
    assert.equal((await getPublic(npsn)).status, 200);
    const off = await callRoute<Envelope>(deactivateRoute, { method: "POST", url: `/api/v1/platform/schools/${schoolId}/deactivate`, bearer: fx.sa.token, params: { id: schoolId }, json: { reason: "uji nonaktif" } });
    assert.equal(off.status, 200, JSON.stringify(off.body?.error));
    assert.equal((await getPublic(npsn)).status, 404);
    const on = await callRoute<Envelope>(reactivateRoute, { method: "POST", url: `/api/v1/platform/schools/${schoolId}/reactivate`, bearer: fx.sa.token, params: { id: schoolId } });
    assert.equal(on.status, 200, JSON.stringify(on.body?.error));
    assert.equal((await getPublic(npsn)).status, 200);
  });

  test("batas laju PUBLIC_SCHOOL: melewati limit per IP -> 429 RATE_LIMITED", async () => {
    resetAllLimiters();
    const { limit } = RATE_LIMITS.PUBLIC_SCHOOL;
    for (let i = 0; i < limit; i += 1) assert.equal((await getPublic("abc")).status, 404);
    const blocked = await getPublic("abc");
    assert.equal(blocked.status, 429);
    assert.equal(blocked.body?.error?.code, "RATE_LIMITED");
    resetAllLimiters();
  });
});
