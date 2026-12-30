"use server";
import { normCode } from "@/lib/cf";
import { clearAttempts, encrypt, getSettings, playerByToken, q, same, tooMany, type Player } from "@/lib/server";
import { choiceState, isLodging, isTravel, quoteOf, type Lodging, type Travel } from "@/lib/trip";
import { validate, type Data, type Errors, type Settings } from "@/lib/validate";

const codeOf = (d: Data) => d.cf || d.docNumber;
function readChoice(raw: Record<string, string>, s: Settings): { errors: Errors; values?: [Travel, Lodging, string] } {
  const { travel, lodging, quote } = raw;
  const errors: Errors = {};
  if (!isTravel(travel)) errors.travel = "Scegli come viaggi";
  if (!isLodging(lodging)) errors.lodging = "Scegli hotel o ostello";
  if (!isTravel(travel) || !isLodging(lodging)) return { errors };
  // Si approva solo il prezzo che si è visto sullo schermo.
  const now = quoteOf(s.costs, travel, lodging);
  if (quote !== now) return { errors: { form: "I costi sono appena cambiati: ricarica la pagina e controlla il nuovo totale" } };
  return { errors, values: [travel, lodging, now] };
}

// Chi ha già inviato i dati sceglie o riconferma viaggio e alloggio senza ricompilare tutto.
export async function choose(token: string, form: FormData): Promise<{ ok?: true; errors?: Errors }> {
  const p = await playerByToken(String(token));
  if (!p || p.status !== "si") return { errors: { form: "Ricarica la pagina e riprova" } };
  const s = await getSettings();
  if (choiceState(p, s.costs) === "ok") return { errors: { form: "Hai già confermato: per cambiare usa «Modifica i dati»" } };
  const raw: Record<string, string> = {};
  form.forEach((v, k) => { if (typeof v === "string") raw[k] = v; });
  const { errors, values } = readChoice(raw, s);
  if (!values) return { errors };
  await q("update players set travel=$2, lodging=$3, quote=$4, chosen_at=now() where id=$1", [p.id, ...values]);
  return { ok: true };
}

export type Unlocked = { error?: string; data?: Data; team?: string; roommate?: string; roommateName?: string };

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
  return error ? { error } : { data: p.data, team: p.team, roommate: p.roommate_id ?? (p.roommate_name ? "other" : ""), roommateName: p.roommate_name ?? "" };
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
    await q("update players set status='no', data_enc=null, roommate_id=null, roommate_name=null, travel=null, lodging=null, quote=null, chosen_at=null, submitted_at=now() where id=$1", [p.id]);
    return { ok: true };
  }
  if (raw.attending !== "si") return { errors: { attending: "Dicci se ci sei" } };

  const s = await getSettings();
  const { data, errors } = validate(raw, s);
  const choice = readChoice(raw, s);
  Object.assign(errors, choice.errors);
  const team = (raw.team ?? "").trim().slice(0, 80);
  if (!team) errors.team = "Scegli la squadra";
  else if (s.teams.length && !s.teams.includes(team) && team !== p.team) errors.team = "Scelta non valida";
  let mate: string | null = null, mateName: string | null = null;
  if (!raw.roommate) errors.roommate = "Scegli un compagno o «Nessuna preferenza»";
  else if (raw.roommate === "other") {
    mateName = (raw.roommateName ?? "").trim().replace(/\s+/g, " ").slice(0, 120);
    if (mateName.split(" ").length < 2) errors.roommate = "Scrivi nome e cognome del compagno";
  } else if (raw.roommate !== "any") {
    const [m] = p.approved && /^[0-9a-f-]{36}$/.test(raw.roommate)
      ? await q<{ id: string }>("select id from players where id=$1 and id<>$2 and status<>'no' and approved", [raw.roommate, p.id]) : [];
    if (m) mate = m.id; else errors.roommate = "Questa persona non è più disponibile";
  }
  if (!raw.privacy) errors.privacy = "Serve la presa visione per inviare";
  if (Object.keys(errors).length || !choice.values) return { errors };
  await q("update players set status='si', data_enc=$2, team=$3, roommate_id=$4, travel=$5, lodging=$6, quote=$7, roommate_name=$8, chosen_at=now(), submitted_at=now() where id=$1",
    [p.id, encrypt(JSON.stringify(data)), team, mate, ...choice.values, mateName]);
  return { ok: true };
}
