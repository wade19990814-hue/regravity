<div align="center">
  <h1><img src="../images/regravity.svg" width="100%" alt="Regravity · Google Antigravity · Windows x64"></h1>
  <p><em>Antigravity havalanır; Regravity onu yeniden kendi dilinize ve kontrolünüze getirir.</em></p>
  <p><strong>Google Antigravity</strong> için geliştirme paketi: Windows masaüstü aracıyla 18 arayüz çevirisi, sohbet içi kota göstergesi, düşünme düzeyi kaydırıcısı, yüzen durum çubuğu, hesap değiştirme ve harici modeller/yönlendirme — ayrıca oturumlar, kullanım, ağ testi ve güvenlik korkulukları için yamasız çok platformlu eklenti.</p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Latest_(Windows_x64)-087F68?style=for-the-badge" alt="Windows x64 için en son Regravity sürümünü indir"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-26344D?style=for-the-badge&logo=github" alt="GitHub Sürümleri"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.41.1_tested-26344D?style=for-the-badge" alt="Antigravity App 2.41.1 ile test edildi">
    <a href="../../LICENSE"><img src="https://img.shields.io/badge/License-MIT-26344D?style=for-the-badge" alt="MIT Lisansı"></a>
  </p>
  <p>
    <sub>
      <a href="./README.zh-CN.md">简体中文</a> · <a href="../../README.md">English</a> · <a href="./README.zh-Hant.md">繁體中文</a> · <a href="./README.ja.md">日本語</a> · <a href="./README.ko.md">한국어</a> · <a href="./README.de.md">Deutsch</a> · <a href="./README.es.md">Español</a> · <a href="./README.fr.md">Français</a> · <a href="./README.pt-BR.md">Português (Brasil)</a> · <a href="./README.ru.md">Русский</a> · <strong>Türkçe</strong> · <a href="./README.vi.md">Tiếng Việt</a> · <a href="./README.it.md">Italiano</a> · <a href="./README.ar.md">العربية</a> · <a href="./README.id.md">Bahasa Indonesia</a> · <a href="./README.pl.md">Polski</a> · <a href="./README.cs.md">Čeština</a> · <a href="./README.hu.md">Magyar</a> · <a href="./README.bg.md">Български</a>
    </sub>
  </p>
</div>

[Hızlı başlangıç](#hızlı-başlangıç) · [Sohbet denetimleri](#sohbet-denetimleri) · [Hesaplar ve modeller](#hesaplar-ve-modeller) · [Oturumlar ve ağ](#oturumlar-ve-ağ) · [Eklenti](#antigravity-eklentisi) · [Güncelleme ve geri yükleme](#güncelleme-ve-geri-yükleme) · [CLI](#powershell)

<p align="center">
  <a href="../images/chat-model-menu.webp"><img src="../images/chat-model-menu.webp" width="34%" alt="Sohbet modeli seçicisi ve düşünme düzeyi kaydırıcısı"></a>
  <a href="../images/session-quota-before-first-call.webp"><img src="../images/session-quota-before-first-call.webp" width="36%" alt="Model seçicinin yanındaki halkanın üzerinde açılan oturum ölçümleri ve kalan model kotası paneli"></a>
</p>

<p align="center"><sub>Sohbet modeli seçicisi ve düşünme düzeyi kaydırıcısı · Oturum metrikleri ve model kotaları</sub></p>

## Hızlı başlangıç

> [!TIP]
> **Regravity'yi kullanmanın iki yolu (tek başına veya çakışmadan birlikte):**
> - **`regravity.exe` masaüstü kurulum aracı (Windows x64, aşağıda)** — istemci düzeyindeki geliştirmeleri tek seferde uygular (18 arayüz çevirisi, sohbette kota halkası, düşünme kaydırıcısı, yüzen durum çubuğu, Google çoklu hesap geçişi ve dış modeller / yönlendirme) ve bağımsız oturum/ağ görünümleri sunar. Uyguladıktan sonra kapatabilirsiniz.
> - **[Regravity Eklentisi](#antigravity-eklentisi) (Windows / macOS / Linux, Antigravity 2.39+)** — Antigravity'nin sol kenar çubuğunda ve yan panelinde çalışan yamasız eklenti (Oturumlar, Kullanım ve önbellek sağlığı, Ağ ve hız testi, Ajan araçları, sıkıştırma sonrası hafıza desteği ve güvenlik korumaları); istemci güncellemelerinde korunur.

**Windows x64** için [regravity.exe dosyasını indirin](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe) ve kurulum yapmadan doğrudan çalıştırın. Ayar penceresi sol alttan değiştirilebilen 19 dili destekler.

1. **Klasörü doğrulayın.** Gerekirse **Konumu değiştir** ile `Antigravity.exe` dosyasını içeren klasörü seçin.
2. **Ayarlarınızı seçin.** **Dil** altında 18 çeviriden birini seçin veya İngilizceyi koruyun. **Özellikler** altında yalnızca istediğiniz denetimleri etkinleştirin. Çeviri, istemlerinize ve sohbet geçmişinize dokunmaz.
3. **Çalışmanızı kaydedin** ve Antigravity'den çıkın. **Değişiklikleri uygula** düğmesine tıklayın. Antigravity yeniden açıldığında Regravity'yi kapatabilirsiniz.

> [!WARNING]
> Antigravity sistem tepsisinde çalışmaya devam ediyorsa oradan çıkın. **Çıkmaya zorla ve yeniden dene** oturumları kesintiye uğratabilir ve kaydedilmemiş düzenlemelerin kaybolmasına yol açabilir.

<p align="center">
  <a href="../images/language-settings.webp"><img src="../images/language-settings.webp" width="63%" alt="Antigravity v2.40.0, kenar çubuğu gezintisi ve Basitleştirilmiş Çince seçimiyle Regravity kurulum penceresi"></a>
</p>

<p align="center"><sub>Antigravity 2.40.0 kurulumu</sub></p>

## Sohbet denetimleri

| Özellikler'de etkinleştirin | Nerede kullanılır |
| --- | --- |
| **Oturum ölçümleri** | 5 saatlik ve haftalık kotalar ile sıfırlanma saatlerini görmek için model seçicinin yanındaki halkanın üzerine gelin. Çağrı sonrasında bağlam kullanımını, hızı, önbellek isabetlerini ve ilk tokene kadar geçen süreyi inceleyin. |
| **Düşünme düzeyi kaydırıcısı** | Model menüsünü açın, desteklenen bir düzeye sürükleyin ve uygulamak için bırakın. |
| **Yüzen durum çubuğu** | Arka plandaki sohbetleri izleyin, onay isteklerini fark edin ve ilgili sohbete dönmek için bir satıra tıklayın. Çubuğu daraltın veya çekmecesinden opaklık ve sesi ayarlayın. |
| **Sıkıştırma sonrası hafıza desteği** | Uzun bir sohbet sıkıştırıldıktan sonraki ilk çağrıya isteklerin, etkin adımların, son hataların, dosyaların ve mevcut Git durumunun tek seferlik bir özetini ekler. |

İlk üç denetim **Değişiklikleri uygula** tıklandığında `app.asar` dosyasını yamalar. **Sıkıştırma sonrası hafıza desteği** yeniden başlatma gerektirmeden anında devreye girer: Node.js, Python 3 veya PowerShell ile `~/.gemini/config/hooks.json` içine bir `PreInvocation` kancası kaydeder, gizli bilgileri süzer ve özeti 16 KiB ile sınırlar (çalışma alanı ayrıntılarını bağlama eklemek istemiyorsanız kapalı tutun). [Regravity Eklentisi](#antigravity-eklentisi) ile birlikte kurulduğunda durumu paylaşarak çift eklemeyi önler.

<a href="../images/floating-hud.webp"><img src="../images/floating-hud.webp" width="100%" alt="Açık temada daraltılmış mini kapsüllü ve koyu temada yerleşik ayarlar çekmecesi açık yüzen durum çubuğu"></a>

<p align="center">
  <a href="../images/thinking-effort-high.webp"><img src="../images/thinking-effort-high.webp" width="45%" alt="Düşünme düzeyi yüksek olarak ayarlanmış model seçici"></a>
  <a href="../images/thinking-effort-max.webp"><img src="../images/thinking-effort-max.webp" width="45%" alt="Düşünme düzeyi en yüksek olarak ayarlanmış model seçici"></a>
</p>

<p align="center"><sub>Yüksek ve en yüksek düşünme düzeylerini karşılaştırın</sub></p>

## Hesaplar ve modeller

> [!IMPORTANT]
> İstemciyi yamalayan özellikler (arayüz çevirisi, sohbet denetimleri, Google hesap geçişi ve harici modeller) doğrulanmış bir Antigravity derlemesi gerektirir (şu anda Windows x64 üzerinde **2.41.1**). Harici modellere veya hesap geçişine güveniyorsanız uyumlu sürüm çıkana kadar güncellemeyi erteleyin; yamasız araçlar (Oturumlar, Kullanım, Ağ testi, Hafıza desteği ve [Regravity Eklentisi](#antigravity-eklentisi)) güncellemelerden etkilenmez.

- **Google hesapları**: Antigravity içinde oturum açın, ardından **Google hesapları** bölümünde **Geçerli hesabı kaydet** düğmesine tıklayın. Yerel projeleri ve geçmişi paylaşan ek hesaplar eklemek için **Google hesabı ekle** düğmesini kullanın, `FREE`/`PRO`/`ULTRA` kademelerini ve kotaları inceleyin ve **Değiştir ve yeniden başlat** ile geçiş yapın.
- **ChatGPT ve özel hizmetler**: **Sağlayıcılar ve modeller** bölümünde ChatGPT oturumu açın, yerel sunucuları bulmak için **Yereli tara** (`扫描本机`) düğmesini kullanın veya özel hizmetler ekleyin (**Chat Completions**, **Responses** ya da **Anthropic Messages**). Modelleri seçin, **Seçilenleri test et** ile toplu doğrulayın, **Fast mode**'u ve isteğe bağlı Orchestrator yürütmesini yönetin.
- **Model yönlendirme**: **Model yönlendirme** (`模型调度`) altında **ana sohbet otomatik yedeği** (429/kota/5xx geçişi, isteğe bağlı ChatGPT hesap dönüşümü, modele özel zincirler ve bekleme süresi) ile **alt görev tasarruf yönlendirmesi** (salt okunur araştırma alt ajanları ve arka plan başlık/özetleri, görev bazlı düşünme seviyesi ve hata durumunda orijinal modele otomatik dönüş) birbirinden bağımsız çalışır.
- **Gizlilik ve temizlik**: Her sağlayıcının bağımsız bir anahtarı vardır; kapatıldığında kayıtlı anahtarlar ve seçimler korunur. **Hesap bilgilerini gizle** uygulama genelinde yolları, hesapları, URL'leri, IP adreslerini ve günlükleri maskeler.

<p align="center">
  <a href="../images/google-accounts.webp"><img src="../images/google-accounts.webp" width="49%" alt="ULTRA, PRO ve FREE rozetleri ile grup bazlı halka kota göstergeli kayıtlı Google hesapları"></a>
  <a href="../images/providers.webp"><img src="../images/providers.webp" width="49%" alt="Hesap bilgileri gizlenmiş sağlayıcı anahtarları ve satır içi model seçimi"></a>
</p>

<table>
  <tr>
    <td width="40%" valign="middle">
      <p align="center">
        <a href="../images/chat-fast-mode.webp"><img src="../images/chat-fast-mode.webp" width="360" alt="GPT-6.2 Sol için hızlı mod ipucu: 2× hız ve daha yüksek kullanım"></a><br>
        <sub>GPT-6.2 Sol için hızlı mod ipucu: 2× hız ve daha yüksek kullanım</sub>
      </p>
    </td>
    <td width="60%" valign="middle">
      <p align="center">
        <a href="../images/orchestrator-models.webp"><img src="../images/orchestrator-models.webp" width="570" alt="Orchestrator ayarları: Gemini 4 Neon planlar, GPT-6.2 Sol yürütür"></a><br>
        <sub>Orchestrator ayarları: Gemini 4 Neon planlar, GPT-6.2 Sol yürütür</sub>
      </p>
    </td>
  </tr>
</table>

## Oturumlar ve ağ

Bu salt okunur araçlar Antigravity'ye yama uygulamadan doğrudan `regravity.exe` penceresinde veya aşağıdaki [Regravity Eklentisi](#antigravity-eklentisi) ile doğrudan Antigravity içinde çalışır.

- **Oturum kullanımı**, toplam token sayılarını, önbellek isabetlerini, güne göre etkinliği ve modele göre kullanımı gösterir. Son sohbetleri çalışma alanına veya anahtar sözcüğe göre filtreleyin.
- **Oturumlar**, yerel geçmişte arama yapar. Markdown okuyun, düşünme bloklarını ve araç çağrılarını daraltın, notlarla yer imi ekleyin, Markdown olarak dışa aktarın veya eski oturumları Geri Dönüşüm Kutusu'na taşıyın.
- **Ağ testi**, proxy ayarlarını ve IPv4/IPv6 bölgelerini karşılaştırır. YZ hizmeti denetimlerini veya yayın siteleriyle birlikte tam testi çalıştırın, hız ile gecikme dalgalanmasını ölçün ve maskelenmiş raporu kopyalayın.

<p align="center">
  <a href="../images/session-usage.webp"><img src="../images/session-usage.webp" width="49%" alt="Token özeti, etkinlik ısı haritası ve günlük eğilim içeren oturum kullanımı panosu"></a>
  <a href="../images/sessions-archive.webp"><img src="../images/sessions-archive.webp" width="49%" alt="Koyu temada yer imleri, düşünme bloğu ve araç çağrısı anahtarıyla yerel oturum arşivi"></a>
</p>

<p align="center">
  <a href="../images/network-check.webp"><img src="../images/network-check.webp" width="58%" alt="Gizlenmiş proxy ve IPv4/IPv6 çıkış bölgeleri, hız testi ve yapay zekâ servis erişilebilirliğini gösteren ağ kontrolü"></a>
</p>

## Antigravity eklentisi

**Windows, macOS ve Linux** üzerinde (**Antigravity 2.39+** ve **Node.js 22.5+**), [`plugins/regravity`](../../plugins/regravity/README.md) içindeki yamasız eklenti `app.asar` dosyasına dokunmadan doğrudan Antigravity sol kenar çubuğundan veya yan panelden (`+` menüsü) açılır:

- **4 sekmeli çalışma alanı ve Ajan araçları**: Yerel **Oturumlar** (yer imi notları, sohbete devir kapsülü ekleme, `~/Downloads` klasörüne `.md` aktarma), **Kullanım ve önbellek sağlığı**, **Ağ kontrolü ve Cloudflare hız testi** ya da doğrudan sohbetten Ajan çağrısı (`~115 token` boşta bağlam yükü).
- **Anında etkinleşen kancalar**: **Sıkıştırma sonrası hafıza desteği** (varsayılan AÇIK), **Uzun görev bitiş bildirimi** ve **Yıkıcı komut / hassas dosya onayı** anahtarlarını yeniden başlatmadan değiştirin (kapalıyken `0 ms` ek yük).

**Antigravity Ajanı ile tek tıkla kurulum veya güncelleme (bu istemi sohbete yapıştırın):**

```text
Regravity eklentisini benim için kur (veya güncelle): Node.js 22.5+ kurulu olduğunu doğrula, https://github.com/wadewu-ml/regravity adresinden yalnızca plugins/regravity dizinini genel Antigravity eklenti klasörüme (macOS/Linux'ta ~/.gemini/config/plugins/regravity, Windows'ta %USERPROFILE%\.gemini\config\plugins\regravity) indir, geçici dosyaları temizle ve ~/.gemini/config/config.json dosyasını elle düzenleme. Eklentinin ve regravity_studio sunucusunun hazır olduğunu doğrulayıp bana [Regravity](customization://regravity) bağlantısını ver.
```

Manuel kurulum ve `regravity.exe` ile karşılaştırma için **[Regravity Eklenti Kılavuzu](../../plugins/regravity/README.md)** sayfasına bakın.

## Güncelleme ve geri yükleme

- **Güncelleme**: Mavi nokta göründüğünde **Ayarlar** üzerinden güncelleyin veya çalıştırılabilir dosyayı değiştirin. İstemci ya da araç güncellemesinden sonra Regravity'yi yeniden açıp **Yeniden uygula** düğmesine tıklayın. Kurulum penceresini açmak, etkinleştirilmiş hafıza desteğini de yeniler.
- **Geri yükleme**: Çalışmanızı kaydedin, Antigravity'den çıkın ve **Ayarlar → Orijinali geri yükle** seçeneğini kullanın. `resources/app.asar.clean-backup` dosyasını yerinde tutun. Hafıza desteğini kaldırmak için **Özellikler** altından ayrıca kapatın.

## PowerShell

`en` yerine `.\regravity.exe locales` çıktısındaki herhangi bir dil kodunu kullanabilirsiniz.

| Görev | Komut |
| --- | --- |
| Dil kodlarını listele | `.\regravity.exe locales` |
| Türkçe uygula | `.\regravity.exe apply --locale tr` |
| Ölçümler / kaydırıcı / durum çubuğu | `.\regravity.exe apply --locale en --session-metrics --effort-slider --floating-hud` |
| Sağlayıcıları etkinleştir / kapat | `.\regravity.exe apply --locale en --account-models` / `.\regravity.exe apply --locale en --account-models=false` |
| Sıkıştırma sonrası hafıza desteği | `.\regravity.exe rehydrate --enable` / `.\regravity.exe rehydrate --disable` |
| Durum / tanılama / geri yükleme | `.\regravity.exe status` / `doctor` / `restore` |

- **Kaynaktan derleme** (Windows, PowerShell 7, Go 1.26.3+, Wails v2 CLI): `.\build.ps1 -Target gui` → `build/bin/regravity.exe`.

## Sorun giderme

- **Başlangıçta WebView2 eksik uyarısı** — [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/en-us/microsoft-edge/webview2/#download) bileşenini kurup `regravity.exe` dosyasını yeniden başlatın.

---

## Sorumluluk reddi

1. Bu proje topluluk tarafından sürdürülen resmi olmayan bir çalışmadır; Google veya Antigravity ile bağlantılı değildir, onlar tarafından desteklenmez ya da yetkilendirilmemiştir.
2. Google Antigravity ve ilgili ticari markalar kendi sahiplerine aittir.
3. Bu araç kişisel ve eğitim amaçlı kullanım için sunulmaktadır. Lütfen ilgili yazılımların hizmet koşullarına uyduğunuzdan emin olun.

[MIT Lisansı](../../LICENSE) · [Çeviri kaynakları ve lisanslar](../../assets/patches/TRANSLATION-NOTICES.txt)
