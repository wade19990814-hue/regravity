<div align="center">
  <h1><img src="../images/regravity.svg" width="100%" alt="Regravity · Google Antigravity"></h1>
  <p><strong>V Google Antigravity přepínejte modely, navazujte na práci z jiných nástrojů a přenášejte důležitá rozhodnutí do nového chatu.</strong></p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Windows_x64-087F68?style=for-the-badge" alt="Stáhnout nejnovější Regravity pro Windows x64"></a>
    <a href="#plugin-pro-antigravity"><img src="https://img.shields.io/badge/Plugin-Zero--Patch_(Win%2FmacOS%2FLinux)-1E66F5?style=for-the-badge" alt="Cross-platform zero-patch Antigravity plugin"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-26344D?style=for-the-badge&logo=github" alt="Vydání na GitHubu"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.42.0_tested-26344D?style=for-the-badge" alt="Ověřeno s Antigravity App 2.42.0">
    <a href="../../LICENSE"><img src="https://img.shields.io/badge/License-MIT-26344D?style=for-the-badge" alt="Licence MIT"></a>
  </p>
  <p>
    <sub>
      <a href="./README.zh-CN.md">简体中文</a> · <a href="../../README.md">English</a> · <a href="./README.zh-Hant.md">繁體中文</a> · <a href="./README.ja.md">日本語</a> · <a href="./README.ko.md">한국어</a> · <a href="./README.de.md">Deutsch</a> · <a href="./README.es.md">Español</a> · <a href="./README.fr.md">Français</a> · <a href="./README.pt-BR.md">Português (Brasil)</a> · <a href="./README.ru.md">Русский</a> · <a href="./README.tr.md">Türkçe</a> · <a href="./README.vi.md">Tiếng Việt</a> · <a href="./README.it.md">Italiano</a> · <a href="./README.ar.md">العربية</a> · <a href="./README.id.md">Bahasa Indonesia</a> · <a href="./README.pl.md">Polski</a> · <strong>Čeština</strong> · <a href="./README.hu.md">Magyar</a> · <a href="./README.bg.md">Български</a>
    </sub>
  </p>
</div>

[Rychlý start](#rychlý-start) · [Ovládání chatu](#ovládání-chatu) · [Účty a modely](#účty-a-modely) · [Relace a síť](#relace-a-síť) · [Plugin](#plugin-pro-antigravity) · [Aktualizace a obnovení](#aktualizace-a-obnovení)

<table>
  <tr>
    <td width="45%" align="center" valign="top">
      <strong><a href="#účty-a-modely">Vyberte Gemini, ChatGPT nebo Claude</a></strong><br>
      <sub>Windows · regravity.exe</sub><br>
      <a href="../images/chat-model-menu.webp"><img src="../images/chat-model-menu.webp" width="100%" alt="Nabídka modelů chatu a posuvník úrovně uvažování"></a>
    </td>
    <td width="55%" align="center" valign="top">
      <strong><a href="#plugin-pro-antigravity">Zkopírujte shrnutí z Codexu do nového chatu</a></strong><br>
      <sub>Plugin · Windows / macOS / Linux</sub><br>
      <a href="../images/handoff-en.webp"><img src="../images/handoff-en.webp" width="100%" alt="Zkopírujte shrnutí z Codexu do nového chatu"></a><br>
      <strong><a href="#ovládání-chatu">Začněte chat jen s připnutými položkami</a></strong><br>
      <sub>Windows · regravity.exe</sub><br>
      <a href="../images/message-pins.webp"><img src="../images/message-pins.webp" width="100%" alt="Panel připnutých zpráv s režimy Vždy/Příští 1x, vlastním pinem a Novým chatem s piny"></a>
    </td>
  </tr>
</table>

## Rychlý start

Regravity existuje ve dvou podobách, které fungují samostatně i vedle sebe:
- **[Plugin pro Antigravity](#plugin-pro-antigravity) (Windows / macOS / Linux, Antigravity 2.39+)** — běží nativně uvnitř Antigravity bez úprav klienta, takže funguje dál i po aktualizacích.
- **`regravity.exe` (Windows x64)** — přenosné okno nastavení pro překlady rozhraní, prvky v chatu, přepínání účtů Google, externí modely a vestavěné nástroje pro relace a síť. Po použití nastavení jej můžete zavřít.

[Stáhněte regravity.exe](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe) a rovnou jej spusťte (v levém dolním rohu je k dispozici 19 jazyků okna nastavení):

1. **Potvrďte instalační složku.** Pokud je Antigravity v jiné složce, použijte **Změnit umístění**.
2. **Vyberte jazyk a funkce.** V části **Jazyk** zvolte požadovaný jazyk (nebo ponechte angličtinu) a v části **Funkce** zapněte volby, které chcete používat. Překlad upravuje jen text rozhraní a nikdy se nedotkne vašich promptů ani historie chatu.
3. **Ukončete Antigravity a použijte změny.** Uložte rozdělanou práci, úplně ukončete Antigravity a klikněte na **Použít změny**. Jakmile se Antigravity znovu otevře, můžete Regravity zavřít.

> [!WARNING]
> Pokud se Antigravity po zavření minimalizuje do oznamovací oblasti systému, ukončete jej nejprve odtud. **Vynutit ukončení a zkusit znovu** může přerušit běžící relace a způsobit ztrátu neuložených úprav.

<p align="center">
  <a href="../images/language-settings.webp"><img src="../images/language-settings.webp" width="63%" alt="Okno nastavení Regravity zobrazující Antigravity v2.42.0, postranní navigaci a vybranou zjednodušenou čínštinu"></a>
  <a href="../images/session-quota-before-first-call.webp"><img src="../images/session-quota-before-first-call.webp" width="35%" alt="Panel metrik relace a zbývajících kvót modelů nad kroužkem vedle výběru modelu"></a>
</p>

<p align="center"><sub>Nastavení pro Antigravity 2.42.0 · Metriky relace a kvóty modelů</sub></p>

## Ovládání chatu

| Funkce | Co dělá |
| --- | --- |
| **Metriky relace** | Najeďte na kroužek vedle výběru modelu pro zobrazení 5hodinových a týdenních kvót, časů obnovení, využití kontextu, rychlosti a zásahů do mezipaměti. |
| **Posuvník úrovně uvažování** | Nastavujte podporované úrovně uvažování přímo v nabídce výběru modelu. |
| **Plovoucí stavový řádek** | Sledujte úlohy na pozadí a čekající schválení na kompaktní liště vždy nahoře; kliknutím na libovolný řádek se vrátíte přímo do chatu. |
| **Připínání zpráv v chatu** | Připněte zprávy, vybrané úryvky nebo vlastní piny na boční lištu s přesným skokem na odstavec; v panelu klikněte jednou na tlačítko vložení pro další tah a znovu pro každý tah, nebo spusťte nový chat jen s piny. |
| **Podpora paměti po zhuštění** | Po zhuštění dlouhé konverzace v dalším tahu automaticky doplní nedávné cíle, rozpracované kroky, připnutá pravidla a kontext pracovního prostoru. |
| **Bezpečnostní pojistky** | Vyžádá si potvrzení před spuštěním destruktivních příkazů v terminálu nebo přístupem k citlivým souborům, jako jsou `.env` a soukromé klíče. |

První čtyři funkce se použijí společně po kliknutí na **Použít změny**. **Podpora paměti po zhuštění** a **Bezpečnostní pojistky** platí ihned bez restartu a automaticky zabraňují duplicitnímu spuštění, pokud zapnete i plugin pro Antigravity.

<a href="../images/floating-hud.webp"><img src="../images/floating-hud.webp" width="100%" alt="Plovoucí stavový řádek ve světlém režimu se sbalenou mini-pilulkou a v tmavém režimu s vestavěným panelem nastavení"></a>

## Účty a modely

> [!IMPORTANT]
> Funkce upravující klienta (překlady, prvky v chatu, přepínání účtů a externí modely) cílí na ověřené sestavení pro Windows — aktuálně **Antigravity 2.42.0**. Pokud na ně spoléháte, počkejte před aktualizací Antigravity na odpovídající vydání Regravity. Nástroje jen pro čtení a plugin fungují dál i po aktualizacích klienta.

- **Účty Google**: Přihlaste se v Antigravity a v části **Účty Google** (`Google 账号`) klikněte na **Uložit aktuální účet**. Přidejte další účty, sledujte jejich kvóty vedle sebe a přepínejte tlačítkem **Přepnout a restartovat** bez ztráty místních projektů a historie.
- **ChatGPT a vlastní služby**: V části **Poskytovatelé a modely** (`供应商和模型`) se přihlaste k ChatGPT, vyhledejte lokální brány modelů nebo přidejte koncové body kompatibilní s OpenAI a Anthropic. Vybírejte modely přímo na místě, testujte připojení, zapínejte **Fast mode** u podporovaných modelů ChatGPT a volitelně povolte spouštění v Orchestratoru.
- **Směrování modelů**: V části **Směrování modelů** (`模型调度`) nastavte **Automatický záskok hlavního chatu**, který při omezeních nebo chybách sám přepne na záložní modely, a **Úsporné směrování podúkolů**, které pošle průzkum jen pro čtení a tvorbu titulků/souhrnů na pozadí na lehčí modely bez narušení hlavní konverzace.
- **Přepínače a soukromí**: Každého poskytovatele lze vypnout bez ztráty klíčů i vybraných modelů. **Skrýt údaje o účtech** (`隐私打码`) zamaskuje cesty, účty, adresy a protokoly před pořízením snímku obrazovky.

<p align="center">
  <a href="../images/google-accounts.webp"><img src="../images/google-accounts.webp" width="49%" alt="Uložené účty Google se štítky ULTRA, PRO a FREE a kruhovými ukazateli kvót podle skupin modelů"></a>
  <a href="../images/providers.webp"><img src="../images/providers.webp" width="49%" alt="Přepínače poskytovatelů a integrovaný výběr modelů se skrytými údaji o účtech"></a>
</p>

<p align="center">
  <a href="../images/model-routing.webp"><img src="../images/model-routing.webp" width="64%" alt="Panel směrování modelů s automatickým fallbackem, podúkoly a živou aktivitou"></a>
</p>

<p align="center"><sub>Směrování modelů: automatický fallback a úspora u podúkolů (bez restartu)</sub></p>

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

Tyto nástroje pracují jen pro čtení uvnitř `regravity.exe` bez úprav Antigravity — nebo přímo v Antigravity prostřednictvím pluginu níže.

- **Využití relací**: Prohlížejte součty tokenů, míru zásahů mezipaměti, odhadovanou cenu API, denní aktivitu, rozpis podle modelů/pracovních prostorů a upozornění ke stavu mezipaměti.
- **Relace a místní poznámky**: Prohledávejte místní konverzace, přepínejte bloky uvažování a nástrojů, exportujte Markdown nebo přesuňte staré relace do Koše. Samostatná podstránka **Poznámky** ukládá místní poznámky (s časem, ID/názvem relace a projektem), převádí piny na poznámky jedním kliknutím a zpřístupňuje je Antigravity přes Regravity Skill a MCP.
- **Test sítě**: Zkontrolujte směrování proxy/TUN a výstupní regiony IPv4/IPv6, ověřte dostupnost AI služeb, spusťte test rychlosti na vyžádání a zkopírujte anonymizovaný diagnostický protokol.

<p align="center">
  <a href="../images/sessions-archive.webp"><img src="../images/sessions-archive.webp" width="49%" alt="Lokální archiv relací v tmavém režimu se záložkami, blokem uvažování a přepínačem volání nástrojů"></a>
  <a href="../images/sessions-notes.webp"><img src="../images/sessions-notes.webp" width="49%" alt="Stránka místních Poznámek v tmavém režimu s vyhledáváním, štítky projektu/relace, Markdownem a kopírováním"></a>
</p>

<p align="center">
  <a href="../images/session-usage.webp"><img src="../images/session-usage.webp" width="49%" alt="Přehled využití relací se souhrnem tokenů, tepelnou mapou aktivity a denním trendem"></a>
  <a href="../images/network-check.webp"><img src="../images/network-check.webp" width="49%" alt="Test sítě se skrytým proxy a výstupními regiony IPv4/IPv6, měřením rychlosti a dostupností AI služeb"></a>
</p>

## Plugin pro Antigravity

Pro **Windows, macOS a Linux** (**Antigravity 2.39+** a **Node.js 22.5+**) přináší [`plugins/regravity`](../../plugins/regravity/README.md) karty **Relace a poznámky**, **Externí relace** (Codex, Claude Code, Cursor, OpenCode), **Využití**, **Test sítě**, **Funkce** i nástroje dostupné přímo z chatu (včetně čtení a ukládání připnutých zpráv a poznámek) do postranního panelu a bočního podokna Antigravity bez zásahu do klienta.

- **Ve Windows s `regravity.exe`**: **Doprovodný plugin a Skill** můžete zapnout přímo v části **Funkce** (na vyžádání; místní úpravy zůstávají vždy zachovány a automatická aktualizace neupravených souborů je volitelná).
- **Samostatně / macOS / Linux**: Stáhněte `regravity-plugin-v<version>.zip` z [GitHub Releases](https://github.com/wadewu-ml/regravity/releases) a rozbalte jej do složky pluginů Antigravity, nebo vložte pokyn níže do libovolného chatu v Antigravity pro automatickou instalaci nebo aktualizaci:

```text
Nainstaluj (nebo aktualizuj) mi plugin Regravity: ověř přítomnost Node.js 22.5+, stáhni pouze adresář plugins/regravity z https://github.com/wadewu-ml/regravity do mé globální složky pluginů Antigravity (~/.gemini/config/plugins/regravity na macOS/Linuxu, %USERPROFILE%\.gemini\config\plugins\regravity na Windows), ukliď dočasné soubory a neupravuj ručně ~/.gemini/config/config.json. Potvrď připravenost pluginu i serveru regravity_studio a pošli mi odkaz [Regravity](customization://regravity).
```

Ruční instalaci a srovnání s `regravity.exe` najdete v **[Příručce k pluginu Regravity](../../plugins/regravity/README.md)**.

## Aktualizace a obnovení

- **Aktualizace**: Jakmile se objeví modrá tečka, otevřete **Nastavení**, případně nahraďte `regravity.exe`. Po aktualizaci Antigravity znovu otevřete Regravity a jedním kliknutím obnovte předchozí nastavení jazyka a funkcí.
- **Obnovení**: Uložte práci, ukončete Antigravity a zvolte **Nastavení → Obnovit původní verzi**. Ponechte na místě soubor `resources/app.asar.clean-backup`. Okamžité hooky i doprovodný plugin lze nezávisle vypnout v části **Funkce**.

<details>
<summary>Příkazy PowerShell, sestavení ze zdrojů a řešení potíží</summary>

Místo `en` použijte libovolný kód jazyka z výpisu `.\regravity.exe locales`.

| Úloha | Příkaz |
| --- | --- |
| Výpis jazyků | `.\regravity.exe locales` |
| Použít češtinu | `.\regravity.exe apply --locale cs` |
| Použít prvky v chatu | `.\regravity.exe apply --locale en --session-metrics --effort-slider --floating-hud --message-pins` |
| Zapnout / vypnout modely | `.\regravity.exe apply --locale en --account-models` / `--account-models=false` |
| Hook podpory paměti | `.\regravity.exe rehydrate --enable` / `--disable` |
| Doprovodný plugin | `.\regravity.exe plugin --install` / `--update` / `--remove` |
| Stav / diagnostika / obnovení | `.\regravity.exe status` / `doctor` / `restore` |

- **Sestavení ze zdrojového kódu** (Windows, PowerShell 7, Go 1.26.3+, Wails v2 CLI): `.\build.ps1 -Target gui` → `build/bin/regravity.exe`.

- **Chybějící WebView2 při spuštění**: Nainstalujte [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/en-us/microsoft-edge/webview2/#download) a znovu spusťte `regravity.exe`.

</details>

---

## Vyloučení odpovědnosti

1. Toto je neoficiální komunitní projekt, který není spojen se společností Google ani s Antigravity, není jimi schválen ani autorizován.
2. Google Antigravity a související ochranné známky náleží příslušným vlastníkům.
3. Tento nástroj je poskytován pro osobní a vzdělávací účely. Dbejte na dodržování podmínek užívání příslušného softwaru.

[Licence MIT](../../LICENSE) · [Autoři překladů a licence](../../assets/patches/TRANSLATION-NOTICES.txt)
