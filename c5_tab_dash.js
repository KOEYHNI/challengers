/*!
 * c5_tab_dash.js — 「챌섭 시즌5 로드맵 & 보상」 미니앱 · 1번 탭(📋 현황판) 렌더 모듈
 * mini-apps/challengers-s5-guide/  ·  2026-12-16 (Asia/Seoul)  ·  v1.1.0
 *
 *  window.C5_TAB_DASH = { version, render(ctx), html(ctx), ensureStyle() }
 *
 *  render(ctx) 는 현황판 한 탭의 HTML 문자열을 돌려줘요. ctx 로 index.html 의
 *  전역 헬퍼를 받는다(없어도 동작하도록 전부 폴백을 둬요).
 *    ctx = { D(), CH5, state, esc, fmt, comma, questDone(id), C5_ICONS, C5_CALC, C5_HERO,
 *            ids: [] }        // 선택 — index.html 의 IDS 배열(상단 체크 집계)
 *    (qrow·sec 는 받아도 되고 안 받아도 된다 — 탭 안에서는 자체 마크업을 써요)
 *
 *  구성(위에서부터)
 *   1. 캐릭터 카드 — 조회 전: 실루엣 + 레벨/전투력 빈칸 + 11티어 뱃지 (본캐 자동 로드 없음)
 *                    조회 후: 132px 정사각 · 1.9배 캐릭터 이미지 + 레벨·직업·보스 세팅·전투력
 *                              + 이미지 아래 티어 11단계 뱃지(달성 흐림 / 현재 강조)
 *                    수동입력만 한 상태(d.manualOnly): 레벨 칩 + "수동 레벨" · 장비 판정 대신 안내문
 *   2. 내 현황 — 두 장을 같은 비중으로 나란히(.c5d-duo)
 *      · 챌린저스 티어 현황: 현재 티어·포인트 / 150,000·다음 티어·힐데 게이트
 *      · 제네시스 해방 현황: 상태(미해방·봉인·해방 완료) + 흔적 0~6,500 게이지
 *        (단계 컷라인 · 진행률 %) + 패스 3배 배지 + 이번 주 자동 흔적/주간 예정
 *        + 예상 해방일 + 군단장 8종(스우·데미안·루시드·윌·더스크·진 힐라·듄켈·검은 마법사)
 *        보스 초상화 칩 — 아이콘은 C5_ICONS
 *      · 그 아래 심볼(아케인/어센틱) · 이번 주 보스(weekly_clears / 12)
 *   3. 시점별 지금 할 일 — v255 화면 출력 제거 (STEPS 데이터는 오늘 챙길 일 코멘트용으로 유지)
 *   4. ⚔️ 히어로(2026) 세팅 — window.C5_HERO (하이퍼·어빌·5차 코강·6차+원본표·링크 12/12·시퀀스·극딜 순서)
 *
 *  테마: 검빨(검정 + #ef4444 계열) 다크. 주황색 계열은 쓰지 않아요.
 *  아이콘: 티어·보스·심볼·보상 이미지는 window.C5_ICONS(data URI)만 사용해요.
 */
(function (root) {
  "use strict";

  var VERSION = "1.3.0";           /* 34차: 상단 수동입력 레벨(manualOnly) 캐릭터 카드 표시 */
  var STYLE_ID = "c5d-style";
  var CK_PREFIX = "ch5_ck_";          /* index.html 과 같은 체크 키 접두사 */
  var MAX_POINT = 150000;             /* 챌린저 티어 = 게이지 끝 */
  var NO_AUTOLOAD_NOTE = "지난번에 등록한 캐릭터로 시작해요. 다른 캐릭터는 닉네임을 다시 넣어 주세요.";
  var DIFF_KR = { easy: "이지", normal: "노멀", hard: "하드", chaos: "카오스", extreme: "익스트림" };

  /* ── 0. 작은 유틸 ─────────────────────────────────────────────────────── */
  function esc(s) {
    return String(s === null || s === undefined ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
  function num(v) { var n = Number(v); return isFinite(n) ? n : 0; }
  /* 54차 (v134) — 점수 문자열 파서: 쉼표·공백을 걷고 부호를 읽어요.
     · Number("50,000") = NaN → 0 이라, 쉼표로 넣은 점수가 «0점»으로 저장되던 자리.
     · 숫자가 아니면 NaN 을 돌려 저장을 막는다(조용한 0 저장 금지). */
  function pointNum(v) {
    if (typeof v === "number") return isFinite(v) ? v : NaN;
    var s = String(v == null ? "" : v).replace(/[\s\u00a0,]/g, "");
    if (!/^[+-]?[0-9]+$/.test(s)) return NaN;
    var n = parseInt(s, 10);
    return isFinite(n) ? n : NaN;
  }
  function comma(n) {
    return String(Math.round(num(n))).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }
  function pct(cur, max) {
    if (!max) return 0;
    var p = (num(cur) / num(max)) * 100;
    return Math.max(0, Math.min(100, Math.round(p * 10) / 10));
  }
  function pad2(n) { return n < 10 ? "0" + n : String(n); }
  function ymd(d) { return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()); }
  function today() { var n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); }
  function dateAt(y, m, d) { return new Date(y, m - 1, d); }
  function addDays(d, n) { var x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() + n); return x; }
  function dayName(d) { return ["일", "월", "화", "수", "목", "금", "토"][d.getDay()]; }
  function dateLabel(d) { return d.getFullYear() + "년 " + (d.getMonth() + 1) + "월 " + d.getDate() + "일(" + dayName(d) + ")"; }
  function fixExp(v) {
    var n = num(v);
    if (!n) return "0";
    var s = (Math.round(n * 100) / 100).toFixed(2).replace(/\.00$/, "").replace(/(\.\d)0$/, "$1");
    return s;
  }
  /* 데이터 기준일 "2026-12-17" → "12/17" (없거나 형식이 다르면 빈 문자열) */
  function shortDate(s) {
    var m = String(s || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
    return m ? (Number(m[2]) + "/" + Number(m[3])) : "";
  }
  function fmtBig(n) {
    n = num(n);
    if (n >= 100000000) {
      var e = Math.floor(n / 100000000), m = Math.floor((n % 100000000) / 10000);
      return e + "억" + (m ? " " + m + "만" : "");
    }
    if (n >= 10000) return Math.floor(n / 10000) + "만";
    return comma(n);
  }
  /* v175 — 메소 금액 짧게: 937,870,000 → 9.4억 · 200,000,000 → 2억 */
  function mesoShort(v) {
    v = num(v);
    if (v >= 100000000) return (Math.round(v / 10000000) / 10) + "억";
    if (v >= 10000) return comma(Math.round(v / 10000)) + "만";
    return comma(v);
  }
  function lsGet(k) { try { return root.localStorage ? root.localStorage.getItem(k) : null; } catch (e) { return null; } }
  function lsJSON(k) { try { var s = lsGet(k); return s ? JSON.parse(s) : null; } catch (e) { return null; } }
  function lsSet(k, v) { try { if (root.localStorage) root.localStorage.setItem(k, String(v)); } catch (e) {} }
  function lsDel(k) { try { if (root.localStorage) root.localStorage.removeItem(k); } catch (e) {} }
  function safe(fn, alt) { try { return fn(); } catch (e) { return alt === undefined ? "" : alt; } }

  /* ══════════════════════════════════════════════════════════════════
   * 수동 보정 — 내 실제 티어 / 내 점수 직접 입력 (#82512·#82522·#82533·#82544·#82553)
   *   · api 에는 챌섭 티어가 따로 없어 계산값이 실제와 다를 수 있다
   *   · 점수를 직접 넣을 때는 **그 시점 스냅샷**(레벨 점수 · 보스별 점수)을 같이 저장하고,
   *     이후에는 "기준 점수 + 레벨 증가분 + 새로 깬 보스/난이도 상승분"만 더해요.
   *     입력 시점에 이미 깨져 있던 보스는 savedBossMap 에 들어 있어 중복 합산되지 않아요.
   * ══════════════════════════════════════════════════════════════════ */
  var KEY_TIER_MAN = "ch5_tier_man";        /* v151 — 예전 버전이 남긴 티어 고정값 정리용 키(읽지 않음) */
  var KEY_POINT_MAN = "ch5_point_man";      /* {pt, lvPt, bossMap:{id:{diff,pt}}, at, name} */
  /* 57차 (v138 P0) — 마지막 «자동 전환(해제)» 기록.
     · 한 번의 탭이 두 번 전달되거나(iOS 고스트 클릭·이중 리스너), 해제 직후 화면이 다시 그려지며
       같은 티어 값이 한 번 더 들어오면 «고정 → 해제 → 다시 고정»이 되어
       '자동'을 눌렀는데 0점인데도 «브론즈 고정»으로 저장되던 경로가 있었어요.
     · 해제한 티어가 곧바로(1.2초 안) 다시 들어오면 «같은 탭의 중복 전달»로 보고 무시해요. */
  var TIER_MAN_REL = { n: 0, at: 0 };
  var TIER_MAN_REL_MS = 1200;

  /* 64차 (v151) — 티어 사다리 아이콘을 눌러 수동 티어를 고정하던 기능을 없앴어요(사용자 지시 «저거 눌러서 활성화하게하지말고»).
     · 현재 티어는 항상 계산 점수(레벨 점수 + 클리어 보스 입력) 기준이에요 (v193 — 주간 성장 미션은 포인트 0점).
     · 예전 버전이 남긴 티어 고정값(ch5_tier_man)은 읽지 않고 이 기기에서 지워요. */
  var TIER_MAN_PURGED = false;
  function tierManualNo(curName) { return 0; }
  function tierManPurge() {
    try { dvDel(KEY_TIER_MAN); } catch (e) {}
    try { lsDel(KEY_TIER_MAN); } catch (e2) {}
  }
  /* «자동»·«수동 ✕»·0·빈 값 → 0(해제). 숫자(1~11)만 티어 번호로 봐요.
     (예전에는 'auto'·공백 같은 값이 parseInt 로 흘러 NaN→해제가 됐지만, 0 과 섞여
      «해제»와 «브론즈(1)»가 같은 값으로 읽히는 자리가 있었어요) */
  function tierArgN(n) {
    if (n === null || n === undefined) return 0;
    var s = String(n).replace(/\s+/g, "");
    if (!s || /^(auto|자동|자동으로|해제|none|null|undefined)$/i.test(s)) return 0;
    var v = parseInt(s.replace(/[^0-9]/g, ""), 10);
    if (!isFinite(v) || !(v >= 1 && v <= TIERS.length)) return 0;
    return v;
  }
  /* 고정값 완전 해제 — 이 기기(쿠키·IndexedDB·메모리 캐시) + 예전 버전이 남긴 공용 localStorage
     · relN = 이번에 «해제된» 티어 번호. 같은 번호가 곧바로 다시 들어오면 중복 전달로 봐요. */
  function tierManClear(relN) {
    dvDel(KEY_TIER_MAN);
    try { lsDel(KEY_TIER_MAN); } catch (e) {}
    TIER_MAN_REL = { n: num(relN) || 0, at: Date.now() };
  }
  function pointManualInfo(curName) {
    var raw = dvGet(KEY_POINT_MAN), o = null;
    try { o = raw ? JSON.parse(raw) : null; } catch (e) { o = null; }
    if (!o || typeof o.pt !== "number" || !isFinite(o.pt)) return null;
    if (o.name && curName && String(o.name) !== String(curName)) return null;   /* 캐릭터가 바뀌면 섞지 않는다 */
    return o;
  }
  /* 63차 (v148) — «내 점수» 직접 입력 폐지(사용자 지시 «수동입력버튼을 보스찍는거로하자 점수빼고»).
     · 예전 버전이 남긴 저장값(ch5_point_man)은 더 이상 점수에 쓰지 않아요.
     · applyPointManual 로 같은 세션에서 명시 호출한 경우만(옛 회귀 테스트 호환) 스냅샷 계산을 써요. */
  var POINT_MAN_ACTIVE = false;
  function pointManualActive() { return POINT_MAN_ACTIVE; }

  /* ══════════════════════════════════════════════════════════════════
   * 63차 (v148) — 클리어 보스 입력 (수동 보스 미션 · 캐릭터별 «실제 클리어 기록»)
   *   · 티어·계산 탭 계산기(c5c_cw_v1 · 목표 보스 미션)와 저장 키·상태가 완전히 분리돼요.
   *   · 계산기 «목표 보스 미션»의 기본값(초기 체크)으로만 들어가요 — 단방향(계산기에서 만져도 이 값은 그대로).
   *   · 저장 키 ch5_boss_sel 은 PC_KEYS 로 캐릭터별로 격리돼요(쿠키 + IndexedDB 백업).
   * ══════════════════════════════════════════════════════════════════ */
  var KEY_BOSS_SEL = "ch5_boss_sel";
  function bossListOf(CALC) {
    var C = CALC || null;
    if (!C) { try { C = root.C5_CALC || null; } catch (e) { C = null; } }
    return (C && C.challengers && Array.isArray(C.challengers.BOSSES)) ? C.challengers.BOSSES : [];
  }
  function bossDiffIdx(list, id, diff) {
    for (var i = 0; i < list.length; i++) {
      if (list[i].id !== id) continue;
      var ds = list[i].diffs || [];
      for (var j = 0; j < ds.length; j++) if (ds[j][0] === diff) return j;
      return -1;
    }
    return -1;
  }
  function bossSelManualInfo(curName) {
    var raw = dvGet(KEY_BOSS_SEL), o = null;
    try { o = raw ? JSON.parse(raw) : null; } catch (e) { o = null; }
    if (!o || typeof o !== "object") return null;
    if (o.name && curName && String(o.name) !== String(curName)) return null;
    var b = (o.bosses && typeof o.bosses === "object") ? o.bosses : null;
    if (!b) return null;
    return { bosses: b, at: String(o.at || ""), name: String(o.name || "") };
  }
  function bossExistsIn(list, id) {
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return true;
    return false;
  }
  /* v149 — 저장된 수동 선택 원본(미격파 표시 "" 포함). API 기록 위에 사용자가 직접 건드린 값만 남아요. */
  function bossSelOverrides(curName, CALC) {
    var info = bossSelManualInfo(curName);
    var out = {}, list = bossListOf(CALC), k, d;
    if (!info) return out;
    for (k in info.bosses) {
      if (!Object.prototype.hasOwnProperty.call(info.bosses, k)) continue;
      if (list.length && !bossExistsIn(list, k)) continue;
      d = String(info.bosses[k] || "");
      if (d && list.length && bossDiffIdx(list, k, d) < 0) continue;
      out[k] = d;
    }
    return out;
  }
  function bossSelManual(curName, CALC) {
    var raw = bossSelOverrides(curName, CALC), out = {}, k;
    for (k in raw) {
      if (!Object.prototype.hasOwnProperty.call(raw, k)) continue;
      if (!raw[k]) continue;
      out[k] = raw[k];
    }
    return out;
  }
  function bossSelManualSet(id, diff) {
    if (!id) return {};
    var B = bridge({});
    var d = (B && B.data) || null;
    var curName = String((d && d.name) || (root.CH5 && root.CH5.state && root.CH5.state.name) || "");
    var list = bossListOf(B && B.CALC);
    var map = bossSelOverrides(curName, B && B.CALC);
    var df = String(diff || "");
    if (df && list.length && bossDiffIdx(list, id, df) < 0) return bossSelManual(curName, B && B.CALC);
    if (df) {
      map[id] = df;
    } else {
      /* v149 — API에서 격파로 잡힌 보스를 «미격파»로 바꾸면 지우지 않고 "" 로 남겨 API 기본값을 덮어써요.
         API 기록이 없는 보스의 «미격파»는 그냥 키를 지워요. */
      var apiSel = {};
      try { apiSel = apiBossSel(B && B.CALC, d) || {}; } catch (eApi) { apiSel = {}; }
      if (apiSel && apiSel[id]) map[id] = ""; else delete map[id];
    }
    var t = todayD();
    try {
      dvSet(KEY_BOSS_SEL, JSON.stringify({ name: curName, bosses: map, at: (t.getMonth() + 1) + "/" + t.getDate() }));
    } catch (e) {}
    /* v204 — 누르는 즉시 서버 DB 반영 (미격파 "" tombstone 포함) */
    try { if (root.CH5_STATE_SYNC && typeof root.CH5_STATE_SYNC.pushBossOp === "function") root.CH5_STATE_SYNC.pushBossOp(id, df); } catch (eSync) {}
    return bossSelManual(curName, B && B.CALC);
  }
  function bossSelManualClear() {
    try { dvDel(KEY_BOSS_SEL); } catch (e) {}
    try { lsDel(KEY_BOSS_SEL); } catch (e2) {}
    try { if (root.CH5_STATE_SYNC && typeof root.CH5_STATE_SYNC.pushBossReset === "function") root.CH5_STATE_SYNC.pushBossReset(); } catch (eSync2) {}
    return {};
  }
  /* v149 — API 격파(이번 주) ∪ 수동 선택. 사용자가 직접 건드린 보스(난이도 변경·미격파 "")는 API보다 우선해요.
     · 건드리지 않은 보스는 API 격파 기록을 그대로 쓰고, 서로 다른 보스는 합산해 중복 계산이 없어요. */
  function bossSelMerge(CALC, apiSel, manSel) {
    var out = {}, list = bossListOf(CALC), k;
    if (apiSel) for (k in apiSel) if (Object.prototype.hasOwnProperty.call(apiSel, k) && apiSel[k]) out[k] = apiSel[k];
    if (manSel) for (k in manSel) {
      if (!Object.prototype.hasOwnProperty.call(manSel, k)) continue;
      var v = String(manSel[k] || "");
      if (!v) { delete out[k]; continue; }
      if (list.length && bossDiffIdx(list, k, v) < 0) continue;
      out[k] = v;
    }
    return out;
  }
  /* v149 — 팝업·점수 공용: API 기록을 기본값으로 불러오고 수동 선택(미격파 포함)으로 덮어쓴 최종 선택 */
  function bossSelEffective(curName, CALC, data) {
    var apiSel = {};
    try { apiSel = apiBossSel(CALC, data) || {}; } catch (e) { apiSel = {}; }
    return bossSelMerge(CALC, apiSel, bossSelOverrides(curName, CALC));
  }
  /* 보스 선택의 보스 미션 점수 합계 (난이도 이하 누적) */
  function bossSelPoint(CALC, sel) {
    var list = bossListOf(CALC), total = 0, i, j, idx, k;
    if (!list.length || !sel) return 0;
    for (i = 0; i < list.length; i++) {
      var b = list[i];
      k = sel[b.id];
      if (!k) continue;
      idx = bossDiffIdx(list, b.id, k);
      if (idx < 0) continue;
      for (j = 0; j <= idx; j++) total += num(b.diffs[j][1]);
    }
    return total;
  }
  function bossSelCount(sel) { var n = 0, k; for (k in (sel || {})) if (Object.prototype.hasOwnProperty.call(sel, k) && sel[k]) n++; return n; }

  /* v193 — 챌린저스 「주간 성장 미션」은 포인트가 아니라 챌린저스 코인 1,500/주(주 1회 · 최대 13주 = 19,500)를 줘요.
     · 인게임 「챌린저스 월드 > 주간/시즌미션」 확인(IMG_4887 · IMG_4890): 주간 성장 미션 보상 = 코인 1,500 · 포인트 0
     · 시즌 미션도 코인만 지급 — 주간 미션 점수(+500점/주 · 최대 +6,500점)는 없어요 (v152 가정 폐지)
     · 시즌5 12/17(목) 시작 · 매주 목요일 0시 초기화 · 마지막 주간 초기화 3/11(목) → 13주 */
  var SEASON_TOTAL_WEEKS = 13;
  var WEEKLY_MISSION_COIN = 1500;
  function weeklyMissionWeeks() {
    if (!openPassed()) return 0;
    var t = todayD(), s = new Date(SP_START[0], SP_START[1], SP_START[2]);
    var diff = Math.floor((t.getTime() - s.getTime()) / 86400000);
    if (diff < 0) return 0;
    return Math.min(SEASON_TOTAL_WEEKS, Math.floor(diff / 7) + 1);
  }
  function weeklyMissionInfo() {
    var w = weeklyMissionWeeks();
    return { weeks: w, point: 0, cap: 0, coin: w * WEEKLY_MISSION_COIN, coinPerWeek: WEEKLY_MISSION_COIN, totalWeeks: SEASON_TOTAL_WEEKS };
  }
  /* 보스 하나의 누적 미션 점수(그 난이도까지 합산) */
  function bossPtOf(CALC, id, diff) {
    if (!CALC || !CALC.challengers || typeof CALC.challengers.boss !== "function") return 0;
    var b = safe(function () { return CALC.challengers.boss(id); }, null);
    if (!b || !b.diffs) return 0;
    var idx = -1;
    for (var i = 0; i < b.diffs.length; i++) if (b.diffs[i][0] === diff) { idx = i; break; }
    if (idx < 0) return 0;
    var p = 0;
    for (var j = 0; j <= idx; j++) p += num(b.diffs[j][1]);
    return p;
  }
  function lvPtOf(B, d) {
    var lp = levelPoints(num(d && d.level), num(d && d.exp));
    if (B && B.CALC && B.CALC.challengers && typeof B.CALC.challengers.calc === "function") {
      lp = safe(function () {
        return B.CALC.challengers.calc({ level: num(d.level), exp: num(d.exp), bosses: {} }).level.point;
      }, lp);
    }
    return num(lp);
  }
  /* 지금 API 보스 목록의 보스별 점수 맵 */
  function bossMapOf(B, d) {
    var out = {};
    var sel = apiBossSel(B && B.CALC, d);
    for (var id in sel) {
      if (!Object.prototype.hasOwnProperty.call(sel, id)) continue;
      out[id] = { diff: sel[id], pt: bossPtOf(B.CALC, id, sel[id]) };
    }
    return out;
  }

  /* ── 1. 티어표 (11단계 · C5_ICONS 키와 1:1) ──────────────────────────── */
  var TIERS = [
    { n: 1,  key: "bronze",          name: "브론즈",       short: "브론즈",  point: 5000 },
    { n: 2,  key: "silver",          name: "실버",         short: "실버",    point: 10000 },
    { n: 3,  key: "gold",            name: "골드",         short: "골드",    point: 15000 },
    { n: 4,  key: "platinum",        name: "플래티넘",     short: "플래",    point: 20000 },
    { n: 5,  key: "emerald",         name: "에메랄드",     short: "에메",    point: 30000 },
    { n: 6,  key: "sapphire",        name: "사파이어",     short: "사파",    point: 40000 },
    { n: 7,  key: "diamond",         name: "다이아몬드",   short: "다이아",  point: 50000 },
    { n: 8,  key: "master",          name: "마스터",       short: "마스터",  point: 70000,  hilde: "normal" },
    { n: 9,  key: "grandmaster",     name: "그랜드마스터", short: "그마",  point: 110000, hilde: "hard" },
    { n: 10, key: "challenger",      name: "챌린저",       short: "챌린저",  point: 150000, hilde: "extreme" },
    { n: 11, key: "superchallenger", name: "슈퍼챌린저",   short: "슈챌",    point: 0, rank: true }
  ];
  var HILDE_KR = { normal: "노멀", hard: "하드", extreme: "익스트림" };
  /* v175 — 시즌 보스 힐데는 결정석 대신 황금 메소 주머니(개당 1,000만 메소)를 줘요.
     난이도별 1인 기준 획득 메소(1.2.422 · 인벤 실측): 노멀 2억 · 하드 4.5억 · 익스트림 7.5억 */
  var HILDE_MESO = { normal: 200000000, hard: 450000000, extreme: 750000000 };
  /* 54차 (v134) — 제네시스 패스 표기 (c5_calc 의 규칙과 같게)
     · 공식 1.2.422: 제네시스 패스는 월드 제한이 없고 «Lv.255+ 해방 진행 캐릭터»가 살 수 있어요.
       그래서 일반 월드도 Lv.255+ 면 설정값 그대로 «제네시스 패스 ON ×3» / «패스 OFF ×1» 이고,
       Lv.255 미만일 때만 «패스 구매 불가(Lv.255+) ×1» 이에요.
       (v133 까지는 일반 월드를 «패스 해당없음 ×1» 로 묶어, 날짜는 ×3(1/1)인데 라벨만 ×1 이던 모순) */
  var LIB_PASS_BUY_LV = 255;
  function libPassOffLabel(c) {
    if (c && c.generalWorld) {
      var lv0 = num(c.lv);
      if (lv0 > 0 && lv0 < LIB_PASS_BUY_LV) return "패스 구매 불가(Lv." + LIB_PASS_BUY_LV + "+) ×1";
      return "패스 OFF ×1";
    }
    return "패스 없음 ×1";
  }
  function libPassOnLabel(c) {
    if (c && c.generalWorld) return "제네시스 패스 ON ×3";
    return c && c.has ? "제네시스 패스 적용 ×3" : "제네시스 패스 기준 ×3";
  }

  function tierByNo(n) {
    for (var i = 0; i < TIERS.length; i++) if (TIERS[i].n === n) return TIERS[i];
    return null;
  }
  /* 58차 (v142) — API cw_buff_tier(0차 스킬 이름) → 감지 티어 정보.
     · exact(비기너~에메랄드)는 그 티어, 사파이어 이상(«챌린저스»)은 사파이어 하한.
     · floor = 티어표에서 같은 기준점의 티어(비기너처럼 0점은 null). */
  /* 받침에 맞는 조사 — «(으)로» 대신 «로/으로» */
  function josaRoOnly(word) {
    var s = String(word || "");
    var ch = s.charAt(s.length - 1);
    var code = ch ? ch.charCodeAt(0) : 0;
    if (code >= 0xAC00 && code <= 0xD7A3) {
      var fin = (code - 0xAC00) % 28;
      return (fin === 0 || fin === 8) ? "로" : "으로";
    }
    return "로";
  }
  function cwBuffFrom(d) {
    var cb0 = d && d.cw_buff_tier;
    if (!cb0 || typeof cb0 !== "object" || cb0.found !== true || !cb0.tier) return null;
    var cbT = String(cb0.tier);
    var CB_NAME = { beginner: "챌린저스 비기너", bronze: "챌린저스 브론즈", silver: "챌린저스 실버",
      gold: "챌린저스 골드", platinum: "챌린저스 플래티넘", emerald: "챌린저스 에메랄드",
      sapphire_plus: "챌린저스" };
    var cbMin = num(cb0.min_point);
    if (!cb0.min_point && cb0.min_point !== 0) {
      cbMin = num({ beginner: 0, bronze: 5000, silver: 10000, gold: 15000, platinum: 20000,
        emerald: 30000, sapphire_plus: 40000 }[cbT]);
    }
    var cbFloor = cbMin > 0 ? tierAt(cbMin) : null;
    return { tier: cbT, exact: cb0.exact === true,
      name: String(cb0.name || CB_NAME[cbT] || "챌린저스"),
      minPoint: cbMin, floor: cbFloor, skillName: String(cb0.skill_name || "") };
  }

  /* ── 2. ctx 브리지 (index.html 헬퍼 → 없으면 자체 폴백) ───────────────── */
  /* ── 환산앱(C5_SPEC) 연동 헬퍼 ─────────────────────────────────── */
  function SP() {
    try {
      if (root.C5_SPEC && (!root.C5_SPEC.ready || root.C5_SPEC.ready())) return root.C5_SPEC.spec();
    } catch (e) {}
    return null;
  }
  function spa(fn, dft) {
    try { if (root.C5_SPEC && typeof root.C5_SPEC[fn] === "function") return root.C5_SPEC[fn](); } catch (e) {}
    return dft === undefined ? null : dft;
  }
  function diffKr(d) {
    var m = { easy: "이지", normal: "노말", hard: "하드", chaos: "카오스", extreme: "익스트림" };
    return m[d] || d || "";
  }
  /* 44차 (v124) — 환산이 «어느 장비 프리셋»으로 계산됐는지 동적으로 만들어요.
     · 예전에는 API 의 보스 세팅 번호(P1)가 문구로 박혀 있어, 장비 프리셋 탭에서 P2 를 골라
       환산이 바뀌어도 «P1 기준»이 그대로 남았어요.
     · 이제 c5_spec 이 실제로 계산한 프리셋(spec().eq)과 선택값(sel())을 읽어 문구를 다시 만들어요. */
  function specPresetLabel() {
    var S = root.C5_SPEC, sp = SP();
    var n = 0;
    try { n = num(sp && sp.eq) || 0; } catch (e) { n = 0; }
    var sel = "auto", equipped = 0;
    try { if (S && typeof S.sel === "function") sel = String(S.sel() || "auto"); } catch (e2) {}
    try { var av = (S && typeof S.avail === "function") ? S.avail() : null; if (av) equipped = num(av.equipped) || 0; } catch (e3) {}
    /* 45차 (v125) — 환산 계산 전이라도 «지금 골라 둔 프리셋»은 그대로 적어요.
       전에는 sp 가 없으면 라벨이 비어 카드가 «보스용 장비 1번»(API 고정값)으로 돌아갔어요.
       46차 (v126) — 표기를 «보스 세팅 P2» 처럼 게임 용어로 통일하고, 자동 판정도 번호를 밝혀요.
       (P2/P3 를 골랐는데 «P1 기준»이 남거나, 빈 라벨이 API 번호로 되돌아가던 자리) */
    if (!sp){
      var selN = /^[0-9]+$/.test(sel) ? num(sel) : 0;
      if (sel === "0") return equipped ? ("지금 장착(P" + equipped + ") 기준") : "지금 장착 기준";
      if (selN > 0) return (equipped && selN === equipped) ? ("지금 장착(P" + selN + ") 기준") : ("보스 세팅 P" + selN + " 기준");
      return equipped ? "보스 세팅 자동 기준" : "보스 세팅 자동 기준";
    }
    if (sel === "0") return n ? ("지금 장착(P" + n + ") 기준") : "지금 장착 기준";
    if (!n) return equipped ? ("지금 장착(P" + equipped + ") 기준") : "보스 세팅 자동 기준";
    if (sel === "auto") return (equipped && n === equipped) ? ("지금 장착(P" + n + ") 기준") : ("보스 세팅 자동(P" + n + ") 기준");
    if (equipped && n === equipped) return "지금 장착(P" + n + ") 기준";
    return "보스 세팅 P" + n + " 기준";
  }

  /* 46차 (v126) — 장비 프리셋 «같은 장비» 판정.
     · 인게임 프리셋 1~3 은 비어 있거나 같은 장비를 복사해 두기도 한다(실측: 1번=3번).
       그러면 P3 을 골라도 환산이 P1 과 똑같아서 «버그»로 보여요.
     · 엔진이 마지막으로 계산한 페이로드(core.js state.data)의 장비 목록 지문을 비교한다
       — 슬롯·이름·성급·잠재 줄·총옵션이 모두 같아야 같은 장비(=같은 환산). */
  function presetSig(no) {
    try {
      var d = (root.DK && root.DK.state && root.DK.state.data) || null;
      var ps = (d && d.equip && d.equip.presets) || null;
      if (!ps) return "";
      var items = ps[String(no)];
      if (!items || !items.length) return "";
      var rows = [], i, it, tot;
      for (i = 0; i < items.length; i++){
        it = items[i] || {};
        tot = "";
        try { tot = it.total ? JSON.stringify(it.total) : ""; } catch (eT) { tot = ""; }
        rows.push([it.slot || "", it.name || "", it.star || it.sf || 0, it.pot || it.pg || "",
          it.addpot || it.ag || "", it.p1 || "", it.p2 || "", it.p3 || "",
          it.q1 || "", it.q2 || "", it.q3 || "", tot].join("|"));
      }
      rows.sort();
      return rows.join(";");
    } catch (e) { return ""; }
  }
  function presetSameGear(a, b) {
    var s1 = presetSig(a), s2 = presetSig(b);
    return !!s1 && s1 === s2;
  }
  /* 지금 고른 프리셋이 «P1 과 같은 장비»라 환산이 같을 때의 안내.
     · 예: "보스 세팅 P2 기준으로 정리했어요. P1과 장비가 같아 환산은 동일해요." */
  function specPresetNote() {
    var S = root.C5_SPEC;
    var sel = "auto", list = [];
    try { if (S && typeof S.sel === "function") sel = String(S.sel() || "auto"); } catch (e) {}
    try { var av = (S && typeof S.avail === "function") ? S.avail() : null; if (av) list = av.list || []; } catch (e2) {}
    var selN = /^[0-9]+$/.test(sel) ? num(sel) : 0;
    if (selN <= 1) return "";
    /* 이 캐릭터에 없는 프리셋 번호(다른 캐릭터에서 고른 값)로는 안내하지 않는다 */
    if (list.length){
      var okN = false;
      for (var i = 0; i < list.length; i++) if (num(list[i]) === selN) { okN = true; break; }
      if (!okN) return "";
    }
    if (!presetSameGear(selN, 1)) return "";
    return "보스 세팅 P" + selN + " 기준으로 정리했어요. P1과 장비가 같아 환산은 동일해요.";
  }

  function bridge(ctx) {
    ctx = ctx || {};
    var w = root;
    var CH5 = ctx.CH5 || w.CH5 || null;
    var ICONS = ctx.C5_ICONS || w.C5_ICONS || {};
    var data = null;
    try {
      if (typeof ctx.D === "function") data = ctx.D();
      else if (CH5 && typeof CH5.data === "function") data = CH5.data();
    } catch (e) { data = null; }
    var qd = null;
    if (typeof ctx.questDone === "function") qd = function (id) { return !!ctx.questDone(id); };
    else if (CH5 && typeof CH5.questDone === "function") qd = function (id) { return !!CH5.questDone(id); };
    var B = {
      ctx: ctx,
      CH5: CH5,
      ICONS: ICONS || {},
      CALC: ctx.C5_CALC || w.C5_CALC || null,
      /* 35차 — 목표·패스 설정(CH5.prefs)을 이 탭들이 그대로 읽도록 넘긴다 */
      prefs: (CH5 && typeof CH5.prefs === "function") ? CH5.prefs : null,
      goals: (CH5 && CH5.goals) ? CH5.goals : null,
      HERO: ctx.C5_HERO || w.C5_HERO || null,
      SKILL: ctx.C5_SKILL_ICON || w.C5_SKILL_ICON || null,
      state: ctx.state || (CH5 && CH5.state) || null,
      data: (data && data.ok) ? data : null,
      doc: (typeof document !== "undefined") ? document : null,
      esc: typeof ctx.esc === "function" ? ctx.esc : esc,
      fmt: typeof ctx.fmt === "function" ? ctx.fmt : fmtBig,
      comma: typeof ctx.comma === "function" ? ctx.comma : comma,
      questDone: qd,
      /* index.html 의 체크 집계(IDS)에 이 탭 항목을 넣고 싶을 때 배열을 넘긴다 */
      ids: (ctx.ids && typeof ctx.ids.push === "function") ? ctx.ids : null,
      qrow: typeof ctx.qrow === "function" ? ctx.qrow : null,
      sec: typeof ctx.sec === "function" ? ctx.sec : null
    };
    B.done = function (id) {
      if (B.questDone) return B.questDone(id);
      return lsGet(CK_PREFIX + id) === "1";
    };
    return B;
  }

  /* ── 3. 데이터 계산 ───────────────────────────────────────────────────── */
  /* 해방 퀘스트 단계·군단장 기본값 (C5_CALC 이 없어도 화면이 비지 않게) */
  var LIB_STAGES_FB = [
    { id: "van-leon", name: "반 레온", need: 500 },
    { id: "arkarium", name: "아카이럼", need: 500 },
    { id: "magnus", name: "매그너스", need: 500 },
    { id: "lotus", name: "스우", need: 1000 },
    { id: "damien", name: "데미안", need: 1000 },
    { id: "will", name: "윌", need: 1000 },
    { id: "lucid", name: "루시드", need: 1000 },
    { id: "hilla", name: "진 힐라", need: 1000 }
  ];
  /* 43차 (v122) — gateLv = 공식 「보스별 주요 보상」 표 기준 «입장 레벨», bossLv = 보스 몬스터 레벨(둘을 분리해서 표기) */
  var LIB_CORPS = [
    { name: "스우", gateLv: 190, bossLv: 210, diff: "hard" },
    { name: "데미안", gateLv: 190, bossLv: 210, diff: "hard" },
    { name: "루시드", gateLv: 220, bossLv: 230, diff: "hard" },
    { name: "윌", gateLv: 235, bossLv: 235, diff: "hard" },
    { name: "더스크", gateLv: 245, bossLv: 255, diff: "chaos" },
    { name: "진 힐라", gateLv: 250, bossLv: 250, diff: "hard" },
    { name: "듄켈", gateLv: 255, bossLv: 265, diff: "hard" },
    { name: "검은 마법사", gateLv: 255, bossLv: 255, diff: "hard", monthly: true }
  ];
  /* 1인 기준 흔적(패스 적용 전) — C5_CALC 이 없을 때 쓸 최소 표 */
  var LIB_TRACE_FB = {
    "스우": { normal: 10, hard: 50, extreme: 50 },
    "데미안": { normal: 10, hard: 50 },
    "루시드": { easy: 15, normal: 20, hard: 65 },
    "윌": { easy: 15, normal: 25, hard: 75 },
    "더스크": { normal: 20, chaos: 65 },
    "진 힐라": { normal: 45, hard: 90 },
    "듄켈": { normal: 25, hard: 75 },
    "검은 마법사": { hard: 600, extreme: 600 }
  };

  function emptyCompute() {
    return {
      has: false, lv: 0, loading: false, hasName: false,
      points: 0, levelPoint: 0, bossPoint: 0, weeklyPoint: 0, weeklyWeeks: 0, weeklyCoin: 0,
      bossManCount: 0, bossManPoint: 0, bossManRawCount: 0, bossEffCount: 0, bossEffPoint: 0, bossApiCount: 0,
      bossSelManual: null, bossSelEffective: null,
      tier: null, next: null, blocked: null, hilde: "",
      tierManual: 0, tierFromPoint: 0, tierLifted: false, tierFixedDown: false, tierAutoN: 0, tierBuffApplied: false, gwManual: null, cwBuffTier: null,
      challengersWorld: true, generalWorld: false,
      lib: { held: 0, need: 6500, remaining: 6500, weeks: 0, end: "", endDate: "", basis: "", pass: false,
             done: false, weapon: "", weekly: 0, estimated: true, base: 470, stage: null, corps: [],
             manual: false, auto: 0 },
      sym: { arc: 0, aut: 0, grand: 0, arcPow: 0, autPow: 0, arcNext: 0, autNext: 0, arcMax: 120, autMax: 66, grandMax: 22,
             arcane: [], authentic: [] },
      sc: { clears: 0, limit: 12, left: 12, cleared: [], date: "" }
    };
  }

  /* 현황판이 쓰는 '지금 상태' 요약 — 모든 값은 조회 데이터에서만 나온다 */
  function compute(B) {
    var d = B.data;
    var c = emptyCompute();
    /* 57차 (v138 P1) — «불러오는 중»과 «등록 전»을 구분해요.
       · 예전에는 데이터가 없을 때도 0/6,500 · 예상 2027년 2월 18일 같은 «계산된 것처럼 보이는»
         플레이스홀더가 그대로 떴어요. 이제 로딩 중이면 카드에 «불러오는 중»으로 적고 숫자를 «—»로 둬요. */
    var st0 = B && B.state;
    c.loading = !!(st0 && (st0.loading || st0.pending));
    c.hasName = !!(st0 && st0.name);
    if (!d) {
      /* 미조회 프리뷰 — 깨지지 않는 기본값(패스 3배 · 검밑솔 주 1,410 기준) */
      try { var pr0 = B && typeof B.prefs === "function" ? B.prefs() : null; } catch (e0) { var pr0 = null; }
      c.lib.pass = pr0 ? (pr0.genPass === true) : true;
      c.lib.base = 1410;
      c.lib.weekly = 1410;
      c.lib.weeks = Math.ceil(6500 / 1410);
      c.lib.end = "";              /* 불러오기 전에는 «예상 날짜»를 수치처럼 보여 주지 않는다 */
      c.lib.endDate = "";
      c.lib.estimated = true;
      c.lib.corps = libCorps(B, null, c);
      return c;
    }
    c.has = true;
    c.lv = num(d.level);

    /* (0) 일반 월드 캐릭터는 챌린저스 시즌 점수·티어 대상이 아니다 (#82491)
     *   · 예: 일반 월드 Lv.293 캐릭은 레벨·보스 미션 점수가 붙어 사파이어에 불이 들어왔다
     *   · 수동 레벨 모드(manualOnly)는 기존처럼 화면만 돌리는 용도라 건드리지 않는다
     *   · world 가 비어 있는 예전 캐시는 막지 않는다(모르면 종전대로) */
    var world = String(d.world || "");
    c.generalWorld = !!world && world.indexOf("챌린저스") < 0 && d.manualOnly !== true;
    c.challengersWorld = !c.generalWorld;

    /* 64차 (v151) — 수동 티어 고정·0차 스킬 버프 덮어쓰기를 쓰지 않아요.
       v193 — 현재 티어는 레벨 점수 + 클리어 보스 입력 합산 점수 하나로만 정해요(주간 성장 미션은 포인트 0점). */
    try { if (!TIER_MAN_PURGED) { TIER_MAN_PURGED = true; tierManPurge(); } } catch (eTp0) {}

    /* (1) 티어 포인트 — 실제 API 클리어(scheduler.cleared) + 실제 캐릭 레벨 (계산기 시뮬레이터와 분리) */
    var res = null;
    if (c.generalWorld) {
      c.points = 0; c.levelPoint = 0; c.bossPoint = 0;
      c.tier = null; c.next = null; c.blocked = null; c.hilde = "";
      /* 56차 (v137 P1) — 일반 월드로 조회를 시도/실패해도 «이 기기에 저장해 둔» 수동 점수·고정 티어를
         지우지 않아요. 화면(시즌 점수)에는 쓰지 않지만, 값이 살아 있음을 카드에 한 줄로 남겨
         챌린저스 캐릭터로 돌아왔을 때 그대로 다시 보이게 해요. */
      var gwP = pointManualInfo(d.name);
      if (gwP){
        c.gwManual = { pt: num(gwP.pt), tier: 0, tierName: "", at: gwP.at || "" };
      }
    } else {
      /* 63차 (v148) — 내 총점 = 레벨 점수(API) + 보스 점수(API 격파 ∪ 클리어 보스 입력) — v193 주간 미션 포인트 제거
         · 클리어 보스 입력(bossSelManual)은 계산기(c5c_cw_v1)와 저장·상태가 분리된 «실제 클리어 기록»이에요
         · v149 — API 격파 기록을 기본값으로 불러오고, 사용자가 직접 건드린 보스(다른 난이도·미격파)만 수동값으로 덮어써요
         · «내 점수» 직접 입력은 폐지(사용자 지시 «점수빼고») — 예전 저장값은 쓰지 않아요 */
      var apiSel0 = apiBossSel(B.CALC, d);
      var manRaw0 = bossSelOverrides(d.name, B.CALC);
      var manSel0 = bossSelManual(d.name, B.CALC);
      var mergedSel0 = bossSelMerge(B.CALC, apiSel0, manRaw0);
      c.bossSelManual = manSel0;
      c.bossSelEffective = mergedSel0;
      /* v149 — ""(미격파 덮어쓰기)도 «직접 건드린 기록»으로 세서 초기화 버튼을 보여 줘요 */
      var rawN0 = 0, rawK0;
      for (rawK0 in manRaw0) if (Object.prototype.hasOwnProperty.call(manRaw0, rawK0)) rawN0++;
      c.bossManRawCount = rawN0;
      c.bossManCount = bossSelCount(manSel0);
      c.bossManPoint = bossSelPoint(B.CALC, manSel0);
      c.bossEffCount = bossSelCount(mergedSel0);
      c.bossEffPoint = bossSelPoint(B.CALC, mergedSel0);
      c.bossApiCount = bossSelCount(apiSel0);
      /* v193 — 주간 성장 미션은 포인트 0점(챌린저스 코인 1,500/주)이라 총점에 더하지 않아요 — 총점 = 레벨 점수 + 보스 점수 */
      var wm0 = weeklyMissionInfo();
      c.weeklyWeeks = 0;
      c.weeklyPoint = 0;
      c.weeklyCoin = (c.lv >= 260) ? wm0.coin : 0;
      if (B.CALC && B.CALC.challengers && typeof B.CALC.challengers.calc === "function") {
        res = safe(function () {
          return B.CALC.challengers.calc({ level: c.lv, exp: num(d.exp), bosses: mergedSel0 });
        }, null);
      }
      if (res && typeof res.totalPoint === "number") {
        c.levelPoint = res.level ? res.level.point : 0;
        c.bossPoint = res.boss ? res.boss.point : 0;
        c.points = res.totalPoint;
      } else {
        c.levelPoint = levelPoints(c.lv, num(d.exp));
        c.points = c.levelPoint;
      }

      /* (옛 회귀 호환) 같은 세션에서 applyPointManual 로 명시 호출된 경우만 — 예전 스냅샷 계산 그대로 */
      var manP = POINT_MAN_ACTIVE ? pointManualInfo(d.name) : null;
      if (manP) {
        var savedMap = manP.bossMap || {};
        var nowMap = bossMapOf(B, d);
        var addBoss = 0, bid;
        for (bid in nowMap) {
          if (!Object.prototype.hasOwnProperty.call(nowMap, bid)) continue;
          var oldPt = (savedMap[bid] && typeof savedMap[bid].pt === "number") ? num(savedMap[bid].pt) : 0;
          var gain = num(nowMap[bid].pt) - oldPt;
          if (gain > 0) addBoss += gain;
        }
        var addLv = Math.max(0, lvPtOf(B, d) - num(manP.lvPt));
        c.pointsManual = true;
        c.pointBase = Math.max(0, Math.min(150000, Math.round(num(manP.pt))));
        c.pointAddLv = addLv;
        c.pointAddBoss = addBoss;
        c.pointAt = manP.at || "";
        c.points = Math.max(0, Math.min(150000, c.pointBase + addLv + addBoss));
      }

      /* 티어 — 점수(레벨 + 클리어 보스 입력)에서 산출(힐데 게이트 포함).
         64차 (v151) — 수동 티어 고정과 0차 스킬 버프 덮어쓰기를 없앴어요. 점수 하나로만 매겨요. */
      var ti = tierInfoFrom(c.points, res);
      c.tier = ti.tier;
      c.next = ti.next;
      c.blocked = ti.blocked;
      c.tierManual = 0;
      c.tierFromPoint = c.tier ? c.tier.n : 0;
      c.tierAutoN = c.tierFromPoint;
      /* 점수는 넘겼는데 힐데 게이트에 막힌 티어 — «다음 티어»로 그 티어를 가리키고 이유를 붙여요.
         (전에는 막힌 티어를 건너뛰고 그 위 티어를 «다음»으로 적어 「잠김»과 따로 놀았어요) */
      if (c.blocked) {
        var bt = tierByNo(c.blocked.n);
        if (bt) c.next = { n: bt.n, name: bt.name, point: bt.point, need: Math.max(0, num(bt.point) - c.points), hilde: bt.hilde || null, gated: true };
      }
    }

    /* (2) 제네시스 해방 — 상태 · 흔적 · 단계 · 예상 해방일 (API + 설정 팝업 제네시스 패스 반영) */
    var lib = d.liberation || {};
    var pr = B && typeof B.prefs === "function" ? B.prefs() : null;
    /* 40차 P0 #1 — 패스는 설정 하나만 봐요. API 감지는 첫 설정을 깔 때만 씨앗으로 쓰고,
       사용자가 끄면 현황판·해방·아이템·티어가 모두 같은 OFF/1배를 봐요.
       44차 (v124) — 일반 월드 캐릭터는 제네시스 패스(챌섭 전용 상품)를 적용하지 않아요.
       (설정에서 패스를 켰어도 일반 월드에는 1배가 맞다 — 「패스 적용」 잔재 제거)
       53차 (v133 P1) — 그 «일반 월드 = 무조건 ×1» 이 틀렸어요. 제네시스 패스는 월드 제한이 없고
       (공식 1.2.422) 일반 월드에서도 Lv.255+ 해방 진행 캐릭터면 살 수 있어요. 대신 Lv.255 미만은
       살 수 없으므로 설정값이 남아 있어도 ×1 이에요. 그 판정을 여기서 다시 만들지 않고
       «CH5.libPass 하나»를 쓴다 → 현황판 카드·예상 해방일(libEta)·주차 카드·계산기가 같은 기준. */
    c.lib.pass = (typeof window !== "undefined" && window.CH5 && typeof window.CH5.libPass === "function")
      ? !!safe(function () { return window.CH5.libPass(); }, false)
      : (c.generalWorld ? false : (pr ? (pr.genPass === true) : (lib.pass === true)));
    c.lib.done = lib.done === true;
    c.lib.weapon = lib.weapon || "";
    if (c.lib.done) {
      c.lib.held = 6500; c.lib.remaining = 0; c.lib.weeks = 0;
      c.lib.basis = "해방 완료" + (c.lib.weapon ? " · " + c.lib.weapon : "");
      c.lib.estimated = false;
    }
    if (!c.lib.done) {
      var est = null;
      if (B.CALC && B.CALC.liberation && typeof B.CALC.liberation.estimateTraces === "function") {
        est = safe(function () {
          return B.CALC.liberation.estimateTraces({
            liberation: lib, scheduler: d.scheduler || null,
            genesisPass: c.lib.pass, weeks: 1
          });
        }, null);
      }
      c.lib.auto = est ? num(est.traces) : num(lib.auto_traces);
      c.lib.held = Math.max(0, Math.min(6500, Math.round(c.lib.auto)));
      c.lib.basis = est && est.basis ? est.basis : (lib.auto_basis || "");
      applySavedLib(B, c);
      libRange(B, c, lib);
    }
    c.lib.corps = libCorps(B, d, c);

    /* (3) 심볼 — 분모는 실제 지역 수 × 지역별 만렙(아케인 6×20=120 · 어센틱 6×11=66 · 그랜드 2×11=22) */
    var sy = d.symbols || {};
    var symMax = symMaxTotals(B);
    c.sym.arcMax = symMax.arcane; c.sym.autMax = symMax.authentic; c.sym.grandMax = symMax.grand;
    c.sym.arcane = sy.arcane || [];
    c.sym.authentic = sy.authentic || [];
    c.sym.arc = Math.max(0, Math.min(sumLevels(c.sym.arcane), c.sym.arcMax));
    c.sym.aut = Math.max(0, Math.min(sumLevels(c.sym.authentic), c.sym.autMax));
    c.sym.grand = Math.max(0, Math.min(sumLevels(sy.grand || []), c.sym.grandMax));
    c.sym.grandList = sy.grand || [];
    /* v217 — 장착 심볼의 특성치 포스 합(아케인포스 / 어센틱포스). 어센틱포스는 그랜드·프라임 심볼도 더해요 */
    c.sym.arcPow = symPowOf(c.sym.arcane);
    c.sym.autPow = symPowOf(c.sym.authentic) + symPowOf(sy.grand || []) + symPowOf(sy.prime || []);
    c.sym.arcNext = nextTarget(c.sym.arc, [60, 80, 100, c.sym.arcMax]);
    var autSteps = [20, 30, 40, 50, 60], autList = [];
    for (var ai = 0; ai < autSteps.length; ai++) if (autSteps[ai] < c.sym.autMax) autList.push(autSteps[ai]);
    autList.push(c.sym.autMax);
    c.sym.autNext = nextTarget(c.sym.aut, autList);

    /* (4) 이번 주 스케줄러 + 힐데 게이트 */
    var sc = d.scheduler || null;
    if (sc) {
      c.sc.clears = num(sc.weekly_clears);
      c.sc.limit = num(sc.weekly_limit) || 12;
      c.sc.left = Math.max(0, c.sc.limit - c.sc.clears);
      c.sc.date = sc.date || "";
      var cl = sc.cleared || [];
      c.sc.weekly = [];
      for (var i = 0; i < cl.length; i++) {
        var p = String(cl[i]).split("|");
        var rr = { name: p[0] || "", diff: p[1] || "" };
        c.sc.cleared.push(rr);
        if (isWeeklyCrystalBoss(rr.name, rr.diff)) c.sc.weekly.push(rr);   /* v146 — 결정석 칸에 세는 주간 보스만 */
        if (!c.generalWorld && String(p[0] || "").indexOf("힐데") >= 0) c.hilde = p[1] || "normal";
      }
    }
    return c;
  }

  function normName(s) { return String(s || "").replace(/\s+/g, ""); }

  /* 해방 계산기(B5번 탭)에 저장된 상태 — 지금 단계 · 직접 입력한 보유 흔적 */
  function applySavedLib(B, c) {
    /* 43차 (v123) — 계산기 저장값은 «이 캐릭터» 것만 써요.
       · Lv.200 미만(해방 퀘스트 전)은 계산기 저장값을 읽지 않는다
       · 저장값에 다른 캐릭터 이름이 적혀 있으면 무시(이전 캐릭터 흔적·단계 승계 차단) */
    if (num(c.lv) > 0 && num(c.lv) < 200) return;
    var saved = (B.CALC && typeof B.CALC._read === "function" && B.CALC._KEY_LIB) ? B.CALC._read(B.CALC._KEY_LIB, null) : lsJSON("c5c_lib_v1");
    if (!saved || typeof saved !== "object") return;
    var curNm = String((B.data && B.data.name) || "");
    var ownNm = String(saved.name || saved.__owner || "");
    if (ownNm && curNm && ownNm !== curNm) return;
    /* 44차 (v124) — 계산기와 같은 기준: 「직접 입력(editing)」일 때만 저장된 보유 흔적을 써요.
       자동 모드에서 저장된 흔적 숫자를 수동값으로 읽으면 현황판과 계산기가 다른 숫자를 봐요. */
    if (saved.editing === true && typeof saved.held === "number" && saved.held >= 0 && saved.held <= 6500) {
      c.lib.held = Math.round(saved.held);
      c.lib.manual = true;
    }
    /* 패스는 설정(prefs) 하나만 본다 — 예전에는 계산기 저장값의 pass=true 가
       설정에서 끈 패스를 다시 켜서 상단 요약이 「패스 3배」로 남았어요. */
    if (saved.stage) {
      var cuts = stageCuts(B);
      for (var i = 0; i < cuts.length; i++) if (cuts[i].id === saved.stage) c.lib.stage = cuts[i];
    }
  }

  function libStages(B) {
    var s = (B.CALC && B.CALC.liberation && B.CALC.liberation.STAGES) || null;
    return (s && s.length) ? s : LIB_STAGES_FB;
  }
  /* 누적 컷라인 — 500 · 1,000 · 1,500 · 2,500 · 3,500 · 4,500 · 5,500 · 6,500 */
  function stageCuts(B) {
    var st = libStages(B), out = [], acc = 0;
    for (var i = 0; i < st.length; i++) {
      acc += num(st[i].need);
      out.push({ id: st[i].id, name: st[i].name, need: num(st[i].need), cut: acc });
    }
    return out;
  }
  function projectionEnd(weeks) {
    var t0 = today();
    var add = (4 - t0.getDay() + 7) % 7;
    if (!add) add = 7;
    return dateLabel(addDays(t0, add + Math.max(0, weeks - 1) * 7));
  }

  function libBossDef(B, name) {
    var list = (B.CALC && B.CALC.liberation && B.CALC.liberation.BOSSES) || null;
    if (!list) return null;
    for (var i = 0; i < list.length; i++) if (normName(list[i].name) === normName(name)) return list[i];
    return null;
  }
  function perBossTrace(B, name, diff, mult) {
    var b = libBossDef(B, name);
    if (b && B.CALC.liberation.perBoss) {
      var v = safe(function () { return B.CALC.liberation.perBoss(b, diff, 1, mult); }, 0);
      if (v) return num(v);
    }
    var tbl = LIB_TRACE_FB[name] || {};
    var d = tbl[diff];
    if (d == null) { for (var k in tbl) { d = tbl[k]; break; } }
    return num(d) * (mult || 1);
  }
  function defaultDiff(name) {
    var tbl = LIB_TRACE_FB[name] || {};
    if (tbl.hard != null) return "hard";
    if (tbl.chaos != null) return "chaos";
    if (tbl.normal != null) return "normal";
    for (var k in tbl) return k;
    return "hard";
  }

  /* 주요 군단장 8종 — 이번 주 격파/입장 가능 상태 */
  function libCorps(B, d, c) {
    var mult = c.lib.pass === true ? 3 : 1;      /* 패스가 켜졌을 때만 3배 (40차 P0 #1) */
    var cleared = {};
    var i, p;
    var src = (d && d.liberation && d.liberation.cleared) || null;
    if (src && src.length) {
      for (i = 0; i < src.length; i++) {
        cleared[normName(src[i][0])] = { diff: src[i][1], gain: num(src[i][2]) };
      }
    } else if (d && d.scheduler && d.scheduler.cleared) {
      for (i = 0; i < d.scheduler.cleared.length; i++) {
        p = String(d.scheduler.cleared[i]).split("|");
        cleared[normName(p[0])] = { diff: p[1] || "" };
      }
    }
    var lv = d ? num(d.level) : 0;
    var apiPass = !!(d && d.liberation && d.liberation.pass === true);   /* API(대적자의 힘) 감지 — 흔적 계산 배율의 기준 */
    var out = [];
    for (i = 0; i < LIB_CORPS.length; i++) {
      var C = LIB_CORPS[i];
      var cl = cleared[normName(C.name)] || null;
      var diff = (cl && cl.diff) ? cl.diff : (C.diff || defaultDiff(C.name));
      /* 43차 (v123 P1) — 흔적 값은 「지금 설정한 패스」 배율 하나로 통일해요.
         예전에는 격파한 보스는 API가 계산한 값(cl.gain — 그 시점 대적자의 힘 유무 기준)을 그대로 쓰고,
         미격파 보스는 설정 배율로 계산해서, 같은 카드에서 익스트림 검은 마법사 600(1배)과
         스우 하드 150(3배)이 섞여 보였어요. */
      var calcGain = perBossTrace(B, C.name, diff, mult);
      var gain;
      if (calcGain > 0) gain = calcGain;
      else if (cl && cl.gain) gain = Math.round(num(cl.gain) * (mult / (apiPass ? 3 : 1)));
      else gain = 0;
      out.push({
        name: C.name, lv: C.gateLv, gateLv: C.gateLv, bossLv: C.bossLv, diff: diff, gain: gain, monthly: !!C.monthly,
        cleared: !!cl, locked: !!lv && lv < C.gateLv,
        portrait: bossPortrait(B, C.name)
      });
    }
    return out;
  }

  /* 실제 API 클리어 보스(scheduler.cleared) -> CW_BOSSES 선택 맵 (계산기 시뮬레이터 localStorage와 분리) */
  function apiBossSel(CALC, d) {
    var out = {};
    var cl = d && d.scheduler && Array.isArray(d.scheduler.cleared) ? d.scheduler.cleared : [];
    var list = CALC && CALC.challengers && Array.isArray(CALC.challengers.BOSSES) ? CALC.challengers.BOSSES : [];
    if (!cl.length || !list.length) return out;
    function normB(s) {
      return String(s || "").replace(/\s+/g, "")
        .replace("가디언엔젤슬라임", "가엔슬")
        .replace("거대괴수더스크", "더스크")
        .replace("친위대장듄켈", "듄켈")
        .replace("선택받은세렌", "세렌")
        .replace("감시자칼로스", "칼로스")
        .replace("최초의대적자", "대적자")
        .replace("시즌보스힐데", "힐데");
    }
    for (var i = 0; i < cl.length; i++) {
      var rec = cl[i];
      if (!rec) continue;
      /* 스케줄러 cleared 는 ["보스|난이도"] 문자열이다(예전 배열 표기도 받아요) */
      var bn, df;
      if (typeof rec === "string") {
        var pp = rec.split("|");
        bn = normB(pp[0]); df = String(pp[1] || "").toLowerCase();
      } else {
        bn = normB(rec[0]); df = String(rec[1] || "").toLowerCase();
      }
      for (var j = 0; j < list.length; j++) {
        var b = list[j];
        if (normB(b.name) !== bn) continue;
        var idx = -1;
        for (var k = 0; k < b.diffs.length; k++) {
          if (b.diffs[k][0] === df) { idx = k; break; }
        }
        if (idx < 0) break;
        if (!out[b.id]) { out[b.id] = df; break; }
        for (var m = 0; m < b.diffs.length; m++) {
          if (b.diffs[m][0] === out[b.id]) { if (idx > m) out[b.id] = df; break; }
        }
        break;
      }
    }
    return out;
  }

  /* 계산기에 저장된 보스 선택(없으면 빈 값) */
  function bossSel(CALC) {
    try {
      if (typeof CALC._cwEffective === "function") {
        var st = CALC._cwEffective();
        if (st && st.bosses) return st.bosses;
      }
    } catch (e) {}
    var raw = lsJSON("c5c_cw_v1");
    return (raw && raw.bosses) ? raw.bosses : {};
  }

  /* ══════════════════════════════════════════════════════════════════
   * v226 — 현황판 「흔적 입력」 (직접 입력한 실제 보유 흔적 · 캐릭터별)
   *   · 해방 계산기(c5c_lib_v1 · C5_CALC)와 저장 키·상태가 완전히 분리돼요.
   *   · 저장 키 ch5_lib_held 는 PC_KEYS 로 캐릭터별 격리 · 서버 DB /api/state 의
   *     lib_held_manual 필드와 동기화해요(계산기 DB liberation_traces 와 별개).
   *   · 값이 있으면 현황판 카드와 오늘의 코멘트(무기 해방)가 계산기 상태(libEta)를
   *     쓰지 않고 C5_CALC.liberation.calc 로 직접 계산해요.
   * ══════════════════════════════════════════════════════════════════ */
  var KEY_LIB_HELD = "ch5_lib_held";
  var LIB_INPUT_OPEN = false;
  var LIB_INPUT_ERR = "";
  var LIB_INPUT_STAGE = "";     /* v227 — 현재 퀘스트(단계 id). "" 이면 창을 열 때 현재 값에서 역산 */
  var LIB_INPUT_TRACE = null;    /* v227 — 현재 단계 흔적(0~need). null 이면 위와 같음 */
  var _LIB_UI_B = null, _LIB_UI_C = null;   /* 실시간 미리보기용 마지막 렌더 컨텍스트 */

  /* ══ v227 — 단계 ↔ 누적 흔적 (c5_calc.js 의 LIB_STAGES 단일 출처를 그대로 써요) ══
     현황판 «흔적 입력» 과 «보스·해방» 계산기가 같은 변환·같은 c5lq 드롭다운 컴포넌트를 써요.
     저장 키는 그대로 분리(현황판 ch5_lib_held ↔ 계산기 키) — 여기서는 합산 누적 정수(0~6,500)로 저장. */
  function libCalcLib() {
    try { return (window.C5_CALC && window.C5_CALC.liberation) ? window.C5_CALC.liberation : null; } catch (e) {}
    return null;
  }
  function libStagesList() {
    var l = libCalcLib();
    return (l && l.STAGES && l.STAGES.length) ? l.STAGES : LIB_STAGES_FB;
  }
  function libStageIdOf(stageId) {
    var list = libStagesList(), s = String(stageId == null ? "" : stageId);
    for (var i = 0; i < list.length; i++) if (list[i].id === s) return s;
    return list[0].id;
  }
  function libStageNeedOf(stageId) {
    var l = libCalcLib(), sid = libStageIdOf(stageId);
    if (l && typeof l.stageNeed === "function") return num(l.stageNeed(sid)) || 500;
    var list = libStagesList();
    for (var i = 0; i < list.length; i++) if (list[i].id === sid) return num(list[i].need);
    return 500;
  }
  function libSplitOf(held) {
    var l = libCalcLib();
    if (l && typeof l.stageSplit === "function") return l.stageSplit(held);
    /* c5_calc.js 가 없을 때만 쓰는 최소 분해 */
    var v = Math.max(0, Math.min(6500, Math.round(num(held)))), acc = 0, list = libStagesList();
    for (var i = 0; i < list.length; i++) {
      var need = num(list[i].need);
      if (v < acc + need || i === list.length - 1) {
        return { idx: i, id: list[i].id, name: list[i].name, need: need, traces: Math.max(0, Math.min(need, v - acc)), prefix: acc, cut: acc + need, total: 6500 };
      }
      acc += need;
    }
    return { idx: 0, id: list[0].id, name: list[0].name, need: num(list[0].need) || 500, traces: 0, prefix: 0, cut: 0, total: 6500 };
  }
  function libJoinOf(stageId, traces) {
    var l = libCalcLib(), sid = libStageIdOf(stageId);
    if (l && typeof l.stageJoin === "function") return l.stageJoin(sid, traces);
    var list = libStagesList(), pre = 0;
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === sid) return pre + Math.max(0, Math.min(num(list[i].need), Math.round(num(traces))));
      pre += num(list[i].need);
    }
    return 0;
  }
  function libStageDdOf(stageId, base, disabled, ctx) {
    var l = libCalcLib();
    if (l && typeof l.stageDd === "function") {
      return l.stageDd({ ctx: ctx || "dash", stage: libStageIdOf(stageId), base: base || "assets/", disabled: !!disabled });
    }
    return "";
  }
  function libShortKo(ymdStr) {
    try {
      var l = libCalcLib(), p = (l && typeof l.dateParts === "function") ? l.dateParts(ymdStr) : null;
      if (p && p.ko && p.ko !== "—") return p.ko;
    } catch (e) {}
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(ymdStr || ""));
    if (!m) return "";
    var d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    return Number(m[2]) + "/" + Number(m[3]) + "(" + dayName(d) + ")";
  }
  /* v227 — «누적 4,620 / 6,500 · 남은 1,880 · 예상 1/1(금)» (흔적 입력 실시간 미리보기) */
  function libHeldSumText(B, c, held) {
    var v = Math.max(0, Math.min(6500, Math.round(num(held))));
    var s = "누적 " + comma(v) + " / 6,500 · 남은 " + comma(6500 - v);
    if (v >= 6500) return s + " · 해방 가능";
    var res = libManualCalc(B, c, v);
    if (res && res.feasible && res.endDate) {
      var ko = libShortKo(res.endDate);
      if (ko) s += " · 예상 " + ko;
    }
    return s;
  }
  function libHeldCurName() {
    try {
      var st = root.CH5 && root.CH5.state;
      if (st && st.data && st.data.ok && st.data.name) return String(st.data.name);
      if (st && st.name) return String(st.name);
    } catch (e) {}
    try { if (root.CH5 && typeof root.CH5.curChar === "function") return String(root.CH5.curChar() || ""); } catch (e2) {}
    return "";
  }
  function libHeldInfo(curName) {
    var raw = null;
    try { raw = dvGet(KEY_LIB_HELD); } catch (e) { raw = null; }
    var o = null;
    try { o = raw ? JSON.parse(raw) : null; } catch (e2) { o = null; }
    if (!o || typeof o !== "object") return null;
    var nm = curName ? String(curName) : "";
    if (o.name && nm && String(o.name) !== nm) return null;
    var v = Number(o.held);
    if (o.held === null || o.held === "" || !isFinite(v) || v < 0 || v > 6500) return null;
    return { held: Math.round(v), at: String(o.at || ""), name: String(o.name || "") };
  }
  function libHeldManual(curName) {
    var i = libHeldInfo(curName);
    return i ? i.held : null;
  }
  /* 계산기 상태와 무관한 보스 선택 — 해방 보스 전부 최고 난이도 · 이번 주 격파분은
     이미 보유 흔적에 들어 있으므로 clearedThisWeek: true (이중 계산 금지) */
  function libManualBosses(B) {
    var L = B && B.CALC && B.CALC.liberation;
    var out = {};
    if (!L || !L.BOSSES) return out;
    for (var i = 0; i < L.BOSSES.length; i++) {
      var b = L.BOSSES[i], keys = [], k;
      for (k in (b.diffs || {})) if (Object.prototype.hasOwnProperty.call(b.diffs, k)) keys.push(k);
      if (!keys.length) continue;
      out[b.id] = { difficulty: keys[keys.length - 1], party: 1, clearedThisWeek: true };
    }
    return out;
  }
  function libManualCalc(B, c, held) {
    var L = B && B.CALC && B.CALC.liberation;
    if (!L || typeof L.calc !== "function") return null;
    var v = Math.max(0, Math.min(6500, Math.round(num(held))));
    return safe(function () {
      return L.calc({
        startDate: ymd(today()), heldTraces: v, stage: "van-leon",
        genesisPass: c.lib.pass === true, bosses: libManualBosses(B)
      });
    }, null);
  }
  function applyManualRange(c, held, res) {
    var v = Math.max(0, Math.min(6500, Math.round(num(held))));
    c.lib.manualHeld = true;
    c.lib.manual = false;
    c.lib.held = v;
    c.lib.remaining = Math.max(0, 6500 - v);
    c.lib.estimated = false;
    c.lib.basis = "직접 입력 " + comma(v);
    /* v227 — 현재 단계도 누적 흔적을 LIB_STAGES 로 분해한 단계로 (진행바 컷·현재 단계 줄 통일) */
    try {
      var spM = libSplitOf(v);
      if (spM) c.lib.stage = { id: spM.id, name: spM.name, need: spM.need, cut: spM.cut };
    } catch (eSt) {}
    if (res && res.feasible && res.days !== null && num(res.days) >= 0) {
      c.lib.weeks = (num(res.days) > 0) ? Math.ceil(num(res.days) / 7) : 0;
      c.lib.end = res.endLabel || "";
      c.lib.endDate = res.endDate || "";
    }
    c.lib.weekly = res ? (num(res.weeklyGain) + num(res.monthlyGain)) : 0;
  }
  /* 입력값 검증 — 0~6,500 정수만 (콤마·공백은 허용) */
  function libHeldParse(v) {
    var s = String(v == null ? "" : v).replace(/[,\s]/g, "");
    if (!/^[0-9]+$/.test(s)) return null;
    var n = Number(s);
    if (!isFinite(n) || Math.floor(n) !== n || n < 0 || n > 6500) return null;
    return n;
  }
  function libHeldSet(v) {
    var n = libHeldParse(v);
    if (n === null) return { ok: false, error: "0 ~ 6,500 사이 정수로 입력해 주세요" };
    var nm = libHeldCurName();
    try { dvSet(KEY_LIB_HELD, JSON.stringify({ name: nm, held: n, at: ymd(today()) })); } catch (e) {}
    try { if (root.CH5_STATE_SYNC && typeof root.CH5_STATE_SYNC.pushLibHeld === "function") root.CH5_STATE_SYNC.pushLibHeld(n); } catch (eS) {}
    LIB_INPUT_OPEN = false; LIB_INPUT_ERR = ""; LIB_INPUT_STAGE = ""; LIB_INPUT_TRACE = null;
    try { if (root.CH5 && typeof root.CH5.notifyLibChange === "function") root.CH5.notifyLibChange(); } catch (eN) {}
    return { ok: true, held: n };
  }
  function libHeldAuto() {
    try { dvDel(KEY_LIB_HELD); } catch (e) {}
    try { lsDel(KEY_LIB_HELD); } catch (e2) {}
    try { if (root.CH5_STATE_SYNC && typeof root.CH5_STATE_SYNC.pushLibHeld === "function") root.CH5_STATE_SYNC.pushLibHeld(null); } catch (eS) {}
    LIB_INPUT_OPEN = false; LIB_INPUT_ERR = ""; LIB_INPUT_STAGE = ""; LIB_INPUT_TRACE = null;
    try { if (root.CH5 && typeof root.CH5.notifyLibChange === "function") root.CH5.notifyLibChange(); } catch (eN) {}
    return true;
  }
  /* v227 — (현재 퀘스트, 그 단계 흔적) → 합산 누적 정수로 저장 (단계 need 를 넘으면 need 로 clamp)
     · 저장 키 ch5_lib_held · DB lib_held_manual 은 v226 그대로 합산 누적 정수(0~6,500) — 하위 호환 100%. */
  function libHeldSetStageTrace(stageId, traceRaw) {
    var sid = libStageIdOf(stageId), need = libStageNeedOf(sid);
    var raw = String(traceRaw == null ? "" : traceRaw).trim().replace(/[,\s]/g, "");
    if (!/^[0-9]+$/.test(raw)) return { ok: false, error: "0 ~ " + comma(need) + " 사이 정수로 입력해 주세요" };
    var n = parseInt(raw, 10);
    if (n > need) n = need;
    var res = libHeldSet(libJoinOf(sid, n));
    if (res.ok) { res.stage = sid; res.trace = n; }
    return res;
  }
  function libHeldOpen() {
    if (LIB_INPUT_OPEN) {
      LIB_INPUT_OPEN = false; LIB_INPUT_ERR = ""; LIB_INPUT_STAGE = ""; LIB_INPUT_TRACE = null;
    } else {
      LIB_INPUT_OPEN = true; LIB_INPUT_ERR = "";
      /* v227 — 지금 값(수동 저장값 또는 API 자동 추정값)을 (단계, 단계 흔적)으로 역산해 채워요
         3,210 → 데미안 710/1,000 · 500 → 아카이럼 0/500 · 4,500 → 루시드 0/1,000 · 0 → 반 레온 0/500 */
      var held0 = libHeldManual(libHeldCurName());
      if (held0 === null) {
        try {
          var eta0 = (window.CH5 && typeof window.CH5.libEta === "function") ? window.CH5.libEta() : null;
          if (eta0 && typeof eta0.held === "number") held0 = eta0.held;
        } catch (e0) {}
      }
      var sp0 = libSplitOf(held0 === null ? 0 : held0);
      LIB_INPUT_STAGE = sp0.id; LIB_INPUT_TRACE = sp0.traces;
    }
    try { if (root.CH5 && typeof root.CH5.notifyLibChange === "function") root.CH5.notifyLibChange(); } catch (e) {}
    if (LIB_INPUT_OPEN) {
      try {
        var el = root.document && root.document.getElementById ? root.document.getElementById("c5dLibHeldIn") : null;
        if (el && el.focus) el.focus();
      } catch (e2) {}
    }
    return LIB_INPUT_OPEN;
  }
  function libHeldCancel() {
    LIB_INPUT_OPEN = false; LIB_INPUT_ERR = ""; LIB_INPUT_STAGE = ""; LIB_INPUT_TRACE = null;
    try { if (root.CH5 && typeof root.CH5.notifyLibChange === "function") root.CH5.notifyLibChange(); } catch (e) {}
    return false;
  }
  /* v227 — 커스텀 보스 드롭다운에서 현재 퀘스트 선택 → 흔적값을 새 최대치(need)로 clamp 하고 다시 그려요 */
  function libHeldPick(arg) {
    var stageId = (arg && arg.getAttribute) ? arg.getAttribute("data-c5lq-val") : String(arg || "");
    var sid = libStageIdOf(stageId), need = libStageNeedOf(sid);
    var cur = LIB_INPUT_TRACE;
    try {
      if (arg && arg.closest) {
        var box = arg.closest(".c5d-libin");
        var inp = box && box.querySelector ? box.querySelector("[data-c5libheldin]") : null;
        if (inp) cur = inp.value;
      }
    } catch (e0) {}
    var rawC = String(cur == null ? "" : cur).trim().replace(/[,\s]/g, "");
    var n = /^-?\d+$/.test(rawC) ? parseInt(rawC, 10) : 0;
    if (!isFinite(n) || n < 0) n = 0;
    LIB_INPUT_STAGE = sid;
    LIB_INPUT_TRACE = Math.max(0, Math.min(need, n));
    try { if (window.C5_CALC && typeof window.C5_CALC.closeStageDds === "function") window.C5_CALC.closeStageDds(null); } catch (e1) {}
    try { if (root.CH5 && typeof root.CH5.notifyLibChange === "function") root.CH5.notifyLibChange(); } catch (e2) {}
    return { stage: LIB_INPUT_STAGE, trace: LIB_INPUT_TRACE, held: libJoinOf(LIB_INPUT_STAGE, LIB_INPUT_TRACE) };
  }
  /* v227 — 입력 중 실시간 미리보기: 누적 · 남은 흔적 · 예상 해방일
     inp: 입력 요소(또는 테스트용 문자열 값) */
  function libHeldTraceInput(inp) {
    var isEl = !!(inp && typeof inp === "object" && inp.value !== undefined);
    var val = isEl ? inp.value : (inp == null ? "" : String(inp));
    LIB_INPUT_TRACE = val;
    try {
      var box = (isEl && inp.closest) ? inp.closest(".c5d-libin") : null;
      var dd = box && box.querySelector ? box.querySelector(".c5lq-dd") : null;
      var sid = dd ? dd.getAttribute("data-c5lq-val") : libStageIdOf(LIB_INPUT_STAGE);
      var need = libStageNeedOf(sid);
      var raw = String(val).trim().replace(/[,\s]/g, "");
      var tr = /^-?\d+$/.test(raw) ? Math.max(0, Math.min(need, parseInt(raw, 10))) : 0;
      var sum = box && box.querySelector ? box.querySelector("[data-c5lq-sum]") : null;
      if (sum && _LIB_UI_B && _LIB_UI_C) sum.textContent = libHeldSumText(_LIB_UI_B, _LIB_UI_C, libJoinOf(sid, tr));
      /* 웹 문서가 없을 때(테스트)는 여기서 미리보기 텍스트를 돌려줘요 */
      if (!sum && _LIB_UI_B && _LIB_UI_C) return libHeldSumText(_LIB_UI_B, _LIB_UI_C, libJoinOf(sid, tr));
      return LIB_INPUT_TRACE;
    } catch (e) { return LIB_INPUT_TRACE; }
  }
  /* v227 — 입력칸을 벗어날 때 0~need 정수로 clamp 해 표시 */
  function libHeldTraceClamp(inp) {
    try {
      var isEl = !!(inp && typeof inp === "object" && inp.value !== undefined);
      var box = (isEl && inp.closest) ? inp.closest(".c5d-libin") : null;
      var dd = box && box.querySelector ? box.querySelector(".c5lq-dd") : null;
      var sid = dd ? dd.getAttribute("data-c5lq-val") : libStageIdOf(LIB_INPUT_STAGE);
      var need = libStageNeedOf(sid);
      var v0 = isEl ? inp.value : inp;
      var raw = String(v0 == null ? "" : v0).trim().replace(/[,\s]/g, "");
      var n = /^-?\d+$/.test(raw) ? Math.max(0, Math.min(need, parseInt(raw, 10))) : 0;
      if (isEl && inp.value !== undefined) inp.value = String(n);
      LIB_INPUT_STAGE = sid; LIB_INPUT_TRACE = n;
      var sum = box && box.querySelector ? box.querySelector("[data-c5lq-sum]") : null;
      if (sum && _LIB_UI_B && _LIB_UI_C) sum.textContent = libHeldSumText(_LIB_UI_B, _LIB_UI_C, libJoinOf(sid, n));
      return n;
    } catch (e) { return 0; }
  }
  function libHeldSave(btn) {
    var box = null, sid = LIB_INPUT_STAGE || "van-leon", raw = "";
    try {
      box = btn && btn.closest ? btn.closest(".c5d-libin") : null;
      if (!box) box = root.document && root.document.getElementById ? root.document.getElementById("c5dLibIn") : null;
      var dd = box && box.querySelector ? box.querySelector(".c5lq-dd") : null;
      if (dd) sid = dd.getAttribute("data-c5lq-val") || sid;
      var inp = box && box.querySelector ? box.querySelector("[data-c5libheldin]") : null;
      if (inp) raw = inp.value;
    } catch (e) {}
    var res = libHeldSetStageTrace(sid, raw);
    if (!res.ok) {
      LIB_INPUT_ERR = res.error;
      try {
        var er = box && box.querySelector ? box.querySelector(".c5d-libin-err") : null;
        if (er) er.textContent = res.error;
      } catch (e3) {}
    }
    return res;
  }
  /* 서버 DB(/api/state)의 lib_held_manual 을 이 기기 저장으로 반영 — 계산기와 무관 */
  function libHeldApplyServer(name, val) {
    if (val === null || val === undefined || val === "") return false;
    var n = Number(val);
    if (!isFinite(n) || n < 0 || n > 6500) return false;
    n = Math.round(n);
    var nm = String(name || libHeldCurName());
    var cur = libHeldInfo(nm);
    if (cur && cur.held === n) return false;
    try { dvSet(KEY_LIB_HELD, JSON.stringify({ name: nm, held: n, at: ymd(today()), db: 1 })); } catch (e) {}
    return true;
  }

  /* 해방: 남은 흔적 · 남은 주차 · 예상 해방일 */
  function libRange(B, c, lib) {
    var remain = Math.max(0, 6500 - c.lib.held);
    c.lib.remaining = remain;
    /* v226 — 현황판 「흔적 입력」 값이 있으면 계산기 상태(libEta)를 쓰지 않고 이 값으로 직접 계산 */
    var mhInfo = safe(function () { return libHeldInfo(String((B && B.data && B.data.name) || "")); }, null);
    if (mhInfo && !c.lib.done && num(c.lv) >= 255) {
      var mres = libManualCalc(B, c, mhInfo.held);
      if (mres) { applyManualRange(c, mhInfo.held, mres); return; }
    }
    if (typeof window !== "undefined" && window.CH5 && typeof window.CH5.libEta === "function") {
      var eta = safe(function () { return window.CH5.libEta(); }, null);
      if (eta && eta.endLabel) {
        c.lib.weeks = eta.weeks || 0;
        c.lib.end = eta.endLabel;
        c.lib.endDate = eta.endDate || "";      /* 44차 (v124) — 날짜 한 곳(libEta)에서만 */
        c.lib.weekly = eta.weekly || 0;
        /* 43차 (v123 P1) — 날짜(libEta)와 카드의 흔적 숫자가 다른 기준을 쓰지 않게
           해방 흔적도 libEta 가 쓴 값으로 맞춘다(현황판 ↔ 계산기 수치 통일) */
        if (typeof eta.held === "number" && eta.held >= 0) {
          c.lib.held = Math.max(0, Math.min(6500, Math.round(eta.held)));
          c.lib.remaining = Math.max(0, 6500 - c.lib.held);
        }
        if (eta.basis) c.lib.basis = eta.basis;
        c.lib.estimated = false;
        return;
      }
    }
    var out = null;
    if (B.CALC && B.CALC.liberation && typeof B.CALC.liberation.calc === "function") {
      out = safe(function () {
        var bosses = {};
        var cleared = lib.cleared || [];
        for (var i = 0; i < cleared.length; i++) {
          var rec = cleared[i];
          var b = B.CALC.liberation.bossByName ? B.CALC.liberation.bossByName(rec[0]) : null;
          if (!b) continue;
          bosses[b.id] = { difficulty: rec[1], party: 1, clearedThisWeek: true };
        }
        return B.CALC.liberation.calc({
          startDate: ymd(today()), heldTraces: c.lib.held, stage: "van-leon",
          genesisPass: c.lib.pass, bosses: bosses
        });
      }, null);
    }
    if (out && out.feasible && out.days !== null && num(out.weeklyGain) > 0) {
      var rows = out.weeks || [];
      c.lib.weeks = rows.length ? rows.length : 1;
      c.lib.end = out.endLabel || "";
      c.lib.endDate = out.endDate || "";
      c.lib.weekly = num(out.weeklyGain) + num(out.monthlyGain);
      c.lib.estimated = false;
      return;
    }
    /* 이번 주 격파 기록이 없으면 '검밑솔 주간' 기준으로만 안내 (패스 3배 → 1,410 / 1배 → 470) */
    var base = c.lib.pass ? 1410 : 470;
    c.lib.base = base;
    c.lib.weeks = remain > 0 ? Math.ceil(remain / base) : 0;
    c.lib.weekly = base;
    c.lib.estimated = true;
    if (remain > 0) {
      /* 다음 주간 초기화(목요일)부터 세어 마지막 주 목요일을 예상일로 */
      var t0 = today();
      var add = (4 - t0.getDay() + 7) % 7;
      if (!add) add = 7;
      var endD = addDays(t0, add + (c.lib.weeks - 1) * 7);
      c.lib.end = dateLabel(endD);
      c.lib.endDate = ymd(endD);
    }
    if (!c.lib.basis) c.lib.basis = "이번 주 격파 기록 없음";
  }

  function sumLevels(a) {
    var s = 0;
    for (var i = 0; i < (a || []).length; i++) s += num(a[i].level);
    return s;
  }
  /* v217 — 심볼 특성치(symbol_force) 합 — 아케인포스·어센틱포스 표시용 */
  function symPowOf(a) {
    var s = 0;
    for (var i = 0; i < (a || []).length; i++) s += num((a[i] || {}).force);
    return s;
  }
  /* 심볼 총 만렙 — C5_CALC.symbols.REGIONS 의 타입별 지역 수 × 만렙. 없으면 기본값(120·66·22) */
  function symMaxTotals(B) {
    var out = { arcane: 120, authentic: 66, grand: 22 };
    try {
      var regs = (B && B.CALC && B.CALC.symbols && B.CALC.symbols.REGIONS) || null;
      if (regs && regs.length) {
        var arc = 0, aut = 0, gr = 0, i;
        for (i = 0; i < regs.length; i++) {
          var t = String(regs[i].type || "");
          var mx = 0;
          try { if (typeof B.CALC.symbols.maxLevel === "function") mx = num(B.CALC.symbols.maxLevel(t)); } catch (e) { mx = 0; }
          if (!mx) mx = t === "arcane" ? 20 : 11;
          if (t === "arcane") arc += mx;
          else if (t === "authentic") aut += mx;
          else if (t === "grand") gr += mx;
        }
        if (arc) out.arcane = arc;
        if (aut) out.authentic = aut;
        if (gr) out.grand = gr;
      }
    } catch (e2) {}
    return out;
  }
  function nextTarget(cur, list) {
    for (var i = 0; i < list.length; i++) if (cur < list[i]) return list[i];
    return list[list.length - 1];
  }
  /* 티어 산출 — 점수 + 힐데 게이트 (수동 점수·티어 보정용, #82522) */
  function gateOkOf(res, n) {
    if (!res || !res.tiers || !res.tiers.length) return true;
    for (var i = 0; i < res.tiers.length; i++) if (res.tiers[i].n === n) return !!res.tiers[i].gateOk;
    return true;
  }
  function tierInfoFrom(pts, res) {
    var tier = null, blocked = null, next = null, i, T;
    for (i = 0; i < TIERS.length; i++) {
      T = TIERS[i];
      if (!T.point || T.rank) continue;
      if (pts < T.point) break;
      if (!T.hilde || gateOkOf(res, T.n)) tier = { n: T.n, name: T.name, point: T.point };
      else if (!blocked) blocked = { n: T.n, name: T.name, hilde: T.hilde, label: HILDE_KR[T.hilde] };
    }
    for (i = 0; i < TIERS.length; i++) {
      T = TIERS[i];
      if (!T.point || T.rank) continue;
      if (pts < T.point) { next = { n: T.n, name: T.name, point: T.point, need: T.point - pts, hilde: T.hilde || null }; break; }
    }
    return { tier: tier, blocked: blocked, next: next };
  }
  /* 54차 (v134) — 직접 고른 티어 «다음 칸»은 점수가 아니라 티어 순서로 잡아요.
     · 전에는 점수 기준 「다음 티어」가 그대로 남아, 점수 50,000 + 직접 고른 챌린저에서
       「현재 챌린저 · 다음 마스터까지 20,000점」처럼 «아래 티어»를 다음이라고 가리켰어요. */
  function nextTierAbove(n, pts) {
    for (var i = 0; i < TIERS.length; i++) {
      var T = TIERS[i];
      if (!T.point || T.rank) continue;
      if (T.n > n) return { n: T.n, name: T.name, point: T.point, need: Math.max(0, T.point - num(pts)), hilde: T.hilde || null };
    }
    return null;
  }

  function tierAt(p) {
    var t = null;
    for (var i = 0; i < TIERS.length; i++) {
      var x = TIERS[i];
      if (!x.point) continue;
      if (p >= x.point) t = x;
    }
    return t ? { n: t.n, name: t.name, point: t.point } : null;
  }
  function nextTier(p) {
    for (var i = 0; i < TIERS.length; i++) {
      var x = TIERS[i];
      if (!x.point) continue;
      if (p < x.point) return { n: x.n, name: x.name, point: x.point, need: x.point - p, hilde: x.hilde || null };
    }
    return null;
  }
  /* C5_CALC 이 없을 때의 레벨 미션 포인트(1.2.209 시즌5 식과 동일) */
  function levelPoints(lv, exp) {
    lv = num(lv); exp = num(exp);
    if (!lv || lv < 260) return 0;
    var total = 0;
    for (var l = 260; l <= 295; l++) {
      var steps = (l >= 290 && l < 295) ? [0, 20, 40, 60, 80] : (l >= 285 && l < 290 ? [0, 50] : [0]);
      for (var i = 0; i < steps.length; i++) {
        if (l < lv || (l === lv && steps[i] <= exp)) total += rowPoint(l, steps[i]);
      }
    }
    return total;
  }
  function rowPoint(l, t) {
    if (l === 260) return 3000;
    if (l < 270) return 300;
    if (l < 275) return 700;
    if (l < 280) return 1000;
    if (l < 285) return 1500;
    if ((l === 285 || l === 290) && t === 0) return 2000;
    if (l < 290) return 1000;
    if (l < 293 || (l === 293 && t === 0)) return 600;
    if (l < 295) return 800;
    return 1000;
  }

  /* ── 4. 아이콘 헬퍼 (C5_ICONS data URI 만) ────────────────────────────── */
  function iconOf(B, group, key) {
    var g = B.ICONS ? B.ICONS[group] : null;
    if (!g || !key) return "";
    var it = g[key];
    return (it && it.icon) || "";
  }
  function tierImg(B, key) {
    var src = iconOf(B, "tiers", key);
    return src ? '<img src="' + src + '" alt="" loading="lazy">' : '<span class="c5d-tno">' + esc(key) + '</span>';
  }
  var BOSS_ALIAS = {
    "가디언 엔젤 슬라임": "가엔슬", "가엔슬": "가엔슬",
    "선택받은 세렌": "세렌", "세렌": "세렌",
    "감시자 칼로스": "칼로스", "칼로스": "칼로스",
    "최초의 대적자": "대적자", "대적자": "대적자",
    "찬란한 흉성": "찬란한 흉성", "흉성": "찬란한 흉성",
    "진힐라": "진 힐라", "진 힐라": "진 힐라"
  };
  /* v146 — 주간 결정석 한도(주 12칸)에 세는 보스는 «주간 보스»만.
     일간 보스(반 레온·아카이럼·자쿰·혼테일·힐라 노멀·매그너스 이지/노멀·핑크빈 노멀·카웅·
     파풀라투스 이지/노멀·피에르·반반·블러디 퀸·시그너스)와 시즌 보스(힐데)는 결정석 칸을 쓰지 않아요.
     ※ 이름·난이도는 넥슨 스케줄러 cleared «보스|난이도» 표기 기준 */
  var WEEKLY_CRYSTAL = {
    "매그너스": { diff: ["hard"] },        /* 하드만 주간 결정석 */
    "파풀라투스": { diff: ["chaos"] },     /* 카오스만 */
    "벨룸": { diff: ["chaos"] },           /* 카오스만 */
    "스우": 1, "데미안": 1, "루시드": 1, "윌": 1, "더스크": 1, "진 힐라": 1, "진힐라": 1, "듄켈": 1,
    "가엔슬": 1, "가디언 엔젤 슬라임": 1, "세렌": 1, "선택받은 세렌": 1, "칼로스": 1, "감시자 칼로스": 1,
    /* v174 — 듄켈은 주간 결정석 보스라 넣고, 검은 마법사는 월간이라 주간 12칸에서 빼요 */
    "카링": 1, "림보": 1, "발드릭스": 1, "대적자": 1, "최초의 대적자": 1,
    "찬란한 흉성": 1, "흉성": 1, "메이린": 1, "유피테르": 1, "카이": 1,
    /* v186 — 벨로나(이지/노멀/하드)도 주간 결정석 12칸 대상 — 누락으로 12/12에 빈 ✓ 1칸이 생겼어요 */
    "벨로나": 1
  };
  function isWeeklyCrystalBoss(name, diff) {
    var nm = String(name || "").replace(/\s+/g, " ").trim();
    var key = BOSS_ALIAS[nm] || nm;
    var rule = WEEKLY_CRYSTAL[nm] || WEEKLY_CRYSTAL[key];
    if (!rule) return false;
    if (rule === 1) return true;
    var df = String(diff || "").toLowerCase();
    for (var i = 0; i < rule.diff.length; i++) if (rule.diff[i] === df) return true;
    return false;
  }
  function bossPortrait(B, name) {
    var g = (B.ICONS && B.ICONS.bosses) || {};
    var nm = String(name || "").replace(/\s+/g, " ").trim();
    var key = BOSS_ALIAS[nm] || nm;
    if (g[key] && g[key].portrait) return g[key].portrait;
    for (var k in g) {
      if (!g[k] || !g[k].portrait) continue;
      var kk = String(k).replace(/\s+/g, "");
      if (kk && String(key).replace(/\s+/g, "").indexOf(kk) >= 0) return g[k].portrait;
    }
    return "";
  }
  function symIcon(B, s) {
    if (s && s.icon) return "api/img?url=" + encodeURIComponent(s.icon);
    var g = (B.ICONS && B.ICONS.symbols) || {};
    var key = String((s && s.name) || "").replace(/\s+/g, "");
    if (!g[key]) {
      var alt = String(SYM_ALIAS[key] || "").replace(/\s+/g, "");
      if (alt && g[alt]) key = alt;
    }
    if (g[key] && g[key].icon) return g[key].icon;
    return "";
  }
  /* 스킬 아이콘 — API 실아이콘(iconUrl / B.data.skill_icons) 우선, 없으면 c5_skill_icons.js, 없으면 글자 타일
     36차: 매칭을 한 단계 넓힌다 — 4차/하이퍼/5차/6차/링크가 모두 skill_icons 에 들어오므로
       · 공백 차이 · 끝의 「VI」 유무 · 「A / B」 묶음 이름의 첫 스킬
       · 서로 포함 관계(코어 이름 「레이징 블로우 VI 강화」 등)까지 본다
     매번 수백 개를 훑지 않도록 정규화 인덱스를 B(렌더 1회)에 캐시해요. */
  function skillIndex(B) {
    if (B && B._ski) return B._ski;
    var m = (B && B.data && B.data.skill_icons) || {};
    var idx = {}, k, n;
    for (k in m) {
      if (!Object.prototype.hasOwnProperty.call(m, k)) continue;
      n = normSkill(k);
      if (n && !idx[n]) idx[n] = m[k];
    }
    try { B._ski = idx; } catch (e) {}
    return idx;
  }
  function findApiSkillIcon(B, name) {
    var m = (B && B.data && B.data.skill_icons) || null;
    if (!m || !name) return "";
    var s = String(name).trim();
    if (!s) return "";
    if (m[s]) return m[s];
    var head = s.split("/")[0].trim();
    var cands = [head, head + " VI", s + " VI"];
    var i, n;
    for (i = 0; i < cands.length; i++) {
      if (cands[i] && m[cands[i]]) return m[cands[i]];
    }
    var idx = skillIndex(B);
    for (i = 0; i < cands.length; i++) {
      n = normSkill(cands[i]);
      if (n && idx[n]) return idx[n];
    }
    /* 서로 포함 관계 — 짧은 쪽이 「레이징 블로우」처럼 실제 스킬명이면 그걸 쓴다 */
    var best = "", bestLen = 999;
    for (i = 0; i < cands.length; i++) {
      n = normSkill(cands[i]);
      if (!n || n.length < 2) continue;
      for (var k in idx) {
        if (!Object.prototype.hasOwnProperty.call(idx, k) || k.length < 2) continue;
        if (k.indexOf(n) >= 0 || n.indexOf(k) >= 0) {
          if (k.length < bestLen) { best = idx[k]; bestLen = k.length; }
        }
      }
      if (best) return best;
    }
    return "";
  }
  /* 글 안에 들어 있는 스킬명을 찾아 그 아이콘을 준다 — 공백 무시(엔드게임 ↔ 엔드 게임) 포함 */
  function iconInText(B, text) {
    var t = String(text || "");
    if (!t) return "";
    var nt = normSkill(t);
    var m = (B && B.data && B.data.skill_icons) || {};
    var best = "", bestLen = 1;
    for (var k in m) {
      if (!Object.prototype.hasOwnProperty.call(m, k)) continue;
      var nm = String(k).replace(/\s*VI$/i, "").trim();
      var nn = normSkill(nm);
      if (nn.length < 2 || nn.length <= bestLen) continue;
      if (t.indexOf(nm) >= 0 || (nt && nt.indexOf(nn) >= 0)) { best = m[k]; bestLen = nn.length; }
    }
    return best;
  }
  var _SKILL_ALIAS = {
    "링 액티베이션": "리스트레인트 링", "시드링": "리스트레인트 링",
    "엔버 링크": "소울 컨트랙트", "엔젤릭버스터 링크": "소울 컨트랙트",
    "오버 드라이브": "오버드라이브", "레디 투 다이": "레디투다이",
    "메용": "메이플 용사", "메용2": "메이플월드 여신의 축복",
    "쓸샤": "쓸만한 샤프 아이즈", "쓸컴": "쓸만한 컴뱃 오더스",
    "쓸어블": "쓸만한 어드밴스드 블레스", "쓸윈부": "쓸만한 윈드 부스터",
    "쓸미스": "쓸만한 미스틱 도어", "쓸하바": "쓸만한 하이퍼 바디",
    "에르다": "에르다 노바", "에르다노바": "에르다 노바",
    "창룡파천검": "창룡파천검 : 만참", "망혼검 절기": "망혼검 절기 : 심검"
  };
  var _hxAllMap = null;
  function hexaGlobalIcon(name) {
    if (!_hxAllMap) {
      _hxAllMap = {};
      var all = root.C5_JOBS_HEXA || {};
      var keys = Object.keys(all);
      for (var i = 0; i < keys.length; i++) {
        var cs = (all[keys[i]] && all[keys[i]].cores) || [];
        for (var j = 0; j < cs.length; j++) {
          var c = cs[j];
          var cn = c && (c.n || c[1]), cu = c && (c.url || c[2]);   /* v188 — 객체 cores · 옛 배열 cores 둘 다 */
          if (!cn || !cu) continue;
          var url = /^https?:/.test(cu) ? cu : ("https://maplescouter.com" + cu);
          var pts = String(cn).split("/");
          for (var k = 0; k < pts.length; k++) _hxAllMap[normSkill(pts[k])] = url;
          _hxAllMap[normSkill(cn)] = url;
        }
      }
    }
    var n = normSkill(name);
    if (_hxAllMap[n]) return _hxAllMap[n];
    var nNoVi = normSkill(String(name || "").replace(/\s*VI\s*$/i, ""));
    return _hxAllMap[nNoVi] || "";
  }
  function skIcon(B, name, cls, iconUrl) {
    var raw = String(name || "").trim();
    var ch = esc((raw || "?").slice(0, 1));
    var aliased = _SKILL_ALIAS[raw] || raw;
    var u = iconUrl || findApiSkillIcon(B, raw) || (aliased !== raw ? findApiSkillIcon(B, aliased) : "");
    if (u) {
      var src = /^data:|^api\//.test(u) ? u : ("api/img?url=" + encodeURIComponent(u));
      return '<img class="c5d-ski' + (cls ? " " + cls : "") + '" src="' + esc(src) + '" alt="" onerror="this.style.display=\'none\'">';
    }
    var uri = "";
    try { if (B.SKILL) uri = B.SKILL(raw) || (aliased !== raw ? B.SKILL(aliased) : "") || B.SKILL(raw.replace(/\s*VI\s*$/i, "")); } catch (e) { uri = ""; }
    if (!uri) {
      var hxU = hexaGlobalIcon(raw) || (aliased !== raw ? hexaGlobalIcon(aliased) : "");
      if (hxU) return '<img class="c5d-ski' + (cls ? " " + cls : "") + '" src="' + esc(hxU) + '" alt="" loading="lazy" onerror="this.style.display=\'none\'">';
      if (/헥사스탯/.test(raw)) return '<img class="c5d-ski' + (cls ? " " + cls : "") + '" src="' + HEXA_STAT_ICON + '" alt="">';   /* v190 — 헥사스탯은 실제 HEXA 스탯 아이콘 */
      if ((raw.indexOf("/") >= 0 || raw.indexOf("·") >= 0) && !iconUrl) {
        var sp = raw.split(/[\/·]/), pfx = (sp[0].trim().match(/^(\S+\s+)/) || ["", ""])[1];
        for (var si = 0; si < sp.length; si++) {
          var pt = sp[si].trim();
          if (!pt) continue;
          var r1 = skIcon(B, pt, cls);
          if (r1.indexOf("c5d-ski-t") < 0) return r1;
          if (si > 0 && pfx && pt.indexOf(pfx.trim()) < 0) {
            var r2 = skIcon(B, pfx + pt, cls);
            if (r2.indexOf("c5d-ski-t") < 0) return r2;
          }
        }
      }
      return '<span class="c5d-ski c5d-ski-t" title="' + esc(raw) + '">' + ch + "</span>";
    }
    return '<img class="c5d-ski' + (cls ? " " + cls : "") + '" src="' + uri + '" alt="" onerror="this.style.display=\'none\'">';
  }

  /* ── 5. 공통 조각 ────────────────────────────────────────────────────── */
  function sectionHead(icon, title, sub, right) {
    return '<div class="c5d-sec-h"><span class="c5d-si">' + icon + '</span>'
      + '<h3>' + title + '</h3>'
      + (sub ? '<span class="c5d-ss">' + sub + '</span>' : '')
      + (right ? '<span class="c5d-sr">' + right + '</span>' : '')
      + '</div>';
  }
  function section(icon, title, sub, body, cls, right, cardCls) {
    return '<section class="c5d-sec' + (cls ? " " + cls : "") + '">'
      + sectionHead(icon, title, sub, right)
      + '<div class="c5d-card' + (cardCls ? " " + cardCls : "") + '">' + body + '</div></section>';
  }
  /* 랭킹 표기 — 월드군별로 나뉘는 기준 (트랙1 P1)
     챌1~3과 챌4는 슈퍼챌린저·챌린저 경계가 달라서 한 줄로 뭉쳐 쓰면 틀려요. */
  var RANK_NOTE = "1~3월드 슈챌 1~999위 · 챌린저 1,000위~<br>4월드 슈챌 1~50위 · 챌린저 51위~";
  /* 11단계 티어 뱃지 줄 — 슈퍼챌린저까지 전부 C5_ICONS
     64차 (v151) — 표시 전용이에요. 아이콘을 눌러 수동 티어를 고정하던 기능을 없앴어요(사용자 지시 «저거 눌러서 활성화하게하지말고»).
     · «현재» 뱃지와 컬러 활성화(on/cur)는 항상 계산 점수 기준 티어와 100% 같아요. */
  function tierStrip(B, cur, c) {
    var gw = !!(c && c.generalWorld === true);
    /* 43차 (v123 P0) — 일반 월드 캐릭터에는 챌린저스 티어 «사다리»를 그리지 않아요.
       (예전에는 「티어를 매기지 않아요」 안내 아래에 브론즈~챌린저 10개 아이콘이 그대로 남아
        등록하면 바로 티어가 계산되는 것처럼 보였어요.) */
    /* v173 — 일반 월드: 챌린저스 티어 뱃지·사다리·랭킹 안내는 챌섭 전용이라 아예 그리지 않아요 */
    if (gw) return "";
    var h = '<div class="c5d-tiers">';
    var achv = num(cur);
    for (var i = 0; i < TIERS.length; i++) {
      var t = TIERS[i];
      var cls = "c5d-tb";
      if (t.rank) cls += (achv >= 10 ? " next" : "");
      else if (cur && t.n === cur) cls += " cur";
      else if (achv && t.n <= achv) cls += " on";
      var selTxt = (cur && t.n === cur) ? "현재" : "";
      h += '<span class="' + cls + '"'
        + ' title="' + esc(t.name) + (t.point ? " · " + comma(t.point) + "점" : " · 랭킹 — " + esc(String(RANK_NOTE).replace(/<br\s*\/?>/gi, " "))) + '">'
        + tierImg(B, t.key)
        + '<em>' + esc(t.short || t.name) + '</em>'
        + (selTxt ? '<i class="c5d-tbsel">' + selTxt + '</i>' : '')
        + '</span>';
    }
    h += "</div>";
    /* 63차 (v148) — 티어 사다리 바로 아래 «⚔️ 클리어 보스 입력» 버튼 (기존 «내 점수» 입력칸 자리)
       · 누르면 #c5bossm 팝업이 열려 계산기 «목표 보스 미션»과 같은 4열 타일로 클리어한 보스를 찍어요
       · 내 점수 직접 입력(숫자칸)은 폐지했어요(사용자 지시 «점수빼고») */
    if (c && c.generalWorld !== true) h += bossInputHtml(c);
    /* 64차 (v151) — 수동 티어 고정 안내·«자동으로» 칩을 모두 뺐어요. 랭킹 안내만 남겨요. */
    h += '<div class="c5d-tiers-h c5d-tiers-rank">· 랭킹 — ' + RANK_NOTE + '</div>';   /* v160 — RANK_NOTE 의 <br> 를 esc() 로 이스케이프해 글자로 보이던 것 수정 */
    return h;
  }

  /* 약어·용어 — 인라인 툴팁(점선 밑줄) + 접이식 용어 풀이 카드 */
  function gloss(html, tip) {
    return '<span class="c5d-abbr" title="' + esc(tip) + '">' + html + '</span>';
  }
  var GLOSSARY = [
    ["여명", "여명 장신구 4부위 — 트왈마·에스텔라·가엔링·데브펜"],
    ["칠흑", "칠흑의 보스 세트 — 마깃안·거공·루컨마·커포링 등"],
    ["주보", "주간 보스 — 목요일 0시 초기화, 주 12마리까지"],
    ["환산", "환산주스탯 — 장비·스탯을 보스 기준 환산으로 비교한 값"],
    ["헥사환산", "6차 헥사코어 강화를 반영한 환산"],
    ["보스컷", "지금 스펙(환산·헥사환산)으로 잡을 수 있는 최고 보스 기준"],
    ["HEXA", "6차 전직 헥사 매트릭스 — 6차 코어 강화"],
    ["오리진", "6차 오리진 스킬 — 6분(360초) 쿨"],
    ["어센트", "6차 어센트 스킬 — 4분(240초) 쿨"],
    ["시드링", "리스트레인트 링·웨폰퍼프 링 등 극딜용 반지"],
    ["강코 30렙", "강화 코어 30레벨 달성 상태에서 시작"],
    ["검밑솔", "검은 마법사·스우·데미안·루시드·윌 주간 보스"],
    ["챌섭", "챌린저스 월드 — 시즌 서버(에오스·헬리오스·챌린저스 제외 일반 월드 리프 가능)"],
    ["하이퍼스탯", "레벨업으로 얻는 하이퍼 스탯 포인트 배분(200P)"]
  ];
  function glossaryCard() {
    var h = '<details class="c5d-det c5d-hexacc"><summary><span>📖 용어 풀이</span><b>' + GLOSSARY.length + '개</b><i>펼치기</i></summary><div class="c5d-detbody"><div class="c5d-gloss">';
    for (var i = 0; i < GLOSSARY.length; i++) {
      h += '<div><b>' + esc(GLOSSARY[i][0]) + '</b>' + esc(GLOSSARY[i][1]) + '</div>';
    }
    return h + '</div></div></details>';
  }

  /* ── 6. 캐릭터 카드 ──────────────────────────────────────────────────── */
  /* 52차 (v131 P1) — 화면 레벨(수동)과 API 레벨이 다른 상태인가?
     · mergeManualBuild(수동 우선)는 level=수동, apiLevel=API 를 함께 넣어요.
     · 이때 EXP·심볼 타일 같은 «API 기록» 값을 수동 레벨 값처럼 섞으면
       「수동 Lv.260 인데 EXP 30%·심볼 1200」처럼 레벨이 다른 두 기록이 한 줄에 붙어요. */
  function manualLvMix(d){
    if (!d) return false;
    var api = num(d.apiLevel), lv = num(d.level);
    return d.manual === true && api > 0 && lv > 0 && lv !== api;
  }
  /* 56차 (v137 P1) — 카드 단위 «출처(수동/API/혼합)» 배지.
     · 수동 레벨(Lv.260)과 API 기록(Lv.275)이 함께 화면에 있을 때, 어느 카드의 숫자가 무엇을
       보고 만든 값인지 카드 머리에서 바로 읽히도록 해요.
     · kind: 'lv'(레벨·점수) · 'sym'(심볼) · 'boss'(스케줄러) · 'lib'(해방) · 'tier'(티어 카드) */
  function srcChip(B, kind, c){
    var d = B && B.data;
    if (!d) return "";
    /* v226 — 현황판 「흔적 입력」으로 저장한 보유 흔적이면 출처 배지를 «직접 입력»으로 */
    if (kind === "lib" && c && c.lib && c.lib.manualHeld) {
      return '<span class="c5d-src man" title="' + esc("직접 입력한 보유 흔적 " + comma(c.lib.held) + " 기준으로 계산한 카드예요 — 해방 계산기와 따로 저장돼요") + '">직접 입력</span>';
    }
    var manOnly = d.manualOnly === true;
    var mix = manualLvMix(d);
    var lv = num(d.level), api = num(d.apiLevel);
    var o;
    if (kind === "tier" && c && c.pointsManual){
      o = { t: "수동 점수", k: "man", tip: "기준 점수 " + comma(c.pointBase) + "점(직접 입력) + 이후 레벨·보스 증가분으로 그린 카드예요" };
    } else if (kind === "tier" && c && c.bossManCount > 0){
      o = { t: "수동 보스 " + c.bossManCount + "종", k: "man", tip: "「클리어 보스 입력」 " + c.bossManCount + "종(보스 미션 " + comma(c.bossManPoint) + "점) + 레벨·보스·API 격파 기록으로 계산했어요" };
    } else if (manOnly){
      o = { t: "수동 입력", k: "man", tip: "게임 기록 없이 직접 넣은 레벨만으로 그린 카드예요" };
    } else if (mix){
      if (kind === "sym") o = { t: "API 기록", k: "api", tip: "심볼 수치는 API Lv." + api + " 때 게임 기록 그대로예요 — 수동 레벨로 다시 계산하지 않아요" };
      else if (kind === "boss") o = { t: "API 기록", k: "api", tip: "이번 주 격파·결정석은 API 스케줄러 기록 그대로예요(수동 레벨과 무관)" };
      else if (kind === "lib") o = { t: "수동 Lv + API", k: "mix", tip: "해방 흔적은 API·계산기 기록, 레벨 게이트는 화면 레벨(수동 Lv." + lv + ") 기준이에요" };
      else o = { t: "수동 Lv + API", k: "mix", tip: "레벨·점수는 수동 Lv." + lv + ", EXP·보스 기록은 API Lv." + api + " 기록이에요" };
    } else {
      o = { t: "API", k: "api", tip: "API Lv." + (lv || "—") + " 기록 기준 카드예요" };
    }
    return '<span class="c5d-src ' + o.k + '" title="' + esc(o.tip) + '">' + esc(o.t) + '</span>';
  }
  /* 64차 (v151) — 0차 스킬(챌린저스 버프) 자동 티어 배지·안내는 더 이상 쓰지 않아요.
     현재 티어는 레벨 점수 + 클리어 보스 입력 합산 점수 하나로만 매겨요 (v193 — 주간 미션 포인트 0점)
     (사용자 지시 «밑에클리어보스입력한거로반영되게해라» · 계산과 어긋나는 덮어쓰기 금지). */
  function buffTierView(c){ return null; }
  function buffTierBadge(c){ return ""; }
  function buffTierLine(c){ return ""; }
  /* 54차 (v134) — 이 기기에 «마지막으로 등록했던» 캐릭터 이름이 있는지.
     등록 취소 뒤에는 비어 있으므로 «지난번에 등록한 캐릭터로 시작해요»를 띄우지 않아요. */
  function hasSavedChar() {
    try { return !!(root.CH5 && typeof root.CH5.savedChar === "function" && root.CH5.savedChar()); } catch (e) { return false; }
  }
  function silhouette() {
    return '<svg class="c5d-sil" viewBox="0 0 100 100" aria-hidden="true" focusable="false">'
      + '<circle cx="50" cy="33" r="16" fill="#212121" stroke="#383838" stroke-width="1.5"/>'
      + '<path d="M16 98c0-18.5 15.2-33 34-33s34 14.5 34 33z" fill="#212121" stroke="#383838" stroke-width="1.5"/>'
      + '<path d="M50 70v28" stroke="#2f2f2f" stroke-width="1"/>'
      + '</svg>';
  }

  /* 63차 (v148) — «⚔️ 클리어 보스 입력» 버튼 (기존 «내 점수» 직접 입력칸을 대신하는 자리 · 티어 사다리 바로 아래)
     · «아이템 탭 ✨ 추천받기» 와 같은 검버 배너 모양 — 누르면 #c5bossm 팝업(계산기 «목표 보스 미션»과 같은 4열 타일)
     · 찍는 순간 자동 저장·점수 반영 · 체크한 보스가 있으면 개수·보스 점수 요약과 작은 초기화 버튼을 옆에 둬요 */
  function bossInputHtml(c) {
    if (c && c.generalWorld === true) return "";
    /* v149 — API 클리어 기록을 불러와 체크된 상태로 보여 주므로 요약은 API 포함 최종 선택 기준이에요 */
    var n = num(c && c.bossEffCount), pt = num(c && c.bossEffPoint);
    var has = n > 0;
    var touched = num(c && c.bossManRawCount) > 0;
    return '<div class="c5d-bossin' + (has ? ' has' : '') + '">'
      + '<button type="button" class="c5d-bossin-btn" data-c5bossopen="1" aria-haspopup="dialog" aria-controls="c5bossm" title="클리어한 보스를 난이도까지 찍으면 그 이하 난이도와 합쳐서 보스 미션 점수를 계산해요">⚔️ 클리어 보스 입력</button>'
      + (touched ? '<button type="button" class="c5d-bossin-clr" data-c5bossclear="1" title="직접 바꾼 클리어 보스 입력을 지우고 API 기록 기준으로 돌아가요">초기화</button>' : '')
      + '</div>'
      + '<div class="c5d-bossin-sum">' + (has
          ? '· 체크한 보스 <b>' + n + '종</b> · 보스 미션 <b>+' + comma(pt) + '점</b>'
          : '· 체크한 보스 없음 — 클리어한 보스를 찍으면 점수가 정확해져요') + '</div>'
      + '<div class="c5d-bossin-note">· 클리어한 보스를 찍으면 레벨·보스 점수까지 자동 계산돼요</div>';
  }
  /* v252 — 미니멀 카드 (미등록·빈 기본 화면 전용)
     사용자 지시: 「미니멀카드만뜨개하면될거같은데」 · 「챌섭앱 로딩중일 가운데에 원형 게이지로딩창」 통합 개편
     · 루비 단풍잎 아이콘 + 제목 + 인라인 닉네임 입력/빨간 조회 버튼 + 한 줄 안내만
     · 12/17 생성 배지 · 오픈 전 문구 · 점선 빈 4칸 · 티어 뱃지 줄/랭킹 · 하단 줄글 3문단 제거 */
  function minimalCard(){
    var h = '<section class="c5d-sec c5d-sec-first c5d-minsec" aria-label="캐릭터 검색">'
      + '<div class="c5d-mincard">'
      + '<img class="c5d-minlogo" src="assets/icon-192.png?v=262" alt="메이플 가이드" aria-hidden="true">'
      + '<h2 class="c5d-minttl">닉네임을 검색해 시작해요</h2>'
      + '<div class="c5d-minform">'
      + '<input type="text" class="c5d-mininp" id="mnick" name="mnick" placeholder="캐릭터 닉네임" autocomplete="off" spellcheck="false" maxlength="24" enterkeyhint="search" aria-label="캐릭터 닉네임"'
      + ' onkeydown="if(window.C5_MINQ&&window.C5_MINQ.enter)window.C5_MINQ.enter(event)">'
      + '<button type="button" class="c5d-minbtn" id="mnickbtn" data-mnq="1" onclick="if(window.C5_MINQ&&window.C5_MINQ.go)window.C5_MINQ.go()">조회</button>'
      + '</div>'
      + '<div class="c5d-minhelp">레벨·전투력·보스·환산을 한 번에 보여 드려요</div>'
      + '</div></section>';
    return h;
  }
  /* v252 — 미니멀 카드 단독 모드: 등록된 캐릭터도, 수동 레벨도 없을 때 (!D() && !manualLv()) */
  function bareMode(B){
    if (B && B.data) return false;
    try {
      if (root.CH5 && typeof root.CH5.manualLevel === "function" && Number(root.CH5.manualLevel()) > 0) return false;
    } catch (eMv) {}
    return true;
  }
  function charCard(B, c) {
    var d = B.data;
    if (!d) return minimalCard();
    var d0 = d;
    var img = d0.image ? "api/img?url=" + encodeURIComponent(d0.image) : "";
    var preset = d0.preset || {};
    var hexa = d0.hexa || {};
    var manualOnly = d0.manualOnly === true;   /* 상단 수동입력으로만 레벨을 넣은 상태 */
    var generalWorld = c.generalWorld === true; /* 일반 월드 캐릭 — 챌섭 시즌 밖 (#82491) */
    /* 직업 — 카드 정체성은 API 직업. 직접 고른 직업은 칩으로만 구분한다 (트랙1 P0)
       57차 (v138 P1) — API 가 하위 전직명(파이터·크루세이더·클레릭 등)을 내려도 카드에는
       최종 직업명(히어로·비숍 등)으로 적는다(직업 고르기·직업정보와 같은 이름). */
    var jobApi = finalJobOf(String(d0.jobApi || "")).name || String(d0.jobApi || "");
    var jobEff = finalJobOf(String(d0.job || "")).name || String(d0.job || "");
    var jobPicked = (d0.jobManual === true && !!jobApi && jobApi !== jobEff);
    var jobShown = jobApi || jobEff;
    var chips = "";
    chips += '<span class="c5d-lv">Lv.' + (d0.level ? esc(d0.level) : "—") + '</span>';
    /* 52차 (v131 P1) — 수동 레벨 모드에서 «API 캐릭터의 EXP%»를 수동 레벨 값처럼 붙여 쓰지 않아요.
       · mergeManualBuild 는 level=수동, apiLevel=API 레벨을 같이 넣는다 — 둘이 다르면
         EXP 는 «API 레벨 시점 값»이므로 기준을 붙여 분리 표기한다(수동 레벨 기준 EXP 는 알 수 없어요). */
    var lvMix0 = manualLvMix(d0);
    if (typeof d0.exp !== "undefined") chips += lvMix0
      ? ('<span class="c5d-cp" title="EXP 는 API Lv.' + num(d0.apiLevel) + ' 시점 값이에요 — 수동 Lv.' + num(d0.level) + ' 기준 EXP 는 게임 기록에 없어요">EXP <b>'
        + esc(fixExp(d0.exp)) + '%</b><i class="c5d-est2"> · API Lv.' + num(d0.apiLevel) + ' 기준</i></span>')
      : ('<span class="c5d-cp">EXP <b>' + esc(fixExp(d0.exp)) + '%</b></span>');
    if (d0.combat) {
      /* 43차 (v123 P1) — 「· 최근 접속」 라벨만 있고 날짜가 비어 있던 칸.
         오픈 API에는 «최근 접속일» 필드가 없으므로, 실제로 받은 <b>데이터 기준일</b>을 명시해요. */
      var seenTxt = shortDate(d0.date || "");
      /* v154 — 환산에 쓴 장비 프리셋(보스 세팅 P2)이 지금 접속한 장비와 다르면, API 전투력 대신
         그 프리셋 기준으로 계산한 전투력을 보여 줘요. 같으면 API 전투력 그대로(오차 0). */
      var cpShow = d0.combat, cpBoss = false, cpBaseN = 0, cpNobN = false, cpGuildN = false, cpTip = "";
      try {
        var spP = (root.C5_SPEC && root.C5_SPEC.ready && root.C5_SPEC.ready()) ? root.C5_SPEC.spec() : null;
        var eqP = spP ? num(spP.eq) : 0, eqC0 = num(preset.equipped_no || 0);
        /* v192 — 장비 프리셋이 같아도 어빌·유니온·링크·하이퍼가 장착과 다르면(환산에 쓴 조합 ≠ 장착 조합) API 전투력이 아니라 계산값을 써요(다꺼: 장착 P2 + 어빌·유니온·링크 사냥 2번 → API 4억 5,625만 대신 5억 4,979만). */
        /* v198 — 노블레스 4종이 패시브가 돼 길드 패시브가 전투력에 포함돼요. 실전 전투력(cpNoble)을 메인으로,
           노버프 기본 전투력(cp)을 툴팁·아래 줄에 병기해요. */
        if (spP && (num(spP.cpNoble) > 0 || num(spP.cp) > 0) && (spP.reconOn || (eqP && eqC0 && eqP !== eqC0))) {
          cpBoss = true;
          cpBaseN = num(spP.cp); cpNobN = !!spP.cpHasNoble; cpGuildN = !!spP.cpGuildOn;
          cpShow = (num(spP.cpNoble) > 0) ? num(spP.cpNoble) : num(spP.cp);
          cpTip = (cpNobN ? "노블레스 패시브 포함 실전 전투력이에요" : (cpGuildN ? "길드 패시브 포함 실전 전투력이에요" : "보스 세팅 장비 기준으로 계산한 전투력이에요"));
          if (cpBaseN > 0 && cpBaseN !== cpShow) cpTip += " · 노버프 기본 " + B.fmt(cpBaseN);
          if (d0.combat) cpTip += " · 지금 접속 장비 기준 API 전투력은 " + B.fmt(d0.combat);
        }
      } catch (eCp) {}
      chips += '<span class="c5d-cp"' + (cpBoss ? ' title="' + esc(cpTip) + '"' : '') + '>전투력 <b>' + esc(B.fmt(cpShow)) + '</b>'
        + (cpBoss ? '<i> · ' + (cpNobN ? '노블레스 ON' : (cpGuildN ? '길드 패시브' : '보스 세팅 기준')) + '</i>' : (seenTxt ? '<i> · ' + esc(seenTxt) + ' 기준</i>' : '')) + '</span>';
    }
    if (jobPicked) chips += '<span class="c5d-ps c5d-ps-job" title="수동입력에서 직접 고른 직업 — 직업정보·극딜은 이 직업 기준">직업정보 기준 <b>' + esc(jobEff) + '</b>'
      + ' <button type="button" class="c5d-jobre" data-jobapi="1" title="직접 고른 직업을 지우고 API 직업으로 돌아가요">API 직업으로</button></span>';
    if (manualOnly) chips += '<span class="c5d-ps">직접 넣은 레벨</span>';
    else {
      /* 44차 (v124) — 환산이 실제로 계산된 장비 프리셋을 칩에도 그대로 써요.
         (장비 탭에서 P2 로 바꿔도 «보스용 장비 1번»이 남아 있던 고정 문구 제거) */
      var pfA = specPresetLabel();
      chips += '<span class="c5d-ps" title="환산·보스컷에 쓴 장비 프리셋">'
        + (pfA ? esc(pfA) : (preset.no ? "보스용 장비 " + esc(preset.no) + "번" : "지금 착용 중")) + '</span>';
    }
    if (hexa.cores) chips += '<span class="c5d-cp">6차 코어 <b>' + esc(hexa.cores) + '개</b></span>';
    /* 35차 — 환산앱 연동: 현황판 머리에서 내 환산·헥사환산을 바로 */
    var sp0 = SP();
    if (sp0 && !manualOnly) {
      var pfLbl0 = specPresetLabel();
      chips += '<span class="c5d-cp" title="실제 장착 장비(보스 세팅 프리셋) + 어빌·유니온·링크·심볼·6차를 넣은 엔진 추정값 — 등록 전 목표·대표 장비 미리보기와는 기준이 달라요">' + gloss("환산", "환산주스탯 — 장비·스탯을 보스 기준 환산으로 비교한 값") + ' <b>' + comma(sp0.conv) + '</b><i class="c5d-est">엔진 추정</i>'
        + (pfLbl0 ? '<i class="c5d-est2"> · ' + esc(pfLbl0) + '</i>' : '') + '</span>';
      chips += '<span class="c5d-cp">' + gloss("헥사", "헥사환산 — 6차 헥사코어 강화를 반영한 환산") + ' <b>' + comma(sp0.hexa) + '</b><i class="c5d-est">추정</i></span>';
      /* 43차 (v123 P1) — 「보스컷 추정」처럼 값 없이 라벨만 보이던 칸: 실제 보스컷 또는 명확한 안내.
         50차 (v129) — 「스펙 충족」과 「입장 가능」은 다른 사실이다(입장 레벨 게이트).
           칸이 좁아 접두만 보이고, 둘을 나눈 전문은 title 에 적어요. */
      var nb0 = nbGate(spa("nextBoss"), c.lv);
      if (nb0 && nb0.best) {
        var bk0 = bossCutLabel(nb0.best, nb0.level);
        chips += '<span class="c5d-cp" title="보스컷 — 스펙(환산·헥사환산) 기준: ' + esc(bk0.spec) + ' · 입장 레벨: ' + esc(bk0.entry) + '">'
          + gloss("보스컷", "지금 스펙으로 잡을 수 있는 최고 보스 기준") + ' <b>'
          + esc(nb0.best.name) + ' ' + esc(diffKr(nb0.best.diff)) + '</b>' + (bk0.lvOk ? '까지' : '')
          + ' <i class="c5d-est2">· ' + (bk0.lvOk ? '' : '🔒 ') + esc(bk0.lvOk ? bk0.chip : ('Lv.' + bk0.needLv + ' 필요')) + '</i></span>';
      } else {
        chips += '<span class="c5d-cp">' + gloss("보스컷", "지금 스펙으로 잡을 수 있는 최고 보스 기준") + ' <b>계산 전</b><i> · 보스 탭</i></span>';
      }
    }
    if (d0.scheduler && c.sc.limit) {
      /* 51차 (v130 P0) — «결정석 한도(주 12칸)»와 «보스 완료/등록 수»는 다른 값이어요.
         · 전에는 머리 칩이 «이번 주 보스 0/12» 라서 보스 몇 마리 잡았는지로 읽혔어요.
         · 칩은 결정석 칸만, 보스 완료/등록은 보스 카드에서 따로 적어요. */
      var regN0 = 0;
      try { regN0 = ((d0.scheduler && d0.scheduler.registered_weekly) || []).length; } catch (eR0) { regN0 = 0; }
      chips += '<span class="c5d-cp" title="주간 결정석 한도 — 스케줄러에 등록한 보스를 잡으면 채워지는 칸(주 '
        + c.sc.limit + '칸) · 보스 완료 ' + c.sc.cleared.length + ' · 주간 콘텐츠 등록 ' + regN0 + '">결정석 <b>'
        + c.sc.clears + '/' + c.sc.limit + '</b></span>';
    }

    /* v160 — 현황판 캐릭터 카드의 기본 화면을 인게임 최신 7×6 EQUIPMENT INVENTORY(.c5d-eqview)로 고정
       · 「착용 장비」/「장비 닫기」 토글 버튼과 hidden 전환은 없앴어요
       · 장비 데이터가 있는 등록 캐릭터는 처음 그릴 때부터 7×6 장비창(가운데 캐릭터 박스 포함)이 바로 보여요
       · 장비 데이터가 없는 수동입력·미리보기에서만 예전 컴팩트 뷰(.c5d-who)를 그대로 보여 줘요 */
    EQ_LAST_D = d0;
    var canEq = !manualOnly && !!(d0.items && d0.items.length);
    /* v160 — 7×6 장비창 위 컴팩트 프로필(IMG_4814 스타일 · 검버): 좌측 배지+이름+부제(직업 · Lv · EXP) / 우측 3×2 스탯 미니 타일 */
    var cpTxt = "";
    if (d0.combat) {
      try { cpTxt = String(B.fmt(cpShow)).replace(/\d+/g, function (x) { return comma(Number(x)); }); } catch (eCp2) { cpTxt = String(B.fmt(cpShow)); }
    }
    var bossTxt = "", bossOk = false, bossSub = "", bossTip = "";
    if (sp0 && !manualOnly) {
      if (nb0 && nb0.best) {
        bossTxt = nb0.best.name + " " + diffKr(nb0.best.diff);
        if (bk0) {
          bossOk = !!bk0.lvOk;
          bossSub = bk0.lvOk ? bk0.chip : ("🔒 " + (bk0.needLv ? ("Lv." + bk0.needLv) : bk0.chip));
          bossTip = "스펙(환산·헥사환산) 기준: " + bk0.spec + " · 입장 레벨: " + bk0.entry;
        }
      } else {
        bossTxt = "계산 전";
      }
    }
    var prof = {
      world: d0.world || "챌린저스",
      badge: (d0.world || "챌린저스") + (d0.guild ? "@" + d0.guild : ""),
      name: d0.name || "",
      job: jobShown || "",
      lv: d0.level ? ("Lv." + num(d0.level)) : "",
      exp: (typeof d0.exp !== "undefined") ? (fixExp(d0.exp) + "%") : "",
      expApi: lvMix0 ? ("API Lv." + num(d0.apiLevel) + " 기준") : "",
      cp: cpTxt,
      cpTip: d0.combat ? (cpBoss ? cpTip : (seenTxt ? (seenTxt + " 기준") : "")) : "",
      conv: (sp0 && !manualOnly) ? comma(sp0.conv) : "",
      hexa: (sp0 && !manualOnly) ? comma(sp0.hexa) : "",
      cores: hexa.cores ? (num(hexa.cores) + "개") : "",
      crystal: (d0.scheduler && c.sc.limit) ? (c.sc.clears + "/" + c.sc.limit) : "",
      boss: bossTxt, bossOk: bossOk, bossSub: bossSub, bossTip: bossTip,
      unreg: !manualOnly   /* v240 — 프로필 1줄 오른쪽 끝 «등록 취소» ✕ (등록된 캐릭터에만 · 수동 입력 카드에는 없음) */
    };
    var whoHtml = '<div class="c5d-who">'
      + '<div class="c5d-avaCol">'
      + '<div class="c5d-ava">' + (img ? '<img src="' + img + '" crossorigin="anonymous" referrerpolicy="no-referrer" alt="' + esc(d0.name) + '" onload="if(window.C5_TAB_DASH)window.C5_TAB_DASH.centerAvaImg(this)">' : silhouette()) + '</div>'
      + '</div>'
      + '<div class="c5d-whoB">'
      + '<div class="c5d-wname">' + esc(d0.name) + '</div>'
      + '<div class="c5d-wmeta">' + esc(d0.world || "챌린저스") + (jobShown ? ' · ' + esc(jobShown) : '')
      + (d0.guild ? " · " + esc(d0.guild) : "") + '</div>'
      + '<div class="c5d-wrow">' + chips + '</div>'
      + '</div></div>';
    var eqView = canEq ? eqViewHtml(d0, chips, jobShown, prof) : whoHtml;
    return '<section class="c5d-sec c5d-sec-first"><div class="c5d-card c5d-charcard">'
      + eqView
      + tierStrip(B, c.tier ? c.tier.n : 0, c)
      + (manualOnly
        ? '<div class="c5d-snote">게임 기록 없이 <b>직접 넣은 레벨</b>로 계산 중이에요<br>닉네임을 등록하면 장비·심볼·보스 기록이 채워져요<br>· <b>환산·헥사·보스컷</b>은 등록 후 실제 장비 기준이라 다를 수 있어요</div>'
        : '<div class="c5d-snote">환산에 쓴 장비: <b>' + esc(specPresetLabel() || (preset.no ? "보스용 장비 " + esc(preset.no) + "번" : "지금 착용 중")) + '</b>'
            + (typeof preset.farm_lines === "number" ? " · 사냥 줄 " + preset.farm_lines + "개" : "")
            + '<br>전투력은 <b>보스 세팅 기준</b>(접속 장비가 보스 세팅이면 API 그대로)'
            + (sp0 && num(sp0.cpNoble) > 0 ? ('<br>· ' + (sp0.cpHasNoble ? '노블레스 ON' : '길드 패시브') + ' 실전 전투력 <b>' + B.fmt(sp0.cpNoble) + '</b>' + (num(sp0.cp) > 0 && num(sp0.cp) !== num(sp0.cpNoble) ? ' · 노버프 기본 ' + B.fmt(sp0.cp) : '') + (d0.combat ? ' · API ' + B.fmt(d0.combat) : '')) : '')
            + (sp0 ? '<br>· <b>환산·보스컷</b>은 ' + esc(specPresetLabel() || "자동 판정") + ' 장비 추정값 — 프리셋을 바꾸면 같이 바뀌어요' : '')
            + (specPresetNote() ? '<br>· <b>' + esc(specPresetNote()) + '</b>' : '')
            + '<br>· <b>기준</b>: 실제 장비 + 어빌·유니온·링크·심볼·6차 (미리보기와 달라요)'
            + '</div>')
      + prefsBarHtml(B, c)
      /* v240 — 캐릭터 카드 맨 아래 빨간 «등록 취소» 줄(.c5d-unregrow) 제거 → 우측 상단 ✕(.c5d-unregx · eqProfileHtml)
         · ✕ 를 누르면 index.html onAppClick → 확인 팝업 → [등록 취소] unregisterChar() */
      + '</div></section>';
  }
  function prefsBarHtml(B, c) {
    /* 일반 월드 — 챌린저스 전용 목표·패스 줄은 붙이지 않는다 (트랙1 P1) */
    if (c && c.generalWorld === true) return '';
    var pr = null;
    try {
      if (B && typeof B.prefs === "function") pr = B.prefs();
      else if (root.CH5 && typeof root.CH5.prefs === "function") pr = root.CH5.prefs();
    } catch (e) { pr = null; }
    if (pr && typeof pr === "object" && !("expPass" in pr)) pr = null;
    var goals = (B && B.goals) ? B.goals : ((root.CH5 && root.CH5.goals) ? root.CH5.goals : {});
    var g = (pr && goals[pr.goal]) || { label: "285+그마", pt: 110000 };
    var tags = [];
    if (pr) {
      if (pr.expPass) tags.push("EXP 패스");
      if (pr.premPass) tags.push("프리미엄 패스");
      if (pr.genPass) tags.push("제네시스 패스");
    }
    /* v240 — 한 줄 정렬: 왼쪽 글(목표·패스 · 좁으면 이 칸 안에서 줄바꿈) / 오른쪽 끝 «목표·패스 변경» 버튼 */
    return '<div class="c5d-prefbar">'
      + '<div class="c5d-pref-txt">'
      + '<span style="color:#fca5a5;font-weight:700">🎯 목표 Lv.' + (g.lv || 285) + ' · ' + esc(g.name || "그랜드마스터") + '</span>'
      + '<span class="c5d-pref-pass"> · ' + (tags.length ? esc(tags.join(" · ")) : "패스 없음") + '</span>'
      + '</div>'
      + '<button type="button" class="c5d-prefbtn" onclick="window.CH5&&window.CH5.openSetup&&window.CH5.openSetup()">목표·패스 변경</button>'
      + '</div>';
  }

  /* ── 7. 내 현황 (현황판 핵심) ───────────────────────────────────────── */
  function progressSection(B, c) {
    /* 57차 (v138 P1) — 불러오기 전 안내를 카드 위 한 줄로 분명하게 (카드 안 «—»와 같은 말) */
    var phb = "";
    if (!c.has) {
      var t, s;
      if (c.loading) { t = "⏳ 캐릭터 정보를 불러오는 중이에요"; s = "아래 <b>—</b>는 「아직 값이 없다」는 표시지 점수 0점이 아니에요 — 보통 몇 초면 채워져요"; }
      else if (c.hasName) { t = "🙋 저장된 기록을 불러오지 못했어요"; s = "위 <b>🔄 새로고침</b>을 누르면 다시 조회해요 · 지금 숫자는 내 기록이 아니에요"; }
      else { t = "🙋 아직 캐릭터를 등록하지 않았어요"; s = "위 입력창에 닉네임을 넣고 <b>등록</b>하면 레벨·보스·심볼·해방 카드가 내 기록으로 채워져요"; }
      phb = '<div class="c5d-phb' + (c.loading ? " is-load" : "") + '"><b>' + t + '</b><span>' + s + '</span></div>';
    }
    /* v173 — 일반 월드: 챌린저스 티어 점수 카드는 숨기고, 해방을 마친 캐릭터는 해방 카드도 숨겨요
       (해방 전 캐릭터는 해방 카드를 그대로 보여 줘요). 남은 카드가 하나면 한 줄 전체 폭으로. */
    var gwFb = c.generalWorld === true;
    var tbH = gwFb ? "" : tierBlock(B, c);
    var lbH = (gwFb && c.lib && c.lib.done) ? "" : libBlock(B, c);
    var duoH = (tbH && lbH) ? ('<div class="c5d-duo">' + tbH + lbH + '</div>') : (tbH || lbH);
    return '<section class="c5d-sec c5d-prog">'
      + sectionHead("📊", "내 현황", c.has ? "불러온 값 그대로" : (c.loading ? "불러오는 중" : "불러오면 자동"), "")
      + phb
      + duoH
      + '<div class="c5d-card c5d-progcard">' + symBlock(B, c) + '</div>'
      + '<div class="c5d-card c5d-progcard">' + bossBlock(B, c) + '</div>'
      + '</section>';
  }

  /* 챌린저스 티어 현황 카드 */
  function tierBlock(B, c) {
    var pts = c.has ? c.points : 0;
    var cur = c.tier ? c.tier.n : 0;
    var t = cur ? tierByNo(cur) : null;
    var g = c.generalWorld === true;      /* 일반 월드 — 챌섭 시즌 밖 (#82491) */
    var head = '<div class="c5d-card c5d-scard">'
      + '<div class="c5d-sh"><span class="c5d-shi">' + tierBadgeSmall(B, cur) + '</span>'
      /* 52차 (v131 P1) — 일반 월드에는 «챌린저스 티어(점수표)» 제목을 남기지 않는다 */
      + '<b>' + (g ? '시즌 점수' : '챌린저스 티어') + '</b>'
      + '<span class="c5d-st ' + (t ? "pre" : "none") + '">'
      + (g ? "미참여 — 티어/점수 해당 없음" : (t ? esc(t.name) : (c.has ? "브론즈 전" : "불러오기 전"))) + '</span>'
      + (g ? ''
        : '<span class="c5d-pass' + (c.hilde ? " on" : "") + '">' + (c.hilde ? "힐데 " + esc(HILDE_KR[c.hilde] || c.hilde) : "힐데 안 잡음") + '</span>')
      + (g ? '' : srcChip(B, 'tier', c))
      + (g ? '' : buffTierBadge(c))
      /* 57차 (v138 P0) — «수동 ✕» 칩을 머리에서 «티어 사다리 아래»로 내렸어요.
         · 머리에 칩이 생기면 좁은 화면에서 줄이 하나 늘어 사다리가 위아래로 밀려요.
           그러면 «같은 아이콘 다시 누르기»가 다른 아이콘에 닿아, 자동으로 돌아가려던 탭이
           다른 티어를 고정해 버린다(0점인데 «브론즈 고정»이 남던 자리).
         · 사다리·안내줄은 처음부터 있는 자리라 칩이 생겨도 사다리 위치가 움직이지 않아요. */
      + '</div>';
    /* 47차 (v127 P1) — 일반 월드에서는 «점수 0 / 150,000» «레벨 점수·보스 점수» 칸 자체를 그리지 않아요.
       (안내만 0점이라고 해 두고 바로 옆에 시즌 점수·티어 목표·주간 예상 점수가 남아 있던 모순 제거) */
    if (g) {
      return head
        + '<div class="c5d-big c5d-big-off"><b>—</b><i>시즌 점수 없음</i></div>'
        + '<div class="c5d-pbf"><b>일반 월드 — 시즌 점수 없음</b>'
        + ' <span class="c5d-sub2">(티어 목표와 주간 예상 점수는 표시하지 않아요.)</span>'
        + (c.gwManual
          ? '<span class="c5d-warn">이 기기에 저장해 둔 <b>수동 점수 ' + (c.gwManual.pt == null ? '—' : comma(c.gwManual.pt) + '점') + '</b>'
            + (c.gwManual.tierName ? ' · <b>' + esc(c.gwManual.tierName) + '</b> 고정' : '')
            + '은 지우지 않고 보관 중이에요 — 챌린저스 캐릭터를 다시 열면 그대로 보여요</span>'
          : '')
        + '<span class="c5d-warn">챌린저스 캐릭터를 등록하면 레벨·보스 점수가 자동으로 계산돼요</span>'
        + '</div></div>';
    }
    /* ★ 분모는 «지금 목표 티어 점수» — 늘 /150,000 으로 고정하지 않는다 (P1 · 2026-12-18 뮤즈 v138)
       증상: 목표를 그랜드마스터(110,000)로 둬도 맨 위 게이지가 «10,200 /150,000» 이라
         목표가 챌린저(150,000)인 것처럼 읽혔고, 바로 아래 목표 카드의 «10,200 / 110,000» 과
         분모가 서로 달랐어요. 처치: 게이지 분모·눈금·퍼센트를 goalInfo().pt 로 맞추고,
         어느 목표 기준인지 «목표 그랜드마스터 110,000점» 으로 적는다(목표가 챌린저면 150,000 그대로). */
    var giTop = goalInfo(B);
    var denom = Math.max(1000, Math.min(MAX_POINT, num(giTop.pt) || MAX_POINT));
    /* 63차 (v148) — 내 점수 = 레벨 점수 + 보스 점수(API 격파 ∪ 클리어 보스 입력) — v193 주간 미션 포인트 제거.
       «내 점수» 직접 입력이 없어졌어도 계산된 점수와 게이지를 그대로 보여 줘요. */
    var gaugePts = c.has ? pts : 0;
    var h = head
      + '<div class="c5d-big"><b>' + (c.has ? comma(pts) : "—") + '</b><i>/' + comma(denom) + '</i>'
      + '<span class="c5d-pc">' + (c.has ? pct(pts, denom) + '%' : '—') + '</span></div>'
      + '<div class="c5d-sub2" style="margin:-2px 0 5px">목표 <b>' + esc(giTop.name) + " " + comma(denom) + '점</b> 기준'
      + (denom < MAX_POINT ? " · 최고 티어 챌린저 <b>150,000점</b>" : "") + '</div>'
      + '<div class="c5d-bar c5d-bar-lg"><i style="width:' + pct(gaugePts, denom) + '%"></i>';
    for (var i = 0; i < TIERS.length; i++) {
      if (!TIERS[i].point || TIERS[i].point >= denom) continue;
      h += '<span class="c5d-tick" style="left:' + pct(TIERS[i].point, denom) + '%"></span>';
    }
    h += '</div>';
    h += '<div class="c5d-pbf">';
    if (!c.has) {
      h += "닉네임을 등록하면 <b>레벨 점수</b>와 <b>보스 점수</b>가 자동으로 더해져요";
    } else {
      h += (t ? '현재 <b class="red">' + esc(t.name) + '</b>' : "아직 브론즈 전")
        + (c.next
          ? (' · ' + (c.next.gated ? '다음 <b>' + esc(c.next.name) + '</b> — ' : '다음 <b>' + esc(c.next.name) + '</b>까지 ')
            + (c.next.gated
              ? '<b>힐데(' + esc(HILDE_KR[c.next.hilde] || c.next.hilde) + ')</b> 격파 후'
              : '<b class="red">' + comma(c.next.need) + '점</b>'))
          : ' · 지금이 최고 티어');
      if (c.blocked && !(c.next && c.next.gated)) h += '<span class="c5d-warn">⚠️ 힐데(' + (HILDE_KR[c.blocked.hilde] || c.blocked.hilde) + ') 미격파 → ' + esc(c.blocked.name) + ' 잠김</span>';
      if (!c.bossEffCount) h += '<span class="c5d-sub2" style="display:block;margin-top:4px">· 클리어한 보스를 찍으면 점수가 정확해져요 — 위 <b>⚔️ 클리어 보스 입력</b></span>';
    }
    h += '</div>';

    h += '<div class="c5d-kvrow">'
      + '<span class="c5d-kv2">레벨 점수 <b>' + (c.has ? comma(c.levelPoint) : "—") + '</b></span>'
      + '<span class="c5d-kv2">보스 점수 <b>' + (c.has ? comma(c.bossPoint) : "—") + '</b>'
        + (c.bossManCount ? ' <i class="c5d-est2">클리어 입력 ' + num(c.bossManCount) + '종 포함</i>' : '') + '</span>'
      + '</div>'
      + '<div class="c5d-sub2" style="display:block;margin-top:5px">· 주간 성장 미션은 포인트 대신 <b>챌린저스 코인 1,500/주</b>를 줘요 (주 1회 · 최대 13주)</div>'
      + '</div>';
    return h;
  }
  function tierBadgeSmall(B, cur) {
    var t = cur ? tierByNo(cur) : null;
    var src = t ? iconOf(B, "tiers", t.key) : "";
    return src ? '<img class="c5d-mini" src="' + src + '" alt="">' : "🏆";
  }

  /* 제네시스 해방 현황 카드 — 티어 카드와 같은 비중 */
  /* 불러오기 전 카드 — 숫자 대신 «—» + 상태 한 줄 (계산값으로 오해하지 않게, v138 P1) */
  function phCard(B, c, icon, title, unit) {
    var loading = !!c.loading, named = !!c.hasName;
    var head = loading ? "불러오는 중" : (named ? "복원 실패" : "불러오기 전");
    var note = loading
      ? '<b>캐릭터 정보를 불러오는 중이에요</b><span class="c5d-sub2">보통 몇 초면 채워져요 — 지금 보이는 숫자는 내 기록이 아니에요</span>'
      : (named
        ? '<b>저장된 기록을 불러오지 못했어요</b><span class="c5d-sub2">위 <b>🔄 새로고침</b>으로 다시 조회해 주세요</span>'
        : '<b>닉네임을 등록하면 계산돼요</b><span class="c5d-sub2">레벨·보스·심볼·해방 현황을 내 기록으로 보여 줘요</span>');
    return '<div class="c5d-card c5d-scard c5d-libcard c5d-phcard">'
      + '<div class="c5d-sh"><span class="c5d-shi">' + icon + '</span><b>' + esc(title) + '</b>'
      + '<span class="c5d-st none">' + esc(head) + '</span></div>'
      + '<div class="c5d-big c5d-big-ph"><b>—</b><i>' + esc(unit) + '</i><span class="c5d-pc">—</span></div>'
      + '<div class="c5d-bar c5d-bar-lg c5d-bar-ph"><i style="width:0%"></i></div>'
      + '<div class="c5d-pbf">' + note + '</div>'
      + '</div>';
  }

  function libBlock(B, c) {
    var L = c.lib;
    _LIB_UI_B = B; _LIB_UI_C = c;   /* v227 — «흔적 입력» 실시간 미리보기용 */
    /* 57차 (v138 P1) — 불러오기 전에는 «0 /6,500 · 예상 2027년 2월 18일» 같은 숫자를 그리지 않아요.
       (계산된 값처럼 읽혀서, 등록도 안 했는데 내 해방 일정이 있는 것처럼 보였어요) */
    if (!c.has) return phCard(B, c, genesisIcon(B), "제네시스 해방", "흔적 /6,500");
    var p = pct(L.held, 6500);
    var cuts = stageCuts(B);
    var st = L.stage;
    var gateLock = c.has && !L.done && num(c.lv) < 255;   /* 해방 퀘스트는 Lv.255부터 */
    var status, stCls;
    if (L.done) { status = "해방 완료"; stCls = "done"; }
    else if (gateLock) { status = "Lv.255 해금"; stCls = "lock"; }
    else if (L.weapon) { status = "봉인"; stCls = "lock"; }
    else if (c.has) { status = "미해방"; stCls = "pre"; }
    else { status = "불러오기 전"; stCls = "none"; }

    var h = '<div class="c5d-card c5d-scard c5d-libcard">'
      + '<div class="c5d-sh"><span class="c5d-shi">' + genesisIcon(B) + '</span>'
      + '<b>제네시스 해방</b>'
      + '<span class="c5d-st ' + stCls + '">' + status + '</span>'
      + srcChip(B, 'lib', c)
      + '<span class="c5d-pass' + (L.pass ? " on" : "") + '">'
      + (L.pass ? passIcon(B) + libPassOnLabel(c) : libPassOffLabel(c))
      + '</span></div>';
    if (gateLock) {
      return h + '<div class="c5d-big"><b>Lv.255</b><i>해금</i><span class="c5d-pc">Lv.' + c.lv + '</span></div>'
        + '<div class="c5d-bar c5d-bar-lg"><i style="width:0%"></i></div>'
        + '<div class="c5d-pbf"><b>해방 퀘스트는 Lv.255부터</b>'
        + '<span class="c5d-sub2">지금 Lv.' + c.lv + ' — Lv.255가 되면 흔적·예상 해방일을 계산해요</span></div>'
        + '</div>';
    }
    /* v226 — 미해방(Lv.255+) 캐릭터에만 «흔적 입력» 버튼 · /6,500 바로 오른쪽(% 왼쪽 빈 공간) */
    var canHeldIn = !L.done;
    h += '<div class="c5d-big"><b>' + comma(L.held) + '</b><i>/6,500</i>'
      + (canHeldIn
        ? '<button type="button" class="c5d-libin-btn' + (LIB_INPUT_OPEN ? ' on' : '') + '" data-c5libheldopen="1" aria-haspopup="true" aria-expanded="' + (LIB_INPUT_OPEN ? 'true' : 'false') + '" aria-controls="c5dLibIn" title="게임에서 확인한 보유 흔적을 직접 입력해요 — 해방 계산기와 따로 저장돼요" onclick="if(window.C5_TAB_DASH&&window.C5_TAB_DASH.libHeldOpen)window.C5_TAB_DASH.libHeldOpen()">흔적 입력</button>'
        : '')
      + '<span class="c5d-pc">' + p + '%</span></div>';
    if (canHeldIn && LIB_INPUT_OPEN) {
      /* v227 — 인게임 퀘스트 방식: «현재 퀘스트» 커스텀 드롭다운(보스 아이콘 + 이름 ▾) + «보유 흔적량» 0~need 입력
         · 단계·누적 변환은 c5_calc.js 의 LIB_STAGES 단일 출처(stageSplit/stageJoin)를 그대로 써요.
         · 저장은 v226 그대로 합산 누적 정수(0~6,500) — 열 때 현재 값을 (단계, 단계 흔적)으로 역산해 채워요. */
      var spIn = libSplitOf(L.held);
      var sidIn = libStageIdOf(LIB_INPUT_STAGE || spIn.id);
      var needIn = libStageNeedOf(sidIn);
      var rawIn = (LIB_INPUT_TRACE === null || LIB_INPUT_TRACE === undefined) ? null : String(LIB_INPUT_TRACE).trim().replace(/[,\s]/g, "");
      var trIn = (rawIn === null) ? Math.min(spIn.traces, needIn)
        : (/^-?\d+$/.test(rawIn) ? Math.max(0, Math.min(needIn, parseInt(rawIn, 10))) : 0);
      h += '<div class="c5d-libin" id="c5dLibIn" role="group" aria-label="보유 흔적 직접 입력">'
        + '<div class="c5d-libin-h"><b>보유 흔적 직접 입력</b><span>게임 퀘스트의 현재 단계와 흔적량을 그대로 넣어요 · 해방 계산기와 따로 저장돼요</span></div>'
        + '<div class="c5lq-grid" data-c5lq-grid="1">'
        + '<div class="c5lq-col"><div class="c5lq-lab">현재 퀘스트</div>'
        + libStageDdOf(sidIn, "assets/", false, "dash")
        + '</div>'
        + '<div class="c5lq-col"><div class="c5lq-lab">보유 흔적량</div><div class="c5lq-inwrap">'
        + '<input type="number" class="c5lq-in c5d-libin-in" id="c5dLibHeldIn" data-c5libheldin="1" data-c5lq-trace="1" min="0" max="' + needIn + '" step="1" inputmode="numeric" pattern="[0-9]*" value="' + trIn + '" aria-label="현재 단계 보유 흔적 (0~' + comma(needIn) + ')" autocomplete="off"'
        + ' oninput="if(window.C5_TAB_DASH&&window.C5_TAB_DASH.libHeldTraceInput)window.C5_TAB_DASH.libHeldTraceInput(this)"'
        + ' onchange="if(window.C5_TAB_DASH&&window.C5_TAB_DASH.libHeldTraceClamp)window.C5_TAB_DASH.libHeldTraceClamp(this)">'
        + '<span class="c5lq-of" data-c5lq-of="1">/ ' + comma(needIn) + '</span></div></div>'
        + '</div>'
        + '<div class="c5lq-sum" id="c5dLibSum" data-c5libsum="1" data-c5lq-sum="1">' + esc(libHeldSumText(B, c, libJoinOf(sidIn, trIn))) + '</div>'
        + '<div class="c5d-libin-row2">'
        + '<button type="button" class="c5d-libin-save" data-c5libheldsave="1" onclick="if(window.C5_TAB_DASH&&window.C5_TAB_DASH.libHeldSave)window.C5_TAB_DASH.libHeldSave(this)">저장</button>'
        + '<button type="button" class="c5d-libin-auto" data-c5libheldauto="1" title="직접 입력값을 지우고 API 이번 주 격파 기록 자동 계산으로 돌아가요" onclick="if(window.C5_TAB_DASH&&window.C5_TAB_DASH.libHeldAuto)window.C5_TAB_DASH.libHeldAuto()">자동으로</button>'
        + '<button type="button" class="c5d-libin-cancel" data-c5libheldcancel="1" onclick="if(window.C5_TAB_DASH&&window.C5_TAB_DASH.libHeldCancel)window.C5_TAB_DASH.libHeldCancel()">취소</button>'
        + '<span class="c5d-libin-err">' + esc(LIB_INPUT_ERR || '') + '</span>'
        + '</div></div>';
    }
    h += '<div class="c5d-bar c5d-bar-lg"><i style="width:' + p + '%"></i>';
    for (var i = 0; i < cuts.length; i++) {
      if (cuts[i].cut >= 6500) continue;
      h += '<span class="c5d-cut' + (st && st.id === cuts[i].id ? " on" : "") + '" style="left:'
        + pct(cuts[i].cut, 6500) + '%"></span>';
    }
    h += '</div>';

    /* 단계 컷라인 */
    var cutTxt = [];
    for (var j = 0; j < cuts.length; j++) cutTxt.push(comma(cuts[j].cut));
    h += '<div class="c5d-stageline">';
    if (st) h += '현재 단계 <b>' + esc(st.name) + '</b> · 필요 흔적 <b>' + comma(st.cut) + '</b>';
    else h += '단계별 필요 흔적 <b>' + cutTxt.join(' · ') + '</b>';
    h += '</div>';

    /* 일정 */
    h += '<div class="c5d-pbf">';
    if (L.done) {
      h += '<b class="ok">해방 완료</b>' + (L.weapon ? ' · ' + esc(L.weapon) : '')
        + '<span class="c5d-sub2">흔적 6,500을 모아 해방 완료</span>';
    } else if (L.remaining <= 0) {
      h += '<b class="ok">흔적 6,500 도달</b> · 해방 퀘스트 마무리만 남았어요';
    } else {
      h += '남은 <b class="red">' + comma(L.remaining) + '</b>';
      if (L.weeks) h += ' · ' + (L.estimated ? '약 ' : '') + '<b>' + L.weeks + '주</b>';
      /* 48차 (v128 P1) — 해방«날짜»는 달력 일정이 아니라 «예상»이에요. 끝난 것(done)만 단정하고
         나머지는 항상 «예상»을 붙인다(일반 월드·저레벨에서 현재 일정처럼 읽히던 문제). */
      if (L.end) h += ' · 예상 <b>' + esc(L.end) + '</b>';
      h += '<span class="c5d-sub2">' + (L.pass ? "제네시스 패스로 흔적 3배(×3)" : libPassOffLabel(c))
        + ' · 이번 주 예상 흔적 <b>' + comma(L.weekly) + '</b>'
        + ((L.manual || L.manualHeld) ? ' · 보유 흔적 직접 입력' : (c.has ? ' · 이번 주 기록으로 계산' : ' · 불러오기 전 예상'))
        + (c.has && !L.weapon ? ' · 제네시스 무기 없음' : '') + '</span>';
      /* 일반 월드 — 보유 흔적을 게임에서 읽어 오지 못하므로 «주차·날짜»를 확정 일정으로 쓰지 않는다 */
      if (c.generalWorld && !L.manualHeld) h += '<span class="c5d-note2">일반 월드 — 계산기에 <b>보유 흔적</b>을 넣으면 날짜가 다시 계산돼요</span>';
      if (L.manualHeld) h += '<span class="c5d-note2">직접 입력한 보유 흔적 기준으로 계산했어요</span>';
      else if (L.manual) h += '<span class="c5d-note2">계산기에 입력한 <b>보유 흔적</b> 그대로예요</span>';
      else if (L.estimated) {
        h += '<span class="c5d-note2">'
          + (!c.has
            ? '닉네임을 등록하면 내 흔적으로 다시 계산해요 · 지금은 주간 보스(검은 마법사·스우·데미안·루시드·윌) 주 ' + comma(L.base) + ' 기준 예상'
            : (L.auto > 0
              ? '이번 주 격파분 <b>' + comma(L.auto) + ' 흔적</b> · 주 ' + comma(L.base) + ' 기준 추정'
              : '이번 주 격파 기록이 없어 <b>주간 보스 주 ' + comma(L.base) + '</b> 기준으로만 계산'))
          + (c.has ? ' · 격파가 잡히면 바로 갱신돼요' : '') + '</span>';
      }
      else h += '<span class="c5d-note2">보유 흔적을 게임에서 알 수 없어<br><b>이번 주 격파 기록</b>으로 계산했어요<br>실제 보유량이 더 많으면 더 빨라요</span>';
    }
    h += '</div>';

    /* 군단장 8종 상태 칩 (아이콘 = C5_ICONS 보스 초상화) */
    h += '<div class="c5d-corps">';
    for (var k = 0; k < L.corps.length; k++) {
      var q = L.corps[k];
      var cls = "c5d-cp2" + (q.cleared ? " done" : "") + (q.locked && !q.cleared ? " lock" : "");
      h += '<span class="' + cls + '" title="' + esc(q.name + " · " + (DIFF_KR[q.diff] || q.diff)
        + " " + comma(q.gain) + " 흔적" + (q.monthly ? " (월간)" : "")
        + " · 보스 Lv." + q.bossLv + " · 입장 Lv." + q.gateLv) + '">'
        + (q.portrait ? '<img src="' + q.portrait + '" alt="" loading="lazy">' : '')
        + '<span class="c5d-cp2n">' + esc(q.name) + (q.monthly ? '<i class="c5d-mon">월간</i>' : '') + '</span>'
        + '<span class="c5d-cp2s">' + (q.locked && !q.cleared ? '입장 Lv.' + q.gateLv
          : (q.cleared ? '✓ ' : '') + esc(DIFF_KR[q.diff] || q.diff) + ' ' + comma(q.gain)) + '</span>'
        + '</span>';
    }
    h += '</div>';
    return h + '</div>';
  }

  /* 제네시스 무기 아이콘 — C5_ICONS 에 제네시스 키가 아직 없어서 인라인 SVG 무기를 써요.
     나중에 rewards.genesis_weapon 같은 키가 추가되면 그 이미지를 먼저 써요. */
  function genesisIcon(B) {
    var cands = [["rewards", "genesis_weapon"], ["rewards", "genesis"], ["rewards", "genesis_sword"],
      ["buffs", "제네시스"], ["symbols", "제네시스"]];
    for (var i = 0; i < cands.length; i++) {
      var src = iconOf(B, cands[i][0], cands[i][1]);
      if (src) return '<img src="' + src + '" alt="" loading="lazy">';
    }
    return '<svg class="c5d-gsv" viewBox="0 0 24 24" aria-hidden="true">'
      + '<path d="M12 1.6l2.3 3.2v9.2H9.7V4.8z" fill="#cfd4e0"/>'
      + '<path d="M6.4 14.2h11.2l-1.3 2.1H7.7z" fill="#b91c1c"/>'
      + '<path d="M10.9 16.3h2.2v3.5l-1.1 1.6-1.1-1.6z" fill="#7f1d1d"/>'
      + '</svg>';
  }
  /* 제네시스 패스(패스로 3배) 배지 아이콘 — 검은 마법사(assets/lib-black-mage.png) */
  function passIcon(B) {
    return '<img class="c5d-passbm" src="assets/lib-black-mage.png" alt="" width="14" height="14" loading="lazy">';
  }
  function symHeadIcon(B) {
    var src = iconOf(B, "rewards", "arcane_symbol");
    return src ? '<img class="c5d-mini" src="' + src + '" alt="" loading="lazy">' : "🎖️";
  }

  /* 심볼 현황 */
  var SYM_ALIAS = { "소멸의여로": "소멸의 여로", "츄츄아일랜드": "츄츄 아일랜드", "여로": "소멸의 여로",
    "츄츄": "츄츄 아일랜드", "호텔아르크스": "아르크스", "카로테": "기어드락" };
  /* v238 — 지금 레벨에서 모아 둔 성장치(s.growth). symTile 과 같은 보정: 아직 만렙이 아닌데
     모은 성장치가 필요치 이상으로 오는 그랜드 심볼(예: 3,326/581)은 0으로 본다. */
  function symCurGrowth(B, s) {
    var g = num(s.growth), n = num(s.need);
    var mm = symMaxOf(B, s, "");
    if (!(num(s.level) >= mm.max) && n > 0 && g >= n) g = 0;
    return Math.max(0, g);
  }
  function symCalcOne(B, c, s) {
    if (!B.CALC || !B.CALC.symbols || typeof B.CALC.symbols.calc !== "function") return null;
    var sn = shortSym(s.name);
    var key = SYM_ALIAS[sn] || sn;
    var isCh = !(B.data && B.data.world && String(B.data.world).indexOf("챌린저스") < 0);
    return safe(function () {
      /* v238 — 모아 둔 성장치(current)를 넘겨 '남은 성장치'로 만렙 예상일을 계산해요(전에는 s.count 를 빼고 0부터 셈). */
      return B.CALC.symbols.calc({ region: key, from: num(s.level), current: symCurGrowth(B, s), useArtifact: !isCh, useWeekly: true });
    }, null);
  }
  /* v238 — 가장 늦는 심볼의 실제 획득 속도 문구 (아케인 = 일 + 목요일 주간 240 · 어센틱/그랜드 = 하루 N개) */
  function symRateCaption(daily, weekly) {
    var d = Math.max(0, Math.round(num(daily))), w = Math.max(0, Math.round(num(weekly)));
    if (w > 0) return "일 " + d + "개 + 목요일 주간 " + w + "개 기준";
    return "하루 " + d + "개 기준";
  }
  function symMaxDateTxt(days) {
    if (!days || days <= 0) return "";
    var dt = addDays(todayD(), days);
    return (dt.getMonth() + 1) + "/" + dt.getDate() + " (" + days + "일)";
  }
  /* v217 — 장착 심볼의 포스(아케인포스 · 어센틱포스) 요약.
     · 심볼 순수 포스: /api/char symbols[].force 합(아케인 / 어센틱+그랜드+프라임)
     · 총 포스: RECON 재구성값(심볼 + 윈터 파워업·길드·버닝 BEYOND MAX 등) → 없으면 C5_SPEC.force()
       (스탯창 final_stat 아케인포스·어센틱포스, 그것도 없으면 심볼 합) */
  function symForceTotal() {
    var sp = SP();
    try {
      if (sp && sp.reconOn && sp.forceArc != null && sp.forceAut != null) {
        return { arc: num(sp.forceArc), aut: num(sp.forceAut) };
      }
    } catch (e0) {}
    try {
      var fi = spa("force", null);
      if (fi && fi.arc != null && fi.aut != null) return { arc: num(fi.arc), aut: num(fi.aut) };
    } catch (e1) {}
    return null;
  }
  function symForceChip(label, sym, total) {
    var s = num(sym), t = (total == null) ? null : num(total);
    var add = (t == null) ? 0 : (t - s);
    if (t == null || t < s) {
      return '<span class="c5d-syf" title="' + label + ' — 심볼 특성치 합 ' + comma(s) + '">'
        + '<span class="c5d-syfl">' + label + '</span><b>' + comma(s) + '</b><i>심볼 합계</i></span>';
    }
    if (add > 0) {
      return '<span class="c5d-syf" title="' + label + ' ' + comma(t) + ' — 심볼 특성치 ' + comma(s)
        + ' + 추가 버프 ' + comma(add) + ' (윈터 파워업·길드·이벤트 등)">'
        + '<span class="c5d-syfl">' + label + '</span><b>' + comma(t) + '</b>'
        + '<i>심볼 ' + comma(s) + ' + 추가 ' + comma(add) + '</i></span>';
    }
    return '<span class="c5d-syf" title="' + label + ' ' + comma(t) + ' (심볼 특성치와 같은 값)">'
      + '<span class="c5d-syfl">' + label + '</span><b>' + comma(t) + '</b></span>';
  }
  function symForceRow(c) {
    var tot = symForceTotal();
    return '<div class="c5d-syfor">'
      + symForceChip('아케인포스', c.sym.arcPow, tot ? tot.arc : null)
      + symForceChip('어센틱포스', c.sym.autPow, tot ? tot.aut : null)
      + '</div>';
  }
  function symBlock(B, c) {
    var S = c.sym;
    var i, r, last = 0, lastName = "", lastEta = "", lastDaily = 0, lastWeekly = 0;
    /* 52차 (v131 P1) — 수동 레벨 모드에서는 심볼 수치도 «API 레벨 시점 기록»임을 밝힌다
       (수동 레벨 기준으로 다시 계산한 값이 아니어요) */
    var mixSym = manualLvMix(B.data);
    function scan(list) {
      for (var k = 0; k < (list || []).length; k++) {
        var s = list[k], mm = symMaxOf(B, s, "");
        if (num(s.level) <= 0 || num(s.level) >= mm.max) continue;
        var rc = safe(function () { return symCalcOne(B, c, s); }, null);
        if (rc && rc.days > last) {
          last = rc.days; lastName = shortSym(s.name); lastEta = symEtaLabel(rc);
          lastDaily = num(rc.daily); lastWeekly = num(rc.weekly);
        }
      }
    }
    scan(S.arcane); scan(S.authentic); scan(S.grandList || []);
    var symAny = (S.arcane || []).length + (S.authentic || []).length + ((S.grandList || []).length);
    var arcMax = num(S.arcMax) || 120, autMax = num(S.autMax) || 66, grandMax = num(S.grandMax) || 22;
    var h = '<div class="c5d-pb">'
      + '<div class="c5d-pbh"><span class="c5d-pi">' + symHeadIcon(B) + '</span><b>장착 심볼 정보</b>'
      + srcChip(B, 'sym')
      /* 43차 (v123 P1) — 숫자만 있으면 «전체 심볼» 합계로 읽혔다 → 아케인/어센틱/그랜드 구분을 붙인다 */
      + '<span class="c5d-pbv" title="아케인 심볼 합계">아케인 ' + (c.has ? S.arc : "—") + '<i>/' + arcMax + '</i>'
      + (c.has && S.grand > 0 ? '<em class="c5d-pbg" title="그랜드 심볼 합계"> · 그랜드 ' + S.grand + '/' + grandMax + '</em>' : '')
      + '</span></div>'
      + symTiles(B, c)
      + (c.has ? symForceRow(c) : '')
      + (mixSym ? '<div class="c5d-snote" style="margin:6px 0 0">심볼 수치는 <b>API Lv.' + num(B.data && B.data.apiLevel) + '</b> 때 게임 기록 그대로예요 — 화면 레벨만 수동 <b>Lv.'
        + num(B.data && B.data.level) + '</b> 로 바뀌고, 심볼 수치·EXP 를 수동 레벨 기준으로 다시 계산하지 않아요</div>' : '')
      + '<div class="c5d-pbf">';
    if (!c.has) {
      h += "닉네임을 등록하면 <b>아케인 " + arcMax + " · 어센틱 " + autMax + " · 그랜드 " + grandMax + "</b>까지 얼마나 왔는지와 만렙까지 걸리는 날을 보여줘요";
    } else {
      h += '아케인 심볼 <b>' + S.arc + '</b>/' + arcMax + (S.arc < arcMax ? ' · 다음 목표 <b>' + S.arcNext + '</b>' : ' <b class="ok">완료</b>')
        + ' · 어센틱 심볼 <b>' + S.aut + '</b>/' + autMax + (S.aut < autMax ? ' · 다음 목표 <b>' + S.autNext + '</b>' : ' <b class="ok">완료</b>')
        + (S.grand > 0 ? ' · 그랜드 심볼 <b>' + S.grand + '</b>/' + grandMax + (S.grand < grandMax ? '' : ' <b class="ok">완료</b>') : '')
        + (last > 0
          ? '<span class="c5d-sub2">가장 늦는 심볼은 <b>' + esc(lastName) + '</b> — ' + (lastEta || symEtaShort(last)) + ' 만렙(' + last + '일) · ' + symRateCaption(lastDaily, lastWeekly) + '</span>'
          : (symAny > 0 ? '<span class="c5d-sub2">모든 심볼 만렙</span>' : ''));
    }
    h += '</div></div>';
    return h;
  }
  function miniBar(cur, max) {
    return '<span class="c5d-minibar"><i style="width:' + pct(cur, max) + '%"></i></span>';
  }
  /* ── 장착 심볼 정보 (IMG_4616 배치) ────────────────────────────────────
     · 한 그리드 6열: 아케인 6 = 1줄 · 어센틱 6 = 2줄 · 그랜드 어센틱 = 3줄
     · 타일 = 아이콘 + Lv.XX + 진행 게이지(모은 성장치/필요 성장치) + 만렙 예상일
     · 미보유·Lv.0 은 어둡게, 만렙은 초록 테두리 */
  var SYM_AREA = {
    "소멸의여로": 1, "츄츄아일랜드": 2, "레헬른": 3, "아르카나": 4, "모라스": 5, "에스페라": 6,
    "세르니움": 1, "호텔아르크스": 2, "아르크스": 2, "오디움": 3, "도원경": 4, "아르테리아": 5, "카르시온": 6,
    "탈라하트": 1, "기어드락": 2, "카이저": 3
  };
  function symOrder(list) {
    return (list || []).slice(0).sort(function (a, b) {
      var ka = SYM_AREA[shortSym(a.name)] || 99, kb = SYM_AREA[shortSym(b.name)] || 99;
      return ka - kb;
    });
  }
  /* 심볼 이름 → 지역 타입(arcane·authentic·grand) · 만렙 */
  function symRegionOf(B, s) {
    var nm = SYM_ALIAS[shortSym(s && s.name)] || shortSym(s && s.name);
    var regs = null;
    try { regs = (B.CALC && B.CALC.symbols && B.CALC.symbols.REGIONS) || null; } catch (e) { regs = null; }
    if (regs) {
      for (var i = 0; i < regs.length; i++) {
        if (String(regs[i].key) === nm) return regs[i];
      }
    }
    return null;
  }
  function symMaxOf(B, s, kind) {
    var reg = symRegionOf(B, s);
    var type = (reg && reg.type) || (kind === "arcane" ? "arcane" : (kind === "grand" ? "grand" : "authentic"));
    var max = type === "arcane" ? 20 : 11;
    try {
      if (B.CALC && B.CALC.symbols && typeof B.CALC.symbols.maxLevel === "function") max = num(B.CALC.symbols.maxLevel(type)) || max;
    } catch (e) {}
    return { type: type, max: max };
  }
  function symEtaShort(days) {
    var dt = addDays(todayD(), num(days));
    return (dt.getMonth() + 1) + "월" + dt.getDate() + "일";
  }
  /* v238 — 계산기가 돌려준 도착일(eta "YYYY-MM-DD" · KST 기준)을 "M월 D일" 로. 없으면 days 로 계산 */
  function symEtaLabel(r) {
    var m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(String((r && r.eta) || ""));
    if (m) return Number(m[2]) + "월" + Number(m[3]) + "일";
    return (r && r.days > 0) ? symEtaShort(r.days) : "";
  }
  function symTile(B, c, s, kind, first) {
    var lvRaw = num(s.level);
    var mm = symMaxOf(B, s, kind), max = mm.max;
    var lv = Math.max(0, Math.min(lvRaw, max));   /* 지역 만렙을 넘는 예외 데이터도 만렙으로 표시 */
    var full = lvRaw >= max;
    var src = symIcon(B, s);
    var g = num(s.growth), n = num(s.need);
    /* 그랜드 심볼(탈라하트 등)은 API 성장치가 필요치보다 크게 오는 경우가 있다(예: 3,326/581).
       레벨이 아직 최대가 아니면 다음 레벨 시작(0)으로 보정해 100%·미만렙 모순을 막는다 */
    if (n > 0 && g >= n && !full) g = 0;
    var p = full ? 100
      : (n > 0 ? Math.min(100, Math.round(g / n * 100)) : Math.min(100, Math.round(lv / max * 100)));
    var r = (!full && lv > 0) ? safe(function () { return symCalcOne(B, c, s); }, null) : null;
    var eta = (r && r.days > 0) ? symEtaLabel(r) : "";
    var tip = s.name + " Lv." + lv
      + (n > 0 ? " · 모은 " + comma(g) + "/" + comma(n) : "")
      + (full ? " · 만렙" : (r && r.days > 0 ? " · 만렙까지 " + r.days + "일" : ""));
    return '<div class="c5d-syt' + (full ? " full" : "") + (lv <= 0 ? " off" : "") + (mm.type === "grand" ? " g" : "") + '"'
      + (first ? ' style="grid-column:1"' : "") + ' title="' + esc(tip) + '">'
      + '<div class="c5d-syi">' + (src ? '<img src="' + src + '" alt="" loading="lazy">' : '<span>?</span>') + '</div>'
      + '<div class="c5d-sylv mono">Lv.' + lv + '</div>'
      + '<div class="c5d-sybar"><i style="width:' + p + '%"></i></div>'
      + '<div class="c5d-sypct">' + (lv <= 0 ? "0%" : p + "%") + '</div>'
      + '<div class="c5d-syeta">' + (full ? "만렙" : (lv <= 0 ? "미보유" : (eta ? (eta + '<span class="c5d-syetad">완료예정</span><span class="c5d-sydays">' + r.days + "일</span>") : "—"))) + '</div>'
      + '</div>';
  }
  /* 한 그리드에 3줄 — 각 줄 첫 타일이 1열에서 시작해 줄을 끊는다 */
  function symTiles(B, c) {
    var S = c.sym;
    if (!c.has) {
      return '<div class="c5d-synone">닉네임을 등록하면 <b>아케인 6 · 어센틱 6 · 그랜드</b> 타일이 여기에 채워져요</div>';
    }
    var rows = [
      { list: symOrder(S.arcane), kind: "arcane" },
      { list: symOrder(S.authentic), kind: "authentic" },
      { list: symOrder(S.grandList || []), kind: "grand" }
    ];
    var h = '<div class="c5d-sygrid">';
    for (var i = 0; i < rows.length; i++) {
      for (var j = 0; j < rows[i].list.length; j++) h += symTile(B, c, rows[i].list[j], rows[i].kind, j === 0);
    }
    return h + '</div>';
  }
  function symChips(B, c) {
    var list = [];
    var i, s;
    for (i = 0; i < c.sym.arcane.length; i++) { s = c.sym.arcane[i]; list.push({ s: s, max: 20 }); }
    for (i = 0; i < c.sym.authentic.length; i++) { s = c.sym.authentic[i]; list.push({ s: s, max: 11 }); }
    if (!list.length) return "";
    var h = '<div class="c5d-chipw">';
    for (i = 0; i < list.length; i++) {
      s = list[i].s;
      var src = symIcon(B, s);
      var full = num(s.level) >= list[i].max;
      var r = !full ? symCalcOne(B, c, s) : null;
      var eta = (r && r.days > 0) ? symMaxDateTxt(r.days) : "";
      h += '<span class="c5d-syc' + (full ? " max" : "") + '">'
        + (src ? '<img src="' + src + '" alt="" loading="lazy">' : '')
        + esc(shortSym(s.name)) + '<b>' + num(s.level) + '</b>'
        + (eta ? '<em style="font-style:normal;font-size:8.5px;color:#fda4af;margin-left:3px">' + esc(eta) + '</em>' : '')
        + '</span>';
    }
    return h + '</div>';
  }
  function shortSym(n) {
    return String(n || "").replace(/\s+/g, "").replace(/심볼$/, "");
  }

  /* v242 — 주간 결정석 보스 1인 솔플 판매가(메소) — 보스 이름·난이도(영문/한글)로 C5_CALC.crystals 표 조회.
     · 난이도를 모르는 옛 데이터(diff 빈 값)면 그 보스의 가장 높은 결정석 값으로 */
  function crystalSoloOf(B, name, diff) {
    try {
      var CR = B && B.CALC && B.CALC.crystals;
      if (!CR || typeof CR.byName !== "function" || typeof CR.price !== "function") return 0;
      var nm = String(name || "").replace(/^시즌 보스\s*/, "").trim();
      var b = CR.byName(nm);
      if (!b) return 0;
      var dk = DIFF_KR[String(diff || "").toLowerCase()] || String(diff || "");
      if (!dk) {
        var best = 0;
        for (var i = 0; i < b.diffs.length; i++) { var vv = num(b.diffs[i][1], 0); if (vv > best) best = vv; }
        return best;
      }
      return num(CR.price(b, dk), 0);
    } catch (e) { return 0; }
  }
  /* 이번 주 보스 현황 */
  function bossBlock(B, c) {
    var sc = c.sc;
    var limit = sc.limit || 12;
    var clears = Math.min(sc.clears, limit);
    /* 51차 (v130 P0) — «결정석 한도»(주 12칸)와 «보스 완료/등록 수»를 한 숫자에 섮지 않아요.
       · 결정석 0/12 = 격파해서 채운 결정석 칸
       · 보스 완료 0/등록 3 = 스케줄러에 등록한 보스 중 몇 마리 잡았는가
       56차 (v137 P1) — 두 숫자의 출처를 하나로 적어요.
       · 결정석 칸 = 스케줄러 weekly_boss_clear_count (최대 12칸) — 격파 수와 다를 수 있다
       · 보스 완료 = cleared 목록 수 (힐데처럼 결정석 칸을 쓰지 않는 격파가 들어가요)
       → 갈리면 «왜 다른지» 한 줄을 같은 카드에 적고, 칸 수를 격파 수처럼 쓰지 않아요. */
    var regL = [];
    try { regL = (B.data && B.data.scheduler && B.data.scheduler.registered_weekly) || []; } catch (eR) { regL = []; }
    /* v146 — 결정석 칸·목록은 «주간 결정석 보스»만 (일간 보스 반 레온·아카이럼과 시즌 보스 힐데는 제외) */
    var wk = sc.weekly || sc.cleared;
    /* v175 — 챌린저스 월드(시즌 보스 힐데)는 주간 결정석 12칸 한도 밖(+1)에 있어요.
       · 힐데는 결정석 대신 황금 메소 주머니(노멀 2억 · 하드 4.5억 · 익스트림 7.5억)를 줘요.
       · 일반 월드(c.generalWorld)는 기존 12칸 그대로예요. */
    var isCh = !c.generalWorld;
    var hildeRec = null;
    if (isCh) {
      for (var hk = 0; hk < sc.cleared.length; hk++) {
        if (String(sc.cleared[hk].name || "").indexOf("힐데") >= 0) { hildeRec = sc.cleared[hk]; break; }
      }
    }
    var hildeDone = !!hildeRec;
    var hildeDiff = hildeDone ? String(hildeRec.diff || "normal").toLowerCase() : "";
    if (hildeDone && !HILDE_MESO[hildeDiff]) hildeDiff = "normal";
    var hildeKr = hildeDone ? (HILDE_KR[hildeDiff] || hildeDiff) : "";
    var hildeMeso = hildeDone ? (HILDE_MESO[hildeDiff] || 0) : 0;

    /* v242 — 스케줄러에 «등록»된 주간 보스도 결정석 칸에 표시해요
       (사용자 2026-12-31: 「결정석한도는」·「스캐줄려등롣되있는보스」·「이미지불러서」·「비활성화표시처럼색빼놓고」·
        「깬거들만」·「색나오개하셈」·「챌린저스 티어뱃지처럼」·「12개이상 등록되어있으면 등록되어있는 상위12마리출력잉거로」)
       · 격파 = 컬러 초상화(.on) · 스케줄러에 등록만 됨(미격파) = 티어 뱃지 잠금 스타일과 같은 회색(.off: grayscale(1) + opacity .45)
       · cleared ∪ 스케줄러 등록 보스를 BOSS_ALIAS 로 정규화·중복 제거하고 isWeeklyCrystalBoss 인 «주간 결정석 보스»만
       · 12마리 초과 → 결정석 값(1인 솔플가) 높은 순 상위 12마리 (격파 여부·색은 그대로 붙여요)
       · 등록만 된 보스는 결정석 clears/limit · «현재 확보» 수익에는 넣지 않아요 */
    var regRaw = null;
    try { regRaw = (B.data && B.data.scheduler && B.data.scheduler.registered_bosses) || null; } catch (eRB) { regRaw = null; }
    var regEntries = [], rbi;
    if (regRaw && regRaw.length) {
      for (rbi = 0; rbi < regRaw.length; rbi++) {
        var rp = String(regRaw[rbi] || "").split("|");
        var rnm = String(rp[0] || "").trim();
        if (rnm) regEntries.push({ name: rnm, diff: String(rp[1] || "").toLowerCase() });
      }
    } else if (regRaw == null) {
      /* 옛 페이로드(registered_bosses 없음) — registered_weekly 에 보스 이름이 들어 있던 경우만 보스로 인정 */
      for (rbi = 0; rbi < regL.length; rbi++) {
        var wnm = String(regL[rbi] || "").trim();
        if (wnm && isWeeklyCrystalBoss(wnm, "")) regEntries.push({ name: wnm, diff: "" });
      }
    }
    function slotNormKey(name) {
      var nm = String(name || "").replace(/\s+/g, " ").trim();
      var ky = BOSS_ALIAS[nm] || nm;
      var cbn = null;
      try { cbn = (B.CALC && B.CALC.crystals && B.CALC.crystals.byName) ? B.CALC.crystals.byName(nm) : null; } catch (eSN) { cbn = null; }
      return normName(cbn ? cbn.name : ky);
    }
    var regHildeDiff = "";
    for (rbi = 0; rbi < regEntries.length; rbi++) {
      if (String(regEntries[rbi].name || "").indexOf("힐데") >= 0 && !regHildeDiff) regHildeDiff = String(regEntries[rbi].diff || "").toLowerCase();
      if (String(regEntries[rbi].name || "").indexOf("힐데") >= 0 && HILDE_MESO[String(regEntries[rbi].diff || "").toLowerCase()]) regHildeDiff = String(regEntries[rbi].diff || "").toLowerCase();
    }
    if (regHildeDiff && !HILDE_MESO[regHildeDiff]) regHildeDiff = "";
    var hildeRegOk = !hildeDone && !!regHildeDiff && !!HILDE_MESO[regHildeDiff];
    var hildeRegKr = hildeRegOk ? (HILDE_KR[regHildeDiff] || regHildeDiff) : "";
    var hildeExpectMeso = hildeDone ? hildeMeso : (hildeRegOk ? HILDE_MESO[regHildeDiff] : 0);
    var slotAll = [], slotSeen = {}, si, snm, sdf, skey;
    for (si = 0; si < wk.length; si++) {
      var wr = wk[si] || {};
      snm = String(wr.name || "").replace(/^시즌 보스\s*/, "").trim();
      sdf = String(wr.diff || "").toLowerCase();
      if (!snm || !isWeeklyCrystalBoss(snm, sdf)) continue;
      skey = slotNormKey(snm);
      if (!skey || slotSeen[skey]) continue;
      slotSeen[skey] = 1;
      slotAll.push({ name: snm, diff: sdf, cleared: true, val: crystalSoloOf(B, snm, sdf) });
    }
    for (si = 0; si < regEntries.length; si++) {
      snm = String(regEntries[si].name || "").replace(/^시즌 보스\s*/, "").trim();
      sdf = String(regEntries[si].diff || "").toLowerCase();
      if (!snm || String(regEntries[si].name || "").indexOf("힐데") >= 0) continue;   /* 힐데는 +1 칸 전용 */
      if (!isWeeklyCrystalBoss(snm, sdf)) continue;
      skey = slotNormKey(snm);
      if (!skey || slotSeen[skey]) continue;                                          /* 이미 격파한 보스·중복 등록 */
      slotSeen[skey] = 1;
      slotAll.push({ name: snm, diff: sdf, cleared: false, val: crystalSoloOf(B, snm, sdf) });
    }
    var slotCapped = slotAll.length > limit;
    var slotShow = slotAll;
    if (slotCapped) {
      slotShow = slotAll.slice(0).sort(function (a, b2) {
        if (b2.val !== a.val) return b2.val - a.val;
        if (a.cleared !== b2.cleared) return a.cleared ? -1 : 1;
        return 0;
      }).slice(0, limit);
    }
    var slotCells = slotShow.slice(0);
    while (slotCells.length < limit) slotCells.push(null);
    var slotExpCrystal = 0, slotNowCrystal = 0, slotNowN = 0, slotOffN = 0;
    for (si = 0; si < slotShow.length; si++) {
      slotExpCrystal += num(slotShow[si].val, 0);
      if (slotShow[si].cleared) { slotNowCrystal += num(slotShow[si].val, 0); slotNowN++; } else slotOffN++;
    }
    var cryExp = slotExpCrystal + hildeExpectMeso;     /* 예상 수익 — 격파 + 등록(미격파) 상위 12마리 + 힐데 주머니(예상) */
    var cryNow = slotNowCrystal + hildeMeso;           /* 현재 확보 — 실제 격파한 보스(+힐데 격파)만 */
    var cryPartial = (slotOffN > 0) || (isCh && hildeRegOk);

    var regN = regL.length, doneN = sc.cleared.length;
    var doneCry = doneN - (isCh && hildeDone ? 1 : 0);   /* v175 — 힐데는 한도 밖(+1)이라 초과 수에서 빼요 */
    var slotGap = doneCry > clears;         /* 격파는 결정석 칸보다 많다(칸을 안 쓰는 보스 포함) */
    var slotGap2 = clears > doneCry;        /* 칸 기록이 격파 목록보다 많다(API 목록 축약) */
    var gapNote = slotGap
      ? ' · <b>' + esc(String(doneCry - clears)) + '마리</b>는 결정석 없는 격파(월간 보스 등)라 「보스 완료」에만 세요'
      : (slotGap2 ? ' · 결정석 칸은 스케줄러 집계(격파 목록보다 많을 수 있어요)' : '');
    if (isCh && hildeDone) gapNote += ' · <b>힐데</b>는 주간 ' + limit + '칸 한도 외(+1)라 「보스 완료」와 힐데 칸에 세요';
    var hasSc = !!(c.has && B.data && B.data.scheduler);
    var bossLine = hasSc
      ? '보스 완료 <b>' + doneN + '</b> · 주간 콘텐츠 등록 <b>' + regN + '</b>'
      : '보스 완료 <b>—</b>';
    var hildeTip = hildeDone
      ? '시즌 보스 힐데 ' + hildeKr + ' 격파 — 주간 ' + limit + '칸 한도 밖(+1) · 결정석 대신 황금 메소 주머니 ' + mesoShort(hildeMeso)
      : (hildeRegOk
        ? '시즌 보스 힐데 ' + hildeRegKr + ' — 스케줄러에 등록됨 (아직 미격파) · 주간 ' + limit + '칸 한도 밖(+1) · 결정석 대신 황금 메소 주머니 ' + mesoShort(hildeExpectMeso) + ' 예상'
        : '시즌 보스 힐데 — 주간 ' + limit + '칸 한도 밖(+1) · 아직 안 잡았어요(결정석 대신 황금 메소 주머니)');
    var pipsTitle = '결정석 칸 ' + limit + '개 중 ' + clears + '개 채움'
      + ' · 스케줄러에 등록된 주간 결정석 보스 ' + slotShow.length + '마리(격파 ' + slotNowN + ' · 미격파 ' + slotOffN + ')'
      + (slotCapped ? ' · 12마리 초과 → 결정석 상위 12마리' : '')
      + (isCh ? ' · 힐데 ' + (hildeDone ? hildeKr + ' 격파' : (hildeRegOk ? hildeRegKr + ' 등록(미격파)' : '미격파')) + '(+1칸)' : '');
    var h = '<div class="c5d-pb">'
      + '<div class="c5d-pbh" title="주간 결정석 한도 — 스케줄러에 등록한 보스를 잡으면 채워지는 칸(주 '
        + limit + '칸) · 별개의 「보스 완료 · 주간 콘텐츠 등록」은 아래 줄에 있어요"><span class="c5d-pi">⚔️</span><b>결정석 한도</b>'
      + srcChip(B, 'boss')
      + '<span class="c5d-pbv">' + (hasSc ? clears : "—") + '<i>/' + limit + '</i>'
      + (isCh ? '<em class="c5d-pbv-h' + (hildeDone ? " on" : "") + '" title="' + esc(hildeTip) + '">+' + (hildeDone ? 1 : 0) + '</em>' : '')
      + '</span></div>'
      + '<div class="c5d-pips' + (isCh ? " plus" : "") + '" title="' + esc(pipsTitle) + '">';
    for (var i = 0; i < limit; i++) {
      var sl = slotCells[i];
      if (!sl) { h += '<span class="c5d-pip"></span>'; continue; }
      var src = bossPortrait(B, sl.name) || "";
      var slKr = DIFF_KR[sl.diff] || sl.diff || "";
      var slTip = sl.name + (slKr ? " " + slKr : "") + (sl.cleared ? " · 이번 주 격파 (결정석)" : " · 스케줄러에 등록됨 (아직 미격파 — 회색)")
        + (sl.val > 0 ? " · 결정석 " + mesoShort(sl.val) : "");
      h += '<span class="c5d-pip ' + (sl.cleared ? "on" : "off") + '" data-boss="' + esc(sl.name) + '" data-diff="' + esc(sl.diff || "")
        + '" data-state="' + (sl.cleared ? "cleared" : "registered") + '" title="' + esc(slTip) + '">'
        + (src ? '<img src="' + src + '" alt="' + esc(sl.name) + '">' : '<b>' + (sl.cleared ? '✓' : '·') + '</b>')
        + '</span>';
    }
    if (isCh) {
      /* v242 — 힐데 칸은 항상 표시: 격파 = 컬러(.on) · 미격파 = 회색(.off) 초상화 */
      var hsrc = bossPortrait(B, "힐데") || "";
      h += '<span class="c5d-pipsep" aria-hidden="true">+</span>'
        + '<span class="c5d-pip c5d-hilde ' + (hildeDone ? "on" : "off") + '" data-hilde="' + (hildeDone ? esc(hildeDiff) : (hildeRegOk ? esc(regHildeDiff) : "0")) + '"'
        + (hildeDone ? ' data-hildemeso="' + hildeMeso + '"' : (hildeRegOk ? ' data-hildemesoreg="' + hildeExpectMeso + '"' : ''))
        + ' title="' + esc(hildeTip) + '">'
        + (hsrc ? '<img src="' + hsrc + '" alt="힐데">' : '<b>힐</b>')
        + '</span>';
    }
    h += '</div>';
    /* v242 — 아이콘 줄 아래 안내 (사용자: 「그리고밑에안내에 스케줄러에등록되어있는보스가출력되요」) */
    h += '<div class="c5d-pipnote">스케줄러에 등록되어 있는 보스가 출력돼요'
      + (slotCapped ? ' · 12마리 초과 시 결정석 상위 12마리만 보여요' : '')
      + (slotOffN > 0 ? ' · 회색은 아직 안 잡은 보스예요' : '')
      + '</div>';
    /* v242 — 예상 수익 (사용자: 「밑에수익뜨게해」·「예상수익」)
       · 상위 12칸에 보이는 «격파 + 스케줄러 등록» 주간 결정석 보스의 1인 솔플 결정석 합 + (챌린저스) 힐데 황금 메소 주머니
       · «현재 확보» = 실제로 격파한 보스(+힐데 격파)만 — 등록만 된 보스는 예상에만 들어가요 */
    if (hasSc && cryExp > 0) {
      var cEok = mesoShort(cryExp), nowEok = mesoShort(cryNow);
      var capTxt = slotCapped ? '상위 12마리' : ('등록 ' + slotShow.length + '마리');
      var hPartTxt = '';
      if (isCh) {
        if (hildeDone) hPartTxt = '힐데 주머니 ' + mesoShort(hildeMeso) + ' 포함';
        else if (hildeRegOk) hPartTxt = '힐데 주머니 ' + mesoShort(hildeExpectMeso) + ' 예상 포함';
        else hPartTxt = '힐데 주머니 별도';
      }
      h += '<div class="c5d-crytot" data-crytot="' + cryExp + '" data-cryexp="' + cryExp + '" data-crynow="' + cryNow
        + '" data-crycrystal="' + slotExpCrystal + '" data-hildemeso="' + hildeMeso + '"'
        + (isCh ? ' data-hildeexp="' + hildeExpectMeso + '"' : '') + '>'
        + '💰 주간 예상 수익 <b>총 약 ' + cEok + ' 메소</b>'
        + '<span>(1인 기준 · ' + capTxt + (hPartTxt ? ' · ' + hPartTxt : '') + ')</span>'
        + (cryPartial
            ? (cryNow > 0
              ? '<em class="c5d-crynow">현재 확보 약 ' + nowEok + '</em>'
              : '<em class="c5d-crynow">아직 격파한 보스 없음 — 스케줄러에 등록된 보스 기준 예상이에요</em>')
            : '')
        + (isCh
            ? (hildeDone
              ? '<em class="c5d-crynote">· 힐데는 결정석 없음 — 황금 메소 주머니(' + esc(hildeKr) + ')로 합산했어요</em>'
              : (hildeRegOk
                ? '<em class="c5d-crynote">· 힐데는 결정석 없음 — 스케줄러에 등록된 힐데(' + esc(hildeRegKr) + ') 황금 메소 주머니 ' + mesoShort(hildeExpectMeso) + '을 예상에 넣었어요(아직 미격파)</em>'
                : '<em class="c5d-crynote">· 힐데는 결정석 없음 (황금 메소 주머니 별도 — 노멀 2억 · 하드 4.5억 · 익스트림 7.5억)</em>'))
            : '')
        + '</div>';
    }
    h += '<div class="c5d-pbf">';
    if (!c.has || !B.data.scheduler) {
      h += bossLine + ' <span class="c5d-sub2">· 결정석 <b>' + (c.has ? '0' : '—') + '/' + limit + '</b></span> · 게임 안 <b>스케줄러</b>에 등록한 보스를 잡으면 결정석 칸이 자동으로 채워져요 (일주일에 ' + limit + '칸까지)';
    } else if (wk.length) {      var names = [];
      for (var j = 0; j < wk.length && j < 8; j++) {
        var df = wk[j].diff;
        names.push(esc(wk[j].name) + (df ? ' <span class="c5d-dim">' + esc(DIFF_KR[df] || df) + '</span>' : ""));
      }
      h += bossLine
        + ' <span class="c5d-sub2">· 결정석 <b>' + clears + '/' + limit + '</b>'
        + (sc.left ? ' · 남은 <b class="red">' + sc.left + '칸</b>' : ' · <b class="ok">이번 주 한도 다 씀</b>')
        + (sc.date ? ' · ' + esc(sc.date) + ' 기준' : '') + gapNote + '</span>'
        + '<br>' + names.join(' <span class="c5d-sep">·</span> ')
        + (wk.length > 8 ? ' 외 ' + (wk.length - 8) + '종' : '');
    } else if (sc.cleared.length) {
      h += bossLine + ' <span class="c5d-sub2">· 결정석 <b>' + clears + '/' + limit + '</b>'
        + (sc.date ? ' · ' + esc(sc.date) + ' 기준' : '') + gapNote + '</span> · 격파 기록에 <b>주간 결정석 보스</b>가 없어요';
    } else {
      h += bossLine + ' <span class="c5d-sub2">· 결정석 <b>0/' + limit + '</b>'
        + (sc.clears ? ' (격파 ' + sc.clears + '칸)' : '') + '</span> · '
        + '<b>스케줄러에 등록한 보스만</b> 잡혀요 — 이번 주 격파 기록이 없어요';
    }
    h += '</div></div>';
    return h;
  }

  /* ── 8. 시점별 지금 할 일 (STEP 0~4) — v255 화면 출력 제거 · 데이터(STEPS)만 유지 ── */
  var STEPS = [
    {
      id: "s0", n: "STEP 0", icon: "⏰", title: "오늘 밤까지인 것 (12/16 23:59)",
      until: dateAt(2026, 12, 17),
      cond: function () { return ymd(today()) < "2026-12-17"; },
      condTxt: function () { return "12/16 23:59까지"; },
      /* 마감(12/17 00:00)이 지나면 이 단계는 목록에서 빠짐 — 40차 P0 #4 */
      expired: function () { return ymd(today()) >= "2026-12-17"; },
      items: [
        { id: "d_winter", t: "<b>윈터 카운트다운</b> 즉시 선물 <b>수령</b>", m: "상급 EXP 4,000 · 성장의 비약 · VIP 부스터 · 사우나 최대 6장 → <b>본섭</b>에서 [받기] · <b>수령 12/16 23:59</b> · 사용 12/17 02:00" },
        { id: "d_sauna", t: "<b>VIP 사우나</b>는 오늘 23:59 안에 다 태우기", m: "사우나 이용권은 <b>12/16 23:59 사용 종료</b> — 충전해 둔 시간도 같은 시각에 사라져요 · 챌린저스로 옮길 수 없으니 오늘 <b>본섭</b>에서 다 쓰세요", hot: true }
      ]
    },
    {
      id: "s1", n: "STEP 1", icon: '<img src="assets/tera-blink.png" alt="" style="width:16px;height:16px;vertical-align:-3px;border-radius:50%">', title: "시즌 첫날 (12/17 · Lv.200~260)",
      cond: function () { return openPassed() && (!this.lv || this.lv < 260); },
      condTxt: function () { return !openPassed() ? "12/17 09:00 오픈" : "지금"; },
      items: [
        { id: "t1_server", t: "챌린저스 <b>1~3 서버</b>에서 캐릭터 만들기", m: "본섭 <b>일반 월드</b> 리프 (에오스·헬리오스 제외)" },
        { id: "t1_200", t: "<b>테라 블링크</b>로 200레벨까지", m: "슈피겔만 모자로 건너뛰기 → 60·100·200 전직" },
        { id: "t1_260", t: "260레벨까지 바로 올리기", m: "<b>버닝 BEYOND MAX(1+1)</b> + <b>솔 야누스 30레벨</b> 지원 수령" },
        { id: "t1_pass", t: "패스 3종 켜기", m: "<b>EXP</b> · <b>프리미엄</b> · <b>제네시스</b>" },
        { id: "t1_dvaoff", t: "<b>D.Va 자폭</b> 자동 발동 끄기", m: "<b>260 전엔 꼭 끄기</b> · 경험치 증가 효과가 안 붙어요 · 하루 1회, 최대 5회까지 쌓여요", hot: true },
        { id: "t1_gift", t: "SELECTION 쇼케이스 선물 받기", m: "수령 12/30 23:59 · 선택권 3 · EXP 2,000" },
        { id: "t1_crimson", t: "크림슨 메카베리 받을 캐릭터 정하기", m: "12/30 23:59까지 · 280레벨 이상만 받아요 → 12/30까지 280을 못 넘으면 <b>본섭 캐릭터</b>로 (12/31 02:00 만료)" }
      ]
    },
    {
      id: "s2", n: "STEP 2", icon: "🌱", title: "1~2주차 성장 (Lv.260~278)",
      cond: function () { return openPassed() && this.lv >= 260 && this.lv <= 278; },
      condTxt: function () { return !this.lv ? "Lv.260 달성 시" : (this.lv < 260 ? "Lv.260 달성 시" : "지금"); },
      items: [
        { id: "t2_farm2", t: "<b>블루베리 농장</b> 입장권 돌리기", m: "260부터 사용 가능 · 1회(30분)가 <b>260~269는 62~72%</b>(2장이면 1업) · 270~274 32%대(4장) · 285+는 2.59% 이하" },
        { id: "t2_farm3", t: "<b>크림슨 메카베리</b> 수령", m: "280~299 전용 · 수령 12/30 23:59 · 만료 12/31 02:00" },
        { id: "a_g4_1", t: "하트 확보 → <b>페어리 하트</b>", m: "골드 티어 보상 · 상점 구매 금지" },
        { id: "a_g4_4", t: "<b>특수반지 Lv.4</b> 선택권", m: "실버 티어 · 리스트레인트 링 4레벨 / 컨티뉴어스 링 4레벨" },
        { id: "a_g3_1", t: gloss("<b>여명</b>", "여명 장신구 4부위 — 트왈마·에스텔라·가엔링·데브펜") + " 4부위 <b>17성 강화권</b>", m: "일반 챌린저스 상점 160제 17성 강화권 ×3 (+출석 1장)" },
        { id: "a_g3_4", t: gloss("<b>여명</b>", "여명 장신구 4부위 — 트왈마·에스텔라·가엔링·데브펜") + " 장비 <b>공격력 주문서</b> ×10", m: "일반 챌린저스 상점" },
        { id: "a_g5_1", t: "<b>아케인 장갑 18성</b> (옥션)", m: "도전자 8부위 중 1부위만 교체 → 7세트 유지" },
        { id: "a_g2_1", t: "보조무기·미트라 <b>레전드리 잠재</b>", m: "200제 카르마 레전드리 잠재능력 주문서 100%" }
      ]
    },
    {
      id: "s3", n: "STEP 3", icon: "🔥", title: "3~5주차 해방 & 280+ (12/31~1/20)",
      cond: function () { return openPassed() && (this.lv >= 279 || ymd(today()) >= "2026-12-31"); },
      condTxt: function () { return !this.lv ? "12/31 · Lv.280" : (this.lv < 279 && ymd(today()) < "2026-12-31" ? "Lv.280 달성 시" : "지금"); },
      items: [
        { id: "t3_quest", t: "해방 퀘스트 <b>먼저 받기</b>", m: "주간 보스 돌기 전에 먼저" },
        { id: "t3_geommit", t: "주간 보스 + 검은 마법사 격파 확보",
          /* 43차 (v122) — 해방 1/1 은 «패스 있음»일 때만. 패스 없음이면 2/18경(흔적 1배) */
          m: function (B) {
            var pr = null;
            try { pr = (B && typeof B.prefs === "function") ? B.prefs() : null; } catch (e) {}
            if (pr && pr.genPass) return "1/1~1/7 해방 목표 · 제네시스 패스(흔적 3배)";
            return "패스 없음(흔적 1배) 기준 2/18경 해방 목표 — 패스를 켜면 1/1~1/7";
          } },
        { id: "t3_hill", t: "<b>하드 힐데</b> 1인 격파", m: "그랜드마스터 조건" },
        { id: "a_g1_1", t: "제네시스 무기 <b>윗잠 등급</b>", m: "사파이어 티어의 200제 카르마 레전드리 잠재 주문서 100%" },
        { id: "a_g1_5", t: "제네시스 무기 <b>에디셔널 유니크</b>", m: "사파이어 티어의 200제 에디셔널 유니크 주문서 100%" }
      ]
    },
    {
      id: "s4", n: "STEP 4", icon: "👑", title: "해방 후 ~ 본섭 이전 준비 (1/21~3/18 점검 전)",
      cond: function () { return ymd(today()) >= "2027-01-21"; },
      condTxt: function () { return ymd(today()) < "2027-01-21" ? "1/21 세렌부터" : "지금"; },
      items: [
        { id: "t1_p1", t: "<b>세렌</b>", m: "01/21" },
        { id: "t1_p2", t: "<b>칼로스</b>", m: "01/28" },
        { id: "t1_p3", t: "<b>대적자</b>", m: "02/04 · 코인 총 10,500개" },
        { id: "t1_p4", t: "<b>카링</b>", m: "02/11" },
        { id: "t1_p5", t: "<b>벨로나</b>", m: "02/18" },
        { id: "a_g1_4", t: "무기 <b>대적자 블랙큐브</b> 마무리", m: "대적자 코인샵" },
        { id: "a_g5_2", t: "<b>메멘토 18성 강화권 ×3</b> (마스터)", m: "아케인 방어구 3부위" },
        { id: "t6_supply", t: "<b>서플라이</b> 보상 받기", m: "3/18~3/24 23:59 · 일반 월드 260+ 에서" }
      ]
    }
  ];

  /* 목표(에메랄드/다이아/마스터/그마/챌린저) 연동 — 목표 밖 단계·항목은 목록에서 뺀다 */
  var GOAL_LV_FB = { emerald: 260, diamond: 275, master: 280, gm281: 281, gm285: 285, challenger: 285 };
  var GOAL_PT_FB = { emerald: 30000, diamond: 50000, master: 70000, gm281: 110000, gm285: 110000, challenger: 150000 };
  var GOAL_NAME_FB = { emerald: "에메랄드", diamond: "다이아", master: "마스터", gm281: "281+그마", gm285: "285+그마", challenger: "챌린저" };
  function goalInfo(B) {
    var pr = null;
    try { if (B && typeof B.prefs === "function") pr = B.prefs(); } catch (e) { pr = null; }
    var key = (pr && pr.goal) || "gm285";
    var g = (B && B.goals && B.goals[key]) || {};
    return {
      key: key,
      lv: num(g.lv) || GOAL_LV_FB[key] || 285,
      pt: num(g.pt) || GOAL_PT_FB[key] || 110000,
      name: g.name || GOAL_NAME_FB[key] || "그랜드마스터"
    };
  }
  function stepVisible(st, g) {
    /* 마감이 지난 단계(STEP 0)는 목표와 무관하게 뺀다 — 오늘 할 일에 남기지 않는다 */
    try { if (st && typeof st.expired === "function" && st.expired()) return false; } catch (e0) {}
    if (!g) return true;
    if (st.id === "s3") return g.lv >= 280 || g.pt >= 70000;      /* 해방·280+ 단계 */
    if (st.id === "s4") return g.lv >= 281 || g.pt >= 110000;     /* 해방 후 ~ 리프 */
    return true;
  }
  function stepItemAllowed(id, g) {
    if (!g) return true;
    if (id === "t3_hill") return g.pt >= 110000;                  /* 하드 힐데 = 그랜드마스터 게이트 */
    if (id === "t2_farm3" || id === "t3_quest" || id === "t3_geommit" ||
        id === "a_g1_1" || id === "a_g1_5" || id === "t1_crimson") return g.lv >= 280;   /* 크림슨·해방·제네시스 무기 */
    if (id === "t2_farm2") return g.lv >= 260;                   /* 블루베리 농장 = 260부터 · 260~269가 1장 62~72%로 가장 이득 */
    if (id === "a_g5_1") return g.pt >= 50000;                   /* 아케인 장갑 18성 = 다이아 이상 */
    if (id === "t1_p1" || id === "t1_p2" || id === "t1_p3" || id === "t1_p4" || id === "t1_p5" ||
        id === "a_g1_4" || id === "a_g5_2" || id === "t6_supply") return g.lv >= 281 || g.pt >= 110000;
    return true;
  }
  function stepItemsFor(st, g) {
    var out = [];
    if (!stepVisible(st, g)) return out;
    for (var i = 0; i < st.items.length; i++) if (stepItemAllowed(st.items[i].id, g)) out.push(st.items[i]);
    return out;
  }

  function stepState(st, lv, items) {
    items = items || st.items;
    var total = items.length, done = 0;
    for (var i = 0; i < total; i++) if (stepDone(items[i].id)) done++;
    if (!total) return { k: "done", done: 0, total: 0, hide: true };
    if (done >= total) return { k: "done", done: done, total: total };
    /* 마감이 지난 단계 — 항목을 다 하지 않았는데 「완료」로 세면 «진행 중»이 완료로 둔갑해요.
       → 따로 «past(지난 단계·마감)»로 두고 완료 수에 넣지 않는다 (트랙1 P0) */
    if (st.until && ymd(today()) >= ymd(st.until)) return { k: "past", done: done, total: total };
    var ok = false;
    try { ok = !!st.cond.call({ lv: lv }); } catch (e) { ok = false; }
    return { k: ok ? "now" : "soon", done: done, total: total };
  }

  var CURRENT_DONE = null;   /* render 시 ctx.questDone 로 교체 */
  function stepDone(id) {
    if (CURRENT_DONE) { try { return !!CURRENT_DONE(id); } catch (e) {} }
    return lsGet(CK_PREFIX + id) === "1";
  }

  /* v255 — 사용자 지시 «이거도없애»: 「🎯 시점별 지금 할 일」(STEP 0→4) 화면 출력 제거.
     · STEPS 데이터·goalInfo 는 오늘 챙길 일 코멘트(diagBoard)·진행 게이지가 계속 써요. */

  /* 할 일 한 줄 — index.html 의 change 위임(data-ck)을 그대로 타되,
     체크박스 id 는 이 탭 전용 접두사를 붙여 다른 탭과 겹치지 않게 해요. */
  function localRow(B, it) {
    var done = stepDone(it.id);
    if (B.ids) B.ids.push(it.id);
    var cbId = "c5dck_" + it.id;
    /* 43차 (v122) — 항목 설명은 패스 설정에 따라 달라질 수 있다(m 함수 허용) */
    var mtxt = "";
    try { mtxt = (typeof it.m === "function") ? String(it.m(B) || "") : (it.m || ""); } catch (eM) { mtxt = ""; }
    /* 40차 P0 #7 — 체크 행 전체가 누르는 영역(label) */
    return '<label class="crow' + (done ? " done" : "") + (it.hot ? " hot" : "") + '" for="' + cbId + '">'
      + '<input class="chk" type="checkbox" id="' + cbId + '" data-ck="' + it.id + '"' + (done ? " checked" : "") + '>'
      + '<div class="cb"><div class="ctrow"><span class="ct">' + it.t + '</span>'
      + '<span class="bd" data-bd="' + it.id + '">'
      + (done ? '<span class="badge clr">완료</span>' : '<span class="badge ing">할 일</span>')
      + '</span></div>'
      + (mtxt ? '<div class="cm">' + mtxt + '</div>' : '')
      + '</div></label>';
  }

  /* STEP 체크박스 변경 직후 — 카드 하단 「N / M 완료」와 섹션 합계를 다시 계산해요.
     index.html onChange/paint 가 호출해요. (전역 체크 집계만 갱신되던 문제 수정) */
  function refreshStepCounts(doc) {
    doc = doc || root.document || ((typeof document !== "undefined") ? document : null);
    if (!doc || !doc.querySelectorAll) return;
    try {
      var steps = doc.querySelectorAll(".c5d-step");
      for (var i = 0; i < steps.length; i++) {
        var st = steps[i];
        var all = st.querySelectorAll ? st.querySelectorAll("input.chk") : [];
        if (!all || !all.length) continue;
        var on = st.querySelectorAll ? st.querySelectorAll("input.chk:checked") : [];
        var foot = st.querySelector ? st.querySelector(".c5d-stepfoot") : null;
        if (foot) foot.textContent = (on ? on.length : 0) + " / " + all.length + " 완료";
      }
      var sec = doc.querySelector(".c5d-steps");
      if (sec) {
        var qc = sec.querySelector ? sec.querySelector(".c5d-qc") : null;
        var a2 = sec.querySelectorAll ? sec.querySelectorAll("input.chk") : [];
        var o2 = sec.querySelectorAll ? sec.querySelectorAll("input.chk:checked") : [];
        if (qc && a2 && a2.length) qc.innerHTML = "<b>" + (o2 ? o2.length : 0) + "</b>/" + a2.length;
        var cur = sec.querySelector ? sec.querySelector(".c5d-step.now") : null;
        var nowSpan = sec.querySelector ? sec.querySelector(".c5d-nowbar span") : null;
        if (cur && nowSpan && cur.querySelectorAll) {
          var ca = cur.querySelectorAll("input.chk") || [];
          var co = cur.querySelectorAll("input.chk:checked") || [];
          var rem = ca.length - co.length;
          nowSpan.textContent = rem > 0 ? (rem + "개 남았어요") : "다 끝냈어요";
        }
      }
    } catch (e) {}
  }

  /* ── 9. 🛡️ 히어로(2026) 세팅 — 별도 탭 ──────────────────────────────── */
  /* 마스터리·강화 코어 1차 목표선 — 환산주스탯 헥사 화면이 쓰는 구간 */
  var HEXA_FIRST_TARGET = 4;
  var HEXA_NEXT_TARGET = 8;

  function normSkill(s) {
    return String(s == null ? "" : s).replace(/\s+/g, "").replace(/VI$/i, "");
  }
  /* 내 6차 코어 목록에서 단계에 해당하는 코어를 찾는다 */
  function findCore(cores, skills) {
    var i, j;
    for (i = 0; i < cores.length; i++) {
      var cn = normSkill(cores[i] && cores[i].name);
      for (j = 0; j < skills.length; j++) {
        var sn = normSkill(skills[j]);
        if (!sn) continue;
        if (cn.indexOf(sn) >= 0 || sn.indexOf(cn) >= 0) return cores[i];
      }
    }
    return null;
  }

  /* ══════════════════════════════════════════════════════════════════
   * 36차 — 6번 탭은 「직업정보」: 48개 전 직업 + 1~4차 하위 전직까지
   *   · 하위 전직명(검사·파이터·크루세이더 …)은 **최종 직업**으로 매핑한다
   *     window.C5_JOB_ALIAS(데이터 파일) 우선, 파일이 없어도 아래 내장 표로 동작
   *   · 최종 직업이 히어로 계열이면 renderHero, 아니면 renderJobGeneric
   *   · C5_JOBS_DATA 류 파일이 아직 없어도 게임 기록·환산 계산만으로 카드가 뜨게 방어
   * ══════════════════════════════════════════════════════════════════ */
  /* 하위 전직 → 최종 직업 (데이터 파일이 없을 때 쓰는 내장 표) */
  var JOB_ALIAS_FB = {
    /* 모험가 · 전사 */
    "검사": "히어로", "파이터": "히어로", "크루세이더": "히어로",
    "페이지": "팔라딘", "나이트": "팔라딘",
    "스피어맨": "다크나이트", "버서커": "다크나이트",
    /* 모험가 · 마법사 */
    "위자드(불,독)": "아크메이지(불,독)", "메이지(불,독)": "아크메이지(불,독)",
    "위자드(썬,콜)": "아크메이지(썬,콜)", "메이지(썬,콜)": "아크메이지(썬,콜)",
    "클레릭": "비숍", "프리스트": "비숍",
    /* 모험가 · 궁수 */
    "헌터": "보우마스터", "레인저": "보우마스터",
    "사수": "신궁", "저격수": "신궁",
    /* 모험가 · 도적 (듀얼블레이더 포함) */
    "어쌔신": "나이트로드", "허밋": "나이트로드",
    "시프": "섀도어", "시프마스터": "섀도어",
    "세미듀어러": "듀얼블레이더", "듀어러": "듀얼블레이더", "듀얼마스터": "듀얼블레이더",
    "슬래셔": "듀얼블레이더",
    /* 모험가 · 해적 */
    "인파이터": "바이퍼", "버커니어": "바이퍼",
    "건슬링거": "캡틴", "발키리": "캡틴",
    "캐논블래스터": "캐논슈터",
    /* 영웅 · 시그너스 · 기타 이름이 바뀌는 전직 */
    "썬더브레이커": "스트라이커"
  };
  /* 같은 직업의 다른 이름 — 한쪽만 데이터에 있어도 찾는다 */
  var JOB_SYN = [["캐논슈터", "캐논마스터"]];

  function normJob(s) {
    return String(s == null ? "" : s).replace(/\s+/g, "").replace(/[，、]/g, ",").trim();
  }
  function jobsTable() {
    var t = root.C5_JOBS_DATA;
    return (t && typeof t === "object") ? t : null;
  }
  function aliasTable() {
    var out = {}, k, al = root.C5_JOB_ALIAS;
    for (k in JOB_ALIAS_FB) {
      if (Object.prototype.hasOwnProperty.call(JOB_ALIAS_FB, k) && JOB_ALIAS_FB[k]) out[normJob(k)] = JOB_ALIAS_FB[k];
    }
    if (al && typeof al === "object") {
      for (k in al) {
        if (Object.prototype.hasOwnProperty.call(al, k) && al[k]) out[normJob(k)] = String(al[k]).trim();
      }
    }
    return out;
  }
  function jobEntry(name) {
    var t = jobsTable(), n = normJob(name), k;
    if (!t || !n) return null;
    for (k in t) {
      if (!Object.prototype.hasOwnProperty.call(t, k)) continue;
      if (normJob(k) !== n) continue;
      return (t[k] && typeof t[k] === "object") ? t[k] : null;
    }
    return null;
  }
  function classStatOf(name) {
    var CS = (root.DK && root.DK.CLASS_STAT) || null, n = normJob(name), k;
    if (!CS || !n) return null;
    for (k in CS) {
      if (!Object.prototype.hasOwnProperty.call(CS, k)) continue;
      if (normJob(k) === n) return CS[k];
    }
    return null;
  }
  /* 44차 (v124) — 직업의 주스탯 표기를 «한 곳»에서 만들어요.
     · 제논처럼 3스탯(STR·DEX·LUK) 직업 데이터가 "STR/DEX/LUK" 인데 부스탯을 CLASS_STAT 의 DEX 로
       붙여 "주스탯 STR/DEX/LUK (부 DEX)" 처럼 모순된 표기가 나왔어요.
     · 다중 주스탯이면 그대로 «STR·DEX·LUK» 로 보여 주고 부스탯 괄호는 붙이지 않아요. */
  function statLabelOf(name, jd) {
    var pair = classStatOf(name);
    var ms = String((jd && jd.mainStat) || "").trim();
    if (ms && /[\/·,]/.test(ms)) {
      return { main: ms.replace(/[\/,\s]+/g, "·"), sub: "", multi: true };
    }
    if (ms) return { main: ms, sub: (pair && pair[1]) || "", multi: false };
    if (pair) return { main: pair[0], sub: pair[1] || "", multi: false };
    return { main: "주스탯", sub: "", multi: false };
  }
  function knownJob(name) { return !!(jobEntry(name) || classStatOf(name)); }
  /* 데이터 항목이 문자열이든 {name: ...} 객체든 이름만 뽑는다(3개 데이터 파일 스키마 차이 흡수) */
  function jdName(v) {
    if (v === null || v === undefined) return "";
    if (typeof v === "string") return v;
    if (typeof v === "object") return String(v.name || v.skill || v.title || "");
    return String(v);
  }
  /* 들어온 직업명 → 최종 직업. 못 찾으면 들어온 이름 그대로 */
  function finalJobOf(job) {
    var j = String(job == null ? "" : job).trim();
    var out = { name: j, from: j, alias: false, known: false };
    if (!j) return out;
    var al = aliasTable(), n = normJob(j), i, m, k;
    if (al[n] && al[n] !== j) { out.name = al[n]; out.alias = true; }
    out.known = knownJob(out.name);
    if (out.known) return out;
    for (i = 0; i < JOB_SYN.length; i++) {
      var grp = JOB_SYN[i], hit = -1;
      for (m = 0; m < grp.length; m++) { if (normJob(grp[m]) === n) hit = m; }
      if (hit < 0) continue;
      for (m = 0; m < grp.length; m++) {
        if (m !== hit && knownJob(grp[m])) {
          out.name = grp[m]; out.alias = true; out.known = true; return out;
        }
      }
    }
    /* 마지막 — 이름이 서로 들어 있는 표기 차이. 2글자는 오매칭(아크↔아크메이지)이 많아 건너뛴다 */
    if (n.length >= 3) {
      var lists = [], t = jobsTable(), CS = (root.DK && root.DK.CLASS_STAT) || {};
      if (t) for (k in t) if (Object.prototype.hasOwnProperty.call(t, k)) lists.push(k);
      for (k in CS) if (Object.prototype.hasOwnProperty.call(CS, k)) lists.push(k);
      for (i = 0; i < lists.length; i++) {
        var c = normJob(lists[i]);
        if (c.length < 3) continue;
        if (c.indexOf(n) >= 0 || n.indexOf(c) >= 0) {
          out.name = lists[i]; out.alias = true; out.known = knownJob(lists[i]); return out;
        }
      }
    }
    return out;
  }
  function jobName(ctx) {
    var d = (ctx && (ctx.data || (ctx.D && ctx.D()))) || null;
    if (typeof d === "function") { try { d = d(); } catch (e) { d = null; } }
    return String((d && d.job) || "").trim();
  }
  /* ── 직업정보 상단 선택기 (전사·마법사·궁수·도적·해적 대분류 → 소분류) ───
     41차 — 제논을 도적에서 해적으로 옮겼어요.
       · 직업 데이터(c5_jobs_p3)의 branch 가 「해적」이고, 넥슨 공식 직업 소개표도 제논을 해적 줄에 둔다
       · 예전에는 선택기만 도적으로 두어 «제논 · 해적» 페이지에서 직업군 칸에 도적이 골라져 있었다 */
  var JOB_GROUPS = [
    { k: "전사", list: ["히어로","팔라딘","다크나이트","소울마스터","미하일","아란","제로","블래스터","데몬슬레이어","데몬어벤져","카이저","아델","렌"] },
    { k: "마법사", list: ["아크메이지(불,독)","아크메이지(썬,콜)","비숍","플레임위자드","에반","루미너스","키네시스","배틀메이지","일리움","라라","레테"] },
    { k: "궁수", list: ["보우마스터","신궁","패스파인더","윈드브레이커","메르세데스","와일드헌터","카인"] },
    { k: "도적", list: ["나이트로드","섀도어","듀얼블레이더","나이트워커","팬텀","카데나","칼리","호영"] },
    { k: "해적", list: ["바이퍼","캡틴","캐논슈터","스트라이커","은월","메카닉","엔젤릭버스터","아크","제논"] }
  ];
  var _jobPick = "";     /* 빈 값 = 조회한 내 캐릭터 직업(디폴트) */
  var _jobGrp = "";      /* 선택된 대분류 (빈 값 = 현재 직업 소속 대분류) */
  var _jobFind = "";     /* 직업 검색어 (새로고침 뒤에도 유지) */
  var _jobPickOwner = ""; /* 직업 선택이 묶여 있는 캐릭터(이름|직업) — 다른 캐릭터로 바뀌면 초기화 */
  function groupOfJob(j) {
    var i, k, fin = finalJobOf(j).name;
    for (i = 0; i < JOB_GROUPS.length; i++) {
      for (k = 0; k < JOB_GROUPS[i].list.length; k++) {
        if (JOB_GROUPS[i].list[k] === fin || JOB_GROUPS[i].list[k] === j) return JOB_GROUPS[i].k;
      }
    }
    return "전사";
  }
  /* 링크 스킬 주인 — 이 직업으로 플레이할 때 «자기 링크»는 쓸 수 없다 (41차)
     · 사냥 12 · 보스 12 링크 표는 히어로(본생) 기준이라, 보는 직업의 링크가 그대로 들어 있다 */
  var LINK_OWNER = {
    "룬 퍼시스턴스": ["에반"],
    "무아": ["아크"],
    "시그너스 블레스": ["소울마스터", "미하일", "윈드브레이커", "나이트워커", "스트라이커"],
    "엘프의 축복": ["메르세데스"],
    "와일드 레이지": ["데몬어벤져"],
    "이네이트 기프트": ["칼리"],
    "자신감": ["호영"],
    "자연의 벗": ["라라"],
    "전투의 흐름": ["일리움"],
    "콤보킬 어드밴티지": ["아란"],
    "판단": ["키네시스"],
    "하이브리드 로직": ["제논"],
    "데몬스 퓨리": ["데몬슬레이어"],
    "소울 컨트랙트": ["엔젤릭버스터"],
    "시프 커닝": ["나이트로드", "섀도어", "듀얼블레이더"],
    "인텐시브 인썰트": ["카데나"],
    "임페리얼 널리지": ["아크메이지(불,독)", "아크메이지(썬,콜)", "비숍"],
    "커버넌트": ["레테"],
    "프라이머리 프리퍼레이션": ["카인"]
  };
  function ownLinkNames(job) {
    var fin = finalJobOf(job).name || String(job || ""), out = [], k, i;
    for (k in LINK_OWNER) {
      if (!Object.prototype.hasOwnProperty.call(LINK_OWNER, k)) continue;
      var own = LINK_OWNER[k];
      for (i = 0; i < own.length; i++){ if (own[i] === fin) { out.push(k); break; } }
    }
    return out;
  }
  function jobPickerHtml(curFinal, myFinal) {
    var grp = _jobGrp || groupOfJob(curFinal);
    var g, list = [], i;
    for (i = 0; i < JOB_GROUPS.length; i++) {
      if (JOB_GROUPS[i].k === grp) { list = JOB_GROUPS[i].list; break; }
    }
    var h = '<div class="c5d-jpick" id="c5d-jpick">';
    /* 42차 — 드롭다운에 «직업군 / 직업» 라벨을 붙이고, 직업 검색칸을 추가 */
    h += '<div class="c5d-jrow"><label class="c5d-jlab" for="c5d-jgrp">직업군</label>';
    var grpOpts = [];
    for (i = 0; i < JOB_GROUPS.length; i++) grpOpts.push([JOB_GROUPS[i].k, JOB_GROUPS[i].k]);
    h += (root.C5DD ? root.C5DD.html({ id: "c5d-jgrp", value: grp, options: grpOpts, attrs: 'data-jgrpsel="1"', cls: "c5d-jsel", aria: "직업군 선택", list: true })
      : '<select class="c5d-jsel" id="c5d-jgrp" data-jgrpsel="1">' + grpOpts.map(function (o) { return '<option value="' + esc(o[0]) + '">' + esc(o[1]) + '</option>'; }).join('') + '</select>');
    h += '<label class="c5d-jlab" for="c5d-jseljob">직업</label>';
    var jobOpts = [];
    for (i = 0; i < list.length; i++) jobOpts.push([list[i], list[i]]);
    h += (root.C5DD ? root.C5DD.html({ id: "c5d-jseljob", value: curFinal, options: jobOpts, attrs: 'data-jpicksel="1"', cls: "c5d-jsel c5d-jsel-job", aria: "세부 직업 선택", list: true })
      : '<select class="c5d-jsel c5d-jsel-job" id="c5d-jseljob" data-jpicksel="1">' + jobOpts.map(function (o) { return '<option value="' + esc(o[0]) + '">' + esc(o[1]) + '</option>'; }).join('') + '</select>');
    h += '</div>';
    h += '<div class="c5d-jrow c5d-jfrow"><input class="c5d-jfind" id="c5d-jfind" type="search" autocomplete="off" '
      + 'placeholder="직업 검색 (예: 메카닉 · 듀블)" aria-label="직업 검색" value="' + esc(_jobFind || "") + '"></div>';
    h += '<div class="c5d-jhits" id="c5d-jhits">' + jobHitsHtml(_jobFind) + '</div>';
    /* 52차 (v131 P1) — 검색 0건이면 아래 «직업 상세»를 접고 이 안내만 보여 줘요.
       (예전엔 결과 자리에 «없어요» 한 줄만 생기고, 아래에 이전에 보던 직업 상세가 그대로 남았어요) */
    h += '<div class="c5d-jempty" id="c5d-jempty" hidden></div>';
    if (_jobPick && myFinal && _jobPick !== myFinal) {
      h += '<button type="button" class="c5d-jpmy" data-jreset="1">내 직업(' + esc(myFinal) + ')</button>';
    }
    h += '<div class="c5d-jpcur"><span class="c5d-jpck">선택됨</span> <b>' + esc(curFinal || "") + '</b>'
      + (myFinal && curFinal !== myFinal ? ' <em>· 내 직업 ' + esc(myFinal) + ' 대신 보는 중</em>' : '') + '</div>';
    h += '</div>';
    return h;
  }
  /* 직업 검색 결과 칩 — 입력이 있을 때만 전체 직업에서 찾는다 */
  /* 48차 (v128 P1) — 줄임말·하위 전직명으로도 찾는다(예: 듀블 → 듀얼블레이더).
     · 별칭 표는 c5_jobs_data.js 의 C5_JOB_ALIAS 를 그대로 읽는 aliasTable() 을 쓴다 → 데이터와 자동 동기화
     · 별칭 키가 검색어를 «포함»하면 그 별칭의 최종 직업을 후보로 올린다 */
  function aliasJobHits(s0) {
    var al = aliasTable(), hit = {}, k, q = String(s0 || "").toLowerCase();
    if (!q) return hit;
    for (k in al) {
      if (!Object.prototype.hasOwnProperty.call(al, k)) continue;
      if (String(k).toLowerCase().indexOf(q) >= 0) hit[normJob(al[k])] = 1;
    }
    return hit;
  }
  function jobHitsHtml(q) {
    var s0 = String(q || "").replace(/\s+/g, "");
    if (!s0) return "";
    var out = jobHitList(q), i, h = [];
    for (i = 0; i < out.length; i++) {
      h.push('<button type="button" class="c5d-jhit' + (out[i].nm === _jobPick ? " on" : "") + '" data-jpick="' + esc(out[i].nm) + '">'
        + esc(out[i].nm) + '<em>' + esc(out[i].grp) + '</em></button>');
    }
    if (!h.length) return '<span class="c5d-jnone">"' + esc(q) + '" 와 비슷한 직업이 없어요 — 줄임말(듀블·나로)로도 찾아보세요</span>';
    return h.join("");
  }
  /* 52차 (v131 P1) — 직업 검색 후보 «목록» (칩 HTML 과 분리).
     · 0건인지 아닌지를 화면이 직접 알아야 ① 빈 결과 안내 ② 이전 직업 상세 접기를 같이 할 수 있어요. */
  function jobHitList(q) {
    var s0 = String(q || "").replace(/\s+/g, "");
    var out = [];
    if (!s0) return out;
    var i, k, seen = {}, ql = s0.toLowerCase(), byAlias = aliasJobHits(s0);
    for (i = 0; i < JOB_GROUPS.length; i++) {
      for (k = 0; k < JOB_GROUPS[i].list.length; k++) {
        var nm = JOB_GROUPS[i].list[k];
        if (!nm || seen[nm]) continue;
        var nameHit = String(nm).replace(/\s+/g, "").toLowerCase().indexOf(ql) >= 0;
        if (!nameHit && !byAlias[normJob(nm)]) continue;
        seen[nm] = 1;
        out.push({ nm: nm, grp: JOB_GROUPS[i].k });
      }
    }
    return out;
  }
  function jobPickSave() {
    try {
      var d = (_lastJobCtx && bridge(_lastJobCtx)) || null;
      var nm0 = String((d && d.data && d.data.name) || "guest");
      lsSet("c5d_jobpick_" + encodeURIComponent(nm0), JSON.stringify({ pick: _jobPick || "", grp: _jobGrp || "" }));
    } catch (e) {}
  }
  function jobPickLoad() {
    try {
      var d = (_lastJobCtx && bridge(_lastJobCtx)) || null;
      var nm0 = String((d && d.data && d.data.name) || "guest");
      var raw = lsGet("c5d_jobpick_" + encodeURIComponent(nm0));
      if (!raw) return null;
      var o = JSON.parse(raw);
      return (o && typeof o === "object") ? o : null;
    } catch (e) { return null; }
  }
  /* v234 — 등록 모달 취소 시 직업 탭 «다른 직업 보기» 선택을 복원된 캐릭터의 «내 직업»으로 되돌려요.
     · 모달을 여는 동안(새 캐릭터 조회) 직업 선택기가 그 캐릭터 직업으로 바뀌었다가, 취소로 앞 캐릭터가 돌아오면
       jobPickLoad() 가 «전에 보던 다른 직업»(c5d_jobpick_<캐릭터>)을 다시 불러와
       «내 직업(히어로) 대신 듀얼블레이더를 보는 중» 표시가 남았어요(뮤즈 v233 P1-1).
     · 취소 = 모달 열기 전 캐릭터로 완전히 되돌리기 → 직업 탭도 그 캐릭터의 내 직업 화면으로(캐릭터별 저장값도 정리). */
  function resetJobPickToOwn() {
    try {
      var d = (_lastJobCtx && bridge(_lastJobCtx)) || null;
      var nm0 = String((d && d.data && d.data.name) || "");
      var jb0 = String((d && d.data && d.data.job) || "").trim();
      _jobPick = ""; _jobGrp = ""; _jobFind = "";
      lsDel("c5d_jobpick_" + encodeURIComponent(nm0 || "guest"));
      _jobPickOwner = nm0 + "|" + jb0;
    } catch (e) { _jobPick = ""; _jobGrp = ""; _jobFind = ""; }
    return true;
  }
  function jobPickState() {
    return { pick: _jobPick, grp: _jobGrp, find: _jobFind, owner: _jobPickOwner };
  }
  var _lastJobCtx = null, _jpickDocBound = false;
  function bindJobPicker(ctx) {
    var B = bridge(ctx);
    _lastJobCtx = ctx;
    var doc = B.doc || (typeof document !== "undefined" ? document : null);
    if (!doc || _jpickDocBound) return;
    _jpickDocBound = true;
    doc.addEventListener("click", function (ev) {
      var el0 = ev.target;
      if (!el0 || !el0.closest || !_lastJobCtx) return;
      var hit = el0.closest("[data-jpick]");
      if (hit) {
        _jobPick = hit.getAttribute("data-jpick") || "";
        if (_jobPick) _jobGrp = groupOfJob(_jobPick);
        _jobFind = "";
        jobPickSave();
        renderJob(_lastJobCtx);
        return;
      }
      var t = el0.closest("[data-jreset]");
      if (!t) return;
      _jobPick = ""; _jobGrp = ""; _jobFind = "";
      jobPickSave();
      renderJob(_lastJobCtx);
    });
    doc.addEventListener("input", function (ev) {
      var t = ev.target;
      if (!t || !t.id || t.id !== "c5d-jfind" || !_lastJobCtx) return;
      _jobFind = t.value || "";
      var hits = doc.getElementById("c5d-jhits");
      if (hits) hits.innerHTML = jobHitsHtml(_jobFind);
      /* 52차 (v131 P1) — 검색 결과 0건이면 «이전 직업 상세»를 접는다(숨김) → 빈 결과 안내만.
         · 검색어를 지우거나 결과가 다시 있으면 본문을 도로 보여 준다(다시 그리지 않아 보던 위치가 유지돼요). */
      var bodyEl = doc.getElementById("c5d-jbody");
      var emptyEl = doc.getElementById("c5d-jempty");
      var q0 = String(_jobFind || "").replace(/\s+/g, "");
      var none0 = !!q0 && jobHitList(_jobFind).length === 0;
      if (bodyEl) bodyEl.hidden = none0;
      if (emptyEl){
        emptyEl.hidden = !none0;
        if (none0){
          var kept = (_jobPick || "") || "";
          emptyEl.innerHTML = '<b>"' + esc(_jobFind) + '"</b> 검색 결과가 <b>0건</b>이에요 — 직업 상세를 접었어요.'
            + (kept ? ' 검색어를 지우면 보던 직업(<b>' + esc(kept) + '</b>)이 다시 보여요.' : ' 줄임말(듀블·나로)로도 찾아보세요.');
        } else emptyEl.innerHTML = "";
      }
    });
    doc.addEventListener("change", function (ev) {
      var t = ev.target;
      if (!t || !t.getAttribute || !_lastJobCtx) return;
      if (t.getAttribute("data-jgrpsel")) {
        _jobGrp = t.value || "전사";
        var gl = [];
        for (var i = 0; i < JOB_GROUPS.length; i++) {
          if (JOB_GROUPS[i].k === _jobGrp) { gl = JOB_GROUPS[i].list; break; }
        }
        if (gl.length) _jobPick = gl[0];
        _jobFind = "";
        jobPickSave();
        renderJob(_lastJobCtx);
      } else if (t.getAttribute("data-jpicksel")) {
        _jobPick = t.value || "";
        if (_jobPick) _jobGrp = groupOfJob(_jobPick);
        _jobFind = "";
        jobPickSave();
        renderJob(_lastJobCtx);
      }
    });
  }
  function renderJob(ctx) {
    var B = bridge(ctx);
    ensureStyle(B.doc);
    bindJobPicker(ctx);
    var myRaw = String((B.data && B.data.job) || "").trim();
    /* 다른 캐릭터(이름·직업)로 바뀌면 이전에 고른 직업 선택을 초기화한다 */
    var owner = String((B.data && B.data.name) || "") + "|" + myRaw;
    if (_jobPickOwner !== owner) {
      _jobPick = ""; _jobGrp = ""; _jobPickOwner = owner;
      /* 42차 — 새로고침해도 보던 직업을 그대로 연다(캐릭터별 저장) */
      var jp0 = jobPickLoad();
      if (jp0 && jp0.pick) { _jobPick = String(jp0.pick); _jobGrp = String(jp0.grp || ""); }
      else _jobFind = "";
    }
    var myFin = myRaw ? finalJobOf(myRaw).name : "히어로";
    var targetJob = _jobPick || myRaw || "히어로";
    var fin = finalJobOf(targetJob);
    if (!fin.known && targetJob === myRaw) fin = { name: myFin, from: myRaw, alias: true, known: knownJob(myFin) };
    /* 40차 P0 #6 — 내 직업이 히어로가 아니면, 히어로 탭에서 내 6차 코어를 섞지 않는다 */
    MY_JOB_OK = !B.data || !B.data.job || finalJobOf(B.data.job).name === "히어로";
    var picker = jobPickerHtml(fin.name, myRaw ? myFin : "");
    var body = "";
    if (/히어로/.test(fin.name)) {
      var hOut = renderHero(ctx);
      body = (B.mount && B.mount.innerHTML) ? B.mount.innerHTML : String(hOut || "");
    } else {
      body = renderJobGeneric(B, targetJob, fin.name);
    }
    /* 55차 (v136) — 캐릭터를 등록하지 않았거나 직업이 없으면 환산·스펙업 추천이 «기본 기준(STR)»으로
       계산된다는 사실을 화면에 적어 둔다(히어로 기본값이 그대로 내 직업처럼 읽히던 자리) */
    var assumeNote = "";
    if (!myRaw || !B.data) {
      assumeNote = '<div class="c5d-note" style="margin:2px 0 6px">· '
        + (B.data ? "직업을 고르지 않아" : "캐릭터를 등록하지 않아")
        + ' <b>환산·스펙업 추천은 기본 기준(주스탯 STR)</b>으로 계산했어요 — '
        + (B.data ? "직업을 고르거나 수동입력에서 직업을 정하면" : "닉네임을 등록하거나 수동입력에서 직업을 정하면")
        + " 그 직업의 주스탯으로 다시 계산해요.</div>";
    }
    var html = picker + assumeNote + '<div class="c5d-jbody" id="c5d-jbody">' + body + '</div>';
    var p6 = B.mount || (B.doc && B.doc.getElementById ? B.doc.getElementById("p6") : null);
    if (p6) { p6.innerHTML = html; try { if (root.c5FoldLongNotes) root.c5FoldLongNotes(p6); } catch (eF6) {} }
    return html;
  }

  /* ── 내 6차 코어 진행 상태 — API hexa.list · 히어로·타직업 공용 ────── */
  var CORE_TYPES = [
    { k: "마스터리", n: "마스터리" },
    { k: "스킬", n: "스킬" },
    { k: "강화", n: "강화" },
    { k: "공용", n: "공용" }
  ];
  function coreTypeKey(ty) {
    ty = String(ty || "");
    if (ty.indexOf("마스터리") >= 0) return "마스터리";
    if (ty.indexOf("공용") >= 0) return "공용";
    if (ty.indexOf("강화") >= 0) return "강화";
    return "스킬";
  }
  function coreStatusHtml(B, emptyNote) {
    var d = B.data || {};
    var cores = (d.hexa && d.hexa.list) || [];
    var cnt = cores.length || num(d.hexa && d.hexa.cores);   /* 구 캐시는 합계만 있음 */
    var groups = {}, i, j;
    for (i = 0; i < cores.length; i++) {
      var cc = cores[i] || {};
      var k = coreTypeKey(cc.type);
      (groups[k] = groups[k] || []).push(cc);
    }
    var lvSum = (d.hexa && d.hexa.level_sum != null) ? d.hexa.level_sum : "—";
    if (!cores.length) {
      var h0 = '<div class="c5d-lab"><span class="c5d-li">🧩</span>내 6차 코어 진행 상태'
        + '<span class="c5d-cnt">' + cnt + '개 · 코어 만렙 30레벨</span></div>';
      return h0 + '<div class="c5d-note">' + (cnt
        ? '코어별 레벨이 게임 기록에 없어서 합계만 볼 수 있어요 — Lv 합 <b>' + lvSum + '</b>'
          + '<br>· 코어 「개수」(장착한 코어 수)와 6차 스킬 코어 「칸」(총 6칸 중 4칸 해금 · 2026-12-17 본서버)은 다른 단위예요'
        : (emptyNote || "닉네임을 등록하면 코어별 레벨이 여기에 채워져요.")) + '</div>';
    }
    var body = '<div class="c5d-hxrows">';
    for (i = 0; i < CORE_TYPES.length; i++) {
      var arr = groups[CORE_TYPES[i].k] || [];
      if (!arr.length) continue;
      var sum = 0, done = 0, lv0 = 0;
      for (j = 0; j < arr.length; j++) { lv0 = hxInt(arr[j].level); sum += lv0; if (lv0 >= 30) done++; }
      var avg = Math.round(sum / arr.length * 10) / 10;
      body += '<div class="c5d-hxr"><span class="c5d-hxrn">' + CORE_TYPES[i].n + '</span>'
        + '<span class="c5d-hxrb"><i style="width:' + pct(avg, 30) + '%"></i></span>'
        + '<b class="mono">' + avg + '</b>'
        + '<em>' + arr.length + '개' + (done ? ' · 만렙 ' + done : '') + '</em></div>';
    }
    body += '</div><div class="c5d-chipw c5d-chipw-core">';
    /* 코어 칩 — 레벨 높은 순 */
    var flat = cores.slice(0).sort(function (a, b) { return hxInt(b.level) - hxInt(a.level); });
    for (j = 0; j < flat.length; j++) {
      var c0 = flat[j], lv1 = hxInt(c0.level), met = lv1 >= 30;
      var c0nm = String(c0.name || "");
      body += '<span class="c5d-core' + (met ? "" : " red") + '" style="' + (met ? "opacity:.55" : "") + '">'
        + '<i>' + (met ? "✓" : "") + '</i>' + skIcon(B, c0.name, "", c0.icon)
        + '<span class="c5d-cname" title="' + esc(c0nm) + '">' + esc(c0nm) + '</span>'
        + '<b class="c5d-cval" style="margin-left:2px;color:' + (met ? "#22c55e" : "#ffb4b4") + '">' + lv1 + '</b></span>';
    }
    body += '</div>';
    return '<details class="c5d-det c5d-fold"><summary><span>🧩 내 6차 코어 진행 상태</span>'
      + '<b>' + cnt + '개 · Lv 합 ' + lvSum + '</b><i>펼치기</i></summary>'
      + '<div class="c5d-detbody">' + body + '</div></details>';
  }

  /* ── 타직업: 데이터 파일(C5_JOBS_DATA) + API 기록 + 환산 엔진으로 그린다 ──
     36차 — 6번 탭은 직업과 상관없이 **히어로 탭과 같은 틀**로 보여준다(사용자 지시).
       머리말 + 기준 줄(직업·주스탯·환산·헥사환산 …)
       ① 내 6차 코어 진행 상태          (hero: coreStatusHtml)
       ② 어빌리티                        (hero: heroBasicCard — 일반/고급 추천 + 내 기록)
       ③ 5차 코어 강화                   (hero: heroCoreCard — 트라이노드·스킬 코어·공용 코어)
       ④ 6차 강화 순서                   (hero: heroHexaCard — 추천 순서 + 내 스펙 hexaPlan)
       ⑤ 링크 스킬 + 하이퍼스탯          (hero: heroLinkCard)
       ⑥ 극딜 순서                       (hero: heroBurstCard — 시퀀스 · 6분 오리진 · 2분 · 1분)
     ※ 하이퍼 패시브 추천 카드는 넣지 않는다 — 자동 지급이라 사용자가 고르지 않아요.
     ※ 오리진 쿨은 6분(360초) 기준으로 통일. */
  function jobTipsCard(B, jobLabel, jd) {
    var tips = (jd && Array.isArray(jd.tips) && jd.tips.length) ? jd.tips : [];
    var ks = (jd && jd.keySkills && typeof jd.keySkills === "object") ? jd.keySkills : null;
    if (!tips.length && !ks) return "";
    var out = '<div class="c5d-lab"><span class="c5d-li">💡</span>' + esc(jobLabel) + ' 직업 팁'
      + '<span class="c5d-cnt">' + (ks ? '핵심 4스킬 · ' : '') + tips.length + '가지</span></div>';
    if (ks) {
      var kItems = [
        { k: "main", lb: "주력기" },
        { k: "bind", lb: "바인드" },
        { k: "iframe", lb: "무적기" },
        { k: "dash", lb: "이동기" }
      ];
      out += '<div class="c5d-kgrid">';
      for (var ki = 0; ki < kItems.length; ki++) {
        var it = kItems[ki], val = String(ks[it.k] || "없음").trim() || "없음";
        var isNone = (val === "없음" || val === "-");
        out += '<div class="c5d-kchip k-' + it.k + (isNone ? " none" : "") + '" title="' + esc(it.lb + " · " + val) + '">'
          + '<span class="c5d-grade c5d-ktag k-' + it.k + '">' + esc(it.lb) + '</span>'
          + (isNone
            ? '<span class="c5d-kno">—</span>'
            : '<span class="c5d-kico">' + skIcon(B, val) + '</span>')
          + '<b>' + esc(val) + '</b>'
          + '</div>';
      }
      out += '</div>';
    }
    if (tips.length) {
      out += '<ul class="c5d-ul c5d-tips">';
      for (var i = 0; i < tips.length; i++) {
        /* 번호와 문장을 따로 - 긴 문장이 번호에 붙어 한 덩어리로 보이지 않게 */
        out += '<li><span class="c5d-tipn">' + (i + 1) + '</span><span class="c5d-tipt">' + esc(tips[i]) + '</span></li>';
      }
      out += '</ul>';
    }
    return '<div class="c5d-card c5d-hcard">' + out + '</div>';
  }

  /* ── v154 · 48직업 극딜 순서 · 평딜 사이클 ──────────────────────────────
     출처: 인벤 「전 직업 극딜, 준극딜, 평딜 방법 모음」(2026-12-19) +
           메이플의 정석(maplejs.kr) 「챌린저스 월드」 기준(2026-12-20).
     데이터: jd.cycles { seq · seqSplit · semiSeq · burstOrigin · burst · semi · semiBase ·
                        normalMain · normalCombo · normalShort · util · soulOff }
     · 챌섭 기준 시퀀스에서는 소울 컨트랙트를 빼고, 리스트레인트 링에는 실버 티어 안내를 붙여요.
     · 오리진(6분) 극딜과 2분 극딜을 나란히, 챌섭 준극딜 사이클과 평딜(주력기·짧쿨기)까지 보여줘요. */
  function cycChip(B, it) {
    var nm = String((it && it.name) || "").trim();
    if (!nm) return "";
    var inner = (nm === "시퀀스") ? seqIcon("극딜 시퀀스") : skIcon(B, nm);
    var tip = nm + (it.grade ? " (" + it.grade + ")" : "");
    var tag = "";
    if (it.o) tag = '<i class="c5d-ftag">오리진</i>';
    else if (it.m) tag = '<i class="c5d-ftag c5d-ftag-m">평딜</i>';
    var sub = it.cd ? '<em class="c5d-cycd">' + esc(it.cd) + (it.note ? "*" : "") + '</em>' : "";
    return '<span class="c5d-fc wrap c5d-cycc" title="' + esc(tip) + '" data-grade="' + esc(it.grade || "") + '">'
      + inner + '<b>' + esc(nm) + '</b>' + tag + sub + '</span>';
  }
  function cycFlow(B, list) {
    var out = "", i;
    for (i = 0; i < (list || []).length; i++) out += cycChip(B, list[i]);
    return out;
  }
  function cycBlock(label, cnt, inner) {
    return '<div class="c5d-seq c5d-cycb"><div class="c5d-seqh"><b>' + esc(label) + '</b>'
      + '<span>' + esc(cnt || "") + '</span></div>' + inner + '</div>';
  }
  function cycNotes(list) {
    /* 스킬별 조작·쿨타임·특이사항 — 원문 그대로 작은 글씨로 (누락 없이) */
    var seen = {}, out = [], i, k, it, nm, parts;
    for (i = 0; i < (list || []).length; i++) {
      it = list[i] || {}; nm = String(it.name || "").trim();
      if (!nm || nm === "시퀀스") continue;
      parts = [];
      if (it.chip || it.ctrl) parts.push((it.chip || "조작") + (it.ctrl ? ": " + it.ctrl : ""));
      if (it.cd) parts.push(it.cd + (it.note ? "*" : ""));
      if (it.note) parts.push(it.note);
      if (it.ex) parts.push(it.ex);
      if (it.o) parts.push("오리진(6분)");
      if (it.m) parts.push("평딜 주력기");
      if (it.grade) parts.push(it.grade);
      if (!parts.length) continue;
      var line = "· " + nm + " — " + parts.join(" · ");
      if (seen[line]) continue;
      seen[line] = 1; out.push(line);
    }
    if (!out.length) return "";
    return '<ul class="c5d-ul c5d-cycnotes">' + out.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul>";
  }
  function burstCycleCard(B, jd, isOwn, s6Cores) {
    var cy = (jd && jd.cycles) || null;
    var head = '<div class="c5d-lab"><span class="c5d-li">⚔️</span>' + esc((jd && jd.branch) ? "" : "") + '극딜 순서 · 평딜 사이클'
      + '<span class="c5d-cnt">' + (cy ? "챌섭 기준 · 오리진(6분) · 2분 · 준극딜 · 평딜" : "정리 중") + '</span></div>';
    if (!cy) {
      return '<div class="c5d-card c5d-hcard">' + head
        + '<div class="c5d-note">이 직업의 극딜·평딜 사이클 데이터를 불러오지 못했어요. 직업 데이터가 갱신되면 여기에 표시돼요.</div></div>';
    }
    var H = head;
    H += '<div class="c5d-note c5d-seqnote"><div class="c5d-nl">· 인벤 「전 직업 극딜, 준극딜, 평딜 방법 모음」(2026-12-19) 기준</div>'
      + '<details class="c5more"><summary><span>극딜 순서 기준 자세히 보기</span></summary><div class="c5more-b">'
      + '<div class="c5d-nl">· 연무장 패턴에서 뽑고<br>많이 쓰는 스킬=<b>평딜 주력기</b>, 60초 미만=<b>짧쿨기</b>(평타 제외)</div>'
      + '<div class="c5d-nl">· 챌섭은 <b>소울 컨트랙트 제외</b>(보유는 유지)<br><b>리스트레인트 링</b>은 <b>실버 티어 보상 후</b> 적용해요</div>'
      + '</div></details></div>';

    /* ① 극딜 시퀀스 (버프) */
    var seqLists = [];
    if (cy.seqSplit) {
      if ((cy.seqSplit.normal || []).length) seqLists.push({ label: "① 극딜 시퀀스 — 일반(2분)", list: cy.seqSplit.normal });
      if ((cy.seqSplit.origin || []).length) seqLists.push({ label: "① 극딜 시퀀스 — 오리진(6분)", list: cy.seqSplit.origin });
    } else if ((cy.seq || []).length) {
      seqLists.push({ label: "① 극딜 시퀀스 (버프 · 1키)", list: cy.seq });
    }
    for (var si = 0; si < seqLists.length; si++) {
      H += cycBlock(seqLists[si].label, seqLists[si].list.length + "개 · 시퀀스", '<div class="c5d-flow">' + cycFlow(B, seqLists[si].list) + "</div>");
    }
    if ((cy.semiSeq || []).length) {
      H += cycBlock("①-2 준극딜 시퀀스 (쿨마다)", cy.semiSeq.length + "개", '<div class="c5d-flow">' + cycFlow(B, cy.semiSeq) + "</div>");
    }
    if ((cy.util || []).length) {
      for (var ui = 0; ui < cy.util.length; ui++) {
        var u0 = cy.util[ui] || {};
        H += cycBlock("보조 시퀀스 · " + (u0.label || "보조"), (u0.skills || []).length + "개", '<div class="c5d-flow">' + cycFlow(B, u0.skills) + "</div>");
      }
    }

    /* ② 오리진 극딜 · ③ 2분 극딜 */
    if ((cy.burstOrigin || []).length) {
      H += cycBlock("② 극딜 사이클 · 오리진 ON (6분)", cy.burstOrigin.length + "단계", '<div class="c5d-flow">' + cycFlow(B, cy.burstOrigin) + "</div>");
    }
    if ((cy.burst || []).length) {
      H += cycBlock("③ 극딜 사이클 · 오리진 OFF (2분)", cy.burst.length + "단계", '<div class="c5d-flow">' + cycFlow(B, cy.burst) + "</div>");
    }

    /* ④ 준극딜 사이클 (챌섭) */
    if ((cy.semi || []).length) {
      H += cycBlock("④ 준극딜 사이클 (챌섭 기준)", cy.semi.length + "단계", '<div class="c5d-flow">' + cycFlow(B, cy.semi) + "</div>");
    } else {
      H += cycBlock("④ 준극딜 사이클", "따로 없음", '<div class="c5d-note">준극딜 묶음 없음 — 2분·1분 쿨 스킬을 쿨마다 돌려요</div>');
    }
    if ((cy.semiBase || []).length) {
      H += '<div class="c5d-note">· 본섭 준극딜: <b>' + esc(cy.semiBase.map(function (x) { return x.name; }).join(" → ")) + '</b> (챌섭은 위 순서)</div>';
    }

    /* ⑤ 평딜 사이클 — 주력기 + 짧쿨기 */
    var nh = "";
    if ((cy.normalCombo || []).length) {
      for (var ci = 0; ci < cy.normalCombo.length; ci++) {
        var cr = cy.normalCombo[ci] || {};
        nh += '<div class="c5d-cycrow"><span class="c5d-cycrl">' + esc(cr.label || "") + '</span><div class="c5d-flow">' + cycFlow(B, cr.skills) + "</div></div>";
      }
    } else if ((cy.normalMain || []).length) {
      nh += '<div class="c5d-cycrow"><span class="c5d-cycrl">주력기</span><div class="c5d-flow">' + cycFlow(B, cy.normalMain) + "</div></div>";
    }
    if ((cy.normalShort || []).length) {
      nh += '<div class="c5d-cycrow"><span class="c5d-cycrl">짧쿨기</span><div class="c5d-flow">' + cycFlow(B, cy.normalShort) + "</div></div>";
    }
    H += cycBlock("⑤ 평딜 사이클", ((cy.normalMain || []).length + (cy.normalShort || []).length) + "스킬", nh || '<div class="c5d-note">평딜 주력기 정보가 없어요.</div>');

    /* 스킬 메모 (조작·쿨·특이사항·등급) */
    var allItems = []
      .concat(cy.seq || [], cy.seqSplit ? (cy.seqSplit.normal || []).concat(cy.seqSplit.origin || []) : [])
      .concat(cy.semiSeq || [], cy.burstOrigin || [], cy.burst || [], cy.semi || [], cy.semiBase || [])
      .concat(cy.normalMain || [], cy.normalShort || [])
      .concat(cy.normalCombo ? cy.normalCombo.reduce(function (a, r) { return a.concat(r.skills || []); }, []) : []);
    H += cycNotes(allItems);
    H += '<div class="c5d-note">· <b>*</b>는 위 메모 참고<br>· 연무장 표본이라 순서가 섞일 수 있어요<br>· 다다익쿨 직업은 고쿨뚝 사이클이 잡힐 수 있어요</div>';
    if (isOwn && (s6Cores || []).length) {
      H += '<div class="c5d-note">내 기록 연동 — '
        + (s6Cores[0] ? "오리진 <b>" + esc(s6Cores[0].name) + " Lv." + hxInt(s6Cores[0].level) + "</b>" : "6차 오리진 미습득")
        + (s6Cores[1] ? " · 어센트 <b>" + esc(s6Cores[1].name) + " Lv." + hxInt(s6Cores[1].level) + "</b>" : "")
        + "</div>";
    }
    H += '<div class="c5d-srcs">출처 <a href="https://m.inven.co.kr/board/maple/5974/7574251?iskin=maple" target="_blank" rel="noopener noreferrer">인벤 · 전 직업 극딜, 준극딜, 평딜 방법 모음</a> · <a href="https://maplejs.kr/class-guide/" target="_blank" rel="noopener noreferrer">메이플의 정석 직업 공략(챌린저스 월드)</a></div>';
    return '<div class="c5d-card c5d-hcard">' + H + "</div>";
  }

  /* ── 어빌리티 카드 공통 빌더 (v221) — 타 직업 47종(renderJobGeneric)과 히어로(heroBasicCard)가 같은 헬퍼를 쓴다.
     v221 사용자 지시: 배지 문구는 일반·고급 모두 «레전드리» 한 단어로 통일(390px에서 제목과 한 줄 정렬).
     등급 구분 설명은 배지 title 툴팁으로 남긴다. 줄 색은 v220 그대로 —
     일반 어빌리티는 1줄 초록(g-legend)·2·3줄 노랑(g-uniq), 고급 어빌리티는 3줄 모두 초록(g-legend)이다. */
  var AB_BADGE_TEXT = "레전드리";
  var AB_BADGE_TITLE_GEN = "1줄 레전드리 · 2·3줄 유니크";
  var AB_BADGE_TITLE_ADV = "3줄 모두 레전드리";
  var AB_MINE_EMPTY = "넥슨 API에 어빌리티 기록이 없어요 — 게임에서 어빌리티를 정하면 다음 조회에 함께 떠요";
  function abGradeCls(g) {
    g = String(g || "");
    if (/레전/.test(g)) return "g-legend";
    if (/유니/.test(g)) return "g-uniq";
    if (/에픽/.test(g)) return "g-epic";
    if (/레어/.test(g)) return "g-rare";
    return "";
  }
  /* v222 — 어빌리티 줄별 등급 판별을 4등급(레어·에픽·유니크·레전드리) 전수로 교정.
     출처: 메이플스토리 어빌리티 공식 확률표 · 나무위키 2026-12-24 수정 기준.
     ① API 가 줄별 등급(ability_grade → payload lineGrades)을 주면 그걸 최우선으로 쓴다.
     ② 없으면 아래 수치표로 판별한다.
     1줄(idx===0)은 어빌리티 등급 자체(cardGrade)가 첫 줄 기준이므로 cardGrade 를 우선한다. */
  function abMyLineGrade(txt, cardGrade, idx, apiGrade) {
    if (idx === 0) return abGradeCls(cardGrade) || abGradeCls(apiGrade);
    var ag = abGradeCls(apiGrade);
    if (ag) return ag;
    var s = String(txt || ""), m;
    /* 레전드리 전용 — «공격력/마력» 보다 먼저 체크(»n레벨마다 공격력 1 증가« 오분류 방지) */
    if (/레벨마다/.test(s)) return "g-legend";
    if (/패시브 스킬/.test(s) || /다수 공격 스킬/.test(s) || /공격 속도/.test(s)) return "g-legend";
    /* AP를 직접 투자한 주스탯 N% 만큼 부스탯 증가 — 일반몹·상추뎀과 같은 4등급 */
    if (/AP를 직접 투자한/.test(s) && (m = s.match(/(\d+)/))) {
      var v0 = Number(m[1]); return v0 >= 9 ? "g-legend" : (v0 >= 7 ? "g-uniq" : (v0 >= 4 ? "g-epic" : "g-rare"));
    }
    /* 일반 몬스터 / 상태 이상에 걸린 대상 — 레전 9~10 · 유니크 7~8 · 에픽 4~5 · 레어 2~3 */
    if (/(상태 이상에 걸린 대상|일반 몬스터 공격 시 데미지)/.test(s) && (m = s.match(/(\d+)/))) {
      var v1 = Number(m[1]); return v1 >= 9 ? "g-legend" : (v1 >= 7 ? "g-uniq" : (v1 >= 4 ? "g-epic" : "g-rare"));
    }
    /* 보스 몬스터 / 재사용 대기시간 미적용 — 레전 15~20 · 유니크 5~10 (에픽·레어 미등장) */
    if (/(보스 몬스터 공격 시 데미지|재사용 대기시간)/.test(s) && (m = s.match(/(\d+)/))) {
      var v2 = Number(m[1]); return v2 >= 15 ? "g-legend" : (v2 >= 5 ? "g-uniq" : "g-rare");
    }
    /* 최대 HP/MP % 증가 — 보공·재사용과 같은 15~20 / 5~10 */
    if (/최대\s*(HP|MP)/.test(s) && /%/.test(s) && (m = s.match(/(\d+)/))) {
      var v3 = Number(m[1]); return v3 >= 15 ? "g-legend" : (v3 >= 5 ? "g-uniq" : "g-rare");
    }
    /* 최대 HP/MP 고정값(15×스탯) — 레전 525~600 · 유니크 375~450 · 에픽 225~300 · 레어 75~150 */
    if (/최대\s*(HP|MP)/.test(s) && (m = s.match(/(\d+)/))) {
      var v4 = Number(m[1]); return v4 >= 525 ? "g-legend" : (v4 >= 375 ? "g-uniq" : (v4 >= 225 ? "g-epic" : "g-rare"));
    }
    /* 방어력의 N% 만큼 데미지 고정값 — 레전 38~50 · 유니크 13~25 */
    if (/방어력의.*데미지 고정값/.test(s) && (m = s.match(/(\d+)/))) {
      var v5 = Number(m[1]); return v5 >= 38 ? "g-legend" : (v5 >= 13 ? "g-uniq" : "g-rare");
    }
    /* 크리티컬 확률 — 레전 25~30 · 유니크 15~20 · 에픽 5~10 (레어 미등장) */
    if (/크리티컬 확률/.test(s) && (m = s.match(/(\d+)/))) {
      var v6 = Number(m[1]); return v6 >= 25 ? "g-legend" : (v6 >= 15 ? "g-uniq" : (v6 >= 5 ? "g-epic" : "g-rare"));
    }
    /* 버프 스킬 지속시간 — 레전 44~50 · 유니크 32~38 · 에픽 19~25 · 레어 7~13 */
    if (/버프 스킬/.test(s) && /지속/.test(s) && (m = s.match(/(\d+)/))) {
      var v7 = Number(m[1]); return v7 >= 44 ? "g-legend" : (v7 >= 32 ? "g-uniq" : (v7 >= 19 ? "g-epic" : "g-rare"));
    }
    /* 아이템 드롭률 / 메소 획득량 — 레전 18~20 · 유니크 13~15 · 에픽 8~10 · 레어 3~5 */
    if (/(드롭률|메소 획득)/.test(s) && (m = s.match(/(\d+)/))) {
      var v8 = Number(m[1]); return v8 >= 18 ? "g-legend" : (v8 >= 13 ? "g-uniq" : (v8 >= 8 ? "g-epic" : "g-rare"));
    }
    /* 공격력 / 마력 증가(«레벨마다» 제외) — 레전 24~30(27·30) · 유니크 15~21 · 에픽 6~12 */
    if (/(공격력|마력)/.test(s) && (m = s.match(/(\d+)/))) {
      var v9 = Number(m[1]); return v9 >= 24 ? "g-legend" : (v9 >= 15 ? "g-uniq" : (v9 >= 6 ? "g-epic" : "g-rare"));
    }
    /* 스탯(한 능력치·복합·모든 능력치) — 레전 35~40 · 유니크 25~30 · 에픽 15~20 · 레어 5~10 */
    if (/(STR|DEX|INT|LUK|모든 능력치)/.test(s) && (m = s.match(/(\d+)/))) {
      var v10 = Number(m[1]); return v10 >= 35 ? "g-legend" : (v10 >= 25 ? "g-uniq" : (v10 >= 15 ? "g-epic" : "g-rare"));
    }
    return /레전/.test(cardGrade) ? "g-uniq" : abGradeCls(cardGrade);
  }
  /* 배지 한 칸 — 등급 글자(«레전드리» 등)는 색 클래스가 정하고, 상세 등급 설명은 title 툴팁에 담는다 */
  function abGradeBadge(grade, title) {
    if (!grade) return "";
    return '<span class="c5d-grade ' + abGradeCls(grade) + '"'
      + (title ? ' title="' + esc(title) + '"' : "")
      + ">" + esc(grade) + "</span>";
  }
  /* v223 — 어빌리티 줄 원문(단일 문자열)을 왼쪽 «옵션명» + 오른쪽 «수치»로 자동 분리한다.
     전 48직업 공통 — 타 47직업 추천 줄(renderJobGeneric → abBox)과 모든 직업 «내 어빌리티»(API 원문)에
     똑같이 적용돼 히어로 추천 줄({option, value})과 같은 모양(왼쪽 ellipsis · 오른쪽 수치 고정)이 된다.
     분리가 안 되는 문장은 null → 기존처럼 원문을 <span> 하나에 통째로 표시한다. */
  function abSplitLine(txt) {
    var s = String(txt == null ? "" : txt).trim(), m;
    if (!s) return null;
    /* ① 패시브 스킬 레벨이 1 증가 (액티브 혼합형, …) → 패시브 스킬 레벨 | +1 · «패시브 스킬 레벨 +1» 도 같은 표시 */
    if ((m = s.match(/^패시브 스킬 레벨(?:이|\s*)?\s*\+?\s*(\d+)\s*(?:증가)?/)))
      return { label: "패시브 스킬 레벨", val: "+" + m[1] };
    /* ② 스킬 사용 시 18% 확률로 재사용 대기시간이 미적용 → 스킬 사용 시 재사용 미적용 | 18% */
    if ((m = s.match(/^스킬 사용 시\s*(\d+(?:\.\d+)?)%\s*확률로\s*재사용/)))
      return { label: "스킬 사용 시 재사용 미적용", val: m[1] + "%" };
    /* ③ 10레벨마다 공격력 1 증가 → 10레벨마다 공격력 | 1 증가 (숫자 «n레벨마다» 는 왼쪽에 유지) */
    if ((m = s.match(/^(\d+\s*레벨마다\s*(?:공격력|마력))\s+(\d+\s*증가)$/)))
      return { label: m[1], val: m[2] };
    /* ④ DEX 38 증가, INT 19 증가 → DEX, INT | 38, 19 증가 */
    if ((m = s.match(/^([A-Z]{3})\s+(\d+)\s*증가,\s*([A-Z]{3})\s+(\d+)\s*증가$/)))
      return { label: m[1] + ", " + m[3], val: m[2] + ", " + m[4] + " 증가" };
    /* ⑤ AP를 직접 투자한 INT의 9% 만큼 LUK 증가 → AP를 직접 투자한 INT의 | 9% 만큼 LUK 증가 */
    if ((m = s.match(/^(AP를 직접 투자한\s+[A-Z]{3}의)\s+(\d+(?:\.\d+)?%\s*만큼\s*[A-Z]{3}\s*증가)$/)))
      return { label: m[1], val: m[2] };
    /* ⑥ 방어력의 50%만큼 데미지 고정값 증가 → 방어력 데미지 고정값 | 50% */
    if ((m = s.match(/^방어력의\s*(\d+(?:\.\d+)?)%\s*만큼\s*데미지 고정값\s*증가$/)))
      return { label: "방어력 데미지 고정값", val: m[1] + "%" };
    /* ⑦ 일반 — 끝의 «N% 증가/감소» */
    if ((m = s.match(/^(.+?)\s+(\d+(?:\.\d+)?%\s*(?:증가|감소)?)$/)))
      return { label: m[1], val: m[2] };
    /* ⑧ 일반 — 끝의 «N 증가/감소» · «N단계 증가» */
    if ((m = s.match(/^(.+?)\s+(\d+\s*(?:단계\s*)?(?:증가|감소))$/)))
      return { label: m[1], val: m[2] };
    return null;
  }
  function abBox(label, grade, lines, isMine, allLegend, gradeTitle, lineGrades) {
    var ls = lines || [], q, ul = "";
    for (q = 0; q < ls.length; q++) {
      var ln = jdName(ls[q]);
      if (!ln) continue;
      var lg = (lineGrades && lineGrades[q]) || "";
      var lc = (ls[q] && ls[q].grade)
        ? abGradeCls(ls[q].grade)
        : (isMine ? abMyLineGrade(ln, grade, q, lg) : ((allLegend || q === 0) ? "g-legend" : "g-uniq"));
      /* v223 — 모든 어빌리티 줄을 «옵션명 <span> + 수치 <b>» 로 분리 · 분리 안 되면 원문 그대로 · title 은 항상 원문 전체
         탭(.open)하면 분리된 부분을 숨기고 원문 전체(em.c5d-abfull)를 펼쳐 보여 준다. */
      var sp = abSplitLine(ln);
      ul += sp
        ? '<li class="' + lc + '" title="' + esc(ln) + '"><em class="c5d-abfull">' + esc(ln)
          + '</em><span>' + esc(sp.label) + "</span><b>" + esc(sp.val) + "</b></li>"
        : '<li class="' + lc + '" title="' + esc(ln) + '"><span>' + esc(ln) + "</span></li>";
    }
    if (!ul) return "";
    return '<div class="c5d-ab"><div class="c5d-abh"><b>' + esc(label) + "</b>"
      + abGradeBadge(grade, gradeTitle)
      + "</div><ul>" + ul + "</ul></div>";
  }
  /* 41차 — 고급(legend)은 3줄 전부 레전드리 색, 일반(normal)은 1줄만 레전드리 + 2·3줄 유니크 */
  /* 42차 — 등급 표기를 명확히: 일반은 1줄만 레전드리, 고급은 3줄 모두 레전드리 */
  /* 54차 (v134) — 어빌리티 «내 기록» 칸이 사라지는데 문구는 «마지막 칸이 내 어빌리티»라고 하던 문제.
     기록이 없으면 빈 칸 대신 «기록 없음» 칸을 그대로 두어 칸 수와 안내가 맞게 해요. */
  function abEmptyBox(label, msg) {
    return '<div class="c5d-ab c5d-ab-empty"><div class="c5d-abh"><b>' + esc(label) + '</b>'
      + '<span class="c5d-grade g-rare">기록 없음</span></div>'
      + '<ul><li class="g-rare" title="' + esc(msg) + '"><span>' + esc(msg) + '</span></li></ul></div>';
  }
  /* 내 어빌리티 칸 — 47직업(renderJobGeneric)과 히어로(heroBasicCard)가 함께 쓴다.
     40차 P0 #6 — 다른 직업을 보는 중(!isOwn)에는 «내 어빌리티»를 섞지 않는다. */
  function abMineCard(abMine, isOwn) {
    if (!isOwn) return "";
    var lines = (abMine && abMine.lines) || [];
    return lines.length
      ? abBox("내 어빌리티", ((abMine && abMine.grade) || "기록"), lines, true, false, "", (abMine && (abMine.lineGrades || abMine.line_grades)) || [])
      : abEmptyBox("내 어빌리티", AB_MINE_EMPTY);
  }
  /* «내 어빌리티» 안내 꼬리말 — isOwn 이면 기록 유무에 따라, 아니면 내 직업 화면 안내 */
  function abMineNote(isOwn, hasLines) {
    if (!isOwn) return " 내 어빌리티는 <b>내 직업</b> 화면에서만 보여 드려요.";
    return hasLines
      ? " · 마지막 칸 = <b>내 어빌리티</b>(API 기록 · 누르면 전체 보기)"
      : " · 마지막 칸 = <b>내 어빌리티</b>(API 기록 없음 — 게임에서 정하면 다음 조회에 떠요)";
  }

  function renderJobGeneric(B, job, finalJob) {
    var d = B.data || {};
    MY_JOB_OK = true;               /* 아래에서 isOwn 으로 다시 정한다 */
    var DK = root.DK || {};
    var S = root.C5_SPEC;
    var fin = String(finalJob || job || "").trim();
    hxBind(B);                        /* 헥사 순서 컨트롤 클릭 위임(1회) — 전 직업 카드 공용 */
    var jd = jobEntry(fin) || jobEntry(job);
    var ownJd = d.job ? jobEntry(d.job) : null;
    var isOwn = !!(d.job && (String(d.job).trim() === fin || String(d.job).trim() === String(job || "").trim() || (ownJd && jd && ownJd === jd)));
    var sp = null;
    if (isOwn) { try { if (S && (!S.ready || S.ready())) sp = S.spec(); } catch (e) { sp = null; } }
    var pair = classStatOf(fin) || classStatOf(job);
    var coef = null;
    try { coef = (DK.CLASS_COEF && DK.CLASS_COEF[fin] != null) ? DK.CLASS_COEF[fin] : null; } catch (e) { coef = null; }
    var cores = isOwn ? ((d.hexa && d.hexa.list) || []) : [];
    MY_JOB_OK = isOwn;              /* 다른 직업 탭이면 내 코어 레벨·내 코어 진행 상태를 빼둔다 */
    var i, j;

    var h = '<div class="c5d">';
    h += '<section class="c5d-sec c5d-sec-first c5d-hero">'
      + sectionHead("⚔️", esc(fin) + " 직업정보",
        "6차 코어 · 어빌리티 · 5차 코강 · 강화 순서 · 링크 · 극딜",
        /* 41차 — 다른 직업을 보는 중에는 «내» 월드·레벨을 그 직업 정보처럼 보여 주지 않는다 */
        '<span class="c5d-tag">' + (isOwn
          ? (esc(d.world || "챌린저스") + " · Lv." + (d.level || "—"))
          : (esc(groupOfJob(fin)) + (jd && jd.mainStat ? " · " + esc(jd.mainStat) : ""))) + "</span>");

    /* ── 기준 줄 — 히어로 탭의 「basis」 자리와 같은 모양 ── */
    var jobTxt = String(job || "").trim();
    var basis = [];
    basis.push(jobTxt && jobTxt !== fin ? (esc(jobTxt) + " → <b>" + esc(fin) + "</b>") : esc(fin));
    if (jd && jd.branch) basis.push(esc(jd.branch));
    var stLbl = statLabelOf(fin, jd);
    basis.push("주스탯 " + esc(stLbl.main) + (stLbl.sub && !stLbl.multi ? " (부 " + esc(stLbl.sub) + ")" : "")
      + (stLbl.multi ? " (3스탯)" : ""));
    if (jd && jd.attackSpeed) basis.push("공속 " + esc(jd.attackSpeed));
    if (coef) basis.push("환산계수 " + String(Math.round(coef * 1000) / 1000));
    h += '<div class="c5d-hero-basis">' + basis.join(" · ") + "</div>";

    var chips = "";
    if (sp) {
      chips += '<span class="c5d-ch">' + gloss("환산", "환산주스탯 — 장비·스탯을 보스 기준 환산으로 비교한 값") + ' <b>' + comma(sp.conv) + "</b></span>"
        + '<span class="c5d-ch">' + gloss("헥사환산", "6차 헥사코어 강화를 반영한 환산") + ' <b>' + comma(sp.hexa) + "</b></span>";
    }
    /* 내 캐릭터가 아닌 직업 화면에서는 «내 코어 개수»를 쓰지 않는다 (41차) */
    var recoCoreN = 0;
    if (!isOwn) { var jxCn = jobHexaX(fin); recoCoreN = (jxCn && jxCn.cores) ? jxCn.cores.length : 0; }
    if (isOwn) chips += '<span class="c5d-ch">6차 코어 <b>' + (cores.length || num(d.hexa && d.hexa.cores)) + "개</b></span>";
    else if (recoCoreN) chips += '<span class="c5d-ch">6차 코어 <b>' + recoCoreN + "개</b></span>";
    if (isOwn && d.hexa && d.hexa.level_sum != null) {
      chips += '<span class="c5d-ch">Lv 합 <b>' + d.hexa.level_sum + "</b></span>";
    }
    if (isOwn && d.stats && d.stats["방어율 무시"] != null) {
      chips += '<span class="c5d-ch">방무 <b>' + num(d.stats["방어율 무시"]) + "%</b></span>";
    }
    if (isOwn && d.stats && d.stats["크리티컬 확률"] != null) {
      chips += '<span class="c5d-ch">크확 <b>' + num(d.stats["크리티컬 확률"]) + "%</b></span>";
    }
    if (chips) h += '<div class="c5d-chipw">' + chips + "</div>";

    if (jobTxt && jobTxt !== fin) {
      h += '<div class="c5d-note">지금 캐릭터는 <b>' + esc(jobTxt) + "</b> 단계지만, 육성·코강·극딜은 <b>최종 직업 "
        + esc(fin) + "</b> 기준으로 보여줘요.</div>";
    }
    if (!jd) {
      h += '<div class="c5d-note">이 직업의 최신 육성 데이터를 아직 불러오지 못했어요 — '
        + "게임 기록과 환산 계산으로 정리했어요.</div>";
    }
    if (jd && jd.remasterNote) {
      h += '<div class="c5d-note" style="border-color:rgba(239,68,68,.4);background:rgba(239,68,68,.08);color:#fca5a5">'
        + "🔧 " + esc(jd.remasterNote) + "</div>";
    }

    /* ① 다음에 올릴 6차 코어 & 추천 강화 순서 — 직업탭 맨 위
       41차 — ①과 ②의 순서가 서로 달랐다(1순위가 다름).
         · ②는 jd.hexaOrder(직업 추천 순서)인데, ①은 환산 효율 순(S.hexaPlan)/헥사 단계 순을 썼다
         → ①도 ②와 «같은 순서»를 따르고, 내 코어 레벨·조각·환산만 읽어서 채운다
           (②에 없는 데이터만 짐작치로 채우고, 둘이 다를 때는 ①을 ②에 맞춰요) */
    var hoRaw = (jd && (jd.hexaOrder || jd.hexaOrderGuide || jd.hexa)) || [];
    /* 55차 (v136) — ②와 아래 «6차 강화 순서» 표에서 솔 헤카테 같은 공용 코어의 자리가 어긋났어요.
       · ②는 직업 데이터의 이름 목록(hexaOrder)을 그대로 썼는데, 그 목록에는 공용 코어가
         없거나 다른 자리에 있었다 — 표에는 있는데 ②에는 빠져 «포함 여부·순서가 다르다»는 지적.
       · 표(단계 순서)에 있는 코어는 그 첫 등장 순서로 줄을 세우고, 직업 목록에 없는 코어는
         표의 자리에 맞춰 넣는다 → ②·①·표가 같은 순서·같은 구성을 봐요. */
    function hoUnified(names, jx, st){
      var base = names ? names.slice(0) : [];
      var steps = safe(function () { return hxSteps(jx, st); }, []) || [];
      if (!jx || !jx.cores || !steps.length) return base;
      var first = {};
      for (var i0 = 0; i0 < steps.length; i0++){
        var core0 = hxCore(jx, steps[i0].c);
        var nm0 = String((core0 && core0.n) || "");
        if (!nm0) continue;
        var pts0 = nm0.split("/"); pts0.push(nm0);
        for (var q0 = 0; q0 < pts0.length; q0++){
          var k0 = normSkill(pts0[q0]);
          if (k0 && first[k0] == null) first[k0] = i0;
        }
      }
      function posOf(name){ var k1 = normSkill(jdName(name) || String(name || "")); return first[k1] == null ? 1e9 : first[k1]; }
      var have = {}, a0;
      for (a0 = 0; a0 < base.length; a0++){ var kh = normSkill(jdName(base[a0]) || base[a0]); if (kh) have[kh] = 1; }
      for (var ci0 = 0; ci0 < jx.cores.length; ci0++){
        var cn0 = String((jx.cores[ci0] || {}).n || "");
        if (!cn0) continue;
        var k2 = normSkill(cn0);
        if (!k2 || have[k2] || first[k2] == null) continue;   /* 표에도 없는 코어는 넣지 않는다 */
        base.push(cn0); have[k2] = 1;
      }
      base.sort(function (x, y){ return posOf(x) - posOf(y); });
      return base;
    }
    var ho = hoRaw;
    /* 45차 (v125) — hexaOrder 는 «스킬 이름» 목록이라 코어 수와 다러요.
       (예: 패스파인더 13코어인데 순서 항목은 19개 — 합쳐진 코어의 부속 스킬이 따로 들어 있어요)
       전에는 19를 «추천 순서 19개 코어»로 적어 헤더의 «6차 코어 13개»와 이질됐어요.
       → 순서는 «n단계», 그 순서가 덮는 코어 수를 따로 적어 둘을 맞춰요. */
    function coreIdxMap(jx){
      var map = {}, ci2, p2, parts2, cn2;
      if (!jx || !jx.cores) return map;
      for (ci2 = 0; ci2 < jx.cores.length; ci2++){
        cn2 = String((jx.cores[ci2] || {}).n || "");
        if (!cn2) continue;
        map[normSkill(cn2)] = ci2;
        parts2 = cn2.split("/");
        for (p2 = 0; p2 < parts2.length; p2++){ if (normSkill(parts2[p2])) map[normSkill(parts2[p2])] = ci2; }
      }
      return map;
    }
    var hoIdx = coreIdxMap(jobHexaX(fin));    function coreMissingOf(names, idxMap, jx){
      var out = [], hit = {}, k2, nIdx, nx;
      if (!jx || !jx.cores) return out;
      if (names && names.length && idxMap){
        for (k2 = 0; k2 < names.length; k2++){
          var nmx2 = jdName(names[k2]);
          if (!nmx2) continue;
          nIdx = idxMap[normSkill(nmx2)];
          if (nIdx !== undefined) hit[nIdx] = 1;
        }
      }
      for (k2 = 0; k2 < jx.cores.length; k2++){
        if (hit[k2]) continue;
        nx = String((jx.cores[k2] || {}).n || "");
        if (nx) out.push(nx);
      }
      return out;
    }
    var hoIdx = coreIdxMap(jobHexaX(fin));
    var hoJx = jobHexaX(fin);
    ho = hoUnified(ho, hoJx, hxState("job"));
    var hoMiss = coreMissingOf(ho, hoIdx, hoJx);
    /* 54차 (v134) — 솔 헤카테는 모든 직업 공통 6차 «공용 코어»(식별자 general-core-2)라 직업 추천 순서(②)에 없어요.
       «순서에 없는 코어»로만 적으면 빠진 것처럼 보여 공용 코어임을 함께 적어요. */
    var hoMissTxt = [];
    for (var mi = 0; mi < hoMiss.length; mi++) {
      var ms0 = String(hoMiss[mi] || "");
      hoMissTxt.push(/솔\s*헤카테/.test(ms0) ? (ms0 + " · 6차 공용 코어(전 직업 공통)") : ms0);
    }
    var planEff = [];
    if (isOwn) { try { if (S && S.hexaPlan) planEff = S.hexaPlan(40) || []; } catch (e) { planEff = []; } }
    var effMap = {};
    for (j = 0; j < planEff.length; j++){ var pe = planEff[j] || {}; if (pe.name) effMap[normSkill(pe.name)] = pe; }
    var plan = [], seenPlan = {};
    var baseCost = { S: [50,3], M: [50,3], R: [75,4], G: [50,3], X: [50,3] };
    var jxC = jobHexaX(fin), coreTypeMap = {};
    if (jxC && jxC.cores) {
      for (j = 0; j < jxC.cores.length; j++){
        var cc0 = jxC.cores[j] || {};
        if (cc0.n) coreTypeMap[normSkill(cc0.n)] = cc0.t || "X";
      }
    }
    for (j = 0; j < ho.length && plan.length < 6; j++){
      var hn0 = jdName(ho[j]);
      if (!hn0) continue;
      var hnKey = normSkill(hn0);
      if (seenPlan[hnKey]) continue;
      var myLv = myCoreLv(B, hn0);
      if (myLv != null && myLv >= 30) continue;          /* 이미 30레벨 — 더 올릴 것이 없다 */
      seenPlan[hnKey] = 1;
      var e0 = effMap[hnKey] || null, fromLv = (myLv == null ? 0 : myLv), toLv = fromLv + 1;
      var bc0 = baseCost[coreTypeMap[hnKey] || "X"] || [50, 3];
      plan.push({
        name: hn0, lv: fromLv, to: toLv,
        piece: e0 ? num(e0.piece) : (fromLv === 0 ? bc0[0] : 15),
        sole: e0 ? num(e0.sole) : bc0[1],
        gain: e0 ? num(e0.gain) : 0,
        kind: e0 ? (e0.kind || "spec") : "",
        mine: myLv != null
      });
    }
    var isZeroFallback = !plan.length || !plan[0].mine;
    if (!plan.length){
      /* 추천 순서 데이터가 없을 때만 — 내 효율 순 → 헥사 단계 순으로 짐작해 채운다 */
      for (j = 0; j < planEff.length && plan.length < 6; j++){
        var pe2 = planEff[j] || {};
        if (!pe2.name || seenPlan[normSkill(pe2.name)]) continue;
        seenPlan[normSkill(pe2.name)] = 1;
        plan.push({ name: pe2.name, lv: num(pe2.lv), to: num(pe2.to) || (num(pe2.lv) + 1),
          piece: num(pe2.piece), sole: num(pe2.sole), gain: num(pe2.gain), kind: pe2.kind || "spec", mine: true });
      }
      var jx = jobHexaX(fin);
      if (!plan.length && jx) {
        var jSteps = safe(function () { return hxSteps(jx, hxState("job")); }, []);
        var seenC = {}, prevL = {};
        for (j = 0; j < jSteps.length && plan.length < 6; j++) {
          var js = jSteps[j] || {};
          var jCore = hxCore(jx, js.c);
          var jnm = String((jCore && jCore.n) || js.name || "");
          var fromLv2 = prevL[js.c] == null ? 0 : prevL[js.c];
          var toLv2 = num(js.lv || js.to || 1);
          prevL[js.c] = toLv2;
          if (!jnm || seenC[jnm]) continue;
          seenC[jnm] = 1;
          var bc2 = baseCost[(jCore && jCore.t) || "X"] || [50, 3];
          var estPiece = fromLv2 === 0 && toLv2 === 1 ? bc2[0] : (fromLv2 === 0 && toLv2 > 1 ? bc2[0] + (toLv2 - 1) * 15 : Math.max(15, (toLv2 - fromLv2) * 15));
          var estSole = fromLv2 === 0 ? bc2[1] : Math.max(1, toLv2 - fromLv2);
          plan.push({ name: jnm, lv: fromLv2, to: toLv2, piece: num(js.piece) || estPiece, sole: estSole, iconUrl: hxIcon(B, jCore) });
        }
      }
    }
    var nxH = '<div class="c5d-lab"><span class="c5d-li">🔥</span>다음에 올릴 6차 코어 · 강화 순서'
      + '<span class="c5d-cnt">' + (isZeroFallback ? 'Lv.0 기준' : '내 코어 레벨 기준')
      + (ho.length ? " · 추천 순서 " + ho.length + "단계" : "") + "</span>"
      + "</div>";
    nxH += '<div class="c5d-sub"><b>① 다음에 올릴 6차 코어</b><em>' + (isZeroFallback ? '추천 순서 1번부터 · Lv.0 기준' : '② 추천 강화 순서와 같은 순서 · 내 코어 레벨 기준') + '</em></div>'
      + '<div class="c5d-sixs">';
    if (!plan.length) {
      nxH += '<div class="c5d-note">6차 코어 추천 데이터를 찾지 못했어요.</div>';
    }
    var topN = Math.min(6, plan.length);
    for (j = 0; j < topN; j++) {
      var pl = plan[j] || {};
      var plName = String(pl.name == null ? "" : pl.name);
      nxH += '<div class="c5d-six' + (j === 0 ? " now" : "") + '">'
        + '<div class="c5d-sixh"><span class="c5d-st ' + (j === 0 ? "pre" : "none") + '">' + (j + 1) + "순위</span>"
        + '<span class="c5d-sixlv mono">Lv.' + num(pl.lv) + " → " + num(pl.to) + "</span></div>"
        + '<div class="c5d-sixi">' + (pl.iconUrl ? '<img class="c5d-ski" src="' + esc(pl.iconUrl) + '" alt="" style="width:28px;height:28px;object-fit:contain;border-radius:6px">' : skIcon(B, plName)) + "</div>"
        + '<div class="c5d-sixn" title="' + esc(plName) + '">' + esc(plName) + "</div>"
        + '<div class="c5d-sixc">' + (num(pl.piece) > 0 ? '조각 <b>' + comma(pl.piece) + '</b>' + (num(pl.sole) > 0 ? ' · 기운 <b>' + comma(pl.sole) + '</b>' : '') : '6차 첫 추천')
        + (num(pl.gain) > 0 ? " · 헥사환산 <b>+" + comma(pl.gain) + "</b>"
          : (pl.kind === "nospec" ? " · 스펙 영향 없음" : ""))
        + "</div></div>";
    }
    nxH += "</div>";
    if (ho.length) {
      var jx2 = jobHexaX(fin), jxMap = {};
      if (jx2 && jx2.cores) {
        for (var ci = 0; ci < jx2.cores.length; ci++) {
          var jc0 = jx2.cores[ci];
          if (jc0 && jc0.n) {
            var u0 = hxIcon(B, jc0);
            if (u0) {
              var pts0 = String(jc0.n).split("/");
              for (var pi = 0; pi < pts0.length; pi++) jxMap[normSkill(pts0[pi])] = u0;
              jxMap[normSkill(jc0.n)] = u0;
            }
          }
        }
      }
      nxH += '<div class="c5d-sub"><b>② 추천 강화 순서</b><em>' + esc(fin) + " · 아래로 스크롤</em></div>"
        + '<div class="c5d-chipw c5d-chipw-core c5d-chipw-scroll">';
      for (j = 0; j < ho.length; j++) {
        var hoNm = jdName(ho[j]);
        if (!hoNm) continue;
        var mylv = myCoreLv(B, hoNm);
        var hoUrl = jxMap[normSkill(hoNm)] || jxMap[normSkill(hoNm.split("/")[0])] || "";
        var hoIc = hoUrl ? '<img class="c5d-ski" src="' + esc(hoUrl) + '" alt="" style="width:18px;height:18px;object-fit:contain;border-radius:4px;flex:none">' : skIcon(B, hoNm);
        nxH += '<span class="c5d-core' + (j < 2 ? " req" : "") + '"><i>' + (j + 1) + "</i>"
          + hoIc + '<span class="c5d-cname" title="' + esc(hoNm) + '">' + esc(hoNm) + '</span>'
          + (mylv != null
            ? '<b class="c5d-cval" style="margin-left:2px;color:' + (mylv >= 30 ? "#22c55e" : "#ffb4b4") + '">Lv.' + mylv + "</b>"
            : "")
          + "</span>";
      }
      nxH += "</div>";
    }
    nxH += '<div class="c5d-note">· <b>①은 아래 ② 추천 강화 순서와 같은 순서</b>로 보여 줘요<br>'
      + '· 이미 <b>30레벨</b>인 코어는 건너뛰고, 한 단계 올릴 때 드는 <b>조각·기운·환산</b>을 적었어요'
      + (ho.length ? "<br>· ②에 같은 이름이 있으면 <b>내 레벨</b>을 함께 표시해요" : "")
      /* 45차 (v125) — «6차 코어 개수»(13개)와 «추천 순서 항목 수»(19단계)가 다른 단위라 생기던 혼란을 밝혀요.
         · 순서 데이터가 코어 전부를 덮으면 그렇게 적고, 일부만(솔 헤카테 등)이면 그 코어만 짚는다
         · 절반밖에 안 덮는 직업(카인·에반 등)은 코어 이름을 늘어놓지 않고 단위 차이만 알린다 */
      + (ho.length && hoJx && hoJx.cores && hoJx.cores.length
          ? ("<br>· 이 직업 6차 코어 <b>" + hoJx.cores.length + "개</b> · 위 <b>" + ho.length + "단계</b>는 스킬 단위라 숫자가 달라요"
            + (hoMiss.length === 0 ? " — 이 순서가 코어 전부를 덮어요"
              : (hoMiss.length <= 2 ? " (직업 순서에 없는 코어: " + esc(hoMissTxt.join(" · ")) + " — 6차 <b>공용 코어</b>라 모든 직업 공통이라 직업 순서에는 넣지 않아요)" : "")))
            + "<br>· 아래 <b>6차 강화 순서 추천</b>의 단계 수는 <b>레벨업 단위</b>라 여기 <b>" + ho.length + "단계</b>(스킬 단위)와 숫자가 달라요"
          : (ho.length ? "<br>· 순서 " + ho.length + "단계는 스킬 단위라 코어 수와 다를 수 있어요" : ""))
      /* 50차 (v129) — «칸»과 «개수»를 혼동하지 않게 기준을 적어 둔다 (뮤즈 v128 점검보고 P1)
         · 6차 스킬 코어 칸은 총 6칸 중 4칸이 열려 있고(2026-12-17 본서버 기준), 위 단계는 그 칸에
           올릴 «스킬» 순서다 — 코어 «개수»(13개)와 단계 수(11)가 다른 것은 이 때문이다 */
      + '<br>· 6차 스킬 코어 칸은 <b>총 6칸 중 4칸 해금</b>(2026-12-17 본서버) — 위 단계는 그 칸에 올릴 <b>스킬</b> 순서라 코어 「개수」와 단계 수가 달라요'
      + "</div>"
      + '<div class="c5d-note" style="color:#8b93a6">환산주스탯 기준 추천이라 <b>세팅·코어 비중</b>에 따라 <b>오차</b>가 있을 수 있어요<br>하이퍼 패시브는 자동 지급이라 뺐어요</div>';
    /* v188 — 타직업도 히어로와 같은 «지금 강화해야 할 6차 코어» 1~6순위(기운순/조각순 토글 · 환산주스탯 12조합)
       · 기존 «다음에 올릴 6차 코어 · 강화 순서» 카드는 그대로 아래에 둔다(id c5d-six-old) */
    var jSixH = safe(function () { return jobSixthInner(B, fin); }, "");
    if (jSixH) {
      h += '<div class="c5d-card c5d-hcard" id="c5d-six-job" data-job="' + esc(fin) + '">' + jSixH + "</div>";
    }
    h += '<div class="c5d-card c5d-hcard" id="c5d-six-old">' + nxH + "</div>";

    /* ①-2 타직업 6차 강화 순서 추천 아코디언 — C5_JOBS_HEXA(48직업) 우선, 없으면 S.hexaPlan 또는 추천 순서 fallback */
    var jhxCard = safe(function () { return jobHexaCard(B, fin); }, "");
    if (jhxCard) {
      h += jhxCard;
    } else if (plan.length || ho.length) {
      var gTotP = 0, gTotS = 0, gTotG = 0, gGrid = "", gCnt = 0;
      if (plan.length) {
        gCnt = plan.length;
        for (j = 0; j < plan.length; j++) {
          var gp = plan[j] || {}, gpNm = String(gp.name == null ? "" : gp.name);
          var gpP = num(gp.piece), gpS = num(gp.sole), gpG = num(gp.gain);
          gTotP += gpP; gTotS += gpS; gTotG += gpG;
          var gpT = /마스터리/.test(String(gp.type || "")) ? "M"
            : /스킬/.test(String(gp.type || "")) ? "S"
            : /강화/.test(String(gp.type || "")) ? "R"
            : /공용/.test(String(gp.type || "")) ? "G" : "X";
          gGrid += '<div class="c5hx-cell">'
            + '<div class="c5hx-twrap">' + (j > 0 ? '<span class="c5hx-cn"></span>' : "")
            + '<div class="c5hx-t ' + gpT + (j === 0 ? " next" : "") + '" title="'
            + esc(gpNm + " Lv." + num(gp.lv) + "→" + num(gp.to) + " (조각 " + comma(gpP) + ")") + '">'
            + skIcon(B, gpNm)
            + '<span class="c5hx-my">Lv.' + num(gp.lv) + '</span>'
            + '<span class="c5hx-lv">' + num(gp.to) + '</span>'
            + '</div></div>'
            + '<span class="c5hx-nm">' + esc(gpNm) + '</span></div>';
        }
      } else {
        for (j = 0; j < ho.length; j++) {
          var hoT = jdName(ho[j]);
          if (!hoT) continue;
          gCnt++;
          var hoType = /마스터리|VI/.test(hoT) ? "M" : /강화/.test(hoT) ? "R" : /야누스|헤카테/.test(hoT) ? "G" : "S";
          gGrid += '<div class="c5hx-cell">'
            + '<div class="c5hx-twrap">' + (j > 0 ? '<span class="c5hx-cn"></span>' : "")
            + '<div class="c5hx-t ' + hoType + (j === 0 ? " next" : "") + '" title="' + esc((j + 1) + "순위 · " + hoT) + '">'
            + skIcon(B, hoT)
            + '<span class="c5hx-my">' + (j + 1) + '</span>'
            + '</div></div>'
            + '<span class="c5hx-nm">' + esc(hoT) + '</span></div>';
        }
      }
      var gBody = '<div class="c5hx-card" style="border:0;padding:4px 0 0;background:transparent">'
        + '<div class="c5hx-head"><b>6차 강화 순서 추천</b>'
        + '<span class="c5hx-fx">' + (plan.length ? '내 코어 기준 · 효율 순 ' + gCnt + '단계' : esc(fin) + ' · 6차 전직 후 추천 ' + gCnt + '단계') + '</span></div>'
        + (plan.length
          ? '<div class="c5hx-note"><span>다음 ' + gCnt + '단계 합계</span>'
            + '<em>조각 <b>' + comma(gTotP) + '</b>' + (gTotS ? ' · 기운 <b>' + comma(gTotS) + '</b>' : '')
            + (gTotG ? ' · 환산 <b>+' + comma(gTotG) + '</b>' : '') + '</em></div>'
          : '<div class="c5hx-note"><span>6차 전직 전 상태</span><em>전직(Lv.260) 후 위 순서대로 올리시면 돼요</em></div>')
        + '<div class="c5hx-grid">' + gGrid + '</div>'
        + '<div class="c5hx-foot">' + (plan.length
          ? '타일에 마우스/손을 올리면 코어명과 필요 조각이 보여요. 위 <b>① 다음에 올릴 6차 코어</b>에서 상위 6개를 자세히 볼 수 있어요.'
          : '타일을 누르거나 올리면 단계별 코어명이 보여요. 6차 전직 후 새로고침하면 내 코어 기준 조각·기운·환산 상승량까지 자동 계산돼요.') + '</div>'
        + '<button type="button" class="c5d-foldbtn" onclick="var d=this.closest(\'details\');if(d)d.open=false;">▲ 접기</button>'
        + '</div>';
      h += '<details class="c5d-det c5hx-fold">'
        + '<summary><div class="c5hx-sum1"><span class="c5d-li">🔥</span><b>6차 강화 순서 추천 (' + esc(fin) + ')</b>'
        + '<em class="c5d-cnt">' + gCnt + '단계(레벨업)</em></div>'
        + '<div class="c5hx-sum2">눌러서 코어별 단계 순서와 필요 조각·환산 상승량을 펼쳐 보세요.</div>'
        + '</summary>'
        + '<div class="c5d-detbody">' + gBody + '</div>'
        + '</details>';
    }

    /* ② 내 6차 코어 진행 상태 — 히어로 탭과 같은 아코디언 */
    h += '<div class="c5d-card c5d-hcard">'
      + (isOwn
        ? safe(function () {
          return coreStatusHtml(B, "6차 코어 기록이 없어요 — 260 이후 <b>6차 전직(아케인 스톤 100억)</b>을 마치면 여기에 채워져요.");
        }, "")
        : '<div class="c5d-note">내 6차 코어 진행 상태는 <b>내 캐릭터(' + esc(d.job || "직업 미등록") + ')</b> 화면에만 보여요</div>')
      + "</div>";

    /* ③ 어빌리티 — 일반(1줄 레전드리 · 2·3줄 유니크) / 고급(3줄 모두 레전드리) 추천 + 내 API 어빌리티 (heroBasicCard 와 같은 틀) */
    var abRec = (jd && (jd.ability || jd.abilities)) || {};
    var abMine = d.ability || {};
    var abLines = abMine.lines || [];
    var abNormal = abRec.normal || abRec.general || abRec.unique || [];
    var abLegend = abRec.legend || abRec.advanced || abRec.legendary || [];
    /* v221 — 배지 문구는 일반·고급 모두 «레전드리»(AB_BADGE_TEXT) · 상세 등급은 title 툴팁(AB_BADGE_TITLE_*) */
    var abMineBox = abMineCard(abMine, isOwn);
    var abCards = abBox("일반 어빌리티", AB_BADGE_TEXT, abNormal, false, false, AB_BADGE_TITLE_GEN)
      + abBox("고급 어빌리티", AB_BADGE_TEXT, abLegend, false, true, AB_BADGE_TITLE_ADV)
      /* 40차 P0 #6 — 다른 직업을 보는 중에는 «내 어빌리티»를 섮지 않는다 */
      + abMineBox;
    if (abCards) {
      /* v223 — 어빌리티 카드 우상단 카운트 배지(.c5d-cnt) 제거 · 제목만 (사용자 선택 «배지 빼기 (제목만)») */
      h += '<div class="c5d-card c5d-hcard">'
        + '<div class="c5d-lab"><span class="c5d-li">🎲</span>어빌리티</div>'
        + '<div class="c5d-abs">' + abCards + "</div>"
        + '<div class="c5d-note">'
        + (jd
          ? "앞 두 칸 = <b>" + esc(fin) + "</b> 추천(일반 1줄 레전·2·3줄 유니크 / 고급 3줄 레전)"
            + (isOwn
                ? (abLines.length
                    ? " · 마지막 칸 = <b>내 어빌리티</b>(API 기록)"
                    : " · 마지막 칸 = <b>내 어빌리티</b>(API 기록 없음)")
                : " · 내 어빌리티는 <b>내 직업</b> 화면에서만 보여요")
          : "닉네임을 등록하면 <b>내 어빌리티</b>가 마지막 칸에 함께 떠요.")
        + "</div></div>";
    }
    /* 40차 추가 지시 — 「팁」은 어빌리티 바로 밑에 */
    h += jobTipsCard(B, fin, jd);

    /* ④ 링크 스킬 — 사냥/보스 추천 + 하이퍼스탯 200P (heroLinkCard 와 같은 틀)
       (40차 — 이 블록은 아래에서 만들어 두었다가 맨 밑에 붙여요)
       41차 — 보는 직업 «자기 링크»는 추천에서 뺏다 (제논 페이지에 «하이브리드 로직»이 또 나오면 중복) */
    var LK = (B.HERO && B.HERO.linkSkills) || {};
    var lkGroups = [{ k: "hunting", label: "사냥 링크" }, { k: "boss", label: "보스 링크" }];
    var lH = '<div class="c5d-lab"><span class="c5d-li">🔗</span>링크 스킬'
      + '<span class="c5d-cnt">사냥 · 보스 추천 · 하이퍼스탯 200P</span></div>';
    var ownLink = ownLinkNames(fin);
    if (ownLink.length) lH += '<div class="c5d-note">· <b>' + esc(fin) + '</b> 자기 링크(<b>' + esc(ownLink.join(" · "))
      + '</b>)는 이 직업으로 플레이할 땐 쓸 수 없어 추천에서 뺐어요</div>';
    for (j = 0; j < lkGroups.length; j++) {
      var grp = LK[lkGroups[j].k];
      var items = (grp && grp.items) || [];
      if (!items.length && lkGroups[j].k === "boss") {
        var dkL = DK.LINK_SKILLS || [];
        items = [];
        for (i = 0; i < dkL.length; i++) items.push({ name: dkL[i].name, job: dkL[i].eff || "" });
      }
      var baseN = items.length;
      if (ownLink.length) {
        var kept = [];
        for (i = 0; i < items.length; i++){ if (ownLink.indexOf(String((items[i] || {}).name || "")) < 0) kept.push(items[i]); }
        items = kept;
      }
      if (!items.length) continue;
      var lkLbl = String((grp && grp.label) || lkGroups[j].label || "");
      var ownGone = baseN - items.length;
      lH += '<div class="c5d-lk"><div class="c5d-lkh"><b>' + esc(lkLbl) + "</b>"
        + '<span class="c5d-lkn">' + items.length + (baseN ? "/" + baseN : "") + "</span></div>"
        + '<div class="c5d-chipw">';
      for (i = 0; i < items.length; i++) {
        var li = items[i] || {};
        lH += '<span class="c5d-lchip">' + skIcon(B, li.name) + "<b>" + esc(li.name) + "</b>"
          + "<em>" + esc(li.job || li.eff || "") + "</em></span>";
      }
      lH += "</div>";
      /* 링크 칸 — «11/12» 의 이유를 한 줄로 정리한다 (v125)
         · 전에는 「자기 링크 1칸은 비어 있어요」와 「11칸이면 맨 뒤 칸을 비워요」가
           같이 떠서 11/12의 원인이 «성장도»인지 «자기 링크»인지 알 수 없었어요.
         · 이제 11/12 는 «자기 링크 때문에 빈 1칸», 12/12 는 «그대로 12개»로만 적어요. */
      if (items.length >= 11){
        var lLast = String((items[items.length - 1] || {}).name || "");
        /* 43차 (v122) — 대체 후보는 «목록에 없는» 링크만 골라요.
           예전에는 같은 목록의 앞 항목을 후보로 내 이미 들어 있는 링크를 다시 제시했어요. */
        var haveL = {}, alI;
        for (alI = 0; alI < items.length; alI++){ var hnm = String((items[alI] || {}).name || ""); if (hnm) haveL[hnm] = 1; }
        for (alI = 0; alI < ownLink.length; alI++) haveL[String(ownLink[alI] || "")] = 1;
        /* 45차 (v125) — 링크 표(히어로 기준 12개)에 없는 보스용 링크도 후보에 넣는다 */
        var EXTRA_LINKS = [{ name: "퍼미에이트", job: "루미너스", score: 64 }];
        var lPool = [], lSeen = {};
        var addAlt = function (nm, sc, note) {
          nm = String(nm == null ? "" : nm).trim();
          if (!nm || haveL[nm] || lSeen[nm]) return;
          lSeen[nm] = 1;
          lPool.push({ name: nm, score: num(sc) || 0, note: String(note || "") });
        };
        try {
          var dkL = DK.LINK_SKILLS || [];
          for (alI = 0; alI < dkL.length; alI++) addAlt(dkL[alI].name, dkL[alI].score, dkL[alI].eff || "");
          var otherG = LK[lkGroups[j].k === "hunting" ? "boss" : "hunting"];
          if (otherG && otherG.items) for (alI = 0; alI < otherG.items.length; alI++) addAlt(otherG.items[alI].name, 0, otherG.items[alI].job || "");
          if (lkGroups[j].k === "boss") for (alI = 0; alI < EXTRA_LINKS.length; alI++) addAlt(EXTRA_LINKS[alI].name, EXTRA_LINKS[alI].score, EXTRA_LINKS[alI].job);
        } catch (eAlt) {}
        lPool.sort(function (a, b) { return (b.score || 0) - (a.score || 0); });
        var lAlt = [];
        for (alI = 0; alI < lPool.length && alI < 3; alI++) lAlt.push(lPool[alI].name);
        lH += '<div class="c5d-note c5d-lknote">'
          + '· <b>' + esc(lkLbl) + ' ' + items.length + '/' + baseN + '</b> · '
          + (ownGone > 0
            ? ('자기 링크 <b>' + ownGone + '칸</b>은 비어 있어요' + (items.length < 12
                ? '. <b>12칸</b>이면 대체 후보 ' + (12 - items.length) + '개를 추가로 넣으세요.'
                : ' — 11칸이면 이 ' + items.length + '개로 가득 차요.'))
            : ('<b>12칸</b>이면 이 ' + items.length + '개를 그대로 넣고, <b>11칸</b>이면 우선순위가 가장 낮은 <b>' + esc(lLast) + '</b> 1개를 빼세요.'))
          + (lAlt.length ? '<br>· 대체 후보(위 목록에 없는 링크): ' + esc(lAlt.join(" · ")) + ' — 직업·보스에 따라 바꾸기' : '')
          + '</div>';
      }
      lH += "</div>";
    }
    /* 45차 (v125) — 링크 표에 딸린 «히어로 전용» 팁(솔 헤카테·루미너스(퍼미에이트)·레테(커버넌트))을
       무관한 직업 페이지에 그대로 붙이지 않아요. 히어로일 때만 보여 줘요.
       또 보는 직업의 «자기 링크»를 권하는 팁(에: 일리움 페이지의 「전투의 흐름도 챙겨요」)도 빼요. */
    var lkNotes = [];
    for (j = 0; j < (LK.notes || []).length; j++){
      var nt = String(LK.notes[j] || "");
      if (!nt) continue;
      if (/솔 헤카테|루미너스|퍼미에이트|커버넌트/.test(nt) && fin !== "히어로") continue;
      var ownHit = false;
      for (var oi = 0; oi < ownLink.length; oi++){ if (ownLink[oi] && nt.indexOf(ownLink[oi]) >= 0) { ownHit = true; break; } }
      if (ownHit) continue;
      lkNotes.push(nt);
    }
    if (lkNotes.length) {
      lH += '<ul class="c5d-ul">';
      for (j = 0; j < lkNotes.length; j++) lH += "<li>" + esc(lkNotes[j]) + "</li>";
      lH += "</ul>";
    }
    var hyperTxt = "", hyperMainLbl = "", hyperNote = "";
    try {
      /* 43차 (v122) — «내 스펙 기준» 배분은 DK.spec() 원본 스펙(window.C5_SPEC_FULL)으로 계산해요.
         예전에는 c5_spec.spec() 요약에 없는 main·atk 등을 넣어 undefined 로 돌아
         제목은 «내 스펙 기준»인데 결과가 스펙과 무관한 값(또는 «닉네임 등록» 안내)이었어요. */
      var fs0 = null;
      try { fs0 = window.C5_SPEC_FULL || null; } catch (eF) { fs0 = null; }
      if (fs0 && sp && (num(fs0.estHexa) !== num(sp.hexa) || num(fs0.estConvert) !== num(sp.conv))) fs0 = null;   /* 다른 선택·이전 캐릭터의 스펙 */
      if (isOwn && fs0 && DK.optimizeHyper) {
        var fnum = function (v) { return (typeof v === "number" && isFinite(v)) ? v : num(v); };
        var base0 = { main: fnum(fs0.main), sub: fnum(fs0.sub), atk: fnum(fs0.atk), cd: fnum(fs0.totalCd), boss: fnum(fs0.boss),
          dmg: fnum(fs0.dmg), ignore: fnum(fs0.ignore), criRate: fnum(fs0.criRate), fd: fnum(fs0.fd) };
        if (base0.main > 0 && base0.atk > 0 && base0.ignore > 0) {
          var oh = DK.optimizeHyper(base0, 200);
          if (oh && oh.alloc) {
            var names = [];
            /* optimizeHyper 는 주스탯을 str 키·부스탯을 dex 키로 돌려준다 → 직업의 실제 주스탯/부스탯 이름으로 바꿔 표시 */
            var mainLbl = (stLbl && stLbl.main) || (pair && pair[0]) || (jd && jd.mainStat) || "주스탯";
            var subLbl = (stLbl && stLbl.sub) || "";
            if (!subLbl) {
              var ms0 = String(mainLbl).split("/")[0];
              subLbl = ms0 === "STR" ? "DEX" : ms0 === "DEX" ? "STR" : ms0 === "INT" ? "LUK" : ms0 === "LUK" ? "DEX" : ms0 === "HP" ? "STR" : "부스탯";
            }
            hyperMainLbl = String(mainLbl);
            var HK = { str: mainLbl, dex: subLbl, atk: "공마", criRate: "크확",
              criDmg: "크뎀", ignore: "방무", dmg: "데미지", boss: "보공" };
            for (var hk in oh.alloc) {
              if (!Object.prototype.hasOwnProperty.call(oh.alloc, hk)) continue;
              if (num(oh.alloc[hk]) > 0) names.push((HK[hk] || hk) + " " + oh.alloc[hk]);
            }
            hyperTxt = names.join(" · ");
          }
        }
      }
    } catch (e) { hyperTxt = ""; }
    if (hyperTxt) {
      hyperNote = "<b>하이퍼스탯 200P 배분(내 스펙 기준)</b> — " + esc(hyperTxt) + (hyperMainLbl ? ' <span style="color:#8b93a6">(주스탯 ' + esc(hyperMainLbl) + ' 기준)</span>' : '');
    } else if (isOwn) {
      hyperNote = "<b>하이퍼스탯 200P 배분</b> — 환산 스펙(주스탯·공격력·방무 등)이 준비되면 내 스펙 기준으로 자동 계산해요.";
    } else {
      hyperNote = "<b>하이퍼스탯 200P 배분</b>은 <b>내 직업</b> 화면에서 내 스펙 기준으로 보여요 — 다른 직업을 보는 중이라 섞지 않았어요.";
    }
    lH += '<div class="c5d-note">' + hyperNote
      /* 52차 (v131 P1) — 공식 1.2.422: 챌린저스 월드는 «본섭» 유니온·링크가 연동되지 않을 뿐,
         챌린저스 월드 안의 캐릭터끼리는 유니온·링크가 그대로 적용돼요. */
      + "<br>챌린저스 서버는 <b>본섭 유니온·링크가 연동되지 않고</b> <b>챌린저스 월드 내 캐릭터끼리만</b> 적용돼요 — 위 링크 추천은 <b>본섭 기준 참고용</b>이에요 · 챌린저스 아티팩트(도전자의 공훈)는 별도 적용이에요.</div>";
    /* (링크 블록은 page 끝에서 붙인다 — 40차 추가 지시) */

    /* ⑤ 극딜 순서 · 평딜 사이클 — v154 (48직업 전수 · 인벤 글 + 메이플의 정석 챌린저스 월드 기준) */
    var s6Cores = [];
    for (j = 0; j < cores.length; j++) {
      if (coreTypeKey(cores[j].type) === "스킬") s6Cores.push(cores[j]);
    }
    h += burstCycleCard(B, jd, isOwn, s6Cores);

    /* ⑥ 5차 코어 강화 — 트라이노드 필수 스킬 + 5차 스킬 코어 순서 + 공용 쓸만한 코어 (heroCoreCard 와 같은 틀) */
    var vc = (jd && jd.vCores) || {};
    var tri = vc.trinode || vc.triNode || vc.enhance || (jd && jd.trinode) || [];
    var vsk = vc.vSkills || vc.vskills || vc.skills || (jd && jd.vSkills) || [];
    var mine5 = isOwn ? (d.skills5 || []) : [];
    var V = (B.HERO && B.HERO.vMatrix) || {};
    var common = (V.commonCoreOrder && V.commonCoreOrder.items) || [];
    var vH = "";
    /* ★ ①과 ②에 같은 스킬이 두 번 나오지 않게 (P1 · 2026-12-18 뮤즈 v138 «직업중복»)
       증상: v138 은 레테·섀도어 두 직업만 손으로 고쳤는데, 데이터를 전수로 보니 8개 직업이
         (블래스터·배틀메이지·제논·아델·칼리·아크·라라·호영) ① 트라이노드와 ② 5차 스킬 코어에
         같은 스킬을 같이 가지고 있었어요.
       처치: 두 목록에 같이 있으면 ②(5차 스킬 코어)만 보여 준다 — 같은 이름은 둘 중 하나요.
         데이터는 그대로 두고 그리는 곳에서 걸러, 다른 화면·테스트의 목록은 유지해요. */
    var vskSet = {};
    for (j = 0; j < vsk.length; j++) {
      var nmv = String(vsk[j] || "").replace(/\s+/g, "");
      if (nmv) vskSet[nmv] = 1;
    }
    var triShow = [];
    for (j = 0; j < tri.length; j++) {
      var tN = jdName(tri[j]);
      if (!tN) continue;
      if (vskSet[String(tN).replace(/\s+/g, "")]) continue;
      triShow.push(tN);
    }
    if (triShow.length) {
      vH += '<div class="c5d-sub"><b class="req">① 트라이노드 필수 스킬</b><em>같은 스킬 3개 묶음 · 3중첩 목표</em></div>'
        + '<div class="c5d-chipw c5d-chipw-core">';
      for (j = 0; j < triShow.length; j++) {
        var triN = triShow[j];
        vH += '<span class="c5d-core req"><i>' + (j + 1) + "</i>" + skIcon(B, triN)
          + '<span class="c5d-cname" title="' + esc(triN) + '">' + esc(triN) + '</span></span>';
      }
      vH += "</div>";
    }
    if (vsk.length) {
      vH += '<div class="c5d-sub"><b>② 5차 스킬 코어 순서</b><em>왼쪽부터 · 5레벨까지</em></div>'
        + '<div class="c5d-chipw c5d-chipw-core">';
      for (j = 0; j < vsk.length; j++) {
        var vskN = jdName(vsk[j]);
        if (!vskN) continue;
        vH += '<span class="c5d-core red"><i>' + (j + 1) + "</i>" + skIcon(B, vskN)
          + '<span class="c5d-cname" title="' + esc(vskN) + '">' + esc(vskN) + '</span></span>';
      }
      vH += "</div>";
    }
    if (!tri.length && !vsk.length) {
      if (mine5.length) {
        vH += '<div class="c5d-sub"><b>내 5차 스킬</b><em>넥슨 API 기록</em></div><div class="c5d-chipw c5d-chipw-core">';
        for (j = 0; j < mine5.length; j++) {
          var m5 = mine5[j] || {};
          var m5nm = String(m5.name || "");
          vH += '<span class="c5d-core">' + skIcon(B, m5.name, "", m5.icon)
            + '<span class="c5d-cname" title="' + esc(m5nm) + '">' + esc(m5nm) + '</span>'
            + '<i class="c5d-cval" style="margin-left:2px">Lv.' + num(m5.level) + "</i></span>";
        }
        vH += "</div>";
      }
      vH += '<div class="c5d-note">' + (mine5.length
        ? "위는 <b>내가 배운 5차 스킬</b>이에요. 이 직업의 강화 순서 데이터를 불러오면 우선순위까지 정리해 드려요."
        : "닉네임을 등록하면 내 5차 스킬과 강화 순서가 여기에 떠요.") + "</div>";
    } else {
      vH += '<div class="c5d-note">강화 코어는 <b>같은 스킬 3개</b>를 묶어 노드 <b>3중첩</b>이 목표예요<br>'
        + "스킬 코어는 위 순서대로 하나씩 <b>5레벨</b>까지 올려요</div>";
    }
    if (common.length) {
      vH += '<details class="c5d-det"><summary><span>공용 쓸만한 코어</span><b>' + common.length + "개</b><i>펼치기</i></summary><div class=\"c5d-detbody\">";
      for (j = 0; j < common.length; j++) {
        var ci = common[j] || {};
        vH += '<div class="c5d-cc"><span class="c5d-ccn">' + (j + 1) + "</span>"
          + skIcon(B, ci.name) + "<b>" + esc(ci.name) + "</b>"
          + '<span class="c5d-ccl">Lv.' + esc(ci.targetLevel) + (ci.maxLevel26 ? " (26)" : "") + "</span>"
          + (ci.unlockLevel ? '<span class="c5d-ccu">' + esc(ci.unlockLevel) + "Lv 해금</span>" : "")
          + "</div>";
      }
      if (V.commonCoreOrder && V.commonCoreOrder.note) vH += '<div class="c5d-note">' + esc(V.commonCoreOrder.note) + "</div>";
      vH += "</div></details>";
    }
    var vCnt = (tri.length || vsk.length)
      ? ("꼭 강화 " + tri.length + "개 · 스킬 코어 " + vsk.length + "개")
      : ("내 5차 스킬 " + mine5.length + "개");
    /* 5차 코어 강화(코강) 카드는 펼쳐 두고, 안의 공용 쓸만한 코어만 접어 둔다 */
    h += '<div class="c5d-card c5d-hcard">'
      + '<div class="c5d-lab"><span class="c5d-li">🧩</span>5차 코어 강화 (코강)'
      + '<span class="c5d-cnt">' + vCnt + '</span></div>'
      + vH + '</div>';

    h += "</section>"
      + safe(function () { return '<div class="c5d-card c5d-hcard">' + glossaryCard() + '</div>'; })
      /* 40차 추가 지시 — 「링크 스킬」은 맨 밑으로 */
      + safe(function () { return '<div class="c5d-card c5d-hcard">' + lH + '</div>'; })
      + '<div class="c5d-foot">직업 정보는 최신 육성 데이터와 게임 기록·환산 계산에서 가져왔어요</div>'
      + "</div>";
    return h;
  }

  function renderHero(ctx) {
    var B = bridge(ctx);
    ensureStyle(B.doc);
    var H = B.HERO;
    if (!H) {
      return '<div class="c5d">'
        + section("🛡️", "히어로 세팅", "", '<div class="c5d-de-b">히어로 세팅 자료를 아직 불러오지 못했어요.</div>')
        + "</div>";
    }
    hxBind(B);                        /* 헥사 순서 컨트롤 클릭 위임(1회) */
    var job = H.job || {};
    var meta = H.meta || {};
    var h = '<div class="c5d">'
      + '<section class="c5d-sec c5d-sec-first c5d-hero">'
      + sectionHead("🛡️", "히어로 세팅",
        (job.title ? esc(job.title) + " · " : "") + "6차 코어 추천 · 5차 코어 강화 · 강화 순서 · 링크 · 극딜",
        '<span class="c5d-tag">최신 패치 반영</span>')
      + '<div class="c5d-hero-basis">' + esc(meta.basis || "") + "</div>"
      + (B.data ? "" : '<div class="c5d-note">닉네임을 등록하지 않아 <b>히어로</b> 기준으로 보여줘요. 다른 직업을 등록하면 그 직업에 맞게 바뀌어요.</div>');
    /* 36차 — 위에서부터: 6차 코어 → 6차 강화 순서 → 어빌리티 → 링크 → 극딜 → 5차 코강(접힘, 맨 아래)
       사용자 지시: "6차 코어/6차 강화 순서/다음에 올릴 6차 코어를 맨 위로", "5차 코강은 접어서 아래로" */
    h += heroSixthCard(B, H);        /* 다음에 올릴 6차 코어(내 코어 레벨 기준) — 맨 위 */
    h += heroHexaCard(B, H);         /* 6차 강화 순서 추천 아코디언 — 바로 그 밑 */
    h += '<div class="c5d-card c5d-hcard">' + (MY_JOB_OK
      ? safe(function () { return coreStatusHtml(B, "닉네임을 등록하고 6차 전직(아케인 스톤 100억)을 마치면 코어별 레벨이 여기에 채워져요."); }, "")
      : '<div class="c5d-note">내 캐릭터는 <b>' + esc(finalJobOf(B.data.job).name) + '</b> 직업이라 히어로 6차 코어 기록은 섞지 않았어요 — 내 6차 코어는 <b>직업 탭의 내 직업</b>에서 보세요.</div>') + '</div>';
    h += heroBasicCard(B, H);        /* 어빌리티 */
    /* 40차 추가 지시 — 「팁」은 어빌리티 바로 밑에 */
    h += jobTipsCard(B, "히어로", (root.C5_JOBS_DATA && root.C5_JOBS_DATA["히어로"]) || null);
    h += heroBurstCard(B);           /* 극딜 순서 */
    h += heroSeqCard(B, H);          /* 생존 · 방어 스킬 순서 */
    h += heroCoreCard(B, H);         /* 5차 코어 강화 — 접힘 */
    h += '<div class="c5d-card c5d-hcard">' + glossaryCard() + '</div>';
    /* 40차 추가 지시 — 「링크 스킬」은 맨 밑으로 */
    h += heroLinkCard(B, H);
    h += "</section>"
      + '<div class="c5d-foot">6차 아이콘은 게임 데이터에서 가져왔어요</div>'
      + "</div>";
    return h;
  }

  /* 어빌리티 — 하이퍼 패시브는 자동 지급이라 뺀다
     v220 — 타 직업(abBox)과 같은 등급 규칙: 일반 어빌리티 = 1줄 레전드리(g-legend) · 2·3줄 유니크(g-uniq),
     고급 어빌리티 = 3줄 모두 레전드리(g-legend). v219 이하에서는 카드 등급(gc2) 하나를 3줄에 일괄 적용해
     일반 어빌리티 1줄(보공 20%)까지 유니크(노랑)로 나왔다.
     v221 — 배지 문구는 타 직업과 같이 «레전드리» 로 통일(title 툴팁에 등급 설명) · isOwn 이면 타 직업과 같이
     «내 어빌리티» 3번째 칸(abMineCard 공통 헬퍼)을 붙이고, 카운트·안내 문구도 타 직업(renderJobGeneric)과 같은 규칙이다. */
  function heroBasicCard(B, H) {
    var ab = H.ability || {};
    var abCards = "";
    var list = [ab.general, ab.advanced];
    var abTitles = [AB_BADGE_TITLE_GEN, AB_BADGE_TITLE_ADV];
    for (var j = 0; j < list.length; j++) {
      var a = list[j];
      if (!a) continue;
      var lines = "";
      var lAll = j === 1 || /모두/.test(a.gradeTitle || "") || /모두/.test(a.grade || "");   /* 고급 어빌리티 = 3줄 모두 레전드리 */
      var gTitle = a.gradeTitle || abTitles[j] || "";
      for (var k = 0; k < (a.lines || []).length; k++) {
        var lnTxt = String(a.lines[k].option || "") + (a.lines[k].value ? " " + a.lines[k].value : "");
        var lc2 = (lAll || k === 0) ? "g-legend" : "g-uniq";
        lines += '<li class="' + lc2 + '" title="' + esc(lnTxt) + '"><span>' + esc(a.lines[k].option) + '</span><b>' + esc(a.lines[k].value) + '</b></li>';
      }
      abCards += '<div class="c5d-ab">'
        + '<div class="c5d-abh"><b>' + esc(a.label || "") + "</b>" + abGradeBadge(a.grade || "", gTitle) + "</div>"
        + '<ul>' + lines + '</ul></div>';
    }
    /* v221 — «내 어빌리티» 3번째 칸: 타 직업(abMineCard)과 똑같이 isOwn 일 때만 붙인다 */
    var d0 = (B && B.data) || null;
    var isOwn = !!(d0 && d0.job && finalJobOf(d0.job).name === "히어로");
    var abMine = (d0 && d0.ability) || {};
    var abLines = abMine.lines || [];
    abCards += abMineCard(abMine, isOwn);
    /* v223 — 어빌리티 카드 우상단 카운트 배지(.c5d-cnt) 제거 · 제목만 (타 직업 renderJobGeneric 과 동일) */
    var body = '<div class="c5d-lab"><span class="c5d-li">🎲</span>어빌리티</div>'
      + '<div class="c5d-abs">' + abCards + '</div>';
    var abNote = esc(ab.note || "");
    if (abNote) {
      abNote += !d0
        ? " 닉네임을 등록하면 <b>내 어빌리티</b>가 마지막 칸에 함께 떠서 추천과 바로 비교할 수 있어요."
        : abMineNote(isOwn, !!abLines.length);
      body += '<div class="c5d-note">' + abNote + '</div>';
    }
    return '<div class="c5d-card c5d-hcard">' + body + '</div>';
  }

  /* 5차 코강 */
  function heroCoreCard(B, H) {
    var V = H.vMatrix || {};
    var req = (V.requiredCores && V.requiredCores.items) || [];
    var bad = (V.notRecommendedCores && V.notRecommendedCores.items) || [];
    var skillOrder = (V.skillCoreOrder && V.skillCoreOrder.items) || [];
    var common = (V.commonCoreOrder && V.commonCoreOrder.items) || [];
    var gems = (V.gemstoneCores && V.gemstoneCores.items) || [];
    var sys = (V.systemNotes && V.systemNotes.items) || [];

    var body = '';

    /* 강화 순서 한눈에 */
    var os = V.orderSummary || [];
    if (os.length) {
      var osH = '';
      for (var oi = 0; oi < os.length; oi++) {
        osH += (oi ? '<span class="c5d-osa">›</span>' : '') + '<span class="c5d-os">' + esc(os[oi]) + '</span>';
      }
      body += '<div class="c5d-osrow">' + osH + '</div>';
      if (V.orderSummaryNote) body += '<div class="c5d-note">' + esc(V.orderSummaryNote) + '</div>';
    }

    /* 필수 */
    body += '<div class="c5d-sub"><b class="req">꼭 강화</b>' + (V.requiredCores && V.requiredCores.note ? '<em>' + esc(V.requiredCores.note) + '</em>' : '') + '</div>';
    body += '<div class="c5d-chipw c5d-chipw-core">';
    for (var i = 0; i < req.length; i++) {
      var note = req[i].note ? ' title="' + esc(req[i].note) + '"' : '';
      body += '<span class="c5d-core req"' + note + '><i>' + (i + 1) + '</i>' + skIcon(B, (req[i].covers && req[i].covers[0]) || req[i].name)
        + '<span class="c5d-cname" title="' + esc(req[i].name) + '">' + esc(req[i].name) + '</span></span>';
    }
    body += '</div>';

    /* 비추천 */
    if (bad.length) {
      body += '<div class="c5d-sub"><b class="no">강화하지 마세요</b></div><div class="c5d-chipw c5d-chipw-core">';
      for (var j = 0; j < bad.length; j++) {
        body += '<span class="c5d-core no"><i>✕</i>' + skIcon(B, (bad[j].covers && bad[j].covers[0]) || bad[j].name)
          + '<span class="c5d-cname" title="' + esc(bad[j].name) + '">' + esc(bad[j].name) + '</span></span>';
      }
      body += '</div>';
      if (V.notRecommendedCores && V.notRecommendedCores.reason) {
        body += '<div class="c5d-note">' + esc(V.notRecommendedCores.reason) + '</div>';
      }
    }

    /* 스킬 코어 순서 */
    if (skillOrder.length) {
      body += '<div class="c5d-sub"><b>스킬 코어 강화 순서</b><em>왼쪽부터</em></div><div class="c5d-chipw c5d-chipw-core">';
      for (var k = 0; k < skillOrder.length; k++) {
        body += '<span class="c5d-core red"><i>' + (k + 1) + '</i>' + skIcon(B, skillOrder[k])
          + '<span class="c5d-cname" title="' + esc(skillOrder[k]) + '">' + esc(skillOrder[k]) + '</span></span>';
      }
      body += '</div>';
    }

    /* 공용 코어 순서 — 20개라 접이식 */
    if (common.length) {
      body += '<details class="c5d-det"><summary><span>공용 코어 강화 순서</span><b>' + common.length + '개</b><i>펼치기</i></summary><div class="c5d-detbody">';
      for (var m = 0; m < common.length; m++) {
        var it = common[m];
        body += '<div class="c5d-cc"><span class="c5d-ccn">' + (m + 1) + '</span>'
          + skIcon(B, it.name)
          + '<b>' + esc(it.name) + '</b>'
          + '<span class="c5d-ccl">Lv.' + esc(it.targetLevel) + (it.maxLevel26 ? " (26)" : "") + '</span>'
          + (it.unlockLevel ? '<span class="c5d-ccu">' + esc(it.unlockLevel) + 'Lv 해금</span>' : '')
          + '</div>';
      }
      if (V.commonCoreOrder && V.commonCoreOrder.note) body += '<div class="c5d-note">' + esc(V.commonCoreOrder.note) + '</div>';
      body += '</div></details>';
    }
    if (V.usableSkillsCores && V.usableSkillsCores.note) {
      body += '<div class="c5d-note">' + esc(V.usableSkillsCores.note) + '</div>';
    }

    /* 스파이더 인 미러 · 크레스트 오브 더 솔라 */
    if (gems.length) {
      body += '<div class="c5d-sub"><b>전용 젬스톤으로 여는 스킬</b><em>' + esc((V.gemstoneCores && V.gemstoneCores.note) || "") + '</em></div>';
      for (var g = 0; g < gems.length; g++) {
        var gem = gems[g];
        var cond = "";
        for (var q = 0; q < (gem.conditions || []).length; q++) {
          cond += '<li>' + esc(gem.conditions[q]) + '</li>';
        }
        body += '<div class="c5d-gem">'
          + '<div class="c5d-gemh">' + skIcon(B, gem.name, "lg") + '<b>' + esc(gem.name) + '</b>'
          + '<span class="c5d-lvpill">Lv.' + esc(gem.unlockLevel) + ' 해금</span></div>'
          + '<div class="c5d-gemd">' + esc(gem.gemstone) + (gem.useNote ? ' · ' + esc(gem.useNote) : '') + '</div>'
          + (cond ? '<ul>' + cond + '</ul>' : '')
          + '</div>';
      }
    }

    if (sys.length) {
      body += '<details class="c5d-det"><summary><span>5차 코어 기본 상식</span><b>' + sys.length + '줄</b><i>펼치기</i></summary><div class="c5d-detbody"><ul class="c5d-ul">';
      for (var s = 0; s < sys.length; s++) body += '<li>' + esc(sys[s]) + '</li>';
      body += '</ul></div></details>';
    }

    /* 5차 코어 강화 카드는 펼쳐 두고, 안의 공용/특수 코어만 접어 둔다 */
    return '<div class="c5d-card c5d-hcard">'
      + '<div class="c5d-lab"><span class="c5d-li">🧩</span>5차 코어 강화 (코강)'
      + '<span class="c5d-cnt">꼭 강화 ' + req.length + '개 · 스킬 코어 ' + skillOrder.length + '개</span></div>'
      + body + '</div>';
  }

  /* 6차 강화 순서 — 통이미지 대신 실제 스킬 아이콘 + 코어명 + 목표 레벨 */
  /* ── 환산주스탯 히어로 헥사코어 강화 순서 (maplescouter 1:1) ────────────
     데이터 : H.hexaScouter (c5_hero.js) — 사이트에서 옵션 조합별로 직접 캡처
     조작   : 효율 기준(조각/기운) · 시작 기준(현 강화/초기화 후/강코 30렙)
              · 어센트 기준(일반 보스/카링) · 조각값 · 코어 타입 필터 · 타일 탭
     ─────────────────────────────────────────────────────────────────────── */
  var HX_KEY = "ch5_hx";
  var HX_OBJ = { hero: null, job: null }, HX_BOUND = false;
  function hxInt(v) { var n = Number(v); return isFinite(n) ? Math.floor(n) : 0; }
  var HX_TC = { M: "마스터리 코어", S: "스킬 코어", R: "강화 코어", G: "공용 코어", X: "헥사스탯" };
  /* 42차 — 환산 표의 「헥사스탯N 떡작」 표기를 읽기 쉽게 (코어가 아니라 스탯 강화 슬롯) */
  function coreLabel(nm) {
    var s0 = String(nm == null ? "" : nm);
    /* v185 — 환산주스탯 표기 그대로: 헥사스탯3 떡작 (주보크) 처럼 무엇을 찍는지까지 보여 줘요 */
    if (/헥사스탯/.test(s0)) return s0.replace(/\s+/g, " ").trim();
    return s0;
  }

  function lsSet(k, v) { try { if (root.localStorage) root.localStorage.setItem(k, v); } catch (e) {} }
  /* 35차 — 수동 티어·점수·헥사 설정은 이 기기에만 (공유 localStorage 금지) */
  function dvSet(k, v) { try { if (root.CH5 && root.CH5.devSet) { root.CH5.devSet(k, v); return; } } catch (e) {} lsSet(k, v); }
  function dvDel(k) { try { if (root.CH5 && root.CH5.devDel) { root.CH5.devDel(k); return; } } catch (e) {} lsDel(k); }
  function dvGet(k) { try { if (root.CH5 && root.CH5.devGet) { var x = root.CH5.devGet(k); if (x !== null && x !== undefined) return x; } } catch (e) {} return lsGet(k); }

  function hxState(scope) {
    var sk = (scope === "job") ? "job" : "hero";
    if (HX_OBJ[sk]) return HX_OBJ[sk];
    /* 35차 — 수동 티어·점수·헥사 설정은 이 기기(쿠키+IDB, dvGet)에 둬요. 새로고침 뒤에도 설정이 남는다
       42차 — 직업 탭의 6차 표는 «다른 설정 키»를 써요. 거기서 기본값을 눌러도 히어로 카드 설정이 바뀌지 않는다 */
    var storeKey = (scope === "job") ? (HX_KEY + "_job") : HX_KEY;
    var raw0 = safe(function () { return dvGet(storeKey); }, null);
    var o = null;
    try { o = raw0 ? JSON.parse(raw0) : null; } catch (e) { o = null; }
    o = (o && typeof o === "object") ? o : {};
    var ty = o.types || {};
    /* v173 — 기본 기준을 솔 에르다 기운(M)으로. 예전 저장값에 eff:"P" 가 남아 있어도
       사용자가 「무엇을 아낄까」를 직접 누른(effSet) 적이 없으면 기운 기준을 써요 */
    var effSet = o.effSet === true;
    /* v190 — «내 스펙 구간만 보기»·«여기까지 강화 상태 보기»·«초기화하고 처음부터 모은 재화로 닿는 범위» 는 기본 OFF */
    var hxStart0 = (o.start === "reset" || o.start === "c30") ? o.start : "cur";
    HX_OBJ[sk] = {
      /* v252 — 기본 6차 강화 기준을 «기운순("M")» → «조각순("P")» (사용자 지시 「기본은 조각순으로바꿔」) */
      eff: effSet ? (o.eff === "M" ? "M" : "P") : "P",
      effSet: effSet,
      spec: o.spec === true,
      stack: (o.stack === true) || (o.mode === "stack"),
      reach: (o.reach === true) && hxStart0 === "reset",
      start: hxStart0,
      opp: o.opp === "K" ? "K" : "N",
      price: (num(o.price) > 0) ? Math.round(num(o.price)) : 700,
      types: { M: ty.M === 0 ? 0 : 1, S: ty.S === 0 ? 0 : 1, R: ty.R === 0 ? 0 : 1, G: ty.G === 0 ? 0 : 1 },
      sel: isFinite(Number(o.sel)) ? Number(o.sel) : -1
    };
    return HX_OBJ[sk];
  }
  function hxSave(scope) {
    var sk = (scope === "job") ? "job" : "hero";
    var storeKey = (sk === "job") ? (HX_KEY + "_job") : HX_KEY;
    safe(function () { if (HX_OBJ[sk]) dvSet(storeKey, JSON.stringify(HX_OBJ[sk])); });
  }
  /* 순서 문자열("코어:레벨플래그;…") → 단계 배열 */
  function hxParse(str) {
    var out = [], parts = String(str || "").split(";"), i, k;
    for (i = 0; i < parts.length; i++) {
      var t = parts[i];
      if (!t) continue;
      var cut = t.indexOf(":");
      if (cut < 0) continue;
      var rest = t.slice(cut + 1), lv = "";
      for (k = 0; k < rest.length; k++) {
        var ch = rest.charAt(k);
        if (ch >= "0" && ch <= "9") lv += ch; else break;
      }
      var fl = rest.slice(lv.length);
      out.push({
        c: hxInt(t.slice(0, cut)), lv: hxInt(lv),
        plus: fl.indexOf("p") >= 0 || fl.indexOf("+") >= 0, dim: fl.indexOf("d") >= 0, gold: fl.indexOf("g") >= 0
      });
    }
    return out;
  }
  /* 조합 키 → 단계 배열 (없는 조합은 현 강화 순서로 대체) */
  function hxSteps(X, st) {
    var sk = (st.start === "c30") ? "30" : (st.start === "reset" ? "reset" : "cur");
    var s = X.orders && X.orders[st.eff + "|" + st.opp + "|" + sk];
    if (!s) s = X.orders ? X.orders[st.eff + "|" + st.opp + "|cur"] : "";
    return hxParse(s);
  }
  /* 단계별 소모(조각·기운) — 이전 레벨에서 목표 레벨까지 누적표 차이 */
  function hxCosts(X, steps, start, B) {
    /* v185 — 시작 레벨: 현재 강화·강코 30렙은 X.cur(캐릭터 현재 코어 레벨)에서, 초기화 후는 0에서 시작해요 */
    var prev = {}, out = [], i, kk;
    var bd = B || hxCurData();
    /* v253 — 현재 강화(cur)는 X.cur(캡처 당시 레벨)보다 실제 내 코어 레벨(myCoreLv)이 높을 수 있어요.
       (표시는 «내 15 → 18»인데 비용은 14→18 기준으로 과대 계산되던 문제)
       from < my < s.lv 인 구간은 실제 my → s.lv 비용으로 계산해요 — 헥사스탯 미개방/0Lv 예외 · 전직업 공통 */
    var bdw = bd ? ((bd.data && typeof bd.data === "object") ? bd : { data: bd }) : null;
    if (start !== "reset" && X && X.cur && typeof X.cur === "object") {
      for (kk in X.cur) if (Object.prototype.hasOwnProperty.call(X.cur, kk)) prev[kk] = hxInt(X.cur[kk]);
    }
    for (i = 0; i < steps.length; i++) {
      var s = steps[i], core = (X.cores || [])[s.c - 1] || {};
      var tb = hxCostTable(bd, X, core);
      var from = prev[s.c] == null ? 0 : prev[s.c];
      var my = null;
      if (start !== "reset" && bdw && tb) {
        try { my = myCoreLv(bdw, core.n); } catch (eMy) { my = null; }
      }
      var useFrom = from;
      if (my != null && my > 0 && from < my && my < s.lv) {
        /* 헥사스탯은 아직 안 연 코어면 개방 여부와 무관하게 X.cur 기준(개방비 포함)을 그대로 써요 */
        var isOpened = !hxIsHexaStat(core) || hxHexaStatOpened(bdw && bdw.data, hxHexaStatNo(core.n)) === true;
        if (isOpened) useFrom = my;
      }
      var done = (start === "c30" && i === 0);      /* 강코 30렙 — 이미 30인 상태 표시 */
      var row = { from: done ? s.lv : useFrom, piece: 0, sole: 0, has: !!tb, done: done };
      if (tb && !done && s.lv > useFrom) {
        row.piece = tb.p[s.lv] - tb.p[useFrom];
        row.sole = tb.s[s.lv] - tb.s[useFrom];
      }
      out.push(row);
      prev[s.c] = s.lv;
    }
    return out;
  }
  function hxWon(piece, price) {                     /* 조각값(만) → 억 */
    var v = num(piece) * num(price) / 10000;
    if (!v) return "0";
    return v >= 100 ? comma(Math.round(v)) : (Math.round(v * 10) / 10).toFixed(1).replace(/\.0$/, "");
  }
  function hxCore(X, code) { return (X.cores || [])[code - 1] || { n: "", t: "X", icon: "" }; }
  /* v190 — HEXA 스탯 아이콘: 넥슨 Open API 스킬 아이콘 「HEXA 스탯」(KAPCLAPBMA · 32×32)을 data URI 로 번들.
     히어로 hexaScouter 의 헥사스탯 코어에는 url 이 없어 [헥] 글자로 떨어지던 문제를 막아요(히어로 + 전 직업 공통). */
  var HEXA_STAT_ICON = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAEUElEQVRYhb2X3XXdOAyEP+dsA9MCtwSmBG0JSgl3S4hLsEvYW0JUwqoEs4SgBZTgPAD80XXyap5zLVkiicEAGFBPXMc7nzOePtwA729vPz/F+tevfw/bHcD729tPmuV/nr8cRaACSFhzJHAHd+c8HfwyHZQXiW0Trfl8LFGq8e+3fwCenrrxs8WifRPHETsKqBVUBAJrjjWfxhzMnFIVQNKKFMb3XZQi3J3WwM1xhAAliL/GXrn+vhgvpbsPdjqtOW4wIKTn7XTqBtaCqdut4A5FWpgAMzB3rKmTtABYb7ozRah7bo5ZIPV1Qe7Ujdeqsc1pTvc5HNJDrBYAAN938Xz3gW5lZxj3x5eT9lpFrRFzS0fMQXKQqHiGZy7/shp5vs9s0mogf9uPR+vw8lIvxs/TaRaMNJvg3eb/6y5fLrvN0D4yBcDxrVwfCF5fGyrp+TmNeW5y2zXc6cb/yMAw3IEYH4eAvUyKJGpRJJj5MNzf3Y9co2nHFu8GAHn89roAsrV+c+JWuNW4ikhSlfS8A89AbxsjP15umu+WMZKwg2zntGUGxaOMisDl+OncEZxRq6VoUN7Tt9tolgIGPB+BzluwVMsDgNsuVDJZWiYSUYJ1F8UCveF4qmFHbT2xBKr54CHbR4j/VIaq81oQLXdtLQSp3ITfHTfRgywUKngsu5pTkpm6hNPcQ21Twj8AWEcpTH13OA9nQ9QEYdbFPlRwOCGogm0PwQnVZGxWBO2hvn4LwNogDgfMw8vqUe/OFKRe+xLD83Z6NqtOuw8mJLF0k1kFdgZQa5EDfcq+xQIDzhal1o31ftHTYdsVlWOd6mxAPqvERsI8MHA/HB1JfyaQuziS4n2H48jMVs6zCA+KxmNn6n3nrgWWVeCujeTSjMLr3YUJ9j2o7PE+UlD6erOluXgUoLQkM6JUcAtWWotm5rpWwocceHVHTWxy9u+iHZ5tdM6ZIJxtE3ZGz/cGnA8bltCCOJjEGmNW0gXAtkVCecabPFjUndABjy43NH1NaAnvXXBJUuU+pQQjpSyHlwsAdaNLP8+JXVAu9ghwkSseikjc+zI7gGqEoG7KPIn3sxtKM50Xg129LgrmUAhqf6duve5V1g3isurGBcBqe990kVrXulkvP1EKeMv9Wz8xLVQ18jSk4R8590MIao0S26rYapRga04pIccp72F8nJKnZoSTnnspjmh5X/agdJwrJ8kTQMtkOVu8bpn2Zkvr964B4b3lAaSK0TsimjPGZdcozYKup2ouzUiDmrMtauXEifaEUjOTK9gBx+nDeM+DUpZkfTxc5rP18RSi5YNDC0dFUIuot+5dyPVxhvicXSByft3FefchWnY6JV9a8w+gJgPdg/FhkVSvVWFw3FPR/Epl9946/b1hFq7tWtcQXT7N7q8+OFqB7rs47p3m9Wg+qSp1fkOs65XnuXE4EVCun2Z9vP/3438+Y3Tj488K4lMQLHZ/AaXnwsA9qhAEAAAAAElFTkSuQmCC";
  function hxIsHexaStat(core) {
    return !!core && (core.t === "X" || /헥사스탯/.test(String(core.n || "")) || /헥사스탯/.test(String(core.icon || "")));
  }
  /* v201 — HEXA 스탯 코어 개방(활성화) 비용. 1.2.422 기준 «솔 에르다 기운 · 조각»:
     I (5·10) / II (10·200) / III (15·350) / IV (20·550).
     · tables.hexastat 은 개방 후 0→20레벨 순수 강화 기대값(조각 323 · 기운 0)이에요.
     · 아직 안 연 코어면 hexa_stat.cores[N-1].open 으로 판정해 개방비를 더해요(전직업 공통). */
  var HX_STAT_OPEN = { 1: { s: 5, p: 10 }, 2: { s: 10, p: 200 }, 3: { s: 15, p: 350 }, 4: { s: 20, p: 550 } };
  function hxCurData() {
    try { return (root.CH5 && root.CH5.state && root.CH5.state.data) || null; } catch (e0) { return null; }
  }
  function hxHexaStatOpened(B, no) {
    var d = (B && B.data) ? B.data : (B || null);
    var hs = d && d.hexa_stat;
    if (!hs || typeof hs !== "object") return null;
    var cores = hs.cores || [], i;
    if (!cores.length) return (hs.open && hs.open.length) ? (hs.open.map(hxInt).indexOf(no) >= 0) : null;
    for (i = 0; i < cores.length; i++) {
      var c = cores[i] || {};
      if (hxInt(c.no || (i + 1)) === no) return !!(c.open || hxInt(c.grade) > 0 || hxInt(c.level_sum) > 0);
    }
    return false;
  }
  function hxCostTable(B, X, core) {
    var tb = (core && core.tb && X && X.tables) ? X.tables[core.tb] : null;
    if (!tb || !tb.p || !tb.s) return tb;
    if (!hxIsHexaStat(core)) return tb;
    var no = hxHexaStatNo(core.n), op = HX_STAT_OPEN[no];
    if (!op) return tb;
    if (hxHexaStatOpened(B, no) === true) return tb;   /* 이미 개방 → 순수 강화값 그대로 */
    var p2 = [], s2 = [], i;
    for (i = 0; i < tb.p.length; i++) {
      p2.push(hxInt(tb.p[i]) + (i > 0 ? op.p : 0));
      s2.push(hxInt(tb.s[i]) + (i > 0 ? op.s : 0));
    }
    return { p: p2, s: s2 };
  }
  function hxIcon(B, core) {
    /* 36차 — renderHero/skIcon 과 같은 순서로 찾는다: API skill_icons → c5_skill_icons.js
       · core.n 은 「인사이징 VI/파이널 어택 VI/발할라 VI」 같은 묶음 이름이라 core.icon(단일 이름)도 함께 본다 */
    if (!core) return "";
    if (hxIsHexaStat(core)) return HEXA_STAT_ICON;   /* v190 — 헥사스탯 타일도 실제 HEXA 스탯 아이콘 */
    var names = [core.icon, core.n], i, u;
    for (i = 0; i < names.length; i++) {
      if (!names[i]) continue;
      u = findApiSkillIcon(B, names[i]);
      if (u) return /^data:|^api\//.test(u) ? u : ("api/img?url=" + encodeURIComponent(u));
    }
    for (i = 0; i < names.length; i++) {
      if (!names[i]) continue;
      u = "";
      try { if (B && B.SKILL) u = B.SKILL(names[i]); } catch (e) { u = ""; }
      if (u) return u;
    }
    if (core.url) return /^https?:/.test(core.url) ? core.url : ("https://maplescouter.com" + core.url);   /* 전 직업 헥사 아이콘(C5_JOBS_HEXA) */
    return "";
  }
  function hxTypeOf(X, s) { return hxCore(X, s.c).t || "X"; }

  /* ══════════════════════════════════════════════════════════════════
   * 전 직업 6차 강화 순서 — window.C5_JOBS_HEXA (48직업 × 8조합)
   *   · cores: [[id, 코어명, 아이콘경로], ...] (1-based) · orders: "P|N|cur" → "번호:레벨[플래그];..."
   *   · 스티어링 지시: 6차 강화 순서 추천 카드에서 C5_JOBS_HEXA[jobName] 우선 사용
   * ══════════════════════════════════════════════════════════════════ */
  function jobHexaEntry(jobName) {
    var H = root.C5_JOBS_HEXA;
    if (!H || typeof H !== "object") return null;
    var j = String(jobName == null ? "" : jobName).trim();
    if (!j) return null;
    if (H[j]) return H[j];
    var n = normJob(j), k, nm;
    for (k in H) {
      if (!Object.prototype.hasOwnProperty.call(H, k)) continue;
      if (normJob(k) === n) return H[k];
    }
    var fin = finalJobOf(j);
    if (fin && fin.name) {
      if (H[fin.name]) return H[fin.name];
      var fn = normJob(fin.name);
      for (k in H) if (Object.prototype.hasOwnProperty.call(H, k) && normJob(k) === fn) return H[k];
    }
    for (k in H) {
      if (!Object.prototype.hasOwnProperty.call(H, k)) continue;
      nm = normJob(k);
      if (nm.length >= 3 && n.length >= 3 && (nm.indexOf(n) >= 0 || n.indexOf(nm) >= 0)) return H[k];
    }
    return null;
  }
  function hexaCoreType(id) {
    id = String(id || "");
    if (/^masteryCore/i.test(id)) return "M";
    if (/^reinCore/i.test(id)) return "R";
    if (/^skillCore/i.test(id)) return "S";
    if (/^generalCore/i.test(id)) return "G";
    return "X";
  }
  /* v185 — 타직업 코어 id → 비용표(환산주스탯 공통 · 히어로 표에서 확인한 유형별 표) */
  function hexaTbFor(id) {
    id = String(id || "");
    if (/^masteryCore/i.test(id)) return "master";
    if (/^reinCore/i.test(id)) return "reinforce";
    if (/^skillCore1$/i.test(id) || /^skillCore2$/i.test(id)) return "skill12";
    if (/^skillCore3$/i.test(id)) return "skill3";
    if (/^skillCore/i.test(id)) return "skill12";
    if (/^generalCore/i.test(id)) return (/2$/.test(id) ? "common2" : "common3");   /* v188 — 공용 코어 내부 id 노출 없이 판별 */
    return "";
  }
  function jobHexaX(jobName) {
    /* 40차 P0 #6 — 히어로는 «한 가지 순서»만 써요.
       히어로 탭은 C5_HERO.hexaScouter(조각·기운 표 포함)를 쓰는데,
       직업 탭은 C5_JOBS_HEXA 의 다른 순서를 써서 같은 캐릭터의 6차 순서가 두 가지로 보였어요.
       → 히어로면 hexaScouter 를 그대로 돌려 두 탭의 순서를 일치시켜요. */
    try {
      var HJ = root.C5_HERO && root.C5_HERO.hexaScouter;
      if (HJ && HJ.cores && HJ.orders && normJob(jobName) === normJob("히어로")) {
        return { job: "히어로", label: HJ.label || "6차 강화 순서 추천", source: HJ.source || "",
          capturedAt: HJ.capturedAt || "", standard: HJ.standard || "환산 표준",
          character: HJ.character || "", cur: HJ.cur || null,
          cores: HJ.cores, orders: HJ.orders, tables: HJ.tables || null, meta: HJ.meta || null };
      }
    } catch (e0) {}
    var e = jobHexaEntry(jobName);
    if (!e || !e.cores || !e.orders) return null;
    var cores = [];
    for (var i = 0; i < e.cores.length; i++) {
      var c = e.cores[i] || {};
      if (!Array.isArray(c) && c.n) {
        /* v188 — v185 히어로 스키마(객체 cores · cur · tables) 그대로 */
        var tb0 = c.tb || "";
        if (!tb0 && c.id) tb0 = hexaTbFor(c.id);
        cores.push({ i: i + 1, n: String(c.n), t: c.t || hexaCoreType(c.id || ""), icon: c.icon || String(c.n),
          url: c.url || "", tb: tb0, id: c.id || "" });
      } else {
        var cA = Array.isArray(c) ? c : [];
        var id = String(cA[0] || ""), nm = String(cA[1] || ""), path = String(cA[2] || "");
        var tb1 = hexaTbFor(id);   /* 옛 배열 cores 도 tb: hexaTbFor(id) 규칙 — _12.png(3rd 스킬 코어)만 skill3 */
        if (tb1 === "skill12" && /_12\.png$/i.test(path)) tb1 = "skill3";
        cores.push({ i: i + 1, n: nm, t: hexaCoreType(id), icon: nm, url: path, tb: tb1, id: id });
      }
    }
    var TB = null;
    try { TB = (root.C5_HERO && root.C5_HERO.hexaScouter && root.C5_HERO.hexaScouter.tables) || null; } catch (eTb) { TB = null; }
    return {
      job: String(jobName || ""), label: e.label || "6차 강화 순서 추천",
      source: e.source || "https://maplescouter.com/ko/hexa",
      capturedAt: e.capturedAt || "2026-12-22", standard: e.standard || "환산 표준",
      character: e.character || "", cur: e.cur || null,
      cores: cores, orders: e.orders, tables: e.tables || TB, meta: e.meta || null
    };
  }
  function hxImgTag(B, core) {
    var u = hxIcon(B, core);
    var nm = String((core && core.n) || "").split("/")[0].trim();
    var ch = esc(nm.slice(0, 1) || "?");
    if (!u) return '<i class="c5hx-fb" style="display:flex">' + ch + '</i>';
    return '<img src="' + esc(u) + '" alt="" loading="lazy"'
      + ' onerror="this.style.display=\'none\';if(this.nextSibling&&this.nextSibling.style)this.nextSibling.style.display=\'flex\';">'
      + '<i class="c5hx-fb" style="display:none">' + ch + '</i>';
  }
  function hxJobBody(B, jobName) {
    var X = jobHexaX(jobName);
    if (!X) return '<div class="c5d-note">이 직업의 6차 강화 순서 데이터를 불러오지 못했어요.</div>';
    var st = hxState("job");
    var steps = hxSteps(X, st);
    var h = '<div class="c5hx-card">'
      + '<div class="c5hx-head"><b>6차 강화 순서 추천</b><span class="c5hx-fx">' + esc(jobName) + ' · 환산주스탯 기준</span>'
      + '<button type="button" class="c5hx-reset" data-hx="reset" aria-label="기본값">↻</button></div>'
      + '<div class="c5hx-meta"><span class="c5hx-kv">직업: <b>' + esc(jobName) + '</b></span>'
      + '<span class="c5hx-kv">기준: <b>' + esc(X.standard) + '</b></span>'
      + '<span class="c5hx-kv">' + steps.length + '단계 (레벨업 단위)</span></div>';
    h += '<div class="c5d-note" style="color:#8b93a6">· <b>조각·기운을 아끼는 순서</b>(환산주스탯 기준)예요 — 위 <b>② 추천 강화 순서</b>도 이 표의 단계 순서를 그대로 따라요(솔 헤카테 같은 공용 코어도 같은 자리) — ②의 1~6순위 = 이 표에서 그 코어가 처음 나오는 순서예요.</div>';
    h += hxSeg("무엇을 아낄까", "eff", [["P", "솔 에르다 조각"], ["M", "솔 에르다 기운"]], st.eff, "솔 에르다 조각(스킬 코어) ↔ 기운(강화 코어) 중 덜 쓰는 쪽");
    h += hxSeg("어센트 쓸 때", "opp", [["N", "일반 보스"], ["K", "카링"]], st.opp, "어센트(240초)를 쓰는 기준 — 일반 보스 · 카링 중 어느 쪽 기준으로 강화 순서를 볼지 골라요");
    h += hxSeg("시작 상태", "start", [["cur", "현재 강화"], ["reset", "초기화 후"], ["c30", "강코 30렙"]], st.start, "지금 강화 상태 / 초기화 후 / 강화 코어 30레벨부터 시작");
    var myMap = myCoreMap(B), mySum = 0, myKeys = 0, kk;
    for (kk in myMap) if (Object.prototype.hasOwnProperty.call(myMap, kk)) { myKeys++; mySum += myMap[kk]; }
    if (myKeys) {
      h += '<div class="c5hx-mine"><b>내 6차 코어</b> <span>' + myKeys + '개 · Lv 합 ' + mySum + '</span>'
        + '<i>초록 테두리 = 이미 달성한 레벨 · 작은 숫자 = 내 코어 레벨</i></div>';
    }
    /* v188 — 히어로 아코디언과 같은 타일 버튼(hxTile · data-hx="tile")이라 타일 탭 플로팅 툴팁(#c5hx-tip)이 뜬다 */
    var costs = hxCosts(X, steps, st.start, B), nextIdx = hxNextIdx(B, X, steps, st.spec), reachN = hxReachN(B, X, steps, costs, st);
    h += hxModeBlocks(B, X, steps, costs, st);
    h += hxSelBox(B, X, steps, costs, st);
    h += '<div class="c5hx-grid">';
    for (var i = 0; i < steps.length; i++) h += hxTile(B, X, steps[i], i, costs[i], st.sel, nextIdx, st.spec, reachN);
    h += '</div>';
    if (!steps.length) h += '<div class="c5d-note">표시할 단계가 없어요 — 다른 기준을 골라 보세요.</div>';
    var tpJ = 0, tsJ = 0, jj;
    for (jj = 0; jj < costs.length; jj++) { tpJ += hxInt(costs[jj].piece); tsJ += hxInt(costs[jj].sole); }
    h += '<div class="c5hx-foot">표시 ' + steps.length + '단계 · 조각 <b>' + comma(tpJ) + '</b> · 기운 <b>' + comma(tsJ) + '</b><br>'
      + '왼쪽 위부터 이 순서로 강화해요 · 타일 숫자 = 그 코어의 목표 레벨 · <b>+</b> = 한 번에 2레벨 이상 오르는 단계 · 타일을 누르면 필요 기운·조각이 떠요<br>'
      + '타일 아래 이름 = 코어명 · 출처: 환산주스탯 헥사 강화 순서(maplescouter.com, 2026-12-22 수집 · 전 직업 공통 기준) · 실제 세팅·코어 비중에 따라 순서가 달라질 수 있어요.</div>'
      + '</div>';
    return h;
  }
  function jobHexaCard(B, jobName) {
    var X = jobHexaX(jobName);
    if (!X) return "";
    /* 42차 — 리마스터로 HEXA 코어 구성이 바뀜 직업은 옛 조각·기운 표를 보여 주지 않아요.
       (c5_jobs_hexa.js 는 이 트랙 수정 범위 밖이다 — 대신 위 ①② 순서를 쓰라고 안내) */
    var jdx = jobEntry(jobName);
    if (jdx && jdx.hexaStale) {
      return '<div class="c5d-note" style="border-color:rgba(239,68,68,.3);background:rgba(239,68,68,.06)">🔧 <b>'
        + esc(jobName) + '</b>는 리마스터로 6차 코어 구성이 바뀌어, 조각·기운 효율표는 새 구성 기준으로 다시 만드는 중이에요 — 위 <b>①·② 순서</b>를 그대로 쓰세요.</div>';
    }
    var st = hxState("job");
    var n = safe(function () { return hxSteps(X, st).length; }, 0);
    return '<details class="c5d-det c5hx-fold c5hxj-fold">'
      + '<summary><div class="c5hx-sum1"><span class="c5d-li">🔥</span><b>6차 강화 순서 추천 (' + esc(jobName) + ')</b>'
      + '<em class="c5d-cnt" id="c5hxj-cnt">' + n + '단계(레벨업)</em></div>'
      + '<div class="c5hx-sum2">눌러서 전 직업 6차 강화 순서를 펼쳐 보세요 — 조각·기운, 일반·카링, 현재·강코 30렙 기준 전환.</div>'
      + '</summary>'
      + '<div class="c5d-detbody"><div class="c5hx" id="c5hxj-wrap" data-job="' + esc(jobName) + '">'
      + safe(function () { return hxJobBody(B, jobName); }, "")
      + '</div></div></details>';
  }

  /* ── 35차: 내 캐릭터의 실제 6차 코어 레벨 (넥슨 API character/hexamatrix) ──
     · 이름 매칭은 normSkill(공백·VI 제거) 로 부분 일치
     · API 코어가 없으면(조회 전·수동입력) 전부 null → 화면은 지금까지와 똑같이 동작한다 */
  var MY_CORES = null, MY_SRC = "";
  var MY_JOB_OK = true;        /* 지금 화면이 「내 직업」인가 — 아니면 내 코어 레벨을 섞지 않는다 */
  function myCoreMap(B) {
    if (!MY_JOB_OK) return {}; /* 40차 P0 #6 — 다른 직업 탭에 내 코어 정보가 섞이는 것 방지 */
    var d = B && B.data;
    var list = (d && d.hexa && d.hexa.list) || [];
    var key = String((d && d.name) || "") + "|" + list.length + "|" +
      list.reduce(function (a, c) { return a + ":" + (c && c.level); }, "");
    if (MY_CORES && MY_SRC === key) return MY_CORES;
    MY_SRC = key;
    MY_CORES = {};
    for (var i = 0; i < list.length; i++) {
      var c = list[i] || {};
      var nm = normSkill(c.name);
      if (!nm) continue;
      MY_CORES[nm] = hxInt(c.level);
    }
    return MY_CORES;
  }
  /* v173 — hexa_stat(character/hexamatrix-stat)에 이미 개방·강화된 헥사스탯 N 은 완료로 본다.
     · hexa_stat 데이터가 없으면 null → 예전처럼 내 코어와 비교하지 않아요
     · cores[].open · grade>0 · level_sum>0 중 하나면 개방으로 판정 */
  function hxHexaStatOpen(d) {
    var hs = d && d.hexa_stat;
    if (!hs || typeof hs !== "object") return null;
    var out = {}, cores = hs.cores || [], i;
    for (i = 0; i < cores.length; i++) {
      var c = cores[i] || { no: i + 1 }, no = hxInt(c.no || (i + 1));
      if (c.open || hxInt(c.grade) > 0 || hxInt(c.level_sum) > 0) out[no] = 1;
    }
    if (!cores.length && hs.open && hs.open.length) {
      for (i = 0; i < hs.open.length; i++) out[hxInt(hs.open[i])] = 1;
    }
    return out;
  }
  function hxHexaStatNo(coreName) {
    var m = String(coreName == null ? "" : coreName).match(/헥사스탯\s*([0-9]+)/);
    return m ? hxInt(m[1]) : 0;
  }
  function myCoreLv(B, coreName) {
    if (!MY_JOB_OK) return null;
    var hsOpen = hxHexaStatOpen(B && B.data);
    if (hsOpen) {
      var hsNo = hxHexaStatNo(coreName);
      if (hsNo) {
        /* v185 — 헥사스탯N의 실제 레벨 합(0~20). 환산주스탯 표기 «헥사스탯3 0→20 레벨»과 같은 단위 */
        var hsD = (B && B.data && B.data.hexa_stat) || {}, hsC = hsD.cores || [], hq, hsLv = 0;
        for (hq = 0; hq < hsC.length; hq++) {
          var hc0 = hsC[hq] || {};
          if (hxInt(hc0.no || (hq + 1)) === hsNo) { hsLv = hxInt(hc0.level_sum); break; }
        }
        return hsLv;
      }
    }
    var map = myCoreMap(B);
    var nm = normSkill(coreName);
    if (!nm) return null;
    if (map[nm] != null) return map[nm];
    /* 42차 — 리마스터 뒤처럼 여러 코어가 묶인 이름("로봇 팩토리 : RM1 VI · 플랭커 : B-27 VI")은
       구분자 · / 로 나눠 «각 파트»로도 맞춰요. 예전에는 구분자가 다르면 매칭이 빗나가
       이미 30레벨인 코어를 Lv.0으로 보고 다시 추천했다(이미 올린 코어 재추천). */
    var parts = String(coreName == null ? "" : coreName).split(/[\/·,+]/), pp = [], qi;
    for (qi = 0; qi < parts.length; qi++) {
      var pk = String(parts[qi] || "").replace(/\s+/g, "").replace(/VI$/i, "").toLowerCase();
      if (pk.length >= 3) pp.push(pk);
    }
    if (pp.length) {
      var best = null;
      for (var k0 in map) {
        if (!Object.prototype.hasOwnProperty.call(map, k0)) continue;
        var kk0 = String(k0).replace(/\s+/g, "").replace(/VI$/i, "").toLowerCase();
        if (!kk0) continue;
        for (qi = 0; qi < pp.length; qi++) {
          if (kk0 === pp[qi] || kk0.indexOf(pp[qi]) >= 0 || pp[qi].indexOf(kk0) >= 0) {
            var lv0 = map[k0];
            if (best == null || lv0 > best) best = lv0;
            break;
          }
        }
      }
      if (best != null) return best;
    }
    for (var k in map) {
      if (!Object.prototype.hasOwnProperty.call(map, k)) continue;
      if (k && (k.indexOf(nm) >= 0 || nm.indexOf(k) >= 0)) return map[k];
    }
    return null;
  }
  function myLvKey(B) { return String((B && B.data && B.data.name) || ""); }
  /* 지금 강화할 첫 단계(내 레벨이 목표보다 낮은 첫 타일) 인덱스 */
  function hxNextIdx(B, X, steps, specMode) {
    /* v190 — 기본(전체 보기)에서는 dim 단계도 건너뛰지 않고 내 코어 레벨보다 낮은 첫 미완료 단계를 표시.
       «내 스펙 구간만 보기»(specMode) 활성화일 때만 구간 밖(dim) 단계를 건너떰 */
    for (var i = 0; i < steps.length; i++) {
      var s = steps[i];
      if (specMode && s.dim) continue;
      var my = myCoreLv(B, hxCore(X, s.c).n);
      if (my == null) continue;
      if (my < s.lv) return i;
    }
    return -1;
  }

  /* ── 타일 한 칸 ── */
  function hxTile(B, X, s, i, cost, sel, nextIdx, specMode, reachN) {
    var core = hxCore(X, s.c), t = core.t || "X";
    var u = hxIcon(B, core);
    var my = myCoreLv(B, core.n);
    var met = (my != null && my >= s.lv);              /* 내 코어가 이미 목표 레벨 이상 */
    /* v190 — 흐림은 «내 스펙 구간만 보기»(specMode) 의 s.dim 이거나, «닿는 범위»(reachN >= 0)에서 한도를 넘는 단계일 때만 */
    var dimmed = !!(specMode && s.dim) || (reachN >= 0 && i >= reachN);
    var cls = "c5hx-t " + t + (dimmed ? " dim" : "") + (met ? " met" : "")
      + (nextIdx === i ? " next" : "") + (sel === i ? " on" : "");
    var img = u ? '<img src="' + u + '" alt="">' : '<span class="c5hx-no">?</span>';
    return '<div class="c5hx-cell">'
      + '<div class="c5hx-twrap">'
      + '<i class="c5hx-cn' + (dimmed ? " off" : "") + '"></i>'
      + '<button type="button" class="' + cls + '" data-hx="tile" data-i="' + i + '" aria-pressed="' + (sel === i ? "true" : "false") + '" aria-label="' + esc(core.n) + " " + s.lv + '">'
      + img
      + '<span class="c5hx-lv' + (s.lv >= 30 ? " gold" : "") + '">' + s.lv + '</span>'
      + (s.plus ? '<span class="c5hx-pb">+</span>' : '')
      + (my != null ? '<span class="c5hx-my' + (met ? " ok" : "") + '">' + my + '</span>' : '')
      + '</button></div>'
      + '<span class="c5hx-nm" data-hx="tile" data-i="' + i + '">' + esc(core.n || "") + '</span>'
      + (sel === i ? '<span class="c5hx-ont">선택됨</span>' : '')
      + '</div>';
  }

  /* ── v185: 타일 탭 플로팅 툴팁 (환산주스탯 툴팁과 같은 검은 팝오버) ──────────
     코어명 · 레벨 구간 · 이번 단계 필요 기운/조각 · 현재 강화 대비(누적) 필요량 */
  /* v191 — 1~6순위 카드 툴팁도 같은 #c5hx-tip 상태를 써요 (mode: tile | hover | focus | six · anchor: 기준 요소) */
  var HX_TIP = { scope: "hero", idx: -1, mode: "", anchor: null, el: null, at: 0 };
  var HX_PTR_T = 0;
  function hxTipData(X, steps, costs, i) {
    var s = steps[i] || {}, c = costs[i] || {}, core = hxCore(X, s.c);
    var nm = coreLabel(core.n || "");
    var has = !!c.has;
    var piece = has ? hxInt(c.piece) : 0, sole = has ? hxInt(c.sole) : 0;
    var cp = 0, cs = 0, j;
    for (j = 0; j <= i && j < costs.length; j++) {
      if (costs[j] && costs[j].has) { cp += hxInt(costs[j].piece); cs += hxInt(costs[j].sole); }
    }
    var from = c.from == null ? 0 : hxInt(c.from), lv = hxInt(s.lv);
    var isHexa = (core.t === "X") || /헥사스탯/.test(String(core.n || ""));
    var lvTxt;
    if (c.done) lvTxt = "Lv." + lv + " (강화 코어 30레벨 완료)";
    else if (isHexa) {
      var m = String(core.n || "").match(/헥사스탯\s*([0-9]+)/);
      lvTxt = "헥사스탯" + (m ? m[1] : "") + " " + from + "→" + lv + " 레벨";
    } else lvTxt = from + "→" + lv + " 레벨";
    return { name: nm, lv: lvTxt, has: has, piece: piece, sole: sole, cumPiece: cp, cumSole: cs, from: from, lvNum: lv, done: !!c.done };
  }
  function hxTipHTML(X, steps, costs, i) {
    var d = hxTipData(X, steps, costs, i);
    return '<button type="button" class="c5hx-tipx" data-tipx="1" aria-label="닫기">✕</button>'
      + '<div class="c5hx-tip-nm">' + esc(d.name) + '</div>'
      + '<div class="c5hx-tip-row c5hx-tip-lv">' + esc(d.lv) + '</div>'
      + (d.has
          ? '<div class="c5hx-tip-row">기운 <b class="c5hx-tip-sole">' + comma(d.sole) + '개</b>, 조각 <b class="c5hx-tip-piece">' + comma(d.piece) + '개</b> 필요</div>'
          : '<div class="c5hx-tip-row">기운·조각 비용 정보가 없어요</div>')
      + (d.done ? '' : '<div class="c5hx-tip-row c5hx-tip-cum">현재 강화 대비(누적)<br>기운 <b class="c5hx-tip-sole">' + comma(d.cumSole) + '개</b>, 조각 <b class="c5hx-tip-piece">' + comma(d.cumPiece) + '개</b> 필요</div>');
  }
  function hxTipAt(X, st, idx) {
    var steps = hxSteps(X, st), costs = hxCosts(X, steps, st.start, hxCurData());
    return hxTipHTML(X, steps, costs, idx);
  }
  try {
    if (root) { root.C5HX_TIP = hxTipHTML; root.C5HX_TIPDATA = hxTipData; root.C5HX_TIPAT = hxTipAt; }
  } catch (eTipExp) {}
  function hxTipHide(doc) {
    try {
      if (doc && doc.getElementById) {
        var el = doc.getElementById("c5hx-tip");
        if (el && el.parentNode && el.parentNode.removeChild) el.parentNode.removeChild(el);
      }
    } catch (e) {}
    HX_TIP.idx = -1; HX_TIP.mode = ""; HX_TIP.anchor = null; HX_TIP.el = null;
  }
  function hxTipScopeX(doc, scope) {
    if (scope === "job") {
      var jw = (doc && doc.getElementById) ? doc.getElementById("c5hxj-wrap") : null;
      var jn = (jw && jw.getAttribute) ? (jw.getAttribute("data-job") || "") : "";
      if (!jn) {
        /* v191 — 아코디언이 없어도 1~6순위 카드(#c5d-six-job)의 직업으로 같은 데이터를 찾아요 */
        var jsx = (doc && doc.getElementById) ? doc.getElementById("c5d-six-job") : null;
        jn = (jsx && jsx.getAttribute) ? (jsx.getAttribute("data-job") || "") : "";
      }
      return jn ? jobHexaX(jn) : null;
    }
    var H = (root && root.C5_HERO) || null;
    return H ? (H.hexaScouter || null) : null;
  }
  /* v191 — 기준 요소(anchor)가 타일이든 1~6순위 카드든 같은 #c5hx-tip 툴팁을 그려요 */
  function hxTipShowAt(doc, scope, idx, anchor, mode) {
    hxTipHide(doc);
    try {
      var X = hxTipScopeX(doc, scope);
      if (!X) return;
      var st = hxState(scope), steps = hxSteps(X, st), costs = hxCosts(X, steps, st.start, hxCurData());
      if (!steps[idx]) return;
      var tile = anchor;
      if (!tile || typeof tile.getBoundingClientRect !== "function" || !doc.createElement || !doc.body) return;
      var tip = doc.createElement("div");
      tip.id = "c5hx-tip"; tip.className = "c5hx-tip"; tip.setAttribute("role", "tooltip");
      tip.innerHTML = hxTipHTML(X, steps, costs, idx);
      tip.style.position = "fixed"; tip.style.zIndex = "9999"; tip.style.visibility = "hidden";
      doc.body.appendChild(tip);
      var r = tile.getBoundingClientRect();
      var vw = hxInt(root.innerWidth) || 390, vh = hxInt(root.innerHeight) || 844;
      var tw = hxInt(tip.offsetWidth) || 240, th = hxInt(tip.offsetHeight) || 128;
      var left = r.left + r.width / 2 - tw / 2;
      var maxL = Math.max(8, vw - tw - 8);
      if (left < 8) left = 8;
      if (left > maxL) left = maxL;
      var top = r.top - th - 8;
      if (top < 8) top = r.bottom + 8;
      if (top + th > vh - 8) top = Math.max(8, vh - th - 8);
      tip.style.left = Math.round(left) + "px"; tip.style.top = Math.round(top) + "px";
      tip.style.visibility = "visible";
      HX_TIP.scope = scope; HX_TIP.idx = idx; HX_TIP.mode = mode || "tile"; HX_TIP.anchor = tile; HX_TIP.el = tip; HX_TIP.at = Date.now();
    } catch (e) {}
  }
  function hxTipShow(doc, scope, idx) {
    var sel = (scope === "job") ? "#c5hxj-wrap" : "#c5hx-wrap";
    var tile = (doc.querySelector) ? doc.querySelector(sel + ' [data-hx="tile"][data-i="' + idx + '"]') : null;
    hxTipShowAt(doc, scope, idx, tile, "tile");
  }

  /* ── 선택한 단계 요약(툴팁 대신 카드 안에 고정 표시) ── */
  function hxSelBox(B, X, steps, costs, st) {
    if (st.sel < 0 || st.sel >= steps.length) {
      return '<div class="c5hx-sel" id="c5hx-sel">' + (st.stack
        ? "타일을 누르면 거기까지의 강화 상태가 열려요"
        : "타일을 누르면 그 단계의 코어·목표 레벨·필요 조각이 나와요") + '</div>';
    }
    var s = steps[st.sel], c = costs[st.sel], core = hxCore(X, s.c);
    var lvTxt = c.done ? ("Lv." + s.lv + " (강화 코어 30레벨부터 시작)") : (c.from ? "Lv." + c.from + " → Lv." + s.lv : "Lv.0 → Lv." + s.lv);
    var out = '<div class="c5hx-sel" id="c5hx-sel"><b>' + (st.sel + 1) + '단계 · ' + esc(core.n) + '</b>'
      + '<span class="c5hx-selb">선택됨</span>'
      + ' <em class="c5hx-tg t' + (core.t || "X") + '">' + (HX_TC[core.t] || "코어") + '</em>'
      + '<div class="c5hx-selr">' + lvTxt;
    if (c.has) out += ' · 조각 <b>' + comma(c.piece) + '</b> · 기운 <b>' + comma(c.sole) + '</b>'
      + ' · <span class="c5hx-money">≈' + hxWon(c.piece, st.price) + '억</span> (조각 1개 ' + comma(st.price) + '만 메소)';
    else out += ' · 기운·조각 비용 정보가 없어요';
    out += '</div>';
    /* v190 — «여기까지 강화 상태 보기»(st.stack): 선택한 단계까지 모두 강화했을 때의 코어별 최종 레벨 */
    if (st.stack) {
      var acc = {}, i;
      for (i = 0; i <= st.sel; i++) acc[steps[i].c] = steps[i].lv;
      var rows = [];
      for (i = 0; i < (X.cores || []).length; i++) {
        var cc = X.cores[i];
        if (acc[cc.i] == null) continue;
        rows.push('<span class="c5hx-acc"><i class="c5hx-dot t' + cc.t + '"></i>' + esc(cc.n) + " <b>" + acc[cc.i] + "</b></span>");
      }
      out += '<div class="c5hx-accw"><b class="c5hx-acch">여기까지 강화 상태</b>' + (rows.length ? rows.join("") : "아직 강화 기록이 없어요") + '</div>';
    }
    return out + '</div>';
  }

  /* ── v190 — 「초기화하고 처음부터 모은 재화로 닿는 범위」 계산 ─────────────────────
     현재 캐릭터(B.data 6차 코어·헥사스탯 레벨) 또는 기준 캐릭터(X.cur)가 지금까지 쓴
     누적 기운·조각을 X.tables 누적표로 합산해, 초기화 후(reset) 순서에서 그 한도 안에
     드는 단계 수(reach)를 구해요. 표가 없는 코어(솔 야누스 등)는 건너뛰어요 */
  function hxSpent(B, X) {
    var cores = X.cores || [], tp = 0, ts = 0, i, c, lv, tb;
    var useChar = !!(MY_JOB_OK && B && B.data &&
      ((B.data.hexa && B.data.hexa.list && B.data.hexa.list.length) ||
       (B.data.hexa_stat && B.data.hexa_stat.cores && B.data.hexa_stat.cores.length)));
    for (i = 0; i < cores.length; i++) {
      c = cores[i]; if (!c) continue;
      lv = null;
      if (useChar) { lv = myCoreLv(B, c.n); }
      else if (X.cur && typeof X.cur === "object") { lv = hxInt(X.cur[c.i]); }
      if (!lv) continue;
      tb = hxCostTable(B || hxCurData(), X, c);
      if (!tb || !tb.p || !tb.s) continue;
      if (lv >= tb.p.length) lv = tb.p.length - 1;
      tp += hxInt(tb.p[lv]); ts += hxInt(tb.s[lv]);
    }
    return { piece: tp, sole: ts, useChar: useChar };
  }
  function hxReach(B, X, steps, costs) {
    var sp = hxSpent(B, X), cp = 0, cs = 0, n = 0, i, c, p, s;
    for (i = 0; i < steps.length; i++) {
      c = costs[i] || {};
      p = c.has ? hxInt(c.piece) : 0; s = c.has ? hxInt(c.sole) : 0;
      if (cp + p > sp.piece || cs + s > sp.sole) break;
      cp += p; cs += s; n++;
    }
    return { piece: sp.piece, sole: sp.sole, reach: n, useChar: sp.useChar };
  }
  function hxReachN(B, X, steps, costs, st) {
    if (!(st.reach && st.start === "reset")) return -1;
    return hxReach(B, X, steps, costs).reach;
  }
  /* 세 버튼(«내 스펙 구간만 보기» · «여기까지 강화 상태 보기» · «초기화하고 처음부터 모은 재화로 닿는 범위»).
     모두 기본 OFF 이고, 닿는 범위 버튼은 시작 상태가 «초기화 후»(reset)일 때만 켤 수 있어요 */
  function hxModeBlocks(B, X, steps, costs, st) {
    var specOn = !!st.spec, stackOn = !!st.stack, canReset = st.start === "reset";
    var reachOn = !!(st.reach && canReset);
    var h = '<div class="c5hx-modes">'
      + '<button type="button" class="c5hx-mode' + (specOn ? " on" : "") + '" data-hx="mode" data-v="spec" aria-pressed="' + (specOn ? "true" : "false") + '">'
      + '<i class="c5hx-ck' + (specOn ? " on" : "") + '"></i>내 스펙 구간만 보기' + (specOn ? '<span class="c5hx-on">선택됨</span>' : '') + '</button>'
      + '<button type="button" class="c5hx-mode' + (stackOn ? " on" : "") + '" data-hx="mode" data-v="stack" aria-pressed="' + (stackOn ? "true" : "false") + '">'
      + '<i class="c5hx-ck' + (stackOn ? " on" : "") + '"></i>여기까지 강화 상태 보기' + (stackOn ? '<span class="c5hx-on">선택됨</span>' : '') + '</button>'
      + '</div>';
    var hint;
    if (!canReset) hint = "‘시작 상태’를 ‘초기화 후’로 두면 켜져요";
    else if (reachOn) {
      var ri = hxReach(B, X, steps, costs);
      hint = "현재 누적 기운 " + comma(ri.sole) + " · 조각 " + comma(ri.piece) + " 기준 → " + ri.reach + "단계까지 도달 가능";
    } else hint = "켜면 지금까지 모은 기운·조각으로 닿는 단계까지 밝게 보여요";
    h += '<div class="c5hx-lock' + (canReset ? "" : " dis") + '">'
      + '<button type="button" class="c5hx-lockb' + (reachOn ? " on" : "") + '" data-hx="mode" data-v="reach" aria-pressed="' + (reachOn ? "true" : "false") + '"' + (canReset ? "" : " disabled") + '>'
      + '<i class="c5hx-ck' + (reachOn ? " on" : "") + '"></i><span>초기화하고 처음부터 모은 재화로 닿는 범위</span></button>'
      + '<em>' + hint + '</em></div>';
    return h;
  }

  /* ── 아코디언 본문(두 블록) ── */
  function hxBody(B, H) {
    var X = H.hexaScouter || {}, st = hxState();
    var steps = hxSteps(X, st), costs = hxCosts(X, steps, st.start, B);
    var i, n = steps.length;

    /* 블록 1 — 옵션 */
    var h = '<div class="c5hx-card">'
      + '<div class="c5hx-head"><b>6차 강화 순서 추천</b><span class="c5hx-fx">무엇을 아낄지 고르세요</span>'
      + '<button type="button" class="c5hx-reset" data-hx="reset" aria-label="기본값">↻</button></div>'
      + '<div class="c5hx-meta"><span class="c5hx-kv">직업: <b>' + esc(X.job || "히어로") + '</b></span>'
      + '<span class="c5hx-kv">기준: <b>' + esc(X.standard || "환산 표준") + '</b></span></div>';

    h += hxSeg("무엇을 아낄까", "eff", [["P", "솔 에르다 조각"], ["M", "솔 에르다 기운"]], st.eff, "솔 에르다 조각(스킬 코어) ↔ 기운(강화 코어) 중 덜 쓰는 쪽");
    h += hxSeg("시작 상태", "start", [["cur", "지금 강화"], ["reset", "초기화 후"], ["c30", "강화 코어 30레벨"]], st.start, "지금 강화 상태 / 초기화 후 / 강화 코어 30레벨부터");
    h += hxSeg("어센트 쓸 때", "opp", [["N", "일반 보스"], ["K", "카링"]], st.opp, "어센트(240초)를 쓰는 기준 — 일반 보스 · 카링 중 어느 쪽 기준으로 강화 순서를 볼지 골라요");

    h += '<div class="c5hx-row"><span class="c5hx-lb">조각 1개 값</span><span class="c5hx-pricew">'
      + '<input class="c5hx-num" id="c5hx-price" type="number" inputmode="numeric" min="1" step="10" value="' + st.price + '">'
      + '<span class="c5hx-unit">만</span>'
      + '<button type="button" class="c5hx-apply" data-hx="apply">적용</button>'
      + '<span class="c5hx-now">지금 적용한 값: ' + comma(st.price) + '만 메소</span></span></div>'
      + '</div>';

    /* 블록 2 — 그리드 */
    h += '<div class="c5hx-card">' + hxModeBlocks(B, X, steps, costs, st)
      + '<div class="c5hx-fl">';
    var TK = [["M", "마스터리 코어"], ["S", "스킬 코어"], ["R", "강화 코어"], ["G", "공용 코어"]];
    for (i = 0; i < TK.length; i++) {
      var k = TK[i][0];
      h += '<button type="button" class="c5hx-f" data-hx="type" data-t="' + k + '" aria-pressed="' + (st.types[k] ? "true" : "false") + '">'
        + '<i class="c5hx-ck' + (st.types[k] ? " on t" + k : "") + '"></i>' + TK[i][1]
        + '<span class="c5hx-fst' + (st.types[k] ? " on" : "") + '">' + (st.types[k] ? "선택됨" : "꺼짐") + '</span></button>';
    }
    h += '<button type="button" class="c5hx-off" data-hx="clear">전체 해제</button></div>';

    h += hxSelBox(B, X, steps, costs, st);

    var nextIdx = hxNextIdx(B, X, steps, st.spec), reachN = hxReachN(B, X, steps, costs, st);
    var myMap = myCoreMap(B), myKeys = 0, mySum = 0, kk;
    for (kk in myMap) if (Object.prototype.hasOwnProperty.call(myMap, kk)) { myKeys++; mySum += myMap[kk]; }
    if (myKeys) {
      h += '<div class="c5hx-mine"><b>내 6차 코어</b> <span>' + myKeys + '개 · Lv 합 ' + mySum + '</span>';
      h += '<em>' + (nextIdx >= 0
        ? '다음 강화 = <b>' + esc(String(hxCore(X, steps[nextIdx].c).n)) + '</b> Lv.' + steps[nextIdx].lv + '까지'
        : '표시된 단계는 모두 달성') + '</em>';
      h += '<i>초록 테두리 = 이미 달성한 코어 (게임 기록의 실제 레벨)</i></div>';
    }
    h += '<div class="c5hx-grid">';
    var shown = 0;
    for (i = 0; i < n; i++) {
      var t = hxTypeOf(X, steps[i]);
      if (t !== "X" && !st.types[t]) continue;
      h += hxTile(B, X, steps[i], i, costs[i], st.sel, nextIdx, st.spec, reachN);
      shown++;
    }
    h += '</div>';

    /* 합계 */
    var tp = 0, ts = 0, j;
    for (j = 0; j < costs.length; j++) {
      var tt = hxTypeOf(X, steps[j]);
      if (tt !== "X" && !st.types[tt]) continue;
      tp += costs[j].piece; ts += costs[j].sole;
    }
    h += '<div class="c5hx-foot">표시 ' + shown + '단계 · 조각 <b>' + comma(tp) + '</b> · 기운 <b>' + comma(ts) + '</b>'
      + ' · 조각 1개 ' + comma(st.price) + '만 메소로 계산하면 <b>≈' + hxWon(tp, st.price) + '억</b><br>'
      + '환산주스탯 계산기의 순서를 ' + esc(X.capturedAt || "") + '에 그대로 옮겼어요. '
      + '바뀌는 순서는 조각·기운을 아끼는 기준이고, 조각 가격은 위 소모 금액 계산에만 쓰여요.<br>'
      + '내 스펙 구간·시작 레벨은 ' + esc(X.character || "환산 기준") + ' 캐릭터 기준이에요.<br>'
      + '<b>환산주스탯을 참고해 계산한 추천</b>이라 실제 세팅·직업·코어 비중에 따라 '
      + '<b>오차 범위</b>가 있을 수 있어요.</div>'
      + '</div>';
    return h;
  }
  function hxSeg(label, key, opts, cur, sub) {
    var h = '<div class="c5hx-row"><span class="c5hx-lb">' + label
      + (sub ? '<em class="c5hx-lbsub">' + esc(sub) + '</em>' : '') + '</span><span class="c5hx-seg">', i;
    for (i = 0; i < opts.length; i++) {
      var on = cur === opts[i][0];
      h += '<button type="button" class="c5hx-b' + (on ? " on" : "") + '" data-hx="' + key + '" data-v="' + opts[i][0] + '" aria-pressed="' + (on ? "true" : "false") + '">' + opts[i][1]
        + (on ? '<span class="c5hx-on">선택됨</span>' : '') + '</button>';
    }
    return h + '</span></div>';
  }

  /* 아코디언 — 1중 카드로 감싸 폭 넘침을 막고, 하단 접기 버튼까지 제공한다 */
  function heroHexaCard(B, H) {
    var X = H.hexaScouter || {}, st = hxState();
    var steps = hxSteps(X, st);
    var body = '<div class="c5hx" id="c5hx-wrap">' + safe(function () { return hxBody(B, H); }, "") + '</div>'
      + '<button type="button" class="c5d-foldbtn" onclick="var d=this.closest(\'details\');if(d)d.open=false;">▲ 6차 강화 순서 접기</button>';
    return '<details class="c5d-det c5hx-fold">'
      + '<summary><div class="c5hx-sum1"><span class="c5d-li">🔥</span><b>6차 강화 순서 추천</b>'
      + '<em class="c5d-cnt" id="c5hx-cnt">' + steps.length + '단계</em></div>'
      + '<div class="c5hx-sum2">눌러서 조각·기운 아끼기 기준 전체 6차 강화 순서를 펼쳐 보세요.</div>'
      + '</summary>'
      + '<div class="c5d-detbody">' + body + '</div>'
      + '</details>';
  }

  /* 클릭 위임 — 한 번만 건다 */
  function hxBind(B) {
    if (HX_BOUND) return;
    var doc = B && B.doc;
    if (!doc || !doc.addEventListener) return;
    HX_BOUND = true;
    doc.addEventListener("click", function (e) {
      var t = e && e.target;
      if (!t || !t.closest) return;
      /* v185 — 툴팁 닫기 버튼 */
      if (t.closest("#c5hx-tip, .c5hx-tipx")) {
        var scT = HX_TIP.scope || "hero", modeT = HX_TIP.mode;
        hxTipHide(doc);
        /* v191 — 1~6순위 카드 툴팁은 타일 선택(st.sel)을 건드리지 않아요 */
        if (modeT !== "six") {
          var stT = hxState(scT); stT.sel = -1; hxSave(scT);
          hxRepaint(B, scT);
        }
        if (e.preventDefault) e.preventDefault();
        return;
      }
      /* v191 — 「지금 강화해야 할 6차 코어」 1~6순위 카드: 탭하면 같은 #c5hx-tip 툴팁(아래 6차 아코디언의 같은 단계 idx)
         · 같은 카드 재탭 · 바깥 탭 · 스크롤 · 닫기 버튼으로 닫혀요 · hover 로 막 뜬 직후의 탭은 «켜기(고정)» 로 봐요 */
      var sixEl = t.closest('[data-hx="six"]');
      if (sixEl) {
        var inJob6 = !!(sixEl.closest && sixEl.closest("#c5d-six-job"));
        var scope6 = inJob6 ? "job" : "hero";
        var idx6 = hxInt(sixEl.getAttribute("data-i"));
        var same6 = (HX_TIP.idx === idx6 && HX_TIP.scope === scope6 && HX_TIP.mode !== "tile");
        var recent6 = same6 && (Date.now() - (HX_TIP.at || 0)) < 450;
        if (same6 && !recent6) hxTipHide(doc);
        else hxTipShowAt(doc, scope6, idx6, sixEl, "six");
        if (e.preventDefault) e.preventDefault();
        return;
      }
      var el = t.closest("[data-hx]");
      if (!el) {
        /* v185 — 바깥 영역을 누르면 툴팁을 닫아요 */
        if (HX_TIP.idx >= 0) {
          var scO = HX_TIP.scope || "hero", modeO = HX_TIP.mode;
          hxTipHide(doc);
          if (modeO !== "six") {
            var stO = hxState(scO); stO.sel = -1; hxSave(scO);
            hxRepaint(B, scO);
          }
        }
        var acc = t.closest("details.c5hx-fold[open]");
        if (acc && !t.closest("summary,button,input,select,a,.c5hx-t,.c5hx-cell,[data-hx]")) {
          acc.open = false;
        }
        return;
      }
      /* 42차 — 조작한 카드(히어로 / 직업 탭)의 설정만 바뀌게 범위를 나눈다 */
      var inJob = !!(el.closest && el.closest("#c5hxj-wrap, .c5hxj-fold, #c5d-six-job"));
      var scope = inJob ? "job" : "hero";
      var st = hxState(scope), k = el.getAttribute("data-hx"), v = el.getAttribute("data-v");
      if (k === "eff") { st.eff = v === "M" ? "M" : "P"; st.effSet = true; st.sel = -1; }
      else if (k === "opp") { st.opp = v; st.sel = -1; }
      else if (k === "start") { st.start = v; st.sel = -1; if (st.start !== "reset") st.reach = false; }
      else if (k === "mode") {
        if (v === "spec") st.spec = !st.spec;
        else if (v === "stack") st.stack = !st.stack;
        else if (v === "reach") { if (st.start === "reset") st.reach = !st.reach; }
      }
      else if (k === "type") {
        var ty = el.getAttribute("data-t");
        st.types[ty] = st.types[ty] ? 0 : 1;
      }
      else if (k === "clear") { st.types = { M: 0, S: 0, R: 0, G: 0 }; }
      else if (k === "reset") { st.eff = "P"; st.effSet = false; st.start = "cur"; st.opp = "N"; st.price = 700; st.spec = false; st.stack = false; st.reach = false; st.types = { M: 1, S: 1, R: 1, G: 1 }; st.sel = -1; }
      else if (k === "apply") {
        var inp = doc.getElementById("c5hx-price");
        var val = inp ? hxInt(String(inp.value).replace(/[^0-9]/g, "")) : 0;
        st.price = val > 0 ? val : 700;
      }
      else if (k === "tile") {
        var idx = hxInt(el.getAttribute("data-i"));
        st.sel = (st.sel === idx) ? -1 : idx;
      }
      hxSave(scope);
      if (e.preventDefault) e.preventDefault();
      hxRepaint(B, scope);
      hxTipHide(doc);
      if (k === "tile" && st.sel >= 0) hxTipShow(doc, scope, st.sel);
      var target = (k === "tile" && st.sel >= 0 && HX_TIP.idx < 0) ? doc.getElementById("c5hx-sel") : null;
      try { if (target && target.scrollIntoView) target.scrollIntoView({ block: "center", behavior: "smooth" }); } catch (err) {}
    }, false);
    /* v191 — 1~6순위 카드 툴팁: 데스크톱 마우스 hover · 키보드 focus, 모바일은 카드 탭(위 click) */
    function hxSixCard(el) { return (el && el.closest) ? el.closest('[data-hx="six"]') : null; }
    function hxSixScope(card) { return (card && card.closest && card.closest("#c5d-six-job")) ? "job" : "hero"; }
    doc.addEventListener("mouseover", function (e) {
      var card = hxSixCard(e && e.target);
      if (!card) return;
      var sc = hxSixScope(card), idx = hxInt(card.getAttribute("data-i"));
      if (HX_TIP.idx === idx && HX_TIP.scope === sc && HX_TIP.mode !== "tile") return;
      hxTipShowAt(doc, sc, idx, card, "hover");
    }, false);
    doc.addEventListener("mouseout", function (e) {
      var t = e && e.target;
      if (!t || !t.closest) return;
      var rel = e.relatedTarget;
      var card = t.closest('[data-hx="six"]');
      if (card) {
        if (rel && rel.closest && (rel.closest('[data-hx="six"]') === card || rel.closest("#c5hx-tip"))) return;
        if (HX_TIP.mode === "hover" && HX_TIP.anchor === card) hxTipHide(doc);
        return;
      }
      if (t.closest("#c5hx-tip") && HX_TIP.mode === "hover") {
        if (rel && rel.closest && rel.closest('[data-hx="six"]') === HX_TIP.anchor) return;
        hxTipHide(doc);
      }
    }, false);
    doc.addEventListener("focusin", function (e) {
      var card = hxSixCard(e && e.target);
      if (!card) return;
      if (HX_PTR_T && (Date.now() - HX_PTR_T) < 500) return;   /* 클릭·터치로 생긴 focus 는 탭 핸들러가 처리 */
      var sc = hxSixScope(card), idx = hxInt(card.getAttribute("data-i"));
      hxTipShowAt(doc, sc, idx, card, "focus");
    }, false);
    doc.addEventListener("focusout", function (e) {
      var card = hxSixCard(e && e.target);
      if (!card) return;
      if ((HX_TIP.mode === "focus" || HX_TIP.mode === "hover") && HX_TIP.anchor === card) hxTipHide(doc);
    }, false);
    doc.addEventListener("scroll", function () {
      if (HX_TIP.idx >= 0 && (HX_TIP.mode === "six" || HX_TIP.mode === "hover" || HX_TIP.mode === "focus")) hxTipHide(doc);
    }, true);
    doc.addEventListener("mousedown", function () { HX_PTR_T = Date.now(); }, true);
    doc.addEventListener("touchstart", function () { HX_PTR_T = Date.now(); }, true);
  }
  function hxRepaint(B, scope) {
    var doc = (B && B.doc) || ((typeof document !== "undefined") ? document : null);
    if (!doc) return;
    var Bc = null;
    try { Bc = bridge({}); } catch (e) { Bc = null; }
    if (!Bc) Bc = B;
    if (!Bc.doc) Bc.doc = doc;
    var H = (B && B.HERO) || (Bc && Bc.HERO) || null;
    /* 42차 — 누른 카드만 다시 그린다(다른 카드 설정을 바꾸지 않아요) */
    if (scope !== "job") {
      var wrap = doc.getElementById("c5hx-wrap");
      if (wrap && H) wrap.innerHTML = safe(function () { return hxBody(Bc, H); }, "");
      var six = doc.getElementById("c5hx-six");
      if (six && H) six.innerHTML = safe(function () { return heroSixthInner(Bc, H); }, "");
      var cnt = doc.getElementById("c5hx-cnt");
      if (cnt && H) {
        var X = H.hexaScouter || {}, n = safe(function () { return hxSteps(X, hxState()).length; }, 0);
        if (n) cnt.innerHTML = n + "단계";
      }
    }
    if (scope !== "hero") {
      var jw = doc.getElementById("c5hxj-wrap");
      var jsix = doc.getElementById("c5d-six-job");
      if (jsix && _lastJobCtx) {
        /* v184 — 타직업 카드의 기준 토글 ↔ 위 ① 카드 양방향 동기화: 직업 탭을 다시 그리되 펼쳐 둔 아코디언은 그대로 연다 */
        var accOpen = false;
        try {
          var acc0 = doc.querySelector ? doc.querySelector("details.c5hxj-fold") : null;
          accOpen = !!(acc0 && acc0.open);
        } catch (eAcc0) {}
        try {
          renderJob(_lastJobCtx);
          var acc1 = doc.querySelector ? doc.querySelector("details.c5hxj-fold") : null;
          if (acc1 && accOpen) acc1.open = true;
        } catch (eRJ) {}
      } else if (jw) {
        var jn = jw.getAttribute("data-job") || "";
        jw.innerHTML = safe(function () { return hxJobBody(Bc, jn); }, "");
        var jc = doc.getElementById("c5hxj-cnt");
        if (jc) {
          var jx = jobHexaX(jn), jn2 = jx ? safe(function () { return hxSteps(jx, hxState("job")).length; }, 0) : 0;
          if (jn2) jc.innerHTML = jn2 + "단계";
        }
      }
    }
  }

  /* 상단 — 지금 강화해야 할 6차 코어 (환산주스탯 순서 연동 · 3열 × 2줄 = 6순위)
     #80707 — 세로 1열 3개로 길게 늘어지던 카드를 콤팩트 타일 그리드로 바꿨어요. */
  /* v184 — 6차 강화 기준 알약 세그먼트 토글(기운순/조각순). 스펙 효율 .c5e-segwrap/.c5e-sg 와 같은 검빨 알약 디자인 · data-hx="eff" 로 아코디언과 양방향 동기화 */
  function sixEffSeg(st) {
    var isP = st && st.eff === "P";
    /* v252 — 새 기본 «조각순»이 왼쪽 · «기운순»이 오른쪽 (사용자 지시 「조각순기운순위치도바꿔서로」) */
    return '<div class="c5d-sixseg c5e-segwrap" role="tablist" aria-label="6차 강화 기준">'
      + '<button type="button" class="c5e-sg' + (isP ? " on" : "") + '" data-hx="eff" data-v="P" role="tab" aria-selected="' + (isP ? "true" : "false") + '">조각순</button>'
      + '<button type="button" class="c5e-sg' + (isP ? "" : " on") + '" data-hx="eff" data-v="M" role="tab" aria-selected="' + (isP ? "false" : "true") + '">기운순</button>'
      + '</div>';
  }
  var SIX_TC = { M: "마스터리", S: "스킬", R: "강화", G: "공용", X: "헥사스탯" };
  function sixthInner(B, X, sc, segHtml) {
    sc = (sc === "job") ? "job" : "hero";
    X = X || {};
    var st = hxState(sc);
    if (!X.orders) return '<div class="c5d-note c5d-sixnone">이 직업의 6차 강화 순서 데이터를 불러오지 못했어요.</div>';
    var steps = hxSteps(X, st), costs = hxCosts(X, steps, st.start, B);
    var h = '<div class="c5d-lab"><span class="c5d-li">🔥</span>지금 강화해야 할 6차 코어'
      + sixEffSeg(st) + '</div>'
      + '<div class="c5d-sixs">';
    if (segHtml) h = h.replace(sixEffSeg(st), segHtml);
    var i, picks = 0, myAny = myLvKey(B) ? Object.keys(myCoreMap(B)).length > 0 : false;
    var seenCore = {};                                      /* 같은 코어가 여러 단계로 반복되지 않게 */
    /* 42차 — «내 스펙 구간만 보기»로 단계가 6개가 안 되면, 구간 밖(흐림) 단계에서 채워
       6순위를 비우지 않는다(예전에는 2개만 남아 카드가 비어 보였어요)
       v190 — 고정 흐림(dim) 제거로 구간 밖 단계도 그대로 순서대로 채워요 */
    function pickStep(i2) {
      var s2 = steps[i2], core2 = hxCore(X, s2.c), c2 = costs[i2];
      if (c2.done || c2.from === s2.lv) return;
      var my2 = myCoreLv(B, core2.n);
      if (my2 != null && my2 >= s2.lv) return;
      var ck2 = normSkill(core2.n) || String(s2.c);
      if (seenCore[ck2]) return;
      seenCore[ck2] = 1;
      var my = my2, core = core2, c = c2, s = s2;
      var u = hxIcon(B, core), nm = coreLabel(String(core.n || ""));
      var foot = c.has
        ? "조각 <b>" + comma(c.piece) + "</b>" + (c.sole ? " · 기운 <b>" + comma(c.sole) + "</b>" : "")
        : (SIX_TC[core.t] || "코어");
      var lvTxt = (core.t === "X" || /헥사스탯/.test(String(core.n || "")))
        ? (hxInt(c.from) + " → " + s.lv)
        : ((my != null) ? ("내 " + my + " → " + s.lv) : (c.from ? "Lv." + c.from + " → " + s.lv : "→ Lv." + s.lv));
      /* v191 — 카드 전체가 #c5hx-tip 툴팁 트리거(data-hx="six" · data-i=아코디언 단계 idx · tabindex=0 으로 focus 도 표시) */
      h += '<div class="c5d-six' + (picks === 0 ? " now" : "") + '" data-hx="six" data-i="' + i2 + '" data-rank="' + (picks + 1) + '" tabindex="0" role="button" aria-label="' + esc((picks + 1) + "순위 " + nm + " " + lvTxt + " 툴팁") + '">'
        + '<div class="c5d-sixh"><span class="c5d-st ' + (picks === 0 ? "pre" : "none") + '">' + (picks + 1) + '순위</span>'
        + '<span class="c5d-sixlv mono">' + lvTxt + '</span></div>'
        + '<div class="c5d-sixi">' + (u ? '<img class="c5d-ski" src="' + u + '" alt="">'
          : '<span class="c5d-ski c5d-ski-t">' + esc(nm.slice(0, 1)) + '</span>') + '</div>'
        + '<div class="c5d-sixn" title="' + esc(nm) + '">' + esc(nm) + '</div>'
        + '<div class="c5d-sixc">' + foot + '</div>'
        + '</div>';
      picks++;
    }
    /* v185 — 환산주스탯 순서 그대로 1~6순위를 골라요 (흐름 우선순위로 순서를 바꾸지 않아요: 구간 밖 단계도 순서대로) */
    for (i = 0; i < steps.length && picks < 6; i++) pickStep(i);
    if (!picks) h += '<div class="c5d-note c5d-sixnone">지금은 더 강화할 단계가 없어요.</div>';
    h += '</div>'
      + '<div class="c5d-note">· 환산주스탯 기준 <b>' + (st.eff === "P" ? "솔 에르다 조각" : "솔 에르다 기운") + '</b>을 아끼는 1~6순위<br>'
      + (myAny ? '· <b>내 코어 레벨</b>과 비교해 끝낸 단계는 건너뛰고 다음부터<br>'
               : '· 닉네임을 등록하면 내 코어 레벨과 비교해 끝난 단계를 건너뛰어요<br>')
      + '· <b>6차 강화 순서</b>를 펼치면 전체 순서·기준을 바꿔요<br>'
      + '<span style="color:#8b93a6">· 환산주스탯 기반 추천 — 실제 세팅·직업에 따라 오차가 있을 수 있어요</span></div>';
    return h;
  }
  /* v252 — 현황판 코멘트 «6차 코어 1순위»용: 직업 탭 sixthInner 와 완전히 같은 엔진(hxSteps/hxCosts/
     myCoreLv)으로 «조각순(eff P) 고정» 1순위를 고른다. 직업 탭에서 기운순으로 바꿔도 이 값은 그대로예요. */
  function sixTopPick(B, X, sc) {
    if (!X || !X.orders) return null;
    var st0 = hxState(sc === "hero" ? "hero" : "job");
    var st = {}, k;
    for (k in st0) if (Object.prototype.hasOwnProperty.call(st0, k)) st[k] = st0[k];
    st.eff = "P"; st.effSet = true; st.sel = -1;
    var steps = hxSteps(X, st), costs = hxCosts(X, steps, st.start, B);
    var prevOk = MY_JOB_OK; MY_JOB_OK = true;
    try {
      var seen = {}, i;
      for (i = 0; i < steps.length; i++) {
        var s = steps[i], core = hxCore(X, s.c), c = costs[i];
        if (!c || c.done || c.from === s.lv) continue;
        var my = myCoreLv(B, core.n);
        if (my != null && my >= s.lv) continue;
        var ck = normSkill(core.n) || String(s.c);
        if (seen[ck]) continue;
        seen[ck] = 1;
        var isHexa = (core.t === "X" || /헥사스탯/.test(String(core.n || "")));
        var lvTxt = isHexa ? (hxInt(c.from) + " → " + s.lv)
          : ((my != null) ? ("내 " + my + " → " + s.lv) : (c.from ? "Lv." + c.from + " → " + s.lv : "→ Lv." + s.lv));
        return { name: coreLabel(String(core.n || "")), lvTxt: lvTxt, from: hxInt(c.from), to: hxInt(s.lv),
          my: my, piece: hxInt(c.piece), sole: hxInt(c.sole), has: !!c.has, type: core.t, isHexa: isHexa, idx: i, eff: "P" };
      }
    } finally { MY_JOB_OK = prevOk; }
    return null;
  }
  function heroSixthInner(B, H) { return sixthInner(B, (H && H.hexaScouter) || {}, "hero"); }
  function jobSixthInner(B, jobName) {
    /* v188 — 타직업도 환산주스탯 6차 순서(12조합 · cur · tables)로 히어로와 같은 1~6순위 카드를 그려요 */
    var jx = jobHexaX(jobName);
    if (!jx || !jx.orders) return '<div class="c5d-note c5d-sixnone">이 직업의 6차 강화 순서 데이터를 불러오지 못했어요.</div>';
    var seg = sixEffSeg(hxState("job")).replace('class="c5d-sixseg c5e-segwrap"', 'class="c5d-sixseg c5d-sixseg-after c5e-segwrap"');
    return sixthInner(B, jx, "job", seg);
  }
  function heroSixthCard(B, H) {
    return '<div class="c5d-card c5d-hcard" id="c5hx-six">'
      + safe(function () { return heroSixthInner(B, H); }, "") + '</div>';
  }

  /* 링크 스킬 — 사냥 12 · 보스 12 (본섭 세팅 원본 그대로, 챌섭에선 적용 불가) */
  function heroLinkCard(B, H) {
    var L = H.linkSkills || {};
    var groups = [{ k: "hunting", label: "사냥 링크" }, { k: "boss", label: "보스 링크" }];
    var body = '<div class="c5d-lab"><span class="c5d-li">🔗</span>링크 스킬<span class="c5d-cnt">사냥용 12 · 보스용 12</span></div>';
    for (var i = 0; i < groups.length; i++) {
      var grp = L[groups[i].k];
      if (!grp) continue;
      var items = grp.items || [];
      body += '<div class="c5d-lk"><div class="c5d-lkh"><b>' + esc(grp.label || groups[i].label) + '</b>'
        + '<span class="c5d-lkn">' + items.length + '/' + items.length + '</span></div><div class="c5d-chipw">';
      for (var j = 0; j < items.length; j++) {
        body += '<span class="c5d-lchip">' + skIcon(B, items[j].name) + '<b>' + esc(items[j].name) + '</b>'
          + '<em>' + esc(items[j].job) + '</em></span>';
      }
      body += '</div></div>';
    }
    if ((L.notes || []).length) {
      body += '<ul class="c5d-ul">';
      for (var k = 0; k < L.notes.length; k++) body += '<li>' + esc(L.notes[k]) + '</li>';
      body += '</ul>';
    }
    return '<div class="c5d-card c5d-hcard">' + body + '</div>';
  }

  /* 스킬 시퀀스 — 극딜은 위 「히어로 극딜 순서」 카드가 맡고, 여기는 유틸 시퀀스만 */
  function heroSeqCard(B, H) {
    var S = H.skillSequence || {};
    var presets = [];
    for (var pi = 0; pi < (S.presets || []).length; pi++) {
      if ((S.presets[pi] || {}).key !== "burst") presets.push(S.presets[pi]);
    }
    var body = '<div class="c5d-lab"><span class="c5d-li">🛡️</span>생존 · 방어 스킬 순서'
      + '<span class="c5d-cnt">' + presets.length + '가지 · 보스 패턴 대처용</span></div>'
      + '<div class="c5d-note">즉사기·위험 패턴을 버틸 때 쓰는 <b>실드·무적기·상태이상 방어</b> 순서예요</div>';
    if (S.basis) body += '<div class="c5d-note">' + esc(S.basis) + '</div>';
    for (var i = 0; i < presets.length; i++) {
      var p = presets[i];
      var flow = "";
      for (var j = 0; j < (p.steps || []).length; j++) {
        flow += '<span class="c5d-fc">' + skIcon(B, p.steps[j]) + '<b>' + esc(p.steps[j]) + '</b></span>';
      }
      body += '<div class="c5d-seq"><div class="c5d-seqh"><b>' + esc(p.label) + '</b><span>' + (p.steps || []).length + '단계</span></div>'
        + '<div class="c5d-flow">' + flow + '</div></div>';
    }
    if ((S.notes || []).length) {
      body += '<ul class="c5d-ul">';
      for (var k = 0; k < S.notes.length; k++) body += '<li>' + esc(S.notes[k]) + '</li>';
      body += '</ul>';
    }
    return '<div class="c5d-card c5d-hcard">' + body + '</div>';
  }

  /* ── 히어로 극딜 순서 (2026-12) — 극딜 시퀀스 → 6분 오리진 → 2분·1분 ─────────
     2026-12-16 추가. 아이콘은 c5_skill_icons.js(C5_SKILL_ICON) 의 data URI,
     번들이 모르는 스킬(에픽 어드벤처 등)은 글자 타일로 깔끔하게 대체해요. */
  var BURST_GROUPS = [
    { label: "극딜 시퀀스 (묶는 버프)", cnt: "1키로 한 번에", steps: [
      { t: "에픽 어드벤처" },
      { t: "메이플월드 여신의 축복" },
      { t: "소드 오브 버닝 소울" },
      { t: "발할라 VI" },
      { t: "소울 컨트랙트" },
      { t: "리스트레인트 링", tag: "보유 시" },
      { t: "콤보 인스팅트" }
    ] },
    { label: "6분 오리진 극딜", cnt: "오리진과 함께", steps: [
      { t: "소드 일루전" },
      { t: "극딜 시퀀스", k: "", tag: "재발동" },
      { t: "레이지 업라이징 VI" },
      { t: "레이지 익스플로젼" },
      { t: "스피릿 칼리버", tag: "오리진" },
      { t: "에르다 노바", tag: "연장 바인드" },
      { t: "레이지 업라이징 VI" },
      { t: "레이징 블로우 VI" }
    ] },
    { label: "2분 일반 극딜", cnt: "오리진 빼고", steps: [
      { t: "소드 일루전" },
      { t: "극딜 시퀀스", k: "", tag: "재발동" },
      { t: "레이지 업라이징 VI" },
      { t: "레이지 익스플로젼" },
      { t: "레이지 업라이징 VI" },
      { t: "레이징 블로우 VI" }
    ] },
    { label: "1분 극딜", cnt: "쿨 사이 채우기", steps: [
      { t: "소울 컨트랙트" },
      { t: "레이지 익스플로젼" }
    ] }
  ];

  /* ── 시퀀스(극딜) 아이콘 — 36차
     사용자 지시(사진 참고): 메이플 인게임 「스킬 시퀀스」 슬롯처럼
       둥근 분홍/마젠타 그라데이션 사각형 + 짙은 테두리 + 위쪽 광택 하이라이트 위에
       흰색 굵은 글씨로 「극딜」을 올린 아이콘. 다른 스킬 이미지와 같은 .c5d-ski 크기로 그려요.
     · 색은 분홍 계열만(#f9a8d4 · #ec4899 · #be185d · #4c0519) — 주황 없음
     · data URI 로 넣어 외부 네트워크 없이 뜬다(미니앱은 외부 호스트를 못 부러요) */
  var SEQ_SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">'
    + '<defs><linearGradient id="sg" x1="0" y1="0" x2="0.3" y2="1">'
    + '<stop offset="0" stop-color="#f472b6"/>'
    + '<stop offset="0.4" stop-color="#ec4899"/>'
    + '<stop offset="1" stop-color="#be185d"/>'
    + '</linearGradient></defs>'
    + '<rect x="0.9" y="0.9" width="30.2" height="30.2" rx="7.5" fill="url(#sg)"'
    + ' stroke="#4c0519" stroke-width="1.8"/>'
    + '<rect x="3" y="2.6" width="26" height="5.6" rx="2.8" fill="#ffffff" opacity="0.16"/>'
    + '<text x="16" y="21.4" text-anchor="middle" fill="#ffffff"'
    + ' font-family="Apple SD Gothic Neo, Malgun Gothic, Noto Sans KR, sans-serif"'
    + ' font-size="13.4" font-weight="800" letter-spacing="-0.9">극딜</text>'
    + '</svg>';
  var SEQ_ICON = "data:image/svg+xml," + encodeURIComponent(SEQ_SVG);

  function seqIcon(label, cls) {
    return '<img class="c5d-ski' + (cls ? " " + cls : "") + '" src="' + SEQ_ICON + '" alt=""'
      + ' loading="lazy" title="' + esc(label || "극딜 시퀀스") + '">';
  }

  function burstChip(B, s) {
    /* 스킬명이 아닌 「극딜 시퀀스」 같은 제목 타일은 시퀀스 SVG 아이콘으로 (36차) */
    var ic = (s.k === "")
      ? seqIcon(s.t)
      : skIcon(B, s.k || s.t);
    return '<span class="c5d-fc">' + ic + '<b>' + esc(s.t) + '</b>'
      + (s.tag ? '<i class="c5d-ftag">' + esc(s.tag) + '</i>' : '') + '</span>';
  }

  function heroBurstCard(B) {
    /* v154 — 히어로 탭도 48직업과 같은 데이터(c5_jobs_data.js "히어로".cycles)로 그려요.
       (예전 BURST_GROUPS 하드코딩은 메이플의 정석 챌린저스 월드 사이클로 교체) */
    var jd = (root.C5_JOBS_DATA && root.C5_JOBS_DATA["히어로"]) || null;
    if (jd && jd.cycles) return burstCycleCard(B, jd, false, []);
    var body = '<div class="c5d-lab"><span class="c5d-li">⚔️</span>히어로 극딜 순서<span class="c5d-cnt">정리 중</span></div>'
      + '<div class="c5d-note">히어로 극딜·평딜 사이클 데이터를 불러오지 못했어요.</div>';
    return '<div class="c5d-card c5d-hcard">' + body + '</div>';
  }

  function heroSources(B, H) {
    var src = H.sources || [];
    if (!src.length) return "";
    var h = '<div class="c5d-srcs">출처 ';
    for (var i = 0; i < src.length; i++) {
      h += (i ? ' · ' : '') + '<a href="' + esc(src[i].url) + '" target="_blank" rel="noopener noreferrer">' + esc(src[i].title || src[i].id) + '</a>';
    }
    return h + '</div>';
  }

  /* ── 10. 스타일 (검빨 다크 · 주황색 없음) ─────────────────────────────── */
  var CSS = [
    /* 기본 */
    ".c5d{color:#e9ebf2;font-size:14px;line-height:1.45;min-width:0;max-width:100%;overflow-x:clip;",
    "--r:#ef4444;--r2:#dc2626;--r3:#7f1d1d;--rs:#fda4af;--tx:#e9ebf2;--dim:#98a0b3;--dim2:#6b7385;",
    "--card:#161616;--card2:#121212;--line:#292929;--line2:#333333;--ok:#22c55e}",
    ".c5d *{box-sizing:border-box}",
    ".c5d .mono{font-family:'JetBrains Mono',ui-monospace,Menlo,monospace;font-variant-numeric:tabular-nums}",

    /* 섹션 */
    ".c5d-sec{margin-top:18px;min-width:0}",
    ".c5d-sec-first{margin-top:0}",
    ".c5d-sec-h{display:flex;align-items:baseline;gap:7px;margin:0 2px 8px;flex-wrap:wrap;min-width:0}",
    ".c5d-si{font-size:14px;line-height:1}",
    ".c5d-sec-h h3{margin:0;font-size:13.5px;font-weight:800;letter-spacing:-.02em}",
    ".c5d-ss{font-size:10.5px;color:var(--dim2)}",
    ".c5d-sr{margin-left:auto}",
    ".c5d-qc{font-family:'JetBrains Mono',monospace;font-size:10px;color:var(--dim2);white-space:nowrap}",
    ".c5d-qc b{color:#4ade80}",
    ".c5d-card{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:12px;",
    "box-shadow:inset 0 1px 0 rgba(255,255,255,.02);min-width:0;width:100%;max-width:100%;",
    "box-sizing:border-box;overflow-wrap:break-word;word-break:keep-all}",
    ".c5d-card+.c5d-card,.c5d-hcard+.c5d-hcard{margin-top:12px}",
    /* 41차 — 스탯 칩 줄과 바로 아래 카드가 맞붙어 보이던 것: 카드 사이 간격(12px)과 같게 */
    ".c5d-sec>.c5d-chipw{margin-bottom:12px}",
    ".c5d-sec>.c5d-hcard{margin-top:12px}",
    ".c5d-sec>.c5d-chipw+.c5d-card{margin-top:12px}",

    /* 캐릭터 카드 */
    ".c5d-charcard{padding:12px 12px 10px}",
    ".c5d-who{display:grid;grid-template-columns:132px minmax(0,1fr);gap:12px;align-items:start}",
    ".c5d-ava{width:132px;height:132px;border-radius:12px;border:1px solid var(--line2);overflow:hidden;",
    "background:radial-gradient(120% 90% at 50% 20%,#181818,#0a0a0c 70%);display:flex;align-items:center;",
    "justify-content:center;position:relative;flex:none}",
    /* 40차 추가 지시 — 아바타는 모바일·데스크톱 모두 «정확히 중앙» 정렬
       (예전 object-position·transform-origin 52% 는 세로 2% 치우침 + 크기별 오차) */
    /* v160 — 7×6 장비창 기본 화면 · 「착용 장비」/「장비 닫기」 토글 버튼 제거 · IMG_4814 컴팩트 프로필(검버 다크 + 은은한 레드 포인트) */
    ".c5d-avaCol{display:flex;flex-direction:column;gap:6px;width:132px;flex:none;min-width:0}",
    ".c5d-eqview{min-width:0}",
    ".c5d-eqprof{display:grid;grid-template-columns:auto minmax(0,1fr);column-gap:10px;align-items:end;margin-bottom:10px;padding-bottom:18px;border-bottom:1px solid rgba(255,255,255,.06);min-width:0}",   /* v165 — 우측 2×2 칩을 배지가 아닌 뢰잔·히어로/Lv.276 블록에 세로 중앙 정렬(하단 -7.9px 내림) · 환산 줄 아래 여백 10px → 18px */
    ".c5d-eqp-l{display:flex;flex-direction:column;align-items:flex-start;gap:8px;min-width:0}",   /* v162 — 줄 사이 상하 간격 5px → 8px (뢰잔 위아래 자간 확대) */
    ".c5d-eqp-top{display:inline-flex;align-items:center;gap:4px;min-width:0;max-width:100%}",   /* v164 — 1줄: [서버@길드] 배지만 */
    ".c5d-eqp-badge{flex:none;display:inline-flex;align-items:center;gap:2px;max-width:100%;font-size:9.5px;font-weight:800;line-height:1.1;letter-spacing:-.01em;color:#ffb0a6;background:rgba(239,68,68,.12);border:1px solid rgba(239,68,68,.32);border-radius:99px;padding:3px 6px 3px 4px;white-space:nowrap;box-sizing:border-box}",   /* v164 — 배지 폰트 8px → 9.5px (우측 알약 칩 환산·헥사와 같은 크기) */
    ".c5d-eqp-ico{width:11px;height:11px;display:block;flex:none;object-fit:contain}",
    ".c5d-eqp-main{display:inline-flex;align-items:center;gap:6px;min-width:0;max-width:100%}",   /* v164 — 2줄: 왼쪽 뢰잔(20px) · 오른쪽 2줄 스택(히어로 / Lv.276 (47.79%)) */
    ".c5d-eqp-side{flex:none;display:inline-flex;flex-direction:column;align-items:flex-start;gap:3px;min-width:0}",   /* v164 — 히어로 위 · 레벨+퍼센트 아래 스택 */
    ".c5d-eqp-job{flex:0 1 auto;min-width:0;max-width:100%;font-size:9.5px;font-weight:800;line-height:1;letter-spacing:-.01em;color:#a8b0c0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".c5d-eqp-name{flex:0 1 auto;min-width:0;max-width:100%;font-size:20px;font-weight:900;letter-spacing:-.03em;line-height:1.05;color:#f8fafc;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",   /* v162 — 뢰잔 18px → 20px (+2px) */
    ".c5d-eqp-lvline{display:inline-flex;align-items:baseline;gap:3px;min-width:0;max-width:100%;white-space:nowrap}",   /* v164 — 레벨 옆에 (47.79%) · 절대 2줄로 깨지지 않게 nowrap */
    ".c5d-eqp-lv{flex:none;font-size:10px;font-weight:800;letter-spacing:-.02em;line-height:1;color:#c3cbd9;white-space:nowrap}",   /* v164 — 11px → 10px (뢰잔 옆 127px 폭에 들어가게) */
    ".c5d-eqp-exp{flex:none;font-size:9.5px;font-weight:700;letter-spacing:-.02em;line-height:1;color:#9aa3b5;white-space:nowrap}",   /* v164 — 10.5px → 9.5px */
    ".c5d-eqp-chips{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:3px;min-width:0;width:203px;max-width:100%;margin-left:auto;justify-self:end;align-self:end;margin-bottom:-7.9px}",   /* v165 — 뢰잔 블록(c5d-eqp-main) 세로 중앙에 맞춤: 하단 정렬 후 (칩 38.8 − 본문 23)÷2 = 7.9px 내려 1행=히어로·뢰잔 / 2행=Lv.276 줄에 맞춤 */   /* v161 — 칩 1개 100px 고정(2×100+gap 3) · 우측 정렬 · 좁은 화면은 max-width:100% 로 비례 축소 */
    ".c5d-eqp-chip{display:inline-flex;align-items:center;justify-content:center;gap:3px;width:100%;padding:2px 5px;font-size:9.5px;font-weight:600;line-height:1.25;letter-spacing:-.025em;color:#ffc2c2;background:rgba(239,68,68,.13);border:1px solid rgba(239,68,68,.32);border-radius:99px;white-space:nowrap;box-sizing:border-box;overflow:hidden;text-overflow:ellipsis}",
    ".c5d-eqp-chip b{font-weight:800;color:#ffe1e1;font-variant-numeric:tabular-nums}",
    ".c5d-eqp-est{flex:none;font-style:normal;font-weight:600;font-size:8.5px;line-height:1;letter-spacing:-.02em;color:#ffb4b4}",
    ".c5d-eqp-toprow{grid-column:1/-1;display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0}",   /* v240 — 1줄 전체 폭: 왼쪽 [서버@길드] 배지 · 오른쪽 끝 ✕ */
    /* v158 — 인게임 7×6 EQUIPMENT INVENTORY (남색 없이 블랙/다크 차콜 그라데이션) */
    ".c5d-eqbox{border-radius:12px;border:1px solid #27272a;background:linear-gradient(180deg,#161618 0%,#101012 58%,#0b0b0c 100%);padding:7px 6px 8px;min-width:0}",
    ".c5d-eqbox-h{display:flex;align-items:center;gap:5px;margin:0 2px 5px;font-size:8.5px;font-weight:900;letter-spacing:.06em;color:#f87171;line-height:1}",   /* v164 — EQUIPMENT INVENTORY 라벨 초록(#a3c76d) → 검버 레드(#f87171) */
    ".c5d-eq7{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;width:100%;min-width:0}",
    ".c5d-eqslot{position:relative;aspect-ratio:1/1;min-width:0;min-height:0;display:flex;align-items:center;justify-content:center;padding:0;",
    "border-radius:7px;background:#1c1c1f;border:1.5px solid #2e2e31;overflow:hidden;cursor:pointer;-webkit-tap-highlight-color:transparent}",
    ".c5d-eqslot:active{filter:brightness(1.25)}",
    ".c5d-eqempty{border-style:dashed;border-color:#232325;background:#0c0c0e;cursor:default}",
    ".c5d-eqempty:active{filter:none}",
    ".c5d-eqslot img{width:62.7%;height:62.7%;object-fit:contain;display:block;image-rendering:pixelated;pointer-events:none}",   /* v164 — 슬롯 블록(44px) 그대로, 장비 아이콘만 69.7% → 62.7% (×0.9, 10% 추가 축소) */
    ".c5d-eqslot.g-leg{border-color:#22c55e;background:radial-gradient(110% 90% at 50% 40%,#12301d,#0d0d0e 78%)}",
    ".c5d-eqslot.g-uniq{border-color:#eab308;background:radial-gradient(110% 90% at 50% 40%,#2c2610,#0d0d0e 78%)}",
    ".c5d-eqslot.g-epic{border-color:#a855f7;background:radial-gradient(110% 90% at 50% 40%,#221430,#0d0d0e 78%)}",
    ".c5d-eqslot.g-rare{border-color:#3b82f6;background:radial-gradient(110% 90% at 50% 40%,#101c34,#0d0d0e 78%)}",
    ".c5d-eqcorner{position:absolute;left:2px;top:2px;max-width:calc(100% - 4px);font-size:8px;font-weight:900;line-height:1;padding:2px 3px;border-radius:4px;",
    "background:rgba(8,8,10,.82);color:#fde68a;letter-spacing:-.02em;pointer-events:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".c5d-eqcorner.lv{color:#fca5a5}",
    /* v158 — SKILLRING(예비 특수 반지) 2열 6행 칸 라벨 */
    ".c5d-eqskl{position:absolute;left:0;right:0;bottom:0;text-align:center;font-style:normal;font-size:6px;font-weight:900;letter-spacing:.03em;line-height:1.55;color:#cfe3ff;background:rgba(8,8,10,.84);border-top:1px solid rgba(125,211,252,.32);pointer-events:none;white-space:nowrap;overflow:hidden;z-index:1}",
    /* v215 — 예비 특수 반지(스킬링)가 없는 프리셋: SKILLRING 라벨·점선 박스 없이 완전히 빈 자리(자리·정렬은 유지) */
    ".c5d-eqsklblank{border-color:transparent;background:transparent;opacity:0;pointer-events:none}",
    ".c5d-eqsklblank:active{filter:none}",
    /* v158 — 가운데 3×4 캐릭터 박스(인게임 비율 확대 scale(2) · 몸통(밀도) 중심 정렬 · 블랙/다크 차콜 그라데이션) */
    ".c5d-eqava{position:relative;min-width:0;min-height:0;border-radius:9px;overflow:hidden;border:1px solid #2b2b2e;",
    "background:linear-gradient(180deg,#27272b 0%,#1c1c20 38%,#2e2e2e 68%,#1e1e21 100%)}",
    /* v252 — 하단 「보스(P2) ⌄」 배지 높이(24px)를 비워 상단 테두리~배지 상단 사이 정중앙에 캐릭터가 오게 (top 4 · bottom 28 → 중심 −12px = 24÷2) */
    ".c5d-eqavain{position:absolute;left:0;right:0;top:4px;bottom:28px;display:flex;align-items:center;justify-content:center;overflow:hidden}",
    ".c5d-eqavain img{position:absolute;left:50%;top:50%;width:100%;height:100%;object-fit:contain;object-position:center center;display:block;image-rendering:pixelated;transform:translate(-50%,-50%) scale(2);transform-origin:center center}",
    ".c5d-eqavabadge{position:absolute;left:50%;bottom:5px;transform:translateX(-50%);max-width:calc(100% - 8px);display:inline-flex;align-items:center;gap:3px;font:inherit;font-size:11px;font-weight:700;line-height:1;letter-spacing:-.01em;color:#e6e8ee;background:rgba(16,17,20,.82);border:1px solid rgba(255,255,255,.16);border-radius:6px;padding:3px 7px 3px 9px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px);cursor:pointer;-webkit-tap-highlight-color:transparent;box-sizing:border-box}",
    ".c5d-eqavabadge:active{background:rgba(34,36,42,.92);border-color:rgba(255,255,255,.28)}",
    "#app .c5d-eqavabadge{min-height:0}",   /* v160 — #app button{min-height:44px} 무시하고 슬림 버튼으로 */
    ".c5d-eqpsw span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}",
    ".c5d-eqpsw svg{width:9px;height:9px;flex:none;display:block;color:#9aa2b2}",
    /* v244 — 캐릭터 이미지 우측 상단 모서리 즐겨찾기 별표 버튼(IMG_5071 둥근 사각 다크 테두리) */
    ".c5d-eqfav{position:absolute;top:4px;right:4px;z-index:3;width:30px;height:30px;padding:0;margin:0;display:inline-flex;align-items:center;justify-content:center;border-radius:9px;background:rgba(16,17,20,.6);border:1px solid rgba(255,255,255,.18);cursor:pointer;-webkit-tap-highlight-color:transparent;box-sizing:border-box;-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px)}",
    "#app .c5d-eqfav{min-height:0}",
    ".c5d-eqfav:active{background:rgba(34,36,42,.85)}",
    ".c5d-eqfav svg{width:19px;height:19px;display:block;overflow:visible;pointer-events:none}",
    ".c5d-eqfav.on{border-color:rgba(239,68,68,.62);background:rgba(36,14,17,.66);box-shadow:0 0 8px rgba(239,68,68,.26)}",
    ".c5d-eqfav.on svg{filter:drop-shadow(0 1px 1.5px rgba(0,0,0,.6)) drop-shadow(0 0 3px rgba(239,68,68,.55))}",
    /* v160 — 프리셋 변경 팝오버(자동 · 프리셋 1~3 · 지금 장착) */
    ".c5d-eqpsov{position:fixed;inset:0;z-index:1325;background:rgba(0,0,0,.78);display:flex;align-items:center;justify-content:center;padding:16px 14px}",
    ".c5d-eqpscard{width:100%;max-width:320px;box-sizing:border-box;border-radius:14px;border:1px solid rgba(255,255,255,.16);background:linear-gradient(180deg,#19191c 0%,#101013 100%);padding:13px 12px 11px;box-shadow:0 18px 44px rgba(0,0,0,.55)}",
    ".c5d-eqps-h{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}",
    ".c5d-eqps-h b{font-size:13px;font-weight:800;color:#f3f5fa;letter-spacing:-.02em}",
    ".c5d-eqps-x{width:30px;height:30px;display:flex;align-items:center;justify-content:center;border:0;border-radius:8px;background:rgba(255,255,255,.06);color:#9ca3af;font-size:12px;cursor:pointer;-webkit-tap-highlight-color:transparent}",
    ".c5d-eqps-list{display:flex;flex-direction:column;gap:6px}",
    ".c5d-eqps-opt{display:flex;flex-direction:column;align-items:flex-start;gap:2px;width:100%;box-sizing:border-box;text-align:left;font:inherit;padding:8px 11px;border-radius:10px;border:1px solid #2c2c30;background:#151517;color:#f3f5fa;cursor:pointer;-webkit-tap-highlight-color:transparent;position:relative;min-height:44px}",
    ".c5d-eqps-opt:active{background:#1e1e22}",
    ".c5d-eqps-opt.on{border-color:rgba(239,68,68,.62);background:linear-gradient(180deg,#2a1114,#1b0d0f)}",
    ".c5d-eqps-nm{font-size:12.5px;font-weight:800;letter-spacing:-.01em}",
    ".c5d-eqps-opt.on .c5d-eqps-nm{color:#ffd0d0}",
    ".c5d-eqps-ds{font-size:10px;font-weight:600;color:#8b93a6}",
    ".c5d-eqps-ck{position:absolute;right:10px;top:50%;transform:translateY(-50%);font-size:12px;font-weight:900;color:#fca5a5}",
    ".c5d-eqps-note{margin-top:8px;font-size:9.5px;line-height:1.45;color:#8b93a6}",
    ".c5d-eqnoic{font-size:14px;font-weight:800;color:#6b7385}",
    /* 2단 — 인게임 장비 툴팁 모달 (다꺼 스펙 & 환산 앱 IMG_4794 스타일) */
    ".c5d-eqtov{position:fixed;inset:0;z-index:1320;background:rgba(0,0,0,.8);display:flex;align-items:center;justify-content:center;padding:16px 14px}",
    /* v158 — 까만 반투명 툴팁 창(뒤 장비창이 은은하게 비침 · backdrop blur) */
    ".c5d-eqtcard{position:relative;width:100%;max-width:308px;max-height:84vh;overflow-y:auto;-webkit-overflow-scrolling:touch;box-sizing:border-box;background:linear-gradient(180deg,rgba(22,24,29,.84) 0%,rgba(12,13,17,.86) 50%,rgba(8,9,12,.88) 100%);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);border:1px solid rgba(255,255,255,.16);border-radius:14px;padding:16px 14px 12px;box-shadow:inset 0 1px 0 rgba(255,255,255,.2),0 16px 40px rgba(0,0,0,.7);color:#f1f5f9}",
    ".c5d-eqt-top{text-align:center;padding-bottom:8px;border-bottom:1px dashed rgba(255,255,255,.18);margin-bottom:8px}",
    ".c5d-eqt-stars{color:#facc15;font-size:12px;letter-spacing:0;line-height:1.5;text-align:center;text-shadow:0 1px 2px rgba(0,0,0,.55)}",   /* v166 — IMG_4824(meaegi 플라즈마 하트 15·5) 밸런스: 한 줄 전용 nowrap 행 · 별 12px · 그룹 간 8px */
    ".c5d-eqt-srow{display:inline-flex;align-items:center;justify-content:center;white-space:nowrap;height:18px}",   /* v166 — 한 줄(최대 15개 = 5·5·5)을 한 덩어리로 고정해 13+5 같은 자동 줄바꿈이 생기지 않아요 */
    ".c5d-eqt-srow .st-on,.c5d-eqt-srow .st-off{display:inline-block;width:12.4px;text-align:center;letter-spacing:0}",   /* v166 — 글꼴이 달라도 별 한 칸 폭 12.4px 로 통일(iOS·데스크톱 같은 간격) */
    ".c5d-eqt-stars .st-on{color:#facc15}",
    ".c5d-eqt-stars .st-off{color:#4b5563}",   /* v166 — IMG_4824 처럼 빈 별은 어두운 회색 윤곽선(#7c8597 → #4b5563) */
    ".c5d-eqt-sg{display:inline-block;width:8px;flex:0 0 8px}",   /* v166 — 5개 묶음 사이 간격 5px → 8px */
    ".c5d-eqt-soul{color:#fef08a;font-size:11.5px;font-weight:700;margin-top:4px}",
    ".c5d-eqt-name{font-size:16px;font-weight:700;line-height:1.3;color:#ffffff;margin-top:2px;word-break:keep-all;text-shadow:0 1px 2px rgba(0,0,0,.5)}",
    ".c5d-eqt-expire{font-size:11px;font-weight:700;line-height:1.45;color:#fde68a;margin-top:4px;word-break:keep-all;text-shadow:0 1px 2px rgba(0,0,0,.45)}",
    ".c5d-eqt-grade{font-size:11.5px;font-weight:500;color:#9ca3af;margin-top:1px}",
    ".c5d-eqt-grade.g-leg{color:#4ade80}.c5d-eqt-grade.g-uniq{color:#facc15}.c5d-eqt-grade.g-epic{color:#c084fc}.c5d-eqt-grade.g-rare{color:#60a5fa}.c5d-eqt-grade.g-normal{color:#9ca3af}",
    ".c5d-eqt-cut{font-size:12px;font-weight:700;color:#fb923c;margin-top:5px;text-align:center;letter-spacing:-.01em}",
    ".c5d-eqt-iconrow{display:flex;align-items:flex-end;gap:10px;margin:2px 0 6px}",
    ".c5d-eqt-ico{position:relative;width:64px;height:64px;flex:0 0 64px;box-sizing:border-box;border-radius:10px;overflow:hidden;background:linear-gradient(145deg,#b8c0cc 0%,#7d8594 52%,#59606e 100%);border:2px solid #8b93a1;box-shadow:inset 0 1px 2px rgba(255,255,255,.6),inset 0 -2px 4px rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;padding:4px}",
    ".c5d-eqt-ico:before{content:'';position:absolute;left:-30%;top:-70%;width:64%;height:240%;background:linear-gradient(90deg,rgba(255,255,255,0),rgba(255,255,255,.30),rgba(255,255,255,0));transform:rotate(24deg);pointer-events:none}",
    ".c5d-eqt-ico.g-leg{border-color:#22c55e;box-shadow:inset 0 1px 2px rgba(255,255,255,.6),inset 0 -2px 4px rgba(0,0,0,.45),0 0 8px rgba(34,197,94,.5)}",
    ".c5d-eqt-ico.g-uniq{border-color:#eab308;box-shadow:inset 0 1px 2px rgba(255,255,255,.6),inset 0 -2px 4px rgba(0,0,0,.45),0 0 8px rgba(234,179,8,.5)}",
    ".c5d-eqt-ico.g-epic{border-color:#a855f7;box-shadow:inset 0 1px 2px rgba(255,255,255,.6),inset 0 -2px 4px rgba(0,0,0,.45),0 0 8px rgba(168,85,247,.5)}",
    ".c5d-eqt-ico.g-rare{border-color:#3b82f6;box-shadow:inset 0 1px 2px rgba(255,255,255,.6),inset 0 -2px 4px rgba(0,0,0,.45),0 0 8px rgba(59,130,246,.45)}",
    ".c5d-eqt-ico.g-normal{border-color:#8b93a1;box-shadow:inset 0 1px 2px rgba(255,255,255,.6),inset 0 -2px 4px rgba(0,0,0,.45)}",
    ".c5d-eqt-ico img{width:50px;height:50px;object-fit:contain;image-rendering:pixelated;position:relative;z-index:1}",
    ".c5d-eqt-ico .c5d-eqnoic{position:relative;z-index:1;color:#282828;font-size:20px;font-weight:900;text-shadow:0 1px 0 rgba(255,255,255,.35)}",
    ".c5d-eqt-pills{display:flex;flex-wrap:wrap;gap:4px;justify-content:flex-end;margin-left:auto;padding-bottom:2px}",
    ".c5d-eqt-pill{display:inline-flex;align-items:center;height:22px;padding:0 9px;border-radius:999px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.16);color:#cbd5e1;font-size:10.5px;font-weight:700;line-height:1;white-space:nowrap}",
    ".c5d-eqt-lv{display:flex;justify-content:space-between;align-items:baseline;font-size:12px;color:#94a3b8;margin:2px 0 0;line-height:1.4}",
    ".c5d-eqt-lv b{color:#f1f5f9;font-weight:700;font-size:12.5px}",
    ".c5d-eqt-dash{border-top:1px dashed rgba(255,255,255,.18);margin:8px 0}",
    ".c5d-eqt-row{display:flex;align-items:baseline;gap:5px;font-size:12px;padding:1.5px 0;line-height:1.45;flex-wrap:wrap}",
    /* v157 — 강화가 붙어 오른 줄은 스탯명·합계 모두 하늘색, 순수 기본 스탯 줄(pb)은 흰색 */
    ".c5d-eqt-row .k{color:#f8fafc;font-weight:600;min-width:34px}",
    ".c5d-eqt-row b{font-weight:700;color:#ffffff}",
    ".c5d-eqt-row.pb .k{color:#f8fafc}",
    ".c5d-eqt-row.pb b{color:#ffffff;font-weight:600}",
    ".c5d-eqt-desc{font-size:12px;color:#f1f5f9;line-height:1.55;word-break:keep-all;overflow-wrap:anywhere}",
    ".c5d-eqt-dline{padding:1px 0}",
    ".c5d-eqt-dgap{height:6px}",
    ".c5d-eqt-row b.plain{color:#ffffff;font-weight:600}",
    ".c5d-eqt-bp{font-style:normal;font-size:11.5px;font-weight:600;margin-left:2px}",
    ".c5d-eqt-bp .b0{color:#f1f5f9}.c5d-eqt-bp .b1{color:#4ade80}.c5d-eqt-bp .b2{color:#a78bfa}.c5d-eqt-bp .b3{color:#facc15}.c5d-eqt-bp .b4{color:#f1f5f9}",
    ".c5d-eqt-scroll{font-size:11.5px;color:#94a3b8;margin-top:5px;line-height:1.45}",
    ".c5d-eqt-hd{display:flex;align-items:center;gap:5px;font-size:12px;font-weight:700;color:#f1f5f9;margin-bottom:4px}",
    ".c5d-eqt-hd.g-leg{color:#4ade80}.c5d-eqt-hd.g-uniq{color:#facc15}.c5d-eqt-hd.g-epic{color:#c084fc}.c5d-eqt-hd.g-rare{color:#60a5fa}",
    ".c5d-eqt-sqd{font-style:normal;width:14px;height:14px;min-width:14px;border-radius:3px;font-size:9.5px;font-weight:900;line-height:14px;padding:0;margin-right:1px;display:inline-flex;align-items:center;justify-content:center;color:#121212;background:#94a3b8}",
    ".c5d-eqt-sqd.L{background:#4ade80}.c5d-eqt-sqd.U{background:#facc15}.c5d-eqt-sqd.E{background:#c084fc}.c5d-eqt-sqd.R{background:#60a5fa}",
    ".c5d-eqt-pot{margin:0}",
    ".c5d-eqt-line{display:flex;align-items:baseline;gap:5px;font-size:12px;color:#f1f5f9;padding:1px 0;line-height:1.45;word-break:keep-all}",
    ".c5d-eqt-bul{display:inline-block;width:5px;height:5px;min-width:5px;border-radius:1px;background:#94a3b8;flex:none;transform:translateY(-1px)}",
    ".c5d-eqt-pot.g-leg .c5d-eqt-bul{background:#4ade80}.c5d-eqt-pot.g-uniq .c5d-eqt-bul{background:#facc15}.c5d-eqt-pot.g-epic .c5d-eqt-bul{background:#c084fc}.c5d-eqt-pot.g-rare .c5d-eqt-bul{background:#60a5fa}",
    /* v249 — 줄별 등급 점 색 (유니크 옵션 줄은 노랑 · 에픽 줄은 보라 등 — 기존 등급 색 토큰 재사용) */
    ".c5d-eqt-line.g-leg .c5d-eqt-bul{background:#4ade80}.c5d-eqt-line.g-uniq .c5d-eqt-bul{background:#facc15}.c5d-eqt-line.g-epic .c5d-eqt-bul{background:#c084fc}.c5d-eqt-line.g-rare .c5d-eqt-bul{background:#60a5fa}.c5d-eqt-line.g-normal .c5d-eqt-bul{background:#94a3b8}",
    ".c5d-eqt-soulline{font-size:11.5px;color:#ccff00;font-weight:700}",
    ".c5d-eqt-foot{display:flex;justify-content:center;margin-top:10px}",
    ".c5d-eqt-closebtn{font:inherit;font-size:11.5px;font-weight:700;color:#d4d4d8;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.18);border-radius:99px;padding:6px 16px;cursor:pointer;-webkit-tap-highlight-color:transparent}",
    ".c5d-eqt-closebtn:active{background:rgba(255,255,255,.14);color:#fff}",
    "@media (min-width:720px){.c5d-avaCol{width:152px}}",
    ".c5d-ava img{position:absolute;left:50%;top:50%;width:100%;height:100%;object-fit:contain;",
    "object-position:center center;display:block;image-rendering:pixelated;",
    "transform:translate(-50%,-50%) scale(1.85);transform-origin:center center}",
    ".c5d-sil{width:86%;height:86%;opacity:.9}",
    ".c5d-empty-ava{background:radial-gradient(120% 90% at 50% 18%,#181818,#090a0d 72%)}",
    ".c5d-ava-tag{position:absolute;left:0;right:0;bottom:0;text-align:center;font-size:8.5px;font-weight:700;",
    "letter-spacing:.02em;color:#8b93a6;background:rgba(10,10,12,.72);border-top:1px solid #252525;padding:3px 0}",
    "@media (min-width:720px){.c5d-who{grid-template-columns:152px minmax(0,1fr)}.c5d-ava{width:152px;height:152px}}",
    ".c5d-whoB{min-width:0}",
    ".c5d-wname{font-size:15px;font-weight:800;letter-spacing:-.02em;display:flex;align-items:center;gap:6px;flex-wrap:wrap}",
    ".c5d-pill{font-size:9px;font-weight:700;color:#c2c9d8;background:#1c1c1c;border:1px solid #333333;",
    "border-radius:99px;padding:2px 6px;letter-spacing:0}",
    ".c5d-wmeta{font-size:11px;color:var(--dim);margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    ".c5d-wrow,.c5d-slots{display:flex;flex-wrap:wrap;gap:5px;margin-top:7px}",
    ".c5d-lv{font-size:11.5px;font-weight:800;color:#ffc2c2;padding:3px 7px;border-radius:6px;",
    "background:rgba(239,68,68,.13);border:1px solid rgba(239,68,68,.32)}",
    ".c5d-cp{font-size:10.5px;color:#c3ccdd;padding:3px 7px;border-radius:6px;background:#141414;border:1px solid var(--line)}",
    ".c5d-cp b{color:#eef1f7;font-weight:700}",
    ".c5d-cp i{font-style:normal;color:var(--dim2);font-size:9px;margin-left:3px}",
    ".c5d-ps{font-size:10.5px;font-weight:700;color:#ffd0d0;padding:3px 7px;border-radius:6px;",
    "background:linear-gradient(180deg,#2a1113,#1b0d0f);border:1px solid #7f1d1d}",
    ".c5d-ps-off{color:#9aa2b4;background:#171717;border:1px solid #343434}",
    ".c5d-ps-job{color:#ffd28a;background:#241a10;border:1px solid rgba(251,191,36,.42)}",
    ".c5d-ps-job b{color:#ffe0b2;font-weight:800}",
    ".c5d-jobre{min-height:22px;padding:1px 6px;margin-left:2px;border-radius:6px;border:1px solid rgba(251,191,36,.45);",
    "background:#241a10;color:#ffe0b2;font-family:inherit;font-size:9.5px;font-weight:800;cursor:pointer}",
    ".c5d-slot{display:flex;flex-direction:column;gap:1px;flex:1 1 0;min-width:0;padding:6px 8px;border-radius:8px;",
    "border:1px dashed #383838;background:#111111}",
    ".c5d-slot i{font-style:normal;font-size:8.5px;color:var(--dim2)}",
    ".c5d-slot b{font-family:'JetBrains Mono',monospace;font-size:12px;color:#5f6779;font-weight:700}",
    ".c5d-de-b{font-size:11px;color:var(--dim);margin-top:8px;line-height:1.5}",
    ".c5d-de-b b{color:#dfe4ee}",
    ".c5d-hint{margin-top:9px;padding-top:8px;border-top:1px solid rgba(255,255,255,.05);font-size:10px;color:var(--dim2);line-height:1.5}",
    ".c5d-hint b{color:#dfe4ee}",
    ".c5d-snote{margin-top:9px;font-size:9.5px;color:var(--dim2);line-height:1.5}",
    ".c5d-snote b{color:#cfd4e0}",
    ".c5d-snote-off{padding:7px 9px;border-radius:8px;background:#141414;border:1px solid #2f2f2f;color:#a7aebf}",
    /* 티어 수동 보정 · 점수 직접 입력 (#82512·#82522·#82533) */
    ".c5d-tiers-h{margin-top:6px;font-size:9.5px;color:#aab2c5;line-height:1.5;text-align:center}",
    ".c5d-tiers-h b{color:#e6e9f2}",
    /* 52차 (v131 P1) — 일반 월드 «미참여 — 티어/점수 해당 없음» 배지 */
    ".c5d-tiers-st{display:inline-block;margin:0 4px;padding:1px 7px;border-radius:99px;background:rgba(255,255,255,.05);",
    "border:1px solid #343434;color:#c3cad8;font-size:9px;font-weight:800;white-space:nowrap}",
    /* v240 — 캐릭터 카드 우측 상단 «등록 취소» ✕ (예전 카드 아래 .c5d-unregrow 줄은 제거)
       v242 — ✕ 를 카드 모서리 쪽으로 더 붙여요(사용자: 「x자위치 모서리쪽으로붙혀」) · position:relative + top/right:-6px 로
       카드 패딩(12px) 안쪽에서 6px 더 밖으로 — 카드 테두리에서 7px(원래 13px) · 레이아웃 높이(24px)는 그대로라
       2×2 칩·배지와 겹치지 않아요 */
    "#app .c5d-unregx{flex:none;width:24px;height:24px;min-width:0;min-height:0;padding:0;box-sizing:border-box;position:relative;top:-6px;right:-6px;display:flex;align-items:center;justify-content:center;",
    "font:inherit;font-size:13px;line-height:1;color:#7e8698;background:transparent;border:0;border-radius:6px;cursor:pointer;-webkit-tap-highlight-color:transparent}",
    "#app .c5d-unregx:active{background:rgba(255,255,255,.08);color:#c3cad8}",
    ".c5d-tiers-off{opacity:.85}",
    /* 56차 (v137 P1) — 카드 단위 출처 배지(수동·API·혼합) */
    ".c5d-src{font-size:8.5px;font-weight:800;letter-spacing:-.01em;border-radius:99px;padding:2px 6px;",
    "white-space:nowrap;margin-left:4px;border:1px solid #353535;background:#1a1a1a;color:#aab2c5}",
    ".c5d-src.api{color:#bfd4ff;border-color:rgba(96,165,250,.45);background:rgba(96,165,250,.12)}",
    ".c5d-src.man{color:#ffd0d0;border-color:rgba(239,68,68,.45);background:rgba(239,68,68,.12)}",
    ".c5d-src.mix{color:#fde68a;border-color:rgba(250,204,21,.45);background:rgba(250,204,21,.12)}",
    /* 57차 (v137) — 0차 스킬(챌린저스 버프) 감지 티어 배지 */
    ".c5d-skilltag{font-size:8.5px;font-weight:800;letter-spacing:-.01em;border-radius:99px;padding:2px 6px;",
    "white-space:nowrap;margin-left:4px;border:1px solid rgba(167,139,250,.45);background:rgba(167,139,250,.14);color:#ddd6fe}",
    ".c5d-skilltag.up{border-color:rgba(56,189,248,.5);background:rgba(56,189,248,.14);color:#bae6fd}",
    ".c5d-man{display:flex;align-items:center;gap:5px;margin-top:8px;padding-top:8px;",
    "border-top:1px solid rgba(255,255,255,.06);min-width:0;flex-wrap:wrap}",
    ".c5d-man .lb{font-size:9px;font-weight:800;color:#8b93a6;white-space:nowrap}",
    ".c5d-manin{flex:1 1 90px;min-width:0;font:inherit;font-size:11.5px;font-weight:700;color:#eef1f7;",
    "background:#111111;border:1px solid #2f2f2f;border-radius:7px;padding:5px 8px;",
    "font-variant-numeric:tabular-nums;-webkit-appearance:none;appearance:none}",
    ".c5d-manin:focus{outline:none;border-color:#7f1d1d}",
    ".c5d-manbtn{font:inherit;font-size:9.5px;font-weight:800;color:#052b1a;padding:5px 9px;border-radius:7px;",
    "border:1px solid transparent;background:linear-gradient(180deg,#4ade80,#16a34a);cursor:pointer;white-space:nowrap}",
    ".c5d-manbtn.auto{color:#c8cfdd;background:#1a1a1a;border-color:#2f2f2f}",
    ".c5d-mannt{margin-top:5px;font-size:8.5px;color:#6b7385;line-height:1.5}",
    ".c5d-mannt b{color:#dfe4ee}",
    ".c5d-mannt b.now{color:#86efac}",
    ".c5d-mannt i{font-style:normal;color:#5c6478}",
    /* 63차 (v148) — 티어 사다리 아래 «⚔️ 클리어 보스 입력» 버튼 (아이템 탭 ✨ 추천받기와 같은 검버 배너 톤) */
    ".c5d-bossin{display:flex;align-items:center;gap:7px;margin-top:10px;padding-top:10px;border-top:1px solid rgba(255,255,255,.06);min-width:0}",
    ".c5d-bossin-btn{flex:1 1 auto;min-width:0;font:inherit;font-size:13px;font-weight:800;color:#ffe1e1;padding:10px 14px;border-radius:9px;",
    "border:1px solid #ef4444;background:linear-gradient(180deg,#3a1418,#221013);cursor:pointer;letter-spacing:-.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".c5d-bossin-btn:active{background:linear-gradient(180deg,#4a181d,#2a1418)}",
    ".c5d-bossin-clr{flex:0 0 auto;font:inherit;font-size:10.5px;font-weight:800;color:#c8cfdd;padding:6px 10px;border-radius:8px;border:1px solid #2f2f2f;",
    "background:#1a1a1a;cursor:pointer;white-space:nowrap}",
    ".c5d-bossin-sum{margin-top:6px;font-size:10.5px;color:#aab2c5;line-height:1.5;text-align:center}",
    ".c5d-bossin-sum b{color:#ffd7d7}",
    ".c5d-bossin-note{margin-top:2px;font-size:10px;color:#7e8699;line-height:1.5;text-align:center}",

    /* 티어 뱃지 줄 — 항상 1줄 칼정렬 */
    ".c5d-tiers{display:flex;gap:1px;justify-content:space-between;margin-top:10px;padding-top:10px;",
    "border-top:1px solid rgba(255,255,255,.05);min-width:0;align-items:flex-start}",
    ".c5d-tb{flex:1 1 0;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:3px;padding:2px 0;border-radius:7px}",
    ".c5d-tb img{width:28px;max-width:100%;height:28px;object-fit:contain;object-position:center;display:block;margin:0 auto;",
    "opacity:.45;filter:grayscale(1) brightness(1.05)}",
    "@media(min-width:640px){.c5d-tb img{width:34px;height:34px}}",
    ".c5d-tb.on img{opacity:1;filter:none}",
    ".c5d-tb.next img{opacity:.52;filter:grayscale(1) brightness(1.08)}",
    ".c5d-tb.cur img{opacity:1;filter:drop-shadow(0 0 7px rgba(239,68,68,.6))}",
    ".c5d-tb em{font-style:normal;font-size:8.5px;line-height:1.15;letter-spacing:-.05em;color:#c2c9d9;max-width:100%;",
    "overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:center}",
    ".c5d-tb.on em,.c5d-tb.next em{color:#d5dbe8}",
    ".c5d-tb.cur em{color:#ffc2c2;font-weight:800}",
    ".c5d-tno{font-size:8px;color:var(--dim2)}",

    /* 체크 집계 */
    ".c5d-progcard{padding:6px 12px 10px}",
    ".c5d-prog .c5d-progcard{margin-top:8px}",
    ".c5d-duo{display:grid;grid-template-columns:minmax(0,1fr);gap:12px;align-items:start;min-width:0}",
    ".c5d-scard{padding:11px 12px;min-width:0}",
    /* 57차 (v138 P1) — 불러오기 전 «—» 자리와 로딩 안내(빗금 눈금으로 «값 없음»이 보이게) */
    ".c5d-phb{margin:0 0 8px;padding:8px 10px;border-radius:11px;border:1px dashed rgba(148,163,184,.38);background:rgba(148,163,184,.06);color:#9aa2b4;font-size:11px;line-height:1.5}",
    ".c5d-phb b{display:block;color:#cfd6e6;font-size:11.5px;font-weight:800;margin-bottom:2px}",
    ".c5d-phb.is-load{border-color:rgba(96,165,250,.45);background:rgba(96,165,250,.08)}",
    ".c5d-big-ph b{color:#5c6478}",
    ".c5d-bar-ph{background:repeating-linear-gradient(90deg,rgba(148,163,184,.22) 0 6px,rgba(31,31,31,1) 6px 12px)}",
    ".c5d-sh{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:6px;min-width:0}",
    ".c5d-shi{display:flex;align-items:center;justify-content:center;width:18px;height:18px;flex:none}",
    ".c5d-shi img{width:18px;height:18px;object-fit:contain;display:block}",
    ".c5d-gsv{width:18px;height:18px;display:block}",
    ".c5d-sh>b{font-size:12px;font-weight:800;letter-spacing:-.01em;white-space:nowrap}",
    ".c5d-st{font-size:8.5px;font-weight:800;letter-spacing:0;padding:2px 6px;border-radius:99px;",
    "white-space:nowrap;border:1px solid #333333;color:#c2c9d8;background:#1c1c1c}",
    ".c5d-st.done{color:#86efac;background:rgba(34,197,94,.12);border-color:rgba(34,197,94,.34)}",
    ".c5d-st.lock{color:#ffc2c2;background:rgba(239,68,68,.12);border-color:rgba(239,68,68,.34)}",
    ".c5d-st.pre{color:#ffd0d0;background:linear-gradient(180deg,#2a1113,#1b0d0f);border-color:#7f1d1d}",
    ".c5d-st.none{color:#8b93a6;background:#171717;border-color:#292929}",
    ".c5d-pass{margin-left:auto;display:inline-flex;align-items:center;gap:4px;font-size:8.5px;font-weight:800;",
    "color:#8b93a6;background:#171717;border:1px solid #292929;border-radius:99px;padding:2px 7px;white-space:nowrap}",
    ".c5d-pass.on{color:#ffd0d0;background:rgba(239,68,68,.12);border-color:rgba(239,68,68,.34)}",
    ".c5d-pass img{width:13px;height:13px;border-radius:50%;object-fit:contain;object-position:center;display:block;margin:0 auto}",
    ".c5d-big{display:flex;align-items:baseline;gap:4px;margin-top:2px;min-width:0}",
    ".c5d-big b{font-family:'JetBrains Mono',monospace;font-size:17px;font-weight:800;color:#ffd0d0;",
    "letter-spacing:-.02em;font-variant-numeric:tabular-nums}",
    ".c5d-big i{font-style:normal;font-size:10px;color:#6b7385;white-space:nowrap}",
    ".c5d-pc{margin-left:auto;font-family:'JetBrains Mono',monospace;font-size:10.5px;font-weight:700;color:#98a0b3}",
    ".c5d-cut{position:absolute;top:0;bottom:0;width:1px;background:rgba(255,255,255,.18)}",
    ".c5d-cut.on{width:2px;background:#fda4af;box-shadow:0 0 6px rgba(239,68,68,.55)}",
    ".c5d-stageline{font-size:8.5px;color:#7c8398;line-height:1.5;margin-top:4px}",
    ".c5d-stageline b{color:#cfd4e0;font-weight:700}",
    ".c5d-kvrow{display:flex;flex-wrap:wrap;gap:4px;margin-top:7px;min-width:0}",
    ".c5d-kv2{display:inline-flex;align-items:center;gap:3px;font-size:8.5px;padding:3px 6px;border-radius:6px;",
    "background:#141414;border:1px solid #292929;color:#98a0b3;white-space:nowrap}",
    ".c5d-kv2 b{color:#ffd0d0;font-family:'JetBrains Mono',monospace;font-weight:700}",
    ".c5d-corps{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;margin-top:8px}",
    ".c5d-cp2{display:grid;grid-template-columns:17px minmax(0,1fr);grid-template-rows:auto auto;",
    "column-gap:3px;align-items:center;padding:4px;border-radius:7px;background:#121212;border:1px solid #282828;min-width:0}",
    ".c5d-cp2 img{width:17px;height:17px;border-radius:4px;object-fit:contain;object-position:center;display:block;margin:0 auto}",
    ".c5d-cp2n{font-size:8.5px;color:#c3ccdd;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}",
    ".c5d-cp2s{grid-column:1/3;font-family:'JetBrains Mono',monospace;font-size:8px;color:#6b7385;",
    "margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".c5d-cp2.done{border-color:rgba(34,197,94,.36);background:rgba(34,197,94,.07)}",
    ".c5d-cp2.done .c5d-cp2s{color:#86efac}",
    ".c5d-cp2.lock{opacity:.55}",
    ".c5d-mon{font-style:normal;font-size:7px;color:#fda4af;margin-left:2px}",
    ".c5d-pb{padding:11px 0;border-top:1px solid rgba(255,255,255,.05);min-width:0}",
    ".c5d-pb:first-child{border-top:0;padding-top:4px}",
    ".c5d-pbh{display:flex;align-items:center;gap:6px;min-width:0}",
    ".c5d-pbh b{font-size:12px;font-weight:800;letter-spacing:-.01em;white-space:nowrap}",
    ".c5d-pi{display:flex;align-items:center;font-size:12px;width:16px;justify-content:center;flex:none}",
    ".c5d-mini{width:16px;height:16px;object-fit:contain;display:block}",
    ".c5d-pbv{margin-left:auto;font-family:'JetBrains Mono',monospace;font-size:11.5px;color:#ffc2c2;",
    "font-weight:700;white-space:nowrap;font-variant-numeric:tabular-nums}",
    ".c5d-pbv i{font-style:normal;color:var(--dim2);font-weight:500;font-size:9.5px;margin-left:1px}",
    ".c5d-pbv-h{font-style:normal;margin-left:4px;padding:1px 4px;border-radius:6px;font-size:9.5px;font-weight:800;line-height:1.2;",
    "background:#1a1a1a;color:#8b93a6;border:1px solid #333;vertical-align:1px}",
    ".c5d-pbv-h.on{background:rgba(239,68,68,.18);color:#fecaca;border-color:rgba(239,68,68,.5)}",
    ".c5d-bar{position:relative;height:7px;border-radius:99px;background:#1f1f1f;margin-top:7px;overflow:hidden}",
    ".c5d-bar-lg{height:9px}",
    ".c5d-bar>i{display:block;height:100%;border-radius:99px;",
    "background:linear-gradient(90deg,#7f1d1d 0%,#ef4444 58%,#dc2626 100%);",
    "box-shadow:0 0 10px rgba(239,68,68,.45);transition:width .25s ease}",
    ".c5d-tick{position:absolute;top:0;bottom:0;width:1px;background:rgba(255,255,255,.22)}",
    ".c5d-pbf{margin-top:6px;font-size:10.5px;color:var(--dim);line-height:1.5}",
    ".c5d-pbf b{color:#dfe4ee;font-weight:700}",
    ".c5d-pbf b.red{color:#ffc2c2}",
    ".c5d-pbf b.ok{color:#86efac}",
    ".c5d-crytot{display:flex;align-items:baseline;flex-wrap:wrap;gap:5px;margin-top:8px;padding:7px 9px;",
      "border:1px solid rgba(239,68,68,.32);border-radius:9px;background:rgba(239,68,68,.08);font-size:10.5px;color:#fecaca;line-height:1.4}",
    ".c5d-crytot b{font-family:'JetBrains Mono',monospace;font-size:12.5px;font-weight:800;color:#fff}",
    ".c5d-crytot span{color:#fca5a5;font-size:9.5px;font-weight:600}",
    ".c5d-crynote{display:block;width:100%;font-style:normal;font-size:9px;color:#fca5a5;opacity:.85;line-height:1.45}",
    /* v242 — 아이콘 줄 아래 안내 · 현재 확보(격파분만) · 스케줄러 등록(미격파) 회색 칸 */
    ".c5d-pipnote{margin-top:5px;font-size:9.5px;color:#6b7385;line-height:1.45}",
    ".c5d-crynow{display:block;width:100%;font-style:normal;font-size:10px;font-weight:700;color:#e5e7eb;line-height:1.45}",
    ".c5d-sub2{display:block;margin-top:3px;font-size:9.5px;color:var(--dim2);line-height:1.45}",
    ".c5d-note2{display:block;margin-top:3px;font-size:9px;color:#6b7385;line-height:1.45}",
    ".c5d-warn{display:block;margin-top:4px;font-size:11px;color:#fca5a5}",
    ".c5d-symrow{display:grid;grid-template-columns:58px minmax(0,1fr);gap:8px;align-items:center;margin-top:6px}",
    ".c5d-symrow>span{font-size:9.5px;color:var(--dim2);white-space:nowrap}",
    ".c5d-minibar{display:block;height:5px;border-radius:99px;background:#1f1f1f;overflow:hidden}",
    ".c5d-minibar>i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#7f1d1d,#ef4444)}",
    ".c5d-chipw{display:flex;flex-wrap:wrap;gap:4px;margin-top:7px;min-width:0;max-width:100%}",
    ".c5d-chipw-core{display:grid;grid-template-columns:minmax(0,1fr);gap:5px;width:100%}",
    ".c5d-chipw-scroll{max-height:198px;overflow-y:auto;padding-right:4px;-webkit-overflow-scrolling:touch;scrollbar-width:thin}",
    /* 모바일에서는 안쪽 스크롤 상자를 없애 "페이지가 안 내려가는" 트랩을 없앰 (트랙1 P1) */
    "@media(max-width:640px),(pointer:coarse){.c5d-chipw-scroll{max-height:none;overflow:visible;padding-right:0}}",
    ".c5d-chipw-core .c5d-core{display:flex;width:100%;box-sizing:border-box}",
    ".c5d-core .c5d-cname{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    ".c5d-core .c5d-cval{flex:none}",
    ".c5d-syc{display:inline-flex;align-items:center;gap:3px;font-size:9px;line-height:1;padding:3px 5px;",
    "border-radius:6px;background:#141414;border:1px solid var(--line);color:#98a0b3;white-space:nowrap}",
    ".c5d-syc img{width:14px;height:14px;object-fit:contain;display:block}",
    ".c5d-syc b{font-family:'JetBrains Mono',monospace;color:#c3ccdd;font-weight:700}",
    ".c5d-syc.max{border-color:rgba(239,68,68,.4);background:rgba(239,68,68,.1);color:#ffc2c2}",
    ".c5d-syc.max b{color:#ffd0d0}",
    /* 장착 심볼 정보 — 한 그리드 6열 · 3줄(아케인 / 어센틱 / 그랜드) */
    ".c5d-sygrid{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:5px;margin-top:8px}",
    ".c5d-syt{display:flex;flex-direction:column;align-items:center;gap:2px;min-width:0;",
    "background:#141414;border:1px solid #292929;border-radius:9px;padding:5px 3px 4px}",
    ".c5d-syt.off{opacity:.55}",
    ".c5d-syt.g{border-color:#33304a;background:#131120}",
    ".c5d-syt.full{border-color:rgba(34,197,94,.42)}",
    ".c5d-syi{width:26px;height:26px;border-radius:7px;background:#0e0e0e;border:1px solid #262626;",
    "display:flex;align-items:center;justify-content:center;overflow:hidden;flex:none}",
    ".c5d-syi img{width:22px;height:22px;object-fit:contain;display:block}",
    ".c5d-sylv{font-size:9.5px;font-weight:800;color:#cfd6e6;letter-spacing:-.02em;line-height:1}",
    ".c5d-sybar{width:100%;height:3px;border-radius:99px;background:#1f1f1f;overflow:hidden;margin-top:2px}",
    ".c5d-sybar i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#7f1d1d,#ef4444)}",
    ".c5d-syt.full .c5d-sybar i{background:linear-gradient(90deg,#15803d,#22c55e)}",
    ".c5d-sypct{font-size:9px;font-weight:800;color:#e2e8f0;line-height:1.1;margin-top:2px}",
    ".c5d-syt.full .c5d-sypct{color:#4ade80}",
    ".c5d-syeta{font-size:9px;font-weight:700;color:#fda4af;line-height:1.22;text-align:center;white-space:nowrap;letter-spacing:-.02em}",
    ".c5d-syetad{display:block;font-size:8px;font-weight:500;color:#cbd5e1}",
    ".c5d-sydays{display:block;font-size:8px;font-weight:500;color:#94a3b8}",
    ".c5d-syt.full .c5d-syeta{color:#4ade80}",
    ".c5d-synone{margin-top:8px;font-size:10.5px;color:#8b93a6;line-height:1.5}",
    /* v217 — 장착 심볼 정보 카드의 포스(아케인포스 · 어센틱포스) 요약 칩 */
    ".c5d-syfor{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px;margin-top:6px}",
    ".c5d-syf{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 5px;min-width:0;padding:5px 7px;border-radius:8px;background:#141414;border:1px solid #292929;line-height:1.25}",
    ".c5d-syfl{font-size:10px;font-weight:700;color:#c3ccdd;white-space:nowrap}",
    ".c5d-syf b{margin-left:auto;font-family:'JetBrains Mono',monospace;font-size:12.5px;font-weight:800;color:#ffd0d0;font-variant-numeric:tabular-nums;letter-spacing:-.01em}",
    ".c5d-syf i{font-style:normal;flex:1 1 100%;min-width:0;font-size:9px;color:#8b93a6;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",

    /* 내 6차 코어 진행 상태 — 타입별 평균 레벨 바 */
    ".c5d-hxrows{display:grid;gap:4px;margin-top:6px}",
    ".c5d-hxr{display:grid;grid-template-columns:42px minmax(0,1fr) 24px auto;align-items:center;gap:6px;font-size:9.5px;color:#8b93a6}",
    ".c5d-hxrn{font-weight:700;color:#c3ccdd}",
    ".c5d-hxrb{display:block;height:5px;border-radius:99px;background:#1f1f1f;overflow:hidden}",
    ".c5d-hxrb>i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#7f1d1d,#ef4444)}",
    ".c5d-hxr>b{font-family:'JetBrains Mono',monospace;font-size:10px;color:#e9ebf2;text-align:right}",
    ".c5d-hxr>em{font-style:normal;color:#6b7385;white-space:nowrap;font-size:9px}",
    ".c5d-pips{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:3px;margin-top:8px}",
    /* v175 — 챌린저스 월드는 12칸 + 구분자(+) + 힐데 1칸 = 12+1 */
    ".c5d-pips.plus{grid-template-columns:repeat(12,minmax(0,1fr)) 7px minmax(0,1fr);gap:2px}",
    ".c5d-pipsep{display:flex;align-items:center;justify-content:center;height:24px;font-family:'JetBrains Mono',monospace;",
    "font-size:10px;font-weight:800;color:#ef4444;opacity:.85;line-height:1}",
    ".c5d-pip{height:24px;border-radius:5px;border:1px solid #282828;background:#111111;",
    "display:flex;align-items:center;justify-content:center;overflow:hidden}",
    ".c5d-pip.c5d-hilde.off{border-style:dashed;border-color:#3a3a3a;background:#0d0d0d}",
    /* v242 — 스케줄러에 등록만 된 보스(미격파) 칸: 잠금 티어 뱃지(.c5d-tb img)와 같은 회색(grayscale + opacity .45) */
    ".c5d-pip.off{border-color:#232323;background:#0d0d0d}",
    ".c5d-pip.off img{opacity:.45;filter:grayscale(1) brightness(1.05)}",
    ".c5d-pip.c5d-hilde.on{border-color:rgba(239,68,68,.6);background:rgba(239,68,68,.14)}",
    /* ── 환산주스탯 헥사코어 순서(히어로 탭) ── */
    /* 1중 카드로 감싸고 390px 안에 가둬요. padding 중첩 제거 + 버튼 줄 줄바꿈 허용으로 가로 넘침 0 */
    ".c5hx-fold{display:block;margin-top:8px;width:100%;max-width:100%;min-width:0;box-sizing:border-box;overflow:hidden;border:1px solid var(--line);border-radius:14px;background:var(--card);box-shadow:inset 0 1px 0 rgba(255,255,255,.02)}",
    ".c5hx-fold+.c5d-card,.c5hx-fold+.c5d-hcard,.c5d-hcard+.c5hx-fold,.c5d-card+.c5hx-fold{margin-top:8px}",
    ".c5hx-fold>summary{list-style:none;display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;column-gap:8px;row-gap:5px;padding:12px;",
    "min-width:0;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;user-select:none}",
    ".c5hx-fold>summary::-webkit-details-marker{display:none}",
    ".c5hx-sum1{grid-column:1;display:flex;align-items:center;gap:6px;min-width:0}",
    ".c5hx-sum1 b{font-size:11.5px;font-weight:800;letter-spacing:-.01em;color:#dfe4ee;white-space:normal;line-height:1.3}",
    ".c5hx-sum1 .c5d-cnt{margin-left:auto;flex:none}",
    ".c5hx-sum2{grid-column:1/3;font-size:9.5px;color:#7c8398;line-height:1.45}",
    ".c5hx-fold>summary::after{grid-column:2;grid-row:1;width:20px;height:20px;background-size:16px 16px;opacity:.95;margin-left:0}",
    ".c5hx-fold>.c5d-detbody{width:100%;max-width:100%;min-width:0;box-sizing:border-box;padding:10px 12px 12px;overflow:hidden}",
    ".c5hx{margin-top:2px;display:flex;flex-direction:column;gap:8px;min-width:0;width:100%;max-width:100%;box-sizing:border-box;overflow:hidden}",
    ".c5hx-card{background:transparent;border:0;border-radius:0;padding:2px 0 0;",
    "min-width:0;width:100%;max-width:100%;box-sizing:border-box;overflow:hidden}",
    ".c5hx-card>*{min-width:0;max-width:100%;box-sizing:border-box}",
    ".c5d-foldbtn{display:block;width:100%;margin-top:10px;padding:8px 10px;border-radius:8px;",
    "border:1px solid #2f2f2f;background:#181818;color:#9aa3b8;font:inherit;font-size:10px;font-weight:700;cursor:pointer}",
    ".c5hx-head{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0}",
    ".c5hx-head b{font-size:12.5px;font-weight:800;letter-spacing:-.02em;color:#f1f3f8}",
    ".c5hx-fx{font-size:8.5px;color:#6b7385}",
    ".c5hx-reset{margin-left:auto;width:24px;height:24px;border-radius:7px;border:1px solid #333333;",
    "background:#1a1a1a;color:#c3c9d6;font-size:12px;line-height:1;padding:0}",
    ".c5hx-meta{display:flex;gap:5px;flex-wrap:wrap;margin:7px 0 2px;min-width:0}",
    ".c5hx-kv{display:inline-flex;align-items:center;gap:4px;font-size:9.5px;line-height:1.2;padding:4px 7px;",
    "border-radius:7px;background:#181818;border:1px solid #2f2f2f;color:#9aa2b5;white-space:nowrap}",
    ".c5hx-kv b{color:#e9ebf2;font-weight:700}",
    ".c5hx-row{display:flex;flex-direction:column;align-items:stretch;gap:4px;margin-top:7px;min-width:0;width:100%;max-width:100%;box-sizing:border-box}",
    ".c5hx-lb{flex:none;width:auto;font-size:9.5px;font-weight:700;color:#8b93a6}",
    ".c5hx-seg{display:flex;gap:3px;flex-wrap:wrap;background:#181818;border:1px solid #282828;border-radius:9px;",
    "padding:3px;min-width:0;width:100%;max-width:100%;box-sizing:border-box}",
    ".c5hx-b{font:inherit;font-size:9.5px;font-weight:700;color:#98a0b3;background:transparent;border:0;",
    "border-radius:7px;padding:5px 8px;line-height:1.15;white-space:normal;flex:0 1 auto}",
    ".c5hx-b.on{background:#ef4444;color:#fff;box-shadow:0 1px 8px rgba(239,68,68,.4)}",
    ".c5hx-pricew{display:flex;align-items:center;gap:4px;flex-wrap:wrap;min-width:0;flex:1 1 auto}",
    ".c5hx-num{width:58px;background:#0c0c0c;border:1px solid #333333;border-radius:7px;color:#e9ebf2;",
    "font-family:'JetBrains Mono',ui-monospace,Menlo,monospace;font-size:11px;padding:4px 6px;text-align:right}",
    ".c5hx-unit,.c5hx-now{font-size:9px;color:#8b93a6}",
    ".c5hx-apply{font:inherit;font-size:9.5px;font-weight:800;color:#fff;background:#3f3f3f;border:0;border-radius:7px;padding:5px 8px;line-height:1}",
    ".c5hx-modes{display:flex;gap:5px;flex-wrap:wrap;align-items:center;min-width:0}",
    ".c5hx-mode{display:inline-flex;align-items:center;gap:5px;font:inherit;font-size:10.5px;font-weight:700;",
    "color:#98a0b3;background:#181818;border:1px solid #282828;border-radius:8px;padding:6px 8px;line-height:1.1}",
    ".c5hx-mode.on{color:#f1f3f8;border-color:#ef4444;background:#1b1216}",
    ".c5hx-ck{display:inline-block;position:relative;flex:none;width:13px;height:13px;border-radius:4px;",
    "border:1.5px solid #515151;background:transparent}",
    ".c5hx-ck.on{background:#ef4444;border-color:#ef4444}",
    ".c5hx-ck.on:after{content:'';position:absolute;left:3px;top:1px;width:4px;height:7px;border:2px solid #fff;",
    "border-top:0;border-left:0;transform:rotate(42deg)}",
    ".c5hx-ck.on.tM{background:#a855f7;border-color:#a855f7}",
    ".c5hx-ck.on.tS{background:#facc15;border-color:#facc15}",
    ".c5hx-ck.on.tS:after{border-color:#1a1204}",
    ".c5hx-ck.on.tR{background:#3b82f6;border-color:#3b82f6}",
    ".c5hx-ck.on.tG{background:#22c55e;border-color:#22c55e}",
    ".c5hx-lock{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:9px;font-size:9.5px;color:#98a0b3}",
    ".c5hx-lockb{display:inline-flex;align-items:center;gap:6px;font:inherit;font-size:9.5px;color:#c3c9d6;background:none;border:0;padding:0;text-align:left;cursor:pointer}",
    ".c5hx-lockb:disabled{opacity:.5;cursor:default}",
    ".c5hx-lockb.on{color:#f1f3f8}",
    ".c5hx-lock em{font-style:normal;display:block;width:100%;font-size:8.5px;color:#6b7385;margin-top:1px}",
    ".c5hx-lock.dis .c5hx-lockb{opacity:.5}",
    ".c5hx-fl{display:flex;align-items:center;gap:9px;flex-wrap:wrap;margin-top:9px}",
    ".c5hx-f{display:inline-flex;align-items:center;gap:4px;font:inherit;font-size:9.5px;color:#c3c9d6;background:none;border:0;padding:0;line-height:1.2}",
    ".c5hx-off{font:inherit;font-size:8.5px;color:#98a0b3;background:none;border:0;padding:0;text-decoration:underline}",
    ".c5hx-sel{margin-top:9px;border:1px solid #2f2f2f;background:#171717;border-radius:9px;padding:7px 8px;",
    "min-width:0;box-sizing:border-box;overflow-wrap:anywhere;",
    "font-size:9.5px;line-height:1.5;color:#c3c9d6;min-width:0}",
    ".c5hx-sel b{color:#fff;font-weight:800}",
    ".c5hx-tg{font-style:normal;display:inline-block;font-size:8px;font-weight:800;padding:1px 4px;border-radius:4px;",
    "margin-left:3px;vertical-align:1px}",
    ".c5hx-tg.tM{background:#2a1240;color:#d8b4fe}",
    ".c5hx-tg.tS{background:#3a2f0a;color:#fde68a}",
    ".c5hx-tg.tR{background:#0f2547;color:#93c5fd}",
    ".c5hx-tg.tG{background:#0d2f1c;color:#86efac}",
    ".c5hx-tg.tX{background:#252525;color:#b6bcc9}",
    ".c5hx-selr{margin-top:2px;font-size:9px;color:#9aa2b5}",
    ".c5hx-selr b{color:#fda4af}",
    ".c5hx-money{color:#facc15;font-weight:700}",
    /* v185 — 타일 탭 플로팅 툴팁 (검은 팝오버) */
    ".c5hx-tip{position:fixed;z-index:9999;box-sizing:border-box;max-width:min(300px,calc(100vw - 16px));",
    "background:#0a0a0b;border:1px solid #3a3a3a;border-radius:14px;padding:11px 14px 10px;",
    "color:#e8e8ea;font-size:11.5px;line-height:1.55;text-align:center;word-break:keep-all;",
    "box-shadow:0 14px 36px rgba(0,0,0,.72),0 0 0 1px rgba(255,255,255,.04) inset}",
    ".c5hx-tip-nm{font-size:12.5px;font-weight:800;color:#fff;padding-bottom:7px}",
    ".c5hx-tip-row{padding:6px 0;border-top:1px solid rgba(255,255,255,.12);color:#d6d9e0}",
    ".c5hx-tip-sole{color:#7ee787;font-weight:800}",
    ".c5hx-tip-piece{color:#facc15;font-weight:800}",
    ".c5hx-tipx{position:absolute;top:-9px;right:-9px;width:24px;height:24px;border-radius:50%;",
    "border:1px solid #4a4a4a;background:#1c1c1e;color:#e8e8ea;font-size:11px;line-height:1;",
    "display:flex;align-items:center;justify-content:center;padding:0;cursor:pointer}",
    ".c5hx-accw{display:flex;flex-wrap:wrap;gap:4px 6px;margin-top:6px;padding-top:6px;border-top:1px dashed #2f2f2f}",
    ".c5hx-acch{flex:1 1 100%;font-size:8.5px;font-weight:800;color:#fda4af}",
    ".c5hx-acc{display:inline-flex;align-items:center;gap:3px;font-size:8.5px;color:#b6bcc9;white-space:nowrap}",
    ".c5hx-acc b{color:#fff;font-weight:800}",
    ".c5hx-dot{display:inline-block;width:6px;height:6px;border-radius:50%;flex:none}",
    ".c5hx-dot.tM{background:#a855f7}.c5hx-dot.tS{background:#facc15}",
    ".c5hx-dot.tR{background:#3b82f6}.c5hx-dot.tG{background:#22c55e}",
    ".c5hx-dot.tX{background:#9aa2b4}",
    /* 6열 타일 — 6칸 고정 + 칸이 줄어드는 반응형(#80858). 여러 줄로 늘어나야 하므로 grid */
    ".c5hx-grid{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:4px;margin-top:10px;",
    "min-width:0;width:100%;max-width:100%;box-sizing:border-box}",
    ".c5hx-cell{position:relative;display:flex;align-items:center;justify-content:center;",
    "padding:2px 0;min-width:0;justify-self:center;width:100%;max-width:100%}",
    ".c5hx-cn{position:absolute;left:-2px;right:-2px;top:50%;height:3px;border-radius:2px;background:#3f3f3f;",
    "transform:translateY(-50%);pointer-events:none}",
    ".c5hx-cn.off{opacity:0}",
    ".c5hx-t{position:relative;display:flex;align-items:center;justify-content:center;width:100%;max-width:40px;",
    "aspect-ratio:1 / 1;min-width:0;box-sizing:border-box;",
    "padding:0;border-radius:9px;border:1.5px solid #3f3f3f;background:#181818}",
    ".c5hx-t img{width:74%;height:74%;object-fit:contain;display:block}",
    ".c5hx-no{font-size:10px;color:#6b7385;font-weight:800}",
    ".c5hx-t.M{border-color:#a855f7;background:#2a1240}",
    ".c5hx-t.S{border-color:#eab308;background:#3a2f0a}",
    ".c5hx-t.R{border-color:#3b82f6;background:#0f2547}",
    ".c5hx-t.G{border-color:#22c55e;background:#0d2f1c}",
    ".c5hx-t.X{border-color:#6b7385;background:#1e1e1e}",
    /* v190 — 흐림(.dim)은 «내 스펙 구간만 보기» 체크박스를 켰을 때만만. 기본은 전 타일 밝게(달성 표시는 초록 «내 레벨» 배지 .c5hx-my.ok) */
    ".c5hx-t.dim{opacity:.3}",
    ".c5hx-t.next{box-shadow:0 0 0 2px rgba(239,68,68,.55),0 0 10px rgba(239,68,68,.35)}",
    ".c5hx-my{position:absolute;left:1px;top:1px;font-size:8px;line-height:1;font-weight:800;",
    "background:rgba(12,12,12,.85);border:1px solid #3f3f3f;color:#c3cad8;border-radius:4px;padding:1px 3px}",
    ".c5hx-my.ok{background:#052e16;border-color:#22c55e;color:#86efac}",
    ".c5hx-mine{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:9px;padding:7px 9px;border-radius:9px;",
    "background:#151515;border:1px solid #2a2a2a;font-size:9.5px;line-height:1.4;color:#98a0b3}",
    ".c5hx-mine b{font-size:10px;color:#ffc2c2}",
    ".c5hx-mine em{font-style:normal;color:#e9ebf2}",
    ".c5hx-mine em b{color:#fff}",
    ".c5hx-mine i{font-style:normal;color:#6b7385;flex:1 1 100%;margin-top:2px}",
    ".c5hx-t.on{outline:2px solid #ef4444;outline-offset:1px}",
    ".c5hx-lv{position:absolute;right:1px;bottom:1px;display:flex;align-items:center;justify-content:center;",
    "min-width:15px;height:13px;padding:0 3px;border-radius:4px;background:#0c0c0c;color:#e9ebf2;",
    "font-family:'JetBrains Mono',ui-monospace,Menlo,monospace;font-size:8.5px;font-weight:800}",
    ".c5hx-lv.gold{background:#facc15;color:#1a1204}",
    ".c5hx-pb{position:absolute;right:-3px;top:-3px;display:flex;align-items:center;justify-content:center;",
    "width:13px;height:13px;border-radius:50%;background:#ef4444;color:#fff;font-size:9px;font-weight:900;",
    "line-height:1;box-shadow:0 0 0 1.5px #121212}",
    ".c5hx-foot{margin-top:9px;font-size:8.5px;line-height:1.55;color:#6b7385;min-width:0;overflow-wrap:anywhere}",
    ".c5hx-foot b{color:#c3c9d6}",
    ".c5d-pip img{width:100%;height:100%;object-fit:contain;object-position:center;display:block;margin:0 auto}",
    ".c5d-pip b{font-size:9px;color:#ef4444;opacity:.55}",
    ".c5d-pip.on{border-color:rgba(239,68,68,.5);background:rgba(239,68,68,.12)}",
    ".c5d-dim{color:#6b7385}",
    ".c5d-sep{color:#3f3f3f;margin:0 1px}",

    /* 단계 */
    ".c5d-nowbar{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:11px;color:#c8cfdd;",
    "background:linear-gradient(90deg,rgba(34,197,94,.13),rgba(22,22,22,.2) 80%);",
    "border:1px solid rgba(34,197,94,.32);border-radius:10px;padding:8px 10px;margin-bottom:9px}",
    ".c5d-nowbar b{color:#bbf7d0;font-weight:800}",
    ".c5d-nowbar span{margin-left:auto;font-size:9.5px;color:#86efac;white-space:nowrap}",
    ".c5d-step{border:1px solid var(--line);border-radius:12px;overflow:hidden;background:var(--card2);margin-top:7px}",
    ".c5d-step:first-of-type{margin-top:0}",
    ".c5d-step.now{border-color:rgba(34,197,94,.4);box-shadow:inset 0 0 0 1px rgba(34,197,94,.08)}",
    ".c5d-step.done{opacity:.66}",
    ".c5d-step.past{opacity:.72}",
    ".c5d-scond.past{color:#9aa2b4;background:#171717;border:1px solid #333333}",
    ".c5d-step>summary{list-style:none;display:flex;align-items:center;gap:7px;padding:9px 10px;",
    "background:#141414;cursor:pointer;min-width:0}",
    ".c5d-step>summary::-webkit-details-marker{display:none}",
    ".c5d-step.now>summary{background:linear-gradient(90deg,rgba(34,197,94,.14),rgba(20,20,20,1) 72%)}",
    ".c5d-sn{font-family:'JetBrains Mono',monospace;font-size:8.5px;font-weight:800;color:#0c0c0c;",
    "background:#8b93a6;border-radius:5px;padding:3px 5px;line-height:1;flex:none}",
    ".c5d-step.now .c5d-sn{background:linear-gradient(180deg,#4ade80,#16a34a)}",
    ".c5d-stt{font-size:11.5px;font-weight:800;letter-spacing:-.02em;min-width:0;line-height:1.3;",
    "flex:1 1 auto;word-break:keep-all}",
    ".c5d-scond{font-size:9px;font-weight:700;padding:3px 6px;border-radius:99px;white-space:nowrap;flex:none}",
    ".c5d-scond.now{color:#86efac;background:rgba(34,197,94,.13);border:1px solid rgba(34,197,94,.34)}",
    ".c5d-scond.soon{color:#c2c9d8;background:#1c1c1c;border:1px solid #333333}",
    ".c5d-scond.done{color:#8b93a6;background:#171717;border:1px solid var(--line)}",
    ".c5d-stepbody{padding:2px 10px 7px}",
    ".c5d-stepfoot{font-family:'JetBrains Mono',monospace;font-size:9px;color:#5c6478;text-align:right;",
    "padding-top:5px;border-top:1px solid rgba(255,255,255,.04)}",

    /* qrow 폴백(index.html 클래스) — index CSS 가 없어도 무너지지 않게 */
    ".c5d .crow{display:grid;grid-template-columns:22px minmax(0,1fr) auto;gap:9px;align-items:start;",
    "padding:9px 0;border-top:1px solid rgba(255,255,255,.05)}",
    ".c5d .crow:first-child{border-top:0}",
    ".c5d .chk{appearance:none;-webkit-appearance:none;width:22px;height:22px;margin:0;flex:none;",
    "border-radius:7px;border:1.5px solid #3f3f3f;background:#0f0f0f;position:relative;cursor:pointer}",
    ".c5d .chk:checked{background:linear-gradient(180deg,#4ade80,#16a34a);border-color:#22c55e}",
    ".c5d .chk:checked::after{content:'';position:absolute;left:6.5px;top:2.5px;width:5px;height:10px;",
    "border-right:2px solid #04281b;border-bottom:2px solid #04281b;transform:rotate(40deg)}",
    ".c5d .ctrow{display:flex;align-items:center;gap:6px}",
    ".c5d .ct{font-size:12.5px;font-weight:600;color:var(--tx);letter-spacing:-.01em;cursor:pointer;",
    "flex:1 1 auto;min-width:0;line-height:1.35}",
    ".c5d .ct b{color:#ffc2c2;font-weight:700}",
    ".c5d .cm{font-size:10.5px;color:var(--dim);margin-top:3px;line-height:1.45}",
    ".c5d .cm b{color:#dfe4ee;font-weight:700}",
    ".c5d .crow.done .ct{color:var(--dim2);text-decoration:line-through;text-decoration-color:rgba(34,197,94,.5)}",
    ".c5d .crow.hot{border-radius:9px;background:rgba(239,68,68,.09);padding-left:7px;padding-right:7px}",
    ".c5d .badge{font-family:'JetBrains Mono',monospace;font-size:8px;font-weight:700;letter-spacing:.05em;",
    "padding:3px 5px;border-radius:5px;white-space:nowrap;line-height:1;flex:none}",
    ".c5d .badge.clr{color:#052b1a;background:linear-gradient(180deg,#4ade80,#16a34a)}",
    ".c5d .badge.ing{color:#8b93a6;background:#1c1c1c;border:1px solid #2f2f2f;font-family:inherit;",
    "font-size:8.5px;font-weight:600;letter-spacing:0}",
    ".c5d .badge.auto{color:#c2c9d8;background:#1c1c1c;border:1px solid #333333;font-size:7.5px;",
    "margin-left:3px;font-family:inherit;letter-spacing:0}",

    /* 히어로 세팅 */
    ".c5d-hero .c5d-sec-h{margin-bottom:6px}",
    ".c5d-tag{font-family:'JetBrains Mono',monospace;font-size:9px;font-weight:700;color:#ffb4b4;",
    "background:rgba(239,68,68,.12);border:1px solid rgba(239,68,68,.32);border-radius:99px;padding:2px 7px;",
    "white-space:nowrap;margin-left:auto}",
    ".c5d-hero-basis{font-size:11px;color:#9aa2b4;line-height:1.5;margin:0 2px 8px}",
    ".c5d-jpick{display:flex;align-items:center;gap:6px;flex-wrap:wrap;background:#141414;border:1px solid #272727;border-radius:10px;padding:10px;margin:2px 0 12px}",
    ".c5d-jsel{flex:1 1 0;min-width:92px;background:#1b1b1b;border:1px solid #343434;border-radius:7px;color:#eef1f7;font-family:inherit;font-size:13px;font-weight:700;padding:7px 10px;min-height:44px;cursor:pointer}",
    ".c5d-jsel-job{flex:1.6 1 0;min-width:130px}",
    ".c5d-jsel:focus{outline:none;border-color:#da2727}",
    ".c5d-jprow{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 12px;align-items:center}",
    ".c5d-jpg,.c5d-jpj,.c5d-jpmy{font:inherit;cursor:pointer;border-radius:8px;border:1px solid #2f2f2f;background:#191919;color:#b8c0d4;padding:6px 11px;font-size:12px;font-weight:700;min-height:34px}",
    ".c5d-jpg.on{background:#e11d48;border-color:#fb7185;color:#fff}",
    ".c5d-jpsub{display:flex;flex-wrap:wrap;gap:5px}",
    ".c5d-jpj{padding:5px 9px;font-size:11.5px;min-height:32px}",
    ".c5d-jpj.on{background:rgba(225,29,72,.22);border-color:#e11d48;color:#fecdd3}",
    ".c5d-jpmy{margin-left:auto;background:#212121;border-color:#424242;color:#e2e8f0}",
    ".c5d-hcard{padding:11px 12px}",
    ".c5d-lab{display:flex;align-items:center;gap:6px;font-size:12px;font-weight:800;letter-spacing:-.01em;",
    "margin:2px 0 7px;flex-wrap:wrap}",
    ".c5d-li{font-size:12px;line-height:1}",
    ".c5d-cnt{font-family:'JetBrains Mono',monospace;font-size:9px;font-weight:600;color:#8b93a6;",
    "background:#1c1c1c;border:1px solid #2f2f2f;border-radius:99px;padding:2px 6px;margin-left:auto}",
    /* v184 — 6차 강화 기준 알약 세그먼트(기운순/조각순) — 스펙 효율 .c5e-segwrap/.c5e-sg 와 같은 디자인 · 총 높이 24px(버튼 20px+패딩 2px+테두리 2px) */
    ".c5d-sixseg{margin-left:auto;flex:none;line-height:0}",
    ".c5d-sixseg.c5d-sixseg-after{margin-left:0}",
    ".c5d-sixseg .c5e-segwrap{display:inline-flex;align-items:center;border:1px solid #2c2c2c;background:#161616;border-radius:99px;padding:1px;gap:2px;box-sizing:border-box}",
    ".c5d-sixseg .c5e-sg{appearance:none;display:inline-flex;align-items:center;justify-content:center;text-align:center;border:0;background:transparent;color:#b6bdcc;font:inherit;font-size:11.5px;font-weight:800;line-height:1;padding:0 10px;padding-top:1px;border-radius:99px;cursor:pointer;white-space:nowrap;min-height:0;height:20px;margin:0;box-sizing:border-box}",
    "#app .c5d-sixseg .c5e-sg{display:inline-flex;align-items:center;justify-content:center;text-align:center;min-height:0;height:20px;padding:0 10px;padding-top:1px;line-height:1}",
    ".c5d-sixseg .c5e-sg.on{background:linear-gradient(180deg,#ef4444,#c81e1e);color:#fff}",
    ".c5d-osrow{display:flex;flex-wrap:wrap;align-items:center;gap:4px;margin:0 0 3px}",
    ".c5d-os{font-size:9.5px;font-weight:700;line-height:1;padding:4px 6px;border-radius:6px;",
    "background:#1a1a1a;border:1px solid #333333;color:#cfd4e0;white-space:nowrap}",
    ".c5d-osa{font-size:9px;color:#515151}",
    ".c5d-hps{display:flex;flex-direction:column;gap:1px}",
    ".c5d-hp{display:grid;grid-template-columns:17px minmax(0,1fr);gap:8px;align-items:start;padding:6px 0;",
    "border-top:1px solid rgba(255,255,255,.045)}",
    ".c5d-hp:first-child{border-top:0}",
    ".c5d-hpn{width:17px;height:17px;border-radius:50%;display:flex;align-items:center;justify-content:center;",
    "font-family:'JetBrains Mono',monospace;font-size:9px;color:#ffb4b4;background:#1b1113;",
    "border:1px solid rgba(239,68,68,.4)}",
    ".c5d-hp b{display:block;font-size:11.5px;font-weight:700;letter-spacing:-.01em}",
    ".c5d-hp span{display:block;font-size:9.5px;color:#7c8398;margin-top:2px;line-height:1.4}",
    ".c5d-abs{display:grid;grid-template-columns:repeat(auto-fit,minmax(146px,1fr));gap:6px}",
    ".c5d-ab{background:#121212;border:1px solid #262626;border-radius:9px;padding:8px 9px;min-width:0}",
    ".c5d-abh{display:flex;align-items:center;gap:5px;margin-bottom:5px;flex-wrap:nowrap}",
    ".c5d-abh b{font-size:10.5px;font-weight:800;letter-spacing:-.01em;white-space:nowrap}",
    ".c5d-grade{font-size:8.5px;font-weight:800;color:#ffc2c2;background:rgba(239,68,68,.12);",
    "border:1px solid rgba(239,68,68,.3);border-radius:99px;padding:1px 6px;margin-left:auto;white-space:nowrap}",
    ".c5d-grade.g-legend{color:#a7f3d0;background:rgba(16,185,129,.16);border-color:rgba(52,211,153,.45)}",
    ".c5d-grade.g-uniq{color:#fef08a;background:rgba(234,179,8,.16);border-color:rgba(250,204,21,.45)}",
    ".c5d-grade.g-epic{color:#e9d5ff;background:rgba(168,85,247,.16);border-color:rgba(192,132,252,.45)}",
    ".c5d-grade.g-rare{color:#bae6fd;background:rgba(56,189,248,.16);border-color:rgba(56,189,248,.45)}",
    ".c5d-ab ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:4px}",
    ".c5d-ab li{display:flex;align-items:center;gap:6px;font-size:10px;font-weight:700;padding:5px 8px;border-radius:7px;",
    "background:#191919;border:1px solid rgba(255,255,255,.08);cursor:pointer;min-width:0}",
    ".c5d-ab li.g-legend{background:#0f4f33;border-color:rgba(52,211,153,.42);color:#ecfdf5}",
    ".c5d-ab li.g-uniq{background:#684b09;border-color:rgba(250,204,21,.42);color:#fef9c3}",
    ".c5d-ab li.g-epic{background:#421f66;border-color:rgba(192,132,252,.42);color:#f3e8ff}",
    ".c5d-ab li.g-rare{background:#163b63;border-color:rgba(56,189,248,.42);color:#e0f2fe}",
    ".c5d-ab li span{color:inherit;flex:1 1 auto;min-width:0;line-height:1.35;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".c5d-ab li.open span{white-space:normal;overflow:visible;text-overflow:clip}",
    /* v223 — 오른쪽 수치(b)도 왼쪽 옵션명(span)과 같은 글씨 폰트·크기로 통일 (monospace 별도 폰트 제거) */
    ".c5d-ab li b{color:inherit;font-family:inherit;font-size:inherit;font-weight:inherit;white-space:nowrap;opacity:1}",
    /* v223 — 분리 줄(abSplitLine)의 원문 전체(em.c5d-abfull)는 평소 숨기고, 탭(.open)하면 span·b 대신 원문 전체를 펼쳐 보여 준다.
       em 을 li 안 맨 앞에 두고 «em + span / em + span + b» 를 숨겨, em 이 없는 히어로 추천 줄(.open 시 span 줄바꿈)은 건드리지 않는다. */
    ".c5d-ab li em.c5d-abfull{display:none;font-style:normal}",
    ".c5d-ab li.open em.c5d-abfull{display:block;flex:1 1 auto;min-width:0;font-style:normal;font-size:10px;font-weight:700;line-height:1.35;white-space:normal;overflow-wrap:anywhere}",
    ".c5d-ab li.open em.c5d-abfull + span,.c5d-ab li.open em.c5d-abfull + span + b{display:none}",
    ".c5d-sub{display:flex;align-items:baseline;gap:6px;margin:12px 0 0;flex-wrap:wrap}",
    ".c5d-sub b{font-size:10.5px;font-weight:800;letter-spacing:-.01em;color:#dfe4ee}",
    ".c5d-sub b.req{color:#ffc2c2}",
    ".c5d-sub b.no{color:#8b93a6}",
    ".c5d-sub em{font-style:normal;font-size:9px;color:#6b7385;line-height:1.4}",
    ".c5d-core{display:inline-flex;align-items:center;gap:4px;font-size:10.5px;font-weight:600;line-height:1.25;",
    "padding:5px 7px;border-radius:7px;background:#1a1a1a;border:1px solid #333333;color:#dfe4ee;",
    "white-space:nowrap;min-width:0;max-width:100%;overflow:hidden;box-sizing:border-box}",
    ".c5d-core .c5d-ski{flex:none}",
    ".c5d-core i{font-style:normal;font-family:'JetBrains Mono',monospace;font-size:8.5px;color:#8b93a6;flex:none}",
    ".c5d-core.req{border-color:rgba(239,68,68,.42);background:rgba(239,68,68,.1);color:#ffd0d0}",
    ".c5d-core.req i{color:#ff9c9c}",
    ".c5d-core.no{color:#6b7385;background:#111111;border-color:#282828;text-decoration:line-through;",
    "text-decoration-color:rgba(239,68,68,.45)}",
    ".c5d-core.red{background:linear-gradient(180deg,#2a1113,#1b0d0f);border-color:#7f1d1d;color:#ffc2c2}",
    ".c5d-core.red i{color:#ff9c9c}",
    /* 극딜 순서 단계 — 번호 배지 + 스킬 아이콘 + 제목/설명 (36차) */
    ".c5d-sqstep{display:flex;align-items:flex-start;gap:8px;padding:7px 9px;border-radius:9px;",
    "background:#141414;border:1px solid #292929;min-width:0;box-sizing:border-box}",
    ".c5d-sqstep .c5d-st{flex:none;min-width:20px;text-align:center}",
    ".c5d-sqstep .c5d-ski{margin:1px 0 0;width:20px;height:20px}",
    ".c5d-sqbody{min-width:0}",
    ".c5d-sqbody b{display:block;font-size:11.5px;font-weight:800;letter-spacing:-.01em;color:#e9ebf2;line-height:1.35;overflow-wrap:anywhere}",
    ".c5d-sqbody em{display:block;font-style:normal;font-size:10px;color:#8b93a6;line-height:1.45;margin-top:2px;overflow-wrap:anywhere}",
    ".c5d-note{font-size:10.5px;color:#8b93a6;line-height:1.5;margin-top:6px}",
    /* 42차 — 극딜 안내문은 줄 단위로 나눠 잘리지 않게(①·②·③ 안내) */
    ".c5d-seqnote{display:block;overflow:visible}",
    ".c5d-seqnote .c5d-nl{display:block;font-size:10px;line-height:1.55;color:#98a0b3;word-break:keep-all}",
    ".c5d-seqnote .c5d-nl + .c5d-nl{margin-top:2px}",
    ".c5d-nlbox{display:block;overflow:visible}",
    ".c5d-nlbox .c5d-nl{display:block;font-size:10px;line-height:1.6;color:#98a0b3;word-break:keep-all}",
    ".c5d-nlbox .c5d-nl + .c5d-nl{margin-top:2px}",
    ".c5d-lknote{font-size:11.5px;line-height:1.55}",
    ".c5d-est{font-style:normal;font-size:10.5px;font-weight:800;color:#ffd28a;background:#241a10;",
    "border:1px solid rgba(251,191,36,.38);border-radius:4px;padding:0 3px;margin-left:3px;vertical-align:1px}",
    ".c5d-est2{color:#c9d1e0;background:#1d1d1d;border-color:#3a3a3a}",
    /* 실전 팁 — 번호와 문장을 나누어 줄바꿈이 자연스럽게 */
    ".c5d-tips li{display:flex;gap:6px;align-items:flex-start;padding-left:0}",
    ".c5d-tips li::before{display:none}",
    ".c5d-tipn{flex:none;min-width:14px;font-weight:800;color:#ffb4b4;font-size:9.5px;line-height:1.6}",
    ".c5d-tipt{flex:1 1 auto;min-width:0;word-break:keep-all;overflow-wrap:anywhere;line-height:1.6}",
    ".c5d-ul{list-style:none;margin:7px 0 0;padding:0}",
    ".c5d-ul li{position:relative;font-size:9.5px;color:#8b93a6;line-height:1.5;padding:3px 0 3px 10px}",
    ".c5d-ul li::before{content:'';position:absolute;left:0;top:9px;width:3px;height:3px;border-radius:50%;",
    "background:#7f1d1d}",
    ".c5d-det{margin-top:9px;border:1px solid #262626;border-radius:9px;background:#121212;overflow:hidden}",
    ".c5d-det>summary{list-style:none;display:flex;align-items:center;gap:6px;padding:8px 9px;cursor:pointer;",
    "font-size:10.5px;color:#cfd4e0}",
    ".c5d-det>summary::-webkit-details-marker{display:none}",
    ".c5d-det>summary span{font-weight:700}",
    ".c5d-det>summary b{font-family:'JetBrains Mono',monospace;font-size:8.5px;font-weight:600;color:#8b93a6;",
    "background:#1c1c1c;border:1px solid #2f2f2f;border-radius:99px;padding:1px 6px}",
    ".c5d-det>summary i{font-style:normal;font-size:8.5px;color:#6b7385;margin-left:auto}",
    ".c5d-det[open]>summary{border-bottom:1px solid #262626}",
    /* 카드 전체를 접는 제목줄 (5차 코강 — 기본 접힘) */
    ".c5d-fold{margin-top:0;border:0;background:transparent;overflow:visible;border-radius:0}",
    ".c5d-fold>summary{padding:0 2px 2px;align-items:baseline}",
    ".c5d-fold>summary span{font-size:12px;font-weight:800;letter-spacing:-.01em}",
    ".c5d-fold[open]>summary{border-bottom:1px solid #262626;padding-bottom:6px}",
    ".c5d-fold .c5d-detbody{padding:10px 0 0}",
    ".c5d-detbody{padding:10px 9px 10px}",
    ".c5d-cc{display:grid;grid-template-columns:16px 18px minmax(0,1fr) auto;gap:6px;align-items:center;",
    "padding:3px 0;border-top:1px solid rgba(255,255,255,.04);font-size:10px}",
    ".c5d-cc:first-child{border-top:0}",
    ".c5d-ccn{font-family:'JetBrains Mono',monospace;font-size:8.5px;color:#6b7385;text-align:right}",
    ".c5d-cc b{font-weight:600;color:#dfe4ee;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    ".c5d-ccl{font-family:'JetBrains Mono',monospace;font-size:8.5px;color:#8b93a6;white-space:nowrap}",
    ".c5d-ccu{grid-column:3/5;font-size:8px;color:#6b7385}",
    ".c5d-gem{margin-top:6px;padding:8px 9px;border-radius:9px;background:#121212;border:1px solid #262626}",
    ".c5d-gemh{display:flex;align-items:center;gap:6px;flex-wrap:wrap}",
    ".c5d-gemh b{font-size:11px;font-weight:800;letter-spacing:-.01em}",
    ".c5d-lvpill{font-family:'JetBrains Mono',monospace;font-size:8.5px;font-weight:700;color:#ffc2c2;",
    "background:rgba(239,68,68,.1);border:1px solid rgba(239,68,68,.28);border-radius:99px;padding:1px 6px;margin-left:auto}",
    ".c5d-gemd{font-size:9px;color:#7c8398;line-height:1.45;margin-top:3px}",
    ".c5d-gem ul{list-style:none;margin:4px 0 0;padding:0}",
    ".c5d-gem li{font-size:8.5px;color:#6b7385;line-height:1.45;padding-left:8px;position:relative}",
    ".c5d-gem li::before{content:'·';position:absolute;left:1px;top:-1px;color:#7f1d1d}",
    ".c5d-hex{display:grid;grid-template-columns:20px minmax(0,1fr);gap:8px;align-items:start;",
    "padding:7px 0;border-top:1px solid rgba(255,255,255,.045)}",
    ".c5d-hex:first-of-type{border-top:0}",
    ".c5d-hexn{width:20px;height:20px;border-radius:6px;display:flex;align-items:center;justify-content:center;",
    "font-family:'JetBrains Mono',monospace;font-size:10px;font-weight:800;color:#0c0c0c;",
    "background:linear-gradient(180deg,#ef4444,#b91c1c)}",
    ".c5d-hexb b{font-size:11px;font-weight:800;letter-spacing:-.01em;display:block}",
    ".c5d-ch{display:inline-block;font-size:9px;line-height:1;padding:4px 6px;border-radius:6px;",
    "background:#1a1a1a;border:1px solid #333333;color:#c8cfdd;white-space:nowrap}",
    ".c5d-chart{display:block;width:100%;height:auto;margin-top:6px;border-radius:8px;border:1px solid #262626;",
    "background:#0c0c0c}",
    ".c5d-chartnote{font-size:9px;color:#7c8398;line-height:1.45}",
    ".c5d-lk{margin-top:8px}",
    ".c5d-lkh{display:flex;align-items:center;gap:6px}",
    ".c5d-lkh b{font-size:10.5px;font-weight:800;color:#dfe4ee}",
    ".c5d-lkn{font-family:'JetBrains Mono',monospace;font-size:8.5px;font-weight:700;color:#86efac;",
    "background:rgba(34,197,94,.1);border:1px solid rgba(34,197,94,.3);border-radius:99px;padding:1px 6px;margin-left:auto}",
    ".c5d-lk .c5d-chipw{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:4px;margin-top:6px;width:100%}",
    ".c5d-lchip{display:flex;flex-direction:column;align-items:center;text-align:center;gap:2px;font-size:8.5px;line-height:1.15;",
    "min-width:0;padding:5px 3px;border-radius:7px;background:#171717;border:1px solid #2f2f2f;color:#cfd4e0}",
    ".c5d-lchip b{display:block;width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:700}",
    ".c5d-lchip em{font-style:normal;font-size:7.5px;color:#6b7385;display:block;width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    ".c5d-seq{margin-top:8px}",
    ".c5d-seqh{display:flex;align-items:center;gap:6px;margin-bottom:4px}",
    ".c5d-seqh b{font-size:10.5px;font-weight:800;color:#ffc2c2}",
    ".c5d-seqh span{font-family:'JetBrains Mono',monospace;font-size:8.5px;color:#6b7385;margin-left:auto}",
    ".c5d-flow{display:flex;flex-wrap:wrap;gap:3px 12px;align-items:center}",
    ".c5d-fc{display:inline-flex;align-items:center;gap:3px;position:relative;font-size:10.5px;line-height:1.15;padding:4px 6px;border-radius:6px;",
    "background:#1a1a1a;border:1px solid #333333;color:#dfe4ee;white-space:nowrap;max-width:100%;min-width:0}",
    ".c5d-fc::after{content:'→';position:absolute;right:-10px;top:50%;transform:translateY(-50%);",
    "font-size:8px;color:#515151;line-height:1}",
    ".c5d-fc:last-child::after{content:''}",
    ".c5d-fc .c5d-ski{margin:0}",
    /* 42차 — 단계 제목이 길어도 카드 밖으로 넘치지 않게 줄바꿈 */
    ".c5d-fc.wrap{flex-wrap:wrap;white-space:normal;word-break:keep-all;overflow-wrap:anywhere}",
    ".c5d-fc.wrap b{white-space:normal;font-weight:700;min-width:0}",
    /* v154 — 극딜 순서 · 평딜 사이클 카드 */
    ".c5d-ftag-m{color:#bae6fd;background:rgba(56,189,248,.12);border-color:rgba(56,189,248,.3)}",
    ".c5d-cycb{margin-top:9px}",
    ".c5d-cycc{align-items:center}",
    ".c5d-cycd{font-style:normal;font-size:8.5px;font-weight:700;color:#9aa2b4;margin-left:1px}",
    ".c5d-cycrow{display:flex;gap:6px;align-items:flex-start;margin-top:4px;min-width:0}",
    ".c5d-cycrl{flex:0 0 44px;font-size:9.5px;font-weight:800;color:#c2c9d8;background:#1c1c1c;border:1px solid #333333;",
    "border-radius:5px;padding:3px 0;text-align:center;margin-top:2px}",
    ".c5d-cycrow .c5d-flow{flex:1 1 auto;min-width:0}",
    ".c5d-cycnotes li{font-size:9px;color:#7f879a}",
    ".c5d-ftag{font-style:normal;font-size:8px;font-weight:700;color:#fda4af;background:rgba(239,68,68,.12);",
    "border:1px solid rgba(239,68,68,.28);border-radius:4px;padding:1px 4px;margin-left:1px;white-space:nowrap}",
    ".c5d-srcs{font-size:8.5px;color:#5c6478;line-height:1.6;margin:8px 2px 0}",
    ".c5d-srcs a{color:#8b93a6;text-decoration:none;border-bottom:1px dotted #3f3f3f}",
    ".c5d-foot{margin:16px 2px 4px;font-size:9px;color:#555555;line-height:1.6}",

    /* 히어로 탭 — 스킬 아이콘 · 6차 추천 · 아코디언 */
    ".c5d-ski{-width:18px;height:18px;object-fit:contain;object-position:center;display:block;margin:0 auto;flex:none;border-radius:4px}",
    ".c5d-ski.lg{width:22px;height:22px}",
    ".c5d-ski-t{display:inline-flex;align-items:center;justify-content:center;font-size:9px;font-weight:700;color:#8b93a6;background:#1a1a1a;border:1px solid #2f2f2f}",
    /* 오늘의 코멘트 보드 · 예상 달성일 — 현황판 (#80786 · #80818) */
    ".c5d-eta{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;margin:0 0 8px;",
    "padding-bottom:8px;border-bottom:1px solid #262626;min-width:0;box-sizing:border-box}",
    ".c5d-etac{background:#121212;border:1px solid #292929;border-radius:9px;padding:6px 6px 5px;",
    "min-width:0;text-align:center;box-sizing:border-box}",
    ".c5d-etal{display:block;font-size:9.5px;font-weight:800;letter-spacing:-.01em;color:#8b93a6;",
    "white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".c5d-etav{display:block;font-size:11.5px;font-weight:800;letter-spacing:-.03em;color:#ffd7d7;",
    "line-height:1.2;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".c5d-etam{display:block;font-style:normal;font-size:9.5px;color:#8b93a6;line-height:1.3;margin-top:2px;",
    "white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    /* 44차 (v124) — 일반 월드: 목표·시즌 셀을 빼고 안내 셀 하나로 (2칸) */
    ".c5d-eta.gw{grid-template-columns:repeat(2,minmax(0,1fr))}",
    ".c5d-eta.gw .c5d-etac-note{text-align:left}",
    /* 51차 (v130) — 일반 월드: «챌린저스 목표 —» 빈 카드 대신 전폭 한 줄 안내 */
    ".c5d-eta.gw .c5d-etanote{grid-column:1/-1;font-size:9px;line-height:1.45;color:#6b7385;padding:1px 2px 0}",
    ".c5d-eta.gw .c5d-etam{white-space:normal;overflow:visible;text-overflow:clip}",
    /* v237 — 「이번 주 수로」 완료 여부 막대 (오늘의 코멘트 맨 위 · 한 줄 가로 · 점수는 표시 안 함) */
    ".c5d-suro{display:flex;align-items:center;gap:8px;min-width:0;box-sizing:border-box;margin:0 0 7px;padding:6px 9px;",
    "border-radius:9px;background:rgba(239,68,68,.10);border:1px solid rgba(239,68,68,.42)}",
    ".c5d-suro-d{width:7px;height:7px;border-radius:50%;flex:none;background:#ef4444;box-shadow:0 0 0 2px rgba(239,68,68,.20)}",
    ".c5d-suro-l{flex:1 1 auto;min-width:0;font-size:11.5px;font-weight:800;letter-spacing:-.01em;line-height:1.3;color:#f1f5f9;",
    "white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".c5d-suro-p{flex:none;font-size:11px;font-weight:800;line-height:1.2;padding:3px 8px;border-radius:99px;white-space:nowrap;",
    "background:rgba(239,68,68,.20);border:1px solid rgba(239,68,68,.55);color:#ffd0d0}",
    ".c5d-suro.off{background:#141416;border-color:#26262a}",
    ".c5d-suro.off .c5d-suro-d{background:#3f3f46;box-shadow:none}",
    ".c5d-suro.off .c5d-suro-l{color:#6b7280}",
    ".c5d-suro.off .c5d-suro-p{background:#1c1c1f;border-color:#2e2e33;color:#6b7280}",
    ".c5d-diagsec{min-width:0}",
    ".c5d-dtag{font-size:8.5px;font-weight:800;padding:2px 6px;border-radius:99px;background:#1c1c1c;border:1px solid #2f2f2f;color:#8b93a6;white-space:nowrap}",
    ".c5d-dtag.w{color:#ffd0d0;background:rgba(239,68,68,.14);border-color:rgba(239,68,68,.42)}",
    ".c5d-dtag.g{color:#c8f7d8;background:rgba(34,197,94,.14);border-color:rgba(34,197,94,.42)}",
    ".c5d-diag-h{display:flex;align-items:center;gap:6px;min-width:0;flex-wrap:wrap;padding-bottom:7px;border-bottom:1px solid #262626}",
    ".c5d-diag-n{font-size:13px;line-height:1;flex:none}",
    ".c5d-diag-h b{flex:1 1 auto;min-width:0;font-size:11px;font-weight:800;letter-spacing:-.01em;line-height:1.35}",
    ".c5d-diag-wk{font-size:8.5px;color:#6b7385;flex:none}",
    ".c5d-di{display:grid;grid-template-columns:7px minmax(0,1fr);gap:7px;align-items:start;padding:7px 0;",
    "border-top:1px solid rgba(255,255,255,.045);min-width:0}",
    ".c5d-di:first-of-type{border-top:0}",
    ".c5d-did{width:7px;height:7px;border-radius:50%;margin-top:4px;flex:none;background:#515151}",
    ".c5d-did.w{background:#ef4444;box-shadow:0 0 0 2px rgba(239,68,68,.18)}",
    ".c5d-did.i{background:#8b93a6}",
    ".c5d-did.g{background:#22c55e}",
    ".c5d-dib{min-width:0}",
    ".c5d-dib b{display:block;font-size:10.5px;font-weight:700;line-height:1.35;letter-spacing:-.01em;color:#e6e9f2;overflow-wrap:anywhere}",
    ".c5d-dib b b,.c5d-dib b strong{display:inline;color:#ffd0d0;font-weight:800}",   /* v159 — 제목 안 강조 <b> 는 줄바꿈 없이 인라인 */
    ".c5d-dib em b{display:inline;color:#f1f5f9;font-weight:800}",
    ".c5d-dib em{display:block;font-style:normal;font-size:9.5px;color:#8b93a6;line-height:1.45;margin-top:2px;overflow-wrap:anywhere}",
    ".c5d-diag-empty{min-width:0}",
    ".c5d-diag-empty b{display:block;font-size:11.5px;font-weight:800;letter-spacing:-.01em}",
    ".c5d-diag-empty span{display:block;font-size:9.5px;color:#8b93a6;line-height:1.5;margin-top:3px;overflow-wrap:anywhere}",
    ".c5d-diag-empty em{display:block;font-style:normal;font-size:9px;color:#6b7385;margin-top:5px}",

    /* 겨울 보약(스페셜 드링크) — 현황판 (#80719) */
    ".c5d-potsec{min-width:0}",
    ".c5d-potstat{background:#141414;border:1px solid #292929;border-radius:11px;padding:9px 10px;margin-top:8px;min-width:0;box-sizing:border-box}",
    ".c5d-potstat.on{border-color:rgba(239,68,68,.45);background:linear-gradient(180deg,rgba(239,68,68,.09),#141414 72%)}",
    ".c5d-potrow{display:flex;align-items:center;gap:6px;min-width:0;flex-wrap:wrap}",
    ".c5d-potbd{font-size:8px;font-weight:800;padding:2px 5px;border-radius:5px;background:#1c1c1c;border:1px solid #2f2f2f;color:#8b93a6;flex:none}",
    ".c5d-potbd.on{color:#fff;background:linear-gradient(180deg,#ef4444,#b91c1c);border-color:#ef4444}",
    ".c5d-potbd.on2{color:#ffe4e6;background:linear-gradient(180deg,#dc2626,#7f1d1d);border-color:rgba(239,68,68,.78)}",
    ".c5d-potnm{font-size:11.5px;font-weight:800;letter-spacing:-.01em;min-width:0;overflow-wrap:anywhere}",
    ".c5d-potlv{margin-left:auto;font-size:9.5px;font-weight:700;color:#ffc2c2;white-space:nowrap}",
    ".c5d-poteff{font-size:9.5px;color:#9aa2b4;line-height:1.45;margin-top:4px;overflow-wrap:anywhere}",
    ".c5d-potbar{height:5px;border-radius:99px;background:#1f1f1f;overflow:hidden;margin-top:6px}",
    ".c5d-potbar>i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#7f1d1d,#ef4444)}",
    ".c5d-potstat.on .c5d-potbar>i{background:linear-gradient(90deg,#7f1d1d,#ef4444)}",
    ".c5d-potwk{font-size:9.5px;color:#9aa2b4;line-height:1.5;margin-top:5px;overflow-wrap:anywhere}",
    ".c5d-potwk b{color:#ffd7d7;font-weight:700}",
    ".c5d-potwk b.ok{color:#86efac}",
    ".c5d-pots{display:grid;grid-template-columns:repeat(auto-fit,minmax(148px,1fr));gap:6px;margin-top:8px;min-width:0}",
    ".c5d-potd{background:#121212;border:1px solid #292929;border-radius:10px;padding:8px 9px;min-width:0;box-sizing:border-box}",
    ".c5d-potdh{display:flex;align-items:center;gap:5px;min-width:0;flex-wrap:wrap}",
    ".c5d-potdh b{font-size:10.5px;font-weight:800;letter-spacing:-.01em}",
    ".c5d-potk{font-size:8px;color:#8b93a6;border:1px solid #2f2f2f;border-radius:99px;padding:1px 5px;flex:none}",
    ".c5d-potbig{font-size:15px;font-weight:800;letter-spacing:.04em;color:#ffc2c2;margin-top:5px;line-height:1}",
    ".c5d-pottgt{font-size:10px;line-height:1.4;margin-top:4px;overflow-wrap:anywhere}",
    ".c5d-pottgt b{color:#ffd7d7;font-weight:800}",
    ".c5d-potcum{font-size:9px;color:#6b7385;margin-top:3px;line-height:1.4;overflow-wrap:anywhere}",
    /* v198 — 선인장 드링크 최적 조합 카드 */
    /* v255 — 겨울 보약: 상단 N주차 배지 + 이번 주 추천/목표 · 검빨 다크 적용 중 카드 */
    ".c5d-potrem{font-size:10.5px;font-weight:800;color:#ffc2c2;background:#1a1214;border:1px solid rgba(239,68,68,.42);border-radius:99px;padding:2px 8px;white-space:nowrap}",
    ".c5d-potwk2{background:#121212;border:1px solid rgba(239,68,68,.42);border-radius:11px;padding:9px 10px 8px;min-width:0;box-sizing:border-box}",
    ".c5d-potwk2h{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0}",
    ".c5d-potwk2h b{font-size:11.5px;font-weight:800;letter-spacing:-.01em;color:#ffe4e6}",
    ".c5d-wkb{font-size:10px;font-weight:800;color:#fff;background:linear-gradient(180deg,#ef4444,#b91c1c);border:1px solid #ef4444;border-radius:99px;padding:2px 8px;white-space:nowrap;flex:none}",
    ".c5d-potwk2d{margin-left:auto;font-size:9px;color:#8b93a6;white-space:nowrap}",
    ".c5d-potwk2r{display:flex;align-items:flex-start;gap:7px;margin-top:7px;min-width:0}",
    ".c5d-potwk2e{font-size:15px;line-height:1.15;flex:none}",
    ".c5d-potwk2m{flex:1 1 auto;min-width:0;display:flex;align-items:baseline;gap:6px;flex-wrap:wrap}",
    ".c5d-potwk2m em{font-style:normal;font-size:9.5px;font-weight:700;color:#9aa2b4;flex:none}",
    ".c5d-potwk2v{font-size:14px;font-weight:800;letter-spacing:-.02em;color:#ffe4e4;line-height:1.25;overflow-wrap:anywhere}",
    ".c5d-potwk2g{font-style:normal;font-size:11px;font-weight:800;color:#fca5a5;white-space:nowrap}",
    ".c5d-potwk2n{font-size:9px;color:#8b93a6;line-height:1.4;flex-basis:100%;overflow-wrap:anywhere}",
    ".c5d-potwk2p{font-size:9px;color:#8b93a6;line-height:1.45;margin-top:7px;padding-top:6px;border-top:1px solid rgba(255,255,255,.06);overflow-wrap:anywhere}",
    ".c5d-drink{background:#111;border:1px solid rgba(239,68,68,.45);border-radius:12px;padding:10px 10px 9px;margin-top:8px;min-width:0;box-sizing:border-box;background-image:linear-gradient(180deg,rgba(239,68,68,.07),rgba(17,17,17,0) 58%)}",
    ".c5d-drinkh{display:flex;align-items:center;gap:6px;min-width:0;flex-wrap:wrap}",
    ".c5d-drinkic{width:24px;height:24px;object-fit:contain;border-radius:6px;background:#0b0b0b;border:1px solid #2a2a2a;padding:2px;flex:none}",
    ".c5d-drinknm{font-size:12.5px;font-weight:800;letter-spacing:-.01em;color:#fff;min-width:0;overflow-wrap:anywhere}",
    ".c5d-drinklv{margin-left:auto;font-size:9.5px;font-weight:700;color:#ffc2c2;white-space:nowrap}",
    ".c5d-drinkexp{font-size:10.5px;font-weight:700;color:#cfd4e0;margin:5px 0 0 2px;letter-spacing:-.01em}",
    ".c5d-drinkbox{background:#1b1b1b;border:1px solid #2e2e2e;border-radius:11px;padding:4px 10px;margin-top:7px;min-width:0}",
    ".c5d-drinkol{font-size:11px;font-weight:700;color:#f1f3f8;line-height:1.45;padding:6px 0;border-top:1px solid rgba(255,255,255,.06);overflow-wrap:anywhere}",
    ".c5d-drinkol:first-child{border-top:0}",
    ".c5d-drinkcur{font-size:9.5px;color:#9aa2b4;line-height:1.6;margin-top:7px;padding-top:6px;border-top:1px solid rgba(255,255,255,.06);overflow-wrap:anywhere}",
    ".c5d-drinkcur b{color:#ffd7d7;font-weight:700}",
    ".c5d-drinkcur .mono{font-size:9px;color:#8b93a6}",
    ".c5d-potrec{background:#121212;border:1px solid rgba(239,68,68,.38);border-radius:11px;padding:9px 10px;margin-top:8px;min-width:0;box-sizing:border-box}",
    ".c5d-potrec-t{font-size:11.5px;font-weight:800;letter-spacing:-.01em;min-width:0;overflow-wrap:anywhere}",
    ".c5d-potrec-g{margin-left:auto;font-size:11px;font-weight:800;color:#fca5a5;white-space:nowrap}",
    ".c5d-potrec-main{font-size:12px;font-weight:800;color:#ffe4e4;margin-top:6px;line-height:1.45;overflow-wrap:anywhere}",
    ".c5d-potrec-main em{font-style:normal;color:#9aa2b4;font-weight:600;font-size:9.5px}",
    ".c5d-potrec-sub{font-size:9.5px;color:#9aa2b4;margin-top:3px;line-height:1.45;overflow-wrap:anywhere}",
    ".c5d-potrec-sub b{color:#ffd7d7}",
    ".c5d-potrec-sub em{font-style:normal;color:#7b8496}",
    ".c5d-potrec-alt{font-size:9.5px;color:#9aa2b4;margin-top:5px;line-height:1.5;overflow-wrap:anywhere}",
    ".c5d-potrec-alt b{color:#e7ebf3;font-weight:700}",
    ".c5d-potrec-base{font-size:9px;color:#7b8496;margin-top:6px;padding-top:5px;border-top:1px solid rgba(255,255,255,.06);line-height:1.45;overflow-wrap:anywhere}",
    ".c5d-potrec-base b{color:#cfd4e0;font-weight:700}",
    ".c5d-potwrow{display:grid;grid-template-columns:78px minmax(0,1fr);gap:7px;padding:6px 0;border-top:1px solid rgba(255,255,255,.05);min-width:0}",
    ".c5d-potwrow:first-child{border-top:0}",
    ".c5d-potwrow.cur{background:rgba(239,68,68,.09);border-radius:8px;padding-left:6px;padding-right:6px}",
    ".c5d-potwc .mono{display:block;font-size:10px;font-weight:800;color:#cfd4e0}",
    ".c5d-potwc em{display:block;font-style:normal;font-size:8.5px;color:#6b7385;margin-top:1px;line-height:1.3}",
    ".c5d-potwb{min-width:0}",
    ".c5d-potwl{font-size:10px;line-height:1.5;overflow-wrap:anywhere}",
    ".c5d-potwl b{color:#e7ebf3;font-weight:700}",
    ".c5d-potwl span{color:#6b7385;font-size:9px}",
    ".c5d-potd2{margin-top:9px;min-width:0}",
    ".c5d-potd2:first-child{margin-top:0}",
    ".c5d-potr{display:grid;grid-template-columns:18px minmax(0,1fr) auto;gap:7px;align-items:center;padding:6px 0;",
    "border-top:1px solid rgba(255,255,255,.05);min-width:0}",
    ".c5d-potrn{width:18px;height:18px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;",
    "font-size:8.5px;font-weight:700;color:#0c0c0c;background:linear-gradient(180deg,#ef4444,#b91c1c);flex:none}",
    ".c5d-potrnm{font-size:10.5px;font-weight:600;line-height:1.3;min-width:0;overflow-wrap:anywhere}",
    ".c5d-potrnm em{display:block;font-style:normal;font-size:9px;color:#6b7385;margin-top:1px}",
    ".c5d-potrv{text-align:right;white-space:nowrap}",
    ".c5d-potrv b{display:block;font-size:10.5px;color:#ffc2c2;font-weight:800}",
    ".c5d-potrv em{display:block;font-style:normal;font-size:8.5px;color:#6b7385;margin-top:1px}",

    /* 6차 코어 추천 — 3열 × 2줄 콤팩트 타일 (#80707) */
    ".c5d-sixs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-top:8px;",
    "width:100%;max-width:100%;min-width:0;box-sizing:border-box}",
    ".c5d-six{border:1px solid #292929;border-radius:10px;background:#121212;padding:6px 6px 7px;",
    "min-width:0;display:flex;flex-direction:column;box-sizing:border-box}",
    ".c5d-six.now{border-color:rgba(239,68,68,.55);background:linear-gradient(180deg,rgba(239,68,68,.1),#121212 66%);",
    "box-shadow:inset 0 0 0 1px rgba(239,68,68,.12)}",
    ".c5d-sixh{display:flex;align-items:center;gap:3px;min-width:0}",
    ".c5d-sixh .c5d-st{font-size:7.5px;padding:1px 4px;flex:none;letter-spacing:-.02em}",
    ".c5d-sixlv{margin-left:auto;font-size:8px;color:#ffc2c2;font-weight:700;white-space:nowrap;",
    "letter-spacing:-.03em;overflow:hidden;min-width:0}",
    ".c5d-sixi{display:flex;align-items:center;justify-content:center;margin:6px 0 4px;min-width:0}",
    ".c5d-sixi .c5d-ski{width:28px;height:28px;margin:0;border-radius:6px;font-size:11px}",
    ".c5d-sixn{font-size:9.5px;font-weight:800;letter-spacing:-.02em;line-height:1.25;text-align:center;color:#e6e9f2;",
    "display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;",
    "word-break:keep-all;overflow-wrap:anywhere;min-height:2.5em;min-width:0}",
    ".c5d-sixc{margin-top:auto;padding-top:5px;border-top:1px solid #202020;font-size:8px;color:#9aa2b4;",
    "text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;",
    "font-family:'JetBrains Mono',ui-monospace,Menlo,monospace;letter-spacing:-.02em}",
    ".c5d-sixc b{color:#ffc2c2;font-weight:700}",
    ".c5d-sixnone{grid-column:1/-1}",
    ".c5d-hexacc{margin-top:6px}",
    ".c5d-hexacc>summary{align-items:center}",
    ".c5d-hexn{width:20px;height:20px;border-radius:6px;display:inline-flex;align-items:center;justify-content:center;",
    "font-family:'JetBrains Mono',monospace;font-size:10px;font-weight:800;color:#0c0c0c;",
    "background:linear-gradient(180deg,#ef4444,#b91c1c);flex:none}",
    ".c5d-hexsum{flex:1 1 auto;min-width:0;font-size:10.5px;font-weight:700;color:#dfe4ee;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    ".c5d-hexmeta{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:6px;font-size:9px;color:#8b93a6}",
    ".c5d-hexmeta b{color:#ffc2c2}",
    ".c5d-ch{display:inline-flex;align-items:center;gap:4px}",
    ".c5d-ch b{font-weight:600}",
    ".c5d-fc{display:inline-flex;align-items:center;gap:4px}",
    ".c5d-lchip{display:inline-flex;align-items:center;gap:5px;font-size:9.5px;line-height:1.2;",
    "padding:4px 6px;border-radius:7px;background:#171717;border:1px solid #2f2f2f;color:#cfd4e0;white-space:nowrap}",
    ".c5d-lchip b{font-weight:700}",
    ".c5d-lchip em{font-style:normal;font-size:8px;color:#6b7385}",
    ".c5d-core .c5d-ski{width:16px;height:16px}",
    /* 넓은 화면 */
    "@media (min-width:720px){",
    ".c5d-abs{grid-template-columns:repeat(2,minmax(0,1fr))}",
    ".c5d-duo{grid-template-columns:repeat(2,minmax(0,1fr))}",
    ".c5d-chipw{gap:5px}",
    "}",
    /* ── 트랙3 보정: 헥사 타일 대체글자 · 극소 글씨/저대비 · 모바일 터치 ── */
    ".c5hx-fb{font-style:normal;display:none;align-items:center;justify-content:center;font-size:11px;font-weight:800;color:#e9ebf2;line-height:1}",
    ".c5d-etal{font-size:10px;color:#aeb5c4}",
    ".c5d-etam{font-size:10px;color:#9aa2b4;white-space:normal;overflow:visible;text-overflow:clip;line-height:1.35}",
    ".c5d-etac{padding:7px 6px 6px}",
    ".c5d-ss{font-size:11px;color:#8b93a6}",
    ".c5d-snote{font-size:11px;color:#9aa2b4}",
    ".c5d-dib em{font-size:10.5px;color:#9aa2b4}",
    ".c5d-diag-wk{font-size:10px;color:#98a0b3}",
    ".c5d-poteff,.c5d-potwk{font-size:10.5px;color:#aeb5c4}",
    ".c5d-potcum{font-size:10px;color:#8b93a6}",
    ".c5d-potwc em{font-size:10px;color:#8b93a6}",
    ".c5d-potwl span{color:#98a0b3;font-size:10px}",
    ".c5d-potrnm em{font-size:10px;color:#9aa2b4}",
    ".c5d-potrv em{font-size:10px;color:#9aa2b4}",
    ".c5d-sixh .c5d-st{font-size:10px}",
    ".c5d-sixlv{font-size:10px}",
    ".c5d-sixc{font-size:10px;color:#aeb5c4}",
    ".c5d-sixn{font-size:10.5px}",
    ".c5d-sylv,.c5d-sypct{font-size:10px}",
    ".c5d-syeta,.c5d-syetad,.c5d-sydays{font-size:10px;color:#aeb5c4}",
    ".c5d-cp2s{font-size:10px;color:#aeb5c4;opacity:1}",
    ".c5d-cp2n{font-size:10.5px}",
    ".c5d-sub2,.c5d-note2{font-size:10.5px;color:#aeb5c4}",
    ".c5d-stageline{font-size:10.5px;color:#aeb5c4}",
    ".c5d-foot{font-size:11px;color:#8b93a6}",
    ".c5hx-fx{font-size:10px;color:#8b93a6}",
    ".c5hx-kv{font-size:10.5px;color:#aeb5c4}",
    ".c5hx-foot{font-size:10.5px;color:#8b93a6}",
    ".c5hx-sum2{font-size:10.5px;color:#9aa2b4}",
    ".c5d-ski-t{font-size:10px}",
    ".c5hx-b{font-size:11px;min-height:32px;padding:6px 10px}",
    ".c5hx-reset{width:32px;height:32px}",
    ".c5d-foldbtn{min-height:36px}",
    "@media (pointer:coarse){",
    ".c5d-manin,.c5hx-num{font-size:16px}",
    ".c5d-manbtn{min-height:40px;padding:0 12px}",
    ".c5hx-b{min-height:40px}",
    ".c5d-foldbtn{min-height:44px}",
    ".c5hx-t{max-width:44px}",
    "}"
  ].join("");

  /* 38차 — 📅 시즌 일정 캘린더 진입 카드 */
  CSS += [
    ".c5d-calcard{display:grid;gap:8px}",
    ".c5d-calnext{display:flex;align-items:center;gap:7px;flex-wrap:wrap;min-width:0}",
    ".c5d-calcap{font-size:9.5px;font-weight:800;color:#fda4af;background:rgba(239,68,68,.12);border:1px solid rgba(239,68,68,.32);border-radius:5px;padding:2px 6px;line-height:1.1;white-space:nowrap}",
    ".c5d-calwhen{font-size:10px;font-weight:700;color:#e9ebf2;font-variant-numeric:tabular-nums;white-space:nowrap}",
    ".c5d-calt{font-size:11.5px;font-weight:800;color:#eef1f7;letter-spacing:-.01em;min-width:0}",
    ".c5d-calbtn{display:inline-flex;align-items:center;justify-content:center;gap:5px;width:100%;min-height:40px;padding:9px 10px;border-radius:10px;background:#1b1216;border:1px solid rgba(239,68,68,.42);color:#ffd0d0;font-size:12px;font-weight:800;cursor:pointer;-webkit-tap-highlight-color:transparent}",
    ".c5d-calbtn:active{background:#2a1418}",
    ".c5d-calhint{font-size:10px;color:#8b93a6;line-height:1.5}",
    ".c5d-calhint b{color:#dfe4ee}"
  ].join("");

  /* ── 재점검 트랙3: 이름 잘림 해소 · 선택됨 텍스트 · 약어 툴팁 · 코멘트 스크롤 · 캘린더 행 ── */
  CSS += [
    ".c5d-wmeta{white-space:normal;overflow:visible;text-overflow:clip;line-height:1.35}",
    ".c5d-cp2n{white-space:normal;overflow:visible;text-overflow:clip;line-height:1.15;word-break:keep-all;overflow-wrap:anywhere}",
    /* 긴 스킬명 1줄 … 말줄임 + 탭/호버 시 전체 표시 */
    ".c5d-sixn{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;cursor:pointer;display:block}",
    ".c5d-sixn.open{white-space:normal;overflow:visible;word-break:keep-all;overflow-wrap:anywhere}",
    ".c5d-chipw-core .c5d-chip{max-width:100%;cursor:pointer}",
    ".c5d-chipw-core .c5d-chip span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}",
    ".c5d-chipw-core .c5d-chip.open span{white-space:normal;overflow:visible;word-break:keep-all;overflow-wrap:anywhere}",
    ".c5d-cp2s{white-space:normal;overflow:visible;text-overflow:clip;line-height:1.2}",
    ".c5d-tb em{white-space:normal;overflow:visible;text-overflow:clip;line-height:1.12;font-size:8.5px;letter-spacing:-.03em;word-break:keep-all;overflow-wrap:anywhere}",
    ".c5d-tbsel{display:block;font-style:normal;font-size:7.5px;font-weight:800;line-height:1;color:#ffd0d0;background:rgba(239,68,68,.2);border:1px solid rgba(239,68,68,.45);border-radius:99px;padding:1px 3px;margin-top:1px}",
    ".c5d-jpick{align-items:stretch}",
    ".c5d-jsel{font-size:12.5px;padding:7px 8px;min-width:0;text-overflow:ellipsis}",
    ".c5d-jsel-job{flex:1.6 1 0;min-width:0}",
    ".c5d-jpcur{flex:1 1 100%;display:flex;align-items:center;gap:5px;flex-wrap:wrap;font-size:10.5px;color:#aeb5c4;line-height:1.3;min-width:0}",
    ".c5d-jpcur b{color:#ffd0d0;font-weight:800}",
    ".c5d-jpcur em{font-style:normal;color:#8b93a6;font-size:9.5px}",
    ".c5d-jpck{display:inline-flex;align-items:center;gap:2px;font-size:9px;font-weight:800;color:#052b1a;background:linear-gradient(180deg,#4ade80,#16a34a);border:1px solid #22c55e;border-radius:99px;padding:2px 6px;line-height:1}",
    "@media (max-width:430px){.c5d-jpick{flex-direction:column}.c5d-jsel,.c5d-jsel-job{flex:1 1 auto;width:100%}}",
    /* 42차 — 직업군/직업 라벨 + 직업 검색 */
    ".c5d-jrow{display:flex;align-items:center;gap:6px;min-width:0;flex:1 1 100%}",
    ".c5d-jlab{flex:none;font-size:10px;font-weight:800;color:#98a0b3;letter-spacing:-.02em;white-space:nowrap;min-width:34px}",
    ".c5d-jfrow{margin-top:2px}",
    ".c5d-jfind{flex:1 1 auto;min-width:0;min-height:44px;padding:7px 10px;border-radius:8px;border:1px solid #343434;background:#1b1b1b;color:#eef1f7;font-family:inherit;font-size:16px;line-height:1.2}",
    ".c5d-jfind::placeholder{color:#6f778a;font-size:12.5px}",
    ".c5d-jfind:focus{outline:none;border-color:#da2727}",
    ".c5d-jhits{display:flex;flex-wrap:wrap;gap:5px;flex:1 1 100%;min-width:0}",
    ".c5d-jhits:empty{display:none}",
    ".c5d-jhit{display:inline-flex;align-items:center;gap:4px;font:inherit;font-size:11.5px;font-weight:800;color:#dbe1ee;",
    "background:#1e1e1e;border:1px solid #393939;border-radius:99px;padding:8px 12px;min-height:40px;cursor:pointer}",
    ".c5d-jhit em{font-style:normal;font-size:9px;font-weight:700;color:#8b93a6}",
    ".c5d-jhit.on{background:rgba(225,29,72,.2);border-color:#e11d48;color:#fecdd3}",
    ".c5d-jnone{font-size:10.5px;color:#8b93a6}",
    /* 52차 (v131 P1) — 직업 검색 결과가 «0건»일 때 이전 직업 상세 접기 안내 */
    ".c5d-jempty{padding:10px 12px;border-radius:8px;border:1px dashed #3a3a3a;background:#161616;",
    "color:#c3cad8;font-size:11.5px;line-height:1.5;margin-bottom:8px}",
    ".c5d-jempty b{color:#fecdd3}",
    "@media (max-width:359px){.c5d-jpick{min-width:0;max-width:100%}.c5d-jrow{flex-wrap:wrap;flex:1 1 100%;min-width:0;max-width:100%}.c5d-jlab{flex:1 1 100%;min-width:0}.c5d-jsel,.c5d-jsel-job{flex:1 1 100%;min-width:0;max-width:100%;width:100%}}",
    ".c5d-lkslot{font-size:9.5px;color:#8b93a6;line-height:1.45;margin:-1px 0 6px;word-break:keep-all}",
    ".c5d-lkslot b{color:#ffc2c2}",
    /* 코어·링크·코어 타일 — 긴 이름은 1줄 … 말줄임, 탭하면 전체 펼침 */
    ".c5d-card,.c5d-hcard,.c5d-note{min-width:0;max-width:100%;box-sizing:border-box;overflow-wrap:anywhere}",
    ".c5d-six{min-width:0;overflow:hidden}",
    ".c5d-six[data-hx=\"six\"]{cursor:pointer}",
    ".c5d-six[data-hx=\"six\"]:focus-visible{outline:2px solid #ef4444;outline-offset:1px}",
    ".c5d-sixn{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;min-height:0;line-height:1.3;cursor:pointer}",
    ".c5d-sixn.open{white-space:normal;overflow:visible;word-break:keep-all;overflow-wrap:anywhere}",
    ".c5d-core{max-width:100%;min-width:0;overflow:hidden;cursor:pointer}",
    ".c5d-core .c5d-cname{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;line-height:1.25}",
    ".c5d-core.open .c5d-cname{white-space:normal;overflow:visible;word-break:keep-all;overflow-wrap:anywhere}",
    ".c5d-det.c5hx-fold>summary{display:grid!important;grid-template-columns:minmax(0,1fr) auto;align-items:center;column-gap:8px;row-gap:5px;padding:12px}",
    ".c5d-det.c5hx-fold>summary b{font-family:inherit;font-size:11.5px;font-weight:800;letter-spacing:-.01em;color:#dfe4ee;background:none;border:0;border-radius:0;padding:0;white-space:normal;line-height:1.3}",
    ".c5d-kgrid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin:8px 0 10px}",
    "@media (max-width:480px){.c5d-kgrid{grid-template-columns:repeat(2,minmax(0,1fr))}}",
    ".c5d-kchip{display:flex;flex-direction:column;align-items:center;text-align:center;gap:5px;padding:9px 6px 8px;border-radius:10px;background:#161616;border:1px solid #303030;min-width:0}",
    ".c5d-kchip.none{opacity:.55;border-style:dashed}",
    /* v214 — 핵심 4스킬 배지: 어빌리티 유니크·레전드리 배지(.c5d-grade)와 같은 알약형을 그대로 쓰고, 역할별 색만 덮어요 */
    ".c5d-ktag{margin-left:0}",
    ".c5d-ktag.k-main{background:rgba(248,113,113,.16);color:#ff9b9b;border-color:rgba(248,113,113,.42)}",
    ".c5d-ktag.k-bind{background:rgba(167,139,250,.16);color:#d2c4ff;border-color:rgba(167,139,250,.42)}",
    ".c5d-ktag.k-iframe{background:rgba(52,211,153,.16);color:#6ee7b7;border-color:rgba(52,211,153,.42)}",
    ".c5d-ktag.k-dash{background:rgba(56,189,248,.16);color:#7dd3fc;border-color:rgba(56,189,248,.42)}",
    ".c5d-ksub{font-size:9px;font-weight:700;opacity:.85}",
    ".c5d-kico{display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px}",
    ".c5d-kico .c5d-ski{width:28px;height:28px;margin:0;border-radius:6px}",
    ".c5d-kno{display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:6px;background:#1e1e1e;color:#6b7385;font-size:12px;font-weight:800}",
    ".c5d-kchip b{font-size:11px;font-weight:700;color:#f1f4fa;line-height:1.25;word-break:keep-all;overflow-wrap:anywhere;max-width:100%}",
    ".c5d-kchip.none b{color:#7c8398;font-weight:600}",
    ".c5d-sixc{white-space:normal;overflow:visible;text-overflow:clip;line-height:1.3;overflow-wrap:anywhere}",
    ".c5d-sixlv{overflow:visible}",
    ".c5d-cc b{white-space:normal;overflow:visible;text-overflow:clip;line-height:1.3;overflow-wrap:anywhere}",
    ".c5d-lk .c5d-chipw{grid-template-columns:repeat(auto-fill,minmax(72px,1fr));gap:4px}",
    ".c5d-lchip{display:flex;flex-direction:column;align-items:center;text-align:center;white-space:normal;min-height:42px;justify-content:flex-start}",
    ".c5d-lchip b{white-space:normal;overflow:visible;text-overflow:clip;line-height:1.18;overflow-wrap:anywhere;font-size:9px}",
    ".c5d-lchip em{white-space:normal;overflow:visible;text-overflow:clip;line-height:1.15;overflow-wrap:anywhere;font-size:8px}",
    ".c5d-hexsum{white-space:normal;overflow:visible;text-overflow:clip;line-height:1.3}",
    ".c5hx-kv{white-space:normal;overflow-wrap:anywhere}",
    /* 6차 강화 타일 아래 코어명 상시 표시 */
    ".c5hx-grid{align-items:start}",
    ".c5hx-cell{flex-direction:column;align-items:center;justify-content:flex-start;gap:2px}",
    ".c5hx-twrap{position:relative;display:flex;align-items:center;justify-content:center;width:100%;min-width:0}",
    ".c5hx-nm{display:block;width:100%;font-size:8.5px;font-weight:600;line-height:1.2;color:#b6bcc9;text-align:center;word-break:keep-all;overflow-wrap:anywhere;margin-top:1px}",
    ".c5hx-ont{display:inline-block;font-size:8px;font-weight:800;color:#ffd0d0;background:rgba(239,68,68,.16);border:1px solid rgba(239,68,68,.45);border-radius:99px;padding:1px 4px;line-height:1;margin-top:1px}",
    /* 선택 상태 텍스트 배지 */
    ".c5hx-on{display:inline-block;margin-left:4px;font-size:8px;font-weight:800;line-height:1;padding:1px 4px;border-radius:99px;background:rgba(255,255,255,.2);color:#fff;vertical-align:1px}",
    ".c5hx-b.on .c5hx-on,.c5hx-mode.on .c5hx-on{background:#fff;color:#b91c1c}",
    ".c5hx-fst{font-size:8px;font-weight:800;line-height:1;padding:1px 4px;border-radius:99px;margin-left:3px;background:#1c1c1c;border:1px solid #2f2f2f;color:#8b93a6}",
    ".c5hx-fst.on{background:rgba(239,68,68,.16);border-color:rgba(239,68,68,.45);color:#ffd0d0}",
    ".c5hx-lbsub{display:block;font-size:8.5px;font-weight:500;color:#6b7385;line-height:1.35;margin-top:1px}",
    ".c5hx-selb{display:inline-block;font-size:8px;font-weight:800;color:#052b1a;background:linear-gradient(180deg,#4ade80,#16a34a);border-radius:99px;padding:1px 5px;margin-left:5px;vertical-align:1px}",
    ".c5hx-acc{white-space:normal;overflow-wrap:anywhere}",
    /* 약어 툴팁 밑줄 + 용어 풀이 카드 */
    ".c5d-abbr{border-bottom:none!important;text-decoration:none!important;-webkit-text-decoration:none!important;cursor:help}",
    ".c5d-gloss{margin-top:2px;display:grid;grid-template-columns:repeat(auto-fit,minmax(146px,1fr));gap:4px 8px}",
    ".c5d-gloss div{font-size:9.5px;line-height:1.4;color:#9aa2b4;min-width:0;overflow-wrap:anywhere}",
    ".c5d-gloss b{color:#dfe4ee;font-weight:800;margin-right:4px}",
    /* 오늘의 코멘트 목록 — 길어지면 200px 안에서 스크롤 */
    ".c5d-diag-list{max-height:200px;overflow-y:auto;padding-right:4px;-webkit-overflow-scrolling:touch;scrollbar-width:thin;scrollbar-color:#3f3f3f transparent}",
    ".c5d-diag-list::-webkit-scrollbar{width:5px}",
    ".c5d-diag-list::-webkit-scrollbar-thumb{background:#3f3f3f;border-radius:99px}",
    /* v159 — 오늘의 코멘트 3칸 높이 유지 + 4개 이상 넘칠 때만 «▾ 아래로 스크롤해서 더 보기» (아이템 탭과 같은 페이드)
       v190 — 페이드 문구가 본문 마지막 줄 위에 겹치던 문제: 아래쪽 흐림은 목록 mask 로만 주고,
       문구는 목록 아래 별도 줄로 내려 본문과 겹치지 않게 함(최하단 도달 시 .at-end 로 페이드·문구 숨김) */
    ".c5d-diag-wrap{position:relative;min-width:0}",
    ".c5d-diag-wrap.has-more .c5d-diag-list{-webkit-mask-image:linear-gradient(180deg,#000 calc(100% - 22px),rgba(0,0,0,0) 100%);mask-image:linear-gradient(180deg,#000 calc(100% - 22px),rgba(0,0,0,0) 100%)}",
    ".c5d-diag-fade{display:flex;align-items:center;justify-content:center;min-height:14px;margin-top:2px;font-size:10px;font-weight:700;line-height:1.4;color:#94a3b8;pointer-events:none;transition:opacity .15s ease}",
    ".c5d-diag-fade.at-end{opacity:0}",
    ".c5d-diag-fade.hide{display:none}",
    /* 시즌 캘린더 — 오늘의 코멘트 아래 컴팩트 액션 행 */
    ".c5d-calsec{margin-top:8px}",
    ".c5d-calrow{display:flex;align-items:center;gap:8px;flex-wrap:wrap;background:#141414;border:1px solid #292929;border-radius:11px;padding:8px 10px;min-width:0}",
    ".c5d-calb{flex:1 1 160px;min-width:0;display:flex;flex-direction:column;gap:2px}",
    ".c5d-caldt{font-size:10.5px;font-weight:800;color:#dfe4ee;letter-spacing:-.01em;line-height:1.3}",
    ".c5d-calnm{font-size:9.5px;color:#8b93a6;line-height:1.35;overflow-wrap:anywhere}",
    ".c5d-calgo{flex:none;display:inline-flex;align-items:center;justify-content:center;gap:5px;min-height:36px;padding:7px 11px;border-radius:9px;background:#1b1216;border:1px solid rgba(239,68,68,.45);color:#ffd0d0;font:inherit;font-size:11.5px;font-weight:800;cursor:pointer;-webkit-tap-highlight-color:transparent;white-space:nowrap}",
    ".c5d-calgo:active{background:#2a1418}",
    ".c5d-pass .c5d-passbm{width:14px;height:14px;border-radius:4px;object-fit:contain;display:block;margin:0;flex:none}",
    ".c5d-sun{margin:0 0 8px;padding:9px 10px;border-radius:10px;background:linear-gradient(135deg,rgba(251,191,36,.12),rgba(239,68,68,.06));border:1px solid rgba(251,191,36,.4)}",
    ".c5d-sun-h{display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:5px}",
    ".c5d-sun-t{font-size:11.5px;font-weight:800;color:#fde68a;letter-spacing:-.01em}",
    ".c5d-sun-d{font-size:9.5px;font-weight:700;color:#fbbf24;white-space:nowrap}",
    ".c5d-sun-img{display:block;width:100%;height:190px;object-fit:cover;object-position:top center;border-radius:8px;background:#0f0f0f;border:1px solid rgba(255,255,255,.08);margin:0 0 6px}",
    ".c5d-sun-ul{margin:0;padding-left:14px;font-size:10.5px;line-height:1.45;color:#eef1f6}",
    ".c5d-sun-ul li{margin:1px 0}",
    ".c5d-sun-tip{margin-top:6px;padding:6px 8px;border-radius:8px;background:rgba(17,17,17,.72);border:1px solid rgba(251,191,36,.25);font-size:10.5px;line-height:1.45;color:#fef3c7}",
    ".c5d-sun-tip b{color:#fbbf24;margin-right:4px}",
    ".c5d-sun-go{display:inline-flex;align-items:center;justify-content:center;gap:5px;width:100%;margin-top:7px;padding:8px 10px;border-radius:9px;background:linear-gradient(180deg,#3a1418,#221013);border:1px solid #ef4444;color:#ffe1e1;font:inherit;font-size:11.5px;font-weight:800;cursor:pointer;-webkit-tap-highlight-color:transparent}",
    ".c5d-sun-go:active{background:#47161c}",
    ".c5d-sun-src{display:inline-block;margin-top:6px;font-size:10px;font-weight:700;color:#fbbf24;text-decoration:underline;text-underline-offset:2px}",
    /* v254 — 📊 큐브 확률 보기 아코디언 + 공지형 표 */
    ".c5d-sun-prob{margin-top:6px;border-radius:8px;background:rgba(17,17,17,.72);border:1px solid rgba(251,191,36,.25)}",
    ".c5d-sun-prob>summary{list-style:none;display:flex;align-items:center;justify-content:space-between;gap:6px;min-height:36px;padding:6px 9px;cursor:pointer;font-size:11px;font-weight:800;color:#fde68a;-webkit-tap-highlight-color:transparent}",
    ".c5d-sun-prob>summary::-webkit-details-marker{display:none}",
    ".c5d-sun-prob>summary .ar{width:16px;height:16px;font-size:0;line-height:0;color:transparent;flex:none;transition:transform .18s ease;background:center/16px 16px no-repeat url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='%23fbbf24' stroke-width='2.1' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M3.5 6l4.5 4.5L12.5 6'/%3E%3C/svg%3E\")}",
    ".c5d-sun-prob[open]>summary .ar{transform:rotate(180deg)}",
    ".c5d-sun-ptw{margin:0 8px;overflow-x:auto;-webkit-overflow-scrolling:touch}",
    ".c5d-sun-pt{width:100%;border-collapse:collapse;table-layout:fixed;font-size:10px;line-height:1.3}",
    ".c5d-sun-pt th,.c5d-sun-pt td{padding:5px 2px;border-bottom:1px solid rgba(255,255,255,.07);text-align:center;white-space:nowrap;font-variant-numeric:tabular-nums}",
    ".c5d-sun-pt th{font-size:9px;font-weight:800;color:#fbbf24;border-bottom:1px solid rgba(251,191,36,.35)}",
    ".c5d-sun-pt th.k,.c5d-sun-pt td.k{width:35%;text-align:left;padding-left:1px;color:#eef1f6;font-weight:700}",
    ".c5d-sun-pt td.v{color:#fef3c7;font-weight:700}",
    ".c5d-sun-pt td.v.na{color:#6b7385;font-weight:600}",
    ".c5d-sun-pt tbody tr:last-child td{border-bottom:0}",
    ".c5d-sun-ptn{margin:5px 9px 8px;font-size:8.5px;line-height:1.45;color:#9aa2b4;word-break:keep-all}",
    "@media (pointer:coarse){",
    ".c5d-calgo{min-height:44px}",
    ".c5d-pass .c5d-passbm{width:16px;height:16px;border-radius:5px}",
    "}"
  ].join("");

  /* ── 40차 P0 #7 — 터치 · 가독성 · 빨강 포커스 · 데스크톱 2컬럼 ── */
  CSS += [
    ":where(.c5d button,.c5d a,.c5d summary,.c5d [tabindex]):focus-visible{outline:2px solid rgba(239,68,68,.55);outline-offset:2px}",
    ".c5d{font-size:15px;word-break:keep-all;font-variant-numeric:tabular-nums}",
    ".c5d-note,.c5d-sub2,.c5d-snote,.c5d-pbf,.c5d-etam,.c5d-kv2,.c5d-calhint,.c5d-caldt,.c5d-calnm,.c5d-sixc,.c5d-ccu,.c5d-det>summary i{font-size:12px;line-height:1.5}",
    ".c5d-ct,.c5d-big i,.c5d-pc,.c5d-qc,.c5d-dtag,.c5d-diw,.c5d-scond,.c5d-cnt,.c5d-st,.c5d-pass{font-variant-numeric:tabular-nums}",
    ".c5hx-num,.c5d-manin{font-size:16px}",     /* iOS 입력 확대 방지 */
    ".c5d .cm{font-size:12px;line-height:1.5}",
    ".c5d .badge,.c5d .c5d-st,.c5d .c5d-pass,.c5d .c5d-dtag{font-size:11px}",
    ".c5d-tb em{font-size:10px}",     /* 티어 스트립 이름 — 8.5px → 10px */
    "@media (pointer:coarse){",
    ".c5d-calgo,.c5d-calbtn,.c5d-beam,.c5d-foldbtn,.c5d-manbtn,.c5d-det>summary{min-height:44px}",
    ".c5d .cref,.c5d-b .c5d-x{min-width:44px;min-height:44px}",
    "}",
    "@media (min-width:1024px){",
    ".c5d{max-width:1200px;margin:0 auto}",
    ".c5d-top2{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:12px;align-items:start}",
    ".c5d-top2>*{margin-top:0!important}",
    ".c5d-steps,.c5d-prog{grid-column:1/-1}",
    "}",
    "@media (min-width:1100px){",
    "#p3 .c5r{display:grid;grid-template-columns:320px minmax(0,1fr);column-gap:16px;align-items:start}",
    "#p3 .c5r>.c5r-intro,#p3 .c5r>.c5r-spec{grid-column:1}",
    "#p3 .c5r>.c5r-sec{grid-column:2}",
    "#p3 .c5r-spec{position:sticky;top:204px;z-index:4}",   /* 고정 헤더(약 196px) 아래에 붙게 */
    "}"
  ].join("");

  /* ── 트랙1 P1 마무리: 터치 타깃 44px · 가로 넘침 · 작은 회색 글자 (v121) ── */
  CSS += [
    /* 터치 타깃 — 티어 스트립·칩·스텝 행·달력 이동 같은 손가락 대상 */
    "@media (pointer:coarse){",
    ".c5d-tb,[data-c5spec-ps],.c5d-calgo,.c5d-calbtn,.c5d-det>summary,.c5d-step>summary,.c5d .crow{min-height:44px}",
    ".c5d-tb{padding:6px 2px}",
    ".c5d-manbtn,.c5hx-b{min-height:44px}",
    ".c5d-ul li{padding-top:5px;padding-bottom:5px}",
    "}",
    /* 가로 넘침 — 표·칩줄·시퀀스는 카드 안에서만 흐르고 넘치면 스크롤 */
    ".c5d-flow,.c5d-chipw,.c5d-chipw-core,.c5d-ul,.c5d-note{max-width:100%;min-width:0;overflow-wrap:anywhere}",
    ".c5d-seq .c5d-flow{flex-wrap:wrap;row-gap:4px}",
    ".c5d-cfw{max-width:100%}",
    ".c5d-tiers-rank{font-size:11px;line-height:1.55;color:#a7aebd;word-break:keep-all;overflow-wrap:anywhere}",
    /* 플로팅 뒤로가기·TOP 버튼이 마지막 줄을 가리지 않게 모바일에서만 바닥 여백 */
    "@media (max-width:460px),(pointer:coarse){",
    "#p1,#p4,#p5{padding-bottom:calc(86px + env(safe-area-inset-bottom,0px))}",
    "}",
    /* 작은 회색 글자 — 대비·크기 보정(10px 미만 메타는 11px, 회색은 한 단계 밝게) */
    ".c5d-lkslot,.c5d-ksub,.c5d-potcum,.c5d-potwc em,.c5d-potwl span,.c5d-potrnm em,.c5d-potrv em,.c5d-mannt,.c5hx-fx,.c5d-sixc{font-size:11px;color:#a7aebd}",
    ".c5d-note,.c5d-sub2,.c5d-note2,.c5d-pbf,.c5d-poteff,.c5d-potwk{color:#b4bbc9}",
    ".c5d-stepfoot,.c5d-stageline,.c5d-syeta,.c5d-syetad,.c5d-sydays{font-size:11px;color:#a7aebd}"
  ].join("");


  /* ── 트랙1 v122: 남은 터치 타깃 44px · 작은 회색 글자 대비/크기 (모바일 실폭 포함) ── */
  CSS += [
    "@media (pointer:coarse),(max-width:640px){",
    ".c5hx-reset{width:44px;height:44px}",
    ".c5hx-apply,.c5hx-mode,.c5hx-lockb,.c5hx-f,.c5hx-off,.c5d-jpmy,.c5d-jpj,.c5d-jps{min-height:44px}",
    ".c5hx-apply,.c5hx-f,.c5hx-off,.c5hx-mode,.c5hx-lockb{padding:8px 10px}",
    ".c5d-jpj{padding:8px 10px}",
    "}",
    /* 작은 회색 보조 글자 — 최소 11.5~12px · 색 한 단계 밝게 */
    ".c5hx-sum2,.c5hx-kv,.c5hx-foot,.c5hx-fx,.c5d-snote,.c5d-tiers-h,.c5d-de-b,.c5d-lknote,.c5hx-selr,.c5d-gemd,.c5d-chartnote,.c5d-jnone,.c5d-jpcur,.c5d-calhint,.c5d-ss,.c5d-qc,.c5d-etal,.c5d-etam{font-size:12px;color:#aab3c5}",
    ".c5hx-lb,.c5hx-now,.c5d-hxr,.c5d-potlv,.c5d-sylv,.c5d-sypct,.c5d-syetad,.c5d-sydays,.c5d-calcap,.c5d-calwhen,.c5d-jlab,.c5d-calhint b{font-size:11.5px;color:#aab3c5}",
    ".c5hx-apply,.c5hx-f{font-size:11.5px}",
    ".c5hx-apply{padding:6px 10px}",
    ".c5d-syeta{font-size:11px;color:#fda4af}",
    ".c5d-snote,.c5d-gemd,.c5d-chartnote,.c5hx-no,.c5hx-selr,.c5hx-now,.c5hx-fx,.c5hx-foot,.c5d-calhint,.c5d-gemd,.c5d-chartnote{color:#a7b0c2}",
    ".c5d-note,.c5d-hint,.c5d-sub2,.c5d-note2,.c5d-pbf,.c5d-poteff,.c5d-potwk{color:#b9c0ce}",
    ".c5hx-sum2{color:#b0b8c8}"
  ].join("");

  /* ── 트랙1 v123: 티어 사다리 터치 타깃·가로 스크롤 힌트·남은 작은 글자 · 플로팅 겹침 ── */
  CSS += [
    /* 티어 사다리 — 10개를 한 줄에 우겨 30px 안팎이던 터치 영역을 44px로.
       좁은 화면에서는 5+5 두 줄로 접어 모든 티어가 보이게 하고, 넓은 화면은 한 줄 유지 */
    /* 58차 (v142) — 티어 배지 11개를 화면 폭과 무관하게 항상 한 줄로 (v123의 5열 접기가 5+5+1 세 줄이 돼서 되돌림).
       터치 타깃 44px는 그대로 두고, 좁은 화면에서는 flex:1 1 0 으로 균등하게 나눠 한 줄을 채운다 */
    ".c5d-tiers{flex-wrap:nowrap;gap:1px;justify-content:space-between;align-items:stretch}",
    ".c5d-tb{flex:1 1 0;min-width:0;min-height:44px;justify-content:flex-start;padding:4px 0}",
    "@media(max-width:420px){.c5d-tb em{font-size:9px;letter-spacing:-.05em}.c5d-tb{padding:3px 0}}",
    /* 가로 스크롤 표 — 넘치는 표에만 «↔ 옆으로 넘겨 보세요»를 붙인다(index.html JS가 .c5-hxw/.c5-hx-hint 생성) */
    ".c5-hxw{position:relative;max-width:100%;min-width:0}",
    ".c5-hx-hint{display:flex;align-items:center;gap:0;justify-content:flex-end;margin:5px 2px 0;",
    "font-size:11.5px;font-weight:700;color:#b4bbc9;line-height:1.4}",
    ".c5-hx-hint.off{display:none}",
    /* 남은 작은 보조 글자 — 9~10px 대는 11.5px로, 회색은 한 단계 더 밝게 */
    ".c5d-osa,.c5d-cnt,.c5d-potk,.c5d-pill,.c5d-man .lb,.c5d-ava-tag,.c5d-grade{font-size:11px}",
    ".c5d-osa,.c5d-mannt i{color:#8b93a6}",
    ".c5d-cp i,.c5d-snote,.c5d-tiers-h,.c5d-syeta,.c5d-syetad,.c5d-sydays{color:#b0b8c8}",
    ".c5d-sypct,.c5d-sylv{color:#c3cad8}",
    ".c5d-pbg{font-style:normal;font-size:11px;color:#c3cad8;white-space:nowrap}",
    /* v240 — 목표·패스 변경 버튼: 오른쪽 끝 정렬 · 컴팩트 높이 34px (예전 44px 강제·!important 덮어쓰기 제거) */
    "#app .c5d-prefbtn{flex:0 0 auto;white-space:nowrap;margin-left:auto;min-height:34px;padding:6px 11px;font-size:11px;font-weight:700;line-height:1.2;letter-spacing:-.01em;color:#dce2ef;background:#1d1d1d;border:1px solid #353535;border-radius:8px;cursor:pointer;-webkit-tap-highlight-color:transparent}",
    "#app .c5d-prefbtn:active{background:#262626}",
    /* 플로팅 버튼과 겹치지 않게 — 맨 아래 여백(모바일) */
    "@media (max-width:460px),(pointer:coarse){.c5d{padding-bottom:8px}}",
    /* 46차 (v126) — 남은 7~9.5px 보조 글자의 모바일 하한(시인성) · 터치 타깃 */
    "@media (max-width:460px),(pointer:coarse){",
    "html body .c5d-ava-tag,html body .c5d-pill,html body .c5d-cp i,html body .c5d-slot i,",
    "html body .c5d-snote,html body .c5d-man,html body .c5d-tno,html body .c5d-st,html body .c5d-pass,",
    "html body .c5d-kv2,html body .c5d-cp2n,html body .c5d-cp2s,html body .c5d-mon,html body .c5d-syc,",
    "html body .c5d-syetad,html body .c5d-sydays,html body .c5d-hxr,html body .c5d-hxr>em,",
    "html body .c5d-lchip em,html body .c5d-lkn,html body .c5d-ftag,html body .c5d-srcs,",
    "html body .c5d-dtag,html body .c5d-potk,html body .c5d-potbd,html body .c5d-sixlv,",
    "html body .c5d-sixc,html body .c5d-tbsel,html body .c5d .badge,html body .c5d .badge.auto,",
    "html body .c5d-ccu,html body .c5d-ccl{font-size:10px !important;line-height:1.4}",
    "html body .c5d-snote,html body .c5d-lkn,html body .c5d-note2{font-size:11px !important}",
    "html body .c5d-lchip{min-height:40px}",
    /* 47차 (v127 P1) — 누를 수 있는 칩은 44px. v126 에서 .c5d-tb(티어 사다리)까지 40px 로 내려갔던 것을 되돌린다 */
    "html body .c5d-jobre,html body .c5d-tb{min-height:44px}",
    "}",
    /* 47차 (v127 P1) — 일반 월드 티어 카드: 점수가 아니라 «시즌 점수 없음»임을 읽히게 */
    ".c5d-big-off b{font-size:17px;color:#9aa4b8}",
    ".c5d-big-off i{font-size:11.5px;color:#aab3c5;white-space:normal}"
  ].join("");

  /* ── 트랙1 v143 (60차): 티어 사다리 11개 한 줄 · «현재» 배지 · «자동으로» 알약 · 내 점수 입력 ── */
  CSS += [
    /* 1) 사다리 11칸 — 390px 카드 안에서 한 칸이 약 30px 이라 아이콘·글자를 그 폭에 맞춘다.
        v142 는 index.html 의 [data-c5dtier]{min-width:44px} 때문에 11×44=484px 로 넘쳐
        뒤 두 개(챌린저·슈챌)가 오른쪽으로 밀려 잘렸어요. */
    "@media(max-width:460px){",
    ".c5d-tiers .c5d-tb{min-width:0;flex:1 1 0;padding:3px 0;gap:2px}",
    ".c5d-tiers .c5d-tb img{width:25px;height:25px}",
    ".c5d-tiers .c5d-tb em{font-size:8.5px;letter-spacing:-.07em;line-height:1.1}",
    "}",
    /* 2) «현재» 배지 — 칸 안에서 줄바꿈 없이 한 줄 */
    ".c5d-tb .c5d-tbsel{display:inline-block;max-width:100%;white-space:nowrap;font-size:8px !important;line-height:1.15 !important;",
    "padding:1px 4px;letter-spacing:-.04em;overflow:hidden;text-overflow:ellipsis;box-sizing:border-box}",
    /* 3) «자동으로» — v148부터 큰 버튼을 빼고 안내 문장 안 작은 인라인 칩만 둔다 */
    /* 4) v148 — 클리어 보스 입력 버튼·터치 타깃 */
    "@media(pointer:coarse),(max-width:640px){",
    "html body .c5d-bossin-btn{min-height:44px;font-size:13px}",
    "html body .c5d-bossin-clr{min-height:36px}",
    "}",
    ".c5d-bossin-sum,.c5d-bossin-note{font-size:11px !important;line-height:1.5}",
    /* 4) 내 점수 입력 — 캐릭터 카드(0차 스킬 티어 안내 바로 아래) · 좁은 화면에서도 한 줄에 깔끔하게 */
    ".c5d-charcard .c5d-mantop{margin-top:10px;padding-top:10px;border-top:1px solid rgba(255,255,255,.07);flex-wrap:nowrap;gap:6px}",
    ".c5d-charcard .c5d-mantop .lb{font-size:11px !important;flex:0 0 auto;color:#c3cad8}",
    ".c5d-charcard .c5d-manin{flex:1 1 60px;min-width:0;min-height:40px;padding:0 10px;box-sizing:border-box}",
    ".c5d-charcard .c5d-manbtn{flex:0 0 auto;white-space:nowrap;padding:0 12px;min-height:40px;font-size:11.5px !important}",
    "@media(pointer:coarse),(max-width:640px){",
    ".c5d-charcard .c5d-manin,.c5d-charcard .c5d-manbtn{min-height:44px}",
    "html body .c5d-charcard .c5d-manbtn{font-size:12px !important}",
    "}",
    ".c5d-charcard .c5d-mantop + .c5d-mannt{font-size:11px !important;line-height:1.5;color:#aab2c5;margin-top:6px}",
    ".c5d-mansum{font-size:11px !important;line-height:1.5}",
    /* 5) v240 — 목표·패스 줄: 왼쪽 글(목표·패스) / 오른쪽 끝 «목표·패스 변경» 한 줄 (예전 padding-right:60px 여백 제거) */
    ".c5d-prefbar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:nowrap;margin-top:10px;padding:10px 0 2px;border-top:1px solid rgba(255,255,255,.06);min-width:0;font-size:10.5px}",
    ".c5d-pref-txt{flex:1 1 auto;min-width:0;line-height:1.45}",
    ".c5d-pref-pass{color:#8f96a6}",
    ".c5d-tbsel{color:#ffd0d0}"
  ].join("");

  /* ── v226 — 현황판 「제네시스 해방」 카드 «흔적 입력» 버튼 + 인라인 입력 ── */
  CSS += [
    /* «3,210 /6,500» 오른쪽 · «49.4%» 왼쪽 빈 공간에 붙는 작은 검빨 칩(한 줄 유지) */
    ".c5d-big .c5d-libin-btn{flex:0 0 auto;align-self:center;margin-left:5px;font:inherit;font-size:10.5px;font-weight:800;",
    "color:#ffc9c9;background:linear-gradient(180deg,#2c1215,#1b0d0f);border:1px solid rgba(239,68,68,.6);border-radius:7px;",
    "padding:2px 7px;line-height:1.35;cursor:pointer;white-space:nowrap;-webkit-tap-highlight-color:transparent}",
    ".c5d-big .c5d-libin-btn:active{background:#3a1418}",
    ".c5d-big .c5d-libin-btn.on{background:rgba(239,68,68,.22);border-color:#ef4444;color:#fff}",
    /* 모바일의 «#app button{min-height:44px}» 를 무시하는 슬림 칩(숫자 옆 한 줄 유지 · v160 장비 프리셋 배지처럼 ID 셀렉터) */
    "#app .c5d-big .c5d-libin-btn{min-height:0;height:auto;padding:2px 7px;line-height:1.35}",
    ".c5d-libin{margin-top:5px;padding:6px 8px;border-radius:9px;background:#151011;border:1px solid rgba(239,68,68,.42);min-width:0}",
    ".c5d-libin-h{display:flex;align-items:baseline;gap:6px;flex-wrap:wrap;min-width:0}",
    ".c5d-libin-h b{font-size:11.5px;font-weight:800;color:#ffe1e1}",
    ".c5d-libin-h span{font-size:10px;color:#9aa2b4}",
    ".c5d-libin-row{display:flex;align-items:center;gap:6px;margin-top:6px;min-width:0}",
    /* v227 — 보유 흔적량 입력은 c5lq-inwrap + c5lq-in 안에 들어가요(/ need 접미사는 c5lq-of) */
    ".c5d-libin-in{font-family:inherit;font-size:14px;font-weight:800;color:#f1f2f7;text-align:left;font-variant-numeric:tabular-nums;-moz-appearance:textfield;appearance:textfield}",
    ".c5d-libin-in::-webkit-outer-spin-button,.c5d-libin-in::-webkit-inner-spin-button{-webkit-appearance:none;margin:0}",
    ".c5d-libin-in:focus{outline:none;border-color:#ef4444}",
    ".c5d-libin-of{flex:0 0 auto;font-size:10.5px;color:#8b93a6;white-space:nowrap}",
    ".c5d-libin-save{flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;font:inherit;font-size:11.5px;font-weight:800;color:#fff;padding:4px 12px;border-radius:8px;line-height:1.25;",
    "border:1px solid #ef4444;background:linear-gradient(180deg,#dc2626,#991b1b);cursor:pointer;white-space:nowrap;-webkit-tap-highlight-color:transparent}",
    ".c5d-libin-save:active{background:#7f1d1d}",
    ".c5d-libin-row2{display:flex;align-items:center;gap:5px;flex-wrap:wrap;margin-top:6px;min-width:0}",
    ".c5d-libin-auto,.c5d-libin-cancel{flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;font:inherit;font-size:11px;font-weight:800;padding:4px 10px;border-radius:8px;line-height:1.25;",
    "border:1px solid #333;background:#1a1a1a;color:#cfd6e6;cursor:pointer;white-space:nowrap;-webkit-tap-highlight-color:transparent}",
    ".c5d-libin-auto{color:#ffd0d0;border-color:rgba(239,68,68,.4)}",
    ".c5d-libin-err{flex:1 1 100%;min-width:0;font-size:10.5px;font-weight:700;color:#fca5a5;line-height:1.4}",
    ".c5d-libin-err:empty{display:none}",
    "@media(pointer:coarse),(max-width:640px){",
    "#app .c5d-big .c5d-libin-btn{font-size:11px !important;min-height:0;padding:3px 8px}",
    "#app .c5d-libin-save,#app .c5d-libin-auto,#app .c5d-libin-cancel{font-size:11.5px !important;min-height:0;height:32px;padding:0 12px;line-height:30px}",
    "html body .c5d-libin-h span,html body .c5d-libin-of,html body .c5d-libin-err{font-size:10.5px !important}",
    "}"
    ,
    /* v252 — 미등록 미니멀 카드 (현황판 단독 · 루비 아이콘 · 인라인 닉네임 입력 + 빨간 조회 버튼) */
    ".c5d-min{display:flex;justify-content:center;padding-top:6px}",
    ".c5d-min .c5d-minsec{width:100%;max-width:520px;margin:0 auto}",
    ".c5d-mincard{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:26px 18px 22px;text-align:center;box-shadow:inset 0 1px 0 rgba(255,255,255,.02)}",
    ".c5d-minlogo{display:block;width:46px;height:46px;margin:0 auto 12px;border-radius:11px;object-fit:contain}",
    ".c5d-minttl{margin:0 0 16px;font-size:17px;font-weight:800;letter-spacing:-.02em;color:#f8fafc;line-height:1.35}",
    ".c5d-minform{display:flex;gap:8px;align-items:stretch;max-width:400px;margin:0 auto;min-width:0}",
    ".c5d-mininp{flex:1 1 auto;min-width:0;height:44px;padding:0 12px;border-radius:10px;border:1px solid #313131;background:#101012;color:#eef1f7;font-family:inherit;font-size:16px;-webkit-appearance:none;appearance:none}",
    ".c5d-mininp::placeholder{color:#5f6779}",
    ".c5d-mininp:focus{outline:none;border-color:rgba(239,68,68,.65);box-shadow:0 0 0 2px rgba(239,68,68,.16)}",
    ".c5d-minbtn{flex:0 0 auto;min-width:64px;height:44px;padding:0 16px;border-radius:10px;border:1px solid #ef4444;background:linear-gradient(180deg,#dc2626,#991b1b);color:#fff;font-family:inherit;font-size:13.5px;font-weight:800;cursor:pointer;-webkit-tap-highlight-color:transparent}",
    ".c5d-minbtn:active{background:#7f1d1d}",
    ".c5d-minhelp{margin:12px auto 0;max-width:400px;font-size:11px;line-height:1.55;color:#98a0b3;word-break:keep-all}",
    "@media (min-width:900px){.c5d-min .c5d-minsec{max-width:560px}.c5d-mincard{padding:34px 26px 28px}.c5d-minttl{font-size:19px}}"
  ].join("");
  /* v227 — 커스텀 보스 드롭다운 + 2칸 폼(c5lq) 스타일은 c5_calc.js 와 공유해요 (현황판·계산기 같은 모양) */
  try { if (root.C5_CALC && root.C5_CALC.libDdCss) CSS += root.C5_CALC.libDdCss; } catch (eLq) {}

  function ensureStyle(doc) {
    doc = doc || ((typeof document !== "undefined") ? document : null);
    if (!doc || !doc.createElement) return;
    try {
      if (doc.getElementById(STYLE_ID)) return;
      var st = doc.createElement("style");
      st.id = STYLE_ID;
      st.textContent = CSS;
      (doc.head || doc.documentElement).appendChild(st);
    } catch (e) {}
  }

  /* ── 14. 💊 겨울 보약(스페셜 드링크) — 2026-12-16 지시(#80719)로 육성로드맵 탭에서 현황판으로 이동
        · 넥슨 오픈 API character/skill(0차)에서 보약 스킬이 잡히면 실제 레벨·효과를,
          아직 없으면(오픈 전·미착용) 오늘 날짜 기준 주차·이번 주 목표를 보여줘요. ── */
  var POT = [
    { key: "cactus", name: "선인장 드링크", kind: "능력치형", emo: "🌵", sym: "drink_cactus",
      rows: [
        { s: "보스 데미지", n: "보스 몬스터 데미지", lv: 6, p: 70, eff: "+40%", why: "해방 전엔 보스 딜부터" },
        { s: "방어율 무시", n: "방어율 무시", lv: 6, p: 70, eff: "+40%", why: "상위 보스 도전용" },
        { s: "공격력·마력", n: "공격력 / 마력", lv: 5, p: 45, eff: "+30", why: "" },
        { s: "올스탯", n: "올스탯", lv: 3, p: 11, eff: "+30 · HP +1,500", why: "" },
        { s: "경험치", n: "획득 경험치 (또는 일반 몬스터 데미지)", lv: 2, p: 4, eff: "+5% (일반 몬스터 데미지는 +10%)", why: "" }
      ] },
    { key: "date", name: "대추야자 드링크", kind: "콘텐츠형", emo: "🌴", sym: "drink_date",
      rows: [
        { s: "몬스터 파크", n: "몬스터 파크 클리어 경험치", lv: 6, p: 70, eff: "+50%", why: "주간 미션 6회와 함께" },
        { s: "어센틱 심볼", n: "그란디스 일일 퀘스트 어센틱 심볼 추가", lv: 6, p: 70, eff: "+9개", why: "" },
        { s: "그란디스 일퀘", n: "그란디스 일일 퀘스트 경험치", lv: 5, p: 45, eff: "+40%", why: "" },
        { s: "솔 에르다", n: "보스 처치 솔 에르다", lv: 3, p: 11, eff: "+40%", why: "6차 강화 재료" },
        { s: "아케인 심볼", n: "아케인리버 일일 퀘스트 경험치 · 심볼", lv: 2, p: 4, eff: "+10% · +4개", why: "" }
      ] }
  ];
  var SP_START = [2026, 11, 17];              /* 12/17(목) 1주차 시작 */
  var SP_MARGINAL = [1, 3, 7, 14, 20, 25];    /* 1Lv 1 · 2Lv 3 … 6Lv 25 (누적 1·4·11·25·45·70) */
  var SP_WEEKS = 8, SP_PER_WEEK = 25;
  /* 57차 (v138 P1·트랙2 경계 통보) — STEP 3 제목의 «주차»와 «날짜»를 주차 단일 출처로 맞춰요.
     · 3주차=12/31~1/6 · 4주차=1/7~1/13 · 5주차=1/14~1/20 이므로 «3~4주차 (12/31~1/20)»는 어긋난 표기였어요.
     · STEP 3 기간(cond 12/31~, STEP 4 1/21~)은 3~5주차 12/31~1/20 그대로라 «주차»를 3~5로 고쳐요.
     · 날짜는 weekRange() 하나로 계산해 손으로 적은 날짜가 다시 어긋나지 않게 해요. */
  (function fixStep3Span() {
    var s = null, i;
    for (i = 0; i < STEPS.length; i++) if (STEPS[i].id === "s3") s = STEPS[i];
    if (!s) return;
    try {
      var a = weekRange(3).split("~")[0], b = weekRange(5).split("~")[1];
      if (a && b) s.title = "3~5주차 해방 & 280+ (" + a + "~" + b + ")";
    } catch (e) {}
  })();
  var SP_BLOCKS = [[0, 1, 4], [1, 1, 4], [0, 5, 6], [1, 5, 6], [2, 1, 5], [3, 1, 3], [4, 1, 2]];

  function todayD() {
    var n = new Date();
    return new Date(n.getFullYear(), n.getMonth(), n.getDate());
  }
  /* ── 시즌 오픈 여부 (40차 P0 #4) ───────────────────────────────────
     · 2026-12-17(목) 09:00 오픈 전에는 시즌 1일차·SP·지금 여기를 보여 주지 않는다
     · index.html 의 openPassed() 를 먼저 쓰고, 없으면 KST 로 직접 계산한다 */
  var OPEN_YMD = "2026-12-17", OPEN_HM = "09:00";
  function kstNow(){
    try {
      var f = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', year: 'numeric',
        month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false });
      var o = {};
      f.formatToParts(new Date()).forEach(function (p) { o[p.type] = p.value; });
      return { ymd: o.year + '-' + o.month + '-' + o.day, hm: (o.hour === '24' ? '00' : o.hour) + ':' + o.minute };
    } catch (e) {
      var d = new Date();
      function p2(v){ return v < 10 ? '0' + v : String(v); }
      return { ymd: d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()),
        hm: p2(d.getHours()) + ':' + p2(d.getMinutes()) };
    }
  }
  function openPassed(){
    try { if (root.CH5 && typeof root.CH5.openPassed === 'function') return !!root.CH5.openPassed(); } catch (e) {}
    var n = kstNow();
    if (n.ymd !== OPEN_YMD) return n.ymd > OPEN_YMD;
    return n.hm >= OPEN_HM;
  }
  function seasonWeek() {
    if (!openPassed()) return 0;                 /* 오픈 전 = 0주차(보약·보스·SP 없음) */
    var t = todayD(), s = new Date(SP_START[0], SP_START[1], SP_START[2]);
    var diff = Math.floor((t.getTime() - s.getTime()) / 86400000);
    if (diff < 0) return 0;
    return Math.min(SP_WEEKS, Math.floor(diff / 7) + 1);
  }
  function weekRange(w) {
    var s = new Date(SP_START[0], SP_START[1], SP_START[2]);
    s.setDate(s.getDate() + (w - 1) * 7);
    var e = new Date(s.getTime());
    /* v139 (뮤즈 v138 P1) — 8주차만 +13일이라 «2/4~2/17 (14일)» 로 적혔어요.
       계획은 8주 × 25개(드링크별 200개)라 8주차는 7일(2/4~2/10)이고,
       이벤트가 2/17까지라 9주차(2/11~2/17)가 한 주 더 있다 — 아래 안내 줄에 따로 적어요. */
    e.setDate(e.getDate() + 6);
    return (s.getMonth() + 1) + "/" + s.getDate() + "~" + (e.getMonth() + 1) + "/" + e.getDate();
  }
  function planFor(rows) {
    var steps = [], i, j, b;
    for (i = 0; i < SP_BLOCKS.length; i++) {
      b = SP_BLOCKS[i];
      if (!rows[b[0]]) continue;
      for (j = b[1]; j <= b[2] && j <= rows[b[0]].lv; j++) steps.push({ i: b[0], lv: j, cost: SP_MARGINAL[j - 1] });
    }
    var weeks = [], si = 0, carry = 0, lv = [], k;
    for (k = 0; k < rows.length; k++) lv.push(0);
    for (var w = 1; w <= SP_WEEKS; w++) {
      var budget = SP_PER_WEEK + carry, spent = 0, took = [];
      while (si < steps.length && steps[si].cost <= budget - spent) {
        var st = steps[si];
        spent += st.cost; lv[st.i] = st.lv; took.push(st); si++;
      }
      carry = budget - spent;
      weeks.push({ w: w, took: took, spent: spent, carry: carry, lv: lv.slice(0, rows.length) });
    }
    return weeks;
  }
  function tookText(rows, took) {
    if (!took || !took.length) return "모으기";
    var max = {}, order = [], i;
    for (i = 0; i < took.length; i++) {
      var k = took[i].i;
      if (max[k] === undefined) { order.push(k); max[k] = 0; }
      if (took[i].lv > max[k]) max[k] = took[i].lv;
    }
    var out = [];
    for (i = 0; i < order.length; i++) out.push((rows[order[i]].s || rows[order[i]].n) + " " + max[order[i]] + "Lv");
    return out.join(" · ");
  }
  function stateText(rows, lv) {
    var out = [], i;
    for (i = 0; i < rows.length; i++) if (lv[i]) out.push((rows[i].s || rows[i].n) + " " + lv[i]);
    return out.length ? out.join(" · ") : "아직 없음";
  }
  function zeros(rows) { var z = [], k; for (k = 0; k < rows.length; k++) z.push(0); return z; }
  function potPlans() {
    var out = [], i;
    for (i = 0; i < POT.length; i++) out.push({ d: POT[i], weeks: planFor(POT[i].rows) });
    return out;
  }
  function potWeekText(p, w) {
    var row = p.weeks[w - 1];
    if (!row) return "";
    return tookText(p.d.rows, row.took);
  }
  function potIconHtml(B, d, size) {
    var src = iconOf(B, "rewards", d.sym);
    if (src) return '<img src="' + src + '" alt="" style="width:' + size + 'px;height:' + size + 'px;object-fit:contain;display:block;flex:none">';
    return '<span style="width:' + size + 'px;height:' + size + 'px;display:inline-flex;align-items:center;justify-content:center;font-size:' + Math.round(size * 0.72) + 'px;flex:none">' + d.emo + '</span>';
  }
  /* API로 잡힌 보약 이름 → POT 인덱스 */
  function potIndexOf(name) {
    var nm = String(name || "");
    for (var i = 0; i < POT.length; i++) {
      var key = POT[i].name.replace(" 드링크", "");
      if (nm.indexOf(key) >= 0) return i;
    }
    return -1;
  }

  /* ══ v198 — 겨울 보약 선인장 드링크 최적 조합 (등록 캐릭터의 보스 세팅 재구성 스탯 기준) ══
     · 사용자 지시: "등록한캐릭터의 스펙업효율로 찍는걸 추천하게" · "노블레스스킬도 들어왔으니 적용해야지"
     · RECON.build(보스 프리셋 조합 — 길드 일반 패시브 + 1.2.422 노블레스 패시브 포함)에서
       능력치 4종(보뎀·방무·공마·올스탯)을 더했을 때 보스 최종 딜(방어율 300%/380%)이 얼마나 오르는지 계산해
       남은 SP 안 최적 레벨을 정확 탐색(브루트포스 7^4)으로 고른다. 이미 0차 스킬에 찍힌 레벨은 다시 더하지 않고
       추가분만 계산해요. 캐릭터 미등록·미로드(환산 페이로드 없음)면 기존 정적 SP_BLOCKS 계획을 그대로 써요.
     · 공마%·주스탯%·부스탯%·올스탯·제논·데몬어벤져 변환은 RECON.build 의 기존 재구성 공식(R,basic,pct,exempt,daHP)을 그대로 씁니다. */
  var CACTUS_NAMES = ["보뎀", "방무", "공마", "올스탯"];
  var CACTUS_TBL = {
    boss: [5, 10, 15, 20, 30, 40], ign: [5, 10, 15, 20, 30, 40], atk: [5, 10, 15, 20, 30, 40],
    all: [10, 20, 30, 40, 60, 80], hp: [500, 1000, 1500, 2000, 3000, 4000], xp: [2.5, 5, 7.5, 10, 12.5, 15],
    crit: [5, 10, 15, 20, 25, 30], buff: [5, 10, 15, 20, 25, 30], normal: [5, 10, 15, 20, 30, 40],
    arc: [10, 20, 30, 40, 50, 60], aut: [10, 20, 30, 40, 50, 60]
  };
  /* v204 — 대추야자 드링크 공식 레벨별 효과 표 (1.2.422 · 업데이트 819) */
  var DATE_TBL = {
    sol: [10, 20, 40, 60, 80, 100], collect: [10, 20, 40, 60, 80, 100], mpark: [5, 10, 20, 30, 40, 50],
    arcxp: [5, 10, 20, 30, 40, 50], arcsym: [2, 4, 8, 12, 16, 20],
    grandxp: [5, 10, 20, 30, 40, 50], grandsym: [2, 3, 4, 5, 7, 9], union: [100, 150, 200, 250, 300, 400]
  };
  var DRINK_OPT_KO = {
    boss: "보뎀", ign: "방무", atk: "공마", all: "올스탯", hp: "최대 HP", crit: "크리", buff: "버프 지속", normal: "일몹뎀", arc: "아케인포스", aut: "어센틱포스", xp: "경험치",
    mpark: "몬파", sol: "솔 에르다", collect: "몬컬", union: "유니온 코인", arcxp: "아케인 심볼", arcsym: "아케인 심볼", grandxp: "그란디스", grandsym: "그란디스"
  };
  function cactusCum(lv) { var s = 0; for (var i = 0; i < lv && i < SP_MARGINAL.length; i++) s += SP_MARGINAL[i]; return s; }
  function potInferLv(arr, v) {
    var best = 0, bd = 1e9, i;
    for (i = 0; i < arr.length; i++) { var dd = Math.abs(arr[i] - v); if (dd < bd) { bd = dd; best = i + 1; } }
    /* 공식 표와 정확히 맞는 값만 레벨로 인정해요(반올림 오차 0.011 이내) */
    return (bd <= 0.011) ? best : 0;
  }
  function potNum(s) { var n = parseFloat(String(s == null ? "" : s).replace(/,/g, "")); return isFinite(n) ? n : 0; }
  function potPct(seg) { var m = /(\d+(?:\.\d+)?)\s*%/.exec(String(seg || "")); return m ? parseFloat(m[1]) : null; }
  function drinkEmptyLv() {
    return { boss: 0, ign: 0, atk: 0, all: 0, hp: 0, crit: 0, buff: 0, normal: 0, arc: 0, aut: 0, xp: 0,
      mpark: 0, sol: 0, collect: 0, union: 0, arcxp: 0, arcsym: 0, grandxp: 0, grandsym: 0 };
  }
  /* 아르크스 특제 드링크(skill0)의 옵션 문장을 공식 표로 역산해 각 옵션의 레벨을 구해요.
     · 예: 「보스 몬스터 공격 시 데미지 30% 증가」 → 보뎀 5Lv (30%) · 「몬스터파크 퇴장 시 획득하는 경험치 40% 증가」 → 몬파 5Lv (40%)
     · 윈터 파워업은 같은 문구가 있어도 보약이 아니라 별개 이벤트 버프라 제외해요. */
  function parseDrinkEffect(effect, out) {
    var segs = String(effect || "").split(/\s*(?:·|\||\n)\s*/);
    for (var i = 0; i < segs.length; i++) {
      var seg = String(segs[i] || "").trim();
      if (!seg) continue;
      var m, v, L, lv = out.lv, dlv = out.date;
      function setTbl(dst, key, tbl, val) { var q = potInferLv(tbl, val); if (q > 0 && q > dst[key]) dst[key] = q; }
      if (/몬스터\s*파크/.test(seg)) {
        if ((v = potPct(seg)) != null) setTbl(dlv, "mpark", DATE_TBL.mpark, v);
      } else if (/아케인리버/.test(seg)) {
        if ((v = potPct(seg)) != null) setTbl(dlv, "arcxp", DATE_TBL.arcxp, v);
        if ((m = /(\d+)\s*개/.exec(seg))) setTbl(dlv, "arcsym", DATE_TBL.arcsym, potNum(m[1]));
      } else if (/그란디스/.test(seg)) {
        if ((v = potPct(seg)) != null) setTbl(dlv, "grandxp", DATE_TBL.grandxp, v);
        if ((m = /(\d+)\s*개/.exec(seg))) setTbl(dlv, "grandsym", DATE_TBL.grandsym, potNum(m[1]));
      } else if (/솔\s*에르다/.test(seg)) {
        if ((v = potPct(seg)) != null) setTbl(dlv, "sol", DATE_TBL.sol, v);
      } else if (/몬스터\s*컬렉션/.test(seg)) {
        if ((v = potPct(seg)) != null) setTbl(dlv, "collect", DATE_TBL.collect, v);
      } else if (/유니온|드래곤\s*퇴치/.test(seg)) {
        if ((m = /(\d+)\s*(?:개|코인)?/.exec(seg))) setTbl(dlv, "union", DATE_TBL.union, potNum(m[1]));
      } else if (/아케인\s*포스/.test(seg)) {
        if ((m = /(\d+)\s*(?:증가|%|\b)/.exec(seg)) || (m = /아케인\s*포스\s*(\d+)/.exec(seg))) setTbl(lv, "arc", CACTUS_TBL.arc, potNum(m[1]));
      } else if (/어센틱\s*포스/.test(seg)) {
        if ((m = /(\d+)\s*(?:증가|%|\b)/.exec(seg)) || (m = /어센틱\s*포스\s*(\d+)/.exec(seg))) setTbl(lv, "aut", CACTUS_TBL.aut, potNum(m[1]));
      } else if (/일반\s*몬스터/.test(seg) && /데미지/.test(seg)) {
        if ((v = potPct(seg)) != null) setTbl(lv, "normal", CACTUS_TBL.normal, v);
      } else if (/보스\s*몬스터/.test(seg) && /데미지/.test(seg)) {
        if ((v = potPct(seg)) != null) setTbl(lv, "boss", CACTUS_TBL.boss, v);
      } else if (/방어율\s*무시/.test(seg)) {
        if ((v = potPct(seg)) != null) setTbl(lv, "ign", CACTUS_TBL.ign, v);
      } else if (/크리티컬\s*확률/.test(seg)) {
        if ((v = potPct(seg)) != null) setTbl(lv, "crit", CACTUS_TBL.crit, v);
      } else if (/버프\s*지속/.test(seg)) {
        if ((v = potPct(seg)) != null) setTbl(lv, "buff", CACTUS_TBL.buff, v);
      } else if (/올스탯/.test(seg)) {
        if ((m = /올스탯\s*(\d+(?:\.\d+)?)/.exec(seg))) setTbl(lv, "all", CACTUS_TBL.all, potNum(m[1]));
        if ((m = /최대\s*HP(?:\s*\/\s*MP)?\s*([\d,]+)/.exec(seg))) setTbl(lv, "hp", CACTUS_TBL.hp, potNum(m[1]));
      } else if (/최대\s*HP/.test(seg)) {
        if ((m = /최대\s*HP(?:\s*\/\s*MP)?\s*([\d,]+)/.exec(seg))) setTbl(lv, "hp", CACTUS_TBL.hp, potNum(m[1]));
      } else if (/공격력|마력/.test(seg)) {
        if ((m = /공격력\s*(?:\/\s*마력|과\s*마력|,\s*마력)?\s*(\d+)(?!\s*%)/.exec(seg)) || (m = /(\d+)(?!\s*%)/.exec(seg))) setTbl(lv, "atk", CACTUS_TBL.atk, potNum(m[1]));
      } else if (/경험치/.test(seg)) {
        if ((v = potPct(seg)) != null) setTbl(lv, "xp", CACTUS_TBL.xp, v);
      }
    }
  }
  /* 0차 스킬(skill0)·drink.lines 에서 보약 스킬(아르크스 특제 드링크 · 구 선인장/대추야자 표기)의 옵션을 역산해요. */
  function drinkState(B) {
    var out = { found: false, source: "", lv: drinkEmptyLv(), date: {}, used: 0, dateUsed: 0, options: [] };
    /* out.lv 는 선인장 옵션, out.date 는 대추야자 옵션을 담아요 */
    var tmp = { lv: out.lv, date: out.date };
    for (var kk in drinkEmptyLv()) if (Object.prototype.hasOwnProperty.call(drinkEmptyLv(), kk)) out.date[kk] = 0;
    var d = (B && B.data) || null; if (!d) return out;
    var rows = [], i;
    var s0 = d.skill0 || [];
    for (i = 0; i < s0.length; i++) { var a = s0[i] || {}; rows.push({ name: a.name || a.skill_name || "", level: num(a.level != null ? a.level : a.skill_level), effect: String(a.effect != null ? a.effect : (a.skill_effect || "")) }); }
    var dl = (d.drink && d.drink.lines) || [];
    for (i = 0; i < dl.length; i++) { var b = dl[i] || {}; rows.push({ name: b.name || "", level: num(b.level), effect: String(b.effect || "") }); }
    var seenRows = {}, list = [];
    for (i = 0; i < rows.length; i++) {
      var nm = String(rows[i].name || ""), ef = String(rows[i].effect || "");
      var isDrink = /아르크스\s*특제\s*드링크|특제\s*드링크/.test(nm) || (nm.indexOf("선인장") >= 0 && nm.indexOf("대추야자") < 0) || nm.indexOf("대추야자") >= 0;
      if (!isDrink) continue;
      if (/윈터\s*파워업/.test(nm)) continue;
      var rk = nm + "|" + ef;
      if (seenRows[rk]) continue; seenRows[rk] = 1;
      out.found = true;
      if (!out.source) out.source = nm;
      parseDrinkEffect(ef, tmp);
      var nl = rows[i].level | 0, em = ef;
      /* 예전 표기(«선인장 드링크» 스킬 이름 + level)도 계속 지원 */
      if (nl >= 1 && nl <= 6) {
        if (/보스\s*(?:몬스터)?\s*데미지/.test(nm)) out.lv.boss = Math.max(out.lv.boss, nl);
        if (/방어율\s*무시/.test(nm)) out.lv.ign = Math.max(out.lv.ign, nl);
        if (/공격력|마력|공마/.test(nm)) out.lv.atk = Math.max(out.lv.atk, nl);
        if (/올스탯/.test(nm)) out.lv.all = Math.max(out.lv.all, nl);
        if (/경험치/.test(nm)) out.lv.xp = Math.max(out.lv.xp, nl);
        if (/일반\s*몬스터/.test(nm)) out.lv.normal = Math.max(out.lv.normal, nl);
        if (/아케인\s*포스/.test(nm)) out.lv.arc = Math.max(out.lv.arc, nl);
        if (/어센틱\s*포스/.test(nm)) out.lv.aut = Math.max(out.lv.aut, nl);
        if (/크리티컬\s*확률/.test(nm)) out.lv.crit = Math.max(out.lv.crit, nl);
        if (/버프\s*지속/.test(nm)) out.lv.buff = Math.max(out.lv.buff, nl);
        if (/몬스터\s*파크/.test(nm)) out.date.mpark = Math.max(out.date.mpark, nl);
        if (/솔\s*에르다/.test(nm)) out.date.sol = Math.max(out.date.sol, nl);
        if (/몬스터\s*컬렉션/.test(nm)) out.date.collect = Math.max(out.date.collect, nl);
        if (/유니온/.test(nm)) out.date.union = Math.max(out.date.union, nl);
        if (/아케인리버/.test(nm)) { out.date.arcxp = Math.max(out.date.arcxp, nl); out.date.arcsym = Math.max(out.date.arcsym, nl); }
        if (/그란디스/.test(nm)) { out.date.grandxp = Math.max(out.date.grandxp, nl); out.date.grandsym = Math.max(out.date.grandsym, nl); }
      }
      list.push({ name: nm, level: nl, effect: ef });
    }
    var lv = out.lv, dlv = out.date;
    /* 쓴 재료 — 선인장: 올스탯+최대 HP/MP 는 한 스킬이라 한 번만 세요 */
    out.used = cactusCum(lv.boss) + cactusCum(lv.ign) + cactusCum(lv.atk) + cactusCum(Math.max(lv.all, lv.hp))
      + cactusCum(lv.crit) + cactusCum(lv.buff) + cactusCum(lv.normal) + cactusCum(lv.xp) + cactusCum(lv.arc) + cactusCum(lv.aut);
    /* 대추야자: 경험치+심볼은 한 스킬(아케인리버 · 그란디스)이라 한 번만 세요 */
    out.dateUsed = cactusCum(dlv.mpark) + cactusCum(dlv.sol) + cactusCum(dlv.collect) + cactusCum(dlv.union)
      + cactusCum(Math.max(dlv.arcxp, dlv.arcsym)) + cactusCum(Math.max(dlv.grandxp, dlv.grandsym));
    out.rows = list;
    return out;
  }
  function cactusState(B) {
    var d = drinkState(B);
    return { found: d.found, lv: d.lv, used: d.used, date: d.date, dateUsed: d.dateUsed, source: d.source, rows: d.rows };
  }
  var _cactusRecMemo = { key: "", out: null };
  function cactusRec(B) {
    try {
      var DK = root.DK, sp = SP();
      if (!DK || !DK.RECON || typeof DK.RECON.build !== "function" || !sp || !sp.reconOn) return null;
      var d = (DK.state && DK.state.data) || null;
      if (!d || !d.recon || !d.basic) return null;
      var nmB = String((B.data && B.data.name) || ""), nmD = String(d.basic.character_name || "");
      if (nmB && nmD && nmB !== nmD) return null;
      var wk = seasonWeek(); if (!(wk >= 1)) return null;
      var P = cactusState(B);
      var cur = [P.lv.boss, P.lv.ign, P.lv.atk, P.lv.all];
      var avail = Math.min(SP_PER_WEEK * SP_WEEKS, SP_PER_WEEK * wk);
      var rem = Math.max(0, avail - P.used);
      var eq = num(sp.eq, 1) || 1, pk = sp.pick || {};
      var combo = DK.bossComboOf(d, { eq: eq, hp: num(pk.hp, 1) || 1, ab: num(pk.ab, 1) || 1, ur: num(pk.ur, 1) || 1, lk: num(pk.lk, 1) || 1 });
      var key = [nmB, eq, combo.hp, combo.ab, combo.ur, combo.lk, combo.tt, num(sp.cp), num(sp.cpNoble), num(sp.conv), wk, cur.join("."), P.found ? 1 : 0, P.used].join("|");
      if (_cactusRecMemo.key === key && _cactusRecMemo.out) return _cactusRecMemo.out;
      /* 선인장 드링크 스킬 줄을 뺀 「드링크 없음」 기준으로 RECON 재구성 → 현재 레벨은 공식 표로 다시 얹어요 */
      var rs = ((d.recon && d.recon.skills) || []).filter(function (s) { var nn = String((s && s.n) || ""); return !(/아르크스\s*특제\s*드링크|특제\s*드링크|선인장|대추야자/.test(nn)); });
      var r2 = {}, k2;
      for (k2 in d.recon) if (Object.prototype.hasOwnProperty.call(d.recon, k2)) r2[k2] = d.recon[k2];
      r2.skills = rs;
      var d2 = {};
      for (k2 in d) if (Object.prototype.hasOwnProperty.call(d, k2)) d2[k2] = d[k2];
      d2.recon = r2;
      var b0 = DK.RECON.build(d2, combo);
      if (!b0 || !b0.totals) return null;
      var cls = String(d.basic.character_class || "").trim();
      var mp = (typeof DK.mainStatPair === "function") ? DK.mainStatPair(cls) : { mainName: "STR", subName: "DEX" };
      var isMag = mp.mainName === "INT", isXen = cls === "제논", isDA = cls === "데몬어벤져";
      var main0, sub0;
      if (isXen) { main0 = num(b0.totals.STR) + num(b0.totals.DEX) + num(b0.totals.LUK); sub0 = 0; }
      else if (isDA) { main0 = num(b0.totals.HP); sub0 = num(b0.totals.STR); }
      else { main0 = num(b0.totals[mp.mainName]); sub0 = mp.subName ? num(b0.totals[mp.subName]) : 0; }
      var atkObj = isMag ? (b0.mag || {}) : (b0.atk || {});
      var atk0 = num(atkObj.total);
      if (!(main0 > 0) || !(atk0 > 0)) return null;
      var R0 = b0.R || {};
      var atkPctF = 1 + (num(R0.atkPct) + (isMag ? num(R0.magPct) : 0)) / 100;
      var atkBasic = num(atkObj.basic), atkEx = num(atkObj.exempt);
      var stat0 = 4 * main0 + sub0;
      var bPct = b0.pct || {}, bBasic = b0.basic || {};
      var HIT = (typeof DK.effDefFactor === "function") ? DK.effDefFactor : function (def, ig) { return Math.max(0.02, 1 - (num(def) / 100) * (1 - Math.max(0, Math.min(100, num(ig))) / 100)); };
      var bossBase = 100 + num(b0.dmg) + num(b0.boss);
      var ign0 = Math.max(0, Math.min(100, num(b0.ignoreEff)));
      var h300 = HIT(300, ign0), h380 = HIT(380, ign0);
      function dlt(code, v) {
        if (!v) return 0;
        var pc = num(bPct[code]), bs = num(bBasic[code]);
        return Math.floor((bs + v) * (1 + pc / 100)) - Math.floor(bs * (1 + pc / 100));
      }
      function statTermAll(L) {
        var v = L ? CACTUS_TBL.all[L - 1] : 0;
        if (!v) return stat0;
        if (isDA) {
          /* 데몬어벤져 — 올스탯 스킬은 최대 HP/MP 도 같이 올라 HP 환산 주스탯이 오른다 */
          var dhp = b0.daHP || {}, pureHP = num(dhp.pureHP), symHP = num(dhp.symHP);
          var hpv = L ? CACTUS_TBL.hp[L - 1] : 0;
          var totalHP = Math.floor((pureHP + num(R0.hpFlat) - symHP + hpv) * (1 + num(R0.hpPct) / 100)) + symHP;
          var dm = Math.floor(pureHP / 3.5) + 0.8 * Math.floor(Math.max(0, totalHP - pureHP) / 3.5);
          return 4 * dm + (sub0 + dlt("STR", v));
        }
        if (isXen) return 4 * (main0 + dlt("STR", v) + dlt("DEX", v) + dlt("LUK", v));
        var mm = main0 + dlt(mp.mainName, v);
        var ss = sub0 + ((mp.subName && mp.subName !== "HP") ? dlt(mp.subName, v) : 0);
        return 4 * mm + ss;
      }
      var RC = { b: [1], i300: [1], i380: [1], a: [1], s: [1] };
      for (var L = 1; L <= 6; L++) {
        RC.b[L] = (bossBase + CACTUS_TBL.boss[L - 1]) / bossBase;
        var ig1 = 100 * (1 - (1 - ign0 / 100) * (1 - CACTUS_TBL.ign[L - 1] / 100));
        RC.i300[L] = HIT(300, ig1) / h300;
        RC.i380[L] = HIT(380, ig1) / h380;
        RC.a[L] = (Math.floor((atkBasic + CACTUS_TBL.atk[L - 1]) * atkPctF) + atkEx) / atk0;
        RC.s[L] = statTermAll(L) / stat0;
      }
      var base300 = RC.b[cur[0]] * RC.i300[cur[1]] * RC.a[cur[2]] * RC.s[cur[3]];
      var base380 = RC.b[cur[0]] * RC.i380[cur[1]] * RC.a[cur[2]] * RC.s[cur[3]];
      var list = [], i0, i1, i2, i3;
      for (i0 = cur[0]; i0 <= 6; i0++) for (i1 = cur[1]; i1 <= 6; i1++) for (i2 = cur[2]; i2 <= 6; i2++) for (i3 = cur[3]; i3 <= 6; i3++) {
        var cost = cactusCum(i0) - cactusCum(cur[0]) + cactusCum(i1) - cactusCum(cur[1]) + cactusCum(i2) - cactusCum(cur[2]) + cactusCum(i3) - cactusCum(cur[3]);
        if (cost > rem) continue;
        var g3 = RC.b[i0] * RC.i300[i1] * RC.a[i2] * RC.s[i3] / base300 - 1;
        var g8 = RC.b[i0] * RC.i380[i1] * RC.a[i2] * RC.s[i3] / base380 - 1;
        list.push({ L: [i0, i1, i2, i3], cost: cost, left: rem - cost, g300: g3, g380: g8 });
      }
      if (!list.length) return null;
      list.sort(function (x, y) {
        if (Math.abs(y.g300 - x.g300) > 1e-12) return y.g300 - x.g300;
        if (Math.abs(y.g380 - x.g380) > 1e-12) return y.g380 - x.g380;
        if (y.cost !== x.cost) return y.cost - x.cost;
        for (var q = 0; q < 4; q++) if (x.L[q] !== y.L[q]) return y.L[q] - x.L[q];
        return 0;
      });
      var top = list[0];
      var major = function (L) { return L.map(function (v) { return v >= 2 ? v : 0; }).join(","); };
      var seen = {}, alts = [], seenTop = major(top.L); seen[seenTop] = 1;
      for (var li = 1; li < list.length && alts.length < 2; li++) {
        if (list[li].cost <= 0) continue;
        var mj = major(list[li].L); if (seen[mj]) continue; seen[mj] = 1; alts.push(list[li]);
      }
      var curStats = { boss: num(b0.boss) + (cur[0] ? CACTUS_TBL.boss[cur[0] - 1] : 0), dmg: num(b0.dmg),
        ignore: 100 * (1 - (1 - ign0 / 100) * (1 - (cur[1] ? CACTUS_TBL.ign[cur[1] - 1] : 0) / 100)),
        atk: Math.floor((atkBasic + (cur[2] ? CACTUS_TBL.atk[cur[2] - 1] : 0)) * atkPctF) + atkEx };
      var out = { cls: cls, isMag: isMag, cur: cur.slice(), curKnown: !!P.found, used: P.used, avail: avail, rem: rem,
        top: top, alts: alts, hasGain: top.cost > 0 && top.g300 > 1e-9, baseCur: curStats,
        presetLabel: String(specPresetLabel() || "").replace(/\s*기준$/, "") };
      _cactusRecMemo = { key: key, out: out };
      return out;
    } catch (eC) { return null; }
  }
  function cactusComboLabel(L, cur) {
    var out = [], i;
    for (i = 0; i < 4; i++) {
      if (L[i] <= cur[i]) continue;
      if (cur[i] > 0) out.push(CACTUS_NAMES[i] + " " + cur[i] + "→" + L[i] + "Lv");
      else out.push(CACTUS_NAMES[i] + " " + L[i] + "Lv");
    }
    return out.length ? out.join(" · ") : "지금 레벨 유지";
  }
  function cactusCurText(CR) {
    var out = [], i, cur = CR.cur;
    for (i = 0; i < 4; i++) if (cur[i] > 0) out.push(CACTUS_NAMES[i] + " " + cur[i] + "Lv");
    return out.join(" · ");
  }
  /* v204 — 옵션 역산 결과를 사람이 읽는 한 줄로 (선인장 · 대추야자 각각) */
  var CACTUS_OPT_ORDER = ["boss", "ign", "atk", "all", "crit", "buff", "normal", "arc", "aut", "xp"];
  var DATE_OPT_ORDER = ["mpark", "sol", "collect", "union", "arcxp", "grandxp"];
  function drinkOptText(lv, order) {
    var out = [], i, k, v;
    for (i = 0; i < order.length; i++) {
      k = order[i]; v = num(lv && lv[k]);
      if (v > 0) out.push((DRINK_OPT_KO[k] || k) + " " + v + "Lv");
    }
    return out.join(" · ");
  }
  function potRecHtml(CR) {
    var top = CR.top, h = '<div class="c5d-potrec">';
    h += '<div class="c5d-potrow"><span class="c5d-potbd on">추천</span>'
      + '<b class="c5d-potrec-t">이번 주 선인장 드링크 최적 · 남은 ' + comma(CR.rem) + 'pt 기준</b>'
      + (CR.hasGain ? '<span class="c5d-potrec-g mono">+' + (top.g300 * 100).toFixed(2) + '%</span>' : '') + '</div>';
    if (CR.hasGain) {
      h += '<div class="c5d-potrec-main">' + esc(cactusComboLabel(top.L, CR.cur)) + ' <em>(잔여 ' + top.left + 'pt)</em></div>'
        + '<div class="c5d-potrec-sub mono">보스 최종 딜 <b>+' + (top.g300 * 100).toFixed(2) + '%</b> <em>@방어율 300%</em> · <b>+' + (top.g380 * 100).toFixed(2) + '%</b> <em>@380%</em></div>';
      if (CR.alts && CR.alts.length) {
        var a = [], i;
        for (i = 0; i < CR.alts.length; i++) a.push('<b>' + esc(cactusComboLabel(CR.alts[i].L, CR.cur)) + '</b> (+' + (CR.alts[i].g300 * 100).toFixed(2) + '%)');
        h += '<div class="c5d-potrec-alt">대안 · ' + a.join(' / ') + '</div>';
      }
    } else {
      h += '<div class="c5d-potrec-main">' + (CR.rem <= 0 ? ('이번 주 예산 ' + comma(CR.avail) + 'pt를 다 썼어요 — 다음 주 재료가 들어오면 다시 계산해요') : ('남은 ' + comma(CR.rem) + 'pt로는 지금 레벨에서 더 올릴 조합이 없어요')) + '</div>';
    }
    var bs = CR.baseCur;
    h += '<div class="c5d-potrec-base">기준 스탯 · 보공 <b>' + bs.boss + '%</b> · 뎀 <b>' + bs.dmg + '%</b> · 방무 <b>' + (Math.round(bs.ignore * 100) / 100) + '%</b> · ' + (CR.isMag ? '마력' : '공') + ' <b>' + comma(bs.atk) + '</b>'
      + (CR.presetLabel ? ' · <b>' + esc(CR.presetLabel) + '</b> 재구성' : '')
      + ' · 선인장 ' + (CR.curKnown && cactusCurText(CR) ? esc(cactusCurText(CR)) : ('기록 없음(누적 ' + comma(CR.avail) + 'pt 기준)'))
      + '</div>';
    h += '</div>';
    return h;
  }

  /* ══ v255 — 겨울 보약(아르크스 특제 드링크) 적용 중 카드 ══
     · 스킬 아이콘: /api/char drink.icon · skill_icons · 없으면 공식 아이콘 URL → api/img 프록시
     · 만료: API 필드(expire/date_expire)가 있으면 우선, 없으면 공식 효과 만료(2027-02-24 23:59)
     · 옵션 문장: API effect 를 · 기준으로 한 줄씩 (IMG_5098) */
  var DRINK_ICON_FALLBACK = "https://open.api.nexon.com/static/maplestory/skill/icon/KFHCLHKCEF";
  var DRINK_EXPIRE_FALLBACK = "2027-02-24 23:59";
  var DRINK_CACTUS_ROW_KEY = ["boss", "ign", "atk", "all", "xp"];
  var DRINK_DATE_ROW_KEY = ["mpark", "grandxp", "grandxp", "sol", "arcxp"];
  function drinkIconSrc(B, D, DS) {
    var u = "";
    try {
      if (D && D.icon) u = String(D.icon);
      if (!u && DS && DS.icon) u = String(DS.icon);
      if (!u && DS && DS.rows) {
        for (var i = 0; i < DS.rows.length; i++) if (DS.rows[i] && DS.rows[i].icon) { u = String(DS.rows[i].icon); break; }
      }
      if (!u && B && B.data && B.data.skill_icons) {
        var si = B.data.skill_icons, k;
        for (k in si) {
          if (!Object.prototype.hasOwnProperty.call(si, k) || !si[k]) continue;
          if (/아르크스\s*특제\s*드링크|특제\s*드링크|선인장|대추야자/.test(k)) { u = String(si[k]); break; }
        }
      }
    } catch (eI) {}
    if (!u) u = DRINK_ICON_FALLBACK;
    return /^data:|^api\//.test(u) ? u : ("api/img?url=" + encodeURIComponent(u));
  }
  function drinkExpire(D, DS) {
    var v = "";
    try {
      if (D && (D.expire || D.date_expire)) v = String(D.expire || D.date_expire);
      if (!v && DS && DS.expire) v = String(DS.expire);
    } catch (eE) {}
    if (!v) return DRINK_EXPIRE_FALLBACK;
    return String(v).replace("T", " ").slice(0, 16);
  }
  function drinkEffectLines(effect) {
    var out = [], segs = String(effect || "").split(/\s*(?:·|\||\r?\n)\s*/), i;
    for (i = 0; i < segs.length; i++) {
      var t = String(segs[i] || "").trim();
      if (t) out.push(t);
    }
    return out;
  }
  function drinkRowLabel(pi, ri) {
    if (pi === 0) return (ri >= 0 && ri < CACTUS_NAMES.length) ? CACTUS_NAMES[ri] : (DRINK_OPT_KO.xp || "경험치");
    var key = DRINK_DATE_ROW_KEY[ri] || "";
    return DRINK_OPT_KO[key] || (POT[1] && POT[1].rows[ri] && POT[1].rows[ri].s) || key;
  }
  /* 이번 주 계획 목표를 「{옵션} {현재}→{목표}」 형식으로 — 현재 레벨은 실제 기록(DS) 기준 */
  function drinkWeekTarget(pi, plans, showWk, DS) {
    var out = { text: "", planText: "", met: false, any: false };
    var p = plans && plans[pi];
    if (!p) return out;
    var row = p.weeks[showWk - 1];
    if (!row) return out;
    var took = row.took || [];
    out.planText = tookText(p.d.rows, took);
    if (!took.length) return out;
    out.any = true;
    var km = (pi === 0) ? DRINK_CACTUS_ROW_KEY : DRINK_DATE_ROW_KEY;
    var lvObj = (DS && DS.found) ? ((pi === 0) ? DS.lv : DS.date) : null;
    var mx = {}, order = [], j, k;
    for (j = 0; j < took.length; j++) {
      k = took[j].i;
      if (mx[k] === undefined) { mx[k] = 0; order.push(k); }
      if (took[j].lv > mx[k]) mx[k] = took[j].lv;
    }
    var parts = [];
    for (j = 0; j < order.length; j++) {
      var ri = order[j], key = km[ri] || "", lv = mx[ri];
      var cur = (lvObj && key) ? num(lvObj[key]) : 0;
      if (cur < lv) parts.push(drinkRowLabel(pi, ri) + " " + cur + "→" + lv);
    }
    out.met = parts.length === 0;
    out.text = parts.join(" · ");
    return out;
  }
  /* 선인장 최적 조합을 「{옵션} {현재}→{목표}」 로 (예: 공마 0→1) */
  function cactusRecText(CR) {
    if (!CR || !CR.hasGain) return "";
    var parts = [], c = CR.cur, L = CR.top.L, i;
    for (i = 0; i < 4; i++) if (L[i] > c[i]) parts.push(CACTUS_NAMES[i] + " " + c[i] + "→" + L[i]);
    return parts.join(" · ");
  }

  function potionSection(B) {
    var D = (B.data && B.data.drink) || null;
    /* v204 — 아르크스 특제 드링크 옵션 문장(skill0)을 공식 레벨별 효과 표로 역산 (DB·수동 입력 없음) */
    var DS = null;
    try { DS = drinkState(B); } catch (eDS) { DS = null; }
    var hit = !!(D && D.found && num(D.level) > 0) || !!(DS && DS.found && (DS.used > 0 || DS.dateUsed > 0));
    var wk = seasonWeek(), open = wk === 0, over = wk > SP_WEEKS;
    var showWk = open ? 1 : (over ? SP_WEEKS : wk);
    var plans = potPlans(), i;
    /* v198 — 선인장 드링크 최적 조합: 등록 캐릭터의 보스 세팅 재구성 스탯(노블레스 패시브 포함)으로 계산 */
    var CR = null;
    try { CR = cactusRec(B); } catch (eCR) { CR = null; }

    /* ① 상단 — N주차 배지 + 이번 주 추천/목표 ({옵션} {현재}→{목표}) */
    var cacText = "", cacGain = "", cacNote = "";
    if (CR && CR.hasGain) {
      cacText = cactusRecText(CR);
      cacGain = "+" + (CR.top.g300 * 100).toFixed(2) + "%";
    } else if (CR) {
      cacText = "지금 레벨 유지";
      cacNote = (CR.rem <= 0) ? ("이번 주 예산 " + comma(CR.avail) + "pt를 다 썼어요") : ("남은 " + comma(CR.rem) + "pt로는 더 올릴 조합이 없어요");
    } else {
      var cw = drinkWeekTarget(0, plans, showWk, DS);
      cacText = cw.text || (cw.met ? "지금 레벨 유지" : (cw.planText || "공마 1Lv"));
    }
    var dw = drinkWeekTarget(1, plans, showWk, DS);
    var dateText = dw.text || (dw.met ? "지금 레벨 유지" : (dw.planText || "모으기"));
    var dateNote = (dw.met && dw.planText) ? ("이번 주 계획 " + esc(dw.planText) + " · 이미 달성") : "";
    var wkBadge = open ? "1주차 예정" : (over ? "8주 종료" : (wk + "주차"));

    var body = '<div class="c5d-potwk2">'
      + '<div class="c5d-potwk2h"><span class="c5d-wkb">' + esc(wkBadge) + '</span><b>이번 주 추천 · 목표</b>'
      + '<span class="c5d-potwk2d mono">' + esc(weekRange(showWk)) + '</span></div>'
      + '<div class="c5d-potwk2r"><span class="c5d-potwk2e">🌵</span><div class="c5d-potwk2m">'
      + '<em>선인장 추천</em><b class="c5d-potwk2v">' + esc(cacText) + '</b>'
      + (cacGain ? '<i class="c5d-potwk2g mono">' + esc(cacGain) + '</i>' : '')
      + (cacNote ? '<span class="c5d-potwk2n">' + esc(cacNote) + '</span>' : '')
      + '</div></div>'
      + '<div class="c5d-potwk2r"><span class="c5d-potwk2e">🌴</span><div class="c5d-potwk2m">'
      + '<em>대추야자 목표</em><b class="c5d-potwk2v">' + esc(dateText) + '</b>'
      + (dateNote ? '<span class="c5d-potwk2n">' + dateNote + '</span>' : '')
      + '</div></div>'
      + '<div class="c5d-potwk2p">· 주 선인장 ' + SP_PER_WEEK + ' + 대추야자 ' + SP_PER_WEEK + ' = ' + (SP_PER_WEEK * 2) + '개 (레벨 범위 몬스터 사냥)</div>'
      + '</div>';

    /* ② 적용 중 — 아르크스 특제 드링크 (검빨 다크 · 제목 + 스킬 아이콘 · 만료 · 옵션 한 줄씩) */
    var drName = (D && D.name) ? String(D.name) : ((DS && DS.source) ? String(DS.source) : "아르크스 특제 드링크");
    var drEff = (D && D.effect) ? String(D.effect) : "";
    if (!drEff && DS && DS.rows && DS.rows.length) drEff = String(DS.rows[0].effect || "");
    var drLines = drinkEffectLines(drEff);
    var drLv = (D && num(D.level) > 0) ? num(D.level) : 0;
    var drMx = (D && num(D.max_level) > 0) ? num(D.max_level) : 6;
    var cOptTxt = (DS && DS.found && DS.used > 0) ? drinkOptText(DS.lv, CACTUS_OPT_ORDER) : "";
    var dOptTxt = (DS && DS.found && DS.dateUsed > 0) ? drinkOptText(DS.date, DATE_OPT_ORDER) : "";
    var cUsed = DS ? Math.max(0, DS.used) : 0, dUsed = DS ? Math.max(0, DS.dateUsed) : 0;
    var remC = CR ? CR.rem : Math.max(0, SP_PER_WEEK * showWk - cUsed);
    var remD = Math.max(0, SP_PER_WEEK * showWk - dUsed);
    var olHtml = "";
    if (drLines.length) {
      for (i = 0; i < drLines.length; i++) olHtml += '<div class="c5d-drinkol">' + esc(drLines[i]) + '</div>';
    } else {
      olHtml = '<div class="c5d-drinkol">옵션 문장을 아직 읽지 못했어요 — 아래 자세히 보기에서 원문을 확인해 주세요</div>';
    }
    body += '<div class="c5d-drink">'
      + '<div class="c5d-drinkh"><span class="c5d-potbd on2">적용 중</span>'
      + '<img class="c5d-drinkic" src="' + esc(drinkIconSrc(B, D, DS)) + '" alt="" onerror="this.style.visibility=&#39;hidden&#39;">'
      + '<b class="c5d-drinknm">' + esc(drName) + '</b>'
      + (drLv > 0 ? '<span class="c5d-drinklv mono">Lv.' + drLv + ' / ' + drMx + '</span>' : '')
      + '</div>'
      + '<div class="c5d-drinkexp">만료 ' + esc(drinkExpire(D, DS)) + '</div>'
      + '<div class="c5d-drinkbox">' + olHtml + '</div>'
      + '<div class="c5d-drinkcur">🌵 선인장 <b>' + (cOptTxt ? esc(cOptTxt) : "기록 없음") + '</b> <span class="mono">' + comma(cUsed) + '/200 · 남은 ' + comma(remC) + 'pt</span>'
      + '<br>🌴 대추야자 <b>' + (dOptTxt ? esc(dOptTxt) : "기록 없음") + '</b> <span class="mono">' + comma(dUsed) + '/200 · 남은 ' + comma(remD) + 'pt</span></div>'
      + '</div>';

    /* ③ 자세히 보기 — 원문 옵션 문장 · 기준 스탯 · 공식 사양 (기본 닫힘 · 데이터 손실 0) */
    var det = "";
    det += '<div class="c5d-nl">· 공식 사양 — <b>주 50개</b>(선인장 25 + 대추야자 25) · <b>드링크별 200개 · 합 400개</b> · 8주 · 스킬 강화 <b>2/17 23:59</b>까지 · 효과 <b>2/24 23:59</b>까지</div>';
    det += '<div class="c5d-nl">· 현재 — ' + (hit ? ('게임에 찍힌 <b>' + esc(drName) + '</b> 옵션 자동 역산') : ('기록 없음 · 아래는 <b>' + showWk + '주차 계획값</b>이에요')) + '</div>';
    if (drEff) det += '<div class="c5d-nl">· 원문 — ' + esc(drEff) + '</div>';
    if (cOptTxt || dOptTxt) {
      det += '<div class="c5d-nl">· 옵션 문장 역산 — 🌵 선인장: <b>' + esc(cOptTxt || "기록 없음") + '</b> <span class="mono">(' + comma(cUsed) + '개)</span>'
        + ' · 🌴 대추야자: <b>' + esc(dOptTxt || "기록 없음") + '</b> <span class="mono">(' + comma(dUsed) + '개)</span></div>';
    }
    var tgtAll = [];
    for (i = 0; i < plans.length; i++) tgtAll.push(plans[i].d.emo + " " + ((i === 0 && CR) ? (CR.hasGain ? cactusComboLabel(CR.top.L, CR.cur) : "지금 레벨 유지") : potWeekText(plans[i], showWk)));
    det += '<div class="c5d-nl">· ' + (open ? "1주차 목표" : (over ? "8주 마감" : "이번 주 목표")) + ' : <b>' + esc(tgtAll.join(" / ")) + '</b>'
      + (open ? ' · 12/17(목) 09:00 오픈 후 사냥으로 첫 <b>선인장 25 · 대추야자 25</b> 획득' : ' · 주 <b>선인장 ' + SP_PER_WEEK + ' + 대추야자 ' + SP_PER_WEEK + ' = ' + (SP_PER_WEEK * 2) + '개</b> (레벨 범위 몬스터 사냥)')
      + '</div>';
    if (hit) {
      var pi = potIndexOf(D && D.name);
      if (pi >= 0) {
        var dayNo = seasonDayNo();
        var exLv = potLvForSP(POT[pi].rows, spAvail(dayNo)), mxT = 0, k2;
        for (k2 = 0; k2 < exLv.length; k2++) mxT = Math.max(mxT, num(exLv[k2]));
        det += '<div class="c5d-nl">· ' + (dayNo ? "D+" + dayNo + "까지 모은 SP로는 최고 <b>" + mxT + "Lv</b>" : "1주차(12/17~) SP로는 최고 <b>" + mxT + "Lv</b>")
          + ' — ' + (num(D.level) >= mxT ? '<b class="ok">계획대로예요</b>' : '<b>' + (mxT - num(D.level)) + 'Lv 남았어요</b>') + '</div>';
      }
      if (D && (D.lines || []).length > 1) {
        var other = [];
        for (i = 0; i < D.lines.length; i++) other.push(esc(D.lines[i].name) + ' <b>Lv.' + num(D.lines[i].level) + '</b>');
        det += '<div class="c5d-nl">· 게임에서 확인된 보약: ' + other.join(' · ') + '</div>';
      }
    }
    det += '<div class="c5d-nl">· 계획 누적 — 선인장 <b>' + comma(cUsed) + '/' + comma(SP_PER_WEEK * SP_WEEKS) + '</b> · 대추야자 <b>' + comma(dUsed) + '/' + comma(SP_PER_WEEK * SP_WEEKS) + '</b> <span style="color:#8b93a6">(주 ' + SP_PER_WEEK + '개씩)</span></div>';
    if (CR) det += potRecHtml(CR);
    body += '<details class="c5more"><summary><span>보약 상세 · 기준 스탯 자세히 보기</span></summary><div class="c5more-b">' + det + '</div></details>';

    /* ③ 8주 배분 표 */
    body += '<details class="c5d-det"><summary><span>주차별 계획 (8주)</span><b class="mono">' + SP_WEEKS + '주</b><i>펼치기</i></summary>'
      + '<div class="c5d-detbody">';
    for (var w = 1; w <= SP_WEEKS; w++) {
      var curW = (!open && !over && w === wk);
      body += '<div class="c5d-potwrow' + (curW ? " cur" : "") + '">'
        + '<div class="c5d-potwc"><span class="mono">' + w + '주차</span><em>' + weekRange(w) + ' · 누적 ' + (w * SP_PER_WEEK) + '개 <span style="color:#6f7789">(이 드링크 · 두 드링크 합 ' + (w * SP_PER_WEEK * 2) + ')</span></em></div>'
        + '<div class="c5d-potwb">';
      for (i = 0; i < plans.length; i++) {
        body += '<div class="c5d-potwl">' + plans[i].d.emo + ' <b>' + esc(potWeekText(plans[i], w)) + '</b>'
          + '<span class="mono"> (' + plans[i].weeks[w - 1].spent + '개)</span></div>';
      }
      body += '</div></div>';
    }
    body += '</div></details>';

    /* ④ 6·6·5·3·2 상세 */
    body += '<details class="c5d-det"><summary><span>6·6·5·3·2 배분표 (드링크별 재료 200)</span><b class="mono">200개</b><i>펼치기</i></summary>'
      + '<div class="c5d-detbody">';
    for (i = 0; i < POT.length; i++) {
      var pd = POT[i], cum = 0, k3;
      body += '<div class="c5d-potd2"><div class="c5d-potdh">' + potIconHtml(B, pd, 20)
        + '<b>' + esc(pd.name) + '</b><span class="c5d-potk">위에서 아래로</span></div>';
      for (k3 = 0; k3 < pd.rows.length; k3++) {
        var r = pd.rows[k3]; cum += r.p;
        body += '<div class="c5d-potr"><span class="c5d-potrn mono">' + (k3 + 1) + '</span>'
          + '<span class="c5d-potrnm">' + esc(r.n) + '<em>' + esc(r.eff) + (r.why ? ' · ' + esc(r.why) : '') + '</em></span>'
          + '<span class="c5d-potrv"><b class="mono">' + r.lv + 'Lv</b><em class="mono">' + r.p + '개 · 누적 ' + cum + '</em></span></div>';
      }
      body += '</div>';
    }
    body += '</div></details>';

    /* v254 — 보약 규칙 나열은 첫 줄 요약 + «자세히 보기» 아코디언(기본 닫힘) */
    body += '<div class="c5d-note c5d-nlbox">'
      + '<div class="c5d-nl">· 공식 사양 — <b>주 50개</b>(선인장 25 + 대추야자 25) · <b>드링크별 200개 · 합 400개</b> · 8주 · 스킬 강화 <b>2/17 23:59</b>까지</div>'
      + '<details class="c5more"><summary><span>보약 배분 규칙·재료 자세히 보기</span></summary><div class="c5more-b">'
      + '<div class="c5d-nl">· 한 레벨에 드는 재료는 <b>1·3·7·14·20·25개</b> (누적 1·4·11·25·45·70)예요.</div>'
      + '<div class="c5d-nl">· <b>주 25개면 한 능력치를 4레벨</b>까지 올릴 수 있어요.</div>'
      + '<div class="c5d-nl">· 남는 재료는 다음 주로 넘어가고, 8주가 끝나면 <b>6·6·5·3·2 = 200개</b>가 딱 맞아요.</div>'
      + '<div class="c5d-nl">· 이벤트는 <b>2/17 23:59</b>까지라 <b>9주차(2/11~2/17)</b>가 한 주 더 있어요 — 계획(드링크별 200개)은 8주에 끝나고, 9주차는 <b>놓친 주를 메우는 여유분</b>이에요</div>'
      + (CR ? '<div class="c5d-nl">· 이번 주 선인장 추천은 등록 캐릭터의 <b>보스 세팅 재구성 스탯</b>(노블레스 패시브 포함)으로 계산한 최적 조합이에요</div>' : '')
      + '</div></details></div>'
      + '<div class="c5d-note">· 260 전엔 선인장(보스뎀·방무)부터 · 대추야자는 <b>몬스터 파크 6Lv</b>에 주간 미션 6회와 함께'
      + '<details class="c5more"><summary><span>재료 얻는 방법 자세히 보기</span></summary><div class="c5more-b">'
      + '· 재료: <b>레벨 범위 몹 2,000마리</b>마다 [완료하기] 1회 → <b>선인장 5 + 대추야자 5</b><br>· 주 5회(1만 마리) · 최대 40회 = 드링크마다 200개'
      + '</div></details></div>';

    var remTop = (CR && CR.rem != null) ? CR.rem : null;
    var subRight = (hit && remTop != null) ? ("남은 " + comma(remTop) + "pt") : "주 50개 · 8주";
    return section("💊", "겨울 보약 · 스페셜 드링크", "", body, "c5d-potsec", '<span class="c5d-potrem">' + esc(subRight) + '</span>');
  }

  /* ── 15. 🩺 오늘의 코멘트 보드 — 오늘 날짜·일차 기준으로 짚을 것만 (#80786 → #80807) ────
     캐릭터 카드 바로 아래(내 현황 위). 모든 판단은 조회된 API 값 + 오늘 날짜/일차만 써요. */
  /* 43차 (v122) — lv = 입장 레벨(공식 표 기준) · bossLv = 보스 몬스터 레벨 */
  var DIAG_SMART = [
    { n: "스우", lv: 190, bossLv: 210 }, { n: "데미안", lv: 190, bossLv: 210 }, { n: "루시드", lv: 220, bossLv: 230 },
    { n: "윌", lv: 235, bossLv: 235 }, { n: "더스크", lv: 245, bossLv: 255 }, { n: "진 힐라", lv: 250, bossLv: 250 }, { n: "듄켈", lv: 255, bossLv: 265 }
  ];
  var DIAG_ARK = [
    { n: "소멸의 여로", lv: 200 }, { n: "츄츄 아일랜드", lv: 210 },
    { n: "레헬른", lv: 220 }, { n: "아르카나", lv: 225 }, { n: "모라스", lv: 230 }, { n: "에스페라", lv: 235 }
  ];
  /* v224 — 어센틱 심볼 개방 레벨 교정: 아르테리아 280 · 카르시온 285 (종전 카르시온이 280 으로 잘못 적혀
     Lv.282 뢰잔에게 «열렸는데 아직 없는 심볼 1개 — 카르시온» 오경고가 떴어요 · c5_calc.js SYMBOL_REGIONS 와 같은 표).
     탈라하트(그랜드 어센틱) 290 도 함께 둡니다. */
  var DIAG_AUTH = [
    { n: "세르니움", lv: 260 }, { n: "아르크스", lv: 265 }, { n: "오디움", lv: 270 },
    { n: "도원경", lv: 275 }, { n: "아르테리아", lv: 280 }, { n: "카르시온", lv: 285 }, { n: "탈라하트", lv: 290 }
  ];
  var DIAG_WEEK_LV = [{ w: 1, lv: 265 }, { w: 2, lv: 270 }, { w: 3, lv: 275 }, { w: 4, lv: 280 }];
  /* v224 — 이벤트별 마감 안내 문구(m). 종전엔 모든 마감에 «지나면 그 주 보상이 사라져요»(주간 초기화 문구)를
     붙여 한 번짜리 선물(크림슨·크리스마스·윈터 선물)에는 맞지 않았어요.
     · 크리스마스를 기다리며 종료 · 윈터 카운트다운 윈터 선물 수령 마감(둘 다 12/30 23:59) 추가 */
  var DIAG_EVENTS = [
    { n: "크리스마스를 기다리며 종료", at: [2026, 11, 30, 23, 59],
      m: "12/30 23:59까지 트리 꾸미기·보상 수령이 끝나요 · 받은 보상은 <b>12/31 02:00</b>까지 사용 · 소복이 쌓이는 기다림(의자)은 영구" },
    { n: "윈터 카운트다운 윈터 선물 수령 마감", at: [2026, 11, 30, 23, 59],
      m: "이벤트 리스트에서 [받기] — 참여 횟수만큼 <b>솔 에르다 조각 교환권 25개</b>(최대 12회) · <b>솔 에르다 5개</b>(5·10회) · <b>아케인리버 의상 세트 선택권</b>(15회) · 수령 12/30 23:59 · <b>12/31 02:00</b>까지 사용 · 윈터 파워업도 12/30 23:59 종료" },
    { n: "크림슨 메카베리 수령 마감", at: [2026, 11, 31, 2, 0],
      m: "12/30 23:59까지 수령 · <b>12/31 02:00</b> 만료 · <b>280~299</b> 전용 · 12/30까지 280을 못 찍으면 <b>본섭 캐릭터</b>로 수령" },
    { n: "SELECTION 쇼케이스 기념 선물 수령 마감", at: [2026, 11, 30, 23, 59],
      m: "이벤트 리스트 [SELECTION 쇼케이스 기념 선물] 또는 「메이플 운영자」 NPC · <b>솔 에르다/조각 선택권 3</b> · <b>상급 EXP 교환권 2,000</b> · 4배 쿠폰 2 · 크림슨 입장권 · 훈장·스킨·포스터 · 수령 12/30 23:59 · <b>12/31 02:00</b>까지 사용 · 메이플ID당 1회" },
    { n: "길드 아레나 점령 예측 1회차 참여 마감", at: [2026, 11, 30, 23, 0],
      m: "1회차(이름 없는 마을) <b>12/26 00:00~12/30 23:00</b> · 결과 <b>12/31 00:30</b> 발표 · 참여 보상 경험치 3배 쿠폰(30분) 1 · 적중 시 4배 쿠폰 2 (2027-02-28 23:59까지 사용)" },
    { n: "부티크 보약 칭호 선택권 만료", at: [2026, 11, 30, 23, 59],
      m: "11/30 23:59까지 티켓 교환분 · 유효기간 30일 → <b>12/30 23:59</b> 만료 · 신비로운/비밀을 품은 마법의 주문 중 1개 선택 · 옵션 30일" },
    { n: "겨울 보약 스킬 강화 마감", at: [2027, 1, 17, 23, 59],
      m: "재료(선인장·대추야자)로 스킬 강화는 2/17 23:59까지 · 효과는 <b>2/24 23:59</b>까지 유지돼요" }
  ];
  var DIAG_EVENT_M = "지나면 그 주 보상이 사라져요 · 이벤트 농장·수령 창을 확인해요";
  function diagDays(at) {
    var t = new Date(at[0], at[1], at[2], at[3] || 0, at[4] || 0);
    var ms = t.getTime() - new Date().getTime();
    if (ms < 0) return -1;
    return Math.floor(ms / 86400000);
  }
  /* 시즌 일차 — 12/17(목) = 1일차. 개막 전이면 0 */
  function seasonDayNo() {
    if (!openPassed()) return 0;                 /* 09:00 전에는 0일차 — D+1·SP 지급 없음 */
    var s = new Date(SP_START[0], SP_START[1], SP_START[2]);
    var diff = Math.floor((todayD().getTime() - s.getTime()) / 86400000);
    return diff < 0 ? 0 : diff + 1;
  }
  /* 그날까지 들어온 SP(목요일 0시 주 25P) */
  function spAvail(dayNo) {
    if (!dayNo) return 0;
    return Math.min(SP_PER_WEEK * SP_WEEKS, SP_PER_WEEK * (Math.floor((dayNo - 1) / 7) + 1));
  }
  /* 그 SP로 도달하는 스탯 레벨 */
  function potLvForSP(rows, sp) {
    var lv = [], k;
    for (k = 0; k < rows.length; k++) lv.push(0);
    var spent = 0, i, j, b;
    for (i = 0; i < SP_BLOCKS.length; i++) {
      b = SP_BLOCKS[i];
      if (!rows[b[0]]) continue;
      for (j = b[1]; j <= b[2] && j <= rows[b[0]].lv; j++) {
        var cost = SP_MARGINAL[j - 1];
        if (spent + cost > sp) return lv;
        spent += cost; lv[b[0]] = j;
      }
    }
    return lv;
  }
  function diagWeekLv(w) {
    var t = DIAG_WEEK_LV[0].lv;
    for (var i = 0; i < DIAG_WEEK_LV.length; i++) if (w >= DIAG_WEEK_LV[i].w) t = DIAG_WEEK_LV[i].lv;
    return t;
  }
  function diagBossCleared(sc, name) {
    var list = (sc && sc.cleared) || [];
    for (var i = 0; i < list.length; i++) {
      var nm = String(list[i]).split("|")[0];
      if (nm === name) return true;
    }
    return false;
  }

  /* 시즌 예상 달성일 — 285(목 1만·에픽 EXP 4배 반영) · 해방 · 그랜드마스터 (#80818 · #81246) */
  var ETA_OPEN = new Date(2026, 11, 17);            /* 12/17(목) 오픈 */
  var ETA_PTS = [[200, 0], [265, 2], [270, 7], [276, 13], [280, 17], [285, 23]];
  function etaMd(dd) { return (dd.getMonth() + 1) + "/" + dd.getDate() + "(" + dayName(dd) + ")"; }
  /* 44차 (v124) — 해방 날짜를 카드·헤더 모두 «한 값»으로 쓰기 위한 짧은 표기 (2027-01-14 → 1/14(목)) */
  function etaYmd(s) {
    var q = String(s || "").split("-");
    if (q.length < 3) return "";
    var d = new Date(Number(q[0]), Number(q[1]) - 1, Number(q[2]));
    if (!d || isNaN(d.getTime())) return "";
    return etaMd(d);
  }
  function libEtaShort(c) {
    var t = etaYmd(c && c.lib ? c.lib.endDate : "");
    if (t) return t;
    return etaMd(etaNextReset((c && c.lib && c.lib.weeks) || 4));
  }
  function etaNextReset(weeks) {
    var t0 = today(), add = (4 - t0.getDay() + 7) % 7;
    if (!add) add = 7;
    return addDays(t0, add + Math.max(0, (num(weeks) || 1) - 1) * 7);
  }
  /* v193 — 「주간 출석 점수(주 500점)」 계산은 없앴어요.
     인게임 주간 성장 미션은 챌린저스 코인 1,500/주만 주고 포인트는 0점이에요(IMG_4887 · IMG_4890). */
  /* 시즌5 보스 미션 총 풀 — C5_CALC 챌린저스 표의 max.boss(159,700)를 그대로 읽고, 없으면 같은 값 */
  function cwBossPoolMax(B) {
    try {
      var C = B && B.CALC && B.CALC.challengers;
      if (C && typeof C.calc === "function" && C.BOSSES && C.BOSSES.length) {
        var sel = {};
        for (var i = 0; i < C.BOSSES.length; i++) {
          var bs = C.BOSSES[i];
          sel[bs.id] = bs.diffs[bs.diffs.length - 1][0];
        }
        var r = C.calc({ level: 295, exp: 0, bosses: sel });
        if (r && r.max && num(r.max.boss) > 0) return num(r.max.boss);
      }
    } catch (e) {}
    return 159700;
  }
  /* Lv.285 예상일 — 시즌 로드맵 페이스(1주 265 / 2주 270 / 3주 275 / 4주 280 / 285+) 보간 + 오늘 지연분 가산 */
  function etaDayAt(eff) {
    for (var i = 0; i < ETA_PTS.length; i++) {
      if (eff <= ETA_PTS[i][0]) {
        var prev = i ? ETA_PTS[i - 1] : [ETA_PTS[0][0] - 65, -1];
        var frac = (eff - prev[0]) / (ETA_PTS[i][0] - prev[0]);
        return prev[1] + frac * (ETA_PTS[i][1] - prev[1]);
      }
    }
    return ETA_PTS[ETA_PTS.length - 1][1];
  }
  function etaGoalLv(lv, expPct, goalLv) {
    var tgt = num(goalLv) || 285;
    if (lv >= tgt) return null;
    var eff = lv + Math.min(99, num(expPct)) / 100;
    var dNow = etaDayAt(eff), dTgt = etaDayAt(tgt);
    var plan = addDays(ETA_OPEN, Math.round(dNow));
    var late = Math.max(0, Math.round((today().getTime() - plan.getTime()) / 86400000));
    return addDays(ETA_OPEN, Math.round(dTgt) + late);
  }
  /* 이번 주 실제 격파 보스로 주간 보스 미션 점수 */
  var ETA_BOSS_ID = {
    "스우": "lotus", "데미안": "damien", "루시드": "lucid", "윌": "will",
    "더스크": "giant-monster-gloom", "진 힐라": "verus-hilla", "듄켈": "guard-captain-darknell",
    "검은 마법사": "black-mage", "힐데": "hilde", "세렌": "chosen-seren"
  };
  function etaWeeklyBoss(B, c) {
    var out = 0, sel = {}, list = (c.sc && c.sc.cleared) || [], i;
    for (i = 0; i < list.length; i++) {
      var id = ETA_BOSS_ID[list[i].name];
      if (id) sel[id] = list[i].diff || "hard";
    }
    if (B.CALC && B.CALC.challengers && typeof B.CALC.challengers.calc === "function") {
      var r = safe(function () { return B.CALC.challengers.calc({ level: c.lv, exp: 0, bosses: sel }); }, null);
      if (r && r.boss) out = num(r.boss.point);
    }
    if (!out) out = num(c.bossPoint);
    return { point: out, sel: sel };
  }
  /* v193 — 주간 성장 미션은 포인트 0점 · 코인 1,500/주 (이전 «주 500점» 상한 폐지 · WEEKLY_MISSION_COIN 은 위 weeklyMissionInfo 옆) */
  var HILDE_RANK = { easy: 1, normal: 2, hard: 3, extreme: 4 };
  function hildeNeedFor(target) {
    if (target >= 150000) return "extreme";
    if (target >= 110000) return "hard";
    if (target >= 70000) return "normal";
    return "";
  }
  function hildeDone(c, need) {
    if (!need) return true;
    var cur = String((c && c.hilde) || "").toLowerCase();
    return (HILDE_RANK[cur] || 0) >= (HILDE_RANK[need] || 99);
  }
  function etaGoalTierTxt(B, c, goal) {
    var target = (goal && goal.pt) || 110000;
    var gName = (goal && goal.name) || "그랜드마스터";
    /* 41차 — 일반 월드(챌섭 아님) 캐릭터에 챌린저스 시즌 점수·주간 미션 계획을 붙이지 않는다 */
    if (c && c.generalWorld) {
      return { v: "—", m: "일반 월드 캐릭터 — 챌린저스 시즌 점수·주간 미션 계획은 쓰지 않아요" };
    }
    var wb = etaWeeklyBoss(B, c);
    /* 63차 (v148) — 내 점수 = 레벨 점수 + 보스 점수(API 격파 ∪ 클리어 보스 입력) — v193 주간 미션 포인트 0점 */
    var total = num(c.points);
    var noBossHint = (c && !c.bossEffCount && !c.pointsManual) ? " · 클리어한 보스를 찍으면 점수가 정확해져요" : "";
    var needHilde = hildeNeedFor(target);
    var hildeTxt = { normal: "노멀", hard: "하드", extreme: "익스트림" }[needHilde] || "";
    var needHildeTxt = (needHilde && !hildeDone(c, needHilde)) ? " · " + hildeTxt + " 힐데 격파 필요" : "";
    /* 55차 (v136) — «완료» 판정을 점수만으로 하지 않고 **티어 판정(c.tier)** 과 같은 기준으로 봐요.
       · 점수 150,000 이어도 힐데(익스트림) 미격파면 실제 티어는 다이아몬드인데, 코멘트만
         «그랜드마스터 달성» 으로 나오던 모순(뮤즈 v134) → 점수는 넘었지만 게이트에서 막히면 «힐데 대기».
       · 직접 고른 티어가 목표 이상이면 c.tier 자체가 그 티어로 올라가 있어 여기서 함께 잡혀요. */
    var goalNo = 0;
    for (var gi = 0; gi < TIERS.length; gi++) {
      var TG = TIERS[gi];
      if (TG.point && TG.point <= target && !TG.rank) goalNo = TG.n;
    }
    /* 63차 (v148) — 내 점수를 직접 입력하지 않아도 레벨 + 보스 점수로 계속 계산해요 (v193 주간 미션 포인트 0점)
       · 클리어한 보스를 하나도 체크하지 않았으면 설명 끝에 «클리어한 보스를 체크하면 정확한 점수가 계산돼요» 안내를 붙여요 */
    var nowNo = c.tier ? num(c.tier.n) : 0;
    if (goalNo && nowNo >= goalNo) {
      return { v: "완료", m: gName + " 달성" };
    }
    if (total >= target) {
      /* 점수는 찼는데 게이트에서 막힌 경우 — 티어 카드와 같은 말로 적어요.
         (1인 격파뿐 아니라 입장 레벨도 게이트라, 둘 다 «조건»으로 적어 원인을 잘못 짚지 않게) */
      var gT = tierByNo(goalNo) || {};
      var gateBits = [];
      if (hildeTxt) gateBits.push(hildeTxt + " 힐데 1인 격파");
      if (gT.lv) gateBits.push("입장 Lv." + gT.lv);
      return { v: "힐데 대기", m: "점수 <b>" + comma(total) + "</b>점은 넘었지만 "
        + (gateBits.length ? "<b>" + gateBits.join(" · ") + "</b> 조건을 아직 못 넘어 " : "")
        + (c.tier ? "지금 티어는 <b>" + esc(c.tier.name) + "</b>" : "아직 티어 미달")
        + " — 넘으면 " + gName + noBossHint };
    }
    var needPts = Math.max(0, target - total);
    /* 260 미만 — 레벨 · 보스 점수는 1회성이라 고정값을 쓰지 않는다 */
    if (!c.lv || c.lv < 260) {
      return { v: "Lv.260 후", m: "+" + comma(needPts) + "점 · 레벨 260 달성 후 계산" + needHildeTxt + noBossHint };
    }
    /* v193 — 주간 성장 미션은 포인트 0점(챌린저스 코인 1,500/주)이라 «주간 출석 점수» 몫을 빼지 않아요.
       남은 점수 = 목표 레벨까지의 레벨 미션 + 보스 미션 필요분으로만 나눕니다 (예상일은 «Lv.285» 카드와 같은 etaGoalLv). */
    var goalLv = num(goal && goal.lv) || 285;
    var lvRest = 0;
    if (goalLv > c.lv) {
      var lpGoal = lvPtOf(B, { level: goalLv, exp: 0 });
      lvRest = Math.max(0, Math.min(needPts, lpGoal - num(c.levelPoint)));
    }
    var goalDate = etaGoalLv(c.lv, num(B && B.data && B.data.exp), goalLv);   /* 목표 레벨 예상일 — 이미 달성했으면 null */
    var bossNeed = Math.max(0, needPts - lvRest);
    var lvMemo = lvRest > 0 ? "Lv." + goalLv + " +" + comma(lvRest) : "";
    if (bossNeed <= 0) {
      /* 레벨 미션만으로 목표 점수를 채울 수 있어요 → 목표 레벨 예상일(있으면) · «레벨 미션으로 채워요» */
      var fillBits = [];
      if (lvRest > 0) fillBits.push(lvMemo);
      return {
        v: goalDate ? ("예상 " + etaMd(goalDate)) : "레벨 미션",
        m: "남은 +" + comma(needPts) + "점" + (fillBits.length ? " (" + fillBits.join(" · ") + ")" : "")
          + " · 레벨 미션으로 채워요"
          + needHildeTxt + noBossHint
      };
    }
    /* 보스 미션으로 채워야 하는 구간 — 상태(v)는 «목표 레벨이 찍히는 예상 날짜»(예: 예상 1/9(토)),
       목표 레벨을 이미 찍었으면 «보스 +N점». 시즌5 보스 미션 총 풀(159,700)에서 이미 잡은 몫을 빼고도
       남은 시즌에 target 에 못 닿는 «진짜 불가능»일 때만 «시즌 내 어려움»으로 적어요. */
    var goalDateTxt = goalDate ? etaMd(goalDate) : "";
    var needBits = [];
    if (goalDate) needBits.push("레벨 +" + comma(lvRest));
    var remainMemo = (goalDate ? "Lv." + goalLv + " 예상일(" + goalDateTxt + ") 기준 · " : "")
      + "남은 +" + comma(needPts) + "점" + (needBits.length ? " (" + needBits.join(" · ") + ")" : "");
    var bossPool = cwBossPoolMax(B);
    var earnedBoss = Math.min(bossPool, Math.max(0, Math.max(num(c.bossPoint), total - num(c.levelPoint))));
    var remainBoss = Math.max(0, bossPool - earnedBoss);
    if (total + lvRest + remainBoss < target) {
      return {
        v: "시즌 내 어려움",
        m: remainMemo + " · 보스 +" + comma(bossNeed) + "점 필요 — 남은 보스 미션 최대 +" + comma(remainBoss) + "점이라 부족해요" + needHildeTxt + noBossHint
      };
    }
    return {
      v: goalDate ? ("예상 " + goalDateTxt) : ("보스 +" + comma(bossNeed) + "점"),
      m: remainMemo + " · 보스 +" + comma(bossNeed) + "점 필요" + needHildeTxt + noBossHint
    };
  }
  /* v237 — 「이번 주 수로」 완료 여부 한 줄 막대. /api/char scheduler.guild_suro({done:bool}) 가 있을 때만(길드 있는 캐릭)
     · 완료 = 빨간 활성 · 미완료 = 회색 비활성 · 값이 없으면(미조회·비계정 캐릭) 아예 그리지 않는다 · 숫자 점수는 표시하지 않는다 */
  function suroBar(B) {
    var d = B && B.data;
    var gs = d && d.scheduler && d.scheduler.guild_suro;
    if (!gs || typeof gs.done !== "boolean") return "";
    var on = gs.done === true;
    return '<div class="c5d-suro' + (on ? "" : " off") + '" data-suro="' + (on ? "done" : "none") + '">'
      + '<span class="c5d-suro-d"></span>'
      + '<span class="c5d-suro-l">이번 주 수로</span>'
      + '<span class="c5d-suro-p">' + (on ? "완료" : "미완료") + '</span>'
      + '</div>';
  }
  function etaBlock(B, c) {
    return suroBar(B) + etaBlockInner(B, c);
  }
  function etaBlockInner(B, c) {
    var pr = B && typeof B.prefs === "function" ? B.prefs() : null;
    var goals = B && B.goals ? B.goals : {};
    var goal = (pr && goals[pr.goal]) || { name: "그랜드마스터", label: "285+그마", lv: 285, pt: 110000 };
    var cell = function (label, v, m) {
      return '<div class="c5d-etac"><span class="c5d-etal">' + label + '</span>'
        + '<b class="c5d-etav">' + v + '</b><em class="c5d-etam">' + m + '</em></div>';
    };
    if (!B.data) {
      return '<div class="c5d-eta">'
        + cell("Lv." + goal.lv, etaMd(etaGoalLv(200, 0, goal.lv)), "오픈런 기준")
        + cell("무기 해방", c.lib.pass ? "1/1~1/14" : "2월~", c.lib.pass ? "패스 ON ×3 · 주간 보스" : "패스 없음 ×1 · 주간 보스")
        + cell(goal.name, "~1월 중순", comma(goal.pt) + "점")
        + '</div>';
    }
    var d = B.data, lv = num(d.level), out = [];
    /* ── 일반 월드 — 챌린저스 시즌 목표(Lv.285·그랜드마스터)·주간 미션 계획은 쓰지 않는다 (v124 P0)
       · 안내 문구만 «시즌 점수는 안 쓴다»고 해 놓고 바로 옆에 Lv.285 목표·패스 3배가 남아 있던 모순 제거 */
    if (c.generalWorld) {
      /* 48차 (v128 P1) — 일반 월드·저레벨에 «해방 날짜»가 이미 잡힌 일정처럼 보이지 않게 해요.
         · Lv.255 미만 : 퀘스트 해금 전이므로 날짜 자체를 쓰지 않는다(v127 은 2/18 같은 날짜를 같이 띄웠어요)
         · Lv.255 이상 : 보유 흔적을 게임에서 읽지 못하므로 「예상」을 붙여 추정임을 밝힌다
         54차 (v134) — 패스는 일반 월드에서도 Lv.255+ 면 살 수 있다(공식 1.2.422).
         «패스 해당없음 ×1» 로 묶으면 ×3 날짜(1/1)와 라벨이 모순되므로 c5_calc 와 같은 규칙으로 적어요. */
      var gwVal, gwMemo;
      if (c.lib.done) { gwVal = "완료"; gwMemo = (c.lib.weapon ? "해방 완료" : "해방 완료"); }
      else if (lv < 255) { gwVal = "Lv.255 해금"; gwMemo = "지금 Lv." + lv + " · 해방 퀘스트 전 · " + libPassOffLabel(c); }
      else {
        gwVal = "예상 " + libEtaShort(c);
        gwMemo = ((c.lib.manualHeld || c.lib.manual)
            ? "흔적 " + comma(c.lib.held) + "/6,500 · 직접 입력"
            : (c.lib.auto > 0 ? "이번 주 격파 " + comma(c.lib.auto) + " 기준 추정" : "보유 흔적 미확인"))
          + " · " + (c.lib.pass ? "제네시스 패스 ON ×3" : libPassOffLabel(c));
      }
      /* 51차 (v130 P0) — 일반 월드에서 «챌린저스 목표 —» 빈 카드를 남기지 않아요.
         · 전에는 해방 칸 옆에 «챌린저스 목표 / —» 카드가 그대로 붙어, 값이 없는 카드가 한 칸 차지했다
         · 일반 월드는 시즌 점수·주간 미션을 쓰지 않으므로 숫자 카드는 그리지 않고,
           왜 없는지 한 줄(전폭 안내)만 남긴다 */
      return '<div class="c5d-eta gw">'
        + cell("무기 해방", gwVal, gwMemo)
        + '</div>';
    }
    /* 1) 목표 레벨 */
    var eLv = etaGoalLv(lv, d.exp, goal.lv);
    out.push(eLv
      ? cell("Lv." + goal.lv, etaMd(eLv), lv + " → " + goal.lv + " · " + (goal.lv - lv) + "레벨")
      : cell("Lv." + goal.lv, "달성 완료", "Lv." + lv));
    /* 2) 해방 — Lv.255 미만이면 퀘스트 해금 전이므로 1/14·0/6,500 같은 예상치를 띄우지 않는다 */
    if (c.lib.done) out.push(cell("무기 해방", "완료", c.lib.weapon ? "해방 완료" : "패스/무기 확인"));
    else if (lv < 255) out.push(cell("무기 해방", "Lv.255 해금", "지금 Lv." + lv + " · 해방 퀘스트 전"));
    else out.push(cell("무기 해방", "예상 " + libEtaShort(c),
      "흔적 " + comma(c.lib.held) + "/6,500" + (c.lib.manualHeld ? " · 직접 입력" : "") + (c.lib.pass ? " · 패스 적용 ×3" : " · 패스 없음 ×1")));
    /* 3) 목표 티어 — 목표 티어를 고를 수 없는 상태(값 «—»)면 빈 카드를 만들지 않는다 (v130 P0) */
    var gm = etaGoalTierTxt(B, c, goal);
    if (gm && gm.v && gm.v !== "—") out.push(cell(goal.name, gm.v, gm.m));
    return '<div class="c5d-eta">' + out.join("") + '</div>';
  }

  /* 35차 — 주석 문구에 섞인 <b> 가 esc() 로 태그째 보이던 문제.
     esc() 로 막은 뒤 우리가 쓰는 <b>…</b> 만 되살린다(다른 태그는 그대로 글자). */
  function richM(s) {
    return esc(s).replace(/&lt;b&gt;/g, "<b>").replace(/&lt;\/b&gt;/g, "</b>")
      .replace(/&lt;br\s*\/?&gt;/g, "<br>");
  }

  /* 매주 목(금요일이 공휴일인 주 · 공지 조기 공개)·금·토·일 오전 10시 자동 업데이트되는 이번 주 썬데이 메이플 데이터
     v246 — 2027-01-03(일) 스페셜 썬데이 메플 · 미라클 타임 (공식 이벤트 1454 · 12/31(목) 10:00 조기 공개 · 신정 금요일 공휴일 주) */
  var SUNDAY_MAPLE = {
    sundayDate: "2027-01-03",
    title: "스페셜 썬데이 메플 · 미라클 타임",
    evType: "miracle",
    /* v254 — 기본 카드는 핵심 3줄 + 추천 1줄만. 상세 확률은 probTable(기본 닫힘 아코디언)로 분리
       · 다음 주 일반 썬데이가 들어오면 probTable 이 없으면 «📊 큐브 확률 보기» 아코디언은 자동으로 안 보여요 */
    perks: [
      "1/3(일) 하루 종일 (00:00~23:59)",
      "잠재·에디·큐브·소울 등업 확률 2배",
      "보장 횟수 1회씩 증가 (골드·실버·브론즈 에디 미적용)"
    ],
    tips: [
      "큐브·잠재·에디·소울은 일요일에 몰아서 해요"
    ],
    probTable: {
      cols: ["구분", "레→에", "에→유", "유→레"],
      rows: [
        ["수상한", "1.98%", "—", "—"],
        ["장인·실버", "9.52%", "2.37%", "—"],
        ["명장·골드", "16.00%", "3.39%", "0.40%"],
        ["레드", "12.00%", "3.60%", "0.60%"],
        ["재설정·블랙", "30.00%", "7.00%", "2.80%"],
        ["에디 재설정", "4.76%", "1.96%", "1.40%"],
        ["에디·화이트에디", "9.52%", "3.92%", "1.40%"],
        ["소울 재설정", "3.00%", "1.18%", "0.66%"]
      ],
      note: "공식 공지(1454) 기준 · 소수점 둘째 자리 반올림 · 대적자 블랙 큐브 = 블랙 큐브"
    },
    image: "assets/sunday-maple.png",
    url: "https://maplestory.nexon.com/News/Event/1454",
    action: "price"
  };
  root.C5_SUNDAY_MAPLE = SUNDAY_MAPLE;
  /* v205 — 썬데이 카드 노출 창: 평소엔 금·토·일, 공휴일 주(금요일 공휴일) 목요일에 새 sundayDate 공지가 조기 공개되면 목요일 당일부터
     · 어느 요일이든 이번 주 일요일(sundayDate)과 오늘이 같은 주일 때만 보여요 — 목요일에 아직 지난주 sundayDate 면 그대로 숨어요 */
  function sundayWindow(now) {
    var dow = now.getDay(); /* 4=목, 5=금, 6=토, 0=일 */
    if (dow !== 4 && dow !== 5 && dow !== 6 && dow !== 0) return null;
    var addDays = (dow === 4) ? 3 : (dow === 5) ? 2 : (dow === 6 ? 1 : 0);
    var sun = new Date(now.getFullYear(), now.getMonth(), now.getDate() + addDays);
    var sunYmd = ymd(sun);
    if (!SUNDAY_MAPLE || !SUNDAY_MAPLE.sundayDate || SUNDAY_MAPLE.sundayDate !== sunYmd) return null;
    return { dow: dow, sun: sun, sunYmd: sunYmd };
  }
  root.C5_SUNDAY_WINDOW = sundayWindow;
  function sundayMapleHtml() {
    try {
      var now = todayD();
      var win = sundayWindow(now);
      if (!win) return "";
      var sun = win.sun;
      if ((!Array.isArray(SUNDAY_MAPLE.perks) || !SUNDAY_MAPLE.perks.length) && !SUNDAY_MAPLE.image) return "";
      var md = (sun.getMonth() + 1) + "/" + sun.getDate() + "(일)";
      var h = '<div class="c5d-sun"><div class="c5d-sun-h">'
        + '<span class="c5d-sun-t">☀️ ' + esc(SUNDAY_MAPLE.title || "이번 주 썬데이 메이플") + '</span>'
        + '<span class="c5d-sun-d">' + esc(md) + '</span></div>';
      if (SUNDAY_MAPLE.image) {
        var imgTag = '<img class="c5d-sun-img" src="' + esc(SUNDAY_MAPLE.image) + '" alt="썬데이 메이플">';
        h += SUNDAY_MAPLE.url
          ? '<a href="' + esc(SUNDAY_MAPLE.url) + '" target="_blank" rel="noopener" style="display:block">' + imgTag + '</a>'
          : imgTag;
      }
      if (Array.isArray(SUNDAY_MAPLE.perks) && SUNDAY_MAPLE.perks.length) {
        h += '<ul class="c5d-sun-ul">';
        for (var i = 0; i < SUNDAY_MAPLE.perks.length; i++) {
          h += '<li>' + esc(SUNDAY_MAPLE.perks[i]) + '</li>';
        }
        h += '</ul>';
      }
      if (Array.isArray(SUNDAY_MAPLE.tips) && SUNDAY_MAPLE.tips.length) {
        h += '<div class="c5d-sun-tip"><b>💡 챌섭 추천</b>' + esc(SUNDAY_MAPLE.tips.join(" · ")) + '</div>';
      }
      /* v254 — 📊 큐브 확률 보기 아코디언(기본 닫힘 · 모바일 390px 공지형 표). probTable 이 없으면 자동 미노출 */
      var PT = SUNDAY_MAPLE.probTable;
      if (PT && Array.isArray(PT.cols) && PT.cols.length && Array.isArray(PT.rows) && PT.rows.length) {
        h += '<details class="c5d-sun-prob"><summary><span>📊 큐브 확률 보기</span><span class="ar" aria-hidden="true"></span></summary>'
          + '<div class="c5d-sun-ptw"><table class="c5d-sun-pt"><thead><tr>';
        var ci, ri;
        for (ci = 0; ci < PT.cols.length; ci++) h += '<th class="' + (ci === 0 ? "k" : "v") + '">' + esc(PT.cols[ci]) + '</th>';
        h += '</tr></thead><tbody>';
        for (ri = 0; ri < PT.rows.length; ri++) {
          var prw = PT.rows[ri] || [];
          h += '<tr>';
          for (ci = 0; ci < PT.cols.length; ci++) {
            var pv = (prw[ci] === null || prw[ci] === undefined || prw[ci] === "") ? "—" : String(prw[ci]);
            h += '<td class="' + (ci === 0 ? "k" : (pv === "—" ? "v na" : "v")) + '">' + esc(pv) + '</td>';
          }
          h += '</tr>';
        }
        h += '</tbody></table></div>';
        if (PT.note) h += '<div class="c5d-sun-ptn">' + esc(PT.note) + '</div>';
        h += '</details>';
      }
      var sunTxt = [SUNDAY_MAPLE.title || ""].concat(SUNDAY_MAPLE.perks || [], SUNDAY_MAPLE.tips || []).join(" ");
      var evType = SUNDAY_MAPLE.evType || (/미라클/.test(sunTxt) ? "miracle" : (/샤타|샤이닝|스타포스/.test(sunTxt) ? "shata" : ""));
      if (SUNDAY_MAPLE.action === "price" || evType) {
        h += '<button type="button" class="c5d-sun-go" data-sun-go="price" data-sun-ev="' + esc(evType) + '">💹 스펙업 효율 · 실시간 시세 바로가기 →</button>';
      }
      /* v141 — url 필드를 실제로 쓰이게 한다(전에는 값만 있고 링크가 없었어요) */
      if (SUNDAY_MAPLE.url) {
        h += '<a class="c5d-sun-src" href="' + esc(SUNDAY_MAPLE.url) + '" target="_blank" rel="noopener">공식 이벤트 원문 →</a>';
      }
      h += '</div>';
      return h;
    } catch (e) { return ""; }
  }
  if (typeof document !== "undefined" && !root.__c5SunGoBound) {
    root.__c5SunGoBound = true;
    document.addEventListener("click", function (ev) {
      try {
        var abLi = ev.target && ev.target.closest ? ev.target.closest(".c5d-ab li") : null;
        if (abLi) { abLi.classList.toggle("open"); return; }
        var btn = ev.target && ev.target.closest ? ev.target.closest('[data-sun-go="price"]') : null;
        if (!btn) return;
        var evMode = btn.getAttribute("data-sun-ev") || "";
        if (evMode && root.C5_CALC && root.C5_CALC.price && typeof root.C5_CALC.price.setEvent === "function") {
          root.C5_CALC.price.setEvent(evMode);
        }
        var tb5 = document.getElementById("tb5") || document.querySelector('[data-tab="5"]');
        if (tb5) tb5.click();
        setTimeout(function () {
          try {
            var pel = document.getElementById("calc-price");
            if (pel && pel.scrollIntoView) pel.scrollIntoView({ behavior: "smooth", block: "start" });
            else window.scrollTo({ top: 0, behavior: "smooth" });
          } catch (e2) {}
        }, 60);
      } catch (e) {}
    });
  }

  /* 35차 — 오늘의 코멘트 머리에 내 환산·보스컷 한 줄 (환산앱 연동) */
  function specStrip(B, c) {
    if (!B.data || B.data.manualOnly === true) return "";
    var sp = SP();
    if (!sp) return "";
    var nb = nbGate(spa("nextBoss"), c && c.lv);
    var h = '<div class="c5d-kvrow c5d-specrow">'
      + '<span class="c5d-kv2">' + gloss("환산", "환산주스탯 — 장비·스탯을 보스 기준 환산으로 비교한 값") + ' <b>' + comma(sp.conv) + '</b><i class="c5d-est">추정</i></span>'
      + '<span class="c5d-kv2">' + gloss("헥사환산", "6차 헥사코어 강화를 반영한 환산") + ' <b>' + comma(sp.hexa) + '</b><i class="c5d-est">추정</i></span>'
      + bossCutHtml(nb, true);
    return h + '</div>';
  }

  /* 50차 (v129) — 보스컷의 두 가지 사실을 나눠 적는다 (뮤즈 v128 점검보고 P1)
     · 스펙(환산·헥사환산)이 컷을 넘었는가  → 「스펙 충족 / 스펙 부족」
     · 입장 레벨·포스를 넘었는가            → 「입장 가능 / 입장 Lv.N 필요」
     전에는 「보스컷 …까지」만 적어, 레벨이 모자라 실제로는 못 들어가는 보스도
     «지금 잡을 수 있다»로 읽혔어요. (게이트에 걸린 보스는 nextBoss 가 best 에서 빼지만,
     입장 레벨을 모르는 옛 캐시·수동 입력에서는 그대로 올 수 있어요) */
  function bossCutLabel(r, myLv){
    var need = num(r && r.lv), me = num(myLv);
    var lvOk = !(need > 0 && me > 0 && me < need);
    var spec = (r && r.ratio >= 1) ? "스펙 충족" : "스펙 부족";
    var entry = lvOk ? "입장 가능" : ("입장 Lv." + need + " 필요");
    var forceTxt = "";
    if (r && r.blocked === "force") forceTxt = (r.forceKind || "") + "포스 " + num(r.needForce) + " 필요";
    return { spec: spec, entry: entry + (forceTxt ? " · " + forceTxt : ""),
             short: spec + " · " + (lvOk ? "입장 가능" : "Lv." + need + " 필요"),
             /* 머리 칩은 좀 좁다 — 스펙은 «보스컷 …까지»가 이미 말하니 어긋짐만 짧게 */
             chip: lvOk ? "입장 가능" : "스펙 충족 · Lv." + need + " 필요",
             lvOk: lvOk, needLv: need };
  }
  /* 51차 (v130 P0) — 수동 레벨이 입장 게이트보다 낮으면 «잡을 수 있는 최고 보스»가 아니어요.
     · 환산 엔진(C5_SPEC)은 «API 캐릭터 레벨»로 게이트를 판단해서, 수동 Lv.1 을 넣어도
       가엔슬(Lv.190)·스우(Lv.190)가 그대로 «입장 가능»으로 남았어요.
     · 화면이 실제로 쓰는 레벨(수동 우선, c.lv = 병합 레벨)로 다시 비교해 nb.level 을 갈아 끼워요. */
  function nbGate(nb, lv){
    if (!nb || !nb.best) return nb;
    var me = num(lv);
    if (!(me > 0)) return nb;
    var out = {}, k;
    for (k in nb) if (Object.prototype.hasOwnProperty.call(nb, k)) out[k] = nb[k];
    out.level = me;
    var need = num(nb.best.lv);
    out.lvLocked = !!(need > 0 && me < need);
    out.needLv = out.lvLocked ? need : 0;
    return out;
  }
  function bossCutHtml(nb, withNext){
    if (!nb || !nb.best) return "";
    var b = nb.best, L = bossCutLabel(b, nb.level), i;
    /* 잠긴 컷(입장 레벨 미달)은 «…까지»라고 적지 않는다 — 「스펙 충족 · Lv.190 필요」만 남긴다 (v130 P0) */
    var h = '<span class="c5d-kv2">' + gloss("보스컷", "지금 스펙으로 잡을 수 있는 최고 보스 기준") + ' <b>'
      + esc(b.name) + ' ' + esc(diffKr(b.diff)) + '</b>' + (L.lvOk ? '까지' : '')
      + ' <i class="c5d-est c5d-est2" title="스펙(환산·헥사환산) 기준: ' + esc(L.spec) + ' / 입장 레벨: ' + esc(L.entry) + '">'
      + esc(L.short) + '</i>'
      + (b.src ? ' <i class="c5d-est c5d-est2" title="공개 실측이 아닌 추정치">' + esc(b.src) + '</i>' : '') + '</span>';
    if (withNext && nb.next) {
      var nx = nb.next, nLv = num(nx.lv), me = num(nb.level);
      /* v130 — «다음 컷»의 입장 레벨도 화면 레벤(수동 우선)로 다시 본다 */
      var nLvShort = !!(nLv > 0 && me > 0 && me < nLv);
      var nEntry = nLvShort ? ("입장 Lv." + nLv + " 필요")
        : (nx.blocked === "lv" ? ("입장 Lv." + num(nx.needLv || nLv) + " 필요")
        : (nx.blocked === "force" ? ((nx.forceKind || "") + "포스 " + num(nx.needForce) + " 필요") : "입장 가능"));
      h += '<span class="c5d-kv2">다음 <b>' + esc(nx.name) + ' ' + esc(diffKr(nx.diff)) + '</b> −' + comma(nb.need)
        + ' <i class="c5d-est2" title="스펙(환산) 기준 −' + comma(nb.need) + ' / 입장 레벨: ' + esc(nEntry) + '">· ' + esc(nEntry) + '</i></span>';
    } else if (withNext && nb) {
      h += '<span class="c5d-kv2">표에 있는 컷 전부 가능</span>';
    }
    return h;
  }
  /* ── v159 — 「오늘의 코멘트」 캐릭터 API 맞춤 피드백 ─────────────────────
     /api/char(items·symbols·hexa·ability·scheduler)와 /api/spec(환산·보스컷)을
     분석해 이 캐릭터에게 바로 쓸모 있는 코멘트만 골라요. 모두 참고('i') 항목이고
     해요체로 적어요. 데이터가 없거나 수동입력이면 그 항목만 조용히 건너뛰어요. */
  function diagCharFeedback(B, c) {
    var out = [], i, j;
    var d = B && B.data;
    if (!d || d.manualOnly === true) return out;
    var list = eqItemsFor(d);

    /* 주스탯 키(히어로 → str/STR) — 직업 데이터 기준, 없으면 STR */
    var mainKey = "str", mainLbl = "STR";
    try {
      var fjob = finalJobOf(d.job || "");
      var jd0 = jobEntry((fjob && fjob.name) || d.job || "");
      var stL0 = statLabelOf((fjob && fjob.name) || d.job || "", jd0);
      mainLbl = String((stL0 && stL0.main) || "STR").split(/[\/·,\s]+/)[0] || "STR";
      mainKey = mainLbl.toLowerCase();
      if (mainKey === "hp") mainKey = "max_hp";
    } catch (eM) { mainKey = "str"; mainLbl = "STR"; }

    /* 1) 추옵 — 환산 급수(주스탯 + 올스탯%×10 + 공/마×4)가 레벨×0.6 미만인 부위 (v199)
       · 순수 주스탯만 세면 올스탯%·공격력/마력이 빠져 실제보다 낮게 보였어요.
       · 「도전자의 ~」처럼 추옵을 바꿀 수 없는 고정 장비는 제외해요. */
    try {
      var cls0 = String((fjob && fjob.name) || d.job || "");
      var isXen0 = (cls0 === "제논"), isDA0 = (cls0 === "데몬어벤져"), isMag0 = (mainLbl === "INT");
      var atkKey0 = isMag0 ? "magic_power" : "attack_power";
      var atkLbl0 = isMag0 ? "마력" : "공격력";
      var addRows = [], fixed0 = 0;
      for (i = 0; i < list.length; i++) {
        var it0 = list[i] || {}, lv0 = num(it0.lv), ad0 = it0.add || {};
        var nm0 = String(it0.name || it0.slot || "");
        if (!lv0) continue;
        if (/무기|보조무기|엠블렘|안드로이드|칭호|뱃지|훈장|포켓/.test(String(it0.slot || ""))) continue;
        if (/^도전자의\s/.test(nm0)) { fixed0++; continue; }   /* 아이템 버닝 추옵 고정 장비 */
        var all0 = num(ad0.all_stat), atk0 = num(ad0[atkKey0]), pure0, parts0 = [];
        if (isXen0) {
          var sx0 = num(ad0.str), dx0 = num(ad0.dex), lx0 = num(ad0.luk), xp0 = [];
          pure0 = (sx0 + dx0 + lx0) / 2;
          if (sx0) xp0.push("STR " + sx0);
          if (dx0) xp0.push("DEX " + dx0);
          if (lx0) xp0.push("LUK " + lx0);
          if (xp0.length) parts0.push(xp0.join(" + "));
        } else if (isDA0) {
          var hp0 = num(ad0.max_hp);
          pure0 = hp0 / 17.5;
          if (hp0) parts0.push("최대 HP " + comma(hp0));
        } else {
          pure0 = num(ad0[mainKey]);
          if (pure0) parts0.push(mainLbl + " " + pure0);
        }
        if (all0) parts0.push("올스탯 " + all0 + "%");
        if (atk0) parts0.push(atkLbl0 + " " + atk0);
        var cv0 = Math.round(pure0 + all0 * 10 + atk0 * 4);
        if (cv0 <= 0) continue;
        addRows.push({ slot: String(it0.slot || ""), name: nm0, lv: lv0, v: cv0, expr: parts0.join(" + ") });
      }
      if (addRows.length >= 4) {
        addRows.sort(function (a, b) { return a.v - b.v; });
        var weak0 = [];
        for (i = 0; i < addRows.length; i++) if (addRows[i].v < addRows[i].lv * 0.6) weak0.push(addRows[i]);
        if (weak0.length) {
          var wt = [], wextra = [], wdet = [];
          for (i = 0; i < weak0.length && i < 3; i++) {
            wt.push(esc(weak0[i].name) + " <b>" + weak0[i].v + "급</b>");
            wdet.push(weak0[i].name + " " + weak0[i].v + "급" + (weak0[i].expr ? " (" + weak0[i].expr + ")" : ""));
          }
          for (i = 3; i < weak0.length && i < 6; i++) wextra.push(weak0[i].name + " " + weak0[i].v + "급");
          var topA = addRows[addRows.length - 1];
          var formTxt = isXen0 ? "(STR+DEX+LUK)÷2 + 올스탯%×10 + " + atkLbl0 + "×4"
            : (isDA0 ? "최대 HP÷17.5 + 올스탯%×10 + " + atkLbl0 + "×4"
              : mainLbl + " + 올스탯%×10 + " + atkLbl0 + "×4");
          /* v254 — 한 줄 요약(계산식·기준 유지, 상세 나열은 뺌) */
          var mAdd = "환산 급수(" + formTxt + ") · 레벨×0.6 미만 " + weak0.length + "부위 · 최고 " + topA.name + " " + topA.v + "급"
            + (fixed0 > 0 ? " · 도전자의 장비 " + fixed0 + "부위 제외" : "");
          out.push({ k: "i", t: "추옵 낮은 부위 — " + wt.join(" · ") + (weak0.length > 3 ? " 외 " + (weak0.length - 3) + "부위" : ""), m: mAdd });
        }
      }
    } catch (e1) {}

    /* 2) 잠재 — 윗잠 유니크·2줄 · 에디 레어 */
    try {
      var uniq0 = [], two0 = [], rare0 = [];
      for (i = 0; i < list.length; i++) {
        var it1 = list[i] || {}, sl1 = String(it1.slot || "");
        if (/안드로이드|칭호|예비 특수 반지/.test(sl1)) continue;
        var pg1 = String(it1.pot || ""), ag1 = String(it1.addpot || "");
        if (pg1 === "유니크") uniq0.push(it1);
        if (ag1 === "레어") rare0.push(it1);
        if ((pg1 === "유니크" || pg1 === "레전드리") && it1.p1 && it1.p2 && !it1.p3) two0.push(it1);
      }
      if (uniq0.length || rare0.length) {
        var pt = [];
        if (uniq0.length) pt.push("윗잠 유니크 <b>" + uniq0.length + "부위</b>");
        if (rare0.length) pt.push("에디 레어 <b>" + rare0.length + "부위</b>");
        var pm = [];
        if (two0.length) {
          var t0 = [];
          for (i = 0; i < two0.length && i < 5; i++) t0.push(esc(two0[i].slot || ""));
          pm.push("윗잠 2줄 " + two0.length + "부위(" + t0.join("·") + (two0.length > 5 ? "…" : "") + ")부터 3줄");
        }
        if (rare0.length) {
          var r0 = [];
          for (i = 0; i < rare0.length && i < 3; i++) r0.push(esc(rare0[i].name || rare0[i].slot || ""));
          pm.push("에디 레어: " + r0.join(" · ") + (rare0.length > 3 ? " 외 " + (rare0.length - 3) + "부위" : "") + "<br>에픽 2줄이 먼저예요");
        }
        var mP = [];
        if (two0.length) mP.push("윗잠 2줄 " + two0.length + "부위부터 3줄");
        if (rare0.length) mP.push("에디 레어 " + rare0.length + "부위부터 에픽 2줄");
        if (pm.length) out.push({ k: "i", t: "잠재 보강 — " + pt.join(" · "), m: mP.join(" · ") });
      }
    } catch (e2) {}

    /* 3) 미장착 슬롯 — 실제 장비 데이터가 충분할 때만 */
    try {
      if (list.length >= 10) {
        var needSlots = ["모자", "상의", "하의", "신발", "장갑", "망토", "어깨장식", "무기", "보조무기", "엠블렘",
          "얼굴장식", "눈장식", "귀고리", "펜던트", "벨트", "반지1", "반지2", "반지3", "반지4"];
        var haveS = {};
        for (i = 0; i < list.length; i++) haveS[String((list[i] || {}).slot || "")] = 1;
        var missS = [];
        for (i = 0; i < needSlots.length; i++) if (!haveS[needSlots[i]]) missS.push(needSlots[i]);
        if (missS.length) {
          out.push({ k: "i", t: "비어 있는 장비 슬롯 — <b>" + missS.slice(0, 4).join(" · ") + "</b>" + (missS.length > 4 ? " 외 " + (missS.length - 4) + "곳" : ""),
            m: "비어 있으면 환산에서 빠져요 · 상점·이벤트 보상으로 채워요" });
        }
      }
    } catch (eSlot) {}

    /* 4) 스타포스 다음 1성 — C5_SPEC.gearPlan() 효율 1순위 */
    try {
      var gp = null;
      try { if (root.C5_SPEC && typeof root.C5_SPEC.gearPlan === "function") gp = root.C5_SPEC.gearPlan(4); } catch (eGP) { gp = null; }
      if (gp && gp.length) {
        var g0 = gp[0];
        var mSf = "기대 환산 +" + comma(Math.round(num(g0.gain))) + " · 약 " + (num(g0.cost) / 1e8).toFixed(1) + "억(억당 " + (Math.round(num(g0.perEok) * 10) / 10) + ") · 다음 1성 효율 1순위";
        out.push({ k: "i", t: "스타포스 1순위 — " + esc(String(g0.slot || "") + " " + (g0.name || "")) + " " + g0.star + "→" + g0.to + "성", m: mSf });
      } else if (list.length >= 5) {
        var stRows = [];
        for (i = 0; i < list.length; i++) {
          var it2 = list[i] || {}, st2 = num(it2.star), lv2 = num(it2.lv);
          if (st2 > 0 && lv2 >= 130) stRows.push({ name: String(it2.name || it2.slot || ""), star: st2 });
        }
        if (stRows.length) {
          stRows.sort(function (a, b) { return a.star - b.star; });
          var mn = stRows[0].star;
          if (mn < 22) {
            var sn = [];
            for (i = 0; i < stRows.length && sn.length < 3; i++) if (stRows[i].star === mn) sn.push(esc(stRows[i].name));
            out.push({ k: "i", t: "스타포스 — " + mn + "성 장비부터 올려 보세요",
              m: sn.join(" · ") + " 등 " + stRows.length + "부위 " + mn + "~" + stRows[stRows.length - 1].star + "성 · 환산이 준비되면 효율 1순위를 짚어 드려요" });
          }
        }
      }
    } catch (e3) {}

    /* 5) 6차 HEXA 코어 — 직업 탭 «지금 강화해야 할 6차 코어»와 같은 엔진(hxSteps/hxCosts)의
          «조각순» 1순위 고정 (v252 — 사용자 지시: 「통일시켜두개를」 · 「바뀌면안되지」 · 「기본은 조각순으로바꿔」)
          · 직업 탭에서 기운순으로 바꿔도 현황판 코멘트는 항상 조각순 1순위 그대로
          · 순서표 데이터가 없는 직업만 기존 C5_SPEC.hexaPlan() 폴백 */
    try {
      var hl = (d.hexa && d.hexa.list) || [];
      var finJ = "";
      try { finJ = finalJobOf(d.job || "").name || String(d.job || ""); } catch (eFin) { finJ = String(d.job || ""); }
      var jHx = finJ ? jobHexaX(finJ) : null;
      var scHx = (finJ === "히어로") ? "hero" : "job";
      var pick = null;
      try { pick = (jHx && jHx.orders) ? sixTopPick(B, jHx, scHx) : null; } catch (ePick) { pick = null; }
      if (pick) {
        var mHx = "조각 <b>" + comma(num(pick.piece)) + "</b>"
          + (num(pick.sole) > 0 ? " · 기운 <b>" + comma(num(pick.sole)) + "</b>" : "")
          + " · (조각순 1순위)";
        out.push({ k: "i", t: "6차 코어 1순위 — <b>" + esc(pick.name) + "</b> " + esc(pick.lvTxt), m: mHx });
      } else {
        var hp = null;
        try { if (root.C5_SPEC && typeof root.C5_SPEC.hexaPlan === "function") hp = root.C5_SPEC.hexaPlan(); } catch (eHP) { hp = null; }
        var zeroC = [];
        var hsOpenFb = hxHexaStatOpen(d);
        if (hp && hp.length && hsOpenFb) hp = hp.filter(function (x) { var n0 = hxHexaStatNo(x && x.name); return !(n0 && hsOpenFb[n0]); });
        for (i = 0; i < hl.length; i++) {
          if (num(hl[i].level) <= 0) {
            var n1 = hxHexaStatNo(hl[i].name);
            if (!(n1 && hsOpenFb && hsOpenFb[n1])) zeroC.push(String(hl[i].name || ""));
          }
        }
        if (hp && hp.length) {
          var h0 = hp[0];
          var mHx2 = "조각 " + comma(num(h0.piece)) + (num(h0.sole) > 0 ? " · 기운 " + comma(num(h0.sole)) : "")
            + " · 헥사환산 <b>+" + comma(Math.round(num(h0.gain))) + "</b>"
            + (num(h0.perPiece) > 0 ? " (조각당 " + (Math.round(num(h0.perPiece) * 10) / 10) + ")" : "")
            + " · 다음 1레벨 효율 1순위";
          if (zeroC.length) mHx2 += " · 0Lv: " + zeroC.map(function (x) { return esc(x); }).join("·");
          out.push({ k: "i", t: "6차 코어 1순위 — <b>" + esc(h0.name) + "</b> " + h0.lv + "→" + h0.to + "Lv", m: mHx2 });
        } else if (hl.length) {
          var lowC = [];
          for (i = 0; i < hl.length; i++) if (num(hl[i].level) <= 1 && !/야누스/.test(String(hl[i].name || ""))) lowC.push(String(hl[i].name || ""));
          if (lowC.length) {
            out.push({ k: "i", t: "6차 코어 — 1Lv 이하인 코어 " + lowC.length + "개",
              m: lowC.slice(0, 4).map(function (x) { return esc(x); }).join(" · ") + " · 조각이 모이는 대로 먼저 올려요" });
          }
        }
      }
    } catch (e4) {}

    /* 6) 심볼 — 다음 레벨이 가장 가까운·먼 심볼과 가장 낮은 레벨 */
    try {
      var sym0 = d.symbols || {};
      var grps = [["arcane", "아케인"], ["authentic", "어센틱"], ["grand", "그랜드"], ["prime", "프라임"]];
      var allS = [], sparts = [];
      for (i = 0; i < grps.length; i++) {
        var arrS = sym0[grps[i][0]] || [];
        if (!arrS.length) continue;
        var minL = 999, maxL = 0;
        for (j = 0; j < arrS.length; j++) {
          var s1 = arrS[j] || {}, slv1 = num(s1.level);
          var mmc = symMaxOf(B, s1, grps[i][0]);
          var fullc = slv1 >= mmc.max;
          var g1 = num(s1.growth), n1 = num(s1.need);
          /* v178 P1-3b — symTile 과 같은 보정: 그랜드 심볼(탈라하트 등) API 성장치가 필요치보다 크면(3,326/581)
             레벨이 최대가 아닐 때 0으로 맞춰 «가장 가까운 심볼»로 잘못 뽑히지 않게 한다 */
          if (n1 > 0 && g1 >= n1 && !fullc) g1 = 0;
          if (slv1 < minL) minL = slv1;
          if (slv1 > maxL) maxL = slv1;
          allS.push({ name: String(s1.name || ""), level: slv1, growth: g1, need: n1, full: fullc });
        }
        sparts.push(grps[i][1] + " " + arrS.length + "종 " + (minL === maxL ? "Lv." + minL : "Lv." + minL + "~" + maxL));
      }
      if (allS.length) {
        var near0 = null, lowLv = 999, lowNames = [];
        for (i = 0; i < allS.length; i++) {
          var y0 = allS[i];
          /* v178 P1-3b — 만렙(full)이거나 성장치 0(보정된 탈라하트 등)은 «다음 레벨이 가장 가까운» 후보로 뽑지 않는다 */
          if (y0.need > 0 && !y0.full && y0.growth > 0) {
            var pct0 = y0.growth / y0.need;
            if (!near0 || pct0 > near0.pct) near0 = { name: y0.name, growth: y0.growth, need: y0.need, pct: pct0 };
          }
          if (y0.level < lowLv) lowLv = y0.level;
        }
        for (i = 0; i < allS.length; i++) if (allS[i].level === lowLv) lowNames.push(allS[i].name);
        var mSym = [];
        if (near0) mSym.push("다음 임박 " + esc(near0.name) + "(" + comma(near0.growth) + "/" + comma(near0.need) + ")");
        if (lowNames.length) mSym.push("최저 Lv." + lowLv + " " + lowNames.length + "종");
        out.push({ k: "i", t: "심볼 — " + sparts.join(" · "), m: mSym.join(" · ") });
      }
    } catch (e5) {}

    /* 7) 어빌리티 — 보스전에 안 붙는 줄이 있으면 교체 후보로 */
    try {
      var ab0 = d.ability || {}, abl = ab0.lines || [];
      var weakAb = [];
      for (i = 0; i < abl.length; i++) {
        var ln0 = String(abl[i] || "");
        if (/(STR|DEX|INT|LUK|최대 HP|점프력|이동속도|방어력|아이템 드롭|메소 획득)/.test(ln0) && !/보스|재사용|상태 이상|크리티컬|패시브|버프/.test(ln0)) weakAb.push(ln0);
      }
      if (weakAb.length) {
        out.push({ k: "i", t: "어빌리티 — " + (ab0.grade ? esc(ab0.grade) + " " : "") + abl.length + "줄 중 " + weakAb.length + "줄 교체 후보",
          m: esc(weakAb.join(" · ")) });
      }
    } catch (e6) {}

    /* 8) 보스컷 — 환산 기준 아직 안 잡은 도전 가능 보스 + 다음 컷 */
    try {
      var rows0 = null, nb0 = null;
      try { if (root.C5_SPEC && typeof root.C5_SPEC.rows === "function") rows0 = root.C5_SPEC.rows(); } catch (eR) { rows0 = null; }
      try { if (root.C5_SPEC && typeof root.C5_SPEC.nextBoss === "function") nb0 = root.C5_SPEC.nextBoss(); } catch (eN) { nb0 = null; }
      var sc0 = d.scheduler || null;
      if (rows0 && rows0.length && nb0 && sc0 && sc0.cleared) {
        var NAL = { "선택받은 세렌": "세렌", "시즌 보스 힐데": "힐데", "가디언 엔젤 슬라임": "가엔슬",
          "감시자 칼로스": "칼로스", "최초의 대적자": "대적자", "찬란한 흉성": "흉성" };
        var DKR = { easy: "이지", normal: "노멀", hard: "하드", chaos: "카오스", extreme: "익스트림" };
        var clBoss = {}, clRow = {};
        for (i = 0; i < sc0.cleared.length; i++) {
          var pq = String(sc0.cleared[i] || "").split("|"), cnm = pq[0], cdf = DKR[pq[1]] || pq[1] || "";
          var nnm = NAL[cnm] || cnm;
          clBoss[nnm] = 1;
          clRow[nnm + "|" + cdf] = 1;
        }
        var bReq = nb0.best ? num(nb0.best.req) : 0;
        var cand0 = [];
        for (i = 0; i < rows0.length; i++) {
          var rr = rows0[i];
          if (!rr || !rr.eligible || num(rr.ratio) < 1) continue;
          if (clBoss[rr.name] || clRow[rr.name + "|" + rr.diff]) continue;
          if (bReq > 0 && num(rr.req) < bReq * 0.8) continue;
          cand0.push(rr);
        }
        cand0.sort(function (a, b) { return num(b.ratio) - num(a.ratio); });
        var candT = [], nextT = "";
        if (nb0.next && !nb0.next.blocked && num(nb0.need) > 0) {
          nextT = "다음 컷 " + esc(diffKr(nb0.next.diff)) + " " + esc(nb0.next.name) + " · 헥사환산 " + comma(Math.round(num(nb0.need)))
            + " 남았어요(지금 " + Math.round(num(nb0.next.ratio) * 100) + "%)";
        }
        if (cand0.length) {
          for (i = 0; i < cand0.length && i < 3; i++) candT.push(esc(diffKr(cand0[i].diff)) + " " + esc(cand0[i].name) + " " + Math.round(num(cand0[i].ratio) * 100) + "%");
          var mB0 = [];
          if (nb0.next && !nb0.next.blocked && num(nb0.need) > 0) {
            mB0.push("다음 컷 " + esc(diffKr(nb0.next.diff)) + " " + esc(nb0.next.name) + " (헥사 +" + comma(Math.round(num(nb0.need))) + " · " + Math.round(num(nb0.next.ratio) * 100) + "%)");
          } else {
            mB0.push("배율 100% 이상 · 이번 주 기록에 없는 보스");
          }
          var wl0 = num(sc0.weekly_limit), wc0 = num(sc0.weekly_clears);
          if (wl0 > 0 && wc0 >= wl0) mB0.push("한도 " + wc0 + "/" + wl0);
          out.push({ k: "i", t: "안 잡은 보스 — <b>" + candT.join(" · ") + "</b>", m: mB0.join(" · ") });
        } else if (nextT && nb0.best) {
          out.push({ k: "i", t: "다음 보스컷은 <b>" + esc(diffKr(nb0.next.diff)) + " " + esc(nb0.next.name) + "</b>",
            m: "헥사 +" + comma(Math.round(num(nb0.need))) + " · 지금 " + Math.round(num(nb0.next.ratio) * 100) + "% · 최고 컷 " + esc(diffKr(nb0.best.diff)) + " " + esc(nb0.best.name) + " " + Math.round(num(nb0.best.ratio) * 100) + "%" });
        }
      }
    } catch (e7) {}

    return out;
  }
  /* v255 — 오늘 챙길 일 우선순위: 0 D-N 묶음 · 1 주간/안 잡은 보스·경고 · 2 6차 코어 · 3 심볼 · 4 장기·선택 · 9 달성 */
  function diagRankItem(it) {
    if (!it) return 9;
    if (it.dueGroup) return 0;
    var t = String(it.t || "");
    if (it.k === "w") return 1;
    if (/안 잡은 보스|주간 보스|보스 격파 기록|다음 보스컷|사냥 구간/.test(t)) return 1;
    if (/6차 코어/.test(t)) return 2;
    if (/^심볼/.test(t)) return 3;
    if (it.k === "g") return 9;
    return 4;
  }
  function diagBoard(B, c) {
    var d = B.data;
    var gw = !!(c && c.generalWorld);          /* 41차 — 일반 월드는 챌린저스 시즌 계획을 붙이지 않는다 */
    var dayNo = seasonDayNo();
    var wk = seasonWeek(), open = wk === 0, over = wk > SP_WEEKS;
    var showWk = open ? 1 : (over ? SP_WEEKS : wk);
    var spNow = spAvail(dayNo);
    /* 41차 — 헤더 배지가 이미 «시즌 오픈 전»을 보여 주므로 여기서는 짧게 (중복 문구 제거) */
    var dayTag = open ? "오픈 전" : ("시즌5 · " + dayNo + "일차");
    var todayLbl = (todayD().getMonth() + 1) + "/" + todayD().getDate();
    /* v173 — 일반 월드는 챌린저스 시즌 일차 표기를 빼고 날짜만 */
    var dayLbl = gw ? todayLbl : (todayLbl + " · " + dayTag);
    var items = [], i, lv = d ? num(d.level) : 0;

    var sunHtml = sundayMapleHtml();
    if (!d) {
      var body0 = '<div class="c5d-diag-empty">'
        + '<b>닉네임을 등록하면 오늘 챙길 일을 알려 드려요</b>'
        + '<span>목표 레벨·주간 보스·심볼·6차 코어·보약·마감 이벤트를<br>짧게 골라 알려 드려요</span>'
        + '<em>시즌 오픈(12/17 09:00) 전에는 보약·보스·SP는 안 다뤄요</em>'
        + '</div>';
      return section("🩺", "오늘의 코멘트", dayLbl, etaBlock(B, c) + sunHtml + '<div class="c5d-diag-list">' + body0 + '</div>', "c5d-diagsec",
        '<span class="c5d-dtag">미조회</span>');
    }

    /* 0) 오늘 23:59 마감(STEP 0) — 시점별 할 일에 마감이 남아 있는데 코멘트가 "따로 챙길 게 없어요"라고 하지 않게 */
    if (!gw && ymd(today()) < "2026-12-17") {
      var s0 = STEPS[0], left0 = [], i0;
      for (i0 = 0; i0 < s0.items.length; i0++) {
        var it0 = s0.items[i0], ok0 = false;
        try { ok0 = B.questDone ? !!B.questDone(it0.id) : (lsGet(CK_PREFIX + it0.id) === "1"); } catch (e0) { ok0 = false; }
        if (ok0) continue;
        if (it0.id === "d_winter") left0.push("윈터 카운트다운 선물 수령");
        else if (it0.id === "d_sauna") left0.push("VIP 사우나 다 태우기");
        else left0.push(String(it0.t || "").replace(/<[^>]+>/g, ""));
      }
      if (left0.length) {
        items.push({ k: "w", t: "오늘 23:59 마감 — <b>" + left0.join(" · ") + "</b>",
          m: "STEP 0 · 12/16 23:59까지 <b>본섭</b>에서 받기·사용 · 사우나는 충전 시간도 사라져요" });
      }
    }

    /* 1) 주차 목표 레벨 — 개막 전에는 목표만 미리 · 일반 월드는 «시즌 목표»를 붙이지 않는다 (v124)
       · 예전에는 일반 월드에도 목표 Lv.285(그랜드마스터 시즌 목표)가 "목표 5레벨"로 떴어요. */
    var goalLvHere = goalInfo(B).lv;
    var tgt = gw ? Math.min(300, lv + 5) : diagWeekLv(showWk);
    if (lv < tgt) {
      items.push({ k: dayNo ? "w" : "i",
        t: gw ? ("다음 " + (tgt - lv) + "레벨 사냥 구간으로")
              : ((dayNo ? "이번 주 목표 " : "오픈 후 첫 주 목표 ") + "Lv." + tgt + "까지 <b>" + (tgt - lv) + "레벨</b>"),
        m: (showWk <= 1 && !gw ? "테라 블링크로 200 찍고 · " : "") + "한 방에 잡히는 사냥터 · 경험치 아이템은 레벨 상한 직전에 몰아 써요" });
    } else {
      items.push({ k: "g",
        t: gw ? ("지금 레벨 구간 유지 (Lv." + lv + ")")
              : ((dayNo ? "이번 주" : "오픈 후 첫 주") + " Lv." + tgt + " 달성 (Lv." + lv + ")"),
        m: gw ? "챌린저스 시즌 목표·주간 미션은 일반 월드에 안 써요" : "다음 주 목표는 Lv." + diagWeekLv(showWk + 1) + "이에요" });
    }

    /* 2) 이번 주 안 잡은 검밑솔 — 개막 전에는 달지 않는다 */
    var manualOnly = d.manualOnly === true;   /* 상단 수동입력만 한 상태 — 장비·심볼·보약은 '모른다' */
    if (manualOnly) {
      items.push({ k: "i", t: "수동 <b>Lv." + lv + "</b> 기준 코멘트만",
        m: "닉네임을 등록하면 심볼·6차 코어·보약·보스 격파까지 챙겨 드려요" });
    }
    var sc = manualOnly ? null : d.scheduler;
    if (!dayNo) {
      /* 개막 전 — 보스 코멘트 없음 */
    } else if (manualOnly) {
      /* 수동 입력 — 보스 기록이 없는 게 아니라 안 받은 것 */
    } else if (!sc || !sc.cleared) {
      items.push({ k: "i", t: "보스 격파 기록을 못 받았어요", m: "게임 스케줄러가 비어 있어요 · 주간 보스는 직접 확인해 주세요" });
    } else {
      var miss = [], elig = [];
      for (i = 0; i < DIAG_SMART.length; i++) {
        var bs = DIAG_SMART[i];
        if (lv < bs.lv) continue;                       /* 레벨 미달 보스는 제외 */
        elig.push(bs);
        if (!diagBossCleared(sc, bs.n)) miss.push(bs.n);
      }
      /* 48차 (v128 P1) — 일반 월드·저레벨에 «Lv.260~270 주간보스 7종»이 이번 주 일정처럼 보이던 문제.
         · 입장 레벨 미달보스는 이미 빠져 있고, 입장 가능한 보스가 0마리면 «격파 완료»로 단정하지 않는다
         · 일반 월드는 해방 주간 세트가 아니라 «내 레벨로 입장 가능한 보스» 기준임을 같이 적는다 */
      if (miss.length) {
        items.push({ k: "w", t: "이번 주 아직 안 잡은 주간 보스 <b>" + miss.length + "마리</b>",
          m: miss.join(" · ") + " · 목요일 0시 초기화 전에 잡아요"
            + (gw ? " · Lv." + lv + " 입장 가능 기준" : "") });
      } else if (elig.length) {
        items.push({ k: "g", t: "이번 주 주간 보스 격파 완료", m: "보스 완료 " + (sc.cleared || []).length + " · 주간 콘텐츠 "
          + ((sc.registered_weekly || []).length) + " · 결정석(한도) " + num(sc.weekly_clears) + "/" + num(sc.weekly_limit || 12) });
      }
    }

    /* 3) 심볼·6차 코어 누락 — 오픈 전에는 «아직 안 열렸다» 로 판단하지 않는다 */
    var syms = d.symbols || {};
    var have = {};
    var addNames = function (arr) { for (var k = 0; k < (arr || []).length; k++) have[String(arr[k].name || "")] = 1; };
    addNames(syms.arcane); addNames(syms.authentic); addNames(syms.grand);
    var missSym = [];
    if (!manualOnly && dayNo > 0) {
      for (i = 0; i < DIAG_ARK.length; i++) if (lv >= DIAG_ARK[i].lv && !have[DIAG_ARK[i].n]) missSym.push(DIAG_ARK[i].n);
      for (i = 0; i < DIAG_AUTH.length; i++) if (lv >= DIAG_AUTH[i].lv && !have[DIAG_AUTH[i].n]) missSym.push(DIAG_AUTH[i].n);
    }
    if (missSym.length) {
      items.push({ k: "w", t: "열렸는데 아직 없는 심볼 <b>" + missSym.length + "개</b>",
        m: missSym.join(" · ") + " · 일일 퀘스트·몬스터 파크로 받아요" });
    }
    /* v255 — 284 Burning Beyond Max 칭호 항목 제거 (사용자 지시 «이건 별중요안한거라») */

    /* 4) 보약·마감 이벤트 — 오늘 일차까지 모을 수 있는 SP와 비교해 "잘 찍었으면 패스" */
    var D = d.drink || {};
    if (!gw && dayNo > 0 && !manualOnly) {
      if (D.found && num(D.level) > 0) {
        var pi = potIndexOf(D.name);
        if (pi >= 0 && spNow > 0) {
          var exLv = potLvForSP(POT[pi].rows, spNow), exMax = 0, k2;
          for (k2 = 0; k2 < exLv.length; k2++) exMax = Math.max(exMax, num(exLv[k2]));
          if (num(D.level) < exMax - 1) {              /* 1레벨 차이는 허용 · 2레벨 이상 뒤쳐질 때만 */
            items.push({ k: "w", t: "보약이 오늘까지 오를 수 있는 레벨보다 <b>" + ((exMax - 1) - num(D.level)) + "Lv</b> 낮아요",
              m: D.name + " Lv." + num(D.level) + " · D+" + dayNo + " 재료 " + comma(spNow) + "개면 " + exMax + "Lv까지 · 남은 재료는 보스뎀·방무에" });
          }
        }
      } else if (spNow >= 4) {
        items.push({ k: "i", t: "보약 스킬 기록이 아직 없어요",
          m: "D+" + dayNo + " · 재료 " + comma(spNow) + "개 · 선인장 보스뎀·방무부터 찍어요" });
      }
    }
    /* v255 — 모든 D-N 마감 이벤트·보상은 «종료되는 이벤트 & 보상» 한 묶음으로 오늘 챙길 일 맨 위에 (마감 빠른 순) */
    var dueItems = [];
    /* 챌린저스 시즌 이벤트 마감 — 일반 월드 캐릭터에는 붙이지 않는다 */
    for (i = 0; !gw && i < DIAG_EVENTS.length; i++) {
      var dd = diagDays(DIAG_EVENTS[i].at);
      if (dd >= 0 && dd <= 21) {
        dueItems.push({ due: dd, t: DIAG_EVENTS[i].n + " D-" + dd, m: DIAG_EVENTS[i].m || DIAG_EVENT_M });
      }
    }
    /* v218 — 공지 150712 (12/26 21:56~1/8 23:59): 힐데 프리아 오류 사과 보상 — 「메이플 운영자」 NPC 수령 · 전 월드 공통
     v254 — 오늘 챙길 일은 한 줄 요약만 (상세 보상·조건은 사냥 탭 배너·아이템 탭 공지 링크에 그대로) */
  (function () {
    var nowS = todayD(), sS = new Date(2026, 11, 26, 21, 56, 0), eS = new Date(2027, 0, 8, 23, 59, 0);
    if (nowS >= sS && nowS <= eS) {
      var dS = Math.max(0, Math.ceil((eS.getTime() - nowS.getTime()) / 86400000));
      dueItems.push({ due: dS, t: "🎁 힐데 오류 사과 보상 D-" + dS,
        m: "「메이플 운영자」 NPC 수령 · 솔 에르다 5 · 조각 교환권 150 · 상급 EXP 2,000 · 사용은 260+ 6차 캐릭터 · 1/8 23:59까지" });
    }
  })();;
    /* v246 — 공지 150734 (12/31 04:39 · 수령 12/31 04:37~1/6 23:59): 챌린저스 월드 접속 장애·서버 점검 보상
       챌린저스 월드 전용(챌린저스 2·3·4 월드 제외 · 일반 월드 제외) — '메이플 운영자' NPC > '챌린저스 월드 서버 점검 보상'
       v254 — 한 줄 요약 (상세 보상은 사냥 탭 배너에 그대로) */
    (function () {
      var nowC = new Date(), sC = new Date(2026, 11, 31, 4, 37, 0), eC = new Date(2027, 0, 6, 23, 59, 0);
      var wC = String((d && d.world) || "").replace(/\s+/g, "");
      if (gw || !/^챌린저스(1)?(월드)?$/.test(wC)) return;   /* 챌린저스 2·3·4 월드(DIAG 에선 gw=false)는 대상 아님 */
      if (nowC >= sC && nowC <= eC) {
        var dC = Math.max(0, Math.ceil((eC.getTime() - nowC.getTime()) / 86400000));
        dueItems.push({ due: dC, t: "🎁 챌린저스 월드 점검 보상 D-" + dC,
          m: "「메이플 운영자」 NPC 수령 · EXP 4배 쿠폰 4 · VIP 부스터 10 · 상급 EXP 2,000 · 1/6 23:59까지 · 상급 EXP는 260+만" });
      }
    })();;
    /* v255 — 마감 빠른 순(D-0 → D-1 …)으로 묶어 맨 위 단일 항목으로 */
    if (dueItems.length) {
      dueItems.sort(function (a, b) { return a.due - b.due; });
      var dueOne = [], dueAllW = false;
      for (i = 0; i < dueItems.length; i++) {
        dueOne.push(dueItems[i].t);
        if (dueItems[i].due <= 7) dueAllW = true;
      }
      items.unshift({ k: dueAllW ? "w" : "i", due: -1, dueGroup: true,
        t: "종료되는 이벤트 & 보상 <b>" + dueItems.length + "개</b>",
        m: dueOne.join(" · ") });
    }

    /* v159 — 캐릭터 API 맞춤 피드백(장비 약점·6차·심볼·어빌리티·보스컷 도전 후보)을 오늘의 코멘트에 함께 */
    if (!manualOnly) {
      try { var fitItems = diagCharFeedback(B, c); for (i = 0; i < fitItems.length; i++) items.push(fitItems[i]); } catch (eFit) {}
    }

    /* 정렬 — v255 사용자 지시 «중요우선순위순으로 출력»:
       ① 종료되는 이벤트 & 보상(D-N 묶음 · 마감 빠른 순) ② 주간 보스·안 잡은 보스·경고
       ③ 6차 코어 1순위 ④ 심볼 ⑤ 다음 보스컷·어빌리티·잠재·스타포스 등 장기·선택 (달성 g 는 맨 아래) */
    var order = { w: 0, i: 1, g: 2 };
    for (i = 0; i < items.length; i++) items[i]._i = i;
    items.sort(function (a, b) {
      var ra = diagRankItem(a), rb = diagRankItem(b);
      if (ra !== rb) return ra - rb;
      return (a._i || 0) - (b._i || 0);
    });
    var warns = 0;
    for (i = 0; i < items.length; i++) if (items[i].k === "w") warns++;
    /* 55차 (v136) — 머리 «오늘 챙길 일 N개»가 경고 개수만 세어, 아래 카드 수(경고+참고)와 달랐어요.
       → 실제로 그리는 카드 수(shown)를 센다 — 경고가 있으면 달성('g') 항목은 숨기므로 같이 뺀다 */
    var listItems = [];
    for (i = 0; i < items.length; i++) {
      if (items[i].k === "g" && warns) continue;      /* 경고가 있으면 달성 항목은 숨겨 짧게 */
      listItems.push(items[i]);
    }
    var shown = listItems.length;

    var body = '<div class="c5d-diag-h">'
      + '<span class="c5d-diag-n">' + (warns ? "⚠️" : (shown ? "ℹ️" : "✅")) + '</span>'
      + '<b>' + (shown ? ((warns ? "오늘 챙길 일 " : "오늘 참고할 일 ") + shown + "개")
        : "오늘은 따로 챙길 게 없어요. 목표대로 가고 있어요")
      + '</b>'
      + '<span class="c5d-diag-wk mono">' + dayLbl + '</span></div>';
    var listHtml = '';
    for (i = 0; i < listItems.length; i++) {
      var it = listItems[i];
      listHtml += '<div class="c5d-di"><span class="c5d-did ' + it.k + '"></span>'
        + '<div class="c5d-dib"><b>' + it.t + '</b><em>' + richM(it.m) + '</em></div></div>';
    }
    /* v159 — 3칸 높이는 그대로(.c5d-diag-list max-height 200px), 4개 이상 넘칠 때만 «▾ 아래로 스크롤해서 더 보기» */
    var needFade = listItems.length > 3;
    body += '<div class="c5d-diag-wrap"><div class="c5d-diag-list">' + listHtml + '</div>'
      + (needFade ? '<div class="c5d-diag-fade" data-diag-fade>▾ 아래로 스크롤해서 더 보기</div>' : '') + '</div>';
    return section("🩺", "오늘의 코멘트", dayLbl,
      etaBlock(B, c) + sunHtml + body, "c5d-diagsec", '<span class="c5d-dtag' + (warns ? " w" : " g") + '">' + (shown ? shown + "개" : "통과") + '</span>');
  }

  /* ── 10b. 📅 시즌 일정 캘린더 진입 카드 (38차) ──────────────────────── */
  function calMdLabel(s) {
    var q = String(s || "").split("-");
    return q.length >= 3 ? (Number(q[1]) + "/" + Number(q[2])) : String(s || "");
  }
  function calendarNextEvent(evs) {
    /* 트랙1 P1 — «지난 일정»이 다음 일정으로 뜨지 않게 날짜+시각으로 비교해요.
       예전에는 날짜(YYYY-MM-DD)만 비교해서 12/17 09:00 오픈이 13시가 넘어도
       「다음 일정 — 12/17 09:00」으로 남아 있었어요. */
    var now = new Date();
    function p2(n) { return n < 10 ? "0" + n : String(n); }
    var nowStamp = now.getFullYear() + "-" + p2(now.getMonth() + 1) + "-" + p2(now.getDate()) + " " + p2(now.getHours()) + ":" + p2(now.getMinutes());
    for (var i = 0; i < evs.length; i++) {
      var e = evs[i] || {};
      var stamp = String(e.date || "") + " " + (e.time ? String(e.time) : "99:99");
      if (stamp >= nowStamp) return e;
    }
    return null;
  }
  function calDowLabel(ds) {
    var q = String(ds || "").split("-");
    if (q.length < 3) return "";
    var d = new Date(Number(q[0]), Number(q[1]) - 1, Number(q[2]));
    return ["일", "월", "화", "수", "목", "금", "토"][d.getDay()] || "";
  }
  /* 시즌 국면 — 카드 문구를 «현재 날짜» 기준으로 (트랙1 P1) */
  function seasonPhase() {
    try {
      var t = new Date().getTime();          /* 날짜가 아니라 «지금 시각» 기준 — 오픈 09:00 경계 */
      var open = new Date(2026, 11, 17, 9, 0).getTime();
      var end = new Date(2027, 2, 18, 0, 0).getTime();
      if (t < open) return "시즌5 오픈 전";
      if (t >= end) return "시즌5 종료";
      return "시즌5 진행 중";
    } catch (e) { return "시즌5 일정"; }
  }
  function calendarRow() {
    var evs = [];
    try {
      if (root.CH5 && typeof root.CH5.calendarEvents === "function") evs = root.CH5.calendarEvents() || [];
    } catch (e) { evs = []; }
    if (!evs.length) {
      evs = [
        { date: "2026-12-16", time: "23:59", title: "윈터 카운트다운 · VIP 사우나 마감" },
        { date: "2026-12-17", time: "09:00", title: "챌린저스 시즌5 오픈" },
        { date: "2026-12-30", time: "", title: "크림슨 메카베리 수령" },
        { date: "2027-01-03", time: "", title: "스페셜 썬데이 메플 · 미라클 타임" },
        { date: "2027-01-21", time: "", title: "1차 사전 리프" },
        { date: "2027-03-17", time: "23:59", title: "시즌 종료" },
        { date: "2027-03-31", time: "23:59", title: "리프 마감" }
      ];
    }
    var next = calendarNextEvent(evs);
    var shortTitle = function (e) { return String((e && e.title) || "").split("·")[0].trim(); };
    var whenTxt = "";
    if (next) {
      var dow = calDowLabel(next.date);
      var tm = (next.time && next.time !== "00:00") ? " " + next.time : "";
      whenTxt = seasonPhase() + " — 다음 일정은 <b>" + esc(calMdLabel(next.date) + (dow ? "(" + dow + ")" : "")) + "</b> " + esc(shortTitle(next)) + (tm ? " · " + esc(tm) : "");
    } else {
      whenTxt = seasonPhase() + " — 다음 일정은 아직 없어요";
    }
    var nextTxt = whenTxt;
    var on = "if(window.openSeasonCalendar){window.openSeasonCalendar();}else{var b=document.getElementById('calbtn');if(b)b.click();}";
    var body = '<div class="c5d-calrow">'
      + '<div class="c5d-calb"><span class="c5d-caldt">시즌 5 일정</span>'
      + '<span class="c5d-calnm">' + nextTxt + '</span></div>'
      + '<button type="button" class="c5d-calgo" onclick="' + esc(on) + '" aria-label="시즌 캘린더 열기">📅 시즌 캘린더</button>'
      + '</div>';
    return '<section class="c5d-sec c5d-calsec">' + body + '</section>';
  }

  /* ── 11. 공개 API ────────────────────────────────────────────────────── */
  function render(ctx) {
    var B = bridge(ctx);
    ensureStyle(B.doc);
    var c = safe(function () { return compute(B); }, emptyCompute());
    /* v252 — 미등록(빈) 기본 화면은 미니멀 카드 하나만 (오늘의 코멘트·예상 달성일·썬데이·기타 카드 전부 숨김)
       · 등록 캐릭터가 로드되거나 수동 레벨(manualLv)로 들어오면 기존 현황판 전체를 그대로 보여 줘요 */
    if (bareMode(B)) {
      return '<div class="c5d c5d-min">' + safe(function () { return charCard(B, c); }) + '</div>';
    }
    var h = '<div class="c5d">';
    /* 데스크톱에서는 캐릭터 카드 + 오늘의 코멘트를 2컬럼으로 (40차 P0 #7) */
    h += '<div class="c5d-top2">'
      + safe(function () { return charCard(B, c); })
      + safe(function () { return diagBoard(B, c); })
      + '</div>';
    /* 43차 (v123 P0) — 일반 월드 캐릭터에는 챌린저스 시즌 일정(주간 초기화·시즌 이벤트) 카드를 붙이지 않는다 */
    if (!(c && c.generalWorld === true)) h += safe(function () { return calendarRow(); });
    h += safe(function () { return progressSection(B, c); });
    /* 일반 월드 — 챌린저스 시즌 전용 보약 SP 계획 카드는 일반 월드에 그리지 않는다 (트랙1 P0) */
    if (!(c && c.generalWorld === true)) h += safe(function () { return potionSection(B); });
    h += safe(function () { return '<div class="c5d-card c5d-hcard" style="margin-top:8px">' + glossaryCard() + '</div>'; });
    h += '<div class="c5d-foot">직업 세팅·6차 강화는 <b>⚔️ 직업정보</b> 탭에 모아 뒀어요.<br>'
      + '체크는 항목마다 저장돼 탭을 옮겨도 남아요.</div>';
    return h + '</div>';
  }

  /* ── 수동 티어 고정 API — 64차 (v151) 티어 사다리에서 수동 고정 기능을 없앴어요.
     · setTierManual 은 예전 호출과의 호환용으로 남겨 두고, 항상 0(고정 없음)을 돌려요.
     · 저장된 예전 고정값(ch5_tier_man)은 지워요. */
  function setTierManual(n) { tierManPurge(); return 0; }
  function clearTierManual() { tierManPurge(); return 0; }
  function clearPointManual() { POINT_MAN_ACTIVE = false; dvDel(KEY_POINT_MAN); }
  /* (v148 — 화면에서는 폐지된 옛 «내 점수» 훅. 회귀 테스트 호환으로만 남겨 둠) */
  function applyPointManual(ptRaw) {
    var B = bridge({});
    var d = B.data;
    if (!d) return false;
    var pt = Math.round(pointNum(ptRaw));
    if (!isFinite(pt)) return false;
    pt = Math.max(0, Math.min(150000, pt));
    /* 57차 (v138 P1) — «수동 기준일»은 내가 처음 넣은 날이어요.
       · 같은 점수를 다시 적용할 때 오늘 날짜로 갈아치우지 않는다(새로고침·재적용으로 기준일이 밀리던 자리).
       · 점수가 바뀔 때만 그 날을 새 기준일로 적어요. */
    var prev0 = pointManualInfo(d.name || "");
    var keepAt = (prev0 && typeof prev0.pt === "number" && Math.round(prev0.pt) === pt && prev0.at) ? String(prev0.at) : "";
    var snap = {
      pt: pt,
      lvPt: lvPtOf(B, d),
      bossMap: bossMapOf(B, d),
      at: keepAt || (function () {
        var t = todayD();
        return (t.getMonth() + 1) + "/" + t.getDate();
      })(),
      name: d.name || ""
    };
    try { dvSet(KEY_POINT_MAN, JSON.stringify(snap)); } catch (e) { return false; }
    POINT_MAN_ACTIVE = true;
    return true;
  }

  /* 62차 (v145 지시 «캐릭이미지도가운데정렬안된다») — 캐릭터 이미지를 박스 정가운데로
     · CSS(.c5d-ava flex center · img position:absolute left/top:50% + translate(-50%,-50%))는 이미 중심인데,
       넥슨 캐릭터 PNG(300×300) 안에서 캐릭터가 캔버스 정가운데에 그려지지 않아요
       (예: 뢰잔 → 불투명 픽셀 bbox 중심이 129.5, 175.5 — 캔버스 중앙 150, 150 대비 왼쪽 −20.5 · 아래 +25.5px)
     · 그래서 이미지를 읽어 본체 중심이 요소 중심에 오도록 translate 를 보정해요
     · 같은 이미지 src 는 한 번만 측정(AVA_FIT_CACHE) · canvas 를 읽을 수 없으면(다른 출처 이미지) 고정 앵커로 같은 정렬 */
  /* v219 — 정렬 기준을 v155 의 «전체 픽셀 알파 밀도 중심» → «캐릭터 본체(머리·몸통) 중심» 으로 교체.
     · 실측(2026-12-27 · 넥슨 Open API character_image 300×300 · 30캐릭터 = 뢰잔·다꺼·버중땐·아델·걔보우·끄므늑·희동쌤 + site 픽스처 23명):
       넥슨은 무기·날개·이펙트가 아무리 커도 캐릭터 본체를 캔버스의 같은 자리에 그려요 —
       머리 중심 (146.6, 150.3) ± (1.9, 2.2)px · 본체(머리~발) 중심 (146.8, 161.4) ± (1.9, 4.2)px.
       반면 전체 알파 밀도 중심은 x 127.7~186.4 · y 130.3~199.9 로 무기·이펙트에 따라 50px 넘게 흔들렸어요
       (뢰잔 밀도 중심 133.3, 199.9 → 머리 145.4, 149.7 이 +12.1, −50.2px 밀려 본체가 박스 오른쪽·위로 치우침).
     · 그래서 캔버스 한가운데 «본체 창»(가로 40~60% × 세로 40~70%) 안의 알파 가중 중심만 앵커로 써요.
       큰 무기·날개·이펙트는 이 창 밖이라 무게에 잡히지 않아요(전 캐릭터 공통 · 캐릭터별 분기 없음).
     · canvas 를 읽을 수 없으면 실측 고정 앵커 비율(AVA_BODY.fx·fy)로 같은 정렬을 해요. */
  var AVA_BODY = { x0: 0.40, x1: 0.60, y0: 0.40, y1: 0.70, fx: 0.489, fy: 0.538 };
  var AVA_FIT_CACHE = {};
  function avaFitOf(img) {
    var src = "";
    try { src = String(img.currentSrc || img.src || ""); } catch (e0) { src = ""; }
    try {
      if (src && AVA_FIT_CACHE[src] !== undefined) return AVA_FIT_CACHE[src];
      var W = img.naturalWidth, H = img.naturalHeight;
      if (!W || !H) return null;
      var cv = root.document.createElement("canvas");
      cv.width = W; cv.height = H;
      var cx = cv.getContext("2d");
      cx.drawImage(img, 0, 0);
      var dd = cx.getImageData(0, 0, W, H).data;
      /* v219 — 본체 창(캔버스 가로 40~60% · 세로 40~70%) 안의 알파 가중 중심.
         (v155 의 전체 픽셀 밀도 중심은 뢰잔의 거대한 날개·낫이 중심을 왼쪽·아래로 끌고 갔어요) */
      var wx0 = Math.floor(W * AVA_BODY.x0), wx1 = Math.ceil(W * AVA_BODY.x1);
      var wy0 = Math.floor(H * AVA_BODY.y0), wy1 = Math.ceil(H * AVA_BODY.y1);
      if (wx1 > W) wx1 = W; if (wy1 > H) wy1 = H;
      var sx = 0, sy = 0, sa = 0, x, y;
      for (y = wy0; y < wy1; y++) {
        for (x = wx0; x < wx1; x++) {
          var av = dd[(y * W + x) * 4 + 3];
          if (av > 32) { sx += x * av; sy += y * av; sa += av; }
        }
      }
      var out = null;
      if (sa > 0) out = { W: W, H: H, bx: sx / sa, by: sy / sa };
      if (src) AVA_FIT_CACHE[src] = out;
      return out;
    } catch (e) {
      if (src) AVA_FIT_CACHE[src] = null;
      return null;
    }
  }
  function centerAvaImg(img) {
    try {
      if (!img || String(img.tagName || "").toUpperCase() !== "IMG") return;
      var fit = avaFitOf(img);
      /* v219 — canvas 를 못 읽으면(fit null) 실측 고정 앵커 비율(AVA_BODY.fx·fy)로 같은 정렬 */
      var W = fit ? fit.W : (img.naturalWidth || 0), H = fit ? fit.H : (img.naturalHeight || 0);
      if (!W || !H) return;
      var bx = fit ? fit.bx : W * AVA_BODY.fx, by = fit ? fit.by : H * AVA_BODY.fy;
      var ew = img.clientWidth || img.offsetWidth || 0, eh = img.clientHeight || img.offsetHeight || 0;
      if (!ew || !eh) return;
      /* object-fit:contain — 요소 안에 실제로 그려진 그림의 크기·위치 */
      var s = Math.min(ew / W, eh / H);
      var ox = (ew - W * s) / 2, oy = (eh - H * s) / 2;
      var dx = ox + bx * s - ew / 2;
      var dy = oy + by * s - eh / 2;
      var lim = Math.min(ew, eh) * 0.25;
      dx = Math.max(-lim, Math.min(lim, dx));
      dy = Math.max(-lim, Math.min(lim, dy));
      /* CSS transform: translate(-50%,-50%) scale(k) — k 는 계산된 matrix 의 a 값 (기본 1.85) */
      var k = 1.85;
      try {
        var tf = root.getComputedStyle ? root.getComputedStyle(img).transform : "";
        var mm = tf && String(tf).match(/^matrix\(([-0-9.]+)/);
        if (mm && Math.abs(Number(mm[1])) > 0.1) k = Math.abs(Number(mm[1]));
      } catch (eK) {}
      /* scale 은 요소 중심 기준 → 내용 중심은 요소 중심 + k*(dx,dy) 로 옮겨지므로 그만큼 반대로 translate */
      var tx = -dx * k, ty = -dy * k;
      if (Math.abs(tx) < 0.3 && Math.abs(ty) < 0.3) {
        img.style.transform = "";
      } else {
        img.style.transform = "translate(calc(-50% + " + tx.toFixed(2) + "px), calc(-50% + " + ty.toFixed(2) + "px)) scale(" + k + ")";
      }
      if (img.setAttribute) img.setAttribute("data-c5ava", Math.round(tx) + "," + Math.round(ty));
    } catch (e) {}
  }
  /* ══════════════════════════════════════════════════════════════════
   * v158 — 현황판 「착용 장비」: 위쪽 캐릭터+스탯 영역이 인게임 최신 7×6 EQUIPMENT INVENTORY 뷰(.c5d-eqview)로 전환 + 인게임 장비 툴팁 모달
   *   · 버튼: 캐릭터 이미지 바로 아래 (사냥터 배치도와 같은 Lucide 클릭 포인터 아이콘)
   *   · 버튼을 누르면 기본 컴팩트 뷰(.c5d-who)가 hidden 되고 7×6 장비창(.c5d-eqview)이 보여요
   *     (아코디언은 없앴어요). `장비 닫기`를 누르면 원래 기본 뷰로 돌아오고,
   *     스탯 배지·문구·티어표 등 기존 정보는 7×6 장비창 아래에 그대로 이어져요.
   *   · 장비를 탭하면 화면 위에 인게임 스타일 장비 툴팁 모달(.c5d-eqtov)이 떠요
   *     (다꺼 스펙 & 환산 앱의 「제네시스 창세검」 툴팁 IMG_4794와 같은 구성).
   *     - 별: 5개씩 묶어 한 줄 15개(최대 2줄 30성) · 채워진 별 금색 ★ · 빈 별 회색 ☆ ·
   *       스타포스가 없는 장비(뱃지·훈장·포켓·엠블렘·시드링·방패가 아닌 보조무기)는 빈 별 줄
   *       자체를 그리지 않아요. 최대 별 수는 장비 레벨(5/8/10/15/20/30성)과 부위·특수예외를
   *       따져요(2025-03-20 패치 이후 138레벨 이상 30성 · 아케인셰이드 블레이드 26성 · 데스티니 무기 25성).
   *     - 소울명(노랑) · 아이템명 (+주문서 강화) · (등급 아이템) — 등급별 색
   *     - 등급 테두리 아이콘 박스 · 장비분류 · 스탯 색 분해(기본 흰 / 추가 연두 / 주문서 보라 /
   *       스타포스 노랑 / 예외 흰) · 잠재옵션·에디셔널 잠재옵션([L]/[U]/[E]/[R] 뱃지 + 등급색 제목)
   *     - 바깥 탭 · ✕ · 닫기 · Esc 로 닫아요(툴팁 → 장비창 → 화면 순서).
   * ══════════════════════════════════════════════════════════════════ */
  /* v158 — 인게임 최신 7×6 EQUIPMENT INVENTORY 배치 (열 1~7 × 행 1~6)
     · 1열: 반지4 → 반지3 → 반지2 → 반지1 (인게임 순서 4→3→2→1) · 벨트 · 포켓 아이템
     · 2열: 얼굴장식 · 눈장식 · 귀고리 · 펜던트 · 펜던트2 · 예비 특수 반지(SKILLRING)
     · 3~5열 1~4행: 가운데 3×4 캐릭터 아바타 박스(비율 확대 scale 2 · 몸통 중심) · 3~5열 5행: 무기 · 보조무기 · 엠블렘 · 3~5열 6행: 빈칸 3개
     · 6열: 모자 · 상의 · 하의 · 어깨장식 · 안드로이드 · 칭호
     · 7열: 망토 · 장갑 · 신발 · 훈장 · 기계 심장 · 뱃지 */
  var EQ7_CELLS = [
    { slot: '반지4', col: 1, row: 1 }, { slot: '반지3', col: 1, row: 2 }, { slot: '반지2', col: 1, row: 3 },
    { slot: '반지1', col: 1, row: 4 }, { slot: '벨트', col: 1, row: 5 }, { slot: '포켓 아이템', col: 1, row: 6 },
    { slot: '얼굴장식', col: 2, row: 1 }, { slot: '눈장식', col: 2, row: 2 }, { slot: '귀고리', col: 2, row: 3 },
    { slot: '펜던트', col: 2, row: 4 }, { slot: '펜던트2', col: 2, row: 5 }, { slot: '예비 특수 반지', col: 2, row: 6 },
    { slot: '무기', col: 3, row: 5 }, { slot: '보조무기', col: 4, row: 5 }, { slot: '엠블렘', col: 5, row: 5 },
    { slot: '모자', col: 6, row: 1 }, { slot: '상의', col: 6, row: 2 }, { slot: '하의', col: 6, row: 3 },
    { slot: '어깨장식', col: 6, row: 4 }, { slot: '안드로이드', col: 6, row: 5 }, { slot: '칭호', col: 6, row: 6 },
    { slot: '망토', col: 7, row: 1 }, { slot: '장갑', col: 7, row: 2 }, { slot: '신발', col: 7, row: 3 },
    { slot: '훈장', col: 7, row: 4 }, { slot: '기계 심장', col: 7, row: 5 }, { slot: '뱃지', col: 7, row: 6 }
  ];
  /* 등급 색 — 레전드리 초록 · 유니크 노랑 · 에픽 보라 · 레어 파랑 · 노말 회색 */
  var EQ_GRADE_KEY = { '레전드리': 'leg', '유니크': 'uniq', '에픽': 'epic', '레어': 'rare', '노멀': 'normal' };
  var EQ_POT_CHAR = { leg: 'L', uniq: 'U', epic: 'E', rare: 'R' };
  /* 인게임 툴팁 스탯 줄 — label + 색 분해(기본·추가·주문서·스타포스·예외) */
  var EQ_TL_KEYS = [
    ['str', 'STR'], ['dex', 'DEX'], ['int', 'INT'], ['luk', 'LUK'], ['max_hp', '최대 HP'],
    ['attack_power', '공격력'], ['magic_power', '마력'], ['damage', '데미지'],
    ['boss_damage', '보스 몬스터 공격 시 데미지'], ['ignore_monster_armor', '몬스터 방어율 무시'],
    ['all_stat', '올스탯'], ['armor', '방어력']
  ];
  function eqGradeKey(g) { return EQ_GRADE_KEY[String(g || '')] || ''; }
  function eqGradeChar(g) { return EQ_POT_CHAR[eqGradeKey(g)] || ''; }
  function eqNum(v) { var n = Number(v); return isFinite(n) ? n : 0; }
  function eqIconSrc(u) { u = String(u || ''); return u ? ("api/img?url=" + encodeURIComponent(u)) : ""; }
  function eqItemOfNamed(items, names) {
    var list = items || [], i, j;
    for (j = 0; j < names.length; j++) for (i = 0; i < list.length; i++) if (String((list[i] || {}).slot || '') === names[j]) return list[i];
    return null;
  }
  /* 스타포스 최대 별 수 — 0 이면 스타포스 강화 자체가 없는 장비(빈 별 줄도 그리지 않아요).
     · 2025-03-20 패치 기준: Lv.94↓ 5성 · 95~107 8성 · 108~117 10성 · 118~127 15성 ·
       128~137 20성 · 138↑ 30성
     · 스타포스 불가: 뱃지(창세의 뱃지 등)·훈장·포켓 아이템·엠블렘 · 시드링/특수반지(srl>0) ·
       방패가 아닌 보조무기 — 단 이미 별(star>0)이 붙어 있으면 스타포스 가능 장비로 봐요.
     · v157 — 챌린저스 「도전자의」 장비는 최대 별 수 18성(20성 도달 시 그 별 수), 이벤트 링
       (어웨이크 링·글로리온 링 : 슈프림·테네브리스 원정대 반지)은 스타포스 불가예요.
     · sfm 필드가 내려오면 그 값을 우선해요(0 이면 불가). */
  function eqMaxStar(it) {
    if (!it) return 0;
    var st = eqNum(it.star);
    if (it.sfm !== undefined && it.sfm !== null && it.sfm !== '') {
      var m0 = Number(it.sfm);
      if (isFinite(m0)) return m0 <= 0 ? 0 : Math.max(Math.round(m0), st);
    }
    if (eqNum(it.srl) > 0) return 0;
    var nm = String(it.name || '');
    if (nm.indexOf('도전자의 ') === 0) return st >= 20 ? 20 : Math.max(st, 18);
    if (/^(어웨이크 링|글로리온 링|테네브리스 원정대 반지)/.test(nm)) return 0;
    var slot = String(it.slot || ''), part = String(it.part || '');
    if (st <= 0) {
      if (slot === '뱃지' || slot === '훈장' || slot === '포켓 아이템' || slot === '엠블렘') return 0;
      if (slot === '보조무기' && part.indexOf('방패') < 0) return 0;
      if (slot === '예비 특수 반지') return 0;
    }
    var lv = eqNum(it.lv);
    if (lv <= 0) return st > 0 ? st : 0;
    var max;
    if (lv <= 94) max = 5;
    else if (lv <= 107) max = 8;
    else if (lv <= 117) max = 10;
    else if (lv <= 127) max = 15;
    else if (lv <= 137) max = 20;
    else max = 30;
    if (nm.indexOf('아케인셰이드 블레이드') >= 0) max = 26;
    else if (nm.indexOf('데스티니') === 0 && part.indexOf('무기') >= 0) max = 25;
    if (st > max) max = st;
    return max;
  }
  /* 별 줄 (v166) — IMG_4824(meaegi Lv.130 플라즈마 하트 18/20성) 기준:
     · 5개씩 한 묶음(간격 8px), 한 줄 최대 15개(5·5·5), 두 줄째는 나머지(최대 15개)를 5개씩 묶어 줄 전체 가운데 정렬
     · 줄마다 전용 nowrap 행(.c5d-eqt-srow)에 넣어 308px 툴팁 안에서 별 15개가 13+5 처럼 애매하게 줄바꿈되지 않아요
     · 총 개수는 최대 별 수(최대 30)와 정확히 같아요 */
  function eqStarsHtml(star, maxStar) {
    var mx = Math.round(Number(maxStar) || 0);
    if (mx <= 0) return '';
    if (mx > 30) mx = 30;
    var st = Math.max(0, Math.min(mx, Math.round(Number(star) || 0)));
    var rows = '', left = mx, idx = 0;
    while (left > 0) {
      var cnt = Math.min(15, left), row = '', i;
      for (i = 0; i < cnt; i++) {
        var on = idx < st;
        row += '<span class="' + (on ? 'st-on' : 'st-off') + '">' + (on ? '★' : '☆') + '</span>';
        if (i % 5 === 4 && i !== cnt - 1) row += '<i class="c5d-eqt-sg"></i>';
        idx++;
      }
      rows += (rows ? '<br>' : '') + '<span class="c5d-eqt-srow">' + row + '</span>';
      left -= cnt;
    }
    return '<div class="c5d-eqt-stars">' + rows + '</div>';
  }
  /* 스탯 줄 — v158 인게임 툴팁 그대로:
     · 괄호 분해 순서 기본(#f1f5f9 흰) → 스타포스(#facc15 노랑) → 주문서(#a78bfa 보라) → 추가옵션(#4ade80 연두) → 예외(#f1f5f9)
     · 스탯명(.k)과 합계 숫자(예: +175)는 전부 선명한 흰색(#f8fafc / #ffffff) — 괄호 안 +스타포스 노랑 · +주문서 보라 · +추옵 연두만 유지(v158)
     · 올스탯 % 단위: 추가옵션(add.all_stat)이 붙으면 %(예: 올스탯 +6% (0% +6%)),
       추가옵션 없이 base·etc 에만 있는 고정 올스탯(훈장·칭호·특수 장비)은 단위 없이 숫자만(+N) */
  function eqStatBreakHtml(it) {
    var base = it.base || {}, add = it.add || {}, etc = it.etc || {}, sf = it.sfopt || {}, exc = it.exc || {}, tot = it.total || {};
    var out = '', i;
    for (i = 0; i < EQ_TL_KEYS.length; i++) {
      var k = EQ_TL_KEYS[i][0], label = EQ_TL_KEYS[i][1];
      var b = eqNum(base[k]), a = eqNum(add[k]), e = eqNum(etc[k]), f = eqNum(sf[k]), x = eqNum(exc[k]);
      var total = eqNum(tot[k]) || (b + a + e + f + x);
      if (!total) continue;
      var unit = (k === 'boss_damage' || k === 'ignore_monster_armor' || k === 'damage') ? '%' : '';
      /* v158 — 올스탯 % 단위 판별: 추가옵션 올스탯(add.all_stat) > 0 일 때만 %(괄호 안 숫자에도 %), add.all_stat === 0 이면 단위 없음 */
      var punit = '';
      if (k === 'all_stat' && a > 0) { unit = '%'; punit = '%'; }
      var enh = !!(a || e || f || x);
      var parts = (b || enh)
        ? ' <i class="c5d-eqt-bp">(<span class="b0">' + comma(b) + punit + '</span>'
          + (f ? ' <span class="b3">+' + comma(f) + punit + '</span>' : '')
          + (e ? ' <span class="b2">+' + comma(e) + punit + '</span>' : '')
          + (a ? ' <span class="b1">+' + comma(a) + punit + '</span>' : '')
          + (x ? ' <span class="b4">+' + comma(x) + punit + '</span>' : '')
          + ')</i>'
        : '';
      out += '<div class="c5d-eqt-row' + (enh ? '' : ' pb') + '"><span class="k">' + esc(label) + '</span><b>+' + comma(total) + unit + parts + '</b></div>';
    }
    return out;
  }
  /* v157 — 잠재능력·에디셔널 잠재능력이 없는 아이템(뱃지·훈장·포켓 아이템·시드링/특수반지 srl>0).
     엠블렘(미트라의 분노)·보조무기(버츄스 메달)는 잠재능력이 있어요 — 절대 제외하지 않아요. */
  function eqNoPotItem(it) {
    var slot = String((it && it.slot) || '');
    if (eqNum(it && it.srl) > 0) return true;
    return slot === '뱃지' || slot === '훈장' || slot === '포켓 아이템';
  }
  /* v157 — 주문서 강화가 없는 아이템(뱃지·훈장·포켓 아이템·엠블렘·시드링/특수반지 srl>0)
     또는 강화 적용·잔여·복구 횟수가 모두 0인 아이템 */
  function eqNoScrollItem(it) {
    var slot = String((it && it.slot) || '');
    if (eqNum(it && it.srl) > 0) return true;
    if (slot === '뱃지' || slot === '훈장' || slot === '포켓 아이템' || slot === '엠블렘') return true;
    return eqNum(it && it.up) === 0 && eqNum(it && it.upable) === 0 && eqNum(it && it.resil) === 0;
  }
  /* 부위 알약 뱃지 — 아이콘 우측 (예: 장신구 · 눈장식 / 무기 · 장검) */
  function eqPartPills(it) {
    var slot = String((it && it.slot) || ''), part = String((it && it.part) || '');
    var acc = /^(얼굴장식|눈장식|귀고리|반지\d?|예비 특수 반지|펜던트\d?|벨트|기계 심장)$/;
    var arm = /^(모자|상의|하의|장갑|신발|망토|어깨장식)$/;
    var cat = acc.test(slot) ? '장신구' : (arm.test(slot) ? '방어구' : slot);
    var out = [];
    if (cat) out.push(cat);
    if (part && part !== cat && out.indexOf(part) < 0) out.push(part);
    return out;
  }
  /* v249 — 장비 툴팁 잠재능력·에디셔널 잠재능력 «줄별 등급» 판별
     (사용자 2027-01-01: 「이거장비툴팁도 옵션 유니크옵션이면 맨왼쪽점유니크색으로」 · 「보공30이랑 공9는 유니크자나」)
     · 넥슨 API 는 아이템 대표 등급(it.pot / it.addpot)만 주고 줄별 등급은 안 준다 → 줄 문장·수치 + 장비 레벨(it.lv) + 부위로 공식 큐브 확률표 수치에 맞춰 판별한다.
     · 첫 줄(idx 0)은 대표 등급 그대로. 둘째·셋째 줄은 수치로 판별하되 대표 등급을 넘지 않게(상한) 하고,
       판별이 안 되는 옵션은 대표 등급보다 한 단계 아래(잠재 레어는 레어 · 에디 레어는 노멀)로 안전 fallback.
     · 반환 등급 키: 'leg' | 'uniq' | 'epic' | 'rare' | 'normal' | '' — 기존 등급 색(g-leg #4ade80 · g-uniq #facc15 · g-epic #c084fc · g-rare #60a5fa · 기본 #94a3b8) 재사용 */
  var EQ_PG_RANK = { normal: 0, rare: 1, epic: 2, uniq: 3, leg: 4 };
  function eqPgNum(s) { var m = String(s == null ? '' : s).match(/[+-]?\d+(?:\.\d+)?/); return m ? Number(m[0]) : null; }
  function eqPgPick(tab, v) {
    var best = '', br = -1, i, rk;
    for (i = 0; i < tab.length; i++) {
      if (Number(tab[i][0]) !== Number(v)) continue;
      rk = EQ_PG_RANK[tab[i][1]];
      if (rk > br) { br = rk; best = tab[i][1]; }
    }
    return best;
  }
  /* 잠재 공/마%·데미지%·단일 스탯%(무기류 에디 포함) — 0~30: 1/2/3/6 · 31~70: 2/4/6/9 · 71~249: 3/6/9/12 · 250~: 4/7/10/13 */
  function eqPgPctTab(lv) {
    if (lv <= 30) return [[1, 'rare'], [2, 'epic'], [3, 'uniq'], [6, 'leg']];
    if (lv <= 70) return [[2, 'rare'], [4, 'epic'], [6, 'uniq'], [9, 'leg']];
    if (lv <= 249) return [[3, 'rare'], [6, 'epic'], [9, 'uniq'], [12, 'leg']];
    return [[4, 'rare'], [7, 'epic'], [10, 'uniq'], [13, 'leg']];
  }
  function eqPotLineRawGrade(s0, it, isAdd) {
    var s = String(s0 == null ? '' : s0).trim();
    var lv = eqNum(it && it.lv), slot = String((it && it.slot) || '');
    var isW = /^(무기|보조무기|엠블렘|방패)$/.test(slot);
    var v = eqPgNum(s), m, wr, wn, sr, sn;
    if (!s || v === null) return '';
    /* 공통 — 부위·등급이 공식표에서 한 등급으로만 나오는 옵션 */
    if (/크리티컬 데미지/.test(s)) return 'leg';                  /* 장갑 잠재/에디 레전드리 전용 */
    if (/쓸만한\s*(헤이스트|미스틱 도어|샤프 아이즈|하이퍼 바디)/.test(s)) return 'uniq';
    if (/쓸만한\s*(컴뱃 오더스|어드밴스드 블레스|윈드 부스터)/.test(s)) return 'leg';
    if (/재사용 대기시간|쿨타임/.test(s)) return 'leg';            /* 모자 잠재(-1/-2초)·에디(-1초) 레전드리 전용 */
    if (/드롭률|아이템 획득|메소 획득량/.test(s)) return 'leg';       /* 장신구 레전드리 전용 (잠재 10/15/20% · 에디 2~5%) */
    if (/MP 소모/.test(s)) return 'leg';
    if (/회복 아이템.*효율/.test(s)) {                          /* 유니크 10/20/30 · 레전드리 20/30/40 */
      if (lv <= 0) return '';
      if (lv <= 30) return eqPgPick([[10, 'uniq'], [20, 'leg']], v);
      if (lv <= 70) return eqPgPick([[20, 'uniq'], [30, 'leg']], v);
      return eqPgPick([[30, 'uniq'], [40, 'leg']], v);
    }
    if (!isAdd) {
      /* ── 잠재능력(윗잠) ── */
      if (/보스 몬스터.*데미지/.test(s)) {                     /* 유니크 30(100~249)·35(250~) · 레전드리 35/40·40/45 (옛 20 포함) */
        if (lv <= 0) return '';
        if (lv >= 250) return v >= 40 ? 'leg' : (v >= 20 ? 'uniq' : '');
        return v >= 35 ? 'leg' : (v >= 20 ? 'uniq' : '');
      }
      if (/방어율 무시/.test(s)) {                              /* 레어·에픽 15(20) · 유니크 30(35) · 레전드리 35/40(40/45) */
        if (lv <= 0) return '';
        if (lv >= 250) return v >= 40 ? 'leg' : (v >= 35 ? 'uniq' : (v >= 20 ? 'epic' : ''));
        return v >= 35 ? 'leg' : (v >= 30 ? 'uniq' : (v >= 15 ? 'epic' : ''));
      }
      if (/크리티컬 확률/.test(s)) {                            /* 0~249: 4/8/9/12 · 250~: 5/9/10/13 */
        if (lv <= 0) return '';
        return eqPgPick(lv >= 250 ? [[5, 'rare'], [9, 'epic'], [10, 'uniq'], [13, 'leg']] : [[4, 'rare'], [8, 'epic'], [9, 'uniq'], [12, 'leg']], v);
      }
      if (/^올스탯\s*\+/.test(s) && /%/.test(s)) {               /* 에픽~: 0~30 1/2/3 · 31~70 2/4/6 · 71~249 3/6/9 · 250~ 4/7/10 */
        if (lv <= 0) return '';
        if (lv <= 30) return eqPgPick([[1, 'epic'], [2, 'uniq'], [3, 'leg']], v);
        if (lv <= 70) return eqPgPick([[2, 'epic'], [4, 'uniq'], [6, 'leg']], v);
        if (lv <= 249) return eqPgPick([[3, 'epic'], [6, 'uniq'], [9, 'leg']], v);
        return eqPgPick([[4, 'epic'], [7, 'uniq'], [10, 'leg']], v);
      }
      if (/^(STR|DEX|INT|LUK)\s*\+/.test(s) && /%/.test(s)) { if (lv <= 0) return ''; return eqPgPick(eqPgPctTab(lv), v); }
      if (/^(공격력|마력)\s*\+/.test(s) && /%/.test(s)) { if (lv <= 0) return ''; return eqPgPick(eqPgPctTab(lv), v); }
      if (/^데미지\s*\+/.test(s) && /%/.test(s)) { if (lv <= 0) return ''; return eqPgPick(eqPgPctTab(lv), v); }
      if (/^(최대 HP|최대 MP)\s*\+/.test(s) && /%/.test(s)) { if (lv <= 0) return ''; return eqPgPick(eqPgPctTab(lv), v); }
      if (/^(최대 HP|최대 MP)\s*\+/.test(s)) return 'rare';      /* 잠재 고정 HP/MP — 레어 전용 */
      if (/^(공격력|마력)\s*\+/.test(s)) return v >= 16 ? 'leg' : 'rare';  /* 레전드리 «공/마 +32» · 레어 고정치 */
      if (/^방어력\s*\+/.test(s) && /%/.test(s)) {             /* 잠재 방어력%: 레어 1/2/3/4 · 에픽 2/4/6/7 (레벨 구간) */
        if (lv <= 0) return '';
        if (lv <= 30) return eqPgPick([[1, 'rare'], [2, 'epic']], v);
        if (lv <= 70) return eqPgPick([[2, 'rare'], [4, 'epic']], v);
        if (lv <= 249) return eqPgPick([[3, 'rare'], [6, 'epic']], v);
        return eqPgPick([[4, 'rare'], [7, 'epic']], v);
      }
      if (/^방어력\s*\+/.test(s)) return 'rare';
      if (/^(이동속도|점프력)\s*\+/.test(s)) return 'rare';
      if (/피격 시.*데미지의.*무시/.test(s)) { m = s.match(/피격 시\s*(\d+(?:\.\d+)?)%/); return (m && Number(m[1]) >= 10) ? 'leg' : 'uniq'; }
      if (/피격 시.*확률로.*무적/.test(s)) { m = s.match(/피격 시\s*(\d+(?:\.\d+)?)%/); return (m && Number(m[1]) >= 4) ? 'leg' : 'uniq'; }
      if (/오토스틸/.test(s)) return v >= 3 ? 'leg' : 'uniq';
      if (/반사/.test(s)) return 'uniq';
      if (/확률로.*(중독|기절|빙결|봉인|암흑|슬로우)/.test(s)) return 'rare';
      return '';
    }
    /* ── 에디셔널 잠재능력 ── */
    if (/보스 몬스터.*데미지/.test(s)) {                        /* 유니크 12(50~249)·14(250~) · 레전드리 18·20 */
      if (lv <= 0) return '';
      return eqPgPick(lv >= 250 ? [[14, 'uniq'], [20, 'leg']] : [[12, 'uniq'], [18, 'leg']], v);
    }
    if (/방어율 무시/.test(s)) {                               /* 레어·에픽 3(5) · 유니크 4(6) · 레전드리 5(7) */
      if (lv <= 0) return '';
      return eqPgPick(lv >= 250 ? [[5, 'epic'], [6, 'uniq'], [7, 'leg']] : [[3, 'epic'], [4, 'uniq'], [5, 'leg']], v);
    }
    if (/크리티컬 확률/.test(s)) {                             /* ≤30 1/2/3/6 · ≤70 2/4/6/9 · ≤249 3/6/9/12 · 250~ 5/7/10/13 */
      if (lv <= 0) return '';
      if (lv <= 30) return eqPgPick([[1, 'rare'], [2, 'epic'], [3, 'uniq'], [6, 'leg']], v);
      if (lv <= 70) return eqPgPick([[2, 'rare'], [4, 'epic'], [6, 'uniq'], [9, 'leg']], v);
      /* 71~249 — 레어는 실제 인게임 툴팁 수치 «+4%» (2027-01-01 IMG_5082 Lv.200 단검 에디 에픽 3줄, 옛 +3% 도 함께 인정) */
      if (lv <= 249) return eqPgPick([[3, 'rare'], [4, 'rare'], [6, 'epic'], [9, 'uniq'], [12, 'leg']], v);
      return eqPgPick([[5, 'rare'], [7, 'epic'], [10, 'uniq'], [13, 'leg']], v);
    }
    if (/9\s*레벨\s*당|레벨\s*당\s*(STR|DEX|INT|LUK)/.test(s)) { /* 유니크 +1 · 레전드리 +2 (캐릭터 레벨 기준) */
      m = s.match(/(?:STR|DEX|INT|LUK|최대\s*HP|최대\s*MP)\s*\+?\s*(\d+)/);
      if (!m) return '';
      return Number(m[1]) >= 2 ? 'leg' : 'uniq';
    }
    if (/^올스탯\s*\+/.test(s) && /%/.test(s)) {
      if (lv <= 0) return '';
      if (isW) {
        if (lv <= 30) return eqPgPick([[1, 'epic'], [2, 'uniq'], [3, 'leg']], v);
        if (lv <= 70) return eqPgPick([[2, 'epic'], [4, 'uniq'], [6, 'leg']], v);
        if (lv <= 249) return eqPgPick([[3, 'epic'], [6, 'uniq'], [9, 'leg']], v);
        return eqPgPick([[4, 'epic'], [7, 'uniq'], [10, 'leg']], v);
      }
      if (lv <= 20) return eqPgPick([[1, 'uniq'], [2, 'leg']], v);
      if (lv <= 50) return eqPgPick([[2, 'uniq'], [3, 'leg']], v);
      if (lv <= 90) return eqPgPick([[3, 'uniq'], [4, 'leg']], v);
      if (lv <= 249) return eqPgPick([[2, 'epic'], [5, 'uniq'], [6, 'leg']], v);
      return eqPgPick([[3, 'epic'], [6, 'uniq'], [7, 'leg']], v);
    }
    if (/^(STR|DEX|INT|LUK)\s*\+/.test(s) && /%/.test(s)) {
      if (lv <= 0) return '';
      if (isW) return eqPgPick(eqPgPctTab(lv), v);
      if (lv <= 20) return eqPgPick([[1, 'epic'], [2, 'uniq'], [3, 'leg']], v);
      if (lv <= 50) return eqPgPick([[2, 'epic'], [3, 'uniq'], [4, 'leg']], v);
      if (lv <= 90) return eqPgPick([[3, 'epic'], [4, 'uniq'], [5, 'leg']], v);
      if (lv <= 249) return eqPgPick([[2, 'rare'], [4, 'epic'], [6, 'uniq'], [8, 'leg']], v);
      return eqPgPick([[3, 'rare'], [5, 'epic'], [7, 'uniq'], [9, 'leg']], v);
    }
    if (/^(공격력|마력)\s*\+/.test(s) && /%/.test(s)) { if (lv <= 0) return ''; return eqPgPick(eqPgPctTab(lv), v); }
    if (/^데미지\s*\+/.test(s) && /%/.test(s)) { if (lv <= 0) return ''; return eqPgPick(eqPgPctTab(lv), v); }
    if (/^(최대 HP|최대 MP)\s*\+/.test(s) && /%/.test(s)) {
      if (lv <= 0) return '';
      if (lv <= 20) return eqPgPick([[1, 'epic'], [2, 'uniq'], [3, 'leg']], v);
      if (lv <= 50) return eqPgPick([[2, 'epic'], [3, 'uniq'], [5, 'leg']], v);
      if (lv <= 90) return eqPgPick([[3, 'epic'], [5, 'uniq'], [7, 'leg']], v);
      if (lv <= 249) return eqPgPick([[2, 'rare'], [5, 'epic'], [8, 'uniq'], [11, 'leg']], v);
      return eqPgPick([[3, 'rare'], [6, 'epic'], [9, 'uniq'], [12, 'leg']], v);
    }
    if (/^(공격력|마력)\s*\+/.test(s)) {
      if (lv <= 0) return '';
      if (v === 32) return 'leg';                                 /* 레전드리 «공/마 +32» */
      if (isW) {                                                 /* 무기류 에디 고정치 — 노멀·레어 */
        wr = lv >= 91 ? 12 : (lv >= 81 ? 10 : (lv >= 61 ? 8 : (lv >= 41 ? 6 : (lv >= 21 ? 4 : 2))));
        wn = lv >= 91 ? 6 : (lv >= 81 ? 5 : (lv >= 61 ? 4 : (lv >= 41 ? 3 : (lv >= 21 ? 2 : 1))));
        return v === wr ? 'rare' : (v === wn ? 'normal' : '');
      }
      if (lv <= 20) return eqPgPick([[1, 'rare'], [4, 'epic'], [6, 'uniq'], [8, 'leg']], v);
      if (lv <= 40) return eqPgPick([[2, 'rare'], [6, 'epic'], [8, 'uniq'], [10, 'leg']], v);
      if (lv <= 50) return eqPgPick([[4, 'rare']], v);
      if (lv <= 60) return eqPgPick([[2, 'normal'], [8, 'epic'], [10, 'uniq'], [12, 'leg']], v);
      if (lv <= 80) return eqPgPick([[6, 'rare']], v);
      if (lv <= 90) return eqPgPick([[8, 'rare']], v);
      if (lv <= 100) return eqPgPick([[10, 'rare'], [11, 'epic'], [14, 'uniq'], [16, 'leg']], v);
      if (lv <= 249) return eqPgPick([[3, 'normal'], [10, 'rare'], [11, 'epic'], [14, 'uniq'], [16, 'leg']], v);
      return eqPgPick([[4, 'normal'], [11, 'rare'], [12, 'epic'], [15, 'uniq'], [17, 'leg']], v);
    }
    if (/^(STR|DEX|INT|LUK)\s*\+/.test(s)) {
      if (lv <= 0) return '';
      if (isW) {
        sr = lv >= 91 ? 12 : (lv >= 71 ? 10 : (lv >= 51 ? 8 : (lv >= 41 ? 6 : (lv >= 21 ? 4 : 2))));
        sn = lv >= 91 ? 6 : (lv >= 71 ? 5 : (lv >= 51 ? 4 : (lv >= 41 ? 3 : (lv >= 21 ? 2 : 1))));
        return v === sr ? 'rare' : (v === sn ? 'normal' : '');
      }
      if (lv <= 20) return eqPgPick([[1, 'normal'], [2, 'rare'], [4, 'epic'], [6, 'uniq'], [8, 'leg']], v);
      if (lv <= 40) return eqPgPick([[2, 'normal'], [4, 'rare'], [6, 'epic'], [8, 'uniq'], [10, 'leg']], v);
      if (lv <= 50) return eqPgPick([[3, 'normal'], [8, 'epic'], [10, 'uniq'], [12, 'leg']], v);
      if (lv <= 70) return eqPgPick([[4, 'normal'], [6, 'rare'], [10, 'epic'], [12, 'uniq'], [14, 'leg']], v);
      if (lv <= 90) return eqPgPick([[5, 'normal'], [8, 'rare'], [12, 'epic'], [14, 'uniq'], [16, 'leg']], v);
      if (lv <= 249) return eqPgPick([[6, 'normal'], [10, 'rare'], [14, 'epic'], [18, 'uniq'], [20, 'leg']], v);
      return eqPgPick([[11, 'rare'], [15, 'epic'], [19, 'uniq'], [21, 'leg']], v);
    }
    if (/^올스탯\s*\+/.test(s)) return 'rare';                    /* 에디 올스탯 고정치 — 레어 전용 */
    if (/^(최대 HP|최대 MP)\s*\+/.test(s)) {                    /* 에디 고정 HP/MP — 레벨 구간별 */
      if (lv <= 90) return '';
      if (lv >= 250) return eqPgPick([[60, 'normal'], [125, 'rare'], [195, 'epic'], [315, 'uniq'], [375, 'leg']], v);
      if (lv >= 111) return eqPgPick([[60, 'normal'], [100, 'rare'], [150, 'epic'], [180, 'epic'], [300, 'uniq'], [360, 'leg']], v);
      return eqPgPick([[50, 'normal'], [100, 'rare'], [150, 'epic'], [300, 'uniq'], [360, 'leg']], v);
    }
    if (/^방어력\s*\+/.test(s) && /%/.test(s)) {               /* 에디 방어력% — 아는 구간만 판별, 나머지는 fallback */
      if (lv <= 0) return '';
      if (lv <= 20) return eqPgPick([[1, 'epic']], v);
      if (lv <= 50) return eqPgPick([[2, 'epic']], v);
      if (lv <= 90) return eqPgPick([[4, 'epic']], v);
      if (lv >= 250) return eqPgPick([[3, 'rare'], [5, 'epic']], v);
      return '';
    }
    if (/^방어력\s*\+/.test(s)) return v >= 120 ? 'epic' : (v >= 100 ? 'rare' : 'normal');
    if (/^(이동속도|점프력)\s*\+/.test(s)) {
      if (lv <= 0) return '';
      if (lv <= 20) return eqPgPick([[1, 'rare'], [2, 'epic'], [4, 'uniq'], [6, 'leg']], v);
      if (lv <= 50) return eqPgPick([[2, 'rare'], [3, 'epic'], [6, 'uniq'], [8, 'leg']], v);
      if (lv <= 80) return eqPgPick([[3, 'rare'], [4, 'epic'], [10, 'leg']], v);
      if (lv <= 110) return eqPgPick([[5, 'epic']], v);
      return eqPgPick([[4, 'rare'], [6, 'epic'], [8, 'uniq']], v);
    }
    return '';
  }
  function eqPotLineGrade(line, it, isAdd, idx, repKey) {
    if (!repKey || repKey === 'normal') return '';
    if (idx <= 0) return repKey;                                  /* 첫 줄은 대표 등급 그대로 */
    var raw = eqPotLineRawGrade(line, it, isAdd);
    if (!raw) {                                                  /* 판별 불가 → 대표 등급보다 한 단계 아래 (안전) */
      var chain = isAdd ? ['normal', 'rare', 'epic', 'uniq', 'leg'] : ['rare', 'epic', 'uniq', 'leg'];
      var at = chain.indexOf(repKey);
      return at > 0 ? chain[at - 1] : chain[0];
    }
    if (EQ_PG_RANK[raw] > EQ_PG_RANK[repKey]) return repKey;     /* 둘째·셋째 줄이 대표 등급보다 높게 칠해지지 않게 */
    return raw;
  }
  function eqPotBlockHtml(it, title, lines) {
    if (eqNoPotItem(it)) return '';
    if (!lines || !lines.length) return '';
    var isAdd = (title === '에디셔널 잠재능력');
    var grade = isAdd ? it.addpot : it.pot;
    var gk = eqGradeKey(grade), gc = eqGradeChar(grade), h = '', i;
    var gt = String(grade || '');
    var head = title + ((gk && gk !== 'normal') ? ' : ' + gt : '');
    h += '<div class="c5d-eqt-dash"></div><div class="c5d-eqt-pot' + (gk ? ' g-' + gk : '') + '">'
      + '<div class="c5d-eqt-hd' + (gk ? ' g-' + gk : '') + '">'
      + (gc ? '<i class="c5d-eqt-sqd ' + gc + '">' + gc + '</i>' : '') + '<span>' + esc(head) + '</span></div>';
    for (i = 0; i < lines.length; i++) {
      /* v249 — 줄마다 실제 옵션 등급의 점 색 (예: 레전드리 아이템의 «보스 몬스터 데미지 +30%»·«공격력 +9%» 는 유니크 노랑) */
      var lg = eqPotLineGrade(String(lines[i]), it, isAdd, i, gk);
      h += '<div class="c5d-eqt-line' + (lg ? ' g-' + lg : '') + '"><i class="c5d-eqt-bul"></i><span>' + esc(String(lines[i])) + '</span></div>';
    }
    h += '</div>';
    return h;
  }
  /* v158 — 안드로이드·칭호: 스타포스/잠재/주문서 없이 이름·부위·설명만 보여 줘요 */
  function eqDescItem(it) {
    var slot = String((it && it.slot) || '');
    return slot === '안드로이드' || slot === '칭호';
  }
  function eqDescHtml(desc) {
    var s = String(desc || '').replace(/\r/g, '');
    var lines = s.split('\n'), out = '', i;
    for (i = 0; i < lines.length; i++) {
      var ln = String(lines[i]).replace(/\s+$/, '');
      if (!ln.trim()) { if (out && i < lines.length - 1) out += '<div class="c5d-eqt-dgap"></div>'; continue; }
      out += '<div class="c5d-eqt-dline">' + esc(ln) + '</div>';
    }
    return out ? '<div class="c5d-eqt-desc">' + out + '</div>' : '';
  }
  /* v186 — 칭호 옵션 만료 일시: date_option_expire 우선, 없으면 date_expire */
  function eqTitleExpireText(it) {
    if (!it) return "";
    var raw = String(it.date_option_expire || it.date_expire || "").trim();
    if (!raw) return "";
    if (/만료/.test(raw)) return "옵션 적용 기간 만료";
    var m = raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T ](\d{1,2}):(\d{2}))?/);
    if (!m) return "";
    var y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
    var hh = (m[4] != null) ? Number(m[4]) : 0, mm = (m[5] != null) ? Number(m[5]) : 0;
    var expMs = Date.UTC(y, mo - 1, d, hh, mm) - 9 * 3600000;
    if (isFinite(expMs) && Date.now() > expMs) return "옵션 적용 기간 만료";
    function p2(n) { return (n < 10 ? "0" : "") + n; }
    return y + "년 " + mo + "월 " + d + "일 " + p2(hh) + "시 " + p2(mm) + "분까지 사용가능";
  }
  function eqTooltipHtml(it) {
    if (!it) return '';
    if (eqDescItem(it)) {
      var dh = '<div class="c5d-eqt-top"><div class="c5d-eqt-name">' + esc(it.name || '') + '</div>';
      var tExp = (String(it.slot || '') === '칭호') ? eqTitleExpireText(it) : "";
      if (tExp) dh += '<div class="c5d-eqt-expire">' + esc(tExp) + '</div>';
      dh += '</div>';
      dh += '<div class="c5d-eqt-iconrow">'
        + '<div class="c5d-eqt-ico g-normal">' + (it.icon ? '<img src="' + esc(eqIconSrc(it.icon)) + '" alt="">' : '<span class="c5d-eqnoic">' + esc(String(it.name || '?').slice(0, 1)) + '</span>') + '</div>';
      var dpills = eqPartPills(it), dpillH = '', dpi;
      for (dpi = 0; dpi < dpills.length; dpi++) dpillH += '<span class="c5d-eqt-pill">' + esc(dpills[dpi]) + '</span>';
      dh += '<div class="c5d-eqt-pills">' + dpillH + '</div></div>';
      if (it.desc) dh += '<div class="c5d-eqt-dash"></div>' + eqDescHtml(it.desc);
      dh += '<div class="c5d-eqt-foot"><button type="button" class="c5d-eqt-closebtn" onclick="if(window.C5_TAB_DASH&&window.C5_TAB_DASH.eqTipClose)window.C5_TAB_DASH.eqTipClose()">닫기</button></div>';
      return dh;
    }
    var star = eqNum(it.star), srl = eqNum(it.srl), up = eqNum(it.up), cut = it.cut, lv = eqNum(it.lv);
    var maxStar = eqMaxStar(it);
    var pg = String(it.pot || '노멀');
    var gk = eqGradeKey(it.pot), cls = gk ? ' g-' + gk : ' g-normal';
    var soul = (it.soul && it.soul.length) ? it.soul : null;
    var h = '<div class="c5d-eqt-top">';
    var stars = eqStarsHtml(star, maxStar);
    if (stars) h += stars;
    if (soul && soul[0]) h += '<div class="c5d-eqt-soul">' + esc(soul[0]) + '</div>';
    h += '<div class="c5d-eqt-name">' + esc(it.name || '') + (up > 0 ? ' (+' + up + ')' : '') + (srl ? ' Lv.' + srl : '') + '</div>';
    h += '<div class="c5d-eqt-grade' + cls + '">(' + esc(pg) + ' 아이템)</div>';
    if (cut != null && cut !== '' && Number(cut) < 100) h += '<div class="c5d-eqt-cut">가위 사용 잔여 횟수 : ' + esc(String(cut)) + '</div>';
    h += '</div>';
    /* 아이콘(은빛 베벨 박스 · 등급 테두리) + 부위 알약 뱃지 + 요구 레벨 */
    h += '<div class="c5d-eqt-iconrow">';
    h += '<div class="c5d-eqt-ico' + cls + '">' + (it.icon ? '<img src="' + esc(eqIconSrc(it.icon)) + '" alt="">' : '<span class="c5d-eqnoic">' + esc(String(it.name || '?').slice(0, 1)) + '</span>') + '</div>';
    var pills = eqPartPills(it), pillH = '', pi;
    for (pi = 0; pi < pills.length; pi++) pillH += '<span class="c5d-eqt-pill">' + esc(pills[pi]) + '</span>';
    h += '<div class="c5d-eqt-pills">' + pillH + '</div>';
    h += '</div>';
    h += '<div class="c5d-eqt-lv"><span>요구 레벨</span><b>' + (lv ? 'Lv. ' + esc(String(lv)) : '—') + '</b></div>';
    h += '<div class="c5d-eqt-dash"></div>';
    h += eqStatBreakHtml(it);
    if (!eqNoScrollItem(it)) {
      h += '<div class="c5d-eqt-scroll">주문서 강화 ' + up + '회 (잔여 ' + eqNum(it.upable) + '회, 복구 가능 ' + eqNum(it.resil) + '회)</div>';
    }
    var pots = [], apots = [], i;
    var pk = ['p1', 'p2', 'p3'], qk = ['q1', 'q2', 'q3'];
    for (i = 0; i < 3; i++) { if (it[pk[i]]) pots.push(it[pk[i]]); if (it[qk[i]]) apots.push(it[qk[i]]); }
    h += eqPotBlockHtml(it, '잠재능력', pots);
    h += eqPotBlockHtml(it, '에디셔널 잠재능력', apots);
    if (soul && soul[0]) {
      h += '<div class="c5d-eqt-dash"></div><div class="c5d-eqt-soulline">' + esc(soul[0]) + ' 소울 적용</div>'
        + (soul[1] ? '<div class="c5d-eqt-line"><i class="c5d-eqt-bul"></i><span>' + esc(soul[1]) + '</span></div>' : '');
    }
    h += '<div class="c5d-eqt-foot"><button type="button" class="c5d-eqt-closebtn" onclick="if(window.C5_TAB_DASH&&window.C5_TAB_DASH.eqTipClose)window.C5_TAB_DASH.eqTipClose()">닫기</button></div>';
    return h;
  }
  /* v158 — 7×6 배치 모델: 27칸(설비 슬롯)을 위치(col·row)와 함께 돌려줘요 (가운데 3×4 아바타 박스는 eqGridHtml 이 그림) */
  function eqGridModel(items) {
    var list = items || [], out = [], i;
    for (i = 0; i < EQ7_CELLS.length; i++) {
      var c = EQ7_CELLS[i];
      out.push({ slot: c.slot, col: c.col, row: c.row, it: eqItemOfNamed(list, [c.slot]) });
    }
    return out;
  }
  /* v158 — 착용 장비 7×6 EQUIPMENT INVENTORY 그리드(가운데 3×4 캐릭터 박스 포함) */
  function eqSlotTag(m, i) {
    var slot = m.slot, it = m.it;
    var pos = ' style="grid-column:' + m.col + ';grid-row:' + m.row + '"';
    var skl = slot === '예비 특수 반지';
    var sklLabel = skl ? '<i class="c5d-eqskl">SKILLRING</i>' : '';
    /* v215 — 스킬링(예비 특수 반지)이 없는 프리셋은 SKILLRING 텍스트·점선 박스도 안 보이게 빈 자리로 둬요(7×6 정렬 유지) */
    if (!it && skl) return '<span class="c5d-eqslot c5d-eqsklblank" aria-hidden="true"' + pos + '></span>';
    if (!it) return '<span class="c5d-eqslot c5d-eqempty" aria-hidden="true"' + pos + '></span>';
    var gk = eqGradeKey(it.pot), st = eqNum(it.star), srl = eqNum(it.srl);
    var corner = srl ? '<span class="c5d-eqcorner lv">Lv' + srl + '</span>' : (st ? '<span class="c5d-eqcorner">★' + st + '</span>' : '');
    return '<button type="button" class="c5d-eqslot ' + (gk ? 'g-' + gk : '') + (skl ? ' c5d-eqsklslot' : '') + '" data-eq-i="' + i + '"' + pos
      + ' aria-label="' + esc(it.name || slot) + ' 상세 보기"'
      + ' onclick="if(window.C5_TAB_DASH&&window.C5_TAB_DASH.eqPick)window.C5_TAB_DASH.eqPick(this)">'
      + corner + (it.icon ? '<img src="' + esc(eqIconSrc(it.icon)) + '" alt="' + esc(it.name || '') + '">' : '<span class="c5d-eqnoic">' + esc(String(it.name || '?').slice(0, 1)) + '</span>')
      + sklLabel + '</button>';
  }
  /* v158 — 아바타 박스 아래 현재 기준 배지: «보스 세팅 자동(P2) 기준» → «보스 세팅(P2)» */
  function eqBadgeText(d0) {
    var d = d0 || EQ_LAST_D || {};
    var sel = eqSelVal();
    if (sel === "1" || sel === "2" || sel === "3") {
      var fl0 = eqFarmCount(eqItemsFor(d));
      return "프리셋 " + sel + (fl0 > 0 ? "(사냥)" : "");
    }
    if (sel === "0") return "지금 장착";
    var a = eqAutoPresetNo(d);
    return a ? ("보스(P" + a + ")") : "프리셋 변경";
  }
  /* v160 — 장비 프리셋 선택값("auto"|"0"|"1"|"2"|"3")에 따라 7×6 에 보여 줄 장비 목록 */
  var EQ_PSPOP_ID = 'c5dEqPsPop';
  function eqSelVal() {
    var v = "auto";
    try { if (root.C5_SPEC && typeof root.C5_SPEC.sel === "function") v = String(root.C5_SPEC.sel() || "auto"); } catch (e) {}
    return (v === "1" || v === "2" || v === "3" || v === "0") ? v : "auto";
  }
  function eqFarmCount(items) {
    var re = /메소\s*획득량|아이템\s*드롭률|경험치|일반\s*몬스터/, n = 0, i, j;
    var ks = ["p1", "p2", "p3", "q1", "q2", "q3"];
    for (i = 0; i < (items || []).length; i++) {
      var it = items[i] || {};
      for (j = 0; j < ks.length; j++) { var v = it[ks[j]]; if (v && re.test(String(v))) n++; }
    }
    return n;
  }
  function eqPresetItems(d0, no) {
    var d = d0 || {}, ps = d.presets || null;
    if (!no) return null;
    try { if (ps && ps[String(no)] && ps[String(no)].length) return ps[String(no)]; } catch (e) {}
    try { if (ps && ps[no] && ps[no].length) return ps[no]; } catch (e2) {}
    return null;
  }
  function eqAutoPresetNo(d0) {
    var no = 0;
    try { var sp = SP(); if (sp && num(sp.eq)) no = num(sp.eq); } catch (e) {}
    if (!no) no = num((d0 && d0.preset || {}).no);
    return no;
  }
  function eqItemsFor(d0) {
    var d = d0 || {}, sel = eqSelVal();
    if (sel === "0") {
      if (d.equipped_items && d.equipped_items.length) return d.equipped_items;
      return d.items || [];
    }
    var no = (sel === "1" || sel === "2" || sel === "3") ? num(sel) : eqAutoPresetNo(d);
    var list = eqPresetItems(d, no);
    if (list) return list;
    return d.items || [];
  }
  function eqPresetOptions(d0) {
    var d = d0 || EQ_LAST_D || {};
    var sel = eqSelVal();
    var pr = d.preset || {};
    var avail = (pr.available && pr.available.length) ? pr.available : null;
    var out = [];
    var a = eqAutoPresetNo(d);
    out.push({ v: "auto", nm: "자동", ds: "보스에 맞는 세팅을 자동으로 골라요" + (a ? " · 지금 P" + a : ""), on: sel === "auto" });
    var nos = [1, 2, 3];
    for (var i = 0; i < nos.length; i++) {
      var n = nos[i];
      if (avail && avail.indexOf(n) < 0) continue;
      var list = eqPresetItems(d, n);
      if (!list || !list.length) continue;
      var fl = eqFarmCount(list);
      var tag = fl > 0 ? "사냥" : (num(pr.no) === n ? "보스" : "");
      out.push({ v: String(n), nm: "프리셋 " + n + (tag ? "(" + tag + ")" : ""), ds: "장비 " + list.length + "개" + (fl > 0 ? " · 사냥 줄 " + fl + "개" : ""), on: sel === String(n) });
    }
    if (d.equipped_items && d.equipped_items.length) {
      var en = num(pr.equipped_no);
      out.push({ v: "0", nm: "지금 장착" + (en ? "(P" + en + ")" : ""), ds: "지금 게임에서 착용 중인 장비", on: sel === "0" });
    }
    return out;
  }
  function eqPresetClose() {
    eqRemove(EQ_PSPOP_ID);
    try {
      var b = root.document && root.document.getElementById ? root.document.getElementById('c5dEqPsBtn') : null;
      if (b && b.setAttribute) b.setAttribute('aria-expanded', 'false');
    } catch (e) {}
  }
  function eqPresetOpen(btn) {
    try {
      var doc = root.document;
      if (!doc || !doc.body) return;
      if (doc.getElementById && doc.getElementById(EQ_PSPOP_ID)) { eqPresetClose(); return; }
      eqTipClose();
      var opts = eqPresetOptions(EQ_LAST_D);
      var rows = "";
      for (var i = 0; i < opts.length; i++) {
        var o = opts[i];
        rows += '<button type="button" class="c5d-eqps-opt' + (o.on ? ' on' : '') + '" data-eqps="' + esc(o.v) + '" aria-pressed="' + (o.on ? 'true' : 'false') + '"'
          + ' onclick="if(window.C5_TAB_DASH&&window.C5_TAB_DASH.eqPresetPick)window.C5_TAB_DASH.eqPresetPick(this)">'
          + '<span class="c5d-eqps-nm">' + esc(o.nm) + '</span>'
          + '<span class="c5d-eqps-ds">' + esc(o.ds) + '</span>'
          + (o.on ? '<span class="c5d-eqps-ck">✓</span>' : '') + '</button>';
      }
      var ov = doc.createElement('div');
      ov.id = EQ_PSPOP_ID;
      ov.className = 'c5d-eqpsov';
      ov.setAttribute('role', 'dialog');
      ov.setAttribute('aria-modal', 'true');
      ov.setAttribute('aria-label', '장비 프리셋 변경');
      ov.innerHTML = '<div class="c5d-eqpscard">'
        + '<div class="c5d-eqps-h"><b>장비 프리셋 변경</b><button type="button" class="c5d-eqps-x" aria-label="닫기" onclick="if(window.C5_TAB_DASH&&window.C5_TAB_DASH.eqPresetClose)window.C5_TAB_DASH.eqPresetClose()">✕</button></div>'
        + '<div class="c5d-eqps-list">' + rows + '</div>'
        + '<div class="c5d-eqps-note">고른 프리셋 장비로 장비창·툴팁·전투력·환산·보스컷이 바로 바뀌어요</div>'
        + '</div>';
      if (ov.addEventListener) ov.addEventListener('click', function (ev) { if (ev && ev.target === ov) eqPresetClose(); });
      doc.body.appendChild(ov);
      if (btn && btn.setAttribute) btn.setAttribute('aria-expanded', 'true');
    } catch (e) {}
  }
  function eqPresetPick(btn) {
    var v = "auto";
    try { v = String(btn && btn.getAttribute ? (btn.getAttribute('data-eqps') || "auto") : "auto"); } catch (e0) { v = "auto"; }
    try { eqPresetClose(); } catch (e1) {}
    try { if (root.C5_SPEC && typeof root.C5_SPEC.setSel === "function") root.C5_SPEC.setSel(v); } catch (e2) {}
    /* index.html 은 IIFE 라 paint·setHint 가 밖으로 안 보여요 — v160 훅(window.__c5Paint·window.__c5PresetHint)으로 다시 그려요 */
    try { if (typeof root.__c5Paint === "function") root.__c5Paint(); } catch (e3) {}
    try { if (typeof root.__c5PresetHint === "function") root.__c5PresetHint(); } catch (e4) {}
  }
  /* v244 — 캐릭터 즐겨찾기 별표(☆/★) — 7×6 장비창 가운데 캐릭터 이미지 우측 상단 모서리
     · 사용자 지시(12-31 06:35~06:36): 「캐릭터이미지우측상단모서리에 별표를 넣자」 · IMG_5071 둥근 사각 다크 버튼
       「별처럼입체적으로표현해줘」 → 「빨간색으로하자」(금색 → 루비/레드 3D 패싯 그라데이션) · 「즐겨찾기되있능건 상시떠야하고」
     · 10개 삼각 패싯: 빛 받는 5면(c5favLit 밝은 빨강 그라데이션) · 그늘 5면(c5favDim 진한 빨강) + 스페큘러 하이라이트 선
     · 안 켜져 있으면 투명한 테두리 별(☆)만 — 클릭은 index.html onAppClick 의 [data-fav] 가지가 받아요 */
  var FAV_STAR_D = "M12 3.1 L14.44 9.04 L20.84 9.53 L15.95 13.68 L17.47 19.92 L12 16.55 L6.53 19.92 L8.05 13.68 L3.16 9.53 L9.56 9.04 Z";
  var FAV_TRI = [
    "M12 12.4 L12 3.1 L14.44 9.04 Z", "M12 12.4 L14.44 9.04 L20.84 9.53 Z",
    "M12 12.4 L20.84 9.53 L15.95 13.68 Z", "M12 12.4 L15.95 13.68 L17.47 19.92 Z",
    "M12 12.4 L17.47 19.92 L12 16.55 Z", "M12 12.4 L12 16.55 L6.53 19.92 Z",
    "M12 12.4 L6.53 19.92 L8.05 13.68 Z", "M12 12.4 L8.05 13.68 L3.16 9.53 Z",
    "M12 12.4 L3.16 9.53 L9.56 9.04 Z", "M12 12.4 L9.56 9.04 L12 3.1 Z"
  ];
  var FAV_LIT = [1, 3, 5, 8, 9];
  function favStarSvg(on) {
    if (!on) {
      return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">'
        + '<path d="' + FAV_STAR_D + '" fill="rgba(255,255,255,.06)" stroke="rgba(228,233,244,.66)" stroke-width="1.5" stroke-linejoin="round"/>'
        + '</svg>';
    }
    var s = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><defs>'
      + '<linearGradient id="c5favLit" gradientUnits="userSpaceOnUse" x1="4" y1="3" x2="17" y2="20">'
      + '<stop offset="0" stop-color="#ffd6d6"/><stop offset=".34" stop-color="#ff8a8a"/><stop offset=".72" stop-color="#ef4444"/><stop offset="1" stop-color="#dc2626"/>'
      + '</linearGradient>'
      + '<linearGradient id="c5favDim" gradientUnits="userSpaceOnUse" x1="4" y1="3" x2="18" y2="21">'
      + '<stop offset="0" stop-color="#e23c3c"/><stop offset=".5" stop-color="#b91c1c"/><stop offset="1" stop-color="#7f1d1d"/>'
      + '</linearGradient></defs>';
    for (var i = 0; i < 10; i++) {
      s += '<path d="' + FAV_TRI[i] + '" fill="url(#' + (FAV_LIT.indexOf(i) >= 0 ? 'c5favLit' : 'c5favDim') + ')"/>';
    }
    s += '<path d="' + FAV_STAR_D + '" fill="none" stroke="rgba(127,29,29,.85)" stroke-width=".45" stroke-linejoin="round"/>'
      + '<path d="M12 3.1 L9.56 9.04 L3.16 9.53" fill="none" stroke="#ffffff" stroke-opacity=".6" stroke-width=".55" stroke-linecap="round" stroke-linejoin="round"/>'
      + '<ellipse cx="11" cy="8.6" rx="1.35" ry="1.9" fill="#ffffff" opacity=".34" transform="rotate(-24 11 8.6)"/>'
      + '</svg>';
    return s;
  }
  function eqGridHtml(d0) {
    var model = eqGridModel(eqItemsFor(d0));
    var cells = '', i;
    for (i = 0; i < model.length; i++) cells += eqSlotTag(model[i], i);
    var img = (d0 && d0.image) ? ("api/img?url=" + encodeURIComponent(d0.image)) : "";
    var ava = img
      ? '<img src="' + img + '" crossorigin="anonymous" referrerpolicy="no-referrer" alt="' + esc((d0 && d0.name) || "") + '" onload="if(window.C5_TAB_DASH)window.C5_TAB_DASH.centerAvaImg(this)">'
      : silhouette();
    var badge = eqBadgeText(d0);
    /* v244 — 우측 상단 모서리 별표: 즐겨찾기한 캐릭터면 ★ 상시 표시(별표 누른 캐릭만 빠른 전환 칩에 올라와요) */
    var favOn = false;
    try { favOn = !!(root.CH5 && typeof root.CH5.qsHas === "function" && root.CH5.qsHas((d0 && d0.name) || "")); } catch (eFv) {}
    var favBtn = '<button type="button" class="c5d-eqfav' + (favOn ? ' on' : '') + '" id="c5dEqFavBtn" data-fav="1" aria-pressed="' + (favOn ? 'true' : 'false') + '" aria-label="' + esc(((d0 && d0.name) || "") + " 즐겨찾기") + '" title="' + (favOn ? '즐겨찾기 해제' : '즐겨찾기에 추가 (빠른 전환 칩)') + '">' + favStarSvg(favOn) + '</button>';
    var mid = '<div class="c5d-eqava" style="grid-column:3/6;grid-row:1/5">'
      + '<div class="c5d-eqavain">' + ava + '</div>'
      + favBtn
      + (badge ? '<button type="button" class="c5d-eqavabadge c5d-eqpsw" id="c5dEqPsBtn" data-eqpsopen="1" aria-haspopup="dialog" aria-expanded="false" title="장비 프리셋 변경" onclick="if(window.C5_TAB_DASH&&window.C5_TAB_DASH.eqPresetOpen)window.C5_TAB_DASH.eqPresetOpen(this)"><span>' + esc(badge) + '</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>' : '')
      + '</div>';   /* v159 — 무기·보조무기·엠블렘 아래 3~5열 6행 빈 슬롯 박스 3개는 그리지 않아요(투명한 빈 공간) */
    return '<div class="c5d-eqbox"><div class="c5d-eqbox-h">EQUIPMENT INVENTORY</div>'
      + '<div class="c5d-eq7">' + cells + mid + '</div></div>';
  }
  /* v160 — 7×6 인게임 장비창 뷰가 현황판 캐릭터 카드의 기본 화면이에요(hidden 토글·장비 닫기 버튼 없음)
     · 왼쪽: [서버@길드] 배지 + 큰 캐릭터 이름 · 오른쪽: 회색 라벨 + 흰 값 2열 스탯 그리드(IMG_4814 스타일)
     · 그 아래 7×6 EQUIPMENT INVENTORY — 예전 알약 배지 줄·토글 버튼은 없앴어요 */
  /* v160 — IMG_4814/4817 스타일 초슬림 프로필(검빨 다크 톤 · 좌우 배치)
     · 왼쪽 (v164): 1줄 [서버@길드] 배지 / 2줄 뢰잔(20px) 옆에 히어로 위 · Lv.276 (47.79%) 아래 스택
     · 오른쪽: 같은 크기 레드 틴트 알약 칩 4개 2×2 — v161: 전투력·보스컷 / 환산·헥사 (환산·헥사에 (추정) 꼬리표) */
  /* v186 — 월드별 공식 아이콘(maplescouter files.maplescouter.com/next/world/*.png 원본) — 80파일 한도 때문에 데이터 URI로 번들.
     * 챌린저스(1~4)만 챌린저스 로고를 쓰고, 나머지 월드는 각 월드 아이콘을 표시해요.
     * 같은 원본은 repos/challengers/assets/world-*.png 에도 저장해 둬요. */
  var WORLD_ICON_DATA = {
    "스카니아": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABIAAAAUCAIAAAAP9fodAAAAIGNIUk0AAHomAACAhAAA+gAAAIDoAAB1MAAA6mAAADqYAAAXcJy6UTwAAAAGdFJOUwABAAEAASUDdIAAAAMKSURBVHjafZRZSFRxFMa/e2e83hoVndTKaaWGJGyzqKRFrGiCiBYKy3ZCM3oI2mijvcB2soKaqIyih4iIgqbd0kxILcvSnBJ3HZfR8V5n5t6Z+Z/cMLCm39t5+L1853wHnB+8Hq+HiPMD+szkbSHyKF4Z0AABbmIqqU5V/p9GrIJDD3aiFiJ0I8BF3n9rRC5oUFT/td7XJBGdfZJ9M+tbmWRvJ0etuxwaOFlbX41IRSDey0pM6s7YLTvXXTIvP3VuzcWr5sKq9WfOx6+Zlv05AwCR849GRDoBxc1Vxs1Hxu69vvrS3VKiSpKsVH8zP9O0bdXrLzeihiD9ZEooB2JKh8Kji3YVGp2gcgOmjp+dvjXJiJrB3pxBbY+XDM+PDysQakv1DNXWMkboplPzgQAIgSHz55jipxsFwN305d2D0/evbLcVv1g2L67qV42Wh6IoIg+A9WhexkEQIiAuThgdpIUl95VbVCdPH+5WpYNplnO38kpsYrMqREYNkhnQnbWPCBBkomclvx5XKIcfWlKPJh84Hvc9d1FjUdKnFztSEicbwvvFjDGMG4bThxJFDYiIb1ccCPY0Q35b+LSg4N7C2YODfJWN5T+fPLfaG0JrsvInCQFzo40DRW1ouEbQCcQDQGeSPnIgBFb6tvbYakuh+VPe/hN7RplmYd3coIxE453l465sWrLBNCE9bYU+DERST5I8XDofdC3Ftp95Ok6Gw5oQG+2U8KNY5pnAXO08cxpHRk2bGWdv6UoQ0KILzgm5zsY5+ZysIqn049BIw4IFK6Xq1lZnXWiYvsJWsXHPrnqPnQ/sVHoXwFgAfpS4beXi7YySGxbfw1yOKIwAR1BIpVZrmBRjnDVDUcC8ADQAeo+rQQCS16eOGDFRb4jWRxhGhgdHR/Dzpwx48yhNac3KfHlB7A+ixr9OWbEHA/uSk46kJp7anWKaEbtyaUL2W3Pm6/M5Hy4H9gNRg5/iuBoHAgYgEjh7bL/52kXw0IqApsfxX1N3GzGZVAldEKmMSURufzXtC3Xg/yn8Br1dgPgV3vX4AAAAAElFTkSuQmCC",
    "베라": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAUCAIAAAALACogAAAAIGNIUk0AAHomAACAhAAA+gAAAIDoAAB1MAAA6mAAADqYAAAXcJy6UTwAAAAGdFJOUwABAAEAASUDdIAAAALKSURBVHjabZNbiIxhGMd/8818M998O6ddg7XrtA5rJRcibhY5E+uwbiRJS0mthEQ2LhAuiAubQ4kl3JCbzSnlUJSQU4kthxjWLjuz85nzzvc9vllpw7y99b69z//3/Ht7ngdHsfVTxBQpGuL3ke3JFTRm3OqJilgu8INIp0i3SEysmEiiDxARj8frdmDrfDAM5OlVeXKiEspdBFXKvZSqiBgFIJMUDV0Sdo60fP8iRkSiLw+OZf94fl5ouL237vTWuWe2L9+9biFgiiAiZSCxtnP1k41Tux411F6dqFwYSfNgDpSxzc0mjQ0B9s2bovUCChnDAThSFVrKP8S27l7asHrlkhmr6mrVDP1x+jIOTwrLMFRIYyKpWBjEeNK6pkruN8qjnTfH0KJyLMDDRdU7oCng29KPpqmjfJArOHhDGpCN55JfyH4g9UEv0wNhPAFUv56ApOTiFl2plP3hZC6NWFIFcufArTkkzw6SZ/VyellXY+3rtROv19U0utjgo15j7aThWsEh7QJ6gLZ38QjRd+36iNSlQzc6I/SotMeZMbPm+r03TtCcmi3LWxkFCxM+RYxkho43EC21PlNpEkozQEE3E84clV6G6mENvIqumHkcYGTxB3n/Eh5/VBU7E06nyw26pYwIUqGqg30+GwC3gsMA2mM/uqKYcdKdxoTZo8ctmjBu1qTpC6Y9vftpqMsZVmTl4vn9gDyIdJdA84rJB6tpDhKprzmkcTjIfo0jbq6VB8/rnBxWIg9aB4LkpLeXzI4QbJwycM8gjqicK+G8m8s6V9zcDmmt1UPk7cP+INnOvm4VKZTv4uoFO/ycrPAe99KiqWe8npZwqbx9UVFQd/zV3gXG+loObZf2vDq6fnOVs2l4lbz/Jt+67EdJx/+dhz8+n31QUPx4LkbCvgRQTNMsMkB9TN6wdymEQDKWiBSfuP8wkUy+aOgXT6xOX+YnFWYAAAAASUVORK5CYII=",
    "루나": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAYAAACNiR0NAAABRElEQVR42rXVDc0DIQwGYCyg5SzUAhawgAUsYAELaKkFLLzfBzSUS65blmwkpLfd+uRd2Y97tWAs9+k6Gp/2Z/AJ6YoA0q7n/XeYDXWp7NZGVPQdxu1CIo9MblduBHQBq6BIij5izYErIZFDJg90h3gN0OtzSAtrZlIFuUiiMJDVEAcWHNAJUdAJadITvKfLs0EAQBo1ZZSkJfj5+l5miDuqoM5lLx4N/ry35jpAXhhn/wxyWUkUTWjRo/5vLpo0koyjE9hOqPOLMjvOThvawlKQkYyE/ZrpajQTaiNYr7n4fZ1ldiN5b25izQDnzUzSxLdE+lgOrQ6wrp6avHHSgsrQBV+IVgE03YTtz2GjA72/1UyC8YJqWtiZzvjqhQnLCe8KXPMgehnpbMxEAZIaNqSYNzAbHXsjvcpWSLFf/8B+/S/gD7kNCN4KemZyAAAAAElFTkSuQmCC",
    "제니스": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAYAAACNiR0NAAAACXBIWXMAAAsTAAALEwEAmpwYAAABZElEQVR4nLXVAY3FIAwG4FqYhVnAAhawUAtYwAIWsIAFLGChFv5L4R5vb7DdLpcjabK3bF8K7foIAN3E1bp8h+4gIlrGHUwr7PViFSBVIBcgZIGLApvkDNMdOB4UoIGlArEIOAlcqnCxwgaNskTpEqsAGTdtd9sdbKzYOYFcnNAltoLOsVsLMgyy/gOdQN3mT9gI4zt6AtuNXDu2fWfH7CG19MdEkHNuUUqB547s1vUMD+gA9fCP2TEzSqnjt2NGTqnd/8ySP7Z9CR6j4wXs/VwkF7BznEFtjVRkiel6bXMqDqde8TPYmjbWNXbIrGV6wG3I8Flm0IQC49OhKIyqzdh6sjYotaLkAWpRQpYWR/CN+jzSfxLaGbou+5BcgNEzsQ8a27j2EcgFONDNeZANrR1WsEI6MN4CjcvL4TB6yzA2ju0odBho0XRI5CpTZngyvhTdXWznqqBOG//L8fUvA/ZPfwFfUzrD3mZzrxkAAAAASUVORK5CYII=",
    "크로아": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABMAAAASCAYAAAC5DOVpAAAA9ElEQVR42q2UARHDIAxFsTALtTALWIgFLMwCFmIBC1jAQixg4W85Nii7bOXW/bt/bWn7uAQ+bkXYyf2qHaD7JWuiJQgqA+KBYkHHswmaf6gI3iFSM8RNUIkmbICeUoh6KjN6B1Zofpgt2ACZkJ36GPsGkttXmHTQANj95Kt6hg1QJXAwe4DhJmuV+2Br7GbBAJUE1PQGHJphCpGsQAMmBGHt0wFMtQeinCjz/aWWgry2AKgF4PAZxuSgJSF93xqQAqSISgebln0zUgBKMrNZboTCDKHFOMXNgbcRK1WmK1Kg/k1u9+tBD+qLXpeDfv4I+uvheAcrDFg8N2/AaAAAAABJRU5ErkJggg==",
    "유니온": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABMAAAAUCAMAAABYi/ZGAAAAaVBMVEUBAQH//////0T/7kT/7jP/zAD/uwDumQDdmQDMmRHMiBHMiAD/RHf/RGa7dxH/M2a7ZhG7ZgCqZhGqZgC7ADO7ACJmESJmERFVESIzIhFmACJmABEiIhFVACJVABEzEREiEREREREAAADQ6szcAAAAAXRSTlMAQObYZgAAAMBJREFUeNpVzIFywyAIBuChJWvSOVlb7QS3Mt//IUdJLr3+dyJ8J755AGCre2AM2K4nHWyA9X4hP9Gq0wUH+AgDL4420W5k1TdRxxgHOFv9i7j+sWiIcYKv5YQaJrdf6kqnGc+E2knchLTrPKFRu3+yW/7mrhh1XlpnSW4x37QFezM3reloZhiO3O/NohWdzITxvT8ooLCZY+Yf5sDC8mG0WknpFiaqKRc3Ry5XIbmW+qRswyO1pH3XAhZvNrO8dP+2axQ6wr64/gAAAABJRU5ErkJggg==",
    "엘리시움": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABMAAAAVCAYAAACkCdXRAAABRklEQVR42t2TYW3EMAyFS8EUTKEUQiEUjkIomEIphEIomMJRCAUvfpJPs9a1O22/ZtVKbTlf/Jx2+4nZsu1XlkHm9pcgrP8AZtkAkNb8FetJiV12ER7x6B3vvR+Iz+ouJOkXac/n0+bynB+v+Bykm5WdrO4chQ4BrB+HO/I706pj1CdggnWHMYoDVMputRS4SFsuxkQrJps9wwKEjqQSQGEOUmGzsdkQAvBoDR0SbSaVsS+AL5jN9czpYXSFzaaYD9ZHrX4RkK1jwNMsc2fsEnwDTi8LpkIADWHA4iAi1GMsZ1IhZWcAfTaQ9KjFIVjDmDEO1N/dqBcCGJI+mecBU+H772w0SsA5ZwA9Rj6kfwvL3YVkwmwYHtL4DZAN08Ym1Z0Qx20KcoyDbCTgKQiF+d9TgLTlvMrNHxAe9kY+wZKlrnP+cs8H0d+9TuM83pkAAAAASUVORK5CYII=",
    "이노시스": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABUAAAAUCAMAAABVlYYBAAAAVFBMVEUBAQH////u7v///1X/7lX/3UTMzMz/uyL/uxGqqqrdiBHMiBHMiACIiIh3d3eqZhFmZmZ3VRF3VQAzMzMzIjMiIiIRIiIiESIREREAEREAABEAAAByapScAAAAAXRSTlMAQObYZgAAAKlJREFUeNpl0eEOwiAMBGCrnVVxm1hx077/e3o3AyF6CdB+IeUHO0b6EBiJPlJRQ47ncZqmm7L+oslspRQuyTKTRcABYZw1ZBuqoy28666vjJ6qc3YDqroPa54NCr6bG9BFoSm353workC3NQGrKmc69H1pOlAYTupUKD+qVAv70wc6cK+H5WABDet1eGp2qOde7RRp0xSp09jHFWpcTUO4tbP+D3eI1O4DJDQSIhlnYM4AAAAASUVORK5CYII=",
    "레드": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAATCAIAAAAf7rriAAAABnRSTlMAAQABAAElA3SAAAABRUlEQVR42pWTAY2EMBBFZyV8C9/CWKiFWhgLtYAFLGChFrBQC1joTabZ7i0HJPcy27DQl0cgyOuK/sjcJv0KeWT6crm119asVimb2Cp5k+zrPHj7IQPoztpa2nZZVjF33poZEgCSVaxK3sU+sv9mHAPC2T0b8jAd13xWSV/y9FWVJIAmi2s1siRANjGf41f2LOecR+eQ1SNtZpVdSovbvpVLKaRHSkSKQQGqqh/vkqskgz7KsXUMSFUfdW0V9QHwJB/xSLaIgPC1SXZtEzUoyVvZzJrYFjKALjbudhtZQlVv5UOKa/UdIbjH38gSYHqQm3hHPQWC5HhzxzgZfsr5JE/ThhkRkJFKiWSLfhUaeC17YRf1AbgsSylW3pDsMq6GHHw+jJ7WnhZf5RtAJuGzic5va8gf+i3nRsjfvO75m5HXfzhlfgCPpW420VP38QAAAABJRU5ErkJggg==",
    "오로라": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAIAAAAC64paAAAAIGNIUk0AAHomAACAhAAA+gAAAIDoAAB1MAAA6mAAADqYAAAXcJy6UTwAAAAGdFJOUwABAAEAASUDdIAAAAMpSURBVHjalZRJaBNhFMdfZibTGNMo7qAiLicP3hWvXgStFKUKCiouiIJWqCB6qFpwxYVWoqJ1abWCxVrUg1qxSutGMSmltnZJSZeQZSbJzCRfZn9+qWibQlt8p/l47zfv/5bvA8fkZmDOpgiAKUjIudmUZkwD46hpiEm06VGhJOuMakZj8xdwzkyN5hd1jEiZrIWptDYRBs4FLAccS0Oz9FjgkhHfBXoBPPQjbFAhLuDd4PLIup0P2wjAiqr2IeAHjgGe+/ijPYMYEPH80w9QuAq8y4LJbEcwBAyvI+bBum6Dg6PR1NHU7j/rq+qPiQnE96FsRUNb0Snf46/Bz92DldUPARzjZP811UTq6IlFJcQuIRomWRHxzaBx4W3voTtNTwKRsks3ASCdMf8hY7KpUd+tR0+6wpGhDOmORGnxX5NY2RIuPld7pLIBwAsFs00Ljew42WgZFPM4C9BEomH7r1BfOBFXDSr7uT908cX38rqPrzsTTT8i/m6BtgaAkyU1B6OquYGVBcU20bRzNSc0pKMio5MLCOhPYPMAtgZxQMRwHImKGWIxrJuoNqcX8MQ572VrB7I80S0la5nAElkxJWlHSXF7p3Cv5umK5Svnery8yczz2jw/bBhx29IB7JxsmbaKXwrskoq770qvviivbnnWIgyLmEijryZUtOfZuo0Ptmx/Xn6mrfRoLTjm0BrH1pYelIyNLBS6F5XsP7R33wEpntywdjUh0PxtuL7+UyzMRIZDixckW1rrdCuk6kqhexalcpnHLdl8ycBXzZ3HT1eNDCKRsbqme9/hxrXr723ZXL9t02WAhcmEMnFUtGEMeAKdQzX170+c823aWjrUh5F+fHB/oGTH/aLim7d9wYqy1t3F12mrDczkwZZuO9mZUYHsPlgGQCUtaKhr6wngjSufj5XWAbOahTWNtbFrZ5roTNNqKj+zLMOoOfgZFqKUsRjwxsL2yRNV9EdZDWUJqWYWlgDwYiqZB8eE6EhkhE5aUlJ/6mc418+ugV07j7DsXCWdu9J0twRBVXVDTCrTPAY0v4NxORxeQvC/X5I0UWlCy8J4nEwW8xsQXg0iGs8PfgAAAABJRU5ErkJggg==",
    "아케인": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABYAAAAVCAYAAABCIB6VAAAACXBIWXMAAAsTAAALEwEAmpwYAAAB2klEQVR4nJWUDbHsIAyFawELWIgFLGABC1jAAhawgIVawAIWzpuTtH3sz93dMpOBtuHjJKTZAGw3DL/63oJu6v4b/BZ03oB/CvkaJ5TjCb6Or2BszsE5p7P3/oL6XNAANb7nAac9w99CvQi8F92Q+35B5TCCQ+vqwwNO3xX+JpdOHZ33ahz7AQ5jKjgDSIB+VxHyC9ht6igxI/eOsaiNc9q6VAXH1uEO1Z/AYBpC6ZBU1JkhE0CoLxWVa35LRd+nabn2If0JBj8wZFUggth33UyFmuOU9RI523NZVHuNcIU/QP2ZMy+m6FSYK8JutRH6VLjEgrhPNfpLKO/BdcxFbTe1BBxQAokObSC0qQp9anYQFef2UHoXOHUDU0ma81JLaFt+Dg4rN8KrgiVUu/Bk8LWgofAJUxILQm1XGmKfqtQUc00Y/RpCnfChqepQ9hfwdsLjmEhjIO5D1RNMJYRpjhtBzHFVMNVKCBCJSPv/3/2ljp1zEC05KrY8almlahGFgjRsNrBBy3hsUG+7mA9J4QxfVfMQ5rMyBcWgqrRCJLxA/wQ7vWUDGSybpXpAM0IZGjqhXuJX8HbCT9PLqhOxAbFDYYlzf/T71t1e+vG6+dnu9uOPTf8TbAX/A9HL17ZhTrtaAAAAAElFTkSuQmCC",
    "노바": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABEAAAAVCAYAAACg/AXsAAAA8klEQVR42rXUbRHDIAwG4FqYhWmpBSxgAQtYwEIsYAELsYCFd0dpEzjW9sa2/OkH8PTlmna5KjS1zNa+GIf3FYLMn0OQGpGJLSgSg+ugWyCnKAt4v8cp3kMKUAeEIw1qmuDsewjN07w15VyApyeFMm/j5BU6S6FAIEAgmVOgHoHGPQYlQakMIJU51guUYoA3DYQu6qpIoA14eMKaGItxIEW6NF0STlGQsjgBBajX1jVbivLAZktjP4R9C7Qdawo+bb4eGaCHqQlyM4cTXb1mnUS1HwSQcWAATvslM9XzG+AaGvth6iMUREqASeTvf7Wf/GNfp+xNFLMPm6gAAAAASUVORK5CYII=",
    "에오스": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABYAAAAWCAYAAADEtGw7AAAB1ElEQVR42qWUAdEjIQyFsRALsRALWFgLWMACFrCABSxgAQuxkGPfdCns9fbv3J+ZN6QlfLwGqPsphImZyTO7S+J+E0LEQs4PBbuFkDuE/mMDZiLmN9A5t+kKgfvvoQzoAqzFpkrR+f3XcGEiWaC9KUAxbJobfA0Xdv4NxRqM8ehGnM1xxuh9sxg6NnjDiR7c0nRbyoB2s5zUvNQJdgQ4FI8vXAvRdFsLXA4p3AH6Uq92fcaGOW1wukHd5jYnALEYkM/CXAormGRvAU0olKJei+E++GaQnGNFjg2XdqxwOB/J+8Aym2dCG0QKAGmoHs3KUIWqtaQWfUNNDGpeyFrmvSW8gK3KC6x2LNCe6tAYY0VeD8yNmnqCsUbrBoZjucBaR9o8Cleo5jLVT014N2HCGtvARNf9XeCMwsD5dAmYlWTWkmlLyPUFD5JRqzuU7/fYb3ANWJhDNOvBVMcIBSshYuOR707pn4/EyR0+AqCW+RRyhB6bU2bHPz3rY70lhg3M4kEQogrm9p//DCVeHkqNZIBruO4q8p5pzG1g/wzerh4OcUJfMeHboe3P+fn/Ymr2kFj4cR7gx8O7hywHI+T8xxqAH4LZERN6TVf+Vw3mUUPIP7ThD4YSA59CPut0AAAAAElFTkSuQmCC",
    "핼리오스": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABUAAAAVCAYAAACpF6WWAAABd0lEQVR42r2U0ZHDIAxE1cK2sC2oBVpwC24hLdACLVwtaSEtpAVdQAM6iM/x3MdpZgfbjN8si0D+rZTAEIRmUYQkn5M2fxVIW0pEhtZSQj8AhQEJbfVzYRvXOQeLfgSaVRXLhG2iZjvM7j5WcCaGAoz0luEEvMGsNLADCx1a6O+7A63oCtYjqIOymH2Jtbon11PiubCO526VMqCZcLBZc3TzCCq0jZlwcK5x0DJ5DGXk2TLzDFNfYs/Y3Rb690dq0E10QElspKBBF+BY3iYdGNUdewy+eQtYJ6gVjdxMKsAdRoVjmzJeIghobx+HP5I7fx45nbthk4ASSD3TNIP5e6ZZHF70LVOF7CTg0Hn3I9eH9gMQDs2iQ/alpfBz9zFBo23mjGPJVkYXZL3ap0XDcWTcl9wdjqMcUFmPqmgH35oD18nZn1yS2BWArKUY4EkVfHpLBfC4SOjF+/TQ4SmYRCLlJWyB8LZ5KSmroEpA/lL+MxIJveLqG39e4aG7vq4AAAAAAElFTkSuQmCC",
    "리부트": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABUAAAAUCAIAAADtKeFkAAAAIGNIUk0AAHomAACAhAAA+gAAAIDoAAB1MAAA6mAAADqYAAAXcJy6UTwAAAAGdFJOUwABAAEAASUDdIAAAAPeSURBVHjahdNdaFtlHMfx33nOW06SJmmztKnN2sW+rO3s2wpOa+zFNjd3J8qg4lCoggPXWRCHrANZZzcvxAuRUUpvHL5sMrTgpGituFEZVp3sQoadKNtct65pT5ImJ+c85zzPow2tvRDc9/r5wPO7+EMqJUTu9sJVat0Tws6tpAtuxhKZIrM8W3gF4TlcuEyUKnBuMy4cIZVCCVOogIbViAwAwTA0FaoBuRxKHFoMSgUQAHRIAUANQPMWs/9YBYBTdCFhwU6/fnw02bzD9mCtWAFFAbgrgzGIIue2x6kD15XhDb/RH/VLss4AKHbG0/3yh+fHstnchanpmrm7iqA6txWWh2S7CuVMyEVDEmVcjRLZUDm/eSc7NvaeHqrgTEA4QobS1/fk1PcXIi0Pbe7q8rwbwrko+Dlunpr/7aWl6wN0buStQ4929LT19vVXdfZ+OTO7v+8JjcBcXlnd7xa4JuHT82cCieS27lax/MX4UN03H6cmP+qcPts+Pd50/WzKuXp8eKQ/1tG0defu8YkJyBBiZW0/AfcEBPUHjLhgGdi3PVo4+OZMUQccElN4/155TzT/7HP7z3w1GwgZiuYHk4Bgya7GDchOwZOY6pNlmLfKNMqBx3Y9Ha59OCdFL81euzF/s6q6Kl/MU8H0oB/QrBxd80QhDMzQdTAquxYIE7lc0yYMHNjBCr9sbSKHBvfVJiOq5pf0UDRR093zCEB9igRAwWqMA4yAy4LBhaChMDKL0Lx7x155Jh4Lb2sIR2vaGlP7mK/e9ZVZEoGqE1399/+eB1JUiasKahCbUF+8nPhgLeZTycrtdQ9sqn+8cffLNNwqyhtMEswRCbLPNLPrXuJc4p4EpghP19MkQKNJtRpLQmNEr6ium7j4k1HT7I8lYjWbKcdfd5fgsVAkvOaF8CAga4pjUU8OZ4MtC4EWpblLb+1Rtu+aY8aW7q7ht4+letsDGo36DYOoUORsPr++X1NBUFtZFY9WVcbjPU8dCVb6503n24ETQVDXWYEqSXLE72uIRZPRSLmXNsF5KBJc8wwKONobG6c+n3xh8LW6jufTKNa3hc18BlxoMkk8WKdBzf65vCUUO7Bn5yaXglPGRWl7qYy5WNpS8cMf7rQpEi8OJV49Gjp4uPHEO53vjjYcPZk6dfr9K7c+uPw75ArAuLOwtH6/6xUt5nIBqCChn5ftr9Nm++DhjqEje0+OfHLpyrnJy1CigJGxRb4oSmLDb+Ry18wWYAShyJ9d+/X0jzOj300BehmCdl4U6Ybc8P/N5mLJZSiLQNWgqJyJQtqSSt3Xb+QKkaM8Z7P/efM3rBvPLx+Js00AAAAASUVORK5CYII=",
    "리부트2": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABUAAAAUCAIAAADtKeFkAAAAIGNIUk0AAHomAACAhAAA+gAAAIDoAAB1MAAA6mAAADqYAAAXcJy6UTwAAAAGdFJOUwABAAEAASUDdIAAAAPeSURBVHjahdNdaFtlHMfx33nOW06SJmmztKnN2sW+rO3s2wpOa+zFNjd3J8qg4lCoggPXWRCHrANZZzcvxAuRUUpvHL5sMrTgpGituFEZVp3sQoadKNtct65pT5ImJ+c85zzPow2tvRDc9/r5wPO7+EMqJUTu9sJVat0Tws6tpAtuxhKZIrM8W3gF4TlcuEyUKnBuMy4cIZVCCVOogIbViAwAwTA0FaoBuRxKHFoMSgUQAHRIAUANQPMWs/9YBYBTdCFhwU6/fnw02bzD9mCtWAFFAbgrgzGIIue2x6kD15XhDb/RH/VLss4AKHbG0/3yh+fHstnchanpmrm7iqA6txWWh2S7CuVMyEVDEmVcjRLZUDm/eSc7NvaeHqrgTEA4QobS1/fk1PcXIi0Pbe7q8rwbwrko+Dlunpr/7aWl6wN0buStQ4929LT19vVXdfZ+OTO7v+8JjcBcXlnd7xa4JuHT82cCieS27lax/MX4UN03H6cmP+qcPts+Pd50/WzKuXp8eKQ/1tG0defu8YkJyBBiZW0/AfcEBPUHjLhgGdi3PVo4+OZMUQccElN4/155TzT/7HP7z3w1GwgZiuYHk4Bgya7GDchOwZOY6pNlmLfKNMqBx3Y9Ha59OCdFL81euzF/s6q6Kl/MU8H0oB/QrBxd80QhDMzQdTAquxYIE7lc0yYMHNjBCr9sbSKHBvfVJiOq5pf0UDRR093zCEB9igRAwWqMA4yAy4LBhaChMDKL0Lx7x155Jh4Lb2sIR2vaGlP7mK/e9ZVZEoGqE1399/+eB1JUiasKahCbUF+8nPhgLeZTycrtdQ9sqn+8cffLNNwqyhtMEswRCbLPNLPrXuJc4p4EpghP19MkQKNJtRpLQmNEr6ium7j4k1HT7I8lYjWbKcdfd5fgsVAkvOaF8CAga4pjUU8OZ4MtC4EWpblLb+1Rtu+aY8aW7q7ht4+letsDGo36DYOoUORsPr++X1NBUFtZFY9WVcbjPU8dCVb6503n24ETQVDXWYEqSXLE72uIRZPRSLmXNsF5KBJc8wwKONobG6c+n3xh8LW6jufTKNa3hc18BlxoMkk8WKdBzf65vCUUO7Bn5yaXglPGRWl7qYy5WNpS8cMf7rQpEi8OJV49Gjp4uPHEO53vjjYcPZk6dfr9K7c+uPw75ArAuLOwtH6/6xUt5nIBqCChn5ftr9Nm++DhjqEje0+OfHLpyrnJy1CigJGxRb4oSmLDb+Ry18wWYAShyJ9d+/X0jzOj300BehmCdl4U6Ybc8P/N5mLJZSiLQNWgqJyJQtqSSt3Xb+QKkaM8Z7P/efM3rBvPLx+Js00AAAAASUVORK5CYII=",
  };
  function worldIconSrc(world) {
    var w = String(world || "").trim();
    if (!w) return "";
    if (/^챌린저스/.test(w)) return "assets/challengers-logo.png";
    return WORLD_ICON_DATA[w] || "";
  }
  function eqProfileHtml(prof) {
    if (!prof) return "";
    var h = '<div class="c5d-eqprof">';
    /* v240 — 1줄(전체 폭): 왼쪽 [서버@길드] 배지 · 오른쪽 끝 «등록 취소» ✕ (등록된 캐릭터에만 prof.unreg)
       예전 카드 맨 아래 빨간 «등록 취소» 줄을 없애고 여기 작은 ✕로 옮겼어요 → index.html 확인 팝업 → unregisterChar() */
    if (prof.badge || prof.unreg) {
      h += '<div class="c5d-eqp-toprow">';
      /* v164 — 1줄: [서버@길드] 배지만 (직업은 뢰잔 옆으로) */
      if (prof.badge) {
        var wName = prof.world || String(prof.badge).split("@")[0] || "챌린저스";
        var wSrc = worldIconSrc(wName);
        h += '<span class="c5d-eqp-top">';
        h += '<span class="c5d-eqp-badge">' + (wSrc ? '<img class="c5d-eqp-ico" src="' + esc(wSrc) + '" alt="' + esc(wName) + '">' : '') + esc(prof.badge) + '</span>';
        h += '</span>';
      }
      if (prof.unreg) h += '<button type="button" class="c5d-unregx" data-unreg="1" title="캐릭터 등록 취소" aria-label="캐릭터 등록 취소">✕</button>';
      h += '</div>';
    }
    h += '<div class="c5d-eqp-l">';
    /* v164 — 2줄: 왼쪽 뢰잔(20px) · 오른쪽 2줄 스택(윗줄 히어로 / 아랫줄 Lv.276 (47.79%)) */
    if (prof.name || prof.job || prof.lv || prof.exp) {
      h += '<div class="c5d-eqp-main">';
      if (prof.name) h += '<span class="c5d-eqp-name">' + esc(prof.name) + '</span>';
      if (prof.job || prof.lv || prof.exp) {
        h += '<div class="c5d-eqp-side">';
        if (prof.job) h += '<span class="c5d-eqp-job">' + esc(prof.job) + '</span>';
        if (prof.lv || prof.exp) {
          h += '<span class="c5d-eqp-lvline"' + (prof.expApi ? ' title="' + esc(prof.expApi) + '"' : '') + '>';
          if (prof.lv) h += '<span class="c5d-eqp-lv">' + esc(prof.lv) + '</span>';
          if (prof.exp) h += '<span class="c5d-eqp-exp">(' + esc(prof.exp) + ')</span>';
          h += '</span>';
        }
        h += '</div>';
      }
      h += '</div>';
    }
    h += '</div>';
    /* v160 — 작은 검빨 다크 알약 칩(부연 문구 없이 핵심 수치만 짧게) */
    function chip(k, v, est, tip) {
      if (!v) return "";
      return '<span class="c5d-eqp-chip"' + (tip ? ' title="' + esc(tip) + '"' : '') + '>' + k + ' <b>' + v + '</b>' + (est ? ' <i class="c5d-eqp-est">(추정)</i>' : '') + '</span>';
    }
    var g = "";
    /* v161 — 1행: 전투력 · 보스컷 / 2행: 환산 · 헥사 (사용자 지시 «환산헥환을 밑에두고 보스컷을 위로올려») */
    g += chip("전투력", prof.cp ? esc(prof.cp) : "", false, prof.cpTip || "");
    var bossV = "";
    if (prof.boss) bossV = prof.bossOk ? esc(prof.boss) : (prof.bossSub ? esc(prof.bossSub) : esc(prof.boss));
    g += chip("보스컷", bossV, false, "지금 스펙으로 잡을 수 있는 최고 보스 기준" + (prof.bossTip ? " — " + prof.bossTip : ""));
    g += chip("환산", prof.conv ? esc(prof.conv) : "", true, "실제 장착 장비(보스 세팅 프리셋) + 어빌·유니온·링크·심볼·6차를 넣은 엔진 추정값");
    g += chip("헥사", prof.hexa ? esc(prof.hexa) : "", true, "헥사환산 — 6차 헥사코어 강화를 반영한 환산");
    if (g) h += '<div class="c5d-eqp-chips">' + g + '</div>';
    h += '</div>';
    return h;
  }
  /* eqViewHtml 을 직접 부를 때(프로필 인자 없음) d0 만으로 최소 타일을 만들어요 */
  function eqProfileOf(d0, jobShown) {
    var d = d0 || {};
    var cpTxt = "";
    try { cpTxt = d.combat ? String(fmtBig(d.combat)).replace(/\d+/g, function (x) { return comma(Number(x)); }) : ""; } catch (e2) { cpTxt = ""; }
    var sc = d.scheduler || null;
    return {
      world: d.world || "챌린저스",
      badge: (d.world || "챌린저스") + (d.guild ? "@" + d.guild : ""),
      name: d.name || "", job: jobShown || "",
      lv: d.level ? ("Lv." + num(d.level)) : "",
      exp: (typeof d.exp !== "undefined") ? (fixExp(d.exp) + "%") : "",
      expApi: "", cp: cpTxt, cpTip: "", conv: "", hexa: "",
      cores: (d.hexa && d.hexa.cores) ? (num(d.hexa.cores) + "개") : "",
      crystal: sc ? (num(sc.weekly_clears) + "/" + (num(sc.weekly_limit) || 12)) : "",
      boss: "", bossOk: false, bossSub: "", bossTip: ""
    };
  }
  function eqViewHtml(d0, chips, jobShown, prof) {
    var items = (d0 && d0.items) || [];
    if (!items.length) return '';
    var pr = prof || eqProfileOf(d0, jobShown);
    return '<div class="c5d-eqview" id="c5dEqView">'
      + eqProfileHtml(pr)
      + eqGridHtml(d0)
      + '</div>';
  }
  var EQ_LAST_D = null, EQ_TIP_ID = 'c5dEqTipModal';
  function eqRemove(id) {
    try {
      var doc = root.document, el = doc && doc.getElementById ? doc.getElementById(id) : null;
      if (el && el.parentNode) el.parentNode.removeChild(el);
    } catch (e) {}
  }
  function eqPick(el) {
    try {
      var idx = Number(el && el.getAttribute ? el.getAttribute('data-eq-i') : -1);
      var model = eqGridModel(eqItemsFor(EQ_LAST_D));
      var cell = model[idx];
      if (!cell || !cell.it) return;
      eqTipOpen(cell.it);
    } catch (e) {}
  }
  function eqTipOpen(it) {
    try {
      var doc = root.document;
      if (!doc || !doc.body || !it) return;
      eqRemove(EQ_TIP_ID);
      var ov = doc.createElement('div');
      ov.id = EQ_TIP_ID;
      ov.className = 'c5d-eqtov';
      ov.setAttribute('role', 'dialog');
      ov.setAttribute('aria-modal', 'true');
      ov.setAttribute('aria-label', String(it.name || '장비') + ' 상세 정보');
      ov.innerHTML = '<div class="c5d-eqtcard">' + eqTooltipHtml(it) + '</div>';   /* v165 — 우측 상단 모서리 ✕ 닫기 버튼 제거(하단 닫기 · 배경 탭 · Esc 로 닫아요) */
      if (ov.addEventListener) ov.addEventListener('click', function (ev) {
        if (ev && ev.target === ov) eqTipClose();
      });
      doc.body.appendChild(ov);
    } catch (e) {}
  }
  function eqTipClose() { eqRemove(EQ_TIP_ID); }

  function centerAva(rootEl) {
    try {
      var el = rootEl || root.document || null;
      if (!el || !el.querySelectorAll) return;
      /* v160 — 기본 화면이 7×6 장비창으로 바뀌어 가운데 캐릭터 박스(.c5d-eqava img)도 함께 가운데 정렬 */
      var imgs = el.querySelectorAll(".c5d-ava img, .c5d-eqava img");
      for (var i = 0; i < imgs.length; i++) centerAvaImg(imgs[i]);
    } catch (e) {}
  }

  root.C5_TAB_DASH = {
    version: VERSION,
    render: render,
    html: render,
    renderJob: renderJob,
    jobHtml: renderJob,
    renderHero: renderHero,
    heroHtml: renderHero,
    ensureStyle: ensureStyle,
    tiers: TIERS,
    steps: STEPS,
    css: CSS,
    /* 수동 티어·점수 보정 (#82512·#82522·#82533·#82544·#82553) */
    tierManualNo: tierManualNo,
    cwBuffFrom: cwBuffFrom,
    josaRo: josaRoOnly,
    setTierManual: setTierManual,
    clearTierManual: clearTierManual,
    tierArgN: tierArgN,
    applyPointManual: applyPointManual,
    clearPointManual: clearPointManual,
    pointManualInfo: pointManualInfo,
    pointManualActive: pointManualActive,
    /* 63차 (v148) — 클리어 보스 입력 (캐릭터별 실제 클리어 기록 · 계산기와 분리) — v193 주간 미션 포인트 0점 */
    /* v234 — 등록 모달 취소 시 직업 탭 «다른 직업 보기» 선택 초기화(내 직업으로) */
    resetJobPickToOwn: resetJobPickToOwn,
    jobPickState: jobPickState,
    bossSelManual: bossSelManual,
    bossSelManualInfo: bossSelManualInfo,
    bossSelOverrides: bossSelOverrides,
    bossSelEffective: bossSelEffective,
    bossSelManualSet: bossSelManualSet,
    bossSelManualClear: bossSelManualClear,
    bossSelMerge: bossSelMerge,
    apiBossSel: apiBossSel,
    bossSelPoint: bossSelPoint,
    bossSelCount: bossSelCount,
    weeklyMissionInfo: weeklyMissionInfo,
    weeklyMissionWeeks: weeklyMissionWeeks,
    /* v226 — 현황판 「흔적 입력」(직접 입력한 보유 흔적 · 계산기와 분리 · 캐릭터별) */
    libHeldInfo: libHeldInfo,
    libHeldManual: libHeldManual,
    libHeldSet: libHeldSet,
    libHeldAuto: libHeldAuto,
    libHeldOpen: libHeldOpen,
    libHeldCancel: libHeldCancel,
    libHeldSave: libHeldSave,
    libHeldApplyServer: libHeldApplyServer,
    libHeldParse: libHeldParse,
    /* v227 — 인게임 퀘스트 방식 «흔적 입력» (단계 드롭다운 + 그 단계 흔적) */
    libHeldSetStageTrace: libHeldSetStageTrace,
    libHeldPick: libHeldPick,
    libHeldTraceInput: libHeldTraceInput,
    libHeldTraceClamp: libHeldTraceClamp,
    libHeldSplit: libSplitOf,
    libHeldJoin: libJoinOf,
    libHeldSumText: libHeldSumText,
    /* 62차 (v145) — 캐릭터 이미지 가운데 정렬 (아바타 img onload · paintBody 후 호출) */
    centerAva: centerAva,
    centerAvaImg: centerAvaImg,
    avaFitOf: avaFitOf,   /* v219 — 테스트·검증용(본체 창 앵커 {W,H,bx,by}) */
    /* v160 — 현황판 기본 7×6 장비창(eqViewHtml·eqGridHtml) + 인게임 장비 툴팁 모달 (토글 제거) */
    eqPick: eqPick,
    eqTipOpen: eqTipOpen,
    eqTipClose: eqTipClose,
    eqViewHtml: eqViewHtml,
    eqProfileHtml: eqProfileHtml,
    worldIconSrc: worldIconSrc,
    eqTitleExpireText: eqTitleExpireText,
    eqGridHtml: eqGridHtml,
    /* v160 — 프리셋 변경 버튼·팝오버(자동 · 프리셋 1~3 · 지금 장착) */
    eqItemsFor: eqItemsFor,
    eqPresetOptions: eqPresetOptions,
    eqPresetOpen: eqPresetOpen,
    eqPresetClose: eqPresetClose,
    eqPresetPick: eqPresetPick,
    eqGridModel: eqGridModel,
    eqBadgeText: eqBadgeText,
    eqDescItem: eqDescItem,
    eqDescHtml: eqDescHtml,
    eqTooltipHtml: eqTooltipHtml,
    eqMaxStar: eqMaxStar,
    eqNoPotItem: eqNoPotItem,
    eqNoScrollItem: eqNoScrollItem,
    eqStarsHtml: eqStarsHtml,
    eqStatBreakHtml: eqStatBreakHtml,
    eqGradeKey: eqGradeKey,
    eqPotLineGrade: eqPotLineGrade,   /* v249 — 테스트·검증용(줄별 잠재 등급 판별) */
    refreshStepCounts: refreshStepCounts,
    /* 48차 (v128 P1) — 직업 검색(줄임말·하위 전직명 별칭 포함) 결과를 테스트가 직접 확인할 수 있게 노출.
       화면은 jobPickerHtml→jobHitsHtml 경로로 같은 함수를 쓴다(런타임 영향 없음) */
    jobHits: jobHitsHtml,
    jobAliasHits: aliasJobHits,
    /* 50차 (v129) — 보스컷 표기의 «스펙 충족 / 입장 가능» 분리를 테스트가 직접 확인할 수 있게 노출
       (화면은 specStrip·현황판 칩이 같은 함수를 쓴다 — 런타임 영향 없음) */
    bossCutLabel: bossCutLabel,
    bossCutHtml: bossCutHtml,
    /* v198 — 겨울 보약 선인장 드링크 최적 조합(등록 캐릭터 보스 세팅 RECON 스탯 기준) — 테스트용 노출 */
    cactusState: cactusState,
    cactusRec: cactusRec,
    drinkState: drinkState,
    cactusState: cactusState,
    cactusComboLabel: cactusComboLabel
  };

  /* 긴 스킬명 탭 시 전체 펼침 토글 */
  if (typeof document !== "undefined" && !root.__C5_SK_OPEN_BOUND) {
    root.__C5_SK_OPEN_BOUND = true;
    document.addEventListener("click", function (ev) {
      var t = ev && ev.target;
      if (!t || !t.closest) return;
      var sixn = t.closest(".c5d-sixn");
      if (sixn) { sixn.classList.toggle("open"); return; }
      var chip = t.closest(".c5d-core, .c5d-chipw-core .c5d-chip");
      if (chip) { chip.classList.toggle("open"); }
    });
  }

  /* v156 — 열린 착용 장비 툴팁 모달을 Esc 로 닫아요 */
  if (typeof document !== "undefined" && !root.__C5_EQ_ESC_BOUND) {
    root.__C5_EQ_ESC_BOUND = true;
    document.addEventListener("keydown", function (ev) {
      if (!ev) return;
      var k = ev.key;
      if (k !== "Escape" && k !== "Esc" && ev.keyCode !== 27) return;
      try {
        var ps = document.getElementById ? document.getElementById(EQ_PSPOP_ID) : null;
        if (ps && ps.parentNode) { eqPresetClose(); if (ev.preventDefault) ev.preventDefault(); return; }
        var tip = document.getElementById ? document.getElementById(EQ_TIP_ID) : null;
        if (tip && tip.parentNode) { eqTipClose(); if (ev.preventDefault) ev.preventDefault(); }
      } catch (eEsc) {}
    });
  }
})(typeof window !== "undefined" ? window : (typeof globalThis !== "undefined" ? globalThis : this));
