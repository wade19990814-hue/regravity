<div align="center">
  <h1><img src="../images/regravity.svg" width="100%" alt="Regravity · Google Antigravity"></h1>
  <p><em>Antigravity decolla; Regravity lo riporta nella tua lingua e sotto il tuo controllo.</em></p>
  <p><strong>Cambia modello in Google Antigravity, continua il lavoro da Codex / Claude Code / Cursor / OpenCode e conserva le decisioni importanti tra una chat e l’altra.</strong></p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Windows_x64-087F68?style=for-the-badge" alt="Scarica la versione più recente di Regravity per Windows x64"></a>
    <a href="#plugin-per-antigravity"><img src="https://img.shields.io/badge/Plugin-Zero--Patch_(Win%2FmacOS%2FLinux)-1E66F5?style=for-the-badge" alt="Plugin multipiattaforma senza patch per Antigravity"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-26344D?style=for-the-badge&logo=github" alt="Versioni su GitHub"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.43.0_tested-26344D?style=for-the-badge" alt="Testato con Antigravity App 2.43.0">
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
      <strong><a href="#plugin-per-antigravity">Continua una sessione Codex in Antigravity</a></strong><br>
      <sub>Plugin · Windows / macOS / Linux</sub><br>
      <a href="../images/handoff-en.webp"><img src="../images/handoff-en.webp" width="100%" alt="Continua una sessione Codex in Antigravity con un riepilogo di passaggio"></a><br>
      <strong><a href="#controlli-della-chat">Porta solo i tuoi pin in una nuova chat</a></strong><br>
      <sub>Windows · regravity.exe</sub><br>
      <a href="../images/message-pins.webp"><img src="../images/message-pins.webp" width="100%" alt="Pannello pin dei messaggi con iniezione Sempre/Prossimo 1x, pin personalizzato e Nuova chat con pin"></a>
    </td>
  </tr>
</table>

## Avvio rapido

Scegli la configurazione adatta alla tua piattaforma — entrambe condividono gli stessi pin e note locali e funzionano insieme senza problemi su Windows:

| Configurazione | Piattaforma | Ideale per |
| --- | --- | --- |
| **[Plugin senza patch](#plugin-per-antigravity)** | Windows / macOS / Linux (`Antigravity 2.39+`) | Continuare sessioni Codex / Claude Code / Cursor / OpenCode, consultare sessioni e note locali, analizzare l’utilizzo, verificare la rete, usare il supporto memoria, le barriere di sicurezza e gli strumenti in chat — resiste agli aggiornamenti senza modificare il client. |
| **[App Windows (`regravity.exe`)](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe)** | Windows x64 (`Antigravity 2.43.0`) | 18 traduzioni dell’interfaccia, anello delle quote, cursore del livello di ragionamento, pin dei messaggi in chat, barra di stato mobile, cambio multi-account Google, ChatGPT/provider personalizzati e routing modelli in tempo reale. |
| **App + Plugin complementare** *(Consigliato su Windows)* | Windows x64 | Tutti i controlli dell’app Windows più accesso diretto via Skill + MCP ai tuoi pin e alle note in chat, con deduplicazione automatica degli hook. |

**Su Windows (`regravity.exe`)**: [Scarica regravity.exe](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe) e avvialo direttamente:

1. **Verifica la cartella di installazione.** Se Antigravity si trova in un percorso personalizzato, fai clic su **Cambia percorso**.
2. Apri **Funzioni**. Il comando **Attiva tutto** riguarda solo **Modelli e sessioni**. In **Preferenze interfaccia** scegli un puntatore o mantieni quello di sistema. Seleziona una lingua in **Traduzione avanzata**. Per le 15 lingue integrate, Regravity completa la traduzione di menu, area di notifica, finestre di dialogo e testi mancanti e migliora le formulazioni finché la lingua coincide con quella di Antigravity. Per `ar`, `bg`, `hu` lascia Antigravity su **English**. I controlli in sovrimpressione seguono la lingua corrente anche con la traduzione disattivata. Messaggi e cronologia restano invariati.
3. Chiudi completamente Antigravity, anche nell’area di notifica, e fai clic su **Applica e riavvia**. Quando Antigravity si riapre, puoi chiudere Regravity. Le impostazioni in **Effetto immediato** non richiedono il riavvio.

**Continua il lavoro da un altro strumento di coding (tutte le piattaforme)**: Installa il [plugin senza patch](#plugin-per-antigravity), attiva **Sessioni esterne** in **Funzioni** e apri **Esterne** per consultare in sola lettura le sessioni locali di Codex, Claude Code, Cursor o OpenCode. Fai clic su **Allega alla chat** (oppure apri **`•••`** per **Copia per continuare** / **Nuova chat** / **Esporta**; gli host senza allegato mostrano direttamente **Copia per continuare**) per portare in Antigravity un riepilogo pulito da cui riprendere.

<p align="center">
  <a href="../images/language-settings.webp"><img src="../images/language-settings.webp" width="63%" alt="Regravity · Antigravity 2.43.0 · Funzioni raggruppate in base al riavvio richiesto, traduzione avanzata e puntatore"></a>
  <a href="../images/session-quota-before-first-call.webp"><img src="../images/session-quota-before-first-call.webp" width="35%" alt="Pannello delle metriche della sessione e delle quote residue sopra l’anello accanto al selettore del modello"></a>
</p>

<p align="center"><sub>Finestra di configurazione su Antigravity 2.43.0 · Metriche di sessione e anello delle quote</sub></p>

## Controlli della chat

Tieni quote, livello di ragionamento, decisioni chiave e attività in background sempre a portata di mano mentre chatti. Attiva queste opzioni in **Funzioni** dentro `regravity.exe`:

| Funzione | Come si usa |
| --- | --- |
| **Metriche della sessione** | Passa il puntatore sull’anello accanto al selettore del modello per controllare quote a 5 ore e settimanali, orari di ripristino, uso del contesto, velocità e hit della cache. |
| **Cursore del livello di ragionamento** | Apri il selettore del modello e trascina il cursore per cambiare direttamente i livelli di ragionamento supportati. |
| **Pin dei messaggi in chat** | Fai clic sull’icona del pin su qualsiasi messaggio (o evidenzia un estratto) per fissarlo sulla barra di salto a sinistra; apri il pannello dei pin per saltare al paragrafo esatto, fai clic su `+` per un pin personalizzato, fai clic su **Inietta** una volta per **Prossimo 1×** o di nuovo per **Sempre**, oppure fai clic su **Nuova chat con pin** per portare avanti solo i tuoi pin. |
| **Barra di stato mobile** | Mantieni visibile in primo piano una barra compatta mentre lavori in altre finestre; fai clic su un’attività o un’approvazione in sospeso per tornare subito a quella chat. |
| **Supporto memoria post-compattazione** | Funziona subito senza riavvio: dopo la compattazione di una chat lunga, ripristina automaticamente al turno successivo gli obiettivi recenti, i passaggi attivi e le regole fissate. |
| **Barriere di sicurezza** | Funziona subito senza riavvio: chiede conferma prima di eseguire comandi distruttivi nel terminale o accedere a `.env` e chiavi private. |

<a href="../images/floating-hud.webp"><img src="../images/floating-hud.webp" width="100%" alt="Barra di stato mobile in modalità chiara con mini-capsula compressa e in modalità scura con il pannello delle impostazioni integrato"></a>

## Account e modelli

Gestisci più account Google, collega abbonamenti ChatGPT o API compatibili con OpenAI/Anthropic e configura il failover automatico o il routing economico da un unico spazio di lavoro.

> [!IMPORTANT]
> Le funzioni che modificano il client (traduzioni, overlay della chat, cambio account e modelli esterni) si basano su una build Windows verificata — attualmente **Antigravity 2.43.0**. Le viste in sola lettura e il plugin continuano a funzionare tra un aggiornamento e l’altro del client.

- **Account Google**: Accedi dentro Antigravity, poi fai clic su **Salva account attuale** in **Account Google**. Salva più account per confrontare le quote in tempo reale fianco a fianco e passa da uno all’altro con **Cambia e riavvia**, senza perdere progetti o cronologia locali.
- **ChatGPT e servizi personalizzati**: In **Fornitori e modelli**, accedi a ChatGPT, cerca gateway di modelli locali o aggiungi endpoint compatibili con OpenAI e Anthropic. Seleziona i modelli direttamente in elenco, testa le connessioni, attiva o disattiva **Fast mode** e abilita facoltativamente l’esecuzione in Orchestrator.
- **Routing modelli**: In **Routing modelli**, attiva **Fallback automatico chat principale** per passare automaticamente ai modelli di riserva in caso di limiti di frequenza o errori, e **Instradamento economico sottoattività** per inviare ricerche in sola lettura o chiamate di titolo/riepilogo a modelli più leggeri. Le modifiche vengono salvate subito senza riavviare Antigravity.
- **Maschera privacy**: Attiva **Nascondi dati account** in basso a sinistra prima di acquisire schermate per oscurare percorsi, account, indirizzi di servizio e log.

<p align="center">
  <a href="../images/google-accounts.webp"><img src="../images/google-accounts.webp" width="49%" alt="Account Google salvati con badge ULTRA, PRO e FREE e anelli di quota per gruppo di modelli"></a>
  <a href="../images/providers.webp"><img src="../images/providers.webp" width="49%" alt="Interruttori dei provider e selezione modelli integrata con dettagli account nascosti"></a>
</p>

<p align="center">
  <a href="../images/model-routing.webp"><img src="../images/model-routing.webp" width="64%" alt="Pannello routing modelli con fallback automatico, sottotask e attività live"></a>
</p>

<p align="center"><sub>Routing modelli: fallback automatico chat principale e instradamento economico sottoattività (attivo senza riavvio)</sub></p>

<details>
<summary>Schermate di Fast mode e selettore modelli Orchestrator</summary>

<table>
  <tr>
    <td width="40%" valign="middle">
      <p align="center">
        <a href="../images/chat-fast-mode.webp"><img src="../images/chat-fast-mode.webp" width="360" alt="Suggerimento della modalità rapida per GPT-6.2 Sol: velocità 2× e consumo maggiore"></a><br>
        <sub>Suggerimento Fast mode per GPT-6.2 Sol</sub>
      </p>
    </td>
    <td width="60%" valign="middle">
      <p align="center">
        <a href="../images/orchestrator-models.webp"><img src="../images/orchestrator-models.webp" width="570" alt="Impostazioni Orchestrator: Gemini 4 Neon pianifica e GPT-6.2 Sol esegue"></a><br>
        <sub>Orchestrator: Gemini 4 Neon pianifica, GPT-6.2 Sol esegue</sub>
      </p>
    </td>
  </tr>
</table>

</details>

## Sessioni e rete

Questi strumenti funzionano senza modificare Antigravity — dentro `regravity.exe` oppure direttamente in Antigravity tramite il plugin qui sotto.

- **Sessioni**: Esegui ricerche full-text nelle conversazioni locali, mostra o nascondi i blocchi di ragionamento e strumenti, copia riepiloghi di passaggio, esporta in Markdown o sposta in sicurezza le vecchie sessioni nel Cestino di sistema.
- **Note locali**: Passa alla sottopagina **Note** per creare, cercare, modificare e copiare note riutilizzabili in Markdown (con data e ora, sessione di origine e progetto), convertire qualsiasi elemento fissato in nota con un clic (**Salva come nota**) e consentire ad Antigravity di leggere o salvare note in chat tramite la Skill di Regravity.
- **Uso sessioni**: Controlla i totali dei token, il tasso di hit della cache, il costo API stimato, la mappa termica dell’attività giornaliera, i dettagli per modello o area di lavoro e gli avvisi sullo stato della cache.
- **Verifica rete**: Verifica l’instradamento proxy/TUN, i dati di uscita **IPv4 / IPv6** (area geografica, provider, ASN) e l’accesso ad Antigravity e ai servizi di IA. Confronta gli indirizzi di uscita per ChatGPT, Claude e Cloudflare, verifica su richiesta eventuali perdite tramite **UDP/STUN e DNS/ECS a monte**, misura la velocità e copia un rapporto con i dati sensibili oscurati. Se specifichi un proxy, i test del DNS di sistema e di UDP vengono saltati. Il test STUN facoltativo su IPv4 può rivelare il tuo IP pubblico e non verifica WebRTC nel browser. In assenza di risposta il risultato è inconcludente.

<p align="center">
  <a href="../images/sessions-archive.webp"><img src="../images/sessions-archive.webp" width="49%" alt="Archivio sessioni locali in modalità scura con segnalibri, scheda Note, blocco di ragionamento e interruttore per le chiamate agli strumenti"></a>
  <a href="../images/sessions-notes.webp"><img src="../images/sessions-notes.webp" width="49%" alt="Pagina Note locali in modalità scura con ricerca, tag progetto/sessione, Markdown e azioni di copia/apertura"></a>
</p>

<p align="center"><sub>Archivio sessioni e Note locali dedicate (conversione da pin a nota in un clic e accesso via Skill)</sub></p>

<p align="center">
  <a href="../images/session-usage.webp"><img src="../images/session-usage.webp" width="49%" alt="Riepilogo dei token, andamento giornaliero e utilizzo per modello"></a>
  <a href="../images/network-check.webp"><img src="../images/network-check.webp" width="49%" alt="Controllo rete con proxy e regioni di uscita IPv4/IPv6 mascherate, speed test e stato dei servizi IA"></a>
</p>

<p align="center"><sub>Analisi uso sessioni · Verifica rete e speed test</sub></p>

## Plugin per Antigravity

- **Su Windows con `regravity.exe`**: È il **ponte Skill + MCP** che consente ad Antigravity di cercare, leggere e aggiornare direttamente in chat i tuoi **pin della conversazione** (inclusi quelli non iniettati) e le **note locali**. Attiva **Plugin complementare Regravity (Skill + MCP)** in **Funzioni** (oppure fai clic su **Installa Skill e MCP** dentro **Sessioni → Note**). I file non modificati del plugin si sincronizzano automaticamente quando Regravity si aggiorna, mentre le eventuali modifiche locali vengono preservate finché non decidi di sovrascriverle (con backup nel Cestino).
- **Su macOS / Linux / installazioni senza patch** (**Antigravity 2.39+** e **Node.js 22.5+**): [`plugins/regravity`](../../plugins/regravity/README.md) funziona in autonomia come edizione completa senza patch (barra laterale a 5 schede + hook in background + Skill/MCP). Scarica `regravity-plugin-v<version>.zip` da [GitHub Releases](https://github.com/wadewu-ml/regravity/releases) ed estrailo nella cartella dei plugin di Antigravity, oppure incolla il prompt qui sotto in qualsiasi chat di Antigravity per installarlo o aggiornarlo automaticamente:

```text
Installa (o aggiorna) il plugin Regravity per me: verifica che sia installato Node.js 22.5+, scarica solo la cartella plugins/regravity da https://github.com/wadewu-ml/regravity nella cartella globale dei plugin di Antigravity (~/.gemini/config/plugins/regravity su macOS/Linux, %USERPROFILE%\.gemini\config\plugins\regravity su Windows), rimuovi i file temporanei e non modificare manualmente ~/.gemini/config/config.json. Conferma che il plugin e il server MCP regravity_studio siano pronti e dammi il link [Regravity](customization://regravity).
```

Una volta attivo, puoi chiedere direttamente in chat ad Antigravity: *"Cerca nelle mie note locali il design dell’autenticazione"*, *"Salva questa decisione come nota locale"*, *"Fissa questa regola alla sessione attuale"* oppure *"Controlla la mia connettività di rete per i servizi IA"*. Consulta la **[Guida al Plugin Regravity](../../plugins/regravity/README.md)** per l’installazione manuale e il confronto delle funzionalità.

## Aggiornamento e ripristino

- **Aggiornare**: Controlla **Impostazioni** quando compare il punto blu, oppure sostituisci `regravity.exe`. Dopo un aggiornamento di Antigravity, riapri Regravity per ripristinare lingua e funzioni con un clic.
- **Ripristinare**: Esci da Antigravity e scegli **Impostazioni → Ripristina versione originale** (mantieni `resources/app.asar.clean-backup` al suo posto). Gli hook istantanei e il plugin complementare possono essere disattivati in modo indipendente in **Funzioni**.

<details>
<summary>Comandi CLI, compilazione da sorgente e risoluzione problemi</summary>

Ometti `--locale` per mantenere la traduzione attuale. Usa `--locale en` per seguire la lingua di Antigravity o scegli un pacchetto tra quelli elencati da `.\regravity.exe locales`.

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
