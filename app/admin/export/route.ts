import { allPlayers, getSettings, isAdmin } from "@/lib/server";
import { LODGING, TRAVEL, backOf, choiceState, euro, extraNights, outOf, payment, paymentLabel, routeText, total } from "@/lib/trip";
import { mateLabel } from "@/lib/rooms";
import { DOCS, FIELDS, itDate, today, type Key } from "@/lib/validate";
export async function GET() {
  if (!(await isAdmin())) return new Response("Accesso negato", { status: 401 });
  const [everyone, s] = await Promise.all([allPlayers(), getSettings()]);
  const players = everyone.filter((p) => p.approved);
  const keys = (Object.keys(FIELDS) as Key[]).filter((k) => k !== "noCf");
  // L'apostrofo evita che Excel esegua come formula un testo inserito da un giocatore.
  const cell = (v: string) => `"${(/^[=+\-@\t\r]/.test(v) ? "'" + v : v).replace(/"/g, '""')}"`;
  const rows = [["Giocatore", "Risposta", "Squadra", "Viaggio", "Andata", "Ritorno", "Notti in più", "Alloggio", "Costo indicativo", "Approvazione", "Pagamento", "Contanti versati", "Data pagamento", "Compagno di stanza", ...keys.map((k) => FIELDS[k])],
    ...players.map((p) => [p.name, { attesa: "In attesa", si: "Parte", no: "Non parte" }[p.status], p.team,
      p.travel ? TRAVEL[p.travel] : "", ...(p.travel === "gruppo" ? [routeText(outOf(p.out_route)), routeText(backOf(p.back_route)), extraNights(p).join(" e ")] : ["", "", ""]), p.lodging ? LODGING[p.lodging] : "", p.travel && p.lodging ? euro(total(s.costs, p.travel, p.lodging, p)) : "",
      p.status === "si" ? { ok: "Confermata", manca: "Da scegliere", cambiata: "Da riconfermare" }[choiceState(p, s.costs)] : "",
      paymentLabel(payment(p, s.costs)), p.paid_cents ? euro(p.paid_cents) : "", p.paid_at?.toLocaleDateString("it-IT", { timeZone: "Europe/Rome" }) ?? "",
      p.status === "si" ? mateLabel(p, players) : "",
      ...keys.map((k) => { const v = p.data?.[k] ?? ""; return k === "docType" ? DOCS[v] ?? "" : /^(birthDate|docIssued|docExpiry)$/.test(k) ? itDate(v) : v; })])];
  return new Response("\ufeff" + rows.map((r) => r.map(cell).join(";")).join("\r\n"), { headers: {
    "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="tallinn-${today()}.csv"`, "cache-control": "no-store" } });
}
