// Partenze possibili, lette dai siti delle compagnie il giorno CHECKED. Prezzi in centesimi, a persona, solo andata.
export const CHECKED = "2026-12-30";
export type Flight = { day: string; time: string | null; route: string; airline: string; price: number | null; note?: string; group?: boolean };
const NIGHT = "Arrivo tardi a Riga: per Tallinn servono ancora più di 4 ore di bus";
const LATE = "Non arriva in tempo per il torneo delle 13:00";
export const FLIGHTS: { title: string; info: string; list: Flight[] }[] = [
  { title: "Milano → Tallinn", info: "Venerdì 5 marzo non ci sono voli diretti Ryanair. Da Bergamo Ryanair non vola a Tallinn.", list: [
    { day: "Gio 4 marzo", time: null, route: "Malpensa → Tallinn", airline: "airBaltic", price: 10800, note: "Di norma con scalo a Riga" },
    { day: "Ven 5 marzo", time: null, route: "Malpensa → Tallinn", airline: "airBaltic", price: 23700, note: "Di norma con scalo a Riga" },
    { day: "Sab 6 marzo", time: "07:10 – 11:15", route: "Malpensa → Tallinn", airline: "Ryanair FR 8902, diretto", price: 11329, note: "Il torneo inizia alle 13:00: margine stretto" },
    { day: "Sab 6 marzo", time: null, route: "Malpensa → Tallinn", airline: "airBaltic", price: 15100, note: "Controlla che arrivi prima delle 13:00" } ] },
  { title: "Milano → Riga", info: "Da Riga a Tallinn si prosegue in bus. Da Malpensa Ryanair non vola a Riga.", list: [
    { day: "Gio 4 marzo", time: "11:55 – 15:35", route: "Bergamo → Riga", airline: "Ryanair FR 4714, diretto", price: 5600 },
    { day: "Gio 4 marzo", time: null, route: "Malpensa → Riga", airline: "airBaltic", price: 9500 },
    { day: "Ven 5 marzo", time: "11:25 – 15:05", route: "Bergamo → Riga", airline: "Ryanair FR 4714, diretto", price: null, group: true },
    { day: "Ven 5 marzo", time: "18:50 – 22:30", route: "Bergamo → Riga", airline: "Ryanair FR 9618, diretto", price: 3747, note: NIGHT },
    { day: "Ven 5 marzo", time: null, route: "Malpensa → Riga", airline: "airBaltic", price: 16200 },
    { day: "Sab 6 marzo", time: "09:15 – 12:55", route: "Bergamo → Riga", airline: "Ryanair FR 4714, diretto", price: 4399, note: LATE },
    { day: "Sab 6 marzo", time: "17:00 – 20:40", route: "Bergamo → Riga", airline: "Ryanair FR 9618, diretto", price: null, note: LATE } ] },
  { title: "Tallinn → Milano", info: "Domenica 7 marzo non ci sono voli diretti Ryanair: il primo dopo il torneo è lunedì 8.", list: [
    { day: "Dom 7 marzo", time: "13:40 – 20:05", route: "Tallinn → Vilnius → Malpensa", airline: "Wizz Air, cambio autonomo", price: 3916, group: true, note: "Orari e prezzo del volantino, non ricontrollati" },
    { day: "Dom 7 marzo", time: null, route: "Tallinn → Malpensa", airline: "airBaltic", price: 15400, note: "Di norma con scalo a Riga" },
    { day: "Dom 7 marzo", time: "23:05 – 00:55", route: "Riga → Bergamo", airline: "Ryanair FR 4715, diretto", price: null, note: "Prima serve il bus Tallinn – Riga. Atterra lunedì" },
    { day: "Lun 8 marzo", time: "11:50 – 14:00", route: "Tallinn → Malpensa", airline: "Ryanair FR 8903, diretto", price: 5859, note: "Serve una notte in più" },
    { day: "Lun 8 marzo", time: null, route: "Tallinn → Malpensa", airline: "airBaltic", price: 17700, note: "Serve una notte in più" } ] },
];
