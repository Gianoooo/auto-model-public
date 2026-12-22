# auto-model-effort

> 🇬🇧 **English version below**: after the Italian version, at the end of this document.

Mod per Claude Code che sceglie il **modello** e l'**effort** per ogni richiesta, in base al testo.

## Chi l'ha fatta

Ho creato questa mod per uso personale, con l'aiuto di Claude. Non sono un programmatore né uno sviluppatore: la mod potrebbe non essere perfetta e contenere errori. Usala con questa consapevolezza e leggi la sezione sui dati prima di installarla.

## Installazione

```
claude plugin marketplace add Gianoooo/auto-model-public
claude plugin install auto-model-effort@Gianoooo
```

Disponibile solo in Claude Code (terminale, app desktop, sessioni cloud). Non funziona nelle chat e nei Progetti di claude.ai.

## Come sceglie

Per ogni richiesta, in quest'ordine:
1. **Tag manuale**: `[opus]`, `[sonnet:high]`, `[haiku:low]`, `[fable]` nel messaggio. Fable solo con il tag o con **Model ▲**: le regole non lo scelgono mai, e serve un account che lo abbia.
2. **Storico**: se due o più correzioni passate sono simili, usa il livello che hai scelto più spesso.
3. **Regole a parole chiave**: debug, architettura, sicurezza → Opus · high; codice → Sonnet · medium; saluti e traduzioni → Haiku · low. Se rispondi solo "sì", "ok" o "va bene", decide la fine dell'ultima risposta di Claude (lo storico non si applica): se fa una domanda o propone un lavoro → Sonnet, o Opus se è complesso; altrimenti → Haiku. Un semplice "no" → Haiku.
4. **Modello piccolo (Haiku)**: solo per le richieste che le regole non decidono. Vede anche l'ultima risposta di Claude, per capire richieste brevi come "fallo". Se la chiamata fallisce o supera 15 secondi, usa Sonnet · medium.

Se cambi a mano il modello o l'effort dai menu di Claude Code, la mod si ferma e rispetta la tua scelta finché non usi `/mode` o il pulsante **Mode**.

Per evitare di cambiare cache a ogni messaggio, la mod non scende di modello nella stessa sessione e ignora cambi di effort di un solo gradino. Eccezione: se la conversazione occupa almeno il 40% della finestra di contesto e basterebbe un modello più piccolo, la mod chiede se riassumere la conversazione e poi scendere, oppure restare (solo in modalità auto; se scegli di restare, non lo richiede più in quella sessione).

## Interfaccia

Sopra il prompt compare una riga: `◆ used: modello · effort — motivo · versione`, con i pulsanti **Effort ▲**, **Model ▲** e **Mode: auto/ask/off**. Mostra ciò che è stato davvero inviato. Nell'app desktop la riga si vede; nell'interfaccia web di Claude Code non viene disegnata, ma restano la barra di stato e i comandi.

## Comandi

| Comando | Effetto |
|---|---|
| `/mode auto \| ask \| off` | `auto` sceglie da sola; `ask` ti chiede a ogni richiesta; `off` non cambia nulla |
| `/retry effort` | rifà l'ultima richiesta con effort più alto |
| `/retry model` | rifà l'ultima richiesta con il modello superiore |
| `/history` | mostra le ultime correzioni registrate |
| `/history reset` | cancella lo storico |

## Dati che tratta

Dichiarazione completa, verificata sul codice:
- **Prompt inviati a Haiku**: solo per le richieste che le regole non decidono, al massimo 2.000 caratteri, più gli ultimi 400 caratteri dell'ultima risposta di Claude. La chiamata passa dal motore di Claude Code, con il tuo account; la mod non usa altri servizi.
- **Storico locale**: fino a 200 correzioni, con le parole della richiesta e i primi 80 caratteri del testo. Resta nello stato di Claude Code sul tuo computer o nel container di sessione. Si cancella con `/history reset`.
- **Modalità**: salvata nello stato di Claude Code.
- **Occupazione del contesto**: la mod legge solo la percentuale della finestra di contesto usata. Riassume (compatta) la conversazione solo se lo scegli tu.
- **Nessuna chiamata di rete diretta** e nessun accesso a file, processi o agenti.

## Limiti

- Le regole usano parole chiave: possono sbagliare su richieste ambigue.
- Lo storico confronta parole in comune, non il significato.
- Non è stato testato in tutti gli ambienti. Per la scelta esatta del modello, controlla il log di debug di Claude Code.

## Licenza

MIT, vedi `LICENSE`.

---

# auto-model-effort (English)

A Claude Code mod that picks the **model** and **effort** for each request, based on its text.

## Who made it

I created this mod for my own use, with the help of Claude. I am neither a programmer nor a developer: the mod may not be perfect and may contain mistakes. Use it with that in mind, and read the data section before installing it.

## Installation

```
claude plugin marketplace add Gianoooo/auto-model-public
claude plugin install auto-model-effort@Gianoooo
```

Available only in Claude Code (terminal, desktop app, cloud sessions). It does not work in claude.ai chats or Projects.

## How it chooses

For each request, in this order:
1. **Manual tag**: `[opus]`, `[sonnet:high]`, `[haiku:low]`, `[fable]` in the message. Fable only by tag or **Model ▲**: the rules never pick it, and your account needs access to it.
2. **History**: if two or more past corrections are similar, it uses the level you chose most often.
3. **Keyword rules**: debug, architecture, security → Opus · high; code → Sonnet · medium; greetings and translations → Haiku · low. If you reply only "yes", "ok" or "sure", the end of Claude's last reply decides (history does not apply): if it asks a question or proposes work → Sonnet, or Opus if it is complex; otherwise → Haiku. A plain "no" → Haiku.
4. **Small model (Haiku)**: only for requests the rules cannot decide. It also sees Claude's last reply, to understand short requests such as "do it". If the call fails or takes over 15 seconds, it uses Sonnet · medium.

If you change the model or effort by hand in Claude Code's menus, the mod steps aside and respects your choice until you use `/mode` or the **Mode** button.

To avoid breaking the prompt cache on every message, the mod never moves to a smaller model within a session and ignores one-step effort changes. Exception: when the chat fills at least 40% of the context window and a smaller model would do, the mod asks whether to summarize the chat and then switch down, or stay (auto mode only; if you choose to stay, it does not ask again in that session).

## Interface

A row appears above the prompt: `◆ used: model · effort — reason · version`, with the **Effort ▲**, **Model ▲** and **Mode: auto/ask/off** buttons. It shows what was actually sent. It is drawn in the desktop app; the Claude Code web interface does not draw it, but the status bar and the commands still work.

## Commands

| Command | Effect |
|---|---|
| `/mode auto \| ask \| off` | `auto` chooses by itself; `ask` asks you on every request; `off` changes nothing |
| `/retry effort` | reruns the last request with a higher effort |
| `/retry model` | reruns the last request with the next model up |
| `/history` | shows the latest recorded corrections |
| `/history reset` | clears the history |

## Data it handles

Full statement, checked against the code:
- **Prompts sent to Haiku**: only for requests the rules cannot decide, at most 2,000 characters, plus the last 400 characters of Claude's previous reply. The call goes through the Claude Code engine, with your account; the mod uses no other service.
- **Local history**: up to 200 corrections, with the words of the request and the first 80 characters of its text. It stays in Claude Code's state on your computer or in the session container. Clear it with `/history reset`.
- **Mode**: saved in Claude Code's state.
- **Context usage**: the mod reads only the share of the context window in use. It summarizes (compacts) the chat only if you choose to.
- **No direct network calls** and no access to files, processes or agents.

## Limits

- The rules use keywords: they can be wrong on ambiguous requests.
- History compares shared words, not meaning.
- It has not been tested in every environment. To see the exact model used, check Claude Code's debug log.

## License

MIT, see `LICENSE`.
