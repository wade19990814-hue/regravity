<div align="center">
  <h1><img src="../images/regravity.svg" width="100%" alt="Regravity · Google Antigravity · Windows x64"></h1>
  <p><em>Antigravity wzbija się w górę; Regravity sprowadza je z powrotem do Twojego języka i pod Twoją kontrolę.</em></p>
  <p>Pakiet rozszerzeń dla <strong>Google Antigravity</strong>: narzędzie desktopowe dla Windows z 18 tłumaczeniami interfejsu, podglądem limitów, suwakiem głębi rozumowania, pływającym paskiem, przełączaniem kont i zewnętrznymi modelami/routingiem — oraz wieloplatformowa wtyczka bez modyfikacji plików dla sesji, zużycia, testu sieci i barier bezpieczeństwa.</p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Latest_(Windows_x64)-087F68?style=for-the-badge" alt="Pobierz najnowszą wersję Regravity dla Windows x64"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-26344D?style=for-the-badge&logo=github" alt="Wydania na GitHubie"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.41.1_tested-26344D?style=for-the-badge" alt="Przetestowano z Antigravity App 2.41.1">
    <a href="../../LICENSE"><img src="https://img.shields.io/badge/License-MIT-26344D?style=for-the-badge" alt="Licencja MIT"></a>
  </p>
  <p>
    <sub>
      <a href="./README.zh-CN.md">简体中文</a> · <a href="../../README.md">English</a> · <a href="./README.zh-Hant.md">繁體中文</a> · <a href="./README.ja.md">日本語</a> · <a href="./README.ko.md">한국어</a> · <a href="./README.de.md">Deutsch</a> · <a href="./README.es.md">Español</a> · <a href="./README.fr.md">Français</a> · <a href="./README.pt-BR.md">Português (Brasil)</a> · <a href="./README.ru.md">Русский</a> · <a href="./README.tr.md">Türkçe</a> · <a href="./README.vi.md">Tiếng Việt</a> · <a href="./README.it.md">Italiano</a> · <a href="./README.ar.md">العربية</a> · <a href="./README.id.md">Bahasa Indonesia</a> · <strong>Polski</strong> · <a href="./README.cs.md">Čeština</a> · <a href="./README.hu.md">Magyar</a> · <a href="./README.bg.md">Български</a>
    </sub>
  </p>
</div>

[Szybki start](#szybki-start) · [Sterowanie czatem](#sterowanie-czatem) · [Konta i modele](#konta-i-modele) · [Sesje i sieć](#sesje-i-sieć) · [Wtyczka](#wtyczka-antigravity) · [Aktualizacje i przywracanie](#aktualizacje-i-przywracanie) · [CLI](#powershell)

<p align="center">
  <a href="../images/chat-model-menu.webp"><img src="../images/chat-model-menu.webp" width="34%" alt="Menu wyboru modelu czatu i suwak poziomu rozumowania"></a>
  <a href="../images/session-quota-before-first-call.webp"><img src="../images/session-quota-before-first-call.webp" width="36%" alt="Panel statystyk sesji i pozostałych limitów modeli nad pierścieniem obok wyboru modelu"></a>
</p>

<p align="center"><sub>Menu wyboru modelu czatu i suwak poziomu rozumowania · Metryki sesji i limity modeli</sub></p>

## Szybki start

> [!TIP]
> **Dwa sposoby korzystania z Regravity (osobno lub razem bez konfliktów):**
> - **Narzędzie pulpitowe `regravity.exe` (Windows x64, poniżej)** — jednorazowo nakłada rozszerzenia klienta (18 tłumaczeń interfejsu, pierścień limitów w czacie, suwak rozumowania, pływający pasek, przełączanie kont Google oraz zewnętrzne modele i routing), a także zawiera własne widoki sesji i sieci. Po zastosowaniu możesz zamknąć `regravity.exe`.
> - **[Wtyczka Regravity](#wtyczka-antigravity) (Windows / macOS / Linux, Antigravity 2.39+)** — bezłatkowa wtyczka działająca bezpośrednio w pasku bocznym i panelu pomocniczym Antigravity (Sesje, Zużycie i kondycja pamięci podręcznej, Test sieci i prędkości, narzędzia Agenta, wsparcie pamięci po kompresji i zabezpieczenia); pozostaje aktywna po aktualizacjach klienta.

[Pobierz regravity.exe](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe) dla **Windows x64** i uruchom bezpośrednio. W lewym dolnym rogu okna ustawień można przełączać 19 języków.

1. **Sprawdź folder instalacji.** W razie potrzeby kliknij **Zmień lokalizację** i wybierz folder zawierający `Antigravity.exe`.
2. **Wybierz konfigurację.** W sekcji **Język** wybierz jedno z 18 tłumaczeń (np. **Polski**) albo pozostaw angielski. Tłumaczenie nie zmienia poleceń ani historii rozmów. W sekcji **Funkcje** włącz tylko potrzebne opcje.
3. **Zapisz pracę** i zamknij Antigravity. Kliknij **Zastosuj zmiany**. Po ponownym otwarciu Antigravity możesz zamknąć Regravity.

> [!WARNING]
> Jeśli Antigravity pozostaje w zasobniku systemowym, zamknij je także tam. **Wymuś zakończenie i spróbuj ponownie** może przerwać aktywne sesje i spowodować utratę niezapisanych zmian.

<p align="center">
  <a href="../images/language-settings.webp"><img src="../images/language-settings.webp" width="63%" alt="Okno ustawień Regravity z Antigravity v2.40.0, paskiem nawigacji i wybranym językiem chińskim uproszczonym"></a>
</p>

<p align="center"><sub>Konfiguracja na Antigravity 2.40.0</sub></p>

## Sterowanie czatem

| Włącz w sekcji Funkcje | Gdzie używać |
| --- | --- |
| **Statystyki sesji** | Najedź na pierścień obok listy modeli, aby sprawdzić limity 5-godzinne i tygodniowe oraz czasy odnowienia. Po wywołaniu sprawdzisz użycie kontekstu, szybkość, trafienia w pamięć podręczną i czas do pierwszego tokena. |
| **Suwak poziomu rozumowania** | Otwórz menu wyboru modelu, przeciągnij suwak na obsługiwany poziom i puść, aby zastosować. |
| **Pływający pasek stanu** | Śledź rozmowy w tle, zauważaj prośby o zatwierdzenie i kliknij wiersz, aby wrócić do czatu. W wysuwanym panelu zwiniesz pasek lub zmienisz przezroczystość i dźwięk. |
| **Wsparcie pamięci po kompresji** | Po skompresowaniu długiej rozmowy kolejne wywołanie otrzyma jednorazowe podsumowanie wymagań, aktywnych kroków, ostatnich błędów, plików i dostępnego stanu Git. |

Pierwsze trzy opcje modyfikują `app.asar` po kliknięciu **Zastosuj zmiany**. **Wsparcie pamięci po kompresji** działa natychmiast bez restartu: rejestruje hook `PreInvocation` w `~/.gemini/config/hooks.json` (przez Node.js, Pythona 3 lub PowerShella), filtruje sekrety i ogranicza podsumowanie do 16 KiB (pozostaw wyłączone, jeśli nie chcesz dodawać szczegółów przestrzeni roboczej). Przy jednoczesnej instalacji [Wtyczki Regravity](#wtyczka-antigravity) oba mechanizmy współdzielą stan i nie powielają podsumowań.

<a href="../images/floating-hud.webp"><img src="../images/floating-hud.webp" width="100%" alt="Pływający pasek stanu w trybie jasnym ze zwiniętą mini-kapsułą oraz w trybie ciemnym z wbudowanym panelem ustawień"></a>

<p align="center">
  <a href="../images/thinking-effort-high.webp"><img src="../images/thinking-effort-high.webp" width="45%" alt="Menu wyboru modelu z wysokim poziomem rozumowania"></a>
  <a href="../images/thinking-effort-max.webp"><img src="../images/thinking-effort-max.webp" width="45%" alt="Menu wyboru modelu z maksymalnym poziomem rozumowania"></a>
</p>

<p align="center"><sub>Porównaj wysoki i maksymalny poziom rozumowania</sub></p>

## Konta i modele

> [!IMPORTANT]
> Funkcje modyfikujące klienta (tłumaczenie, dodatki w czacie, przełączanie kont Google i zewnętrzne modele) wymagają zweryfikowanej wersji Antigravity (obecnie **2.41.1** dla Windows x64). Wstrzymaj aktualizację, jeśli korzystasz z modeli zewnętrznych lub zmiany kont, do wydania zgodnej wersji Regravity; narzędzia bez łatania (Sesje, Zużycie, Test sieci, Wsparcie pamięci oraz [Wtyczka Regravity](#wtyczka-antigravity)) działają bez zmian po aktualizacjach.

- **Konta Google**: Zaloguj się w Antigravity, a następnie w sekcji **Konta Google** (`Google 账号`) kliknij **Zapisz bieżące konto**. Użyj **Dodaj konto Google**, aby dodawać kolejne konta ze wspólnymi lokalnymi projektami i historią, sprawdzać poziomy `FREE`/`PRO`/`ULTRA` oraz limity i przełączać je przyciskiem **Przełącz i uruchom ponownie**.
- **ChatGPT i własne usługi**: W sekcji **Dostawcy i modele** (`供应商和模型`) zaloguj się do ChatGPT, użyj **Skanuj lokalnie** (`扫描本机`) do wykrycia lokalnych serwerów lub dodaj usługi (**Chat Completions**, **Responses** albo **Anthropic Messages**). Wybierz modele, przetestuj je przez **Testuj wybrane**, włącz **Fast mode** i opcjonalnie Orchestratora.
- **Routing modeli**: W sekcji **Routing modeli** (`模型调度`) niezależnie działają **automatyczne przełączanie czatu głównego** (przy 429/braku limitu/5xx, z opcjonalną rotacją kont ChatGPT, łańcuchami per model i przerwą) oraz **oszczędne trasowanie podzadań** (podagenci badawczy tylko do odczytu i tytuły/streszczenia w tle, z osobnym poziomem myślenia i automatycznym powrotem do modelu źródłowego).
- **Prywatność i porządek**: Każdy dostawca ma niezależny przełącznik — wyłączenie zachowuje zapisane klucze i wybrane modele. **Ukryj dane kont** (`隐私打码`) maskuje ścieżki, konta, adresy URL, adresy IP i dzienniki w całej aplikacji.

<p align="center">
  <a href="../images/google-accounts.webp"><img src="../images/google-accounts.webp" width="49%" alt="Zapisane konta Google z odznakami ULTRA, PRO i FREE oraz pierścieniami limitów według grup modeli"></a>
  <a href="../images/providers.webp"><img src="../images/providers.webp" width="49%" alt="Przełączniki dostawców i wybór modeli bezpośrednio w kartach z ukrytymi danymi kont"></a>
</p>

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

Te narzędzia tylko do odczytu działają bezpośrednio w oknie `regravity.exe` bez modyfikowania Antigravity — albo natywnie wewnątrz Antigravity poprzez [Wtyczkę Regravity](#wtyczka-antigravity).

- **Zużycie sesji** podsumowuje liczbę tokenów, trafienia w pamięć podręczną, aktywność dzienną i podział na modele. Ostatnie rozmowy można filtrować według przestrzeni roboczej lub słowa kluczowego.
- **Sesje** przeszukuje lokalną historię. Czytaj Markdown, zwijaj bloki rozumowania i wywołania narzędzi, dodawaj zakładki z notatkami, eksportuj do Markdowna lub przenoś stare sesje do Kosza.
- **Test sieci** porównuje ustawienia proxy oraz regiony IPv4/IPv6. Sprawdzaj usługi AI lub dołącz serwisy streamingowe, mierz prędkość i jitter oraz kopiuj zanonimizowany raport.

<p align="center">
  <a href="../images/session-usage.webp"><img src="../images/session-usage.webp" width="49%" alt="Panel zużycia sesji z podsumowaniem tokenów, mapą cieplną aktywności i dziennym trendem"></a>
  <a href="../images/sessions-archive.webp"><img src="../images/sessions-archive.webp" width="49%" alt="Lokalne archiwum sesji w trybie ciemnym z zakładkami, blokiem rozumowania i przełącznikiem wywołań narzędzi"></a>
</p>

<p align="center">
  <a href="../images/network-check.webp"><img src="../images/network-check.webp" width="58%" alt="Test sieci z zamaskowanym proxy i regionami wyjścia IPv4/IPv6, testem prędkości oraz dostępnością usług AI"></a>
</p>

## Wtyczka Antigravity

Na systemach **Windows, macOS i Linux** (**Antigravity 2.39+** z **Node.js 22.5+**) samodzielna wtyczka z [`plugins/regravity`](../../plugins/regravity/README.md) uruchamia się z lewego paska bocznego lub panelu bocznego (`+`) Antigravity bez ingerencji w `app.asar`:

- **4 karty i narzędzia Agenta**: Przeglądaj lokalne **Sesje** (notatki w zakładkach, dołączanie pigułki przekazania do czatu, eksport `.md` do `~/Downloads`), sprawdzaj **Zużycie i kondycję cache**, uruchamiaj **Test sieci i prędkości Cloudflare** albo poproś Agenta bezpośrednio na czacie (`~115 tokenów` w spoczynku).
- **Natychmiastowe hooki**: Przełączaj **Wsparcie pamięci po kompresji** (domyślnie WŁ.), **Powiadomienie po długim zadaniu** oraz **Potwierdzenie niebezpiecznych poleceń / wrażliwych plików** bez restartu (`0 ms` narzutu po wyłączeniu).

**Instalacja lub aktualizacja jednym kliknięciem przez Agenta (wklej polecenie do czatu Antigravity):**

```text
Zainstaluj (lub zaktualizuj) wtyczkę Regravity: sprawdź, czy zainstalowany jest Node.js 22.5+, pobierz wyłącznie katalog plugins/regravity z https://github.com/wadewu-ml/regravity do mojego globalnego folderu wtyczek Antigravity (~/.gemini/config/plugins/regravity w macOS/Linux, %USERPROFILE%\.gemini\config\plugins\regravity w Windows), usuń pliki tymczasowe i nie edytuj ręcznie ~/.gemini/config/config.json. Potwierdź gotowość wtyczki oraz serwera regravity_studio i podaj link [Regravity](customization://regravity).
```

Szczegóły i porównanie z `regravity.exe` znajdziesz w **[Przewodniku po wtyczce Regravity](../../plugins/regravity/README.md)**.

## Aktualizacje i przywracanie

- **Aktualizacja**: otwórz **Ustawienia**, gdy pojawi się niebieska kropka, albo zastąp plik wykonywalny. Po aktualizacji klienta lub narzędzia uruchom ponownie Regravity i kliknij **Zastosuj ponownie**. Otwarcie okna ustawień odświeża również włączone wsparcie pamięci po kompresji.
- **Przywracanie**: zapisz pracę, zamknij Antigravity i wybierz **Ustawienia → Przywróć oryginał**. Zachowaj plik `resources/app.asar.clean-backup`. Aby usunąć wsparcie pamięci po kompresji, wyłącz je osobno w sekcji **Funkcje**.

## PowerShell

Zamiast `en` możesz podać dowolny kod języka z polecenia `.\regravity.exe locales`.

| Zadanie | Polecenie |
| --- | --- |
| Lista kodów języków | `.\regravity.exe locales` |
| Zastosuj język polski | `.\regravity.exe apply --locale pl` |
| Statystyki / suwak / pasek stanu | `.\regravity.exe apply --locale en --session-metrics --effort-slider --floating-hud` |
| Włącz / wyłącz dostawców | `.\regravity.exe apply --locale en --account-models` / `.\regravity.exe apply --locale en --account-models=false` |
| Wsparcie pamięci po kompresji | `.\regravity.exe rehydrate --enable` / `.\regravity.exe rehydrate --disable` |
| Stan / diagnostyka / przywracanie | `.\regravity.exe status` / `doctor` / `restore` |

- **Kompilacja ze źródeł** (Windows, PowerShell 7, Go 1.26.3+, Wails v2 CLI): `.\build.ps1 -Target gui` → `build/bin/regravity.exe`.

## Rozwiązywanie problemów

- **Brak WebView2 przy uruchomieniu** — Zainstaluj [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/en-us/microsoft-edge/webview2/#download) i ponownie uruchom `regravity.exe`.

---

## Wyłączenie odpowiedzialności

1. To nieoficjalny projekt rozwijany przez społeczność; nie jest powiązany z Google ani Antigravity, ani przez nie wspierany lub autoryzowany.
2. Google Antigravity oraz powiązane znaki towarowe należą do ich odpowiednich właścicieli.
3. Narzędzie jest udostępniane do użytku osobistego i edukacyjnego. Korzystając z niego, należy przestrzegać warunków korzystania z odpowiedniego oprogramowania.

[Licencja MIT](../../LICENSE) · [Autorzy tłumaczeń i licencje](../../assets/patches/TRANSLATION-NOTICES.txt)
