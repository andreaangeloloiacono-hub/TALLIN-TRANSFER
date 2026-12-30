"use client";
import { useRef, useState, useTransition, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { parseCF } from "@/lib/cf";
import { DOCS, isMinor, today, type Data, type Errors, type Settings } from "@/lib/validate";
import type { Choice } from "@/lib/trip";
import { Choices, Program, TeamPick } from "@/app/trip";
import { choose, submit, unlock } from "../actions";

type Summary = { team: string; travel: string; out: string; back: string; extra: string; lodging: string; cost: string; paid: string; roommate: string; doc: string; expiry: string; cf: string; codeLabel: string; expiring: boolean };
type Props = { token: string; settings: Settings; name: string; team: string; status: "attesa" | "si" | "no"; mates: { id: string; name: string }[]; summary: Summary | null; joined: boolean; choice: Choice; choiceState: "manca" | "cambiata" | "ok" };
const OFFLINE = "Invio non riuscito. Controlla la connessione e riprova: i dati scritti sono ancora qui.";

export function PlayerFlow(p: Props) {
  const router = useRouter();
  const [edit, setEdit] = useState<{ code: string; data?: Data; team: string; roommate: string; roommateName?: string } | null>(
    p.status === "attesa" ? { code: "", team: p.team, roommate: "" } : null);
  const [err, setErr] = useState("");
  const [busy, start] = useTransition();

  if (edit) return <Form {...p} edit={edit} onDone={() => { setEdit(null); router.refresh(); window.scrollTo(0, 0); }} />;
  if (!p.summary) return p.status === "no" ? (
    <section className="card"><h2>Hai risposto che non parti</h2><p>Non abbiamo salvato altri tuoi dati. Se cambi idea, puoi ancora confermare.</p>
      <button onClick={() => setEdit({ code: "", team: p.team, roommate: "" })}>Ora posso venire</button></section>
  ) : <p>Caricamento…</p>;

  const s = p.summary;
  return (<>
    {p.choiceState !== "ok" && <ChoiceForm {...p} onDone={() => { router.refresh(); window.scrollTo(0, 0); }} />}
    <section className="card">
      <h2>{p.choiceState === "ok" ? "Tutto ricevuto" : "I dati che ci hai già inviato"}</h2>
      {s.expiring && <p className="note bad">Il tuo documento scade prima del rientro e va rinnovato.</p>}
      <dl className="rows">
        <div><dt>Squadra</dt><dd>{s.team}</dd></div>
        <div><dt>Viaggio</dt><dd>{s.travel}</dd></div>
        {s.out && <><div><dt>Andata</dt><dd>{s.out}</dd></div><div><dt>Ritorno</dt><dd>{s.back}</dd></div></>}
        {s.extra && <div><dt>Notte in più, non inclusa</dt><dd>{s.extra}</dd></div>}
        <div><dt>Alloggio</dt><dd>{s.lodging}</dd></div>
        <div><dt>Costo indicativo</dt><dd>{s.cost}</dd></div>
        <div><dt>Pagamento in contanti</dt><dd>{s.paid}</dd></div>
        <div><dt>In camera con</dt><dd>{s.roommate}</dd></div>
        <div><dt>Documento</dt><dd>{s.doc}</dd></div>
        <div><dt>Scadenza</dt><dd>{s.expiry}</dd></div>
        <div><dt>Codice fiscale</dt><dd>{s.cf}</dd></div>
      </dl>
    </section>
    <form className="card" onSubmit={(e) => {
      e.preventDefault();
      const code = String(new FormData(e.currentTarget).get("code"));
      start(async () => {
        try {
          const r = await unlock(p.token, code);
          if (r.data) setEdit({ code, data: r.data, team: r.team ?? "", roommate: r.roommate || "any", roommateName: r.roommateName });
          else setErr(r.error ?? OFFLINE);
        } catch { setErr("Connessione assente: riprova."); }
      });
    }}>
      <h2>Devi correggere qualcosa?</h2>
      <Field name="code" label={`Per sicurezza, scrivi il tuo ${s.codeLabel}`} error={err}>
        <input id="code" name="code" required autoComplete="off" autoCapitalize="characters" />
      </Field>
      <button className="ghost" disabled={busy}>{busy ? "Controllo…" : "Modifica i dati"}</button>
    </form>
  </>);
}

function ChoiceForm({ token, settings, choice, choiceState, onDone }: Props & { onDone: () => void }) {
  const [errors, setErrors] = useState<Errors>({});
  const [busy, start] = useTransition();
  return (
    <form noValidate onSubmit={(e) => {
      e.preventDefault();
      const fd = new FormData(e.currentTarget);
      start(async () => {
        try { const r = await choose(token, fd); if (r.ok) onDone(); else setErrors(r.errors ?? {}); }
        catch { setErrors({ form: OFFLINE }); }
      });
    }}>
      <p className="note bad">{choiceState === "cambiata" ? "I costi sono cambiati da quando hai confermato: controlla e riconferma." : "Manca solo questo: guarda il programma, poi scegli viaggio e alloggio."}</p>
      <Choices s={settings} initial={choice} errors={errors} />
      {errors.form && <p className="msg" role="alert">{errors.form}</p>}
      <button className="big" style={{ marginBottom: 14 }} disabled={busy}>{busy ? "Invio…" : "Conferma viaggio e alloggio"}</button>
    </form>
  );
}

function Field({ name, label, error, hint, children }: { name: string; label: string; error?: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <div className={error ? "field err" : "field"} data-field={name}>
      <label htmlFor={name}>{label}</label>{children}
      {hint && <small>{hint}</small>}
      {error && <p className="msg" role="alert">{error}</p>}
    </div>
  );
}

function Form({ choice, joined, token, settings: s, name, mates, edit, onDone }: Props & { edit: { code: string; data?: Data; team: string; roommate: string; roommateName?: string }; onDone: () => void }) {
  const d = edit.data;
  const ref = useRef<HTMLFormElement>(null);
  const [going, setGoing] = useState(d || (joined && edit.team) ? "si" : "");
  const [team, setTeam] = useState(edit.team);
  const [mate, setMate] = useState(edit.roommate);
  const [errors, setErrors] = useState<Errors>({});
  const [noCf, setNoCf] = useState(!!d?.noCf);
  const [birth, setBirth] = useState(d?.birthDate ?? "");
  const [sex, setSex] = useState(d?.sex ?? "");
  const [docType, setDocType] = useState(d?.docType ?? "");
  const [busy, start] = useTransition();
  const parts = name.split(" ");
  const guess: Partial<Data> = d ?? { firstName: parts.slice(0, -1).join(" ") || name, lastName: parts.length > 1 ? parts.at(-1)! : "", citizenship: "Italiana" };

  const input = (k: keyof Data, label: string, o: React.InputHTMLAttributes<HTMLInputElement> & { hint?: ReactNode } = {}) => {
    const { hint, ...rest } = o;
    return <Field name={k} label={label} error={errors[k]} hint={hint}><input id={k} name={k} defaultValue={rest.value === undefined ? guess[k] ?? "" : undefined} aria-invalid={!!errors[k]} {...rest} /></Field>;
  };
  const send = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    start(async () => {
      let r: Awaited<ReturnType<typeof submit>>;
      try { r = await submit(token, edit.code, fd); } catch { setErrors({ form: OFFLINE }); return; }
      if (r.ok) return onDone();
      setErrors(r.errors ?? {});
      requestAnimationFrame(() => ref.current?.querySelector(".field.err, .msg")?.scrollIntoView({ block: "center" }));
    });
  };
  const count = Object.keys(errors).filter((k) => k !== "form").length;

  return (
    <form ref={ref} onSubmit={send} noValidate>
      <fieldset className="card"><legend>Ci sei?</legend>
        <div className="choice">
          <label><input type="radio" name="attending" value="si" checked={going === "si"} onChange={() => setGoing("si")} /><span>Sì, parto</span></label>
          <label><input type="radio" name="attending" value="no" checked={going === "no"} onChange={() => setGoing("no")} /><span>No, non posso</span></label>
        </div>
      </fieldset>

      {going === "si" && <fieldset className={errors.team && !team ? "card field err" : "card"}><legend>Per quale squadra giochi?</legend>
        <TeamPick teams={[...new Set([...s.teams, ...(edit.team ? [edit.team] : [])])]} value={team} onChange={setTeam} error={errors.team} />
        {!team && <p className="lead" style={{ marginTop: 10 }}>Scegli la squadra per continuare.</p>}
      </fieldset>}

      {!d && going !== "no" && <details className="card" open><summary className="h2">Programma del gruppo</summary><Program /></details>}

      {going === "si" && team && <>
        <Choices s={s} initial={choice} errors={errors} />
        <fieldset className="card"><legend>Camera</legend>
          <Field name="roommate" label="Compagno di stanza" error={errors.roommate} hint="La coppia è confermata quando vi scegliete a vicenda.">
            <select id="roommate" name="roommate" value={mate} onChange={(e) => setMate(e.target.value)}><option value="">Scegli…</option><option value="any">Nessuna preferenza</option>{mates.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}<option value="other">Non è in elenco: scrivo il nome</option></select>
            {mate === "other" && <input style={{ marginTop: 8 }} name="roommateName" id="roommateName" aria-label="Nome e cognome del compagno" placeholder="Nome e cognome del compagno" defaultValue={edit.roommateName} />}
          </Field>
        </fieldset>

        <fieldset className="card"><legend>Chi sei</legend>
          <p className="lead">Scrivi nome e cognome come sul documento.</p>
          <div className="two">{input("firstName", "Nome", { autoComplete: "given-name" })}{input("lastName", "Cognome", { autoComplete: "family-name" })}</div>
          {!noCf && input("cf", "Codice fiscale", {
            maxLength: 20, autoCapitalize: "characters", autoComplete: "off", spellCheck: false, className: "mono",
            hint: "Data di nascita e sesso si compilano da soli.",
            onChange: (e) => { const x = parseCF(e.target.value); if (x) { setBirth(x.birthDate); setSex(x.sex); } },
          })}
          <label className="check"><input type="checkbox" name="noCf" value="1" checked={noCf} onChange={(e) => setNoCf(e.target.checked)} />Non ho un codice fiscale italiano</label>
          <div className="two">
            {input("birthDate", "Data di nascita", { type: "date", value: birth, onChange: (e) => setBirth(e.target.value) })}
            <Field name="sex" label="Sesso sul documento" error={errors.sex}><select id="sex" name="sex" value={sex} onChange={(e) => setSex(e.target.value)}><option value="">Scegli…</option><option value="M">M</option><option value="F">F</option></select></Field>
          </div>
          <div className="two">{input("birthPlace", "Luogo di nascita")}{input("citizenship", "Cittadinanza")}</div>
        </fieldset>

        <fieldset className="card"><legend>Residenza e contatti</legend>
          {input("address", "Via e numero civico", { autoComplete: "street-address" })}
          {input("city", "Comune", { autoComplete: "address-level2" })}
          <div className="two">{input("zip", "CAP", { autoComplete: "postal-code", inputMode: "numeric" })}{input("province", "Provincia", { maxLength: 4, placeholder: "MI" })}</div>
          <div className="two">{input("phone", "Telefono", { type: "tel", autoComplete: "tel" })}{input("email", "Email", { type: "email", autoComplete: "email" })}</div>
        </fieldset>

        <fieldset className="card"><legend>Documento di viaggio</legend>
          <p className="note">La carta d’identità cartacea non vale più per andare all’estero dal 3 agosto 2026, anche se non è scaduta. Servono la CIE (tessera) o il passaporto.</p>
          <Field name="docType" label="Con cosa viaggi" error={errors.docType}>
            <select id="docType" name="docType" value={docType} onChange={(e) => setDocType(e.target.value)}><option value="">Scegli…</option>{Object.entries(DOCS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          </Field>
          {docType === "cie" && <p className="lead">Controlla il retro: se c’è scritto «non valida per l’espatrio», ti serve il passaporto.</p>}
          {input("docNumber", "Numero", { autoCapitalize: "characters", autoComplete: "off", spellCheck: false, className: "mono" })}
          {input("docIssuer", "Rilasciato da", { placeholder: "Es. Comune di Milano" })}
          <div className="two">{input("docIssued", "Data di rilascio", { type: "date" })}{input("docExpiry", "Scadenza", { type: "date" })}</div>
        </fieldset>

        <fieldset className="card"><legend>In caso di emergenza</legend>
          <div className="two">{input("emergencyName", "Chi avvisiamo")}{input("emergencyPhone", "Telefono", { type: "tel" })}</div>
          {isMinor(birth, s.start || today()) && <>
            <p className="note">Sei minorenne: un genitore deve compilare o controllare questa pagina con te.</p>
            <div className="two">{input("guardianName", "Genitore o tutore")}{input("guardianPhone", "Suo telefono", { type: "tel" })}</div>
          </>}
        </fieldset>

        <section className="card">
          <details><summary>Come usiamo i tuoi dati</summary>
            <p>Li raccoglie {s.organizer || "chi organizza la trasferta"} solo per organizzare il viaggio: biglietti, hotel o ostello, iscrizione al torneo ed emergenze. Possono essere comunicati a compagnie di trasporto, struttura che vi ospita e organizzatori del torneo per gli stessi scopi. Sono salvati cifrati e saranno cancellati quando la trasferta è conclusa. Puoi chiedere di vederli, correggerli o cancellarli a chi ti ha mandato il link. Gli altri giocatori vedono solo il tuo nome.</p></details>
          <div className={errors.privacy ? "field err" : "field"}>
            <label className="check"><input type="checkbox" name="privacy" value="1" defaultChecked={!!d} />Ho letto come vengono usati i miei dati</label>
            {errors.privacy && <p className="msg" role="alert">{errors.privacy}</p>}
          </div>
        </section>
      </>}

      {going === "no" && d && <p className="note bad">I dati che hai già inviato verranno cancellati.</p>}
      {errors.form && <p className="msg" role="alert">{errors.form}</p>}
      {count > 0 && <p className="msg" role="alert">{count === 1 ? "C’è un campo da correggere." : `Ci sono ${count} campi da correggere.`}</p>}
      {(going === "no" || (going === "si" && team)) && <button className="big" disabled={busy}>{busy ? "Invio…" : going === "si" ? "Conferma e invia" : "Invia risposta"}</button>}
    </form>
  );
}
