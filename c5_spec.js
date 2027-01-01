/*!
 * c5_spec.js — ⚔️ 보스·해방 탭의 「환산 · 보스컷 배율」 연동 (34차, 2026-12-16)
 * ---------------------------------------------------------------
 *  사용자 지시(#82426·#82442·#82451):
 *    "보스메뉴에 환산 보스컷 기능 연동해서 배율 몇 프로인지 잡을 수 있는지 뜨게"
 *    "이사이트도 모든프리셋 (P1·P2·P3·현재장착)" / "기본은 보스 세팅 기준"
 *
 *  · 계산은 `다꺼 스펙 & 환산`(mini-apps/dakko-spec) 과 **같은 엔진**(core.js)으로 해요.
 *    이 앱 폴더에 job_cuts_extra.js · class_coef_extra.js · core.js 를 그대로 넣어 쓴다
 *    (다른 앱을 부르지 않는다 — 미니앱은 자기 폴더 파일만 읽어요).
 *  · 백엔드 `GET api/spec?name=닉네임` 이 core.js 의 spec() 이 읽는 필드만 내려줘요.
 *  · 장비 프리셋: auto(내용으로 자동 판정한 보스 세팅) / 1 / 2 / 3 / 0(현재 장착).
 *    어빌·유니온·링크는 다꺼 앱과 같은 규칙으로 자동(보스) 판정한 값을 써요.
 *  · 보스 배율 = 내 **헥사환산** ÷ 그 보스의 요구 환산(보스380·20분 기준 컷) → %
 *    사이트 보스컷과 같은 정의(적용 헥사환산 ÷ 요구 환산).
 *
 *  노출: window.C5_SPEC
 *    ensure(name, done)  페이로드 조회(캐시) 후 계산 → done()
 *    clear()             등록 해제
 *    sel() / setSel(v)    장비 프리셋 선택값 ("auto" | "1" | "2" | "3" | "0")
 *    spec()              { conv, hexa, cls, pf, eq, pick, loading, err, name } | null
 *    cutOf(name, diff)   보스·난이도 → { ratio, txt, label, cls } | null(컷 미등록)
 *    rowsByKey()         "보스|난이도" → 행 맵
 *
 *  35차(2026-12-16 사용자 지시 "환산앱이랑 연동 가능한 기능들 같이 연동"):
 *    rows()        등록된 컷 표 전체를 배열로 (난이도별 요구 환산·내 배율·부족분)
 *    nextBoss()    지금 잡는 최고 난이도 + 가장 가까운 다음 컷 + 부족 환산
 *    hexaPlan()    내 6차 코어 실제 레벨 기준 「다음 1레벨」 조각·기운 소모와 헥사환산 상승
 *    gearPlan()    내 보스 세팅 장비 기준 스타포스 「다음 1성」 기대비용·환산 상승
 *    hexaSum()     내 6차 코어 레벨 합계 / 30레벨까지 남은 조각
 *  · 위 계산도 전부 core.js(= 환산앱 엔진)를 그대로 호출해요. 새 공식을 만들지 않아요.
 *
 *  41차(2026-12-16 · P0-2/P0-3/P2-1):
 *    · 보스 레벨·포스 게이트 — 캐릭터 Lv.30 에 "하드 스우 격파 가능"이 뜨던 문제.
 *      내 레벨 < 보스 입장 레벨 이거나 아케인/어센틱포스가 모자라면 배율 대신
 *      "Lv.N 필요" / "아케인포스 N 필요"로 표시하고, 다음 컷·지금 잡는 보스에서 제외해요.
 *    · 챌린저스 티어 패시브·챌섭 아티팩트는 환산 엔진(core.js)에 **없다** — buffs()/buffNote 로
 *      "미반영"을 그대로 노출한다(과장 문구 방지).
 *    · 오류 응답이 JSON 이 아니어도(HTML 502·빈 본문) 한국어로 안전하게 안내해요.
 *    · 정적 호스팅(GitHub Pages)에서는 `CH5_STATIC_SPEC`(c5_gh_nexon.js) 으로 같은 스키마를 만들어요.
 */
(function (root) {
  "use strict";

  var PS_KEY = "ch5_spec_ps";          /* localStorage — 장비 프리셋 선택 */
  /* 장비 프리셋 선택은 이 기기에만 저장한다 (35차 — 공유 localStorage 금지) */
  var LS = {
    get: function (k) {
      try { if (root.CH5 && root.CH5.devGet) { var v = root.CH5.devGet(k); if (v !== null && v !== undefined) return v; } } catch (e) {}
      try { return root.localStorage ? root.localStorage.getItem(k) : null; } catch (e) { return null; }
    },
    set: function (k, v) {
      try { if (root.CH5 && root.CH5.devSet) { root.CH5.devSet(k, v); return; } } catch (e) {}
      try { if (root.localStorage) root.localStorage.setItem(k, v); } catch (e) {}
    },
    del: function (k) {
      try { if (root.CH5 && root.CH5.devDel) { root.CH5.devDel(k); return; } } catch (e) {}
      try { if (root.localStorage) root.localStorage.removeItem(k); } catch (e) {}
    }
  };

  /* 이 앱의 보스 이름 → 다꺼 앱(환산주스탯 표) 이름. 표에 없는 이름은 그대로 쓴다 */
  var NAME_ALIAS = {
    "챌린저스 흉성": "흉성",
    "찬란한 흉성": "흉성",
    "노말 찬란한 흉성": "흉성",
    "하드 찬란한 흉성": "흉성",
    "감시자 칼로스": "칼로스",
    "최초의 대적자": "대적자",
    "선택받은 세렌": "세렌",
    "가디언 엔젤 슬라임": "가엔슬",
    "진 힐라": "진 힐라",
    /* v152 — 넥슨 스케줄러(API)는 힐데를 «시즌 보스 힐데» 로 내려줘요.
       별칭이 없으면 «잡은 보스» 목록·보스 미션 카드에서 힐데 보스컷 배율 칩이 빠졌어요. */
    "시즌 보스 힐데": "힐데"
  };
  /* 이 앱의 난이도 키(영문) → 다꺼 표의 한글 난이도. v138 — 표기는 «노멀» 로 통일해요.
     · core.js 의 컷 표는 «노말 세렌» 처럼 «노말» 로 적혀 있어서, 키를 만들 때만 normDiffKr() 로 «노멀» 로 맞춰요.
       (읽는 쪽·보여 주는 쪽은 모두 «노멀») */
  var DIFF = { normal: "노멀", hard: "하드", chaos: "카오스", extreme: "익스트림", easy: "이지", destiny: "데스티니", champion: "챔피언" };
  /* 한글 난이도 표기 정규화 — «노말»(예전 표·엔진 표) → «노멀» */
  function normDiffKr(s) {
    return String(s == null ? "" : s).replace(/노말/g, "노멀");
  }
  /* 엔진(core.js)·별칭 표가 쓰는 «노말 보스» → «노멀 보스» */
  function normBossLabel(s) { return normDiffKr(s); }

  var ST = {
    name: "", payload: null, loading: false, err: "", req: 0,
    memo: {},         /* sel → 계산 결과 */
    rows: null,       /* "보스|난이도" → 행 */
    spec: null        /* 현재 sel 의 결과 */
  };

  function DK() {
    var d = root.DK;
    return (d && typeof d.spec === "function") ? d : null;
  }
  function num(v, d) { var n = Number(v); return isFinite(n) ? n : (d == null ? 0 : d); }

  /* ── 내 캐릭터 레벨 · 월드 ──────────────────────────────────── */
  function charLv() {
    var d = ST.payload;
    return num(d && d.basic && d.basic.character_level);
  }
  function worldName() {
    var d = ST.payload;
    return String((d && d.basic && d.basic.world_name) || "");
  }
  function isChallengers() {
    var w = worldName();
    return !w || w.indexOf("챌린저스") >= 0;
  }

  /* ── 포스 보유량 — spec 페이로드에 심볼이 있으면 그걸, 없으면 페이지가 들고 있는
   *    /api/char 페이로드(CH5.data().symbols)를 써요. 둘 다 없으면 null(= 포스 판정 불가). */
  var _forceMemo = { name: "", v: null };
  function forceInfo() {
    /* v200 — RECON 재구성 포스(심볼 포스 + 윈터 파워업 · 버닝 BEYOND MAX · 길드 특별한 힘)가 있으면 그걸 써요.
       character/stat 의 아케인포스는 접속 중 인게임 버프에 따라 1110~1300 으로 흔들려서(뢰잔 실측) 보스컷·모달이 틀어졌어요. */
    try {
      if (ST.spec && ST.spec.reconOn && ST.spec.forceArc != null) {
        return { arc: num(ST.spec.forceArc), aut: num(ST.spec.forceAut), recon: true };
      }
    } catch (eF0) {}
    if (_forceMemo.name === ST.name) return _forceMemo.v;
    var arc = 0, aut = 0, has = false;
    var d = ST.payload;
    /* v154 — 스탯창의 아케인포스·어센틱포스(하이퍼 스탯·이벤트 포함)가 가장 정확해요.
       심볼 합만으로는 200 vs 330 처럼 어긋날 수 있어요(maplescouter 도 스탯창 값 사용). */
    try {
      var fs = (d && d.stat && d.stat.final_stat) || null;
      if (fs) {
        var sa = null, sb = null;
        for (var fi2 = 0; fi2 < fs.length; fi2++) {
          var snm = String(fs[fi2].stat_name || "");
          if (snm === "아케인포스") sa = num(fs[fi2].stat_value, NaN);
          else if (snm === "어센틱포스") sb = num(fs[fi2].stat_value, NaN);
        }
        if ((sa != null && isFinite(sa)) || (sb != null && isFinite(sb))) {
          var o2 = { arc: (sa != null && isFinite(sa)) ? sa : 0, aut: (sb != null && isFinite(sb)) ? sb : 0 };
          _forceMemo = { name: ST.name, v: o2 };
          return o2;
        }
      }
    } catch (eFs) {}
    var sym = d && (d.symbols || d.symbol);
    if (sym) {
      for (var k in { arcane: 1, authentic: 1, grand: 1, prime: 1 }) {
        var arr = sym[k];
        if (!arr || !arr.length) continue;
        for (var i = 0; i < arr.length; i++) {
          var f = num((arr[i] || {}).force, -1);
          if (f < 0) continue;
          has = true;
          if (k === "arcane") arc += f; else aut += f;
        }
      }
    }
    if (!has) {
      try {
        var CH = root.CH5;
        var cd = (CH && typeof CH.data === "function") ? CH.data() : (CH && CH.data);
        var cs = cd && cd.symbols;
        if (cs) {
          var add = function (list, key2) {
            if (!list || !list.length) return;
            for (var j = 0; j < list.length; j++) {
              var f2 = num((list[j] || {}).force, -1);
              if (f2 < 0) continue;
              has = true;
              if (key2 === "arc") arc += f2; else aut += f2;
            }
          };
          add(cs.arcane, "arc");
          add(cs.authentic, "aut");
          add(cs.grand, "aut");
          add(cs.prime, "aut");   /* 프라임 어센틱심볼도 어센틱포스는 합산된다 */
        }
      } catch (e) { /* 포스 정보 없음 — 아래에서 null */ }
    }
    var out = has ? { arc: arc, aut: aut } : null;
    /* 값이 없을 때(null)는 캐시하지 않는다 — 페이지가 /api/char 를 받은 뒤 다시 물어보게 */
    if (out) _forceMemo = { name: ST.name, v: out };
    return out;
  }

  /* ── 입장 게이트 — 레벨(항상) · 포스(알 수 있을 때만) ─────────── */
  /* v172 — maplescouter 와 같이 **입장 레벨**만 상태를 막아요(«입장 불가능»).
     포스가 모자란 보스는 막지 않고 F 배지 + 배율 반영만 해요(F·LV 는 «손실 있음» 표시). */
  function gateOf(r) {
    if (!r) return null;
    var lv = charLv(), needLv = num(r.lv);
    if (lv > 0 && needLv > 0 && lv < needLv) return { blocked: "lv", needLv: needLv };
    return null;
  }
  /* v172 — S 배지: 해당 지역 어센틱 심볼이 최고 레벨(11)이 아닐 때 (maplescouter 「해당 지역 심볼이 최고 레벨이 아닙니다」) */
  var AUTH_SYM_BOSS = {
    "세렌": "세르니움", "칼로스": "아르크스", "대적자": "오디움", "카링": "도원경",
    "림보": "카르시온", "발드릭스": "탈라하트", "유피테르": "기어드락",
    /* v212 — 벨로나·흉성은 탈라하트가 아니라 아르테리아(어센틱 심볼)예요. 2026-12-25 다꺼 실측:
       maplescouter 는 벨로나·흉성 타일에 S 배지를 달지 않았고(아르테리아 Lv.11 = 최고), 발드릭스·유피테르에만 달았어요. */
    "벨로나": "아르테리아", "흉성": "아르테리아", "찬란한 흉성": "아르테리아"
  };
  function authSymOf(name) {
    var nm = String(name || "").replace(/^(익스트림|카오스|하드|노말|이지|데스티니|챔피언)\s+/, "").trim();
    return AUTH_SYM_BOSS[nm] || "";
  }
  function symbolsNow() {
    var d = ST.payload, sym = d && (d.symbols || d.symbol);
    if (sym && ((sym.authentic || []).length || (sym.grand || []).length)) return sym;
    try {
      var CH = root.CH5;
      var cd = (CH && typeof CH.data === "function") ? CH.data() : (CH && CH.data);
      if (cd && cd.symbols) return cd.symbols;
    } catch (e) {}
    return sym || null;
  }
  function sBadgeOf(name, r) {
    if (String((r && r.kind) || "") === "arc") return false;
    var symName = authSymOf(name);
    if (!symName) return false;
    var sy = symbolsNow();
    if (!sy) return num(r && r.force) > 0;   /* 심볼 정보가 없으면 포스 요구 어센틱 보스는 최고 레벨 아님으로 봐요(뢰잔 실측과 같음) */
    var pools = [sy.authentic || [], sy.grand || [], sy.prime || []];
    for (var p = 0; p < pools.length; p++) {
      for (var i = 0; i < pools[p].length; i++) {
        var it = pools[p][i] || {};
        if (String(it.name || "").indexOf(symName) >= 0) {
          if (num(it.level, 0) >= 11) return false;   /* 최고 레벨 — S 없음 */
          return true;
        }
      }
    }
    return true;   /* 해당 지역 심볼 자체가 없음 → 최고 레벨 아님 */
  }
  function lockText(g) {
    if (!g) return "";
    if (g.blocked === "lv") return "입장 불가능";
    return "입장 불가능";
  }
  function lockNote(r) {
    if (!r) return "";
    if (r.blocked === "lv") {
      return "Lv." + r.needLv + " 부터 입장할 수 있어요 (현재 Lv." + charLv() + ")";
    }
    if (r.blocked === "force") {
      return (r.forceKind || "") + "포스 " + r.needForce + " 필요 (현재 " + (r.haveForce || 0) + ")";
    }
    return "";
  }

  /* ── 환산 기준 안내 — Lv.200 미만 · 일반 월드 ──────────────────── */
  function notes() {
    var out = [];
    var lv = charLv();
    if (lv > 0 && lv < 200) {
      out.push("Lv.200 미만 — 5차 전직 전이라 6차 코어가 없어 환산·보스컷이 실제보다 낮게 잡혀요. 보스컷은 참고만 하세요");
    }
    if (ST.payload && !isChallengers()) {
      out.push("챌린저스 서버 캐릭터가 아니에요 — 일반 월드 값(유니온·링크 반영)으로 계산했어요");
    }
    if (ST.spec && ST.spec.reconOn && ST.spec.cpCheck && !ST.spec.cpCheck.ok) {
      out.push("재구성한 깡스탯과 API 스탯창이 크게 달라요 — 전투력 검산을 확인해 주세요");
    }
    return out;
  }

  /* ── 챌린저스 버프·아티팩트 — 엔진(core.js) 미반영을 그대로 알린다 ── */
  var BUFF_NOTE = "챌린저스 티어 패시브·챌섭 아티팩트는 이 환산에 포함되지 않아요(엔진 미반영) — 인게임 실제 스펙은 표시값보다 높을 수 있어요";
  function buffs() {
    return { challengerTier: false, challengerArtifact: false, included: false, note: BUFF_NOTE };
  }

  function sel() {
    var v = LS.get(PS_KEY);
    return (v === "1" || v === "2" || v === "3" || v === "0") ? v : "auto";
  }
  function setSel(v) {
    if (v === "auto" || v === "1" || v === "2" || v === "3" || v === "0") LS.set(PS_KEY, v);
    recompute();
  }

  /* ── 보스 이름 맞추기 ───────────────────────────────────────── */
  function bossKey(name, diff) {
    var nm = NAME_ALIAS[String(name || "")] || String(name || "");
    var df = normDiffKr(DIFF[String(diff || "")] || String(diff || ""));
    return nm + "|" + df;
  }

  /* ── 계산 ───────────────────────────────────────────────────── */
  function recompute() {
    ST.spec = null;
    ST.rows = null;
    var E = DK();
    if (!E || !ST.payload) return null;
    var key = sel();
    var out = ST.memo[key];
    if (!out) {
      try { out = calc(key); } catch (e) { out = null; }
      ST.memo[key] = out;
    }
    ST.spec = out;
    return out;
  }

  /* 이 앱에서 직접 더한 컷 — 테섭(1.2.209) 실격파 후기·공식 비교 구간으로 잡은 추정치라
   * 표식(`src`)을 붙여서 다른 컷(공개 실측)과 섞이지 않게 한다 (#82587·#82590·#82595). */
  /* v169 — 힐데(시즌 보스) 요구 헥사환산을 IMG_4826(2026-12-21 04:20 · 뢰잔) 20타일 실측에 맞춰 재보정.
   *  타일 아이콘이 힐데(회색머리·노란눈)임을 확인: 익스트림 18.33% · 하드 41.79% · 노멀 278.2%.
   *  종전값 60,500 / 46,600 / 23,600 은 타일 표시환산(E)을 그대로 분자로 쓴 역산이라 어긋났어요. */
  var EXTRA_CUTS = [
    /* v176 — reconReq: 순수 스탯 재구성 경로(깡스탯)에서 IMG_4842 20타일에 맞춘 미세 보정 요구치 */
    { diff: "노멀", name: "힐데", req: 23715, reconReq: 23715, xenReq: 20767, lv: 270, party: 1, src: "환산주스탯 기준", nBadge: true },
    { diff: "하드", name: "힐데", req: 47034, reconReq: 47034, xenReq: 40599, lv: 280, party: 1, src: "환산주스탯 기준", nBadge: true },
    { diff: "익스트림", name: "힐데", req: 62174, reconReq: 62174, lv: 285, party: 1, src: "환산주스탯 기준", nBadge: true },
    /* v231 — 노말 메이린(1.2.422 Lv.235 · HP -92.4% · 1인 전용 · 챌린저스 월드 전용)이 컷 표에서 빠져 있었어요.
       maplescouter 전체 보기 뢰잔 타일 «노말 메이린 44,942 · 6593%»(IMG_5033) 앵커 역산 — 44,171 로 6,593% 나오는 req. */
    { diff: "노멀", name: "메이린", req: 8012, reconReq: 8012, lv: 235, party: 1, src: "환산주스탯 기준", nBadge: true }
  ];

  /* 보스컷 배율 — core.js bossCutRatio(요구 헥사환산 대비 ^2.4248) × 레벨·포스 배율 (v154) */
  function cutMultOf(opts, boss) {
    var E = DK();
    if (E && typeof E.bossCutMult === "function") {
      try { return E.bossCutMult(opts, boss) || null; } catch (e) { return null; }
    }
    return null;
  }
  function cutRatioOf(hexa, req, opts, boss) {
    var E = DK();
    var wm = opts ? cutMultOf(opts, boss || {}) : null;
    var m = wm ? wm.totalRatio : 1;
    if (E && typeof E.bossCutRatio === "function") return E.bossCutRatio(hexa, req, m);
    return num(req) > 0 ? num(hexa) / num(req) * m : 0;
  }
  /* 내 레벨·포스 — 레벨 배율·포스 배율 계산에 쓰는 입력값 */
  function cutOptsNow() {
    var fi = forceInfo();
    return { level: charLv(), arc: fi ? num(fi.arc) : null, aut: fi ? num(fi.aut) : null };
  }

  function calc(selValue) {
    var E = DK();
    var d = ST.payload;
    if (!E || !d) return null;
    E.state.data = d;
    try { E.applyPresets(d, (d.equip && d.equip.presets) || {}, {}); } catch (e) {}

    var pick = {};
    try { pick = E.pickPresets(d) || {}; } catch (e) { pick = {}; }
    var eq = num(pick.eq, 1) || 1;
    if (selValue === "0") eq = num((d.equip || {}).equipped_no, eq) || eq;
    else if (selValue && selValue !== "auto") eq = num(selValue, eq) || eq;

    var keep = E.state.preset;
    /* v197 — 하이퍼 프리셋(pick.hp)도 함께 넘겨 전투력·환산이 같은 자동 보스 조합을 쓰게 해요 */
    E.state.preset = { eq: eq, hp: num(pick.hp, 1) || 1, ab: num(pick.ab, 1) || 1, ur: num(pick.ur, 1) || 1, lk: num(pick.lk, 1) || 1 };
    var s = null;
    try { s = E.spec(); } catch (e) { s = null; }
    E.state.preset = keep;
    if (!s) return null;

    var cuts = [];
    var cutO = cutOptsNow();
    /* v200 — 포스는 RECON 재구성값(심볼 + 스킬·길드 패시브 포스)을 우선해요 */
    if (s.reconOn && s.forceArc != null) { cutO.arc = num(s.forceArc); cutO.aut = num(s.forceAut); }
    var cutHv = (s.hexaCut != null) ? s.hexaCut : s.estHexa;
    /* v212 — 방어율 300 보스는 보스300 헥사환산 기준(maplescouter), 심볼 최고 레벨이 아닌 지역(S)은 배율 보정 */
    if (s.hexa300Cut != null) cutO.hv300 = num(s.hexa300Cut);
    cutO.symTest = function (nm) { try { return sBadgeOf(nm, { force: 1 }); } catch (e) { return false; } };
    try { cuts = E.bossCutRows(cutHv, cutO) || []; } catch (e) { cuts = []; }
    var rows = {};
    for (var i = 0; i < cuts.length; i++) {
      var c = cuts[i];
      if (!c || !c.boss) continue;
      rows[normBossLabel(c.boss)] = c;               /* "노말 하드 스우" → "노멀 스우" 키 (v138) */
    }
    /* 힐데 — 시즌 보스 컷을 같은 모양으로 더한다(1인 전용 · 20분 · 방어율 380%)
       · 배율은 core.js bossCutRows 와 같은 지수(요구 헥사환산 대비 DPS 비율 ^2.4248)로 계산해요
       · v174 — 힐데는 챌린저스 월드 전용 보스예요. 일반 월드 캐릭터에는 넣지 않아요. */
    var extraOn = isChallengers();
    for (var x = 0; extraOn && x < EXTRA_CUTS.length; x++) {
      var ex = EXTRA_CUTS[x];
      var key = ex.diff + " " + ex.name;
      var wmx = cutMultOf(cutO, { lv: ex.lv, force: 0, kind: "aut" }) || {};
      /* v181 — 제논 저스펙은 RECON 경로에서도 xenReq 를 우선해요 */
      var exReq = (s.xenLow && ex.xenReq) ? ex.xenReq : ((s.reconOn && ex.reconReq) ? ex.reconReq : ex.req);
      rows[normBossLabel(key)] = {
        boss: key, req: exReq, ratio: cutRatioOf(cutHv, exReq, cutO, { lv: ex.lv, force: 0, kind: "aut" }),
        party: ex.party, lv: ex.lv, force: 0, guard: 380, kind: "aut", src: ex.src,
        lvMult: wmx.lvMult, lvRatio: wmx.lvRatio, forceMult: wmx.forceMult, forceMax: wmx.forceMax,
        forceRatio: wmx.forceRatio, totalRatio: wmx.totalRatio, lvBadge: !!wmx.lvBadge, fBadge: !!wmx.fBadge,
        nBadge: !!ex.nBadge
      };
    }
    return {
      conv: num(s.estConvert), hexa: num(s.estHexa), hexaCut: num(s.hexaCut != null ? s.hexaCut : s.estHexa), reconOn: !!s.reconOn, xenLow: !!s.xenLow, reconCard: s.reconCard || null, cpCard: s.cpCard || null, cpCheck: s.cpCheck || null, cls: s.cls || "", pf: num(s.pf, 1),
      cp: num(s.cp), cpBase: num(s.cpBase != null ? s.cpBase : s.cp), cpNoble: num(s.cpNoble != null ? s.cpNoble : s.cp),
      cpGuildDelta: num(s.cpGuildDelta), cpHasNoble: !!s.cpHasNoble, cpGuildOn: !!s.cpGuildOn,
      cpCardLive: s.cpCardLive || null,
      rawCp: num(s.rawCp), cpAnchored: !!s.cpAnchored, cpComboDiff: !!s.cpComboDiff, sa: num(s.sa),
      boss300: num(s.boss300), hexa300: num(s.hexa300), hexa300Cut: num(s.hexa300Cut),
      forceArc: (s.forceArc != null ? num(s.forceArc) : null), forceAut: (s.forceAut != null ? num(s.forceAut) : null),
      eq: eq, pick: pick, cuts: cuts, byFull: rows,
      level: charLv(), world: worldName(),
      notes: notes(), note: notes()[0] || "",
      buffs: buffs(),
      /* 이 앱 이름 기준 배율 맵 */
      byKey: (function () {
        var m = {};
        for (var k in rows) {
          if (!Object.prototype.hasOwnProperty.call(rows, k)) continue;
          var sp = k.split(" ");
          var df = sp.shift();
          var nm = sp.join(" ");
          m[nm + "|" + df] = rows[k];
        }
        return m;
      })()
    };
  }

  /* ── 배율 표기 (다꺼 앱 fmtRate 와 같은 규칙) ───────────────── */
  function fmtPct(ratio) {
    var p = num(ratio) * 100;
    if (p < 100) return (Math.round(p * 100) / 100).toFixed(2) + "%";
    if (p < 1000) {
      var r = Math.round(p * 10) / 10;
      return (r % 1 === 0 ? r.toFixed(1) : String(r)) + "%";
    }
    /* v152 — 저티어 보스(자쿰·매그너스·벨룸 등)는 요구 헥사환산이 낮아 배율이 수만~십만% 로 튀었어요.
       «124,730%» 같은 숫자 대신 상한 «10,000%+» 로 적어 과대 오해를 없앴어요(실제로는 그 이상). */
    if (p >= 10000) return "10,000%+";
    return Math.round(p).toLocaleString("en-US") + "%";
  }
  function fmtRatio(ratio) {
    return fmtPct(ratio);
  }
  /* 보스 판정 밴드 — maplescouter 보스컷 기준 (#82567)
   *   ≥200%  솔플 여유컷 · 100~199.9% 솔플 가능 · 90~99.9% 솔플 최소컷
   *   50~89.9% 파티격 가능(파티 가능 보스만) · <50% 불가능
   *   1인 전용 보스(party=1)는 파티 개념이 없으니 90% 미만이면 불가능으로 둬요. */
  var PARTY_DEF = { 1: 1, 2: 1.55, 3: 1.95, 4: 2.28, 5: 2.55, 6: 2.78 };
  function partyMin(party) {
    var E = DK();
    var sc = (E && E.PARTY_SCALE) ? E.PARTY_SCALE : PARTY_DEF;
    var p = num(party, 1);
    var f = num(sc[p], PARTY_DEF[p] || 1) || 1;
    return 1 / f;
  }
  /* v172 — maplescouter 보스컷 판정 밴드(core.cutBandOf 와 같은 표). 6인 ≥2.5 빨강 · ≥1.5 초록(1.5~2.0 솔플 가능 · 2.0~ 솔플 여유컷)
     · ≥0.9 주황(0.9~1.1 솔플 최소컷 · 1.1~ 솔플 가능) · 6인 파랑 ≥0.25 · 보라 ≥0.15 / 3인 0.36·0.3 / 2인 0.55·0.45 / 1인 파티 없음 */
  function verdict(ratio, party) {
    var E = DK();
    if (E && typeof E.cutBandOf === "function") {
      try { var b = E.cutBandOf(ratio, party); if (b) return { label: b.label, cls: b.cls, tone: b.tone }; } catch (e) {}
    }
    var r = num(ratio), p = num(party, 1);
    var blue = p === 3 ? 0.36 : (p === 2 ? 0.55 : 0.25);
    var purple = p === 3 ? 0.3 : (p === 2 ? 0.45 : 0.15);
    if (r >= 2.5) return { label: "솔플 여유컷", cls: "ok", tone: "red" };
    if (r >= 1.5) return { label: (r >= 2.0 ? "솔플 여유컷" : "솔플 가능"), cls: "ok", tone: "green" };
    if (r >= 0.9) return { label: (r >= 1.1 ? "솔플 가능" : "솔플 최소컷"), cls: "ok", tone: "orange" };
    if (p !== 1 && r >= blue) return { label: "파티격 가능", cls: "party", tone: "blue" };
    if (p !== 1 && r >= purple) return { label: "파티 최소컷", cls: "party", tone: "purple" };
    return { label: "불가능", cls: "no", tone: "gray" };
  }

  /* 보스·난이도 → 컷 행. 표에 없으면 null (힐데·메이린 등 컷 미등록 보스)
   *  41차: 레벨·포스 게이트 — 입장이 안 되는 보스에 "솔플 가능"을 붙이지 않아요.
   *   · label 은 "Lv.275 필요" / "아케인포스 550 필요" 로 바꾸고 cls 는 no(회색).
   *   · ratio 는 판정용으로 0 을 돌려준다(화면의 '가능' 판정이 ratio>=1 을 보기 때문).
   *     실제 배율은 ratioRaw·pct 에 그대로 남겨요. */
  function cutOf(name, diff) {
    if (!ST.spec || !ST.spec.byKey) return null;
    /* v174 — 힐데·메이린은 챌린저스 월드 전용이라 일반 월드에는 컷을 주지 않아요 */
    if (!isChallengers() && /힐데|메이린/.test(String(name || ""))) return null;
    return ST.spec.byKey[bossKey(name, diff)] || null;
  }
  function cutBadge(name, diff) {
    var c = cutOf(name, diff);
    if (!c) return null;
    var g = gateOf(c);
    var v = verdict(num(c.ratio), num(c.party, 1));
    var pct = fmtRatio(c.ratio);
    var label = g ? lockText(g) : v.label;
    var cls = g ? "no" : v.cls;
    var tone = g ? "gray" : (v.tone || "");
    var nb = num(c.nBadge ? 1 : 0) > 0;
    var disp = num(c.dispHexa, 0);
    if (!disp) {
      var sp = ST.spec;
      var base = (num(c.guard, 0) >= 380 ? num(sp && sp.hexa) : num(sp && (sp.hexa300 || sp.hexa)));
      disp = Math.round(base * Math.pow(Math.max(0, num(c.totalRatio, 1)), 1 / 2.4248));
    }
    return { ratio: g ? 0 : num(c.ratio), ratioRaw: num(c.ratio), pct: pct,
             label: label, cls: cls, tone: tone, txt: label + " · " + pct, src: c.src || "",
             req: num(c.req), dispHexa: disp, party: num(c.party, 1), boss: c.boss,
             blocked: g ? g.blocked : "", needLv: num(g && g.needLv), needForce: 0,
             haveForce: 0, forceKind: "",
             lv: num(c.lv), bossLv: num(c.bossLv != null ? c.bossLv : c.lv), force: num(c.force), guard: num(c.guard), kind: String(c.kind || ""),
             lvMult: num(c.lvMult, 1.2), lvRatio: num(c.lvRatio, 1), forceMult: num(c.forceMult, 1),
             forceMax: num(c.forceMax, 1), forceRatio: num(c.forceRatio, 1), totalRatio: num(c.totalRatio, 1),
             lvBadge: !!c.lvBadge, fBadge: !!c.fBadge, sBadge: sBadgeOf(name, c), nBadge: nb,
             verdict: g ? "입장 불가능" : v.label };
  }

  /* ── 페이로드 조회 ──────────────────────────────────────────── */
  /* 응답 본문 → 객체. JSON 이 아니면(HTML 502·빈 본문) __raw 표시만 남겨요. */
  function readBody(r) {
    if (!r) return Promise.resolve(null);
    if (typeof r.text === "function") {
      return r.text().then(function (t) {
        if (!t) return { ok: false, __raw: true };
        try { return JSON.parse(t); } catch (e) { return { ok: false, __raw: true }; }
      }).catch(function () { return { ok: false, __raw: true }; });
    }
    if (typeof r.json === "function") return r.json().catch(function () { return { ok: false, __raw: true }; });
    return Promise.resolve({ ok: false, __raw: true });
  }
  /* 실패 응답 → 한국어 한 줄. 서버가 error 를 주면 그 말을 그대로 쓰고,
   * 없을 때는 상태코드로 안전하게 골라 쓴다(영문·HTML 을 화면에 내보내지 않아요). */
  function errText(st, d) {
    if (d && d.maintenance) return d.error || "넥슨 오픈 API 점검 중이에요. 수동입력으로 계속 볼 수 있어요.";
    if (d && d.error) return String(d.error);
    if (st === 404) return "정적 웹(GitHub)에서는 실시간 환산 계산이 지원되지 않아요";
    if (st === 429) return "잠시 뒤 다시 시도해 주세요 — 넥슨 API 호출 한도를 넘었어요";
    if (st === 400) return "환산 요청을 처리하지 못했어요 (요청 값 확인 필요)";
    if (st >= 500) return "환산 서버가 응답하지 않아요 — 잠시 뒤 다시 시도해 주세요";
    if (st === 0) {
      try { if (root.navigator && root.navigator.onLine === false) return "인터넷 연결이 끊겨 있어요 — 연결을 확인해 주세요"; } catch (e) {}
      return "환산 데이터를 받지 못했어요 (연결 실패)";
    }
    return "환산 데이터를 받지 못했어요 (HTTP " + st + ")";
  }
  function staticKey() {
    try {
      var CH = root.CH5;
      if (CH && typeof CH.apiKey === "function") return String(CH.apiKey() || "");
    } catch (e) {}
    return "";
  }

  /* v256 — 병렬 조회용: 응답(fetch Promise)만 먼저 띄워 둔다(상태 ST 는 건드리지 않음).
     · /api/char 가 성공한 뒤에만 ensure(name, done, force, pre) 로 이어 받아 적용한다
     · 실패(없는 닉네임 등)면 이전 캐릭터의 환산을 그대로 둔다 */
  function prefetch(name, force) {
    name = String(name || "").trim();
    if (!name || typeof root.fetch !== "function") return null;
    var kq = "";
    try { if (root.CH5 && typeof root.CH5.keyQuery === "function") kq = root.CH5.keyQuery() || ""; } catch (e2) { kq = ""; }
    try {
      var pr = root.fetch("api/spec?name=" + encodeURIComponent(name) + (force ? "&force=1" : "") + kq);
      if (pr && typeof pr.then === "function") { try { pr.catch(function () {}); } catch (e3) {} }
      return pr || null;
    } catch (e) { return null; }
  }

  function ensure(name, done, force, pre) {
    name = String(name || "").trim();
    var fin = (typeof done === "function") ? done : function () {};
    if (!name) { clear(); return null; }
    if (force) { ST.payload = null; ST.memo = {}; ST.spec = null; ST.err = ""; }
    if (ST.name === name && ST.payload) { recompute(); fin(); return ST.spec; }
    if (ST.loading && ST.name === name) return null;
    if (!DK()) { ST.err = "계산 모듈을 못 찾았어요"; fin(); return null; }
    if (typeof root.fetch !== "function") { ST.err = "미리보기 화면"; fin(); return null; }

    var prevName = ST.name;
    ST.name = name;
    ST.loading = true;
    ST.err = "";
    if (prevName !== name) _forceMemo = { name: "", v: null };
    ST.req++;
    var myReq = ST.req;
    /* ★ 응답이 영영 오지 않으면 «환산 계산 중…»에 갇히지 않는다 (v138 · 2026-12-18 P0)
       · 요청마다 워치독을 걸어, 그 요청이 아직 «진행 중»이면 로딩을 끝내고
         «다시 시도»할 수 있는 오류 문구로 바꾼다(같은 요청이 두 번 진행 중이면 두 번째는 건너뛰어요).
       · 닉네임 미등록 수동 모드는 화면(c5_tab_rest specBar)이 로딩 문구 없이 바로 분기해요. */
    var WATCH_MS = 12000;
    try {
      if (typeof root.setTimeout === "function") {
        root.setTimeout(function () {
          try {
            if (myReq !== ST.req || !ST.loading) return;
            ST.loading = false;
            if (!ST.payload) ST.err = "환산 응답이 오지 않았어요 — 잠시 뒤 「다시 시도」를 눌러 주세요";
            fin();
          } catch (eW) {}
        }, WATCH_MS);
      }
    } catch (eT) {}
    var kq = "";
    try { if (root.CH5 && typeof root.CH5.keyQuery === "function") kq = root.CH5.keyQuery() || ""; } catch (e2) { kq = ""; }

    function apply(d) {
      if (myReq !== ST.req) return;          /* 그사이 다른 캐릭터로 바뀌었다 */
      ST.loading = false;
      if (d && d.ok) {
        ST.payload = d;
        ST.memo = {};
        ST.err = "";
        recompute();
      } else {
        ST.payload = null;
        ST.spec = null;
        ST.err = errText(0, d);
      }
      fin();
    }
    function fail(st, d) {
      if (myReq !== ST.req) return;
      ST.loading = false;
      ST.payload = null;
      ST.spec = null;
      ST.err = errText(st, d);
      fin();
    }

    try {
      var _fp = (pre && typeof pre.then === "function") ? pre : root.fetch("api/spec?name=" + encodeURIComponent(name) + (force ? "&force=1" : "") + kq);
      return _fp
        .then(function (r) {
          var st = (r && r.status) || 0;
          return readBody(r).then(function (d) {
            var weak = st === 404 || st === 0 || (d && d.__raw);
            /* 정적 호스팅: 백엔드가 없으면 넥슨 API 를 직접 조회해 **같은 스키마**로 만든다 */
            if (weak && typeof root.CH5_STATIC_SPEC === "function") {
              var sk = staticKey();
              if (sk) {
                return root.CH5_STATIC_SPEC(name, sk, !!force)
                  .then(function (p) { apply(p); })
                  .catch(function (e) { fail(0, (e && e.payload) || null); });
              }
            }
            if (d && d.ok) { apply(d); return; }
            fail(st, d);
          });
        })
        .catch(function () { fail(0, null); });
    } catch (e) {
      ST.loading = false;
      ST.err = "환산 데이터를 받지 못했어요";
      fin();
      return null;
    }
  }

  function clear() {
    ST.name = "";
    ST.payload = null;
    ST.loading = false;
    ST.err = "";
    ST.memo = {};
    ST.spec = null;
    ST.rows = null;
    ST.req++;
  }

  function refresh() { recompute(); }

  /* ═══════════════════════════════════════════════════════════════
   * 35차 — 환산앱(다꺼 스펙) 기능 연동
   *   · 모두 core.js 의 같은 함수(spec · bossCutRows · sfExpect · hexaCoreRows)를 써요.
   *   · ST.spec 이 없으면(등록 전·조회 실패) 전부 null/[] 을 돌려 화면은 원래대로 둬요.
   * ═══════════════════════════════════════════════════════════════ */

  /* 보스 정렬용 — 표의 난이도 한글 키 */
  function rows() {
    var sp = ST.spec;
    if (!sp || !sp.byKey) return [];
    var out = [];
    for (var k in sp.byKey) {
      if (!Object.prototype.hasOwnProperty.call(sp.byKey, k)) continue;
      var r = sp.byKey[k];
      if (!r) continue;
      var cut = k.lastIndexOf("|");
      var nm = cut > 0 ? k.slice(0, cut) : k;
      var df = cut > 0 ? k.slice(cut + 1) : "";
      var req = num(r.req), hx = num(sp.hexaCut != null ? sp.hexaCut : sp.hexa);
      var g = gateOf(r);
      out.push({
        name: nm, diff: df, key: k,
        req: req, ratio: num(r.ratio), party: num(r.party, 1),
        left: req - hx,                 /* +면 부족, -면 여유 */
        src: r.src || "", boss: r.boss || nm,
        lv: num(r.lv), bossLv: num(r.bossLv != null ? r.bossLv : r.lv), force: num(r.force), kind: String(r.kind || ""),
        lvMult: num(r.lvMult, 1.2), lvRatio: num(r.lvRatio, 1), forceMult: num(r.forceMult, 1),
        forceMax: num(r.forceMax, 1), forceRatio: num(r.forceRatio, 1), totalRatio: num(r.totalRatio, 1),
        lvBadge: !!r.lvBadge, fBadge: !!r.fBadge, ratioRaw: num(r.ratioRaw, num(r.ratio)),
        guard: num(r.guard), nBadge: !!(r.nBadge), sBadge: sBadgeOf(nm, r),
        dispHexa: num(r.dispHexa, 0) || Math.round((num(r.guard, 0) >= 380 ? num(sp.hexa) : num(sp.hexa300 || sp.hexa)) * Math.pow(Math.max(0, num(r.totalRatio, 1)), 1 / 2.4248)),
        eligible: !g, blocked: g ? g.blocked : "",
        needLv: num(g && g.needLv), needForce: 0,
        haveForce: 0, forceKind: "",
        lockText: lockText(g)
      });
    }
    out.sort(function (a, b) { return a.req - b.req; });
    return out;
  }

  /* 지금 잡는 가장 어려운 컷 + 가장 가까운 다음 컷
   *  41차: 입장 게이트(레벨·포스)에 걸린 보스는 '잡을 수 있는 보스'에서 빼요.
   *   · 전부 잠겨 있으면(예: Lv.30) 가장 낮은 요구 컷을 next 로 주면서 note 에 이유를 적어요. */
  function nextBoss() {
    var sp = ST.spec;
    if (!sp) return null;
    var list = rows(), best = null, next = null, locked = null, i;
    for (i = 0; i < list.length; i++) {
      var r = list[i];
      if (!r.eligible) {
        if (!locked || r.req < locked.req) locked = r;   /* 가장 빨리 열리는 컷 */
        continue;
      }
      if (r.ratio >= 1) { if (!best || r.req > best.req) best = r; }
      else if (!next || r.req < next.req) next = r;
    }
    if (!next && !best) next = locked;
    if (!best && !next) return null;
    var note = "";
    if (next && next.blocked) note = lockNote(next);
    else if (!best) note = "아직 입장할 수 있는 보스컷이 없어요";
    else note = notes()[0] || "";
    return {
      hexa: num(sp.hexa), conv: num(sp.conv), best: best, next: next,
      level: charLv(),
      /* 다음 컷까지 남은 헥사환산 — 0이면 이미 전부 가능 */
      need: next ? Math.max(0, next.req - num(sp.hexa)) : 0,
      locked: !!(next && next.blocked), note: note
    };
  }

  /* core.js 상태를 이 캐릭터·이 프리셋으로 맞춰 두고 fn 을 부른다 */
  function withState(fn) {
    var E = DK();
    var d = ST.payload;
    if (!E || !d || !ST.spec) return null;
    var keepData = E.state.data, keepPreset = E.state.preset, keepCore = E.state.hsCore;
    var out = null;
    try {
      E.state.data = d;
      try { E.applyPresets(d, (d.equip && d.equip.presets) || {}, {}); } catch (e) {}
      E.state.preset = {
        eq: num(ST.spec.eq, 1) || 1,
        hp: num((ST.spec.pick || {}).hp, 1) || 1,
        ab: num((ST.spec.pick || {}).ab, 1) || 1,
        ur: num((ST.spec.pick || {}).ur, 1) || 1,
        lk: num((ST.spec.pick || {}).lk, 1) || 1
      };
      E.state.hsCore = {};
      out = fn(E, d);
    } catch (e) { out = null; }
    try { E.state.data = keepData; E.state.preset = keepPreset; E.state.hsCore = keepCore; } catch (e) {}
    return out;
  }

  /* 내 6차 코어 레벨 합계 · 30레벨까지 남은 조각 */
  function hexaSum() {
    var d = ST.payload;
    if (!d) return null;
    var cores = (d.hexa && d.hexa.character_hexa_core_equipment) || [];
    if (!cores.length) return null;
    var s = withState(function (E) {
      var rows = E.hexaCoreRows();
      var lvSum = 0, left = 0, leftSole = 0, i;
      for (i = 0; i < rows.length; i++) { lvSum += num(rows[i].lv); left += num(rows[i].pieceLeft); leftSole += num(rows[i].soleLeft); }
      return { cores: rows.length, lvSum: lvSum, pieceLeft: left, soleLeft: leftSole, rows: rows };
    });
    if (!s) return null;
    s.maxLv = s.cores * 30;
    s.pct = s.maxLv ? s.lvSum / s.maxLv : 0;
    return s;
  }

  /* 다음 1레벨 헥사 — 코어별 조각·기운 소모와 헥사환산 상승 (효율 순) */
  function hexaPlan(maxN) {
    var d = ST.payload;
    if (!d) return [];
    var cores = (d.hexa && d.hexa.character_hexa_core_equipment) || [];
    if (!cores.length) return [];
    var out = withState(function (E, dd) {
      var T = E.HEXA_TABLES || {};
      var base = E.spec();
      if (!base) return null;
      var baseHexa = num(base.estHexa);
      var seen = {}, list = [], i;
      for (i = 0; i < cores.length; i++) {
        var c = cores[i] || {};
        var nm = String(c.name || "").trim();
        var ty = String(c.type || "");
        var lv = num(c.lv);
        if (!nm || lv >= 30) continue;
        /* 단가표 — core.js hexaTableFor 와 같은 규칙 (내보내지 않아 여기서 재현) */
        var idx = seen[ty] = (seen[ty] == null ? 0 : seen[ty]);
        seen[ty] = idx + 1;
        var tb;
        if (ty.indexOf("마스터리") >= 0) tb = T.master;
        else if (ty.indexOf("강화") >= 0) tb = T.reinforce;
        else if (ty.indexOf("공용") >= 0) tb = (nm.indexOf("야누스") >= 0 || nm.indexOf("헤카테") >= 0) ? T.common2 : T.common3;
        else tb = (idx >= 2 ? T.skill3 : T.skill12);
        var piece = 0, sole = 0;
        if (tb && tb.piece) {
          piece = Math.max(0, num(tb.piece[lv + 1]) - num(tb.piece[lv]));
          sole = Math.max(0, num(tb.sole[lv + 1]) - num(tb.sole[lv]));
        }
        /* 그 코어만 1레벨 올렸을 때의 헥사환산 (core.js state.hsCore 오버라이드) */
        var gain = 0;
        try {
          var hs = {}; hs[nm] = lv + 1;
          E.state.hsCore = hs;
          var s2 = E.spec();
          gain = s2 ? num(s2.estHexa) - baseHexa : 0;
        } catch (e) { gain = 0; }
        E.state.hsCore = {};
        list.push({
          name: nm, type: ty, lv: lv, to: lv + 1, piece: piece, sole: sole, gain: gain,
          perPiece: piece > 0 ? gain / piece : 0,
          kind: /야누스/.test(nm) ? "nospec" : "spec"   /* 솔 야누스는 스펙 영향 없음 */
        });
      }
      list.sort(function (a, b) {
        if (a.kind !== b.kind) return a.kind === "spec" ? -1 : 1;
        return b.perPiece - a.perPiece;
      });
      return { list: list, baseHexa: baseHexa };
    });
    if (!out) return [];
    return maxN ? out.list.slice(0, maxN) : out.list;
  }

  /* 다음 1성 스타포스 — 장비별 기대비용(메소)·환산 상승 (효율 순) */
  function gearPlan(maxN) {
    var d = ST.payload;
    if (!d) return [];
    var out = withState(function (E) {
      var its = [];
      try { its = E.items(E.state.preset.eq) || []; } catch (e) { its = []; }
      var noSf = E.NO_SF_SLOT || [];
      var list = [], i;
      for (i = 0; i < its.length; i++) {
        var it = its[i] || {};
        var slot = String(it.slot || "");
        if (!slot || /^예비/.test(slot)) continue;
        if (noSf.indexOf(slot) >= 0) continue;
        if (E.isSpecialRing && E.isSpecialRing(it)) continue;
        var lv = num(it.lv), star = num(it.star);
        if (!lv || star >= 22) continue;
        var r = null;
        try { r = E.sfExpect(lv, star, star + 1, { event: "none" }); } catch (e) { r = null; }
        if (!r || !isFinite(r.cost) || r.cost <= 0) continue;
        list.push({
          slot: slot.replace(/\d+$/, ""), name: String(it.name || slot), lv: lv,
          star: star, to: star + 1, cost: r.cost, gain: num(r.gain), booms: num(r.booms),
          perEok: num(r.gain) / (r.cost / 1e8)          /* 환산 / 억 메소 */
        });
      }
      list.sort(function (a, b) { return b.perEok - a.perEok; });
      return list;
    });
    if (!out) return [];
    return maxN ? out.slice(0, maxN) : out;
  }

  /* ═══════════════════════════════════════════════════════════════
   * v214 — 기간제 아이템(부티크 보스용 칭호 30일 · 블랙 하트 20일) 스펙 변화
   *   · 보스 세팅 프리셋(자동 보스 조합)만으로 시뮬레이션해요 — 장착 프리셋은 보지 않아요.
   *   · ① 부티크 보스용 칭호: 보스 세팅 프리셋의 칭호(titles[보스 장비 프리셋 번호])를
   *        «부티크 보스용 칭호» 옵션(보스 몬스터 데미지 +30% · 방어율 무시 +30% · 공격력/마력 +30)으로 바꿔
   *        RECON 깡스탯을 다시 계산해요.
   *   · ② 블랙 하트: 보스 세팅 장비 프리셋의 기계 심장 자리를 공식 고정 옵션
   *        (올스탯 +10 · 최대 HP +100 · 공격력/마력 +77 · 방어율 무시 +30% · 보스 몬스터 데미지 +30% · 잠재/스타포스 없음)으로
   *        통째 교체해요 — 현재 하트의 스타포스·잠재·에디·추옵은 전부 빠지고 칠흑 세트 개수도 다시 세어요.
   *   · «순수 옵션 차이»의 환산 상승·최종뎀%는 스펙 효율(specEfficiency)과 같은 채널로 계산해요:
   *        스탯·공격력 → convExpAt 곡선 · 보총뎀·크뎀·최종뎀 → CONV_B_MULT · 방무 → 380% 방어율 계수 비 × CONV_B_MULT
   *        최종뎀% = (환산 비율)^2.4248 − 1. 전직업 공통 로직이에요.
   * ═══════════════════════════════════════════════════════════════ */
  var PERIOD_TITLE = {
    name: "부티크 보스용 칭호", days: 30,
    desc: "보스 몬스터 데미지 +30%\n몬스터 방어율 무시 +30%\n공격력/마력 +30\n옵션 적용 기간: 30일"
  };
  var PERIOD_HEART = {
    name: "블랙 하트", days: 20,
    item: { slot: "기계 심장", name: "블랙 하트", lv: 120, star: 0, pot: "", addpot: "",
      total: { str: 10, dex: 10, int: 10, luk: 10, max_hp: 100, attack_power: 77, magic_power: 77,
        ignore_monster_armor: 30, boss_damage: 30 } }
  };
  /* 페이로드 사본으로 보스 세팅 조합을 그대로 다시 계산해 snap 만 돌려줘요 */
  function runSpecOn(payload) {
    var E = DK();
    if (!E || !payload) return null;
    var pick = (ST.spec && ST.spec.pick) || {};
    var eq = num(ST.spec && ST.spec.eq, 1) || 1;
    var keepData = E.state.data, keepPreset = E.state.preset, keepCore = E.state.hsCore;
    var keepClean = E.state._clean, keepRecon = E.state._reconOn;
    var out = null;
    try {
      E.state.data = payload;
      try { E.applyPresets(payload, (payload.equip && payload.equip.presets) || {}, {}); } catch (e0) {}
      E.state.preset = { eq: eq, hp: num(pick.hp, 1) || 1, ab: num(pick.ab, 1) || 1, ur: num(pick.ur, 1) || 1, lk: num(pick.lk, 1) || 1 };
      E.state.hsCore = {};
      var s = E.spec();
      if (s) {
        var mp = null;
        try { mp = E.mainStatPair(s.cls); } catch (e1) { mp = null; }
        out = {
          conv: num(s.estConvert), hexa: num(s.estHexa), sa: num(s.sa),
          main: num(mp && mp.main), sub: num(mp && mp.sub),
          atk: num(s.atk), dmg: num(s.dmg), boss: num(s.boss), cd: num(s.cd), fd: num(s.fd), ignore: num(s.ignore),
          cls: s.cls || ""
        };
      }
    } catch (e) { out = null; }
    try { E.state.data = keepData; E.state.preset = keepPreset; E.state.hsCore = keepCore; E.state._clean = keepClean; E.state._reconOn = keepRecon; } catch (e2) {}
    return out;
  }
  /* 교체 전후 스냅샷의 순수 옵션 차이 → 환산 비율·최종뎀%·환산 증가량 (스펙 효율과 같은 공식) */
  function swapEff(b, a) {
    if (!b || !a) return null;
    var E = DK();
    if (!E) return null;
    var exp = Math.max(0.05, E.convExpAt(b.sa));
    var statR = ((4 * a.main + a.sub) / Math.max(1, 4 * b.main + b.sub)) * (a.atk / Math.max(1, b.atk));
    var multR = ((100 + a.boss + a.dmg) / Math.max(1, 100 + b.boss + b.dmg))
      * ((100 + a.cd) / Math.max(1, 100 + b.cd))
      * ((1 + a.fd / 100) / Math.max(1e-9, 1 + b.fd / 100));
    var defR = E.effDefFactor(380, a.ignore) / Math.max(1e-9, E.effDefFactor(380, b.ignore));
    var r = Math.pow(Math.max(1e-9, statR), exp) * Math.pow(Math.max(1e-9, multR), E.CONV_B_MULT) * Math.pow(Math.max(1e-9, defR), E.CONV_B_MULT);
    return { ratio: r, pct: (Math.pow(r, E.EFF_DPS_EXP) - 1) * 100, conv: b.conv * (r - 1),
      beforeConv: b.conv, afterConv: a.conv, beforeHexa: b.hexa, afterHexa: a.hexa };
  }
  /* v215 — 칭호 설명 텍스트 옵션 수치 → 순수 차이(delta) 표기.
   *  RECON 의 칭호 파싱(titleParse, core.js)과 같은 규칙·전직업·전칭호 공통이에요.
   *  «현재(기존 칭호) 대비 +20%p·+30%…» 처럼 새 칭호 총 옵션이 아니라 new − old 차이를 보여 줘요. */
  function titleOptsOf(txt) {
    var o = { boss: 0, ignore: 0, cd: 0, atk: 0, atkPct: 0, flatAll: 0, hp: 0 };
    var s = String(txt || ""), m, re;
    re = /올스탯\s*\+?\s*(\d+(?:\.\d+)?)/g; while ((m = re.exec(s))) o.flatAll += num(m[1]);
    re = /최대 HP(?:\/최대 MP|\/MP)?\s*\+?\s*(\d+(?:\.\d+)?)/g; while ((m = re.exec(s))) o.hp += num(m[1]);
    re = /공격력\s*\/\s*마력\s*\+?\s*(\d+(?:\.\d+)?)/g; while ((m = re.exec(s))) o.atk += num(m[1]);
    re = /보스 몬스터\s*(?:공격 시\s*)?데미지\s*\+?\s*(\d+(?:\.\d+)?)%/g; while ((m = re.exec(s))) o.boss += num(m[1]);
    re = /(?:몬스터\s*)?방어율 무시\s*\+?\s*(\d+(?:\.\d+)?)%/g; while ((m = re.exec(s))) o.ignore += num(m[1]);
    re = /크리티컬 데미지\s*\+?\s*(\d+(?:\.\d+)?)%/g; while ((m = re.exec(s))) o.cd += num(m[1]);
    re = /공격력\s*\+?\s*(\d+(?:\.\d+)?)%/g; while ((m = re.exec(s))) o.atkPct += num(m[1]);
    return o;
  }
  function titleDeltaParts(oldD, newD) {
    var o = titleOptsOf(oldD), n = titleOptsOf(newD), out = [];
    function fmt(v) {
      var a = Math.abs(v);
      return String(Math.round(a * 100) / 100).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    }
    function add(label, key, unit) {
      var dv = Math.round((n[key] - o[key]) * 100) / 100;
      if (!dv) return;
      out.push(label + " " + (dv > 0 ? "+" : "-") + fmt(dv) + unit);
    }
    add("보공", "boss", "%p");
    add("방무", "ignore", "%p");
    add("크뎀", "cd", "%p");
    add("공/마", "atk", "");
    add("공%", "atkPct", "%");
    add("올스탯", "flatAll", "");
    add("최대 HP", "hp", "");
    return out;
  }
  function periodic() {
    if (!ST.payload || !ST.spec) return null;
    var raw = ST.payload;
    if (!raw.recon) return null;
    var eq = num(ST.spec.eq, 1) || 1;
    var titles = raw.recon.titles || {};
    /* 보스 세팅 프리셋의 칭호 = 보스 장비 프리셋 번호의 칭호(title_presetN), 없으면 장착 칭호(title_no) */
    var bno = num(raw.recon.title_no, 0);
    var bt = titles[String(eq)];
    if (bt && String(bt.d || "").trim()) bno = eq;
    else if (!(titles[String(bno)] && String(titles[String(bno)].d || "").trim())) {
      bno = 0;
      if (!(titles["0"] && String(titles["0"].d || "").trim())) {
        for (var kk in titles) {
          if (Object.prototype.hasOwnProperty.call(titles, kk) && titles[kk] && String(titles[kk].d || "").trim()) { bno = num(kk, 0); break; }
        }
      }
    }
    var base = JSON.parse(JSON.stringify(raw));
    base.recon.title_no = bno;
    var s0 = runSpecOn(base);
    if (!s0) return null;
    var curTitle = (titles[String(bno)] && String(titles[String(bno)].n || "")) || "";
    var curTitleDesc = (titles[String(bno)] && String(titles[String(bno)].d || "")) || "";
    var titleDiff = titleDeltaParts(curTitleDesc, PERIOD_TITLE.desc);
    /* ① 부티크 보스용 칭호 */
    var p1 = JSON.parse(JSON.stringify(base));
    if (!p1.recon.titles) p1.recon.titles = {};
    p1.recon.titles[String(bno)] = { n: PERIOD_TITLE.name, d: PERIOD_TITLE.desc, exp: "" };
    var s1 = runSpecOn(p1);
    /* ② 블랙 하트 — 보스 세팅 장비 프리셋의 기계 심장 자리를 통째로 교체 */
    var p2 = JSON.parse(JSON.stringify(base));
    var items = (p2.equip && p2.equip.presets && p2.equip.presets[String(eq)]) || (p2.equip && p2.equip.item_equipment) || [];
    var hi = -1, i;
    for (i = 0; i < items.length; i++) {
      var it = items[i] || {};
      if (/기계\s*심장/.test(String(it.slot || "")) || /하트|언더컨트롤/.test(String(it.name || ""))) { hi = i; break; }
    }
    var curHeart = hi >= 0 ? String((items[hi] || {}).name || "") : "";
    if (hi >= 0) items[hi] = JSON.parse(JSON.stringify(PERIOD_HEART.item));
    else items.push(JSON.parse(JSON.stringify(PERIOD_HEART.item)));
    var s2 = runSpecOn(p2);
    return {
      eq: eq, curTitle: curTitle, curHeart: curHeart,
      title: { days: PERIOD_TITLE.days, before: s0, after: s1, eff: swapEff(s0, s1),
        diff: titleDiff, diffText: titleDiff.join(" · ") },
      heart: { days: PERIOD_HEART.days, before: s0, after: s2, eff: swapEff(s0, s2) }
    };
  }

  root.C5_SPEC = {
    rows: rows,
    nextBoss: nextBoss,
    hexaSum: hexaSum,
    hexaPlan: hexaPlan,
    gearPlan: gearPlan,
    items: function () {
      return withState(function (E) {
        try { return E.items(E.state.preset.eq) || []; } catch (e) { return []; }
      }) || [];
    },
    /* 41차 — 입장 게이트 · 챌섭 버프 미반영 안내 */
    buffs: buffs,
    buffNote: function () { return BUFF_NOTE; },
    notes: notes,
    level: charLv,
    world: worldName,
    force: forceInfo,
    gate: function (name, diff) { var c = cutOf(name, diff); return c ? gateOf(c) : null; },
    ensure: ensure,
    prefetch: prefetch,
    clear: clear,
    refresh: refresh,
    /* 테스트·미리보기용 — 네트워크 없이 페이로드를 직접 넣는다(페이지 경로는 ensure 를 써요) */
    setPayload: function (p, name) {
      if (!p || !p.ok) { clear(); return null; }
      ST.name = String(name || p.name || "");
      ST.payload = p;
      ST.loading = false;
      ST.err = "";
      ST.memo = {};
      recompute();
      return ST.spec;
    },
    sel: sel,
    setSel: setSel,
    spec: function () { return ST.spec; },
    /* v174 — 스펙 효율(주요 8 · 세부 13): 같은 환산 엔진(core.js specEfficiency)을
       지금 선택한 장비 프리셋 그대로 돌려요. opts = { vals, unit } */
    eff: function (opts) {
      return withState(function (E) {
        return (E && typeof E.specEfficiency === "function") ? E.specEfficiency(opts || {}) : null;
      });
    },
    avail: function () {
      var d = ST.payload;
      if (!d) return { list: [], equipped: 0 };
      var eq = d.equip || {};
      var list = (eq.preset_available || []).slice(0);
      if (!list.length) {
        list = [];
        for (var k in (eq.presets || {})) {
          if (Object.prototype.hasOwnProperty.call(eq.presets, k)) list.push(num(k, 0));
        }
        list.sort(function (a, b) { return a - b; });
      }
      return { list: list, equipped: num(eq.equipped_no, 0) };
    },
    state: function () { return { name: ST.name, loading: ST.loading, err: ST.err, has: !!ST.payload }; },
    cutOf: cutOf,
    cutBadge: cutBadge,
    bossKey: bossKey,
    fmtPct: fmtPct,
    fmtRatio: fmtRatio,
    verdict: verdict,
    periodic: periodic,
    /* v241 — 지금 페이로드의 세트 옵션표(recon.sets) — 가격 추천의 세트 효과 변동 계산이 API 최신 표를 먼저 쓰게 */
    reconSets: function () { var p = ST.payload; return (p && p.recon && p.recon.sets && p.recon.sets.length) ? p.recon.sets : null; },
    /* v258 — 사냥·보스 세팅 최적화 입력 묶음(스펙 페이로드·자동 보스 조합·RECON 깡스탯 카드·스탯창 값) */
    optData: function () {
      var p = ST.payload; if (!p) return null;
      var E = DK(); var pick = {};
      try { pick = E.pickPresets(p) || {}; } catch (e) { pick = {}; }
      var sp = ST.spec || {};
      var statFinal = {};
      try {
        var fs = ((p.stat || {}).final_stat) || [];
        for (var i = 0; i < fs.length; i++) statFinal[String(fs[i].stat_name)] = num(fs[i].stat_value);
      } catch (e2) {}
      return { payload: p, pick: pick, reconCard: sp.reconCard || null, cls: sp.cls || '',
        hexa: num(sp.hexa), hexaCut: num(sp.hexaCut), conv: num(sp.conv), level: charLv(), world: worldName(),
        statFinal: statFinal };
    },
    ready: function () { return !!(ST.spec && ST.payload); }
  };
})(typeof window !== "undefined" ? window : globalThis);
