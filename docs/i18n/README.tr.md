<div align="center">
  <img src="../../frontend/dist/appicon.png" width="68" height="68" alt="Regravity simgesi">
  <h1>Regravity</h1>
  <p><strong>Google Antigravity</strong> için taşınabilir Windows aracı: 18 çeviri paketi, oturum ölçümleri ve model kotaları, düşünme düzeyi kaydırıcısı, Google hesap değiştirme ve ChatGPT veya OpenAI uyumlu modeller. Ayar penceresi 19 dili destekler.</p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Latest_(Windows_x64)-0F9D58?style=flat&logo=windows&logoColor=white" alt="Windows x64 için son kararlı sürümü indir"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-18181B?style=flat&logo=github" alt="GitHub sürümleri"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.37.0_tested-18181B?style=flat" alt="Antigravity 2.37.0 ile test edildi">
    <a href="../../LICENSE"><img src="https://img.shields.io/badge/License-MIT-18181B?style=flat" alt="MIT Lisansı"></a>
  </p>
  <p>
    <sub>
      <a href="./README.zh-CN.md">简体中文</a> · <a href="../../README.md">English</a> · <a href="./README.zh-Hant.md">繁體中文</a> · <a href="./README.ja.md">日本語</a> · <a href="./README.ko.md">한국어</a> · <a href="./README.de.md">Deutsch</a> · <a href="./README.es.md">Español</a> · <a href="./README.fr.md">Français</a> · <a href="./README.pt-BR.md">Português (Brasil)</a> · <a href="./README.ru.md">Русский</a> · <strong>Türkçe</strong> · <a href="./README.vi.md">Tiếng Việt</a> · <a href="./README.it.md">Italiano</a> · <a href="./README.ar.md">العربية</a> · <a href="./README.id.md">Bahasa Indonesia</a> · <a href="./README.pl.md">Polski</a> · <a href="./README.cs.md">Čeština</a> · <a href="./README.hu.md">Magyar</a> · <a href="./README.bg.md">Български</a>
    </sub>
  </p>
</div>

## Başlarken

Ayar penceresinin sağ üstündeki dil listesinden **Türkçe**’yi seçin.

1. `regravity.exe` dosyasını açın. Yanlış klasör seçildiyse **Konumu değiştir** ile `Antigravity.exe` dosyasının bulunduğu klasörü seçin.
2. **Antigravity dili** altında **Türkçe** seçin. İsterseniz **Oturum ölçümleri** ve **Düşünme düzeyi kaydırıcısı** seçeneklerini açın. Bu özellikleri orijinal İngilizce arayüzle de kullanabilirsiniz.
3. Çalışmanızı kaydedip Antigravity’yi kapatın ve **Değişiklikleri uygula** düğmesine tıklayın. Antigravity yeniden açılınca Regravity’yi kapatabilirsiniz.

> [!WARNING]
> **Çıkmaya zorla ve yeniden dene** açık oturumları keser. Kaydedilmemiş değişiklikleri korumak için önce Antigravity’den normal şekilde çıkın.

<p align="center">
  <a href="../images/language-settings.webp"><img src="../images/language-settings.webp" width="580" alt="Çince ayar penceresi, Antigravity 2.36.0"></a>
</p>

## Oturum ölçümleri ve düşünme düzeyi

Yer yeterliyse model seçicinin yanındaki gösterge genişleyerek etkin modelin kotasını ve akış hızını gösterir. Google’ın model gruplarına göre kalan kotalarını görmek için göstergenin, yerel sıfırlanma saatini görmek için yüzde değerinin üzerine gelin. Model çağrısından sonra her panel bağlam kullanımını, akış hızını, düşünme token’larını içeren toplam çıktı hızını, önbellek isabet oranını ve ilk tokene kadar geçen süreyi gösterir. Paneli sabitlemek veya kapatmak için göstergeye tıklayın. Başlıktaki düğme **Otomatik** ve **Yalnızca halka** seçenekleri arasında geçiş yapar.

<p align="center">
  <a href="../images/session-quota-before-first-call.webp"><img src="../images/session-quota-before-first-call.webp" width="420" alt="İlk iletiden önce model kotası"></a>
</p>

Düşünme düzeyini destekleyen modellerde kaydırıcı, model menüsünde **Kullanımı Görüntüle** seçeneğinin üzerinde görünür. Yeni düzeyi seçmek için kaydırıp bırakın.

<p align="center">
  <a href="../images/thinking-effort-high.webp"><img src="../images/thinking-effort-high.webp" width="310" alt="Model menüsünde yüksek düşünme düzeyi"></a>
  <a href="../images/thinking-effort-max.webp"><img src="../images/thinking-effort-max.webp" width="310" alt="Model menüsünde en yüksek düşünme düzeyi"></a>
</p>

## Güncelleme ve geri yükleme

- Regravity güncellemesi çevirileri veya ek özellikleri değiştiriyorsa değişiklikleri kullanmak için **Yeniden uygula** düğmesine tıklayın. Antigravity güncellemesinden sonra çeviriler veya ek özellikler kaybolursa desteklenen sürümü kontrol edip ayarlarınızı yeniden uygulayın.
- Üstteki **···** menüsünde mavi nokta görürseniz yeni sürüm vardır. **Güncellemeleri kontrol edin** ile elle kontrol edebilir, otomatik kontrolü **Hakkında** bölümünden kapatabilirsiniz. Uygulama içinden güncelleme yapamıyorsanız [`regravity.exe`](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe) dosyasını indirin, Regravity’yi kapatın ve eski dosyayı değiştirin. Ayarlarınız korunur.
- Orijinal İngilizce sürüme dönmek için Antigravity’yi kapatıp **··· → Orijinali geri yükle** seçeneğini onaylayın.

> [!IMPORTANT]
> İlk uygulamada oluşturulan `resources/app.asar.clean-backup` dosyasını saklayın.

### Sıkıştırma sonrası bağlam kurtarma

Regravity’de **Sıkıştırma sonrası bağlam kurtarma** anahtarını açtığınızda değişiklik hemen geçerli olur — **Değişiklikleri uygula** adımı veya Antigravity yeniden başlatması gerekmez:

- **Müdahalesiz kanca ve otomatik çalışma zamanı** — `Node.js → Python 3 → PowerShell` sırasıyla yerel çalışma zamanını seçer, yardımcı betiği yazar ve mevcut özel kancalarınızı koruyarak `~/.gemini/config/hooks.json` dosyasına `regravity-compact-rehydrate` (`PreInvocation`) kaydını ekler. Anahtarı kapatmak kaydı ve betiği kaldırır (**Orijinali geri yükle** yalnızca istemci arşivini geri yükler, `hooks.json` dosyasına dokunmaz).
- **Her yeni sıkıştırmada bir kez çalışır** — Normal turlarda neredeyse sıfır yükle hemen `{}` döner. Yalnızca konuşma günlüğünde yeni bir sıkıştırma algılandığında kısa kurtarma özetini (ilk istek ve son kullanıcı istekleri, yakın zamanda düzenlenen ve incelenen dosyalar, son önemli işlemler) bir kez enjekte eder; açılmadan önceki eski sıkıştırmaları atlar.
- **Gizli bilgi maskeleme ve isteğe bağlı kullanım** — Enjeksiyon öncesinde yaygın kimlik bilgilerini (Bearer belirteçleri, API anahtarları, özel anahtarlar vb.) maskeler ve çıktı boyutunu sınırlar (varsayılan 16 KB). Yerleşik sıkıştırma sizin için yeterliyse kapalı bırakabilir; uzun sohbetlerde erken kısıtlar unutuluyorsa açabilirsiniz.

### Sağlayıcılar ve modeller

Regravity’de **Sağlayıcılar ve modeller** bölümünü açıp Windows x64 için Antigravity 2.37.0 kurulumunda özelliği etkinleştirin:

- **Google hesapları ve ChatGPT aboneliği** — Antigravity’de Google hesabınızla giriş yapın ve Regravity’de **Geçerli hesabı kaydet** düğmesini seçin. Kayıtlı hesaplara **Değiştir ve yeniden başlat** ile geçin. ChatGPT için varsayılan tarayıcıyla giriş yapın veya bağlantıyı başka bir tarayıcıya kopyalayın; tüm Google hesapları yerel projeleri ve sohbet geçmişini paylaşır. **Modeller** altında ChatGPT modellerini seçip bir kez uygulayın; Orchestrator erişimi olan Google hesaplarıyla Neon planlama + GPT yürütme seçeneğini etkinleştirebilirsiniz. Başka bir Google hesabı eklemek için **Google hesabı ekle**’yi seçerek geçerli hesabı yedekleyip Antigravity’yi oturum açma ekranında yeniden başlatın, ve bu ekranda giriş yapın. Regravity yeni hesabı otomatik olarak kaydeder.
- **Özel OpenAI uyumlu servisler** — **Sağlayıcılar → Özel hizmetler** altında ad ve API taban URL’si girin, servis kimlik doğrulama gerektiriyorsa anahtar ekleyin (kimlik doğrulamasız servisler için boş bırakılabilir); **Chat Completions** (varsayılan) veya **Responses** seçin (Magpie gibi yerel ağ geçitleri `http://127.0.0.1:3425/v1` kullanabilir). Model listesini çekin veya ID ekleyin; **Model ayarları** ile metin/araç testi yapın veya bağlam penceresini ayarlayın (varsayılan 8.192 token). Orchestrator erişimiyle özel hizmet modellerini de ayrı olarak yürütücü seçebilir ve **Model ayarları**ndan bağlam penceresini doğrulayabilirsiniz.
- **Bağımsız anahtarlar, Hızlı mod ve gizlilik** — ChatGPT ve her özel servis ayrı anahtara sahiptir. Yeni eklenen servis kapalı başlar ve ilk modeli seçildiğinde beklemede görünür; etkinleştirmek için **Uygula ve yeniden başlat**a tıklayın, bekleyen değişiklikleri atmak için **Değişiklikleri iptal et**i seçin. Kapatmak hesapları, anahtarları, seçimleri ve Orchestrator yürütücü ayarlarını koruyarak modelleri gizler. Desteklenen ChatGPT modellerinde adın yanındaki şimşek simgesi **Hızlı mod**u değiştirir (daha fazla abonelik kotası harcar; hesap ve modele göre kaydedilir). Üst çubuktan hesap bilgilerini gizleyebilirsiniz.
- **Veri yönlendirme, hesap değiştirme ve temizleme** — Abonelik veya özel servis kullanıldığında sohbet geçmişi, kod ve araç sonuçları ilgili hesap/anahtar ile OpenAI’a veya seçilen servise gönderilir. ChatGPT hesabı değiştirmek onay ister ve yeniden başlatmadan uygulanır (bekleyen araç sonuçları isteği yapan hesaba döner); Google hesabı değiştirmek ise **Değiştir ve yeniden başlat** ile yapılır. Devre dışı bırakma veya geri yükleme yerel kayıtları korur: ChatGPT bağlantısını kesmek için Regravity’den kaldırın; varsayılan Google hesabı kaldırılamaz, yalnızca etkin olmayan ek Google profilleri Antigravity’de çıkış yapıp başka profile geçtikten sonra Regravity’den kaldırılabilir.

<p align="center">
  <a href="../images/providers.webp"><img src="../images/providers.webp" width="49%" alt="Hesap ayrıntıları gizlendiğinde sağlayıcı anahtarları"></a>
  <a href="../images/model-selection.webp"><img src="../images/model-selection-preview.webp" width="49%" alt="Sohbet için birden fazla model seçimi"></a>
</p>

<table>
  <tr>
    <td width="35%" valign="top">
      <p align="center">
        <a href="../images/chat-model-menu.webp"><img src="../images/chat-model-menu.webp" width="305" alt="Sohbet modeli menüsü ve düşünme düzeyi kaydırıcısı"></a><br>
        <sub>Sohbet modeli menüsü ve düşünme düzeyi kaydırıcısı</sub>
      </p>
    </td>
    <td width="65%" valign="middle">
      <p align="center">
        <a href="../images/chat-fast-mode.webp"><img src="../images/chat-fast-mode.webp" width="360" alt="GPT-6.2 Sol hızlı mod ipucunda 2 kat hız ve daha yüksek kota kullanımı gösterilir"></a><br>
        <sub>GPT-6.2 Sol hızlı mod ipucunda 2 kat hız ve daha yüksek kota kullanımı gösterilir</sub>
      </p>
      <p align="center">
        <a href="../images/orchestrator-models.webp"><img src="../images/orchestrator-models.webp" width="570" alt="Orchestrator ayarları: Gemini 4 Neon planlar, GPT-6.2 Sol yürütür"></a><br>
        <sub>Orchestrator ayarları: Gemini 4 Neon planlar, GPT-6.2 Sol yürütür</sub>
      </p>
    </td>
  </tr>
</table>

## PowerShell

Komutları `regravity.exe` dosyasının bulunduğu klasörde çalıştırın.

Sağlayıcıları etkinleştirme ve devre dışı bırakma komutları Antigravity arayüzünü de İngilizceye çevirir. Türkçeyi korumak için `en` yerine `tr` yazın.

| İşlem | Komut |
| --- | --- |
| Dilleri listele | `.\regravity.exe locales` |
| Türkçe uygula | `.\regravity.exe apply --locale tr` |
| İngilizce ve oturum ölçümleri | `.\regravity.exe apply --locale en --session-metrics` |
| İngilizce ve düşünme düzeyi kaydırıcısı | `.\regravity.exe apply --locale en --effort-slider` |
| Sağlayıcıları ve modelleri etkinleştir | `.\regravity.exe apply --locale en --account-models` |
| Sağlayıcıları ve modelleri devre dışı bırak | `.\regravity.exe apply --locale en --account-models=false` |
| Sıkıştırma sonrası bağlam kurtarmayı etkinleştir | `.\regravity.exe rehydrate --enable` |
| Sıkıştırma sonrası bağlam kurtarmayı devre dışı bırak | `.\regravity.exe rehydrate --disable` |
| Anonim tanılama bilgilerini yazdır (JSON) | `.\regravity.exe doctor` |
| Durumu göster | `.\regravity.exe status` |
| Orijinal sürüme dön | `.\regravity.exe restore` |
| Tüm seçenekler | `.\regravity.exe --help` |

Windows’ta kaynaktan derlemek için PowerShell 7, Go 1.26.3+ ve Wails v2 CLI gerekir. Proje klasöründe `.\build.ps1 -Target gui` çalıştırın. Çıktı: `build/bin/regravity.exe`.

Başlatırken WebView2 eksik uyarısı alırsanız [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/en-us/microsoft-edge/webview2/#download) kurup aracı tekrar açın.

## Lisans

Regravity, topluluk tarafından geliştirilen bağımsız bir araçtır. Google veya Antigravity ile bağlantısı ya da bu kuruluşların onayı yoktur. Google Antigravity ve ilgili ticari markalar kendi sahiplerine aittir. Araç kişisel ve eğitim amaçlıdır; ilgili yazılımın kullanım koşullarına uyun.

[MIT Lisansı](../../LICENSE)
