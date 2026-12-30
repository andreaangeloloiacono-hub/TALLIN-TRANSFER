import type { Metadata, Viewport } from "next";
import "@fontsource/barlow-condensed/600.css";
import "@fontsource/barlow-condensed/700.css";
import "@fontsource-variable/figtree";
import "./globals.css";
export const metadata: Metadata = {
  title: "Trasferta Tallinn", description: "Conferma la presenza e inserisci i dati per il viaggio.",
  robots: { index: false, follow: false }, icons: { icon: "/icon-192.png", apple: "/icon-192.png" },
  appleWebApp: { capable: true, title: "Tallinn", statusBarStyle: "default" }, formatDetection: { telephone: false },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0b1f33" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="it"><body>{children}</body></html>;
}
