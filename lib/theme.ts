// Colori della squadra scelti dal pannello; i testi si adattano per restare leggibili.
export type Colors = { brand: string; accent: string };
export const COLORS: Colors = { brand: "#111111", accent: "#d71920" }; // Fury: nero, rosso e bianco
export const isHex = (s: unknown): s is string => typeof s === "string" && /^#[0-9a-f]{6}$/i.test(s);
const lum = (h: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrast = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
const INK = "#111820";
const on = (bg: string) => (contrast(bg, "#ffffff") >= contrast(bg, INK) ? "#ffffff" : INK);
export function themeVars(c: Colors) {
  const brand = isHex(c.brand) ? c.brand : COLORS.brand, accent = isHex(c.accent) ? c.accent : COLORS.accent;
  // Link e bordi stanno anche su fondo grigio chiaro e azzurrato: serve un margine oltre 4,5.
  const link = [accent, brand, INK].find((x) => contrast(x, "#ffffff") >= 5.2)!;
  return { brand, "on-brand": on(brand), blue: accent, "on-blue": on(accent), link };
}
