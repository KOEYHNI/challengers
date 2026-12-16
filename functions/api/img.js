export async function onRequestGet({ request }) {
  const url = new URL(request.url);
  const target = url.searchParams.get("url") || "";
  if (!/^https:\/\/open\.api\.nexon\.com\//i.test(target)) {
    return new Response("Forbidden", { status: 403 });
  }
  const res = await fetch(target, { headers: { "user-agent": "challengers-s5-guide/1.0" } });
  return new Response(res.body, {
    status: res.status,
    headers: {
      "content-type": res.headers.get("content-type") || "image/png",
      "cache-control": "public, max-age=86400"
    }
  });
}
