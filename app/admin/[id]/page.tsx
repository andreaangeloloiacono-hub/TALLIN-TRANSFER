import Link from "next/link";
import { notFound } from "next/navigation";
import { allPlayers, getSettings, requireAdmin } from "@/lib/server";
import { LODGING, TRAVEL, backOf, outOf, payment, paymentLabel, routeText } from "@/lib/trip";
import { DOCS, FIELDS, itDate, type Key } from "@/lib/validate";
import { mateLabel, problems } from "@/lib/rooms";
import { deletePlayer, resetPlayer } from "../actions";
import { Theme } from "@/app/pass";
import { Confirm } from "../ui";
export const dynamic = "force-dynamic";
export default async function Detail({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const players = await allPlayers();
  const p = players.find((x) => x.id === id);
  if (!p) notFound();
  const s = await getSettings(), pr = problems(p, s), d = p.data;
  const show = (k: Key) => (k === "docType" ? DOCS[d![k]] : /^(birthDate|docIssued|docExpiry)$/.test(k) ? itDate(d![k]) : d![k]);
  return (
    <main className="narrow"><Theme s={s} /><p><Link href="/admin">Torna all’elenco</Link></p><h1>{p.name}</h1>
      {pr.length > 0 && <p className="note bad" style={{ marginTop: 12 }}>Da controllare: {pr.join(", ")}</p>}
      <section className="card" style={{ marginTop: 12 }}>{!d ? <p>{p.status === "no" ? "Ha risposto che non parte." : "Non ha ancora risposto."}</p> :
        <dl className="rows"><div><dt>Squadra</dt><dd>{p.team}</dd></div><div><dt>Viaggio</dt><dd>{p.travel ? TRAVEL[p.travel] : "Da scegliere"}</dd></div>{p.travel === "gruppo" && <><div><dt>Andata</dt><dd>{routeText(outOf(p.out_route))}</dd></div><div><dt>Ritorno</dt><dd>{routeText(backOf(p.back_route))}</dd></div></>}<div><dt>Alloggio</dt><dd>{p.lodging ? LODGING[p.lodging] : "Da scegliere"}</dd></div><div><dt>Pagamento in contanti</dt><dd>{paymentLabel(payment(p, s.costs))}{p.paid_at && `, ${p.paid_at.toLocaleDateString("it-IT", { timeZone: "Europe/Rome" })}`}</dd></div><div><dt>Compagno di stanza</dt><dd>{mateLabel(p, players)}</dd></div>
          {(Object.keys(FIELDS) as Key[]).filter((k) => k !== "noCf" && d[k]).map((k) => <div key={k}><dt>{FIELDS[k]}</dt><dd>{show(k)}</dd></div>)}
          <div><dt>Inviato il</dt><dd>{p.submitted_at?.toLocaleString("it-IT", { timeZone: "Europe/Rome", dateStyle: "short", timeStyle: "short" })}</dd></div></dl>}</section>
      <div className="acts">
        <Confirm action={resetPlayer.bind(null, p.id)} label="Azzera e crea nuovo link" ask={`Cancellare la risposta di ${p.name}? Il vecchio link smetterà di funzionare.`} />
        <Confirm action={deletePlayer.bind(null, p.id)} label="Elimina giocatore" ask={`Eliminare ${p.name} e tutti i suoi dati?`} />
      </div></main>);
}
