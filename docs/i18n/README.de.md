<div align="center">
  <h1><img src="../images/regravity.svg" width="100%" alt="Regravity · Google Antigravity · Windows x64"></h1>
  <p><em>Antigravity hebt ab; Regravity holt es zurück in deine Sprache und unter deine Kontrolle.</em></p>
  <p>Erweiterungssuite für <strong>Google Antigravity</strong>: Windows-Desktop-Tool für 18 Oberflächenübersetzungen, Kontingent-Anzeige, Denkaufwand-Regler, schwebende Statusleiste, Kontowechsel sowie externe Modelle &amp; Routing — plus ein plattformübergreifendes Zero-Patch-Plugin für Sitzungen, Verbrauch, Netzwerkcheck und Sicherheitsleitplanken.</p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Latest_(Windows_x64)-087F68?style=for-the-badge" alt="Aktuelles Regravity für Windows x64 herunterladen"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-26344D?style=for-the-badge&logo=github" alt="GitHub-Versionen"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.41.1_tested-26344D?style=for-the-badge" alt="Getestet mit Antigravity App 2.41.1">
    <a href="../../LICENSE"><img src="https://img.shields.io/badge/License-MIT-26344D?style=for-the-badge" alt="MIT-Lizenz"></a>
  </p>
  <p>
    <sub>
      <a href="./README.zh-CN.md">简体中文</a> · <a href="../../README.md">English</a> · <a href="./README.zh-Hant.md">繁體中文</a> · <a href="./README.ja.md">日本語</a> · <a href="./README.ko.md">한국어</a> · <strong>Deutsch</strong> · <a href="./README.es.md">Español</a> · <a href="./README.fr.md">Français</a> · <a href="./README.pt-BR.md">Português (Brasil)</a> · <a href="./README.ru.md">Русский</a> · <a href="./README.tr.md">Türkçe</a> · <a href="./README.vi.md">Tiếng Việt</a> · <a href="./README.it.md">Italiano</a> · <a href="./README.ar.md">العربية</a> · <a href="./README.id.md">Bahasa Indonesia</a> · <a href="./README.pl.md">Polski</a> · <a href="./README.cs.md">Čeština</a> · <a href="./README.hu.md">Magyar</a> · <a href="./README.bg.md">Български</a>
    </sub>
  </p>
</div>

[Schnellstart](#schnellstart) · [Chat-Funktionen](#chat-funktionen) · [Modelle](#konten-und-modelle) · [Sitzungen](#sitzungen-und-netzwerk) · [Plugin](#antigravity-plugin) · [Wiederherstellen](#aktualisieren-und-wiederherstellen) · [CLI](#powershell)

<p align="center">
  <a href="../images/chat-model-menu.webp"><img src="../images/chat-model-menu.webp" width="34%" alt="Modellauswahl im Chat und Regler für Denkaufwand"></a>
  <a href="../images/session-quota-before-first-call.webp"><img src="../images/session-quota-before-first-call.webp" width="36%" alt="Sitzungsmetrik- und Modellkontingent-Panel über dem Ring neben der Modellauswahl"></a>
</p>

<p align="center"><sub>Modellauswahl im Chat und Regler für Denkaufwand · Sitzungsmetriken und Modellkontingente</sub></p>

## Schnellstart

> [!TIP]
> **Zwei Nutzungsformen (einzeln oder parallel ohne Konflikte nutzbar):**
> - **`regravity.exe` Desktop-Einrichtungstool (Windows x64, unten)** — wendet Client-Erweiterungen einmalig an (18 UI-Übersetzungen, Kontingentring im Chat, Denkaufwand-Regler, schwebende Statusleiste, Google-Kontowechsel sowie externe Modelle & Routing) und enthält eigene Sitzungs- und Netzwerkansichten. Nach dem Anwenden kann `regravity.exe` geschlossen werden.
> - **[Regravity-Plugin](#antigravity-plugin) (Windows / macOS / Linux, Antigravity 2.39+)** — patchfreies Plugin direkt in der Antigravity-Seitenleiste und im Zusatzbereich (Sitzungen, Verbrauch & Cache-Diagnose, Netzwerk- & Geschwindigkeitstest, Agent-Tools, Komprimierungs-Gedächtnisstütze und Sicherheitsleitplanken); bleibt bei Client-Updates erhalten.

[regravity.exe herunterladen](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe) für **Windows x64** und direkt starten. Das Einstellungsfenster unterstützt 19 Sprachen.

1. **Ordner prüfen.** Wählen Sie bei Bedarf über **Standort ändern** den Ordner mit `Antigravity.exe`.
2. **Einrichtung wählen.** Wählen Sie unter **Sprache** eine von 18 Übersetzungen oder behalten Sie Englisch. Aktivieren Sie unter **Funktionen** die gewünschten Erweiterungen. Übersetzungen lassen Eingaben und Chatverläufe unverändert.
3. **Arbeit speichern** und Antigravity beenden. Klicken Sie auf **Änderungen übernehmen**. Sobald Antigravity neu startet, können Sie Regravity schließen.

> [!WARNING]
> Falls Antigravity im Infobereich der Taskleiste weiterläuft, beenden Sie es dort. **Beenden erzwingen und erneut versuchen** kann aktive Sitzungen unterbrechen und ungespeicherte Änderungen verwerfen.

<p align="center">
  <a href="../images/language-settings.webp"><img src="../images/language-settings.webp" width="63%" alt="Regravity-Einstellungsfenster mit Antigravity v2.40.0, Seitenleisten-Navigation und ausgewähltem vereinfachtem Chinesisch"></a>
</p>

<p align="center"><sub>Einrichtung unter Antigravity 2.40.0</sub></p>

## Chat-Funktionen

| Unter „Funktionen“ aktivieren | Verwendung im Chat |
| --- | --- |
| **Sitzungsmetriken** | Zeigen Sie auf den Ring neben der Modellauswahl für 5-Stunden- und Wochenkontingente samt Rücksetzzeiten. Nach einem Aufruf sehen Sie Kontextnutzung, Geschwindigkeit, Cache-Treffer und Latenz bis zum ersten Token. |
| **Regler für Denkaufwand** | Öffnen Sie die Modellauswahl, ziehen Sie den Regler auf eine unterstützte Stufe und lassen Sie los. |
| **Schwebende Statusleiste** | Verfolgen Sie Hintergrund-Chats, erkennen Sie Bestätigungsanfragen und springen Sie per Klick zurück. Einklappen, Deckkraft und Hinweiston lassen sich im integrierten Menü anpassen. |
| **Komprimierungs-Gedächtnisstütze** | Nach dem Komprimieren langer Unterhaltungen erhält der nächste Aufruf einmalig eine Zusammenfassung aus Anforderungen, aktiven Schritten, jüngsten Fehlern, Dateien und verfügbarem Git-Status. |

Die ersten drei Optionen patchen `app.asar` beim Klick auf **Änderungen übernehmen**. **Komprimierungs-Gedächtnisstütze** wirkt sofort ohne Neustart: Sie registriert einen globalen `PreInvocation`-Hook in `~/.gemini/config/hooks.json` (über Node.js, Python 3 oder PowerShell), filtert gängige Geheimnisse und begrenzt Zusammenfassungen auf 16 KiB (deaktiviert lassen, wenn keine Arbeitsbereichsdetails in den Modellkontext sollen). Bei paralleler Nutzung des [Regravity-Plugins](#antigravity-plugin) teilen beide denselben Status und vermeiden doppelte Einfügungen automatisch.

<a href="../images/floating-hud.webp"><img src="../images/floating-hud.webp" width="100%" alt="Schwebende Statusleiste im hellen Modus mit eingeklappter Mini-Pille und im dunklen Modus mit geöffneter Einstellungsleiste"></a>

<p align="center">
  <a href="../images/thinking-effort-high.webp"><img src="../images/thinking-effort-high.webp" width="45%" alt="Modellauswahl mit Denkaufwand auf Stufe Hoch"></a>
  <a href="../images/thinking-effort-max.webp"><img src="../images/thinking-effort-max.webp" width="45%" alt="Modellauswahl mit Denkaufwand auf Maximalstufe"></a>
</p>

<p align="center"><sub>Denkaufwand Hoch und Maximal im Vergleich</sub></p>

## Konten und Modelle

> [!IMPORTANT]
> Client-gepatchte Funktionen (UI-Übersetzung, Chat-Overlays, Google-Kontowechsel und externe Modelle) erfordern einen verifizierten Antigravity-Build (derzeit **2.41.1** unter Windows x64). Warten Sie bei Nutzung externer Modelle oder des Kontowechsels mit einem Client-Update auf eine passende Regravity-Version; patchfreie Werkzeuge (Sitzungen, Verbrauch, Netzwerkprüfung, Gedächtnisstütze und das [Regravity-Plugin](#antigravity-plugin)) laufen nach Client-Updates unverändert weiter.

- **Google-Konten**: Melden Sie sich in Antigravity an und klicken Sie unter **Google-Konten** (`Google 账号`) auf **Aktuelles Konto speichern**. Über **Google-Konto hinzufügen** binden Sie weitere Konten mit gemeinsam genutzten lokalen Projekten und Verläufen ein, prüfen `FREE`/`PRO`/`ULTRA`-Stufen samt Kontingenten und wechseln per **Wechseln und neu starten**.
- **ChatGPT & eigene Dienste**: Melden Sie sich unter **Anbieter und Modelle** (`供应商和模型`) bei ChatGPT an, erkennen Sie lokale Server per **Lokal scannen** (`扫描本机`) oder fügen Sie benutzerdefinierte Dienste hinzu (**Chat Completions**, **Responses** oder **Anthropic Messages**). Wählen Sie Modelle aus, prüfen Sie diese gesammelt über **Ausgewählte testen**, schalten Sie den **Fast-Modus** für unterstützte ChatGPT-Modelle um und aktivieren Sie optional die Orchestrator-Ausführung.
- **Modell-Routing**: Unter **Modell-Routing** (`模型调度`) arbeiten **Hauptchat-Auto-Fallback** (Wechsel bei 429/Kontingentende/5xx mit optionaler ChatGPT-Kontorotation, modellspezifischen Ketten und Abkühlzeit) und **sparsames Unteraufgaben-Routing** (schreibgeschützte Research-Subagenten und Hintergrund-Titel/-Zusammenfassungen mit eigener Denktiefe und automatischer Rückkehr zum Ursprungsmodell) unabhängig voneinander.
- **Datenschutz & Schalter**: Jeder Anbieter hat einen eigenen Schalter; beim Deaktivieren bleiben gespeicherte Schlüssel und Modellauswahlen erhalten. **Kontodaten ausblenden** (`隐私打码`) maskiert Pfade, Konten, URLs, IP-Adressen und Protokolle in der gesamten App.

<p align="center">
  <a href="../images/google-accounts.webp"><img src="../images/google-accounts.webp" width="49%" alt="Gespeicherte Google-Konten mit ULTRA-, PRO- und FREE-Abzeichen sowie gruppierten Kontingentringen"></a>
  <a href="../images/providers.webp"><img src="../images/providers.webp" width="49%" alt="Anbieterschalter und direkte Modellauswahl mit ausgeblendeten Kontodaten"></a>
</p>

<table>
  <tr>
    <td width="40%" valign="middle">
      <p align="center">
        <a href="../images/chat-fast-mode.webp"><img src="../images/chat-fast-mode.webp" width="360" alt="Fast-Modus-Hinweis für GPT-6.2 Sol: 2× Geschwindigkeit und höherer Verbrauch"></a><br>
        <sub>Fast-Modus-Hinweis für GPT-6.2 Sol: 2× Geschwindigkeit und höherer Verbrauch</sub>
      </p>
    </td>
    <td width="60%" valign="middle">
      <p align="center">
        <a href="../images/orchestrator-models.webp"><img src="../images/orchestrator-models.webp" width="570" alt="Orchestrator-Einstellungen: Gemini 4 Neon plant und GPT-6.2 Sol führt aus"></a><br>
        <sub>Orchestrator-Einstellungen: Gemini 4 Neon plant und GPT-6.2 Sol führt aus</sub>
      </p>
    </td>
  </tr>
</table>

## Sitzungen und Netzwerk

Diese schreibgeschützten Werkzeuge funktionieren ohne Patch direkt im `regravity.exe`-Fenster — oder nativ innerhalb von Antigravity über das [Regravity-Plugin](#antigravity-plugin).

- **Sitzungsverbrauch** zeigt Token-Summen, Cache-Treffer, tägliche Aktivität und Nutzung nach Modell. Letzte Gespräche lassen sich nach Arbeitsbereich oder Stichwort filtern.
- **Sitzungen** durchsucht den lokalen Verlauf. Lesen Sie Markdown, klappen Sie Denkschritte und Werkzeugaufrufe ein, speichern Sie Lesezeichen mit Notizen, exportieren Sie Markdown oder verschieben Sie alte Sitzungen in den Papierkorb.
- **Netzwerkprüfung** vergleicht Proxy-Einstellungen sowie IPv4/IPv6-Regionen, prüft KI-Dienste oder zusätzlich Streaming-Seiten, misst Bandbreite und Jitter und kopiert einen geschwärzten Bericht.

<p align="center">
  <a href="../images/session-usage.webp"><img src="../images/session-usage.webp" width="49%" alt="Sitzungsverbrauchs-Dashboard mit Token-Übersicht, Aktivitäts-Heatmap und Tagestrend"></a>
  <a href="../images/sessions-archive.webp"><img src="../images/sessions-archive.webp" width="49%" alt="Lokales Sitzungsarchiv im dunklen Modus mit Lesezeichen, Denkblock und Schalter für Werkzeugaufrufe"></a>
</p>

<p align="center">
  <a href="../images/network-check.webp"><img src="../images/network-check.webp" width="58%" alt="Netzwerkprüfung mit maskiertem Proxy und IPv4/IPv6-Ausgangsregionen, Geschwindigkeitstest und KI-Dienststatus"></a>
</p>

## Antigravity-Plugin

Unter **Windows, macOS und Linux** (**Antigravity 2.39+** mit **Node.js 22.5+**) läuft das patchfreie Plugin aus [`plugins/regravity`](../../plugins/regravity/README.md) direkt in der linken Antigravity-Seitenleiste oder im seitlichen Zusatzbereich (`+`-Menü), ohne `app.asar` zu verändern:

- **4-Tab-Arbeitsbereich & Agent-Tools**: Lokale **Sitzungen** durchsuchen (Lesezeichen-Notizen, Übergabe-Kapsel an den Chat anhängen, `.md`-Export nach `~/Downloads`), **Verbrauch & Cache-Gesundheit** prüfen, **Netzwerkprüfung & Cloudflare-Speedtest** starten oder direkt per Chat-Befehl nutzen (`~115 Tokens` Kontextbedarf).
- **Sofort wirksame Hooks**: **Komprimierungs-Gedächtnisstütze** (standardmäßig EIN), **Erinnerung nach langen Aufgaben** sowie **Bestätigung für destruktive Befehle / sensible Dateien** ohne Neustart umschalten (`0 ms` Overhead im deaktivierten Zustand).

**Ein-Klick-Installation oder -Update per Antigravity-Agent (Prompt in den Chat einfügen):**

```text
Bitte installiere (oder aktualisiere) das Regravity-Plugin: Prüfe, ob Node.js 22.5+ installiert ist, lade nur das Verzeichnis plugins/regravity aus https://github.com/wadewu-ml/regravity in meinen globalen Antigravity-Plugin-Ordner (~/.gemini/config/plugins/regravity unter macOS/Linux, %USERPROFILE%\.gemini\config\plugins\regravity unter Windows), räume temporäre Dateien auf und bearbeite ~/.gemini/config/config.json nicht manuell. Bestätige anschließend, dass das Plugin und der Server regravity_studio bereit sind, und gib mir den Link [Regravity](customization://regravity).
```

Weitere Details und den Vergleich mit `regravity.exe` finden Sie im **[Regravity Plugin Guide](../../plugins/regravity/README.md)**.

## Aktualisieren und wiederherstellen

- **Aktualisieren** Sie über **Einstellungen**, sobald der blaue Punkt erscheint, oder ersetzen Sie die ausführbare Datei. Öffnen Sie Regravity nach einem Client- oder Tool-Update und klicken Sie auf **Erneut anwenden**. Beim Öffnen des Fensters wird auch eine aktivierte Gedächtnisstütze aktualisiert.
- **Wiederherstellen**: Speichern Sie Ihre Arbeit, beenden Sie Antigravity und wählen Sie **Einstellungen → Original wiederherstellen**. Behalten Sie `resources/app.asar.clean-backup` im Installationsordner. Um die Gedächtnisstütze zu entfernen, schalten Sie diese separat unter **Funktionen** aus.

## PowerShell

Ersetzen Sie `en` bei Bedarf durch einen beliebigen Sprachcode aus `.\regravity.exe locales`.

| Aufgabe | Befehl |
| --- | --- |
| Sprachcodes auflisten | `.\regravity.exe locales` |
| Deutsch anwenden | `.\regravity.exe apply --locale de` |
| Metriken / Regler / Statusleiste | `.\regravity.exe apply --locale en --session-metrics --effort-slider --floating-hud` |
| Anbieter aktivieren / deaktivieren | `.\regravity.exe apply --locale en --account-models` / `.\regravity.exe apply --locale en --account-models=false` |
| Komprimierungs-Gedächtnisstütze | `.\regravity.exe rehydrate --enable` / `.\regravity.exe rehydrate --disable` |
| Status / Diagnose / Wiederherstellen | `.\regravity.exe status` / `doctor` / `restore` |

- **Aus dem Quellcode bauen** (Windows, PowerShell 7, Go 1.26.3+, Wails-v2-CLI): `.\build.ps1 -Target gui` → `build/bin/regravity.exe`.

## Fehlerbehebung

- **Fehlendes WebView2 beim Start** — Installieren Sie die [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/en-us/microsoft-edge/webview2/#download) und starten Sie `regravity.exe` erneut.

---

## Haftungsausschluss

1. Dies ist ein inoffizielles, von der Community gepflegtes Projekt und steht in keiner Verbindung zu Google oder Antigravity, wird von diesen nicht unterstützt oder autorisiert.
2. Google Antigravity und zugehörige Marken gehören ihren jeweiligen Eigentümern.
3. Dieses Tool wird für den persönlichen und pädagogischen Gebrauch bereitgestellt. Bitte stellen Sie sicher, dass Sie die entsprechenden Software-Nutzungsbedingungen einhalten.

[MIT-Lizenz](../../LICENSE) · [Übersetzungsquellen und Lizenzen](../../assets/patches/TRANSLATION-NOTICES.txt)
