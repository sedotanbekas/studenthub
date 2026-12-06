import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { DEFAULT_STUDENT_PASSWORD } from "../src/lib/students/constants";

const DIR = path.resolve(__dirname, "..", "public", "panduan");
const pages = readdirSync(DIR).filter((f) => f.endsWith(".html") && !f.startsWith("_"));

interface NavItem { slug: string; title: string }
interface NavGroup { items: NavItem[] }

function loadNav(): NavGroup[] {
  const sandbox: { PANDUAN_NAV?: NavGroup[] } = {};
  vm.runInNewContext(readFileSync(path.join(DIR, "aset", "situs.js"), "utf8"), sandbox);
  assert.ok(sandbox.PANDUAN_NAV, "situs.js harus mengekspor PANDUAN_NAV bila dimuat tanpa document");
  return sandbox.PANDUAN_NAV;
}

function relativeRefs(html: string): string[] {
  const refs: string[] = [];
  for (const m of html.matchAll(/\s(?:href|src)="([^"]*)"/g)) {
    const ref = m[1] ?? "";
    if (/^(?:[a-z][a-z0-9+.-]*:|#|\/\/)/i.test(ref) || ref === "") continue;
    refs.push(ref);
  }
  return refs;
}

test("setiap tautan/aset relatif menunjuk berkas yang ada", () => {
  const missing: string[] = [];
  for (const file of readdirSync(DIR).filter((f) => f.endsWith(".html"))) {
    for (const ref of relativeRefs(readFileSync(path.join(DIR, file), "utf8"))) {
      const target = path.resolve(DIR, decodeURI(ref.split(/[?#]/)[0] ?? ""));
      if (!target.startsWith(DIR) || !existsSync(target)) missing.push(`${file} -> ${ref}`);
    }
  }
  assert.deepEqual(missing, []);
});

test("setiap slug di NAV punya berkas .html", () => {
  const slugs = loadNav().flatMap((g) => g.items.map((i) => i.slug));
  assert.ok(slugs.length >= 19);
  assert.equal(new Set(slugs).size, slugs.length, "slug NAV harus unik");
  for (const slug of slugs) assert.ok(existsSync(path.join(DIR, `${slug}.html`)), `${slug}.html tidak ada`);
});

test("setiap halaman punya <html lang=\"id\"> dan <title>", () => {
  assert.ok(pages.length > 0);
  for (const file of pages) {
    const html = readFileSync(path.join(DIR, file), "utf8");
    assert.match(html, /<html lang="id"/, `${file}: lang`);
    assert.match(html, /<title>[^<]+<\/title>/, `${file}: title`);
  }
});

test("tidak ada string sensitif di situs panduan", () => {
  const forbidden = [DEFAULT_STUDENT_PASSWORD, "38.47.176.211", "uji.studenthub.id"];
  const files = readdirSync(DIR).filter((f) => /\.(html|css|js)$/.test(f))
    .concat(readdirSync(path.join(DIR, "aset")).filter((f) => /\.(css|js)$/.test(f)).map((f) => `aset/${f}`));
  for (const file of files) {
    const text = readFileSync(path.join(DIR, file), "utf8").toLowerCase();
    for (const secret of forbidden) assert.ok(!text.includes(secret.toLowerCase()), `${file} memuat string sensitif`);
  }
});
