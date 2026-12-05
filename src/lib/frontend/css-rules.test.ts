import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import {
  LAYER_ORDER_LINE,
  budgetBytes,
  cssDeclarations,
  definedCustomProperties,
  expectedLayer,
  layerViolations,
  ruleViolations,
  stripCssComments,
  usedCustomProperties,
} from "./css-rules";

const ROOT = process.cwd();
const STYLES = join(ROOT, "src", "styles");
const LEGACY_DIR = join(STYLES, "legacy");

/** Variabel yang dipasang JS / inline style / class next/font saat runtime, bukan oleh berkas CSS. */
const RUNTIME_VARS: ReadonlySet<string> = new Set([
  // splash.ts, splash-screen.tsx, appearanceBoot (dipasang di <html> / elemen splash).
  "--splash-x", "--splash-y", "--splash-zoom", "--splash-ox", "--splash-oy", "--splash-mask",
  "--splash-a", "--splash-b", "--splash-ink", "--splash-glow",
  // appearanceBoot (logo sekolah sebagai background-image).
  "--school-logo",
  // splash-screen.tsx (indeks animasi bertahap).
  "--i",
  // attendance-admin/map-markup.ts (cincin & warna pin peta).
  "--ring", "--att",
  // class next/font di <html> (src/lib/frontend/fonts.ts).
  "--font-jakarta", "--font-nunito", "--font-lexend", "--font-lora", "--font-space-grotesk", "--font-fredoka",
]);

/** Nama token ALIAS LAMA (blok di tokens/semantic.css); hanya boleh dipakai di legacy/. */
const LEGACY_ALIASES: readonly string[] = [
  "--bg", "--paper", "--ink", "--ink-2", "--muted", "--line", "--line-soft", "--radius", "--radius-bar", "--shadow",
  "--elev-1", "--elev-2", "--elev-3", "--focus", "--focus-glow", "--primary-glow", "--animation-glow",
  "--success", "--success-ink", "--success-soft", "--warning", "--warning-ink", "--warning-soft",
  "--danger", "--danger-ink", "--danger-soft", "--font", "--font-sans", "--page-duration",
  "--glass-filter", "--glass-bar", "--glass-thick", "--glass-card", "--glass-drawer", "--surface-strong",
  "--glass-border", "--glass-edge", "--glass-rim", "--glass-sheen",
  "--canvas", "--grid", "--grid-line", "--grid-size", "--blob-1", "--blob-2", "--blob-3",
];

function walkCss(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap(name => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return walkCss(full);
    return full.endsWith(".css") ? [full] : [];
  });
}

const rel = (file: string): string => relative(ROOT, file).split(sep).join("/");
const allCss = [...walkCss(STYLES), ...walkCss(join(ROOT, "src", "app"))];
const inFolder = (file: string, folder: string): boolean => rel(file).startsWith(`src/styles/${folder}/`);
/** Berkas yang diperiksa: semua CSS kecuali legacy/, tokens/, dan print.css. */
const checked = allCss.filter(f => !inFolder(f, "legacy") && !inFolder(f, "tokens") && rel(f) !== "src/styles/print.css");
/** Berkas berlapis (semua kecuali legacy/ & print.css): wajib baris urutan layer. */
const layered = allCss.filter(f => !inFolder(f, "legacy") && rel(f) !== "src/styles/print.css");
const read = (file: string): string => readFileSync(file, "utf8");

test("stripCssComments membuang komentar dan isi string, menjaga sisanya", () => {
  assert.equal(stripCssComments("a { /* #fff */ color: red; }"), "a {  color: red; }");
  assert.equal(stripCssComments('a::before { content: "#fff"; }'), 'a::before { content: ""; }');
  assert.equal(stripCssComments("a { content: '#abc'; }"), "a { content: ''; }");
});

test("cssDeclarations mengurai properti & nilai, melewati selektor dan at-rule", () => {
  const css = "@layer a, b;\n@media (min-width: 600px) { a:hover { color: red; margin: 0 } }\n:root { --x: 1px; }";
  assert.deepEqual(cssDeclarations(css), [
    { property: "color", value: "red" },
    { property: "margin", value: "0" },
    { property: "--x", value: "1px" },
  ]);
});

test("definedCustomProperties & usedCustomProperties", () => {
  const css = ":root { --a: 1; --b: var(--a); } p { color: var( --c , red ); }";
  assert.deepEqual([...definedCustomProperties(css)].sort(), ["--a", "--b"]);
  assert.deepEqual([...usedCustomProperties(css)].sort(), ["--a", "--c"]);
});

test("ruleViolations menolak hex, rgb(), hsl(), px pada font-size, radius literal, dan !important", () => {
  const bad = (css: string): number => ruleViolations("src/styles/components/x.css", css).length;
  assert.equal(bad("a { color: #fff; }"), 1);
  assert.equal(bad("a { color: rgb(1 2 3); }"), 1);
  assert.equal(bad("a { color: rgba(1, 2, 3, 0.5); }"), 1);
  assert.equal(bad("a { color: hsl(1 2% 3%); }"), 1);
  assert.equal(bad("a { font-size: 14px; }"), 1);
  assert.equal(bad("a { font: 600 14px/1.2 serif; }"), 1);
  assert.equal(bad("a { border-radius: 6px; }"), 1);
  assert.equal(bad("a { border-top-left-radius: 999px; }"), 1);
  assert.equal(bad("a { color: red !important; }"), 1);
});

test("ruleViolations menerima token, 0, 50%, inherit, dan !important di base/reset.css", () => {
  const ok = (css: string, file = "src/styles/components/x.css"): number => ruleViolations(file, css).length;
  assert.equal(ok("a { font-size: var(--text-sm); border-radius: var(--radius-lg) var(--radius-lg) 0 0; }"), 0);
  assert.equal(ok("a { border-radius: 50%; } b { border-radius: inherit; } c { border-radius: 0; }"), 0);
  assert.equal(ok("a { font: inherit; width: 14px; }"), 0);
  assert.equal(ok("/* #fff 14px */ a { content: \"#fff\"; }"), 0);
  assert.equal(ok("a { display: none !important; }", "src/styles/base/reset.css"), 0);
});

test("layerViolations: baris urutan layer + satu blok layer sesuai folder", () => {
  const good = `${LAYER_ORDER_LINE}\n@layer components {\n  a { color: red; }\n}\n`;
  assert.deepEqual(layerViolations("src/styles/components/x.css", good), []);
  assert.equal(layerViolations("src/styles/components/x.css", "a { color: red; }").length > 0, true);
  assert.equal(layerViolations("src/styles/components/x.css", good.replace("components {", "patterns {")).length > 0, true);
  assert.equal(layerViolations("src/styles/components/x.css", `${good}b { color: red; }`).length > 0, true);
  assert.equal(expectedLayer("src/styles/base/reset.css"), "reset");
  assert.equal(expectedLayer("src/styles/base/forms.css"), "base");
  assert.equal(expectedLayer("src/styles/legacy/shell.css"), "base");
  assert.equal(expectedLayer("src/styles/tokens/school.css"), "tokens");
});

test("cakupan pemeriksaan tidak kosong", () => {
  assert.ok(checked.length >= 13, `hanya ${checked.length} berkas diperiksa`);
  assert.ok(layered.length > checked.length, "tokens/ harus ikut diperiksa layernya");
});

test("berkas CSS yang diperiksa tidak melanggar aturan literal (hex, px, radius, !important)", () => {
  for (const file of checked) {
    const violations = ruleViolations(rel(file), read(file));
    assert.deepEqual(violations, [], `${rel(file)}:\n${violations.join("\n")}`);
  }
});

test("setiap berkas (selain legacy/ & print.css) diawali baris urutan layer dan dibungkus layer foldernya", () => {
  for (const file of layered) {
    const violations = layerViolations(rel(file), read(file));
    assert.deepEqual(violations, [], `${rel(file)}:\n${violations.join("\n")}`);
  }
});

test("setiap var(--x) di berkas yang diperiksa terdefinisi atau dipasang runtime", () => {
  const defined = new Set(walkCss(STYLES).flatMap(f => [...definedCustomProperties(read(f))]));
  for (const file of checked) {
    for (const name of usedCustomProperties(read(file))) {
      assert.ok(defined.has(name) || RUNTIME_VARS.has(name), `${rel(file)}: var(${name}) tidak terdefinisi`);
    }
  }
});

test("berkas yang diperiksa tidak memakai token alias lama", () => {
  for (const file of checked) {
    const used = usedCustomProperties(read(file));
    const hits = LEGACY_ALIASES.filter(name => used.has(name));
    assert.deepEqual(hits, [], `${rel(file)} memakai alias lama: ${hits.join(", ")}`);
  }
});

test("layout.tsx akar tidak mengimpor styles/pages/** maupun styles/patterns/**", () => {
  const layout = readFileSync(join(ROOT, "src", "app", "layout.tsx"), "utf8");
  assert.doesNotMatch(layout, /styles\/(pages|patterns)\//);
});

test("anggaran CSS (kritis <= 45 KB, total <= 160 KB)", { skip: existsSync(LEGACY_DIR) ? "legacy/ masih ada" : false }, () => {
  const critical = allCss.filter(f => /src\/styles\/(layers\.css|tokens\/(primitives|school|semantic|modes|domain-brand)\.css|base\/|components\/|shell\/|pages\/login\.css|print\.css)/.test(rel(f)));
  assert.ok(budgetBytes(critical.map(read)) <= 45 * 1024, "CSS kritis melebihi 45 KB");
  assert.ok(budgetBytes(allCss.map(read)) <= 160 * 1024, "total CSS melebihi 160 KB");
});

test("ruleViolations menolak warna bernama, fungsi warna modern, fallback var() literal, dan PX huruf besar", () => {
  const bad = (css: string): number => ruleViolations("src/styles/components/x.css", css).length;
  for (const name of ["white", "black", "red", "green", "blue", "gray", "grey", "silver", "orange", "yellow", "purple", "pink", "WHITE"]) {
    assert.equal(bad(`.a { color: ${name}; }`), 1, name);
  }
  assert.equal(bad(".a { border: 1px solid red; }"), 1);
  for (const fn of ["oklch(0.5 0.1 200)", "oklab(0.5 0 0)", "lab(50% 0 0)", "lch(50% 0 0)", "hwb(200 0% 0%)", "hsl(200 50% 50%)", "hsla(200, 50%, 50%, 1)", "color(srgb 1 0 0)"]) {
    assert.equal(bad(`.a { color: ${fn}; }`), 1, fn);
  }
  assert.equal(bad(".a { color: var(--text-1, red); }"), 1);
  assert.equal(bad(".a { color: var(--text-1, #fff); }"), 1);
  assert.equal(bad(".a { color: var(--x, var(--y, white)); }"), 1);
  assert.equal(bad(".a { font-size: 14PX; }"), 1);
});

test("ruleViolations tetap menerima transparent, currentColor, inherit/initial/unset, dan token", () => {
  const ok = (css: string): number => ruleViolations("src/styles/components/x.css", css).length;
  assert.equal(ok(".a { color: transparent; background: currentColor; border-color: currentcolor; }"), 0);
  assert.equal(ok(".a { color: inherit; background: initial; border-color: unset; }"), 0);
  assert.equal(ok(".a { color: var(--text-1, var(--text-2)); background: var(--surface-1, transparent); }"), 0);
  assert.equal(ok(".a { background-image: url(red.png); content: \"white\"; font-family: var(--font-sans); }"), 0);
});
