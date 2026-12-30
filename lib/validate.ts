import { isDate, nameCodes, normCode, parseCF } from "./cf.ts";
import { COLORS, type Colors } from "./theme.ts";
import { COSTS, type Costs } from "./trip.ts";

export type Settings = { title: string; organizer: string; start: string; end: string; deadline: string; teams: string[]; costs: Costs; hostelName: string; hostelNote: string; colors: Colors };
export const DEFAULTS: Settings = { title: "Trasferta Tallinn", organizer: "", start: "2027-03-05", end: "2027-03-07", deadline: "2027-01-05", teams: ["Fury Milano", "Fury Bergamo", "Colpo Alto", "Hammers"], costs: COSTS, hostelName: "", hostelNote: "", colors: COLORS };

// Riconosce la squadra anche se scritta con maiuscole diverse.
export const matchTeam = (t: string, teams: string[]) => teams.find((x) => x.toLowerCase() === t.trim().replace(/\s+/g, " ").toLowerCase());

export const DOCS: Record<string, string> = {
  cie: "Carta d'identità elettronica italiana",
  passport: "Passaporto",
  eu: "Carta d'identità di altro Paese UE",
};
export const FIELDS = {
  lastName: "Cognome", firstName: "Nome", noCf: "Senza codice fiscale", cf: "Codice fiscale", sex: "Sesso",
  birthDate: "Data di nascita", birthPlace: "Luogo di nascita", citizenship: "Cittadinanza",
  address: "Indirizzo", zip: "CAP", city: "Comune", province: "Provincia",
  phone: "Telefono", email: "Email",
  docType: "Documento", docNumber: "Numero documento", docIssuer: "Rilasciato da", docIssued: "Data di rilascio", docExpiry: "Scadenza documento",
  emergencyName: "Contatto di emergenza", emergencyPhone: "Telefono emergenza",
  guardianName: "Genitore o tutore", guardianPhone: "Telefono genitore",
} as const;
export type Key = keyof typeof FIELDS;
export type Data = Record<Key, string>;
export type Errors = Partial<Record<Key | "attending" | "travel" | "lodging" | "team" | "roommate" | "privacy" | "form", string>>;

export const today = () => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Rome" }).format(new Date());
export const itDate = (s: string) => (s ? s.split("-").reverse().join("/") : "");

export function isMinor(birthDate: string, at: string) {
  if (!isDate(birthDate)) return false;
  return `${Number(birthDate.slice(0, 4)) + 18}${birthDate.slice(4)}` > at;
}

export function validate(raw: Record<string, string>, s: Settings): { data: Data; errors: Errors } {
  const data = {} as Data;
  for (const k of Object.keys(FIELDS) as Key[]) data[k] = String(raw[k] ?? "").trim().replace(/\s+/g, " ").slice(0, 160);
  data.cf = normCode(data.cf);
  data.docNumber = normCode(data.docNumber);
  data.province = data.province.toUpperCase();
  const e: Errors = {};
  const now = today();
  const optional: Key[] = ["noCf", "cf", "guardianName", "guardianPhone", "province", "zip"];
  for (const k of Object.keys(FIELDS) as Key[]) if (!data[k] && !optional.includes(k)) e[k] = "Campo obbligatorio";

  if (data.birthDate && (!isDate(data.birthDate) || data.birthDate >= now || data.birthDate < "1910-01-01")) e.birthDate = "Data non valida";
  if (data.sex && !["M", "F"].includes(data.sex)) e.sex = "Scelta non valida";
  if (data.noCf) data.cf = "";
  else if (!data.cf) e.cf = "Campo obbligatorio";
  else {
    const p = parseCF(data.cf);
    if (!p) e.cf = "Codice non valido: ricontrolla i 16 caratteri";
    else if (data.firstName && data.lastName && nameCodes(data.lastName, data.firstName) !== data.cf.slice(0, 6))
      e.cf = "Non corrisponde a nome e cognome: scrivili come sulla tessera sanitaria";
    else if (!e.birthDate && data.birthDate.slice(2) !== p.birthDate.slice(2)) e.birthDate = "Non corrisponde al codice fiscale";
    else if (!e.sex && data.sex !== p.sex) e.sex = "Non corrisponde al codice fiscale";
  }
  for (const k of ["phone", "emergencyPhone", "guardianPhone"] as const)
    if (data[k] && !/^\+?\d{8,15}$/.test(data[k].replace(/[\s.\-/()]/g, ""))) e[k] = "Numero non valido";
  if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) e.email = "Email non valida";

  if (data.docType && !(data.docType in DOCS)) e.docType = "Scelta non valida";
  if (data.docType === "cie" && data.docNumber && !/^[A-Z]{2}\d{5}[A-Z]{2}$/.test(data.docNumber))
    e.docNumber = "Il numero della CIE è in alto a destra, tipo CA12345AB";
  if (data.docIssued && (!isDate(data.docIssued) || data.docIssued > now)) e.docIssued = "Data non valida";
  if (data.docExpiry) {
    if (!isDate(data.docExpiry)) e.docExpiry = "Data non valida";
    else if (data.docExpiry < now) e.docExpiry = "Documento scaduto: va rinnovato prima di partire";
    else if (s.end && data.docExpiry < s.end) e.docExpiry = `Scade prima del rientro (${itDate(s.end)}): va rinnovato`;
    else if (data.docIssued && data.docExpiry <= data.docIssued) e.docExpiry = "Deve essere dopo il rilascio";
  }
  if (isMinor(data.birthDate, s.start || now)) {
    if (!data.guardianName) e.guardianName = "Obbligatorio per i minorenni";
    if (!data.guardianPhone) e.guardianPhone = "Obbligatorio per i minorenni";
  } else data.guardianName = data.guardianPhone = "";
  return { data, errors: e };
}
