<div align="center">
  <img src="../../frontend/dist/appicon.png" width="68" height="68" alt="Ikona Regravity">
  <h1>Regravity</h1>
  <p>Przenośne narzędzie dla Windows do <strong>Google Antigravity</strong>: 18 pakietów tłumaczeń, statystyki sesji i limity modeli, suwak poziomu rozumowania, przełączanie kont Google oraz modele ChatGPT i usługi zgodne z OpenAI. Okno ustawień obsługuje 19 języków.</p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Latest_(Windows_x64)-0F9D58?style=flat&logo=windows&logoColor=white" alt="Pobierz wydanie stabilne dla Windows x64"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-18181B?style=flat&logo=github" alt="Wydania na GitHubie"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.37.0_tested-18181B?style=flat" alt="Przetestowano z Antigravity 2.37.0">
    <a href="../../LICENSE"><img src="https://img.shields.io/badge/License-MIT-18181B?style=flat" alt="Licencja MIT"></a>
  </p>
  <p>
    <sub>
      <a href="./README.zh-CN.md">简体中文</a> · <a href="../../README.md">English</a> · <a href="./README.zh-Hant.md">繁體中文</a> · <a href="./README.ja.md">日本語</a> · <a href="./README.ko.md">한국어</a> · <a href="./README.de.md">Deutsch</a> · <a href="./README.es.md">Español</a> · <a href="./README.fr.md">Français</a> · <a href="./README.pt-BR.md">Português (Brasil)</a> · <a href="./README.ru.md">Русский</a> · <a href="./README.tr.md">Türkçe</a> · <a href="./README.vi.md">Tiếng Việt</a> · <a href="./README.it.md">Italiano</a> · <a href="./README.ar.md">العربية</a> · <a href="./README.id.md">Bahasa Indonesia</a> · <strong>Polski</strong> · <a href="./README.cs.md">Čeština</a> · <a href="./README.hu.md">Magyar</a> · <a href="./README.bg.md">Български</a>
    </sub>
  </p>
</div>

## Pierwsze kroki

1. Uruchom `regravity.exe`. Aby zmienić język okna ustawień, wybierz **Polski** z listy u góry.
2. Jeśli ścieżka do Antigravity jest błędna, kliknij **Zmień lokalizację** i wskaż folder z plikiem `Antigravity.exe`. W sekcji **Język Antigravity** wybierz **Polski**. W razie potrzeby włącz **Statystyki sesji** i **Suwak poziomu rozumowania**.
3. Zapisz pracę, zamknij Antigravity i kliknij **Zastosuj zmiany**. Gdy Antigravity uruchomi się ponownie, możesz zamknąć Regravity.

> [!WARNING]
> Wymuszenie zakończenia aplikacji przerywa aktywne sesje i grozi utratą niezapisanych zmian.

<p align="center"><a href="../images/language-settings.webp"><img src="../images/language-settings.webp" width="580" alt="Okno ustawień"></a></p>

## Statystyki sesji i suwak poziomu rozumowania

Gdy jest dość miejsca, wskaźnik obok listy modeli rozwija się i pokazuje limit aktywnego modelu oraz prędkość strumieniowania. Najedź na wskaźnik, aby zobaczyć pozostałe limity Google według grup modeli, a na procent, aby sprawdzić lokalną godzinę odnowienia. Po wywołaniu modelu każdy panel pokazuje wykorzystanie kontekstu, prędkość strumieniowania, łączną prędkość z tokenami rozumowania, odsetek trafień w pamięci podręcznej i czas do pierwszego tokena. Kliknij wskaźnik, aby przypiąć lub zamknąć panel. Przycisk w nagłówku przełącza tryby **Automatycznie** i **Tylko pierścień**.

<p align="center"><a href="../images/session-quota-before-first-call.webp"><img src="../images/session-quota-before-first-call.webp" width="420" alt="Limity modeli"></a></p>

Jeśli model obsługuje kilka poziomów rozumowania, nad informacją o wykorzystaniu w menu modelu pojawi się suwak. Przeciągnij go i puść, aby wybrać poziom. Panel i suwak używają języka zastosowanego w Antigravity.

<p align="center"><a href="../images/thinking-effort-high.webp"><img src="../images/thinking-effort-high.webp" width="310" alt="Wysoki poziom rozumowania"></a> <a href="../images/thinking-effort-max.webp"><img src="../images/thinking-effort-max.webp" width="310" alt="Poziom maksymalny"></a></p>

## Aktualizacje i przywracanie

- Jeśli aktualizacja Regravity zmienia tłumaczenia lub dodatkowe funkcje, kliknij **Zastosuj ponownie**, aby wczytać zmiany. Jeśli aktualizacja Antigravity usunie zmiany, sprawdź zgodność i zastosuj ustawienia ponownie.
- Niebieska kropka przy menu **···** oznacza dostępną aktualizację. W tym menu można ręcznie sprawdzić aktualizacje, a w oknie **O programie** wyłączyć sprawdzanie automatyczne. Jeśli aktualizacja z poziomu programu jest niedostępna, pobierz [`regravity.exe`](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe), zamknij Regravity i zastąp stary plik wykonywalny. Ustawienia zostaną zachowane.
- Aby przywrócić oryginalną wersję aplikacji, zamknij Antigravity i wybierz **··· → Przywróć oryginał**.

> Zachowaj kopię `resources/app.asar.clean-backup` utworzoną przy pierwszym zastosowaniu zmian. Regravity używa jej do przywrócenia oryginalnej aplikacji.

### Przywracanie kontekstu po kompresji

Przełączenie opcji **Przywracanie kontekstu po kompresji** w Regravity działa od razu — bez klikania **Zastosuj zmiany** i bez restartu Antigravity:

- **Nieinwazyjny hook i automatyczne środowisko** — Automatycznie wybiera lokalne środowisko w kolejności `Node.js → Python 3 → PowerShell`, zapisuje skrypt pomocniczy i bezstratnie dodaje wpis `regravity-compact-rehydrate` (`PreInvocation`) do `~/.gemini/config/hooks.json`, zachowując inne własne hooki. Wyłączenie usuwa wpis oraz skrypt (**Przywróć oryginał** przywraca tylko archiwum klienta i nie zmienia `hooks.json`).
- **Jednorazowe wstrzyknięcie przy nowej kompresji** — Zwykłe tury natychmiast zwracają `{}` z minimalnym narzutem. Dopiero gdy w zapisie rozmowy pojawi się nowe zdarzenie kompresji, raz wstrzykiwane jest krótkie podsumowanie (pierwsze oraz ostatnie polecenia użytkownika, ostatnio edytowane i przeglądane pliki oraz kluczowe działania), z pominięciem starszych kompresji sprzed włączenia.
- **Maskowanie sekretów i dobrowolność** — Popularne klucze i tokeny (Bearer, klucze API, klucze prywatne itp.) są automatycznie maskowane przed wstrzyknięciem, a rozmiar jest ograniczony (domyślnie 16 KB). Pozostaw opcję wyłączoną, jeśli wbudowana kompresja wystarcza; włącz ją, gdy długie rozmowy gubią początkowe wymagania lub ponownie szukają edytowanych plików.

### Dostawcy i modele

Otwórz **Dostawcy i modele** w Regravity i włącz tę funkcję dla Antigravity 2.37.0 w systemie Windows x64:

- **Konta Google i subskrypcja ChatGPT** — Zaloguj się do Google w Antigravity i wybierz **Zapisz bieżące konto** w Regravity. Aby użyć zapisanego konta, wybierz **Przełącz i uruchom ponownie**. W przypadku ChatGPT zaloguj się w domyślnej przeglądarce lub skopiuj link do innej przeglądarki na tym komputerze; wszystkie konta Google współdzielą lokalne projekty i historię rozmów. Wybierz modele ChatGPT w **Modele** i zastosuj raz, aby przełączać je na czacie. Przy dostępie do Orchestratora na koncie Google możesz włączyć wykonawcę GPT (planowanie w Neon, wykonanie w GPT). Aby dodać kolejne konto Google, wybierz **Dodaj konto Google**, aby zapisać bieżące konto i uruchomić Antigravity ponownie na ekranie logowania, a następnie zaloguj się. Regravity automatycznie zapisze nowe konto.
- **Własne usługi zgodne z OpenAI** — W **Dostawcy → Usługi niestandardowe** podaj nazwę i bazowy URL API, a klucz API dodaj tylko wtedy, gdy usługa wymaga uwierzytelniania (można zostawić puste dla usług bez uwierzytelniania), wybierając **Chat Completions** (domyślnie) lub **Responses** (lokalne bramy jak Magpie obsługują np. `http://127.0.0.1:3425/v1`). Pobierz listę lub dodaj ID modelu; w sekcji **Ustawienia modelu** możesz przetestować tekst/narzędzia i ustawić okno kontekstu (domyślnie 8 192 tokeny). Przy dostępie do Orchestratora możesz też osobno włączyć modele z usług niestandardowych jako wykonawców i sprawdzić okno kontekstu w **Ustawienia modelu**.
- **Niezależne przełączniki, tryb szybki i prywatność** — ChatGPT i każda własna usługa mają osobne przełączniki. Nowa usługa jest domyślnie wyłączona i po wybraniu pierwszego modelu przechodzi w stan oczekiwania: kliknij **Zastosuj i uruchom ponownie**, aby ją włączyć, lub **Odrzuć zmiany**, aby odrzucić oczekujące zmiany. Wyłączenie ukrywa modele z zachowaniem kont, kluczy, wyborów oraz ustawień wykonawców Orchestratora. W obsługiwanych modelach ChatGPT ikona błyskawicy obok nazwy przełącza **tryb szybki** (zużywa więcej limitu subskrypcji; zapisywany osobno dla konta i modelu, niezależnie od poziomu rozumowania). W nagłówku można ukryć dane kont.
- **Przesyłanie danych, zmiana konta i czyszczenie** — Używanie modeli subskrypcyjnych lub własnych usług wysyła historię, odpowiedni kod i wyniki narzędzi do OpenAI lub wybranego punktu końcowego z przypisanym kontem/kluczem. Zmiana konta ChatGPT wymaga potwierdzenia i działa bez ponownego uruchamiania (trwające wywołania narzędzi wracają do konta, które je zleciło), natomiast zmiana konta Google korzysta z przycisku **Przełącz i uruchom ponownie**. Wyłączenie lub przywrócenie zachowuje lokalne wpisy: usuń ChatGPT w Regravity; domyślnego konta Google nie można usunąć — usunąć w Regravity można tylko nieaktywne dodatkowe profile Google po wylogowaniu w Antigravity i przełączeniu profilu.

<p align="center">
  <a href="../images/providers.webp"><img src="../images/providers.webp" width="49%" alt="Przełączniki dostawców z ukrytymi danymi kont"></a>
  <a href="../images/model-selection.webp"><img src="../images/model-selection-preview.webp" width="49%" alt="Wybór wielu modeli do czatu"></a>
</p>

<table>
  <tr>
    <td width="35%" valign="top">
      <p align="center">
        <a href="../images/chat-model-menu.webp"><img src="../images/chat-model-menu.webp" width="305" alt="Menu modeli czatu i suwak poziomu rozumowania"></a><br>
        <sub>Menu modeli czatu i suwak poziomu rozumowania</sub>
      </p>
    </td>
    <td width="65%" valign="middle">
      <p align="center">
        <a href="../images/chat-fast-mode.webp"><img src="../images/chat-fast-mode.webp" width="360" alt="Podpowiedź trybu szybkiego GPT-6.2 Sol wskazuje dwukrotną prędkość i większe zużycie limitu"></a><br>
        <sub>Podpowiedź trybu szybkiego GPT-6.2 Sol wskazuje dwukrotną prędkość i większe zużycie limitu</sub>
      </p>
      <p align="center">
        <a href="../images/orchestrator-models.webp"><img src="../images/orchestrator-models.webp" width="570" alt="Ustawienia Orchestratora: Gemini 4 Neon planuje, a GPT-6.2 Sol wykonuje zadania"></a><br>
        <sub>Ustawienia Orchestratora: Gemini 4 Neon planuje, a GPT-6.2 Sol wykonuje zadania</sub>
      </p>
    </td>
  </tr>
</table>

## PowerShell

Uruchom polecenia z folderu zawierającego `regravity.exe`.

Polecenia włączające i wyłączające dostawców zmieniają też język interfejsu Antigravity na angielski. Aby zachować język polski, zastąp `en` kodem `pl`.

```powershell
.\regravity.exe locales
.\regravity.exe apply --locale pl
.\regravity.exe apply --locale en --session-metrics
.\regravity.exe apply --locale en --effort-slider
.\regravity.exe apply --locale en --account-models
.\regravity.exe apply --locale en --account-models=false
.\regravity.exe rehydrate --enable
.\regravity.exe rehydrate --disable
.\regravity.exe doctor
.\regravity.exe status
.\regravity.exe restore
.\regravity.exe --help
```

Do zbudowania aplikacji w Windows potrzebne są PowerShell 7, Go 1.26.3+ i Wails v2 CLI. Uruchom `.\build.ps1 -Target gui` w folderze projektu. Wynik znajdziesz w `build/bin/regravity.exe`. Jeśli brakuje WebView2, zainstaluj [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/en-us/microsoft-edge/webview2/#download) i ponownie otwórz Regravity.

## Licencja

Regravity to niezależny projekt społeczności. Nie jest powiązany z Google ani Antigravity i nie ma ich oficjalnego poparcia. Google Antigravity i powiązane znaki towarowe należą do ich właścicieli. Narzędzie służy do użytku osobistego i edukacyjnego zgodnie z warunkami korzystania z danego oprogramowania.

[Licencja MIT](../../LICENSE)
