import test from "node:test";
import assert from "node:assert/strict";
import { nameCodes, parseCF } from "../lib/cf.ts";
import { DEFAULTS, isMinor, validate } from "../lib/validate.ts";

const ok = { lastName: "Rossi", firstName: "Mario", cf: "RSSMRA85T10A562S", sex: "M", birthDate: "1985-12-10", birthPlace: "San Giuliano Terme", citizenship: "Italiana", address: "Via Roma 1", zip: "20100", city: "Milano", province: "mi", phone: "+39 333 1234567", email: "a@b.it", docType: "cie", docNumber: "CA12345AB", docIssuer: "Comune", docIssued: "2024-01-10", docExpiry: "2034-12-10", emergencyName: "Anna", emergencyPhone: "3331234567" };
const s = { ...DEFAULTS, start: "2027-05-01", end: "2027-05-04" };

test("codice fiscale", () => {
  assert.deepEqual(parseCF("rssmra85t10a562s"), { birthDate: "1985-12-10", sex: "M" });
  assert.equal(parseCF("RSSMRA85T10A562A"), null);
  assert.equal(nameCodes("Rossi", "Mario"), "RSSMRA");
  assert.equal(nameCodes("Fo", "Gianfranco"), "FOXGFR");
  assert.equal(nameCodes("D'Alò", "Al"), "DLALAX");
});
test("dati completi validi", () => assert.deepEqual(validate(ok, s).errors, {}));
test("incongruenze", () => {
  assert.ok(validate({ ...ok, firstName: "Luca" }, s).errors.cf);
  assert.ok(validate({ ...ok, birthDate: "1985-12-11" }, s).errors.birthDate);
  assert.ok(validate({ ...ok, docExpiry: "2027-05-03" }, s).errors.docExpiry);
  assert.deepEqual(validate({ ...ok, docExpiry: "2027-05-04" }, s).errors, {});
  assert.ok(validate({ ...ok, docNumber: "AX1234567" }, s).errors.docNumber);
});
test("minorenni", () => {
  assert.equal(isMinor("2009-05-02", "2027-05-01"), true);
  assert.equal(isMinor("2009-05-01", "2027-05-01"), false);
  assert.ok(validate({ ...ok, cf: "", noCf: "1", birthDate: "2012-01-01" }, s).errors.guardianName);
});
