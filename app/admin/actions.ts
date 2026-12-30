"use server";
import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isDate } from "@/lib/cf";
import { matchTeam } from "@/lib/validate";
import { COLORS, isHex } from "@/lib/theme";
import { FARES } from "@/lib/flights";
import { COSTS, parseEuro, payment } from "@/lib/trip";
import { allPlayers, checkPassword, clearAttempts, clientKey, closeSession, encrypt, getSettings, newToken, openSession, q, requireAdmin, tooMany } from "@/lib/server";

const txt = (f: FormData, k: string, n = 120) => String(f.get(k) ?? "").trim().slice(0, n);
export type Msg = { error?: string; ok?: string };

export async function login(_: Msg, f: FormData): Promise<Msg> {
  const k = await clientKey("login");
  if (await tooMany(k, 8)) return { error: "Troppi tentativi: riprova tra 15 minuti" };
  if (!checkPassword(String(f.get("password") ?? ""))) return { error: "Password errata" };
  await clearAttempts(k);
  await openSession();
  redirect("/admin");
}
export async function logout() { await closeSession(); redirect("/admin"); }

export async function saveSettings(_: Msg, f: FormData): Promise<Msg> {
  await requireAdmin();
  const date = (k: string) => (isDate(txt(f, k)) ? txt(f, k) : "");
  const costs = { ...COSTS };
  for (const k of ["out", "bus", "back", "hotel", "hostel", "insurance"] as const) {
    const v = txt(f, k), n = parseEuro(v);
    if (n !== null) costs[k] = n;
    else if (k === "hostel" && !v) costs.hostel = null;
    else return { error: `Costo non valido: «${v}». Scrivilo così: 62,29` };
  }
  // Combinazioni di volo: campo vuoto = non proposta ai giocatori. Un campo assente (pagina vecchia) lascia il prezzo salvato.
  const fares = { ...(await getSettings()).costs.fares };
  for (const k of Object.keys(FARES)) {
    if (!f.has(`fare-${k}`)) continue;
    const v = txt(f, `fare-${k}`), n = parseEuro(v);
    if (v && n === null) return { error: `Costo non valido: «${v}». Scrivilo così: 62,29` };
    fares[k] = n;
  }
  costs.fares = fares;
  const color = (k: "brand" | "accent") => (isHex(txt(f, k)) ? txt(f, k) : COLORS[k]);
  const data = { colors: { brand: color("brand"), accent: color("accent") }, costs, hostelName: txt(f, "hostelName"), hostelNote: txt(f, "hostelNote"), title: txt(f, "title") || "Trasferta Tallinn", organizer: txt(f, "organizer"), start: date("start"), end: date("end"), deadline: date("deadline"),
    teams: [...new Set(txt(f, "teams", 3000).split("\n").map((t) => t.trim().slice(0, 80)).filter(Boolean))] };
  if (data.start && data.end && data.end < data.start) return { error: "Il ritorno è prima dell'andata" };
  await q("insert into settings (id,data) values (1,$1) on conflict (id) do update set data=settings.data || excluded.data", [data]);
  revalidatePath("/admin");
  return { ok: "Impostazioni salvate" };
}

export async function addPlayers(_: Msg, f: FormData): Promise<Msg> {
  await requireAdmin();
  const lines = txt(f, "list", 30000).split("\n").map((l) => l.split(/[;\t]/).map((x) => x.trim())).filter((l) => l[0]);
  if (!lines.length) return { error: "Scrivi almeno un nome" };
  const have = new Set((await q<{ n: string }>("select lower(name) n from players")).map((r) => r.n));
  const { teams } = await getSettings();
  let added = 0; const skipped: string[] = [];
  for (const [name, phone = "", team = ""] of lines) {
    if (have.has(name.toLowerCase())) { skipped.push(name); continue; }
    have.add(name.toLowerCase());
    const t = newToken();
    await q("insert into players (name,phone_enc,team,token_hash,token_enc) values ($1,$2,$3,$4,$5)",
      [name.slice(0, 120), phone ? encrypt(phone.slice(0, 30)) : null, (matchTeam(team, teams) ?? team).slice(0, 80), t.token_hash, t.token_enc]);
    added++;
  }
  revalidatePath("/admin");
  return { ok: `Aggiunti: ${added}.` + (skipped.length ? ` Già presenti, saltati: ${skipped.join(", ")}.` : "") };
}

export async function newJoinCode() {
  await requireAdmin();
  await q("insert into settings (id,data) values (1,$1) on conflict (id) do update set data=settings.data || excluded.data", [{ joinCode: randomBytes(9).toString("base64url") }]);
  revalidatePath("/admin");
}
export async function closeJoin() {
  await requireAdmin();
  await q("update settings set data = data - 'joinCode' where id=1");
  revalidatePath("/admin");
}
export async function approve(id: string) {
  await requireAdmin();
  await q("update players set approved=true where id=$1", [id]);
  revalidatePath("/admin");
}

// Porta il versato all'importo dovuto (pagamento, saldo o rimborso), solo se è quello mostrato a schermo.
export async function settle(id: string, due: number, paid: number) {
  await requireAdmin();
  const [players, s] = await Promise.all([allPlayers(), getSettings()]);
  const p = players.find((x) => x.id === id);
  if (p) {
    const now = payment(p, s.costs);
    if (now.due === due && now.paid === paid)
      await q("update players set paid_cents=$2, paid_at=case when $2::int is null then null else now() end where id=$1 and coalesce(paid_cents,0)=$3", [id, due || null, paid]);
  }
  revalidatePath("/admin");
}
export async function undoPaid(id: string) {
  await requireAdmin();
  await q("update players set paid_cents=null, paid_at=null where id=$1", [id]);
  revalidatePath("/admin");
}

export async function resetPlayer(id: string) {
  await requireAdmin();
  const t = newToken();
  await q("update players set status='attesa', data_enc=null, roommate_id=null, roommate_name=null, travel=null, lodging=null, out_route=null, back_route=null, quote=null, chosen_at=null, submitted_at=null, token_hash=$2, token_enc=$3 where id=$1", [id, t.token_hash, t.token_enc]);
  redirect("/admin");
}
export async function deletePlayer(id: string) {
  await requireAdmin();
  await q("delete from players where id=$1", [id]);
  redirect("/admin");
}
export async function wipe(_: Msg, f: FormData): Promise<Msg> {
  await requireAdmin();
  if (txt(f, "confirm").toUpperCase() !== "CANCELLA") return { error: "Scrivi CANCELLA per confermare" };
  await q("delete from players");
  const keep = f.get("keepLink") === "1";
  if (!keep) await q("update settings set data = data - 'joinCode' where id=1");
  revalidatePath("/admin");
  return { ok: `Tutti i giocatori e i loro dati sono stati cancellati.${keep ? " Il link del gruppo funziona ancora." : ""}` };
}
