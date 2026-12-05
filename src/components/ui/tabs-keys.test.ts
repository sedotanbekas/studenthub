import assert from "node:assert/strict";
import test from "node:test";
import { targetIndex } from "./tabs-keys";

test("Home ke indeks 0 dan End ke indeks terakhir", () => {
  assert.equal(targetIndex("Home", 2, 4, false), 0);
  assert.equal(targetIndex("End", 1, 4, false), 3);
});
test("ArrowRight melingkar dari akhir ke awal", () => {
  assert.equal(targetIndex("ArrowRight", 3, 4, false), 0);
  assert.equal(targetIndex("ArrowRight", 0, 4, false), 1);
});
test("ArrowLeft melingkar dari awal ke akhir", () => {
  assert.equal(targetIndex("ArrowLeft", 0, 4, false), 3);
  assert.equal(targetIndex("ArrowLeft", 2, 4, false), 1);
});
test("ArrowUp/ArrowDown hanya bila vertical", () => {
  assert.equal(targetIndex("ArrowDown", 0, 3, false), null);
  assert.equal(targetIndex("ArrowUp", 0, 3, false), null);
  assert.equal(targetIndex("ArrowDown", 0, 3, true), 1);
  assert.equal(targetIndex("ArrowUp", 0, 3, true), 2);
});
test("tombol lain tidak ditangani", () => {
  assert.equal(targetIndex("a", 0, 3, true), null);
  assert.equal(targetIndex("Enter", 0, 3, false), null);
});
test("count 0 menghasilkan null", () => {
  assert.equal(targetIndex("Home", 0, 0, true), null);
  assert.equal(targetIndex("ArrowRight", 0, 0, true), null);
});
