const BASE = "https://open.api.nexon.com/maplestory/v1/";

async function nxGet(path, key) {
  const r = await fetch(BASE + path, { headers: { "x-nxopen-api-key": key } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    const err = new Error(j?.error?.message || ("HTTP " + r.status));
    err.status = r.status;
    err.code = j?.error?.name || "";
    throw err;
  }
  return j;
}
const nxSafe = (path, key) => nxGet(path, key).catch(() => ({}));

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const name = (url.searchParams.get("name") || "").trim();
  const key = (url.searchParams.get("key") || request.headers.get("x-nxopen-api-key") || env.NEXON_API_KEY || "").trim();
  const json = (obj, st = 200) => new Response(JSON.stringify(obj), {
    status: st, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
  });
  if (!name) return json({ ok: false, error: "닉네임을 입력해 주세요." }, 400);
  if (!key) return json({ ok: false, error: "API 키가 설정되지 않았습니다." }, 400);

  try {
    const idRes = await nxGet("id?character_name=" + encodeURIComponent(name), key);
    const ocid = idRes?.ocid;
    if (!ocid) return json({ ok: false, name, error: `'${name}' 캐릭터를 찾지 못했어요.` }, 404);
    const q = "?ocid=" + encodeURIComponent(ocid);
    const [basic, stat, equip, sym, setEff, ab, hyper, link, hexa, hexaStat, union, unionRaider, unionArt, cash, pet, android, beauty] = await Promise.all([
      nxGet("character/basic" + q, key),
      nxSafe("character/stat" + q, key),
      nxSafe("character/item-equipment" + q, key),
      nxSafe("character/symbol-equipment" + q, key),
      nxSafe("character/set-effect" + q, key),
      nxSafe("character/ability" + q, key),
      nxSafe("character/hyper-stat" + q, key),
      nxSafe("character/link-skill" + q, key),
      nxSafe("character/hexamatrix" + q, key),
      nxSafe("character/hexamatrix-stat" + q, key),
      nxSafe("user/union" + q, key),
      nxSafe("user/union-raider" + q, key),
      nxSafe("user/union-artifact" + q, key),
      nxSafe("character/cashitem-equipment" + q, key),
      nxSafe("character/pet-equipment" + q, key),
      nxSafe("character/android-equipment" + q, key),
      nxSafe("character/beauty-equipment" + q, key),
    ]);
    return json({
      ok: true,
      name: basic.character_name || name,
      date: (basic.date || "").slice(0, 10),
      basic,
      stat,
      "item-equipment": equip,
      "symbol-equipment": sym,
      "set-effect": setEff,
      ability: ab,
      "hyper-stat": hyper,
      "link-skill": link,
      hexa: { character_hexa_core_equipment: hexa?.character_hexa_core_equipment || [] },
      "hexamatrix-stat": hexaStat,
      union,
      "union-raider": unionRaider,
      "union-artifact": unionArt,
      cashitem: cash,
      pet,
      android,
      beauty
    });
  } catch (e) {
    const maint = ["OPENAPI00007", "OPENAPI00009"].includes(e.code || "");
    return json({
      ok: false, name, maintenance: maint, err_code: e.code || "", status: e.status || 500,
      error: maint ? "넥슨 오픈 API 점검 중이에요." : (e.message || "조회 오류")
    }, maint ? 503 : (e.status || 500));
  }
}
