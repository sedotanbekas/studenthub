import { test } from "node:test";
import assert from "node:assert/strict";
import { PANDUAN_HOST, panduanRewrites } from "./rewrites";

const rules = panduanRewrites();

test("PANDUAN_HOST: subdomain panduan studenthub.id", () => {
  assert.equal(PANDUAN_HOST, "panduan.studenthub.id");
});

test("semua rule hanya berlaku untuk host panduan", () => {
  assert.equal(rules.length, 3);
  for (const rule of rules) {
    assert.deepEqual(rule.has, [{ type: "host", value: PANDUAN_HOST }]);
  }
});

test("urutan rule: beranda, halaman (slug), lalu sisanya", () => {
  assert.deepEqual(rules.map((r) => [r.source, r.destination]), [
    ["/", "/panduan/index.html"],
    ["/:slug([a-z0-9-]+)", "/panduan/:slug.html"],
    ["/:path((?!panduan(?:/|$)).*)", "/panduan/:path"],
  ]);
});
