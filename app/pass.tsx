import { themeVars } from "@/lib/theme";
import { itDate, type Settings } from "@/lib/validate";
const LABEL = { attesa: "Da confermare", si: "Confermato", no: "Non parte" };
export function Pass({ s, name, status }: { s: Settings; name: string; status: keyof typeof LABEL }) {
  return (
    <header className="pass">
      <div className="pass-top">
        <Logo />
        <p>{s.title}</p>
        <h1>{name}</h1>
        <span className={`stamp ${status}`}>{LABEL[status]}</span>
      </div>
      <dl className="pass-stub">
        <div><dt>Destinazione</dt><dd>TLL</dd></div>
        <div><dt>Andata</dt><dd>{s.start ? itDate(s.start).slice(0, 5) : "da definire"}</dd></div>
        <div><dt>Ritorno</dt><dd>{s.end ? itDate(s.end).slice(0, 5) : "da definire"}</dd></div>
      </dl>
    </header>
  );
}

export const Logo = () => <span className="logo" role="img" aria-label="Fury Soccer Club" />;
export function Theme({ s }: { s: Settings }) {
  return <style>{`:root{${Object.entries(themeVars(s.colors)).map(([k, v]) => `--${k}:${v}`).join(";")}}`}</style>;
}
