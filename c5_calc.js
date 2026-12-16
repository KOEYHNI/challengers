/* ═══════════════════════════════════════════════════════════════════════════
 * c5_calc.js — 챌섭 시즌5 로드맵 & 보상 · 계산기 엔진  (window.C5_CALC)
 * ---------------------------------------------------------------------------
 * 이 파일 하나로 동작한다(외부 의존 없음). index.html / app.py 는 건드리지 않는다.
 *
 *  [1] liberation  제네시스 해방 일정
 *      · 보스별 어둠의 흔적 · 난이도 · 인원 나누기(내림) · 제네시스 패스 3배
 *      · 퀘스트 단계별 누적 요구(합 6,500) → 해방 완료 날짜 + 주차별 누적 표
 *      · 넥슨 API(스케줄러·대적자의 힘)에서 '보유 흔적'을 자동 추정하는 헬퍼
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
 *
 * 페이지 훅:  C5_CALC.totalPoint()  C5_CALC.tierNo()  C5_CALC.mount(api)
 *   · mount 는 #calc-lib / #calc-meso / #calc-cw 를 찾아 그 자리에 계산기를 그린다.
 *     (#calc-sym · #calc-conv 가 생기면 심볼·환산 계산기도 같이 붙는다)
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
  var VERSION = "1.0.0";

  /* ── 공통 유틸 ────────────────────────────────────────────────────────── */
  function num(v, d) { var n = Number(v); return isFinite(n) ? n : (d == null ? 0 : d); }
  function int(v, d) { return Math.trunc(num(v, d)); }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function floor(v) { return Math.floor(num(v)); }
  function comma(n) { return String(int(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
  function pad2(n) { return n < 10 ? "0" + n : String(n); }
  function ymd(d) { return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()); }
  function parseDate(s) {
    if (!s) return null;
    var m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(String(s));
    if (!m) return null;
    var d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12, 0, 0, 0);
    return isNaN(d.getTime()) ? null : d;
  }
  function cloneDate(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12, 0, 0, 0); }
  function addDays(d, n) { var x = cloneDate(d); x.setDate(x.getDate() + n); return x; }
  function dayName(d) { return ["일", "월", "화", "수", "목", "금", "토"][d.getDay()]; }
  function dateLabel(d) { return d.getFullYear() + "년 " + (d.getMonth() + 1) + "월 " + d.getDate() + "일(" + dayName(d) + ")"; }
  function todayLocal() { var n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate(), 12, 0, 0, 0); }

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
    { id: "blackmage", name: "검은 마법사", cycle: "monthly", diffs: { hard: 600, extreme: 600 }, maxParty: { hard: 6, extreme: 6 } }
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
   *   startDate: "YYYY-MM-DD"   계산 시작일(기본 오늘),
   *   heldTraces: number        현재 보유 흔적(비우면 estimateTraces 로 채운 뒤 0 으로 계산),
   *   stage: "hilla"            지금 진행 중인 퀘스트 단계(기본 진 힐라 = 마지막),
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
    var start = parseDate(opts.startDate) || todayLocal();
    var stageId = opts.stage || "van-leon";   /* 기본 = 퀘스트 처음(반 레온) */
    var pass = opts.genesisPass !== false;
    var passEnd = parseDate(opts.passEndDate || GENESIS_PASS_END);
    var mult0 = pass ? 3 : 1;
    var held = Math.max(0, int(opts.heldTraces, 0));
    var stageNeed = libStageNeed(stageId);            /* 그 단계 하나가 요구하는 양 */
    var stageTotal = libRemainingTotal(stageId);       /* 그 단계부터 끝까지 남은 누적 */
    var remaining = Math.max(0, stageTotal - held);

    var sel = opts.bosses || {};
    var perBoss = {}, weeklyGain = 0, monthlyGain = 0, weeklyCleared = {}, monthlyCleared = false;
    for (var i = 0; i < LIB_BOSSES.length; i++) {
      var b = LIB_BOSSES[i];
      var cfg = sel[b.id] || {};
      var diff = cfg.difficulty === null || cfg.difficulty === undefined ? null : normDiff(cfg.difficulty);
      if (diff === null || b.diffs[diff] == null) { perBoss[b.id] = 0; continue; }
      var gain = libPerBoss(b, diff, cfg.party, mult0);
      perBoss[b.id] = gain;
      if (b.cycle === "monthly") { monthlyGain += gain; monthlyCleared = !!cfg.clearedThisWeek; }
      else { weeklyGain += gain; weeklyCleared[b.id] = !!cfg.clearedThisWeek; }
    }

    var out = {
      ok: true, stage: stageId, stageNeed: stageTotal, stageNow: stageNeed, totalNeeded: stageTotal,
      heldTraces: held, mult: mult0, pass: pass, passEnd: ymd(passEnd),
      perBoss: perBoss, weeklyGain: weeklyGain, monthlyGain: monthlyGain,
      remaining: remaining, days: 0, endDate: ymd(start), endLabel: dateLabel(start),
      weeks: [], feasible: true, reason: ""
    };
    if (remaining <= 0) { out.reason = "이미 이번 단계 흔적을 다 모았습니다."; return out; }
    if (weeklyGain <= 0 && monthlyGain <= 0) {
      out.feasible = false; out.days = null; out.endDate = null; out.endLabel = "계산 불가";
      out.reason = "격파할 보스를 하나 이상 골라야 합니다."; return out;
    }

    /* 주차별 누적 표 + 완료 날짜
     * 규칙(메애기 계산기와 동일):
     *  - 이번 주 격파 체크가 없으면 시작 주에 바로 이번 주 몫을 받는다
     *  - 이후 매주 목요일 0시(주간 초기화)에 그 주 몫, 매월 1일 0시에 월간 몫
     *  - 패스 종료일을 지나면 배율이 1배로 떨어진다
     */
    var cur = start, gained = 0, days = 0, weekly = 0, monthly = 0, rows = [];
    var firstWeek = 0, firstMonth = 0;
    for (var k = 0; k < LIB_BOSSES.length; k++) {
      var bb = LIB_BOSSES[k];
      if (bb.cycle === "monthly") continue;
      if (!weeklyCleared[bb.id]) firstWeek += perBoss[bb.id];
    }
    if (!monthlyCleared) firstMonth = monthlyGain;

    if (firstWeek || firstMonth) {
      gained += firstWeek + firstMonth;
      rows.push({ date: ymd(start), label: dateLabel(start) + " ~", weekly: firstWeek, monthly: firstMonth,
        gained: firstWeek + firstMonth, cumulative: held + gained,
        remaining: Math.max(0, remaining - gained), mult: mult0, first: true });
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
        rows.push({ date: ymd(cur), label: dateLabel(cur) + (weekly ? " 주간" : " 월간"), weekly: weekly, monthly: monthly,
          gained: weekly + monthly, cumulative: held + gained,
          remaining: Math.max(0, remaining - gained), mult: m });
        if (gained >= remaining) {
          out.days = days; out.endDate = ymd(cur); out.endLabel = dateLabel(cur); out.weeks = rows;
          return out;
        }
      }
    }
    out.feasible = false; out.days = null; out.endDate = null; out.endLabel = "계산 불가";
    out.reason = "4,000일 안에 끝나지 않습니다. 보스 설정을 확인하세요.";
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
   *  · 넥슨 API 에는 보유 흔적 수치가 없다 → 이번 주 격파분(+과거 주차 가정)으로 추정한다.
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
   * }
   * 반환: { traces, weekly, monthly, weeks, source, basis, assumed, items, capped }
   */
  function liberationEstimateTraces(opts) {
    opts = opts || {};
    var cap = opts.cap == null ? LIB_TOTAL : opts.cap;
    var manual = opts.manual;
    if (manual !== null && manual !== undefined && String(manual) !== "" && isFinite(Number(manual))) {
      return { traces: clamp(int(manual, 0), 0, cap), source: "manual", assumed: false,
        weekly: 0, monthly: 0, weeks: 0, basis: "직접 입력값", items: [], capped: false };
    }
    var lib = opts.liberation || null;
    var sched = opts.scheduler || null;
    var pass = opts.genesisPass !== false && !(lib && lib.pass === false);
    var mult = pass ? 3 : 1;
    if (lib && lib.pass === true) mult = 3;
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
    var months = monthly > 0 ? Math.max(1, Math.round(weeks / 4.345)) : 0;
    var raw = weekly * weeks + monthly * months;
    var capped = raw > cap;
    var traces = Math.min(cap, raw);
    var basis = source === "none"
      ? "이번 주 격파 기록이 없어 0으로 둡니다 (직접 입력해 주세요)"
      : "이번 주 격파 " + items.length + "종 × " + party + "인" + (mult === 3 ? " × 패스 3배" : "")
        + " = 주 " + comma(weekly + monthly) + (weeks > 1 ? " · " + weeks + "주 가정" : "");
    return { traces: traces, weekly: weekly, monthly: monthly, weeks: weeks, months: months, source: source,
      basis: basis, assumed: true, items: items, capped: capped };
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
  var CW_SUPER = { name: "슈퍼챌린저", note: "챌린저스1~3 월드 999위, 챌린저스4 월드 50위까지 랭킹으로 부여(점수 아님)" };

  /* 빠른 설정 — 메애기 시즌5 계산기 프리셋 그대로 + 목표 티어별 최소 비용 루트(37차) */
  var CW_PRESET_BOSSES = {
    /* 에메랄드 30,000 — Lv.260 3,000 + 하드 7종·카더스크 23,800 + 가엔슬 카오스 3,000 + 잡보스 900 + 메이린 1,000 = 31,700 */
    emerald: { zakum: "chaos", magnus: "hard", vellum: "chaos", papulatus: "chaos",
      lotus: "hard", damien: "hard", "guardian-angel-slime": "chaos", lucid: "hard", will: "hard",
      "giant-monster-gloom": "chaos", "verus-hilla": "hard", "guard-captain-darknell": "hard", meilin: "normal" },
    /* 다이아 50,000 — Lv.275 10,200 + 에메랄드 조합 28,700 + 검마 하드 6,000 + 세렌 노말 6,000 = 50,900 */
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
      emerald: { key: "emerald", label: "3만 + Lv.260", level: 260, exp: 0, bosses: CW_PRESET_BOSSES.emerald },
      diamond: { key: "diamond", label: "5만 + Lv.275", level: 275, exp: 0, bosses: CW_PRESET_BOSSES.diamond },
      master: { key: "master", label: "7만 + Lv.282", level: 282, exp: 0, bosses: master },
      grandmaster: { key: "grandmaster", label: "11만 + Lv.282", level: 282, exp: 0, bosses: grand },
      grandmaster281: { key: "grandmaster281", label: "281+그마", level: 281, exp: 0, bosses: grand },
      grandmaster285: { key: "grandmaster285", label: "285+그마", level: 285, exp: 0, bosses: grand },
      challenger: { key: "challenger", label: "15만 + Lv.285", level: 285, exp: 0, bosses: chall },
      reset: { key: "reset", label: "초기화", level: 0, exp: 0, bosses: {} }
    };
  })();

  function cwBoss(id) {
    for (var i = 0; i < CW_BOSSES.length; i++) if (CW_BOSSES[i].id === id) return CW_BOSSES[i];
    return null;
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
   *  · bosses 값이 null/없으면 미격파. 난이도는 그 이하 난이도까지 자동 완료로 합산된다.
   * 반환: { level:{point,coin}, boss:{point,coin,advancedCoin}, totalPoint, totalCoin,
   *         totalAdvancedCoin, tier, nextTier, blocked, tiers:[...], max }
   */
  function challengersCalc(opts) {
    opts = opts || {};
    var level = clamp(int(opts.level, 0), 0, 295);
    var exp = clamp(num(opts.exp, 0), 0, 99.999);
    var lvSum = level < 260 ? { point: 0, coin: 0 } : cwLevelSum(level, exp);
    var sel = opts.bosses || {};
    var bPoint = 0, bCoin = 0, bAdv = 0, rows = [];
    for (var i = 0; i < CW_BOSSES.length; i++) {
      var b = CW_BOSSES[i];
      var d = sel[b.id];
      var idx = d ? cwDiffIndex(b, d) : -1;
      if (idx < 0) { rows.push({ id: b.id, name: b.name, diff: null, point: 0, coin: 0, advancedCoin: 0 }); continue; }
      var p = 0, c = 0, a = 0;
      for (var j = 0; j <= idx; j++) { p += b.diffs[j][1]; c += b.diffs[j][2]; a += b.diffs[j][3]; }
      bPoint += p; bCoin += c; bAdv += a;
      rows.push({ id: b.id, name: b.name, diff: b.diffs[idx][0], point: p, coin: c, advancedCoin: a });
    }
    var total = lvSum.point + bPoint;
    var hildeIdx = CW_HILDE_ORDER.indexOf(sel.hilde || "");
    var tier = null, blocked = null, reached = [];
    for (var t = 0; t < CW_TIERS.length; t++) {
      var T = CW_TIERS[t];
      if (total < T.point) break;
      reached.push(T);
      var gateOk = !T.hilde || (hildeIdx >= 0 && CW_HILDE_ORDER.indexOf(T.hilde) <= hildeIdx);
      if (gateOk) tier = T;
    }
    var last = reached.length ? reached[reached.length - 1] : null;
    if (last && last.hilde && last !== tier) blocked = { name: last.name, hilde: last.hilde, label: CW_HILDE_LABEL[last.hilde] };
    var nextTier = null;
    if (tier) {
      for (var q = 0; q < CW_TIERS.length; q++) if (CW_TIERS[q].point > total) { nextTier = CW_TIERS[q]; break; }
    } else {
      nextTier = CW_TIERS[0];
    }
    return {
      level: lvSum, boss: { point: bPoint, coin: bCoin, advancedCoin: bAdv },
      totalPoint: total, totalCoin: lvSum.coin + bCoin, totalAdvancedCoin: bAdv,
      tier: tier ? { n: tier.n, name: tier.name, point: tier.point } : null,
      nextTier: nextTier ? { n: nextTier.n, name: nextTier.name, point: nextTier.point,
        need: Math.max(0, nextTier.point - total), hilde: nextTier.hilde || null } : null,
      blocked: blocked,
      tiers: CW_TIERS.map(function (T2) {
        var gateOk = !T2.hilde || (hildeIdx >= 0 && CW_HILDE_ORDER.indexOf(T2.hilde) <= hildeIdx);
        return { n: T2.n, name: T2.name, point: T2.point, reached: total >= T2.point, gateOk: gateOk,
          hilde: T2.hilde || null };
      }),
      bossRows: rows,
      max: { level: 51900, boss: 159700, coin: 36000 + 51000, advanced: 620 }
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
  /**
   * 심볼 성장 계산(한 지역).
   * opts = { region:"세르니움", from:1, to:11, useArtifact:true, useWeekly:true, perDayExtra:0 }
   * 반환: { region, type, from, to, growth, meso, daily, perDay, days, mainStat }
   */
  function symbolsCalc(opts) {
    opts = opts || {};
    var reg = symbolRegion(opts.region) || SYMBOL_REGIONS[0];
    var max = symbolMaxLevel(reg.type);
    var from = clamp(int(opts.from, 1) || 1, 1, max);
    var to = clamp(int(opts.to, max) || max, 1, max);
    if (to < from) to = from;
    var growth = 0, meso = 0, i;
    for (i = from; i < to; i++) {
      growth += symbolGrowthReq(reg.type, i);
      meso += (reg.costs[i - 1] || 0) * 10000;
    }
    var daily = reg.daily + (opts.useArtifact === false ? 0 : (SYMBOL_CONST.artifact[reg.type] || 0));
    var weekly = (reg.type === "arcane" && opts.useWeekly !== false ? SYMBOL_CONST.arcWeekly : 0);
    var perDay = daily + weekly / 7 + num(opts.perDayExtra, 0);
    return {
      region: reg.key, type: reg.type, from: from, to: to, maxLevel: max,
      growth: growth, meso: meso, daily: daily, weekly: weekly,
      perDay: perDay, days: perDay > 0 && growth > 0 ? Math.ceil(growth / perDay) : 0,
      mainStat: SYMBOL_CONST.mainPerLevel[reg.type] * (to - from)
    };
  }
  /* 여러 심볼 한꺼번에: { "세르니움": [현재, 목표], ... } */
  function symbolsCalcAll(levels, opts) {
    opts = opts || {};
    var rows = [], growth = 0, meso = 0, maxDays = 0;
    for (var key in levels) {
      var lv = levels[key] || [];
      var r = symbolsCalc({ region: key, from: lv[0], to: lv[1], useArtifact: opts.useArtifact, useWeekly: opts.useWeekly });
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
   *    없으면 (4×주스탯+부스탯)/100 × 공격력 × 1.3 × (1+데미지%) × (1+최종뎀%) 로 근사한다.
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
    boss: libBoss, bossByName: libBossByName, diffLabel: diffLabel, normDiff: normDiff
  };
  C5.challengers = {
    BOSSES: CW_BOSSES, TIERS: CW_TIERS, LEVEL_ROWS: LEVEL_ROWS, PRESETS: CW_PRESETS,
    SUPER: CW_SUPER, calc: challengersCalc, levelPoints: levelPoints, levelSum: cwLevelSum,
    boss: cwBoss
  };
  C5.crystals = {
    WEEKLY: CRYSTAL_WEEKLY, MONTHLY: CRYSTAL_MONTHLY, LIMIT: CRYSTAL_LIMIT, ID_LIMIT: CRYSTAL_ID_LIMIT,
    calc: crystalsCalc, boss: crystalBoss, price: crystalPrice
  };
  C5.symbols = {
    REGIONS: SYMBOL_REGIONS, CONST: SYMBOL_CONST,
    calc: symbolsCalc, calcAll: symbolsCalcAll, growthReq: symbolGrowthReq, maxLevel: symbolMaxLevel
  };
  C5.convert = { estimate: convertEstimate, CLASS_COEF: CLASS_COEF };

  /* ── 페이지 훅 (index.html 이 직접 호출) ───────────────────────────────── */
  C5._api = null;
  C5._st = null;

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
  /* 저장된 상태 + 캐릭터 레벨을 합친 '지금 계산기 상태' */
  C5._cwEffective = function () {
    var saved = C5._read(C5._KEY_CW, null);
    var base = C5._defaultCwState();
    if (!saved || !saved.bosses) return base;
    var st = { level: clamp(int(saved.level, 0), 0, 295), exp: num(saved.exp, 0), bosses: {}, touched: !!saved.touched };
    /* 사용자가 손대기 전이면 캐릭터 레벨을 계속 따라간다 */
    if (!st.touched && !st.level && base.level) st.level = base.level;
    for (var i = 0; i < CW_BOSSES.length; i++) {
      var b = CW_BOSSES[i], v = saved.bosses[b.id];
      st.bosses[b.id] = v && cwDiffIndex(b, v) >= 0 ? v : null;
    }
    return st;
  };
  C5.calc = {
    liberation: liberationCalc, challengers: challengersCalc, crystals: crystalsCalc,
    symbols: symbolsCalc, convert: convertEstimate, estimateTraces: liberationEstimateTraces
  };

  /* localStorage helpers (실패해도 조용히) */
  C5._KEY_CW = "c5c_cw_v1";
  C5._KEY_LIB = "c5c_lib_v1";
  C5._KEY_MESO = "c5c_meso_v1";
  C5._read = function (k, dflt) {
    try {
      var s = root.localStorage && root.localStorage.getItem(k);
      if (s) return JSON.parse(s);
    } catch (e) {}
    return C5._MEM[k] !== undefined ? C5._MEM[k] : dflt;
  };
  C5._write = function (k, v) {
    C5._MEM[k] = v;                       /* localStorage 를 못 쓰는 환경에서도 동작 */
    try { if (root.localStorage) root.localStorage.setItem(k, JSON.stringify(v)); } catch (e) {}
  };
  C5._MEM = {};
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
  C5._defaultCwState = function () {
    var lv = C5._charLevel();
    /* 기본은 '캐릭터 레벨만' — 보스 미션은 사용자가 고르거나 빠른 설정으로 채운다 */
    return { level: lv >= 260 ? lv : 0, exp: 0, bosses: {} };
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
    ".c5c input[type=date],.c5c input[type=number],.c5c select{background:#101218;color:#e9ebf2;",
    "border:1px solid #2f3341;border-radius:7px;padding:5px 7px;font:inherit;font-size:12px;min-width:0}",
    ".c5c input[type=number]{width:74px;text-align:right}",
    ".c5c input:disabled{opacity:.85;border-style:dashed;background:#0d0e13}",
    ".c5c button{background:#1b1e27;color:#e9ebf2;border:1px solid #2f3341;border-radius:7px;",
    "padding:5px 9px;font:inherit;font-size:12px;font-weight:600;cursor:pointer}",
    ".c5c button.on{background:linear-gradient(180deg,#2a1113,#1d0d0f);border-color:#7f1d1d;color:#ffc2c2}",
    ".c5c button:active{transform:translateY(1px)}",
    ".c5c-b{display:flex;align-items:center;gap:6px;padding:5px 0;border-top:1px solid #22252f;font-size:12.5px}",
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
    ".c5c-kv{background:#12141a;border:1px solid #23262f;border-radius:8px;padding:7px 9px}",
    ".c5c-kv b{display:block;font-size:14px;color:#e9ebf2;font-variant-numeric:tabular-nums}",
    ".c5c-kv span{font-size:11px;color:#8b93a6}",
    ".c5c-tbl{width:100%;border-collapse:collapse;font-size:12px;margin-top:6px}",
    ".c5c-tbl th{color:#8b93a6;font-weight:600;text-align:right;padding:4px 5px;border-bottom:1px solid #262934;white-space:nowrap}",
    ".c5c-tbl th:first-child{text-align:left}",
    ".c5c-tbl td{padding:4px 5px;border-bottom:1px solid #1c1f28;text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}",
    ".c5c-tbl td:first-child{text-align:left;color:#cfd4e0}",
    ".c5c-tbl tr.pass td:first-child{color:#ffb4b4}",
    ".c5c-scroll{max-height:264px;overflow:auto;-webkit-overflow-scrolling:touch}",
    ".c5c-note{font-size:11px;color:#7c8398;margin-top:6px;line-height:1.45}",
    ".c5c-warn{font-size:11.5px;color:#fca5a5;margin-top:6px}",
    ".c5c-tag{display:inline-block;font-size:10.5px;color:#ffb4b4;background:rgba(239,68,68,.12);",
    "border:1px solid rgba(239,68,68,.35);border-radius:99px;padding:1px 7px;margin-left:5px}",
    ".c5c-bg{display:grid;grid-template-columns:repeat(auto-fit,minmax(128px,1fr));gap:5px;margin-top:6px}",
    ".c5c-bg .it{display:flex;align-items:center;justify-content:flex-start;gap:5px;background:#12141a;border:1px solid #23262f;",
    "border-radius:8px;padding:4px 6px;font-size:11.5px}",
    ".c5c-bg .it img{width:20px;height:20px;border-radius:4px;object-fit:contain;object-position:center;display:block;margin:0 auto;flex:0 0 auto}",
    ".c5c-bg .it .nm{flex:1 1 auto;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#cfd4e0}",
    ".c5c-bg .it select{font-size:11px;padding:2px 3px;border-radius:5px}",
    ".c5c-bg .it.done{border-color:rgba(239,68,68,.45);background:rgba(239,68,68,.08)}"
  ].join("");

  function style() {
    if (!root.document) return;
    if (root.document.getElementById(CSS_ID)) return;
    var st = root.document.createElement("style");
    st.id = CSS_ID; st.textContent = CSS;
    (root.document.head || root.document.documentElement).appendChild(st);
  }
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  /* 보스 id → 실제 아이콘 파일명 (앱 assets/ 에 있는 이름과 맞춘다)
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
  /* 온보딩·설정의 패스 선택(genPass·genPlus) — 계산기 기본값이 이 값을 따르게 한다(37차) */
  function prefsOf() {
    try { if (root.CH5 && typeof root.CH5.prefs === "function") return root.CH5.prefs() || {}; } catch (e) {}
    return {};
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
      bosses[b.id] = { difficulty: keys[keys.length - 1], party: 1, cleared: false };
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
      }
    }
    return {
      startDate: ymd(todayLocal()), stage: "van-leon",   /* 기본 = 퀘스트 처음(반 레온)부터 남은 6,500 */
      pass: passFromChar ? (lib.pass !== false) : (pf.genPass !== false),
      passSrc: passFromChar ? "char" : "prefs",
      plus: pf.genPlus !== false,
      held: null, weeks: 1, bosses: bosses
    };
  }
  function libState(api) {
    var saved = C5._read(C5._KEY_LIB, null);
    var base = libDefaults(api);
    if (!saved || typeof saved !== "object") return base;
    var st = {
      startDate: saved.startDate || base.startDate,
      stage: saved.stage || base.stage,
      pass: saved.pass === undefined ? base.pass : !!saved.pass,
      held: (saved.held === 0 || saved.held) ? num(saved.held) : null,
      weeks: saved.weeks ? clamp(int(saved.weeks, 1), 1, 60) : 1,
      editing: !!saved.editing,
      passSrc: (saved.pass === undefined) ? base.passSrc : "saved",
      plus: base.plus,
      bosses: {}
    };
    for (var i = 0; i < LIB_BOSSES.length; i++) {
      var b = LIB_BOSSES[i];
      var s = (saved.bosses || {})[b.id] || {};
      st.bosses[b.id] = {
        difficulty: s.difficulty && b.diffs[s.difficulty] != null ? s.difficulty : base.bosses[b.id].difficulty,
        party: clamp(int(s.party, 1) || 1, 1, 6),
        cleared: !!s.cleared
      };
    }
    return st;
  }

  /* 해방 계산기는 3번·4번 두 탭에 동시에 붙는다 — 상태를 바꾸면 양쪽을 같이 다시 그린다 */
  function libBoxes() {
    return findMounts("liberation", "calc-lib");
  }
  function paintLibAll(api) {
    var boxes = libBoxes(), i;
    for (i = 0; i < boxes.length; i++) {
      try { paintLib(api, boxes[i]); } catch (e) {}
    }
    return boxes.length;
  }

  function paintLib(api, box) {
    var st = libState(api);
    var lib = api && api.liberation ? api.liberation() : null;
    var sched = api && api.scheduler ? api.scheduler() : null;
    /* 자동 흔적은 '지금 체크된 이번 주 격파'만 반영 — 체크를 풀면 그 보스 몫은 빠진다 */
    var libForEst = lib;
    if (lib && lib.cleared) {
      libForEst = { pass: lib.pass, cleared: lib.cleared.filter(function (rec) {
        var bb = libBossByName(rec[0]);
        return !!bb && !!st.bosses[bb.id] && !!st.bosses[bb.id].cleared;
      }) };
    }
    var est = liberationEstimateTraces({ liberation: libForEst, scheduler: sched, genesisPass: st.pass,
      party: 1, weeks: st.weeks, manual: st.held });
    var res = liberationCalc({ startDate: st.startDate, heldTraces: est.traces, stage: st.stage,
      genesisPass: st.pass, bosses: st.bosses });
    var editing = !!st.editing;
    var h = [];
    h.push('<div class="c5c">');
    /* 상단 설정 */
    h.push('<div class="c5c-row">');
    h.push('<label class="c5c-f">시작일 <input type="date" data-k="startDate" value="' + esc(st.startDate) + '"></label>');
    h.push('<label class="c5c-f">지금 단계 <select data-k="stage">');
    for (var i = 0; i < LIB_STAGES.length; i++) {
      var sg = LIB_STAGES[i];
      h.push('<option value="' + sg.id + '"' + (sg.id === st.stage ? " selected" : "") + '>' + esc(sg.name) + " · " + comma(sg.need) + '</option>');
    }
    h.push('</select></label>');
    h.push('<button type="button" data-a="pass" class="' + (st.pass ? "on" : "") + '">제네시스 패스 ' + (st.pass ? "ON · 3배" : "OFF") + '</button>');
    h.push('</div>');
    h.push('<div class="c5c-note">패스 기본값: ' + (st.passSrc === "char"
      ? "<b>캐릭터의 대적자의 힘</b>(게임 안 보유 여부)"
      : (st.passSrc === "saved" ? "<b>이 계산기에서 마지막으로 고른 값</b>"
        : "<b>온보딩·설정의 패스 선택</b>")) + ' — 버튼으로 바꾸면 이 계산기에만 적용됩니다.</div>');

    /* 보유 흔적 — 기본 비활성(자동), [수정] 눌렀을 때만 입력 */
    h.push('<div class="c5c-row">');
    h.push('<label class="c5c-f">현재 보유 흔적 <input type="number" data-k="held" min="0" max="6500" step="1"' +
      (editing ? "" : " disabled") + ' value="' + esc(est.traces) + '"></label>');
    if (editing) h.push('<button type="button" data-a="auto-held">자동 복귀</button>');
    else h.push('<button type="button" data-a="edit-held">수정</button>');
    h.push('<label class="c5c-f">주 가정 <input type="number" data-k="weeks" min="1" max="60" step="1" value="' + st.weeks + '"></label>');
    h.push('</div>');
    h.push('<div class="c5c-note">' + (editing ? "직접 입력값을 씁니다. <b>자동 복귀</b>를 누르면 다시 자동 계산값으로 돌아갑니다." :
      "자동 계산: " + esc(est.basis) + (est.capped ? " · 6,500 상한 적용" : "")) + '</div>');

    /* 보스 스케줄 */
    h.push('<div class="c5c-note"><b>주간 흔적 보스</b> — 난이도·인원(파티)을 고르면 <b>내림(흔적÷인원)</b> 후 ' +
      (st.pass ? "<b>×3</b>" : "×1") + '로 계산합니다.</div>');
    for (var k = 0; k < LIB_BOSSES.length; k++) {
      var b = LIB_BOSSES[k], cfg = st.bosses[b.id];
      var gain = libPerBoss(b, cfg.difficulty, cfg.party, st.pass ? 3 : 1);
      h.push('<div class="c5c-b">' + icon(api, b.id) +
        '<span class="nm">' + esc(b.name) + (b.cycle === "monthly" ? '<span class="c5c-tag">월간</span>' : "") + '</span>');
      h.push('<select data-k="diff" data-boss="' + b.id + '">');
      for (var dd in b.diffs) {
        h.push('<option value="' + dd + '"' + (dd === cfg.difficulty ? " selected" : "") + '>' + diffLabel(dd) +
          " " + comma(b.diffs[dd]) + '</option>');
      }
      h.push('</select>');
      h.push('<input type="number" data-k="party" data-boss="' + b.id + '" min="1" max="' +
        ((b.maxParty && b.maxParty[cfg.difficulty]) || 6) + '" step="1" value="' + cfg.party + '" title="파티 인원">');
      h.push('<label class="c5c-f"><input type="checkbox" data-k="cleared" data-boss="' + b.id + '"' +
        (cfg.cleared ? " checked" : "") + '> ' + (b.cycle === "monthly" ? "이번 달" : "이번 주") + ' 격파</label>');
      h.push('<span class="pt' + (gain ? "" : " zero") + '">' + comma(gain) + '</span>');
      h.push('</div>');
    }

    /* 결과 */
    h.push('<div class="c5c-out">');
    if (!res.feasible) {
      h.push('<div class="big">계산할 수 없어요</div><div class="sub">' + esc(res.reason) + '</div>');
    } else if (res.days === 0) {
      h.push('<div class="big">해방 가능 · 흔적 충분</div>');
      h.push('<div class="sub">' + (res.remaining <= 0 ? "이번 단계 요구 흔적을 이미 채웠습니다." : "이번 주 격파분으로 바로 완료됩니다.") + '</div>');
    } else {
      h.push('<div class="big">' + esc(res.endLabel) + ' 해방</div>');
      h.push('<div class="sub">' + comma(res.days) + '일 남음 · 약 ' + Math.ceil(res.days / 7) + '주</div>');
    }
    h.push('<div class="c5c-grid">');
    h.push('<div class="c5c-kv"><span>주간 흔적</span><b>' + comma(res.weeklyGain) + '</b></div>');
    h.push('<div class="c5c-kv"><span>월간 흔적(검은 마법사)</span><b>' + comma(res.monthlyGain) + '</b></div>');
    h.push('<div class="c5c-kv"><span>남은 흔적</span><b>' + comma(res.remaining) + '</b></div>');
    h.push('<div class="c5c-kv"><span>단계 누적 요구</span><b>' + comma(res.stageNeed) + '</b></div>');
    h.push('</div></div>');

    /* 주차별 누적 */
    if (res.weeks && res.weeks.length) {
      h.push('<div class="c5c-scroll"><table class="c5c-tbl"><thead><tr><th>주차</th><th>획득</th><th>누적</th><th>남은</th></tr></thead><tbody>');
      for (var w = 0; w < res.weeks.length && w < 60; w++) {
        var r = res.weeks[w];
        h.push('<tr class="' + (r.mult === 3 ? "pass" : "") + '"><td>' + esc(r.label) + '</td><td>' +
          comma(r.gained) + '</td><td>' + comma(r.cumulative) + '</td><td>' + comma(r.remaining) + '</td></tr>');
      }
      h.push('</tbody></table></div>');
    }
    h.push('<div class="c5c-note">퀘스트 단계 누적: 반 레온 500 · 아카이럼 500 · 매그너스 500 · 스우 1,000 · 데미안 1,000 · ' +
      '윌 1,000 · 루시드 1,000 · 진 힐라 1,000 = <b>6,500</b>. 주간 초기화는 목요일 0시, 월간(검은 마법사)은 매월 1일 0시.<br>' +
      '패스 종료 ' + GENESIS_PASS_END + ' 이후에는 ×1로 계산됩니다 · 파티 최대 인원: 스우 2인, 나머지 6인.</div>');
    h.push('</div>');
    box.innerHTML = h.join("");

    function save() { C5._write(C5._KEY_LIB, st); }
    box.onclick = function (e) {
      var t = e.target.closest ? e.target.closest("[data-a]") : null;
      if (!t) return;
      var a = t.getAttribute("data-a");
      if (a === "pass") { st.pass = !st.pass; save(); paintLibAll(api); }
      else if (a === "edit-held") {
        st.editing = true; save(); paintLibAll(api);
        var inp = box.querySelector('[data-k="held"]');
        if (inp) { inp.disabled = false; inp.focus(); inp.select && inp.select(); }
      }
      else if (a === "auto-held") { st.held = null; st.editing = false; save(); paintLibAll(api); }
    };
    box.onchange = function (e) {
      var t = e.target, key = t.getAttribute && t.getAttribute("data-k");
      if (!key) return;
      var boss = t.getAttribute("data-boss");
      if (key === "startDate") st.startDate = t.value || st.startDate;
      else if (key === "stage") st.stage = t.value;
      else if (key === "weeks") st.weeks = clamp(int(t.value, 1) || 1, 1, 60);
      else if (key === "held") { st.held = clamp(int(t.value, 0), 0, LIB_TOTAL); st.editing = true; }
      else if (key === "diff" && boss) st.bosses[boss].difficulty = t.value;
      else if (key === "party" && boss) {
        var bb = libBoss(boss);
        var maxp = (bb.maxParty && bb.maxParty[st.bosses[boss].difficulty]) || 6;
        st.bosses[boss].party = clamp(int(t.value, 1) || 1, 1, maxp);
      }
      else if (key === "cleared" && boss) st.bosses[boss].cleared = !!t.checked;
      else return;
      save();
      paintLibAll(api);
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
  function paintMeso(api, box) {
    var st = mesoState(api);
    var sched = api && api.scheduler ? api.scheduler() : null;
    var h = [];
    h.push('<div class="c5c">');
    h.push('<div class="c5c-note">본서버 결정석 조정가(2026-10-22 적용) · 파티로 잡으면 <b>판매가 ÷ 인원(내림)</b>이 내 몫 · ' +
      '캐릭터당 주 <b>12마리</b>, 메이플ID당 주 <b>' + CRYSTAL_ID_LIMIT + '개</b>.</div>');
    var picks = [];
    for (var i = 0; i < CRYSTAL_WEEKLY.length; i++) {
      var b = CRYSTAL_WEEKLY[i];
      var sel = st.picks[b.id] || null;
      var on = !!(sel && sel.on);
      var diff = (sel && sel.diff) || b.diffs[0][0];
      var party = (sel && sel.party) || 1;
      var per = on ? floor(crystalPrice(b, diff) / clamp(party, 1, b.maxParty || 6)) : 0;
      picks.push({ id: b.id, diff: diff, party: party, on: on });
      h.push('<div class="c5c-b">');
      h.push('<input type="checkbox" data-a="pick" data-boss="' + b.id + '"' + (on ? " checked" : "") + '>');
      h.push('<span class="nm">' + esc(b.name) + '</span>');
      h.push('<select data-k="mdiff" data-boss="' + b.id + '"' + (on ? "" : " disabled") + '>');
      for (var d = 0; d < b.diffs.length; d++) {
        h.push('<option value="' + b.diffs[d][0] + '"' + (b.diffs[d][0] === diff ? " selected" : "") + '>' +
          b.diffs[d][0] + '</option>');
      }
      h.push('</select>');
      h.push('<input type="number" data-k="mparty" data-boss="' + b.id + '" min="1" max="' + (b.maxParty || 6) +
        '" step="1" value="' + party + '"' + (on ? "" : " disabled") + '>');
      h.push('<span class="pt' + (per ? "" : " zero") + '">' + (per ? won(per) : "-") + '</span>');
      h.push('</div>');
    }
    var res = crystalsCalc({ picks: picks, monthly: [st.monthly] });
    h.push('<div class="c5c-row" style="margin-top:8px"><label class="c5c-f"><input type="checkbox" data-a="monthly"' +
      (st.monthly.on ? " checked" : "") + '> 검은 마법사(월간)</label>');
    h.push('<select data-k="bmage"' + (st.monthly.on ? "" : " disabled") + '>' +
      '<option value="하드"' + (st.monthly.diff === "하드" ? " selected" : "") + '>하드</option>' +
      '<option value="익스트림"' + (st.monthly.diff === "익스트림" ? " selected" : "") + '>익스트림</option></select>');
    h.push('<input type="number" data-k="bmageparty" min="1" max="6" step="1" value="' + (st.monthly.party || 1) + '"' +
      (st.monthly.on ? "" : " disabled") + '>');
    h.push('<span class="pt' + (res.monthlyTotal ? "" : " zero") + '">' + (res.monthlyTotal ? won(res.monthlyTotal) : "-") + '</span></div>');

    h.push('<div class="c5c-out">');
    h.push('<div class="big">주간 ' + won(res.weeklyTotal) + ' 메소</div>');
    h.push('<div class="sub">결정석 ' + res.count + ' / ' + res.limit + '개' +
      (res.monthlyTotal ? ' · 월간(검은 마법사) ' + won(res.monthlyTotal) + ' 별도' : '') + '</div>');
    h.push('<div class="c5c-grid">');
    h.push('<div class="c5c-kv"><span>1주 합계</span><b>' + won(res.weeklyTotal) + '</b></div>');
    h.push('<div class="c5c-kv"><span>4주 합계 (주간 × 4)</span><b>' + won(res.weeklyTotal * 4) + '</b></div>');
    h.push('<div class="c5c-kv"><span>월 환산 (주간 × 4.345 + 월간)</span><b>' + won(res.weeklyTotal * 4.345 + res.monthlyTotal) + '</b></div>');
    h.push('<div class="c5c-kv"><span>선택</span><b>' + res.count + ' / ' + res.limit + '</b></div>');
    h.push('</div>');
    if (res.over) {
      h.push('<div class="c5c-warn">⚠ 결정석은 캐릭터당 주 12개까지 → 낮은 ' + res.dropped.length + '개는 빠졌습니다: ' +
        esc(res.dropped.map(function (x) { return x.name + "(" + won(x.perPerson) + ")"; }).join(", ")) + '</div>');
    }
    if (sched && sched.cleared && sched.cleared.length) {
      h.push('<div class="c5c-note">스케줄러 기준 이번 주 격파 ' + sched.cleared.length + '건 · 결정석 ' +
        num(sched.weekly_clears) + '/' + num(sched.weekly_limit) + '</div>');
    }
    h.push('</div></div>');
    box.innerHTML = h.join("");

    function save() { C5._write(C5._KEY_MESO, st); }
    box.onclick = function (e) {
      var t = e.target;
      var a = t.getAttribute && t.getAttribute("data-a");
      if (!a) return;
      if (a === "pick") {
        var id = t.getAttribute("data-boss");
        var b = crystalBoss(id);
        st.picks[id] = st.picks[id] || {};
        st.picks[id].on = !!t.checked;
        if (!st.picks[id].diff) st.picks[id].diff = b.diffs[0][0];
        if (!st.picks[id].party) st.picks[id].party = 1;
        save(); paintMeso(api, box);
      } else if (a === "monthly") {
        st.monthly.on = !!t.checked; save(); paintMeso(api, box);
      }
    };
    box.onchange = function (e) {
      var t = e.target, key = t.getAttribute && t.getAttribute("data-k");
      if (!key) return;
      var id = t.getAttribute("data-boss");
      if (key === "mdiff" && id) { st.picks[id] = st.picks[id] || { on: true }; st.picks[id].diff = t.value; }
      else if (key === "mparty" && id) { st.picks[id] = st.picks[id] || { on: true }; st.picks[id].party = clamp(int(t.value, 1) || 1, 1, 6); }
      else if (key === "bmage") st.monthly.diff = t.value;
      else if (key === "bmageparty") st.monthly.party = clamp(int(t.value, 1) || 1, 1, 6);
      else return;
      save(); paintMeso(api, box);
    };
  }

  /* ── 6-3. 챌섭 시즌5 포인트/티어 ──────────────────────────────────────── */
  function cwState(api) {
    return C5._cwEffective();
  }
  function paintCw(api, box) {
    var st = cwState(api);
    var res = challengersCalc(st);
    var h = [];
    h.push('<div class="c5c">');
    h.push('<div class="c5c-row"><span class="c5c-f">빠른 설정</span>');
    ["emerald", "diamond", "master", "grandmaster281", "grandmaster285", "challenger", "reset"].forEach(function (k) {
      h.push('<button type="button" data-a="preset" data-p="' + k + '">' + esc(CW_PRESETS[k].label) + '</button>');
    });
    h.push('</div>');
    h.push('<div class="c5c-row">');
    h.push('<label class="c5c-f">목표 레벨 <input type="number" data-k="level" min="260" max="295" step="1" value="' + (st.level || "") + '"></label>');
    h.push('<label class="c5c-f">경험치% <input type="number" data-k="cwexp" min="0" max="99.9" step="0.1" value="' + st.exp + '"></label>');
    h.push('<span class="c5c-note" style="margin:0">캐릭터 레벨 자동 반영 · 클리어 난이도 이하 자동 완료</span>');
    h.push('</div>');
    h.push('<div class="c5c-bg">');
    for (var i = 0; i < CW_BOSSES.length; i++) {
      var b = CW_BOSSES[i], sel = st.bosses[b.id];
      h.push('<div class="it' + (sel ? " done" : "") + '">' + icon(api, b.id) + '<span class="nm">' + esc(b.name) + '</span>');
      h.push('<select data-k="cwboss" data-boss="' + b.id + '"><option value="">—</option>');
      for (var d = 0; d < b.diffs.length; d++) {
        h.push('<option value="' + b.diffs[d][0] + '"' + (sel === b.diffs[d][0] ? " selected" : "") + '>' +
          diffLabel(b.diffs[d][0]) + ' ' + comma(b.diffs[d][1]) + '</option>');
      }
      h.push('</select></div>');
    }
    h.push('</div>');

    h.push('<div class="c5c-out">');
    h.push('<div class="big">' + comma(res.totalPoint) + '점' + (res.tier ? ' · ' + res.tier.name : '') + '</div>');
    h.push('<div class="sub">레벨 미션 ' + comma(res.level.point) + ' + 보스 미션 ' + comma(res.boss.point) +
      ' · 코인 ' + comma(res.totalCoin) + (res.totalAdvancedCoin ? ' · 상급 ' + comma(res.totalAdvancedCoin) : '') + '</div>');
    h.push('<div class="c5c-grid">');
    if (res.nextTier) {
      h.push('<div class="c5c-kv"><span>다음 티어</span><b>' + esc(res.nextTier.name) + '</b></div>');
      h.push('<div class="c5c-kv"><span>' + comma(res.nextTier.point) + '까지</span><b>+' + comma(res.nextTier.need) + '점</b></div>');
    } else {
      h.push('<div class="c5c-kv"><span>다음 티어</span><b>최고 티어</b></div>');
    }
    h.push('<div class="c5c-kv"><span>챌린저스 코인</span><b>' + comma(res.totalCoin) + '</b></div>');
    h.push('<div class="c5c-kv"><span>상급 코인</span><b>' + comma(res.totalAdvancedCoin) + '</b></div>');
    h.push('</div>');
    if (res.blocked) {
      h.push('<div class="c5c-warn">⚠ ' + esc(res.blocked.name) + ' 티어는 <b>' + esc(res.blocked.label) + ' 1인 격파</b>가 있어야 받을 수 있습니다.</div>');
    }
    h.push('<div class="c5c-note">티어: ' + CW_TIERS.map(function (t) { return t.name + ' ' + comma(t.point); }).join(' · ') +
      '<br>슈퍼챌린저는 점수가 아니라 ' + esc(CW_SUPER.note) + '.</div>');
    h.push('</div></div>');
    box.innerHTML = h.join("");

    function save() { st.touched = true; C5._write(C5._KEY_CW, st); }
    box.onclick = function (e) {
      var t = e.target.closest ? e.target.closest("[data-a]") : null;
      if (!t) return;
      if (t.getAttribute("data-a") !== "preset") return;
      var p = CW_PRESETS[t.getAttribute("data-p")];
      if (!p) return;
      st = { level: p.level, exp: p.exp || 0, bosses: Object.assign({}, p.bosses), touched: true };
      save(); paintCw(api, box);
      /* 상단 진행/티어 줄도 같이 맞춘다 */
      try { if (api && typeof api.rerender === "function") api.rerender(); } catch (e) {}
    };
    box.onchange = function (e) {
      var t = e.target, key = t.getAttribute && t.getAttribute("data-k");
      if (!key) return;
      var id = t.getAttribute("data-boss");
      if (key === "level") st.level = clamp(int(t.value, 0), 0, 295);
      else if (key === "cwexp") st.exp = clamp(num(t.value, 0), 0, 99.999);
      else if (key === "cwboss" && id) st.bosses[id] = t.value || null;
      else return;
      save(); paintCw(api, box);
    };
  }

  /* ── 6-4. 심볼 · 환산 (마운트 자리가 있으면 붙는다) ───────────────────── */
  function paintSymbol(api, box) {
    var regions = SYMBOL_REGIONS;
    var st = { region: regions[0].key, from: 1, to: 20 };
    function render(r) {
      var res = symbolsCalc({ region: r.region, from: r.from, to: r.to });
      var h = ['<div class="c5c">'];
      h.push('<div class="c5c-row"><label class="c5c-f">지역 <select data-k="sregion">' +
        regions.map(function (g) { return '<option value="' + g.key + '"' + (g.key === r.region ? ' selected' : '') + '>' + g.key + '</option>'; }).join('') +
        '</select></label>');
      h.push('<label class="c5c-f">현재 <input type="number" data-k="sfrom" min="1" max="20" value="' + r.from + '"></label>');
      h.push('<label class="c5c-f">목표 <input type="number" data-k="sto" min="1" max="20" value="' + r.to + '"></label></div>');
      h.push('<div class="c5c-out"><div class="big">' + comma(res.growth) + '개 필요</div>');
      h.push('<div class="sub">' + res.region + ' ' + res.from + ' → ' + res.to + '레벨 · ' + money(res.meso) + ' 메소</div>');
      h.push('<div class="c5c-grid"><div class="c5c-kv"><span>하루 획득</span><b>' + res.daily + (res.weekly ? ' +주' + res.weekly : '') + '</b></div>');
      h.push('<div class="c5c-kv"><span>예상 일수</span><b>' + res.days + '일</b></div>');
      h.push('<div class="c5c-kv"><span>주스탯</span><b>+' + comma(res.mainStat) + '</b></div></div></div>');
      h.push('<div class="c5c-note">성장치: 아케인 n→n+1 = n²+11 · 어센틱/그랜드 = 9n²+20n · 비용은 2026-09-17 인하 반영. ' +
        '아케인은 주간 콘텐츠(에르다 스펙트럼 240개)와 유니온 아티팩트 지급을 포함합니다.</div></div>');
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
      h.push('<div class="c5c-row"><label class="c5c-f">직업 <select data-k="ccls"><option value="">선택</option>' +
        Object.keys(CLASS_COEF).map(function (k) { return '<option value="' + k + '"' + (k === st.cls ? ' selected' : '') + '>' + k + '</option>'; }).join('') +
        '</select></label></div>');
      h.push('<div class="c5c-out"><div class="big">환산 ' + comma(r.conv) + '</div>');
      h.push('<div class="sub">' + esc(r.note) + '</div>');
      h.push('<div class="c5c-grid">');
      h.push('<div class="c5c-kv"><span>스탯공격력</span><b>' + comma(r.statAtk) + '</b></div>');
      h.push('<div class="c5c-kv"><span>전투력(참고)</span><b>' + money(r.cp) + '</b></div>');
      h.push('<div class="c5c-kv"><span>DPS(참고)</span><b>' + money(r.dps) + '</b></div>');
      h.push('</div></div>');
      h.push('<div class="c5c-note">간이 추정입니다 — 스탯창 <b>최대 스탯공격력</b>을 넣으면 오차가 줄고, ' +
        '넣지 않으면 (4×주스탯+부스탯)/100×공격력×1.3×(1+데미지)×(1+최종뎀)으로 근사합니다. ' +
        '직업 계수는 렌 기준 비율만 적용한 값이라 ±10% 이상 차이가 날 수 있습니다.</div></div>');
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

  C5.mount = function (api) {
    C5._api = api || null;
    if (!root.document) return false;
    style();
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
    return mounted;
  };

  root.C5_CALC = C5;
  if (typeof module !== "undefined" && module.exports) module.exports = C5;

})(typeof window !== "undefined" ? window : (typeof globalThis !== "undefined" ? globalThis : this));
