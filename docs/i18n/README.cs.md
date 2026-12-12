<div align="center">
  <h1><img src="../images/regravity.svg" width="100%" alt="Regravity · Google Antigravity · Windows x64"></h1>
  <p>Přenosný nástroj pro Windows pro <strong>Google Antigravity</strong>: 18 překladových balíčků, metriky relace a kvóty, posuvník úrovně uvažování, plovoucí stavový řádek, přehled využití a správa lokálních relací, přepínání účtů Google a modely ChatGPT či služby kompatibilní s OpenAI. Nastavení podporuje 19 jazyků.</p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Latest_(Windows_x64)-087F68?style=for-the-badge" alt="Stáhnout stabilní verzi pro Windows x64"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-26344D?style=for-the-badge&logo=github" alt="Vydání na GitHubu"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.40.0_tested-26344D?style=for-the-badge" alt="Ověřeno s Antigravity 2.40.0">
    <a href="../../LICENSE"><img src="https://img.shields.io/badge/License-MIT-26344D?style=for-the-badge" alt="Licence MIT"></a>
  </p>
  <p>
    <sub>
      <a href="./README.zh-CN.md">简体中文</a> · <a href="../../README.md">English</a> · <a href="./README.zh-Hant.md">繁體中文</a> · <a href="./README.ja.md">日本語</a> · <a href="./README.ko.md">한국어</a> · <a href="./README.de.md">Deutsch</a> · <a href="./README.es.md">Español</a> · <a href="./README.fr.md">Français</a> · <a href="./README.pt-BR.md">Português (Brasil)</a> · <a href="./README.ru.md">Русский</a> · <a href="./README.tr.md">Türkçe</a> · <a href="./README.vi.md">Tiếng Việt</a> · <a href="./README.it.md">Italiano</a> · <a href="./README.ar.md">العربية</a> · <a href="./README.id.md">Bahasa Indonesia</a> · <a href="./README.pl.md">Polski</a> · <strong>Čeština</strong> · <a href="./README.hu.md">Magyar</a> · <a href="./README.bg.md">Български</a>
    </sub>
  </p>
</div>

## Začínáme

1. Spusťte `regravity.exe`. V levém dolním rohu postranního panelu vyberte **Čeština** jako jazyk okna nastavení; přepínač **Skrýt údaje o účtech** hned nad ním skryje citlivé údaje napříč všemi pohledy pro snímky obrazovky a v části **Nastavení** můžete přepínat **Vzhled** mezi možnostmi **Systém**, **Světlý** a **Tmavý**.
2. V části **Jazyk** vyberte **Čeština** (nebo ponechte **English**). V levém postranním panelu otevřete **Funkce** a podle potřeby zapněte **Metriky relace**, **Posuvník úrovně uvažování**, **Plovoucí stavový řádek** nebo **Obnovení kontextu po komprimaci**. Pokud cesta nesouhlasí, klikněte na **Změnit umístění** a vyberte složku s `Antigravity.exe`.
3. Uložte práci, zavřete Antigravity a klikněte na **Použít změny**. Jakmile se Antigravity znovu spustí, můžete Regravity zavřít.

> [!WARNING]
> Vynucené ukončení přeruší běžící relace a může vést ke ztrátě neuložených změn.

<p align="center"><a href="../images/language-settings.webp"><img src="../images/language-settings.webp" width="580" alt="Okno nastavení"></a></p>

## Metriky relace a úroveň uvažování

Pokud je vedle výběru modelu dost místa, indikátor se rozšíří a zobrazí kvótu vybraného modelu a rychlost streamování. Najeďte na něj pro přehled zbývajících kvót Google podle skupin modelů a na procento pro místní čas obnovení. Po volání modelu každý panel ukazuje využití kontextu, rychlost streamování, celkovou rychlost včetně tokenů uvažování, podíl zásahů do mezipaměti a čas do prvního tokenu. Kliknutím indikátor připnete nebo zavřete. Tlačítkem v záhlaví přepnete mezi režimy **Automaticky** a **Jen kroužek**.

<p align="center"><a href="../images/session-quota-before-first-call.webp"><img src="../images/session-quota-before-first-call.webp" width="420" alt="Zbývající kvóta modelu"></a></p>

Pokud model nabízí více úrovní uvažování, objeví se v nabídce modelu posuvník. Přetažením vyberte úroveň a uvolněním ji potvrďte. Panel i posuvník používají jazyk nastavený pro Antigravity.

<p align="center"><a href="../images/thinking-effort-high.webp"><img src="../images/thinking-effort-high.webp" width="310" alt="Vysoká úroveň uvažování"></a> <a href="../images/thinking-effort-max.webp"><img src="../images/thinking-effort-max.webp" width="310" alt="Maximální úroveň"></a></p>

## Aktualizace a obnovení

- Pokud aktualizace Regravity mění překlady nebo doplňkové funkce, klikněte na **Použít znovu**, aby se změny projevily. Pokud aktualizace Antigravity přepíše překlad, ověřte kompatibilitu a změny znovu použijte. Mějte na paměti, že přepínání účtů Google a externí modely mohou zůstat v novější verzi Antigravity nedostupné, dokud nevyjde odpovídající aktualizace Regravity — pokud na nich závisíte, aktualizaci Antigravity odložte.
- Modrá tečka u položky **Nastavení** v levém postranním panelu upozorňuje na nové vydání — otevřete ji pro zobrazení poznámek k vydání a přímou aktualizaci. Automatické kontroly lze přepínat v **Nastavení** a ruční tlačítko **Zkontrolovat aktualizace** je vždy k dispozici. Pokud aktualizace v aplikaci není dostupná, stáhněte [`regravity.exe`](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe), ukončete Regravity a nahraďte starý spustitelný soubor. Nastavení zůstane zachováno.
- Chcete-li obnovit původní oficiální verzi, zavřete Antigravity, v levém postranním panelu otevřete **Nastavení**, klikněte na **Obnovit původní verzi** a potvrďte.

> Ponechte si soubor `resources/app.asar.clean-backup` vytvořený při prvním použití. Regravity z něj obnovuje původní aplikaci.

### Plovoucí stavový řádek

V části **Funkce** v levém postranním panelu zapněte **Plovoucí stavový řádek** a použijte změny:

- **Přehled dění na pozadí** — Když okno Antigravity není aktivní, kompaktní plovoucí lišta zobrazuje běžící, na potvrzení čekající, dokončené a chybové konverzace v dvouřádkových položkách s ikonami stavu, časovači a štítky pracovních prostorů. Kliknutím na řádek obnovíte Antigravity a přejdete přímo do dané konverzace.
- **Mini-pilulka, vymazání a chytré skrytí** — Sbalte lištu do úzké mini-pilulky s počty podle stavu, přetáhněte ji na libovolné místo (změna velikosti zůstává ukotvena k nejbližšímu okraji obrazovky) a dokončené řádky zavírejte jednotlivě nebo všechny najednou. Po zavření zůstane lišta skrytá, dokud jiná konverzace nevyžaduje potvrzení, nedokončí se nebo neskončí chybou.
- **Test sítě** *(vestavěný, na vyžádání)* — Rozpozná systémové/env proxy a TUN adaptéry, ověří IPv4/IPv6 výstupy a shodu oblastí, otestuje AI služby (Google, Antigravity API, Gemini, ChatGPT, Claude, Grok, Meta AI, Perplexity, GitHub a vlastní služby) nebo úplný test se streamingem, včetně měření rychlosti a anonymního reportu.
- **Vestavěný panel nastavení** — Kliknutím na ikonu ozubeného kola na liště upravíte **Průhlednost** (55 %–100 %, při zavřeném panelu se po najetí myší obnoví na 100 %), **Vždy nahoře**, **Zobrazit i při aktivním Antigravity** a **Zvukové upozornění**.

<p align="center">
  <a href="../images/floating-hud.webp">
    <img src="../images/floating-hud.webp" width="600" alt="Plovoucí stavový řádek ve světlém režimu se sbalenou mini-pilulkou a v tmavém režimu s vestavěným panelem nastavení">
  </a>
  <br>
  <sub>Plovoucí stavový řádek ve světlém režimu (rozbalená karta a mini-pilulka) a v tmavém režimu s otevřeným vestavěným panelem nastavení.</sub>
</p>

### Obnovení kontextu po komprimaci

Přepnutí volby **Obnovení kontextu po komprimaci** v Regravity se projeví okamžitě — bez kliknutí na **Použít změny** a bez restartu Antigravity:

- **Neinvazivní hook a automatický runtime** — Automaticky zvolí dostupné lokální prostředí v pořadí `Node.js → Python 3 → PowerShell`, zapíše pomocný skript a beze ztráty ostatních vlastních hooků přidá položku `regravity-compact-rehydrate` (`PreInvocation`) do `~/.gemini/config/hooks.json`. Vypnutí položku i skript odstraní (**Obnovit původní verzi** obnoví jen archiv klienta a do `hooks.json` nezasahuje).
- **Spustí se jednou po každé nové komprimaci** — Běžné tahy ihned vrátí `{}` s minimální režií. Teprve když se v přepisu konverzace objeví nová komprimace, jednou vloží stručný souhrn (původní a poslední požadavky uživatele, naposledy upravené a prohlížené soubory a nedávné klíčové akce) a přeskočí starší komprimace z doby před zapnutím.
- **Skrytí citlivých údajů a volitelné zapnutí** — Běžné tajné údaje (Bearer tokeny, API klíče, soukromé klíče apod.) se před vložením automaticky začerní a velikost výstupu je omezena (výchozí 16 KB). Nechte volbu vypnutou, pokud vám stačí nativní komprimace; zapněte ji, pokud dlouhé chaty zapomínají počáteční omezení nebo znovu hledají nedávno upravené soubory.

### Poskytovatelé a modely

> [!IMPORTANT]
> Přepínání účtů Google a integrace externích modelů vyžadují ověřené sestavení Antigravity (aktuálně **2.40.0** pro Windows x64). Po nové aktualizaci Antigravity mohou být tyto dvě funkce dočasně nedostupné, dokud nevyjde odpovídající vydání Regravity (překlady a další vylepšení obvykle zůstávají funkční). Pokud na nich závisíte, odložte aktualizaci Antigravity, dokud Regravity novou verzi nepodpoří.

Otevřete **Účty Google** nebo **Poskytovatelé a modely** v levém postranním panelu a zapněte funkci pro Antigravity 2.40.0 na Windows x64:

- **Účty Google a předplatné ChatGPT** — Přihlaste se ke Googlu v Antigravity a v Regravity vyberte **Uložit aktuální účet**. Chcete-li přidat další účet Google, zvolte **Přidat účet Google**, čímž uložíte aktuální účet a restartujete Antigravity na přihlašovací obrazovku, a poté se přihlaste — Regravity nový účet uloží automaticky. Uložené účty zobrazují štítky úrovně předplatného (`FREE`, `PRO`, `ULTRA`) a zbývající kvóty podle skupin modelů včetně časů obnovení, takže si dostupnost můžete zkontrolovat ještě před kliknutím na **Přepnout a restartovat**. U ChatGPT se přihlaste ve výchozím prohlížeči nebo zkopírujte odkaz do jiného prohlížeče v počítači; všechny účty Google sdílejí místní projekty a historii konverzací. V **Modely** vyberte modely ChatGPT a jednou je použijte pro přepínání v chatu. S přístupem k Orchestratoru na účtu Google můžete povolit provádění pomocí GPT (plánování Neon, provádění GPT).
- **Vlastní služby kompatibilní s OpenAI** — V **Poskytovatelé → Vlastní služby** zadejte název a základní URL API a klíč přidejte jen tehdy, pokud služba vyžaduje ověření (pro služby bez ověření jej lze nechat prázdný), a zvolte **Chat Completions** (výchozí) nebo **Responses** (místní brány jako Magpie podporují např. `http://127.0.0.1:3425/v1`). Načtěte seznam nebo přidejte ID modelu; v **Nastavení modelu** lze otestovat text/nástroje a nastavit kontextové okno (výchozí 8 192 tokenů). S přístupem k Orchestratoru lze před použitím samostatně povolit také modely z vlastních služeb jako vykonavatele a potvrdit kontextové okno v **Nastavení modelu**.
- **Nezávislé přepínače, rychlý režim a soukromí** — ChatGPT i každá vlastní služba mají samostatný přepínač. Nově přidaná služba je výchozí vypnutá a po výběru prvního modelu se označí jako čekající: kliknutím na **Použít a restartovat** změny aktivujete, kliknutím na **Zrušit změny** je zahodíte. Vypnutí skryje modely a zachová účty, klíče, výběry i nastavení vykonavatelů Orchestratoru. U podporovaných modelů ChatGPT kliknutí na blesk vedle názvu přepíná **rychlý režim** (spotřebovává více kvóty předplatného; ukládá se podle účtu a modelu nezávisle na úrovni uvažování). Přepínač **Skrýt údaje o účtech** ve spodní části levého postranního panelu skryje cesty instalace, účty, adresy služeb, využití relací, relace i protokoly v celé aplikaci.
- **Směrování dat, přepínání a odstranění účtů** — Při použití předplacených modelů nebo vlastních služeb se historie, relevantní kód a výsledky nástrojů odesílají do OpenAI nebo zvolené služby pod jejím účtem/klíčem. Přepnutí účtu ChatGPT vyžádá potvrzení a projeví se bez restartu (probíhající výsledky nástrojů se vrátí původnímu účtu), zatímco přepnutí účtu Google používá **Přepnout a restartovat**. Vypnutí nebo obnovení zachovává místní záznamy: ChatGPT odpojte odebráním v Regravity; výchozí účet Google nelze odebrat — odebrat v Regravity lze pouze neaktivní další profily Google po odhlášení v Antigravity a přepnutí profilu.

<p align="center">
  <a href="../images/google-accounts.webp"><img src="../images/google-accounts.webp" width="580" alt="Uložené účty Google se štítky ULTRA, PRO a FREE a ukazateli kvót podle skupin modelů"></a>
  <br>
  <sub>Uložené účty Google se štítky úrovně předplatného a přehledem kvót podle skupin modelů (se zapnutým skrytím údajů).</sub>
</p>

<p align="center">
  <a href="../images/providers.webp"><img src="../images/providers.webp" width="49%" alt="Přepínače poskytovatelů se skrytými údaji o účtech"></a>
  <a href="../images/model-selection.webp"><img src="../images/model-selection-preview.webp" width="49%" alt="Výběr více modelů pro chat"></a>
</p>

<table>
  <tr>
    <td width="35%" valign="top">
      <p align="center">
        <a href="../images/chat-model-menu.webp"><img src="../images/chat-model-menu.webp" width="305" alt="Výběr modelu pro chat a posuvník úrovně uvažování"></a><br>
        <sub>Výběr modelu pro chat a posuvník úrovně uvažování</sub>
      </p>
    </td>
    <td width="65%" valign="middle">
      <p align="center">
        <a href="../images/chat-fast-mode.webp"><img src="../images/chat-fast-mode.webp" width="360" alt="Nápověda rychlého režimu GPT-6.2 Sol uvádí dvojnásobnou rychlost a vyšší čerpání kvóty"></a><br>
        <sub>Nápověda rychlého režimu GPT-6.2 Sol uvádí dvojnásobnou rychlost a vyšší čerpání kvóty</sub>
      </p>
      <p align="center">
        <a href="../images/orchestrator-models.webp"><img src="../images/orchestrator-models.webp" width="570" alt="Nastavení Orchestratoru: Gemini 4 Neon plánuje a GPT-6.2 Sol provádí úkoly"></a><br>
        <sub>Nastavení Orchestratoru: Gemini 4 Neon plánuje a GPT-6.2 Sol provádí úkoly</sub>
      </p>
    </td>
  </tr>
</table>

### Využití relací a lokální archiv relací

Oba pohledy jsou přímo součástí Regravity a čtou lokální data Antigravity pouze pro čtení — bez úpravy klienta a bez restartu:

- **Využití relací** — Prohledává lokální databáze konverzací a shrnuje celkový počet tokenů, podíl zásahů do mezipaměti, tepelnou mapu aktivity, denní trendy a rozdělení podle modelů a pracovních prostorů.
- **Relace** — Fulltextové vyhledávání v názvech, zprávách a kódu; filtrování podle pracovního prostoru a řazení (nejnovější, nejstarší, seskupené podle projektů, velikost, počet zpráv); čtečka konverzací se sbalitelnými bloky uvažování, sbalenými po sobě jdoucími kroky nástrojů a přepínačem **Zobrazit nástroje** (zohledněným i při kopírování a exportu do `.md`); záložky zpráv i celých relací s prohledávatelnými poznámkami a jednotlivé či hromadné přesunutí do Koše Windows.

<p align="center">
  <a href="../images/session-usage.webp"><img src="../images/session-usage.webp" width="49%" alt="Přehled využití relací se souhrnem tokenů, tepelnou mapou aktivity a denním trendem"></a>
  <a href="../images/sessions-archive.webp"><img src="../images/sessions-archive.webp" width="49%" alt="Lokální archiv relací v tmavém režimu se záložkami, blokem uvažování a přepínačem volání nástrojů"></a>
  <br>
  <sub>Přehled využití relací (světlý režim) a čtečka lokálního archivu relací (tmavý režim).</sub>
</p>

## PowerShell

Příkazy spusťte ve složce s `regravity.exe`.

Příkazy pro zapnutí a vypnutí poskytovatelů zároveň nastaví rozhraní Antigravity na angličtinu. Chcete-li zachovat češtinu, nahraďte `en` kódem `cs`.

```powershell
.\regravity.exe locales
.\regravity.exe apply --locale cs
.\regravity.exe apply --locale en --session-metrics
.\regravity.exe apply --locale en --effort-slider
.\regravity.exe apply --locale en --floating-hud
.\regravity.exe apply --locale en --account-models
.\regravity.exe apply --locale en --account-models=false
.\regravity.exe rehydrate --enable
.\regravity.exe rehydrate --disable
.\regravity.exe doctor
.\regravity.exe status
.\regravity.exe restore
.\regravity.exe --help
```

K sestavení ve Windows potřebujete PowerShell 7, Go 1.26.3+ a Wails v2 CLI. Ve složce projektu spusťte `.\build.ps1 -Target gui`. Výsledek najdete v `build/bin/regravity.exe`. Pokud chybí WebView2, nainstalujte [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/en-us/microsoft-edge/webview2/#download) a znovu otevřete Regravity.

## Licence

Regravity je nezávislý komunitní projekt bez oficiálního spojení se společností Google či projektem Antigravity nebo jejich podpory. Google Antigravity a související ochranné známky patří příslušným vlastníkům. Nástroj je určen k osobnímu a vzdělávacímu použití v souladu s podmínkami daného softwaru.

[Licence MIT](../../LICENSE)
