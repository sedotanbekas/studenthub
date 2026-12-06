import { test } from "node:test";
import assert from "node:assert/strict";
import { THEME_VARIABLE_NAMES, buildAppearance, resolveIdentity } from "@/lib/schools/identity-rules";
import { DEFAULT_THEME, resolveTheme, themeVariables } from "@/lib/schools/theme-rules";
import { appearanceStyleEntries, readContrast, readDemoTheme, writeContrast, writeDemoTheme } from "./theme";

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v), removeItem: (k: string) => void data.delete(k), data };
}

test("tema demo disimpan per sesi; data rusak diabaikan tanpa error", () => {
  const storage = memoryStorage();
  assert.equal(readDemoTheme(storage), null);
  writeDemoTheme(storage, { ...DEFAULT_THEME, logoColor: "#ABCDEF" });
  assert.equal(readDemoTheme(storage)?.logoColor, "#abcdef");
  writeDemoTheme(storage, null);
  assert.equal(readDemoTheme(storage), null);
  assert.equal(readDemoTheme(memoryStorage({ studenthub_demo_theme: "{bukan json" })), null);
});

test("kontras tinggi: disimpan sebagai 'more', dihapus saat dimatikan, penyimpanan rusak = mati", () => {
  const storage = memoryStorage();
  assert.equal(readContrast(storage), false);
  writeContrast(storage, true);
  assert.equal(storage.data.get("studenthub_contrast"), "more");
  assert.equal(readContrast(storage), true);
  writeContrast(storage, false);
  assert.equal(storage.data.has("studenthub_contrast"), false);
  assert.equal(readContrast(memoryStorage({ studenthub_contrast: "lainnya" })), false);
  const blocked = { getItem: () => { throw new Error("diblokir"); }, setItem: () => { throw new Error("diblokir"); }, removeItem: () => { throw new Error("diblokir"); } };
  assert.equal(readContrast(blocked), false);
  assert.doesNotThrow(() => writeContrast(blocked, true));
});

test("appearanceStyleEntries: tampilan sekolah -> semua variabel & atribut terpasang; null -> semua dilepas", () => {
  const appearance = buildAppearance({ colors: resolveTheme({ ...DEFAULT_THEME, primaryColor: "#15803D" }), identity: { ...resolveIdentity(null, "SMA 1"), shape: "bulat", density: "ringkas", fontPair: "klasik" }, logoUrl: "/api/v1/public/schools/abc/logo?v=3", loginPath: null });
  const on = appearanceStyleEntries(appearance);
  assert.deepEqual(on.vars.map(([name]) => name), [...THEME_VARIABLE_NAMES]);
  assert.equal(new Map(on.vars).get("--primary"), "#15803d");
  assert.deepEqual(on.attributes, { shape: "bulat", density: "ringkas", font: "klasik" });
  assert.equal(on.logo, 'url("/api/v1/public/schools/abc/logo?v=3&size=256")');
  assert.equal(on.banner, new Map(on.vars).get("--banner"));
  const off = appearanceStyleEntries(null);
  assert.ok(off.vars.every(([, value]) => value === null));
  assert.deepEqual(off.attributes, { shape: null, density: null, font: null });
  assert.equal(off.logo, null);
  assert.equal(off.banner, themeVariables(DEFAULT_THEME)["--banner"]);
});
