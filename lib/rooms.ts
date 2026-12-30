import type { Player } from "./server";
import { choiceState, returnDate } from "./trip";
import { DOCS, isMinor, today, type Settings } from "./validate";
export const nameKey = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().split(/[^a-z]+/).filter(Boolean).sort().join(" ");
// Compagno scelto dall'elenco oppure scritto a mano, se corrisponde a una sola persona approvata.
export function mateOf(p: Player, players: Player[]): Player | undefined {
  if (p.roommate_id) return players.find((x) => x.id === p.roommate_id);
  if (!p.roommate_name) return undefined;
  const k = nameKey(p.roommate_name), found = players.filter((x) => x.approved && x.id !== p.id && nameKey(x.name) === k);
  return found.length === 1 ? found[0] : undefined;
}
export const mateLabel = (p: Player, players: Player[]) => mateOf(p, players)?.name ?? (p.roommate_name ? `${p.roommate_name} (non in elenco)` : "Nessuna preferenza");
export function rooms(players: Player[]) {
  const going = players.filter((p) => p.status === "si");
  const pairs: [Player, Player][] = [], open: { p: Player; why: string }[] = [];
  for (const p of going) {
    const m = mateOf(p, players);
    if (!m && p.roommate_name) open.push({ p, why: `ha scritto «${p.roommate_name}», che non è in elenco` });
    else if (!m) open.push({ p, why: "nessuna preferenza" });
    else if (m.status === "si" && mateOf(m, players)?.id === p.id) { if (p.id < m.id) pairs.push([p, m]); }
    else open.push({ p, why: m.status === "no" ? `ha scelto ${m.name}, che non parte` : m.status === "attesa" ? `ha scelto ${m.name}, che non ha ancora risposto` : `ha scelto ${m.name}, ma non è reciproco` });
  }
  return { pairs, open };
}
export function problems(p: Player, s: Settings): string[] {
  if (!p.data) return [];
  const out: string[] = [], c = choiceState(p, s.costs), limit = returnDate(s.end, p) || today();
  if (p.data.docExpiry < limit) out.push("documento scaduto al rientro");
  if (c === "manca") out.push("deve scegliere voli e alloggio");
  if (c === "cambiata") out.push("deve riconfermare i costi");
  if (!(p.data.docType in DOCS)) out.push("documento da verificare");
  if (isMinor(p.data.birthDate, s.start || today())) out.push("minorenne");
  return out;
}
