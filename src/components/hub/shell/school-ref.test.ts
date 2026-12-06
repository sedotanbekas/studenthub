import { test } from "node:test";
import assert from "node:assert/strict";
import { SCHOOL_STORAGE_KEY, SCHOOL_SWITCHER_EVENT, parseSchoolRef, schoolOptionsOf, schoolSearchPath, serializeSchoolRef } from "./school-ref";

test("kunci penyimpanan persis", () => assert.equal(SCHOOL_STORAGE_KEY, "studenthub_school"));

test("round-trip {id,name}", () => {
  const ref = { id: "sch_1", name: "SMA Negeri 1" };
  assert.deepEqual(parseSchoolRef(serializeSchoolRef(ref)), ref);
});

test("nilai lama berupa id polos tetap dibaca (name kosong)", () => {
  assert.deepEqual(parseSchoolRef("clx123abc"), { id: "clx123abc", name: "" });
});

test("kosong / null / JSON tidak sah -> null; JSON tanpa id -> null", () => {
  assert.equal(parseSchoolRef(null), null);
  assert.equal(parseSchoolRef(""), null);
  assert.equal(parseSchoolRef("{\"id\":\"\",\"name\":\"x\"}"), null);
  assert.equal(parseSchoolRef("{\"name\":\"x\"}"), null);
  assert.equal(parseSchoolRef("{\"id\":5,\"name\":\"x\"}"), null);
  assert.equal(parseSchoolRef("[1]"), null);
});

test("name bukan string -> dikosongkan; spasi dirapatkan", () => {
  assert.deepEqual(parseSchoolRef("{\"id\":\"a\",\"name\":7}"), { id: "a", name: "" });
  assert.deepEqual(parseSchoolRef("{\"id\":\"a\",\"name\":\"  SMA   2 \"}"), { id: "a", name: "SMA 2" });
});

test("serializeSchoolRef(null) = null", () => assert.equal(serializeSchoolRef(null), null));

test("schoolSearchPath: SA hanya sekolah aktif, Pemda tanpa isActive; q dilewati saat kosong", () => {
  assert.equal(schoolSearchPath("SUPER_ADMIN", ""), "/platform/schools?isActive=true&limit=10");
  assert.equal(schoolSearchPath("SUPER_ADMIN", " SMA  1 "), "/platform/schools?q=SMA+1&isActive=true&limit=10");
  assert.equal(schoolSearchPath("REGION_ADMIN", "2012"), "/region/schools?q=2012&limit=10");
  assert.equal(schoolSearchPath("REGION_ADMIN", "  "), "/region/schools?limit=10");
});

test("schoolOptionsOf: id+nama wajib; detail NPSN · kota (kota objek atau teks)", () => {
  assert.deepEqual(schoolOptionsOf([
    { id: "a", name: "SMA A", npsn: "20123456", city: { code: "1", name: "Bandung" } },
    { id: "b", name: "SMP B", npsn: "20123457" },
    { id: "c", name: "SD C", cityName: "Depok" },
    { id: "", name: "x" }, { name: "tanpa id" }, null, "x",
  ]), [
    { id: "a", name: "SMA A", detail: "20123456 · Bandung" },
    { id: "b", name: "SMP B", detail: "20123457" },
    { id: "c", name: "SD C", detail: "Depok" },
  ]);
  assert.deepEqual(schoolOptionsOf(undefined), []);
});

test("nama event pengalih persis (kontrak dengan ID-2)", () => assert.equal(SCHOOL_SWITCHER_EVENT, "studenthub:open-school-switcher"));
