import { headers } from "next/headers";
import Link from "next/link";
import { allPlayers, getSettings, isAdmin } from "@/lib/server";
import { itDate } from "@/lib/validate";
import { LODGING, TRAVEL, choiceState, euro, payment, paymentLabel, total } from "@/lib/trip";
import { problems, rooms } from "@/lib/rooms";
import { addPlayers, login, logout, saveSettings, settle, undoPaid, wipe } from "./actions";
import { ActionForm, Confirm, Copy } from "./ui";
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
  const going = players.filter((p) => p.status === "si");
  const groups = [
    ["Biglietti da prendere", going.filter((p) => p.travel === "gruppo")], ["Viaggiano per conto proprio", going.filter((p) => p.travel === "autonomo")],
    ["Hotel", going.filter((p) => p.lodging === "hotel")], ["Ostello", going.filter((p) => p.lodging === "ostello")],
    ["Devono ancora scegliere", going.filter((p) => !p.travel || !p.lodging)],
  ] as const;
  const money = (c: number | null) => (c === null ? "" : (c / 100).toFixed(2).replace(".", ","));
  const pays = new Map(players.map((p) => [p.id, payment(p, s.costs)]));
  const cash = [...pays.values()].reduce((a, x) => a + x.paid, 0);
  const owed = [...pays.values()].reduce((a, x) => a + Math.max(0, x.diff ?? 0), 0);
  const refund = [...pays.values()].reduce((a, x) => a + Math.max(0, -(x.diff ?? 0)), 0);
  const teams = Map.groupBy(players.filter((p) => p.status === "si"), (p) => p.team);
  return (
    <main>
      <div className="bar"><h1>{s.title}</h1><div className="acts"><a className="btn" href="/admin/export">Scarica elenco Excel (CSV)</a><form action={logout}><button className="ghost">Esci</button></form></div></div>
      <dl className="tally"><div><dt>partono</dt><dd>{n("si")}</dd></div><div><dt>con i voli del gruppo</dt><dd>{groups[0][1].length}</dd></div><div><dt>in hotel</dt><dd>{groups[2][1].length}</dd></div><div><dt>in ostello</dt><dd>{groups[3][1].length}</dd></div><div><dt>in attesa</dt><dd>{n("attesa")}</dd></div><div><dt>non partono</dt><dd>{n("no")}</dd></div><div><dt>da controllare</dt><dd>{players.filter((p) => problems(p, s).length).length}</dd></div></dl>

      <section className="card"><h2>Giocatori</h2>
        {!players.length ? <p>Nessun giocatore. Aggiungi l’elenco qui sotto: ognuno avrà il suo link.</p> :
        <div className="scroll"><table className="players"><thead><tr><th>Nome</th><th>Risposta</th><th>Squadra</th><th>Viaggio e alloggio</th><th>Pagamento in contanti</th><th>Controlli</th><th>Link personale</th></tr></thead><tbody>
          {players.map((p) => { const url = `${origin}/g/${p.token}`, pr = problems(p, s), pay = pays.get(p.id)!; return (
            <tr key={p.id}><td><Link href={`/admin/${p.id}`}>{p.name}</Link></td><td><span className={`tag ${p.status}`}>{ST[p.status]}</span></td><td>{p.team || "—"}</td><td>{p.travel && p.lodging ? <>{TRAVEL[p.travel]}, {LODGING[p.lodging].toLowerCase()}<br />{euro(total(s.costs, p.travel, p.lodging))}</> : "—"}</td>
              <td><span className={pay.diff === 0 && pay.paid ? "tag si" : pay.diff ? "tag attesa" : ""}>{paymentLabel(pay)}</span>
                {pay.diff ? <Confirm className="ghost" action={settle.bind(null, p.id, pay.due!, pay.paid)} label={pay.diff < 0 ? "Segna restituito" : pay.paid ? "Segna saldato" : "Segna pagato"} ask={pay.diff < 0 ? `Hai restituito ${euro(-pay.diff)} a ${p.name}?` : `Hai ricevuto ${euro(pay.diff)} in contanti da ${p.name}?`} />
                  : pay.diff === 0 && pay.paid ? <Confirm className="ghost" action={undoPaid.bind(null, p.id)} label="Annulla" ask={`Togliere il pagamento di ${p.name}?`} /> : null}</td>
              <td>{pr.length ? <span className="warn">{pr.join(", ")}</span> : p.data ? "A posto" : "—"}</td>
              <td><div className="acts"><a className="btn" target="_blank" rel="noreferrer" href={whatsapp(p.phone, `Ciao ${p.name.split(" ")[0]}! ${p.status === "si" && choiceState(p, s.costs) !== "ok" ? `Per ${s.title} guarda voli e costi, poi conferma viaggio e alloggio` : `Guarda voli e costi di ${s.title}, conferma se ci sei e inserisci i dati per il viaggio`}${s.deadline ? ` entro il ${itDate(s.deadline)}` : ""}. Il link è solo tuo, non inoltrarlo: ${url}`)}>WhatsApp</a><Copy text={url} /></div></td></tr>); })}
        </tbody></table></div>}
      </section>

      <div className="cols">
        <section className="card"><h2>Cassa contanti</h2><dl className="rows"><div><dt>In cassa</dt><dd>{euro(cash)}</dd></div><div><dt>Da incassare</dt><dd>{euro(owed)}</dd></div>{refund > 0 && <div><dt>Da restituire</dt><dd>{euro(refund)}</dd></div>}</dl></section>
        <section className="card"><h2>Viaggio e alloggio</h2>{groups.map(([t, l]) => <div key={t}><p><b>{t}: {l.length}</b></p>{l.length > 0 && <p>{l.map((p) => p.name).join(", ")}</p>}</div>)}</section>
        <section className="card"><h2>Camere</h2>
          <p><b>Coppie confermate: {pairs.length}</b></p><ul>{pairs.map(([a, b]) => <li key={a.id}>{a.name} + {b.name}{a.lodging && b.lodging ? (a.lodging === b.lodging ? ` (${LODGING[a.lodging].toLowerCase()})` : <span className="warn"> hanno scelto alloggi diversi</span>) : null}</li>)}</ul>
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
          <div className="field"><label htmlFor="teams">Squadre, una per riga</label><textarea id="teams" name="teams" rows={4} defaultValue={s.teams.join("\n")} /></div>
          <h3>Costi a persona, in euro</h3>
          <div className="two">{([["out", "Volo Bergamo – Riga"], ["bus", "Bus Riga – Tallinn"], ["back", "Volo Tallinn – Milano"], ["hotel", "Hotel, 2 notti"], ["hostel", "Ostello, 2 notti"]] as const).map(([k, l]) => <div className="field" key={k}><label htmlFor={k}>{l}</label><input id={k} name={k} inputMode="decimal" placeholder={k === "hostel" ? "da confermare" : ""} defaultValue={money(s.costs[k])} /></div>)}
          <div className="field"><label htmlFor="hostelName">Nome dell’ostello</label><input id="hostelName" name="hostelName" defaultValue={s.hostelName} /></div></div>
          <div className="field"><label htmlFor="hostelNote">Descrizione dell’ostello</label><input id="hostelNote" name="hostelNote" placeholder="Es. camerata da 6, colazione esclusa" defaultValue={s.hostelNote} /><small>Se cambi un costo, chi l’aveva già approvato dovrà riconfermare.</small></div></ActionForm></section>
      </div>
      <section className="card"><details><summary>Trasferta finita: cancella tutti i dati</summary><p>Elimina per sempre giocatori, documenti e link. Non si può annullare.</p><ActionForm action={wipe} button="Cancella tutto" className="danger"><div className="field"><label htmlFor="confirm">Scrivi CANCELLA</label><input id="confirm" name="confirm" autoComplete="off" /></div></ActionForm></details></section>
    </main>);
}
