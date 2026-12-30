# Trasferta Tallinn

Web app per raccogliere presenze, squadra, compagno di stanza e dati di viaggio. Ogni giocatore riceve un link personale; funziona su iPhone e Android e si può aggiungere alla schermata Home.

## Metterla online (Vercel + Neon)
1. Non caricare mai qui password, file `.env` o elenchi di giocatori: vanno solo su Vercel e nel pannello.
2. Su vercel.com importa questo repository.
3. Nel progetto, da Storage, crea un database Postgres (Neon), scegliendo una regione europea: `DATABASE_URL` viene impostata da sola. Scegli una regione europea anche per le funzioni.
4. Aggiungi le variabili `ADMIN_PASSWORD` (almeno 12 caratteri) e `CHIAVE_DATI` (o `APP_SECRET`; almeno 32 caratteri casuali, `openssl rand -hex 32`, oppure il pulsante in `/admin`), poi ripubblica. Conserva la chiave: senza, i dati salvati non si leggono più.
5. Apri `/admin`: compila le impostazioni, incolla l'elenco dei giocatori e manda i link da WhatsApp.

Il programma del viaggio si modifica in `lib/trip.ts`; costi e ostello dal pannello.

Le tabelle si creano da sole al primo accesso.

## Sul computer
Copia `.env.example` in `.env.local`, compilalo, poi `npm install` e `npm run dev`. Test: `npm test`.

## Dati personali
Dati anagrafici, documenti e telefoni sono cifrati nel database (AES-256-GCM); nomi, squadre e abbinamenti no. Il file CSV esportato è in chiaro: conservalo con cura. A trasferta finita usa «Cancella tutti i dati» e cancella anche i CSV e i backup.
