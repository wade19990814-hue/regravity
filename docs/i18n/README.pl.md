<div align="center">
  <h1><img src="../images/regravity.svg" width="100%" alt="Regravity · Google Antigravity"></h1>
  <p><strong>Zmieniaj modele w Google Antigravity, wznawiaj pracę z innych narzędzi i przenoś ważne decyzje do nowego czatu.</strong></p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Windows_x64-087F68?style=for-the-badge" alt="Pobierz najnowszą wersję Regravity dla Windows x64"></a>
    <a href="#wtyczka-antigravity"><img src="https://img.shields.io/badge/Plugin-Zero--Patch_(Win%2FmacOS%2FLinux)-1E66F5?style=for-the-badge" alt="Cross-platform zero-patch Antigravity plugin"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-26344D?style=for-the-badge&logo=github" alt="Wydania na GitHubie"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.42.0_tested-26344D?style=for-the-badge" alt="Przetestowano z Antigravity App 2.42.0">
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
      <strong><a href="#wtyczka-antigravity">Skopiuj podsumowanie z Codex do nowego czatu</a></strong><br>
      <sub>Wtyczka · Windows / macOS / Linux</sub><br>
      <a href="../images/handoff-en.webp"><img src="../images/handoff-en.webp" width="100%" alt="Skopiuj podsumowanie z Codex do nowego czatu"></a><br>
      <strong><a href="#sterowanie-czatem">Rozpocznij czat tylko z przypiętą treścią</a></strong><br>
      <sub>Windows · regravity.exe</sub><br>
      <a href="../images/message-pins.webp"><img src="../images/message-pins.webp" width="100%" alt="Panel przypięć wiadomości z trybami Zawsze/Następna 1x, własnym pinem i Nowym czatem z pinami"></a>
    </td>
  </tr>
</table>

## Szybki start

Regravity działa w dwóch formach — niezależnie lub równolegle:
- **[Wtyczka Antigravity](#wtyczka-antigravity) (Windows / macOS / Linux, Antigravity 2.39+)** — działa natywnie wewnątrz Antigravity bez modyfikowania klienta, więc pozostaje aktywna po aktualizacjach.
- **`regravity.exe` (Windows x64)** — przenośne okno ustawień do tłumaczeń interfejsu, nakładek w czacie, przełączania kont Google, modeli zewnętrznych oraz wbudowanych narzędzi sesji i sieci. Po zastosowaniu ustawień można je zamknąć.

[Pobierz regravity.exe](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe) i uruchom bezpośrednio (w lewym dolnym rogu dostępnych jest 19 języków okna ustawień):

1. **Potwierdź folder instalacji.** Użyj **Zmień lokalizację**, jeśli Antigravity jest zainstalowane w niestandardowym katalogu.
2. **Wybierz język i funkcje.** Wybierz język w sekcji **Język** (lub pozostaw angielski) i włącz wybrane opcje w sekcji **Funkcje**. Tłumaczenie obejmuje wyłącznie tekst interfejsu i nigdy nie zmienia Twoich promptów ani historii rozmów.
3. **Zamknij Antigravity i zastosuj.** Zapisz pracę, całkowicie wyjdź z Antigravity i kliknij **Zastosuj zmiany**. Gdy Antigravity uruchomi się ponownie, możesz zamknąć Regravity.

> [!WARNING]
> Jeśli po zamknięciu okna Antigravity minimalizuje się do zasobnika systemowego, najpierw zamknij je stamtąd. **Wymuś zakończenie i spróbuj ponownie** może przerwać aktywne sesje i spowodować utratę niezapisanych zmian.

<p align="center">
  <a href="../images/language-settings.webp"><img src="../images/language-settings.webp" width="63%" alt="Okno ustawień Regravity z Antigravity v2.42.0, paskiem nawigacji i wybranym językiem chińskim uproszczonym"></a>
  <a href="../images/session-quota-before-first-call.webp"><img src="../images/session-quota-before-first-call.webp" width="35%" alt="Panel statystyk sesji i pozostałych limitów modeli nad pierścieniem obok wyboru modelu"></a>
</p>

<p align="center"><sub>Konfiguracja na Antigravity 2.42.0 · Metryki sesji i limity modeli</sub></p>

## Sterowanie czatem

| Funkcja | Co robi |
| --- | --- |
| **Statystyki sesji** | Najedź na pierścień obok listy modeli, aby zobaczyć limity 5-godzinne i tygodniowe, czasy odnowienia, użycie kontekstu, szybkość i trafienia w pamięć podręczną. |
| **Suwak poziomu rozumowania** | Reguluj obsługiwane poziomy rozumowania bezpośrednio w menu wyboru modelu. |
| **Pływający pasek stanu** | Śledź zadania w tle i oczekujące zatwierdzenia na kompaktowym pasku zawsze na wierzchu; kliknij dowolny wiersz, aby wrócić do rozmowy. |
| **Przypinanie wiadomości w czacie** | Przypinaj wiadomości, zaznaczone fragmenty lub własne piny na pasku skoków z dokładnym przejściem do akapitu; w panelu kliknij raz przycisk wstrzykiwania dla kolejnej tury i jeszcze raz dla każdej tury, lub rozpocznij nowy czat z samymi pinami. |
| **Wsparcie pamięci po kompresji** | Po skompresowaniu długiej rozmowy automatycznie przywraca w kolejnej turze ostatnie cele, aktywne kroki, przypięte reguły i kontekst przestrzeni roboczej. |
| **Bariery bezpieczeństwa** | Prosi o potwierdzenie przed uruchomieniem destrukcyjnych poleceń terminala lub dostępem do wrażliwych plików, takich jak `.env` i klucze prywatne. |

Pierwsze cztery funkcje stosują się razem po kliknięciu **Zastosuj zmiany**. **Wsparcie pamięci po kompresji** oraz **Bariery bezpieczeństwa** działają od razu bez ponownego uruchamiania i automatycznie unikają duplikowania, jeśli włączysz także wtyczkę Antigravity.

<a href="../images/floating-hud.webp"><img src="../images/floating-hud.webp" width="100%" alt="Pływający pasek stanu w trybie jasnym ze zwiniętą mini-kapsułą oraz w trybie ciemnym z wbudowanym panelem ustawień"></a>

## Konta i modele

> [!IMPORTANT]
> Funkcje modyfikujące klienta (tłumaczenia, nakładki czatu, przełączanie kont i zewnętrzne modele) są przeznaczone dla zweryfikowanej kompilacji Windows — obecnie **Antigravity 2.42.0**. Jeśli z nich korzystasz, poczekaj z aktualizacją Antigravity na dopasowane wydanie Regravity. Widoki tylko do odczytu oraz wtyczka działają nadal po aktualizacjach klienta.

- **Konta Google**: Zaloguj się w Antigravity, a następnie w sekcji **Konta Google** (`Google 账号`) kliknij **Zapisz bieżące konto**. Dodaj kolejne konta, aby porównywać limity obok siebie i przełączać je przyciskiem **Przełącz i uruchom ponownie** bez utraty lokalnych projektów i historii.
- **ChatGPT i własne usługi**: W sekcji **Dostawcy i modele** (`供应商和模型`) zaloguj się do ChatGPT, przeskanuj lokalne bramki modeli albo dodaj punkty końcowe zgodne z OpenAI i Anthropic. Wybieraj modele na miejscu, testuj połączenia, przełączaj **Fast mode** w obsługiwanych modelach ChatGPT i opcjonalnie zezwól na wykonanie przez Orchestratora.
- **Routing modeli**: W sekcji **Routing modeli** (`模型调度`) skonfiguruj **Automatyczne przełączanie czatu głównego**, aby automatycznie przechodzić na zapasowe modele przy limitach lub błędach, oraz **Oszczędne trasowanie podzadań**, aby kierować badanie tylko do odczytu i generowanie tytułów/streszczeń w tle do lżejszych modeli bez zakłócania głównej rozmowy.
- **Przełączniki i prywatność**: Każdego dostawcę można wyłączyć bez utraty kluczy i wybranych modeli. **Ukryj dane kont** (`隐私打码`) maskuje ścieżki, konta, adresy i dzienniki przed wykonaniem zrzutu ekranu.

<p align="center">
  <a href="../images/google-accounts.webp"><img src="../images/google-accounts.webp" width="49%" alt="Zapisane konta Google z odznakami ULTRA, PRO i FREE oraz pierścieniami limitów według grup modeli"></a>
  <a href="../images/providers.webp"><img src="../images/providers.webp" width="49%" alt="Przełączniki dostawców i wybór modeli bezpośrednio w kartach z ukrytymi danymi kont"></a>
</p>

<p align="center">
  <a href="../images/model-routing.webp"><img src="../images/model-routing.webp" width="64%" alt="Panel routingu modeli z automatycznym fallbackiem, podzadaniami i aktywnością na żywo"></a>
</p>

<p align="center"><sub>Routing modeli: automatyczny fallback i oszczędzanie na podzadaniach (bez restartu)</sub></p>

<table>
  <tr>
    <td width="40%" valign="middle">
      <p align="center">
        <a href="../images/chat-fast-mode.webp"><img src="../images/chat-fast-mode.webp" width="360" alt="Podpowiedź trybu szybkiego dla GPT-6.2 Sol: 2× większa szybkość i wyższe zużycie"></a><br>
        <sub>Podpowiedź trybu szybkiego dla GPT-6.2 Sol: 2× większa szybkość i wyższe zużycie</sub>
      </p>
    </td>
    <td width="60%" valign="middle">
      <p align="center">
        <a href="../images/orchestrator-models.webp"><img src="../images/orchestrator-models.webp" width="570" alt="Ustawienia Orchestratora: Gemini 4 Neon planuje, a GPT-6.2 Sol wykonuje"></a><br>
        <sub>Ustawienia Orchestratora: Gemini 4 Neon planuje, a GPT-6.2 Sol wykonuje</sub>
      </p>
    </td>
  </tr>
</table>

## Sesje i sieć

Te narzędzia działają w trybie tylko do odczytu bezpośrednio w `regravity.exe` bez modyfikowania Antigravity — lub wewnątrz samego Antigravity poprzez poniższą wtyczkę.

- **Zużycie sesji**: Przeglądaj sumy tokenów, trafienia w pamięć podręczną, szacowany koszt API, dzienną aktywność, podział na modele/przestrzenie robocze oraz alerty kondycji pamięci podręcznej.
- **Sesje i lokalne notatki**: Przeszukuj lokalne rozmowy, przełączaj bloki myślenia i narzędzi, eksportuj Markdown lub przenoś stare sesje do Kosza. Osobna podstrona **Notatki** przechowuje lokalne notatki (z czasem, ID/tytułem sesji i projektem), zamienia piny w notatki jednym kliknięciem i udostępnia je Antigravity przez Regravity Skill i MCP.
- **Test sieci**: Sprawdzaj routing proxy/TUN oraz regiony wyjścia IPv4/IPv6, dostępność usług AI, uruchamiaj test prędkości na żądanie i kopiuj zanonimizowany raport diagnostyczny.

<p align="center">
  <a href="../images/sessions-archive.webp"><img src="../images/sessions-archive.webp" width="49%" alt="Lokalne archiwum sesji w trybie ciemnym z zakładkami, blokiem rozumowania i przełącznikiem wywołań narzędzi"></a>
  <a href="../images/sessions-notes.webp"><img src="../images/sessions-notes.webp" width="49%" alt="Strona lokalnych Notatek w trybie ciemnym z wyszukiwaniem, tagami projektu/sesji, Markdownem i akcjami kopiuj/otwórz"></a>
</p>

<p align="center">
  <a href="../images/session-usage.webp"><img src="../images/session-usage.webp" width="49%" alt="Panel zużycia sesji z podsumowaniem tokenów, mapą cieplną aktywności i dziennym trendem"></a>
  <a href="../images/network-check.webp"><img src="../images/network-check.webp" width="49%" alt="Test sieci z zamaskowanym proxy i regionami wyjścia IPv4/IPv6, testem prędkości oraz dostępnością usług AI"></a>
</p>

## Wtyczka Antigravity

Dla systemów **Windows, macOS i Linux** (**Antigravity 2.39+** oraz **Node.js 22.5+**) wtyczka [`plugins/regravity`](../../plugins/regravity/README.md) wprowadza **Sesje i notatki**, **Sesje zewnętrzne** (Codex, Claude Code, Cursor, OpenCode), **Zużycie**, **Test sieci**, **Funkcje** oraz narzędzia dostępne z poziomu czatu (w tym odczyt i zapis przypięć i notatek) bezpośrednio do paska bocznego i panelu pomocniczego Antigravity bez modyfikowania klienta.

- **W systemie Windows z `regravity.exe`**: Możesz włączyć **Wtyczkę towarzyszącą i Skill** bezpośrednio w sekcji **Funkcje** (opcjonalnie; lokalne zmiany są zawsze zachowywane, a automatyczna aktualizacja niezmodyfikowanych plików jest dobrowolna).
- **Samodzielnie / macOS / Linux**: Pobierz `regravity-plugin-v<version>.zip` z [GitHub Releases](https://github.com/wadewu-ml/regravity/releases) i rozpakuj do folderu wtyczek Antigravity albo wklej poniższe polecenie do dowolnego czatu Antigravity, aby zainstalować lub zaktualizować wtyczkę automatycznie:

```text
Zainstaluj (lub zaktualizuj) wtyczkę Regravity: sprawdź, czy zainstalowany jest Node.js 22.5+, pobierz wyłącznie katalog plugins/regravity z https://github.com/wadewu-ml/regravity do mojego globalnego folderu wtyczek Antigravity (~/.gemini/config/plugins/regravity w macOS/Linux, %USERPROFILE%\.gemini\config\plugins\regravity w Windows), usuń pliki tymczasowe i nie edytuj ręcznie ~/.gemini/config/config.json. Potwierdź gotowość wtyczki oraz serwera regravity_studio i podaj link [Regravity](customization://regravity).
```

Zobacz **[Przewodnik po wtyczce Regravity](../../plugins/regravity/README.md)**, aby poznać instalację ręczną i porównanie z `regravity.exe`.

## Aktualizacje i przywracanie

- **Aktualizacja**: Otwórz **Ustawienia**, gdy pojawi się niebieska kropka, albo podmień `regravity.exe`. Po aktualizacji Antigravity otwórz ponownie Regravity, aby jednym kliknięciem przywrócić poprzedni język i zestaw funkcji.
- **Przywracanie**: Zapisz pracę, zamknij Antigravity i wybierz **Ustawienia → Przywróć oryginał**. Nie usuwaj pliku `resources/app.asar.clean-backup`. Natychmiastowe hooki oraz wtyczkę towarzyszącą można wyłączać niezależnie w sekcji **Funkcje**.

<details>
<summary>Polecenia PowerShell, budowanie ze źródeł i rozwiązywanie problemów</summary>

Zastąp `en` dowolnym kodem języka z listy `.\regravity.exe locales`.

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
