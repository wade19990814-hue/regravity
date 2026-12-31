<div align="center">
  <h1><img src="../images/regravity.svg" width="100%" alt="Regravity · Google Antigravity"></h1>
  <p><em>Antigravity havalanır; Regravity onu yeniden kendi dilinize ve kontrolünüze getirir.</em></p>
  <p><strong>Google Antigravity’de model değiştirin, Codex / Claude Code / Cursor / OpenCode oturumlarına devam edin ve önemli kararları sohbetler boyunca koruyun.</strong></p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Windows_x64-087F68?style=for-the-badge" alt="Windows x64 için en son Regravity sürümünü indir"></a>
    <a href="#antigravity-eklentisi"><img src="https://img.shields.io/badge/Plugin-Zero--Patch_(Win%2FmacOS%2FLinux)-1E66F5?style=for-the-badge" alt="Çok platformlu yamasız Antigravity eklentisi"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-26344D?style=for-the-badge&logo=github" alt="GitHub Sürümleri"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.43.0_tested-26344D?style=for-the-badge" alt="Antigravity App 2.43.0 ile test edildi">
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
      <strong><a href="#antigravity-eklentisi">Bir Codex oturumuna Antigravity'de devam edin</a></strong><br>
      <sub>Eklenti · Windows / macOS / Linux</sub><br>
      <a href="../images/handoff-en.webp"><img src="../images/handoff-en.webp" width="100%" alt="Devir özetiyle bir Codex oturumuna Antigravity'de devam edin"></a><br>
      <strong><a href="#sohbet-denetimleri">Yeni sohbete yalnızca sabitlenenleri taşıyın</a></strong><br>
      <sub>Windows · regravity.exe</sub><br>
      <a href="../images/message-pins.webp"><img src="../images/message-pins.webp" width="100%" alt="Sohbet içi mesaj sabitleme paneli: Her Zaman/Sonraki 1x ekleme, özel pin ve Pinlerle yeni sohbet"></a>
    </td>
  </tr>
</table>

## Hızlı başlangıç

Platformunuza uyan kurulumu seçin — ikisi de aynı yerel pinleri ve notları paylaşır ve Windows’ta sorunsuz biçimde birlikte çalışır:

| Kurulum | Platform | En iyi kullanım |
| --- | --- | --- |
| **[Yamasız Eklenti](#antigravity-eklentisi)** | Windows / macOS / Linux (`Antigravity 2.39+`) | Codex / Claude Code / Cursor / OpenCode oturumlarına devam etme, yerel oturumları ve notları inceleme, kullanım analizi, ağ testi, hafıza desteği ve güvenlik kancaları ile sohbet araçları — istemciye hiç yama yapmadan güncellemeler boyunca çalışır. |
| **[Windows Uygulaması (`regravity.exe`)](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe)** | Windows x64 (`Antigravity 2.43.0`) | 18 arayüz çevirisi, kota halkası, düşünme düzeyi kaydırıcısı, sohbet içi mesaj sabitleme, yüzen durum çubuğu, çoklu Google hesabı geçişi, ChatGPT/özel sağlayıcılar ve canlı model yönlendirme. |
| **Uygulama + Yardımcı Eklenti** *(Windows’ta önerilir)* | Windows x64 | Tüm Windows masaüstü denetimlerinin yanında sohbet içinden pinlerinize ve notlarınıza doğrudan Skill + MCP erişimi ve otomatik kanca tekilleştirme. |

**Windows’ta (`regravity.exe`)**: [regravity.exe dosyasını indirin](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe) ve doğrudan çalıştırın:

1. **Kurulum klasörünü doğrulayın.** Antigravity özel bir yola kuruluysa **Konumu değiştir** düğmesine tıklayın.
2. **Özellikler** bölümünü açın. **Tümünü aç** yalnızca **Modeller ve oturumlar** bölümünü etkiler. **Arayüz tercihleri** altında bir fare işaretçisi seçin veya sistem varsayılanını koruyun. **Gelişmiş çeviri** altında bir dil seçin. Regravity, yerleşik 15 dilde seçim Antigravity diliyle eşleştiği sürece menülerdeki, sistem tepsisindeki ve iletişim kutularındaki eksik çevirileri tamamlar, çevrilmemiş metinleri çevirir ve ifadeleri iyileştirir. `ar`, `bg`, `hu` için Antigravity dilini **English** olarak bırakın. Çeviri kapalıyken bile kayan paneller güncel arayüz dilini izler. Girdileriniz ve sohbet geçmişiniz değişmez.
3. Antigravity’yi sistem tepsisi dahil tamamen kapatıp **Uygula ve yeniden başlat** düğmesine tıklayın. Antigravity yeniden açılınca Regravity’yi kapatabilirsiniz. **Anında etkinleşir** bölümündeki ayarlar yeniden başlatma gerektirmez.

**Başka bir kodlama aracından devam edin (tüm platformlar)**: [Yamasız eklentiyi](#antigravity-eklentisi) kurun, **Özellikler** altında **Harici oturumlar** seçeneğini açın ve yerel Codex, Claude Code, Cursor veya OpenCode oturumlarına salt okunur göz atmak için **Harici** sekmesini açın. Antigravity’ye temiz bir devir özeti taşımak için **Sohbete ekle** düğmesine tıklayın (veya **Devam etmek için kopyala** / **Yeni sohbet** / **Dışa aktar** için **`•••`** menüsünü açın; eklemeyi desteklemeyen ortamlarda doğrudan **Devam etmek için kopyala** görünür).

<p align="center">
  <a href="../images/language-settings.webp"><img src="../images/language-settings.webp" width="63%" alt="Regravity · Antigravity 2.43.0 · Yeniden başlatma gereksinimine göre gruplandırılmış özellikler, gelişmiş çeviri ve fare işaretçisi"></a>
  <a href="../images/session-quota-before-first-call.webp"><img src="../images/session-quota-before-first-call.webp" width="35%" alt="Model seçicinin yanındaki halkanın üzerinde açılan oturum ölçümleri ve kalan model kotası paneli"></a>
</p>

<p align="center"><sub>Antigravity 2.43.0 kurulum penceresi · Oturum ölçümleri ve model kota halkası</sub></p>

## Sohbet denetimleri

Sohbet ederken kotaları, düşünme düzeyini, kritik kararları ve arka plan görevlerini elinizin altında tutun. Bunları `regravity.exe` içindeki **Özellikler** bölümünden etkinleştirin:

| Özellik | Nasıl kullanılır |
| --- | --- |
| **Oturum ölçümleri** | 5 saatlik ve haftalık kotaları, sıfırlanma saatlerini, bağlam kullanımını, hızı ve önbellek isabetlerini görmek için model seçicinin yanındaki halkanın üzerine gelin. |
| **Düşünme düzeyi kaydırıcısı** | Model seçiciyi açın ve desteklenen düşünme düzeyleri arasında doğrudan geçiş yapmak için kaydırıcıyı sürükleyin. |
| **Sohbet içi mesaj sabitleme** | Sol atlama çubuğuna sabitlemek için herhangi bir mesajdaki pin simgesine tıklayın (veya bir alıntıyı seçin); tam paragrafa atlamak için pin panelini açın, özel pin eklemek için `+` düğmesine tıklayın, **Sonraki 1×** için **Ekle** düğmesine bir kez veya **Her zaman** için tekrar tıklayın, ya da yalnızca pinlerinizi taşımak için **Pinlerle yeni sohbet** seçeneğini kullanın. |
| **Yüzen durum çubuğu** | Başka pencerelerde çalışırken her zaman üstte kalan kompakt bir çubuğu görünür tutun; doğrudan o sohbete dönmek için herhangi bir göreve veya bekleyen onaya tıklayın. |
| **Sıkıştırma sonrası hafıza desteği** | Yeniden başlatma olmadan anında çalışır: uzun bir sohbet sıkıştırıldıktan sonra bir sonraki turda son hedefleri, etkin adımları ve sabitlenmiş kuralları otomatik olarak geri getirir. |
| **Güvenlik korkulukları** | Yeniden başlatma olmadan anında çalışır: yıkıcı terminal komutlarını çalıştırmadan veya `.env` ile özel anahtarlara erişmeden önce onay ister. |

<a href="../images/floating-hud.webp"><img src="../images/floating-hud.webp" width="100%" alt="Açık temada daraltılmış mini kapsüllü ve koyu temada yerleşik ayarlar çekmecesi açık yüzen durum çubuğu"></a>

## Hesaplar ve modeller

Birden fazla Google hesabını yönetin, ChatGPT aboneliklerini veya OpenAI/Anthropic uyumlu API’leri bağlayın ve tek bir çalışma alanından otomatik yedekleme ya da tasarruf amaçlı yönlendirme yapılandırın.

> [!IMPORTANT]
> İstemciyi yamalayan özellikler (çeviriler, sohbet katmanları, hesap geçişi ve harici modeller) doğrulanmış bir Windows sürümünü hedefler — şu anda **Antigravity 2.43.0**. Salt okunur görünümler ve eklenti istemci güncellemeleri boyunca çalışmaya devam eder.

- **Google hesapları**: Antigravity içinde oturum açın, ardından **Google hesapları** altında **Geçerli hesabı kaydet** düğmesine tıklayın. Canlı kotaları yan yana karşılaştırmak için birden fazla hesap kaydedin ve yerel projeleri ya da geçmişi kaybetmeden **Değiştir ve yeniden başlat** ile geçiş yapın.
- **ChatGPT ve özel hizmetler**: **Sağlayıcılar ve modeller** altında ChatGPT oturumu açın, yerel model geçitlerini tarayın veya OpenAI/Anthropic uyumlu uç noktalar ekleyin. Modelleri listeden seçin, bağlantıları test edin, **Fast mode** seçeneğini açıp kapatın ve isteğe bağlı olarak Orchestrator yürütmesini etkinleştirin.
- **Model yönlendirme**: **Model yönlendirme** altında, hız sınırı veya hata durumunda otomatik olarak yedek modellere geçmek için **Ana sohbet otomatik yedeği** seçeneğini ve salt okunur araştırma ya da başlık/özet çağrılarını daha hafif modellere göndermek için **Alt görev tasarruf yönlendirmesi** seçeneğini açın. Değişiklikler Antigravity’yi yeniden başlatmadan anında kaydedilir.
- **Gizlilik maskesi**: Ekran görüntüsü almadan önce yolları, hesapları, hizmet adreslerini ve günlükleri maskelemek için sol alttaki **Hesap bilgilerini gizle** seçeneğini açın.

<p align="center">
  <a href="../images/google-accounts.webp"><img src="../images/google-accounts.webp" width="49%" alt="ULTRA, PRO ve FREE rozetleri ile grup bazlı halka kota göstergeli kayıtlı Google hesapları"></a>
  <a href="../images/providers.webp"><img src="../images/providers.webp" width="49%" alt="Hesap bilgileri gizlenmiş sağlayıcı anahtarları ve satır içi model seçimi"></a>
</p>

<p align="center">
  <a href="../images/model-routing.webp"><img src="../images/model-routing.webp" width="64%" alt="Model yönlendirme paneli: otomatik yedekleme zinciri, alt görev yönlendirme ve canlı etkinlik"></a>
</p>

<p align="center"><sub>Model yönlendirme: ana sohbet otomatik yedeği ve alt görev tasarruf yönlendirmesi (yeniden başlatmadan)</sub></p>

<details>
<summary>Fast mode ve Orchestrator model seçici ekran görüntüleri</summary>

<table>
  <tr>
    <td width="40%" valign="middle">
      <p align="center">
        <a href="../images/chat-fast-mode.webp"><img src="../images/chat-fast-mode.webp" width="360" alt="GPT-6.2 Sol için hızlı mod ipucu: 2× hız ve daha yüksek kullanım"></a><br>
        <sub>GPT-6.2 Sol için hızlı mod ipucu</sub>
      </p>
    </td>
    <td width="60%" valign="middle">
      <p align="center">
        <a href="../images/orchestrator-models.webp"><img src="../images/orchestrator-models.webp" width="570" alt="Orchestrator ayarları: Gemini 4 Neon planlar, GPT-6.2 Sol yürütür"></a><br>
        <sub>Orchestrator: Gemini 4 Neon planlar, GPT-6.2 Sol yürütür</sub>
      </p>
    </td>
  </tr>
</table>

</details>

## Oturumlar ve ağ

Bu araçlar Antigravity’yi yamalamadan çalışır — `regravity.exe` içinde ya da aşağıdaki eklentiyle doğrudan Antigravity içinde.

- **Oturumlar**: Yerel sohbetlerde tam metin araması yapın, düşünme ve araç bloklarını açıp kapatın, devir özetleri kopyalayın, Markdown dışa aktarın veya eski oturumları güvenle işletim sisteminin Geri Dönüşüm Kutusu’na taşıyın.
- **Yerel Notlar**: **Notlar** alt sayfasına geçerek yeniden kullanılabilir Markdown notları (zaman damgası, kaynak oturum ve proje bilgisiyle) oluşturun, arayın, düzenleyin ve kopyalayın; sabitlenmiş herhangi bir öğeyi tek tıkla nota dönüştürün (**Not olarak kaydet**) ve Antigravity’nin Regravity Skill üzerinden sohbette not okuyup kaydetmesine izin verin.
- **Oturum kullanımı**: Token toplamlarını, önbellek isabet oranını, tahmini API maliyetini, günlük etkinlik ısı haritasını, model/çalışma alanı dağılımlarını ve önbellek sağlığı uyarılarını inceleyin.
- **Ağ testi**: Proxy/TUN yönlendirmesini, **IPv4 / IPv6** çıkış bilgilerini (bölge, İSS, ASN) ve Antigravity ile yapay zekâ hizmetlerine erişimi kontrol edin. ChatGPT, Claude ve Cloudflare çıkış adreslerini karşılaştırın, isteğe bağlı olarak **UDP/STUN ve üst DNS/ECS** sızıntılarını denetleyin, hız testi yapın ve hassas bilgileri gizlenmiş bir rapor kopyalayın. Proxy açıkça belirtilirse sistem DNS ve UDP testleri atlanır. İsteğe bağlı IPv4 STUN testi genel IP adresinizi açığa çıkarabilir ve tarayıcıdaki WebRTC bağlantısını sınamaz. Yanıt alınamazsa sonuç belirsizdir.

<p align="center">
  <a href="../images/sessions-archive.webp"><img src="../images/sessions-archive.webp" width="49%" alt="Koyu temada yer imleri, Notlar sekmesi, düşünme bloğu ve araç çağrısı anahtarıyla yerel oturum arşivi"></a>
  <a href="../images/sessions-notes.webp"><img src="../images/sessions-notes.webp" width="49%" alt="Koyu modda yerel Notlar sayfası: arama, proje/oturum etiketleri, Markdown içeriği ve kopyalama/gitme eylemleri"></a>
</p>

<p align="center"><sub>Oturum arşivi ve bağımsız Yerel Notlar (tek tıkla pinden nota dönüştürme ve Skill erişimi)</sub></p>

<p align="center">
  <a href="../images/session-usage.webp"><img src="../images/session-usage.webp" width="49%" alt="Token özeti, günlük eğilim ve modele göre kullanım"></a>
  <a href="../images/network-check.webp"><img src="../images/network-check.webp" width="49%" alt="Gizlenmiş proxy ve IPv4/IPv6 çıkış bölgeleri, hız testi ve yapay zekâ servis erişilebilirliğini gösteren ağ kontrolü"></a>
</p>

<p align="center"><sub>Oturum kullanımı analizi · Ağ testi ve hız testi</sub></p>

## Antigravity eklentisi

- **Windows’ta `regravity.exe` ile**: Antigravity’nin doğrudan sohbet içinde **sohbet pinlerinizi** (enjekte edilmeyen pinler dâhil) ve **yerel notlarınızı** aramasını, okumasını ve güncellemesini sağlayan **Skill + MCP köprüsüdür**. **Özellikler** altında **Regravity yardımcı eklentisi (Skill + MCP)** seçeneğini açın (veya **Oturumlar → Notlar** içinden **Skill ve MCP kur** düğmesine tıklayın). Değiştirilmemiş eklenti dosyaları Regravity güncellendiğinde otomatik olarak eşitlenir; yerel düzenlemeleriniz ise siz üzerine yazmayı seçene kadar korunur (Geri Dönüşüm Kutusu yedeğiyle).
- **macOS / Linux / yamasız kurulumlarda** (**Antigravity 2.39+** ve **Node.js 22.5+**): [`plugins/regravity`](../../plugins/regravity/README.md), tam yamasız sürüm olarak bağımsız çalışır (5 sekmeli kenar çubuğu + arka plan kancaları + Skill/MCP). [GitHub Releases](https://github.com/wadewu-ml/regravity/releases) sayfasından `regravity-plugin-v<version>.zip` dosyasını indirip Antigravity eklenti klasörüne çıkarın veya otomatik kurmak/güncellemek için aşağıdaki istemi herhangi bir Antigravity sohbetine yapıştırın:

```text
Regravity eklentisini benim için kur (veya güncelle): Node.js 22.5+ kurulu olduğunu doğrula, https://github.com/wadewu-ml/regravity adresinden yalnızca plugins/regravity dizinini genel Antigravity eklenti klasörüme (macOS/Linux'ta ~/.gemini/config/plugins/regravity, Windows'ta %USERPROFILE%\.gemini\config\plugins\regravity) indir, geçici dosyaları temizle ve ~/.gemini/config/config.json dosyasını elle düzenleme. Eklentinin ve regravity_studio MCP sunucusunun hazır olduğunu doğrulayıp bana [Regravity](customization://regravity) bağlantısını ver.
```

Etkinleştirildikten sonra doğrudan Antigravity sohbetinde sorabilirsiniz: *"Yerel notlarımda kimlik doğrulama tasarımını ara"*, *"Bu kararı yerel not olarak kaydet"*, *"Bu kuralı geçerli oturuma sabitle"* veya *"Yapay zekâ ağ bağlantımı kontrol et"*. Manuel kurulum ve özellik karşılaştırması için **[Regravity Eklenti Kılavuzu](../../plugins/regravity/README.md)** sayfasına bakın.

## Güncelleme ve geri yükleme

- **Güncelleme**: Mavi nokta göründüğünde **Ayarlar** bölümünü kontrol edin veya `regravity.exe` dosyasını değiştirin. Bir Antigravity güncellemesinden sonra Regravity’yi yeniden açarak dilinizi ve özelliklerinizi tek tıkla geri yükleyebilirsiniz.
- **Geri yükleme**: Antigravity’den çıkın ve **Ayarlar → Orijinali geri yükle** seçeneğini kullanın (`resources/app.asar.clean-backup` dosyasını yerinde tutun). Anında etkinleşen kancalar ve yardımcı eklenti **Özellikler** altından bağımsız olarak kapatılabilir.

<details>
<summary>CLI komutları, kaynaktan derleme ve sorun giderme</summary>

Geçerli çeviri ayarını korumak için `--locale` seçeneğini atlayın. Antigravity dilini izlemek için `--locale en` kullanın veya `.\regravity.exe locales` komutunun listelediği paketlerden birini seçin.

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
