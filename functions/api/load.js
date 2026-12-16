export async function onRequestGet() {
  return new Response(JSON.stringify({
    ok: true,
    app: "challengers-s5-guide",
    ver: "cf-pages-v1",
    season: { start: "2026-12-17", end: "2027-03-17", name: "SELECTION" },
    maintenance: {
      codes: ["OPENAPI00010", "OPENAPI00011"],
      windows: [{ label: "12/17(목) ver1.2.422 정기점검 · 챌린저스 시즌5 오픈", start: "2026-12-17T03:00:00+09:00", end: "2026-12-17T09:00:00+09:00" }]
    }
  }), {
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
  });
}
