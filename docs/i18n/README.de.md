<div align="center">
  <img src="../../frontend/dist/appicon.png" width="68" height="68" alt="Regravity-Symbol">
  <h1>Regravity</h1>
  <p><em>Antigravity hebt ab; Regravity holt es zurück in deine Sprache und unter deine Kontrolle.</em></p>
  <p>Das portable Tool Regravity erweitert <strong>Google Antigravity</strong> unter Windows um 18 Sprachpakete, Sitzungsmetriken &amp; Modellkontingente, einen Denkaufwand-Regler, Google-Kontowechsel sowie ChatGPT-Abo- und OpenAI-kompatible Modelle. Das Einstellungsfenster unterstützt 19 Sprachen.</p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Latest_(Windows_x64)-0F9D58?style=flat&logo=windows&logoColor=white" alt="Aktuelles Regravity für Windows x64 herunterladen"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-18181B?style=flat&logo=github" alt="GitHub-Versionen"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.37.0_tested-18181B?style=flat" alt="Getestet mit Antigravity App 2.37.0">
    <a href="../../LICENSE"><img src="https://img.shields.io/badge/License-MIT-18181B?style=flat" alt="MIT-Lizenz"></a>
  </p>
  <p>
    <sub>
      <a href="./README.zh-CN.md">简体中文</a> · <a href="../../README.md">English</a> · <a href="./README.zh-Hant.md">繁體中文</a> · <a href="./README.ja.md">日本語</a> · <a href="./README.ko.md">한국어</a> · <strong>Deutsch</strong> · <a href="./README.es.md">Español</a> · <a href="./README.fr.md">Français</a> · <a href="./README.pt-BR.md">Português (Brasil)</a> · <a href="./README.ru.md">Русский</a> · <a href="./README.tr.md">Türkçe</a> · <a href="./README.vi.md">Tiếng Việt</a> · <a href="./README.it.md">Italiano</a> · <a href="./README.ar.md">العربية</a> · <a href="./README.id.md">Bahasa Indonesia</a> · <a href="./README.pl.md">Polski</a> · <a href="./README.cs.md">Čeština</a> · <a href="./README.hu.md">Magyar</a> · <a href="./README.bg.md">Български</a>
    </sub>
  </p>
</div>

<br>

<p align="center">
  <a href="../images/language-settings.webp">
    <img src="../images/language-settings.webp" width="580" alt="Einstellungsfenster mit Antigravity v2.36.0, vereinfachtem Chinesisch sowie aktivierten Sitzungsmetriken und Denkaufwand-Regler">
  </a>
  <br>
  <sub>Regravity-Einstellungsfenster mit Antigravity 2.36.0.</sub>
</p>

## Funktionsumfang

- **18 Sprachpakete, ohne Eingriff in Chats** — Übersetzt Einstellungen, Chat-Bedienelemente, Modellmenüs, native Menüs und Rückfragen beim Beenden (`zh-CN`, `zh-Hant`, `ja`, `ko`, `de`, `es`, `fr`, `pt-BR`, `ru`, `tr`, `vi`, `it`, `ar`, `id`, `pl`, `cs`, `hu`, `bg`), ohne Ihre Eingaben oder Unterhaltungen zu verändern.
- **Sitzungsmetriken & Modellkontingente** *(optional)* — Fügt neben der Modellauswahl eine adaptive Pille hinzu (zeigt bei ausreichend Platz aktive Kontingente und Streaming-Geschwindigkeit, per Umschalter im Popover auch nur als Ring) mit Kontextverbrauch, Streaming- und Gesamtgeschwindigkeit, Cache-Trefferquote, Zeit bis zum ersten Token und Rücksetzzeiten.
- **Regler für den Denkaufwand** *(optional)* — Integriert einen Kapselregler in die Modellauswahl für Modelle mit wählbarem Denkaufwand.
- **Kontextwiederherstellung nach Komprimierung** *(optional)* — Registriert einen nativen Antigravity-PreInvocation-Hook, um wichtige Ziele und aktive Dateien nach einer Kontextkomprimierung automatisch wiederherzustellen (sofort wirksam ohne Client-Patch).
- **Anbieter und Modelle** *(optional)* — Google-Kontowechsel mit gemeinsamem lokalem Verlauf, ChatGPT-Abomodelle (inkl. Fast-Modus) sowie eigene OpenAI-kompatible Dienste direkt im Chat und als Orchestrator-Executor.
- **Modular & bytegenau umkehrbar** — Jede Erweiterung funktioniert unabhängig voneinander und auch mit der englischen Originaloberfläche. Mit einer unveränderten Sicherung derselben Antigravity-Version lässt sich jederzeit das Original wiederherstellen.

## Schnellstart

> [!TIP]
> Die chinesischen Beschriftungen in Klammern entsprechen dem Screenshot.

Die Sprache des Einrichtungstools wählen Sie oben rechts.

### Einstellungen anwenden

1. Starten Sie `regravity.exe`. Falls der erkannte Ordner nicht stimmt, klicken Sie auf **Speicherort ändern** (`更改位置`) und wählen Sie den Ordner mit `Antigravity.exe`.
2. Wählen Sie eine **Oberflächensprache** (`界面语言`) oder behalten Sie **English**, wenn Sie nur die Zusatzfunktionen nutzen möchten.
3. Aktivieren Sie unterhalb der Sprachliste **Sitzungsmetriken** (`会话指标`) und/oder **Regler für den Denkaufwand** (`思考强度滑块`).
4. Speichern Sie Ihre Arbeit, beenden Sie Antigravity und klicken Sie unten rechts auf **Änderungen anwenden** (`应用更改`). Antigravity öffnet sich mit den neuen Einstellungen (oder über **Antigravity öffnen** / `打开 Antigravity`), danach können Sie das Tool schließen.

> [!WARNING]
> Falls gemeldet wird, dass Antigravity noch läuft, speichern Sie Ihre Arbeit und beenden Sie die App regulär. **Beenden erzwingen und erneut versuchen** (`强制退出并重试`) unterbricht aktive Sitzungen und kann ungespeicherte Änderungen verwerfen.

### Erneut anwenden oder wiederherstellen

- **Erneut anwenden** — Wenn ein Regravity-Update Übersetzungen oder Erweiterungen verändert, übernehmen Sie diese mit **Erneut anwenden** (`重新应用`).
- **Originalversion wiederherstellen** — Beenden Sie Antigravity, öffnen Sie oben rechts das Menü (`···`), klicken Sie auf **Originalversion wiederherstellen** (`还原官方版本`) und bestätigen Sie.

> [!IMPORTANT]
> Beim ersten Anwenden sichert das Tool die Originaldatei unter `resources/app.asar.clean-backup` im Antigravity-Installationsordner. Bewahren Sie diese Datei für eine spätere Wiederherstellung auf.

## Optionale Funktionen

### Sitzungsmetriken & Modellkontingente

- **Kontingente schon vor der ersten Nachricht** — Zeigen Sie auf den Ring oder die erweiterte Anzeige neben der Modellauswahl, um die verbleibenden Google-Kontingente nach Modellgruppe und Zeitraum zu sehen. Über einem Prozentwert erscheint die lokale Rücksetzzeit.
- **Live-Metriken nach einem Modellaufruf** — Die Anzeige zeigt die geschätzte Kontextauslastung. Im Panel stehen **Streaming-Rate**, **Gesamtausgaberate** (einschließlich Reasoning-Token), **Cache-Trefferrate** und **Zeit bis zum ersten Token**. Ein Klick fixiert oder schließt das Panel. Im Kopf des Panels wechseln Sie zwischen **Automatisch** und **Nur Ring**.
- **Pro Bereich genau** — Geteilte Ansichten, Nebenunterhaltungen und Subagenten lesen jeweils den letzten lokal aufgezeichneten Modellaufruf ihrer eigenen Sitzung. Ein `—` markiert nicht verfügbare Werte.

<p align="center">
  <a href="../images/session-quota-before-first-call.webp">
    <img src="../images/session-quota-before-first-call.webp" width="420" alt="Sitzungsmetrik- und Modellkontingent-Panel über dem Ring neben der Modellauswahl">
  </a>
  <br>
  <sub>Kontingente sind sofort sichtbar; die Sitzungsmetriken füllen sich nach dem ersten Modellaufruf.</sub>
</p>

### Regler für den Denkaufwand

Aktivieren Sie **Regler für den Denkaufwand** (`思考强度滑块`) und wenden Sie die Änderungen an. Bei Modellen mit einstellbarem Denkaufwand erscheint in der Modellauswahl über der Nutzungsanzeige ein Regler — ziehen Sie ihn zur gewünschten Stufe und lassen Sie los.

<p align="center">
  <a href="../images/thinking-effort-high.webp">
    <img src="../images/thinking-effort-high.webp" height="340" alt="Modellauswahl mit Denkaufwand auf Stufe Hoch">
  </a>
  &nbsp;&nbsp;
  <a href="../images/thinking-effort-max.webp">
    <img src="../images/thinking-effort-max.webp" height="340" alt="Modellauswahl mit Denkaufwand auf der höchsten Stufe">
  </a>
  <br>
  <sub>Reguläre Stufe (Hoch) und hervorgehobene Maximalstufe direkt in der Modellauswahl.</sub>
</p>

### Kontextwiederherstellung nach Komprimierung

Schalte **Kontextwiederherstellung nach Komprimierung** in Regravity ein oder aus — die Änderung wirkt sofort, ohne **Änderungen übernehmen** oder Neustart von Antigravity:

- **Nicht-invasiver Hook & automatische Laufzeit** — Wählt automatisch eine verfügbare lokale Laufzeit in der Reihenfolge `Node.js → Python 3 → PowerShell`, legt das Hilfsskript an und ergänzt `~/.gemini/config/hooks.json` verlustfrei um den `PreInvocation`-Eintrag `regravity-compact-rehydrate` (bestehende eigene Hooks bleiben erhalten). Beim Deaktivieren werden Eintrag und Skript entfernt (**Original wiederherstellen** stellt nur das Client-Archiv wieder her und lässt `hooks.json` unberührt).
- **Einmalige Wiederherstellung pro neuer Komprimierung** — Normale Runden geben sofort `{}` mit minimalem Aufwand zurück. Erst wenn ein neues Komprimierungsereignis im Gesprächsprotokoll erscheint, wird einmalig eine kompakte Zusammenfassung injiziert (ursprüngliche und letzte Nutzeranfragen, zuletzt geänderte und gelesene Dateien sowie letzte wichtige Aktionen); ältere Komprimierungen vor dem Einschalten werden übersprungen.
- **Geschwärzt & optional** — Typische Geheimnisse und Zugangsdaten (z. B. Bearer-Tokens, API-Schlüssel, private Schlüssel) werden vor dem Einfügen geschwärzt und die Ausgabegröße begrenzt (Standard: 16 KB). Lass die Option aus, wenn die native Komprimierung für dich ausreicht; aktiviere sie, wenn lange Chats frühe Vorgaben verlieren oder Dateien erneut suchen.

### Anbieter und Modelle

Öffnen Sie in Regravity **Anbieter und Modelle** und aktivieren Sie die Funktion für Antigravity 2.37.0 unter Windows x64:

- **Google-Konten & ChatGPT-Abo** — Melden Sie sich in Antigravity bei Google an und wählen Sie in Regravity **Aktuelles Konto speichern**. Gespeicherte Konten wählen Sie mit **Wechseln und neu starten**. Für ChatGPT gilt: melden Sie sich im Standardbrowser an oder kopieren Sie den Link in einen anderen Browser auf diesem PC. Alle Google-Konten teilen sich lokale Projekte und Gesprächsverläufe. Wählen Sie unter **Modelle** gewünschte ChatGPT-Modelle und wenden Sie die Auswahl an. Für Planung mit Neon und Ausführung mit GPT aktivieren Sie vorab die Orchestrator-Option (erfordert Orchestrator-Zugriff im Google-Konto). Um ein weiteres Google-Konto hinzuzufügen, wählen Sie **Google-Konto hinzufügen**, um das aktuelle Konto zu sichern und Antigravity in den Anmeldebildschirm neu zu starten; melden Sie sich dort an. Regravity speichert das neue Konto automatisch.
- **Eigene OpenAI-kompatible Dienste** — Geben Sie unter **Anbieter → Eigene Dienste** Name und API-Basis-URL ein sowie einen API-Schlüssel, falls der Dienst eine Authentifizierung verlangt (für Dienste ohne Authentifizierung leer lassen), und wählen Sie **Chat Completions** (Standard) oder **Responses** (lokale Gateways wie Magpie funktionieren über Loopback-URLs wie `http://127.0.0.1:3425/v1`). Rufen Sie unter **Modelle** die Liste ab oder fügen Sie eine Modell-ID hinzu; unter **Modelleinstellungen** lassen sich Text-/Tool-Roundtrips testen und das Kontextfenster festlegen (leer = Anbieterwert, Standard 8.192 Token). Um Modelle eigener Dienste ebenfalls als Orchestrator-Executor zu nutzen, aktiviere vor dem Anwenden **Modelle eigener Dienste als Executor im Orchestrator zulassen** und prüfe das Kontextfenster in den **Modelleinstellungen** (erfordert Orchestrator-Zugriff im Google-Konto).
- **Separate Schalter, Fast-Modus & Datenschutz** — ChatGPT und jeder eigene Dienst haben eigene Schalter. Neue Dienste starten aus und werden bei der ersten Modellauswahl als ausstehend markiert: **Übernehmen und neu starten** aktiviert die Änderungen, **Änderungen verwerfen** verwirft sie. Beim Deaktivieren bleiben Konten, Schlüssel, Auswahlen und die Orchestrator-Executor-Einstellungen erhalten. Bei unterstützten ChatGPT-Modellen schaltet das Blitzsymbol neben dem Modellnamen den **Fast-Modus** um (Umriss = aus, ausgefüllt = an; verbraucht mehr Abo-Kontingent; pro Konto und Modell gespeichert, unabhängig vom Denkaufwand). Mit **Kontodaten ausblenden** im Kopf lassen sich Kontodaten maskieren.
- **Datenfluss, Kontowechsel & Bereinigung** — Bei Nutzung von Abo-Modellen oder eigenen Diensten gehen Verlauf, relevanter Code und Tool-Ergebnisse mit dem jeweiligen Konto/Schlüssel an OpenAI oder den gewählten Endpunkt. Ein ChatGPT-Kontowechsel fragt zur Bestätigung nach und wirkt ohne Neustart (laufende Tool-Ergebnisse gehen an das anfragende Konto zurück), während Google-Konten über **Wechseln und neu starten** gewechselt werden. Deaktivieren oder Wiederherstellen behält lokale Einträge: ChatGPT in Regravity entfernen. Wenn Sie ein gespeichertes Google-Konto entfernen, löscht Regravity die lokale Kopie. Melden Sie sich in Antigravity ab, um die aktuelle Google-Sitzung zu beenden.

<p align="center">
  <a href="../images/providers.webp"><img src="../images/providers.webp" width="49%" alt="Anbieterschalter mit ausgeblendeten Kontodaten"></a>
  <a href="../images/model-selection.webp"><img src="../images/model-selection-preview.webp" width="49%" alt="Mehrere Modelle für den Chat auswählen"></a>
</p>

<table>
  <tr>
    <td width="35%" valign="top">
      <p align="center">
        <a href="../images/chat-model-menu.webp"><img src="../images/chat-model-menu.webp" width="305" alt="Modellauswahl im Chat mit Regler für den Denkaufwand"></a><br>
        <sub>Modellauswahl im Chat mit Regler für den Denkaufwand</sub>
      </p>
    </td>
    <td width="65%" valign="middle">
      <p align="center">
        <a href="../images/chat-fast-mode.webp"><img src="../images/chat-fast-mode.webp" width="360" alt="Hinweis zum Fast-Modus von GPT-6.2 Sol: doppelte Geschwindigkeit, höherer Verbrauch"></a><br>
        <sub>Hinweis zum Fast-Modus von GPT-6.2 Sol: doppelte Geschwindigkeit, höherer Verbrauch</sub>
      </p>
      <p align="center">
        <a href="../images/orchestrator-models.webp"><img src="../images/orchestrator-models.webp" width="570" alt="Orchestrator: Gemini 4 Neon plant, GPT-6.2 Sol führt aus"></a><br>
        <sub>Orchestrator: Gemini 4 Neon plant, GPT-6.2 Sol führt aus</sub>
      </p>
    </td>
  </tr>
</table>

## Updates & CLI

### Updates

- **Nach einem Antigravity-Update** — Falls Übersetzung oder Erweiterungen verschwinden, prüfen Sie oben die getestete Version und wenden Sie Ihre Einstellungen erneut an.
- **Automatische Tool-Updates** — Beim Start entscheidet das Tool anhand des vorherigen Ergebnisses, ob GitHub kontaktiert wird, und wartet nach einer erfolgreichen Prüfung mindestens 24 Stunden. Ein blauer Punkt am Menü oben rechts (`···`) zeigt eine neue Version an. Unter **Info** (`关于`) lässt sich die automatische Prüfung umschalten; manuelle Prüfungen (`检查更新`) bleiben verfügbar.

Falls das Update in Regravity nicht verfügbar ist, laden Sie [`regravity.exe`](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe) herunter. Beenden Sie Regravity und ersetzen Sie die alte Datei. Ihre Einstellungen bleiben erhalten.

### PowerShell-CLI

Öffnen Sie PowerShell im Ordner mit `regravity.exe`:

Die Befehle zum Aktivieren und Deaktivieren der Anbieter stellen die Antigravity-Oberfläche auch auf Englisch um. Für Deutsch ersetzen Sie `en` durch `de`.

| Aufgabe | Befehl |
| --- | --- |
| Sprachcodes auflisten | `.\regravity.exe locales` |
| Deutsch anwenden | `.\regravity.exe apply --locale de` |
| Englisch + Sitzungsmetriken | `.\regravity.exe apply --locale en --session-metrics` |
| Englisch + Denkaufwand-Regler | `.\regravity.exe apply --locale en --effort-slider` |
| Anbieter und Modelle aktivieren | `.\regravity.exe apply --locale en --account-models` |
| Anbieter und Modelle deaktivieren | `.\regravity.exe apply --locale en --account-models=false` |
| Kontextwiederherstellung nach Komprimierung aktivieren | `.\regravity.exe rehydrate --enable` |
| Kontextwiederherstellung nach Komprimierung deaktivieren | `.\regravity.exe rehydrate --disable` |
| Anonymisierte Diagnose ausgeben (JSON) | `.\regravity.exe doctor` |
| Aktuelle Einstellungen prüfen | `.\regravity.exe status` |
| Offizielle Version wiederherstellen | `.\regravity.exe restore` |
| Alle Optionen anzeigen | `.\regravity.exe --help` |

### Aus dem Quellcode bauen

Erfordert Windows, PowerShell 7, Go 1.26.3+ und die Wails-v2-CLI:

```powershell
.\build.ps1 -Target gui
```

Erzeugt `build/bin/regravity.exe`.

## Fehlerbehebung

- **WebView2-Hinweis beim Start** — Installieren Sie die [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/en-us/microsoft-edge/webview2/#download) und starten Sie `regravity.exe` erneut.

---

## Haftungsausschluss

1. Dies ist ein inoffizielles, von der Community gepflegtes Projekt und steht in keiner Verbindung zu Google oder Antigravity, wird von diesen nicht unterstützt oder autorisiert.
2. Google Antigravity und zugehörige Marken gehören ihren jeweiligen Eigentümern.
3. Dieses Tool wird für den persönlichen und pädagogischen Gebrauch bereitgestellt. Bitte stellen Sie sicher, dass Sie die entsprechenden Software-Nutzungsbedingungen einhalten.

[MIT-Lizenz](../../LICENSE)
