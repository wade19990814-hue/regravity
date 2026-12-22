<div align="center">
  <h1><img src="../images/regravity.svg" width="100%" alt="Regravity · Google Antigravity"></h1>
  <p><strong>Cambia modello in Google Antigravity, riprendi il lavoro iniziato altrove e porta le decisioni importanti in una nuova chat.</strong></p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Windows_x64-087F68?style=for-the-badge" alt="Scarica la versione stabile per Windows x64"></a>
    <a href="#plugin-per-antigravity"><img src="https://img.shields.io/badge/Plugin-Zero--Patch_(Win%2FmacOS%2FLinux)-1E66F5?style=for-the-badge" alt="Cross-platform zero-patch Antigravity plugin"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-26344D?style=for-the-badge&logo=github" alt="Versioni su GitHub"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.42.0_tested-26344D?style=for-the-badge" alt="Testato con Antigravity 2.42.0">
    <a href="../../LICENSE"><img src="https://img.shields.io/badge/License-MIT-26344D?style=for-the-badge" alt="Licenza MIT"></a>
  </p>
  <p>
    <sub>
      <a href="./README.zh-CN.md">简体中文</a> · <a href="../../README.md">English</a> · <a href="./README.zh-Hant.md">繁體中文</a> · <a href="./README.ja.md">日本語</a> · <a href="./README.ko.md">한국어</a> · <a href="./README.de.md">Deutsch</a> · <a href="./README.es.md">Español</a> · <a href="./README.fr.md">Français</a> · <a href="./README.pt-BR.md">Português (Brasil)</a> · <a href="./README.ru.md">Русский</a> · <a href="./README.tr.md">Türkçe</a> · <a href="./README.vi.md">Tiếng Việt</a> · <strong>Italiano</strong> · <a href="./README.ar.md">العربية</a> · <a href="./README.id.md">Bahasa Indonesia</a> · <a href="./README.pl.md">Polski</a> · <a href="./README.cs.md">Čeština</a> · <a href="./README.hu.md">Magyar</a> · <a href="./README.bg.md">Български</a>
    </sub>
  </p>
</div>

[Avvio rapido](#avvio-rapido) · [Controlli della chat](#controlli-della-chat) · [Modelli](#account-e-modelli) · [Sessioni](#sessioni-e-rete) · [Plugin](#plugin-per-antigravity) · [Ripristino](#aggiornamento-e-ripristino)

<table>
  <tr>
    <td width="45%" align="center" valign="top">
      <strong><a href="#account-e-modelli">Scegli Gemini, ChatGPT o Claude</a></strong><br>
      <sub>Windows · regravity.exe</sub><br>
      <a href="../images/chat-model-menu.webp"><img src="../images/chat-model-menu.webp" width="100%" alt="Selettore del modello di chat e cursore del livello di ragionamento"></a>
    </td>
    <td width="55%" align="center" valign="top">
      <strong><a href="#plugin-per-antigravity">Copia il riepilogo di Codex in una nuova chat</a></strong><br>
      <sub>Plugin · Windows / macOS / Linux</sub><br>
      <a href="../images/handoff-en.webp"><img src="../images/handoff-en.webp" width="100%" alt="Copia il riepilogo di Codex in una nuova chat"></a><br>
      <strong><a href="#controlli-della-chat">Apri una chat solo con gli elementi fissati</a></strong><br>
      <sub>Windows · regravity.exe</sub><br>
      <a href="../images/message-pins.webp"><img src="../images/message-pins.webp" width="100%" alt="Pannello pin dei messaggi con iniezione Sempre/Prossimo 1x, pin personalizzato e Nuova chat con pin"></a>
    </td>
  </tr>
</table>

## Avvio rapido

Regravity è disponibile in due forme che funzionano da sole o affiancate:
- **[Plugin per Antigravity](#plugin-per-antigravity) (Windows / macOS / Linux, Antigravity 2.39+)** — gira nativamente dentro Antigravity senza modificare il client, così continua a funzionare anche dopo gli aggiornamenti.
- **`regravity.exe` (Windows x64)** — finestra portatile di configurazione per traduzioni dell’interfaccia, controlli in chat, cambio account Google, modelli esterni e strumenti integrati per sessioni e rete. Puoi chiuderla una volta applicate le impostazioni.

[Scarica regravity.exe](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe) e avvialo direttamente (19 lingue disponibili dal menu in basso a sinistra):

1. **Conferma la cartella di installazione.** Usa **Cambia percorso** se Antigravity è installato in una directory personalizzata.
2. **Scegli lingua e funzioni.** Seleziona una lingua in **Lingua** (o mantieni l’inglese) e attiva le opzioni che desideri in **Funzioni**. La traduzione riguarda solo il testo dell’interfaccia e non tocca mai i tuoi prompt né la cronologia delle chat.
3. **Esci da Antigravity e applica.** Salva il lavoro, chiudi completamente Antigravity e fai clic su **Applica modifiche**. Appena Antigravity si riapre, puoi chiudere Regravity.

> [!WARNING]
> Se Antigravity si riduce nell’area di notifica alla chiusura, chiudilo prima da lì. **Forza l'uscita e riprova** può interrompere le sessioni attive e farti perdere modifiche non salvate.

<p align="center">
  <a href="../images/language-settings.webp"><img src="../images/language-settings.webp" width="63%" alt="Finestra di configurazione di Regravity con Antigravity v2.42.0, barra laterale di navigazione e cinese semplificato selezionato"></a>
  <a href="../images/session-quota-before-first-call.webp"><img src="../images/session-quota-before-first-call.webp" width="35%" alt="Pannello delle metriche della sessione e delle quote residue sopra l’anello accanto al selettore del modello"></a>
</p>

<p align="center"><sub>Configurazione su Antigravity 2.42.0 · Metriche di sessione e quote dei modelli</sub></p>

## Controlli della chat

| Funzione | Cosa fa |
| --- | --- |
| **Metriche della sessione** | Passa il puntatore sull’anello accanto al selettore del modello per vedere quote a 5 ore e settimanali, orari di ripristino, uso del contesto, velocità e hit della cache. |
| **Cursore del livello di ragionamento** | Regola i livelli di ragionamento supportati direttamente dentro il selettore del modello. |
| **Barra di stato mobile** | Tieni d’occhio attività in background e approvazioni in sospeso da una barra compatta sempre in primo piano; fai clic su una riga per tornare subito alla chat. |
| **Pin dei messaggi in chat** | Fissa messaggi, estratti selezionati o pin personalizzati sulla barra laterale con salto esatto al paragrafo; nel pannello fai clic una volta sul pulsante di iniezione per il turno successivo e ancora una volta per ogni turno, oppure avvia una nuova chat con i soli pin. |
| **Supporto memoria post-compattazione** | Dopo la compattazione di una chat lunga, ripristina automaticamente al turno successivo gli obiettivi recenti, i passaggi attivi, le regole fissate e il contesto dell’area di lavoro. |
| **Barriere di sicurezza** | Chiede conferma prima di eseguire comandi distruttivi nel terminale o accedere a file sensibili come `.env` e chiavi private. |

Le prime quattro funzioni vengono applicate insieme quando fai clic su **Applica modifiche**. **Supporto memoria post-compattazione** e **Barriere di sicurezza** hanno effetto immediato senza riavvio ed evitano automaticamente esecuzioni doppie se attivi anche il plugin per Antigravity.

<a href="../images/floating-hud.webp"><img src="../images/floating-hud.webp" width="100%" alt="Barra di stato mobile in modalità chiara con mini-capsula compressa e in modalità scura con il pannello delle impostazioni integrato"></a>

## Account e modelli

> [!IMPORTANT]
> Le funzioni che modificano il client (traduzioni, controlli in chat, cambio account e modelli esterni) si basano su una versione Windows verificata — attualmente **Antigravity 2.42.0**. Se ci fai affidamento, attendi un rilascio compatibile di Regravity prima di aggiornare Antigravity. Le viste in sola lettura e il plugin continuano a funzionare tra un aggiornamento e l’altro del client.

- **Account Google**: Accedi dentro Antigravity, poi fai clic su **Salva account attuale** in **Account Google**. Aggiungi altri account per confrontare le quote fianco a fianco e passa da uno all’altro con **Cambia e riavvia**, lasciando intatti progetti e cronologia locali.
- **ChatGPT e servizi personalizzati**: In **Fornitori e modelli**, accedi a ChatGPT, cerca i gateway di modelli locali o aggiungi endpoint compatibili con OpenAI e Anthropic. Seleziona i modelli direttamente in elenco, testa le connessioni, attiva o disattiva **Fast mode** sui modelli ChatGPT supportati e abilita facoltativamente l’esecuzione in Orchestrator.
- **Routing modelli**: In **Routing modelli**, configura il **Fallback automatico chat principale** per passare automaticamente ai modelli di riserva in caso di limiti di frequenza o errori, e l’**Instradamento economico sottoattività** per inviare ricerche in sola lettura o titoli e riassunti in background a modelli più leggeri senza disturbare la chat principale.
- **Interruttori e privacy**: Ogni fornitore può essere disattivato senza perdere chiavi o modelli selezionati. **Nascondi dati account** oscura percorsi, account, indirizzi e log prima di acquisire schermate.

<p align="center">
  <a href="../images/google-accounts.webp"><img src="../images/google-accounts.webp" width="49%" alt="Account Google salvati con badge ULTRA, PRO e FREE e anelli di quota per gruppo di modelli"></a>
  <a href="../images/providers.webp"><img src="../images/providers.webp" width="49%" alt="Interruttori dei provider e selezione modelli integrata con dettagli account nascosti"></a>
</p>

<p align="center">
  <a href="../images/model-routing.webp"><img src="../images/model-routing.webp" width="64%" alt="Pannello routing modelli con fallback automatico, sottotask e attività live"></a>
</p>

<p align="center"><sub>Routing modelli: fallback automatico e sottotask (attivo senza riavvio)</sub></p>

<table>
  <tr>
    <td width="40%" valign="middle">
      <p align="center">
        <a href="../images/chat-fast-mode.webp"><img src="../images/chat-fast-mode.webp" width="360" alt="Suggerimento della modalità rapida per GPT-6.2 Sol: velocità 2× e consumo maggiore"></a><br>
        <sub>Suggerimento della modalità rapida per GPT-6.2 Sol: velocità 2× e consumo maggiore</sub>
      </p>
    </td>
    <td width="60%" valign="middle">
      <p align="center">
        <a href="../images/orchestrator-models.webp"><img src="../images/orchestrator-models.webp" width="570" alt="Impostazioni Orchestrator: Gemini 4 Neon pianifica e GPT-6.2 Sol esegue"></a><br>
        <sub>Impostazioni Orchestrator: Gemini 4 Neon pianifica e GPT-6.2 Sol esegue</sub>
      </p>
    </td>
  </tr>
</table>

## Sessioni e rete

Questi strumenti sono in sola lettura e funzionano dentro `regravity.exe` senza modificare Antigravity — oppure direttamente in Antigravity tramite il plugin qui sotto.

- **Uso sessioni**: Controlla i totali dei token, il tasso di hit della cache, il costo API stimato, l’attività giornaliera, i dettagli per modello o area di lavoro e gli avvisi sullo stato della cache.
- **Sessioni e Note locali**: Cerca nelle conversazioni locali, salta tra i risultati, mostra/nascondi ragionamento e strumenti, esporta in Markdown o cestina vecchie sessioni. La sottopagina **Note** salva note locali (con data, ID/titolo sessione e progetto), converte i pin in note con un clic e li rende accessibili ad Antigravity tramite Skill e MCP di Regravity.
- **Verifica rete**: Controlla l’instradamento proxy/TUN e le regioni di uscita IPv4/IPv6, verifica la raggiungibilità dei servizi IA, avvia uno speed test su richiesta e copia un report diagnostico oscurato.

<p align="center">
  <a href="../images/sessions-archive.webp"><img src="../images/sessions-archive.webp" width="49%" alt="Archivio sessioni locali in modalità scura con segnalibri, blocco di ragionamento e interruttore per le chiamate agli strumenti"></a>
  <a href="../images/sessions-notes.webp"><img src="../images/sessions-notes.webp" width="49%" alt="Pagina Note locali in modalità scura con ricerca, tag progetto/sessione, Markdown e azioni di copia/apertura"></a>
</p>

<p align="center">
  <a href="../images/session-usage.webp"><img src="../images/session-usage.webp" width="49%" alt="Dashboard Uso sessioni con riepilogo dei token, mappa termica di attività e andamento giornaliero"></a>
  <a href="../images/network-check.webp"><img src="../images/network-check.webp" width="49%" alt="Controllo rete con proxy e regioni di uscita IPv4/IPv6 mascherate, speed test e stato dei servizi IA"></a>
</p>

## Plugin per Antigravity

Per **Windows, macOS e Linux** (**Antigravity 2.39+** e **Node.js 22.5+**), [`plugins/regravity`](../../plugins/regravity/README.md) porta **Sessioni e note**, **Sessioni esterne** (Codex, Claude Code, Cursor, OpenCode), **Uso**, **Verifica rete**, **Funzioni** e strumenti utilizzabili in chat (tra cui leggere e salvare i messaggi fissati e le note) direttamente nella barra laterale e nel riquadro laterale di Antigravity senza modificare il client.

- **Su Windows con `regravity.exe`**: Puoi attivare **Plugin complementare e Skill** direttamente in **Funzioni** (attivazione facoltativa; le modifiche locali sono sempre preservate e l’aggiornamento automatico dei file non modificati è opzionale).
- **Autonomo / macOS / Linux**: Scarica `regravity-plugin-v<version>.zip` da [GitHub Releases](https://github.com/wadewu-ml/regravity/releases) ed estrailo nella cartella dei plugin di Antigravity, oppure incolla il prompt qui sotto in qualsiasi chat di Antigravity per installarlo o aggiornarlo automaticamente:

```text
Installa (o aggiorna) il plugin Regravity per me: verifica che sia installato Node.js 22.5+, scarica solo la cartella plugins/regravity da https://github.com/wadewu-ml/regravity nella cartella globale dei plugin di Antigravity (~/.gemini/config/plugins/regravity su macOS/Linux, %USERPROFILE%\.gemini\config\plugins\regravity su Windows), rimuovi i file temporanei e non modificare manualmente ~/.gemini/config/config.json. Conferma che il plugin e il server regravity_studio siano pronti e dammi il link [Regravity](customization://regravity).
```

Consulta la **[Guida al Plugin Regravity](../../plugins/regravity/README.md)** per l’installazione manuale e il confronto con `regravity.exe`.

## Aggiornamento e ripristino

- **Aggiornare**: Controlla **Impostazioni** quando compare il punto blu, oppure sostituisci `regravity.exe`. Dopo un aggiornamento di Antigravity, riapri Regravity per ripristinare con un clic la lingua e le funzioni configurate in precedenza.
- **Ripristinare**: Salva il lavoro, esci da Antigravity e scegli **Impostazioni → Ripristina versione originale**. Mantieni `resources/app.asar.clean-backup` al suo posto. Gli hook istantanei e il plugin complementare possono essere disattivati separatamente in **Funzioni**.

<details>
<summary>Comandi PowerShell, compilazione da sorgente e risoluzione problemi</summary>

Sostituisci `en` con qualsiasi codice lingua elencato da `.\regravity.exe locales`.

| Operazione | Comando |
| --- | --- |
| Elenca le lingue | `.\regravity.exe locales` |
| Applica l’italiano | `.\regravity.exe apply --locale it` |
| Applica i controlli in chat | `.\regravity.exe apply --locale en --session-metrics --effort-slider --floating-hud --message-pins` |
| Attiva / disattiva i modelli | `.\regravity.exe apply --locale en --account-models` / `--account-models=false` |
| Hook supporto memoria | `.\regravity.exe rehydrate --enable` / `--disable` |
| Plugin complementare | `.\regravity.exe plugin --install` / `--update` / `--remove` |
| Stato / diagnostica / ripristino | `.\regravity.exe status` / `doctor` / `restore` |

- **Compilazione dal codice sorgente** (Windows, PowerShell 7, Go 1.26.3+, Wails v2 CLI): `.\build.ps1 -Target gui` → `build/bin/regravity.exe`.

- **WebView2 mancante all’avvio**: Installa [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/en-us/microsoft-edge/webview2/#download) e riavvia `regravity.exe`.

</details>

---

## Esclusione di responsabilità

1. Questo è un progetto non ufficiale mantenuto dalla comunità e non è affiliato, approvato né autorizzato da Google o Antigravity.
2. Google Antigravity e i relativi marchi appartengono ai rispettivi proprietari.
3. Questo strumento è fornito per uso personale e didattico. Assicurati di rispettare i termini di servizio del software applicabili.

[Licenza MIT](../../LICENSE) · [Crediti e licenze delle traduzioni](../../assets/patches/TRANSLATION-NOTICES.txt)
