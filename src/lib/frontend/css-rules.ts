/**
 * Aturan murni penjaga CSS (tanpa DOM / berkas): komentar, deklarasi, custom property, dan pelanggaran aturan
 * token & layer (docs/design/06-ui-ux.md §3). Dipakai css-rules.test.ts untuk memeriksa src/styles/** dan src/app/**.
 */
export const LAYER_ORDER_LINE = "@layer reset, tokens, base, components, patterns, shell, pages, overrides;";

export interface CssDeclaration { readonly property: string; readonly value: string }

/** Buang `/* … *\/` dan isi string "…" / '…' (tanda kutipnya dipertahankan). */
export function stripCssComments(css: string): string {
  let out = "";
  let i = 0;
  while (i < css.length) {
    const ch = css[i]!;
    if (ch === "/" && css[i + 1] === "*") {
      const end = css.indexOf("*/", i + 2);
      i = end < 0 ? css.length : end + 2;
    } else if (ch === '"' || ch === "'") {
      const end = findStringEnd(css, i);
      out += ch + css.slice(end, end + 1);
      i = end + 1;
    } else {
      out += ch;
      i += 1;
    }
  }
  return out;
}

/** Indeks kutip penutup string yang dibuka di `start` (atau akhir teks bila tak tertutup). */
function findStringEnd(css: string, start: number): number {
  const quote = css[start];
  let i = start + 1;
  while (i < css.length && css[i] !== quote) i += css[i] === "\\" ? 2 : 1;
  return Math.min(i, css.length - 1);
}

/** Deklarasi `properti: nilai` dari teks (komentar dibuang dulu); selektor dan at-rule dilewati. */
export function cssDeclarations(css: string): CssDeclaration[] {
  const text = stripCssComments(css);
  const found: CssDeclaration[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i]!;
    if (ch === "(") depth += 1;
    else if (ch === ")") depth = Math.max(0, depth - 1);
    else if (depth === 0 && (ch === "{" || ch === "}" || ch === ";")) {
      if (ch !== "{") pushDeclaration(found, text.slice(start, i));
      start = i + 1;
    }
  }
  pushDeclaration(found, text.slice(start));
  return found;
}

function pushDeclaration(into: CssDeclaration[], segment: string): void {
  const match = /^\s*(-{0,2}[A-Za-z_][\w-]*)\s*:\s*([\s\S]+?)\s*$/.exec(segment);
  if (match) into.push({ property: match[1]!, value: match[2]! });
}

/** Semua `--nama:` yang dideklarasikan. */
export function definedCustomProperties(css: string): Set<string> {
  return new Set(cssDeclarations(css).filter(d => d.property.startsWith("--")).map(d => d.property));
}

/** Semua `var(--nama` yang dipakai. */
export function usedCustomProperties(css: string): Set<string> {
  return new Set([...stripCssComments(css).matchAll(/var\(\s*(--[\w-]+)/g)].map(m => m[1]!));
}

const RADIUS_PROPERTY = /^border(-[a-z]+){0,2}-radius$/;
const ALLOWED_RADIUS = new Set(["0", "50%", "inherit"]);

/** Pecah nilai menjadi bagian-bagian level atas (spasi / garis miring), menjaga isi tanda kurung utuh. */
function topLevelParts(value: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let current = "";
  for (const ch of value) {
    if (ch === "(") depth += 1;
    if (ch === ")") depth -= 1;
    if (depth === 0 && (ch === " " || ch === "/")) {
      if (current) parts.push(current);
      current = "";
    } else current += ch;
  }
  if (current) parts.push(current);
  return parts;
}

const NAMED_COLOR = /(?<![\w-])(?:white|black|red|green|blue|gray|grey|silver|orange|yellow|purple|pink)(?![\w-])/i;
const COLOR_FUNCTION = /(?<![\w-])(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(/i;
const HEX_COLOR = /#[0-9a-fA-F]{3,8}\b/;

/** Nilai tanpa string dan url(...) agar nama warna di dalamnya tidak dianggap literal. */
function withoutQuotedAndUrls(value: string): string {
  return value.replace(/"[^"]*"|'[^']*'|url\([^)]*\)/gi, "");
}

/** Warna literal (hex, fungsi warna, nama warna) di mana pun dalam nilai, termasuk fallback var(--x, <literal>). */
function hasColorLiteral(value: string): boolean {
  const text = withoutQuotedAndUrls(value);
  return HEX_COLOR.test(text) || COLOR_FUNCTION.test(text) || NAMED_COLOR.test(text);
}

function declarationProblem(file: string, { property, value }: CssDeclaration): string | null {
  if (hasColorLiteral(value)) return `warna literal (pakai token): ${property}: ${value}`;
  if ((property === "font-size" || property === "font") && /\d(?:\.\d+)?px\b/i.test(value)) return `${property} dalam px (pakai --text-*): ${value}`;
  if (RADIUS_PROPERTY.test(property) && !topLevelParts(value).every(part => ALLOWED_RADIUS.has(part) || part.startsWith("var(--"))) {
    return `${property} literal (pakai --radius-*): ${value}`;
  }
  if (/!\s*important/i.test(value) && !file.endsWith("src/styles/base/reset.css")) return `!important hanya di base/reset.css: ${property}`;
  return null;
}

/** Pelanggaran aturan literal (hex/rgb/hsl, font-size px, border-radius literal, !important) pada satu berkas. */
export function ruleViolations(file: string, css: string): string[] {
  return cssDeclarations(css).flatMap(decl => {
    const problem = declarationProblem(file, decl);
    return problem ? [`${file}: ${problem}`] : [];
  });
}

/** Layer yang wajib membungkus aturan berkas menurut foldernya (null = tidak berlayer / tak dikenal). */
export function expectedLayer(file: string): string | null {
  if (file.endsWith("src/styles/base/reset.css")) return "reset";
  const match = /src\/styles\/([a-z]+)\//.exec(file);
  if (!match) return null;
  const folder = match[1]!;
  if (folder === "base") return "base";
  return ["tokens", "components", "patterns", "shell", "pages"].includes(folder) ? folder : null;
}

/** Pelanggaran bentuk layer: baris pertama = urutan layer, lalu SATU blok `@layer <folder> { … }` tanpa sisa. */
export function layerViolations(file: string, css: string): string[] {
  if (file.endsWith("src/styles/layers.css")) {
    return stripCssComments(css).trim() === LAYER_ORDER_LINE ? [] : [`${file}: layers.css hanya berisi baris urutan layer`];
  }
  const layer = expectedLayer(file);
  if (!layer) return [`${file}: folder tidak dikenal untuk layer`];
  if ((css.split(/\r?\n/, 1)[0] ?? "").trim() !== LAYER_ORDER_LINE) return [`${file}: baris pertama harus "${LAYER_ORDER_LINE}"`];
  const problem = importProblem(file, css);
  if (problem) return [problem];
  const rest = stripCssComments(css).trim().slice(LAYER_ORDER_LINE.length).replace(STRIPPED_LAYERED_IMPORT, "").trim();
  if (rest === "" && layerImportLines(css).length > 0) return [];
  const opener = `@layer ${layer} {`;
  if (!rest.startsWith(opener)) return [`${file}: aturan harus dibungkus "${opener}"`];
  return closingIndex(rest, opener.length) === rest.length - 1 ? [] : [`${file}: ada isi di luar blok "${opener}"`];
}

/** Indeks `}` yang menutup blok yang dibuka tepat sebelum `from` (kedalaman 1), atau -1. */
function closingIndex(text: string, from: number): number {
  let depth = 1;
  for (let i = from; i < text.length; i += 1) {
    if (text[i] === "{") depth += 1;
    else if (text[i] === "}") {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return -1;
}

const KNOWN_LAYERS = ["reset", "tokens", "base", "components", "patterns", "shell", "pages", "overrides"];
const LAYERED_IMPORT = /@import\s+(?:url\(\s*)?["']([^"']+)["']\s*\)?\s+layer\(\s*([\w-]+)\s*\)\s*;/g;
/** Bentuk yang tersisa setelah stripCssComments (isi string dikosongkan). */
const STRIPPED_LAYERED_IMPORT = /@import\s+(?:url\(\s*)?(?:""|'')\s*\)?\s+layer\(\s*[\w-]+\s*\)\s*;/g;

const withoutBlockComments = (css: string): string => css.replace(/\/\*[\s\S]*?\*\//g, "");

/** Tujuan semua `@import "x" layer(<layer dikenal>);` (urutan kemunculan). */
export function layerImportLines(css: string): string[] {
  return [...withoutBlockComments(css).matchAll(LAYERED_IMPORT)].filter(m => KNOWN_LAYERS.includes(m[2]!)).map(m => m[1]!);
}

/** `@import` selain bentuk berlayer-dikenal dilarang: impor tanpa layer menembus urutan layer. */
function importProblem(file: string, css: string): string | null {
  const imports = withoutBlockComments(css).match(/@import\b[^;]*;/g) ?? [];
  const known = layerImportLines(css).length;
  return imports.length === known ? null : `${file}: @import harus berbentuk "@import ... layer(<layer dikenal>);"`;
}

/** Ukuran ekuivalen-minify (byte): tanpa komentar, spasi/baris baru dilipat, tanpa spasi di sekitar { } ; : , > */
export function minifiedBytes(css: string): number {
  const text = stripCssComments(css).replace(/\s+/g, " ").replace(/\s*([{};:,>])\s*/g, "$1").replace(/;}/g, "}").trim();
  return Buffer.byteLength(text, "utf8");
}
