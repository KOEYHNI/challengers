/* 정적 호스팅(GitHub Pages)용 넥슨 Open API 직접 조회 fallback + api/img 프록시 자동 해제
 *
 *  41차(2026-12-16 · P2-1):
 *   · IS_STATIC 은 **github.io 정적 호스팅에서만** 참이 돼요.
 *     .pages.dev 는 Cloudflare Pages Functions(/api/*)가 있으므로 프록시 해제·직접 조회를 하지 않는다
 *     (예전에는 .pages.dev 에서도 api/img 를 풀어 이중 요청·CORS 실패가 생겼어요).
 *   · CH5_STATIC_SPEC — 정적 모드에서도 /api/spec 과 **같은 스키마**를 만든다(장비 프리셋·어빌
 *     프리셋·유니온 점령·링크 프리셋·헥사 코어). 이것이 없으면 정적 배포에서 보스·해방 탭의
 *     환산·보스컷이 통째로 비었어요.
 */
(function (root) {
  var BASE = "https://open.api.nexon.com/maplestory/v1/";
  var host = "";
  try { host = String((location && location.hostname) || ""); } catch (e) { host = ""; }
  var IS_STATIC = /\.github\.io$/i.test(host);
  var GOAL = root.C5_GOAL || {};
  var MAINT = (GOAL.maintenance && GOAL.maintenance.codes && GOAL.maintenance.windows)
    ? GOAL.maintenance
    : {
      codes: ["OPENAPI00010", "OPENAPI00011"],
      windows: [{ date: "2026-12-17", from: "06:00", to: "13:00", label: "넥슨 오픈 API 점검 · 게임 정기점검(03:00~09:00)과 별개" }]
    };

  function unwrapProxyImg(img) {
    if (!img || !img.getAttribute) return;
    var src = img.getAttribute("src") || "";
    var idx = src.indexOf("api/img?url=");
    if (idx < 0) return;
    try {
      var raw = decodeURIComponent(src.slice(idx + 12));
      if (/^https?:\/\//i.test(raw)) img.setAttribute("src", raw);
    } catch (e) {}
  }

  function scanProxyImgs(node) {
    if (!IS_STATIC || !node || !node.querySelectorAll) return;
    if (node.tagName === "IMG") unwrapProxyImg(node);
    var imgs = node.querySelectorAll('img[src*="api/img?url="]');
    for (var i = 0; i < imgs.length; i++) unwrapProxyImg(imgs[i]);
  }

  if (IS_STATIC && typeof document !== "undefined" && typeof MutationObserver !== "undefined") {
    var startObs = function () {
      scanProxyImgs(document);
      var mo = new MutationObserver(function (muts) {
        for (var i = 0; i < muts.length; i++) {
          var m = muts[i];
          if (m.type === "attributes" && m.target && m.target.tagName === "IMG") unwrapProxyImg(m.target);
          else if (m.addedNodes) {
            for (var j = 0; j < m.addedNodes.length; j++) scanProxyImgs(m.addedNodes[j]);
          }
        }
      });
      mo.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ["src"] });
    };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", startObs);
    else startObs();
  }

  function num(v) {
    var n = Number(String(v == null ? "" : v).replace(/,/g, ""));
    return isFinite(n) ? n : 0;
  }
  /* 정적 호스팅에서 넥슨 호출이 끝없이 매달리지 않게 — 12초에 끊는다 */
  function timeoutSignal(ms) {
    try { if (typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function") return AbortSignal.timeout(ms); } catch (e) {}
    try {
      var ctl = new AbortController();
      setTimeout(function () { try { ctl.abort(); } catch (e2) {} }, ms);
      return ctl.signal;
    } catch (e) { return undefined; }
  }
  function intVal(v, d) {
    if (v == null) return d == null ? 0 : d;
    var s = String(v).replace(/,/g, "").trim();
    if (!s) return d == null ? 0 : d;
    var n = Number(s);
    return isFinite(n) ? Math.trunc(n) : (d == null ? 0 : d);
  }
  function obj(v) {
    return v && typeof v === "object" && Object.prototype.toString.call(v) !== "[object Array]" ? v : {};
  }
  function rows(v) {
    if (Object.prototype.toString.call(v) === "[object Array]") {
      var out = [];
      for (var i = 0; i < v.length; i++) {
        if (v[i] && typeof v[i] === "object" && Object.prototype.toString.call(v[i]) !== "[object Array]") out.push(v[i]);
      }
      return out;
    }
    if (v && typeof v === "object") return [v];
    return [];
  }

  function getJson(path, key) {
    return fetch(BASE + path, { headers: { "x-nxopen-api-key": key }, signal: timeoutSignal(12000) }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok) {
          var ej = (j && j.error && typeof j.error === "object") ? j.error : {};
          var err = new Error(ej.message || (j && j.message) || ("HTTP " + r.status));
          err.httpStatus = r.status;
          err.nexonCode = ej.name || (j && j.name) || "";
          throw err;
        }
        return j;
      });
    });
  }
  function safeJson(path, key) {
    return getJson(path, key).catch(function () { return {}; });
  }

  /* ── 점검 · 오류 분류 (app.py / 공식 응답코드 표 기준) ── */
  function isMaintError(code, status, message) {
    var c = String(code || "").toUpperCase();
    var m = String(message || "");
    return MAINT.codes.indexOf(c) >= 0 || status === 503 || /점검|maintenance|service\s*unavailable/i.test(m);
  }
  function currentMaintWindow() {
    var d = new Date(Date.now() + 9 * 60 * 60 * 1000);
    var iso = d.toISOString();
    var ymd = iso.slice(0, 10), hm = iso.slice(11, 16);
    var ws = MAINT.windows || [];
    for (var i = 0; i < ws.length; i++) {
      var w = ws[i];
      if (w.date === ymd && w.from <= hm && hm < w.to) return w;
    }
    return null;
  }
  function apiFailure(err, name) {
    var code = String((err && (err.nexonCode || err.code)) || "");
    var st = intVal(err && (err.httpStatus || err.status), 0);
    var msg = String((err && err.message) || "");
    var upper = code.toUpperCase();
    if (!st && !code) return null;
    if (upper === "OPENAPI00004" || upper === "OPENAPI00003") {
      return {
        ok: false, name: name, not_found: true, err_code: code, status: 404,
        error: "'" + name + "' 캐릭터를 찾지 못했어요. 닉네임을 확인해 주세요."
      };
    }
    if (isMaintError(code, st, msg)) {
      return {
        ok: false, name: name, maintenance: true, err_code: code, status: 503,
        window: currentMaintWindow(), windows: MAINT.windows,
        error: "넥슨 오픈 API 점검 중이에요. 수동입력으로 계속 볼 수 있어요."
      };
    }
    if (upper === "OPENAPI00005") {
      return {
        ok: false, name: name, maintenance: false, err_code: code, status: 400,
        error: "넥슨 API 키가 유효하지 않아요. 🔑 API에서 키를 확인해 주세요."
      };
    }
    if (upper === "OPENAPI00007") {
      return {
        ok: false, name: name, maintenance: false, err_code: code, status: 429,
        error: "넥슨 API 호출 한도가 초과됐어요. 잠시 뒤 다시 시도해 주세요."
      };
    }
    if (upper === "OPENAPI00009") {
      return {
        ok: false, name: name, maintenance: false, err_code: code, status: 400,
        error: "넥슨 데이터를 준비 중이에요. 잠시 뒤 다시 시도해 주세요."
      };
    }
    return {
      ok: false, name: name, maintenance: false, err_code: code, status: st || 502,
      error: "캐릭터 정보를 불러오지 못했어요. 잠시 뒤 다시 시도해 주세요."
    };
  }

  /* ── 스탯 · 심볼 ── */
  var STAT_KEEP = {
    "전투력": 1, "보스 몬스터 데미지": 1, "방어율 무시": 1, "크리티컬 확률": 1,
    "크리티컬 데미지": 1, "데미지": 1, "최종 데미지": 1, "공격력": 1
  };
  function parseStat(statObj) {
    var stats = {}, combat = 0;
    var stRows = rows(obj(statObj).final_stat);
    for (var i = 0; i < stRows.length; i++) {
      var st = stRows[i] || {};
      var nm = String(st.stat_name || "");
      if (!STAT_KEEP[nm]) continue;
      var raw = String(st.stat_value == null ? "0" : st.stat_value).replace(/,/g, "").replace(/%/g, "");
      var val = num(raw);
      if (nm === "전투력") combat = intVal(raw, 0);
      else stats[nm] = Math.round(val * 100) / 100;
    }
    return { stats: stats, combat: combat };
  }
  function parseSymbols(symObj) {
    var out = { arcane: [], authentic: [], grand: [], prime: [] };
    var sRows = rows(obj(symObj).symbol);
    for (var i = 0; i < sRows.length; i++) {
      var s = sRows[i] || {};
      var nm = String(s.symbol_name || "");
      var short = nm.indexOf(":") >= 0 ? nm.split(":").pop().trim() : nm;
      var rec = {
        name: short,
        level: intVal(s.symbol_level),
        icon: s.symbol_icon || "",
        growth: intVal(s.symbol_growth_count),
        need: intVal(s.symbol_require_growth_count),
        force: intVal(s.symbol_force)
      };
      /* 프라임 어센틱심볼(300+ 울티마 폴리스)은 '어센틱'이 들어가도 시즌 미션 합계와 다른 칸 */
      if (nm.indexOf("프라임") === 0 || nm.indexOf("프라임") >= 0) out.prime.push(rec);
      else if (nm.indexOf("그랜드") === 0 || nm.indexOf("그랜드") >= 0) out.grand.push(rec);
      else if (nm.indexOf("어센틱") === 0 || nm.indexOf("어센틱") >= 0) out.authentic.push(rec);
      else out.arcane.push(rec);
    }
    return out;
  }

  /* ── 보스 세팅 프리셋 채점 (app.py _compact 포팅) ── */
  var FARM_EQ_TXT = /메소\s*획득량|아이템\s*드롭률|경험치|일반\s*몬스터/;
  var OPT_KEYS = [
    "str", "dex", "int", "luk", "max_hp", "max_mp", "attack_power", "magic_power",
    "armor", "speed", "jump", "boss_damage", "ignore_monster_armor", "all_stat",
    "damage", "equipment_level_decrease"
  ];
  var POT_KEYS = ["p1", "p2", "p3", "q1", "q2", "q3"];
  var PL_RULES = [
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
    var out = {};
    if (!o || typeof o !== "object") return out;
    for (var i = 0; i < OPT_KEYS.length; i++) {
      var k = OPT_KEYS[i];
      var v = o[k];
      if (v == null || v === "" || v === "0" || v === 0) continue;
      var n = Math.trunc(Number(String(v).replace(/,/g, "")));
      if (isFinite(n)) out[k] = n;
    }
    return out;
  }
  function addOpts(a, b) {
    var out = {}, k;
    a = a || {}; b = b || {};
    for (k in a) if (Object.prototype.hasOwnProperty.call(a, k)) out[k] = a[k];
    for (k in b) if (Object.prototype.hasOwnProperty.call(b, k)) out[k] = (out[k] || 0) + b[k];
    return out;
  }
  function parseLine(s) {
    var t = String(s || "").trim();
    if (!t) return null;
    for (var i = 0; i < PL_RULES.length; i++) {
      var m = PL_RULES[i][1].exec(t);
      if (m) return [PL_RULES[i][0], num(m[m.length - 1])];
    }
    return null;
  }
  function potSum(it) {
    var o = { boss: 0, dmg: 0, atkPct: 0, atk: 0, ignore: 0, criDmg: 0, allPct: 0, mainPct: 0, mainFlat: 0, normal: 0 };
    for (var i = 0; i < POT_KEYS.length; i++) {
      var r = parseLine(it[POT_KEYS[i]]);
      if (r && Object.prototype.hasOwnProperty.call(o, r[0])) o[r[0]] += r[1];
    }
    return o;
  }
  function eqMetrics(items) {
    var m = { stat: 0, pct: 0, atk: 0, atkPct: 0, boss: 0, dmg: 0, cd: 0, ignore: 0 };
    for (var i = 0; i < (items || []).length; i++) {
      var it = items[i];
      if (!it || !it.slot || String(it.slot).indexOf("예비") === 0) continue;
      var t = it.total || {};
      var p = potSum(it);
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
  function farmItems(items) {
    var n = 0;
    for (var i = 0; i < (items || []).length; i++) {
      var it = items[i];
      if (!it) continue;
      for (var j = 0; j < POT_KEYS.length; j++) {
        var v = it[POT_KEYS[j]];
        if (v && FARM_EQ_TXT.test(String(v))) n++;
      }
    }
    return n;
  }
  function pickBoss(cands) {
    var best = null;
    for (var i = 0; i < (cands || []).length; i++) {
      var c = cands[i];
      if (!c) continue;
      if (!best) { best = c; continue; }
      if (c[1] < best[1]) best = c;
      else if (c[1] === best[1]) {
        if (c[2] > best[2] + 1e-9) best = c;
        else if (Math.abs(c[2] - best[2]) <= 1e-9) {
          var ce = c.length > 3 ? c[3] : 0;
          var be = best.length > 3 ? best[3] : 0;
          if (ce > be) best = c;
        }
      }
    }
    return best;
  }
  function slimItems(rawItems) {
    var out = [], rawRows = rows(rawItems);
    for (var i = 0; i < rawRows.length; i++) {
      var it = rawRows[i] || {};
      var baseObj = obj(it.item_base_option);
      var base = opt(baseObj);
      var add = opt(it.item_add_option);
      var etc = opt(it.item_etc_option);
      var sf = opt(it.item_starforce_option);
      var exc = opt(it.item_exceptional_option);
      var totalRaw = it.item_total_option;
      var tot;
      if (totalRaw && typeof totalRaw === "object" && Object.keys(totalRaw).length) {
        tot = opt(totalRaw);
      } else {
        tot = opt(addOpts(addOpts(addOpts(base, add), etc), addOpts(sf, exc)));
      }
      var lv = baseObj.base_equipment_level || it.item_level;
      var row = {
        slot: it.item_equipment_slot || it.item_equipment_part,
        name: it.item_name || "",
        lv: intVal(lv),
        star: intVal(it.starforce),
        pot: it.potential_option_grade || "",
        addpot: it.additional_potential_option_grade || "",
        total: tot
      };
      var srl = intVal(it.special_ring_level);
      if (srl) row.srl = srl;
      var lineKeys = [
        "potential_option_1", "potential_option_2", "potential_option_3",
        "additional_potential_option_1", "additional_potential_option_2", "additional_potential_option_3"
      ];
      for (var j = 0; j < lineKeys.length; j++) {
        var k = lineKeys[j], v = it[k];
        if (v) row[(k.indexOf("potential_option") === 0 ? "p" : "q") + k.slice(-1)] = v;
      }
      out.push(row);
    }
    return out;
  }
  /* v186 — item-equipment 응답의 title/title_preset1~3 → items 의 slot '칭호' 행
     · date_option_expire 우선, 없으면 date_expire (칭호 옵션 만료 일시)
     v215 — 2026-06-18(1.2.416) 패치: 1번 프리셋 칭호는 2·3번 프리셋에 별도 칭호가 없으면 자동 적용.
     title_presetN.title_name 이 비어 있고 N!=1 이면 title_preset1 을 쓴다. */
  function titleItem(eqRaw, presetNo) {
    var eq = obj(eqRaw), t = null;
    var isObj = function (v) { return v && typeof v === "object" && Object.prototype.toString.call(v) !== "[object Array]"; };
    var pick = function (nn) {
      var keys = ["title_preset" + nn, "title_preset_" + nn];
      for (var ki = 0; ki < keys.length; ki++) { var v = eq[keys[ki]]; if (isObj(v)) return v; }
      return null;
    };
    var hasPresetKeys = false;
    for (var hi = 1; hi <= 3; hi++) { if (pick(hi)) { hasPresetKeys = true; break; } }
    if (presetNo && hasPresetKeys) {
      var n = intVal(presetNo);
      if (n) {
        t = pick(n);
        if (!(t && String(t.title_name || "").trim()) && n !== 1) {
          var t1 = pick(1);
          if (t1 && String(t1.title_name || "").trim()) t = t1;
        }
      }
      if (!t) return null;
    } else {
      t = obj(eq.title);
    }
    var nm = String(t.title_name || "").trim();
    if (!nm) return null;
    var row = {
      slot: "칭호", name: nm, icon: t.title_icon || "",
      desc: String(t.title_description || "").replace(/\r/g, "").trim()
    };
    if (t.date_option_expire) row.date_option_expire = String(t.date_option_expire);
    if (t.date_expire) row.date_expire = String(t.date_expire);
    return row;
  }
  function pickBossEq(presets) {
    var cands = [];
    var nos = [];
    for (var key in presets) if (Object.prototype.hasOwnProperty.call(presets, key)) nos.push(Number(key));
    nos = nos.filter(function (n) { return isFinite(n); }).sort(function (a, b) { return a - b; });
    for (var i = 0; i < nos.length; i++) {
      var no = nos[i];
      var items = presets[String(no)] || presets[no];
      if (!items || !items.length) continue;
      cands.push([no, farmItems(items), eqScore(eqMetrics(items)), items.length]);
    }
    var best = pickBoss(cands);
    if (!best) return { no: 0, items: [], score: 0 };
    return { no: best[0], items: presets[String(best[0])] || presets[best[0]], score: best[2] };
  }
  function publicItems(slim) {
    var keep = ["slot", "name", "star", "pot", "addpot", "lv", "srl", "icon", "desc", "part",
      "base", "add", "etc", "sfopt", "total", "up", "upable", "resil", "cut", "gold",
      "p1", "p2", "p3", "q1", "q2", "q3", "exc", "soul",
      "date_option_expire", "date_expire"], out = [];
    for (var i = 0; i < (slim || []).length; i++) {
      var it = slim[i], row = {};
      for (var j = 0; j < keep.length; j++) {
        var k = keep[j], v = it[k];
        if (v != null && v !== "" && v !== 0) row[k] = v;
      }
      out.push(row);
    }
    return out;
  }

  /* ── 스케줄러 · 해방 상태 ── */
  var LIB_TRACES = {
    "스우": { normal: 10, hard: 50, extreme: 50 },
    "데미안": { normal: 10, hard: 50 },
    "루시드": { easy: 15, normal: 20, hard: 65 },
    "윌": { easy: 15, normal: 25, hard: 75 },
    "더스크": { normal: 20, chaos: 65 },
    "진 힐라": { normal: 45, hard: 90 },
    "듄켈": { normal: 25, hard: 75 },
    "검은 마법사": { hard: 600, extreme: 600 }
  };
  var LIB_ALIAS = { "진힐라": "진 힐라", "가디언 엔젤 슬라임": null };
  function flagTrue(v) {
    return v === true || String(v).toLowerCase() === "true";
  }
  function parseScheduler(sched) {
    var s = obj(sched);
    if (!s.character_name) return null;
    var cleared = [], registered = [], daily = [];
    var bRows = rows(s.boss_contents);
    for (var i = 0; i < bRows.length; i++) {
      var b = bRows[i], nm = String(b.content_name || "").trim();
      var diff = String(b.difficulty || "").trim().toLowerCase();
      if (!nm) continue;
      if (flagTrue(b.complete_flag)) {
        var rec = nm + "|" + diff;
        if (cleared.indexOf(rec) < 0) cleared.push(rec);
      }
    }
    var wRows = rows(s.weekly_contents);
    var guildSuro = null;
    for (var j = 0; j < wRows.length; j++) {
      var c = wRows[j], wn = String(c.content_name || "").trim();
      if (wn && flagTrue(c.registration_flag)) registered.push(wn);
      /* v237 — 이번 주 길드 지하 수로 완료 여부만(점수 now_count 는 응답에 담지 않음) · 항목 있을 때만(길드 있는 캐릭) */
      if (wn === "[길드] 지하 수로") guildSuro = { done: intVal(c.now_count) > 0 };
    }
    var dRows = rows(s.daily_contents);
    for (var k = 0; k < dRows.length; k++) {
      var dc = dRows[k];
      if (flagTrue(dc.registration_flag)) {
        var dn = String(dc.content_name || "").trim();
        if (dn) daily.push(dn);
      }
    }
    return {
      date: String(s.date || "").slice(0, 10),
      cleared: cleared,
      weekly_clears: intVal(s.weekly_boss_clear_count),
      weekly_limit: intVal(s.weekly_boss_clear_limit_count),
      registered_weekly: registered,
      registered_daily: daily,
      guild_suro: guildSuro
    };
  }
  function buildLiberation(other, items, scheduler) {
    var statRows = rows(obj(other).other_stat);
    /* v266 — other-stat 응답은 {other_stat_type, stat_info:[{stat_name, stat_value}]} 중첩 구조예요.
       «[제네시스 패스] 대적자의 힘» 은 other_stat_type(또는 stat_info[].stat_name)에 들어 있어요.
       (예전엔 행의 stat_name 만 봐서 항상 false — 제네시스 패스 자동 감지 누락) */
    var hasPass = false, passType = "";
    for (var i = 0; i < statRows.length; i++) {
      var sr = obj(statRows[i]);
      var typ = String(sr.other_stat_type || "").trim();
      var blob = typ + " " + String(sr.stat_name || "");
      var hit = (blob.indexOf("대적자의 힘") >= 0 || blob.indexOf("제네시스 패스") >= 0);
      if (!hit) {
        var sis = rows(sr.stat_info);
        for (var si = 0; si < sis.length; si++) {
          var sn = String(obj(sis[si]).stat_name || "");
          if (sn.indexOf("대적자의 힘") >= 0 || sn.indexOf("제네시스 패스") >= 0) { hit = true; break; }
        }
      }
      if (hit) { hasPass = true; passType = typ || "[제네시스 패스] 대적자의 힘"; break; }
    }
    var weapon = "", sealed = null, done = false;
    var itRows = rows(items);
    for (var j = 0; j < itRows.length; j++) {
      var it = itRows[j], nm = it.name || "";
      if (nm.indexOf("제네시스") >= 0) {
        weapon = nm;
        var pot = it.pot || "";
        sealed = !pot;
        done = !!pot;
        break;
      }
    }
    var mult = hasPass ? 3 : 1;
    var cleared = [], auto = 0;
    if (scheduler) {
      var cl = scheduler.cleared || [];
      for (var k = 0; k < cl.length; k++) {
        var parts = String(cl[k]).split("|");
        if (parts.length < 2) continue;
        var bnm = parts[0], diff = parts.slice(1).join("|");
        bnm = Object.prototype.hasOwnProperty.call(LIB_ALIAS, bnm) ? LIB_ALIAS[bnm] : bnm;
        var tbl = bnm ? LIB_TRACES[bnm] : null;
        if (!tbl) continue;
        var base = tbl[diff];
        if (base == null) continue;
        var got = base * mult;
        auto += got;
        cleared.push([bnm, diff, got]);
      }
    }
    return {
      pass: hasPass,
      pass_src: statRows.length ? "other-stat" : "none",
      pass_type: passType,
      weapon: weapon,
      sealed: sealed,
      done: done,
      auto_traces: auto,
      auto_basis: "이번 주 격파 × 1인 가정" + (hasPass ? " × 패스 3배" : ""),
      cleared: cleared
    };
  }

  /* ── 스킬 아이콘 · 헥사 · 어빌리티 · 보약 ── */
  function addSkillRows(src, map, list) {
    var skRows = rows(obj(src).character_skill);
    for (var i = 0; i < skRows.length; i++) {
      var s = skRows[i];
      var sn = String(s.skill_name || "").trim();
      var si = String(s.skill_icon || "").trim();
      if (sn && si && !map[sn]) map[sn] = si;
      if (list && sn) list.push({ name: sn, level: intVal(s.skill_level), icon: si });
    }
  }
  function findCoreIcon(c, skillIcons) {
    var cn = String(c.hexa_core_name || "").trim();
    if (Object.prototype.hasOwnProperty.call(skillIcons, cn)) return skillIcons[cn];
    var lsRows = rows(c.linked_skill);
    for (var i = 0; i < lsRows.length; i++) {
      var lid = String(lsRows[i].hexa_skill_id || "").trim();
      if (lid && Object.prototype.hasOwnProperty.call(skillIcons, lid)) return skillIcons[lid];
    }
    var parts = cn.split(/[\/,]/), clean = [];
    for (var j = 0; j < parts.length; j++) {
      var p = parts[j].trim();
      if (p) clean.push(p);
    }
    for (var k = 0; k < clean.length; k++) {
      var pp = clean[k];
      if (Object.prototype.hasOwnProperty.call(skillIcons, pp)) return skillIcons[pp];
      if (Object.prototype.hasOwnProperty.call(skillIcons, pp + " VI")) return skillIcons[pp + " VI"];
    }
    for (var sn in skillIcons) {
      if (!Object.prototype.hasOwnProperty.call(skillIcons, sn)) continue;
      if (cn && (cn.indexOf(sn) >= 0 || sn.indexOf(cn) >= 0)) return skillIcons[sn];
    }
    return "";
  }
  var DRINK_RX = /드링크|보약|특제\s*(?:음료|드링크)|영약/;
  function parseDrink(skill0) {
    var out = { found: false, name: "", level: 0, max_level: 6, effect: "", lines: [] };
    var found = [], skRows = rows(obj(skill0).character_skill);
    for (var i = 0; i < skRows.length; i++) {
      var sk = skRows[i], nm = String(sk.skill_name || "").trim();
      if (!nm || !DRINK_RX.test(nm)) continue;
      var effect = String(sk.skill_effect || "").replace(/[\r\n]+/g, " · ").replace(/^[ ·]+|[ ·]+$/g, "");
      found.push({ name: nm, level: intVal(sk.skill_level), effect: effect });
    }
    if (!found.length) return out;
    var top = found[0];
    for (var j = 0; j < found.length; j++) if (found[j].level > top.level) top = found[j];
    return { found: true, name: top.name, level: top.level, max_level: 6, effect: top.effect, lines: found };
  }

  function buildPayload(name, basicIn, stat, equip, sym, sched, other, hexa, ab, lk, skill0, skill4, skillHa, skill5, skill6) {
    var basic = obj(basicIn);
    var eqRaw = obj(equip), presets = {}, no;
    for (no = 1; no <= 3; no++) {
      var raw = eqRaw["item_equipment_preset_" + no] || [];
      var has = Object.prototype.toString.call(raw) === "[object Array]"
        ? raw.length > 0
        : (raw && typeof raw === "object" && Object.keys(raw).length > 0);
      if (has) presets[no] = slimItems(raw);
    }
    var equippedNo = intVal(eqRaw.preset_no, 1);
    var picked = pickBossEq(presets);
    var fallback = false, pItems = picked.items, pScore = picked.score;
    if (!picked.no) {
      fallback = true;
      pItems = slimItems(eqRaw.item_equipment || []);
      pScore = pItems.length ? eqScore(eqMetrics(pItems)) : 0;
    }
    /* v186 — 칭호 행(만료 일시 포함)을 기본 items 와 프리셋마다 붙인다 */
    function extrasFor(no) {
      var ex = [], tt = null;
      try { tt = titleItem(eqRaw, no); } catch (eT) { tt = null; }
      if (tt) ex.push(tt);
      return ex;
    }
    var items = publicItems(pItems.concat(extrasFor(picked.no || null)));
    var available = [];
    for (var pk in presets) if (Object.prototype.hasOwnProperty.call(presets, pk)) available.push(Number(pk));
    available.sort(function (a, b) { return a - b; });
    var presetsOut = {};
    for (var ai = 0; ai < available.length; ai++) {
      var pno = available[ai], pl = presets[pno] || presets[String(pno)] || [];
      if (pl.length) presetsOut[String(pno)] = publicItems(pl.concat(extrasFor(pno)));
    }

    var statsOut = parseStat(stat);
    var skillIcons = {};
    addSkillRows(skill4, skillIcons, null);
    addSkillRows(skillHa, skillIcons, null);
    var skills5 = [];
    addSkillRows(skill5, skillIcons, skills5);
    var skills6 = [];
    addSkillRows(skill6, skillIcons, skills6);
    var lkD = obj(lk), lkKeys = ["character_link_skill", "character_owned_link_skill"];
    for (var lki = 0; lki < lkKeys.length; lki++) {
      var lkRows = rows(lkD[lkKeys[lki]]);
      for (var lj = 0; lj < lkRows.length; lj++) {
        var ls = lkRows[lj];
        var lsn = String(ls.skill_name || "").trim();
        var lsi = String(ls.skill_icon || "").trim();
        if (lsn && lsi && !skillIcons[lsn]) skillIcons[lsn] = lsi;
      }
    }

    var cores = rows(obj(hexa).character_hexa_core_equipment);
    var hexaList = [], totalLv = 0;
    for (var ci = 0; ci < cores.length; ci++) {
      var c = cores[ci];
      var cn = String(c.hexa_core_name || "").trim();
      var ic = findCoreIcon(c, skillIcons);
      if (cn && ic && !skillIcons[cn]) skillIcons[cn] = ic;
      var lv = intVal(c.hexa_core_level);
      totalLv += lv;
      hexaList.push({ name: cn, level: lv, type: c.hexa_core_type || "", icon: ic });
    }

    var abD = obj(ab), abList = [], abRows = rows(abD.ability_info);
    for (var ai = 0; ai < abRows.length; ai++) {
      if (abRows[ai].ability_value) abList.push(abRows[ai].ability_value);
    }

    var scheduler = parseScheduler(sched);
    var liberation = buildLiberation(other, items, scheduler);
    var drink = parseDrink(skill0);

    return {
      ok: true,
      source: "static-nexon",
      name: basic.character_name || name,
      world: basic.world_name || "",
      job: basic.character_class || "",
      level: intVal(basic.character_level),
      exp: num(String(basic.character_exp_rate == null ? "0" : basic.character_exp_rate).replace(/,/g, "")),
      image: basic.character_image || "",
      guild: basic.character_guild_name || "",
      combat: statsOut.combat,
      combat_basis: "equipped",
      stats: statsOut.stats,
      preset: {
        no: picked.no,
        available: available,
        farm_lines: farmItems(pItems),
        items: items.length,
        score: Math.round(pScore * 10) / 10,
        equipped_no: equippedNo,
        fallback: fallback
      },
      items: items,
      presets: presetsOut,
      symbols: parseSymbols(sym),
      hexa: { cores: cores.length, level_sum: totalLv, list: hexaList },
      ability: { grade: abD.ability_grade || "", lines: abList },
      scheduler: scheduler,
      liberation: liberation,
      drink: drink,
      skill_icons: skillIcons,
      skills5: skills5,
      skills6: skills6,
      date: String(basic.date || "").slice(0, 10)
    };
  }

  /* ═══════════════════════════════════════════════════════════════
   * 정적 모드 환산 페이로드 (41차)
   *   /api/spec(functions/api/spec.js · app.py _spec_payload)와 **같은 스키마**로 만들어요.
   *   core.js spec() 이 읽는 필드만: basic · stat.final_stat · equip(presets) ·
   *   ability(프리셋) · union_raider(점령 행) · links(프리셋) · hexa(코어 level)
   * ═══════════════════════════════════════════════════════════════ */
  function specAbility(list) {
    var out = [], arr = Object.prototype.toString.call(list) === "[object Array]" ? list : [];
    for (var i = 0; i < arr.length; i++) {
      var a = arr[i] || {};
      if (!a.ability_value) continue;
      out.push({ ability_grade: a.ability_grade || "", ability_value: a.ability_value });
    }
    return out;
  }
  function specLinks(list) {
    var out = [], arr = Object.prototype.toString.call(list) === "[object Array]" ? list : [];
    for (var i = 0; i < arr.length; i++) {
      var sk = arr[i] || {};
      var nm = String(sk.skill_name || "").trim();
      if (!nm) continue;
      out.push([nm, intVal(sk.skill_level), sk.skill_effect || ""]);
    }
    return out;
  }
  function specList(v) {
    var out = [], arr = Object.prototype.toString.call(v) === "[object Array]" ? v : [];
    for (var i = 0; i < arr.length; i++) if (arr[i]) out.push(String(arr[i]));
    return out;
  }
  function specUnionRows(raw) {
    raw = obj(raw);
    var by = {}, i, row, lst, arr;
    var p = raw.union_state_stat_preset;
    if (Object.prototype.toString.call(p) === "[object Array]") {
      for (i = 0; i < p.length; i++) {
        row = p[i];
        if (!row) continue;
        var idx = i + 1, no2 = idx;
        if (Object.prototype.toString.call(row) === "[object Array]") lst = row;
        else if (typeof row === "object") {
          no2 = intVal(row.preset_no, idx) || idx;
          lst = row.union_state_stat || row.union_raider_stat || [];
        } else continue;
        arr = specList(lst);
        if (arr.length) by[no2] = arr;
      }
    }
    var keys = [];
    for (var k in by) if (Object.prototype.hasOwnProperty.call(by, k)) keys.push(Number(k));
    if (!keys.length) {
      for (i = 1; i <= 5; i++) {
        row = raw["union_raider_preset_" + i];
        if (row && typeof row === "object") {
          arr = specList(row.union_raider_stat || row.union_state_stat || []);
          if (arr.length) by[i] = arr;
        }
      }
      keys = [];
      for (var k2 in by) if (Object.prototype.hasOwnProperty.call(by, k2)) keys.push(Number(k2));
    }
    if (!keys.length) {
      var cur0 = specList(raw.union_state_stat);
      return cur0.length ? [cur0] : [];
    }
    var top = Math.min(20, Math.max.apply(null, keys));
    var out = [], last = [];
    for (i = 1; i <= top; i++) {
      var cur = by[i] || last;
      last = cur;
      out.push(cur);
    }
    return out;
  }
  function sameList(a, b) {
    if (!a || !b || a.length !== b.length) return false;
    for (var i = 0; i < a.length; i++) if (JSON.stringify(a[i]) !== JSON.stringify(b[i])) return false;
    return true;
  }

  function buildSpecPayload(name, data) {
    var basic = obj(data.basic);
    var eqRaw = obj(data.equip), presets = {}, no;
    for (no = 1; no <= 3; no++) {
      var raw = eqRaw["item_equipment_preset_" + no] || [];
      var has = Object.prototype.toString.call(raw) === "[object Array]"
        ? raw.length > 0
        : (raw && typeof raw === "object" && Object.keys(raw).length > 0);
      if (has) presets[String(no)] = slimItems(raw);
    }
    var equippedNo = intVal(eqRaw.preset_no, 1) || 1;
    var available = [];
    for (var pk in presets) if (Object.prototype.hasOwnProperty.call(presets, pk)) available.push(Number(pk));
    available.sort(function (a, b) { return a - b; });
    if (!available.length) available = [equippedNo];
    var picked = pickBossEq(presets);

    var abRaw = obj(data.ability);
    var ability = { grade: abRaw.ability_grade || "" };
    for (no = 1; no <= 3; no++) {
      var abL = specAbility(obj(abRaw["ability_preset_" + no]).ability_info);
      if (abL.length) ability["ability_preset_" + no] = { ability_info: abL };
    }
    var abCur = specAbility(abRaw.ability_info);
    var abNo = intVal(abRaw.preset_no, 1) || 1;
    ability.no = abNo;
    ability.equipped_no = abNo;
    ability.ability_info = abCur;

    var urRaw = obj(data.union);
    var urRows = specUnionRows(urRaw);
    var urCur = specList(urRaw.union_state_stat);
    var urNo = Math.min(Math.max(1, intVal(urRaw.use_preset_no, 1) || 1), Math.max(1, urRows.length));
    if (!urRows.length && urCur.length) urRows = [urCur];

    var lkRaw = obj(data.link), links = {};
    for (no = 1; no <= 3; no++) {
      var lkL = specLinks(lkRaw["character_link_skill_preset_" + no]);
      if (lkL.length) links["preset_" + no] = lkL;
    }
    var lkCur = specLinks(lkRaw.character_link_skill), lkEq = 0;
    for (no = 1; no <= 3; no++) {
      if (links["preset_" + no] && sameList(links["preset_" + no], lkCur)) { lkEq = no; break; }
    }
    links.active = lkCur;
    links.equipped_no = lkEq;
    /* v262 — 캐릭터 고유 링크스킬(character_owned_link_skill) — 링크 최적화 추천에서 자기 직업 링크 제외용 */
    links.owned = specLinks(lkRaw.character_owned_link_skill);

    var cores = [], hexaRows = rows(obj(data.hexa).character_hexa_core_equipment);
    for (var ci = 0; ci < hexaRows.length; ci++) {
      var c = hexaRows[ci];
      var cn = String(c.hexa_core_name || "").trim();
      if (!cn) continue;
      cores.push({ name: cn, lv: intVal(c.hexa_core_level), type: c.hexa_core_type || "" });
    }

    var statRows = rows(obj(data.stat).final_stat), finalStat = [];
    for (var si = 0; si < statRows.length; si++) {
      finalStat.push({ stat_name: statRows[si].stat_name, stat_value: statRows[si].stat_value });
    }

    return {
      ok: true,
      source: "static-nexon",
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
        boss_preset_no: picked.no || 0,
        item_equipment: slimItems(eqRaw.item_equipment || []),
        presets: presets
      },
      ability: ability,
      union_raider: {
        use_preset_no: urNo,
        equipped_no: urNo,
        union_state_stat: urCur,
        union_state_stat_preset: urRows,
        union_raider_stat: specList(urRaw.union_raider_stat)
      },
      links: links,
      hexa: { character_hexa_core_equipment: cores }
    };
  }

  root.CH5_STATIC_SPEC = function (name, key) {
    if (!key) return Promise.reject(new Error("NO_KEY"));
    return getJson("id?character_name=" + encodeURIComponent(name), key).then(function (idRes) {
      var ocid = idRes && idRes.ocid;
      if (!ocid) {
        return {
          ok: false, name: name, not_found: true, err_code: "OPENAPI00004", status: 404,
          error: "'" + name + "' 캐릭터를 찾지 못했어요. 닉네임을 확인해 주세요."
        };
      }
      var q = "?ocid=" + encodeURIComponent(ocid);
      return Promise.all([
        getJson("character/basic" + q, key),
        safeJson("character/stat" + q, key),
        safeJson("character/item-equipment" + q, key),
        safeJson("character/ability" + q, key),
        safeJson("character/hexamatrix" + q, key),
        safeJson("character/link-skill" + q, key),
        safeJson("user/union-raider" + q, key)
      ]).then(function (r) {
        return buildSpecPayload(name, {
          basic: r[0] || {}, stat: r[1] || {}, equip: r[2] || {}, ability: r[3] || {},
          hexa: r[4] || {}, link: r[5] || {}, union: r[6] || {}
        });
      });
    }).catch(function (err) {
      var payload = apiFailure(err, name);
      if (payload) return payload;
      throw err;
    });
  };

  root.CH5_STATIC_CHAR = function (name, key) {
    if (!key) return Promise.reject(new Error("NO_KEY"));
    return getJson("id?character_name=" + encodeURIComponent(name), key).then(function (idRes) {
      var ocid = idRes && idRes.ocid;
      if (!ocid) {
        return {
          ok: false, name: name, not_found: true, err_code: "OPENAPI00004", status: 404,
          error: "'" + name + "' 캐릭터를 찾지 못했어요. 닉네임을 확인해 주세요."
        };
      }
      var q = "?ocid=" + encodeURIComponent(ocid);
      return Promise.all([
        getJson("character/basic" + q, key),
        safeJson("character/stat" + q, key),
        safeJson("character/item-equipment" + q, key),
        safeJson("character/symbol-equipment" + q, key),
        safeJson("character/hexamatrix" + q, key),
        safeJson("character/ability" + q, key),
        safeJson("character/link-skill" + q, key),
        safeJson("character/skill" + q + "&character_skill_grade=0", key),
        safeJson("character/skill" + q + "&character_skill_grade=4", key),
        safeJson("character/skill" + q + "&character_skill_grade=hyperactive", key),
        safeJson("character/skill" + q + "&character_skill_grade=5", key),
        safeJson("character/skill" + q + "&character_skill_grade=6", key),
        safeJson("scheduler/character-state?ocid=" + encodeURIComponent(ocid), key),
        safeJson("character/other-stat" + q, key)
      ]).then(function (res) {
        var basic = res[0] || {}, stat = res[1] || {}, equip = res[2] || {}, sym = res[3] || {};
        var hexa = res[4] || {}, ab = res[5] || {}, lk = res[6] || {};
        var sk0 = res[7] || {}, sk4 = res[8] || {}, skHa = res[9] || {};
        var sk5 = res[10] || {}, sk6 = res[11] || {};
        var sched = res[12] || {}, other = res[13] || {};
        return buildPayload(name, basic, stat, equip, sym, sched, other, hexa, ab, lk, sk0, sk4, skHa, sk5, sk6);
      });
    }).catch(function (err) {
      var payload = apiFailure(err, name);
      if (payload) return payload;
      throw err;
    });
  };
})(typeof window !== "undefined" ? window : globalThis);
