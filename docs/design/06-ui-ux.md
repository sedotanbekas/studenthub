# 06 — Rombak UI/UX "Rapi": spesifikasi tunggal

Status: FINAL untuk eksekusi (2026-12-06). Sumber keputusan: rencana yang disetujui pemilik
(`~/.claude/plans/aku-ingin-kau-rombak-foamy-emerson-…md`, bagian A–F + tabel fase). Dokumen ini menerjemahkan
rencana itu menjadi instruksi kerja yang bisa diikuti **harfiah**. Bila dokumen ini bertentangan dengan
`docs/PLAN.md` atau `CLAUDE.md`, yang berlaku `CLAUDE.md` > `docs/PLAN.md` > dokumen ini. Bila dokumen ini
bertentangan dengan kode yang ada, ikuti dokumen ini lalu catat di laporan ("PENYIMPANGAN").

## 0. Cara memakai dokumen ini (wajib dibaca kuli)

1. Cari baris paketmu di §9 (tabel kepemilikan). Hanya berkas di kolom "boleh dibuat/diubah" yang boleh kamu
   sentuh. Berkas lain = baca saja.
2. Baca bagian yang dirujuk barismu (mis. "§4.6, §8.3"). Nilai, nama, label, dan teks UI di dokumen ini **persis**
   (huruf besar/kecil, tanda baca, elipsis `…`).
3. Selesaikan "Definisi selesai" (§10) dan kirim laporan berformat §10.2. Jangan berhenti dengan "menunggu".
4. Penanda: **BARU** = berkas/fungsi belum ada, kamu yang membuat. `legacy/` = berkas CSS lama yang sedang
   dipindah. "Tetap" = jangan diubah.
5. Aturan repo tetap berlaku: identifier Bahasa Inggris, teks/komentar Bahasa Indonesia, berkas < 800 baris,
   fungsi < 50 baris, tanpa `console.*` (kecuali `src/lib/log.ts` & `scripts/`), aturan murni di `*-rules.ts` +
   test `node:test` ditulis DULU (TDD), mutasi di `withTx`, data ber-`schoolId` lewat `SchoolScope`.

---

## 1. Ringkasan & prinsip

### 1.1 Sasaran rilis
- Bahasa visual baru "Rapi": netral slate tenang + **aksen sekolah** hanya pada aksi utama, navigasi aktif,
  fokus, progres, dan permukaan identitas. Glass, blob, grid kanvas, `data-glass` dihapus. Mode gelap TIDAK.
- Identitas per sekolah: logo, nama tampilan, nama singkat, tagline, 5 warna (sudah ada), bentuk
  (`tegas|seimbang|bulat`), kepadatan (`lega|ringkas`), pasangan huruf (5), halaman masuk `/s/<NPSN>`.
  Sekolah dominan; "didukung studenthub.id" kecil.
- IA dirapikan: satu istilah per konsep, menu bergrup ≤5 item, super admin ±10 item terlihat.
- Beranda per peran yang berisi data & tindakan berikutnya.
- Satu set primitif `src/components/ui/*` yang merender **class lama** (re-skin, bukan ganti nama class).

### 1.2 Laws of UX → keputusan

| Hukum | Keputusan konkret di rilis ini |
|---|---|
| Aesthetic-Usability | Satu bahasa visual (token §2), tanpa efek kaca; layar bersih dulu, baru fitur. |
| Choice Overload / Hick | Grup menu ≤5 item; SA ±10 item terlihat; satu tombol primer per wilayah; aksi ke-3+ ke "Lainnya". |
| Chunking / Miller / Working Memory | Formulir buatan tangan ≤7 isian per grup (`fieldset.form-group`); wizard "Langkah n dari N". |
| Cognitive Load / Occam / Prägnanz | Hapus glass/blob/grid; kartu diam = garis; bayangan hanya lapisan mengambang. |
| Common Region / Proximity / Uniform Connectedness | Kartu bergaris `--border-1`; grup menu berlabel; filter aktif tampil sebagai chip di atas tabel. |
| Similarity | Satu ikon per konsep (§4.17); satu istilah per konsep (§6.1); warna status tetap untuk semua sekolah. |
| Von Restorff | Hanya aksi utama berwarna primer; status selalu warna **+ ikon**. |
| Fitts | HP: target ≥44px selalu (kepadatan `ringkas` hanya `pointer:fine`); tab bar bawah; tombol primer lebar penuh di HP. |
| Doherty Threshold | Umpan balik tekan ≤100ms (`--dur-instant`); >400ms selalu skeleton/progres; muat ulang meredupkan baris lama. |
| Goal-Gradient / Zeigarnik | Checklist "4 dari 6 selesai" (hanya langkah berikutnya primer); kartu "Hari ini" titik Masuk → Pulang. |
| Peak-End | Layar sukses absen: jam tercatat + langkah berikutnya; layar akhir wizard: hasil + langkah berikutnya. |
| Jakob / Mental Model | Pola umum: sidebar kiri + tab bar bawah HP, Ctrl/⌘K "Cari menu", dialog bawah (sheet) di HP. |
| Postel | Login menerima NISN/NPSN/email, spasi & tanda hubung di angka dibuang (`normalizeIdentifier`). |
| Tesler | Kompleksitas pindah ke sistem: turunan warna menjamin kontras; identitas otomatis dari nama resmi. |
| Paradox of the Active User | Teks sebab-akibat satu kalimat di tempat aksi, bukan halaman bantuan. |
| Pareto | Beranda menampilkan 3–5 hal paling sering dipakai; sisanya di menu. |
| Serial Position | Beranda & Akun di ujung menu; "Perlu ditindaklanjuti" paling atas beranda admin. |
| Selective Attention | Iklan tetap satu slot tenang (mitra) di beranda siswa; tanpa pop-up. |
| Flow / Parkinson | Aksi reversibel tanpa formulir langsung jalan + toast (`IMMEDIATE_ACTIONS`). |
| Cognitive Bias (anchoring) | Nilai bawaan aman: `seimbang`, `lega`, `modern`; peringatan bila warna primer mirip merah bahaya. |

### 1.3 Yang TIDAK berubah (pagar keras)
- Kunci modul & URL `/hub/<kunci>` (mis. `school-theme`, `my-attendance`), intent URL (`?absen=1`, `?pulang=1`,
  `?ajukan=`, `?tanggal=`, `?notif=`), tautan push, `manifest` `/hub` (`e2e/pwa.spec.ts` tetap lolos tanpa diubah),
  `href="/pasang"` & `rel="manifest"` di HTML `/hub`.
- Label yang dipakai banyak test dan TETAP: "Senang bertemu lagi." (h2 login umum), "Masuk demo sebagai <persona>",
  combobox "Peran demo", "Keluar demo", "Buka navigasi", "Menu, buka navigasi", nav "Navigasi utama", nav
  "Navigasi cepat", nav "Menu siswa", "Simpan & lanjutkan" (formulir generik non-bahaya), "Lihat detail <nama>",
  "Cari data", "Konfirmasi akun", "Ya, ini saya", "Izinkan perangkat", "Tandai semua dibaca", "Pasang aplikasi".
- Larangan class `ad`, `ads`, `ad-*`, `adv*`, `sponsor*` (`adblock-rules.test.ts` tidak diubah). Pakai
  `partner-*`/`brand-*`.
- Tamu tidak pernah melihat splash; halaman masuk tetap HTML server (PageSpeed 100 di `/hub`).
- Migrasi DB aditif saja.

---

## 2. Token

### 2.1 Lapisan & berkas token
Semua token ada di `src/styles/tokens/` dalam `@layer tokens`. Hanya folder `tokens/` (dan `legacy/`, `print.css`)
yang boleh berisi literal hex/rgb (§3.7). Urutan impor: `primitives.css` → `school.css` → `semantic.css` →
`modes.css`.

Aturan cakupan identitas: selain di `:root`, token sekolah & semantik juga dideklarasikan ulang pada elemen
ber-atribut `data-identity-scope` (dipakai halaman `/s/<npsn>` dan panel pratinjau editor identitas), karena
custom property yang merujuk `var()` lain diselesaikan di elemen tempat ia dideklarasikan.

### 2.2 `src/styles/tokens/primitives.css` (BARU, isi persis)

```css
@layer reset, tokens, base, components, patterns, shell, pages, overrides;
@layer tokens {
  :root {
    --n-0: #ffffff; --n-50: #f8fafc; --n-100: #f1f5f9; --n-200: #e2e8f0; --n-300: #cbd5e1; --n-400: #94a3b8;
    --n-500: #64748b; --n-600: #475569; --n-700: #334155; --n-800: #1e293b; --n-900: #0f172a; --n-950: #020617;
    --space-0: 0; --space-1: 4px; --space-2: 8px; --space-3: 12px; --space-4: 16px; --space-5: 20px;
    --space-6: 24px; --space-8: 32px; --space-10: 40px; --space-12: 48px; --space-16: 64px;
    --text-xs: 0.75rem; --leading-xs: 1rem; --text-sm: 0.875rem; --leading-sm: 1.25rem;
    --text-md: 1rem; --leading-md: 1.5rem; --text-lg: 1.125rem; --leading-lg: 1.625rem;
    --text-xl: 1.25rem; --leading-xl: 1.75rem; --text-2xl: 1.5rem; --leading-2xl: 2rem;
    --text-3xl: 1.875rem; --leading-3xl: 2.375rem; --text-4xl: 2.25rem; --leading-4xl: 2.75rem;
    --weight-regular: 400; --weight-medium: 500; --weight-semibold: 600; --weight-bold: 700; --weight-heavy: 800;
    --tracking-tight: -0.01em; --tracking-tighter: -0.02em; --tracking-caps: 0.06em;
    --font-fallback-sans: "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
    --font-fallback-serif: Georgia, "Times New Roman", serif;
    --dur-instant: 100ms; --dur-fast: 160ms; --dur-base: 240ms; --dur-page: 420ms;
    --ease-out: cubic-bezier(0.22, 1, 0.36, 1); --ease-in-out: cubic-bezier(0.65, 0, 0.35, 1);
    --ease-page: cubic-bezier(0.4, 0, 0.2, 1);
    --status-success-solid: #15803d; --status-success-ink: #14532d; --status-success-soft: #dcfce7; --status-success-line: #15803d;
    --status-warning-solid: #b45309; --status-warning-ink: #78350f; --status-warning-soft: #fef3c7; --status-warning-line: #b45309;
    --status-danger-solid: #b91c1c; --status-danger-ink: #7f1d1d; --status-danger-soft: #fee2e2; --status-danger-line: #dc2626;
    --status-info-solid: #0369a1; --status-info-ink: #0c4a6e; --status-info-soft: #e0f2fe; --status-info-line: #0284c7;
    --shadow-1: 0 1px 2px rgb(15 23 42 / 0.06), 0 1px 3px rgb(15 23 42 / 0.1);
    --shadow-2: 0 4px 12px -2px rgb(15 23 42 / 0.12), 0 2px 4px -2px rgb(15 23 42 / 0.08);
    --shadow-3: 0 12px 32px -8px rgb(15 23 42 / 0.2);
    --shadow-4: 0 24px 64px -16px rgb(15 23 42 / 0.32);
    --overlay: rgb(15 23 42 / 0.5);
    --brand-ink: #0330a6; --brand-hub: #640ae0;
    --border-w: 1px; --focus-w: 3px; --focus-offset: 2px; --tap-min: 44px; --radius-full: 999px;
    --sidebar-w: 272px; --topbar-h: 64px; --topbar-h-mobile: 56px; --tab-bar-h: 64px; --content-max: 1200px;
    --dialog-w: 640px; --dialog-w-lg: 940px;
    --z-ghost: 15; --z-page: 16; --z-ghost-back: 17; --z-topbar: 20; --z-tab-bar: 40; --z-overlay: 50;
    --z-drawer: 60; --z-toast: 70;
  }
}
```
Kontras status (dihitung WCAG 2.x): putih di atas `solid` ≥5.02:1; `ink` ≥9.07:1 di atas putih dan ≥8.15:1 di
atas `soft`; `line` ≥3.19:1 di atas putih. Netral: `--n-600` 7.58:1 di putih / 7.24:1 di kanvas; `--n-500`
4.76:1 di putih / 4.55:1 di kanvas.

### 2.3 `src/styles/tokens/school.css` (BARU)

```css
@layer reset, tokens, base, components, patterns, shell, pages, overrides;
@layer tokens {
  :root, [data-identity-scope] {
    /* = themeVariables(DEFAULT_THEME) — salin dari keluaran skrip, dijaga theme-css.test.ts */
    --primary: …; --primary-hover: …; --primary-press: …; --primary-ink: …; --primary-line: …; --primary-soft: …;
    --on-primary: …; --secondary: …; --secondary-soft: …; --secondary-ink: …; --on-secondary: …;
    --banner: …; --banner-2: …; --on-banner: …; --on-banner-muted: …; --animation: …; --animation-soft: …;
    --logo: …; --on-logo: …;
    --radius-xs: 4px; --radius-sm: 6px; --radius-md: 8px; --radius-lg: 12px; --radius-control: 8px; --radius-badge: 4px;
    --control-h: 48px; --control-h-sm: 40px; --row-h: 56px; --card-pad: 20px; --stack-gap: 16px;
    --cell-pad-y: 12px; --cell-pad-x: 16px;
    --font-body: var(--font-jakarta), var(--font-fallback-sans);
    --font-heading: var(--font-jakarta), var(--font-fallback-sans);
    --font-brand: var(--font-fredoka), var(--font-body);
    --weight-heading: 800;
  }
  [data-shape="tegas"] { --radius-xs: 2px; --radius-sm: 4px; --radius-md: 6px; --radius-lg: 8px; --radius-control: 4px; --radius-badge: 2px; }
  [data-shape="seimbang"] { --radius-xs: 4px; --radius-sm: 6px; --radius-md: 8px; --radius-lg: 12px; --radius-control: 8px; --radius-badge: 4px; }
  [data-shape="bulat"] { --radius-xs: 6px; --radius-sm: 12px; --radius-md: 16px; --radius-lg: 24px; --radius-control: 999px; --radius-badge: 999px; }
  @media (pointer: fine) {
    [data-density="ringkas"] { --control-h: 40px; --control-h-sm: 32px; --row-h: 44px; --card-pad: 16px; --stack-gap: 12px; --cell-pad-y: 8px; --cell-pad-x: 12px; }
  }
  [data-font="modern"] { --font-body: var(--font-jakarta), var(--font-fallback-sans); --font-heading: var(--font-jakarta), var(--font-fallback-sans); --weight-heading: 800; }
  [data-font="ramah"] { --font-body: var(--font-nunito), var(--font-fallback-sans); --font-heading: var(--font-nunito), var(--font-fallback-sans); --weight-heading: 800; }
  [data-font="jelas"] { --font-body: var(--font-lexend), var(--font-fallback-sans); --font-heading: var(--font-lexend), var(--font-fallback-sans); --weight-heading: 700; }
  [data-font="klasik"] { --font-body: var(--font-jakarta), var(--font-fallback-sans); --font-heading: var(--font-lora), var(--font-fallback-serif); --weight-heading: 700; }
  [data-font="teknik"] { --font-body: var(--font-jakarta), var(--font-fallback-sans); --font-heading: var(--font-space-grotesk), var(--font-fallback-sans); --weight-heading: 700; }
}
```
- Nilai `…` = keluaran `node --import tsx -e "import('./src/lib/schools/theme-rules.ts').then(m=>console.log(m.themeVariables(m.DEFAULT_THEME)))"`
  SETELAH perubahan theme-rules (§5.2). Urutan baris sama dengan urutan kunci keluaran.
- `--radius-control`: tombol, chip, segmen, tab-pil, input satu baris, select. Textarea & kotak pesan memakai
  `--radius-md`; badge/status/count memakai `--radius-badge`; kartu, panel, dialog, sheet memakai `--radius-lg`.
- `--font-jakarta|nunito|lexend|lora|space-grotesk|fredoka` dipasang oleh class `next/font` di `<html>` (§3.8).

### 2.4 `src/styles/tokens/semantic.css` (BARU)

```css
@layer reset, tokens, base, components, patterns, shell, pages, overrides;
@layer tokens {
  :root, [data-identity-scope] {
    --surface-canvas: var(--n-50); --surface-1: var(--n-0); --surface-2: var(--n-100); --surface-3: var(--n-200);
    --surface-inverse: var(--n-900); --on-inverse: var(--n-0);
    --text-1: var(--n-900); --text-2: var(--n-700); --text-3: var(--n-600); --text-placeholder: var(--n-500);
    --text-disabled: var(--n-400); --text-on-status: var(--n-0);
    --border-1: var(--n-200); --border-2: var(--n-500);
    --focus-color: var(--primary-ink); --link-color: var(--primary-ink); --link-decoration: none;
    --selection: var(--primary-soft);
    /* Visualisasi data: dipindah VERBATIM dari charts.css baris 2–26 (blok :root), kecuali: */
    --chart-surface: var(--surface-1); /* sisanya: --chart-grid/axis/text & semua --att-* persis seperti lama */
    /* ALIAS LAMA — hanya untuk src/styles/legacy/**; dilarang di berkas baru (css-rules.test). Dihapus penutup fase 4. */
    --bg: var(--surface-canvas); --paper: var(--surface-1); --ink: var(--text-1); --ink-2: var(--text-2);
    --muted: var(--text-3); --line: var(--n-300); --line-soft: var(--border-1);
    --radius: var(--radius-lg); --radius-bar: var(--radius-lg); --shadow: var(--shadow-1);
    --elev-1: 0 0 #0000; --elev-2: var(--shadow-2); --elev-3: var(--shadow-4);
    --focus: var(--focus-color); --focus-glow: transparent; --primary-glow: transparent; --animation-glow: transparent;
    --success: var(--status-success-solid); --success-ink: var(--status-success-ink); --success-soft: var(--status-success-soft);
    --warning: var(--status-warning-solid); --warning-ink: var(--status-warning-ink); --warning-soft: var(--status-warning-soft);
    --danger: var(--status-danger-solid); --danger-ink: var(--status-danger-ink); --danger-soft: var(--status-danger-soft);
    --font: var(--font-body); --font-sans: var(--font-body); --page-duration: var(--dur-page);
    --glass-filter: none; --glass-bar: var(--surface-1); --glass-thick: var(--surface-1); --glass-card: var(--surface-1);
    --glass-drawer: var(--surface-1); --surface-strong: var(--surface-1); --glass-border: var(--border-1);
    --glass-edge: transparent; --glass-rim: 0 0 #0000; --glass-sheen: none;
    --canvas: none; --grid: none; --grid-line: transparent; --grid-size: 28px;
    --blob-1: transparent; --blob-2: transparent; --blob-3: transparent;
  }
}
```
Catatan: tidak pernah `none` untuk token bayangan yang mungkin dipakai di daftar `box-shadow`; pakai `0 0 #0000`.

### 2.5 `src/styles/tokens/modes.css` (BARU) — "Tampilan kontras tinggi"

```css
@layer reset, tokens, base, components, patterns, shell, pages, overrides;
@layer tokens {
  :root[data-contrast="more"], :root[data-contrast="more"] [data-identity-scope] {
    --border-w: 2px; --border-1: var(--n-500); --border-2: var(--n-700); --line: var(--n-500);
    --text-2: var(--n-800); --text-3: var(--n-700); --surface-canvas: var(--n-0);
    --shadow-1: 0 0 #0000; --shadow-2: 0 0 #0000; --shadow-3: 0 0 #0000; --shadow-4: 0 0 #0000;
    --focus-w: 4px; --focus-color: var(--n-900); --link-decoration: underline;
  }
  @media (prefers-contrast: more) {
    :root, [data-identity-scope] { /* SALIN isi blok di atas persis (media query tidak bisa di-OR dengan selektor) */ }
  }
}
```
Perilaku: atribut dipasang `appearanceBoot` (§5.7) dari `localStorage.studenthub_contrast === "more"`; sakelar
"Tampilan kontras tinggi" di footer sidebar (§6.8). `forced-colors` ditangani di `base/focus.css` (§3.3).

### 2.6 Migrasi token lama → baru (dipakai saat memindah CSS dari `legacy/`)

| Lama | Baru | Catatan |
|---|---|---|
| `--bg` | `--surface-canvas` | |
| `--paper` | `--surface-1` | |
| `--ink` / `--ink-2` / `--muted` | `--text-1` / `--text-2` / `--text-3` | placeholder `#64748b` → `--text-placeholder` |
| `--line` | `--border-2` pada kontrol (input, select, textarea, checkbox, tombol sekunder, chip, file-picker); selain itu `--border-1` | |
| `--line-soft` | `--border-1` di border/outline/box-shadow; `--surface-2` di `background` | |
| `--radius` / `--radius-bar` | `--radius-lg` (kartu, panel, dialog, sheet, tile) | |
| `--radius-sm` | `--radius-control` (kontrol) / `--radius-md` (kotak pesan, menu, toast, ikon kotak) | nama `--radius-sm` tetap ada sebagai skala, bukan alias |
| `--shadow`, `--elev-1` | dihapus (kartu diam = garis); lapisan mengambang kecil → `--shadow-1` | |
| `--elev-2` / `--elev-3` | `--shadow-2` (menu, toast, tab bar) / `--shadow-4` (dialog) atau `--shadow-3` (laci, sheet) | |
| `--font`, `--font-sans` | `--font-body`; judul `--font-heading` | |
| `--focus` | `--focus-color` | `--focus-glow` dihapus |
| `--primary-glow`, `--animation-glow` | dihapus (tanpa pendar) | |
| `--success`, `--warning`, `--danger` | `--status-*-solid` | |
| `--success-ink`, `--warning-ink`, `--danger-ink` / `*-soft` | `--status-*-ink` / `--status-*-soft` | |
| hex `#86efac` / `#fcd34d` / `#fca5a5` (garis status) | `--status-success-line`, `--status-warning-line`, `--status-danger-line` | |
| info memakai `--primary-soft/ink/line` | `--status-info-soft/ink/line` | info TIDAK memakai warna primer |
| `--page-duration` | `--dur-page` | |
| semua `--glass-*`, `--surface-strong` | `--surface-1` / `--border-1` / dihapus | `backdrop-filter` dihapus seluruhnya |
| `--canvas`, `--grid*`, `--blob-*` | dihapus; latar = `--surface-canvas` | |
| `--primary*`, `--secondary*`, `--banner*`, `--on-*`, `--animation*`, `--logo` | tetap (token sekolah) | |
| `--brand-ink`, `--brand-hub`, `--chart-*`, `--att-*` | tetap | |
| `color-mix(… #fff)` / `rgb(255 255 255 / x)` dekoratif | token permukaan terdekat | |

### 2.7 Literal → token

| Properti | Aturan |
|---|---|
| `font-size` | 12–13px → `--text-xs`; 14–15px → `--text-sm`; 16px → `--text-md`; 17–19px → `--text-lg`; 20–21px → `--text-xl`; 22–25px → `--text-2xl`; 26–30px → `--text-3xl`; ≥31px → `--text-4xl`. `clamp()` diganti token. `line-height` → `--leading-*` pasangannya. |
| `font-weight` | 400/500/600/700/800 → `--weight-regular/medium/semibold/bold/heavy`; 750 → bold; 900 → heavy; judul → `--weight-heading`. |
| `border-radius` | lihat §2.3 (kontrol/kartu/badge); lingkaran `50%`; tajam `0`. Literal lain DILARANG di luar `legacy/`. |
| durasi | ≤120ms → `--dur-instant`; 150–200ms → `--dur-fast`; 220–340ms → `--dur-base`; 420ms → `--dur-page`. |
| jarak | kelipatan 4 → `--space-*` (disarankan, tidak dijaga test). |
| `z-index` | pakai `--z-*` bila setara dengan daftar §2.2. |
| angka di tabel/statistik | `font-variant-numeric: tabular-nums` (sudah di `base/typography.css` untuk `td`, `.stat-card strong`, `.num`). |

---

## 3. Arsitektur CSS & aturan migrasi legacy

### 3.1 Struktur akhir `src/styles/`
```
src/styles/
  layers.css                         @layer reset,tokens,base,components,patterns,shell,pages,overrides;
  tokens/primitives.css school.css semantic.css modes.css
  base/reset.css typography.css forms.css focus.css
  components/button.css card.css dialog.css field.css tabs.css badge.css state.css toast.css stat.css avatar.css
  patterns/page-header.css data-table.css filter-bar.css list-row.css detail.css form-grid.css wizard.css chart.css
  shell/app-shell.css sidebar.css topbar.css tab-bar.css identity.css splash.css transitions.css
  pages/<fitur>.css                  (daftar §3.3)
  legacy/<berkas lama>.css           (sementara; hilang di akhir fase 4)
  print.css                          (tanpa layer; tetap di tempat, diimpor PALING AKHIR)
```
`src/app/globals.css` DIHAPUS (isinya dipecah DS-1a ke tokens/base/components).

Token domain: warna khusus fitur yang tidak punya padanan semantik (mis. kilau splash, ilustrasi login, pin peta)
TIDAK boleh ditulis sebagai hex di `pages/`/`shell/`/`patterns/`. Paket fase 3–4 boleh membuat SATU berkas
`src/styles/tokens/domain-<nama>.css` (hanya deklarasi custom property dalam `@layer tokens`, diawali baris urutan
layer) dan mengimpornya dari modul yang sama yang mengimpor CSS fiturnya. Nama yang ditetapkan: C5
`domain-brand.css` (splash & ilustrasi login; diimpor `layout.tsx`, ikut anggaran kritis), D1 `domain-monitor.css`,
D2 `domain-documents.css`, D3 `domain-platform.css`, D4 `domain-partner.css`. `#fff` dalam `color-mix()` → `var(--n-0)`.

### 3.2 Aturan layer (wajib setiap berkas CSS selain `print.css`)
- Baris pertama berkas = `@layer reset, tokens, base, components, patterns, shell, pages, overrides;` (pernyataan
  urutan diulang di setiap berkas agar urutan layer benar walau berkas dimuat malas/berbeda urutan).
- Seluruh aturan berkas berada di dalam satu blok layer sesuai foldernya: `tokens/`→`tokens`, `base/reset.css`→
  `reset`, `base/*` lain→`base`, `components/`→`components`, `patterns/`→`patterns`, `shell/`→`shell`,
  `pages/`→`pages`, **`legacy/`→`base`** (legacy kalah dari semua CSS baru, sehingga salinan baru selalu menang).
- `overrides` hanya untuk perbaikan darurat (kosong di akhir rilis).
- Aturan reduced-motion ada di `base/reset.css` (layer pertama, `!important` di layer terendah = paling kuat):
  `@media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation-duration: 0.01ms !important;
  animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; scroll-behavior: auto !important; } }`
- `!important` hanya boleh di `base/reset.css` dan `tokens/modes.css`.
- Komentar CSS maksimal satu baris per blok (anggaran byte mentah; alasan panjang ditulis di dokumen ini).

### 3.3 Peta berkas lama → baru (pemilik & fase)

Fase 1 (DS-1a) memindahkan SEMUA `src/styles/*.css` kecuali `print.css` ke `src/styles/legacy/` (`git mv`, nama sama),
membungkusnya dalam `@layer base { … }` + baris urutan layer, menghapus `student-rounded.css`, dan memecah
`globals.css`. Setelah itu setiap berkas legacy punya SATU pemilik per fase:

| Berkas lama | Tujuan | Pemilik (fase) |
|---|---|---|
| `app/globals.css` `:root` | `tokens/{primitives,school,semantic}.css` | DS-1a (1) |
| `globals.css` `*`, `html`, `body`, `h1–h3`, `p`, `a`, `small`, `svg`, reset tombol, `::selection`, `.sr-only`, `.muted`, `.full-width`, `.wrap`, `.kicker`, `.eyebrow` | `base/reset.css`, `base/typography.css` | DS-1a (1) |
| `globals.css` `:focus-visible` & glow | `base/focus.css` (+ `@media (forced-colors: active)`: outline `Highlight` untuk `:focus-visible`, `[aria-current="page"]` di `.nav-item`/`.tab-item`, border `CanvasText` untuk `.switch-field input`) | DS-1a (1) |
| `globals.css` `input/textarea/select` elemen | `base/forms.css` | DS-1a (1) |
| `globals.css` `.button…`, `.icon-button`, `.text-link`, `.text-button` | `components/button.css` | DS-1a (1) |
| `globals.css` `.field…`, `.check-field`, `.danger-confirm`, `.nested-field`, `.array-entry`, `.lookup`, `.password-input`, `.file-picker`, `.weekday-picker`, `.required` | `components/field.css` | DS-1a (1) |
| `globals.css` `.form-grid` | `patterns/form-grid.css` | DS-1a (1) |
| `globals.css` pesan `.info-message…`, `.skeleton`, `.loader`, keyframes | `components/state.css` | DS-1a (1) |
| `globals.css` `.status`, `.pill`, `.count-badge` | `components/badge.css` | DS-1a (1) |
| `content.css` `.panel`, `.panel-heading`, `.section-label`, `.empty-line`, `.empty-state`, `.empty-icon`, `.stat-grid`, `.stat-card…`, `.stat-icon`, Dialog (`.action-dialog…`, `.dialog-heading/body/footer`) | `components/{card,state,stat,dialog}.css` (hapus dari legacy) | DS-1a (1) |
| `shell.css` `.avatar…`, `.toast` | `components/avatar.css`, `components/toast.css` | DS-1a (1) |
| `monitor.css` `.monitor-tabs`, `.monitor-tab`; `charts.css` `.segmented…` | `components/tabs.css` | DS-1a (1) |
| `charts.css` blok `:root` | `tokens/semantic.css` | DS-1a (1) |
| `student-rounded.css` | dihapus | DS-1a (1) |
| `legacy/glass.css` | dihapus; bagian yang masih perlu (kerangka HP, `.back-button`, `.topbar-mark`, tab bar, `scroll-padding`, `.env-*`) → `shell/*.css`; aturan `.gps-wait` dipindah B1 ke AKHIR `legacy/student.css` (nanti dimigrasi C1) | B1 (2) |
| `legacy/shell.css` | `shell/{app-shell,sidebar,topbar,identity}.css`; bagian Login (`.login-*`, `.demo-picker…`, `.demo-persona…`, `.demo-icon`, `.login-notice…`) DIPINDAH ke `legacy/login.css` (BARU) untuk C5 | B1 (2) |
| `legacy/transitions.css` | `shell/transitions.css` | B1 (2) |
| `legacy/content.css` bagian "Tema sekolah" (`.theme-*`, `.preset-*`, `.color-*`, `.preview-*`) | disalin ke `pages/identity.css` (legacy dibiarkan; dihapus C4) | ID-2 (2) |
| `legacy/student.css` (+ `.gps-wait`) | `pages/student-home.css`, `pages/attendance.css` | C1 (3) |
| `legacy/charts.css`, `legacy/school-charts.css` | `patterns/chart.css`, `pages/school-charts.css`; bagian Dasbor `content.css` (`.dashboard*`, `.attendance-visual`, `.attendance-donut…`, `.chart-legend…`, `.legend-dot`, `.task-list…`, `.role-card…`, `.news-list…`, `.quick-icon`) disalin ke `pages/dashboard.css` | C2 (3) |
| `legacy/content.css` (Tabel & data, Workspace generik, `.view-note`, `.object-content`, `.details-grid…`, `.tag-list`, `.page-heading`, `.heading-actions`) | `patterns/{page-header,data-table,filter-bar,list-row,detail}.css`; lalu C4 MEMECAH sisa `legacy/content.css` menjadi `legacy/content-d2.css` (`.calendar-*`, `.grade-*`, `.report-*`, `.feed-*`), `legacy/content-d3.css` (`.app-identity`, `.identity-*`, `.file-button`, `.app-settings-*`), `legacy/content-d4.css` (`.security-*`, `.reminder-*`, `.push-*`, `.notification-*`, `.task-steps`, `.dialog-footer-inline`) dan menghapus semua selektor yang sudah punya salinan non-legacy (termasuk Tema & Dasbor) | C4 (3) |
| `legacy/wizards.css` | bagian generik (`.wizard-dialog`, `.wizard-steps-bar…`, `.step-mark`, `.wizard-step-intro`, `.wizard-actions…`, `.wizard-fallback`, `.wizard-close-warning`, `.confirm-buttons`) → `patterns/wizard.css`; sisanya tetap untuk D2 | C4 (3) |
| `legacy/login.css`, `legacy/login-art.css` | `pages/login.css` | C5 (3) |
| `legacy/splash.css` | `shell/splash.css` | C5 (3) |
| `legacy/install.css`, `legacy/install-page.css` | `pages/install.css` | C5 (3) |
| `legacy/monitor.css` | `pages/monitor.css` | D1 (4) |
| `legacy/academics.css`, `legacy/wizards.css` (sisa), `legacy/spp.css`, `legacy/content-d2.css` | `pages/academics.css`, `pages/wizards.css`, `pages/spp.css`, `pages/documents.css` (kalender, lembar nilai, dokumen rapor, feed) | D2 (4) |
| `legacy/review.css`, `legacy/accounts.css`, `legacy/roles.css`, `legacy/content-d3.css` | `pages/review.css`, `pages/accounts.css`, `pages/roles.css`, `pages/app-settings.css` | D3 (4) |
| `legacy/campaigns.css`, `legacy/sponsor.css`, `legacy/ads.css`, `legacy/content-d4.css` | `pages/campaigns.css`, `pages/sponsor.css`, `pages/partner.css`, `pages/account.css` | D4 (4) |

Catatan `@media` campuran: saat memecah berkas, satu blok `@media` yang berisi selektor milik beberapa pemilik
dipecah menjadi beberapa blok dengan kondisi sama, masing-masing di berkas pemiliknya.

### 3.4 Aturan impor
- `src/app/layout.tsx` (akar) hanya mengimpor: `layers.css`, `tokens/*`, `base/*`, `components/*`, `shell/*`,
  berkas `legacy/*` yang masih ada, dan `print.css` paling akhir. Urutan: layers →
  tokens (primitives, school, semantic, modes) → base (reset, typography, forms, focus) → components (abjad) →
  shell (app-shell, sidebar, topbar, tab-bar, identity, splash, transitions) → legacy (urutan lama) → print.
- `patterns/*.css` diimpor oleh komponen yang memakainya (mis. `import "@/styles/patterns/data-table.css";` di
  `data-view.tsx`). `form-grid.css` diimpor `src/components/hub/fields.tsx`.
- `pages/<fitur>.css` diimpor oleh modul fitur yang hanya terjangkau lewat `hub-section.tsx` (chunk lazy).
  Pengecualian: `pages/login.css` diimpor `login.tsx`; `pages/install.css` diimpor `install.tsx` dan
  `src/app/pasang/page.tsx`.
- Gaya `app/(shell)/layout.tsx` tidak mengimpor CSS.
- CSS fitur lama (`legacy/*` selain `login`, `login-art`, `splash`, `install`, `shell-sheets`) TIDAK diimpor
  `layout.tsx`; ia diimpor modul fitur yang lazy lewat `hub-section.tsx` (halaman/entri fitur, mis.
  `import "@/styles/legacy/monitor.css";` di `attendance-monitor-page.tsx`; bagian bersama `content.css` di
  `hub-section.tsx`), supaya tidak menghambat render `/hub` tamu (jalur kritis: 205,9 KB → 76,0 KB mentah; jangan
  dinaikkan lagi). Semua layer-nya `@layer base`, jadi urutan muat tidak memengaruhi cascade. Kelas yang dipakai
  kerangka/halaman masuk/lembar (login, shell, toast, banner, lembar push & pasang) HARUS tetap di berkas yang diimpor
  `layout.tsx` (`legacy/shell-sheets.css`, `components/*`, `shell/*`), bukan di berkas fitur.
- Penghapusan baris impor legacy dari `layout.tsx` hanya oleh pemilik `layout.tsx` di fase itu (§9) atau oleh
  langkah "Penutup fase" (§9.3). Paket lain yang mengosongkan berkas legacy mengganti isinya dengan satu baris
  `/* KOSONG — dipindah ke <tujuan>; dihapus penutup fase */` dan TIDAK menyentuh `layout.tsx`.

### 3.5 Definisi "termigrasi"
Sebuah berkas legacy termigrasi bila: (1) semua selektor yang masih dipakai markup sudah ada di berkas non-legacy
yang mematuhi §3.7; (2) berkas legacy kosong (hanya komentar) atau dihapus; (3) tampilan halaman terkait sudah
dicek tangkapan layar 390px & 1280px; (4) `pnpm test:unit` lolos (css-rules + adblock). Class yang tidak dipakai
markup lagi (cek `grep -rn "<class>" src`) boleh dibuang tanpa salinan.

### 3.6 Anggaran (ukuran ekuivalen-minify)
Keputusan orkestrator (penutup fase 4): anggaran awal 45/160 KB adalah perkiraan yang belum pernah diukur; penjaga
sebenarnya adalah PageSpeed. CSS render-blocking tamu kini ±75 KB minify / ±16 KB gzip, dibanding ±245 KB CSS global
sebelum perombakan. Ukuran = teks tanpa komentar, spasi dilipat, tanpa spasi di sekitar `{ } ; : , >`
(`minifiedBytes` di `css-rules.ts`); batas = nilai terukur dibulatkan ke atas kelipatan 5 KB.
- **Kritis ≤ 60 KB** (terukur 55,4 KB): berkas CSS yang diimpor `src/app/layout.tsx` (+ `@import` relatifnya; `node_modules` dikecualikan).
- **Total ≤ 230 KB** (terukur 228,0 KB): semua `*.css` di `src/styles/**` dan `src/app/**`.
- Tes anggaran AKTIF (folder `src/styles/legacy/` sudah dihapus).

### 3.7 `src/lib/frontend/css-rules.test.ts` (BARU, DS-1a) + `src/lib/frontend/css-rules.ts` (BARU, helper murni)
`css-rules.ts` mengekspor (semua murni, diuji di test yang sama):
- `stripCssComments(css: string): string` — buang `/* … */` dan isi string `"…"`/`'…'`.
- `cssDeclarations(css: string): { property: string; value: string }[]` — dari teks tanpa komentar.
- `definedCustomProperties(css: string): Set<string>` — semua `--nama:` yang dideklarasikan.
- `usedCustomProperties(css: string): Set<string>` — semua `var(--nama` yang dipakai.
- `ruleViolations(file: string, css: string): string[]` — pesan pelanggaran aturan 1–4 di bawah.

Test (pesan galat menyebut berkas & isi):
1. Berkas yang diperiksa = semua `.css` di `src/styles/**` dan `src/app/**` KECUALI `src/styles/legacy/**`,
   `src/styles/tokens/**`, `src/styles/print.css`.
2. Aturan: tanpa literal hex (`#[0-9a-fA-F]{3,8}\b`), tanpa fungsi warna (`rgb(`/`rgba(`/`hsl(`/`hsla(`/`hwb(`/`lab(`/`lch(`/`oklab(`/`oklch(`/`color(`) dan tanpa nama warna
   (`white`, `black`, `red`, `green`, `blue`, `gray`/`grey`, `silver`, `orange`, `yellow`, `purple`, `pink`; `transparent`,
   `currentColor`, `inherit`/`initial`/`unset` DIIZINKAN), juga pada fallback `var(--x, <literal>)` (string & `url()` diabaikan); `font-size`/`font`
   tanpa angka `px` (tak peka huruf besar: `14PX` pun ditolak); `border-radius`/`border-*-radius` hanya `0`, `50%`, `inherit`, atau `var(--…)`
   (satu atau beberapa nilai, semuanya memenuhi); `!important` hanya di `base/reset.css`.
3. Setiap berkas (termasuk `tokens/`, tidak termasuk `legacy/` & `print.css`) diawali baris urutan layer persis
   §3.2 dan membungkus aturannya di layer yang sesuai foldernya.
4. Setiap `var(--x)` di berkas yang diperiksa terdefinisi di salah satu `.css` `src/styles/**`, ATAU termasuk
   `RUNTIME_VARS` (daftar tetap di test, tiap entri berkomentar tempat dipasang): `--splash-x`, `--splash-y`,
   `--splash-zoom`, `--splash-ox`, `--splash-oy`, `--splash-mask`, `--splash-a`, `--splash-b`, `--splash-ink`,
   `--splash-glow` (splash.ts / splash-screen.tsx / appearanceBoot), `--school-logo` (appearanceBoot),
   `--i` (splash-screen.tsx), `--ring`, `--att` (attendance-admin/map-markup.ts), `--font-jakarta`,
   `--font-nunito`, `--font-lexend`, `--font-lora`, `--font-space-grotesk`, `--font-fredoka` (class next/font).
   Kuli boleh menambah entri hanya untuk variabel yang benar-benar dipasang JS/inline-style, dengan komentar
   lokasinya.
5. Berkas yang diperiksa tidak memakai token ALIAS LAMA (daftar = semua nama di blok alias §2.4).
6. `src/app/layout.tsx` tidak mengimpor `styles/pages/**` maupun `styles/patterns/**`.
7. Anggaran §3.6 (ukuran ekuivalen-minify; aktif).
8. `theme-css.test.ts` (diubah): blok `:root, [data-identity-scope]` di `tokens/school.css` memuat setiap pasangan
   `themeVariables(DEFAULT_THEME)` persis.

### 3.8 `src/lib/frontend/fonts.ts` (BARU, DS-1a)
```ts
import { Fredoka, Lexend, Lora, Nunito, Plus_Jakarta_Sans, Space_Grotesk } from "next/font/google";
export const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", display: "swap", preload: true });
export const nunito = Nunito({ subsets: ["latin"], variable: "--font-nunito", display: "swap", preload: false });
export const lexend = Lexend({ subsets: ["latin"], variable: "--font-lexend", display: "swap", preload: false });
export const lora = Lora({ subsets: ["latin"], variable: "--font-lora", display: "swap", preload: false });
export const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-space-grotesk", display: "swap", preload: false });
/** Hanya logo kata platform ("studenthub.id", splash, ProviderCredit). */
export const fredoka = Fredoka({ subsets: ["latin"], weight: "700", variable: "--font-fredoka", display: "swap", preload: false });
export const FONT_CLASSNAMES: string = [jakarta, nunito, lexend, lora, spaceGrotesk, fredoka].map(f => f.variable).join(" ");
```
`src/app/layout.tsx`: hapus impor `Fredoka, Plus_Jakarta_Sans` & konstanta `sans/brand`; `<html lang="id"
className={FONT_CLASSNAMES} suppressHydrationWarning>`. Huruf non-bawaan baru diunduh browser saat dipakai.

---

## 4. Komponen primitif `src/components/ui/` (DS-1b, fase 1)

### 4.0 Aturan umum
- Semua berkas `"use client"` kecuali yang murni (`cx.ts`, `icon-paths.ts`, `tabs-keys.ts`). Tanpa barrel
  `index.ts`; impor langsung `@/components/ui/<berkas>`.
- Props bertipe `interface …Props` dengan `readonly`. Tanpa `React.FC`. React 19: `ref` sebagai prop biasa.
- Primitif merender **class lama** (kolom "Markup") agar CSS lama & test tetap berlaku; CSS-nya ditulis DS-1a di
  `components/*.css` sesuai daftar class pada §4.x. DS-1b TIDAK menulis CSS.
- `cx.ts` (BARU): `export function cx(...parts: ReadonlyArray<string | false | null | undefined>): string` —
  gabung bagian truthy dengan spasi. Test `cx.test.ts`: `cx("a", false, null, "b") === "a b"`, `cx() === ""`.
- Peta class → berkas CSS (DS-1a, fase 1): `button.css` = `.button`, varian, `.small-button`, `.large`, `.block`,
  `.selected-button`, `.icon-button`, `.is-sm`, `.text-link`, `.text-button`, `.spinner`; `card.css` = `.panel`,
  `.panel-heading`, `.section-label`, `.empty-line`; `dialog.css` = `.action-dialog`, `::backdrop`, `.dialog-heading`,
  `.dialog-body`, `.dialog-footer`; `field.css` = `.field`, `.field-label`, `.field-hint`, `.field-error`, `.required`,
  `.check-field`, `.switch-field`, `.danger-confirm`, `.password-input`, `.file-picker`, `.weekday-picker`,
  `.nested-field`, `.array-entry`, `.lookup`; `tabs.css` = `.monitor-tabs`, `.view-tabs`, `.monitor-tab`,
  `.segmented`, `.filter-chips`, `.active-filters`, `.chip`, `.chip-remove`; `badge.css` = `.status` (+ `.green`,
  `.amber`, `.red`, `.info`, `.neutral`), `.pill`, `.count-badge`, `.badge-dot`; `state.css` = pesan
  (`.info-message`, `.error-message`, `.success-message`, `.warning-message`), `.empty-state`, `.empty-icon`,
  `.sc-empty`, `.sc-skeleton`, `.sc-skeleton-block`, `.skeleton`, `.loader`, `.is-refreshing`; `toast.css` = `.toast`;
  `stat.css` = `.stat-grid`, `.stat-card`, `.stat-icon`; `avatar.css` = `.avatar` (+ `.small`, `.large`, `.light`),
  `.school-logo`, `.monogram`, `.identity-strip`, `.provider-credit`, `.brand-word`. `.page-heading`/`.heading-actions`
  tetap di legacy sampai C4 membuat `patterns/page-header.css`.
- Fokus: tidak ada `outline: none` di komponen; cincin fokus dari `base/focus.css`.
- Ukuran sentuh: kontrol ≥ `var(--control-h)` (≥44px di HP; `ringkas` hanya `pointer:fine`).

### 4.1 Button & LinkButton — `button.tsx`
```ts
export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "danger-outline";
export type ButtonSize = "sm" | "md" | "lg";
export interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  readonly variant?: ButtonVariant;   // bawaan "secondary"
  readonly size?: ButtonSize;         // bawaan "md"
  readonly icon?: IconName;           // ikon depan (sm 16px, md/lg 18px)
  readonly iconEnd?: IconName;        // ikon belakang (mis. "arrow")
  readonly busy?: boolean;            // disabled + aria-busy="true" + spinner + busyLabel
  readonly busyLabel?: string;        // bawaan "Memproses…"
  readonly block?: boolean;
  readonly selected?: boolean;        // toggle: class selected-button + aria-pressed
  readonly children: ReactNode;
}
export interface LinkButtonProps extends Omit<ComponentProps<typeof HubLink>, "className" | "children"> {
  readonly variant?: ButtonVariant; readonly size?: ButtonSize; readonly icon?: IconName; readonly iconEnd?: IconName;
  readonly block?: boolean; readonly external?: boolean; readonly className?: string; readonly children: ReactNode;
}
```
Markup: `<button type={type ?? "button"} className={cx("button", variant, size==="sm" && "small-button",
size==="lg" && "large", block && "block", selected && "selected-button", className)} disabled={disabled || busy}
aria-busy={busy || undefined} aria-pressed={selected ?? undefined}>`; isi = ikon + `children` (atau
`<span className="spinner" aria-hidden="true" />` + `busyLabel` saat busy). `LinkButton` = `HubLink` (dari
`src/components/hub/hub-link.tsx`, TIDAK diubah; tipe lewat `ComponentProps<typeof HubLink>`) dengan class sama; `external` →
`<a target="_blank" rel="noreferrer">`. CSS (DS-1a `components/button.css`): `.button` tinggi `var(--control-h)`,
radius `--radius-control`, berat semibold, `.primary` (bg `--primary`, teks `--on-primary`, hover `--primary-hover`,
`:active` `--primary-press`), `.secondary` (bg `--surface-1`, garis `--border-2`), `.ghost` (transparan, hover
`--surface-2`), `.danger`, `.danger-outline`, `.small-button` (`--control-h-sm`), `.large` (56px, hanya beranda
siswa & login), `.block`, `.selected-button`, `.spinner` (16px, `border-top-color: currentColor`, animasi spin),
umpan balik `:active { transform: scale(0.98) }` dalam `--dur-instant`.

### 4.2 IconButton — `icon-button.tsx`
```ts
export interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "aria-label"> {
  readonly label: string;             // WAJIB: aria-label & title
  readonly icon: IconName;
  readonly size?: "md" | "sm";        // md 44px (ikon 20), sm 36px (ikon 18; hanya pointer:fine di dalam baris)
  readonly dot?: boolean;             // titik belum dibaca
}
```
Markup: `<button type="button" className={cx("icon-button", size==="sm" && "is-sm", className)} aria-label={label}
title={label}><Icon name={icon} size={…} />{dot && <i className="badge-dot" aria-hidden="true" />}</button>`.

### 4.3 Card — `card.tsx`
```ts
export interface CardProps {
  readonly as?: "section" | "div" | "article";   // bawaan "section"
  readonly title?: ReactNode; readonly level?: 2 | 3; readonly description?: ReactNode;
  readonly actions?: ReactNode; readonly className?: string; readonly children: ReactNode;
}
```
Markup: `<section className={cx("panel", className)} aria-labelledby={title ? id : undefined}>` + bila `title`:
`<div className="panel-heading"><div><h2|h3 id={id}>{title}</h2>{description && <p>{description}</p>}</div>{actions}</div>`
lalu `children`. `id` dari `useId()`. CSS `.panel`: bg `--surface-1`, `var(--border-w) solid var(--border-1)`,
radius `--radius-lg`, padding `--card-pad`, gap `--stack-gap`, TANPA bayangan.

### 4.4 Dialog — `dialog.tsx`
```ts
export interface DialogProps {
  readonly title: ReactNode; readonly eyebrow?: string;
  readonly onClose: () => void;
  readonly busy?: boolean;                  // Esc/X/tutup native diabaikan selama busy
  readonly size?: "md" | "lg" | "full";     // md = --dialog-w, lg = --dialog-w-lg, full = layar penuh di ≤760px
  readonly variant?: "modal" | "sheet";     // sheet = lembar bawah di ≤760px (modal di layar lebar)
  readonly closeLabel?: string;             // bawaan "Tutup"
  readonly role?: "dialog" | "alertdialog";
  readonly className?: string;              // class tambahan lama: "detail-dialog", "wizard-dialog", "acad-dialog"
  readonly children: ReactNode;             // isi: DialogBody/DialogFooter atau <form> yang memuat keduanya
}
export function DialogBody(props: { readonly className?: string; readonly children: ReactNode }): JSX.Element;   // <div className="dialog-body …">
export function DialogFooter(props: { readonly wrap?: boolean; readonly children: ReactNode }): JSX.Element;      // <div className="dialog-footer [wrap]">
```
Markup: `<dialog ref className={cx("action-dialog", className)} data-size={size} data-variant={variant}
aria-labelledby={titleId} role={role === "alertdialog" ? "alertdialog" : undefined}>` →
`<div className="dialog-heading"><div>{eyebrow && <span className="eyebrow">{eyebrow}</span>}<h2 id={titleId}>{title}</h2></div><IconButton label={closeLabel} icon="close" disabled={busy} onClick={onClose} /></div>` → `children`.
Perilaku (gabungan perilaku `ActionDialog`/`Modal`/`WizardDialog` sekarang):
1. `useLayoutEffect` (bukan `useEffect`): simpan `opener = document.activeElement` SEBELUM `showModal()`; saat
   cleanup (unmount) `close()` bila masih `open`, lalu `if (opener instanceof HTMLElement && opener.isConnected)
   opener.focus({ preventScroll: true })`.
2. `onCancel`: bila `!isOwnDialogCancel(e)` (`src/lib/frontend/dialog-events.ts`) → abaikan; selain itu
   `e.preventDefault()`; bila `!busy` → `onClose()`.
3. Event native `close` saat komponen masih terpasang (mis. Esc ganda Chrome): bila `busy` → `showModal()` lagi;
   selain itu `onClose()`.
4. Fokus awal = elemen `[data-autofocus]` pertama (diberi fokus tepat setelah `showModal()`), selain itu bawaan
   browser. Di dalam Dialog pakai `data-autofocus`, JANGAN `autoFocus` (React hanya memfokus saat mount, sebelum
   dialog terbuka, sehingga diabaikan). Saat tutup, fokus dikembalikan ke pembuka
   oleh langkah 1 (tidak mengandalkan bawaan `<dialog>`, yang hilang bila dialog di-unmount).
5. CSS: radius `--radius-lg`, `--shadow-4`, `::backdrop` `var(--overlay)`, kepala & kaki sticky, animasi masuk
   `opacity`+`translateY(8px)` dalam `--dur-base`; `[data-variant="sheet"]` di ≤760px: menempel bawah, lebar penuh,
   radius atas saja, `max-height: 92dvh`, masuk dari bawah. `.dialog-footer` di ≤640px kolom terbalik, tombol penuh.

### 4.5 Field, Input, Select, Textarea, Checkbox, Switch — `field.tsx`
```ts
export interface FieldProps {
  readonly label: ReactNode; readonly hint?: ReactNode; readonly error?: string | null;
  readonly required?: boolean; readonly className?: string; readonly children: ReactNode;   // satu kontrol
}
export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  readonly options: readonly { readonly value: string; readonly label: string }[]; readonly placeholder?: string;
}
export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> { readonly label: ReactNode; readonly hint?: ReactNode }
export interface SwitchProps { readonly label: ReactNode; readonly hint?: ReactNode; readonly checked: boolean; readonly onChange: (checked: boolean) => void; readonly disabled?: boolean }
export function Input(props: InputHTMLAttributes<HTMLInputElement>): JSX.Element;
export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>): JSX.Element;
```
Markup `Field`: `<div className={cx("field", className)}><label className="field-label" htmlFor={controlId}>{label}{required &&
<span className="required" aria-hidden="true"> *</span>}</label>{children}{hint && <small className="field-hint"
id={hintId}>{hint}</small>}{error && <span className="field-error" id={errorId} role="alert">{error}</span>}</div>`.
Label hanya berisi teks label (+ penanda wajib); hint & galat DI LUAR `<label>` dan dirujuk lewat `aria-describedby`
(agar pembaca layar tidak membacanya dua kali). `FieldContext` (internal) membawa `{ controlId, describedBy,
invalid, required }`; `Input/Select/Textarea` di dalam `Field` memakai `id={props.id ?? controlId}` dan
menggabungkan `aria-describedby`, `aria-invalid`, `required` dari konteks. Bila pemanggil memberi `id` sendiri pada
kontrol, `htmlFor` label tidak lagi cocok: jangan lakukan itu di dalam `Field`. `Checkbox`: `<label className="check-field">
<input type="checkbox" …/><span>{label}{hint && <small>{hint}</small>}</span></label>`. `Switch`: `<label
className="switch-field"><span>{label}{hint && <small>{hint}</small>}</span><input type="checkbox" role="switch"
checked onChange={e => onChange(e.target.checked)} disabled /></label>` (CSS menggambar trek 46×28 + jempol;
`forced-colors` di `base/focus.css`).

### 4.6 Tabs — `tabs.tsx` + `tabs-keys.ts` (+ `tabs-keys.test.ts`)
```ts
export interface TabOption<T extends string> { readonly value: T; readonly label: string; readonly count?: number; readonly disabled?: boolean }
export interface TabsProps<T extends string> {
  readonly options: readonly TabOption<T>[]; readonly value: T | undefined; readonly onChange: (value: T) => void;
  readonly label: string;                     // aria-label grup
  readonly variant?: "tabs" | "segmented";    // bawaan "tabs"
  readonly idPrefix?: string;                 // id tab = `${idPrefix}-${value}` (bawaan "tab")
  readonly panelId?: string;                  // aria-controls tab aktif (variant tabs)
  readonly className?: string;
}
// tabs-keys.ts (murni)
export function targetIndex(key: string, index: number, disabled: readonly boolean[], vertical: boolean): number | null;
```
- `variant="tabs"`: `<div role="tablist" aria-label className={cx("monitor-tabs view-tabs", className)}>`, tombol
  `role="tab" id aria-selected aria-controls={aktif ? panelId : undefined} tabIndex={aktif ? 0 : -1}
  className="monitor-tab"`, label + (`count` → `<span className="count-badge">`). Panah Kiri/Kanan, Home, End.
- `variant="segmented"`: `<div role="radiogroup" aria-label className={cx("segmented", className)}>`, tombol
  `role="radio" aria-checked tabIndex className={aktif ? "on" : undefined}`. Panah 4 arah + Home/End; pilihan aktif
  digulir ke tengah bila kontrol meluap (perilaku `Segmented` sekarang).
- Keduanya: aktivasi otomatis (panah = pilih + pindah fokus), melingkar. Opsi `disabled` DILEWATI keyboard: Home →
  opsi aktif pertama, End → opsi aktif terakhir, panah → opsi aktif berikutnya searah (melingkar); semua nonaktif → null.
- Tab stop (roving `tabIndex={0}`): opsi terpilih bila tidak nonaktif; selain itu opsi aktif pertama.
- Test `tabs-keys.test.ts`: Home→0, End→count-1, ArrowRight melingkar dari akhir ke 0, ArrowLeft dari 0 ke akhir,
  ArrowUp/Down hanya bila `vertical`, tombol lain → null, daftar kosong → null; kasus lewati-nonaktif: Home/End
  melewati ujung nonaktif, panah melewati nonaktif & melingkar, semua nonaktif → null.

### 4.7 Badge & CountBadge — `badge.tsx`
```ts
export type BadgeTone = "success" | "warning" | "danger" | "info" | "neutral";
export interface BadgeProps { readonly tone: BadgeTone; readonly icon?: boolean; readonly children: ReactNode }   // icon bawaan true
export interface CountBadgeProps { readonly count: number; readonly label?: string }
```
Markup `Badge`: `<span className={`status ${LEGACY[tone]}`}>{icon && <Icon name={TONE_ICON[tone]} size={14} />}{children}</span>`
dengan `LEGACY = { success: "green", warning: "amber", danger: "red", info: "info", neutral: "neutral" }`,
`TONE_ICON = { success: "check-circle", warning: "alert", danger: "x-circle", info: "info" }`; `neutral` tidak
pernah berikon. Warna dari `--status-*-soft/ink/line` (neutral: `--surface-2`/`--text-2`/`--border-1`).
`CountBadge`: `<b className="count-badge" aria-label={label}>{badgeLabel(count)}</b>` (`badgeLabel` dari
`src/lib/frontend/badge-poll-rules.ts`, "99+"); `count <= 0` → `null`.

### 4.8 EmptyState, ErrorState, Skeleton — `state.tsx`
```ts
export interface EmptyStateProps { readonly icon?: IconName; readonly title: string; readonly text?: string; readonly action?: ReactNode; readonly size?: "page" | "panel" }
export interface ErrorStateProps { readonly message: string; readonly title?: string; readonly onRetry?: () => void; readonly retryLabel?: string; readonly size?: "page" | "inline"; readonly className?: string }
export interface SkeletonProps { readonly lines?: number; readonly block?: boolean; readonly label?: string }   // label → role=status; tanpa label → aria-hidden
```
Markup:
- `EmptyState size="page"` (bawaan): `<div className="empty-state"><span className="empty-icon"><Icon size={28}/></span><h3>{title}</h3>{text && <p>{text}</p>}{action}</div>`;
  `size="panel"`: `<div className="sc-empty"><span className="empty-icon"><Icon size={24}/></span><p>{title}</p>{action}</div>`.
- `ErrorState size="inline"` (bawaan): `<div className={cx("error-message", className)} role="alert"><span>{message}</span>{onRetry && <button type="button" className="text-button" onClick={onRetry}>{retryLabel ?? "Coba lagi"}</button>}</div>`;
  `size="page"`: `<div className="empty-state"><span className="empty-icon"><Icon name="refresh" size={28}/></span><h3>{title ?? "Data belum berhasil dimuat"}</h3><p role="alert">{message}</p>{onRetry && <Button onClick={onRetry}>Coba lagi</Button>}</div>`.
- `Skeleton`: `<div className="sc-skeleton" {...(label ? { role: "status", "aria-label": label } : { "aria-hidden": true })}>{block && <div className="skeleton sc-skeleton-block"/>}{lines × <div className="skeleton"/>}</div>` (bawaan `lines=3`).

### 4.9 Toast — `toast.tsx`
```ts
export interface ToastProps { readonly message: string; readonly tone?: "neutral" | "success" | "danger" }
```
Markup: `<div className="toast" role="status" data-tone={tone}>{message}</div>`. Penampung tetap satu di `HubShell`
(`session.setNotice`), hilang otomatis seperti sekarang. CSS: `--surface-inverse`/`--on-inverse`, radius `--radius-md`,
`--shadow-2`, di atas tab bar di ≤760px, `z-index: var(--z-toast)`.

### 4.10 Stat — `stat.tsx`
```ts
export interface StatProps { readonly label: string; readonly value: string; readonly icon?: IconName; readonly note?: string; readonly href?: string; readonly loading?: boolean }
```
Markup (sama dengan `Stat` di `dashboard.tsx`): `<div className="stat-card"><div><span>{label}</span>{icon && <span
className="stat-icon"><Icon name={icon} size={20}/></span>}</div><strong>{loading ? "—" : value}</strong>{note &&
<small>{note}</small>}</div>`; `href` → bungkus `HubLink className="stat-card is-link"`. Angka tabular.

### 4.11 Avatar & SchoolLogo — `avatar.tsx`
```ts
export interface AvatarProps { readonly name: string; readonly size?: "sm" | "md" | "lg"; readonly tone?: "default" | "light" }
export interface SchoolLogoProps {
  readonly name: string; readonly logoUrl: string | null;
  readonly fallback: string;                       // teks monogram dari monogram(name) (identity-rules, dihitung pemanggil)
  readonly size?: 32 | 48 | 64 | 96 | 128;         // bawaan 48
  readonly alt?: string;                           // bawaan "" (dekoratif; nama tampil di sebelahnya)
}
export function logoSrc(logoUrl: string, px: number): string;   // tambah `&size=` 128 (≤64px), 256 (≤128px), 512
```
Markup `Avatar`: `<span className={cx("avatar", size==="sm" && "small", size==="lg" && "large", tone==="light" && "light")}
aria-hidden="true">{initials(name)}</span>`. `SchoolLogo`: logo → `<img className="school-logo" src={logoSrc(logoUrl,
size)} width={size} height={size} alt={alt} decoding="async" />`; tanpa logo → `<span className="school-logo monogram"
data-size={size} aria-hidden="true">{fallback}</span>` (latar `--logo`, teks `--on-logo`). Radius `--radius-md`.

### 4.12 ProviderCredit & IdentityStrip — `provider-credit.tsx`, `identity-strip.tsx`
```ts
export interface ProviderCreditProps { readonly tone?: "default" | "on-banner" }
export interface IdentityStripProps { readonly name: string; readonly logoUrl: string | null; readonly fallback: string; readonly caption?: string; readonly size?: "sm" | "md" }
```
- `ProviderCredit`: `<p className={cx("provider-credit", tone === "on-banner" && "on-banner")}>didukung <span
  className="brand-word">studenthub.id</span></p>` (teks persis; `--text-xs`, `--font-brand` untuk `brand-word`).
- `IdentityStrip`: `<div className={cx("identity-strip", size==="sm" && "is-sm")}><SchoolLogo name logoUrl fallback
  size={size==="sm" ? 32 : 48} /><span><strong>{name}</strong>{caption && <small>{caption}</small>}</span></div>`.

### 4.13 PageHeader — `page-header.tsx`
```ts
export interface PageHeaderProps { readonly title: string; readonly description?: ReactNode; readonly actions?: ReactNode; readonly embedded?: boolean }
```
Markup: `<div className={cx("page-heading", embedded && "embedded")}>{!embedded && <div><h1>{title}</h1>{description
&& <p>{description}</p>}</div>}{actions && <div className="heading-actions">{actions}</div>}</div>`. Aturan isi §8.1.

### 4.14 FilterChips — `filter-chips.tsx`
```ts
export interface ChipOption { readonly value: string; readonly label: string }
export interface FilterChipsProps { readonly label: string; readonly options: readonly ChipOption[]; readonly value: string | undefined; readonly onChange: (value: string) => void }
export interface ActiveFilter { readonly key: string; readonly label: string }   // "Status: Menunggu"
export interface ActiveFiltersProps { readonly filters: readonly ActiveFilter[]; readonly onRemove: (key: string) => void; readonly onClear?: () => void }
```
`FilterChips` = `Tabs variant="segmented"` dengan `className="filter-chips"`. `ActiveFilters`: `<ul className="active-filters"
aria-label="Filter aktif">` berisi `<li><span className="chip">{label}<button type="button" className="chip-remove"
aria-label={`Hapus filter ${label}`}><Icon name="close" size={14}/></button></span></li>` + tombol teks "Hapus semua".

### 4.15 Icon — `icon-paths.ts` + `icon.tsx`
```ts
// icon-paths.ts (murni)
export const ICON_PATHS = { …60 entri… } as const satisfies Readonly<Record<string, string>>;
export type IconName = keyof typeof ICON_PATHS;
export const isIconName = (value: string): value is IconName => Object.hasOwn(ICON_PATHS, value);
export const asIconName = (value: string): IconName => (isIconName(value) ? value : "report");
// icon.tsx
export interface IconProps { readonly name: IconName; readonly size?: number; readonly label?: string; readonly className?: string; readonly style?: CSSProperties }
```
`Icon`: `<svg width height viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75"
strokeLinecap="round" strokeLinejoin="round" className style {...(label ? { role: "img", "aria-label": label } :
{ "aria-hidden": "true" })}><path d={ICON_PATHS[name]} /></svg>`.
`src/components/hub/icon.tsx` (lama) menjadi pembungkus: `export function Icon({ name, ...rest }: { name: string;
size?: number; style?: CSSProperties }) { return <UiIcon name={asIconName(name)} {...rest} />; }` + tetap
`export { Brand, BrandMark } from "./branding";`. Kode baru wajib mengimpor `@/components/ui/icon` (bertipe).

Nama yang SUDAH ada (42, path tetap persis seperti `src/components/hub/icon.tsx` sekarang): `grid users check book
report wallet megaphone calendar settings history school heart image chart bell shield search arrow chevron back
palette copy contrast print down plus close logout menu sun download upload refresh eye key mail eye-off help spark
leaf camera location`.

Nama BARU (18) — path dari Lucide v0.469.0 (ISC), dikonversi ke satu `d` (lingkaran/persegi → busur):

| IconName | Lucide | `d` |
|---|---|---|
| `clipboard` | clipboard-list | `M9 2h6a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1z M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2 M12 11h4 M12 16h4 M8 11h.01 M8 16h.01` |
| `receipt` | receipt | `M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8 M12 17.5v-11` |
| `user` | user | `M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2 M8 7a4 4 0 1 0 8 0a4 4 0 1 0-8 0` |
| `graduation` | graduation-cap | `M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z M22 10v6 M6 12.5V16a6 3 0 0 0 12 0v-3.5` |
| `target` | target | `M2 12a10 10 0 1 0 20 0a10 10 0 1 0-20 0 M6 12a6 6 0 1 0 12 0a6 6 0 1 0-12 0 M10 12a2 2 0 1 0 4 0a2 2 0 1 0-4 0` |
| `banknote` | banknote | `M4 6h16a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z M10 12a2 2 0 1 0 4 0a2 2 0 1 0-4 0 M6 12h.01 M18 12h.01` |
| `log-in` | log-in | `M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4 M10 17l5-5-5-5 M15 12H3` |
| `lock` | lock | `M5 11h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2z M7 11V7a5 5 0 0 1 10 0v4` |
| `building` | building-2 | `M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2 M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2 M10 6h4 M10 10h4 M10 14h4 M10 18h4` |
| `alert` | triangle-alert | `M21.73 18l-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3 M12 9v4 M12 17h.01` |
| `info` | info | `M2 12a10 10 0 1 0 20 0a10 10 0 1 0-20 0 M12 16v-4 M12 8h.01` |
| `check-circle` | circle-check | `M2 12a10 10 0 1 0 20 0a10 10 0 1 0-20 0 M9 12l2 2 4-4` |
| `x-circle` | circle-x | `M2 12a10 10 0 1 0 20 0a10 10 0 1 0-20 0 M15 9l-6 6 M9 9l6 6` |
| `more` | ellipsis | `M11 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0 M18 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0 M4 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0` |
| `filter` | filter | `M22 3H2l8 9.46V19l4 2v-8.54z` |
| `switch` | chevrons-up-down | `M7 15l5 5 5-5 M7 9l5-5 5 5` |
| `clock` | clock | `M2 12a10 10 0 1 0 20 0a10 10 0 1 0-20 0 M12 6v6l4 2` |
| `map` | map | `M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z M15 5.764v15 M9 3.236v15` |

Komentar di atas `ICON_PATHS`: `/* Ikon baru: Lucide v0.469.0 (ISC License, https://lucide.dev/license). */`.

### 4.16 Pembungkus tipis (dikerjakan pemiliknya, §9)

| Komponen lama | Menjadi | Pemilik | Yang WAJIB dipertahankan |
|---|---|---|---|
| `ActionDialog` (`action-dialog.tsx`) | `Dialog` + `<form>` berisi `DialogBody`/`DialogFooter` | C4 | eyebrow "LIHAT INFORMASI"/"KELOLA DATA", `closeLabel="Tutup dialog"`, "Simpan & lanjutkan" (non-bahaya), pesan demo, `Details` hasil |
| `RecordDialog` (di `workspace.tsx`) | `record-dialog.tsx` BARU, `Dialog variant="sheet" className="detail-dialog"` | C4 | `closeLabel="Tutup detail"`, eyebrow "INFORMASI LENGKAP", tombol aksi baris, "Cetak / PDF", "Selesai" |
| `Modal` (`academics/form-kit.tsx`) | `Dialog className="acad-dialog"` | C4 | `closeLabel="Tutup"` |
| `WizardDialog` (`wizards/wizard-kit.tsx`) | `Dialog className="wizard-dialog"` + `ol.wizard-steps-bar` + label "Langkah n dari N" | C4 | `useCloseGuard`, `fallback` |
| `ViewTabs` (`workspace-parts.tsx`) | `Tabs variant="tabs" idPrefix="view-tab" panelId="view-panel"` | C4 | id `view-tab-<op.id>`, `aria-label="Tampilan data"` |
| `Segmented` (`charts/segmented.tsx`) | `Tabs variant="segmented"` | C2 | API `Segmented` tetap (pemanggil tidak berubah) |
| `PanelError/PanelSkeleton/PanelEmpty` (`school-charts/panel-state.tsx`) | `ErrorState className="sc-error"` / `Skeleton` / `EmptyState size="panel"` | C2 | class `sc-error`, `sc-skeleton`, `sc-empty` |
| `Empty` (di `workspace.tsx`) | `EmptyState` | C4 | |
| `Stat` (di `dashboard.tsx`) | `ui/stat.tsx` | C2 | |
| `Status` (di `data-view.tsx`) | `Badge` (nada dari regex lama) | C4 | teks `display(value)` |

### 4.17 Satu ikon per konsep

| Konsep | IconName | | Konsep | IconName |
|---|---|---|---|---|
| Beranda | `grid` | | Sekolah, Sekolah wilayah | `school` |
| Kehadiran | `check` | | Pengguna | `users` |
| Izin & sakit | `clipboard` | | Sponsor | `heart` |
| Rapor | `report` | | Tinjauan iklan | `image` |
| Tagihan | `receipt` | | Tinjauan top-up | `banknote` |
| Kalender, Kalender nasional | `calendar` | | Riwayat masuk | `log-in` |
| Siswa | `graduation` | | Peran & hak akses | `shield` |
| Akademik | `book` | | Kampanye | `target` |
| Pengumuman | `megaphone` | | Saldo | `wallet` |
| Analitik, Analitik SPP | `chart` | | Profil perusahaan | `building` |
| Pengaturan sekolah/aplikasi | `settings` | | Profil | `user` |
| Identitas sekolah | `palette` | | Notifikasi | `bell` |
| Admin & guru | `key` | | Keamanan akun | `lock` |
| Riwayat aktivitas (+ platform) | `history` | | Status sukses/peringatan/bahaya/info | `check-circle`/`alert`/`x-circle`/`info` |
| Aksi: Absen masuk / Absen pulang | `location` / `logout` | | Aksi: Cari, Filter, Lainnya, Ganti sekolah | `search`, `filter`, `more`, `switch` |
| Jam / Hari ini | `clock` | | Peta kehadiran | `map` |

---

## 5. Identitas sekolah

### 5.1 `src/lib/schools/identity-rules.ts` (BARU, murni, ID-1 — test DULU di `identity-rules.test.ts`)
```ts
export const SHAPES = ["tegas", "seimbang", "bulat"] as const;            export type Shape = (typeof SHAPES)[number];
export const DENSITIES = ["lega", "ringkas"] as const;                    export type Density = (typeof DENSITIES)[number];
export const FONT_PAIRS = ["modern", "ramah", "jelas", "klasik", "teknik"] as const; export type FontPair = (typeof FONT_PAIRS)[number];
export const DISPLAY_NAME_MIN = 2, DISPLAY_NAME_MAX = 60, SHORT_NAME_MIN = 2, SHORT_NAME_MAX = 24, TAGLINE_MAX = 100;
export const PUBLIC_LOGO_SIZES = [128, 256, 512] as const;
export const APPEARANCE_STORAGE_KEY = "studenthub_identity";
export const LOGO_PATH_PATTERN = /^\/api\/v1\/public\/schools\/[a-z0-9]+\/logo\?v=\d+$/;
export const SCHOOL_NPSN_PATTERN = /^\d{8}$/;
export const RESERVED_PUBLIC_NPSN: readonly string[];   // ["00000000"] = sekolah demo, tak pernah milik sekolah nyata
export function isPublicNpsn(value: string): boolean;     // 8 digit DAN bukan RESERVED_PUBLIC_NPSN
export const THEME_VARIABLE_NAMES: readonly string[];   // = Object.keys(themeVariables(DEFAULT_THEME))
export interface StoredIdentity { readonly displayName: string | null; readonly shortName: string | null; readonly tagline: string | null; readonly shape: string | null; readonly density: string | null; readonly fontPair: string | null }
export interface SchoolIdentity { readonly displayName: string; readonly shortName: string; readonly tagline: string | null; readonly shape: Shape; readonly density: Density; readonly fontPair: FontPair }
export const DEFAULT_IDENTITY: { readonly shape: Shape; readonly density: Density; readonly fontPair: FontPair };   // seimbang, lega, modern
export const EMPTY_STORED_IDENTITY: StoredIdentity;     // semua null
export function isShape(v: unknown): v is Shape;  export function isDensity(v: unknown): v is Density;  export function isFontPair(v: unknown): v is FontPair;
export function normalizeDisplayName(input: string): string | null;          // null = tidak sah
export function normalizeShortName(input: string): string | null;
export function normalizeTagline(input: string): { readonly ok: true; readonly value: string | null } | { readonly ok: false };
export function defaultShortName(name: string): string;
export function resolveIdentity(stored: Partial<StoredIdentity> | null | undefined, schoolName: string): SchoolIdentity;
export function sameStoredIdentity(a: StoredIdentity, b: StoredIdentity): boolean;
export function monogram(name: string): string;
export function identityAttributes(i: Pick<SchoolIdentity, "shape" | "density" | "fontPair">): { readonly "data-shape": Shape; readonly "data-density": Density; readonly "data-font": FontPair };
export function identityVariables(colors: SchoolThemeColors): Record<string, string>;   // = themeVariables(resolveTheme(colors))
export function schoolLogoUrl(schoolId: string, logoUpdatedAt: Date | null): string | null;   // "/api/v1/public/schools/<id>/logo?v=<ms>"
export function schoolLoginPath(npsn: string | null): string | null;                           // "/s/<npsn>" bila 8 digit
export interface Appearance { readonly v: 1; readonly shape: Shape; readonly density: Density; readonly font: FontPair; readonly vars: Readonly<Record<string, string>>; readonly logo: string | null; readonly name: string; readonly loginPath: string | null }
export function buildAppearance(input: { readonly colors: SchoolThemeColors; readonly identity: SchoolIdentity; readonly logoUrl: string | null; readonly loginPath: string | null }): Appearance;
export function serializeAppearance(a: Appearance): string;
export function parseAppearance(raw: string | null): Appearance | null;
export function primaryClash(hex: string): boolean;
```
Perilaku:
- Teks (`displayName`, `shortName`): tolak bila mengandung karakter kontrol C0/C1 (U+0000–001F, U+007F–009F), override bidi (U+202A–202E, U+2066–2069),
  karakter lebar-nol (U+200B–200F, U+2060, U+FEFF), atau `<`/`>`;
  rapatkan spasi beruntun jadi satu, `trim`; sah bila panjang dalam batas. `tagline`: berisi `\n`/`\r` → `{ok:false}`;
  kosong setelah dirapikan → `{ok:true, value:null}`; > 100 → `{ok:false}`; kontrol/`<>` → `{ok:false}`.
- `defaultShortName(name)`: rapikan spasi; ≤ 24 → apa adanya; selain itu kumpulkan kata selama panjang ≤ 23 lalu
  tambah `…`; kata pertama > 23 → 23 huruf pertama + `…`.
- `resolveIdentity`: `displayName` = tersimpan yang sah, selain itu nama resmi (dirapikan, boleh > 60);
  `shortName` = tersimpan yang sah, selain itu `defaultShortName(displayName)`; `tagline` = tersimpan yang sah atau
  `null`; enum tak dikenal → `DEFAULT_IDENTITY`.
- `monogram`: kata = pisah spasi, buang selain huruf/angka Unicode; tanpa kata → `"S"`; ≥2 kata → huruf pertama 2
  kata pertama; 1 kata → 2 huruf pertama; `toLocaleUpperCase("id-ID")`; aman surrogate (`[...kata][0]`).
- `buildAppearance`: `name` = `identity.shortName` (selalu ≤ 24), `vars` = `identityVariables(colors)`, `shape`/
  `density`/`font` dari identitas.
- `parseAppearance`: JSON tidak sah, `v !== 1`, enum salah, `vars` tidak memuat TEPAT semua `THEME_VARIABLE_NAMES`
  bernilai `#rrggbb`, `logo` bukan `null`/`LOGO_PATH_PATTERN`, `name` bukan string 1–60 tanpa karakter terlarang (pola yang sama; `<`/`>` ikut ditolak), atau
  `loginPath` bukan `null`/`^/s/\d{8}$` → **`null` seluruhnya** (gagal tertutup).
- `primaryClash(hex)`: HSL; `true` bila `s ≥ 0.45`, `0.2 ≤ l ≤ 0.65`, dan `h ≤ 15 || h ≥ 345`; hex tidak sah → `false`.

Kasus test minimal (`identity-rules.test.ts`): konstanta enum persis; `resolveIdentity(null, "SMA Negeri 1 Bandung")`
→ `{displayName:"SMA Negeri 1 Bandung", shortName:"SMA Negeri 1 Bandung", tagline:null, shape:"seimbang",
density:"lega", fontPair:"modern"}`; `defaultShortName("SMP Islam Terpadu Harapan Bangsa Depok") === "SMP Islam Terpadu…"`;
kata tunggal 30 huruf → 23 huruf + `…`; stored `shape:"kotak"` → `seimbang`; stored `displayName:" X "` → nama
resmi; `normalizeDisplayName("  SMAN   1 ")` → `"SMAN 1"`; `"A"` → null; 61 huruf → null; `"<b>x</b>"` → null;
`normalizeShortName` 24 vs 25 huruf; `normalizeTagline("Unggul\nBerkarakter")` → `{ok:false}`, `"   "` →
`{ok:true,value:null}`, 100 vs 101 huruf; `monogram`: `"SMA Negeri 1 Bandung"`→`"SN"`, `"SMAN 1 Depok"`→`"S1"`,
`"Al-Azhar"`→`"AL"`, `"  "`→`"S"`, `"Sekolah Ñandú"`→`"SÑ"`; `identityAttributes` keluaran persis;
`identityVariables(DEFAULT_THEME)` deepEqual `themeVariables(DEFAULT_THEME)`; `schoolLogoUrl("abc", new Date(5))` →
`"/api/v1/public/schools/abc/logo?v=5"`, `null` → null; `schoolLoginPath("20219183")` → `"/s/20219183"`, `"123"`/null
→ null; round-trip `parseAppearance(serializeAppearance(x))` deepEqual `x`; tolak: JSON rusak, `v:2`, var
`"--x;color:red"`, nilai `"red"`, var hilang, logo `"javascript:alert(1)"`, nama 61 huruf; `primaryClash`:
`#b91c1c`, `#dc2626`, `#ef4444`, `#7f1d1d` → true; `#1d4ed8`, `#c2410c`, `#fecaca`, `#64748b`, `"merah"` → false;
`sameStoredIdentity` membedakan setiap kolom.

### 5.2 Perubahan `src/lib/schools/theme-rules.ts` (DS-1a, fase 1)
- Tambah `const CANVAS = "#f8fafc";` (= `--n-50`) dan ekspor `export const THEME_CANVAS = CANVAS;`.
- `--primary-ink`: `inkFor(inkFor(t.primaryColor, WHITE, INK_CONTRAST), CANVAS, TEXT_CONTRAST)`; lalu bila
  `contrastRatio(ink, --primary-soft) < 4.5` → `inkFor(ink, soft, 4.5)`.
- `--primary-line`: `inkFor(t.primaryColor, CANVAS, LINE_CONTRAST)` (≥3:1 di kanvas ⇒ juga di putih).
- `--secondary-ink`: sama seperti primary-ink (terhadap putih 7:1 lalu kanvas 4.5:1).
- BARU `--primary-press`: `onPrimary === WHITE ? mixHex(primary, BLACK, 0.24) : mixHex(primary, WHITE, 0.32)`;
  urutan kunci: tepat setelah `--primary-hover`.
- Kunci lain tidak berubah. `THEME_PRESETS` tetap.
- Test properti (di `theme-rules.test.ts`): PRNG deterministik `mulberry32(20261206)`, 2.000 tema acak (5 warna acak
  `#rrggbb`), untuk setiap tema: semua nilai `^#[0-9a-f]{6}$`; kontras `on-primary` vs `primary`, `primary-hover`,
  `primary-press` ≥ 4.5; `primary-ink` vs putih ≥ 7 dan vs kanvas ≥ 4.5 dan vs `primary-soft` ≥ 4.5;
  `primary-line` vs putih & kanvas ≥ 3; `on-banner` vs `banner` & `banner-2` ≥ 4.5; `on-banner-muted` vs `banner` ≥
  4.5; `on-secondary` vs `secondary` ≥ 4.5; `secondary-ink` vs putih ≥ 7 dan vs kanvas ≥ 4.5; `on-logo` vs `logo` ≥ 4.5.
- Test `frontend.spec.ts` "tema … preset Hijau Madani → `--primary` = `#15803d`" harus tetap benar (warna gelap tidak
  digeser).

### 5.3 Migrasi DB `prisma/migrations/20261206100000_school_identity/migration.sql` (ID-1)
```sql
-- Identitas tampilan sekolah (rombak UI 2026-12): nama tampilan/singkat, tagline, bentuk, kepadatan, huruf, metadata
-- logo. Warna tetap di School.theme*. Aditif: dua tabel baru, satu baris per sekolah (tidak ada baris = bawaan).
CREATE TABLE `SchoolIdentity` (
    `schoolId` VARCHAR(191) NOT NULL,
    `displayName` VARCHAR(60) NULL,
    `shortName` VARCHAR(24) NULL,
    `tagline` VARCHAR(100) NULL,
    `shape` VARCHAR(16) NULL,
    `density` VARCHAR(16) NULL,
    `fontPair` VARCHAR(24) NULL,
    `logoUpdatedAt` DATETIME(3) NULL,
    `logoGeometry` JSON NULL,
    `logoWidth` SMALLINT NULL,
    `logoHeight` SMALLINT NULL,
    `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (`schoolId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `SchoolLogo` (
    `schoolId` VARCHAR(191) NOT NULL,
    `data` MEDIUMBLOB NOT NULL,
    `mimeType` VARCHAR(30) NOT NULL,
    `sha256` CHAR(64) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (`schoolId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `SchoolIdentity` ADD CONSTRAINT `SchoolIdentity_schoolId_fkey` FOREIGN KEY (`schoolId`) REFERENCES `School`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE `SchoolLogo` ADD CONSTRAINT `SchoolLogo_schoolId_fkey` FOREIGN KEY (`schoolId`) REFERENCES `School`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;
```
`prisma/schema/school.prisma`: model `SchoolIdentity` & `SchoolLogo` (kolom & tipe di atas; `updatedAt DateTime
@default(now()) @updatedAt`; relasi `school School @relation(fields: [schoolId], references: [id], onDelete:
Restrict, onUpdate: Restrict)`), dan di `School` tambah `identity SchoolIdentity?` & `logo SchoolLogo?` (relasi
saja, tanpa kolom). Tanpa enum DB & tanpa CHECK (validasi di aplikasi). Setelah mengubah skema: `pnpm prisma
generate`; DB test: `prisma migrate deploy` (aditif) lalu `TEST_DB_NO_RESET=1 pnpm test:int`. JANGAN `migrate reset`.

### 5.4 Kontrak API (`src/lib/schools/identity-contracts.ts` BARU; didaftarkan di `src/lib/openapi/registry.ts`)
Tag "Sekolah". Semua JSON memakai amplop standar `{ success, data, error, meta }`.

**POLICY** (`src/lib/auth/policy/schools.ts`): `"schools.identity.read": { roles: ADMINS }`,
`"schools.identity.update": { roles: ADMINS, primarySchoolAdminOnly: true }`. Label RBAC
(`src/lib/roles/catalog.ts`, grup "Beranda & sekolah"): `"schools.identity.read": p(…, "Lihat identitas sekolah",
"Nama tampilan, logo, bentuk, dan huruf sekolah.")`, `"schools.identity.update": p(…, "Ubah identitas sekolah",
"Mengganti nama tampilan, logo, bentuk, kepadatan, dan huruf (khusus admin utama).")`.
`schools.theme.*` TIDAK diubah.

**Rate limit** (`src/lib/http/rate-limits.ts`): `PUBLIC_SCHOOL: { limit: 600, windowMs: MINUTE_MS }`, kunci
`ip:<ipKey>` (pakai `rateLimit: { limiter: "PUBLIC_SCHOOL", key: "ip" }`); perbarui komentar pola kunci & test
"konfigurasi bernama sesuai rencana".

| id | Metode & path | action | Masukan | Keluaran | Galat |
|---|---|---|---|---|---|
| `getSchoolIdentity` | GET `/api/v1/school/identity` | `schools.identity.read` | query `schoolScopeQuery` (SA wajib `?schoolId`) | `SchoolIdentity` | 403 FORBIDDEN/SCOPE_MISMATCH, 404 SCHOOL_NOT_FOUND |
| `updateSchoolIdentity` | PUT `/api/v1/school/identity` | `schools.identity.update` | query `schoolScopeQuery`; body `UpdateSchoolIdentityInput` | `SchoolIdentity` | 400 VALIDATION_FAILED, 403 PRIMARY_ADMIN_ONLY/IMPERSONATION_FORBIDDEN, 404 |
| `uploadSchoolLogo` | POST `/api/v1/school/identity/logo` (multipart) | `schools.identity.update` | `file` (JPEG/PNG/WebP statis, ≥64px, ≤2 MB); `maxBodyBytes = LOGO_MAX_INPUT_BYTES + 64*1024`; `rateLimit {UPLOAD, user}` | `SchoolIdentity` | 413 PAYLOAD_TOO_LARGE, 415 UNSUPPORTED_MEDIA_TYPE, 422 LOGO_INVALID {reason}/IMAGE_UNREADABLE, HEIC_NOT_SUPPORTED, LENGTH_REQUIRED, 429 RATE_LIMITED |
| `removeSchoolLogo` | DELETE `/api/v1/school/identity/logo` | `schools.identity.update` | query `schoolScopeQuery` | `SchoolIdentity` | 403, 404 |
| `getPublicSchool` | GET `/api/v1/public/schools/{ref}` | `public` | `ref` = NPSN, `z.string().max(32)` | `PublicSchool` | 404 SCHOOL_NOT_FOUND (seragam), 429 |
| `getPublicSchoolLogo` | GET `/api/v1/public/schools/{ref}/logo` | `public` | `ref` = schoolId `z.string().max(64)`; query `v` `^\d{1,20}$` opsional, `size` salah satu `"128"`, `"256"`, `"512"` bawaan `"256"` | WebP biner | 404 LOGO_NOT_FOUND (seragam), 400 VALIDATION_FAILED (size salah) |

Folder route: `src/app/api/v1/school/identity/route.ts` (GET, PUT), `src/app/api/v1/school/identity/logo/route.ts`
(POST, DELETE), `src/app/api/v1/public/schools/[ref]/route.ts` (GET), `src/app/api/v1/public/schools/[ref]/logo/route.ts`
(GET). Nama segmen `[ref]` WAJIB sama di kedua route publik (Next.js menolak dua nama dinamis berbeda di tingkat
yang sama; `registry.test.ts` mencocokkan `{ref}` ↔ `[ref]` ↔ `params`).

`UpdateSchoolIdentityInput` (`z.strictObject`, keenam kunci WAJIB; PUT = ganti utuh):
```json
{ "displayName": "SMAN 1 Bandung", "shortName": "SMANSA", "tagline": "Unggul dan berkarakter",
  "shape": "seimbang", "density": "lega", "fontPair": "modern" }
```
`displayName`/`shortName`/`tagline`: `z.string().max(200).nullable()` → `null` = pakai bawaan; string → normalisasi
§5.1, gagal → issue dengan pesan persis: "Nama tampilan 2–60 karakter, satu baris, tanpa tanda < >." / "Nama
singkat 2–24 karakter, satu baris, tanpa tanda < >." / "Tagline maksimal 100 karakter dan satu baris.". Tagline
kosong → `null`. `shape`/`density`/`fontPair`: `z.enum(SHAPES|DENSITIES|FONT_PAIRS)`.

`SchoolIdentity` (respons GET/PUT/POST/DELETE):
```json
{ "schoolId": "cm…", "schoolName": "SMA Negeri 1 Bandung", "npsn": "20219183",
  "displayName": "SMAN 1 Bandung", "shortName": "SMANSA", "tagline": "Unggul dan berkarakter",
  "shape": "seimbang", "density": "lega", "fontPair": "modern", "isCustom": true,
  "logoUrl": "/api/v1/public/schools/cm…/logo?v=1765000000000", "logoUpdatedAt": "2026-12-06T03:00:00.000Z",
  "loginPath": "/s/20219183", "updatedAt": "2026-12-06T03:00:00.000Z" }
```
(`displayName`/`shortName` = hasil `resolveIdentity`; `isCustom` = ada baris dengan kolom non-null; `updatedAt`
null bila belum ada baris.)

`PublicSchool` (hanya field non-sensitif):
```json
{ "npsn": "20219183", "displayName": "SMAN 1 Bandung", "shortName": "SMANSA", "tagline": null, "city": "Kota Bandung",
  "logoUrl": null, "colors": { "primaryColor": "#1d4ed8", "secondaryColor": "#0f766e", "bannerColor": "#1e3a8a",
  "animationColor": "#38bdf8", "logoColor": "#1d4ed8" },
  "shape": "seimbang", "density": "lega", "fontPair": "modern", "loginPath": "/s/20219183" }
```
`colors` = `toSchoolThemeDto(row)` tanpa `preset/isCustom/updatedAt`.

### 5.5 Aturan servis (ID-1)
Berkas: `identity-schemas.ts`, `identity-dto.ts`, `identity-service.ts` (GET/PUT), `identity-logo-service.ts`
(unggah/hapus/baca + cache varian), `public-school-service.ts` (DTO publik + cache) — semua BARU di `src/lib/schools/`.
- Scope: `resolveSchoolScope(requirePrincipal(ctx), query.schoolId)` seperti `src/app/api/v1/school/theme/route.ts`.
  Kunci baris SchoolIdentity/SchoolLogo = `scope.schoolId` (bukan id dari input). Sekolah tak ditemukan → 404
  `notFound(SCHOOL_NOT_FOUND_MESSAGE, "SCHOOL_NOT_FOUND")`.
- PUT: `withTx` → `lockKey(tx, schoolConfigLockKey(schoolId))` → baca baris → `sameStoredIdentity` → sama: tanpa tulis
  & tanpa audit → selain itu `upsert` + `writeAudit(tx, { action: "school.identity_update", entityType:
  "SchoolIdentity", entityId: schoolId, schoolId, before, after }, ctx)` (before/after = 6 kolom tersimpan).
- Unggah logo: DI LUAR transaksi `processLogo(bytes)` (`src/lib/app-settings/logo-image.ts`), `sha256` hex hasil WebP
  (`node:crypto`), `geometry = await splashMaskGeometry(await renderIcon(logo.data, SCHOOL_LOGO_VARIANT(512)))` dengan
  `SCHOOL_LOGO_VARIANT(size) = { size, ratio: 0.94, background: null, silhouette: false, format: "webp" }`. Lalu
  `withTx`: kunci sama → sha sama dengan tersimpan = no-op tanpa audit → `upsert SchoolLogo {data, mimeType, sha256}`
  → `upsert SchoolIdentity {logoUpdatedAt: ctx.now, logoGeometry, logoWidth, logoHeight}` → audit
  `school.logo_update` (before/after `{ hasLogo, logoUpdatedAt, sha256, width, height }` — TANPA byte).
- Hapus logo: kunci → tanpa logo = no-op → hapus SchoolLogo, kolom logo SchoolIdentity → null → audit
  `school.logo_remove`.
- Urutan kunci (tambahkan baris ini ke komentar URUTAN KUNCI GLOBAL di `src/lib/tx.ts`): `Identitas sekolah: AppLock
  school-config -> SchoolIdentity -> SchoolLogo -> AuditLog (sama dengan tema: kunci school-config).`
- Cache DTO publik: `Map<npsn, { at: number; value: PublicSchoolDto | null }>`, TTL 60 dtk, maks 1.000 entri (hapus
  entri tertua saat penuh), hasil 404 ikut di-cache. `invalidatePublicSchools()` mengosongkan seluruh cache; dipanggil
  SETELAH transaksi sukses pada: PUT identitas, unggah/hapus logo, `updateSchoolTheme`/`resetSchoolTheme`
  (`theme-service.ts`), dan perubahan sekolah oleh super admin di `src/lib/schools/service.ts` (ubah/nonaktif/aktifkan).
- DTO publik hanya untuk sekolah `isActive` dengan `npsn` = ref persis (`SCHOOL_NPSN_PATTERN`); `"00000000"` (juga ditolak saat membuat/mengubah sekolah: `isPublicNpsn`),
  format salah, tidak ada, nonaktif → 404 `SCHOOL_NOT_FOUND` "Sekolah tidak ditemukan." (seragam, tanpa membedakan).
  Respons sukses: `headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=300" }`.
  `getPublicSchoolOrNull(npsn)` (dipakai halaman `/s`) = sama tetapi galat DB → `log.error(...)` + `null`.
- Logo publik: sekolah aktif + ada SchoolLogo, selain itu 404 `LOGO_NOT_FOUND` "Logo sekolah tidak ditemukan.".
  Varian per ukuran dirender sekali per versi (`logoUpdatedAt` ms) dan disimpan di memori (`Map<schoolId, { version;
  files: Map<size, IconFile> }>`, maks 200 sekolah). `v` = versi saat ini → `Cache-Control: public, max-age=31536000,
  immutable`; selain itu `public, max-age=300`. Endpoint logo publik menggabungkan permintaan yang sedang berjalan
  (in-flight request merging: `Map<kunci, Promise>`, dihapus saat selesai), merender lewat `imageSemaphore`, dan
  memakai limiter sendiri `PUBLIC_SCHOOL_LOGO: { limit: 1200, windowMs: MINUTE_MS }` per IP (terpisah dari
  `PUBLIC_SCHOOL`). Ubah `publicImageResponse(file, cacheControl = "public, max-age=86400")`
  di `src/lib/app-settings/image-response.ts` (parameter kedua opsional; pemanggil lama tidak berubah).
- `pnpm openapi:export` (memperbarui `docs/openapi.json`) dan `pnpm frontend:sync` (memperbarui
  `src/lib/frontend/catalog.json`, agar proxy `/api/web` meneruskan route baru).

### 5.6 `/auth/me` (aditif, ID-1)
- `src/lib/auth/me-query.ts`: select `school` tambah `identity: { select: { displayName, shortName, tagline, shape,
  density, fontPair, logoUpdatedAt } }`.
- `src/lib/auth/dto.ts` `toMe`: `school.identity = { ...resolveIdentity(row.school.identity, row.school.name), logoUrl:
  schoolLogoUrl(row.school.id, row.school.identity?.logoUpdatedAt ?? null) }`, `school.loginPath =
  schoolLoginPath(row.school.npsn)`. `MeRow.school` diperluas (opsional agar pemanggil lama tetap valid).
- `src/lib/auth/auth-schemas.ts`: `school` tambah `identity: meSchoolIdentitySchema` (`displayName, shortName,
  tagline|null, shape, density, fontPair, logoUrl|null`, meta id "MeSchoolIdentity") dan `loginPath:
  z.string().nullable()`.
- `src/lib/frontend/types.ts` `Identity.school`: `identity?: MeSchoolIdentityDto; loginPath?: string | null`
  (opsional agar mock/persona lama tetap valid).

### 5.7 Tanpa kedip: cache tampilan & `appearanceBoot` (B1, fase 2)
Kunci penyimpanan: `localStorage.studenthub_identity` (JSON `Appearance`, §5.1), `localStorage.studenthub_contrast`
(`"more"` atau tidak ada), lama `localStorage.studenthub_glass` (`"off"` → dimigrasi sekali).

`src/lib/frontend/appearance-rules.ts` (BARU) mengekspor:
```ts
export const CONTRAST_KEY = "studenthub_contrast"; export const LEGACY_GLASS_KEY = "studenthub_glass";
export function appearanceBoot(storage: BootStorage, root: BootRoot, applyIdentity: boolean, allowedVars: readonly string[]): void;
export function appearanceBootScript(applyIdentity: boolean): string;
```
`appearanceBoot` WAJIB mandiri (diserialisasi `toString()`, tanpa impor/konstanta luar) — pola `splashBoot`:
1. Kontras: `c = storage.getItem("studenthub_contrast")`; bila `c === null && storage.getItem("studenthub_glass") ===
   "off"` → `setItem("studenthub_contrast","more")`, `removeItem("studenthub_glass")`, `c = "more"`. Bila `c === "more"`
   → `root.dataset.contrast = "more"`.
2. Bila `applyIdentity`: baca `studenthub_identity`, validasi dengan aturan yang sama dengan `parseAppearance`
   (ditulis ulang di dalam fungsi; `allowedVars` = `THEME_VARIABLE_NAMES` dari argumen). Sah → `root.dataset.shape/
   density/font`, `root.style.setProperty(nama, nilai)` untuk setiap var, dan bila `logo` →
   `root.style.setProperty("--school-logo", 'url("' + logo + '&size=256")')` + `root.dataset.schoolLogo = "1"`. Tidak
   sah → tidak melakukan apa pun.
3. `appearanceBootScript(x)` = `try{(${appearanceBoot.toString()})(localStorage,document.documentElement,${x},${JSON.stringify(THEME_VARIABLE_NAMES)})}catch(e){}`.

`src/app/(shell)/layout.tsx`: satu `<script>` = `SPLASH_BOOT + (guest ? APPEARANCE_BOOT_GUEST : APPEARANCE_BOOT_SIGNED_IN)`
(dua konstanta modul). Tamu `/hub` tidak pernah mendapat warna sekolah (login umum tetap bermerek studenthub.id);
kontras berlaku untuk semua.

Penerapan langsung (`src/lib/frontend/theme.ts`, B1): `applyAppearance(a: Appearance | null): void` (pasang/hapus
semua `THEME_VARIABLE_NAMES`, `data-shape/density/font`, `--school-logo`/`data-school-logo`, `meta[name=theme-color]`
= `a?.vars["--banner"]` atau banner bawaan); `readContrast(storage): boolean`, `writeContrast(storage, on): void`,
`applyContrast(on): void`. Fungsi kaca (`glassModeFor`, `readGlassPreference`, `writeGlassPreference`,
`applyGlassMode`, `GlassMode`, `GlassPreference`) DIHAPUS beserta test-nya. `applyTheme`, `readDemoTheme`,
`writeDemoTheme`, `themeStyleEntries` TETAP diekspor tanpa perubahan perilaku selama fase 2 (`theme-settings.tsx`
masih memakainya di cabang B1); penutup fase 2 (§9.3) menghapus `applyTheme`/`themeStyleEntries` bila tidak ada
pemakai lagi.

`hub.tsx` `useAppearance(me, demo)` (B1): `useLayoutEffect` → `a = me?.school ? buildAppearance({ colors:
resolveTheme(me.school.theme), identity: me.school.identity ?? resolveIdentity(null, me.school.name), logoUrl:
me.school.identity?.logoUrl ?? null, loginPath: me.school.loginPath ?? null }) : null` → `applyAppearance(a)`; bukan
demo: `a ? setItem(APPEARANCE_STORAGE_KEY, serializeAppearance(a)) : removeItem(...)`. Demo tidak menulis cache.
Logout (`use-session.ts`) menghapus `studenthub_identity`. Kelas `role-student` di `<html>` dihapus.

### 5.8 Halaman masuk sekolah `/s/<NPSN>` (B1 memindah route group; C5 membuat halaman)
- B1: `git mv src/app/hub/layout.tsx "src/app/(shell)/layout.tsx"` dan `git mv "src/app/hub/[[...section]]"
  "src/app/(shell)/hub/[[...section]]"`; folder `src/app/hub/` hilang; URL `/hub/*` tetap.
- C5 BARU `src/app/(shell)/s/[npsn]/page.tsx` (server):
  1. `const { npsn } = await params;` bukan `^\d{8}$` → `notFound()`.
  2. `readSessionHint(...)` dari `cookies()`: akun ATAU demo → `redirect("/hub")`.
  3. `env = appEnvOfHost((await headers()).get("host"))`; `npsn === "00000000"` → `demoAllowed(env) ?
     DEMO_PUBLIC_SCHOOL : null`; selain itu `await getPublicSchoolOrNull(npsn)`; null → `notFound()`.
  4. Render `<SchoolLogin school={school} />`.
  `generateMetadata`: `{ title: { absolute: `${school.displayName} — Masuk` }, robots: { index: false, follow: false } }`
  (tak ditemukan: judul "Sekolah tidak ditemukan", tetap noindex).
- C5 BARU `src/app/(shell)/s/[npsn]/not-found.tsx`: `EmptyState` "Halaman sekolah tidak ditemukan" + teks "Periksa
  NPSN di alamat, atau masuk lewat halaman utama." + `LinkButton variant="primary" href="/hub"` "Ke halaman masuk".
- C5 BARU `src/lib/frontend/demo-school.ts`: `DEMO_PUBLIC_SCHOOL: PublicSchoolDto` = npsn `"00000000"`, displayName
  "SMA Cendekia Nusantara", shortName "SMA Cendekia", tagline "Belajar tekun, tumbuh bersama.", city "Kota Bandung",
  logoUrl null, colors = preset `madani`, shape "bulat", density "lega", fontPair "ramah", loginPath "/s/00000000".
- C5 BARU `src/components/hub/school-login.tsx` (client): membaca `GuestContext` (lihat di bawah); markup
  `<main className="login-page school-login" data-identity-scope {...identityAttributes(school)}
  style={identityVariables(school.colors)}>`: panel identitas (kiri desktop / atas HP): latar gradien `--banner`→
  `--banner-2`, `SchoolLogo size` 96 (HP) / 128 (≥961px), **`<h1>` = `displayName`** (elemen LCP), tagline `<p>`,
  kota `<small>`, `ProviderCredit tone="on-banner"` di bawah. Sisi formulir: `<h2>Masuk ke {shortName}</h2>`, satu
  kalimat "Siswa masuk dengan NISN; admin sekolah dengan NPSN atau email.", formulir masuk yang sama dengan login
  umum (komponen bersama, §8.10), "Lupa kata sandi? Hubungi admin sekolah.", tautan "Pasang aplikasi"
  (`LoginInstallLink`). TANPA demo picker. Saat mount: `localStorage.studenthub_identity = serializeAppearance(…)`
  dari DTO; saat kirim formulir: `localStorage.studenthub_login_origin = "/s/<npsn>"`.
- C5 mengubah `hub.tsx` (hanya cabang tamu): `GuestContext` (BARU, di `src/components/hub/guest-context.tsx`) berisi
  `{ env, notice, onLogin, onDemo }`; bila `!me && isSchoolLoginPath(pathname)` → render `children` (halaman `/s`) di
  dalam provider, selain itu `<Login>` seperti sekarang. Bila `me && isSchoolLoginPath(pathname)` →
  `router.replace("/hub", { scroll: false })` di `useLayoutEffect`.
- Login umum `/hub` menghapus `studenthub_login_origin`. `logout` (use-session): setelah sesi dihapus, tujuan =
  `studenthub_login_origin ?? "/hub"`.
- SA/Pemda yang masuk dari `/s/<npsn>`: setelah `me` ada, panggil `/platform/schools?q=<npsn>&limit=5` (SA) atau
  `/region/schools?q=<npsn>&limit=5` (Pemda), pilih baris `npsn` persis → `setSchool({ id, name })`; tidak ada →
  toast "Sekolah ini di luar cakupan akunmu.".
- Splash setelah login di `/s`: tirai & logo memakai warna banner & logo sekolah (`--school-logo` bila ada; masker
  reveal = lingkaran bila logo sekolah dipakai). Manifest PWA per sekolah = OPSIONAL, dikerjakan C5 paling akhir
  bila waktu cukup; bila dipotong, tulis di laporan. `/hub` & `manifest.webmanifest` tidak berubah.

### 5.9 Editor "Identitas sekolah" (ID-2, fase 2) — menggantikan `theme-settings.tsx`
Berkas BARU di `src/components/hub/identity/`: `identity-settings.tsx` (halaman), `identity-form.tsx` (grup isian),
`identity-logo.tsx`, `identity-colors.tsx` (preset + 5 warna; logika `ColorField` lama dipindah), `identity-preview.tsx`,
`use-identity-editor.ts`; aturan murni `src/lib/frontend/identity-editor-rules.ts` (+ test): `draftFromDto`,
`identityBody(draft, schoolName)` (nilai = bawaan → `null`), `colorsChanged`, `identityChanged`, `logoFileProblem(file)`
(tipe bukan JPEG/PNG/WebP → "Logo harus berupa gambar JPEG, PNG, atau WebP."; > 2 MB → "Ukuran logo maksimal 2 MB.").
`hub-section.tsx`: `"school-theme": () => <IdentitySettings />`. `theme-settings.tsx` DIHAPUS.

Tata letak & isi (teks persis):
- `PageHeader` h1 "Identitas sekolah", deskripsi "Atur nama, logo, warna, bentuk, dan huruf yang dilihat semua admin
  dan siswa sekolah ini.". Desktop: dua kolom (isian kiri, pratinjau kanan `position: sticky`); HP: pratinjau
  ringkas di atas, bilah simpan menempel di bawah (di atas tab bar).
- Grup 1 "Nama & logo": Nama tampilan (hint "2–60 karakter. Kosongkan untuk memakai nama resmi: {schoolName}."),
  Nama singkat (hint "Dipakai di menu dan layar kecil. 2–24 karakter."), Tagline (hint "Satu baris, maksimal 100
  karakter." + penghitung "n/100"), Logo: pratinjau 96px + tombol "Unggah logo"/"Ganti logo" (input file tersembunyi
  `accept="image/png,image/jpeg,image/webp"`) + "Hapus logo" (dua langkah: "Hapus logo" → "Ya, hapus logo"). Logo
  langsung diunggah (endpoint sendiri), tidak menunggu Simpan; sukses → toast "Logo sekolah diperbarui.".
- Grup 2 "Warna": "Mulai dari palet" (8 preset `THEME_PRESETS`, tombol bernama label preset) + 5 isian warna seperti
  sekarang (label, hint, catatan "Disesuaikan otomatis menjadi #… agar teks di atasnya tetap terbaca."). Bila
  `primaryClash(primary)` → `warning-message` + ikon `alert`: "Warna primer mirip merah tanda bahaya. Tombol utama
  bisa disangka tombol hapus."
- Grup 3 "Bentuk": radio kartu "Tegas", "Seimbang (bawaan)", "Bulat" (mini contoh tombol + kartu).
- Grup 4 "Kepadatan": radio "Lega (bawaan)", "Ringkas" + hint "Ringkas hanya berlaku di komputer bermouse; di HP
  tetap lega agar mudah disentuh."
- Grup 5 "Huruf": radio 5 pasangan "Modern (bawaan)", "Ramah", "Jelas", "Klasik", "Teknik"; tiap opsi menampilkan
  contoh "Aa — Rapor Semester Ganjil" dalam hurufnya.
- Grup 6 "Halaman masuk sekolah": `https://<host>/s/<npsn>` + "Salin tautan" + "Buka" (tab baru); tanpa NPSN: "Sekolah
  belum punya NPSN. Minta super admin melengkapinya agar halaman masuk sekolah aktif."
- Pratinjau (`identity-preview.tsx`): `<div className="identity-preview" data-identity-scope {...identityAttributes(draft)}
  style={identityVariables(draft.colors)} aria-label="Pratinjau">` berisi panel masuk mini (banner, logo,
  nama, tagline, `ProviderCredit`), item menu aktif, tombol primer, `Stat`, `Badge`. Pratinjau HANYA di panel ini
  (aplikasi tidak berubah sebelum disimpan).
- Tombol: primer "Simpan identitas" (aktif bila ada perubahan), sekunder "Batalkan perubahan"; "Lainnya":
  "Kembalikan bawaan" (konfirmasi centang "Saya memahami tampilan sekolah kembali ke bawaan studenthub.id." + tombol
  "Kembalikan bawaan" → DELETE /school/theme + PUT identitas semua null bawaan).
- Simpan: bila warna berubah → PUT `/school/theme` (body seperti sekarang); bila identitas berubah → PUT
  `/school/identity`; berurutan; sukses → `reloadMe()` + toast "Identitas sekolah disimpan. Semua admin dan siswa
  melihat tampilan baru."; gagal sebagian → `ErrorState` menyebut bagian yang gagal ("Warna tersimpan, tetapi
  identitas gagal disimpan: …").
- Hak: `canEdit = demo || (perms ∋ "schools.identity.update" && perms ∋ "schools.theme.update")`; tidak bisa → isian
  `disabled` + `info-message` "Hanya admin utama sekolah yang dapat mengubah identitas sekolah.".
- SA tanpa sekolah terpilih: `EmptyState` "Pilih sekolah untuk mengatur identitasnya" + tombol "Pilih sekolah"
  yang mengirim `window.dispatchEvent(new CustomEvent("studenthub:open-school-switcher"))` (kontrak §9.2; ID-2 tidak
  mengimpor modul B1).
- Demo: warna disimpan lewat `saveDemoTheme` (perilaku lama) + toast "Warna demo diterapkan untuk sesi ini.";
  isian non-warna hanya dipratinjau, toast tambahan "Mode demo: nama, logo, bentuk, kepadatan, dan huruf hanya
  dipratinjau.".

---

## 6. Arsitektur informasi

### 6.1 Glosarium (satu istilah per konsep; tanpa akhiran "saya")

| Konsep | Istilah | Label aksi | Istilah dipensiunkan (grep di F1 harus 0 di UI) |
|---|---|---|---|
| Kehadiran | Kehadiran | Absen masuk · Absen pulang · Koreksi absensi | "Absensi" (menu/judul), "Absen" (tile), "Absen sekarang" |
| Izin & sakit | Izin & sakit | Ajukan izin/sakit | — |
| Siswa | Siswa | Siswa baru · Impor dari Excel | "Data siswa" (menu/judul; eyebrow wizard boleh "Siswa") |
| Rapor | Rapor | Isi nilai & terbitkan rapor | "Rapor siswa", "Rapor saya" |
| Tagihan | Tagihan | Tagihan baru · Tagihan SPP massal | "Tagihan & pembayaran", "Tagihan saya" |
| Kalender | Kalender (super admin: Kalender nasional) | Libur baru | "Kalender sekolah", "Kalender belajar", "Libur nasional" (menu) |
| Identitas sekolah | Identitas sekolah | Simpan identitas | "Tema sekolah" |
| Riwayat aktivitas | Riwayat aktivitas (SA: Riwayat aktivitas platform) | — | "Audit platform" |
| Tinjauan | Tinjauan iklan · Tinjauan top-up | Setujui · Tolak · Turunkan | "Moderasi iklan", "Verifikasi top-up" |
| Iklan sponsor | Kampanye · Saldo | Kampanye baru · Isi saldo | "Kampanye saya", "Saldo & top-up" |
| Sekolah terpilih | Sekolah terpilih | Ganti sekolah · Pilih sekolah | "Sekolah yang dikelola", "Sekolah yang dipantau", "Pilih sekolah terlebih dahulu" |
| Profil | Profil (sponsor: Profil perusahaan) | — | "Profil saya" |
| Mitra | staf: "Sponsor"; siswa: "Mitra" | — | — |

Teks istilah pensiun yang di-hardcode di komponen diganti oleh pemilik komponen itu pada fasenya: C1 (halaman
Kehadiran siswa), ID-2 (judul editor), D2 (eyebrow wizard "Data siswa" → "Siswa", "Tagihan & pembayaran" → "Tagihan",
"Rapor siswa" → "Rapor"), D3 (eyebrow "Moderasi iklan" → "Tinjauan iklan", "Verifikasi top-up" → "Tinjauan top-up"
di `platform/**`), D4 (komentar & teks "Kampanye saya"/"Saldo & top-up" di `sponsor/**`).

### 6.2 `src/lib/frontend/modules.ts` (A, fase 1) — kunci, URL, `paths`, `primary` TIDAK berubah

| Kunci | Judul | Deskripsi (satu kalimat) | Ikon | `group` |
|---|---|---|---|---|
| `students` | Siswa | Data siswa, akun, dan keluarga dalam satu daftar. | `graduation` | DATA SEKOLAH |
| `attendance` | Kehadiran | Siapa yang sudah absen hari ini, peta, rekap, dan anomali. | `check` | HARIAN |
| `academics` | Akademik | Susun tahun ajaran, kelas, dan mata pelajaran. | `book` | DATA SEKOLAH |
| `reports` | Rapor | Isi nilai, periksa, dan terbitkan rapor per semester. | `report` | DATA SEKOLAH |
| `billing` | Tagihan | Tagihan SPP, bukti transfer, dan pembayaran siswa. | `receipt` | KEUANGAN |
| `spp-analytics` | Analitik SPP | (tetap) | `chart` | KEUANGAN |
| `announcements` | Pengumuman | Kabar sekolah untuk siswa, terkirim ke HP mereka. | `megaphone` | HARIAN |
| `calendar` | Kalender | Hari libur sekolah; siswa tidak perlu absen pada hari libur. | `calendar` | DATA SEKOLAH |
| `school-admins` | Admin & guru | (tetap) | `key` | PENGATURAN |
| `school-settings` | Pengaturan sekolah | Profil, jadwal kehadiran, dan pengingat absen. | `settings` | PENGATURAN |
| `school-theme` | Identitas sekolah | Nama, logo, warna, bentuk, dan huruf tampilan sekolahmu. | `palette` | PENGATURAN |
| `audit` | Riwayat aktivitas | Siapa mengubah apa dan kapan di sekolah ini. | `history` | PENGATURAN |
| `schools` | Sekolah | Daftar sekolah, pendaftaran, lokasi, dan status aktif. | `school` | PLATFORM |
| `users` | Pengguna | (tetap) | `users` | PLATFORM |
| `sponsors` | Sponsor | Mitra sponsor dan persetujuannya. | `heart` | PLATFORM |
| `ad-review` | Tinjauan iklan | Periksa iklan sponsor sebelum tampil ke siswa. | `image` | TINJAUAN |
| `topups` | Tinjauan top-up | Periksa bukti transfer pengisian saldo sponsor. | `banknote` | TINJAUAN |
| `national-calendar` | Kalender nasional | Libur nasional yang berlaku untuk semua sekolah. | `calendar` | PENGATURAN |
| `platform-settings` | Pengaturan aplikasi | (tetap) | `settings` | PENGATURAN |
| `platform-audit` | Riwayat aktivitas platform | Jejak perubahan oleh super admin dan sistem. | `history` | PEMANTAUAN |
| `login-history` | Riwayat masuk | (tetap) | `log-in` | PEMANTAUAN |
| `access-roles` | Peran & hak akses | (tetap) | `shield` | PENGATURAN |
| `region-schools` | Sekolah wilayah | (tetap) | `school` | WILAYAH |
| `campaigns` | Kampanye | Buat, ajukan, dan pantau iklan di beranda siswa. | `target` | IKLAN |
| `analytics` | Analitik | (tetap) | `chart` | IKLAN |
| `balance` | Saldo | Saldo, isi saldo (top-up), dan riwayat transaksi. | `wallet` | IKLAN |
| `company` | Profil perusahaan | (tetap) | `building` | AKUN |
| `my-attendance` | Kehadiran | Absen masuk dan pulang dari HP, serta riwayatmu. | `check` | BELAJAR |
| `my-leave` | Izin & sakit | (tetap) | `clipboard` | BELAJAR |
| `my-reports` | Rapor | Hasil belajarmu per semester. | `report` | BELAJAR |
| `my-billing` | Tagihan | Tagihan SPP, kirim bukti bayar, dan kuitansi. | `receipt` | BELAJAR |
| `my-calendar` | Kalender | Hari belajar dan hari libur sekolahmu. | `calendar` | BELAJAR |
| `my-profile` | Profil | Data dirimu dan sekolahmu. | `user` | AKUN |
| `notifications` | Notifikasi | (tetap) | `bell` | AKUN |
| `security` | Keamanan akun | (tetap) | `lock` | AKUN |

Tambahan: `school-theme.paths` = `["/school/theme", "/school/identity"]`; `MODULE_ALT_ACTIONS["school-theme"] =
["schools.identity.read"]`; `MODULE_ACTIONS` tetap. `Module.group` hanya dipakai sidebar lama (fase 1); sumber
susunan menu sejak fase 2 = `nav-rules.ts`. `TAB_KEYS` (label persis):
STUDENT `[["my-attendance","Kehadiran"],["my-reports","Rapor"],["my-billing","Tagihan"]]`;
SCHOOL_ADMIN `[["attendance","Kehadiran"],["students","Siswa"],["billing","Tagihan"]]`;
SPONSOR `[["campaigns","Kampanye"],["analytics","Analitik"],["balance","Saldo"]]`;
SUPER_ADMIN `[["schools","Sekolah"],["users","Pengguna"],["sponsors","Sponsor"]]`;
REGION_ADMIN `[["region-schools","Sekolah"],["spp-analytics","SPP"],["attendance","Kehadiran"]]`.
`tabItems` tetap menambahkan Beranda (`grid`) di depan; tab bar menambahkan "Menu" di belakang (B1).

### 6.3 Sidebar per peran (urutan persis; ▸ = bisa dilipat, otomatis terbuka bila berisi halaman aktif)

| Peran | Susunan |
|---|---|
| Siswa | Beranda · **BELAJAR**: Kehadiran, Izin & sakit, Rapor, Tagihan, Kalender · **AKUN**: Profil, Notifikasi, Keamanan akun |
| Admin sekolah | Beranda · **HARIAN**: Kehadiran, Pengumuman · **DATA SEKOLAH**: Siswa, Rapor, Kalender, Akademik · **KEUANGAN**: Tagihan, Analitik SPP · **PENGATURAN ▸**: Pengaturan sekolah, Identitas sekolah, Admin & guru, Riwayat aktivitas · **AKUN**: Notifikasi, Keamanan akun |
| Super admin | Beranda · **PLATFORM**: Sekolah, Pengguna, Sponsor · **TINJAUAN**: Tinjauan iklan, Tinjauan top-up · **PEMANTAUAN**: Analitik SPP, Riwayat aktivitas platform, Riwayat masuk · **SEKOLAH TERPILIH ▸**: Kehadiran, Pengumuman, Siswa, Rapor, Kalender, Akademik, Tagihan, Pengaturan sekolah, Identitas sekolah, Admin & guru, Riwayat aktivitas · **PENGATURAN ▸**: Pengaturan aplikasi, Kalender nasional, Peran & hak akses · **AKUN**: Notifikasi, Keamanan akun |
| Admin Pemda | Beranda · **WILAYAH**: Sekolah wilayah, Analitik SPP · **SEKOLAH TERPILIH** (lencana `Badge tone="neutral"` "Baca saja"; tidak dilipat): Kehadiran, Pengumuman, Siswa, Rapor, Kalender, Akademik, Tagihan, Pengaturan sekolah (yang lolos hak) · **AKUN**: Notifikasi, Keamanan akun |
| Sponsor | Beranda · **IKLAN**: Kampanye, Analitik, Saldo · **AKUN**: Profil perusahaan, Notifikasi, Keamanan akun |

- Item yang tidak lolos `modulesFor(role, permissions)` disembunyikan; grup kosong tidak dirender.
- Admin Pemda: `modulesFor` HANYA memuat modul wilayah + 8 modul sekolah SEKOLAH TERPILIH (`attendance`, `announcements`,
  `students`, `reports`, `calendar`, `academics`, `billing`, `school-settings`) + `spp-analytics`, juga saat daftar hak kosong;
  modul lain (mis. `/hub/school-theme`) tidak bisa dibuka lewat URL.
- SA "SEKOLAH TERPILIH" terlipat & tombol lipatnya menampilkan "Pilih sekolah dulu" selama belum ada sekolah
  terpilih (kecuali demo); setelah memilih, terbuka. Label grup menampilkan nama singkat sekolah di baris kedua.
- Status buka/tutup grup disimpan `localStorage.studenthub_nav_groups` (`{ [groupId]: boolean }`).

### 6.4 `src/lib/frontend/nav-rules.ts` (BARU, A, fase 1 — test DULU)
```ts
export type NavGroupId = "home" | "belajar" | "harian" | "data-sekolah" | "keuangan" | "pengaturan" | "platform" | "tinjauan" | "pemantauan" | "sekolah-terpilih" | "wilayah" | "iklan" | "akun";
export interface NavItem { readonly key: string; readonly label: string; readonly icon: string; readonly href: string; readonly description: string }
export interface NavGroup { readonly id: NavGroupId; readonly label: string | null; readonly items: readonly NavItem[]; readonly collapsible: boolean; readonly defaultOpen: boolean; readonly needsSchool: boolean; readonly readOnly: boolean }
export interface NavContext { readonly schoolSelected: boolean; readonly demo: boolean }
export function navGroupsFor(role: Role, permissions: readonly string[] | undefined, ctx: NavContext): NavGroup[];
export function isGroupOpen(group: NavGroup, currentKey: string, stored: Readonly<Record<string, boolean>>): boolean;
export const SEARCH_SYNONYMS: Readonly<Record<string, readonly string[]>>;   // kata kunci -> kunci modul
export function normalizeQuery(query: string): string;                        // lowercase, NFD tanpa diakritik, spasi dirapatkan
export function searchModules(query: string, groups: readonly NavGroup[], limit?: number): NavItem[];   // limit bawaan 8
```
- Grup `home` = `{ label: null, items: [{ key: "dashboard", label: "Beranda", icon: "grid", href: "/hub", description: "" }] }`.
  Label grup lain = huruf besar persis §6.3. `href` = `/hub/<key>`. Label & ikon item diambil dari `modulesFor`.
- `collapsible`: `pengaturan` (admin & SA) dan `sekolah-terpilih` (SA). `defaultOpen`: `pengaturan` false;
  `sekolah-terpilih` SA = `ctx.schoolSelected || ctx.demo`; lainnya true. `needsSchool`: `sekolah-terpilih` (SA &
  Pemda). `readOnly`: `sekolah-terpilih` Pemda.
- `isGroupOpen`: tidak `collapsible` → true; berisi `currentKey` → true; `stored[id]` terdefinisi → nilainya;
  selain itu `defaultOpen`.
- `SEARCH_SYNONYMS` minimal: `absen, absensi, presensi, hadir → attendance, my-attendance`; `spp, bayar, pembayaran,
  tagihan → billing, my-billing, spp-analytics`; `guru, wali kelas, admin → school-admins`; `tema, logo, warna,
  identitas → school-theme`; `audit, log → audit, platform-audit`; `libur → calendar, my-calendar,
  national-calendar`; `nilai → reports, my-reports`; `iklan → ad-review, campaigns`; `top-up, topup, saldo → topups,
  balance`; `izin, sakit → my-leave, attendance`; `murid, siswa → students`; `kelas, mapel, semester, tahun ajaran →
  academics`; `kata sandi, password, sesi → security`.
- Skor: label diawali kueri 3 · kata dalam label diawali kueri 2 · sinonim cocok 2 · kueri ada di label/deskripsi 1;
  seri = urutan menu. Kueri kosong → `[]`.

Test `nav-rules.test.ts` (persis):
1. SCHOOL_ADMIN, `permissions` kosong (= semua): id grup `[home, harian, data-sekolah, keuangan, pengaturan, akun]`,
   label item persis §6.3; `pengaturan.collapsible === true`, `defaultOpen === false`.
2. STUDENT: `[home, belajar, akun]`, label persis.
3. SUPER_ADMIN `{schoolSelected:false, demo:false}`: `sekolah-terpilih` 11 item, `collapsible`, `defaultOpen:false`,
   `needsSchool:true`; item terlihat saat semua grup ▸ tertutup ≤ 11; `{schoolSelected:true}` → `defaultOpen:true`;
   `{demo:true}` → `defaultOpen:true`.
4. REGION_ADMIN dengan izin MONITORS (`students.read, attendance.monitor, academics.read, reportCards.read,
   billing.read, announcements.read, calendar.read, schools.profile.read, region.monitor, notification.self,
   auth.self`): `[home, wilayah, sekolah-terpilih, akun]`, `sekolah-terpilih.readOnly === true`, tanpa Identitas
   sekolah/Admin & guru/Riwayat aktivitas.
5. SPONSOR: `[home, iklan, akun]`.
6. RBAC: admin tanpa `billing.read` → grup `keuangan` tidak ada.
7. Invarian: untuk setiap peran, himpunan kunci item (selain dashboard) = himpunan kunci `modulesFor(role, perms)`
   (tak ada modul hilang/ganda), dan setiap kunci `isKnownSection`.
8. `isGroupOpen`: berisi halaman aktif → true walau `stored` false; `stored` dihormati; bawaan.
9. `searchModules`: admin "absen" → item pertama Kehadiran; "SPP" → Tagihan & Analitik SPP; "guru" → Admin & guru;
   "KALÉNDER" → Kalender; "" → `[]`; "zzz" → `[]`; `limit` dihormati.

### 6.5 Pengalih sekolah (B1, fase 2) — menggantikan `<label className="scope-select">` di `hub.tsx`
- Konteks: `HubContextValue` tambah `school: SchoolRef | null` dan `setSchool(ref: SchoolRef | null): void` dengan
  `interface SchoolRef { readonly id: string; readonly name: string }`; `schoolId`/`setSchoolId` TETAP (kompatibel:
  `setSchoolId(id)` = `setSchool(id ? { id, name: "" } : null)`).
- Penyimpanan `sessionStorage.studenthub_school` = JSON `{"id":"…","name":"…"}`; nilai lama berupa id polos tetap
  dibaca (`name: ""`). Dihapus saat keluar (perilaku lama).
- Tampilan: di sidebar SA/Pemda di bawah kepala: tombol `.school-switcher` berisi kecil "Sekolah terpilih" + nama
  (atau "Belum ada sekolah terpilih") + ikon `switch`, `aria-haspopup="dialog"`.
- Dialog (`Dialog variant="sheet" title="Pilih sekolah"`), dipasang SEKALI di `HubShell` (bukan di dalam laci):
  `Field label="Cari sekolah"` + `Input placeholder="Nama sekolah atau NPSN"` (debounce 250 ms) → SA
  `GET /platform/schools?q=<q>&isActive=true&limit=10`, Pemda `GET /region/schools?q=<q>&limit=10` (tanpa `q` saat
  kosong); demo → `demoRows("/platform/schools")`. Hasil = daftar tombol (nama tebal, `NPSN · kota` kecil).
  Memilih → `setSchool`, tutup. Tombol teks "Hapus pilihan" bila ada pilihan. Galat → `ErrorState` + Coba lagi.
- `export function openSchoolSwitcher(): void` di `school-switcher.tsx` = `window.dispatchEvent(new
  CustomEvent("studenthub:open-school-switcher"))`; dialog pengalih mendengarkan event itu. Dipakai beranda SA (C2) dan
  `EmptyState` "Pilih sekolah" di Workspace (C4: teks "Pilih sekolah lewat tombol Sekolah terpilih di menu." + tombol
  "Pilih sekolah"); editor identitas (ID-2, fase sama dengan B1) mengirim event langsung.

### 6.6 Cari menu (B1, fase 2)
- `menu-search.tsx` dimuat malas (`React.lazy`) saat pertama dibuka. Pembuka: `IconButton label="Cari menu"
  icon="search"` di topbar (semua lebar layar) dan tombol "Cari menu" + `<kbd>Ctrl K</kbd>` (hanya `pointer:fine`) di
  sidebar; pintasan global Ctrl+K / ⌘K (`preventDefault`) hanya saat masuk.
- `Dialog title="Cari menu"`: `Input role="combobox" aria-expanded aria-controls="menu-search-list"
  aria-activedescendant` + `<ul id="menu-search-list" role="listbox">` `role="option"` (ikon + label + label grup).
  Kueri kosong = semua item dalam urutan menu; ↑/↓ memindah, Enter membuka (`capturePage("forward")` lalu
  `router.push(href, { scroll: false })`), Esc menutup. Tanpa hasil: "Tidak ada menu yang cocok." + "Coba kata lain, mis. absen,
  SPP, atau guru."

### 6.7 Kerangka: sidebar, topbar, tab bar (B1, fase 2)
File BARU `src/components/hub/shell/`: `sidebar.tsx`, `nav-group.tsx`, `school-switcher.tsx`, `menu-search.tsx`,
`topbar.tsx`, `tab-bar.tsx`, `demo-banner.tsx`, `contrast-switch.tsx`, `use-back.ts`. `frame.tsx` DIHAPUS.
- Sidebar (≥961px menempel kiri selebar `--sidebar-w`; ≤960px laci dengan `--shadow-3`): kepala = peran bersekolah
  (admin, siswa) → `IdentityStrip name={identity.shortName} caption={roleLabels[role]} fallback={monogram(name)}`;
  SA/Sponsor/Pemda → `Brand` + keterangan (nama perusahaan / nama wilayah / "Super admin"). Lalu pengalih sekolah
  (SA/Pemda), tombol Cari menu, `nav aria-label="Navigasi utama"` berisi grup (`nav-group.tsx`: label `.nav-label`,
  grup ▸ = `<button className="nav-group-toggle" aria-expanded aria-controls>` + ikon `down`), item `.nav-item`
  (`aria-current="page"` saat aktif; badge Notifikasi `CountBadge`). Kaki: `EnvSwitch`, `MenuInstallButton`,
  `ContrastSwitch` (`Switch label="Tampilan kontras tinggi"`), `ProviderCredit` (hanya admin sekolah & siswa), tombol
  akun (`Avatar` + nama + kecil "Keluar dari akun" + ikon `logout`).
- Item aktif: latar `--primary-soft`, teks `--primary-ink`, garis kiri 3px `--primary-line` (bukan blok primer pekat).
- CSS: `shell/app-shell.css` (grid `.app-shell`, `.main-shell`, `.page-content`, `.standalone`, `.demo-banner`,
  `scroll-padding`), `shell/sidebar.css` (`.sidebar`, `.sidebar-overlay`, `.nav-group`, `.nav-group-toggle`,
  `.nav-label`, `.nav-item`, `.account-button`, `.env-switch…`), `shell/topbar.css` (`.topbar…`, `.back-button`,
  `.mobile-menu`, `.notification-button`, `.env-badge`), `shell/tab-bar.css` (`.tab-bar`, `.tab-item`),
  `shell/identity.css` (`.sidebar-head`, `.school-switcher`, `.brand…`, `.brand-logo`, `.brand-mark`, logo di topbar),
  `shell/transitions.css` (isi `legacy/transitions.css` dengan token baru).
- Topbar (menempel atas, `--surface-1`, garis bawah `--border-1`, tinggi `--topbar-h`/`--topbar-h-mobile`): kiri =
  "Buka navigasi" (≤960px, disembunyikan ≤760px seperti sekarang) atau "Kembali" (bukan beranda, ≤960px); judul =
  judul modul (beranda: `shortName` untuk peran bersekolah, selain itu "Beranda"); kanan = "Cari menu", `EnvBadge`,
  tautan notifikasi (label lama, titik `badge-dot`), avatar → `/hub/security` ("Keamanan akun").
- Tab bar (≤760px): `nav aria-label="Navigasi cepat"`, 5 kolom: `tabItems` + tombol "Menu" (`aria-label="Menu,
  buka navigasi"`); `setSlideTabs` tetap dipanggil. Gaya: `--surface-1`, garis atas `--border-1`, `--shadow-2`,
  menempel bawah (bukan melayang), aktif = ikon & label `--primary-ink` + indikator 3px di atas.
- `page-slide.ts` membaca `--dur-page` (ganti `"--page-duration"`). Kontrak transisi tetap: geser 420 ms di ≤960px,
  pudar 240 ms (`--dur-base`) di desktop.

---

## 7. Beranda per peran

Aturan umum: setiap kartu punya `Skeleton` sendiri saat memuat, `ErrorState size="inline"` + "Coba lagi" sendiri
saat gagal (kartu lain tetap tampil), dan HANYA dirender bila akun memegang hak kartu itu (`me.permissions`; demo =
semua). Endpoint di bawah sudah diverifikasi ada di `src/lib/frontend/catalog.json` (parameter `limit` 1..100,
`meta.total` dari `pageMeta`).

### 7.1 Siswa (C1) — `student-home.tsx`
Urutan:
1. Kepala identitas: `IdentityStrip` (logo + `shortName` sekolah) lalu `<h1>{nama siswa}</h1>` + kecil "Siswa · {kelas}".
2. Kartu "Hari ini" (`section aria-labelledby`): jam sekolah berjalan (komponen `Clock` lama), judul+catatan dari
   `todayHeadline(today)`, titik progres "Masuk → Pulang" (`ol.day-progress` dua langkah, `aria-label="Kemajuan hari
   ini"`, langkah selesai = ikon `check-circle`), dan SATU tombol dari `homeCta(today)` (§7.6) sebagai
   `LinkButton variant="primary" size="lg" block`. Tanpa tombol bila `homeCta` → `null`.
3. `nav aria-label="Menu siswa"` 6 tile (urutan & label persis): Kehadiran (`/hub/my-attendance`, `check`), Izin &
   sakit (`/hub/my-leave`, `clipboard`), Rapor (`/hub/my-reports`, `report`), Tagihan (`/hub/my-billing`, `receipt`),
   Kalender (`/hub/my-calendar`, `calendar`), Profil (`/hub/my-profile`, `user`). Tile = `.tile` netral (latar
   `--surface-1`, garis `--border-1`, ikon dalam kotak `--primary-soft`/`--primary-ink`), grid 3 kolom HP / 6 desktop.
4. `SponsorSlot` (tetap satu, tidak diubah C1).
5. "Kabar terbaru" (perilaku lama).
Data: sama seperti sekarang (`/student/profile`, `/student/attendance/today`, `/notifications?limit=3`); tanpa
panggilan API baru. Layar sukses absen (`check-in-flow.tsx` langkah `done`): judul "Absen masuk tercatat" / "Absen
pulang tercatat", jam besar (`checkInTimeLocal`/`checkOutTimeLocal`), status (`Badge`), dan "Langkah berikutnya:"
("Absen pulang dibuka pukul {checkOutOpensAt}." / "Sampai jumpa besok." / alasan terlambat bila perlu) + tombol
primer "Selesai". Halaman Kehadiran: h1 "Kehadiran"; tombol "Absen sekarang" → "Absen masuk"; tambah intent
`?alasan=1` (membuka formulir alasan terlambat bila `lateReasonEditable`).

### 7.2 Admin sekolah (C2) — `homes/admin-home.tsx`
1. `PageHeader` "Selamat datang, {nama depan}" + tanggal panjang, tanpa tombol (aksi utama ada di kartu; tombol lama
   "Pantau kehadiran" dihapus).
2. Pemberitahuan semester (`checklistTermNotice`, perilaku lama `SchoolSetupPanel`).
3. Checklist "Siapkan sekolahmu" (`ChecklistCard`, data `GET /school/profile` → `schoolSetupSteps`) selama
   `!checklistComplete`: judul + "{done} dari {total} selesai" + bilah progres; HANYA langkah berikutnya
   (`setupProgress().next`) bertombol primer, langkah lain tautan teks.
4. "Perlu ditindaklanjuti" (§7.6 `attentionItems`): baris bernilai 0 disembunyikan; semua 0 → `EmptyState
   size="panel" icon="check-circle" title="Semua beres hari ini."`. Sumber:
   - Izin & sakit menunggu: `GET /school/leave-requests?status=PENDING&limit=1` → `meta.total`; hak `leave.review`;
     tautan `/hub/attendance`.
   - Anomali belum ditinjau: `GET /school/attendance/anomalies?review=UNREVIEWED&limit=1` → `meta.total`; hak
     `attendance.monitor`; tautan `/hub/attendance`.
   - Bukti transfer menunggu verifikasi: `summary.billing.pendingVerification`; hak `billing.read`; `/hub/billing`.
   - Siswa masih draf: `summary.students.draft`; hak `students.read`; `/hub/students`.
   - Rapor belum diterbitkan: `max(0, summary.reportCards.activeStudents − summary.reportCards.published)`; hak
     `reportCards.read`; `/hub/reports`.
   (`summary` = `GET /school/dashboard/summary`, hak `dashboard.read`.)
5. "Kehadiran hari ini": `summary.attendanceToday` (donat/angka) + `LinkButton icon="map" href="/hub/attendance"`
   "Lihat peta kehadiran".
6. 4 `Stat`: Siswa aktif, Kehadiran hari ini, SPP terkumpul, Rapor diterbitkan (rumus lama di `dashboard.tsx`).
7. Grafik `SchoolCharts` (perilaku & test `school-charts.spec.ts` tetap).
8. "Pengumuman terbaru" (`GET /school/announcements?limit=3`).

### 7.3 Super admin (C2) — `homes/platform-home.tsx` (BARU)
1. `PageHeader` "Selamat datang, {nama depan}" + tanggal.
2. "Perlu ditinjau" (`platformQueue`): Iklan menunggu (`GET /platform/ads?status=PENDING_REVIEW&limit=1`, hak
   `ads.review`, `/hub/ad-review`), Top-up menunggu (`GET /platform/topups?status=PENDING&limit=1`, `topup.review`,
   `/hub/topups`), Sponsor menunggu persetujuan (`GET /platform/sponsors?status=PENDING&limit=1`, `sponsor.admin`,
   `/hub/sponsors`). Tiap baris: ikon konsep, label, angka, tombol "Tinjau" (baris pertama bernilai > 0 = primer, sisanya
   sekunder). Semua 0 → "Tidak ada yang menunggu tinjauan.".
3. Statistik: Sekolah aktif (`GET /platform/schools?isActive=true&limit=1`, `schools.manage`), Siswa aktif
   (`GET /platform/users?role=STUDENT&isActive=true&limit=1`, `users.manage`), Sponsor aktif
   (`GET /platform/sponsors?status=APPROVED&limit=1`, `sponsor.admin`).
4. "SPP 3 bulan terakhir": `GET /analytics/spp?scope=all&months=3` (`billing.read`) → 3 `Stat`: Tingkat penagihan
   (`totals.collectionRate`), Menunggak (`totals.overdue.amount`, `totals.overdueStudents` siswa), Lunas telat
   (`totals.late.count`) + `LinkButton href="/hub/spp-analytics"` "Buka Analitik SPP".
5. Aksi: `Button variant="primary" icon="switch"` "Buka sekolah" (`openSchoolSwitcher()`) + `LinkButton
   href="/hub/schools"` "Daftarkan sekolah".
Demo: angka dari `src/lib/frontend/demo-homes.ts` (BARU, C2): `{ pendingAds, pendingTopups, pendingSponsors }`
dihitung dari data `demo-ads.ts` bila tersedia (selain itu 2/1/1), `schoolsActive: 2`, `studentsActive: 1284`,
`sponsorsActive: 1`; SPP dari data demo yang sudah dipakai halaman Analitik SPP (`demo-spp.ts`).

### 7.4 Admin Pemda (C2) — `homes/region-home.tsx` (BARU)
1. `PageHeader` "Selamat datang, {nama depan}" + nama wilayah (`me.region.cityName ?? me.region.provinceName`).
2. Statistik: Sekolah di wilayah (`GET /region/schools?limit=1` → `meta.total`, `region.monitor`); dari
   `GET /analytics/spp?scope=all&months=3` (`billing.read`; untuk Pemda `scope=all` = wilayahnya): Tingkat penagihan,
   Siswa menunggak (`totals.overdueStudents`), Total tunggakan (`totals.overdue.amount`).
3. "Tunggakan terbesar" (`topArrears(breakdown, 5)`): judul "Sekolah dengan tunggakan terbesar" bila
   `scope.childLevel === "school"` (admin kota), "Kabupaten/kota dengan tunggakan terbesar" bila `"city"` (admin
   provinsi). Baris: label, nominal, jumlah siswa menunggak, tombol "Pantau": sekolah → `setSchool({ id: key, name:
   label })` lalu `/hub/billing`; kota → `/hub/spp-analytics`.
4. "Cari sekolah": `Input` (debounce 250 ms) → `GET /region/schools?q=<q>&limit=5`; hasil bertombol "Pantau" →
   `setSchool` lalu `/hub/students`.
Demo: tidak ada persona Pemda; tanpa data demo.

### 7.5 Sponsor (D4, fase 4) — `sponsor/sponsor-home.tsx`
Urutan: pemberitahuan & onboarding (perilaku lama) → kartu saldo (pesan saldo rendah + `LinkButton variant="primary"`
"Isi saldo" tepat di sebelahnya, `/hub/balance`) → KPI → tren. Data & endpoint lama.

### 7.6 Aturan murni beranda (A, fase 1 — test DULU)
`src/lib/frontend/home-rules.ts` (BARU):
```ts
export interface AttentionFacts { readonly pendingLeave: number | null; readonly unreviewedAnomalies: number | null; readonly pendingPayments: number | null; readonly draftStudents: number | null; readonly unpublishedReports: number | null }
export interface AttentionItem { readonly key: keyof AttentionFacts; readonly title: string; readonly note: string; readonly count: number; readonly href: string; readonly icon: string }
export function attentionItems(facts: AttentionFacts): AttentionItem[];   // null/0 dibuang; urutan: pendingLeave, unreviewedAnomalies, pendingPayments, draftStudents, unpublishedReports
export function setupProgress(steps: readonly ChecklistStep[]): { readonly done: number; readonly total: number; readonly next: ChecklistStep | null };   // done = status "done"; total = semua langkah; next = langkah pertama "todo"
export interface QueueCounts { readonly pendingAds: number | null; readonly pendingTopups: number | null; readonly pendingSponsors: number | null }
export interface QueueItem { readonly key: keyof QueueCounts; readonly title: string; readonly count: number; readonly href: string; readonly icon: string }
export function platformQueue(counts: QueueCounts): QueueItem[];          // null/0 dibuang; urutan ads, topups, sponsors
export function topArrears<T extends { readonly overdue: { readonly amount: number } }>(rows: readonly T[], limit: number): T[];   // amount > 0, urut menurun, stabil
export function firstName(fullName: string): string;
```
Judul persis: pendingLeave "Izin & sakit menunggu persetujuan" (note "Setujui atau tolak sebelum rekap harian.",
`clipboard`, `/hub/attendance`); unreviewedAnomalies "Absen beranomali belum ditinjau" ("Periksa foto & lokasi yang
ditandai.", `alert`, `/hub/attendance`); pendingPayments "Bukti transfer menunggu verifikasi" ("Cocokkan dengan mutasi
rekening.", `receipt`, `/hub/billing`); draftStudents "Siswa masih draf" ("Lengkapi data lalu aktifkan akunnya.",
`graduation`, `/hub/students`); unpublishedReports "Rapor belum diterbitkan" ("Periksa nilai sebelum menerbitkan.",
`report`, `/hub/reports`). Antrean: "Iklan menunggu tinjauan" (`image`, `/hub/ad-review`), "Top-up menunggu
verifikasi" (`banknote`, `/hub/topups`), "Sponsor menunggu persetujuan" (`heart`, `/hub/sponsors`).
Test: urutan, pembuangan null/0, `setupProgress` (6 langkah, 4 done → `{done:4,total:6,next:<todo pertama>}`; semua
done → `next:null`), `topArrears` (0 dibuang, urutan, limit, stabil), `firstName("  Adinda Putri ")` → "Adinda".

`src/lib/frontend/student-home-rules.ts` (BARU):
```ts
export type HomeCtaKind = "check-in" | "check-out" | "late-reason";
export interface HomeCta { readonly kind: HomeCtaKind; readonly label: "Absen masuk" | "Absen pulang" | "Isi alasan"; readonly href: string }
export interface DayProgress { readonly checkedIn: boolean; readonly checkedOut: boolean }
export type HomeCtaInput = TodayView & { readonly record: (NonNullable<TodayView["record"]> & { readonly lateReason?: unknown; readonly lateReasonEditable?: boolean }) | null };
export function homeCta(today: HomeCtaInput): HomeCta | null;
export function dayProgress(today: HomeCtaInput): DayProgress;
```
Urutan keputusan `homeCta`: (1) ada `record`, belum `checkOutTimeLocal`, `canCheckOut === true` → `{check-out, "Absen
pulang", "/hub/my-attendance?pulang=1"}`; (2) `record.status === "TERLAMBAT"`, `lateReason` kosong (null/undefined),
`lateReasonEditable === true` → `{late-reason, "Isi alasan", "/hub/my-attendance?alasan=1"}`; (3) `canCheckIn` →
`{check-in, "Absen masuk", "/hub/my-attendance?absen=1"}`; (4) selain itu `null`. `dayProgress`: `checkedIn` = ada
record berstatus HADIR/TERLAMBAT; `checkedOut` = `checkOutTimeLocal` terisi. Test: 6+ kasus (belum absen jendela
buka; belum dibuka; Bima hadir sebelum 14:00 → null; Bima setelah pulang dibuka → check-out; Citra terlambat tanpa
alasan → late-reason; Citra sudah pulang → null; mode uji canCheckIn → check-in; libur → null).

`src/lib/frontend/login-rules.ts` (BARU):
```ts
export type IdentifierKind = "empty" | "nisn" | "npsn" | "email" | "digits" | "text";
export function normalizeIdentifier(raw: string): string;      // hanya angka/spasi/'-'/'.' → buang semua spasi,'-','.'; selain itu trim
export function identifierKind(raw: string): IdentifierKind;   // dari normalizeIdentifier: "" → empty; 10 digit → nisn; 8 digit → npsn; ada "@" → email; hanya digit → digits; lainnya text
export function identifierHint(kind: IdentifierKind): string | null;
export function isSchoolLoginPath(pathname: string): boolean;  // ^/s/\d{8}$
```
`identifierHint`: nisn "Masuk sebagai siswa (NISN)."; npsn "Masuk sebagai admin sekolah (NPSN)."; email "Masuk dengan
email."; digits "NISN 10 digit, NPSN 8 digit."; empty/text → null. Test: `" 0012 3456 78 "` → normalize
"0012345678", kind nisn; "2021-9183" → npsn; "Admin@Sekolah.id" → email (normalize hanya trim); "12345" → digits;
"budi" → text; "" → empty; `isSchoolLoginPath("/s/20219183")` true, `"/s/123"`, `"/hub"`, `"/s/20219183/x"` false.

`src/lib/frontend/workspace-rules.ts` (A, tambahan; test di `workspace-rules.test.ts`):
```ts
export interface QuickFilter { readonly param: string; readonly options: readonly { readonly value: string; readonly label: string }[] }
export function quickFilterFor(view: Operation | undefined): QuickFilter | null;   // parameter query "status" (atau "review") ber-enum 2..5 nilai → chip; label = `display(nilai, param)` dari `src/lib/frontend/format.ts`; lainnya null
export const IMMEDIATE_ACTIONS: ReadonlySet<string>;   // markNotificationRead, markAllNotificationsRead, activatePlatformUser, reactivatePlatformSchool, activateSchoolAdmin, reactivateSponsor
export function runsImmediately(op: Operation): boolean;   // IMMEDIATE_ACTIONS.has(op.id) && !isDangerAction(op)
export function keepsResultView(op: Operation, data: unknown): boolean;   // GET → true; data memuat kunci /password|secret|otpauth|token/i (dalam) → true; importSchoolStudents → true; lainnya false
export function isDirty(initial: Readonly<Record<string, unknown>>, current: Readonly<Record<string, unknown>>): boolean;   // banding dalam; "" ≡ undefined ≡ null
export const IMMEDIATE_SUCCESS: Readonly<Record<string, string>>;   // toast: markAllNotificationsRead "Semua notifikasi ditandai dibaca."; markNotificationRead "Notifikasi ditandai dibaca."; activate*/reactivate* "{Objek} diaktifkan kembali."
```
Test: `quickFilterFor` leave-requests (5 nilai) → chip; `listSchoolStudents` `status` tanpa enum → null; enum 6
nilai → null; `runsImmediately` true/false; `keepsResultView` untuk respons `{ temporaryPassword }` bersarang = true,
`{ id }` = false; `isDirty({a:""},{})` false, `{a:1}` vs `{a:2}` true, array & objek bersarang.

Label lain di `workspace-rules.ts` (`ACTION_LABELS`, `VIEW_LABELS`) yang memakai istilah pensiun (§6.1) diganti A
sesuai glosarium, KECUALI "Simpan & lanjutkan" dan label yang ditegaskan test browser (biarkan, catat di laporan).

---

## 8. Pola layar (dipakai semua paket)

### 8.1 Kepala halaman
`PageHeader`: h1 = judul modul; satu baris deskripsi; maksimal 1 tombol primer (menyebut objek: "Siswa baru",
"Tagihan baru"), ≤2 sekunder, sisanya menu "Lainnya" (`IconButton icon="more"` + teks "Lainnya" di layar lebar) yang
menjelaskan tiap aksi dalam satu kalimat (perilaku `ActionMenu` lama, pola disclosure). Di HP tombol primer selebar
baris.

### 8.2 Filter & chip
- Parameter status ber-enum ≤5 nilai (`quickFilterFor`) tampil sebagai `FilterChips` di atas tabel (tanpa membuka
  panel Filter). Filter lain lewat tombol "Filter" (`icon="filter"`) yang membuka panel `Fields`.
- Filter aktif (selain nilai bawaan & paginasi) tampil sebagai `ActiveFilters` ("Status: Menunggu ×", "Kelas: X IPA 1
  ×") + "Hapus semua".
- Pencarian (`aria-label="Cari data"`) tetap di toolbar; debounce 300 ms (perilaku lama).

### 8.3 Tabel → kartu di HP
- `DataTable` (`data-view.tsx`): `<table className="data-table">`; setiap `<td data-label={label(k)}>`; kolom detail
  `data-label=""`. `tbody tr` & tombol "Lihat detail …" TETAP (test bergantung).
- `patterns/data-table.css` `@media (max-width: 760px)`: `thead` disembunyikan visual (tetap terbaca pembaca layar),
  `tbody tr` jadi kartu (`--surface-1`, `--border-1`, `--radius-lg`, padding `--card-pad`), `td` baris flex dengan
  `td::before { content: attr(data-label) }` (warna `--text-3`, `--text-sm`), kolom detail di kanan atas kartu.
  Hanya berlaku untuk `table.data-table` (tabel dokumen/rekap/lembar nilai tidak).
- Baris: tinggi minimum `--row-h`, padding `--cell-pad-y`/`--cell-pad-x`, angka `tabular-nums`, header `--surface-2`.

### 8.4 Memuat, kosong, galat
- Muat pertama: `Skeleton label="Memuat data" lines={5}`. Muat ulang dengan data lama: baris lama tetap, dibungkus
  `.is-refreshing` (opacity 0,55, `aria-busy="true"`), tanpa skeleton.
- >400 ms selalu ada indikator (skeleton / spinner tombol).
- Kosong = SATU kalimat + tombol buat di sebelahnya bila ada operasi buat: `EmptyState title="Belum ada siswa."
  action={<Button variant="primary" icon="plus">Siswa baru</Button>}`; hasil cari/filter kosong: "Tidak ada data yang
  cocok." + `Button` "Hapus filter".
- Galat: `ErrorState size="page"` (judul "Data belum berhasil dimuat", pesan server apa adanya, "Coba lagi"). Data demo
  TIDAK pernah menggantikan galat.

### 8.5 Detail baris (`record-dialog.tsx`, C4)
`Dialog variant="sheet" className="detail-dialog"` (lembar bawah di HP), eyebrow "INFORMASI LENGKAP", isi `Details` /
dokumen rapor, kaki (urutan terimplementasi): "Ubah" (aksi utama, primer) → aksi lain → aksi berbahaya
(`danger-outline`) dipisah garis pemisah → "Cetak / PDF" → "Selesai". Alasan: aksi yang paling sering dipakai di awal, yang
merusak dijauhkan dari ibu jari dan dari "Selesai" agar tidak tertekan tak sengaja. Detail bersarang & dialog khusus (`RecordDialogRenderer`) tetap didukung.

### 8.6 Konfirmasi & aksi langsung
- `runsImmediately(op)` → tanpa dialog: kirim langsung, tombol `busy`, sukses → toast `IMMEDIATE_SUCCESS[op.id]`,
  muat ulang; galat → toast pesan server. ("Tandai semua dibaca" langsung jalan — test `notification-badge.spec.ts`.)
- `isDangerAction(op)` → dialog dengan `Checkbox` "Saya memahami dampaknya dan ingin melanjutkan tindakan ini." dan
  tombol `danger` bernama aksinya (`actionLabel(op)`, mis. "Nonaktifkan"), bukan "Simpan & lanjutkan".
- Formulir lain: tombol "Simpan & lanjutkan" (tetap).
- Penjaga "Buang perubahan?": menutup formulir/dialog saat `isDirty(awal, sekarang)` → peringatan di dalam dialog
  (`role="alertdialog"`, judul "Buang perubahan?", teks "Isian yang belum disimpan akan hilang.", tombol "Kembali
  mengisi" (fokus awal) dan `danger` "Buang perubahan") — generalisasi `useCloseGuard` (`wizard-kit.tsx`).

### 8.7 Toast
Satu toast, `role="status"`, kalimat lampau + akibat ("Siswa diaktifkan. Siswa sudah bisa masuk."). Tidak untuk galat
formulir (galat formulir = `error-message role="alert"` di dalam formulir).

### 8.8 Wizard
`WizardDialog`: di atas bilah langkah tampil "Langkah {n} dari {N}" (`.wizard-count`), bilah langkah lama tetap. Layar
akhir setiap wizard: ringkasan hasil (angka/daftar) + "Langkah berikutnya" (1–2 tautan) + tombol primer "Selesai".
Aturan kunci & `useCloseGuard` tetap.

### 8.9 Formulir buatan tangan
≤7 isian per grup `<fieldset className="form-group"><legend>…</legend>` (`patterns/form-grid.css`); label di atas
isian; hint di bawah label; galat di bawah isian (`Field error`); wajib = " *" + `required`. Formulir generik
`Fields` (katalog) tidak dipecah otomatis.

### 8.10 Login (C5)
Komponen formulir masuk dipakai bersama `/hub` dan `/s/<npsn>`. Isian identifier: label "NISN, NPSN, atau email",
`autoComplete="username"`, `inputMode="text"`; di bawahnya `<small id="identifier-hint" aria-live="polite">` =
`identifierHint(identifierKind(nilai))`; saat kirim nilai = `normalizeIdentifier`. Login umum tetap SSR tanpa splash
untuk tamu, h2 "Senang bertemu lagi.", demo picker di luar produksi, `LoginInstallLink`, `EnvSwitch`.

### 8.11 Gerak
Umpan balik tekan `--dur-instant`; buka/tutup menu, chip, toggle `--dur-fast`; dialog/sheet/laci `--dur-base`;
transisi halaman `--dur-page`; choreografi splash (`SPLASH_MS`) tetap. Semua dimatikan oleh reduced-motion (§3.2).


### 8.12 Pola listener global
Listener global (`document`/`window`: pintasan Ctrl+K, peristiwa antar-paket) dipasang SEKALI saat mount
(`useEffect(..., [])`) dan membaca status terbaru lewat ref yang diisi di `useLayoutEffect` (mis. `enabledRef` di
`use-menu-search.ts`). Jangan pasang-ulang listener pada setiap perubahan status: ada jendela tanpa listener saat efek
bertukar, sehingga tombol yang ditekan tepat setelah kerangka muncul terlewat. Periksa `typeof event.key === "string"`
(keydown autofill Chrome tidak membawa `key`).

---

## 9. Kepemilikan berkas per paket

Aturan: dalam SATU fase, satu berkas hanya dimiliki satu paket. "Baca saja" = boleh diimpor/dibaca, tidak diubah.
Semua paket BOLEH membaca seluruh repo. Berkas di luar kolom "boleh" yang ternyata perlu diubah → JANGAN ubah; tulis di
"SERAH-TERIMA" laporan. Path relatif dari akar repo. Tambahan untuk C5, D1–D4: berkas token domain bernama di §3.1
(`src/styles/tokens/domain-<nama>.css`) termasuk kolom "boleh" paket itu; C5 juga mengimpor `domain-brand.css` dari
`src/app/layout.tsx`.

### 9.1 Tabel

| Paket (fase) | Boleh dibuat/diubah | JANGAN disentuh (contoh rawan) | Bergantung pada | Test wajib ditambah/diubah |
|---|---|---|---|---|
| **DS-1a** token & CSS (1) | `src/styles/**` (semua; `git mv` ke `legacy/`, buat `layers.css`, `tokens/*`, `base/*`, `components/*`, `patterns/form-grid.css`; hapus `student-rounded.css`); hapus `src/app/globals.css`; `src/app/layout.tsx` (impor CSS & font saja); `src/lib/frontend/fonts.ts` BARU; `src/lib/frontend/css-rules.ts` + `css-rules.test.ts` BARU; `src/lib/frontend/theme-css.test.ts`; `src/lib/schools/theme-rules.ts` + `theme-rules.test.ts`; `src/lib/attendance/monthly-recap-rules.test.ts` (hanya path & judul test token → `src/styles/tokens/semantic.css`); `src/components/hub/fields.tsx` (hanya baris `import "@/styles/patterns/form-grid.css";`); `src/app/pasang/page.tsx` (hanya path impor → `../../styles/legacy/install-page.css`) | `src/components/ui/**`, `src/lib/schools/identity-*`, `modules.ts`, `theme.ts`, `hub.tsx` | — | `css-rules.test.ts`, `theme-css.test.ts`, `theme-rules.test.ts` (properti 2.000), `monthly-recap-rules.test.ts` (path) |
| **DS-1b** primitif (1) | `src/components/ui/**` BARU (`cx.ts`, `cx.test.ts`, `icon-paths.ts`, `icon.tsx`, `button.tsx`, `icon-button.tsx`, `card.tsx`, `dialog.tsx`, `field.tsx`, `tabs.tsx`, `tabs-keys.ts`, `tabs-keys.test.ts`, `badge.tsx`, `state.tsx`, `toast.tsx`, `stat.tsx`, `avatar.tsx`, `provider-credit.tsx`, `identity-strip.tsx`, `page-header.tsx`, `filter-chips.tsx`, `icon-paths.test.ts`); `src/components/hub/icon.tsx` (pembungkus) | semua CSS, `hub-link.tsx`, pemakai komponen lama | — | `cx.test.ts`, `tabs-keys.test.ts`; test ikon di `icon-paths` (setiap nama punya path non-kosong; 60 nama; `asIconName("x") === "report"`) dalam `src/components/ui/icon-paths.test.ts` BARU |
| **ID-1** backend identitas (1) | `prisma/schema/school.prisma`; `prisma/migrations/20261206100000_school_identity/migration.sql` BARU; `src/lib/schools/{identity-rules,identity-schemas,identity-dto,identity-service,identity-logo-service,identity-contracts,public-school-service}.ts` BARU (+ `identity-rules.test.ts`); `src/lib/schools/theme-service.ts` & `src/lib/schools/service.ts` (panggilan `invalidatePublicSchools()` saja); `src/lib/auth/policy/schools.ts`; `src/lib/roles/catalog.ts`; `src/lib/http/rate-limits.ts` + `rate-limits.test.ts`; `src/lib/openapi/registry.ts`; `src/lib/app-settings/image-response.ts`; `src/lib/tx.ts` (komentar urutan kunci); `src/lib/auth/{me-query,dto,auth-schemas}.ts` (+ test terkait); `src/lib/frontend/types.ts`; `src/lib/frontend/catalog.json` & `docs/openapi.json` (hasil `pnpm frontend:sync` / `pnpm openapi:export`); route BARU `src/app/api/v1/school/identity/route.ts`, `…/school/identity/logo/route.ts`, `src/app/api/v1/public/schools/[ref]/route.ts`, `…/[ref]/logo/route.ts`; `tests/integration/schools/school-identity.test.ts` & `public-school.test.ts` BARU; test integrasi `/auth/me` yang ada (bila bentuk respons ditegaskan) | `theme-rules.ts` (milik DS-1a), CSS, komponen | — | `identity-rules.test.ts`; integrasi (§9.4 daftar kasus); `rate-limits.test.ts`; `registry.test.ts` lolos; `auth-schemas.test.ts` |
| **A** aturan IA (1) | `src/lib/frontend/modules.ts` + `modules.test.ts`; `src/lib/frontend/{nav-rules,home-rules,student-home-rules,login-rules}.ts` + test BARU; `src/lib/frontend/workspace-rules.ts` + `workspace-rules.test.ts`; test browser — HANYA teks yang berubah karena judul modul/tab: `tests/browser/frontend.spec.ts` ("Data siswa"→"Siswa", "Kampanye saya"→"Kampanye", "Rapor saya"→"Rapor", link nav "Absensi"→"Kehadiran", "Tema sekolah"→"Identitas sekolah", "Tagihan saya"→"Tagihan"), `tests/browser/page-slide-scenario.ts` & `scroll-memory-scenario.ts` (nama tab "Absensi"→"Kehadiran", h1 "Rapor saya"→"Rapor"; h1 "Absensi" halaman Kehadiran TETAP sampai C1), `tests/browser/platform-review.spec.ts` (h1 "Tinjauan iklan"/"Tinjauan top-up"), `tests/browser/sponsor-campaigns.spec.ts` (h1 "Kampanye", "Saldo") | komponen, CSS, `types.ts` | — | 5 berkas test aturan (§6.4, §7.6) |
| **B1** kerangka (2) | `git mv` ke `src/app/(shell)/layout.tsx` & `src/app/(shell)/hub/[[...section]]/page.tsx`; `src/app/layout.tsx` (impor CSS shell, hapus impor legacy milik B1); `src/components/hub/shell/**` BARU (§6.7); hapus `src/components/hub/frame.tsx`; `src/components/hub/{hub,use-session,context,page-slide}.tsx/.ts`; `src/lib/frontend/theme.ts` + `theme.test.ts`; `src/lib/frontend/appearance-rules.ts` + test BARU; `src/lib/frontend/nav-icons.test.ts` BARU (setiap ikon di `nav-rules`/`modules` adalah `IconName`); `src/styles/shell/{app-shell,sidebar,topbar,tab-bar,identity,transitions}.css` BARU; hapus `src/styles/legacy/{glass,shell,transitions}.css`; BARU `src/styles/legacy/login.css` (aturan login dari `legacy/shell.css`); `src/styles/legacy/student.css` (HANYA menambah `.gps-wait` di akhir); `tests/browser/nav.spec.ts` BARU; `tests/browser/frontend.spec.ts` (hapus test "tema sekolah (demo)…", sesuaikan langkah navigasi), `tests/browser/splash.spec.ts` (bila skrip boot berubah) | `hub-section.tsx`, `theme-settings.tsx`, `identity/**`, `login.tsx`, `splash*.ts(x)` | DS-1a, DS-1b, ID-1, A | `appearance-rules.test.ts`, `theme.test.ts`, `nav-icons.test.ts`, `nav.spec.ts` (§9.4) |
| **ID-2** editor identitas (2) | `src/components/hub/identity/**` BARU; `src/lib/frontend/identity-editor-rules.ts` + test BARU; `src/components/hub/hub-section.tsx`; hapus `src/components/hub/theme-settings.tsx`; `src/styles/pages/identity.css` BARU; `tests/browser/identity.spec.ts` BARU | `hub.tsx`, `use-session.ts`, `context.tsx`, `theme.ts`, `frontend.spec.ts`, `legacy/**` | DS-1b, ID-1, A | `identity-editor-rules.test.ts`, `identity.spec.ts` |
| **C1** siswa (3) | `src/components/hub/student-home.tsx`; `src/components/hub/student/**` BARU (mis. `today-card.tsx`, `student-tiles.tsx`); `src/components/hub/attendance/{attendance-page,check-in-flow}.tsx`; `src/components/hub/attendance/check-in-success.tsx` BARU; `src/styles/pages/{student-home,attendance}.css` BARU; kosongkan `src/styles/legacy/student.css`; `tests/browser/{frontend,student-ads,student-ads-webkit,transitions-webkit,attendance-notices}.spec.ts`, `page-slide-scenario.ts`, `scroll-memory-scenario.ts` | `hub.tsx`, `layout.tsx`, `ads/**`, `workspace*` | fase 1–2 | perbaiki 5 test yang sudah gagal di master (`frontend.spec.ts:121/164/233`, `student-ads.spec.ts:26`, `transitions-webkit.spec.ts:9`) + "Menu siswa" 6 tautan, "Absen masuk" |
| **C2** beranda staf (3) | `src/components/hub/dashboard.tsx`; `src/components/hub/homes/**` BARU (`admin-home.tsx`, `platform-home.tsx`, `region-home.tsx`, `home-parts.tsx`); `school-setup.tsx`; `checklist-card.tsx`; `dashboard-charts.tsx`; `src/components/hub/charts/**`; `src/components/hub/school-charts/**`; `src/lib/frontend/demo-homes.ts` BARU (+ `demo.ts` bila perlu); `src/styles/pages/{dashboard,school-charts}.css` & `src/styles/patterns/chart.css` BARU; kosongkan `src/styles/legacy/{charts,school-charts}.css` | `hub.tsx`, `layout.tsx`, `legacy/content.css`, `sponsor/**`, `spp/**` | fase 1–2 | `school-charts.spec.ts`; `homes.spec.ts` BARU |
| **C4** pola daftar/dialog (3) | `src/components/hub/{workspace,workspace-parts,data-view,action-dialog,fields}.tsx` + `action-dialog.test.ts`; `src/components/hub/record-dialog.tsx` BARU; `src/components/hub/wizards/wizard-kit.tsx`; `src/components/hub/academics/form-kit.tsx`; `src/styles/patterns/{page-header,data-table,filter-bar,list-row,detail,wizard}.css` BARU; `src/styles/legacy/content.css` (migrasi + PECAH ke `content-d2.css`, `content-d3.css`, `content-d4.css` BARU, §3.3); `src/styles/legacy/wizards.css` | `frontend.spec.ts` (milik C1; label yang ditegaskan di sana wajib tetap), `hub.tsx`, `layout.tsx` | fase 1–2 | `notification-badge.spec.ts` ("Tandai semua dibaca" langsung jalan); unit test aturan baru bila ada |
| **C5** masuk & PWA (3) | `src/components/hub/login.tsx`; BARU `src/components/hub/{login-form,school-login,guest-context}.tsx`; `src/app/(shell)/s/[npsn]/{page,not-found}.tsx` BARU; `src/components/hub/hub.tsx` (HANYA cabang tamu & pengalihan `/s`); `src/components/hub/use-session.ts` (asal login, tujuan keluar, prapilih sekolah); `src/components/hub/{splash-screen.tsx,splash.ts,use-splash.ts,school-art.tsx,install.tsx,install-page.tsx}`; `src/app/pasang/page.tsx`; `public/sw.js` (HANYA HTML halaman offline; teks "Kamu sedang offline" tetap); `src/lib/frontend/demo-school.ts` BARU; `src/styles/pages/{login,install}.css` & `src/styles/shell/splash.css` BARU; `src/app/layout.tsx` (impor `shell/splash.css`, hapus impor legacy milik C5); hapus `src/styles/legacy/{login,login-art,splash,install,install-page}.css`; `tests/browser/{school-login.spec.ts BARU, splash,install,offline}.spec.ts` | `frontend.spec.ts` (label login yang ditegaskan wajib tetap), `e2e/pwa.spec.ts`, `src/app/manifest.ts` (kecuali manifest per sekolah opsional di folder `/s`) | fase 1–2 | `school-login.spec.ts`; Lighthouse lokal `/hub` & `/s/00000000` |
| **D1** kehadiran admin (4) | `src/components/hub/attendance-admin/**`; `src/styles/pages/monitor.css` BARU; kosongkan `src/styles/legacy/monitor.css`; `tests/browser/attendance-monitor.spec.ts` | `layout.tsx`, `legacy/content-d*.css` | fase 1–3 | spec sendiri |
| **D2** akademik/wizard/rapor/SPP (4) | `src/components/hub/academics/**`, `src/components/hub/wizards/**`, `src/components/hub/{report-card,domain-views}.tsx`, `src/components/hub/spp/**`; `src/styles/pages/{academics,wizards,spp,documents}.css` BARU; kosongkan `src/styles/legacy/{academics,wizards,spp,content-d2}.css`; `tests/browser/frontend.spec.ts` (test lembar nilai/kalender bila perlu) | `layout.tsx` | fase 1–3 | spec terkait |
| **D3** platform (4) | `src/components/hub/platform/**`; `src/styles/pages/{review,accounts,roles,app-settings}.css` BARU; kosongkan `src/styles/legacy/{review,accounts,roles,content-d3}.css`; `tests/browser/platform-review.spec.ts` | `layout.tsx` | fase 1–3 | spec sendiri |
| **D4** sponsor & kartu akun (4) | `src/components/hub/sponsor/**`, `src/components/hub/ads/**`, `src/components/hub/{security-panel,security-card,notification-prefs,notification-categories-field,web-push,web-push-card,attendance-reminder-card}.tsx`; `src/styles/pages/{campaigns,sponsor,partner,account}.css` BARU; kosongkan `src/styles/legacy/{campaigns,sponsor,ads,content-d4}.css`; `tests/browser/{sponsor-campaigns,sponsor-insights,notification-prefs,web-push,attendance-reminder}.spec.ts` | `layout.tsx`, `legacy/content-d2.css`, `legacy/content-d3.css` | fase 1–3 | spec sendiri (+ `student-ads.spec.ts`, `student-ads-webkit.spec.ts` bila slot mitra berubah) |

### 9.2 Serah-terima berkas bersama antarfase (eksplisit)
- `src/app/layout.tsx`: DS-1a (1) → B1 (2) → C5 (3) → penutup fase 3 & 4 (merge agent). D1–D4 TIDAK.
- `src/components/hub/hub.tsx`: B1 (2) → C5 (3, cabang tamu saja).
- `src/components/hub/use-session.ts`: B1 (2) → C5 (3).
- `tests/browser/frontend.spec.ts`: A (1) → B1 (2) → C1 (3) → D2 (4).
- `tests/browser/page-slide-scenario.ts`, `scroll-memory-scenario.ts`: A (1) → C1 (3).
- `tests/browser/platform-review.spec.ts`: A (1) → D3 (4). `sponsor-campaigns.spec.ts`: A (1) → D4 (4).
- `src/components/hub/fields.tsx`: DS-1a (1, satu baris impor) → C4 (3).
- `src/styles/legacy/student.css`: DS-1a (1) → B1 (2, tambah `.gps-wait`) → C1 (3).
- `src/styles/legacy/content.css`: DS-1a (1) → C4 (3, pecah). ID-2 (2) hanya MENYALIN darinya (baca saja).
- `src/components/hub/hub-section.tsx`: ID-2 (2) saja (+ FIX2-PERF: satu impor `legacy/content.css`).
- Paket fase 3/4 yang memindah satu berkas `legacy/*.css` ke `pages/*.css` mengimpor berkas BARU itu dari modul fitur
  yang sama dengan yang kini mengimpor berkas legacy-nya (§3.4; cari `grep -rn "legacy/<berkas>.css" src`), lalu
  menghapus impor lama di modul itu — `layout.tsx` tidak disentuh.
- Aturan legacy yang kini kalah oleh `components/*` (pindahkan ke `pages/*.css` oleh pemiliknya; legacy tetap di `@layer base`, urutan layer TIDAK diubah):
  - C4 (awal fase 3): `legacy/content.css` ~253-255 `.heading-actions > .button.secondary { padding; white-space: normal }` (tombol header meluap di 390px).
  - C2: `legacy/school-charts.css` ~20 `.sc-month > .stat-card.stat-tile { padding:0; border:0; background:none }`.
  - D1: `legacy/monitor.css` ~214, ~273 `.panel.recap-toolbar` (flex-direction/padding).
  - D2: `legacy/spp.css` ~4 `.panel.spp-filters`.
  - D3/D4: `legacy/campaigns.css` ~80, ~229, ~233, `legacy/sponsor.css` ~129, `legacy/review.css` ~130 (dialog kampanye layar penuh di HP, tombol footer membungkus, padding).
  - Cabang fitur TIDAK boleh digabung ke master sebelum fase 4 selesai.
- Serah-terima dari fase 2 (wajib dikerjakan pemiliknya di fase 3/4):
  - C1: `.today-card.tone-action|warning|success|neutral` (border kiri 6px berwarna status), `.access-row.granted|blocked` (warna border), `.tile-icon` (latar ikon) — dulu di glass.css/shell.css, kini hilang; definisikan ulang di pages/student-home.css / pages/attendance.css. `tests/browser/page-slide-scenario.ts:36` ganti `--page-duration` → `--dur-page`.
  - C2: `.quick-icon.tone-0..3` dan `.stat-card:nth-child(even) .stat-icon` → pages/dashboard.css.
  - D2: `src/components/hub/spp/spp-analytics-page.tsx:71` memakai `scope-select spp-select`; `.scope-select` sudah tidak ada → definisikan `.spp-select` (flex kolom, gap var(--space-2), max-width 420px, label tebal) di pages/spp.css.
  - C4/D3: `.dialog-body .table-scroll { background: var(--surface-1) }` (dulu di glass.css).
  - D1: `legacy/monitor.css` ~110 masih memakai backdrop-filter & --glass-* → hapus saat migrasi.
  - F3: komentar lama yang menyebut `app/hub/layout.tsx` (branding.tsx, env-switch.tsx, section-outlet.tsx, early-demo.ts, splash-rules.ts, docs/FRONTEND.md) → `app/(shell)/layout.tsx`.
  - Penutup fase 4: anggaran CSS — shell/*.css ±19,9 KB (target ±8,5 KB tanpa splash) dan components/*.css ±21 KB (target 12 KB) perlu dipangkas; jangan menaikkan anggaran.
  - Semua paket: uji browser dijalankan dengan `PW_FRONTEND_PORT=<port unik>` (B1: 3034; fase 3: C1 3041, C2 3042, C4 3043, C5 3044).
- Kontrak antar-paket fase 2 tanpa impor silang: ID-2 membuka pengalih sekolah dengan
  `window.dispatchEvent(new CustomEvent("studenthub:open-school-switcher"))`; B1 mendengarkan event itu dan
  `openSchoolSwitcher()` (ekspor B1) mengirim event yang sama.

### 9.3 Penutup fase (merge agent orkestrator, berurutan setelah semua paket fase digabung)
1. Hapus setiap `src/styles/legacy/*.css` yang isinya hanya komentar + baris impornya di `src/app/layout.tsx`.
2. Fase 2: hapus `applyTheme`/`themeStyleEntries` dari `theme.ts` bila tidak ada pemakai (`grep`), sesuaikan test.
3. Fase 4: hapus folder `src/styles/legacy/` (harus kosong), hapus blok "ALIAS LAMA" di `tokens/semantic.css` (dan
   `--line` di kedua blok `tokens/modes.css`),
   pastikan tes anggaran `css-rules.test.ts` kini aktif & lolos (gagal → daftar berkas terbesar ke laporan, tidak
   menaikkan anggaran).
4. `pnpm typecheck && pnpm lint && pnpm test:unit`; commit `chore: hapus berkas CSS legacy kosong (fase N)`.

### 9.4 Daftar test baru (ringkas, isi minimum)
- `nav.spec.ts` (B1): admin demo → urutan grup §6.3, PENGATURAN tertutup lalu `/hub/school-theme` membukanya otomatis
  dengan `aria-current="page"`; SA (mock API) tanpa sekolah → "Pilih sekolah dulu", pengalih: cari → pilih → grup
  terbuka & `sessionStorage.studenthub_school` berisi `{id,name}`; Ctrl+K → "Cari menu", ketik "absen" → opsi pertama
  "Kehadiran", Enter berpindah; sakelar kontras → `html[data-contrast="more"]` bertahan setelah muat ulang;
  `localStorage.studenthub_glass="off"` → dimigrasi; HP 390px siswa: tab bar Beranda, Kehadiran, Rapor, Tagihan, Menu,
  tanpa luapan horizontal; tanpa kedip: cache `studenthub_identity` sah + penanda sesi → `html` ber-`data-shape` saat
  `DOMContentLoaded` (sebelum hidrasi); tamu tidak pernah ber-`data-shape`.
- `identity.spec.ts` (ID-2): demo admin buka `/hub/school-theme` → h1 "Identitas sekolah"; klik "Hijau Madani" →
  `--primary` panel pratinjau `#15803d`, `:root` tetap `#1d4ed8`; "Simpan identitas" → toast "Warna demo diterapkan…";
  persona STUDENT → `:root --primary` `#15803d`; Keluar demo → `#1d4ed8`. Mock API: PUT `/school/identity` body persis
  §5.4 (nilai bawaan → `null`), unggah logo multipart field `file`; izin tanpa `schools.identity.update` → isian
  nonaktif + teks admin utama; `primaryClash` tampil untuk `#b91c1c`.
- `homes.spec.ts` (C2): SA mock → antrean (angka & "Tinjau" ke URL benar), semua 0 → "Tidak ada yang menunggu
  tinjauan."; satu endpoint 500 → hanya kartu itu menampilkan galat + Coba lagi; Pemda mock → statistik & tunggakan
  terbesar; admin: urutan checklist → Perlu ditindaklanjuti → Kehadiran hari ini; semua 0 → "Semua beres hari ini.".
- `school-login.spec.ts` (C5): `/s/00000000` → h1 "SMA Cendekia Nusantara", tagline, "didukung studenthub.id",
  `meta[name=robots]` noindex, tanpa tombol "Masuk demo sebagai"; `/s/123` & `/s/99999999` → "Halaman sekolah tidak
  ditemukan"; penanda sesi → dialihkan ke `/hub`; login (mock) di `/s/00000000` → `/hub`, keluar → kembali ke
  `/s/00000000`; hint identifier berubah (NISN/NPSN/email).
- Integrasi ID-1 (`school-identity.test.ts`, `public-school.test.ts`): GET bawaan; SA tanpa `schoolId` ditolak, id tak
  dikenal 404; admin sekolah lain 403 SCOPE_MISMATCH; PUT admin utama 200 + 1 audit; PUT sama → tanpa audit baru; admin
  tambahan 403 PRIMARY_ADMIN_ONLY; siswa 403; validasi (nama 1 huruf, shape tak dikenal, kunci asing, tagline baris
  baru) 400; unggah PNG 128px → `logoUrl`; logo publik `?v=<versi>&size=128` → 200 `image/webp` + `immutable`; `v`
  salah → `max-age=300`; `size=999` → 400; logo 32px → 422 LOGO_INVALID; berkas sama dua kali → audit sekali; DELETE
  → audit `school.logo_remove`, logo publik 404; publik npsn → 200 + header cache + tanpa field sensitif; nonaktif /
  tak dikenal / "abc" / "00000000" → 404 SCHOOL_NOT_FOUND (badan identik); PUT tema → GET publik langsung warna baru
  (cache dibersihkan); `/auth/me` admin & siswa memuat `school.identity` & `school.loginPath`.

---

## 10. Definisi selesai, format laporan, aturan git

### 10.1 Definisi selesai (semua paket)
1. Semua butir paket di dokumen ini terpenuhi; `git diff --stat <basis>..HEAD` hanya berisi berkas milik paket (§9).
2. `pnpm typecheck` 0 galat · `pnpm lint` 0 error · `pnpm test:unit` lolos · paket ID-1: `prisma migrate deploy` ke DB
   test lalu `TEST_DB_NO_RESET=1 pnpm test:int` lolos (galat 503 `storage.disk_low` = lingkungan; tulis di laporan).
3. Test browser milik paket dijalankan (`pnpm exec playwright test -c playwright.frontend.config.ts <spec…>`); bila
   tidak bisa dijalankan di mesin, tulis alasannya. Test yang memang sudah gagal sebelum paket (§9.1 C1) dicatat.
4. Berkas < 800 baris, fungsi < 50 baris, tanpa `any`, tanpa `console.*`, identifier Inggris, teks Indonesia.
5. Khusus: DS-1a — `adblock-rules.test.ts` & `css-rules.test.ts` lolos, tangkapan `/hub` (tamu) 390px & 1280px
   tidak rusak; ID-1 — §9.4 integrasi lengkap, `registry.test.ts` lolos, `catalog.json` & `openapi.json` sinkron; B1 —
   tidak ada `backdrop-filter`, `data-glass`, `role-student` tersisa di `src/` (kecuali migrasi kunci di
   `appearance-rules.ts`); C5 — `e2e/pwa.spec.ts` tidak berubah, HTML `/hub` masih memuat `rel="manifest"` &
   `href="/pasang"`; D1–D4 — berkas legacy miliknya kosong; penutup fase 4 — `src/styles/legacy/` tidak ada.

### 10.2 Format laporan agen (wajib, persis urutan ini)
```
PAKET: <ID> — <judul singkat>
CABANG: <nama cabang/worktree> (basis <sha pendek>)
STATUS: SELESAI | SEBAGIAN | GAGAL
BERKAS (git diff --stat <basis>..HEAD):
<tempel keluaran>
CEK:
- typecheck: <2 baris terakhir keluaran>
- lint: <2 baris terakhir keluaran>
- test:unit: <baris ringkasan tests/pass/fail>
- test:int: <ringkasan | "tidak berlaku">
- browser: <spec yang dijalankan + ringkasan | alasan tidak dijalankan>
COMMIT: <sha pendek> <judul>   (satu baris per commit)
SERAH-TERIMA: <perubahan yang dibutuhkan di berkas paket lain | "tidak ada">
MASALAH TERBUKA: <… | "tidak ada">
PENYIMPANGAN DARI SPESIFIKASI: <apa, kenapa | "tidak ada">
```

### 10.3 Aturan git
- Bekerja di cabang/worktree paket yang disiapkan orkestrator (mis. `ui/ds-1a`) dari ujung `feat/rombak-ui-ux`.
- Identitas commit: `sedotanbekas <rafifn.a18@gmail.com>` (cek `git config user.name` & `git config user.email`
  sebelum commit; bila beda, pakai `git -c user.name="sedotanbekas" -c user.email="rafifn.a18@gmail.com" commit …`).
- Pesan Conventional Commits berbahasa Indonesia: `feat|fix|refactor|test|docs|chore|perf|ci: <deskripsi>`, tubuh
  opsional. DILARANG trailer `Co-Authored-By:`, `Claude-Session:`, tautan sesi, atau tanda asisten apa pun.
- `git add <path…>` eksplisit untuk berkas milik paket saja; dilarang `git add -A` / `git add .`.
- DILARANG: push/merge ke `master`, `--no-verify`, `push --force`, `prisma migrate reset`, mengubah `.env*`. Push
  cabang paket hanya bila orkestrator meminta.
- Setelah commit: `git log -1 --format='%an <%ae>%n%b'` → nama/email benar dan tubuh tanpa trailer.

---

## 11. Checklist gerbang review (Opus)

### 11.1 Review #1 — fondasi (akhir fase 1)
- [ ] Token: nilai §2.2 persis; `tokens/school.css` = `themeVariables(DEFAULT_THEME)` (incl. `--primary-press`); test
  properti 2.000 warna lolos; kontras status sesuai §2.2.
- [ ] CSS: semua `src/styles/*.css` lama ada di `legacy/` dibungkus `@layer base` + baris urutan; `globals.css` &
  `student-rounded.css` hilang; urutan impor `layout.tsx` §3.4; `css-rules.test.ts` benar-benar gagal bila disisipi hex /
  `font-size: 14px` / `border-radius: 6px` / var tak terdefinisi (reviewer uji sementara, lalu kembalikan).
- [ ] Font: hanya Jakarta `preload: true`; `<html>` memuat 6 class variabel.
- [ ] Primitif: props & markup §4 persis; `Dialog` (Esc milik sendiri, busy, tutup native), `Tabs` keyboard, `Field`
  `aria-describedby/invalid`, `IconButton` label wajib, `Icon` 60 nama & path Lucide benar.
- [ ] Keamanan endpoint publik & unggah: POLICY benar (`primarySchoolAdminOnly`, SA wajib `?schoolId`, mutasi ditolak
  saat "Masuk sebagai"); 404 seragam (badan & kode identik untuk format salah/tak ada/nonaktif/reservasi); DTO publik
  tanpa alamat/telepon/rekening/geofence/id selain di `logoUrl`; `PUBLIC_SCHOOL` terpasang di JSON publik; `UPLOAD` di
  unggah; batas 2 MB sebelum decode, sniff magic bytes, `processLogo` tanpa EXIF; header gambar (`nosniff`, CSP
  sandbox, CORP same-origin); `immutable` hanya bila `v` cocok; cache publik terbatas ukuran & dibersihkan saat tulis;
  audit tanpa byte; urutan kunci; migrasi aditif.
- [ ] `/auth/me` aditif; `types.ts` opsional; `catalog.json`/`openapi.json` sinkron.
- [ ] Aturan IA: invarian `nav-rules` (tak ada modul hilang), istilah §6.1 di `modules.ts`, test aturan beranda/login.

### 11.2 Review #2 — kerangka, tanpa kedip, jalur PageSpeed (akhir fase 2)
- [ ] Route group `(shell)`: `/hub/*` sama; HTML tamu `/hub` = halaman masuk server, tanpa splash, tanpa `/auth/me`;
  `rel="manifest"` & `href="/pasang"` ada.
- [ ] `appearanceBoot`: mandiri (`toString`), validasi = `parseAppearance`, injeksi var/URL ditolak, tamu tanpa warna
  sekolah, migrasi `studenthub_glass` sekali; `useLayoutEffect` menerapkan & menulis cache; keluar menghapus.
- [ ] Sidebar per peran persis §6.3; grup ▸ & auto-buka; `aria-current`, `aria-expanded`; pengalih sekolah dialog
  tunggal; Cari menu chunk terpisah (tidak ada di bundel awal); Ctrl/⌘K.
- [ ] Glass hilang total; mode kontras (atribut, `prefers-contrast`, `forced-colors`) bekerja.
- [ ] Editor identitas: pratinjau terbatas panel, simpan dua langkah, hak admin utama, unggah/hapus logo, peringatan
  bentrok warna, teks §5.9.
- [ ] `nav.spec.ts`, `identity.spec.ts`, subset `frontend.spec.ts` lolos.

### 11.3 Review #3 — layar & alur (akhir fase 3) + tes browser penuh
- [ ] Beranda §7: setiap kartu digerbangi hak, skeleton & galat sendiri, endpoint/param persis, kosong sesuai teks.
- [ ] Siswa: 6 tile, satu CTA `homeCta`, progres Masuk→Pulang, layar sukses (jam + langkah berikutnya), "Absen masuk".
- [ ] Pola §8: pembungkus Dialog/Tabs, `record-dialog` sheet di HP, aksi langsung + toast, konfirmasi bahaya bernama
  aksi, "Buang perubahan?", chip filter & filter aktif, tabel→kartu ≤760px, muat ulang meredup.
- [ ] `/s/[npsn]`: validasi 8 digit, alih ke `/hub` bila bersesi, noindex, not-found ramah, h1 = LCP, tanpa demo
  picker, keluar kembali ke `/s`, prapilih sekolah SA/Pemda.
- [ ] Lighthouse lokal tamu `/hub` & `/s/00000000` (huruf non-bawaan + logo): LCP, CLS < 0,1, CSS pemblokir sesuai
  anggaran.
- [ ] `pnpm test:frontend` PENUH (satu runner, port 3030) termasuk WebKit — 5 test lama kini lolos.

### 11.4 F1 — review akhir terhadap spesifikasi (fase 5)
- [ ] Tabel Laws of UX §1.2 dicek per layar utama (beranda 4 peran, daftar, detail, wizard, login, `/s`).
- [ ] Izin: setiap item menu & kartu beranda digerbangi; skenario peran akses kustom (RBAC) tanpa `billing.read`.
- [ ] Anggaran CSS aktif & lolos; berkas < 800 baris & fungsi < 50 baris (cek berkas yang berubah).
- [ ] `grep` istilah pensiun di `src/components` & `src/lib/frontend` (teks UI, bukan komentar/kunci): "Data siswa",
  "Rapor saya", "Tagihan saya", "Tagihan & pembayaran", "Kalender sekolah", "Kalender belajar", "Tema sekolah",
  "Moderasi iklan", "Verifikasi top-up", "Kampanye saya", "Saldo & top-up", "Profil saya", "Absen sekarang",
  "Sekolah yang dikelola", "Sekolah yang dipantau" → 0.
- [ ] `grep` sisa lama → 0: `backdrop-filter`, `data-glass`, `studenthub_glass` (selain migrasi), `role-student`,
  `Plus_Jakarta_Sans` di luar `fonts.ts`, hex di luar `tokens/`/`print.css`.
- [ ] `adblock-rules.test.ts` lolos tanpa diubah; `e2e/pwa.spec.ts` tidak berubah & lolos.
- [ ] Tangkapan layar (`scripts/frontend-screenshots.mjs`) ditambah: `/s/00000000`, editor identitas, kombinasi
  `tegas+ringkas`, `bulat+ramah`, mode kontras; `docs/FRONTEND.md` diperbarui (F3).

---

## Lampiran A — Keputusan yang diambil dokumen ini (bawaan bila tidak ada arahan lain)
1. Berkas legacy dibungkus `@layer base` (lapisan terendah setelah tokens) agar CSS baru selalu menang; tidak ada
   layer tambahan di luar daftar rencana.
2. Folder route publik memakai segmen `[ref]` (NPSN untuk data sekolah, schoolId untuk logo) karena Next.js tidak
   mengizinkan dua nama dinamis berbeda pada tingkat yang sama.
3. Logo publik: `immutable` 1 tahun hanya bila `v` = versi saat ini; versi lain `max-age=300`; tanpa rate limit
   (render varian sekali per versi, cache memori dibatasi).
4. `schools.theme.update` tidak diubah (admin tambahan masih boleh lewat API); editor menuntut kedua hak sehingga
   hanya admin utama yang bisa mengubah dari UI.
5. Pratinjau editor dibatasi panel (`data-identity-scope`), tidak mengubah seluruh aplikasi sebelum disimpan.
6. Admin Pemda provinsi melihat "Kabupaten/kota dengan tunggakan terbesar" (endpoint yang ada hanya memecah satu
   tingkat); admin kota melihat sekolah.
7. Tidak ada persona demo Pemda; beranda Pemda tanpa data demo.
8. "Daftarkan sekolah" di beranda SA menautkan `/hub/schools` (intent `?baru=1` boleh ditambah D3).
9. `ProviderCredit` selalu bertuliskan "didukung studenthub.id" (domain), tidak mengikuti nama aplikasi kustom.
10. Masker reveal splash memakai lingkaran saat logo sekolah dipakai; geometri siluet (`logoGeometry`) tetap
    disimpan untuk pemakaian berikut.
11. Manifest PWA per sekolah opsional (C5, paling akhir).

