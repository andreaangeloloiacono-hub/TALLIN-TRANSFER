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
  { title: "Milano → Riga", info: "Da Riga a Tallinn si prosegue in bus FlixBus, 8,88 – 11,38 € con commissione. Da Malpensa Ryanair non vola a Riga.", list: [
    { day: "Gio 4 marzo", time: "11:55 – 15:35", route: "Bergamo → Riga", airline: "Ryanair FR 4714, diretto", price: 5600 },
    { day: "Gio 4 marzo", time: null, route: "Malpensa → Riga", airline: "airBaltic", price: 9500 },
    { day: "Ven 5 marzo", time: "11:25 – 15:05", route: "Bergamo → Riga", airline: "Ryanair FR 4714, diretto", price: 7299, group: true },
    { day: "Ven 5 marzo", time: "18:50 – 22:30", route: "Bergamo → Riga", airline: "Ryanair FR 9618, diretto", price: 3747, note: NIGHT },
    { day: "Ven 5 marzo", time: null, route: "Malpensa → Riga", airline: "airBaltic", price: 16200 },
    { day: "Sab 6 marzo", time: "09:15 – 12:55", route: "Bergamo → Riga", airline: "Ryanair FR 4714, diretto", price: 4399, note: LATE },
    { day: "Sab 6 marzo", time: "17:00 – 20:40", route: "Bergamo → Riga", airline: "Ryanair FR 9618, diretto", price: 8999, note: LATE } ] },
  { title: "Tallinn → Milano", info: "Domenica 7 marzo non ci sono voli diretti Ryanair: il primo dopo il torneo è lunedì 8.", list: [
    { day: "Dom 7 marzo", time: "13:40 – 20:05", route: "Tallinn → Vilnius → Malpensa", airline: "Wizz Air, cambio autonomo", price: 6712, group: true, note: "17,13 € + 49,99 €, due biglietti separati" },
    { day: "Dom 7 marzo", time: null, route: "Tallinn → Malpensa", airline: "airBaltic", price: 15400, note: "Di norma con scalo a Riga" },
    { day: "Dom 7 marzo", time: "23:05 – 00:55", route: "Riga → Bergamo", airline: "Ryanair FR 4715, diretto", price: 9599, note: "Prima serve il bus Tallinn – Riga. Atterra lunedì" },
    { day: "Lun 8 marzo", time: "parte 08:10", route: "Tallinn → Vilnius → Malpensa", airline: "Wizz Air, cambio autonomo", price: 3712, note: "Da Vilnius riparte alle 17:25. Serve una notte in più" },
    { day: "Lun 8 marzo", time: "13:20 – 15:10", route: "Riga → Bergamo", airline: "Ryanair FR 4715, diretto", price: 13599, note: "Prima serve il bus Tallinn – Riga. Serve una notte in più" },
    { day: "Lun 8 marzo", time: "11:50 – 14:00", route: "Tallinn → Malpensa", airline: "Ryanair FR 8903, diretto", price: 5859, note: "Serve una notte in più" },
    { day: "Lun 8 marzo", time: null, route: "Tallinn → Malpensa", airline: "airBaltic", price: 17700, note: "Serve una notte in più" } ] },
];

// Combinazioni che i giocatori possono scegliere. "gruppo" usa i costi del gruppo; le altre il prezzo in FARES, modificabile dal pannello.
// `extra` = notti oltre le due già previste (venerdì e sabato).
export type Route = { id: string; day: string; date: string; title: string; legs: string[]; note?: string; extra?: string };
export const OUT: Route[] = [
  { id: "gruppo", day: "Ven 5 marzo", date: "2027-03-05", title: "Con il gruppo: Bergamo – Riga, poi bus", legs: ["Ryanair 11:25 – 15:05", "FlixBus 17:30 – 21:50"] },
  { id: "ven-sera", day: "Ven 5 marzo", date: "2027-03-05", title: "Bergamo – Riga di sera, poi bus notturno", legs: ["Ryanair 18:50 – 22:30", "FlixBus 01:05 – 05:35 di sabato"], note: "Arrivi all’alba del giorno del torneo" },
  { id: "ven-bt", day: "Ven 5 marzo", date: "2027-03-05", title: "Malpensa – Tallinn con airBaltic", legs: ["Di norma con scalo a Riga"], note: "Orario da confermare" },
  { id: "sab-diretto", day: "Sab 6 marzo", date: "2027-03-06", title: "Malpensa – Tallinn diretto", legs: ["Ryanair 07:10 – 11:15"], note: "Il torneo inizia alle 13:00: margine stretto" },
  { id: "gio-bus", day: "Gio 4 marzo", date: "2027-03-04", title: "Bergamo – Riga, poi bus", legs: ["Ryanair 11:55 – 15:35", "FlixBus 20:35 – 00:50"], extra: "giovedì" },
  { id: "gio-bt", day: "Gio 4 marzo", date: "2027-03-04", title: "Malpensa – Tallinn con airBaltic", legs: ["Di norma con scalo a Riga"], note: "Orario da confermare", extra: "giovedì" },
];
export const BACK: Route[] = [
  { id: "gruppo", day: "Dom 7 marzo", date: "2027-03-07", title: "Con il gruppo: Tallinn – Vilnius – Malpensa", legs: ["Wizz Air 13:40 – 14:55", "Wizz Air 18:25 – 20:05"] },
  { id: "dom-riga", day: "Dom 7 marzo", date: "2027-03-08", title: "Bus per Riga, poi Riga – Bergamo", legs: ["FlixBus 14:45 – 19:05", "Ryanair 23:05 – 00:55"], note: "Atterri nella notte tra domenica e lunedì" },
  { id: "dom-bt", day: "Dom 7 marzo", date: "2027-03-07", title: "Tallinn – Malpensa con airBaltic", legs: ["Di norma con scalo a Riga"], note: "Orario da confermare" },
  { id: "lun-diretto", day: "Lun 8 marzo", date: "2027-03-08", title: "Tallinn – Malpensa diretto", legs: ["Ryanair 11:50 – 14:00"], extra: "domenica" },
  { id: "lun-wizz", day: "Lun 8 marzo", date: "2027-03-08", title: "Tallinn – Vilnius – Malpensa", legs: ["Wizz Air, parte alle 08:10", "Wizz Air, parte alle 17:25"], note: "Lunga attesa a Vilnius", extra: "domenica" },
  { id: "lun-riga", day: "Lun 8 marzo", date: "2027-03-08", title: "Bus per Riga, poi Riga – Bergamo", legs: ["FlixBus 07:05 – 11:25", "Ryanair 13:20 – 15:10"], note: "Meno di due ore tra bus e volo", extra: "domenica" },
  { id: "lun-bt", day: "Lun 8 marzo", date: "2027-03-08", title: "Tallinn – Malpensa con airBaltic", legs: ["Di norma con scalo a Riga"], note: "Orario da confermare", extra: "domenica" },
];
// Volo più eventuale bus, commissione FlixBus compresa. null = non proposta ai giocatori.
export const FARES: Record<string, number | null> = {
  "ven-sera": 3747 + 1138, "ven-bt": 23700, "sab-diretto": 11329, "gio-bus": 5600 + 888, "gio-bt": 10800,
  "dom-riga": 1138 + 9599, "dom-bt": 15400, "lun-diretto": 5859, "lun-wizz": 1713 + 1999, "lun-riga": 1088 + 13599, "lun-bt": 17700,
};
