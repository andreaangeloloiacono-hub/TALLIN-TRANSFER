import type { Metadata } from "next";
import { cookies } from "next/headers";
import { getJoinCode, getSettings, playerByToken, same, siteOrigin } from "@/lib/server";
import { itDate } from "@/lib/validate";
import { ActionForm } from "@/app/admin/ui";
import { Logo, Theme } from "@/app/pass";
import { Program, TeamPick } from "@/app/trip";
import { join } from "../actions";
export const dynamic = "force-dynamic";
export async function generateMetadata(): Promise<Metadata> {
  const title = "Trasferta Tallinn: iscriviti", description = "8-A-Side Cup, 5-7 marzo 2027. Scegli la squadra, guarda voli e costi, inserisci i tuoi dati.";
  return { title, description, openGraph: { title, description, images: [{ url: `${await siteOrigin()}/anteprima.png`, width: 1200, height: 630 }] } };
}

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
      <header className="pass"><div className="pass-top"><Logo /><p>Iscrizione alla trasferta</p><h1>{s.title}</h1></div>
        <dl className="pass-stub"><div><dt>Andata</dt><dd>{itDate(s.start).slice(0, 5)}</dd></div><div><dt>Ritorno</dt><dd>{itDate(s.end).slice(0, 5)}</dd></div><div><dt>Rispondi entro</dt><dd>{itDate(s.deadline).slice(0, 5)}</dd></div></dl></header>
      {back}
      <section className="card"><p className="note"><b>Passo 1 di 2.</b> Dopo «Continua» inserisci codice fiscale, documento e gli altri dati, e scegli voli e hotel o ostello.</p>{me && <h2>Iscrivi un’altra persona</h2>}
        <ActionForm action={join.bind(null, code)} button="Continua con i tuoi dati" className="big">
          <fieldset className="plain"><legend>1. Per quale squadra giochi?</legend><TeamPick teams={s.teams} /></fieldset>
          <h2 style={{ marginBottom: 10 }}>2. Chi sei?</h2>
          <div className="two"><div className="field"><label htmlFor="firstName">Nome</label><input id="firstName" name="firstName" required autoComplete={me ? "off" : "given-name"} /></div>
            <div className="field"><label htmlFor="lastName">Cognome</label><input id="lastName" name="lastName" required autoComplete={me ? "off" : "family-name"} /></div></div>
          <div className="field"><label htmlFor="phone">Telefono</label><input id="phone" name="phone" type="tel" required autoComplete={me ? "off" : "tel"} /><small>Li vede solo {s.organizer || "l’organizzatore"}, per riconoscerti e scriverti. Poi si apre la tua pagina personale.</small></div>
        </ActionForm></section>
      <details className="card" open><summary className="h2">Programma del viaggio</summary><Program /></details>
    </main>);
}
