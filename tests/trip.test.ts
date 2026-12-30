import test from "node:test";
import assert from "node:assert/strict";
import { COSTS, choiceState, euro, parseEuro, quoteOf, total } from "../lib/trip.ts";
test("costi come da volantino", () => {
  assert.equal(euro(total(COSTS, "gruppo", "hotel")), "180,83 €");
  assert.equal(euro(total(COSTS, "autonomo", "hotel")), "62,29 €");
  assert.equal(total(COSTS, "gruppo", "ostello"), null);
});
test("riconferma solo per chi è toccato dal cambio", () => {
  const p = (t: "gruppo" | "autonomo", l: "hotel" | "ostello") => ({ travel: t, lodging: l, quote: quoteOf(COSTS, t, l) });
  const flight = { ...COSTS, out: 8000 }, hostel = { ...COSTS, hostel: 4000 };
  assert.equal(choiceState(p("gruppo", "hotel"), flight), "cambiata");
  assert.equal(choiceState(p("autonomo", "hotel"), flight), "ok");
  assert.equal(choiceState(p("gruppo", "hotel"), hostel), "ok");
  assert.equal(choiceState(p("gruppo", "ostello"), hostel), "cambiata");
  assert.equal(choiceState({ travel: null, lodging: null, quote: null }, COSTS), "manca");
});
test("importi", () => { assert.equal(parseEuro("62,29 €"), 6229); assert.equal(parseEuro("9.38"), 938); assert.equal(parseEuro("abc"), null); });
