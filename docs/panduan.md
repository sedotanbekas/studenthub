# Situs panduan (panduan.studenthub.id)

Halaman statis HTML di `public/panduan/`, disajikan Next. Host `panduan.studenthub.id` dipetakan lewat
`src/lib/panduan/rewrites.ts` (dipakai `next.config.ts`); cadangan: `https://studenthub.id/panduan/<slug>.html`.
Halaman juga bisa dibuka langsung dari `file://`.

## Mengedit halaman
- Salin pola dari `public/panduan/_templat.html` (berkas berawalan `_` tidak diperiksa tes tautan).
- Gaya di `aset/situs.css`; sidebar, pencarian, dan tautan sebelumnya/berikutnya dirender `aset/situs.js` dari array `NAV`.
- Konten utama harus tetap terbaca tanpa JavaScript.

## Aturan tautan
- Folder datar. SEMUA tautan antarhalaman dan aset **relatif** dan memakai `.html`: `kehadiran.html`, `aset/situs.css`, `gambar/x.webp`.
- Jangan pakai `/...` (absolut) atau `../` — tidak jalan di host panduan (rewrite) maupun `file://`.
- Tautan keluar memakai `https://...` penuh. `scripts/panduan-links.test.ts` (ikut `pnpm test:unit`) memeriksa semua tautan/aset.

## Menambah halaman
1. Buat `public/panduan/<slug>.html` dari templat (slug huruf kecil, angka, tanda hubung).
2. Tambahkan entri `{ slug, title, keys, sections }` di `NAV` pada `aset/situs.js` (satu-satunya sumber daftar halaman;
   `sections` = `[["id-h2","Judul bagian"]]` agar ikut tercari).
3. Jalankan `node --import tsx --test scripts/panduan-links.test.ts`.

## Memperbarui gambar
Tangkapan layar ada di `public/panduan/gambar/` (WebP). Ganti berkas dengan nama yang sama atau perbarui `src` + `alt`;
gambar HP memakai `<figure class="gambar hp">`. Ikon situs disalin ke `aset/` (jangan merujuk `../brand/`).

## Dilarang di konten
Password bawaan siswa, IP server, domain akun uji (`uji.studenthub.id`), kunci/token, data pribadi nyata
(nama/NISN/foto siswa asli). Pengecualian: `https://staging.studenthub.id` BOLEH muncul hanya sebagai tautan
demo (persona demo sekali klik, data rekaan) di presentasi, naskah presenter, dan bagian demo — jangan
pernah bersama akun/password uji. Tes tautan menolak beberapa string sensitif, tetapi penulis tetap bertanggung jawab.

## Presentasi untuk calon sekolah
- `presentasi.html` — presentasi web 16:9 (satu berkas, CSS/JS inline, tanpa CDN), `naskah-presenter.html` — naskah cetak A4 untuk penyaji.
  Keduanya `noindex` dan tidak ada di NAV. Tombol demo mengarah ke lingkungan contoh (staging); itu pengecualian yang disengaja dari
  aturan "Dilarang di konten" di atas karena presentasi dibawakan penyaji nonteknis.
- Tombol: `→`/Spasi/PageDown maju, `←`/PageUp mundur, `Home`/`End`, klik kiri-kanan layar atau geser (sentuh); `N` catatan, `P` jendela presenter
  (tersinkron lewat BroadcastChannel + cadangan `storage`, jalan dari `file://`), `F` layar penuh, `B` layar hitam, `C` slide cadangan demo (11A–11C), `?` bantuan.
  Nomor slide ada di hash URL (`#3`, `#11a`).
- Versi tanpa internet: `presentasi-offline.html` dibuat dari `presentasi.html` (gambar jadi data URI, tautan relatif jadi
  `https://panduan.studenthub.id/...`). **Setiap kali `presentasi.html` berubah**, jalankan `node scripts/panduan-offline.mjs` lalu sertakan
  hasilnya di commit (batas 3 MB; skrip gagal bila lebih).
- Gambar yang belum ada (cek lokasi, foto wajah, absen tercatat, impor Excel) memakai ikon ilustrasi; ganti dengan tangkapan layar bila sudah tersedia.
