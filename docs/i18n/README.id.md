<div align="center">
  <h1><img src="../images/regravity.svg" width="100%" alt="Regravity · Google Antigravity · Windows x64"></h1>
  <p><em>Antigravity melesat; Regravity membawanya kembali ke bahasa dan kendali Anda.</em></p>
  <p>Paket peningkatan untuk <strong>Google Antigravity</strong>: alat desktop Windows untuk 18 terjemahan antarmuka, kuota inline, penggeser tingkat penalaran, bilah status mengambang, ganti akun, dan model eksternal/routing — plus plugin lintas platform tanpa patch untuk Sesi, Penggunaan, Uji jaringan, dan pagar pengaman.</p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Latest_(Windows_x64)-087F68?style=for-the-badge" alt="Unduh Regravity terbaru untuk Windows x64"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-26344D?style=for-the-badge&logo=github" alt="Rilis GitHub"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.41.1_tested-26344D?style=for-the-badge" alt="Diuji dengan Antigravity App 2.41.1">
    <a href="../../LICENSE"><img src="https://img.shields.io/badge/License-MIT-26344D?style=for-the-badge" alt="Lisensi MIT"></a>
  </p>
  <p>
    <sub>
      <a href="./README.zh-CN.md">简体中文</a> · <a href="../../README.md">English</a> · <a href="./README.zh-Hant.md">繁體中文</a> · <a href="./README.ja.md">日本語</a> · <a href="./README.ko.md">한국어</a> · <a href="./README.de.md">Deutsch</a> · <a href="./README.es.md">Español</a> · <a href="./README.fr.md">Français</a> · <a href="./README.pt-BR.md">Português (Brasil)</a> · <a href="./README.ru.md">Русский</a> · <a href="./README.tr.md">Türkçe</a> · <a href="./README.vi.md">Tiếng Việt</a> · <a href="./README.it.md">Italiano</a> · <a href="./README.ar.md">العربية</a> · <strong>Bahasa Indonesia</strong> · <a href="./README.pl.md">Polski</a> · <a href="./README.cs.md">Čeština</a> · <a href="./README.hu.md">Magyar</a> · <a href="./README.bg.md">Български</a>
    </sub>
  </p>
</div>

[Mulai cepat](#mulai-cepat) · [Kontrol obrolan](#kontrol-obrolan) · [Akun dan model](#akun-dan-model) · [Sesi dan jaringan](#sesi-dan-jaringan) · [Plugin](#plugin-antigravity) · [Pembaruan dan pemulihan](#pembaruan-dan-pemulihan) · [CLI](#powershell)

<p align="center">
  <a href="../images/chat-model-menu.webp"><img src="../images/chat-model-menu.webp" width="34%" alt="Pemilih model obrolan dan penggeser tingkat penalaran"></a>
  <a href="../images/session-quota-before-first-call.webp"><img src="../images/session-quota-before-first-call.webp" width="36%" alt="Panel metrik sesi dan sisa kuota model terbuka di atas cincin di samping pemilih model"></a>
</p>

<p align="center"><sub>Pemilih model obrolan dan penggeser tingkat penalaran · Metrik sesi dan kuota model</sub></p>

## Mulai cepat

> [!TIP]
> **Dua cara menggunakan Regravity (terpisah atau bersamaan tanpa bentrok):**
> - **Alat desktop `regravity.exe` (Windows x64, di bawah)** — menerapkan peningkatan tingkat klien sekali jalan (18 terjemahan antarmuka, cincin kuota di obrolan, penggeser penalaran, bilah status mengambang, ganti akun Google, serta model eksternal & perutean), lengkap dengan tampilan sesi dan jaringan mandiri. Tutup `regravity.exe` setelah diterapkan.
> - **[Plugin Regravity](#plugin-antigravity) (Windows / macOS / Linux, Antigravity 2.39+)** — plugin tanpa tambalan yang berjalan langsung di bilah sisi dan panel samping Antigravity (Sesi, Penggunaan & kesehatan cache, Cek jaringan & kecepatan, alat Agen, pengingat pascapemadatan, serta pelindung keamanan); tetap aktif melewati pembaruan klien.

[Unduh regravity.exe](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe) untuk **Windows x64** dan jalankan langsung tanpa instalasi. Jendela pengaturan mendukung 19 bahasa yang dapat diganti di kiri bawah.

1. **Periksa folder.** Gunakan **Ubah lokasi** untuk memilih folder tempat `Antigravity.exe` berada jika diperlukan.
2. **Pilih pengaturan Anda.** Pilih salah satu dari 18 terjemahan di bagian **Bahasa**, atau tetap gunakan bahasa Inggris. Di bagian **Fitur**, aktifkan hanya kontrol yang Anda inginkan. Terjemahan tidak mengubah perintah maupun riwayat obrolan.
3. **Simpan pekerjaan Anda** dan keluar dari Antigravity. Klik **Terapkan perubahan**. Setelah Antigravity terbuka kembali, Regravity dapat ditutup.

> [!WARNING]
> Jika Antigravity masih berjalan di baki sistem (system tray), keluar dari sana terlebih dahulu. **Paksa keluar dan coba lagi** dapat memutus sesi aktif dan menghilangkan perubahan yang belum disimpan.

<p align="center">
  <a href="../images/language-settings.webp"><img src="../images/language-settings.webp" width="63%" alt="Jendela pengaturan Regravity menampilkan Antigravity v2.40.0, navigasi bilah sisi, dan bahasa Mandarin Sederhana terpilih"></a>
</p>

<p align="center"><sub>Pengaturan pada Antigravity 2.40.0</sub></p>

## Kontrol obrolan

| Aktifkan di Fitur | Cara menggunakan |
| --- | --- |
| **Metrik sesi** | Arahkan kursor ke cincin di samping pemilih model untuk melihat kuota 5 jam dan mingguan beserta waktu reset. Setelah pemanggilan, periksa pemakaian konteks, kecepatan, rasio hit cache, dan waktu hingga token pertama. |
| **Penggeser tingkat penalaran** | Buka menu model, seret ke tingkat yang didukung, lalu lepaskan untuk menerapkan. |
| **Bilah status mengambang** | Pantau obrolan latar belakang, lihat permintaan persetujuan, dan klik baris untuk kembali ke percakapan terkait. Ciutkan bilah atau atur opasitas serta suara di lacinya. |
| **Pengingat pascapemadatan** | Setelah obrolan panjang dipadatkan, pemanggilan berikutnya mendapat ringkasan satu kali berisi permintaan, langkah aktif, galat terbaru, berkas terkait, dan status Git yang tersedia. |

Tiga kontrol pertama menambal `app.asar` saat Anda mengklik **Terapkan perubahan**. **Pengingat pascapemadatan** berlaku seketika tanpa mulai ulang: mendaftarkan hook `PreInvocation` di `~/.gemini/config/hooks.json` (menggunakan Node.js, Python 3, atau PowerShell), menyaring rahasia umum, dan membatasi ringkasan hingga 16 KiB (biarkan mati jika tidak ingin menyertakan detail ruang kerja). Jika Anda juga memasang [Plugin Regravity](#plugin-antigravity), keduanya berbagi status sehingga tidak menyisipkan duplikat.

<a href="../images/floating-hud.webp"><img src="../images/floating-hud.webp" width="100%" alt="Bilah status mengambang dalam mode terang dengan pil mini ringkas dan mode gelap dengan laci pengaturan langsung"></a>

<p align="center">
  <a href="../images/thinking-effort-high.webp"><img src="../images/thinking-effort-high.webp" width="45%" alt="Pemilih model dengan tingkat penalaran diatur ke tinggi"></a>
  <a href="../images/thinking-effort-max.webp"><img src="../images/thinking-effort-max.webp" width="45%" alt="Pemilih model dengan tingkat penalaran diatur ke maksimum"></a>
</p>

<p align="center"><sub>Bandingkan tingkat penalaran tinggi dan maksimum</sub></p>

## Akun dan model

> [!IMPORTANT]
> Fitur penambal klien (terjemahan antarmuka, kontrol obrolan, pergantian akun Google, dan model eksternal) memerlukan build Antigravity terverifikasi (saat ini **2.41.1** di Windows x64). Tunda pembaruan klien jika Anda mengandalkan model eksternal atau ganti akun hingga rilis Regravity yang cocok tersedia; alat tanpa tambalan (Sesi, Penggunaan, Cek jaringan, Pengingat memori, dan [Plugin Regravity](#plugin-antigravity)) tetap berfungsi lintas pembaruan.

- **Akun Google**: Masuk di dalam Antigravity, lalu klik **Simpan akun saat ini** pada menu **Akun Google**. Gunakan **Tambah akun Google** untuk menambahkan akun lain dengan proyek dan riwayat lokal bersama, periksa paket `FREE`/`PRO`/`ULTRA` beserta kuota, dan beralih melalui **Beralih dan mulai ulang**.
- **ChatGPT & layanan kustom**: Di **Penyedia dan model**, masuk ke ChatGPT, klik **Pindai lokal** (`扫描本机`) untuk mendeteksi server lokal, atau tambahkan layanan kustom (**Chat Completions**, **Responses**, atau **Anthropic Messages**). Pilih model, uji massal dengan **Uji yang dipilih**, nyalakan **Fast mode**, dan aktifkan Orchestrator secara opsional.
- **Perutean model**: Di **Perutean model** (`模型调度`), **fallback otomatis obrolan utama** (saat 429/kuota habis/5xx, dengan rotasi akun ChatGPT opsional, rantai per model, dan jeda) serta **perutean hemat subtugas** (subagen riset baca-saja dan judul/ringkasan latar belakang, dengan tingkat penalaran tersendiri serta kembali otomatis ke model asli) bekerja secara terpisah.
- **Privasi & pembersihan**: Setiap penyedia memiliki sakelar independen; menonaktifkannya tetap menyimpan kunci dan pilihan model. **Sembunyikan detail akun** menyamarkan jalur, akun, URL, alamat IP, dan log di seluruh aplikasi.

<p align="center">
  <a href="../images/google-accounts.webp"><img src="../images/google-accounts.webp" width="49%" alt="Akun Google tersimpan dengan lencana ULTRA, PRO, dan FREE serta cincin kuota per grup model"></a>
  <a href="../images/providers.webp"><img src="../images/providers.webp" width="49%" alt="Sakelar penyedia dan pemilihan model sebaris dengan detail akun disembunyikan"></a>
</p>

<table>
  <tr>
    <td width="40%" valign="middle">
      <p align="center">
        <a href="../images/chat-fast-mode.webp"><img src="../images/chat-fast-mode.webp" width="360" alt="Keterangan mode cepat untuk GPT-6.2 Sol: kecepatan 2× dan pemakaian lebih tinggi"></a><br>
        <sub>Keterangan mode cepat untuk GPT-6.2 Sol: kecepatan 2× dan pemakaian lebih tinggi</sub>
      </p>
    </td>
    <td width="60%" valign="middle">
      <p align="center">
        <a href="../images/orchestrator-models.webp"><img src="../images/orchestrator-models.webp" width="570" alt="Pengaturan Orchestrator: Gemini 4 Neon merencanakan dan GPT-6.2 Sol mengeksekusi"></a><br>
        <sub>Pengaturan Orchestrator: Gemini 4 Neon merencanakan dan GPT-6.2 Sol mengeksekusi</sub>
      </p>
    </td>
  </tr>
</table>

## Sesi dan jaringan

Alat baca-saja ini bekerja langsung di jendela `regravity.exe` tanpa menambal Antigravity — atau secara bawaan di dalam Antigravity melalui [Plugin Regravity](#plugin-antigravity).

- **Penggunaan sesi** menampilkan total token, rasio hit cache, aktivitas harian, dan pemakaian per model. Saring obrolan terbaru berdasarkan ruang kerja atau kata kunci.
- **Sesi** mencari riwayat lokal. Baca Markdown, ciutkan blok pemikiran dan pemanggilan alat, tandai dengan catatan, ekspor ke Markdown, atau pindahkan sesi lama ke Recycle Bin.
- **Cek jaringan** membandingkan pengaturan proxy serta wilayah IPv4/IPv6. Jalankan pemeriksaan layanan AI atau sertakan situs streaming, ukur kecepatan dan jitter, lalu salin laporan yang telah disamarkan.

<p align="center">
  <a href="../images/session-usage.webp"><img src="../images/session-usage.webp" width="49%" alt="Dasbor penggunaan sesi dengan ringkasan token, peta panas aktivitas, dan tren harian"></a>
  <a href="../images/sessions-archive.webp"><img src="../images/sessions-archive.webp" width="49%" alt="Arsip sesi lokal dalam mode gelap dengan markah, blok pemikiran, dan sakelar pemanggilan alat"></a>
</p>

<p align="center">
  <a href="../images/network-check.webp"><img src="../images/network-check.webp" width="58%" alt="Cek jaringan menampilkan proxy dan wilayah keluar IPv4/IPv6 tersamarkan, uji kecepatan, serta ketersediaan layanan AI"></a>
</p>

## Plugin Antigravity

Di **Windows, macOS, dan Linux** (**Antigravity 2.39+** dengan **Node.js 22.5+**), plugin tanpa tambalan di [`plugins/regravity`](../../plugins/regravity/README.md) berjalan langsung dari bilah sisi kiri atau panel samping (`+`) Antigravity tanpa mengubah `app.asar`:

- **Ruang kerja 4 tab & alat Agen**: Telusuri **Sesi** lokal (catatan markah, lampirkan pil serah-terima ke obrolan, ekspor `.md` ke `~/Downloads`), cek **Penggunaan & kesehatan cache**, jalankan **Cek jaringan & uji kecepatan Cloudflare**, atau minta langsung ke Agen di obrolan (`~115 token` saat siaga).
- **Hook instan**: Ubah sakelar **Pengingat pascapemadatan** (aktif bawaan), **Pengingat selesai tugas panjang**, serta **Konfirmasi perintah berbahaya / berkas sensitif** tanpa mulai ulang (`0 ms` beban saat mati).

**Instalasi atau pembaruan satu klik lewat Agen (tempel perintah ini ke obrolan Antigravity):**

```text
Tolong pasang (atau perbarui) plugin Regravity: pastikan Node.js 22.5+ terpasang, ambil hanya direktori plugins/regravity dari https://github.com/wadewu-ml/regravity ke folder plugin global Antigravity saya (~/.gemini/config/plugins/regravity di macOS/Linux, %USERPROFILE%\.gemini\config\plugins\regravity di Windows), bersihkan berkas sementara, dan jangan mengedit manual ~/.gemini/config/config.json. Pastikan plugin dan server regravity_studio siap, lalu berikan tautan [Regravity](customization://regravity).
```

Lihat **[Panduan Plugin Regravity](../../plugins/regravity/README.md)** untuk pemasangan manual dan perbandingan lengkap dengan `regravity.exe`.

## Pembaruan dan pemulihan

- **Perbarui** dari **Pengaturan** saat titik biru muncul, atau ganti langsung berkas aplikasinya. Buka kembali Regravity dan klik **Terapkan ulang** setelah pembaruan klien atau alat. Membuka jendela pengaturan juga menyegarkan pengingat pascapemadatan yang sedang aktif.
- **Pulihkan** dengan menyimpan pekerjaan Anda, keluar dari Antigravity, lalu memilih **Pengaturan → Pulihkan versi asli**. Biarkan `resources/app.asar.clean-backup` tetap di tempatnya. Untuk menghapus pengingat pascapemadatan, matikan secara terpisah di **Fitur**.

## PowerShell

Gunakan kode bahasa apa pun dari `.\regravity.exe locales` sebagai pengganti `en`.

| Tugas | Perintah |
| --- | --- |
| Tampilkan kode bahasa | `.\regravity.exe locales` |
| Terapkan bahasa Indonesia | `.\regravity.exe apply --locale id` |
| Terapkan metrik / penggeser / HUD | `.\regravity.exe apply --locale en --session-metrics --effort-slider --floating-hud` |
| Aktifkan / nonaktifkan penyedia | `.\regravity.exe apply --locale en --account-models` / `.\regravity.exe apply --locale en --account-models=false` |
| Pengingat pascapemadatan | `.\regravity.exe rehydrate --enable` / `.\regravity.exe rehydrate --disable` |
| Status / diagnostik / pulihkan | `.\regravity.exe status` / `doctor` / `restore` |

- **Bangun dari kode sumber** (Windows, PowerShell 7, Go 1.26.3+, Wails v2 CLI): `.\build.ps1 -Target gui` → `build/bin/regravity.exe`.

## Pemecahan masalah

- **WebView2 tidak ditemukan saat dijalankan** — Instal [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/en-us/microsoft-edge/webview2/#download) lalu jalankan kembali `regravity.exe`.

---

## Penafian

1. Proyek ini tidak resmi dan dikelola oleh komunitas, serta tidak berafiliasi dengan, didukung oleh, atau diizinkan oleh Google maupun Antigravity.
2. Google Antigravity dan merek dagang terkait adalah milik masing-masing pemiliknya.
3. Alat ini disediakan untuk penggunaan pribadi dan pendidikan. Pastikan Anda mematuhi ketentuan layanan perangkat lunak yang berlaku.

[Lisensi MIT](../../LICENSE) · [Kredit terjemahan dan lisensi](../../assets/patches/TRANSLATION-NOTICES.txt)
