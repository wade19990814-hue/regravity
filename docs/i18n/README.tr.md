<div align="center">
  <h1><img src="../images/regravity.svg" width="100%" alt="Regravity · Google Antigravity"></h1>
  <p><strong>Google Antigravity’de model değiştirin, başka araçlarda başladığınız işe devam edin ve önemli kararları yeni sohbete taşıyın.</strong></p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Windows_x64-087F68?style=for-the-badge" alt="Windows x64 için en son Regravity sürümünü indir"></a>
    <a href="#antigravity-eklentisi"><img src="https://img.shields.io/badge/Plugin-Zero--Patch_(Win%2FmacOS%2FLinux)-1E66F5?style=for-the-badge" alt="Cross-platform zero-patch Antigravity plugin"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-26344D?style=for-the-badge&logo=github" alt="GitHub Sürümleri"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.42.0_tested-26344D?style=for-the-badge" alt="Antigravity App 2.42.0 ile test edildi">
    <a href="../../LICENSE"><img src="https://img.shields.io/badge/License-MIT-26344D?style=for-the-badge" alt="MIT Lisansı"></a>
  </p>
  <p>
    <sub>
      <a href="./README.zh-CN.md">简体中文</a> · <a href="../../README.md">English</a> · <a href="./README.zh-Hant.md">繁體中文</a> · <a href="./README.ja.md">日本語</a> · <a href="./README.ko.md">한국어</a> · <a href="./README.de.md">Deutsch</a> · <a href="./README.es.md">Español</a> · <a href="./README.fr.md">Français</a> · <a href="./README.pt-BR.md">Português (Brasil)</a> · <a href="./README.ru.md">Русский</a> · <strong>Türkçe</strong> · <a href="./README.vi.md">Tiếng Việt</a> · <a href="./README.it.md">Italiano</a> · <a href="./README.ar.md">العربية</a> · <a href="./README.id.md">Bahasa Indonesia</a> · <a href="./README.pl.md">Polski</a> · <a href="./README.cs.md">Čeština</a> · <a href="./README.hu.md">Magyar</a> · <a href="./README.bg.md">Български</a>
    </sub>
  </p>
</div>

[Hızlı başlangıç](#hızlı-başlangıç) · [Sohbet denetimleri](#sohbet-denetimleri) · [Hesaplar ve modeller](#hesaplar-ve-modeller) · [Oturumlar ve ağ](#oturumlar-ve-ağ) · [Eklenti](#antigravity-eklentisi) · [Güncelleme ve geri yükleme](#güncelleme-ve-geri-yükleme)

<table>
  <tr>
    <td width="45%" align="center" valign="top">
      <strong><a href="#hesaplar-ve-modeller">Gemini, ChatGPT veya Claude seçin</a></strong><br>
      <sub>Windows · regravity.exe</sub><br>
      <a href="../images/chat-model-menu.webp"><img src="../images/chat-model-menu.webp" width="100%" alt="Sohbet modeli seçicisi ve düşünme düzeyi kaydırıcısı"></a>
    </td>
    <td width="55%" align="center" valign="top">
      <strong><a href="#antigravity-eklentisi">Codex özetini yeni sohbete kopyalayın</a></strong><br>
      <sub>Eklenti · Windows / macOS / Linux</sub><br>
      <a href="../images/handoff-en.webp"><img src="../images/handoff-en.webp" width="100%" alt="Codex özetini yeni sohbete kopyalayın"></a><br>
      <strong><a href="#sohbet-denetimleri">Yalnızca sabitlenenlerle yeni sohbet başlatın</a></strong><br>
      <sub>Windows · regravity.exe</sub><br>
      <a href="../images/message-pins.webp"><img src="../images/message-pins.webp" width="100%" alt="Sohbet içi mesaj sabitleme paneli: Her Zaman/Sonraki 1x ekleme, özel pin ve Pinlerle yeni sohbet"></a>
    </td>
  </tr>
</table>

## Hızlı başlangıç

Regravity, tek başına veya yan yana çalışabilen iki biçimde sunulur:
- **[Antigravity eklentisi](#antigravity-eklentisi) (Windows / macOS / Linux, Antigravity 2.39+)** — istemciyi yamalamadan doğrudan Antigravity içinde çalışır, bu yüzden güncellemelerden sonra da sorunsuz devam eder.
- **`regravity.exe` (Windows x64)** — arayüz çevirileri, sohbet denetimleri, Google hesap geçişi, harici modeller ve yerleşik oturum/ağ araçları için taşınabilir kurulum penceresi. Ayarlarınız uygulandıktan sonra kapatabilirsiniz.

[regravity.exe dosyasını indirin](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe) ve doğrudan çalıştırın (sol alt menüde 19 kurulum dili mevcuttur):

1. **Kurulum klasörünü doğrulayın.** Antigravity özel bir dizine kuruluysa **Konumu değiştir** düğmesini kullanın.
2. **Dil ve özellikleri seçin.** **Dil** altında bir dil seçin (veya İngilizceyi koruyun) ve **Özellikler** altında istediğiniz seçenekleri etkinleştirin. Çeviri yalnızca arayüz metinlerini kapsar; istemlerinize ve sohbet geçmişinize dokunmaz.
3. **Antigravity'den çıkın ve uygulayın.** Çalışmanızı kaydedin, Antigravity'yi tamamen kapatın ve **Değişiklikleri uygula** düğmesine tıklayın. Antigravity yeniden açıldığında Regravity'yi kapatabilirsiniz.

> [!WARNING]
> Antigravity kapatıldığında sistem tepsisine küçülüyorsa önce tepsiden çıkın. **Çıkmaya zorla ve yeniden dene** etkin oturumları kesintiye uğratabilir ve kaydedilmemiş düzenlemeleri kaybetmenize yol açabilir.

<p align="center">
  <a href="../images/language-settings.webp"><img src="../images/language-settings.webp" width="63%" alt="Antigravity v2.42.0, kenar çubuğu gezintisi ve Basitleştirilmiş Çince seçimiyle Regravity kurulum penceresi"></a>
  <a href="../images/session-quota-before-first-call.webp"><img src="../images/session-quota-before-first-call.webp" width="35%" alt="Model seçicinin yanındaki halkanın üzerinde açılan oturum ölçümleri ve kalan model kotası paneli"></a>
</p>

<p align="center"><sub>Antigravity 2.42.0 kurulumu · Oturum metrikleri ve model kotaları</sub></p>

## Sohbet denetimleri

| Özellik | Ne işe yarar |
| --- | --- |
| **Oturum ölçümleri** | 5 saatlik ve haftalık kotaları, sıfırlanma saatlerini, bağlam kullanımını, hızı ve önbellek isabetlerini görmek için model seçicinin yanındaki halkanın üzerine gelin. |
| **Düşünme düzeyi kaydırıcısı** | Desteklenen düşünme düzeylerini doğrudan model seçici içinden ayarlayın. |
| **Yüzen durum çubuğu** | Arka plan görevlerini ve bekleyen onayları her zaman üstte kalan kompakt bir çubuktan takip edin; doğrudan o sohbete dönmek için herhangi bir satıra tıklayın. |
| **Sohbet içi mesaj sabitleme** | Mesajları, seçili alıntıları veya özel pinleri atlama çubuğuna sabitleyip tam paragrafa atlayın; panelde ekleme düğmesine bir kez tıklamak sonraki tur için, bir kez daha tıklamak her tur için etkinleştirir veya yalnızca pinlerinizle yeni sohbet başlatabilirsiniz. |
| **Sıkıştırma sonrası hafıza desteği** | Uzun bir sohbet sıkıştırıldıktan sonra bir sonraki turda son hedefleri, etkin adımları, sabitlenmiş kuralları ve çalışma alanı bağlamını otomatik olarak geri getirir. |
| **Güvenlik korkulukları** | Yıkıcı terminal komutlarını çalıştırmadan veya `.env` ve özel anahtarlar gibi hassas dosyalara erişmeden önce onay ister. |

İlk dört özellik **Değişiklikleri uygula** tıklandığında birlikte uygulanır. **Sıkıştırma sonrası hafıza desteği** ve **Güvenlik korkulukları** yeniden başlatma olmadan anında devreye girer ve Antigravity eklentisini de etkinleştirdiyseniz çift çalışmayı otomatik olarak önler.

<a href="../images/floating-hud.webp"><img src="../images/floating-hud.webp" width="100%" alt="Açık temada daraltılmış mini kapsüllü ve koyu temada yerleşik ayarlar çekmecesi açık yüzen durum çubuğu"></a>

## Hesaplar ve modeller

> [!IMPORTANT]
> İstemciyi yamalayan özellikler (çeviriler, sohbet denetimleri, hesap geçişi ve harici modeller) doğrulanmış bir Windows sürümünü hedefler — şu anda **Antigravity 2.42.0**. Bunlara güveniyorsanız Antigravity'yi güncellemeden önce uyumlu bir Regravity sürümünü bekleyin. Salt okunur görünümler ve eklenti istemci güncellemeleri boyunca çalışmaya devam eder.

- **Google hesapları**: Antigravity içinde oturum açın, ardından **Google hesapları** altında **Geçerli hesabı kaydet** düğmesine tıklayın. Kotaları yan yana görmek için başka hesaplar ekleyin ve yerel projeleri ve geçmişi koruyarak **Değiştir ve yeniden başlat** ile geçiş yapın.
- **ChatGPT ve özel hizmetler**: **Sağlayıcılar ve modeller** altında ChatGPT oturumu açın, yerel model geçitlerini tarayın veya OpenAI ve Anthropic uyumlu uç noktalar ekleyin. Modelleri listeden seçin, bağlantıları test edin, desteklenen ChatGPT modellerinde **Fast mode**'u açıp kapatın ve isteğe bağlı olarak Orchestrator yürütmesine izin verin.
- **Model yönlendirme**: **Model yönlendirme** altında, bir istek hız sınırına veya hataya takıldığında otomatik olarak yedek modellere geçmek için **Ana sohbet otomatik yedeği** seçeneğini ve ana sohbetinizi bölmeden salt okunur araştırma ya da arka plan başlık/özet çağrılarını daha hafif modellere göndermek için **Alt görev tasarruf yönlendirmesi** seçeneğini yapılandırın.
- **Anahtarlar ve gizlilik**: Her sağlayıcı, anahtarları veya model seçimleri silinmeden kapatılabilir. **Hesap bilgilerini gizle**, ekran görüntüsü almadan önce yolları, hesapları, adresleri ve günlükleri maskeler.

<p align="center">
  <a href="../images/google-accounts.webp"><img src="../images/google-accounts.webp" width="49%" alt="ULTRA, PRO ve FREE rozetleri ile grup bazlı halka kota göstergeli kayıtlı Google hesapları"></a>
  <a href="../images/providers.webp"><img src="../images/providers.webp" width="49%" alt="Hesap bilgileri gizlenmiş sağlayıcı anahtarları ve satır içi model seçimi"></a>
</p>

<p align="center">
  <a href="../images/model-routing.webp"><img src="../images/model-routing.webp" width="64%" alt="Model yönlendirme paneli: otomatik yedekleme zinciri, alt görev yönlendirme ve canlı etkinlik"></a>
</p>

<p align="center"><sub>Model yönlendirme: otomatik yedekleme ve alt görev tasarrufu (yeniden başlatmadan)</sub></p>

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

Bu araçlar salt okunurdur ve Antigravity'yi yamalamadan `regravity.exe` içinde ya da aşağıdaki eklentiyle doğrudan Antigravity içinde çalışır.

- **Oturum kullanımı**: Token toplamlarını, önbellek isabet oranını, tahmini API maliyetini, günlük etkinliği, model/çalışma alanı dağılımlarını ve önbellek sağlığı uyarılarını inceleyin.
- **Oturumlar ve Yerel Notlar**: Yerel sohbetlerde arama yapın, düşünme/araç bloklarını açıp kapatın, Markdown dışa aktarın veya eski oturumları Geri Dönüşüm Kutusu’na gönderin. Ayrı **Notlar** alt sayfası tarih, oturum kimliği/başlığı ve proje bilgisiyle yerel notlar saklar, pinleri tek tıkla nota dönüştürür ve Regravity Skill / MCP üzerinden Antigravity’nin erişimine açar.
- **Ağ testi**: Proxy/TUN yönlendirmesi ile IPv4/IPv6 çıkış bölgelerini inceleyin, yapay zekâ hizmetlerinin erişilebilirliğini kontrol edin, isteğe bağlı hız testi çalıştırın ve maskelenmiş bir tanılama raporu kopyalayın.

<p align="center">
  <a href="../images/sessions-archive.webp"><img src="../images/sessions-archive.webp" width="49%" alt="Koyu temada yer imleri, düşünme bloğu ve araç çağrısı anahtarıyla yerel oturum arşivi"></a>
  <a href="../images/sessions-notes.webp"><img src="../images/sessions-notes.webp" width="49%" alt="Koyu modda yerel Notlar sayfası: arama, proje/oturum etiketleri, Markdown içeriği ve kopyalama/gitme eylemleri"></a>
</p>

<p align="center">
  <a href="../images/session-usage.webp"><img src="../images/session-usage.webp" width="49%" alt="Token özeti, etkinlik ısı haritası ve günlük eğilim içeren oturum kullanımı panosu"></a>
  <a href="../images/network-check.webp"><img src="../images/network-check.webp" width="49%" alt="Gizlenmiş proxy ve IPv4/IPv6 çıkış bölgeleri, hız testi ve yapay zekâ servis erişilebilirliğini gösteren ağ kontrolü"></a>
</p>

## Antigravity eklentisi

**Windows, macOS ve Linux** için (**Antigravity 2.39+** ve **Node.js 22.5+**), [`plugins/regravity`](../../plugins/regravity/README.md) istemciyi değiştirmeden **Oturumlar ve notlar**, **Harici oturumlar** (Codex, Claude Code, Cursor, OpenCode), **Kullanım**, **Ağ testi**, **Özellikler** ve sohbet içinden erişilebilen araçları (sabitlenmiş sohbet mesajlarını ve notları okuma/kaydetme dâhil) doğrudan Antigravity'nin kenar çubuğuna ve yan paneline getirir.

- **Windows'ta `regravity.exe` ile**: **Yardımcı eklenti ve Skill** seçeneğini doğrudan **Özellikler** altından açabilirsiniz (isteğe bağlıdır; yerel düzenlemeler her zaman korunur ve değiştirilmemiş dosyaların otomatik güncellenmesi isteğe bağlıdır).
- **Bağımsız / macOS / Linux**: [GitHub Releases](https://github.com/wadewu-ml/regravity/releases) sayfasından `regravity-plugin-v<version>.zip` dosyasını indirip Antigravity eklenti klasörüne çıkarın veya otomatik olarak kurmak/güncellemek için aşağıdaki istemi herhangi bir Antigravity sohbetine yapıştırın:

```text
Regravity eklentisini benim için kur (veya güncelle): Node.js 22.5+ kurulu olduğunu doğrula, https://github.com/wadewu-ml/regravity adresinden yalnızca plugins/regravity dizinini genel Antigravity eklenti klasörüme (macOS/Linux'ta ~/.gemini/config/plugins/regravity, Windows'ta %USERPROFILE%\.gemini\config\plugins\regravity) indir, geçici dosyaları temizle ve ~/.gemini/config/config.json dosyasını elle düzenleme. Eklentinin ve regravity_studio sunucusunun hazır olduğunu doğrulayıp bana [Regravity](customization://regravity) bağlantısını ver.
```

Manuel kurulum ve `regravity.exe` ile karşılaştırma için **[Regravity Eklenti Kılavuzu](../../plugins/regravity/README.md)** sayfasına bakın.

## Güncelleme ve geri yükleme

- **Güncelleme**: Mavi nokta göründüğünde **Ayarlar** bölümünü kontrol edin veya `regravity.exe` dosyasını değiştirin. Bir Antigravity güncellemesinden sonra Regravity'yi yeniden açarak önceki dil ve özellik kurulumunuzu tek tıkla geri yükleyebilirsiniz.
- **Geri yükleme**: Çalışmanızı kaydedin, Antigravity'den çıkın ve **Ayarlar → Orijinali geri yükle** seçeneğini kullanın. `resources/app.asar.clean-backup` dosyasını yerinde tutun. Anında etkinleşen kancalar ve yardımcı eklenti **Özellikler** altından ayrı ayrı kapatılabilir.

<details>
<summary>PowerShell CLI, kaynaktan derleme ve sorun giderme</summary>

`en` yerine `.\regravity.exe locales` çıktısındaki herhangi bir dil kodunu yazabilirsiniz.

| Görev | Komut |
| --- | --- |
| Dilleri listele | `.\regravity.exe locales` |
| Türkçe uygula | `.\regravity.exe apply --locale tr` |
| Sohbet denetimlerini uygula | `.\regravity.exe apply --locale en --session-metrics --effort-slider --floating-hud --message-pins` |
| Modelleri etkinleştir / kapat | `.\regravity.exe apply --locale en --account-models` / `--account-models=false` |
| Hafıza desteği kancası | `.\regravity.exe rehydrate --enable` / `--disable` |
| Yardımcı eklenti | `.\regravity.exe plugin --install` / `--update` / `--remove` |
| Durum / tanılama / geri yükleme | `.\regravity.exe status` / `doctor` / `restore` |

- **Kaynaktan derleme** (Windows, PowerShell 7, Go 1.26.3+, Wails v2 CLI): `.\build.ps1 -Target gui` → `build/bin/regravity.exe`.

- **Başlangıçta WebView2 eksik uyarısı**: [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/en-us/microsoft-edge/webview2/#download) bileşenini kurup `regravity.exe` dosyasını yeniden başlatın.

</details>

---

## Sorumluluk reddi

1. Bu proje topluluk tarafından sürdürülen resmi olmayan bir çalışmadır; Google veya Antigravity ile bağlantılı değildir, onlar tarafından desteklenmez ya da yetkilendirilmemiştir.
2. Google Antigravity ve ilgili ticari markalar kendi sahiplerine aittir.
3. Bu araç kişisel ve eğitim amaçlı kullanım için sunulmaktadır. Lütfen ilgili yazılımların hizmet koşullarına uyduğunuzdan emin olun.

[MIT Lisansı](../../LICENSE) · [Çeviri kaynakları ve lisanslar](../../assets/patches/TRANSLATION-NOTICES.txt)
