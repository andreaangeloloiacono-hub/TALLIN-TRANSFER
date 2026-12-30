import { allPlayers, isAdmin } from "@/lib/server";
import { DOCS, FIELDS, itDate, today, type Key } from "@/lib/validate";
export async function GET() {
  if (!(await isAdmin())) return new Response("Accesso negato", { status: 401 });
  const players = await allPlayers();
  const keys = (Object.keys(FIELDS) as Key[]).filter((k) => k !== "noCf");
  // L'apostrofo evita che Excel esegua come formula un testo inserito da un giocatore.
  const cell = (v: string) => `"${(/^[=+\-@\t\r]/.test(v) ? "'" + v : v).replace(/"/g, '""')}"`;
  const rows = [["Giocatore", "Risposta", "Squadra", "Compagno di stanza", ...keys.map((k) => FIELDS[k])],
    ...players.map((p) => [p.name, { attesa: "In attesa", si: "Parte", no: "Non parte" }[p.status], p.team,
      players.find((x) => x.id === p.roommate_id)?.name ?? (p.status === "si" ? "Nessuna preferenza" : ""),
      ...keys.map((k) => { const v = p.data?.[k] ?? ""; return k === "docType" ? DOCS[v] ?? "" : /^(birthDate|docIssued|docExpiry)$/.test(k) ? itDate(v) : v; })])];
  return new Response("\ufeff" + rows.map((r) => r.map(cell).join(";")).join("\r\n"), { headers: {
    "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="tallinn-${today()}.csv"`, "cache-control": "no-store" } });
}
