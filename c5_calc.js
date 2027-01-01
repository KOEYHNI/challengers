/* ═══════════════════════════════════════════════════════════════════════════
 * c5_calc.js — 챌섭 시즌5 로드맵 & 보상 · 계산기 엔진  (window.C5_CALC)
 * ---------------------------------------------------------------------------
 * 이 파일 하나로 동작한다(외부 의존 없음). index.html / app.py 는 건드리지 않아요.
 *
 *  [1] liberation  제네시스 해방 일정
 *      · 보스별 어둠의 흔적 · 난이도 · 인원 나누기(내림) · 제네시스 패스 3배
 *      · 퀘스트 단계별 누적 요구(합 6,500) → 해방 완료 날짜 + 주차별 누적 표
 *      · 넥슨 API(스케줄러·대적자의 힘)에서 '보유 흔적'을 자동 추정하는 헬퍼
 *      · 2026-12-17 P0: 연도 붕괴(0002·1902년) 파싱 차단 · 시작일 검증 · 화면 간 날짜 단일 출처
 *        · 12월 검은 마법사 미격파분 반영(자동 보유에 월간 1회) · 수동/자동 모드 분리
 *      근거: meaegi.com/calc/liberation-quest 실제 로직(2026-12 확인)
 *            - 주간 스우50/데미안50/루시드65/윌75/더스크65/진힐라90/듄켈75, 월간 검은 마법사600
 *            - 인원 나눈 뒤 내림 → 패스 3배. 패스 적용 ~2027-03-17, 퀘스트 누적 6,500
 *            - 파티 최대: 스우 2인 · 나머지 6인 (확정표 기준)
 *  [2] challengers 챌섭 시즌5 티어·코인
 *      근거: meaegi.com/calc/challengers-world-mission 시즌5 (1.2.209 공지) 데이터 전체
 *            - 레벨 미션 260~295(경험치 단계 포함) · 보스 미션 21종 · 티어 10단계
 *  [3] crystals   주간 보스 결정석 수익
 *      근거: 본서버 결정석 조정가(2026-10-22 적용 · 2026-12 확인, 주간 26보스 54난이도)
 *            - 파티 판매가 ÷ 인원 내림 · 캐릭터당 주 12개 · 메이플ID 주 90개
 *            - 힐데·메이린·카이는 결정석 가격 미공개 → 표에서 제외
 *  [4] symbols    심볼 성장 계산(아케인·어센틱·그랜드)
 *      근거: 2026-09-17 아케인 30% 인하 반영 비용표(6+6+2지역), 성장치 n²+11 / 9n²+20n
 *  [5] convert    간이 환산 추정(스탯창 값 → 환산주스탯 근사)
 *      근거: 스탯공격력 → 환산 곡선(환산주스탯 사이트 2026-12-15 실측 · 렌 기준 앵커)
 *  [6] price      기준일 시세 & 스펙업 효율·템 추천 (아이템프라이스 itemprice.kr)
 *      · 「🔄 현재 시세 새로고침」 버튼을 눌렀을 때만 /api/price 호출(자동 호출 없음)
 *      · 기준일 시세표(칠흑·여명·시드링·에테르넬·조각 등) + 보유 메소·목표별 구매 후보
 *      · C5_SPEC(환산) 이 있으면 스타포스 다음 1성 · 헥사 코어 다음 1레벨 효율 순 추천
 *      · 마운트: #calc-price · [data-calc="price"] 자동 + C5_CALC.mountPrice(el, ctx)
 *
 * 페이지 훅:  C5_CALC.totalPoint()  C5_CALC.tierNo()  C5_CALC.mount(api)  C5_CALC.mountPrice(el, ctx)
 *   · mount 는 #calc-lib / #calc-meso / #calc-cw 를 찾아 그 자리에 계산기를 그려요.
 *     (#calc-sym · #calc-conv · #calc-price 가 생기면 심볼·환산·시세 계산기도 같이 붙어요)
 *
 * 사용 예)
 *   C5_CALC.liberation.calc({ startDate:'2026-12-17', heldTraces:0, genesisPass:true, bosses:{ lotus:{difficulty:'hard',party:1}, ... } })
 *   C5_CALC.liberation.estimateTraces({ liberation:d.liberation, scheduler:d.scheduler, genesisPass:true, weeks:1 })
 *   C5_CALC.challengers.calc({ level:282, exp:0, bosses:{ lotus:'hard', hilde:'normal' } })
 *   C5_CALC.crystals.calc({ picks:[{ id:'swoo', diff:'하드', party:1 }], monthly:[{ id:'blackmage', diff:'하드', party:1 }] })
 *   C5_CALC.symbols.calc({ region:'세르니움', from:5, to:11 })
 *   C5_CALC.convert.estimate({ mainStat:64996, subStat:7445, attack:7472, damage:140, finalDamage:94.03, 'class':'렌' })
 * ═══════════════════════════════════════════════════════════════════════════ */
(function (root) {
  "use strict";

  var C5 = {};
  /* 1.1.1 (2026-12-17) — 시드링 한 줄·한 값 · 결정석 안내 위치 · 결정석 칸/보스 완료 분리 (v130) */
  var VERSION = "1.1.2";

  /* ══ v257 — 공용 다크 검빨 커스텀 셀렉트(C5DD): iOS 네이티브 select 피커 제거 ══
   *   · html({id,value,options:[[v,l]],cls,aria,list,grid,attrs}) → 버튼 + 숨은 팝오버
   *   · 선택 시 버튼.value 갱신 + change 이벤트(버블) 발행 → 기존 change 핸들러 그대로 호환
   *   · 바깥 클릭·Esc 닫기 · 한 번에 하나만 열림 · 선택 칩은 마깃안 활성 스타일 */
  var C5DD = (function () {
    var DOC = root.document || null;
    function escS(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
    function optHtml(o) {
      return '<button type="button" class="c5dd-opt" role="option" data-v="' + escS(o[0]) + '">' + escS(o[1]) + '</button>';
    }
    function html(cfg) {
      cfg = cfg || {};
      var opts = cfg.options || [], i, cur = null, curL = "";
      for (i = 0; i < opts.length; i++) if (String(opts[i][0]) === String(cfg.value == null ? "" : cfg.value)) { cur = opts[i]; break; }
      if (cur) curL = cur[1]; else if (cfg.placeholder) curL = cfg.placeholder; else if (opts.length) { cur = opts[0]; curL = cur[1]; }
      var val = cur ? String(cur[0]) : String(cfg.value == null ? "" : cfg.value);
      var popCls = "c5dd-pop" + (cfg.list ? " list" : (cfg.grid ? " grid" : ""));
      var attrs = cfg.attrs || "";
      /* v263 — cls 는 버튼에만 적용(래퍼 <span class=c5dd> 는 배경·테두리·패딩 0) → 옛 select 래퍼 클래스(.c5e-unit·.c5sf-sel2)로 인한 이중 박스 제거 */
      var h = '<span class="c5dd" data-c5dd="1">'
        + '<button type="button" class="c5dd-btn' + (cfg.cls ? " " + cfg.cls : "") + '" ' + (cfg.id ? 'id="' + escS(cfg.id) + '" ' : '')
        + (cfg.aria ? 'aria-label="' + escS(cfg.aria) + '" ' : '') + 'role="combobox" aria-haspopup="listbox" aria-expanded="false" '
        + 'value="' + escS(val) + '" data-value="' + escS(val) + '" ' + attrs + '>'
        + '<span class="c5dd-lbl">' + escS(curL) + '</span><span class="c5dd-ar" aria-hidden="true"></span></button>'
        + '<span class="' + popCls + '" role="listbox" hidden>';
      for (i = 0; i < opts.length; i++) {
        h += '<button type="button" class="c5dd-opt' + (cur && String(opts[i][0]) === String(cur[0]) ? " on" : "") + '" role="option" aria-selected="' + (cur && String(opts[i][0]) === String(cur[0]) ? "true" : "false") + '" data-v="' + escS(opts[i][0]) + '">' + escS(opts[i][1]) + '</button>';
      }
      h += '</span></span>';
      return h;
    }
    function labelOf(btn, v) {
      var pop = btn && btn.parentNode ? btn.parentNode.querySelector(".c5dd-pop") : null;
      if (!pop) return null;
      var os = pop.querySelectorAll(".c5dd-opt"), i, el;
      for (i = 0; i < os.length; i++) {
        el = os[i];
        if (String(el.getAttribute("data-v")) === String(v)) {
          var t = el.textContent || "";
          return { el: el, label: t };
        }
      }
      return null;
    }
    function setValue(btn, v, silent) {
      if (!btn) return;
      v = String(v == null ? "" : v);
      var f = labelOf(btn, v);
      try { btn.value = v; } catch (e) {}
      btn.setAttribute("data-value", v);
      var lbl = btn.querySelector ? btn.querySelector(".c5dd-lbl") : null;
      if (f) {
        if (lbl) lbl.textContent = f.label;
        var os = btn.parentNode.querySelectorAll(".c5dd-opt"), i;
        for (i = 0; i < os.length; i++) {
          var on = os[i] === f.el;
          os[i].className = "c5dd-opt" + (on ? " on" : "");
          os[i].setAttribute("aria-selected", on ? "true" : "false");
        }
      } else if (lbl && v === "") { lbl.textContent = ""; }
      if (!silent) fireChange(btn);
    }
    function fireChange(btn) {
      try {
        var ev;
        if (typeof root.Event === "function") ev = new root.Event("change", { bubbles: true });
        else { ev = DOC.createEvent("HTMLEvents"); ev.initEvent("change", true, false); }
        btn.dispatchEvent(ev);
      } catch (e) {}
    }
    function setOptions(el, options, value, placeholder) {
      if (!el) return null;
      var btn = (el.tagName && el.tagName.toLowerCase() === "button") ? el : (el.querySelector ? el.querySelector(".c5dd-btn") : null);
      if (!btn) return null;
      var pop = btn.parentNode ? btn.parentNode.querySelector(".c5dd-pop") : null;
      if (!pop) return null;
      var h = "", i;
      for (i = 0; i < options.length; i++) h += '<button type="button" class="c5dd-opt" role="option" data-v="' + escS(options[i][0]) + '">' + escS(options[i][1]) + '</button>';
      pop.innerHTML = h;
      var v = value == null ? "" : value;
      if (v === "" && placeholder && btn.querySelector) { var lbl0 = btn.querySelector(".c5dd-lbl"); if (lbl0) lbl0.textContent = placeholder; btn.value = ""; btn.setAttribute("data-value", ""); return btn; }
      setValue(btn, v, true);
      return btn;
    }
    function closeAll(except) {
      if (!DOC) return;
      var op = DOC.querySelectorAll ? DOC.querySelectorAll(".c5dd.open") : [], i;
      for (i = 0; i < op.length; i++) {
        if (op[i] === except) continue;
        op[i].className = op[i].className.replace(/\s*\bopen\b/g, "");
        var p = op[i].querySelector(".c5dd-pop"); if (p) p.hidden = true;
        var b = op[i].querySelector(".c5dd-btn"); if (b) b.setAttribute("aria-expanded", "false");
      }
    }
    /* v263 — 팝오버 화면 밖 잘림 방지: 오른쪽 경계 넘으면 왼쪽으로 클램프(여유 8px) · 아래 경계 넘으면 위로 열기 */
    function placePop(btn, pop, wrap) {
      try {
        pop.style.left = ""; pop.style.top = ""; pop.style.bottom = ""; pop.style.right = "";
        var wr = wrap.getBoundingClientRect(), pr = pop.getBoundingClientRect(), br = btn.getBoundingClientRect();
        var W = root.innerWidth || (DOC && DOC.documentElement && DOC.documentElement.clientWidth) || 390;
        var H = root.innerHeight || (DOC && DOC.documentElement && DOC.documentElement.clientHeight) || 844;
        var M = 8, dx = 0;
        if (pr.right > W - M) dx = (W - M) - pr.right;
        if (pr.left + dx < M) dx += M - (pr.left + dx);
        if (dx) pop.style.left = Math.round(pr.left - wr.left + dx) + "px";
        if (pr.bottom > H - M) {
          if (br.top - pr.height - 4 >= M) { pop.style.top = "auto"; pop.style.bottom = "calc(100% + 4px)"; }
          else { var dy = (H - M) - pr.bottom; if (dy < 0) pop.style.top = Math.round(pr.top - br.top + dy) + "px"; }
        }
      } catch (e) {}
    }
    function toggle(btn) {
      var wrap = btn.parentNode, pop = wrap ? wrap.querySelector(".c5dd-pop") : null;
      if (!pop) return;
      var willOpen = pop.hidden;
      closeAll(wrap);
      if (willOpen) {
        wrap.className = wrap.className.replace(/\s*\bopen\b/g, "") + " open";
        pop.hidden = false;
        btn.setAttribute("aria-expanded", "true");
        try { pop.scrollTop = 0; } catch (e) {}
        placePop(btn, pop, wrap);
        if (btn.scrollIntoView && !btn.__c5ddSeen) { btn.__c5ddSeen = 1; }
      } else {
        wrap.className = wrap.className.replace(/\s*\bopen\b/g, "");
        pop.hidden = true;
        btn.setAttribute("aria-expanded", "false");
      }
    }
    function install() {
      if (!DOC || root.__c5ddInstalled) return;
      root.__c5ddInstalled = true;
      try {
        DOC.addEventListener("click", function (ev) {
          var t = ev.target;
          if (!t || !t.closest) return;
          var o = t.closest(".c5dd-opt");
          if (o) {
            var wrap = o.closest(".c5dd"), btn = wrap ? wrap.querySelector(".c5dd-btn") : null;
            if (btn) { setValue(btn, o.getAttribute("data-v")); closeAll(null); }
            ev.preventDefault(); return;
          }
          var b = t.closest(".c5dd-btn");
          if (b) {
            /* v267 — iOS Safari 는 <label> 안 버튼을 누르면 click 이 두 번 올 수 있어 같은 버튼의 260ms 중복 토글을 무시한다 */
            var nowT = (root.Date && root.Date.now) ? root.Date.now() : (new Date()).getTime();
            if (b.__c5ddT && (nowT - b.__c5ddT) < 260) { ev.preventDefault(); return; }
            b.__c5ddT = nowT;
            toggle(b); ev.preventDefault(); return;
          }
          if (!t.closest(".c5dd")) closeAll(null);
        }, true);
        DOC.addEventListener("keydown", function (ev) {
          if (ev && (ev.key === "Escape" || ev.key === "Esc")) closeAll(null);
        });
      } catch (e) {}
    }
    install();
    return { html: html, setValue: setValue, setOptions: setOptions, closeAll: closeAll, toggle: toggle };
  })();
  root.C5DD = C5DD;

  /* ── 공통 유틸 ────────────────────────────────────────────────────────── */
  function num(v, d) { var n = Number(v); return isFinite(n) ? n : (d == null ? 0 : d); }
  function int(v, d) { return Math.trunc(num(v, d)); }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function floor(v) { return Math.floor(num(v)); }
  function comma(n) { return String(int(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
  function pad2(n) { return n < 10 ? "0" + n : String(n); }
  function ymd(d) { return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()); }
  /* ── 날짜 파싱·표기 (P0 · 2026-12-17 연도 붕괴 수정) ─────────────────────
     증상: 시작일이 0002-12-17, 해방일이 1902·1903·1921년으로 표시되고 아이템 요약까지 전파.
     원인: <input type=date> 의 연도 칸을 고치면 브라우저가 부분값(0002-12-17 등)을 change 로
           넘기고, 그 값을 그대로 저장 → parseDate 의 new Date(2, …) 가 1902년이 됐다
           (자바스크립트 Date 는 0~99년을 1900년대로 읽어요).
     대책: ① 4자리 연도만 받고 2000~2100 밖은 버린다 ② 월·일 실재 여부까지 확인
           ③ 저장값이 깨져 있으면 오늘로 되돌린다(화면 어디에도 0002·1902가 남지 않게). */
  function yearOk(y) { return y >= 2000 && y <= 2100; }
  function parseDate(s) {
    if (!s) return null;
    if (Object.prototype.toString.call(s) === "[object Date]") {
      return isNaN(s.getTime()) ? null : new Date(s.getFullYear(), s.getMonth(), s.getDate(), 12, 0, 0, 0);
    }
    var m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(String(s).trim());
    if (!m) return null;
    var y = Number(m[1]), mo = Number(m[2]), da = Number(m[3]);
    if (!yearOk(y) || mo < 1 || mo > 12 || da < 1 || da > 31) return null;
    var d = new Date(y, mo - 1, da, 12, 0, 0, 0);
    if (isNaN(d.getTime()) || d.getFullYear() !== y || d.getMonth() !== mo - 1 || d.getDate() !== da) return null;
    return d;
  }
  /* 어떤 입력이 와도 'YYYY-MM-DD' 또는 대체값으로 돌려준다(2자리 연도·부분값 차단) */
  function normDateStr(s, fallback) {
    var d = parseDate(s);
    if (d) return ymd(d);
    var f = parseDate(fallback);
    return f ? ymd(f) : ymd(todayLocal());
  }
  function cloneDate(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12, 0, 0, 0); }
  function addDays(d, n) { var x = cloneDate(d); x.setDate(x.getDate() + n); return x; }
  function dayName(d) { return ["일", "월", "화", "수", "목", "금", "토"][d.getDay()]; }
  function dateLabel(d) {
    if (!d || isNaN(d.getTime())) return "—";
    return d.getFullYear() + "년 " + (d.getMonth() + 1) + "월 " + d.getDate() + "일(" + dayName(d) + ")";
  }
  function todayLocal() { var n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate(), 12, 0, 0, 0); }

  /* ── 날짜 표기 한 벌 (v134 · 2026-12-17 트랙2) ───────────────────────────
     증상(뮤즈 v133 점검 P0): 계산기·현황판·주차 카드의 예상 해방일이 «1/14 · 1/28 · 2/11 · 2/18 ·
     3/1 · 4/15» 처럼 화면마다 달랐어요. 화면이 저마다 날짜를 만들거나(하드코딩 대체값),
     같은 날짜를 다른 표기로 적었기 때문이어요.
     처방: 날짜는 C5_CALC 한 곳(libResult → libEtaView)에서만 만들고, 표기도 이 함수 하나로 내요.
       short "1/14" · ko "1/14(목)" · label "2027년 1월 14일(목)" · date "2027-01-14" */
  function libDateParts(ymdStr) {
    var d = parseDate(ymdStr);
    if (!d) return { date: "", short: "—", ko: "—", label: "—", day: "" };
    var md = (d.getMonth() + 1) + "/" + d.getDate();
    return { date: ymd(d), short: md, ko: md + "(" + dayName(d) + ")", label: dateLabel(d), day: dayName(d) };
  }

  /* ═══════════════════════════════════════════════════════════════════════
   * 1. 제네시스 해방
   * ═══════════════════════════════════════════════════════════════════════ */

  /* 어둠의 흔적 지급 보스 — 1인 기준 기본값(패스 배율 전) */
  var LIB_BOSSES = [
    /* 스우는 파티 최대 2인 (확정표) */
    { id: "lotus", name: "스우", diffs: { normal: 10, hard: 50, extreme: 50 }, maxParty: { normal: 2, hard: 2, extreme: 2 } },
    { id: "damien", name: "데미안", diffs: { normal: 10, hard: 50 }, maxParty: { normal: 6, hard: 6 } },
    { id: "lucid", name: "루시드", diffs: { easy: 15, normal: 20, hard: 65 }, maxParty: { easy: 6, normal: 6, hard: 6 } },
    { id: "will", name: "윌", diffs: { easy: 15, normal: 25, hard: 75 }, maxParty: { easy: 6, normal: 6, hard: 6 } },
    { id: "gloom", name: "더스크", diffs: { normal: 20, chaos: 65 }, maxParty: { normal: 6, chaos: 6 } },
    { id: "hilla", name: "진 힐라", diffs: { normal: 45, hard: 90 }, maxParty: { normal: 6, hard: 6 } },
    { id: "darknell", name: "듄켈", diffs: { normal: 25, hard: 75 }, maxParty: { normal: 6, hard: 6 } },
    /* 검은 마법사는 **하드 한 가지** — 어둠의 흔적 600(1인)이 전부예요.
       v125(2026-12-17): 전에는 extreme:600 을 같이 두어 기본 난이도가 diffs 의 마지막 키인
       '익스트림'이 되었고, 화면은 EXTREME 인데 수치는 하드 600 × 3배(1,800)로 라벨과 근거가
       어긋났어요. 난이도를 하나로 두면 버튼 = HARD · 수치 = 600 × 패스 배율로 같은 근거를 써요. */
    { id: "blackmage", name: "검은 마법사", cycle: "monthly", diffs: { hard: 600 }, maxParty: { hard: 6 } }
  ];

  /* 퀘스트 진행 단계 — 단계별로 소모하는 흔적(누적 6,500) */
  var LIB_STAGES = [
    { id: "van-leon", name: "반 레온", need: 500 },
    { id: "arkarium", name: "아카이럼", need: 500 },
    { id: "magnus", name: "매그너스", need: 500 },
    { id: "lotus", name: "스우", need: 1000 },
    { id: "damien", name: "데미안", need: 1000 },
    { id: "will", name: "윌", need: 1000 },
    { id: "lucid", name: "루시드", need: 1000 },
    { id: "hilla", name: "진 힐라", need: 1000 }
  ];

  var LIB_TOTAL = 6500;              // 전 단계 합계 (패스 최대 누적 기준)
  var GENESIS_PASS_END = "2027-03-17"; // 패스 혜택 종료(구매일 무관)
  /* 해방 예상일·주차 표가 서 있는 «가정» — 화면(결과 줄·주차 표 위·상단 요약)에 그대로 적는다
     v131: «260 도달 및 전원 격파 가정 시»
     v134 (2026-12-17 뮤즈 v133 점검 P0 · 트랙2): 시즌 시작일을 붙여
       «12/17 이미 Lv.260 도달 및 전원 격파 가정 시» 로 명확히 해요.
       · 전에는 «260 도달 …» 뿐이라 «내가 260을 찍는 날부터»로도 «오늘부터»로도 읽혔고,
         3주차 카드 본문의 «패스 없음 → 해방 2/18» 같은 하드코딩 날짜와 부딪혔어요.
       · Lv.260 미만 캐릭터여도 이 날짜를 지우지 않는다 — «참고 시뮬레이션»이라는 것이 이 라벨의 뜻이다
         (투스 합의 사양 · 2026-12-17).
     ★ 날짜 표기·가정 문구는 libDateParts / libAssumeLabel / C5.liberation.dateInfo() 한 곳에서만 만들어요. */
  var LIB_ASSUME_TAIL = "이미 Lv.260 도달 및 전원 격파 가정 시";
  var LIB_SEASON_START = "2026-12-17";   /* 시즌5 시작(목) — 1주차 12/17~12/23 */
  var LIB_SEASON_END = "2027-03-17";     /* 보스 시즌 종료(23:59) */
  var LIB_ASSUME = "12/17 " + LIB_ASSUME_TAIL;

  /* 시작일 기준 «가정» 라벨 — 시작일이 시즌 시작(12/17)이면 «12/17 이미 Lv.260 도달 …»,
     계산기에서 시작일을 바꿨으면 그 날짜를 그대로 쓴다(거짓 날짜를 붙이지 않아요) */
  function libAssumeLabel(startDate) {
    var s = String(startDate || LIB_SEASON_START);
    var p = libDateParts(s);
    var md = (p.short && p.short !== "—") ? p.short : "12/17";
    return md + " " + LIB_ASSUME_TAIL;
  }
  /* 시작일은 시즌5 안에서만 의미가 있다 — 시즌 전 날짜(예: 지난 시즌 2026-02-17)가 저장값에 남으면
     «이미 흔적을 다 모았다» 경우 해방 예상일이 시작일 그대로 찍혀 «2026년 2월 17일(화)» 처럼
     지난 연도가 나왔다(2026-12-18 뮤즈 v136 점검 P1 · 트랙2). 시즌5 = 2026-12-17 ~ 2027-03-17. */
  function libClampStart(s, fallback) {
    var d = parseDate(s) || parseDate(fallback) || parseDate(LIB_SEASON_START);
    if (!d) return LIB_SEASON_START;
    var s0 = parseDate(LIB_SEASON_START), e0 = parseDate(LIB_SEASON_END);
    if (s0 && d.getTime() < s0.getTime()) d = cloneDate(s0);
    if (e0 && d.getTime() > e0.getTime()) d = cloneDate(e0);
    return ymd(d);
  }
  C5._libClampStart = libClampStart;
  C5._libAssumeLabel = libAssumeLabel;

  /* 시즌5 주차 번호 — 목요일(12/17) 초기화 · 1주차 = 12/17~12/23 (육성 주차 카드와 같은 번호)
     · 주차 카드(c5_tab_rest.js WEEKS)가 «3주차 12/31~01/06» 처럼 적는 그 번화요.
     · 반환 { n, from, to, date:"12/31~01/06", label:"3주차(12/31~01/06)" } — 시즌 밖이면 n=0 */
  function libWeekOf(ymdStr) {
    var d = parseDate(ymdStr), s = parseDate(LIB_SEASON_START);
    if (!d || !s) return { n: 0, from: "", to: "", date: "", label: "" };
    var span = Math.floor((d.getTime() - s.getTime()) / (7 * 24 * 3600 * 1000));
    var n = span + 1;
    if (n < 1) return { n: 0, from: "", to: "", date: "", label: "" };
    var from = addDays(s, (n - 1) * 7), to = addDays(from, 6);
    /* 주차 범위는 두 자리로 적는다 — 육성 주차 카드와 같은 표기(«3주차(12/31~01/06)») */
    function md2(x) { return pad2(x.getMonth() + 1) + "/" + pad2(x.getDate()); }
    var range = md2(from) + "~" + md2(to);
    return { n: n, from: ymd(from), to: ymd(to), date: range, label: n + "주차(" + range + ")" };
  }
  C5._libWeekOf = libWeekOf;

  /* 보유 흔적 자동 추정에 쓰는 이름 별칭(스케줄러 content_name 대응) */
  var LIB_ALIAS = {
    "진힐라": "진 힐라", "진 힐 라": "진 힐라", "검은 마법사": "검은 마법사",
    "가디언 엔젤 슬라임": null, "가엔슬": null
  };
  var DIFF_ALIAS = { "노멀": "normal", "하드": "hard", "카오스": "chaos", "이지": "easy", "익스트림": "extreme", "노말": "normal" };

  function libBoss(id) {
    for (var i = 0; i < LIB_BOSSES.length; i++) if (LIB_BOSSES[i].id === id) return LIB_BOSSES[i];
    return null;
  }
  function libBossByName(name) {
    var s = String(name || "").replace(/\s+/g, " ").trim();
    if (LIB_ALIAS[s] !== undefined) s = LIB_ALIAS[s];
    if (!s) return null;
    for (var i = 0; i < LIB_BOSSES.length; i++) {
      if (LIB_BOSSES[i].name === s) return LIB_BOSSES[i];
      if (LIB_BOSSES[i].name.replace(/\s+/g, "") === s.replace(/\s+/g, "")) return LIB_BOSSES[i];
    }
    return null;
  }
  function normDiff(d) {
    var s = String(d || "").toLowerCase();
    if (DIFF_ALIAS[s]) return DIFF_ALIAS[s];
    return s;
  }
  function diffLabel(d) {
    return { easy: "이지", normal: "노멀", hard: "하드", chaos: "카오스", extreme: "익스트림" }[d] || d;
  }
  function libStage(id) {
    for (var i = 0; i < LIB_STAGES.length; i++) if (LIB_STAGES[i].id === id) return LIB_STAGES[i];
    return null;
  }
  /* 현재 단계에서 남은 요구 흔적(그 단계 소모량) */
  function libStageNeed(stageId) {
    var st = libStage(stageId);
    return st ? st.need : LIB_TOTAL;
  }
  /* 현재 단계부터 끝까지 남은 흔적 합(참고용) */
  function libRemainingTotal(stageId) {
    var from = 0, i, found = false;
    for (i = 0; i < LIB_STAGES.length; i++) { if (LIB_STAGES[i].id === stageId) found = true; if (found) from += LIB_STAGES[i].need; }
    return found ? from : LIB_TOTAL;
  }

  /* ══ v227 — 퀘스트 단계 ↔ 누적 흔적 변환 (단일 출처 LIB_STAGES) ══════════
     인게임 Quest Helper 처럼 «현재 퀘스트 + 그 단계 흔적»으로 입력받아요.
       · libStageSplit(누적) → { idx, id, name, need, traces, prefix, cut, total }
         0 → 반 레온 0/500 · 500 → 아카이럼 0/500 · 3,210 → 데미안 710/1,000 · 6,500 → 진 힐라 1,000/1,000
       · libStageJoin(단계, 단계 흔적) → 누적(0~6,500) · 흔적은 0~need 로 clamp
       · 현황판 «흔적 입력»(ch5_lib_held)과 «보스·해방» 계산기(c5c_lib_v1)가 같은 함수를 써요 — 저장 키는 각자 분리. */
  function libStageIndex(stage) {
    var s = String(stage == null ? "" : stage);
    for (var i = 0; i < LIB_STAGES.length; i++) if (LIB_STAGES[i].id === s) return i;
    var n = parseInt(s, 10);
    if (isFinite(n) && n >= 0 && n < LIB_STAGES.length) return n;
    return 0;
  }
  function libStagePrefix(idx) {
    var n = clamp(int(idx, 0), 0, LIB_STAGES.length - 1), sum = 0;
    for (var i = 0; i < n; i++) sum += int(LIB_STAGES[i].need, 0);
    return sum;
  }
  function libStageSplit(held) {
    var v = clamp(Math.round(num(held, 0)), 0, LIB_TOTAL), acc = 0, last = LIB_STAGES.length - 1;
    for (var i = 0; i <= last; i++) {
      var sg = LIB_STAGES[i], need = int(sg.need, 0);
      if (v < acc + need || i === last) {
        return { idx: i, id: sg.id, name: sg.name, need: need, traces: clamp(v - acc, 0, need),
          prefix: acc, cut: acc + need, total: LIB_TOTAL };
      }
      acc += need;
    }
    return null;
  }
  function libStageJoin(stage, traces) {
    var idx = libStageIndex(stage), sg = LIB_STAGES[idx], need = int(sg.need, 0);
    var tr = clamp(Math.round(num(traces, 0)), 0, need);
    return clamp(libStagePrefix(idx) + tr, 0, LIB_TOTAL);
  }
  /* 누적 흔적 + 저장된 현재 단계 id 가 서로 맞으면 그 단계를 그대로 보여 줘요.
     예: 매그너스 500/500 (누적 1,500) · 루시드 120/1,000 (누적 4,620)
     저장된 단계가 누적 범위 밖(옛 저장값·어긋난 값)이면 누적을 LIB_STAGES 로 다시 분해한 단계를 써요. */
  function libStagePref(stageId, held) {
    var v = clamp(Math.round(num(held, 0)), 0, LIB_TOTAL);
    var sid = String(stageId == null ? "" : stageId);
    for (var i = 0; i < LIB_STAGES.length; i++) {
      if (LIB_STAGES[i].id !== sid) continue;
      var pre = libStagePrefix(i), need = int(LIB_STAGES[i].need, 0);
      if (pre <= v && v <= pre + need) {
        return { idx: i, id: LIB_STAGES[i].id, name: LIB_STAGES[i].name, need: need, traces: v - pre,
          prefix: pre, cut: pre + need, total: LIB_TOTAL };
      }
      break;
    }
    return libStageSplit(v);
  }

  /* v227 — 커스텀 보스 드롭다운 (현황판 «흔적 입력» · «보스·해방» 계산기 공용)
     기본 <select> 는 iOS/모바일에서 <option> 안 이미지를 못 그려서 [아이콘] 이름 ▾ 버튼 + 다크 팝오버 목록으로 만들어요.
     아이콘은 앱 assets/ 에 이미 있는 lib-<보스>.png (25×25) 를 그대로 써요. */
  var LIB_STAGE_IMG = {
    "van-leon": "lib-van-leon.png", "arkarium": "lib-arkarium.png", "magnus": "lib-magnus.png",
    "lotus": "lib-lotus.png", "damien": "lib-damien.png", "will": "lib-will.png",
    "lucid": "lib-lucid.png", "hilla": "lib-verus-hilla.png"
  };
  function libStageIconHtml(stageId, base) {
    var id = LIB_STAGES[libStageIndex(stageId)].id;
    return '<img class="c5lq-ico" src="' + esc(base || "assets/") + (LIB_STAGE_IMG[id] || "lib-van-leon.png") +
      '" alt="" width="24" height="24" data-c5lq-ico="1">';
  }
  /* opts = { ctx:"dash"|"calc", stage, traces|null, held|null, disabled, base } */
  function libStageDdHtml(opts) {
    opts = opts || {};
    var sid = opts.stage ? LIB_STAGES[libStageIndex(opts.stage)].id
      : (opts.held != null ? libStageSplit(opts.held).id : "van-leon");
    var cur = libStage(sid) || LIB_STAGES[0];
    var base = opts.base || "assets/", dis = !!opts.disabled, ctx = opts.ctx || "calc";
    var h = '<div class="c5lq-dd' + (dis ? " is-dis" : "") + '" data-c5lq-dd="' + esc(ctx) + '" data-c5lq-val="' + esc(sid) + '">';
    h += '<button type="button" class="c5lq-btn" data-c5lq="btn" aria-haspopup="listbox" aria-expanded="false"' +
      (dis ? ' disabled aria-disabled="true"' : '') +
      ' onclick="if(window.C5_CALC&&window.C5_CALC.lqClick)window.C5_CALC.lqClick(this)">' + libStageIconHtml(sid, base) +
      '<span class="c5lq-nm">' + esc(cur.name) + '</span><span class="c5lq-arr" aria-hidden="true"></span></button>';
    h += '<div class="c5lq-pop" role="listbox" data-c5lq="pop" aria-label="현재 퀘스트 단계" hidden>';
    for (var i = 0; i < LIB_STAGES.length; i++) {
      var sg = LIB_STAGES[i], sel = sg.id === sid;
      h += '<button type="button" class="c5lq-opt' + (sel ? " sel" : "") + '" role="option" aria-selected="' + (sel ? "true" : "false") +
        '" data-c5lq="opt" data-c5lq-val="' + esc(sg.id) + '" onclick="if(window.C5_CALC&&window.C5_CALC.lqClick)window.C5_CALC.lqClick(this)">' + libStageIconHtml(sg.id, base) +
        '<span class="c5lq-onm">' + esc(sg.name) + '</span><i class="c5lq-oneed">' + comma(sg.need) + '</i></button>';
    }
    h += '</div></div>';
    return h;
  }

  /* 1인 기준 흔적(내림: 인원 나누기 → 패스 배율) */
  function libPerBoss(boss, difficulty, party, mult) {
    var d = boss && boss.diffs ? boss.diffs[difficulty] : null;
    if (d == null) return 0;
    var maxP = (boss.maxParty && boss.maxParty[difficulty]) || 6;
    var p = clamp(int(party, 1) || 1, 1, maxP);
    return floor(d / p) * (mult || 1);
  }

  /**
   * 해방 일정 계산.
   * opts = {
   *   startDate: "YYYY-MM-DD"   계산 시작일(기본 오늘 · 2000~2100년 밖이면 오늘로 교정),
   *   heldTraces: number        현재 보유 흔적(비우면 estimateTraces 로 채운 뒤 0 으로 계산),
   *   monthlyInHeld: true       보유 흔적에 '이번 달 검은 마법사'가 이미 들어 있나
   *                             · 자동 계산 = true(자동 보유가 월간 1회를 포함)
   *                             · 직접 입력 = false(이번 달 검이 아직이면 시작일에 한 번 더 넣어요)
   *   stage: "hilla"            지금 진행 중인 퀘스트 단계(기본 반 레온 = 처음부터 6,500),
   *   genesisPass: true         제네시스 패스(3배),
   *   passEndDate: "2027-03-17"  패스 종료일,
   *   bosses: { lotus:{difficulty:"hard", party:1, clearedThisWeek:false}, ... ,
   *             blackmage:{difficulty:"hard", party:1, clearedThisWeek:false} }
   * }
   * 반환: { ok, remaining, weeklyGain, monthlyGain, mult, days, endDate, endLabel,
   *         weeks:[{date,label,weekly,monthly,gained,cumulative,remaining,mult}],
   *         perBoss:{id:흔적}, feasible, reason, totalNeeded, stageNeed }
   */
  function liberationCalc(opts) {
    opts = opts || {};
    /* 시작일이 시즌5 밖이면 경계로 당긴다 — 지난 시즌 시작일(2026-02-17)이 남아
       «2026년 2월 17일 해방» 처럼 지난 연도가 찍히던 문제 (v137 · 뮤즈 v136 P1) */
    var start0 = parseDate(libClampStart(opts.startDate, LIB_SEASON_START)) || todayLocal();
    /* ★ 예상 해방일은 «오늘»보다 앞설 수 없다 (P0 · 2026-12-18 뮤즈 v138)
       증상: 흔적 1,950/6,500(잔여 4,550)처럼 아직 수 주가 남았는데 예상 해방일이 «12/17(목)»
         (시즌 시작일 = 이미 지난 날)로 찍혔어요. 저장된 시작일이 어제·지난주면 그 날짜에
         첫 주 적립이 붙어 «지난 날짜»가 결과로 나왔어요.
       처치: 시작일이 오늘보다 앞서면 «오늘»부터 다시 센다 — 과거 날짜는 결과로 나오지 않고,
         남은 일수·주 수도 오늘 기준으로 센다(음수 없음). */
    var today0 = todayLocal();
    var start = (start0.getTime() < today0.getTime()) ? cloneDate(today0) : start0;
    var stageId = opts.stage || "van-leon";   /* 기본 = 퀘스트 처음(반 레온) */
    var pass = libPassAllowed(opts.genesisPass !== false);
    var passEnd = parseDate(opts.passEndDate || GENESIS_PASS_END);
    var mult0 = pass ? 3 : 1;
    /* 패스 종료일을 지난 시작일은 처음부터 1배 — 전에는 시작 주(firstWeek)만 무조건 3배여서
       패스 종료 뒤에 시작해도 첫 주만 3배로 계산됐다 (P0 · 2026-12-17) */
    var startMult = (passEnd && start.getTime() > passEnd.getTime()) ? 1 : mult0;
    var held = Math.max(0, int(opts.heldTraces, 0));
    /* 보유 흔적을 안 넘기면(다른 탭의 예상일 계산 등) 자동 추정값으로 채운다 —
       0으로 계산해 해방일이 뒤로 밀리는 것을 막는다(화면 간 날짜 불일치) */
    var autoHeld = (opts.heldTraces === undefined || opts.heldTraces === null || opts.heldTraces === "");
    if (autoHeld && typeof C5._libAutoHeld === "function") held = Math.max(0, int(C5._libAutoHeld(pass), 0));
    var stageNeed = libStageNeed(stageId);            /* 그 단계 하나가 요구하는 양 */
    var stageTotal = libRemainingTotal(stageId);       /* 그 단계부터 끝까지 남은 누적 */
    /* ★ 보유 흔적이 «지금 단계부터 끝까지»보다 많으면 단계를 앞으로 당긴다 (P0 · 2026-12-18)
       증상: 저장된 단계가 진 힐라(1,000)인데 보유 흔적이 1,950이면 6,500 중 4,550이 남았는데도
         남은 흔적 0 = «이번 단계 완료»로 계산돼 해방일이 시작일(과거)로 나왔어요.
       처치: 흔적은 쌓인 보유량이므로, 그 양이면 이미 지나온 단계를 건너뛰어 실제 진행 단계를
         다시 잡는다(반 레온 → … → 흔적이 남아 있는 단계). 6,500 이상이면 완전 완료. */
    if (held >= stageTotal) {
      for (var si = 0; si < LIB_STAGES.length; si++) {
        var totI = libRemainingTotal(LIB_STAGES[si].id);
        if (held < totI) { stageId = LIB_STAGES[si].id; stageNeed = libStageNeed(stageId); stageTotal = totI; break; }
      }
      if (held >= LIB_TOTAL) stageTotal = LIB_TOTAL;
    }
    var remaining = Math.max(0, stageTotal - held);

    var sel = opts.bosses || {};
    var perBoss = {}, weeklyGain = 0, monthlyGain = 0, weeklyCleared = {}, monthlyCleared = false;
    for (var i = 0; i < LIB_BOSSES.length; i++) {
      var b = LIB_BOSSES[i];
      var cfg = sel[b.id] || {};
      var diff = cfg.difficulty === null || cfg.difficulty === undefined ? null : normDiff(cfg.difficulty);
      if (diff === null || b.diffs[diff] == null) { perBoss[b.id] = 0; continue; }
      var gain = libPerBoss(b, diff, cfg.party, startMult);
      perBoss[b.id] = gain;
      if (b.cycle === "monthly") { monthlyGain += gain; monthlyCleared = !!cfg.clearedThisWeek; }
      else { weeklyGain += gain; weeklyCleared[b.id] = !!cfg.clearedThisWeek; }
    }

    var out = {
      ok: true, stage: stageId, stageNeed: stageTotal, stageNow: stageNeed, totalNeeded: stageTotal,
      heldTraces: held, autoHeld: autoHeld, mult: startMult, pass: pass, passEnd: ymd(passEnd),
      startDate: ymd(start), monthlyInHeld: opts.monthlyInHeld !== false,
      perBoss: perBoss, weeklyGain: weeklyGain, monthlyGain: monthlyGain,
      remaining: remaining, days: 0, endDate: ymd(start), endLabel: dateLabel(start),
      weeks: [], feasible: true, reason: ""
    };
    if (remaining <= 0) { out.reason = "이미 이번 단계 흔적을 다 모았어요."; return out; }
    if (weeklyGain <= 0 && monthlyGain <= 0) {
      out.feasible = false; out.days = null; out.endDate = null; out.endLabel = "계산 불가";
      out.reason = "격파할 보스를 하나 이상 골라야 해요."; return out;
    }

    /* 주차별 누적 표 + 완료 날짜
     * 규칙(메애기 계산기와 동일):
     *  - 이번 주 격파 체크가 없으면 시작 주에 바로 '주간' 몫을 받는다
     *  - 이후 매주 목요일 0시(주간 초기화)에 그 주 몫, 매월 1일 0시에 월간 몫
     *  - 패스 종료일을 지나면 배율이 1배로 떨어진다(시작일이 종료일 뒤면 첫 주부터 1배)
     *  ★ 월간(검은 마법사) — 매월 1회 정상 반영 (P0 · 2026-12-17)
     *    · 이번 달 검마를 아직 안 잡았으면 시작일부터 이번 달 몫 1회를 잡는다(시작일 = 이번 달 안).
     *    · '이번 달 격파'를 체크했으면 그 몫은 이미 보유(held)에 들어 있으므로 시작일에는 넣지 않아요.
     *    · 이후 매월 1일마다 한 번씩 들어가므로 투영 기간이 여러 달이어도 달마다 1회가 반영돼요.
     *    · 보유 흔적(자동 추정)에는 '진짜 격파한 것'만 넣는다 — 미격파 검마 1,800 선반영 제거(2026-12-17).
     */
    var cur = start, gained = 0, days = 0, weekly = 0, monthly = 0, rows = [];
    var firstWeek = 0, firstMonth = 0;
    for (var k = 0; k < LIB_BOSSES.length; k++) {
      var bb = LIB_BOSSES[k];
      if (bb.cycle === "monthly") continue;
      if (!weeklyCleared[bb.id]) firstWeek += perBoss[bb.id];
    }
    /* 이번 달 검은 마법사 — 아직 안 잡았어도 이번 달 안에 잡을 수 있으므로 시작일에 1회(매월 1회 규칙).
       '이번 달 격파' 체크분은 이미 held 에 들어 있다 → 이중 계산 금지. */
    if (!monthlyCleared) {
      var bm0 = libBoss("blackmage");
      firstMonth = libPerBoss(bm0, normDiff((sel.blackmage || {}).difficulty), (sel.blackmage || {}).party, startMult);
    }

    if (firstWeek || firstMonth) {
      gained += firstWeek + firstMonth;
      rows.push({ date: ymd(start), label: dateLabel(start) + (firstWeek && firstMonth ? " 주간+월간" : (firstWeek ? " 주간" : " 월간")),
        weekly: firstWeek, monthly: firstMonth,
        gained: firstWeek + firstMonth, cumulative: held + gained,
        remaining: Math.max(0, remaining - gained), mult: startMult, first: true });
      if (gained >= remaining) {
        out.days = 0; out.endDate = ymd(start); out.endLabel = dateLabel(start); out.weeks = rows;
        return out;
      }
    }

    var guard = 0;
    while (guard++ < 4000) {
      cur = addDays(cur, 1); days++;
      var m = passEnd && cur.getTime() > passEnd.getTime() ? 1 : mult0;
      weekly = 0; monthly = 0;
      if (cur.getDay() === 4) {                   /* 목요일 주간 초기화 */
        for (var j = 0; j < LIB_BOSSES.length; j++) {
          var bj = LIB_BOSSES[j];
          if (bj.cycle === "monthly") continue;
          weekly += libPerBoss(bj, normDiff((sel[bj.id] || {}).difficulty), (sel[bj.id] || {}).party, m);
        }
      }
      if (cur.getDate() === 1) {                  /* 매월 1일 월간 초기화 */
        var bm = libBoss("blackmage");
        monthly += libPerBoss(bm, normDiff((sel.blackmage || {}).difficulty), (sel.blackmage || {}).party, m);
      }
      if (weekly || monthly) {
        gained += weekly + monthly;
        var lbl = dateLabel(cur) + (weekly && monthly ? " 주간+월간" : (weekly ? " 주간" : " 월간"));
        rows.push({ date: ymd(cur), label: lbl, weekly: weekly, monthly: monthly,
          gained: weekly + monthly, cumulative: held + gained,
          remaining: Math.max(0, remaining - gained), mult: m });
        if (gained >= remaining) {
          out.days = days; out.endDate = ymd(cur); out.endLabel = dateLabel(cur); out.weeks = rows;
          return out;
        }
      }
    }
    out.feasible = false; out.days = null; out.endDate = null; out.endLabel = "계산 불가";
    out.reason = "4,000일 안에 끝나지 않아요. 보스 설정을 확인하세요.";
    out.weeks = rows;
    return out;
  }

  /* 주차 경과 계산: 시작일부터 오늘까지 지난 '완료된 주' 수 */
  function weeksBetween(startDate, now) {
    var s = parseDate(startDate), n = now ? parseDate(ymd(now)) : todayLocal();
    if (!s || !n || n.getTime() < s.getTime()) return 0;
    return Math.floor((n.getTime() - s.getTime()) / (7 * 24 * 3600 * 1000));
  }

  /**
   * 보유 흔적 자동 추정 (사용자가 입력하지 않았을 때 채워 넣는 값).
   *  · 넥슨 API 에는 보유 흔적 수치가 없다 → 이번 주 격파분(+과거 주차 가정)으로 추정해요.
   * opts = {
   *   liberation: api.data().liberation,        // app.py 가 내려주는 요약(있으면 최우선)
   *   scheduler:  api.data().scheduler,         // {cleared:["스우|hard", ...]}
   *   genesisPass: true,
   *   party: 1,                                  // 스케줄러에 인원이 없다 → 1인 가정
   *   weeks: undefined,                          // 명시하면 이 주차 수 사용
   *   startDate: "2026-12-17",                   // 퀘스트 시작일(주차 추정용)
   *   now: Date,
   *   cap: 6500,
   *   manual: number|null                        // 사용자가 직접 입력한 값(있으면 우선)
   *   monthlyTraces: number                      // (── 사용 안 함 — 호환용 필드. 미격파 검마를 보유에 선반영하지 않는다 · 2026-12-17)
   * }
   * · 보유 흔적 = 실제로 격파한 보스만: 이번 주 격파(weekly) × 주 가정(이번 주 포함 N주) + 월간 검마(cleared한 경우만) × 월 수
   *   → 미격파 검은 마법사 1,800 선반영 제거(2026-12-17). 이번 달 검마 몫은 일정(liberationCalc) 쪽의
   *     '매월 1회' 규칙으로만 들어가요.
   * 반환: { traces, weekly, monthly, weeks, source, basis, formula, assumed, items, capped }
   */
  function liberationEstimateTraces(opts) {
    opts = opts || {};
    var cap = opts.cap == null ? LIB_TOTAL : opts.cap;
    var manual = opts.manual;
    if (manual !== null && manual !== undefined && String(manual) !== "" && isFinite(Number(manual))) {
      return { traces: clamp(int(manual, 0), 0, cap), source: "manual", assumed: false,
        weekly: 0, monthly: 0, weeks: 0, months: 0, basis: "직접 입력값", formula: "직접 입력 " + comma(clamp(int(manual, 0), 0, cap)), items: [], capped: false };
    }
    var lib = opts.liberation || null;
    var sched = opts.scheduler || null;
    var pass = libPassAllowed(opts.genesisPass !== false) && !(lib && lib.pass === false);
    var mult = pass ? 3 : 1;
    if (pass && lib && lib.pass === true) mult = 3;
    var party = clamp(int(opts.party, 1) || 1, 1, 6);

    var items = [], weekly = 0, monthly = 0, source = "none";

    /* (1) app.py 가 이미 계산해 준 이번 주 격파분 */
    if (lib && lib.cleared && lib.cleared.length) {
      source = "liberation";
      for (var i = 0; i < lib.cleared.length; i++) {
        var rec = lib.cleared[i];
        var b = libBossByName(rec[0]);
        if (!b) continue;
        var g = int(rec[2], 0);
        /* rec[2] 는 app.py 가 캐릭터의 «대적자의 힘»(패스 보유)을 반영해 준 값이어요.
           v128 은 «일반 월드에는 패스가 없다»는 잘못된 전제로 이 값을 0 으로 지웠다 —
           공식 1.2.422 는 월드 제한이 없으므로 그대로 쓴다(v131). */
        /* 인원을 바꿔 계산하고 싶을 때를 위해 1인 기준값도 같이 보관 */
        var one = libPerBoss(b, normDiff(rec[1]), 1, mult);
        var val = party === 1 ? (g || one) : libPerBoss(b, normDiff(rec[1]), party, mult);
        items.push({ name: b.name, diff: normDiff(rec[1]), traces: val });
        if (b.cycle === "monthly") monthly += val; else weekly += val;
      }
    } else if (sched && sched.cleared && sched.cleared.length) {
      /* (2) 스케줄러 원본만 있을 때 직접 합산 */
      source = "scheduler";
      for (var j = 0; j < sched.cleared.length; j++) {
        var parts = String(sched.cleared[j]).split("|");
        var nm = parts[0], df = normDiff(parts[1]);
        var bb = libBossByName(nm);
        if (!bb) continue;
        var val2 = libPerBoss(bb, df, party, mult);
        if (!val2) continue;
        items.push({ name: bb.name, diff: df, traces: val2 });
        if (bb.cycle === "monthly") monthly += val2; else weekly += val2;
      }
    }

    var weeks = opts.weeks;
    if (weeks === null || weeks === undefined) {
      weeks = opts.startDate ? Math.max(1, weeksBetween(opts.startDate, opts.now) + 1) : 1;
    }
    weeks = clamp(int(weeks, 1) || 1, 1, 60);
    /* ★ 미격파 검은 마법사 1,800 선반영 제거 (P0 · 2026-12-17)
       · 전에는 monthlyTraces(설정 난이도 기준 흔적)를 격파 여부와 무관하게 보유에 더해
         시즌 1일차부터 보유 흔적이 1,800 이상으로 부풀었어요.
       · 이제 보유에는 cleared(실제 격파) 목록에 검은 마법사가 있을 때만 들어가요.
       · 주간도 '주 가정 = 이번 주 포함 N주'로 정의한다(1 = 이번 주만).
         예전에는 저장된 주 가정 4가 시즌 1일차에도 그대로 적용됐다(4주 격파 선반영). */
    var months = monthly > 0 ? Math.max(1, Math.round(weeks / 4.345)) : 0;
    var raw = weekly * weeks + monthly * months;
    var capped = raw > cap;
    var traces = Math.min(cap, raw);
    var basis = source === "none"
      ? "이번 주 격파 기록 없음 — 격파 체크·스케줄러 0건(보유 0)"
      : "이번 주 격파 " + items.length + "종 × " + party + "인" + (mult === 3 ? " × 패스 3배" : "")
        + " = 주 " + comma(weekly) + (monthly ? " · 월간 검은 마법사 " + comma(monthly) + "(격파 확인)" : " · 월간 검은 마법사 0")
        + (weeks > 1 ? " · " + weeks + "주 가정(이번 주 포함)" : "");
    /* 화면에 그대로 쓰는 계산식 — 자동 보유가 어떻게 나왔는지 (P1 · 2026-12-17 트랙2 정리)
       · 전에는 '이번 주 격파 0종 × 1인 × 패스 3배 = 주 0 · 월간 검은 마법사 1,800(격파 확인)'처럼
         주간 0과 월간 1,800이 한 줄에 붙어, 격파 0종인데 1,800이 보유로 잡힌 것처럼 읽혔어요.
       · 이제 주간·월간을 줄을 나눠 적고, 월간은 미격파·미체크면 '0'으로 적어요.
       · 주 가정 N주는 이번 주를 포함한 주 수다(N=1 → 이번 주만). */
    var formula = "주간 흔적: 격파 " + items.length + "종 × " + party + "인" + (mult === 3 ? " × 패스 3배" : "")
      + " = " + comma(weekly) + " × " + weeks + "주(이번 주 포함) = " + comma(weekly * weeks)
      + "<br>월간 흔적: " + (monthly
        ? "검은 마법사 " + comma(monthly) + "(패스 3배 포함) × " + months + "개월 = " + comma(monthly * months)
        : "검은 마법사 격파 체크 없음 = 0")
      + "<br><b>보유 흔적 = " + comma(traces) + "</b>" + (capped ? " (6,500 상한 적용)" : "");
    return { traces: traces, weekly: weekly, monthly: monthly, weeks: weeks, months: months, source: source,
      weeksNote: "이번 주 포함", basis: basis, formula: formula, assumed: true, items: items, capped: capped };
  }

  /* ═══════════════════════════════════════════════════════════════════════
   * 2. 챌섭 시즌5 — 레벨 미션 · 보스 미션 · 티어
   * ═══════════════════════════════════════════════════════════════════════ */

  /* 레벨별 경험치 단계(추가 미션 칸) */
  function levelSteps(level) {
    if (level >= 290 && level < 295) return [0, 20, 40, 60, 80];
    if (level >= 285 && level < 290) return [0, 50];
    return [0];
  }
  function levelRowReward(level, exp) {
    if (level === 260) return { point: 3000, coin: 3000 };
    if (level < 270) return { point: 300, coin: 300 };
    if (level < 275) return { point: 700, coin: 500 };
    if (level < 280) return { point: 1000, coin: 700 };
    if (level < 285) return { point: 1500, coin: 1000 };
    if ((level === 285 || level === 290) && exp === 0) return { point: 2000, coin: 1000 };
    if (level < 290) return { point: 1000, coin: 700 };
    if (level < 293 || (level === 293 && exp === 0)) return { point: 600, coin: 400 };
    if (level < 295) return { point: 800, coin: 500 };
    return { point: 1000, coin: 500 };
  }
  var LEVEL_ROWS = (function () {
    var rows = [];
    for (var lv = 260; lv <= 295; lv++) {
      var steps = levelSteps(lv);
      for (var i = 0; i < steps.length; i++) {
        var r = levelRowReward(lv, steps[i]);
        rows.push({ level: lv, exp: steps[i], point: r.point, coin: r.coin });
      }
    }
    return rows;
  })();

  /* 보스 미션 21종 — diffs: [난이도, 포인트, 코인, 상급코인] (오름차순) */
  var CW_BOSSES = [
    { id: "zakum", name: "자쿰", diffs: [["chaos", 100, 100, 0]] },
    { id: "magnus", name: "매그너스", diffs: [["hard", 250, 200, 0]] },
    { id: "vellum", name: "벨룸", diffs: [["chaos", 250, 200, 0]] },
    { id: "papulatus", name: "파풀라투스", diffs: [["chaos", 300, 200, 0]] },
    { id: "lotus", name: "스우", diffs: [["normal", 400, 200, 0], ["hard", 1500, 400, 0], ["extreme", 15000, 5000, 80]] },
    { id: "damien", name: "데미안", diffs: [["normal", 400, 200, 0], ["hard", 1500, 400, 0]] },
    { id: "guardian-angel-slime", name: "가엔슬", diffs: [["normal", 500, 200, 0], ["chaos", 2500, 600, 0]] },
    { id: "lucid", name: "루시드", diffs: [["easy", 500, 200, 0], ["normal", 1000, 300, 0], ["hard", 2000, 600, 0]] },
    { id: "will", name: "윌", diffs: [["easy", 500, 200, 0], ["normal", 1000, 300, 0], ["hard", 2500, 600, 0]] },
    { id: "giant-monster-gloom", name: "더스크", diffs: [["normal", 1000, 300, 0], ["chaos", 2500, 600, 0]] },
    { id: "verus-hilla", name: "진 힐라", diffs: [["normal", 2000, 600, 0], ["hard", 3000, 1000, 0]] },
    { id: "guard-captain-darknell", name: "듄켈", diffs: [["normal", 1000, 300, 0], ["hard", 3000, 1000, 0]] },
    { id: "meilin", name: "메이린", diffs: [["normal", 1000, 300, 0]] },
    { id: "black-mage", name: "검은 마법사", diffs: [["hard", 6000, 1400, 20]] },
    { id: "chosen-seren", name: "세렌", diffs: [["normal", 6000, 1400, 20], ["hard", 8000, 2500, 30]] },
    { id: "kalos-the-guardian", name: "칼로스", diffs: [["easy", 7000, 2000, 25], ["normal", 10000, 3500, 60]] },
    { id: "the-first-adversary", name: "대적자", diffs: [["easy", 7000, 2000, 25], ["normal", 12000, 4000, 70]] },
    { id: "kaling", name: "카링", diffs: [["easy", 9000, 3000, 40]] },
    { id: "bellona", name: "벨로나", diffs: [["easy", 9000, 3000, 40]] },
    { id: "radiant-ominous-star", name: "찬란한 흉성", diffs: [["normal", 15000, 5000, 80]] },
    { id: "hilde", name: "힐데", diffs: [["normal", 5000, 1200, 10], ["hard", 9000, 3000, 40], ["extreme", 13000, 5000, 80]] }
  ];

  /* 티어 — 힐데 조건(hilde)을 못 채우면 그 티어는 잠긴다 */
  var CW_TIERS = [
    { n: 1, id: "bronze", name: "브론즈", point: 5000 },
    { n: 2, id: "silver", name: "실버", point: 10000 },
    { n: 3, id: "gold", name: "골드", point: 15000 },
    { n: 4, id: "platinum", name: "플래티넘", point: 20000 },
    { n: 5, id: "emerald", name: "에메랄드", point: 30000 },
    { n: 6, id: "sapphire", name: "사파이어", point: 40000 },
    { n: 7, id: "diamond", name: "다이아몬드", point: 50000 },
    { n: 8, id: "master", name: "마스터", point: 70000, hilde: "normal" },
    { n: 9, id: "grandmaster", name: "그랜드마스터", point: 110000, hilde: "hard" },
    { n: 10, id: "challenger", name: "챌린저", point: 150000, hilde: "extreme" }
  ];
  var CW_HILDE_ORDER = ["normal", "hard", "extreme"];
  var CW_HILDE_LABEL = { normal: "힐데(노멀)", hard: "힐데(하드)", extreme: "힐데(익스트림)" };
  /* 보스별 입장 레벨 — 넥슨 공홈 「보스별 주요 보상」 표(2026-12 기준)와
     1.2.422 본서버(메이린 270→235)을 따러요. 보스 몬스터 '레벨'과 다르다:
     · 듄켈은 보스 레벨 265지만 **입장 레벨은 255** — Lv.260 캐릭터도 입장할 수 있다
     · 가엔슬은 노멀·카오스 모두 Lv.190부터 (보스 레벨 220/250)
     · 힐데는 챌린저스 전용 시즌 보스 — 노멀 270 · 하드 280 · 익스트림 285
     목표 루트가 입장할 수 없는 보스를 넣지 않도록 여기 값을 하나만 써요. */
  var CW_BOSS_LV = {
    zakum: { chaos: 90 },
    magnus: { hard: 175 },
    vellum: { chaos: 180 },
    papulatus: { chaos: 135 },
    lotus: { normal: 190, hard: 190, extreme: 190 },
    damien: { normal: 190, hard: 190 },
    "guardian-angel-slime": { normal: 190, chaos: 190 },
    lucid: { easy: 220, normal: 220, hard: 220 },
    will: { easy: 235, normal: 235, hard: 235 },
    "giant-monster-gloom": { normal: 245, chaos: 245 },
    "verus-hilla": { normal: 250, hard: 250 },
    "guard-captain-darknell": { normal: 255, hard: 255 },
    /* 메이린 노멀 — 보스 레벨은 235(1.2.422 270→235)지만 **입장 레벨은 260**이에요.
       전에는 보스 레벨을 그대로 입장 레벨로 써서 Lv.235부터 들어가는 것처럼 계산됐다 (v125) */
    meilin: { normal: 260 },
    "black-mage": { hard: 255 },
    "chosen-seren": { normal: 260, hard: 260 },
    "kalos-the-guardian": { easy: 265, normal: 265 },
    "the-first-adversary": { easy: 270, normal: 270 },
    kaling: { easy: 275 },
    bellona: { easy: 280 },
    "radiant-ominous-star": { normal: 280 },
    hilde: { normal: 270, hard: 280, extreme: 285 }
  };
  /* 그 보스·난이도의 입장 레벨 — 표에 없으면 0(모름) */
  function cwEnterLv(id, diff) {
    var m = CW_BOSS_LV[id];
    if (!m) return 0;
    if (diff && m[diff] != null) return num(m[diff], 0);
    var lo = 0, k;
    for (k in m) if (Object.prototype.hasOwnProperty.call(m, k)) { var v = num(m[k], 0); if (!lo || v < lo) lo = v; }
    return lo;
  }
  /* 그 난이도에 입장할 수 있는가 — level 이 0/모름이면 막지 않는다 */
  function cwCanEnter(id, diff, level) {
    var need = cwEnterLv(id, diff);
    if (!need || !(level > 0)) return true;
    /* ★ 하한 경계 포함 — 지금 레벨이 곧 입장 레벨이면 **들어갈 수 있다** (v129 검증)
       · 입장 레벨 = 목표 레벨인 경우(예: Lv.270 에서 힐데 노멀 270 · Lv.285 에서 익스트림 285) 는
         입장 가능이어요. '<' 로 비교하면 같은 레벨이 막펴요.
       · 스우·데미안처럼 «보스 레벨»(210)과 «입장 레벨»(190)이 다른 보스가 있다 —
         여기서 쓰는 값은 CW_BOSS_LV 의 입장 레벨뿐이다(보스 레벨을 게이트로 쓰지 않아요). */
    return level >= need;   /* 하한 경계 포함(정확히 그 레벨에 입장 가능) */
  }
  /* 게이트 판정에 쓸 레벨 — 목표 레벨이 비어 있으면 캐릭터 레벨로 보정한다 (v123 · 2026-12-17)
     · 전에는 level 0/모름이면 cwCanEnter 가 전부 통과시켜, 레벨 칸을 비우거나 초기화한 뒤
       Lv.270·275·280 보스(대적자·카링·벨로나)가 총점에 그대로 들어갔다 (P1 · 초기화 후 Lv.0 계산 방지) */
  function cwGateLevel(level) {
    var n = int(level, 0);
    if (n > 0) return { level: n, unknown: false };
    var cl = 0;
    try { cl = C5._charLevel ? int(C5._charLevel(), 0) : 0; } catch (e) { cl = 0; }
    if (!cl) {
      /* mount 전(_api 없음)에도 캐릭터 레벨을 볼 수 있게 CH5 상태를 직접 본다 */
      try {
        var d = root.CH5 && root.CH5.state ? root.CH5.state.data : null;
        if (d && d.basic && d.basic.character_level) cl = int(d.basic.character_level, 0);
        else if (d && d.level) cl = int(d.level, 0);
      } catch (e2) { cl = 0; }
    }
    if (cl > 0) return { level: cl, unknown: false, fromChar: true };
    return { level: 0, unknown: true };
  }
  /* 타일은 좁아 약칭을 쓰고, 팝오버·설명에는 정식 이름을 병기한다 */
  var CW_FULLNAME = { "가엔슬": "가디언 엔젤 슬라임(가엔슬)" };
  function cwFullName(b) { return (b && CW_FULLNAME[b.name]) || (b ? b.name : ""); }
  /* 한국어 보스 표기(«하드 스우»·«카오스 가엔슬»·«익스트림 스우» 등 DK.BOSSES 이름) → **입장 레벨** (v129)
     · 다른 화면(보스컷 표)이 «보스 몬스터 레벨»을 입장 레벨로 쓰는 표를 바로잡을 때 쓰는 한 곳이어요.
     · 난이도 접두(노멀·노말·하드·카오스·익스트림·이지)를 떼고 cwEnterLv 로 값을 낸다 — 표에 없는 보스는 0.
     · 스우·데미안은 **보스 레벨 210 · 입장 레벨 190** 이라 이 함수가 190 을 돌려줘요. */
  var CW_KR_DIFF = { "노멀": "normal", "노말": "normal", "하드": "hard", "카오스": "chaos", "익스트림": "extreme", "이지": "easy" };
  var CW_KR_NAME = {
    "스우": "lotus", "데미안": "damien", "가엔슬": "guardian-angel-slime", "루시드": "lucid", "윌": "will",
    "더스크": "giant-monster-gloom", "진 힐라": "verus-hilla", "듄켈": "guard-captain-darknell",
    "검은 마법사": "black-mage", "세렌": "chosen-seren", "칼로스": "kalos-the-guardian",
    "대적자": "the-first-adversary", "카링": "kaling", "벨로나": "bellona",
    "흉성": "radiant-ominous-star", "착란한 흉성": "radiant-ominous-star", "메이린": "meilin", "힐데": "hilde",
    "자쿰": "zakum", "매그너스": "magnus", "벨룸": "vellum", "파풀라투스": "papulatus"
  };
  function cwEnterLvKr(name) {
    var s = String(name || "").trim();
    if (!s) return 0;
    var diff = "", nm = s, sp = s.split(/\s+/);
    if (sp.length > 1 && CW_KR_DIFF[sp[0]]) { diff = CW_KR_DIFF[sp[0]]; nm = sp.slice(1).join(" "); }
    var id = CW_KR_NAME[nm];
    if (!id) return 0;
    return cwEnterLv(id, diff || null);
  }
  /* 보스별 '입장 조건' 한 줄 — 보스 툴팁에 그대로 적는다 (v125 · 2026-12-17)
     · 메이린: 챌린저스 월드(또는 아이템 버닝 미션) 진행 중인 캐릭터만 입장 · Lv.260
     · 가엔슬: 노멀·카오스 모두 입장 Lv.190 — 보스 레벨(285)과 다르다
     · v138: 화면 문구의 난이도 이름을「노멀」로 통일(「노말」은 예전 저장값·API 값을 읽을 때만 써요) */
  var CW_BOSS_NOTE = {
    meilin: "챌린저스 월드 또는 아이템 버닝 미션 진행 중 캐릭터만 입장",
    "guardian-angel-slime": "노멀·카오스 모두 입장 Lv.190 — 보스 레벨과 다르게 본다",
    /* v129 (2026-12-17 뮤즈 v128 점검 P1) — 스우·데미안의 «보스 레벨 210» 을 입장 레벨로 오해해
       «Lv.210 캐릭터가 입장 Lv.210 보스에 못 들어간다» 로 읽히던 문제.
       공식(인게임 보스 정보·「보스별 주요 보상」) 기준 **최저 입장 가능 레벨은 노멀·하드 모두 190**이고
       210은 보스 몬스터 레벨이어요. 입장 판정은 cwCanEnter(입장 Lv. 기준 · 하한 포함)만 써요. */
    lotus: "노멀·하드·익스트림 모두 입장 Lv.190 — 보스 레벨 210과 다르게 본다",
    damien: "노멀·하드 모두 입장 Lv.190 — 보스 레벨 210과 다르게 본다"
  };
  /* v193 — 주간 성장 미션 코인 = 챌린저스 코인 1,500/주 (인게임 「주간/시즌미션」 확인 · IMG_4887 · IMG_4890)
     · 주간 성장 미션은 포인트 보상이 없어요(0점) — v152 의 «주 500점» 가정은 폐지했어요
     · 주 1회 × 최대 13주 = 19,500 */
  var CW_WEEKLY_COIN = 1500;
  var CW_SEASON_WEEKS = 13;
  var CW_SEASON_START = [2026, 11, 17];
  /* 주간 · 시즌 미션 코인 최대치 — 레벨 미션 + 보스 미션 코인과 '따로' 쌓인다
     · 주간 성장 미션 13주 × 1,500 = 19,500 + 시즌 미션 15,400 = 34,900 (공식 표 교차검증) */
  var CW_MISSION_COIN_WEEKLY = CW_SEASON_WEEKS * CW_WEEKLY_COIN;
  var CW_MISSION_COIN_SEASON = 15400;
  var CW_MISSION_COIN = CW_MISSION_COIN_WEEKLY + CW_MISSION_COIN_SEASON;
  function cwWeekNow() {
    try {
      var D = root.C5_TAB_DASH;
      if (D && typeof D.weeklyMissionInfo === "function") {
        var w = D.weeklyMissionInfo();
        if (w && typeof w.weeks === "number") return clamp(int(w.weeks, 0), 0, CW_SEASON_WEEKS);
      }
    } catch (e) {}
    try {
      var now = new Date();
      var t = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      var s0 = new Date(CW_SEASON_START[0], CW_SEASON_START[1], CW_SEASON_START[2]);
      var diff = Math.floor((t.getTime() - s0.getTime()) / 86400000);
      if (diff < 0) return 0;
      return Math.min(CW_SEASON_WEEKS, Math.floor(diff / 7) + 1);
    } catch (e2) { return 0; }
  }
  C5.cwWeekNow = cwWeekNow;
  C5._CW_WEEKLY_COIN = CW_WEEKLY_COIN;
  C5._CW_SEASON_WEEKS = CW_SEASON_WEEKS;
  /* 상급 코인 시즌 상한(이론값) — 모든 보스 미션을 최고 난이도로 다 잡았을 때. 루트별 획득과 구분해서 쓴다 */
  var CW_ADV_MAX = 620;
  var CW_SUPER = { name: "슈퍼챌린저", note: "챌린저스1~3 월드 999위, 챌린저스4 월드 50위까지 랭킹으로 부여(점수 아님)" };

  /* 빠른 설정 — 메애기 시즌5 계산기 프리셋 그대로 + 목표 티어별 최소 비용 루트(37차)
     · 2026-12-17 수정: 마스터 프리셋은 Lv.280이면 68,400점이라 다이아로 떨어졌다(1,600 부족)
       → c5_goal 의 마스터 최소 조합과 같은 Lv.282(71,400점 · 힐데 노멀 게이트 충족)로 맞춘다
     · note = 그 프리셋이 도달하는 점수와 게이트(버튼 title·아래 캡션에 그대로 써요) */
  var CW_PRESET_BOSSES = {
    /* 에메랄드 30,000 — Lv.260 3,000 + 하드 7종·카더스크 23,800 + 가엔슬 카오스 3,000 + 잡보스 900 + 메이린 1,000 = 31,700 */
    emerald: { zakum: "chaos", magnus: "hard", vellum: "chaos", papulatus: "chaos",
      lotus: "hard", damien: "hard", "guardian-angel-slime": "chaos", lucid: "hard", will: "hard",
      "giant-monster-gloom": "chaos", "verus-hilla": "hard", "guard-captain-darknell": "hard", meilin: "normal" },
    /* 다이아 50,000 — Lv.275 10,200 + 에메랄드 조합 28,700 + 검마 하드 6,000 + 세렌 노멀 6,000 = 50,900 */
    diamond: { zakum: "chaos", magnus: "hard", vellum: "chaos", papulatus: "chaos",
      lotus: "hard", damien: "hard", "guardian-angel-slime": "chaos", lucid: "hard", will: "hard",
      "giant-monster-gloom": "chaos", "verus-hilla": "hard", "guard-captain-darknell": "hard", meilin: "normal",
      "black-mage": "hard", "chosen-seren": "normal" },
    master: { zakum: "chaos", magnus: "hard", vellum: "chaos", papulatus: "chaos", lotus: "hard", damien: "hard",
      "guardian-angel-slime": "chaos", lucid: "hard", will: "hard", "giant-monster-gloom": "chaos",
      "verus-hilla": "hard", "guard-captain-darknell": "hard", meilin: "normal", "black-mage": "hard",
      "chosen-seren": "normal", "kalos-the-guardian": "easy", hilde: "normal" }
  };
  var CW_PRESETS = (function () {
    var master = CW_PRESET_BOSSES.master;
    var grand = {};
    var chall = {};
    var k;
    for (k in master) grand[k] = master[k];
    grand["chosen-seren"] = "hard"; grand["the-first-adversary"] = "easy"; grand["kaling"] = "easy";
    grand["bellona"] = "easy"; grand.hilde = "hard";
    for (k in grand) chall[k] = grand[k];
    chall["kalos-the-guardian"] = "normal"; chall["the-first-adversary"] = "normal"; chall.hilde = "extreme";
    return {
      emerald: { key: "emerald", label: "에메랄드 · Lv.260", level: 260, exp: 0, bosses: CW_PRESET_BOSSES.emerald,
        note: "31,700점 · 에메랄드 30,000 (게이트 없음)" },
      diamond: { key: "diamond", label: "다이아 · Lv.275", level: 275, exp: 0, bosses: CW_PRESET_BOSSES.diamond,
        note: "50,900점 · 다이아 50,000 (게이트 없음)" },
      master: { key: "master", label: "마스터 · Lv.282", level: 282, exp: 0, bosses: master,
        note: "71,400점 · 마스터 70,000 + 힐데 노멀 1인 (Lv.282 기준 · 목표 레벨 Lv.282)" },
      gm281: { key: "gm281", label: "281+그마", level: 281, exp: 0, bosses: grand,
        note: "111,900점 · 그랜드마스터 110,000 + 힐데 하드 1인" },
      gm285: { key: "gm285", label: "285+그마", level: 285, exp: 0, bosses: grand,
        note: "118,400점 · 그랜드마스터 110,000 + 힐데 하드 1인" },
      challenger: { key: "challenger", label: "챌린저 · Lv.285", level: 285, exp: 0, bosses: chall,
        note: "153,400점 · 챌린저 150,000 + 힐데 익스트림 1인" },
      reset: { key: "reset", label: "초기화", level: 0, exp: 0, bosses: {} }
    };
  })();

  function cwBoss(id) {
    for (var i = 0; i < CW_BOSSES.length; i++) if (CW_BOSSES[i].id === id) return CW_BOSSES[i];
    return null;
  }
  /* 빠른 설정의 목표 점수 — 티어 표(CW_TIERS)에서 온다 */
  var CW_PRESET_TARGET = { emerald: 30000, diamond: 50000, master: 70000, gm281: 110000, gm285: 110000, challenger: 150000 };
  function cwTierNameOf(pt) {
    var nm = "";
    for (var i = 0; i < CW_TIERS.length; i++) if (CW_TIERS[i].point <= pt) nm = CW_TIERS[i].name;
    return nm;
  }
  /**
   * 빠른 설정을 그 목표 레벨에서 **입장할 수 있는 보스만**으로 정리하고, 빠진 만큼을 대체로 재계산해요.
   * (P0 · 2026-12-17 트랙2 — 티어 루트가 입장 레벨을 무시하던 문제)
   * 반환: { key, level, exp, bosses, note, total, tier, target, dropped:[], added:[], short }
   */
  function cwPresetFor(key) {
    var p = CW_PRESETS[key];
    if (!p) return null;
    var target = CW_PRESET_TARGET[key] || 0;
    if (key === "reset") return { key: key, level: 0, exp: 0, bosses: {}, note: p.note || "", total: 0, target: 0, dropped: [], added: [], short: 0 };
    var lv = num(p.level, 0), sel = {}, dropped = [], id, d;
    for (id in p.bosses) {
      if (!Object.prototype.hasOwnProperty.call(p.bosses, id)) continue;
      d = p.bosses[id];
      if (cwCanEnter(id, d, lv)) sel[id] = d;
      else dropped.push({ id: id, name: (cwBoss(id) || {}).name || id, diff: d, needLv: cwEnterLv(id, d) });
    }
    var res = challengersCalc({ level: lv, exp: p.exp || 0, bosses: sel });
    var added = [];
    /* 빠진 보스 때문에 목표 미달이면 — 입장할 수 있는 보스 중 가장 점수가 큰 것으로 대체 */
    var guard = 0;
    while (target && res.totalPoint < target && guard++ < 40) {
      var best = null;
      for (var i2 = 0; i2 < CW_BOSSES.length; i2++) {
        var b2 = CW_BOSSES[i2];
        if (sel[b2.id]) continue;
        var curIdx = -1;
        var useIdx = -1;
        for (var k2 = b2.diffs.length - 1; k2 > curIdx; k2--) {
          if (cwCanEnter(b2.id, b2.diffs[k2][0], lv)) { useIdx = k2; break; }
        }
        if (useIdx < 0) continue;
        var gain = 0;
        for (var m2 = curIdx + 1; m2 <= useIdx; m2++) gain += b2.diffs[m2][1];
        if (gain <= 0) continue;
        if (!best || gain > best.gain) best = { id: b2.id, name: b2.name, diff: b2.diffs[useIdx][0], idx: useIdx, gain: gain };
      }
      if (!best) break;
      sel[best.id] = best.diff;
      added.push(best);
      res = challengersCalc({ level: lv, exp: p.exp || 0, bosses: sel });
    }
    var short = Math.max(0, target - res.totalPoint);
    var parts = [];
    var tgtName = cwTierNameOf(target) || "목표";
    var gotName = res.tier ? res.tier.name : cwTierNameOf(res.totalPoint);
    parts.push(tgtName + (target ? " " + comma(target) + "점" : ""));
    parts.push("이 조합 " + comma(res.totalPoint) + "점" +
      (target && res.totalPoint >= target ? " (+여유 " + comma(res.totalPoint - target) + ")"
        : (short ? " · " + comma(short) + "점 부족" + (gotName && gotName !== tgtName ? " (지금 " + gotName + ")" : "") : "")));
    if (dropped.length) {
      parts.push("Lv." + lv + "에서 입장 불가로 빠짐: " + dropped.map(function (x) { return x.name + "(" + diffLabel(x.diff) + ") 입장 Lv." + x.needLv; }).join(" · "));
    }
    if (added.length) parts.push("대체 추가: " + added.map(function (x) { return x.name + " " + diffLabel(x.diff); }).join(" · "));
    return { key: key, level: lv, exp: p.exp || 0, bosses: sel, note: parts.join(" · "),
      total: res.totalPoint, tier: res.tier, target: target, dropped: dropped, added: added, short: short };
  }
  /* 입장 레벨이 막는 보스 목록 — 화면 경고용 */
  function cwLockedFor(bosses, level) {
    var out = [], i;
    for (i = 0; i < CW_BOSSES.length; i++) {
      var b = CW_BOSSES[i], d = (bosses || {})[b.id];
      if (!d) continue;
      if (!cwCanEnter(b.id, d, level)) out.push({ id: b.id, name: b.name, diff: d, needLv: cwEnterLv(b.id, d) });
    }
    return out;
  }
  /* ── 입장 레벨 미달 보스는 **체크를 걷어낸다(선택값은 기억)** (v136 · 2026-12-17 트랙2) ──────
     증상(뮴즈 v134 P1): 목표 레벨을 Lv.260 으로 낮춰도 벨로나(입장 Lv.280)·대적자(Lv.270) 가
       **체크(✓)된 채로 총점에서만 빠져** 남았다 — 타일에는 ✓, 합계에는 0점, 경고는 따로라
       «체크했는데 왜 0점이지» 로 읽혔다(뮴즈·투스 합의: 레벨 미달 시 해제 또는 체크 제외).
     처방: **체크만 걷어낸다**(선택값은 지우지 않아요).
       · 왜 지우지 않는가 — 이 계산기는 «목표 레벨을 올렸을 때의 계획»을 세우는 도구어요.
         Lv.260 에서 잡은 벨로나 계획을 지워 버리면 Lv.280 이 되는 순간 다시 골라야 하고,
         게이트(힐데) 사유도 «미선택»으로 둔갑해 레벨 때문에 막혔다는 사실이 사라진다
         (track2_v125 회귀: «입장 Lv.270 미달» 이 «미선택» 이 되면 안 돼요).
       · 그래서 화면에서만 «체크 없음 + Lv.N 필요» 로 그리고, 합계에서 빠지는 이유는 아래
         경고 줄이 «점수·코인 합계에서 뺐어요 · 선택은 기억해요» 로 밝혀요. */
  /* 힐데 게이트 — ① 그 난이도를 골랐고 ② 그 난이도에 입장할 레벨이어야 통과한다 (P0 · 2026-12-17 트랙2)
     전에는 난이도 선택만 봐서, Lv.260 으로 목표를 낮춰도 힐데 '익스트림 1인 ✓'가 그대로 유지되어
     실제로는 잡을 수 없는 티어를 달성 가능으로 표시했어요. */
  function cwHildeGateOk(need, have, level) {
    if (!need) return true;
    var hi = CW_HILDE_ORDER.indexOf(need);
    var ha = CW_HILDE_ORDER.indexOf(have || "");
    if (ha < 0 || ha < hi) return false;
    return cwCanEnter("hilde", need, level);
  }
  /* 게이트가 막힌 이유를 세 갈래로 나누어 적는다 (P1 · 2026-12-17 v124)
     · 난이도 미선택 / 입장 레벨 부족 / 1인 격파 미완료 — 전에는 모두 '1인 필요'로 뭉쳐 있었다 */
  function gateWhyText(need, have, level) {
    need = need || "normal";
    var label = esc(CW_HILDE_LABEL[need] || "");
    var hi = CW_HILDE_ORDER.indexOf(need);
    var ha = CW_HILDE_ORDER.indexOf(have || "");
    var needLv = cwEnterLv("hilde", need);
    if (!have || ha < 0) return '힐데 난이도가 <b>미선택</b>이에요 — 보스 탭에서 힐데 <b>' + label + ' 1인</b>으로 골라야 통과해요';
    if (needLv && num(level, 0) > 0 && num(level, 0) < needLv) {
      return '힐데 <b>' + label + ' 입장 Lv.' + needLv + '</b> 필요 — 지금 <b>Lv.' + level + '</b>이라 입장할 수 없어요';
    }
    if (ha < hi) return '힐데 <b>' + label + ' 1인</b> 격파가 필요해요 — 지금 선택은 <b>' + esc(CW_HILDE_LABEL[have] || have) + '</b>';
    return '힐데 <b>' + label + ' 1인</b> 격파가 확인되지 않았어요';
  }
  /* 게이트가 막힌 **실제 이유 하나만** — 판정 순서(미선택 → 입장 레벨 → 난이도)와 같은 순서로 고른다
     (v125 · 2026-12-17)
     · 전에는 게이트 줄이 「1인 ✗ · 입장 Lv.270 · 지금 Lv.260」처럼 **미선택과 레벨 미달을 한꺼번에**
       적어, 난이도를 안 골랐다는 사실이 레벨 경고에 묻혔어요. 이제 그 티어를 막은 첫 번째 이유만 적어요. */
  function gateWhyShort(need, have, level) {
    need = need || "normal";
    var hi = CW_HILDE_ORDER.indexOf(need);
    var ha = CW_HILDE_ORDER.indexOf(have || "");
    if (ha < 0) return "미선택";
    var needLv = cwEnterLv("hilde", need);
    var lv = num(level, 0);
    if (needLv && lv > 0 && lv < needLv) return "입장 Lv." + needLv + " 미달(지금 Lv." + lv + ")";
    if (ha < hi) return "지금 선택은 " + (CW_HILDE_LABEL[have] || have);
    return "1인 격파 미확인";
  }
  function cwDiffIndex(boss, diff) {
    for (var i = 0; i < boss.diffs.length; i++) if (boss.diffs[i][0] === diff) return i;
    return -1;
  }
  function cwLevelSum(level, exp) {
    var p = 0, c = 0;
    for (var i = 0; i < LEVEL_ROWS.length; i++) {
      var r = LEVEL_ROWS[i];
      if (r.level < level || (r.level === level && r.exp <= num(exp))) { p += r.point; c += r.coin; }
    }
    return { point: p, coin: c };
  }
  function levelPoints(level, exp) { return cwLevelSum(int(level), num(exp)).point; }

  /**
   * 챌섭 시즌5 포인트/코인/티어 계산.
   * opts = { level: 282, exp: 0, bosses: { lotus:"hard", hilde:"normal", ... } }
   *  · bosses 값이 null/없으면 미격파. 난이도는 그 이하 난이도까지 자동 완료로 합산돼요.
   *  · v193 — 주간 성장 미션은 포인트 0점(챌린저스 코인 1,500/주)이라 총점 = 레벨 점수 + 보스 점수예요.
   * 반환: { level:{point,coin}, boss:{point,coin,advancedCoin}, totalPoint, totalCoin,
   *         totalAdvancedCoin, tier, nextTier, blocked, tiers:[...], max }
   */
  function challengersCalc(opts) {
    opts = opts || {};
    var level = clamp(int(opts.level, 0), 0, 295);
    var gl = cwGateLevel(level);
    var gateLv = gl.level;   /* 입장 게이트를 볼 레벨 — 비어 있으면 캐릭터 레벨 */
    var exp = clamp(num(opts.exp, 0), 0, 99.999);
    var lvSum = level < 260 ? { point: 0, coin: 0 } : cwLevelSum(level, exp);
    var sel = opts.bosses || {};
    var bPoint = 0, bCoin = 0, bAdv = 0, rows = [], lockRows = [];
    for (var i = 0; i < CW_BOSSES.length; i++) {
      var b = CW_BOSSES[i];
      var d = sel[b.id];
      var idx = d ? cwDiffIndex(b, d) : -1;
      if (idx < 0) {
        rows.push({ id: b.id, name: b.name, diff: null, point: 0, coin: 0, advancedCoin: 0, needLv: cwEnterLv(b.id, null), locked: false });
        continue;
      }
      var p = 0, c = 0, a = 0;
      for (var j = 0; j <= idx; j++) { p += b.diffs[j][1]; c += b.diffs[j][2]; a += b.diffs[j][3]; }
      var needLv = cwEnterLv(b.id, b.diffs[idx][0]);
      var locked = !cwCanEnter(b.id, b.diffs[idx][0], gateLv);
      /* ★ 입장할 수 없는 보스는 점수·코인 합계에서 뺐다 (P0 · 2026-12-17 트랙2)
         전에는 '점수에는 들어 있지만 실제로는 못 잡아요'라고 경고만 하고 그대로 더해서,
         목표 레벨을 Lv.260 으로 낮춰도 불가능한 티어가 달성 가능으로 보였어요. */
      if (locked) lockRows.push({ id: b.id, name: b.name, diff: b.diffs[idx][0], needLv: needLv, level: gateLv, point: p, coin: c, advancedCoin: a });
      else { bPoint += p; bCoin += c; bAdv += a; }
      rows.push({ id: b.id, name: b.name, diff: b.diffs[idx][0], point: p, coin: c, advancedCoin: a,
        needLv: needLv, locked: locked, counted: !locked });
    }
    /* v193 — 주간 성장 미션은 포인트 0점(챌린저스 코인 1,500/주). 총점 = 레벨 점수 + 보스 점수 */
    var total = lvSum.point + bPoint;
    var tier = null, reached = [], blockedAll = [];
    for (var t = 0; t < CW_TIERS.length; t++) {
      var T = CW_TIERS[t];
      if (total < T.point) break;
      reached.push(T);
      var gateOk = cwHildeGateOk(T.hilde, sel.hilde, gateLv);
      if (gateOk) tier = T;
      else blockedAll.push({ n: T.n, name: T.name, hilde: T.hilde, label: CW_HILDE_LABEL[T.hilde], have: sel.hilde || "",
        point: T.point, needLv: cwEnterLv("hilde", T.hilde), byLevel: !cwCanEnter("hilde", T.hilde, gateLv) });
    }
    /* 게이트 안내는 **순서대로** — 막힌 티어 중 첫 번째를 알려 줘요.
       전에는 reached 의 마지막(예: 챌린저)을 알려 줘서 중간의 그랜드마스터(힐데 하드)를 건너뛰었다
       (P1 · 2026-12-17 트랙2). blockedAll 은 전체 목록(순차 안내용). */
    var blocked = blockedAll.length ? blockedAll[0] : null;
    /* ★ 다음 티어 안내가 잠긴 티어를 건너뛰지 않게 (P1 · 2026-12-17 트랙2)
       전에는 tier 가 null 이면 무조건 브론즈를 '다음 티어'로 적어, 그랜드마스터 게이트에서 막혔는데
       화면은 '다음 브론즈까지 +N점'이라고 했어요. 이제 막힌 첫 티어를 그대로 써요. */
    var nextTier = null;
    if (blockedAll.length) {
      /* 막힌 티어가 있으면 그것이 '진짜 다음'이다 — 점수만 채운 상위 티어를 가리키면
         마스터(힐데 노멀)에서 막혔는데 다음은 그랜드마스터라고 적히는 모순이 생긴다 */
      var bo = blockedAll[0];
      nextTier = { n: bo.n, name: bo.name, point: bo.point, hilde: bo.hilde || null, blocked: true,
        need: Math.max(0, (bo.point || 0) - total) };
    } else if (tier) {
      for (var q = 0; q < CW_TIERS.length; q++) if (CW_TIERS[q].point > total) { nextTier = CW_TIERS[q]; break; }
    } else {
      nextTier = CW_TIERS[0];
    }
    return {
      level: lvSum, boss: { point: bPoint, coin: bCoin, advancedCoin: bAdv },
      /* v193 — 주간 성장 미션은 포인트 0점 · 챌린저스 코인 1,500/주 (이전 weekly 점수 필드 폐지) */
      weeklyPoint: 0, weeklyCoinPerWeek: CW_WEEKLY_COIN,
      totalPoint: total, totalCoin: lvSum.coin + bCoin, totalAdvancedCoin: bAdv,
      missionCoin: CW_MISSION_COIN, totalCoinAll: lvSum.coin + bCoin + CW_MISSION_COIN,
      gateLevel: gateLv, levelUnknown: !!gl.unknown, gateLevelFromChar: !!gl.fromChar,
      tier: tier ? { n: tier.n, name: tier.name, point: tier.point } : null,
      nextTier: nextTier ? { n: nextTier.n, name: nextTier.name, point: nextTier.point,
        need: nextTier.need != null ? nextTier.need : Math.max(0, nextTier.point - total),
        hilde: nextTier.hilde || null, blocked: !!nextTier.blocked } : null,
      blocked: blocked,
      blockedAll: blockedAll,
      lockedBosses: lockRows,
      lockedPoint: lockRows.length ? (function () { var s = 0; for (var k2 = 0; k2 < lockRows.length; k2++) s += lockRows[k2].point; return s; })() : 0,
      tiers: CW_TIERS.map(function (T2) {
        var gateOk = cwHildeGateOk(T2.hilde, sel.hilde, gateLv);
        return { n: T2.n, name: T2.name, point: T2.point, reached: total >= T2.point, gateOk: gateOk,
          hilde: T2.hilde || null }; 
      }),
      bossRows: rows,
      /* max 는 '이론 최대'(전 레벨·전 보스 난이도) — 화면의 획득 표기는 coinPlan(루트별)을 써요.
         v123: 예전 coin(87,000)을 '획득'처럼 쓰던 자리가 총량 불일치의 원인이었다 */
      max: { level: 51900, boss: 159700, coin: 46200, coinTheoretical: 36000 + 51000, advanced: 250, advancedTheoretical: CW_ADV_MAX,
        missionCoin: CW_MISSION_COIN, missionCoinWeekly: CW_MISSION_COIN_WEEKLY, missionCoinSeason: CW_MISSION_COIN_SEASON, weeklyCoin: CW_WEEKLY_COIN }
    };
  }

  /* ═══════════════════════════════════════════════════════════════════════
   * 3. 주간 보스 결정석 수익
   * ═══════════════════════════════════════════════════════════════════════ */

  /* 본서버 결정석 조정가(2026-10-22 적용) — 값은 '1인·솔플 판매가' */
  var CRYSTAL_WEEKLY = [
    { id: "baldrix", name: "발드릭스", level: 290, maxParty: 3, diffs: [["익스트림", 9600000000], ["하드", 3078000000], ["노멀", 1320000000]] },
    { id: "limbo", name: "림보", level: 285, maxParty: 3, diffs: [["익스트림", 7500000000], ["하드", 2385000000], ["노멀", 995000000]] },
    { id: "jupiter", name: "유피테르", level: 295, maxParty: 3, diffs: [["하드", 5387000000], ["노멀", 1560000000]] },
    { id: "karling", name: "카링", level: 275, maxParty: 6, diffs: [["익스트림", 4845000000], ["하드", 1560000000], ["노멀", 593000000], ["이지", 320000000]] },
    { id: "adversary", name: "최초의 대적자", level: 270, maxParty: 3, diffs: [["익스트림", 4712000000], ["하드", 1390000000], ["노멀", 532000000], ["이지", 261000000]] },
    { id: "kalos", name: "감시자 칼로스", level: 265, maxParty: 6, diffs: [["익스트림", 4104000000], ["카오스", 1230000000], ["노멀", 479000000], ["이지", 238000000]] },
    { id: "belona", name: "벨로나", level: 280, maxParty: 3, diffs: [["하드", 2950000000], ["노멀", 824000000], ["이지", 396000000]] },
    { id: "hyoeseong", name: "찬란한 흉성", level: 280, maxParty: 3, diffs: [["하드", 2678000000], ["노멀", 576000000]] },
    { id: "seren", name: "선택받은 세렌", level: 270, maxParty: 6, diffs: [["익스트림", 1840000000], ["하드", 302000000], ["노멀", 167000000]] },
    { id: "swoo", name: "스우", level: 210, maxParty: 2, diffs: [["익스트림", 545000000], ["하드", 48900000], ["노멀", 8350000]] },
    { id: "jin", name: "진 힐라", level: 250, maxParty: 6, diffs: [["하드", 100000000], ["노멀", 67600000]] },
    { id: "dunkel", name: "듄켈", level: 265, maxParty: 6, diffs: [["하드", 89600000], ["노멀", 23700000]] },
    { id: "will", name: "윌", level: 235, maxParty: 6, diffs: [["하드", 73200000], ["노멀", 20500000], ["이지", 16100000]] },
    { id: "slime", name: "가디언 엔젤 슬라임", level: 220, maxParty: 6, diffs: [["카오스", 71300000], ["노멀", 12700000]] },
    { id: "dusk", name: "더스크", level: 255, maxParty: 6, diffs: [["카오스", 66300000], ["노멀", 22000000]] },
    { id: "lucid", name: "루시드", level: 230, maxParty: 6, diffs: [["하드", 59700000], ["노멀", 17800000], ["이지", 14900000]] },
    { id: "damien", name: "데미안", level: 210, maxParty: 6, diffs: [["하드", 46400000], ["노멀", 8750000]] },
    { id: "papulatus", name: "파풀라투스", level: 190, maxParty: 6, diffs: [["카오스", 6550000]] },
    { id: "vellum", name: "벨룸", level: 140, maxParty: 6, diffs: [["카오스", 4640000]] },
    { id: "magnus", name: "매그너스", level: 175, maxParty: 6, diffs: [["하드", 4280000]] },
    { id: "pierre", name: "피에르", level: 140, maxParty: 6, diffs: [["카오스", 4080000]] },
    { id: "vonbon", name: "반반", level: 140, maxParty: 6, diffs: [["카오스", 4070000]] },
    { id: "queen", name: "블러디퀸", level: 140, maxParty: 6, diffs: [["카오스", 4070000]] },
    { id: "zakum", name: "자쿰", level: 120, maxParty: 6, diffs: [["카오스", 4040000]] }
  ];
  var CRYSTAL_MONTHLY = [
    { id: "blackmage", name: "검은 마법사", level: 275, maxParty: 6, monthly: true,
      diffs: [["익스트림", 5680000000], ["하드", 465000000]] }
  ];
  var CRYSTAL_LIMIT = 12;      // 캐릭터당 주간 결정석 판매(처치) 수
  var CRYSTAL_ID_LIMIT = 90;   // 메이플ID당 주간 결정석 판매 수량(2026-11-19~)

  function crystalBoss(id) {
    var all = CRYSTAL_WEEKLY.concat(CRYSTAL_MONTHLY);
    for (var i = 0; i < all.length; i++) if (all[i].id === id) return all[i];
    return null;
  }
  function crystalPrice(boss, diff) {
    for (var i = 0; i < boss.diffs.length; i++) if (boss.diffs[i][0] === diff) return boss.diffs[i][1];
    return 0;
  }

  /**
   * 주간 결정석 수익.
   * opts = { picks: [{ id:"swoo", diff:"하드", party:1 }, ...], monthly: [{id:"blackmage",diff:"하드",party:1}] }
   *  · 파티로 잡으면 판매가 ÷ 인원(내림) 이 1인 몫
   *  · 캐릭터당 주 12마리 제한 → 넘으면 1인 몫이 낮은 것부터 잘라낸다
   * 반환: { items, dropped, count, limit, over, weeklyTotal, monthlyTotal, idLimit }
   */
  function crystalsCalc(opts) {
    opts = opts || {};
    var picks = opts.picks || [];
    var items = [];
    for (var i = 0; i < picks.length; i++) {
      var p = picks[i];
      if (!p || p.on === false) continue;
      var b = crystalBoss(p.id);
      if (!b || b.monthly) continue;
      var price = crystalPrice(b, p.diff);
      if (!price) continue;
      var party = clamp(int(p.party, 1) || 1, 1, b.maxParty || 6);
      items.push({ id: b.id, name: b.name, diff: p.diff, price: price, party: party, perPerson: floor(price / party) });
    }
    items.sort(function (a, b2) { return b2.perPerson - a.perPerson; });
    var dropped = [], kept = items;
    if (items.length > CRYSTAL_LIMIT) { kept = items.slice(0, CRYSTAL_LIMIT); dropped = items.slice(CRYSTAL_LIMIT); }
    var weeklyTotal = 0;
    for (var k = 0; k < kept.length; k++) weeklyTotal += kept[k].perPerson;
    var monthlyItems = [], monthlyTotal = 0;
    var mp = opts.monthly || [];
    for (var m = 0; m < mp.length; m++) {
      var q = mp[m];
      if (!q || q.on === false) continue;
      var mb = crystalBoss(q.id);
      if (!mb) continue;
      var mprice = crystalPrice(mb, q.diff);
      if (!mprice) continue;
      var mparty = clamp(int(q.party, 1) || 1, 1, mb.maxParty || 6);
      var rec = { id: mb.id, name: mb.name, diff: q.diff, price: mprice, party: mparty, perPerson: floor(mprice / mparty) };
      monthlyItems.push(rec); monthlyTotal += rec.perPerson;
    }
    return {
      items: kept, dropped: dropped, count: kept.length, limit: CRYSTAL_LIMIT,
      over: items.length > CRYSTAL_LIMIT, allCount: items.length,
      weeklyTotal: weeklyTotal, monthly: monthlyItems, monthlyTotal: monthlyTotal,
      idLimit: CRYSTAL_ID_LIMIT
    };
  }

  /* ── 결정석 주간 분모(«N / 12») 표기 통일 ─────────────────────────────────
     v129 · 2026-12-17 뮤즈 v128 점검 P1.
     증상: 같은 화면에서 «결정석 0/12»(캐릭터 카드·index 쪽은 `|| 12` 폴백)와
           «이번 주 결정석 0 / 0 · 한도 소진»(스케줄러 카드)이 동시에 떠 분모가 엇갈렸어요.
     원인: API 가 weekly_limit 를 0 으로 줄 때(미등록·조회 전·초기 상태) 화면마다 0 을 그대로 쓰거나
           `|| 12` 로 보정해 서로 다른 숫자가 됐어요.
     처방: 캐릭터당 주간 결정석 한도는 게임 규칙상 항상 12(CRYSTAL_LIMIT)다 →
           ① 자료(scheduler)에 한도를 채워 다른 화면이 그대로 읽어도 같은 값이 되게 하고(① schedNormalize)
           ② 이미 그려진 글자도 같은 값으로 맞춘다(② syncCrystalDenoms — 이 파일이 syncLibTopTexts 에서
              쓰는 것과 같은 '글자만 맞추는' 방식이라 다른 모듈 파일은 건드리지 않아요). */
  function schedLimitOf(s) { return num(s && s.weekly_limit, 0) || CRYSTAL_LIMIT; }
  /* 화면·다른 모듈이 같이 쓸 정리본 — 한도 0 은 12 로, 격파 수는 정수 0 이상 */
  function schedView(s) {
    if (!s || typeof s !== "object") return { weekly_clears: 0, weekly_limit: CRYSTAL_LIMIT, left: CRYSTAL_LIMIT, date: "", cleared: [], registered: [] };
    var cl = Math.max(0, int(s.weekly_clears, 0)), lim = schedLimitOf(s);
    return { weekly_clears: cl, weekly_limit: lim, left: Math.max(0, lim - cl), date: s.date || "", cleared: s.cleared || [],
      registered: (s.registered_weekly && s.registered_weekly.length) ? s.registered_weekly : [] };
  }
  /* ── «결정석 판매 칸» 과 «보스 완료/등록» 은 센 것이 다르다 (v130 · 2026-12-17 뮤즈 v129 점검 P1) ──
     증상: 화면마다 «결정석 0/12» 와 «보스 0/등록 수» 가 한 줄에 섞여, 0/12 를 «등록 12종 중 0종 완료»로
           읽히는 오해가 생겼어요. 결정석 칸은 «이번 주 팔 수 있는 12칸 중 쓴 칸»이고,
           보스 숫자는 «스케줄러에 등록한 종 수» 와 «그중 완료 표시된 종 수» 다. 서로 다른 분뫄요.
     처방: 두 숫자를 각각 이름표를 달아 한 곳(crystalLabels)에서만 만들게 하고,
           화면에도 두 줄로 나눠 적는다(syncBossLines).
     · 판매 칸 = weekly_clears / weekly_limit (게임 규칙상 한도는 항상 12)
     · 보스 완료 = cleared 배열 길이(완료 표시된 보스 «종» 수) · 등록 = registered_weekly 길이 */
  function crystalBossView(s) {
    var v = schedView(s);
    return { cleared: (v.cleared || []).length, registered: (v.registered || []).length,
      clearedList: (v.cleared || []).slice(0), registeredList: (v.registered || []).slice(0) };
  }
  function crystalLabels(s) {
    var v = schedView(s), b = crystalBossView(s);
    return {
      crystal: "결정석 판매 " + v.weekly_clears + " / " + v.weekly_limit + "칸"
        + (v.left ? " · " + v.left + "칸 남음" : " · 한도 소진"),
      /* v178 P1-3a — registered_weekly 는 보스가 아니라 주간 콘텐츠(에픽 던전·수로·익몬 등)라
         «보스 완료 13/등록 3» 처럼 분수로 보이지 않게 라벨을 분리한다 */
      boss: "보스 완료 " + b.cleared + " · 주간 콘텐츠 등록 " + b.registered,
      crystalShort: "결정석 칸 " + v.weekly_clears + "/" + v.weekly_limit,
      bossShort: "보스 완료 " + b.cleared + " · 주간 콘텐츠 등록 " + b.registered
    };
  }
  /* API 자료의 scheduler 에 한도를 채워 넣는다 — index.html·c5_tab_rest 같은 다른 화면이
     같은 객체를 그대로 읽으므로, 여기서 한 번 채우면 다음 페인트부터 모두 «N / 12» 로 같아져요. */
  function schedNormalize(api) {
    var d = null;
    try { d = api && typeof api.data === "function" ? api.data() : null; } catch (e) { d = null; }
    if (!d && C5._api && C5._api !== api) { try { d = C5._api.data ? C5._api.data() : null; } catch (e1) { d = null; } }
    var s = d && d.scheduler;
    if (!s || typeof s !== "object") return null;
    if (!num(s.weekly_limit, 0)) { try { s.weekly_limit = CRYSTAL_LIMIT; } catch (e2) {} }
    if (!isFinite(Number(s.weekly_clears))) { try { s.weekly_clears = 0; } catch (e3) {} }
    return s;
  }
  /* 이미 그려진 글자 맞추기 — 캐릭터 카드 칩 · 사냥 탭 스케줄러 카드 · index 스케줄러 안내 */
  function syncCrystalDenoms(api) {
    var doc = root.document;
    if (!doc || typeof doc.querySelectorAll !== "function") return 0;
    var s = schedNormalize(api);
    var v = schedView(s);
    var lim = v.weekly_limit, left = v.left;
    var fixed = 0, i, els, h, nh, z;
    function setHtml(el, html) { try { el.innerHTML = html; fixed++; } catch (e) {} }
    /* ① 캐릭터 카드 칩 — «결정석 0/0» */
    els = doc.querySelectorAll("span.wcp, .wcp");
    for (i = 0; i < els.length; i++) {
      h = String((els[i] && els[i].innerHTML) || "");
      if (h.indexOf("결정석") < 0) continue;
      if (/결정석\s*\d+\s*\/\s*0/.test(h)) {
        nh = h.replace(/(결정석\s*\d+\s*\/\s*)0/, "$1" + lim);
        if (nh !== h) setHtml(els[i], nh);
      }
    }
    /* ② 스케줄러 카드(c5_tab_rest) — «0 / 0 · 스케줄러에 등록된 주간 보스가 없어요» */
    els = doc.querySelectorAll(".c5r-big");
    for (i = 0; i < els.length; i++) {
      var el = els[i], nEl = el && el.querySelector ? el.querySelector(".n span") : null, mEl = el && el.querySelector ? el.querySelector(".m") : null;
      if (nEl) {
        var t = String(nEl.textContent || "");
        var mt = t.match(/^\s*\/\s*(\d+)\s*$/);
        if (mt && int(mt[1], 0) === 0) { try { nEl.textContent = "/ " + lim; fixed++; } catch (eN) {} }
      }
      if (mEl) {
        var mh = String(mEl.innerHTML || "");
        if (mh.indexOf("스케줄러에 등록된 주간 보스가 없어요") >= 0) {
          var rep = left ? ("<b>" + left + "칸 남음</b>") : ("<b>이번 주 " + lim + "칸 모두 사용</b>");
          setHtml(mEl, mh.replace(/ · <b>스케줄러에 등록된 주간 보스가 없어요<\/b>| · 스케줄러에 등록된 주간 보스가 없어요/, " · " + rep));
        }
      }
    }
    /* ③ index 스케줄러 안내 — «이번 주 결정석 <b>0 / 0</b> · <b>이번 주 한도 소진</b>» */
    els = doc.querySelectorAll(".note");
    for (i = 0; i < els.length; i++) {
      h = String((els[i] && els[i].innerHTML) || "");
      if (h.indexOf("이번 주 결정석") < 0) continue;
      z = /이번 주 결정석\s*<b>\s*\d+\s*\/\s*0\s*<\/b>/.test(h);
      if (!z) continue;
      nh = h.replace(/(이번 주 결정석\s*<b>\s*\d+\s*\/\s*)0(\s*<\/b>)/, "$1" + lim + "$2");
      if (left) nh = nh.replace(/(<b>)\s*이번 주 한도 소진\s*(<\/b>)/, "$1" + left + "칸 남음$2");
      if (nh !== h) setHtml(els[i], nh);
    }
    return fixed;
  }

  /* 「결정석 판매 칸」 카드 바로 뒤에 «보스 완료 / 등록» 줄을 따로 붙인다 (v130)
     · 다른 모듈 파일은 그대로 두고 줄만 더하는 방식(syncCrystalDenoms 와 같아요)
     · 같은 줄을 두 번 붙이지 않는다(data-c5-bossline) · createElement/insertBefore 가 없는 환경은 건너뛴다 */
  function syncBossLines(api) {
    var doc = root.document;
    if (!doc || typeof doc.createElement !== "function") return 0;
    var s = schedNormalize(api);
    if (!s) return 0;
    var v = schedView(s), L = crystalLabels(s);
    var txt = "이번 주 <b>" + L.boss + "</b>"
      + ' <span class="c5p-sub">— 결정석 칸(' + v.weekly_clears + "/" + v.weekly_limit
      + ")과 다른 숫자 · 스케줄러 기준</span>";
    var added = 0;
    function addAfter(el) {
      try {
        if (!el || !el.parentNode || typeof el.parentNode.insertBefore !== "function") return;
        /* 이미 붙어 있으면 글자만 새로 맞춘다 — 마운트를 반복해도 줄이 늘지 않는다 */
        var have = null;
        try { have = (typeof el.parentNode.querySelector === "function") ? el.parentNode.querySelector('[data-c5-bossline="1"]') : null; } catch (eH) { have = null; }
        if (!have) { try { var nx0 = el.nextSibling; if (nx0 && nx0.getAttribute && nx0.getAttribute("data-c5-bossline") === "1") have = nx0; } catch (eN) {} }
        if (have) { try { have.innerHTML = txt; } catch (eT) {} added++; return; }
        var d = doc.createElement("div");
        d.className = "c5c-note c5r-bossline";
        if (d.setAttribute) d.setAttribute("data-c5-bossline", "1");
        d.innerHTML = txt;
        if (el.nextSibling) el.parentNode.insertBefore(d, el.nextSibling);
        else if (el.parentNode.appendChild) el.parentNode.appendChild(d);
        else el.parentNode.insertBefore(d, null);
        added++;
      } catch (e) {}
    }
    var els = doc.querySelectorAll(".c5r-big"), i;
    for (i = 0; i < els.length; i++) addAfter(els[i]);
    els = doc.querySelectorAll(".note");
    for (i = 0; i < els.length; i++) {
      var h = String((els[i] && els[i].innerHTML) || "");
      if (h.indexOf("이번 주 결정석") < 0) continue;
      addAfter(els[i]);
    }
    var els3 = doc.querySelectorAll(".c5d-diag-list"), i3;
    for (i3 = 0; i3 < els3.length; i3++) {
      try {
        var dh = String((els3[i3] && els3[i3].innerHTML) || "");
        if (dh.indexOf("기록 ") < 0) continue;
        var dn = dh.replace(/·\s*주간\s*(\d+)\s*\/\s*(\d+)/g, "· 결정석 칸 $1/$2");
        if (dn !== dh) { els3[i3].innerHTML = dn; added++; }
      } catch (e3) {}
    }
    return added;
  }

  /* ═══════════════════════════════════════════════════════════════════════
   * 4. 심볼 성장
   * ═══════════════════════════════════════════════════════════════════════ */
  /* 강화 비용(만 메소) — 'Lv.n → n+1' 값. 2026-09-17 아케인 30% 인하 반영 */
  var ARC_COST = [
    [67, 86, 116, 158, 214, 282, 365, 462, 572, 699, 840, 998, 1171, 1361, 1569, 1794, 2037, 2298, 2577],
    [84, 107, 144, 196, 264, 348, 449, 567, 701, 854, 1025, 1215, 1423, 1651, 1899, 2167, 2457, 2767, 3098],
    [101, 128, 172, 233, 315, 414, 533, 672, 830, 1010, 1210, 1432, 1675, 1941, 2230, 2541, 2877, 3236, 3619],
    [118, 149, 200, 271, 365, 480, 617, 777, 959, 1165, 1395, 1649, 1927, 2230, 2560, 2915, 3297, 3705, 4139],
    [135, 170, 228, 309, 415, 546, 701, 882, 1087, 1320, 1579, 1866, 2179, 2520, 2891, 3289, 3717, 4174, 4660],
    [151, 191, 256, 347, 466, 611, 785, 987, 1216, 1476, 1764, 2083, 2431, 2810, 3221, 3663, 4137, 4643, 5181]
  ];
  var AUT_COST = [
    [3650, 9120, 16070, 24190, 33150, 42620, 52290, 61820, 70900, 79200],
    [4170, 10480, 18610, 28220, 39000, 50610, 62740, 75070, 87260, 99000],
    [4690, 11850, 21150, 32250, 44850, 58600, 73200, 88320, 103620, 118800],
    [5220, 13220, 23680, 36280, 50700, 66600, 83660, 101560, 119980, 138600],
    [5740, 14590, 26220, 40320, 56550, 74590, 94120, 114810, 136350, 158400],
    [6260, 15960, 28760, 44350, 62400, 82580, 104580, 128060, 152710, 178200]
  ];
  var GRAND_COST = [
    [11360, 29330, 53580, 83770, 119600, 160720, 206830, 257600, 312690, 371800],
    [13970, 36170, 66270, 103930, 148850, 200680, 259120, 323840, 394500, 470800]
  ];
  var SYMBOL_REGIONS = [
    { key: "소멸의 여로", type: "arcane", unlock: 200, daily: 40, costs: ARC_COST[0] },
    { key: "츄츄 아일랜드", type: "arcane", unlock: 210, daily: 40, costs: ARC_COST[1] },
    { key: "레헬른", type: "arcane", unlock: 220, daily: 40, costs: ARC_COST[2] },
    { key: "아르카나", type: "arcane", unlock: 225, daily: 40, costs: ARC_COST[3] },
    { key: "모라스", type: "arcane", unlock: 230, daily: 40, costs: ARC_COST[4] },
    { key: "에스페라", type: "arcane", unlock: 235, daily: 40, costs: ARC_COST[5] },
    { key: "세르니움", type: "authentic", unlock: 260, daily: 30, costs: AUT_COST[0] },
    { key: "아르크스", type: "authentic", unlock: 265, daily: 30, costs: AUT_COST[1] },
    { key: "오디움", type: "authentic", unlock: 270, daily: 30, costs: AUT_COST[2] },
    { key: "도원경", type: "authentic", unlock: 275, daily: 30, costs: AUT_COST[3] },
    { key: "아르테리아", type: "authentic", unlock: 280, daily: 15, costs: AUT_COST[4] },
    { key: "카르시온", type: "authentic", unlock: 285, daily: 15, costs: AUT_COST[5] },
    { key: "탈라하트", type: "grand", unlock: 290, daily: 15, costs: GRAND_COST[0] },
    { key: "기어드락", type: "grand", unlock: 295, daily: 15, costs: GRAND_COST[1] }
  ];
  var SYMBOL_CONST = {
    arcMax: 20, autMax: 11, arcWeekly: 240,   /* 에르다 스펙트럼 등 주간 아케인 콘텐츠 */
    artifact: { arcane: 4, authentic: 3, grand: 3 },      /* 유니온 아티팩트 추가 지급 */
    mainPerLevel: { arcane: 100, authentic: 200, grand: 0 }
  };

  function symbolMaxLevel(type) { return type === "arcane" ? SYMBOL_CONST.arcMax : SYMBOL_CONST.autMax; }
  function symbolGrowthReq(type, level) {
    var n = int(level);
    return type === "arcane" ? n * n + 11 : 9 * n * n + 20 * n;
  }
  function symbolRegion(key) {
    for (var i = 0; i < SYMBOL_REGIONS.length; i++) if (SYMBOL_REGIONS[i].key === key) return SYMBOL_REGIONS[i];
    return null;
  }
  /* v238 — 기준일(기본 오늘)을 KST 달력 날짜로 만든다. Intl 이 없으면 기기 현지 날짜. */
  function symbolTodayKst() {
    try {
      var f = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit" });
      var parts = f.formatToParts(new Date()), o = {}, i;
      for (i = 0; i < parts.length; i++) o[parts[i].type] = parts[i].value;
      var y = int(o.year), mo = int(o.month), da = int(o.day);
      if (y >= 2000 && mo >= 1 && da >= 1) {
        var d = new Date(y, mo - 1, da, 12, 0, 0, 0);
        if (!isNaN(d.getTime()) && d.getFullYear() === y && d.getMonth() === mo - 1 && d.getDate() === da) return d;
      }
    } catch (e) {}
    return todayLocal();
  }
  /**
   * 심볼 성장 계산(한 지역).
   * opts = { region:"세르니움", from:1, to:11, current:0, useArtifact:true, useWeekly:true, perDayExtra:0, today:"2026-12-30" }
   *  · current(별칭 curGrowth) = 지금 레벨에서 모아 둔 성장치 — 총 필요 성장치에서 빼고 '남은 성장치'로 계산해요(기본 0 = 옛 동작).
   *  · today = 기준일(Date 또는 "YYYY-MM-DD" · 기본 KST 오늘). 1일차는 다음 날(내일)부터라 오늘 남은 시간은 세지 않아요.
   *  · 아케인 주간 240개는 240/7 평균이 아니라 '목요일 0시 초기화'를 그대로 시뮬레이션해요(매주 목요일 +240).
   * 반환: { region, type, from, to, maxLevel, growth(남은), totalGrowth, curGrowth, meso, daily, weekly, perDay, days, eta, mainStat }
   */
  function symbolsCalc(opts) {
    opts = opts || {};
    var reg = symbolRegion(opts.region) || SYMBOL_REGIONS[0];
    var max = symbolMaxLevel(reg.type);
    var from = clamp(int(opts.from, 1) || 1, 1, max);
    var to = clamp(int(opts.to, max) || max, 1, max);
    if (to < from) to = from;
    var totalGrowth = 0, meso = 0, i;
    for (i = from; i < to; i++) {
      totalGrowth += symbolGrowthReq(reg.type, i);
      meso += (reg.costs[i - 1] || 0) * 10000;
    }
    /* v238 — 모아 둔 성장치를 빼고 '진짜 남은 성장치'로 계산(기본 0 = 옛 동작 그대로). */
    var curRaw = (opts.current != null ? opts.current : opts.curGrowth);
    var curGrowth = clamp(int(curRaw, 0), 0, totalGrowth);
    var growth = Math.max(0, totalGrowth - curGrowth);
    var daily = reg.daily + (opts.useArtifact === false ? 0 : (SYMBOL_CONST.artifact[reg.type] || 0)) + Math.max(0, num(opts.perDayExtra, 0));
    var weekly = (reg.type === "arcane" && opts.useWeekly !== false ? SYMBOL_CONST.arcWeekly : 0);
    var perDay = daily + weekly / 7;
    /* v238 — 내일(1일차)부터 하루씩 더하기 · 목요일(getDay()===4)마다 주간 +240 · 남은 성장치를 채우면 멈춰요. */
    var days = 0, eta = "";
    if (growth > 0 && (daily > 0 || weekly > 0)) {
      var base = parseDate(opts.today);
      if (!base) base = symbolTodayKst();
      var cur = cloneDate(base), acc = 0;
      for (var k = 1; k <= 3650; k++) {
        cur = addDays(cur, 1);
        acc += daily;
        if (weekly > 0 && cur.getDay() === 4) acc += weekly;   /* 목요일 주간 초기화 */
        if (acc >= growth) { days = k; eta = ymd(cur); break; }
      }
    }
    return {
      region: reg.key, type: reg.type, from: from, to: to, maxLevel: max,
      growth: growth, totalGrowth: totalGrowth, curGrowth: curGrowth,
      meso: meso, daily: daily, weekly: weekly,
      perDay: perDay, days: days, eta: eta,
      mainStat: SYMBOL_CONST.mainPerLevel[reg.type] * (to - from)
    };
  }
  /* 여러 심볼 한꺼번에: { "세르니움": [현재, 목표, 모은 성장치?], ... } */
  function symbolsCalcAll(levels, opts) {
    opts = opts || {};
    var rows = [], growth = 0, meso = 0, maxDays = 0;
    for (var key in levels) {
      var lv = levels[key] || [];
      var r = symbolsCalc({ region: key, from: lv[0], to: lv[1], current: lv[2],
        useArtifact: opts.useArtifact, useWeekly: opts.useWeekly, today: opts.today, perDayExtra: opts.perDayExtra });
      rows.push(r); growth += r.growth; meso += r.meso; maxDays = Math.max(maxDays, r.days);
    }
    return { rows: rows, growth: growth, meso: meso, days: maxDays };
  }

  /* ═══════════════════════════════════════════════════════════════════════
   * 5. 간이 환산 추정
   *   · 스탯공격력 → 환산 곡선: conv = 96,809 × (스탯공격력/120,970,132)^0.4763
   *     (환산주스탯 사이트 2026-12-15 실측 · 렌 기준 앵커)
   *   · 직업 계수는 렌(1.16258) 대비 비율만 적용
   * ═══════════════════════════════════════════════════════════════════════ */
  var CONV_A = 96809, CONV_SA = 120970132, CONV_B = 0.4763, CONV_REF_COEF = 1.16258;
  var CLASS_COEF = {
    "렌": 1.16258, "보우마스터": 1.13, "아란": 1.10, "아델": 1.06, "칼리": 0.92, "히어로": 0.9,
    "데몬슬레이어": 0.841, "윈드브레이커": 0.838, "섀도어": 0.823, "팔라딘": 0.821,
    "메르세데스": 0.765, "캐논마스터": 0.721, "제논": 0.716, "호영": 0.623, "팬텀": 0.588,
    "비숍": 0.579, "나이트워커": 0.568, "아크메이지(불,독)": 0.483
  };

  /**
   * 간이 환산 추정.
   * opts = { mainStat, subStat, attack, damage, finalDamage, statAtk, class }
   *  · statAtk(스탯창 '최대 스탯공격력')을 넣으면 그 값을 그대로 쓰고,
   *    없으면 (4×주스탯+부스탯)/100 × 공격력 × 1.3 × (1+데미지%) × (1+최종뎀%) 로 근사해요.
   * 반환: { conv, hexaLike, statAtk, approx, perStat, cp, dps, coef, note }
   */
  function convertEstimate(opts) {
    opts = opts || {};
    var main = Math.max(1, num(opts.mainStat, 0) || 1);
    var sub = Math.max(1, num(opts.subStat, 0) || 1);
    var atk = Math.max(1, num(opts.attack, 0) || 1);
    var dmg = num(opts.damage, 0);
    var fd = num(opts.finalDamage, 0);
    var saInput = num(opts.statAtk, 0);
    var calc = Math.round(((4 * main + sub) / 100) * atk * 1.3 * (1 + dmg / 100) * (1 + fd / 100));
    var sa = saInput > 0 ? saInput : calc;
    var coef = CLASS_COEF[String(opts["class"] || "").trim()];
    var ratio = coef ? coef / CONV_REF_COEF : 1;
    var conv = Math.round(CONV_A * Math.pow(sa / CONV_SA, CONV_B) * ratio);
    /* 주스탯 1당 환산 증가폭(간이) */
    var perStat = conv * CONV_B * (4 / (4 * main + sub));
    return {
      conv: conv,
      statAtk: sa, statAtkBase: calc, approx: saInput <= 0,
      coef: coef || null, coefRatio: ratio,
      perStat: Math.max(0, perStat),
      cp: Math.round(0.265617 * Math.pow(Math.max(1, conv), 1.840027)),
      dps: Math.round(2.007 * Math.pow(Math.max(1, conv), 2.4248)),
      note: saInput > 0 ? "스탯창 최대 스탯공격력 기준" : "스탯공격력 근사식 사용(오차 있음)"
    };
  }

  /* ═══════════════════════════════════════════════════════════════════════
   * 공개 API
   * ═══════════════════════════════════════════════════════════════════════ */
  C5.version = VERSION;
  C5.comma = comma;

  C5.liberation = {
    BOSSES: LIB_BOSSES, STAGES: LIB_STAGES, TOTAL: LIB_TOTAL, PASS_END: GENESIS_PASS_END,
    calc: liberationCalc, estimateTraces: liberationEstimateTraces,
    perBoss: libPerBoss, stageNeed: libStageNeed, remainingTotal: libRemainingTotal,
    /* v227 — 단계 ↔ 누적 흔적 단일 변환 (현황판 흔적 입력·해방 계산기 공용 · LIB_STAGES 단일 출처) */
    stageSplit: libStageSplit, stageJoin: libStageJoin, stageIndex: libStageIndex, stagePrefix: libStagePrefix,
    stagePref: libStagePref,
    stageIcon: libStageIconHtml, stageDd: libStageDdHtml, dateParts: libDateParts,
    calcForHeld: libCalcForHeld, sumText: libCalcSumText,
    setManual: libManualApply, setAuto: libAutoApply,
    boss: libBoss, bossByName: libBossByName, diffLabel: diffLabel, normDiff: normDiff,
    pass: canonPass,
    /* ── 해방 날짜·주차 단일 출처 (v134 · 2026-12-17 트랙2) ─────────────────
       다른 화면(c5_tab_rest · c5_tab_road · c5_tab_dash · index.html)은 날짜를 직접 만들지 말고
       아래 값만 쓰면 계산기와 같은 날짜·같은 표기를 봐요.
         · eta(api, pass)     → 예상 해방일 한 벌(계산기 설정 기준) — v124부터 있던 함수
         · dateInfo(api, pass) → 같은 값(이름만 명확히) · label/assume/short/ko/rows 포함
         · weekRows(api, pass) → 주차별 누적 + «몇 주차(12/31~01/06)» 번호
         · ASSUME           → 기본 가정 라벨 «12/17 이미 Lv.260 도달 및 전원 격파 가정 시»
         · assumeLabel(시작일) → 시작일이 다를 때 그 날짜로 만든 가정 라벨
         · weekOf("YYYY-MM-DD") → { n, from, to, date:"12/31~01/06", label:"3주차(12/31~01/06)" } */
    ASSUME: LIB_ASSUME, assumeLabel: libAssumeLabel,
    seasonStart: LIB_SEASON_START, seasonEnd: LIB_SEASON_END,
    weekOf: libWeekOf,
    /* 주차 번호 → 라벨 «3주차(12/31~01/06)» (1부터 · 시즌 시작 12/17 기준) */
    weekLabel: function (n) {
      var s = parseDate(LIB_SEASON_START), k = Math.max(1, int(n, 1));
      return s ? libWeekOf(ymd(addDays(s, (k - 1) * 7))).label : "";
    },
    dateInfo: function (api, pass) {
      var rr = null;
      try { rr = libResult(api || C5._api, pass); } catch (e) { rr = null; }
      return libEtaView(rr);
    },
    weekRows: function (api, pass) { var d = C5.liberation.dateInfo(api, pass); return d ? d.rows : []; },
    /* 이번 주 격파 = 해방 계산기에서 체크한 보스 (P0 #9 · 상단 요약·현황판의 단일 출처)
       · touched 가 false 면 아직 계산기를 건드리지 않았다는 뜻 → API 스케줄러 값을 그대로 쓴다
       · touched 면 숫자·예상일 모두 계산기와 '같은 함수(libResult)'로 낸다 — 화면마다 날짜가
         달라지던 문제(P0 · 2026-12-17)를 막는 유일한 길이다(추정을 따로 만들지 않아요) */
    summary: function () {
      var raw = null;
      try { raw = C5._read(C5._KEY_LIB, null); } catch (e) { raw = null; }
      var touched = !!(raw && typeof raw === "object" && raw.touched);
      /* 계산기 API 가 아직 물려지지 않았으면(mount 전) 예전처럼 '모름'으로 돌려준다 —
         호출한 화면(index.html libEta)이 자기 기본 계산으로 넘어간다 */
      if (!C5._api) return { touched: touched };
      var rr = null;
      try { rr = libResult(C5._api); } catch (e0) { rr = null; }
      if (!rr || !rr.st) return { touched: touched };
      var st = rr.st, est = rr.est, res = rr.res;
      var pass = !!st.pass;
      var cleared = [], i;
      for (i = 0; i < LIB_BOSSES.length; i++) {
        var b = LIB_BOSSES[i];
        var cfg = (st.bosses || {})[b.id] || {};
        if (!cfg.cleared) continue;
        /* 격파 몫은 clearedDiff 우선 — 「미격파」로 계획만 0으로 둔 보스도 보유엔 남는다 */
        var df = cfg.clearedDiff || cfg.difficulty;
        if (!df || b.diffs[df] == null) continue;
        cleared.push([b.name, df, libPerBoss(b, df, cfg.party, pass ? 3 : 1)]);
      }
      var out = { touched: touched, cleared: cleared, traces: est.traces, basis: est.basis, formula: est.formula,
        weekly: est.weekly, monthly: est.monthly, pass: pass, count: cleared.length,
        stage: st.editing ? libStagePref(st.stage, est.traces).id : libStageSplit(est.traces).id, startDate: st.startDate, weeks: est.weeks,
        manualHeld: st.held, editing: !!st.editing, autoTraces: (rr.autoEst || est).traces,
        remaining: res.remaining, endDate: res.endDate || "", endLabel: res.endLabel || "",
        days: res.days, feasible: !!res.feasible, locked200: !!st.locked200 };
      /* 해방 예상일은 '계산기와 같은 함수(libResult)' 결과를 항상 실어 보낸다 —
         계산기를 아직 안 건드렸어도 지금 보이는 날짜와 같은 값을 돌려줘야
         현황판·해방탭·육성탭·아이템탭이 한 날짜를 본다(P0 · 2026-12-17 트랙2). */
      try {
        var eta = libEtaOf(C5._api, pass);
        if (eta && eta.ok && eta.endDate) out.eta = eta;
      } catch (eEta) {}
      return out;
    },
    /* 해방 예상일 단일 출처 — 3번 탭 계산기 상태 기준 */
    eta: function (api, pass) { return libEtaOf(api, pass); },
    /* 설정(캐릭터) 패스 기준 날짜 — 계산기를 건드렸어도 설정 패스로 고정해 계산한다 (v138 · ②)
       · ② «현재 캐릭터 기준» 줄과 해방 계산기의 ② 라벨이 같은 함수를 쓴다 */
    setPassEta: function (api, pass) { return libSetPassEta(api, pass); },
    passSet: function () { return !!canonPass(); },
    /* 전체 하드·1인 기준 근거 — 주간 7종 1,410(×3) 검산용 */
    hardRef: libAllHardRef
  };
  C5.challengers = {
    BOSSES: CW_BOSSES, TIERS: CW_TIERS, LEVEL_ROWS: LEVEL_ROWS, PRESETS: CW_PRESETS,
    SUPER: CW_SUPER, calc: challengersCalc, levelPoints: levelPoints, levelSum: cwLevelSum,
    boss: cwBoss, MISSION_COIN: CW_MISSION_COIN, MISSION_COIN_WEEKLY: CW_MISSION_COIN_WEEKLY,
    MISSION_COIN_SEASON: CW_MISSION_COIN_SEASON, WEEKLY_COIN: CW_WEEKLY_COIN, ADV_MAX: CW_ADV_MAX,
    /* 루트별 코인 획득 요약 — 추천(코인 계획)과 코인샵이 같은 숫자를 쓰게 하는 한 곳 (v123)
       · 일반 코인 획득 = 레벨+보스 coin + 주간·시즌 미션 최대
       · 상급 코인 = 그 루트에서 실제로 버는 값 (620은 전 보스 이론값) */
    coinPlan: function (key) {
      var k = String(key || "gm285");
      try {
        var pf = cwPresetFor(k);
        if (pf) {
          var r = challengersCalc({ level: pf.level, exp: pf.exp || 0, bosses: pf.bosses });
          var coin = num(r.totalCoin, 0), mission = num(r.missionCoin, 0);
          return { key: k, level: pf.level, coin: coin, mission: mission, all: coin + mission,
            adv: num(r.totalAdvancedCoin, 0), advMax: CW_ADV_MAX, points: num(r.totalPoint, 0),
            tier: (r.tier && r.tier.name) || "" };
        }
      } catch (e) {}
      /* 계산 엔진을 못 쓰는 환경 — Lv.285(285+그마) 루트 값으로 맞춘다(예전 87,000 대신) */
      return { key: k, level: 285, coin: 46200, mission: CW_MISSION_COIN, all: 46200 + CW_MISSION_COIN,
        adv: 250, advMax: CW_ADV_MAX, points: 118400, tier: "그랜드마스터", fallback: true };
    },
    /* 입장 레벨 — 티어 루트가 입장할 수 없는 보스를 넣지 않도록 (2026-12-17 트랙2) */
    BOSS_LV: CW_BOSS_LV, enterLv: cwEnterLv, enterLvKr: cwEnterLvKr, canEnter: cwCanEnter, lockedFor: cwLockedFor,
    presetFor: cwPresetFor, presetTarget: CW_PRESET_TARGET, hildeOrder: CW_HILDE_ORDER, hildeLabel: CW_HILDE_LABEL,
    /* v148 — 계산기 «목표 보스 미션» 타일 그리드를 공용으로(현황판 «클리어 보스 입력» 팝업도 같은 함수) */
    gridHtml: function (api, sel, gateLv, openBossId, opts) { style(); return cwBossGridHtml(api || C5._api, sel || {}, num(gateLv, 0), openBossId || null, opts || {}); },
    diffLabel: diffLabel, cumPoint: cwBossCumPoint
  };
  C5.crystals = {
    WEEKLY: CRYSTAL_WEEKLY, MONTHLY: CRYSTAL_MONTHLY, LIMIT: CRYSTAL_LIMIT, ID_LIMIT: CRYSTAL_ID_LIMIT,
    calc: crystalsCalc, boss: crystalBoss, price: crystalPrice,
    byName: crystalByName,
    /* v174 — [{name, diff}] 주간 보스 목록을 1인 기준 결정석 합계로 (검은 마법사 같은 월간 보스는 제외) */
    totalOf: crystalTotalOf,
    /* v129 — 분모 통일(0/12) 도우미: 한도는 항상 12, 화면은 schedView 하나를 본다
       v130 — 판매 칸과 보스 완료/등록을 나눠 본다(bossView · labels) */
    limitOf: schedLimitOf, view: schedView, normalize: schedNormalize, syncDenoms: syncCrystalDenoms,
    bossView: crystalBossView, labels: crystalLabels, syncBossLines: syncBossLines
  };
  C5.symbols = {
    REGIONS: SYMBOL_REGIONS, CONST: SYMBOL_CONST,
    calc: symbolsCalc, calcAll: symbolsCalcAll, growthReq: symbolGrowthReq, maxLevel: symbolMaxLevel
  };
  C5.convert = { estimate: convertEstimate, CLASS_COEF: CLASS_COEF };

  /* ── 페이지 훅 (index.html 이 직접 호출) ───────────────────────────────── */
  C5._api = null;
  C5._st = null;

  /* ── 일반 월드(챌린저스 아님) 판정 — 한 곳에서만 본다 (P0 · 2026-12-17 v124) ──
     증상: "일반 월드 캐릭터 — 챌린저스 시즌 점수·주간 미션 계획은 쓰지 않아요"라고 안내하면서
           티어 계산기·코인 총량·구매 필수 추천이 그대로 뜨고 체크까지 됐어요.
     처방: 화면(계산기·구매 추천)이 같은 판정 함수 하나를 쓴다 — 캐릭터의 world 가
           '챌린저스'로 시작하지 않으면 일반 월더요. (수동 입력 캐릭터는 월드를 모르므로 제외) */
  function c5CharData() {
    try {
      var api = C5._api;
      if (api && typeof api.data === "function") { var d = api.data(); if (d) return d; }
    } catch (e) {}
    try {
      var r = root.CH5;
      if (r && r.state && r.state.data) return r.state.data;
      if (r && typeof r.data === "function") return r.data();
    } catch (e2) {}
    return null;
  }
  function c5GeneralWorld() {
    var d = c5CharData();
    if (!d || d.manualOnly === true) return "";
    var w = String(d.world || "");
    if (!w || w.indexOf("챌린저스") >= 0) return "";
    return w;
  }
  C5.isGeneralWorld = function () { return !!c5GeneralWorld(); };
  C5.generalWorld = c5GeneralWorld;
  /* ── 제네시스 패스 — 월드와 무관하게 «캐릭터가 산 패스» 를 그대로 쓴다 (v131 · 2026-12-17) ──
     공식 1.2.422(update/819) 제네시스 패스 참여 대상은
       «[제네시스 무기] 사자왕 반 레온의 흔적 퀘스트를 진행 중이거나 완료하고
         [제네시스 무기] 힘의 해방, 두 번째 퀘스트를 완료하지 않은 255레벨 이상 캐릭터»
     이고, 월드 제한이 없다 — 챌린저스 월드 전용 상품이 아니다(일반 월드에서도 구매·적용 가능).
     v128 은 「일반 월드에는 패스가 없다»는 잘못된 전제로 일반 월드를 ×1 로 못 박았고
     (패스 토글 잠금 · «패스 해당없음 ×1» 문구), 그래서 본섭에서 패스를 산 캐릭터의
     ×3 계산과 해방 날짜가 화면에서 사라졌어요. 이제 일반 월드도 «패스 ON/OFF» 를 그대로 써요.
     · 유일한 조건은 255레벨 — 그 아래는 살 수 없으므로 안내만 붙인다(계산은 사용자가 고른 대로). */
  function libPassAllowed(pass) { return !!pass; }
  function libPassLabel(passOn) {
    return passOn ? "패스 ON ×3" : "패스 OFF ×1";
  }
  /* 패스 구매 조건(Lv.255+) 안내 — 일반 월드·챌섭 공통. 캐릭터 레벨을 모르면 빈 문자열 */
  var LIB_PASS_BUY_LV = 255;
  function libPassBuyNote() {
    var lv = 0;
    try { lv = int((libCharLv(C5._api) || 0), 0); } catch (e) { lv = 0; }
    if (!lv || lv >= LIB_PASS_BUY_LV) return "";
    return "제네시스 패스는 <b>Lv." + LIB_PASS_BUY_LV + "+</b> 해방 진행 캐릭터만 구매할 수 있어요(지금 Lv." + comma(lv) + ")";
  }
  C5._libPassBuyNote = libPassBuyNote;   
  C5._libPassAllowed = libPassAllowed;
  C5._libPassLabel = libPassLabel;
  /* ── 이 캐릭터에 실제로 성립하는 제네시스 패스 (v133 · 2026-12-17) ─────────────
     v131 은 «일반 월드도 패스가 있다»(공식 1.2.422 · 월드 제한 없음)를 반영해 월드와 무관하게
     설정값을 그대로 썼어요. 그런데 일반 월드에서 패스를 살 수 있는 것은 **Lv.255+ 해방 진행 캐릭터**뿐이라,
     챌린저스에서 켜 둔 설정(ON ×3)이 Lv.30~254 일반 월드 캐릭터의 해방 계산기·기준 문구에 그대로
     섞여 «설정 패스 ON ×3» 으로 보였다(뮤즈 v131 점검 P1 — 일반 월드 Lv.30 캐릭터).
     처치: 일반 월드 캐릭터가 그 레벨 아래면 살 수 없으므로 ×1 로 봐요.
           설정값은 지우지 않고 «읽을 때» 만 거른다 — Lv.255 를 넘기면 그대로 ON 으로 살아나요.
     · 챌린저스 캐릭터 · 레벨 미상(0)은 v131 그대로 둔다 */
  /* 캐릭터 자체의 «대적자의 힘»(liberation.pass) — API 가 준 사실값. 모르면 null */
  function libCharPassFlag() {
    try {
      var d = c5CharData();
      var lb = d && d.liberation;
      if (lb && lb.pass !== undefined && lb.pass !== null) return !!lb.pass;
    } catch (e) {}
    return null;
  }
  C5._libCharPassFlag = libCharPassFlag;
  /* ── v137 (2026-12-18 뮤즈 v136 점검 P1 · 트랙2) ───────────────────────────
     증상: «일반월드·Lv.30인데 패스 ×3·해방 계산 기본 ON이 남는다».
       · 챌린저스 캐릭터는 레벨을 안 보고 설정 패스를 그대로 써서 Lv.30 신규 캐릭터도 ×3 로 열렸어요.
       · 일반 월드는 Lv.255 미만만 막았고, 255+ 면 챌린저스에서 켜 둔 설정(ON)을 그대로 물려받았어요.
     공식 1.2.422 의 패스 대상은 «255레벨 이상 + 반 레온 흔적 퀘스트 진행/완료 + 힘의 해방 미완료»
     캐릭터이므로 **월드와 무관하게 255 미만은 살 수 없다**. 또 일반 월드 캐릭터는 챌린저스용
     설정값이 아니라 **그 캐릭터가 실제로 가진 값(대적자의 힘)** 이 기준이다 — 없으면 기본 OFF(×1).
     · 설정값은 지우지 않는다 — 토글로 직접 켜면 그대로 쓰고, 레벨이 255를 넘으면 다시 읽혀요. */
  function libPassForChar(pass) {
    if (!pass) return false;
    var lv = 0;
    try { lv = int(libCharLv(C5._api) || 0, 0); } catch (e2) { lv = 0; }
    if (lv > 0 && lv < LIB_PASS_BUY_LV) return false;          /* 월드 무관 — 살 수 없는 레벨 */
    var gw = "";
    try { gw = c5GeneralWorld(); } catch (e) { gw = ""; }
    if (!gw) return true;                                        /* 챌린저스 — 설정/캐릭터 값 그대로 */
    var own = libCharPassFlag();
    if (own === true) return true;                               /* 이 캐릭터가 패스를 갖고 있다 */
    if (own === false) return false;                             /* 갖고 있지 않다(사실값) */
    return false;                                                /* 모름 — 일반 월드는 기본 OFF */
  }
  C5._libPassForChar = libPassForChar;

  /* ── 패스 ON/OFF 단일 출처 (P0 · 2026-12-17 v124) ────────────────────────
     증상: 패스 ON인데 상단 요약은 "최단 2027-03-11", 계산기는 1/14, 현황판은 4/8 — 화면마다 달랐어요.
     원인: 계산기는 설정(CH5.libPass)을, c5_tab_rest 의 상단 요약은 API 캐릭터의 대적자의 힘(liberation.pass)을
           각각 다른 곳에서 읽었고, 실패하면 하드코딩 날짜(1/1 · 2/18)로 떨어졌어요.
     처방: libState() 가 쓰는 값과 **같은 순서**(계산기를 건드렸으면 그 토글 → 아니면 설정)를
           C5.libPassNow() 하나로 내보내고, 상단 요약도 이 값을 써요. */
  C5.libPassNow = function () {
    try {
      var saved = C5._read(C5._KEY_LIB, null);
      /* ★ 계산기 패스가 «설정값을 덮는» 범위를 좁힌다 (v138 · 2026-12-18 트랙2)
         증상: 설정에서 제네시스 패스를 꺼도 계산기 상단·주차 카드가 «패스 ON ×3» 으로 남았다
           (계산기에서 난이도·인원만 만져도 save() 가 touched 를 켜서 그때의 패스값이 굳었어요).
         처방: 패스 버튼을 직접 누른 흔적(passSet)이 있을 때만 저장값을 써요.
           그 밖에는 언제나 설정(캐릭터 값) 하나만 본다 — 패스 기본값이 ON 으로 남지 않아요. */
      if (saved && saved.passSet === true && typeof saved.pass === "boolean") return !!saved.pass;
    } catch (e) {}
    return !!canonPass();
  };
  /* 설정(캐릭터) 패스 — 계산기 토글과 무관한 «이 캐릭터의» 값. ② 현재 캐릭터 기준이 쓴다 */
  C5.libPassSet = function () { return !!canonPass(); };

  C5.totalPoint = function () {
    try {
      var st = C5._cwEffective();
      var c = challengersCalc({ level: st.level, exp: st.exp, bosses: st.bosses });
      return c.totalPoint;
    } catch (e) { return 0; }
  };
  C5.tierNo = function () {
    try {
      var st = C5._cwEffective();
      var c = challengersCalc({ level: st.level, exp: st.exp, bosses: st.bosses });
      return c.tier ? c.tier.n : 0;
    } catch (e) { return 0; }
  };
  /* 저장된 상태 + 캐릭터 기록을 합친 '지금 계산기 상태'
     · 계산기를 안 건드렸으면(touched=false) → 내 캐릭터 지금(레벨 + 이번 주 스케줄러 격파)
       전에는 프리셋(Lv.285 · 그마)을 깔아서 본문은 118,400점인데 머리글·현황판은 캐릭터 기록이라
       '지금 계산값'이 서로 달랐다(P1 · 2026-12-17)
     · 캐릭터 레벨을 모르면(미등록·점검) 예전처럼 목표 프리셋을 기본값으로 둔다 */
  C5._cwEffective = function () {
    var saved = C5._read(C5._KEY_CW, null);
    var real = null;
    try { real = C5._realCwState(); } catch (e0) { real = null; }
    var base = (real && real.level >= 260) ? real : C5._defaultCwState();
    /* ★ 초기화(cleared)도 «사용자가 정한 상태»다 (v138 · P0)
       · 전에는 초기화가 touched:false 로 저장돼 _cwEffective 가 저장값을 통째로 버리고
         기본 프리셋(Lv.285 · 그마 · 118,400점)을 되살렸다 — «비웠어요» 안내와 화면이 반대였어요. */
    if (!saved || !saved.bosses || !(saved.touched || saved.cleared)) return base;
    /* ★ v152 — v151 이하 예전 저장값(lvManual·weeks 없음)은 «현재 캐릭터 기본값»으로 되돌려요.
       · v193 — 주간 미션 참여 주차(weeks) 셀렉트를 없앴어요. 새로 저장하는 값에는 cwVer:193 을 붙여
         v152~v192 저장값(weeks 있음)과 함께 유지해요. */
    if (saved.lvManual == null && saved.weeks == null && saved.cleared !== true && saved.cwVer == null) return base;
    var curLv0 = 0;
    try { curLv0 = int(C5._charLevel(), 0); } catch (eCv0) { curLv0 = 0; }
    var lv0 = clamp(int(saved.level, 0), 0, 295);
    /* ★ v152 — 목표 레벨 기본값 = «현재 캐릭터 레벨»
       · 사용자가 계산기 안에서 직접 바꾼 레벨(lvManual)만 그 값을 유지해요
       · 예전 저장값(상태에 lvManual 없음)이나 캐릭터가 레벨업해 목표보다 커진 경우 최신 캐릭터 레벨로 동기화 */
    var lvManual0 = !!saved.lvManual;
    if (!saved.cleared && !lvManual0 && curLv0 >= 260 && lv0 < curLv0) lv0 = curLv0;
    var st = { level: lv0, exp: num(saved.exp, 0), bosses: {}, touched: !!(saved.touched || saved.cleared) };
    if (saved.cleared === true) st.cleared = true;
    if (lvManual0) st.lvManual = true;
    /* 주간·시즌 미션 코인 합계 토글도 같이 살린다 */
    if (saved.mission === false) st.mission = false;
    for (var i = 0; i < CW_BOSSES.length; i++) {
      var b = CW_BOSSES[i], v = saved.bosses[b.id];
      st.bosses[b.id] = v && cwDiffIndex(b, v) >= 0 ? v : null;
    }
    return st;
  };
  /* ★ 현황판("내 현재 티어") 전용 상태 — **캐릭터 기록만** 본다 (v125 · 2026-12-17)
     · 계산기(포인트 시뮬레이터)의 빠른 설정·레벨·보스 선택은 여기에 섞이지 않아요.
       전에는 현황판도 계산기 상태(_cwEffective)를 읽어서, 프리셋 「챌린저」를 누르면
       현황판의 '내 현재 티어'까지 챌린저로 바뀌었어요.
     · _cwEffective() 는 계산기 본문·'지금 계산값'용(시뮬)으로 그대로 두고, 현황판만 이 함수를 쓴다
       (c5_tab_rest.js boardBody 쪽 연결은 통합 단계에서 1줄로 붙어요).
     · 인자 ctx: 탭 ctx({D(), data}) 또는 calcApi({data()}) 둘 다 받아요.
     · touched:false — 캐릭터 기록이므로 c5_tab_rest 의 cwCalc 가 CH5.score()(캐릭터 점수)로
       덮어쓸 수 있다(계산기 값이 현황판을 덮지 않게).
     반환: { level, exp, bosses, touched:false, board:true } */
  C5._cwBoardState = function (ctx) {
    var d = null;
    try {
      if (ctx && typeof ctx.data === "function") d = ctx.data();
      else if (ctx && ctx.data) d = ctx.data;
      else if (ctx && typeof ctx.D === "function") d = ctx.D();
    } catch (e) { d = null; }
    if (!d) { try { var api = C5._api; if (api && typeof api.data === "function") d = api.data(); } catch (e2) { d = null; } }
    if (!d) { try { if (root.CH5 && root.CH5.state && root.CH5.state.data) d = root.CH5.state.data; } catch (e3) {} }
    var lv = 0, exp = 0;
    try {
      if (d && d.basic && d.basic.character_level) lv = int(d.basic.character_level, 0);
      else if (d && d.level) lv = int(d.level, 0);
      if (d && d.exp != null) exp = clamp(num(d.exp, 0), 0, 99.999);
    } catch (e4) {}
    var st = { level: lv >= 260 ? lv : 0, exp: exp, bosses: {}, touched: false, board: true };
    /* v152 — API 스케줄러 격파 ∪ 현황판 «클리어 보스 입력» 최종 선택(bossSelEffective) —
       미격파로 내린 보스까지 반영해 한 기준으로 통일해요 */
    var effB = null;
    try {
      var dashB = root.C5_TAB_DASH;
      if (dashB && typeof dashB.bossSelEffective === "function") effB = dashB.bossSelEffective(d && d.name, C5, d) || null;
      if (!effB && dashB && typeof dashB.bossSelManual === "function") effB = dashB.bossSelManual(d && d.name, C5) || null;
    } catch (eEffB) { effB = null; }
    if (effB) {
      for (var eidB in effB) {
        if (!Object.prototype.hasOwnProperty.call(effB, eidB) || !effB[eidB]) continue;
        var ebB = cwBoss(eidB); if (!ebB) continue;
        var ekB = cwDiffKeyOf(ebB, effB[eidB]); if (!ekB) continue;
        var epB = st.bosses[eidB];
        if (!epB || cwDiffIndex(ebB, ekB) > cwDiffIndex(ebB, epB)) st.bosses[eidB] = ekB;
      }
    } else {
      /* 이번 주 스케줄러에 찍힌 실제 격파만 — 계산기 저장값(c5c_cw_v1)은 보지 않는다 */
      var list = (d && d.scheduler && d.scheduler.cleared) || [];
      for (var i = 0; i < list.length; i++) {
        var parts = String(list[i]).split("|");
        var id = cwBossIdByName(parts[0]);
        if (!id) continue;
        var b = cwBoss(id);
        var key = cwDiffKeyOf(b, parts[1]);
        if (!key) continue;
        var prev = st.bosses[id];
        if (!prev || cwDiffIndex(b, key) > cwDiffIndex(b, prev)) st.bosses[id] = key;
      }
    }
    return st;
  };
  /* 현황판용 계산 결과(편의) — C5._cwBoardState 로 챌린저스 점수·티어를 계산한다 */
  C5.cwBoardResult = function (ctx) {
    var st = null;
    try { st = C5._cwBoardState(ctx); } catch (e) { st = null; }
    if (!st) return null;
    try { return challengersCalc({ level: st.level, exp: st.exp, bosses: st.bosses }); } catch (e2) { return null; }
  };
  C5.calc = {
    liberation: liberationCalc, challengers: challengersCalc, crystals: crystalsCalc,
    symbols: symbolsCalc, convert: convertEstimate, estimateTraces: liberationEstimateTraces
  };

  /* ═══════════════════════════════════════════════════════════════════════
   * 점수 동기화 (P0 · 2026-12-17)
   *   본문은 _cwEffective() 로 계산하는데, 머리글('계산기 열기 현재 …점')·
   *   하단('지금 계산값')·티어 현황판은 index.html 의 CH5.score()(넥슨 API 기록)를
   *   썼다 → 본문이 31,700~168,400점이어도 나머지는 0점으로 남았어요.
   *   원인은 두 갈래였고 둘 다 고친다:
   *     ① 초기값이 '목표 프리셋(Lv.285 · 그랜드마스터)'이라 캐릭터 실제 기록과 달랐다
   *        → _defaultCwState 를 '내 캐릭터 레벨 + 실제 스케줄러 격파'로 맞췄다(초기값 동기화)
   *     ② 계산기를 만졌을 때는 계산값이 이기도록 — c5_tab_rest.js 의 cwCalc 는
   *        touched 일 때 계산값을 그대로 쓰고, 여기서는 같은 규칙을 CH5.score 에도 건다(안전망).
   *        손대지 않았으면 양쪽 모두 캐릭터 실제 기록값을 써요.
   * ─────────────────────────────────────────────────────────────────────── */
  C5.cwResult = function () {
    var st = C5._cwEffective();
    return challengersCalc({ level: st.level, exp: st.exp, bosses: st.bosses });
  };
  /* 안전망 — 계산기를 직접 만졌을 때(touched)만 CH5.score 를 계산값으로 바꿔요.
     · c5_tab_rest.js 의 cwCalc 가 같은 규칙(touched → 계산값)으로 맞춰져 있지만,
       그 파일이 바뀌거나 옛 판본이 섞여도 머리글·하단·현황판이 0점으로 돌아가지 않게 해요.
     · 손대지 않았으면(untouched) 캐릭터 실제 기록값을 그대로 둔다(일반 월드 표시도 보존).
     · 현황판에 직접 넣은 점수(manualPoint)는 항상 우선해요. */
  function cwScoreOverride(o) {
    return (o && typeof o === "object") ? o : {};
  }
  function cwResultFor(st) { return challengersCalc({ level: st.level, exp: st.exp, bosses: st.bosses || {} }); }
  function installScoreHook() {
    var CH = root.CH5;
    if (!CH || typeof CH.score !== "function") return false;
    if (CH.score.__c5hook) return true;
    var orig = CH.score;
    var wrapped = function () {
      var o = null;
      try { o = orig.apply(this, arguments); } catch (e) { o = null; }
      try { return cwScoreOverride(o); } catch (e2) { return o; }
    };
    wrapped.__c5hook = true;
    wrapped.__c5orig = orig;
    try { CH.score = wrapped; } catch (e3) { return false; }
    return true;
  }
  C5.installScoreHook = installScoreHook;
  installScoreHook();    /* index.html 이 CH5 를 먼저 만든다 — 있으면 바로 건다 */

  /* localStorage helpers (실패해도 조용히) */
  C5._KEY_CW = "c5c_cw_v1";
  C5._KEY_LIB = "c5c_lib_v1";
  C5._KEY_MESO = "c5c_meso_v1";
  /* 39차 — 계산기 상태(해방·결정석·점수)도 캐릭터별로 (P0 #3)
     · 캐릭터가 정해져 있으면 <키>@<이름토큰> 에 저장한다
     · 예전 공용 값이 있으면 지금 쓰는 캐릭터가 한 번만 가져간다(다른 캐릭터로 새지 않게) */
  function charToken() {
    var n = "";
    try { if (root.CH5 && typeof root.CH5.curChar === "function") n = String(root.CH5.curChar() || ""); } catch (e) { n = ""; }
    if (!n) { try { n = String((root.CH5 && root.CH5.state && root.CH5.state.name) || ""); } catch (e2) { n = ""; } }
    return n ? encodeURIComponent(n).replace(/%/g, "_") : "";
  }
  function scopedKey(k) {
    var t = charToken();
    return t ? (k + "@" + t) : k;
  }
  /* v171 — 미등록(손님) 전용 키. 캐릭터 값(공용 키)과 섞지 않고 «손님» 상태만 기기에 남긴다
     · 뮤즈 12-21 P1: 미등록 화면에서 티어 초기화 뒤 새로고침하면, 손님 상태를 메모리에만 둬서
       저장값이 사라지고 계산기가 기본 프리셋(Lv.285 · 118,900점)으로 되살아났어요 */
  function guestKey(k) { return k + "@__guest"; }
  function lsRawGet(k) {
    try { var s = root.localStorage && root.localStorage.getItem(k); return s === null || s === undefined ? null : s; } catch (e) { return null; }
  }
  /* ── 저장 상태의 주인 표시 (P0 · 2026-12-17 트랙2) ─────────────────────────
     증상: 등록 캐릭터의 계산기 값과 다른(예전 공용 키의) 값이 섞여 현황판은 '결정석 0/0'인데
           자동 흔적이 2,205로 뜨는 식으로 한 화면에서 두 값이 모순됐어요.
     원인: ① 캐릭터 스코프가 생기기 전에 저장된 '공용 키'(c5c_lib_v1)가 남아 있고
           ② 현황판(c5_tab_dash)은 그 공용 키만 읽으며 ③ 다른 캐릭터의 값도 그대로 승계됐어요.
     처방: 저장값에 __owner(캐릭터 토큰)를 찍고, 다른 주인의 값은 읽지 않아요.
           또 스코프 키에 쓸 때 공용 키도 같은 값으로 맞춰 둔다(현황판이 그 키를 읽기 때문). */
  function ownerOf(v) { return (v && typeof v === "object" && typeof v.__owner === "string") ? v.__owner : null; }
  /* ── 주인 판정 (v123 · 2026-12-17 트랙2 P0) ───────────────────────────────
     증상: "다른 캐릭터의 보유 흔적·시작일·단계는 이 캐릭터에 쓰지 않아요"라고 안내하면서
           실제로는 Lv.30 새 캐릭터에 이전 캐릭터의 보유 1,950 · 진 힐라 · 시작일 2026-02-17 이 그대로 떴어요.
     원인: v122 의 ownerOk 는 **주인 표시가 없는 값(__owner 없음/"")** 을 '예전 공용 값(마이그레이션 대상)'으로 보고
           먼저 읽는 캐릭터에게 그대로 넘겼어요. 그래서 옛 판본이 공용 키(c5c_lib_v1)에 남긴 값이
           새 캐릭터(닉네임이 없거나 방금 등록)에 그대로 스며들었어요.
           캐릭터 스코프 키(c5c_lib_v1@이름)에 __owner 없이 저장된 옛 값도 같은 길로 새어 나갔어요.
     처방: 세 갈래로 못 박아요.
           ① 키 자체가 캐릭터를 가리키는 스코프 키  → 그 키는 이 캐릭터의 것 (주인 표시가 없어도 사용)
           ② 공용 키(c5c_lib_v1) → __owner 가 **지금 캐릭터와 같을 때만** 사용. 주인 없는 옛 값은 승계하지 않는다
           ③ 캐릭터 토큰이 없는 상태(미등록·조회 전) → 저장값을 아예 읽지 않는다(세션 메모리만)
     · 값마다 __sess(페이지 세션)를 찍어, 같은 화면 안에서도 다른 캐릭터가 쓴 메모리 사본을 구분해요. */
  C5._SESS = (function () { try { return "s" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36); } catch (e) { return "s0"; } })();
  function readOwnerRaw(raw) {
    try { var o = JSON.parse(raw); return { ok: true, owner: ownerOf(o), obj: o }; } catch (e) { return { ok: false, owner: null, obj: null }; }
  }
  C5._read = function (k, dflt) {
    var sk = scopedKey(k), me = charToken();
    /* ① 스코프 키 — 키에 캐릭터 토큰이 박혀 있으므로 주인 표시가 없어도 이 캐릭터의 값이어요.
       주인 표시가 있는데 다른 캐릭터면 쓰지 않는다(토큰이 겹치는 예외 방어). */
    function scopedOk(raw) {
      if (raw === null || raw === undefined) return false;
      var r = readOwnerRaw(raw);
      if (!r.ok) return true;                       /* 못 읽는 값은 예전처럼 넘긴다 */
      var o = r.owner;
      if (o === null) return true;                  /* 옛 판본이 스코프 키에 찍은 값 — 키가 주인이다 */
      if (!o) return false;                         /* 주인 없는 값 — 다른 캐릭터가 쓴 것일 수 있다 */
      return !!me && o === me;
    }
    /* ② 공용 키 — 같은 캐릭터가 찍은 값만. 주인 없는 옛 값은 절대 승계하지 않는다 */
    function sharedOk(raw) {
      if (raw === null || raw === undefined) return false;
      var r = readOwnerRaw(raw);
      if (!r.ok) return false;
      return !!me && !!r.owner && r.owner === me;
    }
    function memOk(v) {
      if (!v || typeof v !== "object") return false;
      var o = ownerOf(v);
      if (o === null) return true;                  /* 스코프 메모리: 키가 주인 */
      if (o === me) return true;
      return false;
    }
    /* ③ 캐릭터를 모르면(미등록·조회 전) 캐릭터 저장소(공용 키)는 읽지 않는다 — 이전 캐릭터 값이 스며들 마지막 구멍
       · v171 — 대신 «손님 전용 키»(guestKey)만 읽는다. 손님 키는 캐릭터가 있을 때는 쓰지도 읽지도 않아요 */
    if (!me) {
      var gk = guestKey(k);
      try {
        var gs = lsRawGet(gk);
        if (gs !== null && gs !== undefined) {
          var gr = readOwnerRaw(gs);
          if (gr.ok && gr.obj && typeof gr.obj === "object" && !gr.owner) return gr.obj;
        }
      } catch (eG) {}
      var mv = C5._MEM[gk];
      if (mv !== undefined && mv && typeof mv === "object" && mv.__sess === C5._SESS && !ownerOf(mv)) return mv;
      return dflt;
    }
    try {
      var s = lsRawGet(sk);
      if (s !== null && !scopedOk(s)) s = null;      /* 다른 캐릭터가 남긴 스코프 값 — 쓰지 않는다 */
      if (s === null) {
        /* 스코프 값이 없으면 공용 키를 본다 — 주인이 같은 값일 때만(옛 판본의 주인 없는 값은 승계 금지) */
        var g = lsRawGet(k);
        if (g !== null) {
          if (sharedOk(g)) {
            try { root.localStorage.setItem(sk, g); } catch (e1) {}   /* 이 캐릭터 스코프로 옮겨 둔다 */
            s = g;
          } else {
            /* 주인이 다르거나 주인 없는 옛 값 — 지워요. 현황판(c5_tab_dash)이 이 키를 읽기 때문 */
            try { root.localStorage.removeItem(k); } catch (eG) {}
          }
        }
      }
      if (s) return JSON.parse(s);
    } catch (e) {}
    if (C5._MEM[sk] !== undefined && memOk(C5._MEM[sk])) return C5._MEM[sk];
    return dflt;
  };
  C5._write = function (k, v) {
    var sk = scopedKey(k), me = charToken();
    if (v && typeof v === "object") {
      try { v.__owner = me || ""; } catch (e0) {}
      try { v.__sess = C5._SESS; } catch (e0b) {}   /* 같은 화면 안에서 캐릭터가 바뀌었는지 구분 */
    }
    if (!me) {
      /* 캐릭터 미등록(v171) — «손님 전용 키»에만 저장한다(다른 캐릭터로 새지 않게 · 공용 키는 건드리지 않음)
         · 새로고침해도 손님 초기화·계산기 상태가 유지돼요 */
      var gk2 = guestKey(k);
      C5._MEM[gk2] = v;
      try { if (root.localStorage) root.localStorage.setItem(gk2, JSON.stringify(v)); } catch (eG2) {}
      try { if (root.CH5 && typeof root.CH5.notifyLibChange === "function") root.CH5.notifyLibChange(); } catch (e0c) {}
      return;
    }
    C5._MEM[sk] = v;                       /* localStorage 를 못 쓰는 환경에서도 동작 */
    try {
      if (root.localStorage) {
        var raw = JSON.stringify(v);
        root.localStorage.setItem(sk, raw);
        /* 공용 키를 같이 맞춘다 — 현황판(c5_tab_dash.applySavedLib)이 이 키를 읽어요.
           같은 값이므로 어느 화면에서 읽어도 한 값이 된다(캐릭터를 바꾸면 __owner 로 걸러져요). */
        if (sk !== k) root.localStorage.setItem(k, raw);
      }
    } catch (e) {}
    /* 계산기 값이 바뀌면 상단 요약(현황판)도 다시 그린다 — P0 #9 */
    try { if (root.CH5 && typeof root.CH5.notifyLibChange === "function") root.CH5.notifyLibChange(); } catch (e2) {}
  };
  C5._MEM = {};
  /* 캐릭터 토큰이 잡혔는지 — 미등록(닉네임 없음)이면 저장값을 쓰지 않으므로 화면에 그 사실을 밝힌다 */
  C5._hasChar = function () { return !!charToken(); };
  C5._charLevel = function () {
    try {
      var api = C5._api;
      var d = api && typeof api.data === "function" ? api.data() : null;
      if (d && d.basic && d.basic.character_level) return int(d.basic.character_level);
      if (d && d.level) return int(d.level);
    } catch (e) {}
    var st = C5._read(C5._KEY_CW, null);
    return st && st.level ? int(st.level) : 0;
  };
  /* 스케줄러 이름 → 시즌5 보스 미션 id (이름이 조금 달라도 붙게) */
  var CW_NAME_ID = {
    "가디언엔젤슬라임": "guardian-angel-slime", "가엔슬": "guardian-angel-slime",
    "선택받은세렌": "chosen-seren", "감시자칼로스": "kalos-the-guardian",
    "최초의대적자": "the-first-adversary", "찬란한흉성": "radiant-ominous-star",
    "검은마법사": "black-mage", "진힐라": "verus-hilla", "듄켈": "guard-captain-darknell",
    "더스크": "giant-monster-gloom", "힐데": "hilde"
  };
  function cwBossIdByName(nm) {
    var s = String(nm || "").replace(/\s+/g, "").trim();
    if (!s) return null;
    for (var i = 0; i < CW_BOSSES.length; i++) {
      if (CW_BOSSES[i].name.replace(/\s+/g, "") === s) return CW_BOSSES[i].id;
    }
    if (CW_NAME_ID[s]) return CW_NAME_ID[s];
    for (var j = 0; j < CW_BOSSES.length; j++) {
      var bn = CW_BOSSES[j].name.replace(/\s+/g, "");
      if (s.indexOf(bn) >= 0) return CW_BOSSES[j].id;
    }
    return null;
  }
  function cwDiffKeyOf(boss, label) {
    var s = String(label || "").toLowerCase().replace(/\s+/g, "");
    var m = { "노말": "normal", "노멀": "normal", "이지": "easy", "하드": "hard", "카오스": "chaos", "익스트림": "extreme" };
    var key = m[s] || s;
    return cwDiffIndex(boss, key) >= 0 ? key : null;
  }

  /* 기본 상태 = '내 캐릭터 지금' (P0 · 2026-12-17)
     · 예전에는 목표 프리셋(Lv.285 · 그랜드마스터 · 보스 13종)을 그대로 깔아서
       새 캐릭터가 Lv.285·그랜드마스터를 '상속'했고, 계산기 본문만 118,400점인데
       머리글·현황판은 0점인 불일치가 생겼어요.
     · 이제는 캐릭터 레벨 + 이번 주 스케줄러에 찍힌 실제 격파만 켜 둬요.
       목표 세팅은 '빠른 설정' 버튼 한 번으로 그대로 적용돼요. */
  C5._realCwState = function () {
    var lv = C5._charLevel();
    var st = { level: lv >= 260 ? lv : 0, exp: 0, bosses: {}, touched: false };
    var d = null;
    try {
      var api = C5._api;
      d = api && typeof api.data === "function" ? api.data() : null;
    } catch (e) { d = null; }
    if (d && d.exp != null) st.exp = clamp(num(d.exp, 0), 0, 99.999);
    var list = (d && d.scheduler && d.scheduler.cleared) || [];
    for (var i = 0; i < list.length; i++) {
      var parts = String(list[i]).split("|");
      var id = cwBossIdByName(parts[0]);
      if (!id) continue;
      var b = cwBoss(id);
      var key = cwDiffKeyOf(b, parts[1]);
      if (!key) continue;
      var prev = st.bosses[id];
      if (!prev || cwDiffIndex(b, key) > cwDiffIndex(b, prev)) st.bosses[id] = key;
    }
    /* v148 (단방향 디폴트) — 현황판 «클리어 보스 입력» 에 찍어 둔 보스 기록을 계산기 기본값으로.
       · 계산기 저장값(c5c_cw_v1)과는 분리된 키(ch5_boss_sel)를 «읽기만» 해요 — 계산기에서 만져도 그쪽은 안 바뀌어요.
       · v152 — API 격파 ∪ 클리어 보스 입력의 «최종 선택»(bossSelEffective, 미격파 포함)을 그대로 써요 */
    try {
      var dash0 = root.C5_TAB_DASH;
      var eff0 = (dash0 && typeof dash0.bossSelEffective === "function") ? dash0.bossSelEffective(d && d.name, C5, d) : null;
      if (eff0) {
        for (var eid0 in eff0) {
          if (!Object.prototype.hasOwnProperty.call(eff0, eid0) || !eff0[eid0]) continue;
          var eb0 = cwBoss(eid0); if (!eb0) continue;
          var ek0 = cwDiffKeyOf(eb0, eff0[eid0]); if (!ek0) continue;
          st.bosses[eid0] = ek0;
        }
      } else if (dash0 && typeof dash0.bossSelManual === "function") {
        var man0 = dash0.bossSelManual(d && d.name, C5) || {};
        for (var mid0 in man0) {
          if (!Object.prototype.hasOwnProperty.call(man0, mid0) || !man0[mid0]) continue;
          var mb0 = cwBoss(mid0); if (!mb0) continue;
          var mk0 = cwDiffKeyOf(mb0, man0[mid0]); if (!mk0) continue;
          var mp0 = st.bosses[mid0];
          if (!mp0 || cwDiffIndex(mb0, mk0) > cwDiffIndex(mb0, mp0)) st.bosses[mid0] = mk0;
        }
      }
    } catch (eMan0) {}
    return st;
  };
  C5._defaultCwState = function () {
    var g = "gm285";
    try {
      var pr = root.CH5 && typeof root.CH5.prefs === "function" ? root.CH5.prefs() : null;
      if (pr && pr.goal && (pr.goal === "gm281" || pr.goal === "gm285" || pr.goal === "challenger") && CW_PRESETS[pr.goal]) g = pr.goal;
    } catch (e) {}
    var p = CW_PRESETS[g] || CW_PRESETS.gm285;
    var bosses = {}, k;
    if (p && p.bosses) for (k in p.bosses) if (Object.prototype.hasOwnProperty.call(p.bosses, k)) bosses[k] = p.bosses[k];
    return { level: p ? p.level : 285, exp: p ? (p.exp || 0) : 0, bosses: bosses, touched: false };
  };

  /* ═══════════════════════════════════════════════════════════════════════
   * 6. 화면 마운트 — index.html 의 #calc-lib / #calc-meso / #calc-cw
   *    · 마운트 자리는 데이터 속성(data-calc)으로도 찾는다
   *    · 상태는 localStorage 에 남겨 탭을 옮겨도 유지된다
   * ═══════════════════════════════════════════════════════════════════════ */
  var CSS_ID = "c5c-style";
  var CSS = [
    ".c5c{font:inherit;color:inherit}",
    ".c5c *{box-sizing:border-box}",
    ".c5c-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:6px 0}",
    ".c5c-f{display:flex;align-items:center;gap:5px;font-size:12px;color:#98a0b3}",
    ".c5c input[type=date],.c5c input[type=number],.c5c select{background:#121212;color:#e9ebf2;",
    "border:1px solid #333333;border-radius:7px;padding:5px 7px;font:inherit;font-size:12px;min-width:0}",
    ".c5c input[type=number]{width:74px;text-align:right}",
    ".c5c input:disabled{opacity:.85;border-style:dashed;background:#0e0e0e}",
    ".c5c button{background:#1e1e1e;color:#e9ebf2;border:1px solid #333333;border-radius:7px;",
    "padding:5px 9px;font:inherit;font-size:12px;font-weight:600;cursor:pointer}",
    ".c5c button.on{background:linear-gradient(180deg,#2a1113,#1d0d0f);border-color:#7f1d1d;color:#ffc2c2}",
    ".c5c button:active{transform:translateY(1px)}",
    ".c5c-b{display:flex;align-items:center;gap:6px;padding:5px 0;border-top:1px solid #252525;font-size:12.5px}",
    ".c5c-b:first-of-type{border-top:0}",
    ".c5c-b img{width:22px;height:22px;border-radius:5px;object-fit:contain;object-position:center;display:block;margin:0 auto;flex:0 0 auto}",
    ".c5c-b .nm{flex:1 1 78px;min-width:70px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".c5c-b .pt{color:#ffc2c2;font-weight:700;font-variant-numeric:tabular-nums;min-width:52px;text-align:right}",
    ".c5c-b .pt.zero{color:#6b7385}",
    ".c5c-out{margin:9px 0 2px;padding:10px 11px;border:1px solid #3a1d20;border-radius:10px;",
    "background:linear-gradient(180deg,#1b1114,#141016)}",
    ".c5c-out .big{font-size:17px;font-weight:800;color:#ffd0d0;letter-spacing:-.01em}",
    ".c5c-out .sub{font-size:12px;color:#98a0b3;margin-top:3px}",
    ".c5c-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:6px;margin-top:6px}",
    ".c5c-kv{background:#141414;border:1px solid #262626;border-radius:8px;padding:7px 9px}",
    ".c5c-kv b{display:block;font-size:14px;color:#e9ebf2;font-variant-numeric:tabular-nums}",
    ".c5c-kv span{font-size:11px;color:#8b93a6}",
    ".c5c-tbl{width:100%;border-collapse:collapse;font-size:12px;margin-top:6px}",
    ".c5c-tbl th{color:#8b93a6;font-weight:600;text-align:right;padding:4px 5px;border-bottom:1px solid #292929;white-space:nowrap}",
    ".c5c-tbl th:first-child{text-align:left}",
    ".c5c-tbl td{padding:4px 5px;border-bottom:1px solid #1f1f1f;text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}",
    ".c5c-tbl td:first-child{text-align:left;color:#cfd4e0}",
    ".c5c-tbl tr.pass td:first-child{color:#ffb4b4}",
    ".c5c-scroll{max-height:264px;overflow:auto;-webkit-overflow-scrolling:touch}",
    ".c5c-note{font-size:11px;color:#7c8398;margin-top:6px;line-height:1.45}",
    ".c5c-warn{font-size:11.5px;color:#fca5a5;margin-top:6px}",
    ".c5c-tag{display:inline-block;font-size:10.5px;color:#ffb4b4;background:rgba(239,68,68,.12);",
    "border:1px solid rgba(239,68,68,.35);border-radius:99px;padding:1px 7px;margin-left:5px}",
    ".c5c-bg{display:grid;grid-template-columns:repeat(auto-fit,minmax(128px,1fr));gap:5px;margin-top:6px}",
    ".c5c-bg .it{display:flex;align-items:center;justify-content:flex-start;gap:5px;background:#141414;border:1px solid #262626;",
    "border-radius:8px;padding:4px 6px;font-size:11.5px}",
    ".c5c-bg .it img{width:20px;height:20px;border-radius:4px;object-fit:contain;object-position:center;display:block;margin:0 auto;flex:0 0 auto}",
    ".c5c-bg .it .nm{flex:1 1 0;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#cfd4e0}",
    ".c5c-bg .it select{width:76px;flex:0 0 76px;font-size:11px;padding:2px 3px;border-radius:5px}",
    ".c5c-bg .it.done{border-color:rgba(239,68,68,.45);background:rgba(239,68,68,.08)}",
    /* ── [3] 메애기 스타일 챌섭 포인트 시뮬레이터 ── */
    ".c5cw-sec{position:relative;margin-top:10px;padding:12px 11px;border-radius:10px;background:#121212;border:1px solid #262626}",
    /* v156 — 계산기 안에서도 보스 타일이 카드 가로폭을 꽉 채우도록 섹션·그리드를 좌우로 펼쳐요(타일 ~49px · 6열) */
    "#calc-cw .c5cw-sec{margin-left:-11px;margin-right:-11px}",
    "#calc-cw .c5cw-bgrid{margin-left:-11px;margin-right:-11px}",
    ".c5cw-lvwrap{display:flex;align-items:center;justify-content:center;gap:12px;margin-bottom:12px}",
    ".c5cw-lvtxt{text-align:right;line-height:1.25}",
    ".c5cw-lvtxt b{display:block;font-size:12px;color:#f2f4fa}",
    ".c5cw-lvtxt span{font-size:10px;color:#8e95a8}",
    ".c5cw-lvinp{width:96px;padding:6px 10px;border-radius:99px;background:#191919;border:1px solid #313131;color:#fff;font-family:inherit;font-variant-numeric:tabular-nums;font-size:13px;font-weight:800;text-align:center;-moz-appearance:textfield;appearance:textfield}",
    /* 숫자 스피너가 자리를 먹어 placeholder(260~295)가 잘리던 문제 — 스피너를 숨긴다 (P1 · v124) */
    ".c5cw-lvinp::-webkit-outer-spin-button,.c5cw-lvinp::-webkit-inner-spin-button{-webkit-appearance:none;margin:0}",
    /* placeholder '260~295'가 88px에서 '260~29'로 잘리던 문제 — 글자 크기·여백을 줄여 끝까지 보이게 (P1) */
    ".c5cw-lvinp::placeholder{font-size:11px;font-weight:700;letter-spacing:-.2px;color:#7b8296;opacity:1}",
    ".c5cw-lvinp::-webkit-input-placeholder{font-size:11px;font-weight:700;letter-spacing:-.2px;color:#7b8296}",
    /* v193 — 주간 미션 참여 주차 셀렉트(.c5cw-wkrow/.c5cw-wksel) 없앰 (주간 성장 미션은 포인트 0점 · 코인 1,500/주) */
    ".c5cw-bhd{text-align:center;margin-bottom:8px}",
    ".c5cw-bhd b{display:block;font-size:12.5px;color:#f3f5fa}",
    ".c5cw-bhd span{font-size:10px;color:#8a92a6}",
    /* v155 — 보스 타일 그리드 통일(보스·해방 목표 루트 · 티어·계산 목표 미션 · 클리어 보스 입력) · 약 25% 축소
       타일 45px · 이미지 38px · 이름 8.5px · 난이도 7px (가운데 정렬 5열 = 241px) */
    /* v156 — 보스 타일 15% 축소 + 한 줄 6열로 가로폭을 꽉 채워요(좌우 빈 여백 없음) */
    ".c5cw-bgrid{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:5px 4px;margin:0 auto}",
    "@media(max-width:520px){.c5cw-bgrid{grid-template-columns:repeat(6,minmax(0,1fr));gap:5px 4px}}",
    ".c5cw-btile{position:relative;display:flex;flex-direction:column;align-items:center;gap:2px;width:100%;min-width:0;box-sizing:border-box;padding:3px 2px 5px;border:1.5px solid #2b2b2b;border-radius:8px;background:#141414;color:#aeb6c8;font:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}",
    ".c5c button.c5cw-btile{padding:3px 2px 5px;border:1.5px solid #2b2b2b;border-radius:8px;background:#141414;color:#aeb6c8;font-size:9px;font-weight:700}",
    ".c5cw-bimg{position:relative;width:100%;max-width:44px;aspect-ratio:1/1;flex:none;border-radius:6px;overflow:hidden;border:1px solid #282828;background:#0e0e0e;display:flex;align-items:center;justify-content:center}",
    ".c5cw-bimg img{width:100%;height:100%;object-fit:cover;display:block;filter:brightness(.76);transition:filter .15s}",
    ".c5cw-btile.done .c5cw-bimg{border-color:#ef4444}",
    ".c5cw-btile.done.full .c5cw-bimg img{filter:brightness(.38)}",
    ".c5cw-btile.is-open .c5cw-bimg{border-color:#fca5a5;box-shadow:0 0 0 1.5px rgba(239,68,68,.55)}",
    ".c5cw-chk{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:20px;font-weight:900;color:#fecdd3;text-shadow:0 1px 5px rgba(0,0,0,.85);pointer-events:none}",
    ".c5cw-dots{position:absolute;left:0;right:0;bottom:2px;display:flex;justify-content:center;gap:2px;pointer-events:none}",
    ".c5cw-dots i{width:5px;height:5px;transform:rotate(45deg);border-radius:1px;background:rgba(255,255,255,.22);border:1px solid rgba(0,0,0,.6)}",
    ".c5cw-dots i.on{background:#ef4444;border-color:#7f1d1d}",
    ".c5cw-bnm{font-size:9px;font-weight:700;letter-spacing:-.04em;line-height:1.15;height:11px;width:100%;white-space:nowrap;text-align:center;overflow:hidden;text-overflow:ellipsis}",
    ".c5cw-btile.done .c5cw-bnm{color:#f3f5fa;font-weight:700}",
    ".c5cw-tip{display:none;position:absolute;z-index:45;left:6px;top:6px;width:min(260px,calc(100% - 12px));padding:9px 10px;border-radius:10px;background:#181818;border:1px solid rgba(239,68,68,.55);box-shadow:0 12px 28px rgba(0,0,0,.68)}",
    ".c5cw-tip.open{display:block}",
    ".c5cw-tip::after{content:'';position:absolute;left:var(--arr-x,50%);width:10px;height:10px;background:#181818;border-right:1px solid rgba(239,68,68,.55);border-bottom:1px solid rgba(239,68,68,.55);transform:translateX(-50%) rotate(45deg)}",
    ".c5cw-tip.above::after{bottom:-6px}",
    ".c5cw-tip.below::after{top:-6px;transform:translateX(-50%) rotate(225deg)}",
    ".c5cw-tiphd{display:flex;align-items:center;gap:7px;margin-bottom:7px}",
    ".c5cw-tiphd img{width:24px;height:24px;border-radius:6px;object-fit:contain}",
    ".c5cw-tiphd b{font-size:12.5px;color:#f3f5fa}",
    ".c5cw-tiphd span{font-size:10.5px;color:#9aa2b6}",
    ".c5cw-tipx{margin-left:auto;background:none;border:0;color:#8e96a8;font-size:15px;padding:2px 5px;cursor:pointer}",
    ".c5lib-sec{position:relative;margin-top:10px;padding:12px 11px;border-radius:10px;background:#121212;border:1px solid #262626}",
    ".c5lib-bgrid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:9px 8px}",
    ".c5lib-card{position:relative;display:flex;flex-direction:column;align-items:center;gap:4px;padding:4px 4px 6px;border-radius:9px;background:#141414;border:1.5px solid #2b2b2b;color:#cfd6e6;cursor:pointer;-webkit-tap-highlight-color:transparent;min-width:0}",
    /* v189 — .c5c button{padding:5px 9px} 가 카드 패딩을 덮어써서 안쪽이 39.5px 로 좁아지던 문제 → 카드 패딩을 그대로 쓴다 */
    ".c5c button.c5lib-card{padding:4px 4px 6px}",
    ".c5lib-card.done{border-color:#ef4444}",
    ".c5lib-card.is-open{border-color:#fca5a5;box-shadow:0 0 0 1.5px rgba(239,68,68,.55)}",
    ".c5lib-diff{position:absolute;right:3px;bottom:3px;padding:1px 4px;border-radius:4px;font-size:8px;font-weight:900;letter-spacing:.02em;text-transform:uppercase;color:#fff;background:rgba(14,14,14,.9);border:1px solid rgba(255,255,255,.22);pointer-events:none}",
    ".c5lib-clrd{position:absolute;left:3px;top:3px;width:15px;height:15px;border-radius:99px;background:#16a34a;color:#fff;font-size:9px;font-weight:900;display:flex;align-items:center;justify-content:center;pointer-events:none;border:1px solid rgba(255,255,255,.35)}",
    ".c5lib-info{font-size:9.5px;font-weight:700;color:#fca5a5;background:rgba(239,68,68,.12);border:1px solid rgba(239,68,68,.3);border-radius:4px;padding:1px 4px;white-space:nowrap;max-width:100%;font-variant-numeric:tabular-nums;letter-spacing:-.02em}",
    /* v189 — 3자리 이상(+600 등)은 좁은 카드에서 알약 밖으로 넘쳐 카드 테두리를 뚫었다 → 두 줄로 감싼다 */
    ".c5lib-info.long{white-space:normal;line-height:1.15;letter-spacing:0;text-align:center}",
    ".c5lib-info.off{color:#8e95a8;background:#1a1a1a;border-color:#2f2f2f}",
    ".c5lib-prow{display:flex;flex-wrap:wrap;gap:4px;margin-top:7px;padding-top:7px;border-top:1px solid #272727;align-items:center}",
    ".c5lib-plab{font-size:10px;color:#8e96a8;margin-right:2px;font-weight:700}",
    ".c5lib-pbtn{padding:4px 7px;border-radius:7px;background:#121212;border:1px solid #2f2f2f;color:#cfd6e6;font-size:10.5px;font-weight:700;cursor:pointer}",
    ".c5lib-pbtn.sel{background:#ef4444;border-color:#ef4444;color:#fff}",
    ".c5lib-cbtn{margin-left:auto;padding:4px 8px;border-radius:7px;background:#121212;border:1px solid #2f2f2f;color:#9aa2b6;font-size:10.5px;font-weight:700;cursor:pointer}",
    ".c5lib-cbtn.sel{background:rgba(239,68,68,.18);border-color:#ef4444;color:#fecaca}",
    ".c5cw-diffs{display:flex;flex-wrap:wrap;gap:5px}",
    ".c5cw-dbtn{flex:1 1 auto;min-width:64px;display:inline-flex;flex-direction:column;align-items:center;gap:1px;padding:6px 8px;border-radius:8px;background:#121212;border:1px solid #2f2f2f;color:#cfd6e6;font-size:11px;font-weight:700;cursor:pointer}",
    ".c5cw-dbtn i{font-style:normal;font-size:9.5px;color:#8c93a6;font-weight:600}",
    ".c5cw-dbtn.sub{background:rgba(239,68,68,.09);border-color:rgba(239,68,68,.35);color:#ffd2d2}",
    ".c5cw-dbtn.sel{background:linear-gradient(180deg,#ef4444,#b91c1c);border-color:#ef4444;color:#fff}",
    ".c5cw-dbtn.sel i{color:#ffe4e6}",
    ".c5cw-dbtn em.c5cw-dlv{font-style:normal;font-size:8.5px;font-weight:800;color:#94a3b8;letter-spacing:-.02em}",
    ".c5cw-dbtn.sel em.c5cw-dlv{color:#ffe4e6}",
    ".c5cw-dbtn.lock{opacity:.62;border-style:dashed}",
    ".c5cw-res{margin-top:10px;padding:13px 11px;border-radius:10px;background:#121212;border:1px solid #262626;text-align:center}",
    ".c5cw-rtit{font-size:12.5px;font-weight:800;color:#f3f5fa;margin-bottom:10px}",
    ".c5cw-tgrid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px 4px;margin-bottom:10px}",
    ".c5cw-tcell{display:flex;flex-direction:column;align-items:center;gap:3px}",
    ".c5cw-tcell img{width:34px;height:34px;object-fit:contain;filter:grayscale(.9);opacity:.35}",
    ".c5cw-tcell.on img{filter:none;opacity:1}",
    ".c5cw-tcell.hold img{filter:grayscale(.55);opacity:.55}",
    ".c5cw-tcell.hold span{color:#fca5a5}",
    ".c5cw-lock{font-size:9px;line-height:1;margin-top:-2px}",
    ".c5cw-gate{font-size:11px;color:#9aa2b6;margin:-4px 0 8px;line-height:1.6;text-align:left}",
    ".c5cw-tbar{width:100%;height:4px;border-radius:99px;background:#212121;overflow:hidden}",
    ".c5cw-tbar i{display:block;height:100%;background:#6366f1;border-radius:99px}",
    ".c5cw-tcell.locked .c5cw-tbar{background:repeating-linear-gradient(45deg,#212121,#212121 4px,#2a2030 4px,#2a2030 8px)}",
    ".c5cw-tcell.locked .c5cw-tbar i{background:#b91c1c}",
    ".c5cw-tcell span{font-family:inherit;font-variant-numeric:tabular-nums;font-size:9.5px;color:#788096}",
    ".c5cw-tcell.on span{color:#e2e8f0;font-weight:700}",
    /* 티어 사다리 — 이름·쉼표 (P1 · 2026-12-17) */
    ".c5cw-tnm{font-size:8.5px;font-weight:700;color:#98a0b3;line-height:1.15;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    ".c5cw-tcell.on .c5cw-tnm{color:#e2e8f0}",
    ".c5cw-tcell.hold .c5cw-tnm{color:#fca5a5}",
    /* 보스 타일 — 부분 난이도를 글자로 (P1 · 2026-12-17) */
    ".c5cw-bdif{display:block;width:100%;box-sizing:border-box;height:12px;font-size:7px;font-weight:800;color:#fca5a5;background:rgba(239,68,68,.12);border:1px solid rgba(239,68,68,.3);border-radius:3px;padding:0 1px;line-height:10px;text-align:center;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    ".c5cw-bdif:empty{border-color:transparent;background:transparent}",
    ".c5cw-bdif.full{color:#bbf7d0;background:rgba(34,197,94,.12);border-color:rgba(34,197,94,.35)}",
    ".c5cw-btile.part .c5cw-bimg{border-color:#b45309}",
    ".c5cw-btile.lock .c5cw-bimg{opacity:.55}",
    ".c5cw-btile.lock .c5cw-bnm{color:#94a3b8}",
    ".c5cw-lock2{position:absolute;right:0;bottom:0;padding:0 2px;border-radius:4px;background:#7f1d1d;border:1px solid #ef4444;color:#fee2e2;font-size:7px;font-weight:800;line-height:1.4;letter-spacing:-.02em;white-space:nowrap}",
    ".c5cw-headline{font-size:14.5px;font-weight:800;color:#4ade80;line-height:1.4;margin:8px 0 11px}",
    ".c5cw-headline.none{color:#fca5a5}",
    ".c5cw-sumbox{display:inline-flex;flex-direction:column;gap:4px;min-width:210px;margin:0 auto;text-align:left}",
    ".c5cw-sumh{font-size:11px;font-weight:800;color:#cbd5e1;text-align:center;margin:4px 0 2px}",
    ".c5cw-sumrow{display:flex;align-items:center;justify-content:space-between;gap:14px;font-size:11.5px;color:#aeb6c8}",
    ".c5cw-sumrow .lbl{display:inline-flex;align-items:center;gap:5px}",
    ".c5cw-sumrow img{width:14px;height:14px;object-fit:contain}",
    ".c5cw-sumrow b{font-family:inherit;font-variant-numeric:tabular-nums;color:#f3f5fa}",
    ".c5cw-max{font-style:normal;font-size:9px;font-weight:700;color:#8b93a6;margin-left:2px}",
    ".c5cw-sumopt{display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:10.5px;color:#94a3b8;",
      "border-top:1px dashed #2f2f2f;border-bottom:1px dashed #2f2f2f;padding:5px 0;margin:1px 0}",
    ".c5cw-sumopt label{display:inline-flex;align-items:center;gap:5px;cursor:pointer;color:#cbd5e1}",
    ".c5cw-sumopt input{width:15px;height:15px;accent-color:#ef4444}",
    ".c5cw-sumtot{font-size:11px;color:#cfd6e6}",
    ".c5cw-sumtot b{font-family:inherit;font-variant-numeric:tabular-nums;font-size:12.5px;font-weight:800;color:#ffd7d7;margin-left:4px}",
    /* ── [6] 기준일 시세 & 스펙업 효율·템 추천 ── */
    ".c5p-top{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:2px 0 4px}",
    ".c5c .c5p-inp{width:96px!important}",
    ".c5p-btn{background:linear-gradient(180deg,#2a1113,#1d0d0f)!important;border-color:#7f1d1d!important;color:#ffd0d0!important}",
    ".c5p-btn:disabled{opacity:.6;cursor:wait}",
    ".c5p-msg{font-size:12px;color:#aab1c2;margin-top:8px;line-height:1.55;padding:9px 10px;border:1px dashed #333333;border-radius:9px;background:#121212}",
    ".c5p-h{font-size:12.5px;font-weight:700;color:#e9ebf2;margin:12px 0 4px;display:flex;align-items:center;gap:6px;flex-wrap:wrap}",
    ".c5p-sub{font-size:11px;color:#8b93a6;font-weight:500}",
    ".c5p-up{color:#ff8f6b}",
    ".c5p-down{color:#6fb2ff}",
    ".c5p-flat{color:#8b93a6}",
    ".c5p-sec{border:1px solid #262626;border-radius:9px;padding:8px 10px;margin-top:7px;background:#141414}",
    ".c5p-sec h4{margin:0 0 4px;font-size:12.5px;color:#ffc2c2;font-weight:700}",
    ".c5p-row{display:flex;align-items:center;gap:6px;padding:4px 0;border-top:1px solid #1f1f1f;font-size:12px;flex-wrap:wrap}",
    /* 시세표 밖 안내줄 — 검색했을 때만 나타난다 */
    ".c5p-offtable{opacity:.92}",
    ".c5p-offtable .pr{color:#94a3b8;font-weight:800;white-space:nowrap}",
    ".c5p-offtable .nm{line-height:1.5}",
    ".c5p-off-sec h4{color:#94a3b8}",
    ".c5p-sec .c5p-row:first-of-type{border-top:0}",
    ".c5p-row .nm{flex:1 1 110px;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#cfd4e0}",
    ".c5p-row .pr{font-variant-numeric:tabular-nums;font-weight:700;color:#ffd0d0;white-space:nowrap;text-align:right}",
    ".c5p-row .df{font-variant-numeric:tabular-nums;min-width:62px;text-align:right;white-space:nowrap;font-size:11.5px}",
    ".c5p-tag{display:inline-block;font-size:10px;border-radius:99px;padding:1px 6px;margin-left:4px;border:1px solid #333333;color:#aab1c2;font-weight:500;white-space:nowrap}",
    ".c5p-tag.ok{border-color:rgba(239,68,68,.45);color:#ffc2c2;background:rgba(239,68,68,.1)}",
    ".c5p-tag.no{color:#7c8398}",
    ".c5p-et{width:100%;border-collapse:collapse;font-size:11px}",
    ".c5p-etl{display:flex;align-items:baseline;justify-content:flex-end;gap:3px;line-height:1.35;white-space:nowrap}",
    ".c5p-etl span{font-size:9.5px;color:#9aa3b5;font-weight:500}",
    ".c5p-etl b{font-weight:700;font-variant-numeric:tabular-nums}",
    ".c5p-et th,.c5p-et td{padding:3px 4px;text-align:right;border-bottom:1px solid #1f1f1f;font-variant-numeric:tabular-nums;white-space:nowrap}",
    ".c5p-et th{color:#8b93a6;font-weight:600}",
    ".c5p-et th:first-child,.c5p-et td:first-child{text-align:left;color:#cfd4e0}",
    ".c5p-arr{font-size:8px;margin-left:2px;vertical-align:middle}",
    ".c5p details{margin-top:6px}",
    ".c5p summary{cursor:pointer;font-size:11.5px;color:#98a0b3;padding:3px 0}",
    /* v255 — 시세표·구매 기준 아코디언: 위/아래 쉐브론 화살표 하나(닫힘 ⌄ → 열림 ⌃) */
    ".c5p details:not(.c5more)>summary{list-style:none;display:flex;align-items:center;gap:5px;min-width:0;cursor:pointer}",
    ".c5p details:not(.c5more)>summary::-webkit-details-marker{display:none}",
    ".c5p details:not(.c5more)>summary::marker{display:none;content:\"\"}",
    ".c5p details:not(.c5more)>summary::after{content:\"\";margin-left:auto;width:16px;height:16px;flex:none;transition:transform .18s ease;background:center/16px 16px no-repeat url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='%239aa3b8' stroke-width='2.1' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M3.5 6l4.5 4.5L12.5 6'/%3E%3C/svg%3E\")}",
    ".c5p details:not(.c5more)[open]>summary::after{transform:rotate(180deg)}",
    /* 추천 목록 · 더보기 · 전체 시세표 접기 (39차) */
    ".c5p-btn-reco{background:linear-gradient(180deg,#3a1418,#221013)!important;border-color:#ef4444!important;color:#ffe1e1!important;font-weight:800!important}",
    ".c5p-loadbox{padding:14px 12px;border:1px solid rgba(239,68,68,.38);border-radius:10px;background:linear-gradient(180deg,#1a1013,#130d10);margin:6px 0}",
    ".c5p-loadrow{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}",
    ".c5p-loadttl{font-size:12px;font-weight:800;color:#ffe4e6}",
    ".c5p-ppct{font-size:13px;font-weight:900;color:#f87171;font-variant-numeric:tabular-nums}",
    ".c5p-pbar{height:8px;border-radius:99px;background:#241318;overflow:hidden;border:1px solid rgba(239,68,68,.25)}",
    ".c5p-pfill{height:100%;width:0%;border-radius:99px;background:linear-gradient(90deg,#dc2626,#f87171,#fca5a5);transition:width .12s ease-out}",
    ".c5p-pstage{margin-top:7px;font-size:10.5px;color:#cbd5e1;text-align:left}",
    ".c5p-top .c5p-budget{font-size:11px}",
    ".c5p-list{margin-top:4px}",
    ".c5p-scroll-wrap{position:relative}",
    ".c5p-list.scroll{max-height:335px;overflow-y:scroll;padding-right:6px;padding-bottom:10px;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#64748b #171717}",
    ".c5p-list.scroll::-webkit-scrollbar{width:6px;display:block}",
    ".c5p-list.scroll::-webkit-scrollbar-track{background:#171717;border-radius:99px}",
    ".c5p-list.scroll::-webkit-scrollbar-thumb{background:#64748b;border-radius:99px;border:1px solid #171717}",
    ".c5p-list.scroll::-webkit-scrollbar-thumb:active{background:#94a3b8}",
    /* v269 — «▾ 아래로 스크롤해서 더 보기» 는 스크롤 박스 바깥의 정상 플로우 안내(겹침 0) · 맨 아래 닿으면 자동 숨김 */
    ".c5p-scroll-fade{display:flex;align-items:center;justify-content:center;height:26px;margin-top:2px;font-size:11px;font-weight:700;color:#94a3b8;pointer-events:none;transition:opacity .15s ease}",
    ".c5p-scroll-fade.at-end{opacity:0;height:0;margin:0;overflow:hidden}",
    /* v269 — 전체 N개 보기: «아래로 스크롤해서 더 보기» 처럼 가벼운 중앙 텍스트 버튼(목록 스크롤 영역 안 맨 아래 정상 플로우) */
    ".c5p .c5p-morelink{display:flex;align-items:center;justify-content:center;width:100%;margin:0;padding:8px 14px;border:0;border-radius:0;background:transparent;color:#cbd5e1;font-family:inherit;font-size:12px;font-weight:600;line-height:1.2;cursor:pointer;-webkit-tap-highlight-color:transparent;box-shadow:none}",
    "html body #app .c5p .c5p-morelink{height:auto;min-height:0}",
    ".c5p .c5p-morelink:active{color:#f1f5f9}",
    /* v269 — × 닫기: 스크롤 영역 바깥 아래 가운데 단독 컴팩트 빨간 버튼 */
    ".c5p .c5p-closebtn{display:flex;align-items:center;justify-content:center;margin:8px auto 0;min-width:110px;width:fit-content;height:32px;min-height:0;padding:0 18px;border-radius:8px;border:1px solid rgba(220,38,38,.55);background:rgba(220,38,38,.16);color:#fca5a5;font-family:inherit;font-size:12px;font-weight:600;line-height:1;cursor:pointer;-webkit-tap-highlight-color:transparent;box-shadow:none}",
    "html body #app .c5p .c5p-closebtn{height:32px!important;min-height:0!important}",
    ".c5p .c5p-closebtn:active{background:rgba(220,38,38,.24)}",
    ".c5p-evbar{display:flex;align-items:center;gap:6px;margin:4px 0 6px;min-width:0}",
    ".c5p-evlbl{flex:none;font-size:10px;color:#8b93a6;font-weight:700;margin-right:0}",
    /* v268 — 기준 선택: 보스 장비 프리셋·계산기 MVP 와 같은 슬림 캡슐 알약 세그먼트 바 */
    ".c5p-evseg{flex:1 1 auto;display:flex;align-items:center;gap:2px;height:32px;padding:2px;box-sizing:border-box;border-radius:999px;background:#121318;border:1px solid #2a2f3a;min-width:0}",
    ".c5p .c5p-evseg .c5p-evb{flex:1 1 0;min-width:0;height:26px;min-height:26px;padding:0 6px;border-radius:999px;border:1px solid transparent;background:transparent;color:#98a0b3;font-family:inherit;font-size:11px;font-weight:800;line-height:1;display:inline-flex;align-items:center;justify-content:center;white-space:nowrap;cursor:pointer;-webkit-tap-highlight-color:transparent;box-shadow:none}",
    ".c5p .c5p-evseg .c5p-evb.on{background:rgba(220,38,38,.18);border-color:#dc2626;color:#fecaca}",
    "#app .c5p .c5p-evseg .c5p-evb{min-height:26px!important;height:26px!important;padding:0 6px!important}",
    ".c5p-tag.ev{background:rgba(251,191,36,.15);border:1px solid rgba(251,191,36,.42);color:#fde68a}",
    ".c5p-more{display:block;width:100%;margin-top:6px;padding:7px 8px;border-radius:9px;border:1px dashed #3f3f3f;background:#161616;color:#cfd6e0;font-family:inherit;font-size:11.5px;font-weight:700;cursor:pointer;-webkit-tap-highlight-color:transparent}",
    ".c5p-more:active{background:#1e1e1e}",
    ".c5p-row.c5p-up-item{align-items:flex-start;border-top:1px solid #1f1f1f;padding:7px 0;gap:8px}",
    ".c5p-ico{width:28px;height:28px;flex:none;object-fit:contain;border-radius:6px;background:#171717;border:1px solid #2a2a2a;padding:2px;margin-top:1px}",
    ".c5p-row.c5p-up-item .nm{white-space:normal;overflow:visible;text-overflow:clip;line-height:1.35}",
    ".c5p-metrics{display:flex;gap:6px;flex-wrap:wrap;margin-top:2px;font-variant-numeric:tabular-nums}",
    ".c5p-metrics .m{font-size:10.5px;font-weight:700;border-radius:6px;padding:1px 6px;border:1px solid #2e2e2e;white-space:nowrap}",
    ".c5p-metrics .pr2{color:#ffd0d0;background:rgba(239,68,68,.10);border-color:rgba(239,68,68,.32)}",
    ".c5p-metrics .gn{color:#a7e0b4;background:rgba(34,197,94,.10);border-color:rgba(34,197,94,.30)}",
    ".c5p-metrics .ef{color:#bcd0ff;background:rgba(96,165,250,.10);border-color:rgba(96,165,250,.30)}",
    ".c5p-tag.est{color:#fbd38d;border-color:rgba(245,158,11,.35);background:rgba(245,158,11,.08)}",
    ".c5p-tag.craft{color:#93c5fd;border-color:rgba(96,165,250,.35);background:rgba(59,130,246,.1)}",
    ".c5p-tag.buy{color:#86efac;border-color:rgba(74,222,128,.35);background:rgba(34,197,94,.1)}",
    ".c5p-tag.req{color:#fca5a5;border-color:rgba(248,113,113,.4);background:rgba(239,68,68,.12);font-weight:700}",
    ".c5p-tag.step{color:#ffd7d7;border-color:rgba(239,68,68,.32);background:#1b1216;font-weight:700}",
    /* v214 — 기간제 배지 · 참고가 직접 수정 */
    ".c5p-tag.period{color:#ffd7d7;border-color:rgba(239,68,68,.55);background:rgba(239,68,68,.16);font-weight:800}",
    ".c5p-peditwrap{display:inline-flex;align-items:center;gap:4px;margin-left:2px}",
    ".c5p-pedlb{font-size:10px;color:#8b93a6;font-weight:600}",
    ".c5p-pedit{width:58px;padding:2px 5px;border-radius:6px;border:1px solid #3a3a3a;background:#111;color:#ffd0d0;font:inherit;font-size:11px;font-weight:700;text-align:right}",
    /* 구매 순서 · 주의 (2026-12-17) */
    ".c5p-order{display:flex;flex-wrap:wrap;align-items:center;gap:5px;margin:2px 0 4px;padding:6px 8px;border-radius:8px;",
    ".c5p-acc{margin:2px 0 8px}",
    ".c5p-acc>summary{cursor:pointer;font-size:11px;font-weight:700;color:#9fb2d0;padding:4px 2px;list-style:none}",
    ".c5p-acc>summary::-webkit-details-marker{display:none}",
    ".c5p-acc[open]>summary{color:#dbeafe}",
    ".c5p-accd{padding:2px 0 0}",
    ".c5p-meta{line-height:1.6;color:#8b93a6}",
      "background:#141414;border:1px solid #2a2a2a;font-size:10.5px;color:#cfd6e6;line-height:1.5}",
    ".c5p-order .lb{font-weight:800;color:#ffd7d7;margin-right:2px;white-space:nowrap}",
    ".c5p-order .ch{display:inline-flex;flex-wrap:wrap;align-items:center;gap:4px}",
    ".c5p-order .ch>b{display:inline-flex;align-items:center;justify-content:center;min-width:14px;height:14px;padding:0 3px;",
      "border-radius:4px;background:rgba(239,68,68,.18);color:#ffd7d7;font-size:9px;font-weight:800}",
    ".c5p-order .ch>i{font-style:normal;color:#5b6373;margin:0 1px}",
    ".c5p-order .q{display:inline-flex;align-items:center;justify-content:center;width:12px;height:12px;border-radius:50%;",
      "background:#2a2a2a;color:#aeb6c8;font-size:8.5px;font-weight:800;cursor:help;vertical-align:middle}",
    ".c5p-caution{margin:0 0 6px;border:1px solid #2f2f2f;border-radius:8px;background:#131313;padding:5px 8px;font-size:10.5px;color:#cfd6e6}",
    ".c5p-caution>summary{cursor:pointer;font-weight:800;color:#fde68a;list-style:none;line-height:1.6}",
    ".c5p-caution>summary::-webkit-details-marker{display:none}",
    ".c5p-caution .c5p-note{margin-top:4px;color:#cbd5e1;line-height:1.55}",
    ".c5p-caution .c5p-note b{color:#fca5a5;margin-right:2px}",
    ".c5p-tablewrap summary{font-size:11.5px;font-weight:700;color:#98a0b3}",
    /* 시세표 검색 (P1 · 2026-12-17) */
    ".c5p-search{width:100%;margin:2px 0 6px;padding:6px 9px;border-radius:8px;border:1px solid #333333;background:#121212;color:#e9ebf2;font:inherit;font-size:12px}",
    ".c5p-searchwrap{display:flex;flex-direction:column;gap:2px;margin:2px 0 4px}",
    ".c5c-sub{color:#94a3b8;font-weight:600}",
    ".c5p-search::placeholder{color:#6b7385}",
    ".c5p-sec.c5p-hide,.c5p-row.c5p-hide,.c5p-tablewrap details.c5p-hide,.c5p-et tr.c5p-hide{display:none}",
    ".c5p-tablewrap .c5p-sec{margin-top:6px}",
    /* 빠른 설정 되돌리기 배너 */
    ".c5c-undo{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:0 0 7px;padding:7px 9px;border-radius:9px;" +
      "border:1px solid rgba(239,68,68,.42);background:rgba(239,68,68,.10);color:#ffd9d9;font-size:11.5px;line-height:1.4}",
    ".c5c-undo b{color:#fff}",
    ".c5c-undo button{margin-left:auto;border:1px solid rgba(239,68,68,.55);background:#1b1216;color:#ffd0d0;" +
      "font-family:inherit;font-size:11px;font-weight:800;border-radius:8px;padding:5px 9px;cursor:pointer;white-space:nowrap}",
    ".c5c-undo button:active{background:#2a1418}",
    /* ── v174 스펙 효율 (주요 8 · 세부 13) — 검빨 테마 ── */
    ".c5e{position:relative;background:#0d0d0d;border:1px solid #242424;border-radius:12px;padding:7px 8px 8px;color:#e9ebf2}",
    ".c5e-hd{display:flex;align-items:center;gap:4px;margin:0 2px}",
    ".c5e-title{font-size:13.5px;font-weight:800;color:#f3f5fa;letter-spacing:-.02em;display:flex;align-items:center;gap:5px}",
    /* v179 — ? 도움말 버튼(탭 가능) + 다크 팝오버. #app button{min-height:44px} 를 #app .c5e-q 로 덮어써 15×15 유지 */
    ".c5e-q{appearance:none;display:inline-flex;width:15px;height:15px;min-width:0;min-height:0;padding:0;margin:0;border-radius:50%;border:1px solid #555;background:transparent;color:#8b93a6;font:inherit;font-size:10px;font-weight:800;line-height:1;align-items:center;justify-content:center;font-style:normal;cursor:pointer;box-sizing:border-box}",
    "#app .c5e-q{min-height:0;height:15px;width:15px;min-width:0;padding:0;margin:0;line-height:1}",
    ".c5e-q.on{border-color:#ef4444;color:#fff;background:#2a1418}",
    ".c5e-pop{position:absolute;left:6px;top:28px;z-index:20;max-width:calc(100% - 12px);padding:7px 10px;border-radius:7px;border:1px solid rgba(239,68,68,.5);background:#141414;color:#f3f5fa;font-size:11.5px;font-weight:600;line-height:1.4;letter-spacing:-.01em;white-space:nowrap;box-shadow:0 6px 18px rgba(0,0,0,.7);box-sizing:border-box}",
    ".c5e-pop[hidden]{display:none}",
    /* v267 — 스펙 효율 접기 화살표도 공용 무테 둥근 회색 쉐브론 SVG 하나 · 열림(aria-expanded=1) 시 180° 회전 */
    ".c5e-fold{margin-left:auto;flex:none;width:20px;height:20px;padding:0;border:0;border-radius:0;background:center/16px 16px no-repeat url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='%239aa3b8' stroke-width='2.1' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M3.5 6l4.5 4.5L12.5 6'/%3E%3C/svg%3E\");color:transparent;font-size:0;line-height:0;cursor:pointer;transition:transform .18s ease}",
    ".c5e-fold[aria-expanded=\"1\"]{transform:rotate(180deg)}",
    ".c5e-fold:active{opacity:.7}",
    ".c5e-body{margin-top:2px}",
    ".c5e.folded .c5e-body{display:none}",
    /* v177 — 알약 토글 초슬림(총 높이 24px 이하). 모바일 #app button{min-height:44px} 가 pill·접기 버튼을 44px 로 키우던 것을 #app 특이성으로 덮어쓴다 */
    "#app .c5e-fold{min-height:0;height:20px;width:20px;padding:0}",
    ".c5e-seg{display:flex;justify-content:center;margin:0 0 4px;padding:0;min-height:0;line-height:0}",
    /* v178 — 알약 글자 정중앙 정렬(flex 중앙 · 높이 20px · line-height 1 · 한글 baseline 보정 padding-top 1px) · segwrap padding 1px 로 총 높이 24px 유지 */
    ".c5e-segwrap{display:inline-flex;align-items:center;border:1px solid #2c2c2c;background:#161616;border-radius:99px;padding:1px;gap:2px;box-sizing:border-box}",
    ".c5e-sg{appearance:none;display:inline-flex;align-items:center;justify-content:center;text-align:center;border:0;background:transparent;color:#b6bdcc;font:inherit;font-size:11.5px;font-weight:800;line-height:1;padding:0 10px;padding-top:1px;border-radius:99px;cursor:pointer;white-space:nowrap;min-height:0;height:20px;margin:0;box-sizing:border-box}",
    "#app .c5e-sg{display:inline-flex;align-items:center;justify-content:center;text-align:center;min-height:0;height:20px;padding:0 10px;padding-top:1px;line-height:1}",
    ".c5e-sg.on{background:linear-gradient(180deg,#ef4444,#c81e1e);color:#fff}",
    ".c5e-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}",
    ".c5e-tile{border:1px solid #383838;border-radius:10px;background:#141414;padding:5px 8px 7px;min-width:0}",
    ".c5e-tl{font-size:10.5px;font-weight:700;color:#e5e7eb;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.25}",
    ".c5e-gauge{position:relative;height:24px;margin-top:3px}",
    ".c5e-track{position:absolute;left:0;right:0;top:9px;height:6px;border-radius:99px;background:#3d3d3d;overflow:hidden}",
    ".c5e-track i{display:block;height:100%;background:linear-gradient(90deg,#dc2626,#ef4444);border-radius:99px}",
    ".c5e-badge{position:absolute;top:0;transform:translateX(-50%);min-width:28px;height:24px;padding:0 6px;box-sizing:border-box;border-radius:99px;background:#0b0b0b;border:1.5px solid #ef4444;color:#fff;font-family:inherit;font-variant-numeric:tabular-nums;font-size:11px;font-weight:800;display:inline-flex;align-items:center;justify-content:center;box-shadow:0 0 0 1.5px #141414}",
    ".c5e-badge.sm{font-size:9.5px;padding:0 4px}",
    ".c5e-tbl{width:100%;border-collapse:separate;border-spacing:0;table-layout:fixed;font-size:11px}",
    /* v179 — 세부 표 초슬림: 헤더 29px(select·복사 아이콘 24px) · 입력 행 30px(input 25px + td 2px) */
    ".c5e-tbl th{padding:2px 3px;border-bottom:1px solid #2a2a2a;color:#cbd5e1;font-weight:700;background:#151515;text-align:center;line-height:1.2}",
    /* v263 — 세부 스펙 효율 표 헤더 우측 단위 C5DD: 헤더 바 안(24~26px)에 깔끔히 · 단일 박스 */
    ".c5dd-btn.c5e-unit{width:100%;height:26px;min-height:0;padding:0 8px;box-sizing:border-box;font-size:11px;white-space:nowrap;justify-content:center;align-items:center;gap:3px;line-height:1}",
    "#app .c5dd-btn.c5e-unit{height:26px!important;min-height:26px!important;padding:0 8px!important;font-size:11px!important;line-height:1!important}",
    ".c5dd-btn.c5e-unit .c5dd-lbl{flex:0 1 auto;text-align:right;white-space:nowrap;overflow:visible;text-overflow:clip}",
    ".c5dd-btn.c5e-unit .c5dd-ar{width:12px;height:12px;background-size:12px 12px}",
    ".c5e-tbl th:first-child{border-top-left-radius:9px;width:82px}",
    ".c5e-tbl th:last-child{border-top-right-radius:9px;width:86px}",
    ".c5e-tbl td{padding:2px 3px;border-bottom:1px solid #1e1e1e;vertical-align:middle}",
    ".c5e-tbl tr:last-child td{border-bottom:0}",
    ".c5e-rl{color:#e5e7eb;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:11px}",
    ".c5e-inp{width:100%;box-sizing:border-box;height:25px;border:1px solid #3a3a3a;border-radius:6px;background:#0f0f0f;color:#f3f5fa;font:inherit;font-family:inherit;font-variant-numeric:tabular-nums;font-size:11.5px;font-weight:700;padding:0 7px;text-align:left}",
    ".c5e-inp:focus{outline:none;border-color:#ef4444}",
    ".c5e-out{text-align:right;font-family:inherit;font-variant-numeric:tabular-nums;font-weight:800;color:#fff;white-space:nowrap;font-variant-numeric:tabular-nums}",
    /* v179 — 헤더 맨 왼쪽 복사 아이콘 버튼(플로피 디스켓 SVG) · 24px 슬림 */
    ".c5e-cp{appearance:none;display:inline-flex;align-items:center;justify-content:center;width:26px;height:24px;min-height:0;min-width:0;margin:0;padding:0;border:1px solid #3a3a3a;border-radius:6px;background:#1a1a1a;color:#cbd5e1;cursor:pointer;box-sizing:border-box;line-height:0}",
    "#app .c5e-cp{min-height:0;height:24px;min-width:0;padding:0;margin:0;line-height:0}",
    ".c5e-cp:active{background:#2a1418}",
    ".c5e-cp.done{border-color:#ef4444;background:#2a1418;color:#ef4444}",
    ".c5e-cp svg{display:block;width:14px;height:14px}",
    ".c5e-unit{width:100%;box-sizing:border-box;height:24px;border:1px solid #3a3a3a;border-radius:6px;background:#141414;color:#f3f5fa;font:inherit;font-size:10.5px;font-weight:700;padding:0 4px 0 6px;line-height:1}",
    "#app .c5e-unit{min-height:0;height:24px;padding:0 4px 0 6px;font-size:10.5px;line-height:1}",
    ".c5e-note{font-size:10px;color:#8b93a6;line-height:1.45;margin-top:5px}",
    ".c5e-msg{color:#fca5a5;font-weight:700}",
    ".c5e-empty{font-size:12px;color:#9aa3b5;padding:9px 8px;text-align:center;line-height:1.55}"
  ].join("");

  /* ── v227 — 현재 퀘스트 커스텀 드롭다운 + 보유 흔적량 2칸 폼 (현황판 · 해방 계산기 공용) ── */
  var LIBQ_CSS = [
    ".c5lq-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:6px;align-items:end;margin-top:5px;min-width:0}",
    ".c5lq-col{min-width:0}",
    ".c5lq-lab{font-size:11px;font-weight:700;color:#c7cedd;text-align:center;margin-bottom:3px;line-height:1.2;white-space:nowrap}",
    ".c5lq-dd{position:relative;min-width:0}",
    ".c5lq-btn{display:flex;align-items:center;gap:6px;width:100%;min-width:0;box-sizing:border-box;background:#121214;color:#eef0f6;",
    "border:1px solid #3a3a40;border-radius:8px;padding:3px 8px;font:inherit;font-size:13px;font-weight:700;line-height:1.25;",
    "cursor:pointer;text-align:left;-webkit-tap-highlight-color:transparent}",
    ".c5lq-btn:focus{outline:none;border-color:#ef4444}",
    ".c5lq-dd.open .c5lq-btn{border-color:#ef4444;background:#17171a}",
    ".c5lq-dd.is-dis .c5lq-btn{opacity:.85;border-style:dashed;background:#0e0e0e;cursor:default}",
    ".c5lq-ico{width:22px;height:22px;flex:0 0 22px;border-radius:5px;object-fit:cover;background:#0d0d0d;display:block}",
    ".c5lq-nm{flex:1 1 0;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    /* v267 — c5lq 드롭다운 화살표도 공용 무테 둥근 코랄 쉐브론 SVG · 열림 시 180° 회전 */
    ".c5lq-arr{flex:0 0 auto;width:14px;height:14px;font-size:0;line-height:0;color:transparent;background:center/14px 14px no-repeat url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='%23fca5a5' stroke-width='2.1' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M3.5 6l4.5 4.5L12.5 6'/%3E%3C/svg%3E\");transition:transform .18s ease}",
    ".c5lq-dd.open .c5lq-arr{transform:rotate(180deg)}",
    ".c5lq-pop{position:absolute;z-index:70;left:0;top:calc(100% + 4px);min-width:100%;width:max-content;max-width:min(240px,calc(100vw - 32px));",
    "background:#1b1b1e;border:1px solid #3a3a40;border-radius:10px;padding:4px;box-shadow:0 14px 30px rgba(0,0,0,.72);",
    "max-height:min(60vh,360px);overflow-y:auto;-webkit-overflow-scrolling:touch}",
    ".c5lq-pop[hidden]{display:none}",
    ".c5lq-opt{display:flex;align-items:center;gap:8px;width:100%;box-sizing:border-box;background:transparent;border:0;border-radius:7px;",
    "padding:5px 8px;font:inherit;font-size:12.5px;font-weight:700;color:#dfe3ee;cursor:pointer;text-align:left;white-space:nowrap;",
    "-webkit-tap-highlight-color:transparent;min-height:36px}",
    ".c5lq-opt:hover,.c5lq-opt:active{background:#2c2c31}",
    ".c5lq-opt.sel{background:#36363c;color:#fff}",
    ".c5lq-onm{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis}",
    ".c5lq-oneed{font-style:normal;font-size:11px;font-weight:700;color:#9aa2b4;font-variant-numeric:tabular-nums}",
    ".c5lq-inwrap{position:relative;min-width:0}",
    ".c5lq-in{display:block;width:100%;min-width:0;box-sizing:border-box;background:#121214;color:#f1f2f7;border:1px solid #3a3a40;",
    "border-radius:8px;padding:0 48px 0 9px;height:34px;font:inherit;font-size:14px;font-weight:800;line-height:32px;text-align:left;",
    "font-variant-numeric:tabular-nums;-moz-appearance:textfield;appearance:textfield}",
    ".c5lq-in::-webkit-outer-spin-button,.c5lq-in::-webkit-inner-spin-button{-webkit-appearance:none;margin:0}",
    ".c5lq-in:focus{outline:none;border-color:#ef4444}",
    ".c5lq-in:disabled{opacity:.85;border-style:dashed;background:#0e0e0e}",
    ".c5lq-of{position:absolute;right:8px;top:50%;transform:translateY(-50%);font-size:10.5px;font-weight:700;color:#7c8398;",
    "pointer-events:none;font-variant-numeric:tabular-nums;white-space:nowrap}",
    ".c5lq-sum{margin-top:5px;font-size:11px;font-weight:700;color:#ffd0d0;text-align:center;line-height:1.4;",
    "font-variant-numeric:tabular-nums;white-space:normal;overflow-wrap:anywhere}",
    ".c5lq-head{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:6px 0 1px}",
    ".c5lq-title{font-size:12px;font-weight:800;color:#e9ecf5;margin-right:auto}",
    ".c5lq-mbtn{flex:0 0 auto;font:inherit;font-size:11.5px;font-weight:700;padding:2px 9px;border-radius:8px;border:1px solid #333;background:#1a1a1a;color:#cfd6e6;cursor:pointer}",
    ".c5lq-mbtn.on{background:linear-gradient(180deg,#2a1113,#1d0d0f);border-color:#7f1d1d;color:#ffc2c2}",
    /* 해방 계산기의 .c5c button 기본 스타일보다 우선 */
    /* 해방 계산기의 .c5c input[type=number]{width:74px;text-align:right} 보다 우선 — 2칸 폼 입력칸 */
    ".c5c input.c5lq-in{width:100%;min-width:0;padding:0 48px 0 9px;height:34px;text-align:left;font-family:inherit;font-size:14px;",
    "font-weight:800;color:#f1f2f7;background:#121214;border:1px solid #3a3a40;border-radius:8px;line-height:32px;box-sizing:border-box}",
    ".c5c input.c5lq-in:focus{outline:none;border-color:#ef4444}",
    ".c5c input.c5lq-in:disabled{opacity:.85;border-style:dashed;background:#0e0e0e}",
    ".c5c button.c5lq-btn{display:flex;align-items:center;gap:6px;width:100%;min-width:0;background:#121214;color:#eef0f6;",
    "border:1px solid #3a3a40;border-radius:8px;padding:3px 8px;font-size:13px;font-weight:700;line-height:1.25;text-align:left}",
    ".c5c button.c5lq-btn:active{transform:none}",
    ".c5c button.c5lq-opt{display:flex;align-items:center;gap:8px;width:100%;background:transparent;border:0;border-radius:7px;",
    "padding:5px 8px;font-size:12.5px;font-weight:700;color:#dfe3ee;text-align:left;white-space:nowrap;min-height:36px}",
    ".c5c button.c5lq-opt:active{transform:none}",
    ".c5c button.c5lq-opt.sel{background:#36363c;color:#fff}",
    ".c5c button.c5lq-mbtn{padding:2px 9px;border-radius:8px;border:1px solid #333;background:#1a1a1a;color:#cfd6e6;font-size:11.5px;font-weight:700}",
    ".c5c button.c5lq-mbtn.on{background:linear-gradient(180deg,#2a1113,#1d0d0f);border-color:#7f1d1d;color:#ffc2c2}",
    /* 모바일 #app button{min-height:44px} 보정 — v232: 필드 34px 슬림 · 목록 36px */
    "#app button.c5lq-btn{min-height:0;height:34px;padding:3px 8px}",
    "#app input.c5lq-in{min-height:0;height:34px}",
    "#app button.c5lq-opt{min-height:36px;height:36px;padding:4px 8px}",
    "#app button.c5lq-mbtn{min-height:0;height:28px;padding:2px 9px}",
    "@media(max-width:360px){.c5lq-btn{gap:4px;padding:3px 6px;font-size:12px}.c5lq-ico{flex-basis:18px;width:18px;height:18px}.c5lq-in{padding-right:42px}}"
  ].join("");

  function style() {
    if (!root.document) return;
    if (root.document.getElementById(CSS_ID)) return;
    var st = root.document.createElement("style");
    st.id = CSS_ID; st.textContent = CSS + LIBQ_CSS;
    (root.document.head || root.document.documentElement).appendChild(st);
  }
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  /* 보스 id → 실제 아이콘 파일명 (앱 assets/ 에 있는 이름과 맞춰요)
     · 계산기 id(gloom·hilla·darknell·blackmage)와 파일명이 달라 404 가 났다 (35차 수정) */
  var BOSS_FILE = {
    gloom: "giant-monster-gloom", hilla: "verus-hilla", darknell: "guard-captain-darknell",
    blackmage: "black-mage", lotus: "lotus", damien: "damien", lucid: "lucid", will: "will",
    zakum: "zakum", magnus: "magnus", vellum: "vellum", papulatus: "papulatus",
    "van-leon": "van-leon", arkarium: "arkarium", hilde: "hilde"
  };
  function icon(api, id) {
    var base = (api && api.assetBase) || "assets/";
    if (!id) return "";
    var f = BOSS_FILE[id] || id;
    return '<img src="' + base + "boss-" + f + '.png" alt="" loading="lazy" onerror="this.style.visibility=&#39;hidden&#39;">';
  }
  /* 같은 계산기가 여러 탭에 동시에 붙을 수 있다 — id 로 하나, [data-calc] 로 전부 찾는다 */
  function findMounts(name, id) {
    var doc = root.document, out = [], i;
    if (!doc) return out;
    var el = doc.getElementById(id);
    if (el) out.push(el);
    var list = doc.querySelectorAll('[data-calc="' + name + '"]');
    for (i = 0; list && i < list.length; i++) if (out.indexOf(list[i]) < 0) out.push(list[i]);
    return out;
  }
  /* v227 — 커스텀 보스 드롭다운(.c5lq-dd.open) 닫기 — 다른 드롭다운 열기 · 바깥 클릭 · ESC */
  function closeLqDds(except) {
    var doc = root.document;
    if (!doc || !doc.querySelectorAll) return;
    try {
      var dds = doc.querySelectorAll(".c5lq-dd.open");
      for (var i = 0; i < dds.length; i++) {
        if (except && (dds[i] === except || (dds[i].contains && dds[i].contains(except)))) continue;
        dds[i].classList.remove("open");
        var pp = dds[i].querySelector ? dds[i].querySelector(".c5lq-pop") : null;
        var bb = dds[i].querySelector ? dds[i].querySelector(".c5lq-btn") : null;
        if (pp) pp.hidden = true;
        if (bb) bb.setAttribute("aria-expanded", "false");
      }
    } catch (e) {}
  }
  C5.closeStageDds = closeLqDds;
  /* v227 — 커스텀 보스 드롭다운 클릭 처리 (현황판 «흔적 입력» · «보스·해방» 계산기 공용)
     버튼 클릭 → 팝오버 열기/닫기 (다른 드롭다운은 자동으로 닫아요)
     항목 클릭 → 해당 화면의 선택 처리(box._lqPick 또는 C5_TAB_DASH.libHeldPick) 후 즉시 닫아요 */
  C5.lqClick = function (el) {
    if (!el || !el.getAttribute) return;
    var kind = el.getAttribute("data-c5lq");
    var dd = el.closest ? el.closest(".c5lq-dd") : null;
    if (!dd) return;
    if (kind === "btn") {
      if (dd.classList.contains("is-dis") || el.disabled) return;
      var willOpen = !dd.classList.contains("open");
      closeLqDds(dd);
      dd.classList.toggle("open", willOpen);
      var pop = dd.querySelector(".c5lq-pop");
      if (pop) pop.hidden = !willOpen;
      el.setAttribute("aria-expanded", willOpen ? "true" : "false");
      return;
    }
    if (kind === "opt") {
      var box = el.closest ? el.closest('[data-calc="liberation"], #calc-lib, .c5d-libin') : null;
      if (box && typeof box._lqPick === "function") { box._lqPick(el.getAttribute("data-c5lq-val") || "van-leon", el); return; }
      try {
        if (root.C5_TAB_DASH && typeof root.C5_TAB_DASH.libHeldPick === "function") root.C5_TAB_DASH.libHeldPick(el);
      } catch (e) {}
    }
  };
  function installLqDocClose() {
    var doc = root.document;
    if (!doc || !doc.addEventListener || doc.__c5lqDocClose) return;
    doc.__c5lqDocClose = true;
    doc.addEventListener("click", function (e) {
      var tgt = e && e.target;
      try {
        var dds = doc.querySelectorAll(".c5lq-dd.open");
        for (var i = 0; i < dds.length; i++) {
          if (dds[i].contains && tgt && dds[i].contains(tgt)) continue;
          dds[i].classList.remove("open");
          var pp = dds[i].querySelector ? dds[i].querySelector(".c5lq-pop") : null;
          var bb = dds[i].querySelector ? dds[i].querySelector(".c5lq-btn") : null;
          if (pp) pp.hidden = true;
          if (bb) bb.setAttribute("aria-expanded", "false");
        }
      } catch (e2) {}
    }, true);
  }
  C5.installLqDocClose = installLqDocClose;
  /* Esc 로 열린 보스 팝오버를 닫는다 (P1 · 2026-12-17)
     · 계산기(해방·포인트) 팝오버는 캡처 단계 keydown 이 없어 탭·모달이 먼저 먹었다
     · 문서에 한 번만 건다 */
  var _keysBound = false;
  function installKeys() {
    var doc = root.document;
    if (!doc || !doc.addEventListener) return;
    try { installLqDocClose(); } catch (eLq) {}
    if (_keysBound) return;
    _keysBound = true;
    doc.addEventListener("keydown", function (e) {
      if (!e) return;
      var k = e.key || "";
      if (k !== "Escape" && k !== "Esc" && e.keyCode !== 27) return;
      var closed = 0, i;
      /* v227 — 열려 있는 커스텀 보스 드롭다운도 ESC 로 닫아요 */
      try {
        var dds = doc.querySelectorAll(".c5lq-dd.open");
        for (i = 0; i < dds.length; i++) {
          dds[i].classList.remove("open");
          var pp = dds[i].querySelector ? dds[i].querySelector(".c5lq-pop") : null;
          var bb = dds[i].querySelector ? dds[i].querySelector(".c5lq-btn") : null;
          if (pp) pp.hidden = true;
          if (bb) bb.setAttribute("aria-expanded", "false");
          closed++;
        }
      } catch (eDd) {}
      var libs = findMounts("liberation", "calc-lib");
      for (i = 0; i < libs.length; i++) {
        if (libs[i]._openLibBoss) { try { paintLib(C5._api, libs[i], null); closed++; } catch (e1) {} }
      }
      var cws = findMounts("cw", "calc-cw");
      for (i = 0; i < cws.length; i++) {
        if (cws[i].querySelector && cws[i].querySelector(".c5cw-tip.open")) {
          try { paintCw(C5._api, cws[i], null); closed++; } catch (e2) {}
        }
      }
      if (closed) { try { e.preventDefault(); e.stopPropagation(); } catch (e3) {} }
    }, true);
  }
  C5.installKeys = installKeys;
  function money(n) {
    n = num(n);
    if (n >= 100000000) {
      var eok = Math.floor(n / 100000000), man = Math.floor((n % 100000000) / 10000);
      return eok + "억" + (man ? " " + comma(man) + "만" : "");
    }
    if (n >= 10000) return comma(Math.floor(n / 10000)) + "만";
    return comma(n);
  }
  function won(n) {   /* 결정석 메소 표기: 억 단위 축약 */
    n = num(n);
    if (n >= 100000000) return (Math.round(n / 10000000) / 10) + "억";
    if (n >= 10000) return comma(Math.floor(n / 10000)) + "만";
    return comma(n);
  }

  /* ── 6-1. 해방 계산기 ─────────────────────────────────────────────────── */
  /* 온보딩·설정의 패스 선택(genPass, genPlus는 항상 false) — 계산기 기본값이 이 값을 따르게 한다(37차) */
  function prefsOf() {
    try { if (root.CH5 && typeof root.CH5.prefs === "function") return root.CH5.prefs() || {}; } catch (e) {}
    return {};
  }
  /* 제네시스 패스(흔적 3배) 단일 출처 — 현황판과 정확히 같은 규칙(캐릭터 API OR 설정)
     · 일반 월드에서도 패스는 있다(공식 1.2.422: 월드 제한 없음) — 세계 판정으로 막지 않는다 (v131)
     · 다만 일반 월드에서 산 패스는 Lv.255+ 해방 진행 캐릭터만 가능하므로, 그 아래 레벨이면
       설정값이 남아 있어도 ×1 로 읽는다 (v133 · libPassForChar) */
  function canonPass() {
    try { if (root.CH5 && typeof root.CH5.libPass === "function") return libPassForChar(!!root.CH5.libPass()); } catch (e) {}
    var pf = prefsOf();
    return libPassForChar(pf.genPass === true);
  }
  function canonPlus() {
    return false;   /* v208 — 옛 4번째 패스 제거: 저장값과 무관하게 항상 false */
  }
  function libDefaults(api) {
    var lib = api && api.liberation ? api.liberation() : null;
    var pf = prefsOf();
    /* 캐릭터의 '대적자의 힘'(liberation.pass)이 있으면 그게 사실값, 없으면 온보딩 설정값 */
    var passFromChar = !!(lib && lib.pass !== undefined && lib.pass !== null);
    var bosses = {};
    for (var i = 0; i < LIB_BOSSES.length; i++) {
      var b = LIB_BOSSES[i];
      var keys = [];
      for (var d in b.diffs) keys.push(d);
      bosses[b.id] = { difficulty: keys[keys.length - 1], party: 1, cleared: false, clearedDiff: null };
    }
    if (lib && lib.cleared && lib.cleared.length) {
      for (var j = 0; j < lib.cleared.length; j++) {
        var rec = lib.cleared[j];
        var bb = libBossByName(rec[0]);
        if (!bb) continue;
        var df = normDiff(rec[1]);
        if (bb.diffs[df] == null) continue;
        bosses[bb.id].difficulty = df;
        bosses[bb.id].cleared = true;
        bosses[bb.id].clearedDiff = df;   /* 이미 격파한 난이도 — 미격파를 눌러도 보유에 남는다 */
      }
    }
    return {
      startDate: libClampStart(ymd(todayLocal()), LIB_SEASON_START), stage: "van-leon",   /* 기본 = 퀘스트 처음(반 레온)부터 남은 6,500 */
      pass: canonPass(),
      passSrc: passFromChar ? "char" : "prefs",
      plus: canonPlus(),
      held: null, weeks: 1, weeksMax: 1, touched: false, bosses: bosses
    };
  }
  /* 이 화면이 보는 캐릭터의 레벨 — API 값만 봐요.
     (C5._charLevel 은 계산기 저장값까지 뒤지므로, 신규 캐릭터에 옛 레벨이 섞일 수 있어요) */
  function libCharLv(api) {
    var d = null;
    try {
      d = api && typeof api.data === "function" ? api.data() : null;
      if (d && d.basic && d.basic.character_level) return int(d.basic.character_level);
      if (d && d.level) return int(d.level);
    } catch (e) {}
    /* api 를 안 넘기는 호출(다른 탭·기준 문구)에서도 같은 캐릭터 레벨을 본다 (v133) */
    if (!d) {
      try {
        d = c5CharData();
        if (d && d.basic && d.basic.character_level) return int(d.basic.character_level);
        if (d && d.level) return int(d.level);
      } catch (e2) {}
    }
    return 0;
  }
  /* ══ v204 — 서버 DB 해방 흔적 (기본 흔적 + base_at 이후 격파 누적) ══
     · 서버 state.liberation_traces = { base_traces, base_at, clears:[{key,boss,base,at,...}] }
     · base_at 시점 스냅샷(at <= base_at)은 제외하고, 그 뒤 리셋 주차/월 단위로 잡힌 보스만
       중복 없이 더해요(서버가 key+boss 로 이미 중복 제거). 패스 배수는 지금 계산기 패스(×1/×3). */
  C5._dbLib = null;
  function libDbCalc(pass) {
    var db = C5._dbLib;
    if (!db || typeof db !== "object" || db.base_traces == null || !isFinite(Number(db.base_traces))) return null;
    var base = clamp(int(db.base_traces, 0), 0, LIB_TOTAL);
    var bat = String(db.base_at || "");
    var clears = Array.isArray(db.clears) ? db.clears : [];
    var extra = 0, items = [], i;
    for (i = 0; i < clears.length; i++) {
      var e = clears[i];
      if (!e || typeof e !== "object") continue;
      var at = String(e.at || "");
      if (bat && at <= bat) continue;
      var b = int(e.base, 0);
      if (b > 0) { extra += b; items.push(e); }
    }
    /* 서버가 같은 key+boss 를 중복 제거해 내려주지만, 혹시 중복이 섞여도 한 번만 세요 */
    var seen = {}, uniq = [], j, kk;
    for (i = 0; i < items.length; i++) {
      kk = String(items[i].key || "") + "|" + String(items[i].boss || "");
      if (seen[kk]) continue; seen[kk] = 1; uniq.push(items[i]);
    }
    if (uniq.length !== items.length) {
      extra = 0; for (j = 0; j < uniq.length; j++) extra += int(uniq[j].base, 0);
      items = uniq;
    }
    var mult = pass ? 3 : 1;
    var added = extra * mult;
    var total = clamp(base + added, 0, LIB_TOTAL);
    return { base: base, baseAt: bat, extra: extra, mult: mult, added: added, total: total, count: items.length, items: items };
  }
  C5._dbLibCalc = libDbCalc;
  function applyDbLibState(st) {
    var dbt = null;
    try { dbt = libDbCalc(st && st.pass); } catch (e) { dbt = null; }
    if (!dbt) return st;
    st.held = dbt.total; st.editing = true;
    st.dbBase = dbt.base; st.dbBaseAt = dbt.baseAt; st.dbAdded = dbt.added;
    st.dbExtra1x = dbt.extra; st.dbTotal = dbt.total; st.dbCount = dbt.count;
    return st;
  }
  C5._applyDbLibState = applyDbLibState;

  function libState(api) {
    var saved = C5._read(C5._KEY_LIB, null);
    var base = libDefaults(api);
    /* 일반 월드 — 표기·문구만 위해 세계 이름을 들고 가요. 패스는 세계와 무관하게 캐릭터/설정값 그대로 (v131) */
    var gw = !!c5GeneralWorld();
    base.generalWorld = gw;
    /* ★ 5차 전직 전(Lv.200 미만)에는 제네시스 해방 퀘스트가 없다 (P0 · 2026-12-17 트랙2)
       증상: Lv.30 신규 캐릭터가 보유 1,950 · 진 힐라 · 시작일 2026-02-17 · "해방 가능"으로 열렸어요.
       처방: 저장값을 아예 읽지 않고 오늘 · 반 레온 · 보유 0(자동)에서 시작해요.
              저장값도 덮어쓰지 않아 Lv.200 을 넘기면 원래 값이 그대로 살아나요. */
    var charLv = libCharLv(api);
    if (charLv > 0 && charLv < 200) {
      var low = withWeeksMax(base);
      low.locked200 = true;
      low.charLv = charLv;
      return low;
    }
    if (!saved || typeof saved !== "object") return applyDbLibState(withWeeksMax(base));
    var st = {
      /* 저장된 시작일이 0002-12-17 처럼 깨져 있으면 오늘로 되돌린다 (P0 · 연도 붕괴)
         · 시즌5 밖(2026-12-17 이전 · 2027-03-17 이후) 값은 시즌 경계로 당긴다 — 지난 시즌 시작일이
           남아 «2026년 …» 해방일이 찍히던 문제(v137 · 뮤즈 v136 P1) */
      startDate: libClampStart(saved.startDate, base.startDate),
      stage: saved.stage || base.stage,
      pass: (saved.passSet === true && typeof saved.pass === "boolean") ? saved.pass : canonPass(),
      held: (saved.editing === true && (saved.held === 0 || saved.held)) ? clamp(int(saved.held, 0), 0, LIB_TOTAL) : null,
      weeks: saved.weeks ? clamp(int(saved.weeks, 1), 1, 60) : 1,
      editing: !!saved.editing,
      passSrc: base.passSrc,
      plus: base.plus,
      touched: !!saved.touched,
      generalWorld: gw,
      bosses: {}
    };
    /* 수동 모드인데 값이 비어 있으면(예전 저장값) 자동으로 돌려 둔다 — 모드만 켜져 조용히 0 이 되는 것 방지 */
    if (st.editing && st.held === null) st.editing = false;
    for (var i = 0; i < LIB_BOSSES.length; i++) {
      var b = LIB_BOSSES[i];
      var s = (saved.bosses || {})[b.id] || {};
      /* ★ '미격파'가 저장되지 않던 버그 (P0 · 2026-12-17 트랙2)
         · 전에는 difficulty 가 null 이면 곧바로 API 기본값(base)으로 되돌려, 「미격파 0」을 눌러도
           화면이 그대로(하드 1인 · +150)였다 — 버튼 무반응으로 보였어요.
         · 이제 사용자가 난이도를 고른 줄은 diffSet 으로 고정한다(null/"" = 미격파). */
      var rawD = s.difficulty;
      var locked = s.diffSet === true || rawD === "";
      var hasCleared = Object.prototype.hasOwnProperty.call(s, "cleared");
      var saveDiff = rawD && b.diffs[rawD] != null ? rawD : null;
      var clearedNow = hasCleared ? !!s.cleared : !!base.bosses[b.id].cleared;
      /* ★ 격파한 난이도는 따로 보관한다 (P1 · 2026-12-17 트랙2)
         「미격파」는 '앞으로 주간 계획을 0으로' 두는 버튼이다 — 이미 격파해 보유 흔적에 들어간
         몫까지 지우면 안 돼요. difficulty("")는 계획, clearedDiff 는 그 격파의 난이돠요. */
      var clearedDiff = null;
      if (clearedNow) {
        clearedDiff = (s.clearedDiff && b.diffs[s.clearedDiff] != null) ? s.clearedDiff
          : (saveDiff || (base.bosses[b.id].difficulty || null));
      }
      st.bosses[b.id] = {
        difficulty: locked
          ? (saveDiff || null)
          : (saveDiff || base.bosses[b.id].difficulty),
        party: clamp(int(s.party, 1) || base.bosses[b.id].party || 1, 1, 6),
        /* 저장에 격파 여부가 없으면 API 기본값(이번 주 스케줄러)을 상속한다 —
           예전 판본이나 옛 키가 보스만 비어 있을 때 API 격파가 통째로 사라지지 않게 */
        cleared: clearedNow,
        clearedDiff: clearedDiff,
        diffSet: locked
      };
    }
    return applyDbLibState(withWeeksMax(st));
  }
  /* 주 가정 상한 — 시작일부터 지난 주 수 +1(이번 주 포함). 첫 페인트도 같은 값을 본다 */
  function withWeeksMax(st) {
    st.weeksMax = Math.max(1, Math.min(60, weeksBetween(st.startDate) + 1));
    st.weeks = clamp(int(st.weeks, 1) || 1, 1, st.weeksMax);
    return st;
  }

  /* 예전 판본이 '자동 계산값'을 held 에 적어 둔 저장값을 한 번 정리해요.
     · held 는 '직접 입력' 모드(editing)일 때만 뜻이 있어요. editing 이 없는데 held 만 있으면
       그건 예전 자동값이 굳은 것 → 지운다(현황판이 2,205 처럼 첫 화면 숫자를 보여 주던 원인).
     · 페이지당 한 번만 돌리고, 바뀐 게 있을 때만 저장한다(렌더 루프 방지). */
  var _libNormalized = false;
  function normalizeLibSave() {
    if (_libNormalized) return false;
    _libNormalized = true;
    var raw = null;
    try { raw = C5._read(C5._KEY_LIB, null); } catch (e) { return false; }
    if (!raw || typeof raw !== "object") return false;
    if (raw.held != null && raw.editing !== true) {
      raw.held = null; raw.editing = false;
      try { C5._write(C5._KEY_LIB, raw); } catch (e2) { return false; }
      return true;
    }
    return false;
  }
  C5._normalizeLib = normalizeLibSave;

  /* 해방 계산기는 3번·4번 두 탭에 동시에 붙는다 — 상태를 바꾸면 양쪽을 같이 다시 그린다 */
  function libBoxes() {
    return findMounts("liberation", "calc-lib");
  }
  function paintLibAll(api, openBossId) {
    var boxes = libBoxes(), i;
    for (i = 0; i < boxes.length; i++) {
      try { paintLib(api, boxes[i], openBossId); } catch (e) {}
    }
    return boxes.length;
  }
  /* 전원 하드(보스마다 가장 높은 난이도) · 1인 · 패스 배율 전(×1) 기준값 (v127 · 2026-12-17)
     · 위쪽 합계의 '전원 하드 기준 참고' 줄에 쓰는 고정 기준 — 계산기 설정과 상관없다
     · 값을 손으로 박지 않고 LIB_BOSSES 에서 매번 계산한다(보스·수치가 바뀌면 같이 따라와요) */
  function libAllHardRef() {
    var w = 0, m = 0;
    for (var i = 0; i < LIB_BOSSES.length; i++) {
      var b = LIB_BOSSES[i], best = 0;
      for (var d in b.diffs) {
        if (!Object.prototype.hasOwnProperty.call(b.diffs, d)) continue;
        if (num(b.diffs[d], 0) > best) best = num(b.diffs[d], 0);
      }
      if (b.cycle === "monthly") m += best; else w += best;
    }
    return { weekly: w, monthly: m };
  }
  /* 보스별 «하드·1인» 근거 — 1,410 검산용 (v138). 합계 함수의 반환 모양은 그대로 둔다 */
  function libHardParts() {
    var parts = [];
    for (var i = 0; i < LIB_BOSSES.length; i++) {
      var b = LIB_BOSSES[i], best = 0, bestD = "";
      for (var d in b.diffs) {
        if (!Object.prototype.hasOwnProperty.call(b.diffs, d)) continue;
        if (num(b.diffs[d], 0) > best) { best = num(b.diffs[d], 0); bestD = d; }
      }
      if (b.cycle === "monthly" || !best) continue;
      parts.push({ id: b.id, name: b.name, diff: bestD, diffKr: diffLabel(bestD), val: best });
    }
    return parts;
  }
  C5._libHardParts = libHardParts;
  C5._libAllHardRef = libAllHardRef;
  /* 해방 계산기 위쪽 합계 칸을 지금 계산값으로 맞춘다 (v125 · 2026-12-17)
     · c5_tab_rest.js libBody 가 계산기 **위에** 「주간 보스 7종 1,410 · 검은 마법사 1,800 ·
       주간+월간 합계 3,210」을 고정으로 그려서, 「미격파」로 바꿔도 그 합계만 옛 값으로 남았어요.
     · 파일을 건드리지 않고 글자만 맞춘다(syncScoreTexts 와 같은 방식) */
  function syncLibTopTexts(res) {
    var doc = root.document;
    if (!doc || !doc.querySelectorAll || !res) return;
    var mult = (num(res.mult, 1) === 3) ? 3 : 1;
    var weekly = num(res.weeklyGain, 0), monthly = num(res.monthlyGain, 0);
    var total = weekly + monthly;
    /* ★ 라벨·값 3중 불일치 수정 (v127 · 2026-12-17)
       · v126 은 합계 줄에만 조건을 붙여, 패스 OFF 인데 주간·검은 마법사 줄 라벨이
         「패스 ON ×3 기준」으로 남아 값(375 / 0 / 375)과 어긋났다(뮤즈 v126 점검 P1).
       · 이제 세 줄 모두 «지금 계산기에서 고른 조건» 의 값과 조건을 같은 말로 적는다 —
         라벨과 값이 어느 상태에서도 같은 패스 배율을 가리켜요. */
    var passOn = (mult === 3);
    var passLbl = libPassLabel(passOn);
    var subStyle = "font-style:normal;font-size:9px;color:#8b93a6";
    var want = [
      ["주간 보스 7종", comma(weekly),
        "주간 보스 7종 <i style=\"" + subStyle + "\">(매주 · 현재 선택 · " + passLbl + ")</i>"],
      ["검은 마법사", comma(monthly),
        "검은 마법사 <i style=\"" + subStyle + "\">(월간 · 현재 선택 · " + passLbl + ")</i>"],
      /* 합계 줄 라벨 — 지금 화면 숫자가 어느 조건인지 라벨 자체에 붙인다 */
      ["주간+월간", comma(total),
        "주간+월간 합계 <i style=\"" + subStyle + "\">(" + passLbl + " 기준)</i> · 현재 선택"]
    ];
    var kvBox = null;
    try {
      var rows = doc.querySelectorAll(".c5r-kvr");
      for (var i = 0; i < rows.length; i++) {
        var sp = rows[i].querySelector ? rows[i].querySelector("span") : null;
        var b = rows[i].querySelector ? rows[i].querySelector("b") : null;
        if (!sp || !b) continue;
        var lab = String(sp.textContent || "").replace(/\s+/g, " ").trim();
        for (var w = 0; w < want.length; w++) {
          if (lab.indexOf(want[w][0]) < 0) continue;
          if (String(b.textContent || "").trim() !== want[w][1]) b.textContent = want[w][1];
          if (want[w][2] && String(sp.innerHTML || "") !== want[w][2]) sp.innerHTML = want[w][2];
          if (!kvBox) kvBox = rows[i].parentNode || null;
          break;
        }
      }
      /* 일반 월드도 패스를 살 수 있으므로 「패스 ON ×3 기준 합계」 참고 줄을 그대로 둔다 (v131) */
    } catch (e) {}
    /* 패스 조건 줄 — 합계 칸 바로 아래에 **한 요소**로 두고(삽입 1회), 그 안을 두 줄로 나눈다
       ① 현재 선택 기준 — 화면의 세 값과 같은 조건(passLbl)을 그대로 적는다(브리프 문구)
       ② 전체 하드 기준 참고 — 계산기 설정과 무관한 고정 기준(1인) · 패스 ON/OFF 두 값
       · v131: 일반 월드도 패스가 있으므로 챌섭과 같은 두 줄을 적는다
       · c5_tab_rest.js 는 건드리지 않고 글자만 맞추는 방식(syncScoreTexts 와 같아요) */
    try {
      if (kvBox && kvBox.parentNode) {
        var noteEl = kvBox.parentNode.querySelector ? kvBox.parentNode.querySelector("[data-c5lib-passnote]") : null;
        if (!noteEl) {
          noteEl = doc.createElement("div");
          noteEl.className = "c5r-note";
          noteEl.setAttribute("data-c5lib-passnote", "1");
          kvBox.parentNode.insertBefore(noteEl, kvBox.nextSibling);
        }
        var ref = libAllHardRef();
        var curLine = "현재 선택 기준 <b>(" + passLbl + ")</b> · 주간 <b>" + comma(weekly) +
          "</b> / 검은 마법사 <b>" + comma(monthly) + "</b> / 합계 <b>" + comma(total) + "</b>";
        /* ② 전체 하드 기준 — 계산기 설정과 무관한 고정 기준(1인). 패스 ON·OFF 두 값을 같이 적는다
           v138 — «1,410»이 어디서 나왔는지 화면에서 검산할 수 있게 보스별 값을 그대로 적는다 */
        var refParts = libHardParts();
        var refDeriv = refParts.map(function (x) { return x.name + " " + x.diffKr + " " + x.val; }).join(" + ");
        var refLine = "전체 하드 참고(1인 · 설정 무관) — 주간 7종 <b>" + comma(ref.weekly * 3) + "</b> / 검은 마법사 <b>" +
          comma(ref.monthly * 3) + "</b> / 합계 <b>" + comma((ref.weekly + ref.monthly) * 3) + "</b> (패스 ON ×3 기준) · 패스 없음: 주간 <b>" +
          comma(ref.weekly) + "</b> / 검은 마법사 <b>" + comma(ref.monthly) + "</b> / 합계 <b>" +
          comma(ref.weekly + ref.monthly) + "</b>" +
          /* v138 — 1,410 의 검산: 보스별 1인 값 → 주간 합 → ×3 */
          (refDeriv ? " <span style=\"color:#8b93a6\">(검산: " + refDeriv + " = " + comma(ref.weekly) + " ×3 = " + comma(ref.weekly * 3) + ")</span>" : "");
        var wantNote = '<div data-c5lib-cur="1">' + curLine + '</div><div data-c5lib-hardref="1">' + refLine + '</div>';
        if (String(noteEl.innerHTML || "") !== wantNote) noteEl.innerHTML = wantNote;
      }
    } catch (eNote) {}
  }
  /* 현황판 「예상 해방」과 이 계산기 날짜가 왜 다를 수 있는지 — 기준을 화면에 적는다 (v127 · 2026-12-17)
     · 현황판·해방 카드 = 캐릭터 실제 기록(등록 레벨 · 이번 주 스케줄러 격파 · 설정 패스)
     · 이 계산기        = 사용자가 넣은 시뮬 설정(난이도·인원·주 가정 · 계산기 패스)
     계산기를 건드린 뒤 두 날짜가 다른 것은 정상인데 화면에 근거가 없어 '3중 불일치'로 읽혔다(뮤즈 P1). */
  function libBasisNote(api, st) {
    /* 밖(다른 탭)에서 C5._libBasisNote() 만 불러도 되게 — 상태를 안 넘기면 지금 계산기 상태를 본다 */
    if (!st) { try { st = libResult(api || C5._api).st; } catch (eSt) { st = null; } }
    var setPass = canonPass();
    var calcPass = !!(st && st.pass);
    var livePass = !!C5.libPassNow();          /* 화면 위 ② 줄(patchCharEtaNote)이 쓰는 값 — 설정과 다르면 그 차이를 적는다 */
    var touched = !!(st && st.touched);
    /* v131 — 일반 월드도 패스가 있으므로 «계산»은 월드와 무관하게 캐릭터·설정 패스를 따러요.
       v133 — 다만 «표기»는 월드에 맞춰요. 일반 월드 캐릭터에게 «설정 패스 ON ×3»·«챌린저스 패스 기준»은
              챌린저스 설정이 섞인 말로 읽혔다(뮤즈 v131 점검 P1 · 일반 월드 Lv.30 캐릭터).
              · 일반 월드 = «이 캐릭터 제네시스 패스 ON ×3 / OFF ×1», 살 수 없는 레벨(<255)이면 그 사실을 적는다
              · 챌린저스 = 지금까지의 «설정 패스 …» 그대로 */
    var gw = !!c5GeneralWorld();
    var calcPassTxt = "패스 " + (calcPass ? "ON ×3" : "OFF ×1");
    var setPassTxt = "패스 " + (setPass ? "ON ×3" : "OFF ×1");
    var gwLv = 0;
    try { gwLv = int(libCharLv(api || C5._api) || 0, 0); } catch (eLv) { gwLv = 0; }
    var passUnbuyable = !!(gw && gwLv > 0 && gwLv < LIB_PASS_BUY_LV);
    /* 설정 패스 기준 라벨 — 날짜(charEta)도 같은 값(canonPass)으로 내요.
       (증상: ② 날짜는 계산기 패스 OFF 로 2/18 인데 라벨은 «설정 패스 ON ×3 · 1/1» 이라는 두 기준이
        한 화면에 섮여 보였다 — v138. 이제 라벨과 날짜가 같은 패스를 가리켜요.) */
    var liveTxt = "패스 " + (livePass ? "ON ×3" : "OFF ×1");
    var diffNote = (livePass === setPass) ? "" : " (계산기 " + liveTxt + ")";
    var setBasis = gw
      ? (passUnbuyable
        ? "일반 월드 · 제네시스 패스 ×1 · Lv." + LIB_PASS_BUY_LV + "+ 구매 가능(지금 Lv." + comma(gwLv) + ")"
        : "이 캐릭터 제네시스 " + setPassTxt + diffNote)
      : "설정 " + setPassTxt;
    var calcTxt = "계산기 설정(난이도·인원·주 가정 · " + calcPassTxt + ")";
    var setTxt = "캐릭터 실제 기록(등록 레벨 · 이번 주 스케줄러 격파 · " + setBasis + ")";
    /* ★ 두 일정을 이름표와 날짜로 나눠 적는다 (v129 · 2026-12-17 뮤즈 v128 점검 P1)
       · ① 챌린저스 패스 기준 일정 = 이 계산기(시뮬 설정 · 계산기 패스)로 낸 날짜
       · ② 현재 캐릭터 기준 일정 = 계산기 설정(난이도·인원·주 가정)은 그대로 두고 «패스만 설정값»으로 맞춘 날짜
       전에는 두 날짜가 한 줄에 섞여 «지금 보는 날짜가 무슨 기준인지» 알 수 없었어요. */
    var calcLabel = gw
      ? ("계산기 패스 기준 일정(계산기 " + calcPassTxt + ")")
      : (calcPass ? "챌린저스 패스 기준 일정(계산기 패스 ON ×3)"
        : "계산기 설정 기준 일정(계산기 패스 OFF ×1)");
    /* v139 — 화면의 ①·② 는 «주차 카드»(① 패스 기준 / ② 해방 날짜) 몫이어요.
       계산기 안에서 같은 번호를 쓰면 두 ②가 서로 다른 뜻이 되므로, 여기서는 이름만 써요.
       미등록이면 «현재 캐릭터»가 아니라 가정값이므로 라벨도 그렇게 적어요. */
    var noCharC = false;
    try { noCharC = libNoChar(api || C5._api); } catch (eNc) { noCharC = false; }
    var charLabel = (noCharC ? "가정 기준 일정(미등록 시 참고값 · " + setBasis + ")" : "현재 캐릭터 기준 일정(" + setBasis + ")") +
      (livePass === setPass ? "" : " — 화면 위 ② 줄은 계산기 " + liveTxt + " 기준");
    var calcEta = null, charEta = null;
    try { calcEta = libEtaOf(api || C5._api); } catch (eCE) { calcEta = null; }
    try { charEta = libSetPassEta(api || C5._api); } catch (eChE) { charEta = null; }
    var calcDate = (calcEta && calcEta.endDate) ? (calcEta.endLabel || calcEta.endDate) : "—";
    var charDate = (charEta && charEta.endDate) ? (charEta.endLabel || charEta.endDate) : "—";
    var s = "· <b>일정 두 기준</b> — <b>" + calcLabel + "</b> <b>" + esc(calcDate) + "</b> · <b>" + charLabel + "</b> <b>" + esc(charDate) + "</b>" +
      (calcDate !== charDate
        ? "<br>· 설정 패스 기준 = 난이도·인원·주 가정은 그대로 두고 <b>패스만 " + (gw ? "이 캐릭터 값" : "설정값") + "</b>으로 맞춘 값이에요 — 패스를 맞추면 두 날짜가 같아져요."
        : (calcDate === "—" && charDate === "—"
          ? " — 지금은 두 기준 모두 일정을 계산할 수 없어요(레벨·격파 기록을 확인해 주세요)."
          : " — 지금은 두 기준의 날짜가 같아요.")) + "<br>" +
      "· 근거 — 이 화면의 날짜·주차 표는 <b>" + calcTxt + "</b> 기준이에요<br>" +
      "· 캐릭터 정보 「예상 해방」은 <b>" + setTxt + "</b>으로 계산해요 — " +
      (touched
        ? "계산기를 건드리면 <b>두 날짜가 달라도 정상</b>이에요 · 계산기 설정은 캐릭터 정보·설정에 반영되지 않아요"
        : "아직 계산기를 건드리지 않아 같은 기록 기준이에요 — 보스·패스가 다르면 그때 달라져요");
    if (gw) {
      s += "<br>· <b>일반 월드</b> — 제네시스 패스는 <b>Lv." + LIB_PASS_BUY_LV + "+</b> 해방 진행 캐릭터면 일반 월드에서도 구매할 수 있어요(30,000넥스케시·명의당 1회). 샀다면 계산기 패스를 <b>ON</b>으로 두세요 — 흔적이 ×3로 계산돼요.";
      if (passUnbuyable) {
        s += " <b>지금 Lv." + comma(gwLv) + "</b>이라 아직 살 수 없으므로 이 캐릭터 기준은 <b>×1</b> 이에요(챌린저스 설정의 패스 ON은 쓰지 않아요).";
      }
    }
    if (touched) {
      s += "<br>· 계산기를 건드리면 <b>체크한 보스만</b> 근거로 삼아요(스케줄러 기록 무시)<br>&nbsp;&nbsp;시작일·단계도 계산기 값 · 캐릭터 정보는 캐릭터 기록 그대로예요";
    }
    if (calcPass !== setPass) {
      s += "<br>· <b>계산기 패스 ≠ 설정 패스</b> — 계산기 " + calcPassTxt + " · 설정 " + setPassTxt +
        "<br>&nbsp;&nbsp;계산기와 화면 위 ②가 다른 날짜를 가리켜요 — 한쪽으로 맞추면 같아져요";
    }
    return s;
  }
  C5._libBasisNote = libBasisNote;
  /* 해방 상태를 바꾼 뒤 다시 그리기 — 계산기 상자(과 위쪽 합계)
     · 「미격파」를 누르면 계산기 안 숫자·주차 표·위쪽 합계가 **그 자리에서** 바뀌고,
       툴팁은 닫히지 않는다(_libOpenId). */
  function libRefresh(api, openBossId, focusHeld) {
    paintLibAll(api, openBossId);
    /* paintLib 가 syncLibTopTexts(res) 를 부르므로 위쪽 합계는 위에서 이미 맞아요.
       다른 탭(현황판 해방 카드·아이템 탭 상단 요약)은 탭을 다시 그릴 때 맞는다 —
       지금 탭을 갈아입히면 열어 둔 아코디언이 접히므로 여기서는 건드리지 않아요.
       v136 — 다만 **같은 화면 위쪽 ② 줄**만은 글자로 다시 쓴다(패스 토글·보스 체크가 ② 날짜를
       바꾸는데 ② 는 탭을 그릴 때만 만들어져 새로고침 전까지 옛 날짜로 남았어요). */
    try { syncCharEtaLine(); } catch (eEta) {}
    if (focusHeld) {
      try {
        var bx = libBoxes();
        for (var j = 0; j < bx.length; j++) {
          var inp = bx[j].querySelector ? bx[j].querySelector('[data-k="heldtrace"]') : null;
          if (inp) { inp.disabled = false; if (inp.focus) try { inp.focus(); } catch (eF) {} if (inp.select) try { inp.select(); } catch (eS) {} }
        }
      } catch (e2) {}
    }
  }

  /* 검은 마법사 설정 난이도 기준 1회 흔적 — (참고용) 보유/일정 계산에는 더 이상 쓰지 않아요.
     미격파 검마를 보유에 선반영하던 파라미터다(P0 · 2026-12-17 제거). */
  function libMonthlyTraces(st) {
    var bm = libBoss("blackmage"), cfg = (st && st.bosses && st.bosses.blackmage) || {};
    if (!bm || !cfg.difficulty || bm.diffs[cfg.difficulty] == null) return 0;
    return libPerBoss(bm, cfg.difficulty, cfg.party, st.pass ? 3 : 1);
  }

  /* v227 — 누적 흔적(0~6,500) 하나로 해방 일정 계산 (LIB_STAGES 로 단계 분해 → liberationCalc)
     · 화면의 실시간 누적 미리보기(libCalcSumText)와 본 계산(libCompute)이 같은 함수를 써요.
     · 인게임처럼 «지금 단계 + 그 단계 흔적»으로 입력받으므로 liberationCalc 에는 그 단계의
       시작 이전 누적(prefix)을 뺀 «이번 단계 흔적»과 그 단계 id 를 넘긴다 →
       남은 흔적 = (지금 단계~끝 요구) - 이번 단계 흔적 = 6,500 - 누적 (모든 단계에서 같아요).
     · 6,500 을 다 채운 경우는 단계 판정이 뒤집히지 않게 van-leon·6,500 으로 계산하고,
       표시용 단계 필드만 마지막 단계 1,000/1,000 으로 맞춘다. */
  function libCalcForHeld(st, held) {
    var v = clamp(Math.round(num(held, 0)), 0, LIB_TOTAL);
    /* 직접 입력: 사용자가 고른 현재 단계(st.stage)가 누적 범위 안이면 그 단계를 그대로 (예: 매그너스 500/500 = 1,500)
       자동 계산·어긋난 저장값: 누적을 LIB_STAGES 로 분해한 단계 */
    var sp = (st && st.editing) ? libStagePref(st.stage, v) : libStageSplit(v);
    var full = v >= LIB_TOTAL;
    var bsel = {}, bi, bb2, s2;
    for (bi = 0; bi < LIB_BOSSES.length; bi++) {
      bb2 = LIB_BOSSES[bi];
      s2 = (st.bosses && st.bosses[bb2.id]) || {};
      bsel[bb2.id] = { difficulty: s2.difficulty, party: s2.party, clearedThisWeek: !!s2.cleared };
    }
    /* 검은 마법사: '이번 달 격파'가 체크돼 있으면 그 몫은 이미 보유에 들어 있다 → 일정 쪽은 시작일에 월간을
       넣지 않는다(매월 1회·이중 계산 금지). 체크 해제 상태면 시작일(이번 달 안)에 1회 적용돼요. */
    var monthlyInHeld = !!((st.bosses || {}).blackmage || {}).cleared;
    var res = liberationCalc({
      startDate: st.startDate, heldTraces: full ? LIB_TOTAL : (v - sp.prefix),
      stage: full ? "van-leon" : sp.id, genesisPass: st.pass, bosses: bsel, monthlyInHeld: monthlyInHeld
    });
    res.stage = sp.id;
    res.stageNow = sp.need;
    res.stageNeed = LIB_TOTAL - sp.prefix;
    res.totalNeeded = LIB_TOTAL - sp.prefix;
    res.heldTraces = full ? (LIB_TOTAL - sp.prefix) : (v - sp.prefix);
    return res;
  }

  /* v227 — 계산기 «누적 3,210 / 6,500 · 남은 3,290 · 예상 1/7(목)» 한 줄 */
  function libCalcSumText(st, held) {
    var v = clamp(Math.round(num(held, 0)), 0, LIB_TOTAL);
    var s = "누적 " + comma(v) + " / 6,500 · 남은 " + comma(LIB_TOTAL - v);
    if (v >= LIB_TOTAL) { s += " · 해방 가능"; return s; }
    try {
      var r = libCalcForHeld(st, v);
      if (r && r.feasible && r.endDate) {
        var p = libDateParts(r.endDate);
        if (p && p.ko && p.ko !== "—") s += " · 예상 " + p.ko;
      }
    } catch (e) {}
    return s;
  }

    /* v227 — 인게임처럼 «현재 퀘스트 + 그 단계 흔적» → 누적 정수(st.held)에 저장
       · 저장값(st.held)은 기존과 같은 합산 누적 정수(0~6,500) — 하위 호환 100%.
       · st.stage 는 사용자가 고른 현재 단계 id (누적과 서로 맞는 범위) 로 저장해요. */
  function libManualApply(stageId, traces) {
    var st = libResult(C5._api).st;
    var sid = LIB_STAGES[libStageIndex(stageId)].id;
    var cum = libStageJoin(sid, traces);
    var sp = libStagePref(sid, cum);
    st.held = cum; st.stage = sid; st.editing = true; st.touched = true;
    C5._write(C5._KEY_LIB, st);
    try { if (root.CH5_STATE_SYNC && typeof root.CH5_STATE_SYNC.pushLib === "function") root.CH5_STATE_SYNC.pushLib("base", cum); } catch (e) {}
    try { libRefresh(C5._api, null); } catch (e2) {}
    return { ok: true, held: cum, stage: sid, traces: sp.traces, need: sp.need };
  }
  /* v227 — 계산기 «자동 계산» 복귀 */
  function libAutoApply() {
    var rr = libResult(C5._api);
    var st = rr.st, auto = rr.autoEst || rr.est;
    st.held = null; st.editing = false; st.touched = true;
    st.stage = libStageSplit(auto ? auto.traces : 0).id;
    C5._write(C5._KEY_LIB, st);
    try { if (root.CH5_STATE_SYNC && typeof root.CH5_STATE_SYNC.pushLib === "function") root.CH5_STATE_SYNC.pushLib("auto", null); } catch (e) {}
    try { libRefresh(C5._api, null); } catch (e2) {}
    return { ok: true, editing: false, stage: st.stage };
  }

  /* 해방 계산 결과 한 곳 — 화면(paintLib) · summary() · eta() 가 같은 함수를 쓴다(해방 날짜 통일)
     · passForce 는 '계산기를 아직 안 건드렸을 때'만 써요. 사용자가 계산기에서 패스를 직접
       켜고 꺼 둔 뒤에 설정 탭 값으로 덮어쓰면 화면마다 날짜가 달라진다(P0 · 2026-12-17) */
  function libResult(api, passForce) {
    var st = libState(api);
    var touched = !!st.touched;
    if (!touched && (passForce === true || passForce === false)) st.pass = passForce;
    return libCompute(api, st);
  }
  /* 상태 → 결과 한 곳 (v129 분리) — libResult(계산기 상태)와 libSetPassResult(설정 패스 기준)가 같은 엔진을 쓴다 */
  function libCompute(api, st) {
    var touched = !!st.touched;
    var lib = api && api.liberation ? api.liberation() : null;
    var sched = api && api.scheduler ? api.scheduler() : null;
    /* 자동 흔적 = '지금 체크된 이번 주 격파' 보스 (API 기록을 체크로 거른 것과 같은 뜻).
       API 가 없어도 체크만으로 계산되게 직접 만든다 — 체크를 풀면 그 몫이 빠진다 */
    var cleared = [];
    for (var ci = 0; ci < LIB_BOSSES.length; ci++) {
      var cb = LIB_BOSSES[ci], cc = (st.bosses && st.bosses[cb.id]) || {};
      /* 격파한 몫은 clearedDiff(그때 난이도)로 센다 — 「미격파」로 주간 계획만 0으로 둬도
         이미 얻은 보유 흔적은 그대로 남는다 (P1 · 2026-12-17 트랙2) */
      var cdf = cc.clearedDiff || cc.difficulty;
      if (!cc.cleared || !cdf || cb.diffs[cdf] == null) continue;
      cleared.push([cb.name, cdf, libPerBoss(cb, cdf, cc.party, st.pass ? 3 : 1)]);
    }
    /* 보유 흔적 = 실제로 격파한 것만(이번 주 격파 × 주 가정(이번 주 포함) + 월간 검마는 cleared일 때만).
       미격파 검은 마법사 1,800 선반영은 제거했다(P0 · 2026-12-17) — 이번 달 몫은 일정(libResult→liberationCalc)의
       '매월 1회' 규칙으로만 들어가요.
       · 계산기를 한 번이라도 건드렸으면(touched) **체크가 유일한 근거**다 —
         체크를 모두 풀었는데 API 스케줄러 목록으로 숫자가 살아나는 일을 막는다(2026-12-17 트랙2) */
    var est = liberationEstimateTraces({ liberation: { pass: st.pass, cleared: cleared },
      scheduler: touched ? null : sched, genesisPass: st.pass, party: 1, weeks: st.weeks, manual: st.held });
    /* 수동 모드에서도 '자동 계산값'을 같이 보여 준다 — 돌아갈 값이 보이게(모드 왕복 안전) */
    var autoEst = (st.held === null) ? est : liberationEstimateTraces({ liberation: { pass: st.pass, cleared: cleared },
      scheduler: sched, genesisPass: st.pass, party: 1, weeks: st.weeks, manual: null });
    /* 이번 주에 이미 깬 보스는 시작 주 몫에서 빼야 한다 — 보유 흔적에 이미 들어 있기 때문 */
    /* ★ Lv.200 미만 — 해방 퀘스트가 없으므로 일정도 계산하지 않는다 (P0 · 2026-12-17 트랙2)
       다른 탭·상단 요약이 이 값을 쓰므로 여기서 한 번에 막는다(화면마다 다른 날짜가 나오지 않게). */
    if (st.locked200) {
      var lockRes = {
        ok: false, feasible: false, reason: "Lv.200 미만 — 제네시스 해방 퀘스트(5차 전직) 이전이에요.",
        stage: st.stage, stageNeed: LIB_TOTAL, stageNow: libStageNeed(st.stage), totalNeeded: LIB_TOTAL,
        heldTraces: 0, autoHeld: true, mult: st.pass ? 3 : 1, pass: !!st.pass, passEnd: GENESIS_PASS_END,
        startDate: st.startDate, monthlyInHeld: false, perBoss: {}, weeklyGain: 0, monthlyGain: 0,
        remaining: LIB_TOTAL, days: null, endDate: null, endLabel: "—", weeks: []
      };
      return { st: st, est: est, autoEst: autoEst, res: lockRes, editing: !!st.editing, lib: lib, sched: sched, monthlyInHeld: false, locked200: true };
    }
    /* ★ v227 — 현재 퀘스트 단계는 누적 흔적(est.traces)을 LIB_STAGES 로 분해한 단계예요.
       (v226까지의 단계 select 는 화면에서 사라짐 — 누적을 분해한 단계가 언제나 현재 단계)
       libCalcForHeld 가 그 단계를 계산하고 res.stage/stageNow/stageNeed 도 그 단계로 맞춰요. */
    var res = libCalcForHeld(st, est.traces);
    var monthlyInHeld = !!((st.bosses || {}).blackmage || {}).cleared;
    return { st: st, est: est, autoEst: autoEst, res: res, editing: !!st.editing, lib: lib, sched: sched, monthlyInHeld: monthlyInHeld };
  }

  /* 현재 캐릭터 기준 일정 — 계산기에 넣은 난이도·인원·주 가정은 그대로 두고 **패스만 설정값**으로 맞춘 날짜.
     v129 · 2026-12-17 뮤즈 v128 점검 P1: 화면에 «챌린저스 패스 기준 일정(계산기 패스 ×3)» 과
     «현재 캐릭터 기준(설정 패스)» 이 섞여 보였고, 두 기준을 나눠 적으려면 이 값이 따로 필요했어요.
     · 레벨·격파·시작일·단계는 계산기 상태 그대로다 — 바꾸는 것은 배율(패스) 하나뿐이어요. */
  function libSetPassResult(api, pass) {
    var st = libState(api || C5._api);
    /* 설정(캐릭터) 패스 기준 — 인자로 넘기면 그 값 (v138)
       · 이 값은 현황판 «예상 해방»(CH5.libEta)과 같은 기준이어요.
       · 화면 위 ② 줄(현재 캐릭터 기준)은 계산기 패스(libPassNow)로 내므로, 두 패스가 다르면
         두 날짜가 다른 것이 정상이고 라벨도 «설정 패스 기준»/«계산기 패스 기준»으로 나눠 적어요. */
    st.pass = (pass === true || pass === false) ? pass : !!canonPass();
    return libCompute(api || C5._api, st);
  }
  /* 설정 패스 기준 해방 예상일 — 화면이 «② 현재 캐릭터 기준» 을 적을 때 쓰는 값 */
  /* ── 예상 해방일 한 벌 (v134 · 2026-12-17 트랙2) ─────────────────────────
     계산 결과(rr = libCompute 결과) → 화면이 쓰는 모든 표기·수치.
     계산기(box) · summary() · eta() · dateInfo() · 주차 카드가 모두 이 함수 하나를 지나므로
     한 화면에서 «1/14», 다른 화면에서 «1/28» 처럼 날짜가 갈리지 않아요.
       endLabel "2027년 1월 14일(목)" · short "1/14" · ko "1/14(목)" · assume "12/17 이미 Lv.260 도달 …"
       label "1/14(목) 해방 · 12/17 이미 Lv.260 도달 및 전원 격파 가정 시" (상단·요약 라벨)
       rows  주차별 누적(주차 번호·주차 라벨 포함 — 육성 주차 카드와 같은 번호)
     · Lv.200 미만(locked200)도 객체를 돌리지 않는다 — 일정은 «계산 불가»로 두되 라벨은 같이 낸다
       (Lv.210 처럼 200을 넘은 캐릭터의 참고 날짜는 지우지 않는다 · 투스 합의 사양) */
  function libEtaView(rr) {
    if (!rr || !rr.res) return null;
    var r = rr.res, st = rr.st || {}, i;
    var startDate = st.startDate || "";
    var p = libDateParts(r.endDate);
    var assume = libAssumeLabel(startDate);
    var rows = [], rw = r.weeks || [];
    for (i = 0; i < rw.length; i++) {
      var w = rw[i] || {}, dp = libDateParts(w.date), wk = libWeekOf(w.date);
      rows.push({ n: i + 1, date: dp.date, short: dp.short, ko: dp.ko, label: w.label || dp.label,
        weekNo: wk.n, weekLabel: wk.label, gained: num(w.gained, 0), cumulative: num(w.cumulative, 0),
        remaining: num(w.remaining, 0), mult: num(w.mult, 1), first: !!w.first });
    }
    var okDate = !!p.date;
    /* ── «몇 주» 표기 단일 계산 (v136 · 2026-12-17 트랙2) ─────────────────
       증상(뮤즈 v134 P1): 현황판 «예상 해방 1/1 · 4주» 와 계산기 «약 3주 · 15일 남음» 이
         같은 날짜인데 주 수가 달랐어요. 현황판은 이 함수의 `weeks`(= 주차 표 행 수 = 초기화 횟수)를
         쓰고, 계산기는 ceil(days/7) 을 써서 15일이 4주/3주로 갈렸어요.
       처방: `weeks` = **남은 기간을 주로 센 값** ceil(days/7) 하나로 맞춘다(계산기 «약 N주» 와 같은 식).
              주차 표 행 수(초기화 횟수)는 `periods` 로 이름을 나눠 남긴다 — 두 값은 다른 뜻이어요. */
    var dayWeeks = (r.days === null || r.days === undefined) ? rows.length
      : (num(r.days, 0) > 0 ? Math.ceil(num(r.days, 0) / 7) : 0);
    /* v227 — held 는 «합산 누적»(0~6,500). 계산 결과 r.heldTraces 는 이번 단계 흔적이므로
       rr.est.traces(누적)를 싣는다 (locked200 은 기존처럼 0). */
    var heldCum = rr.locked200 ? num(r.heldTraces, 0)
      : ((rr.est && rr.est.traces != null) ? num(rr.est.traces, 0) : num(r.heldTraces, 0));
    return {
      ok: !!r.feasible, feasible: !!r.feasible, reason: r.reason || "",
      endDate: r.endDate || "", endLabel: r.endLabel || "", short: p.short, ko: p.ko,
      assume: assume, label: (okDate ? p.ko + " 해방 · " + assume : "해방일 계산 불가"),
      headline: (okDate ? p.ko + " 해방" : "해방일 계산 불가"),
      startDate: startDate, stage: rr.locked200 ? (st.stage || r.stage || "") : (st.editing ? libStagePref(st.stage, heldCum).id : libStageSplit(heldCum).id), pass: !!r.pass, mult: r.mult,
      held: heldCum, remaining: r.remaining, days: r.days,
      weekly: (r.weeklyGain || 0) + (r.monthlyGain || 0), weeklyOnly: r.weeklyGain, monthly: r.monthlyGain,
      weeks: dayWeeks, periods: rows.length, rows: rows, formula: rr.est && rr.est.formula,
      locked200: !!rr.locked200, touched: !!st.touched
    };
  }
  function libSetPassEta(api, pass) {
    var rr = null;
    try { rr = libSetPassResult(api || C5._api, pass); } catch (e) { rr = null; }
    return libEtaView(rr);
  }
  C5._libSetPassEta = libSetPassEta;

  /* 해방 계산기 상태 기준 해방 예상일 — 다른 탭은 이 값만 쓰면 계산기와 날짜가 같아진다 */
  function libEtaOf(api, passForce) {
    var rr = null;
    try { rr = libResult(api || C5._api, passForce); } catch (e) { rr = null; }
    return libEtaView(rr);
  }
  /* heldTraces 를 안 넘긴 호출용 — 계산기 상태(있으면) 또는 API 기록으로 보유 흔적을 채운다
     · 계산기와 같은 함수(libResult)를 쓴다 — 다른 탭이 calc() 를 직접 불러도 날짜가 갈리지 않게 */
  C5._libAutoHeld = function (pass) {
    try {
      var rr = libResult(C5._api, (pass === true || pass === false) ? pass : undefined);
      if (rr && rr.est) return Math.max(0, int(rr.est.traces, 0));
    } catch (e) {}
    return 0;
  };

  var _libOpenId = null;   /* 마지막으로 열어 둔 보스 툴팁 — 다시 그려도 유지 (v125) */
  function paintLib(api, box, openBossId) {
    if (openBossId === undefined) openBossId = (box._openLibBoss != null) ? box._openLibBoss : _libOpenId;
    box._openLibBoss = openBossId || null;
    _libOpenId = openBossId || null;
    var rr0 = libResult(api);
    var st = rr0.st, est = rr0.est, res = rr0.res, editing = rr0.editing, autoEst = rr0.autoEst || rr0.est;
    /* ★ Lv.200 미만 — 해방 퀘스트가 없어요. 저장값을 쓰지 않고 안내만 그린다 (P0 · 2026-12-17 트랙2) */
    if (rr0.locked200) {
      var lh = ['<div class="c5c">'];
      lh.push('<div class="c5c-out"><div class="big">Lv.' + comma(st.charLv) + ' — 제네시스 해방 이전</div>' +
        '<div class="sub">해방 퀘스트는 <b>5차 전직(Lv.200)</b> 이후에 열려요. 이 캐릭터에는 아직 해방 기록이 없어' +
        ' <b>보유 흔적 0</b> · <b>오늘 시작</b> 기준으로만 봐요.</div></div>');
      lh.push('<div class="c5c-note">· 시작일 <b>' + esc(st.startDate) + '</b> · 지금 단계 <b>반 레온 · 500</b> · 보유 흔적 <b>0</b><br>' +
        '· 다른 캐릭터의 보유 흔적·시작일·단계는 이 캐릭터에 쓰지 않아요(캐릭터별 저장).<br>' +
        '· Lv.200 을 넘기면 이 계산기가 그 캐릭터 값으로 열리고, 그때 받은 흔적·스케줄러 격파가 자동으로 들어가요.</div>');
      lh.push('</div>');
      box.innerHTML = lh.join("");
      return;
    }
    var h = [];
    h.push('<div class="c5c">');
    /* 상단 설정 */
    h.push('<div class="c5c-row">');
    h.push('<label class="c5c-f">시작일 <input type="date" data-k="startDate" min="' + LIB_SEASON_START + '" max="' + LIB_SEASON_END + '" value="' + esc(st.startDate) + '"></label>');
    /* 패스 버튼 — 월드와 무관하게 켜고 꺼요 (공식 1.2.422: 일반 월드도 255+ 해방 진행 캐릭터면 구매·적용)
       v266 — 넥슨 API(대적자의 힘)가 제네시스 패스를 감지하면 초기값이 자동 ON ×3 · 버튼에 «API» 표시
       (계산기 토글로 잠깐 끄고 켜서 ×1/×3 시뮬레이션은 그대로 가능) */
    var gwChar = !!st.generalWorld;
    var apiPassChar = false; try { apiPassChar = (C5._libCharPassFlag && C5._libCharPassFlag() === true); } catch (eAp) {}
    h.push('<button type="button" data-a="pass" class="' + (st.pass ? "on" : "") + '" title="' +
      '제네시스 패스 30,000넥스케시 · 255레벨 이상 해방 진행 캐릭터 · 보스 흔적 3배' + '">' +
      ('제네시스 패스 ' + (st.pass ? ("ON · 3배" + (apiPassChar ? " · API" : "")) : "OFF")) + '</button>');
    h.push('</div>');
    h.push('<div class="c5c-note">계산기 전용 설정 — 캐릭터 정보·설정은 바뀌지 않음<br>· 지금 ' +
      (st.pass ? "<b>패스 ON(3배)</b>" : "<b>패스 OFF(1배)</b>") +
      (apiPassChar && st.pass ? " — <b>API 자동 감지</b>(대적자의 힘)" : "") +
      (gwChar ? " — <b>일반 월드</b> · 이 캐릭터가 제네시스 패스를 샀다면 ON으로 두세요(×3 계산)" : "") +
      ' · 시작일은 <b>2020~2030년</b>만 받아요' +
      (libPassBuyNote() ? '<br>· ' + libPassBuyNote() : '') + '</div>');
    if (box._libMsg) h.push('<div class="c5c-warn">' + box._libMsg + '</div>');

    /* 보유 흔적 — v227: 인게임 퀘스트처럼 «현재 퀘스트(드롭다운) + 보유 흔적량(현재 단계 0~need)»
       2칸 폼으로 입력받아요 (현황판 «흔적 입력» 과 같은 c5lq 컴포넌트 · 같은 LIB_STAGES 단일 출처).
       · 자동: 매주 체크한 보스 × 주 가정 + 월간 1회 = 추정 누적을 (단계, 단계 흔적)으로 분해해 비활성 표시
       · 수동: (단계, 단계 흔적) → 누적 정수를 c5c_lib_v1 에 저장 · 주 가정은 쓰지 않는다(이중 계산 방지) */
    var manualHeld = !!editing;
    var heldNow = manualHeld ? clamp(Math.round(num(st.held, 0)), 0, LIB_TOTAL)
      : clamp(Math.round(num(est.traces, 0)), 0, LIB_TOTAL);
    var spNow = manualHeld ? libStagePref(st.stage, heldNow) : libStageSplit(heldNow);
    var assetBase = (api && api.assetBase) || "assets/";
    h.push('<div class="c5lq-head"><span class="c5lq-title">보유 흔적</span>');
    h.push('<button type="button" data-a="mode-auto" class="c5lq-mbtn' + (!manualHeld ? " on" : "") + '">자동 계산</button>');
    h.push('<button type="button" data-a="mode-manual" class="c5lq-mbtn' + (manualHeld ? " on" : "") + '">직접 입력</button>');
    h.push('</div>');
    h.push('<div class="c5lq-grid" data-c5lq-grid="1">');
    h.push('<div class="c5lq-col"><div class="c5lq-lab">현재 퀘스트</div>' +
      libStageDdHtml({ ctx: "calc", stage: spNow.id, base: assetBase, disabled: !manualHeld }) + '</div>');
    h.push('<div class="c5lq-col"><div class="c5lq-lab">보유 흔적량</div><div class="c5lq-inwrap">' +
      '<input type="number" class="c5lq-in" data-k="heldtrace" min="0" max="' + spNow.need + '" step="1" inputmode="numeric" pattern="[0-9]*"' +
      (manualHeld ? "" : " disabled") + ' value="' + spNow.traces + '" aria-label="현재 단계 보유 흔적 (0~' + comma(spNow.need) + ')" autocomplete="off">' +
      '<span class="c5lq-of" data-c5lq-of="1">/ ' + comma(spNow.need) + '</span></div></div>');
    h.push('</div>');
    h.push('<div class="c5lq-sum" data-c5lq-sum="1">' + esc(libCalcSumText(st, heldNow)) + '</div>');
    h.push('<div class="c5c-row"><label class="c5c-f">주 가정(이번 주 포함) <input type="number" data-k="weeks" min="1" max="' + (st.weeksMax || 60) + '" step="1"' +
      (manualHeld ? " disabled" : "") + ' value="' + st.weeks + '"></label></div>');
    if (!manualHeld) {
      h.push('<div class="c5c-note"><b>자동 보유 = ' + (est.formula || esc(est.basis)) + '</b><br>' +
        '· 주 가정 ' + st.weeks + '주 = <b>이번 주 포함</b>(1주 = 이번 주만 · 최대 ' + (st.weeksMax || 60) + '주까지 — 시작일부터 지난 주 수)' +
        ' · 월간 검은 마법사는 <b>격파 체크한 경우만</b> 보유에 넣고, 해방 일정에는 <b>매월 1회</b>씩 반영해요' +
        (est.capped ? " · 6,500 상한 적용" : "") + '</div>');
    } else if (st.dbBase != null) {
      h.push('<div class="c5c-note"><b>서버 저장 흔적 = 기본 ' + comma(num(st.dbBase, 0)) + ' + 이후 격파 ' + comma(num(st.dbAdded, 0)) +
        ' (' + num(st.dbCount, 0) + '건 × ' + (st.pass ? 3 : 1) + '배) = ' + comma(num(st.held, 0)) + '</b><br>' +
        '· 기준 시각 <b>' + esc(st.dbBaseAt || "—") + '</b> · 그 뒤 잡힌 보스는 리셋 주차·월 단위로 중복 없이 더해요' +
        ' · 직접 숫자를 고치면 새 기준으로 다시 저장해요</div>');
    } else {
      h.push('<div class="c5c-note"><b>직접 입력값 ' + comma(num(st.held, 0)) + '을 써요.</b> ' +
        '(자동 계산값 ' + comma(autoEst.traces) + ')<br>' +
        '· 주 가정은 자동 모드에서만 쓰여요 · <b>자동 계산</b>을 누르면 다시 자동값으로 돌아가요</div>');
    }

    /* 보스 스케줄 — 챌섭 계산기 스타일 4×2 타일 + 클릭 팝오버 툴팁 */
    h.push('<div class="c5lib-sec">');
    h.push('<div class="c5cw-bhd"><b>주간 · 월간 흔적 보스</b><span>보스 이미지를 눌러 난이도 · 파티 인원 · 이번 주 격파 설정</span></div>');
    h.push('<div class="c5c-note" style="margin:0 0 6px">· <b>미격파</b>는 <b>앞으로의 주간 계획만 0</b>으로 둬요 — 이미 격파해 받은 흔적(<b>✓</b>)은 보유에 그대로 남아요.<br>' +
      '· 격파 몫까지 빼려면 그 보스의 <b>「이번 주 격파 ✓」</b>를 한 번 더 눌러 해제하세요.</div>');
    h.push('<div class="c5lib-bgrid">');
    for (var k = 0; k < LIB_BOSSES.length; k++) {
      var b = LIB_BOSSES[k], cfg = st.bosses[b.id] || {};
      var hasDiff = !!(cfg.difficulty && b.diffs[cfg.difficulty] != null);
      var gain = hasDiff ? libPerBoss(b, cfg.difficulty, cfg.party || 1, st.pass ? 3 : 1) : 0;
      var cls = "c5lib-card" + (hasDiff ? " done" : "") + (openBossId === b.id ? " is-open" : "");
      h.push('<button type="button" class="' + cls + '" data-a="libtile" data-boss="' + b.id + '">');
      h.push('<div class="c5cw-bimg">' + icon(api, b.id));
      if (cfg.cleared) h.push('<span class="c5lib-clrd" title="' + (hasDiff ? "이번 주/달 이미 격파" : "이미 격파 — 보유 흔적에 반영(주간 계획만 미격파)") + '">✓</span>');
      if (hasDiff) h.push('<span class="c5lib-diff">' + esc(String(cfg.difficulty || "").toUpperCase()) + '</span>');
      h.push('</div>');
      h.push('<span class="c5cw-bnm">' + esc(b.name) + '</span>');
      if (hasDiff) {
        h.push('<span class="c5lib-info' + (gain >= 100 ? " long" : "") + '">' + (cfg.party || 1) + '인 · +' + comma(gain) + '</span>');
      } else {
        h.push('<span class="c5lib-info off">미격파</span>');
      }
      h.push('</button>');
    }
    h.push('</div>');

    var ob = openBossId ? libBoss(openBossId) : null;
    if (ob) {
      var ocfg = st.bosses[ob.id] || {};
      var ohas = !!(ocfg.difficulty && ob.diffs[ocfg.difficulty] != null);
      var ogain = ohas ? libPerBoss(ob, ocfg.difficulty, ocfg.party || 1, st.pass ? 3 : 1) : 0;
      var omaxp = (ob.maxParty && ob.maxParty[ocfg.difficulty]) || (ob.id === "lotus" ? 2 : 6);
      h.push('<div class="c5cw-tip open" data-lib-tip="' + ob.id + '">');
      h.push('<div class="c5cw-tiphd">' + icon(api, ob.id) + '<b>' + esc(ob.name) + '</b>');
      h.push('<span>' + (ohas ? (esc(diffLabel(ocfg.difficulty)) + ' ' + (ocfg.party || 1) + '인 · +' + comma(ogain)) : (ocfg.cleared ? '미격파 · 격파분은 보유에 반영' : '미격파 · +0')) + '</span>');
      h.push('<button type="button" class="c5cw-tipx" data-a="closelibtip" aria-label="닫기">✕</button></div>');
      h.push('<div class="c5cw-diffs">');
      h.push('<button type="button" class="c5cw-dbtn' + (!ohas ? ' sel' : '') + '" data-a="libdiff" data-boss="' + ob.id + '" data-diff="">미격파<i>0</i></button>');
      for (var dd in ob.diffs) {
        var dGain = libPerBoss(ob, dd, ocfg.party || 1, st.pass ? 3 : 1);
        h.push('<button type="button" class="c5cw-dbtn' + (dd === ocfg.difficulty ? ' sel' : '') + '" data-a="libdiff" data-boss="' + ob.id + '" data-diff="' + dd + '">' +
          esc(diffLabel(dd)) + '<i>+' + comma(dGain) + '</i></button>');
      }
      h.push('</div>');
      h.push('<div class="c5lib-prow">');
      h.push('<span class="c5lib-plab">인원</span>');
      for (var pi = 1; pi <= omaxp; pi++) {
        h.push('<button type="button" class="c5lib-pbtn' + ((ocfg.party || 1) === pi ? ' sel' : '') + '" data-a="libparty" data-boss="' + ob.id + '" data-party="' + pi + '">' + pi + '인</button>');
      }
      h.push('<button type="button" class="c5lib-cbtn' + (ocfg.cleared ? ' sel' : '') + '" data-a="libcleared" data-boss="' + ob.id + '"' + ((ohas || ocfg.cleared) ? "" : ' disabled title="미격파 상태 — 난이도를 골라야 격파를 표시할 수 있어요"') + '>' +
        (ob.cycle === "monthly" ? "이번 달 격파" : "이번 주 격파") + (ocfg.cleared ? " ✓" : "") + '</button>');
      h.push('</div></div>');
    }
    h.push('</div>');

    /* 결과 */
    h.push('<div class="c5c-out">');
    /* 이 날짜가 «어느 기준» 인지 날짜 바로 옆에 적는다 (v129 · 2026-12-17 뮤즈 v128 점검 P1)
       · 계산기 날짜 = 챌린저스 패스/계산기 설정 기준 · 캐릭터 기록 기준 날짜는 아래 근거 줄(②)에 따로 적는다 */
    var basisTag = "계산기 설정 기준 · 패스 " + (res.mult === 3 ? "ON ×3" : "OFF ×1");
    /* ★ 이 날짜·주차가 «무엇을 가정한 값»인지 날짜 바로 옆에 적는다 (v131 · 2026-12-17 뮤즈 v130 점검 P1)
       증상: 예상 해방일·주차 표가 260레벨·전 보스 격파를 가정한 값인데 화면에 가정이 없어
             '내가 이 날짜에 해방한다'는 일정처럼 읽혔어요.
       처치: 결과 줄 바로 옆에 가정을 명시한다(주차 표 위에도 한 번).
       v134 — 문구를 «12/17 이미 Lv.260 도달 및 전원 격파 가정 시» 로 명확히 하고,
              시작일을 바꿨으면 그 날짜로 만든다(libAssumeLabel 한 곳). */
    var ASSUME = libAssumeLabel(st.startDate);
    if (!res.feasible) {
      h.push('<div class="big">계산할 수 없어요</div><div class="sub">' + esc(res.reason) + '</div>');
    } else if (res.days === 0) {
      h.push('<div class="big">해방 가능 · 흔적 충분</div>');
      h.push('<div class="sub">' + (res.remaining <= 0 ? "이번 단계 요구 흔적을 이미 채웠어요." : "이번 주 격파분으로 바로 완료돼요.") + ' · ' + esc(basisTag) + '</div>');
    } else {
      /* 날짜는 res.endLabel 하나 — 같은 값을 «1/14(목)» 로도 적어 화면끼리 대조하기 쉽게 한다 */
      var endParts = libDateParts(res.endDate);
      h.push('<div class="big">' + esc(res.endLabel) + ' 해방</div>');
      h.push('<div class="sub">' + comma(res.days) + '일 남음 · 약 ' + Math.ceil(res.days / 7) + '주 · ' + esc(basisTag) +
        ' · <b data-c5lib-assume="1">' + esc(ASSUME) + '</b>' +
        (endParts.ko && endParts.ko !== "—" ? ' <span data-c5lib-eta="1" style="color:#8b93a6">(' + esc(endParts.ko) + ')</span>' : '') + '</div>');
    }
    h.push('<div class="c5c-grid">');
    /* 해방 상단 합계 — 패스 상태를 숫자 옆에 같이 적는다 (P0 · 2026-12-17 v124)
       · 숫자는 지금 고른 난이도·인원의 값이고, 옆의 (패스 ON ×3 / OFF ×1) 라벨과 항상 같은 배율이다(v127)
       · 전원 하드·1인 기준 참고값은 패스 ON 1,410 / 1,800 / 3,210 · 없음 470 / 600 / 1,070 (v127 syncLibTopTexts)
       · 전에는 주간·월간만 적고 합계가 없어, 상단 요약과 계산기가 다른 숫자처럼 보였다 */
    var passLbl = libPassLabel(res.mult === 3);
    h.push('<div class="c5c-kv"><span>주간 격파 합</span><b>' + comma(res.weeklyGain) + '</b></div>');
    h.push('<div class="c5c-kv"><span>검은 마법사(월간)</span><b>' + comma(res.monthlyGain) + '</b></div>');
    h.push('<div class="c5c-kv"><span>합계 (' + passLbl + ' 기준)</span><b>' + comma(num(res.weeklyGain, 0) + num(res.monthlyGain, 0)) + '</b></div>');
    /* 라벨 혼동 수정 — '지금 단계 요구'와 '지금 단계부터 끝까지 누적'을 나눠 적는다 */
    h.push('<div class="c5c-kv"><span>지금 단계 요구</span><b>' + comma(res.stageNow) + '</b></div>');
    h.push('<div class="c5c-kv"><span>남은 누적 요구(지금 단계~끝)</span><b>' + comma(res.stageNeed) + '</b></div>');
    h.push('<div class="c5c-kv"><span>남은 필요 흔적(보유 ' + comma(res.heldTraces) + ' 차감 후)</span><b>' + comma(res.remaining) + '</b></div>');
    h.push('</div>');
    h.push('<div class="c5c-note" style="margin-top:2px">· <b>주간 격파 합</b> = 지금 켜 둔 난이도·인원으로 <b>1주에 받는 계획값</b>(위 자동 보유와 다른 값 — 미격파는 계획만 0으로 바꿔요)<br>' +
      '· 상단 합계: <b>주간 7종 ' + comma(res.weeklyGain) + ' / 검은 마법사 ' + comma(res.monthlyGain) + ' / 합계 ' + comma(num(res.weeklyGain, 0) + num(res.monthlyGain, 0)) + ' (' + passLbl + ' 기준)</b>' +
      (res.mult === 3 ? '<br>패스 ON이면 이 합계가 그대로 1주 흔적이에요(해방 일정 표와 같은 값)'
        : '<br>패스 ON이면 3배: 주간 ' + comma(num(res.weeklyGain, 0) * 3) + ' · 검은 마법사 ' + comma(num(res.monthlyGain, 0) * 3) +
            ' · 합계 ' + comma((num(res.weeklyGain, 0) + num(res.monthlyGain, 0)) * 3) + ' (지금 난이도·인원 기준)') + '</div>');
    /* 현황판 「예상 해방」(libEta) 과 이 계산기의 기준 차이를 화면에 적는다 (v127 · 2026-12-17) */
    h.push('<div class="c5c-note" data-c5lib-basis="1">' + libBasisNote(api, st) + '</div>');
    h.push('</div>');

    /* 주차별 누적 — 표 위에 «가정» 한 줄을 다시 적는다(날짜가 작은 화면 밖으로 밀려도 보이게)
       v134 — 주차 칸에 «몇 주차(12/31~01/06)» 를 함께 적어 육성 주차 카드와 같은 번호를 보이게 한다
              (주차 번호는 C5.liberation.weekOf 한 곳에서만 만들어요). */
    if (res.weeks && res.weeks.length) {
      h.push('<div class="c5c-note" data-c5lib-assume="1">· 주차 표는 <b>' + esc(ASSUME) + '</b> 값이에요 — 매주 주간 격파 보스를 <b>전부</b> 잡고, 검은 마법사는 <b>매월 1회</b> 격파하는 것으로 봐요.<br>' +
        '· <b>Lv.260 도달 전</b>이면 그 전 주는 흔적이 0으로 바뀌어요(입장 레벨 미달 — ③ 보스 탭의 「입장 가능 기준」).</div>');
      h.push('<div class="c5c-scroll"><table class="c5c-tbl"><thead><tr><th>주차</th><th>획득</th><th>누적 획득</th><th>남은 흔적</th></tr></thead><tbody>');
      for (var w = 0; w < res.weeks.length && w < 60; w++) {
        var r = res.weeks[w];
        var wkOf = libWeekOf(r.date);
        h.push('<tr class="' + (r.mult === 3 ? "pass" : "") + '"><td>' + esc(r.label) +
          (wkOf.n ? ' <span style="color:#8b93a6">· ' + esc(wkOf.label) + '</span>' : '') + '</td><td>' +
          comma(r.gained) + '</td><td>' + comma(r.cumulative) + '</td><td>' + comma(r.remaining) + '</td></tr>');
      }
      h.push('</tbody></table></div>');
    }
    h.push('<div class="c5c-note">· 주차 표의 <b>누적</b> = 보유 흔적 + 그 주까지 획득분<br>· 퀘스트 단계: 반 레온 500 · 아카이럼 500 · 매그너스 500 · 스우 1,000 · 데미안 1,000 · ' +
      '윌 1,000 · 루시드 1,000 · 진 힐라 1,000 = <b>6,500</b><br>' +
      '· 초기화: 주간 목요일 0시 · 월간(검은 마법사) 매월 1일 0시<br>' +
      '· 패스 ' + '종료 ' + GENESIS_PASS_END + ' 이후 ×1 · 파티 최대: 스우 2인, 나머지 6인</div>');
    h.push('</div>');
    box.innerHTML = h.join("");
    /* 위쪽 합계 칸(주간 7종 · 검은 마법사 · 합계)도 지금 계산값으로 — 첫 페인트부터 (v125) */
    try { syncLibTopTexts(res); } catch (eTop) {}
    /* 보스 탭 문구 정리 — 계산기를 다시 그릴 때도 같이 (v133) */
    try { syncBossTabTexts(); } catch (eBT) {}
    try { syncLibDateLabels(); } catch (eLD) {}

    if (ob) {
      try {
        var secEl = box.querySelector(".c5lib-sec");
        var tileEl = box.querySelector('.c5lib-card[data-boss="' + ob.id + '"]');
        var tipEl = box.querySelector(".c5cw-tip");
        if (secEl && tileEl && tipEl && secEl.getBoundingClientRect && tileEl.getBoundingClientRect && tipEl.getBoundingClientRect) {
          var sr = secEl.getBoundingClientRect();
          var tr = tileEl.getBoundingClientRect();
          var tpr = tipEl.getBoundingClientRect();
          var tw = tpr.width || 260, th = tpr.height || 130;
          var cx = (tr.left - sr.left) + tr.width / 2;
          var lx = Math.max(6, Math.min((sr.width || 320) - tw - 6, cx - tw / 2));
          var tyAbove = (tr.top - sr.top) - th - 9;
          var tyBelow = (tr.bottom - sr.top) + 9;
          var placeBelow = (tr.bottom - sr.top) + th + 14 <= (sr.height || 600);
          var placeAbove = !placeBelow && (tyAbove >= 4);
          tipEl.style.left = Math.round(lx) + "px";
          tipEl.style.top = Math.round(placeAbove ? tyAbove : tyBelow) + "px";
          tipEl.classList.add(placeAbove ? "above" : "below");
          var arrX = Math.max(16, Math.min(tw - 16, cx - lx));
          tipEl.style.setProperty("--arr-x", Math.round(arrX) + "px");
        }
      } catch (ePos) {}
    }

    function save() { st.touched = true; C5._write(C5._KEY_LIB, st); }
    /* v227 — (현재 퀘스트, 그 단계 흔적) → 누적 정수로 저장·재계산 (흔적은 0~need 로 clamp) */
    function commitManual(stageId, traceRaw) {
      var sid = LIB_STAGES[libStageIndex(stageId)].id;
      var need = libStageNeed(sid);
      var raw = String(traceRaw == null ? "" : traceRaw).trim().replace(/[,\s]/g, "");
      var tr = /^[0-9]+$/.test(raw) ? clamp(parseInt(raw, 10), 0, need) : 0;
      st.held = libStageJoin(sid, tr); st.stage = sid; st.editing = true; st.touched = true;
      save();
      try {
        if (root.CH5_STATE_SYNC && typeof root.CH5_STATE_SYNC.pushLib === "function")
          root.CH5_STATE_SYNC.pushLib("base", st.held);
      } catch (eH) {}
      libRefresh(api, openBossId);
      return st.held;
    }
    box.onclick = function (e) {
      /* v227 — 커스텀 보스 드롭다운 버튼·항목은 C5.lqClick(인라인 onclick)이 먼저 처리해요 */
      if (e.target && e.target.closest && e.target.closest("[data-c5lq]")) return;
      var t = e.target.closest ? e.target.closest("[data-a]") : null;
      if (!t) {
        if (openBossId && !(e.target.closest && e.target.closest(".c5cw-tip"))) {
          paintLib(api, box, null);
        }
        return;
      }
      var a = t.getAttribute("data-a");
      if (a === "pass") {
        st.pass = !st.pass;
        /* 패스 버튼을 «직접» 누른 흔적 — 이후로는 이 값이 설정값을 대신한다(v138).
           난이도·인원만 만졌을 때는 이 값이 굳지 않으므로 설정 패스가 그대로 보여요. */
        st.passSet = true;
        save();
        libRefresh(api, openBossId);
      }
      else if (a === "libtile") {
        var bid = t.getAttribute("data-boss");
        paintLib(api, box, openBossId === bid ? null : bid);
      }
      else if (a === "closelibtip") {
        paintLib(api, box, null);
      }
      else if (a === "libdiff") {
        var bid2 = t.getAttribute("data-boss"), dv = t.getAttribute("data-diff");
        if (!st.bosses[bid2]) st.bosses[bid2] = { difficulty: null, party: 1, cleared: false };
        var prevDiff2 = st.bosses[bid2].difficulty;
        /* 미격파(dv="")도 그대로 저장한다 — 예전에는 null 로 되돌아가 API 기본 난이도가 다시 적용됐다 */
        st.bosses[bid2].difficulty = dv || "";
        st.bosses[bid2].diffSet = true;
        /* 난이도를 다시 고르면 '격파한 난이도'도 그 난이도로 갱신해요.
           미격파(dv="")는 앞으로의 주간 계획만 0 — 이미 격파해 받은 보유 흔적(clearedDiff)은 남긴다
           (P1 · 2026-12-17 트랙2) */
        if (dv) st.bosses[bid2].clearedDiff = dv;
        else if (st.bosses[bid2].cleared && !st.bosses[bid2].clearedDiff && prevDiff2) st.bosses[bid2].clearedDiff = prevDiff2;
        var bb2 = libBoss(bid2);
        var mp2 = (bb2 && bb2.maxParty && bb2.maxParty[dv]) || (bid2 === "lotus" ? 2 : 6);
        if ((st.bosses[bid2].party || 1) > mp2) st.bosses[bid2].party = mp2;
        save();
        /* v214 — 난이도를 고르면 툴팁을 바로 닫아요 */
        libRefresh(api, null);
      }
      else if (a === "libparty") {
        var bid3 = t.getAttribute("data-boss"), pv = int(t.getAttribute("data-party"), 1) || 1;
        if (!st.bosses[bid3]) st.bosses[bid3] = { difficulty: null, party: 1, cleared: false };
        st.bosses[bid3].party = pv;
        save();
        /* v214 — 인원을 고르면 툴팁을 바로 닫아요 */
        libRefresh(api, null);
      }
      else if (a === "libcleared") {
        var bid4 = t.getAttribute("data-boss");
        if (!st.bosses[bid4]) st.bosses[bid4] = { difficulty: null, party: 1, cleared: false };
        st.bosses[bid4].cleared = !st.bosses[bid4].cleared;
        /* 격파를 켜면 그 난이도를 '격파한 난이도'로 같이 적는다(보유 흔적 계산의 근거).
           끄면 격파 몫도 빠진다 — 이 버튼은 보유 흔적을 직접 빼는 유일한 길이다 */
        if (st.bosses[bid4].cleared) {
          st.bosses[bid4].clearedDiff = st.bosses[bid4].difficulty || null;
        } else {
          st.bosses[bid4].clearedDiff = null;
        }
        save();
        /* v214 — 격파 표시를 누르면 툴팁을 바로 닫아요 */
        libRefresh(api, null);
      }
      else if (a === "edit-held" || a === "mode-manual") {
        /* 수동으로 바꿀 때는 지금 보이는 자동값을 채워 둔다 — 빈칸으로 바뀌어 0 이 되는 일 방지 */
        st.held = clamp(int(autoEst.traces, 0), 0, LIB_TOTAL);
        st.stage = libStageSplit(st.held).id;
        st.editing = true; save(); libRefresh(api, openBossId, true);
      }
      else if (a === "auto-held" || a === "mode-auto") {
        st.held = null; st.editing = false;
        st.stage = libStageSplit(autoEst.traces).id;
        save();
        try { if (root.CH5_STATE_SYNC && typeof root.CH5_STATE_SYNC.pushLib === "function") root.CH5_STATE_SYNC.pushLib("auto", null); } catch (eAuto) {}
        libRefresh(api, openBossId);
      }
    };
    /* v227 — 드롭다운 항목 선택 (C5.lqClick → 여기로): 단계 변경 시 현재 단계 흔적을 새 최대치(need)로 clamp 해 저장·재계산 */
    box._lqPick = function (newStage, optEl) {
      if (!st.editing) return;   /* 자동 계산 모드에서는 바꿀 수 없어요 */
      var newNeed = libStageNeed(newStage);
      var inpNow = box.querySelector('[data-k="heldtrace"]');
      var curRaw = inpNow ? String(inpNow.value == null ? "" : inpNow.value).trim().replace(/[,\s]/g, "") : "0";
      var curTr = /^-?\d+$/.test(curRaw) ? clamp(parseInt(curRaw, 10), 0, newNeed) : 0;
      try { closeLqDds(null); } catch (eC1) {}
      commitManual(newStage, curTr);
    };
    /* v227 — 흔적 입력 중 실시간 미리보기 (누적 · 남은 흔적 · 예상 해방일) */
    box.oninput = function (e) {
      var t = e.target;
      if (!t || !t.getAttribute || t.getAttribute("data-k") !== "heldtrace") return;
      try {
        var ddI = box.querySelector(".c5lq-dd");
        var sidI = ddI ? ddI.getAttribute("data-c5lq-val") : "van-leon";
        var needI = libStageNeed(sidI);
        var rawI = String(t.value == null ? "" : t.value).trim().replace(/[,\s]/g, "");
        var trI = /^-?\d+$/.test(rawI) ? clamp(parseInt(rawI, 10), 0, needI) : 0;
        var sumEl = box.querySelector("[data-c5lq-sum]");
        if (sumEl) sumEl.textContent = libCalcSumText(st, libStageJoin(sidI, trI));
      } catch (eIn) {}
    };
    box.onchange = function (e) {
      var t = e.target, key = t.getAttribute && t.getAttribute("data-k");
      if (!key) return;
      if (key === "startDate") {
        /* 0002-12-17 같은 부분값·2자리 연도는 저장하지 않고 이전 값으로 돌린다 (P0 · 연도 붕괴) */
        var rawD = String(t.value || "").trim();
        var okD = parseDate(rawD);
        if (!okD) {
          box._libMsg = rawD
            ? '⚠️ 시작일 <b>' + esc(rawD) + '</b>은(는) 쓸 수 없어요 — <b>2020~2030년</b> 4자리 연도로 다시 넣어 주세요. 이전 시작일(' + esc(st.startDate) + ')로 계산했어요.'
            : '';
          save(); libRefresh(api, openBossId);
          return;
        }
        box._libMsg = "";
        /* 시즌5 밖 날짜는 경계로 당긴다 — 지난 시즌 시작일이 남아 «2026년 …» 해방일이 찍히지 않게 */
        var clampD = libClampStart(ymd(okD), st.startDate);
        if (clampD !== ymd(okD)) {
          box._libMsg = '⚠️ 시작일 <b>' + esc(rawD) + '</b>은(는) 시즌5(2026-12-17 ~ 2027-03-17) 밖이에요 — <b>' + esc(clampD) + '</b>로 계산해요.';
        }
        st.startDate = clampD;
      }
      else if (key === "stage") st.stage = t.value;
      else if (key === "weeks") {
        var wRaw = int(t.value, 1) || 1, wMax = st.weeksMax || 60;
        st.weeks = clamp(wRaw, 1, wMax);
        box._libMsg = (wRaw > wMax)
          ? '⚠️ 주 가정은 시작일(' + esc(st.startDate) + ')부터 지난 주 수인 <b>' + wMax + '주</b>까지만 넣을 수 있어요 — ' + wMax + '주로 계산했어요 (1주 = 이번 주만 · 이번 주 포함)'
          : '';
      }
      else if (key === "heldtrace") {
        /* v227 — 현재 퀘스트의 흔적(0~need)만 넣으면 누적(이전 단계 합 + 이 단계 흔적)으로 저장해요 */
        var ddC = box.querySelector(".c5lq-dd");
        var sidC = ddC ? ddC.getAttribute("data-c5lq-val") : "van-leon";
        commitManual(sidC, t.value);
        return;
      }
      else return;
      save();
      libRefresh(api, openBossId);
    };
  }

  /* ── 6-2. 주간 결정석 ─────────────────────────────────────────────────── */
  var DIFF_KO = { easy: "이지", normal: "노멀", hard: "하드", chaos: "카오스", extreme: "익스트림" };
  var CRYSTAL_ALIAS = { "선택받은 세렌": ["세렌"], "감시자 칼로스": ["칼로스"], "최초의 대적자": ["대적자"],
    "가디언 엔젤 슬라임": ["가엔슬", "가디언 엔젤"] };
  function crystalByName(nm) {
    var s = String(nm || "").replace(/\s+/g, "").trim();
    if (!s) return null;
    for (var i = 0; i < CRYSTAL_WEEKLY.length; i++) {
      var b = CRYSTAL_WEEKLY[i];
      var base = b.name.replace(/\s+/g, "");
      if (base === s) return b;
      var al = CRYSTAL_ALIAS[b.name] || [];
      for (var j = 0; j < al.length; j++) if (s === al[j] || s.indexOf(al[j]) >= 0) return b;
      if (base.indexOf(s) >= 0 || s.indexOf(base) >= 0) return b;
    }
    return null;
  }
  function crystalHasDiff(b, label) {
    for (var i = 0; i < b.diffs.length; i++) if (b.diffs[i][0] === label) return true;
    return false;
  }
  /* v174 — 주간 결정석 목록([{name, diff}])의 1인 기준 판매가 합계.
     · diff 는 영문 키(easy/normal/hard/chaos/extreme) 또는 한글 표기 모두 받아요.
     · 검은 마법사(월간)·힐데·메이린처럼 주간 12칸 표에 없는 보스는 건너뛰어요. */
  function crystalTotalOf(list) {
    var total = 0, count = 0, items = [], i;
    var arr = Array.isArray(list) ? list : [];
    for (i = 0; i < arr.length; i++) {
      var rec = arr[i] || {};
      var nm = String(rec.name || "").replace(/^시즌 보스\s*/, "").trim();
      if (!nm || nm.indexOf("검은 마법사") >= 0) continue;
      var b = crystalByName(nm);
      if (!b) continue;
      var dk = DIFF_KO[String(rec.diff || "").toLowerCase()] || normDiff(rec.diff || "");
      var price = 0;
      for (var k = 0; k < b.diffs.length; k++) if (b.diffs[k][0] === dk) price = b.diffs[k][1];
      if (!price) continue;
      total += price; count++;
      items.push({ name: b.name, diff: dk, price: price });
    }
    return { total: total, count: count, items: items };
  }
  function mesoState(api) {
    var saved = C5._read(C5._KEY_MESO, null);
    var st = { picks: {}, monthly: { id: "blackmage", diff: "하드", party: 1, on: false } };
    if (saved && saved.picks) {
      st.picks = saved.picks;
      if (saved.monthly) st.monthly = saved.monthly;
      return st;
    }
    /* 첫 방문 — 스케줄러의 이번 주 격파를 그대로 체크해 둔다(인원 정보는 없어 1인) */
    var sched = api && api.scheduler ? api.scheduler() : null;
    if (sched && sched.cleared) {
      for (var i = 0; i < sched.cleared.length; i++) {
        var parts = String(sched.cleared[i]).split("|");
        var nm = parts[0], dk = DIFF_KO[normDiff(parts[1])];
        if (nm.indexOf("검은 마법사") >= 0) {
          st.monthly.on = true;
          if (dk === "하드" || dk === "익스트림") st.monthly.diff = dk;
          continue;
        }
        var b = crystalByName(nm);
        if (!b) continue;
        var use = dk;
        if (!crystalHasDiff(b, use)) {
          use = null;
          for (var k = 0; k < b.diffs.length; k++) if (!use || b.diffs[k][0] === dk) use = b.diffs[k][0];
          if (!use) use = b.diffs[b.diffs.length - 1][0];
        }
        st.picks[b.id] = { on: true, diff: use, party: 1 };
      }
    }
    return st;
  }
  /* 결정석 계산기는 v98(사용자 지시)에서 제거됐어요.
     · 남은 마운트 자리(#calc-meso)는 비워 두고 '0/0 · 한도 소진' 같은 잔여 표시도 그리지 않는다
     · 결정석 시세 표(C5.crystals)는 다른 화면이 참고용으로 쓰므로 남겨 둔다 */
  function paintMeso(api, box) {
    if (box) {
      try { box.innerHTML = ""; } catch (e) {}
      try { if (box.style) box.style.display = "none"; } catch (e2) {}
    }
    return false;
  }

  /* ── 6-3. 챌섭 시즌5 포인트/티어 ──────────────────────────────────────── */
  function cwState(api) {
    return C5._cwEffective();
  }
  /* 챌섭 계산기 값이 바뀌면 '계산기 열기 현재 N점'(머리글)과 '지금 계산값'(하단)을
     화면 그 자리에서 같은 숫자로 바꿔 준다 — 탭을 다시 그리지 않고도 동기화 (P0)
     · 둘 다 c5_tab_rest.js 가 그리는 문구라서 여기서는 글자만 맞춘다(파일은 건드리지 않아요) */
  function syncScoreTexts(total, tierName, touched, subText) {
    var doc = root.document;
    if (!doc || !doc.querySelectorAll) return;
    total = num(total, 0);
    try {
      var accs = doc.querySelectorAll(".c5r-acc-h i");
      for (var i = 0; i < accs.length; i++) {
        var t = String(accs[i].textContent || "").replace(/\s+/g, " ").trim();
        if (/^현재 [\d,]+점$/.test(t)) accs[i].textContent = "현재 " + comma(total) + "점";
      }
    } catch (e1) {}
    try {
      var kvs = doc.querySelectorAll(".c5r-kvr");
      for (var j = 0; j < kvs.length; j++) {
        var sp = kvs[j].querySelector ? kvs[j].querySelector("span") : null;
        var b = kvs[j].querySelector ? kvs[j].querySelector("b") : null;
        if (!sp || !b) continue;
        if (String(sp.textContent || "").replace(/\s+/g, "").indexOf("계산값") < 0) continue;
        b.innerHTML = comma(total) + "점" + (tierName ? " · " + esc(tierName) : "");
      }
    } catch (e2) {}
    /* 계산기 머리글의 '목표 프리셋 기준' 문구도 같이 바꿔 준다 — 프리셋을 누른 뒤에도 그대로면
       어떤 값으로 보고 있는지 알 수 없다 (P1 · 2026-12-17) */
    try {
      var subs = doc.querySelectorAll('.c5r-calcgrp[data-c5r-calc="cw"] .c5r-calcgrp-h .sub');
      for (var s = 0; s < subs.length; s++) {
        subs[s].textContent = subText || (touched
          ? "계산기 값 적용 중 · 자유롭게 시뮬레이션"
          : "내 캐릭터 기준 · 자유롭게 시뮬레이션");
      }
    } catch (e3) {}
  }
  C5.syncScoreTexts = syncScoreTexts;
  /* ── 계산기 머리글의 «기준» 라벨 — 자동(캐릭터 기록) 라벨을 수동 선택이 지우지 않는다
     (v137 · 2026-12-18 뮤즈 v136 점검 P1 «프리셋 자동 라벨이 수동 선택에 덮임»)
     · 예전에는 계산기를 한 번이라도 건드리면(touched) «계산기 값 적용 중» 만 남아,
       자동으로 잡히는 «내 캐릭터 기준 Lv.281 · 이번 주 N종» 이 화면에서 사라졌어요.
     · 이제 한 줄에 **둘을 같이** 적는다 — 수동 설정(무엇을 보고 있는지) + 자동 기준(캐릭터 기록).
     · 캐릭터 기록이 없으면 종전처럼 «목표 프리셋 기준» 안내를 써요. */
  function cwBossCount(bosses) {
    var n = 0, k;
    for (k in (bosses || {})) {
      if (!Object.prototype.hasOwnProperty.call(bosses, k)) continue;
      if (bosses[k]) n++;
    }
    return n;
  }
  function cwBasisText(st) {
    st = st || {};
    var rl = null;
    try { rl = C5._realCwState(); } catch (e) { rl = null; }
    var hasAuto = !!(rl && rl.level >= 260);
    var autoTxt = hasAuto
      ? "자동(내 캐릭터) Lv." + comma(rl.level) + " · 이번 주 " + cwBossCount(rl.bosses) + "종"
      : "자동 기록 없음(닉네임 미등록)";
    if (st.cleared === true) {
      var cbn0 = cwBossCount(st.bosses);
      return "초기화됨 · " + (cbn0 ? ("클리어 보스 입력 " + cbn0 + "종만 기본값") : "목표 레벨·보스 선택 없음(0점)") + " · " + autoTxt;
    }
    if (!st.touched) {
      return hasAuto
        ? "내 캐릭터 기준 · " + autoTxt + " · 자유롭게 시뮬레이션"
        : "목표 프리셋 기준 · 자유롭게 시뮬레이션 (캐릭터를 등록하면 내 레벨·보스로 채워져요)";
    }
    return "수동 설정" + (st.level ? " Lv." + comma(st.level) : "") + " · 보스 " + cwBossCount(st.bosses) + "종 (" + autoTxt + " 유지)";
  }
  C5.cwBasisText = cwBasisText;
  C5._cwBossCount = cwBossCount;
  /* 빠른 설정 되돌리기 배너 — 1클릭으로 덮어쓰기 직전 상태 복구 (P0 #5) */
  function showUndo(box, prev, label) {
    if (!box || !root.document) return;
    var old = box.querySelector ? box.querySelector('.c5c-undo') : null;
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var bar = root.document.createElement('div');
    bar.className = 'c5c-undo';
    bar.innerHTML = '<span>✅ 빠른 설정 <b>' + esc(label || '') + '</b> 적용 — 기존 선택을 덮어썼어요</span>' +
      '<button type="button" data-a="undo">되돌리기</button>';
    try { box.insertBefore(bar, box.firstChild); } catch (e) { try { box.appendChild(bar); } catch (e2) {} }
    var btn = bar.querySelector ? bar.querySelector('[data-a="undo"]') : null;
    if (btn) btn.onclick = function (e) {
      if (e && e.preventDefault) e.preventDefault();
      C5._write(C5._KEY_CW, prev);
      if (bar.parentNode) bar.parentNode.removeChild(bar);
      try { box._cwPresetNote = ""; } catch (eP) {}
      paintCw(C5._api || null, box);   /* 머리글·지금 계산값·문구는 paintCw 가 상태에 맞게 다시 맞춘다 */
      try { if (C5._api && typeof C5._api.rerender === 'function') C5._api.rerender(); } catch (e2) {}
    };
    try { setTimeout(function () { if (bar.parentNode) bar.parentNode.removeChild(bar); }, 15000); } catch (e3) {}
  }
  /* ── 보스 미션 타일 그리드 (계산기 «목표 보스 미션» · 현황판 «클리어 보스 입력» 팝업 공용 · v148) ──
     · 목록·순서·이미지·✓·난이도 뱃지·팝오버 툴팁·입장 레벨 잠금까지 한 함수로 그려 두 화면이 똑같아요.
     · sel = { bossId: diff } · gateLvNow = 입장 레벨 기준 · openBossId = 열린 난이도 툴팁 보스
     · opts.unknownLevel = 계산기의 «목표 레벨이 비어 있음» 경고를 같이 그릴지 */
  function cwBossCumPoint(b, idx) {
    var p = 0;
    for (var j = 0; j <= idx && j < b.diffs.length; j++) p += num(b.diffs[j][1]);
    return p;
  }
  function cwBossGridHtml(api, sel, gateLvNow, openBossId, opts) {
    opts = opts || {};
    sel = sel || {};
    var h = [];
    h.push('<div class="c5cw-bgrid">');
    for (var i = 0; i < CW_BOSSES.length; i++) {
      var b = CW_BOSSES[i], bd = sel[b.id];
      var selIdx = bd ? cwDiffIndex(b, bd) : -1;
      var isFull = selIdx >= 0 && selIdx === b.diffs.length - 1;
      /* 입장 레벨 — 지금 레벨로 들어갈 수 없는 보스는 잠금 표시(점수는 그대로 계산) */
      var needLvNow = bd ? cwEnterLv(b.id, bd) : 0;
      var lockNow = !!bd && !cwCanEnter(b.id, bd, gateLvNow);
      /* 선택하지 않은 보스도 "지금 레벨로는 어떤 난이도도 못 간다"면 카드에 입장 레벨 배지를 단다 */
      var minNeed = 0;
      if (!bd) {
        for (var md = 0; md < b.diffs.length; md++) {
          var ml = cwEnterLv(b.id, b.diffs[md][0]);
          if (ml && (!minNeed || ml < minNeed)) minNeed = ml;
        }
      }
      var impossible = !!minNeed && !!gateLvNow && num(gateLvNow, 0) < minNeed;
      /* v136 — 입장 레벨 미달이면 체크(✓)·선택 색을 걷어낸다(선택값은 기억 — 레벨을 올리면 그대로 돌아와요) */
      var selOn = !!bd && !lockNow;
      var cls = "c5cw-btile" + (selOn ? " done" : "") + (selOn && isFull ? " full" : (selOn ? " part" : "")) + (lockNow ? " lock" : "") + (impossible ? " lock" : "") + (openBossId === b.id ? " is-open" : "");
      h.push('<button type="button" class="' + cls + '" data-a="bosstile" data-boss="' + b.id + '" title="' + esc(b.name + (bd ? " · " + diffLabel(bd) + " (" + (selIdx + 1) + "/" + b.diffs.length + "단계)" : " · 미선택") + (needLvNow ? " · 입장 Lv." + needLvNow : "") + (lockNow ? " — 지금 Lv." + gateLvNow + " 에서는 체크 제외(선택은 기억 · 레벨을 올리면 복귀)" : "") + (impossible ? " · 지금 Lv." + gateLvNow + " 입장 불가(최저 Lv." + minNeed + ")" : "")) + '">');
      h.push('<div class="c5cw-bimg">' + icon(api, b.id));
      if (selOn) {
        h.push('<span class="c5cw-chk">✓</span>');
      } else if (!bd && b.diffs.length > 1) {
        h.push('<span class="c5cw-dots">');
        for (var di = 0; di < b.diffs.length; di++) h.push('<i></i>');
        h.push('</span>');
      }
      if (lockNow) h.push('<span class="c5cw-lock2">Lv.' + needLvNow + '</span>');
      else if (impossible) h.push('<span class="c5cw-lock2">Lv.' + minNeed + '+</span>');
      h.push('</div>');
      h.push('<span class="c5cw-bnm">' + esc(b.name) + '</span>');
      if (bd) h.push('<span class="c5cw-bdif' + (isFull ? ' full' : '') + (lockNow ? ' lock' : '') + '">' + esc(diffLabel(bd)) + '·' + (selIdx + 1) + '/' + b.diffs.length + (lockNow ? '·Lv.' + needLvNow : '') + '</span>');
      else h.push('<span class="c5cw-bdif" aria-hidden="true"></span>');
      h.push('</button>');
    }
    h.push('</div>');
    /* 입장 레벨 경고 — 레벨 기준으로 들어갈 수 없는 보스는 점수에서 뺐다(아래 총 획득과 일치) */
    var lockList = cwLockedFor(sel, gateLvNow);
    if (opts.unknownLevel) {
      h.push('<div class="c5c-warn">⚠ <b>목표 레벨이 비어 있어요</b> — 레벨을 넣어야 <b>입장 레벨 게이트</b>(대적자 270 · 카링 275 · 벨로나 280 · 힐데 270/280/285)를 계산할 수 있어요. 지금은 레벨 미션 0점으로만 계산했어요.</div>');
    }
    if (lockList.length) {
      var lockPts = 0;
      for (var lq = 0; lq < lockList.length; lq++) {
        var lb2 = cwBoss(lockList[lq].id), lix2 = lb2 ? cwDiffIndex(lb2, lockList[lq].diff) : -1;
        if (lix2 >= 0) lockPts += cwBossCumPoint(lb2, lix2);
      }
      h.push('<div class="c5c-warn">⚠ Lv.' + (gateLvNow || "—") + '에서는 ' +
        lockList.map(function (x) { return '<b>' + esc(x.name) + ' ' + esc(diffLabel(x.diff)) + '</b>(입장 Lv.' + x.needLv + ')'; }).join(" · ") +
        '에 입장할 수 없어요 — <b>점수·코인 합계에서 뺐어요</b>(아래 총 획득에 안 들어 있어요' +
        (lockPts ? ' · 뺀 점수 <b>' + comma(lockPts) + '점</b>' : '') + '). ' +
        '타일의 <b>✓</b> 도 지금 레벨에서는 그리지 않았어요 — <b>고른 값은 지우지 않고 기억</b>하므로 ' +
        '<b>목표 레벨을 올리면 그대로 다시 반영</b>돼요(다른 보스로 바꿔도 돼요).</div>');
    }

    /* 열린 보스 툴팁 */
    var ob = openBossId ? cwBoss(openBossId) : null;
    if (ob) {
      var osel = sel[ob.id] || "";
      var oselIdx = osel ? cwDiffIndex(ob, osel) : -1;
      var oPtSel = oselIdx >= 0 ? cwBossCumPoint(ob, oselIdx) : 0;
      h.push('<div class="c5cw-tip open" data-cw-tip="' + ob.id + '">');
      h.push('<div class="c5cw-tiphd">' + icon(api, ob.id) + '<b>' + esc(cwFullName(ob)) + '</b>');
      h.push('<span>' + (osel ? (esc(diffLabel(osel)) + ' · +' + comma(oPtSel) + '점') : '미선택') + '</span>');
      h.push('<button type="button" class="c5cw-tipx" data-a="closetip" aria-label="닫기">✕</button></div>');
      h.push('<div class="c5cw-diffs">');
      h.push('<button type="button" class="c5cw-dbtn' + (!osel ? ' sel' : '') + '" data-a="bossdiff" data-boss="' + ob.id + '" data-diff="">미격파<i>0점</i></button>');
      var accPt = 0;
      for (var d2 = 0; d2 < ob.diffs.length; d2++) {
        var df2 = ob.diffs[d2];
        accPt += df2[1];
        var dNeed = cwEnterLv(ob.id, df2[0]);
        var dLock = !!dNeed && !cwCanEnter(ob.id, df2[0], gateLvNow);
        var dCls = "c5cw-dbtn" + (d2 === oselIdx ? " sel" : (oselIdx >= 0 && d2 < oselIdx ? " sub" : "")) + (dLock ? " lock" : "");
        h.push('<button type="button" class="' + dCls + '" data-a="bossdiff" data-boss="' + ob.id + '" data-diff="' + df2[0] + '" title="' +
          esc(diffLabel(df2[0]) + (dNeed ? " · 입장 Lv." + dNeed + (dLock ? " (지금 Lv." + gateLvNow + ")" : "") : "")) + '">' +
          esc(diffLabel(df2[0])) + '<i>+' + comma(accPt) + '점</i>' +
          (dNeed ? '<em class="c5cw-dlv">Lv.' + dNeed + '</em>' : '') + '</button>');
      }
      h.push('</div>');
      var oBits = [], oLvShow = 0, oPt = 0, oCoin = 0;
      var oShowDiff = osel || (ob.diffs.length ? ob.diffs[0][0] : null);
      oLvShow = cwEnterLv(ob.id, oShowDiff);
      for (var oq = 0; oq < ob.diffs.length; oq++) {
        oPt += ob.diffs[oq][1]; oCoin += ob.diffs[oq][2];
        if (ob.diffs[oq][0] === oShowDiff) break;
      }
      if (oLvShow) oBits.push("입장 <b>Lv." + oLvShow + "</b>");
      oBits.push("1인 격파만 인정");
      oBits.push("코인 <b>" + comma(oCoin) + "</b>");
      oBits.push("<b>+" + comma(oPt) + "점</b>");
      if (CW_BOSS_NOTE[ob.id]) oBits.push("<b>" + esc(CW_BOSS_NOTE[ob.id]) + "</b>");
      h.push('<div class="c5c-note">· <b>' + esc(cwFullName(ob)) + (oShowDiff ? " " + esc(diffLabel(oShowDiff)) : "") +
        '</b> — ' + oBits.join(" · ") + '</div>');
      h.push('</div>');
    }
    return { html: h.join(""), ob: ob };
  }
  function paintCw(api, box, openBossId, live) {
    /* live = v207 — 레벨 입력칸에서 타이핑 중(디바운스)일 때의 부분 갱신.
       · <input data-k="level"> 와 .c5cw-lvwrap 는 손대지 않고, 그 앞뒤 형제(빠른 설정 안내·경고·보스 그리드·결과 영역)만
         새 HTML 로 바꾼다 — innerHTML 재생성은 iOS 키보드·커서를 끊고, 중간 값이 덮이던 원인이었어요. */
    /* v256 — 사용자 지시 «일반월드캐릭도 계산기는 다쓸수있게해»: 일반 월드 캐릭터도 티어 계산기(시뮬레이터)를 그대로 쓴다
       (전에는 v124 가드로 일반 월드에서 안내 문구만 보여 줬어요 — 계산기는 월드와 무관한 시뮬레이터예요) */
    var st = cwState(api);
    var res = challengersCalc(st);
    /* 입장 게이트 기준 레벨 — 계산 결과가 쓴 값(빈 칸이면 캐릭터 레벨) 을 화면에서도 그대로 쓴다 */
    var gateLvNow = (res.gateLevel != null) ? res.gateLevel : st.level;
    var h = [];
    h.push('<div class="c5c">');

    /* 1. 빠른 설정 — 목표 3개(281+그마 · 285+그마 · 챌린저) + 초기화 */
    h.push('<div class="c5c-row"><span class="c5c-f">빠른 설정</span>');
    ["gm281", "gm285", "challenger", "reset"].forEach(function (k) {
      var pv = CW_PRESETS[k] || {};
      var tip = (k === "reset")
        ? "목표 레벨·보스 선택·점수를 모두 비움(0점 · 저장값도 비움) — 캐릭터 정보·기록·설정은 그대로예요"
        : (pv.note || "");
      h.push('<button type="button" data-a="preset" data-p="' + k + '"' +
        (tip ? ' title="' + esc(tip) + '"' : '') + '>' + esc(pv.label) + '</button>');
    });
    h.push('</div>');
    /* 각 프리셋이 실제로 도달하는 점수·게이트 — 버튼을 누르기 전에 확인.
       · 숫자는 cwPresetFor() 가 계산한 값만 쓴다(하드코딩 금지 — 표가 바뀌면 같이 바뀌게)
       · '최소 조합'이 아니라 '목표 티어 루트(예시)' — 실제 값은 목표보다 여유가 있다 */
    h.push('<div class="c5c-note"><b>빠른 설정 = 목표 티어 루트(예시 조합)</b><br>');
    ["gm281", "gm285", "challenger"].forEach(function (k) {
      var pf = null;
      try { pf = cwPresetFor(k); } catch (e0) { pf = null; }
      if (!pf) return;
      h.push('· ' + esc((CW_PRESETS[k] || {}).label || k) + ' ' + comma(pf.total) + '점'
        + (pf.target ? ' <span class="c5c-sub">(목표 ' + comma(pf.target) + ' · +' + comma(Math.max(0, pf.total - pf.target)) + ')</span>' : '')
        + (k === "gm281" || k === "gm285" ? ' (+ 힐데 하드)' : (k === "challenger" ? ' (+ 힐데 익스트림)' : ''))
        + '<br>');
    });
    h.push('· <b>메이린(노멀)</b> = 입장 <b>Lv.260</b> + 챌린저스 월드·아이템 버닝 미션 진행 캐릭터만 · 1인 격파만 인정<br>');
    h.push('· 위 조합은 <b>목표 레벨에서 입장 가능한 보스만</b> 써요 — 모자라면 빼고 대체 보스로 다시 계산해요<br>'
      + '· <b>초기화</b> = 목표 레벨·보스 선택·점수를 모두 비움(0점 · 저장값도 비움)<br>&nbsp;&nbsp;캐릭터 정보·기록·설정·다른 탭은 그대로예요</div>');
    if (box._cwPresetNote) h.push('<div class="c5c-note">✔ 적용: ' + esc(box._cwPresetNote) + '</div>');

    /* 2. 목표 레벨 + 목표 보스 미션 (메애기 화면 구성 그대로) */
    h.push('<div class="c5cw-sec">');
    h.push('<div class="c5cw-lvwrap">');
    h.push('<div class="c5cw-lvtxt"><b>목표 레벨</b><span>기본값 = 캐릭터 Lv. · 260 ~ 295</span></div>');
    h.push('<input type="number" class="c5cw-lvinp" data-k="level" min="260" max="295" step="1" inputmode="numeric" enterkeyhint="done" placeholder="260~295" value="' + (st.level || "") + '"' +
      /* 숫자 입력칸은 포커스 상태에서 휠을 굴리면 값이 바뀌다 — 스크롤하려다 레벨이 바뀌는 사고 방지 (P1) */
      ' onwheel="this.blur();return false;" onfocus="this.dataset.old=this.value" onblur="if(this.dataset.old!==undefined){delete this.dataset.old;}"' +
      /* v207 — Enter 로도 확정(blur → change) · 모바일 키패드에 '완료' */
      ' onkeydown="if(event.key===\'Enter\'||event.keyCode===13){event.preventDefault();this.blur();}">');
    h.push('</div>');
    /* v193 — 주간 미션 참여 주차 셀렉트 없앰 — 주간 성장 미션은 포인트 0점(챌린저스 코인 1,500/주)이에요 */
    /* 레벨 입력이 범위를 벗어나 잘린 경우 그 사실을 보여 준다(조용히 바꾸지 않아요) */
    if (box._cwLvMsg) h.push('<div class="c5c-warn">' + box._cwLvMsg + '</div>');
    /* 빈 레벨 — 두 가지 기준을 한 화면에서 같이 밝힌다 (P1 · 2026-12-17 v124)
       · 전에는 레벨 미션은 0점인데 입장 게이트는 캐릭터 레벨로 보아,
         같은 화면에서 '0점'과 'Lv.282 기준 입장 가능'이 섞여 보였다 */
    if (!st.level) {
      h.push('<div class="c5c-note">· <b>목표 레벨이 비어 있어요</b> — 레벨 미션은 <b>0점</b>이고, 입장 게이트는 ' +
        (gateLvNow ? '<b>캐릭터 Lv.' + gateLvNow + '</b>' : '<b>알 수 없음</b>') + ' 기준으로 계산해요(총 획득 · 아래 티어 게이지 모두 같은 기준)</div>');
    }

    var gridOut = cwBossGridHtml(api, st.bosses, gateLvNow, openBossId, { unknownLevel: !!res.levelUnknown });
    h.push(gridOut.html);
    var ob = gridOut.ob;
    h.push('</div>');

    /* 3. 포인트 계산 결과 — 티어 아이콘 5×2 게이지 + 총 획득 + 획득 포인트 출처 */
    h.push('<div class="c5cw-res">');
    h.push('<div class="c5cw-rtit">포인트 계산 결과</div>');
    h.push('<div class="c5cw-tgrid">');
    for (var ti = 0; ti < CW_TIERS.length; ti++) {
      var T = CW_TIERS[ti];
      var prevPt = ti === 0 ? 0 : CW_TIERS[ti - 1].point;
      /* 소수점은 버림 — '게이지 %'가 실제보다 커 보이지 않게 (아래 안내 문구와 함께) */
      var pct = res.totalPoint >= T.point ? 100 : (res.totalPoint <= prevPt ? 0 : Math.floor((res.totalPoint - prevPt) / (T.point - prevPt) * 100));
      var tinfo = null;
      for (var tj = 0; tj < (res.tiers || []).length; tj++) if (res.tiers[tj].n === T.n) tinfo = res.tiers[tj];
      var reached = !!tinfo && tinfo.reached;
      var gateOk = !!tinfo && tinfo.gateOk;
      /* 게이트(힐데)를 못 넘으면 점수를 채워도 '달성'으로 칠하지 않는다 — 현황판과 같은 기준 */
      var on = reached && gateOk;
      /* 잠긴 티어는 게이지를 100%로 채우지 않는다 — "다 찼는데 왜 달성이 아니지"로 보이던 문제
         (P1 · 2026-12-17 트랙2). 99% + 🔒 + 툴툴팁으로 이유를 적어요. */
      var barPct = (reached && !gateOk) ? Math.min(99, pct) : pct;
      h.push('<div class="c5cw-tcell' + (on ? ' on' : (reached ? ' hold' : '')) + (reached && !gateOk ? ' locked' : '') + '" title="' +
        esc(T.name + ' ' + comma(T.point) + '점' + (T.hilde ? ' · ' + (CW_HILDE_LABEL[T.hilde] || '') + ' 1인 필요' : '') +
          (reached && !gateOk ? ' · 점수 충족 · 게이트 잠김' : ' · 게이지 ' + barPct + '%')) + '">');
      h.push('<img src="assets/tier' + T.n + '.png" alt="' + esc(T.name) + '">');
      h.push('<div class="c5cw-tnm">' + esc(T.name) + '</div>');
      h.push('<div class="c5cw-tbar"><i style="width:' + barPct + '%"></i></div>');
      h.push('<span> ' + comma(T.point) + '</span>' + (reached && !gateOk ? '<b class="c5cw-lock">🔒</b>' : '') + '</div>');
    }
    h.push('</div>');
    h.push('<div class="c5c-note" style="margin:-4px 0 8px">· 게이지 %는 <b>버림</b> · 🔒 = 점수는 찼지만 <b>힐데 게이트 미통과</b>(99%에서 멈춤)<br>· 티어 점수는 공식 표(브론즈 5,000 ~ 챌린저 150,000)</div>');

    /* 헤드라인 — '지금 티어' + '다음 티어까지 얼마'를 한 가지 말투로 통일.
       (전에는 티어가 있으면 다음 티어를 안 적고, 없을 때만 브론즈 5,000을 하드코딩했다 — 구간마다 문구가 달랐어요) */
    /* 힐데 선택값 — 헤드라인(gateWhyText)보다 **먼저** 잡아 둔다 (v125 · 2026-12-17)
       · 전에는 hsel 선언이 헤드라인 뒤에 있어 hoisting 으로 undefined 가 들어갔고,
         힐데를 골라 둔 상태에서도 헤드라인이 '힐데 난이도가 미선택'이라고 적었다 */
    var hsel = st.bosses.hilde || "";
    var nextT = res.nextTier;
    var hd = [];
    if (res.tier) {
      hd.push('총 ' + comma(res.totalPoint) + ' 포인트로 <b>' + esc(res.tier.name) + '</b> 티어 달성 가능');
      if (nextT && nextT.blocked) {
        /* 다음 티어는 점수가 아니라 게이트에서 막힌 경우 — '+0점'이 아니라 이유를 적는다 */
        hd.push('다음 <b>' + esc(nextT.name) + '</b>(' + comma(nextT.point) + ')은 <b>힐데 게이트</b>에서 막혔어요 — ' +
          gateWhyText(nextT.hilde, hsel, gateLvNow));
      } else if (nextT) {
        hd.push('다음 ' + esc(nextT.name) + '(' + comma(nextT.point) + ')까지 <b>+' + comma(nextT.need) + '점</b>' +
          (nextT.hilde ? ' · ' + esc(CW_HILDE_LABEL[nextT.hilde] || '') + ' 1인 필요' : ''));
      } else {
        hd.push('최고 티어(챌린저)이에요');
      }
    } else {
      var gateTop = (res.blockedAll && res.blockedAll.length) ? res.blockedAll[res.blockedAll.length - 1] : null;
      hd.push('총 ' + comma(res.totalPoint) + ' 포인트');
      if (res.levelUnknown) {
        /* 레벨을 안 넣으면 입장 게이트를 못 봐서 '다음 브론즈'가 의미 없다 */
        hd.push('<b>목표 레벨을 먼저 넣어 주세요</b> — Lv.260~295를 입력하면 입장 게이트까지 계산해요');
      } else if (gateTop) {
        /* 점수는 찼는데 게이트(힐데 난이도·입장 레벨)로 잠긴 경우 — '다음 브론즈' 안내를 대신한다 */
        hd.push('점수로는 <b>' + esc(gateTop.name) + '</b>까지 가능하지만 <b>힐데 게이트</b>에 막혔어요 — 아래 게이트를 보세요');
      } else {
        hd.push('다음 ' + esc((nextT && nextT.name) || '브론즈') + '(' + comma((nextT && nextT.point) || 5000) + ')까지 <b>+' +
          comma(Math.max(0, ((nextT && nextT.point) || 5000) - res.totalPoint)) + '점</b>');
      }
    }
    /* 60차 (v143) — 요약 두 줄 사이에 « · » 구분자를 넣는다
       (줄바꿈만 있으면 글자만 복사했을 때 «달성 가능다음 실버…» 처럼 븙어 붙었어요) */
    h.push('<div class="c5cw-headline' + (res.tier ? '' : ' none') + '">' + hd.join('<br>· ') + '</div>');

    /* 힐데 게이트 상태 — 점수와 별개로 지금 어느 난이도까지 인정되는지 (달성 표시와 같은 기준)
       · 막힌 티어가 여러 개면 **앞에서부터 차례로** 알려 준다(중간 티어를 건너뛰지 않게) */
    hsel = st.bosses.hilde || "";
    var gateParts = [];
    for (var gq = 0; gq < CW_TIERS.length; gq++) {
      var TG = CW_TIERS[gq];
      if (!TG.hilde) continue;
      /* 난이도 선택과 '그 난이도 입장 레벨'을 같이 본다 — Lv.260 에서는 힐데(270)부터 입장 불가 */
      var ok = cwHildeGateOk(TG.hilde, hsel, gateLvNow);
      gateParts.push("· " + esc(TG.name) + "(" + comma(TG.point) + "): " + esc(diffLabel(TG.hilde)) +
        (ok ? " 1인 <b>✓</b>" : " 1인 ✗ — <b>" + esc(gateWhyShort(TG.hilde, hsel, gateLvNow)) + "</b>"));
    }
    h.push('<div class="c5cw-gate"><b>힐데 게이트</b> · 지금 ' +
      (hsel ? esc(CW_HILDE_LABEL[hsel]) + " 1인 선택" : "<b>미선택</b>") + "<br>" + gateParts.join("<br>") + '</div>');
    if (res.blockedAll && res.blockedAll.length) {
      var btxt = [], bi2;
      for (bi2 = 0; bi2 < res.blockedAll.length; bi2++) {
        var bl = res.blockedAll[bi2];
        btxt.push('<b>' + esc(bl.name) + '</b>(힐데 ' + esc(diffLabel(bl.hilde)) + ' · ' +
          esc(gateWhyShort(bl.hilde, bl.have, gateLvNow)) + ')');
      }
      h.push('<div class="c5c-warn">⚠ 점수는 찼지만 게이트에 막혔어요 — 순서: ' + btxt.join(' → ') +
        '<br>지금 선택 <b>' + esc(hsel ? CW_HILDE_LABEL[hsel] : '힐데 미선택') + '</b> → <b>' + esc(res.blockedAll[0].name) + '</b>부터 받을 수 없어요</div>');
    }
    h.push('<div class="c5c-note">· 기준: <b>계산기에 켜 둔 목표·보스</b> (내 캐릭터 기록 아님)' +
      (C5._hasChar && C5._hasChar() ? '' : '<br>· <b>등록 전</b>에는 계산기 설정을 저장하지 않아요 — 지금 화면에서만 유지돼요') + '</div>');

    h.push('<div class="c5cw-sumbox">');
    h.push('<div class="c5cw-sumh">총 획득 <i class="c5cw-max">최대 · 지금 선택 기준</i></div>');
    h.push('<div class="c5cw-sumrow"><span class="lbl"><img src="assets/point.png" alt=""> 챌린저스 포인트</span><b>' + comma(res.totalPoint) + '</b></div>');
    /* 코인 = 레벨 미션 + 보스 미션 코인. 주간·시즌 미션 코인(최대 34,900)은 별도로 계산한다 */
    var missOn = st.mission !== false;
    var mission = num(res.missionCoin, 0);
    h.push('<div class="c5cw-sumrow"><span class="lbl"><img src="assets/coin.png" alt=""> 챌린저스 코인 <i class="c5cw-max">레벨+보스</i></span><b>' + comma(res.totalCoin) + '</b></div>');
    h.push('<div class="c5cw-sumrow"><span class="lbl"><img src="assets/coin.png" alt=""> 주간·시즌 미션 코인 <i class="c5cw-max">최대</i></span><b>' + comma(mission) + '</b></div>');
    h.push('<div class="c5cw-sumopt"><label><input type="checkbox" data-a="mission"' + (missOn ? " checked" : "") + '> 합계에 포함</label>' +
      '<span class="c5cw-sumtot">코인 합계 <b>' + comma(res.totalCoin + (missOn ? mission : 0)) + '</b></span></div>');
    h.push('<div class="c5cw-sumrow"><span class="lbl"><img src="assets/advanced-coin.png" alt=""> 상급 챌린저스 코인</span><b>' + comma(res.totalAdvancedCoin) + '</b></div>');
    /* 코인 총량의 범위를 분명히 — 탭마다 숫자가 달라 보이던 문제의 문구 쪽 해결
       v123 · "일반 코인 획득 81,100 · 레벨+보스 46,200 · 주간·시즌 미션 최대 34,900" 한 줄로 통일 */
    var coinAcq = num(res.totalCoin, 0) + (missOn ? mission : 0);
    h.push('<div class="c5c-note" style="margin:2px 0 0">· <b>일반 코인 획득 ' + comma(coinAcq) + '</b> = 레벨+보스 <b>' + comma(res.totalCoin) + '</b>' +
      (missOn ? ' + 주간·시즌 미션 최대 <b>' + comma(mission) + '</b>' : ' (주간·시즌 미션 미포함)') + '<br>' +
      '· 상급 코인 <b>' + comma(res.totalAdvancedCoin) + '개</b>(지금 선택 기준) — 시즌 상한 <b>620</b>은 전 보스 이론값<br>' +
      '· 1회 택1·가격 미공개 상품은 이 합계에서 제외했어요<br>' +
      '· 레벨·보스 코인은 달성분 · 주간·시즌 미션 코인은 <b>시즌 최대치</b>예요</div>');
    h.push('<div class="c5cw-sumh" style="margin-top:8px">획득 포인트 출처</div>');
    h.push('<div class="c5cw-sumrow"><span class="lbl">레벨 미션</span><b>' + comma(res.level.point) + '</b></div>');
    h.push('<div class="c5cw-sumrow"><span class="lbl">보스 미션</span><b>' + comma(res.boss.point) + '</b></div>');
    h.push('</div>');

    if (res.blocked) {
      /* 위 경고(순서 안내)와 같은 내용 — 예전 한 줄짜리 경고는 그대로 두지 않고
         중간 티어를 건너뛰지 않는 문구로 합쳤다(아래 게이트 목록 줄이 본문) */
    }
    h.push('</div></div>');
    var htmlAll = h.join("");
    /* v207 — innerHTML 로 갈아엎는 동안 포커스된 레벨 입력칸이 제거되면 blur→change 가 그 자리에서 튀어
       재진입 paint + «node to be removed» 오류가 났어요(프리셋 클릭 때 입력칸에 미확정 값이 있으면).
       이때의 change 는 화면 갱신 부산물이라 box.onchange 가 box._cwPainting 을 보고 무시한다. */
    box._cwPainting = true;
    try {
      if (live && box.querySelector && root.document && root.document.createElement) {
      /* v207 — 입력칸 DOM 보존 부분 갱신. 구조가 예상과 다르면 통째로 그린다 */
      var doneLive = false;
      try {
        var tmpLv = root.document.createElement("div");
        tmpLv.innerHTML = htmlAll;
        var oldC5c = box.querySelector(".c5c"), newC5c = tmpLv.querySelector(".c5c");
        var oldSecL = oldC5c ? oldC5c.querySelector(".c5cw-sec") : null;
        var newSecL = newC5c ? newC5c.querySelector(".c5cw-sec") : null;
        var oldWrap = oldSecL ? oldSecL.querySelector(".c5cw-lvwrap") : null;
        var newWrap = newSecL ? newSecL.querySelector(".c5cw-lvwrap") : null;
        var oldResL = oldC5c ? oldC5c.querySelector(".c5cw-res") : null;
        var newResL = newC5c ? newC5c.querySelector(".c5cw-res") : null;
        if (oldC5c && newC5c && oldSecL && newSecL && oldWrap && newWrap && oldResL && newResL) {
          var cL, iL, arrL = [];
          /* ① .c5cw-sec 앞쪽(빠른 설정 버튼·안내) 교체 */
          for (cL = oldC5c.firstChild; cL && cL !== oldSecL; cL = cL.nextSibling) arrL.push(cL);
          for (iL = 0; iL < arrL.length; iL++) oldC5c.removeChild(arrL[iL]);
          arrL = [];
          for (cL = newC5c.firstChild; cL && cL !== newSecL; cL = cL.nextSibling) arrL.push(cL);
          for (iL = 0; iL < arrL.length; iL++) oldC5c.insertBefore(arrL[iL], oldSecL);
          /* ② .c5cw-sec 안의 lvwrap 뒤쪽(경고·빈 레벨 안내·보스 그리드) 교체 — lvwrap 은 그대로 둔다 */
          for (cL = oldSecL.firstChild; cL; ) { var nxL = cL.nextSibling; if (cL !== oldWrap) oldSecL.removeChild(cL); cL = nxL; }
          arrL = [];
          for (cL = newWrap.nextSibling; cL; cL = cL.nextSibling) arrL.push(cL);
          for (iL = 0; iL < arrL.length; iL++) oldSecL.appendChild(arrL[iL]);
          /* ③ 결과 영역(.c5cw-res) 교체 */
          oldC5c.replaceChild(newResL, oldResL);
          doneLive = true;
        }
      } catch (eLive) { doneLive = false; }
      if (!doneLive) box.innerHTML = htmlAll;
      } else {
        box.innerHTML = htmlAll;
      }
    } finally { try { box._cwPainting = false; } catch (eWp) {} }

    if (ob) {
      try {
        var secEl = box.querySelector(".c5cw-sec");
        var tileEl = box.querySelector('.c5cw-btile[data-boss="' + ob.id + '"]');
        var tipEl = box.querySelector(".c5cw-tip");
        if (secEl && tileEl && tipEl && secEl.getBoundingClientRect && tileEl.getBoundingClientRect && tipEl.getBoundingClientRect) {
          var sr = secEl.getBoundingClientRect();
          var tr = tileEl.getBoundingClientRect();
          var tpr = tipEl.getBoundingClientRect();
          var tw = tpr.width || 280, th = tpr.height || 100;
          var cx = (tr.left - sr.left) + tr.width / 2;
          var lx = Math.max(6, Math.min((sr.width || 320) - tw - 6, cx - tw / 2));
          var tyAbove = (tr.top - sr.top) - th - 9;
          var tyBelow = (tr.bottom - sr.top) + 9;
          var placeBelow = (tr.bottom - sr.top) + th + 14 <= (sr.height || 600);
          var placeAbove = !placeBelow && (tyAbove >= 4);
          tipEl.style.left = Math.round(lx) + "px";
          tipEl.style.top = Math.round(placeAbove ? tyAbove : tyBelow) + "px";
          tipEl.classList.add(placeAbove ? "above" : "below");
          var arrX = Math.max(16, Math.min(tw - 16, cx - lx));
          tipEl.style.setProperty("--arr-x", Math.round(arrX) + "px");
        }
      } catch (ePos) {}
    }

    function save() { st.touched = true; st.cwVer = 193; C5._write(C5._KEY_CW, st); }
    /* v207 — 레벨 입력 디바운스 타이머. 확정(change·Enter)이나 다른 조작(프리셋 등) 때 반드시 취소해
       늦게 도착한 타이머가 확정값을 덮어쓰지 않게 한다 */
    var _lvT = null;
    function cancelLvT() { if (_lvT) { try { clearTimeout(_lvT); } catch (eT) {} _lvT = null; } }
    /* 계산기는 독립 시뮬레이터 — 현황판(CH5.score)을 덮어쓰지 않고 계산기 내부만 갱신해요.
       다만 같은 화면의 '지금 계산값'·머리글 문구는 바로 맞추고, 현황판의 코인·점수 카드도
       api.rerender() 로 다시 그린다(코인 값이 옛 값으로 남던 문제 · P0 · 2026-12-17) */
    function afterChange() {
      try {
        var cur = C5.cwResult();
        syncScoreTexts(cur.totalPoint, cur.tier ? cur.tier.name : "", true,
          cwBasisText(C5._cwEffective()));
      } catch (e) {}
      try { if (api && typeof api.rerender === "function") api.rerender(); } catch (eR) {}
      try { if (C5._api && C5._api !== api && typeof C5._api.rerender === "function") C5._api.rerender(); } catch (eR2) {}
    }
    /* v207 — 입력 중(타이핑) 실시간 반영.
       · 중간 값("" · "2" · "28" 등 260 미만, 295 초과, 숫자 아님)은 절대 클램프하거나 입력칸 value 를 덮어쓰지 않는다.
       · 유효한 정수(260~295)일 때만 st.level 을 바꿔 저장하고, <input> DOM 을 보존한 채
         paintCw(..., true) 로 계산 영역(보스 게이트·티어 게이지·총점·헤드라인)만 다시 그린다.
       · api.rerender()(전체 paint)는 부르지 않는다 — 입력칸이 파괴돼 커서·iOS 키보드가 튀었던 원인 */
    function applyLevelLive(raw) {
      raw = String(raw == null ? "" : raw).trim();
      if (!/^\d+$/.test(raw)) return false;
      var n = parseInt(raw, 10);
      if (n < 260 || n > 295) return false;
      if (st.level === n && st.lvManual && !box._cwLvMsg && !box._cwPresetNote) return true;   /* 이미 같은 값 — 다시 그리지 않음 */
      st.level = n;
      st.lvManual = true;
      box._cwLvMsg = "";
      box._cwPresetNote = "";
      save();
      paintCw(api, box, openBossId, true);
      try {
        var curL = C5.cwResult();
        syncScoreTexts(curL.totalPoint, curL.tier ? curL.tier.name : "", true, cwBasisText(C5._cwEffective()));
      } catch (eL) {}
      return true;
    }
    /* 레벨 입력 확정 — change(blur)·Enter 에서 부른다. 범위 밖은 260~295 로 클램프 + 안내(_cwLvMsg) */
    function applyLevel(raw, refocus) {
      cancelLvT();   /* v207 — 대기 중인 입력 타이머가 확정값을 덮어쓰지 않게 */
      raw = String(raw == null ? "" : raw).trim();
      var n = raw === "" ? 0 : int(raw, 0);
      /* 조용히 잘라 버리면 사용자는 왜 숫자가 바뀌었는지 모른다 → 안내를 남긴다 */
      if (raw === "") box._cwLvMsg = "목표 레벨을 비우면 레벨 미션 <b>0점</b>이고 <b>입장 게이트를 계산하지 않아요</b> — Lv.260~295를 넣어 주세요.";
      else if (!isFinite(Number(raw))) box._cwLvMsg = "숫자만 넣을 수 있어요 — 입력값을 <b>Lv." + n + "</b>으로 맞췄어요.";
      /* 하한도 상한과 같게 잘라 준다 — 전에는 295는 295로 잘라 내면서 250은 그대로 두어
         같은 범위 밖 값이 서로 다르게 처리됐다 (P1 · 2026-12-17) */
      else if (n > 0 && n < 260) box._cwLvMsg = "Lv.260 미만은 레벨 미션이 <b>0점</b>이라 계산하지 않아요 — 입력값을 <b>Lv.260</b>으로 맞췄어요.";
      else if (n > 295) box._cwLvMsg = "레벨은 <b>295까지만</b> 계산해요 — 입력값을 Lv.295로 맞췄어요.";
      else box._cwLvMsg = "";
      st.level = clamp(n, 0, 295);
      if (n > 0 && n < 260) st.level = 260;
      st.lvManual = true;   /* v152 — 사용자가 직접 바꾼 목표 레벨 */
      box._cwPresetNote = "";
      save(); paintCw(api, box, openBossId);
      afterChange(api);
      if (refocus) {
        var inp = box.querySelector ? box.querySelector('[data-k="level"]') : null;
        if (inp && inp.focus) { try { inp.focus(); } catch (e1) {} }
      }
    }
    box.onclick = function (e) {
      cancelLvT();   /* v207 — 프리셋·초기화 등 다른 조작 전에 대기 중인 레벨 입력 타이머 취소 */
      var t = e.target.closest ? e.target.closest("[data-a]") : null;
      if (!t) {
        if (openBossId && !(e.target.closest && e.target.closest(".c5cw-tip"))) {
          paintCw(api, box, null);
        }
        return;
      }
      var act = t.getAttribute("data-a");
      if (act === "preset") {
        var pkey = t.getAttribute("data-p");
        var p = CW_PRESETS[pkey];
        if (!p) return;
        var prev = { level: st.level, exp: st.exp, bosses: Object.assign({}, st.bosses), touched: !!st.touched, mission: st.mission, lvManual: !!st.lvManual };
        var had = !!(prev.level || (prev.bosses && Object.keys(prev.bosses).length));
        /* ★ 초기화 = '내 캐릭터 기록(현황판)'으로 되돌리기 (v125 · 2026-12-17)
           · 전에는 버튼 설명은 「현황판 그대로」인데 실제로는 Lv.0 · 보스 0개 → 0점이 되어
             설명과 동작이 달랐어요. 이제 캐릭터 레벨 + 이번 주 격파를 그대로 채우고
             touched=false 로 두어 계산기·'지금 계산값'도 '내 캐릭터 기준'으로 돌아가요. */
        /* ★ 초기화 = 「완전히 비우기」 (v138 · 2026-12-18 트랙2 P0)
           증상(음즈 v137 점검 P0): 초기화를 누르면 «목표 레벨·보스를 비웠어요»가 뜨는데도
             화면에는 Lv.285 · 보스 선택 · 118,400점이 그대로 남았어요.
           원인: ① 초기화가 «내 캐릭터 기록으로 되돌리기»로 저장되고(touched:false),
                 ② _cwEffective 가 touched:false 저장값을 버리고 기본 프리셋(Lv.285·그마·118,400)을
                    되살렸다 — 그래서 닉네임이 없을 때는 비운 값이 화면에 안 나타났어요.
           처치: 초기화는 레벨·보스·점수를 정말로 비우고(0점), touched:true + cleared:true 로 저장해
                 새로고침·탭 이동 뒤에도 «번 상태»가 유지돼요. 현황판(캐릭터 기록)은 안 봐요. */
        if (pkey === "reset") {
          /* ★ v234 — 초기화 = «진짜 0점» (뮤즈 v233 P1-2)
             · v148~v233 은 초기화할 때 현황판 «클리어 보스 입력» 기록을 기본값으로 다시 넣어서,
               문구는 «모두 비움(0점)»인데 실제 총점은 59,700점(클리어 보스 입력 18종 기본값)이었어요.
               새로고침 뒤에도 그대로라 문구와 화면이 서로 달랐어요.
             · 이제 초기화는 목표 레벨·보스 선택·점수를 모두 비워요 — 현황판 «클리어 보스 입력»(캐릭터 기록)은
               그대로 두고 계산기는 읽지 않아요(단방향). cleared:true 로 저장해 새로고침·탭 이동 뒤에도 0점 유지. */
          st = { level: 0, exp: 0, bosses: {}, touched: true, cleared: true, mission: prev.mission, lvManual: true, cwVer: 193 };
          box._cwLvMsg = "";
          box._cwPresetNote = "초기화 — 목표 레벨·보스 선택·점수를 모두 비웠어요 (0점 · 레벨을 넣어 주세요)";
          try { C5._write(C5._KEY_CW, st); } catch (eW) {}
          paintCw(api, box, null);
          if (had) showUndo(box, prev, p.label);   /* 초기화도 되돌리기 한 번 */
          afterChange(api);
          return;
        }
        /* 입장 레벨을 지키는 루트로 적용 — 목표 레벨로 못 들어가는 보스가 있으면 대체한다 */
        var pf = null;
        try { pf = cwPresetFor(pkey); } catch (eP) { pf = null; }
        if (!pf) {
          st = { level: p.level, exp: p.exp || 0, bosses: Object.assign({}, p.bosses), touched: true, mission: prev.mission, lvManual: true, cwVer: 193 };
          box._cwPresetNote = p.note || "";
        } else {
          st = { level: pf.level, exp: pf.exp || 0, bosses: Object.assign({}, pf.bosses), touched: true, mission: prev.mission, lvManual: true, cwVer: 193 };
          box._cwPresetNote = pf.note || "";
        }
        box._cwLvMsg = "";
        save(); paintCw(api, box, null);
        if (had) showUndo(box, prev, p.label);
        afterChange(api);
      } else if (act === "bosstile") {
        var bid = t.getAttribute("data-boss");
        paintCw(api, box, openBossId === bid ? null : bid);
      } else if (act === "closetip") {
        paintCw(api, box, null);
      } else if (act === "mission") {
        st.mission = !!t.checked;
        box._cwPresetNote = "";
        save(); paintCw(api, box, openBossId);
        afterChange(api);
      } else if (act === "bossdiff") {
        var bid2 = t.getAttribute("data-boss");
        var diff2 = t.getAttribute("data-diff");
        if (!bid2) return;
        /* 이미 켜 둔 난이도를 다시 누르면 '미격파'로 되돌리지 않는다(미격파 버튼이 따로 있어요) —
           프리셋 미리보기 상태에서 같은 난이도를 한 번 더 누르면 그 보스가 꺼져 '초기화'된 것처럼 보였다(P0) */
        st.bosses[bid2] = diff2 || null;
        box._cwPresetNote = "";
        save();
        /* v214 — 난이도(미격파 포함)를 고르면 값 저장 뒤 툴팁을 바로 닫아요 */
        paintCw(api, box, null);
        afterChange(api);
      }
    };
    box.onchange = function (e) {
      /* v207 — 화면 갱신 중 제거되는 입력칸의 blur→change(paint 재진입)는 무시 */
      if (box._cwPainting || root._IN_PAINT) return;
      var t = e.target, key = t.getAttribute && t.getAttribute("data-k");
      if (key !== "level") return;
      applyLevel(t.value, false);
    };
    /* 레벨 입력은 blur(change)를 기다리지 않고 타자와 동시에 반영한다 (P1 · 2026-12-17)
       · v207 — 280ms 디바운스 뒤 applyLevelLive 로 '유효한 값(260~295)'만 입력칸 보존 부분 갱신.
         예전에는 applyLevel(v, true) 가 통째로 다시 그려 중간 값 "2"·"28" 이 260으로 클램프되고
         입력칸이 파괴돼 커서·iOS 키보드가 튀었어요(사용자 제보: 286이 안 쳐짐) */
    box.oninput = function (e) {
      var t = e.target;
      if (!t || !t.getAttribute || t.getAttribute("data-k") !== "level") return;
      var v = t.value;
      cancelLvT();
      _lvT = setTimeout(function () { _lvT = null; applyLevelLive(v); }, 280);
    };
    /* 화면을 처음 그릴 때도 '지금 계산값'을 현재 상태로 맞춘다(프리셋 기본값 포함)
       · 머리글 문구: 실제 캐릭터(Lv.260+)가 있으면 '내 캐릭터 기준', 없어서 목표 프리셋을
         보여 주는 중이면 '목표 프리셋 기준' — 둘을 섮어 쓰지 않는다 */
    try {
      var subTxt = cwBasisText(st);
      syncScoreTexts(res.totalPoint, res.tier ? res.tier.name : "", !!st.touched, subTxt);
    } catch (eS) {}
  }

  /* ── 6-4. 심볼 · 환산 (마운트 자리가 있으면 붙어요) ───────────────────── */
  function paintSymbol(api, box) {
    var regions = SYMBOL_REGIONS;
    var st = { region: regions[0].key, from: 1, to: 20 };
    function render(r) {
      var res = symbolsCalc({ region: r.region, from: r.from, to: r.to });
      var h = ['<div class="c5c">'];
      h.push('<div class="c5c-row"><span class="c5c-f">지역 ' + (root.C5DD ? root.C5DD.html({ attrs: 'data-k="sregion"', value: r.region, options: regions.map(function (g) { return [g.key, g.key]; }), aria: "지역" }) : '') + '</span>');
      h.push('<label class="c5c-f">현재 <input type="number" data-k="sfrom" min="1" max="20" value="' + r.from + '"></label>');
      h.push('<label class="c5c-f">목표 <input type="number" data-k="sto" min="1" max="20" value="' + r.to + '"></label></div>');
      h.push('<div class="c5c-out"><div class="big">' + comma(res.growth) + '개 필요</div>');
      h.push('<div class="sub">' + res.region + ' ' + res.from + ' → ' + res.to + '레벨 · ' + money(res.meso) + ' 메소</div>');
      h.push('<div class="c5c-grid"><div class="c5c-kv"><span>하루 획득</span><b>' + res.daily + (res.weekly ? ' +주' + res.weekly : '') + '</b></div>');
      h.push('<div class="c5c-kv"><span>예상 일수</span><b>' + res.days + '일</b></div>');
      h.push('<div class="c5c-kv"><span>주스탯</span><b>+' + comma(res.mainStat) + '</b></div></div></div>');
      h.push('<div class="c5c-note">· 성장치: 아케인 n²+11 · 어센틱/그랜드 9n²+20n<br>' +
        '· 비용: 2026-09-17 인하 반영 · 아케인은 주간 240개 + 아티팩트 포함</div></div>');
      box.innerHTML = h.join("");
    }
    render(st);
    box.onchange = function (e) {
      var t = e.target, key = t.getAttribute && t.getAttribute("data-k");
      if (!key) return;
      if (key === "sregion") { st.region = t.value; var g = symbolRegion(t.value); st.to = symbolMaxLevel(g.type); }
      else if (key === "sfrom") st.from = clamp(int(t.value, 1) || 1, 1, 20);
      else if (key === "sto") st.to = clamp(int(t.value, 1) || 1, 1, 20);
      else return;
      render(st);
    };
  }
  function paintConvert(api, box) {
    var st = { mainStat: 0, subStat: 0, attack: 0, damage: 0, finalDamage: 0, statAtk: 0, cls: "" };
    function render() {
      var r = convertEstimate(st);
      var h = ['<div class="c5c">'];
      h.push('<div class="c5c-row">');
      h.push('<label class="c5c-f">주스탯 <input type="number" data-k="cmain" value="' + (st.mainStat || '') + '"></label>');
      h.push('<label class="c5c-f">부스탯 <input type="number" data-k="csub" value="' + (st.subStat || '') + '"></label>');
      h.push('<label class="c5c-f">공격력 <input type="number" data-k="catk" value="' + (st.attack || '') + '"></label>');
      h.push('</div><div class="c5c-row">');
      h.push('<label class="c5c-f">데미지% <input type="number" data-k="cdmg" value="' + (st.damage || '') + '"></label>');
      h.push('<label class="c5c-f">최종뎀% <input type="number" data-k="cfd" value="' + (st.finalDamage || '') + '"></label>');
      h.push('<label class="c5c-f">스탯공격력 <input type="number" data-k="csa" value="' + (st.statAtk || '') + '" placeholder="스탯창 값"></label>');
      h.push('</div>');
      h.push('<div class="c5c-row"><span class="c5c-f">직업 ' + (root.C5DD ? root.C5DD.html({ attrs: 'data-k="ccls"', value: st.cls, options: [["", "선택"]].concat(Object.keys(CLASS_COEF).map(function (k) { return [k, k]; })), aria: "직업", list: true }) : '') + '</span></div>');
      h.push('<div class="c5c-out"><div class="big">환산 ' + comma(r.conv) + '</div>');
      h.push('<div class="sub">' + esc(r.note) + '</div>');
      h.push('<div class="c5c-grid">');
      h.push('<div class="c5c-kv"><span>스탯공격력</span><b>' + comma(r.statAtk) + '</b></div>');
      h.push('<div class="c5c-kv"><span>전투력(참고)</span><b>' + money(r.cp) + '</b></div>');
      h.push('<div class="c5c-kv"><span>DPS(참고)</span><b>' + money(r.dps) + '</b></div>');
      h.push('</div></div>');
      h.push('<div class="c5c-note">· 스탯공격력: 스탯창 <b>최대 스탯공격력</b>을 넣으면 오차 감소<br>' +
        '· 없으면 (4×주스탯+부스탯)/100×공격력×1.3×(1+데미지)×(1+최종뎀) 근사<br>' +
        '· 직업 계수는 렌 기준 비율 — ±10% 이상 차이 가능</div></div>');
      box.innerHTML = h.join("");
    }
    render();
    box.onchange = function (e) {
      var t = e.target, key = t.getAttribute && t.getAttribute("data-k");
      if (!key) return;
      var map = { cmain: "mainStat", csub: "subStat", catk: "attack", cdmg: "damage", cfd: "finalDamage", csa: "statAtk" };
      if (map[key]) st[map[key]] = num(t.value, 0);
      else if (key === "ccls") st.cls = t.value;
      else return;
      render();
    };
  }

  /* ═══════════════════════════════════════════════════════════════════════
   * 6-6. 기준일 시세 & 스펙업 효율·템 추천 (아이템프라이스 itemprice.kr)
   *   · 「🔄 현재 시세 불러오기」 버튼을 눌렀을 때만 /api/price 를 호출한다(자동 호출 없음).
   *   · 버튼을 누르기 전에는 안내 문구만 보여준다 — 불필요한 트래픽 없음.
   *   · 서버 응답(functions/api/price.js · app.py /api/price):
   *       { ok, source:"itemprice.kr", fetchedAt, date, items:[{name,price,unit,diff,server,...}] }
   *       실패(ok:false)면 error + fallback(고정 참고 시세) + fallbackNote.
   *   · 결과 화면: ① 현재 시세표(그룹별) ② 보유 메소·목표별 구매 후보·예산 플랜
   *                ③ C5_SPEC(환산) 연동 스타포스·헥사 코어 효율 순 추천
   * ─────────────────────────────────────────────────────────────────────── */
  var PRICE_KEY = "c5c_price_v1";
  var PRICE_GROUP_ORDER = ["칠흑", "여명", "시드링", "에테르넬", "조각·재화", "기타"];
  var PRICE_GROUP_LABEL = {
    "칠흑": "칠흑의 보스 세트", "여명": "여명 장신구", "시드링": "시드링",
    "에테르넬": "에테르넬 (부위 × 직업)", "조각·재화": "조각 · 강화 재화",
    "기타": "기타 (아케인·앱솔·카루타·광휘 · 소비)"
  };
  var PRICE_ET_SLOT = ["모자", "상의", "하의", "견장", "장갑", "신발", "망토"];
  var PRICE_ET_JOB = ["전사", "마법사", "궁수", "도적", "해적"];
  /* 시세표(노작)에 아예 없는 것만 적는다 — 여명·칠흑은 노작 시세가 있어 위 추천에 나온다 (39차)
     · 레전드리 보조무기는 추천 1순위에 '시세표 밖' 줄로 항상 세운다 → 여기서는 뺄다(중복) */
  var PRICE_MISSING = {
    emerald: [],
    diamond: ["18성 아케인 장갑(노작+직작으로 잡음)"],
    master: ["18성 아케인 장갑(선택)"],
    gm281: [],
    gm285: [],
    challenger: ["22성 아케인/에테르넬 완작(시세표 에테르넬은 노작 기준)", "제네시스 무기 22성 (직작·교불)"]
  };

  /* 이 탭이 살아 있는 동안만 유지하는 시세 상태 — 페이지가 다시 그려져도 이미 불러온 값은 보여준다 */
  var PRICE = { budget: null, data: null, loading: false, progress: 0, stage: "", error: "", loadedAt: 0, reveal: 10 };   /* reveal = 지금 보이는 추천 개수(10 → 20 → 30) */

  function priceGoalProfile() {
    try {
      if (root.C5_GOAL && typeof root.C5_GOAL.profile === "function") {
        var g = root.C5_GOAL.profile();
        if (g && g.key) return g;
      }
    } catch (e) {}
    try {
      var CH = root.CH5;
      if (CH && typeof CH.prefs === "function") {
        var pf = CH.prefs() || {};
        if (pf.goal) return { key: String(pf.goal), label: String(pf.goal), hint: "" };
      }
    } catch (e2) {}
    return null;
  }

  function fmtEokNum(n) {
    n = num(n, 0);
    /* 1억 미만은 '만' 단위, 1억 이상은 소수 두 자리까지(끝의 0은 뺌) — 표기 통일 (2026-12-17) */
    if (n > 0 && n < 1) return comma(Math.round(n * 10000)) + "만";
    var r = Math.round(n * 100) / 100;
    return (r === Math.floor(r) ? comma(r) : String(r)) + "억";
  }
  function priceScaleOf(meso) {
    /* 메소 → 표시 단위(1,000만 미만은 만 · 그 이상은 억) */
    meso = Math.max(0, num(meso, 0));
    if (meso < 10000000) return { unit: "만", val: Math.round(meso / 10000) };
    return { unit: "억", val: Math.round(meso / 1e6) / 100 };
  }
  function priceDisplayOf(it) {
    if (it && it.display) return String(it.display);
    var p = num(it && it.price, 0), u = String((it && it.unit) || "억");
    if (!p && it && it.meso != null) { var s = priceScaleOf(it.meso); p = s.val; u = s.unit; }
    return fmtEokNum(u === "만" ? p / 10000 : p);
  }
  function priceDiffClass(it) {
    var d = it && it.dir ? it.dir : (num(it && it.diff, 0) > 0 ? "up" : (num(it && it.diff, 0) < 0 ? "down" : "flat"));
    return d === "up" ? "c5p-up" : (d === "down" ? "c5p-down" : "c5p-flat");
  }

  /* ═══════════════════════════════════════════════════════════════════════
   * 시드링 한 줄 · 한 값 (v130 · 2026-12-17 뮤즈 v129 점검보고 트랙2 P0)
   *   증상: 같은 링이 두 집계로 들어오면 시세표에는 두 줄(«리스트레인트 링 Lv.4» 53억 ·
   *         «리스트레인트 링» 50억)이 뜨는데, 추천·억당 효율은 이름으로 중복을 지워 한 값만 써서
   *         같은 화면에서 같은 링의 가격이 서로 달라 보였어요.
   *   원인: 시세 자료에 시드링이 두 경로로 들어온다 — ① 시세 티커의 «Lv.4 평균»(이름에 Lv.4 가 붙어요)
   *         ② 링 검색의 «Lv.4 매물 중앙값»(이름에 Lv.4 가 없어요). 둘은 같은 링인데 값이 다러요.
   *   처방: 목록을 화면에 넘기기 전에 링 하나를 한 줄로 합치고, 어느 집계인지 이름표(basis)를 남겨요.
   *         합쳐서 버린 값은 숨기지 않고 title 에 «합친 다른 집계»로 적는다 — 지어내지 않아요.
   * ═══════════════════════════════════════════════════════════════════════ */
  function seedRingKey(nm) {
    var s = String(nm || "");
    if (/리스트레인트/.test(s)) return "리스트레인트 링";
    if (/컨티뉴어스/.test(s)) return "컨티뉴어스 링";
    return "";
  }
  /* 어느 집계인가 — 이름에 «Lv.4» 가 붙은 줄은 시세 티커의 Lv.4 평균, 아니면 링 검색의 Lv.4 중앙값 */
  function seedRingBasis(it) {
    var nm = String((it && it.name) || "");
    return /Lv\.?\s*4/.test(nm) ? "Lv.4 실거래 평균" : "Lv.4 매물 중앙값";
  }
  /* 고르는 순서 — ① 기준일이 더 최근 ② 이름에 Lv.4 를 밝힌 줄 ③ 값이 큰 쪽(낮게 잡지 않아요) */
  function seedRingRank(it) {
    var day = String((it && it.day) || "").replace(/[^0-9]/g, "");
    return num(Number(day), 0) * 100 + (/Lv\.?\s*4/.test(String((it && it.name) || "")) ? 10 : 0)
      + Math.min(9, Math.round(num(it && it.meso, 0) / 1e9));
  }
  function seedRingTag(it, others) {
    var o = {}, k;
    for (k in it) if (Object.prototype.hasOwnProperty.call(it, k)) o[k] = it[k];
    o.seedRing = 1;
    o.basis = seedRingBasis(it);
    var alts = [], i, mine = o.basis + " " + priceDisplayOf(it);
    for (i = 0; i < (others || []).length; i++) {
      var t = seedRingBasis(others[i]) + " " + priceDisplayOf(others[i]);
      if (t === mine) continue;                 /* 같은 집계·같은 값이면 굳이 적지 않는다 */
      alts.push(t);
    }
    if (alts.length) o.altText = alts.join(" · ");
    return o;
  }
  /* 같은 링을 한 줄로 — 시세표·추천·억당 효율이 모두 이 목록 하나를 본다 */
  function priceDedupeRings(items) {
    var list = (items || []), groups = {}, order = [], i, k;
    for (i = 0; i < list.length; i++) {
      k = seedRingKey(list[i] && list[i].name);
      if (!k) { order.push({ at: i }); continue; }
      if (!groups[k]) { groups[k] = []; order.push({ ring: k }); }
      groups[k].push(i);
    }
    var out = [], used = {};
    for (i = 0; i < order.length; i++) {
      if (order[i].at != null) { out.push(list[order[i].at]); continue; }
      var key = order[i].ring;
      if (used[key]) continue;
      used[key] = 1;
      var idxs = groups[key], best = idxs[0], j;
      for (j = 1; j < idxs.length; j++) if (seedRingRank(list[idxs[j]]) > seedRingRank(list[best])) best = idxs[j];
      var others = [];
      for (j = 0; j < idxs.length; j++) if (idxs[j] !== best) others.push(list[idxs[j]]);
      out.push(seedRingTag(list[best], others));
    }
    return out;
  }
  /* 화면이 쓰는 아이템 목록 한 곳 — 시세표·추천·억당 효율이 같은 배열을 본다(v130) */
  function priceItemsOf(d) {
    var raw = (d && d.items && d.items.length) ? d.items : ((d && d.fallback) ? d.fallback : []);
    return priceDedupeRings(raw || []);
  }
  /* 시드링 값 한 줄 요약 — «추천» 쪽 안내가 «시세표» 와 같은 숫자를 쓰게 하는 단일 출처 */
  function priceRingSummary(items) {
    var rows = [], i, it;
    for (i = 0; i < (items || []).length; i++) {
      it = items[i] || {};
      if (!seedRingKey(it.name)) continue;
      rows.push(String(it.name || "") + " " + priceDisplayOf(it) + "(" + (it.basis || seedRingBasis(it)) + ")");
    }
    return rows.join(" · ");
  }
  function priceDiffText(it) {
    if (it && it.diffText) return String(it.diffText);
    if (!it || it.diff == null) return "-";
    var u = String(it.unit || "억");
    var d = num(it.diff, 0);
    if (d === 0) return "-";
    var av = Math.abs(d);
    var eok = (u === "만") ? av / 10000 : av;
    return (d > 0 ? "▲" : "▼") + fmtEokNum(eok);
  }
  function priceKstHHMM(ms) {
    var d = new Date((ms || (new Date()).getTime()) + 9 * 3600 * 1000);
    var h = d.getUTCHours(), m = d.getUTCMinutes();
    return (h < 10 ? "0" : "") + h + ":" + (m < 10 ? "0" : "") + m;
  }
  /* 기준일이 오늘에서 며칠 전인지 — '실시간' 오표기를 막기 위해 쓴다 */
  function priceAgeDays(dateStr) {
    var d = parseDate(dateStr);
    if (!d) return null;
    var t = todayLocal();
    return Math.max(0, Math.round((t.getTime() - d.getTime()) / 86400000));
  }

  /* v172 — 에테르넬 부위는 **이름**으로 먼저 분류해요(아이템프라이스 item_slot 이 «아처후드»를 모자로,
     «어깨장식»을 앱 표의 «견장»과 다른 이름으로 주기 때문).
     · 에테르넬 아처후드 = 궁수 **상의** (아처햇 = 궁수 모자) — 사용자 정정 2026-12-21
     · 이름으로 못 가르면 API slot 으로 폴백(어깨장식 → 견장) */
  function priceEternalSlot(it) {
    var n = String((it && it.name) || "");
    if (/헬름|햇|반다나|모자/.test(n)) return "모자";
    if (/아머|로브|후드|셔츠|코트|상의/.test(n)) return "상의";
    if (/팬츠|하의/.test(n)) return "하의";
    if (/숄더|견장|어깨/.test(n)) return "견장";
    if (/글러브|장갑/.test(n)) return "장갑";
    if (/슈즈|신발/.test(n)) return "신발";
    if (/케이프|망토/.test(n)) return "망토";
    var sl = (it && it.slot) ? String(it.slot) : "";
    if (sl === "어깨장식") return "견장";
    return sl;
  }
  function priceEternalJob(it) {
    if (it && it.job) return String(it.job);
    var n = String((it && it.name) || "");
    if (/나이트|전사/.test(n)) return "전사";
    if (/메이지|마법사/.test(n)) return "마법사";
    if (/아처|궁수/.test(n)) return "궁수";
    if (/시프|도적/.test(n)) return "도적";
    if (/파이렛|해적/.test(n)) return "해적";
    var m = /\(([^)]+)\)\s*$/.exec(n);
    return m ? m[1] : "";
  }

  /* 목표 티어별 아이템 역할 — c5_goal.js 의 buy/temp/skip 기준을 시세표 아이템 이름에 매핑 */
  function priceRole(name, g) {
    var chal = g === "challenger";
    var gm = g === "gm281" || g === "gm285";
    if (name === "솔 에르다 조각") return { role: "mat", label: "헥사 코어 재화" };
    if (String(name).indexOf("에테르넬") === 0) {
      return chal ? { role: "buy", label: "에테르넬" } : { role: "skip", label: "목표 밖" };
    }
    if (name === "마력이 깃든 안대") {
      /* 마깃안 = 칠흑 눈 — 그마(281·285)부턴 목표 안, 스펙은 18성 유니크(22성 완작은 챌린저부터)
         (c5_goal 의 buy/slots 와 같은 기준으로 맞춘다 · P0 · 2026-12-17) */
      if (chal) return { role: "buy", label: "칠흑 눈(18~22성 완작)" };
      return gm ? { role: "buy", label: "칠흑 눈(18성 유닉)" } : { role: "skip", label: "목표 밖" };
    }
    if (name === "거대한 공포") {
      if (chal) return { role: "buy", label: "칠흑" };
      return gm ? { role: "opt", label: "칠흑(선택)" } : { role: "skip", label: "목표 밖" };
    }
    if (name === "루즈 컨트롤 머신 마크" || name === "커맨더 포스 이어링" || name === "몽환의 벨트" ||
        name === "고통의 근원" || name === "창세의 뱃지" || name === "마도서" ||
        name === "컴플리트 언더컨트롤" || name === "블랙 하트" || name === "미트라의 분노") {
      return chal ? { role: "buy", label: "칠흑·엠블렘" } : { role: "skip", label: "목표 밖" };
    }
    if (/리스트레인트|컨티뉴어스/.test(name)) {
      /* ★ 시드링은 실버(1만점) 티어 보상 '특수반지 Lv.4 선택권'으로 무료어요.
         구매 필수로 추천하면 22억대 이중 지출이 된다 (P0 · 2026-12-17) → 목록에서 빼고 안내만 */
      return { role: "free", label: "무료 선택권(Lv.4)" };
    }
    /* 여명 4부위 — 목표 티어에 따라 구매/교체 대상으로 나뉜다 (39차)
       · 목표표(c5_goal)는 '노작 매수 → 17성·잠재 직작' 한 갈래만 쓴다 → 라벨도 같은 말로 */
    if (/트왈마|트와일라이트 마크|에스텔라 이어링|가디언 엔젤 링|데이브레이크 펜던트/.test(name)) {
      if (g === "emerald") return { role: "skip", label: "목표 밖" };
      if (chal) return { role: "temp", label: "여명 (루컨마·커포링으로 교체)" };
      return { role: "buy", label: "여명 4부위(노작→직작)" };
    }
    if (name === "파풀라투스 마크") {
      if (g === "diamond" || g === "master") return { role: "temp", label: "이벤트 직작(임시)" };
      if (gm) return { role: "out", label: "마깃안으로 교체 예정" };
      if (chal) return { role: "out", label: "교체 대상" };
      return { role: "skip", label: "목표 밖" };
    }
    if (name === "도미네이터") {
      return g === "emerald" ? { role: "temp", label: "임시(15성 유니크)" } : { role: "skip", label: "목표 밖" };
    }
    if (name === "블랙빈 마크") return { role: "ref", label: "여명 장신구(참고)" };
    return { role: "ref", label: "참고" };
  }

  /* 목표 안에서의 우선순위 — 보조무기(시세표 밖) → 여명 4부위 → 힐데 드랍 확인 후 마깃안
     → 시드링(무료) → 에테르넬 (2026-12-17 사용자 지시: 마깃안은 여명 뒤, 힐데 드랍 확인 후) */
  function pricePriority(name, role) {
    if (role === "buy") {
      if (/트왈마|트와일라이트 마크|에스텔라 이어링|가디언 엔젤 링|데이브레이크 펜던트/.test(name)) return 1;
      if (name === "마력이 깃든 안대") return 2;
      if (/리스트레인트|컨티뉴어스/.test(name)) return 3;
      if (String(name).indexOf("에테르넬") === 0) return 4;
      return 2;
    }
    if (role === "opt") return 5;
    if (role === "temp") return 6;
    return 9;
  }
  /* 구매 순서 번호 → 정렬용 값 — '2-1' 같은 갈래 번호까지 순서대로 (없으면 맨 뒤) */
  function buyStepRank(step) {
    if (step == null || step === "" || step === 0 || step === "0") return 9999;
    var s = String(step), m = /^(\d+)(?:-(\d+))?$/.exec(s);
    if (!m) return 9999;
    return int(m[1], 0) * 100 + (m[2] ? int(m[2], 0) : 0);
  }

  /* 보유 메소·목표별 구매 후보와 예산 담기 — 순수 계산(테스트용 C5_CALC.price.buildAdvice) */
  function buildPriceAdvice(opt) {
    opt = opt || {};
    var budget = Math.max(0, num(opt.budgetEok, 0));
    var items = opt.items || [];
    var g = String(opt.goalKey || "");
    var cands = [], i;
    for (i = 0; i < items.length; i++) {
      var it = items[i] || {};
      var grp = String(it.group || "");
      if (grp === "기타" || grp === "조각·재화") continue;
      var r = priceRole(String(it.name || ""), g);
      if (r.role !== "buy" && r.role !== "opt" && r.role !== "temp") continue;
      var eok = num(it.meso, 0) / 1e8;
      cands.push({
        item: it, role: r.role, label: r.label, eok: eok, pri: pricePriority(it.name, r.role),
        afford: budget > 0 ? (eok <= budget + 1e-9) : null
      });
    }
    var roleRank = { buy: 1, opt: 2, temp: 3 };
    cands.sort(function (a, b) {
      if (a.pri !== b.pri) return a.pri - b.pri;
      var d = (roleRank[a.role] || 9) - (roleRank[b.role] || 9);
      return d !== 0 ? d : (a.eok - b.eok);
    });

    var picks = [], spent = 0;
    if (budget > 0) {
      for (i = 0; i < cands.length; i++) {
        if (spent + cands[i].eok <= budget + 1e-9) { picks.push(cands[i]); spent += cands[i].eok; }
      }
    }
    var affordable = [];
    if (budget > 0) {
      for (i = 0; i < items.length; i++) {
        var x = items[i] || {};
        if (String(x.group || "") === "기타" || x.name === "솔 에르다 조각") continue;
        if (num(x.meso, 0) / 1e8 <= budget + 1e-9) affordable.push(x);
      }
      affordable.sort(function (a, b) { return num(b.meso, 0) - num(a.meso, 0); });
      if (affordable.length > 8) affordable = affordable.slice(0, 8);
    }
    return {
      budget: budget, goalKey: g, cands: cands, picks: picks,
      spent: spent, left: Math.max(0, budget - spent), affordable: affordable,
      missing: PRICE_MISSING[g] || []
    };
  }

  /* C5_SPEC(환산) 연동 — 스타포스 다음 1성 · 헥사 코어 다음 1레벨 효율 */
  function buildPriceSpec(items) {
    var S = root.C5_SPEC;
    if (!S || typeof S.ready !== "function" || !S.ready()) return { ready: false };
    var sp = null;
    try { sp = S.spec(); } catch (e) { sp = null; }
    if (!sp) return { ready: false };
    var gear = [], hexa = [];
    try { gear = S.gearPlan ? (S.gearPlan(12) || []) : []; } catch (e) { gear = []; }
    try { hexa = S.hexaPlan ? (S.hexaPlan(12) || []) : []; } catch (e2) { hexa = []; }
    var solMeso = 0, i;
    for (i = 0; i < (items || []).length; i++) {
      if (items[i] && items[i].name === "솔 에르다 조각") { solMeso = num(items[i].meso, 0); break; }
    }

    var gl = [];
    for (i = 0; i < gear.length; i++) {
      var gg = gear[i] || {};
      var cost = num(gg.cost, 0), gain = num(gg.gain, 0);
      if (cost <= 0 || gain <= 0) continue;
      var eok = cost / 1e8;
      gl.push({
        kind: "star", name: String(gg.name || gg.slot || "장비"), slot: String(gg.slot || ""),
        from: num(gg.star, 0), to: num(gg.to, 0), cost: cost, costEok: eok,
        gain: gain, eff: gain / eok, booms: num(gg.booms, 0)
      });
    }
    gl.sort(function (a, b) { return b.eff - a.eff; });

    var hl = [];
    for (i = 0; i < hexa.length; i++) {
      var hh = hexa[i] || {};
      if (String(hh.kind || "") === "nospec") continue;
      var piece = num(hh.piece, 0), hgain = num(hh.gain, 0);
      if (piece <= 0) continue;
      var hcost = piece * solMeso;
      var heok = hcost / 1e8;
      hl.push({
        kind: "hexa", name: String(hh.name || "코어"), type: String(hh.type || ""),
        from: num(hh.lv, 0), to: num(hh.to, num(hh.lv, 0) + 1),
        piece: piece, sole: num(hh.sole, 0), gain: hgain,
        cost: hcost, costEok: heok, eff: heok > 0 ? hgain / heok : null
      });
    }
    hl.sort(function (a, b) {
      var ea = a.eff == null ? -1 : a.eff, eb = b.eff == null ? -1 : b.eff;
      if (eb !== ea) return eb - ea;
      return (b.gain || 0) - (a.gain || 0);
    });

    return {
      ready: true, conv: num(sp.conv, 0), hexa: num(sp.hexa, 0), cls: String(sp.cls || ""),
      gear: gl, hexaList: hl, solMeso: solMeso
    };
  }

  /* 시세표 검색 별칭 — 커뮤니티에서 부르는 짧은 이름으로도 찾게 (P1 · 2026-12-17)
     · 예: 마깃안 → 마력이 깃든 안대 · 가엔링 → 가디언 엔젤 링 / 여명의 가디언 엔젤 링 */
  var PRICE_ALIAS = {
    "마력이 깃든 안대": "마깃안 안대",
    "가디언 엔젤 링": "가엔링 가엔 여명",
    "여명의 가디언 엔젤 링": "여명 가엔링",
    "트와일라이트 마크": "트왈마 여명",
    "에스텔라 이어링": "에스텔라 여명",
    "데이브레이크 펜던트": "데브펜 여명",
    "루즈 컨트롤 머신 마크": "루컨마 루컨",
    "커맨더 포스 이어링": "커포링 커포",
    "몽환의 벨트": "몽벨",
    "고통의 근원": "고근",
    "거대한 공포": "거공",
    "근원의 속삭임": "근속",
    "불멸의 유산": "불유",
    "죽음의 맹세": "죽맹",
    "황홀한 악몽": "황악",
    "굶주리는 핏빛 원혼": "빛혼",
    "오만의 원죄": "오원",
    "리스트레인트": "리레",
    "컨티뉴어스": "컨티",
    "파풀라투스 마크": "파풀마",
    "미트라의 분노": "미트라",
    "도미네이터": "도미",
    "블랙빈 마크": "블빈마 블랙빈",
    "창세의 뱃지": "창뱃",
    "컴플리트 언더컨트롤": "컴언컨 언컨",
    "블랙 하트": "블하",
    "저주받은 녹의 마도서": "마도서 녹마",
    "저주받은 적의 마도서": "마도서 적마",
    "저주받은 청의 마도서": "마도서 청마",
    "저주받은 황의 마도서": "마도서 황마",
    "에테르넬": "에테",
    "아케인셰이드": "아케인 아케",
    "앱솔랩스": "앱솔",
    "칠흑": "칠흑",
    "여명": "여명",
    "광휘": "광휘",
    "시드링": "시드링 링 리레 컨티"
  };
  /* 묶음 이름 통칭 — 그룹 라벨이 아이템 이름에 없어도 그 이름으로 검색된다 (v128 · 2026-12-17)
     증상: 시세표에서 「시드링」을 검색하면 0건 — 그 묶음의 아이템 이름이 '리스트레인트 링'·'컨티뉴어스 링'이라
           이름·별칭 어느 쪽에도 '시드링' 이 없었어요.
     처방: 행의 검색 텍스트에 그 아이템이 속한 **묶음 이름과 통칭**을 같이 넣어요. */
  var PRICE_GROUP_ALIAS = {
    "시드링": "시드링 링 리레 컨티 웨폰퍼프 리스크테이커",
    "칠흑": "칠흑",
    "여명": "여명",
    "에테르넬": "에테르넬 에테",
    "조각·재화": "조각 재화 강화"
  };
  /* 검색용 텍스트 — 이름 + 별칭 + 묶음 이름. 공백을 빼고 비교한다(행 쪽도 같이 정리해서 비교) */
  function priceSearchText(name, group) {
    var s = String(name || "").toLowerCase();
    var out = [s];
    var g = String(group || "").trim().toLowerCase();
    if (g) {
      out.push(g);
      if (Object.prototype.hasOwnProperty.call(PRICE_GROUP_ALIAS, g)) out.push(PRICE_GROUP_ALIAS[g]);
    }
    for (var k in PRICE_ALIAS) {
      if (!Object.prototype.hasOwnProperty.call(PRICE_ALIAS, k)) continue;
      if (s.indexOf(String(k).toLowerCase()) >= 0) out.push(String(PRICE_ALIAS[k]).toLowerCase());
    }
    return out.join(" ").replace(/\s+/g, " ");
  }
  /* 검색어 → 행 일치 판정 (v134 · 2026-12-17 트랙2)
     증상(뮤즈 v133 점검): 「블랙 보조무기 상자 노작」을 검색하면 0건.
       핸들러가 «공백을 지운 검색어 전체»(블랙보조무기상자노작)를 행 텍스트에서 찾았는데,
       그렇게 붙어 있는 문자열이 어디에도 없었다(별칭은 «블랙보조»·«블랙 보조무기상자»·«블랙보조노작» 으로 나뉘어 있어요).
     처방: ① 공백을 지운 전체 문구가 있으면 맞음(지금까지 동작 그대로)
           ② 아니면 «띄어 쓴 단어가 전부» 들어 있으면 맞음(AND) — 단어 순서는 상관없다
           ③ 한 단어 검색은 예전과 같은 부분 일치(동작 변화 없음) */
  function priceSearchHit(nmRaw, queryRaw) {
    var nm = String(nmRaw || "").toLowerCase().replace(/\s+/g, "");
    var q = String(queryRaw || "").trim().toLowerCase();
    if (!q) return true;
    var toks = q.split(/\s+/), i, joined = "";
    for (i = 0; i < toks.length; i++) joined += toks[i];
    if (!joined) return true;
    if (nm.indexOf(joined) >= 0) return true;
    if (toks.length < 2) return false;
    for (i = 0; i < toks.length; i++) if (toks[i] && nm.indexOf(toks[i]) < 0) return false;
    return true;
  }
  /* 시세표 밖 안내줄 — 경매장에 매물이 없어 시세표에 없는 '앱이 권하는 아이템'
     · 전에는 "블랙 보조"를 검색하면 0건에 '별칭으로 다시 찾아 보세요'만 떴다(앱이 직접 권하는 템인데).
     · 이제 검색했을 때만 나타나는 줄로 "시세표 밖(교환 불가) — 레전 보조는 따로 구매·직작"을 보여 줘요.
     · 가격을 지어내지 않는다: 가격칸은 '시세표 밖'. */
  var PRICE_OFFTABLE = [
    { name: "블랙 보조무기 상자", alias: "블랙보조 블랙 보조무기상자 보조무기 서브웨폰 블랙보조노작 노작 블랙보조상자 블랙보조무기상자노작 블랙 보조무기 상자 노작",
      detail: "노작 · 교환 불가(챌린저스 생성 보상)",
      note: "옥션 매물이 없어 시세표에 없어요 — 레전드리·유니크 보조는 따로 구매·직작" },
    { name: "제네시스 무기(해방)", alias: "해방무기 제네무기 제네시스",
      detail: "교불 · 해방 후 직작",
      note: "거래 불가라 시세가 없어요 — 직작 기대비용은 스타포스·잠재 기댓값으로만 계산" },
    /* 시세표에 없는 검색어가 0건으로 끝나지 않게 — 어디서 보면 되는지 알려 주는 줄 (v128)
       · 「결정석」은 아이템 시세표가 아니라 보스별 조정가요.
       · 「테라」는 장비가 아니라 육성 이벤트(테라 블링크·하이퍼 버닝)다.
       · v130 (2026-12-17 뮤즈 v129 점검 P0): 안내가 「주간 보스 결정석 수익 계산기에서 확인」이라고 가리켰는데,
         그 계산기는 v98(사용자 지시)에서 이미 빠졌다 → 안내를 따라가도 계산기가 없었어요.
         지금 결정석 숫자가 실제로 있는 자리로 바꿔 적는다:
         ① 현황판 캐릭터 카드 칩 「결정석 N/12」
         ② ③ 보스 탭 「이번 주 스케줄러」 — 결정석 판매 칸 N/12 · 잡은 보스 · 등록 보스
         ③ ③ 보스 탭 「고가 결정석 TOP 6」 — 보스별 1인·최고 난이도 판매가
         「결정석 계산기」 같은 검색어도 이 줄로 오게 별칭을 넣었어요. */
    { name: "보스 결정석 (주간 결정석 판매)", alias: "결정석 보스결정석 주간결정석 주간보스결정석 결정 결정석가격 보스결정 결정석계산기 결정석수익계산기 결정석수익 주간보스결정석수익",
      detail: "아이템 시세 아님 · 보스별 판매가",
      note: "결정석은 아이템 시세표가 아니라 보스별 판매가예요 — <b>③ 보스 탭</b>의 「이번 주 스케줄러」(결정석 판매 칸 N/12 · 잡은 보스 · 등록 보스)와 「<b>고가 결정석 TOP 6</b>」(보스별 1인·최고 난이도 판매가)에서 보세요. 캐릭터 정보 카드의 「결정석 N/12」 칩도 같은 값이에요. <b>결정석 수익 계산기는 앱에서 빠졌어요</b>(2026-12-17 지시) — 계산 대신 위 표에서 보스별 판매가를 보십시오" },
    { name: "테라 블링크 · 하이퍼 버닝 · 스타포스", alias: "테라 테라블링크 테라버닝 하이퍼버닝 하버 버닝 스타포스 강화 육성",
      detail: "이벤트·강화 — 아이템 시세 아님",
      note: "테라·하이퍼 버닝은 육성 이벤트, 스타포스는 강화 기댓값이에요<br>강화 비용은 위 ✨ 추천받기의 샤타포스 후보에서 계산해요" },
    /* v129 (2026-12-17 뮤즈 v128 점검 P1) — 「노작」·「크림슨」이 0건으로 끝나던 문제.
       · 노작: 이 시세표의 모든 가격이 «노작(클린)» 기준이다 — 검색어로도 그 기준을 안내해요.
       · 크림슨: 아이템이 아니라 챌린저스 이벤트(크림슨 메카베리 농장)다. */
    { name: "노작(클린) 시세 기준 — 전체 시세표", alias: "노작 클린 무잠재 잠재없음 미강화 기본장비 베이스",
      detail: "이 표 전체가 노작 기준",
      note: "시세표·에테르넬 표의 가격은 모두 <b>노작(클린)</b> 기준이에요 — 18성·유니크 같은 완작가는 노작가 + 강화·잠재 기댓값으로 계산해요" },
    { name: "크림슨 메카베리 (이벤트 보상)", alias: "크림슨 크림슨메카베리 메카베리 크림슨농장 메카베리농장",
      detail: "이벤트 보상 · 280레벨 이상 · 시세 아님",
      note: "크림슨은 아이템이 아니라 챌린저스 이벤트(농장 입장권)예요<br>수령 12/30 23:59 · 사용 12/31 02:00 · 시세표 대상 아님" }
  ];
  function renderOfftableRowsHtml() {
    var h = ['<div class="c5p-sec c5p-offsec c5p-hide" data-offsec="1" data-nm="' +
      esc(PRICE_OFFTABLE.map(function (x) { return x.name + " " + x.alias; }).join(" ").toLowerCase()) +
      '"><h4>시세표 밖 <span class="c5p-sub">가격 없음 · 검색할 때만 보여요</span></h4>'];
    for (var i = 0; i < PRICE_OFFTABLE.length; i++) {
      var o = PRICE_OFFTABLE[i];
      /* 기본 표에서는 접어 둔다 — 검색어가 이 줄과 맞을 때 핸들러가 c5p-hide 를 푼다(v128) */
      /* v130 — note 는 이 파일 안의 고정 문구(우리 말)라 esc 하지 않아요.
         전에는 esc(o.note) 라 «<b>노작(클린)</b>» 같은 강조가 &lt;b&gt; 로 글자 그대로 보였다 */
      h.push('<div class="c5p-row c5p-offtable c5p-hide" data-offtable="1" data-nm="' +
        esc((o.name + " " + o.alias).toLowerCase()) + '"><span class="nm" title="' + esc(o.name + " · " + o.detail) + '">' +
        esc(o.name) + ' <span class="c5p-sub">' + esc(o.detail) + "</span><br><span class=\"c5p-sub\">" + String(o.note || "") + "</span></span>" +
        '<span class="pr">시세표 밖</span><span class="df"></span></div>');
    }
    h.push("</div>");
    return h.join("");
  }
  function renderPriceRowsHtml(items) {
    var h = [];
    for (var i = 0; i < items.length; i++) {
      var it = items[i] || {};
      var detail = it.detail ? ' <span class="c5p-sub">' + esc(it.detail) + "</span>" : "";
      /* 시드링 — 같은 링을 고른 집계가 무엇인지 이름 옆에 밝힌다(v130) */
      if (it.seedRing) detail += ' <span class="c5p-sub">' + esc(it.basis || seedRingBasis(it)) + "</span>";
      var tip = it.name + (it.category ? " · " + it.category : "")
        + (it.seedRing && it.altText ? " · 합친 다른 집계: " + it.altText : "");
      h.push('<div class="c5p-row" data-nm="' + esc(priceSearchText(it.name, it.group)) + '"><span class="nm" title="' + esc(tip) + '">' +
        esc(it.name) + detail + "</span>" +
        '<span class="pr">' + esc(priceDisplayOf(it)) + "</span>" +
        '<span class="df ' + priceDiffClass(it) + '">' + esc(priceDiffText(it)) + "</span></div>");
    }
    return h.join("");
  }

  function renderEternalTableHtml(items) {
    /* 같은 부위·직업 칸에 두 종이 들어오는 경우가 있다(예: 에테르넬 아처햇 · 아처후드) —
       전에는 map[칸]=it 로 덮어써 한 종이 통째로 사라졌다(150종 → 149종, P1 · 2026-12-17).
       v171 (뮤즈 12-21 P1): «최저 · 외 1» 만 적으면 모바일에서 둘째 종(아처햇) 가격이 안 보여요 —
       종별로 이름·가격을 두 줄로 모두 표시해요. */
    var map = {}, i;
    for (i = 0; i < items.length; i++) {
      var it = items[i] || {};
      var s = priceEternalSlot(it), j = priceEternalJob(it);
      if (s && j) { var key = s + "/" + j; (map[key] = map[key] || []).push(it); }
    }
    var h = ['<div class="c5c-scroll"><table class="c5p-et"><tr><th>부위</th>'];
    for (i = 0; i < PRICE_ET_JOB.length; i++) h.push("<th>" + PRICE_ET_JOB[i] + "</th>");
    h.push("</tr>");
    for (i = 0; i < PRICE_ET_SLOT.length; i++) {
      var slot = PRICE_ET_SLOT[i];
      var rowNames = [slot];
      for (var cc = 0; cc < PRICE_ET_JOB.length; cc++) {
        var ees = map[slot + "/" + PRICE_ET_JOB[cc]] || [];
        for (var ek = 0; ek < ees.length; ek++) if (ees[ek] && ees[ek].name) rowNames.push(priceSearchText(String(ees[ek].name) + " " + PRICE_ET_JOB[cc], "에테르넬"));
      }
      h.push('<tr data-nm="' + esc(rowNames.join(" ").toLowerCase()) + '"><td>' + slot + "</td>");
      for (var c = 0; c < PRICE_ET_JOB.length; c++) {
        var arr = map[slot + "/" + PRICE_ET_JOB[c]];
        if (!arr || !arr.length) { h.push('<td class="c5p-flat" title="매물 없음(결측)">-</td>'); continue; }
        arr.sort(function (a, b) { return num(a.meso, 0) - num(b.meso, 0); });
        var e = arr[0];
        var eok = num(e.meso, 0) / 1e8;
        var arrow = num(e.diffMeso, 0) > 0 ? "▲" : (num(e.diffMeso, 0) < 0 ? "▼" : "");
        var tip = [];
        for (var ak = 0; ak < arr.length; ak++) tip.push(arr[ak].name + " " + priceDisplayOf(arr[ak]) + " " + priceDiffText(arr[ak]));
        if (arr.length > 1) {
          var multi = "";
          for (var mk = 0; mk < arr.length; mk++) {
            var mIt = arr[mk], mok = num(mIt.meso, 0) / 1e8;
            var mArr = num(mIt.diffMeso, 0) > 0 ? "▲" : (num(mIt.diffMeso, 0) < 0 ? "▼" : "");
            var mNm = String(mIt.name || "").replace(/^에테르넬\s*/, "");
            multi += '<div class="c5p-etl ' + priceDiffClass(mIt) + '"><span>' + esc(mNm) + '</span><b>' +
              (Math.round(mok * 100) / 100) + '</b>' + (mArr ? '<span class="c5p-arr">' + mArr + '</span>' : '') + '</div>';
          }
          h.push('<td class="' + priceDiffClass(e) + '" title="' + esc(tip.join(" / ")) + '">' + multi + '</td>');
          continue;
        }
        h.push('<td class="' + priceDiffClass(e) + '" title="' +
          esc(tip.join(" / ")) + '">' + (Math.round(eok * 100) / 100) +
          (arrow ? '<span class="c5p-arr">' + arrow + "</span>" : "") + "</td>");
      }
      h.push("</tr>");
    }
    h.push("</table></div>");
    var anyMulti = false;
    for (var mk2 in map) if (Object.prototype.hasOwnProperty.call(map, mk2) && map[mk2] && map[mk2].length > 1) { anyMulti = true; break; }
    h.push('<div class="c5c-note">에테르넬 단위: 억 · 메이플증권 표와 같은 부위×직업 최저가(노작/클린 기준) · ▲▼는 직전 기록 대비' +
      (anyMulti ? ' · 같은 칸에 여러 종이 있으면 종별로 이름·가격을 함께 표시해요' : '') + '.<br>' +
      '· <b>-</b> = 그 부위·직업 <b>매물 없음(결측)</b> — 0억이 아니라 시세가 비어 있다는 뜻 · 조건(가위 30% 이하·잠재 2줄)을 못 맞춘 매물도 빠져요.</div>');
    return h.join("");
  }

  /* 시세표 그룹 — 서버가 주는 분류가 여섯 묶음 밖(아케인셰이드·앱솔·카루타·광휘 …)이면 '기타'로 묶어요.
     · 전에는 사전에 없는 분류를 그냥 버려서 '150종'이라 적히고 실제로는 61종만 보였다 */
  function priceGroupKey(g) {
    var s = String(g || "").trim();
    if (!s) return "기타";
    for (var i = 0; i < PRICE_GROUP_ORDER.length; i++) if (PRICE_GROUP_ORDER[i] === s) return s;
    return "기타";
  }
  /* 에테르넬 — 칸(부위×직업) 수와 매물 건수. 시세표는 한 칸에 여러 종이 들어오므로
     '종 수'만 적으면 표(35칸)보다 큰 숫자가 나온다 (P1 · 2026-12-17 트랙2: 종수 과장) */
  function priceEternalStats(items) {
    var cells = {}, listings = 0, i;
    for (i = 0; i < (items || []).length; i++) {
      var it = items[i] || {};
      if (priceGroupKey(it.group) !== "에테르넬") continue;
      var s = priceEternalSlot(it), j = priceEternalJob(it);
      if (!s || !j) continue;
      cells[s + "/" + j] = 1;
      listings++;
    }
    return { cells: Object.keys(cells).length, listings: listings };
  }
  /* 화면에 실제로 그려지는 줄 수 — 에테르넬은 칸 수, 나머지는 1줄=1종 */
  function priceRenderCount(items) {
    var n = 0, i;
    for (i = 0; i < (items || []).length; i++) {
      var it = items[i] || {};
      if (priceGroupKey(it.group) === "에테르넬") continue;
      n++;
    }
    return n + priceEternalStats(items).cells;
  }
  /* 시세가 비어 있는(0원·누락) 종 수 — 요약에 '결측 n종'으로 따로 적는다 */
  function priceMissingCount(items) {
    var n = 0, i;
    for (i = 0; i < (items || []).length; i++) {
      var it = items[i] || {};
      if (!(num(it.meso, 0) > 0) && !(num(it.price, 0) > 0)) n++;
    }
    return n;
  }

  function renderPriceTableHtml(d) {
    /* v130 — 같은 시드링을 한 줄로 합치고 기준(basis)을 붙인 목록을 쓴다(추천·억당 효율과 같은 배열) */
    var items = priceItemsOf(d);
    if (!items.length) return "";
    var byGroup = {}, i;
    for (i = 0; i < items.length; i++) {
      var g = priceGroupKey(items[i].group);
      (byGroup[g] = byGroup[g] || []).push(items[i]);
    }
    /* 검색창은 표(details) 밖으로 옮겼다 — renderPriceHtml 에서 그린다(접힌 상태에서도 검색 가능) */
    return renderPriceTableBody(byGroup);
  }
  function renderPriceTableBody(byGroup) {
    var h = [];
    for (var gi = 0; gi < PRICE_GROUP_ORDER.length; gi++) {
      var grp = PRICE_GROUP_ORDER[gi], list = byGroup[grp] || [];
      if (!list.length) continue;
      var title = PRICE_GROUP_LABEL[grp] || grp;
      var body = grp === "에테르넬" ? renderEternalTableHtml(list) : renderPriceRowsHtml(list);
      var grpCnt = priceRenderCount(list);
      var grpSub = grpCnt + "종";
      if (grp === "에테르넬") {
        var es = priceEternalStats(list);
        grpSub = es.cells + "칸(부위×직업) · 매물 " + es.listings + "건";
      }
      if (grp === "기타") {
        h.push("<details><summary>" + esc(title) + " (" + grpCnt + ")</summary>" + body + "</details>");
      } else {
        h.push('<div class="c5p-sec" data-nm="' + esc((title + " " + list.map(function (x) { return String(x.name || ""); }).join(" ")).toLowerCase()) + '"><h4>' + esc(title) + ' <span class="c5p-sub">' + grpSub + "</span></h4>" + body + "</div>");
      }
    }
    /* 시세표 밖 안내줄 — 검색했을 때만 보인다(검색 핸들러가 빈 검색어에서 숨김) */
    h.push(renderOfftableRowsHtml());
    return h.join("");
  }

  /* ── 장비 구매의 예상 스펙 상승 — 부위별 앱 자체 추정(환산) ──
     · 환산 엔진(C5_SPEC)은 스타포스·헥사처럼 '지금 내 장비'에서 계산할 수 있는 것만 낸다
     · 완작 장비 구매는 세팅 전/후를 엔진으로 돌릴 수 없어 아래 계수를 쓴다(추정 · 조정 가능) */
  var PRICE_ITEM_GAIN = {
    "마력이 깃든 안대": 2600, "거대한 공포": 2400, "루즈 컨트롤 머신 마크": 2500, "커맨더 포스 이어링": 2400,
    "몽환의 벨트": 2200, "고통의 근원": 2300, "창세의 뱃지": 1500, "저주받은 마도서": 1200,
    "컴플리트 언더컨트롤": 2000, "블랙 하트": 1900, "미트라의 분노": 2200,
    "리스트레인트 링": 2400, "컨티뉴어스 링": 2300,
    "트와일라이트 마크": 1200, "에스텔라 이어링": 1200, "가디언 엔젤 링": 1100, "데이브레이크 펜던트": 1100,
    "파풀라투스 마크": 900, "도미네이터": 800
  };
  /* 강화·잠재 단계별 배수 — 같은 부위라도 18성 레전이 노작보다 환산이 높다 */
  var PRICE_SPEC_MULT = { base: 0.15, u18: 0.85, l18: 1.0, l22: 1.25 };
  /* v242 — 아이템 추천 윗잠(주 잠재) 최소 기준: «유니크 2줄»(potRank 3) 이상만 후보로 남겨요(사용자 2026-12-31: 「왜비슷한아아탬이중복으로뜨냐」·「에픽두줄」·「레전 유니크2줄이상으로」).
     · potRank: 2 = 에픽 2줄 · 3 = 유니크 2줄 · 4 = 레전드리 2줄/2~3줄
     · 잠재 불가 부위(뱃지·포켓·마도서)와 시드링·기간제는 이 함수 밖에서 만들어져요(potRank 0 그대로)
     · 에디셔널(에디 에픽 1줄/2줄+)은 같은 pushBoth 로 따로 붙어요 — 윗잠이 유니크 2줄 이상이면 그대로 허용 */
  var PRICE_POT_MIN_RANK = 3;
  function priceItemGain(it) {
    var nm = String((it && it.name) || "");
    if (PRICE_ITEM_GAIN[nm] != null) return PRICE_ITEM_GAIN[nm];
    if (nm.indexOf("에테르넬") === 0) return 2100;
    if (/리스트레인트/.test(nm)) return 2400;
    if (/컨티뉴어스/.test(nm)) return 2300;
    if (/아케인/.test(nm)) return 1600;
    if (/반지|링/.test(nm)) return 1000;
    return 800;
  }

  /* ── 강화·잠재 기댓값 — 노작 실거래가에 더해 "18성 유닉 15%" 같은 완작가를 어림한다 ──
     · mitemprice.kr 는 노작(베이스)·시드링 가격만 준다 → 강화·잠재는 앱 자체 기댓값(추정)
     · 표시할 때 항상 "약 …억 · (노작 실거래가 + 강화·잠재 기댓값 추정)" 이라고 밝힌다 */
  /* ── 스타포스 기댓값 계산기 미니앱과 동일한 KMS 정밀 DP 확률식 ── */
  var SF_BASE_RATES = [
    [0.95, 0], [0.90, 0], [0.85, 0], [0.85, 0], [0.80, 0],
    [0.75, 0], [0.70, 0], [0.65, 0], [0.60, 0], [0.55, 0],
    [0.50, 0], [0.45, 0], [0.40, 0], [0.35, 0], [0.30, 0],
    [0.30, 0.021], [0.30, 0.021], [0.15, 0.068], [0.15, 0.068], [0.15, 0.085],
    [0.30, 0.105], [0.15, 0.1275], [0.15, 0.17], [0.10, 0.18], [0.10, 0.18],
    [0.10, 0.18], [0.07, 0.186], [0.05, 0.19], [0.03, 0.194], [0.01, 0.198]
  ];
  var SF_DIVISORS = { 10: 400, 11: 220, 12: 225, 13: 110, 14: 75, 15: 200, 16: 200, 17: 150, 18: 70, 19: 45, 20: 200, 21: 125 };
  var SF_RESTORE_SPARES = { 15: 1, 16: 1, 17: 1, 18: 1, 19: 2, 20: 2, 21: 3, 22: 4 };
  var SF_RESTORE_TABLE = {
    15: { 140: 149e6, 160: 222e6, 200: 433e6, 250: 846e6 },
    16: { 140: 359e6, 160: 535e6, 200: 1050e6, 250: 2040e6 },
    17: { 140: 606e6, 160: 904e6, 200: 1770e6, 250: 3450e6 },
    18: { 140: 1380e6, 160: 2060e6, 200: 4010e6, 250: 7830e6 },
    19: { 140: 2280e6, 160: 3410e6, 200: 6650e6, 250: 13000e6 },
    20: { 140: 4020e6, 160: 6000e6, 200: 11800e6, 250: 22900e6 },
    21: { 140: 5050e6, 160: 7540e6, 200: 14800e6, 250: 28800e6 },
    22: { 140: 8290e6, 160: 12400e6, 200: 24200e6, 250: 47300e6 }
  };
  function sfBaseCost(L, s) {
    if (s < 10) return Math.round((1000 + Math.pow(L, 3) * (s + 1) / 25) / 100) * 100;
    return Math.round((1000 + Math.pow(L, 3) * Math.pow(s + 1, 2.7) / (SF_DIVISORS[s] || 200)) / 100) * 100;
  }
  function sfRestoreBase(L, s) {
    var r = SF_RESTORE_TABLE[s];
    if (!r) return 0;
    if (r[L]) return r[L];
    var ks = [140, 160, 200, 250];
    if (L <= 140) return 1e6 * Math.round(r[140] * Math.pow(L / 140, 3) / 1e6);
    if (L >= 250) return 1e6 * Math.round(r[250] * Math.pow(L / 250, 3) / 1e6);
    for (var i = 0; i < ks.length - 1; i++) {
      var a = ks[i], b = ks[i + 1];
      if (L > a && L < b) return 1e6 * Math.round((r[a] + ((Math.pow(L, 3) - Math.pow(a, 3)) / (Math.pow(b, 3) - Math.pow(a, 3))) * (r[b] - r[a])) / 1e6);
    }
    return 0;
  }
  function sfExpectedEok(level, fromStar, toStar, isShata, spareEok) {
    var L = Math.max(100, Math.min(300, int(level, 160)));
    var f = Math.max(0, Math.min(25, int(fromStar, 0)));
    var t = Math.max(f, Math.min(25, int(toStar, 18)));
    if (t <= f) return 0;
    var spareMeso = Math.max(0, num(spareEok, 0)) * 1e8;
    var costMult = isShata ? 0.7 : 1.0;
    var destMult = isShata ? 0.7 : 1.0;
    var restoreMult = isShata ? 0.8 : 1.0;
    var cumCost = [], cumBoom = [], cumTries = [], s;
    for (s = 0; s <= 30; s++) { cumCost[s] = 0; cumBoom[s] = 0; cumTries[s] = 0; }
    for (s = 0; s < t; s++) {
      var c12 = s >= 12 ? (cumCost[s] - cumCost[12]) : 0;
      var b12 = s >= 12 ? (cumBoom[s] - cumBoom[12]) : 0;
      var t12 = s >= 12 ? (cumTries[s] - cumTries[12]) : 0;
      var p = SF_BASE_RATES[s][0], baseD = SF_BASE_RATES[s][1];
      var baseC = sfBaseCost(L, s);
      var sgChoices = (s >= 15 && s <= 17) ? [false, true] : [false];
      var rsChoices = (s >= 15 && s <= 22) ? [false, true] : [false];
      var best = null, si, ri;
      for (si = 0; si < sgChoices.length; si++) {
        for (ri = 0; ri < rsChoices.length; ri++) {
          var sg = sgChoices[si], rs = rsChoices[ri];
          if (sg && rs) continue;
          var tryCost = baseC * costMult + (sg ? baseC * 2.0 : 0);
          var d = sg ? 0 : (s <= 21 ? baseD * destMult : baseD);
          var bpCost = 0, bpBoom = 0, bpTries = 0;
          if (d > 0) {
            if (s >= 15 && s <= 22 && rs) {
              bpCost = sfRestoreBase(L, s) * restoreMult + (SF_RESTORE_SPARES[s] || 1) * spareMeso;
            } else {
              bpCost = spareMeso + c12;
              bpBoom = b12;
              bpTries = t12;
            }
          }
          var stepCost = (tryCost + d * bpCost) / p;
          if (!best || stepCost < best.stepCost) {
            best = { stepCost: stepCost, stepBoom: (d * (1 + bpBoom)) / p, stepTries: (1 + d * bpTries) / p };
          }
        }
      }
      cumCost[s + 1] = cumCost[s] + best.stepCost;
      cumBoom[s + 1] = cumBoom[s] + best.stepBoom;
      cumTries[s + 1] = cumTries[s] + best.stepTries;
    }
    return Math.round(((cumCost[t] - cumCost[f]) / 1e8) * 10) / 10;
  }
  var PRICE_POT = { epi9: 0.6, uni15: 5.5, leg21: 26, leg27: 72, ae1: 3.5, ae2: 14 };
  /* v186 — 스타포스·잠재 강화 가능 부위 판별(아이템 추천·직작 계산 공용)
     · 스타포스 불가: 엠블렘(미트라), 뱃지(창세의 뱃지), 포켓(마도서), 일반 보조무기
     · 스타포스 가능 예외: 아스트라 보조무기, 실제 방패류(데이모스·피어리스·터미너스·루인 포스 실드 등), 듀얼블레이드 블레이드
     · 잠재 불가: 뱃지·훈장·포켓(마도서) / 엠블렘·보조무기는 잠재 가능 */
  function priceCanStarforceName(name, slot) {
    var nm = String(name || ""), sl = String(slot || "");
    if (!nm) return false;
    if (/마도서|뱃지|훈장|칭호|포켓/.test(sl) || /마도서|뱃지|훈장|칭호/.test(nm)) return false;
    if (sl === "엠블렘" || /엠블렘|미트라/.test(nm)) return false;
    if (/보조무기/.test(sl) || /보조무기|블레이드|실드|방패|아스트라/.test(nm)) {
      if (/아스트라/.test(nm)) return true;
      if (/블레이드|실드|방패/.test(nm)) return true;
      return false;
    }
    return true;
  }
  function priceCanPotentialName(name, slot) {
    var nm = String(name || ""), sl = String(slot || "");
    if (/뱃지|훈장|칭호|포켓/.test(sl) || /뱃지|마도서|훈장|칭호/.test(nm)) return false;
    return true;
  }
  function priceItemLevel(name) {
    var n = String(name || "");
    if (n.indexOf("에테르넬") === 0) return 250;
    if (/아케인|아스트라|블레이드/.test(n)) return 200;
    if (/칠흑|마력이 깃든 안대|루즈 컨트롤|커맨더 포스|몽환의 벨트|고통의 근원|창세의 뱃지|마도서|컴플리트|블랙 하트|거대한 공포|미트라/.test(n)) return 150;
    if (/트왈마|트와일라이트|에스텔라|가디언 엔젤|데이브레이크|블랙빈|도미네이터|파풀라투스/.test(n)) return 160;
    if (/리스트레인트|컨티뉴어스/.test(n)) return 0;      /* 시드링은 강화 개념 없음 */
    return 160;
  }
  function priceEstTiers(it, evMode) {
    var base = num(it && it.meso, 0) / 1e8;
    if (base <= 0) return null;
    var lv = priceItemLevel(it && it.name);
    if (!lv) return null;
    var isShata = (evMode === "shata");
    var potMult = (evMode === "miracle") ? 0.68 : 1;
    var canSf = priceCanStarforceName(it && it.name, it && it.slot);
    var s18 = canSf ? sfExpectedEok(lv, 0, 18, isShata, base) : 0;
    var s22 = canSf ? sfExpectedEok(lv, 0, 22, isShata, base) : 0;
    var e9 = Math.round((PRICE_POT.epi9 * potMult) * 10) / 10;
    var u15 = Math.round((PRICE_POT.uni15 * potMult) * 10) / 10;
    var l21 = Math.round((PRICE_POT.leg21 * potMult) * 10) / 10;
    var l27 = Math.round((PRICE_POT.leg27 * potMult) * 10) / 10;
    var ae1 = Math.round((PRICE_POT.ae1 * potMult) * 10) / 10;
    var ae2 = Math.round((PRICE_POT.ae2 * potMult) * 10) / 10;
    return {
      lv: lv, base: base, s18: s18, s22: s22,
      e9: e9, u15: u15, l21: l21, l27: l27, ae1: ae1, ae2: ae2,
      e18: base + s18 + e9,
      u18: base + s18 + u15,
      l18: base + s18 + l21,
      l22: base + s22 + l21,
      l22h: base + s22 + l27,
      e0: base + e9,
      u0: base + u15,
      l0: base + l21,
      l0h: base + l27
    };
  }
  function priceEstText(it) {
    var e = priceEstTiers(it);
    if (!e) return "";
    if (!priceCanStarforceName(it && it.name, it && it.slot)) {
      return "0성 유닉 15% " + fmtEokNum(e.u0) + " · 0성 레전 21% " + fmtEokNum(e.l0);
    }
    return "18성 유닉 15% " + fmtEokNum(e.u18) + " · 18성 레전 21% " + fmtEokNum(e.l18)
      + " · 22성 레전 21~27% " + fmtEokNum(e.l22) + "~" + fmtEokNum(e.l22h);
  }
  /* 「강화 + 잠재」 조합 — 목록의 한 줄이 곧 하나의 선택지
     · v152 — 목표 티어 컷 필터를 없애고 «직작» 과 «완작 구매» 를 둘 다 후보로 낸다(효율로 고르는 목록)
       · 22성(21~27%)까지 항상 포함 — 에테르넬/칠흑/여명/22성 전부 후보 */
  function priceSpecOptions(it, goalKey, evMode, finishedMap) {
    var out = [], e = priceEstTiers(it, evMode);
    var nm = String((it && it.name) || "");
    var g0 = priceItemGain(it);
    if (!e) {
      /* 강화 개념이 없는 것(시드링) — 이름에 단계만 붙인다 */
      var ringLv = (/리스트레인트|컨티뉴어스/.test(nm) && !/Lv\./.test(nm)) ? " Lv.4" : "";
      out.push({ title: nm + ringLv, eok: num(it.meso, 0) / 1e8, est: false, gain: g0, mult: 1, mode: "price", star: 0, potRank: 0 });
      return out;
    }
    var canSf = priceCanStarforceName(nm, it && it.slot);
    var canPot = priceCanPotentialName(nm, it && it.slot);
    if (!canPot) {
      /* v186 — 뱃지·포켓(마도서)은 스타포스도 잠재도 불가: 0성·강화비 0, 잠재 옵션 없음 */
      out.push({ title: "0성 " + nm, mode: "price", eok: e.base, est: false,
        gain: g0, mult: 1, star: 0, potRank: 0, sfEok: 0, potEok: 0 });
      return out;
    }
    var fin = (finishedMap && finishedMap[nm]) ? finishedMap[nm] : null;
    var isCraftOnly = /에테르넬/.test(nm);
    function normAddOf(fv) {
      if (!fv) return "";
      var a = String(fv.add || "");
      if (a === "에디 0~1줄") return "에디 기본(0~1줄)";
      if (a === "에디 혼합" || a === "에디 미분류" || !a) return "에디 미분류";
      return a;
    }
    function finOf(key) {
      if (isCraftOnly || !fin || !fin[key] || !(fin[key].meso > 0)) return null;
      var fv = fin[key];
      /* 기본 키(u18 등)가 에디 미분류(혼합)인데 _a2/_ae1 과 같은 매물/가격이면 중복 표시를 건너뛴다 */
      if ((fv.add === "에디 혼합" || fv.add === "에디 미분류" || !fv.add) && !/_ae1$|_a2$/.test(key)) {
        var f1 = fin[key + "_ae1"], f2 = fin[key + "_a2"];
        if ((f2 && Math.abs(f2.meso - fv.meso) < 1000) || (f1 && Math.abs(f1.meso - fv.meso) < 1000)) return null;
      }
      return fv;
    }
    function pushBoth(key, title, estEok, sfEok, potEok, potMax, mult, star, potRank, range) {
      var fv = finOf(key);
      var buyEok = fv ? (fv.meso / 1e8) * 1.1 : 0;
      var craftEok = range ? (range[0] + range[1]) / 2 : estEok;
      var normAdd = normAddOf(fv);
      /* ① 직작 (노작 실거래가 + 스타포스·잠재 기댓값) */
      out.push({
        title: title, mode: "craft", craft: true,
        eok: estEok, sfEok: sfEok, potEok: potEok, potEokMax: potMax || 0,
        range: range || null, est: true,
        altMode: fv ? "buy" : "", altEok: buyEok, sampleN: fv ? (fv.n || 1) : 0,
        addNote: normAdd,
        gain: g0, mult: mult, star: star, potRank: potRank
      });
      /* ② 완작 구매 (실거래 중앙값 × 1.1 — 있을 때만) */
      if (fv) {
        var needAdd = normAdd && normAdd !== "에디 기본(0~1줄)" && title.indexOf(normAdd) < 0;
        out.push({
          title: title + (needAdd ? " · " + normAdd : ""), mode: "buy", buy: true,
          eok: buyEok, est: false, liveBuy: true, sampleN: fv.n || 1,
          addNote: normAdd, altMode: "craft", altEok: craftEok,
          gain: g0, mult: mult, star: star, potRank: potRank
        });
      }
    }
    function pushAddTiers(key, title, estEok, sfEok, potEok, potMax, mult, star, potRank, range) {
      /* v242 — 윗잠 «유니크 2줄» 미만(에픽 2줄·레어 이하·1줄)은 추천 후보에서 빼요 */
      if (potRank < PRICE_POT_MIN_RANK) return;
      pushBoth(key, title, estEok, sfEok, potEok, potMax, mult, star, potRank, range);
      var r1 = range ? [range[0] + e.ae1, range[1] + e.ae1] : null;
      pushBoth(key + "_ae1", title + " · 에디 에픽 1줄", estEok + e.ae1, sfEok, potEok + e.ae1, potMax ? potMax + e.ae1 : 0, mult + 0.08, star, potRank, r1);
      var r2 = range ? [range[0] + e.ae2, range[1] + e.ae2] : null;
      pushBoth(key + "_a2", title + " · 에디 에픽 2줄+", estEok + e.ae2, sfEok, potEok + e.ae2, potMax ? potMax + e.ae2 : 0, mult + 0.16, star, potRank, r2);
    }
    if (!canSf) {
      /* v186 — 엠블렘·일반 보조무기: 스타포스 불가 → 0성 고정, 강화비 0. 잠재 옵션만 계산 */
      pushAddTiers("e0", "0성 " + nm + " · 에픽 2줄 (9%)", e.e0, 0, e.e9, 0, PRICE_SPEC_MULT.u18 * 0.78, 0, 2);
      pushAddTiers("u0", "0성 " + nm + " · 유니크 2줄 (15%)", e.u0, 0, e.u15, 0, PRICE_SPEC_MULT.u18, 0, 3);
      pushAddTiers("l0", "0성 " + nm + " · 레전드리 2줄 (21%)", e.l0, 0, e.l21, 0, PRICE_SPEC_MULT.l18, 0, 4);
      pushAddTiers("l0h", "0성 " + nm + " · 레전드리 2~3줄 (21~27%)", e.l0h, 0, e.l21, e.l27, PRICE_SPEC_MULT.l22, 0, 4, [e.l0, e.l0h]);
    } else {
      pushAddTiers("e18", "18성 " + nm + " · 에픽 2줄 (9%)", e.e18, e.s18, e.e9, 0, PRICE_SPEC_MULT.u18 * 0.78, 18, 2);
      pushAddTiers("u18", "18성 " + nm + " · 유니크 2줄 (15%)", e.u18, e.s18, e.u15, 0, PRICE_SPEC_MULT.u18, 18, 3);
      pushAddTiers("l18", "18성 " + nm + " · 레전드리 2줄 (21%)", e.l18, e.s18, e.l21, 0, PRICE_SPEC_MULT.l18, 18, 4);
      pushAddTiers("l22", "22성 " + nm + " · 레전드리 2~3줄 (21~27%)", e.l22, e.s22, e.l21, e.l27, PRICE_SPEC_MULT.l22, 22, 4, [e.l22, e.l22h]);
    }
    return out;
  }

  /* ── 추천 단위 — 장비 구매(강화·잠재 스펙별) + 스타포스·헥사 스펙업을 한 목록으로 ──
     · 예산이 비어 있어도(=0) 목표·캐릭 스펙·기준일 시세만으로 추천한다
     · 정렬은 '가성비 효율(억당 환산 상승)' 내림차순 — 1번이 가장 남는 업그레이드 */
  /* ── 현재 캐릭터 직업군·착용 장비 비교 필터 ── */
  function curCharData() {
    try { if (root.CH5 && typeof root.CH5.data === "function") return root.CH5.data() || null; } catch (e) {}
    return (root.C5 && root.C5.data) || null;
  }
  function curJobCategory() {
    var d = curCharData();
    var j = String((d && d.job) || "");
    if (!j) return "";
    if (/히어로|팔라딘|다크나이트|소울마스터|미하일|블래스터|데몬|아란|카이저|아델|제로|렌/.test(j)) return "전사";
    if (/아크메이지|비숍|플레임|배틀메이지|에반|루미너스|일리움|라라|키네시스|레테/.test(j)) return "마법사";
    if (/보우마스터|신궁|패스파인더|윈드브레이커|와일드헌터|메르세데스|카인/.test(j)) return "궁수";
    if (/나이트로드|섀도어|듀얼블레이드|나이트워커|팬텀|카데나|호영|칼리/.test(j)) return "도적";
    if (/바이퍼|캡틴|캐논|스트라이커|메카닉|제논|은월|엔젤릭버스터|아크/.test(j)) return "해적";
    return "";
  }
  function inferItemJob(nm, rawJob) {
    var j = String(rawJob || "");
    if (j && j !== "공용") return j;
    nm = String(nm || "");
    if (/나이트|워리어/.test(nm) && !/아크메이지|나이트로드|나이트워커/.test(nm)) return "전사";
    if (/메이지|던위치|마도서/.test(nm)) return "마법사";
    if (/아처|레인저/.test(nm)) return "궁수";
    if (/시프|어쌔신/.test(nm)) return "도적";
    if (/파이렛|원더러/.test(nm)) return "해적";
    return j || "공용";
  }
  function itemTierRank(nm) {
    nm = String(nm || "");
    if (/근원의 속삭임|죽음의 맹세|불멸의 유산|황홀한 악몽|굶주리는/.test(nm)) return 5;
    if (/아스트라|데이모스|터미너스|피어리스|루인 포스/.test(nm)) return 4;
    if (/마력이 깃든 안대|루즈 컨트롤|커맨더 포스|몽환의 벨트|고통의 근원|거대한 공포|창세의 뱃지|마도서|컴플리트|블랙 하트|미트라/.test(nm)) return 4;
    if (/에테르넬/.test(nm)) return 4;
    if (/트와일라이트|에스텔라|데이브레이크|가디언 엔젤/.test(nm)) return 3;
    if (/아케인셰이드/.test(nm)) return 3;
    /* v241 — 도전자의 장비(챌린저스 시즌5 · 아이템 버닝 PLUS)는 18~20성 아케인셰이드급
       · 실측 대조: 20★ 도전자의 어깨장식 총스탯 STR 139·공 70 ↔ 18★ 아케인셰이드 나이트숄더 유니크 STR 120~127·공 62~69
       · 예전에는 규칙이 없어 tier 1(기본값 350)로 떨어져 18★ 아케인이 +1,300 환산처럼 보였어요 */
    if (/^도전자의\s/.test(nm)) return 3;
    if (/파풀라투스|도미네이터|블랙빈|앱솔랩스/.test(nm)) return 2;
    return 1;
  }
  function itemSlotKey(nm) {
    nm = String(nm || "");
    if (/안대|파풀라투스|블랙빈/.test(nm)) return "눈장식";
    if (/루즈 컨트롤|트와일라이트/.test(nm)) return "얼굴장식";
    if (/커맨더 포스|에스텔라/.test(nm)) return "귀고리";
    if (/고통의 근원|데이브레이크|도미네이터/.test(nm)) return "펜던트";
    if (/거대한 공포|가디언 엔젤|리스트레인트|컨티뉴어스/.test(nm)) return "반지";
    if (/몽환의 벨트/.test(nm)) return "벨트";
    if (/미트라/.test(nm)) return "엠블렘";
    if (/창세의 뱃지/.test(nm)) return "뱃지";
    if (/마도서/.test(nm)) return "포켓";
    if (/컴플리트|블랙 하트/.test(nm)) return "기계심장";
    if (/헬름|모자|반다나|햇/.test(nm)) return "모자";
    if (/코트|메일|로브|셔츠|후드|아머/.test(nm)) return "상의";
    if (/팬츠|트라우저/.test(nm)) return "하의";
    if (/숄더/.test(nm)) return "어깨장식";
    if (/글러브/.test(nm)) return "장갑";
    if (/슈즈/.test(nm)) return "신발";
    if (/케이프/.test(nm)) return "망토";
    if (/아스트라|블레이드|실드|방패/.test(nm)) return "보조무기";
    return "";
  }
  function curJobStatInfo() {
    var d = curCharData();
    var j = String((d && d.job) || "");
    if (/데몬\s*어벤져|데몬어벤져/.test(j)) return { stat: "HP", atk: "공격력", p1: "HP 9%", p2: "HP 15%", p3: "HP 21%", p4: "HP 27%", w2: "공·보공 2줄", w3: "공·보공 3줄" };
    if (/제논/.test(j)) return { stat: "올스탯", atk: "공격력", p1: "올스탯 6%", p2: "올스탯 12%", p3: "올스탯 18%", p4: "올스탯 24%", w2: "공·보공 2줄", w3: "공·보공 3줄" };
    if (/아크메이지|비숍|플레임|배틀메이지|에반|루미너스|일리움|라라|키네시스|레테/.test(j)) {
      return { stat: "INT", atk: "마력", p1: "INT 9%", p2: "INT 15%", p3: "INT 21%", p4: "INT 27%", w2: "마·보공 2줄", w3: "마·보공 3줄" };
    }
    if (/보우마스터|신궁|패스파인더|윈드브레이커|와일드헌터|메르세데스|카인|캡틴|메카닉|엔젤릭버스터/.test(j)) {
      return { stat: "DEX", atk: "공격력", p1: "DEX 9%", p2: "DEX 15%", p3: "DEX 21%", p4: "DEX 27%", w2: "공·보공 2줄", w3: "공·보공 3줄" };
    }
    if (/나이트로드|섀도어|듀얼블레이드|나이트워커|팬텀|카데나|호영|칼리/.test(j)) {
      return { stat: "LUK", atk: "공격력", p1: "LUK 9%", p2: "LUK 15%", p3: "LUK 21%", p4: "LUK 27%", w2: "공·보공 2줄", w3: "공·보공 3줄" };
    }
    return { stat: "STR", atk: "공격력", p1: "STR 9%", p2: "STR 15%", p3: "STR 21%", p4: "STR 27%", w2: "공·보공 2줄", w3: "공·보공 3줄" };
  }
  function itemIconUrlOf(nm, eqList) {
    nm = String(nm || "");
    var map = root.C5_ITEM_ICONS;
    if (map && map[nm]) return map[nm];
    if (map) {
      var clean = nm.replace(/^(여명의|칠흑의)\s+/, "");
      if (map[clean]) return map[clean];
    }
    if (Array.isArray(eqList)) {
      for (var i = 0; i < eqList.length; i++) {
        if (eqList[i] && eqList[i].name === nm && eqList[i].icon) return eqList[i].icon;
      }
    }
    return "";
  }
  function curEquippedList() {
    var list = [];
    var S = root.C5_SPEC;
    if (S && typeof S.items === "function") {
      try {
        var si = S.items() || [];
        for (var k = 0; k < si.length; k++) if (si[k]) list.push({
          name: String(si[k].name || ""),
          slot: String(si[k].slot || ""),
          star: num(si[k].star, 0),
          potGrade: String(si[k].potGrade || si[k].pot_grade || si[k].pot || ""),
          pot: String(si[k].potGrade || si[k].pot_grade || si[k].pot || ""),
          icon: si[k].icon || ""
        });
      } catch (e0) {}
    }
    if (!list.length && S && typeof S.gearPlan === "function") {
      try {
        var gp = S.gearPlan(40) || [];
        for (var i = 0; i < gp.length; i++) if (gp[i]) list.push({ name: String(gp[i].name || ""), slot: String(gp[i].slot || ""), star: num(gp[i].star, 0) });
      } catch (e) {}
    }
    var d = curCharData();
    var eq = (d && Array.isArray(d.items) && d.items) || (d && d.equip && d.equip.items) || [];
    if (!list.length && Array.isArray(eq)) {
      for (var j = 0; j < eq.length; j++) if (eq[j]) list.push({
        name: String(eq[j].item_name || eq[j].name || ""),
        slot: String(eq[j].item_equipment_slot || eq[j].slot || ""),
        star: num(eq[j].starforce || eq[j].star, 0),
        lv: num(eq[j].lv || eq[j].item_base_option && eq[j].item_base_option.base_equipment_level, 160),
        pot: String(eq[j].pot || eq[j].potential_option_grade || ""),
        icon: String(eq[j].icon || eq[j].item_icon || "")
      });
    }
    return list;
  }
  function activePriceEventMode() {
    /* v268 — 사용자 지시: 썬데이 메플 자동 선택 제거 · 기본은 항상 평시(normal).
       단, 썬데이 카드 «바로가기» 나 토글 클릭으로 PRICE.eventMode 를 지정한 경우만 그 기준 유지 */
    if (PRICE.eventMode) return PRICE.eventMode;
    return "normal";
  }
  function potRankOf(p) {
    p = String(p || "");
    if (/레전/.test(p)) return 4;
    if (/유니/.test(p)) return 3;
    if (/에픽/.test(p)) return 2;
    if (/레어/.test(p)) return 1;
    return 0;
  }
  /* v216 — 장비 객체의 윗잠(주 잠재) 등급 문자열 — C5_SPEC.items() 는 potGrade, 캐릭터 items 는 pot 으로 넘어와요.
     v70 부터 착용 목록이 potGrade 만 담아 potRankOf(eq.pot) 이 늘 0("잠재 없음")이 되며
     미라클(🎲) 후보가 전직업 0부위였어요 — 두 키를 모두 읽는 한 곳으로 모읍니다. */
  function eqPotOf(eq) {
    if (!eq) return "";
    return String(eq.pot || eq.potGrade || eq.pot_grade || eq.potential_option_grade || "");
  }
  /* 스타포스 한 단계(star → star+1)당 환산 상승 추정.
     · 전에는 12→18·18→21·21→22 어느 구간이든 '목표 성 수'의 만점 gain을 그대로 넣어서
       21성 → 22성 별 하나에 18→22성 만점(2,600)이 붙는 과대 계산이 됐다 (사용자 지적 · P0 · 2026-12-17)
     · 이제는 '현재 성 → 목표 성' 구간의 단계별 gain 합만 써요.
       기준(lv≥250): 18→19 420 · 19→20 480 · 20→21 550(합 1,450) · 21→22 850(= 1성 상승분) */
  var SF_STEP_GAIN = { 12: 90, 13: 100, 14: 110, 15: 130, 16: 160, 17: 220, 18: 420, 19: 480, 20: 550, 21: 850 };
  function sfStarStepGain(lv, fromStar) {
    var g = SF_STEP_GAIN[fromStar];
    if (!g) return 0;
    var k = (lv >= 250) ? 1 : (lv >= 200 ? 0.8 : 0.635);
    return Math.round(g * k);
  }
  function sfStarRangeGain(lv, fromStar, toStar) {
    var tot = 0;
    for (var s = int(fromStar, 0); s < int(toStar, 0); s++) tot += sfStarStepGain(lv, s);
    return tot;
  }
  /* 목표별 스타포스 직작 상한 — c5_goal 의 목표 스펙(star)과 같은 기준.
     · 에메랄드/다이아/마스터/그마: 18성까지 (22성은 도전자 아이템 버닝 10단계로 무료, 에테르넬·칠혹 직작은 목표 밖)
     · 챌린저: 22성·에테르넬까지 (이 구간만 과감한 세팅이 정당)
     전에는 목표를 보지 않고 22성·에테르넬을 추천해, 마스터/그마 목표인데 ‘목표 밖’ 아이템 강화가
     1순위로 뜨는 문제가 있었다(P0 · 2026-12-17 트랙2). */
  function sfGoalCap(goalKey) {
    /* v152 — 목표 티어 컷 필터(cap.chilheuk·eternal·dawn·star)를 없앴어요.
       추천은 목표와 무관하게 «전체 아이템» 기준 — 에테르넬·칠흑·여명·22성까지 모두 후보예요. */
    return { star: 22, eternal: true, chilheuk: true, dawn: true, label: "전체 아이템" };
  }
  function buildEventUpgradeUnits(evMode, eqList, goalKey) {
    var out = [], i;
    if (evMode !== "shata" && evMode !== "miracle") return out;
    var cap = sfGoalCap(goalKey);
    var endgame = cap.star >= 22;
    if (!eqList || !eqList.length) return out;
    var js = curJobStatInfo();
    var seen = {};
    for (i = 0; i < eqList.length; i++) {
      var eq = eqList[i], nm = String(eq.name || ""), sl = String(eq.slot || "");
      if (!nm) continue;
      if (/칭호|훈장|뱃지|포켓|하트|안드로이드/.test(sl)) continue;
      if (evMode === "shata") {
        /* v186 — 아스트라·실드·블레이드 보조무기는 스타포스 가능, 엠블렘·일반 보조무기는 제외 */
        if (!priceCanStarforceName(nm, sl)) continue;
      }
      /* v216 — v186 에서 미라클이 «엠블렘·보조무기만» 통과하게 바뀌어 모자·상의·반지 등 윗잠 유니크 장비가
         전부 빠지던 회귀를 원래 범위(v40)로 되돌려요 — 미라클 분기의 등급·부위 조건이 그대로 거릅니다. */
      if (seen[nm + "@" + sl]) continue;
      seen[nm + "@" + sl] = 1;
      var lv = priceItemLevel(nm) || num(eq.lv, 160);
      var ico = itemIconUrlOf(nm, eqList);
      if (evMode === "shata") {
        if (/제네시스|데스티니|리스트레인트|컨티뉴어스|웨폰퍼프|리스크테이커/.test(nm)) continue;
        /* 목표 밖 장비는 추천하지 않는다 — 에테르넬은 챌린저부터, 칠흑은 그마에서도 ‘완작 구매’가 정답(직작 ✗) */
        if (!cap.eternal && /에테르넬/.test(nm)) continue;
        if (!cap.dawn && /트와일라이트|트왈마|에스텔라|가디언 엔젤|데이브레이크|여명/.test(nm)) continue;
        if (!cap.chilheuk && /마력이 깃든|루즈 컨트롤|커맨더 포스|거대한 공포|몽환의 벨트|고통의 근원|창세의 뱃지/.test(nm)) continue;
        var st = num(eq.star, 0);
        var isCoreGear = /에테르넬|마력이 깃든|루즈 컨트롤|거대한 공포|몽환의 벨트|고통의 근원|커맨더 포스|가디언 엔젤|아케인|아스트라|블레이드|실드|방패/.test(nm);
        if (st >= 12 && st < 18) {
          var cost18 = sfExpectedEok(lv, st, 18, true, 0);
          var gain18 = sfStarRangeGain(lv, st, 18);
          out.push({
            kind: "item", group: "ev", evTag: "⭐ 샤타",
            title: nm + " " + st + "→18성 직작",
            name: nm, item: { name: nm }, icon: ico, label: "직작 기대비용(이벤트 적용)",
            eok: cost18, est: true, gain: gain18, gainSrc: "est",
            eff: gain18 / cost18, pri: 1, aff: null,
            subNote: "내 착용 " + st + "성 → 샤타 18성 직작 기대비용 (스타포스 계산기 공식) · " + st + "→18성 상승분"
          });
          if (endgame && isCoreGear) {
            var cost21a = sfExpectedEok(lv, st, 21, true, 0);
            var gain21a = sfStarRangeGain(lv, st, 21);
            out.push({
              kind: "item", group: "ev", evTag: "⭐ 샤타",
              title: nm + " " + st + "→21성 직작",
              name: nm, item: { name: nm }, icon: ico, label: "직작 기대비용(이벤트 적용)",
              eok: cost21a, est: true, gain: gain21a, gainSrc: "est",
              eff: gain21a / cost21a, pri: 2, aff: null,
              subNote: "내 착용 " + st + "성 → 샤타 21성 직작 기대비용 (스타포스 계산기 공식) · " + st + "→21성 상승분"
            });
          }
        } else if (endgame && st >= 18 && st < 22 && isCoreGear) {
          if (st < 21) {
            var cost21 = sfExpectedEok(lv, st, 21, true, 0);
            var gain21 = sfStarRangeGain(lv, st, 21);
            out.push({
              kind: "item", group: "ev", evTag: "⭐ 샤타",
              title: nm + " " + st + "→21성 직작",
              name: nm, item: { name: nm }, icon: ico, label: "직작 기대비용(이벤트 적용)",
              eok: cost21, est: true, gain: gain21, gainSrc: "est",
              eff: gain21 / cost21, pri: 2, aff: null,
              subNote: "내 착용 " + st + "성 → 샤타 21성 직작 기대비용 (스타포스 계산기 공식) · " + st + "→21성 상승분"
            });
          }
          var cost22 = sfExpectedEok(lv, st, 22, true, 0);
          var gain22 = sfStarRangeGain(lv, st, 22);
          out.push({
            kind: "item", group: "ev", evTag: "⭐ 샤타",
            title: nm + " " + st + "→22성 직작",
            name: nm, item: { name: nm }, icon: ico, label: "직작 기대비용(이벤트 적용)",
            eok: cost22, est: true, gain: gain22, gainSrc: "est",
            eff: gain22 / cost22, pri: 2, aff: null,
            subNote: "내 착용 " + st + "성 → 샤타 22성 직작 기대비용 (스타포스 계산기 공식) · " + st + "→22성 상승분(" + (22 - st) + "성분)"
          });
        }
      } else if (evMode === "miracle") {
        var pr = potRankOf(eqPotOf(eq));
        var isWep = /보조무기|엠블렘/.test(sl);
        var isGlv = /장갑/.test(sl);
        if (pr > 0 && pr < 3 && /보조무기|엠블렘|장갑|반지|펜던트|얼굴장식|눈장식|귀고리|벨트|망토|상의|하의|모자|신발|어깨장식/.test(sl)) {
          var optU = isWep ? (js.atk + "·보공 2줄") : (isGlv ? ("크뎀 1줄+" + js.stat) : js.p2);
          var costU = isWep ? 3.2 : (isGlv ? 3.0 : 2.6);
          var gainU = isWep ? 950 : (isGlv ? 820 : 480);
          out.push({
            kind: "item", group: "ev", evTag: "🎲 미라클",
            title: nm + " → 유니크 2줄 (" + optU + ")",
            name: nm, item: { name: nm }, icon: ico, label: "미라클 등업+옵션 기대",
            eok: costU, est: true, gain: gainU, gainSrc: "est",
            eff: gainU / costU, pri: 1, aff: null,
            subNote: "등업 직후 잡옵 가능 → " + optU + " 재설정까지 포함"
          });
          var optL2 = isWep ? js.w2 : (isGlv ? "크뎀 1줄+" + js.stat + "%" : js.p3);
          var costL2 = isWep ? 21.0 : (isGlv ? 17.5 : 14.0);
          var gainL2 = isWep ? 2150 : (isGlv ? 1680 : 880);
          out.push({
            kind: "item", group: "ev", evTag: "🎲 미라클",
            title: nm + " → 레전드리 2줄 (" + optL2 + ")",
            name: nm, item: { name: nm }, icon: ico, label: "미라클 등업+옵션 기대",
            eok: costL2, est: true, gain: gainL2, gainSrc: "est",
            eff: gainL2 / costL2, pri: 2, aff: null,
            subNote: "에픽 이하 → 레전 2줄(" + optL2 + ") 등업+재설정 기대"
          });
        } else if (pr === 3 && /보조무기|엠블렘|장갑|눈장식|얼굴장식|반지|벨트|귀고리|펜던트/.test(sl)) {
          var optL = isWep ? js.w2 : (isGlv ? "크뎀 1줄+" + js.stat + "%" : js.p3);
          var costL = isWep ? 18.0 : (isGlv ? 14.5 : 11.5);
          var gainL = isWep ? 1650 : (isGlv ? 1280 : 450);
          out.push({
            kind: "item", group: "ev", evTag: "🎲 미라클",
            title: nm + " → 레전드리 2줄 (" + optL + ")",
            name: nm, item: { name: nm }, icon: ico, label: "미라클 등업+옵션 기대",
            eok: costL, est: true, gain: gainL, gainSrc: "est",
            eff: gainL / costL, pri: 2, aff: null,
            subNote: "등업 직후 잡옵 시 환산 하락 가능 · " + optL + " 완성 포함"
          });
          if (endgame && (isWep || isGlv || /마력이 깃든|루즈 컨트롤|거대한 공포|몽환의 벨트|고통의 근원/.test(nm))) {
            var optL3 = isWep ? js.w3 : (isGlv ? "크뎀 2줄" : js.p4);
            var costL3 = isWep ? 54.0 : (isGlv ? 48.0 : 32.0);
            var gainL3 = isWep ? 2950 : (isGlv ? 2350 : 960);
            out.push({
              kind: "item", group: "ev", evTag: "🎲 미라클",
              title: nm + " → 레전드리 3줄 (" + optL3 + ")",
              name: nm, item: { name: nm }, icon: ico, label: "미라클 등업+3줄 기대",
              eok: costL3, est: true, gain: gainL3, gainSrc: "est",
              eff: gainL3 / costL3, pri: 3, aff: null,
              subNote: "유니크 → 레전 3줄(" + optL3 + ") 등업+유효옵 기대비용"
            });
          }
        }
      }
    }
    return out;
  }
  /* 샤타·미라클 후보가 0건일 때 '왜 없는지'를 실제 제외 조건으로 세어 문구로 만든다 (P1 · 2026-12-17 트랙2)
     전에는 어떤 이유로 빠졌든 '이미 18성 이상 / 잠재 레전드리'라고 적어, 12성 미만·잠재 없음·목표 밖
     부위처럼 문구와 다른 이유가 실제 원인일 때 모순됐어요. */
  function eventSkipReasonText(evMode, eqList, goalKey) {
    var cap = sfGoalCap(goalKey), endgame = cap.star >= 22, counts = {}, order = [];
    function add(label) { if (counts[label] == null) { counts[label] = 0; order.push(label); } counts[label]++; }
    for (var i = 0; i < (eqList || []).length; i++) {
      var eq = eqList[i] || {}, nm = String(eq.name || ""), sl = String(eq.slot || "");
      if (!nm || !sl) continue;
      if (evMode === "shata") {
        if (/칭호|훈장|뱃지|포켓|하트|안드로이드/.test(sl)) { add("부위 기준 밖"); continue; }
        if (!priceCanStarforceName(nm, sl)) { add(/엠블렘|보조무기/.test(sl) ? "부위 기준 밖(엠블렘·일반 보조무기)" : "강화 불가 부위"); continue; }
        if (/제네시스|데스티니|리스트레인트|컨티뉴어스|웨폰퍼프|리스크테이커/.test(nm)) { add("강화 대상 아님(제네시스·시드링)"); continue; }
        if (!cap.eternal && /에테르넬/.test(nm)) { add("목표 밖(에테르넬)"); continue; }
        if (!cap.dawn && /트와일라이트|트왈마|에스텔라|가디언 엔젤|데이브레이크|여명/.test(nm)) { add("목표 밖(여명)"); continue; }
        if (!cap.chilheuk && /마력이 깃든|루즈 컨트롤|커맨더 포스|거대한 공포|몽환의 벨트|고통의 근원|창세의 뱃지/.test(nm)) { add("목표 밖(칠흑)"); continue; }
        var st = num(eq.star, 0);
        var core = /에테르넬|마력이 깃든|루즈 컨트롤|거대한 공포|몽환의 벨트|고통의 근원|커맨더 포스|가디언 엔젤|아케인/.test(nm);
        if (st >= 12 && st < 18) continue;
        if (endgame && st >= 18 && st < 22 && core) continue;
        if (st >= 12) add("이미 18성 이상(직작 이득 없음)");
        else add("12성 미만(직작 이득이 적어 후보에서 뺌)");
      } else if (evMode === "miracle") {
        if (/칭호|훈장|뱃지|포켓|하트|안드로이드/.test(sl)) { add("부위 기준 밖"); continue; }
        var pr = potRankOf(eqPotOf(eq));
        if (pr > 0 && pr < 3 && /보조무기|엠블렘|장갑|반지|펜던트|얼굴장식|눈장식|귀고리|벨트|망토|상의|하의|모자|신발|어깨장식/.test(sl)) continue;
        if (pr === 3 && /보조무기|엠블렘|장갑|눈장식|얼굴장식|반지|벨트|귀고리|펜던트/.test(sl)) continue;
        if (pr >= 4) add("이미 레전드리(등업 불필요)");
        else if (!pr) add("잠재 없음");
        else add("부위 기준 밖");
      }
    }
    var parts = [];
    for (var j = 0; j < order.length; j++) parts.push(order[j] + " " + counts[order[j]] + "부위");
    return parts.join(" · ");
  }
  function normEquipName(s) {
    return String(s || "").replace(/^(여명의|칠흑의)\s+/, "").replace(/\s+Lv\.\d+$/, "").trim();
  }
  function isFilteredByJobOrEquip(it, optStar, jobCat, eqList, optPotRank) {
    var nm = String((it && it.name) || "");
    var nClean = normEquipName(nm);
    var ij = inferItemJob(nm, it && it.job);
    if (jobCat && ij && ij !== "공용" && ij.indexOf(jobCat) === -1) return true;
    var candSlot = itemSlotKey(nm);
    var candTier = itemTierRank(nm);
    for (var i = 0; i < eqList.length; i++) {
      var eq = eqList[i];
      var en = String(eq.name || "");
      if (!en) continue;
      var eClean = normEquipName(en);
      if (en === nm || eClean === nClean || (/리스트레인트/.test(nm) && /리스트레인트/.test(en)) || (/컨티뉴어스/.test(nm) && /컨티뉴어스/.test(en))) {
        if (/리스트레인트|컨티뉴어스/.test(nm)) return true;    /* 이미 보유한 시드링 — 추천에서 제외 */
        /* v186 — 스타포스·잠재 불가 부위는 현재 성수/잠재를 0으로 봐야 엠블렘 하위 잠재(유니크 2줄 등)가
           같은 엠블렘의 스펙업으로 잘못 추천되지 않아요. */
        var ess = String(eq.slot || candSlot || "");
        var eqCanSf = priceCanStarforceName(en, ess);
        var eqCanPot = priceCanPotentialName(en, ess);
        var eqStar0 = eqCanSf ? num(eq.star, 0) : 0;
        var eqPot0 = eqCanPot ? potRankOf(eq.potGrade || eq.pot_grade || eq.pot || "") : 0;
        /* v152 — 이미 쓰는 같은 아이템도 «더 높은 성수»(18성→22성) 또는 «더 높은 잠재»(유니크→레전)는
           업그레이드 후보로 남긴다(전에는 18성 이상이면 통째로 숨겨 22성 직작이 빠졌어요). */
        if ((optStar || 0) < eqStar0) return true;
        if ((optStar || 0) === eqStar0 && (optPotRank || 0) <= eqPot0) return true;
        continue;
      }
      var eqSlot = eqSlotNorm(eq.slot, en);
      if (candSlot && eqSlot && candSlot === eqSlot) {
        var eqTier = itemTierRank(en);
        if (eqTier > candTier && eq.star >= 17) return true;
      }
    }
    return false;
  }

  function charSpecScale(conv) {
    if (!(conv > 0)) return 1;
    var r = Math.pow(conv / 55000, 0.72);
    return Math.max(0.05, Math.min(1.6, r));
  }
  /* v152 — 시드링(리스트레인트·컨티뉴어스 등)은 반지 교체 대상에서 뺀다.
     반지 4칸 중 «가장 약한 일반 반지»(어웨이크 링 · 글로리온 링 : 슈프림 같은 이벤트 링)를 교체 대상으로 잡아요. */
  function isSeedRingName(nm) { return /리스트레인트|컨티뉴어스|웨폰퍼프|리스크테이커|링 오브 썸/.test(String(nm || "")); }
  function eqSlotNorm(slot, en) {
    var es = itemSlotKey(en) || String(slot || "");
    if (/^반지/.test(es)) return "반지";
    return es;
  }
  /* v241 — 도전자의 장비 기준 가치: 20★ 유니크 = 18★ 아케인셰이드 유니크(에디 없음)
     · 아케인 값 1,600 × 0.85 ÷ (유니크 0.8 × 20★ 0.6) = 2,833 → 이 값에서 두 장비 교체 이득이 0이 돼요
     · 별 수 배율은 실측 비율(18★ 0.45 · 19★ 0.52 · 20★ 0.60 · 21★ 0.85 · 22★ 1.0)로 따로 매겨요
       (실측: 18★ 도전자의 어깨장식 INT 113·공 43 → 20★ 139·70 → 22★ 165·102) */
  var PRICE_CHALLENGER_BASE = 2833;
  function priceChallengerStarMult(st) {
    st = num(st, 0);
    if (st >= 22) return 1.0;
    if (st >= 21) return 0.85;
    if (st >= 20) return 0.60;
    if (st >= 19) return 0.52;
    if (st >= 18) return 0.45;
    if (st >= 17) return 0.38;
    if (st >= 12) return 0.28;
    return 0.1;
  }
  function priceBaseGainOf(nm, tr) {
    if (/^도전자의\s/.test(String(nm || ""))) return PRICE_CHALLENGER_BASE;
    return tr >= 4 ? 2600 : (tr === 3 ? 1200 : (tr === 2 ? 900 : 350));
  }
  function eqRingGain(eq) {
    var en = String(eq.name || "");
    var tr = itemTierRank(en);
    var st = num(eq.star, 0);
    var pg = String(eq.potGrade || eq.pot_grade || eq.pot || "");
    var pm = /레전/.test(pg) ? 1.0 : (/유니크/.test(pg) ? 0.8 : (/에픽/.test(pg) ? 0.5 : (/레어/.test(pg) ? 0.25 : 0.65)));
    var sm = st >= 22 ? 1.0 : (st >= 21 ? 0.85 : (st >= 18 ? 0.6 : (st >= 17 ? 0.5 : (st >= 12 ? 0.3 : 0.1))));
    if (/^도전자의\s/.test(en)) sm = priceChallengerStarMult(st);
    var baseG = priceBaseGainOf(en, tr);
    return baseG * pm * sm;
  }
  function equippedSlotBaseGain(slot, eqList) {
    if (!slot || !eqList || !eqList.length) return 0;
    var best = 0, ringMin = 0, ringMinSeed = 0;
    for (var i = 0; i < eqList.length; i++) {
      var eq = eqList[i];
      var en = String(eq.name || "");
      if (!en) continue;
      var es = eqSlotNorm(eq.slot, en);
      if (es !== slot) continue;
      var g = eqRingGain(eq);
      if (slot === "반지") {
        /* 시드링이 아닌 «일반 반지» 중 가장 약한 한 칸을 교체 대상으로 */
        if (!isSeedRingName(en)) { if (!ringMin || g < ringMin) ringMin = g; }
        else { if (!ringMinSeed || g < ringMinSeed) ringMinSeed = g; }
      } else {
        if (g > best) best = g;
      }
    }
    if (slot === "반지") return ringMin || ringMinSeed || 0;
    return best;
  }
  function equippedSlotLabel(slot, eqList) {
    if (!slot || !eqList || !eqList.length) return "";
    var chosen = null, chosenScore = 1e9;
    for (var i = 0; i < eqList.length; i++) {
      var eq = eqList[i];
      var en = String(eq.name || "");
      if (!en) continue;
      var es = eqSlotNorm(eq.slot, en);
      if (es !== slot) continue;
      if (slot === "반지" && isSeedRingName(en)) continue;     /* v152 — 시드링 말고 일반 반지(이벤트 링)를 교체 대상으로 */
      var sc = itemTierRank(en) * 100 + num(eq.star, 0);
      if (sc < chosenScore) { chosenScore = sc; chosen = eq; }
    }
    if (!chosen) return "미착용(빈 슬롯)";
    var st = num(chosen.star, 0);
    return (st > 0 ? st + "성 " : "") + String(chosen.name || "");
  }
  /* ══ v241 — 세트 효과 변동(장비 교체 시) ══════════════════════════════════
   *  · 부위 하나를 바꾸면 세트 개수가 문턱을 넘거나 빠질 수 있어요(예: 도전자 7→6셋, 아케인 1→2셋).
   *  · 세트 개수는 지금 보고 있는 보스 세팅 장비 목록에서 직접 세요(core.js CP36.setCounts 와 같은 규칙 · 럭키 무기 포함).
   *  · 옵션표는 ① 불러온 페이로드의 recon.sets 표(넥슨 API 최신 표)를 먼저 쓰고,
   *    ② 그 세트를 하나도 안 끼고 있어 API 응답에 없는 세트만 아래 공식 표(core.js · 실측 API 와 1:1)를 써요.
   *  · 옵션 → 환산 변환은 스펙 효율(specEfficiency)과 같은 채널(스탯·공마 → convExpAt, 보공·크뎀 → CONV_B_MULT,
   *    방무 → 380% 방어율 계수)로 전직업 공통이에요. */
  var PRICE_SETS = [
    { key: "challenger", short: "도전자", re: /^도전자의 장비 세트/, prefix: "도전자의 ", opts: [
      [2, "올스탯 +20, 최대 HP +1000, 최대 MP +1000, 공격력 +20, 마력 +20"],
      [3, "최대 HP +1500, 최대 MP +1500, 공격력 +20, 마력 +20, 몬스터 방어율 무시 +10%"],
      [4, "올스탯 +30, 최대 HP +1500, 최대 MP +1500, 공격력 +20, 마력 +20, 보스 몬스터 데미지 +10%"],
      [5, "공격력 +25, 마력 +25, 방어력 +200, 보스 몬스터 데미지 +10%"],
      [6, "공격력 +30, 마력 +30, 몬스터 방어율 무시 +10%"],
      [7, "공격력 +30, 마력 +30, 보스 몬스터 데미지 +10%"],
      [8, "공격력 +30, 마력 +30, 몬스터 방어율 무시 +10%"]] },
    { key: "arcane", short: "아케인", re: /^아케인셰이드 세트/, defKey: "아케인셰이드 세트", opts: [
      [2, "공격력 +30, 마력 +30, 보스 몬스터 데미지 +10%"],
      [3, "공격력 +30, 마력 +30, 방어력 +400, 몬스터 방어율 무시 +10%"],
      [4, "올스탯 +50, 공격력 +35, 마력 +35, 보스 몬스터 데미지 +10%"],
      [5, "최대 HP +2000, 최대 MP +2000, 공격력 +40, 마력 +40, 보스 몬스터 데미지 +10%"],
      [6, "최대 HP +30%, 최대 MP +30%, 공격력 +30, 마력 +30"],
      [7, "공격력 +30, 마력 +30, 몬스터 방어율 무시 +10%"]] },
    { key: "eternal", short: "에테르넬", re: /^에테르넬 세트/, defKey: "에테르넬 세트", opts: [
      [2, "최대 HP +2500, 최대 MP +2500, 공격력 +40, 마력 +40, 보스 몬스터 데미지 +10%"],
      [3, "올스탯 +50, 공격력 +40, 마력 +40, 방어력 +600, 보스 몬스터 데미지 +10%"],
      [4, "최대 HP +15%, 최대 MP +15%, 공격력 +40, 마력 +40, 보스 몬스터 데미지 +10%"],
      [5, "공격력 +40, 마력 +40, 몬스터 방어율 무시 +20%"],
      [6, "공격력 +40, 마력 +40, 보스 몬스터 데미지 +15%"],
      [7, "올스탯 +50, 최대 HP +2500, 최대 MP +2500, 공격력 +40, 마력 +40, 보스 몬스터 데미지 +15%"],
      [8, "공격력 +40, 마력 +40, 보스 몬스터 데미지 +15%"]] },
    { key: "absol", short: "앱솔", re: /^앱솔랩스 세트/, prefix: "앱솔랩스 ", opts: [
      [2, "최대 HP +1500, 최대 MP +1500, 공격력 +20, 마력 +20, 보스 몬스터 데미지 +10%"],
      [3, "올스탯 +30, 공격력 +20, 마력 +20, 보스 몬스터 데미지 +10%"],
      [4, "공격력 +25, 마력 +25, 방어력 +200, 몬스터 방어율 무시 +10%"],
      [5, "공격력 +30, 마력 +30, 보스 몬스터 데미지 +10%"],
      [6, "최대 HP +20%, 최대 MP +20%, 공격력 +20, 마력 +20"],
      [7, "공격력 +20, 마력 +20, 몬스터 방어율 무시 +10%"]] },
    { key: "dawn", short: "여명", re: /^여명의 보스 세트/, defKey: "여명의 보스 세트", opts: [
      [2, "올스탯 +10, 최대 HP +250, 공격력 +10, 마력 +10, 보스 몬스터 데미지 +10%"],
      [3, "올스탯 +10, 최대 HP +250, 공격력 +10, 마력 +10"],
      [4, "올스탯 +10, 최대 HP +250, 공격력 +10, 마력 +10, 방어력 +100, 몬스터 방어율 무시 +10%"]] },
    { key: "chilheuk", short: "칠흑", re: /^칠흑의 보스 세트/, defKey: "칠흑의 보스 세트", opts: [
      [2, "올스탯 +10, 최대 HP +250, 공격력 +10, 마력 +10, 보스 몬스터 데미지 +10%"],
      [3, "올스탯 +10, 최대 HP +250, 공격력 +10, 마력 +10, 방어력 +250, 몬스터 방어율 무시 +10%"],
      [4, "올스탯 +15, 최대 HP +375, 공격력 +15, 마력 +15, 크리티컬 데미지 +5%"],
      [5, "올스탯 +15, 최대 HP +375, 공격력 +15, 마력 +15, 보스 몬스터 데미지 +10%"],
      [6, "올스탯 +15, 최대 HP +375, 공격력 +15, 마력 +15, 몬스터 방어율 무시 +10%"],
      [7, "올스탯 +15, 최대 HP +375, 공격력 +15, 마력 +15, 크리티컬 데미지 +5%"],
      [8, "올스탯 +15, 최대 HP +375, 공격력 +15, 마력 +15, 보스 몬스터 데미지 +10%"],
      [9, "올스탯 +15, 최대 HP +375, 공격력 +15, 마력 +15, 크리티컬 데미지 +5%"],
      [10, "올스탯 +20, 최대 HP +500, 공격력 +20, 마력 +20, 보스 몬스터 데미지 +10%"]] },
    { key: "bossacc", short: "보장", re: /^보스 장신구 세트/, defKey: "보스 장신구 세트", opts: [
      [3, "올스탯 +10, 최대 HP +5%, 최대 MP +5%, 공격력 +5, 마력 +5"],
      [5, "올스탯 +10, 최대 HP +5%, 최대 MP +5%, 공격력 +5, 마력 +5"],
      [7, "올스탯 +10, 공격력 +10, 마력 +10, 방어력 +80, 몬스터 방어율 무시 +10%"],
      [9, "올스탯 +15, 공격력 +10, 마력 +10, 방어력 +100, 보스 몬스터 데미지 +10%"]] }
  ];
  function priceSetTable(fam) {
    var api = null;
    try { api = (root.C5_SPEC && typeof root.C5_SPEC.reconSets === "function") ? root.C5_SPEC.reconSets() : null; } catch (e) { api = null; }
    if (api && api.length) {
      for (var i = 0; i < api.length; i++) {
        var s = api[i] || {};
        if (fam.re.test(String(s.n || "")) && s.o && s.o.length) return s.o;
      }
    }
    return fam.opts || [];
  }
  function priceSetCount(items, fam) {
    if (fam.defKey && root.CP36 && typeof root.CP36.setCounts === "function") {
      try {
        var o = root.CP36.setCounts(items, [fam.defKey]);
        if (o && o[fam.defKey] != null) return num(o[fam.defKey], 0);
      } catch (e) {}
    }
    var c = 0;
    for (var i = 0; i < (items || []).length; i++) {
      var it = items[i] || {};
      var sl = String(it.slot || "");
      if (!sl || /^예비/.test(sl)) continue;
      var nm = String(it.name || "");
      if (fam.prefix) { if (nm.indexOf(fam.prefix) === 0) c++; }
      else if (fam.items) { if (fam.items.indexOf(nm) >= 0) c++; }
    }
    return c;
  }
  function priceSetCum(o, n) {
    var out = { stat: 0, hp: 0, hpPct: 0, atk: 0, matk: 0, boss: 0, dmg: 0, cd: 0, ignore: 0 };
    if (!o || !root.CP36 || typeof root.CP36.parseSetOptions !== "function") return out;
    for (var i = 0; i < o.length; i++) {
      var row = o[i] || [];
      var cnt = num(row[0], 0);
      if (!(cnt > 0) || cnt > n) continue;
      var p = root.CP36.parseSetOptions(String(row[1] || ""));
      for (var k in out) if (p[k]) out[k] += p[k];
    }
    return out;
  }
  function priceEffDef(def, ign) {
    return Math.max(0.02, 1 - (num(def, 0) / 100) * (1 - Math.max(0, Math.min(100, num(ign, 0))) / 100));
  }
  function priceSetOptsConv(d, ctx) {
    if (!d || !ctx || !(num(ctx.conv, 0) > 0)) return 0;
    var CB = num((root.DK && root.DK.CONV_B_MULT), 0) || 0.4763;
    var b = ctx.base || {};
    var exp = Math.max(0.05, num(ctx.exp, 0.4));
    var main = Math.max(1, num(b.main, 1)), sub = Math.max(0, num(b.sub, 0)), atk = Math.max(1, num(b.atk, 1));
    var boss = num(b.boss, 0), dmg = num(b.dmg, 0), cd = num(b.cd, 0), ign = num(b.ignore, 0);
    var dStat = num(d.stat, 0);
    var dAtk = ctx.isMag ? num(d.matk, 0) : num(d.atk, 0);
    var dBoss = num(d.boss, 0) + num(d.dmg, 0);
    var dCd = num(d.cd, 0);
    var dIgn = num(d.ignore, 0);
    var statR = ((4 * (main + dStat) + (sub + dStat)) / (4 * main + sub)) * Math.max(0.01, (atk + dAtk) / atk);
    var multR = Math.max(0.01, (100 + boss + dmg + dBoss) / Math.max(1, 100 + boss + dmg))
      * Math.max(0.01, (100 + cd + dCd) / Math.max(1, 100 + cd));
    var defR = 1;
    if (dIgn) {
      var i1 = Math.max(0, Math.min(100, ign));
      var i2 = dIgn > 0 ? 100 * (1 - (1 - i1 / 100) * (1 - Math.min(100, dIgn) / 100))
        : 100 * (1 - (1 - i1 / 100) / Math.max(0.01, 1 + dIgn / 100));
      defR = priceEffDef(380, i2) / priceEffDef(380, i1);
    }
    var ratio = Math.pow(Math.max(1e-9, statR), exp) * Math.pow(Math.max(1e-9, multR), CB) * Math.pow(Math.max(1e-9, defR), CB);
    return num(ctx.conv, 0) * (ratio - 1);
  }
  function priceSetSigned(v) {
    var r = Math.round(num(v, 0));
    if (!r) return "0";
    return (r > 0 ? "+" : "−") + comma(Math.abs(r));
  }
  /* 교체 대상 장비 고르기 — equippedSlotLabel 과 같은 규칙(반지는 시드링 말고 가장 약한 일반 반지) */
  function priceSetReplacedIdx(eqList, slot) {
    var best = -1, bestScore = 1e9;
    for (var i = 0; i < (eqList || []).length; i++) {
      var eq = eqList[i] || {};
      var en = String(eq.name || "");
      if (!en) continue;
      if (eqSlotNorm(eq.slot, en) !== slot) continue;
      if (slot === "반지" && isSeedRingName(en)) continue;
      var sc = itemTierRank(en) * 100 + num(eq.star, 0);
      if (sc < bestScore) { bestScore = sc; best = i; }
    }
    return best;
  }
  /* 지금 eqList 에서 slot 한 칸을 candName 으로 바꿨을 때의 세트 효과 순변동(환산) */
  function priceSetDeltaFor(eqList, slot, candName, ctx, counts0) {
    var out = { conv: 0, note: "", parts: [] };
    if (!ctx || !eqList || !eqList.length || !slot) return out;
    var idx = priceSetReplacedIdx(eqList, slot);
    var after = [], i;
    for (i = 0; i < eqList.length; i++) {
      var e = eqList[i] || {};
      if (i === idx) after.push({ name: candName, slot: e.slot || slot });
      else after.push({ name: String(e.name || ""), slot: e.slot || "" });
    }
    if (idx < 0) after.push({ name: candName, slot: slot });
    for (i = 0; i < PRICE_SETS.length; i++) {
      var fam = PRICE_SETS[i];
      var c0 = num(counts0[i], 0);
      var c1 = priceSetCount(after, fam);
      if (c1 === c0) continue;
      var tbl = priceSetTable(fam);
      var a = priceSetCum(tbl, c0), b2 = priceSetCum(tbl, c1);
      var d = {}, any = false;
      for (var k in a) { d[k] = (b2[k] || 0) - (a[k] || 0); if (d[k]) any = true; }
      if (!any) continue;                       /* 문턱을 안 넘었으면 옵션 변동 없음 */
      var cD = priceSetOptsConv(d, ctx);
      out.parts.push({ short: fam.short, from: c0, to: c1, conv: cD });
      out.conv += cD;
    }
    if (out.parts.length) {
      var ps = [];
      for (i = 0; i < out.parts.length; i++) {
        var p = out.parts[i];
        ps.push(p.short + " " + p.from + "→" + p.to + "셋 (" + priceSetSigned(p.conv) + ")");
      }
      out.note = "세트 변동: " + ps.join(" / ")
        + (out.parts.length > 1 ? " · 합계 " + priceSetSigned(out.conv) : "");
    }
    return out;
  }
  /* 도전자(챌린저스 전용) 줄 정리 — 일반 월드는 빼고, 미착용은 효율 순위에서 뒤로(v137) */
  function priceDropChallengerUnits(units, gwNow, hasGearNow) {
    var out = [], i, u0;
    for (i = 0; i < (units || []).length; i++) {
      u0 = units[i] || {};
      if (!/도전자/.test(String(u0.name || "") + " " + String(u0.title || ""))) { out.push(u0); continue; }
      if (gwNow) continue;
      if (hasGearNow) { out.push(u0); continue; }
      u0.challengerOnly = true;
      u0.effLow = u0.eff; u0.eff = null;
      u0.pri = 8;
      out.push(u0);
    }
    return out;
  }
  C5._priceDropChallenger = priceDropChallengerUnits;
  /* v152 — 전체 아이템 추천의 부위·분류 라벨(목표 티어 역할 라벨과 무관) */
  function priceAllRoleLabel(it, goalKey) {
    var nm = String((it && it.name) || "");
    var grp = priceGroupKey(it && it.group);
    if (grp === "시드링") return "무료 선택권(Lv.4)";
    if (/^에테르넬/.test(nm)) return "에테르넬";
    if (/^아케인셰이드/.test(nm)) return "아케인";
    if (/^앱솔랩스/.test(nm)) return "앱솔";
    if (grp === "칠흑") return "칠흑";
    if (grp === "여명") return "여명";
    if (grp === "광휘") return "광휘";
    if (grp === "카루타") return "카루타";
    var r = priceRole(nm, goalKey || "challenger");
    /* v172 — 일반 월드도 전체 아이템을 추천하므로 «목표 밖» 라벨 대신 분류 이름을 그대로 보여요 */
    if (r && r.label && r.label !== "목표 밖") return r.label;
    return grp || (r && r.label) || "기타";
  }
  /* ══ v214 — 기간제 아이템 추천 (부티크 보스용 칭호 30일 · 블랙 하트 20일) ══════════
   *  · api.itemprice.kr 시세표에 없는 품목 → 시세표에 조회되면 실거래를 쓰고,
   *    미조회면 참고가(부티크 26억 · 블랙 하트 17.6억)를 쓰고 직접 수정할 수 있어요.
   *  · 스펙 상승은 보스 세팅 프리셋 기준 순수 옵션 차이(C5_SPEC.periodic)로 계산해요 — 전직업 공통.
   *  · 30일·20일 기간제 배지로 영구 장비와 구분해요. */
  var PRICE_PERIOD_KEY = "c5c_price_period_v1";
  var PERIOD_DEF = {
    title: { key: "title", name: "부티크 보스용 칭호", tag: "30일 기간제", label: "칭호", days: 30, refEok: 26,
      optTxt: "보스 몬스터 데미지 +30% · 방어율 무시 +30% · 공격력/마력 +30" },
    heart: { key: "heart", name: "블랙 하트", tag: "20일 기간제", label: "기계심장", days: 20, refEok: 17.6,
      optTxt: "블랙 하트 고정옵(올스탯 +10 · HP +100 · 공/마 +77 · 방무 +30% · 보공 +30%, 잠재·에디·스타포스 없음)" }
  };
  function periodPriceSaved() {
    var s = null;
    try { s = C5._read(PRICE_PERIOD_KEY, null); } catch (e) { s = null; }
    return (s && typeof s === "object") ? s : {};
  }
  function periodPriceSave(key, eok) {
    var s = periodPriceSaved();
    if (eok != null && isFinite(Number(eok)) && Number(eok) >= 0) s[key] = Math.round(Number(eok) * 100) / 100;
    else delete s[key];
    try { C5._write(PRICE_PERIOD_KEY, s); } catch (e) {}
  }
  function periodPriceOf(key, def, items) {
    var re = key === "title" ? /부티크.*칭호|칭호.*부티크/ : /^(손상된\s*)?블랙\s*하트$/;
    for (var i = 0; i < (items || []).length; i++) {
      var it = items[i] || {};
      if (re.test(String(it.name || "")) && num(it.meso, 0) > 0) {
        return { eok: num(it.meso, 0) / 1e8, live: true, override: false, name: String(it.name || "") };
      }
    }
    var saved = periodPriceSaved(), ov = saved[key];
    var hasOv = (ov != null && ov !== "" && isFinite(Number(ov)));
    return { eok: hasOv ? Math.max(0, Number(ov)) : def.refEok, live: false, override: hasOv, name: def.name };
  }
  function buildPeriodicUnits(spec, items, budget) {
    var S = root.C5_SPEC;
    if (!S || typeof S.periodic !== "function") return [];
    var pg = null;
    try { pg = S.periodic(); } catch (e) { pg = null; }
    if (!pg) return [];
    var out = [], keys = ["title", "heart"];
    for (var k = 0; k < keys.length; k++) {
      var key = keys[k], def = PERIOD_DEF[key], pp = pg[key];
      if (!pp || !pp.eff) continue;
      var pr = periodPriceOf(key, def, items);
      var gain = num(pp.eff.conv, 0), pct = num(pp.eff.pct, 0);
      /* v241 — 실제로 도움이 되는 기간제만 추천에 넣어요. 옵션을 비교해 이득이 없으면(gain ≤ 0.0001) 빼요.
         · 사용자 2026-12-31: 「보스용 칭호는 매번 이름이 다르니깐 옵션 확인해서 적용하고」 — MYSTERY SPELL 같이
           같은 옵션의 칭호를 쓰고 있으면 부티크 보스용 칭호는 환산 +0으로 목록에 끼어들지 않아요. */
      if (!(gain > 0.0001)) continue;
      var gTxt = (gain >= 0 ? "환산 +" : "환산 −") + comma(Math.round(Math.abs(gain)))
        + " · 최종뎀 " + (pct >= 0 ? "+" : "−") + (Math.round(Math.abs(pct) * 100) / 100).toFixed(2) + "%";
      var sub;
      if (key === "title") {
        /* v215 — «대비» 뒤에는 새 칭호 총 옵션이 아니라 현재 칭호 대비 순수 차이(new − old)를 적어요 */
        var tdiff = (pg.title && pg.title.diffText) || "";
        if (pg.curTitle) {
          sub = tdiff ? ("현재(" + pg.curTitle + ") 대비 · " + tdiff + " · 380% 방어율 기준")
            : ("현재(" + pg.curTitle + ")와 옵션 차이 없음 · 380% 방어율 기준");
        } else {
          sub = "현재 칭호 없음 → 교체 · 부티크 보스용 칭호 옵션 · " + (tdiff || def.optTxt) + " · 380% 방어율 기준";
        }
        if (gain <= 0.0001) sub += " — 이미 같거나 더 좋은 칭호를 착용 중이에요";
      } else {
        sub = (pg.curHeart ? ("현재 " + pg.curHeart + " → 교체") : "기계 심장 미착용 → 교체") + " · " + def.optTxt + " · 380% 방어율 기준";
        if (gain <= 0.0001) sub += " — 이미 더 좋은 기계 심장을 착용 중이에요";
      }
      out.push({
        kind: "item", group: "period", periodic: true, periodKey: key,
        title: def.name + " (" + def.days + "일)", name: def.name, item: null,
        periodTag: def.tag, label: def.label, icon: itemIconUrlOf(def.name, null),
        mode: "period", est: false, liveBuy: false,
        eok: pr.eok, priceLive: !!pr.live, priceOverride: !!pr.override,
        priceText: (pr.live ? "" : (pr.override ? "내 가격 " : "참고 ")) + fmtEokNum(pr.eok),
        gain: gain, gainSrc: "calc", gainText: gTxt, pct: pct,
        eff: (gain > 0.0001 && pr.eok > 0) ? gain / pr.eok : null,
        subNote: sub, pri: 8,
        aff: budget > 0 ? (pr.eok <= budget + 1e-9) : null
      });
    }
    return out;
  }
  function buildPriceUnits(st, goal) {
    var d = (st && st.data) || {};
    /* v130 — 시세표와 «같은 배열»(시드링 한 줄로 합침)을 쓴다 → 같은 링의 가격이 두 곳에서 달라지지 않는다 */
    var items = priceItemsOf(d);
    var budget = Math.max(0, num(st && st.budget, 0));
    var goalKey = goal ? String(goal.key || "") : "";
    var adv = buildPriceAdvice({ budgetEok: budget, items: items, goalKey: goalKey });
    var spec = buildPriceSpec(items);
    var jobCat = curJobCategory();
    var eqList = curEquippedList();
    var evMode = activePriceEventMode();
    /* ★ Lv.200 미만(5차 전직 전) 무장비 직은 환산·스타포스·헥사 값이 의미가 없다
       (P0 · 2026-12-17 트랙2) — 엔진이 적은 표본으로 환산을 만들어 스펙 상승이 과대하게 보였어요.
       가격은 그대로 보여 주고, 환산 배율과 환산 기반 추천만 꺼요. */
    var charLv0 = 0;
    try { charLv0 = num(C5._charLevel(), 0); } catch (eLv) { charLv0 = 0; }
    if (!charLv0) {
      try {
        var cd0 = curCharData();
        charLv0 = num(cd0 && (cd0.level || (cd0.basic && cd0.basic.character_level)), 0);
      } catch (eLv2) { charLv0 = 0; }
    }
    var specLow = (charLv0 > 0 && charLv0 < 200);
    if (specLow) spec = { ready: false, lowLevel: true, level: charLv0 };
    var units = [], i, j;
    var evUnits = buildEventUpgradeUnits(evMode, eqList, goalKey);
    var convScale = (spec && spec.ready && spec.conv > 0) ? charSpecScale(spec.conv) : 1;
    for (i = 0; i < evUnits.length; i++) {
      if (convScale !== 1 && evUnits[i].gain > 0) {
        evUnits[i].gain = Math.max(10, Math.round(evUnits[i].gain * convScale));
        evUnits[i].eff = (evUnits[i].eok > 0) ? (evUnits[i].gain / evUnits[i].eok) : null;
      }
      units.push(evUnits[i]);
    }
    var jsStat = curJobStatInfo();
    var finishedMap = (d && d.finished) ? d.finished : null;
    /* v241 — 세트 효과 변동용 기준(스펙 효율 채널의 현재 스탯·환산) — 후보마다 다시 계산하지 않고 한 번만 */
    var setCtx = null;
    try { setCtx = (spec && spec.ready && root.C5_SPEC && typeof root.C5_SPEC.eff === "function") ? (root.C5_SPEC.eff({}) || null) : null; } catch (eSET) { setCtx = null; }
    var setCounts0 = [];
    if (setCtx && eqList && eqList.length) { for (i = 0; i < PRICE_SETS.length; i++) setCounts0.push(priceSetCount(eqList, PRICE_SETS[i])); }
    else setCtx = null;
    var setCache = {};
    /* ★ v152 — 추천을 «전체 아이템» 기준으로: 목표 티어 컷(cap.chilheuk·skip·구매 순서)을 없애고
       시세표의 모든 장비(에테르넬·아케인·여명·칠흑·광휘·시드링·기타 장비 …)를 직작·완작 구매 둘 다 후보로 낸다.
       현재 장착보다 스펙이 오르는 후보만 남기고, 정렬은 순수 억당 효율 내림차순(priceItemUnits). */
    var allItems = [];
    var ALLOW_GRP = { "에테르넬": 1, "아케인셰이드": 1, "여명": 1, "칠흑": 1, "시드링": 1, "기타": 1, "광휘": 1 };
    for (i = 0; i < items.length; i++) {
      var itAll = items[i] || {};
      var grpAll = priceGroupKey(itAll.group);
      if (!ALLOW_GRP[grpAll]) continue;             /* 조각·재화 · 구 세트(앱솔·카루타) 제외 */
      if (!(num(itAll.meso, 0) > 0)) continue;
      var nmAll = String(itAll.name || "");
      if (!nmAll) continue;
      if (/^솔 에르다/.test(nmAll)) continue;
      if (!itemSlotKey(nmAll)) continue;            /* 부위 불명(무기류) 제외 */
      allItems.push(itAll);
    }
    for (i = 0; i < allItems.length; i++) {
      var itC = allItems[i];
      var nmC = String(itC.name || "");
      var isSeedC = isSeedRingName(nmC);
      var opts = priceSpecOptions(itC, goalKey, evMode, finishedMap);
      var slotKey = itemSlotKey(nmC);
      var curSlotG = equippedSlotBaseGain(slotKey, eqList);
      var curSlotTxt = equippedSlotLabel(slotKey, eqList);
      var roleLblC = priceAllRoleLabel(itC, goalKey);
      /* v241 — 교체할 때 세트 개수가 바뀌면 그 옵션 변동(환산)을 같이 더해요(전직업 공통 · 시드링 제외) */
      var setD = null;
      if (setCtx && !isSeedC) {
        var scKey = slotKey + "|" + nmC;
        if (!Object.prototype.hasOwnProperty.call(setCache, scKey)) setCache[scKey] = priceSetDeltaFor(eqList, slotKey, nmC, setCtx, setCounts0);
        setD = setCache[scKey];
      }
      var setConv = setD ? num(setD.conv, 0) : 0;
      for (j = 0; j < opts.length; j++) {
        var o = opts[j];
        if (isFilteredByJobOrEquip(itC, o.star, jobCat, eqList, o.potRank)) continue;
        var rawGain = num(o.gain, 0) * num(o.mult, 1);
        var netGain = rawGain - curSlotG + setConv;
        /* 현재 장착 장비 대비 스펙이 오르는 후보만 (시드링은 무료 선택권이라 반지 교체 계산 없이 그대로) */
        if (!isSeedC && !(netGain > 0)) continue;
        if (netGain <= 0) netGain = rawGain;
        var gain = Math.max(1, Math.round(netGain * convScale));
        /* 범위(22성 21~27%)는 가운데 값으로 효율을 낸다 */
        var effBase = o.range ? (o.range[0] + o.range[1]) / 2 : o.eok;
        var candTitle = String(o.title || "")
          .replace("(9%)", "(" + jsStat.p1 + ")")
          .replace("(15%)", "(" + jsStat.p2 + ")")
          .replace("(21%)", "(" + jsStat.p3 + ")")
          .replace("(21~27%)", "(" + jsStat.p3 + "~" + jsStat.p4.replace(/^[A-Z가-힣]+\s*/, "") + ")");
        units.push({
          kind: "item", group: "all",
          title: candTitle, name: nmC, item: itC,
          curSlotTxt: isSeedC ? "" : curSlotTxt,
          icon: itemIconUrlOf(nmC, eqList), label: roleLblC, req: false,
          mode: o.mode || (o.liveBuy ? "buy" : (o.est ? "craft" : "price")),
          eok: o.eok, sfEok: num(o.sfEok, 0), potEok: num(o.potEok, 0), potEokMax: num(o.potEokMax, 0),
          liveBuy: !!o.liveBuy, sampleN: num(o.sampleN, 0),
          addNote: o.addNote || "", altMode: o.altMode || "", altEok: num(o.altEok, 0),
          range: o.range || null, est: !!o.est, star: num(o.star, 0), potRank: num(o.potRank, 0), gain: gain, gainSrc: "est",
          eff: (effBase > 0 && gain > 0) ? gain / effBase : null, pri: 5,
          setNote: (setD && setD.note) ? setD.note : "",
          aff: budget > 0 ? (o.eok <= budget + 1e-9) : null
        });
      }
    }
    /* v214 — 기간제 아이템(부티크 보스용 칭호 30일 · 블랙 하트 20일) 을 추천 목록에 함께 담아요 */
    var perUnits = [];
    try { perUnits = buildPeriodicUnits(spec, items, budget); } catch (ePer) { perUnits = []; }
    for (i = 0; i < perUnits.length; i++) units.push(perUnits[i]);
    if (spec.ready) {
      for (i = 0; i < spec.gear.length; i++) {
        var g = spec.gear[i];
        units.push({ kind: "star", group: "eff", title: g.name + " " + g.from + "→" + g.to + "성",
          name: g.name, sub: "스타포스 " + g.from + "→" + g.to + "성",
          eok: g.costEok, eff: g.eff, gain: g.gain, gainSrc: "calc",
          pri: 0, aff: budget > 0 ? (g.costEok <= budget + 1e-9) : null });
      }
      for (i = 0; i < spec.hexaList.length; i++) {
        var hx = spec.hexaList[i];
        units.push({ kind: "hexa", group: "eff", title: hx.name + " Lv." + hx.from + "→" + hx.to, name: hx.name,
          sub: "6차 코어 Lv." + hx.from + "→" + hx.to + " · 조각 " + hx.piece + "개" + (hx.sole ? " · 기운 " + hx.sole : ""),
          eok: hx.costEok, eff: hx.eff, gain: hx.gain, gainSrc: "calc",
          pri: 0, aff: (budget > 0 && hx.costEok > 0) ? (hx.costEok <= budget + 1e-9) : null });
      }
    }
    /* 1순위 보조무기 — 시세표(노작)에 없어요. 추천 목록에서 빠지면 '1순위가 없다'처럼 보인다(P1 · 2026-12-17)
       · 가격은 시장에 따라 달라 앱이 정하지 않는다 → '시세표 밖'으로 두고 완작·직작 택일을 적는다 */
    var hasSubRow = false;
    for (i = 0; i < units.length; i++) if (units[i] && units[i].name === "레전드리 보조무기") { hasSubRow = true; break; }
    /* v152 — 이미 레전드리 보조무기(버츄스 메달 등)를 착용 중이면 «레전드리 보조무기» 시세표 밖 줄을 또 추천하지 않는다 */
    var hasLegendSub = false;
    for (i = 0; i < eqList.length; i++) {
      var eqS = eqList[i] || {};
      var sSlot = String(eqS.slot || ""), sNm = String(eqS.name || "");
      var sPg = String(eqS.potGrade || eqS.pot_grade || eqS.pot || "");
      if ((/보조무기/.test(sSlot) || /보조무기/.test(sNm) || /메달|마도서|포스실드/.test(sNm)) && /레전/.test(sPg)) { hasLegendSub = true; break; }
    }
    if (!hasSubRow && !hasLegendSub) {
      units.push({ kind: "item", group: "buy", title: "레전드리 보조무기 (완작 구매 또는 노작+직작)",
        name: "레전드리 보조무기", item: null, label: "보조", req: true, priceUnknown: true,
        eok: 0, est: false, liveBuy: false, gain: null, gainSrc: "est", eff: null, pri: 1, star: 0 });
    }
    /* Lv.200 미만 — 환산 기반 숫자를 지우고 ‘가격만’ 보여 준다 */
    if (specLow) {
      for (i = 0; i < units.length; i++) {
        units[i].gain = null; units[i].eff = null; units[i].lowLevel = true;
        if (units[i].gainSrc === "calc") units[i].gainSrc = "est";
      }
    }
    /* ★ «도전자» 장비 = 챌린저스 전용(시즌 종료 회수) — 일반 월드·미착용에서는 1~3순위에 고정 노출하지 않는다
       (v137 · 2026-12-18 뮤즈 v136 점검 P1 «아이템 추천 1~3순위가 도전자 장비»)
       · 일반 월드: 아예 빼고 남은 후보로 순위를 매긴다 (그 캐릭터에 사도 회수되는 장비)
       · 미착용(장비 조회 전): 지우지는 않되 효율 순위에서 빼고 «챌린저스 전용» 칩을 붙인다 */
    var gwNow = false;
    try { gwNow = !!c5GeneralWorld(); } catch (eGw) { gwNow = false; }
    var hasGearNow = !!(eqList && eqList.length);
    units = priceDropChallengerUnits(units, gwNow, hasGearNow);
    /* 효율(억당 환산) 내림차순 — 효율을 못 내는 줄은 뒤로 */
    units.sort(function (a, b) {
      var ea = (a.eff == null) ? -1 : a.eff, eb = (b.eff == null) ? -1 : b.eff;
      if (eb !== ea) return eb - ea;
      if ((a.pri || 9) !== (b.pri || 9)) return (a.pri || 9) - (b.pri || 9);
      return (a.eok || 0) - (b.eok || 0);
    });
    return { adv: adv, spec: spec, units: units, budget: budget, goalKey: goalKey, items: items,
      evMode: evMode, evCount: evUnits.length, specLow: specLow, charLevel: charLv0 };
  }
  function priceAffTag(aff, eok, budget) {
    if (aff === null || aff === undefined) return "";
    if (aff) return ' <span class="c5p-tag ok">예산 내</span>';
    return ' <span class="c5p-tag no">' + esc(fmtEokNum(Math.max(0, num(eok, 0) - num(budget, 0)))) + " 부족</span>";
  }
  function priceGainText(u) {
    if (u.gain == null || !(u.gain > 0)) return "스펙 상승 —";
    return "장비 환산 +" + comma(Math.round(u.gain)) + (u.gainSrc === "est" ? " (추정)" : "");
  }
  function renderPriceUnitRow(u, budget, goalKey) {
    var prTxt;
    if (u.priceText) prTxt = u.priceText;
    else if (u.priceUnknown) prTxt = "시세표 밖";
    else if (u.est) prTxt = (u.range ? "약 " + fmtEokNum(u.eok) + "~" + fmtEokNum(u.range[1]) : "약 " + fmtEokNum(u.eok));
    else if (u.liveBuy) prTxt = esc(fmtEokNum(u.eok));
    else if (u.kind === "item" && u.item) prTxt = priceDisplayOf(u.item);
    else prTxt = (u.eok > 0 ? esc(fmtEokNum(u.eok)) : "-");
    var effTxt = (u.eff == null) ? "억당 —" : "억당 +" + (Math.round(u.eff * 10) / 10);
    var sub = "";
    if (u.subNote) sub = u.subNote;
    else if (u.priceUnknown) sub = "시세표에 없는 품목 — 완작 구매와 직작 중 <b>하나만</b> (둘 다하면 두 번 지출)";
    else if (u.kind === "item") {
      if (u.liveBuy) {
        var sn = u.sampleN || 1;
        sub = (sn === 1 ? "⚠ 표본 1건 실거래(참고용) × 1.1" : (sn < 3 ? "⚠ 표본 " + sn + "건(참고용) 중앙값 × 1.1" : ("완작 실거래 " + sn + "건 중앙값 × 1.1"))) +
          " (윗잠 2줄+" + (u.addNote ? " · " + u.addNote : "") + ")";
        if (u.altMode === "craft" && u.altEok > u.eok) {
          sub += " · 직작(" + fmtEokNum(u.altEok) + ")보다 약 " + fmtEokNum(u.altEok - u.eok) + " 저렴";
        }
      } else if (u.est) {
        var potTxt = u.potEokMax ? (fmtEokNum(u.potEok) + "~" + fmtEokNum(u.potEokMax)) : fmtEokNum(u.potEok);
        sub = "노작 " + priceDisplayOf(u.item)
          + (u.sfEok ? " + 강화 " + fmtEokNum(u.sfEok) : "")
          + (u.potEok ? " + 옵션 " + potTxt : "")
          + " (기댓값)";
        if (u.altMode === "buy" && u.altEok > u.eok) {
          sub += " · 완작 " + (u.sampleN || 1) + "건×1.1(" + fmtEokNum(u.altEok) + ")보다 약 " + fmtEokNum(u.altEok - u.eok) + " 저렴";
        }
      } else {
        sub = "실거래가";
      }
      if (u.curSlotTxt && !u.subNote) {
        sub = "현재 착용: " + u.curSlotTxt + " → 교체 · " + sub;
      }
    } else {
      sub = u.sub || "";
    }
    /* v241 — 세트 개수가 바뀌는 교체면 그 변동을 카드 부제에 붙여요(예: 세트 변동: 도전자 7→6셋 (−576) / 아케인 1→2셋 (+576) · 합계 0) */
    if (u.setNote) sub += (sub ? " · " : "") + u.setNote;
    var icoSrc = u.icon || itemIconUrlOf(u.name || "", null);
    var icoHtml = icoSrc ? '<img class="c5p-ico" src="' + esc(icoSrc) + '" alt="">' : "";
    var step = (u.step != null && u.step !== 0) ? u.step : (u.req ? priceBuyStep(u.name, goalKey) : 0);
    return '<div class="c5p-row c5p-up-item">' + icoHtml + '<span class="nm" title="' + esc((u.title || u.name || "") + (u.est ? " · 노작 실거래가 + 강화·잠재 기댓값" : "")) + '">' +
      esc(u.title || u.name || "-") +
      (u.periodTag ? ' <span class="c5p-tag period">' + esc(u.periodTag) + "</span>" : "") +
      (u.evTag ? ' <span class="c5p-tag ev">' + esc(u.evTag) + "</span>" : "") +
      (u.challengerOnly ? ' <span class="c5p-tag no" title="챌린저스 월드 전용 — 시즌이 끝나면 회수되는 장비예요">챌린저스 전용</span>' : "") +
      (u.kind === "item" ? (u.mode === "buy" || u.liveBuy ? ' <span class="c5p-tag buy">완작 구매</span>' : ((u.mode === "craft" || (u.est && !u.evTag)) ? ' <span class="c5p-tag craft">직작</span>' : (u.est ? ' <span class="c5p-tag craft">직작</span>' : (u.item ? ' <span class="c5p-tag buy">시세</span>' : "")))) : "") +
      (u.req ? ' <span class="c5p-tag req">필수</span>' : "") +
      (step ? ' <span class="c5p-tag step">' + step + "순위</span>" : "") +
      (u.kind === "item" ? ' <span class="c5p-tag">' + esc(u.label || "") + "</span>" : "") +
      '<span class="c5p-metrics"><span class="m pr2">' + esc(prTxt) + "</span>" +
      '<span class="m gn">' + esc(u.gainText != null ? u.gainText : priceGainText(u)) + "</span>" +
      '<span class="m ef">' + esc(effTxt) + "</span></span>" +
      '<span class="c5p-sub">' + esc(sub) + "</span>" +
      (u.periodic ? '<span class="c5p-peditwrap"><span class="c5p-pedlb">' + (u.priceLive ? "실거래가" : "참고가(미조회)") + '</span><input type="number" class="c5p-pedit" data-pk="pedit" data-pkey="' + esc(u.periodKey) + '" value="' + esc(String(Math.round(num(u.eok, 0) * 100) / 100)) + '" inputmode="decimal" min="0" step="0.5" aria-label="' + esc(u.name) + ' 가격(억)"><span class="c5p-pedlb">억</span></span>' : "") +
      "</span>" +
      priceAffTag(u.aff, u.eok, budget) + "</div>";
  }

  /* ── 추천 목록 — v152: 전체 아이템 · 직작·완작 포함 · 순수 억당 효율 내림차순 ──
     · 목표 티어 컷 필터·구매 순서(buyStepRank) 묶음 정렬·같은 이름/부위 1줄 추리기를 없앴어요
     · 직작·완작·18성·22성·에디 단계를 모두 각자의 후보로 두고 효율이 높은 순서로 보여 줘요 */
  /* v242 — 같은 (아이템 이름 · 성수) 후보의 묶음 키(중복 제거용)
     · 사용자 2026-12-31: 「왜비슷한아아탬이중복으로뜨냐」 — 18성 커포링 유니크 2줄 · 유니크 2줄·에디 1줄 · 레전 2줄 … 이
       같은 (이름, 성수)로 여러 줄 나오면 그중 «억당 효율»이 가장 높은 한 줄만 남겨요
     · 18성과 22성은 성수가 달라 따로 남아요 · 시드링·기간제(블랙 하트·부티크 칭호)는 자기 키 그대로 */
  function priceDedupeKey(u) {
    if (!u) return "";
    if (u.periodic) return "period:" + String(u.periodKey || u.name || "");
    var nm = String(u.name || "").replace(/\s+/g, " ").trim();
    if (!nm) return "";
    if (isSeedRingName(nm)) return "seed:" + nm;
    return nm + "|" + num(u.star, 0) + (u.priceUnknown ? "|req" : "");
  }
  function priceItemUnits(units, goalKey) {
    var out = [], i;
    for (i = 0; i < (units || []).length; i++) if (units[i] && units[i].kind === "item") out.push(units[i]);
    out.sort(function (a, b) {
      var ea = (a.eff == null) ? -1 : a.eff, eb = (b.eff == null) ? -1 : b.eff;
      if (eb !== ea) return eb - ea;
      var ka = (num(a.star, 0) === 22 ? 0 : 1), kb = (num(b.star, 0) === 22 ? 0 : 1);
      if (ka !== kb) return ka - kb;
      return (a.eok || 0) - (b.eok || 0);
    });
    /* v242 — (이름 · 성수)마다 억당 효율이 가장 높은 첫 줄만 남겨요 */
    var seen = {}, ded = [];
    for (i = 0; i < out.length; i++) {
      var key = priceDedupeKey(out[i]);
      if (key && Object.prototype.hasOwnProperty.call(seen, key)) continue;
      if (key) seen[key] = 1;
      ded.push(out[i]);
    }
    return ded;
  }
  /* 목표 구매 순서(1~5) — c5_goal.js GUIDE 를 그대로 써요. '2-1'처럼 갈래 번호가 올 수 있다 */
  function priceBuyStep(name, goalKey) {
    try {
      if (root.C5_GOAL && typeof root.C5_GOAL.buyStep === "function") {
        var v = root.C5_GOAL.buyStep(name, goalKey);
        return (v === 0 || v === "0" || v == null) ? 0 : v;
      }
    } catch (e) {}
    return 0;
  }
  function priceGuideOf(goalKey) {
    try {
      if (root.C5_GOAL && typeof root.C5_GOAL.guide === "function") return root.C5_GOAL.guide(goalKey);
    } catch (e) {}
    return null;
  }
  function stripTags(s) { return String(s == null ? "" : s).replace(/<[^>]*>/g, ""); }
  /* v242 — 하드 힐데 보스컷 배율 100% 이상인가 (보스컷 표와 같은 값: C5_SPEC.cutBadge('힐데','하드').ratioRaw ≥ 1)
     · 사용자 2026-12-31: 「아이템루트 구매순서빼버려」 → 「하드힐데컷 100퍼넘기면 안뜨개하자」
     · 참이면 아이템 탭의 «🧭 구매 순서» 플로우와 «🎯 일자별 아이템 루트»를 숨겨요(c5_tab_rest.js 의 hardHildeCutDone 과 같은 기준)
     · 일반 월드 · 스펙 미계산 · 컷 없음 → false (숨기지 않고 그대로 보여요) */
  function priceHardHildeDone() {
    try {
      var S = root.C5_SPEC;
      if (!S || typeof S.cutBadge !== "function") return false;
      if (typeof S.ready === "function" && !S.ready()) return false;
      var c = S.cutBadge("힐데", "하드");
      if (!c) return false;
      return num(c.ratioRaw != null ? c.ratioRaw : c.ratio, 0) >= 1;
    } catch (e) { return false; }
  }
  /* 구매 순서·주의 블록 — 목록 위에 한 줄, 주의사항은 접어서 */
  function renderPriceGuideHtml(goalKey) {
    var G = priceGuideOf(goalKey);
    if (!G || !G.order || !G.order.length) return "";
    var h = [], i;
    /* v242 — «🧭 구매 순서» 플로우 블록은 하드 힐데 배율 100% 이상이면 숨겨요.
       «▸ 구매·코인 기준 상세 보기» 아코디언(tail)은 그대로 보여요. */
    if (!priceHardHildeDone()) {
      h.push('<div class="c5p-order"><span class="lb">🧭 구매 순서</span><span class="ch">');
      for (i = 0; i < G.order.length; i++) {
        var o = G.order[i];
        if (i) h.push('<i>→</i>');
        h.push('<b>' + o.n + (o.sub ? '-' + o.sub : '') + '</b> ' + String(o.t || "") +
          (o.d ? ' <span class="q" title="' + esc(stripTags(o.d)) + '">?</span>' : ""));
      }
      h.push('</span></div>');
    }
    /* ★ 구매·코인 기준 «상세» 는 기본 접힘 (v138 · 사용자 화면 지적)
       증상: 🧭 구매 순서 박스 밑에 «보조무기 상자=노작» 줄 + 레벨·여명·마깃안·시드링·코인 계산 여러 줄이
         그대로 펼쳐 있어, 정작 사야 할 추천 아이템 목록이 화면 아래로 밀렸어요.
       처치: 그 설명은 <details> 아코디언으로 접고, 🧭 구매 순서 바로 아래에 목록이 오게 해요.
         (문구는 그대로 — 펼치면 전부 읽을 수 있어요) */
    var tail = [];
    var hasSubOrder = false;
    for (i = 0; i < G.order.length; i++) if (String(G.order[i].t || "").indexOf("보조무기") >= 0) { hasSubOrder = true; break; }
    if (hasSubOrder) {
      tail.push('<div class="c5p-note">· <b>보조무기 — 블랙 보조 상자 = 노작 · 기본 장착용</b>(교환 불가). 레전드리·유니크는 <b>따로 구매·직작</b>으로 올려요 — 상자 자체는 완작이 아니에요.</div>');
    }
    if (G.notes && G.notes.length) {
      tail.push('<div class="c5p-caution"><div class="c5p-note">');
      for (i = 0; i < G.notes.length; i++) {
        if (i) tail.push('<br>');
        tail.push(G.notes[i]);
      }
      tail.push('</div></div>');
    }
    if (tail.length) {
      h.push('<details class="c5p-acc" data-pk="orderdetail"><summary>구매·코인 기준 상세 보기</summary>'
        + '<div class="c5p-accd">' + tail.join("") + '</div></details>');
    }
    return h.join("");
  }

  /* ── 추천 블록 — 처음엔 효율 상위 5개, 넘으면 [더보기 (+5개)] + 스크롤 ── */
  function renderPriceAdviceHtml(st, goal) {
    /* v172 — 일반 월드 캐릭터도 아이템 추천을 받아요(사용자 지시 2026-12-21 «일반월드캐릭터여도 아이템추천받게해줘»).
       챌린저스 전용인 «구매 순서·코인 계획» 안내만 빼고, 전체 아이템 억당 효율 추천·다음 스펙업 추천은 그대로 보여요. */
    var gwName = c5GeneralWorld();
    st = st || { budget: 0, data: null };
    var cleanSt = { budget: 0, data: st.data, loading: st.loading, reveal: st.reveal };
    var P = buildPriceUnits(cleanSt, goal);
    var goalKey = P.goalKey, adv = P.adv;
    var itemUnits = priceItemUnits(P.units, goalKey);
    var reveal = Math.max(5, int(st && st.reveal, 5));
    var h = [], i;

    h.push('<div class="c5p-h">🎯 추천 아이템 <span class="c5p-sub">전체 아이템 · 직작·완작 포함 · 억당 효율순</span></div>');
    if (gwName) {
      h.push('<div class="c5c-note">🌐 <b>일반 월드</b> — 지금 착용 장비에서 <b>스펙이 오르는 후보</b>를 옥션·직접 파밍 기준으로 골라 <b>억당 효율순</b>으로 보여요. 위 <b>⭐ 샤타포스·🎲 미라클</b> 기준 토글로 <b>내 장비 직작</b>(별 달기·윗잠 등업) 기대비용도 보고, 챌린저스 전용 구매 순서·코인 계획만 빼요. 칠흑·여명·에테르넬·아케인·시드링 모두 그대로 추천해요.</div>');
    } else {
      h.push(renderPriceGuideHtml(goalKey));
    }
    /* Lv.200 미만 — 환산·스펙 상승·억당 효율이 의미가 없다 (5차 전직 전) */
    if (P.specLow) {
      h.push('<div class="c5c-warn">ℹ Lv.' + comma(P.charLevel) + ' 직업 — <b>5차 전직 전</b>이라 환산·스펙 상승·억당 효율은 계산하지 않았어요. 아래는 <b>가격과 구매 순서</b>만 보세요(Lv.200 이후에 환산이 같이 나와요).</div>');
    }
    /* 샤타/미라클 후보 0 — 안내는 renderPriceHtml 의 토글 바로 아래 한 곳에서만 한다 (P1 · v124)
       · 전에는 여기서도 같은 말을 다른 문장으로 또 해서 "후보 없음"과 "위 목록은 평시"가 두 번 겹쳤다 */

    if (!itemUnits.length) {
      if (!P.items.length) {
        h.push('<div class="c5c-note"><b>✨ 추천받기</b>를 누르면 전체 아이템 중 스펙이 오르는 추천을 골라 드려요.</div>');
      } else {
        h.push('<div class="c5c-note">· 전체 아이템 중 지금 장착보다 스펙이 오르는 후보가 없어요 — 시세 새로고침이나 직업·장비 확인 후 다시 봐 주세요.</div>');
      }
      if (adv.missing.length) h.push('<div class="c5c-note">· 시세표 밖: ' + esc(adv.missing.join(" · ")) + "</div>");
      return h.join("");
    }

    var top = itemUnits.slice(0, reveal);
    /* v241 — v214 에서 기간제(부티크 보스용 칭호 · 블랙 하트)를 이득과 무관하게 목록 끝에 늘 붙였던 강제 루프를 없앴어요.
       · 이제 기간제도 다른 후보와 같은 기준(실제 스펙·환산 이득 > 0)으로만 목록에 들어와요. */
    var isScroll = reveal > 5;
    var hasMore = itemUnits.length > reveal;
    h.push('<div class="c5p-scroll-wrap">');
    h.push('<div class="c5p-list' + (isScroll ? " scroll" : "") + '">');
    for (i = 0; i < top.length; i++) h.push(renderPriceUnitRow(top[i], 0, goalKey));
    if (hasMore) {
      /* v269 — «전체 N개 보기» 는 목록 스크롤 영역 안 맨 아래 정상 플로우의 가벼운 중앙 텍스트 버튼(겹침 0) */
      h.push('<button type="button" class="c5p-morelink" data-pk="more">▾ 전체 ' + itemUnits.length + '개 보기</button>');
    }
    h.push("</div>");
    if (isScroll) h.push('<div class="c5p-scroll-fade" data-pk="fade">▾ 아래로 스크롤해서 더 보기</div>');
    h.push("</div>");
    h.push('<button type="button" class="c5p-closebtn" data-pk="close">× 닫기</button>');
    /* 무료 시드링 — 실버(1만점) 티어 보상 '특수반지 Lv.4 선택권'. 구매 추천에서 뺐다(P0)
       · v130: «시세표 시드링 줄과 같은 숫자»를 여기에도 적는다 — 두 곳 숫자가 달라 보이던 문제 */
    h.push('<div class="c5c-note">' + (gwName ? '· 시드링(리레·컨티)은 <b>옥션 시세</b> 그대로예요'
        : '· 시드링(리레·컨티)은 <b>실버 1만점 특수반지 Lv.4 선택권</b>으로 <b>무료</b> — 두 번째 링이 필요할 때만 구매')
      + (priceRingSummary(P.items) ? '<br>· 시세표 시드링 줄과 <b>같은 값</b>(Lv.4 기준·한 줄로 합침): <b>' + esc(priceRingSummary(P.items)) + '</b>' : '')
      + '<br>· 완작 표기는 <b>18성 유니크/레전드리</b>를 구분해 적었어요 — 최종 템 세팅 표의 성수·잠재와 같은 기준<br>'
      + '· 가격: 완작 실거래 줄만 <b>가위 30% 이하 매물 제외 · 중앙값 × 1.1(관세)</b> · 시세표(노작)와 시드링은 <b>Lv.4 실거래가 그대로</b></div>');
    if (adv.missing.length) h.push('<div class="c5c-note">· 시세표 밖(구매·직작으로 잡음): ' + esc(adv.missing.join(" · ")) + "</div>");
    return h.join("");
  }

  function renderPriceLoadingBox(st) {
    var pct = Math.max(0, Math.min(100, Math.round(Number((st && st.progress) || 0))));
    var stage = (st && st.stage) || "시세 서버 연결 중…";
    return '<div class="c5p-loadbox">'
      + '<div class="c5p-loadrow"><span class="c5p-loadttl">💹 아이템프라이스 시세 · 스펙업 계산</span><span class="c5p-ppct">' + pct + '%</span></div>'
      + '<div class="c5p-pbar"><div class="c5p-pfill" style="width:' + pct + '%"></div></div>'
      + '<div class="c5p-pstage">' + esc(stage) + '</div>'
      + '</div>';
  }

  function renderPriceHtml(st, goal) {
    st = st || { budget: 0, data: null, loading: false };
    var gwName = c5GeneralWorld();
    var h = ['<div class="c5c c5p">'];
    if (!st.data) {
      h.push('<div class="c5p-top" style="justify-content:center;padding:8px 0">');
      h.push('<button type="button" class="c5p-btn c5p-btn-reco" style="padding:10px 22px;font-size:13px" data-pk="reco"' + (st.loading ? " disabled" : "") + ">" +
        (st.loading ? "⏳ 불러오는 중…" : "✨ 추천받기") + "</button>");
      h.push("</div>");
      if (st.loading) h.push(renderPriceLoadingBox(st));
      if (st.error) h.push('<div class="c5c-warn">' + esc(st.error) + "</div>");
      h.push("</div>");
      return h.join("");
    }
    h.push('<div class="c5p-top">');
    h.push('<button type="button" class="c5p-btn" data-pk="load"' + (st.loading ? " disabled" : "") + ">" +
      (st.loading ? "⏳ 새로고침 중…" : "🔄 현재 시세 새로고침") + "</button>");
    var goalLabel = goal ? (goal.label || goal.tier || goal.key) : "";
    h.push(gwName
      ? '<span class="c5c-tag">' + esc(gwName) + ' · 옥션 시세 참고</span>'
      : '<span class="c5c-tag"' + (goal && goal.hint ? ' title="' + esc(goal.hint) + '"' : "") + '>목표: ' + esc(goalLabel || "미설정") + "</span>");
    h.push("</div>");
    if (st.loading) h.push(renderPriceLoadingBox(st));
    var curEv = activePriceEventMode();
    /* v216 — 샤타/미라클 토글을 일반 월드에도 연다(사용자: "다꺼로조회하면 왜 샤타나 미라클 선택못함?").
       챌린저스 전용인 구매 순서·코인 계획만 빼고, 내 착용 장비 직작(⭐ 샤타 18→21/22성 · 21→22성, 🎲 미라클)은
       두 월드 같은 로직(sfGoalCap 전체 아이템 · 전직업 공통)이에요. */
    h.push('<div class="c5p-evbar"><span class="c5p-evlbl">기준</span>'
      + '<span class="c5p-evseg" role="tablist" aria-label="기준">'
      + '<button type="button" role="tab" class="c5p-evb' + (curEv === "normal" ? " on" : "") + '" data-pk-ev="normal" aria-selected="' + (curEv === "normal" ? "true" : "false") + '">평시</button>'
      + '<button type="button" role="tab" class="c5p-evb' + (curEv === "shata" ? " on" : "") + '" data-pk-ev="shata" aria-selected="' + (curEv === "shata" ? "true" : "false") + '">⭐ 샤타포스</button>'
      + '<button type="button" role="tab" class="c5p-evb' + (curEv === "miracle" ? " on" : "") + '" data-pk-ev="miracle" aria-selected="' + (curEv === "miracle" ? "true" : "false") + '">🎲 미라클</button>'
      + "</span></div>");
    /* 이벤트 기준 설명 — '어느 방향으로 계산했는지'를 먼저 밝힌다 (P1 · 2026-12-17 v123)
       전에는 토글만 있고 방향이 없어, 샤타를 고르면 완작 구매 줄과 섭여 왜 숫자가 다른지,
       미라클을 고르면 이미 레전드리인 부위가 왜 빠졌는지 알 수 없었어요. */
    if (curEv === "shata") {
      h.push('<div class="c5c-note">· <b>⭐ 샤타포스 기준</b> — 추천에서 <b>⭐ 샤타</b> 표시가 붙은 줄(<b>내 장비를 직작</b>으로 올릴 때)은 샤타 비용·파괴율로 계산했어요. 나머지 <b>완작 구매</b> 줄은 평시 시세 그대로이니 둘 중 하나만 고르세요(내 착용 장비 직작 · 18성 미만 → 18성 · 18~20성 → 21·22성 · 21성 → 22성 · 전직업 공통).</div>');
    } else if (curEv === "miracle") {
      h.push('<div class="c5c-note">· <b>🎲 미라클 기준</b> — 추천에서 <b>🎲 미라클</b> 표시가 붙은 줄은 윗잠(주 잠재) <b>등업</b>(에픽 → 유니크 → 레전드리) 방향으로 미라클 확률을 적용했어요. 이미 레전드리인 부위는 등업 대상이 아니라 그 줄이 빠지고, 에디셔널(에디 에픽 → 유니크 등) 등업은 계산 범위 밖이에요. <b>완작 구매</b> 줄은 평시 시세 그대로예요.</div>');
    }
    /* 샤타/미라클 후보 0 — 토글 바로 아래 한 줄로만 말한다 (P1 · 2026-12-17 v124)
       · 전에는 목록 위에서 한 번, 안내문에서 또 한 번 다른 문장으로 말해 "후보 없음"과
         "위 목록은 평시"가 서로 모순처럼 보였어요. 이제 후보 수와 이유, 그리고 목록이 무엇인지를 한 곳에서 적는다 */
    if (curEv !== "normal") {
      var evNm = (curEv === "shata" ? "⭐ 샤타포스" : "🎲 미라클");
      var eqNow = [];
      try { eqNow = curEquippedList() || []; } catch (eEq) { eqNow = []; }
      var evN2 = 0;
      try { evN2 = buildEventUpgradeUnits(curEv, eqNow, (goal && goal.key) || "").length; } catch (eN) { evN2 = 0; }
      if (!eqNow.length) {
        h.push('<div class="c5c-note">· <b>' + evNm + '</b> 기준은 <b>내 캐릭터 장비</b>가 있어야 계산돼요 — 캐릭터를 등록하면 장비별 기대비용이 여기 나와요. 지금 목록은 <b>평시(구매·완작)</b> 기준이에요.</div>');
      } else if (!evN2) {
        var why2 = eventSkipReasonText(curEv, eqNow, (goal && goal.key) || "");
        /* v216 — 미라클 0부위: 윗잠이 이미 레전드리인 부위뿐이면 왜 없는지와 계산 범위(에디셔널 제외)를 같이 적어요 */
        var whyM = "";
        if (curEv === "miracle" && /이미 레전드리/.test(why2)) {
          whyM = "윗잠이 이미 레전드리인 부위는 등업 대상이 아니에요 · 이 기준은 윗잠(주 잠재) 에픽·유니크 → 레전드리 등업만 계산하고 에디셔널(에디 에픽 → 유니크 등) 등업은 범위 밖이에요";
        }
        var tail2 = whyM ? ('<b>' + esc(whyM) + '</b>')
          : ('이 조건에 걸려 빠졌어요' + ((!gwName && goal && goal.label) ? '(목표: ' + esc(goal.label) + ')' : ''));
        h.push('<div class="c5c-warn">' + evNm + ' 기준 <b>후보 0부위</b> — ' + (why2 ? '<b>' + esc(why2) + '</b> — ' : '') +
          tail2 + '. 아래 목록은 <b>평시 기준</b>이에요.</div>');
      } else {
        h.push('<div class="c5c-note">· ' + evNm + ' 기준 <b>후보 ' + evN2 + '부위</b>' +
          (curEv === "shata" ? ' — 내 착용 장비 직작 · 18성 미만 → 18성 · 18~20성 → 21·22성 · 21성 → 22성' : ' — 내 착용 윗잠 에픽·유니크 → 레전드리 등업 방향(에디셔널 제외)') + '</div>');
      }
    }

    var d = st.data;
    if (d.ok === false) h.push('<div class="c5c-warn">' + esc(d.error || "시세를 불러오지 못했어요.") + "</div>");
    var meta = [];
    var age = priceAgeDays(d.date);
    /* ★ 기준 줄을 «1줄 요약» 으로 압축 (v138 · 사용자 화면 지적)
       증상: 기준일·출처·불러온 시각 줄 + «스냅샷 — 실시간 호가 아님» 경고 + «가위 30%…» 안내의 3줄이
         아이템 탭 맨 위를 차지했어요.
       처치: 한 줄에 «날짜(며칠 전) 스냅샷 · 가위 30%↓ · 중앙값×1.1(관세) · 🔄 새로고침» 만 적고,
         출처 링크·불러온 시각은 같은 줄 뒤쪽, «실시간 호가 아님·본 서버»는 툴팁으로 내려요. */
    if (d.date) meta.push("<b>" + esc(d.date) + "</b>" + (age ? "(" + age + "일 전)" : "(오늘)") + " 시세");
    meta.push("가위 30%↓");
    meta.push("중앙값×1.1(관세)");
    if (d.cached) meta.push("서버 캐시");
    meta.push("🔄 새로고침으로 갱신");
    meta.push('출처 <a href="https://itemprice.kr/" target="_blank" rel="noopener" style="color:#93c5fd;text-decoration:underline">' + esc(d.sourceName || "아이템프라이스") + "</a>");
    if (st.loadedAt) meta.push("불러온 시각 " + esc(priceKstHHMM(st.loadedAt)));
    h.push('<div class="c5c-note c5p-meta" data-pk="meta" title="' +
      esc("실시간 시세 조회 기준 — 실제 호가와 차이가 있을 수 있어요 · 🔄 새로고침으로 갱신 · 본 서버 옥션 기준" + (d.source ? " (" + d.source + ")" : "")) + '">' +
      meta.join(" · ") + "</div>");

    if (d.servers && d.servers.length) {
      for (var si = 0; si < d.servers.length; si++) {
        var sv = d.servers[si] || {};
        if (sv.available === false && sv.reason) {
          h.push('<div class="c5c-note">ℹ️ ' + esc(sv.reason) + (sv.date ? " (마지막 기록 " + esc(sv.date) + ")" : "") + "</div>");
        }
      }
    }

    h.push('<div class="c5p-advice" data-pk="advice">' + renderPriceAdviceHtml(st, goal) + "</div>");
    if (gwName) h.push('<div class="c5c-note">· 시세는 <b>본 서버 옥션</b> 기준 실시간 조회 시세예요 — 일반 월드 장비 구매 판단에 그대로 쓰세요.</div>');
    /* 시세표 검색 — 접힌 표 바깥에 둔다(검색하면 표를 자동으로 펼침). 0건이면 바로 아래에 안내 */
    h.push('<div class="c5p-searchwrap">');
    h.push('<input type="search" class="c5p-search" data-pk="q" placeholder="시세표 검색 (예: 마깃안 · 시드링 · 노작)" autocomplete="off">');
    h.push('<div class="c5c-note c5p-nores" data-pk="nores" style="display:none">검색 결과가 없어요 — 이름 일부나 별칭(<b>마깃안</b>·<b>가엔링</b>·<b>트왈마</b>·<b>루컨마</b>·<b>파풀마</b>·<b>여명</b>·<b>시드링</b>·<b>노작</b>·<b>블랙 보조노작</b>·<b>크림슨</b>·<b>결정석</b>·<b>테라</b>·<b>에테르넬</b>)으로 다시 검색해 보세요. 띄어 쓴 단어는 <b>모두 들어 있는 줄</b>을 찾아요(예: <b>블랙 보조무기 상자 노작</b>). 별칭 표에 없는 이름은 <b>전체 시세표</b>에서 직접 찾아보세요.</div>');
    h.push('</div>');
    var allItems = priceItemsOf(d);   /* v130 — 표와 같은 목록(시드링 한 줄)으로 줄 수를 센다 */
    var showN = priceRenderCount(allItems);
    var missN = priceMissingCount(allItems);
    var etSt = priceEternalStats(allItems);
    h.push('<details class="c5p-tablewrap" data-pk="tablewrap"><summary data-pk="tablesum">📈 전체 시세표 보기 (' + showN + "줄 · 노작 기준" +
      (etSt.cells ? " · 에테르넬 " + etSt.cells + "칸/매물 " + etSt.listings + "건" : "") +
      (missN ? " · 결측 " + missN + "종" : "") + ")</summary>" +
      renderPriceTableHtml(d) + "</details>");
    /* 결측 범례 — 그룹이 통째로 없는 경우를 알려 준다(비어 있는 것과 0억을 헷갈리지 않게) */
    try {
      var haveGrp = {}, gi2, missGrp = [];
      for (gi2 = 0; gi2 < allItems.length; gi2++) haveGrp[priceGroupKey(allItems[gi2].group)] = 1;
      for (gi2 = 0; gi2 < PRICE_GROUP_ORDER.length; gi2++) {
        var gk = PRICE_GROUP_ORDER[gi2];
        if (!haveGrp[gk]) missGrp.push(PRICE_GROUP_LABEL[gk] || gk);
      }
      if (missGrp.length) h.push('<div class="c5c-note">· 시세 <b>비어 있음</b>: ' + esc(missGrp.join(" · ")) +
        ' — 매물·검색 결과가 없어 표에서 빠졌어요(0억이 아님)</div>');
    } catch (eG) {}
    if (d.ok === false && d.fallbackNote) h.push('<div class="c5c-note">' + esc(d.fallbackNote) + "</div>");
    h.push('<div class="c5c-note">· 단위: 1억 미만 만 · 이상 억(소수 2자리) · 변동은 직전 기록 대비<br>' +
      '· 출처: 아이템프라이스(itemprice.kr) · <b>기준일 시세</b>라 현재 호가와 다를 수 있음</div>');
    h.push("</div>");
    return h.join("");
  }
  function initPriceState() {
    if (PRICE.budget != null) return;
    var saved = C5._read(PRICE_KEY, null);
    PRICE.budget = (saved && saved.budget != null && isFinite(Number(saved.budget)))
      ? Math.max(0, Number(saved.budget)) : 0;
    if (!PRICE.reveal) PRICE.reveal = 5;
  }

  function paintPrice(api, box, ctx) {
    if (!box) return false;
    initPriceState();
    var fetchFn = (ctx && typeof ctx.fetch === "function") ? ctx.fetch : null;
    function rerender() {
      box.innerHTML = renderPriceHtml(PRICE, priceGoalProfile());
      bind();
    }
    function bindAdvice() {
      /* 더보기 (+5개) — 박스 높이는 5칸 크기로 고정하고 안에서 스크롤한다 */
      var listEl = box.querySelector(".c5p-list");
      if (listEl) {
        if (!PRICE._fiveH && !listEl.classList.contains("scroll")) {
          var h5 = listEl.offsetHeight;
          if (h5 > 120) PRICE._fiveH = h5;
        }
        if (listEl.classList.contains("scroll") && PRICE._fiveH) {
          listEl.style.maxHeight = PRICE._fiveH + "px";
        }
        var fadeEl = box.querySelector('[data-pk="fade"]');
        if (fadeEl && listEl.classList.contains("scroll")) {
          var syncFade = function () {
            var atEnd = (listEl.scrollTop + listEl.clientHeight) >= (listEl.scrollHeight - 10);
            fadeEl.classList.toggle("at-end", atEnd);
          };
          listEl.onscroll = syncFade;
          syncFade();
        }
      }
      var more = box.querySelector('[data-pk="more"]');
      if (more) more.onclick = function (e) {
        if (e && e.preventDefault) e.preventDefault();
        if (listEl && !PRICE._fiveH && listEl.offsetHeight > 120) PRICE._fiveH = listEl.offsetHeight;
        /* v139 — 버튼이 «전체 N개 보기»이므로 한 번 누르면 전부 보여 준다(+5씩 늘리지 않음) */
        PRICE.reveal = 9999;
        var adv = box.querySelector('[data-pk="advice"]');
        if (adv) { adv.innerHTML = renderPriceAdviceHtml(PRICE, priceGoalProfile()); bindAdvice(); }
      };
      var closeBtn = box.querySelector('[data-pk="close"]');
      if (closeBtn) closeBtn.onclick = function (e) {
        if (e && e.preventDefault) e.preventDefault();
        PRICE.data = null;
        PRICE.error = "";
        PRICE.reveal = 5;
        PRICE._fiveH = 0;
        rerender();
      };
      /* v214 — 기간제 아이템 참고가 직접 수정 (억) → 저장하고 추천 목록만 다시 그려요 */
      var pes = box.querySelectorAll('[data-pk="pedit"]');
      for (var pi = 0; pi < pes.length; pi++) {
        pes[pi].onchange = function () {
          var k = this.getAttribute("data-pkey") || "";
          var v = num(String(this.value || "").replace(/,/g, ""), -1);
          if (k === "title" || k === "heart") { if (v >= 0) periodPriceSave(k, v); }
          var adv2 = box.querySelector('[data-pk="advice"]');
          if (adv2) { adv2.innerHTML = renderPriceAdviceHtml(PRICE, priceGoalProfile()); bindAdvice(); }
        };
        pes[pi].onkeydown = function (e) { if (e && (e.key === "Enter" || e.keyCode === 13)) this.blur(); };
      }
    }
    function bind() {
      var btn = box.querySelector('[data-pk="load"]');
      if (btn) btn.onclick = function (e) {
        if (e && e.preventDefault) e.preventDefault();
        PRICE.reveal = 5;
        loadPrice();
      };
      /* ✨ 추천받기 — 시세가 없으면 먼저 불러오고, 있으면 바로 예산 없는 추천을 보여 준다 */
      var loadBtn = box.querySelector('[data-pk="load"]');
      if (loadBtn) loadBtn.onclick = function (e) { if (e && e.preventDefault) e.preventDefault(); PRICE._fiveH = 0; loadPrice(true); };
      var reco = box.querySelector('[data-pk="reco"]');
      if (reco) reco.onclick = function (e) {
        if (e && e.preventDefault) e.preventDefault();
        PRICE.reveal = 5;
        if (!PRICE.data && !PRICE.loading && typeof fetch !== "undefined") { loadPrice(false); return; }
        if (!PRICE.data && fetchFn) { loadPrice(false); return; }
        reload();
        try {
          var adv = box.querySelector('[data-pk="advice"]');
          if (adv && adv.scrollIntoView) adv.scrollIntoView({ block: "nearest" });
        } catch (e2) {}
      };
      var inp = box.querySelector('[data-pk="budget"]');
      if (inp) {
        inp.onchange = function () {
          PRICE.budget = Math.max(0, num(inp.value, 0));
          PRICE.reveal = 5;
          C5._write(PRICE_KEY, { budget: PRICE.budget });
          reload();
        };
        inp.onkeydown = function (e) {
          if (e && (e.key === "Enter" || e.keyCode === 13)) { inp.blur(); }
        };
      }
      var evBtns = box.querySelectorAll("[data-pk-ev]");
      for (var ei = 0; ei < evBtns.length; ei++) {
        evBtns[ei].onclick = function (e) {
          if (e && e.preventDefault) e.preventDefault();
          PRICE.eventMode = this.getAttribute("data-pk-ev") || "normal";
          PRICE._fiveH = 0;
          rerender();
        };
      }
      bindTableSearch();
      bindAdvice();
    }
    /* 시세표 검색 — 행에 붙은 data-nm(이름 + 별칭)으로 걸러 내고, 남는 행이 없는 묶음은 숨겨요.
       0건이면 무결과 안내를 보여 주고, 검색어가 있으면 표를 자동으로 펼친다(P1 · 2026-12-17).
       공백은 무시하고 비교해요. */
    function bindTableSearch() {
      var q = box.querySelector('[data-pk="q"]');
      if (!q) return;
      q.oninput = function () {
        /* v134 — 공백 구분 다중 단어 AND 매칭(priceSearchHit).
           전에는 «공백을 지운 검색어 전체»만 보아 「블랙 보조무기 상자 노작」 처럼 띄어 쓰면 0건이었어요. */
        var raw = String(q.value || "").trim();
        var v = raw.toLowerCase().replace(/\s+/g, "");
        var det = box.querySelector('details[data-pk="tablewrap"]');
        if (v && det) { try { det.open = true; } catch (eD) {} }
        var rows = box.querySelectorAll(".c5p-tablewrap [data-nm]");
        for (var i = 0; i < rows.length; i++) {
          var nm = String(rows[i].getAttribute("data-nm") || "");
          var isOff = rows[i].getAttribute("data-offtable") === "1";
          var hit = priceSearchHit(nm, raw);
          /* 시세표 밖 안내줄은 검색어가 있을 때만 — 기본 표를 어지럽히지 않게 */
          var hide = isOff ? (!v || !hit) : (!!v && !hit);
          if (rows[i].classList) rows[i].classList.toggle("c5p-hide", hide);
        }
        var secs = box.querySelectorAll(".c5p-tablewrap .c5p-sec, .c5p-tablewrap details");
        var any = 0;
        for (var j = 0; j < secs.length; j++) {
          /* ★ [data-nm] 이 있는 줄만 센다 (P1 · 2026-12-17 트랙2)
             전에는 .c5p-et tr 로 에테르넬 표의 <머리줄>(부위/전사/…)까지 세어,
             검색 0건인데도 '1건'으로 적히고 빈 표가 그대로 남았어요. */
          var vis = secs[j].querySelectorAll(".c5p-row[data-nm], .c5p-et tr[data-nm]");
          var cnt = 0;
          for (var k = 0; k < vis.length; k++) if (!vis[k].classList || !vis[k].classList.contains("c5p-hide")) cnt++;
          /* 시세표 밖 묶음은 검색어가 있을 때만 — 기본 표에서는 머리말까지 숨긴다 */
          var offSec = false;
          try { offSec = secs[j].getAttribute && secs[j].getAttribute("data-offsec") === "1"; } catch (eOS) {}
          if (secs[j].classList) secs[j].classList.toggle("c5p-hide", offSec ? (!v || cnt === 0) : (!!v && cnt === 0));
          if (!v || cnt > 0) any += cnt;
        }
        var nores = box.querySelector('[data-pk="nores"]');
        if (nores) nores.style.display = (v && any === 0) ? "" : "none";
        /* 표 머리말에도 검색 결과를 적는다 — 0건인지 몇 건인지 바로 보이게 */
        var sum = box.querySelector('[data-pk="tablesum"]');
        if (sum) {
          var base = sum.getAttribute("data-base") || String(sum.textContent || "");
          if (!sum.getAttribute("data-base")) { try { sum.setAttribute("data-base", base); } catch (eB) {} }
          sum.textContent = v ? ("🔎 '" + q.value.trim() + "' 검색 결과 " + any + "건 — " + base) : base;
        }
      };
    }
    /* 추천 블록만 다시 그린다(스크롤·포커스 유지) */
    function reload() {
      if (!PRICE.data) { rerender(); return; }
      var adv = box.querySelector('[data-pk="advice"]');
      if (adv) { adv.innerHTML = renderPriceAdviceHtml(PRICE, priceGoalProfile()); bindAdvice(); }
    }
    var _pTimer = null;
    function setProgressUI(pct, stage) {
      PRICE.progress = pct;
      if (stage) PRICE.stage = stage;
      var fill = box.querySelector(".c5p-pfill");
      var pctEl = box.querySelector(".c5p-ppct");
      var stEl = box.querySelector(".c5p-pstage");
      if (fill) fill.style.width = Math.round(pct) + "%";
      if (pctEl) pctEl.textContent = Math.round(pct) + "%";
      if (stEl && stage) stEl.textContent = stage;
    }
    function stopProgressTimer() {
      if (_pTimer) { clearInterval(_pTimer); _pTimer = null; }
    }
    function loadPrice(force) {
      if (PRICE.loading) return;
      PRICE.loading = true;
      PRICE.progress = 8;
      PRICE.stage = force ? "경매장 시세 재조회 중…" : "시세 캐시 확인 및 서버 연결 중…";
      PRICE.error = "";
      rerender();
      stopProgressTimer();
      _pTimer = setInterval(function () {
        if (!PRICE.loading) { stopProgressTimer(); return; }
        var cur = PRICE.progress || 8;
        var next = cur < 35 ? cur + 9 : (cur < 70 ? cur + 4.5 : (cur < 92 ? cur + 1.5 : 92));
        var msg = next < 30 ? "시세 서버 연결 중…" : (next < 65 ? "완작 실거래 · 가위 30% 초과 필터링 중…" : "착용 장비 비교 · 스펙업 효율 계산 중…");
        setProgressUI(next, msg);
      }, 90);
      var url = force ? "api/price?force=1" : "api/price";
      var pr;
      try {
        if (fetchFn) pr = fetchFn(url, { method: "GET", cache: "no-store", headers: { "accept": "application/json" } });
        else if (typeof root.fetch === "function") pr = root.fetch(url, { method: "GET", cache: "no-store", headers: { "accept": "application/json" } });
        else throw new Error("no fetch");
      } catch (e) {
        stopProgressTimer();
        PRICE.loading = false;
        PRICE.error = "시세 서버에 연결하지 못했어요 — 잠시 뒤 다시 시도해 주세요.";
        rerender();
        return;
      }
      Promise.resolve(pr).then(function (r) {
        if (r && typeof r.text === "function") return r.text().then(function (t) { return { r: r, t: t }; });
        if (r && typeof r.json === "function") return r.json().then(function (j) { return { r: r, t: JSON.stringify(j) }; });
        return { r: r, t: "" };
      }).then(function (x) {
        stopProgressTimer();
        var j = null;
        try { j = x && x.t ? JSON.parse(x.t) : null; } catch (e) { j = null; }
        if (!j || typeof j !== "object") {
          PRICE.loading = false;
          PRICE.data = null;
          PRICE.error = "시세 응답을 해석하지 못했어요" + (x && x.r && x.r.status ? " (HTTP " + x.r.status + ")" : "") + " — 잠시 뒤 다시 시도해 주세요.";
          rerender();
          return;
        }
        setProgressUI(100, "계산 완료!");
        setTimeout(function () {
          PRICE.loading = false;
          PRICE.data = j;
          PRICE.error = j.ok === false ? String(j.error || "시세를 불러오지 못했어요.") : "";
          PRICE.loadedAt = (new Date()).getTime();
          rerender();
        }, 90);
      }).catch(function () {
        stopProgressTimer();
        PRICE.loading = false;
        PRICE.data = null;
        PRICE.error = "시세 서버에 연결하지 못했어요 — 잠시 뒤 다시 시도해 주세요.";
        rerender();
      });
    }
    rerender();
    return true;
  }

  /* ═══════════════════════════════════════════════════════════════════
   * 6-4. v174 — 스펙 효율 (주요 8 · 세부 13)
   *   · 계산은 core.js specEfficiency() — C5_SPEC.eff(opts) 로 지금 장비 프리셋 기준
   *   · 카드 접기/펼치기 · 주요↔세부 토글 · 수치 입력 즉시 재계산 · 단위(최종뎀%·주스탯·환산)
   *   · v179 — 저장/초기화 텍스트 버튼 삭제 · 헤더 맨 왼쪽 클립보드 복사 아이콘 · ? 도움말 팝오버
   *   · 입력값·단위는 입력 즉시 자동 저장(캐릭터별 c5c_speff_v1@닉) · 표 초슬림(헤더 29px · 행 30px)
   * ═══════════════════════════════════════════════════════════════════ */
  var SPEFF_KEY = "c5c_speff_v1";
  var SPEFF = { tab: "main", unit: "pct", open: true, vals: {}, savedVals: {} };
  var SPEFF_UNITS = [["pct", "최종뎀%"], ["stat", "주스탯"], ["conv", "환산"]];

  function speffDefaults() { return { tab: "main", unit: "pct", open: true, vals: {} }; }
  function speffClone(o) { try { return JSON.parse(JSON.stringify(o || {})); } catch (e) { return {}; } }
  function speffRead() {
    var s = C5._read(SPEFF_KEY, null), o = speffDefaults();
    if (s && typeof s === "object") {
      if (s.tab === "detail" || s.tab === "main") o.tab = s.tab;
      if (s.unit === "stat" || s.unit === "conv" || s.unit === "pct") o.unit = s.unit;
      if (s.open === false) o.open = false;
      if (s.vals && typeof s.vals === "object") o.vals = speffClone(s.vals);
    }
    return o;
  }
  function speffPersist(withVals) {
    if (withVals) SPEFF.savedVals = speffClone(SPEFF.vals);
    try {
      C5._write(SPEFF_KEY, { tab: SPEFF.tab, unit: SPEFF.unit, open: SPEFF.open !== false, vals: speffClone(SPEFF.savedVals) });
    } catch (e) {}
  }
  function speffEngine() {
    try {
      if (root.C5_SPEC && typeof root.C5_SPEC.eff === "function") {
        return root.C5_SPEC.eff({ vals: SPEFF.vals, unit: SPEFF.unit });
      }
    } catch (e) {}
    return null;
  }
  function speffTrim(v, dec) {
    var n = Math.round(num(v, 0) * Math.pow(10, dec)) / Math.pow(10, dec);
    var s = n.toFixed(dec);
    if (dec > 0) s = s.replace(/(\.\d*?[1-9])0+$/, "$1").replace(/\.0+$/, "");
    return s;
  }
  function speffMainText(row) {
    var k = row && row.key, v = num(row && row.value, 0);
    if (k === "nineLv") return speffTrim(v, 2);
    if (k === "allStat1") return v >= 100 ? comma(Math.round(v)) : speffTrim(v, 1);
    if (k === "atk1") return speffTrim(v, 2);
    return speffTrim(v, 1);
  }
  function speffOutText(out, unit) {
    out = out || {};
    if (unit === "stat") return comma(Math.round(num(out.stat, 0)));
    if (unit === "conv") return comma(Math.round(num(out.conv, 0)));
    return (Math.round(num(out.pct, 0) * 1000) / 1000).toFixed(3) + "%";
  }
  function renderSpecEffHtml(data) {
    var d = data;
    var helpOn = SPEFF.helpOn === true;
    if (!d) {
      return '<div class="c5e" data-c5e-root="1">'
        + '<div class="c5e-hd"><span class="c5e-title">스펙 효율 '
        + '<button type="button" class="c5e-q' + (helpOn ? " on" : "") + '" data-c5e-help="1" aria-label="스펙 효율 도움말" aria-expanded="' + (helpOn ? "true" : "false") + '">?</button></span>'
        + '<button type="button" class="c5e-fold" data-c5e="fold" aria-expanded="1" title="접기/펼치기"></button></div>'
        + '<div class="c5e-pop" data-c5e-pop="1" role="tooltip"' + (helpOn ? "" : " hidden") + '>스펙 구성 수치별 효율 비교 기능입니다.</div>'
        + '<div class="c5e-body"><div class="c5e-empty">닉네임을 등록하고 환산이 계산되면 <b>내 스펙 기준 스펙 효율</b>이 여기에 나와요.<br>'
        + '주요 8개 항목과 세부 13개 항목(수치 수정 · 단위 최종뎀%·주스탯·환산)을 바로 볼 수 있어요.</div></div></div>';
    }
    var tab = (SPEFF.tab === "detail") ? "detail" : "main";
    var unit = SPEFF.unit || "pct";
    var open = SPEFF.open !== false;
    var h = '<div class="c5e' + (open ? "" : " folded") + '" data-c5e-root="1">';
    h += '<div class="c5e-hd"><span class="c5e-title">스펙 효율 '
      + '<button type="button" class="c5e-q' + (helpOn ? " on" : "") + '" data-c5e-help="1" aria-label="스펙 효율 도움말" aria-expanded="' + (helpOn ? "true" : "false") + '">?</button></span>'
      + '<button type="button" class="c5e-fold" data-c5e="fold" aria-expanded="' + (open ? "1" : "0") + '" title="접기/펼치기"></button></div>';
    h += '<div class="c5e-pop" data-c5e-pop="1" role="tooltip"' + (helpOn ? "" : " hidden") + '>스펙 구성 수치별 효율 비교 기능입니다.</div>';
    h += '<div class="c5e-body"><div class="c5e-seg"><div class="c5e-segwrap" role="tablist">';
    h += '<button type="button" class="c5e-sg' + (tab === "main" ? " on" : "") + '" data-c5e-tab="main" role="tab" aria-selected="' + (tab === "main" ? "true" : "false") + '">주요 스펙 효율</button>';
    h += '<button type="button" class="c5e-sg' + (tab === "detail" ? " on" : "") + '" data-c5e-tab="detail" role="tab" aria-selected="' + (tab === "detail" ? "true" : "false") + '">세부 스펙 효율</button>';
    h += '</div></div>';
    /* ① 주요 스펙 효율 — 2열 × 4줄 */
    h += '<div class="c5e-pane" data-c5e-pane="main"' + (tab === "main" ? "" : ' style="display:none"') + '><div class="c5e-grid">';
    var list = d.main || [], i;
    for (i = 0; i < list.length; i++) {
      var r = list[i];
      var pos = Math.max(16, Math.min(84, num(r.fill, 0)));
      var txt = speffMainText(r);
      h += '<div class="c5e-tile" data-c5e-m="' + esc(r.key) + '">'
        + '<div class="c5e-tl">' + esc(r.label) + '</div>'
        + '<div class="c5e-gauge"><div class="c5e-track"><i style="width:' + pos.toFixed(1) + '%"></i></div>'
        + '<span class="c5e-badge' + (txt.length > 4 ? " sm" : "") + '" style="left:' + pos.toFixed(1) + '%">' + esc(txt) + '</span></div>'
        + '</div>';
    }
    h += '</div></div>';
    /* ② 세부 스펙 효율 — 3열 표 (복사 아이콘 · 수치 · 단위) — v179 저장·초기화 버튼 삭제 */
    h += '<div class="c5e-pane" data-c5e-pane="detail"' + (tab === "detail" ? "" : ' style="display:none"') + '>';
    h += '<table class="c5e-tbl" data-c5e-tbl="1"><thead><tr>'
      + '<th><button type="button" class="c5e-cp" data-c5e="copy" aria-label="세부 스펙 효율 표 복사" title="표 복사">'
      + '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'
      + '<path d="M5 4h10l4 4v12H5V4z"/><path d="M8 4v5h7V4"/><path d="M8 20v-6h8v6"/></svg>'
      + '</button></th>'
      + '<th>수치</th><th>' + (root.C5DD ? root.C5DD.html({ attrs: 'data-c5e="unit"', cls: "c5e-unit", value: unit, options: SPEFF_UNITS.map(function (x) { return [x[0], x[1]]; }), aria: "출력 단위", list: true }) : '') + '</th></tr></thead><tbody>';
    var rows = d.detail || [];
    for (i = 0; i < rows.length; i++) {
      var q = rows[i];
      var vt = (SPEFF.vals && Object.prototype.hasOwnProperty.call(SPEFF.vals, q.key) && SPEFF.vals[q.key] !== "" && SPEFF.vals[q.key] != null)
        ? String(SPEFF.vals[q.key]) : String(q.value);
      h += '<tr data-c5e-row="' + esc(q.key) + '">'
        + '<td class="c5e-rl" title="' + esc(q.label) + '">' + esc(q.label) + '</td>'
        + '<td><input type="text" inputmode="decimal" class="c5e-inp" data-c5e-k="' + esc(q.key) + '" value="' + esc(vt) + '" aria-label="' + esc(q.label) + ' 수치"></td>'
        + '<td class="c5e-out" data-c5e-out="' + esc(q.key) + '">' + esc(speffOutText(q.out, unit)) + '</td>'
        + '</tr>';
    }
    h += '</tbody></table>';
    h += '<div class="c5e-note">· <b>최종뎀%</b> = (환산 비율)<sup>2.4248</sup> − 1 · <b>주스탯</b> = 같은 효과를 내는 주스탯 증가량 · <b>환산</b> = 환산 증가량<br>'
      + '· 수치를 바꾸면 오른쪽 값이 바로 다시 계산되고 자동으로 저장돼요 · <span data-c5e-msg="1" class="c5e-msg"></span><br>'
      + '· 왼쪽 복사 아이콘을 누르면 이 표를 클립보드에 복사해요<br>'
      + '· 방무 = 현재 방무 ' + (Math.round(num(d.base && d.base.ignore, 0) * 100) / 100) + '%에 곱연산으로 추가 · %미반영 = 주스탯%를 곱하지 않고 총 주스탯에 그대로 더한 값</div>';
    h += '</div></div></div>';
    return h;
  }
  function speffCopyText() {
    var data = speffEngine();
    var rows = (data && data.detail) || [];
    var ul = "최종뎀%";
    for (var i = 0; i < SPEFF_UNITS.length; i++) if (SPEFF_UNITS[i][0] === SPEFF.unit) ul = SPEFF_UNITS[i][1];
    var lines = ["항목 / 수치 / " + ul];
    for (i = 0; i < rows.length; i++) {
      var q = rows[i];
      var vt = (SPEFF.vals && Object.prototype.hasOwnProperty.call(SPEFF.vals, q.key) && SPEFF.vals[q.key] !== "" && SPEFF.vals[q.key] != null)
        ? String(SPEFF.vals[q.key]) : String(q.value);
      lines.push(q.label + " / " + vt + " / " + speffOutText(q.out, SPEFF.unit));
    }
    return lines.join("\n");
  }
  function speffCopyFallback(txt) {
    try {
      if (!root.document || !root.document.createElement) return false;
      var doc = root.document;
      var ta = doc.createElement("textarea");
      ta.value = txt;
      ta.setAttribute("readonly", "readonly");
      ta.style.position = "fixed"; ta.style.top = "0"; ta.style.opacity = "0"; ta.style.left = "-9999px";
      var host = doc.body || doc.documentElement;
      if (!host || !host.appendChild) return false;
      host.appendChild(ta);
      if (ta.focus) ta.focus();
      if (ta.select) ta.select();
      if (ta.setSelectionRange) ta.setSelectionRange(0, txt.length);
      var ok = false;
      try { ok = doc.execCommand ? doc.execCommand("copy") : false; } catch (e2) { ok = false; }
      if (!ok) {
        /* v179 — iOS WKWebView 보강: contentEditable + Range 선택 뒤 execCommand("copy") */
        try {
          var ed = doc.createElement("div");
          ed.contentEditable = "true";
          ed.textContent = txt;
          ed.style.position = "fixed"; ed.style.top = "0"; ed.style.opacity = "0"; ed.style.left = "-9999px";
          host.appendChild(ed);
          var range = doc.createRange ? doc.createRange() : null;
          var sel = root.getSelection ? root.getSelection() : (doc.getSelection ? doc.getSelection() : null);
          if (range && sel) {
            range.selectNodeContents(ed);
            sel.removeAllRanges(); sel.addRange(range);
            ok = doc.execCommand("copy");
          }
          if (ed.parentNode && ed.parentNode.removeChild) ed.parentNode.removeChild(ed);
        } catch (e3) {}
      }
      if (ta.parentNode && ta.parentNode.removeChild) ta.parentNode.removeChild(ta);
      return !!ok;
    } catch (e) { return false; }
  }
  function speffCopy(box, btn) {
    var txt = speffCopyText();
    SPEFF.lastCopy = txt;
    function done(ok) {
      if (box && box.querySelector) {
        var m = box.querySelector('[data-c5e-msg]');
        if (m) m.textContent = ok === false ? "복사하지 못했어요 — 길게 눌러 직접 복사해 주세요" : "복사했어요";
      }
      if (btn && btn.classList) {
        try {
          btn.classList.add("done");
          if (root.setTimeout) root.setTimeout(function () { try { btn.classList.remove("done"); } catch (e) {} }, 1200);
        } catch (e) {}
      }
    }
    try {
      if (root.navigator && root.navigator.clipboard && typeof root.navigator.clipboard.writeText === "function") {
        var p = root.navigator.clipboard.writeText(txt);
        if (p && typeof p.then === "function") {
          p.then(function () { done(true); }, function () { done(speffCopyFallback(txt)); });
          return txt;
        }
        done(true);
        return txt;
      }
    } catch (e) {}
    done(speffCopyFallback(txt));
    return txt;
  }
  function paintSpecEff(api, box) {
    if (!box) return false;
    style();
    var saved = speffRead();
    SPEFF.tab = saved.tab; SPEFF.unit = saved.unit; SPEFF.open = saved.open;
    SPEFF.vals = saved.vals || {}; SPEFF.savedVals = speffClone(SPEFF.vals);
    function drawAll() {
      SPEFF.helpOn = false;
      var data = speffEngine();
      box.innerHTML = renderSpecEffHtml(data);
      bind();
    }
    function setHelp(open) {
      SPEFF.helpOn = !!open;
      /* v179 — 카드가 다시 그려져 box 참조가 옛 노드일 수 있어 현재 DOM(document)에서 찾는다 */
      var doc = root.document;
      var pop = (doc && doc.querySelector) ? doc.querySelector(".c5e-pop[data-c5e-pop]") : null;
      if (pop) pop.hidden = !open;
      var hb = (doc && doc.querySelector) ? doc.querySelector(".c5e-q[data-c5e-help]") : null;
      if (hb) {
        if (hb.classList) hb.classList.toggle("on", !!open);
        if (hb.setAttribute) hb.setAttribute("aria-expanded", open ? "true" : "false");
      }
    }
    if (root.document && root.document.addEventListener && !root.__c5eDocBound) {
      root.__c5eDocBound = true;
      root.document.addEventListener("click", function (ev) {
        if (!SPEFF.helpOn) return;
        var t = ev && ev.target;
        if (t && t.closest && (t.closest("[data-c5e-help]") || t.closest("[data-c5e-pop]"))) return;
        setHelp(false);
      });
    }
    function refreshRow(k) {
      var data = speffEngine();
      if (!data) return;
      var rows = data.detail || [];
      for (var i = 0; i < rows.length; i++) {
        if (rows[i].key === k) {
          var cell = box.querySelector ? box.querySelector('[data-c5e-out="' + k + '"]') : null;
          if (cell) cell.textContent = speffOutText(rows[i].out, SPEFF.unit);
          break;
        }
      }
    }
    function setMsg(t) {
      var m = box.querySelector ? box.querySelector('[data-c5e-msg]') : null;
      if (m) m.textContent = t || "";
    }
    function bind() {
      if (!box.querySelectorAll) return;
      var i, a;
      a = box.querySelectorAll("[data-c5e]");
      for (i = 0; i < a.length; i++) {
        a[i].onclick = function (e) {
          if (e && e.preventDefault) e.preventDefault();
          var act = this.getAttribute("data-c5e");
          if (act === "fold") { SPEFF.open = SPEFF.open === false; speffPersist(false); drawAll(); }
          else if (act === "copy") { speffCopy(box, this); }
        };
      }
      var hbtn = box.querySelector ? box.querySelector("[data-c5e-help]") : null;
      if (hbtn) hbtn.onclick = function (e) {
        if (e && e.preventDefault) e.preventDefault();
        if (e && e.stopPropagation) e.stopPropagation();
        setHelp(!SPEFF.helpOn);
      };
      a = box.querySelectorAll("[data-c5e-tab]");
      for (i = 0; i < a.length; i++) {
        a[i].onclick = function (e) {
          if (e && e.preventDefault) e.preventDefault();
          SPEFF.tab = this.getAttribute("data-c5e-tab") === "detail" ? "detail" : "main";
          speffPersist(false); drawAll();
        };
      }
      var sel = box.querySelector ? box.querySelector('[data-c5e="unit"]') : null;
      if (sel) sel.onchange = function () {
        SPEFF.unit = (this.value === "stat" || this.value === "conv") ? this.value : "pct";
        speffPersist(false); drawAll();
      };
      a = box.querySelectorAll("[data-c5e-k]");
      for (i = 0; i < a.length; i++) {
        a[i].oninput = function () {
          var k = this.getAttribute("data-c5e-k");
          var raw = String(this.value == null ? "" : this.value).replace(/[^\d.\-]/g, "");
          if (raw === "") { try { delete SPEFF.vals[k]; } catch (e) {} }
          else SPEFF.vals[k] = num(raw, 0);
          refreshRow(k);
          speffPersist(true);
          setMsg("");
        };
      }
    }
    drawAll();
    return true;
  }
  C5.speff = {
    mount: paintSpecEff,
    renderHtml: function (data) { return renderSpecEffHtml(data === undefined ? speffEngine() : data); },
    state: SPEFF,
    read: speffRead,
    KEY: SPEFF_KEY,
    mainText: speffMainText,
    outText: speffOutText,
    copyText: speffCopyText,
    copy: speffCopy
  };
  C5.mountSpecEff = function (el, ctx) {
    if (!root.document) return false;
    var box = null;
    if (typeof el === "string") box = root.document.querySelector(el);
    else if (el && el.nodeType === 1) box = el;
    else box = root.document.getElementById("calc-speceff");
    if (!box) return false;
    try { return paintSpecEff((ctx && ctx.api) ? ctx.api : (ctx || C5._api), box); } catch (e) { return false; }
  };

  C5.mountPrice = function (el, ctx) {
    if (!root.document) return false;
    style();
    var box = null;
    if (typeof el === "string") box = root.document.querySelector(el);
    else if (el && el.nodeType === 1) box = el;
    else box = root.document.getElementById("calc-price");
    if (!box) return false;
    var api = (ctx && ctx.api) ? ctx.api : (ctx && (ctx.data || ctx.rerender) ? ctx : (ctx || C5._api));
    try { return paintPrice(api, box, ctx); } catch (e) { return false; }
  };

  C5.price = {
    mount: C5.mountPrice,
    renderHtml: function (st, goal) { return renderPriceHtml(st || { budget: 0, data: null, loading: false }, goal || priceGoalProfile()); },
    renderAdvice: function (st, goal) { return renderPriceAdviceHtml(st || { budget: 0, data: null }, goal || priceGoalProfile()); },
    buildAdvice: function (opt) { return buildPriceAdvice(opt); },
    buildSpec: function (items) { return buildPriceSpec(items || []); },
    role: priceRole,
    searchText: priceSearchText,   /* 검색 텍스트(이름+별칭+묶음) — 테스트·다른 화면이 같은 규칙을 쓴다 */
    searchHit: priceSearchHit,     /* 검색어 일치 판정(공백 AND 매칭) — 검색창 핸들러와 같은 함수 */
    state: PRICE,
    setEvent: function (m) { PRICE.eventMode = m || ""; PRICE._fiveH = 0; },
    /* 진단용(내부) — 테스트가 착용 목록·이벤트 후보를 그대로 볼 수 있게 */
    _debug: { equipped: curEquippedList, eventUnits: buildEventUpgradeUnits, goalCap: sfGoalCap,
      eternalStats: priceEternalStats, eternalHtml: renderEternalTableHtml, renderCount: priceRenderCount, skipReason: eventSkipReasonText,
      canStarforce: priceCanStarforceName, canPotential: priceCanPotentialName,
      specOptions: priceSpecOptions, filtered: isFilteredByJobOrEquip,
      /* v242 — 윗잠 최소 등급(유니크 2줄=3) · 중복 제거 키 · 하드 힐데 컷 판정 */
      potMinRank: PRICE_POT_MIN_RANK, dedupeKey: priceDedupeKey, hardHildeDone: priceHardHildeDone,
      /* v241 — 도전자 티어·교체 가치·세트 변동 계산을 테스트·진단에서 그대로 볼 수 있게 */
      tierRank: itemTierRank, equipGain: eqRingGain, baseGain: priceBaseGainOf, slotKey: itemSlotKey,
      equippedGain: equippedSlotBaseGain, equippedLabel: equippedSlotLabel,
      setFamilies: PRICE_SETS, setCount: priceSetCount, setDelta: priceSetDeltaFor, setOptsConv: priceSetOptsConv },
    reset: function () { PRICE.data = null; PRICE.error = ""; PRICE.loading = false; PRICE.loadedAt = 0; }
  };

  /* ── 일반 월드 뷰 가드 — 티어 점수표 · 코인샵 · 힐데 게이트 잔존 차단 (v131 · 2026-12-17) ──
     증상(뮤즈 v130 점검 P0/P1): 일반 월드 캐릭터인데 🏆 티어 탭에
       «티어 기준표»(브론즈 5,000 ~ 챌린저 150,000 · 티어별 «노멀/하드/익스트림 힐데»)와
       계산기 안내문의 «코인샵» 이 그대로 남아, 이 캐릭터가 시즌에 참여하는 것처럼 읽혔어요.
     제약: 그리는 곳은 c5_tab_rest.js · c5_tab_dash.js 이고 이 트랙에서 고칠 수 있는 파일이 아니어요.
           (c5_calc.js · c5_goal.js 만 수정)
     처치: 계산기들이 붙는 순간(C5.mount) **글자·블록 단위로** 일반 월드 뷰를 정리한다 —
           syncScoreTexts · syncLibTopTexts 와 같은 «글자만 맞추는» 방식.
           · 티어 탭의 티어 기준표 섹션(제목·점수·힐데 게이트·시즌 보상) → 미참여 안내 한 줄로 교체
           · 티어 계산기 안내문(코인샵 문구 포함) → 미참여 안내로 교체 (코인샵 문구 제거)
           · 현황판·배지의 «챌린저스 미참여 · 0점» → «미참여 — 티어/점수 해당 없음» 로 통일
     챌섭 캐릭터는 한 글자도 바꾸지 않아요. */
  function gwMiLabel() {
    try { if (root.C5_GOAL && root.C5_GOAL.notParticipatingLabel) return String(root.C5_GOAL.notParticipatingLabel); } catch (e) {}
    return "미참여 — 티어/점수 해당 없음";
  }
  C5.gwNotParticipatingLabel = gwMiLabel;
  /* 한 요소의 innerHTML 안에서 «문자열 그대로» 바꾼다(마크업은 건드리지 않아요) */
  function gwSwapText(html, pairs) {
    if (html === undefined || html === null) return null;
    var s = String(html), o = s, i;
    /* 이미 «미참여 — 티어/점수 해당 없음» 으로 적혀 있으면 건드리지 않는다(두 번 적히는 것 방지) */
    if (s.indexOf(gwMiLabel()) >= 0) return null;
    for (i = 0; i < pairs.length; i++) {
      if (!pairs[i][0] || pairs[i][0] === pairs[i][1]) continue;
      if (s.indexOf(pairs[i][0]) < 0) continue;
      s = s.split(pairs[i][0]).join(pairs[i][1]);
    }
    return (s === o) ? null : s;
  }
  function gwGuardView() {
    var world = c5GeneralWorld();
    if (!world) return 0;                       /* 챌섭·수동 입력은 그대로 */
    var doc = root.document;
    if (!doc || !doc.querySelectorAll) return 0;
    var MI = gwMiLabel(), done = 0, i, j;
    /* ① 티어 기준표(점수표 · 힐데 게이트 · 시즌 보상) — 제목·데이터를 모조리 미참여 안내로 */
    try {
      var secs = doc.querySelectorAll('[data-c5r-tab="tier"] section');
      for (i = 0; i < (secs ? secs.length : 0); i++) {
        var sec = secs[i];
        if (!sec || (sec.getAttribute && sec.getAttribute("data-c5gw-off") === "1")) continue;
        var h3 = sec.querySelector ? sec.querySelector("h3") : null;
        var title = h3 ? String(h3.textContent || "").replace(/\s+/g, " ").trim() : "";
        if (title.indexOf("티어 기준표") < 0) continue;
        sec.innerHTML = '<div class="c5r-note" data-c5gw-note="1">· <b>' + esc(MI) + '</b> — 챌린저스 시즌 점수표와 시즌 보상은 '
          + '<b>' + esc(world) + '</b> 캐릭터에 표시하지 않아요.<br>'
          + '· 해방은 <b>③ 보스·해방</b> 탭의 해방 일정 계산기, 장비는 <b>⑤ 아이템</b> 탭을 보세요.</div>';
        if (sec.setAttribute) sec.setAttribute("data-c5gw-off", "1");
        done++;
      }
    } catch (e1) {}
    /* ② 티어 계산기 안내문 — «코인샵» 문구가 남지 않게 미참여 안내로 교체 */
    try {
      var cards = doc.querySelectorAll('[data-c5r-tab="tier"] .c5r-sec-calc .c5r-card');
      for (i = 0; i < (cards ? cards.length : 0); i++) {
        var cd = cards[i];
        if (!cd || (cd.getAttribute && cd.getAttribute("data-c5gw-off") === "1")) continue;
        var html = String(cd.innerHTML || "");
        /* 원천(c5_tab_rest)이 이미 «표시하지 않아요» 로 정리해 두었으면 그 문장을 존중한다 — 덮어쓰지 않는다 */
        if (html.indexOf("표시하지 않아요") >= 0) continue;
        if (html.indexOf("챌린저스") < 0 && html.indexOf("일반 월드") < 0) continue;
        cd.innerHTML = '🌐 <b>' + esc(world) + ' 캐릭터</b> — <b>' + esc(MI) + '</b>. '
          + '챌린저스 시즌 점수·주간 미션·시즌 보상은 이 캐릭터에 해당하지 않아 <b>계산기·점수표를 표시하지 않아요</b>. '
          + '해방 일정은 <b>③ 보스·해방</b> 탭의 해방 계산기에서 보세요.';
        if (cd.setAttribute) cd.setAttribute("data-c5gw-off", "1");
        done++;
      }
    } catch (e2) {}
    /* ③ «미참여» 표기 통일 — 챌린저스 미참여 · 0점 / 일반 월드 캐릭터예요 → 미참여 — 티어/점수 해당 없음 */
    var PAIRS = [
      ["일반 월드 · 챌린저스 미참여 캐릭터", "일반 월드 캐릭터 · " + MI],
      ["챌린저스 미참여 · 0점", MI],
      ["일반 월드 · 챌린저스 미참여", "일반 월드 · " + MI],
      ["일반 월드 캐릭터예요", MI],
      ["챌린저스 미참여", MI]
    ];
    var SEL = ['[data-c5r-tab="tier"] .c5r-board', ".c5r-chip", ".c5d-tiers-off", ".c5d-tiers-h", ".c5d-ps", ".c5d-st"];
    for (j = 0; j < SEL.length; j++) {
      try {
        var els = doc.querySelectorAll(SEL[j]);
        for (i = 0; i < (els ? els.length : 0); i++) {
          var el = els[i];
          if (!el || el.innerHTML === undefined) continue;
          var out = gwSwapText(el.innerHTML, PAIRS);
          if (out === null) continue;
          el.innerHTML = out;
          done++;
        }
      } catch (e3) {}
    }
    return done;
  }
  C5.gwGuardView = gwGuardView;

  /* ── 보스 탭 문구 정리 (v133 · 2026-12-17 트랙2 항목 1·2) ──────────────────
     그리는 곳은 c5_tab_rest.js(이 트랙 수정 금지)라서 syncScoreTexts · syncLibTopTexts 와
     같은 «글자만 맞추는» 방식으로 고쳐요.
     ① 일반 월드 모순 안내 — «챌린저스 점수·코인·힐데 게이트 조건은 이 캐릭터에 해당하지 않아
        표시하지 않아요» 라고 적어 놓고 바로 아래에 그랜드마스터 110,000점·보스별 가산점·
        합계 118,400점 참고표를 그대로 그려 앞뒤가 모순됐다(뮤즈 v131 점검 P1).
        → «이 캐릭터의 달성 여부는 표시하지 않으며, 아래 점수는 참고 수치예요» 로 바꿔
          «표시하지 않는 것은 이 캐릭터의 달성 여부»이고 «아래 표는 참고 수치»라고 분명히 해요.
        v134 (뮤즈 v133 점검 P0): 그 문장 아래에 «솔플 여유컷 119%»·«합계 153,400 · 필요 150,000»
        같은 **개인 판정**이 그대로 보여 또 모순됐다 — «달성 여부는 표시하지 않는다»는데
        바로 아래에서 내 환산으로 솔플 가능/불가를 판정해 주고 있었어요.
        → 표시하지 않는 것은 «티어 달성 여부»이고, 보스별 배지·합계는 **현재 환산 기준 참고 판정**
          이라고 문장을 실제 출력과 맞춰요.
     ② 해방 계산기 체크 «주간 보스 7종 + 검은 마법사 주간 확보» — 검은 마법사는 월간 보스
        (매월 1일 초기화)이므로 «월간 확보» 로 바로잡는다(두 세계 공통).
     ③ 회색 행 안내에 «보스별 배지 · 배율 %는 현재 환산 기준 참고 판정» 한 줄을 붙인다(두 세계 공통).
     이미 고쳐진 화면(통합 단계에서 원본이 바뀐 경우)은 한 글자도 건드리지 않아요. */
  /* ① 옛 문구들 — v131 원본 · v133 이 넣었던 문장 둘 다 받는다(어느 쪽이 그려져 있어도 같은 곳으로 모여요) */
  var BOSS_NOTE_OLDS = [
    "챌린저스 점수·코인·힐데 게이트 조건은 이 캐릭터에 해당하지 않아 표시하지 않아요",
    "이 캐릭터의 달성 여부는 표시하지 않으며, 아래 점수는 참고 수치예요"
  ];
  var BOSS_NOTE_NEW = "이 캐릭터의 챌린저스 티어 달성 여부는 표시하지 않으며, 아래 점수와 보스별 배지(솔플 여유컷·파티격 등)는 <b>현재 환산 기준 참고 판정</b>이고, 루트 합계·필요 점수는 그 조합의 값이에요";
  var BOSS_NOTE_RE = /(?:챌린저스 점수|이 캐릭터의 달성 여부)[^<]{0,60}(?:표시하지 않아요|참고 수치예요)/;
  var CUT_LEGEND_OLD = "회색 행은 이 루트에서 잡지 않는 보스예요.";
  var CUT_LEGEND_NEW = "회색 행은 이 루트에서 잡지 않는 보스예요. · 보스별 배지(<b>솔플 여유컷</b>·<b>파티격 가능</b> 등)와 배율 %는 <b>현재 환산 기준 참고 판정</b>이에요.";
  var GEOM_TITLE_OLD = "주간 보스 7종 + 검은 마법사 주간 확보";
  var GEOM_TITLE_NEW = "주간 보스 7종 + 검은 마법사 월간 확보";
  function bossTabSwap(el, oldTxt, newTxt, re) {
    if (!el || el.innerHTML === undefined) return false;
    var html = String(el.innerHTML), out = html, i;
    if (newTxt && html.indexOf(newTxt) >= 0) return false;          /* 이미 고쳐져 있다 */
    var olds = Object.prototype.toString.call(oldTxt) === "[object Array]" ? oldTxt : (oldTxt ? [oldTxt] : []);
    for (i = 0; i < olds.length; i++) {
      if (!olds[i] || out.indexOf(olds[i]) < 0) continue;
      out = out.split(olds[i]).join(newTxt);
      break;
    }
    if (out === html && re) out = html.replace(re, newTxt);
    if (out === html) return false;
    el.innerHTML = out;
    return true;
  }
  function syncBossTabTexts() {
    var doc = root.document;
    if (!doc || !doc.querySelectorAll) return 0;
    var done = 0, i, els;
    /* ① 일반 월드 — «보스 조합 참고» 안내(모순 문구) */
    if (c5GeneralWorld()) {
      try {
        els = doc.querySelectorAll('[data-c5r-tab="boss"] .c5r-note');
        for (i = 0; i < (els ? els.length : 0); i++) {
          if (bossTabSwap(els[i], BOSS_NOTE_OLDS, BOSS_NOTE_NEW, BOSS_NOTE_RE)) done++;
        }
      } catch (e1) {}
    }
    /* ①b 회색 행 안내 — 보스별 배지가 «현재 환산 기준 참고 판정» 임을 적는다(두 세계 공통) */
    try {
      els = doc.querySelectorAll('[data-c5r-tab="boss"] .c5r-note');
      for (i = 0; i < (els ? els.length : 0); i++) {
        if (bossTabSwap(els[i], CUT_LEGEND_OLD, CUT_LEGEND_NEW, null)) done++;
      }
    } catch (e1b) {}
    /* ② 검은 마법사 = 월간 — 세계와 무관 */
    try {
      els = doc.querySelectorAll('[data-c5r-row="t3_geommit"] .c5r-t');
      for (i = 0; i < (els ? els.length : 0); i++) {
        if (bossTabSwap(els[i], GEOM_TITLE_OLD, GEOM_TITLE_NEW, null)) done++;
      }
    } catch (e2) {}
    return done;
  }
  C5.syncBossTabTexts = syncBossTabTexts;

  /* ── 상단·요약 «해방 예상» 줄에 같은 가정을 적는다 (v134 · 2026-12-17 트랙2) ──────────
     증상: 보스 탭 상단 ② «현재 캐릭터 기준 — 해방 예상 2027년 …» 줄에는 날짜만 있고
           «무엇을 가정한 값»인지 없어, 계산기(«12/17 이미 Lv.260 도달 및 전원 격파 가정 시»)와
           주차 카드의 다른 날짜(«2/18»)를 같은 일정처럼 읽었어요.
     처치: 날짜를 그리고 있는 그 note 를 찾아 «가정» 한 줄만 덧붙인다(이미 있으면 건드리지 않아요).
           날짜를 만들지 않고 C5.liberation.dateInfo() 가정 문구만 쓰므로 계산기와 글자가 같아요. */
  function syncLibDateLabels() {
    var doc = root.document;
    if (!doc || !doc.querySelectorAll) return 0;
    var d = null;
    try { d = C5.liberation.dateInfo(null, canonPass()); } catch (e0) { d = null; }
    if (!d || !d.endDate || !d.assume) return 0;          /* 날짜를 계산할 수 없을 때는 붙이지 않는다 */
    var els = [], i, done = 0;
    try { els = doc.querySelectorAll('[data-c5r-tab="boss"] .c5r-note'); } catch (e1) { els = []; }
    for (i = 0; i < (els ? els.length : 0); i++) {
      var el = els[i];
      if (!el || el.innerHTML === undefined) continue;
      var html = String(el.innerHTML);
      if (html.indexOf(d.assume) >= 0) continue;          /* 이미 적혀 있다 */
      if (html.indexOf("계산 불가") >= 0) continue;
      /* 날짜가 보이는 «해방» 줄만 — 일반 월드 «해방 예상 …», 챌린저스 «최단 … 해방» */
      if (html.indexOf("해방 예상") < 0 && html.indexOf("최단") < 0) continue;
      el.innerHTML = html + '<br>· <b data-c5lib-assume="1">' + esc(d.assume) + '</b> — 위 날짜는 이 가정의 참고 시뮬레이션이에요(③ 해방 일정 계산기와 같은 값)';
      done++;
    }
    return done;
  }
  C5.syncLibDateLabels = syncLibDateLabels;

  /* ── ② «현재 캐릭터 기준» 줄을 계산기 패스 토글에 맞춰 그 자리에서 다시 쓴다 (v136 · 2026-12-17 트랙2)
     증상(뮤즈 v134 P1): 계산기에서 «제네시스 패스»를 켜고 꺼도 같은 화면 위쪽 ② 줄의 날짜가
       새로고침 전까지 옛 값으로 남았다 — 계산기 날짜(1/1)와 ② 날짜(2/18)가 한 화면에서 어깋났어요.
     원인: ② 줄은 c5_tab_rest.js weeksBody 가 **탭을 그릴 때 한 번** 만들고, 계산기 토글은
           libRefresh 로 계산기 상자만 다시 그린다 → ② 는 다시 그려지지 않아요.
     처치: 날짜를 만드는 함수(C5.liberation.eta)는 그대로 두고, ② 줄의 **글자만** 다시 쓴다
           (syncLibDateLabels·syncBossTabTexts 와 같은 방식 — c5_tab_rest.js 는 건드리지 않아요).
           문구는 c5_tab_rest.js libTimingText / gwEtaTxt 와 같은 말을 쓴다 —
           그 문구를 바꾸면 여기 patchCharEtaNote 도 같이 바꿔야 한다(테스트가 두 글자를 대조해요). */
  /* ★ 닉네임 미등록 — «② 현재 캐릭터 기준» 이라고 적을 수 없다 (P1 · 2026-12-18 뮤즈 v138)
     증상: 캐릭터를 등록하지 않았거나 수동 입력만 한 상태에서도 ② 줄이 «현재 캐릭터 기준» 이라
       적혀, 주간 보스 최고 난이도로 만든 «참고값»이 내 캐릭터 기록처럼 읽혔어요.
     처치: 미등록(닉네임 없음 · manualOnly · found=false)이면 «② 가정 기준(미등록 시 참고값)». */
  function libNoChar(api) {
    var d = null;
    try { d = api && typeof api.data === "function" ? api.data() : null; } catch (e) { d = null; }
    if (!d) { try { d = C5._api && typeof C5._api.data === "function" ? C5._api.data() : null; } catch (e2) { d = null; } }
    var nm = "";
    try { nm = String((root.CH5 && root.CH5.state && root.CH5.state.name) || ""); } catch (e3) { nm = ""; }
    if (d && d.manualOnly === true) return true;
    if (d && d.found === false) return true;
    if (nm) return false;                    /* 닉네임이 등록돼 있으면 «내 캐릭터»다(응답 전이어도) */
    /* ★ d 가 함수인 경우가 있다(화면 API 스텁) — 함수의 name("D")을 캐릭터 이름으로 읽지 않는다 */
    if (d && typeof d.name === "string" && d.name && d.found === true) return false;
    return true;
  }
  C5._libNoChar = libNoChar;
  var CHAR_ETA_CARD = /^\s*·\s*위 카드\(①\)는/;
  function patchCharEtaNote(html, pass) {
    var h = String(html || "");
    if (h.indexOf("현재 캐릭터") < 0) return "";            /* ② 줄이 아니면 그대로 둔다(빈 값 = 손대지 않음) */
    var gw = !!c5GeneralWorld();
    var parts = h.split("<br>"), rest = parts.slice(1), i, keep = [];
    var lvM = parts[0].match(/<b>Lv\.[0-9,]+<\/b>/);
    var lvTag = lvM ? " · " + lvM[0] : "";
    var want = (pass === true || pass === false) ? pass : C5.libPassNow();
    var eta = null;
    try { eta = libEtaOf(C5._api, want); } catch (e) { eta = null; }
    var ko = (eta && eta.endDate && eta.ko && eta.ko !== "—") ? eta.ko : "";
    /* ① 카드 안내 줄은 패스 OFF 일 때만 참이다 — 토글에 맞춰 넣고 뺀다(다른 줄은 그대로 보존) */
    for (i = 0; i < rest.length; i++) if (!CHAR_ETA_CARD.test(rest[i])) keep.push(rest[i]);
    /* v139 — ② 라벨은 «이미 그려진 글자»를 이어받아요. 렌더(c5_tab_rest)와 이 패치가 서로 다른
       근거(등록 여부)를 보면 패스 토글만으로 라벨이 바뀌어 보인다 — 미등록이면 «가정 기준». */
    var wasAssumed = h.indexOf("가정 기준") >= 0;
    var head, basisLbl = wasAssumed ? "가정 기준(미등록 시 참고값)" : "현재 캐릭터 기준";
    if (!ko) {
      head = (gw ? "② <b>현재 캐릭터 해방 날짜</b>" : "② <b>" + basisLbl + "</b>") + lvTag +
        " — 해방일 <b>계산 불가</b> — 해방 계산기에서 보스를 하나 이상 골라 주세요";
    } else if (gw) {
      /* 일반 월드 — c5_tab_rest.js gwEtaTxt 와 같은 말 */
      head = "② <b>현재 캐릭터 해방 날짜</b>" + lvTag + " — 해방 예상 <b>" + ko +
        "</b> · 제네시스 패스 <b>" + (want ? "ON ×3" : "OFF ×1") + "</b> 기준 (계산기에서 보스·인원을 바꿔 확인)";
    } else if (!want) {
      head = "② <b>" + basisLbl + "</b>" + lvTag + " — 패스 없음(흔적 1배) → 해방은 <b>" + ko +
        "경</b> · 해방 전까지 무기·보조는 최소 투자";
      keep.unshift("· 위 카드(①)는 <b>챌린저스 패스 ×3</b> 기준 일정이라 이 캐릭터의 패스 OFF(×1) 날짜와 달라요 — ①은 「패스 ON이면 이대로」라는 기준표예요.");
    } else {
      head = "② <b>" + basisLbl + "</b>" + lvTag + " — 패스 ON(흔적 3배) → 최단 <b>" + ko + " 해방</b>" +
        " · 벨로나(2/18) 해방 후 에디셔널 잠재 작업을 시작해요";
    }
    return [head].concat(keep).join("<br>");
  }
  C5._patchCharEtaNote = patchCharEtaNote;   /* 테스트·다른 트랙이 같은 함수를 쓴다 */
  function syncCharEtaLine(pass) {
    var doc = root.document;
    if (!doc || !doc.querySelectorAll) return 0;
    var els = [], i, done = 0, want = (pass === true || pass === false) ? pass : C5.libPassNow();
    try { els = doc.querySelectorAll('[data-c5r-tab="boss"] .c5r-note'); } catch (e1) { els = []; }
    for (i = 0; i < (els ? els.length : 0); i++) {
      var el = els[i];
      if (!el || el.innerHTML === undefined) continue;
      var cur = String(el.innerHTML);
      if (cur.indexOf("②") < 0 || cur.indexOf("현재 캐릭터") < 0) continue;
      var next = patchCharEtaNote(cur, want);
      if (!next || next === cur) continue;
      el.innerHTML = next;
      done++;
    }
    return done;
  }
  C5.syncCharEtaLine = syncCharEtaLine;

  /* ── 일반 월드(본섭) 캐릭터의 링크 추천 문구 정정 (v134 · 2026-12-17 트랙2) ─────────
     증상(뮤즈 v133 점검): 직업 탭 링크 블록이 세계와 상관없이
       «챌린저스 서버는 본섭 유니온·링크가 연동되지 않고 … 위 링크 추천은 본섭 기준 참고용이에요»
     를 적었어요. 일반 월드(본섭) 캐릭터에게는 «본섭 기준 참고용»이 거꾸로다 — 이 캐릭터가 바로 본섭이고
     위 링크 추천이 그대로 적용된다(공식 1.2.422: 챌린저스 월드만 본섭 유니온·링크 미연동).
     제약: 그리는 곳은 c5_tab_dash.js(다른 트랙 수정 금지)라 글자만 바꿔요.
     · 직업 탭은 패널(p6)을 다시 그리므로(C5_TAB_DASH.renderJob) mount 한 번으로는 놓친다
       → body 의 변화를 지켜보다가, 그 문장이 보일 때만 바꿔 준다(값·구조는 그대로). */
  var DASH_LINK_CHAL = "챌린저스 서버는 <b>본섭 유니온·링크가 연동되지 않고</b> <b>챌린저스 월드 내 캐릭터끼리만</b> 적용돼요 — 위 링크 추천은 <b>본섭 기준 참고용</b>이에요 · 챌린저스 아티팩트(도전자의 공훈)는 별도 적용이에요.";
  var DASH_LINK_GW = "<b>일반 월드(본섭)</b> 캐릭터라 <b>위 링크 추천이 이 캐릭터에 그대로 적용</b>돼요(유니온·링크 연동) · 챌린저스 월드 전용 안내(「본섭 미연동」)는 이 캐릭터에 해당하지 않아요.";
  function syncDashLinkNote() {
    var doc = root.document;
    if (!doc || !doc.querySelectorAll) return 0;
    var gw = "";
    try { gw = c5GeneralWorld(); } catch (e0) { gw = ""; }
    if (!gw) return 0;                       /* 챌린저스 캐릭터는 지금 문장이 맞다 — 건드리지 않는다 */
    var els = [], i, done = 0;
    try { els = doc.querySelectorAll(".c5d-note, .c5d-lknote"); } catch (e1) { els = []; }
    for (i = 0; i < (els ? els.length : 0); i++) {
      var el = els[i];
      if (!el || el.innerHTML === undefined) continue;
      var html = String(el.innerHTML);
      if (html.indexOf(DASH_LINK_GW) >= 0) continue;          /* 이미 고쳐져 있다 */
      if (html.indexOf("본섭 기준 참고용") < 0) continue;
      var out = html.split(DASH_LINK_CHAL).join(DASH_LINK_GW);
      if (out === html) {
        /* 원천 문장이 조금 달라도 «위 링크 추천은 본섭 기준 참고용이에요» 만은 바로잡는다 */
        out = html.split("위 링크 추천은 <b>본섭 기준 참고용</b>이에요").join("위 링크 추천은 <b>이 캐릭터에 그대로 적용</b>돼요");
      }
      if (out === html) continue;
      el.innerHTML = out;
      done++;
    }
    return done;
  }
  C5.syncDashLinkNote = syncDashLinkNote;
  /* 직업 탭 재그리기를 따라가기 — 문장이 보일 때만 바꾸므로 일반 월드가 아니면 비용도 거의 없다 */
  /* ── 아이템 탭 «보조무기 상자 vs 완작 구매» 정리 (v136 · 2026-12-17 트랙2) ─────────────
     증상(뮤즈 v134 · 투스 합의): 일반 월드 캐릭터의 1주차 칸에 «완작 구매» 체크(레전드리 보조무기 =
       블랙 보조 상자 기본 장착 전제)와 «⛔ 블랙 보조 상자는 노작» 경고가 해당 없음 표시 없이 떴어요.
       챌린저스에서도 ⛔ 줄의 «교환 불가» 가 옥션 완작까지 교환 불가로 읽혔어요.
     제약: 줄·칸·배지를 그리는 곳은 c5_tab_rest.js(이 트랙 수정 금지)라 글자·배지만 맞춘다
           (syncBossTabTexts·syncDashLinkNote 와 같은 방식). 문구는 C5_GOAL 이 단일 출처어요.
     · 일반 월드 — 보조무기·여명 완작 줄에 «해당 없음/주차 일정 없음» 표시 + 일반 월드 대체 안내
     · 두 세계 공통 — ⛔ 블랙 보조 상자 줄에 순서·교환 불가 대상 명시(일반 월드는 «해당 없음») */
  function gwChipNode(doc, label) {
    var el = doc.createElement("span");
    el.className = "c5r-chip dim";
    el.setAttribute("data-c5gw", "1");
    el.textContent = label;
    return el;
  }
  function syncItemSubTexts() {
    var doc = root.document;
    if (!doc || !doc.querySelectorAll) return 0;
    var G = root.C5_GOAL || null;
    if (!G || typeof G.gwItemText !== "function" || typeof G.boxWarn !== "function") return 0;
    var gw = !!c5GeneralWorld(), done = 0, i;
    /* 아이템 탭이 화면에 없으면(다른 탭) 바로 끝낸다 — MutationObserver 가 자주 부른다 */
    try { if (!doc.querySelectorAll('[data-c5r-tab="item"]').length) return 0; } catch (eTab) {}
    /* ① 보조무기·여명 완작 줄 — 일반 월드에서만 */
    if (gw) {
      var ids = ["a_buy_legend_sub", "a_buy_dawn", "a_buy_dawn_done"];
      for (i = 0; i < ids.length; i++) {
        var spec = null;
        try { spec = G.gwItemText(ids[i]); } catch (eS) { spec = null; }
        if (!spec) continue;
        var rows = [];
        try { rows = doc.querySelectorAll('[data-c5r-row="' + ids[i] + '"]'); } catch (eR) { rows = []; }
        for (var j = 0; j < (rows ? rows.length : 0); j++) {
          var row = rows[j];
          if (!row || row.getAttribute && row.getAttribute("data-c5gw") === "1") continue;
          var tt = row.querySelector ? row.querySelector(".c5r-t") : null;
          var uu = row.querySelector ? row.querySelector(".c5r-u") : null;
          if (!tt) continue;
          tt.appendChild(gwChipNode(doc, spec.chip));
          if (uu && spec.use && String(uu.innerHTML) !== spec.use) uu.innerHTML = spec.use;
          if (row.setAttribute) row.setAttribute("data-c5gw", "1");
          done++;
        }
      }
    }
    /* ② ⛔ 블랙 보조 상자 안내 줄 — 두 세계 공통(글자가 다러요) */
    var warn = null;
    try { warn = G.boxWarn(); } catch (eW) { warn = null; }
    if (warn) {
      var trows = [];
      try { trows = doc.querySelectorAll(".tlrow"); } catch (eT) { trows = []; }
      for (var k = 0; k < (trows ? trows.length : 0); k++) {
        var tr = trows[k];
        if (!tr || (tr.getAttribute && tr.getAttribute("data-c5gw") === "1")) continue;
        var t1 = tr.querySelector ? tr.querySelector(".tlr-t") : null;
        if (!t1) continue;
        var lab = String(t1.textContent || t1.innerHTML || "");
        if (lab.indexOf("블랙 보조 상자") < 0) continue;
        var t2 = tr.querySelector ? tr.querySelector(".tlr-m") : null;
        var want = warn.t + (gw && warn.chip ? ' <span class="c5r-chip dim" data-c5gw="1">' + esc(warn.chip) + "</span>" : "");
        if (String(t1.innerHTML) !== want) t1.innerHTML = want;
        /* 챌린저스도 ⛔ 줄 본문의 «교환 불가» 대상을 정확히 적는다 — 옥션 완작은 교환 가능 */
        if (t2 && String(t2.innerHTML) !== warn.m) t2.innerHTML = warn.m;
        if (tr.setAttribute) tr.setAttribute("data-c5gw", "1");
        done++;
      }
    }
    return done;
  }
  C5.syncItemSubTexts = syncItemSubTexts;

  function installDashLinkWatch() {
    var doc = root.document;
    if (!doc || !doc.body || !root.MutationObserver || doc.__c5DlWatch) return false;
    doc.__c5DlWatch = true;
    var tm = null;
    try {
      var mo = new root.MutationObserver(function () {
        if (tm) return;
        /* 직업 탭 링크 문구 + 아이템 탭 보조무기 상자/완작 문구를 같이 따라간다 (v136) */
        tm = setTimeout(function () {
          tm = null;
          try { syncDashLinkNote(); } catch (e) {}
          try { syncItemSubTexts(); } catch (e2) {}
        }, 150);
      });
      mo.observe(doc.body, { childList: true, subtree: true });
      return true;
    } catch (e) { return false; }
  }
  C5.installDashLinkWatch = installDashLinkWatch;

  /* ═════════════════════════════════════════════════════════════════
   * 6-7. ⭐ 스타포스 계산기 (v255 이식 → v256 원본 UI·기능 전체 재이식 + 390px 컴팩트)
   *   · 원본 mini-apps/starforce-calc/index.html 의 내용·기능을 그대로 유지하고 UI 만 최적화
   *     - 레벨별 장비 프리셋(실제 아이템 아이콘 + 이름 + 시세 태그 · 클릭 시 레벨·노작값 자동)
   *     - 할인 및 이벤트 버튼 그룹(MVP 4종 · PC방 5% · 샤타포스 · 30% 할인 · 파괴 30% 감소)
   *     - starforce.gg/ev 스타일 파괴 설정 행(파괴방지 15~17 · 확정복구 15~22 · 강화 최적화 스위치)
   *     - 기대값 카드(평균 비용 · 중앙값 · 평균 파괴 · 대장장이 · 추천 · 다꺼 환산/10억당)
   *     - 시작→목표 1줄 드롭다운 · 누적/단계별 토글 · 메소/원/환율/노작값/레벨/엑셀 복사
   *     - 세부 구간표: 전체 30구간 렌더 · 헤더 sticky + 정확히 10행 높이 스크롤 · 현재 성 자동 이동
   *     - 🏆 추천 장비 순위 · 실시간 시세(api.itemprice.kr = /api/price 공유) · 등록 캐릭터 착용 장비 동적 표시
   *   · 색: 메이플 가이드 검빨 다크(#111111 / #181818 / #ef4444 / #fda4af) · 바깥/안쪽 아코디언 기본 닫힘
   * ═════════════════════════════════════════════════════════════════ */
  /* v265 — 계산기 서브탭·헤더 아이콘: 인게임 스타포스 강화 UI 별(공식 가이드 UI에서 추출한 data URI) */
  /* v267 — 캘린더/계산기 스타포스 3D 패싯 별(favStarSvg 와 같은 10면 별)을 노란 골드 그라데이션으로.
     · gradient id 는 c5sfLit / c5sfDim (고유 id) · 빛 받는 5면 [1, 3, 5, 8, 9] */
  var SF_D = "M12 3.1 L14.44 9.04 L20.84 9.53 L15.95 13.68 L17.47 19.92 L12 16.55 L6.53 19.92 L8.05 13.68 L3.16 9.53 L9.56 9.04 Z";
  var SF_TRI = ["M12 12.4 L12 3.1 L14.44 9.04 Z", "M12 12.4 L14.44 9.04 L20.84 9.53 Z", "M12 12.4 L20.84 9.53 L15.95 13.68 Z", "M12 12.4 L15.95 13.68 L17.47 19.92 Z", "M12 12.4 L17.47 19.92 L12 16.55 Z", "M12 12.4 L12 16.55 L6.53 19.92 Z", "M12 12.4 L6.53 19.92 L8.05 13.68 Z", "M12 12.4 L8.05 13.68 L3.16 9.53 Z", "M12 12.4 L3.16 9.53 L9.56 9.04 Z", "M12 12.4 L9.56 9.04 L12 3.1 Z"];
  var SF_LIT = [1, 3, 5, 8, 9];
  function sfStarSvg(sz) {
    sz = sz || 14;
    var s = '<svg class="c5sf-hdsvg" viewBox="0 0 24 24" width="' + sz + '" height="' + sz + '" aria-hidden="true" focusable="false"><defs>'
      + '<linearGradient id="c5sfLitH" gradientUnits="userSpaceOnUse" x1="4" y1="3" x2="17" y2="20"><stop offset="0" stop-color="#fef9c3"/><stop offset=".34" stop-color="#fde047"/><stop offset=".72" stop-color="#facc15"/><stop offset="1" stop-color="#eab308"/></linearGradient>'
      + '<linearGradient id="c5sfDimH" gradientUnits="userSpaceOnUse" x1="4" y1="3" x2="18" y2="21"><stop offset="0" stop-color="#f59e0b"/><stop offset=".5" stop-color="#d97706"/><stop offset="1" stop-color="#92400e"/></linearGradient></defs>';
    for (var i = 0; i < 10; i++) s += '<path d="' + SF_TRI[i] + '" fill="url(#' + (SF_LIT.indexOf(i) >= 0 ? 'c5sfLitH' : 'c5sfDimH') + ')"/>';
    s += '<path d="' + SF_D + '" fill="none" stroke="rgba(146,64,14,.85)" stroke-width=".45" stroke-linejoin="round"/>'
      + '<path d="M12 3.1 L9.56 9.04 L3.16 9.53" fill="none" stroke="#ffffff" stroke-opacity=".6" stroke-width=".55" stroke-linecap="round" stroke-linejoin="round"/>'
      + '<ellipse cx="11" cy="8.6" rx="1.35" ry="1.9" fill="#ffffff" opacity=".42" transform="rotate(-24 11 8.6)"/></svg>';
    return s;
  }
  /* v265 — 잠재능력 재설정 수단: 공식 넥슨 큐브 아이콘(open.api.nexon.com static item icon) data URI */
  /* v267 — 잠재능력 재설정 8종: mesu.live/calc/potential 공식 인게임 PNG(직접 수신) base64 로 전면 통일 */
  var POT_CUBE_ICO = {
    RED: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABkAAAAaCAYAAABCfffNAAAACXBIWXMAAA7EAAAOxAGVKw4bAAAFF2lUWHRYTUw6Y29tLmFkb2JlLnhtcAAAAAAAPD94cGFja2V0IGJlZ2luPSLvu78iIGlkPSJXNU0wTXBDZWhpSHpyZVN6TlRjemtjOWQiPz4gPHg6eG1wbWV0YSB4bWxuczp4PSJhZG9iZTpuczptZXRhLyIgeDp4bXB0az0iQWRvYmUgWE1QIENvcmUgNy4wLWMwMDAgNzkuMTM1N2M5ZSwgMjAyMS8wNy8xNC0wMDozOTo1NiAgICAgICAgIj4gPHJkZjpSREYgeG1sbnM6cmRmPSJodHRwOi8vd3d3LnczLm9yZy8xOTk5LzAyLzIyLXJkZi1zeW50YXgtbnMjIj4gPHJkZjpEZXNjcmlwdGlvbiByZGY6YWJvdXQ9IiIgeG1sbnM6eG1wPSJodHRwOi8vbnMuYWRvYmUuY29tL3hhcC8xLjAvIiB4bWxuczpkYz0iaHR0cDovL3B1cmwub3JnL2RjL2VsZW1lbnRzLzEuMS8iIHhtbG5zOnBob3Rvc2hvcD0iaHR0cDovL25zLmFkb2JlLmNvbS9waG90b3Nob3AvMS4wLyIgeG1sbnM6eG1wTU09Imh0dHA6Ly9ucy5hZG9iZS5jb20veGFwLzEuMC9tbS8iIHhtbG5zOnN0RXZ0PSJodHRwOi8vbnMuYWRvYmUuY29tL3hhcC8xLjAvc1R5cGUvUmVzb3VyY2VFdmVudCMiIHhtcDpDcmVhdG9yVG9vbD0iQWRvYmUgUGhvdG9zaG9wIDIyLjUgKFdpbmRvd3MpIiB4bXA6Q3JlYXRlRGF0ZT0iMjAyMS0wOC0yOVQwMTo0Mzo0NCswOTowMCIgeG1wOk1vZGlmeURhdGU9IjIwMjEtMDktMDJUMTk6MTk6MDcrMDk6MDAiIHhtcDpNZXRhZGF0YURhdGU9IjIwMjEtMDktMDJUMTk6MTk6MDcrMDk6MDAiIGRjOmZvcm1hdD0iaW1hZ2UvcG5nIiBwaG90b3Nob3A6Q29sb3JNb2RlPSIzIiBwaG90b3Nob3A6SUNDUHJvZmlsZT0ic1JHQiBJRUM2MTk2Ni0yLjEiIHhtcE1NOkluc3RhbmNlSUQ9InhtcC5paWQ6MDA2NDRmNzQtYTM4Ny02ODRiLTg5ZDUtYTNhZDUyOWRmZDNmIiB4bXBNTTpEb2N1bWVudElEPSJ4bXAuZGlkOjAwNjQ0Zjc0LWEzODctNjg0Yi04OWQ1LWEzYWQ1MjlkZmQzZiIgeG1wTU06T3JpZ2luYWxEb2N1bWVudElEPSJ4bXAuZGlkOjAwNjQ0Zjc0LWEzODctNjg0Yi04OWQ1LWEzYWQ1MjlkZmQzZiI+IDx4bXBNTTpIaXN0b3J5PiA8cmRmOlNlcT4gPHJkZjpsaSBzdEV2dDphY3Rpb249ImNyZWF0ZWQiIHN0RXZ0Omluc3RhbmNlSUQ9InhtcC5paWQ6MDA2NDRmNzQtYTM4Ny02ODRiLTg5ZDUtYTNhZDUyOWRmZDNmIiBzdEV2dDp3aGVuPSIyMDIxLTA4LTI5VDAxOjQzOjQ0KzA5OjAwIiBzdEV2dDpzb2Z0d2FyZUFnZW50PSJBZG9iZSBQaG90b3Nob3AgMjIuNSAoV2luZG93cykiLz4gPC9yZGY6U2VxPiA8L3htcE1NOkhpc3Rvcnk+IDwvcmRmOkRlc2NyaXB0aW9uPiA8L3JkZjpSREY+IDwveDp4bXBtZXRhPiA8P3hwYWNrZXQgZW5kPSJyIj8+Y7EtDgAAAzZJREFUSImNlmtx8zoQhh91QmADQYWgQMgHoYWQQLAhOBBqCDWEGkIEoQuhC8Hnx67lpKeZVjMd27X0XvbmpGVZ+MtKKf1v47Is6S9nd38CF9jEzKAjmDXi38gektwAABUuFxCJtwUMlq8Mxq9k6Xu47sFnuFQHzwIICGAWf4AqdP6cnid+ImskG/jV3/TTBi7Zr7n4u1qdhCBTdcKTAkZ6nu/IdiuBgxfozw4k2UnWay4BDJQSRNy4NJjc5fL5AloDd0m7uAn1vYckZw/LGh4iF2tOVH+I/CoIGBVOxnIVUkrL07ZphmHwWwv7ENd4WEOziiil4d8JOKlj1EoL11aWZxje/V+X+d6F2UZeqxNpDWDA5gCPfdXa0a2ErWIHReWAGORlcJDJHHDNx7pqdYdV4eT56fcTFhEe3iKvKAlYlq8B2/fIWqYYCogZ8jW4sjEHGSDm6o9esv2/+aaH/BxA95FJB71xIsFcMgBZDdPq5F9X6ACbQGffnA200vdCLhkRQQzMLFrIWqifWmFIKO3e4O0dSkFyQUSw/b8Qsqr1Arj0QslCkcKxe6N0A1mE0rbZDYnOTpCj5mv1SitOLAKWDsAxEl3pz5CDoAwDzBPkTAYyQrmpmactVhaJCgVz9exJZu0XTQfImfNraCKThw6bJpAcuZDWo+itE2zrC4Dj0ZPbchWPocU5BZF4mQU5vmCTV5db3+A2JyJeReAuyhGm8YaF+xVgJkEwT0jXeQGcTsjNgac1xnRR86qeo3GEl1MDtG8szagZNo5xTqG8YNNI/iisdnZNlUYcXl+3ybvOqFOH9GfM3K0YqEBenauPEe1nx/3WuE6i0dWdwqvhbWs+MIcOzj0td1pdnxqajayKxegXM1SgvLtAi6mzW5YlpZSW5T0GXxuGChV3didOEDHUQEyp/dlDFg1YDcpcMYP9xb8pO/Ab/2hVlmvxInieQXQrPLOgd8AshqlgKGKCYOSPTJ6VFMbXj9bjz+9nNN7z3KpRPo9QK1aNcaSVc/fmRZFe7Q68YT76SdTIrjEUc4kEV6xGy0Tf7C/3yr+vh79WmtVGxjYYgmD/LSyP1kMnj5z9JOS39R8uvu7a9XoSvwAAAABJRU5ErkJggg==",
    POTENTIAL: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAB8AAAAcCAYAAACZOmSXAAAACXBIWXMAAAsTAAALEwEAmpwYAAAF0mlUWHRYTUw6Y29tLmFkb2JlLnhtcAAAAAAAPD94cGFja2V0IGJlZ2luPSLvu78iIGlkPSJXNU0wTXBDZWhpSHpyZVN6TlRjemtjOWQiPz4gPHg6eG1wbWV0YSB4bWxuczp4PSJhZG9iZTpuczptZXRhLyIgeDp4bXB0az0iQWRvYmUgWE1QIENvcmUgOS4xLWMwMDEgNzkuMTQ2Mjg5OTc3NywgMjAyMy8wNi8yNS0yMzo1NzoxNCAgICAgICAgIj4gPHJkZjpSREYgeG1sbnM6cmRmPSJodHRwOi8vd3d3LnczLm9yZy8xOTk5LzAyLzIyLXJkZi1zeW50YXgtbnMjIj4gPHJkZjpEZXNjcmlwdGlvbiByZGY6YWJvdXQ9IiIgeG1sbnM6eG1wPSJodHRwOi8vbnMuYWRvYmUuY29tL3hhcC8xLjAvIiB4bWxuczpkYz0iaHR0cDovL3B1cmwub3JnL2RjL2VsZW1lbnRzLzEuMS8iIHhtbG5zOnBob3Rvc2hvcD0iaHR0cDovL25zLmFkb2JlLmNvbS9waG90b3Nob3AvMS4wLyIgeG1sbnM6eG1wTU09Imh0dHA6Ly9ucy5hZG9iZS5jb20veGFwLzEuMC9tbS8iIHhtbG5zOnN0RXZ0PSJodHRwOi8vbnMuYWRvYmUuY29tL3hhcC8xLjAvc1R5cGUvUmVzb3VyY2VFdmVudCMiIHhtcDpDcmVhdG9yVG9vbD0iQWRvYmUgUGhvdG9zaG9wIDI1LjMgKE1hY2ludG9zaCkiIHhtcDpDcmVhdGVEYXRlPSIyMDI0LTAxLTI1VDEzOjM2OjM0KzA5OjAwIiB4bXA6TW9kaWZ5RGF0ZT0iMjAyNC0wMS0yNVQxMzo0NToyNiswOTowMCIgeG1wOk1ldGFkYXRhRGF0ZT0iMjAyNC0wMS0yNVQxMzo0NToyNiswOTowMCIgZGM6Zm9ybWF0PSJpbWFnZS9wbmciIHBob3Rvc2hvcDpDb2xvck1vZGU9IjMiIHhtcE1NOkluc3RhbmNlSUQ9InhtcC5paWQ6YTFlZTVkMTMtM2RkYS00YTk0LTg1NWItNDgzYzg0MGM1M2Y3IiB4bXBNTTpEb2N1bWVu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",
    ADDI: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABkAAAAaCAYAAABCfffNAAAACXBIWXMAAA7EAAAOxAGVKw4bAAAFF2lUWHRYTUw6Y29tLmFkb2JlLnhtcAAAAAAAPD94cGFja2V0IGJlZ2luPSLvu78iIGlkPSJXNU0wTXBDZWhpSHpyZVN6TlRjemtjOWQiPz4gPHg6eG1wbWV0YSB4bWxuczp4PSJhZG9iZTpuczptZXRhLyIgeDp4bXB0az0iQWRvYmUgWE1QIENvcmUgNy4wLWMwMDAgNzkuMTM1N2M5ZSwgMjAyMS8wNy8xNC0wMDozOTo1NiAgICAgICAgIj4gPHJkZjpSREYgeG1sbnM6cmRmPSJodHRwOi8vd3d3LnczLm9yZy8xOTk5LzAyLzIyLXJkZi1zeW50YXgtbnMjIj4gPHJkZjpEZXNjcmlwdGlvbiByZGY6YWJvdXQ9IiIgeG1sbnM6eG1wPSJodHRwOi8vbnMuYWRvYmUuY29tL3hhcC8xLjAvIiB4bWxuczpkYz0iaHR0cDovL3B1cmwub3JnL2RjL2VsZW1lbnRzLzEuMS8iIHhtbG5zOnBob3Rvc2hvcD0iaHR0cDovL25zLmFkb2JlLmNvbS9waG90b3Nob3AvMS4wLyIgeG1sbnM6eG1wTU09Imh0dHA6Ly9ucy5hZG9iZS5jb20veGFwLzEuMC9tbS8iIHhtbG5zOnN0RXZ0PSJodHRwOi8vbnMuYWRvYmUuY29tL3hhcC8xLjAvc1R5cGUvUmVzb3VyY2VFdmVudCMiIHhtcDpDcmVhdG9yVG9vbD0iQWRvYmUgUGhvdG9zaG9wIDIyLjUgKFdpbmRvd3MpIiB4bXA6Q3JlYXRlRGF0ZT0iMjAyMS0wOS0wMlQxODo1OTo0NyswOTowMCIgeG1wOk1vZGlmeURhdGU9IjIwMjEtMDktMDJUMTk6MjA6NDYrMDk6MDAiIHhtcDpNZXRhZGF0YURhdGU9IjIwMjEtMDktMDJUMTk6MjA6NDYrMDk6MDAiIGRjOmZvcm1hdD0iaW1hZ2UvcG5nIiBwaG90b3Nob3A6Q29sb3JNb2RlPSIzIiBwaG90b3Nob3A6SUNDUHJvZmlsZT0ic1JHQiBJRUM2MTk2Ni0yLjEiIHhtcE1NOkluc3RhbmNlSUQ9InhtcC5paWQ6NGRlODY3NTYtMDM4Ny0xNTRkLTgzZTktMGMzZTgwYThmNDQ2IiB4bXBNTTpEb2N1bWVudElEPSJ4bXAuZGlkOjRkZTg2NzU2LTAzODctMTU0ZC04M2U5LTBjM2U4MGE4ZjQ0NiIgeG1wTU06T3JpZ2luYWxEb2N1bWVudElEPSJ4bXAuZGlkOjRkZTg2NzU2LTAzODctMTU0ZC04M2U5LTBjM2U4MGE4ZjQ0NiI+IDx4bXBNTTpIaXN0b3J5PiA8cmRmOlNlcT4gPHJkZjpsaSBzdEV2dDphY3Rpb249ImNyZWF0ZWQiIHN0RXZ0Omluc3RhbmNlSUQ9InhtcC5paWQ6NGRlODY3NTYtMDM4Ny0xNTRkLTgzZTktMGMzZTgwYThmNDQ2IiBzdEV2dDp3aGVuPSIyMDIxLTA5LTAyVDE4OjU5OjQ3KzA5OjAwIiBzdEV2dDpzb2Z0d2FyZUFnZW50PSJBZG9iZSBQaG90b3Nob3AgMjIuNSAoV2luZG93cykiLz4gPC9yZGY6U2VxPiA8L3htcE1NOkhpc3Rvcnk+IDwvcmRmOkRlc2NyaXB0aW9uPiA8L3JkZjpSREY+IDwveDp4bXBtZXRhPiA8P3hwYWNrZXQgZW5kPSJyIj8+VMiVLQAAAuJJREFUSImNluFx8joQRY8yNLBfCWpBlGBKcEqAEnAJoQRcAi4BlxC1oBK8Jej90ErYkLygGcZg796jvSshu5wz7wzn3Etgztm9k7t7R1yAnO9AB7oHQJPyz7msb8B+hdSZF3EYOZQHYgEBlqUD/oa9QH4TF8LmqkQmUZTIsoSn3C2sQVYBwLwRD5zx9BaprZzERGJmkogSyYv/EbarN+sCGHFN3NPZtW+idXh6PD2CEC3+J1jO2X08A4ro0Sr4QlazruJboBDo6bji6fAcmaTkLHfBOZddqapYBBDtKnhAEHzrw3MlxbxkdxJKIjLSq5ZnUfl30NqTGfSERiV0N4NFxBr8sK9vPXmIlxglEnTCm7gEac9b4zUqF6+QSsO//B10IElvoEdSAW3FAQ5jqmVyi49os+vOkA54bxL6CDhLgUXpzEKskldxFZDVXG4ia7seQ5A2aUW56MHWWLcN1IkpKmPUUpcBvDwrwscWEOj4xhMQPB4PAjOr0vRk/aMABKQrHwKcu3sD1rFriVZFZKDjSi1n4kCSyEUPxTpK/z5XgJtfrPLETLFdldq6bSUgdFxJthQjkwELc7BF8RlLtng4+isDAyc+SUR6vvFWRrK4J4ipkQicm4W14WsLEMBDzxEFbtxJRKTtrV96YqajrDeetl1frWoQixaECwPBdhboa080Kn0S9Fh8DRw30P8bSuKLs01E2+btoyfZhv3YJkQiowWWNs6cHqAnniiM7EnMKMnyB5KmTXDbJ94Do5KOM8ksAyVwZWLfGLWZdRz5ZmJPIJSJaaJPnpQefzu7nLNzzuXlLngveFVmmammzxx+tsyW6CXuCQEgkrQs3RQVFPZDOVN2UL6Ug0ZZ7kIfhIukV+FnTnUxQQS6uUxsfyoPNofW+sYaJkG4rP5tv8QT62+rRIEu/Sxeh/vtlageoRUGZRXWnowejsbbD9uJvmj99d61hsG28X+Jvw15hq3Huy93/wEwKrdrmJfLawAAAABJRU5ErkJggg==",
    ADDI_POTENTIAL: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAB8AAAAcCAYAAACZOmSXAAAACXBIWXMAAAsTAAALEwEAmpwYAAAF1GlUWHRYTUw6Y29tLmFkb2JlLnhtcAAAAAAAPD94cGFja2V0IGJlZ2luPSLvu78iIGlkPSJXNU0wTXBDZWhpSHpyZVN6TlRjemtjOWQiPz4gPHg6eG1wbWV0YSB4bWxuczp4PSJhZG9iZTpuczptZXRhLyIgeDp4bXB0az0iQWRvYmUgWE1QIENvcmUgOS4xLWMwMDIgNzkuYTZhNjM5NjhhLCAyMDI0LzAzLzA2LTExOjUyOjA1ICAgICAgICAiPiA8cmRmOlJERiB4bWxuczpyZGY9Imh0dHA6Ly93d3cudzMub3JnLzE5OTkvMDIvMjItcmRmLXN5bnRheC1ucyMiPiA8cmRmOkRlc2NyaXB0aW9uIHJkZjphYm91dD0iIiB4bWxuczp4bXA9Imh0dHA6Ly9ucy5hZG9iZS5jb20veGFwLzEuMC8iIHhtbG5zOmRjPSJodHRwOi8vcHVybC5vcmcvZGMvZWxlbWVudHMvMS4xLyIgeG1sbnM6cGhvdG9zaG9wPSJodHRwOi8vbnMuYWRvYmUuY29tL3Bob3Rvc2hvcC8xLjAvIiB4bWxuczp4bXBNTT0iaHR0cDovL25zLmFkb2JlLmNvbS94YXAvMS4wL21tLyIgeG1sbnM6c3RFdnQ9Imh0dHA6Ly9ucy5hZG9iZS5jb20veGFwLzEuMC9zVHlwZS9SZXNvdXJjZUV2ZW50IyIgeG1wOkNyZWF0b3JUb29sPSJBZG9iZSBQaG90b3Nob3AgMjUuMTEgKE1hY2ludG9zaCkiIHhtcDpDcmVhdGVEYXRlPSIyMDI0LTA4LTIwVDE4OjUwOjEwKzA5OjAwIiB4bXA6TW9kaWZ5RGF0ZT0iMjAyNC0wOC0yMFQxODo1MzoyNiswOTowMCIgeG1wOk1ldGFkYXRhRGF0ZT0iMjAyNC0wOC0yMFQxODo1MzoyNiswOTowMCIgZGM6Zm9ybWF0PSJpbWFnZS9wbmciIHBob3Rvc2hvcDpDb2xvck1vZGU9IjMiIHhtcE1NOkluc3RhbmNlSUQ9InhtcC5paWQ6NDUyODlkYzMtNGE2MS00N2U4LWE3MmEtZmY3OGZmZjlhODZjIiB4bXBNTTpEb2N1bWVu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",
    STRANGE: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABkAAAAZCAYAAADE6YVjAAAACXBIWXMAAA7EAAAOxAGVKw4bAAAFF2lUWHRYTUw6Y29tLmFkb2JlLnhtcAAAAAAAPD94cGFja2V0IGJlZ2luPSLvu78iIGlkPSJXNU0wTXBDZWhpSHpyZVN6TlRjemtjOWQiPz4gPHg6eG1wbWV0YSB4bWxuczp4PSJhZG9iZTpuczptZXRhLyIgeDp4bXB0az0iQWRvYmUgWE1QIENvcmUgNy4wLWMwMDAgNzkuMTM1N2M5ZSwgMjAyMS8wNy8xNC0wMDozOTo1NiAgICAgICAgIj4gPHJkZjpSREYgeG1sbnM6cmRmPSJodHRwOi8vd3d3LnczLm9yZy8xOTk5LzAyLzIyLXJkZi1zeW50YXgtbnMjIj4gPHJkZjpEZXNjcmlwdGlvbiByZGY6YWJvdXQ9IiIgeG1sbnM6eG1wPSJodHRwOi8vbnMuYWRvYmUuY29tL3hhcC8xLjAvIiB4bWxuczpkYz0iaHR0cDovL3B1cmwub3JnL2RjL2VsZW1lbnRzLzEuMS8iIHhtbG5zOnBob3Rvc2hvcD0iaHR0cDovL25zLmFkb2JlLmNvbS9waG90b3Nob3AvMS4wLyIgeG1sbnM6eG1wTU09Imh0dHA6Ly9ucy5hZG9iZS5jb20veGFwLzEuMC9tbS8iIHhtbG5zOnN0RXZ0PSJodHRwOi8vbnMuYWRvYmUuY29tL3hhcC8xLjAvc1R5cGUvUmVzb3VyY2VFdmVudCMiIHhtcDpDcmVhdG9yVG9vbD0iQWRvYmUgUGhvdG9zaG9wIDIyLjUgKFdpbmRvd3MpIiB4bXA6Q3JlYXRlRGF0ZT0iMjAyMS0wOC0yOVQwMTo0Mzo0NCswOTowMCIgeG1wOk1vZGlmeURhdGU9IjIwMjEtMDktMDJUMTk6MDk6MTErMDk6MDAiIHhtcDpNZXRhZGF0YURhdGU9IjIwMjEtMDktMDJUMTk6MDk6MTErMDk6MDAiIGRjOmZvcm1hdD0iaW1hZ2UvcG5nIiBwaG90b3Nob3A6Q29sb3JNb2RlPSIzIiBwaG90b3Nob3A6SUNDUHJvZmlsZT0ic1JHQiBJRUM2MTk2Ni0yLjEiIHhtcE1NOkluc3RhbmNlSUQ9InhtcC5paWQ6M2UxZjU2YzYtOTQ4OC1jNTQ5LTlmNjYtYWZjYWU4Y2M1ZThmIiB4bXBNTTpEb2N1bWVudElEPSJ4bXAuZGlkOjNlMWY1NmM2LTk0ODgtYzU0OS05ZjY2LWFmY2FlOGNjNWU4ZiIgeG1wTU06T3JpZ2luYWxEb2N1bWVudElEPSJ4bXAuZGlkOjNlMWY1NmM2LTk0ODgtYzU0OS05ZjY2LWFmY2FlOGNjNWU4ZiI+IDx4bXBNTTpIaXN0b3J5PiA8cmRmOlNlcT4gPHJkZjpsaSBzdEV2dDphY3Rpb249ImNyZWF0ZWQiIHN0RXZ0Omluc3RhbmNlSUQ9InhtcC5paWQ6M2UxZjU2YzYtOTQ4OC1jNTQ5LTlmNjYtYWZjYWU4Y2M1ZThmIiBzdEV2dDp3aGVuPSIyMDIxLTA4LTI5VDAxOjQzOjQ0KzA5OjAwIiBzdEV2dDpzb2Z0d2FyZUFnZW50PSJBZG9iZSBQaG90b3Nob3AgMjIuNSAoV2luZG93cykiLz4gPC9yZGY6U2VxPiA8L3htcE1NOkhpc3Rvcnk+IDwvcmRmOkRlc2NyaXB0aW9uPiA8L3JkZjpSREY+IDwveDp4bXBtZXRhPiA8P3hwYWNrZXQgZW5kPSJyIj8+fzqu+wAAAudJREFUSImNlm114zoQhh/1lMBQEAUtBF8IXgguhARCDKGCUENYQagg7EDIQND9oQ/bzfY0+hHn2KP3mU/ZrpTCM8s592BYSnHP7H19Vvzv5x/EBzT+BkDVxrOfYN9CjuIASQVUwd+qgTc+ieB/hj1AHsUBBJGvlkKeLoDxuQCeb2ED0g3u9zummS2DiCBVjyl4AMwYwJwVazAz+LydtTrMlVJwzpX7/Q5A3HL1U3bvjwDDarbaw6yGGUC9mhmTrQD8uiZKKe7lBEi5iVfAFDzSxNQMw/AiCIJVZQSGLVKdy61uH0vAOVdeerpMM7On+VlXykYvhW+pq+I24FW4RtQ3B72eqvfaAZZWkMAcpgpQwTeoquF9jbDX5Jg6VTuJd/uHwqsaEYGUAHi/TGCZTAAR1PYYD38xA5+r+H+x1csHLuRHSGRGEPDVzbc1gQjvi4FllGlsEmqEPm9gid9xr08FK6sGLj6fIb1V67WnxrjGjAHvi57yTFr5Fa0VXg4qdsAda5JWRGaWOZCyMk+hQoAYE6rKW8y8LwFLK6rGNdVm8N5zu11G6uK2scwT13UbkJcjsQPUjJQyOWfmyY+hfFtrvd7SHu2yzKSUSSlhplyWecxab/MB6SH3DpqmAAbe+y/B74kREUIIgDHPc+2yMWf7rn1OrOayd07Ouqf2sEG1z0671+xTSlXY7DRroyaqRrCI+Vs9FtoxssPP25o77bdG0VdWBYxFEqoHyO6lkoAJ3wbOSFm/MvZWBda4MU8T3kurpY4z7BRJz0jQSGYhdQmDaQ7EmPYo1BiHjRnLPBG3hIjH2iE5s2F6gJRSnHOufCyhet8i6ivGdPKqRiIjuus1Ir4CsH4S1/1vSSmluFeo535/B3wsEYCN5TRTJ4zUoRv3qjKzbUO8657SNV4wR5hVWJ/hS8jkdEQaZsaC/lO8L/fd18oOCwC1sGoj1ysTF/pw/lv8R8h3sGNBfxJ/GvIVdlzPfnf9D3HX5aeiq4nfAAAAAElFTkSuQmCC",
    MASTER: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACMAAAAjCAYAAAAe2bNZAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAADsMAAA7DAcdvqGQAAArUSURBVFhHdZgLTNRHHsenSqnVVC9G7uzZNG1tm/RxttHYu6Ypd7nLUY25NmdrjDU1Ps5X9UAXUSzIS4uipRRRPMRrKaBYKVK0UvCFvHfZBRfkIQLKQx7LQ2HZXfb//F5+s/y3y8JN8stvZ+b3/82H3/xmmBnGvAoAkhkAXgGwFID/+O8neF840+QJ3IjygX1gEUTHWoj2NRAdSyE53wewwNPWu4yP4Qtg3rjMBjDT204zpIFfAvAPAJ8AWA5gDgcIZz4wM19cYzPQ9PJsOFqWQxyMhDSkg9CxAtLjlbAW+nE7lz13O5UAeBHAsxqQN4sGQzIHwIcAAqHIe+F49A4HMLNZ0LN5KGMLULfwNVhLdHA+SMdYYwJsBh2shvWofWM+2f32NyyAXDY1NcFisUwQaqO+ZcuWrdGAvFlcodWiI429C0U+AkVMhjS0e8S46iWUsJdgYG85K5i/WPvCSmXoYprquFOuDl+7oAz/ckbujtkG49OLyY7c0cCZmZnw9/efINSmAY3Pgt9kEC0fwpnPUGf+AkUcjlGl0TxV6MuRHsasFowswFHJ1joNLEg0vxCnDJ7Tq6OGNtJK/7fXhfq3D1C/FhEa9OOPP0ZRURE6OzvdMgXQjKlBKCdoOir85uPx9fWq2Fusir118kBamlz11D5Bz+KdFex77xwgcVY+lUH9WlTCwsI4TGpqKnbu3Mkh6Ddpaieb8W8ngfiM58Xc4SL2oqOULRZr316pWosLVaG7T7XebJbq/5CnDUxFURTIsgxJkrh4gtFAGohnVEgoIgQ0AcZjCfqgg83EXeYHM3uV54SJrZEM0/fK99flqLbb/Z4QqgoUZrbg6rlWOMdErqkuir9C0YDeU0QAnr+9YZ6FpWEWDEtmopj52crY66MV7IMxA9smVLHDYvXTmZ4QVAoym3HjQitKf+pA+eWHqPy5h2uqUzv1/z8YzygRjJYzGsxyqLaVGDG+77jz97ecFb4BkoHtEA0s0TsSV8834UZOM0ry2qD/pQvdbXY3IBWqUzv1e8IQAAF5C/VNhBHtiyBZN0HoTVSshmSlc88RseZ3JzwjARW4mXcHxT83orygBcabHehrt/GuRv0jt1ChduonOw3Ie1lryeteSZSn4ewJBsn5Vwj3AzBSuh228rPqaLmZDBx2B3d+7VIVj0pxYS062wZ4W11lF9dtdSNorR3mv0lT3bP/h3M/uYGmEupb9ke2hq9cDqPIoYpoTYTzfpr6+JcsxZJSTEaFV27A6RS4U4pM8XUjyopqUFXaALOhFQM9VhdE/YBbqFA79ZMd2dN32nR7i1jJPoGJvdZ9bck8WkAEEwPFlqFK/SWq0NWsOup7NBhNqCiKipIiPcpLjKgqN8NsasaAxRUJrVCd2qmf7MheW10lRRVu4SCm6cdF0+x1jtsLl6Jzy3PoqJjLgNEVkPrC4HxwXnU01qiORosG09zUwh2VFeu5qKrK95SS4nJUlhtRXVUHc3UT6m43c011aqd++o5AzqX/iHPpOei3DKKkqNINI7fvKFAsp1IxcisSYudWwL6KQV7li861C4S2VQFy25pI+f6GfA2GHB46+CViY48gNPQLNDe1ckCCkiQZ5aUVqKww8H2GNNUFQYIgiDifkYsfMvPw+eeB2BuyH8G6EDcQ+Vce5Tao1usFir3mBMSHgVBtHzGIzKfnKpvnMLHFDgPb5DRMS9VgQkP349ixeCSfTEHKf85wfehgLO7dbeNgWqS0HZggsjJyceHsJezRhSIm8jCXyIhD2L8vDFu3bHfDiE3LcoV7H4UJ99cHWFv2L4RSNGcyjJ6laDARByI5BJXLeYXIy81HZvp5DkV9BBAREYHa2/V8OggkMFCHg9FxiD96Ese/TuVCGxxB/XtHEEqL9K5p6jtlkgczshTrtQOS/e4aqMPvTYbxiEx0VAy+/+4sim/qJyQqQRFQWFg4Bzr7fTayMnIQui+Mg2gAmpw+cRZxsQnYHRTihlFHDV2K/U616mzPVcTBeEDaORnGIzKHY+PwQ1YOB6gxNqGxrh2Gijpepwh9Hf8NdDodh6EpiAiPwVdxJzhAZZkZl7JLoS8z83rCsVPYo9uP0lsuGGX4eptir9GrzrZsRRwgmEAOQ/+lCUYysg2iaWqYenMb180Nrg3t4o8/I+l4shtm+7bPER0Zi6TxqORf1HN9Obt8Shjp3vIcpScqQR4pCIXYtQ2wr3bD0OlNMvpsEGvmn9FgKFkpAlpkOu8/woN7FvdUTYTZgYNRR3Ay8Ts+eLWhCVfzqlFVUcfrxw4nQbdrr3uaRCNLlvRsPYxzl6B71/NQTPNcRwczmztW+8Y7cvuuaGUwq0aDoZyg3KDk9S4Ek/hNEoe5kneVR4aSNCnhzIR8IUlOTMOhmKMTElg0P5si6p/8zF7BFvFg8B34RtQMR1/BIthrYlTHvSp1rKXXc5+JO3IUp1P+y4F6uwc5iLHyDs5lZvNlr8Fs2bINB8KieQTOnMriEMVFlTiVlI4jXyYg7ItIWPoGkXP+kitnLKeL5Y6wSLSu/FPXlefGYejQLVvDIfbnQuisgrOlXYPRdmACoiVOeVKYX8SBUk9/x9s1mM2bt2D/vnA+VQRCK4ry5PDBeISHuUBoj/kxK298NZWbYa/OwejtUIw1vYtHD+YwyOI6yI5oSIPfqs6HN1VbVanUtu4CfUD/AggoOHgPDh08hPivvuZ5cvLEKR4VaiMY2uI3bdyEPcF78UVoON/koiJjERl+kNe1zU4DUfqSS1VryXXV0XAWQlcMJOtmSE5/OrT8E5B2QB45ptgbD0utmzdIphk7PQ9XGlRISAgHiI09zHV0VLQbZuPGjdgVtBvBumDsCd7HwWjqKEdyslxTwyPy+EqD0peUIfec2C9bq8MgWnSA/VMAfyaYv0EWV0Mc/ACtwa/YKma9OeHYaWTp3lAEQDsvCU0j/cUD/YMICgxCUFAQjxJFgiCmTZvmStiqJzPEhiXJ8kBGjmK7nadY9QcwlO+Psfb3IDkD6CpNMIsAPI+qlJlTHsj1LESseSZR7j1+xxuKQEgTDEWHgEhr00Ei1C25LJqmJ3A/xic/Fe4sXQFr4VaI3eFQhjZgtO81usARA8HM8rjUT7qqCOUsQG75MESx6uvUsZZ+1VryUBuIQDQYTdzTYTP2qfaaDtmSViDVvriZ/JA/8ouWv8yHvWUJBBtdn+mh4Dl+iXPfrae6xBUzP5Q/s1AeuhiiOttp625QR27olceXa6WuCL02sKcINS9nK4PZ1ard3KQ46qtVR+NVeTBjO/S/f4X7I7/kn14wXBf+VwEsnHTX9r7eFp1mM4buRi1QHJ0HVGEgVxW6CtXRW2nKyK18uSfmW8E4PVrQszi6QXJdxSKdpqd2ST3xiepYQ4HqvJ+rjj1MVxxdkbbevNfJn+frhMfTCD0yzJkA4wXkghp5uBCyTQd55Kji7E+E1bgLjoYUufvYTsHk+w86x4oGtpq0YGQrKNfQtjEAjruximA5BvlxJGTbbjitAeg2zUS36Vf/v754UJr4erO4i4fRIsjiWkhjWyGPboXQsRxCpw59af4wsYV0oIaBvc411emphJ5E6MYhWf8F0fEZZOEjvmq1RyTQjE4YZ0LbpDJuQC9YtNooyT6gjQn2wcVQbB/iUdHzfP7L2GxcY3O4prprAfiit9Zv/BXrvfEXsDfHH4fIp/dwvPwPcZWOYLlFByEAAAAASUVORK5CYII=",
    ARTISAN: "data:image/png;base64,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",
    STRANGE_ADDI: "data:image/png;base64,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"
  };
  var SF_KEY = "c5_sf_v1";
  var SF_ICONS = {
    arcane1: "data:image/png;base64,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",
    arcane2: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAB4AAAAZCAYAAAAmNZ4aAAADEElEQVRIiaWW7XGjMBCGH27SgFKCUgKUACVACaYEXIJdAi4BSoASrBLYEqwS9n4IYcCO47vsDDMYgZ7ddz/khN+Z7n4n73745zdQ1RJVna8yOhKvl/a2h0/B0+qXVaAK99KTfL1m/C9Ym1xx3i8Phu5z5US5d+A3AT6AtW1UVUttctU8vS3X1KE6oaqlqpZPpf8fT1QnKKobZW4eFg+HhKK64b3QnTJsCtiSJOk3vH8Fa57eGK41l2OHuPuCABawKYgD5z3eC6c8I29m2Er2f6lqnToYrjVF1m6gzFAB+tHjvCc1huuQcRyvjOfwztSFfd6NWAHy9EZqTJCOu6TGGOzqZQFEHMZYjDF47xEZacuKvLlH/Qq8APe5PBwSxjNcRDfQaKehAukXVYo6hGpNRZNDcYGPdyNcQ8UFaL5ai5AIjUBjLEObUdQdTQ42By6POdapu0d5Gqot9FQhDo6XO1TcCtomjHVPUd3IiitDW+G9ION9j6+w5UZq1QmOtS5RrjfElkjfU5+DU/viWg+TaLGqAY7jFScZzHUVwapaMtY9o+gdBssojNDUPPZuNAH8ygHvBe+Foa2WSOPaRuq8CTk6DTMwzl/pF7n28keg8x6ZZTA75/bQCNZwsnRhxkqP9AnSJyCPRX8sukWNCPTzsDAm1PizSt/bB4D0PTZNuFyCzM6FXmxPGZYerGLzBOa8HuvtAeG9cB0yimqbCu/lW/AfAFsql7lSDydIU7A2pT5e59eCVk36ifN+I3fMY1GFUbq3qMJTMFQ4tyiNmyOTbzwusvZ5VHP/xlQM7WM9bMHSI+KQHsZZ5ubw7TcM3ecS6XStGNqKoftcWqyqQ8qKutu00NoS5uIqvhrEC9ZYyjLlfOmxxjIMoQ+Xw30XnbhwIo1nllaM+fdeXoOttUxTusCBDTRGsp5A0c4jiO+wNmd0n5u11F5fggF0OLCcm0tQbguLEADx1dKv3vuH3o02D5RvwTAfDtZavPdYM4Q8EirV0C4V6iTD2nAvci+u+GxxPKy9/Wfvx7+mPzn/w/4A/AVLp9K+Fx+N4wAAAABJRU5ErkJggg==",
    arcane3: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACUAAAAhCAYAAABeD2IVAAADw0lEQVRYhc2Y/ZGjPAyHn725BpQSlBKcEkgJpARSAikhWwKUACVACaEEXEJcgu8P24R8k9ubd17t7ABeW3r0k+yQ/WK5+Zvnrw/nL1mzfBLgq9JjB6iHFQDOuZcLjDE458h1ZIhz+7D2bcylUBNYUXyx2ggAItfXZKdmYL3VCcg5y2A3n8ZbBuW992PjfVfgy8x7EfGq6lXVV6X3Zea99/k0JzNnb/TkeVzKp7a4fGXmGZyjO+1ZrfqnE42OdKc92001jX2q1JJJvsw8aph6qskdu1buyuac43xyHPYXYVL5gMVgv5aQz4EKc2bXCudzBsDYhYDjaGhyx2ojqLmsNSKIaLjXEywo5TsoX2bXPtLuSyVcb3V63rWCSsehXl2BARPYEnurVFLpakw6RGQ6FtK1MGes2y4O/tdQyZJCANZtyXVERCjzEZUOgNau3/pZUsLFUHMTEVq7xjnHd7vGuu2kXGr+n5TwFdRdP92aqk6Q8+tP7aVSj/rpb8x8CPtX5fupveur/wSqKD6b/xIqi40633nJbvvnVT/V9Xze+2Z/BuWr0l85WxJ8ieXZ+/U/Kl84NOXycwP86Fho+3DQvuqrl1D9m62XQEQEJIA9s6TQ/LPwmb3uqds0o6noBKSiNE2HRrgwfh90np8Rocgf+34GNb36wn2TC1GVmLGIIAqCIqKo6kW9F1a3w9MSvu2pqUSzvlFRqqqJil1OdYnjRs3DUvbD/uL3RQmfQn33OxCiKhquGtUQDerE+xRECappmiMXtN4OZObyNjrMABdBCVDmDUII0DXdLJBSlOE0VFGKKsPW1MUxm7IvqwJRg4pyaDcYE/rTiIRvNhL8q+jDEt5C+ab0GBPABrubVEmZa+yhG7v6vmVr2qopEVFM2ixC8Cvhnb04gjGCCnelvlOq7geGAYojqJope42Zl1WBraltTZsfDbbmAFhb850fpx3lbM2h6SpUlKwAo2BtSNZoLD+hF1UNY+X1DkpE/DH3FJlBhKiGcGwCRFnlU1MDA9DP7gegtzWpUfoIuj82ZRgYWuJxRlGBrTkUVXj96bqO3fd2TGC/AMbKq4qZFmVlWBSBDqk8sX/2M4h1vLezsc0M1Nmab1HIsxwRODaCrdkl6LIibppLCX+PlRdAu66beiUucjGAxN8EZAG73n89+t5+NZZ8p+f8OPm2ca7EZ+lOTWXjZ+3v5Ex0CupS4Jl/iYAOcE+AHlnyldS/S2qsvIsJr1NSX/EPmtSIQS3/wKJSRgu6GdDwLql//g+HB2Ap4U9V/n/ZHxkV0HIowvwLAAAAAElFTkSuQmCC",
    astra: "data:image/png;base64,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",
    cupo: "data:image/png;base64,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",
    destiny: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACUAAAAmCAYAAABDClKtAAAFO0lEQVRYhdWX4XGzuhKGH985DaxL2JSglCCXgEvAJeASRAl2CXYJUAIqAZWgLWHvDzBJzk1ykpzvm2/uzjAeMEIP7767EvDnw9dji//8IZA3Md8ivAP3J8O9dt5NvkH9DqW+88a+qkTS82vFfj2Uu38VzL12Pt/i434H/K/fQYWdt0mB3YdA7ux2298f3fdLwgd3b6O41+61Am/u+dvvL5q5JvFpkjpUrTfXx+T15vIAG9x9vsXX6XTWlH0G9O30uXcCKJgiGUEwEwFQTeyPuwqQ8zqgGVBbTNxfM10b2O17+CRdP/GUAhFig5SM2eMa82SUcamm83WlagMB43CODAn6x/VP4odQsYEYkCyA7Y+74LXjSsIU8mhc2sXsVgoGzJPw9LyAXcfx0wm+7Xj3LgARmtZKKZQQ9ocncXcsn7BSEFV6LgCU0QBIekRUERWQ9Ki6d+f/iVKGScHKvRRVNZF6eylt1cQ82ZJPgCgb2JULQUDvh08n+HJHd+9kVSmAYKZWStD9cc/+uKPeXhWTJABaAVXQKIgq+ZrJGUoz4LWDDyrwO0q9GJySQXQB3KoO1cR0KwCUAlf9+GGn43V7X37aON27xn2a3N3dp1qnuQ4Xd9Xk8y36fIveRvE2itepda+de+28Tq3XqfUm1TfLyeC+3PPOkvR1pUxt7T5qZmAi52uPhMDxHgh2JKUGUeF0vJJSw/NRAWFIIyEKlO1pu8Nut4L0/zPVlzxVpypWglgJ5Aync5Zjf6e5dQAM3R0ACResLKZ+PiqlnCnlvFYdaAyoJnhJ2evj6zFPLvPgYR48zYPP8+Ae22GTvk7tdv5I3yNN9bakxtdU8Wqp+WzOT5Wa57ouKQSgMdDDqSd2ESRh+URfEmaFwzmSUkOWG/Bi/npznp727J966s3P9ebP9eb7bymzlr66J6nzrPPkzTz5oJpcNXmafVOou9Vl13irXqfWQzN4aAZXTQ64CO7D7D5Nsw/zxYe5WRfvT+ON0V/6UIhQskkxMw0CUUJguowgbAqN9ztnOjo9I+FCk+B66Ll0HUKHaCkmpUiIkXI3TGwpmC9Crat/AFoIAbLKsnIFQ2hSBIlkYOTCeL8Sm2YDws7cj8KQOhBMKCNiRVQVu56BjFD2x93XoUAENC5ACrRBxFQVGQ06ZQHKMF5Hmq6l5YSEC32B3EdUM6LZEMuCFbAMNgKGYLv9qXzA8X5Uv6l76tzT7D67+8XnOvll9dDaNT22g6fp5TzN7iEkn4fZ6zRU96F6TYN7nd276N79o4c+VMoILIahgGkhUExoV4UCcDiNDJe4nWNnrgchpQ6TvLiPIAgK/Z2lXf5jut6FmtzFQAwVhJiLAS9AY4bz9S1QX+B+jixWoQCjWUbEIox3lqG22/U/g1okIgBxLNCpAFDuB2gGAGK77CgfQKGAthEhjgKjbKqM46pQ+QnQ36G2Vf8BZM2A5hMxXLYBfYEIoBSMEWOF0IIZu/3pRyBvoCZ34UWpLTQGMlDCBbkf0GZYgAQwMnCVJXeGYU/P+38Ns0FhYKBmaGEp/UcEO1PGvAGt1BnhijE+P+++V+JfhTKQ5YME2a7aeds9asOrP80Ey0CRx6jfASWytE0zytoXNqBrMQRDZE0bloVSBDPktzHxF+tXUC4UUUK/JkSAqIZQEIR1g2fQJugPYIu7fgdUKYtKKoxBwQpaDA0BW9IlCkEWiFygP4L9qCl+Ger4tLPJ/WFYMxBZ3SWYQFlbxTiyNMQfN8WvxrYNnaoLAqUgAqgYIiNC0TVV/6oh/t/HfwHN1oCvyiECngAAAABJRU5ErkJggg==",
    dev: "data:image/png;base64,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",
    domi: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAdCAYAAADLnm6HAAAEkUlEQVRIiZ2X7ZGrOgyGH3ZOA0oJ3hJICaQEKAGXQEoIJZASoIRQQihhXUJUgs4P2wSy2btnriceAsjSq1cfNgX/MEYZRVGE9EMBUVAa9QrYD0uL33T/+enF4C6CCtGSAjhAonEA1YTkbmagBVA9FahSfC4Z2I9A3r64lKMQVERwKCEZckAJuIyiUX8xM4rivX77KtFl4dD8bOvbw0s1CqqgVMkookxAFxmIw6uvt8ZHGRogiBJO+EyTATxGfgSxC0FXjaKKk+i1kGkXFpQyiU1krjXqu9TQTH58SwMUhwa7D3D02CuIj/ynrccYcDScg9dkqAcmBVVhIVJfZyaWKa49TxFEBnMfnjOzcO739yu61ft6dAQtURxwRRgFJCY/E1ALgKJefWl3R3EM3AeY5wgiebkbySjnHkoHdb3KFJBC0LY3IWim3CGUiLiY6EBMPhQUIRZF2QJn5hnmJQmVDgiMDA1CAMLR+0cGMk0xg9+EQAVVhyIIDpEaVVTZiuey04sbrkVxxuzCeYI5QGZklMGnVQLIyHAAiqOP3vfXmJQ5FB8bAyGmnUjyWIA5cSBAAJZ0DQBFcX7G8hi2QPN48ff7+NN2N5FIvyI4FZCgWU2ZQLhNBwrn4AeA2IBOT21ToPCxGkYZTuxHcfSxGjILhwb7g4JGrhWRiZjlbsUeyy8Aeg6+2xr2RUEAboPD+0AA7F6CE4qDvyUghx0nmZqyBBY+Ng2+VKFNBh0ia8yzcTPDzOiLAj07OlJDqB2BmMGn48LpMGOPChscjcYk/CkmH5vHbiOV654NCAD6oqC9XJC23Wi9rX+7DOQwQ/1UuYq+q4K45zwBqMhEBLAA2ifvte/pzJCuQ+c5GjTjVBTcHhUB1p5NAmH3EjbNR9we1McKKyOT1O1EKmTDip6QarPbLQupEW73QAD81pvlTQJ8BwCaY/7kSBChD741M9TLalj7Hp0mOjOYJmqgP8wrCxU5k+HTB2xwTxZeYpD7gOLk+TKykEMTS00EnedI/bI8NdQ1bhypXzzbEr3MsUc8Rjidlp3cx7U/7bId0Ou1Ka/9qdyi1aqKhpPxKQObptjiAKZAbMbx/WsKSlkyB1jC89l2O47G+1NldoEwUXyeqrZtQWpcnXbgeUav13VRaBrc+H4nDi/3xecCUMzhmZQRQNxgwrU/jWaXtcXaV0nxeWVoF6ZrSaWKThO5W0Hcr7umiYeEJaw5UPJ2/OcZ0cwuBljb3Ya2u43ExDEbnN3a1lqwrzQv6XkF1oJVm/ss04I5sHsd9ax2vsr1fn8oDdP6D3Btd7sSlMI3rQ0zC6ylB+B94DY4TptrRWweOXvGGo7T3nvdJPF2N9xBSVNzRQDMadYbAXj2AcfzuDQl2bLapaK9ng9fY2Ix7hFh2908IATlOjUXS17mTM/XvBllUyEZ33gP7E5Mv+TCV2mPcY2bAVa5GEsbnLkU2yrNexvjnWOe426DM8DuQ5z8/AHzHUSiyx7jNwVmg9sBubfvDWfgG0e+jd8+nXaL2vZ2kKD0c/MAsMGtXS6PDeW/fpb9s9C/Avw/Ov8CmTiM7QhSxk8AAAAASUVORK5CYII=",
    estella: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAdCAYAAADLnm6HAAAD30lEQVRIiaVW7bGrKhRdZE4D3BJICaQEUwKvBC2BlGBKMCVoCbEEKAFLkBLW/UFQNOacc+cx48j3WvuDvTdQNJLP/OEXjbTyN/u+a6IEb86i8jGN3cxRCHH9Bli9vgnAJMQ9/kT2aM+pBO8C4WYN5zQuf0T1jSYUgApo+/SH+gkcgDzS2KkcTMMZgAMUPpJYpW/bNNO2AFS+fA+SwYE2HJE4GWPova8AQGmJaTijOXs0V/+dUBG43VP3dkMyw6GkL7VH4HYGEPdmOAGA1hpdCGiuHkpL1BXQPfUb6ioNIoARuP2X/onAJ0kziSMf+AKAGB8Y7h72GdBcz/ARwODRmQyczRAByOolzVRcngliL+nWhPc3p/4ahkEAYF0pSIyoewet9Zg3+EZUjxGQEvAReIZ53EuTQYQQV9KiBG/Ooir3fXpZMMbQGMNnZ1keqBXIoOksqCW4jxN5T14r58vzs1Nvez62Z2dpjKFzjvkCknR1AiqJ1AqbtTyvJTZnQ/8PBIwxnEPHeQ7cX+RqLJfVCpydepvXMvX34P9MgCTnORxqIvSKpH4jQOqPkh+Bn44IAEBzGxGnB6RUUErCR2DyEZgu0B0RxwnTECH1GleUkfCNT09YOfhGbO786IC/1cSROUhNUq8a2Gnpn2x/RCA824VEuiiB7UkcgZP69+CfUqsxhiEE1ipJX0qWADX7mey6sIDPTnF2iq7Gci6TOMQhrSStOlpcHJBJurUl8AxMkv3Mj/tsBZLBkdaQVmesr222up3LSGaM4f1+R+cCLn/O6MzqVLJSiOME2aZMPE0RcYyIOmJ6bJ2vGQA3Bw88hpTCbzekHOI/asAYw3nutrLI1bZZ1VnypIl1vowL6Qlas9WMNRuNv0jIPYnsiGRYnDD0avP+U18v/3VdlwQ0ae0L3JJWA+9xQAGoso1eiSq99QhoifT2FSB1gG8EVK0gtVxiQvQRykhMjxQn3JwKG8C2OEjhpz34UZklUaG5nGFb9QYeX5VAGZiij9CdXubyLULcPYBRiLvPfnbK6sdBmVXXhn3Xro6nkjZ8IyArVURBt1Hj9Jg2JFYz8/mxeD2yUQhuecfZpvsgs8+GZbAq/eTHZPRyQE1a07Y1rTXkHDbgZVbTEmuS4iYdL+ufsuW3kZG0sq4Ng+tIrgTKw845kqQxhiwKEufc61zKHXsBypoh433tCQhxj8akYnAaB9S9w/V62ey5XC7CGMNhGIQQYlOSGWPY2uQvEakakzI55lF7IwAAuU5MIw83c6kRc0rNT7Scy01KIE7A5B+oe4dmJ8BG4I8r/6MZY1iO+74fy3FJ+C/5B9++7xTwxAAAAABJRU5ErkJggg==",
    et_bot: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABsAAAAaCAYAAABGiCfwAAAC+0lEQVRIiaWV7ZWrOAyGH+ZsA5oSnBKcEjwlkBJICaSEoYSkBChhKCEuAZUQleD7wxAgkNl7dnUOgdiSX736sAp+l/Qv+69S/JfNBDC0AYDYGz4IsTcQA5PNu1Ol6+3Xc/cW09AGYm90VoIImIEAJvjggfHvaCDju799UQbHqYm7Z++ClV64Xst8kAiMeJhiajjvMTMsKgj0vWY9Y8lwc/bHHt1Q/WCqmGXvJ2JY5jCtTZQEwQAfhFD+7B0JwD+vrFJKRDVEBXXfOCfPTXGgajl8Lq+pGuXVjTYXzOA+PDgePtMru11mADiHXwBN4p08H8gpneVZINyHB7xU8xIspaGeWSy1boddf3w85nBujAxtjhv9FTNbIjg/fwe3C4Zza2riEMuoPrgNuwkspaFG5HuBvHA5Lr677HFUg1s/lkZmM3YH3gnm2w27mdmSCaw9VuOdyFMvw85WRqjLFbsPIKXUAuXTY1UDjfOJ9TB/L4qmK+d1R0PfdPgx5N45lBpPw7VyAGmVs6iG54K3M7emw+J5h8oYwlGeVQl00dDbOnSRmjA68AEURXEC63A0aK/0vWG+XVbyLJ0Cub+WPWim+OpO1xvd+Yh2XzgapD9xOPUAxdTURfF5SgBlEKrvIadsL1eqqGWgVR9a/qmud26XI6eTAf20W0zMlgtF1xtOT7mS/F7JC07WQFNYJZ5xel7ejdPzDONS0tAGXPmDq++7YYz1sHuzIGD+ivl2Gk2bWbi5rpyfW+D1yKi2D4RhJghjwbzplA3YSm/Re++AcggFVBGf913wG709sOLz0IBeiC/d/wQ6v46phXu3L8wuFIcG/nKeFcWhQar9nHGdUzEVhuo48Ko7MVZ7pN6CAVB6AYvvtkcgQ3W82SzbyG5Os7wOT4DU5uuFSI2nwzQizjNdfqYxz05VZMyXhXblaBdtMzz3JD0edZrkPjxS+zOktnKJXM6rp618Wsp9eCx1/0pSSm16DHUariG19a/GaWjDrN+Gt7q/0Xw1+N+6fwCMq6FDR4CykAAAAABJRU5ErkJggg==",
    et_cp: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACEAAAAiCAYAAADRcLDBAAAEFElEQVRYhbWY65HjKhCFP7luAqRACmwIOAQ2BE8IcghyCHYIVggiBBOCCcGE0PsDJKOHPTs7c7vKVQxCpw/N6VYzDQsTGRSggdg0+7R8/q/2Dne3sfDQH483oBUZbJn7lnORwQJtwT28xRQZ7LU1InKVa2skj4fuq2RGxyKDExm6CevRjpi2Xv/f4n0FEPsLrmsB6I/HFmhd151EhgAkIGwdVSFqAFveA8hYKRB9mPlZkagACCEBF7Q1E8AcdCK0NLNyDhOBjJvXiQx+3EhTkTD98XizzqBMFa2UfaWY8H3AdS398bThvzhuLf3JT+Tzvs2E9cTpfjXNPixJjKLsJrpGTexda/n4fcEajWttBk4Bggfz/Ls/eXyInK8H+pNf4ZRIHoHLZvYVQbXX1sj9akUerRysEnm0z7HcHqPIZDAiB0QOyP1qi+huj9U7j1Yet8MoynYp8maDiCGnkxvnfIgAnIcHkHpAQdKki+Z4IlqLducIKoKyEOPH/pcGsEbXETgBp0/rT04tEZHbQx6tlPFd5DGIyLVMnPP4frtfrYjcb+XZOT++D3Vk8k9EZHBbPneV87GoHABIvXqmlCq7JKdNXqNBJ+2uPejx2WQhpCzS40cder1Vb+qKaUh+gORIR6IPaNcV4NV7FyAAEVRaEgCKeDtca4n9UUFIYDs2KuasbKeYiP2F/uQLAaMghuLob+xQCD4Lk3JJaQ2pVyl8QPIdpR5tkQjKuJN2A667juGn7PLLHzLtDmWkkjJtjD7g+1nVnGyqmE2zT1UVjKuVX7TYX9BOJzAaotfunLTTBnzPYlO7FxjfNm3Ncibmo7WOhchm2UH+3i/X/K1NegC2wl4f60thmqzeLwnxpSmtP1+0QWJk9y9CnEUBIMW/l9X/p4kpO2qbTmFWtH6CxCoKkLNjg0Qq4pzVih38iChnngC9zg7ghTjHSCxFqZ6L3pLaiEJSpIvO/UU/vqzfAY0kFqJMCrT5JFPMmkCGiD7Ax+8pTWP/oSGWja11sZsfRdkJ6bNM0eQP2KZpa6BrpzTVrkuki824a13smB0FgHcViVf2Pv+UIfqA0mo2V/az0sWOZ3xyuHJz+m11Lq3Klkpv+UiqFA0akp6X26QhVr/0VmCTj7Q+KZ3bjoyTLqbqL8zz8pMChJPSPsDUhBnNTC8A0ZepV4JNqEPULqncj5S5Pij6Xzr3o13KQjUA6klCuRRTUNnjmKbeA56nBnSln1ckFIwfDu/BWkBxvkWg4Bs162uejW1pbuVemtr7rTSntlqr8v3yMxvacg+9vnnejfhNdf0rWQJ5p0nl4/C/m2bf10TK+lfaSOT01WBvJSInnimdqnH+V8EGeEUGwO+bZu9fOHxp9d2WFxfo0bYuP/VOX97Af9L+AO8lLJOWGDELAAAAAElFTkSuQmCC",
    et_gl: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAB8AAAAcCAYAAACZOmSXAAAC+ElEQVRIia2W7ZWjOBBFr/d0ApoQNCHIIahDwCHgEOwQukPAIYgQRiGgEKwQqBBqf8gI8PfOdp3DscDAffVUJbThZ0KvzjfvPPTPT4B1PKCqqAZ0PExipuNhvKXwFXwc2npinC8DSUgWfm1PD1k/Ah/OYz2xcpyFWINkIZ4iu1O+4f1fuKqunU1ZVkKMNQD0x/5GwI/DlyJEBJv3GGsx1twI+Bu4Xp5b2e0uGaYsq7GIIKdPfFtq4dEUvAVWDVp+H8dwHnU4j3X8ZzhraK2OQ6vn4GsXvGq1W08l0XrzUqWzsc6/MQbfeuIpYqwltBZAn8FVNdwV4Be2TrEcO2tI2RfLZb4uLnA89jhvAfh4mcJSzHgA44B+BZuBUsfOfJNTKsJixnhL406YNLv27gpXi0tSXAGvQ0SqCHGBbDvEBQD61LI7ZX7vIsDmOfwyv6paQZIz9jDcBTsbqwC5cibFzH6/hVLlG3hse7XYLyCSBXHhLrhEgzHzPKeYATBpd7e9rjOf2qhmvoxsvp6ASzjzjeMbyRmTdnhzrLZfxxKu49CiqtBva6bO21UhIbun8Elkth3OW6J8Le2+C1cdDxjXFbD3xeKcb2024S0B78RtwV168C4Yijhzz8bSfstCuyqym/igFtdXycgEJO3X4PQJ00ub4W4WKfsqGvcw2ZvQc/BlUQ6ursc1xma9cAen2lJ+l/+NBx2HVkNr9Ry8noPXrhte7mZUNZRjeul1jM0Mbbn97wKfPiihtdp1g/4Zzk/hpc8llWXTO4gJ2M53xEW7dcv39EDzYP7fi/Ui0wwFvAR6t5pnSfuyOzFfV7sWgUuJlBaDz+1vePLd/oDSz8Y1JZtmgObqrsu+TLKQzRcIIIIz3/V6PEUmx8QFrHv92f0ANr+2J9WxZFPsXIITSQ5lbKhAgBwTKWZ6aYF5B0uMePxb8KreOFimXWz1K+C0+MzQv4/lfCy+18xFeNl/Q9l/TcC+P65e1HXr/n+2uNyDw4ue/I/Pvtwg/guC/2FG7GfwnAAAAABJRU5ErkJggg==",
    et_hat: "data:image/png;base64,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",
    et_sh: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACEAAAAbCAYAAADyBeakAAADi0lEQVRIia2X65HrKBBGj7Y2ASYEbgjcEJgQ7BBwCHYIUggiBCmEIQQRgghBhMD+QMJ6ecZ7d7vKZRlB9+GjG3DF/2Pph/fVH798N3hK3fcE1fXbeP8FIi3Bo3cvOwml9zCHmEtD2v1+CyB6h7OOqDKM0nLTybuA8Fe00QgpQKiXILPTlPh5bUv/aTCpMzK17ZCGcUqvbBin1LZD6oxMabqnNN0PcYoSWdoLVVXt322CH2nuIBYFBBCzCuGCkqL0s9ZvVKk+mtMYaex0Sqk7UyVl0PZ8utM9DeO0+aTUlva9ItNgDmosDclokWXbghwCvgIp39M9jZ0uMMuSfQeSpsHMnro0drp0WtqmwWzXfRdw83uXD8M4pTTdDyCnajyDplmJbm57Pi8wi+NvFVmBfA1jmgZTQPZqVLtlwWiBloJLfQGhyh6wrnfIe0MQNcAmAfPLB4g6fwPBeVysuShL7w1KS+ztF3V94eO35e8FIKdAD9ETnKd/9GgTc/Doid4RQ0BqVaAUbq4EjZwD5v2gLiA+RKKM4CMxBJxzwHZCpUQ7I+fZ1xkmT5cY4tM5EEN2BhQghCoOnVcIkfsKfy0bWYyR4CNaPHj0GhGbgxLV1YbUMc9+kVeo7H8HI6QqMmfzBUiv+nvZIlcgefx2VwUKxHMmNkusjQaeZ4JYrfsT6OlwDSSkREiBxoJUuBCR4YYUcGs09cXR2CNEStOd4DyNzc7co0fPgZWWxPAMKnaJGEPcAMUQcDaUyWhpsb5GKoHWcTO5rRJCARkginsGCc0sT8j5slNiCehdYG/LYeasQxtdKgOgsb7kA1A9IaI/OAJoO1MCO+twM4CWYj4HJNrIArTYAqa0PAU5U6KqPpo0DaaosShyuzabAYtKfYS+gb5/0BmJNrok5+1qUZcvtHggich2JPSfp0m5hgC2ay3LgBaAEI6SvzItBUIJpFRAgFuFMGaj1Nr+etexlLJ8Fuv7B+TyLlV1sF2++P6zJPxiayWq6qNJKXXcPm8sCqwh1s+322/Y3QdyleRccfYTqzrMBaJUuWJiDXyijS5JuYeYPR0TVO7W8gSgutqQRh0AuQK5YnluVFIJfH8s8dPbU5ru3K4Wodp3IcpYgLF7Jmn/yEfAUlVtZw63qqMSO/sXAKX919UlcIydLvuLXu0tp4NOrBzr6vL1LsBLP2tlzu6WPzncX2z/9H/K2s/Bxz/mvEaHD1C9WQAAAABJRU5ErkJggg==",
    et_sho: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABoAAAAfCAYAAAD5h919AAADLUlEQVRIiZ2W7ZGzOgxGD3e2AaUEpwSnBFICKQFKYEtISggl4BKWEtYlrEtAJfj+IHYgkGT31QwzfOr4kWQJ+LvFf/iG//4KiWP7DBb/dRFbkNjXJjlcHHFsX4I+fgMAiGOL+3QMQblevxcv1JVDg7508g6UQkVz6gAQeyWEgDFmAdEQ/hkU49guAHMLIXBuPWHw+OE1BKB4B1Fp8+qTPQJsaTClnRzuLpt+txRtQkII9NcpDwlSnav8kft0LxVth07s4jJBMuB6xpR+4Vxtfzs7bLp8lBhj7GmODSptvtn3huA6TFWD3gHJubFyX6MIh/1uxdlQVAHN6p6pILgOP4QVIHhdwAD6egp5da4odpe4AgV35Po10hx3qLT0fQu4BeTR6dxUle+fkcN+R4w9qAfWLajYn4Yb7IroBXCgfgURkXwYKwR/37DhciDGHvVDrsKtYij2pyH+9HDt7zlR22PLKRzWTDA/6wZzWFnet4OIoKrPm6qpvgiDz9e2NFgjGTIP1dxK+cRUNeoH9kfH1xlEJD4DFUVRoLbPsEeAD5ohIrKCDN1AZcFWNfBmTFgji5A9QlKOVBUTGkxV03X3d8+zDf0KVBRFgTWCGIMPig9K1/mswpo7RIyh6wy2NEjXYUuzaLRvx8TpdAEMxgwYY3KukrJkztfTs8uOJghpu+/2Haq6WXVpxfHr+2dy6g5QfT97NVuG1FMLOzQeVS3gSfcWkTiO422pBxg8XJfDM6kRf0JujVdD4NJ53K1YEwQeciQicQWBTYiqIv7EoGeGbpjuDwHnJ8AcArMcLQBvlKgqlgveXMErZV1m2DP7SJCfr3spbkFSqFKVebOcuACNUx6VrBXZEh8U648weHw7wqyqVJXSdKhqhgSv1JXDfb5WA7diuIfNQXOanpzbaQDeuq8Gxd+KNvW0CeKwpVlU2CYohS3I+V7KkMt5HrIEqGyHGMnt6R0kg8ZxRH2D8zW1n0CdXe6bynaILRcKNQT2pyFH5hegK9NkZaUIZj8d6vOP4v7oktK3EIAPVS12uyaOP37KSRoN5ecqR7tDlzv1bwFZUToRkbc/6H91Prf/AWIKGP/PJejPAAAAAElFTkSuQmCC",
    et_top: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACIAAAAXCAYAAABu8J3cAAADsklEQVRIiZ2WbbXjOAyGnztnCPhC8IXgQnAhpBBSCAmEFEILwYGQQIgh2BAiCNof+WjSprOzq3N63NiS/OqVLPuLSZRj+fow/0n//9p+fQGq+r4Ws3D6+X51rAChcogIxhgQgc3onCHawOX0vbVbAQxp3O3T95H6eub3c6oFivXLWbMa5Sxczj+agif2mTYXeO8RQAAzj7HvQR44fyF0CWsNp59vZYqW7V4xe271A+/9Hq2qgtRgmh3iNmZ4nLHVAIDlhrGOyyWvOqERBCALIhlbdCujr2xLrslU3OoHbVvvWFNA76VTVdVxKHVMlaqqDmnUUFod0qhDGnUrY6pUU6VpKNe17RhKu9fVoDr7DZXTFLymUKimSgH9DaCpIsdIW58omoHcnjG2JYtbI7HcgCdbxjbz/DNSZ5/rrphtpUb6iDjBujsxCyJC7KGNcaqvjei9dBpmVpbIQulemHhGNW7GFPyOrSGNOg6lHkko3cTEODEx//i1ICkbj/OGy+kbZw0xCxhhL8VcC3Nuc43EiC26lZVF+ke/s4xZaK8/OD+V9uX8oPR7NlZWCmc0VG5FXzp7FNNaH+NYabr7N40hjVo4s/5fWC280aJotPBmx8YhmPt90MIZTcFr4c0hvQuYIxBPMGkFs6SkuQ/adekQwK+X76/r9YQrO263CKYiyyY9uZ7pLzCALZ8pye15lwbJ4MuO6/mb6/kbUwasNVPT+UtZKW3unRZFM1GbKh3CZwZ0LtohjRq6pN2QVvutdMPfMbKKswbvn8c3xwguEGMmZqHP09j2mb7PtFKCCFkEA8QoOGff/BpjCF3iFczvN80PoCJh8TQNM8fWLt8gvsPCCmZJaszyPInIa+s4lF3lDylp16WJ3rH6nJZthub0NE23pmHbi5bUvTLyx9SAmaIyPO+guVfkx1ScU6FeVrulp1hvyf3Eya1+7HwvLP4VkEXMlmMA2wAttiyRXGNsgzmqBQE5SIGbQXQvdfKvNfK4tYRQbWZaiA/IghEB/7x3tiLzSU3B83OpgeptfStbRnRM1doPYpa1h+T2/GzrAFmgGCDKYdQmXnH5iolX6kd8W7fc4HF+N1yAbLvm2JUanmdeAU3B6zg2qo1VLY12bpqbLjK/9pLC7Vr4pmCnSzN109PhqKest+pS2WOqNJT2VXF+Z4R101C617vjqGG9NcQhjXrf+P/aKWuAHBERJGdiL1wmand6Hxj99FhmZhPrHFi37vF9eqx2r8aHL+w/bPBf5I++/wGS9w2r9gyqywAAAABJRU5ErkJggg==",
    gaen: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACIAAAAiCAYAAAA6RwvCAAADvklEQVRYhbVX23GrMBRc3UkDuARRglyCXQIpQS6BlEBKCCVACbgEVAKUIJWw90MSFgIn5j7ODAMIPfbseQL8YxlsdRlsdTm6TvztoQBwPfX35F2Hz20c/+dA0oPzQ8NdX099Feb2R8C8pS+WDU/iYxdcevBgq/xQBICVHSVO53m1liSFEH/OPklGEIOtOgAEwPhsR0lOinHcjpJhDQdbdUd85dc+AF0DgBBCRCaitqRCZKIoCny+z7CjxKj3dvoLIXVNapK6Tpnw2io2qth9HjVIqpfYIFnlYxtGhGg/AXyE+yJuBj7PM6q68Exkz1LLI/pu+HvqQKlJSLUc7O7zZm5xkZCqgCjNt9ESmNAALgDuAFohRA+8GDXOOH+/z1BfzL6eYW4GUOqZTiD1IER7DYf2JAchxPXpgigxO0b/mDpJr9AjQuIVBS9GymCri+XQ5Bl4o32aL2J0eK0UhFioX2QvgZGKQhixsy+w9Y/2eurve5OXRMXJ0y1KA04KojTp3BUghOya+oZlUxtn4qKNcqkCb8nAAmLqJGRVrE6ZjVvATJ1EmTGBJOtGMAHECkDIkXCm3GRg5P5AqsUv0it+S9/zOdFP8mxMKpKKdpS0o9z41BsykVWBuXco3+cN/WVgi1TAHEzGRxRl5cSHfjCvMw5z6xk4t9ui+JbniwxEm+482GoxiadZYe5LyGrC3JdxuH3sR5ibQHGR6D8d6lH5VNBuc9GGkTxhpc432GpVaeO4uYk0s66iQn0pmJtB3XkQ7S342qmv4n7XU3/fLXrPJIBaWJp7h0ICUvvSP+p1OHtTjX5uAFF3Es65nxgZcaRXKt8f7OXhnYs3jYQQfs7GR14+NUjozhYThbEKwTKjBs6e9pWj151cSsVePfoV6Y5Uqi+mFOu9lJ2YaGUmUuHc5rPD9+gfj35mtfchH8nBqEKpqET5PnswIVxjFK6j5sHKU0kTEEmOGj8WMstm00pOnW8fY+JrVMFGFZy6/UQW5VsfSey9St2WTQ2gKVDDEnRw/ey846YOPHUShQQKVTx10pdZyZlJNdljhNN+eQjrn7K7YiSNCCFEsLFZMeMBaG2cax1c/13/kUXOUp0DoziJj6Ud3XRoAGCcuXow/QZMcoAO5liqa+zk90rEkb8+WDbcpTtUztRU+TVq3+lHs+RmCM77VL5No5tGyfqsZT62RUtqCXOfcf04/rv5I5AUDJA0N3b76yBOc5yftIwvNsmvAEnAIAeUzYmOeYiJQ0CeAcpk07P+NyA7gBb5UwBRfgM80IkTH2H5NgAAAABJRU5ErkJggg==",
    geogong: "data:image/png;base64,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",
    geunsok: "data:image/png;base64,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",
    gogeun: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACQAAAAkCAYAAADhAJiYAAAFQUlEQVRYhcWY4ZGjOBCFH1uXQDuE3hDkELQhyCEwIeAQcAg4BAgBQoAQRiGgEN79kITBBnvvrq5WVaoZSyB9et1qtQAOCgk56vs/y197jQlGSKAoEP7FuDxoL/4xUILRAB0F/uceFAk5ACUAGGOgboLvzNKhbkJ3XUAPwZaOrAoATU0BgN+DSc8FYANL1fiq9353MmMi4DRNb6HyRErCkW1PoiRh1n40Ux0pDQmdqUz9mp6ha0BgqVi9JzM1S0UANMa8PLcHZMi+J8n4F2bVJxFGxgSx1LquaIxQBExta1DMVLc3XT3Ke6iHQn0f/8ZB0wTlSjmb+8oS7EelCKgGtA7s+4r5/QRUzVT7WNhDVWvdMdTq4bRCGUnpSTQk2qgc2ggldqaWbR9XGU0onFknfSuuFV6ZuyHbkURpDOic/Wy6mVonE5VxkOabm1LPpPQzdQRAsuU4K1WjQuN3Reui+Z5M3pL4Xi9MBLSfoB5K1S0pFYlqpVBSQjlTmYEAsGzAsrRsmpJ1U1IEnKlKSlL8eWHtaMwHX5qpJppJGrJvk780pHyTPdseNCbuFGvBqpYFLNe8277npR1RbTQrhUYS9Z7ZNnEoBsMwACEAYwmcJ0DM11cQ74G6VejBgXK7xXBkHDDdY9s0WQAd2l7vgjDF0NWWwGUI0Ergz6cTRmMchqF78DzMJDOJOq4gmqhp4mrXpnpXk2rfM3WuamE/Gva9kJT1rs31ZbcVGQjoS8BXgAFgVjoMACbEAB4QcDv0Px8EKgFdF+CcBAAIATJ0Fl9fdwAo1sE2RXmOs8H5FKP3j8dwvzrgegfOA1AEABimAsAFwA1R7vcJgEpACIBzgq4LAkBEELzvMM4GAFgUCLnm966XZUPix4o0AOGOdFSFMECTUAGCgBsCrm+BcslQl18eeRXdbS9gR6GGoYO1DgC4KPSAigFtGAYMHpiCwIf/lBqFqpbr7XZFVdXAh0C4ACU/apEkmiYPpwKVaIrfKT5IUjMuou0Vp8IL0iJVYxYw83Wv1q3fAhUFQsDXFCC4XAKqekLXCc5n4HzGR5We+4dtCmKsBYwboAqcCv+ywuxHP57azeXipWkVXSdLbNmZYANyBLtuN1bQ3RXhg9jPQIjx6RHoVBWqCquPndB1gq6Lk6mEF9hDeB8WoJlaz9T6I1AuVSXIGaCtpsWP7lPA7Rbr+RzhrOoCcQQDAOG1q8z/tP10DOSDoHQV+rZE35YojeByUfgguH9tzZOVXEPtsQxdgK0f/afCX0+FPy3jXMt9oJk6pKgZR8J1Mc/zhFnBaXglsKo4nybM1AFAN01A96WvDz6VQ5MFXJdA6FxA2/qNH2UY1Y+TyKnwm/MmnWm7O+EZaDgV3qYwvyizQEhA22/bnAtwbrt1ntXZ0KW9ADzybgCo6vsrXUrIOVNpnV1O8KY1mxOdbEm2y+9xNqxHYT0Kx9nktLZP+bRBSurTRcDEXKtv1yd+VdX7idpM7VPHC1ieNE+c6yrr28Ck8QzS1WcPSGQL83JzFfgLKXWA6KnwFvDwIZrwen44dT2+7qhkIiCa/gYAv85+NMasL4cC/Mo+5d8GytWVZ0y3i3GdoqaV92sVd/qqPJwx+5fClVOvU+AXGEn3rtWVR1pSymSyPt9IUpTtV+3VGq7thVVl3yXwxDu/SUAaldneDF6vM9vdkbuqquY4G1rr1inpbq2q+hDm+WODA2ABOqDoEPPXrigQ8keGAP0W+J/AJutjynVQ1fcl6h79PhWL/3384PDkQ4/b5weF8E6Rnfr75cOkf+zL2h8rfwPLTQOb+/4HdAAAAABJRU5ErkJggg==",
    gol: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAcCAYAAAAAwr0iAAAC9UlEQVRIibWVbbWrOhCGH+46BtgSBgm5EkACW0IroZUAEjgSioRUAkggEkDCnB8QmrTQsu9H1mK1TabzvJm8ExJ+NvRgXHI04afACNiUx5Ke2+OcvQXdAjpncO70Fi7SInJHjP+dkn1Pu7zniQjcO+Hem0fyNCXF8GmYSRZ4TprXSF4DbAoJBege+N8I8MMLcW6iuD7YXoCqhfN1G/xfCABw7k5qfoO03ifJrzDgHdxIj0ldNJfKTrArmfptr0z9iVQeLk1Ydp8UIMSue4Ze+1190WhKEDMb0N0vTPfLrMvdZxGmRuTOud0REIKfoEf7e23f4Zbi3AR9Rd/OFe5TR3U5k13h10IEXAQPwIcvlS2h2fekALa6ItMJd583KU+nrTqKAloZlOM33k+GNiVapo2qfWXoTVRV9f+Cs+RVtWiFXTl/+VXJoc1g1vC2CltrH+OHCtRCXdhoMWrDsstos8GLIEmSMGnCfEQAXPsH8GkuCcUM1bJWN+v98KJQ7ewBVVW183HcROc5y3pmlQniwrHEef8M1eMp02Z9hmouf4XVoXpUTXUU7U4zvDvp+v0mup5ZCG/K2VA6ilYmEGYjEysQwdcY7IsR1+Qe7pPfRB8CFnino3Y6zkK0007HVURlWKsWQFb3b8EjEb4CHn4Tfdl9p+MsdvnMh+GlCiEsFBKWHoIuABLSAVNlAORm29SnRui/v+iZMKQk9Z38O+NiY4N5t9eFpS4sakFHIQvehM8CYMpIvhymyliubcomidZ/nx3cuhUOcC0tdRG/qPy42AKRnPas1F8NOgp7FYB0AEiSL0fZZZTdXI1LRQQwCIVzNH3xAqyv0LtmhWNk3YRITvv38CIiGuovAWI3r+Ya5WMXeMP5LvJeukls8k0Ry8KmtlDEu3sg7IIKG8E/CgBYXLsr4rnXn+ai6ukoqqPEu7d8fu+8q0T4x7DF3sWHt6qv4FsBQfL3MftCX0J9NQ4L8IA9IUcEbor4J6/9tYTB5w/ha6oQ/gdrixwmTsttzQAAAABJRU5ErkJggg==",
    hwanghol: "data:image/png;base64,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",
    jukmaeng: "data:image/png;base64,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",
    magit: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAB8AAAAUCAYAAAB1aeb6AAABpElEQVRIia2V/XGjMBDFf3iugdfCtkALtEALacFXQq6WtOAWaEEtvBLIH0hEgOCcxG/GjC1g34d25Y4j5sbab9A9c2MGGKJfF/qIzcNTSqcMxs313Ttd68dcSI1JqV3oJ4hQS0hXLvMQ/ctJr4RkEd0NFrdXkb4KKS0G83bOHTCXvS0ChE4L/BZ1b6zkhXCfwiuE1IQhYS9rf/YPClE33yu2o56auq/Wbr8PI7BEb7xxLKCPbQJuJFILrd3axrteNt6OWq3wkSZsExL9SfSlXrKxvoi+SJuvreS3/L17pGmjfIgeSZBjGlPi3V4/AAG8pYQAfWNKcyrd/ug7JCDM8Jj4iEBexFnBu81fCbyUSrlkreHMeSG/7dYPCQD0EoG5I+4IOTHlyqPNwHEqriIvOHR7FjCXphMw2VgBmMlGobX6h/L9yvUVb3G9Xk4w9wpCi4DiS7l4id2FWEvjXaHM9zPkkP/pahEDZjTrfo82/6R136+Qxa2c/yPfiAAYpOo0rFxpO2Z77F1/h7wpJPT80bt3/VPyphAhWlpajl9F3hTSQJPnE3nq7w0bXA05AAAAAElFTkSuQmCC",
    meister: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAeCAYAAABNChwpAAADyUlEQVRIib2Wa7HjOBCFP20tgQ4EBYICwQPBgeBAcCDkQvCF4EBIINgQYggShDM/ZCe285idqa3pqi4/1X36oaOGvyiSbP3un78JAPDrF/+uX0gy51z6L9YUeYpoLW7D3FYA+sX3FwCCc65/er90ZjNldp1Lml2T2zBI6pxzu/lPTxmYoxydrhXA3IbmxdqFmBnee7qu/pbKAHhJHfA9+hheZaBzzu0U8eSa+VfO2tIIRb734X3Fht7YHhKK7DGdnHPbtUOTFCRVkjpJMV/bJoQgM9OpQG1pujUPBV5q5fO/lc/P07rsqm3GwN6LpE6RMt++kjobi3SKdIDUIWmmXdbJ8QQihCBFwnvnEZMup8l5HZ4jnIPIz7MorXrobE1bmtQhM5Mixdvdo4hXrO4AgqFTwRTxSZGTmUnS6LxaOK9rqb5kDUUrX0Rh+R/pbmcBYE1Ettmea6nmsHWUAY5XUOQIXIG+CPMS5t7cHksUG04nSAbXrzMAZT0PtHqb+Uf6I8UU/dRMI+oyZwcvNe08eqxadAhW6XLL95dKswxUk61FD3ykYlv2a8pahmCP6Cc59OA2BwCOhzPHK/w4H7idzpR1wrnvKZOLPfuKiADwPquZgVUeqgp8CVjbdSPAgDFwPEKygbKuKa+GmfFjn533V/BVReaeX8iYHkla7t9INZbApHir/OMf1lww7oK2tEXqZ7YWJVhnIClycM41kjjvN3Qnw21So8gPYID+DNTzRbfGMhsuTJcAOPcUuUmYc7kUTwBY1cgejezzt6FvOvaHrWubW027/2Z7SFQeimBc+2++h0VWe7f5QD5reZShvpehq+elKApFgiJVLkU96oMJb43Nd1DHhxK8AuAVqdYgLtWiH8KoZeVRsDVb1k9UPFu72FuvdkECchL7L8zbvRSX6t4PB/Jx2jcdO9ZHtftqANQl2tLWthclfuKBcYIZFNm7HRSnxDBkTjA/gaAht5yNBnsSVzJbXhXZK/LldlDWn4erl0TkNgxAr8jeuRkIy9ywAuEBWx0vD6+B+9ywjh4+EJHbMCjCCKKVEtejZYIKj3IAjCWZG/dus9yqE4DVjPg8E65lbJrgNrQSXI85VD+2UkqwOz6n+VSMB1kHbncHeR2z++sM3BG+yATAeW+klEhkIgIYBkgDDClx7jOINExtwsDvlOATCAApQZ9nvv6anQ6z2LpLdr7Zj/MgDOv0/7aMHFFMPAGPqWg+js1nxukofxvcH4CYj+ieNyP6WPOBHPmw/v7HAD6AmW/EiXCeuv5/BfACTDb6G7X+CcsMKQKmrR8AAAAAAElFTkSuQmCC",
    mongbel: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACQAAAAjCAYAAAD8BaggAAAFV0lEQVRYhcWY67GjOBCFP7Y2gXYIcggiBBwCNwQTAg4BhyCHMA7BhIBCgBDoELQ/JBn5NXd2pmpXVS5TQo+j092nW1R80xxWnvs6vH4373db9Q0YAxigBKXAAuifAHNYeTf/I6DEjB1FbwCNyjiKNun58DugCraF7ZBLucZf7ya9YyaDKRZkFHXvTPoTMAZogHYUvXlRB5hyjb/fTfKig1U5AzQq51G0z2Oa1A9IejYO+46lZ/aMF3UKxiALIPrqDhugEoxC40VJoLwg3ireCw3RhzKDn5oCmoBmUHcAC2oBjDI+T7z7UEGpeNHeFkywnUQA6fDtT8Dcm8NeMri81iI0C2oblcsoemxUago/egA0iq7JYTONBjAd/lhuFNaeB6b1tPFSnrZ+AXgF1AuNVc7EwPClaR98KKHNTNgMJKzDw6Zf++sTF++tF6Zlwwzsat8KMKi98uQ790MU6AWwQNPhe4Awx3fnQ4PXbXEjEcCn8MrHXYo5iyq3SUFhd7jveQZGCpZKhkwGk4F81fnkC+bj9p/bwxyBQzJhmCLkqva9w+YzeEgMJd1pOrwLcwSyaJxkRF4X/422JN7KdX/cFqoaHLYDxg6/ZIayuR4mvVsQwA3Ly3uxL118HT4rw9MelsxQ8p2mw/8IM1R7sAUbmaESxK77uM9DC9P2XNevDHuUMJFZ+gLGkiGQATg9TMpAShBv9OW5CSBVvcnF6uLQQ/fR9AKbU79d+Ob0DiRpyFL8vgXksJ6kZbsuiunq9BOoTRgdtgHaDn8MYaCqTqwusuKwI0XJkf49P8n0RXIuc1UW2SavXZjrAlw7/FgypAB1dSaDKk+b00ViygK+yFVKkVrSe/M0594ymOj0y8P+D0oN0BrLaXclrKAeDofFepQQBgCq6pQ38TyaLoMxHd7C5tRV7VuL3J0YIpiPUuKwjcM6IISZ4EwberGhFxumXgIQwkSYpQlhIoQwBCAAocWEBgkt5t63ujjeYcPqYt/US1hvBIuEVkzoZXvnsC65zWPYrw7OJ4uRDf2oHgFO6gkTLIdYp8kwIsdo2ltjOIwLq4sHvHZRlFrn2XUwtcLpKiiKEXlgRhrP6bqFfa4YNb7cBLC5XeK/WESEQWzM3nbhSz2nzrDsRlbHHcy1s5w6w4UF08QIPWLoriCyaVrbRClZUI5bHVooL9Y67JBN1osNN3MMN3O8m3BOplt7CbM04YgJAybM0oTVESZpwoAJR0xw2DAd4/iplTAPbCYWE1oxwSKlyQaHtbA59QKMDku1932YPaeUCJdDrMXGiwVGMPEgvWxpYTklMyJYiKZJVe04GnSE1XmkgWof2Slk5RIXjuH2sfwIM+gYfepu7+RLq9tAAPgiLynK0S3sOuhTgmubhesYDzBMHkygqqqscSNRg5aSITq8plAmMxVP4uNGCueTYcCy6zyrG1lODV4Ve1wYL9E/MpgBy6LKAoi3iMCxHznVFqgJIVBVVZP2vHv5y72sqK0tRdUowK0V6qsSZvB1BJMjaXVw6SIL/bxQ7WN0iVW+TsmZzca2qjKsU2bqXn484ymBmeTsbXK6W9aaMEetyY7bp/7pGB01zJtGmaRhYY4aNJjmHjh5XNKhNwXMe2CSgPV5U9iixmEnh7057FT253EOe8t9JajBNMEiJajWYeUldTy35Fs5oVJf9H574DHzP9x468v9qjQm5zXV3h/DrNR7TyMvxZvANx8bnph6vhy+3O2T/8nTuJzrHmr2eh/9apqVar8p9S8DKjb8pc8xz2PfyQqQwZyJoe//FaA/be+uWs9Xof8UUAGqLNyUp08y/0tL0ftSEP0Drq4wbHQVHNUAAAAASUVORK5CYII=",
    rucon: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABcAAAAdCAYAAABBsffGAAACpElEQVRIibWWsXnbMBBGn5I0LsEy5WkEaARgBLpMSZYp6TKlOAIxgjkCMAIxgjACMQJTUGRESY6VxLkGEL7Du9OPO4A7Zpv4eNvtgGk8+Q8nF3vLl+VHSum3zgdbAzD47l1wyhmAT49kcbA14zgyjuMa5BF7CP639uV9l1mKoijW+YfC/xS62GfgR/P9G845np6eCCH88/hVhL4Ps+ZKDErUx41KA7ADpmmayOfyAVBKrfMQwmbeti0A4ziuvpd7AWKMWGtvNb8GGzNnQU4YJRzLWftdUeC9R2v9puabUrwEQ96ASXGzcRoHjEprFf0Wfg3+Nb0FI3pdm4buzQB3muhx8PovfEVRFMS4Xd/ALw/vUfC1XQZYD3Q5vJwzKURC6NFaMFrugkNMxDhfdlrg1Gn21uK9v4UD5JzJKUFKNJUBIKWMGLMBp5Qx58Ax5HPG83hZmht4Con62QFgShClqI7VjRQiCuciKWdCP6+VBpqmQURWaVbNQwgr5NUf503K8FK3N7q+tAHnZvCrP87JVCXGGPq+X/1WeNu2aKPIRMQIx2NFdSyplLmBV8owTK+UohEjlI1GG421duN3U4oeQ3IR0xjCwSHVDRupIBwczakhuUhjSlJfnyWT1W/VfBxHdkXBNJxIhxa0hjICb7R3GSFHRBTkzL6OdF2HiKxP5iZz7z3uUCODJoT4q/3vmKkqMgpocc8v85ox9zNf2r8mYGIG1Cbr1s0N1lRmrnkU0dWIytREhmG4ukIu4DlntNZ479lbS1cJKTpE5gBNs4g/B079MyllrEsMw4CIvA1fbAmwnPxped1SROkKJZrUP7Ov57K9Bl/e7Xff0CUAwP4cpGkajAi2OADQdR3GGJRSd8FwfolOp9O7H0V/atZaduf5f/lW/AnmzmRL/6u8rwAAAABJRU5ErkJggg==",
    twi: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABcAAAAeCAYAAADHJYVoAAAByElEQVRIia2Vz5XjIAyHP8+kAbWglOAWxi1MG2lh69lcc/O0QAmmhOg6N/aAcQD/Y3b3914eIYgPSUikAwAJYGxJEABsZ722ZrYGug4I0zQ1bPyZrtcrlzTx3h8af34OmME4jqfgxHpr8WIYBszogG4YhpYt7fBccm7yM/icigCE3w1pSbpIoystua71/v3Nr9vthnOO+/2OiPzzCPB4PGJaVBVVRUT+y5grhBDCNE1hmqbwfD6Lea7aZk/jOAYgXPJzRAQRWeo09yL+JoAtoZdray3Vcg4GM1ZhHzVfAT8CJ3gruICfgVUVy+hnYIC33JkjcJp6b4fgnLHAj8AJGsd9T+v7WLX/FvjryzAz+j6mxvt1W9dg4PXkboG9jx6bGaqCKpjJnBpBBERsE1zAUx2bxapw7nVQ3ytpf9/HknXOL9Xjvc3dacWlF55DDD0qecgMEvpecM4yGKi+UpTuZRNehycCqjEFCZjGj4/zLl0utAabvUJUtSUVreACvgfOo4gHlbZN7X8EjvAURZ7jxvY/AkeoFq/hHrjo0FZw9F6awZBVyxk4frdVue2BC3it+g+h1YEV3Hvf9ITuqd5bz8Nff4Qg22v8AX2nhZwcz1maAAAAAElFTkSuQmCC",
    uncon: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACMAAAAhCAYAAABTERJSAAAFbUlEQVRYhbWY7bGrKhRA1zlzGyAl7JTgLYGUoCWYEkwJWoKWgCVICaEEKSGUwPshGJJ47p038x4zjgbMZsH+xC9+aAYEqNjuuXnANdv9P29ff4BoG9AH4xaY/g+oF5gE0jXQAqz6yeK8xwGD9/ndCRjegYrF8G+Bd5gSJEOcrf34g1Ewo5hD+AB6X0w5fqD2Y5UbEAMjEFetoxGJQDSwGBgNrPkColHEWqn8Tv0uw1RV7NQuozNQG1iAWF5JtrzD1AcgowGdJyjgdqDUt6YJlxKkfv5nn3zVer/e5pFyV5b88hFIXExcdLVPXsK8X0cgncguuwT7ACp3pVi95P4M0j/VspZC42Lio2tf3qmL8VqpUnbeyfUAqP7mXWdgk1EJQLAW5zy3zWDJ/XExxMWkcYdzr3ZY57tS3JwDoNkuYTNof7aWSvbp5Rd/aS4JUkrRhEAGKSFuqR+gU4IPnjn9bvwT8tG1KK35ujTaHMz1i884oA27LC7WoZSi73u89zjnODVXAEKCMJsMC7RN8Dt8VVWICNM07SDBWvpiYe8wzoA9W6tXrTlbmw1XAMZxBMCmmJMnCSGw9MLpsnNLA+gUo5xziAg2TZ5BpmmmqgTstuOu2LnvZB8TwM05jAgN6AZkHEdsUodSirHdYJRSLL1wFcPDCM0GorXWmHYTLiKICFW1BeMS5GIdR2r6TndnYJpDYA6B7mlUKKUA6LXlKoa+DoQQULrDiEPVhvjoyCDXaqXXz9WGEHBaM03zrvYSxD0f/WE6yOqx1u4wGUjVm6jT6fKyqsfabsKnmZuVXVVd1+0q9t6jtWaaJgA6EQbvc/K95p0hqWtIAy+trwPee1RtOJ0unE4Xlk4R1juq7Vg6xaVxXBpH1dZ47/fdGYYBrTUigtYan2ykLhYJTIcJ1UAHxHEcY13X8bHUsV5jjPEelVKxGpfIY41jjHGMcf/NY43VuEStdYyPLqp7jPdeolLq4yJFZd7SwY9xJq+gGQKmPW8xGXC1UM2ewW820PYt4TahpMLVgk7OtdgzNyuIhBeZSilCCFk9L1n/BSYR7kVMjiNZPUuncEoY/Ezbt3Skre5bptvEqDSV9lwaWEy9u+9RS0Y8l+r5LgazAb9Ud6Z76rYJLdNkX0GADkXbb2NNaPf+0qu894gI3nu6LXzAVlp8lBDPWiTpsuu6D3vJtiJdH9+bdH0cY4w81qi1jo+ljuoeo2mJVVVt9lalzC9yaDN5Z6oGWiOy+/0wDNxmxejOEDZDuE9Pdx4Ih8/lO+P0xeCqfVdynmu8p4K8Qy2pTP1OVC1A9fR7DzBNE5dBEezMY233+KGkYrpNnG8DA4EpGTDAzQqmU3jnGFzFezNbxraN97TP4Nr+qZ6pTXJBrXVU9xjjo4ta60PXLp9LFb2rJ8mvfyjo6l8c1DOAI4TGQN9YKw9/JvjNQy7NgJ6h0p7f7YJ4RzVcuVlBsRn85eYRfh/tyn7EScG1dJbjeia5mzcgRqQ/NZ6qqliYN5cFLg1ou5USN2T3Ou8cJE8rbSVN/nG0KduPQS/HnCblE+cc1+rBaM9cBsV90YSiujs3dksLekXm3x9Gy7OC/LEdwbQpIOkcc5xzaK2xv09cktG5aeaiV8bpi+u87cR1Vh8gub5prO1NCnLvwbWE2TzHe1JxJUCfX8gV2qm5bkDWIiJcZ8XoN9ctKo495GeQtm33rM0WU2xe6Kp1WVz5l4CXjxSr1vsxI1f/fUpykoLVUQIsx0me2LZtNMZ8HGn+dnYa3/+Q+3ql9nNT6pf8nF23hDDPMP8qr1hsOUcGeS+ufjoLx9T38aGg2c5A+ff5Dx8CXr5qHH3N+Pgk8n+1t8UeHvr/ARtgPUhtFvx2AAAAAElFTkSuQmCC",
    wonhon: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABcAAAAeCAYAAADHJYVoAAACxUlEQVRIia2W/bGqMBDFfzivgW1hLSG3hFgClIAlYAlSApQgJUAJpISbEkwJeX9AEBTv883cM+ME4+7Z5OwHZkyI/D6yDIgxPnM7CAGCf2xpOa2+feyJbt1me+8HjqeOP2m/KIqHTQiEEJbv4ziSZRkA8bvhq1gF2MHtOgU9PP/wA3EGZNnxvDj/CxvyZ2JgK8N/YiZ3+8TAV9EyNgpT0uPYKMXFv9glqD5uNWnu3S5xwrkVvvsc4CPi4N2D3PuB8Vbi/YCq/XH9zA7AT7J4Supu+Gi9tJ/ZJcRP0Pd9vN/vcbxel+fnz+12i/f7PfZ9H4F4AHDOvdVxraeIEIzBF8Wuj4hsvh/SpvfvE5XIvfdL4tvTaeMzDAPGmFfy5JiwV5YhhIn8fKbM8yVg2rfWvhxoaX9rLc65KVD7aBwtp+R47/FFQXm9UpzPVOOIcw4/DORVtSFNB910qDGGEMJCqCJ0xyNt2+JOp4XYNs0SzJblhtg5t0++vqqWJd3lghVB6jp5PmQ6nxlC2CQxhIAxZpHohTwFSNWg1mJFUBH8MGCfkr/OzW61PCOEgKpiRWCuAKPKEMIUqG2xIlgRLscjXdft0fwwck8ntKrwdY2oEryfTg3kxuBhCr5z4l3yVFacTqi1+LpGrSWsZFCYAlmLB66qdEWx2yeHNXHCEALBe/xMtCud9/g3kzRNx13Nk/N6XUNU6ZzDijA8BVhLdADoug7nppkuIkjTMISAzrdY3wjYEA8hUPb9W91jjHGZZmnC9X0fc4jfqrERid+qMYeYQ2xEYiMSc1h8El6mYl3XSwMkGGMo+57LXCXp1FpVy3PZ9xhjNqcWkSV/B4CqqnavZYwhv924rHQ3xky1fru9aLy2gdXgeoeU+aStqsI4TrmZu3X9Ul5jfof6t/M8hIDmOTrPi2S3HrfvkM3rr/9XvF6b36bc4i+/3D3LTayaMQAAAABJRU5ErkJggg=="
  };
  var SF_BASE_RATES = [
    [0.95, 0], [0.90, 0], [0.85, 0], [0.85, 0], [0.80, 0],
    [0.75, 0], [0.70, 0], [0.65, 0], [0.60, 0], [0.55, 0],
    [0.50, 0], [0.45, 0], [0.40, 0], [0.35, 0], [0.30, 0],
    [0.30, 0.021], [0.30, 0.021], [0.15, 0.068], [0.15, 0.068], [0.15, 0.085],
    [0.30, 0.105], [0.15, 0.1275], [0.15, 0.17], [0.10, 0.18], [0.10, 0.18],
    [0.10, 0.18], [0.07, 0.186], [0.05, 0.19], [0.03, 0.194], [0.01, 0.198]
  ];
  var SF_DIVISORS = { 10: 400, 11: 220, 12: 225, 13: 110, 14: 75, 15: 200, 16: 200, 17: 150, 18: 70, 19: 45, 20: 200, 21: 125 };
  var SF_RESTORE_SPARES = { 15: 1, 16: 1, 17: 1, 18: 1, 19: 2, 20: 2, 21: 3, 22: 4 };
  var SF_RESTORE_TABLE = {
    15: { 140: 149e6, 160: 222e6, 200: 433e6, 250: 846e6 },
    16: { 140: 359e6, 160: 535e6, 200: 1050e6, 250: 2040e6 },
    17: { 140: 606e6, 160: 904e6, 200: 1770e6, 250: 3450e6 },
    18: { 140: 1380e6, 160: 2060e6, 200: 4010e6, 250: 7830e6 },
    19: { 140: 2280e6, 160: 3410e6, 200: 6650e6, 250: 13000e6 },
    20: { 140: 4020e6, 160: 6000e6, 200: 11800e6, 250: 22900e6 },
    21: { 140: 5050e6, 160: 7540e6, 200: 14800e6, 250: 28800e6 },
    22: { 140: 8290e6, 160: 12400e6, 200: 24200e6, 250: 47300e6 }
  };
  /* 원본 starforce-calc 의 장비 프리셋 4그룹(레벨별) — 아이콘 키는 SF_ICONS */
  var SF_PRESETS = [
    { group: "Lv.140", lv: 140, items: [
      { id: "meister", name: "마이스터링", icons: ["meister"] },
      { id: "dev", name: "데브펜", icons: ["dev"] },
      { id: "gol", name: "골클벨", icons: ["gol"] },
      { id: "twi", name: "트왈마", icons: ["twi"] },
      { id: "domi", name: "도미", icons: ["domi"] }
    ]},
    { group: "Lv.160", lv: 160, items: [
      { id: "gaen", name: "가엔링", icons: ["gaen"] },
      { id: "estella", name: "에스텔라", icons: ["estella"] },
      { id: "rucon", name: "루컨마", icons: ["rucon"] },
      { id: "magit", name: "마깃안", icons: ["magit"] },
      { id: "gogeun", name: "고근", icons: ["gogeun"] }
    ]},
    { group: "Lv.200", lv: 200, items: [
      { id: "arcane", name: "아케인", icons: ["arcane1", "arcane2", "arcane3"] },
      { id: "astra", name: "아스트라 보조", icons: ["astra"] },
      { id: "mongbel", name: "몽벨", icons: ["mongbel"] },
      { id: "cupo", name: "커포", icons: ["cupo"] },
      { id: "geogong", name: "거공", icons: ["geogong"] },
      { id: "uncon", name: "언컨", icons: ["uncon"] }
    ]},
    { group: "Lv.250", lv: 250, items: [
      { id: "et_armor", name: "에테 모상하견", icons: ["et_hat", "et_top", "et_bot", "et_sh"] },
      { id: "et_acc", name: "에테 장신망", icons: ["et_gl", "et_sho", "et_cp"] },
      { id: "geunsok", name: "근속", icons: ["geunsok"] },
      { id: "jukmaeng", name: "죽맹", icons: ["jukmaeng"] },
      { id: "hwanghol", name: "황홀", icons: ["hwanghol"] },
      { id: "wonhon", name: "원혼", icons: ["wonhon"] },
      { id: "destiny", name: "데스티니 무기", icons: ["destiny"] }
    ]}
  ];
  /* 기준가 폴백(원본 앱 기본값) — 실시간 시세는 /api/price(api.itemprice.kr · 추천 받기와 같은 캐시)에서 채운다 */
  var SF_FALLBACK_PRICES = {
    meister: 1, dev: 1, gol: 0.1, twi: 3, domi: 10,
    gaen: 2, estella: 3, rucon: 14, magit: 32, gogeun: 52,
    arcane: 1, astra: 10, mongbel: 38, cupo: 12, geogong: 41, uncon: 3,
    et_armor: 10, et_acc: 15, geunsok: 500, jukmaeng: 640, hwanghol: 570, wonhon: 475, destiny: 100
  };
  var SF_FALLBACK_DAKKO_STARS = { et_armor: 18, et_acc: 18, rucon: 21, magit: 21, cupo: 21, gogeun: 18, geogong: 18, astra: 21, gaen: 22, meister: 22, mongbel: 18, uncon: 18, dev: 22 };
  var SF_HIGH_TIER_IDS = { uncon: 1, geunsok: 1, jukmaeng: 1, hwanghol: 1, destiny: 1, wonhon: 1 };
  var SF_REC_META = [
    { id: "magit", name: "마깃안", lv: 160, icon: "magit" },
    { id: "rucon", name: "루컨마", lv: 160, icon: "rucon" },
    { id: "gogeun", name: "고근", lv: 160, icon: "gogeun" },
    { id: "gaen", name: "가엔링", lv: 160, icon: "gaen" },
    { id: "meister", name: "마이스터링", lv: 140, icon: "meister" },
    { id: "dev", name: "데브펜", lv: 140, icon: "dev" },
    { id: "mongbel", name: "몽벨", lv: 200, icon: "mongbel" },
    { id: "cupo", name: "커포", lv: 200, icon: "cupo", note: "윗잠 21% 주의" },
    { id: "geogong", name: "거공", lv: 200, icon: "geogong" },
    { id: "uncon", name: "언컨", lv: 200, icon: "uncon" },
    { id: "astra", name: "아스트라 보조", lv: 200, icon: "astra" },
    { id: "et_armor", name: "에테 모상하견", lv: 250, icon: "et_top" },
    { id: "et_acc", name: "에테 장신망", lv: 250, icon: "et_gl" }
  ];
  var SF_MARKET = (function () {
    var p = {}, k, d = {};
    for (k in SF_FALLBACK_PRICES) p[k] = SF_FALLBACK_PRICES[k];
    for (k in SF_FALLBACK_DAKKO_STARS) d[k] = SF_FALLBACK_DAKKO_STARS[k];
    return { prices: p, dakkoStars: d, live: false, liveKeys: [], mesoRate: 1700, updatedAt: "", tried: false, error: "", dakkoLive: false };
  })();
  function sfInt(v, d) { var n = parseInt(v, 10); return isFinite(n) ? n : d; }
  function sfNumF(v, d) { var n = parseFloat(v); return isFinite(n) ? n : d; }
  function sfBaseEnhanceCost(L, s) {
    if (s < 10) return Math.round((1000 + Math.pow(L, 3) * (s + 1) / 25) / 100) * 100;
    var div = SF_DIVISORS[s] || 200;
    return Math.round((1000 + Math.pow(L, 3) * Math.pow(s + 1, 2.7) / div) / 100) * 100;
  }
  function sfRestoreMesoBase(L, s) {
    var r = SF_RESTORE_TABLE[s];
    if (!r) return 0;
    if (r[L]) return r[L];
    var levels = [], k;
    for (k in r) if (Object.prototype.hasOwnProperty.call(r, k)) levels.push(Number(k));
    levels.sort(function (a, b) { return a - b; });
    if (L <= levels[0]) return 1e6 * Math.round(r[levels[0]] * Math.pow(L / levels[0], 3) / 1e6);
    if (L >= levels[levels.length - 1]) {
      var last = levels[levels.length - 1];
      return 1e6 * Math.round(r[last] * Math.pow(L / last, 3) / 1e6);
    }
    for (k = 0; k < levels.length - 1; k++) {
      var a = levels[k], b = levels[k + 1];
      if (L > a && L < b) {
        return 1e6 * Math.round((r[a] + ((Math.pow(L, 3) - Math.pow(a, 3)) / (Math.pow(b, 3) - Math.pow(a, 3))) * (r[b] - r[a])) / 1e6);
      }
    }
    return 0;
  }
  function sfDefaults() {
    return {
      presetId: "", lv: 160, spare: 0,
      s0: 12, s1: 22, mvp: 0, pc: false, shata: false, dc30: false, nodest30: false,
      opt: true,
      manualSG: { 15: true, 16: true, 17: true },
      manualRS: { 15: true, 16: true, 17: true, 18: true, 19: true, 20: true, 21: true, 22: true },
      tab: "cum", unit: "meso", rate: 1700, dakko: false, ev: "none"
    };
  }
  function sfClampState(stRaw) {
    var o = sfDefaults(), k, s, st = (stRaw && typeof stRaw === "object") ? stRaw : null;
    if (st) for (k in o) if (Object.prototype.hasOwnProperty.call(st, k) && st[k] !== undefined) o[k] = st[k];
    o.lv = Math.max(100, Math.min(300, sfInt(o.lv, 160)));
    o.s0 = Math.max(0, Math.min(29, sfInt(o.s0, 12)));
    o.s1 = Math.max(o.s0 + 1, Math.min(30, sfInt(o.s1, 22)));
    o.spare = Math.max(0, sfNumF(o.spare, 0));
    o.mvp = Math.max(0, Math.min(0.1, sfNumF(o.mvp, 0)));
    o.pc = !!o.pc; o.opt = o.opt !== false;
    o.shata = !!o.shata; o.dc30 = !!o.dc30; o.nodest30 = !!o.nodest30;
    /* v255 저장값(ev · pb · rs) → 새 토글(샤타포스/30% 할인/파괴 30% 감소 · 개별 파괴방지/확정복구)로 이관 */
    if (st && st.shata === undefined && st.dc30 === undefined && st.nodest30 === undefined) {
      var ev = String(st.ev || "none");
      o.shata = (ev === "shata"); o.dc30 = (ev === "dc30"); o.nodest30 = (ev === "nodest30");
    }
    var sg = {}, rs = {};
    if (st && st.manualSG && typeof st.manualSG === "object") { for (s = 15; s <= 17; s++) sg[s] = !!st.manualSG[s]; }
    else { var defSg = (st && st.pb !== undefined) ? !!st.pb : true; for (s = 15; s <= 17; s++) sg[s] = defSg; }
    if (st && st.manualRS && typeof st.manualRS === "object") { for (s = 15; s <= 22; s++) rs[s] = !!st.manualRS[s]; }
    else { var defRs = (st && st.rs !== undefined) ? !!st.rs : true; for (s = 15; s <= 22; s++) rs[s] = defRs; }
    o.manualSG = sg; o.manualRS = rs;
    o.rate = Math.max(100, Math.min(1000000, sfNumF(o.rate, 1700)));
    o.unit = "meso";
    o.tab = (o.tab === "step") ? "step" : "cum";
    o.dakko = !!o.dakko;
    o.presetId = String(o.presetId || "");
    o.ev = o.shata ? "shata" : (o.dc30 ? "dc30" : (o.nodest30 ? "nodest30" : "none"));
    return o;
  }
  function sfEventsOf(st) {
    return {
      costMult: (st.shata || st.dc30) ? 0.7 : 1.0,
      destMult: (st.shata || st.nodest30) ? 0.7 : 1.0,
      restoreMult: st.shata ? 0.8 : 1.0
    };
  }
  /* v263 — 열 때마다 기본값(sfDefaults)으로 시작: 이전 저장값(localStorage)을 복원하지 않고, 한 번 연 동안의 조작만 메모리(SF_MEM)에 유지 */
  var SF_MEM = null;
  function sfLoad() {
    if (SF_MEM) { try { return sfClampState(JSON.parse(JSON.stringify(SF_MEM))); } catch (e0) { return sfDefaults(); } }
    SF_MEM = sfDefaults();
    return sfClampState(JSON.parse(JSON.stringify(SF_MEM)));
  }
  function sfSave(st) {
    try { SF_MEM = sfClampState(JSON.parse(JSON.stringify(st))); } catch (eM) { SF_MEM = sfClampState(st); }
    try { if (root.localStorage) root.localStorage.setItem(SF_KEY, JSON.stringify(st)); } catch (e) {}
  }
  function sfFmt(v) {
    if (!isFinite(v) || v <= 0) return "0억";
    var jo = Math.floor(v / 1e12), rem = v % 1e12, eok = rem / 1e8;
    if (jo > 0) return comma(jo) + "조 " + comma(Math.round(eok)) + "억";
    if (eok >= 1000) return comma(Math.round(eok)) + "억";
    if (eok >= 1) return String(Math.round(eok * 100) / 100) + "억";
    return comma(Math.round(v / 1e4)) + "만";
  }
  function sfFmtShort(v) {
    if (!isFinite(v) || v <= 0) return "0";
    var jo = Math.floor(v / 1e12), rem = v % 1e12, eok = rem / 1e8;
    if (jo > 0) return comma(jo) + "조" + (eok >= 1 ? comma(Math.round(eok)) + "억" : "");
    if (eok >= 100) return comma(Math.round(eok)) + "억";
    if (eok >= 1) return (Math.round(eok * 10) / 10) + "억";
    return comma(Math.round(v / 1e4)) + "만";
  }
  function sfFmtEV(v, st) { return sfFmt(v); }
  function sfPriceTag(v) {
    if (!(v > 0)) return "";
    if (v >= 1) return String(Math.round(v * 100) / 100) + "억";
    return comma(Math.round(v * 1e4)) + "만";
  }
  /* 해방 계산기처럼 — 순수 계산(테스트용) */
  function sfSolve(stRaw) {
    var st = sfClampState(stRaw);
    var L = st.lv, spareMeso = st.spare * 1e8;
    var ev = sfEventsOf(st), costMult = ev.costMult, destMult = ev.destMult, restoreMult = ev.restoreMult;
    var s0 = st.s0, s1 = st.s1;
    function stepParams(s, usePB, useRS, c12, b12, t12) {
      var pr = SF_BASE_RATES[s], p = pr[0], baseD = pr[1];
      var baseC = sfBaseEnhanceCost(L, s);
      var mvpPc = s < 17 ? Math.max(0, 1 - st.mvp - (st.pc ? 0.05 : 0)) : 1.0;
      var pbOn = (s >= 15 && s <= 17) && usePB;
      var tryCost = baseC * costMult * mvpPc + (pbOn ? baseC * 2.0 : 0);
      var d = pbOn ? 0 : (s <= 21 ? baseD * destMult : baseD);
      var penC = 0, penB = 0, penT = 0;
      var destBase = (st.presetId === "destiny" && s >= 15) ? 100e8 : 0;
      if (d > 0) {
        if (s >= 15 && s <= 22 && useRS) {
          penC = sfRestoreMesoBase(L, s) * restoreMult + (SF_RESTORE_SPARES[s] || 1) * spareMeso + destBase;
        } else {
          penC = spareMeso + c12 + destBase; penB = b12; penT = t12;
        }
      }
      return {
        total: (tryCost + d * penC) / p,
        booms: (d * (1 + penB)) / p,
        tries: (1 + d * penT) / p,
        tryCost: tryCost, penC: penC, penB: penB, penT: penT, p: p, d: d
      };
    }
    var pbUsed = {}, rsUsed = {}, stepRes = [];
    var cumCost = new Array(31).fill(0), cumBoom = new Array(31).fill(0), cumTries = new Array(31).fill(0);
    for (var s = 0; s < 30; s++) {
      var c12 = s >= 12 ? (cumCost[s] - cumCost[12]) : 0;
      var b12 = s >= 12 ? (cumBoom[s] - cumBoom[12]) : 0;
      var t12 = s >= 12 ? (cumTries[s] - cumTries[12]) : 0;
      var best = null;
      if (st.opt) {
        var pbChoices = (s >= 15 && s <= 17) ? [false, true] : [false];
        var rsChoices = (s >= 15 && s <= 22) ? [false, true] : [false];
        for (var a = 0; a < pbChoices.length; a++) {
          for (var b = 0; b < rsChoices.length; b++) {
            if (pbChoices[a] && rsChoices[b]) continue;
            var res = stepParams(s, pbChoices[a], rsChoices[b], c12, b12, t12);
            if (!best || res.total < best.res.total) best = { pb: pbChoices[a], rs: rsChoices[b], res: res };
          }
        }
      } else {
        var mpb = (s >= 15 && s <= 17) ? !!st.manualSG[s] : false;
        var mrs = (s >= 15 && s <= 22) ? !!st.manualRS[s] : false;
        best = { pb: mpb, rs: mrs, res: stepParams(s, mpb, mrs, c12, b12, t12) };
      }
      if (s >= 15 && s <= 17) pbUsed[s] = best.pb;
      if (s >= 15 && s <= 22) rsUsed[s] = best.rs;
      stepRes[s] = best.res;
      cumCost[s + 1] = cumCost[s] + best.res.total;
      cumBoom[s + 1] = cumBoom[s] + best.res.booms;
      cumTries[s + 1] = cumTries[s] + best.res.tries;
    }
    return {
      st: st, L: L, s0: s0, s1: s1, pbUsed: pbUsed, rsUsed: rsUsed, stepRes: stepRes,
      cumCost: cumCost, cumBoom: cumBoom, cumTries: cumTries,
      sumCost: cumCost[s1] - cumCost[s0], sumBoom: cumBoom[s1] - cumBoom[s0], sumTries: cumTries[s1] - cumTries[s0],
      destMult: destMult
    };
  }
  /* 구간별 확률 — 성공/유지/파괴 (%) */
  function sfRowProbs(sol, s) {
    var sr = sol.stepRes[s];
    var p = sr.p, d = sr.d, hold = Math.max(0, 1 - p - d);
    return { p: p * 100, hold: hold * 100, d: d * 100 };
  }
  /* 중앙값 — 같은 정책(단계별 확률·비용)으로 고정 시드 몬테카를로 2,000회 */
  function sfMedian(sol) {
    var st = sol.st, L = sol.L, s0 = sol.s0, s1 = sol.s1;
    var spareMeso = st.spare * 1e8;
    var seed = 20260101;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    var N = 2000, costs = [], t, s, cost, sr, r;
    for (t = 0; t < N; t++) {
      cost = 0;
      for (s = s0; s < s1; s++) {
        sr = sol.stepRes[s];
        var p = sr.p, d = sr.d, hold = Math.max(0, 1 - p - d);
        var guard = 0;
        while (guard++ < 200000) {
          cost += sr.tryCost;
          r = rnd();
          if (r < p) break;
          if (r < p + d) {
            cost += sr.penC;
          }
        }
      }
      costs.push(cost);
    }
    costs.sort(function (a, b) { return a - b; });
    return costs[Math.floor(N / 2)];
  }
  function sfRanges(arr) {
    if (!arr.length) return "";
    var out = [], i = 0;
    while (i < arr.length) {
      var j = i;
      while (j + 1 < arr.length && arr[j + 1] === arr[j] + 1) j++;
      out.push(i === j ? String(arr[i]) : (j === i + 1 ? (arr[i] + "·" + arr[j]) : (arr[i] + "~" + arr[j])));
      i = j + 1;
    }
    return out.join("·");
  }
  function sfRecLines(sol) {
    var pb = [], rs = [], s;
    for (s = 15; s <= 17; s++) if (sol.pbUsed[s]) pb.push(s);
    for (s = 15; s <= 22; s++) if (sol.rsUsed[s]) rs.push(s);
    return {
      pb: pb.length ? ("파괴방지 " + sfRanges(pb) + "성") : "파괴방지 없음",
      rs: rs.length ? ("확정복구 " + sfRanges(rs) + "성") : "확정복구 없음",
      text: (pb.length ? ("파괴방지 " + sfRanges(pb) + "성") : "파괴방지 없음") + " · " + (rs.length ? ("확정복구 " + sfRanges(rs) + "성") : "확정복구 없음")
    };
  }
  var _sfMemo = { k: "", v: null };
  function sfCompute(stRaw) {
    var st = sfClampState(stRaw || sfLoad());
    var key = JSON.stringify(st);
    if (_sfMemo.k === key && _sfMemo.v) return _sfMemo.v;
    var sol = sfSolve(st);
    var med = sfMedian(sol);
    var out = { st: st, sol: sol, med: med };
    _sfMemo = { k: key, v: out };
    return out;
  }
  /* 대장장이 배율 — 원본 starforce-calc 과 같은 표 */
  function sfBlacksmithRatio(pid, targetStar) {
    if (SF_HIGH_TIER_IDS[pid]) {
      if (targetStar <= 21) return 1.08;
      if (targetStar === 22) return 1.10;
      if (targetStar === 23) return 1.13;
      if (targetStar === 24) return 1.15;
      return 1.20;
    }
    if (targetStar <= 22) return 1.07;
    if (targetStar === 23) return 1.10;
    if (targetStar === 24) return 1.13;
    if (targetStar === 25) return 1.15;
    return 1.20;
  }
  /* 원본 다꺼(렌) 기준 스타포스 1성당 환산 상승 — 공1 ≈ 4.45 환산 · 주스탯1 ≈ 1.0 */
  function sfStarStatGain(L, s) {
    var stat = 0, atk = 0, idx;
    if (s < 5) stat = 2;
    else if (s < 15) stat = 3;
    else if (s < 22) {
      if (L >= 250) stat = 15;
      else if (L >= 200) stat = 13;
      else if (L >= 160) stat = 11;
      else stat = 9;
    }
    if (s >= 15 && s <= 21) {
      idx = s - 15;
      if (L >= 250) atk = [13, 14, 15, 16, 17, 18, 20][idx];
      else if (L >= 200) atk = [11, 12, 13, 14, 15, 16, 18][idx];
      else if (L >= 160) atk = [9, 10, 11, 12, 13, 14, 16][idx];
      else atk = [8, 9, 10, 11, 12, 13, 15][idx];
    } else if (s >= 22) {
      idx = s - 22;
      if (L >= 250) atk = [21, 22, 23, 24, 25, 26, 27, 28][idx] || 28;
      else if (L >= 200) atk = [19, 20, 21, 22, 23, 24, 25, 26][idx] || 26;
      else if (L >= 160) atk = [17, 18, 19, 20, 21, 22, 23, 24][idx] || 24;
      else atk = [16, 17, 18, 19, 20, 21, 22, 23][idx] || 23;
    }
    return stat * 1.0 + atk * 4.45;
  }
  function sfDakkoGain(L, s0, s1) {
    var total = 0;
    for (var s = s0; s < s1; s++) total += sfStarStatGain(L, s);
    return total;
  }
  /* ── 장비 이름 → 프리셋 id 매칭(시세·다꺼 착용 별 공용) ── */
  function sfMatchItem(name) {
    var nm = String(name || "");
    if (nm === "가디언 엔젤 링") return "gaen";
    if (/도미네이터/.test(nm)) return "domi";
    if (/트와일라이트\s*마크/.test(nm)) return "twi";
    if (/에스텔라\s*이어링/.test(nm)) return "estella";
    if (/데이브레이크\s*펜던트/.test(nm)) return "dev";
    if (/마력이\s*깃든\s*안대/.test(nm)) return "magit";
    if (/루즈\s*컨트롤/.test(nm)) return "rucon";
    if (/몽환의\s*벨트/.test(nm)) return "mongbel";
    if (/거대한\s*공포/.test(nm)) return "geogong";
    if (/고통의\s*근원/.test(nm)) return "gogeun";
    if (/커맨더\s*포스/.test(nm)) return "cupo";
    if (/컴플리트\s*언더컨트롤/.test(nm)) return "uncon";
    if (/근원의\s*속삭임/.test(nm)) return "geunsok";
    if (/죽음의\s*맹세/.test(nm)) return "jukmaeng";
    if (/황홀한\s*악몽/.test(nm)) return "hwanghol";
    if (/원혼/.test(nm)) return "wonhon";
    if (/마이스터링/.test(nm)) return "meister";
    if (/골든\s*클로버|골클벨/.test(nm)) return "gol";
    if (/아스트라/.test(nm)) return "astra";
    if (/^아케인셰이드\s/.test(nm)) return "arcane";
    if (/^에테르넬\s/.test(nm)) return /(글러브|슈즈|케이프)/.test(nm) ? "et_acc" : "et_armor";
    return "";
  }
  /* /api/price(api.itemprice.kr) 응답의 items → 프리셋 시세(억) 갱신 — 추천 받기와 같은 캐시·같은 숫자 */
  function sfApplyPriceResp(d) {
    if (!d || !d.ok || !Array.isArray(d.items) || !d.items.length) return false;
    var groups = {}, i, it, pid, meso, arr, keys = [];
    for (i = 0; i < d.items.length; i++) {
      it = d.items[i]; if (!it) continue;
      meso = Number(it.meso || 0); if (!(meso > 0)) continue;
      pid = sfMatchItem(it.name);
      if (!pid) continue;
      if (!groups[pid]) groups[pid] = [];
      groups[pid].push(meso);
    }
    for (pid in groups) {
      if (!Object.prototype.hasOwnProperty.call(groups, pid)) continue;
      arr = groups[pid].slice(0).sort(function (a, b) { return a - b; });
      meso = arr[Math.floor(arr.length / 2)];
      SF_MARKET.prices[pid] = Math.round(meso / 1e8 * 100) / 100;
      keys.push(pid);
    }
    if (!keys.length) return false;
    SF_MARKET.liveKeys = keys;
    SF_MARKET.live = true;
    SF_MARKET.error = "";
    SF_MARKET.updatedAt = String(d.date || d.fetchedAt || "").slice(0, 10);
    return true;
  }
  /* v257 — 현재 등록 캐릭터의 착용 장비 별을 그대로 읽는다(없으면 폴백 별) */
  function sfCharName() {
    try { var d = root.CH5 && root.CH5.state && root.CH5.state.data; return String((d && d.name) || "캐릭터"); } catch (e) { return "캐릭터"; }
  }
  function sfDeriveDakkoStars() {
    try {
      var d = root.CH5 && root.CH5.state && root.CH5.state.data;
      if (!d) return;
      var list = d.equipped_items || (d.preset && d.preset.items) || [];
      var out = {}, i, it, pid, sf;
      for (i = 0; i < list.length; i++) {
        it = list[i]; if (!it) continue;
        pid = sfMatchItem(it.name); sf = sfInt(it.star != null ? it.star : it.starforce, 0);
        if (!pid || !(sf > 0)) continue;
        if (pid === "et_armor" || pid === "et_acc") { if (!(out[pid] <= sf)) out[pid] = sf; }
        else out[pid] = sf;
      }
      if (Object.keys(out).length) {
        for (var k in out) if (Object.prototype.hasOwnProperty.call(out, k)) SF_MARKET.dakkoStars[k] = out[k];
        SF_MARKET.dakkoLive = true;
      }
    } catch (e) {}
  }
  function sfDakkoStars() { return SF_MARKET.dakkoStars; }
  function sfFinder(st) {
    var g, i;
    for (g = 0; g < SF_PRESETS.length; g++) {
      for (i = 0; i < SF_PRESETS[g].items.length; i++) {
        if (SF_PRESETS[g].items[i].id === st.presetId) return { grp: SF_PRESETS[g], item: SF_PRESETS[g].items[i] };
      }
    }
    return null;
  }
  function sfSelItemText(st) {
    var f = sfFinder(st);
    if (f) return f.item.name + " (Lv." + f.grp.lv + ")";
    if (!st.presetId) return "장비 미선택";
    return "직접 설정 (Lv." + st.lv + ")";
  }
  function sfApplyPreset(st, id) {
    var g, i, it = null, grp = null;
    for (g = 0; g < SF_PRESETS.length; g++) {
      for (i = 0; i < SF_PRESETS[g].items.length; i++) {
        if (SF_PRESETS[g].items[i].id === id) { it = SF_PRESETS[g].items[i]; grp = SF_PRESETS[g]; break; }
      }
      if (it) break;
    }
    if (!it) return false;
    st.presetId = id; st.lv = grp.lv;
    var pv = SF_MARKET.prices[id];
    st.spare = (pv !== undefined) ? pv : 0;
    var ds = sfDakkoStars();
    if (st.dakko && ds[id] !== undefined) {
      st.s0 = ds[id];
      if (st.s1 <= st.s0) st.s1 = Math.min(30, st.s0 + 1);
    }
    return true;
  }
  function sfApplyDakko(st) {
    var ds = sfDakkoStars();
    if (st.dakko && st.presetId && ds[st.presetId] !== undefined) {
      st.s0 = ds[st.presetId];
      if (st.s1 <= st.s0) st.s1 = Math.min(30, st.s0 + 1);
    }
  }
  function sfLiveText() {
    if (SF_MARKET.live) return "LIVE · 시세 " + SF_MARKET.liveKeys.length + "종" + (SF_MARKET.updatedAt ? " · " + SF_MARKET.updatedAt : "");
    if (SF_MARKET.error) return "기준가 사용 중 · 시세 실패";
    return "기준가 사용 중";
  }
  function sfMvpHtml(st) {
    /* v263 — MVP 등급: 캡슐 세그먼트 알약 토글(어두운 둥근 트랙 + 활성 알약 1개) */
    var list = [[0, "없음"], [0.03, "실버 3%"], [0.05, "골드 5%"], [0.10, "다이아+ 10%"]], h = "", i;
    for (i = 0; i < list.length; i++) {
      var on = Math.abs(st.mvp - list[i][0]) < 1e-9;
      h += '<button type="button" class="c5sf-mvpbtn' + (on ? " on" : "") + '" aria-pressed="' + (on ? "true" : "false") + '" data-mvp="' + list[i][0] + '">' + list[i][1] + '</button>';
    }
    return h;
  }
  function sfPresetsHtml(st) {
    var h = "", g, i, j, it, imgs, pv, pt, dv, ds = sfDakkoStars();
    for (g = 0; g < SF_PRESETS.length; g++) {
      var grp = SF_PRESETS[g];
      h += '<div class="preset-row"><span class="lv-tag">' + esc(grp.group) + '</span><div class="preset-btns">';
      for (i = 0; i < grp.items.length; i++) {
        it = grp.items[i];
        imgs = "";
        for (j = 0; j < it.icons.length; j++) imgs += '<img src="' + SF_ICONS[it.icons[j]] + '" alt="' + esc(it.name) + '">';
        pv = SF_MARKET.prices[it.id];
        pt = (pv > 0) ? '<span class="p-price">' + esc(sfPriceTag(pv)) + '</span>' : "";
        dv = (st.dakko && ds[it.id] !== undefined) ? '<span class="p-price dk">(' + ds[it.id] + '★)</span>' : "";
        h += '<button type="button" class="p-btn' + (st.presetId === it.id ? " on" : "") + '" data-preset="' + it.id + '">'
          + imgs + '<span class="p-nm">' + esc(it.name) + '</span>' + pt + dv + '</button>';
      }
      h += '</div></div>';
    }
    return h;
  }
  function sfChipsHtml(kind, sol, st) {
    /* v263 — 파괴방지 15·16·17 · 확정복구 15~22(8열 1줄) · 파괴방지가 켜진 성의 확정복구 칩은 흐리게/비활성(prot) */
    var h = "", i, s, on, prot, list = (kind === "sg") ? [15, 16, 17] : [15, 16, 17, 18, 19, 20, 21, 22];
    for (i = 0; i < list.length; i++) {
      s = list[i];
      on = (kind === "sg") ? (st.opt ? !!sol.pbUsed[s] : !!st.manualSG[s]) : (st.opt ? !!sol.rsUsed[s] : !!st.manualRS[s]);
      prot = (kind === "rs") && (st.opt ? !!sol.pbUsed[s] : !!st.manualSG[s]);
      h += '<button type="button" class="sf-chip' + (kind === "rs" ? " restore" : "") + (on ? " on" : "") + (prot ? " prot" : "") + '" data-' + kind + '="' + s + '" aria-label="' + s + '성 ' + (kind === "sg" ? "파괴방지" : "확정복구") + '"' + ((st.opt || prot) ? " disabled" : "") + '>' + s + '</button>';
    }
    return h;
  }
  function sfStarOptsList(kind) {
    var out = [], s, lo = 0, hi = 28;
    if (kind === "s1") { lo = 1; hi = 30; }
    for (s = lo; s <= hi; s++) out.push([String(s), s + "성"]);
    return out;
  }
  /* 표 셀용 짧은 숫자 — 390px 에서 잘리지 않게 큰 수는 조·억 단위로 줄여요 */
  function sfTblFmt(v) {
    if (!isFinite(v) || v <= 0) return "0";
    if (v >= 1e12) return comma(Math.round(v / 1e12)) + "조";
    if (v >= 1e8) { var eok = v / 1e8; return (eok >= 100 ? comma(Math.round(eok)) : String(Math.round(eok * 10) / 10)) + "억"; }
    return comma(Math.round(v / 1e4)) + "만";
  }
  function sfCellFmt(v, st) { return sfTblFmt(v); }
  function sfBoomFmt(b) {
    if (!(b > 0)) return "0";
    if (b >= 100) return comma(Math.round(b));
    return b.toFixed(2);
  }
  /* 세부 구간표 — 전체 30구간(0→1 … 29→30) 모두 렌더. 현재 성(s0) 행부터 10행 높이로 스크롤 */
  function sfRowsHtml(c) {
    var sol = c.sol, st = c.st, h = "", s, pr, sr, cum, cls, mark, fifth;
    for (s = 0; s < 30; s++) {
      pr = sfRowProbs(sol, s); sr = sol.stepRes[s];
      cum = (s >= st.s0) ? (sol.cumCost[s + 1] - sol.cumCost[st.s0]) : null;
      cls = (s === st.s0) ? "cur" : ((s >= st.s0 && s < st.s1) ? "on" : "");
      mark = sol.pbUsed[s] ? '<i class="c5sf-pb">방</i>' : (sol.rsUsed[s] ? '<i class="c5sf-rs">복</i>' : "");
      fifth = (st.tab === "step") ? sfBoomFmt(sr.tries) : (cum != null ? esc(sfTblFmt(cum)) : "—");
      h += '<tr data-sf-row="' + s + '"' + (cls ? ' class="' + cls + '"' : '') + '>'
        + '<td class="c">' + s + '→' + (s + 1) + mark + '</td>'
        + '<td class="p"><span class="ok">' + Math.round(pr.p) + '</span>/<span class="hold">' + (Math.round(pr.hold * 10) / 10) + '</span>/<span class="bad">' + (Math.round(pr.d * 10) / 10) + '</span>%</td>'
        + '<td>' + sfBoomFmt(sr.booms) + '</td>'
        + '<td>' + esc(sfCellFmt(sr.total, st)) + '</td>'
        + '<td>' + fifth + '</td>'
        + '</tr>';
    }
    return h;
  }
  function sfSubText(c) {
    return "Lv." + c.st.lv + " · " + c.st.s0 + "→" + c.st.s1 + "성 · " + sfFmt(c.sol.sumCost);
  }
  function sfDsubText(c) { return "(성별 비용·파괴·확률)"; }
  /* 🏆 추천 장비 순위 — 원본 openRecModal 로직(별 < 23성 · 10억당 환산 상승) */
  function sfRecRank(st) {
    var ds = sfDakkoStars(), out = [], i, c, s0, targets, spare, base, best, ti, s1, sol, cost, gain, per10;
    for (i = 0; i < SF_REC_META.length; i++) {
      c = SF_REC_META[i];
      if (ds[c.id] === undefined || ds[c.id] >= 23) continue;
      s0 = ds[c.id];
      targets = [];
      var cand = [17, 18, 19, 21, 22, 23];
      for (ti = 0; ti < cand.length; ti++) if (cand[ti] > s0 && (s0 >= 17 || cand[ti] >= 17)) targets.push(cand[ti]);
      if (!targets.length) targets = [Math.min(30, s0 + 1)];
      spare = (SF_MARKET.prices[c.id] !== undefined) ? SF_MARKET.prices[c.id] : 0;
      base = sfClampState(Object.assign({}, st, { lv: c.lv, spare: spare, opt: st.opt }));
      best = null;
      for (ti = 0; ti < targets.length; ti++) {
        s1 = targets[ti];
        var st2 = Object.assign({}, base, { s0: s0, s1: s1, manualSG: base.manualSG, manualRS: base.manualRS });
        sol = sfSolve(sfClampState(st2));
        cost = sol.sumCost;
        if (!(cost > 0)) continue;
        gain = sfDakkoGain(c.lv, s0, s1);
        per10 = gain / (cost / 1e9);
        if (!best || per10 > best.per10) {
          best = { id: c.id, name: c.name, lv: c.lv, icon: c.icon, spare: spare, s0: s0, s1: s1, cost: cost, gain: gain, per10: per10, note: c.note || "" };
        }
      }
      if (best) out.push(best);
    }
    out.sort(function (a, b) { return b.per10 - a.per10; });
    return out;
  }
  function sfRecListHtml(st) {
    var list = sfRecRank(st), h = "", i, r;
    if (!list.length) return '<div class="c5sf-tnote">추천할 장비가 없어요 — ' + esc(sfCharName()) + ' 착용 별을 확인해 주세요.</div>';
    for (i = 0; i < list.length; i++) {
      r = list[i];
      h += '<button type="button" class="rec-item" data-rec-id="' + r.id + '" data-rec-lv="' + r.lv + '" data-rec-spare="' + r.spare + '" data-rec-s0="' + r.s0 + '" data-rec-s1="' + r.s1 + '">'
        + '<span class="rec-left"><span class="rec-rank' + (i < 3 ? " top" : "") + '">' + (i + 1) + '</span>'
        + '<img src="' + SF_ICONS[r.icon] + '" alt="' + esc(r.name) + '">'
        + '<span class="rec-mid"><span class="rec-nm">' + esc(r.name) + ' <i>' + r.s0 + '→' + r.s1 + '성</i></span>'
        + '<span class="rec-sub">노작 ' + esc(sfPriceTag(r.spare)) + ' · 기댓값 ' + esc(sfFmt(r.cost)) + (r.note ? ' · ' + esc(r.note) : '') + '</span></span></span>'
        + '<span class="rec-r"><span class="rec-eff">+' + r.per10.toFixed(1) + ' /10억</span><span class="rec-g">환산 +' + comma(Math.round(r.gain)) + '</span></span>'
        + '</button>';
    }
    return h;
  }
  function sfHtml(ctx) {
    var st = sfLoad();
    sfDeriveDakkoStars();
    var c = sfCompute(st), sol = c.sol, rec = sfRecLines(sol);
    var bsRatio = sfBlacksmithRatio(st.presetId, st.s1);
    var bsCost = sol.sumCost * bsRatio;
    var conv = sfDakkoGain(st.lv, st.s0, st.s1);
    var per10 = sol.sumCost > 0 ? (conv / (sol.sumCost / 1e9)) : 0;
    var h = '<div class="c5c c5sf" id="calc-sf" data-calc="starforce">'
      + '<div class="c5calc-card c5sf-acc" id="c5sf-acc">'
      + '<div class="c5r-acc-h c5calc-hd"><span class="c5sf-ico" aria-hidden="true">' + sfStarSvg(15) + '</span><b>스타포스 계산기</b>'
      + '<span class="c5sf-sub" id="c5sf-sub">' + esc(sfSubText(c)) + '</span></div>'
      + '<div class="c5r-acc-b c5sf-b">'
      /* 1. 장비 프리셋 */
      + '<div class="c5sf-card">'
      + '<div class="c5sf-sh"><b>장비 프리셋 선택</b><span class="c5sf-pill' + (SF_MARKET.live ? " on" : "") + '" id="c5sf-live">' + esc(sfLiveText()) + '</span></div>'
      + '<div class="c5sf-prow2">'
      + '<label class="c5sf-dk"><input type="checkbox" id="c5sf-dakko"' + (st.dakko ? " checked" : "") + '><span>' + esc(sfCharName()) + ' 착용 장비</span></label>'
      + '<span class="c5sf-selitem" id="c5sf-selitem">' + esc(sfSelItemText(st)) + '</span>'
      + '<button type="button" class="c5sf-mini" id="c5sf-refresh">새로고침</button>'
      + '</div>'
      + '<div class="preset-groups" id="c5sf-presets">' + sfPresetsHtml(st) + '</div>'
      + '</div>'
      /* 2. 할인 및 이벤트 (컴팩트 · MVP 캡슐 세그먼트 · 추가 혜택 4열 1줄) */
      + '<div class="c5sf-card c5sf-evcard">'
      + '<div class="c5sf-sh"><b>할인 및 이벤트</b></div>'
      + '<div class="c5sf-lab">MVP 등급 <i>17성 미만 할인</i></div>'
      + '<div class="c5sf-capseg mvp" id="c5sf-mvp" role="group" aria-label="MVP 등급">' + sfMvpHtml(st) + '</div>'
      + '<div class="c5sf-lab">추가 혜택 및 이벤트</div>'
      + '<div class="c5sf-ev4">'
      + '<button type="button" class="c5sf-ev' + (st.pc ? " on" : "") + '" id="c5sf-pc">PC방 5%</button>'
      + '<button type="button" class="c5sf-ev' + (st.shata ? " on" : "") + '" id="c5sf-shata">샤타포스</button>'
      + '<button type="button" class="c5sf-ev' + (st.dc30 ? " on" : "") + '" id="c5sf-dc30">30% 할인</button>'
      + '<button type="button" class="c5sf-ev' + (st.nodest30 ? " on" : "") + '" id="c5sf-nodest30">파괴 30%↓</button>'
      + '</div>'
      + '</div>'
      /* 3. 시작 → 목표 1줄 드롭다운 (파괴 설정 위로) */
      + '<div class="c5sf-card c5sf-ran">'
      + '<div class="c5sf-rrow">'
      + '<span class="c5sf-rl">시작</span>' + (root.C5DD ? root.C5DD.html({ id: "c5sf-s0", value: String(st.s0), options: sfStarOptsList("s0"), aria: "시작 단계", cls: "c5sf-sel2", grid: true }) : '')
      + '<span class="c5sf-arw">→</span>'
      + '<span class="c5sf-rl">목표</span>' + (root.C5DD ? root.C5DD.html({ id: "c5sf-s1", value: String(st.s1), options: sfStarOptsList("s1"), aria: "목표 단계", cls: "c5sf-sel2", grid: true }) : '')
      + '</div>'
      + '</div>'
      /* 4. 파괴방지 · 확정복구 · 강화 최적화 (이중 박스 제거 · 칩 컴팩트) */
      + '<div class="c5sf-card c5sf-sfcard">'
      + '<div class="sf-row"><div class="sf-k">파괴방지</div><div class="sf-rowchips" id="c5sf-sg">' + sfChipsHtml("sg", sol, st) + '</div></div>'
      + '<div class="sf-row"><div class="sf-k">확정복구</div><div class="sf-rowchips rs8" id="c5sf-rs">' + sfChipsHtml("rs", sol, st) + '</div></div>'
      + '<div class="sf-row"><div class="sf-k">강화 최적화</div>'
      + '<label class="sf-switch"><input type="checkbox" id="c5sf-opt"' + (st.opt ? " checked" : "") + '><span class="sf-slider"></span></label>'
      + '<span class="c5sf-optd" id="c5sf-optd">' + (st.opt ? "자동 적용 중" : "직접 선택") + '</span></div>'
      + '</div>'
      /* 5. 결과 요약 카드 */
      + '<div class="c5sf-res" id="c5sf-res">'
      + '<div class="c5sf-cell"><em>평균 비용</em><b id="c5sf-avg">' + esc(sfFmtEV(sol.sumCost, st)) + '</b></div>'
      + '<div class="c5sf-cell"><em>중앙값</em><b id="c5sf-med">' + esc(sfFmtEV(c.med, st)) + '</b></div>'
      + '<div class="c5sf-cell"><em>평균 파괴</em><b id="c5sf-boom">' + sol.sumBoom.toFixed(2) + '회</b></div>'
      + '<div class="c5sf-cell"><em id="c5sf-bslab">대장장이 (' + bsRatio.toFixed(2) + '배)</em><b id="c5sf-bs">' + esc(sfFmtEV(bsCost, st)) + '</b></div>'
      + '<div class="c5sf-cell sm span2"><em>추천</em><b id="c5sf-rec">' + esc(rec.pb) + '<br>' + esc(rec.rs) + '</b></div>'
      + '<div class="c5sf-dkrow" id="c5sf-dkrow"' + (st.dakko ? "" : " hidden") + '>'
      + '<div class="c5sf-cell dk" id="c5sf-dkc1"><em id="c5sf-dklab">' + esc(sfCharName()) + ' 예상 환산</em><b id="c5sf-dkup">' + (st.dakko ? "+" + comma(Math.round(conv)) : "-") + '</b></div>'
      + '<div class="c5sf-cell dk" id="c5sf-dkc2"><em>10억당 환산 상승</em><b id="c5sf-dkef">' + (st.dakko ? "+" + per10.toFixed(1) : "-") + '</b></div>'
      + '</div>'
      + '</div>'
      /* 6. 누적/단계별 캡슐 토글 + 노작값·레벨·엑셀 복사 */
      + '<div class="c5sf-ctrl c5sf-ctrl2">'
      + '<div class="c5sf-segrow"><div class="c5sf-capseg" id="c5sf-tabseg" role="group" aria-label="기대값 보기">'
      + '<button type="button" class="c5sf-tb' + (st.tab === "cum" ? " on" : "") + '" id="c5sf-tab-cum" data-sf-tab="cum" aria-pressed="' + (st.tab === "cum" ? "true" : "false") + '">누적 기대값</button>'
      + '<button type="button" class="c5sf-tb' + (st.tab === "step" ? " on" : "") + '" id="c5sf-tab-step" data-sf-tab="step" aria-pressed="' + (st.tab === "step" ? "true" : "false") + '">단계별 기대값</button>'
      + '</div></div>'
      + '<div class="c5sf-cl">'
      + '<span class="c5sf-lb">노작값</span><input type="number" class="c5sf-num" id="c5sf-spare" min="0" step="0.1" inputmode="decimal" value="' + st.spare + '"><span class="c5sf-lb">억</span>'
      + '<span class="c5sf-lb">레벨</span><input type="number" class="c5sf-num" id="c5sf-lv" min="100" max="300" step="5" inputmode="numeric" value="' + st.lv + '">'
      + '<button type="button" class="c5sf-mini" id="c5sf-copy">엑셀 복사</button>'
      + '</div>'
      + '</div>'
      /* 7. 안쪽 아코디언 — 세부 구간표(기본 닫힘 · 10행 높이 스크롤 · sticky 헤더) */
      + '<details class="c5r-acc c5sf-acc c5sf-det" id="c5sf-det">'
      + '<summary><span class="c5r-acc-h"><b>📊 세부 구간표 보기</b><span class="c5sf-dsub" id="c5sf-dsub">' + esc(sfDsubText(c)) + '</span></span></summary>'
      + '<div class="c5r-acc-b c5sf-db">'
      + '<div class="c5sf-tw" id="c5sf-tw"><table class="c5sf-tbl">'
      + '<colgroup><col class="c-c"><col class="c-p"><col class="c-b"><col class="c-e"><col class="c-c2"></colgroup>'
      + '<thead><tr><th>성</th><th>성공/유지/파괴</th><th>파괴</th><th>기댓</th><th id="c5sf-th5">' + (st.tab === "step" ? "시도" : "누적") + '</th></tr></thead>'
      + '<tbody id="c5sf-rows">' + sfRowsHtml(c) + '</tbody>'
      + '</table></div>'
      + '<div class="c5sf-tnote">현재 성 행부터 보여요 · 위아래로 스크롤해 전체 30구간</div>'
      + '</div></details>'
      /* 8. 🏆 추천 장비 순위(기본 닫힘) */
      + '<details class="c5r-acc c5sf-acc c5sf-recacc" id="c5sf-recacc">'
      + '<summary><span class="c5r-acc-h"><b>🏆 추천 장비 순위</b><span class="c5sf-dsub">10억당 환산 상승 기준</span></span></summary>'
      + '<div class="c5r-acc-b c5sf-db"><div class="c5sf-reclist" id="c5sf-reclist">' + sfRecListHtml(st) + '</div></div>'
      + '</details>'
      + '<div class="c5sf-note">· KMS 30성 개편 확률·비용 · Lv.크기 그대로 계산 · 파괴 시 확정복구(15~22성) 또는 12성 복구비 + 장비값 · 스타캐치 미반영 · 시세는 추천 받기와 같은 아이템프라이스(api.itemprice.kr)</div>'
      + '</div></div></div>';
    return h;
  }
  function sfUpdateDom(box, st, c, rec) {
    var sol = c.sol, i;
    function q(id) { return box.querySelector("#" + id); }
    function setT(id, txt) { var el = q(id); if (el) el.textContent = txt; }
    setT("c5sf-sub", sfSubText(c));
    var live = q("c5sf-live");
    if (live) { live.textContent = sfLiveText(); live.className = "c5sf-pill" + (SF_MARKET.live ? " on" : ""); }
    var pv = q("c5sf-presets"); if (pv) pv.innerHTML = sfPresetsHtml(st);
    var dk = q("c5sf-dakko"); if (dk) dk.checked = !!st.dakko;
    setT("c5sf-selitem", sfSelItemText(st));
    var mv = q("c5sf-mvp"); if (mv) mv.innerHTML = sfMvpHtml(st);
    var evs = { "c5sf-pc": st.pc, "c5sf-shata": st.shata, "c5sf-dc30": st.dc30, "c5sf-nodest30": st.nodest30 };
    for (var id in evs) if (Object.prototype.hasOwnProperty.call(evs, id)) { var eb = q(id); if (eb) eb.className = "c5sf-ev" + (evs[id] ? " on" : ""); }
    var sg = q("c5sf-sg"); if (sg) sg.innerHTML = sfChipsHtml("sg", sol, st);
    var rs = q("c5sf-rs"); if (rs) rs.innerHTML = sfChipsHtml("rs", sol, st);
    var opt = q("c5sf-opt"); if (opt) opt.checked = !!st.opt;
    setT("c5sf-optd", st.opt ? "자동 적용 중" : "직접 선택");
    var bsRatio = sfBlacksmithRatio(st.presetId, st.s1);
    setT("c5sf-avg", sfFmtEV(sol.sumCost, st));
    setT("c5sf-med", sfFmtEV(c.med, st));
    setT("c5sf-boom", sol.sumBoom.toFixed(2) + "회");
    setT("c5sf-bslab", "대장장이 (" + bsRatio.toFixed(2) + "배)");
    setT("c5sf-bs", sfFmtEV(sol.sumCost * bsRatio, st));
    var rc = q("c5sf-rec"); if (rc) rc.innerHTML = esc(rec.pb) + "<br>" + esc(rec.rs);
    var conv = sfDakkoGain(st.lv, st.s0, st.s1), per10 = sol.sumCost > 0 ? (conv / (sol.sumCost / 1e9)) : 0;
    var dkr = q("c5sf-dkrow");
    if (dkr) dkr.hidden = !st.dakko;
    if (st.dakko) {
      setT("c5sf-dklab", sfCharName() + " 예상 환산 (" + st.s0 + "→" + st.s1 + "성)");
      setT("c5sf-dkup", "+" + comma(Math.round(conv)));
      setT("c5sf-dkef", "+" + per10.toFixed(1));
    }
    var s0e = q("c5sf-s0"), s1e = q("c5sf-s1");
    if (root.C5DD) { root.C5DD.setValue(s0e, String(st.s0), true); root.C5DD.setValue(s1e, String(st.s1), true); }
    var tabs = box.querySelectorAll ? box.querySelectorAll("[data-sf-tab]") : [];
    for (i = 0; i < tabs.length; i++) { var ton = tabs[i].getAttribute("data-sf-tab") === st.tab; tabs[i].className = "c5sf-tb" + (ton ? " on" : ""); tabs[i].setAttribute("aria-pressed", ton ? "true" : "false"); }
    setT("c5sf-th5", st.tab === "step" ? "시도" : "누적");
    var tb = q("c5sf-rows"); if (tb) tb.innerHTML = sfRowsHtml(c);
    var rl = q("c5sf-reclist"); if (rl) rl.innerHTML = sfRecListHtml(st);
    var active = null; try { active = root.document && root.document.activeElement; } catch (eA) {}
    var lvE = q("c5sf-lv"); if (lvE && lvE !== active) lvE.value = String(st.lv);
    var spE = q("c5sf-spare"); if (spE && spE !== active) spE.value = String(st.spare);
  }
  function sfScrollToCurrent(box) {
    try {
      var tw = box.querySelector("#c5sf-tw"); if (!tw) return;
      var st = sfLoad();
      var rows = tw.querySelectorAll ? tw.querySelectorAll("tbody tr") : [];
      var row = null, i;
      for (i = 0; i < rows.length; i++) if (rows[i].getAttribute("data-sf-row") === String(st.s0)) { row = rows[i]; break; }
      var th = tw.querySelector("thead");
      var headH = th ? (th.offsetHeight || 24) : 24;
      var rowH = row ? (row.offsetHeight || 25) : 25;
      if (tw.style) tw.style.maxHeight = (headH + 10 * rowH) + "px";
      if (row) {
        var top = 0;
        try {
          if (tw.getBoundingClientRect && row.getBoundingClientRect) top = row.getBoundingClientRect().top - tw.getBoundingClientRect().top + tw.scrollTop - headH;
          else if (typeof row.offsetTop === "number") top = row.offsetTop - headH;
        } catch (eR) { top = (typeof row.offsetTop === "number" ? row.offsetTop : 0) - headH; }
        tw.scrollTop = Math.max(0, top);
      }
    } catch (e) {}
  }
  function sfCopyTsv(box) {
    try {
      var rows = box.querySelectorAll("#c5sf-rows tr"), lines = [], i, j, tds, cells;
      var th5 = box.querySelector("#c5sf-th5");
      lines.push(["성", "성공/유지/파괴", "파괴", "기댓", th5 ? th5.textContent : "누적"].join("\t"));
      for (i = 0; i < rows.length; i++) {
        tds = rows[i].querySelectorAll("td"); cells = [];
        for (j = 0; j < tds.length; j++) cells.push(tds[j].textContent);
        lines.push(cells.join("\t"));
      }
      var tsv = lines.join("\n");
      var doc = root.document;
      var ta = doc.createElement("textarea");
      ta.value = tsv; ta.style.position = "fixed"; ta.style.opacity = "0";
      doc.body.appendChild(ta); ta.select();
      try { doc.execCommand("copy"); } catch (eC) {}
      doc.body.removeChild(ta);
      var btn = box.querySelector("#c5sf-copy");
      if (btn) { var old = btn.textContent; btn.textContent = "복사됨!"; setTimeout(function () { try { btn.textContent = old; } catch (e) {} }, 1200); }
    } catch (e) {}
  }
  function sfRefreshPrices(box, api) {
    if (typeof root.fetch !== "function") { SF_MARKET.error = "no_fetch"; return; }
    SF_MARKET.tried = true;
    var pill = box && box.querySelector ? box.querySelector("#c5sf-live") : null;
    if (pill) { pill.textContent = "시세 불러오는 중…"; pill.className = "c5sf-pill"; }
    var pr = null;
    try { pr = root.fetch("api/price", { headers: { "Accept": "application/json" } }); } catch (eF) { pr = null; }
    if (!pr || typeof pr.then !== "function") { SF_MARKET.error = "fetch"; return; }
    pr.then(function (r) { return r.json(); }).then(function (d) {
      if (!d || !d.ok) throw new Error("price_fail");
      if (!sfApplyPriceResp(d)) throw new Error("price_nomap");
      var st = sfLoad();
      if (st.presetId && SF_MARKET.prices[st.presetId] !== undefined) { st.spare = SF_MARKET.prices[st.presetId]; sfSave(st); }
      var c = sfCompute(st);
      sfUpdateDom(box, st, c, sfRecLines(c.sol));
    }).catch(function () {
      SF_MARKET.error = "fail";
      if (box && box.querySelector) { var p2 = box.querySelector("#c5sf-live"); if (p2) { p2.textContent = sfLiveText(); p2.className = "c5sf-pill"; } }
    });
  }
  /* 마운트 — 이벤트 위임 + 갱신(아코디언 열림 상태 유지) */
  function sfPaint(api, box) {
    if (!box || box.__c5sfBound) return false;
    box.__c5sfBound = true;
    box.__c5sfApi = api || null;
    function commit(st, scrollToCur) {
      sfSave(st);
      var c = sfCompute(st);
      sfUpdateDom(box, st, c, sfRecLines(c.sol));
      if (scrollToCur) sfScrollToCurrent(box);
    }
    try {
      box.addEventListener("click", function (ev) {
        var t = ev.target; if (!t || !t.closest || !box.contains(t)) return;
        var st = sfLoad();
        var pb = t.closest("#c5sf-presets [data-preset]");
        if (pb) { if (sfApplyPreset(st, pb.getAttribute("data-preset"))) commit(st, true); return; }
        var mv = t.closest("#c5sf-mvp [data-mvp]");
        if (mv) { st.mvp = sfNumF(mv.getAttribute("data-mvp"), 0); commit(st); return; }
        if (t.closest("#c5sf-pc")) { st.pc = !st.pc; commit(st); return; }
        if (t.closest("#c5sf-shata")) { st.shata = !st.shata; commit(st); return; }
        if (t.closest("#c5sf-dc30")) { st.dc30 = !st.dc30; commit(st); return; }
        if (t.closest("#c5sf-nodest30")) { st.nodest30 = !st.nodest30; commit(st); return; }
        var sg = t.closest("#c5sf-sg [data-sg]");
        if (sg) { if (st.opt) return; var ks = sg.getAttribute("data-sg"); st.manualSG[ks] = !st.manualSG[ks]; commit(st); return; }
        var rs = t.closest("#c5sf-rs [data-rs]");
        if (rs) { if (st.opt) return; var kr = rs.getAttribute("data-rs"); st.manualRS[kr] = !st.manualRS[kr]; commit(st); return; }
        var tb = t.closest("[data-sf-tab]");
        if (tb) { st.tab = tb.getAttribute("data-sf-tab") === "step" ? "step" : "cum"; commit(st); return; }
        if (t.closest("#c5sf-copy")) { sfCopyTsv(box); return; }
        if (t.closest("#c5sf-refresh")) { sfRefreshPrices(box, api); return; }
        var rci = t.closest("#c5sf-reclist [data-rec-id]");
        if (rci) {
          st.dakko = true; st.presetId = rci.getAttribute("data-rec-id");
          st.lv = sfInt(rci.getAttribute("data-rec-lv"), st.lv);
          st.spare = sfNumF(rci.getAttribute("data-rec-spare"), st.spare);
          st.s0 = sfInt(rci.getAttribute("data-rec-s0"), st.s0);
          st.s1 = sfInt(rci.getAttribute("data-rec-s1"), st.s1);
          commit(st, true); return;
        }
      });
      box.addEventListener("change", function (ev) {
        var t = ev.target; if (!t || !t.id) return;
        var st = sfLoad();
        if (t.id === "c5sf-opt") { st.opt = !!t.checked; commit(st); return; }
        if (t.id === "c5sf-dakko") { st.dakko = !!t.checked; sfApplyDakko(st); commit(st, true); return; }
        if (t.id === "c5sf-s0") {
          st.s0 = Math.max(0, Math.min(29, sfInt(t.value, st.s0)));
          if (st.s1 <= st.s0) st.s1 = Math.min(30, st.s0 + 1);
          commit(st, true); return;
        }
        if (t.id === "c5sf-s1") {
          st.s1 = Math.max(st.s0 + 1, Math.min(30, sfInt(t.value, st.s1)));
          commit(st, true); return;
        }
      });
      box.addEventListener("input", function (ev) {
        var t = ev.target; if (!t || !t.id) return;
        var st = sfLoad();
        if (t.id === "c5sf-lv") {
          var v = sfInt(t.value, -1);
          if (v >= 100 && v <= 300) { st.lv = v; st.presetId = ""; commit(st); }
          return;
        }
        if (t.id === "c5sf-spare") { st.spare = Math.max(0, sfNumF(t.value, 0)); commit(st); return; }
      });
      box.addEventListener("toggle", function (ev) {
        var t = ev.target; if (!t || !t.id) return;
        if (t.id === "c5sf-acc" && t.open) {
          if (!SF_MARKET.tried) sfRefreshPrices(box, api);
        }
        if (t.id === "c5sf-det" && t.open) {
          sfScrollToCurrent(box);
          setTimeout(function () { sfScrollToCurrent(box); }, 30);
        }
      }, true);
    } catch (e) {}
    return true;
  }
  C5.starforce = {
    defaults: sfDefaults, clamp: sfClampState, baseEnhanceCost: sfBaseEnhanceCost, restoreMesoBase: sfRestoreMesoBase,
    solve: sfSolve, median: sfMedian, rowProbs: sfRowProbs, compute: sfCompute, fmt: sfFmt, fmtShort: sfFmtShort,
    recLines: sfRecLines, rowsHtml: sfRowsHtml, html: sfHtml, paint: sfPaint, baseRates: SF_BASE_RATES, restoreTable: SF_RESTORE_TABLE,
    presets: SF_PRESETS, icons: SF_ICONS, market: SF_MARKET, matchItem: sfMatchItem, applyPriceResp: sfApplyPriceResp,
    blacksmithRatio: sfBlacksmithRatio, dakkoGain: sfDakkoGain, recRank: sfRecRank, scrollToCurrent: sfScrollToCurrent,
    priceTag: sfPriceTag, dsubText: sfDsubText
  };
  /* ═══════════════════════════════════════════════════════════════════
   * 6-8. v257 — 🎲 잠재능력 계산기 (mesu.live 동일 모델 · 넥슨 공식 확률표 2026.06.30)
   *   · 데이터: /tmp 수집 없이 아래 POT_PACK 에 압축 내장(542개 고유 확률표 · 9,282 조합)
   *   · 등급 업: Bernoulli + 천장(보장) · 미라클 타임 ×2 · 상위% ⇄ 회 양방향
   *   · 옵션 띄우기: 3줄 조합 전수 열거(약 1만 조합) · 합산(AND 최대 3조건) / 개별 3줄(OR 세트)
   *   · 감정비용: 잠재능력 재설정·에디셔널 잠재능력 재설정만 메소 표시
   * ═══════════════════════════════════════════════════════════════════ */
  var POT_PACK = {"codes":["DEX","DEX%","DEX9","HP","HP%","INT","INT%","INT9","LUK","LUK%","LUK9","STR","STR%","STR9","공","공%","뎀%","드롭","마","마%","메획","방무","보공","올%","올F","쿨감","크뎀","크확"],"U":"22|11.1.3,18.1.2,14.1.2,3.5.3,8.1.3,5.1.3,0.1.3|3|0;22|11.1.3,18.1.2,14.1.2,3.10.3,8.1.3,5.1.3,0.1.3|3|0;22|11.2.3,18.2.2,14.2.2,3.15.3,8.2.3,5.2.3,0.2.3|3|0;22|11.2.3,18.2.2,14.2.2,3.20.3,8.2.3,5.2.3,0.2.3|3|0;22|11.3.3,18.3.2,14.3.2,3.25.3,8.3.3,5.3.3,0.3.3|3|0;22|11.4.3,18.3.2,14.3.2,3.30.3,8.4.3,5.4.3,0.4.3|3|0;22|11.4.3,18.4.2,14.4.2,3.35.3,8.4.3,5.4.3,0.4.3|3|0;22|11.5.3,18.4.2,14.4.2,3.40.3,8.5.3,5.5.3,0.5.3|3|0;22|11.5.3,18.5.2,14.5.2,3.45.3,8.5.3,5.5.3,0.5.3|3|0;22|11.6.3,18.6.2,14.6.2,3.50.3,8.6.3,5.6.3,0.6.3|3|0;22|11.6.3,18.6.2,14.6.2,3.55.3,8.6.3,5.6.3,0.6.3|3|0;22|11.6.3,18.6.2,14.6.2,3.60.3,8.6.3,5.6.3,0.6.3|3|0;22|11.6.3,0.6.3,5.6.3,8.6.3,3.60.3,14.6.2,18.6.2|3|0;1||1|0;7|11.1.1,3.5.1,8.1.1,5.1.1,0.1.1|2|0;7|11.1.1,3.10.1,8.1.1,5.1.1,0.1.1|2|0;7|11.2.1,3.15.1,8.2.1,5.2.1,0.2.1|2|0;7|11.2.1,3.20.1,8.2.1,5.2.1,0.2.1|2|0;7|11.3.1,3.25.1,8.3.1,5.3.1,0.3.1|2|0;7|11.4.1,3.30.1,8.4.1,5.4.1,0.4.1|2|0;7|11.4.1,3.35.1,8.4.1,5.4.1,0.4.1|2|0;7|11.5.1,3.40.1,8.5.1,5.5.1,0.5.1|2|0;7|11.5.1,3.45.1,8.5.1,5.5.1,0.5.1|2|0;7|11.6.1,3.50.1,8.6.1,5.6.1,0.6.1|2|0;7|11.6.1,3.55.1,8.6.1,5.6.1,0.6.1|2|0;7|11.6.1,3.60.1,8.6.1,5.6.1,0.6.1|2|0;25|11.1.3,3.5.3,8.1.3,5.1.3,0.1.3|10|0;25|11.1.3,3.10.3,8.1.3,5.1.3,0.1.3|10|0;25|11.2.3,3.15.3,8.2.3,5.2.3,0.2.3|10|0;25|11.2.3,3.20.3,8.2.3,5.2.3,0.2.3|10|0;25|11.3.3,3.25.3,8.3.3,5.3.3,0.3.3|10|0;25|11.4.3,3.30.3,8.4.3,5.4.3,0.4.3|10|0;25|11.4.3,3.35.3,8.4.3,5.4.3,0.4.3|10|0;25|11.5.3,3.40.3,8.5.3,5.5.3,0.5.3|10|0;25|11.5.3,3.45.3,8.5.3,5.5.3,0.5.3|10|0;25|11.6.3,3.50.3,8.6.3,5.6.3,0.6.3|10|0;25|11.6.3,3.55.3,8.6.3,5.6.3,0.6.3|10|0;25|11.6.3,3.60.3,8.6.3,5.6.3,0.6.3|10|0;7|11.6.1,0.6.1,5.6.1,8.6.1,3.60.1|2|0;42|11.2.3,24.1.2,16.1.1,27.4.1,19.1.1,15.1.1,9.1.3,6.1.3,1.1.3,12.1.3,18.2.2,14.2.2,3.10.3,8.2.3,5.2.3,0.2.3|5|0;48|11.2.3,24.1.2,16.1.1,27.4.1,19.1.1,15.1.1,9.1.3,6.1.3,1.1.3,12.1.3,18.2.2,14.2.2,3.10.3,8.2.3,5.2.3,0.2.3|11|0;48|11.2.3,24.1.2,16.1.1,27.4.1,19.1.1,15.1.1,9.1.3,6.1.3,1.1.3,12.1.3,18.2.2,14.2.2,3.20.3,8.2.3,5.2.3,0.2.3|11|0;48|11.4.3,24.2.2,16.1.1,27.4.1,19.1.1,15.1.1,9.1.3,6.1.3,1.1.3,12.1.3,18.4.2,14.4.2,3.30.3,8.4.3,5.4.3,0.4.3|11|0;49|11.4.3,21.15.1,24.2.2,16.1.1,27.4.1,19.1.1,15.1.1,9.1.3,6.1.3,1.1.3,12.1.3,18.4.2,14.4.2,3.30.3,8.4.3,5.4.3,0.4.3|11|0;49|11.4.3,21.15.1,24.2.2,16.2.1,27.4.1,19.2.1,15.2.1,9.2.3,6.2.3,1.2.3,12.2.3,18.4.2,14.4.2,3.40.3,8.4.3,5.4.3,0.4.3|11|0;49|11.6.3,21.15.1,24.3.2,16.2.1,27.4.1,19.2.1,15.2.1,9.2.3,6.2.3,1.2.3,12.2.3,18.6.2,14.6.2,3.50.3,8.6.3,5.6.3,0.6.3|11|0;49|11.8.3,21.15.1,24.3.2,16.2.1,27.4.1,19.2.1,15.2.1,9.2.3,6.2.3,1.2.3,12.2.3,18.6.2,14.6.2,3.60.3,8.8.3,5.8.3,0.8.3|11|0;49|11.8.3,21.15.1,24.4.2,16.2.1,27.4.1,19.2.1,15.2.1,9.2.3,6.2.3,1.2.3,12.2.3,18.8.2,14.8.2,3.70.3,8.8.3,5.8.3,0.8.3|11|0;49|11.10.3,21.15.1,24.4.2,16.3.1,27.4.1,19.3.1,15.3.1,9.3.3,6.3.3,1.3.3,12.3.3,18.8.2,14.8.2,3.80.3,8.10.3,5.10.3,0.10.3|11|0;49|11.10.3,21.15.1,24.5.2,16.3.1,27.4.1,19.3.1,15.3.1,9.3.3,6.3.3,1.3.3,12.3.3,18.10.2,14.10.2,3.90.3,8.10.3,5.10.3,0.10.3|11|0;49|11.12.3,21.15.1,24.5.2,16.3.1,27.4.1,19.3.1,15.3.1,9.3.3,6.3.3,1.3.3,12.3.3,18.12.2,14.12.2,3.100.3,8.12.3,5.12.3,0.12.3|11|0;49|11.12.3,21.15.1,24.5.2,16.3.1,27.4.1,19.3.1,15.3.1,9.3.3,6.3.3,1.3.3,12.3.3,18.12.2,14.12.2,3.110.3,8.12.3,5.12.3,0.12.3|11|0;49|11.12.3,21.15.1,24.5.2,16.3.1,27.4.1,19.3.1,15.3.1,9.3.3,6.3.3,1.3.3,12.3.3,18.12.2,14.12.2,3.120.3,8.12.3,5.12.3,0.12.3|11|0;49|11.13.3,0.13.3,5.13.3,8.13.3,3.125.3,14.13.2,18.13.2,12.4.3,1.4.3,6.4.3,9.4.3,15.4.1,19.4.1,27.5.1,16.4.1,24.6.2,21.20.1|11|0;40|11.2.3,24.1.2,4.1.2,9.1.3,6.1.3,1.1.3,12.1.3,3.10.3,8.2.3,5.2.3,0.2.3|9|0;40|11.2.3,24.1.2,4.1.2,9.1.3,6.1.3,1.1.3,12.1.3,3.20.3,8.2.3,5.2.3,0.2.3|9|0;40|11.4.3,24.2.2,4.1.2,9.1.3,6.1.3,1.1.3,12.1.3,3.30.3,8.4.3,5.4.3,0.4.3|9|0;40|11.4.3,24.2.2,4.2.2,9.2.3,6.2.3,1.2.3,12.2.3,3.40.3,8.4.3,5.4.3,0.4.3|9|0;40|11.6.3,24.3.2,4.2.2,9.2.3,6.2.3,1.2.3,12.2.3,3.50.3,8.6.3,5.6.3,0.6.3|9|0;40|11.8.3,24.3.2,4.2.2,9.2.3,6.2.3,1.2.3,12.2.3,3.60.3,8.8.3,5.8.3,0.8.3|9|0;40|11.8.3,24.4.2,4.2.2,9.2.3,6.2.3,1.2.3,12.2.3,3.70.3,8.8.3,5.8.3,0.8.3|9|0;40|11.10.3,24.4.2,4.3.2,9.3.3,6.3.3,1.3.3,12.3.3,3.80.3,8.10.3,5.10.3,0.10.3|9|0;40|11.10.3,24.5.2,4.3.2,9.3.3,6.3.3,1.3.3,12.3.3,3.90.3,8.10.3,5.10.3,0.10.3|9|0;40|11.12.3,24.5.2,4.3.2,9.3.3,6.3.3,1.3.3,12.3.3,3.100.3,8.12.3,5.12.3,0.12.3|9|0;40|11.12.3,24.5.2,4.3.2,9.3.3,6.3.3,1.3.3,12.3.3,3.110.3,8.12.3,5.12.3,0.12.3|9|0;40|11.12.3,24.5.2,4.3.2,9.3.3,6.3.3,1.3.3,12.3.3,3.120.3,8.12.3,5.12.3,0.12.3|9|0;40|11.13.3,24.6.2,4.4.2,9.4.3,6.4.3,1.4.3,12.4.3,3.125.3,8.13.3,5.13.3,0.13.3|9|0;44|11.2.3,24.1.2,4.1.2,9.1.3,6.1.3,1.1.3,12.1.3,3.10.3,8.2.3,5.2.3,0.2.3|13|0;44|11.2.3,24.1.2,4.1.2,9.1.3,6.1.3,1.1.3,12.1.3,3.20.3,8.2.3,5.2.3,0.2.3|13|0;44|11.4.3,24.2.2,4.1.2,9.1.3,6.1.3,1.1.3,12.1.3,3.30.3,8.4.3,5.4.3,0.4.3|13|0;44|11.4.3,24.2.2,4.2.2,9.2.3,6.2.3,1.2.3,12.2.3,3.40.3,8.4.3,5.4.3,0.4.3|13|0;44|11.6.3,24.3.2,4.2.2,9.2.3,6.2.3,1.2.3,12.2.3,3.50.3,8.6.3,5.6.3,0.6.3|13|0;44|11.8.3,24.3.2,4.2.2,9.2.3,6.2.3,1.2.3,12.2.3,3.60.3,8.8.3,5.8.3,0.8.3|13|0;44|11.8.3,24.4.2,4.2.2,9.2.3,6.2.3,1.2.3,12.2.3,3.70.3,8.8.3,5.8.3,0.8.3|13|0;44|11.10.3,24.4.2,4.3.2,9.3.3,6.3.3,1.3.3,12.3.3,3.80.3,8.10.3,5.10.3,0.10.3|13|0;44|11.10.3,24.5.2,4.3.2,9.3.3,6.3.3,1.3.3,12.3.3,3.90.3,8.10.3,5.10.3,0.10.3|13|0;44|11.12.3,24.5.2,4.3.2,9.3.3,6.3.3,1.3.3,12.3.3,3.100.3,8.12.3,5.12.3,0.12.3|13|0;44|11.12.3,24.5.2,4.3.2,9.3.3,6.3.3,1.3.3,12.3.3,3.110.3,8.12.3,5.12.3,0.12.3|13|0;44|11.12.3,24.5.2,4.3.2,9.3.3,6.3.3,1.3.3,12.3.3,3.120.3,8.12.3,5.12.3,0.12.3|13|0;44|11.13.3,24.6.2,4.4.2,9.4.3,6.4.3,1.4.3,12.4.3,3.125.3,8.13.3,5.13.3,0.13.3|13|0;40|11.13.3,0.13.3,5.13.3,8.13.3,3.125.3,12.4.3,1.4.3,6.4.3,9.4.3,4.4.2,24.6.2|9|0;44|12.2.5,23.1.2,16.2.2,27.8.2,19.2.2,15.2.2,4.2.5,9.2.5,6.2.5,1.2.5|9|0;44|12.4.5,23.2.2,16.4.2,27.8.2,19.4.2,15.4.2,4.4.5,9.4.5,6.4.5,1.4.5|9|0;46|12.4.5,21.15.2,23.2.2,16.4.2,27.8.2,19.4.2,15.4.2,4.4.5,9.4.5,6.4.5,1.4.5|9|0;46|12.6.5,21.15.2,23.3.2,16.6.2,27.8.2,19.6.2,15.6.2,4.6.5,9.6.5,6.6.5,1.6.5|9|0;46|12.7.5,1.7.5,6.7.5,9.7.5,4.7.5,15.7.2,19.7.2,27.9.2,16.7.2,23.4.2,21.20.2|9|0;35|12.2.5,23.1.2,4.2.5,9.2.5,6.2.5,1.2.5|8|0;35|12.4.5,23.2.2,4.4.5,9.4.5,6.4.5,1.4.5|8|0;35|12.6.5,23.3.2,4.6.5,9.6.5,6.6.5,1.6.5|8|0;35|12.7.5,23.4.2,4.7.5,9.7.5,6.7.5,1.7.5|8|0;38|12.2.5,23.1.2,4.2.5,9.2.5,6.2.5,1.2.5|11|3;38|12.4.5,23.2.2,4.4.5,9.4.5,6.4.5,1.4.5|11|3;38|12.6.5,23.3.2,4.6.5,9.6.5,6.6.5,1.6.5|11|3;38|12.7.5,23.4.2,4.7.5,9.7.5,6.7.5,1.7.5|11|3;41|12.2.5,23.1.2,4.2.5,9.2.5,6.2.5,1.2.5|14|0;41|12.4.5,23.2.2,4.4.5,9.4.5,6.4.5,1.4.5|14|0;41|12.6.5,23.3.2,4.6.5,9.6.5,6.6.5,1.6.5|14|0;41|12.7.5,23.4.2,4.7.5,9.7.5,6.7.5,1.7.5|14|0;35|12.7.5,1.7.5,6.7.5,9.7.5,4.7.5,23.4.2|8|0;37|12.3.5,23.2.4,16.3.3,27.3.4,19.3.3,15.3.3,9.3.5,6.3.5,1.3.5|0|0;37|12.6.5,23.4.4,16.6.3,27.6.4,19.6.3,15.6.3,9.6.5,6.6.5,1.6.5|0|0;40|12.6.5,21.30.3,23.4.4,16.6.3,27.6.4,19.6.3,15.6.3,9.6.5,6.6.5,1.6.5|0|0;40|12.9.5,21.30.3,23.6.4,16.9.3,27.9.4,19.9.3,15.9.3,9.9.5,6.9.5,1.9.5|0|0;43|12.9.5,22.30.3,21.30.3,23.6.4,16.9.3,27.9.4,19.9.3,15.9.3,9.9.5,6.9.5,1.9.5|0|0;43|12.10.5,1.10.5,6.10.5,9.10.5,15.10.3,19.10.3,27.10.4,16.10.3,23.7.4,21.35.3,22.35.3|0|0;41|12.3.5,23.2.4,16.3.3,27.3.4,19.3.3,15.3.3,9.3.5,6.3.5,1.3.5|4|0;41|12.6.5,23.4.4,16.6.3,27.6.4,19.6.3,15.6.3,9.6.5,6.6.5,1.6.5|4|0;45|12.6.5,23.4.4,16.6.3,27.6.4,19.6.3,15.6.3,9.6.5,6.6.5,1.6.5|8|0;48|12.6.5,21.30.3,23.4.4,16.6.3,27.6.4,19.6.3,15.6.3,9.6.5,6.6.5,1.6.5|8|0;48|12.9.5,21.30.3,23.6.4,16.9.3,27.9.4,19.9.3,15.9.3,9.9.5,6.9.5,1.9.5|8|0;51|12.9.5,22.30.3,21.30.3,23.6.4,16.9.3,27.9.4,19.9.3,15.9.3,9.9.5,6.9.5,1.9.5|8|0;40|12.3.5,23.2.4,4.3.6,9.3.5,6.3.5,1.3.5|10|0;44|12.3.5,23.2.4,4.3.6,9.3.5,6.3.5,1.3.5|14|0;44|12.6.5,23.4.4,4.6.6,9.6.5,6.6.5,1.6.5|14|0;48|12.6.5,23.4.4,4.6.6,9.6.5,6.6.5,1.6.5|18|0;52|12.6.5,23.4.4,4.6.6,9.6.5,6.6.5,1.6.5|22|4;52|12.9.5,23.6.4,4.9.6,9.9.5,6.9.5,1.9.5|22|4;52|12.10.5,23.7.4,4.10.6,9.10.5,6.10.5,1.10.5|22|4;54|12.3.5,23.2.4,4.3.6,9.3.5,6.3.5,1.3.5|24|4;58|12.3.5,23.2.4,4.3.6,9.3.5,6.3.5,1.3.5|28|4;58|12.6.5,23.4.4,4.6.6,9.6.5,6.6.5,1.6.5|28|4;62|12.6.5,23.4.4,4.6.6,9.6.5,6.6.5,1.6.5|32|4;62|12.9.5,23.6.4,4.9.6,9.9.5,6.9.5,1.9.5|32|4;62|12.10.5,23.7.4,4.10.6,9.10.5,6.10.5,1.10.5|32|4;48|12.3.5,8.32.1,5.32.1,0.32.1,11.32.1,23.2.4,4.3.6,9.3.5,6.3.5,1.3.5|14|0;48|12.6.5,8.32.1,5.32.1,0.32.1,11.32.1,23.4.4,4.6.6,9.6.5,6.6.5,1.6.5|14|0;52|12.6.5,8.32.1,5.32.1,0.32.1,11.32.1,23.4.4,4.6.6,9.6.5,6.6.5,1.6.5|18|0;52|12.9.5,8.32.1,5.32.1,0.32.1,11.32.1,23.6.4,4.9.6,9.9.5,6.9.5,1.9.5|18|0;56|12.9.5,8.32.1,5.32.1,0.32.1,11.32.1,23.6.4,4.9.6,9.9.5,6.9.5,1.9.5|22|4;56|12.10.5,8.32.1,5.32.1,0.32.1,11.32.1,23.7.4,4.10.6,9.10.5,6.10.5,1.10.5|22|4;48|12.9.5,23.6.4,4.9.6,9.9.5,6.9.5,1.9.5|18|0;48|12.10.5,23.7.4,4.10.6,9.10.5,6.10.5,1.10.5|18|0;40|12.6.5,23.4.4,4.6.6,9.6.5,6.6.5,1.6.5|10|0;40|12.9.5,23.6.4,4.9.6,9.9.5,6.9.5,1.9.5|10|0;40|12.10.5,23.7.4,4.10.6,9.10.5,6.10.5,1.10.5|10|0;40|12.10.5,1.10.5,6.10.5,9.10.5,4.10.6,23.7.4|10|0;31|12.6.4,18.32.2,14.32.2,23.3.3,16.6.2,27.6.2,19.6.2,15.6.2,9.6.4,6.6.4,1.6.4|0|0;31|12.9.4,18.32.2,14.32.2,23.6.3,16.9.2,27.9.2,19.9.2,15.9.2,9.9.4,6.9.4,1.9.4|0|0;33|12.9.4,21.35.2,18.32.2,14.32.2,23.6.3,16.9.2,27.9.2,19.9.2,15.9.2,9.9.4,6.9.4,1.9.4|0|0;33|12.12.4,21.35.2,18.32.2,14.32.2,23.9.3,16.12.2,27.12.2,19.12.2,15.12.2,9.12.4,6.12.4,1.12.4|0|0;41|12.12.4,22.40.2,22.35.4,21.40.2,21.35.2,18.32.2,14.32.2,23.9.3,16.12.2,27.12.2,19.12.2,15.12.2,9.12.4,6.12.4,1.12.4|0|0;41|12.13.4,1.13.4,6.13.4,9.13.4,15.13.2,19.13.2,27.13.2,16.13.2,23.10.3,14.32.2,18.32.2,21.40.2,21.45.2,22.40.4,22.45.2|0|0;34|12.6.4,18.32.2,14.32.2,23.3.3,16.6.2,27.6.2,19.6.2,15.6.2,9.6.4,6.6.4,1.6.4|3|0;34|12.9.4,18.32.2,14.32.2,23.6.3,16.9.2,27.9.2,19.9.2,15.9.2,9.9.4,6.9.4,1.9.4|3|0;37|12.9.4,18.32.2,14.32.2,23.6.3,16.9.2,27.9.2,19.9.2,15.9.2,9.9.4,6.9.4,1.9.4|6|0;39|12.9.4,21.35.2,18.32.2,14.32.2,23.6.3,16.9.2,27.9.2,19.9.2,15.9.2,9.9.4,6.9.4,1.9.4|6|0;39|12.12.4,21.35.2,18.32.2,14.32.2,23.9.3,16.12.2,27.12.2,19.12.2,15.12.2,9.12.4,6.12.4,1.12.4|6|0;47|12.12.4,22.40.2,22.35.4,21.40.2,21.35.2,18.32.2,14.32.2,23.9.3,16.12.2,27.12.2,19.12.2,15.12.2,9.12.4,6.12.4,1.12.4|6|0;35|12.12.4,21.40.2,21.35.2,18.32.2,14.32.2,23.9.3,16.12.2,27.12.2,19.12.2,15.12.2,9.12.4,6.12.4,1.12.4|0|0;27|12.6.4,23.3.3,4.6.4,9.6.4,6.6.4,1.6.4|4|0;30|12.6.4,23.3.3,4.6.4,9.6.4,6.6.4,1.6.4|7|0;30|12.9.4,23.6.3,4.9.4,9.9.4,6.9.4,1.9.4|7|0;33|12.9.4,23.6.3,4.9.4,9.9.4,6.9.4,1.9.4|10|0;36|12.9.4,25.1.3,23.6.3,4.9.4,9.9.4,6.9.4,1.9.4|10|0;36|12.12.4,25.1.3,23.9.3,4.12.4,9.12.4,6.12.4,1.12.4|10|0;41|12.12.4,25.2.2,25.1.3,23.9.3,4.12.4,9.12.4,6.12.4,1.12.4|13|3;41|12.13.4,25.2.2,25.1.3,23.10.3,4.13.4,9.13.4,6.13.4,1.13.4|13|3;33|12.6.4,23.3.3,4.6.4,9.6.4,6.6.4,1.6.4|10|3;36|12.6.4,23.3.3,4.6.4,9.6.4,6.6.4,1.6.4|13|3;36|12.9.4,23.6.3,4.9.4,9.9.4,6.9.4,1.9.4|13|3;39|12.9.4,23.6.3,4.9.4,9.9.4,6.9.4,1.9.4|16|3;39|12.12.4,23.9.3,4.12.4,9.12.4,6.12.4,1.12.4|16|3;39|12.13.4,23.10.3,4.13.4,9.13.4,6.13.4,1.13.4|16|3;33|12.12.4,23.9.3,4.12.4,9.12.4,6.12.4,1.12.4|10|0;33|12.13.4,23.10.3,4.13.4,9.13.4,6.13.4,1.13.4|10|0;37|12.9.4,23.6.3,26.5.4,4.9.4,9.9.4,6.9.4,1.9.4|10|0;37|12.9.4,23.6.3,26.6.4,4.9.4,9.9.4,6.9.4,1.9.4|10|0;37|12.12.4,23.9.3,26.6.4,4.12.4,9.12.4,6.12.4,1.12.4|10|0;37|12.12.4,23.9.3,26.8.4,4.12.4,9.12.4,6.12.4,1.12.4|10|0;40|12.12.4,23.9.3,26.8.4,4.12.4,9.12.4,6.12.4,1.12.4|13|3;40|12.13.4,23.10.3,26.8.4,4.13.4,9.13.4,6.13.4,1.13.4|13|3;36|12.12.4,23.9.3,4.12.4,9.12.4,6.12.4,1.12.4|13|3;36|12.13.4,23.10.3,4.13.4,9.13.4,6.13.4,1.13.4|13|3;39|12.6.4,17.10.3,20.10.3,23.3.3,4.6.4,9.6.4,6.6.4,1.6.4|10|0;39|12.9.4,17.15.3,20.15.3,23.6.3,4.9.4,9.9.4,6.9.4,1.9.4|10|0;39|12.12.4,17.20.3,20.20.3,23.9.3,4.12.4,9.12.4,6.12.4,1.12.4|10|0;39|12.13.4,17.20.3,20.20.3,23.10.3,4.13.4,9.13.4,6.13.4,1.13.4|10|0;39|12.13.4,1.13.4,6.13.4,9.13.4,4.13.4,23.10.3,20.20.3,17.20.3|10|0;27|12.12.4,23.9.3,4.12.4,9.12.4,6.12.4,1.12.4|4|0;27|11.1.2,18.1.2,14.1.2,3.5.3,8.1.2,5.1.2,0.1.2|12|0;27|11.1.2,18.1.2,14.1.2,3.10.3,8.1.2,5.1.2,0.1.2|12|0;27|11.2.2,18.2.2,14.2.2,3.15.3,8.2.2,5.2.2,0.2.2|12|0;27|11.2.2,18.2.2,14.2.2,3.20.3,8.2.2,5.2.2,0.2.2|12|0;27|11.3.2,18.3.2,14.3.2,3.25.3,8.3.2,5.3.2,0.3.2|12|0;27|11.4.2,18.3.2,14.3.2,3.30.3,8.4.2,5.4.2,0.4.2|12|0;27|11.4.2,18.4.2,14.4.2,3.35.3,8.4.2,5.4.2,0.4.2|12|0;27|11.5.2,18.4.2,14.4.2,3.40.3,8.5.2,5.5.2,0.5.2|12|0;27|11.5.2,18.5.2,14.5.2,3.45.3,8.5.2,5.5.2,0.5.2|12|0;27|11.6.2,18.6.2,14.6.2,3.50.3,8.6.2,5.6.2,0.6.2|12|0;27|11.6.2,18.6.2,14.6.2,3.55.3,8.6.2,5.6.2,0.6.2|12|0;27|11.6.2,18.6.2,14.6.2,3.60.3,8.6.2,5.6.2,0.6.2|12|0;27|11.6.2,0.6.2,5.6.2,8.6.2,3.60.3,14.6.2,18.6.2|12|0;27|11.2.2,18.1.2,14.1.2,3.15.3,8.2.2,5.2.2,0.2.2|12|0;27|11.2.2,18.1.2,14.1.2,3.20.3,8.2.2,5.2.2,0.2.2|12|0;27|11.3.2,18.1.2,14.1.2,3.25.3,8.3.2,5.3.2,0.3.2|12|0;27|11.4.2,18.2.2,14.2.2,3.30.3,8.4.2,5.4.2,0.4.2|12|0;27|11.4.2,18.2.2,14.2.2,3.35.3,8.4.2,5.4.2,0.4.2|12|0;27|11.5.2,18.2.2,14.2.2,3.40.3,8.5.2,5.5.2,0.5.2|12|0;27|11.5.2,18.2.2,14.2.2,3.45.3,8.5.2,5.5.2,0.5.2|12|0;27|11.6.2,18.2.2,14.2.2,3.50.3,8.6.2,5.6.2,0.6.2|12|0;27|11.6.2,18.3.2,14.3.2,3.55.3,8.6.2,5.6.2,0.6.2|12|0;27|11.6.2,18.3.2,14.3.2,3.60.3,8.6.2,5.6.2,0.6.2|12|0;27|11.6.2,0.6.2,5.6.2,8.6.2,3.60.3,14.3.2,18.3.2|12|0;51|3.10.3,24.1.3,16.1.1,27.1.2,19.1.1,15.1.1,9.1.2,6.1.2,1.1.2,12.1.2,4.1.2,18.2.2,14.2.2,8.2.3,5.2.3,0.2.3,11.2.3|14|0;51|3.15.3,24.2.3,16.1.1,27.1.2,19.1.1,15.1.1,9.1.2,6.1.2,1.1.2,12.1.2,4.1.2,18.4.2,14.4.2,8.4.3,5.4.3,0.4.3,11.4.3|14|0;51|3.15.3,24.2.3,16.2.1,27.2.2,19.2.1,15.2.1,9.2.2,6.2.2,1.2.2,12.2.2,4.1.2,18.4.2,14.4.2,8.4.3,5.4.3,0.4.3,11.4.3|14|0;51|3.15.3,24.3.3,16.2.1,27.2.2,19.2.1,15.2.1,9.2.2,6.2.2,1.2.2,12.2.2,4.1.2,18.6.2,14.6.2,8.6.3,5.6.3,0.6.3,11.6.3|14|0;51|3.50.3,24.3.3,16.2.1,27.2.2,19.2.1,15.2.1,9.2.2,6.2.2,1.2.2,12.2.2,4.1.2,18.6.2,14.6.2,8.8.3,5.8.3,0.8.3,11.8.3|14|0;51|3.50.3,24.4.3,16.2.1,27.2.2,19.2.1,15.2.1,9.2.2,6.2.2,1.2.2,12.2.2,4.1.2,18.8.2,14.8.2,8.8.3,5.8.3,0.8.3,11.8.3|14|0;51|3.50.3,24.4.3,16.3.1,27.3.2,19.3.1,15.3.1,9.3.2,6.3.2,1.3.2,12.3.2,4.1.2,18.8.2,14.8.2,8.10.3,5.10.3,0.10.3,11.10.3|14|0;51|3.50.3,24.5.3,16.3.1,27.3.2,19.3.1,15.3.1,9.3.2,6.3.2,1.3.2,12.3.2,4.1.2,18.10.2,14.10.2,8.10.3,5.10.3,0.10.3,11.10.3|14|0;51|3.100.3,24.5.3,16.3.1,27.3.2,19.3.1,15.3.1,9.3.2,6.3.2,1.3.2,12.3.2,4.2.2,18.12.2,14.12.2,8.12.3,5.12.3,0.12.3,11.12.3|14|0;51|3.100.3,24.5.3,16.3.1,27.4.2,19.3.1,15.3.1,9.3.2,6.3.2,1.3.2,12.3.2,4.2.2,18.12.2,14.12.2,8.12.3,5.12.3,0.12.3,11.12.3|14|0;51|3.125.3,11.13.3,0.13.3,5.13.3,8.13.3,14.13.2,18.13.2,4.3.2,12.4.2,1.4.2,6.4.2,9.4.2,15.4.1,19.4.1,27.5.2,16.4.1,24.6.3|14|0;47|11.2.3,24.1.2,4.1.2,9.1.2,6.1.2,1.1.2,12.1.2,18.1.2,14.1.2,3.10.3,8.2.3,5.2.3,0.2.3|16|0;47|11.4.3,24.1.2,4.1.2,9.1.2,6.1.2,1.1.2,12.1.2,18.2.2,14.2.2,3.15.3,8.4.3,5.4.3,0.4.3|16|0;47|11.4.3,24.1.2,4.1.2,9.1.2,6.1.2,1.1.2,12.1.2,18.4.2,14.4.2,3.15.3,8.4.3,5.4.3,0.4.3|16|0;47|11.6.3,24.2.2,4.1.2,9.1.2,6.1.2,1.1.2,12.1.2,18.4.2,14.4.2,3.50.3,8.6.3,5.6.3,0.6.3|16|0;47|11.6.3,24.2.2,4.1.2,9.1.2,6.1.2,1.1.2,12.1.2,18.6.2,14.6.2,3.50.3,8.6.3,5.6.3,0.6.3|16|0;47|11.8.3,24.2.2,4.1.2,9.1.2,6.1.2,1.1.2,12.1.2,18.6.2,14.6.2,3.50.3,8.8.3,5.8.3,0.8.3|16|0;47|11.8.3,24.2.2,4.1.2,9.1.2,6.1.2,1.1.2,12.1.2,18.8.2,14.8.2,3.50.3,8.8.3,5.8.3,0.8.3|16|0;47|11.10.3,24.3.2,4.2.2,9.2.2,6.2.2,1.2.2,12.2.2,18.10.2,14.10.2,3.100.3,8.10.3,5.10.3,0.10.3|16|0;47|11.11.3,24.4.2,4.3.2,9.3.2,6.3.2,1.3.2,12.3.2,18.11.2,14.11.2,3.125.3,8.11.3,5.11.3,0.11.3|16|0;47|11.11.3,0.11.3,5.11.3,8.11.3,3.125.3,14.11.2,18.11.2,12.3.2,1.3.2,6.3.2,9.3.2,4.3.2,24.4.2|16|0;32|4.1.3,23.1.2,16.2.1,9.2.3,6.2.3,1.2.3,12.2.3,27.2.1,19.2.2,15.2.2|9|0;32|4.2.3,23.1.2,16.2.1,9.2.3,6.2.3,1.2.3,12.2.3,27.2.1,19.2.2,15.2.2|9|0;32|4.2.3,23.2.2,16.4.1,9.4.3,6.4.3,1.4.3,12.4.3,27.4.1,19.4.2,15.4.2|9|0;34|4.2.3,21.3.2,23.2.2,16.4.1,9.4.3,6.4.3,1.4.3,12.4.3,27.4.1,19.4.2,15.4.2|9|0;34|4.3.3,21.3.2,23.2.2,16.4.1,9.4.3,6.4.3,1.4.3,12.4.3,27.4.1,19.4.2,15.4.2|9|0;34|4.3.3,21.3.2,23.3.2,16.6.1,9.6.3,6.6.3,1.6.3,12.6.3,27.6.1,19.6.2,15.6.2|9|0;34|4.5.3,21.3.2,23.3.2,16.6.1,9.6.3,6.6.3,1.6.3,12.6.3,27.6.1,19.6.2,15.6.2|9|0;34|4.6.3,15.7.2,19.7.2,27.7.1,12.7.3,1.7.3,6.7.3,9.7.3,16.7.1,23.4.2,21.5.2|9|0;32|16.2.1,4.1.3,23.1.2,9.2.3,6.2.3,1.2.3,12.2.3,27.2.1,19.2.2,15.2.2|9|0;50|11.4.3,23.1.2,4.1.3,9.1.2,6.1.2,1.1.2,12.1.2,18.4.2,14.4.2,3.15.3,8.4.3,5.4.3,0.4.3|18|0;50|11.4.3,23.1.2,4.1.3,9.1.2,6.1.2,1.1.2,12.1.2,18.4.2,14.4.2,3.30.3,8.4.3,5.4.3,0.4.3|18|0;50|11.6.3,23.1.2,4.2.3,9.2.2,6.2.2,1.2.2,12.2.2,18.6.2,14.6.2,3.45.3,8.6.3,5.6.3,0.6.3|18|0;50|11.6.3,23.1.2,4.2.3,9.2.2,6.2.2,1.2.2,12.2.2,18.6.2,14.6.2,3.60.3,8.6.3,5.6.3,0.6.3|18|0;50|11.8.3,23.1.2,4.2.3,9.2.2,6.2.2,1.2.2,12.2.2,18.6.2,14.6.2,3.75.3,8.8.3,5.8.3,0.8.3|18|0;50|11.10.3,23.1.2,4.3.3,9.3.2,6.3.2,1.3.2,12.3.2,18.8.2,14.8.2,3.90.3,8.10.3,5.10.3,0.10.3|18|0;50|11.10.3,23.1.2,4.3.3,9.3.2,6.3.2,1.3.2,12.3.2,18.8.2,14.8.2,3.105.3,8.10.3,5.10.3,0.10.3|18|0;50|14.8.2,11.10.3,23.1.2,4.3.3,9.3.2,6.3.2,1.3.2,12.3.2,18.8.2,3.105.3,8.10.3,5.10.3,0.10.3|18|0;50|11.12.3,23.1.2,4.3.3,9.3.2,6.3.2,1.3.2,12.3.2,18.8.2,14.8.2,3.120.3,8.12.3,5.12.3,0.12.3|18|0;50|11.12.3,23.1.2,4.3.3,9.3.2,6.3.2,1.3.2,12.3.2,18.8.2,14.8.2,3.135.3,8.12.3,5.12.3,0.12.3|18|0;50|11.14.3,23.2.2,4.5.3,9.4.2,6.4.2,1.4.2,12.4.2,18.11.2,14.11.2,3.150.3,8.14.3,5.14.3,0.14.3|18|0;50|11.14.3,23.2.2,4.5.3,9.4.2,6.4.2,1.4.2,12.4.2,18.11.2,14.11.2,3.165.3,8.14.3,5.14.3,0.14.3|18|0;50|11.14.3,23.2.2,4.5.3,9.4.2,6.4.2,1.4.2,12.4.2,18.11.2,14.11.2,3.180.3,8.14.3,5.14.3,0.14.3|18|0;50|11.15.3,23.3.2,4.6.3,9.5.2,6.5.2,1.5.2,12.5.2,18.12.2,14.12.2,3.195.3,8.15.3,5.15.3,0.15.3|18|0;50|11.15.3,0.15.3,5.15.3,8.15.3,3.195.3,14.12.2,18.12.2,12.5.2,1.5.2,6.5.2,9.5.2,4.6.3,23.3.2|18|0;33|4.2.3,23.2.2,16.3.1,9.3.3,6.3.3,1.3.3,12.3.3,27.3.2,19.3.2,15.3.2|9|0;33|4.3.3,23.2.2,16.3.1,9.3.3,6.3.3,1.3.3,12.3.3,27.3.2,19.3.2,15.3.2|9|0;41|4.3.3,10.1.2,7.1.2,2.1.2,13.1.2,23.2.2,16.3.1,9.3.3,6.3.3,1.3.3,12.3.3,27.3.2,19.3.2,15.3.2|9|0;41|4.3.3,10.1.2,7.1.2,2.1.2,13.1.2,23.4.2,16.6.1,9.6.3,6.6.3,1.6.3,12.6.3,27.6.2,19.6.2,15.6.2|9|0;43|4.3.3,22.12.1,21.4.1,10.1.2,7.1.2,2.1.2,13.1.2,23.4.2,16.6.1,9.6.3,6.6.3,1.6.3,12.6.3,27.6.2,19.6.2,15.6.2|9|0;43|4.5.3,22.12.1,21.4.1,10.1.2,7.1.2,2.1.2,13.1.2,23.4.2,16.6.1,9.6.3,6.6.3,1.6.3,12.6.3,27.6.2,19.6.2,15.6.2|9|0;43|4.5.3,22.12.1,21.4.1,10.1.2,7.1.2,2.1.2,13.1.2,23.6.2,16.9.1,9.9.3,6.9.3,1.9.3,12.9.3,27.9.2,19.9.2,15.9.2|9|0;43|4.8.3,22.12.1,21.4.1,10.1.2,7.1.2,2.1.2,13.1.2,23.6.2,16.9.1,9.9.3,6.9.3,1.9.3,12.9.3,27.9.2,19.9.2,15.9.2|9|0;43|4.9.3,15.10.2,19.10.2,27.10.2,12.10.3,1.10.3,6.10.3,9.10.3,16.10.1,23.7.2,13.1.2,2.1.2,7.1.2,10.1.2,21.6.1,22.14.1|9|0;42|4.5.3,21.4.1,10.1.2,7.1.2,2.1.2,13.1.2,23.4.2,16.6.1,9.6.3,6.6.3,1.6.3,12.6.3,27.6.2,19.6.2,15.6.2|9|0;42|4.8.3,21.4.1,10.1.2,7.1.2,2.1.2,13.1.2,23.6.2,16.9.1,9.9.3,6.9.3,1.9.3,12.9.3,27.9.2,19.9.2,15.9.2|9|0;41|11.6.3,23.1.2,4.2.3,9.2.2,6.2.2,1.2.2,12.2.2,18.6.2,14.6.2,3.20.3,8.6.3,5.6.3,0.6.3|9|0;41|11.6.3,23.1.2,4.2.3,9.2.2,6.2.2,1.2.2,12.2.2,18.6.2,14.6.2,3.40.3,8.6.3,5.6.3,0.6.3|9|0;41|11.8.3,23.2.2,4.3.3,9.3.2,6.3.2,1.3.2,12.3.2,18.8.2,14.8.2,3.60.3,8.8.3,5.8.3,0.8.3|9|0;49|11.8.3,10.1.2,7.1.2,2.1.2,13.1.2,23.2.2,4.3.3,9.3.2,6.3.2,1.3.2,12.3.2,18.8.2,14.8.2,3.60.3,8.8.3,5.8.3,0.8.3|9|0;49|11.8.3,10.1.2,7.1.2,2.1.2,13.1.2,23.2.2,4.3.3,9.3.2,6.3.2,1.3.2,12.3.2,18.8.2,14.8.2,3.80.3,8.8.3,5.8.3,0.8.3|9|0;49|11.10.3,10.1.2,7.1.2,2.1.2,13.1.2,23.2.2,4.3.3,9.3.2,6.3.2,1.3.2,12.3.2,18.8.2,14.8.2,3.100.3,8.10.3,5.10.3,0.10.3|9|0;49|11.12.3,10.1.2,7.1.2,2.1.2,13.1.2,23.3.2,4.5.3,9.4.2,6.4.2,1.4.2,12.4.2,18.10.2,14.10.2,3.120.3,8.12.3,5.12.3,0.12.3|9|0;49|11.12.3,10.1.2,7.1.2,2.1.2,13.1.2,23.3.2,4.5.3,9.4.2,6.4.2,1.4.2,12.4.2,18.10.2,14.10.2,3.140.3,8.12.3,5.12.3,0.12.3|9|0;49|11.14.3,10.1.2,7.1.2,2.1.2,13.1.2,23.3.2,4.5.3,9.4.2,6.4.2,1.4.2,12.4.2,18.10.2,14.10.2,3.160.3,8.14.3,5.14.3,0.14.3|9|0;49|11.14.3,10.1.2,7.1.2,2.1.2,13.1.2,23.3.2,4.5.3,9.4.2,6.4.2,1.4.2,12.4.2,18.10.2,14.10.2,3.180.3,8.14.3,5.14.3,0.14.3|9|0;49|11.18.3,10.1.2,7.1.2,2.1.2,13.1.2,23.5.2,4.8.3,9.6.2,6.6.2,1.6.2,12.6.2,18.14.2,14.14.2,3.300.3,8.18.3,5.18.3,0.18.3|9|0;49|11.19.3,10.1.2,7.1.2,2.1.2,13.1.2,23.6.2,4.9.3,9.7.2,6.7.2,1.7.2,12.7.2,18.15.2,14.15.2,3.315.3,8.19.3,5.19.3,0.19.3|9|0;49|11.19.3,0.19.3,5.19.3,8.19.3,3.315.3,14.15.2,18.15.2,12.7.2,1.7.2,6.7.2,9.7.2,4.9.3,23.6.2,13.1.2,2.1.2,7.1.2,10.1.2|9|0;27|4.3.3,23.3.2,16.6.1,9.6.3,6.6.3,1.6.3,12.6.3,27.6.2,19.6.2,15.6.2|3|0;27|4.5.3,23.3.2,16.6.1,9.6.3,6.6.3,1.6.3,12.6.3,27.6.2,19.6.2,15.6.2|3|0;37|4.5.3,18.32.1,14.32.1,10.2.2,7.2.2,2.2.2,13.2.2,23.3.2,16.6.1,9.6.3,6.6.3,1.6.3,12.6.3,27.6.2,19.6.2,15.6.2|3|0;37|4.5.3,18.32.1,14.32.1,10.2.2,7.2.2,2.2.2,13.2.2,23.6.2,16.9.1,9.9.3,6.9.3,1.9.3,12.9.3,27.9.2,19.9.2,15.9.2|3|0;39|4.5.3,22.18.1,21.5.1,18.32.1,14.32.1,10.2.2,7.2.2,2.2.2,13.2.2,23.6.2,16.9.1,9.9.3,6.9.3,1.9.3,12.9.3,27.9.2,19.9.2,15.9.2|3|0;39|4.7.3,22.18.1,21.5.1,18.32.1,14.32.1,10.2.2,7.2.2,2.2.2,13.2.2,23.6.2,16.9.1,9.9.3,6.9.3,1.9.3,12.9.3,27.9.2,19.9.2,15.9.2|3|0;39|4.7.3,22.18.1,21.5.1,18.32.1,14.32.1,10.2.2,7.2.2,2.2.2,13.2.2,23.9.2,16.12.1,9.12.3,6.12.3,1.12.3,12.12.3,27.12.2,19.12.2,15.12.2|3|0;39|4.11.3,22.18.1,21.5.1,18.32.1,14.32.1,10.2.2,7.2.2,2.2.2,13.2.2,23.9.2,16.12.1,9.12.3,6.12.3,1.12.3,12.12.3,27.12.2,19.12.2,15.12.2|3|0;39|4.12.3,15.13.2,19.13.2,27.13.2,12.13.3,1.13.3,6.13.3,9.13.3,16.13.1,23.10.2,13.2.2,2.2.2,7.2.2,10.2.2,14.32.1,18.32.1,21.7.1,22.20.1|3|0;29|4.3.3,23.3.2,16.6.1,9.6.3,6.6.3,1.6.3,12.6.3,26.1.2,27.6.2,19.6.2,15.6.2|3|0;39|4.5.3,18.32.1,14.32.1,10.2.2,7.2.2,2.2.2,13.2.2,23.3.2,16.6.1,9.6.3,6.6.3,1.6.3,12.6.3,26.1.2,27.6.2,19.6.2,15.6.2|3|0;39|4.5.3,18.32.1,14.32.1,10.2.2,7.2.2,2.2.2,13.2.2,23.6.2,16.9.1,9.9.3,6.9.3,1.9.3,12.9.3,26.1.2,27.9.2,19.9.2,15.9.2|3|0;41|4.5.3,22.18.1,21.5.1,18.32.1,14.32.1,10.2.2,7.2.2,2.2.2,13.2.2,23.6.2,16.9.1,9.9.3,6.9.3,1.9.3,12.9.3,26.1.2,27.9.2,19.9.2,15.9.2|3|0;41|4.7.3,22.18.1,21.5.1,18.32.1,14.32.1,10.2.2,7.2.2,2.2.2,13.2.2,23.6.2,16.9.1,9.9.3,6.9.3,1.9.3,12.9.3,26.1.2,27.9.2,19.9.2,15.9.2|3|0;41|4.7.3,22.18.1,21.5.1,18.32.1,14.32.1,10.2.2,7.2.2,2.2.2,13.2.2,23.9.2,16.12.1,9.12.3,6.12.3,1.12.3,12.12.3,26.1.2,27.12.2,19.12.2,15.12.2|3|0;41|4.11.3,22.18.1,21.5.1,18.32.1,14.32.1,10.2.2,7.2.2,2.2.2,13.2.2,23.9.2,16.12.1,9.12.3,6.12.3,1.12.3,12.12.3,26.1.2,27.12.2,19.12.2,15.12.2|3|0;38|4.7.3,21.5.1,18.32.1,14.32.1,10.2.2,7.2.2,2.2.2,13.2.2,23.6.2,16.9.1,9.9.3,6.9.3,1.9.3,12.9.3,27.9.2,19.9.2,15.9.2|3|0;38|4.11.3,21.5.1,18.32.1,14.32.1,10.2.2,7.2.2,2.2.2,13.2.2,23.9.2,16.12.1,9.12.3,6.12.3,1.12.3,12.12.3,27.12.2,19.12.2,15.12.2|3|0;49|11.8.3,17.2.3,20.2.3,23.2.2,26.1.2,4.3.3,9.3.2,6.3.2,1.3.2,12.3.2,18.8.2,14.8.2,3.25.3,8.8.3,5.8.3,0.8.3|9|0;49|11.8.3,17.2.3,20.2.3,23.2.2,26.1.2,4.3.3,9.3.2,6.3.2,1.3.2,12.3.2,18.8.2,14.8.2,3.50.3,8.8.3,5.8.3,0.8.3|9|0;49|11.10.3,17.3.3,20.3.3,23.3.2,26.1.2,4.5.3,9.4.2,6.4.2,1.4.2,12.4.2,18.10.2,14.10.2,3.75.3,8.10.3,5.10.3,0.10.3|9|0;57|11.10.3,17.3.3,20.3.3,10.2.2,7.2.2,2.2.2,13.2.2,23.3.2,26.1.2,4.5.3,9.4.2,6.4.2,1.4.2,12.4.2,18.10.2,14.10.2,3.75.3,8.10.3,5.10.3,0.10.3|9|0;57|11.10.3,17.3.3,20.3.3,10.2.2,7.2.2,2.2.2,13.2.2,23.3.2,26.1.2,4.5.3,9.4.2,6.4.2,1.4.2,12.4.2,18.10.2,14.10.2,3.100.3,8.10.3,5.10.3,0.10.3|9|0;57|11.12.3,17.3.3,20.3.3,10.2.2,7.2.2,2.2.2,13.2.2,23.3.2,26.1.2,4.5.3,9.4.2,6.4.2,1.4.2,12.4.2,18.10.2,14.10.2,3.125.3,8.12.3,5.12.3,0.12.3|9|0;57|11.14.3,17.4.3,20.4.3,10.2.2,7.2.2,2.2.2,13.2.2,23.4.2,26.1.2,4.7.3,9.5.2,6.5.2,1.5.2,12.5.2,18.12.2,14.12.2,3.150.3,8.14.3,5.14.3,0.14.3|9|0;57|11.14.3,17.4.3,20.4.3,10.2.2,7.2.2,2.2.2,13.2.2,23.4.2,26.1.2,4.7.3,9.5.2,6.5.2,1.5.2,12.5.2,18.12.2,14.12.2,3.175.3,8.14.3,5.14.3,0.14.3|9|0;57|11.16.3,17.4.3,20.4.3,10.2.2,7.2.2,2.2.2,13.2.2,23.4.2,26.1.2,4.7.3,9.5.2,6.5.2,1.5.2,12.5.2,18.12.2,14.12.2,3.200.3,8.16.3,5.16.3,0.16.3|9|0;57|11.16.3,17.4.3,20.4.3,10.2.2,7.2.2,2.2.2,13.2.2,23.4.2,26.1.2,4.7.3,9.5.2,6.5.2,1.5.2,12.5.2,18.12.2,14.12.2,3.225.3,8.16.3,5.16.3,0.16.3|9|0;57|11.20.3,17.5.3,20.5.3,10.2.2,7.2.2,2.2.2,13.2.2,23.6.2,26.1.2,4.11.3,9.8.2,6.8.2,1.8.2,12.8.2,18.16.2,14.16.2,3.360.3,8.20.3,5.20.3,0.20.3|9|0;60|11.20.3,17.5.3,20.5.3,25.1.3,10.2.2,7.2.2,2.2.2,13.2.2,23.6.2,26.1.2,4.11.3,9.8.2,6.8.2,1.8.2,12.8.2,18.16.2,14.16.2,3.360.3,8.20.3,5.20.3,0.20.3|9|0;60|11.21.3,17.5.3,20.5.3,25.1.3,10.2.2,7.2.2,2.2.2,13.2.2,23.7.2,26.1.2,4.12.3,9.9.2,6.9.2,1.9.2,12.9.2,18.17.2,14.17.2,3.375.3,8.21.3,5.21.3,0.21.3|9|0;57|11.21.3,17.5.3,20.5.3,10.2.2,7.2.2,2.2.2,13.2.2,23.7.2,26.1.2,4.12.3,9.9.2,6.9.2,1.9.2,12.9.2,18.17.2,14.17.2,3.375.3,8.21.3,5.21.3,0.21.3|9|0;51|11.8.3,17.2.3,20.2.3,23.2.2,26.1.2,26.1.2,4.3.3,9.3.2,6.3.2,1.3.2,12.3.2,18.8.2,14.8.2,3.25.3,8.8.3,5.8.3,0.8.3|9|0;51|11.8.3,17.2.3,20.2.3,23.2.2,26.1.2,26.1.2,4.3.3,9.3.2,6.3.2,1.3.2,12.3.2,18.8.2,14.8.2,3.50.3,8.8.3,5.8.3,0.8.3|9|0;51|11.10.3,17.3.3,20.3.3,23.3.2,26.1.2,26.2.2,4.5.3,9.4.2,6.4.2,1.4.2,12.4.2,18.10.2,14.10.2,3.75.3,8.10.3,5.10.3,0.10.3|9|0;59|11.10.3,17.3.3,20.3.3,10.2.2,7.2.2,2.2.2,13.2.2,23.3.2,26.1.2,26.2.2,4.5.3,9.4.2,6.4.2,1.4.2,12.4.2,18.10.2,14.10.2,3.75.3,8.10.3,5.10.3,0.10.3|9|0;59|11.10.3,17.3.3,20.3.3,10.2.2,7.2.2,2.2.2,13.2.2,23.3.2,26.1.2,26.2.2,4.5.3,9.4.2,6.4.2,1.4.2,12.4.2,18.10.2,14.10.2,3.100.3,8.10.3,5.10.3,0.10.3|9|0;59|11.12.3,17.3.3,20.3.3,10.2.2,7.2.2,2.2.2,13.2.2,23.3.2,26.1.2,26.2.2,4.5.3,9.4.2,6.4.2,1.4.2,12.4.2,18.10.2,14.10.2,3.125.3,8.12.3,5.12.3,0.12.3|9|0;59|11.14.3,17.4.3,20.4.3,10.2.2,7.2.2,2.2.2,13.2.2,23.4.2,26.1.2,26.2.2,4.7.3,9.5.2,6.5.2,1.5.2,12.5.2,18.12.2,14.12.2,3.150.3,8.14.3,5.14.3,0.14.3|9|0;59|11.14.3,17.4.3,20.4.3,10.2.2,7.2.2,2.2.2,13.2.2,23.4.2,26.1.2,26.2.2,4.7.3,9.5.2,6.5.2,1.5.2,12.5.2,18.12.2,14.12.2,3.175.3,8.14.3,5.14.3,0.14.3|9|0;59|11.16.3,17.4.3,20.4.3,10.2.2,7.2.2,2.2.2,13.2.2,23.4.2,26.1.2,26.2.2,4.7.3,9.5.2,6.5.2,1.5.2,12.5.2,18.12.2,14.12.2,3.200.3,8.16.3,5.16.3,0.16.3|9|0;59|11.16.3,17.4.3,20.4.3,10.2.2,7.2.2,2.2.2,13.2.2,23.4.2,26.1.2,26.2.2,4.7.3,9.5.2,6.5.2,1.5.2,12.5.2,18.12.2,14.12.2,3.225.3,8.16.3,5.16.3,0.16.3|9|0;59|11.20.3,17.5.3,20.5.3,10.2.2,7.2.2,2.2.2,13.2.2,23.6.2,26.1.2,26.3.2,4.11.3,9.8.2,6.8.2,1.8.2,12.8.2,18.16.2,14.16.2,3.360.3,8.20.3,5.20.3,0.20.3|9|0;59|11.21.3,17.5.3,20.5.3,10.2.2,7.2.2,2.2.2,13.2.2,23.7.2,26.1.2,26.3.2,4.12.3,9.9.2,6.9.2,1.9.2,12.9.2,18.17.2,14.17.2,3.375.3,8.21.3,5.21.3,0.21.3|9|0;50|11.8.3,17.2.3,20.2.3,23.2.2,4.3.3,9.3.2,6.3.2,1.3.2,12.3.2,18.8.2,14.8.2,3.25.3,8.8.3,5.8.3,0.8.3|12|0;50|11.8.3,17.2.3,20.2.3,23.2.2,4.3.3,9.3.2,6.3.2,1.3.2,12.3.2,18.8.2,14.8.2,3.50.3,8.8.3,5.8.3,0.8.3|12|0;50|11.10.3,17.3.3,20.3.3,23.3.2,4.5.3,9.4.2,6.4.2,1.4.2,12.4.2,18.10.2,14.10.2,3.75.3,8.10.3,5.10.3,0.10.3|12|0;58|11.10.3,17.3.3,20.3.3,10.2.2,7.2.2,2.2.2,13.2.2,23.3.2,4.5.3,9.4.2,6.4.2,1.4.2,12.4.2,18.10.2,14.10.2,3.75.3,8.10.3,5.10.3,0.10.3|12|0;58|11.10.3,17.3.3,20.3.3,10.2.2,7.2.2,2.2.2,13.2.2,23.3.2,4.5.3,9.4.2,6.4.2,1.4.2,12.4.2,18.10.2,14.10.2,3.100.3,8.10.3,5.10.3,0.10.3|12|0;58|11.12.3,17.3.3,20.3.3,10.2.2,7.2.2,2.2.2,13.2.2,23.3.2,4.5.3,9.4.2,6.4.2,1.4.2,12.4.2,18.10.2,14.10.2,3.125.3,8.12.3,5.12.3,0.12.3|12|0;58|11.14.3,17.4.3,20.4.3,10.2.2,7.2.2,2.2.2,13.2.2,23.4.2,4.7.3,9.5.2,6.5.2,1.5.2,12.5.2,18.12.2,14.12.2,3.150.3,8.14.3,5.14.3,0.14.3|12|0;58|11.14.3,17.4.3,20.4.3,10.2.2,7.2.2,2.2.2,13.2.2,23.4.2,4.7.3,9.5.2,6.5.2,1.5.2,12.5.2,18.12.2,14.12.2,3.175.3,8.14.3,5.14.3,0.14.3|12|0;58|11.16.3,17.4.3,20.4.3,10.2.2,7.2.2,2.2.2,13.2.2,23.4.2,4.7.3,9.5.2,6.5.2,1.5.2,12.5.2,18.12.2,14.12.2,3.200.3,8.16.3,5.16.3,0.16.3|12|0;58|11.16.3,17.4.3,20.4.3,10.2.2,7.2.2,2.2.2,13.2.2,23.4.2,4.7.3,9.5.2,6.5.2,1.5.2,12.5.2,18.12.2,14.12.2,3.225.3,8.16.3,5.16.3,0.16.3|12|0;58|11.20.3,17.5.3,20.5.3,10.2.2,7.2.2,2.2.2,13.2.2,23.6.2,4.11.3,9.8.2,6.8.2,1.8.2,12.8.2,18.16.2,14.16.2,3.360.3,8.20.3,5.20.3,0.20.3|12|0;58|11.21.3,17.5.3,20.5.3,10.2.2,7.2.2,2.2.2,13.2.2,23.7.2,4.12.3,9.9.2,6.9.2,1.9.2,12.9.2,18.17.2,14.17.2,3.375.3,8.21.3,5.21.3,0.21.3|12|0;58|11.21.3,0.21.3,5.21.3,8.21.3,3.375.3,14.17.2,18.17.2,12.9.2,1.9.2,6.9.2,9.9.2,4.12.3,23.7.2,13.2.2,2.2.2,7.2.2,10.2.2,20.5.3,17.5.3|12|0;47|11.8.3,17.2.3,20.2.3,23.2.2,4.3.3,9.3.2,6.3.2,1.3.2,12.3.2,18.8.2,14.8.2,3.25.3,8.8.3,5.8.3,0.8.3|9|0;47|11.8.3,17.2.3,20.2.3,23.2.2,4.3.3,9.3.2,6.3.2,1.3.2,12.3.2,18.8.2,14.8.2,3.50.3,8.8.3,5.8.3,0.8.3|9|0;55|11.10.3,17.3.3,20.3.3,10.2.2,7.2.2,2.2.2,13.2.2,23.3.2,4.5.3,9.4.2,6.4.2,1.4.2,12.4.2,18.10.2,14.10.2,3.75.3,8.10.3,5.10.3,0.10.3|9|0;55|11.16.3,17.4.3,20.4.3,10.2.2,7.2.2,2.2.2,13.2.2,23.4.2,4.7.3,9.5.2,6.5.2,1.5.2,12.5.2,18.12.2,14.12.2,3.200.3,8.16.3,5.16.3,0.16.3|9|0;55|11.20.3,17.5.3,20.5.3,10.2.2,7.2.2,2.2.2,13.2.2,23.6.2,4.11.3,9.8.2,6.8.2,1.8.2,12.8.2,18.16.2,14.16.2,3.360.3,8.20.3,5.20.3,0.20.3|9|0;16|11.1.2,18.1.1,14.1.1,3.5.3,8.1.2,5.1.2,0.1.2|3|0;16|11.1.2,18.1.1,14.1.1,3.10.3,8.1.2,5.1.2,0.1.2|3|0;16|11.2.2,18.2.1,14.2.1,3.15.3,8.2.2,5.2.2,0.2.2|3|0;16|11.2.2,18.2.1,14.2.1,3.20.3,8.2.2,5.2.2,0.2.2|3|0;16|11.3.2,18.3.1,14.3.1,3.25.3,8.3.2,5.3.2,0.3.2|3|0;16|11.4.2,18.3.1,14.3.1,3.30.3,8.4.2,5.4.2,0.4.2|3|0;16|11.4.2,18.4.1,14.4.1,3.35.3,8.4.2,5.4.2,0.4.2|3|0;16|11.5.2,18.4.1,14.4.1,3.40.3,8.5.2,5.5.2,0.5.2|3|0;16|11.5.2,18.5.1,14.5.1,3.45.3,8.5.2,5.5.2,0.5.2|3|0;16|11.6.2,18.6.1,14.6.1,3.50.3,8.6.2,5.6.2,0.6.2|3|0;16|11.6.2,18.6.1,14.6.1,3.55.3,8.6.2,5.6.2,0.6.2|3|0;16|11.6.2,18.6.1,14.6.1,3.60.3,8.6.2,5.6.2,0.6.2|3|0;16|11.6.2,0.6.2,5.6.2,8.6.2,3.60.3,14.6.1,18.6.1|3|0;32|11.1.2,3.5.3,8.1.2,5.1.2,0.1.2|21|0;32|11.1.2,3.10.3,8.1.2,5.1.2,0.1.2|21|0;32|11.2.2,3.15.3,8.2.2,5.2.2,0.2.2|21|0;32|11.2.2,3.20.3,8.2.2,5.2.2,0.2.2|21|0;32|11.3.2,3.25.3,8.3.2,5.3.2,0.3.2|21|0;32|11.4.2,3.30.3,8.4.2,5.4.2,0.4.2|21|0;32|11.4.2,3.35.3,8.4.2,5.4.2,0.4.2|21|0;32|11.5.2,3.40.3,8.5.2,5.5.2,0.5.2|21|0;32|11.5.2,3.45.3,8.5.2,5.5.2,0.5.2|21|0;32|11.6.2,3.50.3,8.6.2,5.6.2,0.6.2|21|0;32|11.6.2,3.55.3,8.6.2,5.6.2,0.6.2|21|0;32|11.6.2,3.60.3,8.6.2,5.6.2,0.6.2|21|0;17|11.1.2,3.5.3,8.1.2,5.1.2,0.1.2|6|0;17|11.1.2,3.10.3,8.1.2,5.1.2,0.1.2|6|0;17|11.2.2,3.15.3,8.2.2,5.2.2,0.2.2|6|0;17|11.2.2,3.20.3,8.2.2,5.2.2,0.2.2|6|0;17|11.3.2,3.25.3,8.3.2,5.3.2,0.3.2|6|0;17|11.4.2,3.30.3,8.4.2,5.4.2,0.4.2|6|0;17|11.4.2,3.35.3,8.4.2,5.4.2,0.4.2|6|0;17|11.5.2,3.40.3,8.5.2,5.5.2,0.5.2|6|0;17|11.5.2,3.45.3,8.5.2,5.5.2,0.5.2|6|0;17|11.6.2,3.50.3,8.6.2,5.6.2,0.6.2|6|0;17|11.6.2,3.60.3,8.6.2,5.6.2,0.6.2|6|0;17|11.6.2,3.55.3,8.6.2,5.6.2,0.6.2|6|0;23|11.1.2,3.5.3,8.1.2,5.1.2,0.1.2|12|0;23|11.1.2,3.10.3,8.1.2,5.1.2,0.1.2|12|0;23|11.2.2,3.15.3,8.2.2,5.2.2,0.2.2|12|0;23|11.2.2,3.20.3,8.2.2,5.2.2,0.2.2|12|0;23|11.3.2,3.25.3,8.3.2,5.3.2,0.3.2|12|0;23|11.4.2,3.30.3,8.4.2,5.4.2,0.4.2|12|0;23|11.4.2,3.35.3,8.4.2,5.4.2,0.4.2|12|0;23|11.5.2,3.40.3,8.5.2,5.5.2,0.5.2|12|0;23|11.5.2,3.45.3,8.5.2,5.5.2,0.5.2|12|0;23|11.6.2,3.50.3,8.6.2,5.6.2,0.6.2|12|0;23|11.6.2,3.55.3,8.6.2,5.6.2,0.6.2|12|0;23|11.6.2,3.60.3,8.6.2,5.6.2,0.6.2|12|0;17|11.6.2,0.6.2,5.6.2,8.6.2,3.60.3|6|0;38|11.2.2,24.1.2,16.1.1,27.4.1,19.1.1,15.1.1,9.1.2,6.1.2,1.1.2,12.1.2,18.2.2,14.2.2,3.10.3,8.2.2,5.2.2,0.2.2|9|0;56|11.2.2,24.1.2,16.1.1,27.4.1,19.1.1,15.1.1,9.1.2,6.1.2,1.1.2,12.1.2,18.2.2,14.2.2,3.10.3,8.2.2,5.2.2,0.2.2|27|0;56|11.2.2,24.1.2,16.1.1,27.4.1,19.1.1,15.1.1,9.1.2,6.1.2,1.1.2,12.1.2,18.2.2,14.2.2,3.20.3,8.2.2,5.2.2,0.2.2|27|0;56|11.4.2,24.2.2,16.1.1,27.4.1,19.1.1,15.1.1,9.1.2,6.1.2,1.1.2,12.1.2,18.4.2,14.4.2,3.30.3,8.4.2,5.4.2,0.4.2|27|0;57|11.4.2,21.15.1,24.2.2,16.1.1,27.4.1,19.1.1,15.1.1,9.1.2,6.1.2,1.1.2,12.1.2,18.4.2,14.4.2,3.30.3,8.4.2,5.4.2,0.4.2|27|0;57|11.4.2,21.15.1,24.2.2,16.2.1,27.4.1,19.2.1,15.2.1,9.2.2,6.2.2,1.2.2,12.2.2,18.4.2,14.4.2,3.40.3,8.4.2,5.4.2,0.4.2|27|0;57|11.6.2,21.15.1,24.3.2,16.2.1,27.4.1,19.2.1,15.2.1,9.2.2,6.2.2,1.2.2,12.2.2,18.6.2,14.6.2,3.50.3,8.6.2,5.6.2,0.6.2|27|0;57|11.8.2,21.15.1,24.3.2,16.2.1,27.4.1,19.2.1,15.2.1,9.2.2,6.2.2,1.2.2,12.2.2,18.6.2,14.6.2,3.60.3,8.8.2,5.8.2,0.8.2|27|0;57|11.8.2,21.15.1,24.4.2,16.2.1,27.4.1,19.2.1,15.2.1,9.2.2,6.2.2,1.2.2,12.2.2,18.8.2,14.8.2,3.70.3,8.8.2,5.8.2,0.8.2|27|0;57|11.10.2,21.15.1,24.4.2,16.3.1,27.4.1,19.3.1,15.3.1,9.3.2,6.3.2,1.3.2,12.3.2,18.8.2,14.8.2,3.80.3,8.10.2,5.10.2,0.10.2|27|0;57|11.10.2,21.15.1,24.5.2,16.3.1,27.4.1,19.3.1,15.3.1,9.3.2,6.3.2,1.3.2,12.3.2,18.10.2,14.10.2,3.90.3,8.10.2,5.10.2,0.10.2|27|0;57|11.12.2,21.15.1,24.5.2,16.3.1,27.4.1,19.3.1,15.3.1,9.3.2,6.3.2,1.3.2,12.3.2,18.12.2,14.12.2,3.100.3,8.12.2,5.12.2,0.12.2|27|0;57|11.12.2,21.15.1,24.5.2,16.3.1,27.4.1,19.3.1,15.3.1,9.3.2,6.3.2,1.3.2,12.3.2,18.12.2,14.12.2,3.110.3,8.12.2,5.12.2,0.12.2|27|0;57|11.12.2,21.15.1,24.5.2,16.3.1,27.4.1,19.3.1,15.3.1,9.3.2,6.3.2,1.3.2,12.3.2,18.12.2,14.12.2,3.120.3,8.12.2,5.12.2,0.12.2|27|0;57|11.13.2,0.13.2,5.13.2,8.13.2,3.125.3,14.13.2,18.13.2,12.4.2,1.4.2,6.4.2,9.4.2,15.4.1,19.4.1,27.5.1,16.4.1,24.6.2,21.20.1|27|0;56|3.10.3,8.2.2,5.2.2,0.2.2,11.2.2,24.1.2,16.1.1,27.4.1,19.1.1,15.1.1,9.1.2,6.1.2,1.1.2,12.1.2,18.2.2,14.2.2|27|0;36|11.2.2,24.1.2,4.1.3,9.1.2,6.1.2,1.1.2,12.1.2,3.10.3,8.2.2,5.2.2,0.2.2|12|0;36|11.2.2,24.1.2,4.1.3,9.1.2,6.1.2,1.1.2,12.1.2,3.20.3,8.2.2,5.2.2,0.2.2|12|0;36|11.4.2,24.2.2,4.1.3,9.1.2,6.1.2,1.1.2,12.1.2,3.30.3,8.4.2,5.4.2,0.4.2|12|0;36|11.4.2,24.2.2,4.2.3,9.2.2,6.2.2,1.2.2,12.2.2,3.40.3,8.4.2,5.4.2,0.4.2|12|0;36|11.6.2,24.3.2,4.2.3,9.2.2,6.2.2,1.2.2,12.2.2,3.50.3,8.6.2,5.6.2,0.6.2|12|0;36|11.8.2,24.3.2,4.2.3,9.2.2,6.2.2,1.2.2,12.2.2,3.60.3,8.8.2,5.8.2,0.8.2|12|0;36|11.8.2,24.4.2,4.2.3,9.2.2,6.2.2,1.2.2,12.2.2,3.70.3,8.8.2,5.8.2,0.8.2|12|0;36|11.10.2,24.4.2,4.3.3,9.3.2,6.3.2,1.3.2,12.3.2,3.80.3,8.10.2,5.10.2,0.10.2|12|0;36|11.10.2,24.5.2,4.3.3,9.3.2,6.3.2,1.3.2,12.3.2,3.90.3,8.10.2,5.10.2,0.10.2|12|0;36|11.12.2,24.5.2,4.3.3,9.3.2,6.3.2,1.3.2,12.3.2,3.100.3,8.12.2,5.12.2,0.12.2|12|0;36|11.12.2,24.5.2,4.3.3,9.3.2,6.3.2,1.3.2,12.3.2,3.110.3,8.12.2,5.12.2,0.12.2|12|0;36|11.12.2,24.5.2,4.3.3,9.3.2,6.3.2,1.3.2,12.3.2,3.120.3,8.12.2,5.12.2,0.12.2|12|0;36|11.13.2,24.6.2,4.4.3,9.4.2,6.4.2,1.4.2,12.4.2,3.125.3,8.13.2,5.13.2,0.13.2|12|0;36|24.2.2,11.4.2,4.2.3,9.2.2,6.2.2,1.2.2,12.2.2,3.40.3,8.4.2,5.4.2,0.4.2|12|0;42|11.2.2,24.1.2,4.1.3,9.1.2,6.1.2,1.1.2,12.1.2,3.10.3,8.2.2,5.2.2,0.2.2|18|0;42|11.2.2,24.1.2,4.1.3,9.1.2,6.1.2,1.1.2,12.1.2,3.20.3,8.2.2,5.2.2,0.2.2|18|0;42|11.4.2,24.2.2,4.1.3,9.1.2,6.1.2,1.1.2,12.1.2,3.30.3,8.4.2,5.4.2,0.4.2|18|0;42|11.4.2,24.2.2,4.2.3,9.2.2,6.2.2,1.2.2,12.2.2,3.40.3,8.4.2,5.4.2,0.4.2|18|0;42|11.6.2,24.3.2,4.2.3,9.2.2,6.2.2,1.2.2,12.2.2,3.50.3,8.6.2,5.6.2,0.6.2|18|0;42|11.8.2,24.3.2,4.2.3,9.2.2,6.2.2,1.2.2,12.2.2,3.60.3,8.8.2,5.8.2,0.8.2|18|0;42|11.8.2,24.4.2,4.2.3,9.2.2,6.2.2,1.2.2,12.2.2,3.70.3,8.8.2,5.8.2,0.8.2|18|0;42|11.10.2,24.4.2,4.3.3,9.3.2,6.3.2,1.3.2,12.3.2,3.80.3,8.10.2,5.10.2,0.10.2|18|0;42|11.10.2,24.5.2,4.3.3,9.3.2,6.3.2,1.3.2,12.3.2,3.90.3,8.10.2,5.10.2,0.10.2|18|0;42|11.12.2,24.5.2,4.3.3,9.3.2,6.3.2,1.3.2,12.3.2,3.100.3,8.12.2,5.12.2,0.12.2|18|0;42|11.12.2,24.5.2,4.3.3,9.3.2,6.3.2,1.3.2,12.3.2,3.110.3,8.12.2,5.12.2,0.12.2|18|0;42|11.12.2,24.5.2,4.3.3,9.3.2,6.3.2,1.3.2,12.3.2,3.120.3,8.12.2,5.12.2,0.12.2|18|0;42|11.13.2,24.6.2,4.4.3,9.4.2,6.4.2,1.4.2,12.4.2,3.125.3,8.13.2,5.13.2,0.13.2|18|0;42|1.3.2,11.10.2,24.4.2,4.3.3,9.3.2,6.3.2,12.3.2,3.80.3,8.10.2,5.10.2,0.10.2|18|0;42|11.13.2,0.13.2,5.13.2,8.13.2,3.125.3,12.4.2,1.4.2,6.4.2,9.4.2,4.4.3,24.6.2|18|0;25|12.2.2,23.1.1,16.2.1,27.8.1,19.2.1,15.2.1,4.2.3,9.2.2,6.2.2,1.2.2|9|0;25|12.4.2,23.2.1,16.4.1,27.8.1,19.4.1,15.4.1,4.4.3,9.4.2,6.4.2,1.4.2|9|0;26|12.4.2,21.15.1,23.2.1,16.4.1,27.8.1,19.4.1,15.4.1,4.4.3,9.4.2,6.4.2,1.4.2|9|0;26|12.6.2,21.15.1,23.3.1,16.6.1,27.8.1,19.6.1,15.6.1,4.6.3,9.6.2,6.6.2,1.6.2|9|0;26|12.7.2,1.7.2,6.7.2,9.7.2,4.7.3,15.7.1,19.7.1,27.9.1,16.7.1,23.4.1,21.20.1|9|0;34|12.2.2,23.1.1,16.2.1,27.8.1,19.2.1,15.2.1,4.2.3,9.2.2,6.2.2,1.2.2|18|0;34|12.4.2,23.2.1,16.4.1,27.8.1,19.4.1,15.4.1,4.4.3,9.4.2,6.4.2,1.4.2|18|0;35|12.4.2,21.15.1,23.2.1,16.4.1,27.8.1,19.4.1,15.4.1,4.4.3,9.4.2,6.4.2,1.4.2|18|0;35|12.6.2,21.15.1,23.3.1,16.6.1,27.8.1,19.6.1,15.6.1,4.6.3,9.6.2,6.6.2,1.6.2|18|0;27|12.2.2,23.1.1,4.2.3,9.2.2,6.2.2,1.2.2|15|0;27|12.4.2,23.2.1,4.4.3,9.4.2,6.4.2,1.4.2|15|0;27|12.6.2,23.3.1,4.6.3,9.6.2,6.6.2,1.6.2|15|0;27|12.7.2,23.4.1,4.7.3,9.7.2,6.7.2,1.7.2|15|0;30|12.2.2,23.1.1,4.2.3,9.2.2,6.2.2,1.2.2|18|3;30|12.4.2,23.2.1,4.4.3,9.4.2,6.4.2,1.4.2|18|3;30|12.6.2,23.3.1,4.6.3,9.6.2,6.6.2,1.6.2|18|3;30|12.7.2,23.4.1,4.7.3,9.7.2,6.7.2,1.7.2|18|3;33|12.2.2,23.1.1,4.2.3,9.2.2,6.2.2,1.2.2|21|0;33|12.4.2,23.2.1,4.4.3,9.4.2,6.4.2,1.4.2|21|0;33|12.6.2,23.3.1,4.6.3,9.6.2,6.6.2,1.6.2|21|0;33|12.7.2,23.4.1,4.7.3,9.7.2,6.7.2,1.7.2|21|0;18|12.2.2,23.1.1,4.2.3,9.2.2,6.2.2,1.2.2|6|0;18|12.4.2,23.2.1,4.4.3,9.4.2,6.4.2,1.4.2|6|0;18|12.6.2,23.3.1,4.6.3,9.6.2,6.6.2,1.6.2|6|0;18|12.7.2,23.4.1,4.7.3,9.7.2,6.7.2,1.7.2|6|0;18|12.7.2,1.7.2,6.7.2,9.7.2,4.7.3,23.4.1|6|0;13|12.3.2,23.2.1,16.3.1,27.3.1,19.3.1,15.3.1,9.3.2,6.3.2,1.3.2|0|0;13|12.6.2,23.4.1,16.6.1,27.6.1,19.6.1,15.6.1,9.6.2,6.6.2,1.6.2|0|0;14|12.6.2,21.30.1,23.4.1,16.6.1,27.6.1,19.6.1,15.6.1,9.6.2,6.6.2,1.6.2|0|0;14|12.9.2,21.30.1,23.6.1,16.9.1,27.9.1,19.9.1,15.9.1,9.9.2,6.9.2,1.9.2|0|0;15|12.9.2,22.30.1,21.30.1,23.6.1,16.9.1,27.9.1,19.9.1,15.9.1,9.9.2,6.9.2,1.9.2|0|0;15|12.10.2,1.10.2,6.10.2,9.10.2,15.10.1,19.10.1,27.10.1,16.10.1,23.7.1,21.35.1,22.35.1|0|0;16|12.3.2,23.2.1,16.3.1,27.3.1,19.3.1,15.3.1,9.3.2,6.3.2,1.3.2|3|0;16|12.6.2,23.4.1,16.6.1,27.6.1,19.6.1,15.6.1,9.6.2,6.6.2,1.6.2|3|0;19|12.6.2,23.4.1,16.6.1,27.6.1,19.6.1,15.6.1,9.6.2,6.6.2,1.6.2|6|0;20|12.6.2,21.30.1,23.4.1,16.6.1,27.6.1,19.6.1,15.6.1,9.6.2,6.6.2,1.6.2|6|0;20|12.9.2,21.30.1,23.6.1,16.9.1,27.9.1,19.9.1,15.9.1,9.9.2,6.9.2,1.9.2|6|0;21|12.9.2,22.30.1,21.30.1,23.6.1,16.9.1,27.9.1,19.9.1,15.9.1,9.9.2,6.9.2,1.9.2|6|0;18|12.3.2,23.2.1,4.3.3,9.3.2,6.3.2,1.3.2|6|0;21|12.3.2,23.2.1,4.3.3,9.3.2,6.3.2,1.3.2|9|0;21|12.6.2,23.4.1,4.6.3,9.6.2,6.6.2,1.6.2|9|0;24|12.6.2,23.4.1,4.6.3,9.6.2,6.6.2,1.6.2|12|0;26|12.6.2,23.4.1,4.6.3,9.6.2,6.6.2,1.6.2|14|2;26|12.9.2,23.6.1,4.9.3,9.9.2,6.9.2,1.9.2|14|2;26|12.10.2,23.7.1,4.10.3,9.10.2,6.10.2,1.10.2|14|2;24|12.3.2,23.2.1,4.3.3,9.3.2,6.3.2,1.3.2|12|3;27|12.3.2,23.2.1,4.3.3,9.3.2,6.3.2,1.3.2|15|3;27|12.6.2,23.4.1,4.6.3,9.6.2,6.6.2,1.6.2|15|3;30|12.6.2,23.4.1,4.6.3,9.6.2,6.6.2,1.6.2|18|3;30|12.9.2,23.6.1,4.9.3,9.9.2,6.9.2,1.9.2|18|3;30|12.10.2,23.7.1,4.10.3,9.10.2,6.10.2,1.10.2|18|3;24|12.3.2,23.2.1,4.3.3,9.3.2,6.3.2,1.3.2|12|0;30|12.6.2,23.4.1,4.6.3,9.6.2,6.6.2,1.6.2|18|0;30|12.9.2,23.6.1,4.9.3,9.9.2,6.9.2,1.9.2|18|0;32|12.9.2,23.6.1,4.9.3,9.9.2,6.9.2,1.9.2|20|2;32|12.10.2,23.7.1,4.10.3,9.10.2,6.10.2,1.10.2|20|2;24|12.9.2,23.6.1,4.9.3,9.9.2,6.9.2,1.9.2|12|0;24|12.10.2,23.7.1,4.10.3,9.10.2,6.10.2,1.10.2|12|0;18|12.6.2,23.4.1,4.6.3,9.6.2,6.6.2,1.6.2|6|0;18|12.9.2,23.6.1,4.9.3,9.9.2,6.9.2,1.9.2|6|0;18|12.10.2,23.7.1,4.10.3,9.10.2,6.10.2,1.10.2|6|0;18|12.10.2,1.10.2,6.10.2,9.10.2,4.10.3,23.7.1|6|0;14|12.6.2,23.3.2,16.6.1,27.6.1,19.6.1,15.6.1,9.6.2,6.6.2,1.6.2|0|0;14|12.9.2,23.6.2,16.9.1,27.9.1,19.9.1,15.9.1,9.9.2,6.9.2,1.9.2|0|0;15|12.9.2,21.35.1,23.6.2,16.9.1,27.9.1,19.9.1,15.9.1,9.9.2,6.9.2,1.9.2|0|0;15|12.12.2,21.35.1,23.9.2,16.12.1,27.12.1,19.12.1,15.12.1,9.12.2,6.12.2,1.12.2|0|0;36|12.12.4,22.40.1,22.35.4,21.40.1,21.35.2,23.9.4,16.12.2,27.12.2,19.12.2,15.12.2,9.12.4,6.12.4,1.12.4|0|0;36|12.13.4,1.13.4,6.13.4,9.13.4,15.13.2,19.13.2,27.13.2,16.13.2,23.10.4,21.40.2,21.45.1,22.40.4,22.45.1|0|0;17|12.6.2,23.3.2,16.6.1,27.6.1,19.6.1,15.6.1,9.6.2,6.6.2,1.6.2|3|0;17|12.9.2,23.6.2,16.9.1,27.9.1,19.9.1,15.9.1,9.9.2,6.9.2,1.9.2|3|0;20|12.9.2,23.6.2,16.9.1,27.9.1,19.9.1,15.9.1,9.9.2,6.9.2,1.9.2|6|0;21|12.9.2,21.35.1,23.6.2,16.9.1,27.9.1,19.9.1,15.9.1,9.9.2,6.9.2,1.9.2|6|0;21|12.12.2,21.35.1,23.9.2,16.12.1,27.12.1,19.12.1,15.12.1,9.12.2,6.12.2,1.12.2|6|0;48|12.12.4,22.40.1,22.35.4,21.40.1,21.35.2,23.9.4,16.12.2,27.12.2,19.12.2,15.12.2,9.12.4,6.12.4,1.12.4|12|0;31|12.12.4,21.40.1,21.35.2,23.9.4,16.12.2,27.12.2,19.12.2,15.12.2,9.12.4,6.12.4,1.12.4|0|0;19|12.6.2,23.3.2,4.6.3,9.6.2,6.6.2,1.6.2|6|0;22|12.6.2,23.3.2,4.6.3,9.6.2,6.6.2,1.6.2|9|0;22|12.9.2,23.6.2,4.9.3,9.9.2,6.9.2,1.9.2|9|0;25|12.9.2,23.6.2,4.9.3,9.9.2,6.9.2,1.9.2|12|0;28|12.9.2,25.1.3,23.6.2,4.9.3,9.9.2,6.9.2,1.9.2|12|0;28|12.12.2,25.1.3,23.9.2,4.12.3,9.12.2,6.12.2,1.12.2|12|0;33|12.12.2,25.2.2,25.1.3,23.9.2,4.12.3,9.12.2,6.12.2,1.12.2|15|3;33|12.13.2,25.2.2,25.1.3,23.10.2,4.13.3,9.13.2,6.13.2,1.13.2|15|3;25|12.6.2,23.3.2,4.6.3,9.6.2,6.6.2,1.6.2|12|3;28|12.6.2,23.3.2,4.6.3,9.6.2,6.6.2,1.6.2|15|3;28|12.9.2,23.6.2,4.9.3,9.9.2,6.9.2,1.9.2|15|3;31|12.9.2,23.6.2,4.9.3,9.9.2,6.9.2,1.9.2|18|3;31|12.12.2,23.9.2,4.12.3,9.12.2,6.12.2,1.12.2|18|3;31|12.13.2,23.10.2,4.13.3,9.13.2,6.13.2,1.13.2|18|3;25|12.6.2,23.3.2,4.6.3,9.6.2,6.6.2,1.6.2|12|0;28|12.6.2,23.3.2,4.6.3,9.6.2,6.6.2,1.6.2|15|0;28|12.9.2,23.6.2,4.9.3,9.9.2,6.9.2,1.9.2|15|0;31|12.9.2,23.6.2,4.9.3,9.9.2,6.9.2,1.9.2|18|0;31|12.12.2,23.9.2,4.12.3,9.12.2,6.12.2,1.12.2|18|0;31|12.13.2,23.10.2,4.13.3,9.13.2,6.13.2,1.13.2|18|0;35|12.9.2,23.6.2,26.5.4,4.9.3,9.9.2,6.9.2,1.9.2|18|0;38|12.9.2,23.6.2,26.5.4,4.9.3,9.9.2,6.9.2,1.9.2|21|0;38|12.9.2,23.6.2,26.6.4,4.9.3,9.9.2,6.9.2,1.9.2|21|0;38|12.12.2,23.9.2,26.6.4,4.12.3,9.12.2,6.12.2,1.12.2|21|0;38|12.12.2,23.9.2,26.8.4,4.12.3,9.12.2,6.12.2,1.12.2|21|0;41|12.12.2,23.9.2,26.8.4,4.12.3,9.12.2,6.12.2,1.12.2|24|3;41|12.13.2,23.10.2,26.8.4,4.13.3,9.13.2,6.13.2,1.13.2|24|3;28|12.12.2,23.9.2,4.12.3,9.12.2,6.12.2,1.12.2|15|3;28|12.13.2,23.10.2,4.13.3,9.13.2,6.13.2,1.13.2|15|3;25|12.12.2,23.9.2,4.12.3,9.12.2,6.12.2,1.12.2|12|0;25|12.13.2,23.10.2,4.13.3,9.13.2,6.13.2,1.13.2|12|0;31|12.6.2,17.10.3,20.10.3,23.3.2,4.6.3,9.6.2,6.6.2,1.6.2|12|0;31|12.9.2,17.15.3,20.15.3,23.6.2,4.9.3,9.9.2,6.9.2,1.9.2|12|0;31|12.12.2,17.20.3,20.20.3,23.9.2,4.12.3,9.12.2,6.12.2,1.12.2|12|0;31|12.13.2,17.20.3,20.20.3,23.10.2,4.13.3,9.13.2,6.13.2,1.13.2|12|0;31|12.13.2,1.13.2,6.13.2,9.13.2,4.13.3,23.10.2,20.20.3,17.20.3|12|0;19|12.12.2,23.9.2,4.12.3,9.12.2,6.12.2,1.12.2|6|0;50|3.90.3,11.10.3,23.1.2,4.3.3,9.3.2,6.3.2,1.3.2,12.3.2,18.8.2,14.8.2,8.10.3,5.10.3,0.10.3|18|0","M":"0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,a,a,b,b,c,0,0,0,d,1,d,2,3,3,4,4,d,5,6,6,7,7,d,8,d,9,a,a,d,b,d,d,d,d,d,d,d,d,d,d,d,d,d,5,d,d,d,d,d,d,d,9,d,d,d,b,d,e,e,e,f,f,g,g,h,h,i,i,j,j,k,k,l,l,d,m,n,n,o,o,p,p,p,e,e,e,f,f,g,g,h,h,d,i,d,j,d,k,d,l,d,m,d,n,d,d,p,p,p,e,e,e,f,f,g,g,h,h,d,i,d,j,d,k,d,l,d,m,d,n,d,d,d,p,p,e,e,e,f,f,g,g,h,h,i,i,d,j,d,k,l,l,d,m,n,n,o,o,p,p,p,q,q,q,r,r,s,s,t,t,u,u,v,v,w,w,x,x,d,y,z,z,10,10,11,11,11,e,e,e,f,f,g,g,h,h,i,i,j,j,k,k,l,l,m,d,n,n,o,o,p,p,p,e,e,e,f,f,g,g,h,h,i,i,j,j,d,k,l,l,d,m,n,n,o,o,p,p,d,d,d,d,f,f,d,g,d,h,i,i,d,j,d,k,l,l,d,m,n,n,d,o,d,p,p,e,e,e,f,f,g,g,h,h,d,i,j,j,d,k,l,l,d,m,n,n,d,o,p,p,d,e,e,e,f,d,d,g,d,h,i,i,d,j,d,k,l,l,d,m,d,n,d,d,p,p,d,d,d,e,f,f,g,g,h,h,i,i,j,j,k,k,l,l,m,m,d,n,d,o,p,p,d,e,e,e,f,d,d,g,h,h,d,i,j,j,d,k,l,l,d,m,d,n,o,o,d,p,p,e,e,e,f,f,d,g,h,h,d,i,j,j,k,k,l,l,m,d,d,n,o,o,p,p,12,d,d,e,f,d,d,g,d,d,d,d,d,d,d,d,d,l,d,d,d,n,d,d,d,p,d,13,13,14,15,15,16,17,18,18,19,19,1a,1a,1b,1b,1c,1c,1d,1d,1e,1e,1f,1f,1g,1g,1h,13,13,14,d,15,d,17,18,18,19,19,d,1a,1b,1b,1c,1c,d,1d,d,1e,1f,1f,d,1g,d,d,d,d,d,d,d,d,d,d,d,d,d,1a,d,d,d,d,d,d,d,1e,d,d,d,1g,d,1i,1i,1i,1j,1j,1k,1k,1l,1l,1m,1m,1n,1n,1o,1o,1p,1p,d,1q,1r,1r,1s,1s,1t,1t,1u,1i,1i,1i,1j,1j,1k,1k,1l,1l,d,1m,d,1n,d,1o,d,1p,d,1q,d,1r,d,d,1t,1t,1u,1i,1i,1i,1j,1j,1k,1k,1l,1l,d,1m,d,1n,d,1o,d,1p,d,1q,d,1r,d,d,d,1t,1u,1i,1i,1i,1j,1j,1k,1k,1l,1l,1m,1m,d,1n,d,1o,1p,1p,d,1q,1r,1r,1s,1s,1t,1t,1u,1v,1v,1v,1w,1w,1x,1x,1y,1y,1z,1z,20,20,21,21,22,22,d,23,24,24,25,25,26,26,27,1i,1i,1i,1j,1j,1k,1k,1l,1l,1m,1m,1n,1n,1o,1o,1p,1p,1q,d,1r,1r,1s,1s,1t,1t,1u,1i,1i,1i,1j,1j,1k,1k,1l,1l,1m,1m,1n,1n,d,1o,1p,1p,d,1q,1r,1r,1s,1s,1t,1t,d,d,d,d,1j,1j,d,1k,d,1l,1m,1m,d,1n,d,1o,1p,1p,d,1q,1r,1r,d,1s,d,1t,1u,1i,1i,1i,1j,1j,1k,1k,1l,1l,d,1m,1n,1n,d,1o,1p,1p,d,1q,1r,1r,d,1s,1t,1t,d,1i,1i,1i,1j,d,d,1k,d,1l,1m,1m,d,1n,d,1o,1p,1p,d,1q,d,1r,d,d,1t,1t,d,d,d,1i,1j,1j,1k,1k,1l,1l,1m,1m,1n,1n,1o,1o,1p,1p,1q,1q,d,1r,d,1s,1t,1t,d,1i,1i,1i,1j,d,d,1k,1l,1l,d,1m,1n,1n,d,1o,1p,1p,d,1q,d,1r,1s,1s,d,1t,1u,1i,1i,1i,1j,1j,d,1k,1l,1l,d,1m,1n,1n,1o,1o,1p,1p,1q,d,d,1r,1s,1s,1t,1t,28,d,d,1i,1j,d,d,1k,d,d,d,d,d,d,d,d,d,1p,d,d,d,1r,d,d,d,1t,d,29,29,29,29,29,29,29,2a,2a,2a,2b,2b,2b,2b,2b,2c,2c,2c,2c,2c,2c,2c,2c,2c,2c,2d,29,29,29,d,29,d,29,2a,2a,2a,2b,d,2b,2b,2b,2c,2c,d,2c,d,2c,2c,2c,d,2c,d,d,d,d,d,d,d,d,d,d,d,d,d,2b,d,d,d,d,d,d,d,2c,d,d,d,2c,d,2e,2e,2e,2e,2e,2e,2e,2f,2f,2f,2f,2f,2f,2f,2f,2g,2g,d,2g,2g,2g,2g,2g,2g,2g,2h,2i,2i,2i,2i,2i,2i,2i,2j,2j,d,2j,d,2j,d,2j,d,2k,d,2k,d,2k,d,d,2k,2k,2l,2e,2e,2e,2e,2e,2e,2e,2f,2f,d,2f,d,2f,d,2f,d,2g,d,2g,d,2g,d,d,d,2g,2h,2m,2m,2m,2m,2m,2m,2m,2n,2n,2n,2n,d,2n,d,2n,2o,2o,d,2o,2o,2o,2o,2o,2o,2o,2p,2e,2e,2e,2e,2e,2e,2e,2f,2f,2f,2f,2f,2f,2f,2f,2g,2g,d,2g,2g,2g,2g,2g,2g,2g,2h,2e,2e,2e,2e,2e,2e,2e,2f,2f,2f,2f,2f,2f,2f,2f,2g,2g,2g,d,2g,2g,2g,2g,2g,2g,2h,2e,2e,2e,2e,2e,2e,2e,2f,2f,2f,2f,2f,2f,d,2f,2g,2g,d,2g,2g,2g,2g,2g,2g,2g,d,d,d,d,2e,2e,d,2e,d,2f,2f,2f,d,2f,d,2f,2g,2g,d,2g,2g,2g,d,2g,d,2g,2h,2e,2e,2e,2e,2e,2e,2e,2f,2f,d,2f,2f,2f,d,2f,2g,2g,d,2g,2g,2g,d,2g,2g,2g,d,2e,2e,2e,2e,d,d,2e,d,2f,2f,2f,d,2f,d,2f,2g,2g,d,2g,d,2g,d,d,2g,2g,d,d,d,2e,2e,2e,2e,2e,2f,2f,2f,2f,2f,2f,2f,2f,2g,2g,2g,2g,d,2g,d,2g,2g,2g,d,2e,2e,2e,2e,d,d,2e,2f,2f,d,2f,2f,2f,d,2f,2g,2g,d,2g,d,2g,2g,2g,d,2g,2h,2e,2e,2e,2e,2e,d,2e,2f,2f,d,2f,2f,2f,2f,2f,2g,2g,2g,d,d,2g,2g,2g,2g,2g,2q,d,d,2e,2e,d,d,2e,d,d,d,d,d,d,d,d,d,2g,d,d,d,2g,d,d,d,2g,d,2r,2r,2r,2r,2r,2r,2r,2s,2s,2s,2t,2t,2t,2t,2t,2u,2u,2u,2u,2u,2v,2v,2v,2v,2v,2w,2r,2r,2r,d,2x,d,2x,2y,2z,2z,30,d,30,30,30,31,31,d,31,d,32,32,32,d,32,d,d,d,d,d,d,d,d,d,d,d,d,d,2t,d,d,d,d,d,d,d,2u,d,d,d,2u,d,33,33,33,33,34,34,34,35,36,36,36,36,36,36,37,38,38,d,38,38,38,38,38,38,38,39,3a,3a,3a,3a,3b,3b,3b,3c,3d,d,3d,d,3d,d,3d,d,3e,d,3e,d,3e,d,d,3e,3e,3f,33,33,33,33,34,34,34,35,36,d,36,d,36,d,37,d,38,d,38,d,38,d,d,d,38,39,33,33,33,33,34,34,3g,3h,3i,3i,3i,d,3i,d,3i,3j,3j,d,3j,3j,3j,3j,3j,3j,3k,3l,33,33,33,33,34,34,34,35,36,36,36,36,36,36,37,38,38,d,38,38,38,38,38,38,38,39,33,33,33,33,34,34,34,35,36,36,36,36,36,36,36,3m,3m,3m,d,3m,3m,3m,3m,3m,3m,3n,33,33,33,33,34,34,34,35,36,36,36,36,36,d,36,3m,3m,d,3m,3m,3m,3m,3m,3m,3m,d,d,d,d,33,34,d,34,d,36,36,36,d,36,d,36,3m,3m,d,3m,3m,3m,d,3m,d,3m,3n,33,33,33,33,33,33,33,3o,3o,d,3o,3o,3o,d,3o,3p,3p,d,3p,3p,3p,d,3p,3p,3p,d,33,33,33,33,d,d,33,d,3o,3o,3o,d,3o,d,3o,3p,3p,d,3p,d,3p,d,d,3p,3p,d,d,d,33,33,33,33,33,3o,3o,3o,3o,3o,3o,3o,3o,3p,3p,3p,3p,d,3p,d,3p,3p,3p,d,33,33,33,33,d,d,33,3o,3o,d,3o,3o,3o,d,3o,3p,3p,d,3p,d,3p,3p,3p,d,3p,3q,33,33,33,33,33,d,33,3o,3o,d,3o,3o,3o,3o,3o,3p,3p,3p,d,d,3p,3p,3p,3p,3p,3r,d,d,33,33,d,d,33,d,d,d,d,d,d,d,d,d,3p,d,d,d,3p,d,d,d,3p,d,3s,3s,3s,3s,3s,3s,3s,3t,3t,3t,3u,3u,3u,3u,3u,3v,3v,3v,3v,3v,3w,3w,3w,3w,3w,3x,3s,3s,3s,d,3y,d,3y,3z,40,40,41,d,41,41,41,42,42,d,42,d,43,43,43,d,43,d,d,d,d,d,d,d,d,d,d,d,d,d,3u,d,d,d,d,d,d,d,44,d,d,d,44,d,45,45,45,45,46,46,46,47,48,48,48,48,48,48,49,4a,4a,d,4a,4a,4a,4a,4a,4a,4b,4c,4d,4d,4d,4d,4e,4e,4e,4f,4g,d,4g,d,4g,d,4g,d,4h,d,4h,d,4h,d,d,4h,4h,4i,45,45,45,45,46,46,46,47,48,d,48,d,48,d,48,d,4j,d,4j,d,4j,d,d,d,4j,4k,45,45,45,45,46,46,46,47,48,48,4l,d,4l,d,4m,4n,4n,d,4o,4o,4o,4o,4o,4o,4p,4q,45,45,45,45,46,46,46,47,48,48,48,48,48,48,4f,4r,4r,d,4r,4r,4r,4r,4r,4r,4r,4s,45,45,45,45,46,46,46,47,48,48,48,48,48,48,48,4j,4j,4j,d,4j,4j,4j,4j,4j,4j,4k,45,45,45,45,46,46,46,47,48,48,48,48,48,d,48,4j,4j,d,4j,4j,4j,4j,4j,4j,4j,d,d,d,d,45,46,d,46,d,48,48,48,d,48,d,48,4j,4j,d,4j,4j,4j,d,4j,d,4j,4k,4t,4t,4t,4t,4t,4t,4t,4u,4u,d,4u,4u,4u,d,4u,4v,4v,d,4v,4v,4v,d,4v,4v,4v,d,4t,4t,4t,4t,d,d,4t,d,4u,4u,4u,d,4u,d,4u,4v,4v,d,4v,d,4v,d,d,4v,4v,d,d,d,4t,4t,4t,4t,4t,4u,4u,4u,4u,4u,4u,4u,4u,4v,4v,4v,4v,d,4v,d,4v,4v,4v,d,4t,4t,4t,4t,d,d,4t,4u,4u,d,4u,4u,4u,d,4u,4v,4v,d,4v,d,4v,4v,4v,d,4v,4w,4t,4t,4t,4t,4t,d,4t,4u,4u,d,4u,4u,4u,4u,4u,4v,4v,4v,d,d,4v,4v,4v,4v,4v,4x,d,d,45,45,d,d,45,d,d,d,d,d,d,d,d,d,4y,d,d,d,4y,d,d,d,4y,d,4z,4z,4z,50,50,51,51,52,52,53,53,54,54,55,55,56,56,57,57,58,58,59,59,5a,5a,5b,4z,4z,4z,d,50,d,51,52,52,53,53,d,54,55,55,56,56,d,57,d,58,59,59,d,5a,d,d,d,d,d,d,d,d,d,d,d,d,d,54,d,d,d,d,d,d,d,58,d,d,d,5a,d,4z,4z,4z,50,50,5c,5c,5d,5d,5e,5e,5f,5f,5g,5g,5h,5h,d,5i,5j,5j,5k,5k,5l,5l,5l,4z,4z,4z,50,50,5c,5c,5d,5d,d,5e,d,5f,d,5g,d,5h,d,5i,d,5j,d,d,5l,5l,5l,4z,4z,4z,50,50,5c,5c,5d,5d,d,5e,d,5f,d,5g,d,5h,d,5i,d,5j,d,d,d,5l,5l,4z,4z,4z,50,50,5c,5c,5d,5d,5e,5e,d,5f,d,5g,5h,5h,d,5i,5j,5j,5k,5k,5l,5l,5l,4z,4z,4z,50,50,5c,5c,5d,5d,5e,5e,5f,5f,5g,5g,5h,5h,d,5i,5j,5j,5k,5k,5l,5l,5l,4z,4z,4z,50,50,5c,5c,5d,5d,5e,5e,5f,5f,5g,5g,5h,5h,5i,d,5j,5j,5k,5k,5l,5l,5l,4z,4z,4z,50,50,5c,5c,5d,5d,5e,5e,5f,5f,d,5g,5h,5h,d,5i,5j,5j,5k,5k,5l,5l,d,d,d,d,50,50,d,5c,d,5d,5e,5e,d,5f,d,5g,5h,5h,d,5i,5j,5j,d,5k,d,5l,5l,4z,4z,4z,50,50,5c,5c,5d,5d,d,5e,5f,5f,d,5g,5h,5h,d,5i,5j,5j,d,5k,5l,5l,d,4z,4z,4z,50,d,d,5c,d,5d,5e,5e,d,5f,d,5g,5h,5h,d,5i,d,5j,d,d,5l,5l,d,d,d,4z,50,50,5c,5c,5d,5d,5e,5e,5f,5f,5g,5g,5h,5h,5i,5i,d,5j,d,5k,5l,5l,d,4z,4z,4z,50,d,d,5c,5d,5d,d,5e,5f,5f,d,5g,5h,5h,d,5i,d,5j,5k,5k,d,5l,5l,4z,4z,4z,50,50,d,5c,5d,5d,d,5e,5f,5f,5g,5g,5h,5h,5i,d,d,5j,5k,5k,5l,5l,5m,d,d,4z,50,d,d,5c,d,d,d,d,d,d,d,d,d,5h,d,d,d,5j,d,d,d,5l,d,5n,5n,5n,5n,5n,5o,5o,5p,5p,5q,5q,5r,5r,5s,5s,5t,5t,5u,5u,5v,5v,5w,5w,5w,5w,5x,5n,5n,5n,d,5n,d,5o,5p,5p,5q,5q,d,5r,5s,5s,5t,5t,d,5u,d,5v,5w,5w,d,5w,d,d,d,d,d,d,d,d,d,d,d,d,d,5r,d,d,d,d,d,d,d,5v,d,d,d,5w,d,5y,5y,5y,5y,5y,5z,5z,5z,5z,60,60,61,61,62,62,63,63,d,64,65,65,65,65,65,65,66,5y,5y,5y,5y,5y,5z,5z,5z,5z,d,60,d,61,d,62,d,63,d,64,d,65,d,d,65,65,66,5y,5y,5y,5y,5y,5z,5z,5z,5z,d,60,d,61,d,62,d,63,d,64,d,65,d,d,d,65,66,5y,5y,5y,5y,5y,5z,5z,5z,5z,60,60,d,61,d,62,63,63,d,64,65,65,65,65,65,65,66,5y,5y,5y,5y,5y,5z,5z,5z,5z,60,60,61,61,62,62,63,63,d,64,65,65,65,65,65,65,66,5y,5y,5y,5y,5y,5z,5z,5z,5z,60,60,61,61,62,62,63,63,64,d,65,65,65,65,65,65,66,5y,5y,5y,5y,5y,5z,5z,5z,5z,60,60,61,61,d,62,63,63,d,64,65,65,65,65,65,65,d,d,d,d,5y,5y,d,5z,d,5z,60,60,d,61,d,62,63,63,d,64,65,65,d,65,d,65,66,5y,5y,5y,5y,5y,5z,5z,5z,5z,d,60,61,61,d,62,63,63,d,64,65,65,d,65,65,65,d,5y,5y,5y,5y,d,d,5z,d,5z,60,60,d,61,d,62,63,63,d,64,d,65,d,d,65,65,d,d,d,5y,5y,5y,5z,5z,5z,5z,60,60,61,61,62,62,63,63,64,64,d,65,d,65,65,65,d,5y,5y,5y,5y,d,d,5z,5z,5z,d,60,61,61,d,62,63,63,d,64,d,65,65,65,d,65,66,5y,5y,5y,5y,5y,d,5z,5z,5z,d,60,61,61,62,62,63,63,64,d,d,65,65,65,65,65,67,d,d,5y,5y,d,d,5z,d,d,d,d,d,d,d,d,d,63,d,d,d,65,d,d,d,65,d,68,68,68,68,68,69,69,6a,6a,6a,6b,6c,6c,6c,6c,6d,6d,6d,6d,6e,6e,6e,6e,6e,6e,6f,6g,6g,68,d,68,d,69,6a,6a,6a,6b,d,6c,6c,6c,6d,6d,d,6d,d,6e,6e,6e,d,6e,d,d,d,d,d,d,d,d,d,d,d,d,d,6c,d,d,d,d,d,d,d,6e,d,d,d,6e,d,6h,6h,6h,6i,6i,6j,6j,6k,6k,6l,6l,6m,6m,6n,6o,6p,6p,d,6q,6r,6r,6s,6s,6t,6t,6u,6h,6h,6h,6i,6i,6j,6j,6k,6k,d,6l,d,6m,d,6n,d,6p,d,6q,d,6r,d,d,6t,6t,6u,6h,6h,6h,6i,6i,6j,6j,6k,6k,d,6l,d,6m,d,6n,d,6p,d,6q,d,6r,d,d,d,6t,6u,6h,6h,6h,6i,6i,6j,6j,6k,6k,6l,6l,d,6m,d,6n,6p,6p,d,6q,6r,6r,6s,6s,6t,6t,6u,6h,6h,6h,6i,6i,6j,6j,6k,6k,6l,6l,6m,6m,6n,6n,6p,6p,d,6q,6r,6r,6s,6s,6t,6t,6u,6h,6h,6h,6i,6i,6j,6j,6k,6k,6l,6l,6m,6m,6n,6n,6p,6p,6q,d,6r,6r,6s,6s,6t,6t,6u,6h,6h,6h,6i,6i,6j,6j,6k,6k,6l,6l,6m,6m,d,6n,6p,6p,d,6q,6r,6r,6s,6s,6t,6t,d,d,d,d,6i,6i,d,6j,d,6k,6l,6l,d,6m,d,6n,6p,6p,d,6q,6r,6r,d,6s,d,6t,6u,6h,6h,6h,6i,6i,6j,6j,6k,6k,d,6l,6m,6m,d,6n,6p,6p,d,6q,6r,6r,d,6s,6t,6t,d,6h,6h,6h,6i,d,d,6j,d,6k,6l,6l,d,6m,d,6n,6p,6p,d,6q,d,6r,d,d,6t,6t,d,d,d,6h,6i,6i,6j,6j,6k,6k,6l,6l,6m,6m,6n,6n,6p,6p,6q,6q,d,6r,d,6s,6t,6t,d,6h,6h,6h,6i,d,d,6j,6k,6k,d,6l,6m,6m,d,6n,6p,6p,d,6q,d,6r,6s,6s,d,6t,6u,6h,6h,6h,6i,6i,d,6j,6k,6k,d,6l,6m,6m,6n,6n,6p,6p,6q,d,d,6r,6s,6s,6t,6t,6v,d,d,6h,6i,d,d,6j,d,d,d,d,d,d,d,d,d,6p,d,d,d,6r,d,d,d,6t,d,6w,6w,6w,6w,6w,6x,6y,6z,6z,6z,70,71,71,71,71,72,72,72,72,73,73,73,73,73,73,74,6w,6w,6w,d,6w,d,6y,6z,6z,6z,70,d,71,71,71,72,72,d,72,d,73,73,73,d,73,d,d,d,d,d,d,d,d,d,d,d,d,d,75,d,d,d,d,d,d,d,76,d,d,d,76,d,77,77,77,78,78,79,7a,7b,7b,7c,7c,7d,7d,7e,7e,7f,7f,d,7g,7h,7h,7h,7h,7h,7h,7i,77,77,77,78,78,79,7a,7b,7b,d,7c,d,7d,d,7e,d,7f,d,7g,d,7h,d,d,7h,7h,7i,77,77,77,78,78,79,7a,7b,7b,d,7c,d,7d,d,7e,d,7f,d,7g,d,7h,d,d,d,7h,7i,77,77,77,78,78,79,7a,7b,7b,7c,7c,d,7d,d,7e,7f,7f,d,7g,7h,7h,7h,7h,7h,7h,7i,77,77,77,78,78,79,7a,7b,7b,7c,7c,7d,7d,7e,7e,7f,7f,d,7g,7h,7h,7h,7h,7h,7h,7i,77,77,77,78,78,79,7a,7b,7b,7c,7c,7d,7d,7e,7e,7f,7f,7g,d,7h,7h,7h,7h,7h,7h,7i,77,77,77,78,78,79,7a,7b,7b,7c,7c,7d,7d,d,7e,7f,7f,d,7g,7h,7h,7h,7h,7h,7h,d,d,d,d,78,78,d,7a,d,7b,7c,7c,d,7d,d,7e,7f,7f,d,7g,7h,7h,d,7h,d,7h,7i,77,77,77,78,78,79,7a,7b,7b,d,7c,7d,7d,d,7e,7f,7f,d,7g,7h,7h,d,7h,7h,7h,d,77,77,77,78,d,d,7a,d,7b,7c,7c,d,7d,d,7e,7f,7f,d,7g,d,7h,d,d,7h,7h,d,d,d,77,78,78,79,7a,7b,7b,7c,7c,7d,7d,7e,7e,7f,7f,7g,7g,d,7h,d,7h,7h,7h,d,77,77,77,78,d,d,7a,7b,7b,d,7c,7d,7d,d,7e,7f,7f,d,7g,d,7h,7h,7h,d,7h,7i,77,77,77,78,78,d,7a,7b,7b,d,7c,7d,7d,7e,7e,7f,7f,7g,d,d,7h,7h,7h,7h,7h,7j,d,d,77,78,d,d,7a,d,d,d,d,d,d,d,d,d,7f,d,d,d,7h,d,d,d,7h,d,7k,7k,7k,7k,7k,7l,7m,7n,7n,7n,7o,7p,7p,7p,7p,7q,7q,7q,7q,7r,7r,7r,7r,7r,7r,7s,7t,7t,7t,d,7t,d,7u,7v,7v,7v,7w,d,7x,7x,7x,7y,7y,d,7y,d,7z,7z,7z,d,7z,d,d,d,d,d,d,d,d,d,d,d,d,d,80,d,d,d,d,d,d,d,81,d,d,d,81,d,82,82,82,83,83,84,85,86,86,87,87,88,88,89,89,8a,8a,d,8b,8c,8d,8d,8d,8d,8d,8e,82,82,82,83,83,84,85,86,86,d,87,d,88,d,89,d,8a,d,8b,d,8c,d,d,8c,8c,8f,82,82,82,83,83,84,85,86,86,d,87,d,88,d,89,d,8a,d,8b,d,8c,d,d,d,8c,8f,8g,8g,8g,8h,8h,8i,8j,8k,8k,8l,8l,d,8m,d,8n,8o,8o,d,8p,8q,8q,8q,8q,8q,8q,8r,82,82,82,83,83,84,85,86,86,87,87,88,88,89,89,8a,8a,d,8b,8c,8c,8c,8c,8c,8c,8f,82,82,82,83,83,84,85,86,86,87,87,88,88,89,89,8a,8a,8b,d,8c,8c,8c,8c,8c,8c,8f,82,82,82,83,83,84,85,86,86,87,87,88,88,d,89,8a,8a,d,8b,8c,8c,8c,8c,8c,8c,d,d,d,d,83,83,d,85,d,86,87,87,d,88,d,89,8a,8a,d,8b,8c,8c,d,8c,d,8c,8f,8s,8s,8s,8t,8t,8u,8v,8w,8w,d,8x,8y,8y,d,8z,90,90,d,91,92,92,d,92,92,92,d,8s,8s,8s,8t,d,d,8v,d,8w,8x,8x,d,8y,d,8z,90,90,d,91,d,92,d,d,92,92,d,d,d,8s,8t,8t,8u,8v,8w,8w,8x,8x,8y,8y,8z,8z,90,90,91,91,d,92,d,92,92,92,d,8s,8s,8s,8t,d,d,8v,8w,8w,d,8x,8y,8y,d,8z,90,90,d,91,d,92,92,92,d,92,93,8s,8s,8s,8t,8t,d,8v,8w,8w,d,8x,8y,8y,8z,8z,90,90,91,d,d,92,92,92,92,92,94,d,d,95,96,d,d,97,d,d,d,d,d,d,d,d,d,98,d,d,d,99,d,d,d,99,d,9a,9a,9a,9b,9b,9c,9c,9d,9d,9e,9e,9f,9f,9g,9g,9h,9h,9i,9i,9j,9j,9k,9k,9l,9l,9m,9a,9a,9a,d,9b,d,9c,9d,9d,9e,9e,d,9f,9g,9g,9h,9h,d,9i,d,9j,9k,9k,d,9l,d,d,d,d,d,d,d,d,d,d,d,d,d,9f,d,d,d,d,d,d,d,9j,d,d,d,9l,d,9n,9n,9n,9o,9o,9p,9p,9q,9q,9r,9r,9s,9s,9t,9t,9u,9u,d,9v,9w,9w,9x,9x,9y,9y,9y,9z,9z,9z,a0,a0,a1,a1,a2,a2,d,a3,d,a4,d,a5,d,a6,d,a7,d,a8,d,d,a9,a9,a9,9z,9z,9z,a0,a0,a1,a1,a2,a2,d,a3,d,a4,d,a5,d,a6,d,a7,d,a8,d,d,d,a9,a9,9z,9z,9z,a0,a0,a1,a1,a2,a2,a3,a3,d,a4,d,a5,a6,a6,d,a7,a8,a8,aa,aa,a9,a9,a9,ab,ab,ab,ac,ac,ad,ad,ae,ae,af,af,ag,ag,ah,ah,ai,ai,d,aj,ak,ak,al,al,am,am,am,9z,9z,9z,a0,a0,a1,a1,a2,a2,a3,a3,a4,a4,a5,a5,a6,a6,a7,d,a8,a8,aa,aa,a9,a9,a9,9z,9z,9z,a0,a0,a1,a1,a2,a2,a3,a3,a4,a4,d,a5,a6,a6,d,a7,a8,a8,aa,aa,a9,a9,d,d,d,d,a0,a0,d,a1,d,a2,a3,a3,d,a4,d,a5,a6,a6,d,a7,a8,a8,d,aa,d,a9,a9,9z,9z,9z,a0,a0,a1,a1,a2,a2,d,a3,a4,a4,d,a5,a6,a6,d,a7,a8,a8,d,aa,a9,a9,d,9z,9z,9z,a0,d,d,a1,d,a2,a3,a3,d,a4,d,a5,a6,a6,d,a7,d,a8,d,d,a9,a9,d,d,d,9z,a0,a0,a1,a1,a2,a2,a3,a3,a4,a4,a5,a5,a6,a6,a7,a7,d,a8,d,aa,a9,a9,d,9z,9z,9z,a0,d,d,a1,a2,a2,d,a3,a4,a4,d,a5,a6,a6,d,a7,d,a8,aa,aa,d,a9,a9,9z,9z,9z,a0,a0,d,a1,a2,a2,d,a3,a4,a4,a5,a5,a6,a6,a7,d,d,a8,aa,aa,a9,a9,an,d,d,9z,a0,d,d,a1,d,d,d,d,d,d,d,d,d,a6,d,d,d,a8,d,d,d,a9,d,ao,ao,ap,aq,aq,ar,as,at,at,au,au,av,av,aw,aw,ax,ax,ay,ay,az,az,b0,b0,b1,b1,b2,ao,ao,b3,d,aq,d,as,at,at,au,au,d,av,aw,aw,ax,ax,d,ay,d,az,b0,b0,d,b1,d,d,d,d,d,d,d,d,d,d,d,d,d,av,d,d,d,d,d,d,d,az,d,d,d,b1,d,b4,b4,b4,b5,b5,b6,b6,b7,b7,b8,b8,b9,b9,ba,ba,bb,bb,d,bc,bd,bd,be,be,bf,bf,bg,b4,b4,b4,b5,b5,b6,b6,b7,b7,d,b8,d,b9,d,ba,d,bb,d,bc,d,bd,d,d,bf,bf,bg,b4,b4,b4,b5,b5,b6,b6,b7,bh,d,b8,d,b9,d,ba,d,bb,d,bc,d,bd,d,d,d,bf,bg,b4,b4,b4,b5,b5,b6,b6,b7,b7,b8,b8,d,b9,d,ba,bb,bb,d,bc,bd,bd,be,be,bf,bf,bg,bi,bi,bi,bj,bj,bk,bk,bl,bl,bm,bm,bn,bn,bo,bo,bp,bp,d,bq,br,br,bs,bs,bt,bt,bu,b4,b4,b4,b5,b5,b6,b6,b7,b7,b8,b8,b9,b9,ba,ba,bb,bb,bc,d,bd,bd,be,be,bf,bf,bg,b4,b4,b4,b5,b5,b6,b6,b7,b7,b8,b8,b9,b9,d,ba,bb,bb,d,bc,bd,bd,be,be,bf,bf,d,d,d,d,b5,b5,d,b6,d,b7,b8,b8,d,b9,d,ba,bb,bb,d,bc,bd,bd,d,be,d,bf,bg,bi,bi,bi,bj,bj,bk,bk,bl,bl,d,bm,bn,bn,d,bo,bv,bp,d,bq,br,br,d,bs,bt,bt,d,bi,bi,bi,bj,d,d,bk,d,bl,bm,bm,d,bn,d,bo,bp,bp,d,bq,d,br,d,d,bt,bt,d,d,d,bi,bj,bj,bk,bk,bl,bl,bm,bm,bn,bn,bo,bo,bp,bp,bq,bq,d,br,d,bs,bt,bt,d,bi,bi,bi,bj,d,d,bk,bl,bl,d,bm,bn,bn,d,bo,bp,bp,d,bq,d,br,bs,bs,d,bt,bu,bi,bi,bi,bj,bj,d,bk,bl,bl,d,bm,bn,bn,bo,bo,bp,bp,bq,d,d,br,bs,bs,bt,bt,bw,d,d,b4,b5,d,d,b6,d,d,d,d,d,d,d,d,d,bb,d,d,d,bd,d,d,d,bf,d,bx,bx,bx,bx,bx,bx,bx,by,by,by,bz,bz,bz,bz,bz,c0,c0,c0,c0,c0,c0,c0,c0,c0,c0,c1,c2,c2,c2,d,c2,d,c2,c3,c3,c3,c4,d,c4,c4,c4,c5,c5,d,c5,d,c5,c5,c5,d,c5,d,d,d,d,d,d,d,d,d,d,d,d,d,bz,d,d,d,d,d,d,d,c0,d,d,d,c0,d,c6,c6,c6,c6,c6,c6,c6,c7,c7,c7,c7,c7,c7,c7,c7,c8,c8,d,c8,c8,c8,c8,c8,c8,c8,c9,ca,ca,ca,ca,ca,ca,ca,cb,cb,d,cb,d,cb,d,cb,d,cc,d,cc,d,cc,d,d,cc,cc,cd,c6,c6,c6,c6,c6,c6,c6,c7,c7,d,c7,d,c7,d,c7,d,c8,d,c8,d,c8,d,d,d,c8,c9,ce,ce,ce,ce,ce,ce,ce,cf,cf,cf,cf,d,cf,d,cf,cg,cg,d,cg,cg,cg,cg,cg,cg,cg,ch,c6,c6,c6,c6,c6,c6,c6,c7,c7,c7,c7,c7,c7,c7,c7,c8,c8,d,c8,c8,c8,c8,c8,c8,c8,c9,c6,c6,c6,c6,c6,c6,c6,c7,c7,c7,c7,c7,c7,c7,c7,c8,c8,c8,d,c8,c8,c8,c8,c8,c8,c9,c6,c6,c6,c6,c6,c6,c6,c7,c7,c7,c7,c7,c7,d,c7,c8,c8,d,c8,c8,c8,c8,c8,c8,c8,d,d,d,d,c6,c6,d,c6,d,c7,c7,c7,d,c7,d,c7,c8,c8,d,c8,c8,c8,d,c8,d,c8,c9,ci,ci,ci,ci,ci,ci,ci,cj,cj,d,cj,cj,cj,d,cj,ck,ck,d,ck,ck,ck,d,ck,ck,ck,d,ci,ci,ci,ci,d,d,ci,d,cj,cj,cj,d,cj,d,cj,ck,ck,d,ck,d,ck,d,d,ck,ck,d,d,d,ci,ci,ci,ci,ci,cj,cj,cj,cj,cj,cj,cj,cj,ck,ck,ck,ck,d,ck,d,ck,ck,ck,d,ci,ci,ci,ci,d,d,ci,cj,cj,d,cj,cj,cj,d,cj,ck,ck,d,ck,d,ck,ck,ck,d,ck,cl,ci,ci,ci,ci,ci,d,ci,cj,cj,d,cj,cj,cj,cj,cj,ck,ck,ck,d,d,ck,ck,ck,ck,ck,cm,d,d,ci,ci,d,d,ci,d,d,d,d,d,d,d,d,d,ck,d,d,d,ck,d,d,d,ck,d,cn,cn,cn,cn,cn,cn,cn,co,co,co,cp,cp,cp,cp,cp,cq,cq,cq,cq,cq,cr,cr,cr,cr,cr,cs,cn,cn,cn,d,ct,d,ct,cu,cv,cv,cw,d,cw,cw,cw,cx,cx,d,cx,d,cy,cy,cy,d,cy,d,d,d,d,d,d,d,d,d,d,d,d,d,cp,d,d,d,d,d,d,d,cq,d,d,d,cq,d,cz,cz,cz,cz,d0,d0,d0,d1,d2,d2,d2,d2,d2,d2,d3,d4,d4,d,d4,d4,d4,d4,d4,d4,d4,d5,d6,d6,d6,d6,d7,d7,d7,d8,d9,d,d9,d,d9,d,d9,d,da,d,da,d,da,d,d,da,da,db,cz,cz,cz,cz,d0,d0,d0,d1,d2,d,d2,d,d2,d,d3,d,d4,d,d4,d,d4,d,d,d,d4,d5,cz,cz,cz,cz,dc,dc,dc,d2,dd,dd,dd,d,dd,d,dd,de,de,d,de,de,de,de,de,de,df,dg,cz,cz,cz,cz,d0,d0,d0,d1,d2,d2,d2,d2,d2,d2,d3,d4,d4,d,d4,d4,d4,d4,d4,d4,d4,d5,cz,cz,cz,cz,d0,d0,d0,d1,d2,d2,d2,d2,d2,d2,d2,dh,dh,dh,d,dh,dh,dh,dh,dh,dh,di,cz,cz,cz,cz,d0,d0,d0,d1,d2,d2,d2,d2,d2,d,d2,dh,dh,d,dh,dh,dh,dh,dh,dh,dh,d,d,d,d,cz,d0,d,d0,d,d2,d2,d2,d,d2,d,d2,dh,dh,d,dh,dh,dh,d,dh,d,dh,di,cz,cz,cz,cz,cz,cz,cz,dj,dj,d,dj,dj,dj,d,dj,dk,dk,d,dk,dk,dk,d,dk,dk,dk,d,cz,cz,cz,cz,d,d,cz,d,dj,dj,dj,d,dj,d,dj,dk,dk,d,dk,d,dk,d,d,dk,dk,d,d,d,cz,cz,cz,cz,cz,dj,dj,dj,dj,dj,dj,dj,dj,dk,dk,dk,dk,d,dk,d,dk,dk,dk,d,cz,cz,cz,cz,d,d,cz,dj,dj,d,dj,dj,dj,d,dj,dk,dk,d,dk,d,dk,dk,dk,d,dk,dl,cz,cz,cz,cz,cz,d,cz,dj,dj,d,dj,dj,dj,dj,dj,dk,dk,dk,d,d,dk,dk,dk,dk,dk,dm,d,d,cz,cz,d,d,cz,d,d,d,d,d,d,d,d,d,dk,d,d,d,dk,d,d,d,dk,d,dn,dn,dn,dn,dn,dn,dn,do,do,do,dp,dp,dp,dp,dp,dq,dq,dq,dq,dq,dr,dr,dr,dr,dr,ds,dn,dn,dn,d,dt,d,dt,du,dv,dv,dw,d,dw,dw,dw,dx,dx,d,dx,d,dy,dy,dy,d,dy,d,d,d,d,d,d,d,d,d,d,d,d,d,dp,d,d,d,d,d,d,d,dz,d,d,d,dz,d,e0,e0,e0,e0,e1,e1,e1,e2,e3,e3,e3,e3,e3,e3,e4,e5,e5,d,e5,e5,e5,e5,e5,e5,e6,e7,e8,e8,e8,e8,e9,e9,e9,ea,eb,d,eb,d,eb,d,eb,d,ec,d,ec,d,ec,d,d,ec,ec,ed,ee,ee,ee,ee,ef,ef,ef,eg,eh,d,eh,d,eh,d,eh,d,ei,d,ei,d,ei,d,d,d,ei,ej,e0,e0,e0,e0,ee,ee,ee,e3,eh,eh,ek,d,el,d,em,en,en,d,eo,eo,eo,eo,eo,eo,ep,eq,e0,e0,e0,e0,e1,e1,e1,e2,e3,e3,e3,e3,e3,e3,ea,er,er,d,er,er,er,er,er,er,er,es,e0,e0,e0,e0,e1,e1,e1,e2,e3,e3,e3,e3,e3,e3,e3,et,et,et,d,et,et,et,et,et,et,eu,e0,e0,e0,e0,e1,e1,e1,e2,e3,e3,e3,e3,e3,d,e3,et,et,d,et,et,et,et,et,et,et,d,d,d,d,e0,e1,d,e1,d,e3,e3,e3,d,e3,d,e3,et,et,d,et,et,et,d,et,d,et,eu,ev,ev,ev,ev,ev,ev,ev,ew,ew,d,ew,ew,ew,d,ew,ex,ex,d,ex,ex,ex,d,ex,ex,ex,d,ev,ev,ev,ev,d,d,ev,d,ew,ew,ew,d,ew,d,ew,ex,ex,d,ex,d,ex,d,d,ex,ex,d,d,d,ev,ev,ev,ev,ev,ew,ew,ew,ew,ew,ew,ew,ew,ex,ex,ex,ex,d,ex,d,ex,ex,ex,d,ev,ev,ev,ev,d,d,ev,ew,ew,d,ew,ew,ew,d,ew,ex,ex,d,ex,d,ex,ex,ex,d,ex,ey,ev,ev,ev,ev,ev,d,ev,ew,ew,d,ew,ew,ew,ew,ew,ex,ex,ex,d,d,ex,ex,ex,ex,ex,ez,d,d,e0,e0,d,d,e0,d,d,d,d,d,d,d,d,d,f0,d,d,d,f0,d,d,d,f0,d,9a,9a,9a,9b,9b,9c,9c,9d,9d,9e,9e,9f,9f,9g,9g,9h,9h,9i,9i,9j,9j,9k,9k,9l,9l,9m,9a,9a,9a,d,9b,d,9c,9d,9d,9e,9e,d,9f,9g,9g,9h,9h,d,9i,d,9j,9k,9k,d,9l,d,d,d,d,d,d,d,d,d,d,d,d,d,9f,d,d,d,d,d,d,d,9j,d,d,d,9l,d,9n,9n,9n,9o,9o,9p,9p,9q,9q,9r,9r,9s,9s,9t,9t,9u,9u,d,9v,9w,9w,9x,9x,9y,9y,9y,9z,9z,9z,a0,a0,a1,a1,a2,a2,d,a3,d,a4,d,a5,d,a6,d,a7,d,a8,d,d,a9,a9,a9,9z,9z,9z,a0,a0,a1,a1,a2,a2,d,a3,d,a4,d,a5,d,a6,d,a7,d,a8,d,d,d,a9,a9,9z,9z,9z,a0,a0,a1,a1,a2,a2,a3,a3,d,a4,d,a5,a6,a6,d,a7,a8,a8,aa,aa,a9,a9,a9,ab,ab,ab,ac,ac,ad,ad,ae,ae,af,af,ag,ag,ah,ah,ai,ai,d,aj,ak,ak,al,al,am,am,am,9z,9z,9z,a0,a0,a1,a1,a2,a2,a3,a3,a4,a4,a5,a5,a6,a6,a7,d,a8,a8,aa,aa,a9,a9,a9,9z,9z,9z,a0,a0,a1,a1,a2,a2,a3,a3,a4,a4,d,a5,a6,a6,d,a7,a8,a8,aa,aa,a9,a9,d,d,d,d,a0,a0,d,a1,d,a2,a3,a3,d,a4,d,a5,a6,a6,d,a7,a8,a8,d,aa,d,a9,a9,9z,9z,9z,a0,a0,a1,a1,a2,a2,d,a3,a4,a4,d,a5,a6,a6,d,a7,a8,a8,d,aa,a9,a9,d,9z,9z,9z,a0,d,d,a1,d,a2,a3,a3,d,a4,d,a5,a6,a6,d,a7,d,a8,d,d,a9,a9,d,d,d,9z,a0,a0,a1,a1,a2,a2,a3,a3,a4,a4,a5,a5,a6,a6,a7,a7,d,a8,d,aa,a9,a9,d,9z,9z,9z,a0,d,d,a1,a2,a2,d,a3,a4,a4,d,a5,a6,a6,d,a7,d,a8,aa,aa,d,a9,a9,9z,9z,9z,a0,a0,d,a1,a2,a2,d,a3,a4,a4,a5,a5,a6,a6,a7,d,d,a8,aa,aa,a9,a9,an,d,d,9z,a0,d,d,a1,d,d,d,d,d,d,d,d,d,a6,d,d,d,a8,d,d,d,a9,d,ao,ao,ap,aq,aq,ar,as,at,at,au,au,av,av,aw,aw,ax,ax,ay,ay,az,az,b0,b0,b1,b1,b2,ao,ao,ap,d,aq,d,as,at,at,au,au,d,av,aw,aw,ax,ax,d,ay,d,az,b0,b0,d,b1,d,d,d,d,d,d,d,d,d,d,d,d,d,av,d,d,d,d,d,d,d,az,d,d,d,b1,d,b4,b4,b4,b5,b5,b6,b6,b7,b7,b8,b8,b9,b9,ba,ba,bb,bb,d,bc,bd,bd,be,be,bf,bf,bg,b4,b4,b4,b5,b5,b6,b6,b7,b7,d,b8,d,b9,d,ba,d,bb,d,bc,d,bd,d,d,bf,bf,bg,b4,b4,b4,b5,b5,b6,b6,b7,b7,d,b8,d,b9,d,ba,d,bb,d,bc,d,bd,d,d,d,bf,bg,b4,b4,b4,b5,b5,b6,b6,b7,b7,b8,b8,d,b9,d,ba,bb,bb,d,bc,bd,bd,be,be,bf,bf,bg,bi,bi,bi,bj,bj,bk,bk,bl,bl,bm,bm,bn,bn,bo,bo,bp,bp,d,bq,br,br,bs,bs,bt,bt,bu,b4,b4,b4,b5,b5,b6,b6,b7,b7,b8,b8,b9,b9,ba,ba,bb,bb,bc,d,bd,bd,be,be,bf,bf,bg,b4,b4,b4,b5,b5,b6,b6,b7,b7,b8,b8,b9,b9,d,ba,bb,bb,d,bc,bd,bd,be,be,bf,bf,d,d,d,d,b5,b5,d,b6,d,b7,b8,b8,d,b9,d,ba,bb,bb,d,bc,bd,bd,d,be,d,bf,bg,bi,bi,bi,bj,bj,bk,bk,bl,bl,d,bm,bn,bn,d,bo,bp,bp,d,bq,br,br,d,bs,bt,bt,d,bi,bi,bi,bj,d,d,bk,d,bl,bm,bm,d,bn,d,bo,bp,bp,d,bq,d,br,d,d,bt,bt,d,d,d,bi,bj,bj,bk,bk,bl,bl,bm,bm,bn,bn,bo,bo,bp,bp,bq,bq,d,br,d,bs,bt,bt,d,bi,bi,bi,bj,d,d,bk,bl,bl,d,bm,bn,bn,d,bo,bp,bp,d,bq,d,br,bs,bs,d,bt,bu,bi,bi,bi,bj,bj,d,bk,bl,bl,d,bm,bn,bn,bo,bo,bp,bp,bq,d,d,br,bs,bs,bt,bt,bw,d,d,b4,b5,d,d,b6,d,d,d,d,d,d,d,d,d,bb,d,d,d,bd,d,d,d,bf,d,bx,bx,bx,bx,bx,bx,bx,by,by,by,bz,bz,bz,bz,bz,c0,c0,c0,c0,c0,c0,c0,c0,c0,c0,c1,c2,c2,c2,d,c2,d,c2,c3,c3,c3,c4,d,c4,c4,c4,c5,c5,d,c5,d,c5,c5,c5,d,c5,d,d,d,d,d,d,d,d,d,d,d,d,d,bz,d,d,d,d,d,d,d,c0,d,d,d,c0,d,c6,c6,c6,c6,c6,c6,c6,c7,c7,c7,c7,c7,c7,c7,c7,c8,c8,d,c8,c8,c8,c8,c8,c8,c8,c9,ca,ca,ca,ca,ca,ca,ca,cb,cb,d,cb,d,cb,d,cb,d,cc,d,cc,d,cc,d,d,cc,cc,cd,c6,c6,c6,c6,c6,c6,c6,c7,c7,d,c7,d,c7,d,c7,d,c8,d,c8,d,c8,d,d,d,c8,c9,ce,ce,ce,ce,ce,ce,ce,cf,cf,cf,cf,d,cf,d,cf,cg,cg,d,cg,cg,cg,cg,cg,cg,cg,ch,c6,c6,c6,c6,c6,c6,c6,c7,c7,c7,c7,c7,c7,c7,c7,c8,c8,d,c8,c8,c8,c8,c8,c8,c8,c9,c6,c6,c6,c6,c6,c6,c6,c7,c7,c7,c7,c7,c7,c7,c7,c8,c8,c8,d,c8,c8,c8,c8,c8,c8,c9,c6,c6,c6,c6,c6,c6,c6,c7,c7,c7,c7,c7,c7,d,c7,c8,c8,d,c8,c8,c8,c8,c8,c8,c8,d,d,d,d,c6,c6,d,c6,d,c7,c7,c7,d,c7,d,c7,c8,c8,d,c8,c8,c8,d,c8,d,c8,c9,ci,ci,ci,ci,ci,ci,ci,cj,cj,d,cj,cj,cj,d,cj,ck,ck,d,ck,ck,ck,d,ck,ck,ck,d,ci,ci,ci,ci,d,d,ci,d,cj,cj,cj,d,cj,d,cj,ck,ck,d,ck,d,ck,d,d,ck,ck,d,d,d,ci,ci,ci,ci,ci,cj,cj,cj,cj,cj,cj,cj,cj,ck,ck,ck,ck,d,ck,d,ck,ck,ck,d,ci,ci,ci,ci,d,d,ci,cj,cj,d,cj,cj,cj,d,cj,ck,ck,d,ck,d,ck,ck,ck,d,ck,cl,ci,ci,ci,ci,ci,d,ci,cj,cj,d,cj,cj,cj,cj,cj,ck,ck,ck,d,d,ck,ck,ck,ck,ck,cm,d,d,ci,ci,d,d,ci,d,d,d,d,d,d,d,d,d,ck,d,d,d,ck,d,d,d,ck,d,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,4z,4z,4z,50,50,51,51,52,52,53,53,54,54,55,55,56,56,57,57,58,58,59,59,5a,5a,5b,4z,4z,4z,d,50,d,51,52,52,53,53,d,54,55,55,56,56,d,57,d,58,59,59,d,5a,d,d,d,d,d,d,d,d,d,d,d,d,d,54,d,d,d,d,d,d,d,58,d,d,d,5a,d,4z,4z,4z,50,50,5c,5c,5d,5d,5e,5e,5f,5f,5g,5g,5h,5h,d,5i,5j,5j,5k,5k,5l,5l,5l,4z,4z,4z,50,50,5c,5c,5d,5d,d,5e,d,5f,d,5g,d,5h,d,5i,d,5j,d,d,5l,5l,5l,4z,4z,4z,50,50,5c,5c,5d,5d,d,5e,d,5f,d,5g,d,5h,d,5i,d,5j,d,d,d,5l,5l,4z,4z,4z,50,50,5c,5c,5d,5d,5e,5e,d,5f,d,5g,5h,5h,d,5i,5j,5j,5k,5k,5l,5l,5l,4z,4z,4z,50,50,5c,5c,5d,5d,5e,5e,5f,5f,5g,5g,5h,5h,d,5i,5j,5j,5k,5k,5l,5l,5l,4z,4z,4z,50,50,5c,5c,5d,5d,5e,5e,5f,5f,5g,5g,5h,5h,5i,d,5j,5j,5k,5k,5l,5l,5l,4z,4z,4z,50,50,5c,5c,5d,5d,5e,5e,5f,5f,d,5g,5h,5h,d,5i,5j,5j,5k,5k,5l,5l,d,d,d,d,50,50,d,5c,d,5d,5e,5e,d,5f,d,5g,5h,5h,d,5i,5j,5j,d,5k,d,5l,5l,4z,4z,4z,50,50,5c,5c,5d,5d,d,5e,5f,5f,d,5g,5h,5h,d,5i,5j,5j,d,5k,5l,5l,d,4z,4z,4z,50,d,d,5c,d,5d,5e,5e,d,5f,d,5g,5h,5h,d,5i,d,5j,d,d,5l,5l,d,d,d,4z,50,50,5c,5c,5d,5d,5e,5e,5f,5f,5g,5g,5h,5h,5i,5i,d,5j,d,5k,5l,5l,d,4z,4z,4z,50,d,d,5c,5d,5d,d,5e,5f,5f,d,5g,5h,5h,d,5i,d,5j,5k,5k,d,5l,5l,4z,4z,4z,50,50,d,5c,5d,5d,d,5e,5f,5f,5g,5g,5h,5h,5i,d,d,5j,5k,5k,5l,5l,5m,d,d,4z,50,d,d,5c,d,d,d,d,d,d,d,d,d,5h,d,d,d,5j,d,d,d,5l,d,5n,5n,5n,5n,5n,5o,5o,5p,5p,5q,5q,5r,5r,5s,5s,5t,5t,5u,5u,5v,5v,5w,5w,5w,5w,5x,5n,5n,5n,d,5n,d,5o,5p,5p,5q,5q,d,5r,5s,5s,5t,5t,d,5u,d,5v,5w,5w,d,5w,d,d,d,d,d,d,d,d,d,d,d,d,d,5r,d,d,d,d,d,d,d,5v,d,d,d,5w,d,5y,5y,5y,5y,5y,5z,5z,5z,5z,60,60,61,61,62,62,63,63,d,64,65,65,65,65,65,65,66,5y,5y,5y,5y,5y,5z,5z,5z,5z,d,60,d,61,d,62,d,63,d,64,d,65,d,d,65,65,66,5y,5y,5y,5y,5y,5z,5z,5z,5z,d,60,d,61,d,62,d,63,d,64,d,65,d,d,d,65,66,5y,5y,5y,5y,5y,5z,5z,5z,5z,60,60,d,61,d,62,63,63,d,64,65,65,65,65,65,65,66,5y,5y,5y,5y,5y,5z,5z,5z,5z,60,60,61,61,62,62,63,63,d,64,65,65,65,65,65,65,66,5y,5y,5y,5y,5y,5z,5z,5z,5z,60,60,61,61,62,62,63,63,64,d,65,65,65,65,65,65,66,5y,5y,5y,5y,5y,5z,5z,5z,5z,60,60,61,61,d,62,63,63,d,64,65,65,65,65,65,65,d,d,d,d,5y,5y,d,5z,d,5z,60,60,d,61,d,62,63,63,d,64,65,65,d,65,d,65,66,5y,5y,5y,5y,5y,5z,5z,5z,5z,d,60,61,61,d,62,63,63,d,64,65,65,d,65,65,65,d,5y,5y,5y,5y,d,d,5z,d,5z,60,60,d,61,d,62,63,63,d,64,d,65,d,d,65,65,d,d,d,5y,5y,5y,5z,5z,5z,5z,60,60,61,61,62,62,63,63,64,64,d,65,d,65,65,65,d,5y,5y,5y,5y,d,d,5z,5z,5z,d,60,61,61,d,62,63,63,d,64,d,65,65,65,d,65,66,5y,5y,5y,5y,5y,d,5z,5z,5z,d,60,61,61,62,62,63,63,64,d,d,65,65,65,65,65,67,d,d,5y,5y,d,d,5z,d,d,d,d,d,d,d,d,d,63,d,d,d,65,d,d,d,65,d,68,68,68,68,68,69,69,6a,6a,6a,6b,6c,6c,6c,6c,6d,6d,6d,6d,6e,6e,6e,6e,6e,6e,6f,68,68,68,d,68,d,69,6a,6a,6a,6b,d,6c,6c,6c,6d,6d,d,6d,d,6e,6e,6e,d,6e,d,d,d,d,d,d,d,d,d,d,d,d,d,6c,d,d,d,d,d,d,d,6e,d,d,d,6e,d,6h,6h,6h,6i,6i,6j,6j,6k,6k,6l,6l,f1,6m,6n,6n,6p,6p,d,6q,6r,6r,6s,6s,6t,6t,6u,6h,6h,6h,6i,6i,6j,6j,6k,6k,d,6l,d,6m,d,6n,d,6p,d,6q,d,6r,d,d,6t,6t,6u,6h,6h,6h,6i,6i,6j,6j,6k,6k,d,6l,d,6m,d,6n,d,6p,d,6q,d,6r,d,d,d,6t,6u,6h,6h,6h,6i,6i,6j,6j,6k,6k,6l,6l,d,6m,d,6n,6p,6p,d,6q,6r,6r,6s,6s,6t,6t,6u,6h,6h,6h,6i,6i,6j,6j,6k,6k,6l,6l,6m,6m,6n,6n,6p,6p,d,6q,6r,6r,6s,6s,6t,6t,6u,6h,6h,6h,6i,6i,6j,6j,6k,6k,6l,6l,6m,6m,6n,6n,6p,6p,6q,d,6r,6r,6s,6s,6t,6t,6u,6h,6h,6h,6i,6i,6j,6j,6k,6k,6l,6l,6m,6m,d,6n,6p,6p,d,6q,6r,6r,6s,6s,6t,6t,d,d,d,d,6i,6i,d,6j,d,6k,6l,6l,d,6m,d,6n,6p,6p,d,6q,6r,6r,d,6s,d,6t,6u,6h,6h,6h,6i,6i,6j,6j,6k,6k,d,6l,6m,6m,d,6n,6p,6p,d,6q,6r,6r,d,6s,6t,6t,d,6h,6h,6h,6i,d,d,6j,d,6k,6l,6l,d,6m,d,6n,6p,6p,d,6q,d,6r,d,d,6t,6t,d,d,d,6h,6i,6i,6j,6j,6k,6k,6l,6l,6m,6m,6n,6n,6p,6p,6q,6q,d,6r,d,6s,6t,6t,d,6h,6h,6h,6i,d,d,6j,6k,6k,d,6l,6m,6m,d,6n,6p,6p,d,6q,d,6r,6s,6s,d,6t,6u,6h,6h,6h,6i,6i,d,6j,6k,6k,d,6l,6m,6m,6n,6n,6p,6p,6q,d,d,6r,6s,6s,6t,6t,6v,d,d,6h,6i,d,d,6j,d,d,d,d,d,d,d,d,d,6p,d,d,d,6r,d,d,d,6t,d,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-","B":[0,9,10,19,20,29,30,39,40,49,50,59,60,69,70,79,80,89,90,99,100,109,110,119,200,250],"OG":{"RED":{"RARE":[0.1,0.01],"EPIC":[0.1,0.01],"UNIQUE":[0.1,0.01],"LEGENDARY":[0.1,0.01]},"POTENTIAL":{"RARE":[0.2,0.05],"EPIC":[0.2,0.05],"UNIQUE":[0.2,0.05],"LEGENDARY":[0.2,0.05]},"ADDI":{"RARE":[0.019608,0.019608],"EPIC":[0.047619,0.047619],"UNIQUE":[0.019608,0.019608],"LEGENDARY":[0.004975,0.004975]},"ADDI_POTENTIAL":{"RARE":[0.019608,0.019608],"EPIC":[0.047619,0.047619],"UNIQUE":[0.019608,0.019608],"LEGENDARY":[0.004975,0.004975]},"STRANGE":{"RARE":[0.000999,0.000999],"EPIC":[0.009901,0.009901]},"MASTER":{"RARE":[0.166667,0.166667],"EPIC":[0.047619,0.047619],"UNIQUE":[0.011858,0.011858]},"ARTISAN":{"RARE":[0.166667,0.166667],"EPIC":[0.079994,0.079994],"UNIQUE":[0.016959,0.016959],"LEGENDARY":[0.001996,0.001996]},"STRANGE_ADDI":{"RARE":[0.019608,0.019608],"EPIC":[0.004,0.004]}},"GU":{"RED|RARE":{"ceil":25,"probability":0.060000002444},"RED|EPIC":{"ceil":83,"probability":0.018},"RED|UNIQUE":{"ceil":500,"probability":0.003},"POTENTIAL|RARE":{"ceil":10,"probability":0.150000001275},"POTENTIAL|EPIC":{"ceil":42,"probability":0.035},"POTENTIAL|UNIQUE":{"ceil":107,"probability":0.014},"ADDI|RARE":{"ceil":31,"probability":0.047619},"ADDI|EPIC":{"ceil":76,"probability":0.019608},"ADDI|UNIQUE":{"ceil":214,"probability":0.007},"ADDI_POTENTIAL|RARE":{"ceil":62,"probability":0.02381},"ADDI_POTENTIAL|EPIC":{"ceil":152,"probability":0.009804},"ADDI_POTENTIAL|UNIQUE":{"ceil":214,"probability":0.007},"STRANGE|RARE":{"probability":0.009901},"MASTER|RARE":{"probability":0.047619},"MASTER|EPIC":{"probability":0.011858},"ARTISAN|RARE":{"probability":0.079994},"ARTISAN|EPIC":{"probability":0.016959},"ARTISAN|UNIQUE":{"probability":0.001996},"STRANGE_ADDI|RARE":{"probability":0.004}},"EQ":["무기","보조무기","엠블렘","모자","상의","하의","장갑","신발","망토","벨트","어깨장식","얼굴장식","눈장식","귀고리","반지","펜던트","하트"],"MESU_EQ":["무기","보조무기(포스실드, 소울링 제외)","엠블렘","모자","상의","하의","장갑","신발","망토","벨트","어깨장식","얼굴장식","눈장식","귀고리","반지","펜던트","기계심장"],"FAM":[["RED","POTENTIAL"],["ADDI","ADDI_POTENTIAL"],["ARTISAN","MASTER"],["STRANGE"],["STRANGE_ADDI"]]};
  var POT = (function () {
    var P = POT_PACK;
    var GRADE_KEYS = ["RARE", "EPIC", "UNIQUE", "LEGENDARY"];
    var GRADE_NM = { RARE: "레어", EPIC: "에픽", UNIQUE: "유니크", LEGENDARY: "레전드리" };
    var GR_PACK = ["NORMAL", "RARE", "EPIC", "UNIQUE", "LEGENDARY"];
    var METHODS = [
      { k: "RED", n: "레드 큐브", ico: "🟥", fam: 0 },
      { k: "POTENTIAL", n: "잠재능력 재설정/블랙 큐브", ico: "🔮", fam: 0 },
      { k: "ADDI", n: "에디셔널 큐브/화이트 에디셔널 큐브", ico: "🟩", fam: 1 },
      { k: "ADDI_POTENTIAL", n: "에디셔널 잠재능력 재설정", ico: "🍀", fam: 1 },
      { k: "STRANGE", n: "수상한 큐브", ico: "⬜", fam: 3 },
      { k: "MASTER", n: "실버 큐브/장인의 큐브", ico: "🟨", fam: 2 },
      { k: "ARTISAN", n: "골드 큐브/명장의 큐브", ico: "🟧", fam: 2 },
      { k: "STRANGE_ADDI", n: "브론즈 에디셔널 큐브/수상한 에디셔널 큐브", ico: "🟫", fam: 4 }
    ];
    var MBY = {}; (function () { for (var i = 0; i < METHODS.length; i++) MBY[METHODS[i].k] = METHODS[i]; })();
    var R_ALLOW = {
      RED: ["RARE", "EPIC", "UNIQUE"], POTENTIAL: ["RARE", "EPIC", "UNIQUE"],
      ADDI: ["RARE", "EPIC", "UNIQUE"], ADDI_POTENTIAL: ["RARE", "EPIC", "UNIQUE"],
      STRANGE: ["RARE"], MASTER: ["RARE", "EPIC"], ARTISAN: ["RARE", "EPIC", "UNIQUE"], STRANGE_ADDI: ["RARE"]
    };
    var D_ALLOW = {
      RED: ["RARE", "EPIC", "UNIQUE", "LEGENDARY"], POTENTIAL: ["RARE", "EPIC", "UNIQUE", "LEGENDARY"],
      ADDI: ["RARE", "EPIC", "UNIQUE", "LEGENDARY"], ADDI_POTENTIAL: ["RARE", "EPIC", "UNIQUE", "LEGENDARY"],
      STRANGE: ["RARE", "EPIC"], MASTER: ["RARE", "EPIC", "UNIQUE"],
      ARTISAN: ["RARE", "EPIC", "UNIQUE", "LEGENDARY"], STRANGE_ADDI: ["RARE", "EPIC"]
    };
    var ADDI_M = { ADDI: 1, ADDI_POTENTIAL: 1, STRANGE_ADDI: 1 };
    var STAT_NM = {
      "STR%": "STR %", "DEX%": "DEX %", "INT%": "INT %", "LUK%": "LUK %", "HP%": "최대 HP %", "공%": "공격력 %", "마%": "마력 %",
      "뎀%": "데미지", "올%": "올스탯 %", "방무": "방어율 무시", "보공": "보스 몬스터 데미지", "크뎀": "크리티컬 데미지", "크확": "크리티컬 확률",
      "쿨감": "재사용 대기시간(초)", "드롭": "아이템 드롭률", "메획": "메소 획득량",
      "STR9": "9레벨당 STR", "DEX9": "9레벨당 DEX", "INT9": "9레벨당 INT", "LUK9": "9레벨당 LUK",
      "STR": "STR", "DEX": "DEX", "INT": "INT", "LUK": "LUK", "HP": "최대 HP", "공": "공격력", "마": "마력", "올F": "올스탯"
    };
    function pLabel(c, v) {
      var PNM = { "STR%": "STR", "DEX%": "DEX", "INT%": "INT", "LUK%": "LUK", "HP%": "최대 HP", "공%": "공격력", "마%": "마력", "뎀%": "데미지", "올%": "올스탯", "크뎀": "크리티컬 데미지", "크확": "크리티컬 확률", "드롭": "아이템 드롭률", "메획": "메소 획득량" };
      switch (c) {
        case "STR%": case "DEX%": case "INT%": case "LUK%": case "HP%": case "공%": case "마%": case "뎀%": case "올%": case "크뎀": case "크확": case "드롭": case "메획":
          return PNM[c] + " +" + v + "%";
        case "방무": return "몬스터 방어율 무시 +" + v + "%";
        case "보공": return "보스 몬스터 공격 시 데미지 +" + v + "%";
        case "쿨감": return "모든 스킬 재사용 대기시간 -" + v + "초";
        case "STR9": case "DEX9": case "INT9": case "LUK9": return "캐릭터 기준 9레벨 당 " + c.slice(0, 3) + " +" + v;
        case "STR": case "DEX": case "INT": case "LUK": case "HP": case "공": case "마": case "올F": return (c === "HP" ? "최대 HP" : (c === "공" ? "공격력" : (c === "마" ? "마력" : (c === "올F" ? "올스탯" : c)))) + " +" + v;
      }
      return c + " +" + v;
    }
    /* U 압축 해제 */
    var UT = [];
    (function () {
      var arr = P.U.split(";"), i, j;
      for (i = 0; i < arr.length; i++) {
        var s = arr[i].split("|"), D = Number(s[0]), items = [];
        if (s[1]) {
          var its = s[1].split(",");
          for (j = 0; j < its.length; j++) { var a = its[j].split("."); items.push({ c: P.codes[Number(a[0])], v: Number(a[1]), w: Number(a[2]) }); }
        }
        UT.push({ D: D, items: items, junk: Number(s[2]), excl: Number(s[3]) });
      }
    })();
    var MAP = P.M.split(",");
    var BIDX = {}; (function () { for (var i = 0; i < P.B.length; i++) BIDX[String(P.B[i])] = i; })();
    function bucketOf(level) {
      var e = Math.round(Number(level)); if (!isFinite(e)) e = 200; e = Math.max(0, Math.min(350, e));
      if (e === 0) return 9;
      if (e < 120) return e % 10 === 0 ? e : 10 * Math.floor(e / 10) + 9;
      if (e <= 200) return 200;
      return 250;
    }
    function tableOf(methodK, grade, eqIdx, level) {
      var m = MBY[methodK]; if (!m) return null;
      var gi = GR_PACK.indexOf(grade); if (gi < 0) return null;
      var b = bucketOf(level), li = BIDX[String(b)]; if (li === undefined) return null;
      var idx = ((m.fam * 5 + gi) * 17 + eqIdx) * 26 + li;
      var code = MAP[idx]; if (!code || code === "-") return null;
      return UT[parseInt(code, 36)];
    }
    function ogOf(methodK, grade) { var g = P.OG[methodK]; if (!g || !g[grade]) return null; return g[grade]; }
    function methodAllowed(mk, grade, aim, type) {
      if (type === "ADDI" && !ADDI_M[mk]) return false;
      if (type === "COMMON" && ADDI_M[mk]) return false;
      var arr = (aim === "GRADE_UP") ? R_ALLOW[mk] : D_ALLOW[mk];
      return !!arr && arr.indexOf(grade) >= 0;
    }
    /* 라인별 확률 풀 — line1: 현재 등급만 / line2·3: 하위 등급(정옵)+현재 등급(이탈) 혼합 */
    function buildPools(methodK, grade, eqIdx, level) {
      var m = MBY[methodK]; if (!m) return null;
      var gi = GR_PACK.indexOf(grade); if (gi < 1) return null;
      var tCur = tableOf(methodK, grade, eqIdx, level), tLow = tableOf(methodK, GR_PACK[gi - 1], eqIdx, level);
      if (!tCur || !tLow) return null;
      var og = ogOf(methodK, grade) || [0.1, 0.01];
      var pools = [[], [], []];
      function pushLine(line, tCurE, tLowE, cp, lp) {
        var out = [], i, it, tot = 0;
        function remap(tbl, fac, kind) {
          if (!tbl) return;
          for (i = 0; i < tbl.items.length; i++) {
            it = tbl.items[i]; var e = { c: it.c, v: it.v, prob: (it.w / tbl.D) * fac, k: kind };
            if (!(e.prob > 0)) continue;
            out.push(e); tot += e.prob;
          }
        }
        remap(tLowE, lp || 0, "l");
        remap(tCurE, cp, "c");
        var jc = tCurE ? (tCurE.junk / tCurE.D) * cp : 0;
        var jl = (tLowE && lp) ? (tLowE.junk / tLowE.D) * lp : 0;
        var ex = (tCurE ? (tCurE.excl / tCurE.D) * cp : 0) + ((tLowE && lp) ? (tLowE.excl / tLowE.D) * lp : 0);
        var junkP = jc + jl;
        if (line > 0 && ex > 0 && ex < 0.999) { var f = 1 / (1 - ex); for (var q = 0; q < out.length; q++) out[q].prob *= f; tot *= f; junkP *= f; }
        if (junkP > 0) out.push({ c: null, v: 0, prob: junkP, k: "j" });
        pools[line] = out;
      }
      pushLine(0, tCur, null, 1, 0);
      pushLine(1, tCur, tLow, og[0], 1 - og[0]);
      pushLine(2, tCur, tLow, og[1], 1 - og[1]);
      return { pools: pools, tCur: tCur, tLow: tLow, og: og };
    }
    function poolOptionList(pool, line, lowerFirst) {
      var seen = {}, out = [], i, e;
      var entries = pool;
      if (lowerFirst) entries = pool.slice(0).sort(function (a, b) { return (a.k === "l" ? 0 : 1) - (b.k === "l" ? 0 : 1); });
      for (i = 0; i < entries.length; i++) {
        e = entries[i]; if (!e.c) continue;
        var key = e.c + "|" + e.v; if (seen[key]) continue; seen[key] = 1;
        out.push({ c: e.c, v: e.v, key: key, label: pLabel(e.c, e.v), kind: e.k });
      }
      return out;
    }
    function mainPctCode() {
      try {
        var dk = root.DK, stt = dk && dk.state, d = stt && stt.data;
        var cls = String((d && (d.job || (d.basic && d.basic.character_class))) || "").trim();
        var mp = dk.mainStatPair ? dk.mainStatPair(cls) : { mainName: "STR" };
        var nm = mp.mainName;
        if (nm === "STR") return "STR%"; if (nm === "DEX") return "DEX%"; if (nm === "INT") return "INT%"; if (nm === "LUK") return "LUK%";
        if (nm === "HP") return "HP%"; if (nm === "STR+DEX+LUK") return "STR%";
      } catch (e) {}
      return "STR%";
    }
    function prefOrder(equipIdx, mainCode) {
      var eq = P.EQ[equipIdx] || "";
      var top;
      if (eq === "무기" || eq === "보조무기") top = ["보공", "공%", "마%", "방무", "뎀%"];
      else if (eq === "엠블렘") top = ["공%", "마%", "방무", "뎀%"];
      else if (eq === "모자") top = ["쿨감", "STR9", "DEX9", "INT9", "LUK9"];
      else if (eq === "장갑") top = ["크뎀"];
      else top = [mainCode, "올%"];
      var rest = ["보공", "공%", "마%", "방무", "뎀%", "크뎀", "크확", "쿨감", "메획", "드롭", "STR%", "DEX%", "INT%", "LUK%", "올%", "HP%", "STR9", "DEX9", "INT9", "LUK9", "공", "마", "STR", "DEX", "INT", "LUK", "HP", "올F"];
      var order = top.slice(0);
      if (eq !== "무기" && eq !== "보조무기" && eq !== "엠블렘" && eq !== "모자" && eq !== "장갑") {
        order = order.concat(["보공", "공%", "마%", "방무", "뎀%", "크뎀", "크확", "쿨감", "메획", "드롭", "HP%", "STR9", "DEX9", "INT9", "LUK9", "공", "마", "STR", "DEX", "INT", "LUK", "HP", "올F"]);
      } else if (eq === "모자") {
        order = order.concat(["STR%", "DEX%", "INT%", "LUK%", "올%", "보공", "공%", "마%", "방무", "뎀%", "크뎀", "크확", "메획", "드롭", "공", "마", "STR", "DEX", "INT", "LUK", "HP%", "HP", "올F"]);
      } else if (eq === "장갑") {
        order = order.concat([mainCode, "올%", "STR%", "DEX%", "INT%", "LUK%", "보공", "공%", "마%", "방무", "뎀%", "크확", "메획", "드롭", "공", "마", "STR", "DEX", "INT", "LUK", "HP%", "HP", "STR9", "DEX9", "INT9", "LUK9", "올F"]);
      } else {
        order = order.concat(["STR%", "DEX%", "INT%", "LUK%", "HP%", "보공", "공%", "마%", "방무", "뎀%", "크뎀", "크확", "쿨감", "메획", "드롭", "STR9", "DEX9", "INT9", "LUK9", "공", "마", "STR", "DEX", "INT", "LUK", "HP", "올F"]);
      }
      var seen = {}, uniq = [];
      for (var i = 0; i < order.length; i++) if (!seen[order[i]]) { seen[order[i]] = 1; uniq.push(order[i]); }
      return uniq;
    }
    function sortOpts(list, equipIdx, mainCode) {
      var ord = prefOrder(equipIdx, mainCode);
      function rk(c) { var i = ord.indexOf(c); return i < 0 ? 999 : i; }
      return list.slice(0).sort(function (a, b) {
        var ra = rk(a.c), rb = rk(b.c); if (ra !== rb) return ra - rb;
        if (a.kind !== b.kind) return 0;
        return b.v - a.v;
      });
    }
    /* CSV 수집: 각 라인 풀의 가능한 값(코드별)로 합산 최소값 목록 계산 */
    function sumThresholds(pools, code) {
      var vals = [[], [], []], i, l, e, seen, v;
      for (l = 0; l < 3; l++) {
        seen = {};
        for (i = 0; i < pools[l].length; i++) {
          e = pools[l][i]; if (!e.c) continue;
          var hit = (e.c === code) || ((code === "STR%" || code === "DEX%" || code === "INT%" || code === "LUK%") && e.c === "올%");
          if (!hit) continue;
          var key = String(e.v); if (!seen[key]) { seen[key] = 1; vals[l].push(e.v); }
        }
      }
      var sums = {}, out = [];
      if (!vals[0].length || !vals[1].length || !vals[2].length) return [];
      if (code === "방무") {
        var all = [0];
        for (l = 0; l < 3; l++) {
          var nx = [];
          for (var a = 0; a < all.length; a++) for (var b = 0; b < vals[l].length; b++) {
            var cmb = 100 * (1 - (1 - all[a] / 100) * (1 - vals[l][b] / 100));
            nx.push(Math.round(cmb * 100) / 100);
          }
          all = nx;
        }
        for (i = 0; i < all.length; i++) sums[String(all[i])] = all[i];
      } else {
        for (var x = 0; x < vals[0].length; x++) for (var y = 0; y < vals[1].length; y++) for (var z = 0; z < vals[2].length; z++) {
          var s = vals[0][x] + vals[1][y] + vals[2][z];
          sums[String(s)] = s;
        }
      }
      for (var k in sums) if (Object.prototype.hasOwnProperty.call(sums, k) && sums[k] > 0) out.push(sums[k]);
      out.sort(function (a, b) { return a - b; });
      return out;
    }
    function statCodesOf(pools) {
      var seen = {}, out = [], i, l, e;
      for (l = 0; l < 3; l++) for (i = 0; i < pools[l].length; i++) {
        e = pools[l][i]; if (!e.c || seen[e.c]) continue; seen[e.c] = 1; out.push(e.c);
      }
      return out;
    }
    var mainCode = mainPctCode();
    function sortedCodes(pools, equipIdx, mainCodeV) {
      var codes = statCodesOf(pools);
      var ord = prefOrder(equipIdx, mainCodeV || mainCode);
      function rk(c) { var i = ord.indexOf(c); return i < 0 ? 999 : i; }
      codes.sort(function (a, b) { var ra = rk(a), rb = rk(b); return ra !== rb ? ra - rb : (STAT_NM[a] || a).localeCompare(STAT_NM[b] || b, "ko"); });
      return codes;
    }
    /* 옵션 확률 — 3줄 전수 열거(합집합 OR) */
    function optionProb(methodK, grade, eqIdx, level, mode, sets) {
      var pd = buildPools(methodK, grade, eqIdx, level); if (!pd) return null;
      var p0 = pd.pools[0], p1 = pd.pools[1], p2 = pd.pools[2];
      var useSets = [];
      for (var si = 0; si < sets.length; si++) {
        var set = sets[si]; if (!set) continue;
        if (mode === "ind") {
          var ok = false;
          for (var j = 0; j < set.length; j++) if (set[j] && set[j].c) { ok = true; break; }
          if (ok) useSets.push({ mode: "ind", arr: set });
        } else {
          var conds = [];
          for (var k = 0; k < set.length; k++) if (set[k] && set[k].code && set[k].min != null && set[k].min !== "") conds.push(set[k]);
          if (conds.length) useSets.push({ mode: "sum", arr: conds });
        }
      }
      if (!useSets.length) return { prob: 0, empty: true };
      function matchInd(e, t) { if (!t || !t.c) return true; return !!e.c && e.c === t.c && Number(e.v) === Number(t.v); }
      function checkSum(map, conds) {
        for (var i = 0; i < conds.length; i++) {
          var d = conds[i], val = map[d.code]; if (val === undefined) val = 0;
          if (!(val >= Number(d.min) - 1e-9)) return false;
        }
        return true;
      }
      function isAllPct(c) { return c === "STR%" || c === "DEX%" || c === "INT%" || c === "LUK%"; }
      var total = 0, a, b, c, e1, e2, e3, i, ii, jj, kk;
      var st0 = {}; (function(){ var seen={}; for (ii=0; ii<useSets.length; ii++) if (useSets[ii].mode==="sum") { for (var q=0;q<useSets[ii].arr.length;q++) st0[useSets[ii].arr[q].code]=1; } })();
      var sumKeys = []; for (var sk in st0) if (Object.prototype.hasOwnProperty.call(st0, sk)) sumKeys.push(sk);
      var hasInd = false; for (ii = 0; ii < useSets.length; ii++) if (useSets[ii].mode === "ind") hasInd = true;
      var needAgg = sumKeys.length > 0;
      for (i = 0; i < p0.length; i++) {
        e1 = p0[i];
        for (j = 0; j < p1.length; j++) {
          e2 = p1[j];
          var p12 = e1.prob * e2.prob; if (!(p12 > 0)) continue;
          for (k = 0; k < p2.length; k++) {
            e3 = p2[k]; var pr = p12 * e3.prob; if (!(pr > 0)) continue;
            var sat = false;
            for (ii = 0; ii < useSets.length; ii++) {
              var us = useSets[ii];
              if (us.mode === "ind") {
                var arr = us.arr;
                if (matchInd(e1, arr[0]) && matchInd(e2, arr[1]) && matchInd(e3, arr[2])) { sat = true; break; }
              }
            }
            if (!sat && needAgg) {
              var map = {};
              var es = [e1, e2, e3];
              for (var q2 = 0; q2 < 3; q2++) {
                var e = es[q2]; if (!e.c) continue;
                if (e.c === "방무") { var cur = map["방무"] || 0; map["방무"] = 100 * (1 - (1 - cur / 100) * (1 - e.v / 100)); }
                else if (e.c === "올%") { map["올%"] = (map["올%"] || 0) + e.v; map["STR%"] = (map["STR%"] || 0) + e.v; map["DEX%"] = (map["DEX%"] || 0) + e.v; map["INT%"] = (map["INT%"] || 0) + e.v; map["LUK%"] = (map["LUK%"] || 0) + e.v; }
                else map[e.c] = (map[e.c] || 0) + e.v;
              }
              for (ii = 0; ii < useSets.length; ii++) {
                var us2 = useSets[ii]; if (us2.mode === "sum" && checkSum(map, us2.arr)) { sat = true; break; }
              }
            }
            if (sat) total += pr;
          }
        }
      }
      return { prob: Math.min(1, total) };
    }
    /* 등급 업 · 감정비용 · Bernoulli 천장 통계 */
    function gradeUpInfo(methodK, grade, miracle) {
      var gu = P.GU[methodK + "|" + grade]; if (!gu) return null;
      return { prob: Math.min(1, gu.probability * (miracle ? 2 : 1)), ceil: gu.ceil };
    }
    function potCost(methodK, grade, level) {
      var t = Math.round(Number(level) || 0);
      if (methodK === "POTENTIAL") {
        if (grade === "RARE") return t <= 159 ? 4e6 : t <= 199 ? 425e4 : t <= 249 ? 45e5 : 5e6;
        if (grade === "EPIC") return t <= 159 ? 16e6 : t <= 199 ? 17e6 : t <= 249 ? 18e6 : 2e7;
        if (grade === "UNIQUE") return t <= 159 ? 34e6 : t <= 199 ? 36125e3 : t <= 249 ? 3825e4 : 425e5;
        if (grade === "LEGENDARY") return t <= 159 ? 4e7 : t <= 199 ? 425e5 : t <= 249 ? 45e6 : 5e7;
      } else if (methodK === "ADDI_POTENTIAL") {
        if (grade === "RARE") return t <= 159 ? 975e4 : t <= 199 ? 10375e3 : t <= 249 ? 11e6 : 1225e4;
        if (grade === "EPIC") return t <= 159 ? 273e5 : t <= 199 ? 2905e4 : t <= 249 ? 308e5 : 343e5;
        if (grade === "UNIQUE") return t <= 159 ? 663e5 : t <= 199 ? 7055e4 : t <= 249 ? 748e5 : 833e5;
        if (grade === "LEGENDARY") return t <= 159 ? 78e6 : t <= 199 ? 83e6 : t <= 249 ? 88e6 : 98e6;
      }
      return 0;
    }
    function bern(prob, ceil) {
      var p = Math.max(0, Math.min(1, Number(prob) || 0));
      var o = { prob: p, ceil: ceil || null, probs: [], cum: [] };
      var i, n;
      if (ceil && ceil > 0) {
        var q = 1 - p, arr = [];
        for (i = 0; i < ceil - 1; i++) arr.push(p * Math.pow(q, i));
        arr.push(Math.pow(q, ceil - 1));
        var cum = [];
        for (i = 0; i < arr.length; i++) cum.push((i === 0 ? 0 : cum[i - 1]) + arr[i]);
        cum[cum.length - 1] = 1;
        o.probs = arr; o.cum = cum;
        var mc = 0; for (i = 0; i < arr.length; i++) mc += (i + 1) * arr[i];
        o.meanCost = mc;
      } else if (p > 0 && p < 1) {
        o.meanCost = 1 / p;
      } else if (p >= 1) o.meanCost = 1;
      else o.meanCost = undefined;
      o.getTopPctFromCost = function (n) {
        n = Math.round(Number(n));
        if (o.ceil) { if (n <= 0) return 0; if (n >= o.cum.length) return 100; return 100 * o.cum[n - 1]; }
        if (!(p > 0)) return 0;
        if (p >= 1) return n > 0 ? 100 : 0;
        return (1 - Math.pow(1 - p, n)) * 100;
      };
      o.getCostFromTopPct = function (pct) {
        pct = Number(pct);
        if (o.ceil) {
          if (!(pct > 0)) return 0; if (pct > 100) return o.cum.length;
          var c = 0; for (var k = 0; k < o.cum.length; k++) if (100 * o.cum[k] < pct) c++;
          return Math.min(c + 1, o.cum.length);
        }
        if (!(p > 0)) return undefined; if (pct <= 0) return 0; if (pct >= 100) return Infinity;
        return Math.log(1 - pct / 100) / Math.log(1 - p);
      };
      o.meanTopPct = (o.meanCost != null) ? o.getTopPctFromCost(Math.floor(o.meanCost)) : 0;
      return o;
    }
    function trimNum(n, d) { var v = Math.round(n * Math.pow(10, d)) / Math.pow(10, d); var s = v.toFixed(d); if (d > 0) s = s.replace(/(\.\d*?[1-9])0+$/, "$1").replace(/\.0+$/, ""); return s; }
    function mesoText(v) {
      v = Math.max(0, Math.round(Number(v) || 0)); if (v <= 0) return "0 메소";
      var eok = Math.floor(v / 1e8), man = Math.round((v - eok * 1e8) / 1e4);
      if (man >= 10000) { eok += 1; man = 0; }
      if (eok > 0 && man > 0) return comma(eok) + "억 " + comma(man) + "만 메소";
      if (eok > 0) return comma(eok) + "억 메소";
      return comma(man) + "만 메소";
    }
    function fmtMesoTop(v) { v = Math.max(0, Math.round(Number(v) || 0)); if (v >= 1e8) { var e = v / 1e8; return (Math.round(e * 100) / 100) + "억"; } return comma(Math.round(v / 1e4)) + "만"; }
    return {
      METHODS: METHODS, MBY: MBY, GRADE_KEYS: GRADE_KEYS, GRADE_NM: GRADE_NM, STAT_NM: STAT_NM, P: P,
      pLabel: pLabel, tableOf: tableOf, bucketOf: bucketOf, methodAllowed: methodAllowed, buildPools: buildPools,
      poolOptionList: poolOptionList, sumThresholds: sumThresholds, statCodesOf: statCodesOf, sortedCodes: sortedCodes, sortOpts: sortOpts,
      optionProb: optionProb, gradeUpInfo: gradeUpInfo, potCost: potCost, bern: bern, trimNum: trimNum, mesoText: mesoText, fmtMesoTop: fmtMesoTop,
      mainPctCode: mainPctCode
    };
  })();
    /* ── 🎲 잠재능력 계산기 UI (검빨 다크 · 커스텀 다크 팝오버) ── */
  var POT_KEY = "c5_pot_v1";
  function potBlankInd() { return [{ c: "", v: "" }, { c: "", v: "" }, { c: "", v: "" }]; }
  function potDefaults() {
    /* v263 — 열 때마다 초기 상태: 목표 옵션 0개 · 미라클 타임 false · 재설정 수단 미선택 */
    return { equipIdx: 0, level: 200, grade: "UNIQUE", aim: "GRADE_UP", type: "ADDI", miracle: false, methods: [], mode: "sum",
      indSets: [potBlankInd()], sumSets: [[{ code: "", min: "" }]], presets: [], curPreset: "", pname: "" };
  }
  function potClone(o) { try { return JSON.parse(JSON.stringify(o)); } catch (e) { return potDefaults(); } }
  /* v263 — 열 때마다 기본값으로 시작(이전 선택값 복원 X) · 사용자가 저장해 둔 커스텀 프리셋 목록만 이어받고 자동 선택하지 않음 */
  var POT_MEM = null;
  function potLoad() {
    if (POT_MEM) { try { return potFix(JSON.parse(JSON.stringify(POT_MEM))); } catch (e0) { return potFix(potDefaults()); } }
    var base = potDefaults();
    try {
      var raw = root.localStorage ? root.localStorage.getItem(POT_KEY) : null;
      if (raw) { var st = JSON.parse(raw); if (st && Array.isArray(st.presets)) base.presets = st.presets; if (st && st.pname) base.pname = String(st.pname); }
    } catch (e) {}
    POT_MEM = potFix(base);
    potSanitize(POT_MEM);
    return potFix(JSON.parse(JSON.stringify(POT_MEM)));
  }
  function potSave(st) { POT_MEM = potFix(potClone(st)); try { if (root.localStorage) root.localStorage.setItem(POT_KEY, JSON.stringify(st)); } catch (e) {} }
  function potRefMethod(st) {
    for (var i = 0; i < st.methods.length; i++) if (POT.methodAllowed(st.methods[i], st.grade, st.aim, st.type)) return st.methods[i];
    for (var j = 0; j < POT.METHODS.length; j++) if (POT.methodAllowed(POT.METHODS[j].k, st.grade, st.aim, st.type)) return POT.METHODS[j].k;
    return "";
  }
  function potFix(st) {
    var o = potDefaults(), k;
    if (st && typeof st === "object") for (k in o) if (Object.prototype.hasOwnProperty.call(st, k) && st[k] !== undefined) o[k] = st[k];
    o.equipIdx = Math.max(0, Math.min(POT.P.EQ.length - 1, parseInt(o.equipIdx, 10) || 0));
    o.level = Math.max(0, Math.min(350, parseInt(o.level, 10) || 0));
    if (POT.GRADE_KEYS.indexOf(o.grade) < 0) o.grade = "UNIQUE";
    if (o.aim !== "OPTIONS") o.aim = "GRADE_UP";
    if (o.type !== "ADDI") o.type = "COMMON";
    if (o.mode !== "ind") o.mode = "sum";
    o.miracle = !!o.miracle;
    if (!Array.isArray(o.methods)) o.methods = [];
    o.methods = o.methods.filter(function (m) { return !!POT.MBY[m]; });
    if (!Array.isArray(o.indSets) || !o.indSets.length) o.indSets = [potBlankInd()];
    if (!Array.isArray(o.sumSets) || !o.sumSets.length) o.sumSets = [[{ code: "", min: "" }]];
    if (!Array.isArray(o.presets)) o.presets = [];
    o.curPreset = String(o.curPreset || ""); o.pname = String(o.pname || "");
    return o;
  }
  /* 조건이 바뀌면 현재 조건에 불가능한 수단·옵션 선택을 자동 초기화 */
  function potSanitize(st) {
    st.methods = st.methods.filter(function (m) { return POT.methodAllowed(m, st.grade, st.aim, st.type); });
    /* v263 — 재설정 수단은 자동으로 채우지 않음(초기 미선택 · 조건 변경으로 모두 빠지면 빈 안내 후 사용자가 선택) */
    st.methods.sort(function (a, b) {
      var ia = 0, ib = 0, j;
      for (j = 0; j < POT.METHODS.length; j++) { if (POT.METHODS[j].k === a) ia = j; if (POT.METHODS[j].k === b) ib = j; }
      return ia - ib;
    });
    if (!st.methods.length) return st;
    if (st.aim !== "OPTIONS") return st;
    var rm = potRefMethod(st); if (!rm) return st;
    var pd = POT.buildPools(rm, st.grade, st.equipIdx, st.level); if (!pd) return st;
    var li, l, s, j;
    var lists = [];
    for (l = 0; l < 3; l++) {
      var ol = POT.poolOptionList(pd.pools[l], l, l > 0), mp = {};
      for (li = 0; li < ol.length; li++) mp[ol[li].key] = 1;
      lists.push(mp);
    }
    for (s = 0; s < st.indSets.length; s++) {
      var set = st.indSets[s] || [];
      for (l = 0; l < 3; l++) {
        var sel = set[l] || { c: "", v: "" }, key = sel.c ? (sel.c + "|" + sel.v) : "";
        if (key && !lists[l][key]) { set[l] = { c: "", v: "" }; }
      }
      st.indSets[s] = set;
    }
    var codes = POT.statCodesOf(pd.pools);
    for (s = 0; s < st.sumSets.length; s++) {
      var ss = st.sumSets[s] || [];
      for (j = 0; j < ss.length; j++) {
        var cd = ss[j] && ss[j].code;
        if (cd && codes.indexOf(cd) < 0) { ss[j].code = ""; ss[j].min = ""; continue; }
        if (cd && ss[j].min !== "" && ss[j].min != null) {
          var ths = POT.sumThresholds(pd.pools, cd), hit = false;
          for (var t = 0; t < ths.length; t++) if (String(ths[t]) === String(ss[j].min)) { hit = true; break; }
          if (!hit) ss[j].min = "";
        }
      }
      st.sumSets[s] = ss;
    }
    return st;
  }
  function potSetsOf(st) { return st.mode === "ind" ? st.indSets : st.sumSets; }
  function potCalcAll(stRaw) {
    var st = potFix(potClone(stRaw || potLoad())); potSanitize(st);
    var out = [], i, k, mk, r;
    for (i = 0; i < st.methods.length; i++) {
      mk = st.methods[i];
      if (!POT.methodAllowed(mk, st.grade, st.aim, st.type)) continue;
      if (st.aim === "GRADE_UP") {
        var gi = POT.gradeUpInfo(mk, st.grade, st.miracle);
        if (!gi) continue;
        out.push({ method: mk, prob: gi.prob, ceil: gi.ceil, kind: "gradeup" });
      } else {
        var op = POT.optionProb(mk, st.grade, st.equipIdx, st.level, st.mode, potSetsOf(st));
        if (!op || op.empty) continue;
        out.push({ method: mk, prob: op.prob, ceil: null, kind: "option" });
      }
    }
    return out;
  }
  function potDdOpts(options, list) {
    var h = "", i;
    for (i = 0; i < options.length; i++) h += '<button type="button" class="c5dd-opt" role="option" data-v="' + esc(o0(options[i][0])) + '">' + esc(o0(options[i][1])) + '</button>';
    return h;
  }
  function o0(v) { return String(v == null ? "" : v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function potDd(id, value, options, cfg) {
    cfg = cfg || {};
    var cur = null, i, v = String(value == null ? "" : value);
    for (i = 0; i < options.length; i++) if (String(options[i][0]) === v) { cur = options[i]; break; }
    var lbl = cur ? cur[1] : (cfg.placeholder || (options.length ? options[0][1] : ""));
    var val = cur ? String(cur[0]) : v;
    var h = '<span class="c5dd' + (cfg.cls ? " " + cfg.cls : "") + '" data-c5dd="1">'
      + '<button type="button" class="c5dd-btn" id="' + esc(id) + '" role="combobox" aria-haspopup="listbox" aria-expanded="false" '
      + (cfg.aria ? 'aria-label="' + esc(cfg.aria) + '" ' : '') + (cfg.attrs || "") + ' value="' + esc(val) + '" data-value="' + esc(val) + '">'
      + '<span class="c5dd-lbl">' + esc(lbl) + '</span><span class="c5dd-ar" aria-hidden="true"></span></button>'
      + '<span class="c5dd-pop' + (cfg.list ? " list" : "") + '" role="listbox" hidden>';
    for (i = 0; i < options.length; i++) {
      var on = cur && String(options[i][0]) === String(cur[0]);
      h += '<button type="button" class="c5dd-opt' + (on ? " on" : "") + '" role="option" aria-selected="' + (on ? "true" : "false") + '" data-v="' + esc(options[i][0]) + '">' + esc(options[i][1]) + '</button>';
    }
    h += '</span></span>';
    return h;
  }
  function potEquipOpts() { var out = [], i; for (i = 0; i < POT.P.EQ.length; i++) out.push([String(i), POT.P.EQ[i]]); return out; }
  function potGradeOpts() { var out = [], i; for (i = 0; i < POT.GRADE_KEYS.length; i++) out.push([POT.GRADE_KEYS[i], POT.GRADE_NM[POT.GRADE_KEYS[i]]]); return out; }
  function potSummary(st) {
    var eq = POT.P.EQ[st.equipIdx] || "";
    return "Lv." + st.level + " " + eq + " · " + (POT.GRADE_NM[st.grade] || st.grade) + " · " + (st.type === "ADDI" ? "에디셔널" : "일반") + " · " + (st.aim === "GRADE_UP" ? "등급 업" : "옵션 띄우기");
  }
  function potOptionsHtml(st) {
    if (st.aim !== "OPTIONS") return '<div class="c5pot-card" id="c5pot-optwrap" hidden></div>';
    var rm = potRefMethod(st), pd = rm ? POT.buildPools(rm, st.grade, st.equipIdx, st.level) : null;
    var h = '<div class="c5pot-card" id="c5pot-optwrap">';
    h += '<div class="c5pot-hd"><b>옵션 설정</b>'
      + '<button type="button" class="c5pot-mini" data-pot-act="reset">초기화</button>'
      + '<button type="button" class="c5pot-mini" data-pot-act="presets">프리셋</button>'
      + '<label class="c5pot-sw" style="margin-left:auto"><input type="checkbox" id="c5pot-sum"' + (st.mode === "sum" ? " checked" : "") + '>합산</label></div>';
    if (!pd) { h += '<div class="c5pot-note">이 장비·등급·수단에서 옵션 표를 찾지 못했어요.</div></div>'; return h; }
    var mainC = POT.mainPctCode();
    if (st.mode === "sum") {
      var codes = POT.sortedCodes(pd.pools, st.equipIdx, mainC);
      var statOpts = [["", "옵션 선택"]];
      for (var ci = 0; ci < codes.length; ci++) statOpts.push([codes[ci], POT.STAT_NM[codes[ci]] || codes[ci]]);
      for (var s = 0; s < st.sumSets.length; s++) {
        var set = st.sumSets[s] || [];
        h += '<div class="c5pot-setbox" data-pot-set="' + s + '">' + (st.sumSets.length > 1 ? '<button type="button" class="c5pot-x" data-pot-delset="' + s + '" aria-label="세트 삭제">✕</button>' : "");
        for (var j = 0; j < set.length; j++) {
          var cond = set[j] || { code: "", min: "" };
          var ths = cond.code ? POT.sumThresholds(pd.pools, cond.code) : [];
          var thOpts = [["", "최소"]];
          for (var t = 0; t < ths.length; t++) {
            var unit = cond.code === "쿨감" ? "초" : "%";
            thOpts.push([String(ths[t]), "≥ " + ths[t] + unit]);
          }
          h += '<div class="c5pot-optrow">'
            + potDd("c5pot-sumstat-" + s + "-" + j, cond.code, statOpts, { list: true, aria: "옵션 선택", attrs: ' data-pot-sumstat="' + s + "," + j + '"' })
            + potDd("c5pot-summin-" + s + "-" + j, cond.min === "" || cond.min == null ? "" : String(cond.min), thOpts, { list: true, aria: "최소 합계", attrs: ' data-pot-summin="' + s + "," + j + '"' })
            + (set.length > 1 ? '<button type="button" class="c5pot-del" data-pot-delcond="' + s + "," + j + '" aria-label="조건 삭제">✕</button>' : '<button type="button" class="c5pot-del" data-pot-addcond="' + s + '" aria-label="조건 추가">+</button>')
            + '</div>';
        }
        if (set.length < 3 && set.length > 1) h += '<button type="button" class="c5pot-mini" data-pot-addcond="' + s + '">+ 조건 추가</button>';
        h += '</div>';
      }
      if (st.sumSets.length < 4) h += '<button type="button" class="c5pot-add" data-pot-addsum="1">＋ 옵션 세트 추가</button>';
    } else {
      for (var s2 = 0; s2 < st.indSets.length; s2++) {
        var set2 = st.indSets[s2] || [];
        h += '<div class="c5pot-setbox" data-pot-set="' + s2 + '">' + (st.indSets.length > 1 ? '<button type="button" class="c5pot-x" data-pot-delset="' + s2 + '" aria-label="세트 삭제">✕</button>' : "");
        h += '<div class="c5pot-opt3">';
        for (var l = 0; l < 3; l++) {
          var sel = set2[l] || { c: "", v: "" };
          var ol = POT.poolOptionList(pd.pools[l], l, l > 0);
          var opts = [];
          if (!sel.c) opts.push(["", "옵션 선택"]);
          var ord;
          if (l > 0) {
            var lowO = POT.sortOpts(ol.filter(function (x) { return x.kind === "l"; }), st.equipIdx, mainC);
            var curO = POT.sortOpts(ol.filter(function (x) { return x.kind !== "l"; }), st.equipIdx, mainC);
            ord = lowO.concat(curO);
          } else ord = POT.sortOpts(ol, st.equipIdx, mainC);
          for (var z = 0; z < ord.length; z++) opts.push([ord[z].key, (l > 0 && ord[z].kind === "c" ? ord[z].label + " (이탈)" : ord[z].label)]);
          if (sel.c) opts.push(["", "옵션 선택"]);
          h += potDd("c5pot-ind-" + s2 + "-" + l, sel.c ? (sel.c + "|" + sel.v) : "", opts, { list: true, aria: (l + 1) + "번째 줄 옵션", attrs: ' data-pot-ind="' + s2 + "," + l + '" data-pot-line="' + l + '"' });
        }
        h += '</div></div>';
      }
      if (st.indSets.length < 4) h += '<button type="button" class="c5pot-add" data-pot-addind="1">＋ 옵션 세트 추가</button>';
    }
    h += '<div class="c5pot-hd" style="margin-top:2px"><input type="text" class="c5pot-in" id="c5pot-pname" placeholder="프리셋 이름" value="' + esc(st.pname || "") + '"></div>';
    h += '<div style="display:flex;gap:4px"><button type="button" class="c5pot-add save" data-pot-act="save" style="flex:1">새 프리셋으로 저장</button>'
      + '<button type="button" class="c5pot-add over" data-pot-act="overwrite" style="flex:1"' + (st.curPreset ? "" : " disabled") + '>현재 프리셋에 덮어쓰기</button></div>';
    if (st.presets && st.presets.length) {
      h += '<div class="c5pot-presets" id="c5pot-presets">';
      for (var p = 0; p < st.presets.length; p++) {
        var pn = st.presets[p] && st.presets[p].name || "";
        h += '<button type="button" class="c5pot-pchip' + (pn === st.curPreset ? " on" : "") + '" data-pot-preset="' + esc(pn) + '">' + esc(pn) + '</button>';
      }
      h += '</div>';
    }
    h += '</div>';
    return h;
  }
  function potResultsHtml(st) {
    var res = potCalcAll(st), h = "", i;
    if (!res.length) return '<div class="c5pot-rc"><div class="c5pot-note">결과가 없어요 — 현재 등급·목표에 쓸 수 있는 재설정 수단을 선택해 주세요.</div></div>';
    for (i = 0; i < res.length; i++) {
      var r = res[i], mk = r.method, m = POT.MBY[mk], b = POT.bern(r.prob, r.ceil);
      var cost = POT.potCost(mk, st.grade, st.level);
      var mt = (r.prob > 0) ? (100 * r.prob).toFixed(10) + "%" : "0%";
      var avg = (b.meanCost != null) ? comma(Math.round(b.meanCost)) + "회" : "-";
      var top2 = (Math.round(b.meanTopPct * 100) / 100).toFixed(2);
      h += '<div class="c5pot-rc" data-pot-card="' + esc(mk) + '">'
        + '<div class="c5pot-rc-h">' + (POT_CUBE_ICO[mk] ? '<img class="c5pot-cico" src="' + POT_CUBE_ICO[mk] + '" alt="" width="15" height="15">' : '') + esc(m ? m.n : mk) + '</div>';   /* v267 — 결과 카드 헤더도 공식 큐브 이미지(체크박스와 동일) · 색깔 네모 이모지 제거 */
      if (r.ceil) h += '<div class="c5pot-rc-note">천장이 포함된 계산입니다. <b>(천장: ' + r.ceil + '개)</b></div>';
      h += '<div class="c5pot-rc-l">1회 시행 시 목표 달성 확률</div><div class="c5pot-rc-v" data-pot-prob="' + esc(mk) + '">' + esc(mt) + '</div>'
        + '<div class="c5pot-rc-l">평균 (상위 ' + top2 + '%)</div><div class="c5pot-rc-v">' + esc(avg) + '</div>';
      if (cost > 0 && b.meanCost != null) h += '<div class="c5pot-rc-l">감정비용: ' + esc(POT.mesoText(cost * Math.round(b.meanCost))) + '</div>';
      h += '<div class="c5pot-bi"><span class="lb">상위</span>'
        + '<input type="number" class="c5pot-in" id="c5pot-top-' + esc(mk) + '" step="0.0001" inputmode="decimal" aria-label="상위 %" value="' + (b.meanCost != null ? attrEsc(POT.trimNum(b.meanTopPct, 4)) : "") + '"><span class="lb">%</span>'
        + '<span class="sw">⇄</span>'
        + '<input type="number" class="c5pot-in" id="c5pot-cnt-' + esc(mk) + '" step="1" inputmode="decimal" aria-label="필요 횟수" value="' + (b.meanCost != null ? b.meanCost.toFixed(2) : "") + '"><span class="lb">회</span>'
        + '</div></div>';
    }
    return h;
  }
  function attrEsc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;"); }
  function potInner(stRaw) {
    var st = potFix(potClone(stRaw || potLoad())); potSanitize(st);
    var potHdIco = (root.C5_ICON && root.C5_ICON("rewards", "cube_black")) || POT_CUBE_ICO.POTENTIAL;
    var h = '<div class="c5calc-card c5sf-acc c5pot-acc" id="c5pot-acc">'
      + '<div class="c5r-acc-h c5calc-hd"><span class="c5sf-ico" aria-hidden="true"><img class="c5calc-ico" src="' + potHdIco + '" alt="" width="15" height="15"></span><b>잠재능력 계산기</b>'
      + '<span class="c5sf-sub" id="c5pot-sub">' + esc(potSummary(st)) + '</span></div>'
      + '<div class="c5r-acc-b c5pot-b">'
      + '<div class="c5pot-card">'
      + '<div class="c5pot-grid2">'
      + '<label class="c5pot-f"><span>장비 종류</span>' + potDd("c5pot-equip", String(st.equipIdx), potEquipOpts(), { list: true, aria: "장비 종류" }) + '</label>'
      + '<label class="c5pot-f"><span>장비 레벨</span><input type="number" class="c5pot-in" id="c5pot-lv" min="0" max="350" step="5" inputmode="numeric" value="' + st.level + '"></label>'
      + '</div>'
      + '<label class="c5pot-f"><span>잠재능력 등급</span>' + potDd("c5pot-grade", st.grade, potGradeOpts(), { list: true, aria: "잠재능력 등급" }) + '</label>'
      /* v263 — 목표 타입·잠재능력 타입: 캡슐 세그먼트 알약 토글(어두운 둥근 트랙 + 활성 알약 1개 · 높이 30px) */
      + '<div class="c5pot-lab">목표 타입</div><div class="c5pot-capseg" role="group" aria-label="목표 타입">'
      + '<button type="button" class="c5pot-seg' + (st.aim === "GRADE_UP" ? " on" : "") + '" data-pot-aim="GRADE_UP" aria-pressed="' + (st.aim === "GRADE_UP" ? "true" : "false") + '">등급 업</button>'
      + '<button type="button" class="c5pot-seg' + (st.aim === "OPTIONS" ? " on" : "") + '" data-pot-aim="OPTIONS" aria-pressed="' + (st.aim === "OPTIONS" ? "true" : "false") + '">옵션 띄우기</button></div>'
      + '<div class="c5pot-lab">잠재능력 타입</div><div class="c5pot-capseg" role="group" aria-label="잠재능력 타입">'
      + '<button type="button" class="c5pot-seg' + (st.type === "COMMON" ? " on" : "") + '" data-pot-type="COMMON" aria-pressed="' + (st.type === "COMMON" ? "true" : "false") + '">일반</button>'
      + '<button type="button" class="c5pot-seg' + (st.type === "ADDI" ? " on" : "") + '" data-pot-type="ADDI" aria-pressed="' + (st.type === "ADDI" ? "true" : "false") + '">에디셔널</button></div>'
      + '<div class="c5pot-lab">기타 설정</div>'
      + '<label class="c5pot-sw" style="opacity:' + (st.aim === "GRADE_UP" ? "1" : ".45") + '"><input type="checkbox" id="c5pot-miracle"' + (st.miracle ? " checked" : "") + (st.aim === "GRADE_UP" ? "" : " disabled") + '>미라클 타임 <i style="font-style:normal;font-size:8.5px;color:#7b8496">등급 업 확률 2배</i></label>'
      + '<div class="c5pot-lab">재설정 수단(복수 선택 가능)</div><div class="c5pot-rows">';
    var order = ["RED", "POTENTIAL", "ADDI", "ADDI_POTENTIAL", "STRANGE", "MASTER", "ARTISAN", "STRANGE_ADDI"];
    for (var i = 0; i < order.length; i++) {
      var mk = order[i], m = POT.MBY[mk], ok = POT.methodAllowed(mk, st.grade, st.aim, st.type), on = st.methods.indexOf(mk) >= 0;
      h += '<label class="c5pot-chk' + (on ? " on" : "") + '"' + (ok ? "" : ' style="opacity:.38"') + '>'
        + '<input type="checkbox" data-pot-method="' + mk + '"' + (on ? " checked" : "") + (ok ? "" : " disabled") + '>'
        + '<span><img class="c5pot-cico" src="' + (POT_CUBE_ICO[mk] || "") + '" alt="" width="15" height="15"><span class="c5pot-mn">' + esc(m.n) + '</span></span></label>';
    }
    h += '</div></div>'
      + potOptionsHtml(st)
      + '<div class="c5pot-res" id="c5pot-res">' + potResultsHtml(st) + '</div>'
      + '<div class="c5pot-note">· 넥슨 공식 확률표(2026.06.30 기준) · 등급 업은 천장(보장) 포함 Bernoulli · 옵션 띄우기는 3줄 전수 계산 · 감정비용은 잠재능력 재설정·에디셔널 잠재능력 재설정만 메소로 표시해요.</div>'
      + '</div></div>';
    return h;
  }
  function potHtml(ctx) {
    var st = (ctx && typeof ctx === "object" && ctx.aim && ctx.methods) ? ctx : potLoad();
    return '<div class="c5c c5pot" id="calc-pot" data-calc="potential">' + potInner(st) + '</div>';
  }
  function potAttachBern(box, st) {
    var res = potCalcAll(st), map = {};
    for (var i = 0; i < res.length; i++) map[res[i].method] = POT.bern(res[i].prob, res[i].ceil);
    box.__potBern = map;
  }
  function potRender(box, st, keepOpen) {
    var acc = box.querySelector ? box.querySelector("#c5pot-acc") : null;
    var wasOpen = keepOpen === undefined ? (acc ? !!acc.open : false) : keepOpen;
    potSave(st);
    box.innerHTML = potInner(st);
    var acc2 = box.querySelector ? box.querySelector("#c5pot-acc") : null;
    if (acc2) acc2.open = wasOpen;
    potAttachBern(box, st);
  }
  function potUpdateResults(box, st) {
    var r = box.querySelector ? box.querySelector("#c5pot-res") : null;
    if (r) r.innerHTML = potResultsHtml(st);
    potAttachBern(box, st);
    var s = box.querySelector ? box.querySelector("#c5pot-sub") : null;
    if (s) s.textContent = potSummary(st);
  }
  function potPaint(api, box) {
    if (!box || box.__c5potBound) return false;
    box.__c5potBound = true;
    var st0 = potFix(potLoad()); potSanitize(st0);
    potRender(box, st0, false);
    function commit(st, rerender) {
      potSanitize(st); potSave(st);
      if (rerender === false) { potUpdateResults(box, st); return; }
      potRender(box, st, true);
    }
    try {
      box.addEventListener("click", function (ev) {
        var t = ev.target; if (!t || !t.closest) return;
        var st = potFix(potLoad());
        var ab = t.closest("[data-pot-aim]");
        if (ab) { st.aim = ab.getAttribute("data-pot-aim") === "OPTIONS" ? "OPTIONS" : "GRADE_UP"; if (st.aim === "OPTIONS") st.mode = st.mode || "sum"; commit(st); return; }
        var tb = t.closest("[data-pot-type]");
        if (tb) { st.type = tb.getAttribute("data-pot-type") === "ADDI" ? "ADDI" : "COMMON"; commit(st); return; }
        var act = t.closest("[data-pot-act]");
        if (act) {
          var a = act.getAttribute("data-pot-act");
          if (a === "reset") {
            spokeOp("reset"); if (st.mode === "ind") { st.indSets = [potBlankInd()]; st.curPreset = ""; } else { st.sumSets = [[{ code: "", min: "" }]]; st.curPreset = ""; }
            commit(st); return;
          }
          if (a === "presets") { var pr = box.querySelector("#c5pot-presets"); if (pr) pr.hidden = !pr.hidden; return; }
          if (a === "save" || a === "overwrite") {
            var nm = String(st.pname || "").trim();
            if (a === "overwrite") nm = st.curPreset || nm;
            if (!nm) nm = "프리셋 " + (st.presets.length + 1);
            var snap = { name: nm, equipIdx: st.equipIdx, level: st.level, grade: st.grade, aim: st.aim, type: st.type, miracle: st.miracle, methods: st.methods.slice(0), mode: st.mode, indSets: potClone(st.indSets), sumSets: potClone(st.sumSets) };
            var found = -1;
            for (var pi = 0; pi < st.presets.length; pi++) if (st.presets[pi] && st.presets[pi].name === nm) { found = pi; break; }
            if (found >= 0) st.presets[found] = snap; else st.presets.push(snap);
            st.curPreset = nm; st.pname = ""; commit(st); return;
          }
        }
        var pc = t.closest("[data-pot-preset]");
        if (pc) {
          var pn = pc.getAttribute("data-pot-preset"), item = null;
          for (var pj = 0; pj < st.presets.length; pj++) if (st.presets[pj] && st.presets[pj].name === pn) { item = st.presets[pj]; break; }
          if (item) {
            st.equipIdx = item.equipIdx; st.level = item.level; st.grade = item.grade; st.aim = item.aim; st.type = item.type;
            st.miracle = !!item.miracle; st.methods = (item.methods || []).slice(0); st.mode = item.mode || "sum";
            st.indSets = potClone(item.indSets || [potBlankInd()]); st.sumSets = potClone(item.sumSets || [[{ code: "", min: "" }]]);
            st.curPreset = item.name; st.pname = "";
            commit(st);
          }
          return;
        }
        var addS = t.closest("[data-pot-addsum]");
        if (addS) { if (st.sumSets.length < 4) st.sumSets.push([{ code: "", min: "" }]); commit(st); return; }
        var addI = t.closest("[data-pot-addind]");
        if (addI) { if (st.indSets.length < 4) st.indSets.push(potBlankInd()); commit(st); return; }
        var dl = t.closest("[data-pot-delset]");
        if (dl) { var ds = parseInt(dl.getAttribute("data-pot-delset"), 10); var arrS = st.mode === "ind" ? st.indSets : st.sumSets; if (arrS.length > 1) arrS.splice(ds, 1); commit(st); return; }
        var ac = t.closest("[data-pot-addcond]");
        if (ac) { var as = parseInt(ac.getAttribute("data-pot-addcond"), 10); var setA = st.sumSets[as]; if (setA && setA.length < 3) setA.push({ code: "", min: "" }); commit(st); return; }
        var dc = t.closest("[data-pot-delcond]");
        if (dc) { var p2 = dc.getAttribute("data-pot-delcond").split(","); var ss2 = st.sumSets[parseInt(p2[0], 10)]; if (ss2 && ss2.length > 1) ss2.splice(parseInt(p2[1], 10), 1); commit(st); return; }
      });
      box.addEventListener("change", function (ev) {
        var t = ev.target; if (!t) return;
        var st = potFix(potLoad());
        if (t.id === "c5pot-lv") { var v = parseInt(t.value, 10); if (isFinite(v)) { st.level = Math.max(0, Math.min(350, v)); commit(st); } return; }
        if (t.id === "c5pot-miracle") { st.miracle = !!t.checked; commit(st); return; }
        if (t.id === "c5pot-sum") { st.mode = t.checked ? "sum" : "ind"; commit(st); return; }
        if (t.id === "c5pot-equip") { st.equipIdx = Math.max(0, Math.min(POT.P.EQ.length - 1, parseInt(t.value, 10) || 0)); commit(st); return; }
        if (t.id === "c5pot-grade") { if (POT.GRADE_KEYS.indexOf(t.value) >= 0) st.grade = t.value; commit(st); return; }
        var pm = t.getAttribute && t.getAttribute("data-pot-method");
        if (pm) {
          var ix = st.methods.indexOf(pm);
          if (t.checked && ix < 0) st.methods.push(pm);
          else if (!t.checked && ix >= 0) st.methods.splice(ix, 1);
          commit(st); return;
        }
        var sstat = t.getAttribute && t.getAttribute("data-pot-sumstat");
        if (sstat) { var q = sstat.split(","), cs = st.sumSets[parseInt(q[0], 10)]; if (cs && cs[parseInt(q[1], 10)]) { cs[parseInt(q[1], 10)].code = t.value; cs[parseInt(q[1], 10)].min = ""; } commit(st); return; }
        var smin = t.getAttribute && t.getAttribute("data-pot-summin");
        if (smin) { var q2 = smin.split(","), cs2 = st.sumSets[parseInt(q2[0], 10)]; if (cs2 && cs2[parseInt(q2[1], 10)]) cs2[parseInt(q2[1], 10)].min = t.value === "" ? "" : Number(t.value); commit(st); return; }
        var sind = t.getAttribute && t.getAttribute("data-pot-ind");
        if (sind) { var q3 = sind.split(","), set3 = st.indSets[parseInt(q3[0], 10)]; if (set3) { var vv = String(t.value || ""); if (!vv) set3[parseInt(q3[1], 10)] = { c: "", v: "" }; else { var parts = vv.split("|"); set3[parseInt(q3[1], 10)] = { c: parts[0], v: Number(parts[1]) }; } } commit(st); return; }
      });
      box.addEventListener("input", function (ev) {
        var t = ev.target; if (!t) return;
        var st = potFix(potLoad());
        if (t.id === "c5pot-lv") {
          var v = parseInt(t.value, 10);
          if (isFinite(v) && v >= 0 && v <= 350) { st.level = v; potSave(st); potUpdateResults(box, st); }
          return;
        }
        if (t.id === "c5pot-pname") { st.pname = t.value; potSave(st); return; }
        var card = t.closest ? t.closest("[data-pot-card]") : null; if (!card) return;
        var mk = card.getAttribute("data-pot-card"), b = box.__potBern && box.__potBern[mk]; if (!b) return;
        if (t.id.indexOf("c5pot-top-") === 0) {
          var pct = parseFloat(t.value);
          if (isFinite(pct)) {
            var cn = b.getCostFromTopPct(pct), ce = box.querySelector("#c5pot-cnt-" + mk);
            if (ce && ce !== t) ce.value = (cn == null || !isFinite(cn)) ? "" : (b.ceil ? String(cn) : String(Math.round(cn)));
          }
        } else if (t.id.indexOf("c5pot-cnt-") === 0) {
          var n = parseFloat(t.value);
          if (isFinite(n)) {
            var top = b.getTopPctFromCost(n), te = box.querySelector("#c5pot-top-" + mk);
            if (te && te !== t) te.value = POT.trimNum(top, 4);
          }
        }
      });
      function spokeOp(x) { /* no-op 자리(테스트용) */ }
    } catch (e) {}
    return true;
  }
  function potSpoke(x) {}
  C5.potential = {
    defaults: potDefaults, state: potLoad, fix: potFix, sanitize: potSanitize, calc: potCalcAll, html: potHtml,
    inner: potInner, paint: potPaint, bern: POT.bern, cost: POT.potCost, mesoText: POT.mesoText, methods: POT.METHODS,
    stats: POT, optionProb: POT.optionProb, buildPools: POT.buildPools, sumThresholds: POT.sumThresholds
  };


  C5.mount = function (api) {
    C5._api = api || null;
    installScoreHook();    /* CH5.score 안전망(계산기를 만졌을 때만 계산값) */
    if (!root.document) return false;
    style();
    installKeys();
    try { normalizeLibSave(); } catch (eN) {}
    /* 일반 월드 뷰 가드 — 티어 점수표·코인샵·힐데 게이트 잔존 차단 (v131) */
    try { gwGuardView(); } catch (eG) {}
    /* 보스 탭 문구 정리 — 일반 월드 모순 안내 · 검은 마법사 «월간» (v133) */
    try { syncBossTabTexts(); } catch (eBT) {}
    /* 상단·요약 «해방 예상» 줄에 가정 문구 — 계산기와 같은 글자(v134) */
    try { syncLibDateLabels(); } catch (eLD) {}
    /* ② «현재 캐릭터 기준» 줄을 지금 패스로 — 새로고침 없이 토글을 따라간다(v136) */
    try { syncCharEtaLine(); } catch (eCE) {}
    /* 직업 탭 링크 추천 문구 — 일반 월드(본섭) 캐릭터에게 «본섭 기준 참고용» 이 거꾸로 나가지 않게 (v134) */
    try { syncDashLinkNote(); } catch (eDL) {}
    /* 아이템 탭 보조무기 «상자 vs 완작» 순서·교환 불가 + 일반 월드 «해당 없음» 표시 (v136) */
    try { syncItemSubTexts(); } catch (eIS) {}
    try { installDashLinkWatch(); } catch (eDW) {}
    /* 결정석 주간 분모 «N / 12» 통일 — 자료를 먼저 채우고, 이미 그려진 글자도 같은 값으로 (v129) */
    try { syncCrystalDenoms(api); } catch (eC) {}
    /* 보스 완료/등록은 결정석 칸과 다른 숫자 — 따로 한 줄로 적는다 (v130) */
    try { syncBossLines(api); } catch (eB) {}
    var mounted = 0, i, boxes;
    boxes = findMounts("liberation", "calc-lib");
    for (i = 0; i < boxes.length; i++) { try { paintLib(api, boxes[i]); mounted++; } catch (e) {} }
    boxes = findMounts("meso", "calc-meso");
    for (i = 0; i < boxes.length; i++) { try { paintMeso(api, boxes[i]); mounted++; } catch (e) {} }
    boxes = findMounts("cw", "calc-cw");
    for (i = 0; i < boxes.length; i++) { try { paintCw(api, boxes[i]); mounted++; } catch (e) {} }
    boxes = findMounts("symbol", "calc-sym");
    for (i = 0; i < boxes.length; i++) { try { paintSymbol(api, boxes[i]); mounted++; } catch (e) {} }
    boxes = findMounts("conv", "calc-conv");
    for (i = 0; i < boxes.length; i++) { try { paintConvert(api, boxes[i]); mounted++; } catch (e) {} }
    boxes = findMounts("price", "calc-price");
    for (i = 0; i < boxes.length; i++) { try { if (paintPrice(api, boxes[i], null)) mounted++; } catch (e) {} }
    boxes = findMounts("speceff", "calc-speceff");
    for (i = 0; i < boxes.length; i++) { try { if (paintSpecEff(api, boxes[i])) mounted++; } catch (e) {} }
    /* v255 — ⭐ 스타포스 계산기 (계산기 탭 최상단) */
    boxes = findMounts("starforce", "calc-sf");
    for (i = 0; i < boxes.length; i++) {
      try {
        if (sfPaint(api, boxes[i])) mounted++;
        /* v265 — 계산기 서브탭: 스타포스가 보이는 상태(기본 활성)에서 처음 붙을 때 실시간 시세를 한 번 불러온다 */
        if (!SF_MARKET.tried && boxes[i] && boxes[i].offsetParent) sfRefreshPrices(boxes[i], api);
      } catch (eSf) {}
    }
    /* v257 — 🎲 잠재능력 계산기 (계산기 탭 2번째) */
    boxes = findMounts("potential", "calc-pot");
    for (i = 0; i < boxes.length; i++) { try { if (potPaint(api, boxes[i])) mounted++; } catch (ePot) {} }
    return mounted;
  };

  root.C5_CALC = C5;
  C5.libDdCss = LIBQ_CSS;   /* v227 — 현황판(c5_tab_dash)도 같은 c5lq 스타일을 붙인다 */
  if (typeof module !== "undefined" && module.exports) module.exports = C5;

})(typeof window !== "undefined" ? window : (typeof globalThis !== "undefined" ? globalThis : this));
