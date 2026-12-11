# Catatan Perubahan — Asisten FM27

Format versi: `27.1.x` = untuk **Football Manager 27 versi 27.1**, build Asisten ke-x.

## 27.1.39 — 11 Des 2026
- **Update sepenuhnya otomatis, tanpa klik:** saat ada versi baru muncul pop-up pemberitahuan, lalu Asisten langsung mengunduh dan memasang update secara senyap, tertutup sebentar, terbuka lagi sendiri, dan menampilkan pop-up **Apa yang baru** untuk versi tersebut.
- **Jembatan untuk FM 27.2:** patch FM 27.2 menghapus metode yang dipakai Jembatan, sehingga plugin gagal dimuat seluruhnya. Kini tiap kait dipasang sendiri-sendiri dan detak memakai metode pengganti di FM 27.2. Berlaku setelah FM ditutup lalu dibuka lagi (plugin terpasang otomatis saat FM tertutup).
- **Buka di FM:** bila FM terlambat menjawab pertanyaan status laga dari Teknik Oda, Asisten kini mencoba sampai 3 kali dan menjelaskan penyebabnya dengan jelas (Teknik Oda v1.1.1 belum resmi mendukung FM 27.2).
- **Tanggal game selalu terbaru:** di FM 27.2 tanggal dari Teknik Oda bisa macet. Asisten kini membaca tanggal langsung dari memori FM, sehingga kontrak, umur, jadwal, dan Mode Karier memakai tanggal yang benar.
- **Label versi FM benar:** status kini menampilkan *FM 27.2 — terverifikasi* (sebelumnya tetap tertulis 27.1).
- **Update senyap lebih andal:** saat memperbarui, Asisten menunggu sampai benar-benar tertutup. Bila sebuah berkas masih terkunci, berkas lama dipindahkan dulu lalu diganti, sehingga update tidak gagal lagi karena *Asisten FM27.exe terkunci*.
- **Perbaikan tampilan:** tidak ada lagi error di latar belakang saat berpindah halaman cepat dari Pusat Cheat / Akademi / Comeback / Keuangan.

## 27.1.38 — 10 Des 2026
- **Update senyap seperti Teknik Oda:** muncul pemberitahuan *Asisten harus diperbarui* → klik **OK** → Asisten mengunduh & memasang sendiri di belakang layar, menutup, menampilkan notifikasi *Update selesai* beberapa detik, lalu terbuka lagi.
- **Mulai jauh lebih cepat:** Asisten siap dalam ±5 detik (sebelumnya bisa lebih dari 45 detik).
- **Cocok dengan FM 27.2** (patch Epic terbaru): pembacaan memori & data Teknik Oda sudah diuji di versi baru.
- **Latihan → Program mingguan ke FM** lewat Teknik Oda: pasang program untuk semua minggu yang berbeda sekaligus, bisa dikembalikan (↩️). Minggu yang sesinya sudah diubah manual ("Dimodifikasi") dilewati dengan aman.
- **Jadwal sesi lebih dari 1 pekan** kini bisa dipasang; hari sesudah laga (dikunci FM untuk pemulihan) otomatis dilewati, dan alasan penolakan FM ditampilkan dalam bahasa Indonesia.
- **Mentoring → Pasang semua ke FM:** semua kelompok saran dipasang sekaligus. Kelompok lama di FM dicadangkan dulu dan bisa dipulihkan dengan **↩️ Pulihkan kelompok lama**. Bila FM sedang laga / ada jendela terbuka, proses berhenti dan membersihkan diri. Untuk hasil terbaik buka layar **Latihan → Mentoring** di FM saat memasang.
- **Push CA→PA:** opsi baru **Maks 75%** (±180 hari game). Tombol 50% kini bernama *Sedang*.
- **Tampilan lebih rapi di semua halaman:** bilah kategori Pusat Cheat tidak lagi menutupi isi, pilihan cepat berbentuk tombol, Keuangan Klub tersusun dalam kolom, warna tombol kecepatan terbaca jelas, tabel Kalender tidak bertumpuk, kartu ringkasan & kelompok mentor sejajar, notifikasi tidak menutupi bilah status.
- Perbaikan: Medis → *Larangan bertanding* menampilkan pemain, sisa laga & kompetisi (sebelumnya tertulis "object Object"); indeks memori kosong tidak lagi tersimpan permanen.

## 27.1.37 — 5 Des 2026
- **Update otomatis senyap:** Asisten tidak lagi menawarkan update. Versi baru diunduh dari rilis GitHub resmi, dicek keutuhannya, lalu dipasang sendiri tanpa jendela installer. Hanya muncul pemberitahuan *"Asisten FM27 sedang diperbarui"*, lalu Asisten terbuka lagi sendiri dan menampilkan apa yang baru. Data Anda tidak disentuh. Catatan proses: data\update.log.
- **Buka otomatis saat FM27 dijalankan:** pengawas kecil kini juga membuka Asisten (dan Teknik Oda) begitu Football Manager 27 dinyalakan, bukan hanya saat Teknik Oda dibuka.
- **Mentoring → Pasang ke FM:** tombol **▶ Pasang ke FM** di tiap usulan kelompok mentor membuat kelompok itu langsung di FM lewat Teknik Oda (sama seperti mengatur sendiri di Latihan → Mentoring). Daftar kelompok yang sedang ada di FM ikut ditampilkan, dan setiap pemasangan bisa dibatalkan.
- **Push Musiman (Sandbox):** pemain yang didaftarkan mendapat rencana +±10 CA tersebar sepanjang musim di atas perkembangan alami FM, diperbarui otomatis tiap musim dan makin kecil saat mendekati PA.
- **Perbaikan latihan lewat Teknik Oda:** jadwal sesi dikirim paling banyak 4 perubahan per permintaan (sesuai batas Oda), ID manajer save dipakai untuk semua perintah, dan bila latihan individu dipegang staf, Asisten memberi tahu cara mengubahnya di Staf → Tanggung Jawab.
- Pencocokan catatan Mode Karier lebih tepat untuk save saat manajer menganggur.

## 27.1.36 — 5 Des 2026
- **Baru — Bahasa Inggris / Indonesia:** tombol **ID | EN** di bilah atas, atau Pengaturan → Bahasa / Language. Seluruh antarmuka (menu, halaman, tooltip, pesan, Pusat Cheat, taktik, latihan, nama atribut/peran/trait FM) bisa ditampilkan dalam bahasa Inggris. Nama pemain, klub & manajer tidak diterjemahkan. Format tanggal ikut bahasa yang dipilih.

## 27.1.35 — 5 Des 2026
- **Baru — Fasilitas** (menu Klub): Fasilitas Latihan, Fasilitas Junior, Pelatihan Akademi & Rekrutmen Pemuda dibaca **langsung dari memori FM27** (hanya baca), dengan sebutan yang sama seperti layar Fasilitas FM, peringkat & rata-rata liga, **prioritas permintaan ke dewan**, terbaik di liga, dan tabel semua klub di liga (bisa diurutkan, klik klub untuk melihat fasilitasnya). Bisa melihat klub mana pun, juga saat menganggur.

## 27.1.34 — 5 Des 2026
- **Baru — Mentoring** (menu Tim): kelompok mentor yang disarankan (1 mentor + 2 anak didik, perkiraan dorongan kepribadian), daftar **⛔ jangan masukkan ke kelompok mentor** (berpengaruh besar tapi kepribadian buruk), pemain muda cadangan/U-21 yang layak **dinaikkan ke tim utama** agar bisa dimentori, mentor cadangan, **peta skuad** kepribadian × pengaruh, tabel Tekad/Profesionalisme/Ambisi/Kontroversi/Kepemimpinan, dan **🔎 cari mentor di klub lain** sesuai anggaran. Hanya saran, tidak menulis ke FM.
- **Perbaikan: manajer tanpa klub (menganggur)** tidak lagi tertahan di layar awal “Muat save”. Mode karier bisa dipilih saat menganggur dan ikut terbawa saat mendapat klub di save yang sama.
- **Perbaikan: usia pemain 0** saat manajer menganggur — usia kini dihitung dari tanggal lahir & tanggal game.

## 27.1.33 — 4 Des 2026
- **Mode Karier dipilih di awal:** saat Asisten dibuka, layar awal tampil lebih dulu — ① FM27 terdeteksi → ② save terbaca → ③ pilih Mode Karier (Legit / Hybrid / Sandbox). Fitur lain terkunci sampai mode dipilih; diperiksa otomatis tiap 5 detik.
- Save yang sudah punya mode → Asisten **langsung terbuka otomatis**. Ganti ke save baru tanpa mode → layar awal muncul lagi. Pengaturan tetap bisa dibuka dari layar awal.

## 27.1.32 — 4 Des 2026
- **Trait kini juga ada di tab Peran & Posisi** profil pemain: kartu 🎯 Posisi & Trait tampil di bawah Rating per Posisi & Peran Terbaik (selain di tab ✏️ Editor). Pilih posisi → *Isi trait yang cocok* → Terapkan ke FM27.

## 27.1.31 — 4 Des 2026
- **Menu samping ala Teknik Oda:** kartu klub (peringkat & poin) di atas, lalu Kantor · **Pertandingan** (Pertandingan berikutnya, Taktik, Latihan, Catatan pertandingan, Kalender) · **Tim** (Skuad, Medis, Kontrak, Akademi, Analisis) · **Transfer** (Pemanduan bakat, Basis data) · **Klub** (Musim, Klub, Staf) · Pusat Cheat & Pengaturan di bawah. Halaman sejenis tampil sebagai tab di atas halaman.
- **Baru — Kalender:** laga berikutnya, posisi liga, 5 laga terakhir, laga mendatang, hasil + pencetak gol, klasemen.
- **Baru — Catatan pertandingan:** laga terakhir dalam angka (xG, tembakan, penguasaan, umpan…), dari mana tembakan datang, yang baik / kurang, saran, ringkasan FM, grafik xG, pola berulang, tren 5/10/38/100 laga, catatan per laga, riwayat 100 laga.
- **Baru — Pertandingan berikutnya, Medis, Kontrak, Musim, Klub** dari data Teknik Oda & skuad.
- **Push CA→PA kini bertahap, tidak instan:** Halus 10% ±30 hari, Ringan 25% ±60 hari, Maks 50% ±120 hari game; CA naik sedikit demi sedikit tiap hari, atribut berkembang lewat latihan FM. Centang "Naikkan atribut juga" dihapus. Daftar push yang berjalan + tombol Batal.
- **Pusat Cheat dirapikan:** kelompok Pemain · Klub & Board · Kontrak & Transfer · Staf · Lainnya. Tab **Tim: Aksi Cepat** (kekompakan, hapus larangan/cedera/ketidakpuasan, kebahagiaan latihan, kondisi 100%, ubah semua moral). Dihapus dari tampilan: Manajer Disukai, Mode Comeback, Klub Terima Tawaran, Klub Superstar, Edit Atribut, Hancurkan Tim.
- **Saklar Atribut tanpa filter** (matikan attribute masking FM) dan **Hapus hutang** (saldo minus → 0).
- **Profil pemain → ✏️ Editor** (dulu ⚡ Cheat) dengan kartu baru **🎯 Posisi & Trait**: pilih posisi, *Isi trait yang cocok* sesuai atribut pemain, atur sendiri, terapkan ke FM.
- **Template Pemain baru:** kartu dengan CA/PA, bilah Teknik/Mental/Fisik, pasang langsung ke pemain; 8 template bawaan per posisi.
- **Profil → Peran & Posisi lebih ringkas** (satu baris per posisi, peran terbaik dalam kisi).
- **Notifikasi update:** Asisten memeriksa rilis baru di GitHub saat dibuka (dan tiap 6 jam) lalu menawarkan **Unduh Update**.
- Termasuk semua perubahan 27.1.30 (Taktik ala FM di Susunan Terbaik).

## 27.1.30 — 4 Des 2026
- **Baru — Taktik ala FM di Susunan Terbaik:** taktik rekomendasi (gaya paling cocok dengan skuad, mentalitas, formasi tanpa bola) dan tombol **➕ Taktik Baru** dengan alur seperti "Buat Taktik Baru" FM27 (gaya → formasi menguasai bola → formasi tanpa bola, lengkap dengan gambar bentuk bertahan). Tombol **🎓 Cara terapkan di FM** membuka tutorial 9 langkah bergambar seperti layar FM: daftar gaya, gambar formasi, mentalitas, lapangan berkode peran (menguasai & tanpa bola) beserta pemain, dan **semua kartu Instruksi Tim** (18 menguasai bola + 9 tanpa bola, termasuk yang default).
- **Push CA→PA pemain dibatasi maksimal 50%** per klik (tombol Cepat 75% & Instan 100% dihapus; server ikut membatasi). Push staf tidak berubah.

## 27.1.29 — 2 Des 2026
- **Susunan Terbaik → 📋 Cara pasang di FM:** formasi FM yang dipilih plus daftar posisi → peran → pemain, bisa disalin. Pemasangan otomatis lewat Teknik Oda belum bisa karena Oda belum menyertakan jalur tulis formasi/peran yang terverifikasi (diuji, ditolak `yol-dogrulanmadi`, taktik tidak berubah). Kode formasi/peran FM sudah dipetakan (`lib/taktikoda.js`) untuk saat Oda mendukungnya.

## 27.1.28 — 2 Des 2026
- **Baru — Terapkan jadwal harian ke FM (ala Teknik Oda)** di halaman Latihan: pilih *Minggu ini*, *Beberapa minggu*, *Setengah musim* atau *Semusim penuh*, lihat **Pratinjau** sesi yang akan diganti, lalu **Terapkan**. Ditulis lewat plugin Teknik Oda per slot; Oda menolak sendiri hari laga, minggu yang dikunci FM, dan slot yang berubah sejak dibaca. Ada **↩️ Batalkan terakhir**.
- **Baru — Push Latihan** (profil pemain & kartu Izin & Klausul): peran latihan sesuai posisi, fokus tambahan, dan intensitas tercepat ke PA, dipasang lewat Teknik Oda. Bukan cheat, tersedia di semua mode.
- **Baru — Skuad Bayangan** (menu Pasar): pilihan utama + target per posisi dengan profil Seimbang / Siap pakai / Masa depan, filter anggaran klub (dibaca dari FM), wonderkid, usia, dan peluang mau gabung; ⭐ langsung ke Target Transfer.
- **Baru — High CA weight & RCA** (tab Cheat profil): atribut kunci posisi ±1–5 dengan pratinjau, CA rekomendasi per posisi, dan opsi CA ikut rekomendasi.
- **Baru — Template Pemain** (menu Alat + tab Cheat profil): simpan atribut, tersembunyi, kaki, posisi, kepribadian, trait & CA/PA dari pemain mana pun; ekspor/impor berkas; preset *Perfect 20*; terapkan sebagian atau seluruhnya.
- Pembaca sakelar manajer kini melaporkan bit yang belum dikenal (persiapan opsi Registrasi & Nomor punggung kapan saja).

## 27.1.27 — 30 Nov 2026
- **Baru — Asisten FM27 punya jendela sendiri** (`nativeappAsisten FM27.exe`, mesin WebView2 bawaan Windows): ikon Asisten tampil di taskbar dan tetap ikon Asisten saat di-pin (dulu jendela Edge sehingga yang dipin ikon Edge). Shortcut Desktop & Start Menu kini membuka program ini; peluncur lama tetap bisa dipakai.
- **Push trait sesuai posisi** menggantikan *Hapus semua trait*: trait buruk dibuang, paket trait yang cocok dengan posisi terbaik & kaki pemain dipasang (maks 6), bisa dibatalkan di Riwayat.

## 27.1.26 — 30 Nov 2026
- **Baru — Mode Karier (dipilih sekali per save, seperti pengaturan awal karier FM):** 🏆 **Legit (Ironman)**: semua cheat terkunci; ⚖️ **Hybrid (Quality of Life)**: hanya cheat manajemen yang tidak mengubah performa tim (keuangan, kontrak, izin kerja, klausul, registrasi, minat bergabung, reputasi, board, atribut tanpa masking); 🔓 **Sandbox (Bebas)**: semua terbuka. Mode dikunci untuk save itu dan tidak bisa diganti. Pengaman pemain kesayangan (**Izin Kerja & Non-UE, Hapus Klausul Rilis, Hapus Trait**) tetap tersedia di semua mode. Youth intake & legenda otomatis hanya berjalan di Sandbox.
- **Baru — Kunci pensil editor FM (In-Game Editor):** di Legit & Hybrid panel editor FM tidak bisa dibuka (plugin Jembatan logika 1.9). Terbuka lagi di Sandbox.
- **Baru — Perkembangan Tanpa Cheat** (profil pemain, kolom **Puncak Realistis** di Scouting & Database, preset **🚀 Cepat ke PA** dan **⚠️ PA Menipu**): perkiraan CA puncak realistis dari usia, ruang tumbuh, kepribadian, kebugaran alami, rawan cedera, menit bermain dan klub, lengkap dengan penghambat, saran, dan skenario "kalau main rutin".
- **Baru — Pemahaman Taktik** (profil pemain klub Anda): pemahaman, buy-in, dan kecocokan peran dari layar Effectiveness FM, kecepatan belajar taktik, peran paling cocok, area taktik tim terlemah, dan sesi latihan FM yang perlu ditambah.
- **Lihat di PA lebih realistis:** proyeksi kini memakai rata-rata pemain nyata di posisi yang sama pada CA sekarang vs PA (kiper CA ±168 nyata tidak punya atribut 20), bukan lagi semua atribut dikali PA/CA.
- **Pasang ke FM (Program Mingguan) dikunci sementara:** dua kali membuat FM crash. Pilih program minggu langsung di FM sampai Asisten memakai jalur aman Teknik Oda.
- Plugin Jembatan logika 1.9: alat diagnostik `metode` / `rekam` untuk pengembangan.

## 27.1.25 — 27 Nov 2026
- **Perbaikan Program Mingguan (penyebab FM crash / layar kosong):** contoh perintah dari jadwal U21/U18 kini ditolak, hanya jadwal **Tim Utama** yang dipakai. Tanggal minggu latihan kini tepat (Senin). Plugin Jembatan logika 1.6 menulis setiap nilai sebagai salinan baru dan membatalkan pengiriman bila ada nilai lain yang ikut berubah. Sementara hanya satu minggu per kirim, dengan peringatan simpan game dulu.
- Installer kini selalu memperbarui plugin Jembatan bila sudah pernah dipasang.

## 27.1.24 — 27 Nov 2026
- **Baru — Program Mingguan FM27 (cara Toby):** FM27 memakai satu program latihan per minggu. Halaman Latihan → Tim Utama kini memilihkan program 6 minggu ke depan (Pramusim / Pemahaman Taktis / Campuran / Pengembangan) dari jumlah laga, fase pramusim, pemahaman taktik (TE Teknik Oda) dan cedera, lengkap dengan alasan dan dampak program dari FM. Tombol **Pasang ke FM** (semua minggu atau per minggu) memasangnya lewat plugin Jembatan. Pertama kali per sesi FM: pilih program satu minggu secara manual di FM, Asisten lanjut sendiri. *Belum teruji di FM: coba "Pasang minggu ini" pada satu minggu dulu.* Jadwal sesi harian lama dipindah ke bagian lipat.
- **Baru — pilihan tema:** klik tombol tema (kanan atas) untuk memilih mode Terang/Gelap dan 6 warna: Hijau Lapangan, Biru Stadion, Merah Derby, Emas Juara, Ungu Malam, Oranye Senja.
- Plugin Jembatan logika 1.5 (bisa mengatur tanggal minggu latihan).

## 27.1.23 — 27 Nov 2026
- **Panah ‹ › profil pemain tidak berpindah lagi:** kini selalu di ujung kiri baris tab. Tinggi header tetap untuk semua pemain (nama/klub panjang dipotong dengan …, tidak melipat).
- **Lihat di PA:** mematikan centang *Tetap aktif* langsung mengembalikan tampilan ke CA. Tombol Saat ini / Lihat di PA kini kontras di tema gelap.

## 27.1.22 — 27 Nov 2026
- **Baru — Lihat di PA** (profil pemain, tab Ringkasan & Analisis): seperti Genie Scout, atribut dan grafik menunjukkan perkiraan saat CA mencapai PA. Angka tambahan tampil di sebelah tiap atribut (+4), grafik menampilkan bentuk sekarang (hijau putus-putus) dan di PA (emas). Perkiraan memakai skala yang sama dengan cheat Set CA + atribut; hasil asli di FM bisa berbeda.
- **☑ Tetap aktif:** bila dicentang, pemain lain yang dibuka langsung tampil di PA. Pilihan disimpan.

## 27.1.21 — 27 Nov 2026
- **Mendukung Teknik Oda 1.1.1:** badge CA/PA di profil pemain FM kini menempel ke logo "T" Teknik Oda yang baru (strip tombol profil 1.1+). Di skin FMU strip itu menyusut jadi logo saja. Tombol Compare lama (Teknik Oda 1.0.x) tetap dikenali. Data pemain, staf, kantor, latihan dan plugin Jembatan sudah dicek dengan 1.1.1 tanpa perubahan.

## 27.1.20 — 25 Nov 2026
- **Latihan → Metode Optimal** (bawaan; bisa kembali ke Klasik): jadwal dari Zergos v3 dan studi Fm-Match-Lab 24b, rotasi 5 minggu, menyesuaikan jadwal laga. Fokus individu: Kecepatan, lalu Daya Tahan/Ketahanan. Panduan 8 langkah di halaman Latihan. Jadwal junior mengikuti data 66 uji setahun.
- **Baru — Laporan Pemandu:** rekomendasi pemandu bakat dengan Pilih semua dan **Tugaskan DoF negosiasi transfer** (memakai perintah asli FM, tanpa contoh manual; butuh plugin Jembatan). *Pengiriman ke FM belum teruji — coba satu pemain dulu.*
- **Baru — Minat Bergabung** (Pusat Cheat → Kontrak & Transfer): saklar bawaan FM *Semua pemain tertarik*, *Tidak bisa dipecat*. Belum teruji di FM27.
- **Perbaikan "Manajer disukai":** gagal di klub baru karena objek manajer dicari lewat relasi pemain; kini langsung dari UID manajer.
- **Baru — ↩️ Kembalikan tim** (Pusat Cheat → Lawan → Hancurkan Tim): pulihkan klub/liga yang pernah dihancurkan, per tim atau semua, juga setelah save dimuat ulang.
- **Keuangan instan:** alamat keuangan disimpan, tidak memindai indeks lagi (16 dtk → <1 dtk). Indeks pemain dipindai lebih awal saat FM dibuka.
- **Mode Comeback** hanya bisa diaktifkan sebelum kick-off (FM mengunci kemampuan saat kick-off), lawan berikutnya terisi otomatis, tidak bisa menumpuk dua kali.
- **CA/PA di layar rekrutmen FM:** lapisan kini juga mengenali daftar tanpa kolom Posisi, dan dinyalakan ulang otomatis bila mati. *Baru diuji pada gambar, belum di layar rekrutmen FM.*

## 27.1.19 — 23 Nov 2026
- **Skuad → tampilan Per posisi:** kartu tiap posisi berisi pemain Inti/Pelapis, penilaian kebutuhan (Aman / Butuh pelapis / Butuh inti / Kosong), rekrutan baru bertanda BARU, dan pemain yang sedang ditawar. Pilih 📋 Tabel atau 🧩 Per posisi di kanan atas halaman Skuad.
- **Perbaikan izin kerja:** tombol lama *Work permit ON/OFF* ternyata tidak berpengaruh di FM27 (bit yang diubah memang sudah menyala di semua pemain). Diganti dengan **🛂 Lolos izin kerja & non-UE**: pemain diberi kewarganegaraan kedua sesuai negara *liga* klub Anda (Inggris untuk Premier League), sehingga tidak perlu izin kerja. Untuk izin yang sudah ditolak: terapkan, lalu ajukan banding di FM.
- **Baru — menu Tawaran Saya** (Pasar): semua pemain yang Anda tawar, dekati (bebas transfer) atau negosiasikan kontraknya di FM dirangkum **per posisi**, beserta status *Sudah bergabung / Kontrak disepakati / Negosiasi / Tawaran dikirim / Pindah ke klub lain* dan jumlah pemain skuad di posisi itu, sehingga terlihat posisi mana yang belum terisi. Setiap posisi juga menampilkan **skuad saat ini (Inti/Pelapis)** dan penilaian kebutuhan: *Aman*, *Butuh pelapis*, *Butuh pemain inti lebih bagus* (dibanding rata-rata 11 terbaik), atau *Kosong*. Dicatat otomatis lewat plugin Jembatan.
- **Perbaikan Keuangan Klub** (diuji langsung di layar Keuangan FM):
  - **Anggaran transfer** kini mengubah angka *Anggaran yang Tersedia* yang tampil di FM. Sebelumnya yang berubah anggaran awal musim, jadi di game seolah tidak berubah.
  - **Anggaran gaji** kini menambah anggaran. Sebelumnya cheat ini keliru menaikkan *pengeluaran* gaji, sehingga sisa anggaran malah makin minus.
  - Panel Keuangan di Asisten menampilkan *Pengeluaran gaji* dan sisa *Tersedia*, sama seperti FM.
  - **Editor keuangan baru (setara editor dalam-game FM):** ketik angka bebas (280jt, 1M, 500rb, -50jt) atau pilih cepat, lalu **Tetapkan** angka persis / **Tambah** / **Kurangi**. Rentang mengikuti editor FM: saldo & anggaran transfer (−£1 M) s/d £1 M, anggaran gaji £0 s/d £5 jt/mgg. Tombol baru **Cukupkan anggaran gaji** (pengeluaran + 10%).
  - Saldo sudah benar sejak awal. Layar Keuangan FM baru memperbarui angka setelah dibuka ulang (pindah tab lalu kembali).

## 27.1.18 — 23 Nov 2026
- **Latihan → Terapkan ke FM tidak lagi berhenti dengan error "FM belum punya contoh perintah".** Bila FM baru dibuka, Asisten menampilkan langkah singkat (ganti Fokus Tambahan satu pemain di FM), menunggu, lalu **melanjutkan sendiri** ke semua pemain begitu FM merekamnya.
- Perbaikan: hasil dari plugin Jembatan kadang terbaca kosong (berkas berisi karakter non-ASCII), sehingga jumlah pemain yang berhasil diterapkan bisa salah.
- Plugin Jembatan: logika 1.3 (dimuat otomatis tanpa menutup FM).

## 27.1.17 — 23 Nov 2026
- **Baru — angka CA/PA langsung di tabel pemain FM** (skuad, U20/U18, pemilihan tim, pencarian…). Angkanya ditempel rata kanan di ujung kolom Posisi. Asisten membaca nama di layar dengan OCR bawaan Windows (kolom.exe), termasuk nama singkat seperti "N. Noll". Saat layar pertandingan, pemeriksaan dijarangkan supaya FM tetap ringan.
- **Baru — 🇪🇺 Lolos aturan non-UE:** pemain diberi kewarganegaraan kedua sesuai negara liga klub Anda (mis. Italia untuk Serie A), jadi tidak lagi memakai slot non-UE / pemain asing. Tombolnya ada di Pusat Cheat → Izin & Klausul dan di profil pemain. Bisa dibatalkan di Riwayat.
- Tombol klausul rilis di profil pemain kini memakai nilai yang Anda pilih (mulai £1).

## 27.1.16 — 23 Nov 2026
- **Perbaikan: membuka Teknik Oda kini selalu ikut membuka Asisten**, juga bila Teknik Oda sudah berjalan di tray lalu dibuka lagi. Sebelumnya pembukaan ulang itu hanya berlangsung ±0,4 detik sehingga terlewat. Pengawas baru (pengawas.exe) hanya membuka Asisten bila jendelanya belum ada.
- Label **"Buka di FM manual"** tidak lagi muncul hanya karena FM sedang sibuk beberapa detik (sering terjadi di database besar). Arahkan kursor ke label untuk melihat alasannya.
- Database raksasa diuji ulang: 524 ribu pemain (dump 757 MB) terbaca tanpa error *"Cannot create a string longer than 0x1fffffe8"*. Bila error ini masih muncul, perbarui ke versi ini.

## 27.1.15 — 22 Nov 2026
- **Perbaikan penting — regen tiba-tiba PA 200:** Youth Intake otomatis bisa terbawa ke save lain dan, setelah game baru/save lain dimuat, menganggap *semua* regen sebagai "pemain intake" lalu menaikkan PA-nya.
  - Pengaturan youth intake kini terikat ke karier masing-masing (klub harus cocok).
  - Muat save lain / tanggal game mundur = daftar pemain dihitung ulang, tidak ada yang ditulis.
  - Ribuan "pemain baru" sekaligus dianggap pergantian save dan diabaikan.
  - Label kuning di header selama Youth Intake aktif, dan konfirmasi merah untuk cakupan di luar klub sendiri.
- **Baru — ⭐ Klub Superstar:** naikkan reputasi klub Anda (bisa dibatalkan) supaya pemain top mau bergabung walau klub Anda kecil.
- **Klub Menerima Tawaran:** nilai klausul rilis bisa dipilih mulai £1. Nilai yang dipilih dipakai juga di profil pemain dan Target Transfer.
- **Badge CA/PA di profil FM muncul lagi** di layar resolusi tinggi / skala Windows 125%+ (tombol Teknik Oda sebelumnya dianggap terlalu kecil).
- Ruang Manajer & Latihan: tidak lagi menampilkan data karier lama saat Anda menganggur / memulai game baru.

## 27.1.14 — 22 Nov 2026
- **Installer baru** (`Setup Asisten FM27.exe`):
  - Memasang ke `%LOCALAPPDATA%\Programs\Asisten FM27` (bisa diganti) dan membuat shortcut di Desktop + Start Menu.
  - Muncul di **Pengaturan Windows → Aplikasi** dan bisa di-uninstall dari sana.
  - **Memeriksa Node.js & Teknik Oda** saat dipasang. Bila belum ada, menawarkan membuka halaman unduhannya.
  - Pembaruan **tidak menghapus data** (riwayat cheat, target, daftar pantau per karier).
  - Opsional: pengawas Teknik Oda dan plugin Jembatan (eksperimental, untuk "Terapkan ke FM").
- Catatan perubahan bisa dibuka dari Asisten (klik nomor versi di menu samping).

## 27.1.13 — 22 Nov 2026
- **Perbaikan:** error *"Cannot create a string longer than 0x1fffffe8 characters"* pada database sangat besar (ratusan ribu pemain). Data kini dibaca bertahap.
- Asisten boleh memakai memori lebih besar (hingga 6 GB) untuk database raksasa.

## 27.1.12 — 22 Nov 2026
- **Latihan → Terapkan ke FM** (eksperimental, butuh plugin Jembatan):
  - Fokus Tambahan rekomendasi dipasang langsung ke FM, dari tab Individu maupun Tim Utama.
  - Jadwal mingguan tim masih menunggu rekaman jadwal custom.
- **"Buka di FM" kini langsung memindahkan layar ke FM.**
- **Pusat Cheat:** kelompok *Klub & Board* tampil pertama; *Kuatkan Pemain* dipindah ke belakang.
- **Pengaman cheat:** cakupan di luar klub sendiri (>300 orang) atau "Semua sekaligus" meminta konfirmasi kedua berwarna merah yang tidak bisa disetujui dengan Enter.
- **Mode Comeback** kini hanya untuk satu laga: otomatis dikembalikan begitu tanggal game berganti.
- Badge CA/PA di profil FM tidak macet lagi setelah FM ditutup-buka.

## 27.1.11 — 21 Nov 2026
- **Latihan → Tim Junior:**
  - Jadwal U-21 & U-18 yang memaksimalkan perkembangan.
  - Faktor perkembangan (pelatih muda, mentor, menit bermain).
  - Prioritas pemain muda yang paling cepat naik.
- **Latihan → Individu:**
  - Peran latihan, fokus tambahan dari atribut terlemah peran, dan intensitas (ganda/normal/setengah/istirahat).
  - Saran mentor, pinjaman, promosi tim.

## 27.1.10 — 21 Nov 2026
- **Data per karier:** target transfer, daftar pantau, centang latihan, dan youth intake tidak lagi terbawa ke game baru.
- **Latihan menyesuaikan 5 laga terakhir:**
  - Mode perbaikan saat banyak kalah, dengan fokus ke fase terlemah.
  - Beban dijaga saat tim sedang bagus.
- Pemain buatan FM yang namanya tak terbaca tampil sebagai "Regen tanpa nama".

## 27.1.9 — 21 Nov 2026
- **Menu samping datar** dengan kelompok berwarna (Hari Ini, Tim, Pasar, Klub, Alat) dan angka kecil.
- Filter Skuad memakai dropdown.
- **Staf lebih realistis:**
  - Reputasi (Lokal–Dunia) dan minat bergabung ala FM.
  - Manajer aktif enggan turun jabatan; staf klub besar enggan ke klub kecil.
- Tabel Standar Minimum di Panduan Rekrutmen muat di kartu.

## 27.1.8 — 21 Nov 2026
- Header ringkas satu baris: status normal digabung menjadi "Semua siap".
- Filter kelas staf berdiri sendiri (Elit tidak lagi memuat Kelas Dunia).
- Menu Pengaturan disembunyikan (lokasi file terdeteksi otomatis).

## 27.1.7 — 21 Nov 2026
- **Ruang Manajer:** halaman utama baru dengan lawan berikutnya, susunan taktik FM berwarna kondisi, kebugaran, laga terakhir, target musim, 3 tugas hari ini, dan "Tanya Asisten".

## 27.1.6 — 21 Nov 2026
- **Filter "Mau Gabung"** di Scouting: perkiraan pemain yang realistis mau pindah ke klub Anda.
- Perbaikan Cari Pemain yang "loading terus": sekarang muncul pesan penyebab dan tombol Coba lagi.
- Pengaturan tidak lagi memuat Cheat Table / Cheat Engine (tidak dipakai).

## 27.1.5 — 21 Nov 2026
- **Menu Latihan:**
  - Jadwal 7 hari × 3 sesi dari jadwal laga, kondisi skuad, laporan performa, dan taktik.
  - Audit jadwal FM, daftar tindakan per pemain, briefing, dan pelatih terbaik per area.
- Fitur "Board selalu setuju" dikunci (belum berfungsi).

## 27.1.4 — 21 Nov 2026
- Rilis pertama untuk dibagikan:
  - Scouting, database, susunan terbaik, akademi, transfer, staf.
  - Pusat Cheat, badge CA/PA di profil FM, deteksi update FM.
