export async function onRequestGet() {
  return new Response(JSON.stringify({
    ok: true,
    app: "challengers-s5-guide",
    ver: "cf-pages-v1",
    season: { start: "2026-12-17", end: "2027-03-17", name: "SELECTION" },
    maintenance: {
      codes: ["OPENAPI00007", "OPENAPI00009"],
      windows: [{ label: "2026-12-17(목) 본섭 패치 API 점검", start: "2026-12-17T06:00:00+09:00", end: "2026-12-17T13:00:00+09:00" }]
    }
  }), {
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
  });
}
