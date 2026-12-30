"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { nameKey } from "@/lib/rooms";
import { allPlayers, clientKey, encrypt, getJoinCode, getSettings, newToken, q, same, tooMany } from "@/lib/server";
import { matchTeam } from "@/lib/validate";
import type { Msg } from "@/app/admin/actions";

const digits = (s: string) => s.replace(/\D/g, "").replace(/^00/, "").replace(/^39(?=\d{9,10}$)/, "");

export async function join(code: string, _: Msg, f: FormData): Promise<Msg> {
  const current = await getJoinCode();
  if (!current || !same(String(code), current)) return { error: "Le iscrizioni sono chiuse: scrivi all'organizzatore" };
  if (await tooMany(await clientKey("join"), 40)) return { error: "Troppi tentativi: riprova tra 15 minuti" };
  const get = (k: string) => String(f.get(k) ?? "").trim().replace(/\s+/g, " ").slice(0, 60);
  const name = `${get("firstName")} ${get("lastName")}`, phone = get("phone");
  const team = matchTeam(get("team"), (await getSettings()).teams);
  if (!team) return { error: "Scegli la squadra" };
  if (!get("firstName") || !get("lastName")) return { error: "Scrivi nome e cognome" };
  if (!/^\+?\d{8,15}$/.test(phone.replace(/[\s.\-/()]/g, ""))) return { error: "Numero di telefono non valido" };
  const players = await allPlayers();
  // Non si restituisce mai il link di chi è già in elenco: chiunque potrebbe scrivere quel nome.
  if (players.some((p) => nameKey(p.name) === nameKey(name) || (p.phone && digits(p.phone) === digits(phone))))
    return { error: "Questo nome o numero è già in elenco. Usa il tuo link personale o chiedilo all'organizzatore." };
  if (players.filter((p) => !p.approved).length >= 200) return { error: "Troppe iscrizioni in attesa: scrivi all'organizzatore" };
  const t = newToken();
  await q("insert into players (name,phone_enc,team,token_hash,token_enc,approved) values ($1,$2,$3,$4,$5,false)", [name, encrypt(phone), team, t.token_hash, t.token_enc]);
  (await cookies()).set("mio", t.token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/iscrizione", maxAge: 90 * 86400 });
  redirect(`/g/${t.token}`);
}
