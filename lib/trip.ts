// Programma e costi della trasferta. I costi si cambiano dal pannello; il programma qui.
export type Costs = { out: number; bus: number; back: number; hotel: number; hostel: number | null; insurance: number }; // centesimi di euro
export const COSTS: Costs = { out: 7000, bus: 938, back: 3916, hotel: 6229, hostel: null, insurance: 2990 };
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
export const TRAVEL: Record<Travel, string> = { gruppo: "Voli del gruppo", autonomo: "Per conto proprio" };
export const LODGING: Record<Lodging, string> = { hotel: "Hotel", ostello: "Ostello" };
export const isTravel = (v: unknown): v is Travel => v === "gruppo" || v === "autonomo";
export const isLodging = (v: unknown): v is Lodging => v === "hotel" || v === "ostello";

export const euro = (c: number | null) => (c === null ? "da confermare" : (c / 100).toFixed(2).replace(".", ",") + " €");
export const transport = (c: Costs) => c.out + c.bus + c.back;
export const bed = (c: Costs, l: Lodging) => (l === "hotel" ? c.hotel : c.hostel);
export function total(c: Costs, t: Travel, l: Lodging): number | null {
  const b = bed(c, l);
  return b === null ? null : b + c.insurance + (t === "gruppo" ? transport(c) : 0);
}
// Fotografia di ciò che il giocatore ha approvato: se i suoi costi cambiano, deve riconfermare.
export const quoteOf = (c: Costs, t: Travel, l: Lodging) => `${t}:${t === "gruppo" ? transport(c) : 0}:${l}:${bed(c, l) ?? "nd"}:${c.insurance}`;
export type Choice = { travel: Travel | null; lodging: Lodging | null; quote: string | null };
export const choiceState = (p: Choice, c: Costs): "manca" | "cambiata" | "ok" =>
  !p.travel || !p.lodging ? "manca" : p.quote === quoteOf(c, p.travel, p.lodging) ? "ok" : "cambiata";

// Pagamento in contanti, segnato solo dall'organizzatore. `due` null = importo non ancora definito.
export function payment(p: Choice & { status: string; paid_cents: number | null }, c: Costs) {
  const due = p.status === "no" ? 0 : p.status === "si" && choiceState(p, c) === "ok" ? total(c, p.travel!, p.lodging!) : null;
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
