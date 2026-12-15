// Casi per il test del classificatore: prompt e scelta attesa (etichette mie, da rivedere).
export const CASES: { prompt: string; model: string; effort: string }[] = [
 {
  "prompt": "Crea una mod che sceglie il modello e l'effort in base alla richiesta.",
  "model": "sonnet",
  "effort": "medium"
 },
 {
  "prompt": "Posso caricarla su github e fare in modo che sia sempre attiva ed automatica in ogni sessione e in ogni chat?",
  "model": "sonnet",
  "effort": "medium"
 },
 {
  "prompt": "Guidami passo passo per l'installazione",
  "model": "haiku",
  "effort": "low"
 },
 {
  "prompt": "Esiste una mod per claude che si chiama effort optimizer, la conosci?",
  "model": "haiku",
  "effort": "low"
 },
 {
  "prompt": "Riesci a scansionarle entrambe?",
  "model": "sonnet",
  "effort": "medium"
 },
 {
  "prompt": "Ora che le hai scansionate le puoi confrontare con la mia mod?",
  "model": "sonnet",
  "effort": "medium"
 },
 {
  "prompt": "Si implementa il punto 1. Inoltre aggiungi un messaggio che mi informa di che modello e che effort stai usando",
  "model": "sonnet",
  "effort": "medium"
 },
 {
  "prompt": "Il dataset impara dallo storico? O sono un set di domande/risposte che faccio una volta?",
  "model": "haiku",
  "effort": "low"
 },
 {
  "prompt": "Fammi un esempio grafico del toast per favore",
  "model": "haiku",
  "effort": "low"
 },
 {
  "prompt": "Come sarebbe il pannello fisso in alto?",
  "model": "haiku",
  "effort": "low"
 },
 {
  "prompt": "Può essere qualcosa legato alla tua risposta, che resta sempre visibile nella chat (sotto la risposta), con i tasti per effort, modello e modalità?",
  "model": "sonnet",
  "effort": "medium"
 },
 {
  "prompt": "Ok procedi con il dataset fisso e con le richieste che ho fatto prima",
  "model": "sonnet",
  "effort": "medium"
 },
 {
  "prompt": "ciao",
  "model": "haiku",
  "effort": "low"
 },
 {
  "prompt": "grazie",
  "model": "haiku",
  "effort": "low"
 },
 {
  "prompt": "Scrivi una funzione che ordina una lista di numeri e restituisce i duplicati",
  "model": "sonnet",
  "effort": "medium"
 },
 {
  "prompt": "Fai il debug di questo crash in produzione",
  "model": "opus",
  "effort": "high"
 },
 {
  "prompt": "Traduci questa frase in inglese",
  "model": "haiku",
  "effort": "low"
 },
 {
  "prompt": "Ricordami cosa mi avevi proposto con l'opzione B",
  "model": "haiku",
  "effort": "low"
 },
 // Neutral cases (labels by Claude, review them)
 {
  "prompt": "Scrivi una funzione che calcola il fattoriale di un numero",
  "model": "sonnet",
  "effort": "medium"
 },
 {
  "prompt": "Quanto fa 17 per 23?",
  "model": "haiku",
  "effort": "low"
 },
 {
  "prompt": "Spiegami cosa fa una foreign key in SQL",
  "model": "haiku",
  "effort": "low"
 },
 {
  "prompt": "Il mio servizio va in deadlock quando due thread aggiornano lo stesso record, come lo risolvo?",
  "model": "opus",
  "effort": "high"
 },
 {
  "prompt": "Rinomina la variabile usr in user in tutto il progetto",
  "model": "haiku",
  "effort": "low"
 },
 {
  "prompt": "Progetta l'architettura di un sistema di pagamenti multi-valuta con requisiti di consistenza forte",
  "model": "opus",
  "effort": "high"
 },
 {
  "prompt": "Traduci in inglese: il file è stato salvato correttamente",
  "model": "haiku",
  "effort": "low"
 },
 {
  "prompt": "Aggiungi un test unitario per la funzione parseDate",
  "model": "sonnet",
  "effort": "medium"
 },
 {
  "prompt": "Perché il mio endpoint restituisce 500 solo in produzione? Log: TypeError: cannot read property id of undefined at handler.js:42",
  "model": "sonnet",
  "effort": "medium"
 },
 {
  "prompt": "Fai una revisione di sicurezza del codice di autenticazione JWT",
  "model": "opus",
  "effort": "high"
 },
 {
  "prompt": "Crea un file CSV con 50 nomi italiani fittizi per test",
  "model": "haiku",
  "effort": "low"
 },
 {
  "prompt": "Riscrivi in inglese la sezione installazione del README",
  "model": "sonnet",
  "effort": "medium"
 },
 {
  "prompt": "Qual è la capitale della Francia?",
  "model": "haiku",
  "effort": "low"
 },
 {
  "prompt": "Ottimizza la query che impiega 40 secondi su una tabella da 10 milioni di righe",
  "model": "opus",
  "effort": "high"
 },
 {
  "prompt": "Metti in ordine alfabetico questa lista di 30 parole",
  "model": "haiku",
  "effort": "low"
 },
 {
  "prompt": "Migra il database da MySQL a PostgreSQL per tutti i servizi, senza downtime, in autonomia",
  "model": "opus",
  "effort": "high"
 },
 {
  "prompt": "Grazie mille!",
  "model": "haiku",
  "effort": "low"
 },
 {
  "prompt": "Aggiungi il campo email al form di registrazione e validalo lato server",
  "model": "sonnet",
  "effort": "medium"
 },
 {
  "prompt": "Il worker di coda processa i messaggi due volte in certi casi di retry: capisci perché?",
  "model": "opus",
  "effort": "high"
 },
 {
  "prompt": "Converti questo JSON in YAML: {\"a\":1,\"b\":[2,3]}",
  "model": "haiku",
  "effort": "low"
 },
 {
  "prompt": "Scrivi un piano di test di carico per l'API di checkout",
  "model": "sonnet",
  "effort": "medium"
 },
 {
  "prompt": "Riassumi questo articolo in tre punti",
  "model": "haiku",
  "effort": "low"
 },
 {
  "prompt": "Scrivi uno script bash che sposta i log più vecchi di 7 giorni in un archivio",
  "model": "sonnet",
  "effort": "medium"
 },
 {
  "prompt": "Valuta se conviene passare da un monolite a microservizi per un team di 4 persone",
  "model": "opus",
  "effort": "high"
 },
 {
  "prompt": "Quanti giorni mancano al 25 dicembre?",
  "model": "haiku",
  "effort": "low"
 },
 {
  "prompt": "Correggi il typo 'recieve' nel file messages.md",
  "model": "haiku",
  "effort": "low"
 },
 {
  "prompt": "Implementa il refresh token rotation con rilevamento del riuso",
  "model": "opus",
  "effort": "high"
 },
 {
  "prompt": "Dimmi cosa significa ACID",
  "model": "haiku",
  "effort": "low"
 },
 {
  "prompt": "Scrivi la documentazione API per i tre endpoint in src/api/users.ts",
  "model": "sonnet",
  "effort": "medium"
 },
 {
  "prompt": "Ricerca approfondita: confronta i principali framework di inferenza LLM per edge computing, con benchmark e trade-off",
  "model": "opus",
  "effort": "high"
 },
 {
  "prompt": "Aggiungi un pulsante di logout nell'header",
  "model": "sonnet",
  "effort": "medium"
 },
 {
  "prompt": "Perché il test flaky fallisce una volta su dieci?",
  "model": "opus",
  "effort": "high"
 },
 {
  "prompt": "Crea un'icona SVG semplice di una casa",
  "model": "sonnet",
  "effort": "medium"
 },
 {
  "prompt": "Elenca i comandi git per annullare l'ultimo commit",
  "model": "haiku",
  "effort": "low"
 },
 {
  "prompt": "Refactora il modulo di pagamento in tre livelli senza cambiare il comportamento",
  "model": "opus",
  "effort": "high"
 },
 {
  "prompt": "Imposta ESLint nel progetto con la regola no-unused-vars",
  "model": "sonnet",
  "effort": "medium"
 },
 {
  "prompt": "Ricordami di chiamare il cliente domani",
  "model": "haiku",
  "effort": "low"
 },
 {
  "prompt": "Analizza le cause di un memory leak in un processo Node che cresce di 1GB al giorno",
  "model": "opus",
  "effort": "high"
 },
 {
  "prompt": "Scrivi una mail di follow-up al cliente dopo la demo",
  "model": "sonnet",
  "effort": "medium"
 },
 {
  "prompt": "Confronta due librerie per i grafici in React e scegli quella giusta per una dashboard con 20 widget",
  "model": "opus",
  "effort": "high"
 }
]
