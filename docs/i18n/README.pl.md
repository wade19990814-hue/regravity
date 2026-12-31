<div align="center">
  <h1><img src="../images/regravity.svg" width="100%" alt="Regravity · Google Antigravity"></h1>
  <p><em>Antigravity wzbija się w górę; Regravity sprowadza je z powrotem do Twojego języka i pod Twoją kontrolę.</em></p>
  <p><strong>Przełączaj modele w Google Antigravity, kontynuuj pracę z Codex / Claude Code / Cursor / OpenCode i zachowuj kluczowe decyzje między czatami.</strong></p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Windows_x64-087F68?style=for-the-badge" alt="Pobierz najnowszą wersję Regravity dla Windows x64"></a>
    <a href="#wtyczka-antigravity"><img src="https://img.shields.io/badge/Plugin-Zero--Patch_(Win%2FmacOS%2FLinux)-1E66F5?style=for-the-badge" alt="Wieloplatformowa wtyczka Antigravity bez modyfikacji klienta"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-26344D?style=for-the-badge&logo=github" alt="Wydania na GitHubie"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.43.0_tested-26344D?style=for-the-badge" alt="Przetestowano z Antigravity App 2.43.0">
    <a href="../../LICENSE"><img src="https://img.shields.io/badge/License-MIT-26344D?style=for-the-badge" alt="Licencja MIT"></a>
  </p>
  <p>
    <sub>
      <a href="./README.zh-CN.md">简体中文</a> · <a href="../../README.md">English</a> · <a href="./README.zh-Hant.md">繁體中文</a> · <a href="./README.ja.md">日本語</a> · <a href="./README.ko.md">한국어</a> · <a href="./README.de.md">Deutsch</a> · <a href="./README.es.md">Español</a> · <a href="./README.fr.md">Français</a> · <a href="./README.pt-BR.md">Português (Brasil)</a> · <a href="./README.ru.md">Русский</a> · <a href="./README.tr.md">Türkçe</a> · <a href="./README.vi.md">Tiếng Việt</a> · <a href="./README.it.md">Italiano</a> · <a href="./README.ar.md">العربية</a> · <a href="./README.id.md">Bahasa Indonesia</a> · <strong>Polski</strong> · <a href="./README.cs.md">Čeština</a> · <a href="./README.hu.md">Magyar</a> · <a href="./README.bg.md">Български</a>
    </sub>
  </p>
</div>

[Szybki start](#szybki-start) · [Sterowanie czatem](#sterowanie-czatem) · [Konta i modele](#konta-i-modele) · [Sesje i sieć](#sesje-i-sieć) · [Wtyczka](#wtyczka-antigravity) · [Aktualizacje i przywracanie](#aktualizacje-i-przywracanie)

<table>
  <tr>
    <td width="45%" align="center" valign="top">
      <strong><a href="#konta-i-modele">Wybierz Gemini, ChatGPT lub Claude</a></strong><br>
      <sub>Windows · regravity.exe</sub><br>
      <a href="../images/chat-model-menu.webp"><img src="../images/chat-model-menu.webp" width="100%" alt="Menu wyboru modelu czatu i suwak poziomu rozumowania"></a>
    </td>
    <td width="55%" align="center" valign="top">
      <strong><a href="#wtyczka-antigravity">Kontynuuj sesję z Codex w Antigravity</a></strong><br>
      <sub>Wtyczka · Windows / macOS / Linux</sub><br>
      <a href="../images/handoff-en.webp"><img src="../images/handoff-en.webp" width="100%" alt="Kontynuuj sesję z Codex w Antigravity z podsumowaniem przekazania"></a><br>
      <strong><a href="#sterowanie-czatem">Przenieś do nowego czatu tylko swoje przypięcia</a></strong><br>
      <sub>Windows · regravity.exe</sub><br>
      <a href="../images/message-pins.webp"><img src="../images/message-pins.webp" width="100%" alt="Panel przypięć wiadomości na pasku skoków z trybami Zawsze, Następna 1x, własnym przypięciem i Nowym czatem z przypięciami"></a>
    </td>
  </tr>
</table>

## Szybki start

Wybierz wariant dopasowany do swojej platformy — oba współdzielą te same lokalne przypięcia i notatki, a w systemie Windows bez problemu współpracują ze sobą:

| Wariant | Platforma | Najlepszy do |
| --- | --- | --- |
| **[Wtyczka bez modyfikacji klienta](#wtyczka-antigravity)** | Windows / macOS / Linux (`Antigravity 2.39+`) | Kontynuowania sesji z Codex / Claude Code / Cursor / OpenCode, przeglądania lokalnych sesji i notatek, analityki zużycia, testów sieci, wsparcia pamięci i barier bezpieczeństwa oraz narzędzi w czacie — działa po aktualizacjach bez modyfikowania klienta. |
| **[Aplikacja Windows (`regravity.exe`)](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe)** | Windows x64 (`Antigravity 2.43.0`) | 18 tłumaczeń interfejsu, pierścienia limitów, suwaka poziomu rozumowania, przypinania wiadomości w czacie, pływającego paska stanu, przełączania wielu kont Google, dostawców ChatGPT/własnych i routingu modeli na żywo. |
| **Aplikacja + Wtyczka towarzysząca** *(Zalecane w Windows)* | Windows x64 | Pełna kontrola aplikacji desktopowej Windows plus bezpośredni dostęp Skill + MCP do przypięć i notatek wewnątrz czatu z automatyczną deduplikacją hooków. |

**W systemie Windows (`regravity.exe`)**: [Pobierz regravity.exe](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe) i uruchom bezpośrednio:

1. **Sprawdź folder instalacji.** Jeśli Antigravity znajduje się w niestandardowej ścieżce, kliknij **Zmień lokalizację**.
2. Otwórz **Funkcje**. Przycisk **Włącz wszystko** działa tylko w sekcji **Modele i sesje**. W sekcji **Preferencje interfejsu** wybierz wskaźnik myszy lub pozostaw domyślny. Wybierz język w sekcji **Rozszerzone tłumaczenie**. W przypadku 15 wbudowanych języków Regravity uzupełnia tłumaczenie menu, zasobnika systemowego, okien dialogowych i pominiętych tekstów oraz poprawia brzmienie zdań, dopóki język jest zgodny z językiem Antigravity. Dla `ar`, `bg`, `hu` pozostaw w Antigravity język **English**. Nakładki śledzą język interfejsu nawet po wyłączeniu tłumaczenia. Treść wiadomości i historia rozmów pozostają bez zmian.
3. Całkowicie zamknij Antigravity, również w zasobniku systemowym, i kliknij **Zastosuj i uruchom ponownie**. Po ponownym uruchomieniu aplikacji możesz zamknąć Regravity. Ustawienia w sekcji **Działa natychmiast** nie wymagają restartu.

**Kontynuuj pracę z innego narzędzia programistycznego (wszystkie platformy)**: Zainstaluj [wtyczkę bez modyfikacji klienta](#wtyczka-antigravity), włącz **Sesje zewnętrzne** w sekcji **Funkcje** i otwórz **Zewnętrzne**, aby przeglądać w trybie tylko do odczytu lokalne sesje Codex, Claude Code, Cursor lub OpenCode. Kliknij **Dołącz do czatu** (albo otwórz menu **`•••`** z opcjami **Kopiuj, aby kontynuować** / **Nowy czat** / **Eksportuj**; w hostach bez funkcji dołączania przycisk **Kopiuj, aby kontynuować** jest wyświetlany bezpośrednio), aby przenieść zwięzłe podsumowanie przekazania do Antigravity.

<p align="center">
  <a href="../images/language-settings.webp"><img src="../images/language-settings.webp" width="63%" alt="Regravity · Antigravity 2.43.0 · Funkcje pogrupowane według potrzeby ponownego uruchomienia, tłumaczenie i wskaźnik myszy"></a>
  <a href="../images/session-quota-before-first-call.webp"><img src="../images/session-quota-before-first-call.webp" width="35%" alt="Panel statystyk sesji i pozostałych limitów modeli nad pierścieniem obok wyboru modelu"></a>
</p>

<p align="center"><sub>Okno konfiguracji na Antigravity 2.43.0 · Metryki sesji i pierścień limitów modeli</sub></p>

## Sterowanie czatem

Miej limity, poziom rozumowania, kluczowe decyzje i zadania w tle pod ręką podczas rozmowy. Włącz te funkcje w sekcji **Funkcje** w `regravity.exe`:

| Funkcja | Jak używać |
| --- | --- |
| **Statystyki sesji** | Najedź na pierścień obok wyboru modelu, aby sprawdzić limity 5-godzinne i tygodniowe, czasy odnowienia, użycie kontekstu, szybkość i trafienia w pamięć podręczną. |
| **Suwak poziomu rozumowania** | Otwórz menu wyboru modelu i przeciągnij suwak, aby bezpośrednio zmienić obsługiwany poziom rozumowania. |
| **Przypinanie wiadomości w czacie** | Kliknij ikonę pinezki przy dowolnej wiadomości (lub zaznacz fragment), aby przypiąć ją na lewym pasku skoków; otwórz panel przypięć, aby przejść dokładnie do akapitu, kliknij `+`, aby dodać własne przypięcie, kliknij **Wstrzyknij** raz dla **Następna 1×** lub ponownie dla **Zawsze**, albo kliknij **Nowy czat z przypięciami**, aby przenieść wyłącznie przypięcia. |
| **Pływający pasek stanu** | Pozostaw kompaktowy pasek zawsze na wierzchu podczas pracy w innych oknach; kliknij dowolne zadanie lub oczekujące zatwierdzenie, aby natychmiast wrócić do tego czatu. |
| **Wsparcie pamięci po kompresji** | Działa od razu bez ponownego uruchamiania: po skompresowaniu długiego czatu automatycznie przywraca w kolejnej turze ostatnie cele, aktywne kroki i przypięte reguły. |
| **Bariery bezpieczeństwa** | Działa od razu bez ponownego uruchamiania: prosi o potwierdzenie przed destrukcyjnymi poleceniami terminala lub dostępem do `.env` i kluczy prywatnych. |

<a href="../images/floating-hud.webp"><img src="../images/floating-hud.webp" width="100%" alt="Pływający pasek stanu w trybie jasnym ze zwiniętą mini-kapsułą oraz w trybie ciemnym z wbudowanym panelem ustawień"></a>

## Konta i modele

Zarządzaj wieloma kontami Google, podłączaj subskrypcje ChatGPT lub interfejsy API zgodne z OpenAI/Anthropic oraz konfiguruj automatyczne przełączanie awaryjne i oszczędny routing w jednym miejscu.

> [!IMPORTANT]
> Funkcje modyfikujące klienta (tłumaczenia, nakładki czatu, przełączanie kont i modele zewnętrzne) są przeznaczone dla zweryfikowanej kompilacji Windows — obecnie **Antigravity 2.43.0**. Widoki tylko do odczytu i wtyczka działają nadal po aktualizacjach klienta.

- **Konta Google**: Zaloguj się w Antigravity, a następnie w sekcji **Konta Google** kliknij **Zapisz bieżące konto**. Zapisz kilka kont, aby porównywać limity na żywo obok siebie i przełączać je przyciskiem **Przełącz i uruchom ponownie** bez utraty lokalnych projektów i historii.
- **ChatGPT i własne usługi**: W sekcji **Dostawcy i modele** zaloguj się do ChatGPT, przeskanuj lokalne bramki modeli lub dodaj punkty końcowe zgodne z OpenAI / Anthropic. Wybieraj modele bezpośrednio w wierszu, testuj połączenia, przełączaj **Fast mode** i opcjonalnie włącz wykonanie przez Orchestratora.
- **Routing modeli**: W sekcji **Routing modeli** włącz **Automatyczne przełączanie czatu głównego**, aby automatycznie przechodzić na zapasowe modele przy limitach lub błędach, oraz **Oszczędne trasowanie podzadań**, aby kierować badanie tylko do odczytu lub wywołania tytułów/streszczeń do lżejszych modeli. Zmiany zapisują się na żywo bez ponownego uruchamiania Antigravity.
- **Maskowanie prywatności**: Włącz **Ukryj dane kont** w lewym dolnym rogu przed wykonaniem zrzutu ekranu, aby zamaskować ścieżki, konta, adresy usług i dzienniki.

<p align="center">
  <a href="../images/google-accounts.webp"><img src="../images/google-accounts.webp" width="49%" alt="Zapisane konta Google z odznakami ULTRA, PRO i FREE oraz pierścieniami limitów według grup modeli"></a>
  <a href="../images/providers.webp"><img src="../images/providers.webp" width="49%" alt="Dostawcy i wybór modeli bezpośrednio w wierszu z ukrytymi danymi kont"></a>
</p>

<p align="center">
  <a href="../images/model-routing.webp"><img src="../images/model-routing.webp" width="64%" alt="Panel routingu modeli z łańcuchem automatycznego przełączania czatu głównego, oszczędnym trasowaniem podzadań i aktywnością na żywo"></a>
</p>

<p align="center"><sub>Routing modeli: automatyczne przełączanie czatu głównego i oszczędne trasowanie podzadań (na żywo bez restartu)</sub></p>

<details>
<summary>Zrzuty ekranu Fast mode i wyboru modeli Orchestratora</summary>

<table>
  <tr>
    <td width="40%" valign="middle">
      <p align="center">
        <a href="../images/chat-fast-mode.webp"><img src="../images/chat-fast-mode.webp" width="360" alt="Podpowiedź Fast mode dla GPT-6.2 Sol: 2× większa szybkość i wyższe zużycie"></a><br>
        <sub>Podpowiedź Fast mode dla GPT-6.2 Sol</sub>
      </p>
    </td>
    <td width="60%" valign="middle">
      <p align="center">
        <a href="../images/orchestrator-models.webp"><img src="../images/orchestrator-models.webp" width="570" alt="Ustawienia Orchestratora: Gemini 4 Neon planuje, a GPT-6.2 Sol wykonuje"></a><br>
        <sub>Orchestrator: Gemini 4 Neon planuje, GPT-6.2 Sol wykonuje</sub>
      </p>
    </td>
  </tr>
</table>

</details>

## Sesje i sieć

Te narzędzia działają bez modyfikowania Antigravity — w `regravity.exe` lub bezpośrednio w Antigravity poprzez poniższą wtyczkę.

- **Sesje**: Przeszukuj pełnotekstowo lokalne rozmowy, przełączaj bloki rozumowania i narzędzi, kopiuj podsumowania przekazania, eksportuj Markdown lub bezpiecznie przenoś stare sesje do systemowego Kosza.
- **Lokalne notatki**: Przejdź na podstronę **Notatki**, aby tworzyć, wyszukiwać, edytować i kopiować wielokrotnego użytku notatki Markdown (ze znacznikiem czasu, źródłową sesją i projektem), jednym kliknięciem zamieniać dowolne przypięcie w notatkę (**Zapisz jako notatkę**) oraz pozwolić Antigravity czytać i zapisywać notatki w czacie przez Regravity Skill.
- **Zużycie sesji**: Sprawdzaj sumy tokenów, trafienia w pamięć podręczną, szacowany koszt API, mapę cieplną dziennej aktywności, podział na modele/przestrzenie robocze oraz alerty kondycji pamięci podręcznej.
- **Test sieci**: Sprawdź trasy proxy/TUN, dane wyjściowe **IPv4 / IPv6** (region, dostawca, ASN) oraz dostępność Antigravity i usług AI. Porównaj adresy wyjściowe dla ChatGPT, Claude i Cloudflare, sprawdź na żądanie wycieki przez **UDP/STUN i nadrzędny DNS/ECS**, zmierz prędkość i skopiuj raport z ukrytymi danymi wrażliwymi. Po jawnym wskazaniu proxy testy systemowego DNS i UDP są pomijane. Opcjonalny test STUN przez IPv4 może ujawnić publiczny adres IP i nie sprawdza WebRTC w przeglądarce. Brak odpowiedzi nie pozwala rozstrzygnąć wyniku.

<p align="center">
  <a href="../images/sessions-archive.webp"><img src="../images/sessions-archive.webp" width="49%" alt="Lokalne archiwum sesji w trybie ciemnym z zakładkami, kartą Notatki, blokiem rozumowania i przełącznikiem wywołań narzędzi"></a>
  <a href="../images/sessions-notes.webp"><img src="../images/sessions-notes.webp" width="49%" alt="Samodzielna strona lokalnych Notatek w trybie ciemnym z wyszukiwaniem, tagami projektu/sesji, treścią Markdown oraz akcjami kopiuj/przejdź"></a>
</p>

<p align="center"><sub>Archiwum sesji i samodzielne Lokalne notatki (zamiana przypięcia w notatkę jednym kliknięciem oraz dostęp przez Skill)</sub></p>

<p align="center">
  <a href="../images/session-usage.webp"><img src="../images/session-usage.webp" width="49%" alt="Podsumowanie tokenów, trend dzienny i zużycie według modelu"></a>
  <a href="../images/network-check.webp"><img src="../images/network-check.webp" width="49%" alt="Test sieci z zamaskowanym proxy i regionami wyjścia IPv4/IPv6, testem prędkości oraz dostępnością usług AI"></a>
</p>

<p align="center"><sub>Analityka zużycia sesji · Test sieci i pomiar prędkości</sub></p>

## Wtyczka Antigravity

- **W systemie Windows z `regravity.exe`**: To **mostek Skill + MCP**, dzięki któremu Antigravity może wyszukiwać, odczytywać i aktualizować Twoje **przypięcia rozmów** (również niewstrzykiwane) oraz **lokalne notatki** bezpośrednio w czacie. Włącz **Wtyczkę towarzyszącą Regravity (Skill + MCP)** w sekcji **Funkcje** (lub kliknij **Zainstaluj Skill i MCP** w **Sesje → Notatki**). Niezmodyfikowane pliki wtyczki automatycznie synchronizują się podczas aktualizacji Regravity, natomiast wszelkie lokalne zmiany są zachowywane, dopóki nie zdecydujesz się ich nadpisać (z kopią zapasową w Koszu).
- **W macOS / Linux / konfiguracjach bez modyfikacji klienta** (**Antigravity 2.39+** i **Node.js 22.5+**): [`plugins/regravity`](../../plugins/regravity/README.md) działa samodzielnie jako pełna edycja bez modyfikacji klienta (pasek boczny z 5 kartami + hooki w tle + Skill/MCP). Pobierz `regravity-plugin-v<version>.zip` z [GitHub Releases](https://github.com/wadewu-ml/regravity/releases) i rozpakuj do folderu wtyczek Antigravity albo wklej poniższe polecenie do dowolnego czatu Antigravity, aby zainstalować lub zaktualizować wtyczkę automatycznie:

```text
Zainstaluj (lub zaktualizuj) wtyczkę Regravity: sprawdź, czy zainstalowany jest Node.js 22.5+, pobierz wyłącznie katalog plugins/regravity z https://github.com/wadewu-ml/regravity do mojego globalnego folderu wtyczek Antigravity (~/.gemini/config/plugins/regravity w macOS/Linux, %USERPROFILE%\.gemini\config\plugins\regravity w Windows), usuń pliki tymczasowe i nie edytuj ręcznie ~/.gemini/config/config.json. Potwierdź gotowość wtyczki oraz serwera regravity_studio i podaj link [Regravity](customization://regravity).
```

Po włączeniu możesz prosić Antigravity bezpośrednio w czacie: *„Wyszukaj w moich lokalnych notatkach projekt uwierzytelniania”*, *„Zapisz tę decyzję jako lokalną notatkę”*, *„Przypnij tę regułę do bieżącej sesji”* lub *„Sprawdź łączność z usługami AI”*. Zobacz **[Przewodnik po wtyczce](../../plugins/regravity/README.md)**, aby poznać instalację ręczną i porównanie funkcji.

## Aktualizacje i przywracanie

- **Aktualizacja**: Otwórz **Ustawienia**, gdy pojawi się niebieska kropka, albo podmień `regravity.exe`. Po aktualizacji Antigravity otwórz ponownie Regravity, aby jednym kliknięciem przywrócić język i funkcje.
- **Przywracanie**: Zamknij Antigravity i wybierz **Ustawienia → Przywróć oryginał** (nie usuwaj pliku `resources/app.asar.clean-backup`). Natychmiastowe hooki oraz wtyczkę towarzyszącą można wyłączać niezależnie w sekcji **Funkcje**.

<details>
<summary>Polecenia CLI, kompilacja ze źródeł i rozwiązywanie problemów</summary>

Pomiń `--locale`, aby zachować ustawienia tłumaczenia. Użyj `--locale en`, aby korzystać z języka Antigravity, lub wybierz pakiet z listy wyświetlanej przez `.\regravity.exe locales`.

| Zadanie | Polecenie |
| --- | --- |
| Lista języków | `.\regravity.exe locales` |
| Zastosuj język polski | `.\regravity.exe apply --locale pl` |
| Zastosuj nakładki czatu | `.\regravity.exe apply --locale en --session-metrics --effort-slider --floating-hud --message-pins` |
| Włącz / wyłącz modele | `.\regravity.exe apply --locale en --account-models` / `--account-models=false` |
| Hook wsparcia pamięci | `.\regravity.exe rehydrate --enable` / `--disable` |
| Wtyczka towarzysząca | `.\regravity.exe plugin --install` / `--update` / `--remove` |
| Stan / diagnostyka / przywracanie | `.\regravity.exe status` / `doctor` / `restore` |

- **Kompilacja ze źródeł** (Windows, PowerShell 7, Go 1.26.3+, Wails v2 CLI): `.\build.ps1 -Target gui` → `build/bin/regravity.exe`.
- **Brak WebView2 przy uruchomieniu**: Zainstaluj [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/en-us/microsoft-edge/webview2/#download) i ponownie uruchom `regravity.exe`.

</details>

---

## Wyłączenie odpowiedzialności

1. To nieoficjalny projekt rozwijany przez społeczność; nie jest powiązany z Google ani Antigravity, ani przez nie wspierany lub autoryzowany.
2. Google Antigravity oraz powiązane znaki towarowe należą do ich odpowiednich właścicieli.
3. Narzędzie jest udostępniane do użytku osobistego i edukacyjnego. Korzystając z niego, należy przestrzegać warunków korzystania z odpowiedniego oprogramowania.

[Licencja MIT](../../LICENSE) · [Autorzy tłumaczeń i licencje](../../assets/patches/TRANSLATION-NOTICES.txt)
