import type { Metadata } from "next";
import { playerByToken, getSettings, q } from "@/lib/server";
import { DOCS, itDate, today } from "@/lib/validate";
import { Pass } from "@/app/pass";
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
  const mates = await q<{ id: string; name: string }>("select id, name from players where id<>$1 and status<>'no' order by lower(name)", [p.id]);
  const d = p.data;
  const summary = d && {
    team: p.team,
    roommate: mates.find((m) => m.id === p.roommate_id)?.name ?? "Nessuna preferenza",
    doc: `${DOCS[d.docType]} ${mask(d.docNumber)}`,
    expiry: itDate(d.docExpiry),
    cf: d.cf ? mask(d.cf) : "Non italiano",
    codeLabel: d.cf ? "codice fiscale" : "numero del documento",
    expiring: !!s.end && d.docExpiry < s.end,
  };
  return (
    <main className="narrow">
      <Pass s={s} name={p.name} status={p.status} />
      {s.deadline && p.status === "attesa" && (
        <p className={s.deadline < today() ? "note bad" : "note"}>
          {s.deadline < today() ? `Il termine era il ${itDate(s.deadline)}: compila subito.` : `Rispondi entro il ${itDate(s.deadline)}.`}
        </p>
      )}
      <PlayerFlow token={token} settings={s} name={p.name} team={p.team} status={p.status} mates={mates} summary={summary} />
    </main>
  );
}
