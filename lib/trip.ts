// Programma e costi della trasferta. I costi si cambiano dal pannello; il programma qui.
import { BACK, FARES, OUT, type Route } from "./flights.ts";
export type Costs = { out: number; bus: number; back: number; hotel: number; hostel: number | null; insurance: number; fares: Record<string, number | null> }; // centesimi di euro
export const COSTS: Costs = { out: 7000, bus: 938, back: 3916, hotel: 6229, hostel: null, insurance: 2990, fares: FARES };
export const HOTEL = "Hampton by Hilton Tallinn";

export const PROGRAM = [
  { day: "Venerdì 5 marzo", title: "Andata: Milano, Riga, Tallinn", legs: [
    { time: "11:25 – 15:05", what: "Bergamo (BGY) → Riga (RIX)", how: "Ryanair, volo diretto" },
    { time: "17:30 – 21:50", what: "Riga → Tallinn", how: "FlixBus, partenza dalla stazione autobus" },
    { time: "Sera", what: "Check-in a Tallinn", how: "Hotel o ostello, secondo la tua scelta" } ] },
  { day: "Sabato 6 marzo", title: "8-A-Side Cup, Viimsi", legs: [
    { time: "Dalle 13:00", what: "Torneo internazionale di calcio a 8", how: "10 squadre, organizzato da Fury SC e Viimsi JK" },
    { time: "Dove", what: "Viimsi Jalgpalli- ja kergejõustikuhall", how: "Campo al coperto e riscaldato, vicino a Tallinn" },
    { time: "Extra", what: "Premi di squadra e individuali", how: "Diretta streaming, foto e video delle partite" } ] },
  { day: "Domenica 7 marzo", title: "Ritorno: Tallinn, Vilnius, Milano", legs: [
    { time: "13:40 – 14:55", what: "Tallinn (TLL) → Vilnius (VNO)", how: "Wizz Air, prima tratta" },
    { time: "18:25 – 20:05", what: "Vilnius (VNO) → Milano Malpensa (MXP)", how: "Wizz Air, seconda tratta con cambio autonomo" } ] },
];

export type Travel = "gruppo" | "autonomo";
export type Lodging = "hotel" | "ostello";
export const TRAVEL: Record<Travel, string> = { gruppo: "Biglietti dall’organizzatore", autonomo: "Per conto proprio" };
export const LODGING: Record<Lodging, string> = { hotel: "Hotel", ostello: "Ostello" };
export const isTravel = (v: unknown): v is Travel => v === "gruppo" || v === "autonomo";
export const isLodging = (v: unknown): v is Lodging => v === "hotel" || v === "ostello";

export const euro = (c: number | null) => (c === null ? "da confermare" : (c / 100).toFixed(2).replace(".", ",") + " €");
export type Routes = { out_route: string | null; back_route: string | null }; // null = percorso del gruppo
export const outOf = (id?: string | null): Route | undefined => OUT.find((r) => r.id === (id || "gruppo"));
export const backOf = (id?: string | null): Route | undefined => BACK.find((r) => r.id === (id || "gruppo"));
export const outPrice = (c: Costs, id?: string | null) => (!outOf(id) ? null : !id || id === "gruppo" ? c.out + c.bus : c.fares[id] ?? null);
export const backPrice = (c: Costs, id?: string | null) => (!backOf(id) ? null : !id || id === "gruppo" ? c.back : c.fares[id] ?? null);
export function transport(c: Costs, r?: Partial<Routes>): number | null {
  const a = outPrice(c, r?.out_route), b = backPrice(c, r?.back_route);
  return a === null || b === null ? null : a + b;
}
export const routeText = (r?: Route) => (r ? `${r.day}, ${r.title}` : "");
export const extraNights = (r: Partial<Routes>) => [outOf(r.out_route)?.extra, backOf(r.back_route)?.extra].filter((x): x is string => !!x);
// Giorno di rientro: può essere dopo la fine prevista della trasferta.
export const returnDate = (end: string, p: { travel: string | null } & Partial<Routes>) => {
  const d = p.travel === "gruppo" ? backOf(p.back_route)?.date ?? "" : "";
  return p.back_route && d > end ? d : end;
};
export const bed = (c: Costs, l: Lodging) => (l === "hotel" ? c.hotel : c.hostel);
export function total(c: Costs, t: Travel, l: Lodging, r?: Partial<Routes>): number | null {
  const b = bed(c, l), v = t === "gruppo" ? transport(c, r) : 0;
  return b === null || v === null ? null : b + c.insurance + v;
}
// Fotografia di ciò che il giocatore ha approvato: se i suoi costi cambiano, deve riconfermare.
export const quoteOf = (c: Costs, t: Travel, l: Lodging, r?: Partial<Routes>) => {
  const a = r?.out_route || "gruppo", b = r?.back_route || "gruppo";
  // Il formato di chi viaggia con il gruppo non cambia: le approvazioni già date restano valide.
  return `${t}:${t === "gruppo" ? transport(c, r) ?? "nd" : 0}:${l}:${bed(c, l) ?? "nd"}:${c.insurance}` + (t === "gruppo" && (a !== "gruppo" || b !== "gruppo") ? `:${a}+${b}` : "");
};
export type Choice = { travel: Travel | null; lodging: Lodging | null; quote: string | null } & Partial<Routes>;
export const choiceState = (p: Choice, c: Costs): "manca" | "cambiata" | "ok" =>
  !p.travel || !p.lodging ? "manca" : p.quote === quoteOf(c, p.travel, p.lodging, p) && (p.travel === "autonomo" || transport(c, p) !== null) ? "ok" : "cambiata";

// Pagamento in contanti, segnato solo dall'organizzatore. `due` null = importo non ancora definito.
export function payment(p: Choice & { status: string; paid_cents: number | null }, c: Costs) {
  const due = p.status === "no" ? 0 : p.status === "si" && choiceState(p, c) === "ok" ? total(c, p.travel!, p.lodging!, p) : null;
  const paid = p.paid_cents ?? 0;
  return { due, paid, diff: due === null ? null : due - paid };
}
export function paymentLabel(x: ReturnType<typeof payment>): string {
  if (x.diff === null) return x.paid ? `Versati ${euro(x.paid)}, importo da definire` : "—";
  if (x.diff > 0) return x.paid ? `Versati ${euro(x.paid)}, mancano ${euro(x.diff)}` : `Da pagare ${euro(x.diff)}`;
  if (x.diff < 0) return `Da restituire ${euro(-x.diff)}`;
  return x.paid ? `Pagato ${euro(x.paid)}` : "—";
}

export function parseEuro(s: string): number | null {
  const t = s.replace(/[€\s]/g, "").replace(",", ".");
  return /^\d{1,5}(\.\d{1,2})?$/.test(t) ? Math.round(Number(t) * 100) : null;
}
