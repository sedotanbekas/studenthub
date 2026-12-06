# Frontend studenthub.id

Frontend web responsif untuk admin sekolah, super admin, sponsor, dan siswa. Dibangun dengan Next.js App Router, React, dan CSS, menggunakan API serta aturan bisnis yang sudah ada.

## Menjalankan dan menjelajahi

```bash
pnpm dev
```

Buka `http://localhost:3030`. Masuk menggunakan akun yang tersedia, atau pilih salah satu tombol **Coba tanpa login** di bawah form: Admin sekolah, tiga siswa (Alya belum absen, Bima sudah hadir, Citra terlambat dan belum mengisi alasan), Sponsor, atau Super admin. Mode demo memakai data contoh di browser, tidak menyentuh database, dan tidak menyimpan perubahan; persona dapat diganti dari banner demo. Persona siswa hanya melihat data miliknya sendiri (rapor, tagihan, profil) dengan bentuk data yang sama seperti API siswa; jalur `/student/*` tanpa persona siswa selalu kosong.

## Halaman

Istilah baku (glosarium §6.1 spesifikasi): satu istilah per konsep, tanpa akhiran "saya". Pakai **Kehadiran** (bukan "Absensi" di menu/judul), **Siswa**, **Rapor**, **Tagihan**, **Kalender**, **Identitas sekolah**, **Riwayat aktivitas**, **Tinjauan iklan/top-up**, **Kampanye**, **Saldo**, **Sekolah terpilih**, **Profil**. Susunan menu: `src/lib/frontend/modules.ts` + `nav-rules.ts`; spesifikasi lengkap: [`design/06-ui-ux.md`](design/06-ui-ux.md) (bila bertentangan dengan `PLAN.md`, PLAN berlaku).

| Peran | Tampilan |
|---|---|
| Admin sekolah | Menu per grup (urutan §6.3 spesifikasi): Beranda · **Harian** (Kehadiran, Pengumuman) · **Data sekolah** (Siswa, Rapor, Kalender, Akademik) · **Keuangan** (Tagihan, Analitik SPP) · **Pengaturan** (Pengaturan sekolah, **Identitas sekolah**, Admin & guru, Riwayat aktivitas) · **Akun** (Notifikasi, Keamanan akun). Pengingat absen ada di Pengaturan sekolah. |
| Admin Pemda | Beranda · **Wilayah** (Sekolah wilayah, Analitik SPP) · **Sekolah terpilih** dengan lencana "Baca saja" (Kehadiran, Pengumuman, Siswa, Rapor, Kalender, Akademik, Tagihan, Pengaturan sekolah) · Akun. Semua halaman sekolah BACA saja lewat pengalih **Sekolah terpilih** |
| Super admin | Beranda · **Platform** (Sekolah, Pengguna, Sponsor) · **Tinjauan** (Tinjauan iklan, Tinjauan top-up) · **Pemantauan** (Analitik SPP, Riwayat aktivitas platform, Riwayat masuk) · **Sekolah terpilih** (halaman sekolah, terlipat sampai sekolah dipilih) · **Pengaturan** (Pengaturan aplikasi, Kalender nasional, Peran & hak akses) · Akun |
| Sponsor | Beranda · **Iklan** (Kampanye, Analitik, Saldo) · Akun (Profil perusahaan, Notifikasi, Keamanan akun); unggah banner dan target di Kampanye, top-up di Saldo |
| Siswa | Beranda (kartu identitas + jam sekolah + status absen + menu besar + pengumuman) · **Belajar** (Kehadiran dengan peta dan foto wajah, Izin & sakit, Rapor, Tagihan dan bukti transfer, Kalender) · **Akun** (Profil, Notifikasi, Keamanan akun) |
| Semua | Login; notifikasi; notifikasi HP (Web Push, PWA); penggantian kata sandi; sesi perangkat; keluar. Pendaftaran dan konfirmasi TOTP khusus super admin |

Daftar mendukung filter, pencarian dan paginasi sesuai kemampuan endpoint. Klik baris (atau tombol panah) untuk membuka detail beserta tindakan per baris (ubah, nonaktifkan, setujui, dan sebagainya); tindakan per baris tidak lagi muncul di tingkat halaman. Tampilan dalam satu modul dipilih lewat **tab** (mis. Tagihan | Bukti transfer). Tombol biru selalu menyebut objeknya ("Siswa baru", "Tagihan baru"); tindakan tingkat halaman lain tampil sebagai tombol sekunder (maks. 2, mis. "Impor dari Excel"), sisanya di menu **Lainnya** yang menjelaskan tiap tindakan dalam satu kalimat. Teks tombol, nama tab, dan kolom pilihan diatur di `src/lib/frontend/workspace-rules.ts`; label kolom di `src/lib/frontend/field-labels.ts` (dijaga test). Halaman Akademik memakai halaman khusus dengan panduan (wizard). Detail dan hasil tindakan dapat dicetak atau disimpan sebagai PDF melalui dialog cetak browser; saat mencetak, hanya isi dialog yang tercetak. Detail rapor tampil sebagai dokumen rapor A4 (kop sekolah, identitas, nilai akhir + capaian kompetensi, ketidakhadiran, penandatangan). Format ini **asumsi awal** struktur umum Kurikulum Merdeka; kop, penandatangan, dan bagian tambahan per sekolah menunggu contoh rapor dari sekolah klien.

Impor siswa menyediakan pratinjau sebelum penyimpanan. Kata sandi sementara hasil pembuatan/reset ditampilkan pada hasil tindakan dan harus disimpan sebelum dialog ditutup. Kesalahan API ditampilkan sebagai kesalahan; aplikasi tidak menggantinya dengan data demo.

## Panduan (wizard) dan kartu persiapan

Tindakan yang berlangkah dibuka sebagai wizard di dalam dialog, bukan formulir generik (`src/components/hub/wizards/registry.tsx`): **Impor siswa** (templat → unggah & periksa → simpan → kata sandi awal, unduh CSV/cetak), **Tagihan SPP massal** (periode & nominal → penerima → pratinjau dry-run → terbitkan), **Rapor** (semester & kelas → mapel kelas → isi nilai per mapel → terbitkan yang lengkap), dan **Daftarkan sekolah** untuk super admin (identitas & jenjang → wilayah + titik di peta OpenStreetMap yang melompat ke ibu kota provinsi → rekening SPP → admin utama). Setiap langkah memuat satu kalimat sebab-akibat; tautan "formulir lengkap" tetap membuka formulir generik untuk kebutuhan lanjutan. Aturan murninya di `src/lib/frontend/wizard-rules.ts`.

- Langkah yang hasilnya sudah tersimpan terkunci (mis. setelah impor tersimpan, sekolah sudah dibuat) agar tidak tersimpan ganda atau berubah diam-diam.
- Menutup wizard yang akan menghilangkan sesuatu (kata sandi sekali tampil belum diunduh/dicetak, akun admin utama belum dibuat) memunculkan peringatan di dalam dialog lebih dulu (`useCloseGuard`).
- Semua `<dialog>` hanya menutup oleh `cancel` miliknya sendiri (Esc): `cancel` dari pemilih berkas yang dibatalkan ikut menggelembung dan dulu menutup formulir (`src/lib/frontend/dialog-events.ts`).
- Mode demo membaca data contoh dan menolak penyimpanan dengan pesan jelas. Pengecualian yang disimulasikan di memori halaman (hilang saat dimuat ulang): alasan terlambat siswa (A1) dan tinjau anomali admin (B1).

Beranda admin sekolah menampilkan kartu **Siapkan sekolahmu** (akademik, jam absensi, siswa, libur, rekening) selama langkah wajib belum selesai, plus pemberitahuan semester bila siswa belum bisa absen hari ini. Beranda sponsor baru menampilkan langkah persetujuan → saldo → kampanye → tayang. Keduanya hilang sendiri setelah selesai (`src/lib/frontend/onboarding-rules.ts`).

## Sesi web

- Browser berkomunikasi melalui `/api/web/*`. Proxy meneruskan permintaan ke `/api/v1/*` tanpa mengubah service domain.
- Access token dan refresh token disimpan di cookie `HttpOnly`, `SameSite=Lax`, dengan `Secure` di produksi. Token tidak dikembalikan ke JavaScript browser. Login web tersimpan 30 hari (cookie refresh token persisten, bertahan walau browser ditutup); access token 15 menit diperbarui otomatis.
- Mutasi memerlukan origin yang sesuai. `Host` dan `X-Forwarded-Proto` mengikuti konfigurasi nginx.
- Proxy hanya meneruskan path/metode yang ada dalam kontrak, menuju loopback. `PORT` di konfigurasi PM2 membedakan produksi dan staging.
- API tetap menjadi sumber otorisasi, scope sekolah, validasi, dan audit.
- Proxy meneruskan `User-Agent` browser agar server dapat mengenali browser HP (syarat absensi web).
- `POST /auth/logout` selalu menghapus kedua cookie sesi, termasuk bila access token sudah tidak ada atau backend gagal.
- Dua tab yang menyegarkan sesi bersamaan: yang kalah mendapat 409 `REFRESH_RACE`; `apiFetch` menunggu 300 ms lalu mengulang (dan menyegarkan sekali lagi bila masih 401) sebelum menyatakan sesi berakhir. Proxy tidak menghapus penanda sesi pada 409.
- Permintaan latar (poller badge) tidak pernah memunculkan "Sesi berakhir": sesi yang dicabut ditangani pada aksi pengguna berikutnya, jadi formulir yang sedang diisi tidak hilang.
- Kerangka (`src/app/(shell)/layout.tsx` → `HubShell`, route group `(shell)`; URL `/hub/*` dan `/s/*` tidak berubah) bertahan antarhalaman; isi per bagian ada di `src/app/(shell)/hub/[[...section]]/page.tsx`. Setiap pergantian identitas (masuk, keluar, masuk demo, ganti persona) mereset state dan tema, lalu membawa pengguna ke beranda bila halaman saat itu bukan milik perannya (`src/components/hub/use-session.ts`, `sectionAllowed`).

## Siswa: keluarga & kontak

Permintaan klien 2026-09-29. Data seorang siswa memuat **alamat, nomor HP siswa, data ayah & ibu (nama, pekerjaan, nomor HP), dan wali** (kontak utama sekolah: nama, pekerjaan, nomor HP).

- Formulir tambah/edit siswa, detail siswa (admin), dan **Profil saya** (siswa, baca-saja) menampilkan semuanya; pekerjaan diisi bebas dengan saran pilihan (datalist dari `x-suggestions` OpenAPI, `OCCUPATION_SUGGESTIONS` di `src/lib/students/family.ts`).
- Semua data keluarga **opsional** — syarat aktivasi tetap nama & HP wali (kontak utama). Nomor HP diterima berawalan 08/62/+62 dan disimpan `+628…`.
- Impor Excel: templat punya kolom No HP Siswa, Nama/Pekerjaan/No HP Ayah, Nama/Pekerjaan/No HP Ibu, dan Pekerjaan Wali; templat lama tanpa kolom ini tetap diterima.

## Peran & hak akses (RBAC)

Permintaan pemilik 2026-10-07. Menu **Peran & hak akses** (super admin) mengatur peran dinamis berisi centang hak per aksi POLICY.

- **Hak efektif** akun = aksi yang diizinkan POLICY untuk jenis akunnya (Super admin / Admin sekolah / Sponsor / Siswa) **dan** dicentang di peran aksesnya. RBAC hanya mempersempit; jenis akun tetap menentukan cakupan data. Dihitung ulang di setiap request (`getAuth`), jadi perubahan berlaku seketika tanpa login ulang.
- **Empat peran bawaan** (migrasi `20261007130000_access_roles`) tercentang persis sesuai hak sebelum RBAC; akun tanpa peran (`User.accessRoleId` NULL) memakai peran bawaan jenis akunnya. Aksi POLICY baru otomatis tercentang di peran bawaan, tidak di peran buatan (`knownActions`).
- **Hak terkunci** (masuk, keamanan akun, notifikasi; peran bawaan super admin juga kelola peran & pengguna) tidak bisa dicabut. Mencabut hak kelola peran dari peran sendiri ditolak `ROLE_SELF_LOCKOUT`.
- **Peran baru**: nama, jenis akun, salin centang dari peran lain. **Pasang ke akun**: kartu akun di Pengguna (tombol *Ubah peran*), formulir buat akun (pilihan *Peran akses*), atau Admin & guru oleh admin utama (peran berbasis admin sekolah). Peran buatan dihapus = akunnya kembali ke peran bawaan.
- Menu sidebar, tab bar HP, dan kartu beranda tersaring `Identity.permissions` (`MODULE_ACTIONS` di `src/lib/frontend/modules.ts`). Katalog nama hak: `src/lib/roles/catalog.ts`; aturan murni: `src/lib/roles/rules.ts`.
- Sudut UI mengikuti **bentuk** identitas sekolah (`tegas`/`seimbang`/`bulat`, lihat bagian Identitas sekolah); tidak ditulis sebagai angka px di CSS halaman.

## Admin Pemda (REGION_ADMIN)

Permintaan pemilik 2026-10-07: akun pemerintah daerah yang MEMANTAU sekolah di wilayahnya — admin provinsi (mis. Jawa Barat, kode 32) atau admin kabupaten/kota (mis. Kota Depok, 32.76).

- Dibuat super admin di **Pengguna → Akun baru** (jenis akun Admin Pemda + provinsi, kota opsional; email wajib). Kolom `User.regionProvinceCode/regionCityCode`, CHECK `chk_user_scope` dilonggarkan (migrasi `20261007160000_region_admin`), peran sistem `pemda`.
- Hak = aksi BACA saja (`MONITORS` di `src/lib/auth/policy/types.ts`): profil sekolah, siswa, kehadiran, akademik, rapor, tagihan, pengumuman, kalender, beranda; plus `region.monitor` (`GET /region/schools`). Selfie, bukti bayar, dan lampiran izin TIDAK bisa dibuka (`storage/access.ts`).
- Cakupan: `getAuth` memverifikasi `?schoolId=` berada di provinsi/kota akun (`principal.regionSchoolId`); `resolveSchoolScope` menolak sekolah lain dengan 404 `SCHOOL_NOT_FOUND` (tidak bisa dienumerasi).
- Frontend: menu **Sekolah wilayah** (klik sekolah = jadi **Sekolah terpilih** lalu buka Siswa), pemilih sekolah memakai `/region/schools` (`picksSchool` di modules.ts), kotak sidebar = nama wilayah.

## Analitik SPP

Permintaan pemilik 2026-10-07: grafik SPP telat / belum terbayar dan siswanya, lingkup bisa diatur. Menu **Analitik SPP** (hak `billing.read`) untuk super admin, Admin Pemda, dan admin sekolah; `GET /analytics/spp`.

- Lingkup: **keseluruhan / provinsi / kabupaten-kota / sekolah** — super admin bebas; Admin Pemda di dalam wilayahnya ("Wilayah" = provinsi/kotanya; di luar -> 404); admin sekolah selalu sekolahnya (tanpa pemilih). Rentang 3/6/12 bulan tagihan berakhir bulan berjalan.
- Kategori tagihan (VOID diabaikan): **lunas tepat waktu** (tanggal lunas lokal sekolah <= jatuh tempo), **lunas telat**, **menunggak** (belum lunas & lewat jatuh tempo; nominal = sisa), **belum jatuh tempo**. "Hari ini" per zona sekolah dikirim sebagai parameter SQL.
- Tampilan: 4 KPI (total, terbayar + tingkat penagihan, menunggak, lunas telat), tren bertumpuk per bulan, donat status, rincian satu tingkat di bawah lingkup (provinsi -> kota -> sekolah -> kelas; klik = turun tingkat), dan daftar maks. 50 siswa menunggak/telat (grafik 10 tunggakan terbesar + tabel). Aturan: `src/lib/spp-analytics/rules.ts`, `src/lib/frontend/spp-analytics-rules.ts`; demo: `demo-spp.ts`.

## Pengaturan aplikasi (App Setting)

Permintaan pemilik 2026-10-07: semua pengaturan platform dalam satu menu **Pengaturan aplikasi** (dulu "Pengaturan platform", kunci modul tetap `platform-settings`).

- **Identitas aplikasi** (hak `app.settings`, super admin): nama aplikasi (2–40 karakter, kata terakhir berwarna aksen; "Student Hub" = logo kata StudentHub seperti semula) dan logo (JPEG/PNG/WebP ≥ 64 px, ≤ 2 MB → WebP ≤ 256 px, transparansi tetap). Berlaku di sidebar, kotak di atas menu (akun tanpa sekolah/sponsor, dulu "studenthub.id"), topbar HP, halaman masuk, judul tab, dan SEMUA ikon: favicon, ikon layar utama iOS, ikon PWA biasa & maskable (manifest), ikon & badge notifikasi push, serta splash — logo menggantikan tanda "S + toga" dan rumbainya, dan lubang masker animasi berbentuk siluet logo (pusat zoom = titik terdalam siluet, `logoGeometry` dihitung saat unggah; `src/lib/app-settings/icon-rules.ts`). Varian ikon dibuat dari logo (≤ 512 px) lewat `GET /app/icon/{variant}` (cache memori per versi logo); tanpa logo = aset bawaan `public/brand` (favicon kini lewat metadata, bukan `app/icon.png`).
- Data: tabel singleton `AppBranding` (migrasi `20261007140000_app_branding`, logo MEDIUMBLOB). Dibaca server di `src/app/(shell)/layout.tsx` (cache 30 detik dalam proses, dikosongkan saat disimpan) → `BrandingProvider` (`src/components/hub/branding.tsx`); halaman pengaturan memperbarui konteks langsung. API: `GET /app/branding` & `GET /app/logo` (publik), `GET|PATCH /platform/app-settings`, `POST|DELETE /platform/app-settings/logo` (diaudit). Aturan murni: `src/lib/app-settings/rules.ts`.
- **Iklan, sponsor & absensi**: Workspace yang sama seperti sebelumnya (pengaturan iklan, tutup ulang hari absensi, mode uji absensi non-produksi). Menu tampil bila akun memegang `app.settings` ATAU salah satu hak bagian ini (`MODULE_ALT_ACTIONS`).
- Demo: perubahan nama/logo hanya untuk sesi itu.

## Splash screen & sesi kerja

Permintaan klien 2026-09-28. Login web tersimpan **30 hari** (sesi & refresh token WEB 30 hari, cookie ikut kedaluwarsa refresh token).

- **Kapan tampil.** Hanya untuk yang **sudah masuk** (akun atau demo): saat situs dibuka lagi setelah terakhir dipakai **lebih dari 5 menit** lalu (walau hanya lebih 1 detik), dan saat kembali ke tab/aplikasi setelah pergi lebih dari 5 menit (juga bila perangkat tidur dengan tab terbuka). Kembali ≤ 5 menit: tanpa splash. **Tamu tidak pernah melihat splash saat membuka situs** (keputusan pemilik 2026-09-29, demi PageSpeed 100): halaman masuk langsung ada di HTML server. "Terakhir terlihat" (`studenthub_presence`) dicatat di `localStorage` setiap 15 detik selama tab terlihat, saat tab disembunyikan, dan saat halaman ditutup — bersama semua tab.
- **Animasi (≤ 1 detik).** Intro 540 ms: logo StudentHub (S + toga, bergaya stiker berbingkai putih) mekar dengan pegas, rumbai toga berayun seperti bandul, cincin & kilau tiga warna, tulisan "StudentHub" naik huruf demi huruf. Reveal 460 ms: logo **menjadi masker** — lubang berbentuk siluet logo menyusut sedikit lalu membesar dari titik terdalamnya sampai menutup layar ("masuk ke dalam logo") dan menyingkap halaman. Warna mengikuti identitas sekolah terakhir (cache `studenthub_identity`) (dibekukan saat splash mulai). Bila data belum siap setelah intro, logo menunggu (bernapas pelan), paling lama 8 detik.
- **Yang disingkap = halaman terakhir.** Halaman & posisi gulir terakhir akun (`studenthub_resume`: id user, path `/hub/...`, posisi, waktu) disimpan saat pindah halaman, tiap detak, dan saat tab disembunyikan/ditutup. Saat identitas akun diketahui (situs dibuka lagi / login ulang setelah sesi habis) dan pintu masuknya `/hub`, halaman itu dilanjutkan sebelum masker dibuka; tautan langsung ke halaman lain dihormati. Hanya akun yang sama, bagian yang boleh untuk perannya, maksimal 30 hari; bukan untuk mode demo dan akun wajib ganti sandi/TOTP. **Keluar** menghapus catatan ini.
- **Setelah login.** Tirai warna sekolah melingkar dari tombol yang ditekan (Masuk atau tombol demo) 420 ms sambil logo mekar, identitas baru dipasang setelah tirai menutup layar, lalu masker yang sama menyingkap beranda (total ≤ 1 detik). Login gagal setelah tirai mulai → splash memudar.
- **Keluar = masuk dibalik (3-2-1).** Permintaan pemilik 2026-09-29. Close 460 ms: lubang berbentuk logo menyempit dari layar penuh sampai seukuran logo lalu logo terisi (cermin reveal) → hold 120 ms: logo utuh, rumbai berayun, kilau muncul → unwipe 420 ms: tirai menyusut kembali ke **tombol Masuk** sambil logo mengecil, menyingkap halaman masuk. Keluar berlaku seketika (penyimpanan demo & halaman terakhir dihapus, sesi dicabut); hanya pergantian tampilan yang menunggu layar tertutup, dan tirai baru menyusut setelah alamat kembali ke `/hub`.
- **Tanpa kedip.** Keputusan saat halaman dimuat dijalankan skrip boot sebaris di `src/app/(shell)/layout.tsx` (digabung dengan `appearanceBoot`) sebelum isi hub dilukis (`splashBoot` di `src/lib/frontend/splash-rules.ts`, diserialisasi `toString()` sehingga wajib mandiri). Splash kembali-ke-tab dan login dipasang di top layer (Popover API) agar menutupi dialog modal yang sedang terbuka. Pengaman: splash tersembunyi sendiri setelah 10 detik bila skrip aplikasi gagal. `prefers-reduced-motion`: logo statis tanpa zoom; splash kembali-ke-tab dan tirai login dilewati.
- **Kinerja halaman masuk (PageSpeed).** Server merender halaman masuk untuk tamu berdasarkan cookie **penanda** tanpa rahasia (`studenthub_session` dipasang/dihapus proxy `/api/web` bersama token; `studenthub_demo` untuk mode demo — `src/lib/frontend/session-hint.ts`); ada penanda → "Memuat…" lalu `GET /auth/me`. Tamu tidak memanggil `/auth/me`/`/auth/refresh` (tanpa galat 401/400 di konsol); sesi lama tanpa penanda dideteksi lewat `GET /api/web/session` (selalu 200). Isi bagian hub dimuat terpisah (`src/components/hub/sections.ts`, ±100 KB gzip) saat sesi diketahui / mulai mengetik / mengarah ke tombol demo. Tombol Masuk baru bertipe submit setelah hidrasi (kredensial tak pernah terkirim sebagai form biasa); ketukan tombol demo sebelum JS aktif dicatat lalu dijalankan (`src/lib/frontend/early-demo.ts`). Gambar splash di-preload hanya untuk yang punya penanda sesi; tamu memanaskannya setelah halaman dimuat.
- **Animasi halaman masuk.** Ilustrasi sekolah (`src/components/hub/school-art.tsx`): awan melayang dan bendera berkibar hanya murni `transform`, dan baru dinyalakan (kelas `is-live`) setelah event `load` + saat senggang. Alasannya LCP: animasi tidak boleh bersaing dengan cat pertama. `prefers-reduced-motion` mematikannya (aturan global di `base/reset.css`).
- **Berkas.** Aset logo splash: `public/brand/splash-{body,tassel,shape}.webp` (dari `scripts/brand-assets.mjs`); aturan murni + test: `src/lib/frontend/splash-rules.ts`; pelaksana DOM: `src/components/hub/splash.ts`; markup: `splash-screen.tsx`; sambungan kerangka hub: `use-splash.ts`; gaya: `src/styles/splash.css`; uji browser: `tests/browser/splash.spec.ts`.

## Absensi dari browser HP

Keputusan klien 2026-09-25: siswa boleh absen dari **browser HP** (bukan desktop), selain aplikasi Expo.

- **Perangkat absen.** Saat siswa masuk dengan NISN dari browser HP, frontend mengirim `deviceId` browser (`web-<uuid>` di localStorage). Server mengikat perangkat itu (`Student.boundDeviceId`) dan mencabut sesi perangkat absen lain milik siswa (app atau browser HP lain): satu perangkat absen aktif per siswa. Browser desktop dan sesi tanpa `deviceId` ditolak `403 CHECKIN_MOBILE_ONLY`; sesi lama cukup keluar lalu masuk ulang dari HP.
- **Konfirmasi akun (A2).** Alur absen diawali kartu "Absen sebagai <nama>" dengan kelas & NISN tersamar 4 digit terakhir (dari `GET /student/profile`, batas tunggu 5 detik; gagal = nama saja). "Ya, ini saya" langsung meminta izin lokasi & kamera; "Bukan saya" menutup alur lalu keluar, dan halaman masuk menampilkan penjelasan (bila server tidak terjangkau: "Akun belum keluar sepenuhnya… sambungkan internet lalu muat ulang"). Konfirmasi diingat selama kunjungan halaman per akun (muat ulang/ganti persona = tanya lagi). Pintasan `?absen=1` ikut terjaga karena gerbang ada di dalam alur. Aturan murni: `src/lib/frontend/identity-confirm-rules.ts`.
- **Lokasi & kamera wajib.** Setelah konfirmasi akun, alur absen (layar penuh) menampilkan layar izin; tidak bisa lanjut sebelum GPS dan kamera depan aktif. Bila izin dicabut, GPS dimatikan, atau kamera terputus di tengah alur, layar izin muncul lagi beserta langkah membuka izin di Chrome Android/Safari iPhone. Absensi butuh HTTPS.
- **Peta.** Leaflet + OpenStreetMap (tanpa API key) menampilkan area sekolah (titik + radius dari `GET /student/attendance/today`), posisi siswa, dan akurasi GPS. Pemeriksaan lokasi ke server (`precheck`) berjalan otomatis sekali setelah akurasi cukup, lalu manual (berbagi rate limit dengan check-in).
- **Foto wajah.** Hanya kamera depan langsung (tanpa unggah galeri). Deteksi wajah MediaPipe BlazeFace berjalan di perangkat; tombol foto aktif bila tepat satu wajah jelas, cukup dekat, dan di tengah bingkai. Pencocokan wajah dengan foto terdaftar belum termasuk (fase terpisah).
- **Batasan jujur.** Browser tidak melaporkan lokasi palsu seperti aplikasi, dan User-Agent dapat dipalsukan. Karena itu setiap absen web diberi flag anomali `WEB_CHECKIN` (LOW) agar admin tahu sumbernya; flag perangkat (`DEVICE_SESSION_MISMATCH`, `NEW_DEVICE`, `SHARED_DEVICE`), selfie duplikat, dan geofence server tetap berlaku.
- **Aset.** Runtime WASM MediaPipe (~12 MB/varian) disalin ke `public/vendor/mediapipe` oleh `scripts/vendor-mediapipe.mjs` saat `postinstall` dan `build` (tidak di-commit). Model `public/models/blaze_face_short_range.tflite` di-commit.
- **Akurasi GPS.** Browser tidak bisa memaksa GPS menjadi akurat; akurasi ditentukan perangkat. Alur absen meminta akurasi tinggi, memantau terus dan memakai fix terbaik (`preferFix`), menunggu hingga 15 detik untuk fix yang memenuhi batas sebelum mengirim (`bestPosition`), dan menampilkan langkah sesuai perangkat bila lokasi masih perkiraan jaringan (Android: Akurasi Lokasi Google; iPhone: Lokasi Akurat; laptop: tidak ada GPS). Server tetap menolak fix yang kurang akurat.
- **Alasan terlambat (A1).** Bila precheck memprediksi terlambat, langkah "Periksa & kirim" menampilkan "Kenapa terlambat?" (6 pilihan + keterangan; "Lainnya" wajib ≥ 5 karakter) yang **tidak pernah** menahan tombol kirim. Draf disimpan di atas langkah-langkah (bertahan saat foto/lokasi diulang) dan dikirim **setelah** absen tercatat dari layar "Absensi tercatat" ("Menyimpan alasan…", gagal → "Coba lagi"); bila belum diisi, layar itu menawarkan formulir singkat. Kartu "Hari ini" menampilkan "Alasan terlambat belum diisi." + **Isi alasan** atau "Alasan: …" + **Ubah** sampai jam akhir hari sekolah. Tidak pernah modal. Admin melihat alasan di detail catatan, tag "Alasan: …" di daftar peta, kolom Kehadiran "07:31 · Hujan / cuaca", dan tab "Alasan terlambat" (hitungan per kategori). Aturan murni: `src/lib/attendance/late-reason-rules.ts`; komponen: `src/components/hub/attendance/late-reason-form.tsx`.
- **Absen pulang (permintaan pemilik 2026-10-07).** Setelah absen masuk (Hadir/Terlambat), kartu "Hari ini" menyebut "Absen pulang dibuka pukul 14:00." lalu, mulai jam itu, menjadi "Saatnya absen pulang" dengan tombol **Absen pulang**; sesudahnya "Sudah pulang pukul HH:MM". Alurnya SAMA dengan absen masuk (`CheckInFlow mode="out"`: konfirmasi akun → izin → lokasi → foto wajah → kirim) tetapi precheck mengirim `purpose: "CHECK_OUT"`, kiriman ke `POST /student/attendance/check-out`, dan tanpa alasan terlambat. Beranda siswa punya pintasan **Absen pulang** (`/hub/my-attendance?pulang=1`; dibuka otomatis hanya bila `canCheckOut`, selain itu kartu menjelaskan alasannya). Riwayat menampilkan "Masuk 06:42 · Pulang 14:05"; admin melihat "Jam pulang" di detail catatan, "06:42–14:05" di daftar peta dan kolom Kehadiran. Jam buka diatur admin sekolah lewat `checkOutOpenMinute` (Pengaturan sekolah; wajib setelah jam masuk). Aturan murni: `src/lib/attendance/check-out-rules.ts` (server, precheck, layar hari ini, dan demo).
- **Demo.** Di mode demo, area sekolah **dan akurasi GPS** disimulasikan di sekitar posisi pengguna dan pengiriman absen ditolak, sehingga seluruh alur bisa didemokan dari HP maupun laptop. Absen pulang demo (Bima/Citra setelah 14:00 WIB) disimulasikan di memori halaman tanpa jaringan. "Bukan saya" di demo keluar ke halaman masuk dengan penjelasan (tanpa panggilan server). "Akan terlambat" demo dihitung dari jam lokal terhadap batas tepat waktu, jadi pemilih alasan terlambat muncul bila dicoba setelah 07:15 WIB; Citra bisa mengisi alasan dari kartu "Hari ini" (simulasi, hilang saat dimuat ulang).

## Kehadiran admin: tinjau anomali (B1)

- **Antrean.** Catatan beranomali (flag MEDIUM/HIGH) yang belum ditinjau ditandai "Perlu ditinjau": tanda "!" pada pin, tag merah di daftar peta, legenda "N perlu ditinjau", filter Data Absensi "Anomali: Belum ditinjau", dan tab "Anomali" (default belum ditinjau, hari ini s.d. 45 hari ke belakang; filter Valid / Tidak valid / Semua anomali, default 7 hari).
- **Keputusan di detail catatan** (`anomaly-review-panel.tsx`, dibuka dari pin, daftar, Data lengkap, atau Anomali). **Valid** = absensi tetap (catatan opsional). **Tidak valid** = status menjadi Alpa lewat jalur Koreksi absensi; alasan wajib ≥ 5 karakter karena dikirim ke siswa (chip cepat: "Foto bukan wajah siswa", "Wajah tidak terlihat jelas", "HP dipakai siswa lain", "Tidak berada di sekolah"). Untuk catatan > 45 hari, admin sekolah melihat penjelasan di tempat tombol Tidak valid (hanya super admin). Flag yang tampil ikut dikirim; bila flag berubah sejak dialog dibuka, panel memuat ulang dengan pesan "Catatan pemeriksaan berubah sejak dibuka…".
- **Setelah ditinjau.** Ringkasan "Valid · <peninjau> · <waktu sekolah>" (+ "Ubah jadi tidak valid") atau "Tidak valid …" dengan tombol **Koreksi absensi** bila status masih Alpa; Koreksi diisi dari catatan yang sedang dilihat (siswa & tanggal detail, bukan filter halaman). Tidak valid tidak bisa kembali ke Valid; setelah dipulihkan lewat Koreksi tag menjadi "Tidak valid · dipulihkan".
- **Demo.** Satu tinjauan contoh (Teguh Santoso, Valid oleh "Pak Dodi (Guru BK)") dan Yoga Pratama (`FACE_NOT_DETECTED`) di antrean. Keputusan di demo **disimpan di memori halaman** (pengecualian dari aturan demo yang menolak simpan) supaya alurnya bisa dicoba; hilang saat halaman dimuat ulang dan tidak pernah ke server. Filter tinjauan berlaku juga di demo (`demoRows` menerima parameter tampilan).
- Aturan murni: `src/lib/attendance/anomaly-review-rules.ts` (server & klien) dan `src/components/hub/attendance-admin/monitor-rules.ts` (`reviewTag`, teks hasil/galat).

## Kabar sekolah per akun admin (N2)

- **Kartu "Kabar sekolah untuk akun ini"** di halaman Notifikasi (admin sekolah): ringkasan ("Semua kabar sekolah dikirim ke akun ini." / "Kabar Keuangan tidak dikirim ke akun ini.") + **Atur** → kotak centang per kategori (**dicentang = diterima**: Keuangan — bukti transfer SPP baru; Kesiswaan — pengajuan izin/sakit; Kehadiran — rekap kehadiran harian, N4) → **Simpan pilihan** (aktif hanya bila ada perubahan). Gagal memuat ditampilkan sebagai galat + Coba lagi, tidak pernah sebagai "semua dikirim". Bila diatur admin utama, kartu menyebut "Diatur oleh … pada …".
- **Admin & guru → detail akun → Atur notifikasi** (admin utama, untuk admin tambahan): field yang sama; toast memakai kalimat sebab-akibat yang sama. Detail akun menampilkan "Kabar yang dimatikan" (kosong = "Tidak ada — semua kabar sekolah dikirim.").
- Catatan di bawah centang: berlaku untuk notifikasi baru; notifikasi pribadi & kabar Sistem selalu dikirim; bila semua admin mematikan satu kategori, admin utama tetap menerimanya.
- Demo: tiga akun admin contoh (Bu Rina mematikan Keuangan); simpan ditolak dengan pesan demo.
- Kode: `src/components/hub/{notification-prefs,notification-categories-field,security-card}.tsx`, aturan `src/lib/frontend/notification-prefs-rules.ts` & `src/lib/notifications/rules.ts`.

## Notifikasi absensi bertindakan (N4)

- **Kartu notifikasi bisa membawa tombol** tepat di bawah pesannya (`notificationCta`, `src/lib/frontend/notification-cta.ts`; kartu tanpa tindakan tidak berubah). Kartu bertindakan bukan tombol; "Baca selengkapnya" membuka detail. Menekan tombol menandai notifikasi dibaca (best-effort) lalu menyegarkan badge (N1).
  - Siswa, **"Alpa pada Selasa, 18 Maret"** → **Ajukan izin/sakit** (`/hub/my-leave?ajukan=<tanggal>`) selama tanggal ≥ hari ini − 7 (`earliestLeaveStart`), dengan petunjuk "Sudah mengajukan? Lihat di menu Izin & sakit."; lewat batas → catatan "Batas pengajuan izin sudah lewat (maks. 7 hari ke belakang)." Varian "pengajuan … belum disetujui" → **Lihat pengajuan**.
  - Admin, **"Rekap kehadiran <tanggal>"** → **Buka kehadiran** (`/hub/attendance?tanggal=<tanggal>`).
- **Intent URL** (`useUrlDateIntent`, `src/components/hub/use-url-intent.ts`): `?ajukan=YYYY-MM-DD` di Izin & sakit membuka formulir pengajuan dengan tanggal mulai & selesai terisi; `?tanggal=YYYY-MM-DD` di Kehadiran membuka tab Peta pada tanggal itu (tanggal depan diabaikan). Dijalankan setelah transisi halaman; parameter dibuang saat dijalankan; nilai tidak sah dibuang tanpa tindakan. Server tetap memeriksa batas & tumpang-tindih izin.
- **Beranda siswa**: bagian "Kabar terbaru" (pengumuman + notifikasi pribadi), kosong = "Belum ada kabar baru.".
- **Demo** (`src/lib/frontend/demo-notifications.ts`, teks dari template server): Alya mendapat Alpa hari sekolah demo sebelumnya (melewati Minggu), admin sekolah mendapat rekap (Alpa 8 · Terlambat 24 · Izin 18 · Sakit 12, 3 perlu ditinjau); persona lain tanpa notifikasi absensi. Badge demo menghitung kotak masuk persona yang sama. Formulir izin terbuka, simpan ditolak pesan demo.

## Kehadiran admin: rekap bulanan (A3)

- **Tab "Rekap bulanan"** (di HP: "Rekap") antara Peta dan Data lengkap. Pilih kelas, geser bulan (tidak melewati bulan berjalan), dan tampilan **Per tanggal** (matriks; No & Nama menempel, penggulung horizontal sendiri) atau **Ringkas** (kartu per siswa + chip alasan terlambat; default di layar < 760px, pilihan diingat per perangkat).
- **Arti kode** (legenda di bawah): H/T/I/S/A, K = hari itu tercatat di kelas lain (lencana "Pindah kelas" / "Sebagian bulan tanpa kelas"), L libur, ? hari belum ditutup — alpa otomatis bisa bertambah, – tidak wajib absen, abu-abu = hari berjalan (tampil, belum dihitung). Setiap sel menampilkan hurufnya; judul sel menyebut tanggal & artinya.
- **Ringkasan**: "Kehadiran 95,2% · Hadir … · Terlambat … (… menit) · Izin … · Sakit … · Alpa …" + pemberitahuan "Data s.d. …; hari berjalan belum dihitung." / "n hari belum ditutup …".
- **Unduh Excel** (kelas ini) dan **Unduh semua kelas**; galat server (mis. terlalu besar, kuota) ditampilkan apa adanya. Super admin wajib memilih sekolah; ganti sekolah memasang ulang tab agar kelas sekolah lama tidak terkirim.
- **Demo**: roster & kolom hari ini sama dengan peta contoh, hari sebelumnya dari hash deterministik (`src/lib/frontend/demo-recap.ts`, dibangun dengan builder server); unduhan hanya menampilkan pemberitahuan.
- Aturan murni: `src/lib/attendance/monthly-recap-rules.ts` (server, Excel, demo) dan `src/components/hub/attendance-admin/recap-view-rules.ts` (teks & tampilan).

## Iklan sponsor

Permintaan pemilik 2026-09-26: iklan **halus tapi tetap terlihat** — aplikasi tidak boleh terkesan "butuh uang".

- **Satu slot saja**, di beranda siswa di bawah menu utama dan di atas pengumuman (`src/components/hub/ads/sponsor-slot.tsx`). Tidak pernah tampil di alur absen, rapor, tagihan, atau halaman lain; tanpa pop-up, tanpa suara/video, tanpa iklan layar penuh.
- **Bentuk:** kartu native — banner 2:1 (1200×600) dengan label kecil "Sponsor", nama mitra, judul dua baris, ajakan "Lihat". Lebih dari satu mitra → carousel geser (kartu berikutnya mengintip, titik navigasi); putar otomatis 7 detik berhenti selamanya begitu siswa menyentuh slot dan dimatikan untuk `prefers-reduced-motion`. Judul bagian "Dari mitra studenthub.id" + tombol "Kenapa ada ini?" (iklan dipilih menurut wilayah sekolah, bukan data pribadi, dan ditinjau tim sebelum tayang). Slot hilang sepenuhnya bila tidak ada iklan atau permintaan gagal.
- **Impresi** dihitung setelah ≥ 50% kartu terlihat selama 1 detik, dikirim batch (≤ 20 token, tiap 4 detik, saat tab disembunyikan, dan sebelum klik). **Klik:** tab baru dibuka sinkron di dalam ketukan (Safari iPhone memblokir `window.open` setelah `await`), impresi dikirim dulu agar klik sah, lalu tab diarahkan ke `targetUrl` dari server yang diperiksa ulang (`https` untuk tautan luar; skema berbahaya ditolak). Aturan murni di `src/lib/frontend/ad-slot-rules.ts`.
- **Gambar:** banner yang disetujui disalin ke `/media/…`. Klien membaca path `/media/…` dari domain yang sedang dibuka (domain di `PUBLIC_MEDIA_BASE_URL` bisa berbeda); nginx melayaninya dari disk, dan route cadangan `src/app/media/[...key]/route.ts` melayani salinan publik banner saja bila vhost belum punya alias. Banner yang gagal dimuat diganti inisial mitra.
- **Aturan slot mitra**: tepat **satu** slot, hanya di beranda siswa; label kartu tetap "Sponsor" (judul bagian memakai "mitra"); kelas CSS hanya `partner-*`/`brand-*` — dilarang `ad`, `ads`, `ad-*`, `adv*`, `sponsor*` agar tidak diblokir pemblokir iklan (dijaga `src/lib/frontend/adblock-rules.test.ts`, tidak boleh diubah); token warna di `tokens/domain-partner.css`.
- **Pratinjau penempatan** (`ads/placement-preview.tsx`) memakai kartu yang sama persis di tiruan layar HP; dipakai di halaman sponsor dan Tinjauan iklan super admin agar yang ditinjau = yang dilihat siswa.
- **Demo:** banner fiktif di `public/demo/ads/*.svg` dan satu cerita data (`src/lib/frontend/demo-ads.ts`) dipakai bersama oleh siswa, sponsor (PT Cahaya Ilmu Nusantara), dan super admin; klik di demo hanya menampilkan pemberitahuan.

## Gaya (CSS) dan token

Sumber kebenaran: [`design/06-ui-ux.md`](design/06-ui-ux.md) §2–§3. Tidak ada lagi `globals.css`, `styles/{shell,content,student}.css`, `glass.css`, atau atribut `data-glass`; tidak ada efek kaca/blur dekoratif.

- **Layer** (`src/styles/layers.css`): `reset, tokens, base, components, patterns, shell, pages, overrides`. Setiap berkas CSS diawali baris urutan layer itu dan membungkus aturannya di layer sesuai foldernya. `overrides` hanya untuk perbaikan darurat (kosong); `print.css` tanpa layer dan diimpor paling akhir.
- **Token** (`src/styles/tokens/`, satu-satunya tempat literal warna): `primitives.css` (skala netral/warna/jarak/gerak) → `school.css` (token yang diubah identitas sekolah: warna, `--radius-*`, `--control-h`, `--font-*`) → `semantic.css` (permukaan, teks, garis, status; warna status sama untuk semua sekolah) → `modes.css` (kontras tinggi). Token domain fitur ada di `domain-{brand,monitor,partner}.css`. Selain `:root`, token juga dideklarasikan ulang pada `[data-identity-scope]` (halaman `/s/<NPSN>` dan pratinjau editor).
- **Folder**: `base/` (reset, tipografi, formulir, fokus), `components/` (satu berkas per primitif `ui/`), `patterns/` (kepala halaman, tabel data, filter, wizard, grafik, peta…), `shell/` (sidebar, topbar, tab bar, splash, transisi), `pages/` (per fitur).
- **Aturan impor**: `src/app/layout.tsx` hanya mengimpor layers, tokens, base, components, shell, dan `print.css`. CSS `pages/*` dan `patterns/*` diimpor oleh modul fitur yang dimuat malas (lewat `hub-section.tsx`), **tidak pernah** oleh `layout.tsx`, supaya halaman masuk tamu tidak menanggung CSS fitur. Kelas yang dipakai kerangka/halaman masuk/lembar harus berada di berkas yang diimpor `layout.tsx`.
- **Penjaga** (`src/lib/frontend/css-rules.test.ts`, bagian `pnpm test:unit`): tanpa literal hex/`rgb()`/nama warna di luar `tokens/`; `font-size` tanpa `px`; `border-radius` hanya `0`, `50%`, atau `var(--…)`; `!important` hanya di `base/reset.css` dan `tokens/modes.css`; urutan layer benar; setiap `var(--x)` terdefinisi (atau terdaftar di `RUNTIME_VARS`); tanpa token alias lama; `layout.tsx` tidak mengimpor `pages/**`/`patterns/**`.
- **Anggaran CSS** (ukuran ekuivalen-minify, tes aktif): **kritis ≤ 60 KB** (berkas yang diimpor `layout.tsx`, terukur 55,4 KB) dan **total ≤ 230 KB** (seluruh `src/styles/**` + `src/app/**`, terukur 228,0 KB). Alasan: yang menjaga PageSpeed adalah CSS render-blocking halaman masuk tamu; angka dibulatkan ke atas kelipatan 5 KB dari ukuran terukur, jangan dinaikkan tanpa alasan terukur.
- **Tampilan kontras tinggi**: `html[data-contrast="more"]` (garis 2px, teks lebih gelap, tanpa bayangan, fokus 4px) juga aktif otomatis lewat `prefers-contrast: more`. Sakelar **Tampilan kontras tinggi** di sidebar menyimpan `localStorage.studenthub_contrast = "more"` per perangkat; `appearanceBoot` memasangnya sebelum lukisan pertama dan memigrasi sekali kunci lama `studenthub_glass = "off"`. **Belum ada mode gelap.**
- **Primitif** (`src/components/ui/`): `Button`/`LinkButton` (varian primer/sekunder/bahaya), `IconButton` (target ≥ 44px), `Card`, `Dialog` (+ `DialogBody`/`DialogFooter`; sheet bawah di HP), `Field`/`Input`/`Textarea`/`Select`/`Checkbox`/`Switch`, `Tabs` (+ `tabs-keys.ts` untuk papan ketik), `Badge`/`CountBadge`, `EmptyState`/`ErrorState`/`Skeleton`, `Toast`, `Stat`, `Avatar`/`SchoolLogo`, `ProviderCredit` ("studenthub.id" pada halaman bermerek sekolah), `IdentityStrip`, `PageHeader`, `FilterChips`/`ActiveFilters`, `Icon` (satu ikon per konsep, `icon-paths.ts`).

## Identitas sekolah

Menggantikan "tema sekolah" (hanya warna). Editor: menu **Identitas sekolah** (kunci modul `school-theme`, `src/components/hub/identity/identity-settings.tsx`; hanya admin utama, `schools.identity.update`).

- **Yang diatur**: nama tampilan, nama singkat, tagline, logo (JPEG/PNG/WebP ≥ 64px, ≤ 2 MB; langsung diunggah), 8 preset + 5 warna (kontras otomatis ≥ 4.5:1; peringatan bila primer mirip merah bahaya), **bentuk** `tegas`/`seimbang`/`bulat`, **kepadatan** `lega`/`ringkas` (ringkas hanya `pointer: fine`; di HP selalu lega), **huruf** `modern`/`ramah`/`jelas`/`klasik`/`teknik`. Bawaan: `seimbang`, `lega`, `modern`. Aturan murni: `src/lib/schools/identity-rules.ts`, `src/lib/frontend/identity-editor-rules.ts`; warna: `theme-rules.ts`.
- **Pratinjau** hanya di panel editor (`data-identity-scope`); aplikasi berubah setelah **Simpan identitas**. Di demo, warna diterapkan per sesi, sisanya hanya dipratinjau.
- **Penerapan**: `/auth/me` membawa `school.theme` dan `school.identity`; `applyAppearance` memasang token di `<html>` plus `data-shape`/`data-density`/`data-font`, `--school-logo`, dan `theme-color`.
- **Tanpa kedip**: `appearanceBoot` (`src/lib/frontend/appearance-rules.ts`, mandiri/`toString()`, satu skrip dengan `splashBoot` di `(shell)/layout.tsx`) membaca cache `localStorage.studenthub_identity` sebelum lukisan pertama. Tamu `/hub` tidak mendapat warna sekolah (login umum tetap bermerek studenthub.id). Cache dihapus saat keluar; demo tidak menulis cache.
- **Halaman masuk sekolah** `/s/<NPSN>` (`src/app/(shell)/s/[npsn]/page.tsx`, `school-login.tsx`): panel identitas (logo, nama = `<h1>`, tagline, kota) + formulir masuk yang sama dengan `/hub`, tanpa tombol demo. NPSN tidak sah/tidak ada → 404 seragam; sudah masuk → ke `/hub`; `noindex`. **Demo `/s/00000000`** (SMA Cendekia Nusantara) hanya di luar produksi. Setelah masuk dari `/s/…`, keluar kembali ke halaman itu (`studenthub_login_origin`).
- **Endpoint** (kontrak `src/lib/schools/identity-contracts.ts`): `GET|PUT /school/identity`, `POST|DELETE /school/identity/logo` (terautentikasi, diaudit); publik tanpa login dan dibatasi laju: `GET /public/schools/{ref}` (`ref` = NPSN, hanya field non-sensitif) dan `GET /public/schools/{ref}/logo` (`ref` = id sekolah, `size` 128/256/512).

## Laws of UX (ringkas)

Tabel lengkap hukum → keputusan: spesifikasi §1.2. Aturan yang harus dijaga saat menambah layar:

- **Satu tombol primer per wilayah**; aksi ke-3 dan seterusnya masuk **Lainnya**. Status selalu warna **+ ikon**.
- **Ajakan di samping pesannya** (tombol di bawah teks sebab-akibat satu kalimat, bukan halaman bantuan).
- **Formulir buatan tangan ≤ 7 isian per grup** (`fieldset.form-group`); wizard memakai "Langkah n dari N".
- **Target sentuh ≥ 44px** di HP; tombol primer lebar penuh di HP; tab bar di bawah.
- **Umpan balik**: tekan ≤ 100 ms; > 400 ms selalu skeleton/progres.
- **Glosarium baku** (§6.1): satu istilah per konsep, istilah pensiun tidak muncul lagi di UI.


## Struktur dan pemeliharaan

- `src/components/hub/`: shell, dashboard, beranda siswa, formulir, detail, kalender, lembar nilai.
- `src/components/hub/attendance/`: halaman absensi, alur absen, izin perangkat, peta, kamera wajah.
- `src/lib/frontend/attendance.ts`: aturan murni alur absensi (verdict wajah, pesan izin, id perangkat, jam sekolah, "akan terlambat" demo) + test.
- `src/lib/attendance/late-reason-rules.ts` + `src/components/hub/attendance/late-reason-form.tsx`: alasan terlambat (A1).
- `src/lib/frontend/identity-confirm-rules.ts` + `src/components/hub/attendance/identity-step.tsx`: konfirmasi akun sebelum absen (masker NISN, teks kartu, pesan halaman masuk) + test (A2).
- `src/components/hub/attendance-admin/{anomaly-review-panel,record-host}.tsx` + `src/lib/frontend/demo-reviews.ts`: tinjau anomali di detail catatan, perpindahan ke Koreksi absensi, tinjauan demo (B1).
- `src/components/hub/attendance-admin/{monthly-recap-view,recap-matrix}.tsx` + `recap-view-rules.ts` + `src/lib/frontend/demo-recap.ts`: tab rekap bulanan & unduhan Excel (A3).
- Gaya: lihat bagian **Gaya (CSS) dan token** di atas (`src/styles/**`; primitif di `src/components/ui/`).
- `src/styles/transitions.css` + `src/components/hub/page-slide.ts` + `hub-link.tsx`: transisi halaman **tanpa** View Transitions API (di Safari/WebKit lapisannya mengabaikan z-index dan halaman baru sempat tampil di tempat sebelum animasi, sehingga dua halaman tumpang tindih). Yang digeser adalah `.hub-view` = seluruh isi yang ikut tergulir (banner demo, pemilih sekolah, dan halaman), jadi tidak ada bagian atas yang muncul seketika di atas halaman yang masih bergeser; judul topbar ikut masuk sambil memudar. Saat navigasi dimulai (klik tautan hub atau tombol kembali/maju browser), isi lama disalin menjadi "hantu" statis; setelah halaman baru dirender, keduanya digeser dengan CSS biasa (420 ms, ease-in-out; di desktop berupa pudar halus). Di layar ≤ 960px ada dua jenis: **pindah tab** (bottom nav dan laci Menu, `HubLink tab`) menggeser isi lama & baru bersebelahan searah posisi tab — tab tujuan di kiri masuk dari kiri, di kanan masuk dari kanan; halaman dari laci Menu dianggap berada di posisi tombol Menu (paling kanan). **Halaman di dalam halaman utama** (ubin beranda, lonceng notifikasi, avatar, tombol kembali) memakai gaya iOS: membuka halaman menggeser isi baru dari kanan menutupi isi lama, kembali menggeser isi lama ke kanan. Tombol kembali/maju browser membalik langkah dengan jenis yang sama saat langkah itu dibuat (aturan murni + test: `src/lib/frontend/page-slide-rules.ts`). Kedua isi pekat selama animasi, urutan lapisan memakai z-index biasa, luapan horizontal dipotong (`overflow-x: clip`) agar viewport HP tidak melebar, dan alur absen (`?absen=1`) baru dibuka setelah geser selesai. Usap-kembali bawaan iOS/Android tidak ditambah animasi kedua. Diuji di Chromium dan WebKit (`tests/browser/transitions-webkit.spec.ts`, butuh `pnpm exec playwright install webkit`).
- `src/components/hub/scroll-memory.ts` + `src/lib/frontend/scroll-memory-rules.ts`: **ingatan posisi gulir per halaman** (seperti tab bar aplikasi HP). Pemulihan gulir bawaan browser dimatikan (`history.scrollRestoration = "manual"`) dan `HubLink` memakai `scroll={false}`; posisi halaman yang tampil dicatat saat digulir, lalu saat halaman berganti (layout effect, sebelum dilukis dan sebelum geser dimulai) halaman tujuan digulir ke posisi terakhirnya — halaman yang belum pernah dibuka mulai dari atas. Karena isi dimuat asinkron, posisi tujuan dijaga setiap kali tinggi dokumen berubah sampai pengguna menyentuh/menggulir sendiri atau 4 detik berlalu. Menekan tab/tautan halaman yang sedang dibuka menggulir ke atas (ala iOS). Posisi dilupakan saat akun/peran berganti.
- `src/styles/print.css`: cetak isi dialog saja; rapor sebagai A4.
- **Identitas sekolah**: lihat bagian di atas. Warna: `src/lib/schools/theme-rules.ts` (aturan murni: kontras WCAG, turunan token, 8 preset) → `src/lib/frontend/theme.ts` (`applyAppearance`) → editor `identity/identity-settings.tsx`. Admin **dan siswa** sekolah itu melihat tampilan yang sama (dari `GET /auth/me`).
- **Logo StudentHub**: sumber `docs/brand/studenthub-logo.jpg` → `node scripts/brand-assets.mjs` membuat `public/brand/mark.webp` (tanda transparan untuk UI), aset splash `public/brand/splash-*.webp`, `src/app/icon.png`, dan `src/app/apple-icon.png`, serta mencetak geometri splash (salin ke `MARK_ORIGIN`/`MARK_INSCRIBED` di `splash-rules.ts` dan `--splash-ox/oy` di `splash.css`). Komponen `Brand`/`BrandMark` (`icon.tsx`): tanda + tulisan "Student" (`--brand-ink`) "Hub" (`--brand-hub`) berfont Fredoka (`--font-brand`). Warna logo tetap, tidak ikut tema sekolah; token tema `--logo` hanya untuk ikon sekolah, ikon pintasan, dan kop rapor.
- `src/lib/frontend/unread-badge.ts` + `badge-poll-rules.ts` (N1): **satu poller badge notifikasi per tab** untuk lonceng topbar & badge sidebar. Mengambil `unread-count` saat mulai, saat halaman kembali terlihat/fokus/online, segera setelah "Tandai dibaca"/"Tandai semua dibaca", dan berkala selama terlihat (staf & sponsor 30 dtk, siswa 60 dtk, jitter ±10%); berhenti saat tersembunyi (jadwal berikutnya diingat), backoff s.d. 5 menit saat galat (Retry-After dari body dihormati), 403 menghentikan, dan berhenti saat keluar/ganti akun (hasil akun lama dibuang). "99+" di atas 99. Demo menampilkan jumlah contoh tanpa jaringan. Badge ikon aplikasi (`setAppBadge`) bukan milik N1 — milik service worker N3.
- `src/lib/frontend/modules.ts`: susunan menu menurut peran.
- `src/lib/frontend/catalog.json`: kontrak formulir dan parameter yang diturunkan dari OpenAPI, bukan salinan business logic.
- `src/app/api/web/[...path]/route.ts`: transport sesi web.

Setelah kontrak API berubah:

```bash
pnpm openapi:export
pnpm frontend:sync
```

## Pemeriksaan

```bash
pnpm typecheck
pnpm lint
pnpm test:unit
pnpm exec playwright install chromium
pnpm test:frontend
pnpm build
```

Browser tests terpisah dari E2E API dan menggunakan mock API untuk menguji interaksi, payload, error state, serta pembatasan antarmuka. Unit tests proxy memeriksa origin, cookie, token, multipart, batas unggahan, dan routing loopback. Pengujian browser tidak membuktikan seluruh mutasi terhadap database produksi.

Untuk instalasi Chromium yang sudah tersedia, `PLAYWRIGHT_CHROMIUM_EXECUTABLE` dapat menunjuk executable lokal. Screenshot akhir disimpan di `docs/frontend/screenshots/` dan memakai **data demo**, bukan data siswa nyata.

[Lihat galeri screenshot desktop dan mobile](frontend/screenshots/README.md). Untuk mengambil ulang dari server lokal yang berjalan: `FRONTEND_BASE_URL=http://localhost:3030 node scripts/frontend-screenshots.mjs` (Git Bash: awali `MSYS_NO_PATHCONV=1`).


## Notifikasi HP (PWA, N3)

- **Pasang & push**: `src/app/manifest.ts` (ikon `public/brand/app-*.png`, maskable 70 %; logo berganti → ganti nama berkas ikon karena Chrome hanya memperbarui ikon terpasang bila URL berubah) dan `public/sw.js` (hanya `push`, `notificationclick`, `pushsubscriptionchange`; **tanpa** cache/`fetch`; selalu menampilkan notifikasi karena iOS mencabut langganan yang menerima push senyap; badge ikon diset dari payload). Didaftarkan hanya saat Web Push aktif & bukan demo.
- **Lembar ajakan** (`WebPushPrompt`, `src/components/hub/web-push.tsx`): hanya di **beranda**, di HP atau aplikasi terpasang, bila izin belum dipilih dan tidak ada dialog lain; teks per peran ("… langsung muncul di HP-mu walau aplikasi tertutup."). **Aktifkan** → izin browser → langganan → toast sebab-akibat; **Nanti saja** → tidak ditanya lagi 7 hari di perangkat itu (localStorage). iPhone di tab Safari (iOS 16.4+): lembar "Tambahkan ke Layar Utama dulu" + 3 langkah, termasuk akibat masuk lewat Safari lagi. Status "diblokir" tidak pernah diajak otomatis.
- **Kartu "Notifikasi di perangkat ini"** (Keamanan akun, semua peran; tersembunyi bila server tanpa kunci): Aktif → **Matikan**; Belum aktif → **Aktifkan**; Diblokir → langkah per platform + **Periksa lagi**; iPhone di Safari → langkah pasang; tidak didukung → keterangan. Demo: tombol menampilkan pesan demo.
- **Sinkron per identitas** (`WebPushBridge`): setiap akun masuk, bila izin sudah diberikan, status sesi dibaca dari server; sesi baru tanpa langganan → langganan ulang (endpoint baru). Klik notifikasi membuka bagian hub (`/hub/<bagian>?notif=<id>`): notifikasi ditandai dibaca, `notif` dibuang dari URL (parameter lain mis. `absen=1` tetap). Pesan SW `studenthub:push` menyegarkan badge (N1); halaman juga menulis badge ikon aplikasi mengikuti jumlah belum dibaca. Keluar: langganan browser dilepas, badge ikon dihapus, notifikasi yang masih tampil ditutup.
- Aturan murni & test: `src/lib/frontend/web-push-rules.ts`, `src/lib/push/web/rules.ts` (tautan per peran, dipindai terhadap layar semua template), `src/lib/push/sw.test.ts` (SW di node:vm), browser `tests/browser/web-push.spec.ts`.

## Pengingat absen (N5)

- **Kartu "Pengingat absen"** di Pengaturan sekolah (admin sekolah & super admin dengan sekolah terpilih; dipasang ulang saat sekolah/jadwal berubah): pratinjau langsung "Siswa yang belum absen menerima notifikasi HP pukul 06:45 — 15 menit sebelum jam masuk 07:00." (dijepit ke jam buka absen + kalimat penjelas; mati: "Mati — …"; jadwal bawaan: belum dikirim sampai jam sekolah diatur), centang **Kirim pengingat absen**, isian **Menit sebelum jam masuk** (5–120), **Simpan** aktif hanya bila berubah; toast menyebut "segera dikirim" bila jendela hari ini sedang terbuka. Baris jangkauan: "N dari M siswa aktif bisa menerima notifikasi HP …" (iPhone: Layar Utama). Operasi `getAttendanceReminderSettings`/`updateAttendanceReminderSettings` tidak tampil sebagai tab/tombol (`PANEL_OPERATIONS`). Aturan teks: `src/lib/frontend/reminder-card-rules.ts`.
- **Siswa**: tanpa UI baru — notifikasi "Kamu belum absen hari ini" membuka `/hub/my-attendance?absen=1` (alur absen; `notif` dibuang jembatan N3). Tidak tampil di kotak masuk.
- **Demo**: pengaturan contoh (jam masuk 07:15, kirim 07:00, 1.012 dari 1.284 siswa); Simpan menampilkan pesan demo. Beranda: langkah persiapan "Pengingat absen".
