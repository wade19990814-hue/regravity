<div align="center">
  <h1><img src="../images/regravity.svg" width="100%" alt="Regravity · Google Antigravity · Windows x64"></h1>
  <p><em>Antigravity vzlétá; Regravity ho vrací do vašeho jazyka a pod vaši kontrolu.</em></p>
  <p>Sada vylepšení pro <strong>Google Antigravity</strong>: desktopový nástroj pro Windows s 18 překlady rozhraní, kvótami v chatu, posuvníkem hloubky uvažování, plovoucí lištou, přepínáním účtů a externími modely/směrováním — plus multiplatformní plugin bez patchování pro relace, využití, test sítě a bezpečnostní pojistky.</p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Latest_(Windows_x64)-087F68?style=for-the-badge" alt="Stáhnout nejnovější Regravity pro Windows x64"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-26344D?style=for-the-badge&logo=github" alt="Vydání na GitHubu"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.41.1_tested-26344D?style=for-the-badge" alt="Ověřeno s Antigravity App 2.41.1">
    <a href="../../LICENSE"><img src="https://img.shields.io/badge/License-MIT-26344D?style=for-the-badge" alt="Licence MIT"></a>
  </p>
  <p>
    <sub>
      <a href="./README.zh-CN.md">简体中文</a> · <a href="../../README.md">English</a> · <a href="./README.zh-Hant.md">繁體中文</a> · <a href="./README.ja.md">日本語</a> · <a href="./README.ko.md">한국어</a> · <a href="./README.de.md">Deutsch</a> · <a href="./README.es.md">Español</a> · <a href="./README.fr.md">Français</a> · <a href="./README.pt-BR.md">Português (Brasil)</a> · <a href="./README.ru.md">Русский</a> · <a href="./README.tr.md">Türkçe</a> · <a href="./README.vi.md">Tiếng Việt</a> · <a href="./README.it.md">Italiano</a> · <a href="./README.ar.md">العربية</a> · <a href="./README.id.md">Bahasa Indonesia</a> · <a href="./README.pl.md">Polski</a> · <strong>Čeština</strong> · <a href="./README.hu.md">Magyar</a> · <a href="./README.bg.md">Български</a>
    </sub>
  </p>
</div>

[Rychlý start](#rychlý-start) · [Ovládání chatu](#ovládání-chatu) · [Účty a modely](#účty-a-modely) · [Relace a síť](#relace-a-síť) · [Plugin](#plugin-pro-antigravity) · [Aktualizace a obnovení](#aktualizace-a-obnovení) · [CLI](#powershell)

<p align="center">
  <a href="../images/chat-model-menu.webp"><img src="../images/chat-model-menu.webp" width="34%" alt="Nabídka modelů chatu a posuvník úrovně uvažování"></a>
  <a href="../images/session-quota-before-first-call.webp"><img src="../images/session-quota-before-first-call.webp" width="36%" alt="Panel metrik relace a zbývajících kvót modelů nad kroužkem vedle výběru modelu"></a>
</p>

<p align="center"><sub>Nabídka modelů chatu a posuvník úrovně uvažování · Metriky relace a kvóty modelů</sub></p>

## Rychlý start

> [!TIP]
> **Dva způsoby použití Regravity (samostatně nebo společně bez kolizí):**
> - **Desktopový nástroj `regravity.exe` (Windows x64, níže)** — jednorázově aplikuje klientská rozšíření (18 překladů rozhraní, kroužek kvót v chatu, posuvník uvažování, plovoucí lišta, přepínání účtů Google a externí modely se směrováním) a obsahuje vlastní karty relací a sítě. Po použití lze `regravity.exe` zavřít.
> - **[Plugin Regravity](#plugin-pro-antigravity) (Windows / macOS / Linux, Antigravity 2.39+)** — bezúpravový plugin přímo v levém postranním panelu a bočním podokně Antigravity (Relace, Využití a stav mezipaměti, Test sítě a rychlosti, nástroje Agenta, podpora paměti po zhuštění a bezpečnostní pojistky); zůstává zachován i po aktualizacích klienta.

[Stáhněte regravity.exe](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe) pro **Windows x64** a rovnou jej spusťte. V levém dolním rohu okna nastavení lze přepínat mezi 19 jazyky.

1. **Zkontrolujte instalační složku.** V případě potřeby klikněte na **Změnit umístění** a vyberte složku obsahující `Antigravity.exe`.
2. **Zvolte nastavení.** V části **Jazyk** vyberte jeden z 18 překladů (např. **Čeština**), nebo ponechte angličtinu. Překlad nemění zadávané pokyny ani historii chatu. V části **Funkce** zapněte jen požadované prvky.
3. **Uložte rozdělanou práci** a ukončete Antigravity. Klikněte na **Použít změny**. Jakmile se Antigravity znovu otevře, můžete Regravity zavřít.

> [!WARNING]
> Pokud Antigravity zůstane běžet v oznamovací oblasti systému, ukončete jej i tam. **Vynutit ukončení a zkusit znovu** může přerušit běžící relace a způsobit ztrátu neuložených úprav.

<p align="center">
  <a href="../images/language-settings.webp"><img src="../images/language-settings.webp" width="63%" alt="Okno nastavení Regravity zobrazující Antigravity v2.40.0, postranní navigaci a vybranou zjednodušenou čínštinu"></a>
</p>

<p align="center"><sub>Nastavení pro Antigravity 2.40.0</sub></p>

## Ovládání chatu

| Zapnout v části Funkce | Kde funkci využijete |
| --- | --- |
| **Metriky relace** | Najeďte na kroužek vedle výběru modelu pro zobrazení 5hodinových a týdenních kvót i časů obnovení. Po volání uvidíte využití kontextu, rychlost, zásahy do mezipaměti a dobu do prvního tokenu. |
| **Posuvník úrovně uvažování** | Otevřete nabídku modelu, přetáhněte posuvník na podporovanou úroveň a uvolněním ji použijte. |
| **Plovoucí stavový řádek** | Sledujte chaty na pozadí, upozornění na schválení a kliknutím na řádek se vraťte do konverzace. V zasouvacím panelu lze lištu sbalit nebo upravit průhlednost a zvuk. |
| **Podpora paměti po zhuštění** | Po zhuštění dlouhého chatu doplní příští volání jednorázové shrnutí požadavků, rozpracovaných kroků, nedávných chyb, souborů a dostupného stavu Gitu. |

První tři prvky upravují `app.asar` po kliknutí na **Použít změny**. **Podpora paměti po zhuštění** platí okamžitě bez restartu: zaregistruje hook `PreInvocation` do `~/.gemini/config/hooks.json` (přes Node.js, Python 3 nebo PowerShell), filtruje citlivé klíče a omezuje shrnutí na 16 KiB (ponechte vypnuté, nechcete-li přidávat údaje o pracovním prostoru). Při současné instalaci [Pluginu Regravity](#plugin-pro-antigravity) oba sdílejí stav a nevkládají duplicity.

<a href="../images/floating-hud.webp"><img src="../images/floating-hud.webp" width="100%" alt="Plovoucí stavový řádek ve světlém režimu se sbalenou mini-pilulkou a v tmavém režimu s vestavěným panelem nastavení"></a>

<p align="center">
  <a href="../images/thinking-effort-high.webp"><img src="../images/thinking-effort-high.webp" width="45%" alt="Nabídka modelu s úrovní uvažování nastavenou na vysokou"></a>
  <a href="../images/thinking-effort-max.webp"><img src="../images/thinking-effort-max.webp" width="45%" alt="Nabídka modelu s úrovní uvažování nastavenou na maximální"></a>
</p>

<p align="center"><sub>Porovnání vysoké a maximální úrovně uvažování</sub></p>

## Účty a modely

> [!IMPORTANT]
> Funkce upravující klienta (překlad rozhraní, prvky v chatu, přepínání účtů Google a externí modely) vyžadují ověřené sestavení Antigravity (aktuálně **2.41.1** pro Windows x64). Pokud spoléháte na externí modely či přepínání účtů, vyčkejte s aktualizací na kompatibilní vydání Regravity; bezúpravové nástroje (Relace, Využití, Síť, Podpora paměti a [Plugin Regravity](#plugin-pro-antigravity)) fungují dál i po aktualizacích.

- **Účty Google**: Přihlaste se v Antigravity a v části **Účty Google** (`Google 账号`) klikněte na **Uložit aktuální účet**. Pomocí **Přidat účet Google** přidáte další účty se společnými místními projekty a historií, zkontrolujete úrovně `FREE`/`PRO`/`ULTRA` i kvóty a přepnete je tlačítkem **Přepnout a restartovat**.
- **ChatGPT a vlastní služby**: V části **Poskytovatelé a modely** (`供应商和模型`) se přihlaste k ChatGPT, klikněte na **Prohledat místní** (`扫描本机`) pro nalezení lokálních serverů nebo přidejte služby (**Chat Completions**, **Responses** či **Anthropic Messages**). Vyberte modely, ověřte je přes **Otestovat vybrané**, zapněte **Fast mode** a volitelně Orchestrator.
- **Směrování modelů**: V části **Směrování modelů** (`模型调度`) fungují nezávisle **automatický záskok hlavního chatu** (při 429/vyčerpání kvóty/5xx, s volitelnou rotací účtů ChatGPT, pravidly pro jednotlivé modely a pauzou) a **úsporné směrování podúkolů** (průzkumní subagenti jen pro čtení a titulky/souhrny na pozadí, s vlastní hloubkou uvažování a automatickým návratem k původnímu modelu).
- **Soukromí a správa**: Každý poskytovatel má samostatný přepínač; vypnutím zůstanou uložené klíče i vybrané modely zachovány. **Skrýt údaje o účtech** (`隐私打码`) zamaskuje cesty, účty, adresy URL, IP adresy a protokoly v celé aplikaci.

<p align="center">
  <a href="../images/google-accounts.webp"><img src="../images/google-accounts.webp" width="49%" alt="Uložené účty Google se štítky ULTRA, PRO a FREE a kruhovými ukazateli kvót podle skupin modelů"></a>
  <a href="../images/providers.webp"><img src="../images/providers.webp" width="49%" alt="Přepínače poskytovatelů a integrovaný výběr modelů se skrytými údaji o účtech"></a>
</p>

<table>
  <tr>
    <td width="40%" valign="middle">
      <p align="center">
        <a href="../images/chat-fast-mode.webp"><img src="../images/chat-fast-mode.webp" width="360" alt="Nápověda rychlého režimu pro GPT-6.2 Sol: 2× vyšší rychlost a vyšší spotřeba"></a><br>
        <sub>Nápověda rychlého režimu pro GPT-6.2 Sol: 2× vyšší rychlost a vyšší spotřeba</sub>
      </p>
    </td>
    <td width="60%" valign="middle">
      <p align="center">
        <a href="../images/orchestrator-models.webp"><img src="../images/orchestrator-models.webp" width="570" alt="Nastavení Orchestratoru: Gemini 4 Neon plánuje a GPT-6.2 Sol provádí"></a><br>
        <sub>Nastavení Orchestratoru: Gemini 4 Neon plánuje a GPT-6.2 Sol provádí</sub>
      </p>
    </td>
  </tr>
</table>

## Relace a síť

Tyto nástroje v režimu jen pro čtení fungují přímo v okně `regravity.exe` bez úpravy Antigravity — nebo nativně uvnitř Antigravity přes [Plugin Regravity](#plugin-pro-antigravity).

- **Využití relací** zobrazuje součty tokenů, zásahy do mezipaměti, denní aktivitu a využití podle modelů. Nedávné chaty lze filtrovat podle pracovního prostoru nebo klíčového slova.
- **Relace** prohledává místní historii. Čtěte Markdown, sbalujte myšlenkové postupy a volání nástrojů, přidávejte záložky s poznámkami, exportujte do Markdownu nebo přesouvejte staré relace do Koše.
- **Test sítě** porovnává nastavení proxy a oblasti IPv4/IPv6. Spusťte kontroly AI služeb nebo zahrňte streamovací weby, změřte rychlost i jitter a zkopírujte anonymizovaný report.

<p align="center">
  <a href="../images/session-usage.webp"><img src="../images/session-usage.webp" width="49%" alt="Přehled využití relací se souhrnem tokenů, tepelnou mapou aktivity a denním trendem"></a>
  <a href="../images/sessions-archive.webp"><img src="../images/sessions-archive.webp" width="49%" alt="Lokální archiv relací v tmavém režimu se záložkami, blokem uvažování a přepínačem volání nástrojů"></a>
</p>

<p align="center">
  <a href="../images/network-check.webp"><img src="../images/network-check.webp" width="58%" alt="Test sítě se skrytým proxy a výstupními regiony IPv4/IPv6, měřením rychlosti a dostupností AI služeb"></a>
</p>

## Plugin pro Antigravity

Na **Windows, macOS a Linuxu** (**Antigravity 2.39+** s **Node.js 22.5+**) běží samostatný plugin z [`plugins/regravity`](../../plugins/regravity/README.md) přímo v levém postranním panelu nebo v bočním podokně (`+`) Antigravity bez zásahu do `app.asar`:

- **4kartové prostředí a nástroje Agenta**: Procházejte místní **Relace** (poznámky v záložkách, připojení předávací kapsle do chatu, export `.md` do `~/Downloads`), sledujte **Využití a stav cache**, spusťte **Test sítě a rychlosti Cloudflare** nebo požádejte Agenta přímo v chatu (`~115 tokenů` v klidu).
- **Okamžité hooky**: Přepínejte **Podporu paměti po zhuštění** (ve výchozím stavu ZAP.), **Upozornění po dlouhé úloze** a **Potvrzení nebezpečných příkazů / citlivých souborů** bez restartu (`0 ms` režie při vypnutí).

**Instalace nebo aktualizace jedním kliknutím pomocí Agenta (vložte pokyn do chatu Antigravity):**

```text
Nainstaluj (nebo aktualizuj) mi plugin Regravity: ověř přítomnost Node.js 22.5+, stáhni pouze adresář plugins/regravity z https://github.com/wadewu-ml/regravity do mé globální složky pluginů Antigravity (~/.gemini/config/plugins/regravity na macOS/Linuxu, %USERPROFILE%\.gemini\config\plugins\regravity na Windows), ukliď dočasné soubory a neupravuj ručně ~/.gemini/config/config.json. Potvrď připravenost pluginu i serveru regravity_studio a pošli mi odkaz [Regravity](customization://regravity).
```

Ruční instalaci a porovnání s `regravity.exe` najdete v **[Příručce k pluginu Regravity](../../plugins/regravity/README.md)**.

## Aktualizace a obnovení

- **Aktualizace**: otevřete **Nastavení**, jakmile se u něj objeví modrá tečka, nebo nahraďte spustitelný soubor. Po aktualizaci klienta či nástroje znovu otevřete Regravity a klikněte na **Použít znovu**. Otevření okna nastavení zároveň obnoví zapnutou podporu paměti po zhuštění.
- **Obnovení**: uložte práci, ukončete Antigravity a zvolte **Nastavení → Obnovit původní verzi**. Ponechte na místě soubor `resources/app.asar.clean-backup`. Chcete-li odebrat podporu paměti po zhuštění, vypněte ji samostatně v části **Funkce**.

## PowerShell

Místo `en` lze použít libovolný kód jazyka z výpisu `.\regravity.exe locales`.

| Úloha | Příkaz |
| --- | --- |
| Výpis kódů jazyků | `.\regravity.exe locales` |
| Použít češtinu | `.\regravity.exe apply --locale cs` |
| Metriky / posuvník / stavový řádek | `.\regravity.exe apply --locale en --session-metrics --effort-slider --floating-hud` |
| Zapnout / vypnout poskytovatele | `.\regravity.exe apply --locale en --account-models` / `.\regravity.exe apply --locale en --account-models=false` |
| Podpora paměti po zhuštění | `.\regravity.exe rehydrate --enable` / `.\regravity.exe rehydrate --disable` |
| Stav / diagnostika / obnovení | `.\regravity.exe status` / `doctor` / `restore` |

- **Sestavení ze zdrojového kódu** (Windows, PowerShell 7, Go 1.26.3+, Wails v2 CLI): `.\build.ps1 -Target gui` → `build/bin/regravity.exe`.

## Řešení potíží

- **Chybějící WebView2 při spuštění** — Nainstalujte [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/en-us/microsoft-edge/webview2/#download) a znovu spusťte `regravity.exe`.

---

## Vyloučení odpovědnosti

1. Toto je neoficiální komunitní projekt, který není spojen se společností Google ani s Antigravity, není jimi schválen ani autorizován.
2. Google Antigravity a související ochranné známky náleží příslušným vlastníkům.
3. Tento nástroj je poskytován pro osobní a vzdělávací účely. Dbejte na dodržování podmínek užívání příslušného softwaru.

[Licence MIT](../../LICENSE) · [Autoři překladů a licence](../../assets/patches/TRANSLATION-NOTICES.txt)
