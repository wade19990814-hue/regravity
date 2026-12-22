<div align="center">
  <h1><img src="../images/regravity.svg" width="100%" alt="Regravity · Google Antigravity"></h1>
  <p><strong>Ganti model di Google Antigravity, lanjutkan pekerjaan dari alat lain, dan bawa keputusan penting ke obrolan baru.</strong></p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Windows_x64-087F68?style=for-the-badge" alt="Unduh Regravity terbaru untuk Windows x64"></a>
    <a href="#plugin-antigravity"><img src="https://img.shields.io/badge/Plugin-Zero--Patch_(Win%2FmacOS%2FLinux)-1E66F5?style=for-the-badge" alt="Cross-platform zero-patch Antigravity plugin"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-26344D?style=for-the-badge&logo=github" alt="Rilis GitHub"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.42.0_tested-26344D?style=for-the-badge" alt="Diuji dengan Antigravity App 2.42.0">
    <a href="../../LICENSE"><img src="https://img.shields.io/badge/License-MIT-26344D?style=for-the-badge" alt="Lisensi MIT"></a>
  </p>
  <p>
    <sub>
      <a href="./README.zh-CN.md">简体中文</a> · <a href="../../README.md">English</a> · <a href="./README.zh-Hant.md">繁體中文</a> · <a href="./README.ja.md">日本語</a> · <a href="./README.ko.md">한국어</a> · <a href="./README.de.md">Deutsch</a> · <a href="./README.es.md">Español</a> · <a href="./README.fr.md">Français</a> · <a href="./README.pt-BR.md">Português (Brasil)</a> · <a href="./README.ru.md">Русский</a> · <a href="./README.tr.md">Türkçe</a> · <a href="./README.vi.md">Tiếng Việt</a> · <a href="./README.it.md">Italiano</a> · <a href="./README.ar.md">العربية</a> · <strong>Bahasa Indonesia</strong> · <a href="./README.pl.md">Polski</a> · <a href="./README.cs.md">Čeština</a> · <a href="./README.hu.md">Magyar</a> · <a href="./README.bg.md">Български</a>
    </sub>
  </p>
</div>

[Mulai cepat](#mulai-cepat) · [Kontrol obrolan](#kontrol-obrolan) · [Akun dan model](#akun-dan-model) · [Sesi dan jaringan](#sesi-dan-jaringan) · [Plugin](#plugin-antigravity) · [Pembaruan dan pemulihan](#pembaruan-dan-pemulihan)

<table>
  <tr>
    <td width="45%" align="center" valign="top">
      <strong><a href="#akun-dan-model">Pilih Gemini, ChatGPT, atau Claude</a></strong><br>
      <sub>Windows · regravity.exe</sub><br>
      <a href="../images/chat-model-menu.webp"><img src="../images/chat-model-menu.webp" width="100%" alt="Pemilih model obrolan dan penggeser tingkat penalaran"></a>
    </td>
    <td width="55%" align="center" valign="top">
      <strong><a href="#plugin-antigravity">Salin ringkasan Codex ke obrolan baru</a></strong><br>
      <sub>Plugin · Windows / macOS / Linux</sub><br>
      <a href="../images/handoff-en.webp"><img src="../images/handoff-en.webp" width="100%" alt="Salin ringkasan Codex ke obrolan baru"></a><br>
      <strong><a href="#kontrol-obrolan">Mulai obrolan hanya dengan konten yang disematkan</a></strong><br>
      <sub>Windows · regravity.exe</sub><br>
      <a href="../images/message-pins.webp"><img src="../images/message-pins.webp" width="100%" alt="Panel pin pesan di obrolan dengan sisipan Selalu/Berikutnya 1x, pin kustom, dan Obrolan baru dengan pin"></a>
    </td>
  </tr>
</table>

## Mulai cepat

Regravity tersedia dalam dua bentuk yang dapat digunakan secara terpisah maupun bersamaan:
- **[Plugin Antigravity](#plugin-antigravity) (Windows / macOS / Linux, Antigravity 2.39+)** — berjalan secara bawaan di dalam Antigravity tanpa menambal klien, sehingga tetap berfungsi melewati pembaruan.
- **`regravity.exe` (Windows x64)** — jendela pengaturan portabel untuk terjemahan antarmuka, overlay obrolan, pergantian akun Google, model eksternal, serta alat sesi dan jaringan bawaan. Tutup setelah pengaturan diterapkan.

[Unduh regravity.exe](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe) dan jalankan langsung (19 bahasa jendela pengaturan tersedia di menu kiri bawah):

1. **Konfirmasi folder instalasi.** Gunakan **Ubah lokasi** jika Antigravity terpasang di direktori kustom.
2. **Pilih bahasa dan fitur.** Pilih bahasa di bagian **Bahasa** (atau tetap gunakan bahasa Inggris) lalu aktifkan opsi yang diinginkan di bagian **Fitur**. Terjemahan hanya mencakup teks antarmuka dan tidak pernah menyentuh perintah maupun riwayat obrolan Anda.
3. **Keluar dari Antigravity dan terapkan.** Simpan pekerjaan Anda, keluar dari Antigravity sepenuhnya, lalu klik **Terapkan perubahan**. Setelah Antigravity terbuka kembali, Regravity dapat ditutup.

> [!WARNING]
> Jika Antigravity mengecil ke baki sistem (system tray) saat ditutup, keluar dari baki sistem terlebih dahulu. **Paksa keluar dan coba lagi** dapat memutus sesi aktif dan menghilangkan perubahan yang belum disimpan.

<p align="center">
  <a href="../images/language-settings.webp"><img src="../images/language-settings.webp" width="63%" alt="Jendela pengaturan Regravity menampilkan Antigravity v2.42.0, navigasi bilah sisi, dan bahasa Mandarin Sederhana terpilih"></a>
  <a href="../images/session-quota-before-first-call.webp"><img src="../images/session-quota-before-first-call.webp" width="35%" alt="Panel metrik sesi dan sisa kuota model terbuka di atas cincin di samping pemilih model"></a>
</p>

<p align="center"><sub>Pengaturan pada Antigravity 2.42.0 · Metrik sesi dan kuota model</sub></p>

## Kontrol obrolan

| Fitur | Fungsi |
| --- | --- |
| **Metrik sesi** | Arahkan kursor ke cincin di samping pemilih model untuk melihat kuota 5 jam dan mingguan, waktu reset, pemakaian konteks, kecepatan, dan rasio hit cache. |
| **Penggeser tingkat penalaran** | Atur tingkat penalaran yang didukung langsung dari dalam pemilih model. |
| **Bilah status mengambang** | Pantau tugas latar belakang dan permintaan persetujuan dari bilah ringkas yang selalu di atas; klik baris mana saja untuk langsung kembali. |
| **Pin pesan di obrolan** | Sematkan pesan, kutipan pilihan, atau pin kustom ke bilah lompat dengan loncatan paragraf yang tepat; di panel pin, klik tombol sisipkan sekali untuk giliran berikutnya lalu klik lagi untuk setiap giliran, atau mulai obrolan baru hanya dengan pin. |
| **Pengingat pascapemadatan** | Setelah obrolan panjang dipadatkan, secara otomatis memulihkan tujuan terbaru, langkah aktif, aturan yang disematkan, dan konteks ruang kerja pada giliran berikutnya. |
| **Pagar pengaman** | Meminta konfirmasi sebelum menjalankan perintah terminal berisiko tinggi atau mengakses berkas sensitif seperti `.env` dan kunci privat. |

Empat fitur pertama diterapkan bersamaan saat Anda mengklik **Terapkan perubahan**. **Pengingat pascapemadatan** dan **Pagar pengaman** langsung berlaku tanpa mulai ulang, serta otomatis mencegah eksekusi ganda jika Anda juga mengaktifkan plugin Antigravity.

<a href="../images/floating-hud.webp"><img src="../images/floating-hud.webp" width="100%" alt="Bilah status mengambang dalam mode terang dengan pil mini ringkas dan mode gelap dengan laci pengaturan langsung"></a>

## Akun dan model

> [!IMPORTANT]
> Fitur yang menambal klien (terjemahan antarmuka, overlay obrolan, pergantian akun, dan model eksternal) menargetkan build Windows yang terverifikasi — saat ini **Antigravity 2.42.0**. Jika Anda mengandalkannya, tunggu rilis Regravity yang sesuai sebelum memperbarui Antigravity. Tampilan baca-saja dan plugin tetap berfungsi melewati pembaruan klien.

- **Akun Google**: Masuk di dalam Antigravity, lalu klik **Simpan akun saat ini** di bagian **Akun Google** (`Google 账号`). Tambahkan akun lain untuk melihat kuota berdampingan dan beralih lewat **Beralih dan mulai ulang** tanpa mengganggu proyek maupun riwayat lokal.
- **ChatGPT & layanan kustom**: Di bagian **Penyedia dan model** (`供应商和模型`), masuk ke ChatGPT, pindai gateway model lokal, atau tambahkan endpoint yang kompatibel dengan OpenAI dan Anthropic. Pilih model langsung di tempat, uji koneksi, aktifkan **Fast mode** pada model ChatGPT yang didukung, dan izinkan eksekusi Orchestrator secara opsional.
- **Rute model**: Di bagian **Rute model** (`模型调度`), atur **Fallback otomatis obrolan utama** agar otomatis beralih ke model cadangan saat permintaan terkena batas laju atau galat, serta **Perutean hemat subtugas** untuk mengirim riset baca-saja atau pembuatan judul/ringkasan latar belakang ke model yang lebih ringan tanpa mengganggu obrolan utama.
- **Sakelar & privasi**: Setiap penyedia dapat dinonaktifkan tanpa kehilangan kunci maupun pilihan modelnya. **Sembunyikan detail akun** (`隐私打码`) menyamarkan jalur, akun, alamat, dan log sebelum Anda mengambil tangkapan layar.

<p align="center">
  <a href="../images/google-accounts.webp"><img src="../images/google-accounts.webp" width="49%" alt="Akun Google tersimpan dengan lencana ULTRA, PRO, dan FREE serta cincin kuota per grup model"></a>
  <a href="../images/providers.webp"><img src="../images/providers.webp" width="49%" alt="Sakelar penyedia dan pemilihan model sebaris dengan detail akun disembunyikan"></a>
</p>

<p align="center">
  <a href="../images/model-routing.webp"><img src="../images/model-routing.webp" width="64%" alt="Panel perutean model dengan fallback otomatis, perutean subtugas, dan aktivitas langsung"></a>
</p>

<p align="center"><sub>Perutean model: fallback otomatis & penghematan subtugas (tanpa restart)</sub></p>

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

Alat baca-saja ini bekerja di dalam `regravity.exe` tanpa menambal Antigravity — atau langsung di dalam Antigravity melalui plugin di bawah ini.

- **Penggunaan sesi**: Tinjau total token, rasio hit cache, estimasi biaya API, aktivitas harian, rincian per model/ruang kerja, serta peringatan kesehatan cache.
- **Sesi & Catatan Lokal**: Cari percakapan lokal, alihkan blok pemikiran dan alat, ekspor Markdown, atau kirim sesi lama ke Recycle Bin. Sub-halaman **Catatan** menyimpan catatan lokal (dengan waktu, ID/judul sesi, dan proyek), mengubah pin menjadi catatan dalam satu klik, serta dapat dibaca dan disimpan langsung oleh Antigravity melalui Regravity Skill & MCP.
- **Cek jaringan**: Periksa perutean proxy/TUN serta wilayah keluar IPv4/IPv6, uji jangkauan layanan AI, jalankan uji kecepatan sesuai permintaan, dan salin laporan diagnostik yang sudah disamarkan.

<p align="center">
  <a href="../images/sessions-archive.webp"><img src="../images/sessions-archive.webp" width="49%" alt="Arsip sesi lokal dalam mode gelap dengan markah, blok pemikiran, dan sakelar pemanggilan alat"></a>
  <a href="../images/sessions-notes.webp"><img src="../images/sessions-notes.webp" width="49%" alt="Halaman Catatan lokal dalam mode gelap dengan pencarian, tag proyek/sesi, Markdown, dan tombol salin/buka sesi"></a>
</p>

<p align="center">
  <a href="../images/session-usage.webp"><img src="../images/session-usage.webp" width="49%" alt="Dasbor penggunaan sesi dengan ringkasan token, peta panas aktivitas, dan tren harian"></a>
  <a href="../images/network-check.webp"><img src="../images/network-check.webp" width="49%" alt="Cek jaringan menampilkan proxy dan wilayah keluar IPv4/IPv6 tersamarkan, uji kecepatan, serta ketersediaan layanan AI"></a>
</p>

## Plugin Antigravity

Untuk **Windows, macOS, dan Linux** (**Antigravity 2.39+** dan **Node.js 22.5+**), [`plugins/regravity`](../../plugins/regravity/README.md) menghadirkan **Sesi & Catatan**, **Sesi eksternal** (Codex, Claude Code, Cursor, OpenCode), **Penggunaan**, **Cek jaringan**, **Fitur**, serta alat yang dapat diakses dari obrolan (termasuk membaca dan menyimpan sematan percakapan dan catatan) langsung ke bilah sisi dan panel samping Antigravity tanpa mengubah klien.

- **Di Windows dengan `regravity.exe`**: Anda juga dapat mengaktifkan **Plugin pendamping & Skill** langsung di bagian **Fitur** (bersifat opt-in; suntingan lokal selalu dipertahankan, dan pembaruan otomatis untuk berkas yang belum diubah bersifat opsional).
- **Mandiri / macOS / Linux**: Unduh `regravity-plugin-v<version>.zip` dari [GitHub Releases](https://github.com/wadewu-ml/regravity/releases) lalu ekstrak ke folder plugin Antigravity Anda, atau tempel perintah di bawah ini ke obrolan Antigravity mana saja untuk memasang atau memperbaruinya secara otomatis:

```text
Tolong pasang (atau perbarui) plugin Regravity: pastikan Node.js 22.5+ terpasang, ambil hanya direktori plugins/regravity dari https://github.com/wadewu-ml/regravity ke folder plugin global Antigravity saya (~/.gemini/config/plugins/regravity di macOS/Linux, %USERPROFILE%\.gemini\config\plugins\regravity di Windows), bersihkan berkas sementara, dan jangan mengedit manual ~/.gemini/config/config.json. Pastikan plugin dan server regravity_studio siap, lalu berikan tautan [Regravity](customization://regravity).
```

Lihat **[Panduan Plugin Regravity](../../plugins/regravity/README.md)** untuk pemasangan manual dan perbandingan dengan `regravity.exe`.

## Pembaruan dan pemulihan

- **Pembaruan**: Periksa **Pengaturan** saat titik biru muncul, atau ganti `regravity.exe`. Setelah pembaruan Antigravity, buka kembali Regravity untuk memulihkan pengaturan bahasa dan fitur sebelumnya dalam satu klik.
- **Pemulihan**: Simpan pekerjaan Anda, keluar dari Antigravity, lalu pilih **Pengaturan → Pulihkan versi asli**. Biarkan `resources/app.asar.clean-backup` tetap di tempatnya. Hook instan dan plugin pendamping dapat dimatikan secara terpisah di bagian **Fitur**.

<details>
<summary>Perintah PowerShell, bangun dari sumber & pemecahan masalah</summary>

Ganti `en` dengan kode bahasa mana pun yang ditampilkan oleh `.\regravity.exe locales`.

| Tugas | Perintah |
| --- | --- |
| Tampilkan daftar bahasa | `.\regravity.exe locales` |
| Terapkan bahasa Indonesia | `.\regravity.exe apply --locale id` |
| Terapkan overlay obrolan | `.\regravity.exe apply --locale en --session-metrics --effort-slider --floating-hud --message-pins` |
| Aktifkan / nonaktifkan model | `.\regravity.exe apply --locale en --account-models` / `--account-models=false` |
| Hook pengingat pascapemadatan | `.\regravity.exe rehydrate --enable` / `--disable` |
| Plugin pendamping | `.\regravity.exe plugin --install` / `--update` / `--remove` |
| Status / diagnostik / pulihkan | `.\regravity.exe status` / `doctor` / `restore` |

- **Bangun dari kode sumber** (Windows, PowerShell 7, Go 1.26.3+, Wails v2 CLI): `.\build.ps1 -Target gui` → `build/bin/regravity.exe`.

- **WebView2 tidak ditemukan saat dijalankan**: Instal [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/en-us/microsoft-edge/webview2/#download) lalu jalankan kembali `regravity.exe`.

</details>

---

## Penafian

1. Proyek ini tidak resmi dan dikelola oleh komunitas, serta tidak berafiliasi dengan, didukung oleh, atau diizinkan oleh Google maupun Antigravity.
2. Google Antigravity dan merek dagang terkait adalah milik masing-masing pemiliknya.
3. Alat ini disediakan untuk penggunaan pribadi dan pendidikan. Pastikan Anda mematuhi ketentuan layanan perangkat lunak yang berlaku.

[Lisensi MIT](../../LICENSE) · [Kredit terjemahan dan lisensi](../../assets/patches/TRANSLATION-NOTICES.txt)
