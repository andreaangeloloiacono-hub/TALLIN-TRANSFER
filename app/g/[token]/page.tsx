import type { Metadata } from "next";
import { playerByToken, getSettings, q, siteOrigin } from "@/lib/server";
import { DOCS, itDate, today } from "@/lib/validate";
import { LODGING, TRAVEL, backOf, choiceState, euro, extraNights, outOf, payment, paymentLabel, returnDate, routeText, total } from "@/lib/trip";
import { Copy } from "@/app/admin/ui";
import { Pass, Theme } from "@/app/pass";
import { Program } from "@/app/trip";
import { PlayerFlow } from "./form";

export const dynamic = "force-dynamic";
type P = { params: Promise<{ token: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { token } = await params;
  return { manifest: `/g/${encodeURIComponent(token)}/manifest.webmanifest` };
}
const mask = (s: string) => (s ? "•••• " + s.slice(-4) : "");

export default async function Page({ params }: P) {
  const { token } = await params;
  const p = await playerByToken(token);
  if (!p) return <main className="narrow"><h1>Link non valido</h1><p>Forse è stato sostituito o copiato a metà. Chiedi un nuovo link a chi organizza la trasferta.</p></main>;
  const s = await getSettings();
  // Chi non è ancora approvato non vede i nomi degli altri.
  const mates = p.approved ? await q<{ id: string; name: string }>("select id, name from players where id<>$1 and status<>'no' and approved order by lower(name)", [p.id]) : [];
  const d = p.data;
  const summary = d && {
    team: p.team,
    travel: p.travel ? TRAVEL[p.travel] : "da scegliere",
    out: p.travel === "gruppo" ? routeText(outOf(p.out_route)) : "",
    back: p.travel === "gruppo" ? routeText(backOf(p.back_route)) : "",
    extra: p.travel === "gruppo" ? extraNights(p).join(" e ") : "",
    paid: paymentLabel(payment(p, s.costs)),
    lodging: p.lodging ? (p.lodging === "ostello" && s.hostelName) || LODGING[p.lodging] : "da scegliere",
    cost: p.travel && p.lodging ? euro(total(s.costs, p.travel, p.lodging, p)) : "—",
    roommate: mates.find((m) => m.id === p.roommate_id)?.name ?? p.roommate_name ?? "Nessuna preferenza",
    doc: `${DOCS[d.docType]} ${mask(d.docNumber)}`,
    expiry: itDate(d.docExpiry),
    cf: d.cf ? mask(d.cf) : "Non italiano",
    codeLabel: d.cf ? "codice fiscale" : "numero del documento",
    expiring: !!s.end && d.docExpiry < returnDate(s.end, p),
  };
  return (
    <main className="narrow">
      <Theme s={s} />
      <Pass s={s} name={p.name} status={p.status} />
      {!p.approved && <div className="card"><h2>{p.status === "attesa" ? "Passo 2 di 2: completa i tuoi dati" : "Iscrizione ricevuta"}</h2><p>{p.status === "attesa" && "Compila qui sotto voli, hotel o ostello, codice fiscale e documento, poi invia. "}Questa è la tua pagina personale: salva il link per tornarci. L’organizzatore approverà il tuo nome.</p><Copy text={`${await siteOrigin()}/g/${token}`} label="Copia il mio link" /></div>}
      {s.deadline && (p.status === "attesa" || (p.status === "si" && choiceState(p, s.costs) !== "ok")) && (
        <p className={s.deadline < today() ? "note bad" : "note"}>
          {s.deadline < today() ? `Il termine era il ${itDate(s.deadline)}: rispondi subito.` : `Rispondi entro il ${itDate(s.deadline)}.`}
        </p>
      )}
      {p.status === "si" && <details className="card" open={choiceState(p, s.costs) !== "ok"}><summary className="h2">Programma del gruppo</summary><Program /></details>}
      <PlayerFlow joined={!p.approved} choice={{ travel: p.travel, lodging: p.lodging, quote: p.quote, out_route: p.out_route, back_route: p.back_route }} choiceState={choiceState(p, s.costs)} token={token} settings={s} name={p.name} team={p.team} status={p.status} mates={mates} summary={summary} />
    </main>
  );
}
