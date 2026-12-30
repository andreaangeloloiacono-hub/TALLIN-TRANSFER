"use client";
import { useState } from "react";
import { BACK, OUT, type Route } from "@/lib/flights";
import { HOTEL, PROGRAM, backOf, backPrice, bed, euro, extraNights, isLodging, isTravel, outOf, outPrice, quoteOf, total, transport, type Choice, type Costs, type Lodging, type Travel } from "@/lib/trip";
import type { Errors, Settings } from "@/lib/validate";

export function Program() {
  return <div className="program">{PROGRAM.map((d) => (
    <section key={d.day}><p className="day">{d.day}</p><h3>{d.title}</h3>
      <ul>{d.legs.map((l) => <li key={l.what}><b className="time">{l.time}</b><span><b>{l.what}</b><small>{l.how}</small></span></li>)}</ul>
    </section>))}
    <p className="lead">Orari locali. Prenotazioni non ancora confermate: orari, prezzi e disponibilità possono cambiare.</p></div>;
}

export function TeamPick({ teams, value, onChange, error }: { teams: string[]; value?: string; onChange?: (t: string) => void; error?: string }) {
  return <><div className="options teams">{teams.map((t) => (
    <label className="option" key={t}><input type="radio" name="team" value={t} required {...(onChange ? { checked: value === t, onChange: () => onChange(t) } : {})} /><b>{t}</b></label>))}</div>
    {error && !value && <p className="msg" role="alert">{error}</p>}</>;
}

const Row = ({ k, v }: { k: string; v: string }) => <div><dt>{k}</dt><dd>{v}</dd></div>;

export function Choices({ s, initial, errors }: { s: Settings; initial?: Partial<Choice>; errors: Errors }) {
  const c: Costs = s.costs;
  const [t, setT] = useState<Travel | null>(isTravel(initial?.travel) ? initial.travel : null);
  const [l, setL] = useState<Lodging | null>(isLodging(initial?.lodging) ? initial.lodging : null);
  const [a, setA] = useState(initial?.out_route && outPrice(c, initial.out_route) !== null ? initial.out_route : "gruppo");
  const [b, setB] = useState(initial?.back_route && backPrice(c, initial.back_route) !== null ? initial.back_route : "gruppo");
  const r = { out_route: a, back_route: b }, extra = t === "gruppo" ? extraNights(r) : [], fly = t === "gruppo" ? transport(c, r) ?? 0 : 0;
  const pick = (name: "out_route" | "back_route", legend: string, list: Route[], price: (c: Costs, id: string) => number | null, on: string, set: (id: string) => void) => (
    <fieldset className="card"><legend>{legend}</legend><div className="options">
      {list.filter((x) => price(c, x.id) !== null).map((x) => <label className="option" key={x.id}><input type="radio" name={name} value={x.id} checked={on === x.id} onChange={() => set(x.id)} />
        <span><b>{x.day}</b><b className="route">{x.title}</b>{x.legs.map((l) => <small key={l}>{l}</small>)}{x.note && <small>{x.note}</small>}{x.extra && <small>Notte di {x.extra} in più, non inclusa</small>}</span><b className="price">{euro(price(c, x.id))}</b></label>)}
    </div></fieldset>);
  const opt = (name: "travel" | "lodging", value: string, on: boolean, set: () => void, title: string, text: string, price: string) => (
    <label className="option"><input type="radio" name={name} value={value} checked={on} onChange={set} /><span><b>{title}</b><small>{text}</small></span><b className="price">{price}</b></label>);
  return (<>
    <fieldset className={errors.travel && !t ? "card field err" : "card"}><legend>Voli e bus</legend>
      <div className="options">
        {opt("travel", "gruppo", t === "gruppo", () => setT("gruppo"), "Scelgo i voli qui", "Andata e ritorno a scelta. I biglietti li prende l’organizzatore", t === "gruppo" ? euro(fly) : "")}
        {opt("travel", "autonomo", t === "autonomo", () => setT("autonomo"), "Viaggio per conto mio", "Ai biglietti penso io", "—")}
      </div>
      {errors.travel && !t && <p className="msg" role="alert">{errors.travel}</p>}
    </fieldset>
    {t === "gruppo" && <>{pick("out_route", "Andata", OUT, outPrice, a, setA)}{pick("back_route", "Ritorno", BACK, backPrice, b, setB)}</>}
    <fieldset className={errors.lodging && !l ? "card field err" : "card"}><legend>Dove dormi</legend>
      <div className="options">
        {opt("lodging", "hotel", l === "hotel", () => setL("hotel"), HOTEL, "2 notti in doppia condivisa, 2 letti singoli. Colazione a buffet e palestra incluse", euro(c.hotel))}
        {opt("lodging", "ostello", l === "ostello", () => setL("ostello"), s.hostelName || "Ostello", "2 notti" + (c.hostel === null ? ". Quando ci sarà il prezzo ti chiederemo di confermare" : s.hostelNote ? `. ${s.hostelNote}` : ""), euro(c.hostel))}
      </div>
      {errors.lodging && !l && <p className="msg" role="alert">{errors.lodging}</p>}
    </fieldset>
    {t && l && <section className="card" aria-live="polite"><h2>Il tuo costo indicativo</h2>
      <input type="hidden" name="quote" value={quoteOf(c, t, l, r)} />
      <dl className="rows">
        {t === "gruppo" && <><Row k={`Andata, ${outOf(a)?.day}`} v={euro(outPrice(c, a))} /><Row k={`Ritorno, ${backOf(b)?.day}`} v={euro(backPrice(c, b))} /></>}
        <Row k={l === "hotel" ? "Hotel, 2 notti con colazione" : "Ostello, 2 notti"} v={euro(bed(c, l))} />
        <Row k="Assicurazione personale, viaggio e calcio" v={euro(c.insurance)} />
        <div className="total"><dt>Totale</dt><dd>{total(c, t, l, r) === null ? `${euro(c.insurance + fly)} + ostello` : euro(total(c, t, l, r))}</dd></div>
      </dl>
      {extra.length > 0 && <p className="note bad">Non è inclusa la notte di {extra.join(" e di ")}: accordati con l’organizzatore.</p>}
      <p className="note">Si paga in contanti all’organizzatore, che segnerà il pagamento.</p>
      <p className="lead">Esclusi bagagli extra, quota torneo, altri pasti e trasferimenti locali.{t === "autonomo" && " Esclusi anche i tuoi biglietti."}</p>
    </section>}
  </>);
}
