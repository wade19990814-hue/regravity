<div align="center">
  <h1><img src="../images/regravity.svg" width="100%" alt="Regravity · Google Antigravity"></h1>
  <p><em>Antigravity hebt ab; Regravity holt es zurück in deine Sprache und unter deine Kontrolle.</em></p>
  <p><strong>Wechseln Sie in Google Antigravity das Modell, setzen Sie Arbeiten aus Codex / Claude Code / Cursor / OpenCode fort und behalten Sie wichtige Entscheidungen über Chats hinweg im Blick.</strong></p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Windows_x64-087F68?style=for-the-badge" alt="Aktuelles Regravity für Windows x64 herunterladen"></a>
    <a href="#antigravity-plugin"><img src="https://img.shields.io/badge/Plugin-Zero--Patch_(Win%2FmacOS%2FLinux)-1E66F5?style=for-the-badge" alt="Plattformübergreifendes Zero-Patch-Antigravity-Plugin"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-26344D?style=for-the-badge&logo=github" alt="GitHub-Versionen"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.43.0_tested-26344D?style=for-the-badge" alt="Getestet mit Antigravity App 2.43.0">
    <a href="../../LICENSE"><img src="https://img.shields.io/badge/License-MIT-26344D?style=for-the-badge" alt="MIT-Lizenz"></a>
  </p>
  <p>
    <sub>
      <a href="./README.zh-CN.md">简体中文</a> · <a href="../../README.md">English</a> · <a href="./README.zh-Hant.md">繁體中文</a> · <a href="./README.ja.md">日本語</a> · <a href="./README.ko.md">한국어</a> · <strong>Deutsch</strong> · <a href="./README.es.md">Español</a> · <a href="./README.fr.md">Français</a> · <a href="./README.pt-BR.md">Português (Brasil)</a> · <a href="./README.ru.md">Русский</a> · <a href="./README.tr.md">Türkçe</a> · <a href="./README.vi.md">Tiếng Việt</a> · <a href="./README.it.md">Italiano</a> · <a href="./README.ar.md">العربية</a> · <a href="./README.id.md">Bahasa Indonesia</a> · <a href="./README.pl.md">Polski</a> · <a href="./README.cs.md">Čeština</a> · <a href="./README.hu.md">Magyar</a> · <a href="./README.bg.md">Български</a>
    </sub>
  </p>
</div>

[Schnellstart](#schnellstart) · [Chat-Funktionen](#chat-funktionen) · [Konten & Modelle](#konten-und-modelle) · [Sitzungen & Notizen](#sitzungen-und-netzwerk) · [Plugin](#antigravity-plugin) · [Wiederherstellen](#aktualisieren-und-wiederherstellen)

<table>
  <tr>
    <td width="45%" align="center" valign="top">
      <strong><a href="#konten-und-modelle">Gemini, ChatGPT oder Claude wählen</a></strong><br>
      <sub>Windows · regravity.exe</sub><br>
      <a href="../images/chat-model-menu.webp"><img src="../images/chat-model-menu.webp" width="100%" alt="Modellauswahl im Chat und Regler für Denkaufwand"></a>
    </td>
    <td width="55%" align="center" valign="top">
      <strong><a href="#antigravity-plugin">Eine Codex-Sitzung in Antigravity fortsetzen</a></strong><br>
      <sub>Plugin · Windows / macOS / Linux</sub><br>
      <a href="../images/handoff-en.webp"><img src="../images/handoff-en.webp" width="100%" alt="Eine Codex-Sitzung mit Übergabe-Zusammenfassung in Antigravity fortsetzen"></a><br>
      <strong><a href="#chat-funktionen">Neuen Chat nur mit angehefteten Inhalten starten</a></strong><br>
      <sub>Windows · regravity.exe</sub><br>
      <a href="../images/message-pins.webp"><img src="../images/message-pins.webp" width="100%" alt="Chat-Nachrichten-Pins-Popover mit Immer/Nächste 1x-Injektion, eigenem Pin und Neuem Chat mit Pins"></a>
    </td>
  </tr>
</table>

## Schnellstart

Wählen Sie das passende Setup für Ihre Plattform — beide teilen sich dieselben lokalen Pins und Notizen und arbeiten unter Windows reibungslos zusammen:

| Setup | Plattform | Ideal für |
| --- | --- | --- |
| **[Zero-Patch-Plugin](#antigravity-plugin)** | Windows / macOS / Linux (`Antigravity 2.39+`) | Sitzungen aus Codex / Claude Code / Cursor / OpenCode fortsetzen, lokale Sitzungen & Notizen durchsuchen, Nutzungsanalysen, Netzwerkprüfungen, Gedächtnisstütze- & Sicherheits-Hooks sowie Chat-Werkzeuge — übersteht Updates ganz ohne Client-Patch. |
| **[Windows-App (`regravity.exe`)](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe)** | Windows x64 (`Antigravity 2.43.0`) | 18 UI-Übersetzungen, Kontingentring, Denkaufwand-Regler, Chat-Nachrichten-Pins, schwebende Statusleiste, Wechsel mehrerer Google-Konten, ChatGPT/eigene Anbieter und Live-Modell-Routing. |
| **App + Begleit-Plugin** *(Empfohlen unter Windows)* | Windows x64 | Alle Windows-Desktop-Funktionen plus direkter Skill- und MCP-Zugriff auf Ihre Pins und Notizen im Chat — mit automatischer Hook-Deduplizierung. |

**Unter Windows (`regravity.exe`)**: [regravity.exe herunterladen](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe) und direkt starten:

1. **Installationsordner prüfen.** Liegt Antigravity in einem benutzerdefinierten Pfad, klicken Sie auf **Standort ändern**.
2. Öffnen Sie **Funktionen**. **Alle aktivieren** gilt nur für **Modelle und Sitzungen**. Wählen Sie unter **Oberfläche** einen Mauszeiger oder behalten Sie den Systemstandard bei. Wählen Sie unter **Erweiterte Übersetzung** eine Sprache. Für die 15 integrierten Sprachen ergänzt Regravity fehlende Texte, Menüs, Infobereich und Systemdialoge und verbessert Formulierungen, solange Antigravity dieselbe Sprache verwendet. Für `ar`, `bg`, `hu` lassen Sie Antigravity auf **English**. Die eingeblendeten Bedienelemente folgen auch ohne Übersetzung der aktuellen Sprache. Eingaben und Chatverlauf bleiben unverändert.
3. Beenden Sie Antigravity auch im Infobereich und klicken Sie auf **Übernehmen und neu starten**. Nach dem Neustart können Sie Regravity schließen. Einstellungen unter **Wirkt sofort** benötigen keinen Neustart.

**Arbeit aus einem anderen Coding-Tool fortsetzen (alle Plattformen)**: Installieren Sie das [Zero-Patch-Plugin](#antigravity-plugin), aktivieren Sie **Externe Sitzungen** unter **Funktionen** und öffnen Sie **Extern**, um lokale Codex-, Claude-Code-, Cursor- oder OpenCode-Sitzungen schreibgeschützt zu durchsuchen. Klicken Sie auf **An Chat anhängen** (oder öffnen Sie **`•••`** für **Zum Fortsetzen kopieren** / **Neuer Chat** / **Exportieren**; Hosts ohne Anhang-Funktion zeigen **Zum Fortsetzen kopieren** direkt an), um eine kompakte Übergabe-Zusammenfassung in Antigravity zu übernehmen.

<p align="center">
  <a href="../images/language-settings.webp"><img src="../images/language-settings.webp" width="63%" alt="Regravity · Antigravity 2.43.0 · Funktionen nach Neustartbedarf, erweiterte Übersetzung und Mauszeiger"></a>
  <a href="../images/session-quota-before-first-call.webp"><img src="../images/session-quota-before-first-call.webp" width="35%" alt="Sitzungsmetrik- und Modellkontingent-Panel über dem Ring neben der Modellauswahl"></a>
</p>

<p align="center"><sub>Einrichtung unter Antigravity 2.43.0 · Sitzungsmetriken &amp; Modellkontingentring</sub></p>

## Chat-Funktionen

Behalten Sie Kontingente, Denkaufwand, wichtige Entscheidungen und Hintergrundaufgaben direkt beim Chatten im Griff. Aktivieren Sie diese Optionen unter **Funktionen** in `regravity.exe`:

| Funktion | Anwendung |
| --- | --- |
| **Sitzungsmetriken** | Fahren Sie mit der Maus über den Ring neben der Modellauswahl, um 5-Stunden-/Wochenkontingente, Rücksetzzeiten, Kontextnutzung, Geschwindigkeit und Cache-Treffer zu prüfen. |
| **Regler für Denkaufwand** | Öffnen Sie die Modellauswahl und ziehen Sie den Regler, um unterstützte Denkstufen direkt umzuschalten. |
| **Chat-Nachrichten-Pins** | Klicken Sie auf das Pin-Symbol einer Nachricht (oder markieren Sie einen Textauszug), um sie an die linke Sprungleiste zu heften; öffnen Sie das Pin-Panel, um exakt zum Absatz zu springen, klicken Sie auf `+` für einen eigenen Pin, einmal auf **Injizieren** für **Nächste 1×** oder erneut für **Immer**, oder auf **Neuer Chat mit Pins**, um nur Ihre Pins mitzunehmen. |
| **Schwebende Statusleiste** | Lassen Sie eine kompakte Leiste beim Arbeiten in anderen Fenstern stets im Vordergrund sichtbar; ein Klick auf eine Aufgabe oder ausstehende Bestätigung springt direkt in den jeweiligen Chat zurück. |
| **Komprimierungs-Gedächtnisstütze** | Wirkt sofort ohne Neustart: Stellt nach dem Komprimieren eines langen Chats im nächsten Schritt automatisch aktuelle Ziele, aktive Schritte und gepinnte Regeln wieder her. |
| **Sicherheitsleitplanken** | Wirkt sofort ohne Neustart: Fragt vor destruktiven Terminalbefehlen oder dem Zugriff auf `.env` / private Schlüssel nach einer Bestätigung. |

<a href="../images/floating-hud.webp"><img src="../images/floating-hud.webp" width="100%" alt="Schwebende Statusleiste im hellen Modus mit eingeklappter Mini-Pille und im dunklen Modus mit geöffneter Einstellungsleiste"></a>

## Konten und Modelle

Verwalten Sie mehrere Google-Konten, binden Sie ChatGPT-Abos oder OpenAI-/Anthropic-kompatible APIs an und richten Sie automatisches Failover oder sparsames Routing an einem Ort ein.

> [!IMPORTANT]
> Gepatchte Client-Funktionen (Übersetzungen, Chat-Overlays, Kontowechsel und externe Modelle) setzen einen verifizierten Windows-Build voraus — derzeit **Antigravity 2.43.0**. Schreibgeschützte Ansichten und das Plugin laufen über Client-Updates hinweg weiter.

- **Google-Konten**: Melden Sie sich in Antigravity an und klicken Sie unter **Google-Konten** auf **Aktuelles Konto speichern**. Speichern Sie mehrere Konten, um Live-Kontingente nebeneinander zu vergleichen und mit **Wechseln und neu starten** umzuschalten, ohne lokale Projekte oder Verläufe zu verlieren.
- **ChatGPT & eigene Dienste**: Melden Sie sich unter **Anbieter und Modelle** bei ChatGPT an, scannen Sie lokale Modell-Gateways oder fügen Sie OpenAI-/Anthropic-kompatible Endpunkte hinzu. Wählen Sie Modelle direkt aus, testen Sie Verbindungen, aktivieren Sie den **Fast-Modus** und optional die Orchestrator-Ausführung.
- **Modell-Routing**: Aktivieren Sie unter **Modell-Routing** den **Hauptchat-Auto-Fallback**, um bei Rate-Limits oder Fehlern automatisch auf Ersatzmodelle zu wechseln, sowie das **sparsame Unteraufgaben-Routing**, das schreibgeschützte Recherche oder Titel/Zusammenfassungen an leichtere Modelle sendet. Änderungen greifen sofort ohne Neustart von Antigravity.
- **Datenschutzmaske**: Schalten Sie vor Screenshots unten links **Kontodaten ausblenden** ein, um Pfade, Konten, Dienstadressen und Protokolle zu schwärzen.

<p align="center">
  <a href="../images/google-accounts.webp"><img src="../images/google-accounts.webp" width="49%" alt="Gespeicherte Google-Konten mit ULTRA-, PRO- und FREE-Abzeichen sowie gruppierten Kontingentringen"></a>
  <a href="../images/providers.webp"><img src="../images/providers.webp" width="49%" alt="Anbieterschalter und direkte Modellauswahl mit ausgeblendeten Kontodaten"></a>
</p>

<p align="center">
  <a href="../images/model-routing.webp"><img src="../images/model-routing.webp" width="64%" alt="Modell-Routing mit Auto-Fallback-Kette, Subtask-Routing und Live-Aktivität"></a>
</p>

<p align="center"><sub>Modell-Routing: Hauptchat-Auto-Fallback &amp; sparsames Unteraufgaben-Routing (sofort aktiv, ohne Neustart)</sub></p>

<details>
<summary>Screenshots: Fast-Modus &amp; Orchestrator-Modellauswahl</summary>

<table>
  <tr>
    <td width="40%" valign="middle">
      <p align="center">
        <a href="../images/chat-fast-mode.webp"><img src="../images/chat-fast-mode.webp" width="360" alt="Fast-Modus-Hinweis für GPT-6.2 Sol: 2× Geschwindigkeit und höherer Verbrauch"></a><br>
        <sub>Fast-Modus-Hinweis für GPT-6.2 Sol</sub>
      </p>
    </td>
    <td width="60%" valign="middle">
      <p align="center">
        <a href="../images/orchestrator-models.webp"><img src="../images/orchestrator-models.webp" width="570" alt="Orchestrator-Einstellungen: Gemini 4 Neon plant und GPT-6.2 Sol führt aus"></a><br>
        <sub>Orchestrator: Gemini 4 Neon plant, GPT-6.2 Sol führt aus</sub>
      </p>
    </td>
  </tr>
</table>

</details>

## Sitzungen und Netzwerk

Diese Werkzeuge funktionieren ohne Patch für Antigravity — in `regravity.exe` oder direkt in Antigravity über das Plugin unten.

- **Sitzungen**: Durchsuchen Sie lokale Gespräche im Volltext, blenden Sie Denk- und Werkzeugblöcke ein oder aus, kopieren Sie Übergabe-Zusammenfassungen, exportieren Sie Markdown oder verschieben Sie alte Sitzungen sicher in den Papierkorb des Betriebssystems.
- **Lokale Notizen**: Wechseln Sie zur Unterseite **Notizen**, um wiederverwendbare Markdown-Notizen (mit Zeitstempel, Quellsitzung und Projekt) zu erstellen, zu durchsuchen, zu bearbeiten und zu kopieren, jeden Pin per Klick in eine Notiz umzuwandeln (**Als Notiz speichern**) und Antigravity über den Regravity Skill im Chat Notizen lesen oder speichern zu lassen.
- **Sitzungsverbrauch**: Prüfen Sie Token-Summen, Cache-Trefferquote, geschätzte API-Kosten, tägliche Aktivitäts-Heatmap, Aufschlüsselung nach Modell/Arbeitsbereich sowie Hinweise zur Cache-Gesundheit.
- **Netzwerkprüfung**: Prüfen Sie das Proxy-/TUN-Routing, die **IPv4-/IPv6**-Ausgangsdaten (Region, Anbieter, ASN) und die Erreichbarkeit von Antigravity und KI-Diensten. Vergleichen Sie die Ausgangsadressen für ChatGPT, Claude und Cloudflare, prüfen Sie bei Bedarf **UDP/STUN und vorgelagertes DNS/ECS** auf Lecks, messen Sie die Bandbreite und kopieren Sie einen bereinigten Bericht. Bei expliziter Proxy-Angabe entfallen die Tests für System-DNS und UDP. Der optionale IPv4-STUN-Test kann Ihre öffentliche IP-Adresse offenlegen und prüft WebRTC im Browser nicht. Bleibt eine Antwort aus, ist das Ergebnis offen.

<p align="center">
  <a href="../images/sessions-archive.webp"><img src="../images/sessions-archive.webp" width="49%" alt="Lokales Sitzungsarchiv im dunklen Modus mit Lesezeichen, Notizen-Tab, Denkblock und Schalter für Werkzeugaufrufe"></a>
  <a href="../images/sessions-notes.webp"><img src="../images/sessions-notes.webp" width="49%" alt="Lokale Notizen-Seite im Dunkelmodus mit Suche, Projekt-/Sitzungs-Tags, Markdown-Inhalt und Kopier-/Sprungaktionen"></a>
</p>

<p align="center"><sub>Sitzungsarchiv &amp; eigenständige lokale Notizen (Pin-zu-Notiz mit einem Klick &amp; per Skill abrufbar)</sub></p>

<p align="center">
  <a href="../images/session-usage.webp"><img src="../images/session-usage.webp" width="49%" alt="Tokenübersicht, Tagesverlauf und Verbrauch je Modell"></a>
  <a href="../images/network-check.webp"><img src="../images/network-check.webp" width="49%" alt="Netzwerkprüfung mit maskiertem Proxy und IPv4/IPv6-Ausgangsregionen, Geschwindigkeitstest und KI-Dienststatus"></a>
</p>

<p align="center"><sub>Sitzungsverbrauchsanalyse · Netzwerkprüfung &amp; Geschwindigkeitstest</sub></p>

## Antigravity-Plugin

- **Unter Windows mit `regravity.exe`**: Diese **Skill- + MCP-Brücke** ermöglicht es Antigravity, Ihre **Gesprächs-Pins** (auch nicht injizierte Pins) und **lokalen Notizen** direkt im Chat zu durchsuchen, zu lesen und zu aktualisieren. Aktivieren Sie **Regravity Begleit-Plugin (Skill + MCP)** unter **Funktionen** (oder klicken Sie unter **Sitzungen → Notizen** auf **Skill & MCP installieren**). Unveränderte Plugin-Dateien bleiben bei Regravity-Updates automatisch synchron, während lokale Anpassungen erhalten bleiben, bis Sie sie bewusst überschreiben (mit Sicherung im Papierkorb).
- **Unter macOS / Linux / Zero-Patch-Setups** (**Antigravity 2.39+** und **Node.js 22.5+**): [`plugins/regravity`](../../plugins/regravity/README.md) läuft eigenständig als vollständige Zero-Patch-Edition (Seitenleiste mit 5 Tabs + Hintergrund-Hooks + Skill/MCP). Laden Sie `regravity-plugin-v<version>.zip` aus den [GitHub Releases](https://github.com/wadewu-ml/regravity/releases) herunter und entpacken Sie es in Ihren Antigravity-Plugin-Ordner, oder fügen Sie den folgenden Prompt in einen beliebigen Antigravity-Chat ein, um das Plugin automatisch zu installieren oder zu aktualisieren:

```text
Bitte installiere (oder aktualisiere) das Regravity-Plugin: Prüfe, ob Node.js 22.5+ installiert ist, lade nur das Verzeichnis plugins/regravity aus https://github.com/wadewu-ml/regravity in meinen globalen Antigravity-Plugin-Ordner (~/.gemini/config/plugins/regravity unter macOS/Linux, %USERPROFILE%\.gemini\config\plugins\regravity unter Windows), räume temporäre Dateien auf und bearbeite ~/.gemini/config/config.json nicht manuell. Bestätige anschließend, dass das Plugin und der Server regravity_studio bereit sind, und gib mir den Link [Regravity](customization://regravity).
```

Nach der Aktivierung können Sie Antigravity direkt im Chat fragen: *„Durchsuche meine lokalen Notizen nach dem Auth-Design“*, *„Speichere diese Entscheidung als lokale Notiz“*, *„Hefte diese Regel an die aktuelle Sitzung“* oder *„Prüfe meine KI-Netzwerkverbindung“*. Details zur manuellen Installation und den Funktionsvergleich finden Sie im **[Plugin-Handbuch](../../plugins/regravity/README.md)**.

## Aktualisieren und wiederherstellen

- **Aktualisieren**: Öffnen Sie **Einstellungen**, sobald der blaue Punkt erscheint, oder ersetzen Sie `regravity.exe`. Nach einem Antigravity-Update genügt es, Regravity erneut zu öffnen, um Sprache und Funktionen mit einem Klick wiederherzustellen.
- **Wiederherstellen**: Beenden Sie Antigravity und wählen Sie **Einstellungen → Original wiederherstellen** (lassen Sie `resources/app.asar.clean-backup` an Ort und Stelle). Sofort wirksame Hooks und das Begleit-Plugin lassen sich unter **Funktionen** unabhängig abschalten.

<details>
<summary>CLI-Befehle, aus dem Quellcode bauen &amp; Fehlerbehebung</summary>

Ohne `--locale` bleibt die Übersetzung unverändert. Mit `--locale en` folgen Sie der Sprache von Antigravity. Verfügbare Sprachpakete zeigt `.\regravity.exe locales` an.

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
