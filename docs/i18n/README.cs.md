<div align="center">
  <h1><img src="../images/regravity.svg" width="100%" alt="Regravity · Google Antigravity"></h1>
  <p><em>Antigravity vzlétá; Regravity ho vrací do vašeho jazyka a pod vaši kontrolu.</em></p>
  <p><strong>Přepínejte modely v Google Antigravity, navazujte na práci z Codex / Claude Code / Cursor / OpenCode a uchovávejte klíčová rozhodnutí napříč chaty.</strong></p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Windows_x64-087F68?style=for-the-badge" alt="Stáhnout nejnovější Regravity pro Windows x64"></a>
    <a href="#plugin-pro-antigravity"><img src="https://img.shields.io/badge/Plugin-Zero--Patch_(Win%2FmacOS%2FLinux)-1E66F5?style=for-the-badge" alt="Multiplatformní plugin pro Antigravity bez úprav klienta"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-26344D?style=for-the-badge&logo=github" alt="Vydání na GitHubu"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.43.0_tested-26344D?style=for-the-badge" alt="Ověřeno s Antigravity App 2.43.0">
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
      <strong><a href="#plugin-pro-antigravity">Pokračujte v relaci z Codexu v Antigravity</a></strong><br>
      <sub>Plugin · Windows / macOS / Linux</sub><br>
      <a href="../images/handoff-en.webp"><img src="../images/handoff-en.webp" width="100%" alt="Pokračujte v relaci z Codexu v Antigravity s předávacím shrnutím"></a><br>
      <strong><a href="#ovládání-chatu">Přeneste do nového chatu jen své piny</a></strong><br>
      <sub>Windows · regravity.exe</sub><br>
      <a href="../images/message-pins.webp"><img src="../images/message-pins.webp" width="100%" alt="Panel připnutých zpráv na boční liště s režimy Vždy, Příští 1x, vlastním pinem a Novým chatem s piny"></a>
    </td>
  </tr>
</table>

## Rychlý start

Zvolte variantu podle své platformy — obě sdílejí stejné místní piny a poznámky a na Windows bez problémů spolupracují:

| Varianta | Platforma | Ideální pro |
| --- | --- | --- |
| **[Plugin bez úprav klienta](#plugin-pro-antigravity)** | Windows / macOS / Linux (`Antigravity 2.39+`) | Pokračování v relacích z Codex / Claude Code / Cursor / OpenCode, procházení místních relací a poznámek, analytiku využití, testy sítě, podporu paměti a bezpečnostní pojistky i nástroje v chatu — přežívá aktualizace bez úprav klienta. |
| **[Aplikace pro Windows (`regravity.exe`)](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe)** | Windows x64 (`Antigravity 2.43.0`) | 18 překladů rozhraní, kroužek kvót, posuvník úrovně uvažování, připínání zpráv v chatu, plovoucí stavový řádek, přepínání více účtů Google, poskytovatele ChatGPT/vlastní API a živé směrování modelů. |
| **Aplikace + doprovodný plugin** *(Doporučeno pro Windows)* | Windows x64 | Plné desktopové ovládání ve Windows a k tomu přímý přístup Skill + MCP k vašim pinům a poznámkám v chatu s automatickou deduplikací hooků. |

**Ve Windows (`regravity.exe`)**: [Stáhněte regravity.exe](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe) a rovnou jej spusťte:

1. **Zkontrolujte instalační složku.** Pokud je Antigravity v jiné cestě, klikněte na **Změnit umístění**.
2. Otevřete **Funkce**. Tlačítko **Zapnout vše** se vztahuje jen na oddíl **Modely a relace**. V části **Předvolby rozhraní** vyberte ukazatel myši nebo ponechte systémový. V části **Rozšířený překlad** zvolte jazyk. U 15 vestavěných jazyků Regravity doplňuje překlady nabídek, oznamovací oblasti, dialogů a vynechaných textů a upravuje formulace, dokud se jazyk shoduje s jazykem Antigravity. Pro `ar`, `bg`, `hu` ponechte v Antigravity **English**. Plovoucí prvky se řídí jazykem rozhraní i při vypnutém překladu. Vstup ani historie chatu se nemění.
3. Ukončete Antigravity i v oznamovací oblasti a klikněte na **Použít a restartovat**. Po opětovném spuštění můžete Regravity zavřít. Nastavení v části **Projeví se okamžitě** nevyžadují restart.

**Pokračujte v práci z jiného vývojářského nástroje (všechny platformy)**: Nainstalujte [plugin bez úprav klienta](#plugin-pro-antigravity), zapněte **Externí relace** v části **Funkce** a otevřete **Externí**, kde můžete v režimu jen pro čtení procházet místní relace Codex, Claude Code, Cursor nebo OpenCode. Klikněte na **Připojit k chatu** (nebo otevřete nabídku **`•••`** pro **Kopírovat k pokračování** / **Nový chat** / **Exportovat**; hostitelé bez funkce připojení zobrazí přímo **Kopírovat k pokračování**) a přeneste čisté předávací shrnutí do Antigravity.

<p align="center">
  <a href="../images/language-settings.webp"><img src="../images/language-settings.webp" width="63%" alt="Regravity · Antigravity 2.43.0 · Funkce podle nutnosti restartu, rozšířený překlad a ukazatel myši"></a>
  <a href="../images/session-quota-before-first-call.webp"><img src="../images/session-quota-before-first-call.webp" width="35%" alt="Panel metrik relace a zbývajících kvót modelů nad kroužkem vedle výběru modelu"></a>
</p>

<p align="center"><sub>Okno nastavení pro Antigravity 2.43.0 · Metriky relace a kroužek kvót modelů</sub></p>

## Ovládání chatu

Mějte kvóty, úroveň uvažování, klíčová rozhodnutí i úlohy na pozadí na dosah přímo při chatování. Zapněte je v části **Funkce** v `regravity.exe`:

| Funkce | Jak ji používat |
| --- | --- |
| **Metriky relace** | Najeďte na kroužek vedle výběru modelu a zkontrolujte 5hodinové/týdenní kvóty, časy obnovení, využití kontextu, rychlost a zásahy do mezipaměti. |
| **Posuvník úrovně uvažování** | Otevřete výběr modelu a tažením posuvníku přímo přepněte podporovanou úroveň uvažování. |
| **Připínání zpráv v chatu** | Klikněte na ikonu špendlíku u libovolné zprávy (nebo označte úryvek) a připněte ji na levou boční lištu; otevřete panel pinů pro přesný skok na odstavec, klikněte na `+` pro vlastní pin, klikněte na **Vložit** jednou pro **Příští 1×** nebo znovu pro **Vždy**, případně klikněte na **Nový chat s piny** a přeneste dál jen své piny. |
| **Plovoucí stavový řádek** | Nechte kompaktní lištu vždy navrchu při práci v jiných oknech; kliknutím na libovolnou úlohu nebo čekající schválení se vrátíte rovnou do daného chatu. |
| **Podpora paměti po zhuštění** | Funguje okamžitě bez restartu: po zhuštění dlouhého chatu v dalším tahu automaticky obnoví nedávné cíle, rozpracované kroky a připnutá pravidla. |
| **Bezpečnostní pojistky** | Fungují okamžitě bez restartu: vyžádají si potvrzení před destruktivními příkazy v terminálu nebo přístupem k `.env` a soukromým klíčům. |

<a href="../images/floating-hud.webp"><img src="../images/floating-hud.webp" width="100%" alt="Plovoucí stavový řádek ve světlém režimu se sbalenou mini-pilulkou a v tmavém režimu s vestavěným panelem nastavení"></a>

## Účty a modely

Spravujte více účtů Google, připojte předplatná ChatGPT nebo API kompatibilní s OpenAI/Anthropic a nastavte automatický záskok či úsporné směrování z jednoho pracoviště.

> [!IMPORTANT]
> Funkce upravující klienta (překlady, prvky v chatu, přepínání účtů a externí modely) cílí na ověřené sestavení pro Windows — aktuálně **Antigravity 2.43.0**. Nástroje jen pro čtení a plugin fungují dál i po aktualizacích klienta.

- **Účty Google**: Přihlaste se v Antigravity a v části **Účty Google** klikněte na **Uložit aktuální účet**. Uložte více účtů, porovnávejte živé kvóty vedle sebe a přepínejte pomocí **Přepnout a restartovat** bez ztráty místních projektů a historie.
- **ChatGPT a vlastní služby**: V části **Poskytovatelé a modely** se přihlaste k ChatGPT, vyhledejte lokální brány modelů nebo přidejte koncové body kompatibilní s OpenAI / Anthropic. Vybírejte modely přímo v řádku, testujte připojení, přepínejte **Fast mode** a volitelně povolte spouštění v Orchestratoru.
- **Směrování modelů**: V části **Směrování modelů** zapněte **Automatický záskok hlavního chatu**, který při omezeních nebo chybách automaticky přepne na záložní modely, a **Úsporné směrování podúkolů**, které pošle průzkum jen pro čtení nebo generování titulků/souhrnů na lehčí modely. Změny se ukládají za běhu bez restartu Antigravity.
- **Maskování soukromí**: Před pořízením snímku obrazovky přepněte vlevo dole **Skrýt údaje o účtech**, čímž zamaskujete cesty, účty, adresy služeb i protokoly.

<p align="center">
  <a href="../images/google-accounts.webp"><img src="../images/google-accounts.webp" width="49%" alt="Uložené účty Google se štítky ULTRA, PRO a FREE a kruhovými ukazateli kvót podle skupin modelů"></a>
  <a href="../images/providers.webp"><img src="../images/providers.webp" width="49%" alt="Poskytovatelé a integrovaný výběr modelů se skrytými údaji o účtech"></a>
</p>

<p align="center">
  <a href="../images/model-routing.webp"><img src="../images/model-routing.webp" width="64%" alt="Panel směrování modelů s řetězcem automatického záskoku hlavního chatu, úsporným směrováním podúkolů a živou aktivitou"></a>
</p>

<p align="center"><sub>Směrování modelů: automatický záskok hlavního chatu a úsporné směrování podúkolů (za běhu bez restartu)</sub></p>

<details>
<summary>Snímky obrazovky Fast mode a výběru modelů Orchestratoru</summary>

<table>
  <tr>
    <td width="40%" valign="middle">
      <p align="center">
        <a href="../images/chat-fast-mode.webp"><img src="../images/chat-fast-mode.webp" width="360" alt="Nápověda Fast mode pro GPT-6.2 Sol: 2× vyšší rychlost a vyšší spotřeba"></a><br>
        <sub>Nápověda Fast mode pro GPT-6.2 Sol</sub>
      </p>
    </td>
    <td width="60%" valign="middle">
      <p align="center">
        <a href="../images/orchestrator-models.webp"><img src="../images/orchestrator-models.webp" width="570" alt="Nastavení Orchestratoru: Gemini 4 Neon plánuje a GPT-6.2 Sol provádí"></a><br>
        <sub>Orchestrator: Gemini 4 Neon plánuje, GPT-6.2 Sol provádí</sub>
      </p>
    </td>
  </tr>
</table>

</details>

## Relace a síť

Tyto nástroje fungují bez úprav Antigravity — uvnitř `regravity.exe` nebo přímo v Antigravity prostřednictvím pluginu níže.

- **Relace**: Fulltextově prohledávejte místní konverzace, přepínejte bloky uvažování a nástrojů, kopírujte předávací shrnutí, exportujte Markdown nebo bezpečně přesouvejte staré relace do systémového Koše.
- **Místní poznámky**: Přepněte na podstránku **Poznámky** a vytvářejte, hledejte, upravujte a kopírujte znovupoužitelné Markdown poznámky (s časovým razítkem, zdrojovou relací a projektem), převeďte jakoukoli připnutou položku na poznámku jedním kliknutím (**Uložit jako poznámku**) a nechte Antigravity číst či ukládat poznámky v chatu přes Regravity Skill.
- **Využití relací**: Prohlížejte součty tokenů, míru zásahů mezipaměti, odhadovanou cenu API, tepelnou mapu denní aktivity, rozpis podle modelů/pracovních prostorů a upozornění ke stavu mezipaměti.
- **Test sítě**: Ověřte směrování přes proxy/TUN, údaje o výstupu přes **IPv4 / IPv6** (oblast, poskytovatel, ASN) a dostupnost Antigravity i služeb AI. Porovnejte výstupní adresy pro ChatGPT, Claude a Cloudflare, na vyžádání zkontrolujte úniky přes **UDP/STUN a DNS/ECS nadřazeného resolveru**, změřte rychlost a zkopírujte zprávu se skrytými citlivými údaji. Při výslovném zadání proxy se vynechají testy systémového DNS a UDP. Volitelný test STUN přes IPv4 může odhalit vaši veřejnou IP adresu a netestuje WebRTC v prohlížeči. Bez odpovědi je výsledek neprůkazný.

<p align="center">
  <a href="../images/sessions-archive.webp"><img src="../images/sessions-archive.webp" width="49%" alt="Lokální archiv relací v tmavém režimu se záložkami, kartou Poznámky, blokem uvažování a přepínačem volání nástrojů"></a>
  <a href="../images/sessions-notes.webp"><img src="../images/sessions-notes.webp" width="49%" alt="Samostatná stránka místních Poznámek v tmavém režimu s vyhledáváním, štítky projektu/relace, Markdownem a akcemi kopírování/skoku"></a>
</p>

<p align="center"><sub>Archiv relací a samostatné Místní poznámky (převod pinu na poznámku jedním kliknutím a přístup přes Skill)</sub></p>

<p align="center">
  <a href="../images/session-usage.webp"><img src="../images/session-usage.webp" width="49%" alt="Přehled tokenů, denní trend a využití podle modelu"></a>
  <a href="../images/network-check.webp"><img src="../images/network-check.webp" width="49%" alt="Test sítě se skrytým proxy a výstupními regiony IPv4/IPv6, měřením rychlosti a dostupností AI služeb"></a>
</p>

<p align="center"><sub>Analytika využití relací · Test sítě a měření rychlosti</sub></p>

## Plugin pro Antigravity

- **Ve Windows s `regravity.exe`**: Jde o **most Skill + MCP**, který umožňuje Antigravity přímo v chatu vyhledávat, číst a upravovat vaše **připnuté zprávy konverzace** (včetně nevložených pinů) i **místní poznámky**. Zapněte **Doprovodný plugin Regravity (Skill + MCP)** v části **Funkce** (nebo klikněte na **Nainstalovat Skill a MCP** v **Relace → Poznámky**). Neupravené soubory pluginu zůstávají při aktualizacích Regravity automaticky synchronizované, zatímco místní úpravy jsou zachovány, dokud se nerozhodnete je přepsat (se zálohou do Koše).
- **V macOS / Linuxu / bez úprav klienta** (**Antigravity 2.39+** a **Node.js 22.5+**): [`plugins/regravity`](../../plugins/regravity/README.md) funguje samostatně jako plná edice bez úprav klienta (postranní panel s 5 kartami + hooky na pozadí + Skill/MCP). Stáhněte `regravity-plugin-v<version>.zip` z [GitHub Releases](https://github.com/wadewu-ml/regravity/releases) a rozbalte jej do složky pluginů Antigravity, nebo vložte pokyn níže do libovolného chatu v Antigravity pro automatickou instalaci nebo aktualizaci:

```text
Nainstaluj (nebo aktualizuj) mi plugin Regravity: ověř přítomnost Node.js 22.5+, stáhni pouze adresář plugins/regravity z https://github.com/wadewu-ml/regravity do mé globální složky pluginů Antigravity (~/.gemini/config/plugins/regravity na macOS/Linuxu, %USERPROFILE%\.gemini\config\plugins\regravity na Windows), ukliď dočasné soubory a neupravuj ručně ~/.gemini/config/config.json. Potvrď připravenost pluginu i serveru regravity_studio a pošli mi odkaz [Regravity](customization://regravity).
```

Po zapnutí můžete Antigravity žádat přímo v chatu: *„Vyhledej v mých místních poznámkách návrh autentizace“*, *„Ulož toto rozhodnutí jako místní poznámku“*, *„Připni toto pravidlo k aktuální relaci“* nebo *„Zkontroluj připojení k AI službám“*. Ruční instalaci a porovnání funkcí najdete v **[Příručce k pluginu](../../plugins/regravity/README.md)**.

## Aktualizace a obnovení

- **Aktualizace**: Jakmile se objeví modrá tečka, otevřete **Nastavení**, případně nahraďte `regravity.exe`. Po aktualizaci Antigravity znovu otevřete Regravity a jedním kliknutím obnovte jazyk a funkce.
- **Obnovení**: Ukončete Antigravity a zvolte **Nastavení → Obnovit původní verzi** (ponechte na místě soubor `resources/app.asar.clean-backup`). Okamžité hooky i doprovodný plugin lze nezávisle vypnout v části **Funkce**.

<details>
<summary>Příkazy CLI, sestavení ze zdrojů a řešení potíží</summary>

Vynecháním `--locale` zachováte stávající nastavení překladu. Pomocí `--locale en` převezmete jazyk Antigravity. Jazykový balíček můžete také vybrat ze seznamu příkazu `.\regravity.exe locales`.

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
