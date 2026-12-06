/*
 * Skrip situs panduan studenthub.id (vanilla, tanpa dependensi, jalan dari file:// maupun server).
 * NAV di bawah adalah SATU-SATUNYA sumber daftar halaman: sidebar, pencarian, dan tautan sebelumnya/berikutnya
 * dirender darinya. Konten halaman tidak bergantung pada skrip ini.
 *
 * Menambah halaman: tambahkan entri di NAV + berkas <slug>.html (lihat docs/panduan.md).
 * Entri: { slug, title, keys: "kata kunci pencarian", sections: [["id-h2", "Judul bagian"], ...] }.
 */
(function () {
  "use strict";

  var NAV = [
    {
      title: "Utama",
      top: true,
      items: [
        { slug: "mulai", title: "Mulai cepat", keys: "panduan cepat ringkas langkah awal" },
        { slug: "presentasi", title: "Presentasi", keys: "slide paparan demo pengenalan" },
      ],
    },
    {
      title: "Mulai",
      items: [
        { slug: "pengenalan", title: "Mengenal studenthub.id", keys: "pengenalan fitur peran gambaran istilah glosarium nisn npsn guru perangkat belum tersedia", sections: [["apa-itu","Apa itu studenthub.id"],["sekolah-dan-data","Sekolah dan data terpisah"],["peran","Peran di aplikasi"],["perangkat","Perangkat yang didukung"],["istilah","Istilah penting"],["belum-tersedia","Yang belum tersedia saat ini"],["terkait","Lanjut membaca"]] },
        { slug: "masuk-akun", title: "Masuk & keamanan akun", keys: "login masuk kata sandi password lupa ganti reset npsn nisn email riwayat masuk sesi keluar", sections: [["id-masuk","ID masuk per peran"],["cara-masuk","Cara masuk"],["halaman-sekolah","Halaman masuk sekolah"],["ganti-password-pertama","Ganti kata sandi saat masuk pertama"],["aturan-password","Aturan kata sandi"],["lupa-password","Lupa kata sandi"],["keamanan-akun","Menu Keamanan akun"],["ingat-perangkat","Lama sesi dan batas perangkat"],["riwayat-masuk","Riwayat masuk"],["keluar","Keluar"],["kendala","Kendala umum"],["terkait","Terkait"]] },
        { slug: "aplikasi-hp", title: "Pasang di HP & notifikasi", keys: "pwa pasang install android iphone ios notifikasi push pengingat offline kontras tinggi qr", sections: [["pasang","Pasang di layar utama"],["notifikasi-hp","Notifikasi HP"],["pengingat-absen","Pengingat absen"],["offline","Bila tidak ada internet"],["kontras-tinggi","Tampilan kontras tinggi"],["kendala","Kendala umum"],["terkait","Terkait"]] },
      ],
    },
    {
      title: "Admin sekolah",
      items: [
        { slug: "admin-sekolah", title: "Persiapan sekolah", keys: "setup wizard identitas logo warna jenjang admin guru hak akses siapkan sekolahmu persiapan", sections: [["kartu-persiapan","Kartu Siapkan sekolahmu"],["menu-admin","Menu admin sekolah"],["identitas-sekolah","Identitas sekolah"],["admin-guru","Admin & guru"],["hak-akses","Hak akses"],["pengaturan-sekolah","Pengaturan sekolah"],["kendala","Kendala umum"],["terkait","Terkait"]] },
        { slug: "data-siswa", title: "Data siswa & akun", keys: "siswa impor excel nisn akun reset password kelulusan pindah keluarga orang tua wali kontak status", sections: [["status-siswa","Status siswa"],["tambah-siswa","Tambah siswa"],["keluarga-kontak","Keluarga & kontak"],["impor-excel","Impor dari Excel"],["kartu-akun","Info akun siswa"],["reset-password","Reset kata sandi"],["kelulusan-status","Kelulusan, pindah, dan nonaktif"],["kendala","Kendala umum"],["terkait","Terkait"]] },
        { slug: "kehadiran", title: "Kehadiran", keys: "absensi presensi absen geofence lokasi radius wajah selfie jam masuk gps palsu izin sakit alpa anomali rekap pengingat", sections: [["gambaran","Gambaran singkat"],["pengaturan","Pengaturan jadwal dan lokasi"],["cara-siswa-absen","Cara siswa absen"],["pagar-lokasi","Pagar lokasi (area sekolah)"],["selfie-retensi","Foto wajah dan masa simpan"],["deteksi-wajah","Deteksi wajah (opsional)"],["gps-palsu","GPS palsu"],["satu-perangkat","Satu perangkat absen"],["izin-sakit","Izin & sakit dan persetujuan"],["alpa-otomatis","Alpa otomatis"],["pemantauan","Pemantauan"],["tinjau-anomali","Tinjau anomali"],["rekap-ekspor","Rekap & ekspor"],["pengingat-notifikasi","Pengingat & notifikasi"],["kendala","Kendala umum"],["terkait","Terkait"]] },
        { slug: "akademik", title: "Akademik & rapor", keys: "nilai mapel rapor semester tahun ajaran kelas kkm terbit", sections: [["urutan","Urutan pengaturan"],["tahun-ajaran-semester","Tahun ajaran & semester"],["kelas","Kelas"],["mapel","Mata pelajaran"],["rapor","Rapor"],["kendala","Kendala umum"],["terkait","Terkait"]] },
        { slug: "spp", title: "SPP & pembayaran", keys: "tagihan bayar spp iuran keuangan cicilan bukti transfer kuitansi tunai analitik tunggakan", sections: [["tagihan","Tagihan"],["status-tagihan","Status tagihan"],["cicilan","Cicilan"],["bukti-bayar","Bukti bayar dari siswa"],["verifikasi","Verifikasi bukti"],["analitik","Analitik SPP"],["kendala","Kendala umum"],["terkait","Terkait"]] },
        { slug: "pengumuman-kalender", title: "Pengumuman & kalender", keys: "pengumuman agenda libur kalender nasional hari libur", sections: [["pengumuman","Pengumuman"],["kalender","Kalender"],["libur-sekolah","Libur sekolah"],["libur-nasional","Libur nasional"],["kendala","Kendala umum"],["terkait","Terkait"]] },
      ],
    },
    {
      title: "Peran lain",
      items: [
        { slug: "siswa", title: "Panduan siswa", keys: "siswa murid absen masuk pulang izin sakit rapor tagihan spp lokasi kamera notifikasi mitra", sections: [["masuk", "Masuk dengan NISN"], ["ganti-password", "Ganti kata sandi"], ["beranda", "Beranda"], ["absen-masuk", "Absen masuk dari HP"], ["absen-pulang", "Absen pulang"], ["alasan-terlambat", "Alasan terlambat"], ["kenapa-ditolak", "Kenapa absenku ditolak?"], ["izin-sakit", "Ajukan izin atau sakit"], ["riwayat-kehadiran", "Riwayat kehadiran"], ["rapor", "Rapor"], ["tagihan-spp", "Tagihan SPP dan unggah bukti"], ["pengumuman-notifikasi", "Pengumuman dan notifikasi"], ["pasang-aplikasi", "Pasang aplikasi di HP"], ["slot-mitra", "Slot mitra di beranda"], ["tampilan", "Tampilan nyaman dibaca"], ["kendala-umum", "Kendala umum"]] },
        { slug: "sponsor", title: "Mitra & sponsor", keys: "iklan banner kampanye mitra sponsor saldo top-up analitik klik pemblokir", sections: [["konsep-iklan-halus", "Konsep iklan halus"], ["akun-sponsor", "Akun sponsor"], ["buat-kampanye", "Buat kampanye"], ["target", "Target jangkauan"], ["tinjauan", "Tinjauan super admin"], ["biaya-saldo", "Biaya, saldo, dan top-up"], ["analitik", "Analitik"], ["aturan-kendala", "Aturan dan kendala"]] },
        { slug: "super-admin", title: "Super admin", keys: "platform sekolah akun reset riwayat masuk masuk sebagai tinjauan iklan top-up pengaturan aplikasi peran hak akses", sections: [["menu", "Menu super admin"], ["sekolah-terpilih", "Sekolah terpilih"], ["buat-sekolah", "Buat sekolah dan admin utama"], ["pengguna", "Akun dan reset"], ["riwayat-masuk", "Riwayat masuk"], ["masuk-sebagai", "Masuk sebagai (mode lihat)"], ["tinjauan-iklan", "Tinjauan iklan"], ["tinjauan-top-up", "Tinjauan top-up"], ["sponsor", "Sponsor"], ["pengaturan-aplikasi", "Pengaturan aplikasi"], ["peran-hak-akses", "Peran & hak akses"], ["kendala-umum", "Kendala umum"]] },
        { slug: "admin-pemda", title: "Admin Pemda", keys: "pemda dinas pemantauan wilayah baca saja analitik spp", sections: [["akun", "Akun dan cara masuk"], ["menu", "Menu yang tersedia"], ["sekolah-wilayah", "Melihat sekolah di wilayah"], ["analitik-spp", "Analitik SPP"], ["batasan", "Batasan"], ["kendala-umum", "Kendala umum"]] },
      ],
    },
    {
      title: "Lainnya",
      items: [
        { slug: "privasi-keamanan", title: "Privasi & keamanan", keys: "data pribadi privasi keamanan lokasi wajah selfie retensi password gps palsu audit", sections: [["data-terpisah", "Data tiap sekolah terpisah"], ["siapa-bisa-melihat", "Siapa bisa melihat apa"], ["foto-wajah", "Foto wajah (selfie) saat absen"], ["lokasi", "Lokasi hanya saat absen"], ["lokasi-palsu", "Lokasi palsu dan satu perangkat"], ["password", "Kata sandi"], ["sesi-perangkat", "Sesi dan perangkat"], ["riwayat-masuk", "Riwayat masuk dan audit"], ["mode-lihat", "Mode lihat super admin"], ["notifikasi", "Notifikasi"], ["iklan", "Iklan dan data pribadi"], ["retensi", "Ringkasan masa simpan"], ["kendala-umum", "Kendala umum"]] },
        { slug: "tanya-jawab", title: "Tanya jawab & kendala", keys: "faq masalah error kendala bantuan lokasi kamera iphone lupa password ganti hp notifikasi", sections: [["masuk-password", "Masuk dan kata sandi"], ["absen", "Absen"], ["iphone-pasang-notifikasi", "iPhone, pasang aplikasi, dan notifikasi"], ["rapor-tagihan", "Rapor dan tagihan"], ["admin", "Admin sekolah"], ["iklan", "Mitra dan iklan"], ["lain-lain", "Lain-lain"]] },
        { slug: "pengembang", title: "Untuk pengembang", keys: "api rest openapi bearer refresh token respons tanggal uang teknis", sections: [["gambaran", "Gambaran"], ["autentikasi", "Autentikasi"], ["format-respons", "Format respons"], ["aturan-data", "Aturan tanggal, uang, dan berkas"], ["isolasi-sekolah", "Isolasi data sekolah"], ["batas-laju", "Batas laju dan keamanan"], ["kendala-umum", "Kendala umum"]] },
        { slug: "catatan-rilis", title: "Catatan rilis", keys: "versi perubahan rilis update terbaru", sections: [["rilis-2026-12-06", "6 Desember 2026: tampilan dan alur baru"], ["rilis-2026-10-08", "8 Oktober 2026"], ["rilis-2026-10-07", "7 Oktober 2026"], ["rilis-2026-10-05", "5 Oktober 2026"], ["rilis-2026-10-03", "3 Oktober 2026"], ["rilis-2026-10-02", "2 Oktober 2026"], ["rilis-2026-10-01", "1 Oktober 2026"]] },
      ],
    },
  ];

  // Dimuat di luar peramban (tes): hanya ekspor NAV.
  if (typeof document === "undefined") {
    globalThis.PANDUAN_NAV = NAV;
    return;
  }

  function el(tag, attrs, text) {
    var node = document.createElement(tag);
    if (attrs) for (var k in attrs) node.setAttribute(k, attrs[k]);
    if (text != null) node.textContent = text;
    return node;
  }

  function currentSlug() {
    var last = (location.pathname.split("/").pop() || "").replace(/\.html$/, "");
    return last === "" ? "index" : last;
  }

  function docItems() {
    var list = [];
    NAV.forEach(function (g) {
      if (!g.top) g.items.forEach(function (it) { list.push(it); });
    });
    return list;
  }

  function link(item, slug) {
    var a = el("a", { href: item.slug + ".html" }, item.title);
    if (item.slug === slug) {
      a.setAttribute("aria-current", "page");
      a.className = "aktif";
    }
    return a;
  }

  function renderGroups(box, slug) {
    NAV.forEach(function (g) {
      if (g.top) return;
      var section = el("div", { "class": "nav-kelompok" });
      section.appendChild(el("p", { "class": "nav-judul" }, g.title));
      var ul = el("ul");
      g.items.forEach(function (it) {
        var li = el("li");
        li.appendChild(link(it, slug));
        ul.appendChild(li);
      });
      section.appendChild(ul);
      box.appendChild(section);
    });
  }

  function haystacks(it) {
    var secs = (it.sections || []).map(function (s) { return s[1]; }).join(" ");
    return (it.title + " " + (it.keys || "") + " " + secs).toLowerCase();
  }

  function search(query) {
    var words = query.toLowerCase().split(/\s+/).filter(Boolean);
    var hits = [];
    NAV.forEach(function (g) {
      g.items.forEach(function (it) {
        var hay = haystacks(it);
        if (words.every(function (w) { return hay.indexOf(w) !== -1; })) hits.push({ item: it, group: g.title });
      });
    });
    return hits;
  }

  function renderResults(box, hits, query) {
    box.textContent = "";
    if (hits.length === 0) {
      box.appendChild(el("p", { "class": "nav-kosong" }, "Tidak ada halaman yang cocok dengan “" + query + "”."));
      return;
    }
    var ul = el("ul", { "class": "nav-hasil" });
    hits.forEach(function (h) {
      var li = el("li");
      var a = el("a", { href: h.item.slug + ".html" }, h.item.title);
      li.appendChild(a);
      li.appendChild(el("small", null, h.group));
      ul.appendChild(li);
    });
    box.appendChild(ul);
  }

  function renderSidebar(nav, slug) {
    nav.textContent = "";
    var input = el("input", { type: "search", id: "cari-situs", "class": "cari", placeholder: "Cari panduan…", autocomplete: "off", "aria-label": "Cari panduan" });
    var box = el("div", { "class": "nav-isi", "aria-live": "polite" });
    var top = el("div", { "class": "nav-atas-laci" });
    NAV.forEach(function (g) { if (g.top) g.items.forEach(function (it) { top.appendChild(link(it, slug)); }); });
    nav.appendChild(input);
    nav.appendChild(top);
    nav.appendChild(box);
    function draw() {
      var q = input.value.trim();
      top.hidden = !!q;
      if (q) renderResults(box, search(q), q);
      else { box.textContent = ""; renderGroups(box, slug); }
    }
    input.addEventListener("input", draw);
    draw();
  }

  function renderTop(slug) {
    var host = document.getElementById("nav-atas");
    if (!host) return;
    host.textContent = "";
    NAV.forEach(function (g) {
      if (g.top) g.items.forEach(function (it) { host.appendChild(link(it, slug)); });
    });
  }

  function renderPrevNext(slug) {
    var host = document.getElementById("nav-urut");
    if (!host) return;
    var list = docItems();
    var i = list.findIndex(function (it) { return it.slug === slug; });
    if (i === -1) return;
    host.textContent = "";
    host.className = "urut";
    function side(item, rel, label) {
      var a = el("a", { href: item.slug + ".html", rel: rel, "class": "urut-" + rel });
      a.appendChild(el("small", null, label));
      a.appendChild(el("span", null, item.title));
      host.appendChild(a);
    }
    if (i > 0) side(list[i - 1], "prev", "Sebelumnya");
    if (i < list.length - 1) side(list[i + 1], "next", "Berikutnya");
  }

  function addAnchors() {
    var heads = document.querySelectorAll("main h2[id], main h3[id]");
    Array.prototype.forEach.call(heads, function (h) {
      var a = el("a", { href: "#" + h.id, "class": "jangkar", "aria-label": "Tautan ke bagian ini" }, "#");
      h.appendChild(a);
    });
  }

  function setupMenu() {
    var btn = document.getElementById("tombol-menu");
    if (!btn) return;
    function set(open) {
      document.body.classList.toggle("nav-buka", open);
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    }
    btn.addEventListener("click", function () { set(!document.body.classList.contains("nav-buka")); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") set(false); });
    document.addEventListener("click", function (e) {
      if (e.target.closest && e.target.closest("#nav-situs a")) set(false);
    });
  }

  function shortenAppLink() {
    var a = document.querySelector(".tautan-aplikasi");
    if (!a || a.textContent.indexOf("Kembali ke ") !== 0) return;
    a.textContent = "";
    a.appendChild(el("span", { "class": "kecil-hilang" }, "Kembali ke "));
    a.appendChild(document.createTextNode("aplikasi"));
  }

  function openDetailsOnPrint() {
    window.addEventListener("beforeprint", function () {
      Array.prototype.forEach.call(document.querySelectorAll("details"), function (d) { d.open = true; });
    });
  }

  function init() {
    var slug = currentSlug();
    var nav = document.getElementById("nav-situs");
    if (nav) renderSidebar(nav, slug);
    renderTop(slug);
    renderPrevNext(slug);
    addAnchors();
    setupMenu();
    shortenAppLink();
    openDetailsOnPrint();
    document.documentElement.classList.add("js");
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
