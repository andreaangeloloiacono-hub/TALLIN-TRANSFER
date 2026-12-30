import { getSettings, playerByToken } from "@/lib/server";
// L'app installata si apre direttamente sul link personale del giocatore.
export async function GET(_: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!(await playerByToken(token))) return new Response("Non trovato", { status: 404 });
  const s = await getSettings();
  const url = `/g/${token}`;
  return Response.json({
    name: s.title, short_name: "Tallinn", lang: "it", id: url, start_url: url, scope: url, display: "standalone",
    background_color: "#f5f5f5", theme_color: s.colors.brand,
    icons: [192, 512].map((n) => ({ src: `/icon-${n}.png`, sizes: `${n}x${n}`, type: "image/png", purpose: "any maskable" })),
  }, { headers: { "content-type": "application/manifest+json", "cache-control": "private, no-store" } });
}
