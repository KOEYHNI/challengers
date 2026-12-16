/* functions/api/img.js — 넥슨 이미지 프록시
 * ------------------------------------------------------------------
 *  페이지는 외부 호스트(open.api.nexon.com)를 직접 부를 수 없어서 이 프록시를 쓴다.
 *  · 파라미터는 `url` 과 `u` 둘 다 받는다. core.js(환산 엔진)는 `u`, 이 앱 화면은 `url` 을 쓴다.
 *    (예전 구현은 `url` 만 읽어서 core.js 아이콘 요청이 전부 403 이었다)
 *  · 넥슨 이미지 호스트만 허용(다른 호스트로 프록시를 돌려 쓰는 것 방지)
 *  · content-type 이 image/* 가 아니면 거부, 512KB 넘는 응답은 거부
 *  · Cloudflare Cache API 로 24시간 캐시 — 같은 아이콘을 매번 넥슨에 다시 받지 않는다
 */
const ALLOW_HOST = /^https:\/\/open\.api\.nexon\.com\//i;
const CACHE_PATH = "/__ch5_cache/v2/img";
const MAX_BYTES = 512 * 1024;               /* 512KB */
const CACHE_TTL = 86400;                    /* 24시간 */
const FETCH_TIMEOUT_MS = 8000;
const IMAGE_CT = /^image\/(png|jpe?g|gif|webp|bmp|svg\+xml)$/i;

function text(msg, st) {
  return new Response(msg, {
    status: st,
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" }
  });
}

function cacheKeyFor(url, target) {
  const u = new URL(url.origin + CACHE_PATH);
  u.searchParams.set("u", target);
  return new Request(u.toString(), { method: "GET" });
}

export async function onRequestGet({ request }) {
  const url = new URL(request.url);
  const target = (url.searchParams.get("url") || url.searchParams.get("u") || "").trim();
  if (!target) return text("missing url", 400);
  if (!ALLOW_HOST.test(target)) return text("forbidden host", 403);

  let cache = null;
  try {
    if (typeof caches !== "undefined" && caches.default) cache = caches.default;
  } catch (e) { cache = null; }
  let key = null;
  if (cache) {
    try { key = cacheKeyFor(url, target); } catch (e) { key = null; }
  }
  if (cache && key) {
    try {
      const hit = await cache.match(key);
      if (hit) {
        const h = new Headers(hit.headers);
        h.set("x-ch5-cache", "HIT");
        return new Response(hit.body, { status: hit.status, headers: h });
      }
    } catch (e) { /* 캐시 조회 실패 — 그대로 원본 요청 */ }
  }

  let res;
  try {
    const signal = (typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function")
      ? AbortSignal.timeout(FETCH_TIMEOUT_MS)
      : undefined;
    res = await fetch(target, { headers: { "user-agent": "challengers-s5-guide/1.0" }, signal });
  } catch (e) {
    return text("fetch failed", 502);
  }
  if (!res || res.status !== 200) return text("fetch failed", 502);

  const ct = String(res.headers.get("content-type") || "").split(";")[0].trim();
  if (!IMAGE_CT.test(ct)) return text("not an image", 502);

  const lenHdr = Number(res.headers.get("content-length") || 0);
  if (lenHdr && lenHdr > MAX_BYTES) return text("too large", 413);

  /* 크기는 실제 바이트로 한 번 더 본다(Content-Length 가 없거나 거짓일 수 있다) */
  let buf;
  try {
    buf = await res.arrayBuffer();
  } catch (e) {
    return text("fetch failed", 502);
  }
  if (!buf || !buf.byteLength) return text("empty image", 502);
  if (buf.byteLength > MAX_BYTES) return text("too large", 413);

  const headers = {
    "content-type": ct,
    "cache-control": "public, max-age=" + CACHE_TTL,
    "x-ch5-cache": "MISS"
  };

  if (cache && key) {
    try {
      const toStore = new Response(buf.slice(0), {
        status: 200,
        headers: {
          "content-type": ct,
          "cache-control": "public, max-age=" + CACHE_TTL
        }
      });
      await cache.put(key, toStore).catch(() => {});
    } catch (e) { /* 캐시 저장 실패는 응답에 영향 없음 */ }
  }

  return new Response(buf, { status: 200, headers });
}
