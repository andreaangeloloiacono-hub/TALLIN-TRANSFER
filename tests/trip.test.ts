import test from "node:test";
import assert from "node:assert/strict";
import { COSTS, choiceState, euro, parseEuro, payment, paymentLabel, quoteOf, total } from "../lib/trip.ts";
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
