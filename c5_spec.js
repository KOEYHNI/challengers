/*!
 * c5_spec.js — ⚔️ 보스·해방 탭의 「환산 · 보스컷 배율」 연동 (34차, 2026-12-16)
 * ---------------------------------------------------------------
 *  사용자 지시(#82426·#82442·#82451):
 *    "보스메뉴에 환산 보스컷 기능 연동해서 배율 몇 프로인지 잡을 수 있는지 뜨게"
 *    "이사이트도 모든프리셋 (P1·P2·P3·현재장착)" / "기본은 보스 세팅 기준"
 *
 *  · 계산은 `다꺼 스펙 & 환산`(mini-apps/dakko-spec) 과 **같은 엔진**(core.js)으로 한다.
 *    이 앱 폴더에 job_cuts_extra.js · class_coef_extra.js · core.js 를 그대로 넣어 쓴다
 *    (다른 앱을 부르지 않는다 — 미니앱은 자기 폴더 파일만 읽는다).
 *  · 백엔드 `GET api/spec?name=닉네임` 이 core.js 의 spec() 이 읽는 필드만 내려준다.
 *  · 장비 프리셋: auto(내용으로 자동 판정한 보스 세팅) / 1 / 2 / 3 / 0(현재 장착).
 *    어빌·유니온·링크는 다꺼 앱과 같은 규칙으로 자동(보스) 판정한 값을 쓴다.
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
 *  · 위 계산도 전부 core.js(= 환산앱 엔진)를 그대로 호출한다. 새 공식을 만들지 않는다.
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
    "찬란한 흉성": "흉성",
    "감시자 칼로스": "칼로스",
    "최초의 대적자": "대적자",
    "선택받은 세렌": "세렌",
    "가디언 엔젤 슬라임": "가엔슬",
    "진 힐라": "진 힐라"
  };
  /* 이 앱의 난이도 키(영문) → 다꺼 표의 한글 난이도 */
  var DIFF = { normal: "노말", hard: "하드", chaos: "카오스", extreme: "익스트림", easy: "이지" };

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
    var df = DIFF[String(diff || "")] || String(diff || "");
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
  var EXTRA_CUTS = [
    { diff: "노말", name: "힐데", req: 30000, lv: 270, party: 1, src: "테섭 추정" },
    { diff: "하드", name: "힐데", req: 46000, lv: 280, party: 1, src: "테섭 추정" },
    { diff: "익스트림", name: "힐데", req: 63000, lv: 285, party: 1, src: "테섭 추정" }
  ];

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
    E.state.preset = { eq: eq, ab: num(pick.ab, 1) || 1, ur: num(pick.ur, 1) || 1, lk: num(pick.lk, 1) || 1 };
    var s = null;
    try { s = E.spec(); } catch (e) { s = null; }
    E.state.preset = keep;
    if (!s) return null;

    var cuts = [];
    try { cuts = E.bossCutRows(s.estHexa) || []; } catch (e) { cuts = []; }
    var rows = {};
    for (var i = 0; i < cuts.length; i++) {
      var c = cuts[i];
      if (!c || !c.boss) continue;
      rows[String(c.boss)] = c;                     /* "하드 스우" → 행 */
    }
    /* 힐데 — 테섭 추정 컷을 같은 모양으로 더한다(1인 전용 · 20분 · 방어옇 380%) */
    for (var x = 0; x < EXTRA_CUTS.length; x++) {
      var ex = EXTRA_CUTS[x];
      var key = ex.diff + " " + ex.name;
      rows[key] = {
        boss: key, req: ex.req, ratio: num(s.estHexa) / ex.req,
        party: ex.party, lv: ex.lv, force: 0, guard: 380, kind: "aut", src: ex.src
      };
    }
    return {
      conv: num(s.estConvert), hexa: num(s.estHexa), cls: s.cls || "", pf: num(s.pf, 1),
      eq: eq, pick: pick, cuts: cuts, byFull: rows,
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
    return Math.round(p) + "%";
  }
  /* 10배 이상은 ×N 으로 — 낡은 보스가 "94823%" 처럼 보이지 않게 */
  function fmtRatio(ratio) {
    var r = num(ratio);
    if (r < 10) return fmtPct(r);
    var x = r < 100 ? Math.round(r * 10) / 10 : Math.round(r);
    return "\u00d7" + x;
  }
  /* 보스 판정 밴드 — maplescouter 보스컷 기준 (#82567)
   *   ≥200%  솔플 여유컷 · 100~199.9% 솔플 가능 · 90~99.9% 솔플 최소컷
   *   50~89.9% 파티격 가능(파티 가능 보스만) · <50% 불가능
   *   1인 전용 보스(party=1)는 파티 개념이 없으니 90% 미만이면 불가능으로 둔다. */
  var PARTY_DEF = { 1: 1, 2: 1.55, 3: 1.95, 4: 2.28, 5: 2.55, 6: 2.78 };
  function partyMin(party) {
    var E = DK();
    var sc = (E && E.PARTY_SCALE) ? E.PARTY_SCALE : PARTY_DEF;
    var p = num(party, 1);
    var f = num(sc[p], PARTY_DEF[p] || 1) || 1;
    return 1 / f;
  }
  function verdict(ratio, party) {
    if (ratio >= 2) return { label: "솔플 여유컷", cls: "ok" };
    if (ratio >= 1) return { label: "솔플 가능", cls: "ok" };
    if (ratio >= 0.9) return { label: "솔플 최소컷", cls: "mid" };
    if (ratio >= 0.5 && num(party, 1) > 1) return { label: "파티격 가능", cls: "party" };
    return { label: "불가능", cls: "no" };
  }

  /* 보스·난이도 → 컷 행. 표에 없으면 null (힐데·메이린 등 컷 미등록 보스) */
  function cutOf(name, diff) {
    if (!ST.spec || !ST.spec.byKey) return null;
    return ST.spec.byKey[bossKey(name, diff)] || null;
  }
  function cutBadge(name, diff) {
    var c = cutOf(name, diff);
    if (!c) return null;
    var v = verdict(num(c.ratio), num(c.party, 1));
    var pct = fmtRatio(c.ratio);
    return { ratio: num(c.ratio), pct: pct, label: v.label, cls: v.cls,
             txt: v.label + " · " + pct, src: c.src || "",
             req: num(c.req), party: num(c.party, 1), boss: c.boss };
  }

  /* ── 페이로드 조회 ──────────────────────────────────────────── */
  function ensure(name, done, force) {
    name = String(name || "").trim();
    var fin = (typeof done === "function") ? done : function () {};
    if (!name) { clear(); return null; }
    if (force) { ST.payload = null; ST.memo = {}; ST.spec = null; }
    if (ST.name === name && ST.payload) { recompute(); fin(); return ST.spec; }
    if (ST.loading && ST.name === name) return null;
    if (!DK()) { ST.err = "계산 모듈을 못 찾았어요"; fin(); return null; }
    if (typeof root.fetch !== "function") { ST.err = "미리보기 화면"; fin(); return null; }

    ST.name = name;
    ST.loading = true;
    ST.err = "";
    ST.req++;
    var myReq = ST.req;
    try {
      var kq = "";
      try { if (root.CH5 && typeof root.CH5.keyQuery === "function") kq = root.CH5.keyQuery() || ""; } catch (e2) { kq = ""; }
      return root.fetch("api/spec?name=" + encodeURIComponent(name) + (force ? "&force=1" : "") + kq).then(function (r) {
        if (r && r.status === 404) {
          var es = new Error("STATIC_NO_SPEC"); es.staticNoSpec = true; throw es;
        }
        return r.json();
      }).then(function (d) {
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
          ST.err = (d && d.error) || "환산 데이터를 받지 못했어요";
        }
        fin();
      }).catch(function (err) {
        if (myReq !== ST.req) return;
        ST.loading = false;
        ST.payload = null;
        ST.spec = null;
        ST.err = (err && err.staticNoSpec)
          ? "정적 웹(GitHub)에서는 실시간 환산 계산이 미지원이에요"
          : "환산 데이터를 받지 못했어요";
        fin();
      });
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
   *   · 모두 core.js 의 같은 함수(spec · bossCutRows · sfExpect · hexaCoreRows)를 쓴다.
   *   · ST.spec 이 없으면(등록 전·조회 실패) 전부 null/[] 을 돌려 화면은 원래대로 둔다.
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
      var req = num(r.req), hx = num(sp.hexa);
      out.push({
        name: nm, diff: df, key: k,
        req: req, ratio: num(r.ratio), party: num(r.party, 1),
        left: req - hx,                 /* +면 부족, -면 여유 */
        src: r.src || "", boss: r.boss || nm
      });
    }
    out.sort(function (a, b) { return a.req - b.req; });
    return out;
  }

  /* 지금 잡는 가장 어려운 컷 + 가장 가까운 다음 컷 */
  function nextBoss() {
    var sp = ST.spec;
    if (!sp) return null;
    var list = rows(), best = null, next = null, i;
    for (i = 0; i < list.length; i++) {
      var r = list[i];
      if (r.ratio >= 1) { if (!best || r.req > best.req) best = r; }
      else if (!next || r.req < next.req) next = r;
    }
    if (!best && !next) return null;
    return {
      hexa: num(sp.hexa), conv: num(sp.conv), best: best, next: next,
      /* 다음 컷까지 남은 헥사환산 — 0이면 이미 전부 가능 */
      need: next ? Math.max(0, next.req - num(sp.hexa)) : 0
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

  root.C5_SPEC = {
    rows: rows,
    nextBoss: nextBoss,
    hexaSum: hexaSum,
    hexaPlan: hexaPlan,
    gearPlan: gearPlan,
    ensure: ensure,
    clear: clear,
    refresh: refresh,
    /* 테스트·미리보기용 — 네트워크 없이 페이로드를 직접 넣는다(페이지 경로는 ensure 를 쓴다) */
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
    ready: function () { return !!(ST.spec && ST.payload); }
  };
})(typeof window !== "undefined" ? window : globalThis);
