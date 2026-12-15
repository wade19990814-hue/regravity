<div align="center">
  <h1><img src="../images/regravity.svg" width="100%" alt="Regravity · Google Antigravity · Windows x64"></h1>
  <p><em>Az Antigravity felszáll; a Regravity visszahozza a saját nyelvedre és az irányításod alá.</em></p>
  <p>Bővítőcsomag a <strong>Google Antigravity</strong>-hez: Windows asztali eszköz 18 felületfordítással, kvótajelzővel, gondolkodási mélység csúszkával, lebegő sávval, fiókváltással és külső modellekkel/irányítással — plusz platformfüggetlen, patchelés nélküli bővítmény munkamenetekhez, használathoz, hálózati teszthez és biztonsági korlátokhoz.</p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Latest_(Windows_x64)-087F68?style=for-the-badge" alt="A legújabb Regravity letöltése Windows x64 rendszerre"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-26344D?style=for-the-badge&logo=github" alt="Kiadások a GitHubon"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.41.1_tested-26344D?style=for-the-badge" alt="Antigravity App 2.41.1 verzióval tesztelve">
    <a href="../../LICENSE"><img src="https://img.shields.io/badge/License-MIT-26344D?style=for-the-badge" alt="MIT-licenc"></a>
  </p>
  <p>
    <sub>
      <a href="./README.zh-CN.md">简体中文</a> · <a href="../../README.md">English</a> · <a href="./README.zh-Hant.md">繁體中文</a> · <a href="./README.ja.md">日本語</a> · <a href="./README.ko.md">한국어</a> · <a href="./README.de.md">Deutsch</a> · <a href="./README.es.md">Español</a> · <a href="./README.fr.md">Français</a> · <a href="./README.pt-BR.md">Português (Brasil)</a> · <a href="./README.ru.md">Русский</a> · <a href="./README.tr.md">Türkçe</a> · <a href="./README.vi.md">Tiếng Việt</a> · <a href="./README.it.md">Italiano</a> · <a href="./README.ar.md">العربية</a> · <a href="./README.id.md">Bahasa Indonesia</a> · <a href="./README.pl.md">Polski</a> · <a href="./README.cs.md">Čeština</a> · <strong>Magyar</strong> · <a href="./README.bg.md">Български</a>
    </sub>
  </p>
</div>

[Gyors kezdés](#gyors-kezdés) · [Csevegésvezérlők](#csevegésvezérlők) · [Fiókok és modellek](#fiókok-és-modellek) · [Munkamenetek és hálózat](#munkamenetek-és-hálózat) · [Bővítmény](#antigravity-bővítmény) · [Frissítés és visszaállítás](#frissítés-és-visszaállítás) · [CLI](#powershell)

<p align="center">
  <a href="../images/chat-model-menu.webp"><img src="../images/chat-model-menu.webp" width="34%" alt="Csevegési modellválasztó és gondolkodási szint csúszkája"></a>
  <a href="../images/session-quota-before-first-call.webp"><img src="../images/session-quota-before-first-call.webp" width="36%" alt="Munkamenet-mutatók és fennmaradó modellkeretek panelje a modellválasztó melletti gyűrű fölött"></a>
</p>

<p align="center"><sub>Csevegési modellválasztó és gondolkodási szint csúszkája · Munkamenet-metrikák és modellkvóták</sub></p>

## Gyors kezdés

> [!TIP]
> **Kétféle használati mód (külön-külön vagy ütközés nélkül együtt is):**
> - **`regravity.exe` asztali beállítóeszköz (Windows x64, alább)** — egyszeri alkalmazással aktiválja a kliensszintű bővítéseket (18 felületfordítás, csevegésbeli kvótagyűrű, gondolkodási csúszka, lebegő állapotsor, Google-fiókváltás, külső modellek és irányítás), valamint önálló munkamenet- és hálózati nézeteket kínál. Alkalmazás után bezárható.
> - **[Regravity bővítmény](#antigravity-bővítmény) (Windows / macOS / Linux, Antigravity 2.39+)** — módosításmentes bővítmény közvetlenül az Antigravity oldalsávjában és mellékpaneljén (Munkamenetek, Használat és gyorsítótár-állapot, Hálózat- és sebességteszt, Ügynökeszközök, tömörítés utáni memóriasegéd és biztonsági korlátok); kliensfrissítések után is megmarad.

[Töltse le a regravity.exe fájlt](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe) **Windows x64** rendszerre, és futtassa közvetlenül. A beállítóablak bal alsó sarkában 19 nyelv közül választhat.

1. **Ellenőrizze a mappát.** Szükség esetén a **Hely módosítása** gombbal válassza ki az `Antigravity.exe` fájlt tartalmazó mappát.
2. **Válassza ki a beállításokat.** A **Nyelv** részben válasszon a 18 fordítás közül (például **Magyar**), vagy tartsa meg az angolt. A fordítás nem módosítja a promptokat és a csevegési előzményeket. A **Funkciók** alatt csak a kívánt vezérlőket kapcsolja be.
3. **Mentse a munkáját**, és lépjen ki az Antigravityből. Kattintson a **Módosítások alkalmazása** gombra. Miután az Antigravity újraindult, bezárhatja a Regravityt.

> [!WARNING]
> Ha az Antigravity a rendszertálcán futva marad, ott is lépjen ki belőle. A **Kényszerített kilépés és újrapróbálás** megszakíthatja a munkameneteket, és nem mentett módosítások elvesztésével járhat.

<p align="center">
  <a href="../images/language-settings.webp"><img src="../images/language-settings.webp" width="63%" alt="A Regravity beállítóablaka az Antigravity v2.40.0 verzióval, az oldalsávval és a kiválasztott egyszerűsített kínai nyelvvel"></a>
</p>

<p align="center"><sub>Beállítás Antigravity 2.40.0 verzión</sub></p>

## Csevegésvezérlők

| Kapcsolja be a Funkciók alatt | Hol használható |
| --- | --- |
| **Munkamenet-mutatók** | Vigye az egeret a modellválasztó melletti gyűrű fölé az 5 órás és heti keretek, valamint a megújulási idők megtekintéséhez. Hívás után látható a kontextushasználat, a sebesség, a gyorsítótár-találatok és az első tokenig eltelt idő. |
| **Gondolkodási szint csúszkája** | Nyissa meg a modellválasztót, húzza a csúszkát egy támogatott szintre, majd engedje el az alkalmazáshoz. |
| **Lebegő állapotsor** | Kövesse a háttérben futó csevegéseket és a jóváhagyási kéréseket, majd kattintson egy sorra a visszatéréshez. A lenyíló fiókban összecsukhatja a sávot, illetve állíthatja az átlátszóságot és a hangjelzést. |
| **Tömörítés utáni memóriasegéd** | Egy hosszú csevegés tömörítése után a következő hívás egyszeri összefoglalót kap a kérésekről, az aktív lépésekről, a legutóbbi hibákról, a fájlokról és az elérhető Git-állapotról. |

Az első három vezérlő a **Módosítások alkalmazása** gombra kattintva módosítja az `app.asar` csomagot. A **Tömörítés utáni memóriasegéd** újraindítás nélkül azonnal életbe lép: egy `PreInvocation` hookot regisztrál a `~/.gemini/config/hooks.json` fájlba (Node.js, Python 3 vagy PowerShell segítségével), kiszűri a titkos kulcsokat, és 16 KiB-ra korlátozza az összefoglalót (hagyja kikapcsolva, ha nem szeretne munkaterület-adatokat a kontextusba). A [Regravity bővítménnyel](#antigravity-bővítmény) együtt telepítve a két hook megosztja az állapotot, így nem dupláz.

<a href="../images/floating-hud.webp"><img src="../images/floating-hud.webp" width="100%" alt="Lebegő állapotsor világos módban összecsukott mini kapszulával és sötét módban a beépített beállítási fiókkal"></a>

<p align="center">
  <a href="../images/thinking-effort-high.webp"><img src="../images/thinking-effort-high.webp" width="45%" alt="Modellválasztó magasra állított gondolkodási szinttel"></a>
  <a href="../images/thinking-effort-max.webp"><img src="../images/thinking-effort-max.webp" width="45%" alt="Modellválasztó maximálisra állított gondolkodási szinttel"></a>
</p>

<p align="center"><sub>A magas és a maximális gondolkodási szint összehasonlítása</sub></p>

## Fiókok és modellek

> [!IMPORTANT]
> A klienst módosító funkciók (felületfordítás, csevegésvezérlők, Google-fiókváltás és külső modellek) ellenőrzött Antigravity-kiadást igényelnek (jelenleg **2.41.1** Windows x64 rendszeren). Ha külső modellekre vagy fiókváltásra támaszkodik, várja meg az illeszkedő Regravity-kiadást a frissítéssel; a módosításmentes eszközök (Munkamenetek, Használat, Hálózat, Memóriasegéd és a [Regravity bővítmény](#antigravity-bővítmény)) frissítés után is működnek.

- **Google-fiókok**: Jelentkezzen be az Antigravityben, majd a **Google-fiókok** (`Google 账号`) részben kattintson a **Jelenlegi fiók mentése** gombra. A **Google-fiók hozzáadása** gombbal további fiókokat vehet fel közös helyi projektekkel és előzményekkel, áttekintheti a `FREE`/`PRO`/`ULTRA` szinteket és kereteket, a **Váltás és újraindítás** gombbal pedig válthat közöttük.
- **ChatGPT és egyéni szolgáltatások**: A **Szolgáltatók és modellek** (`供应商和模型`) részben jelentkezzen be a ChatGPT-be, keressen helyi szervereket a **Helyi keresés** (`扫描本机`) gombbal, vagy adjon hozzá szolgáltatásokat (**Chat Completions**, **Responses** vagy **Anthropic Messages**). Válasszon modelleket, tesztelje őket a **Kijelöltek tesztelése** gombbal, kapcsolja be a **Fast mode**-ot és igény szerint az Orchestratort.
- **Modellirányítás**: A **Modellirányítás** (`模型调度`) alatt egymástól függetlenül működik a **fő csevegés automatikus tartaléka** (429/kvótakimerülés/5xx esetén, opcionális ChatGPT-fiókrotációval, modellspecifikus láncokkal és pihenőidővel) és az **alfeladatok takarékos irányítása** (csak olvasási jogú kutató alügynökök és háttércímek/-összefoglalók, külön gondolkodási szinttel és automatikus visszatéréssel az eredeti modellhez).
- **Adatvédelem és karbantartás**: Minden szolgáltató külön kapcsolóval rendelkezik; kikapcsoláskor a mentett kulcsok és modellkijelölések megmaradnak. A **Fiókadatok elrejtése** (`隐私打码`) az egész alkalmazásban kitakarja az elérési utakat, a fiókokat, az URL-címeket, az IP-címeket és a naplókat.

<p align="center">
  <a href="../images/google-accounts.webp"><img src="../images/google-accounts.webp" width="49%" alt="Mentett Google-fiókok ULTRA, PRO és FREE jelvényekkel, valamint modellcsoportonkénti kvótagyűrűkkel"></a>
  <a href="../images/providers.webp"><img src="../images/providers.webp" width="49%" alt="Szolgáltatókapcsolók és beágyazott modellválasztás elrejtett fiókadatokkal"></a>
</p>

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

Ezek a csak olvasható eszközök az Antigravity módosítása nélkül működnek a `regravity.exe` ablakában — vagy közvetlenül az Antigravityn belül a [Regravity bővítmény](#antigravity-bővítmény) segítségével.

- **Munkamenet-használat**: összesíti a tokeneket, a gyorsítótár-találatokat, a napi aktivitást és a modellek szerinti megoszlást. A legutóbbi csevegések munkaterület vagy kulcsszó alapján szűrhetők.
- **Munkamenetek**: keresés a helyi előzményekben. Olvasson Markdownt, csukja össze a gondolatmeneteket és az eszközhívásokat, könyvjelzőzzön jegyzetekkel, exportáljon Markdownba, vagy helyezze a régi munkameneteket a Lomtárba.
- **Hálózat teszt**: összeveti a proxybeállításokat és az IPv4/IPv6-régiókat. Futtasson AI-szolgáltatásellenőrzést vagy vegye bele a streamingszolgáltatásokat is, mérjen sebességet és jittert, majd másoljon anonimizált jelentést.

<p align="center">
  <a href="../images/session-usage.webp"><img src="../images/session-usage.webp" width="49%" alt="Munkamenet-használati áttekintés tokenösszesítéssel, aktivitási hőtérképpel és napi trenddel"></a>
  <a href="../images/sessions-archive.webp"><img src="../images/sessions-archive.webp" width="49%" alt="Helyi munkamenet-archívum sötét módban könyvjelzőkkel, gondolkodási blokkal és eszközhívás-kapcsolóval"></a>
</p>

<p align="center">
  <a href="../images/network-check.webp"><img src="../images/network-check.webp" width="58%" alt="Hálózat-ellenőrzés maszkolt proxyval és IPv4/IPv6 kilépési régiókkal, sebességteszttel és AI-szolgáltatások állapotával"></a>
</p>

## Antigravity bővítmény

**Windows, macOS és Linux** rendszeren (**Antigravity 2.39+** és **Node.js 22.5+**) a [`plugins/regravity`](../../plugins/regravity/README.md) önálló bővítmény az `app.asar` érintése nélkül közvetlenül a bal oldalsávból vagy az oldalsó mellékpanelről (`+`) nyílik meg:

- **4 lapos munkaterület és Ügynökeszközök**: Helyi **Munkamenetek** böngészése (könyvjelző-jegyzetek, átadási kapszula csatolása a csevegéshez, `.md`-export a `~/Downloads` mappába), **Használat és gyorsítótár-állapot**, **Hálózat- és Cloudflare-sebességteszt**, vagy közvetlen kérés a csevegésben (`~115 token` tétlen kontextus).
- **Azonnali hookok**: A **Tömörítés utáni memóriasegéd** (alapértelmezetten BE), a **Hosszú feladat vége értesítés** és a **Veszélyes parancsok / érzékeny fájlok megerősítése** újraindítás nélkül kapcsolható (`0 ms` terhelés kikapcsolva).

**Egykattintásos telepítés vagy frissítés az Ügynökkel (illessze be az Antigravity csevegésbe):**

```text
Telepítsd (vagy frissítsd) a Regravity bővítményt: ellenőrizd a Node.js 22.5+ meglétét, töltsd le kizárólag a plugins/regravity mappát a https://github.com/wadewu-ml/regravity tárolóból a globális Antigravity bővítménymappámba (~/.gemini/config/plugins/regravity macOS/Linux alatt, %USERPROFILE%\.gemini\config\plugins\regravity Windows alatt), töröld az ideiglenes fájlokat, és ne szerkeszd kézzel a ~/.gemini/config/config.json fájlt. Erősítsd meg, hogy a bővítmény és a regravity_studio szerver készen áll, majd add meg a [Regravity](customization://regravity) hivatkozást.
```

A kézi telepítéshez és a `regravity.exe` összehasonlításához lásd a **[Regravity bővítmény útmutatóját](../../plugins/regravity/README.md)**.

## Frissítés és visszaállítás

- **Frissítés**: nyissa meg a **Beállítások** lapot a kék pötty megjelenésekor, vagy cserélje le a futtatható fájlt. A kliens vagy az eszköz frissítése után nyissa meg újra a Regravityt, és kattintson az **Ismételt alkalmazás** gombra. A beállítóablak megnyitása a bekapcsolt memóriasegédet is frissíti.
- **Visszaállítás**: mentse a munkáját, lépjen ki az Antigravityből, majd válassza a **Beállítások → Eredeti verzió visszaállítása** lehetőséget. Őrizze meg a `resources/app.asar.clean-backup` fájlt. A memóriasegéd eltávolításához kapcsolja ki azt külön a **Funkciók** alatt.

## PowerShell

Az `en` helyére a `.\regravity.exe locales` parancs bármely nyelvkódját beírhatja.

| Feladat | Parancs |
| --- | --- |
| Nyelvkódok listázása | `.\regravity.exe locales` |
| Magyar nyelv alkalmazása | `.\regravity.exe apply --locale hu` |
| Mutatók / csúszka / állapotsor | `.\regravity.exe apply --locale en --session-metrics --effort-slider --floating-hud` |
| Szolgáltatók be- és kikapcsolása | `.\regravity.exe apply --locale en --account-models` / `.\regravity.exe apply --locale en --account-models=false` |
| Tömörítés utáni memóriasegéd | `.\regravity.exe rehydrate --enable` / `.\regravity.exe rehydrate --disable` |
| Állapot / diagnosztika / visszaállítás | `.\regravity.exe status` / `doctor` / `restore` |

- **Fordítás forrásból** (Windows, PowerShell 7, Go 1.26.3+, Wails v2 CLI): `.\build.ps1 -Target gui` → `build/bin/regravity.exe`.

## Hibaelhárítás

- **Hiányzó WebView2 indításkor** — Telepítse a [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/en-us/microsoft-edge/webview2/#download) összetevőt, majd indítsa újra a `regravity.exe` fájlt.

---

## Felelősségkizárás

1. Ez egy nem hivatalos, közösség által karbantartott projekt, amely nem áll kapcsolatban a Google-lel vagy az Antigravityvel, és nem rendelkezik azok jóváhagyásával vagy felhatalmazásával.
2. A Google Antigravity és a kapcsolódó védjegyek a megfelelő tulajdonosaikhoz tartoznak.
3. Ez az eszköz személyes és oktatási használatra készült. Kérjük, tartsa be az érintett szoftverek használati feltételeit.

[MIT-licenc](../../LICENSE) · [Fordítási források és licencek](../../assets/patches/TRANSLATION-NOTICES.txt)
