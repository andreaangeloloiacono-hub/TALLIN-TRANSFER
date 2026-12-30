import Link from "next/link";
import { allPlayers, configProblems, getJoinCode, getSettings, isAdmin, siteOrigin } from "@/lib/server";
import { itDate } from "@/lib/validate";
import { LODGING, TRAVEL, backOf, choiceState, euro, extraNights, outOf, payment, paymentLabel, total } from "@/lib/trip";
import { BACK, CHECKED, FLIGHTS, OUT } from "@/lib/flights";
import { problems, rooms } from "@/lib/rooms";
import { addPlayers, approve, closeJoin, deletePlayer, login, logout, newJoinCode, saveSettings, settle, undoPaid, wipe } from "./actions";
import { Logo, Theme } from "@/app/pass";
import { ActionForm, Confirm, Copy, SecretMaker } from "./ui";
export const dynamic = "force-dynamic";
const ST = { attesa: "In attesa", si: "Parte", no: "Non parte" };

function whatsapp(phone: string, text: string) {
  let n = phone.replace(/[^\d+]/g, "").replace(/^00/, "+");
  // Senza prefisso internazionale si assume un numero italiano.
  if (n && !n.startsWith("+")) n = "39" + n;
  return `https://wa.me/${n.replace("+", "")}?text=${encodeURIComponent(text)}`;
}

export default async function Admin() {
  const bad = configProblems();
  if (bad.length) return (
    <main className="narrow"><h1>Configurazione da completare</h1><div className="card" style={{ marginTop: 16 }}><ul>{bad.map((b) => <li key={b}>{b}</li>)}</ul><p>Correggi in Vercel, Settings, Environment Variables, per l’ambiente Production. Poi ripubblica.</p>{bad.some((b) => !b.startsWith("ADMIN_PASSWORD")) && <SecretMaker />}</div></main>);
  if (!(await isAdmin())) return (
    <main className="narrow"><h1>Area organizzatore</h1><div className="card" style={{ marginTop: 16 }}><ActionForm action={login} button="Entra">
      <div className="field"><label htmlFor="password">Password</label><input id="password" name="password" type="password" required autoComplete="current-password" /></div></ActionForm></div></main>);
  const [s, everyone, origin, code] = await Promise.all([getSettings(), allPlayers(), siteOrigin(), getJoinCode()]);
  const players = everyone.filter((p) => p.approved), waiting = everyone.filter((p) => !p.approved);
  const joinUrl = `${origin}/iscrizione/${code}`;
  const invite = `Ciao a tutti! Per ${s.title} (${itDate(s.start)} – ${itDate(s.end)}) iscrivetevi da qui: guardate voli e costi, confermate se ci siete, scegliete hotel o ostello e inserite i dati entro il ${itDate(s.deadline)}. Tenete pronti codice fiscale e carta d'identità elettronica o passaporto: la carta cartacea non vale per il viaggio. Si paga in contanti. ${joinUrl}`;
  const n = (st: string) => players.filter((p) => p.status === st).length;
  const { pairs, open } = rooms(players);
  const going = players.filter((p) => p.status === "si");
  const groups = [
    ["Biglietti da prendere", going.filter((p) => p.travel === "gruppo")], ["Viaggiano per conto proprio", going.filter((p) => p.travel === "autonomo")],
    ["Hotel", going.filter((p) => p.lodging === "hotel")], ["Ostello", going.filter((p) => p.lodging === "ostello")],
    ["Devono ancora scegliere", going.filter((p) => !p.travel || !p.lodging)],
  ] as const;
  // Quanti biglietti comprare per ogni percorso scelto, solo per chi ha approvato il prezzo attuale.
  const buying = going.filter((p) => p.travel === "gruppo"), ready = buying.filter((p) => choiceState(p, s.costs) === "ok");
  const tickets = ([["Andata", OUT, "out_route"], ["Ritorno", BACK, "back_route"]] as const).map(([t, list, k]) => ({ t, rows: list.map((r) => ({ r, l: ready.filter((p) => (p[k] || "gruppo") === r.id) })).filter((x) => x.l.length) }));
  const nights = buying.filter((p) => extraNights(p).length);
  const money = (c: number | null) => (c === null ? "" : (c / 100).toFixed(2).replace(".", ","));
  const pays = new Map(players.map((p) => [p.id, payment(p, s.costs)]));
  const cash = [...pays.values()].reduce((a, x) => a + x.paid, 0);
  const owed = [...pays.values()].reduce((a, x) => a + Math.max(0, x.diff ?? 0), 0);
  const refund = [...pays.values()].reduce((a, x) => a + Math.max(0, -(x.diff ?? 0)), 0);
  const teams = [...new Set([...s.teams, ...players.map((p) => p.team || "Senza squadra")])].map((t) => {
    const l = players.filter((p) => (p.team || "Senza squadra") === t);
    return { t, going: l.filter((p) => p.status === "si"), wait: l.filter((p) => p.status === "attesa") };
  });
  return (
    <main>
      <Theme s={s} />
      <div className="bar masthead"><Logo /><h1>{s.title}</h1><div className="acts"><a className="btn" href="/admin/export">Scarica elenco Excel (CSV)</a><form action={logout}><button className="ghost">Esci</button></form></div></div>
      <dl className="tally"><div><dt>partono</dt><dd>{n("si")}</dd></div><div><dt>biglietti da prendere</dt><dd>{groups[0][1].length}</dd></div><div><dt>in hotel</dt><dd>{groups[2][1].length}</dd></div><div><dt>in ostello</dt><dd>{groups[3][1].length}</dd></div><div><dt>in attesa</dt><dd>{n("attesa")}</dd></div><div><dt>non partono</dt><dd>{n("no")}</dd></div><div><dt>da controllare</dt><dd>{players.filter((p) => problems(p, s).length).length}</dd></div></dl>

      <section className="card"><h2>Link unico per il gruppo</h2>
        {code ? <><p>Giralo nel gruppo: ognuno si iscrive da solo e tu approvi i nomi.</p><p className="link">{joinUrl}</p>
          <div className="acts"><a className="btn" target="_blank" rel="noreferrer" href={`https://wa.me/?text=${encodeURIComponent(invite)}`}>Manda nel gruppo WhatsApp</a><Copy text={joinUrl} />
            <Confirm action={closeJoin} label="Chiudi iscrizioni" ask="Chiudere le iscrizioni? Il link del gruppo smetterà di funzionare. I link personali restano validi." /></div></>
          : <><p>Le iscrizioni dal gruppo sono chiuse.</p><form action={newJoinCode}><button>Crea link unico</button></form></>}
      </section>

      {waiting.length > 0 && <section className="card"><h2>Iscrizioni da approvare: {waiting.length}</h2><p>Finché non li approvi non entrano in conteggi, camere e file Excel.</p>
        <dl className="rows waiting">{waiting.map((p) => <div key={p.id}><dt><Link href={`/admin/${p.id}`}>{p.name}</Link><br />{p.team}, {p.phone}, {ST[p.status].toLowerCase()}</dt><dd className="acts"><form action={approve.bind(null, p.id)}><button>Approva</button></form>
          <Confirm action={deletePlayer.bind(null, p.id)} label="Rifiuta" ask={`Rifiutare ${p.name} e cancellare i suoi dati?`} /></dd></div>)}</dl></section>}

      <section className="card"><h2>Giocatori</h2>
        {!players.length ? <p>Nessun giocatore approvato. Gira il link unico oppure aggiungi l’elenco qui sotto.</p> :
        <div className="scroll"><table className="players"><thead><tr><th>Nome</th><th>Risposta</th><th>Squadra</th><th>Viaggio e alloggio</th><th>Pagamento in contanti</th><th>Controlli</th><th>Link personale</th></tr></thead><tbody>
          {players.map((p) => { const url = `${origin}/g/${p.token}`, pr = problems(p, s), pay = pays.get(p.id)!; return (
            <tr key={p.id}><td><Link href={`/admin/${p.id}`}>{p.name}</Link></td><td><span className={`tag ${p.status}`}>{ST[p.status]}</span></td><td>{p.team || "—"}</td><td>{p.travel && p.lodging ? <>{p.travel === "gruppo" ? <>Andata {outOf(p.out_route)?.day}{!p.out_route && " (gruppo)"}<br />Ritorno {backOf(p.back_route)?.day}{!p.back_route && " (gruppo)"}</> : TRAVEL[p.travel]}, {LODGING[p.lodging].toLowerCase()}<br />{euro(total(s.costs, p.travel, p.lodging, p))}</> : "—"}</td>
              <td><span className={pay.diff === 0 && pay.paid ? "tag si" : pay.diff ? "tag attesa" : ""}>{paymentLabel(pay)}</span>
                {pay.diff ? <Confirm className="ghost" action={settle.bind(null, p.id, pay.due!, pay.paid)} label={pay.diff < 0 ? "Segna restituito" : pay.paid ? "Segna saldato" : "Segna pagato"} ask={pay.diff < 0 ? `Hai restituito ${euro(-pay.diff)} a ${p.name}?` : `Hai ricevuto ${euro(pay.diff)} in contanti da ${p.name}?`} />
                  : pay.diff === 0 && pay.paid ? <Confirm className="ghost" action={undoPaid.bind(null, p.id)} label="Annulla" ask={`Togliere il pagamento di ${p.name}?`} /> : null}</td>
              <td>{pr.length ? <span className="warn">{pr.join(", ")}</span> : p.data ? "A posto" : "—"}</td>
              <td><div className="acts"><a className="btn" target="_blank" rel="noreferrer" href={whatsapp(p.phone, `Ciao ${p.name.split(" ")[0]}! ${p.status === "si" && choiceState(p, s.costs) !== "ok" ? `Per ${s.title} guarda voli e costi, poi conferma viaggio e alloggio` : `Guarda voli e costi di ${s.title}, conferma se ci sei e inserisci i dati per il viaggio`}${s.deadline ? ` entro il ${itDate(s.deadline)}` : ""}. Il link è solo tuo, non inoltrarlo: ${url}`)}>WhatsApp</a><Copy text={url} /></div></td></tr>); })}
        </tbody></table></div>}
      </section>

      <section className="card" id="biglietti"><h2>Biglietti da comprare: {ready.length}</h2>
        {buying.length > ready.length && <p className="warn">Non comprare ancora per chi deve riconfermare: {buying.filter((p) => !ready.includes(p)).map((p) => p.name).join(", ")}</p>}
        {ready.length === 0 ? <p>Qui vedrai chi va su quale volo, man mano che i giocatori scelgono.</p> : tickets.map(({ t, rows }) => <div key={t}><h3>{t}</h3>{rows.map(({ r, l }) => <div key={r.id}><p><b>{r.day}, {r.title}: {l.length}</b><br />{r.legs.join(", ")}<br />{l.map((p) => p.name).join(", ")}</p></div>)}</div>)}
        {nights.length > 0 && <p className="note">Notti in più da organizzare, non incluse nei totali: {nights.map((p) => `${p.name} (${extraNights(p).join(" e ")})`).join(", ")}</p>}
      </section>

      <section className="card" id="partenze"><h2>Partenze possibili</h2>
        <p>Orari locali e prezzi «da» a persona, solo andata, visti sui siti delle compagnie il {itDate(CHECKED)}. Cambiano spesso: ricontrolla prima di comprare su <a href="https://www.ryanair.com/it/it" target="_blank" rel="noreferrer">Ryanair</a> e <a href="https://www.airbaltic.com" target="_blank" rel="noreferrer">airBaltic</a>.</p>
        {FLIGHTS.map((g) => <div key={g.title}><h3>{g.title}</h3><p>{g.info}</p>
          <div className="scroll"><table className="players flights"><thead><tr><th>Giorno</th><th>Orario</th><th>Tratta</th><th>Compagnia</th><th>Prezzo</th><th>Note</th></tr></thead><tbody>
            {g.list.map((v) => <tr key={v.day + v.airline + v.route}><td>{v.day}</td><td>{v.time ?? "sul sito"}</td><td>{v.route}</td><td>{v.airline}</td><td>{v.price === null ? "sul sito" : `da ${euro(v.price)}`}</td><td>{v.group && <span className="tag si">Volo del gruppo</span>} {v.note}</td></tr>)}
          </tbody></table></div></div>)}
      </section>

      <div className="cols">
        <section className="card"><h2>Cassa contanti</h2><dl className="rows"><div><dt>In cassa</dt><dd>{euro(cash)}</dd></div><div><dt>Da incassare</dt><dd>{euro(owed)}</dd></div>{refund > 0 && <div><dt>Da restituire</dt><dd>{euro(refund)}</dd></div>}</dl></section>
        <section className="card"><h2>Viaggio e alloggio</h2>{groups.map(([t, l]) => <div key={t}><p><b>{t}: {l.length}</b></p>{l.length > 0 && <p>{l.map((p) => p.name).join(", ")}</p>}</div>)}</section>
        <section className="card"><h2>Camere</h2>
          <p><b>Coppie confermate: {pairs.length}</b></p><ul>{pairs.map(([a, b]) => <li key={a.id}>{a.name} + {b.name}{a.lodging && b.lodging ? (a.lodging === b.lodging ? ` (${LODGING[a.lodging].toLowerCase()})` : <span className="warn"> hanno scelto alloggi diversi</span>) : null}</li>)}</ul>
          {open.length > 0 && <><p><b>Da sistemare: {open.length}</b></p><ul>{open.map(({ p, why }) => <li key={p.id}>{p.name}: {why}</li>)}</ul></>}
        </section>
        <section className="card"><h2>Squadre</h2>
          {teams.map(({ t, going, wait }) => <div key={t}><p><b>{t}: {going.length === 1 ? "1 parte" : `${going.length} partono`}{wait.length > 0 && `, ${wait.length} in attesa`}</b></p>{going.length > 0 && <p>{going.map((p) => p.name).join(", ")}</p>}</div>)}
        </section>
      </div>

      <div className="cols">
        <section className="card"><h2>Aggiungi giocatori</h2><ActionForm action={addPlayers} button="Aggiungi e crea i link">
          <div className="field"><label htmlFor="list">Uno per riga: Nome Cognome; telefono; squadra</label><textarea id="list" name="list" rows={6} placeholder={"Mario Rossi; 333 1234567; Fury Milano\nLuca Bianchi"} /><small>Telefono e squadra sono facoltativi. Puoi incollare le colonne da Excel.</small></div></ActionForm></section>
        <section className="card"><h2>Impostazioni</h2><ActionForm key={JSON.stringify(s)} action={saveSettings} button="Salva">
          <div className="field"><label htmlFor="title">Titolo</label><input id="title" name="title" defaultValue={s.title} /></div>
          <div className="field"><label htmlFor="organizer">Società o persona responsabile dei dati</label><input id="organizer" name="organizer" defaultValue={s.organizer} /></div>
          <div className="two">{([["start", "Andata"], ["end", "Ritorno"], ["deadline", "Rispondere entro"]] as const).map(([k, l]) => <div className="field" key={k}><label htmlFor={k}>{l}</label><input id={k} name={k} type="date" defaultValue={s[k]} /></div>)}</div>
          <div className="field"><label htmlFor="teams">Squadre, una per riga</label><textarea id="teams" name="teams" rows={4} defaultValue={s.teams.join("\n")} /></div>
          <h3>Colori della squadra</h3>
          <div className="two"><div className="field"><label htmlFor="brand">Colore principale</label><input id="brand" name="brand" type="color" defaultValue={s.colors.brand} /></div><div className="field"><label htmlFor="accent">Secondo colore</label><input id="accent" name="accent" type="color" defaultValue={s.colors.accent} /></div></div>
          <h3>Costi a persona, in euro</h3>
          <div className="two">{([["out", "Volo Bergamo – Riga"], ["bus", "Bus Riga – Tallinn"], ["back", "Volo Tallinn – Milano"], ["hotel", "Hotel, 2 notti"], ["hostel", "Ostello, 2 notti"], ["insurance", "Assicurazione viaggio e calcio"]] as const).map(([k, l]) => <div className="field" key={k}><label htmlFor={k}>{l}</label><input id={k} name={k} inputMode="decimal" placeholder={k === "hostel" ? "da confermare" : ""} defaultValue={money(s.costs[k])} /></div>)}
          <div className="field"><label htmlFor="hostelName">Nome dell’ostello</label><input id="hostelName" name="hostelName" defaultValue={s.hostelName} /></div></div>
          <h3>Altri voli a scelta, in euro</h3><p>Volo più bus, a persona. Lascia vuoto un prezzo per non proporre quel volo.</p>
          {([["Andata", OUT], ["Ritorno", BACK]] as const).map(([t, list]) => <div className="two" key={t}>{list.filter((r) => r.id !== "gruppo").map((r) => <div className="field" key={r.id}><label htmlFor={`fare-${r.id}`}>{t} {r.day}: {r.title}</label><input id={`fare-${r.id}`} name={`fare-${r.id}`} inputMode="decimal" placeholder="non proposto" defaultValue={money(s.costs.fares[r.id] ?? null)} /></div>)}</div>)}
          <div className="field"><label htmlFor="hostelNote">Descrizione dell’ostello</label><input id="hostelNote" name="hostelNote" placeholder="Es. camerata da 6, colazione esclusa" defaultValue={s.hostelNote} /><small>Se cambi un costo, chi l’aveva già approvato dovrà riconfermare.</small></div></ActionForm></section>
      </div>
      <section className="card"><details><summary>Azzera: cancella tutti i giocatori</summary><p>Elimina per sempre giocatori, dati, pagamenti e link personali. Costi e impostazioni restano. Non si può annullare.</p>
        {everyone.length > 0 && <><p><b>Verranno cancellati: {everyone.length}</b></p><ul>{[...everyone].sort((a, b) => +b.created_at - +a.created_at).map((p) => <li key={p.id}>{p.name}, in elenco dal {p.created_at.toLocaleString("it-IT", { timeZone: "Europe/Rome", dateStyle: "short", timeStyle: "short" })}{p.paid_cents ? `, ha versato ${euro(p.paid_cents)}` : ""}</li>)}</ul></>}
        <ActionForm action={wipe} button="Cancella tutto" className="danger">{code && <label className="check"><input type="checkbox" name="keepLink" value="1" defaultChecked />Tieni attivo il link del gruppo</label>}<div className="field"><label htmlFor="confirm">Scrivi CANCELLA</label><input id="confirm" name="confirm" autoComplete="off" /></div></ActionForm></details></section>
    </main>);
}
