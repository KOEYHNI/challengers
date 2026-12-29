export async function onRequest(context) {
  const { request } = context;
  if (request.method === "GET") {
    return new Response(JSON.stringify({ ok: true, endpoint: "muse-hook", note: "POST test ready" }), {
      status: 200,
      headers: { "content-type": "application/json; charset=utf-8" },
    });
  }
  if (request.method !== "POST") {
    return new Response(JSON.stringify({ ok: false, error: "method_not_allowed" }), {
      status: 405,
      headers: { "content-type": "application/json; charset=utf-8" },
    });
  }
  const ct = request.headers.get("content-type") || "";
  const raw = await request.text();
  if (raw.length > 512000) {
    return new Response(JSON.stringify({ ok: false, error: "payload_too_large" }), {
      status: 413,
      headers: { "content-type": "application/json; charset=utf-8" },
    });
  }
  const lines = raw.split(/\r?\n/).filter((l) => l.length > 0);
  return new Response(
    JSON.stringify({
      ok: true,
      received_bytes: raw.length,
      line_count: lines.length,
      content_type: ct,
      first_line: (lines[0] || "").slice(0, 120),
      ts: new Date().toISOString(),
    }),
    {
      status: 200,
      headers: { "content-type": "application/json; charset=utf-8" },
    }
  );
}
