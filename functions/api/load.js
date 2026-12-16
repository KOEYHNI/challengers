/* functions/api/load.js — 앱이 열릴 때 한 번 부르는 공용 정보
 * ------------------------------------------------------------------
 *  모두에게 보여도 되는 값만 내려준다(사용자 키·닉네임 없음).
 *  maintenance.windows 는 앱·char·spec 과 같은 모양으로 맞춘다:
 *    [{ date:"YYYY-MM-DD", from:"HH:MM", to:"HH:MM", label:"…" }]   ← 한국 시간
 *  maintenance.now 는 "지금 그 점검 창 안인가" — 창 객체 또는 null.
 *  (예전에는 start/end ISO 문자열이 섞여 있어 화면마다 해석이 달랐다)
 */
const MAINT_CODES = ["OPENAPI00010", "OPENAPI00011"];
const MAINT_WINDOWS = [
  { date: "2026-12-17", from: "03:00", to: "09:00", label: "12/17(목) ver1.2.422 정기점검 · 챌린저스 시즌5 오픈" }
];

function currentMaintWindow() {
  const d = new Date(Date.now() + 9 * 60 * 60 * 1000);
  const ymd = d.toISOString().slice(0, 10);
  const hm = d.toISOString().slice(11, 16);
  for (const w of MAINT_WINDOWS) {
    if (w.date === ymd && w.from <= hm && hm < w.to) return w;
  }
  return null;
}

export async function onRequestGet() {
  return new Response(JSON.stringify({
    ok: true,
    app: "challengers-s5-guide",
    ver: "cf-pages-v2",
    season: { start: "2026-12-17", end: "2027-03-17", name: "SELECTION" },
    maintenance: {
      codes: MAINT_CODES.slice(),
      windows: MAINT_WINDOWS,
      now: currentMaintWindow()
    }
  }), {
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
  });
}
