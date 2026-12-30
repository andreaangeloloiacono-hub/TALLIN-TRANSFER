import type { Player } from "./server";
import { choiceState } from "./trip";
import { DOCS, isMinor, today, type Settings } from "./validate";
export function rooms(players: Player[]) {
  const by = new Map(players.map((p) => [p.id, p]));
  const going = players.filter((p) => p.status === "si");
  const pairs: [Player, Player][] = [], open: { p: Player; why: string }[] = [];
  for (const p of going) {
    const m = p.roommate_id ? by.get(p.roommate_id) : undefined;
    if (!m) open.push({ p, why: "nessuna preferenza" });
    else if (m.status === "si" && m.roommate_id === p.id) { if (p.id < m.id) pairs.push([p, m]); }
    else open.push({ p, why: m.status === "no" ? `ha scelto ${m.name}, che non parte` : m.status === "attesa" ? `ha scelto ${m.name}, che non ha ancora risposto` : `ha scelto ${m.name}, ma non è reciproco` });
  }
  return { pairs, open };
}
export function problems(p: Player, s: Settings): string[] {
  if (!p.data) return [];
  const out: string[] = [], c = choiceState(p, s.costs), limit = s.end || today();
  if (p.data.docExpiry < limit) out.push("documento scaduto al rientro");
  if (c === "manca") out.push("deve scegliere voli e alloggio");
  if (c === "cambiata") out.push("deve riconfermare i costi");
  if (!(p.data.docType in DOCS)) out.push("documento da verificare");
  if (isMinor(p.data.birthDate, s.start || today())) out.push("minorenne");
  return out;
}
