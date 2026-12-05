import assert from "node:assert/strict";
import test from "node:test";
import { logoSrc } from "./avatar";

test("logoSrc memilih ukuran sumber menurut ukuran tampil", () => {
  assert.equal(logoSrc("/api/v1/public/schools/1/logo?v=3", 48), "/api/v1/public/schools/1/logo?v=3&size=128");
  assert.equal(logoSrc("/logo?v=3", 64), "/logo?v=3&size=128");
  assert.equal(logoSrc("/logo?v=3", 96), "/logo?v=3&size=256");
  assert.equal(logoSrc("/logo?v=3", 128), "/logo?v=3&size=256");
  assert.equal(logoSrc("/logo?v=3", 200), "/logo?v=3&size=512");
});
test("logoSrc memakai ? bila URL belum punya query", () => {
  assert.equal(logoSrc("/logo", 32), "/logo?size=128");
});
