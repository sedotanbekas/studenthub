// Membuat public/panduan/presentasi-offline.html: satu berkas mandiri (gambar & ikon jadi data URI) agar
// presentasi bisa dibuka dengan klik dua kali tanpa internet. Jalankan: node scripts/panduan-offline.mjs
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "public", "panduan");
const SOURCE = path.join(DIR, "presentasi.html");
const TARGET = path.join(DIR, "presentasi-offline.html");
const ONLINE_BASE = "https://panduan.studenthub.id/";
const MAX_BYTES = 3 * 1024 * 1024;
const MIME = { ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".svg": "image/svg+xml", ".ico": "image/x-icon" };

const cache = new Map();
function dataUri(ref) {
  const file = path.resolve(DIR, decodeURI(ref.split(/[?#]/)[0]));
  if (!file.startsWith(DIR)) throw new Error(`Aset di luar folder panduan: ${ref}`);
  if (!cache.has(file)) {
    const mime = MIME[path.extname(file).toLowerCase()];
    cache.set(file, `data:${mime};base64,${readFileSync(file).toString("base64")}`);
  }
  return cache.get(file);
}

function rewrite(ref) {
  if (ref === "" || /^(?:[a-z][a-z0-9+.-]*:|#|\/\/)/i.test(ref)) return ref;
  const ext = path.extname(ref.split(/[?#]/)[0]).toLowerCase();
  if (MIME[ext]) return dataUri(ref);
  return ONLINE_BASE + ref.replace(/^\.\//, "");
}

const source = readFileSync(SOURCE, "utf8");
let usedImages = 0;
const result = source.replace(/(\s(?:src|href))="([^"]*)"/g, (_, attr, ref) => {
  const next = rewrite(ref);
  if (next.startsWith("data:")) usedImages += 1;
  return `${attr}="${next}"`;
});

writeFileSync(TARGET, result);
const bytes = Buffer.byteLength(result);
console.log(`presentasi-offline.html: ${(bytes / 1024 / 1024).toFixed(2)} MB, ${usedImages} gambar/ikon, ${cache.size} berkas unik`);
if (bytes > MAX_BYTES) {
  console.error("Ukuran melebihi 3 MB; kurangi gambar yang dipakai slide.");
  process.exitCode = 1;
}
