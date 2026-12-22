<div align="center">
  <h1><img src="../images/regravity.svg" width="100%" alt="Regravity · Google Antigravity"></h1>
  <p><strong>Váltson modellt a Google Antigravityben, folytassa a más eszközökben megkezdett munkát, és vigye át a fontos döntéseket az új beszélgetésbe.</strong></p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Windows_x64-087F68?style=for-the-badge" alt="A legújabb Regravity letöltése Windows x64 rendszerre"></a>
    <a href="#antigravity-bővítmény"><img src="https://img.shields.io/badge/Plugin-Zero--Patch_(Win%2FmacOS%2FLinux)-1E66F5?style=for-the-badge" alt="Cross-platform zero-patch Antigravity plugin"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-26344D?style=for-the-badge&logo=github" alt="Kiadások a GitHubon"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.42.0_tested-26344D?style=for-the-badge" alt="Antigravity App 2.42.0 verzióval tesztelve">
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
      <strong><a href="#antigravity-bővítmény">Másolja a Codex összefoglalóját az új beszélgetésbe</a></strong><br>
      <sub>Bővítmény · Windows / macOS / Linux</sub><br>
      <a href="../images/handoff-en.webp"><img src="../images/handoff-en.webp" width="100%" alt="Másolja a Codex összefoglalóját az új beszélgetésbe"></a><br>
      <strong><a href="#csevegésvezérlők">Kezdjen beszélgetést csak a kitűzött elemekkel</a></strong><br>
      <sub>Windows · regravity.exe</sub><br>
      <a href="../images/message-pins.webp"><img src="../images/message-pins.webp" width="100%" alt="Üzenet-kitűzők panel Mindig/Következő 1x injektálással, egyéni kitűzővel és Új chat kitűzőkkel"></a>
    </td>
  </tr>
</table>

## Gyors kezdés

A Regravity két formában érhető el, amelyek külön-külön és egymás mellett is működnek:
- **[Antigravity bővítmény](#antigravity-bővítmény) (Windows / macOS / Linux, Antigravity 2.39+)** — natívan fut az Antigravityn belül a kliens módosítása nélkül, így frissítések után is működik.
- **`regravity.exe` (Windows x64)** — hordozható beállítóablak a felületfordításokhoz, csevegési elemekhez, Google-fiókváltáshoz, külső modellekhez, valamint a beépített munkamenet- és hálózati eszközökhöz. A beállítások alkalmazása után bezárható.

[Töltse le a regravity.exe fájlt](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe), és futtassa közvetlenül (a bal alsó menüben 19 beállítási nyelv érhető el):

1. **Erősítse meg a telepítési mappát.** Ha az Antigravity egyéni könyvtárban van, használja a **Hely módosítása** gombot.
2. **Válasszon nyelvet és funkciókat.** A **Nyelv** alatt válasszon ki egy nyelvet (vagy maradjon az angolnál), majd a **Funkciók** alatt kapcsolja be a kívánt lehetőségeket. A fordítás kizárólag a felület szövegét érinti, a promptokat és a csevegési előzményeket soha nem módosítja.
3. **Lépjen ki az Antigravityből, majd alkalmazza a beállításokat.** Mentse a munkáját, zárja be teljesen az Antigravityt, és kattintson a **Módosítások alkalmazása** gombra. Miután az Antigravity újraindult, bezárhatja a Regravityt.

> [!WARNING]
> Ha bezáráskor az Antigravity a rendszertálcára kerül, előbb ott lépjen ki belőle. A **Kényszerített kilépés és újrapróbálás** megszakíthatja az aktív munkameneteket, és a nem mentett módosítások elveszéséhez vezethet.

<p align="center">
  <a href="../images/language-settings.webp"><img src="../images/language-settings.webp" width="63%" alt="A Regravity beállítóablaka az Antigravity v2.42.0 verzióval, az oldalsávval és a kiválasztott egyszerűsített kínai nyelvvel"></a>
  <a href="../images/session-quota-before-first-call.webp"><img src="../images/session-quota-before-first-call.webp" width="35%" alt="Munkamenet-mutatók és fennmaradó modellkeretek panelje a modellválasztó melletti gyűrű fölött"></a>
</p>

<p align="center"><sub>Beállítás Antigravity 2.42.0 verzión · Munkamenet-metrikák és modellkvóták</sub></p>

## Csevegésvezérlők

| Funkció | Mit csinál |
| --- | --- |
| **Munkamenet-mutatók** | Vigye az egeret a modellválasztó melletti gyűrű fölé az 5 órás és heti keretek, a megújulási idők, a kontextushasználat, a sebesség és a gyorsítótár-találatok megtekintéséhez. |
| **Gondolkodási szint csúszkája** | A támogatott gondolkodási szinteket közvetlenül a modellválasztó menüben állíthatja be. |
| **Lebegő állapotsor** | Kövesse a háttérfeladatokat és a függőben lévő jóváhagyásokat egy kompakt, mindig felül lévő sávon; bármelyik sorra kattintva azonnal visszaugorhat. |
| **Üzenet-kitűzők a chatben** | Tűzz ki üzeneteket, kijelölt részleteket vagy egyéni kitűzőket az oldalsávra pontos bekezdésugrással; a panelben kattints egyszer az injektálás gombra a következő körre, majd még egyszer minden körhöz, vagy indíts új chatet csak a kitűzőkkel. |
| **Tömörítés utáni memóriasegéd** | Egy hosszú beszélgetés tömörítése után a következő körben automatikusan visszaadja a legutóbbi célokat, az aktív lépéseket, a kitűzött szabályokat és a munkaterület kontextusát. |
| **Biztonsági korlátok** | Megerősítést kér a romboló terminálparancsok futtatása, illetve az olyan érzékeny fájlok elérése előtt, mint a `.env` és a privát kulcsok. |

Az első négy funkció együtt lép életbe a **Módosítások alkalmazása** gombra kattintva. A **Tömörítés utáni memóriasegéd** és a **Biztonsági korlátok** újraindítás nélkül azonnal működnek, és automatikusan elkerülik a dupla futtatást, ha az Antigravity bővítmény is engedélyezve van.

<a href="../images/floating-hud.webp"><img src="../images/floating-hud.webp" width="100%" alt="Lebegő állapotsor világos módban összecsukott mini kapszulával és sötét módban a beépített beállítási fiókkal"></a>

## Fiókok és modellek

> [!IMPORTANT]
> A klienst módosító funkciók (fordítások, csevegési elemek, fiókváltás és külső modellek) egy ellenőrzött Windows-kiadásra épülnek — jelenleg az **Antigravity 2.42.0** verzióra. Ha ezekre támaszkodik, az Antigravity frissítése előtt várja meg a hozzá illő Regravity-kiadást. A csak olvasható nézetek és a bővítmény a kliensfrissítések után is tovább működnek.

- **Google-fiókok**: Jelentkezzen be az Antigravityben, majd a **Google-fiókok** (`Google 账号`) alatt kattintson a **Jelenlegi fiók mentése** gombra. Adjon hozzá további fiókokat a keretek egymás melletti áttekintéséhez, és váltson a **Váltás és újraindítás** gombbal a helyi projektek és előzmények megőrzése mellett.
- **ChatGPT és egyéni szolgáltatások**: A **Szolgáltatók és modellek** (`供应商和模型`) alatt jelentkezzen be a ChatGPT-be, keressen helyi modellátjárókat, vagy adjon hozzá OpenAI- és Anthropic-kompatibilis végpontokat. Válasszon modelleket közvetlenül helyben, tesztelje a kapcsolatokat, kapcsolja be a **Fast mode** opciót a támogatott ChatGPT-modelleken, és igény szerint engedélyezze az Orchestrator végrehajtást.
- **Modell-útválasztás**: A **Modell-útválasztás** (`模型调度`) alatt a **Fő csevegés automatikus tartaléka** korlát vagy hiba esetén automatikusan tartalék modellre vált, míg az **Alfeladatok takarékos irányítása** a csak olvasható kutatást és a háttércímek/-összefoglalók készítését könnyebb modellekre tereli a fő beszélgetés megzavarása nélkül.
- **Kapcsolók és adatvédelem**: Bármely szolgáltató kikapcsolható a kulcsai és modellkijelölései elvesztése nélkül. A **Fiókadatok elrejtése** (`隐私打码`) képernyőkép készítése előtt kitakarja az elérési utakat, fiókokat, címeket és naplókat.

<p align="center">
  <a href="../images/google-accounts.webp"><img src="../images/google-accounts.webp" width="49%" alt="Mentett Google-fiókok ULTRA, PRO és FREE jelvényekkel, valamint modellcsoportonkénti kvótagyűrűkkel"></a>
  <a href="../images/providers.webp"><img src="../images/providers.webp" width="49%" alt="Szolgáltatókapcsolók és beágyazott modellválasztás elrejtett fiókadatokkal"></a>
</p>

<p align="center">
  <a href="../images/model-routing.webp"><img src="../images/model-routing.webp" width="64%" alt="Modell-útválasztás panel automatikus tartaléklánccal, részfeladat-irányítással és élő naplóval"></a>
</p>

<p align="center"><sub>Modell-útválasztás: automatikus tartalék és részfeladat-megtakarítás (újraindítás nélkül)</sub></p>

<table>
  <tr>
    <td width="40%" valign="middle">
      <p align="center">
        <a href="../images/chat-fast-mode.webp"><img src="../images/chat-fast-mode.webp" width="360" alt="A GPT-6.2 Sol gyors módjának buboréksúgója: 2× sebesség és magasabb felhasználás"></a><br>
        <sub>A GPT-6.2 Sol gyors módjának buboréksúgója: 2× sebesség és magasabb felhasználás</sub>
      </p>
    </td>
    <td width="60%" valign="middle">
      <p align="center">
        <a href="../images/orchestrator-models.webp"><img src="../images/orchestrator-models.webp" width="570" alt="Orchestrator-beállítások: a Gemini 4 Neon tervez, a GPT-6.2 Sol végrehajt"></a><br>
        <sub>Orchestrator-beállítások: a Gemini 4 Neon tervez, a GPT-6.2 Sol végrehajt</sub>
      </p>
    </td>
  </tr>
</table>

## Munkamenetek és hálózat

Ezek az eszközök csak olvasási módban, az Antigravity módosítása nélkül működnek a `regravity.exe` ablakában — vagy közvetlenül az Antigravityn belül az alábbi bővítménnyel.

- **Munkamenet-használat**: Áttekintheti az összesített tokeneket, a gyorsítótár-találati arányt, a becsült API-költséget, a napi aktivitást, a modell/munkaterület szerinti bontást és a gyorsítótár állapotára vonatkozó figyelmeztetéseket.
- **Munkamenetek és helyi jegyzetek**: Keress a helyi beszélgetésekben, kapcsold ki/be a gondolkodás és eszköz blokkokat, exportálj Markdown-t vagy küldd a régi munkameneteket a Lomtárba. Az önálló **Jegyzetek** aloldal helyi jegyzeteket tárol (időbélyeggel, munkamenet-azonosítóval/címmel és projekttel), egy kattintással jegyzetté alakítja a kitűzőket, és a Regravity Skill / MCP révén az Antigravity számára is elérhetővé teszi őket.
- **Hálózat teszt**: Ellenőrizheti a proxy/TUN útválasztást és az IPv4/IPv6 kilépési régiókat, az AI-szolgáltatások elérhetőségét, futtathat igény szerinti sebességtesztet, és másolhat anonimizált diagnosztikai jelentést.

<p align="center">
  <a href="../images/sessions-archive.webp"><img src="../images/sessions-archive.webp" width="49%" alt="Helyi munkamenet-archívum sötét módban könyvjelzőkkel, gondolkodási blokkal és eszközhívás-kapcsolóval"></a>
  <a href="../images/sessions-notes.webp"><img src="../images/sessions-notes.webp" width="49%" alt="Helyi Jegyzetek oldal sötét módban kereséssel, projekt/munkamenet címkékkel, Markdown tartalommal és másolással"></a>
</p>

<p align="center">
  <a href="../images/session-usage.webp"><img src="../images/session-usage.webp" width="49%" alt="Munkamenet-használati áttekintés tokenösszesítéssel, aktivitási hőtérképpel és napi trenddel"></a>
  <a href="../images/network-check.webp"><img src="../images/network-check.webp" width="49%" alt="Hálózat-ellenőrzés maszkolt proxyval és IPv4/IPv6 kilépési régiókkal, sebességteszttel és AI-szolgáltatások állapotával"></a>
</p>

## Antigravity bővítmény

**Windows, macOS és Linux** rendszeren (**Antigravity 2.39+** és **Node.js 22.5+**) a [`plugins/regravity`](../../plugins/regravity/README.md) közvetlenül az Antigravity oldalsávjába és mellékpaneljére hozza a **Munkamenetek és jegyzetek**, a **Külső munkamenetek** (Codex, Claude Code, Cursor, OpenCode), a **Használat**, a **Hálózat teszt** és a **Funkciók** felületét, valamint a csevegésből elérhető eszközöket (beleértve a kitűzések és jegyzetek olvasását és mentését) a kliens módosítása nélkül.

- **Windows rendszeren a `regravity.exe` használatával**: A **Kiegészítő bővítmény és Skill** közvetlenül a **Funkciók** alatt is bekapcsolható (önkéntes; a helyi módosítások mindig megmaradnak, a nem módosított fájlok automatikus frissítése pedig opcionális).
- **Önállóan / macOS / Linux**: Töltse le a `regravity-plugin-v<version>.zip` fájlt a [GitHub Releases](https://github.com/wadewu-ml/regravity/releases) oldalról és csomagolja ki az Antigravity bővítménymappájába, vagy illessze be az alábbi utasítást bármelyik Antigravity-csevegésbe az automatikus telepítéshez vagy frissítéshez:

```text
Telepítsd (vagy frissítsd) a Regravity bővítményt: ellenőrizd a Node.js 22.5+ meglétét, töltsd le kizárólag a plugins/regravity mappát a https://github.com/wadewu-ml/regravity tárolóból a globális Antigravity bővítménymappámba (~/.gemini/config/plugins/regravity macOS/Linux alatt, %USERPROFILE%\.gemini\config\plugins\regravity Windows alatt), töröld az ideiglenes fájlokat, és ne szerkeszd kézzel a ~/.gemini/config/config.json fájlt. Erősítsd meg, hogy a bővítmény és a regravity_studio szerver készen áll, majd add meg a [Regravity](customization://regravity) hivatkozást.
```

A kézi telepítéshez és a `regravity.exe` összehasonlításához lásd a **[Regravity bővítmény útmutatóját](../../plugins/regravity/README.md)**.

## Frissítés és visszaállítás

- **Frissítés**: Ellenőrizze a **Beállítások** lapot, amikor megjelenik a kék pötty, vagy cserélje le a `regravity.exe` fájlt. Antigravity-frissítés után nyissa meg újra a Regravityt, és egyetlen kattintással állítsa vissza a korábbi nyelvi és funkcióbeállításait.
- **Visszaállítás**: Mentse a munkáját, lépjen ki az Antigravityből, majd válassza a **Beállítások → Eredeti verzió visszaállítása** menüpontot. Hagyja a helyén a `resources/app.asar.clean-backup` fájlt. Az azonnali hookok és a kiegészítő bővítmény külön-külön is kikapcsolhatók a **Funkciók** alatt.

<details>
<summary>PowerShell parancsok, forrásból fordítás és hibaelhárítás</summary>

Az `en` helyére a `.\regravity.exe locales` parancs által listázott bármely nyelvkód beírható.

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
