import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DEFAULT_THEME, themeVariables } from "@/lib/schools/theme-rules";

/** Nilai bawaan di tokens/school.css dipakai sebelum/tanpa tema sekolah (login, sponsor, super admin): harus sama dengan turunan resmi. */
test("token tema bawaan di blok :root, [data-identity-scope] tokens/school.css sama persis dengan themeVariables(DEFAULT_THEME)", () => {
  const css = readFileSync(new URL("../../styles/tokens/school.css", import.meta.url), "utf8");
  const start = css.indexOf(":root, [data-identity-scope] {");
  assert.ok(start >= 0, "blok :root, [data-identity-scope] tidak ditemukan");
  const block = css.slice(start, css.indexOf("}", start));
  const declared = Object.fromEntries([...block.matchAll(/(--[a-z0-9-]+):\s*(#[0-9a-f]{6});/g)].map(m => [m[1], m[2]]));
  for (const [name, value] of Object.entries(themeVariables(DEFAULT_THEME))) assert.equal(declared[name], value, name);
});
