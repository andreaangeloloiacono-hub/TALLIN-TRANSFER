// Controllo del codice fiscale italiano (compresi i codici con omocodia).
const MONTHS = "ABCDEHLMPRST";
const OMO = "LMNPQRSTUV";
const ODD: Record<string, number> = {};
[1, 0, 5, 7, 9, 13, 15, 17, 19, 21].forEach((v, i) => (ODD[String(i)] = v));
[1, 0, 5, 7, 9, 13, 15, 17, 19, 21, 2, 4, 18, 20, 11, 3, 6, 8, 12, 14, 16, 10, 22, 25, 24, 23]
  .forEach((v, i) => (ODD[String.fromCharCode(65 + i)] = v));

export const normCode = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "");

export function parseCF(input: string): { birthDate: string; sex: "M" | "F" } | null {
  const cf = normCode(input);
  if (!/^[A-Z]{6}[0-9LMNPQRSTUV]{2}[ABCDEHLMPRST][0-9LMNPQRSTUV]{2}[A-Z][0-9LMNPQRSTUV]{3}[A-Z]$/.test(cf)) return null;
  let sum = 0;
  for (let i = 0; i < 15; i++) {
    const c = cf[i];
    sum += i % 2 === 0 ? ODD[c] : /\d/.test(c) ? Number(c) : c.charCodeAt(0) - 65;
  }
  if (String.fromCharCode(65 + (sum % 26)) !== cf[15]) return null;
  const num = (s: string) => Number([...s].map((c) => (/\d/.test(c) ? c : OMO.indexOf(c))).join(""));
  let day = num(cf.slice(9, 11));
  const sex = day > 40 ? "F" : "M";
  if (day > 40) day -= 40;
  const now = new Date();
  let year = 2000 + num(cf.slice(6, 8));
  if (year > now.getUTCFullYear()) year -= 100;
  const month = MONTHS.indexOf(cf[8]) + 1;
  const birthDate = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  return isDate(birthDate) ? { birthDate, sex } : null;
}

export function nameCodes(last: string, first: string): string {
  const clean = (s: string) => s.normalize("NFD").toUpperCase().replace(/[^A-Z]/g, "");
  const split = (s: string) => ({ c: s.replace(/[AEIOU]/g, ""), v: s.replace(/[^AEIOU]/g, "") });
  const l = split(clean(last)), f = split(clean(first));
  const fc = f.c.length > 3 ? f.c[0] + f.c[2] + f.c[3] : f.c;
  return (l.c + l.v + "XXX").slice(0, 3) + (fc + f.v + "XXX").slice(0, 3);
}

export function isDate(s: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s + "T00:00:00Z");
  return !isNaN(+d) && d.toISOString().slice(0, 10) === s;
}
