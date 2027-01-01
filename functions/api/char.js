const BASE = "https://open.api.nexon.com/maplestory/v1/";
const CACHE_TTL = 180;
const CACHE_PATH = "/__ch5_cache/v13/char";   /* v269 — soul_name 정규화(위대한 메이린의) · cut 0 유지 */   /* v215 — title_presetN 빈 프리셋 2·3 → 1번 프리셋 칭호 연동 (v198: guild_skill 에 guild_noblesse_skill 4종도 합침 · v186: 칭호 만료 일시 포함) */

/* 넥슨 호출 타임아웃·재시도 (spec.js 와 같은 규칙) */
const NX_TIMEOUT_MS = 8000;
const NX_RETRY_WAIT_MS = 450;

/* 넥슨 오픈 API 공식 응답코드 — 00007(호출량 초과)·00009(데이터 준비 중)은 점검이 아니다. */
const MAINT_CODES = ["OPENAPI00010", "OPENAPI00011"];
/* 넥슨 오픈 API 점검 시간(KST) — 게임 정기점검(12/17 03:00~09:00)과 다른 창이다 */
const MAINT_WINDOWS = [
  { date: "2026-12-17", from: "06:00", to: "13:00", label: "넥슨 오픈 API 점검 · 게임 정기점검(03:00~09:00)과 별개" }
];

function num(v) {
  const n = Number(String(v ?? "").replace(/,/g, ""));
  return Number.isFinite(n) ? n : 0;
}

function intVal(v, d = 0) {
  if (v == null) return d;
  const s = String(v).replace(/,/g, "").trim();
  if (!s) return d;
  const n = Number(s);
  return Number.isFinite(n) ? Math.trunc(n) : d;
}

function obj(v) {
  return v && typeof v === "object" && !Array.isArray(v) ? v : {};
}

function rows(v) {
  if (Array.isArray(v)) return v.filter((x) => x && typeof x === "object" && !Array.isArray(x));
  if (v && typeof v === "object") return [v];
  return [];
}

/* ------------------------------------------------------------------ */
/* 넥슨 API 오류/점검 구분                                              */
/* ------------------------------------------------------------------ */
function isMaintError(code, status, message) {
  const c = String(code || "").toUpperCase();
  const m = String(message || "");
  return MAINT_CODES.includes(c) || status === 503 || /점검|maintenance|service\s*unavailable/i.test(m);
}

function currentMaintWindow() {
  const d = new Date(Date.now() + 9 * 60 * 60 * 1000);
  const ymd = d.toISOString().slice(0, 10);
  const hm = d.toISOString().slice(11, 16);
  for (const w of MAINT_WINDOWS) {
    if (w.date === ymd && w.from <= hm && hm < w.to) return w;
  }
  return null;
}

function errorResult(name, e) {
  const code = String(e?.code || "");
  const status = intVal(e?.status, 0);
  const msg = String(e?.message || "");
  const upper = code.toUpperCase();
  if (upper === "OPENAPI00004" || upper === "OPENAPI00003") {
    return {
      status: 404,
      body: {
        ok: false, name, not_found: true, err_code: code, status: 404,
        error: `'${name}' 캐릭터를 찾지 못했어요. 닉네임을 확인해 주세요.`
      }
    };
  }
  if (isMaintError(code, status, msg)) {
    return {
      status: 503,
      body: {
        ok: false, name, maintenance: true, err_code: code, status: 503,
        window: currentMaintWindow(), windows: MAINT_WINDOWS,
        error: "넥슨 오픈 API 점검 중이에요. 수동입력으로 계속 볼 수 있습니다."
      }
    };
  }
  if (upper === "OPENAPI00005") {
    return {
      status: 400,
      body: {
        ok: false, name, maintenance: false, err_code: code, status: 400,
        error: "넥슨 API 키가 유효하지 않아요. 🔑 API에서 키를 확인해 주세요."
      }
    };
  }
  if (upper === "OPENAPI00007") {
    return {
      status: 429,
      headers: { "retry-after": "60" },
      body: {
        ok: false, name, maintenance: false, err_code: code, status: 429, retry_after: 60,
        error: "넥슨 API 호출 한도가 초과됐어요. 잠시(1분) 뒤 다시 시도해 주세요."
      }
    };
  }
  /* 00009 = 데이터 준비 중 — 잠시 뒤 다시 걸면 되는 오류라 429 + Retry-After(spec.js 와 동일) */
  if (upper === "OPENAPI00009") {
    return {
      status: 429,
      headers: { "retry-after": "15" },
      body: {
        ok: false, name, maintenance: false, err_code: code, status: 429, retry_after: 15,
        error: "넥슨이 아직 캐릭터 데이터를 준비 중이에요. 잠시 뒤 다시 시도해 주세요."
      }
    };
  }
  if (upper === "OPENAPI00002" || upper === "OPENAPI00006") {
    return {
      status: 403,
      body: {
        ok: false, name, maintenance: false, err_code: code, status: 403,
        error: "이 API 키로는 조회할 수 없는 요청이에요. 🔑 API에서 키 권한을 확인해 주세요."
      }
    };
  }
  if (!status) {
    return {
      status: 502,
      body: {
        ok: false, name, maintenance: false, err_code: code, status: 502,
        error: "넥슨 서버에 연결하지 못했어요. 잠시 뒤 다시 시도해 주세요."
      }
    };
  }
  return {
    status: status >= 400 && status <= 599 ? status : 502,
    body: {
      ok: false, name, maintenance: false, err_code: code, status: status || 502,
      error: "캐릭터 정보를 불러오지 못했어요. 잠시 뒤 다시 시도해 주세요."
    }
  };
}

/* ------------------------------------------------------------------ */
/* 넥슨 Open API                                                       */
/* ------------------------------------------------------------------ */
function timeoutSignal(ms) {
  try {
    if (typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function") {
      return AbortSignal.timeout(ms);
    }
  } catch (e) { /* 구형 런타임 — 아래 fallback */ }
  try {
    const ctl = new AbortController();
    const t = setTimeout(() => { try { ctl.abort(); } catch (e2) {} }, ms);
    if (t && typeof t.unref === "function") t.unref();
    return ctl.signal;
  } catch (e) { return undefined; }
}

function isTimeoutErr(e) {
  const nm = String(e?.name || "");
  return nm === "TimeoutError" || nm === "AbortError";
}

/* 다시 걸어 볼 만한 실패 — 00001(내부 오류) · 00007(한도) · 00009(준비 중) · 5xx · 연결 실패 */
function isTransient(e) {
  const c = String(e?.code || "").toUpperCase();
  const st = intVal(e?.status, 0);
  if (e?.timeout || st === 0) return true;
  if (["OPENAPI00001", "OPENAPI00007", "OPENAPI00009"].includes(c)) return true;
  return st >= 500;
}

const sleep = (ms) => new Promise((r) => { try { setTimeout(r, ms); } catch (e) { r(); } });

async function nxOnce(path, key) {
  const signal = timeoutSignal(NX_TIMEOUT_MS);
  let r;
  try {
    r = await fetch(BASE + path, { headers: { "x-nxopen-api-key": key }, signal });
  } catch (e) {
    const err = new Error(isTimeoutErr(e) ? "timeout" : (e?.message || "network error"));
    err.status = 0;
    err.code = "";
    err.timeout = isTimeoutErr(e);
    throw err;
  }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    const ej = j && typeof j.error === "object" && j.error ? j.error : {};
    const code = String(ej.name || j?.name || "");
    const msg = String(ej.message || j?.message || ("HTTP " + r.status));
    const err = new Error(msg);
    err.status = r.status;
    err.code = code;
    throw err;
  }
  return j;
}

/* 타임아웃 8초 · 일시 오류(00001·00007·00009·5xx·연결 실패) 1회만 짧게 재시도 */
async function nxGet(path, key) {
  try {
    return await nxOnce(path, key);
  } catch (e) {
    if (!isTransient(e)) throw e;
    await sleep(NX_RETRY_WAIT_MS);
    return await nxOnce(path, key);
  }
}

async function nxSafeMeta(path, key) {
  try {
    return { data: await nxGet(path, key), meta: null };
  } catch (e) {
    return { data: {}, meta: { status: e.status || 0, code: e.code || "", message: e.message || "" } };
  }
}

/* ------------------------------------------------------------------ */
/* 스탯 · 심볼                                                         */
/* ------------------------------------------------------------------ */
const STAT_KEEP = {
  "전투력": 1, "보스 몬스터 데미지": 1, "방어율 무시": 1, "크리티컬 확률": 1,
  "크리티컬 데미지": 1, "데미지": 1, "최종 데미지": 1, "공격력": 1
};

function parseStat(statObj) {
  const stats = {};
  let combat = 0;
  for (const st of rows(obj(statObj).final_stat)) {
    const nm = String(st.stat_name || "");
    if (!STAT_KEEP[nm]) continue;
    const raw = String(st.stat_value ?? "0").replace(/,/g, "").replace(/%/g, "");
    const val = num(raw);
    if (nm === "전투력") combat = intVal(raw);
    else stats[nm] = Math.round(val * 100) / 100;
  }
  return { stats, combat };
}

function parseSymbols(symObj) {
  const out = { arcane: [], authentic: [], grand: [], prime: [] };
  for (const s of rows(obj(symObj).symbol)) {
    const nm = String(s.symbol_name || "");
    const short = nm.includes(":") ? nm.split(":").pop().trim() : nm;
    const rec = {
      name: short, level: intVal(s.symbol_level), icon: s.symbol_icon || "",
      growth: intVal(s.symbol_growth_count),
      need: intVal(s.symbol_require_growth_count),
      force: intVal(s.symbol_force)
    };
    // 프라임 어센틱심볼(300+ 울티마 폴리스)은 이름에 '어센틱'이 들어가지만 시즌 미션 합계와 다른 칸이다
    if (nm.startsWith("프라임") || nm.includes("프라임")) out.prime.push(rec);
    else if (nm.startsWith("그랜드") || nm.includes("그랜드")) out.grand.push(rec);
    else if (nm.startsWith("어센틱") || nm.includes("어센틱")) out.authentic.push(rec);
    else out.arcane.push(rec);
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* 보스 세팅 프리셋 채점 (app.py _compact 로직 포팅)                    */
/* ------------------------------------------------------------------ */
const FARM_EQ_TXT = /메소\s*획득량|아이템\s*드롭률|경험치|일반\s*몬스터/;
const OPT_KEYS = [
  "str", "dex", "int", "luk", "max_hp", "max_mp", "attack_power", "magic_power",
  "armor", "speed", "jump", "boss_damage", "ignore_monster_armor", "all_stat",
  "damage", "equipment_level_decrease"
];
const POT_KEYS = ["p1", "p2", "p3", "q1", "q2", "q3"];
const PL_RULES = [
  ["boss", /보스 몬스터\s*(?:공격 시\s*)?데미지\s*\+?\s*([\d.]+)\s*%/],
  ["atkPct", /^공격력\s*\+([\d.]+)%/],
  ["atk", /^공격력\s*\+([\d.]+)$/],
  ["atkPct", /^마력\s*\+([\d.]+)%/],
  ["atk", /^마력\s*\+([\d.]+)$/],
  ["normal", /일반 몬스터\s*(?:공격 시\s*)?데미지\s*\+([\d.]+)%/],
  ["dmg", /^데미지\s*\+([\d.]+)%/],
  ["criDmg", /크리티컬 데미지\s*\+([\d.]+)%/],
  ["ignore", /방어율 무시\s*\+([\d.]+)%/],
  ["allPct", /올스탯\s*\+([\d.]+)%/],
  ["mainPct", /^(STR|DEX|INT|LUK)\s*\+([\d.]+)%/],
  ["mainFlat", /^(STR|DEX|INT|LUK)\s*\+([\d.]+)$/]
];

function opt(o) {
  const out = {};
  if (!o || typeof o !== "object") return out;
  for (const k of OPT_KEYS) {
    const v = o[k];
    if (v == null || v === "" || v === "0" || v === 0) continue;
    const n = Math.trunc(Number(String(v).replace(/,/g, "")));
    if (Number.isFinite(n)) out[k] = n;
  }
  return out;
}

function addOpts(a, b) {
  const out = { ...(a || {}) };
  for (const [k, v] of Object.entries(b || {})) out[k] = (out[k] || 0) + v;
  return out;
}

function parseLine(s) {
  const t = String(s || "").trim();
  if (!t) return null;
  for (const [key, rx] of PL_RULES) {
    const m = rx.exec(t);
    if (m) return [key, num(m[m.length - 1])];
  }
  return null;
}

function potSum(it) {
  const o = {
    boss: 0, dmg: 0, atkPct: 0, atk: 0, ignore: 0, criDmg: 0,
    allPct: 0, mainPct: 0, mainFlat: 0, normal: 0
  };
  for (const k of POT_KEYS) {
    const r = parseLine(it[k]);
    if (r && Object.prototype.hasOwnProperty.call(o, r[0])) o[r[0]] += r[1];
  }
  return o;
}

function eqMetrics(items) {
  const m = { stat: 0, pct: 0, atk: 0, atkPct: 0, boss: 0, dmg: 0, cd: 0, ignore: 0 };
  for (const it of items || []) {
    if (!it || !it.slot || String(it.slot).startsWith("예비")) continue;
    const t = it.total || {};
    const p = potSum(it);
    m.stat += num(t.str) + num(t.dex) * 0.35 + num(t.int) * 0.1 + num(t.luk) * 0.1 + p.mainFlat;
    m.atk += num(t.attack_power);
    m.boss += num(t.boss_damage) + p.boss;
    m.dmg += num(t.damage) + p.dmg;
    m.cd += p.criDmg;
    m.ignore += num(t.ignore_monster_armor) + p.ignore;
    m.pct += p.mainPct + p.allPct + num(t.all_stat);
    m.atkPct += p.atkPct;
  }
  return m;
}

function eqScore(m) {
  return m.stat + m.atk * 4 + m.pct * 40 + m.atkPct * 40 +
    m.boss * 6 + m.dmg * 5 + m.cd * 22 + m.ignore * 4;
}

/* v172 — 사냥용 특수 반지(어비스 헌터스 링 등)는 사냥 세팅 신호로 세고,
   보스용 시드링(리스트레인트·컨티뉴어스·웨폰퍼프…)이 든 프리셋을 보스 세팅으로 우선해요.
   걔보우(보우마스터) P1 «어비스 헌터스 링» vs P2 «컨티뉴어스 링 + 리스트레인트 링»: 잠재 줄이 0이라
   점수만으로는 P1 이 이겼는데, 보스 세팅은 P2 가 맞아요(사용자 지시 2026-12-21). */
const FARM_RING_TXT = /어비스\s*헌터스|헌터스\s*링/;
const BOSS_RING_TXT = /리스트레인트|컨티뉴어스|웨폰퍼프|리스크테이커|링\s*오브\s*썸|소울\s*컨트랙트|레벨퍼프|얼티메이덤|듀라빌리티/;
function ringSignals(items) {
  let farm = 0, boss = 0;
  for (const it of items || []) {
    if (!it) continue;
    const nm = String(it.name || "");
    if (FARM_RING_TXT.test(nm)) { farm++; continue; }
    if (BOSS_RING_TXT.test(nm) || intVal(it.srl) > 0) boss++;
  }
  return { farm, boss };
}
function farmItems(items) {
  let n = ringSignals(items).farm;
  for (const it of items || []) {
    if (!it) continue;
    for (const k of POT_KEYS) {
      const v = it[k];
      if (v && FARM_EQ_TXT.test(String(v))) n++;
    }
  }
  return n;
}
function bossRings(items) { return ringSignals(items).boss; }

function pickBoss(cands) {
  let best = null;
  for (const c of (cands || []).filter(Boolean)) {
    if (!best) { best = c; continue; }
    /* [번호, farm줄, 보스 시드링 수, 점수, 줄수] — farm 최소 → 시드링 최대 → 점수 최대 → 줄수 최대 */
    if (c[1] < best[1]) best = c;
    else if (c[1] === best[1]) {
      if (c[2] > best[2] + 1e-9) best = c;
      else if (Math.abs(c[2] - best[2]) <= 1e-9) {
        if (c[3] > best[3] + 1e-9) best = c;
        else if (Math.abs(c[3] - best[3]) <= 1e-9) {
          const ce = c.length > 4 ? c[4] : 0;
          const be = best.length > 4 ? best[4] : 0;
          if (ce > be) best = c;
        }
      }
    }
  }
  return best;
}

/* v269 — 소울 이름을 인게임 장비 툴팁 표기로 정규화해요.
   · API soul_name 원문: "위대한 메이린 적용" · "위대한 데미안의 소울 적용" · "강력한 루시드의 소울" 등
   · 인게임: 상단 "위대한 메이린의" · 하단 "위대한 메이린의 소울 적용" → 기본형은 항상 "…의" 로 끝나요
   · 끝의 " 적용" / " 소울" 을 떼고, 끝이 "의" 가 아니면 "의" 를 붙여요("의의" 중복 방지) */
function soulBaseName(s) {
  let v = String(s == null ? "" : s).trim();
  for (let k = 0; k < 3; k++) {
    const before = v;
    v = v.replace(/\s*적용\s*$/, "").replace(/\s*소울\s*$/, "").trim();
    if (v === before) break;
  }
  if (!v) return "";
  if (!/의$/.test(v)) v += "의";
  return v;
}

function slimItems(rawItems) {
  const out = [];
  for (const it of rows(rawItems)) {
    const baseObj = obj(it.item_base_option);
    const base = opt(baseObj);
    const add = opt(it.item_add_option);
    const etc = opt(it.item_etc_option);
    const sf = opt(it.item_starforce_option);
    const exc = opt(it.item_exceptional_option);
    const totalRaw = it.item_total_option;
    let tot;
    if (totalRaw && typeof totalRaw === "object" && Object.keys(totalRaw).length) {
      tot = opt(totalRaw);
    } else {
      tot = opt(addOpts(addOpts(addOpts(base, add), etc), addOpts(sf, exc)));
    }
    const lv = baseObj.base_equipment_level || it.item_level;
    const row = {
      slot: it.item_equipment_slot || it.item_equipment_part,
      name: it.item_name || "",
      lv: intVal(lv),
      star: intVal(it.starforce),
      pot: it.potential_option_grade || "",
      addpot: it.additional_potential_option_grade || "",
      total: tot,
      /* v154 — 착용 장비 상세 툴팁(인게임 스타일)용 필드 */
      icon: it.item_icon || "",
      part: it.item_equipment_part || "",
      base: base,
      add: add,
      etc: etc,
      sfopt: sf,
      up: intVal(it.scroll_upgrade),
      upable: intVal(it.scroll_upgradeable_count),
      resil: intVal(it.scroll_resilience_count),
      cut: intVal(it.cuttable_count)
    };
    if (String(it.golden_hammer_flag || "") === "1" || it.golden_hammer_flag === true) row.gold = 1;
    /* v155 — 인게임 툴팁 색 분해용 예외 옵션·소울 */
    if (exc && Object.keys(exc).length) row.exc = exc;
    if (it.soul_name) row.soul = [soulBaseName(it.soul_name), it.soul_option || ""];
    const srl = intVal(it.special_ring_level);
    if (srl) row.srl = srl;
    for (const k of [
      "potential_option_1", "potential_option_2", "potential_option_3",
      "additional_potential_option_1", "additional_potential_option_2", "additional_potential_option_3"
    ]) {
      const v = it[k];
      if (v) row[(k.startsWith("potential_option") ? "p" : "q") + k.slice(-1)] = v;
    }
    out.push(row);
  }
  return out;
}

function pickBossEq(presets) {
  const cands = [];
  const nos = Object.keys(presets || {}).map(Number).filter(Number.isFinite).sort((a, b) => a - b);
  for (const no of nos) {
    const items = presets[String(no)] || presets[no];
    if (!items || !items.length) continue;
    cands.push([no, farmItems(items), bossRings(items), eqScore(eqMetrics(items)), items.length]);
  }
  const best = pickBoss(cands);
  if (!best) return { no: 0, items: [], score: 0 };
  return { no: best[0], items: presets[String(best[0])] || presets[best[0]], score: best[3] };
}

function androidItem(androidRaw) {
  /* v158 — 장착 안드로이드(character/android-equipment) → items 의 slot '안드로이드' 행 */
  const a = obj(androidRaw);
  const nm = String(a.android_name || "").trim();
  if (!nm) return null;
  return {
    slot: "안드로이드",
    name: nm,
    icon: a.android_icon || "",
    desc: String(a.android_description || "").trim()
  };
}

function titleRawFor(eqRaw, presetNo) {
  /* v215 — 프리셋별 «실효» 칭호 원본 객체.
     2026-06-18(1.2.416) 패치: 1번 프리셋에 장착한 칭호는 2·3번 프리셋에 별도로 장착한 칭호가
     없을 경우 자동으로 적용돼요(연동). 넥슨 API 는 연동되지 않은 프리셋의 title_presetN.title_name 을 null 로 내려줘요.
       · 프리셋 N: title_presetN 의 title_name 이 있으면 그것
       · 비어 있고 N!=1 이면 title_preset1 (1번 프리셋 칭호 연동)
       · presetNo 없음(지금 장착)이면 최상위 title — API가 이미 실효 칭호를 내려줘요 */
  const eq = obj(eqRaw);
  const keys = ["title_preset1", "title_preset_1", "title_preset2", "title_preset_2", "title_preset3", "title_preset_3"];
  const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);
  const hasPresetKeys = keys.some((k) => isObj(eq[k]));
  if (!presetNo || !hasPresetKeys) return obj(eq.title);
  const n = intVal(presetNo);
  if (!n) return obj(eq.title);
  const pick = (nn) => {
    for (const k of ["title_preset" + nn, "title_preset_" + nn]) {
      if (isObj(eq[k])) return eq[k];
    }
    return null;
  };
  let t = pick(n);
  if (!(t && String(t.title_name || "").trim())) {
    if (n !== 1) {
      const t1 = pick(1);
      if (t1 && String(t1.title_name || "").trim()) t = t1;
    }
  }
  return t || {};
}

function titleItem(eqRaw, presetNo) {
  /* v158 — item-equipment 응답의 title 객체 → items 의 slot '칭호' 행
     v165 — 프리셋별 칭호: title_preset{no}(또는 title_preset_{no}) 객체가 있으면 그 칭호를 쓰고,
     키가 아예 없을 때만 최상위 title(현재 장착 프리셋)로 폴백해요.
     v215 — 프리셋 2·3 의 title_presetN 이 비어 있으면 title_preset1(1번 프리셋 칭호 연동)을 써요. */
  const t = titleRawFor(eqRaw, presetNo);
  const nm = String(t.title_name || "").trim();
  if (!nm) return null;
  const out = {
    slot: "칭호",
    name: nm,
    icon: t.title_icon || "",
    desc: String(t.title_description || "").replace(/\r/g, "").trim()
  };
  /* v186 — 칭호 옵션 만료 일시(우선 date_option_expire, 없으면 date_expire) */
  if (t.date_option_expire) out.date_option_expire = String(t.date_option_expire);
  if (t.date_expire) out.date_expire = String(t.date_expire);
  return out;
}

function publicItems(slim) {
  const keep = ["slot", "name", "star", "pot", "addpot", "lv", "srl", "icon", "part",
    "base", "add", "etc", "sfopt", "total", "up", "upable", "resil", "cut", "gold",
    "p1", "p2", "p3", "q1", "q2", "q3", "exc", "soul", "desc",
    "date_option_expire", "date_expire"];
  const out = [];
  for (const it of slim || []) {
    const row = {};
    for (const k of keep) {
      const v = it[k];
      /* v269 — cut(가위 사용 가능 횟수)은 0 도 의미 있는 값이라 따로 남겨요(0회 포함) */
      if (k === "cut") { if (v != null && v !== "") row.cut = v; continue; }
      if (v != null && v !== "" && v !== 0) row[k] = v;
    }
    out.push(row);
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* 스케줄러 · 해방 상태 (app.py _scheduler / _liberation)               */
/* ------------------------------------------------------------------ */
const LIB_TRACES = {
  "스우": { normal: 10, hard: 50, extreme: 50 },
  "데미안": { normal: 10, hard: 50 },
  "루시드": { easy: 15, normal: 20, hard: 65 },
  "윌": { easy: 15, normal: 25, hard: 75 },
  "더스크": { normal: 20, chaos: 65 },
  "진 힐라": { normal: 45, hard: 90 },
  "듄켈": { normal: 25, hard: 75 },
  "검은 마법사": { hard: 600, extreme: 600 }
};
const LIB_ALIAS = { "진힐라": "진 힐라", "가디언 엔젤 슬라임": null };

function flagTrue(v) {
  return v === true || String(v).toLowerCase() === "true";
}

function parseScheduler(sched) {
  const s = obj(sched);
  if (!s.character_name) return null;
  const cleared = [], registered = [], daily = [];
  const registeredBosses = [];         /* v242 — 스케줄러에 «등록»된 주간 보스("이름|난이도") — 결정석 한도 칸의 회색 초상화용 */
  for (const b of rows(s.boss_contents)) {
    const nm = String(b.content_name || "").trim();
    const diff = String(b.difficulty || "").trim().toLowerCase();
    const cyc = String(b.cycle || "").trim();
    if (!nm) continue;
    if (flagTrue(b.complete_flag)) {
      const rec = nm + "|" + diff;
      if (!cleared.includes(rec)) cleared.push(rec);
    }
    if (cyc === "bossWeekly" && flagTrue(b.registration_flag)) {
      const rec2 = nm + "|" + diff;
      if (!registeredBosses.includes(rec2)) registeredBosses.push(rec2);
    }
  }
  let guildSuro = null;
  for (const c of rows(s.weekly_contents)) {
    const nm = String(c.content_name || "").trim();
    if (!nm) continue;
    if (flagTrue(c.registration_flag)) registered.push(nm);
    /* v237 — 이번 주 길드 지하 수로 완료 여부만(점수 now_count 는 응답에 담지 않음) · 항목 있을 때만(길드 있는 캐릭) */
    if (nm === "[길드] 지하 수로") guildSuro = { done: intVal(c.now_count) > 0 };
  }
  for (const c of rows(s.daily_contents)) {
    if (!flagTrue(c.registration_flag)) continue;
    const nm = String(c.content_name || "").trim();
    if (nm) daily.push(nm);
  }
  return {
    date: String(s.date || "").slice(0, 10),
    cleared,
    weekly_clears: intVal(s.weekly_boss_clear_count),
    weekly_limit: intVal(s.weekly_boss_clear_limit_count),
    registered_weekly: registered,
    registered_bosses: registeredBosses,    /* v242 — 스케줄러에 등록된 주간 보스 ["스우|extreme", ...] */
    registered_daily: daily,
    guild_suro: guildSuro                /* v237 — { done: bool } | null */
  };
}

function buildLiberation(other, items, scheduler) {
  const statRows = rows(obj(other).other_stat);
  /* v266 — other-stat 응답은 {other_stat_type, stat_info:[{stat_name, stat_value}]} 중첩 구조예요.
     «[제네시스 패스] 대적자의 힘» 은 other_stat_type(또는 stat_info[].stat_name)에 들어 있어요.
     (v265 까지는 행의 stat_name 만 봐서 항상 false — 제네시스 패스 자동 감지 누락) */
  let hasPass = false, passType = "";
  for (const s of statRows) {
    const typ = String(s.other_stat_type || "").trim();
    const blob = typ + " " + String(s.stat_name || "");
    let hit = blob.includes("대적자의 힘") || blob.includes("제네시스 패스");
    if (!hit) {
      for (const si of rows(s.stat_info)) {
        const sn = String(si.stat_name || "");
        if (sn.includes("대적자의 힘") || sn.includes("제네시스 패스")) { hit = true; break; }
      }
    }
    if (hit) { hasPass = true; passType = typ || "[제네시스 패스] 대적자의 힘"; break; }
  }
  let weapon = "", sealed = null, done = false;
  for (const it of rows(items)) {
    const nm = it.name || "";
    if (nm.includes("제네시스")) {
      weapon = nm;
      const pot = it.pot || "";
      sealed = !pot;
      done = !!pot;
      break;
    }
  }
  const mult = hasPass ? 3 : 1;
  const cleared = [];
  let auto = 0;
  if (scheduler) {
    for (const rec of scheduler.cleared || []) {
      const parts = String(rec).split("|");
      if (parts.length < 2) continue;
      let nm = parts[0];
      const diff = parts.slice(1).join("|");
      nm = Object.prototype.hasOwnProperty.call(LIB_ALIAS, nm) ? LIB_ALIAS[nm] : nm;
      const tbl = nm ? LIB_TRACES[nm] : null;
      if (!tbl) continue;
      const base = tbl[diff];
      if (base == null) continue;
      const got = base * mult;
      auto += got;
      cleared.push([nm, diff, got]);
    }
  }
  return {
    pass: hasPass,
    pass_src: statRows.length ? "other-stat" : "none",
    pass_type: passType,
    weapon, sealed, done,
    auto_traces: auto,
    auto_basis: "이번 주 격파 × 1인 가정" + (hasPass ? " × 패스 3배" : ""),
    cleared
  };
}

/* ------------------------------------------------------------------ */
/* 스킬 아이콘 · 헥사 · 어빌리티 · 보약                                 */
/* ------------------------------------------------------------------ */
function addSkillRows(src, map, list) {
  for (const s of rows(obj(src).character_skill)) {
    const sn = String(s.skill_name || "").trim();
    const si = String(s.skill_icon || "").trim();
    if (sn && si && !map[sn]) map[sn] = si;
    if (list && sn) list.push({ name: sn, level: intVal(s.skill_level), icon: si });
  }
}

function findCoreIcon(c, skillIcons) {
  const cn = String(c.hexa_core_name || "").trim();
  if (Object.prototype.hasOwnProperty.call(skillIcons, cn)) return skillIcons[cn];
  for (const ls of rows(c.linked_skill)) {
    const lid = String(ls.hexa_skill_id || "").trim();
    if (lid && Object.prototype.hasOwnProperty.call(skillIcons, lid)) return skillIcons[lid];
  }
  const parts = cn.split(/[\/,]/).map((p) => p.trim()).filter(Boolean);
  for (const p of parts) {
    if (Object.prototype.hasOwnProperty.call(skillIcons, p)) return skillIcons[p];
    const pvi = p + " VI";
    if (Object.prototype.hasOwnProperty.call(skillIcons, pvi)) return skillIcons[pvi];
  }
  for (const [sn, si] of Object.entries(skillIcons)) {
    if (cn && (cn.includes(sn) || sn.includes(cn))) return si;
  }
  return "";
}

const DRINK_RX = /드링크|보약|특제\s*(?:음료|드링크)|영약/;

function parseDrink(skill0) {
  const out = { found: false, name: "", level: 0, max_level: 6, effect: "", lines: [] };
  const found = [];
  for (const sk of rows(obj(skill0).character_skill)) {
    const nm = String(sk.skill_name || "").trim();
    if (!nm || !DRINK_RX.test(nm)) continue;
    const effect = String(sk.skill_effect || "").replace(/[\r\n]+/g, " · ").replace(/^[ ·]+|[ ·]+$/g, "");
    found.push({ name: nm, level: intVal(sk.skill_level), effect });
  }
  if (!found.length) return out;
  let top = found[0];
  for (const r of found) if (r.level > top.level) top = r;
  return { found: true, name: top.name, level: top.level, max_level: 6, effect: top.effect, lines: found };
}

/* 0차 스킬(챌린저스 버프) 이름으로 현재 티어 감지 */
const CW_BUFF_TIERS = [
  ["비기너", "beginner", "챌린저스 비기너", 0, true],
  ["브론즈", "bronze", "챌린저스 브론즈", 5000, true],
  ["실버", "silver", "챌린저스 실버", 10000, true],
  ["골드", "gold", "챌린저스 골드", 15000, true],
  ["플래티넘", "platinum", "챌린저스 플래티넘", 20000, true],
  ["에메랄드", "emerald", "챌린저스 에메랄드", 30000, true]
];

function parseCwBuff(skill0) {
  const out = { found: false, tier: "", exact: false, name: "", min_point: 0, skill_name: "" };
  for (const sk of rows(obj(skill0).character_skill)) {
    const nm = String(sk.skill_name || "").trim();
    const flat = nm.replace(/\s+/g, "");
    if (!flat.includes("챌린저스")) continue;
    for (const [kw, key, label, pt, exact] of CW_BUFF_TIERS) {
      if (flat.includes(kw)) return { found: true, tier: key, exact, name: label, min_point: pt, skill_name: nm };
    }
    return { found: true, tier: "sapphire_plus", exact: false, name: "챌린저스", min_point: 40000, skill_name: nm };
  }
  return out;
}

/* v173 — 넥슨 character/hexamatrix-stat → 헥사스탯 코어 1~4의 개방·등급·주·보조 스탯 레벨 */
function parseHexaStat(src) {
  const h = obj(src);
  const coreKeys = ["character_hexa_stat_core", "character_hexa_stat_core_2", "character_hexa_stat_core_3", "character_hexa_stat_core_4"];
  const cores = [], open = [];
  let levelSum = 0;
  for (let no = 1; no <= 4; no++) {
    let mainLv = 0, sub1 = 0, sub2 = 0, grade = 0, mn = "", s1 = "", s2 = "";
    for (const r of rows(h[coreKeys[no - 1]])) {
      const lv = intVal(r.main_stat_level), l1 = intVal(r.sub_stat_level_1), l2 = intVal(r.sub_stat_level_2), g = intVal(r.stat_grade);
      if (lv + l1 + l2 + g > mainLv + sub1 + sub2 + grade) {
        mainLv = lv; sub1 = l1; sub2 = l2; grade = g;
        mn = String(r.main_stat_name || "").trim();
        s1 = String(r.sub_stat_name_1 || "").trim();
        s2 = String(r.sub_stat_name_2 || "").trim();
      }
    }
    const sum = mainLv + sub1 + sub2;
    const isOpen = grade > 0 || sum > 0;
    if (isOpen) { open.push(no); levelSum += sum; }
    cores.push({ no, open: isOpen, grade, main: { name: mn, lv: mainLv }, sub1: { name: s1, lv: sub1 }, sub2: { name: s2, lv: sub2 }, level_sum: sum });
  }
  return { cores, open, open_count: open.length, level_sum: levelSum };
}

/* v263 — 최적화 5종 프리셋 자동 선택용 요약(유니온 점령 · 어빌리티 · 장비 잠재 줄 합계) */
function _psCounters(lines) {
  const c = { boss: 0, ignore: 0, cd: 0, atkPct: 0, statPct: 0, drop: 0, meso: 0, exp: 0, normal: 0 };
  const add = (re, key) => { let m; const r = new RegExp(re.source, "g"); while ((m = r.exec(String(lines)))) c[key] += Number(m[1]) || 0; };
  for (const ln of lines) {
    const t = String(ln || "");
    add(/보스\s*몬스터[^+]*?\+\s*([\d.]+)%/, "boss");
    add(/방어율\s*무시\s*\+?\s*([\d.]+)%/, "ignore");
    add(/크리티컬\s*데미지\s*\+?\s*([\d.]+)%/, "cd");
    add(/(?:공격력|마력)\s*\+?\s*([\d.]+)%/, "atkPct");
    add(/(?:STR|DEX|INT|LUK|올스탯)\s*\+?\s*([\d.]+)%/, "statPct");
    add(/아이템\s*드롭률\s*\+?\s*([\d.]+)%/, "drop");
    add(/메소\s*획득량\s*\+?\s*([\d.]+)%/, "meso");
    add(/경험치\s*\+?\s*([\d.]+)%/, "exp");
    add(/일반\s*몬스터[^+]*?\+\s*([\d.]+)%/, "normal");
  }
  return c;
}
function _itemPresetCounters(items) {
  const lines = [];
  for (const it of (items || [])) {
    if (!it) continue;
    for (const k of ["p1", "p2", "p3", "q1", "q2", "q3"]) if (it[k]) lines.push(it[k]);
  }
  const c = _psCounters(lines);
  c.n = (items || []).length;
  return c;
}

function buildPayload(name, basicIn, stat, equip, sym, sched, other, hexa, ab, lk, skill0, skill4, skillHa, skill5, skill6, skill1, skill2, skill3, skillHp, androidIn, extraIn) {
  const basic = obj(basicIn);

  /* 장비: 저장 프리셋만 채점해 보스 세팅을 고른다 */
  const eqRaw = obj(equip);
  const presets = {};
  for (const no of [1, 2, 3]) {
    const raw = eqRaw["item_equipment_preset_" + no] || [];
    const has = Array.isArray(raw) ? raw.length > 0 : (raw && typeof raw === "object" && Object.keys(raw).length > 0);
    if (has) presets[no] = slimItems(raw);
  }
  const equippedNo = intVal(eqRaw.preset_no, 1);
  const picked = pickBossEq(presets);
  let fallback = false;
  let pItems = picked.items;
  let pScore = picked.score;
  if (!picked.no) {
    fallback = true;
    pItems = slimItems(eqRaw.item_equipment || []);
    pScore = pItems.length ? eqScore(eqMetrics(pItems)) : 0;
  }
  /* v158 — 안드로이드·칭호는 채점(환산·보스 세팅)과 무관하므로 고른 뒤에 items 끝에 붙여요
     v165 — 칭호는 프리셋마다 달라요(title_preset1~3): 각 프리셋·기본 items 에 그 프리셋의 칭호를 붙여요 */
  let androidExtra = null;
  try { androidExtra = androidItem(androidIn); } catch (e) { androidExtra = null; }
  const extrasFor = (no) => {
    const ex = [];
    if (androidExtra) ex.push(androidExtra);
    try {
      const tt = titleItem(eqRaw, no);
      if (tt) ex.push(tt);
    } catch (e) { /* 칭호 없이도 응답에 영향 없음 */ }
    return ex;
  };
  /* 기본 items — 보스 세팅으로 고른 프리셋(picked.no)의 칭호 (프리셋 저장이 없으면 최상위 title) */
  const items = publicItems(pItems.concat(extrasFor(picked.no || null)));
  const available = Object.keys(presets).map(Number).filter(Number.isFinite).sort((a, b) => a - b);
  /* v160 — 프리셋 변경 버튼용: 프리셋 1~3 각각의 전체 장비(아이콘·툴팁 필드 포함) + 지금 장착 장비 */
  const presetsOut = {};
  for (const no of available) {
    const list = presets[no];
    if (list && list.length) presetsOut[String(no)] = publicItems(list.concat(extrasFor(no)));
  }
  let equippedItems = [];
  try {
    const eqNow = slimItems(eqRaw.item_equipment || []);
    if (eqNow.length) equippedItems = publicItems(eqNow.concat(extrasFor(null)));
  } catch (e) { equippedItems = []; }

  const statsOut = parseStat(stat);
  const skillIcons = {};
  addSkillRows(skill1, skillIcons, null);
  addSkillRows(skill2, skillIcons, null);
  addSkillRows(skill3, skillIcons, null);
  addSkillRows(skill4, skillIcons, null);
  addSkillRows(skillHa, skillIcons, null);
  addSkillRows(skillHp, skillIcons, null);
  const skills5 = [];
  addSkillRows(skill5, skillIcons, skills5);
  const skills6 = [];
  addSkillRows(skill6, skillIcons, skills6);
  const lkD = obj(lk);
  for (const key of ["character_link_skill", "character_owned_link_skill"]) {
    for (const s of rows(lkD[key])) {
      const sn = String(s.skill_name || "").trim();
      const si = String(s.skill_icon || "").trim();
      if (sn && si && !skillIcons[sn]) skillIcons[sn] = si;
    }
  }

  const cores = rows(obj(hexa).character_hexa_core_equipment);
  const hexaList = [];
  let totalLv = 0;
  /* v180 — character/hexamatrix 가 솔 야누스를 lv 0 으로 내려줄 때 6차 스킬(skills6) 레벨을 우선 사용 */
  let janusLv6 = 0;
  try {
    for (const s of skills6) {
      if (String(s && s.name || "").trim() === "솔 야누스") {
        const jl = intVal(s.level);
        if (jl > 0) { janusLv6 = Math.min(30, jl); break; }
      }
    }
  } catch (eJanus) {}
  for (const c of cores) {
    const cn = String(c.hexa_core_name || "").trim();
    const ic = findCoreIcon(c, skillIcons);
    if (cn && ic && !skillIcons[cn]) skillIcons[cn] = ic;
    let lv = intVal(c.hexa_core_level);
    if (lv === 0 && cn.indexOf("솔 야누스") >= 0 && janusLv6 > 0) lv = janusLv6;
    totalLv += lv;
    hexaList.push({ name: cn, level: lv, type: c.hexa_core_type || "", icon: ic });
  }

  const abD = obj(ab);
  function bossAbScore(rlist) {
    let sc = 0;
    for (const a of rlist) {
      const v = String(a && a.ability_value || "");
      if (v.includes("아이템 드롭") || v.includes("메소 획득")) sc -= 120;
      if (v.includes("보스 몬스터")) sc += 100;
      if (v.includes("패시브 스킬")) sc += 75;
      if (v.includes("재사용 대기시간")) sc += 75;
      if (v.includes("버프 스킬")) sc += 55;
      if (v.includes("상태 이상")) sc += 45;
      if (v.includes("크리티컬 확률")) sc += 35;
      if (v.includes("공격력") || v.includes("마력")) sc += 25;
    }
    return sc;
  }
  let abBestRows = rows(abD.ability_info);
  let abBestGrade = abD.ability_grade || "";
  let abBestScore = abBestRows.length ? bossAbScore(abBestRows) : -9999;
  for (const no of [1, 2, 3]) {
    const p = obj(abD[`ability_preset_${no}`]);
    const pr = rows(p.ability_info);
    if (pr.length) {
      const ps = bossAbScore(pr);
      if (ps > abBestScore) {
        abBestScore = ps;
        abBestRows = pr;
        abBestGrade = p.ability_preset_grade || abBestGrade;
      }
    }
  }
  const abBestOut = abBestRows.filter((a) => a && a.ability_value);
  const ability = {
    grade: abBestGrade,
    lines: abBestOut.map((a) => a.ability_value),
    /* v222 — 넥슨 Open API ability_info 줄별 ability_grade 를 그대로 전달(전에는 버렸음) */
    lineGrades: abBestOut.map((a) => a.ability_grade || "")
  };

  const scheduler = parseScheduler(sched);
  const liberation = buildLiberation(other, items, scheduler);
  const drink = parseDrink(skill0);
  const cwBuffTier = parseCwBuff(skill0);
  /* v187 — 경험치 효율 아코디언용 0차 스킬·적용 링크 스킬 목록 */
  const skill0List = [];
  for (const r of rows(obj(skill0).character_skill)) {
    const nm = String(r.skill_name || "").trim();
    if (!nm) continue;
    skill0List.push({ name: nm, level: intVal(r.skill_level), effect: String(r.skill_effect || "").replace(/[\r\n]+/g, " · ").replace(/^[ ·]+|[ ·]+$/g, "") });
  }
  const linksList = [];
  for (const ls of rows(obj(lk).character_link_skill)) {
    const nm = String(ls.skill_name || "").trim();
    if (!nm) continue;
    linksList.push({ name: nm, level: intVal(ls.skill_level), icon: String(ls.skill_icon || "").trim(), effect: String(ls.skill_effect || "").replace(/[\r\n]+/g, " · ").replace(/^[ ·]+|[ ·]+$/g, "") });
  }
  /* v261 — 링크스킬 프리셋 1~3(character_link_skill_preset_N) + 현재 적용 링크가 어느 프리셋인지 (링크 최적화 아이콘 그리드용 · skill_icon 포함) */
  const linkPresets = {};
  for (const no of [1, 2, 3]) {
    const arr = [];
    for (const ls of rows(obj(lk)["character_link_skill_preset_" + no])) {
      const nm = String(ls.skill_name || "").trim();
      if (!nm) continue;
      arr.push({ name: nm, level: intVal(ls.skill_level), icon: String(ls.skill_icon || "").trim(), effect: String(ls.skill_effect || "").replace(/[\r\n]+/g, " · ").replace(/^[ ·]+|[ ·]+$/g, "") });
    }
    if (arr.length) linkPresets[String(no)] = arr;
  }
  /* v262 — 캐릭터 고유 링크스킬(character_owned_link_skill) — 링크 최적화 추천에서 자기 직업 링크 제외용 */
  const ownedLinks = [];
  for (const ls of rows(obj(lk).character_owned_link_skill)) {
    const nm = String(ls.skill_name || "").trim();
    if (!nm) continue;
    ownedLinks.push({ name: nm, level: intVal(ls.skill_level), icon: String(ls.skill_icon || "").trim(), effect: String(ls.skill_effect || "").replace(/[\r\n]+/g, " · ").replace(/^[ ·]+|[ ·]+$/g, "") });
  }
  let linkPresetNo = 0;
  const _lkSig = (a) => a.map((x) => x.name + ":" + x.level).join("|");
  for (const no of [1, 2, 3]) {
    if (linkPresets[String(no)] && _lkSig(linkPresets[String(no)]) === _lkSig(linksList)) { linkPresetNo = no; break; }
  }
  /* v173 — 육성·스펙 관련 넥슨 Open API를 모두 payload 에 담아요(일반 월드 전환 뒤에도 그대로 쓸 수 있게).
     빈 응답·null(챌린저스 월드의 union 등)은 obj() 로 빈 객체가 돼 안전해요. */
  const ex = obj(extraIn);
  const hexaStat = parseHexaStat(ex.hexaStat);
  const vmatrix = obj(ex.vmatrix);
  const hyperStat = obj(ex.hyperStat);
  const setEffect = obj(ex.setEffect);
  const propensity = obj(ex.propensity);
  const petEquipment = obj(ex.pet);
  const ringExchange = obj(ex.ringExchange);
  const unionInfo = obj(ex.unionInfo);
  const unionArtifact = obj(ex.unionArtifact);
  const unionRaider = obj(ex.unionRaider);
  /* v263 — 최적화 프리셋 자동 선택용 요약: 유니온 점령(1~5+) · 어빌리티(1~3) · 장비(1~3) */
  const unionPresetsOut = {};
  try {
    const usp = unionRaider.union_state_stat_preset;
    if (Array.isArray(usp)) {
      usp.forEach((p, i) => {
        if (!p) return;
        const lines = Array.isArray(p) ? p : (Array.isArray(p.union_state_stat) ? p.union_state_stat : null);
        const no = intVal(Array.isArray(p) ? (i + 1) : (p.preset_no != null ? p.preset_no : (i + 1)), i + 1) || (i + 1);
        if (lines && lines.length) unionPresetsOut[String(no)] = lines.map((x) => String(x == null ? "" : x));
      });
    }
  } catch (eUP) {}
  const unionPresetNo = intVal(unionRaider.use_preset_no, 1) || 1;
  const abilityPresetsOut = {};
  for (const no of [1, 2, 3]) {
    const p = obj(abD[`ability_preset_${no}`]);
    const pr = rows(p.ability_info).filter((a) => a && a.ability_value);
    if (pr.length) abilityPresetsOut[String(no)] = { lines: pr.map((a) => String(a.ability_value)), grades: pr.map((a) => String(a.ability_grade || "")) };
  }
  const itemPresetsOut = {};
  for (const no of Object.keys(presets)) {
    const list = presets[no] || [];
    if (list.length) itemPresetsOut[String(no)] = _itemPresetCounters(list);
  }

  return {
    ok: true,
    name: basic.character_name || name,
    world: basic.world_name || "",
    job: basic.character_class || "",
    level: intVal(basic.character_level),
    exp: num(String(basic.character_exp_rate ?? "0").replace(/,/g, "")),
    image: basic.character_image || "",
    guild: basic.character_guild_name || "",
    combat: statsOut.combat,
    combat_basis: "equipped",
    stats: statsOut.stats,
    preset: {
      no: picked.no,
      available,
      farm_lines: farmItems(pItems),
      items: pItems.length,
      score: Math.round(pScore * 10) / 10,
      equipped_no: equippedNo,
      fallback
    },
    items,
    presets: presetsOut,
    equipped_items: equippedItems,
    symbols: parseSymbols(sym),
    hexa: { cores: cores.length, level_sum: totalLv, list: hexaList },
    hexa_stat: hexaStat,
    vmatrix,
    hyper_stat: hyperStat,
    set_effect: setEffect,
    propensity,
    pet_equipment: petEquipment,
    ring_exchange: ringExchange,
    union_info: unionInfo,
    union_artifact: unionArtifact,
    union_raider: unionRaider,
    ability,
    scheduler,
    liberation,
    drink,
    cw_buff_tier: cwBuffTier,
    skill0: skill0List,
    links: linksList,
    link_presets: linkPresets,
    link_preset_no: linkPresetNo,
    owned_link: ownedLinks,
    union_presets: unionPresetsOut,
    union_preset_no: unionPresetNo,
    ability_presets: abilityPresetsOut,
    item_presets: itemPresetsOut,
    skill_icons: skillIcons,
    skills5,
    skills6,
    date: String(basic.date || "").slice(0, 10)
  };
}

/* ------------------------------------------------------------------ */
/* Cloudflare Cache API — 동일 캐릭터 180초 캐시                         */
/* ------------------------------------------------------------------ */
async function keyScope(key, env) {
  const srv = String(env?.NEXON_API_KEY || "").trim();
  if (key === srv) return "srv";
  try {
    const data = new TextEncoder().encode("ch5|" + key);
    const buf = await crypto.subtle.digest("SHA-256", data);
    const bytes = Array.from(new Uint8Array(buf)).slice(0, 8);
    return "k" + bytes.map((b) => b.toString(16).padStart(2, "0")).join("");
  } catch (e) {
    return "key";
  }
}

function cacheRequestFor(url, name, scope) {
  const u = new URL(url.origin + CACHE_PATH);
  u.searchParams.set("name", name);
  u.searchParams.set("k", scope);
  return new Request(u.toString(), { method: "GET" });
}

export async function onRequestGet(context) {
  const { request, env } = context || {};
  const waitUntil = typeof context?.waitUntil === "function" ? context.waitUntil.bind(context) : null;
  const url = new URL(request.url);
  const name = (url.searchParams.get("name") || "").trim();
  const key = (url.searchParams.get("key") || request.headers.get("x-nxopen-api-key") || env?.NEXON_API_KEY || "").trim();
  const force = url.searchParams.get("force") === "1" || url.searchParams.get("refresh") === "1";
  const json = (o, st = 200, extra = {}) => new Response(JSON.stringify(o), {
    status: st,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      ...extra
    }
  });

  if (!name) return json({ ok: false, error: "닉네임을 입력해 주세요." }, 400);
  if (!key) return json({ ok: false, error: "API 키가 설정되지 않았습니다. 상단 🔑 API에 키를 입력해 주세요." }, 400);

  let cache = null;
  let cacheReq = null;
  try {
    if (typeof caches !== "undefined" && caches.default) cache = caches.default;
  } catch (e) { cache = null; }
  if (cache) {
    try { cacheReq = cacheRequestFor(url, name, await keyScope(key, env)); } catch (e) { cacheReq = null; }
  }

  if (cache && cacheReq && !force) {
    try {
      const hit = await cache.match(cacheReq);
      if (hit) {
        const h = new Headers(hit.headers);
        h.set("cache-control", "no-store");
        h.set("x-ch5-cache", "HIT");
        return new Response(hit.body, { status: hit.status, headers: h });
      }
    } catch (e) { /* 캐시 조회 실패 시 그대로 원본 조회 */ }
  }

  try {
    const idRes = await nxGet("id?character_name=" + encodeURIComponent(name), key);
    const ocid = idRes?.ocid;
    if (!ocid) {
      return json({
        ok: false, name, not_found: true, err_code: "OPENAPI00004", status: 404,
        error: `'${name}' 캐릭터를 찾지 못했어요. 닉네임을 확인해 주세요.`
      }, 404, { "x-ch5-cache": force ? "BYPASS" : "MISS" });
    }

    const q = "?ocid=" + encodeURIComponent(ocid);
    const paths = {
      basic: "character/basic" + q,
      stat: "character/stat" + q,
      equip: "character/item-equipment" + q,
      android: "character/android-equipment" + q,
      symbol: "character/symbol-equipment" + q,
      hexa: "character/hexamatrix" + q,
      ability: "character/ability" + q,
      link: "character/link-skill" + q,
      skill0: "character/skill" + q + "&character_skill_grade=0",
      skill1: "character/skill" + q + "&character_skill_grade=1",
      skill2: "character/skill" + q + "&character_skill_grade=2",
      skill3: "character/skill" + q + "&character_skill_grade=3",
      skill4: "character/skill" + q + "&character_skill_grade=4",
      skillHa: "character/skill" + q + "&character_skill_grade=hyperactive",
      skillHp: "character/skill" + q + "&character_skill_grade=hyperpassive",
      skill5: "character/skill" + q + "&character_skill_grade=5",
      skill6: "character/skill" + q + "&character_skill_grade=6",
      sched: "scheduler/character-state?ocid=" + encodeURIComponent(ocid),
      other: "character/other-stat" + q,
      /* v173 — 육성·스펙 관련 넥슨 Open API 전부 병렬 호출 (없는 항목은 nxSafeMeta 가 빈 객체로) */
      hexaStat: "character/hexamatrix-stat" + q,
      vmatrix: "character/vmatrix" + q,
      hyperStat: "character/hyper-stat" + q,
      setEffect: "character/set-effect" + q,
      propensity: "character/propensity" + q,
      pet: "character/pet-equipment" + q,
      ringExchange: "character/ring-reserve-skill-equipment" + q,
      unionInfo: "user/union?ocid=" + encodeURIComponent(ocid),
      unionArtifact: "user/union-artifact?ocid=" + encodeURIComponent(ocid),
      unionRaider: "user/union-raider?ocid=" + encodeURIComponent(ocid)
    };
    const keys = Object.keys(paths);
    const results = await Promise.all(keys.map((k) => nxSafeMeta(paths[k], key)));
    const data = {}, meta = {};
    keys.forEach((k, i) => { data[k] = results[i].data || {}; meta[k] = results[i].meta; });

    const basic = obj(data.basic);
    if (!basic.character_name) {
      const m = meta.basic || {};
      const f = errorResult(name, m);
      return json(f.body, f.status, { ...(f.headers || {}), "x-ch5-cache": force ? "BYPASS" : "MISS" });
    }

    const payload = buildPayload(
      name, basic, data.stat, data.equip, data.symbol, data.sched, data.other,
      data.hexa, data.ability, data.link, data.skill0, data.skill4, data.skillHa, data.skill5, data.skill6,
      data.skill1, data.skill2, data.skill3, data.skillHp, data.android,
      { hexaStat: data.hexaStat, vmatrix: data.vmatrix, hyperStat: data.hyperStat, setEffect: data.setEffect,
        propensity: data.propensity, pet: data.pet, ringExchange: data.ringExchange,
        unionInfo: data.unionInfo, unionArtifact: data.unionArtifact, unionRaider: data.unionRaider }
    );
    /* v176 — 1~3차 스킬 효과 + 길드 공통 스킬(노블레스 제외 길드의 노하우 등)을 함께 내려준다 */
    try {
      const sk13 = [];
      for (const [gk, grade] of [[data.skill1, 1], [data.skill2, 2], [data.skill3, 3]]) {
        for (const r of rows(obj(gk).character_skill)) {
          const nm = String(r.skill_name || "").trim();
          if (nm) sk13.push({ grade, name: nm, level: intVal(r.skill_level), effect: String(r.skill_effect || "").replace(/\r/g, " ").replace(/\n/g, " | ") });
        }
      }
      payload.skills13 = sk13;
      let guildBasic = {};
      const gname = String(basic.character_guild_name || "").trim();
      const wname = String(basic.world_name || "").trim();
      if (gname) {
        const gi = await nxSafeMeta("guild/id?guild_name=" + encodeURIComponent(gname) + "&world_name=" + encodeURIComponent(wname), key);
        const gid = (gi.data || {}).oguild_id;
        if (gid) {
          const gb = await nxSafeMeta("guild/basic?oguild_id=" + encodeURIComponent(gid), key);
          guildBasic = gb.data || {};
        }
      }
      /* v198 — 1.2.422에서 노블레스 길드 스킬 4종이 패시브가 돼 전투력·스탯에 포함돼요.
         guild_skill 일반 패시브 + guild_noblesse_skill 4종을 거르지 말고 전부 내려줘요. */
      payload.guild_skill = rows(obj(guildBasic).guild_skill).concat(rows(obj(guildBasic).guild_noblesse_skill))
        .map((r) => ({ name: r.skill_name || "", effect: String(r.skill_effect || "").replace(/\r/g, " ").replace(/\n/g, " | ") }));
    } catch (eSk) { /* 실패해도 기존 페이로드는 그대로 */ }
    const bodyStr = JSON.stringify(payload);

    if (cache && cacheReq) {
      try {
        const stored = new Response(bodyStr, {
          status: 200,
          headers: {
            "content-type": "application/json; charset=utf-8",
            "cache-control": "public, max-age=" + CACHE_TTL
          }
        });
        const putP = cache.put(cacheReq, stored).catch(() => {});
        if (waitUntil) waitUntil(putP);
        else await putP;
      } catch (e) { /* 캐시 저장 실패는 응답에 영향 없음 */ }
    }

    return json(payload, 200, { "x-ch5-cache": force ? "BYPASS" : "MISS" });
  } catch (e) {
    const f = errorResult(name, e);
    return json(f.body, f.status, f.headers || {});
  }
}
