<div align="center">
  <h1><img src="../images/regravity.svg" width="100%" alt="Regravity · Google Antigravity"></h1>
  <p><em>Antigravity melesat; Regravity membawanya kembali ke bahasa dan kendali Anda.</em></p>
  <p><strong>Ganti model di Google Antigravity, lanjutkan pekerjaan dari Codex / Claude Code / Cursor / OpenCode, dan simpan keputusan penting lintas obrolan.</strong></p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Windows_x64-087F68?style=for-the-badge" alt="Unduh Regravity terbaru untuk Windows x64"></a>
    <a href="#plugin-antigravity"><img src="https://img.shields.io/badge/Plugin-Zero--Patch_(Win%2FmacOS%2FLinux)-1E66F5?style=for-the-badge" alt="Plugin Antigravity lintas platform tanpa tambalan"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-26344D?style=for-the-badge&logo=github" alt="Rilis GitHub"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.43.0_tested-26344D?style=for-the-badge" alt="Diuji dengan Antigravity App 2.43.0">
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
      <strong><a href="#plugin-antigravity">Lanjutkan sesi Codex di Antigravity</a></strong><br>
      <sub>Plugin · Windows / macOS / Linux</sub><br>
      <a href="../images/handoff-en.webp"><img src="../images/handoff-en.webp" width="100%" alt="Lanjutkan sesi Codex di Antigravity dengan ringkasan serah terima"></a><br>
      <strong><a href="#kontrol-obrolan">Bawa hanya sematan Anda ke obrolan baru</a></strong><br>
      <sub>Windows · regravity.exe</sub><br>
      <a href="../images/message-pins.webp"><img src="../images/message-pins.webp" width="100%" alt="Panel sematan pesan di obrolan pada bilah lompat dengan opsi Selalu, Berikutnya 1x, sematan kustom, dan Obrolan baru dengan sematan"></a>
    </td>
  </tr>
</table>

## Mulai cepat

Pilih pengaturan yang sesuai dengan platform Anda — keduanya berbagi sematan dan catatan lokal yang sama, serta bekerja mulus secara bersamaan di Windows:

| Pengaturan | Platform | Paling cocok untuk |
| --- | --- | --- |
| **[Plugin Tanpa Tambalan](#plugin-antigravity)** | Windows / macOS / Linux (`Antigravity 2.39+`) | Melanjutkan sesi Codex / Claude Code / Cursor / OpenCode, menelusuri sesi & catatan lokal, analitik penggunaan, cek jaringan, bantuan memori & pagar pengaman, serta alat obrolan — tetap berfungsi melewati pembaruan tanpa menambal klien. |
| **[Aplikasi Windows (`regravity.exe`)](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe)** | Windows x64 (`Antigravity 2.43.0`) | 18 terjemahan antarmuka, cincin kuota, penggeser tingkat penalaran, sematan pesan dalam obrolan, bilah status mengambang, pergantian multi-akun Google, penyedia ChatGPT/kustom, dan perutean model langsung. |
| **Aplikasi + Plugin Pendamping** *(Disarankan di Windows)* | Windows x64 | Kontrol desktop Windows lengkap ditambah akses langsung Skill + MCP ke sematan dan catatan Anda di dalam obrolan, dengan deduplikasi hook otomatis. |

**Di Windows (`regravity.exe`)**: [Unduh regravity.exe](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe) dan jalankan langsung:

1. **Periksa folder instalasi.** Jika Antigravity terpasang di lokasi kustom, klik **Ubah lokasi**.
2. Buka **Fitur**. Tombol **Aktifkan semua** hanya berlaku untuk **Model dan sesi**. Di **Preferensi antarmuka**, pilih penunjuk tetikus atau gunakan bawaan sistem. Pilih bahasa di **Terjemahan lanjutan** untuk mengaktifkannya. Untuk 15 bahasa bawaan, Regravity melengkapi terjemahan menu, baki sistem, dialog sistem, dan teks yang terlewat serta memperbaiki redaksi selama bahasanya sama dengan bahasa Antigravity. Untuk `ar`, `bg`, `hu`, biarkan Antigravity dalam **English**. Panel mengambang tetap mengikuti bahasa antarmuka saat terjemahan dinonaktifkan. Masukan dan riwayat percakapan tidak berubah.
3. Tutup Antigravity sepenuhnya, termasuk di baki sistem, lalu klik **Terapkan dan mulai ulang**. Setelah Antigravity terbuka kembali, Anda dapat menutup Regravity. Pengaturan di **Berlaku langsung** tidak memerlukan mulai ulang.

**Lanjutkan pekerjaan dari alat pemrograman lain (semua platform)**: Pasang [plugin tanpa tambalan](#plugin-antigravity), aktifkan **Sesi eksternal** di bawah **Fitur**, lalu buka **Eksternal** untuk menelusuri sesi lokal Codex, Claude Code, Cursor, atau OpenCode secara baca-saja. Klik **Lampirkan ke obrolan** (atau buka menu **`•••`** untuk **Salin untuk melanjutkan** / **Obrolan baru** / **Ekspor**; host tanpa fitur lampirkan menampilkan **Salin untuk melanjutkan** secara langsung) untuk membawa ringkasan serah terima yang rapi ke Antigravity.

<p align="center">
  <a href="../images/language-settings.webp"><img src="../images/language-settings.webp" width="63%" alt="Regravity · Antigravity 2.43.0 · Fitur menurut kebutuhan mulai ulang, terjemahan yang disempurnakan, dan penunjuk tetikus"></a>
  <a href="../images/session-quota-before-first-call.webp"><img src="../images/session-quota-before-first-call.webp" width="35%" alt="Panel metrik sesi dan sisa kuota model di atas cincin di samping pemilih model"></a>
</p>

<p align="center"><sub>Jendela pengaturan pada Antigravity 2.43.0 · Metrik sesi &amp; cincin kuota model</sub></p>

## Kontrol obrolan

Pantau kuota, tingkat penalaran, keputusan penting, dan tugas latar belakang dengan mudah saat mengobrol. Aktifkan di bawah **Fitur** pada `regravity.exe`:

| Fitur | Cara menggunakan |
| --- | --- |
| **Metrik sesi** | Arahkan kursor ke cincin di samping pemilih model untuk memeriksa kuota 5 jam/mingguan, waktu reset, pemakaian konteks, kecepatan, dan hit cache. |
| **Penggeser tingkat penalaran** | Buka pemilih model lalu geser penggeser untuk langsung mengganti tingkat penalaran yang didukung. |
| **Sematan pesan dalam obrolan** | Klik ikon pin pada pesan mana saja (atau sorot cuplikan teks) untuk menyematkannya ke bilah lompat kiri; buka panel sematan untuk melompat ke paragraf yang tepat, klik `+` untuk sematan kustom, klik **Sisipkan** sekali untuk **Berikutnya 1×** atau lagi untuk **Selalu**, atau klik **Obrolan baru dengan sematan** untuk membawa sematan Anda saja. |
| **Bilah status mengambang** | Tampilkan bilah ringkas yang selalu berada di atas saat bekerja di jendela lain; klik tugas atau permintaan persetujuan mana saja untuk langsung kembali ke obrolan tersebut. |
| **Bantuan memori pascapemadatan** | Langsung bekerja tanpa mulai ulang: setelah obrolan panjang dipadatkan, secara otomatis memulihkan tujuan terbaru, langkah aktif, dan aturan yang disematkan pada giliran berikutnya. |
| **Pagar pengaman** | Langsung bekerja tanpa mulai ulang: meminta konfirmasi sebelum menjalankan perintah terminal berisiko tinggi atau mengakses `.env` / kunci privat. |

<a href="../images/floating-hud.webp"><img src="../images/floating-hud.webp" width="100%" alt="Bilah status mengambang dalam mode terang dengan pil mini ringkas dan mode gelap dengan laci pengaturan langsung"></a>

## Akun dan model

Kelola banyak akun Google, hubungkan langganan ChatGPT atau API yang kompatibel dengan OpenAI/Anthropic, serta atur peralihan cadangan otomatis atau perutean hemat biaya dari satu ruang kerja.

> [!IMPORTANT]
> Fitur yang menambal klien (terjemahan, overlay obrolan, pergantian akun, dan model eksternal) menargetkan build Windows yang terverifikasi — saat ini **Antigravity 2.43.0**. Tampilan baca-saja dan plugin tetap berfungsi melewati pembaruan klien.

- **Akun Google**: Masuk di dalam Antigravity, lalu klik **Simpan akun saat ini** di bawah **Akun Google**. Simpan beberapa akun untuk membandingkan kuota langsung secara berdampingan dan beralih lewat **Beralih dan mulai ulang** tanpa kehilangan proyek maupun riwayat lokal.
- **ChatGPT & layanan kustom**: Di bawah **Penyedia dan model**, masuk ke ChatGPT, pindai gateway model lokal, atau tambahkan endpoint yang kompatibel dengan OpenAI / Anthropic. Pilih model langsung di tempat, uji koneksi, aktifkan **Fast mode**, dan izinkan eksekusi Orchestrator secara opsional.
- **Perutean model**: Di bawah **Perutean model**, aktifkan **Fallback otomatis obrolan utama** agar otomatis beralih ke model cadangan saat terkena batas laju atau galat, serta **Perutean hemat subtugas** untuk mengirim riset baca-saja atau pembuatan judul/ringkasan ke model yang lebih ringan. Perubahan langsung tersimpan tanpa memulai ulang Antigravity.
- **Penyamaran privasi**: Aktifkan **Sembunyikan detail akun** di kiri bawah sebelum mengambil tangkapan layar untuk menyamarkan jalur, akun, alamat layanan, dan log.

<p align="center">
  <a href="../images/google-accounts.webp"><img src="../images/google-accounts.webp" width="49%" alt="Akun Google tersimpan dengan lencana ULTRA, PRO, dan FREE serta cincin kuota per grup model"></a>
  <a href="../images/providers.webp"><img src="../images/providers.webp" width="49%" alt="Penyedia dan pemilihan model sebaris dengan detail akun disembunyikan"></a>
</p>

<p align="center">
  <a href="../images/model-routing.webp"><img src="../images/model-routing.webp" width="64%" alt="Panel perutean model dengan rantai fallback otomatis obrolan utama, perutean hemat subtugas, dan aktivitas langsung"></a>
</p>

<p align="center"><sub>Perutean model: fallback otomatis obrolan utama &amp; perutean hemat subtugas (langsung tanpa mulai ulang)</sub></p>

<details>
<summary>Tangkapan layar Fast mode &amp; pemilih model Orchestrator</summary>

<table>
  <tr>
    <td width="40%" valign="middle">
      <p align="center">
        <a href="../images/chat-fast-mode.webp"><img src="../images/chat-fast-mode.webp" width="360" alt="Keterangan Fast mode untuk GPT-6.2 Sol: kecepatan 2× dan pemakaian lebih tinggi"></a><br>
        <sub>Keterangan Fast mode untuk GPT-6.2 Sol</sub>
      </p>
    </td>
    <td width="60%" valign="middle">
      <p align="center">
        <a href="../images/orchestrator-models.webp"><img src="../images/orchestrator-models.webp" width="570" alt="Pengaturan Orchestrator: Gemini 4 Neon merencanakan dan GPT-6.2 Sol mengeksekusi"></a><br>
        <sub>Orchestrator: Gemini 4 Neon merencanakan, GPT-6.2 Sol mengeksekusi</sub>
      </p>
    </td>
  </tr>
</table>

</details>

## Sesi dan jaringan

Alat-alat ini bekerja tanpa menambal Antigravity — di dalam `regravity.exe` atau langsung di dalam Antigravity melalui plugin di bawah ini.

- **Sesi**: Cari percakapan lokal secara teks penuh, alihkan blok pemikiran dan alat, salin ringkasan serah terima, ekspor Markdown, atau pindahkan sesi lama ke Recycle Bin sistem dengan aman.
- **Catatan Lokal**: Buka sub-halaman **Catatan** untuk membuat, mencari, menyunting, dan menyalin catatan Markdown yang dapat dipakai ulang (dilengkapi stempel waktu, sesi sumber, dan proyek), mengubah item yang disematkan menjadi catatan dalam satu klik (**Simpan sebagai catatan**), serta membiarkan Antigravity membaca atau menyimpan catatan langsung di obrolan lewat Regravity Skill.
- **Penggunaan sesi**: Periksa total token, rasio hit cache, estimasi biaya API, peta panas aktivitas harian, rincian per model/ruang kerja, serta peringatan kesehatan cache.
- **Cek jaringan**: Periksa perutean proksi/TUN, informasi jalur keluar **IPv4 / IPv6** (wilayah, ISP, ASN), serta akses ke Antigravity dan layanan AI. Bandingkan alamat keluar ChatGPT, Claude, dan Cloudflare, periksa kebocoran **UDP/STUN dan DNS/ECS hulu** sesuai kebutuhan, uji kecepatan, dan salin laporan dengan data sensitif disamarkan. Jika proksi ditentukan secara eksplisit, pengujian DNS sistem dan UDP dilewati. Uji STUN IPv4 opsional dapat mengungkap IP publik Anda dan tidak menguji WebRTC peramban. Tanpa respons, hasilnya belum dapat disimpulkan.

<p align="center">
  <a href="../images/sessions-archive.webp"><img src="../images/sessions-archive.webp" width="49%" alt="Arsip sesi lokal dalam mode gelap dengan markah, tab Catatan, blok pemikiran, dan sakelar pemanggilan alat"></a>
  <a href="../images/sessions-notes.webp"><img src="../images/sessions-notes.webp" width="49%" alt="Halaman Catatan lokal mandiri dalam mode gelap dengan pencarian, tag proyek/sesi, isi Markdown, dan aksi salin/lompat"></a>
</p>

<p align="center"><sub>Arsip sesi &amp; Catatan Lokal mandiri (konversi sematan ke catatan satu klik &amp; dapat diakses Skill)</sub></p>

<p align="center">
  <a href="../images/session-usage.webp"><img src="../images/session-usage.webp" width="49%" alt="Ringkasan token, tren harian, dan penggunaan per model"></a>
  <a href="../images/network-check.webp"><img src="../images/network-check.webp" width="49%" alt="Cek jaringan menampilkan proxy dan wilayah keluar IPv4/IPv6 tersamarkan, uji kecepatan, serta ketersediaan layanan AI"></a>
</p>

<p align="center"><sub>Analitik penggunaan sesi · Cek jaringan &amp; uji kecepatan</sub></p>

## Plugin Antigravity

- **Di Windows dengan `regravity.exe`**: Ini adalah **jembatan Skill + MCP** yang memungkinkan Antigravity mencari, membaca, dan memperbarui **sematan percakapan** (termasuk sematan yang tidak disisipkan) dan **catatan lokal** Anda langsung di dalam obrolan. Aktifkan **Plugin pendamping Regravity (Skill + MCP)** di bawah **Fitur** (atau klik **Pasang Skill & MCP** di dalam **Sesi → Catatan**). Berkas plugin yang belum diubah otomatis tetap sinkron saat Regravity diperbarui, sementara suntingan lokal apa pun tetap dipertahankan hingga Anda memilih menimpanya (dengan cadangan ke Recycle Bin).
- **Di macOS / Linux / pengaturan tanpa tambalan** (**Antigravity 2.39+** dan **Node.js 22.5+**): [`plugins/regravity`](../../plugins/regravity/README.md) berjalan mandiri sebagai edisi penuh tanpa tambalan (bilah sisi 5 tab + hook latar belakang + Skill/MCP). Unduh `regravity-plugin-v<version>.zip` dari [GitHub Releases](https://github.com/wadewu-ml/regravity/releases) lalu ekstrak ke folder plugin Antigravity Anda, atau tempel perintah di bawah ini ke obrolan Antigravity mana saja untuk memasang atau memperbaruinya secara otomatis:

```text
Tolong pasang (atau perbarui) plugin Regravity: pastikan Node.js 22.5+ terpasang, ambil hanya direktori plugins/regravity dari https://github.com/wadewu-ml/regravity ke folder plugin global Antigravity saya (~/.gemini/config/plugins/regravity di macOS/Linux, %USERPROFILE%\.gemini\config\plugins\regravity di Windows), bersihkan berkas sementara, dan jangan mengedit manual ~/.gemini/config/config.json. Pastikan plugin dan server regravity_studio siap, lalu berikan tautan [Regravity](customization://regravity).
```

Setelah diaktifkan, Anda dapat meminta Antigravity langsung di dalam obrolan: *"Cari desain autentikasi di catatan lokal saya"*, *"Simpan keputusan ini sebagai catatan lokal"*, *"Sematkan aturan ini ke sesi saat ini"*, atau *"Periksa konektivitas jaringan AI saya"*. Lihat **[Panduan Plugin](../../plugins/regravity/README.md)** untuk pemasangan manual dan perbandingan fitur.

## Pembaruan dan pemulihan

- **Pembaruan**: Periksa **Pengaturan** saat titik biru muncul, atau ganti `regravity.exe`. Setelah pembaruan Antigravity, buka kembali Regravity untuk memulihkan pengaturan bahasa dan fitur Anda dalam satu klik.
- **Pemulihan**: Keluar dari Antigravity lalu pilih **Pengaturan → Pulihkan versi asli** (biarkan `resources/app.asar.clean-backup` tetap di tempatnya). Hook instan dan plugin pendamping dapat dimatikan secara terpisah di bawah **Fitur**.

<details>
<summary>Perintah CLI, bangun dari sumber &amp; pemecahan masalah</summary>

Abaikan `--locale` untuk mempertahankan pengaturan terjemahan. Gunakan `--locale en` untuk mengikuti bahasa Antigravity atau pilih paket dari daftar yang ditampilkan oleh `.\regravity.exe locales`.

| Tugas | Perintah |
| --- | --- |
| Tampilkan daftar bahasa | `.\regravity.exe locales` |
| Terapkan bahasa Indonesia | `.\regravity.exe apply --locale id` |
| Terapkan overlay obrolan | `.\regravity.exe apply --locale en --session-metrics --effort-slider --floating-hud --message-pins` |
| Aktifkan / nonaktifkan model | `.\regravity.exe apply --locale en --account-models` / `--account-models=false` |
| Hook bantuan memori | `.\regravity.exe rehydrate --enable` / `--disable` |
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
