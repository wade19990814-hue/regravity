<div align="center">
  <h1><img src="../images/regravity.svg" width="100%" alt="Regravity · Google Antigravity · Windows x64"></h1>
  <p>Strumento portatile per Windows per <strong>Google Antigravity</strong>: 18 pacchetti di traduzione, metriche della sessione e quote, cursore del livello di ragionamento, barra di stato mobile, gestione locale dell’uso e dell’archivio sessioni, cambio account Google e modelli ChatGPT o servizi compatibili con OpenAI. La finestra delle impostazioni supporta 19 lingue.</p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Latest_(Windows_x64)-087F68?style=for-the-badge" alt="Scarica la versione stabile per Windows x64"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-26344D?style=for-the-badge&logo=github" alt="Versioni su GitHub"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.40.0_tested-26344D?style=for-the-badge" alt="Testato con Antigravity 2.40.0">
    <a href="../../LICENSE"><img src="https://img.shields.io/badge/License-MIT-26344D?style=for-the-badge" alt="Licenza MIT"></a>
  </p>
  <p>
    <sub>
      <a href="./README.zh-CN.md">简体中文</a> · <a href="../../README.md">English</a> · <a href="./README.zh-Hant.md">繁體中文</a> · <a href="./README.ja.md">日本語</a> · <a href="./README.ko.md">한국어</a> · <a href="./README.de.md">Deutsch</a> · <a href="./README.es.md">Español</a> · <a href="./README.fr.md">Français</a> · <a href="./README.pt-BR.md">Português (Brasil)</a> · <a href="./README.ru.md">Русский</a> · <a href="./README.tr.md">Türkçe</a> · <a href="./README.vi.md">Tiếng Việt</a> · <strong>Italiano</strong> · <a href="./README.ar.md">العربية</a> · <a href="./README.id.md">Bahasa Indonesia</a> · <a href="./README.pl.md">Polski</a> · <a href="./README.cs.md">Čeština</a> · <a href="./README.hu.md">Magyar</a> · <a href="./README.bg.md">Български</a>
    </sub>
  </p>
</div>

## Cosa include

- **18 pacchetti di traduzione, zero interferenze nelle chat** — Traduce impostazioni, controlli della chat, menu dei modelli, menu nativi e avvisi di uscita in `zh-CN`, `zh-Hant`, `ja`, `ko`, `de`, `es`, `fr`, `pt-BR`, `ru`, `tr`, `vi`, `it`, `ar`, `id`, `pl`, `cs`, `hu`, `bg`, lasciando intatti i tuoi prompt e le conversazioni.
- **Metriche della sessione e quote dei modelli** *(facoltativo)* — Aggiunge una capsula adattiva accanto al selettore di modello (espandibile sui layout ampi per mostrare quota attiva e velocità di streaming, oppure solo anello con un clic) con popover di dettaglio per utilizzo del contesto, velocità di streaming e complessiva, hit rate della cache, tempo al primo token e orari locali di ripristino.
- **Cursore del livello di ragionamento** *(facoltativo)* — Integra un cursore a capsula nel selettore di modello per i modelli con livello di ragionamento regolabile.
- **Barra di stato mobile** *(facoltativo)* — Mostra una barra compatta sempre in primo piano mentre Antigravity è in background per le conversazioni in esecuzione, in attesa di conferma, completate o in errore. Fai clic su una riga per tornare subito a quella chat, comprimila in una mini-capsula oppure regola direttamente opacità, blocco in primo piano, visibilità con finestra attiva e avviso sonoro.
- **Ripristino contesto dopo compattazione** *(facoltativo)* — Registra un hook nativo `PreInvocation` di Antigravity per ripristinare obiettivi chiave e file attivi dopo la compattazione di chat lunghe (attivo subito senza modificare il client).
- **Uso sessioni e archivio sessioni locali** *(integrato, sola lettura)* — Controlla i totali dei token, la percentuale di accessi alla cache, una mappa termica di attività e i trend giornalieri in **Uso sessioni**, oppure cerca, raggruppa per progetto, leggi (con blocchi di ragionamento comprimibili e disattivazione strumenti in un clic), salva segnalibri con note, esporta in Markdown e sposta le vecchie chat nel Cestino in **Sessioni**.
- **Fornitori e modelli** *(facoltativo)* — Cambia account Google condividendo la cronologia locale e visualizza livelli di abbonamento (`FREE` / `PRO` / `ULTRA`) e quote residue per singolo account direttamente in Regravity; usa modelli in abbonamento ChatGPT (inclusa la modalità rapida) o collega servizi personalizzati compatibili con OpenAI direttamente in chat e come esecutori Orchestrator.
- **Verifica rete** *(integrata, su richiesta)* — Rileva proxy di sistema/ambiente e interfacce TUN, controlla uscite IPv4/IPv6 e conflitti di regione, testa servizi IA (Google, Antigravity API, Gemini, ChatGPT, Claude, Grok, Meta AI, Perplexity, GitHub e servizi personalizzati) o verifica completa con streaming, più speed test e report oscurato.
- **Modulare e reversibile byte per byte** — Ogni funzione lavora in modo indipendente e anche con l’interfaccia originale in inglese. Chiudi lo strumento dopo l’applicazione e ripristina la versione ufficiale da una copia pulita in qualsiasi momento.

## Primi passi

Scegli **Italiano** nel selettore lingua in basso a sinistra nella barra laterale; l’interruttore **Nascondi dati account** subito sopra oscura le informazioni sensibili in tutte le schermate per gli screenshot, mentre in **Impostazioni** puoi scegliere **Aspetto** tra **Sistema**, **Chiaro** e **Scuro**.

1. Apri `regravity.exe`. Se il percorso non è corretto, premi **Cambia percorso** e scegli la cartella che contiene `Antigravity.exe`.
2. In **Lingua**, scegli **Italiano** (oppure mantieni **English** se ti servono solo i controlli facoltativi).
3. Apri **Funzioni** nella barra laterale sinistra per attivare **Metriche della sessione**, **Cursore del livello di ragionamento**, **Barra di stato mobile** o **Ripristino contesto dopo compattazione**.
4. Salva il lavoro, esci da Antigravity e premi **Applica modifiche**. Quando Antigravity si riapre puoi chiudere Regravity.

> [!WARNING]
> L’uscita forzata interrompe le sessioni in corso e può causare la perdita delle modifiche non salvate.

<p align="center"><a href="../images/language-settings.webp"><img src="../images/language-settings.webp" width="580" alt="Finestra delle impostazioni"></a></p>

## Quote, metriche e ragionamento

Quando c’è spazio, l’indicatore accanto al selettore si espande e mostra la quota del modello attivo e la velocità di streaming. Passa il puntatore sull’indicatore per vedere le quote Google residue per gruppo di modelli e sulla percentuale per l’ora locale di ripristino. Dopo una chiamata al modello, ogni pannello mostra il contesto utilizzato, la velocità di streaming, la velocità complessiva inclusi i token di ragionamento, la percentuale di accessi serviti dalla cache e il tempo al primo token. Fai clic sull’indicatore per fissare o chiudere il pannello. Il pulsante in alto alterna **Automatico** e **Solo anello**.

<p align="center"><a href="../images/session-quota-before-first-call.webp"><img src="../images/session-quota-before-first-call.webp" width="420" alt="Quote dei modelli"></a></p>

Nei modelli compatibili il cursore compare sopra la voce relativa all’utilizzo nel menu del modello. Trascina e rilascia per cambiare il livello di ragionamento.

<p align="center"><a href="../images/thinking-effort-high.webp"><img src="../images/thinking-effort-high.webp" width="310" alt="Livello di ragionamento alto"></a> <a href="../images/thinking-effort-max.webp"><img src="../images/thinking-effort-max.webp" width="310" alt="Livello massimo"></a></p>

## Aggiornamenti e ripristino

- Se un aggiornamento di Regravity modifica traduzioni o funzioni aggiuntive, premi **Applica di nuovo** per applicare le novità. Se un aggiornamento di Antigravity rimuove le personalizzazioni, controlla la compatibilità e riapplica le impostazioni. Tieni presente che il cambio account Google e i modelli esterni potrebbero restare non disponibili su una nuova versione di Antigravity fino al rilascio di un aggiornamento compatibile di Regravity: rimanda l’aggiornamento di Antigravity se fai affidamento su di essi.
- Un punto blu su **Impostazioni** nella barra laterale sinistra segnala un aggiornamento: aprilo per consultare le note di rilascio e aggiornare direttamente. Puoi attivare o disattivare i controlli automatici in **Impostazioni**, dove **Controlla gli aggiornamenti** è sempre disponibile manualmente. Se non riesci ad aggiornare dall’app, scarica [`regravity.exe`](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe), chiudi Regravity e sostituisci il vecchio eseguibile. Le impostazioni verranno conservate.
- Per ripristinare la versione originale ufficiale, esci da Antigravity, apri **Impostazioni** nella barra laterale sinistra, seleziona **Ripristina versione originale** e conferma.

> [!IMPORTANT]
> Conserva la copia `resources/app.asar.clean-backup` creata alla prima applicazione: serve per ripristinare l’originale.

### Barra di stato mobile

Attiva **Barra di stato mobile** in **Funzioni** e applica le modifiche:

- **Attività in background a colpo d’occhio** — Mentre Antigravity non è in primo piano, una finestra mobile compatta elenca le conversazioni in esecuzione, in attesa di conferma, completate e in errore in righe su due linee con icone di stato, timer trascorsi ed etichette dell’area di lavoro. Fai clic su una riga per riportare in primo piano Antigravity e passare direttamente a quella conversazione.
- **Mini-capsula, pulizia e occultamento intelligente** — Comprimi la barra in una mini-capsula sottile con i contatori per stato, trascinala per riposizionarla (il ridimensionamento resta ancorato al bordo schermo più vicino) e chiudi le righe terminate una alla volta o tutte insieme. Chiudendo la barra, resta nascosta finché un’altra conversazione non richiede conferma, termina o va in errore.
- **Impostazioni integrate** — Fai clic sull’icona a ingranaggio nella barra per regolare **Opacità** (55%–100%, torna al 100% al passaggio del mouse quando il pannello è chiuso), **Sempre in primo piano**, **Mostra con Antigravity attivo** e **Avviso sonoro**.

<p align="center">
  <a href="../images/floating-hud.webp">
    <img src="../images/floating-hud.webp" width="600" alt="Barra di stato mobile in modalità chiara con mini-capsula compressa e in modalità scura con il pannello delle impostazioni integrato">
  </a>
  <br>
  <sub>Barra di stato mobile in modalità chiara (scheda espansa e mini-capsula) e in modalità scura con il pannello delle impostazioni integrato aperto.</sub>
</p>

### Ripristino contesto dopo compattazione

Attivando o disattivando **Ripristino contesto dopo compattazione** in Regravity l’impostazione ha effetto subito, senza **Applica modifiche** né riavvio di Antigravity:

- **Hook non invasivo e runtime automatico** — Sceglie automaticamente un runtime locale disponibile nell’ordine `Node.js → Python 3 → PowerShell`, scrive lo script ausiliario e aggiunge la voce `regravity-compact-rehydrate` (`PreInvocation`) in `~/.gemini/config/hooks.json` preservando gli altri hook personalizzati. Disattivandolo rimuove voce e script (**Ripristina versione originale** ripristina solo il client e non modifica `hooks.json`).
- **Si attiva una sola volta per ogni nuova compattazione** — Nei turni normali restituisce subito `{}` con impatto minimo. Solo quando compare una nuova compattazione nella trascrizione inietta una volta un riepilogo sintetico (richiesta iniziale e ultime richieste, file modificati e consultati di recente, azioni principali recenti), saltando le compattazioni precedenti all’attivazione.
- **Oscuramento segreti e uso facoltativo** — Prima dell’iniezione oscura automaticamente credenziali comuni (token Bearer, chiavi API, chiavi private, ecc.) e limita la dimensione (16 KB predefiniti). Lascialo disattivato se la compattazione nativa ti basta; attivalo se le chat lunghe perdono vincoli iniziali o cercano di nuovo file già modificati.

### Fornitori e modelli

> [!IMPORTANT]
> Il cambio account Google e l’integrazione di modelli esterni richiedono una build verificata di Antigravity (attualmente **2.40.0** su Windows x64). Dopo un nuovo aggiornamento di Antigravity, queste due funzioni possono risultare temporaneamente non disponibili finché non viene rilasciata una versione compatibile di Regravity (traduzioni e altri miglioramenti di solito non sono interessati). Se fai affidamento su queste funzioni, rimanda l’aggiornamento di Antigravity finché Regravity non supporta la nuova versione.

Apri **Account Google** o **Fornitori e modelli** nella barra laterale sinistra per attivare la funzione per Antigravity 2.40.0 su Windows x64:

- **Account Google e abbonamento ChatGPT** — Accedi a Google in Antigravity e scegli **Salva account attuale** in Regravity. Per aggiungere un altro account Google, scegli **Aggiungi account Google** per salvare l’account attuale e riavviare Antigravity alla schermata di accesso, quindi accedi. Regravity salva automaticamente il nuovo account. Gli account salvati mostrano i badge del piano di abbonamento (`FREE`, `PRO`, `ULTRA`) e le quote residue per gruppo di modelli con gli orari di ripristino, così puoi verificare la disponibilità prima di fare clic su **Cambia e riavvia**. Per ChatGPT, accedi dal browser predefinito o copia il link in un altro browser su questo PC; tutti gli account Google condividono progetti e cronologia locali. In **Modelli**, seleziona i modelli ChatGPT e applica una volta per cambiarli in chat. Con accesso Orchestrator sul tuo account Google puoi abilitare l’esecuzione GPT (pianificazione con Neon, esecuzione con GPT).
- **Servizi personalizzati compatibili con OpenAI** — In **Fornitori → Servizi personalizzati**, inserisci nome e URL base API, e aggiungi una chiave API solo se il servizio richiede autenticazione (lascia vuoto senza autenticazione), scegliendo **Chat Completions** (predefinito) o **Responses** (gateway locali come Magpie supportano URL come `http://127.0.0.1:3425/v1`). In **Modelli**, recupera l’elenco o aggiungi un ID modello, seleziona i chip tra più servizi, fai clic su **Testa selezionati** per testare in blocco chat e chiamate agli strumenti e applica una volta; in **Impostazioni modello** puoi modificare i nomi visualizzati, testare un singolo modello e impostare la finestra di contesto (predefinita 8.192 token). Con accesso Orchestrator puoi anche attivare separatamente **Consenti a Orchestrator di usare i modelli dei servizi personalizzati come esecutori** prima di applicare e confermare la finestra di contesto in **Impostazioni modello**.
- **Interruttori indipendenti, modalità rapida e privacy** — ChatGPT e ogni servizio personalizzato hanno interruttori separati. Un nuovo servizio parte disattivato e passa in sospeso alla scelta del primo modello: premi **Applica e riavvia** per attivarlo oppure **Annulla modifiche** per scartare le modifiche in sospeso. Disattivarlo nasconde i modelli conservando account, chiavi, selezioni e impostazioni esecutore Orchestrator. Sui modelli ChatGPT supportati, fai clic sul fulmine accanto al nome per attivare la **modalità rapida** (consuma più quota dell’abbonamento; salvata per account e modello, indipendente dal livello di ragionamento). Usa **Nascondi dati account** in fondo alla barra laterale sinistra per oscurare percorsi di installazione, account, URL dei servizi, uso sessioni, sessioni e log in tutta l’app.
- **Invio dati, cambio account e pulizia** — Usando modelli in abbonamento o servizi personalizzati, cronologia, codice rilevante e risultati degli strumenti vengono inviati a OpenAI o all’endpoint scelto con il rispettivo account/chiave. Il cambio di account ChatGPT chiede conferma e si applica senza riavviare (i risultati degli strumenti in corso tornano all’account richiedente), mentre il cambio di account Google usa **Cambia e riavvia**. Disattivazione o ripristino mantengono le voci locali: rimuovi ChatGPT in Regravity per scollegarlo. Rimuovere un account Google salvato elimina solo la copia locale di Regravity. Esci in Antigravity per terminare la sessione Google attuale.

<p align="center">
  <a href="../images/google-accounts.webp"><img src="../images/google-accounts.webp" width="580" alt="Account Google salvati con badge ULTRA, PRO e FREE e barre delle quote raggruppate per modello"></a>
  <br>
  <sub>Account Google salvati con badge del piano di abbonamento e panoramica delle quote per gruppo di modelli (mascheramento privacy attivo).</sub>
</p>

<p align="center">
  <a href="../images/providers.webp"><img src="../images/providers.webp" width="49%" alt="Interruttori dei fornitori con i dati degli account nascosti"></a>
  <a href="../images/model-selection.webp"><img src="../images/model-selection-preview.webp" width="49%" alt="Selezione di più modelli per la chat"></a>
</p>

<table>
  <tr>
    <td width="35%" valign="top">
      <p align="center">
        <a href="../images/chat-model-menu.webp"><img src="../images/chat-model-menu.webp" width="305" alt="Selettore del modello di chat e cursore del livello di ragionamento"></a><br>
        <sub>Selettore del modello di chat e cursore del livello di ragionamento</sub>
      </p>
    </td>
    <td width="65%" valign="middle">
      <p align="center">
        <a href="../images/chat-fast-mode.webp"><img src="../images/chat-fast-mode.webp" width="360" alt="Il suggerimento della modalità rapida di GPT-6.2 Sol indica velocità doppia e consumo maggiore"></a><br>
        <sub>Il suggerimento della modalità rapida di GPT-6.2 Sol indica velocità doppia e consumo maggiore</sub>
      </p>
      <p align="center">
        <a href="../images/orchestrator-models.webp"><img src="../images/orchestrator-models.webp" width="570" alt="Orchestrator: Gemini 4 Neon pianifica e GPT-6.2 Sol esegue"></a><br>
        <sub>Orchestrator: Gemini 4 Neon pianifica e GPT-6.2 Sol esegue</sub>
      </p>
    </td>
  </tr>
</table>

### Uso sessioni e archivio sessioni locali

Entrambe le viste sono integrate direttamente in Regravity e leggono i dati locali di Antigravity in sola lettura — senza applicare patch al client né riavviarlo:

- **Uso sessioni** — Analizza i database locali delle conversazioni per riepilogare i token totali, la percentuale di accessi serviti dalla cache, una mappa termica di attività, i trend giornalieri e la ripartizione per modello e area di lavoro.
- **Sessioni** — Ricerca full-text tra titoli, messaggi e codice; filtro per area di lavoro e ordinamento (più recenti, meno recenti, raggruppate per progetto, dimensione, numero di messaggi); lettore di conversazioni con blocchi di ragionamento comprimibili, passaggi consecutivi di strumenti raggruppati e interruttore **Mostra strumenti** (rispettato anche nella copia o nell’esportazione `.md`); segnalibri per singoli messaggi o intere sessioni con note ricercabili; e pulizia singola o in blocco verso il Cestino di Windows.

<p align="center">
  <a href="../images/session-usage.webp"><img src="../images/session-usage.webp" width="49%" alt="Dashboard Uso sessioni con riepilogo dei token, mappa termica di attività e andamento giornaliero"></a>
  <a href="../images/sessions-archive.webp"><img src="../images/sessions-archive.webp" width="49%" alt="Archivio sessioni locali in modalità scura con segnalibri, blocco di ragionamento e interruttore per le chiamate agli strumenti"></a>
  <br>
  <sub>Dashboard Uso sessioni (modalità chiara) e lettore dell’archivio sessioni locali (modalità scura).</sub>
</p>

## PowerShell

Esegui i comandi dalla cartella di `regravity.exe`.

I comandi per attivare o disattivare i fornitori impostano anche l’interfaccia di Antigravity in inglese. Per mantenere l’italiano, sostituisci `en` con `it`.

| Azione | Comando |
| --- | --- |
| Elenca i codici lingua | `.\regravity.exe locales` |
| Applica l’italiano | `.\regravity.exe apply --locale it` |
| Inglese originale + metriche della sessione | `.\regravity.exe apply --locale en --session-metrics` |
| Inglese originale + cursore del livello di ragionamento | `.\regravity.exe apply --locale en --effort-slider` |
| Inglese originale + barra di stato mobile | `.\regravity.exe apply --locale en --floating-hud` |
| Attiva fornitori e modelli | `.\regravity.exe apply --locale en --account-models` |
| Disattiva fornitori e modelli | `.\regravity.exe apply --locale en --account-models=false` |
| Attiva ripristino contesto dopo compattazione | `.\regravity.exe rehydrate --enable` |
| Disattiva ripristino contesto dopo compattazione | `.\regravity.exe rehydrate --disable` |
| Stampa diagnostica anonimizzata (JSON) | `.\regravity.exe doctor` |
| Verifica stato attuale | `.\regravity.exe status` |
| Ripristina versione ufficiale | `.\regravity.exe restore` |
| Mostra tutte le opzioni | `.\regravity.exe --help` |

Per compilare su Windows servono PowerShell 7, Go 1.26.3+ e Wails v2 CLI. Esegui `.\build.ps1 -Target gui` dalla cartella del progetto. Il risultato è `build/bin/regravity.exe`.

Se manca WebView2, installa [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/en-us/microsoft-edge/webview2/#download) e riapri Regravity.

## Licenza

Regravity è un progetto indipendente della comunità, senza affiliazione o approvazione da parte di Google o Antigravity. Google Antigravity e i relativi marchi appartengono ai rispettivi proprietari. Lo strumento è destinato all’uso personale e didattico nel rispetto delle condizioni del software utilizzato.

[Licenza MIT](../../LICENSE)
