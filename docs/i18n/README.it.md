<div align="center">
  <h1><img src="../images/regravity.svg" width="100%" alt="Regravity · Google Antigravity · Windows x64"></h1>
  <p><strong>Passa da Gemini a ChatGPT in Google Antigravity e controlla la quota residua direttamente nella chat.</strong></p>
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

[Avvio rapido](#avvio-rapido) · [Controlli della chat](#controlli-della-chat) · [Modelli](#account-e-modelli) · [Sessioni](#sessioni-e-rete) · [Ripristino](#aggiornamento-e-ripristino) · [CLI](#powershell)

<p align="center">
  <a href="../images/chat-model-menu.webp"><img src="../images/chat-model-menu.webp" width="34%" alt="Selettore del modello di chat e cursore del livello di ragionamento"></a>
  <a href="../images/session-quota-before-first-call.webp"><img src="../images/session-quota-before-first-call.webp" width="36%" alt="Pannello delle metriche della sessione e delle quote residue sopra l’anello accanto al selettore del modello"></a>
</p>

<p align="center"><sub>Selettore del modello di chat e cursore del livello di ragionamento · Metriche di sessione e quote dei modelli</sub></p>

## Avvio rapido

[Scarica regravity.exe](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe) per **Windows x64** e avvialo direttamente, senza installazione. La finestra di configurazione supporta 19 lingue.

1. **Controlla la cartella.** Se necessario, fai clic su **Cambia percorso** per selezionare la cartella che contiene `Antigravity.exe`.
2. **Scegli la configurazione.** In **Lingua**, scegli una delle 18 traduzioni oppure mantieni l’inglese. In **Funzioni**, attiva solo i controlli che ti interessano. La traduzione non modifica i prompt né la cronologia delle chat.
3. **Salva il lavoro** ed esci da Antigravity. Fai clic su **Applica modifiche**. Quando Antigravity si riapre, puoi chiudere Regravity.

> [!WARNING]
> Se Antigravity resta nell’area di notifica (system tray), chiudilo da lì. **Forza l'uscita e riprova** può interrompere le sessioni attive e causare la perdita delle modifiche non salvate.

<p align="center">
  <a href="../images/language-settings.webp"><img src="../images/language-settings.webp" width="63%" alt="Finestra di configurazione di Regravity con Antigravity v2.40.0, barra laterale di navigazione e cinese semplificato selezionato"></a>
</p>

<p align="center"><sub>Configurazione su Antigravity 2.40.0</sub></p>

## Controlli della chat

| Attiva in Funzioni | Dove usarlo |
| --- | --- |
| **Metriche della sessione** | Passa il puntatore sull’anello accanto al selettore del modello per vedere le quote a 5 ore e settimanali con gli orari di ripristino. Dopo una chiamata, controlla uso del contesto, velocità, hit della cache e tempo al primo token. |
| **Cursore del livello di ragionamento** | Apri il selettore del modello, trascina il cursore su un livello supportato e rilascia per applicare. |
| **Barra di stato mobile** | Segui le chat in background, individua le richieste di approvazione e fai clic su una riga per tornarci. Comprimi la barra o regola opacità e suono dal pannello integrato. |
| **Supporto memoria post-compattazione** | Dopo la compattazione di una chat lunga, l’invocazione successiva riceve un riepilogo unico di richieste, passaggi attivi, errori recenti, file e stato Git disponibile. |

Il supporto memoria ha effetto immediato. Installa un hook `PreInvocation` in `~/.gemini/config/hooks.json`, utilizzando Node.js, Python 3 o PowerShell. Il riepilogo filtra i segreti comuni e applica un limite predefinito di 16 KiB. Lascialo disattivato se preferisci non includere dettagli dell’area di lavoro nel contesto del modello. Su macOS, Linux o su Windows senza modificare il client puoi usare il plugin autonomo per Antigravity 2.39+ in [Regravity Memory Aid](../../plugins/regravity-memory-aid/README.md).

<a href="../images/floating-hud.webp"><img src="../images/floating-hud.webp" width="100%" alt="Barra di stato mobile in modalità chiara con mini-capsula compressa e in modalità scura con il pannello delle impostazioni integrato"></a>

<p align="center">
  <a href="../images/thinking-effort-high.webp"><img src="../images/thinking-effort-high.webp" width="45%" alt="Selettore del modello con livello di ragionamento impostato su Alto"></a>
  <a href="../images/thinking-effort-max.webp"><img src="../images/thinking-effort-max.webp" width="45%" alt="Selettore del modello con livello di ragionamento impostato su Massimo"></a>
</p>

<p align="center"><sub>Confronta il livello di ragionamento Alto e Massimo</sub></p>

## Account e modelli

> [!IMPORTANT]
> Il cambio di account Google e i modelli esterni richiedono una versione verificata di Antigravity (attualmente **2.40.0** su Windows x64). Se fai affidamento su queste funzioni, attendi un rilascio compatibile di Regravity prima di aggiornare Antigravity.

- **Account Google**: Accedi in Antigravity, poi fai clic su **Salva account attuale** in **Account Google**. Usa **Aggiungi account Google** per aggiungere altri account condividendo progetti e cronologia locali, verificare i piani `FREE`/`PRO`/`ULTRA` e le quote, e cambiare account tramite **Cambia e riavvia**.
- **ChatGPT e servizi personalizzati**: In **Fornitori e modelli**, accedi a ChatGPT o aggiungi servizi personalizzati compatibili con OpenAI (**Chat Completions** o **Responses**, inclusi gateway locali in loopback). Scegli i modelli, verificali in blocco con **Testa selezionati**, attiva **Fast mode** (modalità rapida) sui modelli ChatGPT supportati e abilita facoltativamente l’esecuzione in Orchestrator per tipo di fornitore.
- **Privacy e pulizia**: Ogni fornitore ha un interruttore indipendente; disattivarlo conserva chiavi e selezioni salvate. **Nascondi dati account** oscura percorsi, account, URL, indirizzi IP e log in tutta l’app.

<p align="center">
  <a href="../images/google-accounts.webp"><img src="../images/google-accounts.webp" width="49%" alt="Account Google salvati con badge ULTRA, PRO e FREE e anelli di quota per gruppo di modelli"></a>
  <a href="../images/providers.webp"><img src="../images/providers.webp" width="49%" alt="Interruttori dei provider e selezione modelli integrata con dettagli account nascosti"></a>
</p>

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

Questi strumenti funzionano in Regravity senza modificare Antigravity.

- **Uso sessioni** mostra i token totali, gli accessi alla cache, l’attività giornaliera e l’utilizzo per modello. Filtra le chat recenti per area di lavoro o parola chiave.
- **Sessioni** cerca nella cronologia locale. Leggi in Markdown, comprimi ragionamenti e chiamate agli strumenti, aggiungi segnalibri con note, esporta in Markdown o sposta le vecchie sessioni nel Cestino.
- **Verifica rete** confronta le impostazioni proxy e le regioni IPv4/IPv6. Esegui controlli sui servizi IA o includi i siti di streaming, misura velocità e jitter e copia un report oscurato.

<p align="center">
  <a href="../images/session-usage.webp"><img src="../images/session-usage.webp" width="49%" alt="Dashboard Uso sessioni con riepilogo dei token, mappa termica di attività e andamento giornaliero"></a>
  <a href="../images/sessions-archive.webp"><img src="../images/sessions-archive.webp" width="49%" alt="Archivio sessioni locali in modalità scura con segnalibri, blocco di ragionamento e interruttore per le chiamate agli strumenti"></a>
</p>

<p align="center">
  <a href="../images/network-check.webp"><img src="../images/network-check.webp" width="58%" alt="Controllo rete con proxy e regioni di uscita IPv4/IPv6 mascherate, speed test e stato dei servizi IA"></a>
</p>

## Aggiornamento e ripristino

- **Aggiornare**: Apri **Impostazioni** quando compare il punto blu oppure sostituisci l’eseguibile. Dopo un aggiornamento del client o dello strumento, riapri Regravity e fai clic su **Applica di nuovo**. L’apertura della finestra di configurazione aggiorna anche il supporto memoria attivo.
- **Ripristinare**: Salva il lavoro, esci da Antigravity e seleziona **Impostazioni → Ripristina versione originale**. Conserva `resources/app.asar.clean-backup` nella cartella di installazione. Per rimuovere il supporto memoria, disattivalo separatamente in **Funzioni**.

## PowerShell

Usa qualsiasi codice lingua elencato da `.\regravity.exe locales` al posto di `en`.

| Operazione | Comando |
| --- | --- |
| Elenca i codici lingua | `.\regravity.exe locales` |
| Applica l’italiano | `.\regravity.exe apply --locale it` |
| Applica metriche / cursore / barra | `.\regravity.exe apply --locale en --session-metrics --effort-slider --floating-hud` |
| Attiva / disattiva fornitori | `.\regravity.exe apply --locale en --account-models` / `.\regravity.exe apply --locale en --account-models=false` |
| Supporto memoria post-compattazione | `.\regravity.exe rehydrate --enable` / `.\regravity.exe rehydrate --disable` |
| Stato / diagnostica / ripristino | `.\regravity.exe status` / `doctor` / `restore` |

- **Compilazione dal codice sorgente** (Windows, PowerShell 7, Go 1.26.3+, Wails v2 CLI): `.\build.ps1 -Target gui` → `build/bin/regravity.exe`.

## Risoluzione dei problemi

- **WebView2 mancante all’avvio** — Installa [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/en-us/microsoft-edge/webview2/#download) e riavvia `regravity.exe`.

---

## Esclusione di responsabilità

1. Questo è un progetto non ufficiale mantenuto dalla comunità e non è affiliato, approvato né autorizzato da Google o Antigravity.
2. Google Antigravity e i relativi marchi appartengono ai rispettivi proprietari.
3. Questo strumento è fornito per uso personale e didattico. Assicurati di rispettare i termini di servizio del software applicabili.

[Licenza MIT](../../LICENSE) · [Crediti e licenze delle traduzioni](../../assets/patches/TRANSLATION-NOTICES.txt)
