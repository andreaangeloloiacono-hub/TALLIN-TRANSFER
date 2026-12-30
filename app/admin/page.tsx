import { headers } from "next/headers";
import Link from "next/link";
import { allPlayers, getSettings, isAdmin } from "@/lib/server";
import { itDate } from "@/lib/validate";
import { problems, rooms } from "@/lib/rooms";
import { addPlayers, login, logout, saveSettings, wipe } from "./actions";
import { ActionForm, Copy } from "./ui";
export const dynamic = "force-dynamic";
const ST = { attesa: "In attesa", si: "Parte", no: "Non parte" };

function whatsapp(phone: string, text: string) {
  let n = phone.replace(/[^\d+]/g, "").replace(/^00/, "+");
  // Senza prefisso internazionale si assume un numero italiano.
  if (n && !n.startsWith("+")) n = "39" + n;
  return `https://wa.me/${n.replace("+", "")}?text=${encodeURIComponent(text)}`;
}

export default async function Admin() {
  if (!(await isAdmin())) return (
    <main className="narrow"><h1>Area organizzatore</h1><div className="card" style={{ marginTop: 16 }}><ActionForm action={login} button="Entra">
      <div className="field"><label htmlFor="password">Password</label><input id="password" name="password" type="password" required autoComplete="current-password" /></div></ActionForm></div></main>);
  const [s, players, h] = await Promise.all([getSettings(), allPlayers(), headers()]);
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const origin = `${h.get("x-forwarded-proto") ?? "http"}://${host}`;
  const n = (st: string) => players.filter((p) => p.status === st).length;
  const { pairs, open } = rooms(players);
  const teams = Map.groupBy(players.filter((p) => p.status === "si"), (p) => p.team);
  return (
    <main>
      <div className="bar"><h1>{s.title}</h1><div className="acts"><a className="btn" href="/admin/export">Scarica elenco Excel (CSV)</a><form action={logout}><button className="ghost">Esci</button></form></div></div>
      <dl className="tally"><div><dt>partono</dt><dd>{n("si")}</dd></div><div><dt>in attesa</dt><dd>{n("attesa")}</dd></div><div><dt>non partono</dt><dd>{n("no")}</dd></div><div><dt>da controllare</dt><dd>{players.filter((p) => problems(p, s).length).length}</dd></div></dl>

      <section className="card"><h2>Giocatori</h2>
        {!players.length ? <p>Nessun giocatore. Aggiungi l’elenco qui sotto: ognuno avrà il suo link.</p> :
        <div className="scroll"><table className="players"><thead><tr><th>Nome</th><th>Risposta</th><th>Squadra</th><th>Controlli</th><th>Link personale</th></tr></thead><tbody>
          {players.map((p) => { const url = `${origin}/g/${p.token}`, pr = problems(p, s); return (
            <tr key={p.id}><td><Link href={`/admin/${p.id}`}>{p.name}</Link></td><td><span className={`tag ${p.status}`}>{ST[p.status]}</span></td><td>{p.team || "—"}</td>
              <td>{pr.length ? <span className="warn">{pr.join(", ")}</span> : p.data ? "A posto" : "—"}</td>
              <td><div className="acts"><a className="btn" target="_blank" rel="noreferrer" href={whatsapp(p.phone, `Ciao ${p.name.split(" ")[0]}! Conferma se ci sei per ${s.title} e inserisci i dati per il viaggio${s.deadline ? ` entro il ${itDate(s.deadline)}` : ""}. Il link è solo tuo, non inoltrarlo: ${url}`)}>WhatsApp</a><Copy text={url} /></div></td></tr>); })}
        </tbody></table></div>}
      </section>

      <div className="cols">
        <section className="card"><h2>Camere</h2>
          <p><b>Coppie confermate: {pairs.length}</b></p><ul>{pairs.map(([a, b]) => <li key={a.id}>{a.name} + {b.name}</li>)}</ul>
          {open.length > 0 && <><p><b>Da sistemare: {open.length}</b></p><ul>{open.map(({ p, why }) => <li key={p.id}>{p.name}: {why}</li>)}</ul></>}
        </section>
        <section className="card"><h2>Squadre</h2>{!teams.size && <p>Ancora nessuna conferma.</p>}
          {[...teams].map(([t, l]) => <div key={t}><p><b>{t} ({l.length})</b></p><ul>{l.map((p) => <li key={p.id}>{p.name}</li>)}</ul></div>)}
        </section>
      </div>

      <div className="cols">
        <section className="card"><h2>Aggiungi giocatori</h2><ActionForm action={addPlayers} button="Aggiungi e crea i link">
          <div className="field"><label htmlFor="list">Uno per riga: Nome Cognome; telefono; squadra</label><textarea id="list" name="list" rows={6} placeholder={"Mario Rossi; 333 1234567; Over 35\nLuca Bianchi"} /><small>Telefono e squadra sono facoltativi. Puoi incollare le colonne da Excel.</small></div></ActionForm></section>
        <section className="card"><h2>Impostazioni</h2><ActionForm key={JSON.stringify(s)} action={saveSettings} button="Salva">
          <div className="field"><label htmlFor="title">Titolo</label><input id="title" name="title" defaultValue={s.title} /></div>
          <div className="field"><label htmlFor="organizer">Società o persona responsabile dei dati</label><input id="organizer" name="organizer" defaultValue={s.organizer} /></div>
          <div className="two">{([["start", "Andata"], ["end", "Ritorno"], ["deadline", "Rispondere entro"]] as const).map(([k, l]) => <div className="field" key={k}><label htmlFor={k}>{l}</label><input id={k} name={k} type="date" defaultValue={s[k]} /></div>)}</div>
          <div className="field"><label htmlFor="teams">Squadre, una per riga</label><textarea id="teams" name="teams" rows={4} defaultValue={s.teams.join("\n")} /></div></ActionForm></section>
      </div>
      <section className="card"><details><summary>Trasferta finita: cancella tutti i dati</summary><p>Elimina per sempre giocatori, documenti e link. Non si può annullare.</p><ActionForm action={wipe} button="Cancella tutto" className="danger"><div className="field"><label htmlFor="confirm">Scrivi CANCELLA</label><input id="confirm" name="confirm" autoComplete="off" /></div></ActionForm></details></section>
    </main>);
}
