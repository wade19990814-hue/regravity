<div align="center">
  <img src="../../frontend/dist/appicon.png" width="68" height="68" alt="Ikon Regravity">
  <h1>Regravity</h1>
  <p>Alat portabel untuk Windows bagi <strong>Google Antigravity</strong>: 18 paket terjemahan, metrik sesi &amp; kuota model, penggeser tingkat penalaran, pergantian akun Google, serta model ChatGPT atau layanan kompatibel OpenAI. Jendela pengaturan mendukung 19 bahasa.</p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Latest_(Windows_x64)-0F9D58?style=flat&logo=windows&logoColor=white" alt="Unduh rilis stabil untuk Windows x64"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-18181B?style=flat&logo=github" alt="Rilis di GitHub"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.37.0_tested-18181B?style=flat" alt="Diuji dengan Antigravity 2.37.0">
    <a href="../../LICENSE"><img src="https://img.shields.io/badge/License-MIT-18181B?style=flat" alt="Lisensi MIT"></a>
  </p>
  <p>
    <sub>
      <a href="./README.zh-CN.md">简体中文</a> · <a href="../../README.md">English</a> · <a href="./README.zh-Hant.md">繁體中文</a> · <a href="./README.ja.md">日本語</a> · <a href="./README.ko.md">한국어</a> · <a href="./README.de.md">Deutsch</a> · <a href="./README.es.md">Español</a> · <a href="./README.fr.md">Français</a> · <a href="./README.pt-BR.md">Português (Brasil)</a> · <a href="./README.ru.md">Русский</a> · <a href="./README.tr.md">Türkçe</a> · <a href="./README.vi.md">Tiếng Việt</a> · <a href="./README.it.md">Italiano</a> · <a href="./README.ar.md">العربية</a> · <strong>Bahasa Indonesia</strong> · <a href="./README.pl.md">Polski</a> · <a href="./README.cs.md">Čeština</a> · <a href="./README.hu.md">Magyar</a> · <a href="./README.bg.md">Български</a>
    </sub>
  </p>
</div>

## Mulai menggunakan Regravity

1. Buka `regravity.exe`. Pilih **Bahasa Indonesia** di daftar bahasa di bagian atas untuk mengubah bahasa jendela pengaturan.
2. Jika lokasi Antigravity salah, klik **Ubah lokasi** dan pilih folder yang berisi `Antigravity.exe`. Di bagian **Bahasa Antigravity**, pilih **Bahasa Indonesia**. Aktifkan **Metrik sesi** dan **Penggeser tingkat penalaran** jika diperlukan.
3. Simpan pekerjaan Anda, keluar dari Antigravity, lalu klik **Terapkan perubahan**. Setelah Antigravity terbuka kembali, Regravity boleh ditutup.

> [!WARNING]
> Menutup Antigravity secara paksa akan menghentikan sesi aktif. Perubahan yang belum disimpan bisa hilang.

<p align="center"><a href="../images/language-settings.webp"><img src="../images/language-settings.webp" width="580" alt="Jendela pengaturan"></a></p>

## Metrik sesi dan penggeser tingkat penalaran

Jika ruangnya cukup, indikator di samping pemilih model melebar untuk menampilkan kuota model aktif dan kecepatan streaming. Arahkan penunjuk ke indikator untuk melihat sisa kuota Google per kelompok model, lalu ke persentase untuk melihat waktu reset setempat. Setelah model dipanggil, setiap panel menampilkan penggunaan konteks, kecepatan streaming, kecepatan keseluruhan termasuk token penalaran, rasio hit cache, dan waktu hingga token pertama. Klik indikator untuk menyematkan atau menutup panel. Gunakan tombol di bagian atas panel untuk memilih **Otomatis** atau **Cincin saja**.

<p align="center"><a href="../images/session-quota-before-first-call.webp"><img src="../images/session-quota-before-first-call.webp" width="420" alt="Kuota model"></a></p>

Pada model yang mendukungnya, penggeser muncul di atas informasi penggunaan dalam menu model. Seret ke tingkat penalaran yang diinginkan lalu lepaskan. Bahasa panel dan penggeser mengikuti bahasa yang diterapkan ke Antigravity.

<p align="center"><a href="../images/thinking-effort-high.webp"><img src="../images/thinking-effort-high.webp" width="310" alt="Tingkat penalaran tinggi"></a> <a href="../images/thinking-effort-max.webp"><img src="../images/thinking-effort-max.webp" width="310" alt="Tingkat maksimum"></a></p>

## Pembaruan dan pemulihan

- Jika pembaruan Regravity mengubah terjemahan atau fitur tambahan, klik **Terapkan ulang** untuk menggunakan perubahan tersebut. Jika pembaruan Antigravity menghapus perubahan, periksa kompatibilitasnya lalu terapkan ulang.
- Titik biru pada menu **···** menandakan ada pembaruan. Periksa pembaruan dari menu tersebut atau nonaktifkan pemeriksaan otomatis melalui **Tentang**. Jika pembaruan dari dalam aplikasi tidak tersedia, unduh [`regravity.exe`](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe), tutup Regravity, lalu ganti file aplikasi yang lama. Pengaturan Anda tetap tersimpan.
- Untuk memulihkan versi resmi asli, keluar dari Antigravity lalu pilih **··· → Pulihkan versi asli**.

> Simpan cadangan `resources/app.asar.clean-backup` yang dibuat saat perubahan pertama kali diterapkan. Regravity membutuhkannya untuk memulihkan aplikasi asli.

### Pemulihan konteks setelah pemadatan

Mengaktifkan atau menonaktifkan **Pemulihan konteks setelah pemadatan** di Regravity langsung berlaku tanpa menekan **Terapkan perubahan** atau memulai ulang Antigravity:

- **Hook non-invasif & runtime otomatis** — Memilih runtime lokal yang tersedia dengan urutan `Node.js → Python 3 → PowerShell`, menulis skrip bantu, lalu menggabungkan entri `regravity-compact-rehydrate` (`PreInvocation`) ke `~/.gemini/config/hooks.json` tanpa mengganggu hook kustom lain. Mematikan sakelar akan menghapus entri dan skrip tersebut (**Pulihkan versi asli** hanya memulihkan arsip klien dan tidak mengubah `hooks.json`).
- **Hanya berjalan sekali per pemadatan baru** — Giliran normal langsung mengembalikan `{}` dengan beban minimal. Hanya saat peristiwa pemadatan baru muncul di transkrip percakapan, hook menyisipkan ringkasan singkat sekali saja (permintaan awal dan beberapa permintaan terbaru, berkas yang baru diubah dan dibaca, serta tindakan utama terbaru), sambil melewati pemadatan lama sebelum fitur diaktifkan.
- **Penyamaran rahasia & opsional** — Kredensial umum (seperti token Bearer, kunci API, dan kunci privat) otomatis disamarkan sebelum disisipkan dan ukuran keluaran dibatasi (bawaan 16 KB). Biarkan nonaktif jika pemadatan bawaan sudah cukup stabil; aktifkan jika obrolan panjang sering melupakan batasan awal atau mencari ulang berkas yang baru diedit.

### Penyedia dan model

Buka **Penyedia dan model** di Regravity dan aktifkan untuk Antigravity 2.37.0 di Windows x64:

- **Akun Google & langganan ChatGPT** — Masuk ke Google di Antigravity, lalu pilih **Simpan akun saat ini** di Regravity. Pilih **Beralih dan mulai ulang** untuk memakai akun tersimpan. Untuk ChatGPT, masuk melalui peramban bawaan atau salin tautan ke peramban lain di komputer ini; semua akun Google berbagi proyek dan riwayat percakapan lokal. Pilih model ChatGPT di **Model** dan terapkan sekali untuk beralih di obrolan. Dengan akses Orchestrator di akun Google, aktifkan opsi eksekutor Orchestrator agar Neon merencanakan dan GPT mengeksekusi. Untuk menambahkan akun Google lain, pilih **Tambah akun Google** untuk mencadangkan akun saat ini dan memulai ulang Antigravity ke layar masuk, lalu masuk di sana. Regravity otomatis menyimpan akun baru.
- **Layanan khusus kompatibel OpenAI** — Di **Penyedia → Layanan kustom**, masukkan nama dan URL dasar API, serta kunci API jika layanan memerlukan autentikasi (biarkan kosong untuk layanan tanpa autentikasi), lalu pilih **Chat Completions** (bawaan) atau **Responses** (gateway lokal seperti Magpie dapat memakai `http://127.0.0.1:3425/v1`). Ambil daftar atau tambah ID model; di **Pengaturan model** Anda dapat menguji teks/alat atau mengatur jendela konteks (bawaan 8.192 token). Dengan akses Orchestrator, Anda juga dapat mengaktifkan model layanan kustom sebagai eksekutor secara terpisah dan memastikan jendela konteks di **Pengaturan model**.
- **Sakelar terpisah, mode Cepat & privasi** — ChatGPT dan tiap layanan khusus memiliki sakelar terpisah. Layanan baru dimulai dalam keadaan nonaktif dan ditandai tertunda setelah model pertamanya dipilih; klik **Terapkan dan mulai ulang** untuk mengaktifkan, atau **Batalkan perubahan** untuk membuang perubahan tertunda. Menonaktifkannya menyembunyikan model sambil menyimpan akun, kunci, pilihan, dan pengaturan eksekutor Orchestrator. Untuk model ChatGPT yang mendukung, klik ikon petir di samping nama untuk beralih **mode Cepat** (memakai lebih banyak kuota langganan; disimpan per akun dan model, terpisah dari tingkat penalaran). Opsi sembunyikan detail akun tersedia di bagian atas.
- **Pengiriman data, pergantian akun & pembersihan** — Saat memakai model langganan atau layanan khusus, riwayat obrolan, kode terkait, dan hasil alat dikirim ke OpenAI atau endpoint pilihan memakai akun/kunci masing-masing. Mengganti akun ChatGPT meminta konfirmasi dan berlaku tanpa memulai ulang (hasil alat yang sedang berjalan tetap kembali ke akun peminta), sedangkan mengganti akun Google menggunakan **Beralih dan mulai ulang**. Menonaktifkan atau memulihkan tetap menyimpan entri lokal: hapus ChatGPT di Regravity untuk memutus; akun Google bawaan tidak dapat dihapus — hanya profil Google tambahan yang tidak aktif yang dapat dihapus di Regravity setelah keluar di Antigravity dan berpindah ke profil lain.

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

## PowerShell

Jalankan perintah berikut dari folder `regravity.exe`.

Perintah untuk mengaktifkan atau menonaktifkan penyedia juga mengubah bahasa antarmuka Antigravity menjadi bahasa Inggris. Untuk tetap menggunakan bahasa Indonesia, ganti `en` dengan `id`.

```powershell
.\regravity.exe locales
.\regravity.exe apply --locale id
.\regravity.exe apply --locale en --session-metrics
.\regravity.exe apply --locale en --effort-slider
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
