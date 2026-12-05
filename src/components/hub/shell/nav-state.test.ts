import { test } from "node:test";
import assert from "node:assert/strict";
import { NAV_GROUPS_KEY, parseNavGroups } from "./nav-state";

test("kunci penyimpanan persis", () => assert.equal(NAV_GROUPS_KEY, "studenthub_nav_groups"));

test("parseNavGroups: hanya boolean; rusak/kosong = {}", () => {
  assert.deepEqual(parseNavGroups("{\"pengaturan\":true,\"akun\":false,\"x\":\"ya\",\"y\":1}"), { pengaturan: true, akun: false });
  assert.deepEqual(parseNavGroups(null), {});
  assert.deepEqual(parseNavGroups("{rusak"), {});
  assert.deepEqual(parseNavGroups("[true]"), {});
  assert.deepEqual(parseNavGroups("null"), {});
});
