<div align="center">
  <h1><img src="../images/regravity.svg" width="100%" alt="Regravity · Google Antigravity · Windows x64"></h1>
  <p><strong>Google Antigravity</strong> için taşınabilir Windows aracı: 18 çeviri paketi, oturum ölçümleri ve model kotaları, düşünme düzeyi kaydırıcısı, yüzen durum çubuğu, yerel oturum kullanımı ve arşiv yönetimi, Google hesap değiştirme ve ChatGPT veya OpenAI uyumlu modeller. Ayar penceresi 19 dili destekler.</p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Latest_(Windows_x64)-087F68?style=for-the-badge" alt="Windows x64 için son kararlı sürümü indir"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-26344D?style=for-the-badge&logo=github" alt="GitHub sürümleri"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.40.0_tested-26344D?style=for-the-badge" alt="Antigravity 2.40.0 ile test edildi">
    <a href="../../LICENSE"><img src="https://img.shields.io/badge/License-MIT-26344D?style=for-the-badge" alt="MIT Lisansı"></a>
  </p>
  <p>
    <sub>
      <a href="./README.zh-CN.md">简体中文</a> · <a href="../../README.md">English</a> · <a href="./README.zh-Hant.md">繁體中文</a> · <a href="./README.ja.md">日本語</a> · <a href="./README.ko.md">한국어</a> · <a href="./README.de.md">Deutsch</a> · <a href="./README.es.md">Español</a> · <a href="./README.fr.md">Français</a> · <a href="./README.pt-BR.md">Português (Brasil)</a> · <a href="./README.ru.md">Русский</a> · <strong>Türkçe</strong> · <a href="./README.vi.md">Tiếng Việt</a> · <a href="./README.it.md">Italiano</a> · <a href="./README.ar.md">العربية</a> · <a href="./README.id.md">Bahasa Indonesia</a> · <a href="./README.pl.md">Polski</a> · <a href="./README.cs.md">Čeština</a> · <a href="./README.hu.md">Magyar</a> · <a href="./README.bg.md">Български</a>
    </sub>
  </p>
</div>

## Neler içerir

- **18 çeviri paketi, sohbetlere sıfır müdahale** — Ayarları, sohbet denetimlerini, model menülerini, yerel menüleri ve çıkış uyarılarını `zh-CN`, `zh-Hant`, `ja`, `ko`, `de`, `es`, `fr`, `pt-BR`, `ru`, `tr`, `vi`, `it`, `ar`, `id`, `pl`, `cs`, `hu`, `bg` dillerine çevirir; istemlerinize ve konuşmalarınıza dokunmaz.
- **Oturum ölçümleri ve model kotaları** *(isteğe bağlı)* — Model seçicinin yanına uyarlanabilir bir kapsül ekler (geniş yerleşimlerde etkin model kotasını ve akış hızını gösterecek şekilde genişler veya tek tıkla yalnızca halka moduna geçer) ve bağlam kullanımı, akış ile toplam hız, önbellek isabet oranı, ilk tokene kadar geçen süre ve yerel sıfırlanma saatleri için ayrıntı paneli sunar.
- **Düşünme düzeyi kaydırıcısı** *(isteğe bağlı)* — Düşünme düzeyi seçilebilen modeller için model seçiciye yerleşik bir kapsül kaydırıcı ekler.
- **Yüzen durum çubuğu** *(isteğe bağlı)* — Antigravity arka plandayken çalışan, onay bekleyen, tamamlanan ve hata veren sohbetler için her zaman üstte duran kompakt bir çubuk gösterir. Herhangi bir satıra tıklayarak doğrudan o sohbete dönün, çubuğu mini kapsüle daraltın veya opaklık, sabitleme, ön planda görünürlük ve sesli uyarıyı doğrudan çubuktan ayarlayın.
- **Sıkıştırma sonrası bağlam kurtarma** *(isteğe bağlı)* — Uzun sohbet sıkıştırmasından sonra temel hedefleri ve etkin dosya bağlamını geri yüklemek için yerel bir Antigravity `PreInvocation` kancası kaydeder (istemciye yama uygulamadan anında geçerli olur).
- **Oturum kullanımı ve yerel oturum arşivi** *(yerleşik, salt okunur)* — **Oturum kullanımı** altında toplam token sayılarını, önbellek isabet oranlarını, etkinlik ısı haritasını ve günlük eğilimleri inceleyin; **Oturumlar** altında arama yapın, projeye göre gruplayın, okuyun (katlanabilir düşünme blokları ve tek tıkla araç gizleme ile), notlu yer imleri ekleyin, Markdown olarak dışa aktarın ve eski sohbetleri Geri Dönüşüm Kutusu’na gönderin.
- **Sağlayıcılar ve modeller** *(isteğe bağlı)* — Paylaşılan yerel geçmişle Google hesapları arasında geçiş yapın ve her hesabın abonelik kademesini (`FREE` / `PRO` / `ULTRA`) ve kalan kotalarını doğrudan Regravity içinde görün; ChatGPT abonelik modellerini (Hızlı mod dahil) veya özel OpenAI uyumlu servisleri doğrudan sohbette ve Orchestrator yürütücüsü olarak kullanın.
- **Ağ testi** *(yerleşik, isteğe bağlı)* — Sistem/ortam proxy’lerini ve TUN bağdaştırıcılarını algılar, IPv4/IPv6 çıkışlarını ve bölge çakışmalarını denetler, YZ hizmetlerini (Google, Antigravity API, Gemini, ChatGPT, Claude, Grok, Meta AI, Perplexity, GitHub ve özel hizmetler) veya yayın dahil tam testi, ayrıca hız testini ve maskelenmiş rapor kopyalamayı sunar.
- **Modüler ve bayt düzeyinde geri alınabilir** — Her geliştirme bağımsız olarak ve yerleşik İngilizce arayüzle birlikte çalışır. Uyguladıktan sonra aracı kapatabilir ve istediğiniz zaman temiz yedekten resmi sürüme geri dönebilirsiniz.

## Başlarken

Sol kenar çubuğunun sol altındaki dil seçiciden **Türkçe**’yi seçin; hemen üzerindeki **Hesap bilgilerini gizle** anahtarı ekran görüntüleri için tüm görünümlerde hassas bilgileri maskeler ve **Ayarlar** bölümünden **Görünüm** seçeneğini **Sistem**, **Açık** veya **Koyu** olarak değiştirebilirsiniz.

1. `regravity.exe` dosyasını açın. Yanlış klasör seçildiyse **Konumu değiştir** ile `Antigravity.exe` dosyasının bulunduğu klasörü seçin.
2. **Dil** altında **Türkçe** seçin (yalnızca isteğe bağlı özellikleri istiyorsanız **English** olarak bırakın).
3. Sol kenar çubuğundan **Özellikler** bölümünü açıp **Oturum ölçümleri**, **Düşünme düzeyi kaydırıcısı**, **Yüzen durum çubuğu** veya **Sıkıştırma sonrası bağlam kurtarma** seçeneklerini etkinleştirin.
4. Çalışmanızı kaydedip Antigravity’yi kapatın ve sağ alttaki **Değişiklikleri uygula** düğmesine tıklayın. Antigravity yeniden açılınca Regravity’yi kapatabilirsiniz.

> [!WARNING]
> **Çıkmaya zorla ve yeniden dene** açık oturumları keser. Kaydedilmemiş değişiklikleri korumak için önce Antigravity’den normal şekilde çıkın.

<p align="center">
  <a href="../images/language-settings.webp"><img src="../images/language-settings.webp" width="580" alt="Çince ayar penceresi, Antigravity 2.37.0"></a>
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

- Regravity güncellemesi çevirileri veya ek özellikleri değiştiriyorsa değişiklikleri kullanmak için **Yeniden uygula** düğmesine tıklayın. Antigravity güncellemesinden sonra çeviriler veya ek özellikler kaybolursa desteklenen sürümü kontrol edip ayarlarınızı yeniden uygulayın. Uyumlu bir Regravity güncellemesi yayınlanana kadar yeni bir Antigravity sürümünde Google hesabı değiştirme ve harici modeller kullanılamayabilir; bunlara ihtiyaç duyuyorsanız Antigravity’yi güncellemeyi erteleyin.
- Sol kenar çubuğundaki **Ayarlar** öğesinde mavi nokta görünüyorsa yeni sürüm vardır; sürüm notlarını incelemek ve yerinde güncellemek için açın. Otomatik kontrolü **Ayarlar** bölümünden açıp kapatabilir, **Güncellemeleri kontrol edin** ile istediğiniz zaman elle kontrol edebilirsiniz. Uygulama içinden güncelleme yapamıyorsanız [`regravity.exe`](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe) dosyasını indirin, Regravity’yi kapatın ve eski dosyayı değiştirin. Ayarlarınız korunur.
- Orijinal sürüme dönmek için Antigravity’yi kapatın, sol kenar çubuğundan **Ayarlar** bölümünü açın, **Orijinali geri yükle** düğmesine tıklayıp onaylayın.

> [!IMPORTANT]
> İlk uygulamada oluşturulan `resources/app.asar.clean-backup` dosyasını saklayın.

### Yüzen durum çubuğu

**Özellikler** altında **Yüzen durum çubuğu** seçeneğini etkinleştirip değişikliklerinizi uygulayın:

- **Arka plan etkinliği tek bakışta** — Antigravity odakta değilken kompakt bir yüzen pencere, çalışan, onay bekleyen, tamamlanan ve hata veren sohbetleri durum simgeleri, geçen süre sayaçları ve çalışma alanı etiketleriyle iki satırlı kayıtlar halinde listeler. Antigravity’yi öne getirmek ve doğrudan o sohbete geçmek için bir satıra tıklayın.
- **Mini kapsül, temizleme ve akıllı gizleme** — Çubuğu durumlara göre sayaçlar gösteren ince bir mini kapsüle daraltın, yeniden konumlandırmak için sürükleyin (yeniden boyutlandırma en yakın ekran kenarına sabit kalır) ve biten satırları tek tek kapatın veya tümünü bir kerede temizleyin. Çubuğu kapattığınızda, başka bir sohbet onay bekleyene, tamamlanana veya hata verene kadar gizli kalır.
- **Yerleşik ayarlar çekmecesi** — Çubuktaki dişli simgesine tıklayarak **Opaklık** (%55–%100; panel kapalıyken üzerine gelindiğinde %100’e döner), **Her zaman üstte**, **Antigravity etkinken de göster** ve **Sesli uyarı** ayarlarını yapın.

<p align="center">
  <a href="../images/floating-hud.webp">
    <img src="../images/floating-hud.webp" width="600" alt="Açık temada daraltılmış mini kapsüllü ve koyu temada yerleşik ayarlar çekmecesi açık yüzen durum çubuğu">
  </a>
  <br>
  <sub>Açık temada (genişletilmiş kart ve mini kapsül) ve koyu temada yerleşik ayarlar çekmecesi açık yüzen durum çubuğu.</sub>
</p>

### Sıkıştırma sonrası bağlam kurtarma

Regravity’de **Sıkıştırma sonrası bağlam kurtarma** anahtarını açtığınızda değişiklik hemen geçerli olur — **Değişiklikleri uygula** adımı veya Antigravity yeniden başlatması gerekmez:

- **Müdahalesiz kanca ve otomatik çalışma zamanı** — `Node.js → Python 3 → PowerShell` sırasıyla yerel çalışma zamanını seçer, yardımcı betiği yazar ve mevcut özel kancalarınızı koruyarak `~/.gemini/config/hooks.json` dosyasına `regravity-compact-rehydrate` (`PreInvocation`) kaydını ekler. Anahtarı kapatmak kaydı ve betiği kaldırır (**Orijinali geri yükle** yalnızca istemci arşivini geri yükler, `hooks.json` dosyasına dokunmaz).
- **Her yeni sıkıştırmada bir kez çalışır** — Normal turlarda neredeyse sıfır yükle hemen `{}` döner. Yalnızca konuşma günlüğünde yeni bir sıkıştırma algılandığında kısa kurtarma özetini (ilk istek ve son kullanıcı istekleri, yakın zamanda düzenlenen ve incelenen dosyalar, son önemli işlemler) bir kez enjekte eder; açılmadan önceki eski sıkıştırmaları atlar.
- **Gizli bilgi maskeleme ve isteğe bağlı kullanım** — Enjeksiyon öncesinde yaygın kimlik bilgilerini (Bearer belirteçleri, API anahtarları, özel anahtarlar vb.) maskeler ve çıktı boyutunu sınırlar (varsayılan 16 KB). Yerleşik sıkıştırma sizin için yeterliyse kapalı bırakabilir; uzun sohbetlerde erken kısıtlar unutuluyorsa açabilirsiniz.

### Sağlayıcılar ve modeller

> [!IMPORTANT]
> Google hesabı değiştirme ve harici model entegrasyonu doğrulanmış bir Antigravity sürümü gerektirir (şu anda Windows x64 üzerinde **2.40.0**). Yeni bir Antigravity güncellemesinin ardından, uyumlu bir Regravity sürümü yayınlanana kadar bu iki özellik geçici olarak kullanılamayabilir (çeviriler ve diğer geliştirmeler genellikle etkilenmez). Bunlara ihtiyaç duyuyorsanız, Regravity yeni sürümü destekleyene kadar Antigravity’yi güncellemeyi erteleyin.

Windows x64 için Antigravity 2.40.0 kurulumunda özelliği etkinleştirmek için sol kenar çubuğundan **Google hesapları** veya **Sağlayıcılar ve modeller** bölümünü açın:

- **Google hesapları ve ChatGPT aboneliği** — Antigravity’de Google hesabınızla giriş yapın ve Regravity’de **Geçerli hesabı kaydet** düğmesini seçin. Başka bir Google hesabı eklemek için **Google hesabı ekle**’yi seçerek geçerli hesabı yedekleyip Antigravity’yi oturum açma ekranında yeniden başlatın ve bu ekranda giriş yapın; Regravity yeni hesabı otomatik olarak kaydeder. Kayıtlı hesaplar abonelik kademesi rozetlerini (`FREE`, `PRO`, `ULTRA`) ve model grubuna göre kalan kotalar ile sıfırlanma saatlerini gösterir; böylece **Değiştir ve yeniden başlat**’a tıklamadan önce kullanılabilirliği görebilirsiniz. ChatGPT için varsayılan tarayıcıyla giriş yapın veya bağlantıyı aynı bilgisayardaki başka bir tarayıcıya kopyalayın; tüm Google hesapları yerel projeleri ve sohbet geçmişini paylaşır. **Modeller** altında ChatGPT modellerini seçip bir kez uygulayın; Orchestrator erişimi olan Google hesaplarıyla Neon planlama + GPT yürütme seçeneğini etkinleştirebilirsiniz.
- **Özel OpenAI uyumlu servisler** — **Sağlayıcılar → Özel hizmetler** altında ad ve API taban URL’si girin, servis kimlik doğrulama gerektiriyorsa anahtar ekleyin (kimlik doğrulamasız servisler için boş bırakılabilir); **Chat Completions** (varsayılan) veya **Responses** seçin (Magpie gibi yerel ağ geçitleri `http://127.0.0.1:3425/v1` kullanabilir). **Modeller** altında model listesini çekin veya tam model ID’si ekleyin, servisler arasında model çiplerini seçin, toplu sohbet ve araç testi için **Seçilenleri test et**’e tıklayın ve bir kez uygulayın; **Model ayarları** ile görünen adları düzenleyin, tek bir modeli test edin veya bağlam penceresini ayarlayın (varsayılan 8.192 token). Orchestrator erişimiyle özel hizmet modellerini de ayrı olarak yürütücü seçebilir ve **Model ayarları**ndan bağlam penceresini doğrulayabilirsiniz.
- **Bağımsız anahtarlar, Hızlı mod ve gizlilik** — ChatGPT ve her özel servis ayrı anahtara sahiptir. Yeni eklenen servis kapalı başlar ve ilk modeli seçildiğinde beklemede görünür; etkinleştirmek için **Uygula ve yeniden başlat**a tıklayın, bekleyen değişiklikleri atmak için **Değişiklikleri iptal et**i seçin. Kapatmak hesapları, anahtarları, seçimleri ve Orchestrator yürütücü ayarlarını koruyarak modelleri gizler. Desteklenen ChatGPT modellerinde adın yanındaki şimşek simgesi **Hızlı mod**u değiştirir (daha fazla abonelik kotası harcar; hesap ve modele göre kaydedilir). Uygulama genelinde kurulum yollarını, hesapları, servis URL’lerini, oturum kullanımını, oturumları ve günlükleri maskelemek için sol kenar çubuğunun altındaki **Hesap bilgilerini gizle** anahtarını kullanın.
- **Veri yönlendirme, hesap değiştirme ve temizleme** — Abonelik veya özel servis kullanıldığında sohbet geçmişi, kod ve araç sonuçları ilgili hesap/anahtar ile OpenAI’a veya seçilen servise gönderilir. ChatGPT hesabı değiştirmek onay ister ve yeniden başlatmadan uygulanır (bekleyen araç sonuçları isteği yapan hesaba döner); Google hesabı değiştirmek ise **Değiştir ve yeniden başlat** ile yapılır. Devre dışı bırakma veya geri yükleme yerel kayıtları korur: ChatGPT bağlantısını kesmek için Regravity’den kaldırın. Kayıtlı bir Google hesabını kaldırmak yalnızca Regravity’deki yerel kopyayı siler; geçerli Google oturumunu sonlandırmak için Antigravity’de çıkış yapın.

<p align="center">
  <a href="../images/google-accounts.webp"><img src="../images/google-accounts.webp" width="580" alt="ULTRA, PRO ve FREE kademe rozetleri ile modele göre gruplanmış kota çubuklarını gösteren kayıtlı Google hesapları"></a>
  <br>
  <sub>Abonelik kademesi rozetleri ve model grubuna göre kota özetiyle kayıtlı Google hesapları (gizlilik maskesi etkin).</sub>
</p>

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

### Oturum kullanımı ve yerel oturum arşivi

Her iki görünüm de doğrudan Regravity içinde yer alır ve yerel Antigravity verilerini salt okunur kipte okur — istemciye yama uygulamak veya yeniden başlatmak gerekmez:

- **Oturum kullanımı** — Yerel sohbet veritabanlarını tarayarak toplam token sayısını, önbellek isabet oranını, etkinlik ısı haritasını, günlük eğilimleri ve model ile çalışma alanına göre dağılımları özetler.
- **Oturumlar** — Başlıklar, mesajlar ve kod genelinde tam metin arama; çalışma alanına göre filtreleme ve sıralama (en yeni, en eski, projeye göre gruplanmış, boyut, mesaj sayısı); katlanabilir düşünme blokları, daraltılmış ardışık araç adımları ve **Araçları göster** anahtarıyla sohbet okuyucu (kopyalama ve `.md` dışa aktarımında da geçerlidir); aranabilir notlarla mesaj veya tüm oturum yer imleri; ve Windows Geri Dönüşüm Kutusu’na tekli ya da toplu temizleme.

<p align="center">
  <a href="../images/session-usage.webp"><img src="../images/session-usage.webp" width="49%" alt="Token özeti, etkinlik ısı haritası ve günlük eğilimleri gösteren oturum kullanımı panosu"></a>
  <a href="../images/sessions-archive.webp"><img src="../images/sessions-archive.webp" width="49%" alt="Koyu temada yer imleri, düşünme bloğu ve araç çağrısı anahtarıyla yerel oturum arşivi"></a>
  <br>
  <sub>Oturum kullanımı panosu (açık tema) ve yerel oturum arşivi okuyucusu (koyu tema).</sub>
</p>

## PowerShell

Komutları `regravity.exe` dosyasının bulunduğu klasörde çalıştırın.

Sağlayıcıları etkinleştirme ve devre dışı bırakma komutları Antigravity arayüzünü de İngilizceye çevirir. Türkçeyi korumak için `en` yerine `tr` yazın.

| İşlem | Komut |
| --- | --- |
| Dilleri listele | `.\regravity.exe locales` |
| Türkçe uygula | `.\regravity.exe apply --locale tr` |
| İngilizce ve oturum ölçümleri | `.\regravity.exe apply --locale en --session-metrics` |
| İngilizce ve düşünme düzeyi kaydırıcısı | `.\regravity.exe apply --locale en --effort-slider` |
| İngilizce ve yüzen durum çubuğu | `.\regravity.exe apply --locale en --floating-hud` |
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
