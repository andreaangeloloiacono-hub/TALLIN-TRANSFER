"use server";
import { normCode } from "@/lib/cf";
import { clearAttempts, encrypt, getSettings, playerByToken, q, same, tooMany, type Player } from "@/lib/server";
import { validate, type Data, type Errors } from "@/lib/validate";

const codeOf = (d: Data) => d.cf || d.docNumber;
export type Unlocked = { error?: string; data?: Data; team?: string; roommate?: string };

async function verify(p: Player, code: string): Promise<string | null> {
  if (!p.data) return null;
  const k = `unlock:${p.id}`;
  if (await tooMany(k, 8)) return "Troppi tentativi: riprova tra 15 minuti";
  if (!same(normCode(code), codeOf(p.data))) return "Il codice non corrisponde a quello salvato";
  await clearAttempts(k);
  return null;
}

export async function unlock(token: string, code: string): Promise<Unlocked> {
  const p = await playerByToken(String(token));
  if (!p?.data) return { error: "Link non più valido: chiedine uno nuovo all'organizzatore" };
  const error = await verify(p, String(code));
  return error ? { error } : { data: p.data, team: p.team, roommate: p.roommate_id ?? "" };
}

export async function submit(token: string, code: string, form: FormData): Promise<{ ok?: true; errors?: Errors }> {
  const p = await playerByToken(String(token));
  if (!p) return { errors: { form: "Link non più valido: chiedine uno nuovo all'organizzatore" } };
  const locked = await verify(p, String(code));
  if (locked) return { errors: { form: locked } };

  const raw: Record<string, string> = {};
  form.forEach((v, k) => { if (typeof v === "string") raw[k] = v; });

  if (raw.attending === "no") {
    // Chi non parte non lascia dati personali.
    await q("update players set status='no', data_enc=null, roommate_id=null, submitted_at=now() where id=$1", [p.id]);
    return { ok: true };
  }
  if (raw.attending !== "si") return { errors: { attending: "Dicci se ci sei" } };

  const s = await getSettings();
  const { data, errors } = validate(raw, s);
  const team = (raw.team ?? "").trim().slice(0, 80);
  if (!team) errors.team = "Scegli la squadra";
  else if (s.teams.length && !s.teams.includes(team) && team !== p.team) errors.team = "Scelta non valida";
  let mate: string | null = null;
  if (!raw.roommate) errors.roommate = "Scegli un compagno o «Nessuna preferenza»";
  else if (raw.roommate !== "any") {
    const [m] = /^[0-9a-f-]{36}$/.test(raw.roommate)
      ? await q<{ id: string }>("select id from players where id=$1 and id<>$2 and status<>'no'", [raw.roommate, p.id]) : [];
    if (m) mate = m.id; else errors.roommate = "Questa persona non è più disponibile";
  }
  if (!raw.privacy) errors.privacy = "Serve la presa visione per inviare";
  if (Object.keys(errors).length) return { errors };
  await q("update players set status='si', data_enc=$2, team=$3, roommate_id=$4, submitted_at=now() where id=$1",
    [p.id, encrypt(JSON.stringify(data)), team, mate]);
  return { ok: true };
}
