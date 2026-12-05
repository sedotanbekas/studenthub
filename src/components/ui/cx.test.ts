import assert from "node:assert/strict";
import test from "node:test";
import { cx } from "./cx";

test("cx menggabungkan bagian truthy dengan spasi", () => {
  assert.equal(cx("a", false, null, "b"), "a b");
});
test("cx tanpa argumen menghasilkan string kosong", () => {
  assert.equal(cx(), "");
});
test("cx membuang undefined dan string kosong", () => {
  assert.equal(cx(undefined, "", "x"), "x");
});
