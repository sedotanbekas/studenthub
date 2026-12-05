import assert from "node:assert/strict";
import test from "node:test";
import { ICON_PATHS, asIconName, isIconName } from "./icon-paths";

test("ada 60 ikon dan setiap ikon punya path tidak kosong", () => {
  const entries = Object.entries(ICON_PATHS);
  assert.equal(entries.length, 60);
  for (const [name, path] of entries) assert.ok(path.length > 0, `ikon ${name} kosong`);
});
test("asIconName menjatuhkan nama tak dikenal ke report", () => {
  assert.equal(asIconName("x"), "report");
  assert.equal(asIconName("toString"), "report");
  assert.equal(asIconName("school"), "school");
});
test("isIconName hanya benar untuk kunci sendiri", () => {
  assert.equal(isIconName("clipboard"), true);
  assert.equal(isIconName("constructor"), false);
});
test("path ikon lama tidak berubah", () => {
  assert.equal(ICON_PATHS.grid, "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z");
  assert.equal(ICON_PATHS.location, "M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0 M15 10a3 3 0 1 0-6 0 3 3 0 0 0 6 0");
});
