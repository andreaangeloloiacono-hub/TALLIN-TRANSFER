import type { Metadata } from "next";
import { cookies } from "next/headers";
import { getJoinCode, getSettings, playerByToken, same } from "@/lib/server";
import { itDate } from "@/lib/validate";
import { ActionForm } from "@/app/admin/ui";
import { Theme } from "@/app/pass";
import { Program } from "@/app/trip";
import { join } from "../actions";
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Trasferta Tallinn: iscriviti", description: "Guarda voli e costi, conferma se ci sei e inserisci i tuoi dati." };

export default async function Join({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const current = await getJoinCode(), mine = (await cookies()).get("mio")?.value;
  const me = mine ? await playerByToken(mine) : null;
  const back = me && <section className="card"><h2>Sei già iscritto come {me.name}</h2><p><a className="btn" href={`/g/${mine}`}>Apri la mia pagina</a></p></section>;
  if (!current || !same(code, current)) return <main className="narrow">{back}<h1>Iscrizioni chiuse</h1><p>Questo link non è più attivo. Scrivi a chi organizza la trasferta.</p></main>;
  const s = await getSettings();
  return (
    <main className="narrow">
      <Theme s={s} />
      <header className="pass"><div className="pass-top"><p>Iscrizione alla trasferta</p><h1>{s.title}</h1></div>
        <dl className="pass-stub"><div><dt>Andata</dt><dd>{itDate(s.start).slice(0, 5)}</dd></div><div><dt>Ritorno</dt><dd>{itDate(s.end).slice(0, 5)}</dd></div><div><dt>Rispondi entro</dt><dd>{itDate(s.deadline).slice(0, 5)}</dd></div></dl></header>
      {back}
      <section className="card"><h2>{me ? "Iscrivi un’altra persona" : "Chi sei?"}</h2>
        <ActionForm action={join.bind(null, code)} button="Continua" className="big">
          <div className="two"><div className="field"><label htmlFor="firstName">Nome</label><input id="firstName" name="firstName" required autoComplete={me ? "off" : "given-name"} /></div>
            <div className="field"><label htmlFor="lastName">Cognome</label><input id="lastName" name="lastName" required autoComplete={me ? "off" : "family-name"} /></div></div>
          <div className="field"><label htmlFor="phone">Telefono</label><input id="phone" name="phone" type="tel" required autoComplete={me ? "off" : "tel"} /><small>Li vede solo {s.organizer || "l’organizzatore"}, per riconoscerti e scriverti. Poi si apre la tua pagina personale.</small></div>
        </ActionForm></section>
      <details className="card" open><summary className="h2">Programma del viaggio</summary><Program /></details>
    </main>);
}
