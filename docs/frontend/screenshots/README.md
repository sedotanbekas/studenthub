# Screenshot frontend

Semua screenshot menggunakan **mode demo**. Gambar diambil langsung dari browser, bukan mockup.

| Tampilan | Screenshot |
|---|---|
| Login desktop | [Buka](01-login-desktop.png) |
| Dashboard desktop | [Buka](02-dashboard-desktop.png) |
| Siswa | [Buka](03-siswa-desktop.png) |
| Formulir siswa | [Buka](04-formulir-siswa-desktop.png) |
| Pengumuman | [Buka](05-pengumuman-desktop.png) |
| Kalender | [Buka](06-kalender-desktop.png) |
| Kampanye sponsor | [Buka](07-sponsor-desktop.png) |
| Dashboard mobile | [Buka](08-dashboard-mobile.png) |
| Formulir mobile | [Buka](09-formulir-mobile.png) |
| Beranda siswa (HP) | [Buka](10-beranda-siswa-mobile.png) |
| Izin lokasi & kamera sebelum absen (HP) | [Buka](11-izin-absensi-mobile.png) |
| Login + tombol demo per peran (HP) | [Buka](12-login-demo-mobile.png) |
| Halaman masuk sekolah `/s/00000000` (desktop) | [Buka](13-login-sekolah-desktop.png) |
| Halaman masuk sekolah `/s/00000000` (HP) | [Buka](14-login-sekolah-mobile.png) |
| Beranda super admin | [Buka](15-beranda-super-admin-desktop.png) |
| Editor Identitas sekolah | [Buka](16-identitas-sekolah-desktop.png) |
| Identitas: tegas + ringkas | [Buka](17-identitas-tegas-ringkas-desktop.png) |
| Identitas: bulat + ramah | [Buka](18-identitas-bulat-ramah-desktop.png) |
| Tampilan kontras tinggi | [Buka](19-kontras-tinggi-desktop.png) |

Screenshot 11 dan 12 diambil manual dengan emulasi HP (Pixel 7); sisanya dihasilkan skrip (identitas 17–18 lewat radio editor, hanya pratinjau). Untuk mengambil ulang, jalankan server dengan `pnpm dev`, lalu:

```bash
node scripts/frontend-screenshots.mjs
```

![Dashboard desktop](02-dashboard-desktop.png)
