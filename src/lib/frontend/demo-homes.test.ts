import { test } from "node:test";
import assert from "node:assert/strict";
import { demoHomeSpp, demoPlatformHome, demoUnreviewedAnomalies } from "./demo-homes";

test("demoPlatformHome: antrean dari data demo iklan/top-up/sponsor, angka ringkas tetap", () => {
  const home = demoPlatformHome();
  assert.ok(home.pendingAds > 0 && home.pendingTopups > 0 && home.pendingSponsors > 0);
  assert.equal(home.schoolsActive, 2);
  assert.equal(home.studentsActive, 1284);
  assert.equal(home.sponsorsActive, 1);
});

test("demoUnreviewedAnomalies: bilangan bulat tak negatif", () => {
  assert.ok(Number.isInteger(demoUnreviewedAnomalies()) && demoUnreviewedAnomalies() >= 0);
});

test("demoHomeSpp: tiga bulan, lingkup seluruh platform", () => {
  const spp = demoHomeSpp(new Date("2026-10-07T00:00:00Z"));
  assert.equal(spp.trend.length, 3);
  assert.equal(spp.scope.level, "all");
  assert.ok(spp.totals.overdue.amount > 0 && spp.totals.overdueStudents > 0);
});
