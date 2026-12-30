"use client";
import { useState } from "react";
import { HOTEL, PROGRAM, bed, euro, isLodging, isTravel, quoteOf, total, transport, type Choice, type Costs, type Lodging, type Travel } from "@/lib/trip";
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
  const opt = (name: "travel" | "lodging", value: string, on: boolean, set: () => void, title: string, text: string, price: string) => (
    <label className="option"><input type="radio" name={name} value={value} checked={on} onChange={set} /><span><b>{title}</b><small>{text}</small></span><b className="price">{price}</b></label>);
  return (<>
    <fieldset className={errors.travel && !t ? "card field err" : "card"}><legend>Voli e bus</legend>
      <div className="options">
        {opt("travel", "gruppo", t === "gruppo", () => setT("gruppo"), "Approvo e viaggio con il gruppo", "Prendo i voli e il bus del programma", euro(transport(c)))}
        {opt("travel", "autonomo", t === "autonomo", () => setT("autonomo"), "Viaggio per conto mio", "Ai biglietti penso io", "—")}
      </div>
      {errors.travel && !t && <p className="msg" role="alert">{errors.travel}</p>}
    </fieldset>
    <fieldset className={errors.lodging && !l ? "card field err" : "card"}><legend>Dove dormi</legend>
      <div className="options">
        {opt("lodging", "hotel", l === "hotel", () => setL("hotel"), HOTEL, "2 notti in doppia condivisa, 2 letti singoli. Colazione a buffet e palestra incluse", euro(c.hotel))}
        {opt("lodging", "ostello", l === "ostello", () => setL("ostello"), s.hostelName || "Ostello", "2 notti" + (c.hostel === null ? ". Quando ci sarà il prezzo ti chiederemo di confermare" : s.hostelNote ? `. ${s.hostelNote}` : ""), euro(c.hostel))}
      </div>
      {errors.lodging && !l && <p className="msg" role="alert">{errors.lodging}</p>}
    </fieldset>
    {t && l && <section className="card" aria-live="polite"><h2>Il tuo costo indicativo</h2>
      <input type="hidden" name="quote" value={quoteOf(c, t, l)} />
      <dl className="rows">
        {t === "gruppo" && <><Row k="Volo Bergamo – Riga" v={euro(c.out)} /><Row k="Bus Riga – Tallinn" v={euro(c.bus)} /><Row k="Volo Tallinn – Milano, via Vilnius" v={euro(c.back)} /></>}
        <Row k={l === "hotel" ? "Hotel, 2 notti con colazione" : "Ostello, 2 notti"} v={euro(bed(c, l))} />
        <Row k="Assicurazione personale, viaggio e calcio" v={euro(c.insurance)} />
        <div className="total"><dt>Totale</dt><dd>{total(c, t, l) === null ? `${euro(c.insurance + (t === "gruppo" ? transport(c) : 0))} + ostello` : euro(total(c, t, l))}</dd></div>
      </dl>
      <p className="note">Si paga in contanti all’organizzatore, che segnerà il pagamento.</p>
      <p className="lead">Esclusi bagagli extra, quota torneo, altri pasti e trasferimenti locali.{t === "autonomo" && " Esclusi anche i tuoi biglietti."}</p>
    </section>}
  </>);
}
