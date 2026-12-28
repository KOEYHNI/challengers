/* functions/api/state.js — v204 서버 DB 상태 (Cloudflare Pages Functions · 비밀번호 없음)
 * ------------------------------------------------------------------
 *  GET  /api/state?name=<닉네임>  → { ok, name, state, storage }
 *  POST /api/state?name=<닉네임>  → 병합 저장(보스 누적 · 목표/패스 · 해방 흔적)
 *
 *  · 사용자 확정 3종만 DB에 저장해요:
 *      1) boss_clears — API 스케줄러 자동 누적 + 수동 입력/변경/미격파("") 즉시 반영
 *      2) goal · passes — 변경 즉시 반영
 *      3) liberation_traces — base_traces + base_at + (리셋 키+보스 id) 격파 기록
 *    체크리스트(ch5k_prog_*) · 메모 · 겨울 보약은 저장하지 않아요(보약은 skill0 옵션 문장 역산).
 *
 *  · 바인딩: 아래 둘 중 하나가 Pages 프로젝트에 연결돼 있으면 동작해요.
 *      - D1:  env.DB (또는 env.STATE_DB)  · 테이블 character_state(name, json, updated_at)
 *      - KV:  env.STATE_KV                · 키 "state:<name>"
 *    연결 전에는 503 { ok:false, error:"binding_missing" } 을 돌려주고,
 *    프런트는 기기 저장(localStorage)으로 그대로 동작해요.
 *    (wrangler.toml · migrations/0001_character_state.sql 참고)
 */

const STATE_VERSION = 1;
const STATE_SEED_BOSS = {
  "뢰잔": {
    "zakum": "chaos", "magnus": "hard", "vellum": "chaos", "papulatus": "chaos",
    "lotus": "hard", "damien": "hard", "guardian-angel-slime": "chaos", "lucid": "hard",
    "will": "hard", "giant-monster-gloom": "chaos", "verus-hilla": "hard",
    "guard-captain-darknell": "hard", "meilin": "normal", "chosen-seren": "normal",
    "kalos-the-guardian": "easy", "hilde": "normal"
  }
};
const DIFF_RANK = { easy: 1, normal: 2, hard: 3, chaos: 4, extreme: 5 };
const PASS_KEYS = ["expPass", "premPass", "genPass", "genPlus"];

function cleanName(v) {
  return String(v || "").replace(/\s+/g, " ").trim().slice(0, 40);
}
function emptyState(name) {
  const api = Object.assign({}, STATE_SEED_BOSS[name] || {});
  return {
    v: STATE_VERSION, name,
    boss_api: api, boss_manual: {}, boss_clears: Object.assign({}, api),
    goal: null, passes: null, liberation_traces: null,
    lib_held_manual: null,
    updated_at: "", rev: 0
  };
}
function effectiveBoss(st) {
  const out = {};
  const api = st.boss_api || {};
  for (const k of Object.keys(api)) if (typeof api[k] === "string" && api[k]) out[k] = api[k];
  const man = st.boss_manual || {};
  for (const k of Object.keys(man)) {
    if (man[k] === "") out[k] = "";          /* 사용자가 «미격파»로 덮어쓴 tombstone */
    else if (typeof man[k] === "string" && man[k]) out[k] = man[k];
  }
  return out;
}
function libHeldOf(v) {
  /* v226 — 현황판 「흔적 입력」 값(0~6500 정수) 또는 null */
  if (typeof v !== "number" || !isFinite(v)) return null;
  return Math.max(0, Math.min(6500, Math.trunc(v)));
}
function publicState(st) {
  const out = {
    v: st.v || STATE_VERSION, name: st.name || "",
    boss_clears: effectiveBoss(st),
    boss_manual: Object.assign({}, st.boss_manual || {}),
    goal: st.goal == null ? null : st.goal,
    passes: st.passes || null,
    liberation_traces: null,
    lib_held_manual: libHeldOf(st.lib_held_manual),
    updated_at: st.updated_at || "", rev: Number(st.rev) || 0
  };
  const lt = st.liberation_traces;
  if (lt && typeof lt === "object") {
    const base = lt.base_traces;
    const bat = String(lt.base_at || "");
    let after = 0;
    const items = [];
    for (const e of (Array.isArray(lt.clears) ? lt.clears : [])) {
      if (!e || typeof e !== "object") continue;
      const at = String(e.at || "");
      if (bat && at <= bat) continue;          /* base_at 시점 스냅샷·이전 격파는 제외 */
      const b = Math.trunc(Number(e.base) || 0);
      if (b > 0) { after += b; items.push(e); }
    }
    const eff1 = (typeof base === "number") ? Math.min(6500, Math.trunc(base) + after) : null;
    out.liberation_traces = {
      base_traces: (typeof base === "number") ? Math.trunc(base) : null,
      base_at: bat, clears: Array.isArray(lt.clears) ? lt.clears : [],
      after_traces: after, effective_1x: eff1
    };
  }
  return out;
}
function kstIso() {
  /* KST(+09:00) ISO 밀리초 단위 — base_at 과 그 뒤 격파를 같은 초에 넣어도 구분돼요 */
  const d = new Date(Date.now() + 9 * 3600 * 1000);
  return d.toISOString().slice(0, 23) + "+09:00";
}

function storageOf(env) {
  if (env && env.STATE_KV && typeof env.STATE_KV.get === "function") return "kv";
  if (env && env.DB && typeof env.DB.prepare === "function") return "d1";
  if (env && env.STATE_DB && typeof env.STATE_DB.prepare === "function") return "d1";
  return "";
}
async function loadState(env, name, storage) {
  let raw = null;
  if (storage === "kv") {
    raw = await env.STATE_KV.get("state:" + name);
  } else {
    const db = env.DB && typeof env.DB.prepare === "function" ? env.DB : env.STATE_DB;
    const row = await db.prepare("SELECT json FROM character_state WHERE name = ?").bind(name).first();
    raw = row ? row.json : null;
  }
  if (!raw) return emptyState(name);
  try {
    const o = (typeof raw === "string") ? JSON.parse(raw) : raw;
    return Object.assign(emptyState(name), o && typeof o === "object" ? o : {});
  } catch (e) { return emptyState(name); }
}
async function saveState(env, name, st, storage) {
  const raw = JSON.stringify(st);
  if (storage === "kv") {
    await env.STATE_KV.put("state:" + name, raw);
  } else {
    const db = env.DB && typeof env.DB.prepare === "function" ? env.DB : env.STATE_DB;
    await db.prepare(
      "INSERT INTO character_state (name, json, updated_at) VALUES (?, ?, ?) " +
      "ON CONFLICT(name) DO UPDATE SET json = excluded.json, updated_at = excluded.updated_at"
    ).bind(name, raw, st.updated_at || kstIso()).run();
  }
}
function mergeState(name, st, body) {
  body = (body && typeof body === "object") ? body : {};
  const api = Object.assign({}, st.boss_api || {});
  let man = Object.assign({}, st.boss_manual || {});
  let changed = false;

  /* 1) API 스케줄러 자동 누적 — 수동으로 건드린 보스(미격파 "" 포함)는 건드리지 않음 */
  const acs = body.api_cleared_sel;
  if (acs && typeof acs === "object") {
    for (const bid0 of Object.keys(acs)) {
      const bid = String(bid0 || "").slice(0, 64);
      const diff = String(acs[bid0] || "").toLowerCase().slice(0, 16);
      if (!bid || !diff || Object.prototype.hasOwnProperty.call(man, bid)) continue;
      const cur = api[bid] || "";
      if ((DIFF_RANK[diff] || 0) > (DIFF_RANK[cur] || 0)) { api[bid] = diff; changed = true; }
    }
  }
  /* 2) 수동 입력·변경·미격파("") — 즉시 반영 */
  if (body.boss_set && typeof body.boss_set === "object") {
    const bid = String(body.boss_set.id || "").slice(0, 64);
    const diff = String(body.boss_set.diff || "").toLowerCase().slice(0, 16);
    if (bid && diff) { man[bid] = diff; changed = true; }
  }
  if (typeof body.boss_unset === "string" && body.boss_unset.trim()) {
    const bid = body.boss_unset.trim().slice(0, 64);
    if (man[bid] !== "") { man[bid] = ""; changed = true; }
  }
  if (body.boss_clear_overrides === true && Object.keys(man).length) { man = {}; changed = true; }
  if (body.boss_bulk && typeof body.boss_bulk === "object") {
    for (const bid0 of Object.keys(body.boss_bulk)) {
      const bid = String(bid0 || "").slice(0, 64);
      const diff = String(body.boss_bulk[bid0] || "").toLowerCase().slice(0, 16);
      if (bid && diff && !Object.prototype.hasOwnProperty.call(api, bid) && !Object.prototype.hasOwnProperty.call(man, bid)) {
        api[bid] = diff; man[bid] = diff; changed = true;
      }
    }
  }
  /* 3) 목표 · 패스 설정 */
  if (typeof body.goal === "string" && body.goal) {
    const g = body.goal.slice(0, 32);
    if (st.goal !== g) { st.goal = g; changed = true; }
  }
  if (body.passes && typeof body.passes === "object") {
    const pp = {};
    for (const k of PASS_KEYS) pp[k] = !!body.passes[k];
    if (JSON.stringify(st.passes || null) !== JSON.stringify(pp)) { st.passes = pp; changed = true; }
  }
  /* 3-2) v226 — 현황판 「흔적 입력」 직접 입력 보유 흔적(계산기 liberation_traces 와 별개 필드) */
  if (Object.prototype.hasOwnProperty.call(body, "lib_held_manual")) {
    const rawLH = body.lib_held_manual;
    const nv = (rawLH === null || rawLH === undefined || rawLH === "") ? null : libHeldOf(Number(rawLH));
    if ((st.lib_held_manual === undefined ? null : st.lib_held_manual) !== nv) { st.lib_held_manual = nv; changed = true; }
  }
  /* 4) 해방 보유 흔적 — base_traces · base_at + base_at 이후 격파(리셋 키+보스 id) 중복 없이 누적 */
  let lt = st.liberation_traces;
  if (body.lib_auto === true && lt != null) { lt = null; changed = true; }
  const snapBase = Object.prototype.hasOwnProperty.call(body, "lib_base");
  if (snapBase) {
    const bv = Math.max(0, Math.min(6500, Math.trunc(Number(body.lib_base) || 0)));
    const oldClears = (lt && Array.isArray(lt.clears)) ? lt.clears.slice() : [];
    lt = { base_traces: bv, base_at: kstIso(), clears: oldClears };
    changed = true;
  }
  if (!lt && Array.isArray(body.lib_clears) && body.lib_clears.length) {
    lt = { base_traces: null, base_at: "", clears: [] };
  }
  if (lt && typeof lt === "object" && Array.isArray(body.lib_clears)) {
    const clears = Array.isArray(lt.clears) && lt.clears.length <= 2000 ? lt.clears.slice() : [];
    const seen = new Set(clears.filter(e => e && typeof e === "object").map(e => String(e.key) + "|" + String(e.boss)));
    const at = snapBase ? lt.base_at : kstIso();
    let added = false;
    for (const c of body.lib_clears.slice(0, 60)) {
      if (!c || typeof c !== "object") continue;
      const key = String(c.key || "").slice(0, 24);
      const boss = String(c.boss || "").slice(0, 24);
      if (!key || !boss || seen.has(key + "|" + boss)) continue;
      const base = Math.trunc(Number(c.base) || 0);
      if (base <= 0) continue;
      clears.push({ key, boss, name: String(c.name || "").slice(0, 24),
        diff: String(c.diff || "").slice(0, 16), base, at });
      seen.add(key + "|" + boss); added = true;
    }
    if (added || snapBase) {
      lt.clears = clears; st.liberation_traces = lt;
      if (added) changed = true;
    }
  } else if (snapBase) {
    st.liberation_traces = lt;
  }
  if (body.lib_auto === true && lt == null) st.liberation_traces = null;

  st.boss_api = api; st.boss_manual = man; st.boss_clears = effectiveBoss(st);
  if (changed) {
    st.rev = (Number(st.rev) || 0) + 1;
    st.updated_at = kstIso();
  }
  return { st, changed };
}

const JSON_HEADERS = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };
function jsonOut(obj, status) {
  return new Response(JSON.stringify(obj), { status: status || 200, headers: JSON_HEADERS });
}
function bindingMissing() {
  return jsonOut({
    ok: false, error: "binding_missing",
    message: "Cloudflare D1/KV 바인딩이 연결되지 않았어요. Pages 프로젝트 Settings → Bindings 에서 D1(바인딩 이름 DB · migrations/0001_character_state.sql 적용) 또는 KV(STATE_KV)를 연결한 뒤 다시 배포해 주세요."
  }, 503);
}

export async function onRequestGet(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const name = cleanName(url.searchParams.get("name"));
  if (!name) return jsonOut({ ok: false, error: "nickname_required" }, 400);
  const storage = storageOf(env);
  if (!storage) return bindingMissing();
  try {
    const st = await loadState(env, name, storage);
    return jsonOut({ ok: true, name, state: publicState(st), storage });
  } catch (e) {
    return jsonOut({ ok: false, error: "storage_error", message: String(e && e.message || e) }, 500);
  }
}

export async function onRequestPost(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  let body = {};
  try { body = await request.json(); } catch (e) { body = {}; }
  const name = cleanName(url.searchParams.get("name") || (body && body.name) || "");
  if (!name) return jsonOut({ ok: false, error: "nickname_required" }, 400);
  const storage = storageOf(env);
  if (!storage) return bindingMissing();
  try {
    const prev = await loadState(env, name, storage);
    const { st, changed } = mergeState(name, prev, body);
    if (changed) await saveState(env, name, st, storage);
    return jsonOut({ ok: true, name, state: publicState(st), storage });
  } catch (e) {
    return jsonOut({ ok: false, error: "storage_error", message: String(e && e.message || e) }, 500);
  }
}
