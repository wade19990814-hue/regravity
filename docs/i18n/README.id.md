<div align="center">
  <h1><img src="../images/regravity.svg" width="100%" alt="Regravity · Google Antigravity · Windows x64"></h1>
  <p>Alat portabel untuk Windows bagi <strong>Google Antigravity</strong>: 18 paket terjemahan, metrik sesi &amp; kuota model, penggeser tingkat penalaran, bilah status mengambang, penggunaan sesi &amp; arsip sesi lokal, pergantian akun Google, serta model ChatGPT atau layanan kompatibel OpenAI. Jendela pengaturan mendukung 19 bahasa.</p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Latest_(Windows_x64)-087F68?style=for-the-badge" alt="Unduh rilis stabil untuk Windows x64"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-26344D?style=for-the-badge&logo=github" alt="Rilis di GitHub"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.40.0_tested-26344D?style=for-the-badge" alt="Diuji dengan Antigravity 2.40.0">
    <a href="../../LICENSE"><img src="https://img.shields.io/badge/License-MIT-26344D?style=for-the-badge" alt="Lisensi MIT"></a>
  </p>
  <p>
    <sub>
      <a href="./README.zh-CN.md">简体中文</a> · <a href="../../README.md">English</a> · <a href="./README.zh-Hant.md">繁體中文</a> · <a href="./README.ja.md">日本語</a> · <a href="./README.ko.md">한국어</a> · <a href="./README.de.md">Deutsch</a> · <a href="./README.es.md">Español</a> · <a href="./README.fr.md">Français</a> · <a href="./README.pt-BR.md">Português (Brasil)</a> · <a href="./README.ru.md">Русский</a> · <a href="./README.tr.md">Türkçe</a> · <a href="./README.vi.md">Tiếng Việt</a> · <a href="./README.it.md">Italiano</a> · <a href="./README.ar.md">العربية</a> · <strong>Bahasa Indonesia</strong> · <a href="./README.pl.md">Polski</a> · <a href="./README.cs.md">Čeština</a> · <a href="./README.hu.md">Magyar</a> · <a href="./README.bg.md">Български</a>
    </sub>
  </p>
</div>

## Fitur utama

- **18 paket terjemahan, tanpa mengganggu obrolan** — Menerjemahkan pengaturan, kontrol obrolan, menu model, menu asli, dan dialog keluar sambil membiarkan perintah serta percakapan Anda tetap utuh.
- **Metrik sesi & kuota model** *(opsional)* — Menambahkan indikator adaptif di samping pemilih model beserta panel detail penggunaan konteks, kecepatan streaming & keseluruhan, rasio hit cache, waktu hingga token pertama, dan waktu reset setempat.
- **Penggeser tingkat penalaran** *(opsional)* — Menyematkan penggeser kapsul langsung di dalam pemilih model untuk model yang mendukung pemilihan tingkat penalaran.
- **Bilah status mengambang** *(opsional)* — Menampilkan bilah ringkas yang selalu di atas saat Antigravity berada di latar belakang untuk percakapan yang sedang berjalan, menunggu persetujuan, selesai, dan mengalami kesalahan. Klik baris mana saja untuk langsung kembali ke obrolan tersebut, ciutkan menjadi pil mini, atau atur opasitas, posisi selalu di atas, tampilan saat aktif, dan suara notifikasi langsung dari bilah.
- **Pemulihan konteks setelah pemadatan** *(opsional)* — Mendaftarkan hook `PreInvocation` bawaan Antigravity untuk memulihkan tujuan utama dan konteks berkas aktif setelah pemadatan obrolan panjang (langsung berlaku tanpa menambal klien).
- **Penggunaan sesi & arsip sesi lokal** *(bawaan, baca-saja)* — Pantau total token, rasio hit cache, peta panas aktivitas, dan tren harian di **Penggunaan sesi**, atau cari teks penuh, kelompokkan per proyek, baca percakapan (dengan blok pemikiran yang dapat diciutkan dan penyembunyian alat sekali klik), tandai dengan catatan, ekspor Markdown, dan bersihkan obrolan lama ke Recycle Bin di **Sesi**.
- **Penyedia & model** *(opsional)* — Beralih antar akun Google dengan riwayat lokal bersama sambil melihat lencana paket langganan (`FREE` / `PRO` / `ULTRA`) dan sisa kuota tiap akun langsung di Regravity; gunakan model langganan ChatGPT (termasuk mode Cepat) atau layanan kustom kompatibel OpenAI di obrolan dan sebagai eksekutor Orchestrator.
- **Cek jaringan** *(bawaan, sesuai permintaan)* — Mendeteksi proxy sistem/env dan adaptor TUN, memeriksa keluaran IPv4/IPv6 dan konflik wilayah, menguji layanan AI (Google, Antigravity API, Gemini, ChatGPT, Claude, Grok, Meta AI, Perplexity, GitHub, dan layanan kustom) atau cek lengkap dengan streaming, plus tes kecepatan dan salin laporan disamarkan.
- **Modular & dapat dipulihkan persis seperti semula** — Setiap fitur bekerja secara independen termasuk dengan antarmuka bahasa Inggris bawaan. Tutup alat setelah diterapkan dan pulihkan versi resmi kapan saja dari cadangan bersih.

## Mulai menggunakan Regravity

Pilih bahasa jendela pengaturan di bagian kiri bawah bilah sisi; sakelar **Sembunyikan detail akun** tepat di atasnya menyamarkan informasi sensitif di seluruh tampilan untuk keperluan tangkapan layar, dan **Pengaturan** memungkinkan Anda mengganti **Tampilan** antara **Sistem**, **Terang**, dan **Gelap**.

1. Buka `regravity.exe`. Jika lokasi Antigravity salah, klik **Ubah lokasi** dan pilih folder yang berisi `Antigravity.exe`.
2. Di bagian **Bahasa**, pilih **Bahasa Indonesia** (atau tetap pilih **English** jika hanya ingin menggunakan fitur tambahan).
3. Buka **Fitur** di bilah sisi kiri untuk mengaktifkan **Metrik sesi**, **Penggeser tingkat penalaran**, **Bilah status mengambang**, atau **Pemulihan konteks setelah pemadatan**.
4. Simpan pekerjaan Anda, keluar dari Antigravity, lalu klik **Terapkan perubahan**. Setelah Antigravity terbuka kembali, Regravity boleh ditutup.

> [!WARNING]
> Menutup Antigravity secara paksa akan menghentikan sesi aktif. Perubahan yang belum disimpan bisa hilang.

<p align="center"><a href="../images/language-settings.webp"><img src="../images/language-settings.webp" width="580" alt="Jendela pengaturan"></a></p>

## Metrik sesi dan penggeser tingkat penalaran

Jika ruangnya cukup, indikator di samping pemilih model melebar untuk menampilkan kuota model aktif dan kecepatan streaming. Arahkan penunjuk ke indikator untuk melihat sisa kuota Google per kelompok model, lalu ke persentase untuk melihat waktu reset setempat. Setelah model dipanggil, setiap panel menampilkan penggunaan konteks, kecepatan streaming, kecepatan keseluruhan termasuk token penalaran, rasio hit cache, dan waktu hingga token pertama. Klik indikator untuk menyematkan atau menutup panel. Gunakan tombol di bagian atas panel untuk memilih **Otomatis** atau **Cincin saja**.

<p align="center"><a href="../images/session-quota-before-first-call.webp"><img src="../images/session-quota-before-first-call.webp" width="420" alt="Kuota model"></a></p>

Pada model yang mendukungnya, penggeser muncul di atas informasi penggunaan dalam menu model. Seret ke tingkat penalaran yang diinginkan lalu lepaskan. Bahasa panel dan penggeser mengikuti bahasa yang diterapkan ke Antigravity.

<p align="center"><a href="../images/thinking-effort-high.webp"><img src="../images/thinking-effort-high.webp" width="310" alt="Tingkat penalaran tinggi"></a> <a href="../images/thinking-effort-max.webp"><img src="../images/thinking-effort-max.webp" width="310" alt="Tingkat maksimum"></a></p>

## Pembaruan dan pemulihan

- Jika pembaruan Regravity mengubah terjemahan atau fitur tambahan, klik **Terapkan ulang** untuk menggunakan perubahan tersebut. Jika pembaruan Antigravity menghapus perubahan, periksa kompatibilitasnya lalu terapkan ulang. Perlu dicatat bahwa pergantian akun Google dan model eksternal mungkin sementara tidak tersedia pada versi Antigravity yang lebih baru hingga pembaruan Regravity yang sesuai dirilis — tunda pembaruan Antigravity jika Anda bergantung pada keduanya.
- Titik biru pada **Pengaturan** di bilah sisi kiri menandakan ada rilis baru; buka untuk membaca catatan rilis dan memperbarui langsung. Pemeriksaan otomatis dapat diaktifkan atau dinonaktifkan di **Pengaturan**, dan tombol **Periksa pembaruan** selalu tersedia secara manual. Jika pembaruan dari dalam aplikasi tidak tersedia, unduh [`regravity.exe`](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe), tutup Regravity, lalu ganti file aplikasi yang lama. Pengaturan Anda tetap tersimpan.
- Untuk memulihkan versi resmi asli, keluar dari Antigravity, buka **Pengaturan** di bilah sisi kiri, klik **Pulihkan versi asli**, lalu konfirmasi.

> Simpan cadangan `resources/app.asar.clean-backup` yang dibuat saat perubahan pertama kali diterapkan. Regravity membutuhkannya untuk memulihkan aplikasi asli.

### Bilah status mengambang

Aktifkan **Bilah status mengambang** di menu **Fitur** pada bilah sisi kiri lalu terapkan perubahan Anda:

- **Aktivitas latar belakang sekilas** — Saat Antigravity tidak difokuskan, jendela mengambang ringkas menampilkan daftar percakapan yang sedang berjalan, menunggu persetujuan, selesai, dan mengalami kesalahan dalam baris dua tingkat berisi ikon status, pengatur waktu berlalu, dan label ruang kerja. Klik baris mana saja untuk memulihkan Antigravity dan langsung melompat ke percakapan tersebut.
- **Pil mini ringkas, bersihkan & sembunyikan cerdas** — Ciutkan bilah menjadi pil mini ramping dengan jumlah per status, seret untuk memindahkan posisi (perubahan ukuran tetap tertambat ke tepi layar terdekat), lalu tutup baris yang sudah selesai satu per satu atau bersihkan semuanya sekaligus. Menutup bilah membuatnya tetap tersembunyi hingga ada percakapan lain yang membutuhkan persetujuan, selesai, atau gagal.
- **Laci pengaturan langsung** — Klik ikon roda gigi pada bilah untuk mengatur **Opasitas** (55%–100%, kembali ke 100% saat diarahkan ketika laci tertutup), **Selalu di atas**, **Tampilkan saat Antigravity aktif**, dan **Suara notifikasi**.

<p align="center">
  <a href="../images/floating-hud.webp">
    <img src="../images/floating-hud.webp" width="600" alt="Bilah status mengambang dalam mode terang dengan pil mini yang diciutkan dan mode gelap dengan laci pengaturan langsung">
  </a>
  <br>
  <sub>Bilah status mengambang dalam mode terang (kartu terbuka &amp; pil mini) dan mode gelap dengan laci pengaturan langsung terbuka.</sub>
</p>

### Pemulihan konteks setelah pemadatan

Mengaktifkan atau menonaktifkan **Pemulihan konteks setelah pemadatan** di Regravity langsung berlaku tanpa menekan **Terapkan perubahan** atau memulai ulang Antigravity:

- **Hook non-invasif & runtime otomatis** — Memilih runtime lokal yang tersedia dengan urutan `Node.js → Python 3 → PowerShell`, menulis skrip bantu, lalu menggabungkan entri `regravity-compact-rehydrate` (`PreInvocation`) ke `~/.gemini/config/hooks.json` tanpa mengganggu hook kustom lain. Mematikan sakelar akan menghapus entri dan skrip tersebut (**Pulihkan versi asli** hanya memulihkan arsip klien dan tidak mengubah `hooks.json`).
- **Hanya berjalan sekali per pemadatan baru** — Giliran normal langsung mengembalikan `{}` dengan beban minimal. Hanya saat peristiwa pemadatan baru muncul di transkrip percakapan, hook menyisipkan ringkasan singkat sekali saja (permintaan awal dan beberapa permintaan terbaru, berkas yang baru diubah dan dibaca, serta tindakan utama terbaru), sambil melewati pemadatan lama sebelum fitur diaktifkan.
- **Penyamaran rahasia & opsional** — Kredensial umum (seperti token Bearer, kunci API, dan kunci privat) otomatis disamarkan sebelum disisipkan dan ukuran keluaran dibatasi (bawaan 16 KB). Biarkan nonaktif jika pemadatan bawaan sudah cukup stabil; aktifkan jika obrolan panjang sering melupakan batasan awal atau mencari ulang berkas yang baru diedit.

### Penyedia dan model

> [!IMPORTANT]
> **Pergantian akun Google** dan **integrasi model eksternal** memerlukan build Antigravity yang telah terverifikasi (saat ini **2.40.0** di Windows x64). Setelah pembaruan Antigravity baru, kedua fitur ini mungkin sementara tidak tersedia hingga rilis Regravity yang sesuai hadir (terjemahan dan fitur tambahan lain umumnya tidak terpengaruh). Jika Anda bergantung pada keduanya, tunda pembaruan Antigravity hingga Regravity mendukung versi baru tersebut.

Buka **Akun Google** atau **Penyedia dan model** di bilah sisi kiri Regravity dan aktifkan untuk Antigravity 2.40.0 di Windows x64:

- **Akun Google & langganan ChatGPT** — Masuk ke Google di Antigravity, lalu pilih **Simpan akun saat ini** di Regravity. Untuk menambahkan akun Google lain, pilih **Tambah akun Google** untuk mencadangkan akun saat ini dan memulai ulang Antigravity ke layar masuk, lalu masuk di sana; Regravity otomatis menyimpan akun baru. Akun tersimpan menampilkan lencana paket langganan (`FREE`, `PRO`, `ULTRA`) serta sisa kuota per kelompok model beserta waktu resetnya agar Anda dapat memeriksa ketersediaan sebelum mengklik **Beralih dan mulai ulang**. Untuk ChatGPT, masuk melalui peramban bawaan atau salin tautan ke peramban lain di komputer ini; semua akun Google berbagi proyek dan riwayat percakapan lokal. Pilih model ChatGPT di **Model** dan terapkan sekali untuk beralih di obrolan. Dengan akses Orchestrator di akun Google, aktifkan opsi eksekutor Orchestrator agar Neon merencanakan dan GPT mengeksekusi.
- **Layanan khusus kompatibel OpenAI** — Di **Penyedia → Layanan kustom**, masukkan nama dan URL dasar API, serta kunci API jika layanan memerlukan autentikasi (biarkan kosong untuk layanan tanpa autentikasi), lalu pilih **Chat Completions** (bawaan) atau **Responses** (gateway lokal seperti Magpie dapat memakai `http://127.0.0.1:3425/v1`). Ambil daftar atau tambah ID model, pilih beberapa model, klik **Uji yang dipilih** untuk menguji obrolan dan pemanggilan alat secara massal lalu terapkan sekali; di **Pengaturan model** Anda dapat mengedit nama tampilan, menguji satu model, atau mengatur jendela konteks (bawaan 8.192 token). Dengan akses Orchestrator, Anda juga dapat mengaktifkan model layanan kustom sebagai eksekutor secara terpisah dan memastikan jendela konteks di **Pengaturan model**.
- **Sakelar terpisah, mode Cepat & privasi** — ChatGPT dan tiap layanan khusus memiliki sakelar terpisah. Layanan baru dimulai dalam keadaan nonaktif dan ditandai tertunda setelah model pertamanya dipilih; klik **Terapkan dan mulai ulang** untuk mengaktifkan, atau **Batalkan perubahan** untuk membuang perubahan tertunda. Menonaktifkannya menyembunyikan model sambil menyimpan akun, kunci, pilihan, dan pengaturan eksekutor Orchestrator. Untuk model ChatGPT yang mendukung, klik ikon petir di samping nama untuk beralih **mode Cepat** (memakai lebih banyak kuota langganan; disimpan per akun dan model, terpisah dari tingkat penalaran). Gunakan **Sembunyikan detail akun** di bagian bawah bilah sisi kiri untuk menyamarkan jalur instalasi, akun, URL layanan, penggunaan sesi, sesi, dan log di seluruh aplikasi.
- **Pengiriman data, pergantian akun & pembersihan** — Saat memakai model langganan atau layanan khusus, riwayat obrolan, kode terkait, dan hasil alat dikirim ke OpenAI atau endpoint pilihan memakai akun/kunci masing-masing. Mengganti akun ChatGPT meminta konfirmasi dan berlaku tanpa memulai ulang (hasil alat yang sedang berjalan tetap kembali ke akun peminta), sedangkan mengganti akun Google menggunakan **Beralih dan mulai ulang**. Menonaktifkan atau memulihkan tetap menyimpan entri lokal: hapus ChatGPT di Regravity untuk memutus. Menghapus akun Google tersimpan akan menghapus salinan lokal di Regravity; keluar di Antigravity untuk mengakhiri sesi Google saat ini.

<p align="center">
  <a href="../images/google-accounts.webp"><img src="../images/google-accounts.webp" width="580" alt="Daftar akun Google tersimpan dengan lencana paket ULTRA, PRO, dan FREE serta bilah kuota per kelompok model"></a>
  <br>
  <sub>Akun Google tersimpan dengan lencana tingkat langganan dan ringkasan kuota per kelompok model (penyamaran privasi aktif).</sub>
</p>

<p align="center">
  <a href="../images/providers.webp"><img src="../images/providers.webp" width="49%" alt="Sakelar penyedia dengan detail akun disembunyikan"></a>
  <a href="../images/model-selection.webp"><img src="../images/model-selection-preview.webp" width="49%" alt="Memilih beberapa model untuk obrolan"></a>
</p>

<table>
  <tr>
    <td width="35%" valign="top">
      <p align="center">
        <a href="../images/chat-model-menu.webp"><img src="../images/chat-model-menu.webp" width="305" alt="Pemilih model obrolan dan penggeser tingkat penalaran"></a><br>
        <sub>Pemilih model obrolan dan penggeser tingkat penalaran</sub>
      </p>
    </td>
    <td width="65%" valign="middle">
      <p align="center">
        <a href="../images/chat-fast-mode.webp"><img src="../images/chat-fast-mode.webp" width="360" alt="Keterangan mode cepat GPT-6.2 Sol menunjukkan kecepatan 2× dan pemakaian kuota lebih tinggi"></a><br>
        <sub>Keterangan mode cepat GPT-6.2 Sol menunjukkan kecepatan 2× dan pemakaian kuota lebih tinggi</sub>
      </p>
      <p align="center">
        <a href="../images/orchestrator-models.webp"><img src="../images/orchestrator-models.webp" width="570" alt="Pengaturan Orchestrator: Gemini 4 Neon merencanakan, GPT-6.2 Sol menjalankan tugas"></a><br>
        <sub>Pengaturan Orchestrator: Gemini 4 Neon merencanakan, GPT-6.2 Sol menjalankan tugas</sub>
      </p>
    </td>
  </tr>
</table>

### Penggunaan sesi & arsip sesi lokal

Kedua tampilan ini tersedia langsung di dalam Regravity dan membaca data Antigravity lokal dalam mode baca-saja — tanpa perlu menambal klien atau memulai ulang:

- **Penggunaan sesi** — Memindai basis data percakapan lokal untuk meringkas total token, rasio hit cache, peta panas aktivitas, tren harian, serta perincian menurut model dan ruang kerja.
- **Sesi** — Pencarian teks penuh di judul, pesan, dan kode; penyaringan ruang kerja dan pengurutan (terbaru, terlama, dikelompokkan per proyek, ukuran, jumlah pesan); pembaca percakapan dengan blok pemikiran yang dapat diciutkan, langkah alat berurutan yang diringkas, dan sakelar **Tampilkan alat** (juga berlaku saat menyalin atau mengekspor `.md`); marka buku per pesan maupun seluruh sesi beserta catatan yang dapat dicari; serta pembersihan tunggal atau massal ke Recycle Bin Windows.

<p align="center">
  <a href="../images/session-usage.webp"><img src="../images/session-usage.webp" width="49%" alt="Dasbor penggunaan sesi dengan ringkasan token, peta panas aktivitas, dan tren harian"></a>
  <a href="../images/sessions-archive.webp"><img src="../images/sessions-archive.webp" width="49%" alt="Arsip sesi lokal dalam mode gelap dengan marka buku, blok pemikiran, dan sakelar tampilkan alat"></a>
  <br>
  <sub>Dasbor penggunaan sesi (mode terang) dan pembaca arsip sesi lokal (mode gelap).</sub>
</p>

## PowerShell

Jalankan perintah berikut dari folder `regravity.exe`.

Perintah untuk mengaktifkan atau menonaktifkan penyedia juga mengubah bahasa antarmuka Antigravity menjadi bahasa Inggris. Untuk tetap menggunakan bahasa Indonesia, ganti `en` dengan `id`.

```powershell
.\regravity.exe locales
.\regravity.exe apply --locale id
.\regravity.exe apply --locale en --session-metrics
.\regravity.exe apply --locale en --effort-slider
.\regravity.exe apply --locale en --floating-hud
.\regravity.exe apply --locale en --account-models
.\regravity.exe apply --locale en --account-models=false
.\regravity.exe rehydrate --enable
.\regravity.exe rehydrate --disable
.\regravity.exe doctor
.\regravity.exe status
.\regravity.exe restore
.\regravity.exe --help
```

Untuk membangun aplikasi di Windows, gunakan PowerShell 7, Go 1.26.3+ dan Wails v2 CLI. Jalankan `.\build.ps1 -Target gui` di folder proyek. Hasilnya ada di `build/bin/regravity.exe`. Jika WebView2 belum terpasang, instal [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/en-us/microsoft-edge/webview2/#download) lalu buka kembali Regravity.

## Lisensi

Regravity adalah proyek komunitas independen tanpa afiliasi atau dukungan resmi dari Google maupun Antigravity. Google Antigravity dan merek dagangnya adalah milik pemilik masing-masing. Alat ini ditujukan untuk penggunaan pribadi dan pendidikan sesuai dengan ketentuan perangkat lunak yang digunakan.

[Lisensi MIT](../../LICENSE)
