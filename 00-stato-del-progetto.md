# 00 – Stato del progetto: auto-model-effort

> 🇬🇧 **English version below**, after the Italian one.

Aggiornato: 2026-12-22 · versione 0.4.2

## Goal
Mod per Claude Code che sceglie modello ed effort per ogni richiesta, al costo più basso possibile.

## Come lavoro
Non sono uno sviluppatore: lavoro con Claude. Risposte brevi, codice nel repo GitHub, calcoli lunghi solo su richiesta.

## File
- `hooks/register.tsx`: tutta la logica (regole, fallback Haiku, storico, stabilità, UI).
- `hooks/classify.test.ts`, `hooks/picker.test.ts`: test (`claude plugin test .`, 11 test).
- `hooks/dataset.ts`: 18 casi miei + 40 casi neutri (etichette di Claude, da rivedere).
- `.claude-plugin/`, `types/index.d.ts`: manifest e tipi.
- `README.md`: italiano e inglese.

## Avanzamento (2026-12-15)
- Confronto con `armanayvazyan/model-effort-optimizer`: loro classificano ogni prompt con Haiku (più preciso, più costoso); io uso regole e Haiku solo se servono.
- Misure (una run, etichette in parte di Claude): sul dataset neutro, loro 38/40 modello giusto, io 32/40 prima delle correzioni. Il loro 55/55 sul proprio dataset è di parte.
- Regole corrette: `progett` non prende più "progetto"; regola `TRIVIAL`; nuovi termini HARD. Errori sulle regole: da 6 a 1 sui 107 casi disponibili (tarati sugli stessi casi).
- Prompt del fallback con tabella dei livelli: 34→37 modelli giusti su 42 casi.
- v0.4.0: fallback con timeout e `.catch`, menu manuale rispettato, ultima risposta al fallback, tag `[fable]`, rinomina in `auto-model-effort`.
- v0.4.1: nei thread dei progetti classifica solo il messaggio della persona, non l'involucro.
- v0.4.2: "sì"/"ok" valutati in base alla fine dell'ultima risposta di Claude (una domanda conta sempre come proposta); storico salvato senza involucro; il fallback legge gli ultimi 400 caratteri, non i primi.

## Decisioni
- Tenere le regole a parole chiave (costo basso). Non copiare il classificatore su ogni prompt.
- Fable solo manuale (tag o **Model ▲**).
- Repo GitHub resta `auto-model-public`; la rinomina del repo spetta a me.

## Non ha funzionato / limiti
- Le regole sbagliavano su "progetto" (sostantivo) e su richieste banali con `fix`/`crea`/`add`.
- Il loro dataset è tarato sul loro prompt: non è un confronto equo.
- Non verificato: alias `fable`, storico dopo la rinomina, cambi di modello fatti dal motore letti come cambi manuali, fallback dopo l'aggiunta del contesto.

## Da fare
- Rinominare il repo (opzionale) e aggiornare il comando `marketplace add`.
- Avvisare chi ha `auto-model@Gianoooo`: deve installare `auto-model-effort@Gianoooo`.
- Aggiungere `author` e descrizione del marketplace (avvisi di validazione).
- Misurare di nuovo con un dataset scritto da altri.

---

# 00 – Project status: auto-model-effort

Updated: 2026-12-22 · version 0.4.2

## Goal
A Claude Code mod that picks the model and effort for each request at the lowest possible cost.

## How I work
I am not a developer: I work with Claude. Short answers, code in the GitHub repo, long computations only on request.

## Files
- `hooks/register.tsx`: all the logic (rules, Haiku fallback, history, stability, UI).
- `hooks/classify.test.ts`, `hooks/picker.test.ts`: tests (`claude plugin test .`, 11 tests).
- `hooks/dataset.ts`: 18 of my cases + 40 neutral cases (labels by Claude, to be reviewed).
- `.claude-plugin/`, `types/index.d.ts`: manifests and types.
- `README.md`: Italian and English.

## Progress (2026-12-15)
- Compared with `armanayvazyan/model-effort-optimizer`: they classify every prompt with Haiku (more accurate, costlier); I use rules and Haiku only when needed.
- Measurements (one run, labels partly by Claude): on the neutral dataset, theirs 38/40 right model, mine 32/40 before the fixes. Their 55/55 on their own dataset is biased.
- Rules fixed: `progett` no longer matches "progetto"; `TRIVIAL` rule; new HARD terms. Rule errors went from 6 to 1 on the 107 available cases (tuned on the same cases).
- Fallback prompt with a level table: 34→37 right models out of 42 cases.
- v0.4.0: fallback with timeout and `.catch`, manual picker respected, last reply sent to the fallback, `[fable]` tag, renamed to `auto-model-effort`.
- v0.4.1: in project threads it classifies only the person's message, not the envelope.
- v0.4.2: "yes"/"ok" judged on the end of Claude's last reply (a question always counts as a proposal); history saved without the envelope; the fallback reads the last 400 characters, not the first.

## Decisions
- Keep keyword rules (low cost). Do not copy the classifier-on-every-prompt design.
- Fable is manual only (tag or **Model ▲**).
- The GitHub repo stays `auto-model-public`; renaming it is up to me.

## What did not work / limits
- The rules were wrong on "progetto" (noun) and on trivial requests with `fix`/`crea`/`add`.
- Their dataset is tuned to their own prompt: not a fair comparison.
- Not verified: the `fable` alias, history after the rename, engine-made model changes read as manual changes, the fallback after adding context.

## To do
- Rename the repo (optional) and update the `marketplace add` command.
- Tell users of `auto-model@Gianoooo` to install `auto-model-effort@Gianoooo`.
- Add `author` and a marketplace description (validation warnings).
- Measure again with a dataset written by someone else.
