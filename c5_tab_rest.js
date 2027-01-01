/*!
 * c5_tab_rest.js — 「챌섭 시즌5 로드맵 & 보상」 미니앱 · 3~5번 탭 렌더 모듈
 * mini-apps/challengers-s5-guide/  ·  2026-12-16 (Asia/Seoul)
 *
 *   window.C5_TAB_REST = { renderBoss, renderTier, renderItem, ... }
 *
 *   3번 탭  ⚔️ 보스·해방      → renderBoss(ctx)
 *        · 37차: 루트가 **지금 목표 티어**를 따라간다 — 목표보다 낮은 루트는 「이미 달성」으로 접고
 *          바로 다음 목표만 「다음 목표」로 남긴다(에메랄드 30,000 → 다이아 50,000 …). 일반 월드 캐릭터는 시뮬레이션 안내.
 *        · 넥슨 스케줄러로 **이번 주 이미 격파한 보스+난이도**는
 *          흐림(opacity .4)·이름 취소선·「완료」 칩으로 표시한다 (2026-12-16 사용자 지시).
 *          API 조회 전이거나 수동 레벨만 넣은 상태면 기존처럼 선명하게 둬요.
 *        · 루트 합계는 프리셋 기준 레벨(Lv.282 / Lv.285)을 헤더·요약에 같이 적어요.
 *        · 해방을 마친 캐릭터(liberation.done)는 해방 계산기를 접어 두고 「해방 완료 (새 캐릭 계산 시 열기)」로 둬요.
 *   4번 탭  🏆 티어·계산기    → renderTier(ctx)
 *   5번 탭  🎯 아이템 로드맵  → renderItem(ctx)   ← 36차: Day 1 → 주차별 단일 타임라인 + 목표·패스 연동
 *        · 37차: 맨 위 「🎯 목표 최소 비용 세팅」 — 게이트 보스·점수 계획·완작 구매/임시(교체)/코인샵 직작/사지 않는 것·부위 확정표
 *          + 줄마다 결제 유형 라벨. 목표와 충돌하는 하위 직작(파풀마·여명 얼굴/귀고리 등)은 본문에서 빼 「사지 않는 줄」로 접어요.
 *        · 12/16(D-0) · 12/17 Day 1 · 1주차 · 2주차 · 3~4주차 · 5~8주차 · 9~13주차 · 리프 주간 순서의 .tlstep 아코디언
 *        · 칸마다 「🎯 이번 주 강화 목표」(목표 티어·구매 패스에 따라 달라짐) + 그날의 수령·교체·강화·코인샵 사용처
 *        · 매주 목요일 초기화 루틴과 필수 구매(교역 주화·보안관 뱃지·일반/상급 샵·출석)는 Day 1 칸 안 접이식
 *        · 지난 날짜·API 확인분은 흐림·취소선, 강조색은 검빨만 (#81287)
 *        · 맨 위 「📌 기준」 배너 · 목표를 넘는 구간은 「목표 이후 구간」으로 접어 둔다
 *        · 테섭 1.2.209 기준: 육성 2026-12-17(목) 점검 후~2027-03-18(목) 점검 전 · 1차 사전 리프 1/21~2/17 ·
 *          2차 사전 리프 2/18~3/17 · 종료 리프 3/18 점검 후 시작 ~ 3/31 23:59
 *          기간 라벨 3종 통일: 육성 12/17 점검 후~2027-03-18 점검 전 · 이벤트 적립 12/17~2027-03-17 23:59 ·
 *          서플라이 수령 12/17~2027-03-24 23:59 (3/18 0시부터 일반 월드에서만)
 *
 * ■ 1.2.422(2026-12-17 09:00 본섭) 반영
 *   · 공식 링크를 목록 URL 대신 업데이트 819/818/817 · 이벤트 개별 /News/Event/Ongoing/{id} 직링크로 교체
 *   · 메이린(노멀) 보스 Lv.235(270→235) · HP -92.4% · 데스카운트 5→10 · 입장은 260+
 *   · 결정석 계산기 제거에 맞춰 '결정석 수익 계산기' 잔여 문구와 '0/0 · 한도 소진' 오표시 제거
 *   · 크림슨 수령 마감 12/30 23:59 · 만료 12/31 02:00 · 지난 마감은 D-0 대신 '마감' 칩
 *   · 상급 코인샵 합계 기준(1~4순위 170 · 시즌 최대 620 · 남는 450) 정정 · 주차 칩 클릭 이동
 *
 * ■ 이 파일이 지키는 것
 *   · index.html · app.py · 다른 c5_*.js 는 건드리지 않아요. 이 파일 하나로 3~5번 탭이 완성돼요.
 *   · 캐시 버전 = 소스 URL?v= (index.html 이 관리) — 이 파일은 VERSION 만 올린다
 *
 *   · 아이콘은 C5_ICONS(data URI)를 CSS 배경으로 한 번만 주입한다 — innerHTML 은 가볍게,
 *     다시 그려도 이미지 문자열을 매번 파싱하지 않아요.
 *   · 계산기는 C5_CALC 를 그대로 쓴다(#calc-lib · #calc-meso · #calc-cw 에 스스로 붙어요).
 *     · 제네시스 해방 계산기: 보유 흔적 자동(disabled) + [수정]/[자동 복귀] + 패스·보스·인원
 *     · 챌섭 포인트 시뮬레이터: 빠른 설정(7만/11만/15만) + 레벨·보스 미션
 *     · 주간 결정석: 계산기 없음(제거) — 위 TOP 6 시세 표만 보여 준다
 *   · 체크는 index.html 과 같은 localStorage 키(ch5_ck_…)를 쓴다 — 예전 체크가 그대로 살아나요.
 *     (아이템 로드맵도 예전 a_* · c_* 체크 id 를 그대로 쓰고, STEP 헤더 체크만 i_stepN 으로 새로 둬요.)
 *   · 테마: 검빨 다크. 주황 계열 색상은 한 곳도 쓰지 않는다(빨강·장미·회색만).
 *
 * ■ 스크립트 순서 (index.html)
 *   c5_icons.js → c5_calc.js → c5_hero.js → c5_tab_dash.js → c5_tab_road.js → c5_tab_rest.js
 *   (C5_ICONS/C5_CALC 가 늦게 붙어도 아이콘은 이모지로, 계산기는 안내 문구로 버티다가
 *    load 시점에 스스로 한 번 다시 그려요.)
 * ========================================================================= */
(function (root) {
  "use strict";
  if (!root) return;

  var VERSION = "1.3.3";   /* v137: 일반 월드 아이템 탭 칠흑 해당 없음 정리 · 여명 택1 배지/분모 · 시세표 제목 */
  var DOC = root.document || null;
  var A = "assets/";                    /* 로컬 보스 PNG 폴백 경로 */
  var LS_PREFIX = "ch5_";               /* index.html 과 같은 접두사 */
  var ICON_CSS_ID = "c5r-icon-css";
  /* 시즌 기간 라벨 — 육성 / 이벤트 적립 / 서플라이 수령 3종으로 통일 (c5_tab_road.js 와 같은 문자열) */
  var PERIOD = {
    grow: { label: "육성", val: "2026-12-17(목) 점검 후 ~ 2027-03-18(목) 점검 전" },
    accrue: { label: "이벤트 적립", val: "2026-12-17 ~ 2027-03-17(수) 23:59" },
    claim: { label: "서플라이 수령", val: "2026-12-17 ~ 2027-03-24(수) 23:59" }
  };

  /* ═══════════════════════════════════════════════════════════════════
   * 0. 유틸
   * ═══════════════════════════════════════════════════════════════════ */
  function num(v, d) { var n = Number(v); return isFinite(n) ? n : (d == null ? 0 : d); }
  function int(v, d) { return Math.trunc(num(v, d)); }
  function clamp(v, lo, hi) { v = num(v, lo); return v < lo ? lo : (v > hi ? hi : v); }
  function pp(n) { return n < 10 ? "0" + n : String(n); }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function comma(n) {
    var v = Math.round(num(n, 0));
    return String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }
  /* 결정석·코인 금액 표기: 5,387,000,000 → 53.9억 */
  function money(n) {
    n = num(n, 0);
    if (n >= 100000000) return (Math.round(n / 10000000) / 10) + "억";
    if (n >= 10000) return comma(Math.floor(n / 10000)) + "만";
    return comma(n);
  }
  function todayStr() {
    var d = new Date();
    return d.getFullYear() + "-" + pp(d.getMonth() + 1) + "-" + pp(d.getDate());
  }
  function dayDiff(a, b) {                     /* b - a (일) */
    var A1 = new Date(a + "T00:00:00"), B1 = new Date(b + "T00:00:00");
    return Math.round((B1 - A1) / 86400000);
  }
  function inRange(day, from, to) {
    return (!from || day >= from) && (!to || day <= to);
  }

  var LS = {
    get: function (k) { try { return root.localStorage ? root.localStorage.getItem(k) : null; } catch (e) { return null; } },
    set: function (k, v) { try { if (root.localStorage) root.localStorage.setItem(k, v); } catch (e) {} },
    del: function (k) { try { if (root.localStorage) root.localStorage.removeItem(k); } catch (e) {} }
  };
  function isCk(id) { return LS.get(LS_PREFIX + "ck_" + id) === "1"; }
  /* v128 — 캐릭터 스코프 체크 키 거울 (index.html ckMirror 와 같은 인코딩)
     · index.html 의 progress()·ck() 는 현재 캐릭터가 있으면 «스코프 키(ch5_ck_<이름>__<id>)» 를 읽어요.
     · 그런데 이 모듈은 늘 공용 키(ch5_ck_<id>)만 읽고 썼다 → 구간 완료를 풀어 하위 체크를 코드로 지우면
       공용 키만 지워지고 스코프 키는 "1" 로 남아, 새로고침(paint → ckMirrorSync) 때 그대로 되살아났어요.
     · 그래서 프로그램으로 바꾸는 체크(하위·택1 등)는 두 키를 함께 맞춰요.
       (사용자가 직접 누른 입력은 index.html onChange 가 스코프 키를 쓰므로 그쪽에 맡긴다 — 되돌리기 표시 유지) */
  function ckScopePre() {
    try {
      var n = root.CH5 && typeof root.CH5.curChar === "function" ? root.CH5.curChar() : "";
      if (n) return LS_PREFIX + "ck_" + encodeURIComponent(String(n)).replace(/%/g, "_") + "__";
    } catch (e) {}
    return "";
  }
  function setCkSelf(id, on) { if (on) LS.set(LS_PREFIX + "ck_" + id, "1"); else LS.del(LS_PREFIX + "ck_" + id); }
  function setCk(id, on) {
    setCkSelf(id, on);
    var sp = ckScopePre();
    if (!sp) return;
    if (on) LS.set(sp + id, "1"); else LS.del(sp + id);
  }

  /* ═══════════════════════════════════════════════════════════════════
   * 1. 아이콘 — C5_ICONS 를 CSS 클래스로 한 번만 주입
   *    · markup: <i class="c5r-i c5r-i-t-bronze"></i>
   *    · C5_ICONS 가 없거나 키가 비면 이모지 대체 칩으로 내려간다
   * ═══════════════════════════════════════════════════════════════════ */
  var ICONS = null;
  function icons() {
    if (ICONS) return ICONS;
    var I = root.C5_ICONS;
    if (I && (I.tiers || I.bosses || I.rewards)) ICONS = I;
    return ICONS;
  }
  var _reg = {}, _styleEl = null;
  function styleEl() {
    if (_styleEl && _styleEl.parentNode) return _styleEl;
    if (!DOC) return null;
    var st = DOC.getElementById(ICON_CSS_ID);
    if (!st) {
      st = DOC.createElement("style");
      st.id = ICON_CSS_ID;
      (DOC.head || DOC.documentElement).appendChild(st);
    }
    _styleEl = st;
    return st;
  }
  function regIcon(cls, uri) {
    if (!uri || _reg[cls]) return;
    var st = styleEl();
    if (!st) return;
    _reg[cls] = 1;
    try { st.appendChild(DOC.createTextNode("." + cls + "{background-image:url(\"" + uri + "\")}")); }
    catch (e) { _reg[cls] = 0; }
  }

  /* ── 이 모듈 전용 스타일 (검빨 다크 · 주황 없음) ─────────────────── */
  var CSS_BASE_ID = "c5r-style";
  var CSS_BASE = [
    ".c5r{color:#e9ebf2;font-size:14px;line-height:1.45;letter-spacing:0;-webkit-text-size-adjust:100%}",
    ".c5r *{box-sizing:border-box}",
    ".c5r .mono,.c5r.mono{font-family:inherit;font-variant-numeric:tabular-nums;font-variant-numeric:tabular-nums;letter-spacing:-.01em}",

    /* 아이콘 */
    ".c5r-i{display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;flex:0 0 auto;background-position:center center;background-repeat:no-repeat;background-size:contain;vertical-align:middle}",
    ".c5r-i.sm{width:18px;height:18px}",
    ".c5r-i.lg{width:34px;height:34px}",
    ".c5r-i.xl{width:66px;height:66px}",
    ".c5r-e{display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;flex:0 0 auto;font-style:normal;font-size:15px;line-height:1;border-radius:7px;background:#141414;border:1px solid #292929}",
    ".c5r-e.sm{width:18px;height:18px;font-size:10px;border-radius:5px}",
    ".c5r-e.xl{width:66px;height:66px;font-size:28px;border-radius:14px}",

    /* 머리 · 섹션 */
    ".c5r-intro{margin:2px 2px 6px;padding:11px 12px;border-radius:12px;background:linear-gradient(180deg,rgba(239,68,68,.10),rgba(22,22,22,.92) 72%);border:1px solid rgba(239,68,68,.24)}",
    ".c5r-intro b{display:block;font-size:13px;letter-spacing:-.02em}",
    ".c5r-intro span{display:block;font-size:11px;color:#98a0b3;margin-top:3px;line-height:1.45}",
    ".c5r-intro em{display:inline-block;font-style:normal;font-size:10px;color:#fda4af;margin-top:6px;padding:2px 6px;border-radius:5px;background:rgba(239,68,68,.12);border:1px solid rgba(239,68,68,.3)}",
    ".c5r-sec{margin:18px 0 0}",
    ".c5r-hd{display:flex;align-items:baseline;gap:7px;margin:0 2px 8px;flex-wrap:wrap}",
    ".c5r-hd .ic{font-size:13px;line-height:1}",
    ".c5r-hd h2{margin:0;font-size:13.5px;font-weight:800;letter-spacing:-.02em;color:#e9ebf2}",
    ".c5r-hd .sub{font-size:10.5px;color:#6b7385}",
    ".c5r-hd .qc{margin-left:auto;font-size:10px;color:#6b7385;font-variant-numeric:tabular-nums}",
    ".c5r-hd .qc b{color:#4ade80}",
    ".c5r-card{background:#161616;border:1px solid #292929;border-radius:14px;padding:4px 12px;box-shadow:inset 0 1px 0 rgba(255,255,255,.02)}",
    ".c5r-card.pad{padding:10px 12px}",
    ".c5r-note{font-size:11px;color:#8b93a6;line-height:1.55;margin:9px 0 4px}",
    ".c5r-note b{color:#dfe4ee}",
    ".c5r-warn{margin:8px 0 4px;padding:8px 10px;border-radius:9px;font-size:11px;line-height:1.5;color:#fca5a5;background:rgba(239,68,68,.09);border:1px solid rgba(239,68,68,.3)}",
    ".c5r-warn b{color:#ffd5d5}",
    ".c5r-warn a{color:#fda4af}",
    ".c5r-sub-h{display:flex;align-items:baseline;gap:6px;flex-wrap:wrap;font-size:11.5px;font-weight:800;color:#dfe4ee;margin:12px 0 2px}",
    ".c5r-sub-h b{color:#ffc2c2}",
    ".c5r-sub-h span{font-weight:500;font-size:10px;color:#6b7385}",

    /* 체크 행 */
    ".c5r-row{display:grid;grid-template-columns:22px 28px minmax(0,1fr) auto;gap:9px;align-items:center;padding:9px 0;min-height:44px;cursor:pointer;border-top:1px solid rgba(255,255,255,.05)}",
    ".c5r-row:first-of-type{border-top:0}",
    ".c5r-row.no-ico{grid-template-columns:22px minmax(0,1fr) auto}",
    ".c5r-row.off{opacity:.5}",
    /* 62차 (v145) — 체크박스 정사각형(22px) 고정 · 체크 표시 ✓ 도 정가운데 (예전엔 모바일 min-height:44px 에 끌려 세로로 늘어났어요) */
    ".c5r-chk{appearance:none;-webkit-appearance:none;width:22px;height:22px;min-width:0;min-height:0;margin:0;flex:none;align-self:center;justify-self:center;box-sizing:border-box;border-radius:6px;border:1.5px solid #3f3f3f;background:#0f0f0f;position:relative;cursor:pointer}",
    ".c5r-chk:checked{background:linear-gradient(180deg,#4ade80,#16a34a);border-color:#22c55e}",
    ".c5r-chk:checked::after{content:\"\";position:absolute;left:6.5px;top:2.5px;width:5px;height:10px;border-right:2px solid #04281b;border-bottom:2px solid #04281b;transform:rotate(40deg)}",
    ".c5r-ico{display:flex;align-items:center;justify-content:center;flex:0 0 auto;line-height:1;cursor:pointer}",
    ".c5r-body{min-width:0}",
    ".c5r-t{display:flex;align-items:center;gap:5px;flex-wrap:wrap;font-size:12.5px;font-weight:700;letter-spacing:-.01em;color:#eef1f7;line-height:1.35}",
    ".c5r-t label{cursor:pointer}",
    ".c5r-u{font-size:10.5px;color:#98a0b3;margin-top:2px;line-height:1.45}",
    ".c5r-u b{color:#fda4af;font-weight:700}",
    ".c5r-opt{font-size:10px;color:#cbd5e1;margin-top:4px;padding:4px 7px;border-radius:6px;background:rgba(56,189,248,.08);border:1px solid rgba(56,189,248,.22);line-height:1.45}",
    ".c5r-opt b{color:#7dd3fc;font-weight:800}",
    ".c5r-right{text-align:right;white-space:nowrap}",
    ".c5r-row.is-done .c5r-t{color:#6b7385}",
    ".c5r-row.is-done .c5r-t label{text-decoration:line-through;text-decoration-color:rgba(34,197,94,.5)}",

    /* 배지 · 칩 */
    ".c5r-bd{font-size:9px;font-weight:800;padding:2px 5px;border-radius:5px;white-space:nowrap;letter-spacing:.02em}",
    ".c5r-bd.clr{color:#052b1a;background:linear-gradient(180deg,#4ade80,#16a34a)}",
    ".c5r-bd.ing{color:#8b93a6;background:#1c1c1c;border:1px solid #2f2f2f;font-weight:600}",
    ".c5r-chip{display:inline-flex;align-items:center;gap:3px;font-size:9.5px;font-weight:700;padding:2px 6px;border-radius:6px;color:#c8cfdd;background:#1a1a1a;border:1px solid #2f2f2f;white-space:nowrap}",
    ".c5r-chip b{color:#fda4af;font-weight:800;margin-left:1px}",
    ".c5r-chip.ok{color:#052b1a;background:linear-gradient(180deg,#4ade80,#16a34a);border-color:transparent}",
    ".c5r-chip.ok b{color:#052b1a}",
    ".c5r-chip.warn{color:#ffd7d7;background:rgba(239,68,68,.16);border-color:rgba(239,68,68,.36)}",
    ".c5r-chip.dim{color:#6b7385;background:#141414;border-color:#252525}",
    ".c5r-chip.done{color:#a7f3c0;background:rgba(34,197,94,.12);border-color:rgba(34,197,94,.3)}",
    ".c5r-chip.wait{color:#c8cfdd;background:#161616;border-color:#333333}",
    ".c5r-chip.src{font-weight:700}",
    ".c5r-chip.tier{color:#ffc2c2;background:rgba(239,68,68,.14);border-color:rgba(239,68,68,.45)}",
    ".c5r-chip.jeok{color:#ff9c9c;background:rgba(153,27,27,.24);border-color:rgba(185,28,28,.55)}",
    ".c5r-chip.sup{color:#fda4af;background:rgba(159,18,57,.16);border-color:rgba(244,63,94,.38)}",
    ".c5r-chip.shop{color:#c8cfdd;background:#1a1a1a;border-color:#3b3b3b}",
    ".c5r-chip.winter{color:#aeb6c6;background:#161616;border-color:#333333}",
    ".c5r-chip.pass{color:#d6d3d1;background:#1a1a1a;border-color:#3f3f3f}",
    ".c5r-chip.buy{color:#98a0b3;background:#141414;border-color:#2f2f2f}",
    ".c5r-chip.ev{color:#fecdd3;background:rgba(239,68,68,.08);border-color:rgba(239,68,68,.3)}",
    ".c5r-src{font-size:9px;font-weight:700;padding:2px 5px;border-radius:5px;border:1px solid;white-space:nowrap}",
    ".c5r-src.tier{color:#ffc2c2;border-color:rgba(239,68,68,.45);background:rgba(239,68,68,.14)}",
    ".c5r-src.jeok{color:#ff9c9c;border-color:rgba(185,28,28,.55);background:rgba(153,27,27,.24)}",
    ".c5r-src.sup{color:#fda4af;border-color:rgba(244,63,94,.38);background:rgba(159,18,57,.16)}",
    ".c5r-src.shop{color:#c8cfdd;border-color:#3b3b3b;background:#1a1a1a}",
    ".c5r-src.winter{color:#aeb6c6;border-color:#333333;background:#161616}",
    ".c5r-src.pass{color:#d6d3d1;border-color:#3f3f3f;background:#1a1a1a}",
    ".c5r-src.buy{color:#98a0b3;border-color:#2f2f2f;background:#141414}",
    ".c5r-src.ev{color:#fecdd3;border-color:rgba(239,68,68,.3);background:rgba(239,68,68,.08)}",
    ".c5r-lab{margin-left:auto;font-size:9px;color:#6b7385;font-weight:600;white-space:nowrap}",
    ".c5r-price{font-size:10px;color:#ffb4b4;font-weight:700;margin-left:auto;white-space:nowrap}",

    /* 큰 숫자 · 게이지 */
    ".c5r-big{display:flex;align-items:flex-end;justify-content:space-between;gap:10px;padding:10px 0 0;flex-wrap:wrap}",
    ".c5r-big .n{line-height:1;font-variant-numeric:tabular-nums;font-family:inherit;font-variant-numeric:tabular-nums}",
    ".c5r-big .n b{font-size:30px;color:#ffd0d0;letter-spacing:-.02em}",
    ".c5r-big .n span{font-size:14px;color:#8b93a6;margin-left:3px}",
    ".c5r-big .m{font-size:10.5px;color:#8b93a6;padding-bottom:3px}",
    ".c5r-big .m b{color:#fda4af}",
    ".c5r-bar{height:8px;border-radius:99px;background:#1f1f1f;overflow:hidden;margin:7px 0 4px}",
    ".c5r-bar i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#7f1d1d,#ef4444 60%,#dc2626);box-shadow:0 0 10px rgba(239,68,68,.35);transition:width .25s ease}",
    ".c5r-bar.full i{background:linear-gradient(90deg,#166534,#22c55e);box-shadow:0 0 10px rgba(34,197,94,.3)}",
    ".c5r-bar.soft{height:6px}",
    ".c5r-bar.soft i{background:linear-gradient(90deg,#3f1d1d,#b91c1c);opacity:.85;box-shadow:none}",
    ".c5r-tile3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin:10px 0 4px}",
    ".c5r-tile3 .t{background:#141414;border:1px solid #262626;border-radius:9px;padding:9px 8px;text-align:center}",
    ".c5r-tile3 .t b{display:block;font-size:16px;color:#ffc2c2;font-variant-numeric:tabular-nums}",
    ".c5r-tile3 .t span{display:block;font-size:9px;color:#6b7385;margin-top:2px;line-height:1.3}",
    ".c5r-kv{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin:10px 0 2px}",
    ".c5r-kvr{background:#141414;border:1px solid #262626;border-radius:8px;padding:7px 9px}",
    ".c5r-kvr span{display:block;font-size:10px;color:#8b93a6}",
    ".c5r-kvr b{display:block;font-size:13px;color:#ffc2c2;font-variant-numeric:tabular-nums;margin-top:1px}",

    /* 보스 행 (체크 없음) */
    ".c5r-brow{display:grid;grid-template-columns:28px minmax(0,1fr) auto;gap:9px;align-items:center;padding:8px 0;border-top:1px solid rgba(255,255,255,.05)}",
    ".c5r-brow:first-of-type{border-top:0}",
    ".c5r-brow.off{opacity:.45}",
    ".c5r-brow .num{font-size:11px;color:#ffc2c2;font-weight:700;font-variant-numeric:tabular-nums}",
    ".c5r-brow .num.dim{color:#515151}",
    /* 이번 주 이미 격파한 보스 행 — 흐림 + 이름 취소선 + 완료 칩 */
    ".c5r-brow.is-clr{opacity:.4}",
    ".c5r-brow.is-clr .c5r-t{text-decoration:line-through;text-decoration-color:rgba(34,197,94,.55);text-decoration-thickness:1.5px}",
    ".c5r-brow .num+.c5r-chip{margin-left:5px}",
    ".c5r-status{display:grid;grid-template-columns:28px minmax(0,1fr) auto;gap:9px;align-items:center;padding:10px 0;border-bottom:1px solid rgba(255,255,255,.05)}",

    /* 주차 블록 */
    ".c5r-week{border:1px solid #292929;border-radius:12px;background:#121212;padding:10px 11px;margin:8px 0}",
    ".c5r-week.now{border-color:rgba(34,197,94,.42);background:linear-gradient(180deg,rgba(34,197,94,.08),#121212 60%)}",
    ".c5r-week.past{opacity:.62}",
    ".c5r-week .wh{display:flex;align-items:center;gap:6px;flex-wrap:wrap}",
    ".c5r-week .wh .n{font-size:9.5px;font-weight:800;color:#0c0c0c;background:#8b93a6;border-radius:5px;padding:3px 5px;line-height:1;font-variant-numeric:tabular-nums}",
    ".c5r-week.now .wh .n{background:linear-gradient(180deg,#4ade80,#16a34a)}",
    ".c5r-week .wh .d{font-size:10px;color:#98a0b3}",
    ".c5r-week .wh .lv{font-size:9.5px;color:#fda4af;padding:2px 5px;border-radius:5px;background:rgba(239,68,68,.1);border:1px solid rgba(239,68,68,.28)}",
    ".c5r-week .wt{font-size:12.5px;font-weight:800;letter-spacing:-.02em;margin:6px 0 4px}",
    ".c5r-week .wchips{display:flex;flex-wrap:wrap;gap:5px}",
    ".c5r-week .wnote{font-size:10.5px;color:#8b93a6;margin-top:7px;line-height:1.5}",
    ".c5r-week .wnote b{color:#dfe4ee}",
    ".c5r .bchip{display:inline-flex;align-items:center;gap:4px;padding:3px 6px 3px 4px;border-radius:8px;background:#1a1a1a;border:1px solid #2f2f2f}",
    ".c5r .bchip .c5r-i,.c5r .bchip .c5r-e{width:20px;height:20px}",
    ".c5r .bchip b{font-size:10.5px;color:#eef1f7;font-weight:700}",
    ".c5r .bchip i{font-style:normal;font-size:9px;color:#8b93a6}",

    /* 계산기 마운트 자리 */
    ".c5r-mount{margin:10px 0 6px;border:1px dashed #383838;border-radius:12px;background:#111111;padding:11px}",
    ".c5r-mount>b{display:block;font-size:11.5px;color:#dfe4ee;margin-bottom:2px}",
    ".c5r-mount .hint{display:block;font-size:10px;color:#5a6172;margin-top:5px}",
    ".c5r-calcgrp{padding:11px 0 5px;border-top:1px solid rgba(255,255,255,.05)}",
    ".c5r-calcgrp:first-of-type{border-top:0;padding-top:2px}",
    ".c5r-calcgrp-h{display:flex;align-items:center;gap:7px;flex-wrap:wrap;margin:0 2px 8px;min-width:0}",
    ".c5r-calcgrp-h b{font-size:12.5px;font-weight:800;letter-spacing:-.02em;color:#eef1f7;line-height:1.3}",
    ".c5r-calcgrp-h .sub{font-size:10px;color:#6b7385;line-height:1.4}",
    ".c5r-calcgrp .c5r-mount{margin:0}",
    ".c5r-calcgrp .c5r-acc{margin:0}",
    ".c5r-calcnote{font-size:10.5px;color:#8b93a6;line-height:1.5;margin:2px 0 8px}",
    ".c5r-calcnote b{color:#dfe4ee}",
    ".c5r-tags{display:flex;flex-wrap:wrap;gap:5px;align-items:center;margin:9px 0 3px}",
    ".c5r-tags .lb{font-size:10px;color:#6b7385;margin-right:2px}",
    ".c5r-chips{display:flex;flex-wrap:wrap;gap:5px;align-items:center;margin:8px 0 2px}",
    ".c5r-chips .lb{font-size:9.5px;color:#6b7385}",
    ".c5r-scroll-x{overflow-x:auto;overflow-y:hidden;-webkit-overflow-scrolling:touch;margin:6px 0 2px;padding-bottom:2px}",
    ".c5r-tabchips{display:flex;gap:5px;width:max-content;min-width:100%}",
    ".c5r-top6{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin:8px 0 10px}",
    ".c5r-top6 .t{background:#141414;border:1px solid #262626;border-radius:9px;padding:8px 6px;text-align:center;min-width:0}",
    ".c5r-top6 .t .c5r-ico{display:flex;justify-content:center;margin-bottom:4px}",
    ".c5r-top6 .t b{font-size:10.5px;color:#eef1f7;line-height:1.25;word-break:keep-all;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}",
    ".c5r-top6 .t i{display:block;font-style:normal;font-size:9px;color:#fda4af;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",

    /* 접이식 */
    ".c5r-acc{border:1px solid #292929;border-radius:12px;background:#121212;margin:8px 0;overflow:hidden}",
    ".c5r-acc>summary{list-style:none;cursor:pointer;padding:10px 12px;display:block}",
    ".c5r-acc>summary::-webkit-details-marker{display:none}",
    ".c5r-acc[open]>summary{border-bottom:1px solid #292929;background:#141414}",
    ".c5r-acc-b{padding:10px 12px 9px}",
    ".c5r-acc-h{display:flex;align-items:center;gap:7px;flex-wrap:wrap;min-width:0}",
    ".c5r-acc-h b{font-size:12px;font-weight:800;letter-spacing:-.02em;color:#eef1f7}",
    ".c5r-acc-h i{font-style:normal;font-size:10px;color:#8b93a6;font-variant-numeric:tabular-nums}",
    ".c5r-acc-h em{font-style:normal;font-size:9.5px;color:#fda4af;padding:2px 6px;border-radius:5px;background:rgba(239,68,68,.1);border:1px solid rgba(239,68,68,.26)}",
    ".c5r-acc-h .tot{margin-left:auto;font-size:10px;color:#ffc2c2;font-variant-numeric:tabular-nums}",
    ".c5r-acc-h .tot.c5r-tgl::before{content:\"펼치기\"}",
    ".c5r-acc[open]>summary .c5r-acc-h .tot.c5r-tgl::before{content:\"닫기\"}",
    ".c5r-acc-h .hs{font-size:10px;font-weight:500;color:#6b7385}",
    /* v268 — 보스 스케줄러 부제 «자동 판정 · 클리어 입력»: 제목과 위계 분리(작은 회색 부제) */
    ".c5r-hs,.c5r-acc-h .c5r-hs,.c5r-sched-acc .c5r-hs{font-size:11px;font-weight:500;color:#8b93a6;line-height:1.35}",
    ".c5r-acc-h .c5r-acc-t{font-size:12px;font-weight:800;color:#eef1f7;letter-spacing:-.02em}",
    ".c5r-acc.c5r-sched-acc{border:1px solid #292929;background:#141414;border-radius:10px;margin:8px 0 0}",
    ".c5r-acc.c5r-sched-acc>summary{padding:7px 10px}",
    ".c5r-acc.c5r-sched-acc .c5r-acc-b{padding:0 8px 6px}",
    /* v155 — 보스 타일 그리드 통일(보스·해방 목표 루트 · 티어·계산 목표 미션 · 클리어 보스 입력) · 약 25% 축소
       타일 45px(5열 × 45 + 간격 4 = 241px 가운데 정렬) · 이미지 38px · 이름 8.5px · 뱃지 8px */
    /* v156 — 보스 타일 15% 축소 + 한 줄 6열로 카드 가로폭을 꽉 채워요(좌우 빈 여백 없음) */
    ".c5r-scgrid{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:5px 4px;margin:0 auto 10px}",
    "@media(max-width:520px){.c5r-scgrid{grid-template-columns:repeat(6,minmax(0,1fr));gap:5px 4px}.c5r-sccard{padding:3px 2px 5px;gap:2px}.c5r-scnm{font-size:9px;height:20px}.c5r-scpill{font-size:7.5px}.c5r-scdiff{font-size:7px}.c5r-screq{font-size:9px}.c5r-scpct{font-size:8.5px}}",
    ".c5r-sccard{display:flex;flex-direction:column;align-items:center;gap:2px;padding:3px 2px 5px;border-radius:8px;background:#141414;border:1.5px solid #2b2b2b;min-width:0;width:100%;box-sizing:border-box;text-align:center}",
    ".c5r-sccard.off{opacity:.36}",
    ".c5r-sccard.is-clr .c5r-scimg img,.c5r-sccard.is-clr .c5r-scimg .c5r-i{filter:brightness(.42)}",
    ".c5r-scdone{position:absolute;right:2px;top:2px;padding:0 2px;border-radius:3px;background:#16a34a;color:#fff;font-size:6.5px;font-weight:900;line-height:1.5;border:1px solid rgba(255,255,255,.3);white-space:nowrap;z-index:2}",
    ".c5r-scnm{font-size:9px;font-weight:700;color:#cfd5e4;letter-spacing:-.03em;line-height:1.15;white-space:normal;word-break:keep-all;overflow-wrap:anywhere;max-width:100%;text-align:center;height:20px;display:flex;align-items:center;justify-content:center;overflow:hidden}",
    ".c5r-sccard.s-no{border-color:rgba(239,68,68,.55);background:linear-gradient(180deg,rgba(127,29,29,.22),#141414 58%)}",
    ".c5r-sccard.s-party{border-color:rgba(99,102,241,.5);background:linear-gradient(180deg,rgba(49,46,129,.2),#141414 58%)}",
    ".c5r-sccard.s-min{border-color:rgba(202,138,4,.6);background:linear-gradient(180deg,rgba(113,63,18,.22),#141414 58%)}",
    ".c5r-sccard.s-ok{border-color:rgba(34,197,94,.48);background:linear-gradient(180deg,rgba(67,67,67,.2),#141414 58%)}",
    ".c5r-sccard.s-over{border-color:rgba(239,68,68,.42)}",
    /* v268 — IMG_5169 픽셀 실측: 초상화 하단 가로 100% 리본 · 왼쪽 투명 페이드 → 오른쪽 진하게 · 텍스트 우측 정렬(padding-right 3px) */
    ".c5r-sccard.s-destiny{border-color:#991b1b;box-shadow:0 0 0 1px rgba(153,27,27,.35)}",
    ".c5r-sccard.s-champion{border-color:#e4a53c;box-shadow:0 0 0 1px rgba(228,165,60,.35)}",
    ".c5r-scimg{position:relative;width:100%;max-width:48px;aspect-ratio:1/1;flex:none;border-radius:6px;overflow:hidden;background:#0e0e0e;border:1px solid #282828}",
    ".c5r-scimg img,.c5r-scimg .c5r-i{width:100%;height:100%;object-fit:cover;background-size:cover;background-position:center;display:block;border-radius:0}",
    ".c5r-sclv{position:absolute;left:2px;top:2px;width:14px;height:12px;border-radius:99px;background:#dc2626;color:#fff;font-size:6.5px;font-weight:900;line-height:1;display:flex;align-items:center;justify-content:center;border:1px solid rgba(255,255,255,.35);z-index:2}",
    ".c5r-scdiff{position:absolute;left:0;right:0;bottom:0;width:100%;padding:1.5px 3px 1.5px 0;box-sizing:border-box;border:0;border-radius:0;font-size:7px;font-weight:900;line-height:1.25;letter-spacing:0;text-align:right;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:clip;color:#fff;background:rgba(16,16,20,.92);z-index:1;pointer-events:none}",
    ".c5r-scdiff.d-easy{background:linear-gradient(90deg,rgba(23,23,23,0) 0%,rgba(79,79,79,.85) 35%,rgba(102,102,102,.96) 100%);color:#f4f4f5}",
    ".c5r-scdiff.d-normal{background:linear-gradient(90deg,rgba(23,23,23,0) 0%,rgba(4,113,134,.85) 35%,rgba(4,124,151,.96) 100%);color:#ecfeff}",
    ".c5r-scdiff.d-hard{background:linear-gradient(90deg,rgba(23,23,23,0) 0%,rgba(161,42,74,.88) 35%,rgba(185,69,108,.96) 100%);color:#fff1f2}",
    ".c5r-scdiff.d-chaos{background:linear-gradient(90deg,rgba(23,23,23,0) 0%,rgba(20,19,15,.88) 35%,rgba(9,9,9,.96) 100%);color:#ffe9d1}",
    /* v154 — LV/F 반감 뱃지 · 보스 상세 팝업 */
    ".c5r-tap{cursor:pointer}",
    ".c5r-scflags{position:absolute;left:2px;top:2px;display:flex;flex-direction:column;gap:1px;align-items:flex-start;pointer-events:none;z-index:2}",
    ".c5r-scflags .c5r-sclv{position:static}",
    ".c5r-scflags + .c5r-scdiff{}",
    ".c5r-scflag{display:inline-flex;align-items:center;justify-content:center;min-width:14px;height:12px;padding:0 2px;border-radius:99px;background:#dc2626;color:#fff;font-size:6.5px;font-weight:900;line-height:1;border:1px solid rgba(255,255,255,.28);letter-spacing:.01em}",
    ".c5r-scflag.f{background:#b91c1c}",
    /* v172 — S(심볼 최고레벨 아님) 빨간 배지 · N(보스 배율 변경) 노란 배지(우상단) */
    ".c5r-scflag.s{background:#ef4444}",
    ".c5r-scflag.n{position:absolute;right:2px;top:2px;background:#facc15;color:#111;border-color:rgba(0,0,0,.35);z-index:2}",
    ".c5binfo-ov{display:none;position:fixed;inset:0;z-index:120;background:rgba(4,4,4,.66);align-items:center;justify-content:center;padding:16px}",
    ".c5binfo-ov.open{display:flex}",
    ".c5binfo-box{width:min(360px,100%);max-height:86vh;overflow:auto;background:#161616;border:1px solid #313131;border-radius:14px;padding:14px 14px 12px;box-shadow:0 18px 50px rgba(0,0,0,.55)}",
    ".c5bi-hd{display:flex;align-items:center;gap:7px;margin-bottom:10px}",
    ".c5bi-diff{font-size:10px;font-weight:900;padding:2px 6px;border-radius:5px;background:#535353;color:#fff;letter-spacing:.03em}",
    ".c5bi-diff.d-easy{background:#535353}.c5bi-diff.d-normal{background:#0891b2}.c5bi-diff.d-hard{background:#be123c}.c5bi-diff.d-chaos{background:#3f3f3f;border:1px solid rgba(248,113,113,.55)}.c5bi-diff.d-extreme{background:#991b1b}",
    ".c5bi-hd b{font-size:15px;font-weight:800;color:#f3f5fa;min-width:0;word-break:keep-all}",
    ".c5bi-party{font-style:normal;font-size:11px;color:#9aa2b6;margin-left:2px}",
    ".c5bi-x{margin-left:auto;background:none;border:0;color:#8e96a8;font-size:15px;padding:3px 6px;cursor:pointer}",
    ".c5bi-cry{display:flex;align-items:center;justify-content:space-between;background:#101010;border:1px solid #292929;border-radius:9px;padding:9px 10px;margin-bottom:8px}",
    ".c5bi-cry span{font-size:11px;color:#9aa2b6}",
    ".c5bi-cry b{font-size:14px;color:#fde68a;font-weight:800}",
    ".c5bi-tbl{background:#101010;border:1px solid #292929;border-radius:9px;padding:6px 10px;margin-bottom:8px}",
    ".c5bi-r{display:grid;grid-template-columns:1.15fr .7fr .7fr .75fr;gap:4px;padding:5px 0;font-size:11.5px;color:#c9d0de;align-items:center}",
    ".c5bi-r + .c5bi-r{border-top:1px solid #202020}",
    ".c5bi-rh{font-size:10px;color:#7f879a;padding-bottom:2px}",
    ".c5bi-r span:nth-child(n+2){text-align:right}",
    ".c5bi-r .no{color:#f87171;font-weight:800}.c5bi-r .ok{color:#86efac;font-weight:800}",
    ".c5bi-red{font-size:11.5px;font-weight:800;color:#f87171;text-align:center;padding:7px 6px;background:rgba(239,68,68,.08);border:1px solid rgba(239,68,68,.25);border-radius:8px;margin-bottom:8px}",
    ".c5bi-red i{font-style:normal;font-size:9px;padding:1px 4px;border-radius:99px;background:#dc2626;color:#fff;margin-left:3px}",
    ".c5bi-full{font-size:11.5px;font-weight:800;color:#86efac;text-align:center;padding:7px 6px;background:rgba(34,197,94,.08);border:1px solid rgba(34,197,94,.25);border-radius:8px;margin-bottom:8px}",
    ".c5bi-lock{font-size:11px;color:#fca5a5;background:rgba(239,68,68,.08);border:1px solid rgba(239,68,68,.22);border-radius:8px;padding:6px 9px;margin-bottom:8px}",
    ".c5bi-cut{background:#101010;border:1px solid #292929;border-radius:9px;padding:4px 10px;margin-bottom:8px}",
    ".c5bi-cut div{display:flex;justify-content:space-between;align-items:center;padding:5px 0;font-size:11px;color:#9aa2b6}",
    ".c5bi-cut div + div{border-top:1px solid #202020}",
    ".c5bi-cut b{color:#e7ebf3;font-size:12.5px}",
    ".c5bi-cut b.ok{color:#86efac}.c5bi-cut b.no{color:#f87171}",
    ".c5bi-ft{font-size:9.5px;color:#6f7789;line-height:1.5}",
    ".c5bi-none{font-size:11px;color:#9aa2b6;padding:8px 2px}",
    ".c5r-scdiff.d-extreme{background:linear-gradient(90deg,rgba(23,23,23,0) 0%,rgba(47,0,0,.90) 35%,rgba(67,6,13,.96) 70%,rgba(18,0,0,.98) 100%);color:#fca5a5;text-shadow:0 0 3px rgba(0,0,0,.9)}",
    ".c5r-scdiff.d-destiny{background:linear-gradient(90deg,rgba(255,255,255,0) 0%,rgba(253,252,250,.92) 32%,#fffcfb 100%);color:#1a1a1a}",
    ".c5r-scdiff.d-champion{background:linear-gradient(90deg,rgba(200,124,72,0) 0%,rgba(200,124,72,.90) 35%,#ce7a3a 100%);color:#faefeb;font-size:6px}",
    ".c5r-scpill{width:100%;height:13px;padding:0 1px;box-sizing:border-box;border-radius:3px;font-size:7.5px;letter-spacing:-.05em;font-weight:800;line-height:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".c5r-scpill.s-no{background:#404040;color:#e5e7eb}",
    ".c5r-scpill.s-pmin{background:#4f46e5;color:#eef2ff}",
    ".c5r-scpill.s-party{background:#2563eb;color:#eff6ff}",
    ".c5r-scpill.s-min{background:#a16207;color:#fef9c3}",
    ".c5r-scpill.s-ok{background:#16a34a;color:#f0fdf4}",
    ".c5r-scpill.s-over{background:#b91c1c;color:#fef2f2}",
    ".c5r-screq{font-size:9px;font-weight:800;color:#eef1f7;font-variant-numeric:tabular-nums;line-height:1.2;height:11px}",
    ".c5r-scpct{font-size:8.5px;font-weight:700;font-variant-numeric:tabular-nums;line-height:1.2;height:11px}",
    ".c5r-scpct.s-no{color:#fca5a5}",
    ".c5r-scpct.s-party{color:#93c5fd}",
    ".c5r-scpct.s-min{color:#fde047}",
    ".c5r-scpct.s-ok{color:#86efac}",
    ".c5r-scpct.s-over{color:#fca5a5}",
    /* v231 — 보스컷 기준표 상단 컨트롤(maplescouter 「내 기준보기 | 전체 보기」 캡슐 세그먼트 · 「데스티니/유챔 확인」 스위치) */
    ".c5r-cutctl{display:flex;align-items:center;justify-content:space-between;gap:6px 10px;flex-wrap:wrap;margin:0 0 9px;max-width:100%}",
    /* v232 — 알약을 아이템 탭 「주요 스펙 효율 | 세부 스펙 효율」(.c5e-segwrap/.c5e-sg)과 똑같은 크기·패딩·폰트·빨강으로 복사 */
    ".c5r-seg{display:inline-flex;align-items:center;gap:2px;padding:1px;border-radius:99px;border:1px solid #2c2c2c;background:#161616;box-sizing:border-box;max-width:100%;min-height:0;line-height:0}",
    ".c5r-segb{appearance:none;-webkit-appearance:none;display:inline-flex;align-items:center;justify-content:center;text-align:center;border:0;background:transparent;color:#b6bdcc;font:inherit;font-size:11.5px;font-weight:800;line-height:1;padding:0 10px;padding-top:1px;border-radius:99px;cursor:pointer;white-space:nowrap;margin:0;box-sizing:border-box}",
    "#app .c5r-segb{display:inline-flex;align-items:center;justify-content:center;text-align:center;min-height:0;height:20px;padding:0 10px;padding-top:1px;line-height:1}",
    ".c5r-segb.on{background:linear-gradient(180deg,#ef4444,#c81e1e);color:#fff}",
    ".c5r-segb:active{transform:scale(.97)}",
    "#app .c5r-sw{appearance:none;-webkit-appearance:none;font:inherit;display:inline-flex;align-items:center;gap:6px;background:transparent;border:0;padding:2px 0;min-height:0;cursor:pointer;color:#d6d9e2}",
    ".c5r-swtr{position:relative;flex:none;width:34px;height:19px;border-radius:999px;background:#4b4b51;transition:background .15s}",
    ".c5r-swtr i{position:absolute;left:2px;top:2px;width:15px;height:15px;border-radius:50%;background:#e5e7eb;transition:transform .15s}",
    ".c5r-sw.on .c5r-swtr{background:linear-gradient(180deg,#ef4444,#c81e1e)}",
    ".c5r-sw.on .c5r-swtr i{transform:translateX(15px);background:#fff}",
    ".c5r-swlb{font-size:11.5px;font-weight:700;letter-spacing:-.02em;white-space:nowrap}",
    ".c5r-acc>summary:active{background:#191919}",
    ".c5r-steps{margin-top:2px}",
    ".c5r-step.now .c5r-acc{border-color:rgba(34,197,94,.42)}",
    ".c5r-step.done .c5r-acc{opacity:.66}",
    ".c5r-shopg{margin:2px 0 8px}",
    ".c5r-sum{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin:10px 0 2px;padding-top:9px;border-top:1px dashed #2f2f2f}",
    ".c5r-sum>div{background:#141414;border:1px solid #262626;border-radius:8px;padding:6px 9px;display:flex;justify-content:space-between;align-items:baseline;gap:6px}",
    ".c5r-sum span{font-size:10px;color:#8b93a6}",
    ".c5r-sum b{font-size:12.5px;color:#ffc2c2;font-variant-numeric:tabular-nums}",
    ".c5r-sum b.ok{color:#86efac}",
    ".c5r-sum b.no{color:#fca5a5}",

    /* 티어 현황판 */
    ".c5r-board{display:grid;grid-template-columns:78px minmax(0,1fr);gap:12px;align-items:center;padding:12px 0 8px}",
    ".c5r-board .bl{display:flex;align-items:center;justify-content:center;width:78px;height:78px;border-radius:14px;background:radial-gradient(circle at 50% 38%,rgba(239,68,68,.22),rgba(12,12,12,.92) 72%);border:1px solid rgba(239,68,68,.3)}",
    ".c5r-board .lab{font-size:9.5px;letter-spacing:.12em;color:#fda4af}",
    ".c5r-board .tn{font-size:19px;font-weight:800;letter-spacing:-.02em;margin-top:2px;line-height:1.15}",
    ".c5r-board .tn .dim{color:#6b7385;font-size:15px;font-weight:700}",
    ".c5r-board .pt{font-size:11.5px;color:#c8cfdd;margin-top:4px;display:flex;align-items:center;gap:6px;flex-wrap:wrap}",
    ".c5r-board .pt b{font-size:16px;color:#ffc2c2;font-variant-numeric:tabular-nums}",
    ".c5r-next{border:1px solid rgba(239,68,68,.24);border-radius:11px;background:rgba(239,68,68,.05);padding:9px 10px;margin:2px 0 8px}",
    ".c5r-next.done{border-color:rgba(34,197,94,.4);background:rgba(34,197,94,.06)}",
    ".c5r-next .nh{display:flex;align-items:baseline;justify-content:space-between;gap:8px;font-size:11px;color:#98a0b3;flex-wrap:wrap}",
    ".c5r-next .nh b{color:#eef1f7;font-size:12px}",
    ".c5r-next .nh em{font-style:normal;font-size:11px;color:#ffb4b4}",
    ".c5r-next .nh em b{color:#ffd0d0}",
    ".c5r-next .nm{display:flex;justify-content:space-between;font-size:9.5px;color:#6b7385;font-variant-numeric:tabular-nums}",
    ".c5r-goal{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:8px;align-items:center;margin:2px 0 10px}",
    ".c5r-goal span{font-size:9.5px;color:#6b7385;white-space:nowrap}",
    ".c5r-goal em{font-style:normal;font-size:9.5px;color:#8b93a6;white-space:nowrap;font-variant-numeric:tabular-nums}",
    ".c5r-goal .c5r-bar{margin:0}",
    ".c5r-gate{display:grid;grid-template-columns:28px minmax(0,1fr) auto;gap:9px;align-items:center;padding:8px 0;border-top:1px solid rgba(255,255,255,.05)}",
    ".c5r-gate.off{opacity:.55}",
    ".c5r-gate.lock .c5r-t{color:#ffc2c2}",
    ".c5r-split{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin:10px 0 4px}",
    ".c5r-split .s{background:#141414;border:1px solid #262626;border-radius:8px;padding:7px 9px;display:flex;justify-content:space-between;align-items:baseline;gap:6px}",
    ".c5r-split .s span{font-size:10px;color:#8b93a6}",
    ".c5r-split .s b{font-size:12.5px;color:#e9ebf2;font-variant-numeric:tabular-nums}",

    /* 티어 사다리 */
    ".c5r-lrow{display:grid;grid-template-columns:16px 34px minmax(0,1fr);gap:9px;align-items:center;padding:10px 0;border-top:1px solid rgba(255,255,255,.05)}",
    ".c5r-lrow:first-of-type{border-top:0}",
    ".c5r-lrow .pos{font-size:9px;color:#515151;text-align:center;font-variant-numeric:tabular-nums}",
    ".c5r-lrow .badge{display:flex;align-items:center;justify-content:center}",
    ".c5r-lrow .nm{font-size:12.5px;font-weight:800;letter-spacing:-.02em;display:flex;align-items:center;gap:5px;flex-wrap:wrap}",
    ".c5r-lrow .sc{font-size:10px;color:#8b93a6;margin-top:2px;font-variant-numeric:tabular-nums}",
    ".c5r-lrow.off{opacity:.5}",
    ".c5r-lrow.hold .nm{color:#ffc2c2}",
    ".c5r-lrow.done .nm{color:#86efac}",
    ".c5r-lrow.cur{border-radius:10px;background:linear-gradient(90deg,rgba(239,68,68,.12),transparent 82%);padding-left:6px;padding-right:6px}",
    ".c5r-lrow.cur .nm{color:#ffd0d0}",
    ".c5r-rws{grid-column:1 / -1;display:flex;flex-wrap:wrap;gap:4px;margin:3px 0 4px 59px}",
    ".c5r-rw{display:inline-flex;align-items:center;gap:6px;font-size:10px;padding:3px 7px 3px 4px;border-radius:7px;background:#141414;border:1px solid #292929;color:#cfd6e6;margin:1px 1px 1px 0;max-width:100%}",
    ".c5r-rw b{font-weight:600;word-break:keep-all;overflow-wrap:anywhere}",

    /* 링크 · 빈 상태 */
    ".c5r-links{display:flex;flex-direction:column;gap:6px;padding:8px 0 4px}",
    ".c5r-link{display:flex;align-items:center;gap:8px;text-decoration:none;padding:9px 10px;border-radius:10px;background:#141414;border:1px solid #2f2f2f}",
    ".c5r-link .t{flex:1 1 auto;font-size:11.5px;color:#dfe4ee;line-height:1.4}",
    ".c5r-link .g{flex:0 0 auto;font-size:9.5px;color:#fda4af;font-weight:700}",
    ".c5r-link:active{background:#1c1c1c}",
    ".c5r-empty{padding:12px 0 6px}",
    ".c5r-empty b{display:block;font-size:13px;font-weight:800}",
    ".c5r-empty span{display:block;font-size:11.5px;color:#98a0b3;margin-top:5px;line-height:1.5}",
    ".c5r-empty span b{display:inline;font-size:inherit;color:#dfe4ee}",

    /* 환산 · 보스컷 (c5_spec.js) */
    ".c5r-spec{margin:8px 0 2px;padding:10px 11px;border-radius:12px;background:linear-gradient(180deg,rgba(239,68,68,.09),rgba(19,19,19,.94) 68%);border:1px solid rgba(239,68,68,.26)}",
    /* v267 — 환산 수치 줄: 내부 박스 배경·테두리 없이 바깥 카드와 동일하게(전역 .sh 배경 #141414·padding 10px 12px 덮어씀) */
    ".c5r-spec .sh{display:flex;align-items:flex-end;gap:12px;flex-wrap:wrap;background:transparent;border:0;padding:0;border-radius:0;cursor:default}",
    ".c5r-spec .sn{display:block;width:auto;height:auto;min-width:0;padding:0;border:0;border-radius:0;background:none;box-shadow:none;text-align:left;color:inherit;line-height:1;font-variant-numeric:tabular-nums;font-family:inherit;font-variant-numeric:tabular-nums}",
    ".c5r-spec .sn b{font-size:22px;color:#ffd0d0;letter-spacing:-.02em}",
    ".c5r-spec .sn span{display:block;font-size:9.5px;color:#a5adbf;margin-top:4px;letter-spacing:.04em;font-family:Pretendard,system-ui,sans-serif}",
    ".c5r-spec .sn.dim b{font-size:16px;color:#e2e8f0}",
    ".c5r-spec .tag{margin-left:auto;font-size:9.5px;color:#fda4af;padding:2px 6px;border-radius:5px;background:rgba(239,68,68,.12);border:1px solid rgba(239,68,68,.3);white-space:nowrap}",
    ".c5r-spec .psw{display:flex;gap:6px;flex-wrap:nowrap;align-items:center;margin-top:9px;min-width:0}",
    ".c5r-spec .psw .lb{flex:none;font-size:9.5px;color:#6b7385;margin-right:1px}",
    ".c5r-ps.on{color:#fecaca;background:rgba(239,68,68,.14);border:1px solid rgba(239,68,68,.55)}",
    /* v267 — 장비 프리셋: [내실|헥사스탯|가호|무보] 탭과 같은 알약식 캡슐 세그먼트 바(30px · 390px 한 줄) · 활성은 다크 검빨 틴트 */
    ".c5r-psseg{flex:1 1 auto;display:flex;align-items:center;gap:2px;height:30px;padding:2px;box-sizing:border-box;border-radius:999px;background:#171719;border:1px solid #2b2b30;min-width:0}",
    ".c5r-ps{flex:1 1 0;min-width:0;appearance:none;-webkit-appearance:none;font:inherit;font-size:10.5px;font-weight:800;line-height:1;display:flex;align-items:center;justify-content:center;height:24px;min-height:0;padding:0 4px;border-radius:999px;color:#9ea6b8;background:transparent;border:1px solid transparent;cursor:pointer;white-space:nowrap}",
    "#app .c5r-ps{height:24px!important;min-height:0!important;padding:0 4px!important}",
    ".c5r-ps.off{opacity:.42}",
    ".c5r-ps:active{transform:scale(.97)}",
    ".c5r-spec .fn{font-size:9.5px;color:#6b7385;line-height:1.5;margin-top:8px}",
    ".c5r-spec .fn b{color:#dfe4ee;font-weight:700}",
    ".c5r-spec .fn.basis{margin-top:6px;padding-top:6px;border-top:1px dashed #2f2f2f;color:#7d8496}",
    ".c5r-spec.err{border-color:rgba(239,68,68,.4);background:rgba(239,68,68,.06)}",
    ".c5r-rty{appearance:none;-webkit-appearance:none;font:inherit;font-size:10px;font-weight:700;padding:5px 8px;margin-left:8px;border-radius:7px;color:#ffd7d7;background:rgba(239,68,68,.16);border:1px solid rgba(239,68,68,.36);cursor:pointer}",
    ".c5r-cut{display:inline-flex;align-items:center;gap:3px;font-size:9.5px;font-weight:800;font-variant-numeric:tabular-nums;padding:2px 5px;border-radius:5px;white-space:nowrap;letter-spacing:-.01em}",
    ".c5r-cut.ok{color:#86efac;background:rgba(34,197,94,.13);border:1px solid rgba(34,197,94,.34)}",
    ".c5r-cut.mid{color:#ffd7a8;background:rgba(234,179,8,.13);border:1px solid rgba(234,179,8,.32)}",
    ".c5r-cut.no{color:#9aa2b4;background:#171717;border:1px solid #2f2f2f}",
    ".c5r-cut.party{color:#c7d2fe;background:rgba(99,102,241,.14);border:1px solid rgba(99,102,241,.34)}",
    ".c5r-est{display:inline-block;font-style:normal;font-size:8px;font-weight:800;color:#a7aebf;",
    "border:1px solid #383838;border-radius:4px;padding:0 3px;margin-left:3px;vertical-align:1px}",
    ".c5r .bchip em.pct{font-style:normal;font-size:9px;font-weight:800;color:#86efac;margin-left:1px}",
    ".c5r .bchip em.pct.mid{color:#ffd7a8}",
    ".c5r .bchip em.pct.no{color:#7b8294}",
    ".c5r-cutrow{display:grid;grid-template-columns:28px minmax(0,1fr) auto;gap:9px;align-items:center;padding:7px 0;border-top:1px solid rgba(255,255,255,.05)}",
    ".c5r-cutrow:first-of-type{border-top:0}",
    ".c5r-cutrow .c5r-u b{color:#dfe4ee}",

    /* v256 — ⭐ 스타포스 계산기 (원본 starforce-calc UI·기능 전체 이식 + 390px 컴팩트 · 검빨 다크) */
    ".c5sf-sec{margin:0 0 10px}",
    ".c5sf-acc{margin:0!important;border:1px solid #292929!important;background:#121212!important;border-radius:12px!important}",
    ".c5sf-acc>summary{padding:10px 12px!important}",
    ".c5sf-ico{font-size:12px;line-height:1;flex:none}",
    ".c5sf-sub{font-size:10px;font-weight:700;color:#9aa2b4;margin-left:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;flex:1 1 auto}",
    ".c5sf-b{padding:2px 10px 3px!important;display:flex;flex-direction:column;gap:7px;min-width:0}",
    ".c5sf-card{background:#161616;border:1px solid #292929;border-radius:10px;padding:8px 9px;min-width:0}",
    ".c5sf-sh{display:flex;align-items:center;gap:6px;margin-bottom:6px;min-width:0}",
    ".c5sf-sh>b{font-size:11px;font-weight:800;color:#f3f5fa;letter-spacing:-.01em;white-space:nowrap}",
    ".c5sf-pill{margin-left:auto;flex:none;font-size:8.5px;font-weight:800;padding:2px 6px;border-radius:999px;border:1px solid #333;background:#1b1b1b;color:#8b93a6;white-space:nowrap}",
    ".c5sf-pill.on{color:#fecaca;border-color:rgba(239,68,68,.45);background:rgba(239,68,68,.12)}",
    ".c5sf-prow2{display:flex;align-items:center;gap:6px;margin-bottom:6px;min-width:0}",
    ".c5sf-dk{display:inline-flex;align-items:center;gap:4px;font-size:9.5px;font-weight:700;color:#fda4af;white-space:nowrap;flex:none}",
    ".c5sf-dk input{width:14px;height:14px;accent-color:#ef4444;margin:0}",
    ".c5sf-selitem{flex:1 1 auto;min-width:0;font-size:9.5px;font-weight:700;color:#aeb6c8;text-align:right;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".c5sf-mini{flex:none;background:#1b1216;border:1px solid rgba(239,68,68,.42);color:#ffd0d0;border-radius:8px;padding:4px 8px;font-size:9.5px;font-weight:800;cursor:pointer;font-family:inherit;min-height:28px}",
    ".c5sf-presets{display:flex;flex-direction:column;gap:5px;min-width:0}",
    ".c5sf .preset-row{display:flex;align-items:flex-start;gap:5px;min-width:0}",
    ".c5sf .lv-tag{flex:none;min-width:42px;text-align:center;font-size:8.5px;font-weight:800;color:#fda4af;background:rgba(239,68,68,.1);border:1px solid rgba(239,68,68,.28);border-radius:6px;padding:4px 3px;white-space:nowrap}",
    ".c5sf .preset-btns{display:flex;flex-wrap:wrap;gap:4px;flex:1 1 auto;min-width:0}",
    ".c5sf .p-btn{display:inline-flex;align-items:center;gap:3px;background:#1a1a1a;border:1px solid #2c2c2c;color:#e6e9f1;border-radius:7px;padding:2px 5px;font-size:9px;font-weight:700;cursor:pointer;font-family:inherit;min-height:26px;white-space:nowrap}",
    ".c5sf .p-btn img{width:17px;height:17px;object-fit:contain;image-rendering:pixelated;flex:none}",
    ".c5sf .p-btn .p-nm{line-height:1.1}",
    ".c5sf .p-btn.on{background:rgba(239,68,68,.2);border-color:#ef4444;color:#fff;box-shadow:0 0 0 1px rgba(239,68,68,.35)}",
    ".c5sf .p-price{font-size:8px;font-weight:800;color:#fda4af}",
    ".c5sf .p-price.dk{color:#cbd5e1}",
    ".c5sf-lab{font-size:9px;font-weight:700;color:#8b93a6;margin:5px 0 4px;white-space:nowrap}",
    ".c5sf-lab i{font-style:normal;color:#6e7688;font-weight:600}",
    ".c5sf .btn-group{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px}",
    ".c5sf .btn-group.two{grid-template-columns:repeat(2,minmax(0,1fr))}",
    ".c5sf .opt-btn{background:#1a1a1a;border:1px solid #2e2e2e;color:#98a0b3;border-radius:8px;padding:5px 2px;font-size:10px;font-weight:700;cursor:pointer;text-align:center;font-family:inherit;min-height:30px;white-space:nowrap;min-width:0}",
    ".c5sf .opt-btn.on{background:rgba(239,68,68,.14);border:1px solid #ef4444;color:#fecaca;box-shadow:0 0 0 1px rgba(239,68,68,.18),0 0 10px -4px rgba(239,68,68,.45)}",
    ".c5sf .opt-btn:not(.on){background:#171719;border:1px solid #2b2b30;color:#9ea6b8}",
    ".c5sf .sf-row{display:flex;align-items:center;gap:6px;padding:6px 0;border-bottom:1px solid rgba(255,255,255,.06);min-width:0}",
    ".c5sf .sf-row:last-child{border-bottom:0;padding-bottom:0}",
    ".c5sf .sf-row:first-child{padding-top:0}",
    ".c5sf .sf-k{width:54px;flex:none;font-size:10px;font-weight:800;color:#aeb6c8;white-space:nowrap}",
    ".c5sf .sf-box{display:inline-flex;gap:3px;border:1px solid #2e2e2e;border-radius:8px;padding:2px;background:#111}",
    ".c5sf .sf-grid-4{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:3px;border:1px solid #2e2e2e;border-radius:8px;padding:2px;background:#111;flex:1;min-width:0}",
    ".c5sf .sf-chip{background:transparent;border:1px solid transparent;color:#7e8799;border-radius:6px;padding:4px 7px;font-size:9.5px;font-weight:800;cursor:pointer;text-align:center;font-family:inherit;white-space:nowrap;min-height:26px;min-width:0}",
    ".c5sf .sf-chip.on{background:rgba(239,68,68,.14);border:1px solid #ef4444;color:#fecaca;box-shadow:0 0 0 1px rgba(239,68,68,.18),0 0 10px -4px rgba(239,68,68,.45)}",
    ".c5sf .sf-chip.restore.on{background:rgba(239,68,68,.14);border:1px solid #ef4444;color:#fecaca;box-shadow:0 0 0 1px rgba(239,68,68,.18),0 0 10px -4px rgba(239,68,68,.45)}",
    ".c5sf .sf-chip:not(.on){background:#171719;border:1px solid #2b2b30;color:#9ea6b8}",
    ".c5sf .sf-chip:disabled{opacity:.85;cursor:default}",
    ".c5sf .sf-switch{position:relative;display:inline-block;width:38px;height:22px;flex:none}",
    ".c5sf .sf-switch input{opacity:0;width:0;height:0;position:absolute}",
    ".c5sf .sf-slider{position:absolute;cursor:pointer;inset:0;background:#242424;border:1px solid #333;transition:.15s;border-radius:999px}",
    ".c5sf .sf-slider:before{position:absolute;content:\"\";height:16px;width:16px;left:2px;top:2px;background:#e5e7eb;transition:.15s;border-radius:50%}",
    ".c5sf .sf-switch input:checked+.sf-slider{background:#ef4444;border-color:transparent}",
    ".c5sf .sf-switch input:checked+.sf-slider:before{transform:translateX(16px);background:#fff}",
    ".c5sf-optd{font-size:9.5px;font-weight:700;color:#8b93a6;white-space:nowrap}",
    ".c5sf-res{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;min-width:0}",
    ".c5sf-cell{background:#161616;border:1px solid #2a2a2a;border-radius:9px;padding:6px 8px;min-width:0}",
    ".c5sf-cell em{display:block;font-style:normal;font-size:8.5px;font-weight:700;color:#8b93a6;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".c5sf-cell b{display:block;font-size:12px;font-weight:800;color:#ffe4e4;margin-top:1px;line-height:1.25;white-space:nowrap;font-variant-numeric:tabular-nums}",
    ".c5sf-cell.sm b{font-size:9.5px;font-weight:700;color:#dfe4ee;line-height:1.4;white-space:normal}",
    ".c5sf-cell.span2{grid-column:span 2}",
    ".c5sf-cell.dk{background:rgba(239,68,68,.06);border-color:rgba(239,68,68,.22)}",
    ".c5sf-cell.dk b{color:#fecaca;font-size:11.5px}",
    ".c5sf-dkrow{grid-column:1/-1;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px;min-width:0}",
    ".c5sf-dkrow[hidden]{display:none}",
    ".c5sf-cell b{font-size:11.5px}",
    ".c5sf-cell[hidden]{display:none}",
    ".c5sf-ran{padding:7px 8px}",
    ".c5sf-rrow{display:flex;align-items:center;gap:5px;min-width:0}",
    ".c5sf-rl{font-size:9.5px;font-weight:700;color:#8b93a6;white-space:nowrap;flex:none}",
    ".c5sf-sel2{flex:1 1 0;min-width:0;height:30px;background:#111;color:#f3f5fa;border:1px solid #2e2e2e;border-radius:7px;padding:0 4px;font-size:11px;font-weight:800;font-family:inherit}",
    ".c5sf-arw{font-size:10px;color:#fda4af;flex:none}",
    ".c5sf-segwrap{display:flex;justify-content:center;margin-top:6px}",
    ".c5sf-seg{display:inline-flex;background:#111;border:1px solid #2e2e2e;border-radius:8px;padding:2px;gap:2px}",
    /* v263 — 스타포스 컴팩트 + 캡슐 세그먼트(누적/단계별 · MVP 등급) + 추가 혜택 4열 1줄 + 칩 단일 박스 */
    ".c5sf-card{padding:8px 10px}",
    ".c5sf-b{gap:8px}",
    ".c5sf-evcard .c5sf-lab{margin:4px 0 4px}",
    ".c5sf-capseg{display:flex;align-items:center;background:#111;border:1px solid #2c2c2c;border-radius:999px;padding:2px;gap:2px;box-sizing:border-box;min-width:0}",
    ".c5sf-capseg>button{flex:1 1 0;min-width:0;appearance:none;background:transparent;border:0;color:#b6bdcc;border-radius:999px;padding:0 8px;height:28px;min-height:0;font-family:inherit;font-size:11px;font-weight:800;line-height:1;display:inline-flex;align-items:center;justify-content:center;white-space:nowrap;cursor:pointer}",
    ".c5sf-capseg>button.on{background:linear-gradient(180deg,#ef4444,#c81e1e);color:#fff}",
    "#app .c5sf-capseg>button{min-height:0!important;height:28px!important;padding:0 8px!important;font-size:11px!important}",
    ".c5sf-capseg.mvp>button{height:28px;font-size:11px;font-weight:800;padding:0 4px;color:#b6bdcc}",
    "#app #calc-sf .c5sf-capseg>button.c5sf-tb{min-height:0!important;height:28px!important;padding:0 8px!important;font-size:11px!important;border-radius:999px!important;line-height:1!important}",
    "#app #calc-sf .c5sf-capseg>button.c5sf-tb.on{background:linear-gradient(180deg,#ef4444,#c81e1e)!important;color:#fff!important}",
    "#app #calc-sf .c5sf-capseg>button.c5sf-mvpbtn{min-height:0!important;height:28px!important;padding:0 4px!important;font-size:11px!important;border-radius:999px!important;line-height:1!important}",
    "#app #calc-sf .c5sf-capseg>button.c5sf-mvpbtn.on{background:linear-gradient(180deg,#ef4444,#c81e1e)!important;color:#fff!important}",

    ".c5sf-capseg.mvp>button.on{background:linear-gradient(180deg,#ef4444,#c81e1e);color:#fff}",
    ".c5sf-ev4{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;min-width:0}",
    ".c5sf-ev{background:#171719;border:1px solid #2b2b30;color:#9ea6b8;border-radius:8px;padding:0 2px;height:28px;min-height:28px;font-size:10.5px;font-weight:800;line-height:1;font-family:inherit;cursor:pointer;text-align:center;white-space:nowrap;min-width:0;overflow:hidden}",
    ".c5sf-ev.on{background:rgba(239,68,68,.14);border:1px solid #ef4444;color:#fecaca;box-shadow:0 0 0 1px rgba(239,68,68,.18),0 0 10px -4px rgba(239,68,68,.45)}",
    "#app .c5sf-ev{min-height:28px!important;height:28px!important;padding:0 2px!important}",
    ".c5sf .sf-row{padding:5px 0;gap:4px;min-height:28px}",
    ".c5sf .sf-k{width:52px;font-size:10px}",
    ".c5sf .sf-box{display:flex;gap:4px;flex:1;min-width:0;border:0;padding:0;background:transparent;border-radius:0}",
    ".c5sf .sf-grid-4{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:3px;flex:1;min-width:0;border:0;padding:0;background:transparent;border-radius:0}",
    ".c5sf .sf-rowchips{display:flex;gap:4px;flex:1;min-width:0}",
    ".c5sf .sf-rowchips.rs8{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:3px}",
    ".c5sf .sf-chip{background:#171719;border:1px solid #2b2b30;color:#9ea6b8;border-radius:7px;padding:0 6px;height:28px;min-height:28px;font-size:11px;font-weight:800;line-height:1;cursor:pointer;text-align:center;font-family:inherit;white-space:nowrap;min-width:0}",
    ".c5sf .sf-chip.on{background:rgba(239,68,68,.14);border:1px solid #ef4444;color:#fecaca;box-shadow:0 0 0 1px rgba(239,68,68,.18),0 0 10px -4px rgba(239,68,68,.45)}",
    ".c5sf .sf-chip.restore.on{background:rgba(239,68,68,.14);border:1px solid #ef4444;color:#fecaca;box-shadow:0 0 0 1px rgba(239,68,68,.18),0 0 10px -4px rgba(239,68,68,.45)}",
    ".c5sf .sf-chip:not(.on){background:#171719;border:1px solid #2b2b30;color:#9ea6b8}",
    ".c5sf .sf-chip:disabled{opacity:.85;cursor:default}",
    ".c5sf .sf-chip.prot{opacity:.32;pointer-events:none}",
    "#app .c5sf .sf-chip{min-height:28px!important;height:28px!important;padding:0 6px!important}",
    ".c5sf .sf-row:last-child{min-height:26px}",
    ".c5sf .sf-row:last-child .sf-switch{width:34px;height:20px}",
    ".c5sf-res{gap:5px}",
    ".c5sf-cell{padding:7px 9px}",
    ".c5sf-cell em{font-size:10px}",
    ".c5sf-cell b{display:block;font-size:14px;font-weight:800;color:#ffe4e4;margin-top:1px;line-height:1.22;white-space:nowrap;font-variant-numeric:tabular-nums;overflow:hidden;text-overflow:ellipsis}",
    ".c5sf-cell.sm b{font-size:10px}",
    ".c5sf-cell.dk b{font-size:13px}",
    ".c5sf-ran{padding:7px 10px}",
    ".c5sf-rrow{min-height:30px}",
    ".c5sf-segrow{display:flex;justify-content:center;margin:0 0 2px}",
    ".c5sf-ctrl2{gap:6px;padding:7px 10px}",

    ".c5sf-tb{background:transparent;border:0;color:#8b93a6;border-radius:6px;padding:4px 12px;font-size:10px;font-weight:800;cursor:pointer;font-family:inherit;white-space:nowrap;min-height:26px}",
    ".c5sf-tb.on{background:#ef4444;color:#fff}",
    ".c5sf-ctrl{display:flex;flex-direction:column;gap:5px;background:#151515;border:1px solid #292929;border-radius:10px;padding:7px 8px;min-width:0}",
    ".c5sf-cl{display:flex;align-items:center;gap:4px;flex-wrap:nowrap;min-width:0;font-size:9.5px;font-weight:700;color:#98a0b3}",
    ".c5sf-miniseg{display:inline-flex;background:#111;border:1px solid #2e2e2e;border-radius:7px;padding:2px;gap:2px;flex:none}",
    ".c5sf-miniseg button{background:transparent;border:0;color:#8b93a6;padding:3px 8px;border-radius:5px;font-size:9.5px;font-weight:800;cursor:pointer;font-family:inherit;min-height:24px}",
    ".c5sf-miniseg button.on{background:#ef4444;color:#fff}",
    ".c5sf-lb{color:#8b93a6;white-space:nowrap;flex:none}",
    ".c5sf-num{width:48px;min-width:0;height:28px;background:#111;color:#f3f5fa;border:1px solid #2e2e2e;border-radius:7px;padding:0 5px;font-size:11px;font-weight:800;text-align:right;font-family:inherit;flex:none}",
    ".c5sf-cl .c5sf-mini{margin-left:auto}",
    ".c5sf-det{margin:0!important;border:1px solid #292929!important;background:#131313!important;border-radius:10px!important}",
    ".c5sf-det>summary{padding:8px 10px!important}",
    ".c5sf-dsub{font-size:9px;font-weight:700;color:#8b93a6!important;min-width:0;flex:1 1 auto;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".c5sf-db{padding:0 6px 6px!important;overflow-x:hidden}",
    ".c5sf-tw{max-height:274px;overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch;border:1px solid #262626;border-radius:8px;background:#111}",
    ".c5sf-tbl{width:100%;table-layout:fixed;border-collapse:collapse;font-variant-numeric:tabular-nums}",
    ".c5sf-tbl col.c-c{width:17%}",
    ".c5sf-tbl col.c-p{width:34%}",
    ".c5sf-tbl col.c-b{width:13%}",
    ".c5sf-tbl col.c-e{width:19%}",
    ".c5sf-tbl col.c-c2{width:17%}",
    ".c5sf-tbl thead th{position:sticky;top:0;z-index:2;background:#181818;font-size:8px;font-weight:800;color:#8b93a6;padding:0 1px;height:24px;line-height:24px;text-align:right;border-bottom:1px solid #2a2a2a;white-space:nowrap}",
    ".c5sf-tbl thead th:first-child{text-align:left;padding-left:4px}",
    ".c5sf-tbl tbody td{font-size:8.8px;font-weight:700;color:#dfe4ee;padding:0 1px;height:25px;line-height:25px;text-align:right;border-bottom:1px solid rgba(255,255,255,.05);white-space:nowrap}",
    ".c5sf-tbl tbody td.c{text-align:left;padding-left:4px;color:#cbd2e0}",
    ".c5sf-tbl tbody td.p{font-size:8.2px;color:#9aa2b4;letter-spacing:-.02em}",
    ".c5sf-tbl tbody td.p .ok{color:#86efac}",
    ".c5sf-tbl tbody td.p .hold{color:#cbd2e0}",
    ".c5sf-tbl tbody td.p .bad{color:#fca5a5}",
    ".c5sf-tbl tbody tr.on td{background:rgba(239,68,68,.07)}",
    ".c5sf-tbl tbody tr.cur td{background:rgba(239,68,68,.18);color:#fff}",
    ".c5sf-tbl tbody tr.cur td.c{color:#fecdd3}",
    ".c5sf-tbl tbody tr:last-child td{border-bottom:0}",
    ".c5sf-tbl i.c5sf-pb,.c5sf-tbl i.c5sf-rs{font-style:normal;font-size:6.5px;font-weight:800;margin-left:1px;padding:0 1px;border-radius:2px;vertical-align:1px}",
    ".c5sf-tbl i.c5sf-pb{color:#fde68a;background:rgba(250,204,21,.16)}",
    ".c5sf-tbl i.c5sf-rs{color:#fca5a5;background:rgba(239,68,68,.18)}",
    ".c5sf-tnote{font-size:8.5px;color:#7b8496;line-height:1.4;margin-top:4px}",
    ".c5sf-note{font-size:8.5px;color:#7b8496;line-height:1.5;margin-top:0;overflow-wrap:anywhere}",
    ".c5sf-reclist{display:flex;flex-direction:column;gap:4px}",
    ".c5sf .rec-item{display:flex;align-items:center;justify-content:space-between;gap:6px;background:#171717;border:1px solid #2a2a2a;border-radius:8px;padding:5px 7px;cursor:pointer;text-align:left;color:#eef1f7;width:100%;font-family:inherit;min-width:0}",
    ".c5sf .rec-left{display:flex;align-items:center;gap:5px;min-width:0;flex:1 1 auto}",
    ".c5sf .rec-rank{width:18px;height:18px;border-radius:5px;flex:none;display:inline-flex;align-items:center;justify-content:center;font-size:9px;font-weight:800;background:#2a2a2a;color:#fda4af}",
    ".c5sf .rec-rank.top{background:rgba(239,68,68,.25);color:#fecdd3}",
    ".c5sf .rec-item img{width:22px;height:22px;object-fit:contain;image-rendering:pixelated;flex:none}",
    ".c5sf .rec-mid{display:flex;flex-direction:column;min-width:0}",
    ".c5sf .rec-nm{font-size:10px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".c5sf .rec-nm i{font-style:normal;color:#fda4af}",
    ".c5sf .rec-sub{font-size:8.5px;color:#8b93a6;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".c5sf .rec-r{text-align:right;flex:none;white-space:nowrap;display:flex;flex-direction:column}",
    ".c5sf .rec-eff{font-size:10px;font-weight:800;color:#fda4af}",
    ".c5sf .rec-g{font-size:8.5px;color:#8b93a6}",
    /* v256 — 모바일 #app button{min-height:44px} 전역 규칙보다 우선해 스타포스 버튼을 컴팩트하게(1줄 높이 28~30px) */
    "#app #calc-sf .c5sf-mini{min-height:28px!important;height:28px!important;padding:0 8px!important;display:inline-flex;align-items:center}",
    "#app #calc-sf .c5sf-miniseg button{min-height:24px!important;height:24px!important;padding:0 8px!important;line-height:1!important}",
    "#app #calc-sf .c5sf-tb{min-height:26px!important;height:26px!important;padding:0 12px!important}",
    "#app #calc-sf .c5sf .p-btn{min-height:26px!important;height:26px!important;padding:0 5px!important}",
    "#app #calc-sf .c5sf .opt-btn{min-height:30px!important;height:30px!important;padding:0 2px!important}",
    "#app #calc-sf .c5sf .sf-chip{min-height:26px!important;height:26px!important;padding:0 7px!important}",
    "#app #calc-sf .rec-item{min-height:40px!important;padding:4px 7px!important}",
    /* v256 — 계산기 탭 390px 컴팩트(챌섭 티어 · 해방 일정) — 기능·데이터 그대로, 여백·폰트·아이콘만 압축 */
    "#c5tier-acc .c5c-note,#c5lib-acc .c5c-note,#c5tier-acc .c5r-note,#c5lib-acc .c5r-note{font-size:9.5px!important;line-height:1.42!important;margin-top:4px!important}",
    "#c5tier-acc .c5c-row{flex-wrap:nowrap!important;gap:4px!important;margin:2px 0 4px!important}",
    "#c5tier-acc .c5c-row .c5c-f{font-size:10px!important;flex:none;white-space:nowrap}",
    "#c5tier-acc .c5c-row button{flex:1 1 0;min-width:0;padding:4px 1px!important;font-size:8.8px!important;letter-spacing:-.03em;height:30px!important;min-height:30px!important;line-height:1.15!important;white-space:nowrap;border-radius:7px!important}",
    "#c5tier-acc .c5r-mount,#c5lib-acc .c5r-mount{padding:8px!important}",
    "#c5tier-acc .c5cw-sec{padding:8px 8px!important;margin:7px 0 0!important}",
    "#c5tier-acc .c5cw-res{margin-left:0!important;margin-right:0!important}",
    "#c5tier-acc .c5cw-res{padding:9px 8px!important;margin-top:7px!important}",
    "#c5tier-acc .c5cw-lvwrap{margin-bottom:7px!important;gap:8px!important}",
    "#c5tier-acc .c5cw-bgrid{gap:5px 4px!important}",
    "#c5tier-acc .c5cw-btile{padding:2px 1px 3px!important;gap:1px!important}",
    "#c5tier-acc .c5cw-bimg{max-width:32px!important;border-radius:5px!important}",
    "#c5tier-acc .c5cw-chk{font-size:15px!important}",
    "#c5tier-acc .c5cw-tgrid{gap:4px!important}",
    "#c5tier-acc .c5cw-tcell{padding:3px 2px!important}",
    "#c5lib-acc .c5lib-sec{padding:8px 8px!important;margin-top:7px!important}",
    "#c5lib-acc .c5r-kvr,#c5lib-acc .c5c-kv{padding:4px 6px!important}",
    "#c5lib-acc .c5c-grid{gap:4px!important;margin-top:4px!important}",
    "#c5lib-acc .c5lib-bgrid{gap:5px 5px!important}",
    "#c5lib-acc .c5lib-card{padding:2px 2px 4px!important;gap:2px!important}",
    "#c5lib-acc .c5cw-bimg{max-width:32px!important}",
    "#c5lib-acc .c5lq-grid{margin-top:3px!important;gap:4px!important}",
    "#c5lib-acc .c5c-tbl td{padding:2px 3px!important;font-size:11px!important}",
    "#c5lib-acc .c5c-tbl th{padding:2px 3px!important;font-size:10.5px!important}",
    "#c5lib-acc .c5c-scroll{max-height:230px!important}",
    "#c5lib-acc .c5r-row{padding:5px 0!important}",
    "#c5lib-acc .c5c-out{padding:7px 8px!important;margin:5px 0 2px!important}",
    ".c5i-skip>summary::after{content:\"\";margin-left:auto;width:16px;height:16px;flex:none;background:center/16px 16px no-repeat url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='%239aa3b8' stroke-width='2.1' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M3.5 6l4.5 4.5L12.5 6'/%3E%3C/svg%3E\");transition:transform .18s ease}",
    ".c5i-skip[open]>summary::after{transform:rotate(180deg)}",
    /* v257 — 공용 다크 검빨 커스텀 셀렉트(C5DD) + 잠재능력 계산기 */
    ".c5dd{position:relative;display:block;min-width:0;flex:1 1 auto;background:transparent;border:0;padding:0;box-sizing:border-box;overflow:visible}",
    ".c5dd.c5e-unit,.c5dd.c5sf-sel2{background:transparent!important;border:0!important;padding:0!important;height:auto!important;min-height:0!important}",
    "#app .c5dd-btn.c5sf-sel2{height:30px!important;min-height:30px!important}",
    ".c5dd-btn{width:100%;min-width:0;display:flex;align-items:center;justify-content:space-between;gap:4px;background:#141416;border:1px solid #2e2e34;color:#f3f5fa;border-radius:8px;padding:0 8px;height:32px;font-family:inherit;font-size:11px;font-weight:800;cursor:pointer;text-align:left}",
    ".c5dd-btn:focus-visible{outline:2px solid rgba(239,68,68,.55);outline-offset:1px}",
    ".c5dd-lbl{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    /* v267 — 셀렉트 화살표: 무테 둥근 코랄 쉐브론 SVG · 열림(.c5dd.open) 시 180° 회전 */
    ".c5dd-ar{flex:none;width:14px;height:14px;font-size:0;line-height:0;color:transparent;background:center/14px 14px no-repeat url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='%23fca5a5' stroke-width='2.1' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M3.5 6l4.5 4.5L12.5 6'/%3E%3C/svg%3E\");transition:transform .18s ease}",
    ".c5dd.open .c5dd-ar{transform:rotate(180deg)}",
    ".c5dd.open .c5dd-btn{border-color:#ef4444;box-shadow:0 0 0 1px rgba(239,68,68,.18)}",
    ".c5dd-pop{position:absolute;z-index:80;top:calc(100% + 4px);left:0;min-width:100%;max-width:min(92vw,340px);max-height:236px;overflow-y:auto;-webkit-overflow-scrolling:touch;background:#151518;border:1px solid #4a2428;border-radius:10px;box-shadow:0 12px 32px rgba(0,0,0,.72);padding:5px;display:grid;grid-template-columns:repeat(auto-fill,minmax(58px,1fr));gap:4px}",
    ".c5dd-pop[hidden]{display:none}",
    ".c5dd-pop.grid{grid-template-columns:repeat(6,minmax(0,1fr));left:0;right:auto;min-width:172px}",
    ".c5dd-pop.list{grid-template-columns:1fr;min-width:150px}",
    ".c5dd-opt{background:#171719;border:1px solid #2b2b30;color:#9ea6b8;border-radius:7px;padding:5px 6px;font-family:inherit;font-size:10.5px;font-weight:800;cursor:pointer;text-align:center;white-space:nowrap;min-height:28px;line-height:1.15}",
    ".c5dd-pop.list .c5dd-opt{text-align:left;white-space:normal;min-height:30px;padding:6px 8px}",
    ".c5dd-opt.on{background:rgba(239,68,68,.14);border:1px solid #ef4444;color:#fecaca;box-shadow:0 0 0 1px rgba(239,68,68,.18),0 0 10px -4px rgba(239,68,68,.45)}",
    ".c5sf-rrow .c5dd{flex:1 1 0;min-width:0}",
    ".c5sf-rrow .c5dd-btn{height:30px;border-radius:7px;font-size:11px;padding:0 6px}",
    ".c5sf-rrow .c5dd-pop.grid{grid-template-columns:repeat(5,minmax(0,1fr));min-width:168px;max-width:230px}",
    "#app .c5dd-btn{min-height:32px!important;height:32px!important;padding:0 8px!important}",
    "#app .c5sf-rrow .c5dd-btn{min-height:30px!important;height:30px!important}",
    "#app .c5dd-opt{min-height:28px!important;height:auto!important;padding:5px 6px!important}",
    "/* 🎲 잠재능력 계산기 */",
    ".c5pot-b{padding:2px 10px 10px!important;display:flex;flex-direction:column;gap:7px;min-width:0}",
    ".c5pot-card{background:#161616;border:1px solid #292929;border-radius:10px;padding:8px 9px;min-width:0;display:flex;flex-direction:column;gap:6px}",
    ".c5pot-grid2{display:grid;grid-template-columns:1.2fr .8fr;gap:6px;min-width:0}",
    ".c5pot-f{display:flex;flex-direction:column;gap:3px;min-width:0;font-size:9px;font-weight:700;color:#8b93a6}",
    ".c5pot-f>span{white-space:nowrap}",
    ".c5pot-in{width:100%;box-sizing:border-box;height:32px;background:#141416;border:1px solid #2e2e34;border-radius:8px;color:#f3f5fa;font-family:inherit;font-size:11px;font-weight:800;padding:0 8px;text-align:left}",
    ".c5pot-lab{font-size:10px;font-weight:800;color:#dfe4ee;margin-top:1px}",
    ".c5pot-lab i{font-style:normal;font-size:8.5px;font-weight:600;color:#7b8496;margin-left:3px}",
    /* v267 — 재설정 수단 8종: 1열(한 줄에 하나) · 컴팩트 32px · 390px에서 이름 말줄임 없이 전부 표시 */
    ".c5pot-rows{display:grid;grid-template-columns:1fr;gap:4px}",
    ".c5pot-opt{background:#171719;border:1px solid #2b2b30;color:#9ea6b8;border-radius:8px;padding:6px 4px;font-family:inherit;font-size:10px;font-weight:800;cursor:pointer;text-align:center;min-height:30px;white-space:nowrap}",
    ".c5pot-opt.on{background:rgba(239,68,68,.14);border:1px solid #ef4444;color:#fecaca;box-shadow:0 0 0 1px rgba(239,68,68,.18),0 0 10px -4px rgba(239,68,68,.45)}",

    /* v263 — 잠재능력 계산기 목표 타입·잠재능력 타입 캡슐 세그먼트 알약 토글(높이 30px) */
    ".c5pot-capseg{display:flex;align-items:center;background:#161616;border:1px solid #2c2c2c;border-radius:999px;padding:2px;gap:2px;box-sizing:border-box;min-width:0}",
    ".c5pot-capseg>button{flex:1 1 0;min-width:0;appearance:none;background:transparent;border:0;color:#b6bdcc;font-family:inherit;font-size:11.5px;font-weight:800;line-height:1;height:28px;min-height:0;border-radius:999px;padding:0 10px;display:inline-flex;align-items:center;justify-content:center;white-space:nowrap;cursor:pointer}",
    ".c5pot-capseg>button.on{background:linear-gradient(180deg,#ef4444,#c81e1e);color:#fff}",
    "#app .c5pot-capseg>button{min-height:0!important;height:28px!important;padding:0 10px!important}",
    ".c5pot-chk{display:flex;align-items:center;gap:6px;background:#171719;border:1px solid #2b2b30;color:#9ea6b8;border-radius:8px;padding:5px 9px;font-size:10.5px;font-weight:700;cursor:pointer;min-height:32px;min-width:0}",
    "#app .c5pot-chk{min-height:32px!important}",
    ".c5pot-chk input{width:14px;height:14px;accent-color:#ef4444;margin:0;flex:none}",
    ".c5pot-chk.on{background:rgba(239,68,68,.14);border:1px solid #ef4444;color:#fecaca}",
    ".c5pot-chk span{min-width:0;overflow:visible;text-overflow:clip;white-space:nowrap}",
    ".c5pot-sw{display:inline-flex;align-items:center;gap:6px;font-size:10px;font-weight:700;color:#9ea6b8;cursor:pointer}",
    ".c5pot-sw input{width:15px;height:15px;accent-color:#ef4444;margin:0}",
    ".c5pot-hd{display:flex;align-items:center;gap:6px;min-width:0}",
    ".c5pot-hd>b{font-size:11px;font-weight:800;color:#f3f5fa;white-space:nowrap}",
    ".c5pot-mini{flex:none;background:#1b1216;border:1px solid rgba(239,68,68,.42);color:#ffd0d0;border-radius:8px;padding:0 8px;height:28px;font-size:9.5px;font-weight:800;cursor:pointer;font-family:inherit;white-space:nowrap}",
    ".c5pot-optrow{display:grid;grid-template-columns:minmax(0,1fr) 66px 26px;gap:4px;align-items:center;min-width:0}",
    ".c5pot-optrow .c5pot-del{background:#1a1a1a;border:1px solid #3a3a40;color:#fca5a5;border-radius:7px;height:30px;font-weight:800;cursor:pointer;font-family:inherit}",
    ".c5pot-opt3{display:flex;flex-direction:column;gap:4px;min-width:0}",
    ".c5pot-setbox{border:1px solid #2c2c32;border-radius:9px;padding:6px;display:flex;flex-direction:column;gap:4px;min-width:0;position:relative}",
    ".c5pot-x{position:absolute;right:-4px;top:-7px;width:20px;height:20px;border-radius:50%;background:#7f1d1d;border:1px solid #ef4444;color:#fff;font-size:10px;font-weight:800;cursor:pointer;line-height:1}",
    ".c5pot-add{width:100%;background:#171719;border:1px solid #3a2a2d;color:#fecaca;border-radius:9px;min-height:32px;font-family:inherit;font-size:10.5px;font-weight:800;cursor:pointer}",
    ".c5pot-add.save{background:rgba(239,68,68,.14);border-color:#ef4444;color:#fecaca}",
    ".c5pot-add.over{background:#171719;border-color:#2b2b30;color:#9ea6b8}",
    ".c5pot-res{display:flex;flex-direction:column;gap:6px;min-width:0}",
    ".c5pot-rc{background:#161616;border:1px solid rgba(239,68,68,.24);border-radius:10px;padding:8px 9px;min-width:0}",
    ".c5pot-rc-h{display:flex;align-items:center;gap:5px;font-size:11px;font-weight:800;color:#fecaca}",
    ".c5pot-rc-note{font-size:9px;font-style:italic;color:#86efac;margin:2px 0 4px}",
    ".c5pot-rc-l{font-size:9px;font-weight:700;color:#8b93a6;margin-top:4px}",
    ".c5pot-rc-v{font-size:13px;font-weight:800;color:#fff;font-variant-numeric:tabular-nums}",
    ".c5pot-rc-v.sm{font-size:11px;color:#fecaca}",
    ".c5pot-bi{display:flex;align-items:center;gap:5px;margin-top:5px;min-width:0}",
    ".c5pot-bi .c5dd{flex:1 1 0}",
    ".c5pot-bi .c5dd-btn{height:30px;font-size:11px}",
    ".c5pot-bi .c5pot-in{flex:1 1 0;text-align:right}",
    ".c5pot-bi .lb{font-size:9px;font-weight:800;color:#8b93a6;flex:none}",
    ".c5pot-bi .sw{flex:none;color:#fda4af;font-size:12px}",
    ".c5pot-mesg{font-size:9px;color:#fda4af;margin-top:2px}",
    ".c5pot-presets{display:flex;flex-wrap:wrap;gap:4px;margin-top:4px}",
    ".c5pot-pchip{background:#171719;border:1px solid #2b2b30;color:#dbe0ea;border-radius:999px;padding:4px 8px;font-family:inherit;font-size:9.5px;font-weight:800;cursor:pointer}",
    ".c5pot-pchip.on{background:rgba(239,68,68,.14);border:1px solid #ef4444;color:#fecaca}",
    ".c5pot-note{font-size:8.5px;color:#7b8496;line-height:1.5}",
    "@media (min-width:720px){",
    ".c5r-board{grid-template-columns:96px minmax(0,1fr)}",
    ".c5r-board .bl{width:96px;height:96px}",
    ".c5r-board .tn{font-size:22px}",
    ".c5r-top6{grid-template-columns:repeat(6,minmax(0,1fr))}",
    ".c5r-kv,.c5r-split,.c5r-sum{grid-template-columns:repeat(4,minmax(0,1fr))}",
    ".c5r-reserved{display:none}",
    "}"
  ].join("");

  var CSS_BO = [
    ".c5bo{display:flex;flex-direction:column;gap:6px;min-width:0}",
    ".c5bo-na{font-size:11px;color:#fda4af;background:rgba(239,68,68,.08);border:1px solid rgba(239,68,68,.25);border-radius:8px;padding:8px 10px;line-height:1.45}",
    ".c5bo-na+ .c5bo-morebar{margin-top:12px}",
    /* v259 서브탭 — 1줄 다크 세그먼트 바(30px) · 마깃안 검빨 활성 필 */
    ".c5bo-tabs{display:flex;align-items:center;gap:2px;height:30px;padding:2px;box-sizing:border-box;border-radius:999px;background:#171719;border:1px solid #2b2b30;min-width:0}",
    ".c5bo-tab{flex:1 1 0;min-width:0;height:24px;min-height:0;display:flex;align-items:center;justify-content:center;border-radius:999px;border:1px solid transparent;background:transparent;color:#9ea6b8;font-family:inherit;font-size:11px;font-weight:800;cursor:pointer;padding:0 4px;line-height:1;white-space:nowrap}",
    ".c5bo-tab.on{background:rgba(239,68,68,.18);border:1px solid #ef4444;color:#fecaca}",
    "#app .c5bo-tab{min-height:0!important;height:24px!important}",
    "#app .c5bo-ck,#app .c5bo-ck input{min-height:0}",
    ".c5bo-pane{display:none;flex-direction:column;gap:6px;min-width:0}",
    ".c5bo-pane.on{display:flex}",
    /* v259 인라인 체크박스 1줄 (테두리 박스 없음) */
    ".c5bo-cks{display:flex;align-items:center;gap:12px;flex-wrap:wrap;min-height:22px}",
    ".c5bo-ck{display:inline-flex;align-items:center;gap:5px;height:22px;min-height:22px;font-size:11.5px;font-weight:700;color:#c7cede;line-height:1;white-space:nowrap;cursor:pointer;margin:0}",
    ".c5bo-ck input{-webkit-appearance:none;appearance:none;width:14px;height:14px;min-width:0;min-height:0;margin:0;padding:0;border-radius:3px;border:1px solid #4b4b55;background:#141416;position:relative;flex:none;cursor:pointer}",
    ".c5bo-ck input:checked{background:#ef4444;border-color:#ef4444}",
    ".c5bo-ck input:checked::after{content:\"\";position:absolute;left:4px;top:1px;width:3px;height:7px;border:solid #fff;border-width:0 2px 2px 0;transform:rotate(42deg)}",
    /* v259 입력 — 390px 3열 초컴팩트 (390px = 3열 × 4행) */
    ".c5bo-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}",
    ".c5bo-f{display:flex;flex-direction:column;gap:2px;min-width:0}",
    /* v267 — 라벨 전용 클래스(.c5bo-fl): 예전 `.c5bo-f>span` 이 셀렉트 래퍼(.c5dd span)에도 걸려 overflow:hidden 으로 팝오버를 잘라먹던 버그 */
    ".c5bo-f>.c5bo-fl{font-size:10px;color:#9aa3b8;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.15}",
    ".c5bo-in,.c5bo-cell{width:100%;min-width:0;box-sizing:border-box;background:#141416;border:1px solid #2e2e34;color:#f3f5fa;border-radius:7px;padding:0 7px;height:27px;font-family:inherit;font-size:11.5px;font-weight:800;text-align:right;font-variant-numeric:tabular-nums}",
    ".c5bo-in:focus,.c5bo-cell:focus{outline:none;border-color:#ef4444;box-shadow:0 0 0 1px rgba(239,68,68,.2)}",
    "#app .c5bo-f .c5dd-btn{height:27px!important;min-height:27px!important;font-size:11px;border-radius:7px;padding:0 7px!important}",
    /* v263 — 섹션 카드(옅은 다크 라운드) · 2열 그리드 · 유지/변경 위계 */
    ".c5bo-secs{display:flex;flex-direction:column;gap:12px;min-width:0}",
    ".c5bo-legend{font-size:9.5px;color:#8b93a6;font-weight:700;line-height:1.2}",
    ".c5bo-tblwrap{display:flex;flex-direction:column;gap:8px;min-width:0;background:rgba(255,255,255,.025);border:1px solid rgba(255,255,255,.07);border-radius:10px;padding:10px 12px}",
    ".c5bo-cap{display:flex;gap:6px;align-items:center}",
    ".c5bo-bdg{flex:none;min-width:0;font-size:10px;font-weight:800;border-radius:5px;padding:2px 6px;white-space:nowrap}",
    ".c5bo-bdg.old{background:rgba(239,68,68,.12);border:1px solid rgba(239,68,68,.4);color:#fda4af}",
    ".c5bo-bdg.new{background:rgba(34,197,94,.1);border:1px solid rgba(34,197,94,.4);color:#86efac}",
    ".c5bo-chint{margin-left:auto;font-size:9.5px;font-weight:700;color:#8b93a6;white-space:nowrap}",
    ".c5bo-tbl{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px 10px;min-width:0}",
    /* v263 유지 행 = 무거운 박스 없이 라벨 + 옅은 회색 숫자만 · 변경 행 = 기존 → 최적 + 증감 배지 */
    /* v267 — 옛 v263 flex 행 규칙 삭제(.c5bo-tr.same .c5bo-arw{display:none} 이 화살표를 지워 최적 pill 이 20px 칸에 들어가던 버그) */
    ".c5bo-th{flex:1 1 auto;min-width:0;font-size:10.5px;font-weight:700;color:#c7cede;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".c5bo-out{flex:0 0 28px;width:28px;height:22px;display:flex;align-items:center;justify-content:center;padding:0 2px;border-radius:6px;background:transparent;border:1px solid transparent;font-size:11px;font-weight:800;color:#eef1f7;font-variant-numeric:tabular-nums;overflow:hidden}",
    ".c5bo-dlt{display:none;flex:none;align-items:center;justify-content:center;font-size:8.5px;font-weight:800;line-height:1;border-radius:999px;padding:2px 4px;background:rgba(239,68,68,.2);border:1px solid rgba(239,68,68,.4);color:#fecaca;font-variant-numeric:tabular-nums;white-space:nowrap}",
    ".c5bo-links{font-size:10.5px;color:#9aa3b8;line-height:1.45}",
    ".c5bo-links b{color:#fecaca}",
    ".c5bo-lnote{font-size:10px;color:#8b93a6;margin-top:2px}",
    ".c5bo-effc{display:flex;align-items:baseline;gap:8px;border:1px solid #4a2428;border-radius:8px;padding:6px 9px;background:#151518;flex-wrap:wrap}",
    ".c5bo-effc span{font-size:10.5px;color:#9aa3b8;font-weight:700}",
    ".c5bo-effc b{font-size:16px;font-weight:800;color:#fecaca;font-variant-numeric:tabular-nums;margin-left:auto}",
    ".c5bo-used{font-style:normal;font-size:9.5px;color:#8b93a6;flex:none}",
    ".c5bo-note{font-size:10px;color:#8b93a6;line-height:1.45}",
    ".c5bo-legend{font-size:10px;color:#8b93a6}",
    ".c5bo-legend .g{color:#86efac;font-weight:800}",
    /* v267 — 헥사스탯: 코어마다 [기존 코어 | 최적 코어] 나란히(레벨 유지 · 옵션 종류만 변경) */
    ".c5bo-hexa{display:flex;flex-direction:column;gap:6px}",
    ".c5bo-hhd{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:6px;padding:0 2px;font-size:9.5px;font-weight:800;color:#8b93a6;line-height:1.2}",
    ".c5bo-hhd .new{color:#fca5a5}",
    ".c5bo-hcore{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:6px;align-items:stretch;border:1px solid #26262b;border-radius:8px;padding:5px 6px 6px;background:#111113}",
    ".c5bo-hcn{grid-column:1 / -1;font-size:10px;color:#fda4af;font-weight:800;line-height:1.2}",
    ".c5bo-hside{display:flex;flex-direction:column;gap:3px;min-width:0;padding:5px 6px;border-radius:6px;background:#161618;border:1px solid rgba(255,255,255,.075)}",
    ".c5bo-hside.new.chg{background:rgba(239,68,68,.10);border-color:rgba(239,68,68,.55)}",
    ".c5bo-hside>em{font-style:normal;font-size:8.5px;font-weight:800;color:#8b93a6;line-height:1.1}",
    ".c5bo-hside.new.chg>em{color:#fca5a5}",
    ".c5bo-hrow{display:flex;align-items:baseline;gap:4px;min-width:0}",
    ".c5bo-hrow span{flex:none;font-size:8.5px;color:#8b93a6;white-space:nowrap}",
    ".c5bo-hrow b{flex:1 1 auto;min-width:0;font-size:10.5px;color:#eef1f7;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".c5bo-hrow b.chg{color:#fca5a5}",
    ".c5bo-hrow i{flex:none;font-style:normal;font-size:9px;color:#8b93a6;font-variant-numeric:tabular-nums}",
    ".c5bo-plan{border:1px solid #26262b;border-radius:7px;background:#111113}",
    ".c5bo-plan>summary{list-style:none;cursor:pointer;display:flex;align-items:center;gap:6px;padding:6px 8px;font-size:10.5px;font-weight:700;color:#9aa3b8}",
    ".c5bo-plan>summary::-webkit-details-marker{display:none}",
    ".c5bo-steps{margin:0;padding:0 10px 7px 24px;font-size:10.5px;color:#c7cede;line-height:1.55}",
    ".c5bo-wopt{display:flex;align-items:center;gap:8px;border:1px solid #232327;border-radius:7px;padding:4px 8px;background:#101012}",
    ".c5bo-wopt span{font-size:10px;color:#9aa3b8;font-weight:700;flex:none}",
    ".c5bo-wopt b{font-size:11px;color:#86efac;font-weight:800;margin-left:auto;text-align:right}",
    /* v261 — 프리셋 캡션 · 링크 최적화 5열 아이콘 그리드(사냥 탭 c5ho 와 같은 c5lk-* 공용 스타일) */
    ".c5bo-pre{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:10px;color:#8b93a6;line-height:1.2}",
    ".c5bo-pre b{color:#fecaca;font-weight:800}",
    ".c5bo-pno{flex:none;font-size:9.5px;font-weight:800;color:#fecaca;background:rgba(239,68,68,.12);border:1px solid rgba(239,68,68,.35);border-radius:999px;padding:1px 6px;line-height:1.3;white-space:nowrap}",
    ".c5lk{display:flex;flex-direction:column;gap:4px;min-width:0;margin-top:2px}",
    ".c5lk-hd{display:flex;align-items:center;gap:6px;min-width:0}",
    ".c5lk-bdg{flex:none;font-size:10px;font-weight:800;border-radius:999px;padding:2px 8px;line-height:1.25;white-space:nowrap}",
    ".c5lk-bdg.old{background:rgba(239,68,68,.18);border:1px solid rgba(239,68,68,.5);color:#fecaca}",
    ".c5lk-bdg.new{background:rgba(34,197,94,.14);border:1px solid rgba(34,197,94,.45);color:#bbf7d0}",
    ".c5lk-pno{flex:none;font-size:9.5px;font-weight:800;color:#fecaca;background:rgba(239,68,68,.12);border:1px solid rgba(239,68,68,.35);border-radius:999px;padding:1px 6px;line-height:1.3;white-space:nowrap}",
    ".c5lk-cnt{margin-left:auto;font-size:9.5px;font-weight:700;color:#8b93a6;white-space:nowrap}",
".c5lk-cnt.same{color:#bbf7d0}",
    ".c5lk-grid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px 2px;min-width:0}",
    ".c5lk-i{display:flex;align-items:center;gap:2px;min-width:0;height:32px}",
    ".c5lk-n{flex:none;min-width:15px;font-size:10px;font-weight:800;color:#9aa3b8;font-variant-numeric:tabular-nums;white-space:nowrap}",
    ".c5lk-ic{position:relative;flex:none;width:30px;height:30px;border-radius:6px;overflow:hidden;border:1.5px solid #2e2e34;background:#141416;display:flex;align-items:center;justify-content:center}",
    ".c5lk-ic img{width:100%;height:100%;object-fit:cover;display:block}",
    ".c5lk-ic i{position:absolute;right:0;bottom:0;font-style:normal;font-size:9px;font-weight:800;line-height:1;color:#fff;background:rgba(0,0,0,.74);padding:1px 2px;border-top-left-radius:3px}",
    ".c5lk-i.chg .c5lk-ic{border-color:#ef4444;box-shadow:0 0 0 1px rgba(239,68,68,.55);background:rgba(239,68,68,.12)}",
    ".c5lk-ph{font-size:10px;font-weight:800;color:#9aa3b8}",
    ".c5lk-empty{font-size:10.5px;color:#9aa3b8;line-height:1.4;padding:1px 0}",
    ".c5lk-chips{display:flex;flex-wrap:wrap;gap:3px}",
    ".c5lk-chip{font-size:9.5px;font-weight:700;border-radius:999px;padding:2px 6px;line-height:1.25;border:1px solid #2e2e34;color:#c7cede;background:#141416;white-space:nowrap}",
    ".c5lk-chip b{font-weight:800}",
    ".c5lk-chip.on{border-color:#ef4444;color:#ffe1e1;background:rgba(239,68,68,.16)}",
    ".c5lk-chip.off{border-color:rgba(239,68,68,.4);color:#fecaca;background:rgba(239,68,68,.06)}",
    ".c5lk-chip.none{color:#8b93a6;border-style:dashed}",
    ".c5lk-note{font-size:9.5px;color:#8b93a6;line-height:1.4}",
    /* v268 — 정적 제목 줄(쉐브론·아코디언·클릭 접기 없음) */
    ".c5bo-sec>.c5bo-hd{padding:0 2px;display:flex;align-items:center;gap:7px;margin:8px 0 0}",
    ".c5bo-sec>.c5bo-bd{padding:8px 0 0}",
    /* 넓은 화면 — 같은 높이 유지, 글자만 키워 가독성 확보 */
    "@media(min-width:720px){.c5bo-f>.c5bo-fl{font-size:12px}.c5bo-in,.c5bo-cell,.c5bo-out{font-size:12.5px}.c5bo-th{font-size:12px}.c5bo-f .c5dd-btn{font-size:12px!important}.c5bo-ck{font-size:12.5px}.c5bo-tab{font-size:12px}}",
    /* v268 — 헤더는 일반 <section> 정적 제목 줄 · 다크 라운드 카드에 중앙 버튼 (IMG_5120 ✨ 추천받기 카드와 동일 레이아웃) */
    /* v260 — 다크 라운드 카드(#161616·#292929·14px·padding 10px 12px) 안 가운데에 [✨ 보스 최적화 하기] · .c5p-btn-reco 와 동일 규격(padding 10px 22px · 13px · 800 · radius 7px · #ef4444) */
    ".c5bo-card{background:#161616;border:1px solid #292929;border-radius:14px;padding:10px 12px;box-shadow:inset 0 1px 0 rgba(255,255,255,.02);min-width:0}",
    ".c5bo-top{display:flex;align-items:center;justify-content:center;padding:8px 0;margin:2px 0 4px}",
    ".c5bo-go{background:linear-gradient(180deg,#3a1418,#221013);border:1px solid #ef4444;color:#ffe1e1;font-family:inherit;font-weight:800;border-radius:7px;font-size:13px;line-height:1.45;padding:10px 22px;height:auto;cursor:pointer;white-space:nowrap;display:inline-flex;align-items:center;justify-content:center}",
    ".c5bo-go:active{transform:translateY(1px)}",
    /* v261 — 펼치면 상단 큰 버튼(.c5bo-top) hidden · 아코디언 하단 가운데에 검버 다크 [최적화 하기] 33px 슬림 버튼 1개 */
    ".c5bo-top[hidden]{display:none}",
    ".c5bo-runbar{display:flex;justify-content:center;margin:2px 0 0}",
    ".c5bo-run{background:linear-gradient(180deg,#3a1418,#221013);border:1px solid #ef4444;color:#ffe1e1;font-family:inherit;font-weight:800;border-radius:8px;font-size:12.5px;line-height:1;padding:0 22px;height:33px;min-height:0;cursor:pointer;white-space:nowrap;display:inline-flex;align-items:center;justify-content:center}",
    "#app .c5bo-run{height:33px!important;min-height:0!important}",
    ".c5bo-run:active{transform:translateY(1px)}",
    /* v268 — 닫힘 상태에서는 morebar 자체 hidden · 펼친 상태에서만 우측 작은 [접기] */
    ".c5bo-morebar{display:flex;justify-content:flex-end;margin:0 0 2px}",
    ".c5bo-morebar[hidden]{display:none}",
    ".c5bo-more{background:transparent;border:1px solid #2e2e34;border-radius:999px;color:#9aa3b8;font-family:inherit;font-size:11px;font-weight:700;line-height:1;padding:0 11px;height:28px;min-height:0;cursor:pointer;white-space:nowrap}",
    "#app .c5bo-more{height:28px!important;min-height:0!important}",
    ".c5bo-more:active{background:#1b1b1f}",
    ".c5bo-more[aria-expanded=\"true\"]{border-color:rgba(239,68,68,.5);color:#fecaca;background:rgba(239,68,68,.08)}",
    ".c5bo-detail{display:flex;flex-direction:column;gap:6px;min-width:0;margin-top:8px;padding-top:8px;border-top:1px solid #242428}",
    ".c5bo-detail[hidden]{display:none}",
    /* v266 — IMG_5146·5147: [기존 | → | 최적] 3열 pill 비포·애프터 (사냥 탭과 같은 규격)
       · 34px 균일 pill · 왼쪽 기존 = 기본 다크 · 오른쪽 최적 = 바뀐 행만 검빨 글씨(#fca5a5) + 테두리 rgba(239,68,68,.55) + 증감 배지
       · 가운데 → 는 바뀐 행만 빨간 화살표 표시 · 안 바뀐 행은 기본 다크/무채색 */
    /* v267 — [기존 pill] [20px 여백] [최적 pill] 3열 · 섹션(테이블) 세로 정중앙에 화살표 1개만(무테 둥근 우향 쉐브론 · 바뀐 행 있으면 연빨강) */
    ".c5bo-tbl{position:relative;display:flex;flex-direction:column;gap:6px;min-width:0}",
    ".c5bo-tbl-ar{position:absolute;left:50%;top:50%;width:16px;height:16px;margin:-8px 0 0 -8px;display:block;color:#8b93a6;pointer-events:none}",
    ".c5bo-tbl-ar svg{display:block;width:16px;height:16px}",
    ".c5bo-tbl-ar.chg{color:#fca5a5}",
    ".c5bo-bahd{display:grid;grid-template-columns:minmax(0,1fr) 20px minmax(0,1fr);gap:6px;align-items:center;margin:0 0 1px;font-size:9.5px;font-weight:800;color:#8b93a6;line-height:1.2}",
    ".c5bo-bahd .old{justify-self:start;padding-left:3px}",
    ".c5bo-bahd .new{justify-self:start;padding-left:3px;color:#fca5a5}",
    ".c5bo-tr{display:grid;grid-template-columns:minmax(0,1fr) 20px minmax(0,1fr);grid-template-areas:none;align-items:center;gap:6px;min-width:0;height:34px;box-sizing:border-box;padding:0;border:0;background:transparent;border-radius:0}",
    /* v267 — 기존 pill 은 1열 · 최적 pill 은 3열 고정(어떤 경우에도 20px 가운데 칸에 들어가지 않는다) */
    ".c5bo-tr>.c5bo-pill.old{grid-column:1;grid-row:1}",
    ".c5bo-tr>.c5bo-pill.new{grid-column:3;grid-row:1}",
    ".c5bo-pill{display:flex;align-items:center;gap:6px;min-width:0;height:34px;box-sizing:border-box;padding:0 11px;border-radius:8px;background:#161618;border:1px solid rgba(255,255,255,.075)}",
    ".c5bo-pill .c5bo-th{grid-area:auto;flex:1 1 auto;min-width:0;font-size:11.5px;font-weight:700;color:#c7cede;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.2}",
    ".c5bo-pill.old .c5bo-cell{grid-area:auto;flex:0 0 40px;width:40px;height:26px;box-sizing:border-box;padding:0 1px;border:1px solid transparent;border-radius:5px;background:transparent;color:#e2e8f0;font-weight:700;font-size:12.5px;text-align:right}",
    ".c5bo-pill.old .c5bo-cell:focus{outline:none;border-color:#ef4444;background:#101012;box-shadow:none}",
    ".c5bo-pill.new .c5bo-out{grid-area:auto;flex:0 0 auto;width:auto;min-width:16px;height:auto;padding:0;border:0;border-radius:0;background:transparent;display:inline-block;text-align:right;font-size:12.5px;font-weight:600;color:#e2e8f0;font-variant-numeric:tabular-nums;overflow:visible}",
    ".c5bo-pill.new .c5bo-out.chg{background:transparent;border:0;color:#fca5a5;font-weight:800}",
    ".c5bo-pill.new .c5bo-out.dim{color:#e2e8f0;font-weight:600}",
    ".c5bo-pill.new .c5bo-dlt{display:none;flex:none;align-items:center;justify-content:center;font-size:8.5px;font-weight:800;line-height:1;border-radius:999px;padding:2px 4px;background:rgba(239,68,68,.2);border:1px solid rgba(239,68,68,.4);color:#fecaca;font-variant-numeric:tabular-nums;white-space:nowrap}",
    ".c5bo-tr .c5bo-pill .c5bo-th{grid-area:auto;color:#c7cede}",
".c5bo-tr.chg-row .c5bo-pill.new{background:rgba(239,68,68,.10);border-color:rgba(239,68,68,.55)}",
    ".c5bo-tr.chg-row .c5bo-pill.new .c5bo-th{color:#fca5a5}",
    ".c5bo-tr.chg-row .c5bo-dlt{display:inline-flex}",
    ".c5bo-tr.same .c5bo-cell{flex-basis:40px;width:40px;border-color:transparent;background:transparent;color:#e2e8f0;font-weight:700;padding:0 1px}",
    ".c5bo-tr2{display:flex;align-items:center;gap:6px;height:34px;box-sizing:border-box;padding:0 11px;border-radius:8px;background:#161618;border:1px solid rgba(255,255,255,.075)}",
    ".c5bo-tr2 .c5bo-out{grid-area:auto;flex:none;margin-left:auto;width:auto;height:auto;padding:0;border:0;background:transparent;display:inline-block;font-size:12.5px;font-weight:800;color:#e2e8f0;text-align:right}",
    ".c5bo-uem{font-size:10px;font-weight:700;color:#8b93a6;line-height:1.35;padding:5px 9px;border-radius:7px;background:rgba(255,255,255,.025);border:1px solid rgba(255,255,255,.06)}",
    /* v266 — 최종뎀 상승량 줄: 우측 ↑ 플로팅 버튼(44px + right 10px)에 숫자가 가리지 않게 오른쪽 여백 확보 */
    ".c5bo-effc{padding-right:64px}",
    ".c5lk-slim{display:flex;align-items:center;gap:6px;min-width:0;padding:4px 9px;border-radius:7px;background:rgba(255,255,255,.025);border:1px solid rgba(255,255,255,.06)}",
    ".c5lk-slim .c5lk-empty{padding:0;font-size:10px;font-weight:700;color:#8b93a6}",
    /* v265 — 계산기 서브탭 4개(캡슐 세그먼트 · 390px 1줄 · 아이콘 14px) + 카드 헤더(접힘 아코디언 헤더 대신) + 공식 큐브 아이콘 */
    ".c5calc-tabs{display:flex;align-items:center;gap:2px;padding:2px;border-radius:999px;background:#111;border:1px solid #2c2c2c;box-sizing:border-box;min-width:0;margin:0 0 10px}",
    ".c5calc-tab{flex:1 1 0;min-width:0;height:30px;min-height:0;display:flex;align-items:center;justify-content:center;gap:4px;padding:0 2px;border-radius:999px;border:1px solid transparent;background:transparent;color:#9aa3b8;font-family:inherit;font-size:11px;font-weight:800;line-height:1;white-space:nowrap;cursor:pointer}",
    "#app .c5calc-tab{height:30px!important;min-height:0!important}",
    ".c5calc-tab .c5calc-ico{width:14px;height:14px;object-fit:contain;display:block;flex:none;border-radius:3px}",
    ".c5calc-tab .c5calc-sfsvg{width:14px;height:14px;display:flex;align-items:center;justify-content:center;flex:none}",
    ".c5calc-sfsvg svg{display:block;width:100%;height:100%}",
    ".c5calc-tab span{min-width:0;overflow:hidden;text-overflow:ellipsis}",
    ".c5calc-tab.on{background:linear-gradient(180deg,#ef4444,#c81e1e);border-color:#ef4444;color:#fff}",
    ".c5calc-pane{display:block;min-width:0}",
    ".c5calc-pane[hidden]{display:none!important}",
    ".c5calc-pane .c5sf-sec{margin:0}",
    ".c5calc-pane .c5r-calcgrp{padding:0;border-top:0}",
    ".c5calc-card{overflow:hidden}",
    ".c5calc-hd{display:flex;align-items:center;gap:6px;min-width:0;padding:10px 12px 0;flex-wrap:nowrap}",
    ".c5calc-hd .c5calc-ico{width:15px;height:15px;object-fit:contain;display:block;flex:none;border-radius:3px}",
    ".c5calc-hd .c5sf-ico{display:inline-flex;align-items:center;flex:none}",
    ".c5calc-hd .c5sf-sub{flex:1 1 auto;min-width:0}",
    ".c5pot-chk>span{display:flex;align-items:center;gap:4px;min-width:0}",
    ".c5pot-cico{width:15px;height:15px;object-fit:contain;display:block;flex:none}",
    ".c5pot-mn{min-width:0;overflow:visible;text-overflow:clip;white-space:nowrap}"
  ].join("");

  var _cssOnce = false;
  function ensureCss() {
    if (_cssOnce || !DOC) return;
    if (DOC.getElementById(CSS_BASE_ID)) { _cssOnce = true; return; }
    var st = DOC.createElement("style");
    st.id = CSS_BASE_ID;
    st.appendChild(DOC.createTextNode(CSS_BASE + CSS_BO));
    (DOC.head || DOC.documentElement).appendChild(st);
    _cssOnce = true;
  }

  function tierUri(key) {
    var I = icons();
    var t = I && I.tiers && I.tiers[key];
    return (t && t.icon) || "";
  }
  function rewardUri(key) {
    var I = icons();
    var r = I && I.rewards && I.rewards[key];
    return (r && r.icon) || "";
  }
  var BOSS_SLUG = [
    [/유피테르/, "jupiter"], [/림보/, "limbo"], [/발드릭스/, "baldrix"],
    [/자쿰/, "zakum"], [/매그너스/, "magnus"], [/벨룸/, "vellum"], [/파풀라투스|파푸라투스/, "papulatus"],
    [/^스우/, "lotus"], [/데미안/, "damien"], [/가엔슬|가디언 엔젤/, "guardian-angel-slime"],
    [/루시드/, "lucid"], [/^윌/, "will"], [/더스크/, "giant-monster-gloom"],
    [/진 ?힐라/, "verus-hilla"], [/듄켈/, "guard-captain-darknell"], [/메이린/, "meilin"],
    [/검은 마법사/, "black-mage"], [/세렌/, "chosen-seren"], [/칼로스/, "kalos-the-guardian"],
    [/대적자/, "the-first-adversary"], [/카링/, "kaling"], [/벨로나/, "bellona"],
    [/흉성/, "radiant-ominous-star"], [/힐데/, "hilde"]
  ];
  function bossSlug(name) {
    var s = String(name || "");
    for (var i = 0; i < BOSS_SLUG.length; i++) if (BOSS_SLUG[i][0].test(s)) return BOSS_SLUG[i][1];
    return "";
  }
  var DIFF_KEY = {
    "노멀": "노멀", "노말": "노멀", "하드": "하드", "카오스": "카오스",
    "이지": "이지", "익스트림": "익스트림", "챔피언": "챔피언", "데스티니": "데스티니"
  };
  function bossEntry(name) {
    var I = icons(), arr = I && I.bosses;
    if (!arr) return null;
    var want = String(name || "").replace(/\s+/g, "");
    var keys = Object.keys(arr), i, k;
    for (i = 0; i < keys.length; i++) {
      if (keys[i].replace(/\s+/g, "") === want) return arr[keys[i]];
    }
    for (i = 0; i < keys.length; i++) {
      k = keys[i].replace(/\s+/g, "");
      if (want.indexOf(k) >= 0) return arr[keys[i]];
    }
    for (i = 0; i < keys.length; i++) {
      k = keys[i].replace(/\s+/g, "");
      if (k.indexOf(want) >= 0 && want.length > 1) return arr[keys[i]];
    }
    return null;
  }
  function bossUri(name, diff) {
    var e = bossEntry(name);
    if (e) {
      if (diff && e.icons) {
        var dk = DIFF_KEY[diff] || diff;
        if (e.icons[dk]) return e.icons[dk];
      }
      if (e.portrait) return e.portrait;
      if (e.icons) for (var k in e.icons) return e.icons[k];
    }
    var slug = bossSlug(name);
    return slug ? (A + "boss-" + slug + ".png") : "";
  }

  /* spec: "t:bronze" | "r:karma_black_cube" | "b:스우" | "e:🧤" | "bf:경축비" */
  var _seq = 0;
  function ic(spec, cls) {
    if (!spec) return "";
    var kind, key;
    if (spec.slice(0, 3) === "bf:") { kind = "bf"; key = spec.slice(3); }
    else { kind = spec.slice(0, 2); key = spec.slice(2); }
    var uri = "", klass = "";
    if (kind === "e:") return '<i class="c5r-e' + (cls ? " " + cls : "") + '">' + key + "</i>";
    if (kind === "bf") {
      var I = icons();
      var b = I && I.buffs && I.buffs[key];
      uri = (b && b.icon) || "";
      klass = "c5r-i-bf" + (_seq++);
    } else if (kind === "t:") { uri = tierUri(key); klass = "c5r-i-t-" + key; }
    else if (kind === "r:") { uri = rewardUri(key); klass = "c5r-i-r-" + key; }
    else if (kind === "b:") {
      uri = bossUri(key); klass = "c5r-i-b-" + (bossSlug(key) || ("x" + (_seq++)));
    } else return "";
    if (!uri) return '<i class="c5r-e' + (cls ? " " + cls : "") + '">' + (kind === "b:" ? "👹" : "·") + "</i>";
    regIcon(klass, uri);
    return '<i class="c5r-i ' + klass + (cls ? " " + cls : "") + '"></i>';
  }

  /* ═══════════════════════════════════════════════════════════════════
   * 2. 데이터 접근 — ctx 를 먼저, 없으면 index.html 전역
   * ═══════════════════════════════════════════════════════════════════ */
  function pick(ctx, fnName, key) {
    try {
      if (ctx && typeof ctx[fnName] === "function") { var v = ctx[fnName](); if (v) return v; }
      if (ctx && ctx[key]) return ctx[key];
    } catch (e) {}
    return null;
  }
  function charData(ctx) {
    try {
      if (ctx && typeof ctx.D === "function") { var cd = ctx.D(); if (cd) return cd; }
    } catch (e) {}
    var d = pick(ctx, "data", "data");
    if (d) return d;
    try {
      if (root.CH5) {
        if (typeof root.CH5.data === "function") { d = root.CH5.data(); if (d) return d; }
        if (root.CH5.state && root.CH5.state.data) return root.CH5.state.data;
      }
    } catch (e) {}
    return null;
  }
  function sched(ctx) {
    var s = pick(ctx, "scheduler", "scheduler");
    if (s) return s;
    var d = charData(ctx);
    return (d && d.scheduler) || null;
  }
  function libState(ctx) {
    var l = pick(ctx, "liberation", "liberation");
    if (l) return l;
    var d = charData(ctx);
    return (d && d.liberation) || null;
  }
  function level(ctx) {
    if (ctx && typeof ctx.lv === "number") return int(ctx.lv, 0);
    if (ctx && typeof ctx.level === "number") return int(ctx.level, 0);
    var d = charData(ctx); return d ? int(d.level, 0) : 0;
  }
  function expPct(ctx) { var d = charData(ctx); return d ? num(d.exp, 0) : 0; }

  function CALC() { return root.C5_CALC || null; }

  /* ═══════════════════════════════════════════════════════════════════
   * 3. 티어 표 — C5_ICONS 순서(11단계) 그대로. 에메랄드 30,000 / 사파이어 40,000.
   * ═══════════════════════════════════════════════════════════════════ */
  var TIERS = [
    { n: 1,  key: "bronze",        name: "브론즈",      point: 5000 },
    { n: 2,  key: "silver",        name: "실버",        point: 10000 },
    { n: 3,  key: "gold",          name: "골드",        point: 15000 },
    { n: 4,  key: "platinum",      name: "플래티넘",    point: 20000 },
    { n: 5,  key: "emerald",       name: "에메랄드",    point: 30000 },
    { n: 6,  key: "sapphire",      name: "사파이어",    point: 40000 },
    { n: 7,  key: "diamond",       name: "다이아몬드",  point: 50000 },
    { n: 8,  key: "master",        name: "마스터",      point: 70000,  hilde: "normal" },
    { n: 9,  key: "grandmaster",   name: "그랜드마스터", point: 110000, hilde: "hard" },
    { n: 10, key: "challenger",    name: "챌린저",      point: 150000, hilde: "extreme" },
    { n: 11, key: "superchallenger", name: "슈퍼챌린저", point: null,  rank: true }
  ];
  var HILDE_KR = { normal: "노멀", hard: "하드", extreme: "익스트림" };

  var TIER_REWARDS = {
    1:  [["시즌5 <b>브론즈</b> 훈장 교환권", "e:🏅"], ["휘장 로이드", "e:🎖️"], ["특수반지 <b>Lv.3</b> 선택권", "e:💍"], ["도전자 훈장 (보공 +5% · 영구)", "e:🏅"],
         ["솔 에르다 3개", "r:sol_erda"], ["조각 100개", "r:sol_erda_piece"]],
    2:  [["시즌5 <b>실버</b> 훈장 교환권", "e:🏅"], ["특수반지 <b>Lv.4</b> 선택권", "e:💍"], ["솔 에르다 3개", "r:sol_erda"], ["조각 100개", "r:sol_erda_piece"]],
    3:  [["시즌5 <b>골드</b> 훈장 교환권", "e:🏅"], ["페어리 하트", "r:fairy_heart"], ["도전자 칭호 (올스탯 +20 · 최대 HP/MP +1,000 · 공마 +10 · 보공 +10% · 영구)", "e:🏷️"],
         ["솔 에르다 3개", "r:sol_erda"], ["조각 100개", "r:sol_erda_piece"]],
    4:  [["시즌5 <b>플래티넘</b> 훈장 교환권", "e:🏅"], ["솔 에르다 5개", "r:sol_erda"], ["조각 300개", "r:sol_erda_piece"]],
    5:  [["시즌5 <b>에메랄드</b> 훈장 교환권", "e:🏅"], ["200제 카르마 레잠 100%", "r:karma_legendary_scroll"], ["카르마 블랙 큐브 30개", "r:karma_black_cube"],
         ["200레벨 달성 비약 20개", "r:level_200_potion"], ["직업 변경 세트", "r:job_change_set"]],
    6:  [["시즌5 <b>사파이어</b> 훈장 교환권", "e:🏅"], ["200제 카르마 레잠 100%", "r:karma_legendary_scroll"], ["200제 에디 유니크 100%", "r:karma_adic_unique_scroll"]],
    7:  [["시즌5 <b>다이아몬드</b> 훈장 교환권", "e:🏅"], ["플라즈마 하트 모듈", "r:plasma_module"], ["카르마 화이트 에디셔널 큐브 30개", "r:white_adic_placeholder"]],
    8:  [["시즌5 <b>마스터</b> 훈장 교환권", "e:🏅"], ["메멘토 방어구 18성권 ×3", "r:starforce_18_memento"], ["카르마 블랙 큐브 · 화이트 에디셔널 큐브 30개", "r:karma_black_cube"],
         ["250레벨 달성 비약", "r:level_250_potion"], ["직업 변경 세트", "r:job_change_set"]],
    9:  [["시즌5 <b>그랜드마스터</b> 훈장 교환권", "e:🏅"], ["솔 야누스 스킬 강화권 (20레벨)", "r:sol_janus"]],
    10: [["시즌5 <b>챌린저</b> 훈장 교환권", "e:🏅"], ["시즌5 챌린저 가구 교환권", "e:🏠"], ["HEXA 스탯 메인 8레벨 강화권", "r:hexa_stat"]],
    11: [["시즌5 <b>슈퍼챌린저</b> 훈장 교환권", "e:🏅"], ["시즌5 슈퍼챌린저 가구 교환권", "e:🏠"], ["HEXA 스탯 메인 8레벨 강화권(랭킹)", "r:hexa_stat"]]
  };
  /* 7번 카르마 화이트 에디셔널 큐브는 별도 키가 없어 실제 아이콘으로 바꿔 준다 */
  function rewardKeyFix(spec) { return spec === "r:white_adic_placeholder" ? "r:karma_white_adic_cube" : spec; }

  /* ═══════════════════════════════════════════════════════════════════
   * 4. 계산 — C5_CALC 우선, 없으면 레벨 미션만이라도 같은 식으로
   * ═══════════════════════════════════════════════════════════════════ */
  function levelPointsFallback(lv) {
    /* index.html · C5_CALC 와 같은 1.2.209 시즌5 레벨 미션식 */
    if (!lv || lv < 260) return 0;
    function steps(l) {
      if (l >= 290 && l < 295) return [0, 20, 40, 60, 80];
      if (l >= 285 && l < 290) return [0, 50];
      return [0];
    }
    function pt(l, t) {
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
    var total = 0, l, i;
    for (l = 260; l <= 295; l++) {
      var arr = steps(l);
      for (i = 0; i < arr.length; i++) {
        if (l < lv) total += pt(l, arr[i]);
        else if (l === lv && arr[i] === 0) total += pt(l, arr[i]);
      }
    }
    return total;
  }
  function cwState(ctx) {
    var C = CALC();
    if (C && typeof C._cwEffective === "function") {
      try { var s = C._cwEffective(); if (s) return s; } catch (e) {}
    }
    return { level: level(ctx), exp: expPct(ctx), bosses: {} };
  }
  /* 계산 엔진이 캐릭터 레벨을 알도록 미리 물려 둔다 —
     index.html 의 mountCalcs 가 늦게 돌아도 첫 렌더부터 레벨 미션 점수가 맞는다 */
  function primeCalc(ctx) {
    var C = CALC();
    if (!C) return;
    if (!C._api && typeof C.mount === "function") {
      try { C.mount(calcApi(ctx)); } catch (e) {}
    }
  }
  function cwCalc(ctx, over, board) {
    var C = CALC();
    primeCalc(ctx);
    var st = (board && C && typeof C._cwBoardState === "function")
      ? (C._cwBoardState(ctx) || cwState(ctx)) : cwState(ctx);
    var opts = { level: int(st.level, 0), exp: num(st.exp, 0), bosses: st.bosses || {} };
    if (over) for (var k in over) opts[k] = over[k];
    var out = null;
    if (C && C.challengers && typeof C.challengers.calc === "function") {
      try { out = C.challengers.calc(opts); } catch (e) {}
    }
    if (!out) out = fallbackResult(opts);
    if (!over && typeof window !== "undefined" && window.CH5 && typeof window.CH5.score === "function") {
      try {
        var sc = window.CH5.score();
        /* 현황판·사다리·머리 숫자를 계산기와 맞춘다(리뷰 P0).
           · 계산기(포인트 시뮬레이터)를 직접 만졌으면(touched) **계산값이 그대로** 나와요.
             예전에는 이 경우에도 CH5.score() 의 0 이 계산값을 덮어써, 본문이 31,700점인데
             현황판은 0점으로 보였어요.
           · 계산기를 건드리지 않았으면 캐릭터 실제값(CH5.score)을 써요.
           · 현황판에 직접 입력한 점수(manualPoint)는 항상 최우선. */
        var touched = !!st.touched;
        if (sc && sc.generalWorld) {
          out.generalWorld = true;
          out.tier = null;
          out.nextTier = null;
          out.blocked = null;
        } else if (sc && (sc.manualPoint || (!touched && sc.has)) && typeof sc.point === "number" && sc.point >= 0) {
          out.totalPoint = sc.point;
          if (out.level) out.level.point = sc.levelPoint != null ? sc.levelPoint : out.level.point;
          if (out.boss) out.boss.point = sc.bossPoint != null ? sc.bossPoint : out.boss.point;
          var reachedT = null, nextT = null;
          for (var ti = 0; ti < TIERS.length; ti++) {
            var T = TIERS[ti];
            if (T.point == null) continue;
            if (sc.point >= T.point && !T.hilde) reachedT = T;
            else if (!nextT && T.point > sc.point) nextT = T;
          }
          if (sc.tier && sc.tierName) {
            var matched = TIERS.filter(function (t) { return t.n === sc.tier; })[0];
            out.tier = { n: sc.tier, name: sc.tierName, point: matched ? matched.point : (reachedT ? reachedT.point : 0) };
          } else {
            out.tier = reachedT ? { n: reachedT.n, name: reachedT.name, point: reachedT.point } : null;
          }
          out.nextTier = nextT ? { n: nextT.n, name: nextT.name, point: nextT.point, need: Math.max(0, nextT.point - sc.point), hilde: nextT.hilde || null } : null;
          out.blocked = sc.blocked || null;
        }
      } catch (e) {}
    }
    return out;
  }
  function fallbackResult(opts) {
    var lp = levelPointsFallback(opts.level), total = lp;
    var tier = null, reached = [];
    for (var i = 0; i < TIERS.length; i++) {
      var T = TIERS[i];
      if (T.point == null) continue;
      if (total >= T.point) { reached.push(T); if (!T.hilde) tier = T; }
    }
    var next = null;
    for (i = 0; i < TIERS.length; i++) {
      if (TIERS[i].point != null && TIERS[i].point > total) { next = TIERS[i]; break; }
    }
    return {
      level: { point: lp, coin: 0 }, boss: { point: 0, coin: 0, advancedCoin: 0 },
      totalPoint: total, totalCoin: 0, totalAdvancedCoin: 0,
      tier: tier ? { n: tier.n, name: tier.name, point: tier.point } : null,
      nextTier: next ? { n: next.n, name: next.name, point: next.point, need: Math.max(0, next.point - total), hilde: next.hilde || null } : null,
      blocked: null,
      tiers: TIERS.filter(function (t) { return t.point != null; }).map(function (t) {
        return { n: t.n, name: t.name, point: t.point, reached: total >= t.point, gateOk: false, hilde: t.hilde || null };
      }),
      /* 계산 엔진을 못 쓸 때의 폴백 — 화면 표기는 coinPlan(루트별) 기준값과 맞춘다 (v123) */
      bossRows: [], max: { level: 51900, boss: 159700, coin: 46200, advanced: 250, missionCoin: 34900 }
    };
  }
  function presets() {
    var C = CALC();
    return (C && C.challengers && C.challengers.PRESETS) || null;
  }
  function schedCleared(ctx) {
    /* { "스우": ["hard"], "힐데": ["normal","hard"] … } — 스케줄러 이번 주 격파 */
    var s = sched(ctx), out = {}, list = (s && s.cleared) || [];
    for (var i = 0; i < list.length; i++) {
      var p = String(list[i]).split("|");
      if (!p[0]) continue;
      if (!out[p[0]]) out[p[0]] = [];
      var df = p[1] || "";
      if (df && out[p[0]].indexOf(df) < 0) out[p[0]].push(df);
    }
    return out;
  }
  function schedClearDiffs(ctx) {
    var all = schedCleared(ctx), out = {};
    for (var k in all) out[k] = all[k][all[k].length - 1] || "";
    return out;
  }
  function schedLeft(ctx) {
    var s = sched(ctx);
    if (!s) return null;
    var lim = int(s.weekly_limit, 0) || 12, cl = int(s.weekly_clears, 0);
    return { clears: cl, limit: lim, left: Math.max(0, lim - cl) };
  }

  /* ── 이번 주 격파(스케줄러) → 보스 루트 행 흐림 판정 ─────────────────
     · 스케줄러 cleared 는 ["스우|hard", "가디언 엔젤 슬라임|chaos"] 형태다
     · 보스는 bossSlug(이름) 로 묶는다 — 루트 행의 b.id 와 같은 값이라 이름이 달라도 붙는다
       (가엔슬 ↔ 가디언 엔젤 슬라임, 진힐라 ↔ 진 힐라 …)
     · API 를 아직 안 불렀거나 수동 레벨만 넣은 상태면 scheduler 가 null → 흐림 없음 */
  var DIFF_EN = { "노멀": "normal", "노말": "normal", "하드": "hard", "카오스": "chaos",
    "이지": "easy", "익스트림": "extreme", "익스": "extreme" };
  var DIFF_RANK = ["easy", "normal", "hard", "chaos", "extreme"];
  function diffKey(d) {
    d = String(d == null ? "" : d).trim().toLowerCase();
    return DIFF_EN[d] || d;
  }
  function normName(s) { return String(s == null ? "" : s).replace(/\s+/g, ""); }
  /* 난이도 서열 — CW_BOSSES 의 diffs 순서(낮은 → 높은). 모르는 보스는 공통 서열로 */
  function bossDiffRank(id, diff) {
    var C = CALC(), arr = (C && C.challengers && C.challengers.BOSSES) || null, i, j;
    if (arr) {
      for (i = 0; i < arr.length; i++) {
        if (arr[i].id !== id) continue;
        for (j = 0; j < arr[i].diffs.length; j++) if (arr[i].diffs[j][0] === diff) return j;
        return -1;
      }
    }
    return DIFF_RANK.indexOf(diff);
  }
  function schedClearIdx(ctx) {
    var s = sched(ctx);
    if (!s) return null;
    var out = {}, list = s.cleared || [], i, k;
    for (i = 0; i < list.length; i++) {
      var p = String(list[i]).split("|"), nm = (p[0] || "").trim(), df = diffKey(p[1] || "");
      if (!nm) continue;
      var keys = ["n:" + normName(nm)], slug = bossSlug(nm);
      if (slug) keys.push(slug);
      for (k = 0; k < keys.length; k++) {
        if (!out[keys[k]]) out[keys[k]] = [];
        if (df && out[keys[k]].indexOf(df) < 0) out[keys[k]].push(df);
      }
    }
    return out;
  }
  /* v155 — 45px 타일에 들어가게 긴 상태 라벨만 줄여요(전체 문구는 카드 title 에 그대로 있어요) */
  function eqPillShort(txt, c) {
    var t = String(txt || "");
    if (!c || t !== c.label) return t;
    if (/^아케인포스 \d+ 필요$/.test(t)) return "포스 부족";
    if (/^Lv\.\d+ 필요$/.test(t)) return t.replace(" 필요", " 부족");
    return t;
  }
  /* 루트 행(b = bossRows 한 줄)이 이번 주 격파분이면 "완료", 아니면 ""
     · 같은 난이도를 잡았으면 완료
     · 더 높은 난이도를 잡았으면 그 아래 미션도 함께 인정된다(보스 미션은 하위 난이도 합산) */
  function routeCleared(idx, b) {
    if (!idx || !b || !b.diff) return "";
    var got = idx[b.id] || idx["n:" + normName(b.name)] || null;
    if (!got) return "";
    var want = diffKey(b.diff), wi = bossDiffRank(b.id, want), i, gi;
    if (!want) return "";
    for (i = 0; i < got.length; i++) if (got[i] === want) return "완료";
    if (wi < 0) return "";
    for (i = 0; i < got.length; i++) {
      gi = bossDiffRank(b.id, got[i]);
      if (gi >= 0 && gi > wi) return "완료";
    }
    return "";
  }

  /* ── v152 — 현황판 «⚔️ 클리어 보스 입력»(bossSelEffective)을 보스 탭에 연결 ──
     사용자 지시: «잡은보스 수동입력하면 보스탭에서는 왜이부분 클리어했다 했는데도 클리어처리안되어있냐»
     · 보스 미션 21종 id 기준 최종 선택(API 격파 ∪ 수동 입력, 미격파 덮어쓰기 포함)을 만든다
     · routeBody 카드(✓ 완료)와 «잡은 보스» 목록이 모두 이 목록 하나를 봐요 */
  function effectiveClearSel(ctx) {
    var d = charData(ctx), C = CALC(), D = root.C5_TAB_DASH;
    if (!d || !D || typeof D.bossSelEffective !== "function") return null;
    try { return D.bossSelEffective(d.name || "", C, d) || {}; } catch (e) { return null; }
  }
  function bossIdOfName(C, nm) {
    var key = normName(nm);
    if (!key) return null;
    var list = (C && C.challengers && C.challengers.BOSSES) || [];
    var alias = { "가디언엔젤슬라임": "가엔슬", "선택받은세렌": "세렌", "감시자칼로스": "칼로스",
      "최초의대적자": "대적자", "찬란한흉성": "찬란한흉성", "시즌보스힐데": "힐데",
      "거대괴수더스크": "더스크", "친위대장듄켈": "듄켈" };
    key = alias[key] || key;   /* 값도 공백 없는 normName 형식 */
    for (var i = 0; i < list.length; i++) if (normName(list[i].name) === key) return list[i].id;
    return null;
  }
  /* «잡은 보스» 목록 — API 스케줄러 cleared 에 수동 입력(클리어 보스 입력)을 합친 최종 목록 */
  function clearedListMerged(ctx) {
    var s = sched(ctx), raw = (s && s.cleared) || [];
    var C = CALC(), eff = effectiveClearSel(ctx);
    if (!eff) {
      var out0 = [];
      for (var r0 = 0; r0 < raw.length; r0++) {
        var p0 = String(raw[r0]).split("|");
        out0.push({ name: p0[0] || "", diff: p0[1] || "", raw: true });
      }
      return out0;
    }
    var out = [], seenId = {}, list = (C && C.challengers && C.challengers.BOSSES) || [];
    /* 21종 보스 — 최종 선택(eff) 하나만 (미격파로 내린 보스는 여기서도 빠져요) */
    for (var i = 0; i < list.length; i++) {
      var b = list[i];
      if (eff[b.id]) { out.push({ id: b.id, name: b.name, diff: diffKey(eff[b.id]) }); seenId[b.id] = 1; }
    }
    /* API cleared 중 21종 밖의 보스(있다면) 그대로 표시 */
    for (var j = 0; j < raw.length; j++) {
      var pp = String(raw[j]).split("|"), rn = (pp[0] || "").trim();
      if (!rn) continue;
      var id = bossIdOfName(C, rn);
      if (id && seenId[id]) continue;
      if (id && !eff[id]) continue;
      out.push({ name: rn, diff: diffKey(pp[1] || ""), raw: true });
    }
    return out;
  }
  /* routeBody «완료» 색인 — API 스케줄러 + 현황판 클리어 보스 입력 최종 선택 */
  function clearIdxMerged(ctx) {
    var idx = schedClearIdx(ctx);
    var eff = effectiveClearSel(ctx);
    if (!eff) return idx;
    var out = {}, k, C = CALC();
    for (k in (idx || {})) if (Object.prototype.hasOwnProperty.call(idx, k)) out[k] = idx[k];
    var list = (C && C.challengers && C.challengers.BOSSES) || [];
    for (var i = 0; i < list.length; i++) {
      var bid = list[i] && list[i].id;
      if (!bid) continue;
      if (out[bid]) delete out[bid];                 /* API 값은 eff 로 덮어쓴다(미격파 포함) */
      var nk = "n:" + normName(list[i].name || "");
      if (out[nk]) delete out[nk];                   /* API 이름 색인(n:이름)도 같이 지운다 — 미격파가 남지 않게 */
      if (eff[bid]) out[bid] = [diffKey(eff[bid])];
    }
    return out;
  }

  /* ═══════════════════════════════════════════════════════════════════
   * 5. HTML 조각
   * ═══════════════════════════════════════════════════════════════════ */
  function secHead(icon, title, sub, right) {
    return '<div class="c5r-hd"><span class="ic">' + icon + "</span><h2>" + title + "</h2>"
      + (sub ? '<span class="sub">' + sub + "</span>" : "")
      + (right || "") + "</div>";
  }
  function sec(icon, title, sub, body, opt) {
    opt = opt || {};
    var count = (String(body).match(/data-ck="/g) || []).length;
    var done = 0;
    if (count) {
      var re = /data-ck="([^"]+)"/g, m;
      while ((m = re.exec(body))) { if (isCk(m[1])) done++; }
    }
    var qc = count ? '<span class="qc"><b>' + done + "</b>/" + count + "</span>" : "";
    return '<section class="c5r-sec' + (opt.cls ? " " + opt.cls : "") + '">'
      + secHead(icon, title, sub, qc)
      + '<div class="c5r-card' + (opt.card ? " " + opt.card : "") + '">' + body + "</div></section>";
  }
  function note(t) { return '<div class="c5r-note">' + t + "</div>"; }
  function warn(t) { return '<div class="c5r-warn">' + t + "</div>"; }
  function chip(t, cls) { return '<span class="c5r-chip' + (cls ? " " + cls : "") + '">' + t + "</span>"; }
  function kv(rows) {
    var h = '<div class="c5r-kv">';
    for (var i = 0; i < rows.length; i++) {
      h += '<div class="c5r-kvr"><span>' + rows[i][0] + "</span><b>" + rows[i][1] + "</b></div>";
    }
    return h + "</div>";
  }
  function bar(pct, cls) {
    pct = clamp(pct, 0, 100);
    return '<div class="c5r-bar' + (cls ? " " + cls : "") + '"><i style="width:' + pct.toFixed(1) + '%"></i></div>';
  }
  function checkRow(id, bodyHtml, rightHtml, opt) {
    opt = opt || {};
    var on = isCk(id);
    return '<div class="c5r-row' + (on ? " is-done" : "") + (opt.icon ? "" : " no-ico") + (opt.cls ? " " + opt.cls : "") + '" data-c5r-row="' + id + '"'
      /* 마감 일정 줄은 체크 집계 분모에서 뺀다(다 채울 수 없는 분모 → 100% 불가 구조) (v123) */
      + (opt.past ? ' data-c5r-auto="1"' : "") + ">"
      + '<input class="c5r-chk" type="checkbox" id="c5rck_' + id + '" data-ck="' + id + '"' + (on ? " checked" : "") + (opt.disabled ? " disabled" : "") + ">"
      + (opt.icon ? '<label class="c5r-ico" for="c5rck_' + id + '">' + opt.icon + "</label>" : "")
      + '<div class="c5r-body">' + bodyHtml + "</div>"
      + (rightHtml ? '<div class="c5r-right">' + rightHtml + "</div>" : "")
      + "</div>";
  }
  function badge(on, wait) {
    if (on) return '<span class="c5r-bd clr">CLEAR</span>';
    var w = wait || "진행 중";
    return '<span class="c5r-bd ing' + (w === "예정" ? " soon" : "") + '" data-wait="' + w + '">' + w + '</span>';
  }
  function toggleDetails(sum, body, open, cls) {
    return '<details class="c5r-acc' + (cls ? " " + cls : "") + '"' + (open ? " open" : "") + "><summary>" + sum + "</summary>"
      + '<div class="c5r-acc-b">' + body + "</div></details>";
  }
  function extLink(href, label, sub) {
    return '<a class="c5r-link" href="' + href + '" target="_blank" rel="noopener">'
      + '<span class="t">' + label + '</span><span class="g">' + (sub || "공지") + ' ↗</span></a>';
  }
  function emptyBox(title, body) {
    return '<div class="c5r-empty"><b>' + title + "</b><span>" + body + "</span></div>";
  }

  /* ═══════════════════════════════════════════════════════════════════
   * 6. 데이터 — 보스 로드맵 · 아이템 로드맵
   * ═══════════════════════════════════════════════════════════════════ */
  /* 주차별 보스 (육성 2026-12-17 ~ 2027-03-18 점검 전 · 보스 시즌 ~2027-03-17 23:59) — 1주차부터 주간 보스 7종 기준 */
  var WEEKS = [
    {
      id: "w1", n: "1주차", date: "12/17~12/23", lv: "Lv.260~270",
      from: "2026-12-17", to: "2026-12-23",
      title: "주간 보스 7종 전원 격파",
      bosses: [["스우", "하드"], ["데미안", "하드"], ["루시드", "하드"], ["윌", "하드"],
               ["더스크", "카오스"], ["진 힐라", "하드"], ["듄켈", "하드"]],
      note: "<b>패스 풀매수 + 아이템 버닝 + 연습 모드</b>로 1주차부터 주간 보스 7종 — 주간 어둠의 흔적 <b>1,410</b> 확보. "
        + "해방 퀘스트를 <b>먼저 수락</b>해야 흔적이 쌓인다"
    },
    {
      id: "w2", n: "2주차", date: "12/24~12/30", lv: "Lv.270~280",
      from: "2026-12-24", to: "2026-12-30",
      title: "주간 보스 7종 + 하드 검은 마법사",
      bosses: [["스우", "하드"], ["데미안", "하드"], ["루시드", "하드"], ["윌", "하드"],
               ["더스크", "카오스"], ["진 힐라", "하드"], ["듄켈", "하드"], ["검은 마법사", "하드"]],
      note: "주간 보스 7종 <b>1,410</b>(주) + 하드 검은 마법사 <b>1,800</b>(월간) — 두 흔적은 주기가 달라서 한 주에 둘 다 격파한 경우에만 <b>3,210</b>이에요 · "
        + "12/30 23:59 전 280이면 크림슨을 챌섭에서 받아요"
    },
    {
      id: "w3", n: "3주차", date: "12/31~01/06", lv: "Lv.280~ · 해방 주간",
      from: "2026-12-31", to: "2027-01-06",
      title: "주간 보스 7종 + 검은 마법사 → 제네시스 해방",
      bosses: [["검은 마법사", "하드"], ["스우", "하드"], ["데미안", "하드"], ["루시드", "하드"],
               ["윌", "하드"], ["더스크", "카오스"], ["진 힐라", "하드"], ["듄켈", "하드"]],
      note: "1주차부터 주간 보스 7종을 돌렸으면 {{LIB}}<br>"
        + "· 해방 전까지는 무기·보조에 <b>최소 투자</b>"
    },
    {
      id: "w4", n: "4주차", date: "01/07~01/13", lv: "Lv.280~ · 해방 후 직작",
      from: "2027-01-07", to: "2027-01-13",
      title: "해방 후 무기 · 보조 직작 1순위",
      bosses: [["검은 마법사", "하드"], ["스우", "하드"], ["데미안", "하드"], ["루시드", "하드"],
               ["윌", "하드"], ["더스크", "카오스"], ["진 힐라", "하드"], ["듄켈", "하드"]],
      note: "늦어졌다면 이 주에 해방을 마무리(검은 마법사 제외 시 <b>{{LIBX}}</b> · <b>패스 ×3 전제</b>) · "
        + "해방 직후 <b>제네시스 무기 · 보조 직작</b>이 첫 순위"
    },
    {
      id: "w4b", n: "5주차", date: "01/14~01/20", lv: "Lv.280+ · 레벨 · 스펙업",
      from: "2027-01-14", to: "2027-01-20",
      title: "그란디스 보스 준비 · 해방 무기/보조 완성",
      bosses: [["스우", "하드"], ["데미안", "하드"], ["루시드", "하드"],
               ["윌", "하드"], ["더스크", "카오스"], ["진 힐라", "하드"], ["듄켈", "하드"]],
      note: "1/21 세렌 개방 직전 주간 — Lv.280+ 및 보약(방무·어센틱) 보강"
    },
    {
      /* v208 — 해방 후 주간 보스 */
      id: "w5", n: "6~9주차", date: "01/21~02/17", lv: "Lv.280~ · 파티 격파 · 최대 6인",
      from: "2027-01-21", to: "2027-02-17",
      title: "해방 후 주간 보스",
      bosses: [["세렌", "노멀"], ["칼로스", "이지"], ["대적자", "이지"], ["카링", "이지"]],
      note: "01/21 세렌 → 01/28 칼로스 → 02/04 대적자 → 02/11 카링 (벨로나 02/18은 다음 카드)<br>"
        + "· 앞의 날짜는 <b>해방 후 주간 미션</b> 개방일이에요 — <b>해방 완료 후</b> 참여 · 미션 <b>파티 인정</b><br>"
        + "· <b>티어 점수용 보스 미션</b>과는 별개 — 세렌(노멀) <b>Lv.260</b> · 칼로스(이지) <b>Lv.265</b>부터 바로 잡을 수 있어요<br>"
        + "· 대적자 코인 2/4까지 <b>7,000</b> · 총 <b>10,500</b>"
    },
    {
      id: "w6", n: "마감", date: "02/18~03/17", lv: "Lv.280~285 · 티어 확정",
      from: "2027-02-18", to: "2027-03-17",
      title: "힐데 게이트 · 서플라이 · 2차 사전 리프",
      bosses: [["벨로나", "이지"], ["힐데", "노멀"], ["힐데", "하드"], ["힐데", "익스트림"]],
      note: "02/18 <b>벨로나</b> · 마스터 노멀 · 그랜드마스터 <b>하드 1인</b> · 챌린저 <b>익스트림 1인</b><br>"
        + "· 2차 사전 리프 2/18~3/17 · 종료 리프 3/18 점검 후 시작 ~ 3/31 23:59"
    }
  ];

  /* ───────────────────────────────────────────────────────────────────
   * 일자별 아이템 로드맵 (2026-12-16 지시 #81160 · #81169 · #81185)
   *   · 레벨 구간이 아니라 **실제 날짜(주차)** 순서. 시즌 2026-12-17(목) 오픈 → 2027-03-24(수) 서플라이 종료
   *   · 각 STEP 의 rows: { id, lab, item, use, icon, src, srcName, auto } = 체크 행,
   *                       { t, m, cls } = 안내 한 줄(체크 없음)
   *   · id 는 예전 탭과 **같은 키**를 쓴다(체크 승계). auto 는 API(레벨·장비·해방·보스) 자동 완료 판정 키.
   *   · 주간 페이스: 매주 목요일 레벨 범위 몬스터 10,000마리(#81169) → 같은 날 코인샵 구매·강화 투입
   * ─────────────────────────────────────────────────────────────────── */
  var STEPS = [
    {
      key: "day1", from: "2026-12-17", to: "2026-12-17", days: "12/17(목) Day 1",
      period: "12/17(목) · Day 1 오픈",
      icon: "🚀", title: "Day 1 · 12/17(목) 오픈 — 받고 바로 장착",
      sub: "도전자 장비 8부위(세트 7) · 워밍업 챌린지 · 주간 코인샵",
      rows: [
        { t: "🎯 목 12/17 리셋일 — <b>코인샵 주간 상한</b>",
          m: "주간 1만 마리로 <b>교역 주화 · 보안관 뱃지</b> 상한을 채운 뒤 아래 🪙 목록에서 바로 사세요.", cls: "hot" },
        { id: "a_warmup", lab: "즉시", item: "워밍업 챌린지 <b>6미션</b>",
          use: "<b>캐릭터 생성 · 5차 · 250 · 6차 · 카오스 벨룸 1인 · 이지 루시드 1인</b> → <b>VIP 부스터 40개 · 4배 쿠폰 8장 · 심볼 600개 · 레전드리 이벤트링</b>"
            + "<br>· 250 보상: 이벤트 링 3종 선택권 + 레전 잠재 스크롤 + 골드 큐브 50 · 카벨: 유니크 엠블렘/보조무기 상자 · 루시드: 유니크·에디 에픽 잠재 스크롤"
            + "<br>· 전미션 완료: 은빛 일러스트 의뢰 티켓 · 난생 처음 세트 · 우리의 단풍나무 의자 · 보스 미션은 <b>연습 모드(전체 페이즈)</b>도 인정<br>"
            + "· <b>미션 달성 후 [완료하기] 수령 · 메이플ID당 1회 · 잔여 리프 0회 시 챌섭 수령 불가</b> · 12/17 점검 후 생성 캐릭터만",
          icon: "r:item_vip_booster", src: "ev", srcName: "12/17" },
        { id: "a_eq_7set", lab: "1일차", item: "도전자 장비 <b>8부위</b>",
          use: "아이템 버닝 PLUS로 지급 — <b>세트 효과는 7세트</b>로 유지되고, 방어구는 10단계에서 22성까지 가요<br>· 10단계(22성)엔 <b>도전의 문장 6,500</b> — 사냥 주 500 + 주간 보스(세렌·칼로스·대적자·힐데 노멀, 주 200) + 최초 보스 격파 2,600",
          icon: "r:starforce_18_memento", src: "ev", srcName: "아이템 버닝" },
        { t: "⛔ 도전자 장비엔 <b>주문서 · 큐브 · 강화권 금지</b>",
          m: "회수되는 장비 — 여기 쓴 재화는 사라짐<br>→ <b>여명·아케인·보조·엠블렘·제네시스</b>에만", cls: "hot" }
      ]
    },
    {
      key: "w1", from: "2026-12-17", to: "2026-12-23", days: "1주차 12/17~23",
      period: "12/17(목)~12/23(수) · 1주차",
      icon: "🛒", title: "1주차 · 장비 구매 (보조 → 여명 → 아케인)",
      sub: "레전드리 보조 · 여명 3~4세트(완작 기본) · 18성 아케인 장갑 · 장비 구매 순서",
      rows: [
        { id: "a_buy_legend_sub", lab: "구매", item: "레전드리 <b>보조무기</b>",
          use: "상자(노작)는 <b>기본 장착용</b> · 레전·유니크는 <b>별도 구매·직작으로 업그레이드</b>",
          opt: "윗잠 <b>레전드리 2줄 유효</b>(보공·공격력·방무 중) · 에디 <b>에픽 공/마 6%</b>",
          icon: "r:item_sub_weapon", src: "buy", srcName: "옥션" },
        { id: "a_buy_dawn", lab: "택1 · 직작", pick: "dawn", item: "여명 <b>4부위</b> — <b>직작 갈래</b>(노작 구매 → 2주차 강화)",
          use: "<b>대안 갈래</b> — 노작 4부위만 사고 2주차에 17성권 3장·잠재를 직접 넣어요 · <b>완작 갈래와 둘 중 하나만</b> 체크하세요",
          opt: "노작 추옵 <b>주스탯 80~100급+(올스탯 5%+)</b> · 2주차 직작 윗잠 <b>15%+</b> / 에디 <b>에픽 2줄</b>",
          icon: "r:item_ga_ring", src: "buy", srcName: "옥션", auto: "dawn3" },
        { id: "a_buy_dawn_done", lab: "택1 · 완작", pick: "dawn", pickDefault: true, item: "여명 <b>4부위</b> — <b>완작 갈래</b>(옥션 완작 구매)",
          use: "<b>기본 갈래</b> — 완작을 사면 <b>1주차 노작 구매·2주차 여명 17성/잠재 줄을 전부 건너뛰어요(직작 생략)</b>. 앱 가격 비교(옥션 완작 vs 노작+직작)에서 완작이 저렴해 이 갈래를 기본으로 표시해요 · 직작 갈래와 택1",
          opt: "17성 이상 · 윗잠 <b>주스탯 15%+</b> · 에디 <b>에픽 2줄+</b> · 추옵 <b>100급+</b>",
          icon: "r:item_ga_ring", src: "buy", srcName: "옥션" },
        { id: "a_g5_1", lab: "구매", item: "18성 <b>아케인 장갑</b>",
          use: "크뎀 1줄 + 주스탯 1줄 · 도전자 장갑만 빼도 7세트는 유지돼요",
          opt: "추옵 <b>100~120급+</b> · 윗잠 <b>크뎀 1줄 + 주스탯 2줄</b>(또는 쌍크뎀) · 에디 <b>공/마 2줄</b>",
          icon: "r:item_arcane_glove", src: "buy", srcName: "옥션", auto: "arcGlove" },
        { id: "a_equip_plan", lab: "1일차", item: "장비 구매 순서",
          use: "<b>보조 → 여명 4부위(완작/직작 택1) → 마깃안</b>(힐데 게이트 2/19~ 드랍 확인 후)", icon: "r:starforce_17", src: "buy", srcName: "기획" },
        { t: "⛔ <b>블랙 보조 상자는 노작</b>",
          m: "기본 장착용 · 레전·유니크는 별도 구매·직작 · <b>교환 불가</b>" }
      ]
    },
    {
      key: "w2", from: "2026-12-24", to: "2026-12-30", days: "2주차 12/24~30",
      period: "12/24(목)~12/30(수) · 2주차",
      icon: "🌱", title: "2주차 · 여명 17성 · 잠재 작업 · 크림슨",
      sub: "여명 17성 4부위 · 유니크 잠재 주문서/에디셔널 잠재 주문서 · 코인샵 구매 · 12/30 23:59 전 280이면 크림슨 수령",
      rows: [
        { t: "🎄 <b>크리스마스를 기다리며</b> (12/17 09:00~12/30 23:59)",
          m: "받은 보상은 <b>12/31 02:00</b>까지 사용·정리 · 12/30 23:59 이후에는 수령 불가", cls: "hot" },
        { t: "🏆 <b>챌린저스 길드 아레나</b> — 주간 대항전 시작(12/24~2027-02-03)",
          m: "주간 정산분은 [주간 보상 받기]로 <b>3/17 23:59</b>까지 · 토너먼트·승부 예측은 <b>2/4~2/14</b>(챌1~3월드) · 참여 캐릭터 지정 <b>1/29 23:50</b> 마감(명의당 1캐릭)" },
        { t: "✂️ <b>여명 완작 갈래면 이 단계는 전부 생략</b>",
          m: "1주차에서 <b>완작</b>을 골랐으면 아래 여명 17성·잠재·주문서·큐브 줄은 건너뛰어요(같은 부위 두 번 지출 금지)" },
        { t: "🎯 목 12/24 — <b>10,000마리 → 17성·잠재 투입</b>",
          m: "17성권 3장 → 여명 3부위 · 주문서·큐브도 같은 날<br>4번째 여명은 <b>출석 17성권 시점</b>에 따라", cls: "hot" },
        { t: "🪙 이 주 구매 — <b>코인샵</b>",
          m: "Day 1 칸 🪙에서 그 주 몫만 · 17성권·브론즈 에디 큐브는 <b>월드 이동 불가</b>" },
        { id: "a_g6_3", lab: "12/31 02:00 만료", item: "크림슨 메카베리 농장",
          use: "280 전용 · <b>12/30 전 280</b>이면 챌섭, 아니면 본섭", icon: "r:mecha_berry_farm", src: "ev", srcName: "쇼케이스 선물", auto: "lv280" },
        { id: "a_g3_1", dep: "dawn-craft", lab: "스타포스", item: "160제 <b>17성권 ×3</b>",
          use: "여명 3부위 17성 (4번째는 출석권 시점) · <b>여명 완작 구매 시 생략</b>", icon: "r:starforce_17", src: "shop", srcName: "일반 챌섭샵", auto: "dawn17" },
        { id: "a_g3_2", dep: "dawn-craft", lab: "출석", item: "17성권 ×1",
          use: "남은 여명 1부위 (<b>시점에 따라 2주차 아님</b>)", icon: "r:starforce_17", src: "winter", srcName: "출석" },
        { id: "a_g3_3", dep: "dawn-craft", lab: "주문서", item: "카르마 놀라운 긍지의 주문서 100%",
          use: "여명 첫 줄 <b>공격력 +6</b>", icon: "r:karma_unique_scroll", src: "winter", srcName: "교역 주화" },
        { id: "a_g3_4", dep: "dawn-craft", lab: "주문서", item: "프리미엄 악공 ×10",
          use: "여명 장신구 주문서", icon: "r:karma_adic_unique_scroll", src: "shop", srcName: "일반 챌섭샵" },
        { id: "a_g3_5", dep: "dawn-craft", lab: "윗잠 등급", item: "카르마 유니크 잠재 주문서 100%",
          use: "여명 윗잠 등급", icon: "r:karma_unique_scroll", src: "winter", srcName: "출석·교역", auto: "dawnPot" },
        { id: "a_g3_6", dep: "dawn-craft", lab: "윗잠 옵션", item: "카르마 명장의 큐브",
          use: "여명 윗잠 옵션 (남은 블랙 큐브로 대체 가능)", icon: "r:cube_meister", src: "shop", srcName: "일반 챌섭샵" },
        { id: "a_g3_7", dep: "dawn-craft", lab: "아래잠", item: "에디셔널 잠재 주문서 100%",
          use: "여명 아래잠 등급", icon: "r:karma_adic_unique_scroll", src: "shop", srcName: "일반 챌섭샵" },
        { id: "a_g3_8", dep: "dawn-craft", lab: "아래잠 옵션", item: "브론즈 에디셔널 큐브 <b>필요 수량만</b>",
          use: "여명 아래잠 에픽 2줄 · ⚠️ <b>필요한 만큼만</b>", icon: "r:karma_bronze_adic_cube", src: "shop", srcName: "일반 챌섭샵" },
        { id: "a_g2_1", lab: "윗잠 등급", item: "200제 카르마 레전드리 잠재 주문서 100%",
          use: "보조무기 · 미트라 엠블렘", icon: "r:karma_legendary_scroll", src: "tier", srcName: "에메랄드", auto: "legSub" },
        { id: "a_g2_2", lab: "윗잠 옵션", item: "카르마 블랙 큐브 ×20",
          use: "보조무기 · 미트라 엠블렘", icon: "r:karma_black_cube", src: "pass", srcName: "프리미엄 패스" },
        { id: "a_g2_3", lab: "윗잠 옵션", item: "카르마 블랙 큐브 ×20",
          use: "보조무기 · 미트라 엠블렘", icon: "r:karma_black_cube", src: "sup", srcName: "상급 챌섭샵" },
        { id: "a_g2_4", lab: "윗잠 옵션", item: "메멘토 골드 / 실버 큐브",
          use: "⚠️ <b>미트라 확보 후에만</b>", icon: "r:memento_gold_cube", src: "shop", srcName: "일반 챌섭샵" },
        { id: "a_g2_5", lab: "아래잠 등급", item: "유니크 에디셔널 잠재 주문서 100%",
          use: "보조무기 · 미트라 엠블렘 아래잠", icon: "r:karma_adic_unique_scroll", src: "winter", srcName: "출석" },
        { id: "a_g2_6", lab: "아래잠 등급", item: "에디셔널 잠재 주문서",
          use: "아래잠 등급 대체 수단", icon: "r:karma_adic_unique_scroll", src: "shop", srcName: "일반 챌섭샵" },
        { id: "a_g2_8", lab: "아래잠 옵션", item: "브론즈 에디셔널 큐브",
          use: "보조무기 아래잠 옵션", icon: "r:karma_bronze_adic_cube", src: "shop", srcName: "일반 챌섭샵" },
        { id: "a_papu", lab: "이벤트 직작", item: "파풀라투스 마크(파풀마)",
          use: "이벤트 직작 <b>눈 임시템</b> → 힐데 게이트(2/19~) 드랍 확인 후 마깃안",
          icon: "r:item_papu_mark", src: "ev", srcName: "이벤트 직작" },
        { id: "a_g4_4", lab: "실버 티어", item: "특수반지 Lv.4 선택권",
          use: "실버 1만점 → <b>리스트레인트 4 / 컨티뉴어스 4</b>", icon: "r:item_restraint_ring", src: "tier", srcName: "실버", auto: "ring4" },
        { id: "a_g4_1", lab: "골드 티어", item: "페어리 하트",
          use: "골드 1.5만점 · <b>상점에서 사지 말 것</b>", icon: "r:fairy_heart", src: "tier", srcName: "골드", auto: "heart" },
        { id: "a_g4_3", lab: "주의", no: true, item: "하트 · 모듈 구매 금지",
          use: "티어 보상과 겹쳐요 — 교역 주화·보안관 골드에서 사면 낭비", icon: "r:plasma_module", src: "buy", srcName: "상점" },
        { t: "💍 <b>마이스터링</b>은 여명 다음",
          m: "여명 17성·유니크 잠재 끝난 뒤 제작 · 남는 주문서가 있어도 <b>여명 먼저</b>" },
        { id: "a_g6_2", lab: "260~350", item: "블루베리 농장",
          use: "패스 입장권 · 30분 1회 = <b>260~269 62~72%(2장이면 1업) · 270~274 32%대(4장) · 275~279 13~18% · 280~284 5.2~7.3% · 285+ 2.59% 이하</b> · <b>260부터</b> 사용(무료 1 + EXP 24 = 최대 25장) · 추가 경험치 미적용", icon: "r:blueberry_farm", src: "pass", srcName: "EXP·무료 패스", auto: "lv270" }
      ]
    },
    {
      key: "w34", from: "2026-12-31", to: "2027-01-13", days: "3~4주차 12/31~1/13",
      period: "12/31(목)~1/13(수) · 3~4주차",
      icon: "🔓", title: "3~4주차 · 제네시스 해방 & 무기 집중",
      sub: "해방 주간 · 유니크 에디셔널 잠재 주문서 · 블랙 큐브 · 화이트 에디셔널 · 심연의 환생의 불꽃 1순위",
      rows: [
        { t: "🎯 목 12/31 — <b>10,000마리 · 해방 후 무기 집중</b>",
          m: "해방 전엔 무기·보조 <b>최소 투자</b> → 해방 후 무기에 몰아넣기<br>"
          + "· 순서: 유니크 에디 주문서 → 블랙 → 화이트 에디 → 심연 불꽃<br>"
          + "· 대적자 코인: <b>2/4까지 7,000개</b> · 총 <b>10,500개</b>는 2/18 벨로나까지", cls: "hot" },
        { id: "t2_farm3", lab: "수령 12/30 23:59", item: "크림슨 메카베리 수령",
          use: "<b>12/31 02:00 만료</b> · <b>280~299</b> 사용(280레벨 이상 300레벨 미만) · 12/30 23:59까지 280", icon: "r:mecha_berry_farm", src: "ev", srcName: "쇼케이스", auto: "lv280" },
        { id: "a_g1_1", lab: "윗잠 등급", item: "200제 카르마 레전드리 잠재 주문서 100%",
          use: "<b>제네시스 무기</b> 윗잠", icon: "r:karma_legendary_scroll", src: "tier", srcName: "사파이어", auto: "gen" },
        { id: "a_g1_5", lab: "아래잠 등급", item: "200제 에디셔널 유니크 잠재 주문서 100%",
          use: "제네시스 무기 아래잠", icon: "r:karma_adic_unique_scroll", src: "tier", srcName: "사파이어", auto: "gen" },
        { id: "a_g1_2", lab: "윗잠 옵션", item: "카르마 블랙 큐브",
          use: "무기 윗잠 옵션", icon: "r:karma_black_cube", src: "tier", srcName: "에메랄드" },
        { id: "a_g1_3", lab: "윗잠 옵션", item: "카르마 블랙 큐브",
          use: "무기 윗잠 옵션", icon: "r:karma_black_cube", src: "tier", srcName: "마스터" },
        { id: "a_g1_6", lab: "아래잠 옵션", item: "카르마 화이트 에디셔널 큐브",
          use: "무기 아래잠 옵션", icon: "r:karma_white_adic_cube", src: "tier", srcName: "다이아" },
        { id: "a_g1_7", lab: "아래잠 옵션", item: "카르마 화이트 에디셔널 큐브",
          use: "무기 아래잠 옵션", icon: "r:karma_white_adic_cube", src: "tier", srcName: "마스터" },
        { id: "a_g1_8", lab: "아래잠 옵션", item: "화이트 에디셔널 큐브 ×20",
          use: "무기 아래잠 옵션", icon: "r:karma_white_adic_cube", src: "sup", srcName: "상급 챌섭샵" },
        { id: "a_g1_10", lab: "추가 옵션", item: "카르마 심연의 환생의 불꽃 ×300",
          use: "무기 추옵 · ⚠️ 우선순위 4개를 산 뒤 <b>남는 코인</b>으로", icon: "r:flame_abyssal", src: "sup", srcName: "상급 챌섭샵" },
        { t: "⛔ 상급 코인 조기 올인 금지",
          m: "먼저: 블랙 → 화이트 에디 → 솔 에르다 → 조각 170개분<br>불꽃 300개·사우나 30장은 <b>남는 코인으로</b>" },
        { id: "a_g4_2", lab: "다이아 티어", item: "플라즈마 하트 모듈",
          use: "페어리 하트 업그레이드", icon: "r:plasma_module", src: "tier", srcName: "다이아" },
        { id: "a_g6_4", lab: "그랜드마스터", item: "솔 야누스 스킬 강화권 (20레벨)",
          use: "그랜드마스터 티어 보상 · 챌섭 6차 스킬 · 공식 이름은 <b>20레벨</b> 강화권 · 사용 전 레벨 0~29에 따라 결과 20~30레벨 · 솔 야누스 스킬 레벨 30 캐릭은 사용 불가", icon: "r:sol_janus", src: "tier", srcName: "그랜드마스터" },
        /* v128 — 티어 보상(20레벨 강화권)과 별개인 1.2.422 「솔 야누스 스킬 지원」 30레벨 줄을 따로 둔다 */
        { id: "a_sol30", lab: "1.2.422 지원", item: "솔 야누스 지원 <b>30레벨</b> (챌섭 전용 · 명의당 1캐릭 · 종료/리프 시 소멸)",
          use: "260+ &amp; [6차] 새로운 힘 완료 · 명의당 1캐릭 고정(변경 불가) · 30레벨 미만만 · 6차 직후 바로 받기 · 지원 중 직접 강화 불가 · 리프하거나 이벤트가 끝나면 원래 레벨로 복귀 · ~2027-03-17 23:59", icon: "r:sol_janus", src: "ev", srcName: "1.2.422" }
      ]
    },
    {
      key: "w58", from: "2027-01-14", to: "2027-02-10", days: "5~8주차 1/14~2/10",
      period: "1/14(목)~2/10(수) · 5~8주차",
      icon: "⚔️", title: "5~8주차 · 세렌~대적자 & 아케인 3부위 18성",
      sub: "세렌(1/21) → 칼로스(1/28) → 대적자(2/4) · 대적자 샵 · 메멘토 18성권",
      rows: [
        { t: "🎯 <b>해방 후 보스 미션</b>",
          m: "세렌 1/21 · 칼로스 1/28 · 대적자 2/4<br>· 대적자 코인 2/4까지 <b>7,000</b> · 총 <b>10,500</b>(2/18)", cls: "hot" },
        { t: "⚖️ <b>세렌·칼로스는 두 가지가 따로</b>",
          m: "① <b>티어 점수용 보스 미션</b> — <b>세렌 노멀 Lv.260</b> · <b>칼로스 이지 Lv.265</b>부터 잡을 수 있고 점수는 티어 탭에서 계산<br>"
            + "② <b>해방 후 주간 미션</b> — 해방 완료 후 <b>세렌 1/21 / 칼로스 1/28</b>부터 열리는 주간 미션(파티 격파 인정). 위 날짜는 ②의 개방일이에요" },
        { t: "🌵 <b>겨울 보약(스페셜 드링크)</b> — SP 200 · 8주",
          m: "주 25 SP × 8주 = <b>200 SP</b> · 8주차는 <b>2/4~2/17</b>(2/11 초기화 없음) · <b>스킬 강화 마감 2/17 23:59</b> · 효과 2/24 23:59까지" },
        { id: "t1_p1", lab: "01/21", item: "세렌", use: "해방 후 미션 시작", icon: "b:세렌", src: "pass", srcName: "해방 후 미션", auto: "boss:세렌" },
        { id: "t1_p2", lab: "01/28", item: "칼로스", use: "이지 1인 격파 (연습 모드 인정)", icon: "b:칼로스", src: "pass", srcName: "해방 후 미션", auto: "boss:칼로스" },
        { id: "t1_p3", lab: "02/04", item: "대적자", use: "코인 2/4까지 <b>7,000</b> · 10,500은 2/18", icon: "b:대적자", src: "jeok", srcName: "해방 후 미션", auto: "boss:대적자" },
        { id: "a_g1_4", lab: "02/04 이후", item: "대적자 블랙 큐브",
          use: "무기 윗잠 마무리", icon: "r:adversary_black_cube", src: "jeok", srcName: "대적자 샵", auto: "boss:대적자" },
        { id: "a_g1_9", lab: "02/04 이후", item: "대적자 화이트 에디셔널 큐브",
          use: "무기 아래잠 마무리", icon: "r:adversary_white_adic_cube", src: "jeok", srcName: "대적자 샵", auto: "boss:대적자" },
        { id: "a_g1_11", lab: "02/04 이후", item: "대적자 심연의 환생의 불꽃",
          use: "무기 추가 옵션 마무리", icon: "r:flame_abyssal", src: "jeok", srcName: "대적자 샵", auto: "boss:대적자" },
        { id: "a_g5_2", lab: "신발·망토·어깨", item: "메멘토 방어구 18성권 ×3",
          use: "아케인 3부위 18성 — 도전자 22성과 <b>같은 부위</b> 택일", icon: "r:starforce_18_memento", src: "tier", srcName: "마스터", auto: "arc18x3" },
        { id: "a_g5_3", lab: "옵션", item: "메멘토 골드 / 실버 큐브",
          use: "아케인 방어구 윗잠", icon: "r:memento_silver_cube", src: "shop", srcName: "일반 챌섭샵" },
        { id: "a_g5_4", lab: "아래잠", item: "브론즈 에디셔널 큐브",
          use: "아케인 방어구 아래잠", icon: "r:karma_bronze_adic_cube", src: "shop", srcName: "일반 챌섭샵" }
      ]
    },
    {
      key: "w913", from: "2027-02-11", to: "2027-03-17", days: "9~13주차 2/11~3/17",
      period: "2/11(목)~3/17(수) · 9~13주차",
      icon: "🎖️", title: "9~13주차 · 카링·벨로나 & 힐데 게이트 · 티어 보상 정리",
      sub: "카링(2/11) · 벨로나(2/18) · 힐데 게이트(2/19~) · 마깃안·거공(힐데 드랍 확인 후) · 티어 보상 회수 · 남은 조각·펫장비",
      rows: [
        { t: "🎯 <b>남은 보스 & 힐데 게이트</b>",
          m: "2/11 카링 · 2/18 벨로나 · 2/19~ <b>힐데 게이트</b><br>· 게이트: 마스터 노멀 · 그랜드마스터(그마) 하드 · 챌린저 익스트림<br>· 🌵 보약 SP 강화는 <b>2/17 23:59 마감</b>(8주차가 2/17까지 이어짐)", cls: "hot" },
        { id: "t1_p4", lab: "02/11", item: "카링", use: "", icon: "b:카링", src: "pass", srcName: "해방 후 미션", auto: "boss:카링" },
        { id: "t1_p5", lab: "02/18", item: "벨로나", use: "", icon: "b:벨로나", src: "pass", srcName: "해방 후 미션", auto: "boss:벨로나" },
        { id: "a_buy_black", lab: "02/19 이후", item: "마력이 깃든 안대 <b>(마깃안)</b>",
          use: "칠흑 눈 · <b>힐데 게이트(2/19~) 드랍 확인 후</b> 완작 구매 (파풀마 교체)",
          opt: "18성 유니크(챌린저는 22성) 완작 · 추옵 <b>120급+</b> · 윗잠 <b>주스탯 21~30%</b> · 에디 <b>에픽 2줄+</b>",
          icon: "r:item_eyepatch", src: "buy", srcName: "옥션" },
        { id: "a_buy_black2", lab: "02/19 이후", item: "거대한 공포 <b>(거공)</b>",
          use: "칠흑 반지 · <b>힐데 게이트(2/19~) 드랍 확인 후</b> · 칠흑 4셋 크뎀 5% (선택)",
          opt: "18~22성 완작 · 윗잠 <b>주스탯 21~30%</b> · 에디 <b>에픽 2줄+</b>",
          icon: "r:item_giant_fear", src: "buy", srcName: "옥션" },
        { id: "a_g6_5", lab: "6차", item: "솔 에르다 조각",
          use: "챌섭 6차 코어 재화", icon: "r:sol_erda_piece", src: "shop", srcName: "일반·상급·출석" },
        { id: "a_eq_22", lab: "버닝 10단계", item: "도전자 방어구 <b>22성</b> 유지",
          use: "아이템 버닝 10단계(힐데 노멀)로 <b>무료</b> — 아케인 18성과 같은 부위 택일", icon: "r:starforce_18_memento", src: "ev", srcName: "아이템 버닝" },
        { id: "a_buy_rucun", lab: "구매", item: "루즈 컨트롤 머신 마크 <b>(루컨마)</b>",
          use: "칠흑 얼굴장식 — <b>완작 구매</b>. 트왈마(여명)를 대체 (챌린저 전용)",
          opt: "22성 완작 · 추옵 <b>120급+</b> · 윗잠 <b>주스탯 27~30%</b> · 에디 <b>공/마 + 주스탯</b>",
          icon: "r:item_rucun", src: "buy", srcName: "옥션" },
        { id: "a_buy_black3", lab: "구매", item: "커포링 · 몽벨 · 고근",
          use: "칠흑 귀고리·벨트·펜던트 — 에스텔라·도미네이터·데브펜 자리를 교체 (챌린저 전용)",
          opt: "22성 완작 · 추옵 <b>110급+(몽벨·고근)</b> · 윗잠 <b>주스탯 27~30%</b> · 에디 <b>에픽 2줄~유니크</b>",
          icon: "r:item_commander_ear", src: "buy", srcName: "옥션" },
        { id: "a_buy_eternal", lab: "구매", item: "에테르넬 <b>모자·상의·하의 중 2~3부위</b>",
          use: "모자·상의·하의(카루타 자리) — 22성 완작 구매, 제네시스 무기와 4세트",
          opt: "22성 완작 · 추옵 <b>120급+</b> · 모자 <b>쿨감 -2초+주스탯</b>(또는 30%) · 상/하의 <b>27~30%</b> · 에디 <b>공/마 2줄</b>",
          icon: "r:item_eternal_hat", src: "buy", srcName: "옥션" },
        { id: "t3_hill", lab: "게이트", item: "힐데 <b>1인</b> 격파",
          use: "게이트 — 마스터 <b>노멀</b> / 그랜드마스터(그마) <b>하드</b> / 챌린저 <b>익스트림</b> (1인)", icon: "b:힐데", src: "boss", srcName: "게이트", auto: "boss:힐데" },
        { id: "a_g4_5", lab: "펫장비", item: "프리미엄 펫 공격력 주문서 ×10",
          use: "펫장비 공격력", icon: "r:karma_unique_scroll", src: "shop", srcName: "일반 챌섭샵" },
        { t: "🎖️ 티어 보상 회수 요약",
          m: "· 브론즈~다이아: 하트·특수반지·플라즈마 → 무기 작업 뒤<br>· 에메~사파: 200제 레전 잠재 → 무기·보조<br>· 마스터: 메멘토 18성권 → 아케인 3부위<br>· <b>티어 보상 수령은 3/25 점검 전</b>까지(이벤트 리스트) · 받은 카르마 잠재·큐브·강화권·심연 불꽃은 <b>3/31 23:59</b>까지 사용 — 영구 보상(솔 에르다 조각·심볼 페인팅·페어리 하트·도전자 훈장/칭호) 제외<br>· 특수 스킬 반지 선택권(3·4레벨)은 <b>3/18 02:00</b> · 직업 변경 세트는 <b>3/17 23:59</b>까지" }
      ]
    },
    {
      key: "wri", from: "2027-03-18", to: "2027-03-31", days: "종료 리프 3/18 점검 후~3/31",
      period: "3/18(목) 점검 후 ~ 3/31(수) 23:59 · 종료 리프",
      icon: "📦", title: "종료 리프 & 서플라이 회수 · 사용 마감",
      sub: "서플라이 수령 ~3/24 23:59 · 종료 리프 3/18 점검 후 시작 ~ 3/31 23:59 · 카르마 아이템 정리",
      rows: [
        { t: "📦 이 주는 <b>목요일 사냥도 없어요</b>",
          m: "3/18 점검 전까지가 육성 · <b>종료 리프는 3/18 점검 후 시작 ~ 3/31 23:59</b>(주간 초기화 없음) → <b>수령·정리만</b>" },
        { id: "t6_supply", lab: "~3/24", item: "챌린저스 서플라이 보상 수령",
          use: "<b>일반 월드에서</b>(3/18 0시부터) · 경험치 93,600 · 조각 520 · 기운 3,120",
          icon: "r:sol_erda_piece", src: "ev", srcName: "시즌 종료", auto: "supply" },
        { t: "⏳ 사용 마감 — 한 번에 같은 날이 아니에요",
          m: "· <b>3/17 23:59</b>: 이벤트 적립 마감 · 챌린저스 직업 변경 세트<br>"
          + "· <b>3/18 02:00</b>: 특수 스킬 반지 선택권(3·4레벨) · 챌린저스 패스 보상 · 대부분의 이벤트 보상<br>"
          + "· <b>3/25 02:00</b>: 제네시스 패스 보상 · 대적자 코인샵 구매분<br>"
          + "· <b>3/31 23:59</b>: <b>티어 보상(카르마 잠재·큐브·강화권·심연 불꽃)</b> 사용 마감 — 영구 보상(솔 에르다 조각·심볼 페인팅·페어리 하트·도전자 훈장/칭호) 제외", cls: "hot" },
        { t: "⏳ 마감 — <b>3/18 02:00</b> · <b>5/26 23:59</b>",
          m: "· 특수반지·선택권: <b>3/18 02:00</b><br>· 도전자 장비(아이템 버닝 PLUS): <b>5/26 23:59</b> · 장비 성장 가능 기간은 3/17 23:59까지" },
        { t: "🎖️ 일반 월드 수령분",
          m: "에메·사파 <b>200제 레전 잠재·에디 유니크</b>는 일반 월드에서도 수령" },
        { t: "⚠️ 카르마(교환 불가) 아이템은 <b>월드 이동 불가</b>",
          m: "챌섭에서 만든 카르마 강화권·큐브·불꽃은 리프해도 못 가져가요. 상점에서 산 메멘토·브론즈 에디 큐브·160제 17성권도 챌린저스 월드 전용이고, 티어 보상 카르마 아이템은 <b>3/31 23:59</b>까지 안에 다 쓰세요.", cls: "hot" }
      ]
    }
  ];

  /* ── 38차 — 코인·주화 가격에 재화 단위를 붙인다 (4,000 / 150 → 4,000 교역 주화 / 150 교역 주화) ── */
  function shopPriceText(r, g) {
    var pr = String((r && r.price) || "");
    if (!pr) return "";
    var u = (g && g.unit) || "";
    if (!u) return pr;
    if (pr.indexOf("/") >= 0) {
      var parts = pr.split("/");
      for (var k = 0; k < parts.length; k++) parts[k] = parts[k].trim() + " " + u;
      return parts.join(" / ");
    }
    return u + " " + pr;
  }
  /* 가격 문자열("4,000 / 150" · "3,000 ×3" · "20") → 코인 숫자 배열 */
  function priceNums(pr) {
    var out = [], parts = String(pr || "").split("/"), i;
    for (i = 0; i < parts.length; i++) {
      var s = parts[i].trim();
      if (!s) continue;
      var m = s.match(/^([\d,]+)(?:\s*[×x\u00d7]\s*([\d,]+))?$/);
      if (!m) continue;
      var unit = Number(m[1].replace(/,/g, "")), qty = m[2] ? Number(m[2].replace(/,/g, "")) : 1;
      if (isFinite(unit) && unit > 0) out.push(unit * (isFinite(qty) && qty > 0 ? qty : 1));
    }
    return out;
  }
  /* 가격이 "4,000 / 150"처럼 두 갈래면 택1 — 합계에서는 뺀다(둘 다 사는 게 아님) */
  function shopRowIsPick(r) { return String((r && r.price) || "").indexOf("/") >= 0; }
  /* 코인샵 한 그룹의 1회분 합계 — 택1(가격 둘 중 하나)·미공개(빈 가격) 줄은 빼고 더한다 */
  function shopGroupTotal(g) {
    var t = 0, i, j, a;
    for (i = 0; i < (g.rows || []).length; i++) {
      if (shopRowIsPick(g.rows[i])) continue;
      a = priceNums(g.rows[i].price);
      for (j = 0; j < a.length; j++) t += a[j];
    }
    return t;
  }
  function shopGroupPickN(g) {
    var n = 0, i;
    for (i = 0; i < (g.rows || []).length; i++) if (shopRowIsPick(g.rows[i])) n++;
    return n;
  }
  /* 앱 계산 기준 코인 획득 — 계산기 엔진(challengers.coinPlan)의 **지금 목표 루트** 값을 써요.
     · v122 까지는 이론상 최대치(max.coin = 87,000 / 상급 620)를 '획득'처럼 적어,
       추천(46,200·81,100)·계산기·코인샵이 서로 다른 숫자를 보였다 (P0 · 2026-12-17 v123).
     · 이제 세 화면 모두 같은 숫자: 일반 코인 획득 = 레벨+보스 + 주간·시즌 미션 최대. */
  function coinMax() {
    var G = goalCtx(), key = (G && G.key) || "gm285";
    var C = CALC();
    if (C && C.challengers && typeof C.challengers.coinPlan === "function") {
      try {
        var cp = C.challengers.coinPlan(key);
        if (cp) return { coin: int(cp.coin, 46200), advanced: int(cp.adv, 250), advMax: int(cp.advMax, 620),
          missionCoin: int(cp.mission, 34900), all: int(cp.all, 81100), level: int(cp.level, 285), key: key };
      } catch (eCp) {}
    }
    return { coin: 46200, advanced: 250, advMax: 620, missionCoin: 34900, all: 81100, level: 285, key: key };
  }

  /* 필수 구매 — 그룹마다 접이식(.c5r-acc) 한 칸. rows: { name, price, use, icon, id } */
  var SHOP = [
    {
      key: "trade", icon: "🧪", title: "교역 주화 상점", chip: "매주 목 리셋",
      sub: "화이트 아르크스 · 오른쪽 = 교역 주화", unit: "교역 주화",
      rows: [
        { name: "성장샵 <b>심볼 · 코어 젬스톤</b>", price: "", use: "1순위 · 목요일 1만 마리 직후", icon: "e:🔮", id: "c_tr_growth" },
        { name: "강화샵 <b>이벤링 레전잠재 · 골드큐브</b>", price: "4,000 / 150", use: "이벤트 링 2개(보스용 주스탯·사냥용 드메)", icon: "e:💍", id: "c_tr_ring" }
      ],
      note: "하트·플라즈마 모듈은 <b>티어 보상과 중복</b> → 여기서 사지 않음"
    },
    {
      key: "sheriff", icon: "🎖️", title: "보안관 뱃지 상점", chip: "월드별 적립",
      sub: "브론즈 · 실버 · 골드 · 오른쪽 = 보안관 뱃지", unit: "보안관 뱃지",
      rows: [
        { name: "브론즈 <b>선택 심볼 · 4배 쿠폰 · 블랙 서큘레이터</b>", price: "100", use: "어빌 레전 3줄까지 노릴 때 서큘레이터", icon: "e:🔮", id: "c_sh_bronze" },
        { name: "실버 <b>악공 · 긍지 · 펫 공격력 주문서</b>", price: "", use: "여명 장신구 · 펫장비 작", icon: "e:📜", id: "c_sh_silver" },
        { name: "골드 <b>블랙 · 화이트 에디 큐브 · 심연 불꽃</b>", price: "", use: "유니크→레전 등업용", icon: "r:karma_black_cube", id: "c_sh_gold" }
      ]
    },
    {
      key: "normal", icon: "🛒", title: "일반 챌린저스 샵", chip: "코인",
      sub: "오른쪽 = 개당 일반 코인", unit: "일반 코인",
      rows: [
        { name: "160제 17성권", price: "3,000 ×3", use: "여명 3부위 17성 (4번째는 출석권 시점)", icon: "r:starforce_17", id: "c_17star" },
        { name: "프리미엄 악공 주문서", price: "1,000 ×10", use: "여명 장신구 주문서", icon: "e:📜", id: "c_pjak" },
        { name: "프리미엄 펫 공격력 주문서", price: "1,000 ×10", use: "펫장비 공격력", icon: "e:📜", id: "c_pfet" },
        { name: "조각", price: "40 ×500", use: "6차 코어 재화", icon: "r:sol_erda_piece", id: "c_jogak" },
        { name: "브론즈 에디 큐브", price: "20", use: "여명 아래잠 에픽 2줄 · ⚠️ <b>대량 구매 금지</b>", icon: "r:karma_bronze_adic_cube", id: "c_bronze" },
        { name: "메멘토 실버 / 골드", price: "50 / 100", use: "미트라 엠블렘 윗잠 · ⚠️ <b>미트라 확보 후</b>", icon: "r:memento_gold_cube", id: "c_mem_s" },
        { name: "에디셔널 잠재 주문서 · 에픽 잠재 부여 100%", price: "150", use: "여명 윗잠·아래잠 부여", icon: "e:📜", id: "c_ejam" }
      ]
    },
    {
      key: "advanced", icon: "💈", title: "상급 챌린저스 샵", chip: "시즌5 확대",
      sub: "오른쪽 = 개당 상급 코인", unit: "상급 코인",
      /* 구매 순서 = 우선순위 그대로: 블랙 → 화이트 → 솔 에르다 → 조각 170개분 → 심연 불꽃 → VIP 사우나 */
      rows: [
        { name: "카르마 블랙 큐브 <b>1순위</b>", price: "1 ×20", use: "제네시스 무기 · 보조 · 여명 윗잠", icon: "r:karma_black_cube", id: "c_s_black" },
        { name: "카르마 화이트 에디셔널 큐브 <b>2순위</b>", price: "2 ×20", use: "같은 부위 아래잠", icon: "r:karma_white_adic_cube", id: "c_s_whitedi" },
        { name: "솔 에르다 <b>3순위</b>", price: "3 ×30", use: "6차 재화", icon: "r:sol_erda", id: "c_s_sole" },
        { name: "조각 <b>4순위</b> — 170개분", price: "1 ×20", use: "10개×17 = <b>170개</b> 먼저(최대 200개)", icon: "r:sol_erda_piece", id: "c_s_jogak" },
        { name: "심연의 환생의 불꽃", price: "1 ×300", use: "추옵 · ⚠️ <b>위 4개 뒤 남는 코인</b>", icon: "r:flame_abyssal", id: "c_s_sim" },
        { name: "VIP 사우나", price: "5 ×30", use: "경험치 · ⚠️ <b>282·284까지 보류</b>", icon: "e:♨️", id: "c_s_sauna" }
      ]
    },
    {
      key: "winter", icon: "❄️", title: "화이트 아르크스 출석·이벤트", chip: "주 5회",
      sub: "출석 · 교역 주화",
      rows: [
        { name: "17성권", price: "", use: "여명 남은 한 부위 (지급 시점에 따라 2주차 확정 아님)", icon: "r:starforce_17", id: "c_ev_17" },
        { name: "카르마 유니크 잠재 주문서", price: "", use: "여명 윗잠 등급", icon: "r:karma_unique_scroll", id: "c_ev_yujam" },
        { name: "유니크 에디셔널 잠재 주문서", price: "", use: "여명 아래잠 등급", icon: "r:karma_adic_unique_scroll", id: "c_ev_uniq" },
        { name: "카르마 블랙 큐브 · 화이트 에디셔널 큐브", price: "", use: "여명 윗잠 · 아래잠 옵션", icon: "r:karma_black_cube", id: "c_ev_black" },
        { name: "조각", price: "", use: "6차 코어", icon: "r:sol_erda_piece", id: "c_ev_jogak" }
      ]
    }
  ];

  /* 공식 링크 — 2026-12-17 1.2.422 본섭 직링크(전부 직접 열어 확인)
     · 목록 URL 대신 업데이트 본문·이벤트 본문으로 바로 보내요.
     · 이벤트 id는 12/17 진행 중 이벤트 목록의 실제 링크에서 확인. */
  function evUrl(id) { return "https://maplestory.nexon.com/News/Event/Ongoing/" + id; }
  var LINKS = {
    updEvent: "https://maplestory.nexon.com/news/update/819",
    updContent: "https://maplestory.nexon.com/news/update/818",
    updMechanic: "https://maplestory.nexon.com/news/update/817",
    notice: "https://maplestory.nexon.com/News/Notice/All/150611",
    noticeSelection: "https://maplestory.nexon.com/News/Notice/All/150613",
    hildeNotice: "https://maplestory.nexon.com/News/Notice/All/150712",
    ch1Notice: "https://maplestory.nexon.com/News/Notice/All/150734",
    event: evUrl(1449),
    arena: evUrl(1448),
    hilde: evUrl(1447),
    goldrich: evUrl(1430),
    sauna: evUrl(1428),
    christmas: evUrl(1427),
    whiteArks: evUrl(1436),
    snowRush: evUrl(1434),
    tradeShop: evUrl(1433),
    dvaSignal: evUrl(1439),
    dvaMeka: evUrl(1438),
    warmup: evUrl(1437)
  };

  /* ═══════════════════════════════════════════════════════════════════
   * 7. 3번 탭 — ⚔️ 보스·해방
   * ═══════════════════════════════════════════════════════════════════ */
  function schedBody(ctx) {
    var d = charData(ctx), s = sched(ctx), h = "";

    if (!s) {
      h += emptyBox("닉네임을 등록하면 채워져요",
        "챌린저스 캐릭터를 만든 뒤 위 입력창에 닉네임을 넣으면 <b>이번 주 잡은 보스 · 남은 결정석 칸</b>이 인게임 스케줄러 기준으로 자동 표시돼요.");
      h += '<div class="c5r-tile3">'
        + '<div class="t"><b>12</b><span>캐릭터당 주 결정석</span></div>'
        + '<div class="t"><b>90</b><span>메이플ID당 주</span></div>'
        + '<div class="t"><b>목</b><span>주간 초기화 0시</span></div>'
        + "</div>";
      return h;
    }

    var left = Math.max(0, int(s.weekly_limit, 0) - int(s.weekly_clears, 0));
    var pct = int(s.weekly_limit, 0) ? int(s.weekly_clears, 0) / int(s.weekly_limit, 0) * 100 : 0;
    h += '<div class="c5r-big">'
      + '<div class="n"><b>' + int(s.weekly_clears, 0) + "</b><span>/ " + int(s.weekly_limit, 0) + "</span></div>"
      + '<div class="m">이번 주 결정석'
      + (int(s.weekly_limit, 0)
          ? (left ? " · <b>" + left + "칸 남음</b>" : " · <b>이번 주 12칸 모두 사용</b>")
          : " · <b>스케줄러에 등록된 주간 보스가 없어요</b>")
      + (s.date ? " · " + esc(s.date) + " 기준" : "") + "</div>"
      + "</div>"
      + bar(pct, left ? "" : "full");

    var cl = clearedListMerged(ctx);
    if (cl.length) {
      /* v180 — 잡은 보스 목록은 기본 접힘 아코디언(헤더/토글 클릭 시 펼침 · 12/12 + 게이지 바는 그대로 보임) */
      var clRows = "";
      for (var i = 0; i < cl.length; i++) {
        var p = cl[i], nm = p.name || "", df = p.diff || "";
        clRows += '<div class="c5r-brow">'
          + '<span class="c5r-ico">' + ic("b:" + nm, df) + "</span>"
          + '<div class="c5r-body"><div class="c5r-t">' + esc(nm) + "</div>"
          + '<div class="c5r-u">' + (HILDE_KR[df] || DIFF_KR(df) || df) + "</div></div>"
          + '<div class="c5r-right">' + cutChip(nm, df) + '<span class="c5r-chip ok">격파</span></div></div>';
      }
      var clSum = '<span class="c5r-acc-h"><span class="c5r-acc-t">잡은 보스 <b>' + cl.length + '</b>종</span>'
        + '<span class="c5r-hs">자동 판정 · 클리어 입력</span><span class="tot c5r-tgl"></span></span>';
      h += toggleDetails(clSum, clRows, false, "c5r-sched-acc");
    } else {
      h += note("이번 주 격파 기록 없음 — 스케줄러에 <b>등록한 보스만</b> 집계돼요");
    }
    var reg = s.registered_weekly || [];
    if (reg.length) {
      h += '<div class="c5r-chips"><span class="lb">등록</span>';
      for (var r = 0; r < reg.length && r < 10; r++) h += chip(esc(reg[r]));
      if (reg.length > 10) h += chip("+" + (reg.length - 10));
      h += "</div>";
    }
    if (d && d.liberation && d.liberation.auto_traces) {
      h += note("이번 주 격파 자동 흔적 <b>" + comma(d.liberation.auto_traces) + "</b> ("
        + esc(d.liberation.auto_basis || "1인 격파 기준") + ") · 아래 해방 계산기에 자동 반영");
    }
    return h;
  }
  function DIFF_KR(d) {
    return { easy: "이지", normal: "노멀", hard: "하드", chaos: "카오스", extreme: "익스트림", destiny: "데스티니", champion: "챔피언",
      "노말": "노멀", "하드": "하드", "카오스": "카오스", "이지": "이지", "익스트림": "익스트림" }[d] || d;
  }
  /* v268 — 보스컷 타일 난이도 리본: 실제 인게임 영문 표기(EASY·NORMAL·HARD·CHAOS·EXTREME·DESTINY·CHAMPION) */
  var DIFF_EN_KEY = { "이지": "easy", "노말": "normal", "노멀": "normal", "하드": "hard", "카오스": "chaos", "익스트림": "extreme", "익스": "extreme",
    "데스티니": "destiny", "챔피언": "champion", easy: "easy", normal: "normal", hard: "hard", chaos: "chaos", extreme: "extreme", destiny: "destiny", champion: "champion" };
  var DIFF_EN_LABEL = { easy: "EASY", normal: "NORMAL", hard: "HARD", chaos: "CHAOS", extreme: "EXTREME", destiny: "DESTINY", champion: "CHAMPION" };
  function diffKeyOf(d) { var s = String(d == null ? "" : d).trim(); return DIFF_EN_KEY[s] || s.toLowerCase(); }
  function diffEnOf(d) { var k = diffKeyOf(d); return DIFF_EN_LABEL[k] || String(d == null ? "" : d).toUpperCase(); }

  /* 목표 티어별 루트 — 목표보다 낮은 루트는 「이미 달성」으로 접고, 바로 다음 목표만 펼침 후보로 둔다 */
  var ROUTE_ORDER = [
    { key: "grand", label: "그랜드마스터", need: 110000, gate: "하드 힐데 1인", rank: 4 },
    { key: "challenger", label: "챌린저", need: 150000, gate: "익스트림 힐데 1인", rank: 5 }
  ];   /* v208 — 목표 티어에서 에메랄드·다이아·마스터 루트 제거 */
  function routeRank(key) {
    if (key === "gm281" || key === "gm285") return 4;
    for (var i = 0; i < ROUTE_ORDER.length; i++) if (ROUTE_ORDER[i].key === key) return ROUTE_ORDER[i].rank;
    return 4;
  }
  /* 프리셋 키 — C5_CALC 의 PRESETS 키(emerald · diamond · master · gm281 · gm285 · challenger)에 맞춤
     · 예전엔 grand 를 "grandmaster" / "grandmaster281" 로 찾아 **그 키의 프리셋이 없어 그랜드마스터 루트가 통째로 빠졌다**
       (목표를 무엇으로 두든 다음 목표인 그랜드마스터 조합이 안 보였어요) */
  function routePre(key, goalKey) {
    if (key === "grand") return goalKey === "gm281" ? "gm281" : "gm285";
    return key;
  }
  /* ═══════════════════════════════════════════════════════════════════
   * v154 — 보스 타일 상세 팝업 (maplescouter 「선택받은 세렌」 팝업 구성)
   *   · 난이도 뱃지 + 보스 이름 + 인원수 · 결정석 가격 · 보스/유저 레벨·포스와 배율
   *   · 최종뎀 반감 % · 헥사환산(보스컷) 배율·요구 헥사환산·남은 환산
   * ═══════════════════════════════════════════════════════════════════ */
  var BI_CRYSTAL_ALIAS = { "가엔슬": "가디언 엔젤 슬라임", "블러디 퀸": "블러디퀸", "흉성": "찬란한 흉성",
    "찬란한 흉성": "찬란한 흉성", "대적자": "최초의 대적자", "칼로스": "감시자 칼로스", "세렌": "선택받은 세렌" };
  function biCrystalOf(name) {
    try {
      var CR = root.C5_CALC && root.C5_CALC.crystals;
      if (!CR) return null;
      var all = (CR.WEEKLY || []).concat(CR.MONTHLY || []);
      var nm = String(name || "").replace(/^.*? /, "");
      var want = BI_CRYSTAL_ALIAS[nm] || nm;
      var i;
      for (i = 0; i < all.length; i++) if (all[i].name === want) return all[i];
      for (i = 0; i < all.length; i++) if (all[i].name.indexOf(want) >= 0 || want.indexOf(all[i].name) >= 0) return all[i];
    } catch (e) {}
    return null;
  }
  function biInfo(name, diff) {
    var S = SPEC(), out = { name: String(name || ""), diff: String(diff || ""), ok: false };
    try { out.diffKr = (root.C5_CALC && root.C5_CALC.cw && root.C5_CALC.cw.diffLabel) ? root.C5_CALC.cw.diffLabel(diff) : DIFF_KR(diff); } catch (e) { out.diffKr = DIFF_KR(diff); }
    if (!S || (S.ready && !S.ready())) return out;
    var c = null;
    try { c = S.cutBadge(name, diff); } catch (e) { c = null; }
    if (!c) return out;
    out.ok = true; out.cut = c;
    out.pct = c.pct; out.ratio = c.ratioRaw; out.req = c.req;
    out.verdict = c.verdict; out.cls = c.cls; out.blocked = c.blocked; out.label = c.label;
    out.bossFull = c.boss || (out.diffKr + " " + name);
    out.base = String(out.bossFull).replace(/^(익스트림|카오스|하드|노말|이지)\s+/, "");
    out.lv = (c.bossLv != null ? c.bossLv : c.lv); out.force = c.force; out.kind = c.kind;
    out.party = c.party || 1;
    out.lvMult = c.lvMult; out.forceMult = c.forceMult; out.forceMax = c.forceMax;
    out.lvRatio = c.lvRatio; out.forceRatio = c.forceRatio; out.totalRatio = c.totalRatio;
    out.lvBadge = c.lvBadge; out.fBadge = c.fBadge;
    var fi = null; try { fi = S.force ? S.force() : null; } catch (e) { fi = null; }
    out.userLv = 0; try { out.userLv = S.level ? S.level() : 0; } catch (e) {}
    if (!out.userLv) { try { var ch = root.CH5 && root.CH5.state && root.CH5.state.data; out.userLv = num(ch && ch.level); } catch (e) {} }
    out.userArc = num(fi && fi.arc); out.userAut = num(fi && fi.aut);
    out.userForce = out.kind === "arc" ? out.userArc : out.userAut;
    out.forceName = out.kind === "arc" ? "아케인포스" : "어센틱포스";
    try { out.hexa = num(S.spec() && S.spec().hexa); } catch (e) { out.hexa = 0; }
    var cr = biCrystalOf(out.base || name);
    if (cr) {
      out.crystalName = cr.name; out.crystalMaxParty = cr.maxParty;
      try { out.crystal = (root.C5_CALC.crystals.price)(cr, out.diffKr); } catch (e2) { out.crystal = 0; }
      /* v231 — 결정석 maxParty 로 컷의 party 를 덮지 않아요. 챔피언 스우(party 1)가 결정석 「스우 · 최대 2인」으로
         덮여 👥 2 로 보였어요 → 인원은 컷이 정한 값을 그대로 보여요(1인 전용 보스 = 👥 1). */
      if (!c.party && cr.maxParty) out.party = cr.maxParty;
    }
    if (!out.party) out.party = 1;
    return out;
  }
  function bossDetailHtml(name, diff) {
    var I = biInfo(name, diff), c = I.cut || {};
    var h = '<div class="c5bi-hd">'
      + '<span class="c5bi-diff d-' + esc(String(I.diff || "").toLowerCase()) + '">' + esc(String(I.diff || "").toUpperCase()) + '</span>'
      + '<b>' + esc(I.crystalName || I.base || I.name) + '</b>'
      + '<em class="c5bi-party" title="파티 인원">👥 ' + esc(String(I.party || 1)) + '</em>'
      + '<button type="button" class="c5bi-x" data-c5bi-close="1" aria-label="닫기">✕</button></div>';
    if (!I.ok) {
      h += '<div class="c5bi-none">이 보스의 컷(요구 헥사환산) 정보가 아직 없어요.</div></div>';
      return h;
    }
    if (I.crystal) {
      h += '<div class="c5bi-cry"><span>💠 결정석</span><b>' + esc(comma(I.crystal)) + ' 메소</b></div>';
    }
    var reductionPct = Math.max(0, (1 - num(I.totalRatio, 1)) * 100);
    var lvPct = Math.round(num(I.lvMult, 1.2) * 1000) / 10;
    var fPct = Math.round(num(I.forceMult, 1) * 1000) / 10;
    h += '<div class="c5bi-tbl">'
      + '<div class="c5bi-r c5bi-rh"><span></span><span>보스</span><span>유저</span><span>배율</span></div>'
      + '<div class="c5bi-r"><span>레벨</span><span>' + esc(String(I.lv || "—")) + '</span><span>' + esc(String(I.userLv || "—")) + '</span>'
      + '<span class="' + (I.lvBadge ? "no" : "ok") + '">' + esc(lvPct ? String(lvPct).replace(/\.0$/, "") + "%" : "—") + '</span></div>'
      + '<div class="c5bi-r"><span>' + esc(I.forceName) + '</span><span>' + esc(String(I.force || 0)) + '</span><span>' + esc(String(I.userForce || 0)) + '</span>'
      + '<span class="' + (I.fBadge ? "no" : "ok") + '">' + esc(I.force > 0 ? String(fPct).replace(/\.0$/, "") + "%" : "없음") + '</span></div>'
      + '</div>';
    if (reductionPct > 0.005) {
      h += '<div class="c5bi-red">최종뎀 ' + esc((Math.round(reductionPct * 100) / 100).toFixed(2).replace(/0$/, "").replace(/\.$/, "")) + '% 반감 받는 중'
        + (I.lvBadge ? ' <i>LV</i>' : '') + (I.fBadge ? ' <i>F</i>' : '') + '</div>';
    } else {
      h += '<div class="c5bi-full">풀 배율 — 레벨 ' + esc(String(lvPct).replace(/\.0$/, "")) + '% · ' + esc(I.forceName) + ' ' + esc(String(fPct).replace(/\.0$/, "")) + '%</div>';
    }
    if (I.blocked) {
      h += '<div class="c5bi-lock">🔒 입장 조건 — ' + esc(I.label || "") + '</div>';
    }
    h += '<div class="c5bi-cut">'
      + '<div><span>헥사환산 배율 (보스컷)</span><b class="' + (I.ratio >= 1 ? "ok" : "no") + '">' + esc(I.pct || "—") + '</b></div>'
      + '<div><span>판정</span><b>' + esc(I.verdict || "—") + '</b></div>'
      + '<div><span>요구 헥사환산</span><b>' + esc(I.req ? comma(I.req) : "—") + '</b></div>'
      + (I.hexa ? '<div><span>내 헥사환산</span><b>' + esc(comma(I.hexa)) + '</b></div>' : '')
      + (I.hexa && I.req ? '<div><span>' + (I.hexa >= I.req ? "여유" : "남은 헥사환산") + '</span><b>' + esc(comma(Math.abs(I.req - I.hexa))) + '</b></div>' : '')
      + '</div>';
    h += '<div class="c5bi-ft">레벨 배율 ' + esc(String(lvPct).replace(/\.0$/, "")) + '% / 최대 120% · ' + esc(I.forceName) + ' 배율 ' + esc(String(fPct).replace(/\.0$/, "")) + '% / 최대 ' + esc(String(Math.round(num(I.forceMax, 1.25) * 100))) + '% 를 반영한 배율이에요.</div>';
    h += '</div>';
    return h;
  }
  function closeBossInfo() {
    try {
      var el = DOC && DOC.getElementById("c5binfo");
      if (el) { el.classList.remove("open"); el.innerHTML = ""; }
    } catch (e) {}
  }
  function openBossInfo(name, diff) {
    if (LAST_CTX && LAST_CTX.rerender) { /* 화면은 루트에서 직접 그려요 */ }
    try {
      if (!DOC || !DOC.body) return;
      var el = DOC.getElementById("c5binfo");
      if (!el) { el = DOC.createElement("div"); el.id = "c5binfo"; el.className = "c5binfo-ov"; DOC.body.appendChild(el); }
      el.innerHTML = '<div class="c5binfo-box" role="dialog" aria-label="보스 상세 정보">' + bossDetailHtml(name, diff) + '</div>';
      el.classList.add("open");
    } catch (e) {}
  }
  function onBossInfoClick(e) {
    try {
      var t = e && e.target;
      if (!t || !t.closest) return;
      var cl = t.closest("[data-c5bi-close]");
      if (cl) { e.preventDefault && e.preventDefault(); closeBossInfo(); return; }
      if (t.closest(".c5binfo-ov") && !t.closest(".c5binfo-box")) { closeBossInfo(); return; }
      var b = t.closest("[data-c5bi]");
      if (b) {
        var raw = String(b.getAttribute("data-c5bi") || "");
        var i = raw.indexOf("|");
        if (i > 0) { e.preventDefault && e.preventDefault(); openBossInfo(raw.slice(0, i), raw.slice(i + 1)); }
      }
    } catch (err) {}
  }

  function routeBody(ctx) {
    var C = CALC(), P = presets(), h = "";
    var done = clearIdxMerged(ctx);       /* v152 — API 스케줄러 ∪ 현황판 «클리어 보스 입력» 색인 */
    var G = goalCtx(), gk = G.key || "gm285", gRank = routeRank(gk);
    var d = charData(ctx);
    var gw = !!(d && d.world && String(d.world).indexOf("챌린저스") < 0 && d.manualOnly !== true);
    var from = Math.max(4, gRank), to = Math.min(5, gRank + 1), order = [], i;
    for (i = 0; i < ROUTE_ORDER.length; i++) {
      var o = ROUTE_ORDER[i];
      if (o.rank < from || o.rank > to) continue;
      order.push({ key: routePre(o.key, gk), label: o.label, need: o.need, gate: o.gate,
        open: o.rank === gRank, achie: o.rank < gRank, next: o.rank === gRank + 1 });
    }
    if (!P || !C || !C.challengers) {
      if (gw) {
        h += note("🌐 <b>일반 월드 캐릭터</b>라 챌린저스 티어·점수·게이트를 계산하지 않아요 — 아래 <b>🗓️ 주차별 보스 일정(현재 캐릭터 기준)</b>을 보세요.");
      } else {
        h += note("계산 모듈(C5_CALC)이 붙으면 <b>점수 · 코인 · 루트</b>가 자동으로 채워져요. "
          + "지금은 요약만: 에메랄드 30,000 · 다이아 50,000 · 마스터 70,000(노멀 힐데) · 그랜드마스터 110,000(하드 힐데) · 챌린저 150,000(익스트림 힐데).");
      }
      return h;
    }
    h += note(gw
      ? "🌐 <b>미참여 — 티어·점수 해당 없음</b> · <b>일반 월드 캐릭터</b> — 아래 보스 조합은 <b>챌린저스 티어 참고표</b>이고, 이 캐릭터의 <b>목표가 아니에요</b>. "
        + "챌린저스 점수·코인·힐데 게이트 조건은 이 캐릭터에 해당하지 않아 표시하지 않아요 — "
        + "해방에 필요한 보스는 아래 <b>🗓️ 주차별 보스 일정(현재 캐릭터 기준)</b>을 보세요."
      : "지금 목표 <b>" + esc(goalText(G) || gk) + "</b> 기준이에요<br>아래 루트는 목표를 채우는 <b>최소 보스 조합</b> · 낮은 루트는 「이미 달성」으로 접혔어요<br>회색 행 = 이 루트에서 안 잡는 보스");
    var hitIds = {}, hitN = 0;
    for (var k = 0; k < order.length; k++) {
      var o = order[k], pr = P[o.key];
      if (!pr) continue;
      /* 프리셋 레벨이 목표 프로필보다 낮을 수 있다(마스터 프리셋 Lv.280 vs 목표 Lv.282).
         낮은 레벨로 계산하면 마스터 70,000점에서 68,400점이 나와 "이미 달성"처럼 보였다 →
         두 값 중 높은 레벨(목표 프로필 레벨)로 계산한다 */
      var lvp = Math.max(int(pr.level, 0), int((G.prof && G.prof.lv) || 0));
      var res;
      try { res = C.challengers.calc({ level: lvp, exp: pr.exp || 0, bosses: pr.bosses }); } catch (e) { continue; }
      var rows = res.bossRows || [], body = '<div class="c5r-scgrid">';
      var total = int(res.totalPoint, 0);
      var S = SPEC();
      var specReady = !!(S && (!S.ready || S.ready()));
      for (var j = 0; j < rows.length; j++) {
        var b = rows[j];
        var has = !!b.diff;
        var clr = has ? routeCleared(done, b) : "";
        if (clr && !hitIds[b.id]) { hitIds[b.id] = 1; hitN++; }
        var c = (has && specReady) ? null : null;
        if (has && specReady) { try { c = S.cutBadge(b.name, b.diff); } catch (e) { c = null; } }
        var r = c && typeof c.ratio === "number" ? c.ratio : -1;
        var cardCls = "", pillCls = "s-no", pctCls = "s-no",
          /* 일반 월드 — 챌린저스 코인 수급은 이 캐릭터에 없다 → 코인 칩을 달지 않는다 (v129) */
          pillTxt = has ? (gw ? "" : ("코인 " + comma(b.coin))) : "안 잡음";
        if (has && c) {
          /* v172 — maplescouter 판정 밴드(tone) 그대로: 색·문구를 c.tone/c.label 에서만 가져와요 */
          var tm2 = ({ gray: ["s-no", "s-no", "s-no"], purple: ["s-party", "s-pmin", "s-party"], blue: ["s-party", "s-party", "s-party"], orange: ["s-min", "s-min", "s-min"], green: ["s-ok", "s-ok", "s-ok"], red: ["s-over", "s-over", "s-over"] })[c.tone || (c.cls === "no" ? "gray" : (c.cls === "party" ? "blue" : "green"))] || ["s-no", "s-no", "s-no"];
          cardCls = tm2[0]; pillCls = tm2[1]; pctCls = tm2[2]; pillTxt = c.label || "불가능";
        } else if (has) {
          cardCls = "s-over"; pillCls = "s-over"; pctCls = "s-over";
        }
        var dk = has ? diffKeyOf(b.diff) : "", dEn = has ? diffEnOf(b.diff) : "";
        var tintCls = (has && dk === "destiny") ? " s-destiny" : ((has && dk === "champion") ? " s-champion" : "");
        /* v154 — 레벨 반감(LV)·포스 반감(F) 빨간 뱃지 + v172 — S(심볼)·N(배율 변경) 뱃지 + 누르면 보스 상세 정보 팝업 */
        var lvB = !!(c && c.lvBadge), fB = !!(c && c.fBadge), sB = !!(c && c.sBadge), nB = !!(c && c.nBadge);
        var flagH = '';
        if (has && specReady && c) {
          if (lvB) flagH += '<span class="c5r-scflag lv" title="레벨로 인한 데미지 손실이 있어요 — 보스 레벨 ' + esc(String(c.bossLv != null ? c.bossLv : (c.lv || 0))) + ' vs 내 Lv.' + esc(String(S.level ? S.level() : (d && d.level) || 0)) + ' · 레벨 배율 ' + esc(String(Math.round(num(c.lvMult, 1.2) * 100))) + '%">LV</span>';
          if (sB) flagH += '<span class="c5r-scflag s" title="해당 지역 심볼이 최고 레벨이 아니에요 · 일반적으로 불가능한 포스 뽕을 받고 있어요">S</span>';
          if (fB) flagH += '<span class="c5r-scflag f" title="포스로 인한 데미지 손실이 있어요 — 요구 ' + esc(String(c.force || 0)) + ' · 포스 배율 ' + esc(String(Math.round(num(c.forceMult, 1) * 100))) + '%">F</span>';
        }
        body += '<div class="c5r-sccard ' + cardCls + tintCls + (has ? "" : " off") + (clr ? " is-clr" : "") + (has ? " c5r-tap" : "") + '"'
          + (has ? ' role="button" tabindex="0" data-c5bi="' + esc(b.name) + '|' + esc(String(b.diff || "")) + '"' : '')
          + ' title="' + esc(b.name + (has ? " " + DIFF_KR(b.diff) : "")) + '">'
          + '<div class="c5r-scimg">' + ic("b:" + b.name, has ? DIFF_KR(b.diff) : "")
          + (clr ? '<span class="c5r-scdone">✓ ' + esc(clr) + '</span>' : '')
          + (flagH ? '<span class="c5r-scflags">' + flagH + '</span>' : '')
          + (has && nB ? '<span class="c5r-scflag n" title="보스 배율 변경">N</span>' : '')
          + (has ? '<span class="c5r-scdiff d-' + esc(dk) + '">' + esc(dEn) + '</span>' : '')
          + '</div>'
          + (pillTxt ? '<div class="c5r-scpill ' + pillCls + '">' + esc(eqPillShort(pillTxt, c)) + '</div>' : "")
          + '<div class="c5r-scnm">' + esc(b.name) + '</div>'
          + '<div class="c5r-screq">' + (has ? "+" + comma(b.point) : "—") + '</div>'
          + '<div class="c5r-scpct ' + pctCls + '">' + (c && c.pct ? esc(c.pct) : '&nbsp;') + '</div>'
          + '</div>';
      }
      body += '</div>';
      var over = res.totalPoint - o.need;
      var achieved = total >= o.need;
      var short = Math.max(0, o.need - total);
      body += '<div class="c5r-sum">'
        + '<div><span>합계 · Lv.' + lvp + '</span><b>' + comma(res.totalPoint) + "점</b></div>"
        + '<div><span>필요 ' + comma(o.need) + "</span><b class=\"" + (over >= 0 ? "ok" : "no") + "\">"
        + (over >= 0 ? "+" : "") + comma(over) + "점</b></div>"
        + (gw ? ""
          : '<div><span>일반 코인 (레벨+보스)</span><b>' + comma(res.totalCoin) + "</b></div>"
            + '<div><span>상급 코인</span><b>' + comma(res.totalAdvancedCoin) + "</b></div>")
        + "</div>";
      /* 기준 레벨이 285 미만인 루트(마스터·그랜드마스터 = Lv.282)는 285 로 올렸을 때의 합계도 알려 준다 */
      if (lvp > 0 && lvp < 285) {
        var up = 0;
        try { up = int(C.challengers.calc({ level: 285, exp: 0, bosses: pr.bosses }).totalPoint, 0); } catch (e) { up = 0; }
        if (up && up !== total) {
          body += note("같은 보스 미션을 <b>Lv.285</b>로 올리면 <b>" + comma(up) + "점</b> (레벨 미션 +"
            + comma(up - total) + "점) · 위 합계는 <b>Lv." + lvp + "</b> 기준이에요.");
        }
      }
      if (o.achie) {
        /* 목표보다 낮은 단계라도 **실제 합계가 그 티어 점수를 넘어설 때만** 「이미 달성」이다
           · 일반 월드 캐릭터는 현재 캐릭터의 티어 달성 여부를 알 수 없으므로 「이미 달성」으로 단정하지 않는다 (v126) */
        body = note(gw
          ? esc(o.label) + " 루트 (목표보다 낮은 단계) — <b>미참여 — 티어·점수 해당 없음</b> · <b>챌린저스 티어 참고표</b>이고 이 캐릭터의 목표가 아니에요."
          : (achieved
            ? "이 루트는 지금 목표보다 낮아 <b>이미 조건을 넘긴 단계</b>예요 — 참고용."
            : "이 루트 조합은 <b>" + comma(total) + "점</b>이라 필요 " + comma(o.need) + "점에 <b>" + comma(short)
              + "점 모자라요</b> — 그래서 「이미 달성」으로 보지 않아요.")) + body;
      }
      var sum = '<span class="c5r-acc-h"><b>' + o.label + "</b><i>" + comma(o.need) + "점</i>"
        /* 일반 월드 — 「힐데 하드 1인」 같은 문구는 챌린저스 티어 게이트라 해당 없음 (v129) */
        + (gw ? "" : '<em>' + esc(o.gate) + "</em>")
        + (o.achie ? (gw ? '<span class="c5r-chip dim">목표보다 낮은 단계</span>'
          : (achieved ? '<span class="c5r-chip dim">이미 달성</span>' : '<span class="c5r-chip warn">점수 미달</span>')) : "")
        + (o.next ? '<span class="c5r-chip wait">다음 목표</span>' : "")
        + '<span class="tot">Lv.' + lvp + " · " + comma(res.totalPoint) + "</span></span>";
      h += toggleDetails(sum, body, o.open);
    }
    if (hitN) {
      h = note("흐림 <b>완료</b> = 이번 주 이미 잡은 보스 · 선명한 행부터 잡아요<br>(인게임 스케줄러 · 클리어 보스 입력 기준 " + hitN + "종)") + h;
    }
    h += note(gw
      ? "🌐 <b>일반 월드</b>에는 아이템 버닝 PLUS·챌린저스 티어 점수가 없어요 — 보스 격파는 <b>해방 흔적</b>과 장비 파밍 기준으로 보세요."
      : "<b>아이템 버닝 PLUS 10단계</b> = 방어구 22성까지 · 힐데는 <b>1인 격파</b>만 인정돼요<br>"
        + "점수는 <b>🏆 계산기 탭</b> 시뮬레이터에서 보스 미션을 고르면 그대로 다시 계산돼요");
    return h;
  }

  /* ═══════════════════════════════════════════════════════════════════
   * 환산 · 보스컷 배율 (34차 · 사용자 #82426·#82442·#82451)
   *   · 계산은 c5_spec.js(= 환산 엔진 core.js) 가 하고 여기서는 그리기만 한다
   *   · 배율 = 내 헥사환산 ÷ 보스 요구 환산(보스380·20분 기준) → 환산 앱 보스컷과 같은 정의
   *   · 컷 표에 없는 보스(힐데·메이린 등)는 추정치를 만들지 않고 '컷 미등록'으로 구분
   * ═══════════════════════════════════════════════════════════════════ */
  function SPEC() { return root.C5_SPEC || null; }

  /* v242 — 하드 힐데 보스컷 배율 100% 이상인가 (보스컷 표와 같은 값: C5_SPEC.cutBadge('힐데','하드').ratioRaw ≥ 1)
     · 사용자 2026-12-31: 「아이템루트 구매순서빼버려」 → 「하드힐데컷 100퍼넘기면 안뜨개하자」
     · 참이면 아이템 탭 «일자별 아이템 루트» 섹션을 숨겨요(c5_calc.js 의 구매 순서 숨김과 같은 기준)
     · 일반 월드 · 스펙 미계산 · 컷 없음 → false (그대로 보여요) */
  function hardHildeCutDone() {
    var S = SPEC();
    if (!S || (S.ready && !S.ready()) || typeof S.cutBadge !== "function") return false;
    var c = null;
    try { c = S.cutBadge("힐데", "하드"); } catch (e) { c = null; }
    if (!c) return false;
    return num(c.ratioRaw != null ? c.ratioRaw : c.ratio, 0) >= 1;
  }

  function cutChip(name, diff, opt) {
    var S = SPEC(), o = opt || {};
    if (!S || (S.ready && !S.ready())) return "";
    var c = null;
    try { c = S.cutBadge(name, diff); } catch (e) { c = null; }
    if (!c) return o.miss ? '<span class="c5r-cut no">컷 미등록</span>' : "";
    return '<span class="c5r-cut ' + c.cls + '">' + esc(c.txt || (c.label + " · " + c.pct)) + "</span>"
      + (c.src ? '<i class="c5r-est">' + esc(c.src) + "</i>" : "");
  }

  function cutPct(name, diff) {
    var S = SPEC();
    if (!S || (S.ready && !S.ready())) return "";
    var c = null;
    try { c = S.cutBadge(name, diff); } catch (e) { c = null; }
    if (!c) return "";
    return '<em class="pct' + (c.cls === "ok" ? "" : (c.cls === "mid" ? " mid" : " no")) + '">' + c.pct + "</em>";
  }

  function specBar(ctx) {
    var S = SPEC(), d = charData(ctx), h = "";
    var st = S ? S.state() : null;
    var sp = (S && S.ready && S.ready()) ? S.spec() : null;
    /* ★ 닉네임 없는 수동 모드 — API 대기(로딩) 대신 «수동 안내»로 바로 분기 (v138 · P0)
       증상(음즈 v137 점검 P0): 닉네임 없이 수동입력만 한 상태(Lv.200 등)에서 «환산 계산 중…»이
         영원히 남아 보스 탭 환산 칸이 멈춘 것처럼 보였어요.
       원인: 환산은 넥슨 API 페이로드(장비·스탯·6차 코어)로만 계산되므로 수동 레벨만으로는 만들 수 없는데,
         화면은 상태(loading/err)만 보고 판단해 «기다리면 붙는다»로 그렸어요.
       처치: 수동 전용(manualOnly) 또는 닉네임 미등록이면 로딩 문구를 쓰지 않고,
         «수동 Lv.N — 닉네임 등록 후 계산» 안내를 즉시 보여 준다(버튼·기다림 없음). */
    var manualOnly = !!(d && d.manualOnly === true);
    var noName = !(st && st.name);
    var manLv = d ? int(d.level, 0) : 0;
    if (!d) {
      return '<div class="c5r-spec"><div class="sh">'
        + '<div class="sn dim"><b>환산 —</b><span>닉네임 등록 시 표시</span></div>'
        + "</div>"
        + '<div class="fn">닉네임을 등록하면 <b>내 환산·헥사환산</b> 기준으로 각 보스의 '
        + "<b>보스컷 배율(%)</b>과 격파 가능 여부가 표시돼요.</div></div>";
    }
    if (!sp && (manualOnly || noName)) {
      return '<div class="c5r-spec"><div class="sh">'
        + '<div class="sn dim"><b>환산 —</b><span>수동 입력 기준</span></div>'
        + '<div class="tag">수동 Lv.' + comma(manLv || 0) + "</div></div>"
        + '<div class="fn">📝 <b>수동 입력만으로는 환산·보스컷을 계산하지 않아요</b> — 환산은 <b>장비·스탯·6차 코어</b>를 넣는 '
        + '넥슨 API 기록으로만 계산할 수 있어요(수동 레벨만으로는 장비를 알 수 없어요).<br>'
        + '· 지금은 <b>Lv.' + comma(manLv || 0) + '</b> 기준으로 <b>육성·아이템 루트</b>만 보여 줘요 — 이 칸은 <b>닉네임을 등록하면 바로 채워져요</b><br>'
        + '· 일반 월드 캐릭터도 같은 방식으로 환산이 계산돼요(닉네임 등록 필요)</div></div>';
    }
    if (!sp) {
      var why;
      if (st && st.loading) {
        why = '<b>환산 계산 중…</b> 넥슨 API에서 장비·스탯·헥사를 받아 계산해요.';
      } else if (st && st.err) {
        why = esc(st.err) + ' <button type="button" class="c5r-rty" style="margin-left:6px" data-c5spec-retry="1">다시 시도</button>';
      } else {
        why = '<b>환산 준비 중</b> — 잠시 뒤 자동으로 붙어요. '
          + '<button type="button" class="c5r-rty" style="margin-left:6px" data-c5spec-retry="1">다시 시도</button>';
      }
      return '<div class="c5r-spec' + (st && st.err ? " err" : "") + '"><div class="sh">'
        + '<div class="sn dim"><b>환산 —</b><span>불러오는 중</span></div>'
        + '<div class="tag">' + esc(d.name || "") + "</div></div>"
        + '<div class="fn">' + why + "</div></div>";
    }

    var avail = (S.avail && S.avail()) || { list: [], equipped: 0 };
    var selV = S.sel ? S.sel() : "auto";
    var autoEq = sp.pick && sp.pick.eq ? int(sp.pick.eq, 0) : 0;
    /* 저장된 프리셋 번호가 이 캐릭터에 없으면 "P1 고정"처럼 보인다 — 있음/없음 확인 후 자동으로 낸다 */
    function hasPreset(n) {
      for (var q = 0; q < (avail.list || []).length; q++) if (String(avail.list[q]) === String(n)) return true;
      return false;
    }
    var stale = (selV !== "auto" && selV !== "0" && !hasPreset(selV));
    if (stale) selV = "auto";
    var eqLabel = selV === "auto" ? (autoEq && hasPreset(autoEq) ? "보스 세팅 자동 · P" + autoEq : "보스 세팅 자동")
      : (selV === "0" ? "장착 중인 세팅" : "P" + selV);

    h += '<div class="c5r-spec">'
      + '<div class="sh">'
      + '<div class="sn"><b>' + comma(sp.conv) + '</b><span>환산</span></div>'
      + '<div class="sn dim"><b>' + comma(sp.hexa) + '</b><span>헥사환산 · 보스컷 기준</span></div>'
      + '<div class="tag">' + esc(sp.cls || d.job || "") + " · " + esc(eqLabel) + "</div>"
      + "</div>";

    /* 장비 프리셋 선택 — 기본은 내용으로 자동 판정한 보스 세팅 */
    h += '<div class="psw"><span class="lb">장비 프리셋</span><span class="c5r-psseg" role="tablist" aria-label="장비 프리셋">';
    h += '<button type="button" class="c5r-ps' + (selV === "auto" ? " on" : "") + '" data-c5spec-ps="auto">'
      + (autoEq && hasPreset(autoEq) ? "자동 · P" + autoEq : "자동") + "</button>";
    for (var i = 0; i < avail.list.length; i++) {
      var n = int(avail.list[i], 0);
      if (!n) continue;
      h += '<button type="button" class="c5r-ps' + (String(n) === selV ? " on" : "") + '" data-c5spec-ps="' + n + '">P' + n + "</button>";
    }
    h += '<button type="button" class="c5r-ps' + (selV === "0" ? " on" : "") + '" data-c5spec-ps="0">장착</button>';
    h += "</span></div>";
    /* v268 — 상단 한 줄 안내는 아코디언 없이 작은 회색 한 줄만 · 하단 «배율 = …» 및 «자세히 보기» 아코디언 통째 삭제 */
    h += '<div class="fn c5r-spec-note">기본은 내용으로 자동 판정한 <b>보스 세팅</b> · 직접 고른 값은 이 기기에만 저장돼요.'
      + (stale ? " <b>저장된 프리셋 번호가 이 캐릭터에 없어 자동으로 되돌렸어요.</b>" : "")
      + (avail.list && avail.list.length ? "" : " <b>이 캐릭터는 등록된 장비 프리셋이 없어</b> 장착 세팅으로 계산해요.")
      + "</div>";
    h += "</div>";
    return h;
  }

  /* v172 — maplescouter 「내 기준보기」 보스 순서(전체보기 53타일 실측 순서) */
  var CUT_ORDER = [
    "익스트림 발드릭스", "익스트림 림보", "하드 유피테르", "익스트림 카링", "익스트림 대적자", "익스트림 칼로스",
    "하드 발드릭스", "하드 벨로나", "하드 림보", "하드 흉성", "노멀 유피테르", "하드 대적자",
    "노멀 발드릭스", "하드 카링", "익스트림 세렌", "익스트림 검은 마법사", "노멀 림보", "카오스 칼로스",
    "노멀 벨로나", "노멀 카링", "노멀 흉성", "익스트림 스우", "익스트림 힐데", "노멀 대적자",
    "노멀 칼로스", "하드 힐데", "이지 벨로나", "이지 카링", "하드 세렌", "이지 대적자",
    "이지 칼로스", "하드 검은 마법사", "노멀 세렌", "노멀 힐데", "하드 진 힐라", "하드 듄켈",
    "카오스 더스크", "카오스 가엔슬", "하드 윌", "하드 루시드", "노멀 진 힐라", "하드 데미안",
    "하드 스우", "노멀 듄켈", "노멀 더스크", "노멀 루시드", "노멀 윌", "노멀 메이린",
    "이지 윌", "이지 루시드", "노멀 가엔슬", "노멀 스우", "노멀 데미안"
  ];
  function cutOrderIdx(label) {
    /* v174 — 표 행 이름은 «노멀»(v138 표기 통일), CUT_ORDER 는 «노말» 이라 정규화해 비교해요 */
    var l = String(label || "").replace(/노말/g, "노멀");
    for (var i = 0; i < CUT_ORDER.length; i++) if (String(CUT_ORDER[i]).replace(/노말/g, "노멀") === l) return i;
    return 999;
  }
  /* ═══════════════════════════════════════════════════════════════════
   * v231 — 보스컷 기준표 보기 설정 (maplescouter 상단 컨트롤 그대로)
   *   · 「내 기준보기」(기본) = 지금 배율이 15% ~ 1000% 구간에 드는 보스만 (예전 그대로)
   *   · 「전체 보기」 = 배율과 무관하게 컷 표의 모든 보스
   *   · 「데스티니/유챔 확인」(기본 OFF) = 데스티니 → 유니온 챔피언(챔피언) 보스 타일을 보여요
   *   · 두 모드 모두 배율(ratio %) 낮은 순(오름차순) 정렬
   * ═══════════════════════════════════════════════════════════════════ */
  var CUT_VIEW_KEY = "ch5r_cut_view";     /* "mine" | "all" */
  var CUT_DC_KEY = "ch5r_cut_dc";         /* "1" 이면 데스티니·챔피언 포함 */
  function cutView() { return LS.get(CUT_VIEW_KEY) === "all" ? "all" : "mine"; }
  function cutDcOn() { return LS.get(CUT_DC_KEY) === "1"; }
  function setCutView(v) { LS.set(CUT_VIEW_KEY, v === "all" ? "all" : "mine"); }
  function setCutDc(on) { LS.set(CUT_DC_KEY, on ? "1" : "0"); }
  function cutControlsHtml() {
    var view = cutView(), dc = cutDcOn();
    return '<div class="c5r-cutctl">'
      + '<div class="c5r-seg" role="group" aria-label="보스컷 보기 범위">'
      + '<button type="button" class="c5r-segb' + (view === "mine" ? " on" : "") + '" data-c5cutview="mine" aria-pressed="' + (view === "mine" ? "true" : "false") + '">내 기준보기</button>'
      + '<button type="button" class="c5r-segb' + (view === "all" ? " on" : "") + '" data-c5cutview="all" aria-pressed="' + (view === "all" ? "true" : "false") + '">전체 보기</button>'
      + "</div>"
      + '<button type="button" class="c5r-sw' + (dc ? " on" : "") + '" role="switch" aria-checked="' + (dc ? "true" : "false") + '" data-c5cutdc="1">'
      + '<span class="c5r-swtr"><i></i></span><span class="c5r-swlb">데스티니/유챔 확인</span></button>'
      + "</div>";
  }
  function onCutCtlClick(e) {
    var t = e && e.target;
    if (!t || !t.closest) return;
    var vb = null, sw = null;
    try { vb = t.closest("[data-c5cutview]"); sw = t.closest("[data-c5cutdc]"); } catch (e0) { return; }
    if (!vb && !sw) return;
    if (e.preventDefault) { try { e.preventDefault(); } catch (e1) {} }
    if (vb) setCutView(vb.getAttribute("data-c5cutview"));
    else setCutDc(!cutDcOn());
    repaintOwn(LAST_CTX);
  }
  /* 보스컷 배율 표 — v231: 배율 낮은 순 정렬 · 내 기준보기/전체 보기 · 데스티니/유챔 확인 */
  function specTableBody(ctx) {
    var S = SPEC(), h = "";
    if (!S || (S.ready && !S.ready())) {
      return note("환산이 계산되면 <b>보스별 배율</b>이 여기에 카드로 나와요 (닉네임 등록 필요).");
    }
    var rows = [];
    try { rows = S.rows ? S.rows() : []; } catch (e0) { rows = []; }
    var gwT = !!gwNameOf(ctx);            /* v174 — 일반 월드에는 힐데·메이린 같은 챌린저스 전용 보스를 그리지 않아요 */
    var view = cutView(), dcOn = cutDcOn();
    var cards = [];
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i] || {};
      if (gwT && /힐데|메이린/.test(String(r.name || ""))) continue;
      /* v231 — 데스티니(무기 초월 결전) · 챔피언(유니온 챔피언 평가전)은 「데스티니/유챔 확인」 ON 일 때만 */
      if ((r.diff === "데스티니" || r.diff === "챔피언") && !dcOn) continue;
      var raw = num(r.ratio, 0);                      /* 최종 배율(레벨·포스 반영) — maplescouter 표시 % 와 같은 값 */
      if (view === "mine" && (raw < 0.15 || raw >= 10)) continue;   /* 내 기준보기: 15% 미만 · 1000% 이상 컷 제외(예전 그대로) */
      var c = null;
      try { c = S.cutBadge(r.name, r.diff); } catch (e) { c = null; }
      if (!c) continue;
      var label = r.diff + " " + r.name;
      cards.push({ name: r.name, diff: r.diff, c: c, label: label, ord: cutOrderIdx(label), req: num(c.req, 0), ratio: typeof c.ratioRaw === "number" ? c.ratioRaw : raw });
    }
    /* v231 — 사용자 지시: 「보스순서는 배율낮은순으로 정렬해야지 뒤죽박죽나오게하지마」
       · maplescouter 자체 순서(CUT_ORDER)를 따라 하지 않고 배율 오름차순 · 동률이면 요구 헥사환산 높은 순 */
    cards.sort(function (a, b) {
      if (a.ratio !== b.ratio) return a.ratio - b.ratio;
      if (a.req !== b.req) return b.req - a.req;
      return a.ord - b.ord;
    });
    h += cutControlsHtml();
    if (!cards.length) {
      return h + note(view === "mine" ? "지금 스펙에서 15%~1000% 구간에 드는 보스컷이 없어요 — <b>전체 보기</b>로 모든 보스를 볼 수 있어요." : "지금 스펙에서 보여 줄 보스컷이 없어요.");
    }
    var TONE_MAP = {
      gray: ["s-no", "s-no", "s-no"], purple: ["s-party", "s-pmin", "s-party"],
      blue: ["s-party", "s-party", "s-party"], orange: ["s-min", "s-min", "s-min"],
      green: ["s-ok", "s-ok", "s-ok"], red: ["s-over", "s-over", "s-over"]
    };
    h += '<div class="c5r-scgrid">';
    for (var k = 0; k < cards.length; k++) {
      var it = cards[k], c = it.c, r2 = typeof c.ratio === "number" ? c.ratio : 0;
      var tone = c.tone || (c.cls === "no" ? "gray" : (c.cls === "party" ? "blue" : (r2 < 1 ? "orange" : (r2 < 2 ? "green" : "red"))));
      var tm = TONE_MAP[tone] || TONE_MAP.gray;
      var cardCls = tm[0], pillCls = tm[1], pctCls = tm[2];
      var dk = diffKeyOf(it.diff), dEn = diffEnOf(it.diff);
      var fl = "";
      if (c.lvBadge) fl += '<span class="c5r-scflag lv" title="레벨로 인한 데미지 손실이 있어요 — 보스 Lv.' + esc(String(c.bossLv || c.lv || 0)) + ' vs 내 Lv.' + esc(String(S.level ? S.level() : 0)) + ' · 레벨 배율 ' + esc(String(Math.round(num(c.lvMult, 1.2) * 100))) + '%">LV</span>';
      if (c.sBadge) fl += '<span class="c5r-scflag s" title="해당 지역 심볼이 최고 레벨이 아니에요 · 일반적으로 불가능한 포스 뽕을 받고 있어요">S</span>';
      if (c.fBadge) fl += '<span class="c5r-scflag f" title="포스로 인한 데미지 손실이 있어요 — 요구 ' + esc(String(c.force || 0)) + ' · 포스 배율 ' + esc(String(Math.round(num(c.forceMult, 1) * 100))) + '%">F</span>';
      var dfEn = dk;
      var tintCls = (dk === "destiny") ? " s-destiny" : ((dk === "champion") ? " s-champion" : "");
      h += '<div class="c5r-sccard ' + cardCls + tintCls + ' c5r-tap" role="button" tabindex="0" data-c5bi="' + esc(it.name) + '|' + esc(dfEn) + '"'
        + ' title="' + esc(it.label + " · " + c.label + " · 적용 헥사환산 " + comma(c.dispHexa) + " · 요구 헥사환산 " + comma(c.req)) + '">'
        + '<div class="c5r-scimg">' + ic("b:" + it.name, DIFF_KR(it.diff))
        + (fl ? '<span class="c5r-scflags">' + fl + '</span>' : '')
        + (c.nBadge ? '<span class="c5r-scflag n" title="보스 배율 변경">N</span>' : '')
        + '<span class="c5r-scdiff d-' + esc(dk) + '">' + esc(dEn) + '</span>'
        + '</div>'
        + '<div class="c5r-scpill ' + pillCls + '">' + esc(c.label || "불가능") + '</div>'
        + '<div class="c5r-screq">' + comma(c.dispHexa) + '</div>'
        + '<div class="c5r-scpct ' + pctCls + '">' + esc(c.pct || "") + '</div>'
        + '</div>';
    }
    h += '</div>';
    h += note("요구 환산 = <b>보스 380 · 20분 제한 · 솔플 최소컷(100%)</b> 기준 헥사환산(maplescouter 12-20 교정)<br>"
      + "<b>적용중인 보스 시간 : 20분</b> · 카드 위 숫자 = 레벨·포스 반영 <b>적용 헥사환산</b> · 아래 % = 보스컷 배율(내 헥사환산 기준)<br>"
      + "· <b>배율 낮은 순</b> 정렬 · <b>내 기준보기</b> = 15%~1000% 구간 · <b>전체 보기</b> = 모든 보스 · <b>데스티니/유챔 확인</b> = 데스티니·챔피언 보스 포함<br>"
      + "· <b>LV</b> 레벨로 인한 데미지 손실 · <b>S</b> 해당 지역 심볼이 최고 레벨이 아님 · <b>F</b> 포스로 인한 데미지 손실 · <b>N</b> 보스 배율 변경<br>"
      + "· <b>자체 구현 추정치라 오차가 있을 수 있어요</b> · 컷 경계 보스는 여유를 두고 판단하세요");
    return h;
  }

  function weeksBody(ctx) {
    /* v171 (뮤즈 12-21 P1) — 해방을 마친 캐릭터에게 «해방 예상 1/1» 같은 시뮬레이션 날짜·주차 카드를 보여 주지 않아요 */
    var lbW0 = libState(ctx);
    if (lbW0 && lbW0.done) {
      return note("✅ <b>이 캐릭터는 이미 해방을 마쳤어요</b> — 제네시스 무기 해방 완료(흔적 6,500)예요.<br>"
        + "· 주차별 보스 일정과 예상 해방 날짜는 아직 해방하지 않은 캐릭터의 시뮬레이션이라 여기서는 보여 주지 않아요.<br>"
        + "· 새 캐릭터의 해방 일정은 아래 <b>해방 일정 계산기</b>를 펼쳐 보스·인원을 바꿔 계산해 보세요.");
    }
    var t = todayStr(), h = "", nextShown = false, wantLvMax = 0;
    /* 일반 월드 — 기본 계산은 흔적 ×1 · 리프·티어는 이 캐릭터에 없다 → 패스 기준(×3) 수치와 해방 날짜를 그대로 보여 주지 않는다 (v126)
       · v131: 제네시스 패스는 일반 월드에서도 Lv.255+ 해방 진행 캐릭터면 구매·참여할 수 있다 → «없음»이 아니라 «이 캐릭터의 패스 배율(×1/×3)» 로 적는다 */
    var gw = !!gwNameOf(ctx);
    var pPref = null;
    try { pPref = (root.CH5 && typeof root.CH5.prefs === "function") ? root.CH5.prefs() : null; } catch (eP) { pPref = null; }
    /* v131 — 제네시스 패스는 일반 월드에서도 Lv.255+ 해방 진행 캐릭터면 구매·적용된다(c5_calc v131).
       그래서 일반 월드 카드의 흔적 수치·이름표도 «이 캐릭터의 패스»를 따른다 — 고정 ×1 로 두면
       상단 ② 해방 날짜(패스 ON이면 ×3)와 카드가 서로 다른 일정처럼 읽힌다 */
    var gwPass = gw ? libPassSet(pPref) : false;
    var gwWk = gwPass ? { wk: "1,410", bm: "1,800", both: "3,210" } : { wk: "470", bm: "600", both: "1,070" };
    /* v133 — 일반 월드 카드 날짜를 «목요일 초기화» 경계에 맞춰요.
       6~9주차 01/21~02/17 · 10~13주차 02/18~03/17 (전에는 02/18·02/19 로 하루씩 겹쳤어요) */
    var GW_WK = {
      w5: { date: "01/21~02/17", from: "2027-01-21", to: "2027-02-17" },
      w6: { date: "02/18~03/17", from: "2027-02-18", to: "2027-03-17" }
    };
    var GW_NOTE = {
      w1: "주간 보스 7종을 돌려 흔적 <b>" + gwWk.wk + "</b>(주) 확보 — 일반 월드 " + (gwPass ? "<b>패스 ×3</b>" : "<b>흔적 ×1</b>") + " 기준. "
        + "해방 퀘스트를 <b>먼저 수락</b>해야 흔적이 쌓인다",
      w2: "주간 보스 7종 <b>" + gwWk.wk + "</b>(주) + 하드 검은 마법사 <b>" + gwWk.bm + "</b>(월간) — 두 흔적은 주기가 달라서 한 주에 둘 다 격파한 경우에만 <b>" + gwWk.both + "</b>이에요"
        + " · 12/30 23:59까지 280을 못 찍으면 <b>크림슨 메카베리</b>는 <b>본섭(일반 월드) 캐릭터</b>로 수령",
      w3: gwPass
        ? "1주차부터 주간 보스 7종을 돌렸으면 <b>패스 ×3</b> 기준으로 해방이 앞당겨져요 · 해방 전까지는 무기·보조에 <b>최소 투자</b>"
        : "1주차부터 주간 보스 7종을 돌렸으면 해방은 <b>흔적 ×1</b> — 흔적 1배로 직접 모아요 · 해방 전까지는 무기·보조에 <b>최소 투자</b>",
      w4: "해방 직후 <b>제네시스 무기 · 보조 직작</b>이 첫 우선순위 (일반 월드는 본인 페이스에 맞춰 진행)",
      w4b: "그란디스 보스 준비 — Lv.280+ 및 보약(방무·어센틱) 보강 · 해방 무기/보조 완성",
      w5: "주간 보스 7종은 일반 월드도 그대로 — 흔적 <b>" + gwWk.wk + "</b>(주) · 검은 마법사 <b>" + gwWk.bm + "</b>(월간)을 직접 적립 · 레벨·장비 스펙업 구간"
        + "<br>· <b>세렌·칼로스</b>는 주간 보스 격파 확인용 칩 — <b>해방 흔적 적립 대상이 아니에요</b>(흔적은 스우~듄켈 7종 + 검은 마법사)",
      w6: "3/17 23:59 시즌 종료 전까지 흔적 적립과 장비 스펙업만 이어가요 — 티어·시즌 마감 일정은 이 캐릭터에 없음"
    };
    /* 일반 월드 카드 (v131) — 챌린저스 전용 이름(«3주차 해방»·«6~9주차»·«힐데 게이트»)을 카드 이름·레벨 칸·
       제목·보스 칩에서 모두 걷어내요. 카드는 «주간 보스 7종을 이 캐릭터의 패스 배율로 도는» 일정만 적는다 */
    var GW_N = { w5: "6~9주차", w6: "10~13주차" };
    var GW_LV = { w3: gwPass ? "해방 주간" : "흔적 1배 · 해방 직접", w5: "Lv.280+ · 스펙업", w6: gwPass ? "시즌 마감" : "해방 주간 · 시즌 마감" };
    /* ② 현재 캐릭터 해방 날짜와 카드가 같은 값 하나를 본다 — 여기서 한 번만 계산해 아래에서 같이 쓴다 */
    var gwEtaDate = libEta(pPref);
    var gwEtaShort = gwEtaDate
      ? ((gwEtaDate <= "2027-03-17") ? dateKoLabel(gwEtaDate).replace(/\([^)]*\)$/, "") : ("시즌 후 " + dateKoLabel(gwEtaDate).replace(/\([^)]*\)$/, "")))
      : "계산 불가";
    var GW_TITLE = {
      w5: "그란디스 주간 보스 · 레벨·장비 스펙업",
      w6: "스펙업 마무리 · 3/17 23:59 시즌 종료"
    };
    if (!gwPass) GW_TITLE.w3 = "주간 보스 7종 + 검은 마법사 (해방은 흔적 1배로 직접)";
    /* v133 (P0) — 제네시스 패스 OFF(×1)면 4주차 종료 누적이 최대 3,080(주간 470×4 + 검은 마법사 600×2)으로
       퀘스트 요구 6,500에 못 미친다 → 4·5주차 카드에서 «해방 후 직작»·«해방 무기/보조 완성»을 걷어내고,
       해방 이정표를 10~13주차 카드로 옮겨요. 패스 ON ×3(4주차 9,240 ≥ 6,500)일 때만 4주차 해방 표현을 둬요. */
    var GW_X1 = {
      w4: { lv: "해방 전", title: "해방 전 — 주간 보스 7종 · 흔적 적립",
        note: "패스 OFF(×1)면 4주차까지 누적이 <b>최대 3,080</b>(주간 470×4 + 검은 마법사 600×2)이라 퀘스트 요구 <b>6,500</b>에 못 미쳐요 — 해방은 그 뒤(② 해방 예상 <b>" + gwEtaShort + "</b>) · 무기·보조 투자는 <b>해방 후</b>에" },
      w4b: { lv: "해방 전", title: "그란디스 보스 준비 · 해방 전 스펙업",
        note: "1/21 세렌 개방 직전 주간 — Lv.280+ 및 보약(방무·어센틱) 보강 · 아직 <b>해방 전</b>이라 무기·보조는 최소 투자(② 해방 예상 <b>" + gwEtaShort + "</b>)" }
    };
    /* 해방 이정표는 10~13주차 카드에만 — 예상일이 이 구간(2/18~3/17)에 안 들어오면 날짜를 제목에 박지 않는다 */
    var etaInW6 = !gwEtaDate || (gwEtaDate >= "2027-02-18" && gwEtaDate <= "2027-03-17");
    if (!gwPass) GW_TITLE.w6 = (etaInW6 ? gwEtaShort + " " : "") + "제네시스 해방 · 스펙업 마무리";
    /* 일반 월드 카드에는 힐데 게이트(챌린저스 티어 게이트)와 해방 후 주차 미션을 넣지 않는다 → 주간 보스 7종 칩만 남긴다
       v133 — 6~9주차 제목이 «그란디스 주간 보스»이므로 세렌·칼로스 칩을 함께 둔다(흔적 적립 대상이 아님은 note 에 적어요) */
    var GW_BOSSES = {
      w5: [["스우", "하드"], ["데미안", "하드"], ["루시드", "하드"], ["윌", "하드"],
           ["더스크", "카오스"], ["진 힐라", "하드"], ["듄켈", "하드"], ["세렌", "노멀"], ["칼로스", "이지"]],
      w6: [["스우", "하드"], ["데미안", "하드"], ["루시드", "하드"], ["윌", "하드"],
           ["더스크", "카오스"], ["진 힐라", "하드"], ["듄켈", "하드"]]
    };
    /* 기준 분리 (v129) — 주차 카드는 «챌린저스 패스(흔적 ×3) 기준 일정»이고,
       내 캐릭터의 실제 해방 날짜는 패스 설정에 따라 달라져요.
       v130 — 두 기준을 «제목»에서 나누고, 카드 전제(Lv.260 시작)를 캐릭터 레벨과 대조해요.
       v131 — 일반 월드는 «이 캐릭터의 제네시스 패스»(있으면 ×3, 없으면 ×1)를 따러요. */
    var lvNow = level(ctx);
    var lowLv = lvNow > 0 && lvNow < 260;
    /* 일반 월드 ② 해방 날짜 — 챌섭 문구(«최단 1/1», «벨로나 해방»)를 그대로 쓰면
       일반 월드에 없는 일정처럼 읽힌다 → 이 캐릭터의 패스 배율과 날짜만 적는다 (v131) */
    var gwEtaTxt = gwEtaDate
      ? "해방 예상 <b>" + dateKoLabel(gwEtaDate) + "</b> · 제네시스 패스 <b>" + (gwPass ? "ON ×3" : "OFF ×1") + "</b> 기준 (계산기에서 보스·인원을 바꿔 확인)"
      : "해방일 <b>계산 불가</b> — 해방 계산기에서 보스를 하나 이상 골라 주세요";
    var myEta = gw ? gwEtaTxt : libTimingText(pPref);
    h += note(gw
      ? "🗓️ <b>① 현재 캐릭터 기준 일정</b> — 일반 월드에는 <b>챌린저스 패스가 없어요</b>(무료·EXP·프리미엄 · 챌린저스 월드 전용). 아래 주차는 <b>챌린저스 패스 기준(×3)</b> 일정이 아니라 <b>이 캐릭터가 흔적을 모으는 일정</b>이고, 흔적은 이 캐릭터의 <b>제네시스 패스 " + (gwPass ? "ON ×3" : "OFF ×1") + "</b> 기준이에요."
        + "<br>· <b>챌린저스 패스</b>는 일반 월드에서 <b>살 수 없어요</b> — 무료·EXP·프리미엄 모두 챌린저스 월드 전용"
        + "<br>· <b>제네시스 패스</b>는 일반 월드에서도 <b>Lv.255+</b> 해방 진행 캐릭터면 구매할 수 있어요(30,000캐시)" + (lvNow > 0 && lvNow < 255 ? " — 지금 <b>Lv." + lvNow + "</b>" : "")
        + "<br>· <b>「이번 주」·「다음」</b> 칩은 캐릭터 레벨이 아니라 <b>시즌 달력(목요일 초기화)</b> 기준이에요"
      : "🗓️ <b>① 챌린저스 패스 기준 일정</b>(흔적 ×3)<br>· 아래 카드 기준 — 패스 ON이면 그대로, OFF면 ×1로 밀려요"
        + "<br>· 전제: <b>패스 풀매수 + 12/17 Lv.260 · 전원 격파 · 아이템 버닝 · 연습 모드</b>"
        + "<br>· 「이번 주」·「다음」 칩은 <b>시즌 달력(목요일 초기화)</b> 기준이에요");
    /* v139 (뮤즈 v138 P1) — 닉네임 미등록·수동 입력만이면 «내 캐릭터»가 없다 — ② 는 가정값이어요.
       판단은 이 화면이 이미 쓰는 데이터(charData·ctx.state.name)로 해요. */
    var noChar2 = (function () {
      var dd = null;
      try { dd = charData(ctx); } catch (e0) { dd = null; }
      if (!dd || typeof dd === "function" || dd.manualOnly === true) return true;
      var nm2 = "";
      try { nm2 = String((ctx && ctx.state && ctx.state.name) || dd.name || ""); } catch (e1) { nm2 = ""; }
      return !nm2;
    })();
    var basisLbl2 = noChar2 ? "가정 기준(미등록 시 참고값)" : "현재 캐릭터 기준";
    h += note("② <b>" + (gw ? "현재 캐릭터 해방 날짜" : basisLbl2) + "</b>" + (lvNow > 0 ? " · <b>Lv." + lvNow + "</b>" : "") + " — " + myEta
      + ((!gw && !libPassSet(pPref))
        ? "<br>· 위 카드(①)는 <b>패스 ON(×3)</b> 기준표예요 — 이 캐릭터(×1) 날짜와 달라요"
        : "")
      + (lowLv
        ? (gw
          ? "<br>⚠️ 지금 <b>Lv." + lvNow + "</b>이라 1주차(" + WEEKS[0].date + ")에 주간 보스 7종을 돌 수 없어요 — 아래 카드의 날짜는 <b>260을 찍은 뒤 흔적 " + (gwPass ? "×3" : "1배") + "로 직접 도는</b> 기준이에요."
          : "<br>⚠️ 지금 <b>Lv." + lvNow + "</b>이라 <b>1주차(" + WEEKS[0].date + ")에 주간 보스 7종은 못 돌아요</b><br>아래 카드는 ① 참고표 · <b>Lv.260에 도달한 주</b>부터 1주차를 그대로 쓰면 돼요(내 해방일은 ②)")
        : ""));
    for (var i = 0; i < WEEKS.length; i++) {
      var w = WEEKS[i];      /* 일반 월드는 6~9주차· 10~13주차 날짜를 목요일 초기화 경계로 쓴다 (v133) */
      var wFrom = (gw && GW_WK[w.id]) ? GW_WK[w.id].from : w.from;
      var wTo = (gw && GW_WK[w.id]) ? GW_WK[w.id].to : w.to;
      var dateTxt = (gw && GW_WK[w.id]) ? GW_WK[w.id].date : w.date;
      var st = t < wFrom ? "next" : (t > wTo ? "past" : "now");
      var badgeChip = "";
      if (st === "now") badgeChip = '<span class="c5r-chip ok">이번 주</span>';
      else if (st === "past") badgeChip = '<span class="c5r-chip dim">지남</span>';
      else if (!nextShown) { badgeChip = '<span class="c5r-chip wait">다음</span>'; nextShown = true; }
      var lvTxt = gw ? (GW_LV[w.id] || w.lv) : w.lv;
      var titleTxt = gw && GW_TITLE[w.id] ? GW_TITLE[w.id] : w.title;
      var nameTxt = gw && GW_N[w.id] ? GW_N[w.id] : w.n;
      var bossList = (gw && GW_BOSSES[w.id]) ? GW_BOSSES[w.id] : w.bosses;
      /* v133 (P0) — 흔적 ×1이면 4·5주차 카드의 «해방 완료» 표현을 걷어낸다 (패스 ON ×3일 때만 4주차 해방) */
      var x1 = (!gwPass && gw && GW_X1[w.id]) ? GW_X1[w.id] : null;
      if (x1) {
        if (x1.lv) lvTxt = x1.lv;
        if (x1.title) titleTxt = x1.title;
      }
      /* 카드마다 기준 이름표 — 어떤 기준의 카드인지 카드 안에서 다시 밝힌다 (v130) */
      var basisChip = '<span class="c5r-chip dim" title="이 카드의 기준">' + (gw ? (gwPass ? "패스 ×3" : "흔적 ×1") : "패스 ×3") + "</span>";
      /* 카드 머리 «Lv.N+» 배지 — 카드 부제의 구간 레벨을 그대로 쓴다 (전에는 전부 Lv.260+ 였어요)
         v134 — 「2주차 Lv.270+ → 3·4주차 Lv.260+」처럼 배지가 뒤로 가던 역행을 없애요.
         숫자가 없는 카드(해방 주간 등)는 앞 카드의 레벨을 이어받아 내려가지 않는다 */
      var lvM = String(lvTxt).match(/Lv\.\s*(\d{3})/);
      var needLv = lvM ? Number(lvM[1]) : (wantLvMax || (w.id === "w4b" ? 280 : 260));
      if (needLv < wantLvMax) needLv = wantLvMax;
      wantLvMax = needLv;
      var lvNeedChip = lowLv ? '<span class="c5r-chip wait" title="이 구간 레벨부터 해당">Lv.' + needLv + '+</span>' : "";
      var noteTxt = "";
      if (gw) {
        noteTxt = (x1 && x1.note) ? x1.note : (GW_NOTE[w.id] || "");
        /* v133 — 해방 이정표를 10~13주차 카드로 옮긴다 (①·②와 같은 해방 예상일 하나만 써요) */
        if (w.id === "w6" && !gwPass) {
          noteTxt = (etaInW6
            ? "🎯 <b>이 구간이 해방 주간</b> — ②의 <b>해방 예상 " + gwEtaShort + "</b>이 이 카드(10~13주차) 안에 들어와요 · 4주차 3,080에서 이어 <b>6,500</b> 도달 → 해방 뒤 무기·보조 직작 시작<br>"
            : "🎯 <b>해방 이정표</b> — ②의 <b>해방 예상 " + gwEtaShort + "</b> · 4주차 3,080에서 이어 <b>6,500</b> 도달 → 해방 뒤 무기·보조 직작 시작<br>") + noteTxt;
        }
      } else if (w.note) {
        noteTxt = w.note.replace("{{LIB}}", libEtaLine3(wFrom, wTo)).replace("{{LIBX}}", libEtaPass3NoBM());
      }
      h += '<div class="c5r-week ' + st + '">'
        + '<div class="wh"><span class="n">' + nameTxt + "</span>"
        + '<span class="d mono">' + dateTxt + "</span>"
        + '<span class="lv">' + (lowLv && !lvM ? "Lv." + needLv + " 도달 후 · " : "") + lvTxt + "</span>"
        + badgeChip + basisChip + lvNeedChip
        + "</div>"
        + '<div class="wt">' + titleTxt + "</div>"
        + '<div class="wchips">';
      for (var j = 0; j < bossList.length; j++) {
        h += '<span class="bchip">' + ic("b:" + bossList[j][0], bossList[j][1])
          + '<b>' + bossList[j][0] + "</b><i>" + DIFF_KR(bossList[j][1]) + "</i>"
          + cutPct(bossList[j][0], bossList[j][1]) + "</span>";
      }
      h += "</div>"
        + (noteTxt ? '<div class="wnote">' + noteTxt + "</div>" : "")
        + "</div>";
    }
    h += checkRow("b_week_route", '<div class="c5r-t">주차별 보스 루트 확정</div>'
      + '<div class="c5r-u">위 순서대로 주간 격파 · 스케줄러에 등록해 두면 자동 집계</div>', badge(isCk("b_week_route")), { icon: ic("e:🗓️") });
    return h;
  }

  /* 주간 7종 470 × 패스 배율 = 1,410 의 «검산줄» (v138 · 2026-12-18 P1)
     증상(음즈 v137 점검): 화면이 «주간 보스 7종 1,410» 이라고만 적어, 보스별 값을 더한 470 × 3 이
       맞는지 확인할 길이 없었어요.
     처치: 보스별 1인 값과 패스 배율을 그대로 적어요. 값은 계산기 엔진(C5_CALC.liberation.hardRef)
       한 곳에서만 가져온다 — 표가 바뀌면 글자도 같이 바뀐다(하드코딩 금지). */
  function hardDerivText(passOn) {
    var C = CALC(), ref = null;
    try { if (C && C.liberation && typeof C.liberation.hardRef === "function") ref = C.liberation.hardRef(); } catch (e) { ref = null; }
    if (!ref || !ref.weekly) return "";
    var mult = passOn ? 3 : 1;
    var parts = (ref.parts || []).map(function (x) { return x.name + " " + x.diffKr + " <b>" + x.val + "</b>"; }).join(" + ");
    return "· <b>주간 7종 검산</b> " + parts + " = <b>" + comma(ref.weekly) + "</b> × 패스 " + mult + " = <b>" + comma(ref.weekly * mult) + "</b>" +
      " · 검은 마법사 하드 <b>" + comma(ref.monthly) + "</b> × " + mult + " = <b>" + comma(ref.monthly * mult) + "</b>" +
      " — 합계 <b>" + comma((ref.weekly + ref.monthly) * mult) + "</b> (" + (passOn ? "패스 ON ×3" : "패스 OFF ×1") + " 기준)";
  }

  function libBody(ctx) {
    var lb = libState(ctx), h = "";
    var gw = !!gwNameOf(ctx);
    var libDone = !!(lb && lb.done);
    var inner = "";
    /* 상단 합계 — 계산기 상단 요약(syncLibTopTexts·c5_calc)과 같은 조건 표기 (v126 · v127)
       · 라벨의 닻 문자열(「주간 보스 7종」·「검은 마법사」·「주간+월간」)은 syncLibTopTexts 가 행을
         찾아 숫자·조건 라벨을 갈아 끼우는 키라서 반드시 그대로 둔다
       · v127: 패스 OFF(일반 월드·계산기 토글 OFF)인데 「패스 ON ×3 기준」으로 보이던 정적 라벨을
         지금 조건(passOn)으로 갈라 적는다 — 현재 조건이 오해되지 않게, 반대 조건은 참고 줄로 내린다 */
    var passOn = libPassOn(null);   /* v131 — 일반 월드도 «이 캐릭터의 제네시스 패스»를 따른다(c5_calc v131) */
    var passTag = passOn ? "패스 ON ×3 기준" : "패스 없음 ×1 기준";
    inner += kv([
      ["주간 보스 7종 (매주 · " + passTag + ")", passOn ? "1,410" : "470"],
      ["검은 마법사 (월간 · " + passTag + ")", passOn ? "1,800" : "600"],
      ["주간+월간 합계 (" + passTag + ")", passOn ? "3,210" : "1,070"],
      [passOn ? "패스 없음(×1) 합계" : "패스 ON ×3 기준 합계",
        passOn ? "주간 470 · 검은 마법사 600 · 합계 1,070" : "주간 1,410 · 검은 마법사 1,800 · 합계 3,210"],
      ["퀘스트 누적 요구", "6,500"]
    ]);
    /* 1,410 검산줄 — 보스별 1인 값과 패스 배율을 같이 적는다 (v138 · 음즈 v137 P1) */
    var hardDeriv = hardDerivText(passOn);
    if (hardDeriv) inner += '<div class="c5r-note" data-c5lib-hardderiv="1" style="margin-top:2px">' + hardDeriv + '</div>';
    inner += '<div class="c5r-scroll-x"><div class="c5r-tabchips">'
      + chip("스우 하드 <b>50</b>") + chip("데미안 하드 <b>50</b>") + chip("루시드 하드 <b>65</b>")
      + chip("윌 하드 <b>75</b>") + chip("더스크 카오스 <b>65</b>") + chip("진 힐라 하드 <b>90</b>")
      + chip("듄켈 하드 <b>75</b>") + chip("검은 마법사 하드 <b>600</b> 월간")
      + "</div></div>";
    inner += '<div class="c5r-mount" id="calc-lib" data-calc="liberation">'
      + '<b>해방 일정 계산기</b> — 보유 흔적은 자동(수정 가능), 패스·보스 난이도·파티 인원을 넣으면 '
      + "<b>해방 날짜와 주차별 누적</b>이 나와요."
      + '<span class="hint">계산 모듈을 못 찾았어요 — 새로고침하면 붙어요.</span>'
      + "</div>";
    inner += checkRow("t3_quest", '<div class="c5r-t">해방 퀘스트 선행 수락</div>'
      + '<div class="c5r-u">주간 보스 7종 돌기 <b>전에</b> 수락해야 흔적이 쌓여요</div>', badge(isCk("t3_quest")), { icon: ic("e:🔓") });
    inner += checkRow("t3_geommit", '<div class="c5r-t">주간 보스 7종 + 검은 마법사 주간 확보</div>'
      + '<div class="c5r-u">' + (gw ? (passOn ? "일반 월드 — 이 캐릭터 <b>제네시스 패스 ON ×3</b> 기준으로 모아 해방" : "일반 월드 — 이 캐릭터 <b>제네시스 패스 OFF ×1</b> 기준(패스는 Lv.255+ 해방 진행 캐릭터만 구매)")
        : libTimingText(root.CH5 && typeof root.CH5.prefs === "function" ? root.CH5.prefs() : null)) + '</div>', badge(isCk("t3_geommit")), { icon: ic("e:⚔️") });
    /* 37차 — 이미 해방을 마친 캐릭터 안내 (v255: 계산기 전체가 아코디언이라 inner 는 그대로 본문에) */
    if (libDone) {
      h += note("이 캐릭터는 <b>해방을 마쳤어요</b> — 아래 계산기에서 새 캐릭터 해방 일정을 따로 계산해 볼 수 있어요.");
    }
    h += inner;
    h += note(gw
      ? (passOn
        ? "흔적 = <b>인원으로 나눈 뒤 내림</b> → <b>패스 ON ×3</b> (제네시스 패스 · Lv.255+ 해방 진행 캐릭터)<br>"
          + "· 주간 초기화 목요일 0시 · 검은 마법사는 월간<br>"
          + "· 파티 최대: 스우 2인 · 나머지 6인"
        : "흔적 = <b>인원으로 나눈 뒤 내림</b> → <b>패스 OFF ×1</b> (제네시스 패스 미보유 · Lv.255+ 해방 진행 캐릭터면 구매 가능)<br>"
          + "· 주간 초기화 목요일 0시 · 검은 마법사는 월간<br>"
          + "· 파티 최대: 스우 2인 · 나머지 6인")
      : passOn
        ? "흔적 = <b>인원으로 나눈 뒤 내림</b> → 패스 <b>×3</b> (3/17 23:59까지)<br>"
          + "· 패스 없음(×1): 주간 470 · 검은 마법사 600 · 합계 1,070<br>"
          + "· 주간 초기화 목요일 0시 · 검은 마법사는 월간<br>"
          + "· 파티 최대: 스우 2인 · 나머지 6인<br>"
          + "· 패스 상세는 위 <b>💳 패스 가격·종료</b> 아코디언"
        : "흔적 = <b>인원으로 나눈 뒤 내림</b> → 패스 <b>없음 ×1</b> (계산기에서 패스를 켜면 ×3)<br>"
          + "· 패스 ON(×3): 주간 1,410 · 검은 마법사 1,800 · 합계 3,210<br>"
          + "· 주간 초기화 목요일 0시 · 검은 마법사는 월간<br>"
          + "· 파티 최대: 스우 2인 · 나머지 6인<br>"
          + "· 패스 상세는 위 <b>💳 패스 가격·종료</b> 아코디언");
    return h;
  }

  function mesoBody(ctx) {
    var C = CALC(), h = "";
    /* C5_ICONS 보스 아이콘 — 고가 결정석 6종 */
    var top = [];
    if (C && C.crystals && C.crystals.WEEKLY) {
      var list = C.crystals.WEEKLY.slice(0);
      list.sort(function (a, b) {
        var pa = a.diffs[0] ? a.diffs[0][1] : 0, pb = b.diffs[0] ? b.diffs[0][1] : 0;
        return pb - pa;
      });
      top = list.slice(0, 6);
    }
    if (top.length) {
      h += '<div class="c5r-sub-h">고가 결정석 <b>TOP 6</b> <span>1인 · 최고 난이도 판매가</span></div>';
      h += '<div class="c5r-top6">';
      for (var i = 0; i < top.length; i++) {
        var b = top[i], d0 = b.diffs[0];
        h += '<div class="t"><span class="c5r-ico">' + ic("b:" + b.name, d0[0]) + "</span>"
          + '<b>' + esc(b.name) + "</b><i>" + esc(d0[0]) + " · " + money(d0[1]) + "</i></div>";
      }
      h += "</div>";
    }
    h += '<div class="c5r-tags"><span class="lb">대적자 코인샵 한도</span>'
      + chip("심연의 환생의 불꽃 <b>25</b>") + chip("블랙 큐브 <b>25</b>") + chip("화이트 에디셔널 큐브 <b>50</b>") + "</div>";
    h += warn("⚠️ <b>아스트라 보조무기</b>에는 대적자 코인샵 <b>사용 불가</b> — "
      + '<a href="' + LINKS.notice + '" target="_blank" rel="noopener">아스트라 보조무기 사양 변경·복구 안내 ↗</a>');
    h += note("위 <b>TOP 6</b>은 1인 · 최고 난이도 판매가 기준이에요. 결정석은 <b>캐릭터당 주 12개</b>, 메이플ID당 주 90개까지 팔 수 있고, "
      + "파티로 잡으면 <b>판매가 ÷ 인원(내림)</b>이 내 몫이에요.");
    return h;
  }

  function linkBody(kind, gw) {
    if (kind === "boss") {
      /* v174 — 일반 월드에는 메이린·힐데 같은 챌린저스 전용 보스 링크를 숨겨요 */
      return '<div class="c5r-links">'
        + extLink(LINKS.notice, "아스트라 보조무기 사양 변경 및 복구 안내", "공지 직링크")
        + extLink(LINKS.updContent, "1.2.422 컨텐츠·개선 — 해방 미션 장비 제한 삭제 · 일퀘 심볼 30개", "업데이트")
        + (gw ? "" : extLink(LINKS.updEvent, "1.2.422 이벤트 — 메이린 재오픈 · 제네시스 패스 · VIP 사우나", "업데이트"))
        + (gw ? "" : extLink(LINKS.hilde, "시즌 보스 힐데 격파 이벤트", "이벤트"))
        + (gw ? "" : extLink(LINKS.hildeNotice, "시즌 보스 힐데 프리아 오류 수정 · 사과 보상 안내", "공지 직링크"))
        + (gw ? "" : extLink(LINKS.ch1Notice, "챌린저스 월드 접속 장애·서버 점검 보상 안내 (챌린저스 1월드 · 1/6 23:59)", "공지 직링크"))
        + extLink(LINKS.sauna, "VIP 사우나", "이벤트")
        + "</div>";
    }
    return '<div class="c5r-links">'
      + extLink(LINKS.event, "[챌린저스 월드] 챌린저스 월드 시즌 5", "이벤트")
      + extLink(LINKS.goldrich, "골드리치의 비밀금고 (12/17~1/20 · 숨은 미션: 금고 손잡이 100번)", "이벤트")
      + extLink(LINKS.whiteArks, "화이트 아르크스 출석 · 스페셜 드링크", "이벤트")
      + extLink(LINKS.snowRush, "아르크스 스노우 러시", "이벤트")
      + extLink(LINKS.tradeShop, "교역 주화 상점 & 아르크스의 보안관", "이벤트")
      + extLink(LINKS.arena, "챌린저스 길드 아레나 (주간 12/24~2/3 · 토너먼트 2/4~2/14 · 집결의 종 3/17)", "이벤트")
      + extLink(LINKS.updEvent, "1.2.422 업데이트 안내 (이벤트)", "업데이트")
      + extLink(LINKS.updContent, "1.2.422 업데이트 안내 (컨텐츠·개선)", "업데이트")
      + extLink(LINKS.noticeSelection, "SELECTION 쇼케이스 선물지급 안내", "공지 직링크")
      + extLink(LINKS.hildeNotice, "힐데 오류 사과 보상 안내 (솔 에르다 5 · 조각 교환권 150 · 상급 EXP 2,000)", "공지 직링크")
      + extLink(LINKS.ch1Notice, "챌린저스 월드 접속 장애·서버 점검 보상 안내 (경험치 4배 쿠폰 4 · VIP 부스터 10 · 상급 EXP 2,000)", "공지 직링크")
      + "</div>"
      + '<div class="c5r-note" style="margin-top:6px;line-height:1.7">'
      + (gw ? "" : '· 1.2.422 — <b>메이린(노멀)</b> 보스 Lv.235(270→235) · HP -92.4% · 데스카운트 5→10 · 입장은 <b>챌린저스 월드 Lv.260+</b> · <b>챌린저스 월드 미션 또는 아이템 버닝 PLUS의 메이린 처치 미션 진행 중(미완료) 캐릭터만</b> (일반 월드 캐릭터는 입장 불가) · 주간 보스 제한 밖·1인 전용<br>')
      + (gw ? "" : '· <b>힐데 프리아 오류 수정</b>(ver1.2.422(5) · 채널 점검 20:40~21:40) — 프리아 최종 데미지를 직업별로 보정했어요: <b>히어로 +35% · 렌 +20%</b> (47직업 전체는 <a href="' + LINKS.hildeNotice + '" target="_blank" rel="noopener" style="color:#ffc2c2">공지 150712 ↗</a>) · 사과 보상은 「메이플 운영자」 NPC에서 1/8 23:59까지<br>')
      + '</div>'
      + (gw ? '' : '<div class="c5r-note" style="margin-top:4px;line-height:1.7">· <b>챌린저스 월드 점검 보상</b> — 「메이플 운영자」 NPC 수령 · 1/6 23:59까지 · 챌린저스 1월드 전용'
        + '<div class="c5-note-sm">· 경험치 4배 쿠폰(30분) 4(유효 7일) · VIP 부스터 10 · 상급 EXP 교환권 2,000(260+) · 메이플ID당 1회 · 챌린저스 2·3·4 월드 제외 <a href="' + LINKS.ch1Notice + '" target="_blank" rel="noopener" style="color:#ffc2c2">공지 150734 ↗</a></div></div>');
  }

  /* ══════════════════════════════════════════════════════════════════
     v258 — 🧮 보스 세팅 최적화 (maplescouter /ko/optimizer 규칙)
       서브탭 4종: ① 하이퍼/유니온/보약 ② 헥사스탯 ③ 챔피언의 가호 ④ 무기/보조무기
       엔진: DK.BOSS_OPT (core.js 끝 v258 블록) · 스타일: .c5bo-*
     ══════════════════════════════════════════════════════════════════ */
  var BO_ED = { name: null, sig: null, e: null }, BO_RES = { name: null, sig: null, r: null };
  function boNum(v) { var n = Number(v); return isFinite(n) ? n : 0; }
  function boInt(v, lo, hi) { var n = Math.round(boNum(v)); if (lo != null) n = Math.max(lo, n); if (hi != null) n = Math.min(hi, n); return n; }
  function boEsc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function boPctTxt(v) { var n = boNum(v); if (Math.abs(n) < 0.0005) return "0%"; return (n > 0 ? "+" : "") + n.toFixed(3) + "%"; }
  /* v268 — 요약 스냅샷(부분 데이터)과 API 전체 데이터의 캐시 혼선 방지: 데이터 지문과 안전 폴백 */
  function boStrHash(s) { s = String(s == null ? "" : s); var h = 5381, i; for (i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); }
  function boHexaFp(hs) {
    try {
      if (!hs || !hs.cores) return "0";
      var cs = hs.cores, o = [], i, c;
      for (i = 0; i < cs.length; i++) { c = cs[i] || {}; o.push(((c.open === false) ? "x" : "o") + [((c.main || {}).name || ""), ((c.main || {}).lv || 0), ((c.sub1 || {}).name || ""), ((c.sub1 || {}).lv || 0), ((c.sub2 || {}).name || ""), ((c.sub2 || {}).lv || 0)].join(",")); }
      return "n" + cs.length + "|l" + (hs.level_sum != null ? hs.level_sum : "") + "|" + boStrHash(o.join(";"));
    } catch (e) { return "e"; }
  }
  function boDrinkFp(dr) {
    try {
      if (!dr) return "0";
      var e = dr.effect || ((dr.lines || [])[0] || {}).effect || "";
      return (dr.found === false ? "0" : "1") + "|" + boStrHash(String(dr.name || "") + "|" + String(e));
    } catch (e) { return "e"; }
  }
  function boPickHexa(d, od) {
    try { if (d && d.hexa_stat && (d.hexa_stat.cores || []).length) return d.hexa_stat; } catch (e1) {}
    try { var sd = root.CH5 && root.CH5.state && root.CH5.state.data; if (sd && sd.hexa_stat && (sd.hexa_stat.cores || []).length) return sd.hexa_stat; } catch (e2) {}
    try { var p = od && od.payload; if (p && p.hexa_stat && (p.hexa_stat.cores || []).length) return p.hexa_stat; } catch (e3) {}
    try {
      var hs = od && od.payload && od.payload.recon && od.payload.recon.hexastat;
      if (hs && hs.length) {
        var cores = [], i, lsum = 0;
        for (i = 0; i < hs.length; i++) { var c = hs[i] || {}; var lv1 = Number(c.ml) || 0, lv2 = Number(c.l1) || 0, lv3 = Number(c.l2) || 0; lsum += lv1 + lv2 + lv3;
          cores.push({ no: i + 1, open: true, main: { name: c.m || "", lv: lv1 }, sub1: { name: c.s1 || "", lv: lv2 }, sub2: { name: c.s2 || "", lv: lv3 } }); }
        return { cores: cores, open_count: cores.length, level_sum: lsum };
      }
    } catch (e4) {}
    try { if (d && d.hexa_stat) return d.hexa_stat; } catch (e5) {}
    return null;
  }
  function boPickDrink(d, od) {
    var dr = (d && d.drink) || null;
    if (dr && dr.found !== false && (dr.effect || (dr.lines || []).length)) return dr;
    try { var sd = root.CH5 && root.CH5.state && root.CH5.state.data; if (sd && sd.drink && sd.drink.found !== false && (sd.drink.effect || (sd.drink.lines || []).length)) return sd.drink; } catch (e1) {}
    try { var p = od && od.payload; if (p && p.drink && p.drink.found !== false && (p.drink.effect || (p.drink.lines || []).length)) return p.drink; } catch (e2) {}
    try {
      var sk = od && od.payload && od.payload.recon && od.payload.recon.skills;
      if (sk && sk.length) {
        for (var i = 0; i < sk.length; i++) {
          var s = sk[i] || {}, nm = String(s.n || "");
          if (/드링크|선인장/.test(nm)) return { found: true, name: nm, level: Number(s.l) || 0, effect: String(s.e || "") };
        }
      }
    } catch (e3) {}
    return dr;
  }
  function boDataFp(d, od) {
    try {
      var o = [String((d && d.job) || ""), JSON.stringify((d && d.stats) || null), JSON.stringify((d && d.hyper_stat) || null),
        JSON.stringify((d && d.union_raider) || null), JSON.stringify((d && d.links) || null), JSON.stringify((d && d.link_presets) || null),
        String((d && d.link_preset_no) || 0), JSON.stringify((d && d.union_presets) || null), String((d && d.union_preset_no) || 0),
        JSON.stringify((d && d.ability_presets) || null), JSON.stringify((d && d.item_presets) || null)];
      return "d=" + boStrHash(o.join("~")) + "|hx=" + boHexaFp(boPickHexa(d, od)) + "|dr=" + boDrinkFp(boPickDrink(d, od));
    } catch (e) { return "d=e"; }
  }
  function boResGet(C) { return (C && BO_RES.name === C.name && BO_RES.sig === C.sig) ? BO_RES.r : null; }
  function boResPut(C, key, r) {
    var cur = (C && BO_RES.name === C.name && BO_RES.sig === C.sig && BO_RES.r) ? BO_RES.r : {};
    var nr = {}, k; for (k in cur) if (Object.prototype.hasOwnProperty.call(cur, k)) nr[k] = cur[k];
    nr[key] = r; BO_RES = { name: C.name, sig: C.sig, r: nr };
  }
  function boCtxNow(ctx) {
    var d = null; try { d = charData(ctx) || {}; } catch (e0) { d = {}; }
    var B = root.DK && root.DK.BOSS_OPT ? root.DK.BOSS_OPT : null;
    var od = null; try { od = root.C5_SPEC && root.C5_SPEC.optData ? root.C5_SPEC.optData() : null; } catch (e1) { od = null; }
    var dEff = d || {};
    try {
      var hsP = boPickHexa(d, od), drP = boPickDrink(d, od);
      var needHx = (hsP && hsP !== dEff.hexa_stat), needDr = (drP && drP !== dEff.drink);
      if (needHx || needDr) {
        var d2 = {}, k0; for (k0 in dEff) if (Object.prototype.hasOwnProperty.call(dEff, k0)) d2[k0] = dEff[k0];
        if (needHx) d2.hexa_stat = hsP; if (needDr) d2.drink = drP;
        dEff = d2;
      }
    } catch (eP) {}
    var model = null, inp = null;
    if (B && dEff && dEff.level) {
      try {
        model = B.buildModel({ card: od ? od.reconCard : null, payload: od ? od.payload : null, pick: od ? od.pick : null, d: dEff });
        inp = B.defaults(dEff, od || {});
        var wl = B.readWeaponLines(dEff, od || {});
        inp.wLines = wl.wLines; inp.sLines = wl.sLines;
        var ws = inp.wLines, ss = inp.sLines, wb = 0, wa = 0, sb = 0, sa = 0, i;
        for (i = 0; i < ws.length; i++) { if (ws[i].k === "boss") wb += ws[i].v; else if (ws[i].k === "atkPct") wa += ws[i].v; }
        for (i = 0; i < ss.length; i++) { if (ss[i].k === "boss") sb += ss[i].v; else if (ss[i].k === "atkPct") sa += ss[i].v; }
        inp.wEdit = { wBoss: wb, wAtk: wa, wIgnore: 0, sBoss: sb, sAtk: sa, sIgnore: 0 };
        inp.wCur = { atkPct: wa + sa, boss: wb + sb };
      } catch (e2) { model = null; inp = null; }
    }
    var ci = B && root.DK.HUNT_OPT ? root.DK.HUNT_OPT.classInfo(dEff ? dEff.job : "") : null;
    var sig = "";
    try { sig = String(dEff && dEff.name || "") + "|" + (Number(dEff && dEff.level) || 0) + "|" + (od ? String(od.hexa || "") + "|" + JSON.stringify(od.pick || null) + "|" + (od.reconCard ? [od.reconCard.atk, od.reconCard.boss, od.reconCard.cd, od.reconCard.ignore].join(",") : "x") : "nood") + "|" + boDataFp(dEff, od); } catch (e3) { sig = String(dEff && dEff.name || ""); }
    return { d: dEff, B: B, od: od, model: model, inp: inp, ci: ci, name: String(dEff && dEff.name || ""), has: !!(model && inp), sig: sig };
  }
  function boEnsureEdit(C) {
    if (BO_ED.name !== C.name || BO_ED.sig !== C.sig || !BO_ED.e) BO_ED = { name: C.name, sig: C.sig, e: { inp: JSON.parse(JSON.stringify(C.inp)) } };
    return BO_ED.e.inp;
  }
  /* v260 — 세부 조정(서브탭·입력·결과) 펼침 상태 — 캐릭터(name·sig)가 바뀌면 다시 접힘 */
  var BO_OP = { name: null, sig: null, open: false };
  function boIsOpen(C) {
    if (!C) return false;
    if (BO_OP.name !== C.name || BO_OP.sig !== C.sig) { BO_OP = { name: C.name, sig: C.sig, open: false }; return false; }
    return !!BO_OP.open;
  }
  function boSetOpen(C, on) { if (!C) return; BO_OP = { name: C.name, sig: C.sig, open: !!on }; }
  function boShowDetail(acc, on, C) {
    if (!acc) return;
    var d = acc.querySelector("[data-c5bo-detail]"); if (d) d.hidden = !on;
    /* v261 — 펼치면 상단 큰 중앙 버튼(.c5bo-top) hidden · 다시 접으면 복원 */
    var tp = acc.querySelector(".c5bo-top"); if (tp) tp.hidden = !!on;
    var b = acc.querySelector("[data-c5bo-more]");
    var mb = b ? b.closest(".c5bo-morebar") : null; if (mb) mb.hidden = !on;
    if (b) { b.setAttribute("aria-expanded", on ? "true" : "false"); b.textContent = "세부 조정 접기"; }
    boSetOpen(C, on);
  }
  /* v267 — 섹션 중앙 화살표: 가로선 없는 무테 둥근 우향 쉐브론(아코디언/셀렉트 쉐브론을 오른쪽으로 90° 돌린 형태) */
  var C5BO_ARW_R = "<svg viewBox='0 0 16 16' fill='none' stroke='currentColor' stroke-width='2.1' stroke-linecap='round' stroke-linejoin='round'><path d='M6 3.5l4.5 4.5L6 12.5'/></svg>";
  function boCD(id, val, opts, aria) {
    var DD = root.C5DD;
    if (!DD) return "";
    return DD.html({ id: id, value: String(val), options: opts, aria: aria || id, list: true, attrs: 'data-c5bo-dd="' + id + '"' });
  }
  /* v267 — <label> 대신 <div>: iOS Safari 에서 label 안 버튼(C5DD)을 누르면 click 이 두 번 와 팝오버가 바로 닫히던 버그 */
  function boField(label, inner) { return '<div class="c5bo-f"><span class="c5bo-fl">' + label + '</span>' + inner + '</div>'; }
  function boInput(k, v, aria) {
    return '<input class="c5bo-in" type="text" inputmode="numeric" autocomplete="off" data-c5bo-in="' + k + '" value="' + boEsc(v) + '" aria-label="' + boEsc(aria || k) + '">';
  }

  function boPlanHtml(r2) {
    var plan = (r2 && r2.plan) || [];
    if (!plan.length) return '<div class="c5bo-note">이미 최적 배치예요.</div>';
    var hh = '<details class="c5bo-plan" open><summary>변경 순서 안내 · ' + plan.length + '단계<span class="c5chev" aria-hidden="true"></span></summary><ol class="c5bo-steps">';
    for (var p2 = 0; p2 < plan.length; p2++) {
      var st2 = plan[p2];
      var fn2 = st2.from ? (root.DK.HEXA_TYPE_NAME[st2.from] || st2.from) : "선택 안 함";
      var tn2 = st2.to ? (root.DK.HEXA_TYPE_NAME[st2.to] || st2.to) : "선택 안 함";
      hh += '<li>' + (st2.core + 1) + '코어 · ' + (st2.slot === 0 ? "메인" : ("에디셔널" + st2.slot)) + ': ' + boEsc(fn2) + ' → ' + boEsc(tn2) + (st2.wait === "clear" ? " (비우기)" : (st2.wait === "set" ? " (지정)" : "")) + '</li>';
    }
    return hh + '</ol></details>';
  }
  /* v259 — 헥사스탯 비교 행: 슬롯별 기존 → 최적 (바뀐 슬롯만 검빨 강조) */
  /* v267 — 헥사스탯 [기존 코어 | 최적 코어] 나란히 출력: API 실제 보유 코어(1~N번 · 레벨·옵션)를 기존으로, 레벨은 그대로 두고 옵션 종류만 최적화한 최적 코어를 오른쪽에 */
  function boHexaHtml(inp, r2) {
    var cur = (inp && inp.hexa) || [], before = (r2 && r2.best && r2.before) ? r2.before : cur, best = (r2 && r2.best) ? r2.best : null;
    var TN = (root.DK && root.DK.HEXA_TYPE_NAME) || {};
    if (!before.length) return '<div class="c5bo-note">보유한 헥사스탯 코어 정보가 없어요 — 6차 전직 후 헥사스탯 코어를 개방하면 여기에 표시돼요.</div>';
    var hh = '<div class="c5bo-hhd" data-c5bo-hhd="1"><span class="old">기존 코어</span><span class="new">최적 코어</span></div>';
    for (var cc = 0; cc < before.length; cc++) {
      var oc = before[cc] || [], bc = (best && best[cc]) ? best[cc] : oc;
      var anyChg = !!(best && oc.some(function (x, j) { return String(x.k) !== String((bc[j] || {}).k); }));
      hh += '<div class="c5bo-hcore" data-c5bo-hcore="' + (cc + 1) + '"><b class="c5bo-hcn">' + (cc + 1) + '코어</b>';
      hh += '<div class="c5bo-hside old" data-c5bo-hb="old"><em>기존</em>';
      for (var sj = 0; sj < 3; sj++) {
        var c0 = oc[sj] || { k: "", lv: 0 };
        hh += '<div class="c5bo-hrow"><span>' + (sj === 0 ? "메인" : ("에디셔널" + sj)) + '</span><b>' + boEsc(c0.k ? (TN[c0.k] || c0.k) : "—") + '</b><i>Lv.' + boEsc(c0.lv) + '</i></div>';
      }
      hh += '</div><div class="c5bo-hside new' + (anyChg ? ' chg' : '') + '" data-c5bo-hb="new"><em>최적</em>';
      for (var sk = 0; sk < 3; sk++) {
        var b0 = bc[sk] || { k: "", lv: 0 }, o0 = oc[sk] || { k: "" };
        var chg0 = !!(best && String(o0.k) !== String(b0.k));
        hh += '<div class="c5bo-hrow"><span>' + (sk === 0 ? "메인" : ("에디셔널" + sk)) + '</span><b' + (chg0 ? ' class="chg"' : '') + '>' + boEsc(b0.k ? (TN[b0.k] || b0.k) : "—") + '</b><i>Lv.' + boEsc(b0.lv) + '</i></div>';
      }
      hh += '</div></div>';
    }
    return hh;
  }
  /* v267 — 챔피언의 가호 레벨 → 실제 증가 옵션 수치 문자열 (공식: 올스탯 +10·HP +500 / 공마 +5 / 보공 +2% / 방무 +2% / 크뎀 +0.50% per Lv) */
  function boChampTxt(key, lv) {
    lv = Math.max(0, Math.min(5, Math.round(Number(lv) || 0)));
    if (!lv) return "0";
    var s = "Lv." + lv + "  ";
    if (key === "all") return s + "+" + (10 * lv) + " / +" + comma(500 * lv);
    if (key === "atk") return s + "+" + (5 * lv);
    if (key === "boss") return s + "+" + (2 * lv) + "%";
    if (key === "ignore") return s + "+" + (2 * lv) + "%";
    if (key === "cd") return s + "+" + (0.5 * lv).toFixed(2) + "%";
    return s;
  }
  function bossOptBody(ctx) {
    var C = boCtxNow(ctx), B = C.B;
    if (!B) return "";
    var ci = C.ci || root.DK.HUNT_OPT.classInfo("");
    var inp = C.has ? boEnsureEdit(C) : null;
    var res = boResGet(C);   /* v268 — name + sig(hexa_stat·drink 포함) 일치 시만 캐시 사용 */
    var open = boIsOpen(C);   /* v260 — 세부 조정(서브탭·입력·결과) 펼침 상태 */
    var h = '<div class="c5bo" data-c5bo-root="1">';
    h += '<div class="c5bo-card" data-c5bo-card="1">';
    /* v260 — IMG_5120 ✨ 추천받기 카드와 같은 중앙 버튼 카드 (클릭 전엔 카드 안에 이 버튼 하나만) */
    /* v261 — 닫힘일 때만 큰 중앙 버튼 표시 · 펼치면 hidden (하단 [최적화 하기]로 재계산) */
    h += '<div class="c5bo-top"' + (open ? ' hidden' : '') + '><button type="button" class="c5bo-go" data-c5bo-go="top">✨ 보스 최적화 하기</button></div>';
    if (!C.has) {
      h += '<div class="c5bo-na">환산 데이터가 준비되면 보스 세팅 최적화를 열 수 있어요 — 캐릭터를 등록한 뒤 다시 확인해 주세요.</div>';
    }
    /* v268 — 닫힘 상태에서는 [세부 조정 · 입력값 펼치기] 버튼 제거(큰 버튼 하나만) · 펼친 상태에서만 우측 작은 [접기] */
    h += '<div class="c5bo-morebar"' + (open ? '' : ' hidden') + '><button type="button" class="c5bo-more" data-c5bo-more="1" aria-expanded="' + (open ? 'true' : 'false') + '" aria-controls="c5bo-detail">세부 조정 접기</button></div>';
    h += '<div class="c5bo-detail" id="c5bo-detail" data-c5bo-detail="1"' + (open ? '' : ' hidden') + '>';
    /* 서브탭 */
    /* v259 — 1줄 다크 세그먼트 바(30px): 내실 | 헥사스탯 | 가호 | 무보 */
    h += '<div class="c5bo-tabs" role="tablist">'
      + '<button type="button" class="c5bo-tab on" data-c5bo-tab="main" role="tab" aria-selected="true">내실</button>'
      + '<button type="button" class="c5bo-tab" data-c5bo-tab="hexa" role="tab" aria-selected="false">헥사스탯</button>'
      + '<button type="button" class="c5bo-tab" data-c5bo-tab="champ" role="tab" aria-selected="false">가호</button>'
      + '<button type="button" class="c5bo-tab" data-c5bo-tab="weapon" role="tab" aria-selected="false">무보</button>'
      + '</div>';

    /* ── ① 하이퍼/링크/유니온/보약 ── */
    h += '<div class="c5bo-pane on" data-c5bo-pane="main">';
    if (inp) {
      var tgl = [["includeHyper", "하이퍼"], ["includeUnion", "유니온"], ["includeLink", "링크"], ["includePotion", "보약"]];
      /* v259 — 인라인 체크박스 1줄 (☑ 하이퍼 ☑ 유니온 ☑ 링크 ☑ 보약) */
      h += '<div class="c5bo-cks">';
      for (var t = 0; t < tgl.length; t++) {
        var on = inp[tgl[t][0]] !== false;
        h += '<label class="c5bo-ck"><input type="checkbox" data-c5bo-tgl="' + tgl[t][0] + '"' + (on ? ' checked' : '') + '><span>' + tgl[t][1] + '</span></label>';
      }
      h += '</div>';
      /* v261 — 자동으로 불러온 프리셋 캡션 (보스용 하이퍼 · 링크 프리셋) */
      var bhpNo = Number(inp.hyperPresetNo) || 1, blkNo = Number(inp.linkPresetNo) || 0;
      h += '<div class="c5bo-pre" data-c5bo-pre="1"><span>불러온 프리셋</span>'
        + '<span>하이퍼 <b data-c5bo-pno="hyper">P' + bhpNo + ' 자동</b></span>'
        + '<span>유니온 <b data-c5bo-pno="union">P' + (Number(inp.unionPresetNo) || 1) + ' 자동</b></span>'
        + '<span>링크 <b data-c5bo-pno="link">' + (blkNo && (inp.links || []).length ? ('P' + blkNo + ' 자동') : ((inp.links || []).length ? '현재 적용' : '없음')) + '</b></span>'
        + '<span>어빌 <b data-c5bo-pno="ability">' + (Number(inp.abilityPresetNo) ? 'P' + Number(inp.abilityPresetNo) + ' 자동' : '없음') + '</b></span>'
        + '<span>장비 <b data-c5bo-pno="equip">' + (Number(inp.equipPresetNo) ? 'P' + Number(inp.equipPresetNo) + ' 자동' : '없음') + '</b></span></div>';
      var defOpts = [["auto", "자동"], ["50", "50%"], ["100", "100%"], ["150", "150%"], ["200", "200%"], ["250", "250%"], ["300", "300%"], ["380", "380%"]];
      var defVal = inp.defenseAuto !== false ? "auto" : String(inp.defense);
      var coreOpts = []; for (var cn = 1; cn <= 6; cn++) coreOpts.push([String(cn), cn + "개"]);
      h += '<div class="c5bo-grid">'
        + boField("보스 방어율", boCD("c5bo-def", defVal, defOpts, "보스 방어율"))
        + boField("캐릭터 레벨", boInput("level", inp.level))
        + boField("전투시 크확", boInput("crit", inp.crit))
        + boField("목표 아케인", boInput("arcTarget", inp.arcTarget, "목표 아케인포스 레벨"))
        + boField("제외 하이퍼P", boInput("exclude", inp.exclude, "제외 하이퍼포인트"))
        + boField("유니온 칸수", boInput("unionCells", inp.unionCells))
        + boField("가호 적용", boCD("c5bo-champ", inp.champOn, [["적용", "적용"], ["미적용", "미적용"]], "가호 적용여부"))
        + boField("추가 보약P", boInput("extraPotion", inp.extraPotion, "추가 보약 포인트"))
        + boField("보약 초기화", boCD("c5bo-potreset", inp.potionReset, [["초기화X", "초기화X"], ["초기화O", "초기화O"]], "보약 초기화"))
        + boField("추가 링크3", boInput("extraLink3", inp.extraLink3, "추가 링크 3레벨"))
        + boField("링크3 최적화", boCD("c5bo-linkmode", inp.linkMode, [["최고효율", "최고효율"], ["현재우선", "현재우선"]], "링크 3레벨 최적화"))
        + '</div>';
      var r1 = res && res.all ? res.all : null;
      /* v263 — 섹션 카드(하이퍼·유니온·보약) + 2열 그리드 + 유지(흐린 숫자)/변경(검빨 → + 증감 배지) 위계 */
      var rowsH = B.hyperRows(ci), rowsU = B.unionRows(ci);
      /* v265 — 챌린저스처럼 유니온이 없는 캐릭터(프리셋 0 · 모든 칸 0): 9칸 그리드 대신 한 줄 안내만 */
      var boUnionNone = function (inp2, rowsU2, r12) {
        if (!inp2) return false;
        for (var qi = 0; qi < rowsU2.length; qi++) {
          var qk = rowsU2[qi][0];
          if (Number(inp2.union[qk] || 0) !== 0) return false;
          if (r12 && r12.union && r12.union[qk] != null && Number(r12.union[qk]) !== 0) return false;
        }
        return true;
      };
      var boRow = function (kind, key, label, curV, optV) {
        /* v266 — [기존 pill | → | 최적 pill] 3열 비포·애프터 행 (IMG_5147) */
        var has = optV != null && optV !== "";
        var chg = has && String(optV) !== String(curV);
        var same = has && !chg;
        var cls = same ? ' same' : (chg ? ' chg-row' : '');
        var dv = chg ? (Number(optV) - Number(curV)) : 0;
        var pre = kind === 'h' ? '하이퍼 ' : (kind === 'u' ? '유니온 ' : '보약 ');
        var lab = boEsc(label);
        /* v267 — 행마다 → 반복 없음: 기존 pill(1열) + 최적 pill(3열, 옵션명+숫자 대칭) 두 자식만 */
        return '<div class="c5bo-tr' + cls + '" role="row" data-c5bo-row="' + kind + ':' + key + '">'
          + '<div class="c5bo-pill old"><span class="c5bo-th">' + lab + '</span>'
          + '<input class="c5bo-cell" type="text" inputmode="numeric" autocomplete="off" data-c5bo-' + kind + '="' + key + '" value="' + boEsc(curV) + '" aria-label="기존 ' + pre + lab + '"></div>'
          + '<div class="c5bo-pill new"><span class="c5bo-th">' + lab + '</span>'
          + '<span class="c5bo-out' + (has ? (chg ? ' chg' : ' dim') : ' dim') + '" data-c5bo-o' + kind + '="' + key + '">' + (has ? boEsc(optV) : '—') + '</span>'
          + '<span class="c5bo-dlt" data-c5bo-d' + kind + '="' + key + '">' + (chg ? ((dv > 0 ? '+' : '') + dv) : '') + '</span></div></div>';
      };
      var boBaHd = '<div class="c5bo-bahd" data-c5bo-bahd="1"><span class="old">기존</span><span></span><span class="new">최적</span></div>';
      /* v267 — 섹션(테이블)마다 화살표 딱 1개: 기존·최적 컬럼 사이 세로 정중앙 · 바뀐 행이 있으면 연빨강 틴트 */
      var boTbl = function (rowsHtml, anyChg) {
        return '<div class="c5bo-tbl" role="table">' + rowsHtml
          + '<span class="c5bo-tbl-ar' + (anyChg ? ' chg' : '') + '" aria-hidden="true">' + C5BO_ARW_R + '</span></div>';
      };
      h += '<div class="c5bo-secs">';
      h += '<div class="c5bo-legend" data-c5bo-legend="1">빨강 = 추천이 달라진 항목 · 그대로면 기본 색</div>';
      h += '<div class="c5bo-tblwrap" data-c5bo-wrap="hyper"><div class="c5bo-cap"><span class="c5bo-bdg old">하이퍼</span><span class="c5bo-pno" data-c5bo-pno="hyperTbl">P' + bhpNo + ' 자동</span></div>' + boBaHd;
      var bh = '', bAny = false, rwH = '';
      for (var a = 0; a < rowsH.length; a++) {
        var hk = rowsH[a][0], hv0 = inp.hyper[hk] == null ? 0 : inp.hyper[hk], ho0 = (r1 && r1.hyper && r1.hyper[hk] != null) ? r1.hyper[hk] : null;
        rwH = boRow('h', hk, rowsH[a][1], hv0, ho0); bh += rwH; if (rwH.indexOf('chg-row') >= 0) bAny = true;
      }
      h += boTbl(bh, bAny) + '</div>';
      if (boUnionNone(inp, rowsU, r1)) {
        /* v266 — 유니온 없는 챌린저스: 큰 카드 대신 얇은 한 줄 안내 바(패딩 최소) */
        h += '<div class="c5bo-uem" data-c5bo-wrap="union" data-c5bo-uem="1">챌린저스 월드에서는 유니온을 사용하지 않아요.</div>';
      } else {
        h += '<div class="c5bo-tblwrap" data-c5bo-wrap="union"><div class="c5bo-cap"><span class="c5bo-bdg old">유니온</span><span class="c5bo-pno" data-c5bo-pno="unionTbl">P' + (Number(inp.unionPresetNo) || 1) + ' 자동</span></div>' + boBaHd;
        var bu = '', uAny = false, rwU = '';
        for (var b2 = 0; b2 < rowsU.length; b2++) {
          var uk = rowsU[b2][0], uv0 = inp.union[uk] == null ? 0 : inp.union[uk], uo0 = (r1 && r1.union && r1.union[uk] != null) ? r1.union[uk] : null;
          rwU = boRow('u', uk, rowsU[b2][1], uv0, uo0); bu += rwU; if (rwU.indexOf('chg-row') >= 0) uAny = true;
        }
        h += boTbl(bu, uAny) + '</div>';
      }
      h += '<div class="c5bo-tblwrap" data-c5bo-wrap="potion"><div class="c5bo-cap"><span class="c5bo-bdg old">보약</span></div>' + boBaHd;
      var bp = '', pAny = false, rwP = '';
      for (var pk = 0; pk < B.POT.order.length; pk++) {
        var pkey = B.POT.order[pk], pv0 = inp.potion[pkey] == null ? 0 : inp.potion[pkey], po0 = (r1 && r1.potion && r1.potion[pkey] != null) ? r1.potion[pkey] : null;
        rwP = boRow('p', pkey, B.POT.label[pkey], pv0, po0); bp += rwP; if (rwP.indexOf('chg-row') >= 0) pAny = true;
      }
      h += boTbl(bp, pAny) + '</div>';
      /* v261 — 링크 최적화: 기존 링크(불러온 보스 링크 프리셋) / 최적 링크 5열 아이콘 그리드 + 추천 칩 (v263 섹션 카드) */
      h += (root.C5LK ? root.C5LK.block({ key: 'boss', mode: 'boss', d: C.d, od: C.od, cur: (inp.links || []), lkNo: blkNo,
        note: '보스 추천은 보공·데미지·크뎀·방무 링크를 먼저 봐요(우리 기준 점수).' }) : '');
      h += '</div>';   /* c5bo-secs */
      h += '<div class="c5bo-effc"><span>최종뎀 상승량</span><b data-c5bo-res="mainEff">' + (r1 ? boPctTxt(r1.effPct) : "= 0%") + '</b></div>';
      h += '<div class="c5bo-note">무보엠 최적화는 방무를 고려하지 않아요 · 우리 환산 엔진(RECON) 기준 추정이에요</div>';
    }
    h += '</div>';

    /* ── ② 헥사스탯 ── */
    h += '<div class="c5bo-pane" data-c5bo-pane="hexa">';
    if (inp) {
      var r2 = res && res.hexa ? res.hexa : null;
      h += '<div class="c5bo-grid">'
        + boField("코어 개수", boCD("c5bo-hexacore", String(inp.hexaCoreCount || (inp.hexa ? inp.hexa.length : 3)), coreOpts, "코어 개수"))
        + '</div>';
      h += '<div class="c5bo-legend"><span class="g">바로 변경</span> · 레벨은 그대로 두고 능력치 종류만 다시 배치해요</div>';
      h += '<div class="c5bo-hexa" data-c5bo-hexaout="1">' + boHexaHtml(inp, r2) + '</div>';
      h += '<div class="c5bo-planout" data-c5bo-planout="1">' + (r2 ? boPlanHtml(r2) : '') + '</div>';
      h += '<div class="c5bo-effc"><span>최종뎀 상승량</span><b data-c5bo-res="hexaEff">' + (r2 ? boPctTxt(r2.gainPct) : "= 0%") + '</b></div>';
    }
    h += '</div>';

    /* ── ③ 챔피언의 가호 ── */
    h += '<div class="c5bo-pane" data-c5bo-pane="champ">';
    if (inp) {
      var r3 = res && res.champ ? res.champ : null;
      h += '<div class="c5bo-grid">' + boField("투자 챔피언 코인", boInput("champCoins", inp.champCoins || 0)) + '</div>';
      h += '<div class="c5bo-tblwrap"><div class="c5bo-cap"><span class="c5bo-bdg new">최적 챔피언의 가호</span></div><div class="c5bo-tbl">';
      for (var c3 = 0; c3 < B.CHAMP.length; c3++) {
        var ck = B.CHAMP[c3][0], cl = B.CHAMP[c3][1];
        h += '<div class="c5bo-tr c5bo-tr2"><span class="c5bo-th">' + boEsc(cl === "올스탯/HP" ? "올스탯/HP" : cl) + '</span>'
          + '<span class="c5bo-out" data-c5bo-co="' + ck + '">' + (r3 && r3.alloc ? boEsc(boChampTxt(ck, r3.alloc[ck])) : "—") + '</span></div>';
      }
      h += '</div></div>';
      h += '<div class="c5bo-effc"><span>최종뎀 상승량</span><b data-c5bo-res="champEff">' + (r3 ? boPctTxt(r3.gainPct) : "= 0%") + '</b>'
        + '<i class="c5bo-used" data-c5bo-used="1">' + (r3 ? '사용 코인 ' + boEsc(r3.usedCoins) + ' / ' + boEsc(r3.budget) : '') + '</i></div>';
    }
    h += '</div>';

    /* ── ④ 무기/보조무기 ── */
    h += '<div class="c5bo-pane" data-c5bo-pane="weapon">';
    if (inp) {
      var r4 = res && res.weapon ? res.weapon : null;
      var we = inp.wEdit || { wBoss: 0, wAtk: 0, wIgnore: 0, sBoss: 0, sAtk: 0, sIgnore: 0 };
      var chf = inp.chef || {};
      h += '<div class="c5bo-grid">'
        + boField("무기 윗잠 보공합", boInput("wBoss", we.wBoss))
        + boField("무기 윗잠 공마%합", boInput("wAtk", we.wAtk))
        + boField("무기 윗잠 방무합", boInput("wIgnore", we.wIgnore))
        + boField("보조 윗잠 보공합", boInput("sBoss", we.sBoss))
        + boField("보조 윗잠 공마%합", boInput("sAtk", we.sAtk))
        + boField("보조 윗잠 방무합", boInput("sIgnore", we.sIgnore))
        + boField("무기 종류", boCD("c5bo-wkind", chf.weaponKind || "제네시스", [["제네시스", "제네시스"], ["앱솔", "앱솔"], ["기타", "기타"]], "무기 종류"))
        + boField("리레 레벨", boInput("reLe", chf.reLe == null ? 4 : chf.reLe))
        + boField("컨티 레벨", boInput("conLe", chf.conLe == null ? 4 : chf.conLe))
        + boField("고정 옵션", boCD("c5bo-fix", chf.fix || "고정X", [["고정X", "고정X"], ["공마 고정", "공마 고정"], ["보공 고정", "보공 고정"]], "고정 옵션"))
        + boField("이탈 줄수 (무기)", boInput("exitW", chf.exitW == null ? 0 : chf.exitW))
        + boField("이탈 줄수 (보조)", boInput("exitS", chf.exitS == null ? 0 : chf.exitS))
        + '</div>';
      h += '<div class="c5bo-tblwrap"><div class="c5bo-cap"><span class="c5bo-bdg new">최적 무보 옵션</span></div>';
      h += '<div class="c5bo-tbl">';
      var wl = r4 ? r4.weapon.map(function (l) { return l.label; }).join(" · ") : "—";
      var sl = r4 ? r4.sub.map(function (l) { return l.label; }).join(" · ") : "—";
      h += '<div class="c5bo-wopt"><span>무기</span><b data-c5bo-wo="w">' + boEsc(wl) + '</b></div>';
      h += '<div class="c5bo-wopt"><span>보조</span><b data-c5bo-wo="s">' + boEsc(sl) + '</b></div>';
      h += '</div></div>';
      h += '<div class="c5bo-effc"><span>최종뎀 상승량</span><b data-c5bo-res="weaponEff">' + (r4 ? boPctTxt(r4.gainPct) : "= 0%") + '</b></div>';
      h += '<div class="c5bo-note">무보엠 최적화는 방무를 고려하지 않아요 · 윗잠은 레전드리 3줄(공12/보공40 · 공9/보공35 · 공9/보공30) 안에서 골라요</div>';
    }
    h += '</div>';
    /* v261 — 펼친 아코디언 하단 가운데 [최적화 하기] 하나 (검빨 다크 · 33px) — 현재 선택한 서브탭을 다시 계산 */
    h += '<div class="c5bo-runbar"><button type="button" class="c5bo-run" data-c5bo-run="1">최적화 하기</button></div>';
    h += '</div>';   /* c5bo-detail */
    h += '</div>';   /* c5bo-card */
    h += '</div>';   /* c5bo */
    return h;
  }

  /* DOM 입력 읽기 */
  function boReadDom(acc, baseInp, C) {
    var B = C.B;
    function qv(sel, d) { var el = acc.querySelector(sel); if (!el) return d; return el.value; }
    function qdd(id, d) { var el = acc.querySelector("#" + id) || acc.querySelector('[data-c5bo-dd="' + id + '"]'); if (!el) return d; var v = el.getAttribute("data-value"); return v == null ? el.value : v; }
    var inp = JSON.parse(JSON.stringify(baseInp));
    inp.level = boInt(qv('[data-c5bo-in="level"]', inp.level), 0, 400);
    inp.crit = boInt(qv('[data-c5bo-in="crit"]', inp.crit), 0, 200);
    inp.arcTarget = boInt(qv('[data-c5bo-in="arcTarget"]', inp.arcTarget), 0, 15);
    inp.exclude = boInt(qv('[data-c5bo-in="exclude"]', inp.exclude), 0, 99999);
    inp.unionCells = boInt(qv('[data-c5bo-in="unionCells"]', inp.unionCells), 0, 9999);
    inp.extraPotion = boInt(qv('[data-c5bo-in="extraPotion"]', inp.extraPotion), 0, 999);
    inp.extraLink3 = boInt(qv('[data-c5bo-in="extraLink3"]', inp.extraLink3), 0, 99);
    inp.champCoins = boInt(qv('[data-c5bo-in="champCoins"]', inp.champCoins || 0), 0, 2500);
    var dv = qdd("c5bo-def", "auto");
    if (dv === "auto" || dv === "") { inp.defenseAuto = true; inp.defense = (C.od && Number(C.od.hexa) >= 50000) ? 380 : 300; }
    else { inp.defenseAuto = false; inp.defense = boInt(dv, 0, 380); }
    inp.champOn = qdd("c5bo-champ", inp.champOn || "적용");
    inp.potionReset = qdd("c5bo-potreset", inp.potionReset || "초기화X");
    inp.linkMode = qdd("c5bo-linkmode", inp.linkMode || "최고효율");
    var hc = boInt(qdd("c5bo-hexacore", inp.hexaCoreCount || 3), 1, 6);
    inp.hexaCoreCount = hc;
    var rowsH = B.hyperRows(C.ci), rowsU = B.unionRows(C.ci), i;
    for (i = 0; i < rowsH.length; i++) { var k = rowsH[i][0]; inp.hyper[k] = boInt(qv('[data-c5bo-h="' + k + '"]', inp.hyper[k]), 0, 15); }
    for (i = 0; i < rowsU.length; i++) { var k2 = rowsU[i][0]; inp.union[k2] = boInt(qv('[data-c5bo-u="' + k2 + '"]', inp.union[k2]), 0, 40); }
    for (i = 0; i < B.POT.order.length; i++) { var pkey = B.POT.order[i]; inp.potion[pkey] = boInt(qv('[data-c5bo-p="' + pkey + '"]', inp.potion[pkey]), 0, 6); }
    if (!inp.wEdit) inp.wEdit = { wBoss: 0, wAtk: 0, wIgnore: 0, sBoss: 0, sAtk: 0, sIgnore: 0 };
    inp.wEdit.wBoss = boInt(qv('[data-c5bo-in="wBoss"]', inp.wEdit.wBoss), 0, 200);
    inp.wEdit.wAtk = boInt(qv('[data-c5bo-in="wAtk"]', inp.wEdit.wAtk), 0, 100);
    inp.wEdit.wIgnore = boInt(qv('[data-c5bo-in="wIgnore"]', inp.wEdit.wIgnore), 0, 100);
    inp.wEdit.sBoss = boInt(qv('[data-c5bo-in="sBoss"]', inp.wEdit.sBoss), 0, 200);
    inp.wEdit.sAtk = boInt(qv('[data-c5bo-in="sAtk"]', inp.wEdit.sAtk), 0, 100);
    inp.wEdit.sIgnore = boInt(qv('[data-c5bo-in="sIgnore"]', inp.wEdit.sIgnore), 0, 100);
    var we = inp.wEdit;
    inp.wCur = { atkPct: we.wAtk + we.sAtk, boss: we.wBoss + we.sBoss };
    if (!inp.chef) inp.chef = {};
    inp.chef.weaponKind = qdd("c5bo-wkind", inp.chef.weaponKind || "제네시스");
    inp.chef.fix = qdd("c5bo-fix", inp.chef.fix || "고정X");
    inp.chef.reLe = boInt(qv('[data-c5bo-in="reLe"]', inp.chef.reLe == null ? 4 : inp.chef.reLe), 0, 5);
    inp.chef.conLe = boInt(qv('[data-c5bo-in="conLe"]', inp.chef.conLe == null ? 4 : inp.chef.conLe), 0, 5);
    inp.chef.exitW = boInt(qv('[data-c5bo-in="exitW"]', inp.chef.exitW || 0), 0, 3);
    inp.chef.exitS = boInt(qv('[data-c5bo-in="exitS"]', inp.chef.exitS || 0), 0, 3);
    return inp;
  }
  function boRun(acc, which, ctx) {
    var C = boCtxNow(ctx), B = C.B; if (!B || !C.has) return;
    if (which === "top" || which === "cur") { var pn = acc.querySelector(".c5bo-pane.on"); which = pn ? pn.getAttribute("data-c5bo-pane") : "main"; }
    var baseInp = boEnsureEdit(C);
    var inp = boReadDom(acc, baseInp, C);
    BO_ED.e.inp = inp;
    var m = C.model;
    m.critBase = inp.crit;   /* v258 — 전투시 크확 입력을 모든 서브탭 계산의 기준으로 */
    var r = null;
    if (which === "main") {
      r = B.solveAll(m, inp);
      boResPut(C, "all", r);
      var rowsH = B.hyperRows(C.ci), rowsU = B.unionRows(C.ci), i;
      for (i = 0; i < rowsH.length; i++) boCmp(acc, '[data-c5bo-oh="' + rowsH[i][0] + '"]', r.hyper[rowsH[i][0]], acc.querySelector('[data-c5bo-h="' + rowsH[i][0] + '"]'));
      for (i = 0; i < rowsU.length; i++) boCmp(acc, '[data-c5bo-ou="' + rowsU[i][0] + '"]', r.union[rowsU[i][0]], acc.querySelector('[data-c5bo-u="' + rowsU[i][0] + '"]'));
      for (i = 0; i < B.POT.order.length; i++) boCmp(acc, '[data-c5bo-op="' + B.POT.order[i] + '"]', r.potion[B.POT.order[i]], acc.querySelector('[data-c5bo-p="' + B.POT.order[i] + '"]'));
      boSyncArw(acc);
      boSet(acc, '[data-c5bo-res="mainEff"]', boPctTxt(r.effPct));
    } else if (which === "hexa") {
      r = B.hexaSolve(m, inp.hexa, inp.defense, inp.hexaCoreCount);
      boResPut(C, "hexa", r);
      if (r) {
        var box = acc.querySelector('[data-c5bo-hexaout]');
        if (box) box.innerHTML = boHexaHtml(inp, r);
        var po = acc.querySelector('[data-c5bo-planout]');
        if (po) po.innerHTML = boPlanHtml(r);
        boSet(acc, '[data-c5bo-res="hexaEff"]', boPctTxt(r.gainPct));
      }
    } else if (which === "champ") {
      r = B.champSolve(m, inp.champCoins || 0, inp.defense);
      boResPut(C, "champ", r);
      for (var c3 = 0; c3 < B.CHAMP.length; c3++) boSet(acc, '[data-c5bo-co="' + B.CHAMP[c3][0] + '"]', boChampTxt(B.CHAMP[c3][0], r.alloc[B.CHAMP[c3][0]]));
      boSet(acc, '[data-c5bo-res="champEff"]', boPctTxt(r.gainPct));
      boSet(acc, '[data-c5bo-used]', '사용 코인 ' + r.usedCoins + ' / ' + r.budget);
    } else if (which === "weapon") {
      r = B.weaponSolve(m, inp);
      boResPut(C, "weapon", r);
      if (r) {
        boSet(acc, '[data-c5bo-wo="w"]', r.weapon.map(function (l) { return l.label; }).join(" · "));
        boSet(acc, '[data-c5bo-wo="s"]', r.sub.map(function (l) { return l.label; }).join(" · "));
        boSet(acc, '[data-c5bo-res="weaponEff"]', boPctTxt(r.gainPct));
      }
    }
  }
  function boSet(acc, sel, val) { var el = acc.querySelector(sel); if (el) el.textContent = (val == null || val === "") ? "—" : String(val); }
  /* v259 — 기존값 → 최적값 비교 행: 바뀐 항목만 검빨(.chg) 강조, 그대로면 .dim */
  function boCmp(acc, sel, val, curEl) {
    var el = acc.querySelector(sel); if (!el) return;
    var s = (val == null || val === "") ? "—" : String(val);
    el.textContent = s;
    if (!el.classList) return;
    var cur = curEl && curEl.value != null ? String(curEl.value).trim() : "";
    var ch = s !== "—" && cur !== "" && s !== cur;
    el.classList.toggle("chg", ch); el.classList.toggle("dim", !ch);
    /* v263 — 행 위계: 유지(.same · 흐린 숫자만) / 변경(.chg-row · 검빨 결과 + 증감 배지) */
    var tr = el.closest ? el.closest(".c5bo-tr") : null;
    if (tr && tr.classList) {
      var has = s !== "—";
      tr.classList.toggle("same", has && !ch);
      tr.classList.toggle("chg-row", ch);
      var badge = tr.querySelector(".c5bo-dlt");
      if (badge) {
        var dv = (has && cur !== "" && isFinite(Number(s)) && isFinite(Number(cur))) ? (Number(s) - Number(cur)) : 0;
        badge.textContent = ch ? ((dv > 0 ? "+" : "") + dv) : "";
      }
    }
  }
  /* v267 — 섹션 화살표 1개의 틴트: 그 섹션에 바뀐 행(.chg-row)이 하나라도 있으면 연빨강 */
  function boSyncArw(acc) {
    if (!acc || !acc.querySelectorAll) return;
    var tbls = acc.querySelectorAll(".c5bo-tbl"), i;
    for (i = 0; i < tbls.length; i++) {
      var ar = tbls[i].querySelector(".c5bo-tbl-ar");
      if (ar && ar.classList) ar.classList.toggle("chg", !!tbls[i].querySelector(".c5bo-tr.chg-row"));
    }
  }
  function boOnInput(t) {
    var acc = t.closest ? t.closest(".c5bo") : null; if (!acc) return;
    var C = boCtxNow(root.CH5 && root.CH5.ctx ? root.CH5.ctx() : null);
    if (!C.has) return;
    var baseInp = boEnsureEdit(C);
    try { BO_ED.e.inp = boReadDom(acc, baseInp, C); } catch (e) {}
  }
  (function boBindOnce() {
    try {
      if (!root.document || !root.document.addEventListener) return;
      if (root.__c5boBound) return; root.__c5boBound = true;
      root.document.addEventListener("input", function (ev) {
        var t = ev && ev.target; if (!t || !t.getAttribute) return;
        if (t.getAttribute("data-c5bo-in") || t.getAttribute("data-c5bo-h") || t.getAttribute("data-c5bo-u") || t.getAttribute("data-c5bo-p")) boOnInput(t);
      });
      root.document.addEventListener("click", function (ev) {
        var t = ev && ev.target; if (!t || !t.closest) return;
        var tab = t.closest("[data-c5bo-tab]");
        if (tab) {
          var acc = tab.closest(".c5bo"); var id = tab.getAttribute("data-c5bo-tab");
          var tabs = acc.querySelectorAll("[data-c5bo-tab]"), i;
          for (i = 0; i < tabs.length; i++) { var on = tabs[i] === tab; tabs[i].classList.toggle("on", on); tabs[i].setAttribute("aria-selected", on ? "true" : "false"); }
          var panes = acc.querySelectorAll("[data-c5bo-pane]");
          for (i = 0; i < panes.length; i++) panes[i].classList.toggle("on", panes[i].getAttribute("data-c5bo-pane") === id);
          ev.preventDefault(); return;
        }
        var rb = t.closest("[data-c5bo-run]");
        if (rb) {
          /* v261 — 펼친 아코디언 하단 [최적화 하기]: 펼침 유지한 채 현재 서브탭을 다시 계산 */
          var accR = rb.closest(".c5bo");
          var cxR = root.CH5 && root.CH5.ctx ? root.CH5.ctx() : null;
          if (accR) { boShowDetail(accR, true, boCtxNow(cxR)); boRun(accR, "cur", cxR); }
          ev.preventDefault(); return;
        }
        var g = t.closest("[data-c5bo-go]");
        if (g) {
          /* v260 — 카드 가운데 [✨ 보스 최적화 하기]: 누르면 세부 조정을 펼치고 현재 서브탭을 실행 */
          var acc2 = g.closest(".c5bo");
          var cx = root.CH5 && root.CH5.ctx ? root.CH5.ctx() : null;
          if (acc2) { boShowDetail(acc2, true, boCtxNow(cx)); boRun(acc2, g.getAttribute("data-c5bo-go"), cx); }
          ev.preventDefault(); return;
        }
        var mb = t.closest("[data-c5bo-more]");
        if (mb) {
          /* v260 — 작은 [세부 조정 · 입력값 펼치기 / 접기] 토글: 계산 없이 서브탭·입력·결과 영역만 여닫음 */
          var accM = mb.closest(".c5bo"); var dM = accM ? accM.querySelector("[data-c5bo-detail]") : null;
          boShowDetail(accM, !(dM && !dM.hidden), boCtxNow(root.CH5 && root.CH5.ctx ? root.CH5.ctx() : null));
          ev.preventDefault(); return;
        }
        var tg = t.closest("[data-c5bo-tgl]");
        if (tg) {
          var C = boCtxNow(root.CH5 && root.CH5.ctx ? root.CH5.ctx() : null);
          if (!C.has) return;
          var binp = boEnsureEdit(C); var key = tg.getAttribute("data-c5bo-tgl");
          binp[key] = !!tg.checked;   /* v259 — 인라인 체크박스 네이티브 상태 */
        }
      });
    } catch (eB) {}
  })();
  function bossOptBodySafe(ctx) { try { return bossOptBody(ctx); } catch (e) { return ""; } }

  function renderBoss(ctx) {
    ensureCss();
    var d = charData(ctx), lv = d ? int(d.level, 0) : 0;
    var h = "";
    /* v254 — 사용자 지시: 보스 탭 상단 인트로 블록 삭제 */
    h += specBar(ctx);
    h += sec("📅", "이번 주 스케줄러", "인게임 스케줄러 자동", schedBody(ctx));
    /* v258 — 🧮 보스 세팅 최적화 아코디언 (스케줄러 아래 · 보스컷 위 · 기본 닫힘) */
    /* v260 — v259의 헤더 [보스 최적화 하기] 버튼 제거: 헤더는 제목 + 부제 + 쉐브론 1개만 · 버튼은 바로 아래 카드 가운데로 이동 · 기본 펼침 */
    /* v268 — 아코디언(details/summary·쉐브론) 제거 → 일반 <section> + 정적 제목 줄(클릭 접기 없음) */
    h += '<section class="c5r-sec c5bo-sec c5bo-acc" id="c5bo-acc"><div class="c5bo-hd"><span class="c5r-acc-h"><span class="c5bo-ic" aria-hidden="true">🧮</span><b>보스 세팅 최적화</b><span class="c5sf-sub">하이퍼·유니온·보약 · 헥사스탯</span></span></div><div class="c5bo-bd">' + bossOptBodySafe(ctx) + '</div></section>';
    var GB = goalCtx();
    /* 일반 월드 — 챌린저스 티어 목표(그랜드마스터·힐데 하드 1인 등)를 «지금 목표»로 내걸지 않는다 (v129) */
    var gwBoss = !!gwNameOf(ctx);
    /* v180 — 사용자 지시: 보스컷 배율(보스컷 기준표) 블록을 목표 보스 루트 위로 */
    h += sec("⚖️", "보스컷 배율", "내 환산 ÷ 보스 요구 환산",
      toggleDetails('<span class="c5r-acc-h"><b>보스컷 기준표</b>'
        + '<span class="tot c5r-tgl"></span></span>', specTableBody(ctx), true));
    /* v254 — 사용자 지시 «지워»: 「목표 보스 루트」·「🗓️ 주차별 보스 일정」 블록 화면 출력 제거
       · «해방 일정 계산기» 는 계산기 탭(renderTier)으로 이동 (보스 탭에서 중복 노출 없음)
       · 보스컷 배율·이번 주 스케줄러·보스·해방 공지는 그대로 유지 (routeBody·weeksBody 함수는 데이터로 남겨 둠) */
    /* v256 — 사용자 지시: 보스 · 해방 공지 / 모바일 바로가기 섹션 제거 */
    scheduleMount(ctx);
    return '<div class="c5r" data-c5r-tab="boss">' + h + "</div>";
  }

  /* ═══════════════════════════════════════════════════════════════════
   * 8. 4번 탭 — 🏆 티어·계산기  (맨 위 = 현황판, 계산기는 아래 접이식)
   * ═══════════════════════════════════════════════════════════════════ */
  function boardBody(ctx) {
    var d = charData(ctx), res = cwCalc(ctx, null, true), total = res.totalPoint || 0;
    var tn = res.tier ? res.tier.n : 0;
    var autoTierN0 = tn;
    var st = root.C5 && typeof root.C5._readCwState === "function" ? root.C5._readCwState() : null;
    /* 일반 월드 캐릭터 — 시뮬레이터를 직접 만지기 전까지는 0점/미참여 안내 (#82491·#82512) */
    var gw = !!(d && d.world && String(d.world).indexOf("챌린저스") < 0 && d.manualOnly !== true);
    /* 미참여 표기 단일 출처 — c5_goal 의 notParticipatingLabel 과 같은 글자 (v131) */
    var MI_LBL = (root.C5_GOAL && root.C5_GOAL.notParticipatingLabel) || "미참여 — 티어/점수 해당 없음";
    /* 64차 (v151) — 수동 티어 고정·0차 스킬 버프 덮어쓰기를 없앴어요.
       v193 — 현재 티어는 계산 점수(레벨 + 클리어 보스 입력) 기준 하나예요 (주간 성장 미션은 포인트 0점). */
    var cur = tn ? TIERS[tn - 1] : null;
    /* 게이트에 막혀도 "점수상 어디까지 왔는지"는 보여준다 */
    var scored = null;
    for (var si = 0; si < TIERS.length; si++) {
      if (TIERS[si].point != null && total >= TIERS[si].point) scored = TIERS[si];
    }
    var base = cur || scored;
    var nxt = null;
    if (base) {
      if (base.point != null) {
        for (var ni = 0; ni < TIERS.length; ni++) {
          if (TIERS[ni].point != null && TIERS[ni].point > base.point) { nxt = TIERS[ni]; break; }
        }
      }
    } else nxt = TIERS[0];
    var from = base ? base.point : 0;
    var to = nxt && nxt.point != null ? nxt.point : 150000;
    var pct = to > from ? (total - from) / (to - from) * 100 : 100;
    var h = "";

    /* 상단: 현재 티어 */
    var simOnly = !!gw;   /* 일반 월드는 수동 티어 보정이 남아 있어도 티어·힐데 게이트를 그리지 않는다 (v131) */
    var bigIcon = simOnly ? '<i class="c5r-e xl">🌐</i>' : (base ? ic("t:" + base.key, "xl") : '<i class="c5r-e xl">🏆</i>');
    if (simOnly) {
      h += '<div class="c5r-board">'
        + '<div class="bl">' + bigIcon + '</div>'
        + '<div class="br">'
        + '<div class="lab">일반 월드 · ' + esc(d.world || "") + '</div>'
        + '<div class="tn"><span class="dim">일반 월드 캐릭터예요</span></div>'
        + '<div class="pt"><span class="c5r-chip dim">' + esc(MI_LBL) + '</span></div>'
        + '</div></div>';
      h += '<div class="c5r-next" style="border-color:rgba(148,163,184,.25);background:rgba(148,163,184,.05)">'
        + '<div class="nh"><span><b>' + esc(d.name || "") + '</b> (' + esc(d.world || "") + ') · 챌린저스 티어 대상이 아니에요</span></div>'
        + '<div class="nm" style="margin-top:4px;color:#94a3b8">일반 월드 캐릭터라 <b>티어 계산기를 쓰지 않아요</b> — 챌린저스 캐릭터를 등록하면 여기서 점수·티어가 계산돼요.</div>'
        + '</div>';
      return h;
    }
    h += '<div class="c5r-board">'
      + '<div class="bl">' + bigIcon + "</div>"
      + '<div class="br">'
      + '<div class="lab">내 현재 티어</div>'
      + '<div class="tn">' + (cur ? cur.name
        : (base ? base.name + ' <span class="dim">힐데 대기</span>'
          : "<span class=\"dim\">아직 없음</span>")) + "</div>"
      + '<div class="pt"><b class="mono">' + comma(total) + "</b> 점"
      + (cur ? '<span class="c5r-chip ok">달성</span>'
        : (base ? '<span class="c5r-chip warn">힐데 게이트</span>' : (d ? "" : '<span class="c5r-chip dim">조회 전</span>'))) + "</div>"
      + "</div></div>";

    /* 다음 티어까지 */
    if (nxt) {
      var need = Math.max(0, nxt.point - total);
      h += '<div class="c5r-next">'
        + '<div class="nh"><span>다음 티어 <b>' + nxt.name + "</b> · " + comma(nxt.point) + "점"
        + (nxt.hilde ? " · " + HILDE_KR[nxt.hilde] + " 힐데" : "") + "</span>"
        + '<em>' + (need ? "남은 <b>" + comma(need) + "</b>점" : (nxt.hilde ? "힐데 격파만 남음" : "점수 달성")) + "</em></div>"
        + bar(pct)
        + '<div class="nm"><span>' + (base ? base.name + " " + comma(from) : "0") + "</span>"
        + "<span>" + comma(to) + "</span></div>"
        + "</div>";
    } else {
      h += '<div class="c5r-next done"><div class="nh"><span>최고 점수 티어 <b>챌린저</b> 달성</span>'
        + '<em>슈퍼챌린저는 랭킹</em></div>' + bar(100, "full") + "</div>";
    }

    /* 목표까지 — 분모를 «지금 목표 티어 점수»로 적는다 (v138 · 2026-12-18 P1)
       증상(음즈 v137 점검): 목표를 챌린저에서 내려도 이 줄이 계속 «/ 150,000» 으로 남아,
         게이지가 내려간 목표가 아니라 챌린저 기준으로 채워지는 것처럼 보였어요.
       처치: 분모·라벨을 goalCtx().goal.pt(지금 목표)로 쓰고, 목표를 내리면 그 점수로 바뀌어요.
         · 목표가 챌린저(150,000)면 지금가지 그대롸요.
         · 점수가 목표를 넘었으면 100%로 막고 «달성» 글자를 붙인다(넘은 뒤에도 100% 고정). */
    var gGoal = goalCtx(), gPt = int((gGoal.goal && gGoal.goal.pt) || 0, 0);
    if (!gPt) gPt = 150000;
    var gLbl = goalText(gGoal) || (gGoal.goal && gGoal.goal.label) || "목표";
    var gPct = clamp(total / gPt * 100, 0, 100);
    h += '<div class="c5r-goal"><span>' + esc(gLbl) + " " + comma(gPt) + "</span>"
      + bar(gPct, total >= gPt ? "full" : "soft")
      + '<em class="mono" title="내 점수 / 지금 목표 점수">' + comma(total) + " / " + comma(gPt)
      + (total >= gPt ? " · 달성" : " · " + comma(Math.max(0, gPt - total)) + " 남음") + "</em></div>";

    /* 힐데 게이트 */
    var cleared = schedCleared(ctx), hildeWeek = cleared["힐데"] || [];
    var hildeRows = "";
    for (var i = 0; i < TIERS.length; i++) {
      var T = TIERS[i];
      if (!T.hilde) continue;
      var tinfo = null;
      if (res.tiers) for (var j = 0; j < res.tiers.length; j++) if (res.tiers[j].n === T.n) tinfo = res.tiers[j];
      var reached = !!tinfo && tinfo.reached;
      var gateOk = !!tinfo && tinfo.gateOk;
      var cls = gateOk ? "ok" : (reached ? "lock" : "off");
      var label = gateOk ? "통과" : (reached ? "힐데 미격파" : "점수 부족");
      var week = hildeWeek.indexOf(T.hilde) >= 0 ? HILDE_KR[T.hilde] : "";
      hildeRows += '<div class="c5r-gate ' + cls + '">'
        + '<span class="c5r-ico">' + ic("b:힐데", HILDE_KR[T.hilde]) + "</span>"
        + '<div class="c5r-body"><div class="c5r-t">' + T.name + " · " + HILDE_KR[T.hilde] + " 힐데</div>"
        + '<div class="c5r-u">' + comma(T.point) + "점"
        + (week ? " · 이번 주 " + week + " 격파 기록" : " · 1인 격파만 인정") + "</div></div>"
        + '<div class="c5r-right"><span class="c5r-chip ' + (gateOk ? "ok" : (reached ? "warn" : "dim")) + '">' + label + "</span></div>"
        + "</div>";
    }
    h += '<div class="c5r-sub-h">힐데 게이트 <b>3단계</b> <span>점수만으로는 못 넘음</span></div>' + hildeRows;

    if (res.blocked) {
      h += warn("⚠️ 점수는 <b>" + esc(res.blocked.name) + "</b>인데 <b>" + esc(res.blocked.label)
        + " 1인 격파</b>가 없어 아래 티어로 집계돼요.");
    }

    /* 점수 구성 */
    h += '<div class="c5r-split">'
      + '<div class="s"><span>레벨 미션</span><b>' + comma(res.level ? res.level.point : 0) + "</b></div>"
      + '<div class="s"><span>보스 미션</span><b>' + comma(res.boss ? res.boss.point : 0) + "</b></div>"
      + '<div class="s"><span>일반 코인 (레벨+보스)</span><b>' + comma(res.totalCoin) + "</b></div>"
      + '<div class="s" title="주간 성장 미션 13주 × 코인 1,500 = 19,500 + 시즌 미션 15,400 (포인트 없음)"><span>주간·시즌 미션 코인</span><b>~' + comma(res.missionCoin || 0) + "</b></div>"
      + '<div class="s"><span>상급 코인</span><b>' + comma(res.totalAdvancedCoin) + "</b></div>"
      + "</div>";

    if (!d) {
      h += note("위 점수는 <b>계산기(아래 포인트 시뮬레이터)와 같은 값</b>이고, 지금은 <b>목표 프리셋 기준</b>이에요. "
        + "닉네임을 등록하면 <b>레벨 미션 점수</b>가 자동으로 들어오고, 보스 미션은 시뮬레이터에서 고른 값이 그대로 반영돼요.");
    } else if (!total) {
      h += note("Lv." + int(d.level, 0) + " → 레벨 미션 <b>0점</b>. 260을 찍으면 3,000점부터 쌓이에요.");
    }
    return h;
  }

  function ladderBody(ctx) {
    var res = cwCalc(ctx, null, true), total = res.totalPoint || 0;
    var autoN = res.tier ? res.tier.n : 0;
    var tn = autoN;
    /* 64차 (v151) — 수동 티어 고정·0차 스킬 버프 덮어쓰기 없이 계산 점수 기준 티어만 써요. */
    var h = "";
    for (var i = 0; i < TIERS.length; i++) {
      var T = TIERS[i];
      var isCur = tn === T.n;
      var done = T.point != null && total >= T.point;
      var gateOk = true;
      if (T.hilde && res.tiers) {
        gateOk = false;
        for (var j = 0; j < res.tiers.length; j++) if (res.tiers[j].n === T.n) gateOk = !!res.tiers[j].gateOk;
      }
      var cls = isCur ? "cur" : (done ? (gateOk ? "done" : "hold") : "off");
      var rw = TIER_REWARDS[T.n] || [], rwh = "";
      for (var k = 0; k < rw.length; k++) {
        rwh += '<span class="rw">' + ic(rewardKeyFix(rw[k][1]), "sm") + "<b>" + rw[k][0] + "</b></span>";
      }
      /* 전 티어 공통 — 심볼 페인팅(얼굴장식) */
      rwh += '<span class="rw">' + ic("e:🎨", "sm") + "<b>심볼 페인팅</b></span>";
      h += '<div class="c5r-lrow ' + cls + '">'
        + '<span class="pos">' + T.n + "</span>"
        + '<span class="badge">' + ic("t:" + T.key, "lg") + "</span>"
        + '<div class="body">'
        + '<div class="nm">' + T.name
        + (isCur ? '<span class="c5r-chip ok">현재</span>'
          : (done && !gateOk ? '<span class="c5r-chip warn">힐데 대기</span>' : ""))
        + "</div>"
        + '<div class="sc">' + (T.rank ? "챌린저스 1~3월드: 슈퍼챌린저 1~999위, 챌린저 1,000위~ · 챌린저스 4월드: 슈퍼챌린저 1~50위, 챌린저 51위~" : comma(T.point) + "점")
        + (T.hilde ? " · " + HILDE_KR[T.hilde] + " 힐데" : "") + "</div>"
        + "</div>"
        + "</div>"
        + '<div class="rws">' + rwh + "</div>";
    }
    h += '<div class="c5r-note" style="line-height:1.8">'
      + '· 전 티어 공통 보상(<b>심볼 페인팅</b>·<b>시즌5 훈장 교환권</b>)은 <b>위 표에 포함됨</b><br>'
      + '· 영구: 브론즈 <b>도전자 훈장</b>(보공 +5%) · 골드 <b>도전자 칭호</b>(올스탯 +20 · 공마 +10 · 보공 +10%)<br>'
      + '· <b>챌린저</b><br>'
      + '&nbsp;&nbsp;→ 150,000점 + 힐데 <b>익스트림</b> 1인<br>'
      + '&nbsp;&nbsp;→ 랭킹 챌1~3 <b>1,000위~</b> / 챌4 <b>51위~</b><br>'
      + '· <b>슈퍼챌린저</b><br>'
      + '&nbsp;&nbsp;→ 챌린저 조건 + 챌1~3 <b>1~999위</b> / 챌4 <b>1~50위</b><br>'
      + '&nbsp;&nbsp;→ 1~10위는 <b>1st~10th 슈퍼챌린저 훈장</b><br>'
      + '· 리프: <b>1차 사전 1/21~2/17 · 2차 사전 2/18~3/17 · 종료 3/18 점검 후 시작 ~ 3/31 23:59</b> (101레벨+ · 5캐릭 · 도착 월드 고정)'
      + '</div>';
    return h;
  }

  function simBody(ctx) {
    var res = cwCalc(ctx), h = "";
    h += '<div class="c5r-calcnote">'
      + "목표 레벨 · 보스 미션을 고르면 <b>포인트 · 예상 티어 · 코인</b>이 바로 바뀌어요. "
      + "캐릭터 레벨은 자동 반영."
      + "</div>";
    h += '<div class="c5r-mount" id="calc-cw" data-calc="cw">'
      + "<b>챌섭 포인트 시뮬레이터</b>"
      + '<span class="hint">계산 모듈을 못 찾았어요 — 새로고침하면 붙어요.</span>'
      + "</div>";
    h += kv([
      ["지금 계산값", comma(res.totalPoint) + "점" + (res.tier ? " · " + res.tier.name : "")],
      ["레벨 미션 최대", "51,900점"],
      ["보스 미션 최대", "159,700점"]
    ]);
    return h;
  }

  /* 일반 월드 판정 — 탭 안에서 같은 기준 하나만 쓴다 (P0 · 2026-12-17 v124) */
  function gwNameOf(ctx) {
    var d = charData(ctx);
    if (!d || d.manualOnly === true) return "";
    var w = String(d.world || "");
    if (!w || w.indexOf("챌린저스") >= 0) return "";
    return w;
  }
  /* v255 — ⭐ 스타포스 계산기 섹션 (계산기 탭 최상단 · 일반 월드·챌섭 공통) */
  function sfSection(ctx) {
    var C = CALC();
    var inner = (C && C.starforce && typeof C.starforce.html === "function") ? C.starforce.html(ctx)
      : '<div class="c5c c5sf"><div class="c5r-note" style="margin:0;line-height:1.7">스타포스 계산기 모듈(c5_calc.js)을 아직 불러오지 못했어요. 잠시 뒤 화면을 다시 열면 붙어요.</div></div>';
    return '<section class="c5r-sec c5sf-sec">' + inner + '</section>';
  }
  /* v257 — 🎲 잠재능력 계산기 섹션 (계산기 탭 2번째 · 스타포스 아래) */
  function potSection(ctx) {
    var C = CALC();
    var inner = (C && C.potential && typeof C.potential.html === "function") ? C.potential.html(ctx)
      : '<div class="c5c c5pot"><div class="c5r-note" style="margin:0;line-height:1.7">잠재능력 계산기 모듈(c5_calc.js)을 아직 불러오지 못했어요. 잠시 뒤 화면을 다시 열면 붙어요.</div></div>';
    return '<section class="c5r-sec c5sf-sec">' + inner + '</section>';
  }
  /* v265 — 계산기 탭 상단 서브탭 아이콘(이모지 대신 실제 이미지): 스타포스 강화 UI 별 · 큐브(c5_icons) · 챌린저스 엠블럼 · 어둠의 흔적 */
  /* v267 — 캘린더/계산기 스타포스 3D 패싯 별(favStarSvg 와 같은 10면 별)을 노란 골드 그라데이션으로.
     · gradient id 는 c5sfLit / c5sfDim (고유 id) · 빛 받는 5면 [1, 3, 5, 8, 9] */
  var C5SF_D = "M12 3.1 L14.44 9.04 L20.84 9.53 L15.95 13.68 L17.47 19.92 L12 16.55 L6.53 19.92 L8.05 13.68 L3.16 9.53 L9.56 9.04 Z";
  var C5SF_TRI = ["M12 12.4 L12 3.1 L14.44 9.04 Z", "M12 12.4 L14.44 9.04 L20.84 9.53 Z", "M12 12.4 L20.84 9.53 L15.95 13.68 Z", "M12 12.4 L15.95 13.68 L17.47 19.92 Z", "M12 12.4 L17.47 19.92 L12 16.55 Z", "M12 12.4 L12 16.55 L6.53 19.92 Z", "M12 12.4 L6.53 19.92 L8.05 13.68 Z", "M12 12.4 L8.05 13.68 L3.16 9.53 Z", "M12 12.4 L3.16 9.53 L9.56 9.04 Z", "M12 12.4 L9.56 9.04 L12 3.1 Z"];
  var C5SF_LIT = [1, 3, 5, 8, 9];
  function c5sfStarSvg(sz) {
    sz = sz || 14;
    var s = '<svg class="c5calc-sfsvg" viewBox="0 0 24 24" width="' + sz + '" height="' + sz + '" aria-hidden="true" focusable="false"><defs>'
      + '<linearGradient id="c5sfLit" gradientUnits="userSpaceOnUse" x1="4" y1="3" x2="17" y2="20"><stop offset="0" stop-color="#fef9c3"/><stop offset=".34" stop-color="#fde047"/><stop offset=".72" stop-color="#facc15"/><stop offset="1" stop-color="#eab308"/></linearGradient>'
      + '<linearGradient id="c5sfDim" gradientUnits="userSpaceOnUse" x1="4" y1="3" x2="18" y2="21"><stop offset="0" stop-color="#f59e0b"/><stop offset=".5" stop-color="#d97706"/><stop offset="1" stop-color="#92400e"/></linearGradient></defs>';
    for (var i = 0; i < 10; i++) s += '<path d="' + C5SF_TRI[i] + '" fill="url(#' + (C5SF_LIT.indexOf(i) >= 0 ? 'c5sfLit' : 'c5sfDim') + ')"/>';
    s += '<path d="' + C5SF_D + '" fill="none" stroke="rgba(146,64,14,.85)" stroke-width=".45" stroke-linejoin="round"/>'
      + '<path d="M12 3.1 L9.56 9.04 L3.16 9.53" fill="none" stroke="#ffffff" stroke-opacity=".6" stroke-width=".55" stroke-linecap="round" stroke-linejoin="round"/>'
      + '<ellipse cx="11" cy="8.6" rx="1.35" ry="1.9" fill="#ffffff" opacity=".42" transform="rotate(-24 11 8.6)"/></svg>';
    return s;
  }
  /* v267 — 해방 일정 아이콘: 대적자의 힘(80003909) 투명 누끼 PNG(60×60 · downloads/adversary_icon_cutout.png) */
  var CALC_TRACE_ICO = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADwAAAA8CAYAAAA6/NlyAAADR0lEQVR4nO2b3ZHjIBCE0dUl4BScglNwCpuCnIJDUApSCk5BKWwKTkEhcA9isGimNVjrrboq6JctLAQUH/MDYp1ralLl3cV7d/H0+TB6P4zxue/P3vdnXob6v6U/v93B/6a/R1/s3Hfn3Ep6W1aE1KwyPNTbL+hXVXWEs9kRO+rut0Mzunl/LffntMPpuf/7MDqt/9JxsPGLqiNMbRhn6ihZRlSEz+P7hJRF1lIjLLJmGmeUkS2VRXrTjzqOTf3dfhph1M5My+9pfSHlLmvZfRcNJNaf9PrWOErVCDNRovD7uzPOZLVX2g/G7UbYkjXjMd5OUGE67ZeD0EuX9p+1QzKyeglbmYrldY/GX1Fsd/pMe27o17+wIqojTHdLsYJhMzRnDjYq5HCFsLLrF7U9i3RB9Ghe2jlXnpOiMtJC7E1ZuyvzfWNFNsLKbiUpMx32pkZ7Fmkcn2Xz1RHOvbQLZ8UhjB0lx+K2d4GAexbVL+4PMjxpv3lp9sA6XWSyyGJZSLD4TPthp55u3+YbYZH/Sk8gTG8JcfdVDpmT01fGi8gJfi8jHcmG8brHslu/XsLZ6d/DIJrZ0L43Hk76/rdbnmp93g/xIY90JbFMsV7Cm/PeZLfUGw3ku6TwO5C9L0toXCePpDEPYD6EjQ8yw5hv1Es4fo2Hs6jxK/W2TJ/KpaMN45kY0Qjema0QUb2Eu+m5ftEPpKPtPFKbY7aEGQ6Lu5asdvJ9tz4++N7sq82lo/eyvu+KNxTTymbWKLM4zLy3Vc7Go5PNvjbWS1hE72iEqbyFGUbSecP7GVTsj5Bk7QnZkcVrPAGpfT/MbZicZSEBIT4W2mA+gP362D6+txl/Mt5mw0G2DZMT/VifkCj1tqVkGVEcl3XPqzrCr1ya3Ixl59Fok9HGrhJXwy5o1m04I3uVOL2+P87GGdjBmwb1En7djk33w8xb01x5TotCDkkj2W7G3dj+7swaX7sBEFR8x8P6xhRtcE5z5kg2PL/NOtksTgdfkJNPx5PpvuaA7E5mI8wkcQ3jdHwupK5QFptFG37bpldhnM3uppC7HaLqCGvrXI3HbGYtm6Y2GgfwM7K0f5JxaUu69J81Suurx7/K+1j/U/03VaV/z5FP+EyFy4UAAAAASUVORK5CYII=";
  var CALC_TABS = [
    ["sf", "스타포스", "sf3d"],
    ["pot", "잠재능력", "cube"],
    ["tier", "챌섭 티어", "assets/challengers-logo.png"],
    ["lib", "해방 일정", CALC_TRACE_ICO]
  ];
  function calcTabSrc(k) {
    if (k === "cube") { try { return (root.C5_ICON && root.C5_ICON("rewards", "cube_black")) || ""; } catch (e) { return ""; } }
    return k;
  }
  function renderTier(ctx) {
    ensureCss();
    var h = "";
    /* v265 — 계산기 탭: 4개 스택형 아코디언 → 상단 서브탭 4개 [스타포스 | 잠재능력 | 챌섭 티어 | 해방 일정]
       · 기본 활성 = 스타포스 · 누르면 해당 계산기 1개만 아래에 표시(접힘 헤더·중복 테두리 없음) */
    h += '<div class="c5calc-tabs" role="tablist" aria-label="계산기 선택" data-calc-tabs="1">';
    for (var ti = 0; ti < CALC_TABS.length; ti++) {
      var tk = CALC_TABS[ti][0], tl = CALC_TABS[ti][1], src = calcTabSrc(CALC_TABS[ti][2]);
      var on = ti === 0;
      h += '<button type="button" class="c5calc-tab' + (on ? ' on' : '') + '" role="tab" id="c5calc-tab-' + tk + '" aria-selected="' + (on ? 'true' : 'false') + '" aria-controls="c5calc-pane-' + tk + '" data-calc-tab="' + tk + '"' + (on ? '' : ' tabindex="-1"') + '>'
        + (tk === "sf" ? '<span class="c5calc-ico c5calc-sfsvg" aria-hidden="true">' + c5sfStarSvg(14) + '</span>' : (src ? '<img class="c5calc-ico" src="' + src + '" alt="" width="14" height="14"' + (tk === "lib" ? ' style="image-rendering:pixelated"' : '') + '>' : '')) + '<span>' + tl + '</span></button>';
    }
    h += '</div>';
    h += '<div class="c5calc-panes">';
    /* 1) ⭐ 스타포스 계산기 (기본 활성) */
    h += '<div class="c5calc-pane on" role="tabpanel" id="c5calc-pane-sf" aria-labelledby="c5calc-tab-sf" data-calc-pane="sf">' + sfSection(ctx) + '</div>';
    /* 2) 🎲 잠재능력 계산기 */
    h += '<div class="c5calc-pane" role="tabpanel" id="c5calc-pane-pot" aria-labelledby="c5calc-tab-pot" data-calc-pane="pot" hidden>' + potSection(ctx) + '</div>';
    /* 3) 챌섭 티어 계산기 — 챌섭 포인트 시뮬레이터 (월드 구분 없이 동일) */
    h += '<div class="c5calc-pane" role="tabpanel" id="c5calc-pane-tier" aria-labelledby="c5calc-tab-tier" data-calc-pane="tier" hidden>'
      + '<section class="c5r-sec c5r-sec-calc">'
      + '<div class="c5r-calcgrp" data-c5r-calc="cw">'
      + '<div class="c5r-acc c5calc-card" id="c5tier-acc">'
      + '<div class="c5r-acc-h c5calc-hd"><img class="c5calc-ico" src="assets/challengers-logo.png" alt="" width="15" height="15"><b>챌섭 티어 계산기</b>'
      + '<span class="c5sf-sub">레벨 · 보스 미션</span></div>'
      + '<div class="c5r-acc-b">' + simBody(ctx) + '</div>'
      + '</div></div></section></div>';
    /* 4) 해방 일정 계산기 (입력·버튼·계산 로직·저장값 동일 · 일반 월드 포함) */
    h += '<div class="c5calc-pane" role="tabpanel" id="c5calc-pane-lib" aria-labelledby="c5calc-tab-lib" data-calc-pane="lib" hidden>'
      + '<section class="c5r-sec c5r-sec-calc">'
      + '<div class="c5r-calcgrp" data-c5r-calc="lib">'
      + '<div class="c5r-acc c5calc-card" id="c5lib-acc">'
      + '<div class="c5r-acc-h c5calc-hd"><img class="c5calc-ico" src="' + CALC_TRACE_ICO + '" alt="" width="15" height="15" style="image-rendering:pixelated"><b>해방 일정 계산기</b>'
      + '<span class="c5sf-sub">흔적 · 패스 · 파티 인원</span></div>'
      + '<div class="c5r-acc-b">' + libBody(ctx) + '</div>'
      + '</div></div></section></div>';
    h += '</div>';
    scheduleMount(ctx);
    return '<div class="c5r" data-c5r-tab="tier">' + h + "</div>";
  }
  /* v265 — 계산기 서브탭 전환: 누른 탭의 계산기 1개만 표시하고, 새로 보인 계산기에 엔진을 붙인다 */
  function onCalcTabClick(ev) {
    var t = ev && ev.target; if (!t || !t.closest) return;
    var b = t.closest("[data-calc-tab]"); if (!b) return;
    var bar = b.closest("[data-calc-tabs]"); if (!bar) return;
    var host = bar.parentNode; if (!host || !host.querySelectorAll) return;
    var key = b.getAttribute("data-calc-tab"), i;
    var btns = bar.querySelectorAll("[data-calc-tab]");
    for (i = 0; i < btns.length; i++) {
      var on = btns[i] === b;
      if (btns[i].classList) btns[i].classList.toggle("on", on);
      btns[i].setAttribute("aria-selected", on ? "true" : "false");
      btns[i].setAttribute("tabindex", on ? "0" : "-1");
    }
    var panes = host.querySelectorAll("[data-calc-pane]");
    for (i = 0; i < panes.length; i++) {
      var pn = panes[i], show = pn.getAttribute("data-calc-pane") === key;
      if (pn.classList) pn.classList.toggle("on", show);
      pn.hidden = !show;
    }
    setTimeout(function () { try { mountCalcs(LAST_CTX); } catch (e) {} }, 0);
  }

  /* ═══════════════════════════════════════════════════════════════════
   * 9. 5번 탭 — 🎯 아이템 로드맵 (일자별 타임라인 아코디언)
   *    · 2026-12-16 지시 #81160(일자별) · #81169(목요일 1만 마리) · #81185(구매 접이식) · #81287(검빨만)
   *    · 구조·클래스는 2번 탭(c5_tab_road.js)의 stepWrap 과 동일:
   *      .tlstep > summary > .tl-hd > .tl-ic / .tl-l(.tl-t·.pill·.nowtag·.tl-h2) / .tl-r(.tl-ck·.tl-arr)
   *    · 미조회면 전부 접힘 → 캐릭터를 등록하면 '지금' 단계 하나만 자동 펼침
   *    · 지난 날짜 STEP 과 API(레벨·장비·해방·보스)로 확인된 항목은 흐림 + 취소선
   * ═══════════════════════════════════════════════════════════════════ */
  var RB = "rgba(239,68,68,";            /* 검빨 테두리 (#81287) */
  var ITEM_CSS_ID = "c5i-style";
  var ITEM_CSS = [
    /* 주차 칩 스트립 */
    ".c5i-wk{display:flex;flex-wrap:nowrap;gap:4px;overflow-x:auto;-webkit-overflow-scrolling:touch;",
    "padding:2px 0 6px;min-width:0;scrollbar-width:none}",
    ".c5i-wk::-webkit-scrollbar{display:none}",
    ".c5i-wk span,.c5i-wk button{flex:none;font-size:9.5px;line-height:1;font-weight:700;color:#6b7385;background:#141414;",
    "border:1px solid #282828;border-radius:999px;padding:4px 7px;white-space:nowrap}",
    ".c5i-wk button{cursor:pointer;font-family:inherit}",
    ".c5i-wk span.on,.c5i-wk button.on{color:#1a0507;background:linear-gradient(180deg,#fecdd3,#ef4444);border-color:#ef4444}",
    /* 검빨만 — 지금 단계 · 지금 배지 · 체크 · CLEAR 배지 · 진행 카운터 */
    '[data-c5r-tab="item"] .tlstep.now{border-color:' + RB + ".52);background:" + RB + ".055)}",
    '[data-c5r-tab="item"] .nowtag{color:#1a0507;background:linear-gradient(180deg,#fecdd3,#ef4444)}',
    '[data-c5r-tab="item"] .c5r-chk:checked{background:linear-gradient(180deg,#ef4444,#b91c1c);border-color:#ef4444}',
    '[data-c5r-tab="item"] .c5r-chk:checked::after{border-right-color:#fff;border-bottom-color:#fff}',
    '[data-c5r-tab="item"] .c5r-bd.clr{color:#fff;background:linear-gradient(180deg,#ef4444,#b91c1c)}',
    '.c5r-bd.ing.soon{color:#c8cfdd;background:#1a1a1a;border:1px solid #393939}',
    '[data-c5r-tab="item"] .c5r-hd .qc b{color:#ffc2c2}',
    '[data-c5r-tab="item"] .c5r-row.is-done .c5r-t label{text-decoration-color:' + RB + ".45)}",
    /* 단계 안 진행 카운터 */
    ".c5i-n{font-style:normal;font-size:10px;font-weight:700;color:#6b7385;margin-left:5px;font-variant-numeric:tabular-nums}",
    ".c5i-n b{color:#ffc2c2}",
    /* 지난 날짜 줄 */
    ".c5r-row.is-past{opacity:.58}",
    /* 주간 루틴 목록 */
    ".c5i-run{display:grid;gap:7px;margin:8px 0 4px}",
    ".c5i-run>div{display:grid;grid-template-columns:16px minmax(0,1fr);gap:8px;align-items:start;",
    "font-size:11px;color:#98a0b3;line-height:1.5;min-width:0}",
    ".c5i-run i{font-style:normal;display:inline-flex;align-items:center;justify-content:center;width:16px;height:16px;",
    "border-radius:5px;font-size:9px;font-weight:800;color:#ffc2c2;background:" + RB + ".14);border:1px solid " + RB + ".3)}",
    ".c5i-run b{color:#eef1f7}",
    /* 타임라인 안 체크 행은 rail 에 맞춰 여백만 살짝 줄인다 */
    ".c5i-tl .tl-rail>.c5r-row:first-of-type{border-top:0;padding-top:4px}",
    /* 완료 상태에서도 본문은 읽힌다 — index.html `.tlrow.done`(투명도 .48 + 취소선) 덮어쓰기 */
    ".tlrow.done{opacity:1}",
    ".tlrow.done .tlr-t{text-decoration:none;color:#c9d0dd}",
    ".tlrow.done .tlr-m{color:#98a0b3}",
    ".tlstep.done .tlbody{opacity:1}",
    ".tlrow+.tlrow{padding-top:11px}",
    ".c5i-tl .c5r-row>label.c5r-ico{display:flex;align-items:center;justify-content:center;cursor:pointer}",
    /* 35차 — 목표 초과 · 미구매 표시 */
    ".c5r-row.is-over{opacity:.52;}",
    ".c5r-row.is-over .c5r-t label{color:#8b93a6}",
    ".c5r-chip.over{color:#8b93a6;background:#171717;border-color:#303030}",
    ".c5r-chip.nobuy{color:#fca5a5;background:rgba(239,68,68,.1);border-color:rgba(239,68,68,.32)}",
    ".c5r-chip.must{color:#fff;background:linear-gradient(180deg,#dc2626,#b91c1c);border-color:#ef4444;font-weight:800}",
    ".c5i-goal{margin-top:8px;padding:9px 10px;border-radius:10px;background:#131313;border:1px solid #272727}",
    ".c5i-goal .gh{display:flex;align-items:baseline;gap:6px;flex-wrap:wrap;margin-bottom:6px}",
    ".c5i-goal .gt{font-size:11px;font-weight:800;color:#ffb4b4;letter-spacing:-.01em}",
    ".c5i-goal .gs{font-size:10px;color:#8b93a6}",
    ".c5i-goal .gc{display:flex;flex-wrap:wrap;gap:5px}",
    ".c5i-goal .gc span{display:inline-flex;align-items:center;font-size:9.5px;line-height:1.35;padding:3px 7px;border-radius:7px;",
    "background:#171717;border:1px solid #303030;color:#c3cad8;white-space:normal}",
    ".c5i-goal .gc span:first-child{border-color:rgba(239,68,68,.42);color:#ffd7d7}",
    ".c5i-goal .gn{font-size:10px;color:#8b93a6;line-height:1.55;margin-top:7px}",
    /* 36차 — 기준 배너 · 주차 강화 목표 */
    ".c5i-basis{margin:0 0 12px;padding:10px 12px;border-radius:10px;background:#131313;border:1px solid #2a2a2a;font-size:10.5px;color:#cfd6e6;line-height:1.65;display:flex;flex-direction:column;gap:4px}",
    ".c5i-basis b{color:#ffd7d7}",
    ".c5i-basis .brow{display:block;font-size:10.5px;color:#cfd6e6;line-height:1.55}",
    ".c5i-pass{margin:0 0 12px;border-radius:10px;background:#131313;border:1px solid #2a2a2a;overflow:hidden}",
    ".c5i-pass>summary{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:9px 12px;cursor:pointer;list-style:none;font-size:11px;font-weight:800;color:#eef2ff}",
    ".c5i-pass>summary::-webkit-details-marker{display:none}",
    ".c5i-pass>summary em{font-style:normal;font-size:10px;font-weight:700;color:#8b93a6}",
    ".c5i-pgrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;padding:0 10px 10px}",
    "@media (max-width:520px){.c5i-pgrid{grid-template-columns:1fr}}",
    ".c5i-pcard{padding:8px 10px;border-radius:8px;background:#191919;border:1px solid #2a2a2a;font-size:10px;color:#c3cad8;line-height:1.55}",
    ".c5i-pcard b{display:block;font-size:10.5px;color:#f3f5f8;margin-bottom:2px}",
    ".c5i-pcard span{display:block;color:#98a0b3}",
    ".c5i-cut{margin:2px 0 8px;padding:7px 9px;border-radius:9px;background:#131313;border:1px solid rgba(239,68,68,.28);font-size:10px;color:#cfd6e6;line-height:1.5}",
    ".c5i-cut b{color:#ffb4b4}",
    /* 37차 — 결제 유형 라벨(완작 구매/임시·교체/코인샵 직작/티어·패스) · 목표 밖 접기 · 목표 가이드 */
    ".c5r-chip.k-buy{color:#e7ffe9;background:rgba(34,197,94,.16);border-color:rgba(34,197,94,.42)}",
    ".c5r-chip.k-temp{color:#c8cfdd;background:#1a1a1a;border-color:#3f3f3f}",
    ".c5r-chip.k-craft{color:#ffd7d7;background:rgba(239,68,68,.13);border-color:rgba(239,68,68,.4)}",
    ".c5r-chip.k-tier{color:#ffc2c2;background:rgba(239,68,68,.08);border-color:rgba(239,68,68,.28)}",
    ".c5r-chip.k-pass{color:#d6d3d1;background:#171717;border-color:#3b3b3b}",
    ".c5r-chip.k-ev{color:#fda4af;background:rgba(159,18,57,.14);border-color:rgba(244,63,94,.34)}",
    ".c5r-chip.opt{color:#c8cfdd;background:#171717;border-color:#3f3f3f}",
    ".c5r-chip.k-gate{color:#fff;background:linear-gradient(180deg,#dc2626,#991b1b);border-color:#ef4444}",
    ".c5r-src.boss{color:#ffc2c2;border-color:rgba(239,68,68,.45);background:rgba(239,68,68,.1)}",
    ".c5i-skip{margin:6px 0 0;border:1px dashed #303030;border-radius:9px;background:#111111;padding:0 9px}",
    ".c5i-skip>summary{list-style:none;cursor:pointer;display:flex;align-items:center;gap:6px;padding:7px 0;font-size:10.5px;font-weight:700;color:#8b93a6}",
    ".c5i-skip>summary::-webkit-details-marker{display:none}",
    ".c5i-skip .c5r-row{opacity:.55}",
    ".c5i-guide{margin:8px 0 2px;padding:10px 11px;border-radius:11px;background:#131313;border:1px solid rgba(239,68,68,.3)}",
    ".c5i-guide .gh{display:flex;align-items:baseline;gap:6px;flex-wrap:wrap}",
    ".c5i-guide .gt{font-size:11.5px;font-weight:800;color:#ffd7d7;letter-spacing:-.01em}",
    ".c5i-guide .gs{font-size:10px;color:#98a0b3}",
    ".c5i-guide .gl{display:grid;grid-template-columns:56px minmax(0,1fr);gap:6px 7px;margin-top:8px;font-size:10px;color:#cfd6e6;line-height:1.5}",
    ".c5i-guide .gl>b{font-size:9.5px;font-weight:800;color:#8b93a6;letter-spacing:.02em;padding-top:2px}",
    ".c5i-guide .gl span b{color:#ffd7d7}",
    ".c5i-guide .ch{display:inline-block;vertical-align:top;font-size:9.5px;line-height:1.4;padding:2px 6px;border-radius:6px;margin:0 3px 3px 0;background:#171717;border:1px solid #303030;color:#c3cad8}",
    ".c5i-guide .ch.skip{color:#8b93a6;text-decoration:line-through;text-decoration-color:rgba(239,68,68,.5)}",
    ".c5i-guide .gfoot{margin-top:8px;font-size:9.5px;color:#8b93a6;line-height:1.5}",
    ".c5i-slots{width:100%;table-layout:fixed;border-collapse:collapse;margin-top:6px}",
    ".c5i-slots th,.c5i-slots td{font-size:10.5px;line-height:1.45;text-align:left;padding:6px 5px;border-top:1px solid rgba(255,255,255,.06);vertical-align:top;word-break:keep-all;overflow-wrap:anywhere}",
    ".c5i-slots th{color:#8b93a6;font-weight:700;border-top:0}",
    ".c5i-slots th:first-child,.c5i-slots td.s{color:#8b93a6;width:62px;white-space:normal;word-break:keep-all}",
    ".c5i-slots td.h{color:#ffc2c2;white-space:normal}",
    /* "어떻게" 열 — 68px 로는 "임시 / 보조 구매" 같은 말이 쪼개져서 96px 로 넓히고 왼쪽 정렬 */
    ".c5i-slots th:last-child,.c5i-slots td:last-child{width:96px;white-space:normal;word-break:keep-all;overflow-wrap:anywhere;text-align:left;color:#a8b0c2}"
  ].join("");
  function ensureItemCss() {
    try {
      if (!DOC) return;
      if (DOC.getElementById && DOC.getElementById(ITEM_CSS_ID)) return;
      var st = DOC.createElement("style");
      st.id = ITEM_CSS_ID;
      st.textContent = ITEM_CSS;
      (DOC.head || DOC.documentElement).appendChild(st);
    } catch (e) {}
  }

  /* ── 오늘 날짜 → 지금 단계 / 지난 단계 ─────────────────────────── */
  function stepNowIdx() {
    var t = todayStr(), i;
    for (i = 0; i < STEPS.length; i++) if (t >= STEPS[i].from && t <= STEPS[i].to) return i;
    for (i = 0; i < STEPS.length; i++) if (t < STEPS[i].from) return i;
    return STEPS.length - 1;
  }
  function stepState(st) {
    var t = todayStr();
    if (t < st.from) return { k: "soon", n: dayDiff(t, st.from) };
    if (t > st.to) return { k: "past", n: 0 };
    return { k: "now", n: dayDiff(t, st.to) };
  }
  function ddayLabel(k, n) {
    if (k === "now") return n > 0 ? "D-" + n : "오늘 마감";
    if (k === "soon") return n > 0 ? "D-" + n + " 시작" : "오늘 시작";
    return "지남";
  }

  /* ═══════════════════════════════════════════════════════════════════
   * 35차 — 목표 티어 · 구매 패스 연동 (사용자 "아이템 로드맵도 목표에 맞게")
   *   · CH5.prefs() 의 goal(281+그마 · 285+그마 · 챌린저)과 패스 6종을 읽는다 (제네시스·EXP·프리미엄·주간 성장·아티팩트)
   *   · 목표보다 높은 티어 보상 줄은 「목표 초과」로 흐리게, 미구매 패스 줄은 「미구매」
   *   · 제네시스 패스 여부로 3~4주차 해방 안내 문구가 바뀐다
   * ═══════════════════════════════════════════════════════════════════ */
  /* 37차 — 목표 티어 점수는 C5_GOAL.tierPoints(공식 표) 하나만 써요. 에메랄드 30,000 · 다이아 50,000 */
  var GOAL_PT = { emerald: 30000, diamond: 50000, master: 70000, gm281: 110000, gm285: 110000, challenger: 150000 };
  var GOAL_LV = { emerald: 260, diamond: 275, master: 282, gm281: 281, gm285: 285, challenger: 285 };
  var TIER_PT = { "브론즈": 5000, "실버": 10000, "골드": 15000, "플래티넘": 20000, "에메랄드": 30000,
                  "사파이어": 40000, "다이아": 50000, "마스터": 70000, "그랜드마스터": 110000, "챌린저": 150000 };
  function goalProf() {
    try { if (root.C5_GOAL && root.C5_GOAL.profile) return root.C5_GOAL.profile(); } catch (e) {}
    return null;
  }
  function goalTag(id) {
    /* v128 — 일반 월드 캐릭터에는 챌린저스 목표(에메랄드·Lv.285 등)가 없다
       → 목표 필수 / 목표 밖 / 목표 접힘을 적용하지 않는다 (챌섭 전제 안내 제거) */
    if (LAST_GW) return "";
    var gkey = "";
    try {
      var pf = root.CH5 && typeof root.CH5.prefs === "function" ? root.CH5.prefs() : null;
      gkey = (pf && pf.goal) || "";
    } catch (eP) {}
    /* 에메랄드 목표(여명 목표 밖) — 기본 갈래 «완작» 줄(a_buy_dawn_done)까지 목표 밖으로
       (전에는 직작 줄만 out 이라 완작 기본 줄이 할 일로 남아 «여명 목표 밖»과 «여명 필수»가 동시에 보였다 · v128) */
    if (gkey === "emerald" && (id === "a_buy_dawn" || id === "a_buy_dawn_done")) return "out";
    try { if (root.C5_GOAL && root.C5_GOAL.rowTag) return root.C5_GOAL.rowTag(id); } catch (e) {}
    return "";
  }
  /* 티어 약칭(그마·에메·사파·플래·슈챌)은 처음 보면 모른다 — 풀어 쓴다(이미 풀어 쓴 이름은 그대로) */
  function tierLong(s) {
    return String(s == null ? "" : s)
      .replace(/슈챌/g, "슈퍼챌린저")
      .replace(/그마/g, "그랜드마스터")
      .replace(/에메(?!랄)/g, "에메랄드")
      .replace(/사파(?!이)/g, "사파이어")
      .replace(/플래(?!티)/g, "플래티넘")
      .replace(/다이아(?!몬)/g, "다이아몬드");
  }
  /* 목표 라벨 표시용 — "285+그마" → "그랜드마스터 · Lv.285+" */
  function goalText(G) {
    var s = tierLong((G && G.goal && G.goal.label) || "");
    s = s.replace(/^(\d+)\+(.+)$/, "$2 · Lv.$1+");
    return s;
  }
  /* 목표 키 → 화면 라벨 (CH5_GOALS·C5_GOAL 이 모두 없을 때의 마지막 안전망)
     · 전에는 남은 키가 전부 «285+그마» 로 떨어져, 목표를 챌린저로 두고 다시 본 화면에도
       285+그마가 찍혔다(v138 · 음즈 v137 점검 P1). 이제 키마다 자기 라벨을 갖아요. */
  var GOAL_LABEL = {
    emerald: "에메랄드 · Lv.260", diamond: "다이아몬드 · Lv.275", master: "마스터 · Lv.282",
    gm281: "281+그마", gm285: "285+그마", challenger: "챌린저 · Lv.285"
  };
  function goalCtx() {
    var p = (root.CH5 && typeof root.CH5.prefs === "function") ? root.CH5.prefs() : null;
    var goals = (root.CH5 && root.CH5.goals) ? root.CH5.goals : {};
    var key = (p && p.goal) || "gm285";
    var base = goals[key] || {};
    var LV = GOAL_LV || {}, PT = GOAL_PT || {};
    var prof = goalProf();                       /* C5_GOAL 이 있으면 그 값이 우선(공식 티어 표) */
    var lvGuess = (prof && prof.lv) || base.lv || LV[key] || 285;
    var lblGuess = (root.CH5_GOALS && root.CH5_GOALS[key] && root.CH5_GOALS[key].label) || GOAL_LABEL[key] ||
      ((base.name ? base.name + " · " : "") + "Lv." + lvGuess + " 목표");
    var g = {
      key: key,
      label: (prof && prof.label) || base.label || lblGuess,
      lv: lvGuess,
      pt: (prof && prof.pt) || base.pt || PT[key] || 110000,
      name: base.name || ""
    };
    return { p: p || {}, goal: g, key: key, prof: prof };
  }
  function tierPtOf(name) {
    var nm = String(name || "").replace(/\s+/g, "");
    try {
      var tp = root.C5_GOAL && root.C5_GOAL.tierPoints;
      var map = { "브론즈": "bronze", "실버": "silver", "골드": "gold", "플래티넘": "plat",
        "에메랄드": "emerald", "사파이어": "sapphire", "다이아": "diamond", "다이아몬드": "diamond",
        "마스터": "master", "그랜드마스터": "grand", "챌린저": "challenger" };
      if (tp && map[nm] && tp[map[nm]] != null) return tp[map[nm]];
    } catch (e) {}
    return TIER_PT[nm] || 0;
  }
  /* 티어 보상 줄이 목표보다 위인가 — 목표 점수도 같은 공식 표에서 온다 */
  function overGoal(r, G) {
    if (!r || !G || r.src !== "tier") return false;
    var pt = tierPtOf(r.srcName);
    var goalPt = (G.goal && G.goal.pt) || 0;
    return !!pt && !!goalPt && pt > goalPt;
  }
  /* 패스 줄 중 실제로 구매하지 않은 패스면 「미구매」 — EXP/무료 · 프리미엄 · 해방 후 미션 구분 */
  function passMissing(r, G) {
    if (!(r && G && r.src === "pass" && G.p)) return false;
    var nm = String(r.srcName || "");
    if (nm.indexOf("미션") >= 0) return false;   /* v208 — 해방 후 주간 미션은 패스 구매 조건 아님 */
    if (nm.indexOf("EXP") >= 0) return G.p.expPass === false;
    return G.p.premPass === false;
  }
  function passSummary(p) {
    var t = [];
    if (!p) return "무과금";
    if (p.expPass) t.push("EXP");
    if (p.premPass) t.push("프리미엄");
    if (p.genPass) t.push("제네시스");
    return t.length ? t.join(" · ") : "무과금";
  }
  /* 해방 예상일 — 제네시스 패스(3배) 여부에 따라 C5_CALC 로 계산, 없으면 계산 없이 기본값 */
  function dateKoLabel(ymd) {
    var q = String(ymd || "").split("-");
    if (q.length < 3) return String(ymd || "");
    var d = new Date(Number(q[0]), Number(q[1]) - 1, Number(q[2]));
    var w = ["일", "월", "화", "수", "목", "금", "토"][d.getDay()];
    return Number(q[1]) + "/" + Number(q[2]) + "(" + w + ")";
  }
  /* 제네시스 패스 여부 — 캐릭터의 '대적자의 힘'(liberation.pass)이 있으면 그 값, 없으면 온보딩 설정 */
  /* 패스 ON/OFF — 계산기와 상단 요약이 같은 값 하나만 본다 (P0 · 2026-12-17 v124)
     · 전에는 이 함수만 API 캐릭터의 대적자의 힘(liberation.pass)을 읽어서,
       설정·계산기는 OFF인데 상단은 "패스 ON → 최단"으로 갈리는 경우가 있었다
     · 순서: 계산기 토글(C5.libPassNow) → 설정(CH5.libPass) → API 감지값 */
  function libPassOn(p) {
    try { if (CALC && CALC().libPassNow) return !!CALC().libPassNow(); } catch (e0) {}
    try { if (root.CH5 && typeof root.CH5.libPass === "function") return !!root.CH5.libPass(); } catch (e1) {}
    var d = null;
    try { d = (root.CH5 && typeof root.CH5.data === "function") ? root.CH5.data() : null; } catch (e) {}
    var lb = d && d.liberation;
    if (lb && lb.pass !== undefined && lb.pass !== null) return lb.pass !== false;
    /* ★ 기본값은 OFF — 모르면 ×3 로 그리지 않는다 (v138 · 2026-12-18)
       · 전에는 «genPass 가 명시적 false 가 아니면 ON» 이라, 설정이 아직 안 읽힌 순간에도
         화면이 «패스 ON ×3» 으로 시작해 OFF 로 바꾼 뒤에도 ×3 라벨이 남는 것처럼 보였어요. */
    return !!(p && p.genPass === true);
  }
  /* 설정(캐릭터) 패스 — 계산기 토글과 무관한 "이 캐릭터의" 값. 주차 카드·②·문구가 쓴다 (v138) */
  function libPassSet(p) {
    try { if (CALC && CALC().libPassSet) return !!CALC().libPassSet(); } catch (e0) {}
    try { if (root.CH5 && typeof root.CH5.libPass === "function") return !!root.CH5.libPass(); } catch (e1) {}
    return !!(p && p.genPass === true);
  }
  function libEta(p) {
    /* 이 함수는 "이 캐릭터의 설정 패스" 기준 날짜다 — 현황판 «예상 해방»과 같은 값 (v138)
       · 계산기 패스를 따로 만졌다면 그 계산기의 ① 날짜는 별도(계산기 상단·주차 표)다. */
    var pass = libPassSet(p);
    var C = CALC();
    try {
      if (C && C.liberation && typeof C.liberation.setPassEta === "function") {
        var rSet = C.liberation.setPassEta(null, pass);
        if (rSet && rSet.endDate) return rSet.endDate;
      }
    } catch (e0) {}
    try {
      if (C && C.liberation && typeof C.liberation.eta === "function") {
        var rEta = C.liberation.eta(null, pass);
        if (rEta && rEta.endDate) return rEta.endDate;
      }
    } catch (e) {}
    var end = "";
    try {
      if (C && C.liberation && C.liberation.calc) {
        /* 계산기를 못 쓰는 환경만 — 전 주간보스 최고 난이도 + 검은 마법사 하드(패스 ON 3배) */
        var bosses = {
          lotus: { difficulty: "hard", party: 1, clearedThisWeek: true },
          damien: { difficulty: "hard", party: 1, clearedThisWeek: true },
          lucid: { difficulty: "hard", party: 1, clearedThisWeek: true },
          will: { difficulty: "hard", party: 1, clearedThisWeek: true },
          gloom: { difficulty: "chaos", party: 1, clearedThisWeek: true },
          hilla: { difficulty: "hard", party: 1, clearedThisWeek: true },
          darknell: { difficulty: "hard", party: 1, clearedThisWeek: true },
          blackmage: { difficulty: "hard", party: 1, clearedThisWeek: true }
        };
        var r = C.liberation.calc({ startDate: "2026-12-17", stage: "van-leon", genesisPass: pass, heldTraces: 0, bosses: bosses });
        if (r && r.endDate) end = r.endDate;
      }
    } catch (e2) {}
    return end;
  }
  /* 주차 카드(① 챌린저스 패스 ×3 기준)의 예상 해방일 — 계산기(C5_CALC) 단일 출처를 «패스 ×3»로 강제해 읽는다 (v134)
     · 전에는 카드 본문이 libTimingText(이 캐릭터의 패스 설정)를 그대로 썼다 → «패스 ×3 · 해방 주간» 카드 안에
       «패스 없음(흔적 1배) → 해방 2/18» 이 함께 찍혔다(뮤즈 v131 P0: 한 카드에서 두 기준이 부딪힘)
     · 카드는 «12/17 이미 Lv.260 도달 및 전원 격파» 시뮬레이션이므로 그 전제도 날짜 옆에 적는다 */
  function libEtaPass3() {
    var C = CALC(), d = "";
    try {
      if (C && C.liberation && typeof C.liberation.eta === "function") {
        var r = C.liberation.eta(null, true);   /* pass=true 고정 — 계산기 토글·설정값을 보지 않는다 */
        if (r && r.endDate) d = r.endDate;
      }
    } catch (e) {}
    if (!d) { try { d = libEta({ genPass: true }); } catch (e2) { d = ""; } }
    return d;
  }
  /* 4주차 카드 «검은 마법사 제외 시» 날짜 — 계산기에서 검은 마법사만 빼고 같은 조건(패스 ×3)으로 돌린 값 (v134)
     · 카드에 날짜를 박아 두면 계산기·요약과 오래 갈리므로 매번 계산해 문다 */
  function libEtaPass3NoBM() {
    var C = CALC(), d = "";
    try {
      if (C && C.liberation && C.liberation.calc) {
        var bosses = {
          lotus: { difficulty: "hard", party: 1 }, damien: { difficulty: "hard", party: 1 },
          lucid: { difficulty: "hard", party: 1 }, will: { difficulty: "hard", party: 1 },
          gloom: { difficulty: "chaos", party: 1 }, hilla: { difficulty: "hard", party: 1 },
          darknell: { difficulty: "hard", party: 1 }
        };
        var r = C.liberation.calc({ startDate: "2026-12-17", stage: "van-leon", genesisPass: true, heldTraces: 0, bosses: bosses });
        if (r && r.endDate) d = r.endDate;
      }
    } catch (e) {}
    return d ? dateKoLabel(d) : "계산 불가";
  }
  /* ① 카드 본문용 문장 — {LIB} 자리에 들어가요. 날짜가 그 카드 구간 안에 있으면 «이 카드 안에서 해방»을 붙인다 */
  function libEtaLine3(wFrom, wTo) {
    var d = libEtaPass3(), lb = d ? dateKoLabel(d) : "";
    var inCard = !!(d && wFrom && wTo && d >= wFrom && d <= wTo);
    /* 날짜를 못 내면 «1/1경» 같은 가짜 날짜를 만들지 않는다 (v138 · 음즈 v137 P1)
       · 전에는 계산이 안 되면 «1/1경» «1/14» 가 하드코딩으로 떨어져, 화면마다 다른 날짜처럼 보였어요. */
    if (!lb) return "<b>해방 예상 계산 불가</b> — 해방 계산기(③)에서 보스를 하나 이상 골라 주세요";
    return "<b>패스 ×3</b> 기준 <b>해방 예상 " + lb + "</b>"
      + (inCard ? " — 이 카드 안에서 해방" : "")
      + " (12/17 이미 <b>Lv.260 도달</b> 및 <b>전원 격파</b> 가정 시)";
  }
  /* 3~4주차 해방 문구 — 제네시스 패스 여부 반영 (v208 — 옛 4번째 패스 문구 제거) */
  function libTimingText(p) {
    var pass = libPassSet(p);
    var d = libEta(p), lb = d ? dateKoLabel(d) : "";
    if (!lb) return "해방일 <b>계산 불가</b> — 해방 계산기에서 보스를 하나 이상 골라 주세요";
    if (!pass) return "패스 없음(흔적 1배) → 해방은 <b>" + lb + "경</b> · 해방 전까지 무기·보조는 최소 투자";
    return "패스 ON(흔적 3배) → 최단 <b>" + lb + " 해방</b> · 벨로나(2/18) 해방 후 에디셔널 잠재 작업을 시작해요";
  }
  /* 목표가 해방을 필요로 하는가 — 에메랄드·다이아는 목표 밖, 마스터는 선택, 그마·챌린저는 필수 */
  function goalLibText(G) {
    var pf = G && G.prof;
    var mode = (pf && pf.libMode) || (pf && (pf.libNeed ? "need" : "off")) || "need";
    if (mode === "off") return "해방은 <b>목표 밖</b> — 무기·보조에 투자하지 않음(원하면 가능)";
    if (mode === "opt") return "해방 <b>선택</b> — " + libTimingText(G.p);
    return libTimingText(G.p);
  }

  /* ── API 자동 완료 판정 (레벨 · 장비 · 해방 · 보스) ──────────────── */
  function itemState(ctx) {
    var d = charData(ctx);
    if (typeof d === "function") d = null;            /* ctx.data 가 함수로 새는 경우 방어 */
    var ch = !!(d && d.ok !== false && (d.name || d.items)), lv = ch ? level(ctx) : 0;
    var items = (d && d.items) || [], st = { ch: ch, lv: lv };
    var i, it, nm, star, po, isPot;
    var dawn = 0, dawn17 = 0, dawnPot = 0, arc18 = 0;
    for (i = 0; i < items.length; i++) {
      it = items[i] || {};
      nm = String(it.name || "");
      star = int(it.star, 0);
      po = String(it.pot || "");
      isPot = (po === "레전드리" || po === "유니크");
      if (/트왈마|에스텔라|가엔링|가디언 엔젤|데브펜|데이브레이크/.test(nm)) {
        dawn++;
        if (star >= 17) dawn17++;
        if (isPot) dawnPot++;
      }
      if (nm.indexOf("아케인") >= 0) {
        if (nm.indexOf("장갑") >= 0) { if (star >= 18) st.arcGlove = true; }
        else if (star >= 18) arc18++;
      }
      if (nm.indexOf("페어리") >= 0) st.heart = true;
      if (/리스트레인트|컨티뉴어스/.test(nm)) st.ring4 = true;
      if (String(it.slot || "").indexOf("보조") >= 0 && po === "레전드리") st.legSub = true;
      if (nm.indexOf("제네시스") >= 0) { st.gen = true; if (isPot) st.genPot = true; }
    }
    var lib = (d && d.liberation) || {};
    if (lib.weapon) st.gen = true;
    if (lib.done) st.genPot = true;
    var sc = (d && d.scheduler) || {}, cl = sc.cleared || [], names = {};
    for (i = 0; i < cl.length; i++) names[String(cl[i]).split("|")[0]] = 1;
    st.dawn = dawn; st.dawn17 = dawn17; st.dawnPot = dawnPot; st.arc18 = arc18;
    st.boss = names;
    return st;
  }
  function autoDone(key, st) {
    if (!key || !st || !st.ch) return false;
    if (key.indexOf("boss:") === 0) return !!st.boss[key.slice(5)];
    switch (key) {
      case "arcGlove": return !!st.arcGlove;
      case "dawn3": return st.dawn >= 3;
      case "dawn17": return st.dawn17 >= 3;
      case "dawnPot": return st.dawnPot >= 3;
      case "legSub": return !!st.legSub;
      case "heart": return !!st.heart;
      case "ring4": return !!st.ring4;
      case "arc18x3": return st.arc18 >= 3;
      case "gen": return !!st.genPot;
      case "lv270": return st.lv >= 270;
      case "lv280": return st.lv >= 280;
      case "supply": return todayStr() >= "2027-03-18";
      default: return false;
    }
  }

  /* ── 줄 두 종류: 안내 한 줄 / 체크 한 줄 ────────────────────────── */
  function itemTrow(r, past) {
    return '<div class="tlrow' + (r.cls ? " " + r.cls : "") + (past ? " done" : "") + '">'
      + '<div class="tlr-t">' + r.t + "</div>"
      + (r.m ? '<div class="tlr-m">' + r.m + "</div>" : "")
      + "</div>";
  }
  /* 일반 월드 문장 교체 (v130)
     · 크림슨 메카베리는 «12/30 전 280이면 챌섭, 아니면 본섭» 보상이라 **일반 월드에서도 실제로 받는 항목**이다
       → 지금은 문장에 «챌섭»이 있다는 이유로 gwRowOff 가 «일반 월드에서 해당 없음» 접이식으로 내려,
         같은 화면의 «280이면 수령» 안내와 충돌했다(크림슨은 예외로 두고 문장만 일반 월드용으로 바꿔요)
     · 마깃안·루컨마·커포링 줄 끝의 «(챌린저는 22성)»·«(챌린저 전용)» 괄호는 일반 월드에 없는 기준이라 뺀다 */
  var GW_ROW_TEXT = {
    a_g6_3: { item: "크림슨 메카베리 농장",
      use: "챌린저스 시즌 선물 — <b>챌섭에서 12/30 23:59까지 280</b>을 못 찍으면 <b>본섭(일반 월드) 캐릭터로 받아요</b> · 수령 <b>12/30 23:59</b> · 보상 사용 <b>12/31 02:00</b>" },
    t2_farm3: { item: "크림슨 메카베리 수령",
      use: "<b>280~299</b> 사용(280레벨 이상 300레벨 미만) · 받는 캐릭터는 명의당 1개 — 챌섭 280 실패 시 <b>본섭(일반 월드)</b>으로 받아요 · 만료 <b>12/31 02:00</b>" },
    /* v137 — 칠흑 줄은 일반 월드에서 «해당 없음» 접이식으로 내려가요. 그 안에서도 구매 지시처럼 읽히지 않게 문장을 바꾼다 */
    a_buy_black: { use: "칠흑 눈 — <b>이 탭에서는 챌린저스 전용</b>이라 일반 월드 구매 순서·체크에서 뺐어요 (필요하면 옥션 시세만 참고)",
      opt: "18성 유니크 완작 · 추옵 <b>120급+</b> · 윗잠 <b>주스탯 21~30%</b> · 에디 <b>에픽 2줄+</b>" },
    a_buy_black2: { use: "칠흑 반지 — <b>챌린저스 전용</b> · 일반 월드 구매 체크에서 제외 (옥션 시세만 참고)" },
    a_buy_rucun: { use: "칠흑 얼굴장식 — <b>챌린저스 전용</b> · 일반 월드 구매 체크에서 제외" },
    a_buy_black3: { use: "칠흑 귀고리·벨트·펜던트 — <b>챌린저스 전용</b> · 일반 월드 구매 체크에서 제외" },
    /* 일반 월드에는 힐데 게이트(챌린저스 티어 게이트)가 없다 → 마깃안·거공은 옥션 기준으로 (v131)
       v137 — 다만 «구매 순서»에 마깃안을 남기면 위 «해당 없음» 선언과 충돌한다 → 여명까지로 끊는다 */
    a_equip_plan: { use: "<b>보조 → 여명 4부위(완작/직작 택1)</b> — 칠흑(마깃안 등)은 일반 월드 구매 순서에서 제외" },
    /* v137 — 파풀마는 일반 월드에도 있는 장비지만 «이벤트 직작» 지급은 챌섭 전용이다 → 획득처 라벨도 일반 월드용으로 */
    a_papu: { use: "일반 월드에는 이벤트 지급이 없어요 — <b>옥션·카오스 파풀라투스 드랍</b>으로 직접 맞춰요",
      lab: "옥션·드랍", srcName: "획득" },
  };
  /* 목표별 문구 교체(C5_GOAL.textOf) — 같은 체크 id 라도 목표마다 사는 이유가 다르다 */
  function rowText(r, G) {
    var ov = null;
    if (LAST_GW) {
      var gwv = GW_ROW_TEXT[r.id];
      if (gwv) return { item: gwv.item || r.item, use: gwv.use || r.use, opt: gwv.opt || r.opt,
        lab: gwv.lab || r.lab, srcName: gwv.srcName || r.srcName };
    } else {
      try { if (root.C5_GOAL && root.C5_GOAL.textOf) ov = root.C5_GOAL.textOf(r.id, G && G.key); } catch (e) {}
      /* 에메랄드 목표 — 여명 완작 기본 갈래도 목표 밖 문구로 통일 (v128) */
      if (G && G.key === "emerald" && r.id === "a_buy_dawn_done") ov = { item: "여명 4부위 — <b>완작 갈래</b>", use: "목표 밖 — 여명은 사지 않아요" };
    }
    return { item: (ov && ov.item) || r.item, use: (ov && ov.use) || r.use, opt: (ov && ov.opt) || r.opt };
  }
  function kindChip(id, src) {
    var k = "", lbl = "";
    try {
      if (root.C5_GOAL && root.C5_GOAL.kindOf) k = root.C5_GOAL.kindOf(id, src);
      if (root.C5_GOAL && root.C5_GOAL.kindLabel) lbl = root.C5_GOAL.kindLabel(k);
    } catch (e) {}
    if (!k || !lbl) return "";
    return '<span class="c5r-chip k-' + k + '">' + esc(lbl) + "</span>";
  }
  /* 택1 묶음(여명 완작/직작) — 기본 갈래·선택 상태를 한 곳에서 본다 (P1 · 2026-12-17 v124)
     · 원인: "기본 갈래" 칩이 행에 박혀 있어, 완작을 골라도 직작 줄이 계속 "기본 갈래"로 보였다
       (라벨 충돌) — 지금 고른 갈래만 '선택한 갈래', 나머지는 '선택 안 함'으로 그린다 */
  var PICK_GROUP = (function () {
    var m = {};
    for (var i = 0; i < STEPS.length; i++) {
      var rows = (STEPS[i] && STEPS[i].rows) || [];
      for (var j = 0; j < rows.length; j++) {
        var r = rows[j];
        if (!r || !r.pick || !r.id) continue;
        if (!m[r.pick]) m[r.pick] = [];
        m[r.pick].push(r);
      }
    }
    return m;
  })();
  function pickChosen(pid) {
    var g = PICK_GROUP[pid] || [], i, first = null;
    /* 둘 다 체크돼 있으면 기본 갈래를 «고른 갈래»로 본다 (v125)
       · 예전에 두 줄이 동시에 저장돼 화면에 CLEAR 두 줄 + 헤더 1/4 처럼 어깋났다 */
    for (i = 0; i < g.length; i++) if (isCk(g[i].id) && g[i].pickDefault) return g[i].id;
    for (i = 0; i < g.length; i++) { if (!isCk(g[i].id)) continue; if (!first) first = g[i].id; }
    return first;
  }
  function pickSkipId(pid) {
    /* 묶음에서 지금 ‘할 일’이 아닌 줄 — 고른 갈래(없으면 기본 갈래)만 과제로 센다 */
    var g = PICK_GROUP[pid] || [], chosen = pickChosen(pid), def = null, i;
    for (i = 0; i < g.length; i++) if (g[i].pickDefault) def = g[i].id;
    return (chosen || def || "");
  }
  /* 青 일반 월드에서 «해당 없음»인 우린 — 코인샵·티어 보상·패스·서플라이·도전자 장비 등 챌린저스 전용 (v126)
     · 예전엔 src가 shop/sup/tier/pass/jeok 인 줄만 걸렀는데, ev·buy·boss 로 들어온 챌섭 전용 줄이
       본문에 그대로 남았다 (아이템 버닝·쇼케이스·챌린저 전용 칠흑·게이트 등) → 문장으로도 판정한다 */
  /* 일반 월드에서도 실제로 받는 줄 — 문장에 «챌섭»이 있어도 해당 없음으로 내리지 않는다 (v130) */
  var GW_ROW_KEEP = /^(a_g6_3|t2_farm3)$/;   /* 크림슨 메카베리(280+) — 일반 월드 수령분 */
  /* v137 — 칠흑 구매 줄(마깃안·거공·루컨마·커포링/몽벨/고근)은 이 탭이 챌린저스 전용으로 분류한 항목이다
     · 본문 체크로 남아 있으면 위 «칠흑 마깃안 등은 해당 없음» 선언과 정면으로 충돌한다(P0)
     · 그래서 일반 월드에서는 «일반 월드에서 해당 없음» 접이식으로 내린다 */
  var GW_ROW_OFF_CHIL = /^a_buy_(black|black2|black3|rucun)$/;
  function gwRowOff(r) {
    if (!r || !r.id) return false;
    if (GW_ROW_KEEP.test(String(r.id))) return false;
    if (GW_ROW_OFF_CHIL.test(String(r.id))) return true;
    if (/^(shop|sup|tier|pass|jeok)$/.test(String(r.src || ""))) return true;
    var txt = [r.t || "", r.item || "", r.use || "", r.srcName || "", r.lab || ""].join(" ");
    return /챌린저스|챌섭|코인샵|챌섭샵|대적자 샵|티어 보상|에메랄드|사파이어|에메·사파|다이아 티어|실버 티어|골드 티어|마스터 티어|그랜드마스터|서플라이|종료 리프|카르마|아이템 버닝|도전자 장비|교역 주화|보안관|해방 퀘스트|쇼케이스/.test(txt);
  }
  /* 青 일반 월드에서 걺러내는 참고 문장(체크 없는 안내 줄) — 챌섭 전용 소재가 섞인 문장 (v126) */
  function gwTextOff(r) {
    var txt = [r && r.t || "", r && r.m || ""].join(" ");
    return /코인샵|상급 코인|티어 보상|챌린저스|챌섭|서플라이|리프|PLUS|카르마|해방 퀘스트|도전자 장비|교역 주화|보안관|대적자 코인|그랜드마스터|마스터 노멀|챌린저 익스트림|에메·사파/.test(txt);
  }
  /* 青 일반 월드 STEP 머리말 — 챌린저스 전용 일정(패스·티어·서플라이·코인샵)을 빼고 장비 기준만 (v126) */
  var GW_STEP_HEAD = {
    w1: { title: "1주차 · 장비 구매 (보조 → 여명 → 아케인)",
      sub: "레전드리 보조 · 여명 3~4세트(완작 기본) · 18성 아케인 장갑 · 장비 구매 순서" },
    w2: { title: "2주차 · 여명 17성 · 잠재 작업",
      sub: "여명 17성 4부위 · 유니크 잠재 주문서/에디셔널 잠재 주문서 · 옥션 구매" },
    w34: { title: "3~4주차 · 제네시스 해방 & 무기 집중",
      sub: "유니크 에디셔널 잠재 주문서 · 블랙 큐브 · 화이트 에디셔널 · 심연의 환생의 불꽃" },
    /* 일반 월드에는 해방 후 주차 미션(세렌·칼로스·대적자·카링·벨로나)이 일정으로 들어오지 않는다 —
       단계 제목에 그 이름을 남기면 «챌섭 일정»이 그대로 이 캐릭터 일정처럼 읽힌다 (v130) */
    w58: { title: "5~8주차 · 아케인 3부위 18성 · 겨울 보약",
      sub: "아케인 3부위 18성 · 겨울 보약(스페셜 드링크) SP 200 · 남은 강화 재료 정리" },
    /* v131 — 힐데 게이트는 챌린저스 티어 게이트라 일반 월드 제목에 남기지 않는다
       v137 — 머리에 «칠흑»을 남기면 아래에서 칠흑 줄을 «해당 없음»으로 내린 것과 충돌한다 → 제목·부제에서 뺈다 */
    w913: { title: "9~13주차 · 에테르넬 마무리",
      sub: "에테르넬 2~3부위 · 남은 강화 재료 정리" },
    wri: { title: "3/18~3/31 · 이벤트 보상 정리",
      sub: "일반 월드 — 이벤트 보상 수령·사용 마감만" }
  };
  function itemCkRow(r, st, phase) {
    var id = r.id;
    var G = goalCtx();
    var tag = goalTag(id);
    var over = (tag === "out") || overGoal(r, G), nobuy = passMissing(r, G);
    var must = (tag === "must"), opt = (tag === "opt");
    /* 여명 갈래 의존 줄 — 완작 갈래를 고르면 직작 줄(17성·잠재·큐브)은 사지 않는다
       · 기본 갈래 = 완작(v124). 아무것도 안 고른 상태에서는 완작 기본 갈래만 세고,
         직작 갈래를 고를 때만 2주차 직작 줄이 살아난다 */
    var depSkip = (r.dep === "dawn-craft") && isCk("a_buy_dawn_done");
    var pickChosenId = r.pick ? pickChosen(r.pick) : null;
    var pickSkip = !!r.pick && (pickSkipId(r.pick) || "") !== id;
    /* 일반 월드 — 코인샵·티어 보상·패스 보상 줄은 이 캐릭터에 없다(체크 금지) (P0 · v124 · v126 문장 판정 확장) */
    var gwOff = !!LAST_GW && gwRowOff(r);
    /* 38차 — 일정 시점별 라벨: 미래 일정 「예정」 · 진행 중 「진행 중」 · 지난 일정 「마감」
       · past 를 먼저 확정한다 — 아래 taskSkip 이 past 를 읽는데, 뒤에 선언하면
         호이스팅으로 늘 undefined 라 «지난 줄»이 체크 집계에서 빠지지 않았다 (v125) */
    var past = (phase === true || phase === "past");
    var soon = (phase === "soon");
    /* 일반 월드에서 해당 없는 줄은 예전에 저장된 체크가 남아 있어도 체크로 보이지 않는다 (v125)
       · 코인샵·티어·패스 줄이 «체크된 채로 해당 없음» 으로 남아 체크 집계·구간 완료를 흔들었다 */
    var on = isCk(id) && !gwOff;
    /* 택1 묶음(여명 직작/완작)은 한쪽만 — 둘 다 저장돼 있으면 고른(없으면 기본) 갈래만 완료로 보인다 (v125) */
    var pickLoser = !!(r.pick && pickChosenId && pickChosenId !== id);
    if (pickLoser) on = false;
    var aut = !on && !pickLoser && autoDone(r.auto, st);
    /* 전역 체크 집계에서 빼는 줄 — 할 일이 아니거나 이미 자동으로 끝난 줄
       · 자동(API 확인)·지난 마감 줄은 분모에만 남아 100%를 막고, 체크하지 않아도 숫자가 올라간다
       · v129: 예정(soon) 구간의 항목도 «아직 할 일이 아니다» — 머리 체크만 잠그면
         안쪽 행을 눌러 체크 집계·구간 완료가 올라가던 구멍이 남아서 분모·클릭 둘 다 잠근다 */
    var taskSkip = opt || r.no || depSkip || pickSkip || aut || past || gwOff || soon;
    var tx = rowText(r, G);
    var dim = on || aut || past || over;
    /* v137 — 택1 묶음(여명 완작/직작)의 두 줄이 같은 «진행 중»으로 보이면 지금 어느 갈래가 할 일인지 알 수 없다(QA P1)
       · 지금 세는 갈래 = «택1 · 기본»(아무것도 안 골랐을 때) / «택1 · 선택»(그 갈래를 골랐을 때)
       · 나머지 갈래 = «택1 · 대안» + 흐림 — 누르면 그 갈래로 바뀐다(체크 집계 분모는 묶음당 1칸) */
    var pickLbl = r.pick ? (pickSkip ? "택1 · 대안" : (pickChosenId ? "택1 · 선택" : "택1 · 기본")) : "";
    var waitLbl = gwOff ? "해당 없음" : (pickLbl || (past ? "마감" : (soon ? "예정" : "진행 중")));
    var bd = on ? '<span class="c5r-bd clr">CLEAR</span>'
      : (gwOff ? '<span class="c5r-bd ing" data-wait="해당 없음">해당 없음</span>'
        : (aut ? '<span class="c5r-bd clr">자동</span>'
          : '<span class="c5r-bd ing' + (soon ? ' soon' : '') + '" data-wait="' + waitLbl + '"'
            + (pickSkip ? ' style="opacity:.55"' : '') + '>' + waitLbl + '</span>'));
    return '<div class="c5r-row' + (dim ? " is-done" : "") + (past && !on ? " is-past" : "")
      + (over ? " is-over" : "") + '"'
      + (aut || past ? ' data-c5r-auto="1"' : "")
      /* 체크 집계·「이 구간 완료」 계산용 표시 (v123)
         · optrow = '선택' 줄 — 분모에서 빠지고 구간 완료가 건드리지 않는다
         · pick  = 택1 묶음(여명 직작/완작 등) — 묶음 전체가 1칸, 한쪽만 체크
         · nocount = 구매 금지 안내 줄 — 체크 집계 분모에서 뺀다 */
      + (opt ? ' data-c5r-optrow="1"' : "") + (r.pick ? ' data-c5r-pick="' + esc(r.pick) + '"' : "")
      + (r.pickDefault ? ' data-c5r-pickdef="1"' : "")
      + ((r.no || depSkip || opt) ? ' data-c5r-nocount="1"' : "")
      /* 전역 체크 집계(index.html)가 읽는 표시 — 할 일이 아닌 줄은 분모에서 뺀다 */
      + (taskSkip ? ' data-c5r-skip="1"' : "")
      /* v137 — 택1 배지의 «지금 세는 갈래» 표시는 행에서 바로 읽을 수 있게 남긴다(테스트·재그리기용) */
      + (r.pick ? ' data-c5r-picklbl="' + (pickSkip ? "alt" : (pickChosenId ? "chosen" : "default")) + '"' : "")
      + ' data-c5r-row="' + id + '">'
      + '<input class="c5r-chk" type="checkbox" id="c5rck_' + id + '" data-ck="' + id + '"' + (on ? " checked" : "") + ((gwOff || soon) ? " disabled" : "") + ">"
      + '<label class="c5r-ico" for="c5rck_' + id + '">' + ic(r.icon) + "</label>"
      + '<div class="c5r-body">'
      + '<div class="c5r-t"><label for="c5rck_' + id + '">' + tx.item + "</label>"
      + '<span class="c5r-src ' + r.src + '">' + (tx.srcName || r.srcName) + "</span>"
      + (r.lab ? '<span class="c5r-lab">' + (tx.lab || r.lab) + "</span>" : "")
      /* 상급 챌섭샵·대적자 샵 줄은 «일반 월드에서 해당 없음» 접이식 안으로 들어가므로
         칩을 겹쳐 달지 않는다 — 배지(해당 없음)로 충분하다 (v125) */
      + (gwOff && /^(shop|tier|pass)$/.test(String(r.src || "")) ? '<span class="c5r-chip dim">일반 월드 해당 없음</span>' : "")
      + (must && !gwOff && !(r.pick && pickSkip) ? '<span class="c5r-chip must">🎯 목표 필수</span>' : "")
      + (r.pick && r.pickDefault && !pickChosenId ? '<span class="c5r-chip ok">기본 갈래</span>' : "")
      + (r.pick && pickChosenId === id ? '<span class="c5r-chip ok">' + (r.pickDefault ? '기본 갈래 · 선택함' : '선택한 갈래') + '</span>' : "")
      + (r.pick && pickChosenId && pickChosenId !== id ? '<span class="c5r-chip dim">선택 안 함</span>' : "")
      + (opt ? '<span class="c5r-chip opt">선택</span>' : "")
      + (r.no ? '<span class="c5r-chip dim">사지 않음</span>' : "")
      + (depSkip ? '<span class="c5r-chip dim">완작 갈래 선택 → 생략</span>' : "")
      + ((r.dep === "dawn-craft" && !depSkip) ? '<span class="c5r-chip dim">대안 갈래 · 완작이 기본</span>' : "")
      + (over ? '<span class="c5r-chip over">목표 밖</span>' : "")
      + (nobuy ? '<span class="c5r-chip nobuy">미구매 패스</span>' : "")
      + (over ? "" : kindChip(id, r.src))
      + "</div>"
      + (tx.use ? '<div class="c5r-u">' + tx.use + "</div>" : "")
      + ((tx.opt || r.opt) ? '<div class="c5r-opt">🎯 <b>추천 옵션·잠재</b> · ' + (tx.opt || r.opt) + "</div>" : "")
      + "</div>"
      + '<div class="c5r-right">' + bd + "</div></div>";
  }

  /* 일정 STEP 레벨 게이트 — 이 구간을 하려면 필요한 최소 레벨 (v138 · 2026-12-18 P1)
     증상(음즈 v137 점검): 아이템 탭 STEP 카드에 «이 구간이 몇 레벨부터인지»가 없어,
       Lv.200 수동 입력 상태에서도 3~4주차(해방)·힐데 게이트 카드가 할 일처럼 보였어요.
     처치: STEP 머리에 «Lv.N+» 칩을 달고, 캐릭터 레벨이 모자라면 «🔒 Lv.N+ 필요» 로 강조해요.
       (게이트는 그 구간에서 가장 먼저 막히는 보스 입장 레벨 — 툴팁에 상세 조건을 적어요) */
  var STEP_LV_GATE = {
    day1: { lv: 0, note: "캐릭터 생성 직후 구간 — 200 미만은 사냥·테마던전으로 레벨업" },
    w1: { lv: 260, note: "주간 보스 7종 1주차 = Lv.260+ (레전 보조·여명 구매는 레벨 제한 없음)" },
    w2: { lv: 260, note: "여명 17성·잠재 = Lv.260+ · 크림슨 메카베리는 Lv.280+" },
    w34: { lv: 260, note: "제네시스 해방 퀘스트는 Lv.260+ (Lv.200 미만은 퀘스트 자체가 없음)" },
    w58: { lv: 265, note: "칼로스 이지 Lv.265 · 세렌 노멀 Lv.260 · 대적자 Lv.270+" },
    w913: { lv: 270, note: "힐데 게이트 = 노멀 Lv.270 · 하드 Lv.280 · 익스트림 Lv.285 · 카링 Lv.275 · 벨로나 Lv.280" },
    wri: { lv: 0, note: "시즌 종료 후 보상 정리 구간" }
  };
  function stepGateChip(key, st) {
    var g = STEP_LV_GATE[key];
    if (!g || !g.lv) return "";
    var lv = (st && st.lv) ? int(st.lv, 0) : 0;
    var locked = !!(lv > 0 && lv < g.lv);
    return '<span class="c5r-chip ' + (locked ? 'warn' : 'dim') + '" title="' + esc(g.note) + '">' +
      (locked ? "🔒 Lv." + g.lv + "+ 필요" : "Lv." + g.lv + "+") + '</span>';
  }

  /* ── 37차 — 목표별 "게이트 보스 최소 비용 세팅" 가이드 ──────────────────
     · 게이트 보스·추정컷 → 필요한 점수 → 완작 구매 / 임시(교체) / 코인샵 직작 / 사지 않는 것
     · 부위 확정표로 "같은 부위를 두 번 사는" 실수(예: 트왈마 + 루컨마)를 막는다
   */
  function chipList(arr, cls) {
    var h = "", i;
    for (i = 0; i < (arr || []).length; i++) h += '<span class="ch' + (cls ? " " + cls : "") + '" style="margin:2px 4px 2px 0">' + arr[i] + "</span>";
    return h || '<span class="ch">—</span>';
  }
  function goalGuideHtml(G, gw) {
    var pf = G && G.prof;
    if (!pf || !pf.plan) return "";
    var pl = pf.plan || {}, gate = pf.gate || {};
    /* v173 — 일반 월드: 챌린저스 목표의 '구매 필수' 목록은 챌섭 전용이라 아예 그리지 않아요 */
    if (gw) return "";
    var h = '<div class="c5i-guide">';
    h += '<div class="gh"><span class="gt">🎯 ' + esc(pf.label || "") + ' 최소 비용 세팅</span>'
      + '<span class="gs">' + esc(gate.txt || "") + " · 목표 <b>" + comma(pf.pt) + "</b>점</span></div>";
    h += '<div class="gl">';
    h += "<b>점수</b><span>Lv." + (pl.lv || pf.lv) + " <b>" + comma(pl.lvPt) + "</b>점 + 보스 <b>" + comma(pl.bossNeed)
      + "</b>점 = <b>" + comma(pl.total) + "점</b> (목표 " + comma(pf.pt) + "점)</span>";
    h += "<b>완작 구매</b><span>" + chipList(pf.buy) + "</span>";
    h += "<b>임시·교체</b><span>" + chipList(pf.temp) + "</span>";
    h += "<b>직작·교불</b><span>" + chipList(pf.craft) + "</span>";
    h += "<b>안 사는 것</b><span>" + chipList(pf.skip, "skip") + "</span>";
    h += "</div>";
    h += '<div class="c5r-note" style="margin:6px 0 0;line-height:1.7">· 🧤 <b>장갑</b>: ' + (pf.glove || "") + "<br>"
      + "· 보스 조합·컷은 <b>앱 추정치</b> → 실제는 게임에서" + "</div>";
    if (pf.slots && pf.slots.length) {
      var rows = "", i;
      for (i = 0; i < pf.slots.length; i++) {
        rows += "<tr><td class=\"s\">" + esc(pf.slots[i][0]) + "</td><td class=\"h\">" + pf.slots[i][1] + "</td><td>" + esc(pf.slots[i][2] || "") + "</td></tr>";
      }
      h += toggleDetails('<span class="c5r-acc-h"><b>🎯 최종 템 세팅</b>'
        + '<span class="tot c5r-tgl"></span></span>',
        '<table class="c5i-slots"><thead><tr><th>부위</th><th>최종 세팅 스펙</th><th>어떻게</th></tr></thead><tbody>'
        + rows + "</tbody></table>", false);
    }
    return h + "</div>";
  }

  /* ── 매주 목요일 초기화 루틴 ─────────────────────────────────────── */
  function routineHtml() {
    return '<div class="c5i-run">'
      + "<div><i>1</i><span><b>목요일 0시 초기화</b> — 주간 보스 · 코인 · 이벤트 주간 상한이 한꺼번에 열려요.</span></div>"
      + "<div><i>2</i><span><b>레벨 범위 몬스터 10,000마리</b> — 그날 한 번에(약 1시간). 이 한 번으로 <b>보약(스페셜 드링크) 재료 2,000마리 × 5회</b>(사냥으로만 획득)와 <b>교역 주화 · 보안관 뱃지 주간 상한</b>이 차요. 화이트 아르크스 출석(주 5회)은 접속만 하면 돼요.</span></div>"
      + "<div><i>3</i><span><b>같은 날 바로 수령·구매</b> — 주간 보상 확인 → 아래 🪙 코인샵 구매 → 강화권 · 주문서 · 큐브를 그날 바로 쓰기.</span></div>"
      + "<div><i>4</i><span><b>스노우 러시만 예외</b> — 주 3만 마리가 조건이라 1만 페이스로는 모자라요. 증기 엔진을 여는 주에만 3만 마리로 채우세요(보상 3배).</span></div>"
      + "</div>"
      + note("주 1만 마리면 <b>보약 · 화이트 아르크스 · 교역 주화 · 보안관 뱃지</b>는 매주 꽉 채워져요. 부족한 건 재화가 아니라 시간이에요.");
  }

  /* ── 목표 · 패스별 주차 추천 장비(강화 목표) ─────────────────────── */
  var ITEM_CUT = {
    emerald: {
      day1: "도전자 8부위 수령·장착까지만 — 다른 장비 구매는 목표 밖이에요. 아이템 버닝 1~3단계(18성·유니크)는 무료라 챙겨요.",
      w1: "<b>레전드리 보조무기 1개만</b> 구매 — 여명·아케인·칠흑은 사지 않아요.",
      w2: "17성권·유니크 잠재·큐브도 목표 밖 — 레벨만 올려요(260).",
      w34: "목표 밖 — 260을 찍었으면 여기서 마무리해요. 해방·무기 작업 없음."
    },
    diamond: {
      day1: "도전자 8부위 + 아이템 버닝 1~3단계 — 이번 주는 구매 없이 레벨만.",
      w1: "레전드리 보조 + <b>여명 4부위 완작 구매(직작 생략)</b> + 18성 아케인 장갑 1부위. 파풀마는 이벤트 직작.",
      w2: "여명 3부위 17성·유니크(+출석 1장 시점에 따라 4부위) + 파풀마(이벤트 유니크·17성). 미트라·칠흑은 목표 밖.",
      w34: "해방 없음 — 무기·보조는 최소 투자. 275까지 레벨업."
    },
    master: {
      day1: "도전자 8부위 — <b>아이템 버닝 10단계가 방어구 22성</b>이라 그것만으로 충분해요.",
      w1: "레전드리 보조 + 여명 4부위 <b>완작 구매</b>(직작은 대안). 18성 아케인 장갑은 <b>선택</b>(도전자 22성과 같은 부위).",
      w2: "여명 17성·유니크 + 파풀마 이벤트 직작 — 힐데 노멀 1인이 곳 아이템 버닝 10단계.",
      w34: "해방은 <b>선택</b> — 무기·보조는 최소. 280과 노멀 힐데 1인을 확인해요.",
      w58: "메멘토 18성권은 아케인 3부위용(선택) — 도전자 22성 유지가 기본이에요.",
      w913: "<b>노멀 힐데 1인</b> 격파로 70,000점을 확정해요."
    },
    gm281: {
      day1: "도전자 8부위 — 방어구 22성(아이템 버닝 10단계)이 최종이에요.",
      w1: "레전드리 보조 + 여명 4부위 <b>완작 구매</b>(직작은 대안).",
      w2: "여명 17~18성 · 유니크 + 파풀마 유지.",
      w34: "해방 <b>필수</b> — 무기 잠재는 최소로. 마깃안 구매는 <b>힐데 게이트(2/19~) 이후 · 9~13주차</b>.",
      w58: "메멘토 18성권은 아케인 3부위용(선택). 마깃안은 아직 — <b>힐데 게이트(2/19~) 드랍 확인 후</b>.",
      w913: "<b>마깃안(눈) 완작 구매</b>(힐데 드랍 확인 후) + 거공(선택) — 칠흑은 1~2개면 충분해요. 281 달성 + <b>하드 힐데 1인</b>으로 그랜드마스터 게이트를 통과해요."
    },
    gm285: {
      day1: "도전자 8부위 — 방어구 22성(버닝 10단계)이 최종이에요.",
      w1: "레전드리 보조 + 여명 4부위 <b>완작 구매</b>(직작은 대안).",
      w2: "여명 17~18성 · 유니크 + 파풀마 유지.",
      w34: "해방 필수 — 무기 잠재 최소. 280 아르테리아 심볼과 284 하이퍼 비약으로 285.",
      w58: "285 준비 — 마깃안은 아직. <b>힐데 게이트(2/19~) 드랍 확인 후</b> 구매해요. 무기 22성·에테르넬은 목표 밖.",
      w913: "마깃안 구매(힐데 드랍 확인 후) + 거공(선택) · 285 달성 + <b>하드 힐데 1인</b> — 카르시온 사냥으로 이어져요."
    },
    challenger: {
      day1: "도전자 8부위 — 회수 전까지만 쓰는 임시템이에요.",
      w1: "레전드리 보조 + <b>여명 가엔링·데브펜만</b> (트왈마·에스텔라는 루컨마·커포링으로 교체되니 사지 않음).",
      w2: "여명 2부위 17성 — <b>파풀마 직작 금지</b>(마깃안으로 갈 예정).",
      w34: "해방 <b>필수</b> — 무기 22성·레전 3줄.",
      w58: "22성 아케인 또는 에테르넬 2~3. 마깃안·거공은 <b>힐데 게이트(2/19~) 이후</b>.",
      w913: "마깃안·거공(힐데 드랍 확인 후) · 루컨마·커포링·몽벨·고근으로 얼굴·귀고리 교체 + <b>익스 힐데 1인</b> 격파."
    }
  };
  /* 지금 그리는 아이템 탭이 일반 월드인가 — 목표 컷 문구 등 하위 함수가 같이 본다 (v124) */
  var LAST_GW = "";
  function itemGoalCut(nodeKey, G) {
    /* 일반 월드 — 챌린저스 목표(티어·Lv.285)는 이 캐릭터에 없다 (P0 · 2026-12-17 v124) */
    if (LAST_GW) return "";
    var k = (G && G.key) || "gm285";
    /* 목표 키가 ITEM_CUT 에 없을 때 gm285 문구를 빌려 쓰지 않는다 (v138)
       · 전에는 목표를 아무리 바꿔도 이 칸은 «285+그마» 목표의 문구로 떨어졌어요.
       · 노드별 문구가 비어 있는 경우(그 STEP 에 그 목표 전용 문장이 없는 경우)는 종전처럼 그리지 않아요. */
    var tb = ITEM_CUT[k];
    if (!tb) {
      return '<div class="c5i-cut"><b>🎯 ' + esc(goalText(G)) + ' 목표</b> · 이 목표의 구매 순서·목표 밖 항목은 아래 <b>STEP 카드</b>를 그대로 따르세요.</div>';
    }
    var line = tb[nodeKey] || "";
    if (!line) return "";
    if (nodeKey === "w34") {
      /* 목표가 해방을 필요로 하지 않으면 "최단 1/1 해방" 배너를 달지 않는다(37차) */
      var mode = (G && G.prof && G.prof.libMode) || "need";
      if (mode === "off") {
        line = line + " <br><b>해방</b> · <b>목표 밖</b> — 무기·보조에 쓰지 않아요 (원하면 패스 기준 " + dateKoLabel(libEta(G.p)) + " 가능)";
      } else if (mode === "opt") {
        line = line + " <br><b>해방(선택)</b> · " + libTimingText(G.p);
      } else {
        /* 해방 시점 — ① 카드 기준(패스 ×3)과 ② 이 캐릭터 설정 패스를 같은 줄에서 비교 (v138)
           · 전에는 이 줄이 설정 패스만 적어 주차 카드의 «패스 ×3 기준 1/14» 와 날짜가 엇갈렸어요. */
        var d3 = null, dSet = null;
        try { d3 = libEtaPass3(); } catch (e3) { d3 = null; }
        try { dSet = libEta(G.p); } catch (e4) { dSet = null; }
        /* 이 카드(3~4주차) 안에 해방이 오는지 — «카드는 12/31~01/13인데 해방은 1/21» 같은
           날짜 엇갈림을 문서 한 줄에서 분명히 한다(v138) */
        var st34 = null;
        for (var si = 0; si < STEPS.length; si++) if (STEPS[si].key === "w34") { st34 = STEPS[si]; break; }
        var inStep = !!(st34 && d3 && d3 >= st34.from && d3 <= st34.to);
        line = line + " <br><b>해방 시점</b> — ① <b>패스 ×3</b>(주차 카드 기준) <b>" + (d3 ? dateKoLabel(d3) : "계산 불가") +
          "</b>" + (d3 ? (inStep ? " — 이 구간 안" : " — 이 구간(" + (st34 ? st34.period.split(" · ")[0] : "12/31~01/13") + ") 밖") : "") +
          " · ② <b>이 캐릭터 " + (libPassSet(G.p) ? "패스 ON ×3" : "패스 OFF ×1") + "</b> <b>" + (dSet ? dateKoLabel(dSet) : "계산 불가") + "</b>" +
          (libPassSet(G.p) ? "" : " (패스는 Lv.255+ 해방 진행 캐릭터만 구매)");
      }
    }
    return '<div class="c5i-cut"><b>🎯 ' + esc(goalText(G)) + ' 이번 주 강화 목표</b> · ' + line + "</div>";
  }
  function goalReachIdx(key) {
    if (key === "emerald") return 1;                 /* 1주차에 260 */
    if (key === "diamond") return 2;                 /* 2주차 여명 17성 + 검마 */
    return 5;                                         /* 마스터~챌린저: 힐데 게이트(2/19~) */
  }
  /* 이 목표에서 더 안 보는 구간(날짜) — 마감/리프 칸은 목표와 상관없이 항상 보인다 */
  function goalFoldFrom(key) {
    if (key === "emerald") return 2;                 /* w2(여명 17성)부터 접음 — 260 목표는 w1에서 도달 (v128) */
    if (key === "diamond") return 5;                 /* 힐데(2/19~)만 접음 */
    return -1;                                        /* 마스터 이상 — 끝까지 본다 */
  }

  /* ── 12/16(수) 23:59 마감 — 시즌 전 마지막 한 줄 ────────────────── */
  function d0Block(st) {
    var id = "a_g6_1", past = todayStr() > "2026-12-16", on = isCk(id);
    if (past) return "";   /* v252 — 지난 날짜(12/16) 시즌 전 안내 카드는 지나면 화면에서 지워요 */
    var d0phase = past ? "past" : (todayStr() === "2026-12-16" ? "now" : "soon");
    var title = past ? "시즌 전 · 12/16(수) 23:59 마감" : "시즌 전 · 오늘 23:59 마감";
    /* 지난 일정은 「오늘 23:59 / 오늘 마감」을 쓰지 않는다 — 12/17 이후에도 "오늘 마감"으로 보이던 버그 */
    var row = itemCkRow({
      id: id, lab: past ? "12/16 23:59" : "오늘 23:59",
      item: "윈터 카운트다운 <b>즉시 선물</b>",
      use: "상급 EXP 4,000 + <b>VIP 사우나 6장</b> · 성향 성장의 비약 · 200레벨 달성의 비약 10개",
      icon: "r:level_200_potion", src: "ev", srcName: past ? "12/16 마감" : "오늘 마감"
    }, st, d0phase);
    return '<details class="tlstep' + (past ? " done" : " now") + '"' + (past ? "" : " open") + ">"
      + '<summary><div class="tl-hd">'
      + '<span class="tl-ic">⏰</span>'
      + '<span class="tl-l"><span class="tl-l1"><b class="tl-t">' + title + "</b>"
      + (past ? '<span class="c5r-chip dim">마감</span>' : '<span class="pill lv">D-0</span>')
      + (past ? "" : (on ? "" : '<span class="nowtag">오늘</span>'))
      + "</span>"
      + '<span class="tl-h2">' + (LAST_GW
        ? "일반 월드(본섭) 캐릭터도 받는 즉시 선물"
        : "일반 월드(본섭)에서 받아서 챌섭 캐릭터에 쓸 수 있게 챙겨 두세요") + "</span></span>"
      + '<span class="tl-r"><span class="tl-arr" aria-hidden="true"></span></span>'
      + "</div></summary>"
      + '<div class="tlbody"><div class="tl-rail">' + row + "</div></div></details>";
  }

  /* ── STEP 카드 한 장 ────────────────────────────────────────────── */
  function itemStep(dat, idx, nowIdx, st, opt) {
    opt = opt || {};
    var id = "i_step" + (idx + 1), ss = stepState(dat), past = ss.k === "past";
    /* v136 — 날짜 구간이 겹치는 단계(Day 1 ⊂ 1주차)가 둘 다 «지금»으로 뜨면 어느 칸을 먼저 볼지 모러요.
       「지금」은 stepNowIdx 가 고른 한 단계에만 달고, 같은 기간에 걸친 다른 단계는 «이번 주» 로 표시한다 */
    var isNow = (idx === nowIdx) && ss.k === "now";
    /* 일반 월드 — 챌린저스 전용 줄(코인·티어·패스)과 Day 1 도전자 체크를 그리지 않는다 (v125) */
    var gw = !!st.gw, gwDay1 = gw && dat.key === "day1";
    var open = (idx === nowIdx) && st.ch && ss.k !== "past";   /* 시작 전이면 «다음 단계» 한 장만 펼린다 · 미조회·지난 단계는 접힘 */
    var G = goalCtx();
    /* v137 — 택1 묶음이 있는 단계는 머리에 «택1 N묶음 · M줄 = 1칸» 칩을 달아 분모 기준을 밝힌다
       (여명 완작/직작 두 줄이 분모에서 1칸이라는 것을 화면 어디에도 적지 않아 불명확했다 — QA P1) */
    var pickIds = {}, pickN = 0, pickRowsN = 0, pi0;
    for (pi0 = 0; pi0 < dat.rows.length; pi0++) {
      var pr0 = dat.rows[pi0];
      if (!pr0 || !pr0.pick) continue;
      pickRowsN++;
      if (!pickIds[pr0.pick]) { pickIds[pr0.pick] = 1; pickN++; }
    }
    var rows = "", tot = 0, don = 0, i, r, outRows = "", outN = 0, gwRows = "", gwN = 0;
    /* 택1 묶음(여명 직작/완작)은 **묶음 전체를 1칸**으로 센다 — 두 줄을 둘 다 세면
       분모가 부풀고 "구간 완료"가 양쪽을 다 체크해 같은 부위를 두 번 산 것처럼 보였다 (v123) */
    var seenPick = {};
    function pickDoneFix(pid) {
      for (var qi = 0; qi < dat.rows.length; qi++) {
        var qr = dat.rows[qi];
        if (!qr || qr.pick !== pid || !qr.id) continue;
        if (isCk(qr.id) || autoDone(qr.auto, st) || past) return true;
      }
      return false;
    }
    rows += itemGoalCut(dat.key, G);
    if (gwDay1) {
      /* v173 — 일반 월드 Day 1 안내를 짧게 */
      rows += itemTrow({ t: "🌐 일반 월드 — 12/17(목)은 <b>레벨 올리기부터</b>",
        m: "200 전은 사냥·테마던전·일일 콘텐츠, 200부터는 아래 사냥터·심볼 순서로 가요. <b>워밍업 챌린지</b>는 12/17 점검 후 생성한 캐릭터면 일반 월드에서도 이벤트 목록에서 참여할 수 있어요.", cls: "hot" }, past);
    } else {
    for (i = 0; i < dat.rows.length; i++) {
      r = dat.rows[i];
      if (!r.id) {
        /* 일반 월드 — 코인샵·티어 보상·서플라이 등 챌섭 전용 안내 문장은 해당 없음 (v125·v126) */
        if (gw && gwTextOff(r)) continue;
        rows += itemTrow(r, past); continue;
      }
      /* 목표 밖(out) 줄은 본문에서 빼고 아래 접이식으로 내린다 — 상위 부위와 충돌하는 하위 직작 */
      if (goalTag(r.id) === "out") { outRows += itemCkRow(r, st, ss.k); outN++; continue; }
      /* 일반 월드 — 코인샵·티어 보상·패스 보상 등 챌섭 전용 줄은 본문에서 빼고 «해당 없음» 접이식으로 내린다 */
      if (gw && gwRowOff(r)) { gwRows += itemCkRow(r, st, ss.k); gwN++; continue; }
      var rOpt = (goalTag(r.id) === "opt");
      if (r.pick) {
        if (!seenPick[r.pick]) { seenPick[r.pick] = 1; tot++; if (pickDoneFix(r.pick)) don++; }
        rows += itemCkRow(r, st, ss.k);
        continue;
      }
      if (rOpt || r.no || ((r.dep === "dawn-craft") && isCk("a_buy_dawn_done"))) { rows += itemCkRow(r, st, ss.k); continue; }   /* 선택·구매금지·갈래 생략 줄은 체크 집계에서 제외 */
      tot++;
      if (isCk(r.id) || autoDone(r.auto, st) || past) don++;
      rows += itemCkRow(r, st, ss.k);
    }
    }
    if (outN) {
      rows += '<details class="c5i-skip"><summary>🚫 이 목표에서는 사지 않는 줄 <span class="c5r-chip dim">' + outN
        + "</span><span style=\"font-size:9.5px;color:#6b7385\">목표를 올리면 본문에 나타나요 · 눌러서 펼치기</span></summary>"
        + outRows + "</details>";
    }
    /* v173 — 일반 월드: 챌린저스 전용(코인샵·티어·패스 보상) 줄은 접이식으로도 그리지 않고 숨겨요
       (gwRows · gwN 은 계산만 하고 화면에 넣지 않음) */
    if (dat.key === "day1" && !gw) {
      rows += '<div style="margin:11px 0 3px;padding-top:10px;border-top:1px solid rgba(239,68,68,.18);font-size:11px;font-weight:800;color:#ffd7d7">🔁 매주 목요일 초기화 루틴</div>' + routineHtml();
      rows += '<div style="margin-top:9px">'
        + toggleDetails('<span class="c5r-acc-h"><b>🪙 이번 주 코인샵 · 메소 사용처</b>'
          + '<span class="tot c5r-tgl"></span></span>', shopHtml(ss.k, st), false)
        + "</div>";
    }
    var tag = "";
    if (isNow) tag = '<span class="nowtag">지금</span>';
    else if (ss.k === "now") tag = '<span class="c5r-chip ok">이번 주</span>';   /* v136 — 같은 기간에 겹친 단계 */
    else if (ss.k === "soon" && idx === nowIdx) tag = '<span class="c5r-chip wait">' + esc(ddayLabel("soon", ss.n)) + "</span>";
    else if (past) tag = '<span class="c5r-chip dim">마감</span>';
    if (opt.reach) tag += '<span class="c5r-chip must">🎯 목표 도달 시점</span>';
    /* 구간 완료 체크와 하위 분수는 **같은 값**으로 보여야 한다 (P1 · 2026-12-17 v124 · v126)
       · 전에는 하위가 전부 끝난 구간도 체크가 안 되어 있어 "6/6인데 미완료"로 보였고,
         어느 한 곳을 건드리면 syncCounters 가 그때서야 체크를 저장해 숫자가 늘었다
       · v126: 저장된 「이 구간 완료」(i_stepN) 체크가 남아 있어도 하위가 덜 찼으면 체크로 그리지 않는다
         — «구간 완료 체크인데 하위 0/4» 처럼 체크와 분수가 어깋나는 사례를 없앤다
         (구간 완료를 누르면 onDocChange 가 하위를 함께 채우므로 allDone 이 되어 그대로 체크돼요) */
    var allDone = (tot > 0 && don >= tot);
    var stepOn = !!(allDone && ss.k !== "soon");
    var gwHead = gw ? GW_STEP_HEAD[dat.key] : null;
    /* v134 — 일반 월드 «3~4주차 = 제네시스 해방»은 패스 ×3 기준일 때만 참이어요.
       패스 OFF(×1)면 이 구간에 해방이 오지 않으므로 제목에서 해방을 빼고 일정(②)으로 넘긴다 (주차 카드와 같은 기준) */
    if (gwHead && dat.key === "w34") {
      var pOn34 = libPassSet(null);
      gwHead = {
        title: pOn34 ? "3~4주차 · 제네시스 해방 & 무기 집중" : "3~4주차 · 잠재·큐브 마무리 · 해방은 뒤",
        sub: pOn34 ? gwHead.sub
          : "유니크 에디셔널 잠재 주문서 · 블랙 큐브 · 화이트 에디셔널 · 심연의 환생의 불꽃 · 해방은 흔적 1배 일정(②)"
      };
    }
    var headTitle = gwDay1 ? "Day 1 · 12/17(목) — 일반 월드 시작(레벨·장비 기준)" : (gwHead ? gwHead.title : dat.title);
    var headSub = gwDay1 ? "일반 월드 — 레벨·장비 기준"
      : (gwHead ? gwHead.sub : (dat.period + " · " + dat.sub));
    return '<details id="i_step' + (idx + 1) + '" class="tlstep' + (isNow ? " now" : "") + ((past || stepOn) ? " done" : "") + '"' + (open ? " open" : "") + ">"
      + '<summary><div class="tl-hd">'
      + '<span class="tl-ic">' + dat.icon + "</span>"
      + '<span class="tl-l"><span class="tl-l1">'
      + '<b class="tl-t">' + headTitle + "</b>"
      + '<span class="pill lv">일정 STEP ' + (idx + 1) + "</span>"
      + tag
      /* 레벨 게이트 칩 — 이 구간이 몇 레벨부터인지·지금 레벨로 가능한지 (v138) */
      + stepGateChip(dat.key, st)
      + "</span>"
      + '<span class="tl-h2">' + headSub
      + (tot ? '<em class="c5i-n"><b>' + don + "</b>/" + tot + "</em>" : "")
      + (pickN ? '<span class="c5r-chip dim" style="margin-left:4px" title="택1 묶음은 둘 중 하나만 — 체크 집계에서 두 줄이 아니라 1칸으로 세요">택1 ' + pickN + '묶음 · ' + pickRowsN + '줄 = 1칸</span>' : "")
      + "</span>"
      + "</span>"
      + '<span class="tl-r">'
      /* 일반 월드 Day 1 — 챌린저스 숙제가 없는 날이라 「이 구간 완료」 체크도 두지 않는다 */
      + (gwDay1 ? ""
        : '<span class="tl-ck" onclick="event.stopPropagation()">'
          + '<input class="chk" type="checkbox" id="ck_' + esc(id) + '" data-ck="' + esc(id) + '" data-c5r-skip="1"' + (stepOn ? " checked" : "")
          + (ss.k === "soon" ? " disabled" : "")
          + ' aria-label="이 구간 완료"'
          + " onchange=\"var b=this.closest('.tlstep');if(b)b.classList.toggle('done',this.checked)\">"
          + '<label class="tl-cklab" for="ck_' + esc(id) + '">' + (ss.k === "soon" ? "예정 구간" : "이 구간 완료") + "</label>"
          + "</span>")
      + '<span class="tl-arr" aria-hidden="true"></span>'
      + "</span></div></summary>"
      + '<div class="tlbody"><div class="tl-rail">' + rows + "</div></div></details>";
  }

  function timelineHtml(ctx, st) {
    var now = stepNowIdx(), h = d0Block(st), i;
    var G = goalCtx();
    /* 일반 월드 — 챌린저스 목표가 없으므로 목표 도달 칩·목표 구간 접힘을 쓰지 않는다 (v128)
       · v136: 이 접힘은 «체크 집계»가 아니라 «이 목표에서 살 것인가» 기준이다 — 목표 레벨을 넘겼더라도
         목표를 그대로 두면 접힘을 유지한다(v128 사양). 목표를 바꾸면 그 목표 기준으로 다시 접힌다 */
    var reach = st.gw ? -1 : goalReachIdx(G.key), foldFrom = st.gw ? -1 : goalFoldFrom(G.key);
    h += '<div class="c5i-wk">';
    for (i = 0; i < STEPS.length; i++) {
      /* 일반 월드 — «종료 리프 3/18 점검 후~3/31» 칩은 챌린저스 일정이라 보상 정리로 바꿔 보여 준다 */
      var chipLbl = (st.gw && STEPS[i].key === "wri") ? "보상 정리 3/18~3/31" : STEPS[i].days;
      h += '<button type="button" class="c5i-wkb' + (i === now ? ' on' : '') + '" data-c5i-step="' + (i + 1) + '"'
        + ' aria-label="일정 STEP ' + (i + 1) + ' · ' + esc(chipLbl) + '로 이동"'
        + ' onclick="var d=document.getElementById(\'i_step' + (i + 1) + '\');if(d){d.open=true;d.scrollIntoView({block:\'start\',behavior:\'smooth\'});}return false;">'
        + esc(chipLbl) + "</button>";
    }
    h += "</div>";
    var over = [];
    for (i = 0; i < STEPS.length; i++) {
      var reachHere = (i === reach);
      var html = itemStep(STEPS[i], i, now, st, { reach: reachHere });
      if (foldFrom >= 0 && i >= foldFrom && STEPS[i].key !== "wri") over.push(html); else h += html;
    }
    if (over.length) {
      h += '<details class="tlstep" style="opacity:.78">'
        + '<summary><div class="tl-hd"><span class="tl-ic">🚫</span><span class="tl-l"><span class="tl-l1">'
        + '<b class="tl-t">이 목표에서는 보지 않는 구간 — 지금 목표: ' + esc(goalText(G)) + "</b>"
        + '<span class="pill lv">접힘</span></span>'
        + '<span class="tl-h2">목표를 높이면 이 구간까지 안내해요 · 눌러서 펼치기</span></span>'
        + '<span class="tl-r"><span class="tl-arr" aria-hidden="true"></span></span></div></summary>'
        + '<div class="tlbody"><div class="tl-rail">' + over.join("") + "</div></div></details>";
    }
    return h;
  }


  /* ── 필수 구매 — 그룹마다 접이식(기본 닫힘, 공통 꺽쇠) ──────────── */
  function shopHtml(phase, ist) {
    var h = "", i, j, g, r, on, rows, cnt, don;
    var gw = !!(ist && ist.gw);   /* 일반 월드 캐릭터 — 챌린저스 코인샵은 해당 없음 */
    var waitLbl = phase === "past" ? "마감" : (phase === "soon" ? "예정" : "진행 중");
    var CM = coinMax();
    if (gw) {
      /* 일반 월드 — 코인샵 구매 체크를 끄고 수치를 보여 주지 않는다 (P1 · 2026-12-17 v123)
         · 전에는 일반 월드 캐릭터에도 챌린저스 코인샵 체크·합계가 그대로 떠서
           보지도 못하는 상점을 구매 목록처럼 보여 줬다 */
      return warn("🌐 <b>" + esc(String((ist && ist.world) || "일반 월드")) + " 캐릭터</b> — 아래 챌린저스 코인샵(교역 주화·보안관 뱃지·상급 코인)은 <b>이 캐릭터에 해당되지 않아요</b>. "
        + "구매 체크·합계는 잠갔어요. 일반 월드에서는 같은 장비를 <b>옥션·직접 파밍</b>으로 맞추세요.");
    }
    /* 코인 총량 — 추천·계산기와 같은 숫자·같은 문장으로 맨 위에 한 번 적는다
       (일반 코인 획득 81,100 = 레벨+보스 46,200 + 주간·시즌 미션 최대 34,900) */
    h += note("💰 <b>코인 총량(앱 계산 기준)</b> — Lv." + CM.level + " 루트 일반 코인 <b>획득 " + comma(CM.all) + "</b>"
      + " = 레벨+보스 <b>" + comma(CM.coin) + "</b> + 주간·시즌 미션 최대 <b>" + comma(CM.missionCoin) + "</b>"
      + " · 상급 코인 <b>획득 " + comma(CM.advanced) + "개</b>(시즌 상한 " + comma(CM.advMax) + "은 전 보스 이론값)"
      + " · 교역 주화 주 5,000(8주 40,000) · 보안관 뱃지는 등급별 별도 적립<br>"
      + "· 교역/보안관/일반 코인은 서로 다른 재화라 상급 코인 합계에는 섞지 않았어요.");
    /* 그룹별 합계 · 상한 대비 문구 */
    function totalLine(grp) {
      var tot = shopGroupTotal(grp), blank = 0, pick = shopGroupPickN(grp), q;
      for (q = 0; q < grp.rows.length; q++) if (!String(grp.rows[q].price || "").trim()) blank++;
      var u = grp.unit || "코인";
      var G = goalCtx(), gkey = (G && G.key) || "gm285";
      var excl = [];
      if (pick) excl.push("택1 " + pick + "줄");
      if (blank) excl.push("가격 미공개 " + blank + "줄");
      if (!tot) return excl.length ? note("💰 이 그룹은 <b>" + excl.join(" · ") + "</b>이라 합계를 내지 않았어요.") : "";
      var line = "💰 이 그룹 <b>1회분 합계 = " + comma(tot) + " " + u + "</b>"
        + (excl.length ? " (" + excl.join(" · ") + " 제외)" : "")
        + " · <b>합계 기준</b>은 목록에 적힌 <b>개당 가격 × 수량</b>을 한 번씩 사는 금액이고, <b>시즌 내내 반복 구매하는 총액이 아니에요</b>.";
      if (grp.key === "normal" && CM.coin) {
        line += " — Lv." + CM.level + " 루트 <b>일반 코인 획득 " + comma(CM.all) + "</b>(레벨+보스 " + comma(CM.coin) + " + 주간·시즌 미션 최대 " + comma(CM.missionCoin) + ")의 약 " + Math.round(tot / CM.all * 100) + "%이에요.";
        if (tot > CM.all) {
          line += "<br>⚠️ <b>일반 코인 부족</b> — 이 목록을 전부 사려면 " + comma(tot - CM.all) + "코인이 모자라요. 위 <b>사지 말 것</b>·대량 구매 금지 줄을 먼저 덜어내세요.";
        } else if (gkey === "emerald" || gkey === "sapphire" || gkey === "diamond") {
          line += "<br>⚠️ <b>일반 코인 배분 경고</b> — 목표가 " + (gkey === "emerald" ? "에메랄드" : (gkey === "sapphire" ? "사파이어" : "다이아몬드")) + "면 이 루트로 버는 일반 코인(" + comma(CM.all) + ")이 시즌 후반 루트보다 적어, 이 합계를 다 쓰지 못할 수 있으니 17성권·조각 같은 큰 줄부터 확인하세요.";
        }
      } else if (grp.key === "advanced" && CM.advanced) {
        var advRest = CM.advanced - 170;
        line += " — 우선순위 <b>1~4위 합계 170개</b>(시즌 전체 1회분 · 교역/보안관/일반 코인 제외). Lv." + CM.level + " 루트 <b>상급 코인 획득 " + comma(CM.advanced) + "개</b> 중 170개를 쓰면 <b>" +
          (advRest >= 0 ? comma(advRest) + "개가 남아요" : comma(-advRest) + "개 모자라요") + "</b>." +
          (advRest >= 300 ? " 남는 300개로 심연의 환생의 불꽃 300개까지 딱 맞아요." : (advRest > 0 ? " 남는 " + comma(advRest) + "개로 심연의 불꽃 " + Math.min(300, advRest) + "개까지." : "")) +
          " 시즌 상한 <b>" + comma(CM.advMax) + "개</b>는 전 보스 미션(익스트림 포함)을 다 잡았을 때의 이론값이고, 챌린저 루트가 <b>460개</b>예요.";
        if (gkey === "emerald") {
          line += "<br>※ <b>에메랄드 루트에서는 상급 코인 0이라 이 계획을 쓸 수 없어요</b> — 상급 코인은 검은 마법사·세렌 이상 보스 미션에서 쌓이에요.";
        }
      } else if (grp.key === "advanced") {
        line += " — <b>상급 코인 획득 0개</b>라 이 그룹은 사지 않아요." +
          (gkey === "emerald" ? "<br>※ <b>에메랄드 루트에서는 상급 코인 0이라 이 계획을 쓸 수 없어요</b> — 상급 코인은 검은 마법사·세렌 이상 보스 미션에서 쌓아요." : "");
      } else {
        line += " — <b>주간 상한은 매주 목요일 0시에 다시 차오르니</b>, 한 주에 전부 살 필요는 없어요.";
      }
      return note(line);
    }
    for (i = 0; i < SHOP.length; i++) {
      g = SHOP[i]; rows = ""; cnt = 0; don = 0;
      for (j = 0; j < g.rows.length; j++) {
        r = g.rows[j]; on = isCk(r.id); if (phase !== "past") { cnt++; if (on) don++; }
        rows += checkRow(r.id,
          '<div class="c5r-t"><label for="c5rck_' + r.id + '">' + r.name + "</label>"
          + (r.price ? '<span class="c5r-price mono">' + shopPriceText(r, g) + "</span>" : "") + "</div>"
          + (r.use ? '<div class="c5r-u"><b>→</b> ' + r.use + "</div>" : ""),
          badge(on, waitLbl), { icon: ic(r.icon), past: phase === "past", disabled: gw });
      }
      h += toggleDetails(
        '<span class="c5r-acc-h"><b>' + g.icon + " " + g.title + "</b>"
        + '<i class="mono">' + don + "/" + cnt + "</i>"
        + (shopGroupTotal(g) ? '<span class="c5r-price mono" style="margin-left:6px">합계 ' + comma(shopGroupTotal(g)) + "</span>" : "")
        + '<span class="tot c5r-tgl"></span></span>',
        rows + (g.note ? note(g.note) : "") + totalLine(g), false);
    }
    h += warn("⛔ <b>사지 말 것</b> — 페어리 하트 · 플라즈마 모듈(티어 보상 중복) · 브론즈 에디 큐브 대량 · 메멘토(미트라 확보 전)");
    h += note("· 상급 코인: <b>블랙 → 화이트 → 솔 에르다 → 조각 170개분</b> 먼저<br>"
      + "· 불꽃·사우나: 남는 코인으로 (사우나는 282·284까지 보류)<br>"
      + "· 160제 17성권·브론즈 에디 큐브·메멘토 = <b>리프불가</b>");
    return h;
  }

  /* ── 목표 도달 순서·원칙 (#P0 육성·아이템 추천 전략) ──────────────────
     · 순서: 보조무기 → 여명 4부위 → (힐데 드랍 확인 후) 마깃안
     · 블랙 보조 상자(노작 · 기본 장착용) · 여명 완작 구매(기본) / 직작 택일
     · 상급 코인: 블랙·화이트·솔 에르다·조각 170개 먼저 · 레벨 285가 장비 투자보다 먼저
     · v137 — 일반 월드 구매 순서는 «보조 → 여명 4부위»까지어요. 칠흑(마깃안·루컨마·커포링·거공)은
       이 탭이 챌린저스 전용으로 분류한 항목이라 아래 구매 순서·체크에 넣지 않는다(P0 모순 제거). */
  function itemStrategyHtml(G, gw) {
    /* 일반 월드 — 챌린저스 목표(Lv.260·285 등)를 전제한 «목표 레벨 먼저» 문구를 쓰지 않는다 (v128) */
    if (gw) {
      return '<div class="c5i-guide"><div class="gh"><span class="gt">🧭 순서·원칙</span><span class="gs">레벨이 먼저 · 장비는 그다음</span></div>'
        + '<div class="c5r-note" style="margin:2px 0 0;line-height:1.8">'
        + '· <b>레벨 먼저</b> — 사냥터·심볼은 위 레벨 구간과 일일 퀘스트 기준<br>'
        + '· <b>보조 → 여명 4부위</b> — 옥션 시세를 보고 부위별로 하나씩<br>'
        + '· <b>여명 완작 구매 ↔ 직작 중 하나만</b> — 같은 부위를 두 번 사지 않아요<br>'
        + '· <b>옥션·직접 파밍</b> 기준 — 위 <b>💹 실시간 시세 기준 스펙업 추천</b>에서 억당 효율순으로 봐요'
        + '</div><div class="gfoot">장비 값·컷은 앱 추정치 · 실제는 게임·옥션에서 확인</div></div>';
    }
    var lv = (G && G.goal && G.goal.lv) || 285;
    return '<div class="c5i-guide"><div class="gh"><span class="gt">🧭 순서·원칙</span><span class="gs">레벨이 먼저 · 장비는 그다음</span></div>'
      + '<div class="c5r-note" style="margin:2px 0 0;line-height:1.8">'
      + '· <b>Lv.' + lv + ' 먼저</b> — 무기 22성·에테르넬·칠흑은 목표 레벨 이후<br>'
      + '· <b>보조 → 여명 4부위 → 마깃안</b> (마깃안은 힐데 드랍 확인 후)<br>'
      + '· <b>블랙 보조 상자 = 노작 · 기본 장착용</b> / 레전·유니크는 따로 구매·직작<br>'
      + '· <b>여명 완작 구매(직작 생략) ↔ 직작 중 하나만</b> — 완작이 싸면 완작, 시세가 역전되면 직작(같은 부위 두 번 금지)'
      /* 상급 코인은 챌린저스 코인샵 재화 — 일반 월드에는 없다 (v125) */
      + (gw ? '' : '<br>· <b>상급 코인: 블랙 → 화이트 → 솔 에르다 → 조각 170개분</b> → 불꽃·사우나는 남는 코인')
      + '</div><div class="gfoot">장비 값·컷은 앱 추정치 · 실제는 게임·옥션에서 확인</div></div>';
  }

  function renderItem(ctx) {
    ensureCss();
    ensureItemCss();
    var st = itemState(ctx), now = stepNowIdx(), h = "";
    /* 일반 월드 캐릭터 — 챌린저스 전용 아이템 루트를 그대로 쓰지 않게 탭 맨 위에 안내를 붙인다 */
    var dW = charData(ctx), wW = dW ? String(dW.world || "") : "";
    var gw = !!gwNameOf(ctx);
    if (gw) {
      /* v173 — 일반 월드: 챌섭 전용 항목 안내를 길게 늘어놓지 않고 짧은 일반 월드 안내만 */
      h += '<div class="c5r-warn" style="border-color:rgba(96,165,250,.45);background:rgba(96,165,250,.08);color:#dbeafe;margin-bottom:10px">'
        + '🌐 <b>' + esc(wW) + '</b> 캐릭터 — <b>일반 월드</b> 기준이에요. '
        + '<b>💹 실시간 시세 기준 스펙업 추천</b>과 <b>레벨·장비 구간</b>을 그대로 보여 줘요.</div>';
    }
    /* 일반 월드 여부를 단계·코인샵 렌더까지 넘긴다 — 코인샵 구매 체크·합계를 잠그기 위해 */
    st.gw = gw; st.world = wW;
    LAST_GW = gw ? wW : "";
    /* 0) 실시간 시세 연동 스펙업 효율 (#calc-price) — 아이템 탭 최상단 */
    /* v137 — 제목은 실제로 이 자리에서 보이는 값의 기준만 적어요.
       · «구매 순서 → 억당 효율»은 시세를 불러오기 전에는 숫자가 없어 제목만 앞서 나갔다(QA P1)
       · 행별 라벨(노작 + 강화·잠재 기댓값 / 완작 실거래 표본 / 시세표 밖)과 같은 기준을 제목에도 쓴다 */
    h += '<section class="c5r-sec" data-c5r-price="1" style="margin-bottom:12px">'
      + secHead("💹", "실시간 시세 기준 스펙업 추천", gw ? "실거래 시세표 · 노작(클린) 기준" : "실거래 시세표 · 노작(클린) + 완작 표본")
      + '<div class="c5r-card pad">'
      + (gw ? '<div class="c5r-note" style="margin:0 0 9px;line-height:1.7">🌐 <b>일반 월드 — 옥션 시세 기준 추천</b>: <b>이 캐릭터의 실제 착용 장비</b>와 <b>옥션 시세</b>를 비교해 <b>칠흑·여명·에테르넬·아케인·시드링</b>까지 스펙이 오르는 순서로 골라요.</div>' : '')
      + '<div id="calc-price" data-price-mount="1" style="margin:0;padding:0;border:0;background:transparent">'
      + '<b>💹 스펙업 효율 · 실시간 시세</b>'
      + '<span class="hint">시세 모듈을 불러오면 여기에 붙어요 — 새로고침하면 이어서 떠요.</span>'
      + '</div></div></section>';
    /* v174 — 스펙 효율(주요 8 · 세부 13) — 추천받기(시세 스냅샷) 바로 아래 · 일반·챌섭 공통 */
    /* v176 — 사용자 지시(IMG_4845 «블럭들 높이좀줄여» «주요스펙효율저부분도» «너무커다»):
       카드·토글·주요 스펙 효율 8개 타일을 슬림하게 압축 */
    h += '<section class="c5r-sec" data-c5r-speceff="1">'
      + secHead("📐", "스펙 효율", "주요 8 · 세부 13 · 내 환산 기준")
      + '<div class="c5r-card pad" style="padding:7px 7px 0">'
      + '<div id="calc-speceff" data-calc="speceff" data-speceff-mount="1">'
      + '<b>📐 스펙 효율</b><span class="hint">환산 엔진을 불러오면 여기에 붙어요 — 새로고침하면 이어서 떠요.</span>'
      + '</div></div></section>';
    var G = goalCtx();
    /* v254 — 아이템 탭 상단 요약·안내 블록 전부 제거(사용자 지시 «이거도 블럭다없애»):
       · 인트로(12/17 Day 1부터 … · 📌 기준) · 🎯 목표/패스 요약 박스(c5i-basis) · 💳 패스·리워드 요약 · 🧭 순서·원칙 · 🎯 285+그마 최소 비용 세팅
       · 아래 «일자별 아이템 루트» STEP 아코디언·체크는 그대로 유지 */
    if (!gw) {
    /* v242 — 하드 힐데 배율 100% 이상이면 «일자별 아이템 루트» 섹션을 숨겨요 (아래 데이터·함수는 그대로 둬요) */
    if (!hardHildeCutDone()) {
    h += '<section class="c5r-sec"><div class="c5r-hd"><span class="ic">🎯</span><h2>일자별 아이템 루트</h2>'
      + '<span class="sub">' + (gw ? "12/17(목) Day 1 → 3/31(수) · 일반 월드 레벨·장비 기준"
        : "12/17(목) Day 1 → 2027-03-18(목) 점검 전 육성 → 종료 리프 3/18 점검 후 시작 ~ 3/31(수) 23:59") + '</span></div>'
      + '<div class="c5r-card pad">'
      + '<div class="c5r-steps c5i-tl">' + timelineHtml(ctx, st) + "</div>"
      + note("· 배지 = <b>획득처</b> · <b>→</b> 뒤 = 쓰는 곳 · 지난 날짜·자동 확인분은 흐림·취소선<br>"
        + "· <b>여명 완작/직작은 택1</b> — 두 줄이지만 집계는 <b>1칸</b>(「기본/선택」만 할 일)<br>"
        + "· 이 탭 <b>일정 STEP 1~7</b> / 육성 <b>레벨 STEP 1~7</b>")
      + note(gw ? "<b>🌐 일반 월드</b> — 아래 일정은 레벨·장비·사냥터 참고용이에요"
        : "<b>🎯 " + esc(goalText(G)) + "</b> 기준 — <b>목표 필수</b>는 그대로 · <b>목표 밖</b>은 목표 올릴 때만<br>"
        + "각 칸 머리의 <b>🎯 이번 주 강화 목표</b>가 그 주 장비 기준이에요")
      + (gw ? "" : note("<b>1.2.422 본섭</b> — 메이린(노멀) <b>Lv.235</b> · HP -92.4% · 데스 5→10 · <b>챌린저스 Lv.260+ 미션 진행 캐릭터만</b>"
        + '<details class="c5more"><summary><span>1.2.422 변경 자세히 보기</span></summary><div class="c5more-b">· 입장은 챌린저스 월드 Lv.260+ · 챌린저스 월드 미션 또는 아이템 버닝 PLUS의 메이린 처치 미션 진행 중(미완료) 캐릭터만 (일반 월드 캐릭터는 입장 불가)<br>· 해방 미션 장비 착용 제한 삭제 · 아르크스·오디움·도원경 <b>일퀘 심볼 30개</b></div></details>'))
      + "</div></section>";
    }
    }   /* if (!gw) */
    /* v256 — 사용자 지시: 이벤트 · 공지 / 모바일 바로가기 섹션 제거 */
    return '<div class="c5r" data-c5r-tab="item">' + h + "</div>";
  }

  /* ═══════════════════════════════════════════════════════════════════
   * 10. 계산기 마운트 · 다시 그리기
   * ═══════════════════════════════════════════════════════════════════ */
  var LAST_CTX = null;
  /* 내가 그린 계산기 자리에 엔진이 아직 안 붙었으면 한 번 붙여 달라고 예약한다
     (이미 그려져 있으면 아무 것도 안 함 — index.html 의 mountCalcs 와 중복 호출 방지) */
  function scheduleMount(ctx) {
    if (!DOC) return;
    setTimeout(function () {
      var list = [], need = false, i;
      try { list = DOC.querySelectorAll("[data-calc]") || []; } catch (e) { list = []; }
      for (i = 0; i < list.length; i++) {
        var el = list[i];
        if (el && el.querySelector && !el.querySelector(".c5c")) { need = true; break; }
      }
      if (need) mountCalcs(ctx || LAST_CTX);
    }, 0);
  }
  function calcApi(ctx) {
    return {
      root: DOC,
      assetBase: A,
      data: function () { return charData(ctx); },
      scheduler: function () { return sched(ctx); },
      liberation: function () { return libState(ctx); },
      fmt: function (n) { return comma(n); },
      comma: comma,
      /* 계산기에서 빠른 설정을 누르면 현황판 숫자만 다시 그린다 —
         계산기 박스(#calc-cw)를 갈아엎으면 방금 그린 계산기가 사라지므로 건드리지 않는다 */
      rerender: function () { repaintBoard(ctx); },
      refresh: function () { repaintBoard(ctx); }
    };
  }
  function mountCalcs(ctx) {
    ctx = ctx || LAST_CTX;
    var C = CALC();
    if (!C || !DOC) return 0;
    var n = 0;
    if (typeof C.mount === "function") { try { n = C.mount(calcApi(ctx)) || 0; } catch (e) { n = 0; } }
    /* 38차 — 트랙 A 실시간 시세·스펙업 효율 위젯(#calc-price)이 있으면 호출 */
    try {
      if (typeof C.mountPrice === "function") {
        var pel = DOC.getElementById ? DOC.getElementById("calc-price") : null;
        /* C.mount 가 이미 [data-calc="price"]/#calc-price 를 칠했으면 또 부르지 않는다 */
        var already = false;
        try { already = !!(pel && pel.querySelector && pel.querySelector(".c5p, .c5c")); } catch (e3) {}
        if (pel && !already) C.mountPrice(pel, calcApi(ctx));
      }
    } catch (e2) {}
    return n;
  }
  function repaintBoard(ctx) {
    if (!DOC) return;
    var box = DOC.querySelector('[data-c5r-board="1"]');
    if (!box) return;
    var card = box.querySelector(".c5r-card");
    if (card) card.innerHTML = boardBody(ctx || LAST_CTX);
  }
  function repaintOwn(ctx) {
    if (!DOC) return;
    var map = { boss: renderBoss, tier: renderTier, item: renderItem };
    for (var k in map) {
      var el = DOC.querySelector('[data-c5r-tab="' + k + '"]');
      if (!el || !el.parentNode) continue;
      var tmp = DOC.createElement("div");
      tmp.innerHTML = map[k](ctx || LAST_CTX);
      var fresh = tmp.firstChild;
      if (fresh && fresh.nodeType === 1) {
        el.parentNode.replaceChild(fresh, el);
        /* v254 — 다시 그린 탭에도 «긴 설명 접기» 아코디언을 다시 적용 */
        try { if (typeof window !== "undefined" && window.c5FoldLongNotes) window.c5FoldLongNotes(fresh); } catch (eF) {}
      }
    }
    mountCalcs(ctx);
  }

  /* ═══════════════════════════════════════════════════════════════════
   * 11. 이벤트 — 체크 저장(index.html 과 같은 키) · 숫자 다시 세기
   * ═══════════════════════════════════════════════════════════════════ */
  function syncRow(input) {
    var row = input;
    while (row && row !== DOC) {
      if (row.getAttribute && row.getAttribute("data-c5r-row")) break;
      row = row.parentNode;
    }
    if (!row || row === DOC) return;
    var on = !!input.checked;
    if (row.className) row.className = row.className.replace(/\s*is-done/g, "") + (on ? " is-done" : "");
    var bd = row.querySelector ? row.querySelector(".c5r-bd") : null;
    if (bd) {
      if (on) { bd.className = "c5r-bd clr"; bd.innerHTML = "CLEAR"; }
      else {
        var wl = (bd.getAttribute && bd.getAttribute("data-wait")) || "진행 중";
        bd.className = "c5r-bd ing" + (wl === "예정" ? " soon" : "");
        bd.innerHTML = wl;
      }
    }
  }
  function syncCounters() {
    if (!DOC) return;
    var secs = DOC.querySelectorAll(".c5r-sec"), i, j;
    for (i = 0; i < secs.length; i++) {
      var qc = secs[i].querySelector(".c5r-hd .qc");
      if (!qc) continue;
      var all = secs[i].querySelectorAll("input[data-ck]");
      if (!all.length) continue;
      var on = secs[i].querySelectorAll("input[data-ck]:checked");
      qc.innerHTML = "<b>" + on.length + "</b>/" + all.length;
    }
    /* 일자별 아이템 로드맵(5번 탭) 안에서만 — 다른 탭 헤더 문구를 건드리지 않는다 */
    var tab = DOC.querySelector('[data-c5r-tab="item"]');
    if (!tab) return;
    var steps = tab.querySelectorAll(".tlstep"), s, a, b, em, q;
    /* 목표 밖(out) 줄은 .c5i-skip 안에 있으니 이 칸의 체크 집계에서는 뺀다 */
    function inSkip(el) {
      try { return !!(el && el.closest && el.closest(".c5i-skip")); } catch (e) { return false; }
    }
    for (j = 0; j < steps.length; j++) {
      s = steps[j];
      /* 자기 자신의 머리(em.c5i-n)가 있는 단계만 — 접힘 묶음(.tlstep) 안에 들어 있는 다른 단계의 숫자를 덮어쓰지 않게 */
      em = s.querySelector(".c5i-n");
      if (!em) continue;
      try { if (em.closest(".tlstep") !== s) continue; } catch (e) {}
      /* 이 단계의 .tl-rail 바로 아래 줄만 — 안에 접혀 있는 코인샵·다른 접힘 단계 입력값은 빼고 센다
         · v123: 선택(optrow)·구매 금지(nocount) 줄은 분모에서 빠지고, 택1 묶음은 1칸으로 센다
           → 분모에 사지 않는 줄이 들어가 영원히 100%가 안 되던 구조를 고쳤다 */
      var rows = s.querySelectorAll(".tl-rail > .c5r-row"), q2, rr, at = 0, bt = 0, sp = {};
      for (q2 = 0; q2 < rows.length; q2++) {
        rr = rows[q2];
        try { if (rr.closest(".tlstep") !== s) continue; } catch (e) {}
        if (inSkip(rr)) continue;
        if (rr.getAttribute("data-c5r-nocount") === "1") continue;
        if (rr.getAttribute("data-c5r-optrow") === "1") continue;
        var pid = rr.getAttribute("data-c5r-pick");
        if (pid) {
          if (sp[pid]) continue;
          sp[pid] = 1;
          at++;
          var prens = s.querySelectorAll('.c5r-row[data-c5r-pick="' + pid + '"]'), anyOn = false;
          for (var pq = 0; pq < prens.length; pq++) {
            var pck = prens[pq].querySelector("input[data-ck]");
            if ((pck && pck.checked) || prens[pq].getAttribute("data-c5r-auto") === "1") { anyOn = true; break; }
          }
          if (anyOn) bt++;
          continue;
        }
        at++;
        var ck = rr.querySelector("input[data-ck]");
        if ((ck && ck.checked) || rr.getAttribute("data-c5r-auto") === "1") bt++;
      }
      if (at) em.innerHTML = "<b>" + bt + "</b>/" + at;
      /* 구간 완료 체크 ↔ 하위 체크 집계 동기화 (v122):
         · 하위 항목을 모두 체크하면 구간 체크가 자동으로 켜지고
         · 하위를 하나라도 풀면 구간 체크도 풀린다 */
      var hd = s.querySelector('.tl-r input[aria-label="이 구간 완료"]');
      if (hd && at) {
        var allDone = (bt === at);
        /* 예정 구간(soon) 머리 체크는 잠겨 있다(disabled) — 여기서 자동으로 켜서 저장하면
           나중에 «예정이었는데 완료로 저장됨» 이 남는다 (v129) */
        if (hd.disabled) {
          try { s.classList.toggle("done", !!hd.checked); } catch (e6d) {}
        } else if (allDone && !hd.checked) {
          hd.checked = true;
          try { setCk(hd.getAttribute("data-ck"), true); } catch (e3) {}
          try { s.classList.add("done"); } catch (e4) {}
        } else if (!allDone && hd.checked) {
          hd.checked = false;
          try { setCk(hd.getAttribute("data-ck"), false); } catch (e5) {}
          try { s.classList.remove("done"); } catch (e6) {}
        }
      }
    }
    /* 필수 구매 접이식 — 그룹 헤더의 n/m (마감한 줄은 세지 않는다: 다 채울 수 없는 분모 방지) */
    var accs = tab.querySelectorAll(".c5r-acc"), k, ai;
    for (k = 0; k < accs.length; k++) {
      ai = accs[k].querySelector(".c5r-acc-h i");
      if (!ai) continue;
      a = 0; b = 0;
      var ainp = accs[k].querySelectorAll("input[data-ck]");
      for (var aj = 0; aj < ainp.length; aj++) {
        var prow = null;
        try { prow = ainp[aj].closest ? ainp[aj].closest(".c5r-row") : null; } catch (eP) { prow = null; }
        if (prow && (prow.getAttribute("data-c5r-auto") === "1" || prow.classList && prow.classList.contains("is-past"))) continue;
        if (ainp[aj].disabled) continue;
        a++;
        if (ainp[aj].checked) b++;
      }
      if (!a) continue;
      ai.textContent = b + "/" + a;
    }
  }

  function onDocChange(e) {
    var t = e.target;
    if (!t || !t.getAttribute) return;
    var id = t.getAttribute("data-ck");
    if (!id) return;
    /* v129 — 「이 구간 완료」(i_stepN) 머리 체크는 이 모듈과 index.html 이 «같은 값»만 쓰게 맞춰요.
       · index.html 은 #app 의 change(버블)에서 같은 data-ck 를 캐릭터 스코프 키에 다시 쓰고,
         되돌리기 후보는 «캡처 단계에서 적어 둔 바꾸기 전 값»(ckPreSnapshot)을 써요.
       · 전에는 이 모듈이 스코프 키를 지운 뒤 index 가 «지금 값»을 바꾸기 전 값으로 읽어서
         되돌리기 토스트만 뜨고 실제로는 되돌리지 못했고(첫 새로고침에 4/4 로 살아났어요).
       · 그래서 머리 체크는 여기서 공용·스코프 키를 함께 쓰고, 전파는 끊지 않는다
         — index 의 되돌리기(하위 체크까지 복원)가 그대로 동작하고, 값은 양쪽이 같아요. */
    var isHead = (t.getAttribute("aria-label") === "이 구간 완료");
    if (isHead) {
      setCk(id, !!t.checked);
    } else {
      /* 직접 누른 입력은 공용 키만 — 스코프 키는 index.html onChange 가 쓴다(되돌리기 표시 유지).
         아래에서 코드로 바꾸는 하위·택1 체크는 setCk 로 스코프 키까지 함께 맞춘다 (v128) */
      setCkSelf(id, !!t.checked);
    }
    syncRow(t);
    /* 택1 묶음은 한쪽만 — 여명 직작/완작을 둘 다 체크해 같은 부위를 두 번 사는 일을 막는다 (v123) */
    var pickRow = null;
    try { pickRow = t.closest ? t.closest(".c5r-row[data-c5r-pick]") : null; } catch (ePk) { pickRow = null; }
    if (pickRow) {
      var pid = pickRow.getAttribute("data-c5r-pick");
      var step = null;
      try { step = pickRow.closest(".tlstep"); } catch (eSt) { step = null; }
      var siblings = (step || DOC).querySelectorAll('.c5r-row[data-c5r-pick="' + pid + '"]');
      for (var si2 = 0; si2 < siblings.length; si2++) {
        if (siblings[si2] === pickRow) continue;
        var sck = siblings[si2].querySelector("input[data-ck]");
        if (sck && sck.checked) { sck.checked = false; setCk(sck.getAttribute("data-ck"), false); syncRow(sck); }
      }
      /* 전역 체크 집계는 「할 일」 줄만 세도록 — 고른 갈래만 남기고 나머지는 skip 표시 (v124)
         · 다시 그리지 않고도 지금 상태가 반영되게 여기서 attr 을 바로 고친다 */
      var keepId = pickSkipId(pid);
      for (var sf = 0; sf < siblings.length; sf++) {
        var finp = siblings[sf].querySelector("input[data-ck]");
        var fid = finp ? finp.getAttribute("data-ck") : "";
        if (fid && fid === keepId) { if (siblings[sf].removeAttribute) siblings[sf].removeAttribute("data-c5r-skip"); }
        else if (siblings[sf].setAttribute) siblings[sf].setAttribute("data-c5r-skip", "1");
      }
      /* v137 — 배지도 지금 고른 갈래로 바로 바꾼다(다시 그리기 전까지 «택1 · 기본/선택/대안»이 엇갈리지 않게) */
      var chosenNow = pickChosen(pid);
      for (var sb = 0; sb < siblings.length; sb++) {
        var sbd = siblings[sb].querySelector ? siblings[sb].querySelector(".c5r-bd") : null;
        if (!sbd || !siblings[sb].getAttribute) continue;
        var sbi = siblings[sb].querySelector("input[data-ck]");
        var sbid = sbi ? sbi.getAttribute("data-ck") : "";
        if (!sbid) continue;
        var lbl = (sbid === keepId) ? (chosenNow ? "택1 · 선택" : "택1 · 기본") : "택1 · 대안";
        if (sbd.setAttribute) sbd.setAttribute("data-wait", lbl);
        sbd.innerHTML = lbl;
        if (sbd.style) sbd.style.opacity = (lbl === "택1 · 대안") ? ".55" : "";
        if (siblings[sb].setAttribute) siblings[sb].setAttribute("data-c5r-picklbl", (sbid === keepId) ? (chosenNow ? "chosen" : "default") : "alt");
      }
    }
    /* 「이 구간 완료」를 누르면 그 단계의 하위 체크도 함께 채운다
       · v123: 선택(optrow)·구매 금지(nocount) 줄은 건드리지 않고, 택1 묶음은 **기본 갈래만** 체크한다 */
    if (t.checked && t.getAttribute("aria-label") === "이 구간 완료") {
      var box = null;
      try { box = t.closest ? t.closest(".tlstep") : null; } catch (e0) { box = null; }
      if (box) {
        var rows = box.querySelectorAll(".tl-rail > .c5r-row"), r2, ck2, donePick = {};
        for (r2 = 0; r2 < rows.length; r2++) {
          try { if (rows[r2].closest(".tlstep") !== box) continue; } catch (e1) {}
          if (rows[r2].getAttribute("data-c5r-nocount") === "1") continue;
          if (rows[r2].getAttribute("data-c5r-optrow") === "1") continue;
          var pdi = rows[r2].getAttribute("data-c5r-pick");
          if (pdi) {
            if (donePick[pdi]) continue;
            if (rows[r2].getAttribute("data-c5r-pickdef") !== "1") continue;   /* 기본 갈래만 */
            var already = box.querySelectorAll('.c5r-row[data-c5r-pick="' + pdi + '"]'), have = false;
            for (var ha = 0; ha < already.length; ha++) {
              var hck = already[ha].querySelector("input[data-ck]");
              if (hck && hck.checked) { have = true; break; }
            }
            donePick[pdi] = 1;
            if (have) continue;
          }
          ck2 = rows[r2].querySelector("input[data-ck]");
          if (ck2 && !ck2.checked && !ck2.disabled) {
            ck2.checked = true;
            setCk(ck2.getAttribute("data-ck"), true);
            syncRow(ck2);
          }
        }
      }
    }
    /* 「이 구간 완료」를 «풀면» 하위 체크도 함께 푼다 (v127)
       · 전에는 헤더만 꺼졌는데, 바로 뒤 syncCounters 가 «하위가 다 차 있으니» 헤더를 다시 켜 버려
         체크를 해제할 수 없었다(4/4 완료 상태에서 해제 불가) — 해제 의도를 하위까지 내려야 실제로 풀린다
       · 자동 판정(data-c5r-auto) 줄은 사용자 체크가 아니므로 그대로 둔다 */
    if (!t.checked && t.getAttribute("aria-label") === "이 구간 완료") {
      /* v128 — 해제 상태를 공용·스코프 두 키에 바로 저장(setCk) — 새로고침 뒤 「구간 완료」로 되살아나지 않게 */
      setCk(t.getAttribute("data-ck"), false);
      var boxOff = null;
      try { boxOff = t.closest ? t.closest(".tlstep") : null; } catch (eO) { boxOff = null; }
      if (boxOff) {
        var offRows = boxOff.querySelectorAll(".tl-rail > .c5r-row"), r3, ck3;
        for (r3 = 0; r3 < offRows.length; r3++) {
          try { if (offRows[r3].closest(".tlstep") !== boxOff) continue; } catch (e1) {}
          if (offRows[r3].getAttribute("data-c5r-auto") === "1") continue;
          ck3 = offRows[r3].querySelector("input[data-ck]");
          if (ck3 && ck3.checked && !ck3.disabled) {
            ck3.checked = false;
            setCk(ck3.getAttribute("data-ck"), false);
            syncRow(ck3);
          }
        }
        /* 택1 묶음 — 아무 갈래도 안 고른 상태로 돌아가므로 «기본 갈래»만 할 일로 남긴다
           (고른 갈래의 skip 표시가 그대로 남으면 그 부위가 전역 체크 집계 분모에서 통째로 사라져요) */
        var pids = {}, r4, pid2, pid3;
        for (r4 = 0; r4 < offRows.length; r4++) {
          pid2 = offRows[r4].getAttribute("data-c5r-pick");
          if (pid2) pids[pid2] = 1;
        }
        for (pid3 in pids) {
          if (!Object.prototype.hasOwnProperty.call(pids, pid3)) continue;
          var keep2 = pickSkipId(pid3);
          var grp = boxOff.querySelectorAll('.c5r-row[data-c5r-pick="' + pid3 + '"]'), g2, gin, gid;
          for (g2 = 0; g2 < grp.length; g2++) {
            gin = grp[g2].querySelector("input[data-ck]");
            gid = gin ? gin.getAttribute("data-ck") : "";
            if (gid && gid === keep2) { if (grp[g2].removeAttribute) grp[g2].removeAttribute("data-c5r-skip"); }
            else if (grp[g2].setAttribute) grp[g2].setAttribute("data-c5r-skip", "1");
          }
        }
        try { boxOff.classList.remove("done"); } catch (e3) {}
      }
    }
    syncCounters();
    /* 체크 집계·섹션 숫자를 그 자리에서 다시 계산한다 (v127)
       · 위에서 하위 체크를 코드로 바꿨기 때문에 그 입력들에는 change 이벤트가 따로 돌지 않는다
         → 여기서 한 번 호출하지 않으면 4/4 완료·해제 뒤에도 체크 집계가 이전 숫자로 남는다 */
    paintTopProgress();
  }

  /* 체크 집계(progress) 갱신 — index.html 의 paintProgress 가 정본, 없으면 CH5.progress 로 폴백
     · index.html 인라인 스크립트는 IIFE 안이라 window.paintProgress 가 «없을 수 있다» → CH5.progress() 가
       같은 paintProgress() 를 부르는 공식 통로(둘 다 시도해 어느 쪽이든 반영되게) */
  function paintTopProgress() {
    try { if (typeof root.paintProgress === "function") { root.paintProgress(); return; } } catch (e0) {}
    try { if (root.CH5 && typeof root.CH5.progress === "function") { root.CH5.progress(); return; } } catch (e1) {}
    try { if (typeof root.paintCounters === "function") root.paintCounters(); } catch (e2) {}
    try { if (LAST_CTX && typeof LAST_CTX.refresh === "function") LAST_CTX.refresh(); } catch (e3) {}
  }

  /* 체크 행 전체가 라벨처럼 동작 — 제목·설명·여백 어디를 눌러도 체크된다(터치 타겟 44px 확보).
     실제 컨트롤(input·label·a·button·summary)은 건너뛴다 → 이중 토글 없음. */
  var ROW_SKIP = "input,label,a,button,select,textarea,summary,details,input[data-ck],"
    + "[data-qchip],[data-step],[data-potion],[data-c5spec-retry],[data-c5spec-ps]";
  function onRowTap(e) {
    var t = e.target;
    if (!t || !t.closest) return;
    try { if (t.closest(ROW_SKIP)) return; } catch (e0) { return; }
    var row = null;
    try { row = t.closest(".c5r-row, .crow"); } catch (e1) { row = null; }
    if (!row) return;
    var ck = row.querySelector("input.chk, input.c5r-chk");
    if (!ck || ck.disabled) return;
    ck.checked = !ck.checked;
    try { ck.dispatchEvent(new Event("change", { bubbles: true })); } catch (e2) {}
  }

  var _inited = false;
  function init(ctx) {
    if (ctx) LAST_CTX = ctx;
    if (_inited || !DOC) { mountCalcs(ctx); return; }
    _inited = true;
    ensureCss();
    try {
      DOC.addEventListener("change", onDocChange, true);
      DOC.addEventListener("click", onRowTap, false);
      DOC.addEventListener("click", onBossInfoClick, false);
      DOC.addEventListener("click", onCutCtlClick, false);   /* v231 — 보스컷 기준표 보기 · 데스티니/유챔 확인 */
      DOC.addEventListener("click", onCalcTabClick, false);   /* v265 — 계산기 서브탭 4개 전환 */
    } catch (e) {}
    /* 아이콘·계산기 모듈이 늦게 붙으면 한 번만 다시 그린다 */
    if (root.addEventListener) {
      root.addEventListener("load", function () {
        try {
          if (!icons()) return;
          if (DOC.querySelector(".c5r-e")) repaintOwn(LAST_CTX);
        } catch (err) {}
        mountCalcs(LAST_CTX);
      });
    }
    setTimeout(function () { mountCalcs(ctx); }, 0);
  }

  /* ═══════════════════════════════════════════════════════════════════
   * 12. 공개 API
   * ═══════════════════════════════════════════════════════════════════ */
  root.C5_TAB_REST = {
    version: VERSION,
    schema: "c5-tab-rest/1",
    tabs: [
      { id: "boss", n: 3, title: "⚔️ 보스·해방" },
      { id: "tier", n: 4, title: "🏆 계산기" },
      { id: "item", n: 5, title: "🎯 아이템 루트" }
    ],
    renderBoss: renderBoss,
    bossDetailHtml: bossDetailHtml,
    bossDetailInfo: biInfo,
    renderTier: renderTier,
    renderItem: renderItem,
    render: function (which, ctx) {
      if (which === "boss" || which === 3) return renderBoss(ctx);
      if (which === "tier" || which === 4) return renderTier(ctx);
      if (which === "item" || which === 5) return renderItem(ctx);
      return "";
    },
    renderAll: function (ctx) {
      return { boss: renderBoss(ctx), tier: renderTier(ctx), item: renderItem(ctx) };
    },
    mount: mountCalcs,
    /* 테스트 훅 — 체크 해제 동작(onDocChange)·체크 집계 갱신을 DOM 없이 검증한다 (v127) */
    __onDocChange: onDocChange,
    /* v231 — 보스컷 기준표 보기 설정 훅(C5_SPEC · C5_TAB_REST) */
    cutView: cutView, setCutView: setCutView, cutDcOn: cutDcOn, setCutDc: setCutDc,
    cutControlsHtml: cutControlsHtml, __onCutCtlClick: onCutCtlClick,
    __paintTopProgress: paintTopProgress,
    refresh: repaintOwn,
    repaint: repaintOwn,
    bossOpt: bossOptBodySafe,
    __bo: { run: boRun, readDom: boReadDom },
    init: init,
    tiers: TIERS,
    steps: STEPS,
    shop: SHOP,
    links: LINKS
  };
  if (root.C5_TAB_REST && !root.C5_TAB_REST.__init) {
    root.C5_TAB_REST.__init = true;
    if (DOC) {
      if (DOC.readyState === "loading") DOC.addEventListener("DOMContentLoaded", function () { init(); });
      else init();
    }
  }
})(typeof window !== "undefined" ? window : (typeof globalThis !== "undefined" ? globalThis : this));
