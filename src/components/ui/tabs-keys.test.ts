import assert from "node:assert/strict";
import test from "node:test";
import { targetIndex } from "./tabs-keys";

const on = (n: number): boolean[] => Array.from({ length: n }, () => false);

test("Home ke indeks 0 dan End ke indeks terakhir", () => {
  assert.equal(targetIndex("Home", 2, on(4), false), 0);
  assert.equal(targetIndex("End", 1, on(4), false), 3);
});
test("ArrowRight melingkar dari akhir ke awal", () => {
  assert.equal(targetIndex("ArrowRight", 3, on(4), false), 0);
  assert.equal(targetIndex("ArrowRight", 0, on(4), false), 1);
});
test("ArrowLeft melingkar dari awal ke akhir", () => {
  assert.equal(targetIndex("ArrowLeft", 0, on(4), false), 3);
  assert.equal(targetIndex("ArrowLeft", 2, on(4), false), 1);
});
test("ArrowUp/ArrowDown hanya bila vertical", () => {
  assert.equal(targetIndex("ArrowDown", 0, on(3), false), null);
  assert.equal(targetIndex("ArrowUp", 0, on(3), false), null);
  assert.equal(targetIndex("ArrowDown", 0, on(3), true), 1);
  assert.equal(targetIndex("ArrowUp", 0, on(3), true), 2);
});
test("tombol lain tidak ditangani", () => {
  assert.equal(targetIndex("a", 0, on(3), true), null);
  assert.equal(targetIndex("Enter", 0, on(3), false), null);
});
test("daftar kosong menghasilkan null", () => {
  assert.equal(targetIndex("Home", 0, [], true), null);
  assert.equal(targetIndex("ArrowRight", 0, [], true), null);
});
test("Home/End melewati opsi nonaktif di ujung", () => {
  const disabled = [true, false, false, true];
  assert.equal(targetIndex("Home", 2, disabled, false), 1);
  assert.equal(targetIndex("End", 1, disabled, false), 2);
});
test("panah melewati opsi nonaktif dan melingkar", () => {
  const disabled = [false, true, false, true];
  assert.equal(targetIndex("ArrowRight", 0, disabled, false), 2);
  assert.equal(targetIndex("ArrowRight", 2, disabled, false), 0);
  assert.equal(targetIndex("ArrowLeft", 0, disabled, false), 2);
  assert.equal(targetIndex("ArrowLeft", 2, disabled, false), 0);
  assert.equal(targetIndex("ArrowDown", 0, disabled, true), 2);
});
test("semua nonaktif menghasilkan null", () => {
  assert.equal(targetIndex("Home", 0, [true, true], false), null);
  assert.equal(targetIndex("End", 0, [true, true], false), null);
  assert.equal(targetIndex("ArrowRight", 0, [true, true], false), null);
});
test("hanya satu opsi aktif: panah kembali ke dirinya", () => {
  assert.equal(targetIndex("ArrowRight", 1, [true, false, true], false), 1);
});
