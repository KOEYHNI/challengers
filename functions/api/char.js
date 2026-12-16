const BASE = "https://open.api.nexon.com/maplestory/v1/";
const num = (v) => {
  const n = Number(String(v ?? "").replace(/,/g, ""));
  return Number.isFinite(n) ? n : 0;
};

async function nxGet(path, key) {
  const r = await fetch(BASE + path, { headers: { "x-nxopen-api-key": key } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    const code = j?.error?.name || "";
    const msg = j?.error?.message || ("HTTP " + r.status);
    const err = new Error(msg);
    err.status = r.status;
    err.code = code;
    throw err;
  }
  return j;
}

const nxSafe = (path, key) => nxGet(path, key).catch(() => ({}));

function parseStat(statObj) {
  const out = {};
  for (const row of statObj?.final_stat || []) {
    if (row.stat_name) out[row.stat_name] = num(row.stat_value);
  }
  return {
    combat_power: out["전투력"] || 0,
    str: out["STR"] || 0, dex: out["DEX"] || 0, int: out["INT"] || 0, luk: out["LUK"] || 0,
    hp: out["HP"] || 0,
    arcane_force: out["아케인포스"] || 0,
    authentic_force: out["어센틱포스"] || 0,
    boss_dmg: out["보스 몬스터 데미지"] || 0,
    ignore_def: out["방어율 무시"] || 0,
    crit_dmg: out["크리티컬 데미지"] || 0,
    dmg: out["데미지"] || 0,
    final_dmg: out["최종 데미지"] || 0
  };
}

function parseSymbols(symObj) {
  const out = { arcane: [], authentic: [], grand: [] };
  for (const s of symObj?.symbol || []) {
    const nm = s.symbol_name || "";
    const short = nm.includes(":") ? nm.split(":").pop().trim() : nm;
    const rec = {
      name: short, level: num(s.symbol_level), icon: s.symbol_icon || "",
      force: num(s.symbol_force), growth: num(s.symbol_growth_count), require: num(s.symbol_require_growth_count)
    };
    if (nm.includes("아케인심볼")) out.arcane.push(rec);
    else if (nm.includes("그랜드 어센틱심볼")) out.grand.push(rec);
    else if (nm.includes("어센틱심볼")) out.authentic.push(rec);
  }
  return out;
}

function collectIcons(skObj, map) {
  const list = [];
  for (const s of skObj?.character_skill || []) {
    if (s.skill_name) {
      if (s.skill_icon && !map[s.skill_name]) map[s.skill_name] = s.skill_icon;
      list.push({ name: s.skill_name, level: num(s.skill_level), icon: s.skill_icon || "" });
    }
  }
  return list;
}

function parseDrink(sk0) {
  const found = [];
  for (const s of sk0?.character_skill || []) {
    const nm = s.skill_name || "";
    if (nm.includes("보약") || nm.includes("드링크")) {
      found.push({ name: nm, level: num(s.skill_level), effect: String(s.skill_effect || "").replace(/[\r\n]+/g, " · ") });
    }
  }
  if (!found.length) return { found: false, name: "", level: 0, max_level: 6, effect: "", lines: [] };
  return { found: true, name: found[0].name, level: found[0].level, max_level: 6, effect: found[0].effect, lines: found };
}

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const name = (url.searchParams.get("name") || "").trim();
  const key = (url.searchParams.get("key") || request.headers.get("x-nxopen-api-key") || env.NEXON_API_KEY || "").trim();
  const json = (obj, st = 200) => new Response(JSON.stringify(obj), {
    status: st, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
  });

  if (!name) return json({ ok: false, error: "닉네임을 입력해 주세요." }, 400);
  if (!key) return json({ ok: false, error: "API 키가 설정되지 않았습니다. 상단 🔑 API에 키를 입력해 주세요." }, 400);

  try {
    const idRes = await nxGet("id?character_name=" + encodeURIComponent(name), key);
    const ocid = idRes?.ocid;
    if (!ocid) return json({ ok: false, name, error: `'${name}' 캐릭터를 찾지 못했어요.` }, 404);
    const q = "?ocid=" + encodeURIComponent(ocid);
    const [basic, stat, equip, sym, hexa, ab, lk, sk0, sk4, sk5, sk6] = await Promise.all([
      nxGet("character/basic" + q, key),
      nxSafe("character/stat" + q, key),
      nxSafe("character/item-equipment" + q, key),
      nxSafe("character/symbol-equipment" + q, key),
      nxSafe("character/hexamatrix" + q, key),
      nxSafe("character/ability" + q, key),
      nxSafe("character/link-skill" + q, key),
      nxSafe("character/skill" + q + "&character_skill_grade=0", key),
      nxSafe("character/skill" + q + "&character_skill_grade=4", key),
      nxSafe("character/skill" + q + "&character_skill_grade=5", key),
      nxSafe("character/skill" + q + "&character_skill_grade=6", key),
    ]);
    const stats = parseStat(stat);
    const skillIcons = {};
    collectIcons(sk0, skillIcons);
    collectIcons(sk4, skillIcons);
    const skills5 = collectIcons(sk5, skillIcons);
    const skills6 = collectIcons(sk6, skillIcons);
    for (const l of lk?.character_link_skill || []) {
      if (l.skill_name && l.skill_icon && !skillIcons[l.skill_name]) skillIcons[l.skill_name] = l.skill_icon;
    }
    const cores = [];
    let totalLv = 0;
    for (const c of hexa?.character_hexa_core_equipment || []) {
      const lv = num(c.hexa_core_level);
      if (c.hexa_core_name) {
        totalLv += lv;
        cores.push({ name: c.hexa_core_name, level: lv, type: c.hexa_core_type || "", icon: skillIcons[c.hexa_core_name] || "" });
      }
    }
    const abList = (ab?.ability_info || []).map((a) => a.ability_value).filter(Boolean);
    return json({
      ok: true,
      name: basic.character_name || name,
      world: basic.world_name || "",
      job: basic.character_class || "",
      level: num(basic.character_level),
      exp: num(basic.character_exp_rate),
      image: basic.character_image || "",
      guild: basic.character_guild_name || "",
      combat: stats.combat_power || 0,
      combat_basis: "equipped",
      stats,
      preset: { no: num(equip.preset_no) || 1, available: [1, 2, 3], items: 0 },
      items: [],
      symbols: parseSymbols(sym),
      hexa: { cores: cores.length, level_sum: totalLv, list: cores },
      ability: { grade: ab.ability_grade || "", lines: abList },
      skill_icons: skillIcons,
      skills5,
      skills6,
      drink: parseDrink(sk0),
      scheduler: { cleared: [] },
      liberation: {}
    });
  } catch (e) {
    const maint = ["OPENAPI00007", "OPENAPI00009"].includes(e.code || "");
    return json({
      ok: false, name, maintenance: maint, err_code: e.code || "", status: e.status || 500,
      error: maint ? "넥슨 오픈 API 점검 중이에요. 수동입력으로 계속 볼 수 있습니다." : (e.message || "조회 오류")
    }, maint ? 503 : (e.status || 500));
  }
}
