import "server-only";
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { Pool } from "pg";
import type { Lodging, Travel } from "./trip";
import { DEFAULTS, type Data, type Settings } from "./validate";

function env(name: string, min = 1) {
  const v = process.env[name] ?? "";
  if (v.length < min) throw new Error(`Variabile ${name} mancante o troppo corta (minimo ${min} caratteri)`);
  return v;
}
const key = (purpose: string) => createHmac("sha256", env("APP_SECRET", 32)).update(purpose).digest();

/* ---------- cifratura ---------- */
export function encrypt(text: string) {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key("data"), iv);
  const body = Buffer.concat([c.update(text, "utf8"), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), body]).toString("base64");
}
export function decrypt(blob: string) {
  const b = Buffer.from(blob, "base64");
  const d = createDecipheriv("aes-256-gcm", key("data"), b.subarray(0, 12));
  d.setAuthTag(b.subarray(12, 28));
  return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString("utf8");
}
export const same = (a: string, b: string) =>
  timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());
const hash = (t: string) => createHash("sha256").update(t).digest("hex");
export const newToken = () => {
  const token = randomBytes(18).toString("base64url");
  return { token, token_hash: hash(token), token_enc: encrypt(token) };
};

/* ---------- database ---------- */
const g = globalThis as unknown as { pool?: Pool; ready?: Promise<void> };
async function init(pool: Pool) {
  const c = await pool.connect();
  try {
    await c.query("begin");
    await c.query("select pg_advisory_xact_lock(740211)");
    await c.query(`
      create table if not exists settings (id int primary key check (id = 1), data jsonb not null);
      create table if not exists players (
        id uuid primary key default gen_random_uuid(),
        name text not null, phone_enc text, team text not null default '',
        token_hash text not null unique, token_enc text not null,
        status text not null default 'attesa' check (status in ('attesa','si','no')),
        data_enc text, roommate_id uuid references players(id) on delete set null,
        submitted_at timestamptz, created_at timestamptz not null default now());
      alter table players add column if not exists travel text;
      alter table players add column if not exists lodging text;
      alter table players add column if not exists quote text;
      alter table players add column if not exists chosen_at timestamptz;
      alter table players add column if not exists paid_cents int;
      alter table players add column if not exists paid_at timestamptz;
      create table if not exists attempts (key text not null, at timestamptz not null default now());
      create index if not exists attempts_key on attempts (key, at);`);
    await c.query("commit");
  } catch (e) { await c.query("rollback"); throw e; } finally { c.release(); }
}
export async function q<T = Record<string, unknown>>(text: string, values: unknown[] = []): Promise<T[]> {
  g.pool ??= new Pool({ connectionString: env("DATABASE_URL"), max: 5 });
  g.ready ??= init(g.pool).catch((e) => { g.ready = undefined; throw e; });
  await g.ready;
  return (await g.pool.query(text, values)).rows as T[];
}

export type Player = {
  id: string; name: string; phone: string; team: string; token: string; status: "attesa" | "si" | "no";
  data: Data | null; roommate_id: string | null; submitted_at: Date | null;
  travel: Travel | null; lodging: Lodging | null; quote: string | null; chosen_at: Date | null;
  paid_cents: number | null; paid_at: Date | null;
};
type Row = Omit<Player, "phone" | "token" | "data"> & { phone_enc: string | null; token_enc: string; data_enc: string | null };
const toPlayer = (r: Row): Player => ({
  id: r.id, name: r.name, team: r.team, status: r.status, roommate_id: r.roommate_id, submitted_at: r.submitted_at,
  travel: r.travel, lodging: r.lodging, quote: r.quote, chosen_at: r.chosen_at,
  paid_cents: r.paid_cents, paid_at: r.paid_at,
  phone: r.phone_enc ? decrypt(r.phone_enc) : "", token: decrypt(r.token_enc),
  data: r.data_enc ? JSON.parse(decrypt(r.data_enc)) : null,
});
export const allPlayers = async () => (await q<Row>("select * from players order by lower(name)")).map(toPlayer);
export const playerByToken = async (t: string) => {
  const [r] = await q<Row>("select * from players where token_hash = $1", [hash(t)]);
  return r ? toPlayer(r) : null;
};
export async function getSettings(): Promise<Settings> {
  const [r] = await q<{ data: Partial<Settings> }>("select data from settings where id = 1");
  const s = { ...DEFAULTS, ...r?.data };
  return { ...s, start: s.start || DEFAULTS.start, end: s.end || DEFAULTS.end, deadline: s.deadline || DEFAULTS.deadline };
}

/* ---------- limite tentativi ---------- */
export async function tooMany(k: string, max: number) {
  await q("delete from attempts where at < now() - interval '15 minutes'");
  // Registra prima di contare: richieste parallele non superano il limite.
  await q("insert into attempts (key) values ($1)", [k]);
  const [r] = await q<{ n: number }>("select count(*)::int n from attempts where key = $1", [k]);
  return r.n > max;
}
export const clearAttempts = (k: string) => q("delete from attempts where key = $1", [k]);
export async function clientKey(prefix: string) {
  const h = await headers();
  const ip = h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  return `${prefix}:${hash(ip).slice(0, 24)}`;
}

/* ---------- sessione organizzatore ---------- */
const COOKIE = "org";
// La password entra nella firma: cambiandola, le sessioni aperte decadono.
const sign = (exp: string) => createHmac("sha256", key("session")).update(exp + "|" + env("ADMIN_PASSWORD", 12)).digest("base64url");
export const checkPassword = (p: string) => same(p, env("ADMIN_PASSWORD", 12));
export async function openSession() {
  const exp = String(Date.now() + 12 * 3600_000);
  (await cookies()).set(COOKIE, `${exp}.${sign(exp)}`, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/admin", maxAge: 12 * 3600,
  });
}
export const closeSession = async () => { (await cookies()).set(COOKIE, "", { path: "/admin", maxAge: 0 }); };
export async function isAdmin() {
  const [exp, sig] = ((await cookies()).get(COOKIE)?.value ?? "").split(".");
  return !!exp && !!sig && Number(exp) > Date.now() && same(sig, sign(exp));
}
export async function requireAdmin() { if (!(await isAdmin())) redirect("/admin"); }
