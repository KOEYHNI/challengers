/* functions/api/spec.js — 환산·보스컷 계산용 슬림 페이로드
 * ------------------------------------------------------------------
 *  페이지의 core.js `spec()` 이 읽는 필드만 내려준다.
 *  원본은 mini-apps/challengers-s5-guide/app.py 의 `_spec_payload`(876~1007행)이고,
 *  여기서는 그 스키마를 그대로 Cloudflare Pages Function 으로 옮겼다.
 *
 *    basic.character_class · stat.final_stat · equip(프리셋 1~3 + 현재 장착) ·
 *    ability(프리셋 1~3) · union_raider(점령 프리셋 행) · links(프리셋 1~3) ·
 *    hexa.character_hexa_core_equipment[{name, lv, type}]
 *
 *  · 예전 구현은 넥슨 원본 응답을 통째로(캐시장비·펫·안드·코디 포함) 내려서
 *    core.js 가 `equip.presets`·`hexa.character_hexa_core_equipment` 를 찾지 못했고,
 *    그 결과 헥사 코어 0개 → 환산·보스컷이 엉뚱하게(낮은 레벨 캐릭에 "하드 스우 격파 가능")
 *    계산됐다. 지금은 프리셋·헥사 코어·어빌·유니온·링크를 정규화해 내려준다.
 *  · /api/char 와 같은 Cloudflare Cache API 를 쓴다(사용자 키 스코프 해시 · force=1 우회).
 *
 *  __boss 는 내려주지 않는다(의도). core.js pickPresets() 는 d.__boss 가 있으면
 *  그 번호를 그대로 믿고 어빌·유니온·링크를 1번으로 고정한다. 백엔드가 장비만 채점해
 *  부분적으로 __boss 를 넣으면 어빌 P2·유니온 3번을 쓰는 캐릭터가 1번으로 계산돼
 *  환산이 틀어진다. 프리셋 자동 판정은 프런트(pickPresets)가 이미 같은 규칙으로 한다.
 *  대신 `equip.boss_preset_no`(내용 채점으로 고른 장비 프리셋)만 참고값으로 넣는다.
 */

const BASE = "https://open.api.nexon.com/maplestory/v1/";
const CACHE_TTL = 480;			/* 초 — 5~10분 사이(계획서 300~600) */
const CACHE_PATH = "/__ch5_cache/v12/spec";   /* v215 — titles 프리셋 2·3 칭호 연동(title_preset1) · v209 — recon.cash(캐시장비 개별 옵션·마스터라벨) · recon.champion(유니온 챔피언 휘장) · recon.ring(예비 특수 반지) (v203: RECON 도핑 포함 기준·세트 옵션표 보완 · v202: recon.petset · flag 0 펫장비 · v200: recon.symbols.k · v198: guild · v195 union) */

/* 넥슨 호출 타임아웃·재시도 */
const NX_TIMEOUT_MS = 8000;		/* 이 시간이 지나면 끊고 오류로 돌려준다 */
const NX_RETRY_WAIT_MS = 450;		/* 일시 오류 1회 재시도 전 대기 */
/* 넥슨 오픈 API 공식 응답코드 — 00007(호출량 초과)·00009(데이터 준비 중)은 점검이 아니다 */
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

function hasItems(v) {
  if (Array.isArray(v)) return v.length > 0;
  return !!v && typeof v === "object" && Object.keys(v).length > 0;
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

/* 실패 하나 → { status, body, headers }
 *  00004·00003   캐릭터·식별자 없음      → 404 { not_found:true }
 *  00010·00011   점검                    → 503 { maintenance:true }
 *  00005         API 키 오류             → 400 (다시 시도해도 같은 결과 — 키를 고쳐야 한다)
 *  00007         호출 한도 초과          → 429 + Retry-After
 *  00009         데이터 준비 중          → 429 + Retry-After(짧게) — 잠시 뒤 재시도하면 된다
 *  그 외 5xx·네트워크 없음                → 502/5xx
 */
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
  if (upper === "OPENAPI00002" || upper === "OPENAPI00006") {
    return {
      status: 403,
      body: {
        ok: false, name, maintenance: false, err_code: code, status: 403,
        error: "이 API 키로는 조회할 수 없는 요청이에요. 🔑 API에서 키 권한을 확인해 주세요."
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
  if (!status) {
    return {
      status: 502,
      body: {
        ok: false, name, maintenance: false, err_code: code, status: 502,
        error: "넥슨 서버가 응답하지 않아요(8초 초과 또는 연결 실패). 잠시 뒤 다시 시도해 주세요."
      }
    };
  }
  const st = status >= 400 && status <= 599 ? status : 502;
  return {
    status: st,
    body: {
      ok: false, name, maintenance: false, err_code: code, status: st,
      error: "캐릭터 정보를 불러오지 못했어요. 잠시 뒤 다시 시도해 주세요."
    }
  };
}

/* ------------------------------------------------------------------ */
/* 넥슨 Open API — 8초 타임아웃 · 일시 오류 1회 재시도                  */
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
    /* 타이머가 남아 런타임을 붙잡지 않게 — abort 뒤 아무 일도 하지 않는다 */
    if (t && typeof t.unref === "function") t.unref();
    return ctl.signal;
  } catch (e) { return undefined; }
}

function isTimeoutErr(e) {
  const nm = String(e?.name || "");
  return nm === "TimeoutError" || nm === "AbortError";
}

/* 다시 걸어 볼 만한 실패인가 — 00001(내부 오류) · 00007(한도) · 00009(준비 중) · 5xx · 연결 실패 */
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
/* 장비 슬림화 (app.py _slim_items 포팅)                                */
/* ------------------------------------------------------------------ */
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
const FARM_EQ_TXT = /메소\s*획득량|아이템\s*드롭률|경험치|일반\s*몬스터/;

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
      total: tot
    };
    if (Object.keys(exc).length) row.exc = exc;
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

/* 내용 채점 — 사냥옵션(메획·드랍·경험치) 줄이 적은 프리셋 → 스펙 점수 높은 프리셋.
 *  core.js pickPresets()·char.js pickBossEq() 와 같은 규칙. `equip.boss_preset_no` 참고값용. */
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

/* v172 — 사냥용 특수 반지·보스용 시드링 구분 (char.js 와 같은 규칙) */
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

function pickBossPresetNo(presets) {
  let best = null;
  for (const key of Object.keys(presets || {})) {
    const items = presets[key];
    if (!items || !items.length) continue;
    /* [번호, farm줄, 보스 시드링 수, 점수, 줄수] */
    const c = [intVal(key), farmItems(items), bossRings(items), eqScore(eqMetrics(items)), items.length];
    if (!best) { best = c; continue; }
    if (c[1] < best[1]) best = c;
    else if (c[1] === best[1]) {
      if (c[2] > best[2] + 1e-9) best = c;
      else if (Math.abs(c[2] - best[2]) <= 1e-9) {
        if (c[3] > best[3] + 1e-9) best = c;
        else if (Math.abs(c[3] - best[3]) <= 1e-9 && c[4] > best[4]) best = c;
      }
    }
  }
  return best ? best[0] : 0;
}

/* ------------------------------------------------------------------ */
/* 어빌리티 · 유니온 · 링크 정규화 (core.js 가 읽는 모양)               */
/* ------------------------------------------------------------------ */
function specAbility(list) {
  const out = [];
  for (const a of rows(list)) {
    const v = a.ability_value;
    if (!v) continue;
    out.push({ ability_grade: a.ability_grade || "", ability_value: v });
  }
  return out;
}

function specLinks(list) {
  const out = [];
  const arr = Array.isArray(list) ? list : rows(list);
  for (const sk of arr) {
    /* 원본은 객체 행이지만, 이미 정규화된 [이름, 레벨, 효과] 배열도 받는다 */
    const isArr = Array.isArray(sk);
    const nm = String((isArr ? sk[0] : sk?.skill_name) || "").trim();
    if (!nm) continue;
    out.push([nm, intVal(isArr ? sk[1] : sk.skill_level), (isArr ? sk[2] : sk.skill_effect) || ""]);
  }
  return out;
}

function sameList(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (JSON.stringify(a[i]) !== JSON.stringify(b[i])) return false;
  }
  return true;
}

function specUnionRows(raw) {
  const by = {};
  const p = raw.union_state_stat_preset;
  if (Array.isArray(p)) {
    p.forEach((row, i) => {
      const idx = i + 1;
      if (!row) return;
      let no = idx, lst = [];
      if (Array.isArray(row)) {
        no = idx; lst = row;
      } else if (typeof row === "object") {
        no = intVal(row.preset_no, idx) || idx;
        lst = row.union_state_stat || row.union_raider_stat || [];
      } else {
        return;
      }
      const arr = (Array.isArray(lst) ? lst : []).map((x) => String(x)).filter(Boolean);
      if (arr.length) by[no] = arr;
    });
  }
  if (!Object.keys(by).length) {
    for (let i = 1; i <= 5; i++) {
      const row = raw["union_raider_preset_" + i];
      if (row && typeof row === "object") {
        const lst = row.union_raider_stat || row.union_state_stat || [];
        const arr = (Array.isArray(lst) ? lst : []).map((x) => String(x)).filter(Boolean);
        if (arr.length) by[i] = arr;
      }
    }
  }
  if (!Object.keys(by).length) {
    const cur = (Array.isArray(raw.union_state_stat) ? raw.union_state_stat : [])
      .map((x) => String(x)).filter(Boolean);
    return cur.length ? [cur] : [];
  }
  const nos = Object.keys(by).map(Number).filter(Number.isFinite);
  const top = Math.min(20, Math.max(...nos));
  const out = [];
  let last = [];
  for (let i = 1; i <= top; i++) {
    const cur = by[i] || last;		/* 빈 칸은 앞 칸으로 메워 인덱스 조회가 빈 목록을 잡지 않게 */
    last = cur;
    out.push(cur);
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* 페이로드 조립 (app.py _spec_payload 포팅)                            */
/* ------------------------------------------------------------------ */
function buildPayload(name, data) {
  const basic = obj(data.basic);

  /* 장비 — 프리셋 1~3 + 현재 장착 */
  const eqRaw = obj(data.equip);
  const presets = {};
  for (const no of [1, 2, 3]) {
    const raw = eqRaw["item_equipment_preset_" + no] || [];
    if (hasItems(raw)) presets[String(no)] = slimItems(raw);
  }
  const equippedNo = intVal(eqRaw.preset_no, 1) || 1;
  const equippedItems = slimItems(eqRaw.item_equipment || []);
  let available = Object.keys(presets).map(Number).filter(Number.isFinite).sort((a, b) => a - b);
  if (!available.length) available = [equippedNo];

  /* 어빌리티 1~3 + 현재 */
  const abRaw = obj(data.ability);
  const ability = { grade: abRaw.ability_grade || "" };
  for (const no of [1, 2, 3]) {
    const lst = specAbility(obj(abRaw["ability_preset_" + no]).ability_info);
    if (lst.length) ability["ability_preset_" + no] = { ability_info: lst };
  }
  const abCur = specAbility(abRaw.ability_info);
  const abNo = intVal(abRaw.preset_no, 1) || 1;
  ability.no = abNo;
  ability.equipped_no = abNo;
  ability.ability_info = abCur;

  /* 유니온 점령 프리셋 */
  const urRaw = obj(data.union);
  let urRows = specUnionRows(urRaw);
  const urCur = (Array.isArray(urRaw.union_state_stat) ? urRaw.union_state_stat : [])
    .map((x) => String(x)).filter(Boolean);
  const urNo = Math.min(Math.max(1, intVal(urRaw.use_preset_no, 1) || 1), Math.max(1, urRows.length));
  if (!urRows.length && urCur.length) urRows = [urCur];

  /* 링크 프리셋 1~3 — 현재 장착 링크가 어느 프리셋과 같은지도 찾는다 */
  const lkRaw = obj(data.link);
  const links = {};
  for (const no of [1, 2, 3]) {
    const lst = specLinks(lkRaw["character_link_skill_preset_" + no]);
    if (lst.length) links["preset_" + no] = lst;
  }
  const lkCur = specLinks(lkRaw.character_link_skill);
  let lkEquipped = 0;
  for (const no of [1, 2, 3]) {
    const key = "preset_" + no;
    if (links[key] && sameList(links[key], lkCur)) { lkEquipped = no; break; }
  }
  links.active = lkCur;
  links.equipped_no = lkEquipped;
  /* v262 — 캐릭터 고유 링크스킬(character_owned_link_skill) — 링크 최적화 추천에서 자기 직업 링크 제외용 */
  links.owned = specLinks(lkRaw.character_owned_link_skill);

  /* 헥사 코어 — 이름·레벨·타입만 */
  const cores = [];
  for (const c of rows(obj(data.hexa).character_hexa_core_equipment)) {
    const nm = String(c.hexa_core_name || "").trim();
    if (!nm) continue;
    cores.push({
      name: nm,
      lv: intVal(c.hexa_core_level),
      type: c.hexa_core_type || ""
    });
  }

  const finalStat = rows(obj(data.stat).final_stat).map((s) => ({
    stat_name: s.stat_name,
    stat_value: s.stat_value
  }));

  /* v186 — CP36 전투력 계산용 상위 sets(전체 임계값)·hyper(프리셋) */
  const topSets = [];
  for (const se of rows(obj(data.set).set_effect)) {
    const full = rows(se.set_option_full);
    const src = full.length ? full : rows(se.set_effect_info);
    topSets.push({ name: se.set_name || "", count: intVal(se.total_set_count),
      full: src.map((e) => ({ set_count: intVal(e.set_count), set_option: String(e.set_option || "") })) });
  }
  const hr0 = obj(data.hyper), topHyper = { equipped_no: intVal(hr0.use_preset_no, 1) || 1, presets: {} };
  for (const no of [1, 2, 3]) {
    const lst = rows(hr0["hyper_stat_preset_" + no]);
    if (lst.length) topHyper.presets[String(no)] = lst.map((r) => [r.stat_type || "", intVal(r.stat_level), String(r.stat_increase || "")]);
  }

  const out = {
    ok: true,
    name: basic.character_name || name,
    date: String(basic.date || "").slice(0, 10),
    basic: {
      character_name: basic.character_name || name,
      character_class: basic.character_class || "",
      character_level: intVal(basic.character_level),
      world_name: basic.world_name || ""
    },
    stat: { final_stat: finalStat },
    equip: {
      preset_no: equippedNo,
      equipped_no: equippedNo,
      preset_available: available,
      boss_preset_no: pickBossPresetNo(presets),
      item_equipment: equippedItems,
      presets
    },
    ability,
    union_raider: {
      use_preset_no: urNo,
      equipped_no: urNo,
      union_state_stat: urCur,
      union_state_stat_preset: urRows,
      /* v195 — 유니온 공격대원 효과(문자열 배열) — RECON 일반 월드가 장착 여부와 무관하게 이 값을 써요 */
      union_raider_stat: (Array.isArray(urRaw.union_raider_stat) ? urRaw.union_raider_stat : []).map((x) => String(x || "")).filter(Boolean)
    },
    links,
    hexa: { character_hexa_core_equipment: cores },
    sets: topSets,
    hyper: topHyper,
    /* v209 — 예비 특수 반지 원본(ring-reserve-skill-equipment) */
    ring_exchange: obj(data.ring)
  };
  return out;
}


/* ------------------------------------------------------------------ */
/* v176 — 순수 스탯 재구성(RECON) 입력 블록                              */
/*   core.js RECON.build 가 읽는 깡스탯 재료만 내려준다:                  */
/*   1~6차·하이퍼 액티브 스킬 효과 · 길드 공통 스킬 · 심볼 · 헥사스탯 ·    */
/*   세트 · 하이퍼스탯 · 성향 · 펫장비 · other-stat · 유니온 아티팩트 ·   */
/*   칭호 · 능력치 프리셋 번호                                            */
/* ------------------------------------------------------------------ */
function flatEff(v) {
  return String(v || "").replace(/\r/g, " ").replace(/\n/g, " | ").replace(/\s+/g, " ").replace(/^\s*\|\s*|\s*\|\s*$/g, "").trim();
}
/* v202 — 펫 세트 버프 표(메이플 공식 가이드 「펫 세트 버프 스킬」): Lv.1 1종류 · Lv.2 서로 다른 2마리 · Lv.3 서로 다른 3마리(누적 공/마) */
const PET_SET_TIER = { "루나 쁘띠": [8, 18, 36], "루나 드림": [7, 16, 27], "루나 스윗": [6, 14, 24], "원더 블랙": [5, 12, 21] };
const PET_SET_BASE = [3, 8, 15];
const PET_SET_EFF_RE = /^공격력\s*\d+\s*,\s*마력\s*\d+증가$/;

/* v202 — 활성 펫(pet_activate_flag 0 캐릭터 · 1 월드 공유 · 2 월드 링크)의 펫장비 옵션과 펫 세트 효과.
 *  넥슨 API 의 set-effect · skill(grade 0) 가 펫 세트(쁘띠 블러드 「피의 갈망」 등)를 간헐적으로 빼고 내려요
 *  (2026-12-24 03:40 이후 뢰잔). 펫 설명의 세트 효과 이름과 같은 세트의 서로 다른 펫 수로 직접 계산해요.
 *  API 가 이미 펫 세트 스킬(「공격력 N, 마력 N증가」)을 내려주면 그 값을 쓰고 여기서는 비워요(이중 합산 방지). */
function petRecon(pt, skills) {
  pt = obj(pt);
  const pf = intVal(pt.pet_activate_flag);
  const pet = [];
  const prefix = pf === 1 ? "world_share_pet_" : (pf === 2 ? "world_link_pet_" : "pet_");
  if (pf === 1 || pf === 2) {
    const lst = rows(pf === 1 ? pt.world_share_pet_equipment_preset : pt.world_link_pet_equipment_preset);
    for (const it of lst) {
      if (intVal(it.preset_no, 1) !== 1) continue;
      for (const o of rows(it.item_option)) pet.push({ t: o.option_type || "", v: num(o.option_value) });
    }
  } else {
    for (const i of [1, 2, 3]) {
      for (const o of rows(obj(pt["pet_" + i + "_equipment"]).item_option)) pet.push({ t: o.option_type || "", v: num(o.option_value) });
    }
  }
  const petset = [];
  if (skills.some((s) => PET_SET_EFF_RE.test(String(s.e || "")))) return { pet, petset };
  const groups = {};
  for (const i of [1, 2, 3]) {
    const nm = String(pt[prefix + i + "_name"] || "").trim();
    if (!nm) continue;
    const desc = String(pt[prefix + i + "_description"] || "");
    const m = /(?:장착\s*시|장착하면)\s*([^.,\n]{1,24}?)\s*(?:세트\s*효과|스킬)/.exec(desc);
    if (!m) continue;
    const eff = m[1].replace(/\s+/g, " ").trim();
    if (!groups[eff]) groups[eff] = { names: {}, type: String(pt[prefix + i + "_pet_type"] || "") };
    groups[eff].names[nm] = 1;
  }
  for (const eff of Object.keys(groups)) {
    const g = groups[eff];
    const n = Math.max(1, Math.min(Object.keys(g.names).length, 3));
    const v = (PET_SET_TIER[g.type] || PET_SET_BASE)[n - 1];
    petset.push({ n: eff, c: Object.keys(g.names).length, atk: v, mag: v });
  }
  return { pet, petset };
}

/* v209 — 캐시장비(마스터라벨·코디 세트)의 개별 스탯 옵션.
 *  · 개별 옵션은 character/cashitem-equipment 의 cash_item_option 에만 있고 item-equipment·set-effect 에는 없다.
 *  · 세트 효과(마스터 어밴든 · 에스페라 · 소멸의 여로 등)는 character/set-effect 가 이미 내려줘서 여기서는 안 더한다(이중 합산 금지).
 *  · 마스터라벨 플러스(전투 플러스)는 character/other-stat 으로 오므로 여기서도 안 더한다(이중 합산 금지). */
const CASH_STAT_TYPES = { "STR": "STR", "DEX": "DEX", "INT": "INT", "LUK": "LUK",
  "최대 HP": "HP", "최대 MP": "MP", "공격력": "ATK", "마력": "MAG" };

function cashOptActive(exp) {
  const s = String(exp || "").trim();
  if (!s) return true;
  const t = Date.parse(s);
  if (!Number.isFinite(t)) return true;
  return t > Date.now();
}

function cashRecon(c) {
  c = obj(c);
  if (!Object.keys(c).length) return null;
  const flag = intVal(c.world_share_master_label_activate_flag);
  let items = rows(c.cash_item_equipment_base).slice();
  if (flag === 1) items = items.concat(rows(c.world_share_master_label_base));
  const outItems = [], opt = {};
  for (const it of items) {
    const slot = String(it.cash_item_equipment_slot || "").trim();
    const nm = String(it.cash_item_name || "").trim();
    if (!nm) continue;
    const lab = String(it.cash_item_label || "");
    const exp = String(it.date_option_expire || "");
    const o = {};
    if (cashOptActive(exp)) {
      for (const op of rows(it.cash_item_option)) {
        const k = CASH_STAT_TYPES[String(op.option_type || "").trim()];
        if (!k) continue;
        const v = num(op.option_value);
        if (!v) continue;
        o[k] = (o[k] || 0) + v;
        opt[k] = (opt[k] || 0) + v;
      }
    }
    outItems.push({ slot, name: nm, label: lab, exp: exp.slice(0, 25),
      opt: Object.keys(o).map((k) => [k, Math.round(o[k] * 100) / 100]) });
  }
  const optOut = {};
  for (const k of Object.keys(opt)) optOut[k] = Math.round(opt[k] * 100) / 100;
  return { flag, n: outItems.length, opt: optOut, items: outItems };
}

/* v209 — user/union-champion: 이 캐릭터가 유니온 챔피언으로 등록된 경우에만 챔피언 휘장 총 효과.
 *  공식: 「챔피언으로 등록된 캐릭터만 휘장 능력치 반영」(챌린저스 월드는 이용 불가 → API 빈 배열). */
function championRecon(ch, name) {
  ch = obj(ch);
  const who = String(name || "").trim();
  const champs = rows(ch.union_champion);
  const isChamp = !!who && champs.some((x) => String(x.champion_name || "").trim() === who);
  if (!isChamp) return { on: false, stats: [] };
  const stats = rows(ch.champion_badge_total_info).map((t) => String(t.stat || "").trim()).filter(Boolean);
  return { on: true, stats };
}

/* v209 — character/ring-reserve-skill-equipment → 예비 특수 반지(이름·레벨) */
function ringRecon(r) {
  r = obj(r);
  const nm = String(r.special_ring_reserve_name || "").trim();
  const lv = intVal(r.special_ring_reserve_level);
  return { n: nm, lv: nm ? lv : 0 };
}

function buildRecon(data, guildBasic) {
  const skills = [];
  for (const g of ["0", "1", "2", "3", "4", "hyperactive", "5", "6"]) {
    for (const sk of rows(obj(data["skill" + g]).character_skill)) {
      const nm = String(sk.skill_name || "").trim();
      if (!nm) continue;
      skills.push({ g, n: nm, l: intVal(sk.skill_level), e: flatEff(sk.skill_effect) });
    }
  }
  const guild = [];
  /* v198 — 1.2.422 패시브 노블레스 길드 스킬 4종(guild_noblesse_skill)도 guild 에 합쳐 내려줘요 */
  for (const gs of rows(obj(guildBasic).guild_skill).concat(rows(obj(guildBasic).guild_noblesse_skill))) {
    const nm = String(gs.skill_name || "").trim();
    if (nm) guild.push({ n: nm, e: flatEff(gs.skill_effect) });
  }
  const symbols = [];
  for (const s of rows(obj(data.symbol).symbol)) {
    /* v200 — 아케인/어센틱 구분(k)을 함께 내려 core.js RECON 이 포스를 심볼 합 + 스킬·길드 패시브로 재구성해요 */
    const snm = String(s.symbol_name || "");
    const skind = /아케인/.test(snm) ? "arc" : (/어센틱|어센틱|그랜드|프라임/.test(snm) ? "aut" : "");
    symbols.push({ k: skind, f: intVal(s.symbol_force), s: intVal(s.symbol_str), d: intVal(s.symbol_dex),
      i: intVal(s.symbol_int), l: intVal(s.symbol_luk), hp: intVal(s.symbol_hp) });
  }
  const hs = obj(data.hexastat), hexastat = [];
  for (const key of ["character_hexa_stat_core", "character_hexa_stat_core_2", "character_hexa_stat_core_3", "character_hexa_stat_core_4"]) {
    for (const c of rows(hs[key])) {
      hexastat.push({ m: c.main_stat_name || "", ml: intVal(c.main_stat_level), s1: c.sub_stat_name_1 || "", l1: intVal(c.sub_stat_level_1),
        s2: c.sub_stat_name_2 || "", l2: intVal(c.sub_stat_level_2) });
    }
  }
  const sets = [];
  for (const se of rows(obj(data.set).set_effect)) {
    const opts = [];
    /* v186 — CP36 델타용 전체 임계값(9·10셋 포함). 없으면 기존 set_effect_info 폴백 */
    const full = rows(se.set_option_full);
    for (const e of (full.length ? full : rows(se.set_effect_info))) opts.push([intVal(e.set_count), flatEff(e.set_option)]);
    sets.push({ n: se.set_name || "", c: intVal(se.total_set_count), o: opts });
  }
  const hr = obj(data.hyper), hyper = { no: intVal(hr.use_preset_no, 1) || 1, p: {} };
  for (const no of [1, 2, 3]) {
    const list = rows(hr["hyper_stat_preset_" + no]);
    if (list.length) hyper.p[String(no)] = list.map((r) => ({ t: r.stat_type || "", l: intVal(r.stat_level), i: String(r.stat_increase || "") }));
  }
  const pr = obj(data.propensity);
  const propensity = { ch: num(pr.charisma_level), ins: num(pr.insight_level), wil: num(pr.willingness_level), sen: num(pr.sensibility_level) };
  const pt = obj(data.pet);
  const prc = petRecon(pt, skills), pet = prc.pet, petset = prc.petset;   /* v202 — flag 0 펫장비 + 펫 세트 유도 */
  const other = [];
  for (const r of rows(obj(data.other).other_stat)) {
    const stats = [];
    for (const si of rows(r.stat_info)) stats.push({ n: si.stat_name || "", v: num(si.stat_value) });
    other.push({ type: r.other_stat_type || "", stats });
  }
  const eqRaw = obj(data.equip), titles = {};
  /* v215 — 프리셋별 «실효» 칭호: 2026-06-18(1.2.416) 패치로 1번 프리셋 칭호는 2·3번에
     별도 칭호가 없으면 자동 적용돼요. title_presetN.title_name 이 비어 있고 N!=1 이면 title_preset1 을 써요. */
  const titleRawFor = (n) => {
    const pick = (nn) => {
      for (const k of ["title_preset" + nn, "title_preset_" + nn]) {
        const v = eqRaw[k];
        if (v && typeof v === "object" && !Array.isArray(v)) return v;
      }
      return null;
    };
    let t = pick(n);
    if (!(t && String(t.title_name || "").trim()) && n !== 1) {
      const t1 = pick(1);
      if (t1 && String(t1.title_name || "").trim()) t = t1;
    }
    return t;
  };
  for (const no of [1, 2, 3]) {
    const t = titleRawFor(no);
    if (t && String(t.title_name || "").trim()) titles[String(no)] = { n: t.title_name || "", d: String(t.title_description || ""),
      exp: t.date_option_expire || t.date_expire || "" };
  }
  if (eqRaw.title && String(eqRaw.title.title_name || "").trim()) titles["0"] = { n: eqRaw.title.title_name || "", d: String(eqRaw.title.title_description || ""),
    exp: eqRaw.title.date_option_expire || eqRaw.title.date_expire || "" };
  const artifact = [];
  for (const e of rows(obj(data.artifact).union_artifact_effect)) artifact.push(e.name || "");
  const ur = obj(data.union);
  /* v195 — API 원본 배열은 문자열 배열이에요(기존 rows() 는 객체만 남겨 문자열이 통째로 빠졌어요).
   *  union_state_stat_preset 은 [{preset_no, union_state_stat:[...]}, ...] 객체 배열이에요. */
  const strList = (v) => (Array.isArray(v) ? v : []).map((x) => String(x || "")).filter(Boolean);
  const urPresetList = (arr) => (Array.isArray(arr) ? arr : []).map((rw) => {
    if (Array.isArray(rw)) return strList(rw);
    if (rw && typeof rw === "object") return strList(rw.union_state_stat || rw.union_raider_stat || []);
    return [];
  });
  return {
    skills, guild, symbols, hexastat, sets, hyper, propensity, pet, petset, other, titles, artifact,
    union: { no: intVal(ur.use_preset_no, 1) || 1, state: strList(ur.union_state_stat), raider: strList(ur.union_raider_stat),
      state_presets: specUnionRows(ur),
      raider_presets: urPresetList(ur.union_raider_stat_preset) },
    /* v209 — 캐시장비 개별 옵션 · 유니온 챔피언 휘장 · 예비 특수 반지 */
    cash: cashRecon(data.cash), champion: championRecon(data.champion, String(obj(data.basic).character_name || "")), ring: ringRecon(data.ring),
    ability_no: intVal(obj(data.ability).preset_no, 1) || 1,
    equip_no: intVal(eqRaw.preset_no, 1) || 1,
    title_no: 0
  };
}

/* ------------------------------------------------------------------ */
/* Cloudflare Cache API — 같은 캐릭터 8분 캐시 (키 스코프별)             */
/* ------------------------------------------------------------------ */
async function keyScope(key, env) {
  const srv = String(env?.NEXON_API_KEY || "").trim();
  if (key === srv) return "srv";
  try {
    const data = new TextEncoder().encode("ch5spec|" + key);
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

  const missTag = force ? "BYPASS" : "MISS";

  try {
    const idRes = await nxGet("id?character_name=" + encodeURIComponent(name), key);
    const ocid = idRes?.ocid;
    if (!ocid) {
      return json({
        ok: false, name, not_found: true, err_code: "OPENAPI00004", status: 404,
        error: `'${name}' 캐릭터를 찾지 못했어요. 닉네임을 확인해 주세요.`
      }, 404, { "x-ch5-cache": missTag });
    }

    const q = "?ocid=" + encodeURIComponent(ocid);
    const paths = {
      basic: "character/basic" + q,
      stat: "character/stat" + q,
      equip: "character/item-equipment" + q,
      ability: "character/ability" + q,
      hexa: "character/hexamatrix" + q,
      link: "character/link-skill" + q,
      union: "user/union-raider" + q,
      /* v176 — 순수 스탯 재구성(RECON) 재료 */
      skill0: "character/skill" + q + "&character_skill_grade=0",
      skill1: "character/skill" + q + "&character_skill_grade=1",
      skill2: "character/skill" + q + "&character_skill_grade=2",
      skill3: "character/skill" + q + "&character_skill_grade=3",
      skill4: "character/skill" + q + "&character_skill_grade=4",
      skillHa: "character/skill" + q + "&character_skill_grade=hyperactive",
      skill5: "character/skill" + q + "&character_skill_grade=5",
      skill6: "character/skill" + q + "&character_skill_grade=6",
      symbol: "character/symbol-equipment" + q,
      hexastat: "character/hexamatrix-stat" + q,
      hyper: "character/hyper-stat" + q,
      set: "character/set-effect" + q,
      propensity: "character/propensity" + q,
      pet: "character/pet-equipment" + q,
      other: "character/other-stat" + q,
      artifact: "user/union-artifact?ocid=" + encodeURIComponent(ocid),
      /* v209 — 캐시장비(마스터라벨 개별 옵션) · 유니온 챔피언 휘장 · 예비 특수 반지 */
      cash: "character/cashitem-equipment" + q,
      champion: "user/union-champion?ocid=" + encodeURIComponent(ocid),
      ring: "character/ring-reserve-skill-equipment" + q
    };
    const keys = Object.keys(paths);
    const results = await Promise.all(keys.map((k) => nxSafeMeta(paths[k], key)));
    const data = {}, meta = {};
    keys.forEach((k, i) => { data[k] = results[i].data || {}; meta[k] = results[i].meta; });

    const basic = obj(data.basic);
    if (!basic.character_name) {
      const f = errorResult(name, meta.basic || {});
      return json(f.body, f.status, { ...(f.headers || {}), "x-ch5-cache": missTag });
    }

    const payload = buildPayload(name, data);
    /* v176 — 길드 공통 스킬(guild/id → guild/basic) + RECON 블록 */
    let guildBasic = {};
    try {
      const gn = String(basic.character_guild_name || "").trim(), wn = String(basic.world_name || "").trim();
      if (gn) {
        const gi = await nxSafeMeta("guild/id?guild_name=" + encodeURIComponent(gn) + "&world_name=" + encodeURIComponent(wn), key);
        const gid = (gi.data || {}).oguild_id;
        if (gid) {
          const gb = await nxSafeMeta("guild/basic?oguild_id=" + encodeURIComponent(gid), key);
          guildBasic = gb.data || {};
        }
      }
    } catch (eGuild) { guildBasic = {}; }
    try { payload.recon = buildRecon(data, guildBasic); } catch (eRec) { /* 재료 없으면 기존 character/stat 경로 */ }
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

    return json(payload, 200, { "x-ch5-cache": missTag });
  } catch (e) {
    const f = errorResult(name, e);
    return json(f.body, f.status, { ...(f.headers || {}), "x-ch5-cache": missTag });
  }
}
