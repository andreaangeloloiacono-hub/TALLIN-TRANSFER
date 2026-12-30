"use client";
import { useActionState, useState, type ReactNode } from "react";
import type { Msg } from "./actions";
export function ActionForm({ action, button, className, children }: { action: (m: Msg, f: FormData) => Promise<Msg>; button: string; className?: string; children: ReactNode }) {
  const [m, run, busy] = useActionState(action, {});
  return <form action={run}>{children}{m.error && <p className="msg" role="alert">{m.error}</p>}{m.ok && <p className="note" role="status">{m.ok}</p>}<button className={className} disabled={busy}>{busy ? "Attendi…" : button}</button></form>;
}
export function Copy({ text, label = "Copia link" }: { text: string; label?: string }) {
  const [l, set] = useState(label);
  return <button type="button" className="ghost" onClick={async () => { try { await navigator.clipboard.writeText(text); set("Copiato"); } catch { window.prompt("Copia il link:", text); } setTimeout(() => set(label), 2000); }}>{l}</button>;
}
export function Confirm({ action, label, ask, className = "danger" }: { action: () => Promise<void>; label: string; ask: string; className?: string }) {
  return <form action={action} onSubmit={(e) => { if (!window.confirm(ask)) e.preventDefault(); }}><button className={className}>{label}</button></form>;
}
// La chiave nasce nel browser e non viene inviata al sito: va solo copiata in Vercel.
export function SecretMaker() {
  const [v, set] = useState("");
  return <>{!v ? <button type="button" onClick={() => set("CHIAVE_DATI=" + [...crypto.getRandomValues(new Uint8Array(32))].map((b) => b.toString(16).padStart(2, "0")).join(""))}>Genera CHIAVE_DATI</button>
    : <><p className="link" id="secret">{v}</p><p>In Vercel premi Add Environment Variable e incolla tutta la riga nel campo Key: nome e valore si compilano da soli. Conservala in un posto sicuro e non mandarla a nessuno.</p><Copy text={v} label="Copia riga" /></>}</>;
}
