<div align="center">
  <h1><img src="../images/regravity.svg" width="100%" alt="Regravity · Google Antigravity"></h1>
  <p><strong>Wechseln Sie in Google Antigravity das Modell, setzen Sie Aufgaben aus anderen Tools fort und übernehmen Sie wichtige Entscheidungen in neue Chats.</strong></p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Windows_x64-087F68?style=for-the-badge" alt="Aktuelles Regravity für Windows x64 herunterladen"></a>
    <a href="#antigravity-plugin"><img src="https://img.shields.io/badge/Plugin-Zero--Patch_(Win%2FmacOS%2FLinux)-1E66F5?style=for-the-badge" alt="Cross-platform zero-patch Antigravity plugin"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-26344D?style=for-the-badge&logo=github" alt="GitHub-Versionen"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.42.0_tested-26344D?style=for-the-badge" alt="Getestet mit Antigravity App 2.42.0">
    <a href="../../LICENSE"><img src="https://img.shields.io/badge/License-MIT-26344D?style=for-the-badge" alt="MIT-Lizenz"></a>
  </p>
  <p>
    <sub>
      <a href="./README.zh-CN.md">简体中文</a> · <a href="../../README.md">English</a> · <a href="./README.zh-Hant.md">繁體中文</a> · <a href="./README.ja.md">日本語</a> · <a href="./README.ko.md">한국어</a> · <strong>Deutsch</strong> · <a href="./README.es.md">Español</a> · <a href="./README.fr.md">Français</a> · <a href="./README.pt-BR.md">Português (Brasil)</a> · <a href="./README.ru.md">Русский</a> · <a href="./README.tr.md">Türkçe</a> · <a href="./README.vi.md">Tiếng Việt</a> · <a href="./README.it.md">Italiano</a> · <a href="./README.ar.md">العربية</a> · <a href="./README.id.md">Bahasa Indonesia</a> · <a href="./README.pl.md">Polski</a> · <a href="./README.cs.md">Čeština</a> · <a href="./README.hu.md">Magyar</a> · <a href="./README.bg.md">Български</a>
    </sub>
  </p>
</div>

[Schnellstart](#schnellstart) · [Chat-Funktionen](#chat-funktionen) · [Modelle](#konten-und-modelle) · [Sitzungen](#sitzungen-und-netzwerk) · [Plugin](#antigravity-plugin) · [Wiederherstellen](#aktualisieren-und-wiederherstellen)

<table>
  <tr>
    <td width="45%" align="center" valign="top">
      <strong><a href="#konten-und-modelle">Gemini, ChatGPT oder Claude wählen</a></strong><br>
      <sub>Windows · regravity.exe</sub><br>
      <a href="../images/chat-model-menu.webp"><img src="../images/chat-model-menu.webp" width="100%" alt="Modellauswahl im Chat und Regler für Denkaufwand"></a>
    </td>
    <td width="55%" align="center" valign="top">
      <strong><a href="#antigravity-plugin">Codex-Zusammenfassung in einen neuen Chat kopieren</a></strong><br>
      <sub>Plugin · Windows / macOS / Linux</sub><br>
      <a href="../images/handoff-en.webp"><img src="../images/handoff-en.webp" width="100%" alt="Codex-Zusammenfassung in einen neuen Chat kopieren"></a><br>
      <strong><a href="#chat-funktionen">Neuen Chat nur mit angehefteten Inhalten starten</a></strong><br>
      <sub>Windows · regravity.exe</sub><br>
      <a href="../images/message-pins.webp"><img src="../images/message-pins.webp" width="100%" alt="Chat-Nachrichten-Pins-Popover mit Immer/Nächste 1x-Injektion, eigenem Pin und Neuem Chat mit Pins"></a>
    </td>
  </tr>
</table>

## Schnellstart

Regravity gibt es in zwei Formen, die einzeln oder zusammen funktionieren:
- **[Antigravity-Plugin](#antigravity-plugin) (Windows / macOS / Linux, Antigravity 2.39+)** — läuft direkt in Antigravity, ohne den Client zu patchen, und bleibt nach Updates erhalten.
- **`regravity.exe` (Windows x64)** — portables Einstellungsfenster für UI-Übersetzungen, Chat-Overlays, Google-Kontowechsel, externe Modelle sowie integrierte Sitzungs- und Netzwerkwerkzeuge. Nach dem Übernehmen kann es geschlossen werden.

[regravity.exe herunterladen](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe) und direkt starten (19 Sprachen für das Einstellungsfenster stehen unten links bereit):

1. **Installationsordner bestätigen.** Wählen Sie bei einem benutzerdefinierten Pfad über **Standort ändern** den Ordner mit `Antigravity.exe`.
2. **Sprache und Funktionen wählen.** Legen Sie unter **Sprache** die gewünschte Übersetzung fest (oder behalten Sie Englisch) und aktivieren Sie unter **Funktionen** die gewünschten Optionen. Übersetzt wird nur die Oberfläche — Eingaben und Chatverläufe bleiben unberührt.
3. **Antigravity beenden und anwenden.** Speichern Sie Ihre Arbeit, beenden Sie Antigravity vollständig und klicken Sie auf **Änderungen übernehmen**. Sobald Antigravity neu startet, können Sie Regravity schließen.

> [!WARNING]
> Falls Antigravity beim Schließen in den Infobereich minimiert wird, beenden Sie es dort zuerst. **Beenden erzwingen und erneut versuchen** kann laufende Sitzungen unterbrechen und ungespeicherte Änderungen verwerfen.

<p align="center">
  <a href="../images/language-settings.webp"><img src="../images/language-settings.webp" width="63%" alt="Regravity-Einstellungsfenster mit Antigravity v2.42.0, Seitenleisten-Navigation und ausgewähltem vereinfachtem Chinesisch"></a>
  <a href="../images/session-quota-before-first-call.webp"><img src="../images/session-quota-before-first-call.webp" width="35%" alt="Sitzungsmetrik- und Modellkontingent-Panel über dem Ring neben der Modellauswahl"></a>
</p>

<p align="center"><sub>Einrichtung unter Antigravity 2.42.0 · Sitzungsmetriken und Modellkontingente</sub></p>

## Chat-Funktionen

| Funktion | Beschreibung |
| --- | --- |
| **Sitzungsmetriken** | Zeigt beim Überfahren des Rings neben der Modellauswahl 5-Stunden- und Wochenkontingente, Rücksetzzeiten, Kontextnutzung, Geschwindigkeit und Cache-Treffer. |
| **Regler für Denkaufwand** | Stellt unterstützte Denkstufen direkt in der Modellauswahl ein. |
| **Schwebende Statusleiste** | Zeigt Hintergrundaufgaben und offene Bestätigungen in einer kompakten Leiste im Vordergrund; ein Klick auf eine Zeile springt direkt zurück. |
| **Chat-Nachrichten-Pins** | Nachrichten, markierte Auszüge oder eigene Pins an der Sprungleiste anheften und exakt anspringen; im Pin-Panel einmal auf die Injektions-Schaltfläche für die nächste Runde und erneut für jede Runde klicken, oder neuen Chat nur mit Pins starten. |
| **Komprimierungs-Gedächtnisstütze** | Stellt nach der Komprimierung langer Chats im nächsten Schritt automatisch aktuelle Ziele, aktive Schritte, gepinnte Regeln und Arbeitsbereichs-Kontext wieder her. |
| **Sicherheitsleitplanken** | Fragt vor destruktiven Terminalbefehlen oder dem Zugriff auf sensible Dateien wie `.env` und private Schlüssel nach einer Bestätigung. |

Die ersten vier Funktionen werden gemeinsam über **Änderungen übernehmen** aktiviert. **Komprimierungs-Gedächtnisstütze** und **Sicherheitsleitplanken** wirken sofort ohne Neustart und verhindern doppelte Ausführungen automatisch, wenn zusätzlich das Antigravity-Plugin aktiv ist.

<a href="../images/floating-hud.webp"><img src="../images/floating-hud.webp" width="100%" alt="Schwebende Statusleiste im hellen Modus mit eingeklappter Mini-Pille und im dunklen Modus mit geöffneter Einstellungsleiste"></a>

## Konten und Modelle

> [!IMPORTANT]
> Gepatchte Client-Funktionen (Übersetzungen, Chat-Overlays, Kontowechsel und externe Modelle) setzen einen verifizierten Windows-Build voraus — derzeit **Antigravity 2.42.0**. Wenn Sie darauf angewiesen sind, warten Sie vor einem Antigravity-Update auf das passende Regravity-Release. Schreibgeschützte Ansichten und das Plugin laufen über Updates hinweg weiter.

- **Google-Konten**: Melden Sie sich in Antigravity an und klicken Sie unter **Google-Konten** (`Google 账号`) auf **Aktuelles Konto speichern**. Fügen Sie weitere Konten hinzu, um Kontingente nebeneinander zu vergleichen und per **Wechseln und neu starten** zu wechseln, während lokale Projekte und Verläufe erhalten bleiben.
- **ChatGPT & eigene Dienste**: Melden Sie sich unter **Anbieter und Modelle** (`供应商和模型`) bei ChatGPT an, scannen Sie lokale Modell-Gateways oder fügen Sie OpenAI- und Anthropic-kompatible Endpunkte hinzu. Modelle lassen sich direkt auswählen und testen; für unterstützte ChatGPT-Modelle gibt es zudem den **Fast-Modus** sowie optional die Orchestrator-Ausführung.
- **Modell-Routing**: Richten Sie unter **Modell-Routing** (`模型调度`) den **Hauptchat-Auto-Fallback** ein, der bei Rate-Limits oder Fehlern automatisch auf Ersatzmodelle wechselt, sowie das **sparsame Unteraufgaben-Routing**, das schreibgeschützte Recherche und Hintergrund-Titel/-Zusammenfassungen an leichtere Modelle delegiert, ohne den Hauptchat zu stören.
- **Schalter & Datenschutz**: Jeder Anbieter lässt sich deaktivieren, ohne Schlüssel oder Modellauswahl zu verlieren. **Kontodaten ausblenden** (`隐私打码`) schwärzt Pfade, Konten, Adressen und Protokolle vor Screenshots.

<p align="center">
  <a href="../images/google-accounts.webp"><img src="../images/google-accounts.webp" width="49%" alt="Gespeicherte Google-Konten mit ULTRA-, PRO- und FREE-Abzeichen sowie gruppierten Kontingentringen"></a>
  <a href="../images/providers.webp"><img src="../images/providers.webp" width="49%" alt="Anbieterschalter und direkte Modellauswahl mit ausgeblendeten Kontodaten"></a>
</p>

<p align="center">
  <a href="../images/model-routing.webp"><img src="../images/model-routing.webp" width="64%" alt="Modell-Routing mit Auto-Fallback-Kette, Subtask-Routing und Live-Aktivität"></a>
</p>

<p align="center"><sub>Modell-Routing: Auto-Fallback & Subtask-Routing (sofort aktiv, ohne Neustart)</sub></p>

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

Diese Werkzeuge arbeiten schreibgeschützt direkt in `regravity.exe`, ohne Antigravity zu patchen — oder direkt in Antigravity über das Plugin unten.

- **Sitzungsverbrauch**: Zeigt Token-Summen, Cache-Trefferquote, geschätzte API-Kosten, tägliche Aktivität, Aufschlüsselung nach Modell und Arbeitsbereich sowie Hinweise zur Cache-Gesundheit.
- **Sitzungen & Lokale Notizen**: Lokale Gespräche durchsuchen, Treffer anspringen, Denk-/Tool-Blöcke umschalten, Markdown exportieren oder alte Sitzungen in den Papierkorb verschieben. Die eigene Unterseite **Notizen** speichert lokale Notizen (mit Zeitstempel, Sitzungs-ID/-Titel und Projekt), wandelt Pins per Klick in Notizen um und macht sie per Regravity Skill & MCP direkt für Antigravity abrufbar.
- **Netzwerkprüfung**: Prüft Proxy-/TUN-Routing und IPv4/IPv6-Ausgangsregionen, testet die Erreichbarkeit von KI-Diensten, führt bei Bedarf einen Geschwindigkeitstest aus und kopiert einen geschwärzten Diagnosebericht.

<p align="center">
  <a href="../images/sessions-archive.webp"><img src="../images/sessions-archive.webp" width="49%" alt="Lokales Sitzungsarchiv im dunklen Modus mit Lesezeichen, Denkblock und Schalter für Werkzeugaufrufe"></a>
  <a href="../images/sessions-notes.webp"><img src="../images/sessions-notes.webp" width="49%" alt="Lokale Notizen-Seite im Dunkelmodus mit Suche, Projekt-/Sitzungs-Tags, Markdown-Inhalt und Kopier-/Sprungaktionen"></a>
</p>

<p align="center">
  <a href="../images/session-usage.webp"><img src="../images/session-usage.webp" width="49%" alt="Sitzungsverbrauchs-Dashboard mit Token-Übersicht, Aktivitäts-Heatmap und Tagestrend"></a>
  <a href="../images/network-check.webp"><img src="../images/network-check.webp" width="49%" alt="Netzwerkprüfung mit maskiertem Proxy und IPv4/IPv6-Ausgangsregionen, Geschwindigkeitstest und KI-Dienststatus"></a>
</p>

## Antigravity-Plugin

Für **Windows, macOS und Linux** (**Antigravity 2.39+** und **Node.js 22.5+**) bringt [`plugins/regravity`](../../plugins/regravity/README.md) **Sitzungen & Notizen**, **Externe Sitzungen** (Codex, Claude Code, Cursor, OpenCode), **Sitzungsverbrauch**, **Netzwerkprüfung**, **Funktionen** sowie im Chat nutzbare Werkzeuge (einschließlich Lesen und Speichern von Gesprächs-Pins und Notizen) direkt in die Seitenleiste und den Zusatzbereich von Antigravity, ohne den Client zu verändern.

- **Unter Windows mit `regravity.exe`**: Aktivieren Sie **Begleit-Plugin & Skill** bei Bedarf direkt unter **Funktionen** (Opt-in; lokale Änderungen bleiben immer erhalten, automatische Updates unveränderter Dateien sind optional).
- **Eigenständig / macOS / Linux**: Laden Sie `regravity-plugin-v<version>.zip` aus den [GitHub Releases](https://github.com/wadewu-ml/regravity/releases) herunter und entpacken Sie es in Ihren Antigravity-Plugin-Ordner, oder fügen Sie den folgenden Prompt in einen beliebigen Antigravity-Chat ein, um das Plugin automatisch zu installieren oder zu aktualisieren:

```text
Bitte installiere (oder aktualisiere) das Regravity-Plugin: Prüfe, ob Node.js 22.5+ installiert ist, lade nur das Verzeichnis plugins/regravity aus https://github.com/wadewu-ml/regravity in meinen globalen Antigravity-Plugin-Ordner (~/.gemini/config/plugins/regravity unter macOS/Linux, %USERPROFILE%\.gemini\config\plugins\regravity unter Windows), räume temporäre Dateien auf und bearbeite ~/.gemini/config/config.json nicht manuell. Bestätige anschließend, dass das Plugin und der Server regravity_studio bereit sind, und gib mir den Link [Regravity](customization://regravity).
```

Anleitungen zur manuellen Installation und einen Vergleich mit `regravity.exe` finden Sie im **[Regravity Plugin Guide](../../plugins/regravity/README.md)**.

## Aktualisieren und wiederherstellen

- **Aktualisieren**: Öffnen Sie **Einstellungen**, sobald der blaue Punkt erscheint, oder ersetzen Sie `regravity.exe`. Nach einem Antigravity-Update genügt es, Regravity erneut zu öffnen, um Ihre vorherige Sprach- und Funktionsauswahl mit einem Klick wiederherzustellen.
- **Wiederherstellen**: Speichern Sie Ihre Arbeit, beenden Sie Antigravity und wählen Sie **Einstellungen → Original wiederherstellen**. Lassen Sie `resources/app.asar.clean-backup` im Installationsordner. Sofort wirksame Hooks und das Begleit-Plugin lassen sich unter **Funktionen** unabhängig abschalten.

<details>
<summary>PowerShell-CLI, aus dem Quellcode bauen & Fehlerbehebung</summary>

Ersetzen Sie `en` durch einen beliebigen Sprachcode aus `.\regravity.exe locales`.

| Aufgabe | Befehl |
| --- | --- |
| Sprachen auflisten | `.\regravity.exe locales` |
| Deutsch anwenden | `.\regravity.exe apply --locale de` |
| Chat-Overlays anwenden | `.\regravity.exe apply --locale en --session-metrics --effort-slider --floating-hud --message-pins` |
| Modelle aktivieren / deaktivieren | `.\regravity.exe apply --locale en --account-models` / `--account-models=false` |
| Gedächtnisstütze-Hook | `.\regravity.exe rehydrate --enable` / `--disable` |
| Begleit-Plugin | `.\regravity.exe plugin --install` / `--update` / `--remove` |
| Status / Diagnose / Wiederherstellen | `.\regravity.exe status` / `doctor` / `restore` |

- **Aus dem Quellcode bauen** (Windows, PowerShell 7, Go 1.26.3+, Wails-v2-CLI): `.\build.ps1 -Target gui` → `build/bin/regravity.exe`.

- **Fehlendes WebView2 beim Start**: Installieren Sie die [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/en-us/microsoft-edge/webview2/#download) und starten Sie `regravity.exe` erneut.

</details>

---

## Haftungsausschluss

1. Dies ist ein inoffizielles, von der Community gepflegtes Projekt und steht in keiner Verbindung zu Google oder Antigravity, wird von diesen nicht unterstützt oder autorisiert.
2. Google Antigravity und zugehörige Marken gehören ihren jeweiligen Eigentümern.
3. Dieses Tool wird für den persönlichen und pädagogischen Gebrauch bereitgestellt. Bitte stellen Sie sicher, dass Sie die entsprechenden Software-Nutzungsbedingungen einhalten.

[MIT-Lizenz](../../LICENSE) · [Übersetzungsquellen und Lizenzen](../../assets/patches/TRANSLATION-NOTICES.txt)
