import { test } from "node:test";
import assert from "node:assert/strict";
import {
  APPEARANCE_STORAGE_KEY, DEFAULT_IDENTITY, THEME_VARIABLE_NAMES, buildAppearance, parseAppearance, resolveIdentity, serializeAppearance,
} from "@/lib/schools/identity-rules";
import { DEFAULT_THEME, resolveTheme } from "@/lib/schools/theme-rules";
import { CONTRAST_KEY, LEGACY_GLASS_KEY, appearanceBoot, appearanceBootScript } from "./appearance-rules";

function fakeStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return { data, getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v), removeItem: (k: string) => void data.delete(k) };
}
function fakeRoot() {
  const dataset: Record<string, string | undefined> = {};
  const style = new Map<string, string>();
  return { dataset, style, root: { dataset, style: { setProperty: (n: string, v: string) => void style.set(n, v) } } };
}
const sample = (logo: string | null = "/api/v1/public/schools/abc123/logo?v=7") =>
  buildAppearance({ colors: resolveTheme({ ...DEFAULT_THEME, primaryColor: "#15803d" }), identity: { ...resolveIdentity(null, "SMA Negeri 1 Bandung"), shape: "bulat", density: "ringkas", fontPair: "ramah" }, logoUrl: logo, loginPath: "/s/20219183" });

test("kunci penyimpanan persis", () => {
  assert.equal(CONTRAST_KEY, "studenthub_contrast");
  assert.equal(LEGACY_GLASS_KEY, "studenthub_glass");
});

test("cache sah + applyIdentity: bentuk, kepadatan, huruf, semua variabel warna, dan logo terpasang", () => {
  const storage = fakeStorage({ [APPEARANCE_STORAGE_KEY]: serializeAppearance(sample()) });
  const { root, dataset, style } = fakeRoot();
  appearanceBoot(storage, root, true, THEME_VARIABLE_NAMES);
  assert.equal(dataset.shape, "bulat");
  assert.equal(dataset.density, "ringkas");
  assert.equal(dataset.font, "ramah");
  assert.equal(style.get("--primary"), "#15803d");
  for (const name of THEME_VARIABLE_NAMES) assert.ok(style.has(name), name);
  assert.equal(style.get("--school-logo"), 'url("/api/v1/public/schools/abc123/logo?v=7&size=256")');
  assert.equal(dataset.schoolLogo, "1");
});

test("tanpa logo: tidak ada --school-logo", () => {
  const storage = fakeStorage({ [APPEARANCE_STORAGE_KEY]: serializeAppearance(sample(null)) });
  const { root, dataset, style } = fakeRoot();
  appearanceBoot(storage, root, true, THEME_VARIABLE_NAMES);
  assert.equal(style.has("--school-logo"), false);
  assert.equal(dataset.schoolLogo, undefined);
  assert.equal(dataset.shape, "bulat");
});

test("tamu (applyIdentity=false) tidak pernah menerima warna/bentuk sekolah, walau cache sah", () => {
  const storage = fakeStorage({ [APPEARANCE_STORAGE_KEY]: serializeAppearance(sample()) });
  const { root, dataset, style } = fakeRoot();
  appearanceBoot(storage, root, false, THEME_VARIABLE_NAMES);
  assert.deepEqual(dataset, {});
  assert.equal(style.size, 0);
});

test("cache tidak sah ditolak seluruhnya (sejalan dengan parseAppearance)", () => {
  const good = JSON.parse(serializeAppearance(sample())) as Record<string, unknown>;
  const goodVars = good.vars as Record<string, string>;
  const variants: Record<string, unknown>[] = [
    { ...good, v: 2 },
    { ...good, shape: "kotak" },
    { ...good, density: "padat" },
    { ...good, font: "komik" },
    { ...good, vars: { ...goodVars, "--primary": "red" } },
    { ...good, vars: { ...goodVars, "--primary": "#15803d;color:red" } },
    { ...good, vars: { ...goodVars, "--primary": "#15803D" } },
    { ...good, vars: Object.fromEntries(Object.entries(goodVars).filter(([k]) => k !== "--banner")) },
    { ...good, vars: { ...goodVars, "--x;color:red": "#000000" } },
    { ...good, logo: "javascript:alert(1)" },
    { ...good, logo: '/api/v1/public/schools/a/logo?v=1")' },
    { ...good, name: "x".repeat(61) },
    { ...good, name: "<b>x</b>" },
    { ...good, name: "" },
    { ...good, loginPath: "/s/123" },
  ];
  for (const variant of variants) {
    const raw = JSON.stringify(variant);
    assert.equal(parseAppearance(raw), null, raw.slice(0, 80));
    const { root, dataset, style } = fakeRoot();
    appearanceBoot(fakeStorage({ [APPEARANCE_STORAGE_KEY]: raw }), root, true, THEME_VARIABLE_NAMES);
    assert.deepEqual(dataset, {}, raw.slice(0, 80));
    assert.equal(style.size, 0, raw.slice(0, 80));
  }
  for (const raw of ["{rusak", "null", "[]", "\"x\""]) {
    const { root, dataset } = fakeRoot();
    appearanceBoot(fakeStorage({ [APPEARANCE_STORAGE_KEY]: raw }), root, true, THEME_VARIABLE_NAMES);
    assert.deepEqual(dataset, {}, raw);
  }
});

test("kontras: studenthub_contrast=more -> data-contrast, juga untuk tamu", () => {
  const { root, dataset } = fakeRoot();
  appearanceBoot(fakeStorage({ [CONTRAST_KEY]: "more" }), root, false, THEME_VARIABLE_NAMES);
  assert.equal(dataset.contrast, "more");
  const other = fakeRoot();
  appearanceBoot(fakeStorage({ [CONTRAST_KEY]: "less" }), other.root, true, THEME_VARIABLE_NAMES);
  assert.equal(other.dataset.contrast, undefined);
});

test("migrasi sekali: studenthub_glass=off -> studenthub_contrast=more, kunci lama dihapus", () => {
  const storage = fakeStorage({ [LEGACY_GLASS_KEY]: "off" });
  const { root, dataset } = fakeRoot();
  appearanceBoot(storage, root, false, THEME_VARIABLE_NAMES);
  assert.equal(storage.data.get(CONTRAST_KEY), "more");
  assert.equal(storage.data.has(LEGACY_GLASS_KEY), false);
  assert.equal(dataset.contrast, "more");
});

test("migrasi tidak menimpa pilihan kontras yang sudah ada, dan kunci lama selain 'off' tidak berpengaruh", () => {
  const stored = fakeStorage({ [CONTRAST_KEY]: "more", [LEGACY_GLASS_KEY]: "off" });
  appearanceBoot(stored, fakeRoot().root, false, THEME_VARIABLE_NAMES);
  assert.equal(stored.data.get(CONTRAST_KEY), "more");
  assert.equal(stored.data.get(LEGACY_GLASS_KEY), "off");
  const auto = fakeStorage({ [LEGACY_GLASS_KEY]: "auto" });
  const { root, dataset } = fakeRoot();
  appearanceBoot(auto, root, false, THEME_VARIABLE_NAMES);
  assert.equal(auto.data.has(CONTRAST_KEY), false);
  assert.equal(dataset.contrast, undefined);
});

test("appearanceBoot mandiri: hasil toString() dapat dijalankan tanpa konteks modul", () => {
  const storage = fakeStorage({ [APPEARANCE_STORAGE_KEY]: serializeAppearance(sample()), [CONTRAST_KEY]: "more" });
  const { root, dataset, style } = fakeRoot();
  const standalone = new Function(`return (${appearanceBoot.toString()});`)() as typeof appearanceBoot;
  standalone(storage, root, true, THEME_VARIABLE_NAMES);
  assert.equal(dataset.contrast, "more");
  assert.equal(dataset.font, "ramah");
  assert.equal(style.get("--primary"), "#15803d");
});

test("appearanceBootScript: dua varian, galat ditelan, tanpa kedip bagi tamu", () => {
  const signedIn = appearanceBootScript(true);
  const guest = appearanceBootScript(false);
  assert.ok(signedIn.startsWith("try{(") && signedIn.endsWith("}catch(e){}"));
  assert.notEqual(signedIn, guest);
  assert.ok(signedIn.includes(JSON.stringify(THEME_VARIABLE_NAMES)));
  const run = (script: string, storage: ReturnType<typeof fakeStorage>) => {
    const { root, dataset, style } = fakeRoot();
    new Function("localStorage", "document", script)(storage, { documentElement: root });
    return { dataset, style };
  };
  const stored = { [APPEARANCE_STORAGE_KEY]: serializeAppearance(sample()) };
  assert.equal(run(signedIn, fakeStorage(stored)).dataset.shape, "bulat");
  assert.equal(run(guest, fakeStorage(stored)).dataset.shape, undefined);
  assert.doesNotThrow(() => new Function("localStorage", "document", signedIn)({ getItem() { throw new Error("diblokir"); } }, { documentElement: fakeRoot().root }));
});

test("bawaan identitas konsisten dengan data-attribute yang dipasang", () => {
  assert.deepEqual(DEFAULT_IDENTITY, { shape: "seimbang", density: "lega", fontPair: "modern" });
});
