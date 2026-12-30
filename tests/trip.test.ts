import test from "node:test";
import assert from "node:assert/strict";
import { BACK, FARES, OUT } from "../lib/flights.ts";
import { COSTS, choiceState, returnDate, transport, euro, parseEuro, payment, paymentLabel, quoteOf, total } from "../lib/trip.ts";
test("costi del volantino più assicurazione", () => {
  assert.equal(euro(total(COSTS, "gruppo", "hotel")), "210,73 €");
  assert.equal(euro(total(COSTS, "autonomo", "hotel")), "92,19 €");
  assert.equal(total(COSTS, "gruppo", "ostello"), null);
});
test("riconferma solo per chi è toccato dal cambio", () => {
  const p = (t: "gruppo" | "autonomo", l: "hotel" | "ostello") => ({ travel: t, lodging: l, quote: quoteOf(COSTS, t, l) });
  const flight = { ...COSTS, out: 8000 }, hostel = { ...COSTS, hostel: 4000 };
  assert.equal(choiceState(p("gruppo", "hotel"), flight), "cambiata");
  assert.equal(choiceState(p("autonomo", "hotel"), flight), "ok");
  assert.equal(choiceState(p("gruppo", "hotel"), hostel), "ok");
  assert.equal(choiceState(p("gruppo", "ostello"), hostel), "cambiata");
  assert.equal(choiceState({ travel: "gruppo", lodging: "hotel", quote: "gruppo:11854:hotel:6229" }, COSTS), "cambiata"); // approvata prima dell'assicurazione
  assert.equal(choiceState({ travel: null, lodging: null, quote: null }, COSTS), "manca");
});
test("importi", () => { assert.equal(parseEuro("62,29 €"), 6229); assert.equal(parseEuro("9.38"), 938); assert.equal(parseEuro("abc"), null); });
test("pagamenti in contanti", () => {
  const p = { status: "si", travel: "gruppo" as const, lodging: "hotel" as const, quote: quoteOf(COSTS, "gruppo", "hotel"), paid_cents: null as number | null };
  assert.equal(paymentLabel(payment(p, COSTS)), "Da pagare 210,73 €");
  assert.equal(paymentLabel(payment({ ...p, paid_cents: 21073 }, COSTS)), "Pagato 210,73 €");
  assert.equal(paymentLabel(payment({ ...p, paid_cents: 17000 }, COSTS)), "Versati 170,00 €, mancano 40,73 €");
  assert.equal(paymentLabel(payment({ ...p, status: "no", paid_cents: 21073 }, COSTS)), "Da restituire 210,73 €");
  assert.equal(payment(p, { ...COSTS, hotel: 7000 }).due, null);
});
test("combinazioni di volo", () => {
  assert.equal(quoteOf(COSTS, "gruppo", "hotel"), "gruppo:11854:hotel:6229:2990"); // formato delle approvazioni già salvate
  assert.deepEqual([...OUT, ...BACK].map((r) => r.id).filter((x) => x !== "gruppo").sort(), Object.keys(FARES).sort());
  for (const a of OUT) for (const b of BACK) assert.ok(transport(COSTS, { out_route: a.id, back_route: b.id })! > 0);
  const r = { out_route: "sab-diretto", back_route: "lun-diretto" }, q = quoteOf(COSTS, "gruppo", "hotel", r);
  assert.equal(euro(total(COSTS, "gruppo", "hotel", r)), "264,07 €");
  const p = { travel: "gruppo" as const, lodging: "hotel" as const, quote: q, ...r };
  assert.equal(choiceState(p, COSTS), "ok");
  assert.equal(choiceState(p, { ...COSTS, out: 9000 }), "ok"); // non usa i voli del gruppo
  assert.equal(choiceState(p, { ...COSTS, fares: { ...FARES, "sab-diretto": 12000 } }), "cambiata");
  assert.equal(choiceState(p, { ...COSTS, fares: { ...FARES, "sab-diretto": null } }), "cambiata");
  assert.equal(transport(COSTS, { out_route: "inventato" }), null);
  assert.equal(returnDate("2027-03-07", p), "2027-03-08");
  assert.equal(returnDate("2027-03-07", { travel: "gruppo" }), "2027-03-07");
});
