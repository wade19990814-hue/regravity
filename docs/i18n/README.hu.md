<div align="center">
  <h1><img src="../images/regravity.svg" width="100%" alt="Regravity · Google Antigravity"></h1>
  <p><em>Az Antigravity felszáll; a Regravity visszahozza a saját nyelvedre és az irányításod alá.</em></p>
  <p><strong>Váltson modellt a Google Antigravityben, folytassa a Codex / Claude Code / Cursor / OpenCode munkameneteit, és őrizze meg a kulcsfontosságú döntéseket a beszélgetések között.</strong></p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Windows_x64-087F68?style=for-the-badge" alt="A legújabb Regravity letöltése Windows x64 rendszerre"></a>
    <a href="#antigravity-bővítmény"><img src="https://img.shields.io/badge/Plugin-Zero--Patch_(Win%2FmacOS%2FLinux)-1E66F5?style=for-the-badge" alt="Platformfüggetlen, módosításmentes Antigravity bővítmény"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-26344D?style=for-the-badge&logo=github" alt="Kiadások a GitHubon"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.43.0_tested-26344D?style=for-the-badge" alt="Antigravity App 2.43.0 verzióval tesztelve">
    <a href="../../LICENSE"><img src="https://img.shields.io/badge/License-MIT-26344D?style=for-the-badge" alt="MIT-licenc"></a>
  </p>
  <p>
    <sub>
      <a href="./README.zh-CN.md">简体中文</a> · <a href="../../README.md">English</a> · <a href="./README.zh-Hant.md">繁體中文</a> · <a href="./README.ja.md">日本語</a> · <a href="./README.ko.md">한국어</a> · <a href="./README.de.md">Deutsch</a> · <a href="./README.es.md">Español</a> · <a href="./README.fr.md">Français</a> · <a href="./README.pt-BR.md">Português (Brasil)</a> · <a href="./README.ru.md">Русский</a> · <a href="./README.tr.md">Türkçe</a> · <a href="./README.vi.md">Tiếng Việt</a> · <a href="./README.it.md">Italiano</a> · <a href="./README.ar.md">العربية</a> · <a href="./README.id.md">Bahasa Indonesia</a> · <a href="./README.pl.md">Polski</a> · <a href="./README.cs.md">Čeština</a> · <strong>Magyar</strong> · <a href="./README.bg.md">Български</a>
    </sub>
  </p>
</div>

[Gyors kezdés](#gyors-kezdés) · [Csevegésvezérlők](#csevegésvezérlők) · [Fiókok és modellek](#fiókok-és-modellek) · [Munkamenetek és hálózat](#munkamenetek-és-hálózat) · [Bővítmény](#antigravity-bővítmény) · [Frissítés és visszaállítás](#frissítés-és-visszaállítás)

<table>
  <tr>
    <td width="45%" align="center" valign="top">
      <strong><a href="#fiókok-és-modellek">Válasszon a Gemini, a ChatGPT és a Claude közül</a></strong><br>
      <sub>Windows · regravity.exe</sub><br>
      <a href="../images/chat-model-menu.webp"><img src="../images/chat-model-menu.webp" width="100%" alt="Csevegési modellválasztó és gondolkodási szint csúszkája"></a>
    </td>
    <td width="55%" align="center" valign="top">
      <strong><a href="#antigravity-bővítmény">Folytasson egy Codex-munkamenetet az Antigravityben</a></strong><br>
      <sub>Bővítmény · Windows / macOS / Linux</sub><br>
      <a href="../images/handoff-en.webp"><img src="../images/handoff-en.webp" width="100%" alt="Codex-munkamenet folytatása az Antigravityben átadási összefoglalóval"></a><br>
      <strong><a href="#csevegésvezérlők">Vigye át csak a kitűzéseit egy új beszélgetésbe</a></strong><br>
      <sub>Windows · regravity.exe</sub><br>
      <a href="../images/message-pins.webp"><img src="../images/message-pins.webp" width="100%" alt="Üzenet-kitűzők felugró panel az ugrósávon: Mindig, Következő 1x, egyéni kitűző és Új chat kitűzőkkel"></a>
    </td>
  </tr>
</table>

## Gyors kezdés

Válassza ki a platformjához illő megoldást — mindkettő ugyanazokat a helyi kitűzéseket és jegyzeteket használja, Windows rendszeren pedig zökkenőmentesen együttműködnek:

| Megoldás | Platform | Mire ideális |
| --- | --- | --- |
| **[Módosításmentes bővítmény](#antigravity-bővítmény)** | Windows / macOS / Linux (`Antigravity 2.39+`) | Codex / Claude Code / Cursor / OpenCode munkamenetek folytatása, helyi munkamenetek és jegyzetek böngészése, használati elemzés, hálózat-ellenőrzés, memóriasegéd és biztonsági korlátok, valamint csevegési eszközök — a kliens módosítása nélkül túléli a frissítéseket. |
| **[Windows-alkalmazás (`regravity.exe`)](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe)** | Windows x64 (`Antigravity 2.43.0`) | 18 felületfordítás, kvótagyűrű, gondolkodási szint csúszkája, üzenet-kitűzők a csevegésben, lebegő állapotsor, több Google-fiók közötti váltás, ChatGPT/egyéni szolgáltatók és élő modell-útválasztás. |
| **Alkalmazás + Kiegészítő bővítmény** *(Windows rendszeren ajánlott)* | Windows x64 | Teljes Windows-asztali vezérlés, valamint közvetlen Skill + MCP hozzáférés a kitűzésekhez és jegyzetekhez a csevegésben, automatikus hook-duplikációszűréssel. |

**Windows rendszeren (`regravity.exe`)**: [Töltse le a regravity.exe fájlt](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe), és futtassa közvetlenül:

1. **Ellenőrizze a telepítési mappát.** Ha az Antigravity egyéni útvonalon van, kattintson a **Hely módosítása** gombra.
2. Nyissa meg a **Funkciók** részt. Az **Összes bekapcsolása** gomb csak a **Modellek és munkamenetek** csoportra vonatkozik. A **Felület beállításai** alatt válasszon egérmutatót, vagy hagyja meg a rendszer alapértelmezését. A **Bővített fordítás** menüben válasszon nyelvet. A 15 beépített nyelvnél a Regravity kiegészíti a menük, az értesítési terület, a párbeszédablakok és a kimaradt szövegek fordítását, és javítja a megfogalmazást, amíg a nyelv megegyezik az Antigravity nyelvével. Az arab (`ar`), bolgár (`bg`) és magyar (`hu`) fordításhoz hagyja az Antigravity nyelvét **English** értéken. A lebegő panelek kikapcsolt fordítás mellett is követik a felület nyelvét. A beírt szöveg és a beszélgetési előzmények változatlanok maradnak.
3. Lépjen ki teljesen az Antigravityből a tálca értesítési területén is, majd kattintson az **Alkalmazás és újraindítás** gombra. Az újraindítás után bezárhatja a Regravityt. Az **Azonnal életbe lép** rész beállításaihoz nem kell újraindítás.

**Munka folytatása egy másik fejlesztői eszközből (minden platformon)**: Telepítse a [módosításmentes bővítményt](#antigravity-bővítmény), kapcsolja be a **Külső munkamenetek** opciót a **Funkciók** alatt, majd nyissa meg a **Külső** lapot a helyi Codex, Claude Code, Cursor vagy OpenCode munkamenetek csak olvasható böngészéséhez. Kattintson a **Csatolás a csevegéshez** gombra (vagy nyissa meg a **`•••`** menüt a **Másolás folytatáshoz** / **Új csevegés** / **Exportálás** műveletekhez; ahol a csatolás nem támogatott, ott közvetlenül a **Másolás folytatáshoz** jelenik meg), hogy tiszta átadási összefoglalót vigyen át az Antigravitybe.

<p align="center">
  <a href="../images/language-settings.webp"><img src="../images/language-settings.webp" width="63%" alt="Regravity · Antigravity 2.43.0 · Funkciók újraindítási igény szerint, fordítás és egérmutató"></a>
  <a href="../images/session-quota-before-first-call.webp"><img src="../images/session-quota-before-first-call.webp" width="35%" alt="Munkamenet-mutatók és fennmaradó modellkeretek panelje a modellválasztó melletti gyűrű fölött"></a>
</p>

<p align="center"><sub>Beállítóablak Antigravity 2.43.0 verzión · Munkamenet-mutatók és modellkvóta-gyűrű</sub></p>

## Csevegésvezérlők

Tartsa kéznél a kereteket, a gondolkodási szintet, a fontos döntéseket és a háttérfeladatokat csevegés közben. Engedélyezze ezeket a `regravity.exe` **Funkciók** részében:

| Funkció | Használat |
| --- | --- |
| **Munkamenet-mutatók** | Vigye az egeret a modellválasztó melletti gyűrű fölé az 5 órás/heti kvóták, megújulási idők, kontextushasználat, sebesség és gyorsítótár-találatok ellenőrzéséhez. |
| **Gondolkodási szint csúszkája** | Nyissa meg a modellválasztót, és a csúszka húzásával közvetlenül váltson a támogatott gondolkodási szintek között. |
| **Üzenet-kitűzők a csevegésben** | Kattintson a kitűző ikonra bármely üzeneten (vagy jelöljön ki egy részletet) a bal oldali ugrósávra való kitűzéshez; nyissa meg a kitűzőpanelt a pontos bekezdéshez ugráshoz, kattintson a `+` gombra egyéni kitűzőhöz, kattintson egyszer az **Injektálás** gombra a **Következő 1×** vagy újra a **Mindig** módhoz, illetve válassza az **Új chat kitűzőkkel** opciót, hogy csak a kitűzéseit vigye tovább. |
| **Lebegő állapotsor** | Tartson láthatóan egy kompakt, mindig felül lévő sávot más ablakokban végzett munka közben; bármelyik feladatra vagy függő jóváhagyásra kattintva azonnal visszaugorhat az adott beszélgetésbe. |
| **Tömörítés utáni memóriasegéd** | Újraindítás nélkül azonnal működik: hosszú beszélgetés tömörítése után a következő körben automatikusan visszaállítja a legutóbbi célokat, aktív lépéseket és kitűzött szabályokat. |
| **Biztonsági korlátok** | Újraindítás nélkül azonnal működnek: megerősítést kérnek a romboló terminálparancsok vagy a `.env` és privát kulcsok elérése előtt. |

<a href="../images/floating-hud.webp"><img src="../images/floating-hud.webp" width="100%" alt="Lebegő állapotsor világos módban összecsukott mini kapszulával és sötét módban a beépített beállítási fiókkal"></a>

## Fiókok és modellek

Kezeljen több Google-fiókot, csatlakoztasson ChatGPT-előfizetéseket vagy OpenAI/Anthropic-kompatibilis API-kat, és állítson be automatikus tartalékváltást vagy költségtakarékos útválasztást egyetlen felületről.

> [!IMPORTANT]
> A klienst módosító funkciók (fordítások, csevegési elemek, fiókváltás és külső modellek) egy ellenőrzött Windows-kiadásra épülnek — jelenleg az **Antigravity 2.43.0** verzióra. A csak olvasható nézetek és a bővítmény a kliensfrissítések után is tovább működnek.

- **Google-fiókok**: Jelentkezzen be az Antigravityben, majd a **Google-fiókok** alatt kattintson a **Jelenlegi fiók mentése** gombra. Mentsen több fiókot az élő kvóták egymás melletti összehasonlításához, és váltson a **Váltás és újraindítás** gombbal a helyi projektek és előzmények elvesztése nélkül.
- **ChatGPT és egyéni szolgáltatások**: A **Szolgáltatók és modellek** alatt jelentkezzen be a ChatGPT-be, keressen helyi modellátjárókat, vagy adjon hozzá OpenAI- / Anthropic-kompatibilis végpontokat. Válasszon modelleket soron belül, tesztelje a kapcsolatokat, kapcsolja be a **Fast mode** módot, és igény szerint engedélyezze az Orchestrator-végrehajtást.
- **Modell-útválasztás**: A **Modell-útválasztás** alatt kapcsolja be a **Fő csevegés automatikus tartaléka** opciót, hogy korlát vagy hiba esetén automatikusan tartalék modellre váltson, valamint az **Alfeladatok takarékos irányítása** opciót, amely a csak olvasható kutatást vagy a cím-/összefoglaló-hívásokat könnyebb modellekre küldi. A módosítások élőben, az Antigravity újraindítása nélkül mentődnek.
- **Adatvédelmi maszkolás**: Képernyőkép készítése előtt kapcsolja be a bal alsó sarokban a **Fiókadatok elrejtése** opciót az elérési utak, fiókok, szolgáltatáscímek és naplók kitakarásához.

<p align="center">
  <a href="../images/google-accounts.webp"><img src="../images/google-accounts.webp" width="49%" alt="Mentett Google-fiókok ULTRA, PRO és FREE jelvényekkel, valamint modellcsoportonkénti kvótagyűrűkkel"></a>
  <a href="../images/providers.webp"><img src="../images/providers.webp" width="49%" alt="Szolgáltatók és soron belüli modellválasztás elrejtett fiókadatokkal"></a>
</p>

<p align="center">
  <a href="../images/model-routing.webp"><img src="../images/model-routing.webp" width="64%" alt="Modell-útválasztás panel fő csevegési automatikus tartaléklánccal, alfeladatok takarékos irányításával és élő aktivitással"></a>
</p>

<p align="center"><sub>Modell-útválasztás: fő csevegés automatikus tartaléka és alfeladatok takarékos irányítása (élőben, újraindítás nélkül)</sub></p>

<details>
<summary>Fast mode és Orchestrator modellválasztó képernyőképek</summary>

<table>
  <tr>
    <td width="40%" valign="middle">
      <p align="center">
        <a href="../images/chat-fast-mode.webp"><img src="../images/chat-fast-mode.webp" width="360" alt="A GPT-6.2 Sol Fast mode buboréksúgója: 2× sebesség és magasabb felhasználás"></a><br>
        <sub>Fast mode buboréksúgó a GPT-6.2 Sol modellhez</sub>
      </p>
    </td>
    <td width="60%" valign="middle">
      <p align="center">
        <a href="../images/orchestrator-models.webp"><img src="../images/orchestrator-models.webp" width="570" alt="Orchestrator-beállítások: a Gemini 4 Neon tervez, a GPT-6.2 Sol végrehajt"></a><br>
        <sub>Orchestrator: a Gemini 4 Neon tervez, a GPT-6.2 Sol végrehajt</sub>
      </p>
    </td>
  </tr>
</table>

</details>

## Munkamenetek és hálózat

Ezek az eszközök az Antigravity módosítása nélkül működnek — a `regravity.exe` ablakában vagy közvetlenül az Antigravityn belül az alábbi bővítménnyel.

- **Munkamenetek**: Teljes szöveges keresés a helyi beszélgetésekben, gondolkodási és eszközblokkok ki-/bekapcsolása, átadási összefoglalók másolása, Markdown-exportálás, illetve régi munkamenetek biztonságos áthelyezése a rendszer Lomtárába.
- **Helyi jegyzetek**: Váltson a **Jegyzetek** aloldalra újrahasznosítható Markdown-jegyzetek létrehozásához, kereséséhez, szerkesztéséhez és másolásához (időbélyeggel, forrásmunkamenettel és projekttel), alakítson át bármely kitűzést egy kattintással jegyzetté (**Mentés jegyzetként**), és tegye lehetővé az Antigravity számára, hogy a Regravity Skill révén csevegés közben olvassa vagy mentse a jegyzeteket.
- **Munkamenet-használat**: Tekintse át az összesített tokeneket, a gyorsítótár-találati arányt, a becsült API-költséget, a napi aktivitási hőtérképet, a modell/munkaterület szerinti bontást és a gyorsítótár-állapot figyelmeztetéseit.
- **Hálózat-ellenőrzés**: Ellenőrizze a proxy/TUN útválasztást, az **IPv4 / IPv6** kilépési adatokat (régió, szolgáltató, ASN), valamint az Antigravity és az MI-szolgáltatások elérhetőségét. Hasonlítsa össze a ChatGPT, a Claude és a Cloudflare kilépési címeit, igény szerint vizsgálja meg az **UDP/STUN és a továbbító DNS-kiszolgáló DNS/ECS** adatszivárgását, mérje meg a sebességet, és másolja ki az érzékeny adatoktól megtisztított jelentést. Proxy megadásakor a rendszer DNS- és UDP-tesztje kimarad. Az opcionális IPv4-es STUN-teszt felfedheti a nyilvános IP-címét, és nem vizsgálja a böngésző WebRTC-kapcsolatát. Válasz nélkül az eredmény nem egyértelmű.

<p align="center">
  <a href="../images/sessions-archive.webp"><img src="../images/sessions-archive.webp" width="49%" alt="Helyi munkamenet-archívum sötét módban könyvjelzőkkel, Jegyzetek lappal, gondolkodási blokkal és eszközhívás-kapcsolóval"></a>
  <a href="../images/sessions-notes.webp"><img src="../images/sessions-notes.webp" width="49%" alt="Önálló helyi Jegyzetek oldal sötét módban kereséssel, projekt/munkamenet címkékkel, Markdown tartalommal és másolás/ugrás műveletekkel"></a>
</p>

<p align="center"><sub>Munkamenet-archívum és önálló Helyi jegyzetek (egy kattintásos kitűző-jegyzet átalakítás és Skill-hozzáférés)</sub></p>

<p align="center">
  <a href="../images/session-usage.webp"><img src="../images/session-usage.webp" width="49%" alt="Tokenösszesítés, napi trend és felhasználás modellenként"></a>
  <a href="../images/network-check.webp"><img src="../images/network-check.webp" width="49%" alt="Hálózat-ellenőrzés maszkolt proxyval és IPv4/IPv6 kilépési régiókkal, sebességteszttel és AI-szolgáltatások elérhetőségével"></a>
</p>

<p align="center"><sub>Munkamenet-használati elemzés · Hálózat-ellenőrzés és sebességteszt</sub></p>

## Antigravity bővítmény

- **Windows rendszeren a `regravity.exe` használatával**: Ez a **Skill + MCP híd**, amely lehetővé teszi az Antigravity számára, hogy közvetlenül a csevegésben keresse, olvassa és frissítse a **beszélgetési kitűzéseket** (a nem injektált kitűzéseket is beleértve) és a **helyi jegyzeteket**. Kapcsolja be a **Regravity kiegészítő bővítmény (Skill + MCP)** opciót a **Funkciók** alatt (vagy kattintson a **Skill és MCP telepítése** gombra a **Munkamenetek → Jegyzetek** részben). A nem módosított bővítményfájlok a Regravity frissítésekor automatikusan szinkronban maradnak, míg a helyi szerkesztések mindaddig megmaradnak, amíg a felülírásuk mellett nem dönt (Lomtárba mentett biztonsági másolattal).
- **macOS / Linux / módosításmentes használat esetén** (**Antigravity 2.39+** és **Node.js 22.5+**): A [`plugins/regravity`](../../plugins/regravity/README.md) önállóan működik teljes módosításmentes kiadásként (5 lapos oldalsáv + háttérbeli hookok + Skill/MCP). Töltse le a `regravity-plugin-v<version>.zip` fájlt a [GitHub Releases](https://github.com/wadewu-ml/regravity/releases) oldalról és csomagolja ki az Antigravity bővítménymappájába, vagy illessze be az alábbi utasítást bármelyik Antigravity-csevegésbe az automatikus telepítéshez vagy frissítéshez:

```text
Telepítsd (vagy frissítsd) a Regravity bővítményt: ellenőrizd a Node.js 22.5+ meglétét, töltsd le kizárólag a plugins/regravity mappát a https://github.com/wadewu-ml/regravity tárolóból a globális Antigravity bővítménymappámba (~/.gemini/config/plugins/regravity macOS/Linux alatt, %USERPROFILE%\.gemini\config\plugins\regravity Windows alatt), töröld az ideiglenes fájlokat, és ne szerkeszd kézzel a ~/.gemini/config/config.json fájlt. Erősítsd meg, hogy a bővítmény és a regravity_studio szerver készen áll, majd add meg a [Regravity](customization://regravity) hivatkozást.
```

Bekapcsolás után közvetlenül a csevegésben kérheti az Antigravityt: *„Keress rá a helyi jegyzeteimben a hitelesítés tervezésére”*, *„Mentsd el ezt a döntést helyi jegyzetként”*, *„Tűzd ki ezt a szabályt a jelenlegi munkamenethez”* vagy *„Ellenőrizd az AI hálózati kapcsolatomat”*. A kézi telepítéshez és a funkciók összehasonlításához lásd a **[Bővítmény útmutatóját](../../plugins/regravity/README.md)**.

## Frissítés és visszaállítás

- **Frissítés**: Ellenőrizze a **Beállítások** lapot, amikor megjelenik a kék pötty, vagy cserélje le a `regravity.exe` fájlt. Antigravity-frissítés után nyissa meg újra a Regravityt, hogy egyetlen kattintással visszaállítsa a nyelvét és funkcióit.
- **Visszaállítás**: Lépjen ki az Antigravityből, majd válassza a **Beállítások → Eredeti verzió visszaállítása** menüpontot (hagyja a helyén a `resources/app.asar.clean-backup` fájlt). Az azonnali hookok és a kiegészítő bővítmény külön-külön is kikapcsolhatók a **Funkciók** alatt.

<details>
<summary>CLI-parancsok, forrásból fordítás és hibaelhárítás</summary>

A `--locale` elhagyásával megmarad a fordítási beállítás. Az Antigravity nyelvének követéséhez használja a `--locale en` kapcsolót, vagy válasszon csomagot a `.\regravity.exe locales` által felsoroltak közül.

| Feladat | Parancs |
| --- | --- |
| Nyelvek listázása | `.\regravity.exe locales` |
| Magyar nyelv alkalmazása | `.\regravity.exe apply --locale hu` |
| Csevegési elemek alkalmazása | `.\regravity.exe apply --locale en --session-metrics --effort-slider --floating-hud --message-pins` |
| Modellek be- / kikapcsolása | `.\regravity.exe apply --locale en --account-models` / `--account-models=false` |
| Memóriasegéd hook | `.\regravity.exe rehydrate --enable` / `--disable` |
| Kiegészítő bővítmény | `.\regravity.exe plugin --install` / `--update` / `--remove` |
| Állapot / diagnosztika / visszaállítás | `.\regravity.exe status` / `doctor` / `restore` |

- **Fordítás forrásból** (Windows, PowerShell 7, Go 1.26.3+, Wails v2 CLI): `.\build.ps1 -Target gui` → `build/bin/regravity.exe`.
- **Hiányzó WebView2 indításkor**: Telepítse a [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/en-us/microsoft-edge/webview2/#download) csomagot, majd indítsa újra a `regravity.exe` fájlt.

</details>

---

## Felelősségkizárás

1. Ez egy nem hivatalos, közösség által karbantartott projekt, amely nem áll kapcsolatban a Google-lel vagy az Antigravityvel, és nem rendelkezik azok jóváhagyásával vagy felhatalmazásával.
2. A Google Antigravity és a kapcsolódó védjegyek a megfelelő tulajdonosaikhoz tartoznak.
3. Ez az eszköz személyes és oktatási használatra készült. Kérjük, tartsa be az érintett szoftverek használati feltételeit.

[MIT-licenc](../../LICENSE) · [Fordítási források és licencek](../../assets/patches/TRANSLATION-NOTICES.txt)
