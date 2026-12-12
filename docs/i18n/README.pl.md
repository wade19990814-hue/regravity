<div align="center">
  <h1><img src="../images/regravity.svg" width="100%" alt="Regravity · Google Antigravity · Windows x64"></h1>
  <p>Przenośne narzędzie dla Windows do <strong>Google Antigravity</strong>: 18 pakietów tłumaczeń, statystyki sesji i limity modeli, suwak poziomu rozumowania, pływający pasek stanu, statystyki zużycia i archiwum lokalnych sesji, przełączanie kont Google oraz modele ChatGPT i usługi zgodne z OpenAI. Okno ustawień obsługuje 19 języków.</p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Latest_(Windows_x64)-087F68?style=for-the-badge" alt="Pobierz wydanie stabilne dla Windows x64"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-26344D?style=for-the-badge&logo=github" alt="Wydania na GitHubie"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.40.0_tested-26344D?style=for-the-badge" alt="Przetestowano z Antigravity 2.40.0">
    <a href="../../LICENSE"><img src="https://img.shields.io/badge/License-MIT-26344D?style=for-the-badge" alt="Licencja MIT"></a>
  </p>
  <p>
    <sub>
      <a href="./README.zh-CN.md">简体中文</a> · <a href="../../README.md">English</a> · <a href="./README.zh-Hant.md">繁體中文</a> · <a href="./README.ja.md">日本語</a> · <a href="./README.ko.md">한국어</a> · <a href="./README.de.md">Deutsch</a> · <a href="./README.es.md">Español</a> · <a href="./README.fr.md">Français</a> · <a href="./README.pt-BR.md">Português (Brasil)</a> · <a href="./README.ru.md">Русский</a> · <a href="./README.tr.md">Türkçe</a> · <a href="./README.vi.md">Tiếng Việt</a> · <a href="./README.it.md">Italiano</a> · <a href="./README.ar.md">العربية</a> · <a href="./README.id.md">Bahasa Indonesia</a> · <strong>Polski</strong> · <a href="./README.cs.md">Čeština</a> · <a href="./README.hu.md">Magyar</a> · <a href="./README.bg.md">Български</a>
    </sub>
  </p>
</div>

## Pierwsze kroki

1. Uruchom `regravity.exe`. W lewym dolnym rogu paska bocznego wybierz **Polski** jako język okna ustawień; przełącznik **Ukryj dane kont** tuż nad nim maskuje poufne informacje we wszystkich widokach na potrzeby zrzutów ekranu, a w sekcji **Ustawienia** możesz przełączać **Wygląd** między trybami **System**, **Jasny** i **Ciemny**.
2. Jeśli ścieżka do Antigravity jest błędna, kliknij **Zmień lokalizację** i wskaż folder z plikiem `Antigravity.exe`. W sekcji **Język** wybierz **Polski** (albo pozostaw **English**). Otwórz **Funkcje** na lewym pasku bocznym, aby w razie potrzeby włączyć **Statystyki sesji**, **Suwak poziomu rozumowania**, **Pływający pasek stanu** lub **Przywracanie kontekstu po kompresji**.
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

- Jeśli aktualizacja Regravity zmienia tłumaczenia lub dodatkowe funkcje, kliknij **Zastosuj ponownie**, aby wczytać zmiany. Jeśli aktualizacja Antigravity usunie zmiany, sprawdź zgodność i zastosuj ustawienia ponownie. Pamiętaj, że przełączanie kont Google i zewnętrzne modele mogą pozostać niedostępne w nowszej wersji Antigravity do czasu wydania pasującej aktualizacji Regravity — wstrzymaj się z aktualizacją Antigravity, jeśli z nich korzystasz.
- Niebieska kropka przy zakładce **Ustawienia** na lewym pasku bocznym oznacza dostępną aktualizację — otwórz ją, aby sprawdzić opis wydania i zaktualizować program na miejscu. Automatyczne sprawdzanie można przełączać w **Ustawieniach**, a ręczny przycisk **Sprawdź aktualizacje** jest zawsze dostępny. Jeśli aktualizacja z poziomu programu jest niedostępna, pobierz [`regravity.exe`](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe), zamknij Regravity i zastąp stary plik wykonywalny. Ustawienia zostaną zachowane.
- Aby przywrócić oryginalną wersję aplikacji, zamknij Antigravity, otwórz **Ustawienia** na lewym pasku bocznym, kliknij **Przywróć oryginał** i potwierdź.

> Zachowaj kopię `resources/app.asar.clean-backup` utworzoną przy pierwszym zastosowaniu zmian. Regravity używa jej do przywrócenia oryginalnej aplikacji.

### Pływający pasek stanu

Włącz **Pływający pasek stanu** w sekcji **Funkcje** na lewym pasku bocznym i zastosuj zmiany:

- **Podgląd aktywności w tle** — Gdy okno Antigravity nie jest aktywne, kompaktowy pływający pasek wyświetla rozmowy działające, wymagające zgody, zakończone i z błędami w dwuwierszowych pozycjach z ikonami statusu, licznikami czasu i etykietami przestrzeni roboczych. Kliknięcie wiersza przywraca Antigravity i przechodzi prosto do tej rozmowy.
- **Mini-kapsuła, czyszczenie i inteligentne ukrywanie** — Zwiń pasek do smukłej mini-kapsuły z licznikami dla każdego stanu, przeciągnij go w dowolne miejsce (zmiana rozmiaru pozostaje zakotwiczona przy najbliższej krawędzi ekranu) i odrzucaj zakończone wiersze pojedynczo lub wszystkie naraz. Zamknięty pasek pozostaje ukryty, dopóki kolejna rozmowa nie będzie wymagać zgody, nie zakończy się lub nie zgłosi błędu.
- **Test sieci** *(wbudowany, na żądanie)* — Wykrywa proxy systemowe/środowiskowe i adaptery TUN, sprawdza wyjścia IPv4/IPv6 oraz konflikty regionów, testuje usługi AI (Google, Antigravity API, Gemini, ChatGPT, Claude, Grok, Meta AI, Perplexity, GitHub i własne usługi) lub pełny test ze streamingiem, a także test prędkości i zanonimizowany raport.
- **Wbudowany panel ustawień** — Kliknij ikonę koła zębatego na pasku, aby dostosować **Przezroczystość** (55%–100%, wracającą do 100% po najechaniu, gdy panel jest zamknięty), **Zawsze na wierzchu**, **Pokazuj przy aktywnym Antigravity** i **Dźwięk powiadomienia**.

<p align="center">
  <a href="../images/floating-hud.webp">
    <img src="../images/floating-hud.webp" width="600" alt="Pływający pasek stanu w trybie jasnym ze zwiniętą mini-kapsułą oraz w trybie ciemnym z wbudowanym panelem ustawień">
  </a>
  <br>
  <sub>Pływający pasek stanu w trybie jasnym (rozwinięta karta i mini-kapsuła) oraz w trybie ciemnym z otwartym wbudowanym panelem ustawień.</sub>
</p>

### Przywracanie kontekstu po kompresji

Przełączenie opcji **Przywracanie kontekstu po kompresji** w Regravity działa od razu — bez klikania **Zastosuj zmiany** i bez restartu Antigravity:

- **Nieinwazyjny hook i automatyczne środowisko** — Automatycznie wybiera lokalne środowisko w kolejności `Node.js → Python 3 → PowerShell`, zapisuje skrypt pomocniczy i bezstratnie dodaje wpis `regravity-compact-rehydrate` (`PreInvocation`) do `~/.gemini/config/hooks.json`, zachowując inne własne hooki. Wyłączenie usuwa wpis oraz skrypt (**Przywróć oryginał** przywraca tylko archiwum klienta i nie zmienia `hooks.json`).
- **Jednorazowe wstrzyknięcie przy nowej kompresji** — Zwykłe tury natychmiast zwracają `{}` z minimalnym narzutem. Dopiero gdy w zapisie rozmowy pojawi się nowe zdarzenie kompresji, raz wstrzykiwane jest krótkie podsumowanie (pierwsze oraz ostatnie polecenia użytkownika, ostatnio edytowane i przeglądane pliki oraz kluczowe działania), z pominięciem starszych kompresji sprzed włączenia.
- **Maskowanie sekretów i dobrowolność** — Popularne klucze i tokeny (Bearer, klucze API, klucze prywatne itp.) są automatycznie maskowane przed wstrzyknięciem, a rozmiar jest ograniczony (domyślnie 16 KB). Pozostaw opcję wyłączoną, jeśli wbudowana kompresja wystarcza; włącz ją, gdy długie rozmowy gubią początkowe wymagania lub ponownie szukają edytowanych plików.

### Dostawcy i modele

> [!IMPORTANT]
> Przełączanie kont Google i integracja zewnętrznych modeli wymagają zweryfikowanej kompilacji Antigravity (obecnie **2.40.0** dla Windows x64). Po nowej aktualizacji Antigravity te dwie funkcje mogą być tymczasowo niedostępne do czasu wydania pasującej wersji Regravity (tłumaczenia i pozostałe ulepszenia zwykle działają bez zmian). Jeśli z nich korzystasz, wstrzymaj się z aktualizacją Antigravity, dopóki Regravity nie obsłuży nowej wersji.

Otwórz **Konta Google** lub **Dostawcy i modele** na lewym pasku bocznym i włącz tę funkcję dla Antigravity 2.40.0 w systemie Windows x64:

- **Konta Google i subskrypcja ChatGPT** — Zaloguj się do Google w Antigravity i wybierz **Zapisz bieżące konto** w Regravity. Aby dodać kolejne konto Google, wybierz **Dodaj konto Google**, aby zapisać bieżące konto i uruchomić Antigravity ponownie na ekranie logowania, a następnie zaloguj się — Regravity automatycznie zapisze nowe konto. Zapisane konta pokazują plakietki poziomu subskrypcji (`FREE`, `PRO`, `ULTRA`) oraz pozostałe limity dla poszczególnych grup modeli wraz z czasem odnowienia, dzięki czemu można sprawdzić dostępność przed kliknięciem **Przełącz i uruchom ponownie**. W przypadku ChatGPT zaloguj się w domyślnej przeglądarce lub skopiuj link do innej przeglądarki na tym komputerze; wszystkie konta Google współdzielą lokalne projekty i historię rozmów. Wybierz modele ChatGPT w **Modele** i zastosuj raz, aby przełączać je na czacie. Przy dostępie do Orchestratora na koncie Google możesz włączyć wykonawcę GPT (planowanie w Neon, wykonanie w GPT).
- **Własne usługi zgodne z OpenAI** — W **Dostawcy → Usługi niestandardowe** podaj nazwę i bazowy URL API, a klucz API dodaj tylko wtedy, gdy usługa wymaga uwierzytelniania (można zostawić puste dla usług bez uwierzytelniania), wybierając **Chat Completions** (domyślnie) lub **Responses** (lokalne bramy jak Magpie obsługują np. `http://127.0.0.1:3425/v1`). Pobierz listę lub dodaj ID modelu; w sekcji **Ustawienia modelu** możesz przetestować tekst/narzędzia i ustawić okno kontekstu (domyślnie 8 192 tokeny). Przy dostępie do Orchestratora możesz też osobno włączyć modele z usług niestandardowych jako wykonawców i sprawdzić okno kontekstu w **Ustawienia modelu**.
- **Niezależne przełączniki, tryb szybki i prywatność** — ChatGPT i każda własna usługa mają osobne przełączniki. Nowa usługa jest domyślnie wyłączona i po wybraniu pierwszego modelu przechodzi w stan oczekiwania: kliknij **Zastosuj i uruchom ponownie**, aby ją włączyć, lub **Odrzuć zmiany**, aby odrzucić oczekujące zmiany. Wyłączenie ukrywa modele z zachowaniem kont, kluczy, wyborów oraz ustawień wykonawców Orchestratora. W obsługiwanych modelach ChatGPT ikona błyskawicy obok nazwy przełącza **tryb szybki** (zużywa więcej limitu subskrypcji; zapisywany osobno dla konta i modelu, niezależnie od poziomu rozumowania). Przełącznik **Ukryj dane kont** na dole lewego paska bocznego maskuje ścieżki instalacji, konta, adresy usług, zużycie sesji, sesje i dzienniki w całej aplikacji.
- **Przesyłanie danych, zmiana konta i czyszczenie** — Używanie modeli subskrypcyjnych lub własnych usług wysyła historię, odpowiedni kod i wyniki narzędzi do OpenAI lub wybranego punktu końcowego z przypisanym kontem/kluczem. Zmiana konta ChatGPT wymaga potwierdzenia i działa bez ponownego uruchamiania (trwające wywołania narzędzi wracają do konta, które je zleciło), natomiast zmiana konta Google korzysta z przycisku **Przełącz i uruchom ponownie**. Wyłączenie lub przywrócenie zachowuje lokalne wpisy: usuń ChatGPT w Regravity; domyślnego konta Google nie można usunąć — usunąć w Regravity można tylko nieaktywne dodatkowe profile Google po wylogowaniu w Antigravity i przełączeniu profilu.

<p align="center">
  <a href="../images/google-accounts.webp"><img src="../images/google-accounts.webp" width="580" alt="Zapisane konta Google z plakietkami ULTRA, PRO i FREE oraz paskami limitów pogrupowanymi według modeli"></a>
  <br>
  <sub>Zapisane konta Google z plakietkami poziomu subskrypcji i przeglądem limitów według grup modeli (z włączonym maskowaniem prywatności).</sub>
</p>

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

### Zużycie sesji i lokalne archiwum sesji

Oba widoki działają bezpośrednio w Regravity i odczytują lokalne dane Antigravity w trybie tylko do odczytu — bez modyfikowania klienta i bez ponownego uruchamiania:

- **Zużycie sesji** — Skanuje lokalne bazy rozmów i zestawia łączną liczbę tokenów, współczynnik trafień w pamięci podręcznej, mapę cieplną aktywności, dzienne trendy oraz podział według modeli i przestrzeni roboczych.
- **Sesje** — Wyszukiwanie pełnotekstowe w tytułach, wiadomościach i kodzie; filtrowanie według przestrzeni roboczej i sortowanie (najnowsze, najstarsze, pogrupowane według projektów, rozmiar, liczba wiadomości); czytnik rozmów ze zwijanymi blokami rozumowania, zwiniętymi kolejnymi krokami narzędzi i przełącznikiem **Pokaż narzędzia** (uwzględnianym też przy kopiowaniu i eksporcie do `.md`); zakładki do wiadomości i całych sesji z wyszukiwalnymi notatkami oraz pojedyncze lub zbiorcze usuwanie do Kosza Windows.

<p align="center">
  <a href="../images/session-usage.webp"><img src="../images/session-usage.webp" width="49%" alt="Panel zużycia sesji z podsumowaniem tokenów, mapą cieplną aktywności i dziennym trendem"></a>
  <a href="../images/sessions-archive.webp"><img src="../images/sessions-archive.webp" width="49%" alt="Lokalne archiwum sesji w trybie ciemnym z zakładkami, blokiem rozumowania i przełącznikiem wywołań narzędzi"></a>
  <br>
  <sub>Panel zużycia sesji (tryb jasny) i czytnik lokalnego archiwum sesji (tryb ciemny).</sub>
</p>

## PowerShell

Uruchom polecenia z folderu zawierającego `regravity.exe`.

Polecenia włączające i wyłączające dostawców zmieniają też język interfejsu Antigravity na angielski. Aby zachować język polski, zastąp `en` kodem `pl`.

```powershell
.\regravity.exe locales
.\regravity.exe apply --locale pl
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

Do zbudowania aplikacji w Windows potrzebne są PowerShell 7, Go 1.26.3+ i Wails v2 CLI. Uruchom `.\build.ps1 -Target gui` w folderze projektu. Wynik znajdziesz w `build/bin/regravity.exe`. Jeśli brakuje WebView2, zainstaluj [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/en-us/microsoft-edge/webview2/#download) i ponownie otwórz Regravity.

## Licencja

Regravity to niezależny projekt społeczności. Nie jest powiązany z Google ani Antigravity i nie ma ich oficjalnego poparcia. Google Antigravity i powiązane znaki towarowe należą do ich właścicieli. Narzędzie służy do użytku osobistego i edukacyjnego zgodnie z warunkami korzystania z danego oprogramowania.

[Licencja MIT](../../LICENSE)
