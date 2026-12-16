/*!
 * c5_goal.js — 목표 티어·구매 패스 → 추천 장비/로드맵 프로필 (35차, 2026-12-16)
 * ---------------------------------------------------------------------------
 *  사용자 지시: "추천하는 템이랑 로드맵도 육성에 맞게 수정되어야 함"
 *    · 목표(에메랄드 260 · 다이아 275 · 마스터 280 · 281+그마 · 285+그마 · 챌린저)와
 *      구매 패스(EXP · 프리미엄 · 제네시스 · PLUS)에 따라 **추천 장비 세팅과 로드맵 단계**를
 *      바꿔서 보여준다. 육성 로드맵(2번 탭)과 아이템 로드맵(5번 탭)이 같은 값을 쓴다.
 *
 *  노출: window.C5_GOAL
 *    profile()   현재 목표의 프로필 {key,label,lv,pt,name,tier,title,eq[],roadTo,libNeed,lib,star,pot,note}
 *    rowTag(id)  아이템 로드맵 줄 → "must" | "out" | ""  (목표 필수 / 목표 밖)
 *    roadStep(n) 육성 로드맵 STEP n → {show:bool, over:bool}
 *    eqChips()   현황판·로드맵 공용 장비 추천 칩 문자열 배열
 *    passOf()    현재 패스 {expPass,premPass,genPass,genPlus}
 *
 *  값의 근거
 *   · 티어 점수·힐데 게이트 = index.html TIERS / CH5_GOALS (같은 값)
 *   · 장비 컷은 시즌5 챌섭 가이드(테섭 1.2.209 · 챌섭샵·티어 보상) 안에서 목표별로 고른 것.
 *     숫자는 "이 목표면 여기까지" 라는 경계값이고, 화면은 이 경계로 추천/접기를 정한다.
 * ------------------------------------------------------------------------- */
(function (root) {
  "use strict";

  /* 시즌5 챌린저스 월드 공식 티어 표 (2026-12-17 공개 기준) */
  var TIER_POINTS = {
    bronze: 5000, silver: 10000, gold: 15000, plat: 20000,
    emerald: 30000, sapphire: 40000, diamond: 50000,
    master: 70000, grand: 110000, challenger: 150000
  };
  var TIERS = {
    emerald: { pt: TIER_POINTS.emerald, tier: "에메랄드" },
    diamond: { pt: TIER_POINTS.diamond, tier: "다이아" },
    master: { pt: TIER_POINTS.master, tier: "마스터" },
    gm281: { pt: TIER_POINTS.grand, tier: "그랜드마스터" },
    gm285: { pt: TIER_POINTS.grand, tier: "그랜드마스터" },
    challenger: { pt: TIER_POINTS.challenger, tier: "챌린저" }
  };

  /* 넥슨 오픈 API 점검 코드·일정 — 00007(호출량 초과)·00009(데이터 준비 중)은 점검이 아니다 */
  var MAINT = {
    codes: ["OPENAPI00010", "OPENAPI00011"],
    windows: [{ date: "2026-12-17", from: "03:00", to: "09:00", label: "챌린저스 시즌5 오픈 · 넥슨 오픈 API 점검" }]
  };

  /* 목표별 프로필 --------------------------------------------------------- */
  var P = {
    emerald: {
      lv: 260, title: "가성비 세팅 — 260까지만",
      star: "17성 이하", pot: "에픽 2줄 · 보조·엠블렘만 유니크",
      eq: ["도전자 8세트 그대로 (무기·방어구 교체 X)",
           "여명 4부위 17성은 여유 될 때만",
           "아케인 장갑·칠흑·에테르넬 = 목표 밖",
           "해방 뒤 무기 직작도 목표 밖"],
      roadTo: 269, libNeed: false,
      lib: "해방은 목표 밖 — 패스 없이도 무리 없음",
      note: "260에서 멈추는 목표라 <b>17성·에픽 2줄</b>이면 충분합니다. 사파이어·다이아·마스터 티어 보상은 목표 밖으로 흐리게 표시했어요."
    },
    diamond: {
      lv: 275, title: "도전자 + 아케인 1~3부위 — 275",
      star: "17~18성", pot: "유니크 2줄 · 보조·엠블렘 레전 2줄",
      eq: ["도전자 8세트 유지 + 아케인 장갑 1부위(18성)",
           "여명 4부위 17성 · 유니크 윗잠",
           "보조·미트라 레전 2줄",
           "아케인 방어구 3부위는 선택, 칠흑·22성은 목표 밖"],
      roadTo: 279, libNeed: false,
      lib: "해방은 선택 — 패스 있으면 1/1~1/7, 없으면 1/14",
      note: "275까지라 <b>17~18성 · 유니크</b> 중심. 아케인 장갑 1부위까지는 값어치가 있고, 칠흑·22성·에테르넬은 목표 밖입니다."
    },
    master: {
      lv: 280, title: "3카5아 + 칠흑 1~2 + 제네시스 해방",
      star: "18성 아케인 3부위 · 여명 17~18성", pot: "레전 2~3줄(무기 3줄)",
      eq: ["3카5아 — 아케인 3부위 18성 (장갑·신발·망토)",
           "칠흑 1~2 — 가엔링 · 거공(거대한 공포)",
           "제네시스 해방 필수 → 무기 레전 3줄 · 심환불",
           "심볼 아케인 120 · 어센틱 40"],
      roadTo: 284, libNeed: true,
      lib: "해방 필수 — 패스 있으면 최단 1/1~1/7, 없으면 1/14",
      note: "280 목표는 <b>해방이 핵심</b>입니다. 3카5아 + 칠흑 1~2까지가 값어치 구간이고, 22성·에테르넬은 목표 밖으로 접었습니다."
    },
    gm281: {
      lv: 281, title: "3카5아 + 칠흑 2~3 + 하드 힐데 1인",
      star: "18~19성 · 아이템 버닝 10단계(방어구 22성)", pot: "레전 3줄 무기·보조",
      eq: ["3카5아 + 칠흑 2~3 (가엔링·거공·마깃안)",
           "아이템 버닝 PLUS 10단계 → 방어구 22성",
           "제네시스 해방 + 무기 22성 · 레전 3줄",
           "하드 힐데 1인 격파 대비 (그랜드마스터 게이트)"],
      roadTo: 285, libNeed: true,
      lib: "해방 필수(1/1~1/7) · 힐데 하드 1인은 2/19 이후",
      note: "281+그마는 <b>하드 힐데 1인</b>이 게이트입니다. 장비는 3카5아·칠흑 2~3·방어구 22성까지가 목표 구간이에요."
    },
    gm285: {
      lv: 285, title: "3카5아 + 칠흑 2~3 + 285 육성",
      star: "18~19성 · 22성 1~2부위", pot: "레전 3줄 무기·보조·엠블렘",
      eq: ["3카5아 + 칠흑 2~3",
           "아이템 버닝 10단계(방어구 22성)",
           "제네시스 해방 · 무기 22성 3줄",
           "285 찍고 카르시온 사냥 · 하드 힐데 1인"],
      roadTo: 285, libNeed: true,
      lib: "해방 필수(1/1~1/7) · 285 이후 카르시온",
      note: "285+그마는 <b>285 육성 + 하드 힐데 1인</b>이 같이 필요합니다. 284 심볼·하성비까지 챙기고 카르시온으로 넘어갑니다."
    },
    challenger: {
      lv: 285, title: "22성 · 에테르넬 · 칠흑 다수 — 챌린저",
      star: "22성 다수 · 에테르넬 2~3", pot: "레전 3줄 전부",
      eq: ["22성 다수 · 에테르넬 2~3부위(3카5아 대체)",
           "칠흑 다수 — 가엔링·거공·마깃안·데브펜",
           "익스/노멀 세렌 · 칼로스 · 카링 대비",
           "하드(익스트림) 힐데 1인 · 챌린저 150,000점"],
      roadTo: 999, libNeed: true,
      lib: "해방 필수 + PLUS(벨로나 2/18)까지",
      note: "챌린저는 <b>점수 150,000 + 힐데 익스트림</b>이라 22성·에테르넬·칠흑 다수를 전제로 짰습니다. 상위 보스 컷은 ⚔️ 보스·해방 탭에서 확인하세요."
    }
  };

  /* 아이템 로드맵 줄 → 목표 필수 / 목표 밖 ------------------------------- */
  /* out: 목표보다 위인 줄(흐림) · must: 이 목표에서 반드시 챙기는 줄(강조) */
  var MARK = {
    emerald: {
      must: ["a_eq_7set", "a_buy_legend_sub", "a_g3_1", "a_g3_4", "a_g3_5", "a_g3_7", "a_g2_1", "a_g4_4", "a_warmup"],
      out: ["a_g5_1", "a_g1_1", "a_g1_5", "a_g1_2", "a_g1_3", "a_g1_6", "a_g1_7", "a_g1_8", "a_g1_10",
            "a_g1_11", "a_g4_2", "a_g6_3", "t2_farm3", "a_g6_4", "a_g5_2"]
    },
    diamond: {
      must: ["a_eq_7set", "a_buy_legend_sub", "a_buy_dawn", "a_g5_1", "a_g3_1", "a_g3_2", "a_g3_3", "a_g3_4",
             "a_g3_5", "a_g3_7", "a_g2_1", "a_g2_2", "a_g4_4", "a_g4_1"],
      out: ["a_g1_1", "a_g1_2", "a_g1_3", "a_g1_6", "a_g1_7", "a_g1_10", "a_g1_11", "a_g4_2", "a_g6_4"]
    },
    master: {
      must: ["a_buy_dawn", "a_g5_1", "a_g3_1", "a_g3_3", "a_g3_5", "a_g2_1", "a_g2_2", "a_g2_5",
             "a_g1_1", "a_g1_5", "a_g1_2", "a_g1_3", "a_g1_6", "a_g1_10", "a_g4_2", "a_g5_2",
             "a_g6_3", "t2_farm3", "a_g6_4"],
      out: []
    },
    gm281: {
      must: ["a_g5_1", "a_g1_1", "a_g1_5", "a_g1_2", "a_g1_3", "a_g1_6", "a_g1_7", "a_g1_8", "a_g1_10",
             "a_g1_11", "a_g4_2", "a_g5_2", "a_g5_3", "a_g5_4", "a_g6_4", "t3_hill"],
      out: []
    },
    gm285: {
      must: ["a_g5_1", "a_g1_1", "a_g1_5", "a_g1_2", "a_g1_3", "a_g1_6", "a_g1_7", "a_g1_8", "a_g1_10",
             "a_g1_11", "a_g4_2", "a_g5_2", "a_g5_3", "a_g5_4", "a_g6_4", "t3_hill"],
      out: []
    },
    challenger: {
      must: ["a_g5_1", "a_g1_1", "a_g1_2", "a_g1_4", "a_g1_6", "a_g1_7", "a_g1_9", "a_g1_10", "a_g1_11",
             "a_g4_2", "a_g5_2", "a_g5_3", "a_g5_4", "a_g6_4", "t3_hill"],
      out: []
    }
  };

  var HINT = {
    emerald: "260 목표 — 도전자 세트 + 17성/에픽 2줄로 충분, 아케인·칠흑·해방은 목표 밖",
    diamond: "275 목표 — 17~18성 · 유니크 중심, 아케인 장갑 1부위까지",
    master: "280 목표 — 3카5아 + 칠흑 1~2 + 제네시스 해방 필수",
    gm281: "281+그마 — 3카5아 · 칠흑 2~3 · 방어구 22성 · 하드 힐데 1인",
    gm285: "285+그마 — 281+그마 세팅 + 285 육성 · 카르시온",
    challenger: "챌린저 — 22성 · 에테르넬 · 칠흑 다수 · 익스 세렌/하드 힐데"
  };

  function passOf() {
    try {
      if (root.CH5 && typeof root.CH5.prefs === "function") return root.CH5.prefs() || {};
    } catch (e) {}
    return {};
  }
  function keyOf() {
    var p = passOf();
    var k = String(p.goal || "gm285");
    if (!P[k]) k = "gm285";
    return k;
  }
  function profile() {
    var k = keyOf(), base = P[k], t = TIERS[k] || TIERS.gm285, p = passOf();
    var out = { key: k };
    for (var f in base) if (Object.prototype.hasOwnProperty.call(base, f)) out[f] = base[f];
    out.pt = t.pt;
    out.tier = t.tier;
    out.hint = HINT[k] || "";
    out.goal = (function () {
      var g = null;
      try { if (root.CH5 && root.CH5.goals && root.CH5.goals[k]) g = root.CH5.goals[k]; } catch (e) {}
      if (!g) return { key: k, name: t.tier, label: t.tier + " · Lv." + base.lv, lv: base.lv, pt: t.pt };
      var o = {};
      for (var f in g) if (Object.prototype.hasOwnProperty.call(g, f)) o[f] = g[f];
      o.pt = t.pt;                       /* CH5_GOALS 쪽 값이 낡아도 공식 표를 우선한다 */
      if (!o.label) o.label = t.tier + " · Lv." + base.lv;
      return o;
    })();
    out.label = out.goal.label || (t.tier + " · Lv." + base.lv);
    out.pass = passSummary(p);
    out.genPass = p.genPass !== false;
    out.genPlus = !!p.genPlus;
    out.expPass = p.expPass !== false;
    out.premPass = p.premPass !== false;
    return out;
  }
  function passSummary(p) {
    if (!p) return "무과금";
    var t = [];
    if (p.expPass) t.push("EXP");
    if (p.premPass) t.push("프리미엄");
    if (p.genPass) t.push("제네시스");
    if (p.genPlus) t.push("PLUS");
    return t.length ? t.join(" · ") : "무과금";
  }
  function rowTag(id) {
    var k = keyOf(), m = MARK[k] || { must: [], out: [] };
    if (!id) return "";
    if (m.out.indexOf(id) >= 0) return "out";
    if (m.must.indexOf(id) >= 0) return "must";
    return "";
  }
  /* 육성 로드맵 STEP — 각 STEP 이 다루는 시작 레벨 */
  var STEP_LV = { 1: 0, 2: 200, 3: 260, 4: 263, 5: 270, 6: 280 };
  function roadStep(n) {
    var g = profile();
    var lv = STEP_LV[n] == null ? 0 : STEP_LV[n];
    /* 목표 레벨을 넘어서는 STEP 은 접는다 (에메랄드 260 → STEP 5·6 접힘) */
    var over = lv > g.lv;
    return { show: !over, over: over, lv: lv };
  }
  function eqChips() {
    return profile().eq || [];
  }

  root.C5_GOAL = {
    profile: profile, rowTag: rowTag, roadStep: roadStep, eqChips: eqChips,
    passOf: passOf, keyOf: keyOf, profiles: P, marks: MARK, hints: HINT,
    tiers: TIERS, tierPoints: TIER_POINTS, maintenance: MAINT,
    version: "1.1.0"
  };
})(typeof window !== "undefined" ? window : (typeof globalThis !== "undefined" ? globalThis : this));
