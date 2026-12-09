# auto-model

Mod per Claude Code che sceglie il **modello** e l'**effort** per ogni richiesta, in base al testo.

## Installazione

```
claude plugin marketplace add Gianoooo/auto-model-public
claude plugin install auto-model@Gianoooo
```

Disponibile solo in Claude Code (terminale, app desktop, sessioni cloud). Non funziona nelle chat e nei Progetti di claude.ai.

## Come sceglie

Per ogni richiesta, in quest'ordine:
1. **Tag manuale**: `[opus]`, `[sonnet:high]`, `[haiku:low]` nel messaggio.
2. **Storico**: se due o più correzioni passate sono simili, usa il livello che hai scelto più spesso.
3. **Regole a parole chiave**: debug, architettura, sicurezza → Opus · high; codice → Sonnet · medium; saluti e traduzioni → Haiku · low.
4. **Modello piccolo (Haiku)**: solo per le richieste che le regole non decidono.

Per evitare di cambiare cache a ogni messaggio, la mod non scende di modello nella stessa sessione e ignora cambi di effort di un solo gradino.

## Comandi

| Comando | Effetto |
|---|---|
| `/modalita auto \| ask \| off` | `auto` sceglie da sola; `ask` ti chiede a ogni richiesta; `off` non cambia nulla |
| `/riprova effort` | rifà l'ultima richiesta con effort più alto |
| `/riprova modello` | rifà l'ultima richiesta con il modello superiore |
| `/storico` | mostra le ultime correzioni registrate |
| `/storico reset` | cancella lo storico |

## Dati che tratta

Dichiarazione completa, verificata sul codice:
- **Prompt inviati a Haiku**: solo per le richieste che le regole non decidono, al massimo 2.000 caratteri. La chiamata passa dal motore di Claude Code, con il tuo account; la mod non usa altri servizi.
- **Storico locale**: fino a 200 correzioni, con le parole della richiesta e i primi 80 caratteri del testo. Resta nello stato di Claude Code sul tuo computer o nel container di sessione. Si cancella con `/storico reset`.
- **Modalità**: salvata nello stato di Claude Code.
- **Nessuna chiamata di rete diretta** e nessun accesso a file, processi o agenti.

## Limiti

- Le regole usano parole chiave: possono sbagliare su richieste ambigue.
- Lo storico confronta parole in comune, non il significato.
- Non è stato testato in tutti gli ambienti. Per la scelta esatta del modello, controlla il log di debug di Claude Code.

## Licenza

MIT, vedi `LICENSE`.
