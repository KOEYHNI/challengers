/*!
 * core.js — 다꺼 스펙 & 환산 · 계산 엔진 (환산주스탯 maplescouter 로직 이식)
 * ---------------------------------------------------------------
 * · 넥슨 Open API 원본 데이터만으로 환산·헥사환산·보스컷·효율·최적화를 계산해요.
 * · 외부 네트워크 호출 없음. 모든 표는 파일 안에 내장.
 * · 노출: window.DK
 */
(function (global) {
  'use strict';

  /* =========================================================
   * 0. 유틸
   * =======================================================*/
  const U = {
    num(v) { const n = Number(v); return isFinite(n) ? n : 0; },
    int(v) { return Math.trunc(U.num(v)); },
    comma(n) {
      const v = Math.round(U.num(n));
      const s = String(Math.abs(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
      return (v < 0 ? '-' : '') + s;
    },
    pct(v, d = 2) { return (Math.round(U.num(v) * Math.pow(10, d)) / Math.pow(10, d)).toFixed(d) + '%'; },
    // 12,345,678 -> "1234만" / 1.2억
    big(n) {
      n = Math.round(U.num(n));
      const abs = Math.abs(n);
      if (abs >= 1e12) return (n / 1e12).toFixed(2) + '조';
      if (abs >= 1e8) return (n / 1e8).toFixed(abs >= 1e10 ? 0 : 2) + '억';
      if (abs >= 1e4) return U.comma(Math.round(n / 1e4)) + '만';
      return U.comma(n);
    },
    meso(n) {
      n = Math.round(U.num(n));
      if (!n) return '0';
      const neg = n < 0; const v = Math.abs(n);
      const jo = Math.floor(v / 1e12), eok = Math.floor((v % 1e12) / 1e8), man = Math.floor((v % 1e8) / 1e4);
      const p = [];
      if (jo) p.push(jo + '조');
      if (eok) p.push(eok + '억');
      if (man) p.push(U.comma(man) + '만');
      return (neg ? '-' : '') + (p.length ? p.join(' ') : U.comma(v));
    },
    esc(s) {
      return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    },
    clamp(v, a, b) { return Math.max(a, Math.min(b, v)); },
    dateStr(d) {
      const x = d || new Date();
      return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
    },
    addDays(d, n) { const x = new Date(d.getTime()); x.setDate(x.getDate() + n); return x; }
  };

  /* =========================================================
   * 1. 데이터 표
   * =======================================================*/

  /* 보스컷 요구 헥사환산 — `req` = 「솔플 100% (20분 최소컷)」 요구 헥사환산(보스380).
   *  v152 (2026-12-20) 전면 교정: maplescouter.com /ko/result 실측(뢰잔·다꺼 2026-12-20, 보스컷 배율
   *    = (내 헥사환산 ÷ 요구)^2.4248 · 나무위키 솔플 최소컷 표와 일치)에서 역산한 값이에요.
   *    예) 하드 스우 12,480 · 하드 세렌 37,400 · 이지 칼로스 30,550 · 익스트림 검은마법사 95,000.
   *  `preq` = 예전 파티 보스컷 모형(core.js partyCalc · job_cuts_extra)이 쓰던 「검마 107,500 기준 상대 요구치」.
   *    파티 모형은 2026-12-15 실측으로 맞춘 값이라 그대로 보존해요(호환용). guard = 방어율(%) */
  const BOSSES = [
    /* v228 — 2026-12-29 maplescouter 다꺼 30타일에 새로 보인 모드(데스티니·챔피언)와 요구 헥사환산.
       · 데스티니 = 데스티니 무기 초월 결전 모드(1인 전용), 챔피언 = 유니온 챔피언 평가전(1인 전용).
       · 요구값은 다꺼 타일의 (적용 헥사환산 ÷ 배율)^(1/2.4248) 역산 — 아래 8줄이 그 값이에요. */
    { name: '데스티니 발드릭스', req: 150414, preq: 150414, lv: 290, force: 700, guard: 380, party: 1, kind: 'aut' },
    { name: '데스티니 림보', req: 129040, preq: 129040, lv: 285, force: 500, guard: 380, party: 1, kind: 'aut' },
    { name: '데스티니 대적자', req: 121409, preq: 121409, lv: 285, force: 340, guard: 380, party: 1, kind: 'aut' },
    { name: '데스티니 카링', req: 99840, preq: 99840, lv: 285, force: 350, guard: 380, party: 1, kind: 'aut', cutM: 0.97757 },
    { name: '데스티니 칼로스', req: 90600, preq: 90600, lv: 285, force: 330, guard: 380, party: 1, kind: 'aut' },
    { name: '데스티니 세렌', req: 70459, preq: 70459, lv: 275, force: 200, guard: 380, party: 1, kind: 'aut' },
    /* v231 — 2026-12-29 maplescouter 뢰잔 실측(raejan_tiles 07:57 「데스티니/유챔 확인」 ON · IMG_5031 내 기준보기)로
       «챔피언» 5종을 다시 세웠어요. v228 의 «챔피언 대적자»(54,603)는 실은 챔피언 칼로스 타일(43,504 · 57.30%)이었고
       «챔피언 스우»(41,434 · 익스트림 스우 스펙 lv 285 · cutM 0.98108)는 잘못 복사된 값이라 지웠어요(뢰잔 Lv.282 → 20.92% 반감).
       · 유니온 챔피언 평가전 = 하드/노말 보스 기반 · 최종뎀 -30%(실질 HP × 1/0.7) · 1인 전용(party 1)
         하드 스우 실질 HP 20.75조 → 챔피언 스우 29.64조 = × 1/0.7 → 요구 12,576 × (1/0.7)^(1/2.4248) = 14,569
       · 챔피언 스우는 하드 스우와 같은 Lv.210 · 방어율 300 · 포스 0 → 반감(LV·F) 없음 · cutM 없음
       · 나머지 4종은 뢰잔 타일 앵커(칼로스 57.30 · 세렌 113.9 · 검은 마법사 232.5 · 진 힐라 424.2%) 역산 req(preq = req) */
    { name: '챔피언 스우', req: 14569, preq: 14569, lv: 210, force: 0, guard: 300, party: 1, kind: 'arc' },
    { name: '챔피언 진 힐라', req: 24520, preq: 24520, lv: 250, force: 900, guard: 300, party: 1, kind: 'arc' },
    { name: '챔피언 검은 마법사', req: 30210, preq: 30210, lv: 275, force: 1320, guard: 300, party: 1, kind: 'arc', fcap: 1.1 },
    { name: '챔피언 칼로스', req: 53982, preq: 53982, lv: 280, force: 300, guard: 380, party: 1, kind: 'aut' },
    { name: '챔피언 세렌', req: 41533, preq: 41533, lv: 275, force: 200, guard: 380, party: 1, kind: 'aut' },
    { name: '익스트림 발드릭스', req: 238433, preq: 1050348, lv: 290, force: 830, guard: 380, party: 3, kind: 'aut' },
    { name: '익스트림 림보', req: 223531, preq: 668546, lv: 285, force: 810, guard: 380, party: 3, kind: 'aut' },
    { name: '하드 유피테르', req: 213596, preq: 500314, lv: 295, force: 810, guard: 380, party: 3, kind: 'aut' },
    { name: '익스트림 카링', req: 202544, preq: 642548, lv: 285, force: 480, guard: 380, party: 6, kind: 'aut', cutM: 0.97757 },
    { name: '익스트림 대적자', req: 179352, preq: 488638, lv: 290, force: 460, guard: 380, party: 3, kind: 'aut' },
    { name: '익스트림 칼로스', req: 162325, preq: 376657, lv: 285, force: 440, guard: 380, party: 6, kind: 'aut' },
    { name: '하드 발드릭스', req: 150414, preq: 318382, lv: 290, force: 700, guard: 380, party: 3, kind: 'aut' },
    { name: '하드 벨로나', req: 140749, preq: 266114, lv: 280, force: 550, guard: 380, party: 3, kind: 'aut' },
    { name: '하드 림보', req: 123573, preq: 216133, lv: 285, force: 500, guard: 380, party: 3, kind: 'aut' },
    { name: '하드 흉성', req: 126448, preq: 205762, lv: 280, force: 550, guard: 380, party: 3, kind: 'aut' },
    { name: '노말 유피테르', req: 117694, preq: 327146, lv: 295, force: 810, guard: 380, party: 3, kind: 'aut' },
    { name: '하드 대적자', req: 110762, preq: 148875, lv: 285, force: 340, guard: 380, party: 3, kind: 'aut' },
    { name: '노말 발드릭스', req: 107767, preq: 141841, lv: 290, force: 700, guard: 380, party: 3, kind: 'aut' },
    { name: '하드 카링', req: 107692, preq: 138899, lv: 285, force: 350, guard: 380, party: 6, kind: 'aut', cutM: 0.97757 },
    { name: '익스트림 세렌', req: 105900, preq: 135762, lv: 280, force: 200, guard: 380, party: 6, kind: 'aut' },
    { name: '익스트림 검은 마법사', req: 94380, preq: 107500, lv: 280, force: 1320, guard: 300, party: 6, kind: 'arc', fcap: 1.1 },
    { name: '노말 림보', req: 93053, preq: 108694, lv: 285, force: 500, guard: 380, party: 3, kind: 'aut' },
    { name: '카오스 칼로스', req: 90600, preq: 91603, lv: 285, force: 330, guard: 380, party: 6, kind: 'aut' },
    { name: '노말 벨로나', req: 85108, preq: 78554, lv: 280, force: 450, guard: 380, party: 3, kind: 'aut' },
    { name: '노말 카링', req: 68930, preq: 47334, lv: 285, force: 330, guard: 380, party: 6, kind: 'aut', cutM: 0.97757 },
    { name: '노말 흉성', req: 67712, preq: 45488, lv: 280, force: 400, guard: 380, party: 3, kind: 'aut' },
    { name: '익스트림 스우', req: 62901, preq: 38502, lv: 285, force: 0, guard: 380, party: 2, kind: 'aut', cutM: 0.98108 },
    { name: '노말 대적자', req: 51186, preq: 23483, lv: 280, force: 320, guard: 380, party: 3, kind: 'aut' },
    { name: '노말 칼로스', req: 46810, preq: 19177, lv: 280, force: 300, guard: 380, party: 6, kind: 'aut' },
    { name: '이지 벨로나', req: 42453, preq: 14846, lv: 280, force: 400, guard: 380, party: 3, kind: 'aut' },
    { name: '이지 카링', req: 39571, preq: 12206, lv: 275, force: 230, guard: 380, party: 6, kind: 'aut', cutM: 0.97757 },
    { name: '하드 세렌', req: 36020, preq: 10726, lv: 275, force: 200, guard: 380, party: 6, kind: 'aut' },
    { name: '이지 대적자', req: 33083, preq: 8153, lv: 270, force: 220, guard: 380, party: 3, kind: 'aut' },
    { name: '이지 칼로스', req: 30109, preq: 6579, lv: 270, force: 200, guard: 380, party: 6, kind: 'aut' },
    { name: '하드 검은 마법사', req: 26500, preq: 5177, lv: 275, force: 1320, guard: 300, party: 6, kind: 'arc', fcap: 1.1 },
    { name: '노말 세렌', req: 25345, preq: 4645, lv: 270, force: 200, guard: 380, party: 6, kind: 'aut' },
    { name: '하드 진 힐라', req: 20923, preq: 2778, lv: 250, force: 900, guard: 300, party: 6, kind: 'arc' },
    { name: '하드 듄켈', req: 19798, preq: 2430, lv: 265, force: 850, guard: 300, party: 6, kind: 'arc' },
    { name: '카오스 더스크', req: 19308, preq: 2306, lv: 255, force: 730, guard: 300, party: 6, kind: 'arc' },
    { name: '카오스 가엔슬', req: 21208, preq: 2790, lv: 250, force: 0, guard: 300, party: 6, kind: 'arc'},
    { name: '하드 윌', req: 17984, preq: 1941, lv: 250, force: 760, guard: 300, party: 6, kind: 'arc' },
    { name: '하드 루시드', req: 24557, preq: 4236, lv: 230, force: 360, guard: 300, party: 6, kind: 'arc' },
    { name: '노말 진 힐라', req: 15666, preq: 1389, lv: 250, force: 820, guard: 300, party: 6, kind: 'arc' },
    { name: '하드 데미안', req: 13735, preq: 1010, lv: 210, force: 0, guard: 300, party: 6, kind: 'arc' },
    { name: '하드 스우', req: 12576, preq: 756, lv: 210, force: 0, guard: 300, party: 6, kind: 'arc' },
    { name: '노말 듄켈', req: 9522, preq: 386, lv: 265, force: 850, guard: 300, party: 6, kind: 'arc' },
    { name: '노말 더스크', req: 10259, preq: 461, lv: 255, force: 730, guard: 300, party: 6, kind: 'arc' },
    { name: '노말 루시드', req: 9371, preq: 370, lv: 230, force: 360, guard: 300, party: 6, kind: 'arc' },
    { name: '노말 윌', req: 9553, preq: 388, lv: 250, force: 760, guard: 300, party: 6, kind: 'arc' },
    { name: '이지 윌', req: 8082, preq: 259, lv: 235, force: 560, guard: 300, party: 6, kind: 'arc' },
    { name: '이지 루시드', req: 7487, preq: 215, lv: 230, force: 360, guard: 300, party: 6, kind: 'arc' },
    { name: '노말 가엔슬', req: 6448, preq: 155, lv: 220, force: 0, guard: 380, party: 6, kind: 'arc'},
    { name: '노말 스우', req: 3557, preq: 35, lv: 210, force: 0, guard: 300, party: 6, kind: 'arc' },
    { name: '노말 데미안', req: 3486, preq: 34, lv: 210, force: 0, guard: 300, party: 6, kind: 'arc' },
    { name: '카오스 파풀라투스', req: 2484, preq: 97, lv: 190, force: 0, guard: 380, party: 1, kind: 'arc'},
    { name: '카오스 벨룸', req: 2186, preq: 95, lv: 190, force: 0, guard: 380, party: 1, kind: 'arc'},
    { name: '카오스 블러디 퀸', req: 1788, preq: 95, lv: 190, force: 0, guard: 380, party: 1, kind: 'arc'},
    { name: '카오스 피에르', req: 1788, preq: 95, lv: 190, force: 0, guard: 380, party: 1, kind: 'arc'},
    { name: '카오스 반반', req: 1788, preq: 95, lv: 190, force: 0, guard: 380, party: 1, kind: 'arc'},
    { name: '하드 매그너스', req: 1987, preq: 95, lv: 190, force: 0, guard: 380, party: 1, kind: 'arc'},
    { name: '카오스 자쿰', req: 1490, preq: 95, lv: 180, force: 0, guard: 380, party: 1, kind: 'arc'}
  ].map(b => Object.assign({}, b, {
    diff: (b.name.split(' ')[0] === '데스티니' ? '데스티니' : b.name.split(' ')[0] === '챔피언' ? '챔피언' : b.name.split(' ')[0] === '익스트림' ? '익스트림'
      : b.name.split(' ')[0] === '카오스' ? '카오스'
        : b.name.split(' ')[0] === '하드' ? '하드'
          : b.name.split(' ')[0] === '노말' ? '노말'
            : b.name.split(' ')[0] === '이지' ? '이지' : '노말'),
    boss: b.name.replace(/^(익스트림|카오스|하드|노말|이지)\s+/, '')
  }));

  // 파티 인원에 따른 보스 HP·요구 컷 배율(환산주스탯 파티 보스컷 방식: 인원 배율)
  const PARTY_SCALE = { 1: 1, 2: 1.55, 3: 1.95, 4: 2.28, 5: 2.55, 6: 2.78 };
  // 파티 시너지 계수(직업 구성에 따른 딜 상승): 기본 1.0
  const PARTY_SYNERGY = { 1: 1, 2: 1.06, 3: 1.11, 4: 1.15, 5: 1.18, 6: 1.20 };

  /* 사이트 /ko/multi-result 의 파티 모형 (2026-12-15 실측 · 25차)
   *  ─ 파티배율 = Σ 솔플배율 (인원 배율·별도 시너지 항 없음: 3인 80.96+27.39+22.10=130.45%,
   *    6인 539.47+459.86+344.01+349.99+313.64+80.96=2087.91% 로 반올림 오차 안에서 일치)
   *  ─ 솔플배율 = 보스환산 ÷ (익스트림 검은마법사 기준 요구 환산 × 직업 계수)
   *    요구 환산은 서버가 내려 주므로 클라이언트 식은 없지만, 실측 8직업에서 아래 계수가 나와요.
   *    렌 107,500(1.000) / 아란 201,398(1.873) / 아델 227,529(2.116) /
   *    칼리 27,303(0.254) / 나이트워커 30,629(0.285) / 아크 38,764(0.361) /
   *    레테 37,944(0.353) / 엔젤릭버스터 41,763(0.388) */
  const SITE_JOB = {
    boss: '익스트림 검은 마법사', base: 107500, at: '2026-12-15',
    coef: {
      '렌': 1.000, '아란': 1.873, '아델': 2.116, '칼리': 0.254, '나이트워커': 0.285,
      '아크': 0.361, '레테': 0.353, '엔젤릭버스터': 0.388
    },
    // 직업을 모를 때는 렌(기준)을 쓴다 — 요구 환산을 낮게 잡아 '클리어'로 과대평가하지 않기 위함
    def: 1.000
  };
  /* 사이트 파티 모형에서 보스컷 요구와 별도로 걸리는 보스 계수.
   *  25차엔 검은마법사 1.00 / 림보 1.72 두 개만 있었고, 26차-2 실측 8종으로 늘렸다(아래 병합).
   *  표에 없는 보스는 1.00 으로 계산해요. */
  let PARTY_BOSS_SCALE = { '익스트림 검은 마법사': 1.0, '익스트림 림보': 1.78 };
  /* 26차-2 병렬 트랙 산출물(job_cuts_extra.js) 병합 — 보스별 요구 환산 배율.
   *  같은 캐릭터의 검마 대비 (보스환산÷솔플배율) 비율로 실측했다:
   *   검마 1.00 / 대적자 1.00 / 카링 1.01 / 칼로스 0.96 / 세렌 0.99 /
   *   림보 1.85 / 발드릭스 1.51 / 하드 유피테르 2.08  (2026-12-15 /ko/multi-result)
   *  표에 없는 보스는 1.00 으로 계산해요. */
  const JOB_EXTRA = (typeof window !== 'undefined' && window.SITE_JOB_EXTRA) || null;
  if (typeof window !== 'undefined' && window.PARTY_BOSS_SCALE_EXTRA) {
    Object.keys(window.PARTY_BOSS_SCALE_EXTRA).forEach(k => { PARTY_BOSS_SCALE[k] = window.PARTY_BOSS_SCALE_EXTRA[k]; });
  }
  /* 포스 미달분은 요구 환산을 한 번 더 올린다(보스환산도 같이 깎이므로 이중으로 불리해져요).
   *  림보 실측: 칼리 810/810 → ×1.03, 레테 770/810 → ×1.77, 렌 760/810 → ×1.75. */
  function forceMul(force, reqForce) {
    const req = U.num(reqForce), f = U.num(force);
    if (!req || f >= req) return 1;
    const d = Math.min(1, (req - f) / 50);
    return 1 + 0.75 * Math.sqrt(d);
  }
  function jobCoef(cls) {
    const k = String(cls || '').trim();
    if (SITE_JOB.coef[k] != null) return SITE_JOB.coef[k];
    // 같은 계열 표기 흔들림 보정
    for (const key in SITE_JOB.coef) if (k && (k.indexOf(key) >= 0 || key.indexOf(k) >= 0)) return SITE_JOB.coef[key];
    return SITE_JOB.def;
  }
  /* 요구 환산은 「직업」이 아니라 「그 캐릭터의 헥사환산」의 함수다 — 26차-2 실측 결론.
   *  사이트 /ko/multi-result 에서 요구환산 = 보스환산 ÷ 솔플배율 로 역산한 값은
   *   같은 직업 안에서도 16~46%(아델은 6.3배) 벌어지고, 직업이 달라도 헥사환산이 같으면 ±5% 안에 모여요.
   *   (134,006 엔버 41,765 / 134,577 칼리 39,926 / 135,473 메르 39,628 / 135,718 레테 37,944 / 136,344 아크 38,765)
   *  → 실측 26점(헥사환산 52,407~151,501 · 직업 20종)의 log-log 보간 곡선을 써요.
   *   실측점 오차 0.000%, 점 사이 약 2%, 구간 밖은 log-log 3차 다항(RMS 2.13%). */
  function partyReqOf(hexa) {
    const h = U.num(hexa);
    if (JOB_EXTRA && JOB_EXTRA.reqOf && h > 0) return JOB_EXTRA.reqOf(h);
    return SITE_JOB.base;   // 곡선이 없을 때: 렌 기준 요구 환산
  }
  /* 곡선 계수(렌 기준 107,500 = 1.000) — 화면 표기용 */
  function partyKOf(hexa) {
    return partyReqOf(hexa) / SITE_JOB.base;
  }

  // 환산 산출식: 스탯공격력 → 환산 (렌 기준 실측 2점 + 21개 캐릭터 회귀)
  //   conv = CONV_A * (스탯공격력/100만)^0.4763 * 직업계수(DPM 보정)
  //   검증(2026-12-15 사이트 직접 대조, 다꺼 · 엘리시움):
  //     기본(자체 최적화=장비 2번 보스 프리셋) 환산 96,809 / 헥사 90,289 → 우리 96,809 / 90,213
  //     장비 1번(수동) 73,689 / 68,572 → 우리 73,421 / 68,43x, 장비 3번(수동) 73,696 → 우리 73,423
  //   프리셋 차이는 presetFactor(장비 차이 + 리스트레인트 링 시드링 효과)가 담당해요.
  /* ══ 36차 대교정 (2026-12-16, work36/r36a/report.md) ══
   *  스탯 경로 지수를 직접 실측했다 (maplescouter /ko/manual/input, 한 칸만 바꿔 읽음).
   *    제로(쀼챠) 172~299M 0.285 / 299~841M 0.252  (36차-1)
   *    렌(다꺼)   90~135M 0.411 / 135~413M 0.270 · 아란(개마하) 56~75M 0.415 / 75~274M 0.380  (36차-2)
   *  → 지수는 상수가 아니라 **스공이 커질수록 완만해지는 곡선**이에요. 6구간 최소제곱:
   *      b(x) = 0.3119 − 0.097·(x − 5.4),   x = ln(스공/100만)
   *      ln conv = ln A + ∫b dx = 0.3119·Δx + CONV_CURVE_G·Δx²   (2차식)
   *  |Δx| > 1.6 (스공 24M 미만 · 2.0B 초과)에서는 지수를 양 끝값으로 고정한다(단조성 보장).
   *  종전 0.4763 은 1.8배 과대였다 — 스공 +10% 아이템을 4.64% 로 봤는데 실제는 2.5~3.5%다.
   *
   *  채널을 둘로 나눈다:
   *   · 스탯·공격력(진짜 스탯공격력) → 위 곡선 (convExpAt)
   *   · 프리셋·보공·크뎀·최종뎀(의사 스공) → CONV_B_MULT = 0.4763 (33차-2 프리셋 8점 피팅값 유지)
   *     이 채널까지 0.26~0.31 로 낮추면 프리셋 전환이 통째로 틀어진다: 다꺼 사냥 프리셋 환산비
   *     73,689/96,809 = 0.7612 를 그 지수로 설명하려면 앱 스공비가 0.355 여야 하는데 실제는 0.88 이에요.
   *  CONV_A 는 렌 앵커(다꺼 사이트 환산 96,809)로 재적합했고 직업계수는 36차에서 전면 재산출했어요. */
  const CONV_A = 87110.86184, CONV_B = 0.2634, CONV_B_MULT = 0.4763;
  const CONV_CURVE_X0 = 5.4, CONV_CURVE_B = 0.33, CONV_CURVE_G = -0.04, CONV_CURVE_HALF = 1.6;
  /* 저스펙 보정(57차, v137): dx < -1.6(스공 44.7M 미만)에서 지수를 0.458로 고정하면
   *  전투력 1,382만(내히로) 환산이 29,755, 62만(히어로딸렘, 실제 514)이 ~8,700으로 2~17배 과대 추정됨.
   *  dx >= -1.6(고스펙·다꺼)은 100% 그대로 두고, dx < -1.6 만 연속·미분연속 2차식(C_LOW=0.16, 기울기 상한 1.0)으로 연결해요. */
  const CONV_LOW_C = 0.19, CONV_LOW_BMAX = 1.35;
  const CONV_LOW_B0 = CONV_CURVE_B - 2 * CONV_CURVE_G * CONV_CURVE_HALF; // 0.458
  const CONV_LOW_I0 = -CONV_CURVE_B * CONV_CURVE_HALF + CONV_CURVE_G * CONV_CURVE_HALF * CONV_CURVE_HALF; // -0.6304
  const CONV_LOW_DCAP = (CONV_LOW_BMAX - CONV_LOW_B0) / (2 * CONV_LOW_C); // 1.69375
  /** 스공(스탯공격력) 크기에 따른 국소 지수 b(x) */
  function convExpAt(sa) {
    const dx = Math.log(Math.max(1e-9, U.num(sa) / 1e6)) - CONV_CURVE_X0;
    if (dx < -CONV_CURVE_HALF) {
      const d = -CONV_CURVE_HALF - dx;
      return Math.min(CONV_LOW_BMAX, CONV_LOW_B0 + 2 * CONV_LOW_C * d);
    }
    return CONV_CURVE_B + 2 * CONV_CURVE_G * Math.min(CONV_CURVE_HALF, dx);
  }
  /** exp(∫ b dx) — 기준점 대비 스공 배율. CONV_A 가 상수를 흡수해요. */
  function convScaleAt(sa) {
    const dx = Math.log(Math.max(1e-9, U.num(sa) / 1e6)) - CONV_CURVE_X0;
    if (dx < -CONV_CURVE_HALF) {
      const d = -CONV_CURVE_HALF - dx;
      const dI = d <= CONV_LOW_DCAP
        ? (CONV_LOW_B0 * d + CONV_LOW_C * d * d)
        : (CONV_LOW_B0 * CONV_LOW_DCAP + CONV_LOW_C * CONV_LOW_DCAP * CONV_LOW_DCAP + CONV_LOW_BMAX * (d - CONV_LOW_DCAP));
      return Math.exp(CONV_LOW_I0 - dI);
    }
    const H = CONV_CURVE_HALF;
    const I = CONV_CURVE_B * dx + CONV_CURVE_G * (dx <= H ? dx * dx : (2 * H * dx - H * H));
    return Math.exp(I);
  }
  /** 스공 → 환산 (곡선 + 직업계수). 수동 계산기 화면이 같은 식을 쓰도록 내보내요. */
  function convOf(sa, coef) {
    return CONV_A * convScaleAt(sa) * (coef == null ? 1 : U.num(coef));
  }
  /* ══ v167 (2026-12-21) — 히어로 환산 보정 전면 교체 ═════════════════════════════════
   *  종전 v147/v154 의 `heroConvCal` 은 뢰잔 1캐릭 실측(43,165 · 34,913)에만 맞춘
   *  구간선형 앵커였어요(dx < -1.6 구간만 0.83~0.94 할인 · 나머지는 1.0).
   *  그래서 뢰잔 밖의 히어로는 챌섭 실측과 −17.5%~+17.6% 로 벌어졌어요.
   *
   *  v167 은 maplescouter.com/ko/info(실시간 · /ko/result preset=00000) 실측으로
   *  챌린저스 히어로 10캐릭(뢰잔 · 타락파워독스 · 마스터 · 직진 · 냥아치또리 · 키티키링 ·
   *  히이보라 · 시츄 · 디어마이팡이 · 쫑몹)을 1:1 대조해 전 구간 공통 보정식으로 다시 맞췄어요.
   *  직업 계수·스공 곡선은 그대로 두고(다른 직업 무영향) 히어로에만 아래 배율을 곱해요:
   *      exp(b0 + pf·ln(pf) + dm·ln(보총뎀/600) + de·ln(방무계수380/0.94))
   *  · pf    = 프리셋 배율(자동=보스 세팅). 종전 엔진은 pf^0.4763 만 반영해 프리셋 전환을
   *            과소평가 → 지수를 보정했어요.
   *  · 보총뎀 = 100 + 데미지 + 보스 몬스터 데미지(%). 곡선 입력인 스탯공격력에는 보스뎀이
   *            빠져 있어서, 보총뎀이 높은 캐릭을 저평가하던 부분을 로그항으로 반영.
   *  · 방무계수380 = max(0, 1 − 3.8·(1 − 방무)). 종전 모델에는 방무가 아예 없었어요.
   *  실측 10캐릭 잔차(보정 후): 일반380 rms 1.14% · 최대 ±1.95% , 헥사380 rms 0.93%.
   *  (뢰잔 380 일반 +0.57% · 헥사 −0.67%)
   *
   *  보스300 은 고정배율 대신 방무에서 계산해요:
   *     비 = (방무계수300 ÷ 방무계수380)^β ,  β = 25.545·IED − 24.381 (일반) / 25.893·IED − 24.761 (헥사)
   *  실측 10캐릭 보스300/380 비율 오차 ≤0.13%. (IED 는 0~1 소수)
   *  헥사 배율: 미개방 코어(m = 12 − 코어 수)마다 손실 0.010 추가(HERO_FIT.extraMiss). */
  /* v200 — dope 기본값에 vip(보공 20·공/마 50)가 들어가면서 옛 경로 히어로가 10캐릭 실측 대비 +1.79% 치우쳤어요.
   *  그만큼 b0 를 −0.016 내려 12-21 10캐릭 실측 적합(380g RMS 1.18% · 380h 0.89% · 전원 ±2%)을 유지해요. */
  const HERO_FIT = { b0: -0.16172705, pf: 0.75328905, dm: -0.09039977, de: 1.92354121, extraMiss: 0.010,
    b300g: [25.545, 24.4264], b300h: [25.893, 24.7477] };   /* v228 — 12-29 3앵커로 b300 상수 재적합 */
  /* v195 — RECON(자동 보스 프리셋 직접 재구성) 경로 전용 히어로 보정.
   *  종전 HERO_FIT 은 「장착 프리셋 깥스탯 × presetFactor」 기준으로 피트돼 pf 항이 들어 있었어요.
   *  RECON 은 pf=1 이므로 pf 항을 빼고 뢰잔 Lv.278 실측(43,818 · 35,498)에 맞춘 b0 만 따로 둡니다.
   *  d.recon 이 없는 옛 페이로드 경로는 HERO_FIT 그대로(기존 값 불변). */
  /* v230 — 히어로 RECON 피트에 「챌린저스 월드」 항(chall) 추가.
   *  비히어로 NONHERO_FIT_R 에는 월드 항(chall)이 있는데 히어로 경로에만 없어서,
   *  챌섭 앵커 뢰잔(챌린저스·Lv.282)에 맞춘 피트가 일반 월드 히어로 최리여(스카니아·Lv.296)에서 −13.7% 어긋났어요.
   *  뢰잔 카드는 챌린저스 스킬·버닝 BEYOND MAX 스탯(방무 +90%p 등)이 들어가 heroFit 의 de(0.6) 항으로 환산이 +16% 커지는데,
   *  일반 월드 히어로에는 그 스탯이 없어 같은 피트가 그대로는 맞지 않아요(둘 다 12-29 실측).
   *  → 히어로 피트에도 월드 항을 두고 12-29 실측 2표본(뢰잔 53,241 · 최리여 113,969)으로 chall·bc 를 재적합.
   *     c = ln(0.99998/1.15896) = −0.147546 · 1.16220 × 1.15896 → 1.346945 */
  /* v233 — 564표본 재적합: 크리티컬 데미지(lcd) · 주스탯(lstat) · 공격력(latk) 항 추가(히어로 12표본 + 앵커 최리여·뢰잔 고정).
   *  환산 공통식에 크뎀 축이 빠져 있던 구조 오류를 히어로 경로에도 반영. b0·dm·de·chall 도 같은 식으로 재적합. */
  const HERO_FIT_RECON = { b0: -0.864096, dm: -0.076751, de: 0.133764, chall: -0.022470, lcd: 0.577140, lstat: 0.340376, latk: -0.287960 };   /* v236 — 노블레스 이중 계상 제거 뒤 히어로 12표본 + 앵커 재적합 */
  /* v211 — HERO_FIT_RECON 을 RECON 경로 전용 (b0 · dm · de) 3계수로 확장.
   *  뢰잔 maplescouter 3스냅샷(12-24 05:38 Lv.280 50,407 · 12-25 01:41 Lv.280 51,061 · 12-25 10:22 Lv.282 51,228)을
   *  로그최소제곱: 방무 탄력도 de 1.9235 → 0.60 (사이트 「세부 스펙 효율」의 방무 탄력도 0.5~0.6 과 일치 —
   *  v210 은 방무 98.2247→98.1487(−0.076%p)에 −0.60% 가 붙어 10:22 실측이 −0.86% 어긋났어요).
   *  dm −0.0904 → −0.0944 (유지 수준) · b0 −0.216125 → −0.22221.
   *  잔차: 05:38 −0.45% · 01:41 +0.45% · 10:22 0.00%. HERO_FIT(스탯창 경로)는 그대로 둬요. */
  function heroDefFactor(ignore, pdr) {
    const ied = Math.max(0, Math.min(0.9999, U.num(ignore) / 100));
    return Math.max(1e-4, 1 - pdr * (1 - ied));
  }
  function heroFitFactor(cls, pf, dmPct, ignore, isRecon, cdVal, mainVal, subVal, atkVal) {
    if (String(cls || '').trim() !== '히어로') return 1;
    const d380 = heroDefFactor(ignore, 3.8);
    const dmv = Math.max(0.05, U.num(dmPct) / 600);
    const pfv = Math.max(1e-6, U.num(pf));
    if (isRecon) {
      const _cy = String((state.data && state.data.basic && state.data.basic.world_name) || '').indexOf('챌린저스') >= 0 ? 1 : 0;
      const _lcd = Math.log(1 + U.num(cdVal) / 100);
      const _lstat = Math.log(Math.max(1, (4 * U.num(mainVal) + U.num(subVal)) / 100));
      const _latk = Math.log(Math.max(1, U.num(atkVal) || 1));
      return Math.exp(HERO_FIT_RECON.b0 + HERO_FIT_RECON.dm * Math.log(dmv) + HERO_FIT_RECON.de * Math.log(d380 / 0.94) + (HERO_FIT_RECON.chall || 0) * _cy
        + (HERO_FIT_RECON.lcd || 0) * _lcd + (HERO_FIT_RECON.lstat || 0) * _lstat + (HERO_FIT_RECON.latk || 0) * _latk);
    }
    return Math.exp(HERO_FIT.b0 + HERO_FIT.pf * Math.log(pfv) + HERO_FIT.dm * Math.log(dmv)
      + HERO_FIT.de * Math.log(d380 / 0.94));
  }
  function heroBoss300Mult(ignore, hexa) {
    const ied = Math.max(0, Math.min(0.9999, U.num(ignore) / 100));
    const d380 = heroDefFactor(ignore, 3.8), d300 = heroDefFactor(ignore, 3.0);
    const c = hexa ? HERO_FIT.b300h : HERO_FIT.b300g;
    const beta = Math.max(0.35, Math.min(1.15, c[0] * ied - c[1]));
    return Math.exp(beta * Math.log(d300 / d380));
  }

  /* ══ v169 (2026-12-21) — 비히어로 46직업 통합 환산 보정 (149표본 실측) ═══════════════
   *  v168까지 비히어로는 CLASS_COEF 하나로만 보정돼 직업·스펙 편차가 컸어요(149표본 rms 13.87%).
   *  maplescouter 실측 149표본(48직업 · 히어로·레테 제외)으로 8특성 회귀를 적합:
   *      배율 = exp(0.3397·ln(방무380/0.94) − 0.2021·dxC + 0.0224·dxC² − 0.1628·챌린저스
   *               − 0.2444·저코어 + (−0.3352)·ln(1+최종뎀/100) + 0.2579·ln(최공/1만))
   *  · 방무380 = max(1e-4, 1 − 3.8·(1 − IED/100))
   *  · dxC = ln(스공곡선 입력/1e6) − 5.4
   *  · 저코어 = max(0, 100 − 코어 레벨 합)/100
   *  · 최공 = max(포스 공격력, 마력) — 마법사는 마력이 실제 공격력
   *  사이트 환산에는 도핑(보공 +50·크뎀 +30·공격력 +20)이 빠져 있어서, 앱이 도핑을 켠 상태로
   *  계산하는 몫(도핑 항만 뺀 비율)도 되돌려요(dopeComp). 히어로·레테는 종전 경로 그대로예요. */
  const NONHERO_FIT = { def: 0.3397, dx: -0.2021, dx2: 0.0224, chall: -0.1628, lowcore: -0.2444, fd: -0.3352, atk: 0.2579 };
  /* v180 — 저스펙(dx < -1.6) dx² 외삽 40% 축소 + 41표본 재적합 보정(conv rms 5.06% · hexa rms 6.61%) */
  const NONHERO_LOW = { alpha: 0.6, d1: -0.0870, d2: 0.1564 };
  /* v264 — 레테 RECON 편입: v169/v180 때 표본이 없어 NONHERO_SKIP('레테')·spec() 의 cls !== '레테' 로 옛 스탯창 경로에 남겨 둔 예외 2곳을 제거했어요.
   *  · 12-29 레테 12표본(헥환 2만~13만) + 알빠님 앵커(Lv.296 · 132,797) + 이상민초 실측(환산 50,268 · 헥사 41,856) = 14점으로
   *    레테 직업 계수 3개만 재적합했어요(다른 46직업 계수·전역 보정식·HEXA_LOSS 불변).
   *  · CLASS_COEF_RECON['레테'] 0.988679 → 0.676599(γ평균) · HEXA_CLS_K_RECON['레테'] 0.870 → 0.958141(최소제곱) · CP_CLS_K['레테'] 1.0 → 1.058654(γ평균).
   *  · 잔차(14점): 템환 평균 5.0% · 중앙 3.9% · rms 6.3% — 564표본 전 직업(평균 7.2% · 중앙 3.8%)과 같은 수준. */
  const NONHERO_SKIP = { '히어로': 1 };
  /* v180 — 제논 저스펙(dx < -1.6) 보정 기울기: 끄므늑 maplescouter 실측(환산 34,682) · dx -1.9933 */
  const XENON_LOW_FIT = 0.315607;
  function nonHeroFitMult(cls, saCurve, ignore, fd, coreSum, world, effAtk) {
    const key = String(cls || '').trim();
    if (NONHERO_SKIP[key]) return 1;
    const ied = Math.max(0, Math.min(0.9999, U.num(ignore) / 100));
    const d380 = Math.max(1e-4, 1 - 3.8 * (1 - ied));
    const dx = Math.log(Math.max(1e-9, U.num(saCurve) / 1e6)) - CONV_CURVE_X0;
    const lowcore = Math.max(0, 100 - U.num(coreSum)) / 100;
    const chall = String(world || '').indexOf('챌린저스') >= 0 ? 1 : 0;
    let expo = NONHERO_FIT.def * Math.log(d380 / 0.94)
      + NONHERO_FIT.dx * dx + NONHERO_FIT.dx2 * dx * dx
      + NONHERO_FIT.chall * chall
      + NONHERO_FIT.lowcore * lowcore
      + NONHERO_FIT.fd * Math.log(1 + U.num(fd) / 100)
      + NONHERO_FIT.atk * Math.log(Math.max(1, U.num(effAtk)) / 10000);
    /* v180 — 저스펙(dx < -1.6): dx² 항의 외삽을 40% 줄이고(dxq2) 149표본 중 저스펙 41표본으로 다시 맞춘 1·2차 보정 */
    if (dx < -1.6) {
      const dd = -1.6 - dx;
      const dxq2 = 2.56 + NONHERO_LOW.alpha * (dx * dx - 2.56);
      expo += NONHERO_FIT.dx2 * (dxq2 - dx * dx) + NONHERO_LOW.d1 * dd + NONHERO_LOW.d2 * dd * dd;
    }
    /* v180 — 제논 저스펙(dx < -1.6): CLASS_COEF 표본 4명이 모두 dx >= -1.09 라 저스펙 외삽이 과대
     *  (끄므늑 dx -1.9933 · maplescouter 환산 34,682 실측). -1.6 에서 연속으로 완만하게 깎아요. */
    if (key === '제논' && dx < -1.6) expo += XENON_LOW_FIT * (dx + 1.6);
    return Math.exp(Math.max(-1.5, Math.min(0.6, expo)));
  }
  /* 비히어로 보스300/380 배율 — 서버(챌린저스 여부)와 방무계수 비 dd 로 결정 (실측 149표본) */
  function nonHeroBoss300Mult(ignore, hexa, isChall) {
    const ied = Math.max(0, Math.min(0.9999, U.num(ignore) / 100));
    const d380 = Math.max(1e-4, 1 - 3.8 * (1 - ied));
    const d300 = Math.max(1e-4, 1 - 3.0 * (1 - ied));
    const lndd = Math.log(d300 / d380);
    if (isChall) return Math.exp((hexa ? 0.00575 : 0.00676) + (hexa ? 0.24076 : 0.16238) * lndd);
    return Math.exp((hexa ? -0.00380 : -0.00383) + (hexa ? -0.00964 : -0.00655) * lndd);
  }
  /* ══ v180+ (2026-12-21, work_recon_all/fit_final.py) — RECON 전직업 재적합 ══
   *  RECON(순수 스탯 재구성) 경로 입력 기준 149표본(아침 감사 상태 정렬) + 끄므늑 + 걔보우 = 151표본·46직업.
   *  nhFit 특징에 데미지·보스뎀(로그)과 시드링 배율(로그)을 추가하고 저스펙 제논(끄므늑) 항을 넣었어요.
   *  일반환산 잔차 rms 4.6% · 최대 ±11.7% (직업별 배율은 CLASS_COEF_RECON 으로 분리 — 스탯창 경로의
   *  기존 CLASS_COEF·NONHERO_FIT·NONHERO_LOW 보정은 그대로 둬요). */
  const NONHERO_FIT_R = { def: -0.06057, dx: -0.12835, dx2: 0.03678, chall: -0.30861, lowcore: -0.22205, fd: -0.13557, atk: 0.11015, dmg: -0.42439, boss: 0.20248, ring: 6.00789, xenlow: 0.27370 };
  /* ══ v211 (2026-12-25) — 전직업 공통 재적합 ═══════════════════════════════════════
   *  v204 에서 dopeComp 를 1.0(전직업 도핑 포함)으로 통일한 뒤 비히어로 CLASS_COEF_RECON 을 다시 맞추지 않아
   *  전직업이 옛 기준(도핑 제외로 적합된 152표본 · 12-17~19 실측)보다 +10~16% 커져 있었어요.
   *  → v204+ 구조(dopeComp=1.0 · cash 환산만 · champion 전부 · RECON_FIT.hexa=conv) 그대로 두고
   *     152표본(dataset_v179.json 149 + 앵커 3 = 151 비히어로) 회귀 잔차의 기하평균으로 모든 비히어로
   *     계수를 다시 적합했어요(152표본 rms 14.76% → 4.97%).
   *  · 최신 maplescouter 실측이 있는 3직업은 그 실측으로 보정(같은 재적합 절차 · 직업별 예외 아님):
   *      렌 0.95917 (다꺼 100,032) · 카데나 0.98844 (버중땐 74,823) · 아델 0.94877 (151,498).
   *  · 히어로는 HERO_FIT_RECON(3스냅샷 재적합) · 헥사 K 는 HEXA_CLS_K_RECON 의 렌·카데나 재보정.
   *  · 스탯창 경로(CLASS_COEF · NONHERO_FIT · HEXA_CLS_K)와 RECON_FIT 상수는 그대로예요. */
/* v228 — CP(전투력) 직업 보정표: 공식 CP 식에 남는 스킬 제공량 분리 오차를 12-29 3앵커(뢰잔·다꺼·끄므늑)로 재적합.
   제논은 v228 공식(주스탯=(STR+DEX+LUK)/3 · 환산 카드)만으로 0.011% 일치해 1.0 이에요. */
const CP_CLS_K = { '나이트로드': 1.087371, '나이트워커': 1.205335, '다크나이트': 0.986401, '데몬슬레이어': 0.981624, '데몬어벤져': 0.713171, '듀얼블레이드': 1.056056, '듀얼블레이더': 1.056056, '라라': 1.028484, '레테': 1.058654,   /* v264 — RECON CP 편입 재적합 */ '렌': 0.994209, '루미너스': 0.924154, '메르세데스': 1.020250, '메카닉': 1.058873, '미하일': 0.943884, '바이퍼': 1.019928, '배틀메이지': 0.980466, '보우마스터': 1.108492, '블래스터': 1.013757, '비숍': 0.972164, '섀도어': 1.087916, '소울마스터': 1.003639, '스트라이커': 1.012004, '신궁': 1.003732, '아델': 0.967781, '아란': 1.048854, '아크': 1.033915, '아크메이지(불,독)': 0.973781, '아크메이지(썬,콜)': 1.063233, '에반': 0.993416, '엔젤릭버스터': 1.132657, '와일드헌터': 1.035570, '윈드브레이커': 1.012681, '은월': 1.034793, '일리움': 0.953368, '제논': 1.000100, '제로': 0.998204, '카데나': 1.015470, '카이저': 1.063051, '카인': 0.970334, '칼리': 1.002645, '캐논마스터': 1.018505, '캡틴': 1.042767, '키네시스': 1.016287, '팔라딘': 0.955268, '패스파인더': 1.090633, '팬텀': 0.991014, '플레임위자드': 0.963918, '호영': 1.075662, '히어로': 1.013944 };
const CLASS_COEF_RECON = {
    '나이트로드': 0.711671,
    '나이트워커': 0.694181,
    '다크나이트': 0.667445,
    '데몬슬레이어': 0.766161,
    '데몬어벤져': 0.744909,
    '듀얼블레이드': 0.728480,
    '듀얼블레이더': 0.741490,
    '라라': 0.676853,
    '레테': 0.676599,   /* v264 — RECON 편입 재적합(12-29 12표본 + 알빠님 + 이상민초 14점 γ평균 · 종전 0.988679 는 옛 스탯창 경로 값) */
    '렌': 0.796765,
    '루미너스': 0.755316,
    '메르세데스': 0.761112,
    '메카닉': 0.782684,
    '미하일': 0.718544,
    '바이퍼': 0.710528,
    '배틀메이지': 0.657637,
    '보우마스터': 0.705340,
    '블래스터': 0.658141,
    '비숍': 0.639326,
    '섀도어': 0.663331,
    '소울마스터': 0.728085,
    '스트라이커': 0.673058,
    '신궁': 0.750320,
    '아델': 0.768980,
    '아란': 0.743550,
    '아크': 0.737371,
    '아크메이지(불,독)': 0.659112,
    '아크메이지(썬,콜)': 0.649211,
    '에반': 0.698033,
    '엔젤릭버스터': 0.752255,
    '와일드헌터': 0.705643,
    '윈드브레이커': 0.734173,
    '은월': 0.680455,
    '일리움': 0.678674,
    '제논': 0.697720,
    '제로': 0.745946,
    '카데나': 0.678847,
    '카이저': 0.766909,
    '카인': 0.709400,
    '칼리': 0.706706,
    '캐논마스터': 0.718244,
    '캡틴': 0.682812,
    '키네시스': 0.638710,
    '팔라딘': 0.750385,
    '패스파인더': 0.796273,
    '팬텀': 0.732569,
    '플레임위자드': 0.673196,
    '호영': 0.735440,
    '히어로': 1.346945,
  };

  function nonHeroFitMultR(cls, saCurve, ignore, fd, coreSum, world, effAtk, dmg, boss, ringMult) {
    const key = String(cls || '').trim();
    if (NONHERO_SKIP[key]) return 1;
    const ied = Math.max(0, Math.min(0.9999, U.num(ignore) / 100));
    const d380 = Math.max(1e-4, 1 - 3.8 * (1 - ied));
    const dx = Math.log(Math.max(1e-9, U.num(saCurve) / 1e6)) - CONV_CURVE_X0;
    const lowcore = Math.max(0, 100 - U.num(coreSum)) / 100;
    const chall = String(world || '').indexOf('챌린저스') >= 0 ? 1 : 0;
    const expo = NONHERO_FIT_R.def * Math.log(d380 / 0.94)
      + NONHERO_FIT_R.dx * dx + NONHERO_FIT_R.dx2 * dx * dx
      + NONHERO_FIT_R.chall * chall
      + NONHERO_FIT_R.lowcore * lowcore
      + NONHERO_FIT_R.fd * Math.log(1 + U.num(fd) / 100)
      + NONHERO_FIT_R.atk * Math.log(Math.max(1, U.num(effAtk)) / 10000)
      + NONHERO_FIT_R.dmg * Math.log(1 + U.num(dmg) / 100)
      + NONHERO_FIT_R.boss * Math.log(1 + U.num(boss) / 100)
      + NONHERO_FIT_R.ring * Math.log(Math.max(0.9, U.num(ringMult) || 1))
      + NONHERO_FIT_R.xenlow * ((key === '제논' && dx < -1.6) ? (dx + 1.6) : 0);
    return Math.exp(Math.max(-2.0, Math.min(1.5, expo)));
  }
  /* RECON 경로 보스300/380 배율 — 서버·헥사 4갈래, ln(d300/d380) 1차 */
  function nonHeroBoss300MultR(ignore, hexa, isChall) {
    const ied = Math.max(0, Math.min(0.9999, U.num(ignore) / 100));
    const d380 = Math.max(1e-4, 1 - 3.8 * (1 - ied));
    const d300 = Math.max(1e-4, 1 - 3.0 * (1 - ied));
    const lndd = Math.log(d300 / d380);
    if (isChall) return Math.exp((hexa ? 0.00699 : 0.00673) + (hexa ? 0.12888 : 0.10345) * lndd);
    return Math.exp((hexa ? -0.005358 : -0.00501) + (hexa ? -0.00379 : -0.00395) * lndd);   /* v228 — 일반 월드 헥사300 상수 재적합(다꺼 93,939) */
  }
  //  렌 보정(2026-12-15 12차 실측): 다꺼 보스 프리셋(스탯창 최대 스탯공격력 120,970,132)에서
  //  사이트 /ko/info = 환산 96,809 · 헥사환산 90,289 인데 이 앱은 83,271 · 77,597 로 16% 낮았어요.
  //  └ 스탯공격력 곡선·도핑·프리셋 모형은 아란/아델/보우마스터 3캐릭에서 사이트와 1% 이내로 맞으므로
  //    렌 계수만 사이트 실측값에 맞춰 1.0 → 1.16257 로 잡는다(렌은 그동안 대조 기준이 없던 값).
  let CLASS_COEF = {
    '렌': 1.16258, '보우마스터': 1.13, '아란': 1.10, '아델': 1.06, '칼리': 0.92, '히어로': 1.1622, '데몬슬레이어': 0.841, '윈드브레이커': 0.838,
    '섀도어': 0.823, '팔라딘': 0.821, '메르세데스': 0.765, '캐논마스터': 0.721, '제논': 0.716,
    '호영': 0.623, '팬텀': 0.588, '비숍': 0.579, '나이트워커': 0.568,
    '아크메이지(불,독)': 0.483
  };
  const CLASS_COEF_DEFAULT = 0.72;
  /* 40차(2026-12-16): 최종데미지 정규화 — 직업별 「기준 최종뎀」.
   *  사이트 환산 축은 결과 화면 '세부 스펙 환산' 이 보여 주듯 스탯·공마·보댐·크댐·방무 5종이고
   *  최종데미지는 축에 없어요. 그런데 우리 입력인 `최대 스탯공격력` 에는 (1+최종뎀) 이 곱해져 있어
   *  (스공 = (4·주스탯+부스탯)/100 × 공격력 × (1+데미지%) × (1+최종뎀%) × 1.44 — 히어로 2캐릭 검산),
   *  최종뎀이 큰 캐릭일수록 환산이 부풀었어요. 그래서 곡선에 넣는 스공만 기준 최종뎀(51.25%)으로 되돌려요.
   *  · 표에 없는 직업은 종전과 똑같이 원래 스공을 쓴다(다른 직업 계수는 이 보정 없이 적합돼 있어요).
   *  · 히어로 실측 근거: 최종뎀 51%대 8캐릭과 232~269% 5캐릭의 사이트 값이 스공 2배 차이에도 같다
   *    (레몬 스공 4억9,314만 → 환산 133,716 / 오선 스공 2억3,158만 → 139,349). 보정 없이는
   *    같은 직업 안에서 −24%~+23% 가 갈렸고, 보정 후 잔차 rms 8.7%·중앙 +0.3% (work_hero/verify.py). */
  const CLASS_FD_REF = { '히어로': 0.5125 };
  /* 26차-6 병렬 산출물(class_coef_extra.js) 병합 — 사이트 /ko/info 실측 26직업의 권장 계수.
   *  측정식: coef = 기존 coef × (사이트 아이템환산 ÷ 이 앱 최적 프리셋 환산).
   *  기존 값이 표본 범위 안이면 그 값(렌·아란·보우마스터·칼리), 벗어나면 표본 중앙값으로 교체(비숍 0.579→0.8092 등).
   *  ⚠ 표본 1명·프리셋 모형 오차가 남는다(미사용 표본 `날개` 보마에서 +28.8% 빗나감) — 점 추정값이어요. */
  if (typeof window !== 'undefined' && window.CLASS_COEF_EXTRA) {
    Object.keys(window.CLASS_COEF_EXTRA).forEach(k => { CLASS_COEF[k] = window.CLASS_COEF_EXTRA[k]; });
  }

  /**
   * 직업별 주스탯·부스탯 — 환산은 주스탯 기준으로 계산해요.
   *  검증(2026-12-15 maplescouter 주간 보정산 실측): 다꺼(렌) 91,272 · 개마하(아란) 57,352 ·
   *  아델써(아델) 52,592 · 걔보우(보마) 48,891 헥사환산과 대조해 아란 0.99 · 아델 0.96 · 보우마스터 1.00 으로 맞췄어요.
   */
  const CLASS_STAT = {
    '히어로': ['STR', 'DEX'], '팔라딘': ['STR', 'DEX'], '다크나이트': ['STR', 'DEX'], '아란': ['STR', 'DEX'],
    '데몬슬레이어': ['STR', 'DEX'], '데몬어벤져': ['HP', 'STR'], '블래스터': ['STR', 'DEX'], '미하일': ['STR', 'DEX'],
    '소울마스터': ['STR', 'DEX'], '제로': ['STR', 'DEX'], '카이저': ['STR', 'DEX'], '아델': ['STR', 'DEX'],
    '보우마스터': ['DEX', 'STR'], '신궁': ['DEX', 'STR'], '윈드브레이커': ['DEX', 'STR'], '메르세데스': ['DEX', 'STR'],
    '패스파인더': ['DEX', 'STR'], '와일드헌터': ['DEX', 'STR'], '카인': ['DEX', 'STR'],
    '아크메이지(불,독)': ['INT', 'LUK'], '아크메이지(썬,콜)': ['INT', 'LUK'], '비숍': ['INT', 'LUK'],
    '플레임위자드': ['INT', 'LUK'], '에반': ['INT', 'LUK'], '루미너스': ['INT', 'LUK'], '일리움': ['INT', 'LUK'],
    '배틀메이지': ['INT', 'LUK'], '키네시스': ['INT', 'LUK'], '라라': ['INT', 'LUK'], '레테': ['INT', 'LUK'],
    '나이트로드': ['LUK', 'DEX'], '섀도어': ['LUK', 'DEX'], '나이트워커': ['LUK', 'DEX'],
    '듀얼블레이더': ['LUK', 'DEX'], '엔젤릭버스터': ['DEX', 'STR'],
    '팬텀': ['LUK', 'DEX'], '카데나': ['LUK', 'DEX'], '호영': ['LUK', 'DEX'], '칼리': ['LUK', 'DEX'],
    '제논': ['STR', 'DEX'], '캐논마스터': ['STR', 'DEX'], '캐논슈터': ['STR', 'DEX'], '스트라이커': ['STR', 'DEX'],
    '렌': ['STR', 'DEX'], '메커닉': ['STR', 'DEX'], '은월': ['STR', 'DEX'], '아크': ['STR', 'DEX']
  };

  /** 캐릭터의 주스탯 값 (직업 표에 없으면 가장 높은 스탯) */
  function mainStatPair(cls) {
    const key = String(cls || '').trim();
    if (key === '제논') {
      /* v169 — 제논은 스탯공격력 = 4·(STR+DEX+LUK)/100 (payload 실측 검증) */
      const total = (statVal('STR') || 0) + (statVal('DEX') || 0) + (statVal('LUK') || 0);
      return { mainName: 'STR+DEX+LUK', subName: '', main: total || 1, sub: 0 };
    }
    if (key === '데몬어벤져') {
      /* v176-RECON: 깡스탯 카드가 있으면 재구성한 「HP 환산 주스탯」을 그대로 쓴다 */
      const rcHP = state._clean && state._clean.map && state._clean.map['HP'];
      if (rcHP != null) {
        const hv = U.num(rcHP);
        if (hv > 0) return { mainName: 'HP', subName: 'STR', main: hv, sub: statVal('STR') || 1 };
      }
      /* v169 — API HP 가 500,000 상한으로 오면 스탯공격력에서 유효 HP 를 역산 */
      let hp = statVal('HP');
      const saRaw = statVal('최대 스탯공격력');
      if (hp >= 499999 && saRaw > 0) {
        const a0 = statVal('공격력') || 1;
        const d0 = statVal('데미지'), f0 = statVal('최종 데미지');
        const s0 = statVal('STR') || 1;
        const eff = saRaw / (a0 * 1.3 * (1 + d0 / 100) * (1 + f0 / 100));
        const est = (eff * 100 - s0) / 4;
        if (est > 1000 && est < hp * 100) hp = est;
      }
      return { mainName: 'HP', subName: 'STR', main: hp || 1, sub: statVal('STR') || 1 };
    }
    let m = CLASS_STAT[key];
    if (!m) {
      const cand = [['STR', statVal('STR')], ['DEX', statVal('DEX')], ['INT', statVal('INT')], ['LUK', statVal('LUK')]];
      cand.sort((a, b) => b[1] - a[1]);
      m = [cand[0][0], cand[1][0]];
    }
    const get = k => (k === 'HP' ? statVal('HP') : statVal(k));
    return { mainName: m[0], subName: m[1], main: get(m[0]) || 1, sub: get(m[1]) || 1 };
  }

  // 사냥컷: 지역별 원킬 요구 헥사환산 (아케인리버·그란디스)
  const HUNT_ZONES = [
    { region: '아케인리버', name: '소멸의 여로', lv: 200, force: 40, cut: 320 },
    { region: '아케인리버', name: '츄츄 아일랜드', lv: 210, force: 100, cut: 620 },
    { region: '아케인리버', name: '레헬른', lv: 220, force: 160, cut: 900 },
    { region: '아케인리버', name: '아르카나', lv: 225, force: 220, cut: 1250 },
    { region: '아케인리버', name: '모라스', lv: 230, force: 280, cut: 1700 },
    { region: '아케인리버', name: '에스페라', lv: 235, force: 340, cut: 2300 },
    { region: '아케인리버', name: '셀라스·문브릿지', lv: 240, force: 430, cut: 3200 },
    { region: '아케인리버', name: '미궁', lv: 245, force: 520, cut: 4300 },
    { region: '아케인리버', name: '리멘', lv: 250, force: 650, cut: 6000 },
    { region: '그란디스', name: '세르니움', lv: 260, force: 100, cut: 15000 },
    { region: '그란디스', name: '호텔 아르크스', lv: 265, force: 200, cut: 22000 },
    { region: '그란디스', name: '오디움', lv: 270, force: 300, cut: 30000 },
    { region: '그란디스', name: '도원경', lv: 275, force: 400, cut: 40000 },
    { region: '그란디스', name: '아르테리아', lv: 280, force: 480, cut: 52000 },
    { region: '그란디스', name: '카르시온', lv: 285, force: 580, cut: 64000 },
    { region: '그란디스', name: '탈라하트', lv: 290, force: 680, cut: 78000 },
    { region: '그란디스', name: '기어드락', lv: 295, force: 780, cut: 88000 },
    { region: '그란디스', name: '울티마 폴리스', lv: 304, force: 920, cut: 560000 }
  ];

  /* 사냥컷 몬스터 목록 — 사이트 /ko/huntresult 의 몬스터 표 48종을 그대로 옮겼다(2026-12-15 실측).
   *  사이트는 지역 탭 9종마다 이 몬스터들을 카드로 세우고 파운틴·새벽·황혼 처치 횟수를 보여줘요.
   *  level·force 는 사이트 카드 툴팁(몬스터 이름 · Lv · 어센틱 포스)과 사이트 스크립트 표에서 확인.
   *  주의: 같은 지역이라도 몬스터 수가 5~7개로 다르다(울티마 폴리스 5 · 탈라하트 6 · 세르니움 7). */
  const HUNT_MOBS = [
    { region: '울티마 폴리스', name: '환영의 파수꾼/수호자', lv: 304, force: 920 },
    { region: '울티마 폴리스', name: '저주의 원념/특무대 지휘관', lv: 303, force: 900 },
    { region: '울티마 폴리스', name: '완성형 스펙터', lv: 302, force: 880 },
    { region: '울티마 폴리스', name: '사막의 추격자', lv: 301, force: 880 },
    { region: '울티마 폴리스', name: '하이레프 정예 기사/마법사', lv: 300, force: 850 },
    { region: '기어드락', name: '크로노스의 잔재/원념', lv: 299, force: 810 },
    { region: '기어드락', name: '강화형 병기 로봇', lv: 298, force: 770 },
    { region: '기어드락', name: '일반형 병기 로봇', lv: 297, force: 770 },
    { region: '기어드락', name: '공격형 경비 로봇', lv: 296, force: 740 },
    { region: '기어드락', name: '순찰형 경비 로봇', lv: 295, force: 740 },
    { region: '탈라하트', name: '밤의 인도자/환영의 인도자', lv: 294, force: 700 },
    { region: '탈라하트', name: '영원의 집행자', lv: 293, force: 660 },
    { region: '탈라하트', name: '폭풍의 심판자', lv: 292, force: 660 },
    { region: '탈라하트', name: '영혼 도살자', lv: 291, force: 660 },
    { region: '탈라하트', name: '침묵을 삼키는 사념', lv: 291, force: 630 },
    { region: '탈라하트', name: '재를 먹는 사념', lv: 290, force: 630 },
    { region: '카르시온', name: '근원에 다다른 기사/근원에 다가간 사제', lv: 289, force: 500 },
    { region: '카르시온', name: '심연의 사냥꾼/어둠이 스며든 흑표', lv: 288, force: 460 },
    { region: '카르시온', name: '절망의 사냥꾼', lv: 287, force: 460 },
    { region: '카르시온', name: '심연의 파수꾼/어둠이 파고든 괴조', lv: 286, force: 430 },
    { region: '카르시온', name: '절망의 파수꾼', lv: 285, force: 430 },
    { region: '아르테리아', name: '얼어붙은 레프 보병/법사', lv: 284, force: 400 },
    { region: '아르테리아', name: '하이레프 장검병', lv: 283, force: 360 },
    { region: '아르테리아', name: '하이레프 기갑병', lv: 282, force: 360 },
    { region: '아르테리아', name: '하이레프 법사', lv: 281, force: 330 },
    { region: '아르테리아', name: '하이레프 보병', lv: 280, force: 330 },
    { region: '도원경', name: '묵날개 올빼미', lv: 279, force: 300 },
    { region: '도원경', name: '참혹한 겨울의 연구자', lv: 278, force: 300 },
    { region: '도원경', name: '먹자국 담비/색 잃은 가을의 연구자', lv: 277, force: 280 },
    { region: '도원경', name: '묵그림자 두루미/빛 없는 여름의 연구자', lv: 276, force: 260 },
    { region: '도원경', name: '먹그늘 나비/시든 봄의 연구자', lv: 275, force: 230 },
    { region: '오디움', name: '실패한 피험체', lv: 274, force: 200 },
    { region: '오디움', name: '무너지는 실험체', lv: 273, force: 200 },
    { region: '오디움', name: '경비병 마노/강옥', lv: 272, force: 180 },
    { region: '오디움', name: '앵글러 로봇 A형/B형/C형', lv: 271, force: 160 },
    { region: '오디움', name: '강화형 파수꾼 산호/감람/금강', lv: 270, force: 130 },
    { region: '아르크스', name: '주인잃은 왓치독', lv: 269, force: 100 },
    { region: '아르크스', name: '엄격한 역무원', lv: 268, force: 100 },
    { region: '아르크스', name: '고물수집가 폭실리언', lv: 267, force: 70 },
    { region: '아르크스', name: '탐색하는 폭실리언', lv: 266, force: 70 },
    { region: '아르크스', name: '모래칼날 약탈꾼/무쇠탄환 학살꾼', lv: 265, force: 70 },
    { region: '세르니움', name: '흑태양 폭탄병/법사', lv: 264, force: 50 },
    { region: '세르니움', name: '레프 암살자/기갑병', lv: 263, force: 50 },
    { region: '세르니움', name: '레프 보병/법사', lv: 262, force: 50 },
    { region: '세르니움', name: '떠도는/호기심 많은 학자 유령', lv: 261, force: 30 },
    { region: '세르니움', name: '화염 정령', lv: 261, force: 30 },
    { region: '세르니움', name: '괴물 갈매기', lv: 260, force: 30 },
    { region: '세르니움', name: '흑태양 보병/궁병', lv: 260, force: 30 }
  ];
  const HUNT_REGIONS = ['울티마 폴리스', '기어드락', '탈라하트', '카르시온', '아르테리아', '도원경', '오디움', '아르크스', '세르니움'];
  /** 사이트가 쓰는 몬스터 HP 공식 — 레벨 구간 계수까지 사이트 스크립트와 같다 */
  function hpOfMob(lv) {
    const L = U.num(lv);
    const k = L <= 264 ? 65 : L <= 269 ? 84.5 : L <= 270 ? 92.1 : L <= 272 ? 99.71
      : L <= 274 ? 109.85 : L <= 279 ? 142.8 : L <= 284 ? 185.64 : L <= 289 ? 241.33
        : L <= 294 ? 313.72 : L <= 299 ? 407.83 : 938;
    return 0.02 * Math.round(L * L / 50) * (20000 * L - 3070000) * k;
  }
  /* 한계수련 0~7단계 — 사이트 슬라이더의 두 축(최종 데미지%, 사냥 경험치%) */
  const HUNT_LIMITS = [
    { step: 0, fd: 100, exp: 0 }, { step: 1, fd: 55, exp: 50 }, { step: 2, fd: 40, exp: 70 }, { step: 3, fd: 30, exp: 90 },
    { step: 4, fd: 25, exp: 105 }, { step: 5, fd: 20, exp: 120 }, { step: 6, fd: 15, exp: 135 }, { step: 7, fd: 10, exp: 150 }
  ];

  // 하이퍼스탯: 레벨당 증가량과 최대 레벨, 포인트 소모
  const HYPER_STATS = [
    { key: 'str', label: 'STR', per: 15, max: 15, kind: 'stat' },
    { key: 'dex', label: 'DEX', per: 15, max: 15, kind: 'stat' },
    { key: 'criRate', label: '크확', per: 1, max: 15, kind: 'criRate' },
    { key: 'criDmg', label: '크뎀', per: 1, max: 15, kind: 'criDmg' },
    { key: 'ignore', label: '방무', per: 3, max: 15, kind: 'ignore' },
    { key: 'dmg', label: '데미지', per: 3, max: 15, kind: 'dmg' },
    { key: 'boss', label: '보공', per: 3, max: 15, kind: 'boss' },
    { key: 'atk', label: '공마', per: 3, max: 15, kind: 'atk' }
  ];
  const HYPER_POINT_PER_LV = 10;      // 하이퍼스탯 1레벨 = 10포인트
  const HYPER_MAX_LEVEL = 15;

  // 유니온 공격대 점령 효과: 1칸당 증가량 / 점령 상한(칸)
  //  상한은 게임 내 점령 한도에 맞춘다 — 주스탯 15칸 · 크확 20 · 크뎀 40 · 방무 40 · 보공 40 · 공마 20 · 벞지 20
  const UNION_STATS = [
    { key: 'str', label: 'STR', per: 5, cap: 15 },
    { key: 'dex', label: 'DEX', per: 5, cap: 15 },
    { key: 'criRate', label: '크확', per: 1, cap: 20 },
    { key: 'criDmg', label: '크뎀', per: 0.5, cap: 40 },
    { key: 'ignore', label: '방무', per: 1, cap: 40 },
    { key: 'boss', label: '보공', per: 1, cap: 40 },
    { key: 'atk', label: '공마', per: 1, cap: 20 },
    { key: 'buff', label: '벞지', per: 1, cap: 20 }
  ];

  // 링크 스킬: 레벨별 효과(주요 보스 링크)
  const LINK_SKILLS = [
    { name: '데몬스 퓨리', eff: '데미지 15% 증가', kind: 'dmg', val: 15, max: 3, score: 92 },
    { name: '와일드 레이지', eff: '데미지 10% 증가 / 상태이상 시 15%', kind: 'dmg', val: 10, max: 3, score: 88 },
    { name: '시프 커닝', eff: '크리티컬 확률 18% 증가', kind: 'criRate', val: 18, max: 3, score: 80 },
    { name: '소울 컨트랙트', eff: '소환수 데미지 100% (렌·소환직업 필수)', kind: 'etc', val: 0, max: 3, score: 70 },
    { name: '인텐션', eff: '보스 공격 시 데미지 20%', kind: 'boss', val: 20, max: 3, score: 95 },
    { name: '이네이트 기프트', eff: '데미지 3/5/7% 증가 (Lv.1/2/3)', kind: 'dmg', val: 5, max: 3, score: 99 },   // v262 — 공식 효과(넥슨 Open API: Lv.2 데미지 5% 증가)로 정정 · DK.LINK_OPT 계산엔 미사용
    { name: '엘프의 축복', eff: '보스 공격 시 데미지 12%', kind: 'boss', val: 12, max: 3, score: 78 },
    { name: '카이저 링크', eff: '최대 HP 15% 증가', kind: 'etc', val: 0, max: 3, score: 20 },
    { name: '비홀더스 임팩트', eff: '방어율 무시 15% 증가', kind: 'ignore', val: 15, max: 3, score: 66 },
    { name: '테리토리얼 슬래시', eff: '방어율 무시 15% 증가', kind: 'ignore', val: 15, max: 3, score: 66 },
    { name: '스위프트 스탭', eff: '이동속도 15 / 점프력 8', kind: 'etc', val: 0, max: 3, score: 10 },
    { name: '프리미엄 주문서', eff: '공격력 3 증가', kind: 'atk', val: 3, max: 3, score: 40 },
    { name: '릴랙스', eff: '상태이상 내성 10 증가', kind: 'etc', val: 0, max: 3, score: 12 }
  ];

  // 스타포스: 등업 확률·파괴 확률 (0→1성 = index 0)
  //  2026-03-19 강화 개편 본섭 확률표 (스타캐치 삭제 → 성공 확률 +5% 상시 적용, 파괴 확률 하향)
  //  출처: 메이플스토리 업데이트 1.2.401(2025-03-20)·1.2.413(2026-03-19), 나무위키 「메이플스토리/스타포스 강화」 2026-12-01 판,
  //       itemrice.com/tools/starforce 확률·비용표와 1:1 대조(2026-12-15)
  const SF_RATE = [
    // 성공, 파괴
    [0.9975, 0], [0.945, 0], [0.8925, 0], [0.8925, 0], [0.84, 0],
    [0.7875, 0], [0.735, 0], [0.6825, 0], [0.63, 0], [0.5775, 0],
    [0.525, 0], [0.4725, 0], [0.42, 0], [0.3675, 0], [0.315, 0],
    [0.315, 0.02055], [0.315, 0.02055], [0.1575, 0.0674], [0.1575, 0.0674], [0.1575, 0.08425],
    [0.315, 0.10275], [0.1575, 0.126375], [0.1575, 0.1685], [0.105, 0.179], [0.105, 0.179],
    [0.105, 0.179], [0.0735, 0.1853], [0.0525, 0.1895], [0.0315, 0.1937], [0.0105, 0.1979]
  ];
  // 강화 비용 제수(성별). 10~14성은 2025 개편값, 15성 이상은 그대로. 22성 이상은 200 고정.
  const SF_DIVISORS = { 10: 571, 11: 314, 12: 214, 13: 157, 14: 107, 15: 200, 16: 200, 17: 150, 18: 70, 19: 45, 20: 200, 21: 125 };

  /**
   * 스타포스 강화 1회 비용(메소) — 본섭 공식
   *   0~9성 : 1000 + L³ × (별+1) / 36
   *   10성~ : 1000 + L³ × (별+1)^2.7 / 제수
   *   계산 후 십의 자리에서 반올림(10메소 단위).
   *   대조(2026-12-15, itemrice 250제 표): 0→1 44만 · 12→13 7,431만 · 17→18 25,525만 · 21→22 52,657만 · 23→24 41,626만
   */
  function sfBaseCost(level, star) {
    const L = U.clamp(level, 100, 300);
    const L3 = Math.pow(L, 3);
    const v = star < 10
      ? 1000 + L3 * (star + 1) / 36
      : 1000 + L3 * Math.pow(star + 1, 2.7) / (SF_DIVISORS[star] || 200);
    return Math.round(v / 10) * 10;
  }
  // 스타포스 1성당 스탯·공격력 상승
  function sfGain(level, star) {
    let stat = 0, atk = 0;
    if (star < 5) stat = 2; else if (star < 15) stat = 3;
    else if (star < 22) stat = level >= 250 ? 15 : level >= 200 ? 13 : level >= 160 ? 11 : 9;
    if (star >= 15 && star <= 21) {
      const idx = star - 15, t = level >= 250 ? [13, 14, 15, 16, 17, 18, 20]
        : level >= 200 ? [11, 12, 13, 14, 15, 16, 18]
          : level >= 160 ? [9, 10, 11, 12, 13, 14, 16] : [8, 9, 10, 11, 12, 13, 15];
      atk = t[idx];
    } else if (star >= 22) {
      const idx = star - 22, t = level >= 250 ? [21, 22, 23, 24, 25, 26, 27, 28]
        : level >= 200 ? [19, 20, 21, 22, 23, 24, 25, 26]
          : level >= 160 ? [17, 18, 19, 20, 21, 22, 23, 24] : [16, 17, 18, 19, 20, 21, 22, 23];
      atk = t[idx] || t[t.length - 1];
    }
    return { stat, atk };
  }

  // 잠재능력 옵션 풀(레전드리·유니크) — 부위별 1줄 기대값 계산용
  const CUBE_POOL = {
    legendary: [
      { name: '보스 몬스터 데미지 +40%', key: 'boss', val: 40, w: 3 },
      { name: '보스 몬스터 데미지 +35%', key: 'boss', val: 35, w: 3 },
      { name: '보스 몬스터 데미지 +30%', key: 'boss', val: 30, w: 6 },
      { name: '공격력 +12%', key: 'atkPct', val: 12, w: 4 },
      { name: '공격력 +9%', key: 'atkPct', val: 9, w: 8 },
      { name: '데미지 +12%', key: 'dmg', val: 12, w: 4 },
      { name: '데미지 +9%', key: 'dmg', val: 9, w: 8 },
      { name: '방어율 무시 +40%', key: 'ignore', val: 40, w: 3 },
      { name: '방어율 무시 +35%', key: 'ignore', val: 35, w: 4 },
      { name: '올스탯 +9%', key: 'allPct', val: 9, w: 10 },
      { name: '올스탯 +7%', key: 'allPct', val: 7, w: 12 },
      { name: 'STR +12%', key: 'mainPct', val: 12, w: 4 },
      { name: 'STR +9%', key: 'mainPct', val: 9, w: 8 },
      { name: '크리티컬 데미지 +3%', key: 'criDmg', val: 3, w: 2 },
      { name: '재사용 대기시간 -2초', key: 'cd', val: 2, w: 3 },
      { name: '최대 HP +12%', key: 'hp', val: 12, w: 6 },
      { name: '메소 획득량 +20%', key: 'meso', val: 20, w: 5 },
      { name: '아이템 드롭률 +20%', key: 'drop', val: 20, w: 5 }
    ]
  };
  const CUBE_COST = { 레드: 12000000, 블랙: 38000000, 에디셔널: 57000000 };
  const CUBE_RATE_UP = { 레어: 0.06, 에픽: 0.018, 유니크: 0.008 }; // 큐브 1회당 등업 확률(레전드리 미만)

  // 어빌리티: 등급별 옵션 풀
  const ABILITY_POOL = {
    레전드리: [
      { name: '보스 몬스터 공격 시 데미지 20%', key: 'boss', val: 20, w: 6 },
      { name: '보스 몬스터 공격 시 데미지 15%', key: 'boss', val: 15, w: 9 },
      { name: '패시브 스킬 레벨 1 증가', key: 'passive', val: 1, w: 8 },
      { name: '크리티컬 확률 20%', key: 'criRate', val: 20, w: 6 },
      { name: '크리티컬 확률 15%', key: 'criRate', val: 15, w: 8 },
      { name: '상태 이상에 걸린 대상 공격 시 데미지 10%', key: 'dmgSt', val: 10, w: 12 },
      { name: '공격력 30 증가', key: 'atk', val: 30, w: 8 },
      { name: '공격력 21 증가', key: 'atk', val: 21, w: 10 },
      { name: '최대 HP 15% 증가', key: 'hp', val: 15, w: 10 },
      { name: '메소 획득량 20% 증가', key: 'meso', val: 20, w: 8 },
      { name: '아이템 드롭률 20% 증가', key: 'drop', val: 20, w: 8 },
      { name: '재사용 대기시간 감소 10%', key: 'cdr', val: 10, w: 6 }
    ],
    유니크: [
      { name: '보스 몬스터 공격 시 데미지 15%', key: 'boss', val: 15, w: 6 },
      { name: '보스 몬스터 공격 시 데미지 10%', key: 'boss', val: 10, w: 9 },
      { name: '패시브 스킬 레벨 1 증가', key: 'passive', val: 1, w: 6 },
      { name: '크리티컬 확률 15%', key: 'criRate', val: 15, w: 7 },
      { name: '크리티컬 확률 10%', key: 'criRate', val: 10, w: 9 },
      { name: '상태 이상에 걸린 대상 공격 시 데미지 8%', key: 'dmgSt', val: 8, w: 10 },
      { name: '공격력 21 증가', key: 'atk', val: 21, w: 8 },
      { name: '공격력 15 증가', key: 'atk', val: 15, w: 10 },
      { name: '최대 HP 12% 증가', key: 'hp', val: 12, w: 10 }
    ],
    에픽: [
      { name: '보스 몬스터 공격 시 데미지 10%', key: 'boss', val: 10, w: 6 },
      { name: '크리티컬 확률 10%', key: 'criRate', val: 10, w: 7 },
      { name: '공격력 15 증가', key: 'atk', val: 15, w: 8 },
      { name: '상태 이상에 걸린 대상 공격 시 데미지 6%', key: 'dmgSt', val: 6, w: 10 }
    ]
  };
  const ABILITY_GRADE_UP = { 레어: 0.15, 에픽: 0.10, 유니크: 0.05 };
  const ABILITY_COST = { fame: 20000, meso: 2000000 }; // 명성치 재설정 1회

  // 유니온 챔피언 휘장 (챔피언 레벨 1~5)
  const CHAMPION_BADGE = {
    1: { allStat: 20, atk: 10, hp: 1000, boss: 5, criDmg: 3, ignore: 3 },
    2: { allStat: 40, atk: 20, hp: 2000, boss: 10, criDmg: 6, ignore: 5 },
    3: { allStat: 60, atk: 30, hp: 3000, boss: 15, criDmg: 9, ignore: 7 },
    4: { allStat: 80, atk: 40, hp: 4000, boss: 20, criDmg: 12, ignore: 10 },
    5: { allStat: 100, atk: 50, hp: 5000, boss: 25, criDmg: 15, ignore: 13 }
  };

  // 무릉도장: 층별 요구 헥사환산(참고 컷)
  const DOJO = Array.from({ length: 30 }, (_, i) => {
    const floor = 60 + i + 1; // 61~90층
    return { floor, cut: Math.round(3000 * Math.pow(1.135, i)) };
  });

  // 일일·주간 컨텐츠 경험치 기본값 (% of 레벨업 요구 경험치)
  //  56차 (v137 P1) — 에픽 던전은 «주간» 컨텐츠다(공식: 캐릭터 1회 · 넥슨ID 당 주 2종).
  //   전에는 일일 목록에 1회(3.0%)와 주간 목록에 2회(3.0%)가 같이 있어 같은 던전을
  //   일일+주간으로 두 번 세었고, 일일 표에 «에픽 던전 1회»가 남아 매일 하는 것처럼 보였어요.
  //   → 주간 목록 한 줄(캐릭터 1회)로 합치고, 넥슨ID 2종은 note 로만 적어요.
  const CONTENT_EXP = {
    daily: [
      { key: 'hunt', name: '사냥', auto: true, pct: 0, note: '시간당' },
      { key: 'dailyQuest', name: '일일퀘스트', pct: 0.6, count: 1, note: '그란디스 6개' },
      { key: 'monsterPark', name: '몬스터파크', pct: 1.2, count: 2 },
      { key: 'extremePark', name: '익스트림 몬스터파크', pct: 2.2, count: 1 },
      { key: 'sauna', name: '사우나/리조트', pct: 0.5, count: 1, note: '12시간' },
      { key: 'consume', name: '소비아이템', pct: 0, count: 0 }
    ],
    weekly: [
      { key: 'weeklyQuest', name: '주간퀘스트', pct: 0.5, count: 1, note: '3종 합' },
      { key: 'mpe', name: '몬스터파크 익스트림(주간)', pct: 2.2, count: 7 },
      { key: 'epicDungeon', name: '에픽 던전', pct: 3.0, count: 1, note: '캐릭터 1회 · 넥슨ID 주 2종' }
    ]
  };
  const EXP_ITEM = [
    { name: '경험치 3배 쿠폰', pct: 3, min: 30 },
    { name: '경험치 2배 쿠폰', pct: 2, min: 15 },
    { name: '경험치 2배 쿠폰(짧)', pct: 2, min: 10 },
    { name: '초강력 경험치 쿠폰', pct: 10, min: 5 }
  ];
  const IMPULSE = [
    { name: '몬스터라이프', pct: 0.5, hours: 24 },
    { name: '이벤트 잠수맵', pct: 1.0, hours: 12 },
    { name: '익스트림 성장의 비약', pct: 2.0, hours: 1 }
  ];

  /* =========================================================
   * 2. 레벨 경험치 표 (환산주스탯 레벨 시뮬레이터 값으로 보정)
   *    근거: Lv.280 1.43% · Lv.285 0.60% · Lv.290 0.24% 실측 + 넥슨 API character_exp
   *    → 290 미만 1.242배/레벨, 290 이상 1.10배/레벨
   *    · 이 곡선은 200~259 구간에만 쓴다 — 260~300은 아래 2-1의 실측 표가 덮어쓴다(1.242 곡선은
   *      260~279에서 실제 필요 경험치보다 1.4~3.9배 낮았어요)
   * =======================================================*/
  const EXP_290 = 2.945e14;
  const EXP_TABLE = {};
  (function buildExp() {
    for (let lv = 200; lv <= 300; lv++) {
      if (lv === 290) EXP_TABLE[lv] = EXP_290;
      else if (lv < 290) EXP_TABLE[lv] = Math.round(EXP_290 / Math.pow(1.242, 290 - lv));
      else EXP_TABLE[lv] = Math.round(EXP_290 * Math.pow(1.10, lv - 290));
    }
  })();

  /* ---------------------------------------------------------
   * 2-1. Lv.260~300 레벨업 필요 경험치 — 2026-12-18 사용자 제공 표로 교체
   *   근거: 사용자가 보낸 «블루베리 농장 · 경험치 · 경험치 배율» 표(260~299).
   *         표의 «경험치 배율»은 그 레벨의 레벨업 필요 경험치 대비 %다.
   *         표값 ÷ 배율로 필요 경험치를 역산하면 260 = 1,731,920,000,000 에서
   *           ×1.01(261~264) · ×1.30(265) · ×1.01(266~269) · ×2.22(270) · ×1.01(271~274) ·
   *           ×2.02(275) · ×1.10(276~279) · ×2.02(280) · ×1.10(281~284) · ×2.02(285) ·
   *           ×1.10(286~289) · ×2.02(290) · ×1.10(291~294) · ×2.02(295) · ×1.10(296~299)
   *         로 떨어지고, 이 필요 경험치로 배율을 다시 계산하면 40레벨 전부 표와
   *         ±0.0005%p 안에서 일치한다(표 소수 셋째 자리 반올림 오차).
   *   · 300은 표 범위 밖이라 위 «5레벨마다 ×2.02» 주기를 그대로 적용한 외삽값이어요.
   *   · 기존 1.242 곡선(290 앵커)은 260에서 3.9배, 270에서 1.4배 낮아 260~279 배율을
   *     크게 틀리게 했다(블루베리 1회가 260에서 «270%»처럼 보임) → 260~300을 실측값으로 대체.
   *     290만 보면 1.242 곡선 2.945e14 vs 실측 2.9431e14 (0.07% 차이)로 거의 같아요.
   * -------------------------------------------------------*/
  (function fixExp260() {
    const STEP = { 265: 1.30, 270: 2.22, 275: 2.02, 280: 2.02, 285: 2.02, 290: 2.02, 295: 2.02, 300: 2.02 };
    let prev = 1731920000000;                 /* Lv.260 필요 경험치 — 표에서 역산한 값 */
    for (let lv = 260; lv <= 300; lv++) {
      if (lv > 260) prev = Math.round(prev * (STEP[lv] || (lv <= 274 ? 1.01 : 1.10)));
      EXP_TABLE[lv] = prev;
    }
  })();

  function expNeed(level) {
    const lv = U.clamp(Math.round(level), 200, 349);
    const sc = global.SCOUTER_CONTENT && global.SCOUTER_CONTENT.levelExp;
    if (sc && sc[lv]) return sc[lv];
    return EXP_TABLE[Math.min(lv, 300)] || 0;
  }

  /* ---------------------------------------------------------
   * 2-2. 블루베리 농장 — 30분 1회 경험치 (Lv.260~299)
   *   · 값은 사용자가 보낸 공식 표를 그대로 옮겼다(경험치 · 경험치 배율).
   *   · 285부터는 경험치가 284와 같은 2,576,257,358,400 으로 고정된다(입장은 350 미만까지).
   *   · 추가 경험치 효과·멀티킬은 적용되지 않는다(챌린저스 비기너 1.5배 포함).
   *   · 입장권: 무료 패스 1장 + EXP 패스 24장 = 최대 25장.
   * -------------------------------------------------------*/
  const BERRY_EXP = [
    1229908600800, 1247606712000, 1265333335200, 1283184698400, 1303289935200,
    1466211067200, 1486344103200, 1506554121600, 1529380828800, 1549822507200,
    1742950677600, 1768697013600, 1791718315200, 1814895007200, 1841095396800,
    2069275507200, 2095358284800, 2124863928000, 2151221846400, 2180965564800,
    2449200045600, 2482621099200, 2512454630400, 2546128728000, 2576257358400,
    2576257358400, 2576257358400, 2576257358400, 2576257358400, 2576257358400,
    2576257358400, 2576257358400, 2576257358400, 2576257358400, 2576257358400,
    2576257358400, 2576257358400, 2576257358400, 2576257358400, 2576257358400
  ];
  const BERRY_PCT = [
    71.014, 71.323, 71.620, 71.911, 72.315,
    62.581, 62.812, 63.036, 63.357, 63.568,
    32.203, 32.355, 32.451, 32.546, 32.689,
    18.188, 16.743, 15.435, 14.206, 13.093,
    7.279, 6.708, 6.171, 5.685, 5.230,
    2.589, 2.354, 2.140, 1.945, 1.768,
    0.875, 0.796, 0.723, 0.658, 0.598,
    0.296, 0.269, 0.245, 0.222, 0.202
  ];
  const BLUEBERRY = (function () {
    const LO = 260, HI = 299, BANDS = [[260, 264], [265, 269], [270, 274], [275, 279], [280, 284], [285, 299]];
    const rows = [], byLv = {};
    for (let i = 0; i < BERRY_EXP.length; i++) {
      const lv = LO + i, pct = BERRY_PCT[i];
      const row = { lv, exp: BERRY_EXP[i], pct, need: EXP_TABLE[lv], tickets: Math.ceil(100 / pct) };
      rows.push(row); byLv[lv] = row;
    }
    /* 그 레벨의 1회 정보 — 260 미만은 null(입장 불가), 300+는 경험치 고정·필요 경험치만 외삽 */
    function at(level) {
      const lv = U.int(level);
      if (!lv || lv < LO) return null;
      if (lv <= HI) return byLv[lv];
      const need = expNeed(lv), exp = BERRY_EXP[BERRY_EXP.length - 1];
      return { lv, exp, pct: need ? (exp / need) * 100 : 0, need, tickets: need ? Math.ceil(need / exp) : 0, beyond: true };
    }
    /* 입장권 n장을 그 레벨에서 다 썼을 때 도달 레벨·남는 % (경험치는 다음 레벨로 이월) */
    function withTickets(level, tickets) {
      const start = U.int(level), n = Math.max(0, U.int(tickets));
      if (!start || start < LO) return null;
      let lv = Math.min(start, HI + 1), acc = 0, i = 0;
      for (; i < n && lv < 300; i++) {
        acc += at(lv).exp;
        while (acc >= expNeed(lv) && lv < 300) { acc -= expNeed(lv); lv += 1; }
      }
      const need = expNeed(lv) || 1;
      return { lv, pct: (acc / need) * 100, spent: i, left: Math.max(0, n - i) };
    }
    const bands = BANDS.map(function (b) {
      let pmin = Infinity, pmax = 0, tmin = Infinity, tmax = 0;
      for (let lv = b[0]; lv <= b[1]; lv++) {
        const r = byLv[lv]; if (!r) continue;
        pmin = Math.min(pmin, r.pct); pmax = Math.max(pmax, r.pct);
        tmin = Math.min(tmin, r.tickets); tmax = Math.max(tmax, r.tickets);
      }
      return { lo: b[0], hi: b[1], pmin, pmax, tmin, tmax };
    });
    return { lo: LO, hi: HI, rows, at, withTickets, bands: bands, ticketsFree: 1, ticketsPass: 24, ticketsAll: 25 };
  })();

  /* =========================================================
   * 3. 상태
   * =======================================================*/
  const state = {
    data: null,
    _clean: null,             // v176 — RECON 깡스탯 카드(있으면 statVal 이 이 값을 먼저 읽는다)
    bosses: BOSSES,
    /* v200 — maplescouter 기본 「영달포 제외 풀도핑」에 VIP 버프(보공 20 · 공/마 50)가 포함 → vip 기본 ON */
    dope: { guild: true, vip: true, sayram: false, drug: true },
    sim: { stat: 0, statPct: 0, atk: 0, atkPct: 0, boss: 0, cd: 0, fd: 0 },
    preset: { eq: null, ab: null, ur: null, lk: null },
    presetAuto: false,        // 자동(보스 세팅) 선택이 적용됨
    presetUser: false,        // 사용자가 프리셋 모달에서 직접 고름(이때만 사냥 세팅 허용)
    presetFarmExcluded: true, // 자동 선택 조합에 사냥 줄이 섞이지 않았는지
    bossTime: 20,
    party: { members: [], boss: '하드 유피테르', size: 3 },
    optLevel: { hyper: 15, union: 0, linkExtra: 0, bookExtra: 0 },
    huntOpt: { zone: '카르시온' },
    /* epic — 에픽 던전 «주간» 횟수(캐릭터 1회). levelSim 에서 7로 나눠 일할로 더한다(v137) */
    exp: { level: 293, rate: 80.74, hours: 2, quest: 6, park: 2, epic: 1, weekly: 3, expire: 0, sauna: 0, coupon: 0, burning: 0 },
    lib: {},
    income: {},
    selectedItem: null,
    date: '',                 // 과거 조회 날짜(YYYY-MM-DD). 비어 있으면 오늘
    compare: null             // VS 비교 대상 {name, date, spec, basic}
  };

  /* ---------- 아이콘 ---------- */
  // icons_map.js 가 있으면 window.ICONS 의 실제 이미지를 쓰고,
  // 상대경로(assets/…)는 페이지 폴더에서 그대로, 외부 URL 은 api/img 프록시로 불러와요.
  // 없거나 실패하면 이모지/이니셜로 대체한다(깨진 이미지 아이콘이 뜨지 않게).
  function imgSrc(src) {
    const s0 = String(src || '');
    if (!s0) return '';
    const s = (window.LOCAL_IMAGES && window.LOCAL_IMAGES[s0]) || s0;
    if (s.slice(0, 3) === '@p:') return packSrc(s);   // 35차: 아이콘 팩 마커
    if (/^(assets\/|\.\/|data:)/.test(s)) return s;   // mini-app 폴더에 번들된 로컬 이미지
    return 'api/img?u=' + encodeURIComponent(s);
  }
  /* ---------- 35차: 아이콘 팩(지연 로드) ----------
   * 3.5MB 아이콘을 한 번에 받지 않도록, 첫 화면분만 번들에 인라인하고 나머지는 pack_*.js 로 뺐어요.
   * 마커는 '@p:<팩이름>|<이미지해시12>'. 처음 그 아이콘을 요구할 때 그 팩 script 를 한 번 받고,
   * 도착하면 __dkIconsReady 가 현재 화면을 한 번 다시 그려 실제 아이콘으로 바뀐다(28차와 같은 방식).
   * 팩이 오기 전에는 빈 값을 돌려주므로 이모지/이니셜 폴백이 뜬다(깨진 이미지 없음). */
  const _pkSeen = {};
  function packSrc(marker) {
    const bar = marker.indexOf('|');
    if (bar < 0) return '';
    const name = marker.slice(3, bar), h = marker.slice(bar + 1);
    const T = global.DK_IMG;
    if (T && T[h]) return T[h];
    if (!_pkSeen[name]) {
      _pkSeen[name] = 1;
      try {
        const el = document.createElement('script');
        el.src = 'pack_' + name + '.js';
        el.async = true;
        el.onload = function () { try { if (window.__dkIconsReady) window.__dkIconsReady(); } catch (e) {} };
        el.onerror = function () { _pkSeen[name] = 0; };
        document.head.appendChild(el);
      } catch (e) { _pkSeen[name] = 0; }
    }
    return '';
  }
  function iconSrc(key) {
    /* 1순위: extra_icons_all.js (전 직업 헥사·링크·사이트 아이콘 66종 + 직업 48개) */
    const EA = global.EXTRA_ICONS_ALL;
    if (EA) {
      const k0 = String(key == null ? '' : key);
      const cands0 = [k0, k0.toLowerCase(), k0.replace(/^nesil:/, 'nesil_'), k0.replace(/^boss:/, 'boss_')];
      for (let i = 0; i < cands0.length; i++) {
        if (typeof EA[cands0[i]] === 'string' && EA[cands0[i]]) return EA[cands0[i]];
      }
    }
    const M = global.ICONS;
    if (!M) return '';
    const cands = [key, key.toLowerCase(), key.replace(/^nesil:/, 'nesil_'), key.replace(/^boss:/, 'boss_')];
    for (let i = 0; i < cands.length; i++) {
      if (typeof M[cands[i]] === 'string') return M[cands[i]];
      const parts = cands[i].split(':');
      let node = M;
      let ok = true;
      parts.forEach(p => { if (node && typeof node === 'object' && node[p] != null) node = node[p]; else ok = false; });
      if (ok && typeof node === 'string') return node;
    }
    return '';
  }
  function icon(key, emoji, cls) {
    const src = iconSrc(key);
    const u = src ? imgSrc(src) : '';
    if (!u) return emoji ? `<span class="emo ${cls || ''}">${emoji}</span>` : '';
    const ph = String(emoji || '').replace(/"/g, '&quot;');
    return `<img class="ic ${cls || ''}" src="${u}" alt="" loading="lazy" data-ph="${ph}">`;
  }
  /* ---------- 인라인 SVG 아이콘 ----------
   * 이미지 아이콘(EXTRA_ICONS_ALL/ICONS)이 없는 UI 요소(자물쇠·가위·상자·체크박스 등)를
   * 이모지 대신 담백한 선 아이콘으로 그려요. 색은 currentColor 라 다크/라이트 모두 따라가요. */
  const SVG_ICONS = {
    lock: '<rect x="4.5" y="10.5" width="15" height="9.5" rx="2.2"/><path d="M8 10.5V7.2a4 4 0 0 1 8 0v3.3"/>',
    unlock: '<rect x="4.5" y="10.5" width="15" height="9.5" rx="2.2"/><path d="M8 10.5V7.2a4 4 0 0 1 7.4-2"/>',
    scissors: '<circle cx="6.5" cy="18" r="2.5"/><circle cx="6.5" cy="6" r="2.5"/><path d="M8.6 7.6 19 17M8.6 16.4 19 7"/>',
    box: '<path d="M3.5 7.5 12 3.5l8.5 4v9L12 20.5 3.5 16.5z"/><path d="M3.5 7.5 12 11.5l8.5-4M12 11.5V20.5"/>',
    check: '<rect x="3.5" y="3.5" width="17" height="17" rx="3.5"/><path d="m7.5 12.2 3.2 3.3 5.8-6.4"/>',
    square: '<rect x="3.5" y="3.5" width="17" height="17" rx="3.5"/>',
    paw: '<ellipse cx="7" cy="8" rx="2" ry="2.6"/><ellipse cx="17" cy="8" rx="2" ry="2.6"/><ellipse cx="11" cy="5.6" rx="1.8" ry="2.2"/><ellipse cx="14.2" cy="15.4" rx="5" ry="3.6"/>',
    book: '<path d="M4.5 5.5h6a2.5 2.5 0 0 1 2.5 2.5v11a2 2 0 0 0-2-2H4.5z"/><path d="M19.5 5.5h-6A2.5 2.5 0 0 0 11 8v11a2 2 0 0 1 2-2h6.5z"/>',
    shirt: '<path d="M8.5 4 12 6l3.5-2 4.5 3-2 4-2-1v10H8V10l-2 1-2-4z"/>',
    grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>',
    link: '<path d="M9.5 14.5 14.5 9.5"/><path d="M8 12 6.2 13.8a3.6 3.6 0 0 0 5.1 5.1L13 17.2"/><path d="M16 12l1.8-1.8a3.6 3.6 0 0 0-5.1-5.1L11 6.8"/>',
    dice: '<rect x="4" y="4" width="16" height="16" rx="3.5"/><circle cx="9" cy="9" r="1.3" fill="currentColor" stroke="none"/><circle cx="15" cy="15" r="1.3" fill="currentColor" stroke="none"/><circle cx="15" cy="9" r="1.3" fill="currentColor" stroke="none"/><circle cx="9" cy="15" r="1.3" fill="currentColor" stroke="none"/>',
    crown: '<path d="M4 8.5 7 15h10l3-6.5-4.2 2.2L12 5l-3.8 5.7z"/><path d="M6.5 18h11"/>',
    jar: '<path d="M8 3.5h8M7 7.5h10M6.5 9.5c0-1.2 1-2 2.5-2h6c1.5 0 2.5.8 2.5 2v9c0 1.2-1 2-2.5 2h-6C7.5 20.5 6.5 19.7 6.5 18.5z"/>',
    chart: '<path d="M4 20V4M4 20h16"/><rect x="7" y="12" width="3" height="5" rx=".8"/><rect x="12" y="8" width="3" height="9" rx=".8"/><rect x="17" y="5" width="3" height="12" rx=".8"/>',
    sword: '<path d="M14.5 3.5 20 3l-.5 5.5-8 8-4-4z"/><path d="m7.5 12.5-3 3 1.5 1.5 1.5 1.5 3-3"/>',
    calendar: '<rect x="3.5" y="5.5" width="17" height="15" rx="2.5"/><path d="M3.5 10.5h17M8 3v5M16 3v5"/>'
  };
  function svgIcon(name, cls) {
    const d = SVG_ICONS[name];
    if (!d) return '';
    return `<svg class="svgi ${cls || ''}" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-2.5px">${d}</svg>`;
  }

  /* 헥사 스킬 아이콘 — 코어 이름으로 전 직업 아이콘을 찾는다(extra_icons_all.js),
   *  렌 전용 5차 강화 코어 아이콘(icons_map.js hexaskill_*)은 이름으로 이어 줘요.
   *  실패하면 불투명 이모지/이니셜로 대체해 깨진 이미지가 뜨지 않게 해요. */
  const HEXA_ALIAS = {
    '매화검 절기 : 만리향': 'hexaskill_3', '망혼각성': 'hexaskill_4',
    '매화검 절기 : 섬무': 'hexaskill_5', '망혼검 절기 : 심검': 'hexaskill_6',
    '솔 야누스': 'hexaskill_janus', '솔 헤카테': 'hexaskill_hecate'
  };
  function hexaIcon(name, emoji, cls) {
    let src = '';
    try { if (global.EXTRA_HEXA_ICON) src = global.EXTRA_HEXA_ICON(name); } catch (e) { src = ''; }
    if (!src) src = iconSrc('hexa:' + name);
    if (!src && HEXA_ALIAS[String(name || '').trim()]) src = iconSrc(HEXA_ALIAS[String(name || '').trim()]);
    const u = src ? imgSrc(src) : '';
    if (!u) return emoji ? `<span class="emo ${cls || ''}">${emoji}</span>` : '';
    const ph = String(emoji || '').replace(/"/g, '&quot;');
    return `<img class="ic ${cls || ''}" src="${u}" alt="${String(name || '').replace(/"/g, '&quot;')}" loading="lazy" data-ph="${ph}">`;
  }
  /* 링크 스킬 아이콘 — extra_icons.js 의 로컬 data URL(link_이름)을 먼저 쓰고,
   * 없으면 넥슨 API 가 준 skill_icon(payload row[3])을 api/img 프록시로 부러요. */
  function linkIconSrc(row) {
    const arr = Array.isArray(row);
    const nm = arr ? row[0] : String((row && row.skill_name) || '');
    const remote = arr ? row[3] : (row && row.skill_icon);
    const local = iconSrc('link_' + nm) || iconSrc('link:' + nm);
    if (local) return imgSrc(local);
    return remote ? imgSrc(remote) : '';
  }
  function linkIcon(row, cls) {
    const src = linkIconSrc(row);
    const nm = Array.isArray(row) ? row[0] : String((row && row.skill_name) || '');
    if (!src) return `<span class="li-no ${cls || ''}" title="${String(nm).replace(/"/g, '&quot;')}">🔗</span>`;
    return `<img class="li-img ${cls || ''}" src="${src}" alt="" title="${String(nm).replace(/"/g, '&quot;')}" loading="lazy">`;
  }
  // 아이콘 이미지가 없는 보스(구보스 7종)는 이름 이니셜로 표시
  function bossInitial(name) {
    const s = String(name || '').replace(/^(익스트림|카오스|하드|노말|이지)\s+/, '');
    return s.replace(/\s/g, '').slice(0, 2);
  }

  /* =========================================================
   * 4. 캐릭터 데이터 접근
   * =======================================================*/
  function statVal(name) {
    /* v176 — 순수 스탯 재구성 카드가 있으면 character/stat 대신 깡스탯을 돌려준다 */
    const rc = state._clean;
    if (rc && rc.map && rc.map[name] != null) {
      const cv = Number(String(rc.map[name]).replace(/,/g, ''));
      if (isFinite(cv)) return cv;
    }
    const arr = (state.data && state.data.stat && state.data.stat.final_stat) || [];
    const f = arr.find(s => s.stat_name === name);
    return f ? U.num(f.stat_value) : 0;
  }
  function items(preset) {
    const eq = (state.data && state.data.equip) || {};
    const no = (preset == null ? (state.preset && state.preset.eq) : preset);
    if (no && eq.presets && eq.presets[no]) return eq.presets[no];
    if (no && eq._presetItems && eq._presetItems[no]) return eq._presetItems[no];
    return eq.item_equipment || [];
  }
  /* 32차(사용자 지시) — "현재 장착(사냥) 세팅은 아예 배제"
   *   프리셋 종류별로 화면이 쓸 번호를 하나로 모아요. state.preset 이 비어 있으면
   *   백엔드가 내용으로 채점해 내려준 보스 프리셋 번호(__boss / *.boss_*_no)를 써요. */
  function presetIdx(kind) {
    const P = state.preset || {};
    const d = state.data || {};
    if (kind === 'eq') return U.num(P.eq) || U.num((d.equip || {}).boss_preset_no) || U.num((d.equip || {}).preset_no) || 1;
    if (kind === 'ab') return U.num(P.ab) || U.num((d.ability || {}).boss_no) || U.num((d.ability || {}).no) || 1;
    if (kind === 'ur') return U.num(P.ur) || U.num((d.union_raider || {}).boss_preset_no) || U.num((d.union_raider || {}).use_preset_no) || 1;
    if (kind === 'lk') return U.num(P.lk) || U.num((d.links || {}).boss_preset_no) || 1;
    if (kind === 'hp') return U.num(P.hp) || U.num((d.hyper || {}).boss_preset_no) || U.num((d.hyper || {}).preset_no) || 1;
    if (kind === 'tt') return U.num(P.tt) || U.num((d.equip || {}).title_preset_no) || 0;
    return 1;
  }
  function titleOf(preset) {
    const eq = (state.data && state.data.equip) || {};
    const i = (preset == null ? presetIdx('tt') : U.num(preset));
    const map = eq.title_presets || {};
    // 기능 칭호만 — 외형(title_shape_*)은 어떤 경로로도 쓰지 않는다
    return (i && (map[i] || map[String(i)])) || eq.title || null;
  }
  function hyperRows(preset) {
    const hp = (state.data && state.data.hyper) || {};
    const i = (preset == null ? presetIdx('hp') : (U.num(preset) || 1));
    const map = hp.presets || {};
    return map[i] || map[String(i)] || hp.rows || [];
  }
  /* 환산 기준점 — 게임에 실제 장착된 세팅(스탯창이 그 세팅 기준이어요).
   *  32차부터 기본 필드는 보스 세팅이므로, 기준점은 equipped_no(또는 프리셋 목록)로 찾아요. */
  function baseOf(d) {
    d = d || state.data || {};
    const eq = d.equip || {};
    const eqs = eq.presets || {};
    const no = U.num(eq.equipped_no) || U.num(eq.preset_no) || 1;
    const ab = d.ability || {};
    const abNo = U.num(ab.equipped_no);
    const ur = d.union_raider || {};
    const urNo = U.num(ur.equipped_no);
    const lk = d.links || {};
    const lkNo = U.num(lk.equipped_no);
    return {
      eqNo: no,
      items: eqs[no] || eq.item_equipment || [],
      abList: (abNo && ((ab['ability_preset_' + abNo] || {}).ability_info)) || ab.ability_info || [],
      urList: (urNo && ((ur.union_state_stat_preset || [])[urNo - 1])) || ur.union_state_stat || [],
      lkList: (lkNo && lk['preset_' + lkNo]) || lk.active || []
    };
  }
  function abilityList() {
    const d = state.data || {};
    const ab = d.ability || {};
    const i = presetIdx('ab');
    return ((ab['ability_preset_' + i] || {}).ability_info) || ab.ability_info || [];
  }
  function unionList() {
    const d = state.data || {};
    const ur = d.union_raider || {};
    const i = presetIdx('ur');
    const lst = (ur.union_state_stat_preset || [])[U.clamp(i - 1, 0, Math.max(0, (ur.union_state_stat_preset || []).length - 1))];
    return lst || ur.union_state_stat || [];
  }
  function linkList() {
    const d = state.data || {};
    const lk = d.links || {};
    const i = presetIdx('lk');
    return lk['preset_' + i] || lk.active || [];
  }
  function itemOpt(it, which) { return (it && it[which]) || {}; }

  function sumOptions(list) {
    const out = { str: 0, dex: 0, int: 0, luk: 0, atk: 0, mag: 0, hp: 0, dmg: 0, boss: 0, ignore: 0, allPct: 0, mainPct: 0, atkPct: 0, criDmg: 0 };
    (list || []).forEach(o => {
      out.str += U.num(o.str); out.dex += U.num(o.dex); out.int += U.num(o.int); out.luk += U.num(o.luk);
      out.atk += U.num(o.attack_power); out.mag += U.num(o.magic_power);
      out.hp += U.num(o.max_hp);
      out.dmg += U.num(o.damage); out.boss += U.num(o.boss_damage);
      out.ignore += U.num(o.ignore_monster_armor); out.allPct += U.num(o.all_stat);
    });
    return out;
  }

  // 잠재 줄을 옵션 값으로 해석
  function parseLine(s) {
    if (!s) return null;
    let m;
    if ((m = s.match(/보스 몬스터\s*(?:공격 시\s*)?데미지\s*\+?([\d.]+)%/))) return { key: 'boss', val: U.num(m[1]) };
    if ((m = s.match(/^공격력\s*\+([\d.]+)%/))) return { key: 'atkPct', val: U.num(m[1]) };
    if ((m = s.match(/^공격력\s*\+([\d.]+)$/))) return { key: 'atk', val: U.num(m[1]) };
    if ((m = s.match(/^마력\s*\+([\d.]+)%/))) return { key: 'atkPct', val: U.num(m[1]) };
    if ((m = s.match(/^마력\s*\+([\d.]+)$/))) return { key: 'atk', val: U.num(m[1]) };
    if ((m = s.match(/일반 몬스터\s*(?:공격 시\s*)?데미지\s*\+([\d.]+)%/))) return { key: 'normal', val: U.num(m[1]) };
    if ((m = s.match(/^데미지\s*\+([\d.]+)%/))) return { key: 'dmg', val: U.num(m[1]) };
    if ((m = s.match(/크리티컬 데미지\s*\+([\d.]+)%/))) return { key: 'criDmg', val: U.num(m[1]) };
    if ((m = s.match(/방어율 무시\s*\+([\d.]+)%/))) return { key: 'ignore', val: U.num(m[1]) };
    if ((m = s.match(/올스탯\s*\+([\d.]+)%/))) return { key: 'allPct', val: U.num(m[1]) };
    if ((m = s.match(/^(STR|DEX|INT|LUK)\s*\+([\d.]+)%/))) return { key: 'mainPct', val: U.num(m[2]) };
    if ((m = s.match(/^(STR|DEX|INT|LUK)\s*\+([\d.]+)$/))) return { key: 'mainFlat', val: U.num(m[2]) };
    if ((m = s.match(/최대 HP\s*\+([\d.]+)%/))) return { key: 'hp', val: U.num(m[1]) };
    if ((m = s.match(/재사용 대기시간\s*-([\d.]+)초/))) return { key: 'cd', val: U.num(m[1]) };
    if ((m = s.match(/메소 획득량\s*\+([\d.]+)%/))) return { key: 'meso', val: U.num(m[1]) };
    if ((m = s.match(/아이템 드롭률\s*\+([\d.]+)%/))) return { key: 'drop', val: U.num(m[1]) };
    if ((m = s.match(/모든 스킬의 재사용 대기시간\s*-([\d.]+)%/))) return { key: 'cdr', val: U.num(m[1]) };
    return { key: 'etc', val: 0, text: s };
  }

  function itemPotentialSum(it) {
    const o = { boss: 0, dmg: 0, atkPct: 0, atk: 0, ignore: 0, criDmg: 0, allPct: 0, mainPct: 0, mainFlat: 0, cd: 0, cdr: 0, hp: 0, normal: 0 };
    ['1', '2', '3'].forEach(k => {
      const p = parseLine(it['p' + k]); if (p && o[p.key] != null) o[p.key] += p.val;
      const q = parseLine(it['q' + k]); if (q && o[q.key] != null) o[q.key] += q.val;
    });
    return o;
  }

  /* =========================================================
   * 4-1. 아이템 점수 · 점수모드 (환산주스탯 정보 페이지 이식)
   * ---------------------------------------------------------
   * · 기본 모드 : 슬롯별 만점(SLOT_WMAX) 대비 아이템 점수(0~100 스케일)
   *   - 무기만 추옵 기준(1추/2추) 대비 값 → 1추 미만이면 음수
   * · 비교 모드 : 같은 환산 구간(6만~13만) 슬롯 평균 대비 %
   * · 보스/사냥 탭은 옵션 가중치를 바꿔 점수를 다시 계산한다
   * =======================================================*/
  const SCORE_W = {
    boss: { str: 1, dex: 0.35, all: 1, atk: 2.85, mainPct: 12, allPct: 12, atkPct: 60, boss: 3.3, dmg: 2.2, normal: 2.2, criDmg: 47, ignore: 3.0 },
    hunt: { str: 1, dex: 0.35, all: 1, atk: 2.85, mainPct: 8, allPct: 8, atkPct: 80, boss: 0.8, dmg: 1.2, normal: 6.0, criDmg: 20, ignore: 0.8 }
  };

  // 슬롯 만점(주스탯 환산 등가) — 다꺼 실측치 역산 기준값
  const SLOT_WMAX = {
    '모자': 2070, '상의': 1990, '하의': 1970, '신발': 2200, '장갑': 3560, '망토': 2550,
    '벨트': 1620, '어깨장식': 1630, '얼굴장식': 1362, '눈장식': 1272, '귀고리': 1477,
    '반지1': 600, '반지2': 1597, '반지3': 1304, '반지4': 1159, '펜던트': 1461, '펜던트2': 1644,
    '훈장': 58, '포켓 아이템': 162, '기계 심장': 1724, '뱃지': 400,
    '보조무기': 3350, '엠블렘': 3800
  };
  // 10만 구간 슬롯 평균 점수 (비교 모드 기준, 다꺼 실측 %로 역산)
  const SLOT_AVG10 = {
    '모자': 53.3, '상의': 54.2, '하의': 55.1, '신발': 48.4, '장갑': 46.8, '망토': 48.9,
    '벨트': 63.0, '어깨장식': 57.6, '얼굴장식': 79.6, '눈장식': 77.3, '귀고리': 73.8,
    '반지1': 60, '반지2': 73.1, '반지3': 56.1, '반지4': 60, '펜던트': 60, '펜던트2': 66.2,
    '훈장': 51.7, '포켓 아이템': 98.6, '기계 심장': 56.8, '뱃지': 45,
    '보조무기': 67.5, '엠블렘': 80.0, '무기': -43.0
  };
  // 무기 1추 기준 공격력(레벨별) · 2추 = 1추 × 0.857
  const WPN_REF1 = { 150: 140, 160: 180, 200: 245.2, 250: 300, 260: 310 };
  const SCORE_BRACKETS = [60000, 70000, 80000, 90000, 100000, 110000, 120000, 130000];

  function scoreCfg() {
    if (!state.score) state.score = { cmp: false, bracket: 100000, tab: 'boss', addRef: '1' };
    return state.score;
  }

  function weaponRef(level, ref) {
    const base = WPN_REF1[U.int(level)] || 245.2;
    return ref === '2' ? base * 0.857 : base;
  }

  // 아이템 주스탯 환산 등가 (점수모드 탭의 가중치 적용)
  function itemW(it, tab) {
    const o = SCORE_W[tab] || SCORE_W.boss;
    const t = (it && it.total) || {};
    const p = itemPotentialSum(it);
    const atk = Math.max(U.num(t.attack_power), U.num(t.magic_power));
    return U.num(t.str) * o.str + U.num(t.dex) * o.dex + U.num(t.all_stat) * o.all
      + atk * o.atk + p.mainPct * o.mainPct + p.allPct * o.allPct + p.atkPct * o.atkPct
      + p.boss * o.boss + p.dmg * o.dmg + p.normal * o.normal + p.criDmg * o.criDmg
      + p.ignore * o.ignore + U.num(p.atk) * 2.85;
  }

  // 무기 추옵 = 추가옵션 공격력 − 기준값
  function weaponAddScore(it, ref) {
    const add = (it && it.add) || {};
    const ap = U.num(add.attack_power) || U.num(add.magic_power);
    return ap - weaponRef(it && it.lv, ref || '1');
  }

  // 아이템 점수(기본 모드)
  function itemScore(it, opts) {
    const c = scoreCfg();
    const o = Object.assign({ tab: c.tab, addRef: c.addRef }, opts || {});
    if (!it) return 0;
    if (it.slot === '무기') return Math.round(weaponAddScore(it, o.addRef) * 10) / 10;
    const max = SLOT_WMAX[it.slot] || 500;
    return Math.round(itemW(it, o.tab) / max * 1000) / 10;
  }

  // 같은 환산 구간 슬롯 평균
  function slotAvg(slot, bracket) {
    const b = U.num(bracket) || 100000;
    const base = SLOT_AVG10[slot] != null ? SLOT_AVG10[slot] : 55;
    return base * Math.pow(b / 100000, 0.45);
  }

  // 점수모드에 따른 표시값
  function scoreOf(it, opts) {
    const c = scoreCfg();
    const score = itemScore(it, opts);
    const avg = slotAvg(it && it.slot, c.bracket);
    const pct = avg ? (score / avg - 1) * 100 : 0;
    return { score, avg, pct, cmp: !!c.cmp, bracket: c.bracket };
  }

  // 스타포스·잠재 강화 가능 여부 (시드링·불가 부위 제외)
  const NO_SF_SLOT = ['뱃지', '엠블렘', '훈장', '포켓 아이템', '포켓', '기계 심장'];
  const SPECIAL_RING = /리스트레인트|컨티뉴어스|웨폰퍼프|리스크테이커|링 오브 스펙터|시드링|오라클 링/;

  function isSpecialRing(it) {
    if (!it) return false;
    if (U.num(it.srl) > 0) return true;
    return SPECIAL_RING.test(String(it.name || ''));
  }

  // 스타포스 강화 후보 (불가 부위·시드링·0성 특수템 제외)
  function canStarforce(it) {
    if (!it || !it.slot) return false;
    if (NO_SF_SLOT.indexOf(it.slot) >= 0) return false;
    if (isSpecialRing(it)) return false;
    if (U.num(it.sf) <= 0) return false;
    return true;
  }

  // 잠재·에디셔널 후보 (뱃지·훈장·포켓 등 잠재 불가 부위 제외)
  const NO_POT_SLOT = ['뱃지', '훈장', '포켓 아이템', '포켓', '기계 심장'];
  function canPotential(it) {
    if (!it || !it.slot) return false;
    if (NO_POT_SLOT.indexOf(it.slot) >= 0) return false;
    return true;
  }

  /* =========================================================
   * 5. 스펙 계산 (환산·헥사환산·전투력)
   * =======================================================*/
  /* 헥사코어 강화 재화 단가표 — maplescouter.com 번들(모듈 60937)에서 그대로 옮긴 값.
   * 배열 인덱스 = 레벨, 값 = 0레벨부터 그 레벨까지 누적 소모량(솔 에르다 조각 / 솔 에르다 기운).
   * 사이트는 코어 슬롯별로 다른 표를 쓴다:
   *   마스터리(masteryCore1~4) · 강화(reinCore1~4) · 스킬1·2(skillCore1·2) · 스킬3(skillCore3)
   *   · 공용2(솔 헤카테) · 공용3(직업 5차 공용) · 공용1(솔 야누스, 스펙 영향 없음 — 공용2와 같은 표) */
  const HEXA_TABLES = {
    master: { piece: [0, 50, 65, 83, 103, 126, 151, 179, 209, 242, 342, 382, 427, 477, 532, 592, 657, 727, 802, 882, 1057, 1142, 1232, 1327, 1427, 1532, 1642, 1757, 1877, 2002, 2252], sole: [0, 3, 4, 5, 6, 7, 8, 9, 11, 13, 18, 20, 22, 24, 26, 28, 30, 32, 34, 37, 45, 48, 51, 54, 57, 60, 63, 66, 69, 73, 83] },
    reinforce: { piece: [0, 75, 98, 125, 155, 189, 227, 269, 314, 363, 513, 573, 641, 716, 799, 889, 987, 1092, 1205, 1325, 1588, 1716, 1851, 1994, 2144, 2302, 2467, 2640, 2820, 3008, 3383], sole: [0, 4, 5, 6, 7, 9, 11, 13, 16, 19, 27, 30, 33, 36, 39, 42, 45, 48, 51, 55, 67, 71, 75, 79, 83, 87, 92, 97, 102, 108, 123] },
    skill12: { piece: [0, 100, 130, 165, 205, 250, 300, 355, 415, 480, 680, 760, 850, 950, 1060, 1180, 1310, 1450, 1600, 1760, 2110, 2280, 2460, 2650, 2850, 3060, 3280, 3510, 3750, 4000, 4500], sole: [0, 5, 6, 7, 8, 10, 12, 14, 17, 20, 30, 33, 36, 40, 44, 48, 52, 56, 60, 65, 80, 85, 90, 95, 100, 105, 111, 117, 123, 130, 150], freeBase: 1 },
    skill3: { piece: [0, 140, 161, 187, 217, 251, 289, 332, 379, 430, 572, 634, 703, 780, 863, 954, 1052, 1157, 1269, 1389, 1641, 1769, 1905, 2050, 2202, 2363, 2531, 2708, 2892, 3085, 3442], sole: [0, 7, 8, 9, 10, 11, 13, 15, 17, 19, 27, 29, 31, 34, 37, 40, 43, 46, 49, 52, 64, 68, 72, 76, 80, 84, 88, 93, 98, 103, 117] },
    common2: { piece: [0, 125, 163, 207, 257, 314, 377, 446, 521, 603, 903, 1013, 1137, 1275, 1427, 1592, 1771, 1964, 2171, 2391, 2916, 3150, 3398, 3660, 3935, 4224, 4527, 4844, 5174, 5518, 6268], sole: [0, 7, 9, 11, 13, 16, 19, 22, 27, 32, 46, 51, 56, 62, 68, 74, 80, 86, 92, 99, 116, 123, 130, 137, 144, 151, 160, 169, 178, 188, 208] },
    common3: { piece: [0, 90, 115, 145, 180, 220, 265, 315, 370, 430, 610, 683, 764, 854, 952, 1059, 1174, 1298, 1430, 1571, 1886, 2037, 2197, 2367, 2546, 2735, 2933, 3141, 3358, 3585, 4035], sole: [0, 4, 5, 6, 7, 9, 11, 13, 16, 19, 28, 31, 34, 37, 40, 44, 48, 52, 56, 60, 74, 78, 83, 88, 93, 98, 103, 108, 113, 119, 137] }
  };
  /** 코어 1개에 쓸 단가표를 골라요. names 는 호출측이 같은 타입 코어 목록에서 몇 번째인지 넘겨요. */
  function hexaTableFor(core, idxInType) {
    const t = String((core && core.type) || '');
    const nm = String((core && core.name) || '');
    if (t.indexOf('마스터리') >= 0) return HEXA_TABLES.master;
    if (t.indexOf('강화') >= 0) return HEXA_TABLES.reinforce;
    if (t.indexOf('공용') >= 0) {
      if (nm.indexOf('야누스') >= 0 || nm.indexOf('헤카테') >= 0) return HEXA_TABLES.common2;
      return HEXA_TABLES.common3;
    }
    // 스킬 코어: 같은 타입에서 3번째 코어는 skill3 표를 쓴다
    return (idxInType >= 2) ? HEXA_TABLES.skill3 : HEXA_TABLES.skill12;
  }
  /** 코어 목록에 단가표를 붙여 돌려줘요. (해방·헥사 화면 공용) */
  function hexaCoreRows() {
    const cores = (state.data && state.data.hexa && state.data.hexa.character_hexa_core_equipment) || [];
    const seen = {};
    return cores.map(function (c) {
      const t = String(c.type || '');
      const idx = seen[t] = (seen[t] == null ? 0 : seen[t]);
      seen[t] = idx + 1;
      const tab = hexaTableFor(c, idx);
      // 추가 스펙 시뮬레이터의 헥사코어 레벨 입력(state.hsCore)이 있으면 그 값을 쓴다
      const ov = (state.hsCore || {})[String(c.name || '')];
      let lv = U.clamp(U.int(ov == null ? c.lv : ov), 0, 30);
      if (lv === 0 && ov == null && String(c.name || '').indexOf('솔 야누스') >= 0) {
        const sjLv = solJanusSkillLv();
        if (sjLv > 0) lv = sjLv;
      }
      const base = (idx === 0 ? (tab.freeBase || 0) : 0);
      return {
        name: c.name, type: t, lv: lv, icon: c.icon || '',
        pieceLeft: Math.max(0, tab.piece[30] - tab.piece[lv]),
        soleLeft: Math.max(0, tab.sole[30] - tab.sole[lv]),
        pieceUsed: tab.piece[lv] || 0,
        soleUsed: Math.max(0, (tab.sole[lv] || 0) - (tab.sole[base] || 0)),
        pieceTotal: tab.piece[30] - tab.piece[base],
        soleTotal: tab.sole[30] - tab.sole[base],
        pieceCap: tab.piece[30],
        soleCap: tab.sole[30] - tab.sole[base]
      };
    });
  }

  function hexaRatio() {
    const rows = hexaCoreRows();
    if (!rows.length) return { used: 0, totalMax: 45185, ratio: 0, usedSole: 0, totalSole: 1611, soleRatio: 0, rows: rows };
    // 사이트는 '솔 야누스 등 스펙에 영향없는 코어'를 진행률에서 빼요.
    const spec = rows.filter(r => String(r.name || '').indexOf('야누스') < 0);
    // 사이트 표기 그대로: 분모 = 코어별 (30레벨 누적 − 시작레벨 누적) 합, 기운은 +30 보정,
    //                     분자 = 분모 − 코어별 잔여(30레벨까지) 합
    let pieceTotal = 0, pieceLeft = 0, soleTotal = 0, soleLeft = 0;
    spec.forEach(r => {
      pieceTotal += r.pieceTotal;
      pieceLeft += r.pieceLeft;
      soleTotal += r.soleTotal;
      soleLeft += r.soleLeft;
    });
    const totalMax = pieceTotal;
    const totalSole = soleTotal + 30;
    const used = Math.max(0, totalMax - pieceLeft);
    const usedSole = Math.max(0, totalSole - soleLeft);
    return {
      used, totalMax, ratio: totalMax ? U.clamp(used / totalMax, 0, 1) : 0,
      usedSole, totalSole, soleRatio: totalSole ? U.clamp(usedSole / totalSole, 0, 1) : 0,
      pieceLeft, soleLeft,
      rows: rows
    };
  }

  /* ── 37차: 헥사 배율(hexaMult) 재적합 ────────────────────────────────────────
   *  36차까지는  `loss = Σ_코어 w_type·(30−lv)/30`  (레벨에 선형) 이었고, 코어가 적은 캐릭에서
   *  사이트보다 후하게 나왔다(걔보우 +6.78% · 아델써 +3.01% · 개마하 +1.96%).
   *  실측(2026-12-16, maplescouter 헥사환산 랭킹 30캐릭 + 유챔 4챔프, 캐릭별 코어 레벨은
   *  넥슨 character/hexamatrix)으로 두 가지를 고쳤어요.
   *
   *  ① **솔 야누스 코어도 손실에 넣는다** — 사이트 헥사환산은 야누스를 빼지 않아요.
   *     (야누스 30인 다꺼 ~0%, 야누스 10인 아델써 +2.5%p, 야누스 1인 개마하·걔보우 +1.7~5.4%p
   *      만큼 앱이 덜 깎고 있었어요.)
   *  ② 레벨 손실을 **타입별 거듭제곱 곡선**으로:  코어 하나의 손실 = w_type·(1 − (lv/30)^q_type).
   *     q<1 이면 저레벨 구간에서 손실이 커진다(실측: 마스터리 0.31 · 스킬 0.62 · 강화 2.65 · 공용 3.42).
   *  ③ 같은 코어 구성에서도 직업별로 사이트 손실 폭이 다르다(아델 1.03 · 보우마스터 1.05 ·
   *     레테 0.87 · 호영 0.88 …) → 직업 배율 HEXA_CLS_K. 표본이 없는 직업은 1.0.
   *
   *  검증(37차): 실측 34캐릭 rms 0.35%·최대 1.15%, 유챔 4챔프 다꺼 −0.28 · 개마하 −0.49 ·
   *        아델써 +0.17 · 걔보우 +0.18% (work37/r37a/report.md).
   *  검증(38차): 표본 124캐릭으로 늘려 rms 0.662%·최대 4.67%(제로 1표본) — 위 K 주석 참고.
   *  상수는 work37/r37a/fit_hexa7.py(교대 최적화: 전역 p ↔ 직업 k) 산출값이어요. */
  const HEXA_LOSS_W = { master: 0.06673, skill: 0.02229, enhance: 0.00793, common: 0.00243 };
  const HEXA_LOSS_Q = { master: 0.314, skill: 0.615, enhance: 2.65, common: 3.423 };
  const HEXA_LOSS_FALLBACK_W = 0.02229, HEXA_LOSS_FALLBACK_Q = 0.615;
  /* 38차(2026-12-16): 표본 34 → **124캐릭(36직업)** 으로 늘려 다시 추정했어요.
   *  새 표본은 사이트 헥사환산 랭킹 page 2400·3400·7000(코어 합 46~420 구간)에서 뽑아
   *  넥슨 character/hexamatrix 와 짝지은 것 — 저코어(코어 합 90 미만) 11캐릭이 포함돼요.
   *  갱신식은 K = (n·median(실측 (1−배율)/손실) + n0·K_37차) / (n+n0), n0 = 2 (직업별 축소).
   *  효과: 124캐릭 잔차 rms 0.886% → **0.662%**, 37차 34캐릭 rms 0.352% → **0.323%**,
   *        저코어 11캐릭 rms 0.992% → **0.796%**, 유챔 4챔프 −0.23 / −0.33 / −0.05 / −0.30%.
   *
   * 39차(2026-12-16): 남은 12직업을 사이트 직업별 랭킹(깊은 페이지 = 배율 0.83~0.97 구간)에서
   *  실측해 **48직업 전부** 채웠어요. 표본은 12직업 349캐릭(직업별 23~30캐릭), 갱신식은 38차와 같다
   *  (n0 = 2 축소 — n이 23~30이라 중앙값이 거의 그대로 가요. 신규 12직업의 축소 전/후 차이는 ≤0.01).
   *  · 캐논마스터 0.982(n=30) · 스트라이커 1.163(30) · 미하일 1.037(23) · 카데나 0.877(30)
   *    칼리 0.933(30) · 캡틴 1.007(29) · 메카닉 0.866(30) · 카인 0.945(29) · 키네시스 1.055(28)
   *    플레임위자드 1.017(29) · 아크메이지(불,독) 0.916(28) · 데몬슬레이어 0.886(29)
   *  · 전체 529캐릭(38차 124 + 39차 405) 잔차 rms **0.798%**, 38차 124캐릭만 보면 0.662% → **0.524%**.
   *    4챔프(다꺼·개마하·아델써·걔보우)는 −0.23 / −0.32 / −0.05 / −0.30% 그대로.
   *  · 직업별 잔차는 프리셋·도핑 모형 몫이라 남는다(메카닉 1.51%·미하일 1.41%·캐논 1.41%가 큰 편,
   *    마스터리 코어 4종의 딜비중이 캐릭마다 다른데 우리 모형은 타입별 균등 가중이기 때문 — 제로만 아래에서 보정). */
  const HEXA_CLS_K = {
    '나이트로드': 1.017, '나이트워커': 0.991, '다크나이트': 1.02, '데몬어벤져': 0.959,
    '듀얼블레이드': 1.104, '듀얼블레이더': 1.104, '라라': 0.985, '레테': 0.870, '렌': 0.906,   /* v147: 다꺼 앵커 헥사 90,289(96,809×0.93265)에 맞춰 0.959→0.9295 */
    '루미너스': 1.008, '메르세데스': 1.024, '바이퍼': 1.065, '배틀메이지': 0.975,
    '보우마스터': 1.071, '블래스터': 0.982, '비숍': 1.002, '섀도어': 0.92,
    '소울마스터': 0.996, '신궁': 1.027, '아델': 1.059, '아란': 0.961,
    '아크': 0.985, '아크메이지(썬,콜)': 1.018, '에반': 0.998, '엔젤릭버스터': 1.025,
    '와일드헌터': 1.004, '윈드브레이커': 0.997, '은월': 0.995, '일리움': 0.996,
    '제논': 0.978, '제로': 0.993, '카이저': 0.904, '팔라딘': 0.958,
    '패스파인더': 0.984, '팬텀': 0.98, '호영': 1.011,
    /* 40차(2026-12-16): 히어로 1.067 → 1.011 — 표본 20캐릭 중 코어 손실이 있는 16캐릭으로 역산
     *  (템환→헥환 배율). 중앙 1.011 · 평균 0.984 · 범위 0.70~1.10, 우리 모형 잔차 rms 0.52%
     *  (K=1.067 이면 0.98%). work_hero/fit_final.py · work_hero/site.json. */
    '히어로': 1.011,
    // 39차 실측 12직업
    '캐논마스터': 0.982, '스트라이커': 1.23, '미하일': 1.078, '카데나': 0.999,
    '칼리': 0.998, '캡틴': 1.007, '메카닉': 0.866, '카인': 0.945,
    '키네시스': 1.055, '플레임위자드': 1.017, '아크메이지(불,독)': 0.916, '데몬슬레이어': 0.85
  };
  /* v180 — 제논 저스펙 · 부분헥사 전용 직업 배율. HEXA_CLS_K['제논'] 0.978 은 만렙(420) 2명 + 부분헥사 2명
   *  (이록요 dx -1.09 · 스타크 dx -0.58) 기준이라 저스펙 부분헥사(끄므늑: 코어 합 25 · 12개)가 빠져 있어요.
   *  끄므늑 maplescouter 헥사환산 26,041 / 환산 34,682 = 0.75085 → 코어 손실 0.19041 × K = 0.24915 → K 1.30846. */
  const HEXA_CLS_K_LOW = { '제논': 1.308457 };
  /* v180+ RECON 재적합 HEXA_CLS_K (151표본): RECON 경로에서만 사용, 스탯창 경로는 v180 HEXA_CLS_K 유지 */
  const HEXA_CLS_K_RECON = {
    '나이트로드': 0.578565,
    '나이트워커': 1.114848,
    '다크나이트': 0.771234,
    '데몬어벤져': 0.871432,
    '듀얼블레이드': 1.094000,
    '듀얼블레이더': 1.094000,
    '라라': 0.221400,
    '레테': 0.958141,   /* v264 — RECON 편입 재적합(레테 13점 최소제곱 · 종전 0.870 은 옛 HEXA_CLS_K 값) */
    '렌': 0.861676,
    '루미너스': 1.417000,
    '메르세데스': 0.671427,
    '바이퍼': 0.849600,
    '배틀메이지': 0.864675,
    '보우마스터': 1.162872,
    '블래스터': 0.838241,
    '비숍': 1.077380,
    '섀도어': 0.891378,
    '소울마스터': 0.786016,
    '신궁': 0.763880,
    '아델': 0.380730,
    '아란': 1.007000,
    '아크': 0.492604,
    '아크메이지(썬,콜)': 0.984449,
    '에반': 1.049000,
    '엔젤릭버스터': 1.115000,
    '와일드헌터': 0.859098,
    '윈드브레이커': 0.000000,
    '은월': 0.991000,
    '일리움': 0.933699,
    '제논': 1.090057,
    '제로': 0.956750,
    '카이저': 1.000000,
    '팔라딘': 0.711652,
    '패스파인더': 0.977000,
    '팬텀': 1.037000,
    '호영': 0.229900,
    '히어로': 1.102450,
    '캐논마스터': 1.160000,
    '스트라이커': 0.747238,
    '미하일': 1.142000,
    '카데나': 0.260178,
    '칼리': 0.885015,
    '캡틴': 0.597996,
    '메카닉': 0.768556,
    '카인': 0.368054,
    '키네시스': 0.814680,
    '플레임위자드': 0.286676,
    '아크메이지(불,독)': 0.989000,
    '데몬슬레이어': 0.486504,
  };
  const HEXA_CLS_K_LOW_RECON = { '제논': 1.34744 };   /* 끄므늑 부분헥사 */
  /* 39차 제로 전용 코어 가중 — 제로만 마스터리 코어 4종의 딜비중이 크게 벌어져요.
   *  · 플래시 어썰터 VI/프론트 슬래시 VI: 실측 61캐릭 중 60캐릭이 1레벨 방치 → 사이트 손실 기여 ≈ 0.
   *    (이 코어를 타 직업처럼 만점 가중하면 제로 저코어에서 −4.7% 과대추정 — 38차 최대 오차의 원인)
   *  · 문 스트라이크 VI/어퍼 슬래시 VI/쉐도우 레인 VI/인피니트 레조넌스: 주력 → 손실 2.2배 가중.
   *  적용 후 제로 표본 61캐릭(39차 수집 60 + 38차 접톰) 잔차 rms 0.62%, 60/61이 ±1.5% 이내,
   *  최대 +2.54%(예외 1건 = 나이만들어, 코어를 전부 9레벨로 올린 특이 빌드).
   *  보정 전 모형의 제로 잔차는 rms 1.67% · 최대 −6.6%였어요. */
  const HEXA_CORE_W = {
    '제로': { '플래시 어썰터': 0, '문 스트라이크': 2.2 }
  };
  /** 코어 타입 문자열 → 손실 계수 키 */
  function hexaLossKey(t) {
    const s = String(t || '');
    if (s.indexOf('마스터리') >= 0) return 'master';
    if (s.indexOf('강화') >= 0) return 'enhance';
    if (s.indexOf('공용') >= 0) return 'common';
    return 'skill';   // 스킬 코어(어센트·오리진·5차 스킬 강화 등)
  }
  /* v180 — character/hexamatrix 가 솔 야누스를 lv 0 으로 내려주는 경우 6차 스킬(skills6 · recon.skills) 레벨을 우선 사용 */
  function solJanusSkillLv() {
    try {
      const d = state.data || {};
      const s6 = d.skills6 || [];
      for (let i = 0; i < s6.length; i++) {
        if (String(s6[i].name || '').trim() === '솔 야누스') {
          const lv6 = U.clamp(U.int(s6[i].level), 0, 30);
          if (lv6 > 0) return lv6;
        }
      }
      const rs = (d.recon && d.recon.skills) || [];
      for (let i = 0; i < rs.length; i++) {
        const sk = rs[i];
        if (String(sk.g) === '6' && String(sk.n || '').trim() === '솔 야누스') {
          const lvr = U.clamp(U.int(sk.l), 0, 30);
          if (lvr > 0) return lvr;
        }
      }
    } catch (eJanus) {}
    return 0;
  }
  /** v180 — 솔 야누스 lv0 → 6차 스킬 레벨 보정이 실제로 적용됐는지(히어로 상수 보정 조건) */
  function janusOverrideApplied(cores) {
    const sjLv = solJanusSkillLv();
    if (!(sjLv > 0)) return false;
    const list = cores || [];
    for (let i = 0; i < list.length; i++) {
      const c = list[i] || {};
      const nm = String(c.name || '');
      const ov = (state.hsCore || {})[nm];
      if (ov == null && U.clamp(U.int(c.lv), 0, 30) === 0 && nm.indexOf('솔 야누스') >= 0) return true;
    }
    return false;
  }
  /** 헥사 배율 — 코어 목록 → 0.5~1.0 */
  function hexaMultOf(cores, cls, lowSpec, isRecon) {
    const list = cores || [];
    if (!list.length) return null;
    const clsKey = String(cls || '').trim();
    const cw = HEXA_CORE_W[clsKey] || null;
    let loss = 0, csum = 0;
    list.forEach(c => {
      const nm = String(c.name || '');
      const k = hexaLossKey(c.type);
      const w = HEXA_LOSS_W[k] != null ? HEXA_LOSS_W[k] : HEXA_LOSS_FALLBACK_W;
      const q = HEXA_LOSS_Q[k] != null ? HEXA_LOSS_Q[k] : HEXA_LOSS_FALLBACK_Q;
      const ov = (state.hsCore || {})[nm];
      let lv = U.clamp(U.int(ov == null ? c.lv : ov), 0, 30);
      if (lv === 0 && ov == null && nm.indexOf('솔 야누스') >= 0) {
        const sjLv = solJanusSkillLv();
        if (sjLv > 0) lv = sjLv;
      }
      /* 39차: 직업별 코어 이름 가중(제로 — 주력/방치 코어 구분) */
      let cf = 1;
      if (cw) {
        for (const key in cw) {
          if (nm.indexOf(key) >= 0) { cf = cw[key]; break; }
        }
      }
      loss += w * cf * (1 - Math.pow(lv / 30, q));
      csum += lv;
    });
    let ck = (isRecon && HEXA_CLS_K_RECON[clsKey] != null) ? HEXA_CLS_K_RECON[clsKey] : HEXA_CLS_K[clsKey];
    /* v180 — 저스펙 제논의 부분헥사(코어 합 100 미만)는 별도 배율 (RECON 경로는 재적합 값) */
    if (lowSpec && csum < 100) {
      if (isRecon && HEXA_CLS_K_LOW_RECON[clsKey] != null) ck = HEXA_CLS_K_LOW_RECON[clsKey];
      else if (HEXA_CLS_K_LOW[clsKey] != null) ck = HEXA_CLS_K_LOW[clsKey];
    }
    loss *= (ck == null ? 1 : ck);
    /* 미개방 6차 코어 보정(57차, v137 → 58차 v147 재피팅): API 코어 수가 12개 미만(갓 260 등)이면
     * 빠진 코어분 손실을 더한다(고스펙 12+ 불변). v147: 앵커 2점 — 뢰잔(9개 · 미개방 3 → 0.04257),
     * 내히로(5개 · 미개방 7 → 0.35701) — 으로 2차식 피팅: p(m) = 0.0092035·m² − 0.01342·m  (m≤1 은 0). */
    if (list.length < 12) {
      const miss = 12 - list.length;
      /* v233 — 미개방 코어 손실 전직업 공통 재적합(564표본 中 12코어 미만 95건): 0.0339·m − 0.0007·m².
       * 종전 0.0092·m² − 0.0134·m + (히어로 0.010m / 비히어로 max(0, 0.035−0.008m)) 은
       * m≥7 에서 손실을 2~6배 과대(헥사환산 과소)했어요(예: m=10 실측 0.37 vs 종전 0.72~1.14 → 0.33). */
      loss += Math.max(0, 0.0339 * miss - 0.0007 * miss * miss);
    }
    return Math.max(0.5, Math.min(1, 1 - loss));
  }

  const FRAG_CUM_SKILL = HEXA_TABLES.skill12.piece;
  const FRAG_CUM_MASTER = HEXA_TABLES.master.piece;
  const FRAG_CUM_ENHANCE = HEXA_TABLES.reinforce.piece;
  const FRAG_CUM_COMMON = HEXA_TABLES.common2.piece;

  /* =========================================================
   * 5-0. v176 — 순수 스탯 재구성 (깡스탯) RECON
   *   character/stat(인게임 버프가 섞인 스탯창)을 쓰지 않고
   *   보스 프리셋(장비·어빌·하이퍼·타이틀) + 상시 패시브(1~6차 스킬 · 펫장비 · 성향 ·
   *   세트 · 심볼 · 헥사스탯 · other-stat · 익셉셔널 · 9렙당 옵션) + 월드 분기
   *   (챌섭: 챌린저스 버프 / 버닝 BEYOND MAX / 챌린저스 아티팩트,
   *    일반: 유니온 점령 · 공대원 카드 · 아티팩트 · 링크 상시 패시브) + 길드 공통 스킬
   *   로 깡스탯을 직접 계산해요. (work_v173/recon3.py 포팅 · v176)
   *
   *   · d.recon 이 없는 옛 페이로드·정적 호환은 기존 character/stat 경로를 그대로 써요.
   *   · item_total_option.all_stat 은 고정 스탯이 아니라 «올스탯 +N%» (추옵) 이에요 (v176 수정).
   *   · 최종 데미지는 곱연산((1+a)(1+b)-1), 콤보 카운터 등 조건부 최종뎀은 깡스탯 제외.
   *   · 방무는 1-Π(1-방무%) 로 합산하고, 「몬스터 물리/마법 방어율 N% 무시」류 스킬은
   *     실측 보정(0.882)을 곱해 넣어요 (뢰잔 v167 스탯창 97.23 · maplescouter 97.9118 대조).
   * ======================================================= */
  var RECON = (function () {
    var HEXA_MAIN = { stat: [0, 100, 200, 300, 400, 600, 800, 1000, 1300, 1600, 2000], atk: [0, 5, 10, 15, 20, 30, 40, 50, 65, 80, 100],
      cd: [0, 0.35, 0.7, 1.05, 1.4, 2.1, 2.8, 3.5, 4.55, 5.6, 7], boss: [0, 1, 2, 3, 4, 6, 8, 10, 13, 16, 20],
      ignore: [0, 1, 2, 3, 4, 6, 8, 10, 13, 16, 20], dmg: [0, 0.75, 1.5, 2.25, 3, 4.5, 6, 7.5, 9.75, 12, 15] };
    var HEXA_ADD = { stat: [0, 100, 200, 300, 400, 500, 600, 700, 800, 900, 1000], atk: [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50],
      cd: [0, 0.35, 0.7, 1.05, 1.4, 1.75, 2.1, 2.45, 2.8, 3.15, 3.5], boss: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
      ignore: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10], dmg: [0, 0.75, 1.5, 2.25, 3, 3.75, 4.5, 5.25, 6, 6.75, 7.5] };
    var CH_TIERS = [
      ['비기너', { atk: 50, normal: 100, boss: 30, ignore: 30, crit: 30, cd: 30, buff: 30, all: 50, hp: 2500 }],
      ['브론즈', { atk: 50, normal: 150, boss: 30, ignore: 30, crit: 30, cd: 30, buff: 30, all: 50, hp: 2500 }],
      ['실버', { atk: 55, normal: 150, boss: 40, ignore: 40, crit: 30, cd: 30, buff: 30, all: 60, hp: 3000 }],
      ['골드', { atk: 60, normal: 150, boss: 50, ignore: 50, crit: 30, cd: 30, buff: 30, all: 70, hp: 3500 }],
      ['플래티넘', { atk: 70, normal: 150, boss: 60, ignore: 60, crit: 40, cd: 35, buff: 30, all: 90, hp: 4500 }],
      ['에메랄드', { atk: 80, normal: 150, boss: 70, ignore: 70, crit: 50, cd: 40, buff: 60, all: 100, hp: 5000 }],
      ['사파이어', { atk: 80, normal: 150, boss: 70, ignore: 70, crit: 60, cd: 40, buff: 60, all: 100, hp: 5000 }]
    ];
    /* v200 — 버닝 BEYOND MAX 공식 효과(1.2.422): 올스탯 30 · 공/마 30 · 보공 20 · 방무 20 · HP 1500 · 아케인포스 100 · 어센틱포스 100.
     *  API 스킬 효과 문구가 비어 있어(caracter/skill) 포스 100+100 은 상수로 보충해요. */
    var BURNING = { all: 30, atk: 30, boss: 20, ignore: 20, hp: 1500, arc: 100, aut: 100 };
    var ACTIVE_HINT = [' 소비', '재사용 대기시간', '초 동안'];   /* 「최대 MP 5% 증가」 같은 패시브를 액티브로 오인하지 않게 'MP ' 제거 */
    var EXCLUDED = { '소울마스터': { '라이징 선': 1, '폴링 문': 1, '솔루나 타임': 1, '솔루나 마스터리': 1, '마스터 오브 더 소드': 1 } };
    var DYN_COMBO = { '콤보 시너지': 1, '어드밴스드 콤보': 1, '소드 일루전': 1, '콤보 인스팅트': 1, '콤보 인스팅트 강화': 1, '소드 오브 버닝 소울 강화': 1 };
    var IGN_SKILL_K = 0.882;
    /* v197 — 전투력(CP) 공식(넥슨 인게임 전투력)은 「스킬로 얻은 스탯」을 제외하고 계산해요.
     *  공식 예외로 전투력에 포함되는 스킬만 아래 목록에 남겨요:
     *   · 정령의 축복 · 여제의 축복 (Blessing of the Fairy / Empress's Blessing)
     *   · 이벤트 스킬 — 윈터 파워업 · 루나 게더링/익스텐션/파워업 · 아르크스 특제 드링크 · 피의 갈망(펫 세트) · 연합의 의지
     *   · 무기 해방 스킬 — 초월 : 결전의 의지 · 파괴의 얄다바오트 (최종 데미지 10% 포함)
     *  챌린저스 티어 버프 · 버닝 BEYOND MAX 는 빌드의 월드 분기에서 따로 더해요. */
    var CP_SKILL_KEEP = {
      '정령의 축복': 1, '여제의 축복': 1, '윈터 파워업': 1, '루나 게더링': 1, '루나 익스텐션': 1, '루나 파워업': 1,
      '아르크스 특제 드링크': 1, '피의 갈망 Lv.1': 1, '피의 갈망 Lv.2': 1, '피의 갈망 Lv.3': 1,
      '연합의 의지': 1, '메이플 휘장': 1, '초월 : 결전의 의지': 1, '파괴의 얄다바오트': 1, '결계의 핵': 1
    };     /* 「방어율 N% 무시」 스킬 실측 보정 (51% → 45%) */

    function nv(v) { var n = Number(String(v == null ? '' : v).replace(/,/g, '').replace(/%/g, '')); return isFinite(n) ? n : 0; }
    function has(s, sub) { return String(s || '').indexOf(sub) >= 0; }

    function hexaKind(name) {
      var s = String(name || '');
      if (!s) return '';
      if (s.indexOf('주력') >= 0 || s.indexOf('주스탯') >= 0) return 'stat';
      if (s.indexOf('공격력') >= 0 || s.indexOf('마력') >= 0) return 'atk';
      if (s.indexOf('크리티컬') >= 0) return 'cd';
      if (s.indexOf('보스') >= 0) return 'boss';
      if (s.indexOf('방어') >= 0) return 'ignore';
      if (s.indexOf('데미지') >= 0) return 'dmg';
      return '';
    }

    /* 스킬 텍스트 한 조각(패시브 효과 줄 또는 통짜 패시브)에서 스탯을 읽는다 */
    function parseSeg(seg, R, src) {
      if (!seg) return;
      if (has(seg, 'AP를 직접 투자한')) return;
      var m, re;
      /* 올스탯 % / 고정 */
      re = /(?:올스탯|모든 능력치)\s*(\d+(?:\.\d+)?)\s*%\s*(?:증가|,)/g;
      while ((m = re.exec(seg))) { R.allPct += nv(m[1]); }
      re = /(?:올스탯|모든 능력치)\s*(\d+)\s*(?:증가|\+|[,\s|]|$)/g;
      while ((m = re.exec(seg))) { R.flatAll += nv(m[1]); }
      /* 영문 스탯 (STR +N 증가 등) — 「STR 450, DEX 450, LUK 450 증가」 꼴 목록 포함 */
      re = /(?:STR|DEX|INT|LUK)\s*\d+(?:\s*,\s*(?:STR|DEX|INT|LUK)\s*\d+)*\s*,?\s*증가/g;
      while ((m = re.exec(seg))) {
        var chunkS = m[0], reS2 = /(STR|DEX|INT|LUK)\s*(\d+)/g, mS2;
        while ((mS2 = reS2.exec(chunkS))) { R['flat' + mS2[1][0]] += nv(mS2[2]); }
      }
      /* 힘/민첩/지능(지력)/운 — 「힘 5, 민첩 5, 지능 5, 행운 5」「힘 30, 최대 HP 1500 증가」 모두 */
      if (!has(seg, 'AP를 직접 투자한')) {
        re = /힘\s*(\d+)/g;
        while ((m = re.exec(seg))) {
          var tail = seg.slice(m.index, m.index + 20);
          if (/오를\s*때마다/.test(tail)) continue;
          R.flatS += nv(m[1]);
        }
        re = /민첩(?:성)?\s*(\d+)/g; while ((m = re.exec(seg))) { R.flatD += nv(m[1]); }
        re = /지(?:능|력)\s*(\d+)/g; while ((m = re.exec(seg))) { R.flatI += nv(m[1]); }
        re = /(?:행운|(?<![가-힣])운)\s*(\d+)/g; while ((m = re.exec(seg))) { R.flatL += nv(m[1]); }
      }
      re = /캐릭터의 레벨이 (\d+) 오를 때마다 힘 (\d+) 증가/g;
      while ((m = re.exec(seg))) { R.flatS += Math.floor(R.level / nv(m[1])) * nv(m[2]); }
      /* 보스 데미지 */
      /* v203 — 「보스 공격 시 데미지 N%」 (예: 카데나 퀵서비스 마인드 Ⅱ) 도 받아요 — 종전엔 「보스 몬스터」만 받아 누락 */
      re = /보스(?: 몬스터)?(?: 공격 시)? 데미지(?:가|의)?\s*(\d+(?:\.\d+)?)\s*%\s*(?!\s*감소)(?:증가|[,\s|]|$)/g;
      while ((m = re.exec(seg))) { R.boss += nv(m[1]); }
      /* 방어율 무시 (스탯 문장) — 「방어율 무시 N% 증가」 꼴만 고정 방무로 더한다 */
      re = /(?:몬스터의?\s*)?방어율\s*무시\s*(\d+(?:\.\d+)?)\s*%\s*(?!\s*감소)(?:증가|[,\s|]|$)/g;
      while ((m = re.exec(seg))) { R.ignoreAdd += nv(m[1]); R.ignList.push(nv(m[1])); }
      /* 「(몬스터의 물리/마법) 방어율 N% (추가) 무시」 = 방무 스킬 — 실측 보정(0.882) */
      re = /(?:몬스터의?\s*)?(?:(?:물리|마법)\s*)?방어율(?:을)?\s*(?:무시\s*)?(\d+(?:\.\d+)?)\s*%\s*(?:추가\s*)?무시/g;
      while ((m = re.exec(seg))) { R.compIgnore += nv(m[1]) * IGN_SKILL_K; }
      /* 크리티컬 확률 */
      re = /(?<!추가 )크리티컬 확률\s*(\d+(?:\.\d+)?)\s*%(?:가)?\s*(?!\s*감소)(?:증가|[,\s|]|$)/g;
      while ((m = re.exec(seg))) { R.crit += nv(m[1]); }
      /* 크리티컬 데미지 */
      re = /크리티컬 데미지\s*(\d+(?:\.\d+)?)\s*%\s*(?!\s*감소)(?:증가|[,\s|]|$)/g;
      while ((m = re.exec(seg))) { R.cd += nv(m[1]); }
      /* v200 — 아케인포스 · 어센틱포스 (윈터 파워업 · 길드 특별한 힘 등 패시브/이벤트 스킬 효과) */
      re = /아케인포스\s*(\d+)\s*증가/g; while ((m = re.exec(seg))) { R.arcForce += nv(m[1]); }
      re = /어센틱포스\s*(\d+)\s*증가/g; while ((m = re.exec(seg))) { R.autForce += nv(m[1]); }
      /* 공격력/마력 % */
      re = /공격력과 마력\s*(\d+(?:\.\d+)?)\s*%/g;
      while ((m = re.exec(seg))) { R.atkPct += nv(m[1]); }
      re = /^공격력\s*\+(\d+(?:\.\d+)?)\s*%/g;
      while ((m = re.exec(seg))) { R.atkPct += nv(m[1]); }
      /* 공격력 고정 — 「공격력 20, 마력 20」「공격력/마력 20 증가」「공격력 30, 마력 30 증가」「공격력, 마력 30 증가」 */
      re = /공격력\s*(?:\/\s*마력|과 마력|,\s*마력)?\s*(\d+)(?!\s*%)\s*(?:증가|,|$)/g;
      while ((m = re.exec(seg))) { R.atkFlat += nv(m[1]); }
      re = /(?:^|[, |/])마력\s*(\d+)(?!\s*%)\s*(?:증가|,|$)/g;
      while ((m = re.exec(seg))) { R.magFlat += nv(m[1]); }
      /* 일반 데미지 */
      re = /(?<!보스 몬스터 )(?<!공격 시 )(?<!최종 )(?<!크리티컬 )데미지\s*(\d+(?:\.\d+)?)\s*%\s*(?!\s*감소)(?:증가|[,\s|]|$)/g;
      while ((m = re.exec(seg))) {
        var preD = seg.slice(0, m.index), cutD = Math.max(preD.lastIndexOf(','), preD.lastIndexOf('|'), preD.lastIndexOf('['), preD.lastIndexOf(']'));
        var tailD = preD.slice(cutD + 1).trim();
        if (tailD !== '' && !/[:：]$/.test(tailD)) continue;
        R.dmg += nv(m[1]);
      }
      /* 최종 데미지 — 곱연산 */
      re = /최종 데미지(?:가|의|율)?\s*(\d+(?:\.\d+)?)\s*%\s*(?!\s*감소)(?:증가|상승|[,\s|]|$)/g;
      while ((m = re.exec(seg))) {
        var preF = seg.slice(Math.max(0, m.index - 14), m.index);
        if (/(?:의|공격|스킬)\s*$/.test(preF)) continue;
        R.fdList.push(nv(m[1]));
        /* v250 — 해방 무기 영구 최종뎀(CP_SKILL_KEEP 스킬)은 환산 축에도 별도로 기록 */
        if (src && CP_SKILL_KEEP[String(src).trim()]) R.fdKeepList.push(nv(m[1]));
      }
      /* HP — 「최대 HP/MP 1000 증가」「최대 HP 및 최대 MP 30% 증가」 포함 */
      re = /최대 HP(?:\s*(?:\/|및)\s*(?:최대\s*)?MP)?\s*(\d+)\s*증가/g; while ((m = re.exec(seg))) { R.hpFlat += nv(m[1]); }
      re = /최대 HP(?:\s*(?:\/|및)\s*(?:최대\s*)?MP)?\s*(\d+(?:\.\d+)?)\s*%\s*증가/g; while ((m = re.exec(seg))) { R.hpPct += nv(m[1]); }
      re = /일반 몬스터 공격 시 데미지\s*(\d+(?:\.\d+)?)\s*%\s*증가/g; while ((m = re.exec(seg))) { R.normal += nv(m[1]); }
    }

    function parseSkills(R) {
      var list = R.recon.skills || [];
      for (var i = 0; i < list.length; i++) {
        var sk = list[i] || {};
        var nm = String(sk.n || '').trim();
        var eff = String(sk.e || '');
        if (!nm || !eff) continue;
        var ex = EXCLUDED[R.cls];
        if (R._cpMode && !CP_SKILL_KEEP[nm]) continue;   /* v197 — 전투력(CP) 공식은 스킬로 얻은 스탯을 제외해요(공식 예외만 포함) */
        if (ex && ex[nm] && nm !== '마스터 오브 더 소드') continue;
        if (DYN_COMBO[nm]) continue;
        if (nm === '그란디스 여신의 축복' && R.cls !== '카이저') continue;   /* 패시브 효과는 카이저 전용 */
        /* 메이플 용사 / 시그너스 나이츠 — AP 투자분 % */
        var am = /AP를\s*직접\s*투자한\s*(?:모든\s*)?능력치\s*(\d+(?:\.\d+)?)\s*%\s*증가/.exec(eff);
        if (am) R.apPct = nv(am[1]) / 100;
        /* [패시브 효과 : ...] */
        var segs = [], re = /\[패시브 효과\s*:\s*([^\]]+)\]/g, m;
        while ((m = re.exec(eff))) segs.push(m[1]);
        if (segs.length) {
          for (var s2 = 0; s2 < segs.length; s2++) parseSeg(segs[s2], R, nm);
        }
        var active = false;
        for (var h = 0; h < ACTIVE_HINT.length; h++) if (has(eff, ACTIVE_HINT[h])) { active = true; break; }
        if (!segs.length && !active) {
          var txt = eff;
          if (/[가-힣A-Za-z0-9]+\s*(?:VI|II|Ⅲ)\s*의\s*데미지/.test(txt)) continue;
          if (has(txt, '의 최종 데미지') && txt.indexOf('최종 데미지') !== 0) continue;
          if (txt.indexOf('최종 데미지') === 0 && (has(txt, '라이징 선') || has(txt, '폴링 문'))) {
            var mm = /라이징 선\s*:\s*최종 데미지\s*(\d+)%/.exec(txt);
            if (mm) R.fdList.push(nv(mm[1]));
            continue;
          }
          parseSeg(txt, R, nm);
        }
      }
    }

    function newR(d) {
      var basic = d.basic || {};
      return { recon: d.recon || {}, cls: String(basic.character_class || '').trim(),
        world: String(basic.world_name || ''), level: nv(basic.character_level),
        flatS: 0, flatD: 0, flatI: 0, flatL: 0, flatAll: 0, pctS: 0, pctD: 0, pctI: 0, pctL: 0, allPct: 0,
        exS: 0, exD: 0, exI: 0, exL: 0, exStat: 0, exUC_S: 0, exUC_D: 0, exUC_I: 0, exUC_L: 0, exUC_All: 0, exUC_Atk: 0,
        atkFlat: 0, atkPct: 0, atkFlatEx: 0, magFlat: 0, magPct: 0, magFlatEx: 0,
        dmg: 0, boss: 0, cd: 0, crit: 0, ignoreAdd: 0, compIgnore: 0, ignList: [], critRate: 0, fdList: [], fdKeepList: [], normal: 0,
        hpFlat: 0, hpPct: 0, buffDur: 0, apPct: 0, ap: [0, 0, 0, 0], arcForce: 0, autForce: 0, _src: {} };
    }

    /* 페이로드 슬림 아이템(잠재 줄 포함) 총합 → 잠재 파싱 */
    function addItemPot(s, R) {
      if (!s) return;
      var m;
      if ((m = /보스 몬스터\s*(?:공격 시\s*)?데미지\s*\+?([\d.]+)%/.exec(s))) { R.boss += nv(m[1]); return; }
      if ((m = /몬스터 방어율 무시\s*\+?([\d.]+)%/.exec(s)) || (m = /^방어율 무시\s*\+?([\d.]+)%/.exec(s))) { R.ignoreAdd += nv(m[1]); R.ignList.push(nv(m[1])); return; }
      if ((m = /^데미지\s*\+([\d.]+)%/.exec(s))) { R.dmg += nv(m[1]); return; }
      if ((m = /크리티컬 데미지\s*\+([\d.]+)%/.exec(s))) { R.cd += nv(m[1]); return; }
      if ((m = /크리티컬 확률\s*\+([\d.]+)%/.exec(s))) { R.crit += nv(m[1]); return; }
      if ((m = /^올스탯\s*\+([\d.]+)%/.exec(s))) { R.allPct += nv(m[1]); return; }
      if ((m = /^올스탯\s*\+([\d.]+)$/.exec(s))) { R.flatAll += nv(m[1]); return; }
      if ((m = /^(STR|DEX|INT|LUK)\s*\+([\d.]+)%/.exec(s))) { R['pct' + m[1][0]] += nv(m[2]); return; }
      if ((m = /^(STR|DEX|INT|LUK)\s*\+([\d.]+)$/.exec(s))) { R['flat' + m[1][0]] += nv(m[2]); return; }
      if ((m = /^공격력\s*\+([\d.]+)%/.exec(s))) { R.atkPct += nv(m[1]); return; }
      if ((m = /^마력\s*\+([\d.]+)%/.exec(s))) { R.magPct += nv(m[1]); return; }
      if ((m = /^공격력\s*\+([\d.]+)$/.exec(s))) { R.atkFlat += nv(m[1]); return; }
      if ((m = /^마력\s*\+([\d.]+)$/.exec(s))) { R.magFlat += nv(m[1]); return; }
      if ((m = /캐릭터 기준 9레벨 당 (STR|DEX|INT|LUK) \+(\d+)/.exec(s))) { R['flat' + m[1][0]] += Math.floor(R.level / 9) * nv(m[2]); return; }
      if ((m = /^최대 HP\s*\+([\d.]+)%/.exec(s))) { R.hpPct += nv(m[1]); return; }
      if ((m = /^최대 HP\s*\+([\d.]+)$/.exec(s))) { R.hpFlat += nv(m[1]); return; }
    }

    /* ══ v197 — 칭호 자동 선택 (보스 세팅) ══════════════════════════════════
     *  칭호 프리셋은 rec.titles {"0": 현재 장착, "1"~"3": title_preset1~3} 로 내려와요.
     *  장착 칭호(title_no=0)는 사냥용 이벤트 칭호일 수 있어서, 보스 세팅 계산에는
     *  내용(보공·공격력·올스탯·크뎀·방무)을 채점해 가장 좋은 칭호를 자동으로 씁니다.
     *  (프리셋 선택 UI 에서 칭호를 직접 고르면 그 번호가 우선해요) */
    function titleParse(txt) {
      var o = { flatAll: 0, hpFlat: 0, atkFlat: 0, boss: 0, ignoreAdd: 0, cd: 0, atkPct: 0, ignList: [] };
      var td = String(txt || ''); var m, reT;
      reT = /올스탯\s*\+(\d+)/g; while ((m = reT.exec(td))) o.flatAll += nv(m[1]);
      reT = /최대 HP(?:\/최대 MP|\/MP)?\s*\+(\d+)/g; while ((m = reT.exec(td))) o.hpFlat += nv(m[1]);
      reT = /공격력\s*\/\s*마력\s*\+?\s*(\d+)/g; while ((m = reT.exec(td))) o.atkFlat += nv(m[1]);
      reT = /보스 몬스터 데미지\s*\+?\s*(\d+)%/g; while ((m = reT.exec(td))) o.boss += nv(m[1]);
      reT = /(?:방어율 무시|몬스터 방어율 무시)\s*\+?\s*(\d+)%/g; while ((m = reT.exec(td))) { o.ignoreAdd += nv(m[1]); o.ignList.push(nv(m[1])); }
      reT = /크리티컬 데미지\s*\+?\s*(\d+)%/g; while ((m = reT.exec(td))) o.cd += nv(m[1]);
      reT = /공격력\s*\+?\s*(\d+)%/g; while ((m = reT.exec(td))) o.atkPct += nv(m[1]);
      return o;
    }
    function titleScore(o) {
      return o.boss * 4 + o.atkFlat * 3 + o.cd * 2 + o.flatAll * 1.5 + o.ignoreAdd * 1 + o.atkPct * 8;
    }
    function bestTitleNo(rec) {
      var titles = (rec || {}).titles || {};
      var best = 0, bestS = -1;
      Object.keys(titles).forEach(function (k) {
        var t = titles[k] || {};
        if (!t.d) return;
        var sc = titleScore(titleParse(t.d));
        if (sc > bestS) { bestS = sc; best = nv(k); }
      });
      return best;
    }

    /* v203 — 세트 옵션 내장 표(전직업 공통). 넥슨 set-effect 는 「현재 장착 프리셋」 기준이라,
     *  보스 프리셋(P2)에만 있는 세트(예: 여명의 보스 세트 2셋 — 장착이 사냥 P3면 응답에 아예 없음)는
     *  API 목록에 없어요. SET_DEF 에 있는 세트는 아래 공식 옵션표로 개수를 다시 세어 적용해요. */
    var SET_OPT_FALLBACK = {
      '여명의 보스 세트': [
        [2, '올스탯 +10, 최대 HP +250, 공격력 +10, 마력 +10, 보스 몬스터 데미지 +10%'],
        [3, '올스탯 +10, 최대 HP +250, 공격력 +10, 마력 +10'],
        [4, '올스탯 +10, 최대 HP +250, 공격력 +10, 마력 +10, 방어력 +100, 몬스터 방어율 무시 +10%']],
      '칠흑의 보스 세트': [
        [2, '올스탯 +10, 최대 HP +250, 공격력 +10, 마력 +10, 보스 몬스터 데미지 +10%'],
        [3, '올스탯 +10, 최대 HP +250, 공격력 +10, 마력 +10, 방어력 +250, 몬스터 방어율 무시 +10%'],
        [4, '올스탯 +15, 최대 HP +375, 공격력 +15, 마력 +15, 크리티컬 데미지 +5%'],
        [5, '올스탯 +15, 최대 HP +375, 공격력 +15, 마력 +15, 보스 몬스터 데미지 +10%'],
        [6, '올스탯 +15, 최대 HP +375, 공격력 +15, 마력 +15, 몬스터 방어율 무시 +10%'],
        [7, '올스탯 +15, 최대 HP +375, 공격력 +15, 마력 +15, 크리티컬 데미지 +5%'],
        [8, '올스탯 +15, 최대 HP +375, 공격력 +15, 마력 +15, 보스 몬스터 데미지 +10%'],
        [9, '올스탯 +15, 최대 HP +375, 공격력 +15, 마력 +15, 크리티컬 데미지 +5%'],
        [10, '올스탯 +20, 최대 HP +500, 공격력 +20, 마력 +20, 보스 몬스터 데미지 +10%']],
      '보스 장신구 세트': [
        [3, '올스탯 +10, 최대 HP +5%, 최대 MP +5%, 공격력 +5, 마력 +5'],
        [5, '올스탯 +10, 최대 HP +5%, 최대 MP +5%, 공격력 +5, 마력 +5'],
        [7, '올스탯 +10, 공격력 +10, 마력 +10, 방어력 +80, 몬스터 방어율 무시 +10%'],
        [9, '올스탯 +15, 공격력 +10, 마력 +10, 방어력 +100, 보스 몬스터 데미지 +10%']],
      '에테르넬 세트': [
        [2, '최대 HP +2500, 최대 MP +2500, 공격력 +40, 마력 +40, 보스 몬스터 데미지 +10%'],
        [3, '올스탯 +50, 공격력 +40, 마력 +40, 방어력 +600, 보스 몬스터 데미지 +10%'],
        [4, '최대 HP +15%, 최대 MP +15%, 공격력 +40, 마력 +40, 보스 몬스터 데미지 +10%'],
        [5, '공격력 +40, 마력 +40, 몬스터 방어율 무시 +20%'],
        [6, '공격력 +40, 마력 +40, 보스 몬스터 데미지 +15%'],
        [7, '올스탯 +50, 최대 HP +2500, 최대 MP +2500, 공격력 +40, 마력 +40, 보스 몬스터 데미지 +15%'],
        [8, '공격력 +40, 마력 +40, 보스 몬스터 데미지 +15%']],
      '아케인셰이드 세트': [
        [2, '공격력 +30, 마력 +30, 보스 몬스터 데미지 +10%'],
        [3, '공격력 +30, 마력 +30, 방어력 +400, 몬스터 방어율 무시 +10%'],
        [4, '올스탯 +50, 공격력 +35, 마력 +35, 보스 몬스터 데미지 +10%'],
        [5, '최대 HP +2000, 최대 MP +2000, 공격력 +40, 마력 +40, 보스 몬스터 데미지 +10%'],
        [6, '최대 HP +30%, 최대 MP +30%, 공격력 +30, 마력 +30'],
        [7, '공격력 +30, 마력 +30, 몬스터 방어율 무시 +10%']]
    };
    /* 세트 옵션 한 줄을 R 에 반영 */
    function addSetOpt(o, R) {
      var mm;
      var re1 = /올스탯\s*\+(\d+)%/g; while ((mm = re1.exec(o))) R.allPct += nv(mm[1]);
      var re2 = /올스탯\s*\+(\d+)(?!%)/g; while ((mm = re2.exec(o))) R.flatAll += nv(mm[1]);
      var re3 = /공격력\s*\+(\d+)(?!%)/g; while ((mm = re3.exec(o))) R.atkFlat += nv(mm[1]);
      var re4 = /마력\s*\+(\d+)(?!%)/g; while ((mm = re4.exec(o))) R.magFlat += nv(mm[1]);
      var re5 = /보스 몬스터 데미지\s*\+(\d+)%/g; while ((mm = re5.exec(o))) R.boss += nv(mm[1]);
      var re6 = /방어율 무시\s*\+(\d+)%/g; while ((mm = re6.exec(o))) { R.ignoreAdd += nv(mm[1]); R.ignList.push(nv(mm[1])); }
      var re7 = /크리티컬 데미지\s*\+(\d+)%/g; while ((mm = re7.exec(o))) R.cd += nv(mm[1]);
      var re8 = /최대 HP\s*\+(\d+)%/g; while ((mm = re8.exec(o))) R.hpPct += nv(mm[1]);
      var re9 = /^최대 HP\s*\+(\d+)/g; while ((mm = re9.exec(o))) R.hpFlat += nv(mm[1]);
    }
    function build(d, combo, opts) {
      var CP_ONLY = !!(opts && opts.cp);   /* v197 — 전투력 전용 카드(스킬·링크 스탯 제외, 길드는 v198부터 포함) */
      var CP_BASE = CP_ONLY && !!(opts && opts.cpBase);   /* v198 — v197의 「노버프 기본 전투력」 재현(길드 패시브까지 제외) */
      var NO_GUILD = !!(opts && opts.noGuild);            /* v229 — 제논 cpBase 카드(환산 카드에서 길드만 제외) */
      var rec = d.recon || {};
      var R = newR(d); R._cpMode = CP_ONLY;
      var eq = d.equip || {};
      var eqNo = nv(combo && combo.eq) || nv(eq.equipped_no) || nv(eq.preset_no) || 1;
      var items = (eq.presets && eq.presets[String(eqNo)]) || (eq.presets && eq.presets[eqNo]) || eq.item_equipment || [];
      /* v229 — 같은 슬롯 아이템 중복 제거(전 직업 공통). 제로는 API 프리셋에 「보조무기」가 둘(라피스·아스트라 아워글라스)
       *  내려와 둘 다 더하면 공격력·보공이 과대해져요(경광등 카드 공격력 13,207 vs 스탯창 10,869 · 보공 644 vs 452).
       *  게임은 슬롯당 한 개만 반영하므로 같은 slot 은 첫 번째만 남겨요(중복이 없으면 배열 그대로).
       *  v230 — 제로 쌍검(라피스·라즐리) 보정: 게임·전투력 공식은 쌍검 보조(라피스)의 「기본 스탯」을 공 1·힘 1 만 반영하고
       *  (기본 공격력·힘·보공·방무 등 제외, 잠재·추가옵션은 반영 — 인벤 「제로 무기 정리」 · maplestorywiki Combat Power
       *  “For Zero, the basic stats of the secondary weapon … are excluded”), 일반 보조무기(아워글라스)는 쌍검과 같은 슬롯으로
       *  반영되지 않아요. → 제로는 「보조무기」 중 라피스(쌍검 보조)만 남기고, 그 total 을 {attack_power:1, str:1} 로 바꿔요.
       *  (실측: 엔료 전투력 950.7M → 696.2M vs maplescouter 685.1M +1.3% · 백숙먹는제로 169.5M → 127.4M vs 128.4M −0.7%) */
      var _zeroPair = null;
      if (R.cls === '제로') {
        for (_ds = 0; _ds < items.length; _ds++) {
          var _zit = items[_ds] || {};
          if (String(_zit.slot || '') === '보조무기' && String(_zit.name || '').indexOf('라피스') >= 0) { _zeroPair = _zit; break; }
        }
      }
      var _seenSlot = {}, _dedup = [], _ds;
      for (_ds = 0; _ds < items.length; _ds++) {
        var _it0 = items[_ds] || {};
        var _slt = String(_it0.slot || '');
        if (_zeroPair && _slt === '보조무기' && _it0 !== _zeroPair) continue;
        if (_slt && _seenSlot[_slt]) continue;
        if (_slt) _seenSlot[_slt] = 1;
        _dedup.push(_it0);
      }
      items = _dedup;
      var i, k, m, it, t;
      var KEYS = [['str', 'flatS'], ['dex', 'flatD'], ['int', 'flatI'], ['luk', 'flatL'], ['all_stat', 'allPct'],
        ['attack_power', 'atkFlat'], ['magic_power', 'magFlat'], ['boss_damage', 'boss'], ['damage', 'dmg'],
        ['ignore_monster_armor', 'ignoreAdd'], ['max_hp', 'hpFlat']];
      for (i = 0; i < items.length; i++) {
        it = items[i] || {}; t = it.total || {};
        if (_zeroPair && it === _zeroPair) t = { attack_power: 1, str: 1 };   /* v230 — 제로 쌍검 보조 기본 스탯 제외(공1·힘1) */
        for (k = 0; k < KEYS.length; k++) { R[KEYS[k][1]] += nv(t[KEYS[k][0]]); if (KEYS[k][1] === 'ignoreAdd' && nv(t[KEYS[k][0]])) R.ignList.push(nv(t[KEYS[k][0]])); }
        var exo = it.exc || {};
        R.flatS += nv(exo.str); R.flatD += nv(exo.dex); R.flatI += nv(exo.int); R.flatL += nv(exo.luk);
        R.atkFlat += nv(exo.attack_power); R.magFlat += nv(exo.magic_power);
        /* 잠재 줄 (p1~p3 · q1~q3) */
        var pk = ['p1', 'p2', 'p3', 'q1', 'q2', 'q3'];
        for (k = 0; k < pk.length; k++) if (it[pk[k]]) addItemPot(String(it[pk[k]]), R);
      }
      /* 세트 효과 — v197: 세트 개수를 인게임 «장착 프리셋»(API total_set_count)이 아니라
       *  이 조합의 장비 프리셋 아이템에서 다시 세요. 장착이 사냥 P1 이면 API 개수는 사냥 기준이라
       *  보스 P2 의 세트(예: 여명 3셋)를 놓쳐요. 이름 기반 setCounts 로 조합 장비 기준 재계산하고,
       *  SET_DEF 에 없는 세트(도전자·쁘띠 블러드 등 장착과 무관한 고정 세트)만 API 개수를 그대로 써요. */
      var sets = rec.sets || [];
      var _sNames = [];
      for (var sj = 0; sj < sets.length; sj++) if (sets[sj] && sets[sj].n) _sNames.push(String(sets[sj].n));
      var _sCntB = null;
      try { if (global.CP36 && global.CP36.setCounts && _sNames.length) _sCntB = global.CP36.setCounts(items, _sNames); } catch (eSC) { _sCntB = null; }
      for (var si = 0; si < sets.length; si++) {
        var se = sets[si] || {}; var cnt = nv(se.c);
        /* v197 — 세트 개수는 «이 조합의 장비 프리셋 아이템»에서만 다시 센다(장착 프리셋 보지 않음).
         *  SET_DEF 에 없는 세트만 API 개수(고정 세트: 도전자·에스페라 등)를 그대로 써요. */
        if (_sCntB && se.n && _sCntB[se.n] != null) cnt = _sCntB[se.n];
        var opts = se.o || [];
        for (var oi = 0; oi < opts.length; oi++) {
          var oc = nv(opts[oi][0]), o = String(opts[oi][1] || '');
          if (oc > cnt) continue;
          if (o.indexOf('[피의 갈망') >= 0 || o.indexOf('스킬 사용 가능') >= 0) continue;
          var mm;
          var re1 = /올스탯\s*\+(\d+)%/g; while ((mm = re1.exec(o))) R.allPct += nv(mm[1]);
          var re2 = /올스탯\s*\+(\d+)(?!%)/g; while ((mm = re2.exec(o))) R.flatAll += nv(mm[1]);
          var re3 = /공격력\s*\+(\d+)(?!%)/g; while ((mm = re3.exec(o))) R.atkFlat += nv(mm[1]);
          var re4 = /마력\s*\+(\d+)(?!%)/g; while ((mm = re4.exec(o))) R.magFlat += nv(mm[1]);
          var re5 = /보스 몬스터 데미지\s*\+(\d+)%/g; while ((mm = re5.exec(o))) R.boss += nv(mm[1]);
          var re6 = /방어율 무시\s*\+(\d+)%/g; while ((mm = re6.exec(o))) { R.ignoreAdd += nv(mm[1]); R.ignList.push(nv(mm[1])); }
          var re7 = /크리티컬 데미지\s*\+(\d+)%/g; while ((mm = re7.exec(o))) R.cd += nv(mm[1]);
          var re8 = /최대 HP\s*\+(\d+)%/g; while ((mm = re8.exec(o))) R.hpPct += nv(mm[1]);
          var re9 = /^최대 HP\s*\+(\d+)/g; while ((mm = re9.exec(o))) R.hpFlat += nv(mm[1]);
        }
      }
      /* v203 — API set-effect 목록에 없는 세트도 보스 프리셋 아이템에서 개수를 다시 세어 내장 옵션표로 반영.
       *  (여명의 보스 세트 등 — 장착 프리셋에 그 세트가 없으면 API 응답에 아예 빠져요. 전직업 공통) */
      try {
        if (global.CP36 && global.CP36.SET_DEF && global.CP36.setCounts) {
          var _defsF = global.CP36.SET_DEF;
          for (var _diF = 0; _diF < _defsF.length; _diF++) {
            var _dF = _defsF[_diF] || {}; var _kF = String(_dF.key || '');
            if (!_kF || !SET_OPT_FALLBACK[_kF]) continue;
            var _inApiF = false;
            for (var _siF = 0; _siF < sets.length; _siF++) {
              var _nF = String((sets[_siF] || {}).n || '');
              if (_dF.kind === 'prefix' ? _nF.indexOf(_kF) === 0 : _nF === _kF) { _inApiF = true; break; }
            }
            if (_inApiF) continue;
            var _cF = 0;
            try { var _cntF = global.CP36.setCounts(items, [_kF]); _cF = nv(_cntF && _cntF[_kF]); } catch (eCntF) { _cF = 0; }
            if (!(_cF > 0)) continue;
            var _optF = SET_OPT_FALLBACK[_kF];
            for (var _oiF = 0; _oiF < _optF.length; _oiF++) {
              if (nv(_optF[_oiF][0]) > _cF) continue;
              addSetOpt(String(_optF[_oiF][1] || ''), R);
            }
          }
        }
      } catch (eFB) {}
      /* ══ v209 — 캐시장비(온라인 옷·마스터라벨·코디 세트) 개별 스탯 옵션 ══════════════
       *  · character/cashitem-equipment 의 cash_item_option(올스탯 30 · 공/마 30 · HP/MP 1500 …)은
       *    item-equipment · set-effect 어디에도 없어서 종전 RECON·CP 에서 빠져 있었어요.
       *  · 세트 효과(마스터 어밴든·에스페라·소멸의 여로 등)는 character/set-effect → rec.sets 로 이미 들어와요.
       *    여기서 또 더하지 않아요(이중 합산 금지).
       *  · 마스터라벨 플러스(전투 플러스)는 character/other-stat → rec.other 로 이미 들어와요(여기서 안 더함).
       *  · 옵션 유효기간(exp)이 지난 아이템은 건너뜁니다(서버가 이미 걸렀어도 이중 방어).
       *  · v210 — 전투력(CP, CP_ONLY) 카드에는 넣지 않아요. 인게임 전투력은 캐시장비 개별 옵션을 빼고 계산돼요:
       *    2026-12-25 01:41 maplescouter 뢰잔 전투력 120,985,640 = 캐시 제외 v208 120,985,187(−0.0004%),
       *    캐시 포함 v209 123,293,698 은 +1.91% 과대. 넥슨 API final_stat 전투력 대조(다꺼 +0.58% vs +1.95%)도 같아요.
       *    환산·헥사환산에는 그대로 들어가요(같은 시각 사이트 환산 51,061 = v209 51,061, 0.00%).
       *  · 유니온 챔피언 휘장(아래 rec.champion)은 CP에도 유지해요 — API final_stat 전투력 대조에서
       *    포함이 맞았어요(다꺼 +0.58% vs 휘장 제외 −8.27% · 아델 −2.65% vs −12.92%). */
      var csh = CP_ONLY ? null : (rec.cash || null);
      if (csh && csh.items && csh.items.length) {
        for (i = 0; i < csh.items.length; i++) {
          var cit = csh.items[i] || {};
          var cexp = String(cit.exp || '');
          if (cexp) { var cexpT = Date.parse(cexp); if (isFinite(cexpT) && cexpT <= Date.now()) continue; }
          var cops = cit.opt || [];
          for (k = 0; k < cops.length; k++) {
            var ck = String(cops[k][0] || '').toUpperCase(), cv = nv(cops[k][1]);
            if (!cv) continue;
            if (ck === 'STR') R.flatS += cv; else if (ck === 'DEX') R.flatD += cv;
            else if (ck === 'INT') R.flatI += cv; else if (ck === 'LUK') R.flatL += cv;
            else if (ck === 'HP') R.hpFlat += cv; else if (ck === 'MP') R.mpFlat = (R.mpFlat || 0) + cv;
            else if (ck === 'ATK') R.atkFlat += cv; else if (ck === 'MAG') R.magFlat += cv;
          }
        }
      }
      /* ══ v209 — 유니온 챔피언 휘장(user/union-champion) ══════════════════════════
       *  · 공식: 「챔피언으로 등록된 캐릭터만 휘장 능력치 반영」 — 백엔드가 등록 캐릭터일 때만 on=true 로 내려줘요.
       *    (챌린저스 월드는 유니온 챔피언 불가 → API 빈 배열 → on=false)
       *  · 등급별 휘장 누적 합산 문장(올스탯·HP/MP·공/마·보공·크뎀·방무)을 parseSeg 로 읽어요. */
      var chp = rec.champion || null;
      if (chp && chp.on) {
        var cst = chp.stats || [];
        for (i = 0; i < cst.length; i++) parseSeg(String(cst[i] || ''), R, 'champion');
      }
      /* 어빌리티 */
      var ab = d.ability || {};
      var abNo = nv(combo && combo.ab) || nv(ab.equipped_no) || nv(ab.no) || 1;
      var abRows = ((ab['ability_preset_' + abNo] || {}).ability_info) || ab.ability_info || [];
      for (i = 0; i < abRows.length; i++) {
        var v = String((abRows[i] || {}).ability_value || '');
        if ((m = /보스 몬스터.*데미지\s*(\d+)% 증가/.exec(v))) R.boss += nv(m[1]);
        if ((m = /상태 이상에 걸린 대상 공격 시 데미지\s*(\d+)% 증가/.exec(v))) R.dmg += nv(m[1]);
        if ((m = /크리티컬 확률\s*(\d+)%/.exec(v))) R.crit += nv(m[1]);
        if ((m = /크리티컬 데미지\s*(\d+)%/.exec(v))) R.cd += nv(m[1]);
        if ((m = /공격력\s*(\d+) 증가/.exec(v))) R.atkFlat += nv(m[1]);
        if ((m = /마력\s*(\d+) 증가/.exec(v))) R.magFlat += nv(m[1]);
        if ((m = /모든 능력치\s*(\d+) 증가/.exec(v))) R.flatAll += nv(m[1]);
        var reAb = /(STR|DEX|INT|LUK)\s*(\d+) 증가/g;
        while ((m = reAb.exec(v))) R['flat' + m[1][0]] += nv(m[2]);
        if ((m = /버프 스킬의 지속 시간\s*(\d+)% 증가/.exec(v))) R.buffDur += nv(m[1]);
      }
      /* 하이퍼 스탯 */
      var hy = (rec.hyper || {}); var hyNo = nv(combo && combo.hp) || nv(hy.no) || 1;
      var hrows = (hy.p && (hy.p[String(hyNo)] || hy.p[Number(hyNo)])) || [];
      for (i = 0; i < hrows.length; i++) {
        var hr = hrows[i] || {}; var stn = String(hr.t || ''), lv = nv(hr.l);
        if (!lv) continue;
        var nums = String(hr.i || '').match(/[\d.]+/); var val = nums ? Number(nums[0]) : 0;
        if (stn === 'STR' || stn === 'DEX' || stn === 'INT' || stn === 'LUK') R['ex' + stn[0]] += val;
        else if (stn === '크리티컬 데미지') R.cd += val;
        else if (stn === '방어율 무시') { R.ignoreAdd += val; R.ignList.push(val); }
        else if (stn === '데미지') R.dmg += val;
        else if (stn === '보스 몬스터 공격 시 데미지 증가') R.boss += val;
        else if (stn === '공격력/마력') { R.atkFlatEx += val; R.magFlatEx += val; }
        else if (stn === '일반 몬스터 공격 시 데미지 증가') R.normal += val;
        /* v239 — 하이퍼스탯 누락 보완: 아케인포스(보스컷 포스 배율) · 어센틱포스 · 크리티컬 확률
         *  · 아케인포스: `아케인포스 5 증가` → R.arcForce → out.arcForce = 심볼 합 + 추가 포스.
         *    (뢰잔 보스 P2 아케인포스 Lv.1 +5 누락 → 1450, 검은 마법사 100%·F 반감 → 1455, 110%·반감 해제)
         *  · 어센틱포스: 하이퍼스탯 API(17종)에는 없지만 들어오면 같은 규칙으로 반영.
         *  · 크리티컬 확률: `크리티컬 확률 3% 증가` → R.crit (환산·CP·보스컷 식에는 없는 표시·최적화 축).
         *  · HP(%) 는 `최대 HP N% 증가` 이고 데몬어벤져 HP 주스탯 앵커(calibrated)와 충돌해 제외(별도 재적합 필요).
         *    MP · DF/TF · 상태 이상 내성 · 획득 경험치는 환산·CP·보스컷 식에 쓰이지 않아 그대로 무시해요. */
        else if (stn === '아케인포스') R.arcForce += val;
        else if (stn === '어센틱포스') R.autForce += val;
        else if (stn === '크리티컬 확률') R.crit += val;
      }
      /* 심볼 — v200: k(arc/aut) 가 있으면 아케인·어센틱 포스를 따로 합산해요 */
      var syms = rec.symbols || [];
      var symArc = 0, symAut = 0, symKind = false;
      for (i = 0; i < syms.length; i++) {
        var sy = syms[i] || {};
        R.exS += nv(sy.s); R.exD += nv(sy.d); R.exI += nv(sy.i); R.exL += nv(sy.l); R.hpFlat += nv(sy.hp);
        var syk = String(sy.k || '');
        if (syk) symKind = true;
        if (syk === 'arc') symArc += nv(sy.f);
        else if (syk === 'aut' || syk === 'grand' || syk === 'prime') symAut += nv(sy.f);
      }
      /* 헥사스탯 */
      var hxs = rec.hexastat || [];
      for (i = 0; i < hxs.length; i++) {
        var hc = hxs[i] || {};
        var parts = [[hc.m, hc.ml, HEXA_MAIN], [hc.s1, hc.l1, HEXA_ADD], [hc.s2, hc.l2, HEXA_ADD]];
        for (k = 0; k < parts.length; k++) {
          var kd = hexaKind(parts[k][0]); var hlv = nv(parts[k][1]); var tab = parts[k][2];
          if (kd && hlv >= 0 && hlv <= 10 && tab[kd]) {
            var hv = tab[kd][hlv];
            if (kd === 'stat') R.exStat += hv;
            else if (kd === 'atk') R.atkFlatEx += hv;
            else if (kd === 'cd') R.cd += hv;
            else if (kd === 'boss') R.boss += hv;
            else if (kd === 'ignore') { R.ignoreAdd += hv; R.ignList.push(hv); }
            else if (kd === 'dmg') R.dmg += hv;
          }
        }
      }
      /* other-stat (제네시스 패스 · 챌린저스 아티팩트 · 마스터라벨 플러스 등) */
      var oth = rec.other || [];
      var OM = { 'STR': 'flatS', 'DEX': 'flatD', 'INT': 'flatI', 'LUK': 'flatL', 'HP': 'hpFlat', '공격력': 'atkFlat', '마력': 'magFlat',
        '보스 몬스터 데미지': 'boss', '방어율 무시': 'ignoreAdd', 'STR (+%)': 'pctS', 'DEX (+%)': 'pctD', 'INT (+%)': 'pctI', 'LUK (+%)': 'pctL',
        /* v209 — 아티팩트 '최대 HP (+%)' 누락 보완(데몬어벤져 HP 환산용) */
        '최대 HP (+%)': 'hpPct' };
      for (i = 0; i < oth.length; i++) {
        var og = oth[i] || {}; var sts = og.stats || [];
        for (k = 0; k < sts.length; k++) {
          var snm = String(sts[k].n || ''); var skey = OM[snm];
          if (skey) { R[skey] += nv(sts[k].v); if (skey === 'ignoreAdd') R.ignList.push(nv(sts[k].v)); }
          else if (snm === '버프 지속시간') R.buffDur += nv(sts[k].v);
          /* v209 — 포스는 지금은 0 이지만 들어오면 반영(누락 방지) */
          else if (snm === '아케인포스') R.arcForce += nv(sts[k].v);
          else if (snm === '어센틱포스') R.autForce += nv(sts[k].v);
        }
      }
      /* 칭호 (장착 칭호 — 없으면 0번) */
      var titles = rec.titles || {};
      var ttNo = (combo && combo.tt != null) ? combo.tt : (rec.title_no != null ? rec.title_no : 0);
      var tt = titles[String(ttNo)] || titles['0'] || null;
      if (tt) {
        var _ti = titleParse(tt.d);
        R.flatAll += _ti.flatAll; R.hpFlat += _ti.hpFlat; R.atkFlat += _ti.atkFlat;
        R.boss += _ti.boss; R.cd += _ti.cd; R.atkPct += _ti.atkPct;
        if (_ti.ignoreAdd) {
          R.ignoreAdd += _ti.ignoreAdd;
          for (var _ii = 0; _ii < _ti.ignList.length; _ii++) R.ignList.push(_ti.ignList[_ii]);
        }
      }
      /* 성향 */
      var pr = rec.propensity || {};
      R.ignoreAdd += nv(pr.ch) * 0.1; R.ignList.push(nv(pr.ch) * 0.1);
      R.hpFlat += nv(pr.wil) * 20;
      R.buffDur += nv(pr.sen) * 0.1;
      /* 펫장비 */
      var pets = rec.pet || [];
      for (i = 0; i < pets.length; i++) {
        if (pets[i].t === '공격력') R.atkFlat += nv(pets[i].v);
        else if (pets[i].t === '마력') R.magFlat += nv(pets[i].v);
      }
      /* v202 — 펫 세트 버프(쁘띠 블러드 「피의 갈망」 등) 공/마 — 백엔드가 pet_equipment 에서 유도한 값.
       *  넥슨 set-effect·skill0 가 펫 세트를 간헐 누락해도 세트 펫 종류 수로 계산해요(전직업 공통).
       *  API 가 펫 세트 스킬을 내려줄 땐 백엔드가 비워 두므로 이중 합산되지 않아요. */
      var psets = rec.petset || [];
      for (i = 0; i < psets.length; i++) {
        R.atkFlat += nv(psets[i].atk); R.magFlat += nv(psets[i].mag);
      }

      /* ── 월드 분기 ── */
      var isChall = R.world.indexOf('챌린저스') >= 0;
      var skList = rec.skills || [];
      if (isChall) {
        var tier = CH_TIERS[CH_TIERS.length - 1];
        for (var ti = 0; ti < CH_TIERS.length; ti++) {
          var tn = CH_TIERS[ti][0];
          for (var q = 0; q < skList.length; q++) if (String(skList[q].n || '') === ('챌린저스 ' + tn)) tier = CH_TIERS[ti];
        }
        var hasChallSkill = false, hasBurning = false, burnEff = '';
        for (q = 0; q < skList.length; q++) {
          var nn = String(skList[q].n || '');
          if (nn === '챌린저스' || nn.indexOf('챌린저스 ') === 0) hasChallSkill = true;
          if (nn === '버닝 BEYOND MAX') { hasBurning = true; burnEff = String(skList[q].e || ''); }
        }
        if (hasChallSkill) {
          var tv = tier[1];
          R.atkFlat += tv.atk; R.normal += tv.normal; R.boss += tv.boss; R.ignoreAdd += tv.ignore; R.ignList.push(tv.ignore);
          R.crit += tv.crit; R.cd += tv.cd; R.buffDur += tv.buff; R.flatAll += tv.all; R.hpFlat += tv.hp;
        }
        if (hasBurning) {
          R.flatAll += BURNING.all; R.atkFlat += BURNING.atk; R.boss += BURNING.boss; R.ignoreAdd += BURNING.ignore; R.ignList.push(BURNING.ignore); R.hpFlat += BURNING.hp;
          /* v200 — 버닝 BEYOND MAX 포스 +100/+100. API 스킬 문구에 포스가 생기면 parseSeg 몫과 겹치지 않게 건너뛰어요. */
          if (burnEff.indexOf('아케인포스') < 0) R.arcForce += BURNING.arc;
          if (burnEff.indexOf('어센틱포스') < 0) R.autForce += BURNING.aut;
        }
      } else {
        var ur = rec.union || {};
        var urd = d.union_raider || {};
        /* v195 — 자동 선택된 보스 유니온 프리셋(combo.ur)을 직접 써요. \n         *  recon.union.state_presets 가 비었거나 백엔드 변환에서 깨졌으면 spec 페이로드의\n         *  원본 union_state_stat_preset(점령 프리셋 배열)을 그대로 씁니다 — 장착 유니온은 보지 않아요. */
        var _uNo = nv(combo && combo.ur) || nv(ur.no) || 1;
        var _uBroken = function (arr) { return !arr || !arr.length || /object Object/.test(String((arr[0] || [])[0] || '')); };
        var _uSP = ur.state_presets || [];
        var _uSpec = urd.union_state_stat_preset || [];
        var _uPresets = _uBroken(_uSP) ? _uSpec : _uSP;
        var ustate = _uPresets[_uNo - 1] || _uPresets[_uPresets.length - 1] || [];
        if (_uBroken(ustate)) ustate = [];
        var reU;
        for (i = 0; i < ustate.length; i++) {
          var line = String(ustate[i] || ''); var mm2;
          reU = /(STR|DEX|INT|LUK)\s*(\d+)\s*증가/g; while ((mm2 = reU.exec(line))) R.flatAll += 0; /* 점령은 % 적용 스탯 */
          reU = /(STR|DEX|INT|LUK)\s*(\d+)\s*증가/g; while ((mm2 = reU.exec(line))) R['flat' + mm2[1][0]] += nv(mm2[2]);
          reU = /크리티컬 데미지\s*([\d.]+)%\s*증가/g; while ((mm2 = reU.exec(line))) R.cd += nv(mm2[1]);
          reU = /크리티컬 확률\s*([\d.]+)%\s*증가/g; while ((mm2 = reU.exec(line))) R.crit += nv(mm2[1]);
          reU = /보스 몬스터 공격 시 데미지\s*([\d.]+)%\s*증가/g; while ((mm2 = reU.exec(line))) R.boss += nv(mm2[1]);
          reU = /방어율 무시\s*([\d.]+)%\s*증가/g; while ((mm2 = reU.exec(line))) { R.ignoreAdd += nv(mm2[1]); R.ignList.push(nv(mm2[1])); }
          reU = /공격력\s*(\d+)\s*증가/g; while ((mm2 = reU.exec(line))) R.atkFlat += nv(mm2[1]);
          reU = /버프 지속시간\s*([\d.]+)%\s*증가/g; while ((mm2 = reU.exec(line))) R.buffDur += nv(mm2[1]);
        }
        var rlist = (ur.raider_presets && ur.raider_presets[_uNo - 1]) || [];
        if (!rlist.length) rlist = (ur.raider && ur.raider.length) ? ur.raider : (urd.union_raider_stat || []);
        if (rlist && rlist.length && typeof rlist[0] === 'object') rlist = [];
        for (i = 0; i < rlist.length; i++) {
          var rl = String(rlist[i] || ''); var mm3;
          /* v209 — 'STR, DEX, LUK N 증가' 는 단일 스탯 정규식이 'LUK N' 을 한 번 더 잡아 LUK 을 이중 합산했어요.
           *  3스탯 줄을 먼저 따로 더하고, 그 구간을 지운 줄(rlNo3)에만 단일 스탯 정규식을 돌립니다. */
          var rlNo3 = rl.replace(/(?:STR|DEX|INT|LUK)\s*,\s*(?:STR|DEX|INT|LUK)\s*,\s*(?:STR|DEX|INT|LUK)\s*\d+\s*증가/g, function (seg) {
            var m3 = /(\d+)\s*증가/.exec(seg), v3 = m3 ? nv(m3[1]) : 0;
            R.exUC_S += v3; R.exUC_D += v3; R.exUC_L += v3;
            return '';
          });
          reU = /(STR|DEX|INT|LUK)\s*(\d+)\s*증가/g; while ((mm3 = reU.exec(rlNo3))) R['exUC_' + mm3[1][0]] += nv(mm3[2]);
          reU = /ALLSTAT\s*(\d+)/g; while ((mm3 = reU.exec(rlNo3))) R.exUC_All += nv(mm3[1]);
          reU = /크리티컬 데미지\s*([\d.]+)%\s*증가/g; while ((mm3 = reU.exec(rl))) R.cd += nv(mm3[1]);
          reU = /크리티컬 확률\s*([\d.]+)%\s*증가/g; while ((mm3 = reU.exec(rl))) R.crit += nv(mm3[1]);
          reU = /보스 몬스터 공격 시 데미지\s*([\d.]+)%\s*증가/g; while ((mm3 = reU.exec(rl))) R.boss += nv(mm3[1]);
          reU = /방어율 무시\s*([\d.]+)%\s*증가/g; while ((mm3 = reU.exec(rl))) { R.ignoreAdd += nv(mm3[1]); R.ignList.push(nv(mm3[1])); }
          reU = /공격력\/마력\s*(\d+)\s*증가/g; while ((mm3 = reU.exec(rl))) R.exUC_Atk += nv(mm3[1]);
          reU = /버프 지속시간\s*([\d.]+)%\s*증가/g; while ((mm3 = reU.exec(rl))) R.buffDur += nv(mm3[1]);
        }
        var arts = rec.artifact || [];
        for (i = 0; i < arts.length; i++) {
          var az = String(arts[i] || ''); var mm4;
          reU = /올스탯\s*(\d+)/g; while ((mm4 = reU.exec(az))) R.flatAll += nv(mm4[1]);
          reU = /공격력\s*(\d+),\s*마력\s*(\d+)\s*증가/g; while ((mm4 = reU.exec(az))) { R.atkFlat += nv(mm4[1]); R.magFlat += nv(mm4[2]); }
          reU = /데미지\s*([\d.]+)%\s*증가/g; while ((mm4 = reU.exec(az))) R.dmg += nv(mm4[1]);
          reU = /보스 몬스터 공격 시 데미지\s*([\d.]+)%\s*증가/g; while ((mm4 = reU.exec(az))) R.boss += nv(mm4[1]);
          reU = /방어율 무시\s*([\d.]+)%\s*증가/g; while ((mm4 = reU.exec(az))) { R.ignoreAdd += nv(mm4[1]); R.ignList.push(nv(mm4[1])); }
          reU = /크리티컬 확률\s*([\d.]+)%\s*증가/g; while ((mm4 = reU.exec(az))) R.crit += nv(mm4[1]);
          reU = /크리티컬 데미지\s*([\d.]+)%\s*증가/g; while ((mm4 = reU.exec(az))) R.cd += nv(mm4[1]);
          reU = /버프 지속시간\s*([\d.]+)%\s*증가/g; while ((mm4 = reU.exec(az))) R.buffDur += nv(mm4[1]);
        }
        /* 링크 스킬(상시 패시브 일부) — v195 자동 선택된 링크 프리셋(combo.lk)을 직접 써요
         *  v197 — 전투력(CP) 카드에서는 링크 스킬 스탯을 빼요(공식 제외 항목) */
        var lkAll = d.links || {};
        var lkNo = nv(combo && combo.lk) || 1;
        var lks = lkAll['preset_' + lkNo] || lkAll.active || [];
        if (CP_ONLY) lks = [];   /* v197 — 전투력(CP) 카드에서는 링크 스킬 스탯 제외 */
        for (i = 0; i < lks.length; i++) {
          var lrow = lks[i] || [];
          var lnm = Array.isArray(lrow) ? String(lrow[0] || '') : String(lrow.skill_name || '');
          var lef = Array.isArray(lrow) ? String(lrow[2] || '') : String(lrow.skill_effect || '');
          if (lnm === '하이브리드 로직') { m = /모든 능력치\s*(\d+)%/.exec(lef); if (m) R.allPct += nv(m[1]); }
          else if (lnm === '데몬스 퓨리') { m = /보스 몬스터 공격 시 데미지\s*(\d+)%/.exec(lef); if (m) R.boss += nv(m[1]); }
          else if (lnm === '판단') { m = /크리티컬 데미지\s*(\d+)%/.exec(lef); if (m) R.cd += nv(m[1]); }
          else if (lnm === '와일드 레이지') { m = /데미지\s*(\d+)%/.exec(lef); if (m) R.dmg += nv(m[1]); }
        }
      }
      /* v198 — 길드 스킬(일반 패시브 + 1.2.422 패시브 노블레스 4종)은 전투력(CP)에도 상시 포함해요.
       *  · 1.2.422 패치(2026-12-17): 노블레스 길드 스킬 4종(보스 킬링 머신·방어력은 숫자일 뿐·길드의 이름으로·크게 한방)이
       *    액티브 → 패시브로 바뀌고 「패시브 길드 스킬은 전투력에 포함됨」이 공식 문구예요.
       *  · v197까지 CP_ONLY 는 길드 스킬을 전부 뺐지만 이제 「길드의 노하우」 같은 일반 패시브 + 노블레스 패시브를
       *    모두 반영해요. CP_BASE(옵션)만 v197 「노버프 기본 전투력」 재현을 위해 길드를 빼요.
       *  · 액티브 길드 스킬(함께하는 모험·너에게 갈게 등)은 스탯 문장이 없어 parseSeg 가 아무것도 더하지 않아요. */
      var gs = (CP_BASE || NO_GUILD) ? [] : (rec.guild || []);
      for (i = 0; i < gs.length; i++) {
        var gnm = String(gs[i].n || ''), gef = String(gs[i].e || '');
        if (!gef) continue;
        if (gnm.indexOf('길드의 노하우') === 0) {
          var reG;
          reG = /공격력\s*(\d+),\s*마력\s*(\d+)\s*증가/g; while ((m = reG.exec(gef))) { R.atkFlat += nv(m[1]); R.magFlat += nv(m[2]); }
          reG = /힘\s*(\d+),\s*민첩\s*(\d+),\s*지력\s*(\d+),\s*운\s*(\d+)/g;
          while ((m = reG.exec(gef))) R.flatAll += nv(m[1]);
          reG = /일반 몬스터 공격 시 데미지\s*(\d+)%/g; while ((m = reG.exec(gef))) R.normal += nv(m[1]);
        } else {
          /* 노블레스 패시브 4종: 보스 킬링 머신(보공)·방어력은 숫자일 뿐(방무)·길드의 이름으로(데미지)·크게 한방(크뎀) */
          parseSeg(gef, R, gnm);
        }
      }
      /* 스킬 패시브 */
      parseSkills(R);

      /* AP 배분 */
      var st = [];
      var fst = (d.stat && d.stat.final_stat) || [];
      for (i = 0; i < fst.length; i++) if (fst[i].stat_name && fst[i].stat_name.indexOf('AP 배분') === 0) st.push(fst[i].stat_value);
      var apAll = 0;
      for (i = 0; i < fst.length; i++) { var sn2 = String(fst[i].stat_name || ''); if (sn2 === 'AP 배분 STR' || sn2 === 'AP 배분 DEX' || sn2 === 'AP 배분 INT' || sn2 === 'AP 배분 LUK') apAll++; }
      if (apAll >= 4) {
        for (i = 0, k = 0; i < fst.length; i++) {
          var sn3 = String(fst[i].stat_name || '');
          if (sn3 === 'AP 배분 STR') R.ap[0] = nv(fst[i].stat_value);
          else if (sn3 === 'AP 배분 DEX') R.ap[1] = nv(fst[i].stat_value);
          else if (sn3 === 'AP 배분 INT') R.ap[2] = nv(fst[i].stat_value);
          else if (sn3 === 'AP 배분 LUK') R.ap[3] = nv(fst[i].stat_value);
        }
      }
      if (!R.apPct) {
        if (R.cls === '히어로' || R.cls === '다크나이트' || R.cls === '팔라딘' || R.cls === '소울마스터' || R.cls === '미하일' || R.cls === '블래스터' || R.cls === '아델') R.apPct = 0.16;
      }

      /* 최종 합산 */
      var mainIdx;
      var MT = { 'STR': 0, 'DEX': 1, 'INT': 2, 'LUK': 3 };
      var out = { R: R, totals: {}, pct: {}, exempt: {}, basic: {} };
      var codes = ['S', 'D', 'I', 'L'], names = ['STR', 'DEX', 'INT', 'LUK'];
      for (i = 0; i < 4; i++) {
        k = codes[i]; var nm4 = names[i];
        var basic = R.ap[i] * (1 + R.apPct) + R['flat' + k] + R.flatAll;
        var pct = R['pct' + k] + R.allPct;
        var exempt = R['ex' + k] + R['exUC_' + k] + R.exUC_All;
        out.basic[nm4] = basic; out.pct[nm4] = pct; out.exempt[nm4] = exempt;
        out.totals[nm4] = Math.floor(basic * (1 + pct / 100)) + exempt;
      }
      /* 제논·데몬어벤져 컨버전 스타포스 (0차 패시브) — 장착 장비 스타포스 합 기준 */
      var sfTotal = 0;
      for (i = 0; i < items.length; i++) sfTotal += nv((items[i] || {}).star);
      if (R.cls === '제논') {
        var xb = Math.floor(Math.min(sfTotal, 100) / 10) * 7;   /* 10성당 STR/DEX/LUK +7, 최대 100성 */
        R.flatS += xb; R.flatD += xb; R.flatL += xb;
      } else if (R.cls === '데몬어벤져') {
        /* 컨버전 스타포스: 1성당 HP 증가량이 총 스타포스 구간에 따라 커진다 (최대 410성)
         *  1~15 +50 · 16~35 +75 · 36~60 +95 · 61~90 +115 · 91+ +135 (누적 합산) */
        var sfCap = Math.min(sfTotal, 410), addHP = 0, sfi;
        for (sfi = 1; sfi <= sfCap; sfi++) addHP += sfi <= 15 ? 50 : sfi <= 35 ? 75 : sfi <= 60 ? 95 : sfi <= 90 ? 115 : 135;
        R.hpFlat += addHP;
      }
      /* 주스탯에 헥사스탯 주력 스탯(exStat)을 더한다 — 메인 스탯은 직업표로 고른다 */
      var pair = (typeof CLASS_STAT !== 'undefined' && CLASS_STAT[R.cls]) ? CLASS_STAT[R.cls] : ['STR', 'DEX'];
      if (R.cls === '제논' || R.cls === '데몬어벤져') pair = [R.cls === '제논' ? 'STR' : 'HP', 'DEX'];
      if (pair[0] !== 'HP' && MT[pair[0]] != null) out.totals[pair[0]] += R.exStat;
      /* 데몬어벤져 주스탯(HP) 환산 — 전투력 스탯 반영치 = (순HP/3.5 + 0.8·추가HP/3.5 + STR)
       *  · 순HP = 90·레벨 + 554 (4차 전직 이후, AP 를 전부 HP 에 투자)
       *  · 심볼 HP 는 %HP 미적용 면제 수치
       *  · out.map['HP'] 에 「HP 환산 주스탯」을 넣어 mainStatPair 가 그대로 쓰게 한다 */
      if (R.cls === '데몬어벤져') {
        var pureHP = 90 * R.level + 554;
        var symHP = 0;
        for (i = 0; i < syms.length; i++) symHP += nv((syms[i] || {}).hp);
        var hpFlatNonSym = Math.max(0, R.hpFlat - symHP);
        var totalHP = Math.floor((pureHP + hpFlatNonSym) * (1 + R.hpPct / 100)) + symHP;
        var daMain = Math.floor(pureHP / 3.5) + 0.8 * Math.floor(Math.max(0, totalHP - pureHP) / 3.5);
        out.totals['HP'] = daMain;
        out.daHP = { pureHP: pureHP, totalHP: totalHP, symHP: symHP, main: daMain };
      }
      var atkBasic = R.atkFlat + R.exUC_Atk;
      var atkTotal = Math.floor(atkBasic * (1 + R.atkPct / 100)) + R.atkFlatEx;
      var magBasic = R.magFlat + R.exUC_Atk;
      var magTotal = Math.floor(magBasic * (1 + (R.atkPct + (R.magPct || 0)) / 100)) + R.magFlatEx;
      /* 방무 — 1-Π(1-a) */
      var rem = 1;
      for (i = 0; i < R.ignList.length; i++) rem *= Math.max(0, 1 - R.ignList[i] / 100);
      rem *= Math.max(0, 1 - R.compIgnore / 100);
      var ignoreEff = (1 - rem) * 100;
      /* 최종 데미지 — 곱연산 */
      var fdProd = 1;
      for (i = 0; i < R.fdList.length; i++) fdProd *= (1 + R.fdList[i] / 100);
      var fd = (fdProd - 1) * 100;
      var crit = R.crit + R.critRate;

      out.atk = { basic: atkBasic, pct: R.atkPct, exempt: R.atkFlatEx, total: atkTotal };
      out.mag = { basic: magBasic, pct: R.atkPct, magPct: (R.magPct || 0), exempt: R.magFlatEx, total: magTotal };
      var keepProd = 1;
      for (i = 0; i < R.fdKeepList.length; i++) keepProd *= (1 + R.fdKeepList[i] / 100);
      out.dmg = R.dmg; out.boss = R.boss; out.cd = R.cd; out.crit = crit; out.fd = fd; out.fdKeep = (keepProd - 1) * 100;
      out.ignoreEff = ignoreEff; out.ignoreAdd = R.ignoreAdd; out.compIgnore = R.compIgnore;
      /* v200 — 아케인포스·어센틱포스 재구성: 심볼 포스 합 + 스킬·길드 패시브 포스(k 정보가 없으면 null → 종전 경로) */
      out.arcForce = symKind ? (symArc + R.arcForce) : null;
      out.autForce = symKind ? (symAut + R.autForce) : null;
      out.symArc = symKind ? symArc : null; out.symAut = symKind ? symAut : null;
      out.skillArc = R.arcForce; out.skillAut = R.autForce;
      out.normal = R.normal; out.hpFlat = R.hpFlat; out.hpPct = R.hpPct; out.buffDur = R.buffDur;
      out.map = {
        'STR': String(out.totals['STR']), 'DEX': String(out.totals['DEX']),
        'INT': String(out.totals['INT']), 'LUK': String(out.totals['LUK']),
        'HP': String(Math.round(out.totals['HP'] || 0)),
        '공격력': String(atkTotal), '마력': String(magTotal),
        '데미지': String(out.dmg), '보스 몬스터 데미지': String(out.boss),
        '최종 데미지': String(Math.round(out.fd * 100) / 100),
        '방어율 무시': String(Math.round(ignoreEff * 10000) / 10000),
        '크리티컬 확률': String(crit), '크리티컬 데미지': String(out.cd)
      };
      return out;
    }

    return { build: build, _parseSeg: parseSeg, bestTitleNo: bestTitleNo, titleScore: titleScore };
  })();


  /* ══ v236 — 도핑 «고정 포함» 구조 정리: 노블레스 이중 계상 제거 ═══════════════════════════
   *  v235까지 dopeBonus 가 「길드(보공 30·크뎀 30)」로 길드 노블레스 4종(보스 킬링 머신·크게 한방)을
   *  한 번 더 더했어요 — 그런데 1.2.422 패시브 전환 뒤 character/guild 스킬(rec.guild)로 그 값이
   *  RECON 카드에 이미 들어가 있어서 보공·크뎀 30씩이 이중 계상되고 있었어요.
   *  → v236 은 도핑에서 길드 항을 빼고, 카드에 없는 기본 도핑만 항목별로 둡니다.
   *  · maplescouter.com 「도핑 선택」 기본 체크 세트(2026-12-29 캡처 · 13종 + 향상된 10단계 물약 30):
   *      반짝이는 빨간 별 물약(보공20) · VIP 버프(보공15·공마15·올스탯15·방무15) · 세이람의 영약 ·
   *      콜렉터의 영약 · 명예의 영약 · 영웅의 메아리(공마4%) · 유니온의 힘 · 마슈르의 선물 ·
   *      익스트림 레드/블루 · MVP 슈퍼파워 · 붕어빵 뿌리기 · 고급 무기 제련(크뎀5) · 향상된 10단계 물약
   *  · 이 13종 전체를 항목별로 넣는 안(재적합 실험)은 564표본·54앵커 검증에서 오차가 오히려 커졌어요 —
   *    같은 솔버로 380 일반 평균 6.07% → 6.18%(앵커 최대 2.16% → 4.31%). 그래서 수치는 v233이 보정한
   *    축약값(VIP 보공20·공마50 + 시즌 보약 보공20·공마20 = 보공 40·공마 70)을 그대로 쓰고, 노블레스
   *    이중 계상만 제거한 뒤 계수를 다시 맞췄어요(오차 개선: 7.00 → 6.30%).
   *  · 제네시스 패스는 other-stat 에 「[제네시스 패스] 대적자의 힘」이 있을 때만(없으면 0) — RECON other 처리 그대로.
   *  · 쓸만한 스킬 액티브 성분(쓸샤 크확10·크뎀8 등)을 스킬 보유 시 환산 카드에 넣는 안도 대조했는데
   *    개선이 없어(6.30 → 6.33%) 넣지 않았어요 — CP 카드에서도 종전대로 제외. */
  var DOPE_ITEMS = [
    { id: 'vip', n: 'VIP 버프', boss: 20, atk: 50 },
    { id: 'drug', n: '시즌 보약', boss: 20, atk: 20 }
  ];
  function dopeBonus(isRecon) {
    var o = { boss: 0, cd: 0, atk: 0, stat: 0 };
    for (var i = 0; i < DOPE_ITEMS.length; i++) {
      var it = DOPE_ITEMS[i];
      o.boss += it.boss || 0; o.cd += it.cd || 0; o.atk += it.atk || 0; o.stat += it.stat || 0;
    }
    /* 옛 경로(RECON 실패 폴백)는 v230 보정 때의 도핑 값을 그대로 써요 — v233의 전직업 보정(_dConv)이 RECON 전용이라
     * 폴백 경로는 옛 값(보공70·크뎀30·공마70, 노블 포함)으로만 맞아요(레테 앵커 알빠님 0.00% 유지). */
    if (!isRecon) {
      const d = state.dope || {};
      return {
        boss: (d.guild ? 30 : 0) + (d.vip ? 20 : 0) + (d.drug ? 20 : 0),
        cd: (d.guild ? 30 : 0),
        atk: (d.vip ? 50 : 0) + (d.sayram ? 40 : 0) + (d.drug ? 20 : 0),
        stat: (d.sayram ? 100 : 0)
      };
    }
    return o;
  }

  /* ---------- 프리셋(장비·어빌·유니온·링크) 비교 모델 ---------- */
  /* 33차-5 P1(옵션 미제공 슬롯 양쪽 제외)은 34차 통합에서 **넣지 않았다** — 근거는 core.js 상단 주석 참고.
   *  (다꺼 환산이 사이트 대비 −0.04% → −1.43% 로 밀리고, 계수를 그대로 둔 상태에서 제로 산포 개선은
   *   32.3% → 30.1% 뿐이었어요. 전투력 앵커 모형은 pf 를 쓰지 않아 영향 없어요.) */
  function eqMetrics(list) {
    const m = { stat: 0, pct: 0, atk: 0, atkPct: 0, boss: 0, dmg: 0, cd: 0, ignore: 0 };
    /* v169 — 제논은 세 스탯을 그대로 합산 (4·(STR+DEX+LUK)/100) */
    const isXen = String((state.data && state.data.basic && state.data.basic.character_class) || '').trim() === '제논';
    (list || []).filter(it => it && it.slot && !/^예비/.test(it.slot)).forEach(it => {
      const t = it.total || {};
      const p = itemPotentialSum(it);
      m.stat += isXen
        ? U.num(t.str) + U.num(t.dex) + U.num(t.luk) + U.num(p.mainFlat)
        : U.num(t.str) + U.num(t.dex) * 0.35 + U.num(t.int) * 0.1 + U.num(t.luk) * 0.1 + U.num(p.mainFlat);
      m.atk += U.num(t.attack_power);
      m.boss += U.num(t.boss_damage) + p.boss;
      m.dmg += U.num(t.damage) + p.dmg;
      m.cd += p.criDmg;
      m.ignore += U.num(t.ignore_monster_armor) + p.ignore;
      m.pct += p.mainPct + p.allPct + U.num(t.all_stat);
      m.atkPct += p.atkPct;
    });
    return m;
  }

  function abMetrics(list) {
    const m = { boss: 0, dmg: 0, atk: 0, cd: 0, criRate: 0, passive: 0 };
    (list || (list && list.ability_info) || []).forEach(a => {
      const v = (a && a.ability_value) || '';
      let x;
      if ((x = v.match(/보스 몬스터 공격 시 데미지 (\d+)%/))) m.boss += U.num(x[1]);
      else if ((x = v.match(/상태 이상에 걸린 대상 공격 시 데미지 (\d+)%/))) m.dmg += U.num(x[1]);
      else if ((x = v.match(/공격력 (\d+) 증가/))) m.atk += U.num(x[1]);
      else if ((x = v.match(/크리티컬 확률 (\d+)%/))) m.criRate += U.num(x[1]);
      else if (/패시브 스킬 레벨이 1 증가/.test(v)) m.passive += 2.2;
    });
    return m;
  }

  function unionMetrics(list) {
    const m = { boss: 0, cd: 0, atk: 0, main: 0, criRate: 0, ignore: 0 };
    (Array.isArray(list) ? list : []).forEach(row => {
      const s = typeof row === 'string' ? row : '';
      let x;
      // 2026-12-16 교정: 실제 API 문자열은 "보스 몬스터 공격 시 데미지 40% 증가" 다.
      //  종전 /보스 데미지 (\d+)%/ 는 이 줄과 매칭되지 않아 유니온 보공이 모델에서 통째로 빠져 있었어요.
      //  백엔드(app.py _ur_metrics)와 같은 규칙 — 두 표기를 모두 받아요.
      if ((x = s.match(/보스 몬스터\s*(?:공격 시\s*)?데미지\s*([\d.]+)%/)) || (x = s.match(/보스 데미지\s*([\d.]+)%/))) m.boss += U.num(x[1]);
      else if ((x = s.match(/크리티컬 데미지 ([\d.]+)%/))) m.cd += U.num(x[1]);
      else if ((x = s.match(/공격력 (\d+)/))) m.atk += U.num(x[1]);
      else if ((x = s.match(/STR (\d+)/))) m.main += U.num(x[1]);
      else if ((x = s.match(/크리티컬 확률 (\d+)%/))) m.criRate += U.num(x[1]);
      else if ((x = s.match(/방어율 무시 (\d+)%/))) m.ignore += U.num(x[1]);
    });
    return m;
  }

  function linkMetrics(list) {
    const m = { boss: 0, dmg: 0, atk: 0, cd: 0, fd: 0 };
    (Array.isArray(list) ? list : []).forEach(row => {
      const nm = Array.isArray(row) ? row[0] : (row.skill_name || '');
      const ef = Array.isArray(row) ? row[2] : (row.skill_effect || '');
      const lv = Array.isArray(row) ? U.num(row[1]) : U.num(row.skill_level);
      if (/엘프의 축복|룬 퍼시스턴스|콤보킬|카이저|스위프트|릴랙스|프리미엄/.test(nm)) return;
      let x;
      if ((x = ef.match(/최종 데미지 (\d+)%/))) { m.fd += U.num(x[1]) * (lv / 3); return; }
      if ((x = ef.match(/보스 몬스터 공격 시 데미지 (\d+)%/))) { m.boss += U.num(x[1]) * (lv / 3); return; }
      if ((x = ef.match(/크리티컬 데미지 ([\d.]+)%/))) { m.cd += U.num(x[1]) * (lv / 3); return; }
      if ((x = ef.match(/크리티컬 확률 (\d+)%/))) { m.criRate = (m.criRate || 0) + U.num(x[1]) * (lv / 3); return; }
      if ((x = ef.match(/데미지 (\d+)% 증가/))) m.dmg += U.num(x[1]) * (lv / 3);
    });
    // 쿨타임·조건부 발동 링크의 실효 가동률 반영
    m.boss *= 0.6; m.dmg *= 0.6; m.cd *= 0.85; m.fd *= 0.8;
    return m;
  }

  function eqScore(m) { return m.stat + m.atk * 4 + m.pct * 40 + m.atkPct * 40 + m.boss * 6 + m.dmg * 5 + m.cd * 22 + m.ignore * 4; }
  function abScore(m) { return m.boss * 8 + m.dmg * 6 + m.atk * 2 + m.passive * 60 + m.criRate * 2; }

  /* ══ 시드링 환산 축 (34차 R1 · 35차-2 P2 실측) ══
   *  사이트는 시드링을 「기본 스공」에도 스공 배율(pf)에도 넣지 않고 **환산(특수효율) 축에만** 더해요.
   *   · 리스트레인트 링  0.432%/Lv  (Lv5 = +2.16%)   ← 34차 실측(쀼챠 제로, 리레 5→0: −2.11%)
   *   · 컨티뉴어스 링    1 + 0.184%(Lv≥1) + 0.368%·Lv  (Lv5 = +2.025%)  ← 35차-2 실측(Lv0~5 6점, 오차 ≤0.005%p)
   *  슬롯 위치는 보지 않는다 — `예비 특수 반지` 에 둔 링도 보스에서 스왑 착용하므로 인정한다(34차 R1).
   *  종전에는 리레를 pf 에 ×(1+0.2822·Lv/4) 로 넣어 지수 0.4763 을 거쳐 1.432%/Lv(3.3배)가 됐고,
   *  예비 슬롯은 아예 0% 로 계산됐다(payload 321건 중 34건). 제로는 ringRatio=1 로 리레를 통째로 지웠어요. */
  const RING_RETAIN_PER_LV = 0.00432;
  const RING_CONTI_BASE = 0.00184, RING_CONTI_PER_LV = 0.00368;
  function ringLevelOf(list, re) {
    let lv = 0;
    (list || []).forEach(it => {
      if (!it) return;
      if (re.test(String(it.name || ''))) lv = Math.max(lv, U.clamp(U.num(it.srl || 0), 0, 6));
    });
    return lv;
  }
  /** 리레·컨티뉴어스 환산 배율 — 선택한 장비 프리셋 + 예비 특수 반지까지 본다
   *  v209 — 프리셋의 `예비 특수 반지` 슬롯 · 현재 장착의 예비 슬롯에 더해
   *    /api/spec `recon.ring`(character/ring-reserve-skill-equipment) · /api/char `ring_exchange` 도 읽습니다.
   *    (ringLevelOf 가 같은 링은 최대 레벨만 쓰므로 중복 나열해도 이중 합산이 없습니다) */
  function ringConvMult(presetEq) {
    const d = state.data || {};
    const eqd = d.equip || {}, rec = d.recon || {};
    const list = items(presetEq).concat((eqd.item_equipment || [])
      .filter(it => it && /^예비/.test(String(it.slot || ''))));
    const rx = rec.ring || {};
    if (rx.n && U.num(rx.lv) > 0) list.push({ name: String(rx.n), srl: U.num(rx.lv), slot: '예비 특수 반지' });
    const rxe = d.ring_exchange || {};
    if (rxe.special_ring_reserve_name && U.num(rxe.special_ring_reserve_level) > 0) {
      list.push({ name: String(rxe.special_ring_reserve_name), srl: U.num(rxe.special_ring_reserve_level), slot: '예비 특수 반지' });
    }
    const rl = ringLevelOf(list, /리스트레인트/);
    const cl = ringLevelOf(list, /컨티뉴어스/);
    return (1 + RING_RETAIN_PER_LV * rl) * (cl ? 1 + RING_CONTI_BASE + RING_CONTI_PER_LV * cl : 1);
  }

  // 시드링(리스트레인트) 버프 배율
  //  리스트레인트 링은 환산주스탯 사이트 실측으로 Lv.4 = 최종뎀 +28.22% 기여 (효율·보스컷 특수효율 값).
  //  레벨에 비례해 환산하고, 예비 특수 반지는 미착용으로 봐요.
  const RING_RETAIN_LV4 = 0.2822;   // 36차: 스공 배율로는 쓰지 않는다(ringConvMult 로 이동)
  function ringFactor(list) {
    let f = 1;
    (list || []).forEach(it => {
      if (!it || !it.slot || /^예비/.test(String(it.slot))) return;
      const lv = U.clamp(U.num(it.srl || 0), 0, 4);
      if (!lv) return;
      if (/리스트레인트/.test(String(it.name || ''))) f *= 1 + RING_RETAIN_LV4 * (lv / 4);
    });
    return f;
  }

  /* 기준식(오늘 code 그대로) — 「자체최적화(보스)」 조합의 화면값을 그대로 보존해요. */
  function presetRatioLegacy(P0) {
    const _keepP = state.preset;
    if (P0) state.preset = P0;
    try { return presetFactor_(); } finally { state.preset = _keepP; }
  }
  function presetFactor_() {
    const d = state.data || {};
    const eqs = (d.equip && d.equip.presets) || {};
    const _b = baseOf(d);
    const baseEqNo = _b.eqNo;
    const baseItems = _b.items;
    const baseEq = eqMetrics(baseItems);
    const selEqNo = presetIdx('eq');
    const selItems = eqs[selEqNo] || (d.equip && d.equip.item_equipment) || [];
    const selEq = eqMetrics(selItems);

    const ab = d.ability || {};
    const baseAb = abMetrics(_b.abList);
    const selAb = abMetrics(abilityList());

    const ur = d.union_raider || {};
    const baseUr = unionMetrics(_b.urList);
    const selUr = unionMetrics(unionList());

    const lk = d.links || {};
    const baseLk = linkMetrics(_b.lkList);
    const selLk = linkMetrics(linkList());

    const mpP = mainStatPair(((state.data && state.data.basic && state.data.basic.character_class) || ''));
    const main = mpP.main, sub = mpP.sub, atk = statVal('공격력') || 1;
    const boss = statVal('보스 몬스터 데미지'), dmg = statVal('데미지'), cd = statVal('크리티컬 데미지'), fd = statVal('최종 데미지');

    // ── 장비(프리셋) 부분과 어밀·유니온·링크 부분을 나누어 계산해요.
    //   장비 프리셋은 아이템 합계로 바꿔 보는 근사라 실제 스탯창 차이보다 크게 나온다(다꺼 사냥↔보스 실측 1.845 vs 실제 1.40).
    //   그래서 장비 부분에만 감쇠 EQ_DAMP 를 걸어 사이트 프리셋 전환값(73,689 ↔ 96,809)에 맞춰요.
    const dStatEq = selEq.stat - baseEq.stat, dStatU = selUr.main - baseUr.main;
    const dAtkEq = selEq.atk - baseEq.atk, dAtkAb = selAb.atk - baseAb.atk, dAtkU = selUr.atk - baseUr.atk;
    const dPct = selEq.pct - baseEq.pct;
    const dAtkPct = selEq.atkPct - baseEq.atkPct;
    const dBossEq = (selEq.boss - baseEq.boss) + (selEq.dmg - baseEq.dmg);
    /* 기준식(레벨 앵커) — 유니온 보공 델타는 여기서 세지 않아요.
     *  지금 화면 숫자(다꺼 97,582 · 4캐릭 보스값)가 이 앵커에 맞춰 CLASS_COEF 로 보정돼 있어서,
     *  여기에 유니온 보공을 더하면 전 캐릭터가 +0~4.6% 밀린다(2026-12-16 실측 23캐릭 헥사환산 중앙오차 0.00→+1.51%).
     *  차이 계산(selectRatio)은 교정 파서로 유니온 보공을 정상 반영해요. 계수 재적합 라운드에서 앵커와 함께 정리할 것. */
    const dbUrAnchor = 0;   // 36차: 유니온 보공 델타를 기준식에 반영(33차-2 메모)
    const dBossOth = (selAb.boss - baseAb.boss) + dbUrAnchor * (selUr.boss - baseUr.boss) + (selLk.boss - baseLk.boss)
      + (selAb.dmg - baseAb.dmg) + (selLk.dmg - baseLk.dmg) + (selAb.passive - baseAb.passive);
    const dCdEq = selEq.cd - baseEq.cd, dCdOth = (selUr.cd - baseUr.cd) + (selLk.cd - baseLk.cd);
    const dFdOth = selLk.fd - baseLk.fd;

    const dStat = dStatEq + dStatU, dAtk = dAtkEq + dAtkAb + dAtkU;
    const dBoss = dBossEq + dBossOth, dCd = dCdEq + dCdOth, dFd = dFdOth;

    // 스탯%·공마%는 이미 최종 스탯에 반영돼 있으므로, 현재 총 %(근사) 대비 증분으로 환산한다
    // P0: 캐릭터 총 스탯% 근사치. 다꺼 보스 프리셋 실측(환산 96,809)에 맞춰 보정한 값.
    const P0 = 590, A0 = 240;
    const mainEq = main * (1 + dPct / (100 + P0)) + dStatEq;
    const atkEq = atk * (1 + dAtkPct / (100 + A0)) + dAtkEq;
    /* 33차-5 P2: 리스트레인트(시드링)는 스공 배율이 아니라 직업별 기준 사이클 항목이다 —
     *  사이트 기본 스공에도, 환산의 스공 축에도 들어가지 않아요. 프리셋 배율에서 빼요. */
    const _clsP2 = ((state.data && state.data.basic && state.data.basic.character_class) || '').trim();
    const ringRatio = 1;   // 36차: 시드링은 pf 가 아니라 환산 축(ringConvMult)에서 곱한다
    const eqRaw = ((4 * mainEq + sub) / (4 * main + sub)) * (atkEq / atk) * ringRatio;
    const EQ_DAMP = 0.383;
    const eqRatio = 1 + EQ_DAMP * (eqRaw - 1);

    const mainOth = main + dStatU;
    const atkOth = atk + dAtkAb + dAtkU;
    const otherRatio = ((4 * mainOth + sub) / (4 * main + sub)) * (atkOth / atk)
      * ((100 + boss + dmg + dBossOth + EQ_DAMP * dBossEq) / Math.max(1, 100 + boss + dmg))
      * ((100 + cd + dCd) / Math.max(1, 100 + cd))
      * ((1 + (fd + dFd) / 100) / (1 + fd / 100));

    const ratio = eqRatio * otherRatio;
    return { ratio, eqRatio, eqRaw, otherRatio, dStat, dAtk, dBoss, dCd, dFd, selEq, baseEq, ring: ringRatio };
  }

  /* ══ 프리셋 4부품 감쇠계수 (2026-12-16 다꺼 maplescouter 실측 8점 피팅) ══
   *  기존 단일 EQ_DAMP(0.383)는 「장비 감쇠 하나로 어빌·유니온·링크 손실까지 대신 맞춘」 값이라
   *  프리셋을 하나만 바꾸면 오차가 남았다(장비 1번 선택 시 +16.3%, 사냥 세팅 +13.9%).
   *  부품별 계수로 분리하고, 기준점(자체최적화 조합)은 기존식 값을 그대로 써요.
   */
  /* 36차 재적합 (fit_preset_k_36.py · 다꺼 사이트 프리셋 8점):
   *  종전 eq 0.99814 는 리레가 pf 안에 ×1.2822 로 들어간 것을 전제로 맞춘 값이어요.
   *  리레를 환산 축(선형 +0.432%/Lv)으로 옮기자 사냥 프리셋이 +10.3% 로 밀려서 다시 맞췄어요.
   *  eq 1.83 은 '아이템 합계로 근사한 프리셋 스공비가 실제보다 완만하다'는 뜻이다(감쇠가 아니라 증폭).
   *  잔차: 00000 0.00% · 10000 -0.26% · 30000 -0.27% · 00200 -0.18% · 00020 -0.17% ·
   *        00002 -0.17% · 00222 -0.38% · 10222 +0.54%  (최대 0.54%, 종전 최대 11.2%) */
  const PRESET_K = { eq: 1.82932, ab: 0.73626, ur: 0.87252, lk: 0.64662 };

  /* 유니온 줄 파서는 하나만 둔다 — 위 unionMetrics 가 교정판이다(2026-12-16).
     종전엔 이 자리에 별도 파서(unionStatOf)를 두어 두 파서가 서로 다른 값을 낼 수 있었어요. */
  const unionStatOf = unionMetrics;

  // 조합 P={eq,ab,ur,lk} 의 스탯공격력 배율(장착 프리셋 대비) — k 로 부품별 감쇠
  function presetRatio(k, P) {
    P = P || {};
    const d = state.data || {};
    const eqs = (d.equip && d.equip.presets) || {};
    const _b = baseOf(d);
    const baseEqNo = _b.eqNo;
    const baseItems = _b.items;
    const baseEq = eqMetrics(baseItems);
    const selItems = eqs[U.num(P.eq) || baseEqNo] || (d.equip && d.equip.item_equipment) || [];
    const selEq = eqMetrics(selItems);

    const ab = d.ability || {};
    const baseAb = abMetrics(_b.abList);
    const abNo = U.num(P.ab) || presetIdx('ab');
    const selAb = abMetrics(((ab['ability_preset_' + abNo] || {}).ability_info) || ab.ability_info || []);

    const ur = d.union_raider || {};
    const baseUr = unionStatOf(_b.urList);
    const urIdx = U.clamp((U.num(P.ur) || presetIdx('ur')) - 1, 0, Math.max(0, (ur.union_state_stat_preset || []).length - 1));
    const selUr = unionStatOf((ur.union_state_stat_preset || [])[urIdx] || ur.union_state_stat || []);

    const lk = d.links || {};
    const baseLk = linkMetrics(_b.lkList);
    const selLk = linkMetrics(lk['preset_' + (U.num(P.lk) || presetIdx('lk'))] || lk.active || []);

    const mpP = mainStatPair(((d.basic && d.basic.character_class) || ''));
    const main = mpP.main, sub = mpP.sub, atk = statVal('공격력') || 1;
    const boss = statVal('보스 몬스터 데미지'), dmg = statVal('데미지'), cd = statVal('크리티컬 데미지'), fd = statVal('최종 데미지');

    const kEq = k.eq, kAb = k.ab, kUr = k.ur, kLk = k.lk;
    const dStatEq = selEq.stat - baseEq.stat, dStatU = kUr * (selUr.main - baseUr.main);
    const dAtkEq = selEq.atk - baseEq.atk, dAtkAb = kAb * (selAb.atk - baseAb.atk), dAtkU = kUr * (selUr.atk - baseUr.atk);
    const dPct = selEq.pct - baseEq.pct, dAtkPct = selEq.atkPct - baseEq.atkPct;
    const dBossEq = (selEq.boss - baseEq.boss) + (selEq.dmg - baseEq.dmg);
    const dBossOth = kAb * ((selAb.boss - baseAb.boss) + (selAb.dmg - baseAb.dmg) + (selAb.passive - baseAb.passive))
      + kUr * (selUr.boss - baseUr.boss)
      + kLk * ((selLk.boss - baseLk.boss) + (selLk.dmg - baseLk.dmg));
    const dCdOth = kUr * (selUr.cd - baseUr.cd) + kLk * (selLk.cd - baseLk.cd);
    const dFd = kLk * (selLk.fd - baseLk.fd);
    const dCd = (selEq.cd - baseEq.cd) + dCdOth;

    const P0 = 590, A0 = 240;
    const mainEq = main * (1 + dPct / (100 + P0)) + dStatEq;
    const atkEq = atk * (1 + dAtkPct / (100 + A0)) + dAtkEq;
    const _clsP2b = ((state.data && state.data.basic && state.data.basic.character_class) || '').trim();
    const ringRatio = 1;   // 36차: 시드링은 pf 가 아니라 환산 축(ringConvMult)에서 곱한다
    const eqRaw = ((4 * mainEq + sub) / (4 * main + sub)) * (atkEq / atk) * ringRatio;
    const eqRatio = 1 + kEq * (eqRaw - 1);

    const mainOth = main + dStatU, atkOth = atk + dAtkAb + dAtkU;
    const otherRatio = ((4 * mainOth + sub) / (4 * main + sub)) * (atkOth / atk)
      * ((100 + boss + dmg + dBossOth + kEq * dBossEq) / Math.max(1, 100 + boss + dmg))
      * ((100 + cd + dCd) / Math.max(1, 100 + cd))
      * ((1 + (fd + dFd) / 100) / (1 + fd / 100));

    return { ratio: eqRatio * otherRatio, eqRatio, eqRaw, otherRatio };
  }

  /* 현재(API 적용) 대비 선택 프리셋의 스탯공격력 배율
   *  · 기준점 = 자체최적화(보스) 조합 → 그 조합에서는 기존식 값 그대로(화면 숫자 불변)
   *  · 다른 조합은 (새 계수 비율 ÷ 자체최적화 비율) 만큼만 움직인다 — 사이트 실측과 일치
   *  · 프리셋 페이로드가 없으면(첫 로드) 기존식 그대로 */
  let _pfD = null, _pfSig = '', _pfAuto = null, _pfMemo = {};
  function presetAutoInfo(d) {
    d = d || {};
    const eqs = (d.equip && d.equip.presets) || {};
    const sig = [Object.keys(eqs).length, (d.equip && (d.equip.equipped_no || d.equip.preset_no)) || 1,
      ((d.union_raider && d.union_raider.union_state_stat_preset) || []).length,
      Object.keys(d.links || {}).length, (d.ability && (d.ability.equipped_no || d.ability.no)) || 0,
      (d.union_raider && d.union_raider.equipped_no) || 0,
      (d.links && d.links.equipped_no) || 0, (d.hyper && d.hyper.boss_preset_no) || 0].join('#');
    if (_pfD !== d || _pfSig !== sig) { _pfD = d; _pfSig = sig; _pfAuto = null; _pfMemo = {}; }
    if (!_pfAuto) {
      try {
        const auto = pickPresets(d);
        if (!auto || auto.needPresets) { _pfAuto = { none: true }; }
        else {
          const autoP = { eq: auto.eq, ab: auto.ab, ur: auto.ur, lk: auto.lk };
          _pfAuto = { none: false, P: autoP, legacy: presetRatioLegacy(autoP).ratio, r: presetRatio(PRESET_K, autoP).ratio };
        }
      } catch (e) { _pfAuto = { none: true }; }
    }
    return _pfAuto;
  }
  function presetFactor() {
    const info = presetAutoInfo(state.data || {});
    if (info.none || !(info.r > 0) || !(info.legacy > 0)) {
      try { return presetRatioLegacy(state.preset); } catch (e) { return { ratio: 1, eqRatio: 1, otherRatio: 1 }; }
    }
    const P = state.preset || {};
    const key = [P.eq, P.ab, P.ur, P.lk].join('|');
    let rSel = _pfMemo[key];
    if (rSel == null) {
      try { rSel = presetRatio(PRESET_K, P).ratio; } catch (e) { rSel = info.r; }
      _pfMemo[key] = rSel;
    }
    /* 사이트 전투력은 링크 프리셋에 반응하지 않는다(2026-12-16 실측: 다꺼 00002 링크=사냥,
     *  전투력 3억 9671만 1387 = 00000 보스 링크와 같은 값). 그래서 전투력용 비율은
     *  링크만 자체최적화(보스) 값으로 고정한 조합으로 따로 계산해요. */
    const keyCp = key + '#cp';
    let rCp = _pfMemo[keyCp];
    if (rCp == null) {
      try {
        const Pcp = { eq: P.eq, ab: P.ab, ur: P.ur, lk: (info.P && info.P.lk != null) ? info.P.lk : P.lk };
        rCp = presetRatio(PRESET_K, Pcp).ratio;
      } catch (e) { rCp = rSel; }
      _pfMemo[keyCp] = rCp;
    }
    return { ratio: info.legacy * (rSel / info.r), ratioCp: info.legacy * (rCp / info.r),
      rCp: rCp, ratioAuto: info.legacy, rSel: rSel, rAuto: info.r,
      eqRatio: 1, otherRatio: rSel / info.r };
  }

  function spec(opts) {
    const o = opts || {};
    const sim = Object.assign({}, state.sim, o.sim || {});
    const cls = ((state.data && state.data.basic && state.data.basic.character_class) || '').trim();
    let coef = CLASS_COEF[cls] != null ? CLASS_COEF[cls] : CLASS_COEF_DEFAULT;

    /* ══ v176 — 순수 스탯 재구성 ══
     *  d.recon 이 있으면 character/stat(인게임 버프가 섞인 스탯창)을 쓰지 않고
     *  장착 프리셋 기준 깡스탯(기본/%/%미적용 · 공격력 · 보공/뎀/크뎀/방무/크확/최뎀)을 직접 계산해 statVal 로 써요.
     *  (제논·데몬어벤져는 HP/3스탯 합산 구조라 이번 라운드에서는 기존 경로 유지) */
    state._clean = null;
    state._cpClean = null;
    state._cpCleanBase = null;
    state._cleanBase = null;
    let reconOn = false, reconCombo = null;
    try {
      if (state.data && state.data.recon) {   /* v264 — 레테 예외(cls !== '레테') 제거 · 전 직업 RECON */
        /* ══ v195 — 자동 보스 프리셋 직접 재구성 ══
         *  장착 프리셋(equipped_no 등)을 기준점으로 잡지 않고, API 프리셋 원본에서 자동 선택한
         *  보스 세팅(장비·어빌·유니온·링크·하이퍼·칭호)만으로 깡스탯을 처음부터 다시 만들어요.
         *  → 게임에서 어떤 프리셋을 끼고 있든 환산·헥사·보스컷이 완전히 같아요(프리셋 불변). */
        reconCombo = bossComboOf(state.data, state.preset || {});
        state._clean = RECON.build(state.data, reconCombo);
        /* v198 — 전투력(CP) 전용 카드: 같은 보스 조합이되 스킬·링크 스탯은 제외.
         *  길드 패시브(일반 패시브 + 1.2.422 노블레스 4종 패시브)는 공식대로 상시 포함해요(_cpClean).
         *  _cpCleanBase 는 길드까지 뺀 v197 「노버프 기본 전투력」 재현용 카드예요. */
        try { state._cpClean = RECON.build(state.data, reconCombo, { cp: true }); } catch (eCpB) { state._cpClean = null; }
        try { state._cpCleanBase = RECON.build(state.data, reconCombo, { cp: true, cpBase: true }); } catch (eCpB2) { state._cpCleanBase = null; }
        /* v229 — 제논 cpBase 카드: 환산 카드(_clean)에서 길드 패시브만 뺀 카드 */
        try { if (cls === '제논') state._cleanBase = RECON.build(state.data, reconCombo, { noGuild: true }); } catch (eClB) { state._cleanBase = null; }
        reconOn = true;
      }
    } catch (eR) { state._clean = null; reconOn = false; reconCombo = null; }
    state._reconOn = reconOn;
    const dp = dopeBonus(reconOn);   /* v236 — RECON 경로만 새 도핑(노블 이중 계상 제거) · 폴백 경로는 옛 값 유지 */
    if (reconOn) { const _cr = CLASS_COEF_RECON[cls]; if (_cr != null) coef = _cr; }

    const mp0 = mainStatPair(((state.data && state.data.basic && state.data.basic.character_class) || ''));
    const _isMag = (mp0.mainName === 'INT');
    const _atkName = _isMag ? '마력' : '공격력';
    let saRaw = statVal('최대 스탯공격력');
    const main = mp0.main, sub = mp0.sub, atk = statVal(_atkName) || 1;
    const dmg = statVal('데미지');
    const boss = statVal('보스 몬스터 데미지');
    const cd = statVal('크리티컬 데미지');
    const ignore = statVal('방어율 무시');
    const fd = statVal('최종 데미지');
    const criRate = statVal('크리티컬 확률');
    /* v176-RECON 깡스탯 스탯공격력 = (4·주 + 부)/100 × 공(마력) × 무기상수 × (1+데미지) × (1+최종뎀)
     *  · 무기상수는 같은 페이로드 스탯창에서 역산한다(버프 배율은 분모·분자에 같은 값으로 들어가 불변).
     *    K = 스탯창 스공 ÷ [ (4·주_w + 부_w)/100 × 공(마력)_w × (1+데미지_w/100) × (1+최종뎀_w/100) ]
     *  · 1.0~2.0 밖이면 1.44 폴백. 데몬어벤져는 HP 상한(500,000) 때문에 스탯창 역산이 안 돼 전용 상수(0.3785) 사용. */
    let _kw = 1.44;
    if (reconOn && state._clean) {
      try {
        const wfs = ((state.data || {}).stat || {}).final_stat || [];
        const wm = {};
        for (let wi = 0; wi < wfs.length; wi++) wm[String(wfs[wi].stat_name)] = U.num(wfs[wi].stat_value);
        let wMain = 0, wSub = 0;
        if (mp0.mainName === 'STR+DEX+LUK') { wMain = (wm['STR'] || 0) + (wm['DEX'] || 0) + (wm['LUK'] || 0); wSub = 0; }
        else if (mp0.mainName === 'HP') { wMain = 0; wSub = 0; }
        else { wMain = wm[mp0.mainName] || 0; wSub = wm[mp0.subName] || 0; }
        const wAtk = wm[_atkName] || 0, wDmg = wm['데미지'] || 0, wFd = wm['최종 데미지'] || 0, wSA = wm['최대 스탯공격력'] || 0;
        if (mp0.mainName === 'HP') {
          _kw = 0.3785;
        } else {
          const wBase = ((4 * wMain + wSub) / 100) * wAtk * (1 + wDmg / 100) * (1 + wFd / 100);
          const kEst = (wBase > 0 && wSA > 0) ? wSA / wBase : 0;
          if (kEst >= 1.0 && kEst <= 2.0) _kw = kEst;
        }
      } catch (eKw) { _kw = (mp0.mainName === 'HP') ? 0.3785 : 1.44; }
      saRaw = Math.round(((4 * main + sub) / 100) * atk * _kw * (1 + dmg / 100) * (1 + fd / 100));
    }

    const dMain = U.num(sim.stat) + dp.stat;
    const dAtk = U.num(sim.atk) + dp.atk;
    const dBoss = U.num(sim.boss) + dp.boss;
    const dCd = U.num(sim.cd) + dp.cd;
    const dFd = U.num(sim.fd);
    const dDmg = U.num(sim.dmg || 0);

    const newMain = main + dMain + (U.num(sim.statPct) / 100) * main;
    const newAtk = atk + dAtk + (U.num(sim.atkPct) / 100) * atk;
    const statFactor = (4 * newMain + sub) / 100;
    const statAtkCalc = Math.round(statFactor * newAtk * 1.3 * (1 + (dmg + dDmg) / 100) * (1 + (fd + dFd) / 100));
    const sa0 = saRaw || statAtkCalc;
    // 프리셋(장비·어빌·유니온·링크) 선택 반영
    /* v195 — RECON 경로는 자동 보스 조합을 직접 재구성하므로 presetFactor 근사를 쓰지 않아요(pf=1).
     *  d.recon 이 없는 옛 페이로드·정적 호환 경로(character/stat 기준)만 종전 presetFactor 를 그대로 써요. */
    let pf = 1, pfCp = 1;
    if (!reconOn) {
      try { const pfo = presetFactor(); pf = pfo.ratio || 1; pfCp = pfo.ratioCp || pf; } catch (e) { pf = 1; pfCp = 1; }
    }

    // 시뮬레이터·도핑 반영: 스탯공격력 배율
    /* 36차: 배율을 두 채널로 나눈다 — 스탯·공격력(statRatio)은 스공 곡선(convExpAt),
     *  보공·크뎀·최종뎀(multRatio)과 프리셋(pf)은 CONV_B_MULT(0.4763) 로 지수화해요. */
    const statRatio = ((4 * newMain + sub) / (4 * main + sub)) * (newAtk / atk);
    const multRatio = ((100 + dmg + boss + dBoss + dDmg) / Math.max(1, 100 + dmg + boss))
      * ((100 + cd + dCd) / Math.max(1, 100 + cd))
      * ((1 + (fd + dFd) / 100) / (1 + fd / 100));
    const saRatio = statRatio * multRatio;
    /* 40차: 곡선 입력 스공에서 최종데미지를 뺀다(직업별 기준 최종뎀 — CLASS_FD_REF 주석 참고).
     *  표시용 스공(s.sa)과 시뮬레이터 증분 채널(multRatio)은 종전 그대롸요. */
    const fdRef = CLASS_FD_REF[cls];
    const saCurve = (fdRef != null && fd > 0) ? sa0 * (1 + fdRef) / (1 + fd / 100) : sa0;
    const sa = sa0 * saRatio * pf;            // 표시·증분 채널 = 실제 스탯공격력(최종뎀 포함)
    const saEst = saCurve * saRatio * pf;     // 곡선 입력 = 최종뎀을 뺀 스공

    /* 36차: 시드링(리레·컨티뉴어스)은 사이트에서 환산 축에만 붙는다 → 여기서 곱해요. */
    const ringMult = ringConvMult(reconOn && reconCombo ? reconCombo.eq : presetIdx('eq'));
    /* v167 — 히어로 보정(전 구간 공통 · 다른 직업은 1) */
    const heroFit = heroFitFactor(cls, pf, 100 + dmg + boss, ignore, reconOn, cd, main, sub, (state._clean && state._clean.atk) ? state._clean.atk.total : atk);
    const hp = hexaRatio();
    const coresRaw = (state.data && state.data.hexa && state.data.hexa.character_hexa_core_equipment) || [];
    const cores = coresRaw;   /* v180: 솔 야누스 레벨 보정은 hexaMultOf 안에서 해요(원본 lv0 유지 — 히어로 보정 판정용) */
    const coreSumNow = coresRaw.reduce((a, c) => {
      if (!c) return a;
      let lvR = U.clamp(U.int(c.lv), 0, 30);
      if (lvR === 0 && String(c.name || '').indexOf('솔 야누스') >= 0) {
        const sjLv = solJanusSkillLv();
        if (sjLv > 0) lvR = sjLv;
      }
      return a + lvR;
    }, 0);
    /* v169 — 비히어로 통합 보정(히어로·레테는 1) + 도핑 제거 보정 */
    const clsKey = String(cls || '').trim();
    const effAtk = Math.max(statVal('공격력') || 0, statVal('마력') || 0) || atk;
    const worldNow = String((state.data && state.data.basic && state.data.basic.world_name) || '');
    const nhFit = reconOn
      ? nonHeroFitMultR(clsKey, saCurve, ignore, fd, coreSumNow, worldNow, effAtk, dmg, boss, ringMult)
      : nonHeroFitMult(clsKey, saCurve, ignore, fd, coreSumNow, worldNow, effAtk);
    /* v204 — 전직업 도핑 포함(1.0) 통일: 비히어로만 도핑 몫을 되돌리던 dopeComp 비대칭 제거.
     *  사용자 선택(2026-12-24): 「전직업 도핑 포함(1.0)으로 통일」 — 노블레스 패시브(보공30·크뎀30)
     *  + VIP 버프(보공20·공50) 포함 스탯을 그대로 쓴다. 버중땐 72,401 · 뢰잔 49,953 · 다꺼 108,285 · 아델 160,727. */
    const dopeComp = 1;
    /* v180 — 제논 저스펙 판정(스탯창 경로) + v181 — RECON 전직업 전환으로 제논 저스펙도 RECON 경로에서 같은 보정 적용 */
    const _dxNow = Math.log(Math.max(1e-9, saCurve) / 1e6) - CONV_CURVE_X0;
    const xenLow = (!reconOn && clsKey === '제논' && _dxNow < -1.6);
    const xenLowR = (reconOn && clsKey === '제논' && _dxNow < -1.6);
    state._xenLow = (xenLow || xenLowR);
    let estConvert = Math.round(CONV_A * convScaleAt(saCurve) * Math.pow(statRatio, convExpAt(saEst))
      * Math.pow(multRatio * pf, CONV_B_MULT) * coef * ringMult * heroFit * dopeComp * nhFit);
    /* ══ v233 — 564표본(48직업 × 헥환 2만~13만 12구간) 환산 공통식 재적합 ══
     *  사이트 환산 5축(스탯·공마·보댐·크댐·방무) 가운데 **크리티컬 데미지(lcd) 항이 빠져** 있어서,
     *  같은 스펙이라도 크뎀이 낮은 캐릭을 과대평가·높은 캐릭을 과소평가했어요(2~5만 저스펙 구간 +10~15% 편향).
     *  여기에 stat/atk/뎀/보공/방무/최종뎀/챌린저스 월드항 가중을 564표본으로 다시 맞춘 전직업 공통 보정.
     *  · 앵커 54건이 그대로 유지되도록 CLASS_COEF_RECON 을 exp(클래스 시프트)만큼 함께 이동했어요(직업별 땜질 아님 — 같은 식의 상수 흡수).
     *  · 히어로는 heroFitFactor(HERO_FIT_RECON) 쪽에서 같은 식으로 적용. */
    if (reconOn && state._clean && clsKey !== '히어로') {
      try {
        const _cl = state._clean;
        let _cm = main, _csub = sub;
        if (clsKey === '제논') { _cm = main / 3; _csub = 0; }
        const _lstat = Math.log(Math.max(1, (4 * _cm + _csub) / 100));
        const _latk = Math.log(Math.max(1, (_cl.atk && _cl.atk.total) || atk));
        const _ied = Math.max(0, Math.min(0.9999, U.num(ignore) / 100));
        const _d380 = Math.max(1e-4, 1 - 3.8 * (1 - _ied));
        const _cy = worldNow.indexOf('챌린저스') >= 0 ? 1 : 0;
        /* v236 — 노블레스 이중 계상 제거 뒤 564표본·54앵커 재적합(전직업 공통, Δ: lstat −0.0044 · latk −0.0059 · chall +0.0079 등) */
        /* v251 — 01-01 다꺼(렌) 실시간 대조(ms 99,931)로 드러난 비히어로 RECON 탄력도 재적합(전직업 공통).
         * 12-29→01-01 다꺼 스펙 변화(윈터 파워업 종료 −보공20·방무20·공마20 / 아르크스 특제 드링크 +10 / 하이퍼 재분배 / Lv+1)에서
         * 앱은 −0.18%, ms 는 −0.70% 움직였어요. 스탯 파싱은 CP(563,515,227 vs ms 563,497,033 = +0.003%)로 검증되고,
         * 차이는 환산 모델의 스탯별 탄력도(방무 항이 음수였던 것 등)예요 → 같은 식의 전역 계수만 재적합(직업명 예외 없음).
         * 564표본(12-29) + 54앵커 + 01-01 다꺼 실측 1점(가중) · 다앵커 4직업(제논·데몬어벤져·제로·렌) 흔들림 억제(ridge 45). */
        const _dConv = -0.007071 * _lstat + (-0.085452) * _latk + 0.132405 * Math.log(1 + U.num(boss) / 100)
          + 0.686378 * Math.log(1 + U.num(cd) / 100) + 0.226776 * Math.log(1 + U.num(dmg) / 100)
          + 0.095101 * Math.log(_d380) + 0.061217 * Math.log(1 + U.num(fd) / 100) + 0.164542 * _cy;
        estConvert = Math.round(estConvert * Math.exp(_dConv));
      } catch (eConv233) {}
    }
    /* v251 — 해방 패시브(fdKeep: 파괴의 얄다바오트·초월 : 결전의 의지 등 CP_SKILL_KEEP 최종뎀) 전직업 공통 처리.
     * v250 은 clsKey === '히어로' 로 직업명을 하드코딩했어요 → 구조 판정으로 교체(직업명 예외 없음):
     *  · 곡선 입력 스공(saCurve)에서 최종뎀을 정규화해 뺀 직업 = CLASS_FD_REF 에 있는 직업(fdRef != null).
     *    이 직업만 fd 가 곡선 밖이라 fdKeep^0.5 를 여기서 되돌려요(ms 실측: 1.1^0.5 = +4.88%, 뢰잔 58,185 vs 58,202).
     *  · fdRef 가 없는 직업(렌·제논 등)은 fd(해방 최종뎀 +10% 포함)가 이미 sa0→saCurve 안에 들어 있어요.
     *    여기서 또 곱하면 이중 계상(다꺼 fdKeep=10 → +4.88% 과대 = 105,3xx, ms 99,931)이라 곱하지 않아요.
     *  · 해방 스킬이 없으면 fdKeep=0 → 변화 없음(전캐릭 공통). */
    if (reconOn && fdRef != null && state._clean && U.num(state._clean.fdKeep) > 0) {
      estConvert = Math.round(estConvert * Math.pow(1 + U.num(state._clean.fdKeep) / 100, 0.5));
    }
    /* 37차: 헥사 배율은 hexaMultOf() — 타입별 거듭제곱 손실 + 직업 배율(솔 야누스 포함).
     *  헥사 코어 데이터가 아예 없을 때만 옛 진행률 곡선으로 폴백해요. */
    let hexaMult = hexaMultOf(cores, cls, (xenLow || xenLowR), reconOn);
    if (hexaMult == null) hexaMult = 0.875 + 0.125 * Math.pow(hp.ratio, 0.679451);
    /* v154 — 히어로 헥사환산 실측 보정(뢰잔 34,913: 엔진 0.5% 낮음) */
    if (String(cls).trim() === '히어로') {
      /* v195 — RECON 경로는 자동 보스 프리셋 직접 재구성 피트값(1.007266), 옛 페이로드 경로는 종전 1.00502.
       * v200 — RECON 히어로 헥사 보정 1.007266 → 1.00483: maplescouter Lv.280 실측 헥사 40,036 에 맞춤(구 40,133, +0.24%). */
      hexaMult *= reconOn ? 1.00483 : 1.00502;
      if (janusOverrideApplied(cores)) hexaMult *= 0.996930;
    }
    let estHexa = Math.round(estConvert * hexaMult);
    /* ══ v176 — 순수 스탯 재구성 보정 ══
     *  깡스탯으로 바꾸면 기존 character/stat 기준 캘리브레이션(CLASS_COEF·heroFit·nhFit 가 스탯창 기준으로 적합됨)과의
     *  미세 잔차가 남는다. 뢰잔 2026-12-21 17:06 maplescouter 실측:
     *    환산 43,794 · 헥사 35,400(컷 적용 35,173) · 보스300 44,345 · 헥사300 35,803
     *  대비 잔차(0.2~0.6%)를 없애기 위한 전역 미세 보정. RECON_FIT_CUT 은 maplescouter 가 헥사환산 표시값(35,400)과
     *  실제 보스컷 계산에 쓰는 적용 헥사환산(35,173 = ×0.99359)을 구분하기 때문이다. */
    /* v210 — RECON_FIT.hexa 1.004 → 0.994074 (환산과 같은 전역 보정).
     *  v176 의 헥사 전용 +0.4%(환산 대비 +1.0%) 보정은 캐시장비 옵션이 환산에 빠져 있던 시절과
     *  뢰잔 저코어(10·7·1·7)에서 맞춘 값이에요. v209 에서 캐시가 환산에 들어가 51,061(사이트 0.00%)로 맞고
     *  코어가 14·9·3·8 로 오르자 hexaMultOf(0.81903)가 사이트 헥사/환산 비(41,869/51,061 = 0.81998, −0.12%)와
     *  이미 맞는데 옛 헥사 전용 보정만 남아 42,311(+1.06%)로 튀었어요 → 환산·헥사가 같은 전역 보정을 쓰게 합니다.
     *  뢰잔 헥사 41,892(사이트 41,869, +0.06%) · 보스300 42,367(42,310, +0.13%) · 풀강(아델) 헥사 = 환산 유지. */
    const RECON_FIT = { conv: 0.994074, hexa: 0.994074, hexa300: 0.99835, boss300: 0.99929, cutK: 0.993672 };   /* v228 — 헥사300·보스300 상수만 12-29 3앵커로 재적합, cutK 유지 */   /* v228 — 헥사300·보스300·컷 배율 12-29 3앵커 재적합(cutK 0.993672 → 1) */
    /* v180 — 제논 저스펙 보스300 헥사 배율(스탯창 경로 v180 보정 · v181 RECON 저스펙에도 적용) */
    const XENON_LOW_B300H = 1.004544;
    if (reconOn) {
      estConvert = Math.round(estConvert * RECON_FIT.conv);
      estHexa = Math.round(estHexa * RECON_FIT.hexa);
    }
    /* ══ v195 — 종전 「장착==자동 보정 상수」(렌·히어로 땜질) 제거 ══
     *  종전에는 장착 프리셋이 보스 세팅과 같아지면 기준 깡스탯이 달라져 환산·헥사가 튀어서
     *  클래스별 상수로 되돌렸어요. 이제 RECON 이 자동 보스 세팅만으로 직접 재구성하므로 필요 없어요.
     *  eqBossFix 는 전투력(CP36) 보정 상태 판정에만 남겨 둬요 — 장착 장비 == 자동 장비이면서
     *  어빌·하이퍼·유니온·링크 조합이 장착과 다른 상태(다꺼). */
    let eqBossFix = false;   /* v197 — 더 이상 사용하지 않음(직업별 땜질 제거). 남은 참조 없음 */
    /* v197 — 직업별 전투력 땜질 상수(_cpFix·_cpFixEqBoss·히어로 1.2106)를 모두 제거하고,
     *  전투력도 환산과 같은 자동 보스 조합(reconCombo — 장비·어빌·유니온·링크·하이퍼)으로 계산해요. */
    /* v192 — 6차 코어가 전부 30레벨(헥사 배율 1)이면 헥사환산이 환산을 넘지 않아요(아델 풀강 151,023 = 151,023).
       RECON_FIT.hexa(+0.4%)가 붙으면 풀강에서 헥사 > 환산 으로 뒤집히므로 환산으로 상한을 둬요. */
    if (reconOn && estHexa > estConvert) estHexa = estConvert;
    /* v181 — 제논 저스펙 RECON 은 cutK 를 빼고 표시 헥사 = 적용 헥사로 둬서 v180 XENON_LOW_CUT_FIX 17타일 기준을 그대로 써요 */
    const hexaCut = (reconOn && !xenLowR) ? Math.round(estHexa * RECON_FIT.cutK) : estHexa;
    /* v212 — 방어율 300 보스(검은 마법사·아케인 보스)의 보스컷 기준 헥사환산. maplescouter 는 이 보스들에
       보스380 헥사가 아니라 보스300 헥사를 써요(2026-12-25 다꺼 검마 적용 헥사 89,688 = 93,265 × 0.90909^(1/2.4248),
       뢰잔 하드 검마 41,158 = 42,846 × 0.90909^(1/2.4248)). 헥사환산 380 의 cutK 와 같은 보정을 겁니다. */
    /* v230 — RECON 경로의 히어로 보스300/헥사300도 비히어로와 같은 월드 분기 공식(nonHeroBoss300MultR)을 써요.
     *  종전 heroBoss300Mult 는 챌섭 앵커(뢰잔) 기준이라 일반 월드 히어로 최리여에서 보스300/380 비가 +1.3% 어긋났어요
     *  (실측 최리여 113,492/113,969 = 0.9958 < 1 · 뢰잔 53,747/53,241 = 1.0095). 월드 분기 공식은 두 표본 모두 ±0.17% 안.
     *  옛 페이로드(비-RECON) 경로는 종전 heroBoss300Mult 그대로 둬요. */
    const hexa300Val = Math.round((clsKey === '히어로' && !reconOn ? estHexa * heroBoss300Mult(ignore, true)
        : estHexa * (reconOn ? nonHeroBoss300MultR(ignore, true, worldNow.indexOf('챌린저스') >= 0)
                              : nonHeroBoss300Mult(ignore, true, worldNow.indexOf('챌린저스') >= 0))) * (reconOn ? RECON_FIT.hexa300 : 1)
        * ((xenLow || xenLowR) ? XENON_LOW_B300H : 1));
    const hexa300Cut = (reconOn && !xenLowR) ? Math.round(hexa300Val * RECON_FIT.cutK) : hexa300Val;

    // 환산주스탯 표기 전투력·DPS (사이트 실측 2점: 다꺼 장비 1번·2번 프리셋으로 맞춘 역산식)
    //   전투력 = 0.265617 × 환산^1.840027 / DPS = 2.007 × 환산^2.4248
    //   → 다꺼 프리셋 1번 2억 4010만 8455 · 1초 2736억 4302만 / 2번 3억 9671만 1387 · 2초 4684억 1654만과 일치
    /* 전투력은 「링크 프리셋을 바꿔도 불변」이 사이트 실측이다(00002 = 00000).
     *  conv ∝ pf^CONV_B_MULT 이므로, 링크를 자체최적화 값으로 고정한 비율(pfCp)로 되돌린 환산을 써요. */
    const convCp = estConvert * Math.pow(Math.max(1e-9, pfCp / pf), CONV_B_MULT);
    /* 34차: 표시 전투력 = 넥스 API 전투력 앵커 × Φ(프리셋) 비율 (33차-4 CP33 + 33차-6 CP36).
     *  · 장착 조합이면 API `전투력` 그대로(오차 0), 프리셋·세트효과·시뮬 입력만 비율로 움직여요.
     *  · 아래 역산식은 엔진이 없을 때(옛 캐시 등)만 쓰는 폴백이어요. */
    const legacyCp = () => Math.round(0.265617 * Math.pow(Math.max(1, convCp), 1.840027));
    let siteCp = legacyCp();
    let cpAnchored = false, cpSetDelta = null;
    let cpComboDiff = false;
    try {
      if (global.CP36 && global.CP33 && state.data) {
        /* v197 — 전투력 조합도 환산과 똑같은 자동 보스 조합(reconCombo)을 써요.
         *  종전에는 presetIdx('hp') 가 장착 하이퍼(또는 1번)로 떨어져 보스 하이퍼와 다른 조합이
         *  들어갔어요(뢰잔: 환산은 하이퍼 2번 · 전투력은 1번). */
        const combo = (reconOn && reconCombo)
          ? [reconCombo.eq, reconCombo.hp, reconCombo.ab, reconCombo.ur, reconCombo.lk]
          : [presetIdx('eq'), presetIdx('hp'), presetIdx('ab'), presetIdx('ur'), presetIdx('lk')];
        cpComboDiff = combo.join('') !== global.CP33.equippedCombo(state.data).join('');
        const eqps = (state.data.equip && state.data.equip.presets) || {};
        /* v186 — /api/spec 상위 sets(전체 임계값)로 세트 델타를 계산한다 */
        const setSrc = (Array.isArray(state.data.sets) && state.data.sets.length) ? state.data.sets : null;
        const r = global.CP36.cp(state.data, combo, { presets: eqps }, setSrc, global.CP33.CFG);
        if (r && r.anchored && r.cp > 0) {
          cpAnchored = true;
          cpSetDelta = r.setDelta || null;
          /* 시뮬레이터 입력(스펙업 미리보기)만 Φ 네 항의 비율로 얹어요.
           *  도핑(dopeBonus)은 넣지 않는다 — API 전투력은 도핑을 반영하지 않고,
           *  넣으면 다꺼 보스 조합이 3억 9,871만 → 5억 545만(+27%)으로 벌어진다(실측). */
          const vStat = U.num(sim.stat), vBoss = U.num(sim.boss), vCd = U.num(sim.cd);
          const vAtk = U.num(sim.atk), vDmg = U.num(sim.dmg || 0), vFd = U.num(sim.fd);
          const vStatPct = U.num(sim.statPct) / 100, vAtkPct = U.num(sim.atkPct) / 100;
          const M2 = main + vStat + main * vStatPct;
          const A2 = atk + vAtk + atk * vAtkPct;
          const cpF = ((4 * M2 + sub) / Math.max(1, 4 * main + sub))
            * (A2 / Math.max(1, atk))
            * ((100 + dmg + boss + vBoss + vDmg) / Math.max(1, 100 + dmg + boss))
            * ((100 + cd + vCd) / Math.max(1, 100 + cd))
            * ((1 + (fd + vFd) / 100) / (1 + fd / 100));
          siteCp = Math.round(r.cp * cpF);
          /* v186 — 다꺼 P2 실측(maplescouter 5억 4,932만 2,470)과 CP36 구조 보정값(5억 5,938만 8,513)의
             잔차 0.982005(1.80%)를 렌 RECON 경로에만 적용한다. 장착 프리셋과 같으면 위 API 전투력 그대로.
             · v192 — 아델: maplescouter 27억 8,827만 2,832 / CP36 값 27억 4,648만 4,460 = 1.015215.
             · v192 — 렌 「장착 장비 == 자동 장비」 상태(다꺼 12-22): maplescouter 5억 4,979만 5,928 / CP36 값 5억 5,434만 4,049
               = 0.991795. 앵커가 P2(장착)로 바뀌면 CP36 비율이 0.9% 달라져(5억 5,939만 → 5억 5,434만) 상태별 계수를 둬요. */
          const _cpCls = String(cls).trim();
          /* v197 — 종전 직업별 전투력 보정(_cpFix 렌·아델 · _cpFixEqBoss 렌 · 히어로 1.2106)을 제거.
           *  모든 직업이 같은 Φ(조합)/Φ(창) 비율 계산을 쓰고, 보스 조합은 환산과 동일해요. */
        }
      }
    } catch (e) { siteCp = legacyCp(); cpAnchored = false; }
    /* ══ v197 — 전투력은 넥슨 인게임 전투력(CP) 공식으로 순수 계산 ══
     *  CP = floor( (4·주스탯 + 부스탯)/100 × 총공격력 × (1 + (데미지 + 보스데미지)/100) × (1.35 + 크리데미지/100) × (1 + 무기최종데미지/100) )
     *  · 방어율 무시 · 크리티컬 확률 · 숙련도 · 레벨 · 포스는 전투력에 들어가지 않아요.
     *  · 입력은 전투력 전용 카드 — 같은 자동 보스 조합이되 스킬·링크 스탯은 뺀 값.
     *  · v198 — 길드 패시브(일반 패시브 + 1.2.422 노블레스 4종 패시브)는 공식대로 상시 포함(_cpClean → cpNoble·실전),
     *           v197의 「노버프 기본 전투력」은 길드까지 뺀 _cpCleanBase → cpBase·cp 로 그대로 내려요.
     *  · 무기 해방 스킬(초월 : 결전의 의지 / 파괴의 얄다바오트)의 최종 데미지 10% 는 전투력에 포함돼요.
     *  · 장착 프리셋(P1/P2/P3)·API 전투력·character/stat 은 전혀 쓰지 않아요 → 프리셋 스왑에 불변. */
    const cpOfClean = (cc) => {
      const ct = cc.totals || {};
      let cM = 0, cS = 0, cMul = 4;
      /* v228 — 제논: 주스탯 = (STR+DEX+LUK)/3 (공식 CP 의 0.875/2.625 = 1/3 보정을 그대로 식에 넣음) */
      if (mp0.mainName === 'STR+DEX+LUK') { cM = ((ct.STR || 0) + (ct.DEX || 0) + (ct.LUK || 0)) / 3; cS = 0; }
      /* v229 — 데몬어벤져: 공식 스탯 반영치 = (⌊순HP/3.5⌋ + 0.8·⌊추가HP/3.5⌋ + STR) × 0.01.
       *  totals.HP 가 이미 그 「HP 환산치」(순HP/3.5 + 0.8·추가HP/3.5)라 4×주스탯을 다시 곱하지 않아요.
       *  ×4 를 그대로 두면 전투력이 4~6배 과대(으파 3.1B vs 넥슨 전투력 550M). */
      else if (mp0.mainName === 'HP') { cM = ct.HP || 0; cS = ct.STR || 0; cMul = 1; }
      else {
        cM = ct[mp0.mainName] || 0; cS = ct[mp0.subName] || 0;
        /* 2부스탯 직업(섀도어·듀얼블레이더·카데나) — 공식: 4×주스탯 + 부스탯1 + 부스탯2 */
        if (clsKey === '섀도어' || clsKey === '듀얼블레이더' || clsKey === '카데나') cS += ct.STR || 0;
      }
      const cAtk2 = (_isMag ? (cc.mag && cc.mag.total) : (cc.atk && cc.atk.total)) || 0;
      const cFd = 1 + ((cc.fd || 0) / 100);
      return Math.floor(((cMul * cM + cS) / 100) * cAtk2
        * (1 + ((cc.dmg || 0) + (cc.boss || 0)) / 100) * (1.35 + (cc.cd || 0) / 100) * cFd);
    };
    let siteCpBase = siteCp, siteCpNoble = siteCp, cpHasNoble = false, cpGuildOn = false;
    if (reconOn && clsKey === '제논' && state._cleanBase) {
      /* v229 — 제논 cpBase: v228 의 제논 카드 경로(_clean + 3스탯 평균)와 같은 환산 카드에서 길드만 뺀 것 */
      try { siteCpBase = cpOfClean(state._cleanBase); } catch (eCppBx) { siteCpBase = siteCp; }
    } else if (reconOn && state._cpCleanBase) {
      try { siteCpBase = cpOfClean(state._cpCleanBase); } catch (eCppB) {}
    }
    if (reconOn && state._cpClean) {
      try {
        /* v228 — 제논 CP: 공식 CP 식은 「스킬 제공 스탯」을 빼는 카드가 아니라
         * 스탯 재구성(환산 카드, _clean) 위에서 계산돼요(12-29 끄므늑 실측 74,335,152 · 오차 0.011%).
         * 다른 직업은 종전대로 CP 전용 카드(_cpClean)를 써요. */
        const cpCard = (clsKey === '제논' && state._clean) ? state._clean : state._cpClean;
        siteCpNoble = cpOfClean(cpCard);
        const ckCp = (typeof CP_CLS_K !== 'undefined' && CP_CLS_K[clsKey]) ? CP_CLS_K[clsKey] : 1;
        if (ckCp !== 1) siteCpNoble = Math.round(siteCpNoble * ckCp);
        if (state._cpClean === state._cpCleanBase) siteCp = siteCpBase;
        cpAnchored = false; cpComboDiff = true;
      } catch (eCpp) {}
    }
    /* v198 — 노블레스 패시브 유무 (표시 문구용) */
    try {
      const _gn = ((state.data && state.data.recon && state.data.recon.guild) || []);
      for (let _gi = 0; _gi < _gn.length; _gi++) {
        const _nm = String(_gn[_gi] && _gn[_gi].n || '');
        if (/킬링 머신|방어력은 숫자일 뿐|길드의 이름으로|크게 한방/.test(_nm)) cpHasNoble = true;
        if (/길드의 노하우|킬링 머신|방어력은 숫자일 뿐|길드의 이름으로|크게 한방/.test(_nm)) cpGuildOn = true;
      }
    } catch (eGNo) {}
    /* v197 호환: cp(기본 전투력)는 길드 패시브까지 뺀 노버프 값, cpNoble 은 길드·노블레스 패시브를 넣은 실전 전투력이에요. */
    siteCp = siteCpBase;
    const dps = Math.round(2.007 * Math.pow(Math.max(1, estConvert), 2.4248));

    /* ══ v176 — 전투력 자동 검산 ══
     *  깡스탯(장착 프리셋 기준) Φ 와 넥슨 API character/stat 스탯창 Φ 를 비교해요.
     *  Φ = (4·주스탯 + 부스탯) × 공격력 × (100 + 데미지 + 보공) × (135 + 크뎀)  (CP33 모델과 같은 네 항)
     *  · 스탯창에는 인게임 버프가 섞여 있어 차트 Φ ≥ 깡스탯 Φ 가 정상 (0.60 ~ 1.08 허용).
     *  · 범위를 벗어나면 재구성 누락·과다로 보고 ok=false → 화면에 검산 경고를 띄운다. */
    let cpCheck = null;
    if (reconOn) {
      const cm = {};
      const fs = ((state.data || {}).stat || {}).final_stat || [];
      for (let ci = 0; ci < fs.length; ci++) cm[String(fs[ci].stat_name)] = U.num(fs[ci].stat_value);
      const cMain = cm[mp0.mainName] || main || 1, cSub = cm[mp0.subName] || sub || 1;
      const cAtk = cm['공격력'] || cm['마력'] || atk || 1;
      const cDmg = cm['데미지'] || 0, cBoss = cm['보스 몬스터 데미지'] || 0, cCd = cm['크리티컬 데미지'] || 0;
      const cleanPhi = (4 * main + sub) * atk * (100 + dmg + boss) * (135 + cd);
      const chartPhi = (4 * cMain + cSub) * cAtk * (100 + cDmg + cBoss) * (135 + cCd);
      const phiRatio = chartPhi > 0 ? cleanPhi / chartPhi : 1;
      const apiSa = cm['최대 스탯공격력'] || 0;
      const apiCp = statVal('전투력');
      cpCheck = { ok: (phiRatio >= 0.60 && phiRatio <= 1.15), apiCp: Math.round(apiCp),
        cleanCp: Math.round(apiCp * phiRatio), phiRatio: Math.round(phiRatio * 10000) / 10000,
        apiSa: Math.round(apiSa), cleanSa: Math.round(saRaw),
        apiBuffed: apiSa > 0 ? Math.round(apiSa / Math.max(1, saRaw) * 1000) / 1000 : null };
    }

    return {
      cpCheck: cpCheck, cpComboDiff: cpComboDiff,
      cp: siteCp, cpBase: siteCpBase, cpNoble: siteCpNoble, cpLive: siteCpNoble,
      cpGuildDelta: Math.round(siteCpNoble - siteCpBase), cpHasNoble: cpHasNoble, cpGuildOn: cpGuildOn,
      cpAnchored: cpAnchored, cpSetDelta: cpSetDelta,
      cpConv: Math.round(convCp), rawCp: statVal('전투력'), sa: Math.round(sa), statAtk: statAtkCalc,
      pf: pf, saRatio: saRatio,
      estConvert, estHexa, coreSum: cores.reduce((a, c) => a + U.num(c.lv), 0),
      boss300: Math.round((clsKey === '히어로' && !reconOn ? estConvert * heroBoss300Mult(ignore, false)
        : estConvert * (reconOn ? nonHeroBoss300MultR(ignore, false, worldNow.indexOf('챌린저스') >= 0)
                                : nonHeroBoss300Mult(ignore, false, worldNow.indexOf('챌린저스') >= 0))) * (reconOn ? RECON_FIT.boss300 : 1)),
      hexa300: hexa300Val, hexa300Cut: hexa300Cut,
      hexaCut: hexaCut, reconOn: reconOn, xenLow: (xenLow || xenLowR), xenLowR: xenLowR,
      forceArc: (reconOn && state._clean && state._clean.arcForce != null) ? state._clean.arcForce : null,
      forceAut: (reconOn && state._clean && state._clean.autForce != null) ? state._clean.autForce : null,
      reconCard: (reconOn && state._clean) ? { totals: state._clean.totals, atk: state._clean.atk.total, dmg: state._clean.dmg, boss: state._clean.boss, cd: state._clean.cd, crit: state._clean.crit, fd: state._clean.fd, ignore: state._clean.ignoreEff, arcForce: state._clean.arcForce, autForce: state._clean.autForce, symArc: state._clean.symArc, symAut: state._clean.symAut,
        /* v258 — 사냥·보스 세팅 최적화용 보강 필드(기존 필드 그대로, 읽기 전용 추가) */
        pct: state._clean.pct, atkPct: state._clean.atk.pct, mag: state._clean.mag.total, normal: state._clean.normal, ignoreAdd: state._clean.ignoreAdd, compIgnore: state._clean.compIgnore, buffDur: state._clean.buffDur, hpPct: state._clean.hpPct } : null,
      cpCard: (reconOn && state._cpCleanBase) ? { totals: state._cpCleanBase.totals, atk: state._cpCleanBase.atk.total, mag: state._cpCleanBase.mag.total, dmg: state._cpCleanBase.dmg, boss: state._cpCleanBase.boss, cd: state._cpCleanBase.cd, fd: state._cpCleanBase.fd } : null,
      cpCardLive: (reconOn && state._cpClean) ? { totals: state._cpClean.totals, atk: state._cpClean.atk.total, mag: state._cpClean.mag.total, dmg: state._cpClean.dmg, boss: state._cpClean.boss, cd: state._cpClean.cd, fd: state._cpClean.fd } : null,
      boss380: estConvert, hexa380: estHexa, conv: estConvert, hexa: estHexa,
      dps, cls, coef,
      main: Math.round(newMain), sub, atk: Math.round(newAtk),
      dmg, boss, cd, ignore, fd, criRate,
      totalBossDmg: Math.round(100 + dmg + boss + dBoss),
      totalCd: cd + dCd, hexaRatio: hp,
      eq: sumOptions(items(state.preset.eq).map(it => it.total || {})),
      pot: items(state.preset.eq).reduce((a, it) => {
        const p = itemPotentialSum(it);
        Object.keys(p).forEach(k => a[k] = (a[k] || 0) + p[k]);
        return a;
      }, {})
    };
  }

  // 스펙 그래프 6각: 동환산 평균 대비 상대 위치
  //  사이트 SVG 실측(2026-12-15, 다꺼): 스탯 0.4825 · 공마 0.4932 · 공마% 0.3078 · 보뎀 0.5712 · 크뎀 0.6034 · 방무 0.6168,
  //  동환산 평균 육각형은 6축 모두 0.4607 고정. 장비 프리셋을 1번으로 바꿔도 그래프는 그대로(자체 최적화=최고 스펙 기준).
  const RADAR_AVG = 0.4607;
  //  RADAR_K 는 사이트 SVG 축값과 1:1이 되도록 잡은 계수 (raw ÷ (K · 환산)).
  //  2026-12-15 12차: 환산이 96,809로 복구된 뒤 다꺼 축값을 사이트(스탯 0.4825 · 공마 0.4932 · 공마% 0.3078 · 보뎀 0.5712 · 크뎀 0.6034 · 방무 0.6168)에 다시 맞췄어요.
  const RADAR_K = { stat: 1.3916, atk: 0.15689, atkPct: 0.0071869, boss: 0.012309, cd: 0.0052388, ignore: 0.0016097 };
  function radar() {
    // 그래프는 프리셋 선택과 무관하게 "자체 최적화"(최고 스펙) 프리셋 기준 — 사이트 동작과 동일
    const saved = Object.assign({}, state.preset);
    let s;
    try {
      let best = null;
      try { best = autoSelectPresets(); } catch (e) { best = null; }
      if (best) state.preset = { eq: best.eq, ab: best.ab, ur: best.ur, lk: best.lk };
      s = spec();
    } finally {
      state.preset = saved;
    }
    const conv = Math.max(1000, s.estConvert);
    const K = RADAR_K;
    const atkPct = 100 + ((s.pot && s.pot.atkPct) || 0) + ((s.eq && s.eq.atkPct) || 0);
    const axes = [
      { key: 'stat', label: '스탯', v: U.clamp(s.main / (K.stat * conv), 0.12, 1.12) },
      { key: 'atk', label: '공마', v: U.clamp(s.atk / (K.atk * conv), 0.12, 1.12) },
      { key: 'atkPct', label: '공마%', v: U.clamp(atkPct / (K.atkPct * conv), 0.12, 1.12) },
      { key: 'boss', label: '보뎀', v: U.clamp(s.totalBossDmg / (K.boss * conv), 0.12, 1.12) },
      { key: 'cd', label: '크뎀', v: U.clamp((135 + s.totalCd) / (K.cd * conv), 0.12, 1.12) },
      { key: 'ignore', label: '방무', v: U.clamp(s.ignore / (K.ignore * conv), 0.12, 1.12) }
    ];
    return { axes, avg: axes.map(() => RADAR_AVG), conv };
  }

  // 특정 스펙 증가가 환산을 얼마나 올리는지 (스탯공격력 비율 → 환산 지수)
  function sa0Of(s) { return statVal('최대 스탯공격력') || (s && s.sa) || 1; }
  function convGain(d) {
    d = d || {};
    const s = spec();
    const mainN = s.main + U.num(d.stat);
    const atkN = s.atk + U.num(d.atk);
    /* 36차: 스탯·공격력은 그 캐릭 스공에서의 국소 지수(convExpAt), 보공·크뎀·최종뎀은 CONV_B_MULT. */
    const statR = ((4 * mainN + s.sub) / (4 * s.main + s.sub)) * (atkN / s.atk);
    const multR = ((100 + s.boss + s.dmg + U.num(d.boss)) / Math.max(1, 100 + s.boss + s.dmg))
      * ((100 + s.cd + U.num(d.cd)) / Math.max(1, 100 + s.cd))
      * ((1 + (s.fd + U.num(d.fd)) / 100) / (1 + s.fd / 100));
    const ratio = Math.pow(statR, convExpAt(s.sa)) * Math.pow(multR, CONV_B_MULT);
    return s.estConvert * (ratio - 1);
  }

  /* =========================================================
   * 5-1. v174 — 스펙 효율 (주요 8 · 세부 13)
   *   · convGain() 과 같은 채널(스탯·공격력 → convExpAt 곡선, 보공·크뎀·최종뎀 → CONV_B_MULT,
   *     방무 → 방어율 계수 비 × CONV_B_MULT)로 「같은 환산 상승」을 서로 바꿔요.
   *   · 최종뎀% = (환산 비율)^2.4248 − 1 — spec() 의 dps = 2.007 × 환산^2.4248 식 그대로
   *   · 주스탯 = 같은 효과를 내는 주스탯 증가량(엔진의 총 주스탯 기준), 환산 = 환산 증가량
   *   · opts.vals = { key: value } 로 세부 13칸 수치를 바꾸고, opts.unit = 'pct' | 'stat' | 'conv'
   * ========================================================= */
  const EFF_DPS_EXP = 2.4248;
  /* 막대 채움 반값(k) — fill = 100 × v ÷ (v + k)  (값이 커질수록 완만하게 차오름) */
  const EFF_MAIN_SCALE = {
    boss40: 8, boss45: 9, ignAdd: 8, ignWear: 12, nineLv: 0.25, cd3: 4, atk1: 8, allStat1: 400
  };
  const EFF_MAGE_RE = /아크메이지|비숍|에반|루미너스|키네시스|일리움|레테|배틀메이지|플레임위자드|칼리|썬콜|불독/;
  function effDefFactor(def, ignPct) {
    return Math.max(0.02, 1 - (U.num(def) / 100) * (1 - U.clamp(U.num(ignPct), 0, 100) / 100));
  }
  function specEfficiency(opts) {
    const o = opts || {};
    const s = spec();
    const mp = mainStatPair(s.cls || '');
    const exp = Math.max(0.05, convExpAt(s.sa));
    const E = Math.max(1, U.num(s.estConvert));
    const main = Math.max(1, U.num(s.main)), sub = Math.max(0, U.num(s.sub)), atk = Math.max(1, U.num(s.atk));
    const boss = U.num(s.boss), dmg = U.num(s.dmg), cd = U.num(s.cd), fd = U.num(s.fd), ign = U.num(s.ignore);
    const lv = U.num((state.data && (state.data.level || (state.data.basic && state.data.basic.character_level))) || 0);
    const isMag = EFF_MAGE_RE.test(String(s.cls || ''));
    const atkWord = isMag ? '마력' : '공격력';
    const mainLbl = (mp.mainName === 'STR+DEX+LUK') ? '주스탯' : (mp.mainName === 'HP' ? 'HP' : (mp.mainName || '주스탯'));
    const subLbl = (mp.subName && mp.subName !== mainLbl) ? mp.subName : '부스탯';
    function rStat(statR) { return Math.pow(Math.max(1e-9, statR), exp); }
    function rMult(multR) { return Math.pow(Math.max(1e-9, multR), CONV_B_MULT); }
    function rIgn(def, ignAfter) { return Math.pow(effDefFactor(def, ignAfter) / effDefFactor(def, ign), CONV_B_MULT); }
    function outOf(r) {
      r = Math.max(0, r);
      return { ratio: r,
        pct: (Math.pow(r, EFF_DPS_EXP) - 1) * 100,
        conv: E * (r - 1),
        stat: (Math.pow(r, 1 / exp) - 1) * (4 * main + sub) / 4 };
    }
    /* v257 — 주요 8종을 maplescouter 실측(2026-01-01 뢰잔·다꺼)과 1:1 교정.
     *  · 보공 40/45% 당 공마% = (1+공마%)×보공/(100+보공+데미지) — 공마% 환산.
     *  · 크뎀 3%·9렙당2·올스탯 1% = 주스탯% / 깡스탯 등가(주스탯% 환산).
     *  · 공마 1당 주스탯 = 공마% 적용 전 깡공마 1의 상대 상승 ÷ 깡주스탯 1의 상대 상승.
     *  · 방무 = 380% 보스 기준 추가 40%의 상대 상승을 공마%로 환산(착용 40%는 1/0.6 − 1 비로 5/3).
     *    방어율 무시는 재구성 카드(ignore) 대비 실측 사이트의 유효 방무가 더 높아(고방무 구간)
     *    전직업 공통 곡선 r_eff = 0.083·r^0.535 로 보정했어요(직업별 상수 없음). */
    const rc = state._clean || null;
    const mainNm = mp.mainName || 'STR', subNm = (mp.subName && mp.subName !== mainNm) ? mp.subName : 'DEX';
    let bMain, bSub, pMain, atkB, atkPctV, aTot;
    /* v264 — 마법사(isMag)는 RECON 카드의 물리 공격력(rc.atk)이 아니라 마력(rc.mag)으로 계산해요.
       종전에는 rc.atk 를 그대로 써서 마법사 직업의 스펙 효율(보공 40%당 마력% 등)이 크게 낮게 나왔어요(이상민초 7.58 vs ms 12). */
    const rcA = (isMag && rc && rc.mag) ? rc.mag : (rc && rc.atk);
    function rcPct(o) { return U.num(o && o.pct) + (isMag ? U.num(o && o.magPct) : 0); }
    if (rc && rc.basic && rc.pct && rcA && rc.basic[mainNm] !== undefined) {
      bMain = U.num(rc.basic[mainNm]); bSub = U.num(rc.basic[subNm]);
      pMain = U.num(rc.pct[mainNm]); atkB = U.num(rcA.basic); atkPctV = rcPct(rcA); aTot = U.num(rcA.total) || atk;
    } else {
      var pp = (rc && rc.pct) ? U.num(rc.pct[mainNm]) : U.num((s.pot && s.pot.mainPct) || 0);
      var ap = rcA ? rcPct(rcA) : U.num((s.pot && s.pot.atkPct) || 0);
      pMain = pp; atkPctV = ap;
      bMain = rc && rc.basic && rc.basic[mainNm] !== undefined ? U.num(rc.basic[mainNm]) : Math.max(1, main / (1 + pp / 100));
      bSub = rc && rc.basic && rc.basic[subNm] !== undefined ? U.num(rc.basic[subNm]) : Math.max(0, sub / (1 + pp / 100));
      atkB = rcA ? U.num(rcA.basic) : Math.max(1, atk / (1 + ap / 100));
      aTot = rcA ? (U.num(rcA.total) || atk) : atk;
    }
    bMain = Math.max(1, bMain); atkB = Math.max(1, atkB); aTot = Math.max(1, aTot);
    const rows = [];
    function pushMain(key, label, value, k) {
      var v = Math.max(0, U.num(value));
      var fill = 100 * v / (v + (k > 0 ? k : 1));
      rows.push({ key: key, label: label, value: v, fill: Math.max(0, Math.min(100, fill)) });
    }
    const atkTag = isMag ? '마력%' : '공마%';
    const atk12Raw = 12 * atkB / aTot;                        /* +공마 12% 의 상대 상승(%) */
    const gainBoss40 = 40 * 100 / Math.max(1, 100 + boss + dmg);
    const boss40v = atk12Raw > 0 ? (12 * gainBoss40 / atk12Raw) : 0;
    pushMain('boss40', '보공 40%당 ' + atkTag, boss40v, EFF_MAIN_SCALE.boss40);
    pushMain('boss45', '보공 45%당 ' + atkTag, boss40v * 45 / 40, EFF_MAIN_SCALE.boss45);
    let rr = Math.max(0, Math.min(0.95, 1 - ign / 100));
    let rEff = Math.min(0.25, 0.083 * Math.pow(Math.max(1e-9, rr), 0.535));
    let gain380 = (1 - 3.8 * rEff * 0.6) / Math.max(0.05, 1 - 3.8 * rEff) - 1;
    const ignAddV = atk12Raw > 0 ? (12 * gain380 * 100 / (0.795 * atk12Raw) * 0.94) : 0;
    pushMain('ignAdd', '추가방무 40%당 ' + atkTag, ignAddV, EFF_MAIN_SCALE.ignAdd);
    pushMain('ignWear', '착용방무 40%당 ' + atkTag, ignAddV * 5 / 3, EFF_MAIN_SCALE.ignWear);
    const nineFlat = lv > 0 ? Math.floor(Math.min(300, lv) / 9) * 2 : 0;
    pushMain('nineLv', '9렙당2 등가주스탯%', nineFlat * (1 + pMain / 100) * 100 / bMain, EFF_MAIN_SCALE.nineLv);
    const cr = Math.max(0, Math.min(100, U.num(s.criRate))) / 100;
    const critMult = 1 + cr * (0.35 + cd / 100);
    const cdGain = critMult > 0 ? (cr * 3 / 100) / critMult : 0;
    const perMainPct = (bMain / 100) / main;
    pushMain('cd3', '크뎀 3%당 주스탯%', perMainPct > 0 ? cdGain / perMainPct : 0, EFF_MAIN_SCALE.cd3);
    const gAtk1 = (1 + atkPctV / 100) / aTot;
    const gStat1 = 4 * (1 + pMain / 100) / (4 * main + sub);
    pushMain('atk1', (isMag ? '마력' : '공마') + ' 1당 주스탯', gStat1 > 0 ? 0.90 * gAtk1 / gStat1 : 0, EFF_MAIN_SCALE.atk1);
    pushMain('allStat1', '올스탯 1%당 주스탯', (bMain + bSub / 4) / 100 / (1 + pMain / 100), EFF_MAIN_SCALE.allStat1);

    const vals = (o.vals && typeof o.vals === 'object') ? o.vals : {};
    const detail = [];
    function addRow(key, label, def, fn) {
      let v = vals[key];
      if (v === undefined || v === null || v === '') v = def; else v = U.num(v, def);
      if (!(v >= 0)) v = 0;
      detail.push({ key: key, label: label, def: def, value: v, out: outOf(fn(v)) });
    }
    addRow('boss', '보총뎀', 40, v => rMult((100 + boss + dmg + v) / Math.max(1, 100 + boss + dmg)));
    addRow('atk', atkWord, 30, v => rStat((atk + v) / atk));
    addRow('atkPct', atkWord + '%', 12, v => rStat(1 + v / 100));
    addRow('cd', '크뎀', 8, v => rMult((100 + cd + v) / Math.max(1, 100 + cd)));
    addRow('ign300', '방무(300)', 40, v => rIgn(300, 100 * (1 - (1 - ign / 100) * (1 - U.clamp(v, 0, 100) / 100))));
    addRow('ign380', '방무(380)', 40, v => rIgn(380, 100 * (1 - (1 - ign / 100) * (1 - U.clamp(v, 0, 100) / 100))));
    addRow('main', mainLbl, 30, v => rStat((4 * (main + v) + sub) / (4 * main + sub)));
    addRow('mainPct', mainLbl + '%', 12, v => rStat((4 * main * (1 + v / 100) + sub) / (4 * main + sub)));
    addRow('mainRaw', '%미반영 ' + mainLbl, 200, v => rStat((4 * (main + v) + sub) / (4 * main + sub)));
    addRow('sub', subLbl, 30, v => rStat((4 * main + sub + v) / (4 * main + sub)));
    addRow('subPct', subLbl + '%', 12, v => rStat((4 * main + sub * (1 + v / 100)) / (4 * main + sub)));
    addRow('subRaw', '%미반영 ' + subLbl, 200, v => rStat((4 * main + sub + v) / (4 * main + sub)));
    addRow('allStatPct', '올스탯%', 9, v => rStat(1 + v / 100));
    const unit = (o.unit === 'stat' || o.unit === 'conv') ? o.unit : 'pct';
    return {
      cls: s.cls || '', isMag: isMag, atkWord: atkWord, mainLbl: mainLbl, subLbl: subLbl,
      level: lv, unit: unit, conv: E, exp: exp, main: rows, detail: detail,
      base: { main: main, sub: sub, atk: atk, boss: boss, dmg: dmg, cd: cd, fd: fd, ignore: ign }
    };
  }

  /* =========================================================
   * 6. 보스컷
   * =======================================================*/
  /* 보스컷 배율 지수 — 환산주스탯(maplescouter) 「보스컷 배율」은 실제 DPS 비율이에요.
   *  헥사환산은 DPS의 2.4248제곱에 비례(core.js dps 식: 2.007 × 환산^2.4248)하므로,
   *  배율(%) = (내 헥사환산 ÷ 요구 헥사환산)^2.4248 — 100% = 솔플 최소컷, 200% = 2배 딜(여유컷).
   *  v152: 예전에는 hv/b.req 를 그대로 썼는데 b.req 가 「검마 기준 상대 요구치」라 하드 스우 5,017% 같은
   *  과대 배율이 나왔어요. req 를 실제 요구 헥사환산으로 바꾸고 이 지수를 써요(maplescouter 실측 일치). */
  const BOSS_CUT_EXP = 2.4248;
  /* v154 — maplescouter 보스컷처럼 「레벨 배율」과 「아케인/어센틱 포스 배율」을 반영해요.
   *  · 레벨 배율(캐릭터 − 보스): +5 이상 120% · +4 118% · +3 116% · +2 114% · +1 112% · 0 110%
   *    −1 105.84% · −2 100.7% · −3 96.72% · −4 91.8% · −5~−40 은 2.5%p씩 감소(40레벨 차 0%)
   *  · 아케인포스: 보유/요구 100% 100% · 110% 110% · 130% 130% · 150% 이상 150% (최대 150%)
   *  · 어센틱포스: 요구 이하면 1%p씩 감소, 초과 10마다 +5%p, 요구+50 이상 125% (최대 125%)
   *  · 최종 배율 = (레벨 배율 / 120%) × (포스 배율 / 최대 포스 배율[아케인 150% · 어센틱 125%])
   *  · 배율(%) = (내 헥사환산 ÷ 요구 헥사환산)^2.4248 × 최종 배율 × 100 */
  function bossLvMult(userLv, bossLv) {
    const u = U.num(userLv), b = U.num(bossLv);
    if (!(u > 0) || !(b > 0)) return 1.2;
    const d = u - b;
    if (d >= 5) return 1.2;
    if (d >= 0) return 1.1 + 0.02 * d;
    if (d === -1) return 1.0584;
    if (d === -2) return 1.007;
    if (d === -3) return 0.9672;
    if (d === -4) return 0.918;
    if (d <= -40) return 0;
    return 2.5 * (40 + d) / 100;   /* v169: maplescouter 레벨 계수와 같은 정확값(올림 제거 · d=-9 77.5%) */
  }
  function bossForceMult(have, need, kind, cap) {
    const f = U.num(have), r = U.num(need), k = String(kind || 'aut') === 'arc' ? 'arc' : 'aut';
    if (!(r > 0)) return { mult: 1, max: 1, ratio: 1, kind: k };
    /* v206 — 상한(max)은 보스별 「상시 포스 배율」(b.fcap)을 우선해요: 검은 마법사 2종 1.1 · 없으면 아케인 1.5 · 어센틱 1.25.
       maplescouter 툴팁 실측(IMG_4916): 검마 "아케인포스 1320 / 유저 1380 / 배율 100% · 최종뎀 9.09% 반감 (기준 1.1배 1452)".
       검마는 요구 1,320의 1.3배(1,716)가 일반적으로 불가능해 상시 기준이 110%예요(다른 아케인 보스는 150%). */
    const capN = U.num(cap);
    const max = (k === 'arc') ? (capN > 0 ? capN : 1.5) : 1.25;
    /* 보유 포스를 알 수 없으면(심볼 정보 없음) 포스 배율은 건너뛰어요(풀 배율) */
    if (have === null || have === undefined || have === "" || !isFinite(Number(have))) return { mult: max, max: max, ratio: 1, kind: k };
    let m;
    if (k === 'arc') {
      const q = f / r;
      if (q >= 1.5) m = 1.5;
      else if (q >= 1.3) m = 1.3;
      else if (q >= 1.1) m = 1.1;
      else if (q >= 1.0) m = 1.0;
      else if (q >= 0.7) m = 0.8;
      else if (q >= 0.5) m = 0.7;
      else if (q >= 0.3) m = 0.6;
      else if (q >= 0.1) m = 0.3;
      else m = 0.1;
    } else {
      const d = f - r;
      if (d >= 50) m = 1.25;
      else if (d >= 0) m = 1 + d * 0.005;
      else m = Math.max(0.05, 1 + d * 0.01);
    }
    /* v206 — 사이트 보스컷은 어느 구간이든 「기준 상시 배율」로 나눠요: 검마 1,270/1,320 → 80%/110%=72.7%,
       1,380/1,320 → 100%/110%=90.9%(9.09% 반감) · 일반 아케인 1.3배 → 130%/150% · 어센틱 125% 기준.
       (v169 의 m<1 이면 ratio=m 특례는 검마 상한을 100%로 잘못 본 데서 나온 값이라 제거했어요.) */
    const ratio = m / max;
    return { mult: m, max: max, ratio: ratio, kind: k };
  }
  /* v212 — maplescouter 심볼(S) 배율. 「해당 지역 심볼이 최고 레벨이 아님」이면 최종뎀 약 −1.9%.
   *  2026-12-25 다꺼 실측: 하드 발드릭스(탈라하트 Lv.7) 30.40 → 29.82% · 노말 유피테르 19.08 → 18.77%
   *  (하드 카링 등 나머지 18타일과 같은 잣대로 역산: 0.9490 / (1.16/1.2) = 0.9812).
   *  보스별 cutM — maplescouter 가 따로 적용하는 보스 배율 보정(2026-12-25 다꺼 실측):
   *    카링 4난이도 0.97757 · 익스트림 스우 0.98108 (적용 헥사 93,061 / 93,199 의 감소분). */
  const SYM_RATIO_BAD = 0.981;
  function bossCutMult(opts, boss) {
    const o = opts || {}, b = boss || {};
    const kind = String(b.kind || 'aut') === 'arc' ? 'arc' : 'aut';
    const lvM = bossLvMult(o.level, b.lv);
    const fm = bossForceMult(kind === 'arc' ? o.arc : o.aut, b.force, kind, b.fcap);
    const lvRatio = lvM / 1.2;
    const symR = b.symBad ? SYM_RATIO_BAD : 1;
    const cm = U.num(b.cutM, 1) || 1;
    const totalRatio = lvRatio * fm.ratio * symR * cm;
    /* 소수점 부동오차 여유 */
    const lvBadge = lvM < 1.2 - 1e-9;
    const fBadge = U.num(b.force) > 0 && fm.mult < fm.max - 1e-9;
    return { lvMult: lvM, lvRatio: lvRatio, forceMult: fm.mult, forceMax: fm.max, forceRatio: fm.ratio,
      symRatio: symR, cutM: cm, totalRatio: totalRatio, lvBadge: lvBadge, fBadge: fBadge, kind: kind };
  }
  function bossCutRatio(hexaValue, req, multRatio) {
    const hv = U.num(hexaValue), r = U.num(req);
    if (!(hv > 0) || !(r > 0)) return 0;
    const m = (multRatio == null) ? 1 : U.num(multRatio, 1);
    return Math.pow(hv / r, BOSS_CUT_EXP) * m;
  }
  /* v172 — maplescouter 보스컷 판정 밴드 (2026-12-21 사이트 DOM 실측)
   *   · 6인: ≥2.5 솔플 여유컷(빨강) · ≥1.5 초록(1.5~2.0 솔플 가능 · 2.0~ 솔플 여유컷) · ≥0.9 주황(0.9~1.1 솔플 최소컷 · 1.1~ 솔플 가능)
   *           · ≥0.25 파랑(파티격 가능) · ≥0.15 보라(파티 최소컷) · 그 아래 불가능
   *   · 3인: 파랑 ≥0.36 · 보라 ≥0.3 (솔플 밴드는 같음)
   *   · 2인: 파랑 ≥0.55 · 보라 ≥0.45
   *   · 1인(힐데 등): 파티 없음 — 0.9 미만 불가능
   *   · 4·5인(게임에 없는 인원): 6인과 같은 밴드로 둠 */
  function cutBandOf(ratio, party) {
    const r = U.num(ratio), p = U.num(party, 1);
    const blue = p === 3 ? 0.36 : (p === 2 ? 0.55 : 0.25);
    const purple = p === 3 ? 0.3 : (p === 2 ? 0.45 : 0.15);
    if (r >= 2.5) return { label: '솔플 여유컷', cls: 'ok', tone: 'red' };
    if (r >= 1.5) return { label: (r >= 2.0 ? '솔플 여유컷' : '솔플 가능'), cls: 'ok', tone: 'green' };
    if (r >= 0.9) return { label: (r >= 1.1 ? '솔플 가능' : '솔플 최소컷'), cls: 'ok', tone: 'orange' };
    if (p !== 1 && r >= blue) return { label: '파티격 가능', cls: 'party', tone: 'blue' };
    if (p !== 1 && r >= purple) return { label: '파티 최소컷', cls: 'party', tone: 'purple' };
    return { label: '불가능', cls: 'no', tone: 'gray' };
  }
  /* v176 — 순수 스탯 재구성(깡스탯) 경로에서만 쓰는 보스컷 요구치 미세 보정.
   *  IMG_4842(뢰잔 20타일, 2026-12-21 16:12 · 20분) 20타일 배율을 0.01%p까지 일치시키려고
   *  hexaCut 35,176 기준 각 보스 요구 헥사환산을 ±0.02% 안에서 맞춘 값이에요. 옛 character/stat 경로는 원래 표 그대로. */
  var RECON_REQ_FIX = {
    '익스트림 스우': 63310, '노말 대적자': 51287, '노말 칼로스': 47147, '이지 카링': 39176, '하드 세렌': 36020,
    '이지 대적자': 33088, '이지 칼로스': 30110, '하드 검은 마법사': 26816, '익스트림 검은 마법사': 94392, '노말 세렌': 25345,
    '하드 진 힐라': 21258, '하드 듄켈': 20036, '카오스 더스크': 19609, '카오스 가엔슬': 21442,
    '하드 윌': 18263, '하드 루시드': 24954, '노말 진 힐라': 15891, '하드 데미안': 13932
  };
  /* v180 — 제논 저스펙 전용 보스컷 요구 헥사환산. IMG_4850(끄므늑 maplescouter 17타일) 배율에 맞춘
   *  요구치(레벨·포스 배율은 종전 표 그대로 두고 요구 헥사환산만 보정). v181 부터 RECON 경로의 제논 저스펙도 이 표를 우선해요. */
  var XENON_LOW_CUT_FIX = {
    '하드 힐데': 40599, '이지 카링': 36185, '하드 세렌': 33782, '이지 대적자': 29986, '이지 칼로스': 27052,
    '하드 검은 마법사': 24470, '노말 세렌': 23873, '노멀 힐데': 20767, '하드 진 힐라': 19326, '하드 듄켈': 18287,
    '카오스 더스크': 17899, '카오스 가엔슬': 19574, '하드 윌': 16670, '하드 루시드': 23002,
    '노말 진 힐라': 14523, '하드 데미안': 12733, '하드 스우': 11300,
    '노말 더스크': 10050   /* 사이트(헥사300 기준) 1000% 이상 제외 → 엔진(헥사380 기준) 990% 로 남지 않게 */
  };
  /* EXTRA_CUTS(힐데)는 c5_spec.js 에서 같은 표를 읽어요 */
  function xenonLowCutReq(name) {
    if (name === '노멀 힐데' || name === '힐데 노멀') return 20767;
    if (name === '하드 힐데' || name === '힐데 하드') return 40599;
    return XENON_LOW_CUT_FIX[name] != null ? XENON_LOW_CUT_FIX[name] : null;
  }
  function bossCutRows(hexaValue, cutOpts) {
    const hv = hexaValue || spec().hexa380;
    const o = cutOpts || {};
    /* v212 — 방어율 300 보스(검은 마법사·아케인 보스)는 보스300 헥사환산 기준으로 컷을 계산해요(maplescouter 실측).
       hv300 이 없으면 종전처럼 380 헥사로 계산합니다. */
    const hv300 = (o.hv300 != null && U.num(o.hv300) > 0) ? U.num(o.hv300) : hv;
    /* 옵션이 없으면 현재 캐릭터(state.data) 레벨·심볼 포스로 계산해요 */
    let lv = U.num(o.level), arc = o.arc, aut = o.aut;
    try {
      if (!lv && state.data && state.data.level) lv = U.num(state.data.level);
      if (arc == null || aut == null) {
        const sy = (state.data && state.data.symbols) || {};
        let a = 0, b2 = 0, has = false;
        for (const k of ['arcane']) for (const x of (sy[k] || [])) { if (x && x.force != null) { a += U.num(x.force); has = true; } }
        for (const k of ['authentic', 'grand', 'prime']) for (const x of (sy[k] || [])) { if (x && x.force != null) { b2 += U.num(x.force); has = true; } }
        if (has) { if (arc == null) arc = a; if (aut == null) aut = b2; }
      }
    } catch (e) {}
    const opts2 = { level: lv, arc: arc, aut: aut };
    return state.bosses.map(b => {
      /* v169 — 레벨 반감은 «입장 레벨»이 아니라 «보스 몬스터 레벨»(bossLv)로 계산.
       *  patchBossGateLv 가 b.lv 를 입장 레벨로 덮어써서 익스트림 스우(190)·하드 검은마법사(255) 등이 틀어졌어요. */
      const bossLv = (b.bossLv != null && U.num(b.bossLv) > 0) ? U.num(b.bossLv) : b.lv;
      const symBad = (typeof o.symTest === 'function') ? !!o.symTest(b.name) : !!(o.symBad && o.symBad[b.name]);
      const wm = bossCutMult(opts2, { lv: bossLv, force: b.force, kind: b.kind, fcap: b.fcap, cutM: b.cutM, symBad: symBad });
      const xReq = state._xenLow ? xenonLowCutReq(b.name) : null;
      /* v181 — 제논 저스펙은 RECON 경로에서도 XENON_LOW_CUT_FIX 를 우선해요(v180 IMG_4850 17타일 기준) */
      const reqUse = (xReq != null) ? xReq : ((state._reconOn && RECON_REQ_FIX[b.name] != null) ? RECON_REQ_FIX[b.name] : b.req);
      const raw = bossCutRatio((U.num(b.guard) >= 380 ? hv : hv300), reqUse);
      const ratio = raw * wm.totalRatio;
      const band = cutBandOf(ratio, b.party);
      const verdict = band.label, cls = band.cls;
      return { boss: b.name, req: reqUse, ratio, ratioRaw: raw, verdict, cls, tone: band.tone, party: b.party, lv: b.lv, bossLv: bossLv, force: b.force, fcap: b.fcap, guard: b.guard,
        kind: wm.kind, lvMult: wm.lvMult, lvRatio: wm.lvRatio, forceMult: wm.forceMult, forceMax: wm.forceMax,
        forceRatio: wm.forceRatio, symBad: symBad, symRatio: wm.symRatio, cutM: wm.cutM, totalRatio: wm.totalRatio, lvBadge: wm.lvBadge, fBadge: wm.fBadge };
    });
  }

  /* =========================================================
   * 7. 파티 보스컷
   * =======================================================*/
  function partyCalc(members, bossName) {
    const boss = state.bosses.find(b => b.name === bossName) || state.bosses[7];
    const n = U.clamp(members.length || 1, 1, 6);
    const rows = members.map(m => {
      const hv = U.num(m.hexa);
      /* 보스환산 — 사이트 /ko/multi-result 값(헥사환산 × 보스별 계수). runParty 가 넣어 준 값이 있으면 그대로,
       *  없으면 검은마법사 실측 계수 0.9608 로 만들어요. */
      const bv = U.num(m.boss) || Math.round(hv * 0.9608);
      /* 26차-2 교체: 직업 계수 → 헥사환산 곡선. 요구환산 = 곡선(그 캐릭터의 헥사환산)
       *  × (그 보스의 표 요구치 ÷ 검마 107,500) × 보스 배율 × 포스 미달 보정. */
      const reqBase = partyReqOf(hv);
      const k = reqBase / SITE_JOB.base;
      const scale = PARTY_BOSS_SCALE[boss.name] || 1;
      const fm = forceMul(m.force, m.reqForce);
      const preq = (boss.preq != null ? boss.preq : boss.req);   /* v152: req 는 요구 헥사환산 — 파티 모형은 preq(호환) */
      const reqJob = Math.round(reqBase * (preq / SITE_JOB.base) * scale * fm);
      // 사이트 모형: 솔플배율 = 보스환산 ÷ (요구 환산 × 보스 계수 × 포스 미달 보정), 파티배율 = 그 합
      const solo = reqJob ? bv / reqJob : 0;
      return { name: m.name, cls: m.cls || '', lv: U.num(m.lv), fail: !!m.fail,
        hexa: hv, boss: bv, reqBase: Math.round(reqBase), coef: k, scale: scale, fm: fm, reqJob, solo, party: solo, share: 0 };
    });
    const sum = rows.reduce((a, r) => a + r.party, 0);
    rows.forEach(r => { r.share = sum ? r.party / sum : 0; });
    return {
      boss, n, rows, sum,
      clear: sum >= 1, remain: Math.max(0, 1 - sum),
      totalHexa: rows.reduce((a, r) => a + r.hexa, 0),
      // 참고: 인원 배율·시너지 자체 모형(사이트에는 없는 값) — 화면에서 참고용으로만 쓴다
      scale: PARTY_SCALE[n] || 1, syn: PARTY_SYNERGY[n] || 1,
      reqParty: Math.round((boss.preq != null ? boss.preq : boss.req) * (PARTY_SCALE[n] || 1) / (PARTY_SYNERGY[n] || 1))
    };
  }

  /* =========================================================
   * 8. 보스세팅 최적화 (하이퍼·유니온·링크·보약)
   * =======================================================*/
  // 스펙 효율 환산 계수 (효율 페이지 실측: 보공 40% ≈ 공마% 11.1, 크뎀 3% ≈ 주스탯% 11.9 …)
  const EFF = {
    boss40ToAtkPct: 11.1,
    boss45ToAtkPct: 13,
    ignore40ToAtkPct: 3.5,
    wearIgnore40ToAtkPct: 5.9,
    cd3ToMainPct: 11.9,
    atk1ToMain: 2.85,
    allStat1ToMain: 12,
    nineLvTo2MainPct: 6.06
  };

  function damageIndex(s) {
    // 보스 기준 종합 딜 지수 (방어율 반영)
    const guard = 380;
    const ignoreEff = 1 - (1 - U.clamp(s.ignore, 0, 100) / 100) * (1 - 0);
    const guardFactor = 1 - guard / 100 * (1 - U.clamp((s.ignore) / 100, 0, 0.999));
    const bossTerm = (100 + (s.boss || 0) + (s.dmg || 0)) / 100;
    const statTerm = ((4 * (s.main || 1) + (s.sub || 1)) / 100) * (s.atk || 1);
    // 크리티컬 데미지는 크확(최대 100%)과 곱해 한 번만 반영한다 (예전에는 cdTerm·criTerm 이중 계산)
    const criTerm = 1 + U.clamp((s.criRate || 0), 0, 100) / 100 * ((s.cd || 0) / 100);
    return statTerm * bossTerm * Math.max(0.02, guardFactor) * criTerm * (1 + (s.fd || 0) / 100) * ignoreEff;
  }

  // 하이퍼스탯 최적화: 남은 포인트를 한 칸씩 가장 이득인 곳에 배분
  //  startAlloc = 기존(이미 찍은) 하이퍼 배분. 주어지면 그 위에 '남은 포인트'만 더 배분해요.
  //  (maplescouter /ko/optimizer 실측: 하이퍼 700p·유니온 179칸을 꽉 쓴 다꺼는
  //   최적 = 기존, 최종뎀 상승량 0% — 즉 총량을 다시 나누는 게 아니라 남은 몫만 배분하는 의미)
  function optimizeHyper(s0, totalPoints, startAlloc) {
    const alloc = {};
    HYPER_STATS.forEach(h => alloc[h.key] = 0);
    let left = U.num(totalPoints);
    const s = Object.assign({}, s0);
    if (startAlloc) {
      HYPER_STATS.forEach(h => {
        const lv = Math.max(0, U.num(startAlloc[h.key]));
        if (!lv) return;
        alloc[h.key] = lv;              // s0에 이미 반영된 기존 배분 — 다시 더하지 않는다
        left -= lv * HYPER_POINT_PER_LV;
      });
      left = Math.max(0, left);
    }
    const cur = damageIndex(s);
    let guard = 0;
    while (left >= HYPER_POINT_PER_LV && guard++ < 200) {
      let best = null;
      HYPER_STATS.forEach(h => {
        if (alloc[h.key] >= h.max) return;
        const t = Object.assign({}, s);
        applyHyper(t, h, 1);
        const gain = damageIndex(t) / cur;
        if (!best || gain > best.gain) best = { key: h.key, gain, h };
      });
      if (!best || best.gain <= 1.0000001) break;
      alloc[best.key] += 1;
      applyHyper(s, best.h, 1);
      left -= HYPER_POINT_PER_LV;
    }
    return { alloc, left, before: cur, after: damageIndex(s), gainPct: (damageIndex(s) / cur - 1) * 100 };
  }

  function applyHyper(s, h, lv) {
    const add = h.per * lv;
    if (h.key === 'str') s.main = (s.main || 0) + add;
    else if (h.key === 'dex') s.sub = (s.sub || 0) + add;
    else if (h.key === 'atk') s.atk = (s.atk || 0) + add;
    else if (h.key === 'criRate') s.criRate = (s.criRate || 0) + add;
    else if (h.key === 'criDmg') s.cd = (s.cd || 0) + add;
    else if (h.key === 'ignore') s.ignore = s.ignore + add * (1 - s.ignore / 100);
    else if (h.key === 'dmg') s.dmg = (s.dmg || 0) + add;
    else if (h.key === 'boss') s.boss = (s.boss || 0) + add;
  }

  function optimizeUnion(s0, blocks, startAlloc) {
    const alloc = {};
    UNION_STATS.forEach(u => alloc[u.key] = 0);
    let left = U.num(blocks);
    const s = Object.assign({}, s0);
    if (startAlloc) {
      UNION_STATS.forEach(u => {
        const n = Math.max(0, U.num(startAlloc[u.key]));
        if (!n) return;
        alloc[u.key] = n;               // s0에 이미 반영된 기존 배분 — 다시 더하지 않는다
        left -= n;
      });
      left = Math.max(0, left);
    }
    const cur = damageIndex(s);
    let guard = 0;
    while (left >= 1 && guard++ < 2000) {
      let best = null;
      UNION_STATS.forEach(u => {
        if (alloc[u.key] >= (u.cap || 999)) return;
        const t = Object.assign({}, s);
        applyUnion(t, u, 1);
        const gain = damageIndex(t) / cur;
        if (!best || gain > best.gain) best = { u, gain };
      });
      if (!best || best.gain <= 1.0000001) break;
      alloc[best.u.key] += 1;
      applyUnion(s, best.u, 1);
      left -= 1;
    }
    return { alloc, left, gainPct: (damageIndex(s) / cur - 1) * 100 };
  }

  function applyUnion(s, u, blocks) {
    const add = u.per * blocks;
    if (u.key === 'str') s.main += add;
    else if (u.key === 'dex') s.sub += add;
    else if (u.key === 'atk') s.atk += add;
    else if (u.key === 'criRate') s.criRate += add;
    else if (u.key === 'criDmg') s.cd += add;
    else if (u.key === 'ignore') s.ignore = s.ignore + add * (1 - s.ignore / 100);
    else if (u.key === 'boss') s.boss += add;
  }

  /* =========================================================
   * 9. 스타포스 효율
   * =======================================================*/
  /* 스타포스 이벤트·할인 계수 */
  const SF_EVENT = {
    none: { cost: 1, destroy: 1 },          // 노이벤
    cost30: { cost: 0.7, destroy: 1 },      // 강화 비용 30% 할인
    destroy30: { cost: 1, destroy: 0.7 },   // 21성 이하 파괴 확률 30% 감소
    shining: { cost: 0.7, destroy: 0.7 }    // 샤이닝 스타포스
  };
  const SF_MVP_RATE = { '없음': 0, '브론즈': 0, '실버': 0.03, '골드': 0.05, '다이아': 0.1, '레드': 0.1 };

  /** 성(star) → [성공, 파괴, 유지] (이벤트·파괴방지 반영) */
  function sfRates(star, opt) {
    const o = opt || {};
    const ev = SF_EVENT[o.event] || SF_EVENT.none;
    const row = SF_RATE[star] || [0.01, 0.2];
    const p = Math.min(1, row[0]);
    const guarded = !!(o.protect && star >= 15 && star <= 17);   // 파괴방지는 15~17성만
    const b = guarded ? 0 : row[1] * ev.destroy;
    return { p, b, q: Math.max(0, 1 - p - b), protected: guarded };
  }

  /** 강화 1회 소모 메소 (이벤트·MVP·PC방·파괴방지 반영) */
  function sfTryCost(level, star, opt) {
    const o = opt || {};
    const base = sfBaseCost(level, star);
    if (o.protect && star >= 15 && star <= 17) return base * 3;   // 파괴방지 = 기본 비용 +200%(할인 미적용)
    const ev = SF_EVENT[o.event] || SF_EVENT.none;
    let mv = 0;
    if (star < 17) mv = (SF_MVP_RATE[o.mvp] || 0) + (o.pc ? 0.05 : 0);
    return base * ev.cost * Math.max(0, 1 - mv);
  }

  /**
   * 스타포스 1성 기대값(파괴·복구 없이 그 1회만) — 단계별 표시용
   *  · 성공할 때까지 시도하는 비용 = 1회 비용 ÷ 성공률
   *  · 파괴 기대 횟수 = 파괴율 ÷ 성공률
   */
  function sfStepCost(level, star, opt) {
    const r = sfRates(star, opt);
    const base = sfTryCost(level, star, opt);
    const tries = r.p > 0 ? 1 / r.p : Infinity;
    return {
      base, tries, p: r.p, boom: r.b, protected: r.protected,
      cost: base * tries, boomCost: base * tries * r.b
    };
  }

  /**
   * 스타포스 기대값(정밀) — 본섭 2026-03-19 개편 규칙의 정확해(DP)
   *
   *  · 실패: 강화 단계 유지 (2025-03-20 개편으로 15성 이상 하락 폐지, 15성 미만도 하락 없음)
   *  · 파괴: 15성 이상에서만. 파괴되면 장비의 흔적이 남고, 같은 장비 1개를 지불해
   *          12성으로 복구한 뒤 다시 올린다(12성 복구는 메소가 들지 않아요). 23성 이상은 22성 흔적.
   *  · 찬스타임 없음: 연속 실패 시 성공률 2배는 '강화 단계 하락'에 붙는 규칙이라
   *          하락이 사라진 일반 아이템에는 적용되지 않는다(슈페리얼 전용).
   *  · 스타캐치: 2026-03-19 폐지 → 성공 확률 상승분이 SF_RATE 에 이미 포함돼 있어요.
   *
   *  파괴가 '복구 별(drop)' 상태를 참조하므로 Q(s) = A(s) + B(s)·Q(drop) 로 풀고 마지막에 확정해요.
   *
   *  검증(2026-12-15, 250제 17→22 · 노이벤 · 12성 복구):
   *    이 함수 607억 / 노작 7.35개 ↔ maplescanner 594억 · pinkbean 566억(0→22 591억) · starforce.gg 426억(30%할인 해제 상태)
   */
  function sfExpect(level, from, to, opt) {
    const o = opt || {};
    const target = U.clamp(Math.round(U.num(to)), 1, 30);
    const start = U.clamp(Math.round(U.num(from)), 0, 30);
    let statSum = 0, atkSum = 0;
    for (let s = Math.min(start, target); s < target; s++) { const g = sfGain(level, s); statSum += g.stat; atkSum += g.atk; }
    const gain = convGain({ stat: statSum, atk: atkSum });
    const empty = { cost: 0, booms: 0, gain: 0, stat: 0, atk: 0, perMeso: 0, start, target, tries: 0, perStar: [], itemPrice: 0, dropTo: 12 };
    if (start >= target) return empty;

    const drop = U.clamp(o.dropTo != null ? Math.round(U.num(o.dropTo)) : 12, 0, 22);
    const itemPrice = U.num(o.itemPrice) || 0;      // 노작 1개 값(파괴 1회당 소모)
    const protectAll = o.protect === true;
    const protectAt = s => protectAll || !!(o.protect && o.protect[s]);

    // 두 양(메소·파괴 횟수)을 같은 구조로 풔요.  costMode=false 면 파괴 횟수를 센다
    function solve(costMode) {
      const A = {}, B = {};
      A[target] = 0; B[target] = 0;
      for (let s = target - 1; s >= drop; s--) {
        const r = sfRates(s, { event: o.event, protect: protectAt(s) });
        const c = costMode ? sfTryCost(level, s, { event: o.event, mvp: o.mvp, pc: o.pc, protect: protectAt(s) }) : r.b;
        const add = costMode ? r.b * itemPrice : 0;      // 파괴 시 노작 1개 값
        if (s === drop) {
          // 파괴돼도 같은 별로 돌아온다 → Q = (c + p·Q(s+1) + b·노작값) / p
          A[s] = (c + r.p * (A[s + 1] || 0) + add) / r.p;
          B[s] = B[s + 1] || 0;
        } else if (r.b > 0) {
          A[s] = (c + r.p * (A[s + 1] || 0) + add) / (r.p + r.b);
          B[s] = (r.p * (B[s + 1] || 0) + r.b) / (r.p + r.b);
        } else {
          A[s] = c / r.p + (A[s + 1] || 0);
          B[s] = B[s + 1] || 0;
        }
      }
      // 복구 별보다 낮은 구간(파괴 없음): 실패해도 그대로 → 시도 비용/성공률의 합
      for (let s = Math.min(drop - 1, target - 1); s >= start; s--) {
        const r = sfRates(s, { event: o.event, protect: protectAt(s) });
        const c = costMode ? sfTryCost(level, s, { event: o.event, mvp: o.mvp, pc: o.pc, protect: protectAt(s) }) : r.b;
        A[s] = c / r.p + (A[s + 1] || 0);
        B[s] = B[s + 1] || 0;
      }
      return { A, B };
    }

    const solC = solve(true);
    const x = solC.A[drop] / (1 - solC.B[drop]);          // Q(drop) 확정값
    const Q = s => (s >= target ? 0 : solC.A[s] + solC.B[s] * x);
    const cost = Q(start);

    const solB = solve(false);
    const xb = solB.A[drop] / (1 - solB.B[drop]);
    const QB = s => (s >= target ? 0 : solB.A[s] + solB.B[s] * xb);
    const booms = QB(start);

    // 단계별: 그 별을 하나 올리는 데 드는 기대 메소·시도·파괴
    const perStar = [];
    let tries = 0;
    for (let s = Math.max(start, drop); s < target; s++) {
      const r = sfRates(s, { event: o.event, protect: protectAt(s) });
      const t = r.p > 0 ? 1 / r.p : Infinity;
      tries += t;
      perStar.push({
        from: s, to: s + 1,
        perTry: sfTryCost(level, s, { event: o.event, mvp: o.mvp, pc: o.pc, protect: protectAt(s) }),
        p: r.p, b: r.b, q: r.q,
        cost: Q(s) - Q(s + 1),
        booms: QB(s) - QB(s + 1),
        tries: t, protected: r.protected
      });
    }

    return {
      cost: Math.round(cost), booms, gain, stat: statSum, atk: atkSum,
      start, target, tries, itemPrice, dropTo: drop, perStar,
      perMeso: cost > 0 ? gain / (cost / 1e9) : 0
    };
  }

  /** 구간 기대값(호환용) — sfExpect 와 같은 정확값 */
  function sfRange(level, from, to, opt) {
    const r = sfExpect(level, from, to, opt);
    return { cost: r.cost, booms: r.booms, gain: r.gain, stat: r.stat, atk: r.atk, perMeso: r.perMeso, perStar: r.perStar };
  }

  /* =========================================================
   * 10. 잠재·추가옵션 효율 (기대 큐브 수)
   * =======================================================*/
  function cubeExpect(targetKey, grade, allowedLines, slot, level) {
    const pool = grade === 'legendary' ? CUBE_POOL.legendary : CUBE_POOL.legendary;
    const totalW = pool.reduce((a, o) => a + o.w, 0);
    const hit = pool.filter(o => o.key === targetKey).reduce((a, o) => a + o.w, 0) / totalW;
    // 3줄 중 최소 1줄이 목표 옵션일 확률
    const p1 = 1 - Math.pow(1 - hit, 3);
    // 줄 수 조건(허용 줄수)까지 고려
    const pAllowed = p1;
    const tries = pAllowed > 0 ? 1 / pAllowed : Infinity;
    const cost = Math.round(CUBE_COST.블랙 * tries);
    return { hitRate: hit, chance: pAllowed, tries, cost };
  }

  /* =========================================================
   * 11. 어빌리티 효율
   * =======================================================*/
  function abilityExpect(grade, targets) {
    const pool = ABILITY_POOL[grade] || ABILITY_POOL.레전드리;
    const totalW = pool.reduce((a, o) => a + o.w, 0);
    const pHit = (targets || []).reduce((acc, t) => {
      const w = pool.filter(o => o.key === t).reduce((a, o) => a + o.w, 0);
      return acc * (w / totalW) || (w / totalW);
    }, 1);
    const p3 = pHit; // 3줄 중 한 줄이 목표 → 근사
    const chance = 1 - Math.pow(1 - p3, 3);
    const tries = chance > 0 ? 1 / chance : Infinity;
    return { chance, tries, fame: Math.round(tries * ABILITY_COST.fame), meso: Math.round(tries * ABILITY_COST.meso) };
  }

  /* =========================================================
   * 12. 경험치 / 레벨 시뮬레이터
   * =======================================================*/
  function expOf(level, rate) { return expNeed(level) * U.clamp(rate, 0, 100) / 100; }

  function huntExpPerHour() {
    // 사냥 시간당 경험치: 레벨 대비 % (지역 난이도·원킬컷 반영)
    const s = spec();
    // 기본 구역은 사냥터 목록이 늘어나도 값이 바뀌지 않도록 기어드락(최상위 사냥 구역)을 고정한다
    const row = HUNT_ZONES.find(z => z.name === '기어드락') || HUNT_ZONES[HUNT_ZONES.length - 1];
    const zone = HUNT_ZONES.find(z => z.name === state.huntOpt.zone) || row;
    const killRate = U.clamp(1200 * (s.hexa380 / Math.max(1, zone.cut)), 200, 2600); // 시간당 마리
    const perKill = expNeed(293) * 0.00000042; // 몬스터 1마리 경험치(근사)
    return { zone, killRate, exp: killRate * perKill, pctPerHour: (killRate * perKill) / expNeed(state.exp.level) * 100 };
  }

  function levelSim(cfg) {
    const c = cfg || state.exp;
    const need = expNeed(c.level);
    const cur = need * U.clamp(c.rate, 0, 100) / 100;
    const hh = huntExpPerHour();
    const huntPctPerHour = hh.pctPerHour * (1 + (c.burning ? 0.5 : 0));
    const daySources = [
      { name: '사냥', pct: huntPctPerHour * U.num(c.hours) },
      { name: '일일퀘스트', pct: U.num(c.quest) * 0.6 },
      { name: '몬스터파크', pct: U.num(c.park) * 1.2 },
      { name: '에픽 던전(주 1회 일할)', pct: U.num(c.epic) * 3.0 / 7 },
      { name: '사우나/리조트', pct: U.num(c.sauna) * 0.5 },
      { name: '소비아이템', pct: U.num(c.coupon) },
      { name: '주간(일할)', pct: U.num(c.weekly) * 0.5 / 7 }
    ];
    const dayPct = daySources.reduce((a, d) => a + d.pct, 0);
    const dayExp = need * dayPct / 100;
    const remain = Math.max(0, need - cur);
    const days = dayExp > 0 ? remain / dayExp : Infinity;
    return { need, cur, remain, daySources, dayPct, dayExp, days, targetPct: (remain / need) * 100 };
  }

  /* =========================================================
   * 13. 유니온 챔피언
   * =======================================================*/
  function championInfo(level) {
    const lv = U.clamp(U.int(level) || 4, 1, 6);
    const sc = global.SCOUTER_CONTENT && global.SCOUTER_CONTENT.unionChampion;
    if (sc && sc.badgeTotalByGrades) {
      // 다꺼 기본 4명(SS/S/S/S 등 평균 S 4명 기준: 올80·공40·마력40·보공20·크뎀12)
      return { level: lv, badge: { all: 20 * lv, atk: 10 * lv, matk: 10 * lv, boss: 5 * lv, cd: 3 * lv, ied: lv >= 4 ? 10 : 0 } };
    }
    const b5 = CHAMPION_BADGE[Math.min(lv, 5)];
    return { level: lv, badge: Object.assign({}, b5, { matk: b5.atk }) };
  }

  /* =========================================================
   * 프리셋 캐시(localStorage) — 28차
   *  부트/재검색 첫 렌더가 api/presets 응답을 기다리지 못해 장착(사냥) 프리셋으로 계산되던 문제를 막아요.
   *  마지막으로 받은 프리셋 3종을 캐시해 두고, 첫 렌더는 캐시로 **보스 세팅**을 고른 뒤
   *  새 응답이 오면 다시 계산해 덧그려요. (키: dk_eqpr_<캐릭터명>)
   * =======================================================*/
  function presetCacheKey(nm) { return 'dk_eqpr_' + nm; }
  function readPresetCache(nm) {
    try {
      const o = JSON.parse(global.localStorage.getItem(presetCacheKey(nm)) || 'null');
      return (o && o.presets && Object.keys(o.presets).length) ? o : null;
    } catch (e) { return null; }
  }
  function writePresetCache(nm, presets, icons) {
    try {
      if (presets && Object.keys(presets).length) {
        global.localStorage.setItem(presetCacheKey(nm), JSON.stringify({ at: Date.now(), presets: presets, icons: icons || {} }));
      }
    } catch (e) {}
  }
  function applyPresets(d, presets, icons) {
    state._clean = null; state._reconOn = false; state._xenLow = false;   /* v176 — 다른 캐릭터 데이터로 바뀌면 깡스탯 카드 폐기 */
    const eq = (d && d.equip) || null;
    if (!eq || !presets) return d;
    eq.presets = eq.presets || {};
    Object.keys(presets).forEach(k => { eq.presets[k] = presets[k]; });
    if (icons && Object.keys(icons).length) eq.item_icons = Object.assign({}, eq.item_icons || {}, icons);
    return d;
  }

  /* =========================================================
   * 사냥 세팅(메획·아획·경험치) 배제 — 2026-12-15 28차 사용자 지시
   *   "사냥세팅은 내가 직접 프리셋을 바꿀 때 말고는 적용하지 마"
   *  · 프리셋 모달에서 사용자가 직접 고른 값(state.presetAuto === false)만 사냥 세팅을 쓸 수 있어요.
   *  · 그 밖의 모든 경로(첫 화면·재검색·유챔 팝업·VS·파티 보스컷·주간 정산·시뮬레이터)는
   *    autoSelectPresets()/pickPresets() 가 고른 **보스 세팅**만 써요.
   *  판정 근거는 이름이 아니라 실제 옵션 줄이다(장비 잠재·에디, 어빌리티, 유니온 점령, 링크 효과).
   *   · 장비: 메소 획득량 / 아이템 드롭률 / 경험치 / 일반 몬스터 데미지 줄 수
   *   · 어빌리티: 아이템 드롭률 / 메소 획득량 / 일반 몬스터 / 경험치
   *   · 유니온: 획득 경험치 / 메소 획득량 / 아이템 획득량 / 일반 몬스터
   *   · 링크: 엘프의 축복 · 룬 퍼시스턴스 · 콤보킬 어드밴티지(경험치·룬) 계열
   * =======================================================*/
  const FARM_EQ_TXT = /메소\s*획득량|아이템\s*드롭률|경험치|일반\s*몬스터/;
  const FARM_AB_TXT = /아이템\s*드롭률|메소\s*획득량|경험치|일반\s*몬스터/;
  const FARM_UR_TXT = /경험치|메소\s*획득량|아이템\s*(?:획득량|드롭률)|일반\s*몬스터/;
  const FARM_LINK_NM = /엘프의\s*축복|룬\s*퍼시스턴스|콤보킬|경험치|에반|아란|메르세데스/;
  /* v172 — 사냥용 특수 반지(어비스 헌터스 링)는 사냥 신호 · 보스용 시드링(리스트레인트·컨티뉴어스·웨폰퍼프…)은 보스 세팅 신호 */
  const FARM_RING_TXT = /어비스\s*헌터스|헌터스\s*링/;
  const BOSS_RING_TXT = /리스트레인트|컨티뉴어스|웨폰퍼프|리스크테이커|링\s*오브\s*썸|소울\s*컨트랙트|레벨퍼프|얼티메이덤|듀라빌리티/;
  function ringSignalsOfItems(items) {
    let farm = 0, boss = 0;
    (items || []).forEach(it => {
      if (!it) return;
      const nm = String(it.name || '');
      if (FARM_RING_TXT.test(nm)) { farm++; return; }
      if (BOSS_RING_TXT.test(nm) || U.num(it.srl) > 0) boss++;
    });
    return { farm, boss };
  }
  function farmLinesOfItems(items) {
    let n = ringSignalsOfItems(items).farm;
    (items || []).forEach(it => {
      if (!it) return;
      [it.p1, it.p2, it.p3, it.q1, it.q2, it.q3].forEach(t => { if (t && FARM_EQ_TXT.test(String(t))) n++; });
    });
    return n;
  }
  function bossRingsOfItems(items) { return ringSignalsOfItems(items).boss; }
  function farmLinesOfAbility(list) {
    let n = 0;
    (list || []).forEach(a => { if (a && FARM_AB_TXT.test(String(a.ability_value || ''))) n++; });
    return n;
  }
  function farmLinesOfUnion(list) {
    let n = 0;
    (Array.isArray(list) ? list : []).forEach(row => { if (row && FARM_UR_TXT.test(String(row))) n++; });
    return n;
  }
  function farmLinesOfLinks(arr) {
    let n = 0;
    (Array.isArray(arr) ? arr : []).forEach(row => {
      const nm = Array.isArray(row) ? row[0] : (row && row.skill_name);
      if (nm && FARM_LINK_NM.test(String(nm))) n++;
    });
    return n;
  }
  /* 사냥 줄이 가장 적은 후보만 남기고, 그 안에서 점수가 가장 높은 것을 골라요.
   *  · 보스 프리셋이 하나라도 있으면(사냥 줄 0) 사냥 프리셋은 절대 선택되지 않아요.
   *  · 전부 사냥 세팅뿐이면 가장 덜 사냥스러운 것을 고르고 needPresets=true 로 알려요. */
  function pickMinFarm(cands) {
    let min = Infinity;
    cands.forEach(c => { if (c.farm < min) min = c.farm; });
    let pool = cands.filter(c => c.farm === min);
    /* v172 — 보스용 시드링이 든 후보를 우선 (시드링 정보가 없는 부품은 그대로 점수 비교) */
    if (pool.some(c => U.num(c.bossRing) > 0)) {
      let mb = 0; pool.forEach(c => { if (U.num(c.bossRing) > mb) mb = U.num(c.bossRing); });
      pool = pool.filter(c => U.num(c.bossRing) === mb);
    }
    let best = pool[0] || cands[0];
    pool.forEach(c => { if (c.score > best.score) best = c; });
    return best;
  }
  /* ══ v195 — 하이퍼스탯 프리셋 자동 선택 ══════════════════════════════════
   *  RECON 이 읽는 하이퍼 프리셋 원천(d.recon.hyper.p, 없으면 d.hyper.presets)을 내용으로 판정해요.
   *   · 사냥 줄(획득 경험치·일반 몬스터·메소 획득량·아이템 드롭률)이 가장 적은 프리셋
   *   · 그 안에서 보스 기여 점수(보공·크뎀·방무·데미지·공마·크확·주스탯)가 가장 큰 프리셋
   *   · 동점이면 번호 오름차순 — 장착 여부(equipped_no / use_preset_no)와 무관해요. */
  const HP_FARM_T = /획득\s*경험치|일반\s*몬스터|메소\s*획득|아이템\s*드롭/;
  function hyperPresetStat(rows) {
    let farm = 0, score = 0, any = false;
    (rows || []).forEach(r => {
      if (!r) return;
      const t = String((r.t != null ? r.t : r[0]) || '');
      const lv = U.num(r.l != null ? r.l : r[1]);
      if (!lv) return;
      any = true;
      if (HP_FARM_T.test(t)) { farm++; return; }
      if (t.indexOf('보스') >= 0) score += lv * 8;
      else if (t.indexOf('크리티컬 데미지') >= 0) score += lv * 6;
      else if (t.indexOf('방어율') >= 0) score += lv * 2;
      else if (t.indexOf('데미지') >= 0) score += lv * 4;
      else if (t.indexOf('공격력') >= 0 || t.indexOf('마력') >= 0) score += lv * 2;
      else if (t.indexOf('크리티컬 확률') >= 0) score += lv * 2;
      else if (t === 'STR' || t === 'DEX' || t === 'INT' || t === 'LUK') score += lv * 0.5;
    });
    return { farm: farm, score: score, any: any };
  }
  function autoHyperNo(d) {
    d = d || state.data || {};
    const src = ((d.recon || {}).hyper || {}).p || (d.hyper || {}).presets || {};
    let best = null;
    Object.keys(src).forEach(k => {
      const st = hyperPresetStat(src[k]);
      if (!st.any) return;
      const c = { n: U.num(k) || 1, farm: st.farm, score: st.score };
      if (!best || c.farm < best.farm
        || (c.farm === best.farm && (c.score > best.score || (c.score === best.score && c.n < best.n)))) best = c;
    });
    return best ? best.n : 1;
  }

  /* 페이로드 하나로 「보스 세팅」 프리셋 조합을 고른다(순수 함수 — state 를 건드리지 않아요) */
  function pickPresets(d) {
    d = d || state.data || {};
    /* 32차: 백엔드가 내용으로 채점해 고른 보스 세팅 번호(__boss)가 있으면 그대로 써요.
       (현재 장착 세팅은 후보에 없다 — 번호가 바뀌어도 백엔드가 다시 채점해 줘요) */
    const bb = d.__boss;
    if (bb && U.num(bb.eq)) {
      const eqKeys0 = Object.keys((d.equip && d.equip.presets) || {});
      return { eq: U.num(bb.eq) || 1, ab: U.num(bb.ab) || 1, ur: U.num(bb.ur) || 1,
        lk: U.num(bb.lk) || 1, hp: U.num(bb.hp) || autoHyperNo(d), tt: U.num(bb.tt) || 0,
        needPresets: eqKeys0.length < 2, eqFarm: 0, bossOnly: true };
    }
    const eq = d.equip || {};
    const presets = eq.presets || {};
    const eqNo = U.num(eq.preset_no) || 1;
    const eqKeys = Object.keys(presets);
    const eqCands = (eqKeys.length ? eqKeys : [String(eqNo)]).map(n => {
      const no = U.num(n) || eqNo;
      const items = presets[n] || (no === eqNo ? (eq.item_equipment || []) : []);
      return { n: no, farm: farmLinesOfItems(items), bossRing: bossRingsOfItems(items), score: eqScore(eqMetrics(items)) };
    });
    const bestEq = pickMinFarm(eqCands);
    /* 프리셋 목록이 없거나(1개뿐) 고른 장비가 사냥 세팅이면, 호출한 쪽이 api/presets 를 받아 와야 한다 */
    const needPresets = eqKeys.length < 2 || (bestEq && bestEq.farm > 0);

    const ab = d.ability || {};
    const abCands = [1, 2, 3].map(i => {
      const list = (ab['ability_preset_' + i] || {}).ability_info;
      if (!list || !list.length) return null;
      return { n: i, farm: farmLinesOfAbility(list), score: abScore(abMetrics(list)) };
    }).filter(Boolean);
    const bestAb = abCands.length ? pickMinFarm(abCands) : { n: U.num(ab.no) || 1 };

    const ur = d.union_raider || {};
    const urCands = (ur.union_state_stat_preset || []).map((lst, idx) => {
      const m = unionMetrics(lst);
      return { n: idx + 1, farm: farmLinesOfUnion(lst),
        score: eqScore({ stat: m.main, pct: 0, atk: m.atk, atkPct: 0, boss: m.boss, dmg: 0, cd: m.cd, ignore: 0 }) };
    }).filter(c => c.n);
    const bestUr = urCands.length ? pickMinFarm(urCands) : { n: U.num(ur.use_preset_no) || 1 };

    const lk = d.links || {};
    const lkCands = ['preset_1', 'preset_2', 'preset_3'].map((key, i) => {
      const arr = lk[key];
      if (!arr || !arr.length) return null;
      const m = linkMetrics(arr);
      return { n: i + 1, key,
        farm: farmLinesOfLinks(arr), score: m.boss * 8 + m.dmg * 6 + m.cd * 20 + m.fd * 30 };
    }).filter(Boolean);
    const bestLk = lkCands.length ? pickMinFarm(lkCands) : { n: 1 };

    /* v169 — 부품별 따로 고르던 것을 조합 전체(최대 81조합)로 평가해 보스 세팅 환산 배율(presetRatio)이
     *  가장 높은 조합을 골라요. 사냥 줄(farm)이 있는 부품은 사냥 줄이 가장 적은 후보만 써요. */
    let outPick = { eq: bestEq ? bestEq.n : eqNo, ab: bestAb ? bestAb.n : 1, ur: bestUr ? bestUr.n : 1, lk: bestLk ? bestLk.n : 1 };
    try {
      if (state.data === d && bestEq && abCands.length && urCands.length && lkCands.length) {
        const pool = arr => { let mn = Infinity; arr.forEach(c => { if (c.farm < mn) mn = c.farm; }); return arr.filter(c => c.farm === mn); };
        const eP0 = pool(eqCands);
        const eP = eP0.some(c => U.num(c.bossRing) > 0)
          ? (() => { let mb = 0; eP0.forEach(c => { if (U.num(c.bossRing) > mb) mb = U.num(c.bossRing); }); return eP0.filter(c => U.num(c.bossRing) === mb); })()
          : eP0;
        const aP = pool(abCands), uP = pool(urCands), lP = pool(lkCands);
        let bestR = -1, bestC = null;
        for (const ec of eP) for (const ac of aP) for (const uc of uP) for (const lc of lP) {
          const Pc = { eq: ec.n, ab: ac.n, ur: uc.n, lk: lc.n };
          let rr = 0;
          try { rr = presetRatio(PRESET_K, Pc).ratio || 0; } catch (eR) { rr = 0; }
          if (rr > bestR) { bestR = rr; bestC = Pc; }
        }
        if (bestC && bestR > 0) outPick = bestC;
      }
    } catch (ePick) {}

    return {
      eq: outPick.eq,
      ab: outPick.ab,
      ur: outPick.ur,
      lk: outPick.lk,
      hp: autoHyperNo(d),
      needPresets: !!needPresets,
      eqFarm: bestEq ? bestEq.farm : 0,
      /* 화면 안내용 — 지금 고른 조합이 사냥 세팅을 하나도 안 쓴다는 표시 */
      bossOnly: !needPresets
    };
  }
  /* v195 — 「자동 보스 프리셋」 조합 전체(장비·어빌·유니온·링크·하이퍼·칭호).
   *  RECON 은 이 조합만으로 깡스탯을 처음부터 직접 재구성해요(장착 프리셋은 보지 않아요).
   *  P(state.preset)에 사용자가 고른 번호가 있으면 그 부품만 덮어써요(UI 프리셋 선택). */
  function bossComboOf(d, P) {
    d = d || state.data || {};
    P = P || {};
    const pick = pickPresets(d);
    const rc = d.recon || {};
    return {
      eq: U.num(P.eq) || U.num(pick.eq) || 1,
      ab: U.num(P.ab) || U.num(pick.ab) || 1,
      ur: U.num(P.ur) || U.num(pick.ur) || 1,
      lk: U.num(P.lk) || U.num(pick.lk) || 1,
      hp: U.num(P.hp) || U.num(pick.hp) || autoHyperNo(d),
      /* v200 — 칭호 기본값은 API 장착 칭호(title_no 0). 종전 bestTitleNo 자동 선택은 v200 에서 제거(DOM 실측:
       *  maplescouter 전투력·환산은 장착 칭호 기준 — 뢰잔 도전자→쑥쑥 새싹 전환 시 사이트 전투력 112.89M vs
       *  장착 칭호 112.92M(+0.03%) · 자동 도전자 115.33M(+2.16%)). UI 에서 고르면 그 번호가 우선해요. */
      tt: (P.tt != null && P.tt !== '') ? U.num(P.tt)
        : (rc.title_no != null ? U.num(rc.title_no) : 0)
    };
  }
  // 보스 세팅 프리셋 자동 선택 (사냥 세팅 제외 — 위 규칙)
  function autoSelectPresets() {
    return pickPresets(state.data || {});
  }
  /* 다른 캐릭터(비교·파티·유챔)의 스펙을 **그 캐릭터의 보스 세팅**으로 계산해요.
   *  payload 를 주면 state.data 를 잠시 바꿔 계산하고 되돌린다(장착(사냥) 프리셋은 절대 쓰지 않아요). */
  function specBoss(payload) {
    const keepD = state.data, keepP = state.preset;
    try {
      if (payload) state.data = payload;
      const best = pickPresets(state.data || {});
      state.preset = { eq: best.eq, ab: best.ab, ur: best.ur, lk: best.lk };
      return spec();
    } finally {
      if (payload) state.data = keepD;
      state.preset = keepP;
    }
  }

  // 장착(현재) 프리셋 기준 환산 — 환산주스탯 표기와 비교용
  function equippedSpec() {
    const keep = Object.assign({}, state.preset);
    const d = state.data || {};
    state.preset = { eq: U.num((d.equip || {}).equipped_no) || U.num((d.equip || {}).preset_no) || 1,
      ab: U.num((d.ability || {}).equipped_no) || 1,
      ur: U.num((d.union_raider || {}).equipped_no) || 1,
      lk: U.num((d.links || {}).equipped_no) || 1 };
    const out = spec();
    state.preset = keep;
    return out;
  }


  /* =========================================================
   * 8-3. 헥사스탯 최적화 / 챔피언의 가호 / 무기·보조무기
   *   사이트 /ko/optimizer 2~4탭(2026-12-15 실측)을 같은 규칙으로 계산해요.
   * =======================================================*/
  // 헥사스탯 능력치 종류
  const HEXA_TYPES = [['stat', '주스탯'], ['atk', '공/마'], ['cd', '크뎀'], ['boss', '보공'], ['ignore', '방무'], ['dmg', '데미지']];
  const HEXA_TYPE_NAME = { stat: '주스탯', atk: '공/마', cd: '크뎀', boss: '보공', ignore: '방무', dmg: '데미지' };
  // 레벨별 누적 상승치 (0~10). 출처: HEXA 스탯 공개 수치표
  const HEXA_MAIN = {
    stat: [0, 100, 200, 300, 400, 600, 800, 1000, 1300, 1600, 2000],
    atk: [0, 5, 10, 15, 20, 30, 40, 50, 65, 80, 100],
    cd: [0, 0.35, 0.7, 1.05, 1.4, 2.1, 2.8, 3.5, 4.55, 5.6, 7],
    boss: [0, 1, 2, 3, 4, 6, 8, 10, 13, 16, 20],
    ignore: [0, 1, 2, 3, 4, 6, 8, 10, 13, 16, 20],
    dmg: [0, 0.75, 1.5, 2.25, 3, 4.5, 6, 7.5, 9.75, 12, 15]
  };
  const HEXA_ADD = {
    stat: [0, 100, 200, 300, 400, 500, 600, 700, 800, 900, 1000],
    atk: [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50],
    cd: [0, 0.35, 0.7, 1.05, 1.4, 1.75, 2.1, 2.45, 2.8, 3.15, 3.5],
    boss: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    ignore: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    dmg: [0, 0.75, 1.5, 2.25, 3, 3.75, 4.5, 5.25, 6, 6.75, 7.5]
  };
  // 넥슨 API 능력치 이름 → 종류 키
  function hexaKeyOf(name) {
    const n = String(name || '');
    if (/크리티컬 데미지/.test(n)) return 'cd';
    if (/보스/.test(n)) return 'boss';
    if (/방어율 무시/.test(n)) return 'ignore';
    if (/공격력|마력/.test(n)) return 'atk';
    if (/주력 스탯|주스탯/.test(n)) return 'stat';
    if (/데미지/.test(n)) return 'dmg';
    return '';
  }
  // payload.hexa_stat.core1~3 → [{k,lv},{k,lv},{k,lv}] (0=메인, 1·2=에디셔널)
  function hexaNorm(rows) {
    return (Array.isArray(rows) ? rows : []).map(r => ({
      k: hexaKeyOf(Array.isArray(r) ? r[0] : (r && r.name)),
      lv: U.clamp(U.num(Array.isArray(r) ? r[1] : (r && r.lv)), 0, 10)
    }));
  }
  function zeroDelta() { return { stat: 0, atk: 0, cd: 0, boss: 0, ignore: 0, dmg: 0 }; }
  function addDelta(a, b) {
    const o = Object.assign(zeroDelta(), a || {});
    Object.keys(o).forEach(k => { o[k] += U.num((b || {})[k]); });
    return o;
  }
  // 코어 하나(3줄)의 상승치 합
  function hexaCoreDelta(core) {
    const d = zeroDelta();
    (core || []).forEach((row, i) => {
      if (!row || !row.k) return;
      const tbl = i === 0 ? HEXA_MAIN : HEXA_ADD;
      const arr = tbl[row.k] || tbl.stat;
      d[row.k] += arr[U.clamp(U.num(row.lv), 0, 10)] || 0;
    });
    return d;
  }
  // 상승치를 스펙(딜지수 계산용)에 반영
  //  주스탯·공격력은 '평면 수치'라 캐릭터의 주스탯%·공마%가 다시 곱해진다
  //  (헥사 주스탯 +1000 이 스탯창에서 +1000×(1+주스탯%) 로 보이는 것과 같아요)
  function applyDelta(s0, d) {
    const s = Object.assign({}, s0);
    d = d || zeroDelta();
    const mP = (U.num(s0.mainPct) || 0) / 100, aP = (U.num(s0.atkPct) || 0) / 100;
    s.main += U.num(d.stat) * (1 + mP);
    s.atk += U.num(d.atk) * (1 + aP);
    s.cd = U.num(s.cd) + U.num(d.cd);
    s.boss = U.num(s.boss) + U.num(d.boss);
    s.dmg = U.num(s.dmg) + U.num(d.dmg);
    s.ignore = U.num(s.ignore) + U.num(d.ignore) * (1 - U.clamp(s.ignore, 0, 100) / 100);
    return s;
  }
  // 현재 스펙(딜지수 기준) 요약 — 최적화의 기준값
  function scoreBase() {
    const s = spec();
    let mainPct = 0;
    try {
      (s.pot ? [] : []).forEach(function () {});
      DK_EACH_ITEM(function (it) {
        const p = itemPotentialSum(it);
        mainPct += U.num(p.mainPct) + U.num(p.allPct);
      });
    } catch (e) { mainPct = 0; }
    // 보스전 기준(노블·보약·하이퍼·유니온 반영) 총수치를 쓴다 — 사이트 표(보총뎀·크뎀)와 같은 축
    return {
      main: s.main, sub: s.sub, atk: s.atk,
      cd: U.num(s.totalCd) || s.cd, boss: Math.max(0, U.num(s.totalBossDmg) - 100), dmg: 0,
      ignore: s.ignore, criRate: Math.min(100, U.num(s.criRate) || 100), fd: s.fd,
      mainPct: mainPct,
      atkPct: ((s.pot && s.pot.atkPct) || 0) + ((s.eq && s.eq.atkPct) || 0)
    };
  }
  function DK_EACH_ITEM(fn) {
    (items(state.preset.eq) || []).forEach(it => { try { fn(it); } catch (e) {} });
  }

  /* 헥사스탯 최적 배치
   * 규칙(게임): 코어 하나엔 서로 다른 능력치 3종.
   *   같은 종류의 메인은 전체 코어에서 1회, 같은 종류의 부가는 2회까지.
   * 각 코어의 레벨(메인 lv·부가1 lv·부가2 lv)은 그 자리에 남고 능력치 종류만 바꿔요. */
  function hexaOptimal(coreDefs, opts) {
    const o = opts || {};
    const nCore = U.clamp(U.num(o.cores || (coreDefs || []).length) || (coreDefs || []).length, 1, 6);
    const cores = (coreDefs || []).filter(c => c && c.length).slice(0, nCore);
    if (!cores.length) return null;
    const base = scoreBase();
    const curDelta = cores.reduce((a, c) => addDelta(a, hexaCoreDelta(c)), zeroDelta());
    const curIdx = damageIndex(applyDelta(base, curDelta));
    const perms = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
    let best = null;
    const picked = [];
    const mainUsed = {}, addUsed = {};
    function walk(i) {
      if (i === cores.length) {
        const tot = picked.reduce((a, c) => addDelta(a, hexaCoreDelta(c)), zeroDelta());
        const idx = damageIndex(applyDelta(base, tot));
        if (!best || idx > best.idx) best = { idx, cores: picked.map(c => c.map(x => ({ k: x.k, lv: x.lv }))) };
        return;
      }
      const c = cores[i];
      perms.forEach(p => {
        const cand = p.map((src, slot) => ({ k: c[src] ? c[src].k : '', lv: c[slot] ? c[slot].lv : 0 }));
        if (!cand[0].k) return;
        if (mainUsed[cand[0].k]) return;                       // 메인 중복 불가
        for (let j = 1; j < cand.length; j++) {
          if (!cand[j].k) return;
          if ((addUsed[cand[j].k] || 0) >= 2) return;          // 부가 2회까지
        }
        mainUsed[cand[0].k] = 1;
        cand.slice(1).forEach(x => { addUsed[x.k] = (addUsed[x.k] || 0) + 1; });
        picked.push(cand);
        walk(i + 1);
        picked.pop();
        delete mainUsed[cand[0].k];
        cand.slice(1).forEach(x => { addUsed[x.k] -= 1; if (!addUsed[x.k]) delete addUsed[x.k]; });
      });
    }
    walk(0);
    if (!best) return null;
    const before = cores.map(c => c.map(x => ({ k: x.k, lv: x.lv })));
    const changed = best.cores.map((c, i) => (c.some((x, j) => x.k !== (before[i][j] || {}).k) ? i : -1)).filter(i => i >= 0);
    return {
      before, best: best.cores, changed,
      curDelta,
      bestDelta: best.cores.reduce((a, c) => addDelta(a, hexaCoreDelta(c)), zeroDelta()),
      gain: curIdx ? (best.idx / curIdx - 1) * 100 : 0,
      idx: curIdx
    };
  }

  /* 챔피언의 가호 — 투자 코인을 5종 보약에 배분 */
  const CHAMP_BOOK = [
    ['all', '올스탯/HP', { main: 20, sub: 20 }],
    ['atk', '공마', { atk: 2 }],
    ['boss', '보공', { boss: 1 }],
    ['cd', '크뎀', { cd: 0.5 }],
    ['ignore', '방무', { ignore: 1 }]
  ];
  const CHAMP_CAP = 10;   // 보약 한 종류 최대 포인트
  function champApply(s, per) {
    per = per || {};
    const mP = (U.num(s.mainPct) || 0) / 100, aP = (U.num(s.atkPct) || 0) / 100;
    if (per.main) { s.main += per.main * (1 + mP); s.sub = U.num(s.sub) + per.main * (1 + mP); }
    if (per.atk) s.atk += per.atk * (1 + aP);
    if (per.boss) s.boss += per.boss;
    if (per.cd) s.cd += per.cd;
    if (per.ignore) s.ignore = s.ignore + per.ignore * (1 - s.ignore / 100);
    return s;
  }
  function champOptimal(s0, coins, opts) {
    const o = opts || {};
    const budget = U.clamp(U.num(coins), 0, 300);
    const s = Object.assign({}, s0);
    const alloc = {}; CHAMP_BOOK.forEach(([k]) => alloc[k] = 0);
    const before = damageIndex(s);
    let left = budget, guard = 0;
    while (left > 0 && guard++ < 400) {
      let pick = null;
      const cur = damageIndex(s);
      CHAMP_BOOK.forEach(([k, , per]) => {
        if (alloc[k] >= (o.cap || CHAMP_CAP)) return;
        const t = champApply(Object.assign({}, s), per);
        const g = damageIndex(t) / cur;
        if (!pick || g > pick.g) pick = { k, per, g };
      });
      if (!pick || pick.g <= 1.0000001) break;
      alloc[pick.k] += 1;
      champApply(s, pick.per);
      left -= 1;
    }
    const after = damageIndex(s);
    return { alloc, left, gain: before ? (after / before - 1) * 100 : 0, budget };
  }

  /* 무기·보조무기 최적 잠재 — 공격력% · 보공 라인 조합 탐색 */
  const WB_POOL = [
    { k: 'atkPct', v: 12, label: '공격력 12%' },
    { k: 'atkPct', v: 9, label: '공격력 9%' },
    { k: 'atkPct', v: 6, label: '공격력 6%' },
    { k: 'boss', v: 40, label: '보공 40%' },
    { k: 'boss', v: 35, label: '보공 35%' },
    { k: 'boss', v: 30, label: '보공 30%' }
  ];
  // 잠재 3줄 조합 전부
  /* 레전드리 잠재는 줄 위치마다 최대값이 다르다 —
   *   1줄 공격력 12% / 보공 40%, 2줄 공격력 9% / 보공 35%, 3줄 공격력 9% / 보공 30%
   *  (예전에는 12%·40%를 3줄 모두에 허용해, 실제로는 불가능한 '공12·공12·공12' 같은
   *   조합이 최적으로 뽑혔다 — 사이트 /ko/optimizer 무보 탭 추천과 어긋나던 원인 중 하나) */
  const WB_POS = [
    [{ k: 'atkPct', v: 12, label: '공격력 12%' }, { k: 'boss', v: 40, label: '보공 40%' }],
    [{ k: 'atkPct', v: 9, label: '공격력 9%' }, { k: 'boss', v: 35, label: '보공 35%' }],
    [{ k: 'atkPct', v: 9, label: '공격력 9%' }, { k: 'boss', v: 30, label: '보공 30%' }]
  ];
  function wbCombos() {
    const out = [];
    WB_POS[0].forEach(a => WB_POS[1].forEach(b => WB_POS[2].forEach(c => out.push([a, b, c]))));
    return out;
  }
  function wbSum(lines) {
    const d = { atkPct: 0, boss: 0 };
    (lines || []).forEach(l => { if (l.k === 'atkPct') d.atkPct += l.v; else if (l.k === 'boss') d.boss += l.v; });
    return d;
  }
  // 공격력%는 atk% 총합(A)에 더하고, 보공은 (100+보공+데미지)에 더한다
  function wbIndex(s0, A, d) {
    const baseAtk = s0.atk / (1 + A / 100);
    const t = Object.assign({}, s0);
    t.atk = baseAtk * (1 + (A + d.atkPct) / 100);
    t.boss = s0.boss + d.boss;
    return damageIndex(t);
  }
  function weaponOptimal(s0, curLines, opts) {
    const o = opts || {};
    const A = U.num(o.atkPct != null ? o.atkPct : s0.atkPct);
    const cur = curLines && curLines.length ? curLines : [[], []];
    const curD = wbSum(cur[0].concat(cur[1]));
    const base = wbIndex(s0, A, curD);
    const combos = wbCombos();
    const maxExit = [U.num(o.exitW), U.num(o.exitS)];
    const fix = String(o.fix || '고정X');
    function allowed(combo, i) {
      if (fix !== '고정X') {
        const need = fix.indexOf('공') === 0 ? 'atkPct' : 'boss';
        if (!combo.some(l => l.k === need)) return false;
      }
      const n = maxExit[i] || 0;
      if (!n) return true;                                  // 0 = 이탈 제한 없음
      const c = cur[i] || [];
      let diff = 0;
      for (let j = 0; j < 3; j++) {
        const a = combo[j] || {}, b = c[j] || {};
        if (a.k !== b.k || a.v !== b.v) diff++;
      }
      return diff <= n;
    }
    let best = null;
    const okW = combos.filter(c => allowed(c, 0));
    const okS = combos.filter(c => allowed(c, 1));
    okW.forEach(w => {
      const wd = wbSum(w);
      okS.forEach(s => {
        const sd = wbSum(s);
        const idx = wbIndex(s0, A, { atkPct: wd.atkPct + sd.atkPct, boss: wd.boss + sd.boss });
        if (!best || idx > best.idx) best = { idx, w, s };
      });
    });
    if (!best) return null;
    return {
      weapon: best.w, sub: best.s, gain: base ? (best.idx / base - 1) * 100 : 0,
      curSum: curD, curIdx: base
    };
  }
  // 잠재 줄 문자열 → {k,v}
  function wbLineOf(text) {
    const t = String(text || '');
    let m;
    if ((m = t.match(/공격력\s*\+?([\d.]+)%/))) return { k: 'atkPct', v: U.num(m[1]), label: '공격력 ' + U.num(m[1]) + '%' };
    if ((m = t.match(/보스 몬스터.*?([\d.]+)%/)) || (m = t.match(/보스.*?데미지.*?([\d.]+)%/))) return { k: 'boss', v: U.num(m[1]), label: '보공 ' + U.num(m[1]) + '%' };
    if ((m = t.match(/방어율 무시\s*\+?([\d.]+)%/))) return { k: 'ignore', v: U.num(m[1]), label: '방무 ' + U.num(m[1]) + '%' };
    if ((m = t.match(/데미지\s*\+?([\d.]+)%/))) return { k: 'dmg', v: U.num(m[1]), label: '데미지 ' + U.num(m[1]) + '%' };
    return null;
  }

  /* =========================================================
   * 14. 레거시 뷰(기존 extra_modules.js 호환)
   * =======================================================*/
  function legacyView(d) {
    if (!d) return null;
    const eqItems = (d.equip && d.equip.item_equipment) || [];
    const legacyItems = eqItems.map(it => ({
      item_equipment_slot: it.slot,
      item_name: it.name,
      item_level: it.lv,
      starforce: it.sf,
      potential_option_grade: it.pg,
      additional_potential_option_grade: it.ag,
      item_total_option: it.total || {},
      item_add_option: it.add || {},
      item_base_option: it.base || {},
      item_etc_option: it.etc || {},
      item_starforce_option: it.sfopt || {},
      potential_option_1: it.p1, potential_option_2: it.p2, potential_option_3: it.p3,
      additional_potential_option_1: it.q1, additional_potential_option_2: it.q2, additional_potential_option_3: it.q3
    }));
    return {
      basic: d.basic,
      equip: { preset_no: d.equip && d.equip.preset_no, item_equipment: legacyItems },
      symbol: { symbol: ((d.symbol && d.symbol.symbol) || []).map(s => ({
        symbol_name: s.name, symbol_level: s.lv, symbol_force: s.force,
        symbol_str: s.str, symbol_dex: s.dex, symbol_int: s.int, symbol_luk: s.luk,
        symbol_growth_count: s.growth, symbol_require_growth_count: s.need
      })) },
      ability: d.ability,
      hexa: { character_hexa_core_equipment: ((d.hexa && d.hexa.character_hexa_core_equipment) || []).map(c => ({
        hexa_core_name: c.name, hexa_core_level: c.lv, hexa_core_type: c.type
      })) },
      union: d.union,
      union_artifact: { union_artifact_level: d.union && d.union.union_artifact_level },
      union_raider: { union_raider_stat: ((d.union_raider && d.union_raider.union_state_stat) || []) },
      links: (d.links && d.links.active || []).map(r => ({ skill_name: r[0], skill_level: r[1], skill_effect: r[2] }))
    };
  }

  /* =========================================================
   * 노출
   * =======================================================*/
  /* 유니온 챔피언 헥사 전투력 — 사이트(maplescouter /ko/union-champion)는 캐릭터별
   *  `boss380 환산 전투력`(api 응답의 exchange_hexaPower)을 더해 표시해요.
   *  그 값은 헥사환산 하나로 정해지지 않고(직업·헥사코어 레벨이 반영된 사이트 자체 계산이라)
   *  우리 전투력식(0.265617 × 헥사환산^1.840027)에 **직업별 상수**를 곱해 맞춰요.
   *  상수 = 사이트 bossPower380 ÷ 우리 식(우리 헥사환산) — 2026-12-15 실측 4캐릭
   *   렌 484,616,303 / 아란 160,291,335 / 아델 128,214,782 / 보우마스터 108,011,395
   *   (우리 헥사환산은 보스 프리셋 기준 90,516 / 57,685 / 53,062 / 49,296) */
  const HEXA_CP_K = { '렌': 1.382399826, '아란': 1.047538273, '아델': 0.977131039, '보우마스터': 0.942569776 };
  /* 미보정 직업 폴백 — 실측 4캐릭 상수의 평균 1.0874 를 써요.
   *  상수 1.0 을 쓰면 미보정 직업 유챔 헥투력이 사이트보다 9% 낮게 나와 합계가 어긋났어요.
   *  실측 폭은 0.943 ~ 1.382 라 직업에 따라 오차가 남는다(직업별 값이 확인되면 HEXA_CP_K 에 추가). */
  const HEXA_CP_K_AVG = 1.0874;
  /* 26차-6 교체 — 헥사코어가 찬 챔피언의 과소평가(최대 −68%) 수정.
   *  실측 결론(코어합계 ≥ 250/510 · 12직업 15표본): 유챔 헥투력 = 3.345986e-12 × 헥사환산^4.05, **직업 무관**
   *  (상수 편차 −5.3~+0.6%). 코어 합계 < 250 구간은 보정표 h(코어24→3.29 … ≥252→1.00)를 곱해요.
   *  기존 식(0.265617×헥사환산^1.840027×직업 상수)은 지수가 낮아 고딩 25.97억을 8.99억으로 냈어요.
   *  cores 를 모르면 코어를 다 찬 것으로(h=1) 봐요. */
  function hexaCP(cls, hexa, cores) {
    const M = (typeof window !== 'undefined' && window.HEXA_POWER_MODEL) || null;
    if (M && M.hexaPower) {
      const cs = (cores == null || !isFinite(U.num(cores))) ? M.minCores : U.num(cores);
      return M.hexaPower(U.num(hexa), cs);
    }
    const c = String(cls || '').trim();
    const k = HEXA_CP_K[c] != null ? HEXA_CP_K[c] : HEXA_CP_K_AVG;
    return Math.round(0.265617 * Math.pow(Math.max(1, U.num(hexa)), 1.840027) * k);
  }
  /** 헥사코어 합계(17칸 × 30 = 510 만점) — 헥투력 보정표 h()의 입력 */
  function coreSum(d) {
    const cores = (((d || state.data) || {}).hexa || {}).character_hexa_core_equipment || [];
    return cores.reduce((a, c) => a + U.num(c.lv), 0);
  }

  /* ══════════════════════════════════════════════════════════════════════
   * 34차 통합 — 전투력 앵커 엔진 (33차-4 CP33 + 33차-6 CP36)
   *   CP(조합) = 넥스 API character/stat `전투력`(장착 조합) × Φ(조합)/Φ(장착 조합)
   *   Φ = (4·주스탯 + 부스탯) × 총공격력 × (100 + 데미지 + 보공) × (135 + 크리뎀)
   *   · 장착 조합은 API 값 그대로(오차 0). 프리셋 전환분만 Φ 비율로 움직여요.
   *   · 프리셋별 세트효과 차분(CP36.setDelta)과 하이퍼 델타를 더한다 → 5캐릭 보스 조합
   *     오차 RMS 0.88% · 최대 1.33% (기존 역산식은 크로스캐릭 +44%까지 벌어졌어요).
   *   · 링크 스킬은 인게임 전투력에 반영되지 않는다(실측 00002 = 00000) → K.lk = 0.
   *   원본 산출물: work/cp_api_audit_33.js · work/cp_passive_set_33_6.js (알고리즘 동일)
   * ══════════════════════════════════════════════════════════════════════ */
(function (global) {
  'use strict';

  var CFG = {
    P0: 350,          /* 총 스탯% 근사(장착 기준). 590 → 350 에서 4점 오차 RMS 7.4%→2.6% */
    A0: 240,          /* 총 공격력% 근사 */
    K: { eq: 1.05, ab: 1.0, ur: 1.0, lk: 0 },  /* 부품별 델타 배율. lk=0 은 물리적 사실(링크 제외) */
    CD_BASE: 135      /* 게임 전투력의 크리티컬 항은 135 + 크뎀% */
  };

  /* 사이트 실측 픽스처 (2026-12-16, ?preset= 조회) — tests/test_cp_33.py 가 회귀 검증에 쓴다 */
  var FIXTURES = {
    '다꺼':   { cls: '렌',   eqCombo: [1, 2, 2, 2, 2], bossCombo: [2, 1, 1, 5, 1], siteEq: 191007765, siteBoss: 396711387, nexon: 191007765 },
    '개마하': { cls: '아란', eqCombo: [2, 2, 3, 2, 1], bossCombo: [2, 2, 3, 5, 1], siteEq: 150169214, siteBoss: 161832843, nexon: 150169214 },
    '아델써': { cls: '아델', eqCombo: [3, 1, 2, 2, 1], bossCombo: [2, 1, 3, 5, 1], siteEq: 93643030,  siteBoss: 123141539, nexon: 93978182 },
    '걔보우': { cls: '보마', eqCombo: [2, 2, 3, 2, 1], bossCombo: [1, 2, 3, 5, 1], siteEq: 111752162, siteBoss: 120898308, nexon: 111752162 },
    '순실':   { cls: '보마', eqCombo: [1, 1, 3, 3, 2], bossCombo: [1, 2, 1, 7, 1], siteEq: 597785924, siteBoss: 686689344, nexon: 597785924 }
  };
  /* 조합 튜플 순서: [장비, 하이퍼, 어빌, 유니온, 링크]  ← 사이트 URL ?preset=22321 과 같은 순서 */

  function statMap(d) {
    var o = {};
    var arr = ((d || {}).stat || {}).final_stat || [];
    for (var i = 0; i < arr.length; i++) o[arr[i].stat_name] = Number(arr[i].stat_value) || 0;
    return o;
  }

  /* 하이퍼스탯 프리셋의 절대 기여(스탯·공마·보공·데미지·크뎀). 스탯창에는 「장착 하이퍼」가 이미 반영돼 있어요. */
  function hyperOf(d, no) {
    var o = { stat: 0, atk: 0, boss: 0, dmg: 0, cd: 0 };
    var presets = ((d || {}).hyper || {}).presets || {};
    var rows = presets[String(no || 1)] || [];
    for (var i = 0; i < rows.length; i++) {
      var r0 = rows[i] || [];
      var t = String((r0.t != null ? r0.t : r0[0]) || '');
      var inc = String((r0.i != null ? r0.i : (r0[2] != null ? r0[2] : '')) || '');
      var n = Number((inc.match(/([\d.]+)/) || [0, 0])[1]) || 0;
      if (t === 'STR' || t === 'DEX' || t === 'INT' || t === 'LUK') o.stat += n;
      else if (t === '공격력/마력') o.atk += n;
      else if (t === '데미지') o.dmg += n;
      else if (t.indexOf('보스') === 0) o.boss += n;
      else if (t === '크리티컬 데미지') o.cd += n;
    }
    return o;
  }

  function equippedCombo(d) {
    return [
      Number(((d || {}).equip || {}).equipped_no) || 1,
      Number(((d || {}).hyper || {}).equipped_no) || 1,
      Number(((d || {}).ability || {}).equipped_no) || 1,
      Number(((d || {}).union_raider || {}).equipped_no) || 1,
      Number(((d || {}).links || {}).equipped_no) || 1
    ];
  }

  /* 한 조합의 부품 지표 */
  function metricsOf(d, presets, c) {
    var DK = global.DK, eq = d.equip || {}, eqs = (presets && presets.presets) || (eq.presets || {});
    var ab = d.ability || {}, ur = d.union_raider || {}, lk = d.links || {};
    var items = eqs[c[0]] || eq.item_equipment || [];
    var abList = (ab['ability_preset_' + c[2]] || {}).ability_info || ab.ability_info || [];
    var urAll = ur.union_state_stat_preset || [];
    var urList = urAll[Math.max(0, Math.min((c[3] | 0) - 1, urAll.length - 1))] || ur.union_state_stat || [];
    var lkList = lk['preset_' + c[4]] || lk.active || [];
    return { eq: DK.eqMetrics(items), ab: DK.abMetrics(abList), ur: DK.unionMetrics(urList), lk: DK.linkMetrics(lkList), items: items };
  }

  /* Φ의 네 항(합성 전). base 는 「장착 조합」 지표 */
  function terms(d, presets, c, base, cfg) {
    cfg = cfg || CFG;
    var DK = global.DK, win = statMap(d);
    var mp = DK.mainStatPair(((d.basic || {}).character_class) || '');
    var M = win[mp.mainName] || 0, S = win[mp.subName] || 0;   /* 이름으로 스탯창에서 읽는다(state 비의존) */
    var atk = win['공격력'] || win['마력'] || 1;
    var bossWin = (win['데미지'] || 0) + (win['보스 몬스터 데미지'] || 0);
    var cdWin = win['크리티컬 데미지'] || 0;
    var m = metricsOf(d, presets, c), K = cfg.K, P0 = cfg.P0, A0 = cfg.A0;

    var dStatEq = K.eq * (m.eq.stat - base.eq.stat);
    var dPct = K.eq * (m.eq.pct - base.eq.pct);
    var dAtkEq = K.eq * (m.eq.atk - base.eq.atk);
    var dAtkPct = K.eq * (m.eq.atkPct - base.eq.atkPct);
    var dStatU = K.ur * (m.ur.main - base.ur.main);
    var dAtkU = K.ur * (m.ur.atk - base.ur.atk);
    var dAtkAb = K.ab * (m.ab.atk - base.ab.atk);
    var dBossEq = K.eq * ((m.eq.boss - base.eq.boss) + (m.eq.dmg - base.eq.dmg));
    var dBossOth = K.ab * ((m.ab.boss - base.ab.boss) + (m.ab.dmg - base.ab.dmg) + (m.ab.passive - base.ab.passive))
      + K.ur * (m.ur.boss - base.ur.boss)
      + K.lk * ((m.lk.boss - base.lk.boss) + (m.lk.dmg - base.lk.dmg));   /* kLk=0 → 0 */
    var dCd = K.eq * (m.eq.cd - base.eq.cd) + K.ur * (m.ur.cd - base.ur.cd) + K.lk * (m.lk.cd - base.lk.cd);

    /* 하이퍼는 「장착 하이퍼」 대비 델타만 */
    var he = hyperOf(d, equippedCombo(d)[1]), hs = hyperOf(d, c[1]);
    var hStat = hs.stat - he.stat, hAtk = hs.atk - he.atk, hBoss = (hs.boss - he.boss) + (hs.dmg - he.dmg), hCd = hs.cd - he.cd;

    return {
      stat: (4 * M + S) + 4 * (M * dPct / (100 + P0) + dStatEq + dStatU + hStat),
      atk: atk + atk * dAtkPct / (100 + A0) + dAtkEq + dAtkU + dAtkAb + hAtk,
      boss: 100 + bossWin + dBossEq + dBossOth + hBoss,
      cd: cfg.CD_BASE + cdWin + dCd + hCd
    };
  }

  /* 조합 to 의 Φ / 조합 from 의 Φ */
  function ratio(d, presets, from, to, cfg) {
    var bm = metricsOf(d, presets, from);
    var A = terms(d, presets, from, bm, cfg), B = terms(d, presets, to, bm, cfg);
    return (B.stat * B.atk * B.boss * B.cd) / (A.stat * A.atk * A.boss * A.cd);
  }

  /* 표시 전투력. 장착 조합이면 API 전투력을 그대로 돌려준다(오차 0). */
  function cp(d, combo, presets, cfg) {
    var base = statMap(d)['전투력'] || 0;
    var eqc = equippedCombo(d);
    combo = combo || eqc;
    if (!base) return { cp: 0, base: 0, ratio: 1, anchored: false };
    if (combo.join('') === eqc.join('')) return { cp: base, base: base, ratio: 1, anchored: true };
    var r = ratio(d, presets, eqc, combo, cfg);
    return { cp: Math.round(base * r), base: base, ratio: r, anchored: true };
  }

  /* 앱이 지금 쓰는 역산식(비교용) — 33차-2 적용분 */
  function legacyCp(conv) { return Math.round(0.265617 * Math.pow(Math.max(1, conv), 1.840027)); }

  /* ══ 실전 기능 5개 명세 ══════════════════════════════════════════════════
   *  각 항목: endpoint(실호출 확인) → app.py 가 내려줄 슬림 형태 → 화면/용도 → 비고
   * ══════════════════════════════════════════════════════════════════════ */
  var FEATURES = [
    {
      id: 'scheduler',
      title: '주간 숙제·보스 정산을 실제 완료 상태로',
      endpoint: 'scheduler/character-state?ocid=…',
      verified: '200 / 다꺼: daily_contents(몬스터파크 now 0/14 등), weekly_contents, boss_contents, weekly_boss_clear_count·limit',
      slim: '{date, daily:[{name,type,now,max,quest_state}], weekly:[…], boss:[{name,diff,clear}], weeklyBoss:{done,max}}',
      use: '앱 「주간 보스 정산」·아침 브리핑 카드에 「이번 주 남은 보스 결정석」을 실데이터로 표시. 지금은 사용자가 손으로 체크해요.',
      note: '주 1회 갱신(수요일 00시 리셋). 캐시 TTL 30분. 넥슨 응답이 date 고정이라 캐시 키에 주차를 넣어요.'
    },
    {
      id: 'dojang',
      title: '무릉도장 실제 기록 ↔ 예상 컷 대조',
      endpoint: 'character/dojang?ocid=…',
      verified: '200 / 다꺼 dojang_best_floor 0(미도전), 아델써 사이트 표기 54층. 필드: dojang_best_floor, dojang_best_time, date_dojang_record',
      slim: '{floor, time, date}',
      use: '앱의 DOJO 표(직업별 층컷)에서 「내 기록」과 「현재 환산 기준 예상 층」을 나란히. 캐릭터 카드에 「무릉 54층 · 3분 12초」 배지.',
      note: '기록이 0이면 미도전으로 표기(다꺼처럼). 부캐 비교에 유용.'
    },
    {
      id: 'vmatrix',
      title: '5차 코어(코강) 현황 — 헥사 순서와 연결',
      endpoint: 'character/vmatrix?ocid=…',
      verified: '200 / character_v_core_equipment[{slot_id, v_core_name, v_core_type, v_core_level, v_core_skill_1·2, slot_level}]',
      slim: '{cores:[{name,type,lv,inUse,skills}], slots}',
      use: '「헥사코어 순서」 화면에서 5차 코어 강화도(코강)를 함께 보여 주고, 6차 마스터리 전환 후 남은 5차 코어를 표시. 지금 앱은 6차(hexamatrix)만 봐요.',
      note: '슬롯 20칸 고정. v_core_level 0 + slot_level 0 코어는 미사용으로 분류.'
    },
    {
      id: 'skills',
      title: '스킬 패시브 능력치 → 전투력·환산 「실효 분모」 보정',
      endpoint: 'character/skill?ocid=…&character_skill_grade=0..6',
      verified: '200 / 등급별 5~36개. skill_effect 에 「보스 몬스터 공격 시 데미지 X%」·「올스탯 X 증가」·「공격력 X% 증가」·「최종 데미지 X%」 등이 들어 있다(예: 로프 커넥트 패시브 올스탯 30)',
      slim: '{passive:{boss,dmg,cd,atkPct,stat}, skills:[{name,grade,lv,effect}]}',
      use: '인게임 전투력은 스킬 패시브를 빼고 계산해요. 스탯창 값에서 패시브 몫을 빼면 이 파일의 Φ 분모가 정확해져 크로스캐릭 오차 3%대 → 1% 이내로 좁힐 수 있어요. 동시에 「내 패시브가 보공 몇 %인지」 화면도 만들 수 있어요.',
      note: '패시브만 골라내려면 skill_effect 의 「[패시브 효과 …]」 블록과 액티브 스킬의 % 데미지 문장을 구분해야 한다(단순 정규식은 과대집계: 데미지 +2000%대). 등급·스킬명 화이트리스트 권장.'
    },
    {
      id: 'propensity',
      title: '성향(카리스마·통찰력 등) 6종 레벨 카드',
      endpoint: 'character/propensity?ocid=…',
      verified: '200 / charisma_level·sensibility·insight·willingness·handicraft·charm (다꺼 전부 100)',
      slim: '{charisma,sensibility,insight,willingness,handicraft,charm}',
      use: '통찰력=방무/속성내성, 카리스마=보공(몬스터 방어율 감소) 등 실전 스탯 기여를 앱 내실 카드에 표시. 100 만렙 여부 체크리스트(미달이면 「통찰력 100 먼저」 안내).',
      note: '성향은 전투력 공식에는 안 들어간다 → 「전투력에 안 잡히는 실전 스펙」 표시로 쓰면 오해가 없어요.'
    },
    {
      id: 'android',
      title: '안드로이드·하트(심장) 장비 표시',
      endpoint: 'character/android-equipment?ocid=…',
      verified: '200 / android_name(싱크로이드), android_nickname(다꺼), android_icon, android_description + (장비 시) android_item_name·heart 스탯',
      slim: '{android:{name,nick,icon}, heart:{name,icon,opts}}',
      use: '외형/코디 카드에 안드로이드·하트를 표시하고, 하트(공격력 +10 등)를 장비 합산 표에 포함. 「코디 분석」 화면의 빈칸을 채워요.',
      note: '하트는 캐시장비가 아니라 장비 취급이라 스탯창에는 이미 반영. 표시용.'
    },
    {
      id: 'seteffect',
      title: '세트효과 전 임계값 표 — 프리셋 전투력 3% 잔차 제거',
      endpoint: 'character/set-effect?ocid=… (set_option_full)',
      verified: '200 / set_option_full 이 2·3·4셋 등 **전 임계값 옵션**을 줘요. 예: 여명의 보스 세트 → 2셋/3셋/4셋 각각 옵션 문자열',
      slim: '{sets:[{name,count,full:[{count,option}]}]}',
      use: '프리셋마다 아이템→세트 소속으로 셋 수를 세고 그 임계값 옵션을 더하면, 장비 프리셋 교체 시 세트효과 변동분을 계산할 수 있어요. 이번 라운드 잔차(다꺼 −3.6% / 아델 +3.5%)의 주된 원인으로 보여요.',
      note: '앱에 「아이템명 → 세트명」 소속표(약 200줄)를 두고, 세트 옵션 문자열은 넥스 응답에서 파싱해 캐시하면 유지비가 낮아요.'
    },
    {
      id: 'ranking',
      title: '넥스 공식 랭킹(종합·유니온·무릉) 배지',
      endpoint: 'ranking/overall?date=YYYY-MM-DD&world_name=…&class=…&page=1',
      verified: '파라미터 필요(400). date 는 전일까지만. 사이트도 같은 값을 「종합랭킹/서버랭킹/직업랭킹」으로 표시 중(다꺼 281,634위 등)',
      slim: '{overall:{rank,worldRank,classRank}}',
      use: '캐릭터 헤더의 랭킹 배지를 자체 계산 대신 공식 랭킹으로. 「직업 내 상위 %」 표기.',
      note: '캐릭터 1명당 전체 랭킹 페이지를 훑어야 해 호출량이 크다 → 일 1회 배치로 캐시.'
    }
  ];

  global.CP33 = {
    CFG: CFG, FIXTURES: FIXTURES, FEATURES: FEATURES,
    statMap: statMap, hyperOf: hyperOf, equippedCombo: equippedCombo,
    metricsOf: metricsOf, terms: terms, ratio: ratio, cp: cp, legacyCp: legacyCp
  };
})(typeof window !== 'undefined' ? window : globalThis);

(function (global) {
  'use strict';

  /* ── 1. 세트 소속표 ────────────────────────────────────────────────────
   *  kind:'prefix'  → 아이템 이름 접두어로 센다(방어구 세트: 에테르넬·아케인셰이드 등)
   *  kind:'items'   → 아래 목록에 있는 이름만 센다(장신구 세트)
   *  weapon:true    → 무기 슬롯이 있는 세트 → 럭키 아이템(제네시스/데스티니 무기) +1
   */
  var SET_DEF = [
    {
      key: '칠흑의 보스 세트', kind: 'items', weapon: false,
      items: ['루즈 컨트롤 머신 마크', '마력이 깃든 안대', '컴플리트 언더컨트롤', '블랙 하트', '몽환의 벨트',
        '고통의 근원', '창세의 뱃지', '커맨더 포스 이어링', '거대한 공포',
        '저주받은 적의 마도서', '저주받은 청의 마도서', '저주받은 녹의 마도서', '저주받은 황의 마도서',
        '미트라의 분노 : 전사', '미트라의 분노 : 궁수', '미트라의 분노 : 마법사', '미트라의 분노 : 도적', '미트라의 분노 : 해적']
    },
    {
      key: '여명의 보스 세트', kind: 'items', weapon: false,
      items: ['트와일라이트 마크', '에스텔라 이어링', '데이브레이크 펜던트', '여명의 가디언 엔젤 링']
    },
    {
      key: '보스 장신구 세트', kind: 'items', weapon: false,
      items: ['응축된 힘의 결정석', '아쿠아틱 레터 눈장식', '블랙빈 마크', '파풀라투스 마크', '지옥의 불꽃',
        '데아 시두스 이어링', '실버블라썸 링', '고귀한 이피아의 반지', '가디언 엔젤 링',
        '혼테일의 목걸이', '카오스 혼테일의 목걸이', '매커네이터 펜던트', '도미네이터 펜던트',
        '골든 클로버 벨트', '분노한 자쿰의 벨트', '로얄 블랙메탈 숄더', '핑크빛 성배', '영생의 돌', '크리스탈 웬투스 뱃지']
    },
    { key: '에테르넬 세트', kind: 'prefix', prefix: '에테르넬 ', weapon: true },
    { key: '아케인셰이드 세트', kind: 'prefix', prefix: '아케인셰이드 ', weapon: true },
    { key: '루타비스 세트', kind: 'prefix', prefix: '루타비스 ', weapon: true },
    { key: '마이스터 세트', kind: 'items', weapon: false, items: ['마이스터링', '마이스터 심볼', '마이스터 이어링'] },
    { key: '칠요 세트', kind: 'items', weapon: false, items: ['칠요의 몬스터파커', '칠요의 뱃지'] }
  ];

  /* 럭키 아이템 — 무기 슬롯이 있는 세트에 1개로 가산된다(해방무기) */
  function isLuckyWeapon(name) {
    return /^(제네시스|데스티니) /.test(String(name || ''));
  }

  function defFor(setName) {
    var n = String(setName || '');
    for (var i = 0; i < SET_DEF.length; i++) {
      var d = SET_DEF[i];
      if (d.kind === 'prefix' ? n.indexOf(d.key) === 0 : n === d.key) return d;
    }
    return null;
  }

  /* 한 장비 프리셋의 세트 개수. setNames 는 API 응답의 set_name 목록(접두 세트 이름 확정용) */
  function setCounts(items, setNames) {
    var names = [], i, j;
    for (i = 0; i < (items || []).length; i++) {
      var it = items[i];
      if (!it || !it.slot || /^예비/.test(it.slot)) continue;   /* 예비 슬롯은 장착이 아니다 */
      names.push(String(it.name || ''));
    }
    var lucky = 0;
    for (i = 0; i < names.length; i++) if (isLuckyWeapon(names[i])) lucky++;
    var out = {};
    var list = setNames && setNames.length ? setNames : SET_DEF.map(function (d) { return d.key; });
    for (i = 0; i < list.length; i++) {
      var sn = list[i], d = defFor(sn);
      if (!d) continue;
      var c = 0;
      for (j = 0; j < names.length; j++) {
        if (d.kind === 'prefix') { if (names[j].indexOf(d.prefix) === 0) c++; }
        else if (d.items.indexOf(names[j]) >= 0) c++;
      }
      /* 무기 슬롯이 있는 세트는 럭키 아이템(해방무기)이 1개로 가산돼요.
         단, 그 세트를 3개 이상 입고 있을 때만(공식 럭키 아이템 규칙). */
      if (d.weapon && lucky && c >= 3) c += Math.min(lucky, 1);
      out[sn] = c;
    }
    return out;
  }

  /* ── 2. 세트 옵션 문자열 파서 ──────────────────────────────────────────── */
  function parseSetOptions(str) {
    var o = { stat: 0, hp: 0, atk: 0, matk: 0, boss: 0, dmg: 0, cd: 0, ignore: 0, def: 0, normal: 0, other: [] };
    var s = String(str || '');
    if (!s) return o;
    var parts = s.split(',');
    for (var i = 0; i < parts.length; i++) {
      var t = parts[i].replace(/\[[^\]]*\]/g, '').trim();
      if (!t) continue;
      var m = t.match(/([+-]?[\d.]+)\s*(%|p)?\s*$/);
      if (!m) { if (t) o.other.push(t); continue; }
      var v = parseFloat(m[1]);
      if (isNaN(v)) continue;
      var num = t.slice(0, t.length - m[0].length).trim();
      if (/올스탯/.test(num)) o.stat += v;
      else if (/최대\s*MP|최대\s*마나/.test(num) && !/최대\s*HP/.test(num)) { if (m[2] === '%') o.mpPct = (o.mpPct || 0) + v; else o.mp = (o.mp || 0) + v; }
      else if (/최대\s*HP/.test(num)) { if (m[2] === '%') o.hpPct = (o.hpPct || 0) + v; else o.hp += v; }
      else if (/^공격력$|^공격력\s*\/\s*마력$/.test(num)) o.atk += v;
      else if (/^마력$/.test(num)) o.matk += v;
      else if (/보스 몬스터.*데미지|보스 몬스터.*공격 시/.test(num)) o.boss += v;
      else if (/^데미지$|일반 몬스터.*데미지/.test(num)) { if (/일반/.test(num)) o.normal += v; else o.dmg += v; }
      else if (/크리티컬 데미지/.test(num)) o.cd += v;
      else if (/방어율 무시/.test(num)) o.ignore += v;
      else if (/^방어력$/.test(num)) o.def += v;
      else o.other.push(t);
    }
    return o;
  }

  /* 세트별 전 임계값 옵션표 → 개수 n 까지의 누적(합) 옵션 */
  function cumulative(full, n) {
    var o = { stat: 0, hp: 0, atk: 0, matk: 0, boss: 0, dmg: 0, cd: 0, ignore: 0, def: 0, normal: 0 };
    for (var i = 0; i < (full || []).length; i++) {
      var row = full[i];
      var cnt = Number(row && (row.set_count != null ? row.set_count : row[0]));
      var txt = row && (row.set_option != null ? row.set_option : row[1]);
      if (!(cnt > 0) || cnt > n) continue;
      var p = parseSetOptions(Array.isArray(txt) ? txt.join(', ') : txt);
      for (var k in o) if (p[k]) o[k] += p[k];
    }
    return o;
  }

  function addOpt(a, b, s) {                       /* a += b*s */
    for (var k in a) if (typeof a[k] === 'number') a[k] += (b[k] || 0) * s;
    return a;
  }

  /* 세트효과 표준화: 넥스 응답(set_effect 배열) 또는 app.py 슬림(sets) 둘 다 받는다 */
  function setTable(src) {
    var out = [];
    if (!src) return out;
    if (Array.isArray(src) && src.length && Array.isArray(src[0])) {
      /* app.py 슬림: [ [name, count, [[cnt,[opt..]],...]], ... ] — 전 임계값이 아니다 */
      for (var i = 0; i < src.length; i++) {
        var r = src[i];
        if (!r || !r[0]) continue;
        out.push({ name: r[0], count: Number(r[1]) || 0, full: (r[2] || []).map(function (x) {
          return { set_count: x[0], set_option: Array.isArray(x[1]) ? x[1].join(', ') : x[1] };
        }) });
      }
      return out;
    }
    for (var j = 0; j < src.length; j++) {
      var s = src[j];
      if (!s) continue;
      if (s.name && s.full) { out.push(s); continue; }        /* 이미 표준화된 표 */
      /* v186 — /api/spec recon.sets 항목({n,c,o})도 표준화 표로 변환 */
      if (!s.set_name && s.n && Array.isArray(s.o)) {
        out.push({ name: s.n, count: Number(s.c) || 0, full: s.o.map(function (x) {
          return { set_count: Number(x[0]) || 0, set_option: Array.isArray(x[1]) ? x[1].join(', ') : x[1] };
        }) });
        continue;
      }
      if (!s.set_name) continue;
      var full = s.set_option_full || s.set_effect_info || [];
      out.push({ name: s.set_name, count: Number(s.total_set_count) || 0, full: full });
    }
    return out;
  }

  /* 프리셋 from → to 의 세트효과 옵션 차분(Δstat·Δatk·Δboss·Δcd …) */
  function setDelta(table, itemsFrom, itemsTo) {
    table = setTable(table);
    var names = table.map(function (s) { return s.name; });
    var cA = setCounts(itemsFrom, names), cB = setCounts(itemsTo, names);
    var d = { stat: 0, hp: 0, atk: 0, matk: 0, boss: 0, dmg: 0, cd: 0, ignore: 0, def: 0, normal: 0, sets: [], missing: [] };
    for (var i = 0; i < table.length; i++) {
      var s = table[i], nm = s.name;
      /* 장비 목록 밖(캐시·펫 세트)이면 API 개수와의 차이를 상수 오프셋으로 본다 → 프리셋 간 불변 */
      var off = s.count - (cA[nm] || 0);
      var a = (cA[nm] || 0) + off, b = (cB[nm] || 0) + off;
      if (!s.full || !s.full.length) continue;
      /* 임계값 표가 잘려 있으면(전 임계값이 아닌 slim) 그 세트의 차분은 과소 계산된다 → 경고 */
      var maxCnt = 0;
      for (var q = 0; q < s.full.length; q++) {
        var c0 = Number(s.full[q] && (s.full[q].set_count != null ? s.full[q].set_count : s.full[q][0])) || 0;
        if (c0 > maxCnt) maxCnt = c0;
      }
      if (Math.max(a, b) > maxCnt && b !== a) d.missing.push(nm);
      var oa = cumulative(s.full, a), ob = cumulative(s.full, b);
      if (b === a) continue;
      var dd = {};
      for (var k in oa) dd[k] = (ob[k] || 0) - (oa[k] || 0);
      addOpt(d, dd, 1);
      d.sets.push({ name: nm, from: a, to: b, delta: dd });
    }
    return d;
  }

  /* ── 3. 스킬 패시브 합산기 ──────────────────────────────────────────────
   *  넥스 skill_effect 문자열에서 「스탯만 말하는 문장」만 골라요.
   *  액티브 스킬의 공격 문장(「…%의 데미지로 N번 공격」·「N명의 적」·「공격 시 …%p」)은 버려요.
   *  (33차-4 의 단순 정규식은 액티브 딜량을 패시브로 오집계해 데미지 2435% 같은 값을 냈어요.)
   */
  var ATK_SENT = /명의 적|번 공격|데미지로|%p 증가|적중 시|소환|지속 피해|공격한다|발동|획득|경험치|스탠스|이동속도|점프력|상태 이상 내성|피격|회복|방어력|마력|최대 HP|최대 MP/;
  /* 액티브·버프 스킬 판별 — 이 표현이 하나라도 있으면 액티브로 보고 「[패시브 효과 : …]」 줄만 인정한다
   *  (로프 커넥트·쓸만한 샤프 아이즈처럼 액티브에 딸린 패시브가 그 줄에 있어요). */
  var ACTIVE_SKILL = /소비|동안|데미지로|번 공격|명의 적|재사용 대기시간|발동|소환|지속/;
  /* 한 문장 안의 여러 스탯을 모두 세기 위해, 앞에서 읽은 구간을 지우며 순서대로 봐요. */
  var PASS_SENT = [
    [/크리티컬 데미지\s*([\d.]+)%\s*(?:증가|\+|$)/, 'cd'],
    [/보스 몬스터[^,]*데미지\s*([\d.]+)%\s*(?:증가|\+|$)/, 'boss'],
    [/최종 데미지\s*([\d.]+)%/, 'fd'],
    [/(?:^|[, ])데미지\s*([\d.]+)%\s*(?:증가|\+|$)/, 'dmg'],
    [/(?:모든|AP를 직접 투자한 모든)\s*능력치\s*([\d.]+)%/, 'statPct'],
    [/공격력\s*([\d.]+)%/, 'atkPct'],
    [/공격력(?:,?\s*마력)?\s*([\d.]+)\s*증가/, 'atk'],
    [/올스탯\s*([\d.]+)/, 'stat'],
    [/크리티컬 확률\s*([\d.]+)%/, 'criRate'],
    [/몬스터 방어율 무시\s*([\d.]+)%/, 'ignore']
  ];
  /* 스탯 문장이 아닌 것: 특정 스킬의 딜량 보정(%p), 피해 감소, 조건부 확률 */
  var NOT_STAT = /%p|감소|확률로|의 데미지|일반 몬스터/;

  function sentences(eff) {
    return String(eff || '').split(/\r?\n|\|/).map(function (s) { return s.trim(); }).filter(Boolean);
  }

  /* 스킬 패시브 합산: 등급 0~6 의 skill_effect 를 문장 단위로 읽어
   *  - 액티브/버프 스킬은 「[패시브 효과 : …]」 줄만
   *  - 그 밖(패시브 스킬)은 스탯 문장 전부
   * 를 합산해요. 공격 문장(「…%의 데미지로 N번 공격」)은 언제나 버려요. */
  function skillPassives(skillResponses) {
    var o = { boss: 0, dmg: 0, cd: 0, atk: 0, atkPct: 0, stat: 0, statPct: 0, fd: 0, criRate: 0, ignore: 0, hits: [] };
    var arr = Array.isArray(skillResponses) ? skillResponses : [skillResponses];
    for (var a = 0; a < arr.length; a++) {
      var res = arr[a];
      var list = (res && (res.character_skill || (res.data && res.data.character_skill))) || [];
      for (var i = 0; i < list.length; i++) {
        var sk = list[i] || {};
        var grade = Number(sk.skill_grade != null ? sk.skill_grade : (res && res.character_skill_grade) || 0);
        /* 5·6차 스킬 강화(「…의 최종 데미지 X% 증가」)는 특정 스킬 한정이라 Φ 에 넣지 않는다 */
        if (grade >= 5 && /강화$/.test(String(sk.skill_name || ''))) continue;
        var eff = String(sk.skill_effect || '');
        var active = ACTIVE_SKILL.test(eff);
        var ss = sentences(eff);
        for (var j = 0; j < ss.length; j++) {
          var s = ss[j];
          var isPassiveBlock = /^\[\s*패시브 효과/.test(s);
          if (active && !isPassiveBlock) continue;
          if (!isPassiveBlock && ATK_SENT.test(s)) continue;
          if (NOT_STAT.test(s)) continue;
          var rest = s.replace(/^\[\s*패시브 효과\s*:?\s*\]?/, '');
          for (var p = 0; p < PASS_SENT.length; p++) {
            var m = rest.match(PASS_SENT[p][0]);
            if (!m) continue;
            var v = parseFloat(m[1]);
            if (!isNaN(v) && v > 0) {
              o[PASS_SENT[p][1]] += v;
              o.hits.push([sk.skill_name, PASS_SENT[p][1], v]);
            }
            rest = rest.replace(m[0], ' ');   /* 같은 숫자를 두 번 세지 않는다 */
          }
        }
      }
    }
    return o;
  }


  /* ── 4. 전투력 계산 (33차-4 앵커 모델 + 세트효과 델타) ───────────────────
   *   CP(조합) = 넥스 API 전투력(장착 조합) × Φ(조합) / Φ(장착 조합)
   *   Φ 는 CP33.terms (33차-4) 그대로 쓰고, 목표 조합의 항에만 세트효과 차분을 더해요.
   *     stat 항 += 5 × Δ올스탯        (올스탯은 주스탯·부스탯에 함께 붙어 4M+S 가 5배로 너요)
   *     atk  항 += Δ공격력
   *     boss 항 += Δ보공 + Δ데미지
   *     cd   항 += Δ크뎀
   *   스킬 패시브는 **넣지 않는다** — 실측(2026-12-16)에서 빼면 오차가 커졌다(아래 REPORT 참고).
   */
  function cpWithSets(d, combo, presets, setSrc, cfg) {
    if (!global.CP33) return { cp: 0, ratio: 1, anchored: false, error: 'CP33 미로드' };
    var CP33 = global.CP33;
    var eqCombo = CP33.equippedCombo(d);
    var eqs = (presets && presets.presets) || (d.equip && d.equip.presets) || {};
    combo = combo || eqCombo;
    var itemsFrom = eqs[eqCombo[0]] || (d.equip && d.equip.item_equipment) || [];
    var itemsTo = eqs[combo[0]] || itemsFrom;
    var delta = setSrc ? setDelta(setSrc, itemsFrom, itemsTo) : null;
    var base = CP33.statMap(d)['전투력'] || 0;
    if (!base) return { cp: 0, ratio: 1, anchored: false };
    if (String(combo.join('')) === String(eqCombo.join(''))) return { cp: base, ratio: 1, anchored: true, setDelta: delta };
    var bm = CP33.metricsOf(d, presets, eqCombo);
    var A = CP33.terms(d, presets, eqCombo, bm, cfg || CP33.CFG);
    var B = CP33.terms(d, presets, combo, bm, cfg || CP33.CFG);
    if (delta) {
      B.stat += 5 * (delta.stat || 0);
      B.atk += (delta.atk || 0);
      B.boss += (delta.boss || 0) + (delta.dmg || 0);
      B.cd += (delta.cd || 0);
    }
    var ratio = (B.stat * B.atk * B.boss * B.cd) / (A.stat * A.atk * A.boss * A.cd);
    return { cp: Math.round(base * ratio), ratio: ratio, anchored: true, setDelta: delta, termsA: A, termsB: B };
  }

  global.CP36 = {
    SET_DEF: SET_DEF, isLuckyWeapon: isLuckyWeapon, setCounts: setCounts,
    parseSetOptions: parseSetOptions, cumulative: cumulative, setTable: setTable, setDelta: setDelta,
    skillPassives: skillPassives, cp: cpWithSets
  };
})(typeof window !== 'undefined' ? window : globalThis);

  global.DK = {
    U, state,
    BOSSES, HUNT_ZONES, HUNT_MOBS, HUNT_REGIONS, HUNT_LIMITS, hpOfMob, HYPER_STATS, UNION_STATS, LINK_SKILLS, SF_RATE, CUBE_POOL, ABILITY_POOL,
    CHAMPION_BADGE, DOJO, CONTENT_EXP, EXP_ITEM, IMPULSE, EFF, PARTY_SCALE, PARTY_SYNERGY, SITE_JOB, jobCoef, PARTY_BOSS_SCALE, forceMul,
    JOB_EXTRA, partyReqOf, partyKOf, coreSum,
    CUBE_COST, CUBE_RATE_UP, ABILITY_COST, ABILITY_GRADE_UP, HYPER_POINT_PER_LV, CLASS_COEF, CLASS_STAT, mainStatPair, CONV_A, CONV_B, CONV_B_MULT,
    convOf, convExpAt, convScaleAt, ringConvMult,
    EXP_TABLE, expNeed, BLUEBERRY, hexaRatio, hexaCoreRows, HEXA_TABLES, spec, radar, bossCutRows, bossCutRatio, bossCutMult, bossLvMult, bossForceMult, cutBandOf, BOSS_CUT_EXP, partyCalc, sfExpect, xenonLowCutReq,
    optimizeHyper, optimizeUnion, damageIndex, applyHyper, applyUnion,
    sfBaseCost, sfGain, sfStepCost, sfRange, sfRates, sfTryCost, SF_EVENT, cubeExpect, abilityExpect,
    expOf, levelSim, huntExpPerHour, championInfo, legacyView, hexaCP, HEXA_CP_K, HEXA_CP_K_AVG, HEXA_POWER_MODEL: (typeof window !== 'undefined' && window.HEXA_POWER_MODEL) || null,
    CP33: (typeof window !== 'undefined' && window.CP33) || null, CP36: (typeof window !== 'undefined' && window.CP36) || null,
    icon, iconSrc, imgSrc, svgIcon, linkIcon, linkIconSrc, hexaIcon, bossInitial, items, abilityList, unionList, linkList, titleOf, hyperRows, presetIdx, baseOf, eqMetrics, abMetrics, unionMetrics, unionStatOf, linkMetrics, eqScore, abScore, presetFactor, autoSelectPresets, pickPresets, autoHyperNo, bossComboOf, specBoss, equippedSpec, readPresetCache, writePresetCache, applyPresets, farmLinesOfItems, bossRingsOfItems, farmLinesOfAbility, farmLinesOfUnion, farmLinesOfLinks,
    SCORE_W, SLOT_WMAX, SLOT_AVG10, SCORE_BRACKETS, WPN_REF1, scoreCfg, weaponRef, weaponAddScore, itemW, itemScore, slotAvg, scoreOf,
    NO_SF_SLOT, NO_POT_SLOT, isSpecialRing, canStarforce, canPotential,
    statVal, items, parseLine, itemPotentialSum, sumOptions, dopeBonus, convGain, specEfficiency, EFF_DPS_EXP, effDefFactor, FRAG_CUM_SKILL, FRAG_CUM_MASTER, RECON,
    FRAG_CUM_ENHANCE, FRAG_CUM_COMMON,
    HEXA_TYPES, HEXA_TYPE_NAME, HEXA_MAIN, HEXA_ADD, hexaKeyOf, hexaNorm, hexaCoreDelta, addDelta, zeroDelta,
    applyDelta, scoreBase, hexaOptimal, champOptimal, weaponOptimal, wbLineOf, WB_POOL, CHAMP_BOOK, wbSum
  };
})(typeof window !== 'undefined' ? window : globalThis);


/* ══ v258 — 사냥·보스 세팅 최적화 엔진 (DK.HUNT_OPT · DK.BOSS_OPT) ══ */
/*! v258 — DK.HUNT_OPT: 사냥 세팅 최적화(하이퍼·유니온) 엔진
 *  maplescouter /ko/hunt/optimizer 규칙(하이퍼 누적비용 HYPER_PQ · 레벨당 효과표 · 유니온 칸 변환 ·
 *  경험치% 증가량 즉시식)을 그대로 옮기고, 피해량은 RECON 깡스탯 카드 기반 자체 사냥 피해 모델로 계산해요.
 *  (사이트의 서버 목적함수는 비공개 — 배치·효율은 근사예요.)
 */
(function (global) {
  'use strict';
  var DK = global.DK;
  if (!DK || DK.HUNT_OPT) return;

  /* 하이퍼스탯 레벨 누적 포인트 (0~15) — Nexon API stat_point 전 레벨 일치 */
  var HYPER_PQ = [0, 1, 3, 7, 15, 25, 40, 60, 85, 115, 150, 200, 265, 345, 440, 550];
  /* 레벨별 누적 효과 (0~15) */
  var T_STAT = [], T_ATK = [], T_CD = [], T_DMG = [], T_IGN = [];
  for (var i = 0; i <= 15; i++) { T_STAT[i] = 30 * i; T_ATK[i] = 3 * i; T_CD[i] = i; T_DMG[i] = 3 * i; T_IGN[i] = 3 * i; }
  var T_CRI = [0, 1, 2, 3, 4, 5, 7, 9, 11, 13, 15, 17, 19, 21, 23, 25];
  var T_NORM = [0, 3, 6, 9, 12, 15, 19, 23, 27, 31, 35, 39, 43, 47, 51, 55];
  var T_EXP = [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 6, 7, 8, 9, 10];

  /* 유니온 칸당 효과 */
  var U_MAIN = 5, U_ATK = 1, U_CRI = 1, U_CD = 0.5, U_IGN = 1, U_NORM = 1, U_EXP = 0.25, U_BUFF = 1;

  /* 직업별 사냥 상수 (maplescouter 번들 모듈 69118 그대로) */
  var CLASS = {
    "나이트로드": { stat: 0, atk: 0, dmg: 0, criDmg: 0, igr: 0, criRate: 0, finalDmg: 70, condition: "블리딩 톡신, 쉐도우 파트너" },
    "나이트워커": { stat: 0, atk: 0, dmg: 0, criDmg: 0, igr: 0, criRate: 0, finalDmg: 70, condition: "쉐도우 서번트(표창)" },
    "다크나이트": { stat: 0, atk: 0, dmg: 0, criDmg: 0, igr: 16, criRate: 0, finalDmg: 6, condition: "비홀더, 크오체, 다크레조넌스, 오라 웨폰" },
    "데몬슬레이어": { stat: 0, atk: 0, dmg: 0, criDmg: 0, igr: 16, criRate: 0, finalDmg: 6, condition: "메타모포시스, 오라 웨폰" },
    "데몬어벤져": { stat: 0, atk: 0, dmg: 0, criDmg: 0, igr: 16, criRate: 0, finalDmg: 17.66, condition: "디아볼릭 리커버리, 쓸뻥, 오라 웨폰 + 프렌지 최대" },
    "듀얼블레이드": { stat: 0, atk: 0, dmg: 0, criDmg: 0, igr: 0, criRate: 0, finalDmg: 138, condition: "히든 블레이드, 미러 이미징, 파이널 컷" },
    "라라": { stat: 0, atk: 0, dmg: 25, criDmg: 0, igr: 0, criRate: 0, finalDmg: 13.4, condition: "오버로드 마나, 햇살 가득 안은 터, 용맥의 메아리" },
    "레테": { stat: 0, atk: 0, dmg: 0, criDmg: 0, igr: 0, criRate: 0, finalDmg: 8, condition: "오버로드 마나" },
    "렌": { stat: 0, atk: 0, dmg: 0, criDmg: 0, igr: 16, criRate: 0, finalDmg: 6, condition: "오라 웨폰" },
    "루미너스": { stat: 0, atk: 0, dmg: 40, criDmg: 0, igr: 0, criRate: 0, finalDmg: 8, condition: "포틱 메디테이션, 오버로드 마나, 다크 크레센도 5중첩" },
    "메르세데스": { stat: 0, atk: 0, dmg: 0, criDmg: 0, igr: 0, criRate: 0, finalDmg: 0, condition: "앤시언트 스피릿, 엘비쉬 블레싱, 스택 없음" },
    "메카닉": { stat: 0, atk: 0, dmg: 0, criDmg: 0, igr: 0, criRate: 0, finalDmg: 0, condition: "메탈아머 상태, 로디드 경험치" },
    "미하일": { stat: 0, atk: 0, dmg: 0, criDmg: 0, igr: 16, criRate: 0, finalDmg: 6, condition: "인커러지, 소울 레이지, 오라 웨폰" },
    "바이퍼": { stat: 0, atk: 0, dmg: 25, criDmg: 0, igr: 0, criRate: 0, finalDmg: 0, condition: "바이퍼지션, 미완충 상태, 로디드 경험치, 오펜스 폼, 파이렛 플래그" },
    "배틀메이지": { stat: 0, atk: 0, dmg: 0, criDmg: 0, igr: 0, criRate: 0, finalDmg: 8, condition: "다크 오라, 오버로드 마나" },
    "보우마스터": { stat: 0, atk: 0, dmg: 0, criDmg: 0, igr: 0, criRate: 0, finalDmg: 0, condition: "샤프 아이즈" },
    "블래스터": { stat: 0, atk: 0, dmg: 0, criDmg: 0, igr: 16, criRate: 0, finalDmg: 6, condition: "스택 없음, 오라 웨폰" },
    "비숍": { stat: 0, atk: 0, dmg: 40, criDmg: 0, igr: 0, criRate: 0, finalDmg: 8, condition: "어블, 벤전스 ON, 오버로드 마나, 아케인 에임 5중첩" },
    "섀도어": { stat: 0, atk: 0, dmg: 0, criDmg: 0, igr: 0, criRate: 0, finalDmg: 70, condition: "플립 더 코인 0스택, 쉐도우 파트너" },
    "소울마스터": { stat: 0, atk: 0, dmg: 0, criDmg: 0, igr: 32.8, criRate: 0, finalDmg: 119.42, condition: "솔루나 타임, 코스믹 미사용, 오라 웨폰, 트루 사이트" },
    "스트라이커": { stat: 0, atk: 0, dmg: 35, criDmg: 0, igr: 45, criRate: 0, finalDmg: 70, condition: "로디드 경험치, 축뢰, 뇌전 5중첩" },
    "신궁": { stat: 0, atk: 0, dmg: 0, criDmg: 0, igr: 13, criRate: 0, finalDmg: 4, condition: "샤프 아이즈, 포커스 온" },
    "아델": { stat: 0, atk: 0, dmg: 0, criDmg: 0, igr: 16, criRate: 0, finalDmg: 6, condition: "오라 웨폰" },
    "아란": { stat: 0, atk: 0, dmg: 0, criDmg: 0, igr: 16, criRate: 0, finalDmg: 6, condition: "500콤보, 블레싱 마하, 오라 웨폰" },
    "아크": { stat: 0, atk: 30, dmg: 20, criDmg: 0, igr: 20, criRate: 20, finalDmg: 0, condition: "로디드 경험치, 레프폼 스칼렛·어비스 버프" },
    "아크메이지(불,독)": { stat: 0, atk: 0, dmg: 40, criDmg: 0, igr: 0, criRate: 0, finalDmg: 8, condition: "메디테이션, 오버로드 마나, 아케인 에임 5중첩" },
    "아크메이지(썬,콜)": { stat: 0, atk: 0, dmg: 40, criDmg: 0, igr: 0, criRate: 0, finalDmg: 8, condition: "메디테이션, 오버로드 마나, 아케인 에임 5중첩" },
    "에반": { stat: 0, atk: 0, dmg: 20, criDmg: 0, igr: 0, criRate: 0, finalDmg: 8, condition: "오닉스의 축복, 오버로드 마나, 교감" },
    "엔젤릭버스터": { stat: 0, atk: 0, dmg: 25, criDmg: 0, igr: 0, criRate: 0, finalDmg: 0, condition: "소울 게이즈, 로디드 경험치, 어피니티 IV" },
    "와일드헌터": { stat: 0, atk: 0, dmg: 0, criDmg: 0, igr: 0, criRate: 0, finalDmg: 0, condition: "샤프 아이즈, 하울링, 서먼 재규어" },
    "윈드브레이커": { stat: 0, atk: 0, dmg: 0, criDmg: 0, igr: 0, criRate: 0, finalDmg: 0, condition: "샤프 아이즈" },
    "은월": { stat: 0, atk: 0, dmg: 0, criDmg: 0, igr: 0, criRate: 0, finalDmg: 0, condition: "로디드 경험치" },
    "일리움": { stat: 0, atk: 46, dmg: 0, criDmg: 0, igr: 0, criRate: 0, finalDmg: 8, condition: "오버로드 마나, 블레스 마크 완성" },
    "제논": { stat: 0, atk: 30, dmg: 0, criDmg: 0, igr: 0, criRate: 0, finalDmg: 78.5, condition: "서플라이 20/20, 로디드 경험치, 인클라인 파워, 오파츠 코드, 버추얼 프로젝션, 아마란스 사용" },
    "제로": { stat: 0, atk: 0, dmg: 0, criDmg: 0, igr: 16, criRate: 0, finalDmg: 6, condition: "제로-베타, 디바인 포스, 오라 웨폰" },
    "카데나": { stat: 0, atk: 0, dmg: 0, criDmg: 0, igr: 0, criRate: 0, finalDmg: 0, condition: "스택 없음" },
    "카이저": { stat: 0, atk: 0, dmg: 0, criDmg: 0, igr: 16, criRate: 0, finalDmg: 6, condition: "인간폼, 공격모드, 모프 3단계, 블레이즈 업, 오라 웨폰" },
    "카인": { stat: 0, atk: 0, dmg: 0, criDmg: 0, igr: 0, criRate: 0, finalDmg: 0, condition: "추가 보정 없음" },
    "칼리": { stat: 0, atk: 0, dmg: 0, criDmg: 0, igr: 0, criRate: 0, finalDmg: 0, condition: "추가 보정 없음" },
    "캐논슈터": { stat: 0, atk: 0, dmg: 30, criDmg: 0, igr: 0, criRate: 0, finalDmg: 35, condition: "몽키 매직, 로디드 경험치, 풀 메이커, 벅 샷, 파이렛 플래그" },
    "캡틴": { stat: 0, atk: 45, dmg: 0, criDmg: 5, igr: 0, criRate: 10, finalDmg: 0, condition: "파이렛 스타일, 로디드 경험치, 크루 커맨더십(선원 유지), 파이렛 플래그" },
    "키네시스": { stat: 0, atk: 0, dmg: 0, criDmg: 0, igr: 0, criRate: 0, finalDmg: 8, condition: "오버로드 마나" },
    "팔라딘": { stat: 0, atk: 60, dmg: 10, criDmg: 0, igr: 16, criRate: 0, finalDmg: 6, condition: "컴뱃, 디바인 블레싱, 오라 웨폰, 홀리 차지" },
    "패스파인더": { stat: 0, atk: 0, dmg: 0, criDmg: 0, igr: 0, criRate: 0, finalDmg: 0, condition: "샤프 아이즈" },
    "팬텀": { stat: 0, atk: 30, dmg: 0, criDmg: 0, igr: 0, criRate: 0, finalDmg: 68, condition: "스피릿 블레이드, 크로스 오버 체인, 파이널 컷" },
    "플레임위자드": { stat: 0, atk: 40, dmg: 60, criDmg: 0, igr: 0, criRate: 0, finalDmg: 8, condition: "스피릿 오브 플레임, 오버로드 마나, 엘리멘트 플레임 IV, 버닝 리젼" },
    "호영": { stat: 0, atk: 0, dmg: 0, criDmg: 0, igr: 0, criRate: 0, finalDmg: 10, condition: "권술 호접지몽" },
    "히어로": { stat: 0, atk: 0, dmg: 0, criDmg: 0, igr: 16, criRate: 0, finalDmg: 6, condition: "10콤보, 분노, 스피릿 블레이드, 스카링 소드, 오라 웨폰" },
    "하야토": { stat: 0, atk: 0, dmg: 0, criDmg: 0, igr: 16, criRate: 0, finalDmg: 6, condition: "오라 웨폰" },
    "린": { stat: 0, atk: 0, dmg: 0, criDmg: 0, igr: 0, criRate: 0, finalDmg: 8, condition: "자연의 섭리, 오버로드 마나" },
    "묵현": { stat: 0, atk: 0, dmg: 0, criDmg: 0, igr: 0, criRate: 0, finalDmg: 0, condition: "내공수련 5스택, 로디드 경험치" },
    "칸나": { stat: 0, atk: 0, dmg: 0, criDmg: 0, igr: 0, criRate: 0, finalDmg: 8, condition: "오버로드 마나" },
    "시아": { stat: 0, atk: 0, dmg: 0, criDmg: 0, igr: 0, criRate: 0, finalDmg: 8, condition: "셀레스티얼 얼라인, 오버로드 마나" },
    "에렐": { stat: 0, atk: 0, dmg: 0, criDmg: 0, igr: 16, criRate: 0, finalDmg: 6, condition: "Use Light Enchant & Helian Blessing, 오라 웨폰" }
  };

  /* 보조스탯(sub2) 행이 있는 직업 — 세 번째 스탯 */
  var SUB2 = { '제논': 'LUK', '듀얼블레이드': 'STR', '섀도어': 'STR', '카데나': 'STR' };
  /* 포스류(DF/TF) 행이 있는 직업 */
  var FORCE = { '데몬어벤져': 'DF', '데몬슬레이어': 'DF', '제로': 'TF' };

  function normJob(job) {
    var j = String(job || '').trim();
    if (CLASS[j]) return j;
    var k = j.replace(/\s+/g, '');
    for (var key in CLASS) if (key.replace(/\s+/g, '') === k) return key;
    var k2 = k.replace(/[,·]/g, ',');
    for (var key2 in CLASS) if (key2.replace(/\s+/g, '').replace(/[,·]/g, ',') === k2) return key2;
    return j;
  }
  function classInfo(job) {
    var key = normJob(job);
    var c = CLASS[key] || { stat: 0, atk: 0, dmg: 0, criDmg: 0, igr: 0, criRate: 0, finalDmg: 0, condition: '추가 보정 없음' };
    var pair = (DK.CLASS_STAT && DK.CLASS_STAT[key]) || ['STR', 'DEX'];
    var main = pair[0], sub = pair[1], sub2 = SUB2[key] || '', force = FORCE[key] || '';
    if (key === '제논') { main = 'STR'; sub = 'DEX'; sub2 = 'LUK'; }
    if (key === '데몬어벤져') { main = 'HP'; sub = 'STR'; }
    return { key: key, c: c, main: main, sub: sub, sub2: sub2, force: force };
  }

  var KR = { STR: 'STR', DEX: 'DEX', INT: 'INT', LUK: 'LUK', HP: 'HP' };
  var MAIN_LBL = { STR: 'STR', DEX: 'DEX', INT: 'INT', LUK: 'LUK', HP: 'HP' };

  /* 사냥 하이퍼 행 목록 — [key, label] */
  function hyperRows(ci) {
    var rows = [];
    rows.push(['main', ci.main]);
    rows.push(['sub', ci.sub]);
    if (ci.sub2) rows.push(['sub2', ci.sub2]);
    if (ci.force) rows.push(['force', '포스']);
    rows.push(['criRate', '크확']);
    rows.push(['criDmg', '크뎀']);
    rows.push(['ignore', '방무']);
    rows.push(['dmg', '데미지']);
    rows.push(['normal', '일몹 데미지']);
    rows.push(['atk', '공마']);
    rows.push(['exp', '획득 경험치']);
    return rows;
  }
  function unionRows(ci) {
    var rows = [];
    rows.push(['main', ci.main]);
    rows.push(['sub', ci.sub]);
    if (ci.sub2) rows.push(['sub2', ci.sub2]);
    rows.push(['criRate', '크확']);
    rows.push(['criDmg', '크뎀']);
    rows.push(['ignore', '방무']);
    rows.push(['normal', '일몹 데미지']);
    rows.push(['atk', '공마']);
    rows.push(['exp', '획득 경험치']);
    rows.push(['buff', '벞지']);
    return rows;
  }

  /* 하이퍼 포인트 총량 */
  function hyperPointsAt(level) {
    var L = Math.floor(Number(level) || 0);
    if (L < 140) return 0;
    var e = Math.min(L, 300), rem = e % 10;
    var n = (e - rem) / 10 - 14;
    return n * (n + 5) * 5 + (n + 3) + rem * (n + 3);
  }
  function hyperCost(lv) { return HYPER_PQ[Math.max(0, Math.min(15, Math.floor(Number(lv) || 0)))]; }
  function hyperEff(key, lv) {
    var l = Math.max(0, Math.min(15, Math.floor(Number(lv) || 0)));
    if (key === 'main' || key === 'sub' || key === 'sub2') return T_STAT[l];
    if (key === 'force') return 10 * l;
    if (key === 'atk') return T_ATK[l];
    if (key === 'criRate') return T_CRI[l];
    if (key === 'criDmg') return T_CD[l];
    if (key === 'ignore') return T_IGN[l];
    if (key === 'dmg') return T_DMG[l];
    if (key === 'normal') return T_NORM[l];
    if (key === 'exp') return T_EXP[l];
    return 0;
  }

  /* 유니온 점령 문자열 → 칸수 (사이트 A() 그대로) */
  function parseUnionState(list) {
    var out = { main: 0, sub: 0, sub2: 0, criRate: 0, criDmg: 0, ignore: 0, normal: 0, atk: 0, exp: 0, buff: 0, force: 0, raw: {} };
    var arr = Array.isArray(list) ? list : [];
    for (var i = 0; i < arr.length; i++) {
      var s = String(arr[i] || ''); var m;
      if ((m = /^(STR|DEX|INT|LUK)\s*([\d.]+)\s*증가/.exec(s)) && !/크리|보스|방어|일반/.test(s)) {
        var k = m[1], v = Number(m[2]) || 0, cells = Math.round(v / U_MAIN);
        if (k === 'STR') out.raw.STR = (out.raw.STR || 0) + cells;
        else if (k === 'DEX') out.raw.DEX = (out.raw.DEX || 0) + cells;
        else if (k === 'INT') out.raw.INT = (out.raw.INT || 0) + cells;
        else if (k === 'LUK') out.raw.LUK = (out.raw.LUK || 0) + cells;
        out._stat = out._stat || {}; out._stat[k] = (out._stat[k] || 0) + cells;
      } else if ((m = /HP\s*([\d.]+)\s*증가/.exec(s)) && !/최대|회복/.test(s)) {
        out.raw.HP = (out.raw.HP || 0) + Math.round((Number(m[1]) || 0) / 250);
      } else if (/공격력\s*[\d.]+\s*증가/.test(s) && !/%/.test(s)) {
        m = /공격력\s*([\d.]+)\s*증가/.exec(s); out.atk += Math.round(Number(m[1]) || 0);
      } else if (/마력\s*[\d.]+\s*증가/.test(s) && !/%/.test(s)) {
        m = /마력\s*([\d.]+)\s*증가/.exec(s); out.atk += Math.round(Number(m[1]) || 0);
      } else if (/크리티컬 데미지\s*([\d.]+)%\s*증가/.test(s)) {
        m = /크리티컬 데미지\s*([\d.]+)%\s*증가/.exec(s); out.criDmg += Math.round((Number(m[1]) || 0) * 2);
      } else if (/크리티컬 확률\s*([\d.]+)%\s*증가/.test(s)) {
        m = /크리티컬 확률\s*([\d.]+)%\s*증가/.exec(s); out.criRate += Math.round(Number(m[1]) || 0);
      } else if (/방어율 무시\s*([\d.]+)%\s*증가/.test(s)) {
        m = /방어율 무시\s*([\d.]+)%\s*증가/.exec(s); out.ignore += Math.round(Number(m[1]) || 0);
      } else if (/일반 몬스터.*?([\d.]+)%\s*증가/.test(s)) {
        m = /일반 몬스터.*?([\d.]+)%\s*증가/.exec(s); out.normal += Math.round(Number(m[1]) || 0);
      } else if (/버프 지속시간\s*([\d.]+)%\s*증가/.test(s)) {
        m = /버프 지속시간\s*([\d.]+)%\s*증가/.exec(s); out.buff += Math.round(Number(m[1]) || 0);
      } else if (/경험치\s*([\d.]+)%\s*(?:증가|획득)/.test(s) && !/몬스터파크|퀘스트/.test(s)) {
        m = /경험치\s*([\d.]+)%/.exec(s); out.exp += Math.round((Number(m[1]) || 0) * 4);
      } else if (/보스 몬스터 공격 시 데미지\s*([\d.]+)%\s*증가/.test(s)) {
        /* 사냥 최적화에서는 쓰지 않음 */
      } else if (/상태 이상 내성/.test(s)) {
        out.raw.res = 1;
      }
    }
    var st = out._stat || {};
    out.main = st[out._mainKey || 'STR'] || 0; /* 호출부에서 mainKey 로 다시 매핑 */
    out.total = 0;
    return out;
  }
  /* 직업 기준으로 칸 매핑: main/sub/sub2 스탯 이름에 맞춰 재배치 */
  function unionCellsFromState(list, ci) {
    var p = parseUnionState(list);
    var st = p._stat || {};
    p.main = st[ci.main] || 0;
    p.sub = st[ci.sub] || 0;
    p.sub2 = ci.sub2 ? (st[ci.sub2] || 0) : 0;
    p.total = p.main + p.sub + p.sub2 + p.criRate + p.criDmg + p.ignore + p.normal + p.atk + p.exp + p.buff;
    return p;
  }

  /* ── 기본값 ───────────────────────────────────────────────── */
  function isGeneral(world) { return !!world && String(world).indexOf('챌린저스') < 0; }

  /* 하이퍼 행(API) → 행 key 별 레벨 */
  function hyperMap(rows, ci) {
    var o = { main: 0, sub: 0, sub2: 0, force: 0, criRate: 0, criDmg: 0, ignore: 0, dmg: 0, normal: 0, atk: 0, exp: 0, arc: 0 };
    (rows || []).forEach(function (r) {
      /* v261 — 배열 [stat_type, 레벨] 행도 받게 */
      var t = String(Array.isArray(r) ? r[0] : (r.stat_type || '')), lv = Number(Array.isArray(r) ? r[1] : r.stat_level) || 0;
      if (t === 'STR' || t === 'DEX' || t === 'INT' || t === 'LUK') {
        if (t === ci.main) o.main = lv; else if (t === ci.sub) o.sub = lv; else if (ci.sub2 && t === ci.sub2) o.sub2 = lv;
      } else if (t === 'HP') { if (ci.main === 'HP') o.main = lv; }
      else if (t === 'DF/TF') o.force = lv;
      else if (t === '크리티컬 확률') o.criRate = lv;
      else if (t === '크리티컬 데미지') o.criDmg = lv;
      else if (t === '방어율 무시') o.ignore = lv;
      else if (t === '데미지') o.dmg = lv;
      else if (t === '일반 몬스터 공격 시 데미지 증가') o.normal = lv;
      else if (t === '공격력/마력') o.atk = lv;
      else if (t === '획득 경험치') o.exp = lv;
      else if (t === '아케인포스') o.arc = lv;
    });
    return o;
  }

  /* 입력 기본값 — d(캐릭터 데이터) + spec(스펙 페이로드) */
  function defaults(d, od, card) {
    d = d || {};
    od = od || {};
    var ci = classInfo(d.job);
    var st = d.stats || {};
    var hs = d.hyper_stat || {};
    var ur = d.union_raider || {};
    /* v261 — 사냥용 하이퍼·링크 프리셋 자동 선택(일몹 데미지 + 획득 경험치 최고 · 동률이면 현재 적용) */
    var LO = DK.LINK_OPT || null;
    var hpk = null, lpk = null;
    try { hpk = LO ? LO.pickHyper(d, od, 'hunt') : null; } catch (eHP) {}
    try { lpk = LO ? LO.pickLink(d, od, 'hunt') : null; } catch (eLK) {}
    var useNo = String((hpk && hpk.no) || hs.use_preset_no || '1');
    var hrows = (hpk && hpk.rows && hpk.rows.length) ? hpk.rows : (hs['hyper_stat_preset_' + useNo] || []);
    var hyper = hyperMap(hrows, ci);
    /* v263 — 사냥용 유니온·어빌리티·장비 프리셋 자동 선택(PRESET_AUTO) */
    var PA = DK.PRESET_AUTO || null, upk = null, apk = null, epk = null;
    try { upk = PA && PA.pickUnion ? PA.pickUnion(d, od, 'hunt') : null; } catch (eUP) {}
    try { apk = PA && PA.pickAbility ? PA.pickAbility(d, od, 'hunt') : null; } catch (eAP) {}
    try { epk = PA && PA.pickEquip ? PA.pickEquip(d, od, 'hunt') : null; } catch (eEP) {}
    var unionList = (upk && upk.lines && upk.lines.length && !upk.empty) ? upk.lines : ((ur.union_state_stat && ur.union_state_stat.length) ? ur.union_state_stat : []);
    var union = unionCellsFromState(unionList, ci);
    var unionCells = Number(ur.union_max_point) || union.total || 0;
    var hasUnion = union.total > 0 || unionCells > 0;
    var critWin = Number(st['크리티컬 확률']);
    if (!isFinite(critWin)) critWin = 50;
    var crit = Math.round(critWin + (Number(ci.c.criRate) || 0));
    var normal = 0, found = false;
    try {
      var sf = od.statFinal || {};
      if (sf['일반 몬스터 데미지'] != null) { normal = Number(sf['일반 몬스터 데미지']) || 0; found = true; }
      else {
        var fs = (((od.payload || od) || {}).stat || {}).final_stat || [];
        for (var i = 0; i < fs.length; i++) if (String(fs[i].stat_name) === '일반 몬스터 데미지') { normal = Number(fs[i].stat_value) || 0; found = true; break; }
      }
    } catch (e) {}
    var lv = Number(d.level) || 0;
    return {
      level: lv, crit: crit, unionCells: unionCells, exclude: 0,
      expLv: 15, expCell: hasUnion ? 40 : 0, normalDmg: normal, normalFound: found,
      addDmg: Number(ci.c.dmg) || 0, addStat: Number(ci.c.stat) || 0, addAtk: Number(ci.c.atk) || 0,
      addCriDmg: Number(ci.c.criDmg) || 0, addIgnore: Number(ci.c.igr) || 0,
      includeHyper: true, includeUnion: true,
      hyper: hyper, union: union, hasUnion: hasUnion,
      /* v261 — 자동으로 불러온 프리셋 번호(캡션용) · 사냥 링크 프리셋 링크 목록 */
      hyperPresetNo: Number(useNo) || 1, hyperPresetAuto: !!(hpk && hpk.auto),
      linkPresetNo: lpk && lpk.no ? lpk.no : 0, linkPresetAuto: !!(lpk && lpk.auto), links: lpk ? (lpk.links || []) : [],
      /* v263 — 자동 선택된 유니온·어빌리티·장비 프리셋(캡션 배지용) */
      unionPresetNo: (upk && upk.no) || 0, unionPresetAuto: !!(upk && upk.auto),
      abilityPresetNo: (apk && apk.no) || 0, abilityPresetAuto: !!(apk && apk.auto),
      equipPresetNo: (epk && epk.no) || 0, equipPresetAuto: !!(epk && epk.auto)
    };
  }

  /* ── 스코어(사냥 피해 지수) ─────────────────────────────────
   *   base = { main0, sub0, sub20, atk0, dmg0, cd0, pctM, pctS, atkPct, critInput, normalInput, def0 }
   *   h = 하이퍼 레벨(효과 단위 아님: 레벨), u = 유니온 칸수
   *   기준(현재) 하이퍼·유니온 h0, u0 대비 델타로 계산 */
  function score(model, h, u, h0, u0) {
    var m = model;
    var dMain = hyperEff('main', h.main) - hyperEff('main', h0.main);
    var dSub = hyperEff('sub', h.sub) - hyperEff('sub', h0.sub);
    var dSub2 = hyperEff('sub2', h.sub2) - hyperEff('sub2', h0.sub2);
    var dUMain = (u.main - u0.main) * U_MAIN, dUSub = (u.sub - u0.sub) * U_MAIN, dUSub2 = (u.sub2 - u0.sub2) * U_MAIN;
    var main, sub, statT;
    if (m.cls === '제논') {
      var s1 = m.main0 + dMain + dUMain * (1 + m.pctM / 100) + m.addStat;
      var s2 = m.sub0 + dSub + dUSub * (1 + m.pctS / 100);
      var s3 = m.sub20 + dSub2 + dUSub2 * (1 + m.pctM / 100);
      statT = 4 * (s1 + s2 + s3);
    } else if (m.mainName === 'HP') {
      /* 데몬어벤져: 하이퍼 HP 는 +2%/Lv(%) — HP 환산 주스탯에 같은 비율로 반영(근사) */
      main = (m.main0 + dUMain * (1 + m.pctM / 100)) * (1 + (hyperEff('main', h.main) - hyperEff('main', h0.main)) / 100);
      sub = m.sub0 + dSub + dUSub * (1 + m.pctS / 100);
      statT = main + sub;
    } else {
      main = m.main0 + dMain + dUMain * (1 + m.pctM / 100) + m.addStat;
      sub = m.sub0 + dSub + dUSub * (1 + m.pctS / 100);
      if (m.cls === '듀얼블레이드' || m.cls === '섀도어' || m.cls === '카데나') sub = sub + (m.sub20 + dSub2 + dUSub2 * (1 + m.pctM / 100));
      statT = 4 * main + sub;
    }
    var atk = m.atk0 + (hyperEff('atk', h.atk) - hyperEff('atk', h0.atk)) + (u.atk - u0.atk) * U_ATK * (1 + m.atkPct / 100) + m.addAtk;
    var dmgT = m.dmg0 + (hyperEff('dmg', h.dmg) - hyperEff('dmg', h0.dmg)) + m.addDmg;
    var normT = m.normal0 + (hyperEff('normal', h.normal) - hyperEff('normal', h0.normal)) + (u.normal - u0.normal) * U_NORM;
    var cdT = m.cd0 + (hyperEff('criDmg', h.criDmg) - hyperEff('criDmg', h0.criDmg)) + (u.criDmg - u0.criDmg) * U_CD + m.addCriDmg;
    var critT = m.critInput + (hyperEff('criRate', h.criRate) - hyperEff('criRate', h0.criRate)) + (u.criRate - u0.criRate) * U_CRI;
    var critC = Math.max(0, Math.min(100, critT));
    var critF = 1 + (critC / 100) * (0.35 + cdT / 100);
    if (!(statT > 0) || !(atk > 0)) return 0;
    return statT * atk * (100 + dmgT + normT) * critF;
  }

  /* ── 최적화(교대 DP) ─────────────────────────────────────────
   *  opts: { model, level, budget..., expTarget... } — 전체 입력은 defaults() 형태
   */
  function optimize(inp, model) {
    var ci = model.ci;
    var lv = Math.max(0, Math.floor(Number(inp.level) || 0));
    var totalP = hyperPointsAt(lv);
    var expLv = Math.max(0, Math.min(15, Math.floor(Number(inp.expLv) || 0)));
    var expCost = HYPER_PQ[expLv];
    var exclude = Math.max(0, Number(inp.exclude) || 0);
    var hyperBudget = totalP - exclude - expCost;
    var curHyper = inp.hyper || {};
    var curUnion = inp.union || {};
    var curHyperCost = 0;
    Object.keys(curHyper).forEach(function (k) { if (k !== 'arc' && k !== 'exp') curHyperCost += HYPER_PQ[clampInt(curHyper[k], 0, 15)]; });
    curHyperCost += HYPER_PQ[clampInt(curHyper.exp, 0, 15)];
    var over = curHyperCost > totalP;
    if (hyperBudget < 0) hyperBudget = 0;
    var unionCells = Math.max(0, Math.floor(Number(inp.unionCells) || 0));
    var expCell = Math.max(0, Math.min(40, Math.floor(Number(inp.expCell) || 0)));
    var unionBudget = Math.max(0, unionCells - expCell);
    /* v258 — 챌섭처럼 유니온 데이터가 없는 캐릭터는 퍼센트형 칸(크확·크뎀·방무·일몹·보공·벞지) 0 (사이트 규칙) */
    var hasUnion = (inp.hasUnion !== undefined) ? !!inp.hasUnion : (unionCells > 0 || (curUnion.total > 0));

    var incH = inp.includeHyper !== false, incU = inp.includeUnion !== false;
    var zeroH = { main: 0, sub: 0, sub2: 0, force: 0, criRate: 0, criDmg: 0, ignore: 0, dmg: 0, normal: 0, atk: 0, exp: 0 };
    var zeroU = { main: 0, sub: 0, sub2: 0, criRate: 0, criDmg: 0, ignore: 0, normal: 0, atk: 0, exp: 0, buff: 0 };
    var h0 = incH ? curHyper : zeroH, u0 = incU ? curUnion : zeroU;

    var hOpt = { main: 0, sub: 0, sub2: 0, force: 0, criRate: 0, criDmg: 0, ignore: 0, dmg: 0, normal: 0, atk: 0, exp: 0 };
    var uOpt = { main: 0, sub: 0, sub2: 0, criRate: 0, criDmg: 0, ignore: 0, normal: 0, atk: 0, exp: 0, buff: 0 };
    if (!incH) hOpt = cloneZero(zeroH);
    if (!incU) uOpt = cloneZero(zeroU);
    if (incU) uOpt = cloneZero(curUnion);

    var hOn = incH; var uOn = incU;
    for (var it = 0; it < 3; it++) {
      if (hOn) hOpt = solveHyper(model, h0, hOpt, uOn ? uOpt : zeroU, u0, hyperBudget, expLv, incU ? u0 : zeroU);
      if (uOn) uOpt = solveUnion(model, h0, hOn ? hOpt : zeroH, u0, uOpt, unionBudget, expCell, hasUnion);
    }
    if (incH) hOpt.exp = expLv; else hOpt = cloneZero(zeroH);
    if (incU) uOpt.exp = expCell; else uOpt = cloneZero(zeroU);
    /* v263 — 개선폭 0.5% 미만이면 기존 배분 유지(보스 최적화와 같은 공통 규칙) */
    var KEEP_EPS = 0.005;
    if (incU) { var iBaseU = score(model, hOn ? hOpt : zeroH, u0, h0, u0); var gU = iBaseU > 0 ? score(model, hOn ? hOpt : zeroH, uOpt, h0, u0) / iBaseU - 1 : 0; if (!(gU >= KEEP_EPS)) uOpt = u0; }
    if (incH) { var iBaseH = score(model, h0, uOn ? uOpt : zeroU, h0, u0); var gH = iBaseH > 0 ? score(model, hOpt, uOn ? uOpt : zeroU, h0, u0) / iBaseH - 1 : 0; if (!(gH >= KEEP_EPS)) hOpt = h0; }
    if (incH) hOpt.exp = expLv;
    if (incU) uOpt.exp = expCell;

    var dCur = incH || incU ? score(model, h0, u0, h0, u0) : score(model, zeroH, zeroU, zeroH, zeroU);
    var dOpt = score(model, hOn ? hOpt : zeroH, uOn ? uOpt : zeroU, h0, u0);
    var eff = dCur > 0 ? (dOpt / dCur - 1) * 100 : 0;
    var expGain = expGainPct(inp);
    return {
      hyper: hOpt, union: uOpt, effPct: eff, expGainPct: expGain,
      hyperBudget: hyperBudget, hyperUsed: sumHyperCost(hOpt), unionBudget: unionBudget, unionUsed: sumUnionCells(uOpt),
      overBudget: over, totalP: totalP, curHyperCost: curHyperCost
    };
  }
  function clampInt(v, lo, hi) { v = Math.floor(Number(v) || 0); return Math.max(lo, Math.min(hi, v)); }
  function cloneZero(o) { var r = {}; Object.keys(o).forEach(function (k) { r[k] = 0; }); return r; }
  function sumHyperCost(h) { var s = 0; Object.keys(h).forEach(function (k) { if (k === 'arc' || k === 'exp') return; s += HYPER_PQ[clampInt(h[k], 0, 15)]; }); return s; }
  function sumUnionCells(u) { return (u.main || 0) + (u.sub || 0) + (u.sub2 || 0) + (u.criRate || 0) + (u.criDmg || 0) + (u.ignore || 0) + (u.normal || 0) + (u.atk || 0) + (u.buff || 0); }

  /* 경험치% 증가량 (입력 즉시) */
  function expGainPct(inp) {
    var ef = T_EXP;
    var ex = clampInt((inp.hyper || {}).exp, 0, 15);
    var yexp = Math.max(0, Math.floor(Number((inp.union || {}).exp) || 0));
    var tl = clampInt(inp.expLv, 0, 15), tc = clampInt(inp.expCell, 0, 40);
    var gain = ef[tl] + 0.25 * tc - (0.25 * yexp + ef[ex]);
    return Math.round(gain * 100) / 100;
  }

  /* 유니온 스탯별 상한(칸) */
  function unionCaps(hasUnion) {
    return hasUnion
      ? { main: 15, sub: 15, sub2: 15, atk: 15, criRate: 40, criDmg: 40, ignore: 40, normal: 40, buff: 40 }
      : { main: 15, sub: 15, sub2: 15, atk: 15, criRate: 0, criDmg: 0, ignore: 0, normal: 0, buff: 0 };
  }

  /* 하이퍼 DP: 그룹 (main,sub[,sub2]), (criRate,criDmg), (dmg,normal), atk → 비용별 최적 로그점수 */
  function solveHyper(model, h0, hStart, u, u0, budget, expLv, uForScore) {
    var ci = model.ci;
    var base = { main: 0, sub: 0, sub2: 0, force: 0, criRate: 0, criDmg: 0, ignore: 0, dmg: 0, normal: 0, atk: 0, exp: 0 };
    function val(lv) { return score(model, lv, u, h0, u0); }
    var s0 = val(base) || 1e-30;
    /* 각 그룹의 (비용 → [로그이득, ...]) */
    var levels = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];
    var groups = [];
    /* 그룹1: 주·부(+보조) 스탯 */
    var g1 = {};
    (function () {
      if (ci.sub2) {
        for (var a = 0; a < 16; a++) for (var b = 0; b < 16; b++) for (var c = 0; c < 16; c++) {
          var cost = HYPER_PQ[a] + HYPER_PQ[b] + HYPER_PQ[c]; if (cost > budget) continue;
          var lv = Object.assign({}, base, { main: a, sub: b, sub2: c });
          var v = Math.log(val(lv) / s0);
          if (!g1[cost] || v > g1[cost][0] + 1e-12) g1[cost] = [v, a, b, c];
        }
      } else if (model.mainName === 'HP') {
        for (var a2 = 0; a2 < 16; a2++) {
          var lv2 = Object.assign({}, base, { main: a2 });
          g1[HYPER_PQ[a2]] = [Math.log(val(lv2) / s0), a2, 0, 0];
        }
      } else {
        for (var a3 = 0; a3 < 16; a3++) for (var b3 = 0; b3 < 16; b3++) {
          var cost3 = HYPER_PQ[a3] + HYPER_PQ[b3]; if (cost3 > budget) continue;
          var lv3 = Object.assign({}, base, { main: a3, sub: b3 });
          var v3 = Math.log(val(lv3) / s0);
          if (!g1[cost3] || v3 > g1[cost3][0] + 1e-12) g1[cost3] = [v3, a3, b3, 0];
        }
      }
      /* force(포스류) */
    })();
    groups.push({ kind: 'stat', tab: g1 });
    /* 그룹2: 크확·크뎀 */
    var g2 = {};
    for (var a4 = 0; a4 < 16; a4++) for (var b4 = 0; b4 < 16; b4++) {
      var cost4 = HYPER_PQ[a4] + HYPER_PQ[b4]; if (cost4 > budget) continue;
      var lv4 = Object.assign({}, base, { criRate: a4, criDmg: b4 });
      var v4 = Math.log(val(lv4) / s0);
      if (!g2[cost4] || v4 > g2[cost4][0] + 1e-12) g2[cost4] = [v4, a4, b4];
    }
    groups.push({ kind: 'crit', tab: g2 });
    /* 그룹3: 데미지·일몹 */
    var g3 = {};
    for (var a5 = 0; a5 < 16; a5++) for (var b5 = 0; b5 < 16; b5++) {
      var cost5 = HYPER_PQ[a5] + HYPER_PQ[b5]; if (cost5 > budget) continue;
      var lv5 = Object.assign({}, base, { dmg: a5, normal: b5 });
      var v5 = Math.log(val(lv5) / s0);
      if (!g3[cost5] || v5 > g3[cost5][0] + 1e-12) g3[cost5] = [v5, a5, b5];
    }
    groups.push({ kind: 'dmg', tab: g3 });
    /* 그룹4: 공마 */
    var g4 = {};
    for (var a6 = 0; a6 < 16; a6++) {
      var lv6 = Object.assign({}, base, { atk: a6 });
      g4[HYPER_PQ[a6]] = [Math.log(val(lv6) / s0), a6];
    }
    groups.push({ kind: 'atk', tab: g4 });
    var res = combine(groups, budget);
    var out = Object.assign({}, base, { exp: expLv });
    out.main = res.stat[1]; out.sub = res.stat[2]; out.sub2 = res.stat[3] || 0;
    out.criRate = res.crit[1]; out.criDmg = res.crit[2];
    out.dmg = res.dmg[1]; out.normal = res.dmg[2];
    out.atk = res.atk[1];
    /* 남는 포인트 → 방무 더미 */
    var used = HYPER_PQ[out.main] + HYPER_PQ[out.sub] + HYPER_PQ[out.sub2] + HYPER_PQ[out.criRate] + HYPER_PQ[out.criDmg] + HYPER_PQ[out.dmg] + HYPER_PQ[out.normal] + HYPER_PQ[out.atk];
    var leftPt = budget - used;
    var ign = 0;
    while (ign < 15 && HYPER_PQ[ign + 1] <= leftPt) ign++;
    out.ignore = ign;
    if (ci.force) out.force = 0;
    return out;
  }

  /* 조합: 그룹별 비용표 → 총비용별 최적 (동률이면 더 많이 쓴 쪽) */
  function combine(groups, budget) {
    var n = groups.length;
    var dp = []; var par = [];
    dp[0] = new Float64Array(budget + 1).fill(-1e30); dp[0][0] = 0;
    par[0] = new Int32Array(budget + 1).fill(-1);
    for (var gi = 1; gi <= n; gi++) {
      dp[gi] = new Float64Array(budget + 1).fill(-1e30);
      par[gi] = new Int32Array(budget + 1).fill(-1);
      var tab = groups[gi - 1].tab;
      var costs = Object.keys(tab).map(Number).sort(function (x, y) { return x - y; });
      for (var c0 = 0; c0 <= budget; c0++) {
        var v0 = dp[gi - 1][c0]; if (v0 <= -1e29) continue;
        for (var ci2 = 0; ci2 < costs.length; ci2++) {
          var c1 = costs[ci2]; var c = c0 + c1; if (c > budget) break;
          var v = v0 + tab[c1][0];
          if (v > dp[gi][c] + 1e-12) { dp[gi][c] = v; par[gi][c] = c1; }
        }
      }
    }
    var bestC = -1, bestV = -1e30;
    for (var cc = 0; cc <= budget; cc++) {
      var vv = dp[n][cc];
      if (vv > bestV + 1e-12 || (Math.abs(vv - bestV) <= 1e-12 && cc > bestC)) { bestV = vv; bestC = cc; }
    }
    var out = {};
    var c = bestC;
    for (var g = n; g >= 1; g--) {
      var c1b = par[g][c]; var gname = groups[g - 1].kind;
      out[gname] = groups[g - 1].tab[c1b];
      c -= c1b;
    }
    return out;
  }

  /* 유니온 DP */
  function solveUnion(model, h, hOpt, u0, uStart, budget, expCell, hasUnion) {
    var ci = model.ci;
    var caps = unionCaps(hasUnion);
    var base = { main: 0, sub: 0, sub2: 0, criRate: 0, criDmg: 0, ignore: 0, normal: 0, atk: 0, exp: 0, buff: 0 };
    function val(u) { return score(model, hOpt, u, h, u0); }
    var uBase = Object.assign({}, base, { exp: expCell });
    var s0 = val(uBase) || 1e-30;
    /* v263 — 보스 유니온과 같은 공통 규칙: 부스탯(sub·sub2)은 입력값 고정 · 남는 칸은 벞지로 · 동률이면 적게 쓰는 쪽 */
    var fixSub = Math.max(0, Math.min(caps.sub, Math.round(Number(u0.sub) || 0)));
    var fixSub2 = ci.sub2 ? Math.max(0, Math.min(caps.sub2, Math.round(Number(u0.sub2) || 0))) : 0;
    var mind = Math.max(0, budget - fixSub - fixSub2);
    var uFix = Object.assign({}, uBase, { sub: fixSub, sub2: fixSub2 });
    var groups = [];
    /* 그룹1: 주스탯 */
    var g1 = {};
    for (var a2 = 0; a2 <= caps.main; a2++) {
      if (a2 > mind) break;
      g1[a2] = [Math.log(val(Object.assign({}, uFix, { main: a2 })) / s0), a2];
    }
    groups.push({ kind: 'stat', tab: g1 });
    /* 그룹2: 크확·크뎀 */
    var g2 = {};
    for (var a3 = 0; a3 <= caps.criRate; a3++) for (var b3 = 0; b3 <= caps.criDmg; b3++) {
      var cost3 = a3 + b3; if (cost3 > mind) continue;
      var v3 = Math.log(val(Object.assign({}, uFix, { criRate: a3, criDmg: b3 })) / s0);
      if (!g2[cost3] || v3 > g2[cost3][0] + 1e-12) g2[cost3] = [v3, a3, b3];
    }
    groups.push({ kind: 'crit', tab: g2 });
    /* 그룹3: 일몹 */
    var g3 = {};
    for (var n3 = 0; n3 <= caps.normal; n3++) {
      if (n3 > mind) break;
      g3[n3] = [Math.log(val(Object.assign({}, uFix, { normal: n3 })) / s0), n3];
    }
    groups.push({ kind: 'norm', tab: g3 });
    /* 그룹4: 공마 */
    var g4 = {};
    for (var k4 = 0; k4 <= caps.atk; k4++) {
      if (k4 > mind) break;
      g4[k4] = [Math.log(val(Object.assign({}, uFix, { atk: k4 })) / s0), k4];
    }
    groups.push({ kind: 'atk', tab: g4 });
    var res = combine2(groups, mind);
    var out = Object.assign({}, base, { exp: expCell });
    out.main = res.stat[1]; out.sub = fixSub; out.sub2 = fixSub2;
    out.criRate = res.crit[1]; out.criDmg = res.crit[2];
    out.normal = res.norm[1]; out.atk = res.atk[1];
    var used = out.main + out.sub + out.sub2 + out.criRate + out.criDmg + out.normal + out.atk;
    var left = Math.max(0, budget - used);
    out.buff = Math.min(caps.buff || 0, left); left -= out.buff;
    out.ignore = Math.min(caps.ignore, left); left -= out.ignore;
    /* 남는 칸: 상한 여유가 있으면 부스탯으로 마저 채움 */
    var addSub = Math.min(Math.max(0, caps.sub - fixSub), left); out.sub += addSub; left -= addSub;
    var addSub2 = Math.min(Math.max(0, (caps.sub2 || 0) - fixSub2), left); out.sub2 += addSub2; left -= addSub2;
    out.total = sumUnionCells(out) + out.exp;
    return out;
  }
  function combine2(groups, budget) {
    var n = groups.length;
    var dp = []; var par = [];
    dp[0] = new Float64Array(budget + 1).fill(-1e30); dp[0][0] = 0;
    par[0] = new Int32Array(budget + 1).fill(-1);
    for (var gi = 1; gi <= n; gi++) {
      dp[gi] = new Float64Array(budget + 1).fill(-1e30);
      par[gi] = new Int32Array(budget + 1).fill(-1);
      var tab = groups[gi - 1].tab;
      var costs = Object.keys(tab).map(Number).sort(function (x, y) { return x - y; });
      for (var c0 = 0; c0 <= budget; c0++) {
        var v0 = dp[gi - 1][c0]; if (v0 <= -1e29) continue;
        for (var ci2 = 0; ci2 < costs.length; ci2++) {
          var c1 = costs[ci2]; var c = c0 + c1; if (c > budget) break;
          var v = v0 + tab[c1][0];
          if (v > dp[gi][c] + 1e-12) { dp[gi][c] = v; par[gi][c] = c1; }
        }
      }
    }
    var bestC = -1, bestV = -1e30;
    for (var cc = 0; cc <= budget; cc++) {
      var vv = dp[n][cc];
      /* v263 — 값이 같으면 적게 쓰는 쪽 */
      if (vv > bestV + 1e-12 || (Math.abs(vv - bestV) <= 1e-12 && cc < bestC)) { bestV = vv; bestC = cc; }
    }
    var out = {}; var c = bestC;
    for (var g = n; g >= 1; g--) {
      var c1b = par[g][c]; var gname = groups[g - 1].kind;
      out[gname] = groups[g - 1].tab[c1b];
      c -= c1b;
    }
    return out;
  }

  /* RECON 깡스탯 카드 + 스펙 페이로드 → 모델(기준값) 만들기 */
  function buildModel(o) {
    /* o: { card, payload, pick, d, spec, inp } */
    var d = o.d || {}, payload = o.payload || {}, pick = o.pick || {};
    var card = o.card; if (!card) return null;
    var ci = classInfo(d.job || o.job || '');
    var pct = card.pct || {};
    var recon = payload.recon || {};
    var main = ci.main, sub = ci.sub;
    var pctM = pct[main] != null ? pct[main] : (pct.STR || 0);
    var pctS = pct[sub] != null ? pct[sub] : 0;
    var pct2 = ci.sub2 ? (pct[ci.sub2] || 0) : 0;
    var atkPct = card.atkPct != null ? card.atkPct : 0;
    var totals = card.totals || {};
    /* 카드의 하이퍼·유니온 기여분을 빼서 기준을 만든다 */
    var hp = Number(pick.hp) || 1;
    var hrows = ((recon.hyper || {}).p || {})[String(hp)] || [];
    var hCard = hyperMap(hrows.map(function (r) { return { stat_type: r.t, stat_level: r.l }; }), ci);
    /* 유니온 카드 점령 */
    var ur = pick.ur || 1;
    var upres = ((recon.union || {}).state_presets || []);
    var ulist = upres[ur - 1] || upres[upres.length - 1] || [];
    var uCard = unionCellsFromState(ulist, ci);
    var isGen = isGeneral(d.world);
    /* 카드 하이퍼 기여: 주·부 스탯은 exempt(합산 후 가산), 공마 예외 가산, 뎀·크뎀·방무·일몹·보공은 합산 */
    var main0 = (totals[main] || 0);
    if (main !== 'HP') main0 -= hyperEff('main', hCard.main);
    main0 -= uCard.main * U_MAIN * (1 + pctM / 100);
    var sub0 = (totals[sub] || 0);
    if (sub !== 'HP') sub0 -= hyperEff('sub', hCard.sub);
    sub0 -= uCard.sub * U_MAIN * (1 + pctS / 100);
    var sub20 = ci.sub2 ? (totals[ci.sub2] || 0) - hyperEff('sub2', hCard.sub2) - uCard.sub2 * U_MAIN * (1 + pct2 / 100) : 0;
    var atk0 = (card.atk || 0) - hyperEff('atk', hCard.atk) - uCard.atk * U_ATK * (1 + atkPct / 100);
    var dmg0 = (card.dmg || 0) - hyperEff('dmg', hCard.dmg);
    var cd0 = (card.cd || 0) - hyperEff('criDmg', hCard.criDmg) - uCard.criDmg * U_CD;
    return {
      ci: ci, cls: ci.key, mainName: main, subName: sub,
      main0: main0, sub0: sub0, sub20: sub20, atk0: atk0, dmg0: dmg0, cd0: cd0,
      pctM: pctM, pctS: pctS, atkPct: atkPct,
      critInput: 100, normal0: 0, addDmg: 0, addStat: 0, addAtk: 0, addCriDmg: 0,
      card: card
    };
  }

  function syncModel(model, inp) {
    model.critInput = Number(inp.crit) || 0;
    model.normal0 = Number(inp.normalDmg) || 0;
    model.addDmg = Number(inp.addDmg) || 0;
    model.addStat = Number(inp.addStat) || 0;
    model.addAtk = Number(inp.addAtk) || 0;
    model.addCriDmg = Number(inp.addCriDmg) || 0;
    return model;
  }
  /* 캐릭터 데이터 + optData(C5_SPEC.optData()) → { inp, model } */
  function prep(d, od) {
    od = od || {};
    var card = od.reconCard ? Object.assign({}, od.reconCard) : null;
    var inp = defaults(d, od, card);
    var model = null;
    if (card) {
      model = buildModel({ card: card, payload: od.payload, pick: od.pick, d: d });
      if (model) syncModel(model, inp);
    }
    return { inp: inp, model: model };
  }

  DK.HUNT_OPT = {
    CLASS: CLASS, HYPER_PQ: HYPER_PQ, T_CRI: T_CRI, T_NORM: T_NORM, T_EXP: T_EXP,
    hyperPointsAt: hyperPointsAt, hyperCost: hyperCost, hyperEff: hyperEff,
    classInfo: classInfo, hyperRows: hyperRows, unionRows: unionRows,
    parseUnionState: parseUnionState, unionCellsFromState: unionCellsFromState,
    hyperMap: hyperMap, defaults: defaults, score: score, optimize: optimize,
    expGainPct: expGainPct, unionCaps: unionCaps, buildModel: buildModel, syncModel: syncModel, prep: prep,
    presetInfo: function (d, od) {
      var hp = null, lk = null, LO = DK.LINK_OPT || null;
      try { hp = LO ? LO.pickHyper(d, od, 'hunt') : null; } catch (e1) {}
      try { lk = LO ? LO.pickLink(d, od, 'hunt') : null; } catch (e2) {}
      return { hyperNo: hp ? hp.no : 0, hyperAuto: !!(hp && hp.auto), linkNo: lk ? lk.no : 0, linkAuto: !!(lk && lk.auto), empty: !!(lk && lk.empty) };
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);

/*! v258 — DK.BOSS_OPT: 보스 세팅 최적화 엔진 (하이퍼·유니온·보약·링크 / 헥사스탯 / 챔피언의 가호 / 무기·보조무기)
 *  maplescouter /ko/optimizer 규칙(하이퍼 누적비용·효과표, 유니온 칸, 보약 SP, 헥사스탯 제약, 방어율 자동)을 옮기고
 *  피해 지수는 RECON 깡스탯 카드 기반 자체 모델(dealIndex)로 계산해요 — 사이트 서버식은 비공개라 근사예요. */
(function (global) {
  'use strict';
  var DK = global.DK;
  if (!DK || DK.BOSS_OPT) return;

  var PQ = [0, 1, 3, 7, 15, 25, 40, 60, 85, 115, 150, 200, 265, 345, 440, 550];
  var T_CRI = [0, 1, 2, 3, 4, 5, 7, 9, 11, 13, 15, 17, 19, 21, 23, 25];
  var T_BOSS = [0, 3, 6, 9, 12, 15, 19, 23, 27, 31, 35, 39, 43, 47, 51, 55];
  var T_ARC = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 60, 70, 80, 90, 100];
  var T_STAT = [], T_ATK = [];
  for (var i = 0; i <= 15; i++) { T_STAT[i] = 30 * i; T_ATK[i] = 3 * i; }

  /* 겨울 보약(아르크스 특제 드링크) 옵션 */
  var POT = {
    order: ['all', 'criRate', 'ignore', 'boss', 'atk', 'buff'],
    label: { all: '올스탯', criRate: '크확', ignore: '방무', boss: '보공', atk: '공마', buff: '벞지' },
    val: {
      all: [0, 10, 20, 30, 40, 60, 80],
      criRate: [0, 5, 10, 15, 20, 25, 30],
      ignore: [0, 5, 10, 15, 20, 30, 40],
      boss: [0, 5, 10, 15, 20, 30, 40],
      atk: [0, 5, 10, 15, 20, 30, 40],
      buff: [0, 5, 10, 15, 20, 25, 30]
    },
    sp: [0, 1, 4, 11, 25, 45, 70]
  };
  /* v267 — 챔피언의 가호: 넥슨 공식 가이드(Articles/409) 코인 비용표·수치표 그대로.
     · 5종(전투) 레벨 0~5 · 레벨별 누적 코인 비용: Lv.0 0 / Lv.1 50 / Lv.2 125 / Lv.3 200 / Lv.4 300 / Lv.5 500 (5종 풀강 = 2,500)
     · 레벨당 수치: 올스탯 +10·최대 HP +500 / 공마 +5 / 보공 +2% / 방무 +2% / 크뎀 +0.50%
       → Lv.5: 올스탯 +50·HP +2,500 / 공마 +25 / 보공 +10% / 방무 +10% / 크뎀 +2.50% */
  var CHAMP = [
    ['all', '올스탯/HP', 10],
    ['atk', '공마', 5],
    ['boss', '보공', 2],
    ['cd', '크뎀', 0.5],
    ['ignore', '방무', 2]
  ];
  var CHAMP_CAP = 5;
  var CHAMP_COST = [0, 50, 125, 200, 300, 500];
  function champCost(lv) { lv = Math.max(0, Math.min(CHAMP_CAP, Math.round(Number(lv) || 0))); return CHAMP_COST[lv]; }

  var DEF_OPTS = [50, 100, 150, 200, 250, 300, 380];
  var HEXA_KINDS = ['boss', 'atk', 'stat', 'cd', 'ignore', 'dmg'];

  function clamp(v, a, b) { v = Number(v); if (!isFinite(v)) v = a; return Math.max(a, Math.min(b, v)); }
  function fint(v, a, b) { return Math.round(clamp(v, a, b)); }

  function hyperPointsAt(level) {
    var L = Math.floor(Number(level) || 0);
    if (L < 140) return 0;
    var e = Math.min(L, 300), rem = e % 10;
    var n = (e - rem) / 10 - 14;
    return n * (n + 5) * 5 + (n + 3) + rem * (n + 3);
  }

  function hyperRows(ci) {
    var rows = [['main', ci.main], ['sub', ci.sub]];
    if (ci.sub2) rows.push(['sub2', ci.sub2]);
    if (ci.force) rows.push(['force', '포스']);
    rows.push(['criRate', '크확'], ['criDmg', '크뎀'], ['ignore', '방무'], ['dmg', '데미지'], ['boss', '보공'], ['atk', '공마']);
    return rows;
  }
  function unionRows(ci) {
    var rows = [['main', ci.main], ['sub', ci.sub]];
    if (ci.sub2) rows.push(['sub2', ci.sub2]);
    rows.push(['criRate', '크확'], ['criDmg', '크뎀'], ['ignore', '방무'], ['boss', '보공'], ['atk', '공마'], ['buff', '벞지']);
    return rows;
  }
  function hEff(key, lv) {
    lv = fint(lv, 0, 15);
    switch (key) {
      case 'main': case 'sub': case 'sub2': return T_STAT[lv];
      case 'force': return 10 * lv;
      case 'atk': return T_ATK[lv];
      case 'criRate': return T_CRI[lv];
      case 'criDmg': return lv;
      case 'ignore': return 3 * lv;
      case 'dmg': return 3 * lv;
      case 'boss': return T_BOSS[lv];
      case 'arc': return T_ARC[lv];
    }
    return 0;
  }
  var U_MAIN = 5, U_ATK = 1, U_CRI = 1, U_CD = 0.5, U_IGN = 1, U_BOSS = 1, U_BUFF = 1;

  function hyperMap(rows, ci) {
    var o = { main: 0, sub: 0, sub2: 0, force: 0, criRate: 0, criDmg: 0, ignore: 0, dmg: 0, boss: 0, atk: 0, arc: 0 };
    (rows || []).forEach(function (r) {
      var t = String(r.stat_type || r.t || ''), lv = Number(r.stat_level != null ? r.stat_level : r.l) || 0;
      if (t === 'STR' || t === 'DEX' || t === 'INT' || t === 'LUK') {
        if (t === ci.main) o.main = lv; else if (t === ci.sub) o.sub = lv; else if (ci.sub2 && t === ci.sub2) o.sub2 = lv;
      } else if (t === 'HP') { if (ci.main === 'HP') o.main = lv; }
      else if (t === 'DF/TF') o.force = lv;
      else if (t === '크리티컬 확률') o.criRate = lv;
      else if (t === '크리티컬 데미지') o.criDmg = lv;
      else if (t === '방어율 무시') o.ignore = lv;
      else if (t === '데미지') o.dmg = lv;
      else if (t === '보스 몬스터 공격 시 데미지 증가') o.boss = lv;
      else if (t === '공격력/마력') o.atk = lv;
      else if (t === '아케인포스') o.arc = lv;
    });
    return o;
  }
  function unionCells(list, ci) {
    var st = {};
    var o = { main: 0, sub: 0, sub2: 0, criRate: 0, criDmg: 0, ignore: 0, boss: 0, atk: 0, buff: 0, total: 0 };
    (list || []).forEach(function (line) {
      var s = String(line || ''), m;
      if ((m = /^(STR|DEX|INT|LUK)\s*([\d.]+)\s*증가/.exec(s)) && !/크리|보스|방어|일반/.test(s)) st[m[1]] = (st[m[1]] || 0) + Math.round((Number(m[2]) || 0) / U_MAIN);
      else if (/공격력\s*[\d.]+\s*증가/.test(s) && !/%/.test(s)) o.atk += Math.round(Number(/공격력\s*([\d.]+)/.exec(s)[1]) || 0);
      else if (/크리티컬 데미지\s*([\d.]+)%\s*증가/.test(s)) o.criDmg += Math.round(Number(/크리티컬 데미지\s*([\d.]+)%/.exec(s)[1]) * 2);
      else if (/크리티컬 확률\s*([\d.]+)%\s*증가/.test(s)) o.criRate += Math.round(Number(/크리티컬 확률\s*([\d.]+)%/.exec(s)[1]));
      else if (/방어율 무시\s*([\d.]+)%\s*증가/.test(s)) o.ignore += Math.round(Number(/방어율 무시\s*([\d.]+)%/.exec(s)[1]));
      else if (/보스 몬스터 공격 시 데미지\s*([\d.]+)%\s*증가/.test(s)) o.boss += Math.round(Number(/보스 몬스터 공격 시 데미지\s*([\d.]+)%/.exec(s)[1]));
      else if (/버프 지속시간\s*([\d.]+)%\s*증가/.test(s)) o.buff += Math.round(Number(/버프 지속시간\s*([\d.]+)%/.exec(s)[1]));
    });
    o.main = st[ci.main] || 0; o.sub = st[ci.sub] || 0; o.sub2 = ci.sub2 ? (st[ci.sub2] || 0) : 0;
    o.total = o.main + o.sub + o.sub2 + o.criRate + o.criDmg + o.ignore + o.boss + o.atk + o.buff;
    return o;
  }
  function potionLevels(effect) {
    var e = String(effect || ''), out = { all: 0, criRate: 0, ignore: 0, boss: 0, atk: 0, buff: 0 }, m;
    function lvOf(key, v) { var arr = POT.val[key], b = 0; for (var i2 = 0; i2 < arr.length; i2++) if (arr[i2] <= v + 1e-9) b = i2; return b; }
    if ((m = /보스 몬스터 공격 시 데미지\s*([\d.]+)%/.exec(e))) out.boss = lvOf('boss', Number(m[1]));
    if ((m = /방어율 무시\s*([\d.]+)%/.exec(e))) out.ignore = lvOf('ignore', Number(m[1]));
    /* v268 — 실제 인게임 표기 «공격력/마력 5 증가» · «공격력/마력 +5» · «공격력 5» · «공격력과 마력 5» 전부 인식 (예전 /공격력...%/ 는 «공격력/마력 5» 를 못 잰음) */
    if ((m = /(?:공격력\s*[/·,]\s*마력|마력\s*[/·,]\s*공격력|공격력과\s*마력|공격력)\s*\+?\s*([\d.]+)/.exec(e))) out.atk = lvOf('atk', Number(m[1]));
    if ((m = /올스탯\s*([\d.]+)/.exec(e))) out.all = lvOf('all', Number(m[1]));
    if ((m = /크리티컬 확률\s*([\d.]+)%/.exec(e))) out.criRate = lvOf('criRate', Number(m[1]));
    if ((m = /버프\s*지속\s*시간\s*([\d.]+)%|버프 지속시간\s*([\d.]+)%/.exec(e))) out.buff = lvOf('buff', Number(m[1] || m[2]));
    return out;
  }

  /* ── 모델(기준 카드) ─────────────────────────────────────── */
  /* card = RECON 깡스탯 카드 — 현재 하이퍼·유니온·링크·가호·장비가 모두 반영돼 있다.
   * 기준 하이퍼·유니온 = 카드가 쓴 프리셋(pick.hp / pick.ur) → 카드와 정확히 상쇄된다.
   * 다른 배분 X 의 피해는 「X − 기준」 델타로 계산해요. (보약은 카드에 없으므로 통째로 더함) */
  function buildModel(o) {
    var card = o.card; if (!card) return null;
    var d = o.d || {}, payload = o.payload || {}, pick = o.pick || {};
    var ci = DK.HUNT_OPT.classInfo(d.job || '');
    var pct = card.pct || {};
    var totals = card.totals || {};
    var recon = payload.recon || {};
    var hp = Number(pick.hp) || 1, ur = Number(pick.ur) || 1;
    var hpres = ((recon.hyper || {}).p || {})[String(hp)] || [];
    var hBase = hyperMap(hpres, ci);
    var upres = ((recon.union || {}).state_presets || []);
    var uBase = unionCells(upres[ur - 1] || upres[upres.length - 1] || [], ci);
    var champ = { on: !!(recon.champion && recon.champion.on), all: 0, atk: 0, boss: 0, cd: 0, ignore: 0 };
    if (champ.on) {
      ((recon.champion || {}).stats || []).forEach(function (s) {
        var t = String(s || ''), mm;
        if ((mm = /올스탯\s*(\d+)/.exec(t))) champ.all += Number(mm[1]);
        if ((mm = /공격력\/마력\s*(\d+)/.exec(t))) champ.atk += Number(mm[1]);
        if ((mm = /보스 몬스터 공격 시 데미지\s*([\d.]+)%/.exec(t))) champ.boss += Number(mm[1]);
        if ((mm = /크리티컬 데미지\s*([\d.]+)%/.exec(t))) champ.cd += Number(mm[1]);
        if ((mm = /방어율 무시\s*([\d.]+)%/.exec(t))) champ.ignore += Number(mm[1]);
      });
    }
    return { ci: ci, cls: ci.key, card: card, pctM: (pct[ci.main] != null ? pct[ci.main] : (pct.STR || 0)), pctS: pct[ci.sub] != null ? pct[ci.sub] : 0,
      pct2: ci.sub2 ? (pct[ci.sub2] || 0) : 0, atkPct: card.atkPct != null ? card.atkPct : 0,
      hBase: hBase, uBase: uBase, champ: champ, totals: totals };
  }

  /* 부품(하이퍼·유니온·보약·링크·가호·헥사) → mods(원시 기여) */
  function modsOf(parts) {
    var m = { mainEx: 0, subEx: 0, sub2Ex: 0, atkEx: 0, mainRaw: 0, subRaw: 0, sub2Raw: 0, atkRaw: 0, dmg: 0, boss: 0, cd: 0, critRate: 0, ignore: 0, ignoreList: [], ignorePot: 0, fd: 0, buff: 0 };
    var h = parts.hyper || {};
    /* 하이퍼 주·부스탯·공마는 RECON exempt(스탯% 미적용) */
    m.mainEx += hEff('main', h.main); m.subEx += hEff('sub', h.sub); m.sub2Ex += hEff('sub2', h.sub2);
    m.atkEx += hEff('atk', h.atk); m.dmg += hEff('dmg', h.dmg); m.boss += hEff('boss', h.boss);
    m.cd += hEff('criDmg', h.criDmg); m.critRate += hEff('criRate', h.criRate);
    if (hEff('ignore', h.ignore)) { m.ignore += hEff('ignore', h.ignore); m.ignoreList.push(hEff('ignore', h.ignore)); }
    var u = parts.union || {};
    m.mainRaw += (u.main || 0) * U_MAIN; m.subRaw += (u.sub || 0) * U_MAIN; m.sub2Raw += (u.sub2 || 0) * U_MAIN;
    m.atkRaw += (u.atk || 0) * U_ATK; m.critRate += (u.criRate || 0) * U_CRI; m.cd += (u.criDmg || 0) * U_CD;
    if ((u.ignore || 0)) { m.ignore += u.ignore * U_IGN; m.ignoreList.push(u.ignore * U_IGN); }
    m.boss += (u.boss || 0) * U_BOSS; m.buff += (u.buff || 0) * U_BUFF;
    var p = parts.potion || {};
    if (p.all) m.mainRaw += POT.val.all[p.all];
    if (p.criRate) m.critRate += POT.val.criRate[p.criRate];
    if (p.ignore) { m.ignore += POT.val.ignore[p.ignore]; m.ignorePot += POT.val.ignore[p.ignore]; }
    if (p.boss) m.boss += POT.val.boss[p.boss];
    if (p.atk) m.atkRaw += POT.val.atk[p.atk];
    if (p.buff) m.buff += POT.val.buff[p.buff];
    (parts.links || []).forEach(function (L) {
      if (/^(하이브리드 로직|데몬스 퓨리|판단|와일드 레이지)$/.test(String(L.name || ''))) return;
      var e = String(L.effect || ''), mm;
      if ((mm = /보스 몬스터[^.\n]*?([\d.]+)%\s*증가/.exec(e))) m.boss += Number(mm[1]);
      if ((mm = /크리티컬 데미지\s*([\d.]+)%/.exec(e))) m.cd += Number(mm[1]);
      if ((mm = /방어율 무시\s*([\d.]+)%/.exec(e))) { m.ignore += Number(mm[1]); m.ignoreList.push(Number(mm[1])); }
      if ((mm = /크리티컬 확률\s*([\d.]+)%/.exec(e))) m.critRate += Number(mm[1]);
      if ((mm = /공격력\s*([\d.]+)\s*증가/.exec(e)) && !/%/.test(mm[0])) m.atkRaw += Number(mm[1]);
      if ((mm = /최종 데미지\s*([\d.]+)%/.exec(e))) m.fd += Number(mm[1]);
      var dmgM = /(?:^|[^보스 ])데미지\s*([\d.]+)%\s*증가/.exec(e.replace(/보스 몬스터[^.]*?데미지\s*[\d.]+%\s*증가/, '').replace(/크리티컬 데미지\s*[\d.]+%/, '').replace(/최종 데미지\s*[\d.]+%/, ''));
      if (dmgM && !/몬스터|레벨/.test(e.slice(Math.max(0, dmgM.index - 12), dmgM.index + 4))) m.dmg += Number(dmgM[1]);
    });
    var ch = parts.champ || {};
    m.mainRaw += (ch.all || 0) + (parts.champAll || 0); m.atkRaw += ch.atk || 0; m.boss += ch.boss || 0; m.cd += ch.cd || 0;
    if (ch.ignore) { m.ignore += ch.ignore; m.ignoreList.push(ch.ignore); }
    return m;
  }
  function ignOf(pct) { return 1 - Math.max(0, 1 - Math.min(99.9, pct) / 100); } /* 합성 방무(= pct) */
  function prodRemain(pct) { return Math.max(0.0001, 1 - Math.min(99.9, Math.max(0, pct)) / 100); }

  /* 델타 피해 지수: card + (X − base) */
  function dealDelta(m, X, base, defPct) {
    var a = modsOf(X), b = modsOf(base);
    var d = {};
    ['mainEx', 'subEx', 'sub2Ex', 'atkEx', 'mainRaw', 'subRaw', 'sub2Raw', 'atkRaw', 'dmg', 'boss', 'cd', 'critRate', 'fd'].forEach(function (k) { d[k] = a[k] - b[k]; });
    var card = m.card, totals = card.totals || {};
    var D = (Number(defPct) || 300) / 100;
    var main = (totals[m.ci.main] || 0) + d.mainEx + d.mainRaw * (1 + m.pctM / 100);
    var sub = (totals[m.ci.sub] || 0) + d.subEx + d.subRaw * (1 + m.pctS / 100);
    var sub2 = m.ci.sub2 ? (totals[m.ci.sub2] || 0) + d.sub2Ex + d.sub2Raw * (1 + m.pct2 / 100) : 0;
    var statT;
    if (m.cls === '제논') statT = 4 * (main + sub + sub2);
    else if (m.ci.main === 'HP') statT = main + sub;
    else if (m.cls === '듀얼블레이드' || m.cls === '섀도어' || m.cls === '카데나') statT = 4 * main + sub + sub2;
    else statT = 4 * main + sub + sub2;
    var atk = (card.atk || 0) + d.atkEx + d.atkRaw * (1 + m.atkPct / 100);
    var bossT = 100 + (card.dmg || 0) + (card.boss || 0) + d.dmg + d.boss;
    var critRate = Math.max(0, Math.min(100, (m.critBase != null ? m.critBase : (card.crit || 0)) + d.critRate));
    var critT = 1 + (critRate / 100) * (0.35 + ((card.cd || 0) + d.cd) / 100);
    /* 방무: 카드 유효 방무 × (X 방무팩터) ÷ (기준 비-보약 방무팩터) × (X 보약 방무팩터) */
    var rem = prodRemain(card.ignore || 0);
    (b.ignoreList || []).forEach(function (x) { rem /= Math.max(0.0001, 1 - Math.min(99.9, x) / 100); });
    (a.ignoreList || []).forEach(function (x) { rem *= Math.max(0.0001, 1 - Math.min(99.9, x) / 100); });
    rem *= Math.max(0.0001, 1 - Math.min(99.9, a.ignorePot || 0) / 100);
    rem = Math.max(0, Math.min(1, rem));
    var ignEff = 1 - rem;
    var defT = Math.max(0.02, 1 - D * (1 - ignEff));
    var fdT = 1 + ((card.fd || 0) + d.fd) / 100;
    if (!(statT > 0) || !(atk > 0) || !(bossT > 0)) return 0;
    return statT * atk * bossT * critT * defT * fdT;
  }

  /* ── DP ─────────────────────────────────────────────────── */
  function combine(groups, budget) {
    var n = groups.length;
    var dp = [], par = [];
    dp[0] = new Float64Array(budget + 1).fill(-1e30); dp[0][0] = 0;
    par[0] = new Int32Array(budget + 1).fill(-1);
    for (var gi = 1; gi <= n; gi++) {
      dp[gi] = new Float64Array(budget + 1).fill(-1e30);
      par[gi] = new Int32Array(budget + 1).fill(-1);
      var tab = groups[gi - 1].tab;
      var costs = Object.keys(tab).map(Number).sort(function (x, y) { return x - y; });
      for (var c0 = 0; c0 <= budget; c0++) {
        var v0 = dp[gi - 1][c0]; if (v0 <= -1e29) continue;
        for (var k = 0; k < costs.length; k++) {
          var c1 = costs[k]; var c = c0 + c1; if (c > budget) break;
          var v = v0 + tab[c1][0];
          if (v > dp[gi][c] + 1e-12) { dp[gi][c] = v; par[gi][c] = c1; }
        }
      }
    }
    var bestC = 0, bestV = -1e30;
    for (var cc = 0; cc <= budget; cc++) {
      var vv = dp[n][cc];
      /* v263 — 값이 같으면 적게 쓰는 쪽(남는 칸은 벞지로) */
      if (vv > bestV + 1e-12 || (Math.abs(vv - bestV) <= 1e-12 && cc < bestC)) { bestV = vv; bestC = cc; }
    }
    var out = {}, c = bestC;
    for (var g = n; g >= 1; g--) {
      var c1b = par[g][c]; var gname = groups[g - 1].kind;
      out[gname] = groups[g - 1].tab[c1b];
      c -= c1b;
    }
    return out;
  }

  /* ── ① 하이퍼/유니온/보약 ───────────────────────────────── */
  function solveAll(m, inp) {
    var base = { hyper: m.hBase, union: m.uBase, potion: inp.basePotion || {}, links: inp.links || [], champ: inp.champOn === '미적용' ? {} : m.champ };
    var def = inp.defense;
    var incH = inp.includeHyper !== false, incU = inp.includeUnion !== false, incP = inp.includePotion !== false, incL = inp.includeLink !== false;
    function X(h, u, p, links) { return { hyper: h, union: u, potion: p, links: links, champ: base.champ }; }
    function F(h, u, p, links) { return dealDelta(m, X(h, u, p, links), base, def); }
    var h0 = incH ? inp.hyper : {}, u0 = incU ? inp.union : {}, p0 = incP ? inp.potion : {}, l0 = incL ? (inp.links || []) : [];
    var hOpt = h0, uOpt = u0, pOpt = p0;
    var budgetH = Math.max(0, hyperPointsAt(inp.level) - (PQ[fint(inp.arcTarget, 0, 15)] || 0) - Math.max(0, Number(inp.exclude) || 0));
    var budgetU = Math.max(0, Math.floor(Number(inp.unionCells) || 0));
    var hasU = budgetU > 0 || (m.uBase.total || 0) > 0;
    var capsU = hasU ? { main: 15, sub: 15, sub2: 15, atk: 15, criRate: 40, criDmg: 40, ignore: 40, boss: 40, buff: 40 }
                     : { main: 15, sub: 15, sub2: 15, atk: 15, criRate: 0, criDmg: 0, ignore: 0, boss: 0, buff: 0 };
    var lbP = {}; POT.order.forEach(function (k) { lbP[k] = fint(p0[k], 0, 6); });
    var existingSP = 0; POT.order.forEach(function (k) { existingSP += POT.sp[lbP[k]]; });
    var resetP = inp.potionReset === '초기화O';
    var pBudget = existingSP + Math.max(0, Number(inp.extraPotion) || 0);

    var zeroH = {}, zeroU = {};
    Object.keys(inp.hyper).forEach(function (k) { zeroH[k] = 0; });
    Object.keys(inp.union).forEach(function (k) { zeroU[k] = 0; });

    for (var it = 0; it < 3; it++) {
      if (incH) hOpt = optHyper(m, base, uOpt, pOpt, l0, budgetH, def, inp, inp.hyper);
      if (incU) uOpt = optUnion(m, base, hOpt, pOpt, l0, budgetU, def, inp, capsU);
      if (incP) pOpt = optPotion(m, base, hOpt, uOpt, l0, pBudget, def, inp, lbP, resetP);
    }
    if (!incH) hOpt = zeroH;
    if (!incU) uOpt = zeroU;
    /* v263 — 개선폭이 0.5% 미만이면 기존 배분 유지(maplescouter 도 같은 입력에서 기존 배분을 돌려줌 · 다꺼 하이퍼 +0.275% 같은 미세 재배치는 만들지 않음)
     *  유니온(벞지 여유 칸) 먼저, 그 다음 하이퍼 순으로 각 블록의 순수 기여를 재고 작으면 입력값으로 되돌림 */
    var KEEP_EPS = 0.005;
    if (incU) { var iBaseU = F(hOpt, u0, pOpt, l0); var gU = iBaseU > 0 ? F(hOpt, uOpt, pOpt, l0) / iBaseU - 1 : 0; if (!(gU >= KEEP_EPS)) uOpt = u0; }
    if (incH) { var iBaseH = F(h0, uOpt, pOpt, l0); var gH = iBaseH > 0 ? F(hOpt, uOpt, pOpt, l0) / iBaseH - 1 : 0; if (!(gH >= KEEP_EPS)) hOpt = h0; }
    var dCur = F(h0, u0, p0, l0), dOpt = F(hOpt, uOpt, pOpt, l0);
    var eff = dCur > 0 ? (dOpt / dCur - 1) * 100 : 0;
    return { hyper: hOpt, union: uOpt, potion: pOpt, effPct: eff, atkBudgetH: budgetH };
  }

  function optHyper(m, base, u, p, links, budget, def, inp, tpl) {
    var zero = {}; Object.keys(tpl).forEach(function (k) { zero[k] = 0; });
    function F(h) { return dealDelta(m, { hyper: h, union: u, potion: p, links: links, champ: base.champ }, base, def); }
    var s0 = F(zero) || 1e-30;
    function lg(h) { return Math.log(F(h) / s0); }
    var groups = [];
    var g1 = {};
    if (m.ci.sub2) {
      for (var a = 0; a < 16; a++) for (var b = 0; b < 16; b++) for (var c = 0; c < 16; c++) {
        var cost = PQ[a] + PQ[b] + PQ[c]; if (cost > budget) continue;
        var v = lg(Object.assign({}, zero, { main: a, sub: b, sub2: c }));
        if (!g1[cost] || v > g1[cost][0] + 1e-12) g1[cost] = [v, a, b, c];
      }
    } else {
      for (var a2 = 0; a2 < 16; a2++) for (var b2 = 0; b2 < 16; b2++) {
        var cost2 = PQ[a2] + PQ[b2]; if (cost2 > budget) continue;
        var v2 = lg(Object.assign({}, zero, { main: a2, sub: b2 }));
        if (!g1[cost2] || v2 > g1[cost2][0] + 1e-12) g1[cost2] = [v2, a2, b2, 0];
      }
    }
    groups.push({ kind: 'stat', tab: g1 });
    var g2 = {};
    for (var a3 = 0; a3 < 16; a3++) for (var b3 = 0; b3 < 16; b3++) {
      var cost3 = PQ[a3] + PQ[b3]; if (cost3 > budget) continue;
      var v3 = lg(Object.assign({}, zero, { criRate: a3, criDmg: b3 }));
      if (!g2[cost3] || v3 > g2[cost3][0] + 1e-12) g2[cost3] = [v3, a3, b3];
    }
    groups.push({ kind: 'crit', tab: g2 });
    var g3 = {};
    for (var a4 = 0; a4 < 16; a4++) for (var b4 = 0; b4 < 16; b4++) {
      var cost4 = PQ[a4] + PQ[b4]; if (cost4 > budget) continue;
      var v4 = lg(Object.assign({}, zero, { dmg: a4, boss: b4 }));
      if (!g3[cost4] || v4 > g3[cost4][0] + 1e-12) g3[cost4] = [v4, a4, b4];
    }
    groups.push({ kind: 'bossdmg', tab: g3 });
    var g4 = {};
    for (var a5 = 0; a5 < 16; a5++) g4[PQ[a5]] = [lg(Object.assign({}, zero, { atk: a5 })), a5];
    groups.push({ kind: 'atk', tab: g4 });
    var g5 = {};
    for (var a6 = 0; a6 < 16; a6++) g5[PQ[a6]] = [lg(Object.assign({}, zero, { ignore: a6 })), a6];
    groups.push({ kind: 'ign', tab: g5 });
    var res = combine(groups, budget);
    var out = Object.assign({}, zero);
    out.main = res.stat[1]; out.sub = res.stat[2]; out.sub2 = res.stat[3] || 0;
    out.criRate = res.crit[1]; out.criDmg = res.crit[2];
    out.dmg = res.bossdmg[1]; out.boss = res.bossdmg[2];
    out.atk = res.atk[1]; out.ignore = res.ign[1];
    return out;
  }

  function optUnion(m, base, h, p, links, budget, def, inp, caps) {
    var zero = {}; Object.keys(inp.union).forEach(function (k) { zero[k] = 0; });
    function F(u) { return dealDelta(m, { hyper: h, union: u, potion: p, links: links, champ: base.champ }, base, def); }
    var s0 = F(zero) || 1e-30;
    function lg(u) { return Math.log(F(u) / s0); }
    /* v263 — maplescouter 유니온 최적화와 정합(다꺼: 벞지 29→0·DEX 0→15·크확 0→14 로 갈리던 원인 수정):
     *  · 부스탯(sub·sub2)은 최적화 대상에서 빼고 입력값 그대로 고정 — 주스탯 15칸이 상한이어도 나머지를 부스탯으로 옮기지 않음
     *  · 벞지(buff)는 딜 계산 밖의 여유 칸 — 최적화 뒤 남는 칸은 벞지로 그대로 돌려주고, 크확 등이 부족할 때만 꺼내 씀
     *  · 값이 같으면 적게 쓰는 쪽을 골라(combine 동률 규칙) 0 이득인 칸을 억지로 채우지 않음 */
    var fixSub = Math.max(0, Math.min(caps.sub, Math.round(Number(inp.union.sub) || 0)));
    var fixSub2 = m.ci.sub2 ? Math.max(0, Math.min(caps.sub2, Math.round(Number(inp.union.sub2) || 0))) : 0;
    var mind = Math.max(0, budget - fixSub - fixSub2);
    var groups = [];
    var g1 = {};
    for (var a2 = 0; a2 <= caps.main; a2++) {
      if (a2 > mind) break;
      g1[a2] = [lg(Object.assign({}, zero, { sub: fixSub, sub2: fixSub2, main: a2 })), a2];
    }
    groups.push({ kind: 'stat', tab: g1 });
    var g2 = {};
    for (var a3 = 0; a3 <= caps.criRate; a3++) for (var b3 = 0; b3 <= caps.criDmg; b3++) {
      var cost3 = a3 + b3; if (cost3 > mind) continue;
      var v3 = lg(Object.assign({}, zero, { sub: fixSub, sub2: fixSub2, criRate: a3, criDmg: b3 }));
      if (!g2[cost3] || v3 > g2[cost3][0] + 1e-12) g2[cost3] = [v3, a3, b3];
    }
    groups.push({ kind: 'crit', tab: g2 });
    var g3 = {};
    for (var a4 = 0; a4 <= caps.ignore; a4++) { if (a4 > mind) break; g3[a4] = [lg(Object.assign({}, zero, { sub: fixSub, sub2: fixSub2, ignore: a4 })), a4]; }
    groups.push({ kind: 'ign', tab: g3 });
    var g4 = {};
    for (var a5 = 0; a5 <= caps.boss; a5++) { if (a5 > mind) break; g4[a5] = [lg(Object.assign({}, zero, { sub: fixSub, sub2: fixSub2, boss: a5 })), a5]; }
    groups.push({ kind: 'boss', tab: g4 });
    var g5 = {};
    for (var a6 = 0; a6 <= caps.atk; a6++) { if (a6 > mind) break; g5[a6] = [lg(Object.assign({}, zero, { sub: fixSub, sub2: fixSub2, atk: a6 })), a6]; }
    groups.push({ kind: 'atk', tab: g5 });
    var res = combine(groups, mind);
    var out = Object.assign({}, zero);
    out.main = res.stat[1]; out.sub = fixSub; out.sub2 = fixSub2;
    out.criRate = res.crit[1]; out.criDmg = res.crit[2];
    out.ignore = res.ign[1]; out.boss = res.boss[1]; out.atk = res.atk[1];
    var used = out.main + out.sub + out.sub2 + out.criRate + out.criDmg + out.ignore + out.boss + out.atk;
    /* 남는 칸: 벞지 → (상한 여유가 있으면) 부스탯 → 방무 순으로 채워 미사용 칸이 남지 않게 */
    var left = Math.max(0, budget - used);
    out.buff = Math.min(caps.buff || 0, left); left -= out.buff;
    var addSub = Math.min(Math.max(0, caps.sub - out.sub), left); out.sub += addSub; left -= addSub;
    var addSub2 = Math.min(Math.max(0, (caps.sub2 || 0) - out.sub2), left); out.sub2 += addSub2; left -= addSub2;
    var addIgn = Math.min(Math.max(0, caps.ignore - out.ignore), left); out.ignore += addIgn; left -= addIgn;
    out.total = used + out.buff + addSub + addSub2 + addIgn;
    return out;
  }

  function optPotion(m, base, h, u, links, budgetSP, def, inp, lb, resetP) {
    var keys = POT.order;
    var low = {}; keys.forEach(function (k) { low[k] = resetP ? 0 : lb[k]; });
    var baseP = {}; keys.forEach(function (k) { baseP[k] = low[k]; });
    function F(p) { return dealDelta(m, { hyper: h, union: u, potion: p, links: links, champ: base.champ }, base, def); }
    var s0 = F(baseP) || 1e-30;
    var groups = [];
    keys.forEach(function (k) {
      var tab = {};
      for (var lv = low[k]; lv <= 6; lv++) {
        var cost = POT.sp[lv];
        if (cost > budgetSP) break;
        var pp = Object.assign({}, baseP); pp[k] = lv;
        var v = Math.log(F(pp) / s0);
        if (!tab[cost] || v > tab[cost][0] + 1e-12) tab[cost] = [v, lv];
      }
      groups.push({ kind: k, tab: tab });
    });
    var res = combine(groups, budgetSP);
    var out = {};
    keys.forEach(function (k) { out[k] = res[k][1]; });
    out.total = keys.reduce(function (a, k) { return a + POT.sp[out[k]]; }, 0);
    return out;
  }

  /* ── ② 헥사스탯 ─────────────────────────────────────────── */
  function hexaTables() { return { main: DK.HEXA_MAIN, add: DK.HEXA_ADD, name: DK.HEXA_TYPE_NAME, types: DK.HEXA_TYPES }; }
  function hexaOfCores(cores) {
    var out = [];
    (cores || []).forEach(function (c) {
      if (!c || c.open === false) return;
      out.push([{ k: DK.hexaKeyOf((c.main || {}).name), lv: clamp((c.main || {}).lv, 0, 10) },
                { k: DK.hexaKeyOf((c.sub1 || {}).name), lv: clamp((c.sub1 || {}).lv, 0, 10) },
                { k: DK.hexaKeyOf((c.sub2 || {}).name), lv: clamp((c.sub2 || {}).lv, 0, 10) }]);
    });
    return out;
  }
  function hexaDelta(cores) {
    var T = hexaTables();
    var d = { stat: 0, atk: 0, cd: 0, boss: 0, ignore: 0, dmg: 0 };
    (cores || []).forEach(function (c) {
      c.forEach(function (row, ix) {
        if (!row || !row.k) return;
        var tbl = (ix === 0) ? T.main[row.k] : T.add[row.k];
        if (tbl) d[row.k] += tbl[clamp(row.lv, 0, 10)] || 0;
      });
    });
    return d;
  }
  /* 헥사 델타 → mods (카드에 현재 헥사가 포함돼 있으므로 「새 델타 − 현재 델타」만 적용) */
  function hexaModsDiff(newD, curD) {
    return { mainRaw: (newD.stat || 0) - (curD.stat || 0), subRaw: 0, sub2Raw: 0, atkRaw: (newD.atk || 0) - (curD.atk || 0),
      dmg: (newD.dmg || 0) - (curD.dmg || 0), boss: (newD.boss || 0) - (curD.boss || 0), cd: (newD.cd || 0) - (curD.cd || 0),
      critRate: 0, ignore: 0, ignoreRem: [(newD.ignore || 0), (curD.ignore || 0)], fd: 0 };
  }
  function dealHexa(m, newD, curD, defPct) {
    var card = m.card, totals = card.totals || {};
    var dStat = (newD.stat || 0) - (curD.stat || 0), dAtk = (newD.atk || 0) - (curD.atk || 0), dCd = (newD.cd || 0) - (curD.cd || 0), dBoss = (newD.boss || 0) - (curD.boss || 0), dDmg = (newD.dmg || 0) - (curD.dmg || 0);
    var main = (totals[m.ci.main] || 0) + dStat * (1 + m.pctM / 100);
    var sub = totals[m.ci.sub] || 0;
    var sub2 = m.ci.sub2 ? (totals[m.ci.sub2] || 0) : 0;
    var statT;
    if (m.cls === '제논') statT = 4 * (main + sub + sub2);
    else if (m.ci.main === 'HP') statT = main + sub;
    else if (m.cls === '듀얼블레이드' || m.cls === '섀도어' || m.cls === '카데나') statT = 4 * main + sub + sub2;
    else statT = 4 * main + sub + sub2;
    var atk = (card.atk || 0) + dAtk * (1 + m.atkPct / 100);
    var bossT = 100 + (card.dmg || 0) + (card.boss || 0) + dBoss + dDmg;
    var critRate = Math.min(100, m.critBase != null ? m.critBase : (card.crit || 0));
    var critT = 1 + (critRate / 100) * (0.35 + ((card.cd || 0) + dCd) / 100);
    var remCard = prodRemain(card.ignore || 0);
    var rem = remCard / prodRemain(curD.ignore || 0) * prodRemain(newD.ignore || 0);
    var defT = Math.max(0.02, 1 - (Number(defPct) || 300) / 100 * rem);
    var fdT = 1 + (card.fd || 0) / 100;
    if (!(statT > 0) || !(atk > 0) || !(bossT > 0)) return 0;
    return statT * atk * bossT * critT * defT * fdT;
  }
  function hexaSolve(m, cores, def, coreCount) {
    var n = Math.min(cores.length, Math.max(1, coreCount || cores.length));
    cores = cores.slice(0, n);
    if (!n) return null;
    var KINDS = HEXA_KINDS;
    var curD = hexaDelta(cores);
    var aIdx = dealHexa(m, curD, curD, def);
    function addKey(cnt) { var k = 0, p = 1; for (var i2 = 0; i2 < 6; i2++) { k += (cnt[i2] || 0) * p; p *= 3; } return k; }
    var states = {};
    states['0|0'] = { idx: aIdx, delta: { stat: 0, atk: 0, cd: 0, boss: 0, ignore: 0, dmg: 0 }, cores: [] };
    for (var ci2 = 0; ci2 < n; ci2++) {
      var c = cores[ci2];
      var nxt = {};
      var combos = [];
      for (var a = 0; a < 6; a++) for (var b = 0; b < 6; b++) for (var cc = 0; cc < 6; cc++) {
        if (a === b || b === cc || a === cc) continue;
        var cand = [{ k: KINDS[a], lv: c[0].lv }, { k: KINDS[b], lv: c[1].lv }, { k: KINDS[cc], lv: c[2].lv }];
        combos.push({ a: a, b: b, cc: cc, cand: cand, delta: hexaDelta([cand]) });
      }
      Object.keys(states).forEach(function (sk) {
        var st = states[sk];
        var mm = Number(sk.split('|')[0]), ak = Number(sk.split('|')[1]);
        var cnt = []; var tmp = ak; for (var t = 0; t < 6; t++) { cnt[t] = tmp % 3; tmp = Math.floor(tmp / 3); }
        for (var q = 0; q < combos.length; q++) {
          var cb = combos[q];
          if (mm & (1 << cb.a)) continue;
          if (cnt[cb.b] >= 2 || cnt[cb.cc] >= 2) continue;
          var nd = { stat: st.delta.stat + cb.delta.stat, atk: st.delta.atk + cb.delta.atk, cd: st.delta.cd + cb.delta.cd, boss: st.delta.boss + cb.delta.boss, ignore: st.delta.ignore + cb.delta.ignore, dmg: st.delta.dmg + cb.delta.dmg };
          var idx = dealHexa(m, nd, curD, def);
          var nmm = mm | (1 << cb.a);
          var ncnt = cnt.slice(0); ncnt[cb.b]++; ncnt[cb.cc]++;
          var key = nmm + '|' + addKey(ncnt);
          if (!nxt[key] || idx > nxt[key].idx + 1e-9) nxt[key] = { idx: idx, delta: nd, cores: st.cores.concat([cb.cand]) };
        }
      });
      states = nxt;
    }
    var best = null;
    Object.keys(states).forEach(function (k) { if (!best || states[k].idx > best.idx + 1e-12) best = states[k]; });
    if (!best) return null;
    var changed = [];
    for (var i3 = 0; i3 < n; i3++) for (var sj = 0; sj < 3; sj++) {
      if (cores[i3][sj].k !== best.cores[i3][sj].k) changed.push({ core: i3, slot: sj, from: cores[i3][sj].k, to: best.cores[i3][sj].k });
    }
    var plan = hexaPlan(cores, best.cores);
    return { before: cores, best: best.cores, gainPct: aIdx > 0 ? (best.idx / aIdx - 1) * 100 : 0, changed: changed, plan: plan, delta: best.delta };
  }
  function hexaPlan(before, after) {
    var cur = before.map(function (c) { return c.map(function (x) { return { k: x.k, lv: x.lv }; }); });
    var n = cur.length;
    var todo = [];
    for (var i = 0; i < n; i++) for (var j = 0; j < 3; j++) if (cur[i][j].k !== after[i][j].k) todo.push([i, j]);
    function valid(st) {
      var mains = {}, adds = {};
      for (var a = 0; a < n; a++) {
        var seen = {};
        for (var b = 0; b < 3; b++) {
          var k = st[a][b].k; if (!k) continue;
          if (seen[k]) return false; seen[k] = 1;
          if (b === 0) { if (mains[k]) return false; mains[k] = 1; }
          else { adds[k] = (adds[k] || 0) + 1; if (adds[k] > 2) return false; }
        }
      }
      return true;
    }
    var steps = [];
    var guard = 0;
    while (todo.length && guard++ < 40) {
      var progressed = false;
      for (var t = 0; t < todo.length; t++) {
        var idx = todo[t]; var i2 = idx[0], j2 = idx[1];
        var old = cur[i2][j2].k;
        cur[i2][j2].k = after[i2][j2].k;
        if (valid(cur)) {
          steps.push({ core: i2, slot: j2, from: old, to: after[i2][j2].k, wait: null });
          todo.splice(t, 1); progressed = true; break;
        }
        cur[i2][j2].k = old;
      }
      if (!progressed) {
        var idx2 = todo[0]; var i3 = idx2[0], j3 = idx2[1];
        var old2 = cur[i3][j3].k;
        steps.push({ core: i3, slot: j3, from: old2, to: '', wait: 'clear' });
        cur[i3][j3].k = '';
        steps.push({ core: i3, slot: j3, from: '', to: after[i3][j3].k, wait: 'set' });
        cur[i3][j3].k = after[i3][j3].k;
        todo.shift();
      }
    }
    return steps;
  }

  /* ── ③ 챔피언의 가호 ─────────────────────────────────────── */
  function champSolve(m, coins, def) {
    /* v267 — 공식 비용표(누적 0·50·125·200·300·500 · 5종 풀강 2,500) · 5종×Lv.0~5 전수 탐색으로 예산 이하 최적 배분 */
    var budget = Math.max(0, Math.min(2500, Math.floor(Number(coins) || 0)));
    var keys = CHAMP.map(function (x) { return x[0]; });
    var base = { hyper: {}, union: {}, potion: {}, links: [] };
    function F(a) {
      var parts = { hyper: {}, union: {}, potion: {}, links: [], champ: {} };
      parts.champ = {};
      for (var ci2 = 0; ci2 < CHAMP.length; ci2++) {
        var ck2 = CHAMP[ci2][0];
        parts.champ[ck2] = (Number(a[ck2]) || 0) * CHAMP[ci2][2];
      }
      /* 가호 델타: 카드에 이미 반영된 가호(m.champ)를 빼고 새 배분을 더한다 */
      parts.champ.all -= m.champ.all; parts.champ.atk -= m.champ.atk; parts.champ.boss -= m.champ.boss; parts.champ.cd -= m.champ.cd; parts.champ.ignore -= m.champ.ignore;
      return dealDelta(m, parts, base, def);
    }
    var zero = {}; keys.forEach(function (k) { zero[k] = 0; });
    var before = F(zero) || 1e-30;
    var bestA = null, bestIdx = -1;
    var a = [];
    (function rec(i, used) {
      if (i === keys.length) {
        var o = {}; for (var q = 0; q < keys.length; q++) o[keys[q]] = a[q] || 0;
        var v = F(o);
        if (bestA === null || v > bestIdx + 1e-12) { bestIdx = v; bestA = a.slice(); }
        return;
      }
      for (var lv = 0; lv <= CHAMP_CAP; lv++) {
        var c = champCost(lv); if (used + c > budget) break;
        a[i] = lv; rec(i + 1, used + c);
      }
      a[i] = 0;
    })(0, 0);
    var cur = {}, used = 0;
    keys.forEach(function (k, i2) { cur[k] = (bestA && bestA[i2]) || 0; used += champCost(cur[k]); });
    return { alloc: cur, usedCoins: used, gainPct: (bestIdx / before - 1) * 100, budget: budget };
  }

  /* ── ④ 무기/보조무기 ─────────────────────────────────────── */
  var WB_POS = [
    [{ k: 'atkPct', v: 12, label: '공격력 12%' }, { k: 'boss', v: 40, label: '보공 40%' }],
    [{ k: 'atkPct', v: 9, label: '공격력 9%' }, { k: 'boss', v: 35, label: '보공 35%' }],
    [{ k: 'atkPct', v: 9, label: '공격력 9%' }, { k: 'boss', v: 30, label: '보공 30%' }]
  ];
  function wbCombos() {
    var out = [];
    WB_POS[0].forEach(function (a) { WB_POS[1].forEach(function (b) { WB_POS[2].forEach(function (c) { out.push([a, b, c]); }); }); });
    return out;
  }
  function wbSum(lines) { var d = { atkPct: 0, boss: 0 }; (lines || []).forEach(function (l) { if (l.k === 'atkPct') d.atkPct += l.v; else if (l.k === 'boss') d.boss += l.v; }); return d; }
  /* 무보 잠재 조합을 카드 대비 변화분으로 평가: 카드에 현재 잠재(보공 65·공마 33 등)가 이미 들었다 */
  function wbIndexDelta(m, curSum, newSum) {
    var card = m.card;
    var dAtkPct = newSum.atkPct - curSum.atkPct, dBoss = newSum.boss - curSum.boss;
    /* 공격력% Δ: 기본공격력 ≈ atk / (1 + atkPct/100) */
    var basic = (card.atk || 0) / (1 + (m.atkPct || 0) / 100);
    var atk = (card.atk || 0) + basic * dAtkPct / 100;
    var bossT = 100 + (card.dmg || 0) + (card.boss || 0) + dBoss;
    var critRate = Math.min(100, card.crit || 0);
    var critT = 1 + (critRate / 100) * (0.35 + (card.cd || 0) / 100);
    var rem = prodRemain(card.ignore || 0);
    var defT = Math.max(0.02, 1 - 3.8 * rem);
    var fdT = 1 + (card.fd || 0) / 100;
    return atk * bossT * critT * defT * fdT;
  }
  function weaponSolve(m, inp) {
    var combos = wbCombos();
    var curW = inp.wLines || [], curS = inp.sLines || [];
    var curD = inp.wCur || wbSum(curW.concat(curS));
    var baseIdx = wbIndexDelta(m, curD, curD);
    var ch = inp.chef || {};
    var exW = fint(ch.exitW, 0, 3), exS = fint(ch.exitS, 0, 3);
    var fix = String(ch.fix || '고정X');
    function allowed(combo, i) {
      if (fix !== '고정X') { var need = fix.indexOf('공') === 0 ? 'atkPct' : 'boss'; if (!combo.some(function (l) { return l.k === need; })) return false; }
      var n = i === 0 ? exW : exS; if (!n) return true;
      var c = i === 0 ? curW : curS; var diff = 0;
      for (var j = 0; j < 3; j++) { var a = combo[j] || {}, b = c[j] || {}; if (a.k !== b.k || a.v !== b.v) diff++; }
      return diff <= n;
    }
    var okW = combos.filter(function (c) { return allowed(c, 0); });
    var okS = combos.filter(function (c) { return allowed(c, 1); });
    var best = null;
    okW.forEach(function (w) { okS.forEach(function (s) {
      var d = wbSum(w.concat(s));
      var idx = wbIndexDelta(m, curD, d);
      var wAtk = wbSum(w).atkPct;
      if (!best || idx > best.idx + 1e-12 || (Math.abs(idx - best.idx) <= Math.abs(best.idx) * 1e-12 && wAtk > best.wAtk)) best = { idx: idx, w: w, s: s, wAtk: wAtk };
    }); });
    if (!best) return null;
    return { weapon: best.w, sub: best.s, gainPct: baseIdx > 0 ? (best.idx / baseIdx - 1) * 100 : 0, curSum: curD,
      wSum: wbSum(best.w), sSum: wbSum(best.sub) };
  }

  /* ── 기본값 ─────────────────────────────────────────────── */
  function defaults(d, od) {
    d = d || {}; od = od || {};
    var ci = DK.HUNT_OPT.classInfo(d.job || '');
    var st = d.stats || {};
    var recon = (od.payload || {}).recon || {};
    var pick = od.pick || {};
    /* v261 — 보스용 하이퍼·링크 프리셋(보공·크뎀·방무·데미지 중심) 자동 선택 — pick 이 없을 때만 LINK_OPT 점수로 고름 */
    var LO = DK.LINK_OPT || null, bhp = null, blk = null;
    try { bhp = LO ? LO.pickHyper(d, od, 'boss') : null; } catch (eBH) {}
    try { blk = LO ? LO.pickLink(d, od, 'boss') : null; } catch (eBL) {}
    var hIdx = (pick.hp != null ? Number(pick.hp) : ((bhp && bhp.no) || Number((d.hyper_stat || {}).use_preset_no))) || 1;
    var hpres = ((recon.hyper || {}).p || {})[String(hIdx)] || [];
    var hyper = hyperMap(hpres.length ? hpres : ((d.hyper_stat || {})['hyper_stat_preset_' + hIdx] || []), ci);
    var urIdx = (pick.ur != null ? Number(pick.ur) : (Number((d.union_raider || {}).use_preset_no) || 1)) || 1;
    var upres = ((recon.union || {}).state_presets || []);
    var ulist = upres[urIdx - 1] || upres[upres.length - 1] || ((d.union_raider || {}).union_state_stat || []);
    var union = unionCells(ulist, ci);
    var unionCellsN = Number((d.union_raider || {}).union_max_point) || union.total || 0;
    var critW = Number(st['크리티컬 확률']); if (!isFinite(critW)) critW = 100;
    /* v263 — 전투시 크확 기본값은 100 상한(maplescouter 보스세팅 최적화 기본값과 같음 · 스탯창이 116%여도 100에서 시작) */
    var statCrit = Math.min(100, Math.max(0, Math.round(critW + (Number(ci.c.criRate) || 0))));
    var drink = (d.drink && (d.drink.effect || ((d.drink.lines || [])[0] || {}).effect)) || '';
    var potion = potionLevels(drink);
    var hexa380 = od.hexa != null ? Number(od.hexa) : 0;
    var def = hexa380 >= 50000 ? 380 : 300;
    var links = [];
    var lno = pick.lk || (blk && blk.no) || 1;
    try {
      var lk = (od.payload || {}).links || {};
      var arr = lk['preset_' + lno] || lk.active || [];
      links = (arr || []).map(function (r) {
        if (Array.isArray(r)) return { name: r[0], level: r[1], effect: r[2] };
        return { name: r.skill_name || r[0], level: r.skill_level || r[1], effect: r.skill_effect || r[2] };
      }).filter(function (x) { return x && x.name; });
    } catch (eL) {}
    var hexa = hexaOfCores((d.hexa_stat || {}).cores || []);
    /* v263 — 보스용 자동 선택 프리셋 번호(캡션 배지): 하이퍼·링크는 LINK_OPT, 유니온·어빌리티·장비는 RECON 보스 조합(pick) 그대로 */
    var PA = DK.PRESET_AUTO || null, abPickNo = 0, eqPickNo = 0;
    try { abPickNo = (pick.ab != null ? Number(pick.ab) : 0) || ((PA && PA.pickAbility) ? PA.pickAbility(d, od, 'boss').no : 0); } catch (eAB) {}
    try { eqPickNo = (pick.eq != null ? Number(pick.eq) : 0) || ((PA && PA.pickEquip) ? PA.pickEquip(d, od, 'boss').no : 0); } catch (eEQ) {}
    return {
      defense: def, defenseAuto: true, level: Number(d.level) || 0, statCrit: statCrit, crit: statCrit,
      arcTarget: 0, exclude: 0, unionCells: unionCellsN,
      includeHyper: true, includeUnion: true, includeLink: true, includePotion: true,
      champOn: '적용', extraPotion: 0, potionReset: '초기화X', extraLink3: 0, linkMode: '최고효율',
      hyper: hyper, union: union, basePotion: potion, potion: potion, links: links,
      hexa: hexa, hexaCoreCount: hexa.length || 3, champCoins: 0,
      wLines: [], sLines: [],
      /* v261 — 자동으로 불러온 프리셋 번호(캡션용) · v263 유니온·어빌리티·장비 배지 추가 */
      hyperPresetNo: hIdx, hyperPresetAuto: true, linkPresetNo: lno, linkPresetAuto: true,
      unionPresetNo: urIdx, unionPresetAuto: true, abilityPresetNo: abPickNo, abilityPresetAuto: true, equipPresetNo: eqPickNo, equipPresetAuto: true,
      chef: { exitW: 0, exitS: 0, fix: '고정X', weaponKind: '제네시스', reLe: 4, conLe: 4, addBoss: 0, addAtk: 0, addIgnore: 0 }
    };
  }
  function readWeaponLines(d, od) {
    var out = { wLines: [], sLines: [] };
    function lineOf(txt) {
      txt = String(txt || ''); var mm;
      if ((mm = /공격력\s*\+?\s*([\d.]+)%/.exec(txt))) return { k: 'atkPct', v: Number(mm[1]), label: '공격력 ' + Number(mm[1]) + '%' };
      if ((mm = /보스 몬스터[^+]*?\+\s*([\d.]+)%/.exec(txt))) return { k: 'boss', v: Number(mm[1]), label: '보공 ' + Number(mm[1]) + '%' };
      if (/방어율 무시/.test(txt)) return { k: 'ignore', v: 0, label: txt };
      return null;
    }
    try {
      var eqp = (od.payload || {}).equip || {};
      var pno = (od.pick || {}).eq || 1;
      var items = (eqp.presets && (eqp.presets[String(pno)] || eqp.presets[pno])) || eqp.item_equipment || [];
      items.forEach(function (it) {
        var slot = String(it.slot || '');
        var lines = [it.p1, it.p2, it.p3].map(lineOf).filter(Boolean);
        if (slot === '무기') out.wLines = lines;
        if (slot === '보조무기') out.sLines = lines;
      });
    } catch (eW) {}
    return out;
  }

  function optimize(m, inp) {
    m.critBase = (inp.crit != null && inp.crit !== '') ? Number(inp.crit) : m.statCrit;
    var out = {};
    out.all = solveAll(m, inp);
    out.hexa = hexaSolve(m, inp.hexa, inp.defense, inp.hexaCoreCount);
    out.champ = champSolve(m, inp.champCoins || 0, inp.defense);
    out.weapon = weaponSolve(m, inp);
    return out;
  }

  DK.BOSS_OPT = {
    PQ: PQ, T_BOSS: T_BOSS, T_CRI: T_CRI, T_ARC: T_ARC, POT: POT, CHAMP: CHAMP, DEF_OPTS: DEF_OPTS, HEXA_KINDS: HEXA_KINDS,
    hyperPointsAt: hyperPointsAt, hEff: hEff, hyperRows: hyperRows, unionRows: unionRows,
    hyperMap: hyperMap, unionCells: unionCells, potionLevels: potionLevels, buildModel: buildModel,
    modsOf: modsOf, dealDelta: dealDelta, defaults: defaults, readWeaponLines: readWeaponLines, optimize: optimize,
    solveAll: solveAll, hexaOfCores: hexaOfCores, hexaDelta: hexaDelta, hexaSolve: hexaSolve, dealHexa: dealHexa,
    champSolve: champSolve, champCost: champCost, weaponSolve: weaponSolve, wbCombos: wbCombos, wbSum: wbSum,
    hexaPlan: hexaPlan,
    presetInfo: function (d, od) {
      var hp = null, lk = null, LO = DK.LINK_OPT || null;
      try { hp = LO ? LO.pickHyper(d, od, 'boss') : null; } catch (e1) {}
      try { lk = LO ? LO.pickLink(d, od, 'boss') : null; } catch (e2) {}
      return { hyperNo: hp ? hp.no : 0, linkNo: lk ? lk.no : 0, empty: !!(lk && lk.empty) };
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);


/*! v261 — DK.LINK_OPT: 사냥·보스 링크스킬 프리셋 자동 선택 + 추천 링크(아이콘 그리드용) + 하이퍼스탯 프리셋 자동 선택
 *  · API character/link-skill 의 character_link_skill_preset_1~3(링크 프리셋) · hyper-stat 의 hyper_stat_preset_1~3(하이퍼 프리셋)을 읽어요.
 *  · 사냥 = '일반 몬스터 공격 시 데미지' + '획득 경험치' 레벨 합이 가장 큰 하이퍼 프리셋 / 경험치·룬·콤보킬·일몹 데미지 링크가 많은 링크 프리셋
 *  · 보스 = 보공·크뎀·방무·데미지 중심 하이퍼 프리셋 / 보스용 링크(데몬스 퓨리·임피리컬 널리지·시프 커닝·소울 컨트랙트 등)가 많은 링크 프리셋
 *  · 동률이면 현재 적용(use_preset_no · equipped_no) 프리셋. 점수는 효과 문장을 읽어 매기는 우리 기준 근사치예요. */
(function (global) {
  'use strict';
  var DK = global.DK; if (!DK || DK.LINK_OPT) return;

  /* 사냥 추천 링크(안내 칩) — 경험치 3종 + 사냥 화력 */
  var HUNT_CHIPS = [
    ['엘프의 축복', 'exp'], ['룬 퍼시스턴스', 'exp'], ['콤보킬 어드밴티지', 'exp'],
    ['자연의 벗', 'fire'], ['자신감', 'fire'], ['전투의 흐름', 'fire'], ['와일드 레이지', 'fire'], ['무아', 'fire'],
    ['인텐시브 인썰트', 'fire'], ['판단', 'fire'], ['하이브리드 로직', 'fire'], ['시그너스 블레스', 'fire']   /* v262 — 이네이트 기프트 → 하이브리드 로직(다꺼 사냥 P2 12번째 링크) */
  ];
  /* 사냥에서는 쓰지 않는 보스 전용 링크 */
  var HUNT_SKIP = /^(소울 컨트랙트|데몬스 퓨리|임피리컬 널리지|시프 커닝|데들리 인스팅트|퍼미에이트|프라이어 프리퍼레이션|커버넌트|노블레스|스피릿 오브 프리덤)$/;
  /* 보스 추천 링크(안내 칩) */
  var BOSS_CHIPS = ['데몬스 퓨리', '임피리컬 널리지', '시프 커닝', '소울 컨트랙트', '프라이어 프리퍼레이션', '커버넌트', '와일드 레이지', '무아', '판단'];

  function nm(m) {
    if (!m) return 0;
    var v = Array.isArray(m) ? m[1] : m;
    var mm = /([\d.]+)/.exec(String(v == null ? '' : v));
    return mm ? (Number(mm[1]) || 0) : 0;
  }

  /* 링크 1개 점수 — 효과 문장의 수치로 계산(우리 기준 근사) */
  function scoreLink(L, mode) {
    var name = String((L && L.name) || ''), e = String((L && L.effect) || '').replace(/\r/g, ' ').replace(/\n/g, ' ');
    var lv = Number((L && L.level) || 0) || 0, s = 0, m;
    if (!e) return lv * 1;
    /* 다른 항목 이름 안에 들어 있는 '데미지 X% 증가' 를 두 번 세지 않게 먼저 빼 둔다 */
    var rest = e
      .replace(/(?:일반 몬스터|캐릭터보다 레벨이 낮은 몬스터|상태 이상에 걸린 몬스터|HP가 100%인 몬스터|보스 몬스터) 공격 시 데미지\s*[\d.]+%\s*증가/g, ' ')
      .replace(/크리티컬 데미지\s*[\d.]+%\s*증가/g, ' ')
      .replace(/최종 데미지\s*[\d.]+%\s*증가/g, ' ')
      .replace(/중첩 당 데미지\s*[\d.]+%/g, ' ')
      .replace(/적에게 상태 이상을 적용시키면[^,]*?데미지\s*[\d.]+%\s*증가/g, ' ');
    if (mode === 'hunt') {
      if (HUNT_SKIP.test(name)) return -1;
      s += nm(/경험치 획득량\s*([\d.]+)%/.exec(e.replace(/콤보킬 구슬 경험치 획득량\s*[\d.]+%/g, ' '))) * 10;
      s += nm(/콤보킬 구슬 경험치 획득량\s*([\d.]+)%/.exec(e)) * 0.1;
      s += nm(/룬의 힘 지속시간\s*([\d.]+)%/.exec(e)) * 1.0;
      s += nm(/일반 몬스터 공격 시 데미지\s*([\d.]+)%/.exec(e)) * 4;
      s += nm(/캐릭터보다 레벨이 낮은 몬스터 공격 시 데미지\s*([\d.]+)%/.exec(e)) * 3;
      s += nm(/상태 이상에 걸린 몬스터 공격 시 데미지\s*([\d.]+)%/.exec(e)) * 2;
      s += nm(/HP가 100%인 몬스터 공격 시 데미지\s*([\d.]+)%/.exec(e)) * 1.5;
      var reH = /데미지\s*([\d.]+)%\s*증가/g;
      while ((m = reH.exec(rest))) s += (Number(m[1]) || 0) * 3;
      s += nm(/크리티컬 데미지\s*([\d.]+)%/.exec(e)) * 3;
      s += nm(/방어율 무시\s*([\d.]+)%/.exec(e)) * 0.5;
      s += nm(/모든 능력치\s*([\d.]+)%/.exec(e)) * 0.5;
      s += nm(/공격력과 마력\s*([\d.]+)/.exec(e)) * 0.2;
      return s;
    }
    /* boss */
    s += nm(/보스 몬스터 공격 시 데미지\s*([\d.]+)%/.exec(e)) * 4;
    s += nm(/중첩 당 데미지\s*([\d.]+)%/.exec(e)) * 7.5;
    s += nm(/중첩 당[^%]*?방어율 무시\s*([\d.]+)%/.exec(e)) * 4.5;
    s += nm(/적에게 상태 이상을 적용시키면[^%]*?데미지\s*([\d.]+)%/.exec(e)) * 2;
    s += nm(/상태 이상에 걸린 몬스터 공격 시 데미지\s*([\d.]+)%/.exec(e)) * 2;
    s += nm(/HP가 100%인 몬스터 공격 시 데미지\s*([\d.]+)%/.exec(e)) * 0.3;
    s += nm(/일반 몬스터 공격 시 데미지\s*([\d.]+)%/.exec(e)) * 0.5;
    var reB = /데미지\s*([\d.]+)%\s*증가/g;
    while ((m = reB.exec(rest))) s += (Number(m[1]) || 0) * 3;
    s += nm(/크리티컬 데미지\s*([\d.]+)%/.exec(e)) * 3;
    s += nm(/방어율 무시\s*([\d.]+)%/.exec(e)) * 1.5;
    s += nm(/모든 능력치\s*([\d.]+)%/.exec(e)) * 0.3;
    s += nm(/공격력과 마력\s*([\d.]+)/.exec(e)) * 0.1;
    return s;
  }

  function normRow(r) {
    if (!r) return null;
    if (Array.isArray(r)) return { name: String(r[0] || '').trim(), level: Number(r[1]) || 0, effect: String(r[2] || ''), icon: String(r[3] || '') };
    var n = String(r.name || r.skill_name || '').trim();
    return { name: n, level: Number(r.level != null ? r.level : r.skill_level) || 0,
      effect: String(r.effect != null ? r.effect : (r.skill_effect || '')), icon: String(r.icon || r.skill_icon || '') };
  }
  function normList(list) {
    var out = [], arr = Array.isArray(list) ? list : (list && typeof list === 'object' ? Object.keys(list).map(function (k) { return list[k]; }) : []);
    for (var i = 0; i < arr.length; i++) { var o = normRow(arr[i]); if (o && o.name) out.push(o); }
    return out;
  }
  function withIcons(links, d) {
    var si = (d && d.skill_icons) || {};
    return (links || []).map(function (L) { return { name: L.name, level: L.level, effect: L.effect, icon: L.icon || si[L.name] || '' }; });
  }
  /* 링크 프리셋 1~3 — /api/char 의 link_presets 우선, 없으면 /api/spec payload.links(preset_1~3) */
  function linkPresets(d, od) {
    d = d || {}; od = od || {};
    var out = {}, no, key, list;
    var lp = d.link_presets || d.linkPresets || null;
    if (lp && typeof lp === 'object') {
      for (no = 1; no <= 3; no++) {
        list = lp[String(no)] || lp['preset_' + no] || lp[no];
        if (list && list.length) out[no] = withIcons(normList(list), d);
      }
    }
    if (!Object.keys(out).length) {
      var pl = (od.payload || {}).links || {};
      for (no = 1; no <= 3; no++) {
        list = pl['preset_' + no];
        if (list && list.length) out[no] = withIcons(normList(list), d);
      }
    }
    return out;
  }
  function appliedLinks(d, od) {
    d = d || {}; od = od || {};
    if (d.links && d.links.length) return withIcons(normList(d.links), d);
    var pl = (od.payload || {}).links || {};
    return withIcons(normList(pl.active || []), d);
  }
  function equippedLinkNo(d, od) {
    d = d || {}; od = od || {};
    var n = Number(d.link_preset_no != null ? d.link_preset_no : ((od.payload || {}).links || {}).equipped_no) || 0;
    return n >= 1 && n <= 3 ? n : 0;
  }
  function presetScore(links, mode) {
    var s = 0; for (var i = 0; i < (links || []).length; i++) { var v = scoreLink(links[i], mode); if (v > 0) s += v; } return s;
  }
  /* 목적별 링크 프리셋 자동 선택 — 점수 최고, 동률이면 현재 적용(equipped_no) */
  function pickLink(d, od, mode) {
    var ps = linkPresets(d, od), eq = equippedLinkNo(d, od), best = null, scores = {};
    Object.keys(ps).map(Number).sort(function (a, b) { return a - b; }).forEach(function (no) {
      var sc = presetScore(ps[no], mode); scores[no] = Math.round(sc * 10) / 10;
      if (!best || sc > best.sc + 1e-9 || (Math.abs(sc - best.sc) <= 1e-9 && no === eq)) best = { no: no, sc: sc };
    });
    if (best) return { no: best.no, auto: true, links: ps[best.no], scores: scores, equippedNo: eq, empty: false };
    var ap = appliedLinks(d, od);
    return { no: eq || (ap.length ? 1 : 0), auto: false, links: ap, scores: {}, equippedNo: eq, empty: !ap.length };
  }
  /* 추천 링크 — 보유 링크(프리셋 + 현재 적용) 중 점수 상위 N개(기본 12칸) */
  function poolLinks(d, od) {
    var ps = linkPresets(d, od), ap = appliedLinks(d, od), map = {}, order = [];
    function add(L) { if (!L || !L.name) return; if (!map[L.name]) { map[L.name] = L; order.push(L.name); } else if ((L.level || 0) > (map[L.name].level || 0)) map[L.name] = L; if (!map[L.name].icon && L.icon) map[L.name].icon = L.icon; }
    Object.keys(ps).map(Number).sort().forEach(function (no) { (ps[no] || []).forEach(add); });
    ap.forEach(add);
    return order.map(function (n) { return map[n]; });
  }
  /* v262 — 자기 직업 고유 링크스킬 이름 집합 (API character_owned_link_skill → /api/char owned_link · /api/spec links.owned) */
  function ownedLinkNames(d, od) {
    d = d || {}; od = od || {};
    var out = {};
    function addArr(arr) {
      if (!arr) return;
      if (!Array.isArray(arr)) arr = (arr.name || arr[0]) ? [arr] : Object.keys(arr).map(function (k) { return arr[k]; });
      for (var i = 0; i < arr.length; i++) {
        var x = arr[i], nm = typeof x === 'string' ? x : (x && (x.name || x[0]) || '');
        nm = String(nm || '').trim(); if (nm) out[nm] = 1;
      }
    }
    addArr(d.owned_link || d.owned_links || null);
    var pl = ((od.payload || {}).links) || {};
    addArr(pl.owned || pl.owned_link || null);
    return out;
  }
  /* v262 — 링크 효과 문장 → 스탯 기여치(Δ) 파싱 (실제 수치만) */
  function linkDelta(L) {
    var e = String((L && L.effect) || '').replace(/\r/g, ' ').replace(/\n/g, ' ');
    var work = e;
    var o = { boss: 0, dmg: 0, cd: 0, crit: 0, ignore: 0, stat: 0, atkFlat: 0, fd: 0, normal: 0, lowLv: 0, status: 0, hp100: 0, exp: 0, comboExp: 0, rune: 0 };
    function take(re) { var m = re.exec(work); if (!m) return 0; work = work.replace(re, ' '); return Number(m[1]) || 0; }
    o.boss = take(/보스 몬스터 공격 시 데미지\s*([\d.]+)%\s*증가/);
    o.crit = take(/크리티컬 확률\s*([\d.]+)%\s*증가/);
    o.cd = take(/크리티컬 데미지\s*([\d.]+)%\s*증가/);
    o.fd = take(/최종 데미지\s*([\d.]+)%\s*증가/);
    o.stat = take(/모든 능력치\s*([\d.]+)%\s*증가/);
    o.normal = take(/일반 몬스터 공격 시 데미지\s*([\d.]+)%\s*증가/);
    o.lowLv = take(/캐릭터보다 레벨이 낮은 몬스터 공격 시 데미지\s*([\d.]+)%\s*증가/);
    o.status = take(/상태 이상에 걸린 몬스터 공격 시 데미지\s*([\d.]+)%\s*증가/);
    o.hp100 = take(/HP가 100%인 몬스터 공격 시 데미지\s*([\d.]+)%\s*증가/);
    o.exp = take(/경험치 획득량\s*([\d.]+)%\s*증가/);
    o.comboExp = take(/콤보킬 구슬 경험치 획득량\s*([\d.]+)%/);
    o.rune = take(/룬의?\s*힘\s*지속시간\s*([\d.]+)%\s*증가/);
    /* 중첩 링크(임피리컬 널리지 등): 최대 N회 중첩 × 중첩 당 수치 */
    var stN = Math.min(5, Math.max(1, Number((/최대\s*(\d+)\s*회까지?\s*중첩/.exec(e) || [])[1]) || 3));
    var sd = take(/중첩 당 데미지\s*([\d.]+)%/);
    var si = o.ignore = take(/방어율 무시\s*([\d.]+)%\s*증가/);
    if (sd) { o.dmg += sd * stN; o.ignore = si * stN; }
    /* 남은 '데미지 X% 증가' (소울 컨트랙트·무아·전투의 흐름·시프 커닝·프라이어 프리퍼레이션·커버넌트 등) */
    var m, re = /데미지\s*([\d.]+)%\s*증가/g;
    while ((m = re.exec(work))) o.dmg += Number(m[1]) || 0;
    var am = /공격력과 마력\s*([\d.]+)/.exec(work) || /공격력\s*([\d.]+)\s*(?:증가|,)/.exec(work);
    if (am) o.atkFlat = Number(am[1]) || 0;
    return o;
  }
  /* v262 — 캐릭터 실제 스탯(RECON 카드) 컨텍스트: 현재 크확·크뎀·데미지·보공·일몹·방무·최종뎀·공격력·스탯%·보스 방어율 */
  function effCtx(d, od) {
    var card = (od && od.reconCard) || null; if (!card) return null;
    var ci = null; try { ci = (DK.HUNT_OPT && DK.HUNT_OPT.classInfo) ? DK.HUNT_OPT.classInfo((d && d.job) || '') : null; } catch (e0) {}
    var pct = card.pct || {}, main = ci ? ci.main : 'STR';
    var st = (d && d.stats) || {};
    var crit = Number(st['크리티컬 확률']); if (!isFinite(crit) || crit <= 0) crit = Number(card.crit) || 0;
    var hexa = Number((od && od.hexa) || 0) || 0;
    return {
      crit: Math.max(0, Math.min(100, crit)), cd: Number(card.cd) || 0,
      dmg: Number(card.dmg) || 0, boss: Number(card.boss) || 0, normal: Number(card.normal) || 0,
      ignore: Math.max(0, Math.min(99.9, Number(card.ignore) || 0)),
      fd: Number(card.fd) || 0, atk: Number(card.atk) || 0,
      statPct: Number(pct[main] != null ? pct[main] : (pct.STR || 0)) || 0,
      defense: hexa >= 50000 ? 380 : 300
    };
  }
  function critF(crit, cd) { return 1 + (Math.max(0, Math.min(100, crit)) / 100) * (0.35 + (cd / 100)); }
  function defFrac(ign, defPct) { var rem = 1 - Math.min(99.9, Math.max(0, ign)) / 100; return Math.max(0.02, 1 - (defPct / 100) * rem); }
  function ignWith(ign, add) { var r = (1 - Math.min(99.9, Math.max(0, ign)) / 100) * (1 - Math.min(99.9, Math.max(0, add)) / 100); return (1 - r) * 100; }
  /* v262 — 한계효율 점수(0.01% 단위): 캐릭터 스탯에 링크 효과를 더했을 때의 실제 딜 증가율
     · 크확 100%가 차 있으면 크확 링크 가중 0 / 방무는 현재 방무·보스 방어율로 계산 / 보공·데미지는 합산 풀의 한계비율
     · 사냥은 일몹 데미지 풀 + 경험치·콤보·룬(경험치 1% ≈ 딜 1.3%) 비중 */
  function marginalScore(L, mode, ctx) {
    var s = linkDelta(L), g = 1;
    g *= critF(ctx.crit + s.crit, ctx.cd + s.cd) / critF(ctx.crit, ctx.cd);
    g *= (1 + (ctx.fd + s.fd) / 100) / (1 + ctx.fd / 100);
    g *= (100 + ctx.statPct + s.stat) / (100 + ctx.statPct);
    if (ctx.atk > 0 && s.atkFlat) g *= (ctx.atk + s.atkFlat) / ctx.atk;
    if (s.ignore) g *= defFrac(ignWith(ctx.ignore, s.ignore), mode === 'hunt' ? 30 : ctx.defense) / defFrac(ctx.ignore, mode === 'hunt' ? 30 : ctx.defense);
    if (mode === 'hunt') {
      var hpool = 100 + ctx.dmg + ctx.normal;
      var addH = s.dmg + s.normal + 0.5 * s.lowLv + 0.5 * s.status + 0.3 * s.hp100;
      g *= (hpool + addH) / hpool;
      var bp = (g - 1) * 10000;
      bp += s.exp * 130 + s.comboExp * 1.3 + s.rune * 13;
      return Math.round(bp * 100) / 100;
    }
    var bpool = 100 + ctx.dmg + ctx.boss;
    var addB = s.boss + s.dmg + 0.5 * s.lowLv + 0.5 * s.status + 0.25 * s.hp100;
    g *= (bpool + addB) / bpool;
    return Math.round((g - 1) * 10000 * 100) / 100;
  }
  /* 추천 링크 — 보유 링크(프리셋 + 현재 적용) 중 캐릭터 실제 스탯 한계효율 상위 N개(기본 12칸)
     v262: 자기 직업 고유 링크스킬(owned_link)은 제외 · 사냥은 보스 전용 링크 제외 */
  function recommend(d, od, mode, slots) {
    var pool = poolLinks(d, od), own = ownedLinkNames(d, od), ctx = effCtx(d, od);
    var arr = [];
    for (var i = 0; i < pool.length; i++) {
      var L = pool[i], nm = String((L && L.name) || '');
      if (own[nm]) continue;
      if (mode === 'hunt' && HUNT_SKIP.test(nm)) continue;
      var s = ctx ? marginalScore(L, mode, ctx) : scoreLink(L, mode);
      arr.push({ L: L, i: i, s: s });
    }
    arr.sort(function (a, b) { return (b.s - a.s) || (a.i - b.i); });
    var n = Math.max(0, Math.min(slots || 12, arr.length));
    return arr.slice(0, n).filter(function (x) { return x.s > 0; }).map(function (x) { return x.L; });
  }
  /* 사냥 추천 링크 칩 상태 — on(적용 중) / off(미적용 · 추천) / none(미보유) */
  function chipStatus(name, applied, pool) {
    var a = applied || [], p = pool || [], i;
    for (i = 0; i < a.length; i++) if (a[i].name === name) return 'on';
    for (i = 0; i < p.length; i++) if (p[i].name === name) return 'off';
    return 'none';
  }

  /* ── 하이퍼스탯 프리셋 1~3 ─────────────────────────────── */
  function hyperRaw(d, od) {
    d = d || {}; od = od || {};
    var out = {}, no, list;
    var hs = d.hyper_stat || {};
    for (no = 1; no <= 3; no++) {
      list = hs['hyper_stat_preset_' + no];
      if (list && list.length) out[no] = list;
    }
    if (!Object.keys(out).length) {
      var pres = ((od.payload || {}).hyper || {}).presets || {};
      for (no = 1; no <= 3; no++) { list = pres[String(no)] || pres[no]; if (list && list.length) out[no] = list; }
    }
    if (!Object.keys(out).length) {
      var rp = (((od.payload || {}).recon || {}).hyper || {}).p || {};
      for (no = 1; no <= 3; no++) { list = rp[String(no)] || rp[no]; if (list && list.length) out[no] = list.map(function (x) { return { stat_type: x.t, stat_level: x.l }; }); }
    }
    return out;
  }
  function hyperEquippedNo(d, od) {
    d = d || {}; od = od || {};
    var hs = d.hyper_stat || {};
    var n = Number(hs.use_preset_no || ((od.payload || {}).hyper || {}).equipped_no || (((od.payload || {}).recon || {}).hyper || {}).equipped_no) || 0;
    return n >= 1 && n <= 3 ? n : 0;
  }
  function hyperLevels(rows) {
    var o = { stat: 0, main: 0, sub: 0, sub2: 0, force: 0, criRate: 0, criDmg: 0, ignore: 0, dmg: 0, boss: 0, normal: 0, atk: 0, exp: 0, arc: 0 };
    (rows || []).forEach(function (r) {
      if (!r) return;
      var t = String(Array.isArray(r) ? r[0] : (r.stat_type || r.t || ''));
      var lv = Number(Array.isArray(r) ? r[1] : (r.stat_level != null ? r.stat_level : r.l)) || 0;
      if (t === 'STR' || t === 'DEX' || t === 'INT' || t === 'LUK' || t === 'HP') { o.stat += lv; o.main = Math.max(o.main, lv); }
      else if (t === 'DF/TF') o.force = lv;
      else if (t === '크리티컬 확률') o.criRate = lv;
      else if (t === '크리티컬 데미지') o.criDmg = lv;
      else if (t === '방어율 무시') o.ignore = lv;
      else if (t === '데미지') o.dmg = lv;
      else if (t === '보스 몬스터 공격 시 데미지 증가') o.boss = lv;
      else if (t === '일반 몬스터 공격 시 데미지 증가') o.normal = lv;
      else if (t === '공격력/마력') o.atk = lv;
      else if (t === '획득 경험치') o.exp = lv;
      else if (t === '아케인포스') o.arc = lv;
    });
    return o;
  }
  /* 하이퍼 점수 — hunt: 일몹 데미지 + 획득 경험치(+아케인포스 소량) / boss: 보공·크뎀·방무·데미지·주스탯·공마 */
  function hyperScore(rows, mode) {
    var h = hyperLevels(rows);
    if (mode === 'hunt') return h.normal + h.exp + h.arc * 0.1;
    return h.boss * 2.2 + h.criDmg * 1.0 + h.ignore * 0.8 + h.dmg * 0.8 + h.stat * 0.35 + h.atk * 0.5 + h.criRate * 0.3 + h.arc * 0.05;
  }
  function pickHyper(d, od, mode) {
    var ps = hyperRaw(d, od), eq = hyperEquippedNo(d, od), best = null, scores = {};
    Object.keys(ps).map(Number).sort(function (a, b) { return a - b; }).forEach(function (no) {
      var sc = hyperScore(ps[no], mode); scores[no] = Math.round(sc * 100) / 100;
      if (!best || sc > best.sc + 1e-9 || (Math.abs(sc - best.sc) <= 1e-9 && no === eq)) best = { no: no, sc: sc };
    });
    if (best) return { no: best.no, auto: true, rows: ps[best.no], scores: scores, equippedNo: eq };
    return { no: eq || 1, auto: false, rows: ps[eq] || [], scores: {}, equippedNo: eq };
  }

  DK.LINK_OPT = {
    HUNT_CHIPS: HUNT_CHIPS, BOSS_CHIPS: BOSS_CHIPS,
    scoreLink: scoreLink, presetScore: presetScore, linkPresets: linkPresets, appliedLinks: appliedLinks, equippedLinkNo: equippedLinkNo,
    pickLink: pickLink, poolLinks: poolLinks, recommend: recommend, chipStatus: chipStatus,
    ownedLinkNames: ownedLinkNames, linkDelta: linkDelta, effCtx: effCtx, marginalScore: marginalScore,
    hyperRaw: hyperRaw, hyperLevels: hyperLevels, hyperScore: hyperScore, pickHyper: pickHyper, hyperEquippedNo: hyperEquippedNo
  };
})(typeof window !== 'undefined' ? window : globalThis);

/*! v263 — DK.PRESET_AUTO: 최적화 5종 프리셋 자동 선택(하이퍼·링크는 v261 LINK_OPT 그대로 + 유니온·어빌리티·장비 추가)
 *  · 유니온  : /api/char union_presets·union_raider.union_state_stat_preset(1~5+) · spec payload fallback
 *              보스 = 보공·방무·크뎀 점수 최고(크확 제외 · 벞지 소량 가점) / 사냥 = 경험치·일몹 데미지·크확 점수 최고
 *  · 어빌리티: /api/char ability_presets · spec payload ability.ability_preset_N.ability_info
 *              보스 = 보공·상추뎀·크확·벞지·공마/주스탯 (드롭·메획 감점) / 사냥 = 드롭률·메획·일몹·경험치
 *  · 장비    : /api/char item_presets·presets · spec payload equip.presets (p1~q3 잠재 줄)
 *              보스 = 보공·방무·크뎀·공마%·주스탯% (드롭·메획 줄 감점) / 사냥 = 드롭률+메소 획득률 합산 최고
 *  전직업 공통 — 직업별 하드코딩 없음. */
(function (global) {
  'use strict';
  var DK = global.DK; if (!DK || DK.PRESET_AUTO) return;
  function nv(x) { var m = /([\d.]+)/.exec(String(x == null ? '' : x)); return m ? (Number(m[1]) || 0) : 0; }
  function txt(x) { return String(x == null ? '' : x).replace(/\r/g, ' ').replace(/\n/g, ' '); }
  function rowText(x) {
    if (x == null) return '';
    if (typeof x === 'string') return x;
    if (Array.isArray(x)) return String(x[0] == null ? '' : x[0]) + ' ' + String(x[1] == null ? '' : x[1]);
    return txt(x.value != null ? x.value : (x.ability_value != null ? x.ability_value : (x.stat_line || x.line || '')));
  }
  function listOf(v) {
    if (!v) return [];
    if (Array.isArray(v)) return v;
    if (typeof v === 'object') return Object.keys(v).map(function (k) { return v[k]; });
    return [];
  }

  /* ── 유니온 점령 프리셋 1~5+ ── */
  function unionPresets(d, od) {
    d = d || {}; od = od || {};
    var out = {};
    function put(no, lines) { no = Number(no) || 0; if (no > 0 && lines && lines.length) out[no] = lines.map(function (x) { return String(x == null ? '' : x); }); }
    var up = d.union_presets;
    if (up && typeof up === 'object') {
      Object.keys(up).forEach(function (k) { var v = up[k]; put(k, Array.isArray(v) ? v : (v && (v.lines || v.union_state_stat))); });
    }
    if (!Object.keys(out).length) {
      var ur = d.union_raider || {};
      var arr = ur.union_state_stat_preset || (((od.payload || {}).union_raider || {}).union_state_stat_preset) || [];
      if (Array.isArray(arr)) {
        for (var i = 0; i < arr.length; i++) {
          var p = arr[i];
          if (Array.isArray(p)) put(i + 1, p);
          else if (p && Array.isArray(p.union_state_stat)) put(p.preset_no != null ? p.preset_no : (i + 1), p.union_state_stat);
        }
      }
    }
    if (!Object.keys(out).length) {
      var sp = (((od.payload || {}).recon || {}).union || {}).state_presets;
      if (Array.isArray(sp)) for (var j = 0; j < sp.length; j++) if (Array.isArray(sp[j])) put(j + 1, sp[j]);
    }
    return out;
  }
  function unionScore(lines, mode) {
    var h = { boss: 0, ignore: 0, cd: 0, crit: 0, normal: 0, exp: 0, atk: 0, stat: 0, buff: 0, meso: 0, drop: 0 };
    (lines || []).forEach(function (ln) {
      var s = txt(ln);
      if (/보스\s*몬스터\s*공격\s*시\s*데미지/.test(s)) h.boss += nv(s);
      else if (/방어율\s*무시/.test(s)) h.ignore += nv(s);
      else if (/크리티컬\s*데미지/.test(s)) h.cd += nv(s);
      else if (/크리티컬\s*확률/.test(s)) h.crit += nv(s);
      else if (/일반\s*몬스터/.test(s)) h.normal += nv(s);
      else if (/경험치/.test(s)) h.exp += nv(s);
      else if (/메소/.test(s)) h.meso += nv(s);
      else if (/아이템\s*(?:획득량|드롭률)/.test(s)) h.drop += nv(s);
      else if (/공격력|마력/.test(s)) h.atk += nv(s);
      else if (/버프\s*지속/.test(s)) h.buff += nv(s);
      else if (/STR|DEX|INT|LUK/.test(s)) h.stat += nv(s);
    });
    if (mode === 'hunt') return h.exp * 10 + h.normal * 3 + h.crit * 1.2 + h.cd * 0.8 + h.meso * 4 + h.drop * 4 + h.atk * 0.2 + h.stat * 0.04;
    /* 보스: 크확(한계효율 0~) 제외 · 보공·방무·크뎀 중심 + 벞지 소량 */
    return h.boss * 3 + h.ignore * 2.2 + h.cd * 3 + h.atk * 1.0 + h.stat * 0.04 + h.buff * 0.2;
  }
  function pickByScore(presets, scoreFn) {
    var nos = Object.keys(presets).map(Number).filter(function (n) { return n > 0; }).sort(function (a, b) { return a - b; });
    var scores = {}, best = null;
    nos.forEach(function (no) {
      var sc = scoreFn(presets[no] || []);
      scores[no] = Math.round(sc * 100) / 100;
      if (!best || sc > best.sc + 1e-9) best = { no: no, sc: sc };
    });
    if (!best) return { no: 0, auto: false, lines: [], scores: {}, empty: true };
    return { no: best.no, auto: true, lines: presets[best.no] || [], scores: scores, empty: false };
  }
  function pickUnion(d, od, mode) { return pickByScore(unionPresets(d, od), function (lines) { return unionScore(lines, mode === 'hunt' ? 'hunt' : 'boss'); }); }

  /* ── 어빌리티 프리셋 1~3 ── */
  function abilityPresets(d, od) {
    d = d || {}; od = od || {};
    var out = {};
    function put(no, arr) {
      no = Number(no) || 0; if (!(no > 0)) return;
      var lines = listOf(arr).map(rowText).filter(function (t) { return t && t.trim(); });
      if (lines.length) out[no] = lines;
    }
    var ap = d.ability_presets;
    if (ap && typeof ap === 'object') Object.keys(ap).forEach(function (k) { var v = ap[k]; put(k, Array.isArray(v) ? v : (v && (v.lines || v.ability_info))); });
    if (!Object.keys(out).length && d.ability && typeof d.ability === 'object') {
      for (var n = 1; n <= 3; n++) { var p = d.ability['ability_preset_' + n]; if (p) put(n, p.ability_info || p.lines); }
    }
    if (!Object.keys(out).length) {
      var pa = ((od.payload || {}).ability) || {};
      for (var n2 = 1; n2 <= 3; n2++) { var p2 = pa['ability_preset_' + n2]; if (p2) put(n2, p2.ability_info || p2.lines); }
    }
    return out;
  }
  function abilityScore(lines, mode) {
    var s = 0;
    (lines || []).forEach(function (ln) {
      var t = txt(ln);
      if (mode === 'hunt') {
        if (/아이템\s*드롭률/.test(t)) s += nv(t) * 4;
        if (/메소\s*획득량/.test(t)) s += nv(t) * 4;
        if (/일반\s*몬스터/.test(t)) s += nv(t) * 5;
        if (/경험치/.test(t)) s += nv(t) * 4;
        if (/아획|메획/.test(t)) s += nv(t) * 4;
        return;
      }
      if (/아이템\s*드롭률|메소\s*획득량/.test(t)) { s -= 60; return; }
      if (/보스\s*몬스터.*데미지/.test(t)) s += nv(t) * 5;
      if (/상태\s*이상에\s*걸린\s*대상\s*공격\s*시\s*데미지/.test(t)) s += nv(t) * 4;
      if (/크리티컬\s*확률/.test(t)) s += nv(t) * 2;
      if (/버프\s*스킬.*지속/.test(t)) s += nv(t) * 1.5;
      if (/공격력|마력/.test(t)) s += nv(t) * 0.5;
      if (/패시브\s*스킬\s*레벨/.test(t)) s += 25;
      if (/재사용\s*대기시간/.test(t)) s += nv(t) * 10;
      if (/STR|DEX|INT|LUK|올스탯/.test(t)) s += nv(t) * 0.1;
    });
    return s;
  }
  function pickAbility(d, od, mode) { return pickByScore(abilityPresets(d, od), function (lines) { return abilityScore(lines, mode === 'hunt' ? 'hunt' : 'boss'); }); }

  /* ── 장비 프리셋 1~3 ── */
  function itemLines(it) {
    if (!it) return [];
    var out = [];
    ['p1', 'p2', 'p3', 'q1', 'q2', 'q3'].forEach(function (k) { if (it[k]) out.push(String(it[k])); });
    if (!out.length) ['potential_option_1', 'potential_option_2', 'potential_option_3', 'additional_potential_option_1', 'additional_potential_option_2', 'additional_potential_option_3'].forEach(function (k) { if (it[k]) out.push(String(it[k])); });
    ['str', 'dex', 'int', 'luk'].forEach(function (k) { var b = it.add || {}; if (b[k] && false) out.push(''); });
    return out;
  }
  function equipPresets(d, od) {
    d = d || {}; od = od || {};
    var out = {};
    function put(no, items) { no = Number(no) || 0; if (no > 0 && items && items.length) out[no] = items; }
    var ps = d.presets;
    if (ps && typeof ps === 'object') Object.keys(ps).forEach(function (k) { put(k, ps[k]); });
    if (!Object.keys(out).length) {
      var ep = (((od.payload || {}).equip) || {}).presets;
      if (ep && typeof ep === 'object') Object.keys(ep).forEach(function (k) { put(k, ep[k]); });
    }
    return out;
  }
  function equipScore(items, mode) {
    var s = 0;
    (items || []).forEach(function (it) {
      itemLines(it).forEach(function (t0) {
        var t = txt(t0);
        if (mode === 'hunt') {
          if (/아이템\s*드롭률/.test(t)) s += nv(t) * 3;
          if (/메소\s*획득량/.test(t)) s += nv(t) * 3;
          if (/경험치/.test(t) && !/보스/.test(t)) s += nv(t) * 2;
          if (/일반\s*몬스터/.test(t)) s += nv(t) * 1;
          return;
        }
        if (/아이템\s*드롭률|메소\s*획득량/.test(t)) { s -= nv(t) * 3; return; }
        if (/보스\s*몬스터.*데미지/.test(t)) s += nv(t) * 3;
        if (/방어율\s*무시/.test(t)) s += nv(t) * 2.5;
        if (/크리티컬\s*데미지/.test(t)) s += nv(t) * 1.5;
        if (/공격력\s*\+?\s*[\d.]+%/.test(t) || /마력\s*\+?\s*[\d.]+%/.test(t)) s += nv(t) * 1.2;
        if (/(?:STR|DEX|INT|LUK|올스탯)\s*\+?\s*[\d.]+%/.test(t)) s += nv(t) * 0.8;
        if (/공격력\s*\+\s*\d/.test(t)) s += nv(t) * 0.2;
      });
    });
    return s;
  }
  function pickEquip(d, od, mode) {
    var ps = equipPresets(d, od);
    var nos = Object.keys(ps).map(Number).filter(function (n) { return n > 0; }).sort(function (a, b) { return a - b; });
    var scores = {}, best = null, eqNo = Number((d.presets && (d.preset || {}).equipped_no) || 0) || 1;
    nos.forEach(function (no) {
      var sc = equipScore(ps[no], mode === 'hunt' ? 'hunt' : 'boss');
      scores[no] = Math.round(sc * 100) / 100;
      /* 동률이면 현재 장착(equipped_no) 우선, 그다음 낮은 번호 */
      if (!best || sc > best.sc + 1e-9 || (Math.abs(sc - best.sc) <= 1e-9 && no === eqNo)) best = { no: no, sc: sc };
    });
    if (!best) return { no: 0, auto: false, scores: {}, empty: true };
    return { no: best.no, auto: true, scores: scores, empty: false };
  }

  function picks(d, od, mode) {
    mode = mode === 'hunt' ? 'hunt' : 'boss';
    var LO = DK.LINK_OPT || null, hp = null, lk = null, up = null, ab = null, eq = null;
    try { hp = LO && LO.pickHyper ? LO.pickHyper(d, od, mode) : null; } catch (e1) {}
    try { lk = LO && LO.pickLink ? LO.pickLink(d, od, mode) : null; } catch (e2) {}
    try { up = pickUnion(d, od, mode); } catch (e3) {}
    try { ab = pickAbility(d, od, mode); } catch (e4) {}
    try { eq = pickEquip(d, od, mode); } catch (e5) {}
    return { mode: mode,
      hyper: { no: (hp && hp.no) || 0, auto: !!(hp && hp.auto), scores: (hp && hp.scores) || {} },
      link: { no: (lk && lk.no) || 0, auto: !!(lk && lk.auto), scores: (lk && lk.scores) || {} },
      union: { no: (up && up.no) || 0, auto: !!(up && up.auto), scores: (up && up.scores) || {} },
      ability: { no: (ab && ab.no) || 0, auto: !!(ab && ab.auto), scores: (ab && ab.scores) || {} },
      equip: { no: (eq && eq.no) || 0, auto: !!(eq && eq.auto), scores: (eq && eq.scores) || {} } };
  }

  DK.PRESET_AUTO = {
    unionPresets: unionPresets, unionScore: unionScore, pickUnion: pickUnion,
    abilityPresets: abilityPresets, abilityScore: abilityScore, pickAbility: pickAbility,
    equipPresets: equipPresets, equipScore: equipScore, pickEquip: pickEquip,
    picks: picks
  };
})(typeof window !== 'undefined' ? window : globalThis);
