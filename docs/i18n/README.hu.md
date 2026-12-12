<div align="center">
  <h1><img src="../images/regravity.svg" width="100%" alt="Regravity · Google Antigravity · Windows x64"></h1>
  <p>Hordozható Windows-eszköz a <strong>Google Antigravity</strong> alkalmazáshoz: 18 fordítási csomag, munkamenet-mutatók és keretek, gondolkodási szint csúszkája, lebegő állapotsor, helyi munkamenet-használat és archívumkezelés, Google-fiókváltás, valamint ChatGPT és OpenAI-kompatibilis modellek. A beállítóablak 19 nyelven érhető el.</p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Latest_(Windows_x64)-087F68?style=for-the-badge" alt="A stabil kiadás letöltése Windows x64 rendszerre"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-26344D?style=for-the-badge&logo=github" alt="Kiadások a GitHubon"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.40.0_tested-26344D?style=for-the-badge" alt="Antigravity 2.40.0 verzióval tesztelve">
    <a href="../../LICENSE"><img src="https://img.shields.io/badge/License-MIT-26344D?style=for-the-badge" alt="MIT-licenc"></a>
  </p>
  <p>
    <sub>
      <a href="./README.zh-CN.md">简体中文</a> · <a href="../../README.md">English</a> · <a href="./README.zh-Hant.md">繁體中文</a> · <a href="./README.ja.md">日本語</a> · <a href="./README.ko.md">한국어</a> · <a href="./README.de.md">Deutsch</a> · <a href="./README.es.md">Español</a> · <a href="./README.fr.md">Français</a> · <a href="./README.pt-BR.md">Português (Brasil)</a> · <a href="./README.ru.md">Русский</a> · <a href="./README.tr.md">Türkçe</a> · <a href="./README.vi.md">Tiếng Việt</a> · <a href="./README.it.md">Italiano</a> · <a href="./README.ar.md">العربية</a> · <a href="./README.id.md">Bahasa Indonesia</a> · <a href="./README.pl.md">Polski</a> · <a href="./README.cs.md">Čeština</a> · <strong>Magyar</strong> · <a href="./README.bg.md">Български</a>
    </sub>
  </p>
</div>

## Első lépések

1. Indítsa el a `regravity.exe` fájlt. A bal oldalsáv alján válassza a **Magyar** nyelvet a beállítóablakhoz; a közvetlenül fölötte lévő **Fiókadatok elrejtése** kapcsoló minden nézetben kitakarja az érzékeny adatokat képernyőképekhez, a **Beállítások** részben pedig a **Megjelenés** opciót válthatja **Rendszer**, **Világos** és **Sötét** mód között.
2. A **Nyelv** részben válassza a **Magyar** lehetőséget (vagy hagyja **English** nyelven). Nyissa meg a **Funkciók** menüpontot a bal oldalsávon, és igény szerint kapcsolja be a **Munkamenet-mutatók**, a **Gondolkodási szint csúszkája**, a **Lebegő állapotsor** vagy a **Kontextus-helyreállítás tömörítés után** funkciót. Ha a program helye hibás, a **Hely módosítása** gombbal válassza ki az `Antigravity.exe` fájlt tartalmazó mappát.
3. Mentse a munkáját, zárja be az Antigravityt, majd kattintson a **Módosítások alkalmazása** gombra. Az Antigravity újraindulása után bezárhatja a Regravityt.

> [!WARNING]
> A kényszerített kilépés megszakítja a futó munkameneteket, és a nem mentett módosítások elveszhetnek.

<p align="center"><a href="../images/language-settings.webp"><img src="../images/language-settings.webp" width="580" alt="Beállítóablak"></a></p>

## Munkamenet-mutatók és gondolkodási szint

Ha van elegendő hely, a modellválasztó melletti jelző kibővül, és megjeleníti az aktuális modell keretét és a streamelési sebességet. A jelző fölé húzva a mutatót megtekintheti a Google fennmaradó kereteit modellcsoportonként. A százalékérték fölött a megújulás helyi ideje jelenik meg. Modellhívás után minden panel mutatja a kontextushasználatot, a streamelési sebességet, a gondolkodási tokeneket is beleszámító teljes sebességet, a gyorsítótár-találati arányt és az első tokenig eltelt időt. Kattintással rögzítheti vagy bezárhatja a panelt. A fejléc gombjával az **Automatikus** és a **Csak gyűrű** mód között válthat.

<p align="center"><a href="../images/session-quota-before-first-call.webp"><img src="../images/session-quota-before-first-call.webp" width="420" alt="Fennmaradó modellkeret"></a></p>

Ha a modell több gondolkodási szintet támogat, a modell menüjében megjelenik egy csúszka. Húzza a kívánt szintre, majd engedje el. A panel és a csúszka az Antigravityben alkalmazott nyelvet követi.

<p align="center"><a href="../images/thinking-effort-high.webp"><img src="../images/thinking-effort-high.webp" width="310" alt="Magas gondolkodási szint"></a> <a href="../images/thinking-effort-max.webp"><img src="../images/thinking-effort-max.webp" width="310" alt="Maximális szint"></a></p>

## Frissítés és visszaállítás

- Ha a Regravity frissítése módosítja a fordítást vagy a kiegészítő funkciókat, a változások használatához kattintson az **Ismételt alkalmazás** gombra. Ha az Antigravity frissítése felülírja a fordítást, ellenőrizze a kompatibilitást, majd alkalmazza újra a beállításokat. Vegye figyelembe, hogy a Google-fiókváltás és a külső modellek egy újabb Antigravity-verzión a hozzá illő Regravity-frissítés megjelenéséig elérhetetlenek maradhatnak — ha ezekre támaszkodik, halassza el az Antigravity frissítését.
- A bal oldalsávon lévő **Beállítások** pont melletti kék pötty új kiadást jelez — megnyitva megtekintheti a kiadási megjegyzéseket és helyben frissíthet. Az automatikus ellenőrzés a **Beállítások** részben kapcsolható ki-be, a kézi **Frissítések keresése** gomb pedig mindig elérhető. Ha az alkalmazáson belüli frissítés nem érhető el, töltse le a(z) [`regravity.exe`](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe) fájlt, zárja be a Regravityt, és cserélje le a régi futtatható fájlt. A beállítások megmaradnak.
- Az eredeti hivatalos verzió visszaállításához zárja be az Antigravityt, nyissa meg a **Beállítások** pontot a bal oldalsávon, kattintson az **Eredeti verzió visszaállítása** gombra, majd erősítse meg.

> Őrizze meg az első alkalmazáskor létrejövő `resources/app.asar.clean-backup` fájlt. A Regravity ebből állítja vissza az eredeti alkalmazást.

### Lebegő állapotsor

Kapcsolja be a **Lebegő állapotsor** funkciót a bal oldalsáv **Funkciók** részében, majd alkalmazza a módosításokat:

- **Háttértevékenység egy pillantásra** — Amíg az Antigravity nincs fókuszban, egy kompakt lebegő ablak kétsoros tételekben listázza a futó, jóváhagyásra váró, befejezett és hibás beszélgetéseket állapotikonokkal, eltelt idővel és munkaterület-címkékkel. Egy sorra kattintva visszaállítja az Antigravity ablakát, és közvetlenül az adott beszélgetésre ugrik.
- **Mini kapszula, törlés és intelligens elrejtés** — Összecsukhatja az állapotsort vékony, állapotonkénti számlálókat mutató mini kapszulává, áthúzhatja bárhová (átméretezéskor a legközelebbi képernyőszélhez igazodva marad), és egyenként vagy egyszerre is eltüntetheti a befejezett sorokat. Bezárás után rejtve marad, amíg egy másik beszélgetés jóváhagyásra nem vár, be nem fejeződik vagy hibára nem fut.
- **Hálózat teszt** *(beépített, kérésre)* — Felismeri a rendszer/környezeti proxyt és a TUN adaptereket, ellenőrzi az IPv4/IPv6 kilépést, teszteli az AI-szolgáltatásokat (Google, Antigravity API, Gemini, ChatGPT, Claude, Grok, Meta AI, Perplexity, GitHub és egyéni szolgáltatások) vagy a teljes tesztet streaminggel, valamint sebességtesztet és anonimizált jelentést kínál.
- **Beépített beállítási fiók** — A sáv fogaskerék ikonjára kattintva állíthatja be az **Átlátszóság** (55%–100%, becsukott fióknál egérrávitelre 100%-ra áll vissza), a **Mindig felül**, a **Megjelenítés aktív Antigravity mellett is** és a **Hangjelzés** opciókat.

<p align="center">
  <a href="../images/floating-hud.webp">
    <img src="../images/floating-hud.webp" width="600" alt="Lebegő állapotsor világos módban összecsukott mini kapszulával és sötét módban a beépített beállítási fiókkal">
  </a>
  <br>
  <sub>Lebegő állapotsor világos módban (kibontott kártya és mini kapszula) és sötét módban, nyitott beépített beállítási fiókkal.</sub>
</p>

### Kontextus-helyreállítás tömörítés után

A **Kontextus-helyreállítás tömörítés után** kapcsoló a Regravity ablakban azonnal életbe lép — nincs szükség a **Módosítások alkalmazása** gombra vagy az Antigravity újraindítására:

- **Beavatkozásmentes hook és automatikus futtatókörnyezet** — Automatikusan választ helyi futtatókörnyezetet `Node.js → Python 3 → PowerShell` sorrendben, létrehozza a segédszkriptet, és a meglévő egyéni hookok megőrzésével hozzáadja a `regravity-compact-rehydrate` (`PreInvocation`) bejegyzést a `~/.gemini/config/hooks.json` fájlhoz. Kikapcsoláskor a bejegyzés és a szkript is törlődik (az **Eredeti verzió visszaállítása** csak a klienst állítja vissza, a `hooks.json` fájlt nem érinti).
- **Új tömörítésenként egyszer fut le** — A normál körök azonnal `{}` választ adnak minimális terheléssel. Csak új tömörítési esemény megjelenésekor szúr be egyszer egy tömör összefoglalót (kezdeti és legutóbbi felhasználói kérések, nemrég módosított és megtekintett fájlok, legutóbbi fő műveletek), kihagyva a bekapcsolás előtti régebbi tömörítéseket.
- **Automatikus kitakarás és opcionális használat** — A gyakori titkos adatokat (Bearer tokenek, API-kulcsok, privát kulcsok stb.) beszúrás előtt automatikusan kitakarja, a méretet pedig korlátozza (alapértelmezésben 16 KB). Hagyd kikapcsolva, ha a beépített tömörítés elegendő; kapcsold be, ha a hosszú beszélgetések hajlamosak elfelejteni a korai megkötéseket vagy újra keresni a fájlokat.

### Szolgáltatók és modellek

> [!IMPORTANT]
> A Google-fiókváltás és a külső modellek integrációja ellenőrzött Antigravity-kiadást igényel (jelenleg **2.40.0** Windows x64-en). Új Antigravity-frissítés után ez a két funkció átmenetileg elérhetetlenné válhat, amíg meg nem jelenik a hozzá illő Regravity-kiadás (a fordításokat és a többi bővítést ez általában nem érinti). Ha ezekre támaszkodik, halassza el az Antigravity frissítését, amíg a Regravity támogatja az új verziót.

Nyissa meg a **Google-fiókok** vagy a **Szolgáltatók és modellek** részt a bal oldalsávon, és engedélyezze az Antigravity 2.40.0 Windows x64-es verziójához:

- **Google-fiókok és ChatGPT-előfizetés** — Jelentkezzen be a Google-fiókba az Antigravityben, majd a Regravityben válassza a **Jelenlegi fiók mentése** lehetőséget. További Google-fiók hozzáadásához válassza a **Google-fiók hozzáadása** lehetőséget az aktuális fiók mentéséhez és az Antigravity bejelentkezési képernyőre való újraindításához, majd jelentkezzen be ott — a Regravity automatikusan menti az új fiókot. A mentett fiókok megjelenítik az előfizetési szint jelvényeit (`FREE`, `PRO`, `ULTRA`) és a modellcsoportonként fennmaradó kereteket a megújulási idővel együtt, így a **Váltás és újraindítás** előtt ellenőrizheti a rendelkezésre állást. A ChatGPT-hez jelentkezzen be az alapértelmezett böngészőben, vagy másolja át a hivatkozást egy másik böngészőbe; minden Google-fiók ugyanazokat a helyi projekteket és előzményeket használja. A **Modellek** alatt válassza ki a ChatGPT-modelleket és alkalmazza egyszer. Orchestrator-hozzáféréssel engedélyezheti a GPT-végrehajtást (Neon tervezés + GPT végrehajtás).
- **Egyéni OpenAI-kompatibilis szolgáltatások** — A **Szolgáltatók → Egyéni szolgáltatások** részben adja meg a nevet és az API-alapcímet, API-kulcsot pedig csak akkor, ha a szolgáltatás hitelesítést igényel (hitelesítés nélküli szolgáltatásoknál üresen hagyható), majd válassza a **Chat Completions** (alapértelmezett) vagy a **Responses** protokollt (helyi átjárók, pl. Magpie: `http://127.0.0.1:3425/v1`). Töltse le a listát vagy adjon meg modellazonosítót; a **Modellbeállítások** alatt tesztelheti a szöveg/eszköz visszajelzést és megadhatja a kontextusablakot (alapértelmezés: 8 192 token). Orchestrator-hozzáféréssel külön engedélyezheti az egyéni szolgáltatások modelljeit is végrehajtóként, és ellenőrizheti a kontextusablakot a **Modellbeállítások** alatt.
- **Külön kapcsolók, Gyors mód és adatvédelem** — A ChatGPT és minden egyéni szolgáltatás külön kapcsolóval rendelkezik. Az újonnan hozzáadott szolgáltatás alapértelmezésben ki van kapcsolva, és az első modell kiválasztásakor függőben lévőként jelenik meg: az **Alkalmazás és újraindítás** gombbal aktiválhatja, a **Módosítások elvetése** gombbal pedig elvetheti a függőben lévő módosításokat. Kikapcsoláskor a modellek elrejtésre kerülnek, a fiókok, kulcsok, kijelölések és az Orchestrator végrehajtói beállítások megmaradnak. Támogatott ChatGPT-modelleknél a név melletti villám ikon kapcsolja a **Gyors módot** (több előfizetési keretet használ; fiókonként és modellenként mentve, a gondolkodási szinttől függetlenül). A bal oldalsáv alján található **Fiókadatok elrejtése** kapcsolóval az egész alkalmazásban kitakarhatja a telepítési útvonalakat, a fiókokat, a szolgáltatás-URL-eket, a munkamenet-használatot, a munkameneteket és a naplókat.
- **Adatirányítás, fiókváltás és törlés** — Előfizetéses vagy egyéni modellek használatakor az előzmények, releváns kód és eszközeredmények az adott fiókkal/kulccsal kerülnek az OpenAI-hoz vagy a megadott végponthoz. A ChatGPT-fiókváltás megerősítést kér és újraindítás nélkül lép életbe (a folyamatban lévő eszközeredmények a kérő fiókhoz térnek vissza), míg a Google-fiókváltás a **Váltás és újraindítás** gombbal történik. Kikapcsoláskor vagy visszaállításkor a helyi adatok megmaradnak: a ChatGPT leválasztásához távolítsa el a Regravityben; az alapértelmezett Google-fiók nem távolítható el, csak az inaktív további Google-profilok törölhetők a Regravityben, miután kijelentkezett az Antigravityben és másik profilra váltott.

<p align="center">
  <a href="../images/google-accounts.webp"><img src="../images/google-accounts.webp" width="580" alt="Mentett Google-fiókok ULTRA, PRO és FREE szintjelvényekkel és modellcsoportonkénti keretsávokkal"></a>
  <br>
  <sub>Mentett Google-fiókok előfizetési szintjelvényekkel és modellcsoportonkénti keretáttekintéssel (adatvédelmi kitakarással).</sub>
</p>

<p align="center">
  <a href="../images/providers.webp"><img src="../images/providers.webp" width="49%" alt="Szolgáltatók kapcsolói elrejtett fiókadatokkal"></a>
  <a href="../images/model-selection.webp"><img src="../images/model-selection-preview.webp" width="49%" alt="Több modell kiválasztása a csevegéshez"></a>
</p>

<table>
  <tr>
    <td width="35%" valign="top">
      <p align="center">
        <a href="../images/chat-model-menu.webp"><img src="../images/chat-model-menu.webp" width="305" alt="Modellválasztó és a gondolkodási szint csúszkája a csevegésben"></a><br>
        <sub>Modellválasztó és a gondolkodási szint csúszkája a csevegésben</sub>
      </p>
    </td>
    <td width="65%" valign="middle">
      <p align="center">
        <a href="../images/chat-fast-mode.webp"><img src="../images/chat-fast-mode.webp" width="360" alt="A GPT-6.2 Sol gyors módjának súgója kétszeres sebességet és nagyobb keretfelhasználást jelez"></a><br>
        <sub>A GPT-6.2 Sol gyors módjának súgója kétszeres sebességet és nagyobb keretfelhasználást jelez</sub>
      </p>
      <p align="center">
        <a href="../images/orchestrator-models.webp"><img src="../images/orchestrator-models.webp" width="570" alt="Az Orchestrator beállításai: a Gemini 4 Neon tervez, a GPT-6.2 Sol végrehajtja a feladatokat"></a><br>
        <sub>Az Orchestrator beállításai: a Gemini 4 Neon tervez, a GPT-6.2 Sol végrehajtja a feladatokat</sub>
      </p>
    </td>
  </tr>
</table>

### Munkamenet-használat és helyi munkamenet-archívum

Mindkét nézet közvetlenül a Regravityben érhető el, és csak olvasási módban vizsgálja a helyi Antigravity-adatokat — nincs szükség a kliens módosítására vagy újraindítására:

- **Munkamenet-használat** — Átvizsgálja a helyi beszélgetési adatbázisokat, és összegzi az összes tokent, a gyorsítótár-találati arányt, az aktivitási hőtérképet, a napi trendeket, valamint a modellek és munkaterületek szerinti bontást.
- **Munkamenetek** — Teljes szöveges keresés címekben, üzenetekben és kódban; munkaterület szerinti szűrés és rendezés (legújabb, legrégebbi, projekt szerinti csoportosítás, méret, üzenetszám); beszélgetésolvasó összecsukható gondolkodási blokkokkal, összevont egymást követő eszközlépésekkel és **Eszközök mutatása** kapcsolóval (másoláskor és `.md` exportáláskor is érvényesül); kereshető jegyzetekkel ellátható üzenet- és teljes munkamenet-könyvjelzők; valamint egyedi vagy csoportos törlés a Windows Lomtárába.

<p align="center">
  <a href="../images/session-usage.webp"><img src="../images/session-usage.webp" width="49%" alt="Munkamenet-használati áttekintés tokenösszesítéssel, aktivitási hőtérképpel és napi trenddel"></a>
  <a href="../images/sessions-archive.webp"><img src="../images/sessions-archive.webp" width="49%" alt="Helyi munkamenet-archívum sötét módban könyvjelzőkkel, gondolkodási blokkal és eszközhívás-kapcsolóval"></a>
  <br>
  <sub>Munkamenet-használati áttekintés (világos mód) és helyi munkamenet-archívum olvasója (sötét mód).</sub>
</p>

## PowerShell

A parancsokat a `regravity.exe` fájlt tartalmazó mappában futtassa.

A szolgáltatók be- és kikapcsolására szolgáló parancsok az Antigravity felületét is angolra állítják. A magyar felület megtartásához az `en` helyett írjon `hu`-t.

```powershell
.\regravity.exe locales
.\regravity.exe apply --locale hu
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

A Windows-verzió elkészítéséhez PowerShell 7, Go 1.26.3+ és Wails v2 CLI szükséges. Futtassa a projekt mappájában a `.\build.ps1 -Target gui` parancsot. Az eredmény a `build/bin/regravity.exe` fájl. Ha hiányzik a WebView2, telepítse a [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/en-us/microsoft-edge/webview2/#download) összetevőt, majd indítsa újra a Regravityt.

## Licenc

A Regravity független közösségi projekt. A Google és az Antigravity nem áll kapcsolatban vele, és hivatalosan nem támogatja. A Google Antigravity és a kapcsolódó védjegyek a tulajdonosaikat illetik. Az eszköz személyes és oktatási célra használható, az érintett szoftver feltételeinek betartásával.

[MIT-licenc](../../LICENSE)
