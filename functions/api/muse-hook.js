/* functions/api/muse-hook.js — 뮤즈(muse.ai) 무승인 POST 수신함 (STATE_KV 영구 저장)
 *  POST /api/muse-hook            → JSON/CSV/텍스트 저장 (최대 500KB)
 *  GET  /api/muse-hook            → 최근 수신 목록 (메타데이터 + latest 미리보기)
 *  GET  /api/muse-hook?id=<id>    → 특정 수신 원문 전체 조회
 *  GET  /api/muse-hook?latest=1   → 가장 최근 수신 원문 전체 조회
 */
const MAX_BYTES = 512000;
const INDEX_KEY = "muse:index";
const MAX_INDEX = 50;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

export async function onRequest(context) {
  const { request, env } = context;
  const kv = env && env.STATE_KV;
  const url = new URL(request.url);

  if (request.method === "GET") {
    if (!kv) return json({ ok: false, error: "kv_not_bound" }, 503);
    const id = url.searchParams.get("id");
    if (id) {
      const item = await kv.get("muse:msg:" + id, "json");
      if (!item) return json({ ok: false, error: "not_found" }, 404);
      return json({ ok: true, item });
    }
    const idx = (await kv.get(INDEX_KEY, "json")) || [];
    if (url.searchParams.get("latest") === "1") {
      if (!idx.length) return json({ ok: true, count: 0, item: null });
      const item = await kv.get("muse:msg:" + idx[0].id, "json");
      return json({ ok: true, count: idx.length, item });
    }
    return json({ ok: true, count: idx.length, storage: "kv", items: idx });
  }

  if (request.method !== "POST") {
    return json({ ok: false, error: "method_not_allowed" }, 405);
  }

  const ct = request.headers.get("content-type") || "";
  const raw = await request.text();
  if (raw.length > MAX_BYTES) {
    return json({ ok: false, error: "payload_too_large" }, 413);
  }

  const ts = new Date().toISOString();
  const id = ts.replace(/[:.TZ-]/g, "").slice(0, 14) + "-" + Math.random().toString(36).slice(2, 7);
  const lines = raw.split(/\r?\n/).filter((l) => l.length > 0);
  const first_line = (lines[0] || "").slice(0, 160);

  let saved = false;
  if (kv) {
    const item = {
      id,
      ts,
      bytes: raw.length,
      line_count: lines.length,
      content_type: ct,
      first_line,
      body: raw,
    };
    await kv.put("muse:msg:" + id, JSON.stringify(item));
    const idx = (await kv.get(INDEX_KEY, "json")) || [];
    idx.unshift({ id, ts, bytes: raw.length, line_count: lines.length, first_line });
    if (idx.length > MAX_INDEX) idx.length = MAX_INDEX;
    await kv.put(INDEX_KEY, JSON.stringify(idx));
    saved = true;
  }

  return json({
    ok: true,
    saved,
    id,
    received_bytes: raw.length,
    line_count: lines.length,
    first_line,
    ts,
  });
}
