/*!
 * c5_tab_road.js — 「챌섭 시즌5 로드맵 & 보상」 2번 탭(🗺️ 육성 로드맵) 렌더 모듈
 * mini-apps/challengers-s5-guide/  ·  2026-12-16 (Asia/Seoul)
 *
 *   window.C5_TAB_ROAD = { render: function(ctx){ ... } }   → HTML 문자열 반환
 *
 *   ctx (index.html 이 넘겨주는 전역 헬퍼) — 전부 optional, 없으면 이 파일이 자체 폴백으로 그린다
 *     ctx.D()            캐릭터 데이터 (없으면 window.CH5.data())
 *     ctx.lv             레벨 숫자 (없으면 D().level, 그것도 없으면 기본 200)
 *     ctx.esc            HTML escape
 *     ctx.qrow(id,t,m,o) 체크박스 한 줄 (체크 집계용 IDS 등록)
 *     ctx.sec(icon,t,sub,body,cls) 섹션 카드
 *     ctx.questDone(id)  체크 상태
 *     ctx.C5_ICONS       아이콘 번들(c5_icons.js)
 *
 *   구성 — 위에서 아래로 '실제로 밟는 순서' 그대로
 *     1. 🧭 사냥 도구 & 도핑 체크 — 현재 레벨 추천 사냥터 + D.Va 가동/자폭 + VIP 부스터 + 골드리치의 저금통·스노우 러시 부스터 + 가성비 도핑 한 줄
 *        (5열 타일 오른쪽 위 ⓘ 를 누르면 설명이 열리는 배지 · 도핑 칩은 실제 아이콘)
 *     2. 🗺️ 육성 로드맵 — Lv.1 ~ 목표 레벨까지 하나의 순차 타임라인 (칸 = 레벨 구간)
 *        · 칸마다: 사냥터 + 그 레벨 수령 보상 + 농장·사우나·상급 EXP 타이밍 + 이벤트 보상 비약(어디서·몇 주차·언제 쓸지) + 꼭 챙길 것
 *        · 맨 위 「📌 기준」 배너 + 목표·패스 요약 · 목표 레벨을 넘는 칸은 「목표 이후 구간」으로 접어 둔다
 *        · 이미 지난 레벨 구간은 숨긴다(등록 캐릭터 기준, 지금·앞으로 구간만 보임)
 *     3. 예전의 별도 「농장+사우나·EXP」「레벨별 수령 & 장착」 카드는 타임라인 안으로 합쳤어요.
 *     4. 💊 겨울 보약은 현황판(1번 탭)으로 이동.
 *
 *   데이터 출처
 *     · D.Va의 긴급 구조 신호 (테섭 1.2.209, 2026-12-12): 메카 가동 500마리당 1회·캐릭별 매일 10회 충전·최대 50회 /
 *       자폭 ID별 매일 1회·최대 5회·280+ 추가 경험치·경험치 증가 효과 미적용·경험치로 최대 1레벨업·게이지 ID 공유
 *       https://maplestory.nexon.com/testworld/news/update/211
 *     · 스페셜 드링크(겨울 '사막에 눈이 내리면'): 레벨당 소모 1·3·7·14·20·25 → 6레벨 70P / 200P 기본(재료 40회×5)
 *       선인장: 공마 5→40 · 보공 5→40% · 방무 5→40% · 올스탯 10→80 · 획득경험치 2.5→15%
 *       대추야자: 몬스터파크 5→50% · 그란디스 어센틱심볼 +2→+9 · 그란디스 일일 퀘스트 5→50% · 보스 솔에르다 10→100%
 *       챌섭은 몬스터 컬렉션·유니온 코인 강화 불가
 *     · 사냥터 레벨·포스: 메효율/메이플스카우터 표 + 260~285 그란디스 어센틱포스 표(260→30, 266→70, 270→130,
 *       271→160, 273→200, 275→230, 276→260, 278→300, 280→330, 281→360, 283→400, 285→430, 288→460, 289→500)
 *     · 공식 링크는 2026-12-17 09:00 본섭 1.2.422 직링크로 건다(목록 URL 아님 · 전부 직접 열어 확인)
 *       업데이트(이벤트) https://maplestory.nexon.com/news/update/819
 *       업데이트(컨텐츠·개선) https://maplestory.nexon.com/news/update/818
 *       업데이트(메카닉 리마스터) https://maplestory.nexon.com/news/update/817
 *       이벤트 개별 https://maplestory.nexon.com/News/Event/Ongoing/{id}
 *        1449 시즌5 · 1448 길드 아레나 · 1447 힐데 · 1446 아이템 버닝 PLUS · 1445 HEXA 버닝 ·
 *        1444 챌린저스 패스 · 1443 하이퍼 버닝 MAX · 1442 버닝 BEYOND MAX · 1441 루나 쁘띠 링크 ·
 *        1440 아티팩트 · 1439 D.Va 긴급 구조 · 1438 D.Va MEKA 출격 · 1437 워밍업 · 1436 화이트 아르크스 ·
 *        1435 사막의 함박눈 · 1434 스노우 러시 · 1433 교역 주화&보안관 · 1432 닉네임 · 1431 뷰티 ·
 *        1430 골드리치 · 1428 VIP 사우나 · 1427 크리스마스를 기다리며 · 1410 프리미엄 PC방
 *       (예전 겨울 이벤트 링크 `promotion/event/2026/20261119/event01` 은 11/19 블루 아카이브
 *        콜라보 '카페 메이플' 페이지라 '겨울 이벤트 공지'를 누르면 엉뚱한 페이지가 열렸다 → 전면 교체)
 *     · 테섭 1.2.209 전수 확인(2026-12-16, https://maplestory.nexon.com/testworld/news/update/211)
 *       골드리치의 비밀금고: 12/17~1/20 · 260+ · 명의당 메이플ID 1개 · 헤네시스 NPC 골드리치/이벤트 리스트 /
 *         레벨 범위 몬스터 드롭 '금고 티켓 교환권'(1회 거래 가능) → 금고 티켓 1개 또는 저금통 1개 선택 /
 *         일일 첫 응모마다 저금통 1개 지급(누적·원할 때 수령) / 금고 티켓 1개 = 응모 1회 /
 *         저금통: 레벨 범위 몬스터 필드에서 100초 · ID당 일일 3회(0시 초기화) · 1단계 99%(플라잉 머니)/2단계 1%(플라잉 골드 머니) ·
 *         추가 경험치 효과 미적용(필드 몹 레벨 기준) · 2027-01-21 02시까지 사용
 *       아르크스 스노우 러시: 주간 지도에 증기 코어 1·무역상단의 금고 1·상자 10 / 금고=열쇠 20(혹한의 폭실리언 100초·추가 경험치 효과 미적용),
 *         상자=열쇠 1(얼어붙은 폭실리언 100초·경험치 증가 효과 적용) / 하루 사용 횟수 제한 없음 / 열쇠는 주간 의뢰 2만·3만 마리(10·20개)
 *       HEXA 버닝: 260+ 6차 완료 · 명의당 1캐릭 · 마을에서만 지정 / 솔 에르다의 흔적 = 레벨 범위 몬스터 50마리당 1(주간 5만 마리)·보스별 /
 *         250개마다 광산 입장권 1장(주 최대 4장) / 솔 에르다 광산은 드롭률 증가 효과 미적용 / 지정 전 보스 흔적은 소급, 레벨 범위 몬스터 흔적은 소급 없음
 *       아이템 버닝 PLUS 3단계(260·메이린(노멀) 1인·도전의 문장 250): 무기·모자 잠재 레전드리 / 메이린 추가 보상 = 짙은 솔 에르다의 기운 1·솔 에르다 조각 15
 *       메이린 재오픈: 노멀 Lv.270 → 235 · HP 약 92.4% 감소 · 데스 카운트 5 → 10 / 주간 보스 제한 밖·1인 전용
 *       챌린저스 아티팩트: 주간 미션 1개당 공훈 2(주 최대 20) · 메소샵 '도전자의 공훈 교환권' 주 10개·개당 1,000만 메소(목 0시 리셋) /
 *         티어별 최대 레벨 도달 시 초과 명예 소멸·다음 티어로 소급 없음
 *       루나 쁘띠 링크: 12/17~2027-03-17 · 루나 파워업 보유 월드에서 링크 → 같은 그룹 챌섭 1~3(에오스·헬리오스는 챌4)에서 펫·펫장비·루나 스킬 사용
 *       챌린저스 닉네임 익스프레스: ~1/20 · 메포 0원 · 메이플ID당 5회 / 챌린저스 뷰티 익스프레스: ~1/20 · 메포 0원 ·
 *         같은 직업·같은 성별의 12/17 점검 후 신규 생성 캐릭에만 적용
 *       ★ 2026-12-17 15:28 공홈 수정(update/819): 닉네임 익스프레스 두 제한 문구가 **삭제**됐다 —
 *         「캐릭터 이름 변경 후 1주일이 지나지 않은 캐릭터는 이용 불가」·「이름 추출은 생성 후 90일이 지난 캐릭터로만」
 *         → 이제 10레벨 이상이면 이름 변경·생성 시점과 무관하게 추출할 수 있다(적용 후 1주일 뉴네임 옥션 등록 불가만 남음)
 *       솔 야누스 스킬 지원(1.2.422): 260+ · '[6차] 새로운 힘' 완료 · 명의당 1캐릭 · 30레벨 미만 캐릭만 ·
 *         챌섭 운영 기간 동안 챌섭에서만 · 지원 중 강화 불가 · 이벤트 종료·리프 시 기존 레벨로 복귀
 *       워밍업 챌린지(1.2.422): 미션 6종 보상은 자동 지급이 아니라 «미션 달성 후 [완료하기]로 수령» —
 *         생성·5차·250·6차는 단계 직후, 벨룸(카오스)·루시드(이지)는 격파 뒤 · 미수령분 3/17 23:59 소멸
 *       한계 수련(1.2.422 컨텐츠, update/818): 290+ · 1~7단계 · 단계별 목표 9,000마리 ·
 *         최종 데미지 -45~-90% 대신 사냥 경험치 1.5~2.5배(다른 경험치 증가와 곱연산 · 룬·버닝 필드 효과엔 미적용) ·
 *         '에리온의 동력석' 1개로 시작(290+ 사냥터 레벨 범위 몹 100마리당 일 1개 · 메포 1,000원, 월드당 주 50개)
 *       VIP 사우나: 경험치 약 2.2배 상향(309레벨 이상은 309 기준) · 슈퍼챌린저 랭킹 마감 전까지 2배속 모드 제한(챌1~3 999등·챌4 50등)
 *     · 시즌5 육성 기간: 2026-12-17(목) 점검 후 ~ 2027-03-18(목) 점검 전
 *       리프 — 1차 사전 2027-01-21(목) 점검 후~02-17(수) 23:59 / 2차 사전 2027-02-18(목) 점검 후~03-17(수) 23:59 /
 *              종료 리프 2027-03-18(목) 점검 후~03-31(수) 23:59
 *       서플라이 — 이벤트 적립 2026-12-17~2027-03-17 23:59 / 서플라이 수령 2027-03-24 23:59 (3/18 0시부터 일반 월드 이벤트 리스트에서만)
 *     · 패스(테섭 1.2.209): 제네시스 패스 30,000 캐시 · 판매 종료 2027-03-16 23:59(효과 종료 03-17 23:59) · 255+ (사자왕 반 레온의 흔적 진행/완료·힘의 해방 두 번째 미완료)
 *         효과: 어둠의 흔적 3배 · 패스 파티 최대 6인(2인 이상 최종뎀 -50%·스우 -60%) · 해방 전 '대적자의 힘'(공마+20·올스탯+20·보공+10%·방무+10%·HP/MP+1,000) · 해방 완료 시 위대한 군단장의 소울 상자
 *       제네시스 패스(구 PLUS): 독립 패스 아님 — 제네시스 패스 구매 + 해방 완료 후 참여하는 이벤트(+프리미엄 리워드 티켓 30,000 캐시)
 *         해방 직후 검마 하드 → 1/21 세렌 → 1/28 칼로스 → 2/4 대적자 → 2/11 카링 → 2/18 벨로나 · 프리미엄 포함 대적자 코인 누적 10,500개(2/4까지 7,000개)
 *       챌린저스 패스: 무료 / EXP 패스 19,800 캐시 / 프리미엄 패스 19,800 캐시 · 판매 종료 2027-03-17 23:50 · 260+ ·
 *         프리미엄은 EXP 패스를 '사용'해야 구매 가능(구매만으로는 안 열림) · 해방 후 주간 미션은 파티 격파 인정
 *         EXP 패스 핵심 버프: 일반 몬스터 데미지 +200% · 추가 경험치 +20%
 *     · 랭킹: 챌린저 150,000점+힐데 익스트림 1인·챌1~3 1000위~ / 챌4 51위~ · 슈퍼챌린저 같은 조건+1~999위 / 1~50위(1~10위 1st~10th 훈장) · 시즌5 훈장 교환권은 티어마다 지급
 *     · 골드 티어 '챌린저스 월드의 도전자' 칭호: 올스탯 +20 · 최대 HP/MP +1,000 · 공마 +10 · 보공 +10% (영구)
 *     · 버닝 BEYOND MAX: Lv.260~Lv.284 +1레벨(대상 260~282) · 284 보상 하이퍼 성장의 비약(284→285 즉시)
 *     · 블루베리 농장: 260~350 미만 · 30분 · 추가 경험치 효과·멀티킬 미적용 · 285+는 284와 동일 경험치 · 입장권은 챌린저스 패스(무료 1장·EXP 24장) → 270~284 전용 아님
 *       v140 — 30분 1회 경험치를 사용자 제공 표(260~299)로 반영. 1회 = 그 레벨 필요 경험치의
 *         260~264 71~72% · 265~269 62~63% · 270~274 32%대 · 275~279 13~18% · 280~284 5.2~7.3% · 285~299 0.2~2.6%
 *         → 2장이면 1업(260~269) · 4장(270~274) · 14~20장(280~284) · 39~496장(285+). «270~278이 효율 최고»는 표와 반대어요.
 *     · 크림슨 메카베리 농장: 쇼케이스 선물 입장권 — 280~299 사용(280레벨 이상 300레벨 미만) · 수령 12/30 23:59 · 사용 12/31 02:00까지
 *     · 챌섭 1.5배 = 챌린저스 월드 전용 상시 버프 [챌린저스 비기너](경험치 획득량 1.5배 · 전 티어 공통) — 별도 사냥 아이템 아님
 *     · 하이퍼 버닝 MAX(1+4) / 버닝 BEYOND MAX(1+1) 레벨별 수령·장착 (테섭 1.2.209, 2026-12-16)
 *       생성 — 달팽이 펫(30일) · 이터널 플레임 링(유니크) · 블랙 보조(100+) · 기간제 15성 루타비스 3종/파프니르 무기(150+)
 *       200~255 — 10Lv 아케인심볼 7종(여로·츄츄·레헬른·아르카나·모라스·에스페라) + 버닝 보스 장신구 6종 · 도전자 8세트 ·
 *         경험의 코어 젬스톤 40씩 · 성향 비약 · 이벤트 링 3종 선택권·골드 큐브 40 · 카르마 검환불 100 · 15성 유니크 도미네이터 펜던트 ·
 *         레전드리 서큘레이터 · 어비스 헌터스 링 · 의상 · 선택 아케인 400(235·240·245·250·255)
 *       260~284 — 5Lv 어센틱심볼(세르니움·아르크스·오디움·도원경·아르테리아·카르시온) + 선택 어센틱 100 · HYPER BURNING MAX 훈장 ·
 *         솔 에르다 2(280) · 하이퍼 성장의 비약 (284→285) · Burning Beyond Max 칭호(284) /
 *         261~283 홀수·지정 레벨 솔 에르다 총 19개 · 솔 에르다 조각 총 460개 · 281~283 선택 어센틱심볼 총 400개
 */
(function (root) {
"use strict";

/* ── 상수 ───────────────────────────────────────────────────────────── */
/* ── 공식 직링크 (2026-12-17 1.2.422 본섭 · 전부 직접 확인) ────────────────
   · 예전 `WINTER_EVENT = …/promotion/event/2026/20261119/event01` 은 11/19 블루 아카이브 콜라보
     ('두근두근! 카페 메이플') 프로모션 페이지라 '겨울 이벤트 공지'를 눌러도 겨울 이벤트가 아니라
     블루 아카이브 카페 페이지가 열렸다 → 목록도 아닌 **이벤트·업데이트 본문 직링크**로 바꿨어요.
   · 목록 URL(News/Event) 대신 그 이벤트·업데이트 본문으로 바로 보내요.
   · 이벤트 id는 12/17 진행 중 이벤트 목록의 실제 링크에서 확인했다(1449~1427 · 1410). */
function evUrl(id) { return "https://maplestory.nexon.com/News/Event/Ongoing/" + id; }
var UPD_EVENT = "https://maplestory.nexon.com/news/update/819";       /* 1.2.422 이벤트 */
var UPD_CONTENT = "https://maplestory.nexon.com/news/update/818";     /* 1.2.422 컨텐츠·개선 */
var UPD_MECHANIC = "https://maplestory.nexon.com/news/update/817";    /* 메카닉 리마스터 */
var EV = {
  s5: evUrl(1449), arena: evUrl(1448), hilde: evUrl(1447), itemBurning: evUrl(1446),
  hexa: evUrl(1445), pass: evUrl(1444), hyperBurning: evUrl(1443), beyond: evUrl(1442),
  luna: evUrl(1441), artifact: evUrl(1440), dvaSignal: evUrl(1439), dvaMeka: evUrl(1438),
  warmup: evUrl(1437), whiteArks: evUrl(1436), snowfall: evUrl(1435), snowRush: evUrl(1434),
  tradeShop: evUrl(1433), nickname: evUrl(1432), beauty: evUrl(1431), goldrich: evUrl(1430),
  sauna: evUrl(1428), christmas: evUrl(1427), pcRoom: evUrl(1410), newName: evUrl(1452)
};
var NOTICE_ASTRA = "https://maplestory.nexon.com/News/Notice/All/150611";     /* 12/17 아스트라 보조무기 사양 변경·복구 */
var NOTICE_SELECTION = "https://maplestory.nexon.com/News/Notice/All/150613"; /* SELECTION 쇼케이스 선물지급 */
/* (NOTICE_SELECTION은 아이템 탭 링크에서 사용 — rest.js LINKS.noticeSelection과 같은 주소) */
/* 예전 이름 호환 — 남아 있는 참조가 있어도 시즌5 본문으로 간다 */
var EVENT_LIST = EV.s5;
var NOTICE_LIST = NOTICE_ASTRA;
var UPDATE_LIST = UPD_EVENT;
var LS_PREFIX = "ch5_";
/* 시즌 기간 라벨 — 3종을 모든 화면에서 같은 이름·같은 날짜로 통일한다 (#P0 정보·정확성)
   · 육성          캐릭터를 키우는 기간
   · 이벤트 적립   이벤트·서플라이 점수·코인이 쌓이는 기간
   · 서플라이 수령  쌓인 서플라이 보상을 받는 기간(육성 종료 뒤 6일 더) */
var PERIOD = {
  grow: { label: "육성", val: "2026-12-17(목) 점검 후 ~ 2027-03-18(목) 점검 전" },
  accrue: { label: "이벤트 적립", val: "2026-12-17 ~ 2027-03-17(수) 23:59" },
  claim: { label: "서플라이 수령", val: "2026-12-17 ~ 2027-03-24(수) 23:59" }
};
function periodRows(opt) {
  opt = opt || {};
  var K = ["grow", "accrue", "claim"], out = "", i;
  for (i = 0; i < K.length; i++) {
    var p = PERIOD[K[i]];
    out += '<div class="c5road-brow">🗓️ <b>' + p.label + '</b> ' + p.val
      + (K[i] === "claim" && !opt.noNote
        ? ' <span style="color:' + DIM2 + '">(3/18 0시부터는 일반 월드 이벤트 리스트에서만)</span>'
        : '') + "</div>";
  }
  return out;
}
var LINE = "border-top:1px solid rgba(255,255,255,.05)";
var DIM = "#98a0b3";
var DIM2 = "#6b7385";
var RED = "#ffc2c2";
var RAIL = "1px solid rgba(239,68,68,.20)";

/* ── 유틸 ───────────────────────────────────────────────────────────── */
function esc(s) {
  return String(s === null || s === undefined ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
function isCk(id) { return lsGet(LS_PREFIX + "ck_" + id) === "1"; }

/* ══════════════════════════════════════════════════════════════════
   ★ 3야누스 + 파운틴 배치도 — 사냥터 이름을 누르면 «그 이름 위로» 뜨는 팝업 (v135 · v168 전 맵 최신화)
   ══════════════════════════════════════════════════════════════════
   데이터 c5_janus_imgs.js · c5_janus_imgs2.js · c5_janus_imgs3.js (window.C5_JANUS_IMGS)
     · maplebuild.kr/janus 의 「운영자 추천」 빌드를 「이미지 저장」한 결과물(2026-12-21 v168)
       — 지도 + 3누스 범위 3곳 + 파운틴 + 직접 사냥 구역만 잘라 담았어요.
     · 260~304 전 사냥터(카르시온·탈라하트·기어드락·울티마 폴리스 포함) 중 운영자 추천 빌드가 있는 143곳
       + 유저 커뮤니티 빌드 1곳(잠긴 문 뒤 실험실 2 · rec.cm=1) = 144곳 (2026-12-26 v213 최하층 통로 6 추가).
     · maplebuild.kr 에 운영자 추천 빌드가 없는 맵은 점선 글자(배치도 없음)로 둬요.
   팝업은 화면을 덮는 모달이 아니다 — 누른 이름 바로 위에 카드처럼 붙고(backdrop 없음),
   화면 좌우·상단으로 잘리지 않게 안쪽으로 밀어 넣어요. 바깥 탭 · ✕ · ESC 로 닫혀요.
   v138 — 상단은 상태바·다이나믹 아일랜드 아래(env(safe-area-inset-top)+12, 최소 56px)에서만 띄우고,
     내용이 길면 안전 영역 안에서 스크롤해요. 버튼 CSS(.c5j-hit/.c5j-title)는 render() 때 먼저 주입해
     «누르기 전/후» 모양(회색 버튼 박스·파란 글씨·밑줄)이 바뀌지 않아요. */
function janusKey(name) {
  return String(name === null || name === undefined ? "" : name)
    .replace(/\s*\(\s*\d+\s*\)\s*$/, "")     /* 끝의 (30) — 어센틱포스 표기 */
    .replace(/제\s+(\d)/g, "제$1")            /* «왕립 도서관 제 1구역» → «제1구역» */
    .replace(/\s+/g, " ")
    .trim();
}
function janusRec(name) {
  var M = null;
  try { M = root.C5_JANUS_IMGS || null; } catch (e) { M = null; }
  if (!M) return null;
  return M[janusKey(name)] || null;
}
/* 배치도 이름 — 파운틴·직접 사냥 구역 유무·개수까지 반영 (v168) */
function janusTag(rec) {
  var j = rec && rec.j ? rec.j : 3, f = rec && rec.f ? rec.f : 0;
  var s = j >= 3 ? "3야누스" : (j ? j + "야누스" : "야누스");
  if (f) s += " + 파운틴";
  return s + " 배치도";
}
/* 사냥터 칩 — 배치도가 있으면 누를 수 있는 버튼(+🗺️), 없으면 지금처럼 글자 칩 */
function mapChip(name, style, dim) {
  var st = style || "font-size:11px;padding:2px 6px;font-weight:500;color:#cfd6e6";
  var rec = janusRec(name);
  if (!rec) {
    /* 260+ 구간인데 maplebuild.kr 에 운영자 추천 빌드가 없는 맵 — 눌러도 배치도가 없으니 점선으로 구분한다 */
    if (dim) st += ";border-style:dashed;color:#8b93a5";
    return '<span class="map" style="' + st + '"'
      + ' title="maplebuild.kr에 운영자 추천 배치도가 없는 맵">' + esc(name) + "</span>";
  }
  return '<button type="button" class="map c5j-hit" style="' + st + ';display:inline-flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:3px 4px;white-space:normal"'
    + ' data-janus="' + esc(janusKey(name)) + '"'
    + ' aria-label="' + esc(name) + ' ' + esc(janusTag(rec)) + ' 보기"'
    + ' onclick="C5_JANUS.open(event,this)">' + esc(name) + C5J_HINT + '</button>';
}
/* 구간 메인 사냥터 이름 — 큰 제목 자리에 그대로 들어가도록 버튼만 감싼다 */
var C5J_SVG = '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="flex:none;display:block" aria-hidden="true"><path d="M14 4.1 12 6"/><path d="m5.1 8-2.9-.8"/><path d="m6 12-1.9 2"/><path d="M7.2 2.2 8 5.1"/><path d="M9.037 9.69a.498.498 0 0 1 .653-.653l11 4.5a.5.5 0 0 1-.074.949l-4.349 1.041a1 1 0 0 0-.74.739l-1.04 4.35a.5.5 0 0 1-.95.074Z"/></svg>';
var C5J_HINT = '<span class="c5j-pill" style="display:inline-flex;align-items:center;gap:3px;margin-left:5px;font-size:9.5px;font-weight:800;padding:2px 7px;border-radius:999px;background:#0f1a16;border:1px solid rgba(52,211,153,.45);color:#a7f3d0;vertical-align:middle;white-space:nowrap">' + C5J_SVG + '배치도</span>';
function mapTitle(name) {
  var rec = janusRec(name);
  if (!rec) return esc(name);
  return '<button type="button" class="c5j-hit c5j-title"'
    + ' data-janus="' + esc(janusKey(name)) + '"'
    + ' aria-label="' + esc(name) + ' ' + esc(janusTag(rec)) + ' 보기"'
    + ' onclick="C5_JANUS.open(event,this)">' + esc(name)
    + '<span class="c5j-ic" aria-hidden="true">🗺️</span>' + C5J_HINT + '</button>';
}

var C5_JANUS_CSS =
  ".c5j-hit{display:inline-flex;align-items:center;gap:4px;max-width:100%;font:inherit;"
  + "letter-spacing:inherit;text-align:left;margin:0;padding:0;border:0;background:none;"
  /* v138 — iOS Safari 기본 <button> 스타일(회색 박스·파란 글씨)을 확실히 지워요.
     · color:inherit + -webkit-text-fill-color 로 «누르기 전/후» 글씨색이 같게 유지된다(QA P1)
     · 이 CSS 는 예전에 팝업을 처음 열 때만 주입돼, 누르기 전에는 UA 버튼 모양이 그대로 보였어요.
       → render() 에서 미리 주입한다(ensureCss) */
  + "color:inherit;-webkit-text-fill-color:currentColor;-webkit-appearance:none;appearance:none;"
  + "box-shadow:none;-webkit-tap-highlight-color:transparent}"
  + ".c5j-hit.map{background:#171717;border:1px solid #2f2f2f;border-radius:7px;color:#cfd6e6}"
  + ".c5j-hit:active{opacity:.72}"
  + ".c5j-hit .c5j-ic{font-size:.92em;line-height:1;opacity:.95}"
  /* 사냥터 제목 — 그냥 글자처럼. 밑줄·박스 없이 흰 글씨로 누르기 전/후 동일 (v138) */
  + ".c5j-title{color:#eef1f7;-webkit-text-fill-color:#eef1f7;text-decoration:none;"
  + "background:transparent;border:0;padding:0;margin:0;border-radius:0;box-shadow:none;"
  + "min-height:0;height:auto;line-height:inherit;vertical-align:baseline}"
  + ".c5j-title:active,.c5j-title:focus,.c5j-title:hover,.c5j-title:focus-visible{"
  + "color:#eef1f7;-webkit-text-fill-color:#eef1f7;text-decoration:none;background:transparent;"
  + "border:0;outline:0;box-shadow:none;opacity:.82}"
  + ".c5j-title .c5j-ic{opacity:.9;filter:none}"
  /* index.html 의 모바일 규칙(#app button{min-height:44px})이 글자 버튼을 큰 박스로 키우던 문제 —
     사냥터 이름·칩은 글자 크기만큼만 차지하게 되돌린다 */
  + "#app .c5j-hit{min-height:0;height:auto;font:inherit;line-height:inherit}"
  + "#app .c5j-hit.map{min-height:0;height:auto}"
  + "#app .c5j-hit.c5j-title{min-height:0;height:auto;padding:0;color:#eef1f7;-webkit-text-fill-color:#eef1f7}"
  + ".c5j-pop{position:fixed;z-index:1300;left:0;top:0;width:calc(100vw - 18px);max-width:660px;"
  /* v138 — 상단 안전 여백(상태바·다이나믹 아일랜드) 아래에서만 뜨게 해요. 실제 위치는 place() 가
     env(safe-area-inset-*) 를 읽어 계산하고, CSS 값은 그 전에 깜빡이지 않도록 하는 안전망이다 */
  + "max-height:calc(100vh - 74px);overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;"
  + "background:#141414;border:1px solid rgba(239,68,68,.45);border-radius:14px;padding:9px 9px 8px;"
  + "box-shadow:0 16px 42px rgba(0,0,0,.7),inset 0 1px 0 rgba(255,255,255,.04);color:#eef1f7;"
  + "-webkit-tap-highlight-color:transparent}"
  + ".c5j-pop[hidden]{display:none}"
  + ".c5j-x{position:absolute;right:5px;top:5px;width:24px;height:24px;border-radius:50%;"
  + "background:rgba(11,11,11,.78);border:1px solid rgba(255,255,255,.16);color:#cfd6e6;"
  + "font-size:13px;line-height:1;display:flex;align-items:center;justify-content:center;"
  + "cursor:pointer;padding:0;font-family:inherit}"
  + ".c5j-hd{padding:2px 26px 6px 2px;min-width:0}"
  + ".c5j-k{font-family:inherit;font-variant-numeric:tabular-nums;font-size:9px;letter-spacing:.14em;color:#fda4af;font-weight:700}"
  + ".c5j-t{font-size:13.5px;font-weight:800;letter-spacing:-.02em;margin-top:2px;line-height:1.25}"
  + ".c5j-s{font-size:10px;color:#9aa2b4;margin-top:3px;line-height:1.4}"
  + ".c5j-img{display:block;width:100%;height:auto;border-radius:9px;border:1px solid rgba(255,255,255,.08);background:#0d0d0d}"
  + ".c5j-lg{display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px;margin-top:7px;font-size:10px;"
  + "color:#a7afc0;line-height:1.4}"
  + ".c5j-lg b{color:#e6eaf3;font-weight:800}"
  + ".c5j-lg a{color:#fca5a5;text-decoration:none;border-bottom:1px solid rgba(239,68,68,.35);margin-left:auto}"
  + ".c5j-li{display:inline-flex;align-items:center;gap:5px;white-space:nowrap}"
  + ".c5j-li i{width:11px;height:11px;border-radius:3px;border:1px solid;flex:none;display:inline-block}"
  + ".c5j-li i.jn{background:rgba(167,139,250,.45);border-color:#a78bfa}"
  + ".c5j-li i.fn{background:rgba(56,189,248,.42);border-color:#38bdf8}"
  + ".c5j-li i.hn{background:rgba(248,113,113,.42);border-color:#f87171}"
  + ".c5j-tip{margin-top:6px;padding:6px 8px;border-radius:8px;background:#101010;border:1px solid rgba(255,255,255,.07);"
  + "font-size:10px;color:#aeb6c8;line-height:1.5}"
  + ".c5j-tip b{color:#e6eaf3}"
  + ".c5j-tail{position:absolute;width:12px;height:12px;margin-left:-6px;left:50%;bottom:-6px;"
  + "background:#141414;transform:rotate(45deg);border-right:1px solid rgba(239,68,68,.45);"
  + "border-bottom:1px solid rgba(239,68,68,.45)}"
  + ".c5j-pop.c5j-below .c5j-tail{bottom:auto;top:-6px;transform:rotate(225deg);"
  + "border-right:0;border-bottom:0;border-left:1px solid rgba(239,68,68,.45);"
  + "border-top:1px solid rgba(239,68,68,.45)}"
  /* v137 — 데스크톱에서도 폭 356px 로 고정돼 지도·범례가 짜게 보임(QA P1)
     · 기본(좁은 화면): 화면 폭 - 18px, max-width 660px
     · 620px 이상: 540~660px(clamp — 기본 규칙보다 좁아지지 않게 하한 540)
     · 세로로 긴 팝업은 화면 높이 안에서 스크롤한다(지도가 잘려 보이지 않게) */
  + "@media (min-width:620px){.c5j-pop{width:clamp(540px,62vw,660px)}}";

var C5_JANUS = (function () {
  var pop = null, host = null, _safe = null;

  function css() {
    var d = root.document;
    if (!d || !d.createElement) return;
    /* 이미 있으면 다시 넣지 않는다 — id 로 확인(다른 모듈이 지웠으면 다시 넣어요) */
    try { if (d.getElementById && d.getElementById("c5j-css")) { root.__c5jCss = 1; return; } } catch (e) {}
    if (root.__c5jCss) return;
    root.__c5jCss = 1;
    var st = d.createElement("style");
    st.id = "c5j-css";
    st.textContent = C5_JANUS_CSS;
    (d.head || d.body).appendChild(st);
  }

  /* v138 — 상단 상태바(다이나믹 아일랜드) 침범 방지용 안전 여백.
     env(safe-area-inset-*) 는 JS 로 직접 못 읽어서, 같은 값을 가진 0폭 요소를 붙여 높이를 재요.
     · iOS 세로: 보통 47~59px · 가로/안전영역 없음: 0
     · 잴 수 없으면 0 → 아래 minTop(56px)이 최소 여백을 보장한다 */
  function safeInsets() {
    if (_safe) return _safe;
    var d = root.document, s = { top: 0, right: 0, bottom: 0, left: 0 };
    try {
      if (!d || !d.body) return (_safe = s);
      var p = d.createElement("div");
      p.setAttribute("aria-hidden", "true");
      p.style.cssText = "position:fixed;left:0;top:0;width:1px;height:1px;visibility:hidden;pointer-events:none;"
        + "padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px);"
        + "padding-left:env(safe-area-inset-left,0px);padding-right:env(safe-area-inset-right,0px)";
      d.body.appendChild(p);
      var cs = null;
      try { cs = root.getComputedStyle ? root.getComputedStyle(p) : null; } catch (e) { cs = null; }
      if (cs) {
        s.top = parseFloat(cs.paddingTop) || 0;
        s.bottom = parseFloat(cs.paddingBottom) || 0;
        s.left = parseFloat(cs.paddingLeft) || 0;
        s.right = parseFloat(cs.paddingRight) || 0;
      }
      if (p.parentNode) p.parentNode.removeChild(p);
    } catch (e) {}
    _safe = s;
    return s;
  }

  /* 누른 이름 «바로 위» — 화면 밖으로 나가면 안쪽으로 밀어 넣고, 위가 좁으면 아래로.
     v138 — 상단은 상태바·다이나믹 아일랜드 아래(최소 56px)에서만, 좌우는 안전 여백 안쪽으로.
     내용이 안전 영역보다 길면 화면 안에서 스크롤하고, 그래도 자리가 없으면 안전 영역 가운데에 둬요. */
  function place() {
    var d = root.document;
    if (!pop || pop.hidden || !host || !host.getBoundingClientRect) return;
    var r = host.getBoundingClientRect();
    var vw = root.innerWidth || (d.documentElement && d.documentElement.clientWidth) || 360;
    var vh = root.innerHeight || (d.documentElement && d.documentElement.clientHeight) || 640;
    var sf = safeInsets();
    var minTop = Math.max(56, (sf.top || 0) + 12);          /* 상태바 + 여유 — 56px 하한 */
    var padL = Math.max(10, (sf.left || 0) + 8);
    var padR = Math.max(10, (sf.right || 0) + 8);
    var padB = Math.max(14, (sf.bottom || 0) + 12);
    var gap = 12;
    /* 폭 — 화면(안전 영역)보다 넓으면 줄인다 */
    var maxW = Math.max(220, vw - padL - padR);
    var w = pop.offsetWidth || Math.min(660, maxW);
    if (w > maxW) { pop.style.width = maxW + "px"; w = maxW; }
    /* 높이 — 안전 영역 안에서 스크롤할 수 있는 만큼만 */
    var avail = Math.max(160, vh - minTop - padB);
    var contentH = pop.scrollHeight || pop.offsetHeight || 260;
    var h = Math.min(contentH, avail);
    var below = false;
    var top = r.top - h - gap;                              /* 기본: 이름 위 */
    if (top < minTop) { below = true; top = r.bottom + gap; }  /* 위가 좁으면 아래 */
    if (top + h > vh - padB) top = vh - padB - h;
    if (top < minTop) top = minTop;
    /* 내용이 안전 영역보다 길어 위/아래 어디에도 다 못 들어가면 가운데 */
    if (h >= avail) { top = minTop; below = false; }
    pop.style.maxHeight = Math.max(120, vh - top - padB) + "px";
    /* 좌우 클램프 */
    var cx = r.left + r.width / 2;
    var left = cx - w / 2;
    if (left + w > vw - padR) left = vw - padR - w;
    if (left < padL) left = padL;
    pop.style.left = Math.round(left) + "px";
    pop.style.top = Math.round(top) + "px";
    pop.className = "c5j-pop" + (below ? " c5j-below" : "");
    var tail = null;
    try { tail = pop.querySelector(".c5j-tail"); } catch (e) { tail = null; }
    if (tail) {
      var tx = cx - left;
      if (tx < 16) tx = 16;
      if (tx > w - 16) tx = w - 16;
      tail.style.left = Math.round(tx) + "px";
    }
  }

  function bind() {
    if (root.__c5jBound) return;
    root.__c5jBound = 1;
    var d = root.document;
    if (!d || !d.addEventListener) return;
    /* 바깥 탭 — 팝업·누른 이름 밖을 누르면 닫는다(캡처 단계라 다른 이름 클릭도 먼저 닫혀요) */
    d.addEventListener("click", function (e) {
      if (!pop || pop.hidden) return;
      var t = e && e.target;
      if (t && (t === pop || (pop.contains && pop.contains(t)))) return;
      if (host && (t === host || (host.contains && host.contains(t)))) return;
      close();
    }, true);
    d.addEventListener("keydown", function (e) {
      if (pop && !pop.hidden && (e.key === "Escape" || e.keyCode === 27 || e.which === 27)) close();
    });
    root.addEventListener("resize", function () { _safe = null; place(); });
    root.addEventListener("orientationchange", function () { _safe = null; place(); });
    root.addEventListener("scroll", function () { if (pop && !pop.hidden) place(); }, true);
  }

  function open(ev, btn) {
    var d = root.document;
    if (!d || !d.body) return;
    if (ev && ev.preventDefault) ev.preventDefault();
    if (ev && ev.stopPropagation) ev.stopPropagation();
    var key = btn && btn.getAttribute ? btn.getAttribute("data-janus") : "";
    var M = root.C5_JANUS_IMGS || null;
    var rec = key && M ? M[key] : null;
    if (!rec) return;
    if (pop && !pop.hidden && host === btn) { close(); return; }  /* 같은 이름을 다시 누르면 닫기 */
    css();
    bind();
    _safe = null;                       /* 화면 회전·주소창 변화 뒤에도 안전 여백을 다시 잰다 */
    if (!pop) {
      pop = d.createElement("div");
      pop.id = "c5j-pop";
      pop.className = "c5j-pop";
      pop.setAttribute("role", "dialog");
      pop.setAttribute("aria-label", janusTag(rec));
      pop.hidden = true;
      d.body.appendChild(pop);
    }
    host = btn;
    var url = "https://maplebuild.kr/janus?m=" + encodeURIComponent(rec.m || "");
    var jn = rec.j ? rec.j : 3, fn = rec.f ? rec.f : 0, zn = rec.z ? rec.z : 0;
    var tag = rec.cm ? "커뮤니티 빌드 배치도" : janusTag(rec);
    pop.setAttribute("aria-label", tag);
    pop.innerHTML =
      '<button type="button" class="c5j-x" aria-label="닫기" onclick="C5_JANUS.close()">✕</button>'
      + '<div class="c5j-hd"><div class="c5j-k">' + esc(tag) + '</div>'
      + '<div class="c5j-t">' + esc(key) + "</div>"
      + '<div class="c5j-s">' + esc(rec.reg || "") + " · 몹 Lv." + esc(rec.lv) + " · " + esc(rec.mobs)
      + "마리 · 솔 야누스 30레벨(" + jn + "개)" + (fn ? " + 파운틴" : " · 파운틴 없음") + "</div></div>"
      + '<img class="c5j-img" src="' + rec.src + '" alt="' + esc(key) + ' ' + esc(tag) + '"'
      + ' onload="C5_JANUS.place()">'
      /* v138 — 범례를 색·의미까지 또렷하게 (보라 ①②③ = 야누스 범위·설치 자리, 청록 = 파운틴 범위, 빨강 = 직접 사냥) */
      + '<div class="c5j-lg">'
      + '<span class="c5j-li"><i class="jn"></i><b>①②③</b> 야누스 범위</span>'
      + (fn ? '<span class="c5j-li"><i class="fn"></i><b>파운틴</b> 범위</span>' : "")
      + (zn ? '<span class="c5j-li"><i class="hn"></i><b>직접 사냥</b> 구역</span>' : "")
      + '<a href="' + esc(url) + '">원본 보기 ↗</a></div>'
      + '<div class="c5j-tip">🟪 칸 아래 <b>진한 원</b>이 야누스 설치 자리'
      + (fn ? ' · 🟦 가운데 <b>파란 표식</b>이 파운틴 자리' : '')
      + '<br>👉 <b>①②③이 겹치는 가운데</b>에 서서 제자리·반제자리로 도세요(야누스 3개가 모두 닿는 자리).'
      + (rec.cm ? '<br>ℹ️ maplebuild.kr <b>유저 커뮤니티 빌드</b>예요 — 운영자 추천 빌드는 아직 없어요.' : '')
      + '</div>'
      + '<i class="c5j-tail"></i>';
    pop.hidden = false;
    place();
    /* 이미지가 늦게 붙으면 팝업 높이가 커진다 — 로드 뒤·다음 프레임에서 한 번 더 자리를 잡는다 */
    if (root.requestAnimationFrame) root.requestAnimationFrame(place);
    if (root.setTimeout) root.setTimeout(place, 80);
  }

  function close() {
    if (pop) pop.hidden = true;
    host = null;
  }

  return { open: open, close: close, place: place, key: janusKey, rec: janusRec,
           ensureCss: css, el: function () { return pop; } };
})();
root.C5_JANUS = C5_JANUS;

function iconData(ctx, group, key) {
  if (key === "tera_blink") return "assets/tera-blink.png";
  if (key === "챌섭1.5배") return "assets/challengers-logo.png";
  var g = null;
  try { g = (ctx && ctx.C5_ICONS) || root.C5_ICONS || null; } catch (e) { g = null; }
  var it = g && g[group] && g[group][key];
  return (it && it.icon) || "";
}
function imgTag(src, size, emoji) {
  if (src) {
    return '<img src="' + src + '" alt="" width="' + size + '" height="' + size +
      '" loading="lazy" style="width:' + size + 'px;height:' + size +
      'px;object-fit:contain;object-position:center;display:block;margin:0 auto;image-rendering:-webkit-optimize-contrast">';
  }
  return '<span style="font-size:' + Math.max(10, Math.round(size * 0.68)) + 'px;line-height:1;display:flex;align-items:center;justify-content:center;width:100%;height:100%">' +
    (emoji || "") + "</span>";
}
function icxBox(ctx, group, key, emoji, size, radius) {
  size = size || 30; radius = radius || 8;
  return '<span style="width:' + size + 'px;height:' + size + 'px;border-radius:' + radius +
    'px;background:#111111;border:1px solid #292929;display:inline-flex;align-items:center;' +
    'justify-content:center;overflow:hidden;flex:none">' +
    imgTag(iconData(ctx, group, key), Math.round(size * 0.84), emoji) + "</span>";
}
function subNote(html) {
  return '<div class="ir-s" style="margin:-1px 0 8px;padding-left:8px;border-left:2px solid rgba(239,68,68,.28);'
    + 'color:#aeb6c8;line-height:1.5">' + html + "</div>";
}
/* 이벤트 도구 행 밑 한 줄 — subNote 와 같은 모양, 위 여백만 1px 다르게 */
function eventNote(html) {
  return '<div class="ir-s" style="margin:-2px 0 8px;padding-left:8px;border-left:2px solid rgba(239,68,68,.28);'
    + 'color:#aeb6c8;line-height:1.5">' + html + "</div>";
}
/* 긴 부가 설명 아코디언 (#81480 · IMG_4750) — 기본 접힘, 본문 위 여백 넉넉히 */
function tipAcc(title, body) {
  return '<details class="tlstep tip">'
    + '<summary><div class="tl-hd" style="padding:0;min-width:0;width:100%">'
    + '<span style="font-size:10px;font-weight:800;letter-spacing:-.01em;color:#ffd7d7;min-width:0">' + title + "</span>"
    + '<span class="tl-arr" aria-hidden="true" style="margin-left:auto"></span>'
    + "</div></summary>"
    + '<div class="tlbody" style="padding:0 0 2px;border-top:1px solid rgba(255,255,255,.06)">'
    + '<div style="padding-top:12px">' + body + "</div></div></details>";
}
function linkTag(href, label, sub) {
  return '<a href="' + href + '" target="_blank" rel="noopener" style="display:inline-flex;' +
    'align-items:center;gap:4px;padding:3px 7px;border-radius:6px;' +
    'border:1px solid rgba(239,68,68,.35);background:rgba(239,68,68,.10);color:' + RED +
    ';font-size:10px;font-weight:700;text-decoration:none;white-space:nowrap">' +
    esc(label) + " ↗" + (sub ? '<span style="color:' + DIM2 + ';font-weight:600">' + esc(sub) + "</span>" : "") + "</a>";
}

/* ctx 헬퍼 해석 — 없으면 자체 폴백 */
function helper(ctx, name) {
  return (ctx && typeof ctx[name] === "function") ? ctx[name] : null;
}
function dataOf(ctx) {
  try {
    var f = helper(ctx, "D");
    if (f) return f();
    if (ctx && ctx.data) return (typeof ctx.data === "function") ? ctx.data() : ctx.data;
    var C = (ctx && ctx.CH5) || root.CH5 || null;
    if (C && typeof C.data === "function") return C.data();
  } catch (e) {}
  return null;
}
function levelOf(ctx) {
  try {
    if (ctx && ctx.lv) return Number(ctx.lv) || 200;
    var d = dataOf(ctx);
    if (d && d.level) return Number(d.level) || 200;
  } catch (e) {}
  return 200;
}
function doneFn(ctx) {
  var f = helper(ctx, "questDone");
  return function (id) {
    if (f) { try { return !!f(id); } catch (e) {} }
    return isCk(id);
  };
}

/* 체크박스 한 줄 — ctx.qrow 가 있으면 그걸 쓴다(체크 집계 IDS 등록 유지) */
function row(ctx, id, title, memo, opt) {
  opt = opt || {};
  var q = helper(ctx, "qrow");
  if (q) {
    try { return q(id, title, memo, opt); } catch (e) {}
  }
  var done = doneFn(ctx)(id);
  return '<div class="crow' + (done ? " done" : "") + (opt.cls ? " " + opt.cls : "") + '">' +
    '<input class="chk" type="checkbox" id="ck_' + esc(id) + '" data-ck="' + esc(id) + '"' +
    (done ? " checked" : "") + ">" +
    '<div class="cb"><div class="ctrow"><label class="ct" for="ck_' + esc(id) + '">' + title + "</label>" +
    '<span class="bd" data-bd="' + esc(id) + '">' + (done ? '<span class="badge clr">CLEAR</span>' : '<span class="badge ing">진행 중</span>') + "</span>" +
    "</div>" + (memo ? '<div class="cm">' + memo + "</div>" : "") + "</div></div>";
}

/* STEP 본문 한 줄 — STEP 체크는 헤더 하나로 묶었으므로(#80759) 줄마다 체크박스를 두지 않는다 */
function trow(title, memo, opt) {
  opt = opt || {};
  var cls = "tlrow" + (opt.cls ? " " + opt.cls : "") + (opt.done ? " done" : "");
  return '<div class="' + cls + '">'
    + '<div class="tlr-t">' + title + '</div>'
    + (memo ? '<div class="tlr-m">' + memo + '</div>' : '')
    + '</div>';
}

/* API 데이터 기반 로드맵 항목 자동 완료 판정 (#81032) */
function roadDoneState(ctx) {
  var ch = hasChar(ctx), d = dataOf(ctx) || {}, lv = ch ? levelOf(ctx) : 0;
  var syms = d.symbols || [], ark = 0, auth = 0, i;
  for (i = 0; i < syms.length; i++) {
    var sn = String(syms[i].name || "");
    if (sn.indexOf("아케인") >= 0) ark++;
    else if (sn.indexOf("어센틱") >= 0) auth++;
  }
  var hexa = (d.hexa_cores || []).length;
  var lib = d.liberation || {};
  var bosses = (d.scheduler && d.scheduler.bosses) || [];
  var bstr = bosses.join(",");
  var geom7 = ["스우","데미안","루시드","윌","더스크","진 힐라","듄켈"];
  var gcnt = 0;
  for (i = 0; i < geom7.length; i++) if (bstr.indexOf(geom7[i]) >= 0) gcnt++;
  return {
    ch: ch, lv: lv, ark: ark, auth: auth, hexa: hexa,
    libPass: !!lib.pass, libTraces: Number(lib.traces || lib.auto_traces || 0),
    geomAll: ch && gcnt >= 7,
    hasBM: ch && bstr.indexOf("검은 마법사") >= 0
  };
}

/* 섹션 — ctx.sec 이 있으면 그걸 쓴다 */
function section(ctx, icon, title, sub, body, cls) {
  var f = helper(ctx, "sec");
  if (f) {
    try { return f(icon, title, sub, body, cls); } catch (e) {}
  }
  var found = body.match(/data-ck="([^"]+)"/g) || [];
  var done = 0, i, df = doneFn(ctx);
  for (i = 0; i < found.length; i++) if (df(found[i].slice(9, -1))) done++;
  var qc = found.length ? '<span class="qc"><b>' + done + "</b>/" + found.length + "</span>" : "";
  return '<section class="sec"><div class="sec-h"><span class="si">' + icon + "</span>" +
    "<h2>" + title + "</h2>" + (sub ? '<span class="ss">' + sub + "</span>" : "") + qc + "</div>" +
    '<div class="card' + (cls ? " " + cls : "") + '">' + body + "</div></section>";
}

/* ── 데이터: 200~260 사냥터 10칸 ────────────────────────────────────── */
var ARK = [
  { lo: 200, hi: 209, rew: ["200"], region: "소멸의 여로", min: "2~3분", main: "숨겨진 호숫가", mob: "몹 Lv.209",
    sym: "소멸의여로", emo: "🌫️",
    alts: ["암석의 영토", "동굴 아래쪽", "풍화된 분노의 땅"],
    memo: "아케인포스 30~60 · 한 방에 잡히는 사냥터부터" },
  { lo: 210, hi: 214, rew: ["210"], region: "츄츄 아일랜드", min: "2~3분", main: "알록달록 숲지대 3",
    sym: "츄츄아일랜드", emo: "🌴",
    alts: ["길쭉동글숲 2", "츄릅 포레스트 깊은 곳", "고래산 중턱 1"],
    memo: "포스 100~130 · 몬스터가 많고 지형이 무난" },
  { lo: 215, hi: 219, rew: ["215"], region: "얌얌 아일랜드", min: "2~3분", main: "펑고스 숲 5", mob: "몹 Lv.219",
    sym: "", emo: "🍄",
    alts: ["숨겨진 일리야드 들판", "일리야드 들판 4", "머쉬버드 숲 6"],
    memo: "포스 160~190 · 츄츄보다 몬스터가 크고 동선이 짧음" },
  { lo: 220, hi: 224, rew: ["220"], region: "레헬른", min: "3~5분", main: "닭이 뛰노는 곳 3",
    sym: "레헬른", emo: "🎩",
    alts: ["춤추는 구두 점령지 2", "무법자들의 거리 1", "본색을 드러내는 곳 1"],
    memo: "포스 190~210 · 닭이 뛰노는 곳 3이 몬스터가 가장 많음" },
  { lo: 225, hi: 229, rew: ["225"], region: "아르카나", min: "4~5분", main: "흙의 숲",
    sym: "아르카나", emo: "🌿",
    alts: ["물과 햇살의 숲", "동굴 아래길"],
    memo: "포스 280~360 · 동굴 아래길은 제자리 사냥" },
  { lo: 230, hi: 234, rew: ["230"], region: "모라스", min: "4~6분", main: "그림자가 춤추는 곳 3",
    sym: "모라스", emo: "🌃",
    alts: ["형님들 구역 3", "폐쇄구역 2"],
    memo: "포스 480 · 지형이 복잡해 지나가는 구간" },
  { lo: 235, hi: 239, rew: ["235"], region: "에스페라", min: "5~6분", main: "거울빛에 물든 바다 2",
    sym: "에스페라", emo: "🌊",
    alts: ["거울빛에 물든 바다 3", "생명이 시작되는 곳 5"],
    memo: "포스 560~600 · 맵이 좁아 다 잡기 쉬움" },
  { lo: 240, hi: 244, rew: ["240"], region: "셀라스", min: "3~4분", main: "빛이 마지막으로 닿는 곳 6",
    sym: "", emo: "✨",
    alts: ["끝없이 추락하는 심해 3", "별이 삼켜진 심해 1"],
    memo: "포스 600~670 · 빛이 마지막으로 닿는 곳 6 추천" },
  { lo: 245, hi: 249, rew: ["245"], region: "문브릿지", min: "4~5분", main: "사상의 경계 2",
    sym: "", emo: "🌉",
    alts: ["공허의 파도 1", "미지의 안개 5"],
    memo: "포스 670~730 · 셀라스보다 경험치가 좋음" },
  { lo: 250, hi: 259, rew: ["250", "255"], region: "고통의 미궁 → 리멘", min: "25~40분", main: "고통의 미궁 중심부 6",
    sym: "", emo: "🕳️",
    alts: ["고통의 미궁 내부 1", "세계가 끝나는 곳 2-5", "세계의 눈물 하단 1"],
    memo: "포스 760~880 · 255레벨부터 세계의 눈물(리멘) · 250~259는 사냥만 하면 <b>1업 25~40분</b>" }
];

/* ── 데이터: 그란디스 구간 (260~285+) ────────────────────────────────
   v135 — 챌섭 인기 1티어(자리 꽉 차는 맵)는 alts 로 내리고, 자리 남는 3야누스 맵을 main 으로 올렸어요.
     main·alts 의 사냥터 이름을 누르면 3야누스 배치도(c5_janus_imgs.js·2·3)가 그 이름 「위로」 떠요.
   v146 — 260~269(하이퍼 버닝 MAX 1+4)는 그대로, Lv.270~284(버닝 BEYOND 1+1, 2레벨 단위)는
     270~271 / 272~273 / 274 · 275~276 / 277~278 / 279 · 280~281 / 282~283 / 284 로 잘랐어요.
     · 모든 main·alts 는 c5_janus_imgs.js 보유 사냥터 — 이름을 누르면 배치도가 떠요.
     · 캐릭터 어센틱포스가 확인되면 granPickMain 이 그 포스로 들어갈 수 있는 사냥터 중
       구간 평균 «몹 경험치 × 렙차 보정 × 젠당 마릿수» 가 가장 높은 맵을 main 으로 올려요.
   min — 1소재(30분) 단위 · 1업에 드는 소재 수(가성비 도핑 기준, v146 재계산 — 아래 granExpText 가 캐릭터 레벨 기준으로 동적 계산)
     · mobExp(몹 기본 경험치) · spawn(젠당 마릿수) · mobLv 로 레벨별 1업 소재 수와 1소재당 %를 계산 */
var GRAN_MAPS = {
  "세르니움 서쪽 성벽 1": { lv: 260, exp: 1725461, spawn: 34, force: 30, reg: "세르니움" },
  "세르니움 서쪽 성벽 2": { lv: 260, exp: 1725461, spawn: 34, force: 30, reg: "세르니움" },
  "세르니움 서쪽 성벽 3": { lv: 260, exp: 1725461, spawn: 39, force: 30, reg: "세르니움" },
  "해변 암석 지대 1": { lv: 260, exp: 1725461, spawn: 34, force: 30, reg: "세르니움" },
  "해변 암석 지대 2": { lv: 260, exp: 1725461, spawn: 34, force: 30, reg: "세르니움" },
  "해변 암석 지대 3": { lv: 260, exp: 1725461, spawn: 38, force: 30, reg: "세르니움" },
  "해변 암석 지대 4": { lv: 260, exp: 1725461, spawn: 38, force: 30, reg: "세르니움" },
  "세르니움 동쪽 성벽 1": { lv: 261, exp: 1750290, spawn: 34, force: 30, reg: "세르니움" },
  "세르니움 동쪽 성벽 2": { lv: 261, exp: 1750290, spawn: 34, force: 30, reg: "세르니움" },
  "세르니움 동쪽 성벽 3": { lv: 261, exp: 1750290, spawn: 38, force: 30, reg: "세르니움" },
  "왕립 도서관 제1구역": { lv: 261, exp: 1750290, spawn: 34, force: 30, reg: "세르니움" },
  "왕립 도서관 제2구역": { lv: 261, exp: 1750290, spawn: 33, force: 30, reg: "세르니움" },
  "왕립 도서관 제3구역": { lv: 261, exp: 1750290, spawn: 38, force: 30, reg: "세르니움" },
  "왕립 도서관 제4구역": { lv: 261, exp: 1750290, spawn: 34, force: 30, reg: "세르니움" },
  "왕립 도서관 제5구역": { lv: 261, exp: 1750290, spawn: 34, force: 30, reg: "세르니움" },
  "왕립 도서관 제6구역": { lv: 261, exp: 1750290, spawn: 38, force: 30, reg: "세르니움" },
  "격전의 서쪽 성벽 1": { lv: 262, exp: 1775159, spawn: 34, force: 50, reg: "불타는 세르니움" },
  "격전의 서쪽 성벽 2": { lv: 262, exp: 1775159, spawn: 34, force: 50, reg: "불타는 세르니움" },
  "격전의 서쪽 성벽 3": { lv: 262, exp: 1775159, spawn: 38, force: 50, reg: "불타는 세르니움" },
  "격전의 서쪽 성벽 4": { lv: 262, exp: 1775159, spawn: 38, force: 50, reg: "불타는 세르니움" },
  "격전의 동쪽 성벽 1": { lv: 263, exp: 1800203, spawn: 34, force: 50, reg: "불타는 세르니움" },
  "격전의 동쪽 성벽 2": { lv: 263, exp: 1800203, spawn: 34, force: 50, reg: "불타는 세르니움" },
  "격전의 동쪽 성벽 3": { lv: 263, exp: 1800203, spawn: 39, force: 50, reg: "불타는 세르니움" },
  "격전의 동쪽 성벽 4": { lv: 263, exp: 1800203, spawn: 34, force: 50, reg: "불타는 세르니움" },
  "격전의 동쪽 성벽 5": { lv: 263, exp: 1800203, spawn: 34, force: 50, reg: "불타는 세르니움" },
  "격전의 동쪽 성벽 6": { lv: 263, exp: 1800203, spawn: 38, force: 50, reg: "불타는 세르니움" },
  "불타는 왕립 도서관 제1구역": { lv: 264, exp: 1828409, spawn: 34, force: 50, reg: "불타는 세르니움" },
  "불타는 왕립 도서관 제2구역": { lv: 264, exp: 1828409, spawn: 34, force: 50, reg: "불타는 세르니움" },
  "불타는 왕립 도서관 제3구역": { lv: 264, exp: 1828409, spawn: 39, force: 50, reg: "불타는 세르니움" },
  "불타는 왕립 도서관 제4구역": { lv: 264, exp: 1828409, spawn: 34, force: 50, reg: "불타는 세르니움" },
  "불타는 왕립 도서관 제5구역": { lv: 264, exp: 1828409, spawn: 34, force: 50, reg: "불타는 세르니움" },
  "불타는 왕립 도서관 제6구역": { lv: 264, exp: 1828409, spawn: 39, force: 50, reg: "불타는 세르니움" },
  "무법자들이 지배하는 황야 1": { lv: 265, exp: 2056974, spawn: 34, force: 70, reg: "호텔 아르크스" },
  "무법자들이 지배하는 황야 2": { lv: 265, exp: 2056974, spawn: 34, force: 70, reg: "호텔 아르크스" },
  "무법자들이 지배하는 황야 3": { lv: 265, exp: 2056974, spawn: 38, force: 70, reg: "호텔 아르크스" },
  "무법자들이 지배하는 황야 4": { lv: 265, exp: 2056974, spawn: 39, force: 70, reg: "호텔 아르크스" },
  "낭만이 저무는 자동차 극장 1": { lv: 266, exp: 2085219, spawn: 34, force: 70, reg: "호텔 아르크스" },
  "낭만이 저무는 자동차 극장 2": { lv: 266, exp: 2085219, spawn: 34, force: 70, reg: "호텔 아르크스" },
  "낭만이 저무는 자동차 극장 3": { lv: 266, exp: 2085219, spawn: 39, force: 70, reg: "호텔 아르크스" },
  "낭만이 저무는 자동차 극장 4": { lv: 267, exp: 2113572, spawn: 34, force: 70, reg: "호텔 아르크스" },
  "낭만이 저무는 자동차 극장 5": { lv: 267, exp: 2113572, spawn: 33, force: 70, reg: "호텔 아르크스" },
  "낭만이 저무는 자동차 극장 6": { lv: 267, exp: 2113572, spawn: 34, force: 70, reg: "호텔 아르크스" },
  "종착지 없는 횡단열차 1": { lv: 268, exp: 2145596, spawn: 34, force: 100, reg: "호텔 아르크스" },
  "종착지 없는 횡단열차 2": { lv: 268, exp: 2145596, spawn: 34, force: 100, reg: "호텔 아르크스" },
  "종착지 없는 횡단열차 3": { lv: 268, exp: 2145596, spawn: 38, force: 100, reg: "호텔 아르크스" },
  "종착지 없는 횡단열차 4": { lv: 269, exp: 2174274, spawn: 34, force: 100, reg: "호텔 아르크스" },
  "종착지 없는 횡단열차 5": { lv: 269, exp: 2174274, spawn: 34, force: 100, reg: "호텔 아르크스" },
  "종착지 없는 횡단열차 6": { lv: 269, exp: 2174274, spawn: 38, force: 100, reg: "호텔 아르크스" },
  "성문으로 가는 길 1": { lv: 270, exp: 2445217, spawn: 34, force: 130, reg: "오디움" },
  "성문으로 가는 길 2": { lv: 270, exp: 2445217, spawn: 34, force: 130, reg: "오디움" },
  "성문으로 가는 길 3": { lv: 270, exp: 2445217, spawn: 37, force: 130, reg: "오디움" },
  "성문으로 가는 길 4": { lv: 270, exp: 2445217, spawn: 39, force: 130, reg: "오디움" },
  "성문으로 가는 길 5": { lv: 270, exp: 2445217, spawn: 39, force: 130, reg: "오디움" },
  "점령당한 골목 1": { lv: 271, exp: 2481337, spawn: 34, force: 160, reg: "오디움" },
  "점령당한 골목 2": { lv: 271, exp: 2481337, spawn: 34, force: 160, reg: "오디움" },
  "점령당한 골목 3": { lv: 271, exp: 2481337, spawn: 39, force: 160, reg: "오디움" },
  "점령당한 골목 4": { lv: 271, exp: 2481337, spawn: 39, force: 160, reg: "오디움" },
  "볕 드는 실험실 1": { lv: 272, exp: 2513634, spawn: 34, force: 180, reg: "오디움" },
  "볕 드는 실험실 2": { lv: 272, exp: 2513634, spawn: 39, force: 180, reg: "오디움" },
  "볕 드는 실험실 3": { lv: 272, exp: 2513634, spawn: 39, force: 180, reg: "오디움" },
  "잠긴 문 뒤 실험실 1": { lv: 273, exp: 2546149, spawn: 34, force: 200, reg: "오디움" },
  "잠긴 문 뒤 실험실 2": { lv: 274, exp: 2582906, spawn: 39, force: 200, reg: "오디움" },
  "잠긴 문 뒤 실험실 3": { lv: 274, exp: 2582906, spawn: 39, force: 200, reg: "오디움" },
  "잠긴 문 뒤 실험실 4": { lv: 274, exp: 2582906, spawn: 39, force: 200, reg: "오디움" },
  "생기가 돌아오는 봄 1": { lv: 275, exp: 2903024, spawn: 34, force: 230, reg: "도원경" },
  "생기가 돌아오는 봄 2": { lv: 275, exp: 2903024, spawn: 39, force: 230, reg: "도원경" },
  "생기가 돌아오는 봄 3": { lv: 275, exp: 2903024, spawn: 39, force: 230, reg: "도원경" },
  "생기가 돌아오는 봄 4": { lv: 275, exp: 2903024, spawn: 39, force: 230, reg: "도원경" },
  "생기가 돌아오는 봄 5": { lv: 275, exp: 2903024, spawn: 39, force: 230, reg: "도원경" },
  "빛이 약한 여름 1": { lv: 276, exp: 2939616, spawn: 34, force: 260, reg: "도원경" },
  "빛이 약한 여름 2": { lv: 276, exp: 2939616, spawn: 39, force: 260, reg: "도원경" },
  "빛이 약한 여름 3": { lv: 276, exp: 2939616, spawn: 39, force: 260, reg: "도원경" },
  "빛이 약한 여름 4": { lv: 276, exp: 2939616, spawn: 39, force: 260, reg: "도원경" },
  "빛이 약한 여름 5": { lv: 276, exp: 2939616, spawn: 39, force: 260, reg: "도원경" },
  "색깔이 옅은 가을 1": { lv: 277, exp: 2981010, spawn: 34, force: 280, reg: "도원경" },
  "색깔이 옅은 가을 2": { lv: 277, exp: 2981010, spawn: 39, force: 280, reg: "도원경" },
  "색깔이 옅은 가을 3": { lv: 277, exp: 2981010, spawn: 39, force: 280, reg: "도원경" },
  "색깔이 옅은 가을 4": { lv: 277, exp: 2981010, spawn: 39, force: 280, reg: "도원경" },
  "색깔이 옅은 가을 5": { lv: 277, exp: 2981010, spawn: 39, force: 280, reg: "도원경" },
  "참혹한 흔적의 겨울 1": { lv: 278, exp: 3017988, spawn: 34, force: 300, reg: "도원경" },
  "참혹한 흔적의 겨울 2": { lv: 278, exp: 3017988, spawn: 39, force: 300, reg: "도원경" },
  "참혹한 흔적의 겨울 3": { lv: 278, exp: 3059716, spawn: 39, force: 300, reg: "도원경" },
  "참혹한 흔적의 겨울 4": { lv: 278, exp: 3059716, spawn: 39, force: 300, reg: "도원경" },
  "참혹한 흔적의 겨울 5": { lv: 278, exp: 3059716, spawn: 39, force: 300, reg: "도원경" },
  "북쪽 외곽지역": { lv: 280, exp: 3436027, spawn: 36, force: 330, reg: "아르테리아" },
  "서쪽 외곽지역": { lv: 280, exp: 3436027, spawn: 40, force: 330, reg: "아르테리아" },
  "외곽 전투지역 1": { lv: 280, exp: 3436027, spawn: 40, force: 330, reg: "아르테리아" },
  "남쪽 외곽지역": { lv: 281, exp: 3482914, spawn: 36, force: 330, reg: "아르테리아" },
  "동쪽 외곽지역": { lv: 281, exp: 3482914, spawn: 40, force: 330, reg: "아르테리아" },
  "외곽 전투지역 2": { lv: 281, exp: 3482914, spawn: 40, force: 330, reg: "아르테리아" },
  "최하층 통로 1": { lv: 282, exp: 3524768, spawn: 36, force: 360, reg: "아르테리아" },
  "최하층 통로 2": { lv: 282, exp: 3524768, spawn: 40, force: 360, reg: "아르테리아" },
  "최하층 통로 3": { lv: 282, exp: 3524768, spawn: 40, force: 360, reg: "아르테리아" },
  "최하층 통로 4": { lv: 283, exp: 3572010, spawn: 36, force: 360, reg: "아르테리아" },
  "최하층 통로 5": { lv: 283, exp: 3572010, spawn: 40, force: 360, reg: "아르테리아" },
  "최하층 통로 6": { lv: 283, exp: 3572010, spawn: 40, force: 360, reg: "아르테리아" },
  "최상층 통로 1": { lv: 284, exp: 3614278, spawn: 36, force: 400, reg: "아르테리아" },
  "최상층 통로 2": { lv: 284, exp: 3614278, spawn: 40, force: 400, reg: "아르테리아" },
  "최상층 통로 3": { lv: 284, exp: 3614278, spawn: 36, force: 400, reg: "아르테리아" },
  "최상층 통로 4": { lv: 284, exp: 3614278, spawn: 40, force: 400, reg: "아르테리아" },
  "최상층 통로 5": { lv: 284, exp: 3614278, spawn: 36, force: 400, reg: "아르테리아" },
  "최상층 통로 6": { lv: 284, exp: 3614278, spawn: 40, force: 400, reg: "아르테리아" },
  "최상층 통로 7": { lv: 284, exp: 3614278, spawn: 40, force: 400, reg: "아르테리아" },
  "최상층 통로 8": { lv: 284, exp: 3614278, spawn: 40, force: 400, reg: "아르테리아" },
  "거대 산호 군락 1": { lv: 285, exp: 4062965, spawn: 36, force: 430, reg: "카르시온" },
  "거대 산호 군락 2": { lv: 285, exp: 4062965, spawn: 40, force: 430, reg: "카르시온" },
  "거대 산호 군락 3": { lv: 286, exp: 4110304, spawn: 40, force: 430, reg: "카르시온" },
  "잔잔한 해안가 1": { lv: 286, exp: 4110304, spawn: 40, force: 430, reg: "카르시온" },
  "잔잔한 해안가 2": { lv: 286, exp: 4110304, spawn: 40, force: 430, reg: "카르시온" },
  "잔잔한 해안가 3": { lv: 286, exp: 4110304, spawn: 40, force: 430, reg: "카르시온" },
  "휘감기는 숲 1": { lv: 287, exp: 4163751, spawn: 36, force: 460, reg: "카르시온" },
  "휘감기는 숲 2": { lv: 287, exp: 4163751, spawn: 36, force: 460, reg: "카르시온" },
  "어둠이 내리는 나무줄기 1": { lv: 288, exp: 4217526, spawn: 40, force: 460, reg: "카르시온" },
  "어둠이 내리는 나무줄기 2": { lv: 288, exp: 4217526, spawn: 40, force: 460, reg: "카르시온" },
  "어둠이 내리는 나무줄기 3": { lv: 288, exp: 4217526, spawn: 40, force: 460, reg: "카르시온" },
  "휘감기는 숲 3": { lv: 288, exp: 4217526, spawn: 40, force: 460, reg: "카르시온" },
  "가라앉은 유적지 1": { lv: 289, exp: 4265489, spawn: 36, force: 500, reg: "카르시온" },
  "가라앉은 유적지 2": { lv: 289, exp: 4265489, spawn: 40, force: 500, reg: "카르시온" },
  "가라앉은 유적지 3": { lv: 289, exp: 4265489, spawn: 40, force: 500, reg: "카르시온" },
  "가라앉은 유적지 4": { lv: 289, exp: 4265489, spawn: 40, force: 500, reg: "카르시온" },
  "숨이 멎어드는 동굴 1": { lv: 289, exp: 4265489, spawn: 36, force: 500, reg: "카르시온" },
  "숨이 멎어드는 동굴 2": { lv: 289, exp: 4265489, spawn: 40, force: 500, reg: "카르시온" },
  "숨이 멎어드는 동굴 3": { lv: 289, exp: 4265489, spawn: 40, force: 500, reg: "카르시온" },
  "숨이 멎어드는 동굴 4": { lv: 289, exp: 4265489, spawn: 40, force: 500, reg: "카르시온" },
  "재와 침묵의 땅 1": { lv: 290, exp: 4793318, spawn: 40, force: 630, reg: "탈라하트" },
  "재와 침묵의 땅 2": { lv: 290, exp: 4793318, spawn: 40, force: 630, reg: "탈라하트" },
  "재와 침묵의 땅 3": { lv: 290, exp: 4793318, spawn: 40, force: 630, reg: "탈라하트" },
  "섭리와 운명의 전쟁터 1": { lv: 291, exp: 4847012, spawn: 40, force: 660, reg: "탈라하트" },
  "섭리와 운명의 전쟁터 2": { lv: 291, exp: 4847012, spawn: 40, force: 660, reg: "탈라하트" },
  "섭리와 운명의 전쟁터 3": { lv: 291, exp: 4847012, spawn: 40, force: 660, reg: "탈라하트" },
  "재와 침묵의 땅 4": { lv: 291, exp: 4847012, spawn: 40, force: 630, reg: "탈라하트" },
  "재와 침묵의 땅 5": { lv: 291, exp: 4847012, spawn: 40, force: 630, reg: "탈라하트" },
  "심판과 운명의 전쟁터 1": { lv: 292, exp: 4907812, spawn: 40, force: 660, reg: "탈라하트" },
  "심판과 운명의 전쟁터 2": { lv: 292, exp: 4907812, spawn: 40, force: 660, reg: "탈라하트" },
  "심판과 운명의 전쟁터 3": { lv: 292, exp: 4907812, spawn: 40, force: 660, reg: "탈라하트" },
  "영원과 운명의 전쟁터 1": { lv: 293, exp: 4968977, spawn: 40, force: 660, reg: "탈라하트" },
  "영원과 운명의 전쟁터 2": { lv: 293, exp: 4968977, spawn: 40, force: 660, reg: "탈라하트" },
  "영원과 운명의 전쟁터 3": { lv: 293, exp: 4968977, spawn: 40, force: 660, reg: "탈라하트" },
  "밤의 길 1": { lv: 294, exp: 5023491, spawn: 40, force: 700, reg: "탈라하트" },
  "밤의 길 2": { lv: 294, exp: 5023491, spawn: 40, force: 700, reg: "탈라하트" },
  "밤의 길 3": { lv: 294, exp: 5023491, spawn: 40, force: 700, reg: "탈라하트" },
  "밤의 길 4": { lv: 294, exp: 5023491, spawn: 40, force: 700, reg: "탈라하트" },
  "환영의 길 1": { lv: 294, exp: 5023491, spawn: 40, force: 700, reg: "탈라하트" },
  "환영의 길 2": { lv: 294, exp: 5023491, spawn: 40, force: 700, reg: "탈라하트" },
  "환영의 길 3": { lv: 294, exp: 5023491, spawn: 40, force: 700, reg: "탈라하트" },
  "환영의 길 4": { lv: 294, exp: 5023491, spawn: 40, force: 700, reg: "탈라하트" },
  "지하 1층": { lv: 295, exp: 5643220, spawn: 40, force: 740, reg: "기어드락" },
  "지하 2층 1구역": { lv: 295, exp: 5643220, spawn: 40, force: 740, reg: "기어드락" },
  "지하 2층 2구역": { lv: 295, exp: 5643220, spawn: 40, force: 740, reg: "기어드락" },
  "지하 3층 1구역": { lv: 296, exp: 5711948, spawn: 40, force: 740, reg: "기어드락" },
  "지하 3층 2구역": { lv: 296, exp: 5711948, spawn: 40, force: 740, reg: "기어드락" },
  "지하 4층": { lv: 296, exp: 5711948, spawn: 40, force: 740, reg: "기어드락" },
  "로봇 창고 1": { lv: 297, exp: 5781080, spawn: 40, force: 770, reg: "기어드락" },
  "로봇 창고 2": { lv: 297, exp: 5781080, spawn: 40, force: 770, reg: "기어드락" },
  "로봇 창고 3": { lv: 297, exp: 5781080, spawn: 40, force: 770, reg: "기어드락" },
  "로봇 창고 4": { lv: 297, exp: 5781080, spawn: 40, force: 770, reg: "기어드락" },
  "로봇 창고 5": { lv: 298, exp: 5842650, spawn: 40, force: 770, reg: "기어드락" },
  "로봇 창고 6": { lv: 298, exp: 5842650, spawn: 40, force: 770, reg: "기어드락" },
  "로봇 창고 7": { lv: 298, exp: 5842650, spawn: 40, force: 770, reg: "기어드락" },
  "로봇 창고 8": { lv: 298, exp: 5842650, spawn: 40, force: 770, reg: "기어드락" },
  "고브의 작업실 1": { lv: 299, exp: 5912186, spawn: 40, force: 810, reg: "기어드락" },
  "고브의 작업실 2": { lv: 299, exp: 5912186, spawn: 40, force: 810, reg: "기어드락" },
  "고브의 작업실 3": { lv: 299, exp: 5912186, spawn: 40, force: 810, reg: "기어드락" },
  "고브의 작업실 4": { lv: 299, exp: 5912186, spawn: 40, force: 810, reg: "기어드락" },
  "고브의 작업실 5": { lv: 299, exp: 5912186, spawn: 40, force: 810, reg: "기어드락" },
  "고브의 작업실 6": { lv: 299, exp: 5912186, spawn: 40, force: 810, reg: "기어드락" },
  "고브의 작업실 7": { lv: 299, exp: 5912186, spawn: 40, force: 810, reg: "기어드락" },
  "고브의 작업실 8": { lv: 299, exp: 5912186, spawn: 40, force: 810, reg: "기어드락" },
  "오리엔스 뒤안길 1": { lv: 300, exp: 11964295, spawn: 40, force: 850, reg: "울티마 폴리스" },
  "오리엔스 뒤안길 2": { lv: 300, exp: 11964295, spawn: 40, force: 850, reg: "울티마 폴리스" },
  "오리엔스 뒤안길 3": { lv: 300, exp: 11964295, spawn: 40, force: 850, reg: "울티마 폴리스" },
  "오리엔스 중심가 1": { lv: 300, exp: 11964295, spawn: 40, force: 850, reg: "울티마 폴리스" },
  "오리엔스 중심가 2": { lv: 300, exp: 11964295, spawn: 40, force: 850, reg: "울티마 폴리스" },
  "오리엔스 중심가 3": { lv: 300, exp: 11964295, spawn: 40, force: 850, reg: "울티마 폴리스" },
  "칼리고 나루터 1": { lv: 301, exp: 12104986, spawn: 40, force: 880, reg: "울티마 폴리스" },
  "칼리고 나루터 2": { lv: 301, exp: 12104986, spawn: 40, force: 880, reg: "울티마 폴리스" },
  "칼리고 나루터 3": { lv: 301, exp: 12104986, spawn: 40, force: 880, reg: "울티마 폴리스" },
  "칼리고 상점가 1": { lv: 302, exp: 12246162, spawn: 40, force: 880, reg: "울티마 폴리스" },
  "칼리고 상점가 2": { lv: 302, exp: 12246162, spawn: 40, force: 880, reg: "울티마 폴리스" },
  "칼리고 상점가 3": { lv: 302, exp: 12246162, spawn: 40, force: 880, reg: "울티마 폴리스" },
  "비아노스 상부 궤도 1": { lv: 303, exp: 12371728, spawn: 40, force: 900, reg: "울티마 폴리스" },
  "비아노스 상부 궤도 2": { lv: 303, exp: 12371728, spawn: 40, force: 900, reg: "울티마 폴리스" },
  "비아노스 상부 궤도 3": { lv: 303, exp: 12371728, spawn: 40, force: 900, reg: "울티마 폴리스" },
  "비아노스 하부 궤도 1": { lv: 303, exp: 12371728, spawn: 40, force: 900, reg: "울티마 폴리스" },
  "비아노스 하부 궤도 2": { lv: 303, exp: 12371728, spawn: 40, force: 900, reg: "울티마 폴리스" },
  "비아노스 하부 궤도 3": { lv: 303, exp: 12371728, spawn: 40, force: 900, reg: "울티마 폴리스" },
  "생명의 탑 중층 1": { lv: 304, exp: 12514401, spawn: 40, force: 920, reg: "울티마 폴리스" },
  "생명의 탑 중층 2": { lv: 304, exp: 12514401, spawn: 40, force: 920, reg: "울티마 폴리스" },
  "생명의 탑 중층 3": { lv: 304, exp: 12514401, spawn: 40, force: 920, reg: "울티마 폴리스" },
  "생명의 탑 중층 4": { lv: 304, exp: 12514401, spawn: 40, force: 920, reg: "울티마 폴리스" },
  "생명의 탑 중층 5": { lv: 304, exp: 12514401, spawn: 40, force: 920, reg: "울티마 폴리스" },
  "생명의 탑 중층 6": { lv: 304, exp: 12514401, spawn: 40, force: 920, reg: "울티마 폴리스" },
};
var GRAN = [
  { lo: 260, hi: 265, rew: ["260"], grants: "261·263 솔 에르다 1개 · 262·264 솔 에르다 조각 20개", min: "1업 약 20~32소재 (1소재당 약 3.2~4.9%)", days: "오픈 당일(12/17)", region: "세르니움", main: "왕립 도서관 제1구역", mob: "몹 Lv.261", mobLv: 261, mobExp: 1750290, spawn: 34, force: "어센틱 30", janus: 1,
    sym: "세르니움", emo: "🏰",
    alts: ["해변 암석 지대 3 (30)", "왕립 도서관 제4구역 (30)", "해변 암석 지대 4 (30)"],
    memo: "262부터 불타는 세르니움 · <b>짝수만</b> 뛰기(260→262→264) · 쿠폰·비약·사우나 <b>0</b> (예외: 260 아케인스톤 100억용 <b>4배 쿠폰 1장</b>만)", gwMemo: "262부터 불타는 세르니움 · <b>짝수만</b> 뛰기(260→262→264) · 어센틱포스 30부터" },
  { lo: 266, hi: 269, rew: ["265"], grants: "266·268 솔 에르다 2개 · 267·269 솔 에르다 조각 30개", min: "1업 약 20~23소재 (1소재당 약 4.3~4.9%)", days: "오픈 당일(12/17)", region: "호텔 아르크스", main: "종착지 없는 횡단열차 6", mob: "몹 Lv.269", mobLv: 269, mobExp: 2174274, spawn: 38, force: "어센틱 100", janus: 1,
    sym: "아르크스", emo: "🎬",
    alts: ["낭만이 저무는 자동차 극장 3 (70)", "무법자들이 지배하는 황야 4 (70)"],
    memo: "<b>200→266을 오픈 당일에</b> 끝내기 · 포스 70이면 <b>무법자들이 지배하는 황야 4</b>부터", gwMemo: "아르크스 어센틱포스 70~100 · 포스 100부터 횡단열차 6" },
  /* ── Lv.270~274 오디움 — 버닝 BEYOND 2레벨 단위 (270~271 → 272~273 → 274) ── */
  { lo: 270, hi: 271, rew: ["270"], grants: "271 솔 에르다 2개", min: "1업 약 39~42소재 (1소재당 약 2.4~2.5%)", days: "일퀘·몬스터파크·블루베리 합치면 2~4일차(추정)", region: "오디움", main: "점령당한 골목 4", mob: "몹 Lv.271", mobLv: 271, mobExp: 2481337, spawn: 39, force: "어센틱 160", janus: 1,
    sym: "오디움", emo: "🧪",
    alts: ["점령당한 골목 3 (160)", "점령당한 골목 2 (160)", "점령당한 골목 1 (160)"],
    low: ["성문으로 가는 길 4 (130)", "성문으로 가는 길 5 (130)"],
    memo: "<b>270·272·274 사냥 블록</b> — 쿠폰·도핑 여기에 몰아쓰기", gwMemo: "<b>270·272·274 사냥 블록</b> · 오디움 어센틱포스 160~200" },
  { lo: 272, hi: 273, rew: [], grants: "272 솔 에르다 조각 40개 · 273 솔 에르다 2개", min: "1업 약 39~44소재 (1소재당 약 2.3~2.6%)", days: "", region: "오디움", main: "잠긴 문 뒤 실험실 3", mob: "몹 Lv.274", mobLv: 274, mobExp: 2582906, spawn: 39, force: "어센틱 200", janus: 1,
    sym: "오디움", emo: "🧪",
    alts: ["잠긴 문 뒤 실험실 4 (200)", "잠긴 문 뒤 실험실 2 (200)"],
    low: ["볕 드는 실험실 1 (180)", "점령당한 골목 4 (160)", "성문으로 가는 길 5 (130)"],
    memo: "어센틱 <b>200</b>이면 <b>잠긴 문 뒤 실험실 3·4</b>(몹 Lv.274)가 메인 · 200 미만이면 포스에 맞춰 아래가 메인", gwMemo: "어센틱 200부터 <b>잠긴 문 뒤 실험실 3·4</b>(몹 Lv.274)" },
  { lo: 274, hi: 274, rew: [], grants: "274 솔 에르다 조각 40개", min: "1업 약 39~41소재 (1소재당 약 2.4~2.5%)", days: "", region: "오디움", main: "잠긴 문 뒤 실험실 3", mob: "몹 Lv.274", mobLv: 274, mobExp: 2582906, spawn: 39, force: "어센틱 200", janus: 1,
    sym: "오디움", emo: "🧪",
    alts: ["잠긴 문 뒤 실험실 4 (200)", "잠긴 문 뒤 실험실 2 (200)"],
    low: ["볕 드는 실험실 1 (180)", "점령당한 골목 4 (160)", "성문으로 가는 길 5 (130)"],
    memo: "<b>Lv.274 사냥 블록</b> — 몹 Lv.274 <b>잠긴 문 뒤 실험실 3·4</b>가 ±0 보정 · 274 이후 착지 레벨은 추정", gwMemo: "<b>Lv.274</b> — 몹 Lv.274 <b>잠긴 문 뒤 실험실 3·4</b>" },
  /* ── Lv.275~279 도원경 — 275~276 → 277~278 → 279 ── */
  { lo: 275, hi: 276, rew: ["275"], grants: "276 솔 에르다 2개", min: "1업 약 70~81소재 (1소재당 약 1.2~1.4%)", days: "상급 EXP 쓰면 1~2주 안(추정)", region: "도원경", main: "빛이 약한 여름 5", mob: "몹 Lv.276", mobLv: 276, mobExp: 2939616, spawn: 39, force: "어센틱 260", janus: 1,
    sym: "도원경", emo: "🌅",
    alts: ["빛이 약한 여름 4 (260)", "빛이 약한 여름 2 (260)"],
    low: ["생기가 돌아오는 봄 1 (230)", "잠긴 문 뒤 실험실 4 (200)", "잠긴 문 뒤 실험실 2 (200)"],
    memo: "상급 EXP 남으면 여기서 · 사우나는 282·284까지", gwMemo: "도원경 어센틱포스 260~300 · 일퀘 심볼 위주" },
  { lo: 277, hi: 278, rew: [], grants: "277 솔 에르다 조각 60개 · 278 솔 에르다 2개", min: "1업 약 82~95소재 (1소재당 약 1.1~1.2%)", days: "", region: "도원경", main: "참혹한 흔적의 겨울 2", mob: "몹 Lv.278", mobLv: 278, mobExp: 3017988, spawn: 39, force: "어센틱 300", janus: 1,
    sym: "도원경", emo: "🌅",
    alts: ["참혹한 흔적의 겨울 1 (300)"],
    low: ["빛이 약한 여름 5 (260)", "빛이 약한 여름 4 (260)", "빛이 약한 여름 2 (260)"],
    memo: "어센틱 <b>300</b>이면 몹 Lv.278 <b>참혹한 흔적의 겨울 2</b>가 메인 · 280이면 가을 3, 260이면 여름 5", gwMemo: "어센틱 300부터 <b>참혹한 흔적의 겨울 2</b>(몹 Lv.278)" },
  { lo: 279, hi: 279, rew: [], grants: "279 솔 에르다 조각 60개", min: "1업 약 99~105소재 (1소재당 약 0.96~1.01%)", days: "", region: "도원경", main: "참혹한 흔적의 겨울 2", mob: "몹 Lv.278", mobLv: 278, mobExp: 3017988, spawn: 39, force: "어센틱 300", janus: 1,
    sym: "도원경", emo: "🌅",
    alts: ["참혹한 흔적의 겨울 1 (300)"],
    low: ["빛이 약한 여름 5 (260)", "빛이 약한 여름 4 (260)", "빛이 약한 여름 2 (260)"],
    memo: "275 착지 · 279→280 비약 트리거는 <b>추정</b> · 몹 Lv.278 <b>겨울 2</b>가 +1 보정", gwMemo: "279 — 몹 Lv.278 <b>참혹한 흔적의 겨울 2</b>" },
  /* ── Lv.280~284 아르테리아 — 280~281 → 282~283 → 284 ── */
  { lo: 280, hi: 281, rew: ["280"], grants: "280 솔 에르다 2개 · 281 조각 60개+선택 어센틱 100개", min: "1업 약 183~194소재 (1소재당 약 0.52~0.55%)", days: "사냥·일퀘·농장 합치면 2주차 안(추정) · 12/30 23:59 크림슨 마감", region: "아르테리아", main: "최하층 통로 2", mob: "몹 Lv.282", mobLv: 282, mobExp: 3524768, spawn: 40, force: "어센틱 360", janus: 1,
    sym: "아르테리아", emo: "🏗️",
    alts: ["최하층 통로 1 (360)"],
    low: ["동쪽 외곽지역 (330)", "서쪽 외곽지역 (330)"],
    memo: "Lv.280~284 구간 · <b>사우나 패스분 2장(무료)~14장(EXP 패스)은 282·284</b> · 코인샵 30장은 코인 계획 뒤 남을 때만(합계 최대 44장) · 284 비약 → 285<br>· <b>크림슨 메카베리 수령은 12/30 23:59</b> (12/31 02:00 만료) — 280을 못 넘으면 챌섭에서는 받지 못하고 <b>본섭 캐릭터로 수령</b>해요", gwMemo: "Lv.280~284 구간 · 아르테리아 어센틱포스 330~400" },
  { lo: 282, hi: 283, rew: [], grants: "282 솔 에르다 3개+선택 어센틱 100개 · 283 조각 100개+선택 어센틱 200개", min: "1업 약 203~235소재 (1소재당 약 0.43~0.49%)", days: "", region: "아르테리아", main: "최하층 통로 2", mob: "몹 Lv.282", mobLv: 282, mobExp: 3524768, spawn: 40, force: "어센틱 360", janus: 1,
    sym: "아르테리아", emo: "🏗️",
    alts: ["최하층 통로 1 (360)"],
    low: ["동쪽 외곽지역 (330)", "서쪽 외곽지역 (330)"],
    memo: "몹 Lv.282 <b>최하층 통로 2</b> · 어센틱 400이면 <b>최상층 통로 2·4</b>(몹 Lv.284)도 선택", gwMemo: "282~283 — 몹 Lv.282 <b>최하층 통로 2</b>" },
  { lo: 284, hi: 284, rew: ["284"], grants: "", min: "1업 약 239~252소재 (1소재당 약 0.40~0.42%)", days: "", region: "아르테리아", main: "최상층 통로 2", mob: "몹 Lv.284", mobLv: 284, mobExp: 3614278, spawn: 40, force: "어센틱 400", janus: 1,
    sym: "아르테리아", emo: "🏗️",
    alts: ["최상층 통로 4 (400)", "최상층 통로 1 (400)"],
    low: ["최하층 통로 4 (360)", "최하층 통로 2 (360)"],
    memo: "284 — 몹 Lv.284 <b>최상층 통로 2·4</b> · 284→285 비약 트리거(추정)", gwMemo: "284 — 몹 Lv.284 <b>최상층 통로 2·4</b>" },
  /* ── Lv.285~304 카르시온 → 탈라하트 → 기어드락 → 울티마 폴리스 (v168: 285+ 맵 배치도·추천맵 전부 포함) ── */
  { lo: 285, hi: 289, rew: [], grants: "", min: "1업 약 425~714소재 (1소재당 약 0.14~0.24%)", days: "일퀘 함께 하면 3~5주차(추정)", region: "카르시온", main: "잔잔한 해안가 2", mob: "몹 Lv.286", mobLv: 286, mobExp: 4110304, spawn: 40, force: "어센틱 430", janus: 1,
    sym: "카르시온", emo: "🪸",
    alts: ["거대 산호 군락 2 (430)", "어둠이 내리는 나무줄기 3 (460)", "숨이 멎어드는 동굴 4 (500)"],
    memo: "285레벨 미션·그랜드마스터 구간 · <b>배치도 버튼을 누르면 최신 배치도</b>가 떠요", gwMemo: "카르시온 어센틱포스 430~500 · 일퀘로 포스 따라가기" },
  { lo: 290, hi: 294, rew: [], grants: "", min: "1업 약 700~1,100소재 (추정)", days: "", region: "탈라하트", main: "재와 침묵의 땅 2", mob: "몹 Lv.290", mobLv: 290, mobExp: 4793318, spawn: 40, force: "어센틱 630", janus: 1,
    sym: "탈라하트", emo: "🔥",
    alts: ["재와 침묵의 땅 1 (630)", "재와 침묵의 땅 3 (630)", "밤의 길 1 (700)"],
    low: ["섭리와 운명의 전쟁터 3 (660)"],
    memo: "290부터 <b>한계 수련</b> 시작 · 몹 Lv.294 <b>밤의 길·환영의 길</b>은 포스 700 · <b>배치도 버튼을 누르면 최신 배치도</b>가 떠요", gwMemo: "탈라하트 어센틱포스 630~700 · 일퀘로 포스 따라가기" },
  { lo: 295, hi: 299, rew: [], grants: "", min: "1업 약 1,100~1,500소재 (추정)", days: "", region: "기어드락", main: "지하 1층", mob: "몹 Lv.295", mobLv: 295, mobExp: 5643220, spawn: 40, force: "어센틱 740", janus: 1,
    sym: "기어드락", emo: "⚙️",
    alts: ["지하 2층 1구역 (740)", "지하 2층 2구역 (740)", "고브의 작업실 2 (810)"],
    low: ["로봇 창고 3 (770)"],
    memo: "기어드락 어센틱포스 740~810 · <b>배치도 버튼을 누르면 최신 배치도</b>가 떠요", gwMemo: "기어드락 어센틱포스 740~810 · 일퀘로 포스 따라가기" },
  { lo: 300, hi: 304, rew: [], grants: "", min: "1업 약 1,500~2,000소재 (추정)", days: "", region: "울티마 폴리스", main: "오리엔스 뒤안길 1", mob: "몹 Lv.300", mobLv: 300, mobExp: 11964295, spawn: 40, force: "어센틱 850", janus: 1,
    sym: "울티마 폴리스", emo: "🏛️",
    alts: ["오리엔스 중심가 3 (850)", "칼리고 나루터 1 (880)", "생명의 탑 중층 6 (920)"],
    low: ["비아노스 하부 궤도 2 (900)"],
    memo: "울티마 폴리스 어센틱포스 850~920 · <b>배치도 버튼을 누르면 최신 배치도</b>가 떠요", gwMemo: "울티마 폴리스 어센틱포스 850~920 · 일퀘로 포스 따라가기" },
  { lo: 305, hi: 999, rew: [], grants: "", min: "", days: "", region: "울티마 폴리스", main: "생명의 탑 중층 6", mob: "몹 Lv.304", mobLv: 304, mobExp: 12514401, spawn: 40, force: "어센틱 920", janus: 1,
    sym: "울티마 폴리스", emo: "🏛️",
    alts: ["생명의 탑 중층 5 (920)", "생명의 탑 중층 2 (920)", "칼리고 상점가 3 (880)"],
    memo: "지금 공개된 최고 레벨 사냥터는 <b>몹 Lv.304(울티마 폴리스)</b>까지예요", gwMemo: "몹 Lv.304(울티마 폴리스)가 최고 레벨 사냥터예요" }
];

/* ── 데이터: 농장 2종 (황금 딸기는 제외 — 2026-12-16 지시 #80629) ────── */
var FARMS = [
  { id: "t2_farm2", name: "블루베리 농장", tag: "260~350 미만 · 30분 · 1회 71%(260)~0.20%(299)", cls: "blue", emo: "🫐", icon: "blueberry_farm", lo: 260, hi: 350,
    desc: "패스 <b>블루베리 농장 입장권</b>으로 입장 · 30분 · <b>260레벨 이상 350레벨 미만</b>(제로는 챕터2)<br>· 1회 경험치 = 그 레벨 필요 경험치의 <b>260~264 71~72% · 265~269 62~63% · 270~274 32%대 · 275~279 13~18% · 280~284 5.2~7.3% · 285~299 0.2~2.6%</b><br>· 추가 경험치·멀티킬 <b>미적용</b>(챌린저스 비기너 1.5배 포함) · 285+는 284와 같은 경험치(2,576,257,358,400) · <b>270~284 전용 아님</b>" },
  { id: "t2_farm3", name: "크림슨 메카베리 농장", tag: "280레벨 이상 사용 · 수령 12/30 23:59 · 만료 12/31 02:00", cls: "red", emo: "🍒", icon: "mecha_berry_farm", lo: 280, hi: 350,
    desc: "<b>수령 마감 12/30 23:59 · 12/31 02:00 만료</b> · <b>280~299</b> 사용 가능(280레벨 이상 300레벨 미만)<br>· 12/30 23:59까지 280 못 찍으면 <b>본섭 캐릭으로 수령</b>" }
];

/* ── 데이터: 패스 풀매수 기준 VIP 사우나 · 상급 EXP 교환권 ────────────
   근거
    · 챌린저스 패스 보상표(시즌5 = 1.2.422 본섭 · 12/17 적용) — 무료/EXP/프리미엄 각 30Lv
      무료: Lv.10·20 사우나 1장씩 / Lv.22·27 상급 EXP 100씩 · Lv.30 2,000
      EXP : Lv.2·7·12·17·22·27 사우나 2장씩 / Lv.4·9·14·19·24·29 상급 EXP 1,000씩
      프리미엄: 두 품목 없음(경쿠 4배·심볼·큐브만)
      시즌5 챌린저스 가이드
    · 윈터 카운트다운 선물(11/19 업데이트 공지) — 2·7·12회 사우나 2장(합 6) /
      3·8회 상급 EXP 1,000 + 13회 2,000(합 4,000). 사우나는 12/16 23:59, EXP 는 12/17 02:00 사용 마감
      https://maplestory.nexon.com/News/Update/816
    · 상급 챌린저스 코인샵 — VIP 사우나 이용권 5코인 · 30장(150코인)
    · 챌린저스 패스 판매 종료 — 2027-03-17(수) 23:50 · 260+ · EXP 패스 19,800 캐시 → 프리미엄 패스 19,800 캐시(EXP 패스 사용 후)
      EXP 패스 핵심 버프: 일반 몬스터 데미지 +200% · 추가 경험치 획득량 +20% · 블루베리 입장권 24장(무료 1장)
    · 챌린저스 서플라이 — 상급 EXP 교환권 1만점당 6개 · 주 최대 7,200 · 13주 93,600
      이벤트 적립 12/17~2027-03-17 23:59 / 서플라이 수령 12/17~3/24 23:59 (3/18 0시부터는 일반 월드 이벤트 리스트에서만)
      → 시즌 중에는 챌섭 UI [서플라이] 탭에서 매주 받아 쓸 수 있음
*/
var PASS_SRC = [
  { name: "무료(기본) 패스 30Lv", tag: "챌섭 O · 무료", tone: "in",
    sauna: 2, saunaAt: "Lv.10 · 20 각 1장",
    exp: 2200, expAt: "Lv.22 · 27 각 100 + Lv.30 2,000",
    when: "패스 30Lv 달성 후 · 주 5Lv 한도라 6주(1/28경)에 완성 · 블루베리 입장권 1장" },
  { name: "EXP 패스 30Lv", tag: "19,800 캐시 · 판매 종료 3/17 23:50", tone: "in",
    sauna: 12, saunaAt: "Lv.2·7·12·17·22·27 각 2장",
    exp: 6000, expAt: "Lv.4·9·14·19·24·29 각 1,000",
    when: "260+ · 무료 패스와 같은 레벨 · 일반 몬스터 데미지 +200% · 추가 경험치 +20% · 블루베리 입장권 24장" },
  { name: "프리미엄 패스 30Lv", tag: "19,800 캐시 · 판매 종료 3/17 23:50 · EXP 패스 사용 후", tone: "zero",
    sauna: 0, saunaAt: "없음",
    exp: 0, expAt: "없음 (경쿠 4배·심볼·큐브만)",
    when: "EXP 패스를 사용한 경우에만 구매 가능(EXP 먼저 → 프리미엄) · 두 품목은 프리미엄에 들어오지 않음" },
  { name: "상급 챌린저스 코인샵", tag: "챌섭 O", tone: "in",
    sauna: 30, saunaAt: "5코인 × 30장 = 150코인",
    exp: 0, expAt: "판매 없음",
    when: "시즌 중 사용 · VIP 사우나는 282·284 병목에 · 코인은 필수템 뒤에" },
  { name: "윈터 카운트다운 선물", tag: "본섭만", tone: "out",
    sauna: 6, saunaAt: "2·7·12회 각 2장",
    exp: 4000, expAt: "3·8회 각 1,000 + 13회 2,000",
    when: "챌섭 개설 전 수령 · 사우나 12/16 23:59 · EXP 12/17 02:00 마감" },
  { name: "챌린저스 서플라이", tag: "챌섭 O · 주간 적립", tone: "in",
    sauna: 0, saunaAt: "없음",
    exp: 93600, expAt: "1만점당 6개 · 주 최대 7,200 · 13주 93,600",
    when: "이벤트 적립 12/17~3/17 23:59 · 서플라이 수령 12/17~3/24 23:59 (3/18 0시부터 일반 월드에서만) · 시즌 중 챌섭 UI [서플라이] 탭에서 매주 수령" }
];

/* ── 데이터: 가성비 사냥 도핑 (한 줄 뱃지) ─────────────────────────── */
var DOPE = [
  { label: "챌섭 1.5배", group: "buffs", key: "챌섭1.5배", emo: "🍁", grp: "always" },
  { label: "하이퍼스탯", group: "buffs", key: "하이퍼스탯", emo: "📊", grp: "always" },
  { label: "D.Va 가동", group: "buffs", key: "D.Va가동", emo: "🤖", grp: "always" },
  { label: "경쿠 3배", group: "buffs", key: "경쿠3배", emo: "🎟️", grp: "use" },
  { label: "익스골드", group: "buffs", key: "익스골드", emo: "💰", grp: "use" },
  { label: "경축비", group: "buffs", key: "경축비", emo: "🥤", grp: "use" },
  { label: "반빨별", group: "buffs", key: "반빨별", emo: "⭐", grp: "use" },
  { label: "경뿌 / MVP", group: "buffs", key: "mvp", emo: "📣", grp: "use" },
  { label: "룬", group: "buffs", key: "룬", emo: "🔮", grp: "use" },
  { label: "룬의 경험", group: "buffs", key: "룬의경험", emo: "🔮", grp: "use" },  /* v146 — V매트릭스 특수 코어: 룬 발동 시 20초 경험치 획득량 +50% */
  { label: "쓸심", group: "buffs", key: "쓸심", emo: "✨", grp: "use" },
  { label: "정펜 / 준정펜", group: "buffs", key: "정펜", emo: "💠", grp: "use" }
];
/* 챌섭은 본섭 유니온·링크와 연동되지 않는다(챌섭 안 캐릭터끼리만 적용) → 본섭에서 옮겨 오는 효과로 보고 위 목록에서 뺐다 (v131 정정) */
var DOPE_GROUPS = [
  { key: "always", label: "상시" },
  { key: "use", label: "쓸 때만" }
];

/* ── 레벨 필터 — 조회된 레벨보다 이미 지난 구간은 그리지 않는다 ─────────── */
function lvKnown(ctx) {
  if (ctx && typeof ctx.lv === "number" && ctx.lv) return true;
  var d = dataOf(ctx);
  return !!(d && Number(d.level));
}
/* hi = 그 구간의 끝 레벨. 내 레벨이 hi를 넘었으면 지난 구간이다 */
function keepBand(ctx, hi) {
  if (!lvKnown(ctx)) return true;
  return levelOf(ctx) <= hi;
}
/* STEP 하나를 통째로 숨길지 — 그 STEP 의 끝 레벨을 넘겼으면 숨긴다 */
function stepShown(ctx, hi) { return keepBand(ctx, hi); }
/* 실제 캐릭터를 조회했는지 — 미조회 프리뷰(lv 기본 200)와 구분한다 (#80759) */
function hasChar(ctx) {
  var d = dataOf(ctx);
  return !!(d && d.ok !== false && Number(d.level) > 0);
}
function isNow(ctx, lo, hi) {
  if (!lvKnown(ctx)) return false;
  var lv = levelOf(ctx);
  return lv >= lo && lv <= hi;
}

/* ── 레벨 → 현재 구간 ───────────────────────────────────────────────── */
function allStages() {
  var out = [], i;
  for (i = 0; i < ARK.length; i++) out.push(ARK[i]);
  for (i = 0; i < GRAN.length; i++) out.push(GRAN[i]);
  return out;
}
function stageOf(lv) {
  var s = allStages(), i;
  for (i = 0; i < s.length; i++) if (lv >= s[i].lo && lv <= s[i].hi) return s[i];
  if (lv < 200) return ARK[0];
  return s[s.length - 1];
}
function bandText(s) { return (s.hi >= 999) ? ("Lv." + s.lo + "+") : (s.lo === s.hi ? "Lv." + s.lo : ("Lv." + s.lo + "~" + s.hi)); }

/* ══════════════════════════════════════════════════════════════════
   0. 타임라인 부품 — STEP 헤더 · 레일 · 소제목
   ══════════════════════════════════════════════════════════════════ */
function subHead(title, right) {
  return '<div style="display:flex;align-items:baseline;gap:7px;flex-wrap:wrap;margin:12px 0 3px;'
    + 'padding-top:10px;border-top:1px solid rgba(239,68,68,.18)">'
    + '<span style="font-size:11px;font-weight:800;letter-spacing:-.01em;color:#ffd7d7">' + title + "</span>"
    + (right ? '<span style="font-size:9.5px;color:' + DIM2 + ';margin-left:auto;white-space:nowrap">' + right + "</span>" : "")
    + "</div>";
}

/* 200~260 사냥터 한 칸 */
function stageRow(ctx, s, idx, now) {
  var past = hasChar(ctx) && levelOf(ctx) > s.hi;
  var h = '<div style="display:grid;grid-template-columns:19px 28px minmax(0,1fr);gap:8px;'
    + "padding:10px 0;" + (past ? "opacity:.45;text-decoration:line-through;" : "") + (idx ? LINE : "") + '">'
    + '<span class="rn" style="width:19px;height:19px;margin-top:1px">' + (idx + 1) + "</span>"
    + icxBox(ctx, "symbols", s.sym, s.emo, 28, 7)
    + '<div style="min-width:0">'
    + '<div style="display:flex;align-items:baseline;gap:6px;flex-wrap:wrap">'
    + '<span style="font-size:13px;font-weight:700;letter-spacing:-.01em">' + esc(s.region) + "</span>"
    + '<span class="rlv" style="text-align:left">' + esc(bandText(s)) + "</span>"
    + (s.min ? '<span style="font-size:9.5px;font-weight:700;padding:2px 6px;border-radius:6px;background:#171717;border:1px solid #2f2f2f;color:#fda4af;white-space:nowrap">⏱ ' + esc(s.min) + "</span>" : "")
    + (now ? '<span class="nowtag">지금</span>' : "") + "</div>"
    + '<div style="font-size:12.5px;font-weight:700;color:#eef1f7;margin-top:3px;line-height:1.35">' + mapTitle(s.main) + "</div>"
    + (s.mob ? '<div class="rlv" style="text-align:left;font-weight:500;margin-top:2px">' + esc(s.mob) + "</div>" : "")
    + (s.force ? '<div class="rlv" style="text-align:left;font-weight:500;margin-top:1px">' + esc(s.force) + "</div>" : "")
    + "";
  if (s.alts && s.alts.length) {
    h += altsBlock(s.alts, !!s.janus, null, forceNum(s.force));
  }
  if (s.memo) h += '<div class="ir-s" style="margin-top:4px">' + s.memo + "</div>";
  h += "</div></div>";
  return h;
}

/* STEP 한 덩어리 — 아코디언(#80759). 체크는 헤더 한 개로 묶고, 조회했을 때 지금 구간만 펼쳐요. */
function stepWrap(ctx, icon, n, title, sub, now, body, future, ro) {
  var id = "step" + n;
  var stored = doneFn(ctx)(id);
  /* 아직 그 구간 레벨에 닿지 않았으면 «완료»로 보지 않는다 (v125)
     · 체크 키(step1~7)는 예전 화면·다른 레벨에서 그대로 남아 있어서, Lv.30 캐릭터에도
       275~279·285+ 구간이 완료로 떠 «내 캐릭터 상태»와 반대로 보였다
     · 저장값은 지우지 않는다 — 레벨이 그 구간에 닿으면 그대로 다시 완료로 보인다
       (사용자가 미리 눌러 둔 체크를 잃지 않게). 화면·헤더 숫자만 실제 진행에 맞춘다 */
  var done = stored && !future;
  var open = !!now && hasChar(ctx);         /* 미조회면 전부 접힘 */
  var h = '<details class="tlstep' + (now ? " now" : "") + (done ? " done" : "") + '"' + (open ? " open" : "") + '>'
    + '<summary><div class="tl-hd">'
    + '<span class="tl-ic">' + icon + "</span>"
    + '<span class="tl-l">'
    + '<span class="tl-l1">'
    + '<b class="tl-t">' + title + "</b>"
    + '<span class="pill lv" style="flex:none">레벨 STEP ' + n + "</span>"
    + (now ? '<span class="nowtag" style="flex:none">지금</span>' : (future ? '<span class="pill" style="flex:none;font-size:8px;padding:1px 4px">예정</span>' : ""))
    + "</span>"
    + (sub ? '<span class="tl-h2">' + sub + "</span>" : "")
    + "</span>"
    + '<span class="tl-r">'
    + '<span class="tl-ck" onclick="event.stopPropagation()">'
    /* 아직 닿지 않은 구간은 data-ck 를 달지 않는다 — 섹션 머리의 n/m(체크 집계)이
       저장값이 아니라 «지금 화면에서 누를 수 있는 체크»만 세도록 (v125)
       v136 — 이미 지난 구간(ro)은 본문만 보여 주는 «보기 전용»이에요. 체크를 달면 체크 집계 분모만 늘어난다 */
    + ((future || ro)
      ? '<input class="chk" type="checkbox" id="ck_' + esc(id) + '" disabled aria-label="' + (future ? "레벨 구간 완료(예정)" : "레벨 구간 완료(지난 구간 · 보기 전용)") + '">'
      : '<input class="chk" type="checkbox" id="ck_' + esc(id) + '" data-ck="' + esc(id) + '"' + (done ? " checked" : "")
        + " onchange=\"var b=this.closest('.tlstep');if(b)b.classList.toggle('done',this.checked)\">")
    + "</span>"
    + '<span class="tl-arr" aria-hidden="true"></span>'
    + "</span>"
    + "</div></summary>" + '<div class="tlbody">'
    + '<div class="tl-rail">' + body + "</div>"
    + "</div></details>";
  return h;
}

/* 육성로드맵 아코디언 CSS — 기존 카드 비주얼은 그대로, 머리만 접이식 (#80759 · #80874) */
var ROAD_STYLE_ID = "c5road-style";
var ROAD_CSS = [
  /* #80929 — STEP 하나가 골로 드러나는 다크 카드, 열림/접힘 동일 머리 모양 */
  ".tlstep{margin:0 0 8px;border:1px solid rgba(255,255,255,.09);border-radius:12px;",
  "background:rgba(255,255,255,.025);overflow:hidden}",
  /* 머리 클릭 = 펼침/접힘만. summary 를 flex 로 만들면 .tl-hd 가 내용 폭으로 줄어들어
     완료 체크박스가 머리 한가운데(= 제목 위)로 올라오고, 머리를 누르면 체크가 토글됐어요.
     index.html 과 같은 block + .tl-hd 100% 로 되돌린다 (#P0). */
  ".tlstep>summary{list-style:none;display:block;margin:0;padding:0;cursor:pointer;min-width:0}",
  ".tlstep>summary>.tl-hd{width:100%;min-width:0}",
  ".tlstep>summary::-webkit-details-marker{display:none}",
  ".tlstep.now{border-color:rgba(34,197,94,.42);background:rgba(34,197,94,.05)}",
  ".tlstep:first-of-type{margin-top:2px}",
  ".tl-ic{width:30px;height:30px;border-radius:9px;background:#111111;border:1px solid #292929;",
  "display:inline-flex;align-items:center;justify-content:center;font-size:15px;line-height:1;flex:none}",
  ".tl-l{flex:1 1 auto;min-width:0;display:block}",
  ".tl-l1{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0}",
  ".tl-t{min-width:0;font-size:13px;font-weight:800;letter-spacing:-.02em;line-height:1.3;color:#eef1f7}",
  ".tl-h2{display:block;font-size:11px;color:#8b93a6;line-height:1.4;margin-top:4px}",
  ".tl-r{flex:0 0 auto;display:flex;align-items:center;gap:8px}",
  ".tl-ck{display:inline-flex;align-items:center;justify-content:center;gap:4px;flex:none;padding:2px;",
  "min-width:30px;min-height:30px;cursor:pointer}",
  ".tlbody{padding:0 14px 12px;border-top:1px solid rgba(255,255,255,.06)}",
  ".tl-rail{border-left:" + RAIL + ";margin-left:2px;padding-left:11px;min-width:0;padding-top:9px}",
  ".tlrow{padding:9px 0;border-top:1px solid rgba(255,255,255,.05);min-width:0}",
  ".tlrow:first-child{border-top:0;padding-top:2px}",
  ".tlrow.hot{border-radius:10px;background:rgba(239,68,68,.09);padding:9px 10px;margin:3px 0;border-top:0}",
  ".tlr-t{font-size:13px;font-weight:600;color:#eef1f7;letter-spacing:-.01em;line-height:1.42;overflow-wrap:anywhere}",
  ".tlr-m{font-size:11px;color:#98a0b3;margin-top:4px;line-height:1.6;overflow-wrap:anywhere}",
  ".tlstep.done .tl-t{color:#8b93a6}",
  /* 완료(done) 상태에서도 **본문은 그대로 읽힌다** — index.html 의
     `.tlrow.done{opacity:.48}` · `.tlrow.done .tlr-t{line-through}` 를 덮어써요.
     (카르시온 어센틱포스 · 힐데 게이트 · 랭킹 조건 · 서플라이 · 리프 일정처럼 읽어야 하는
      문장이 취소선 + 낮은 불투명도로 거의 안 보이던 문제 · IMG_4749) */
  ".tlrow.done{opacity:1}",
  ".tlrow.done .tlr-t{text-decoration:none;color:#c9d0dd}",
  ".tlrow.done .tlr-m{color:#98a0b3}",
  ".tlstep.done .tlbody{opacity:1}",
  ".tlstep.done .tl-t{text-decoration:none}",
  /* 문단 사이 여백·줄간격 — 긴 안내문이 붙어 보이지 않게 */
  ".tlrow+.tlrow{padding-top:11px}",
  ".ir-s{margin-top:4px;line-height:1.62}",
  ".snote{line-height:1.62}",
  ".snote+.snote{margin-top:6px}",
  ".warnline{margin:8px 0 5px;line-height:1.62}",
  /* #81480 — 사냥 도구 긴 설명 접이식 ("📖 사용 팁") : 회색 아니운스 카드 하나처럼 가볍게 */
  ".tlstep.tip{margin:2px 0 9px;border-radius:9px;border-color:rgba(255,255,255,.06);background:#111111}",
  ".tlstep.tip>summary{padding:7px 9px;gap:6px}",
  ".tlstep.tip .tl-hd{padding:0;align-items:center}",
  ".tlstep.tip .tlbody{padding:0 10px 6px}",
  /* IMG_4750 — 아코디언을 열었을 때 첫 문장이 헤더에 붙어 보이지 않게 */
  ".tlstep.tip .tlbody>div{padding-top:12px}",
  ".tlstep.tip>summary{padding:8px 10px}",
  ".tlstep.tip[open]{background:#121212;border-color:rgba(255,255,255,.09)}",
  /* 36차 — 사냥 도구 타일 ⓘ 배지 강화 + 로드맵 기준 배너 */
  ".c5t-btn .c5t-info{top:3px!important;right:3px!important;width:16px!important;height:16px!important;font-size:12px!important;font-weight:700;line-height:1;display:inline-flex!important;align-items:center;justify-content:center;color:#cfd6e6!important;background:transparent!important;border:0!important;box-shadow:none!important;opacity:.92!important}",
  ".c5t-btn.is-sel .c5t-info{background:transparent!important;color:#ef4444!important;opacity:1!important}",
  ".c5t-cap{display:block;margin:7px 2px 0;font-size:10.5px!important;color:var(--dim);line-height:1.4;-webkit-text-size-adjust:100%}",
  /* 37차 — D.Va 인라인 SVG 는 width/height 가 없으면 타일을 뚫고 커진다 */
  ".c5t-ico{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;flex:none;overflow:hidden}",
  ".c5t-ico svg{width:24px!important;height:24px!important;max-width:24px;max-height:24px;display:block}",
  ".c5t-cap-i{display:inline-flex;align-items:center;justify-content:center;width:13px;height:13px;border:0;background:transparent;color:#98a0b3;font-size:8.5px;font-weight:800;vertical-align:-2px;margin-right:4px}",   /* v188 — 흰 원형 배경 제거(ⓘ 글자만) */
  ".c5road-basis{margin:2px 0 8px;padding:8px 10px;border-radius:10px;background:#131313;border:1px solid #2a2a2a;font-size:10.5px!important;color:#b7bfd1;line-height:1.45;-webkit-text-size-adjust:100%}",
  ".c5road-basis b{color:#ffd7d7}",
  ".c5road-brow{display:block;font-size:10.5px;color:#b7bfd1;line-height:1.45}",
  ".c5road-brow+.c5road-brow{margin-top:3px}",
  ".c5road-basis-sub{display:block;margin-top:3px;font-size:10.5px;color:#98a0b3}",
  ".c5r-potbox{margin-top:8px;padding:8px 10px;border-radius:9px;background:#111111;border:1px solid rgba(239,68,68,.2)}",
  ".c5r-potrow{display:grid;grid-template-columns:26px minmax(0,1fr);gap:8px;align-items:start;padding:6px 0;border-top:1px solid rgba(255,255,255,.05)}",
  ".c5r-potn{display:flex;align-items:center;gap:5px;flex-wrap:wrap;font-size:11px;font-weight:800;color:#ffd7d7}",
  ".c5r-potd{font-size:10px;color:#aeb6c8;line-height:1.5;margin-top:2px}",
  ".c5r-src{font-size:8.5px;padding:1px 5px;border-radius:999px;color:#c3cad8;border:1px solid #3b3b3b;background:#171717;font-weight:700}",
  ".c5r-farmbox{margin-top:8px;padding:8px 10px;border-radius:9px;background:#121212;border:1px solid #272727}",
  ".c5r-farmrow{display:grid;grid-template-columns:24px minmax(0,1fr);gap:7px;align-items:start;padding:5px 0;border-top:1px solid rgba(255,255,255,.05)}",
  ".c5r-goalcut{margin-top:8px;padding:7px 9px;border-radius:9px;background:#131313;border:1px solid rgba(239,68,68,.28);font-size:10px;color:#cfd6e6;line-height:1.5}",
  /* v168 — 지금 레벨 ±1레벨 추천 사냥터 목록 (젠 높은 순) */
  ".c5r-rec-head{display:flex;align-items:baseline;gap:6px;flex-wrap:wrap}",
  ".c5r-rec-head .mono{font-size:9.5px;letter-spacing:.14em;color:#fda4af;font-weight:700}",
  ".c5r-rec-sort{font-size:9px;font-weight:800;color:#0b1a16;background:#86efac;border-radius:999px;padding:2px 6px;white-space:nowrap}",
  ".c5r-reclist{margin-top:7px;border:1px solid rgba(255,255,255,.07);border-radius:10px;background:#121212;overflow:hidden}",
  ".c5r-recrow{display:flex;align-items:flex-start;gap:8px;padding:8px 9px;border-top:1px solid rgba(255,255,255,.05);min-width:0}",
  ".c5r-recrow:first-child{border-top:0}",
  ".c5r-recno{flex:none;width:19px;height:19px;margin-top:1px;border-radius:6px;background:#1c1c1c;border:1px solid #333;color:#fda4af;font-size:10px;font-weight:800;display:inline-flex;align-items:center;justify-content:center}",
  ".c5r-recname{display:flex;align-items:center;gap:5px;flex-wrap:wrap;font-size:13px;font-weight:800;letter-spacing:-.01em;line-height:1.35;min-width:0}",
  ".c5r-recmeta{font-size:10px;color:#98a0b3;margin-top:3px;line-height:1.5}",
  ".c5r-recmeta b{color:#eef1f7}",
  ".c5r-recwarn{font-size:9px;font-weight:800;padding:1px 5px;border-radius:6px;background:#2a1212;border:1px solid rgba(239,68,68,.45);color:#fecaca;white-space:nowrap}",
  ".c5r-recnone{font-size:9px;font-weight:700;padding:1px 5px;border-radius:6px;background:#171717;border:1px dashed #3a3a3a;color:#8b93a5;white-space:nowrap}",
  ".c5r-rec-none{font-size:11px;color:#98a0b3;line-height:1.5}"
].join("");

var HO_CSS = [
/* v268 — 사냥 세팅 최적화는 일반 <section> 정적 제목 줄(쉐브론·아코디언·클릭 접기 없음) · 바로 아래 다크 라운드 카드에 중앙 버튼 */
".c5ho-acc{border:0;border-radius:0;background:transparent;margin:10px 0 0;overflow:visible}",
".c5ho-hd{display:flex;align-items:center;gap:8px;min-width:0;padding:0 2px;margin:0 0 4px}",
".c5ho-ah{display:flex;align-items:center;gap:7px;flex-wrap:wrap;min-width:0;flex:1 1 auto}",
".c5ho-ah b{font-size:12px;font-weight:800;color:#eef1f7;letter-spacing:-.02em}",
".c5ho-as{font-size:10px;color:#8b93a6}",
".c5ho-bd{padding:8px 0 0;min-width:0}",
".c5ho{display:flex;flex-direction:column;gap:0;min-width:0}",
/* v260 — 다크 라운드 카드(#161616·#292929·14px·padding 10px 12px) 안 가운데에 [✨ 사냥 최적화 하기] · .c5p-btn-reco 와 동일 규격(padding 10px 22px · 13px · 800 · radius 7px · #ef4444) */
".c5ho-card{background:#161616;border:1px solid #292929;border-radius:14px;padding:10px 12px 0;box-shadow:inset 0 1px 0 rgba(255,255,255,.02);min-width:0}",
".c5ho-top{display:flex;align-items:center;justify-content:center;padding:8px 0 0;margin:2px 0 4px}",
".c5ho-go{background:linear-gradient(180deg,#3a1418,#221013);border:1px solid #ef4444;color:#ffe1e1;font-family:inherit;font-weight:800;border-radius:7px;font-size:13px;line-height:1.45;padding:10px 22px;height:auto;cursor:pointer;white-space:nowrap;display:inline-flex;align-items:center;justify-content:center}",
".c5ho-go:active{transform:translateY(1px)}",
/* v261 — 펼치면 상단 큰 버튼(.c5ho-top) hidden · 아코디언 하단 가운데에 검빨 다크 [최적화 하기] 33px 슬림 버튼 1개 */
".c5ho-top[hidden]{display:none}",
".c5ho-runbar{display:flex;justify-content:center;margin:2px 0 0}",
".c5ho-run{background:linear-gradient(180deg,#3a1418,#221013);border:1px solid #ef4444;color:#ffe1e1;font-family:inherit;font-weight:800;border-radius:8px;font-size:12.5px;line-height:1;padding:0 22px;height:33px;min-height:0;cursor:pointer;white-space:nowrap;display:inline-flex;align-items:center;justify-content:center}",
"#app .c5ho-run{height:33px!important;min-height:0!important}",
".c5ho-run:active{transform:translateY(1px)}",
/* v268 — 닫힘 상태에서는 morebar 자체 hidden · 펼친 상태에서만 우측 작은 [접기] */
".c5ho-morebar{display:flex;justify-content:flex-end;margin:0 0 2px}",
".c5ho-morebar[hidden]{display:none}",
".c5ho-more{background:transparent;border:1px solid #2e2e34;border-radius:999px;color:#9aa3b8;font-family:inherit;font-size:11px;font-weight:700;line-height:1;padding:0 11px;height:28px;min-height:0;cursor:pointer;white-space:nowrap}",
"#app .c5ho-more{height:28px!important;min-height:0!important}",
".c5ho-more:active{background:#1b1b1f}",
".c5ho-more[aria-expanded=\"true\"]{border-color:rgba(239,68,68,.5);color:#fecaca;background:rgba(239,68,68,.08)}",
".c5ho-detail{display:flex;flex-direction:column;gap:6px;min-width:0;margin-top:8px;padding:8px 0 8px;border-top:1px solid #242428}",
".c5ho-detail[hidden]{display:none}",
/* v259 인라인 체크박스 1줄 (테두리 박스 없음) */
".c5ho-cks{display:flex;align-items:center;gap:12px;flex-wrap:wrap;min-height:22px}",
".c5ho-ck{display:inline-flex;align-items:center;gap:5px;height:22px;min-height:22px;font-size:11.5px;font-weight:700;color:#c7cede;line-height:1;white-space:nowrap;cursor:pointer;margin:0}",
".c5ho-ck input{-webkit-appearance:none;appearance:none;width:14px;height:14px;min-width:0;min-height:0;margin:0;padding:0;border-radius:3px;border:1px solid #4b4b55;background:#141416;position:relative;flex:none;cursor:pointer}",
".c5ho-ck input:checked{background:#ef4444;border-color:#ef4444}",
".c5ho-ck input:checked::after{content:\"\";position:absolute;left:4px;top:1px;width:3px;height:7px;border:solid #fff;border-width:0 2px 2px 0;transform:rotate(42deg)}",
".c5ho-cond{font-size:10px;color:#9aa3b8;line-height:1.45;word-break:keep-all}",
".c5ho-cond b{color:#fecaca;font-weight:700}",
/* v259 입력 — 390px 3열 × 4행 초슬림 (26~28px) */
".c5ho-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}",
".c5ho-f{display:flex;flex-direction:column;gap:2px;min-width:0}",
".c5ho-f span{font-size:10px;color:#9aa3b8;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.15}",
".c5ho-in,.c5ho-cell{width:100%;min-width:0;box-sizing:border-box;background:#141416;border:1px solid #2e2e34;color:#f3f5fa;border-radius:7px;padding:0 7px;height:27px;font-family:inherit;font-size:11.5px;font-weight:800;text-align:right;font-variant-numeric:tabular-nums}",
".c5ho-in:focus,.c5ho-cell:focus{outline:none;border-color:#ef4444;box-shadow:0 0 0 1px rgba(239,68,68,.2)}",
/* v263 — 사냥 최적화도 섹션 카드 + 2열 그리드 + 유지/변경 위계(보스와 동일 규칙) */
".c5ho-secs{display:flex;flex-direction:column;gap:12px;min-width:0}",
".c5ho-legend{font-size:9.5px;color:#8b93a6;font-weight:700;line-height:1.2}",
".c5ho-tblwrap{display:flex;flex-direction:column;gap:8px;min-width:0;background:rgba(255,255,255,.025);border:1px solid rgba(255,255,255,.07);border-radius:10px;padding:10px 12px}",
".c5ho-tblwrap[hidden]{display:none}",
".c5ho-cap{display:flex;gap:6px;align-items:center}",
".c5ho-bdg{flex:none;min-width:0;font-size:10px;font-weight:800;border-radius:5px;padding:2px 6px;white-space:nowrap}",
".c5ho-bdg.old{background:rgba(239,68,68,.12);border:1px solid rgba(239,68,68,.4);color:#fda4af}",
".c5ho-bdg.new{background:rgba(34,197,94,.1);border:1px solid rgba(34,197,94,.4);color:#86efac}",
".c5ho-chint{margin-left:auto;font-size:9.5px;font-weight:700;color:#8b93a6;white-space:nowrap}",
".c5ho-unit{flex:none;font-size:9.5px;color:#8b93a6;font-weight:700}",
".c5ho-tbl{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px 10px;min-width:0}",
/* v267 — 옛 v263 flex 행 규칙 삭제(.c5ho-tr.same .c5ho-arw{display:none} 이 화살표를 지워 최적 pill 이 20px 칸에 들어가던 버그) */
".c5ho-th{flex:1 1 auto;min-width:0;font-size:10.5px;font-weight:700;color:#c7cede;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
".c5ho-out{flex:0 0 28px;width:28px;height:22px;display:flex;align-items:center;justify-content:center;padding:0 2px;border-radius:6px;background:transparent;border:1px solid transparent;font-size:11px;font-weight:800;color:#eef1f7;font-variant-numeric:tabular-nums;overflow:hidden}",
".c5ho-dlt{display:none;flex:none;align-items:center;justify-content:center;font-size:8.5px;font-weight:800;line-height:1;border-radius:999px;padding:2px 4px;background:rgba(239,68,68,.2);border:1px solid rgba(239,68,68,.4);color:#fecaca;font-variant-numeric:tabular-nums;white-space:nowrap}",
".c5ho-msg{font-size:11px;color:#fda4af;font-weight:700}",
".c5ho-msg:empty{display:none}",
".c5ho-res{display:flex;flex-direction:column;gap:4px;border:1px solid #4a2428;border-radius:8px;padding:6px 64px 6px 9px;background:#151518}",
".c5ho-rc{display:flex;align-items:baseline;justify-content:space-between;gap:8px}",
".c5ho-rc span{font-size:10.5px;color:#9aa3b8;font-weight:700}",
".c5ho-rc b{font-size:16px;font-weight:800;color:#fecaca;font-variant-numeric:tabular-nums}",
".c5ho-help{border:1px solid #26262b;border-radius:8px;background:#111113}",
".c5ho-help>summary{list-style:none;cursor:pointer;display:flex;align-items:center;gap:6px;padding:7px 9px;font-size:10.5px;font-weight:700;color:#9aa3b8}",
".c5ho-help>summary::-webkit-details-marker{display:none}",
".c5ho-hb{padding:0 10px 8px;font-size:10.5px;line-height:1.5;color:#8b93a6}",
".c5ho-na{font-size:11px;color:#fda4af;background:rgba(239,68,68,.08);border:1px solid rgba(239,68,68,.25);border-radius:8px;padding:8px 10px;line-height:1.45}",
    ".c5ho-na+ .c5ho-morebar{margin-top:12px}",
".c5ho-as{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}",
/* v261 — 프리셋 캡션 · 링크 최적화 5열 아이콘 그리드(maplescouter 링크 최적화 스타일 · 사냥·보스 공용 c5lk-*) */
".c5ho-pre{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:10px;color:#8b93a6;line-height:1.2}",
".c5ho-pre b{color:#fecaca;font-weight:800}",
".c5ho-pno{flex:none;font-size:9.5px;font-weight:800;color:#fecaca;background:rgba(239,68,68,.12);border:1px solid rgba(239,68,68,.35);border-radius:999px;padding:1px 6px;line-height:1.3;white-space:nowrap}",
".c5lk{display:flex;flex-direction:column;gap:7px;min-width:0;margin-top:0;background:rgba(255,255,255,.025);border:1px solid rgba(255,255,255,.07);border-radius:10px;padding:10px 12px}",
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
".c5lk-slim{display:flex;align-items:center;gap:6px;min-width:0;padding:4px 9px;border-radius:7px;background:rgba(255,255,255,.025);border:1px solid rgba(255,255,255,.06)}",
".c5lk-slim .c5lk-empty{padding:0;font-size:10px;font-weight:700;color:#8b93a6}",
".c5lk-chips{display:flex;flex-wrap:wrap;gap:3px}",
".c5lk-chip{font-size:9.5px;font-weight:700;border-radius:999px;padding:2px 6px;line-height:1.25;border:1px solid #2e2e34;color:#c7cede;background:#141416;white-space:nowrap}",
".c5lk-chip b{font-weight:800}",
".c5lk-chip.on{border-color:#ef4444;color:#ffe1e1;background:rgba(239,68,68,.16)}",
".c5lk-chip.off{border-color:rgba(239,68,68,.4);color:#fecaca;background:rgba(239,68,68,.06)}",
".c5lk-chip.none{color:#8b93a6;border-style:dashed}",
".c5lk-note{font-size:9.5px;color:#8b93a6;line-height:1.4}",
"@media(min-width:720px){.c5ho-f span{font-size:12px}.c5ho-in,.c5ho-cell,.c5ho-out{font-size:12.5px}.c5ho-th{font-size:12px}.c5ho-ck{font-size:12.5px}}",
/* v266 — IMG_5146·5147: [기존 | → | 최적] 3열 pill 비포·애프터 (보스 탭과 같은 규격)
   · 34px 균일 pill · 왼쪽 기존 기본 다크 · 오른쪽 최적은 바뀐 행만 검빨 글씨(#fca5a5) + 테두리 rgba(239,68,68,.55) + 증감 배지
   · 가운데 → 는 바뀐 행만 빨간 화살표 · 안 바뀐 행은 기본 다크/무채색 */
/* v267 — [기존 pill] [20px 여백] [최적 pill] 3열 · 섹션(테이블) 세로 정중앙에 화살표 1개만(무테 둥근 우향 쉐브론 · 바뀐 행 있으면 연빨강) */
".c5ho-tbl{position:relative;display:flex;flex-direction:column;gap:6px;min-width:0}",
".c5ho-tbl-ar{position:absolute;left:50%;top:50%;width:16px;height:16px;margin:-8px 0 0 -8px;display:block;color:#8b93a6;pointer-events:none}",
".c5ho-tbl-ar svg{display:block;width:16px;height:16px}",
".c5ho-tbl-ar.chg{color:#fca5a5}",
".c5ho-bahd{display:grid;grid-template-columns:minmax(0,1fr) 20px minmax(0,1fr);gap:6px;align-items:center;margin:0 0 1px;font-size:9.5px;font-weight:800;color:#8b93a6;line-height:1.2}",
".c5ho-bahd .old{justify-self:start;padding-left:3px}",
".c5ho-bahd .new{justify-self:start;padding-left:3px;color:#fca5a5}",
".c5ho-tr{display:grid;grid-template-columns:minmax(0,1fr) 20px minmax(0,1fr);grid-template-areas:none;align-items:center;gap:6px;min-width:0;height:34px;box-sizing:border-box;padding:0;border:0;background:transparent;border-radius:0}",
/* v267 — 기존 pill 은 1열 · 최적 pill 은 3열 고정(어떤 경우에도 20px 가운데 칸에 들어가지 않는다) */
".c5ho-tr>.c5ho-pill.old{grid-column:1;grid-row:1}",
".c5ho-tr>.c5ho-pill.new{grid-column:3;grid-row:1}",
".c5ho-pill{display:flex;align-items:center;gap:6px;min-width:0;height:34px;box-sizing:border-box;padding:0 11px;border-radius:8px;background:#161618;border:1px solid rgba(255,255,255,.075)}",
".c5ho-pill .c5ho-th{grid-area:auto;flex:1 1 auto;min-width:0;font-size:11.5px;font-weight:700;color:#c7cede;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.2}",
".c5ho-pill.old .c5ho-cell{grid-area:auto;flex:0 0 40px;width:40px;height:26px;box-sizing:border-box;padding:0 1px;border:1px solid transparent;border-radius:5px;background:transparent;color:#e2e8f0;font-weight:700;font-size:12.5px;text-align:right}",
".c5ho-pill.old .c5ho-cell:focus{outline:none;border-color:#ef4444;background:#101012;box-shadow:none}",
".c5ho-pill.new .c5ho-out{grid-area:auto;flex:0 0 auto;width:auto;min-width:16px;height:auto;padding:0;border:0;border-radius:0;background:transparent;display:inline-block;text-align:right;font-size:12.5px;font-weight:600;color:#e2e8f0;font-variant-numeric:tabular-nums;overflow:visible}",
".c5ho-pill.new .c5ho-out.chg{background:transparent;border:0;color:#fca5a5;font-weight:800}",
".c5ho-pill.new .c5ho-out.dim{color:#e2e8f0;font-weight:600}",
".c5ho-pill.new .c5ho-dlt{display:none;flex:none;align-items:center;justify-content:center;font-size:8.5px;font-weight:800;line-height:1;border-radius:999px;padding:2px 4px;background:rgba(239,68,68,.2);border:1px solid rgba(239,68,68,.4);color:#fecaca;font-variant-numeric:tabular-nums;white-space:nowrap}",
".c5ho-tr .c5ho-pill .c5ho-th{grid-area:auto;color:#c7cede}",
".c5ho-tr.chg-row .c5ho-pill.new{background:rgba(239,68,68,.10);border-color:rgba(239,68,68,.55)}",
".c5ho-tr.chg-row .c5ho-pill.new .c5ho-th{color:#fca5a5}",
".c5ho-tr.chg-row .c5ho-dlt{display:inline-flex}",
".c5ho-tr.same .c5ho-cell{flex-basis:40px;width:40px;border-color:transparent;background:transparent;color:#e2e8f0;font-weight:700;padding:0 1px}",
".c5ho-uem{font-size:10px;font-weight:700;color:#8b93a6;line-height:1.35;padding:5px 9px;border-radius:7px;background:rgba(255,255,255,.025);border:1px solid rgba(255,255,255,.06)}",
/* v265 — IMG_5141: 기존 링크 ↔ 최적 링크 사이 구분선·여백 */
".c5lk-hd[data-lk-sep=\"1\"]{margin-top:12px;padding-top:12px;border-top:1px solid rgba(255,255,255,0.07)}"
].join("");

function ensureRoadStyle() {
  try {
    var doc = root.document;
    if (!doc || !doc.createElement) return;
    if (doc.getElementById && doc.getElementById(ROAD_STYLE_ID)) return;
    var st = doc.createElement("style");
    st.id = ROAD_STYLE_ID;
    st.textContent = ROAD_CSS + HO_CSS;
    (doc.head || doc.documentElement).appendChild(st);
  } catch (e) {}
}

/* 타임라인 요약 스트립 — 지금 어디인지
   · 레벨 밴드는 여기 한 곳이 기준: 260~269(6차) / 270~274 / 275~279 / 280~284 / 285+
   · «261»은 밴드가 아니라 260을 이미 찍은 캐릭터가 받는 **레벨업 보상(솔 에르다)** 시작 레벨이다
     (LV_REW '261~283' 줄) — 「260~269」 밴드와 겹쳐 읽히지 않게 밴드는 260 기준 하나만 쓴다 (v130) */
var TL_CHIPS = [
  { n: "1", t: "생성~199", lo: 0, hi: 199 },
  { n: "2", t: "200~259", lo: 200, hi: 259 },
  { n: "3", t: "260~269", lo: 260, hi: 269 },
  { n: "4", t: "270~274", lo: 270, hi: 274 },
  { n: "5", t: "275~279", lo: 275, hi: 279 },
  { n: "6", t: "280~284", lo: 280, hi: 284 },
  { n: "7", t: "285+", lo: 285, hi: 999 }
];
/* 오늘(12/16) 23:59 마감 배너 — 본섭 수령/사용 항목을 로드맵 맨 위에 고정 */
function todayCloseBanner() {
  var now = new Date();
  if (now >= new Date(2026, 11, 17)) return "";          /* 12/17 0시 이후에는 사라진다 */
  return '<div style="margin:10px 0 0;padding:9px 11px;border-radius:11px;border:1px solid rgba(239,68,68,.55);'
    + 'background:rgba(239,68,68,.10);line-height:1.55">'
    + '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:11.5px;font-weight:800;color:#ffc2c2">'
    + '⏰ 오늘(12/16) <b>23:59 마감</b>'
    + '<span style="font-size:9px;font-weight:800;color:#052b1a;background:linear-gradient(180deg,#4ade80,#16a34a);border-radius:99px;padding:2px 6px;white-space:nowrap">오늘</span></div>'
    + '<div style="font-size:10.5px;color:#d8dce7;margin-top:4px">'
    + '① <b>윈터 카운트다운 즉시 선물</b> — 상급 EXP 4,000 · 성장의 비약 · VIP 부스터 · 사우나 최대 6장 → <b>본섭 캐릭터</b>에서 [받기] '
    + '<span style="color:#98a0b3">(수령 23:59 · 사용 12/17 02:00)</span><br>'
    + '② <b>VIP 사우나 이용권</b> — <b>사용도 23:59까지</b>예요. 충전해 둔 시간도 같은 시각에 소멸하고 챌섭으로 넘기지 못하니 <b>오늘 본섭 캐릭터에서 다 소진</b>'
    + '</div></div>';
}

/* ── v218 — 공지 150712 (12/26 21:56 추가): 챌린저스 월드 시즌보스 힐데 오류 사과 보상
   · 수령 2026-12-26 21:56 ~ 2027-01-08 23:59 · 사용 2027-01-09 02:00까지
   · '메이플 운영자' NPC(빠른 이동 또는 주요 마을) → '용사님들께 드리는 사과의 마음' · 메이플ID당 1회
   · 솔 에르다 5 · 솔 에르다 조각 교환권 150 · 상급 EXP 교환권 2,000 — 기간이 지나면 자동으로 숨겨요 */
function hildeSorryBanner() {
  var now = new Date();
  var s = new Date(2026, 11, 26, 21, 56, 0), e = new Date(2027, 0, 8, 23, 59, 0);
  if (now < s || now > e) return "";
  var dLeft = Math.max(0, Math.ceil((e.getTime() - now.getTime()) / 86400000));
  return '<div class="snote" style="margin-top:8px;line-height:1.62">🎁 <b>힐데 오류 사과 보상</b>'
    + ' <span style="color:#ffc2c2;font-weight:800">D-' + dLeft + '</span> — 빠른 이동 또는 주요 마을 <b>「메이플 운영자」 NPC</b>와 대화해 「용사님들께 드리는 사과의 마음」을 받아요<br>'
    + '· <b>솔 에르다 5</b> · <b>솔 에르다 조각 교환권 150</b> · <b>상급 EXP 교환권 2,000</b> · 메이플ID당 1회 · 1/8 23:59까지 수령 · <b>1/9 02:00</b>까지 사용<br>'
    + '· 수령은 아무 캐릭터나 가능하고, 사용은 <b>260레벨 이상 &amp; 6차 전직 완료</b> 캐릭터만 (상급 EXP 교환권 260+) · 솔 에르다 보유 한도 <b>260+ 20 · 275+ 25 · 290+ 30</b>'
    + ' · <a href="https://maplestory.nexon.com/News/Notice/All/150712" target="_blank" rel="noopener" style="color:#ffc2c2">공지 원문 ↗</a></div>';
}

/* ── v246 — 공지 150734 (12/31(목) 04:39): 챌린저스 월드 접속 장애 및 서버 점검 보상
   · 수령 2026-12-31 04:37 ~ 2027-01-06 23:59 · 챌린저스 월드 전용(챌린저스 2·3·4 월드 제외)
   · '메이플 운영자' NPC > '챌린저스 월드 서버 점검 보상' · 메이플ID당 1회
   · 경험치 4배 쿠폰(30분) 4(유효 7일) · VIP 부스터 10 · 상급 EXP 교환권 2,000(260+) — 기간이 지나면 자동으로 숨겨요 */
function ch1CompBanner(ctx) {
  var now = new Date();
  var s = new Date(2026, 11, 31, 4, 37, 0), e = new Date(2027, 0, 6, 23, 59, 0);
  if (now < s || now > e) return "";
  var w = worldOf(ctx).replace(/\s+/g, "");
  if (!/^챌린저스(1)?(월드)?$/.test(w)) return "";   /* 챌린저스 2·3·4 · 일반 월드 · 월드 모름은 제외 */
  var dLeft = Math.max(0, Math.ceil((e.getTime() - now.getTime()) / 86400000));
  return '<div class="snote" style="margin-top:8px;line-height:1.62">🎁 <b>챌린저스 월드 접속 장애·점검 보상</b>'
    + ' <span style="color:#ffc2c2;font-weight:800">D-' + dLeft + '</span> — 빠른 이동 또는 주요 마을 <b>「메이플 운영자」 NPC</b>와 대화해 「챌린저스 월드 서버 점검 보상」을 받아요<br>'
    + '· <b>경험치 4배 쿠폰(30분) 4</b>(받은 날부터 7일) · <b>VIP 부스터 10</b> · <b>상급 EXP 교환권 2,000</b> · 메이플ID당 1회 · <b>1/6 23:59</b>까지 수령<br>'
    + '· <b>챌린저스 월드 전용</b>(챌린저스 2·3·4 월드 제외) · 상급 EXP 교환권은 <b>260레벨 이상</b> 캐릭터만 사용'
    + ' · <a href="https://maplestory.nexon.com/News/Notice/All/150734" target="_blank" rel="noopener" style="color:#ffc2c2">공지 원문 ↗</a></div>';
}

/* ── 티어 약칭 풀어 쓰기 — 그마·에메·사파·플래·슈챌만 보고는 무엇인지 모른다 ─────
   이미 풀어 쓴 이름(그랜드마스터·에메랄드…)은 건드리지 않는다 */
function tierLong(s) {
  return String(s === null || s === undefined ? "" : s)
    .replace(/슈챌/g, "슈퍼챌린저")
    .replace(/그마/g, "그랜드마스터")
    .replace(/에메(?!랄)/g, "에메랄드")
    .replace(/사파(?!이)/g, "사파이어")
    .replace(/플래(?!티)/g, "플래티넘")
    .replace(/다이아(?!몬)/g, "다이아몬드");
}
/* 목표 이름은 약칭을 풀고, "285+그마" 같은 표기는 "그랜드마스터 · Lv.285+" 로 바꾼다 */
function goalLabel(G) {
  var s = tierLong((G && G.label) || "");
  s = s.replace(/^(\d+)\+(.+)$/, "$2 · Lv.$1+");
  return s || "그랜드마스터 · Lv.285+";
}

/* ── 윈터 카운트다운(본섭 전용) 안내 — 날짜가 지나면 "오늘 안에" 문구를 쓰지 않는다 ──
   사우나 사용 2026-12-16 23:59 · 상급 EXP 사용 2026-12-17 02:00 */
function winterNote() {
  var now = new Date();
  var sEnd = new Date(2026, 11, 16, 23, 59, 0);
  var eEnd = new Date(2026, 11, 17, 2, 0, 0);
  var head = '<div style="font-weight:800;color:#ffd7d7;margin-bottom:3px">🎁 윈터 카운트다운 — 본섭 전용</div>';
  var box = '<div style="padding:7px 9px;border-radius:8px;background:#101010;border:1px solid rgba(255,255,255,.05);line-height:1.7">';
  if (now > eEnd) return "";   /* v252 — 지난 날짜(12/16·12/17) 윈터 카운트다운 안내는 기한이 지나면 화면에서 지워요 */
  if (now > sEnd) {
    return box + head
      + '· 사우나 6장 — <b>12/16 23:59 종료</b><br>'
      + '· 상급 EXP 4,000 — <b>12/17 02:00까지</b> 본섭에서 사용</div>';
  }
  return box + head
    + '· 사우나 6장 — <b>12/16 23:59</b>까지<br>'
    + '· 상급 EXP 4,000 — <b>12/17 02:00</b>까지<br>'
    + '· 둘 다 챌섭 이전 불가 → 본섭에서 소진</div>';
}

/* ── 상급 EXP · VIP 사우나 "총량"의 함정 ──────────────────────────────
   · 상급 EXP 101,800 = 패스 8,200 + 서플라이 93,600(점)
   · 서플라이는 주 최대 7,200점까지만 적립되고 1만점당 6개로 교환된다 → 주 약 4개
   · 270~274(1~3주차)에 실제로 손에 있는 양은 패스분 + 그 주까지 적립분뿐이다 */
function expWeeklyNote(f) {
  var n = 0, hasExp = true;
  try { n = Number(f && f.expIn) || 0; } catch (e) { n = 0; }
  try { hasExp = !f || f.hasExp !== false; } catch (e) { hasExp = true; }
  return '<div style="padding:7px 9px;border-radius:8px;background:#101010;border:1px solid rgba(255,255,255,.05);line-height:1.7">'
    + '<div style="font-weight:800;color:#ffd7d7;margin-bottom:3px">🧪 상급 EXP ' + n3(n) + '점 — 한꺼번에 쓸 수 없음</div>'
    + '· 무료 기준 총 <b>95,800</b> (무료 패스 2,200 · 서플라이 93,600)<br>'
    + '· EXP 패스 구매 시 총 <b>101,800</b> (+6,000, 패스분 8,200 = 무료 2,200 + EXP 6,000 · 서플라이 93,600)<br>'
    + '· 서플라이는 주 최대 7,200점 적립 → 1만점당 6개 = <b>주 약 4개</b><br>'
    + '· 270~274에 쓸 수 있는 양 = 패스분' + (hasExp ? ' 8,200' : ' <b>2,200</b>(EXP 패스 미구매)') + ' + 그 주 적립분</div>';
}

function stripBlock(ctx) {
  var h = '<div style="display:flex;align-items:center;gap:4px;overflow-x:auto;padding:9px 0 3px;min-width:0;scrollbar-width:none">';
  for (var i = 0; i < TL_CHIPS.length; i++) {
    var c = TL_CHIPS[i], cur = isNow(ctx, c.lo, c.hi);
    if (i) h += '<span style="color:' + DIM2 + ';font-size:9px;flex:none">›</span>';
    h += '<span style="flex:none;display:inline-flex;align-items:center;gap:4px;padding:3px 7px;border-radius:999px;'
      + 'font-size:9.5px;line-height:1;white-space:nowrap;'
      + (cur
        ? "color:#052b1a;background:linear-gradient(180deg,#4ade80,#16a34a);border:1px solid #22c55e;font-weight:800;"
        : "color:" + DIM2 + ";background:#141414;border:1px solid #282828;font-weight:600;")
      + '">' + c.n + " <span>" + esc(c.t) + "</span></span>";
  }
  return h + "</div>";
}

/* 사우나 · 상급 EXP 구간 카드 (데이터 EXP_BANDS 재사용) */
var EXP_BANDS = [
  { key: "hold", lo: 200, hi: 259, label: "Lv.200~259", emo: "🚫", tone: "hold",
    title: "사우나·상급 EXP 모두 아끼기 — 0 사용",
    sauna: "아끼기", exp: "사용 불가",
    desc: "상급 EXP는 <b>260부터</b><br>이 구간은 <b>하이퍼 블링크(200~260 · +5,000%)</b>가 올려 줘요(쿠폰 효과 약 +4%)" },
  { key: "semi", lo: 260, hi: 269, label: "Lv.260~269", emo: "♨️", tone: "semi",
    title: "266까지 오픈 당일 · 사우나·상급 EXP 보류",
    sauna: "아끼기", exp: "보류",
    desc: "<b>6차 전직</b>만 끝내고, 사우나는 282·284 · 상급 EXP는 270·272·274로<br>"
      + "<b>블루베리 농장은 이 구간이 가장 이득</b> — 1회 62~72% → <b>2장이면 1업</b>(25장이면 Lv.273)" },
  { key: "blue", lo: 270, hi: 278, label: "Lv.270~278", emo: "🫐", tone: "main",
    title: "상급 EXP 몰아쓰기 — 270·272·274",
    sauna: "아끼기", exp: "몰아쓰기",
    desc: "블루베리 농장 = <b>260~350 미만</b> 30분(추가 경험치·멀티킬 미적용)<br><b>1회 270~274 32%대 / 275~279 13~18%</b><br>"
      + "상급 EXP는 <b>서플라이 주간 적립</b>이라 초반엔 <b>패스분 8,200점</b>뿐" },
  { key: "push", lo: 279, hi: 279, label: "Lv.279", emo: "🔥", tone: "push",
    title: "279 → 280 직전",
    sauna: "급할 때만", exp: "남은 만큼",
    desc: "<b>12/30 23:59까지 280</b>이어야 크림슨 수령<br>그럴 때만 사우나 앞당기기" },
  { key: "crim", lo: 280, hi: 284, label: "Lv.280~284", emo: "🍒", tone: "main",
    title: "크림슨 + VIP 사우나 (282·284)",
    sauna: "282·284에 패스분", exp: "남은 만큼",
    desc: "사우나 = <b>패스분 2장(무료)~14장(EXP 패스)</b> + 코인샵 30장(150코인) = 최대 <b>44장(22시간)</b><br>코인샵분은 코인 계획 확인 후 · <b>282·284 병목</b>에 쓰고 크림슨은 280 넘으면 바로(12/31 02:00 만료)" }
];
var BAND_TONE = {
  hold: { line: "#2f2f2f", bg: "#111111", chip: "#6b7385" },
  semi: { line: "#2f2f2f", bg: "#121212", chip: "#98a0b3" },
  main: { line: "rgba(239,68,68,.38)", bg: "rgba(239,68,68,.06)", chip: "#ffc2c2" },
  push: { line: "rgba(239,68,68,.55)", bg: "rgba(239,68,68,.11)", chip: "#ffd0d0" }
};

function bandCard(ctx, key) {
  var b = null, i;
  for (i = 0; i < EXP_BANDS.length; i++) if (EXP_BANDS[i].key === key) b = EXP_BANDS[i];
  if (!b) return "";
  var isCur = isNow(ctx, b.lo, b.hi);
  var T = BAND_TONE[b.tone] || BAND_TONE.semi;
  return '<div style="margin-top:9px;padding:10px 11px;border-radius:11px;border:1px solid ' + (isCur ? "rgba(239,68,68,.6)" : T.line)
    + ';background:' + T.bg + '">'
    + '<div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap">'
    + '<span class="mono" style="font-size:11px;font-weight:800;color:' + T.chip + ';letter-spacing:.01em">' + esc(b.label) + "</span>"
    + (isCur ? '<span class="nowtag">지금</span>' : "")
    + '<span style="margin-left:auto;font-size:8.5px;font-weight:700;color:' + DIM2 + ';border:1px solid #2f2f2f;border-radius:99px;padding:2px 6px;white-space:nowrap">'
    + esc(b.sauna === "아끼기" ? "둘 다 보류" : (b.key === "push" ? "280 뚫기" : "사용 구간")) + "</span></div>"
    + '<div style="display:grid;grid-template-columns:26px minmax(0,1fr);gap:8px;margin-top:7px;align-items:start">'
    + icxBox(ctx, "rewards", "", b.emo, 26, 8)
    + '<div style="min-width:0">'
    + '<div style="font-size:12.5px;font-weight:800;letter-spacing:-.01em;line-height:1.3">' + b.title + "</div>"
    + '<div style="font-size:10.5px;color:' + DIM + ';margin-top:3px;line-height:1.5">' + b.desc + "</div>"
    + '<div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:6px">'
    + '<span style="display:inline-flex;align-items:center;gap:4px;font-size:9.5px;padding:3px 6px;border-radius:6px;background:#171717;border:1px solid ' + T.line + ';color:#cfd6e6;white-space:nowrap">♨️ 사우나 <b style="color:' + T.chip + '">' + esc(b.sauna) + "</b></span>"
    + '<span style="display:inline-flex;align-items:center;gap:4px;font-size:9.5px;padding:3px 6px;border-radius:6px;background:#171717;border:1px solid ' + T.line + ';color:#cfd6e6;white-space:nowrap">🧪 상급 EXP <b style="color:' + T.chip + '">' + esc(b.exp) + "</b></span>"
    + "</div></div></div></div>";
}

/* ── 데이터: 하이퍼 버닝 MAX(1+4) · 버닝 BEYOND MAX(1+1) — 레벨별 수령 & 장착 ─────
   근거: 본섭 1.2.422 적용값 (아이템 버닝 PLUS 보상표)
     생성     달팽이 펫(30일) · 이터널 플레임 링(유니크) · 블랙 보조(100+) · 기간제 15성 루타비스 3종/파프니르 무기(150+)
     200~255  10Lv 아케인심볼 + 버닝 보스 장신구 · 도전자 8세트 · 경험의 코어 젬스톤 · 큐브 · 성향 비약
     260~284  5Lv 어센틱심볼 + 선택 어센틱 · 솔 에르다 · 조각 + 칭호 (261~283 홀수·지정 레벨)
   eq: 1 → 받자마자 장착(즉시 장착) · 문자열이면 그 문구를 그대로 쓴다
*/
var LV_REW = [
  { grp: "s1", lv: "생성", lb: "1+4 시작", items: [
    { n: "달팽이 펫", note: "30일", eq: 1 },
    { n: "이터널 플레임 링", note: "유니크", eq: 1 },
    { n: "블랙 보조무기", note: "노작 · 100레벨 이상" },
    { n: "루타비스 3종 · 파프니르 무기", note: "150레벨 이상 · 기간제 15성" }
  ] },
  { grp: "s2", lv: "200", lb: "여로", items: [
    { n: "10레벨 소멸의 여로 아케인심볼", eq: 1 },
    { n: "버닝 보스 장신구 6종", eq: 1 },
    { n: "도전자 8세트", note: "루타·파프 교체", eq: "교체 장착" },
    { n: "경험의 코어 젬스톤 40개" },
    { n: "성향 성장의 비약" }
  ] },
  { grp: "s2", lv: "210", lb: "츄츄", items: [
    { n: "10레벨 츄츄 아일랜드 아케인심볼", eq: 1 },
    { n: "이벤트 링 3종 선택권" },
    { n: "이벤트 링 전용 골드 큐브 40개" },
    { n: "경험의 코어 젬스톤 40개" }
  ] },
  { grp: "s2", lv: "215", lb: "", items: [
    { n: "경험의 코어 젬스톤 40개" },
    { n: "카르마 검은 환생의 불꽃 100개" }
  ] },
  { grp: "s2", lv: "220", lb: "레헬른", items: [
    { n: "10레벨 레헬른 아케인심볼", eq: 1 },
    { n: "15성 유니크 도미네이터 펜던트", eq: 1 }
  ] },
  { grp: "s2", lv: "225", lb: "아르카나", items: [
    { n: "10레벨 아르카나 아케인심볼", eq: 1 },
    { n: "경험의 코어 젬스톤 40개" },
    { n: "레전드리 서큘레이터" }
  ] },
  { grp: "s2", lv: "230", lb: "모라스", items: [
    { n: "10레벨 모라스 아케인심볼", eq: 1 },
    { n: "어비스 헌터스 링", eq: 1 },
    { n: "경험의 코어 젬스톤 40개" },
    { n: "의상" }
  ] },
  { grp: "s2", lv: "235", lb: "에스페라", items: [
    { n: "10레벨 에스페라 아케인심볼", eq: 1 },
    { n: "선택 아케인심볼 400개" },
    { n: "경험의 코어 젬스톤 40개" }
  ] },
  { grp: "s2", lv: "240", lb: "", items: [{ n: "경험의 코어 젬스톤 40개" }, { n: "선택 아케인심볼 400개" }] },
  { grp: "s2", lv: "245", lb: "", items: [{ n: "경험의 코어 젬스톤 40개" }, { n: "선택 아케인심볼 400개" }] },
  { grp: "s2", lv: "250", lb: "", items: [{ n: "경험의 코어 젬스톤 40개" }, { n: "선택 아케인심볼 400개" }] },
  { grp: "s2", lv: "255", lb: "", items: [{ n: "경험의 코어 젬스톤 40개" }, { n: "선택 아케인심볼 400개" }] },
  { grp: "s3", lv: "260", lb: "세르니움", items: [
    { n: "5레벨 세르니움 어센틱심볼", note: "어센틱포스 선행퀘 후", eq: 1 },
    { n: "선택 어센틱심볼 100개" },
    { n: "HYPER BURNING MAX 훈장" }
  ] },
  { grp: "s4", lv: "265", lb: "아르크스", items: [
    { n: "5레벨 아르크스 어센틱심볼", note: "스토리 완료 후", eq: 1 }
  ] },
  { grp: "s4", lv: "261~283", lb: "구간 (260 제외)", items: [
    { n: "솔 에르다", note: "홀수·지정 레벨 · 총 19개" },
    { n: "솔 에르다 조각", note: "총 460개" },
    { n: "선택 어센틱심볼", note: "281~283 · 총 400개" }
  ] },
  { grp: "s5", lv: "270", lb: "오디움", items: [
    { n: "5레벨 오디움 어센틱심볼", note: "스토리 완료 후", eq: 1 },
    { n: "버닝 플레임 윙즈", note: "외형", eq: "수령" }
  ] },
  { grp: "s5", lv: "275", lb: "도원경", items: [
    { n: "5레벨 도원경 어센틱심볼", note: "스토리 완료 후", eq: 1 },
    { n: "버닝 플레임 선글라스", note: "외형", eq: "수령" }
  ] },
  { grp: "s6", lv: "280", lb: "아르테리아", items: [
    { n: "5레벨 아르테리아 어센틱심볼", note: "스토리 완료 후", eq: 1 },
    { n: "솔 에르다 2개" }
  ] },
  { grp: "s6", lv: "284", lb: "카르시온", items: [
    { n: "5레벨 카르시온 어센틱심볼", note: "스토리 완료 후", eq: 1 },
    { n: "하이퍼 성장의 비약 (284)", note: "284→285 즉시 레벨업", eq: "사용" },
    { n: "Burning Beyond Max 칭호", eq: "수령" }
  ] }
];

/* 보상 한 개 = 이름 + 부가 설명 + 장착/사용 배지 */
function lvChip(it) {
  var eqTxt = it.eq ? ((typeof it.eq === "string") ? it.eq : "즉시 장착") : "";
  return '<span class="map" style="font-size:11px;padding:3px 6px;font-weight:600;color:#eef1f7;'
    + 'display:inline-flex;align-items:center;gap:4px;white-space:normal;line-height:1.35">'
    + esc(it.n)
    + (it.note ? '<span style="font-size:9px;color:#8b93a6;font-weight:600">' + esc(it.note) + "</span>" : "")
    + (eqTxt ? '<span class="pill" style="font-size:8px;padding:1px 4px">' + esc(eqTxt) + "</span>" : "")
    + "</span>";
}

/* 한 레벨 = 왼쪽 레벨 · 오른쪽 보상 칩 */
function lvRewRow(ctx, r, curLv, nextLv, idx) {
  var isLv = (r.lv !== "생성") && (r.lv.indexOf("~") < 0);
  var num = isLv ? Number(r.lv) : 0;
  var ch = hasChar(ctx);
  var now = isLv && ch && curLv >= num && (nextLv ? curLv < nextLv : true);
  var past = isLv && ch && curLv > num && !now;
  var i, h = '<div style="display:grid;grid-template-columns:46px minmax(0,1fr);gap:8px;padding:'
    + (idx ? "8px 0" : "8px 0 7px") + ';'
    + (past ? "opacity:.45;" : "") + (idx ? LINE : "") + '">'
    + '<div style="text-align:right;min-width:0">'
    + '<span class="mono" style="font-size:' + (isLv ? "12px" : "10.5px") + ';font-weight:800;'
    + 'color:' + (now ? "#4ade80" : RED) + ';letter-spacing:-.02em;white-space:nowrap">' + esc(r.lv) + "</span>"
    + (r.lb ? '<span style="display:block;font-size:8.5px;color:' + DIM2 + ';margin-top:2px;line-height:1.2">'
      + esc(r.lb) + "</span>" : "")
    + "</div>"
    + '<div style="display:flex;flex-wrap:wrap;gap:4px;min-width:0">';
  for (i = 0; i < r.items.length; i++) h += lvChip(r.items[i]);
  if (now) h += '<span class="nowtag" style="align-self:center">지금</span>';
  return h + "</div></div>";
}

/* 그룹(s1~s6) 한 덩어리 — 바로 위 레벨과 다음 레벨 사이를 “지금” 구간으로 친다 */
function lvRewBlock(ctx, grp) {
  var cur = levelOf(ctx), out = "", i, j, shown = 0;
  for (i = 0; i < LV_REW.length; i++) {
    var r = LV_REW[i];
    if (r.grp !== grp) continue;
    var nx = 0;
    for (j = 0; j < LV_REW.length; j++) {
      var o = LV_REW[j];
      if (o.lv === "생성" || o.lv.indexOf("~") >= 0) continue;
      var on = Number(o.lv), rn = (r.lv === "생성" || r.lv.indexOf("~") >= 0) ? -1 : Number(r.lv);
      if (rn >= 0 && on > rn && (!nx || on < nx)) nx = on;
    }
    out += lvRewRow(ctx, r, cur, nx, shown++);
  }
  return out ? '<div style="margin:2px 0 1px">' + out + "</div>" : "";
}

/* ══════════════════════════════════════════════════════════════════
   1. 🧭 사냥 도구 & 도핑 체크 — 탭 최상단
   ══════════════════════════════════════════════════════════════════ */
function toolsBlock(ctx) {
  ensureRoadStyle();   /* v245 — Lv.285+ 에서 roadmapBlock 이 숨겨져도 NOW·추천 사냥터 CSS(.c5r-rec-*)가 빠지지 않게 */
  var lv = levelOf(ctx);
  var gw = isGeneralWorld(ctx);      /* 일반 월드 캐릭터 — 챌섭 전용 1.5배 도핑·유니온/링크 제외 문구를 쓰지 않는다 */
  var known = !!(ctx && ctx.lv) || !!(dataOf(ctx) && dataOf(ctx).level);
  /* Lv.200 미만은 아직 아케인리버 구간이 아니다 — 200~209 사냥터를 "지금 구간"으로 띄우지 않는다(37차) */
  var pre200 = known && lv < 200;
  var s = stageOf(lv);
  var body = "";
  var i;                             /* v138 — 대체 사냥터 그리드(altsBlock)로 빼면서 for 변수 선언을 위로 올렸다 */

  /* ── 지금 갈 사냥터 (크게) ── */
  if (pre200) {
    body += '<div style="padding:13px 2px 12px">'
      + '<div class="mono" style="font-size:9.5px;letter-spacing:.16em;color:#fda4af">NOW · Lv.' + lv + " · 200 전 육성</div>"
      + '<div style="display:flex;align-items:center;gap:10px;margin-top:8px;min-width:0">'
      /* 일반 월드에는 테라 블링크(챌섭 시즌 전용 루트)가 없다 — 아이콘·제목·문구 모두 일반 월드용으로 분기 (v126) */
      + (gw ? icxBox(ctx, "", "", "🧭", 42, 12) : icxBox(ctx, "events", "tera_blink", "🚀", 42, 12))
      + '<div style="min-width:0">'
      + '<div style="font-size:20px;font-weight:800;letter-spacing:-.03em;line-height:1.15">' + (gw ? "사냥·테마던전으로 200까지" : "테라 블링크(1~200)로 200까지") + '</div>'
      + '<div style="font-size:11px;color:' + DIM + ';margin-top:4px">Lv.' + lv + ' 기준 · 아직 아케인리버(200~) 구간이 아니에요</div>'
      + '</div></div>'
      /* 일반 월드도 하이퍼 버닝 MAX(1+4)를 지정할 수 있다(명의당 1개 · 1.2.422) — «없다»는 안내를 걷어냈다 (v131)
         v133 — 지정 대상(신규 생성 또는 Lv.200~258 기존)과 하이퍼 블링크(신규 생성 MAX 캐릭터 전용)를 나눠 적는다 */
      + '<div class="ir-s" style="margin-top:8px">' + (gw
        ? '일반 월드에서도 <b>하이퍼 버닝 MAX(1+4)</b>를 <b>명의당 1개</b> 지정할 수 있어요 — 지정 대상은 <b>신규 생성 캐릭터</b> 또는 <b>Lv.200~258 기존 캐릭터</b>이고, 직업을 정한 뒤 지정해요. '
          + '지금 Lv.200 미만인 <b>기존 캐릭터는 지정 대상이 아니에요</b> — 200을 찍을 때까지는 사냥·테마던전·일일 콘텐츠로 올리세요. '
          + '<b>하이퍼 블링크(200~260)</b>(추가 경험치 <b>+5,000%</b>)는 <b>신규 생성한 MAX 캐릭터</b>에게만 붙고, 기존 캐릭터에는 적용되지 않아요. '
          + '200을 찍으면 이 카드가 그 레벨의 아케인리버 사냥터로 바뀌어요.'
        : '200 전에는 <b>테라 블링크(1~200)</b>가 가장 빨라요 — 사냥터를 고르기 전에 '
          + '<b>하이퍼 버닝 MAX 지정 → 테라 블링크 200</b>을 먼저 끝내세요. 200을 찍으면 이 카드가 그 레벨의 아케인리버 사냥터로 바뀌어요.')
      + '</div>'
      + '</div>';
  } else {
  body += '<div style="padding:13px 2px 12px">';
  if (lv >= 260) {
    /* v168 — 260+는 지금 레벨 ±1레벨 사냥터 전부를 젠(마릿수) 높은 순으로 출력 */
    body += granRecListHtml(ctx, lv, gw);
    body += (((gw ? (s.gwMemo || "") : s.memo)) ? '<div class="ir-s" style="margin-top:8px;padding-top:7px;border-top:1px solid rgba(255,255,255,.06)"><b>' + esc(s.region) + " " + esc(bandText(s)) + "</b> · " + (gw ? (s.gwMemo || "") : s.memo) + "</div>" : "");
    body += (known ? "" : '<div class="shint" style="margin-top:6px">닉네임을 등록하면 내 레벨 ±1 사냥터로 자동으로 바뀌어요</div>');
  } else {
    var sM = granPickMain(ctx, s);
    body += '<div class="mono" style="font-size:9.5px;letter-spacing:.16em;color:#fda4af">NOW · ' + esc(bandText(s)) + " · " + esc(s.region) + "</div>"
    + '<div style="display:flex;align-items:center;gap:10px;margin-top:8px;min-width:0">'
    + icxBox(ctx, "symbols", s.sym, s.emo, 42, 12)
    + '<div style="min-width:0">'
    + '<div style="font-size:20px;font-weight:800;letter-spacing:-.03em;line-height:1.15">' + mapTitle(sM.main) + "</div>"
    + '<div style="font-size:11px;color:' + DIM + ';margin-top:4px">' + esc(s.region)
    + (sM.mob ? " · " + esc(sM.mob) : "") + (sM.force ? " · " + esc(sM.force) : "")
    + (s.mobExp ? ' · ⏱ ' + esc(granExpText(sM, known ? lv : 0, gw)) : (s.min ? ' · ⏱ ' + esc(s.min) : ""))
    + (s.janus ? " · 🌿 3야누스+파운틴" : "")
    + (s.mobExp ? "" : (known ? " · Lv." + lv + " 기준" : " · 기본 200 기준")) + "</div>"
    + "</div></div>"
    /* v138 — 대체 사냥터를 같은 폭 그리드로 (하나만 다음 줄로 떨어지던 문제)
       v139 — 지금 구간 포스보다 높은 대체 사냥터는 «포스 부족» 안내를 붙인다 */
    + altsBlock(sM.alts, !!s.janus, 10.5, sM._forceOk ? 0 : forceNum(sM.force))
    /* 지금 구간 카드 — 일반 월드면 gwMemo를 쓰고, 내부 데이터라 그대로 넣는다(<b> 태그) */
    + (((gw ? (s.gwMemo || "") : s.memo)) ? '<div class="ir-s" style="margin-top:7px">' + (gw ? (s.gwMemo || "") : s.memo) + "</div>" : "")
    + (known ? "" : '<div class="shint" style="margin-top:6px">닉네임을 등록하면 내 레벨 구간으로 자동으로 바뀌어요</div>');
  }
  body += "</div>";
  }

  /* ── D.Va 메카 가동 / 자폭 ── */
  var autoOff = lv < 260;
  var midBand = lv >= 260 && lv < 280;
  var dokCls = autoOff ? "off" : "on";
  var dokText = autoOff ? "OFF 필수" : (midBand ? "ON · 280+ 몰아쓰기" : "ON");
  var dokNote;
  if (autoOff) {
    dokNote = "<b>Lv." + lv + " → OFF 필수</b>";
  } else if (midBand) {
    dokNote = "<b>280까지는 아끼기</b> (본섭에서 게이지 충전 → 280+에 터뜨리기)";
  } else {
    dokNote = "<b>280+ 보너스 구간 → ON</b> (5회 차기 전에 소진)";
  }
  dokNote += "<br>· 경쿠·경축비 미적용 · 자폭은 최대 1업<br>· 게이지 100%에서 NPC/채집 키 · 게이지는 계정 공유";
  var vipNote = "<b>260 전엔 아끼기</b><br>· 260 아케인스톤: 4배쿠폰·룬에 묶어 1~2개<br>· 270·272·274 사냥 블록: 풀도핑 때 몰아쓰기<br>· 200~266은 쿠폰 효과 약 +4%";
  var piggyNote = "<b>추가 경험치 효과 미적용</b> → 도핑 아낄 이유 없음<br>· <b>저금통 사용은 메이플ID당 일일 3회</b>(0시 초기화) — 그날 가장 높은 사냥터에서 바로 3회<br>· 교환권 → <b>금고 티켓 1개 또는 저금통 1개 선택</b> · 금고 응모는 황금·다이아 <b>각 라운드 15회</b>까지<br>· <b>일일 첫 응모</b>를 마치면 저금통 1개 지급(누적 · 원할 때 수령) · 응모 보상 수령 1/27 23:59까지<br>· 0시 초기화 · 저금통 1/21 02:00까지<br>· <b>숨은 미션</b> — 비밀금고 UI에서 <b>금고 손잡이 100번</b> 돌리기(공식 공지 외 확인값)";
  var snowNote = "<b>일일 사용 제한 없음</b><br>· 상자(열쇠 1) — 경험치 증가 적용 → 도핑 시간에<br>· 금고(열쇠 20) — 증가 미적용 → 최고렙 사냥터에서<br>· 열쇠: 주간 의뢰 2만 마리 10개 / 3만 마리 20개<br>· 그 주 미발굴분은 소실";

  /* v245 — 임시 로봇·폭탄 SVG 제거: 1.2.422 공식 스킬 아이콘(80004500 / 80004504)을 C5_ICONS.buffs 에서 그대로 쓴다 */

  var toolItems = [
    {
      id: "mecha",
      title: "D.Va 메카 가동",
      ico: imgTag(iconData(ctx, "buffs", "D.Va가동"), 24, "🤖"),
      isOff: false,
      st: "ON",
      stCls: "on",
      sum: "레벨 범위 몬스터 500마리마다 1회 · 캐릭터당 매일 10회 충전(최대 50회) · 200~260에서도 ON",
      note: "항상 켜 두면 경험치·사냥 속도를 도와줘요<br>(게이지는 캐릭별 충전)",
      link: EV.dvaMeka,
      linkLbl: "D.Va와 함께 MEKA 출격"
    },
    {
      id: "self",
      title: "D.Va 자폭",
      ico: imgTag(iconData(ctx, "buffs", "D.Va자폭"), 24, "💥"),
      isOff: autoOff || midBand,
      st: autoOff || midBand ? "OFF" : "ON",
      stCls: autoOff || midBand ? "off" : "on",
      sum: "메이플ID당 하루 1회 충전 · 최대 5회 · 280+ 추가 경험치 · 도핑 미적용 · 최대 1업",
      note: dokNote,
      link: EV.dvaSignal,
      linkLbl: "D.Va의 긴급 구조 신호"
    },
    {
      id: "vip",
      title: "VIP 부스터",
      ico: imgTag(iconData(ctx, "rewards", "vip_booster"), 24, "⚡"),
      isOff: lv < 260,
      st: lv < 260 ? "OFF" : "ON",
      stCls: lv < 260 ? "off" : "on",
      sum: "워밍업 챌린지 미션 6종으로 총 40개 획득 · 100초간 고경험치 불꽃 몬스터 소환",
      note: vipNote,
      link: EV.warmup,
      linkLbl: "워밍업 챌린지"
    },
    {
      id: "piggy",
      title: "골드리치의 저금통",
      ico: imgTag(iconData(ctx, "rewards", "goldrich_piggy"), 24, "🪙"),
      isOff: lv < 260,
      st: lv < 260 ? "OFF" : "ON",
      stCls: lv < 260 ? "off" : "on",
      sum: "12/17~1/20 · 260+ · 저금통 사용 ID당 1일 3회 · 100초간 플라잉 머니 소환",
      note: piggyNote,
      link: EV.goldrich,
      linkLbl: "골드리치의 비밀금고"
    },
    {
      id: "snow",
      title: "스노우 러시 부스터",
      ico: imgTag(iconData(ctx, "rewards", "snow_rush_booster"), 24, "❄️"),
      isOff: false,
      st: "ON",
      stCls: "warn",
      sum: "아르크스 스노우 러시 주간 협동 보상 · 무역상단 금고 주 1개 · 상자 주 10개 · 100초",
      note: snowNote,
      link: EV.snowRush,
      linkLbl: "아르크스 스노우 러시"
    }
  ];

  body += '<div class="c5t-wrap"><div class="c5t-grid">';
  for (i = 0; i < toolItems.length; i++) {
    var ti = toolItems[i];
    body += '<button type="button" data-c5t="' + esc(ti.id) + '" class="c5t-btn' + (ti.isOff ? ' is-off' : '') + '"'
      + ' data-title="' + esc(ti.title) + '"'
      + ' data-st="' + esc(ti.st) + '"'
      + ' data-stcls="' + esc(ti.stCls) + '"'
      + ' data-sum="' + esc(ti.sum) + '"'
      + ' data-note="' + esc(ti.note) + '"'
      + ' data-link="' + esc(ti.link) + '"'
      + ' data-linklbl="' + esc(ti.linkLbl) + '"'
      + ' aria-label="' + esc(ti.title) + '">'
      + '<span class="c5t-ico">' + ti.ico + '</span>'
      + '<span class="c5t-nm" style="font-size:10.5px;font-weight:700;color:#e4e8f2;line-height:1.2;text-align:center;word-break:keep-all">' + esc(ti.title) + '</span>'
      + '<span class="c5t-st ' + esc(ti.stCls) + '">' + esc(ti.st) + '</span>'
      + '<i class="c5t-info" aria-hidden="true">ⓘ</i>'
      + '</button>';
  }
  body += '</div><div class="c5t-tip" role="region" aria-live="polite"></div></div>'
    + '<div class="c5t-cap"><span class="c5t-cap-i">ⓘ</span> 타일을 누르면 사용법·타이밍·<b>공식 링크</b>가 열려요.</div>';

  /* ── 가성비 사냥 도핑 — 챌섭은 챌섭 적용분만 (유니온·타 직업 링크 제외) / 일반 월드는 1.5배 빼고 기준 그대로 ── */
  body += '<div style="margin-top:10px;padding:10px 11px;border-radius:10px;background:#131313;border:1px solid #262626">'
    + '<div style="display:flex;align-items:baseline;gap:6px;margin-bottom:7px;flex-wrap:wrap">'
    + '<span style="font-size:10.5px;font-weight:800;color:#dfe4ee">사냥 도핑 추천</span>'
    + '<span style="font-size:9.5px;color:' + DIM2 + '">' + (gw ? '일반 월드 기준 · 유니온·링크 사용 가능' : '챌섭 적용분만 · 본섭 미연동(챌섭 캐릭끼리만)') + '</span></div>';
  for (var gi = 0; gi < DOPE_GROUPS.length; gi++) {
    var G = DOPE_GROUPS[gi];
    body += '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:5px;margin:' + (gi ? '8px 0 0' : '0') + '">'
      + '<span style="font-size:9.5px;color:' + DIM2 + ';min-width:34px">' + esc(G.label) + '</span>';
    for (i = 0; i < DOPE.length; i++) {
      var d = DOPE[i];
      if (d.grp !== G.key) continue;
      /* 일반 월드에는 챌린저스 월드 전용 1.5배(챌린저스 비기너)가 없다 — 상시 ON 칩으로 띄우지 않는다 */
      if (gw && d.key === "챌섭1.5배") continue;
      var src = d.group ? iconData(ctx, d.group, d.key) : "";
      var inner = imgTag(src, 14, d.emo);   /* v245 — D.Va 가동도 공식 스킬 아이콘(80004500) */
      body += '<span style="display:inline-flex;align-items:center;gap:5px;background:#141414;'
        + 'border:1px solid #292929;border-radius:999px;padding:3px 8px 3px 4px;font-size:10px;'
        + 'color:#cfd6e6;line-height:1;white-space:nowrap">'
        + '<span style="width:18px;height:18px;border-radius:6px;background:#111111;border:1px solid #272727;'
        + 'display:inline-flex;align-items:center;justify-content:center;overflow:hidden;flex:none">'
        + inner + "</span>" + esc(d.label) + "</span>";
    }
    body += "</div>";
  }
  body += '<div class="ir-s" style="margin-top:7px;line-height:1.7">· 챙길 것: <b>경쿠 · 경축비 · 익스골드 · 반빨별 · 경뿌 · 룬 · 쓸심</b><br>'
    + '· 버닝 단계는 경쿠와 같은 주머니 → 도핑이 두꺼울수록 값어치 ↓<br>'
    + (gw ? '· 일반 월드 — <b>챌린저스 비기너</b>(챌린저스 월드 전용 · 경험치 1.5배)는 없어요 · 유니온·링크는 그대로 사용'
          : '· <b>챌섭 1.5배</b> = <b>챌린저스 비기너</b> 상시 버프(모든 티어 경험치 1.5배 · 아이템 아님)</div>');
  body += tipAcc(gw ? "📖 도핑 팁 · 일반 월드" : "📖 도핑 팁 · 유니온·링크 미연동",
      (gw
        ? '<div class="ir-s" style="margin:0;line-height:1.7">· 일반 월드 캐릭터라 <b>유니온 공격대·점령 효과</b>와 <b>타 직업 링크(메르·에반·아란)·제로 링크</b>를 그대로 쓸 수 있어요.<br>'
          + '· <b>챌린저스 비기너</b>(경험치 1.5배)는 챌린저스 월드 전용이라 일반 월드에서는 적용되지 않아요.</div>'
        : '<div class="ir-s" style="margin:0;line-height:1.7">· <b>본섭 유니온·링크는 연동되지 않아요</b><br>&nbsp;&nbsp;챔린저스 월드 안에서 만든 캐릭터끼리만 적용돼요<br>'
          + '· 본섭 링크(메르·에반·아란·제로)도 넘어오지 않아요<br>&nbsp;&nbsp;챌섭에서 링크 캐릭터를 만들었을 때만 켜져요(직업 시퀀스의 소울 컨트랙트는 <b>본섭 기준</b>이라 빼요)<br>'
          + '· 유니온 아티팩트(본섭)는 없어요 · <b>챌린저스 아티팩트</b>(도전자의 공훈)는 <b>별도</b>라 주간 공훈은 그대로 챙겨요</div>'))
    + "</div>";
  return section(ctx, "🧭", "사냥 도구 & 도핑 체크", "레벨 자동 매칭 · D.Va · 도핑", body);
}

/* ══════════════════════════════════════════════════════════════════
   2. 🗺️ 육성 로드맵 — Lv.1 → 목표까지 하나의 순차 타임라인
   · 노드 하나 = 그 레벨에 할 일(사냥터 + 수령 보상 + 농장/사우나/EXP + 비약 + 체크)
   · 목표 레벨을 넘는 노드는 「목표 밖」으로 접어 둔다
   ══════════════════════════════════════════════════════════════════ */
function n3(n) { return String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }

function goalProf() {
  try { if (root.C5_GOAL && root.C5_GOAL.profile) return root.C5_GOAL.profile(); } catch (e) {}
  var pr = root.CH5 && typeof root.CH5.prefs === "function" ? root.CH5.prefs() : null;
  var goals = root.CH5 && root.CH5.goals ? root.CH5.goals : {};
  var g = (pr && goals[pr.goal]) || { label: "285+그마", lv: 285, pt: 110000 };
  return { label: g.label, lv: g.lv, title: "", eq: [], hint: "", note: "", lib: "", pass: "" };
}

function dateKoLabel(ymd) {
  var p = String(ymd || "").split("-");
  if (p.length < 3) return String(ymd || "");
  var d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
  var w = ["일", "월", "화", "수", "목", "금", "토"][d.getDay()];
  return Number(p[1]) + "/" + Number(p[2]) + "(" + w + ")";
}

/* 해방 예상일 — 제네시스 패스(3배) 여부에 따라 C5_CALC 로 계산 */
function libInfo() {
  var G = goalProf();
  var pass = G.genPass !== false;
  /* 캐릭터의 '대적자의 힘'(liberation.pass)이 있으면 그 값이 우선 — 계산기·아이템 루트와 같은 기준 */
  try {
    var d = (root.CH5 && typeof root.CH5.data === "function") ? root.CH5.data() : null;
    var lb = d && d.liberation;
    if (lb && lb.pass !== undefined && lb.pass !== null) pass = lb.pass !== false;
  } catch (e) {}
  var end = pass ? "2027-01-01" : "2027-02-18";
  try {
    var C = root.C5_CALC;
    if (C && C.liberation && typeof C.liberation.eta === "function") {
      var rEta = C.liberation.eta(null, pass);
      if (rEta && rEta.endDate) end = rEta.endDate;
    } else if (C && C.liberation && C.liberation.calc) {
      var bosses = {
        lotus: { difficulty: "hard", party: 1 }, damien: { difficulty: "hard", party: 1 },
        lucid: { difficulty: "hard", party: 1 }, will: { difficulty: "hard", party: 1 },
        gloom: { difficulty: "chaos", party: 1 }, hilla: { difficulty: "hard", party: 1 },
        darknell: { difficulty: "hard", party: 1 }, blackmage: { difficulty: "hard", party: 1 }
      };
      var r = C.liberation.calc({ startDate: "2026-12-17", stage: "van-leon", genesisPass: pass, bosses: bosses });
      if (r && r.endDate) end = r.endDate;
    }
  } catch (e) {}
  return { pass: pass, end: end, label: dateKoLabel(end) };
}

/* 패스 가격·판매/효과 종료·핵심 버프·전제조건 (본섭 1.2.422 · 2026-12-17)
   · 판매 종료와 효과 종료를 반드시 따로 적는다 (#P0 정보·정확성) */
function passInfoHtml() {
  return '<details class="tlstep tip" style="margin-top:6px">'
    + '<summary><div class="tl-hd" style="padding:0;min-width:0;width:100%">'
    + '<span style="font-size:10px;font-weight:800;letter-spacing:-.01em;color:#ffd7d7;min-width:0">💳 패스 가격 · 판매/효과 종료 · 핵심 버프 · 전제조건</span>'
    + '<span class="tl-arr" aria-hidden="true" style="margin-left:auto"></span></div></summary>'
    + '<div class="tlbody" style="padding:0 0 6px;border-top:1px solid rgba(255,255,255,.06)"><div style="display:flex;flex-direction:column;gap:6px;padding-top:12px;font-size:10.5px;color:#b7bfd1;line-height:1.6">'
    + '<div style="padding:7px 9px;border-radius:8px;background:#101010;border:1px solid rgba(255,255,255,.05)">'
    + '<div style="font-weight:800;color:#ffd7d7;margin-bottom:2px">제네시스 패스 · 30,000캐시</div>'
    + '<div>• 판매 <b>3/16 23:59</b> · 효과 <b>3/17 23:59</b> · 255+</div>'
    + '<div>• 혜택: 흔적 <b>3배</b> · 파티 격파(최대 6인 · 2인이상 최종뎀 -50%)</div>'
    + '</div>'
    + '<div style="padding:7px 9px;border-radius:8px;background:#101010;border:1px solid rgba(255,255,255,.05)">'
    + '<div style="font-weight:800;color:#ffd7d7;margin-bottom:2px">챌린저스 패스 · 무료 / EXP 19,800 / 프리미엄 19,800</div>'
    + '<div>• 판매 <b>3/17 23:50</b> · 260+ · 0~30Lv(주 500점)</div>'
    + '<div>• <b>EXP 패스 사용 후에만</b> 프리미엄 구매 · 버프 일몹뎀 +200% · 추경 +20%</div>'
    + '</div>'
    + '<div style="padding:7px 9px;border-radius:8px;background:#101010;border:1px solid rgba(255,255,255,.05)">'
    + '<div style="font-weight:800;color:#ffd7d7;margin-bottom:2px">주간 성장 패스 · 10,000 메플포인트</div>'
    + '<div>• 놓친 <b>주간 성장 미션 1회</b>를 대신 완료(코인 1,500개) · 지난주 미완료 횟수만큼</div>'
    + '<div>• 시즌 중 <b>최대 12회</b> · 매주 목 0시 기준 지난주까지 미완료분만</div>'
    + '</div>'
    + '<div style="padding:7px 9px;border-radius:8px;background:#101010;border:1px solid rgba(255,255,255,.05)">'
    + '<div style="font-weight:800;color:#ffd7d7;margin-bottom:2px">아티팩트 패스 · 1,000 메플포인트</div>'
    + '<div>• 놓친 <b>도전자의 공훈 2개</b>를 대신 획득(1개당 1,000P = 공훈 2)</div>'
    + '<div>• 유니온 아티팩트와 <b>다른 것</b> — 챌린저스 전용 아티팩트 강화 재화예요</div>'
    + '</div>'
    + '<div style="padding:7px 9px;border-radius:8px;background:#101010;border:1px solid rgba(255,255,255,.05)">'
    + '<div style="font-weight:800;color:#ffd7d7;margin-bottom:2px">챌린저스 서플라이</div>'
    + '<div>• 적립 <b>3/17 23:59</b> · 수령 <b>3/24 23:59</b> · 3/18부터는 일반 월드에서만</div>'
    + '</div>'
    + '</div></div></details>';
}

/* 기준 배너 — 로드맵 맨 위 1~2줄 */
function basisBanner(ctx) {
  var G = goalProf();
  var passTxt = G.pass || "";
  return '<div class="c5road-basis">'
    + '<div class="c5road-brow">📌 <b>기준</b>: 이벤트 풀참 · 일퀘/주간보스/에픽 개근 · 오픈 사냥 10,000마리 · 설정 패스·목표 반영</div>'
    + '<div class="c5road-brow">🎯 목표 <b>' + esc(goalLabel(G)) + '</b>' + (passTxt ? ' · 패스 ' + esc(passTxt) : ' · 패스 없음') + '</div>'
    + periodRows()
    + passInfoHtml()
    + '</div>';
}

/* ── 레벨 보상 박스 ─────────────────────────────────────────────────── */
function lvRewGet(lv) {
  for (var i = 0; i < LV_REW.length; i++) if (LV_REW[i].lv === lv) return LV_REW[i];
  return null;
}
function nextRewLv(r) {
  if (!r || r.lv === "생성" || r.lv.indexOf("~") >= 0) return 0;
  var n = Number(r.lv), best = 0, i;
  for (i = 0; i < LV_REW.length; i++) {
    var o = LV_REW[i];
    if (o.lv === "생성" || o.lv.indexOf("~") >= 0) continue;
    var v = Number(o.lv);
    if (v > n && (!best || v < best)) best = v;
  }
  return best;
}
function rewBox(ctx, lv, opt) {
  var r = (typeof lv === "string") ? lvRewGet(lv) : lv;
  if (!r) return "";
  opt = opt || {};
  var isLv = r.lv !== "생성" && r.lv.indexOf("~") < 0;
  var num = isLv ? Number(r.lv) : 0, nx = nextRewLv(r);
  var cur = levelOf(ctx), ch = hasChar(ctx);
  var now = isLv && ch && cur >= num && (!nx || cur < nx);
  var past = isLv && ch && cur > num && !now;
  var items = "", i;
  for (i = 0; i < r.items.length; i++) items += lvChip(r.items[i]);
  var tag = r.lv === "생성" ? "캐릭터 생성 보상" : ("Lv." + esc(r.lv) + " 달성 보상");
  return '<div style="padding:8px 9px;border-radius:9px;background:#121212;border:1px solid '
    + (now ? "rgba(34,197,94,.38)" : "rgba(239,68,68,.22)") + ";" + (past ? "opacity:.55;" : "") + '">'
    + '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">'
    + '<span style="font-size:11px">🎁</span>'
    + '<span class="mono" style="font-size:11px;font-weight:800;color:' + (now ? "#4ade80" : RED) + '">' + tag + "</span>"
    + (r.lb ? '<span style="font-size:9px;color:' + DIM2 + '">' + esc(r.lb) + "</span>" : "")
    + (now ? '<span class="nowtag">지금</span>' : "")
    + "</div>"
    + '<div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:5px">' + items + "</div>"
    + (opt.note ? '<div class="ir-s" style="margin-top:5px">' + opt.note + "</div>" : "")
    + "</div>";
}

/* ── 비약 · 농장 박스 ───────────────────────────────────────────────── */
function potRow(ctx, key, emo, name, src, use) {
  return '<div class="c5r-potrow">'
    + icxBox(ctx, "rewards", key, emo || "🧪", 26, 7)
    + '<div style="min-width:0"><div class="c5r-potn">' + esc(name)
    + '<span class="c5r-src">' + src + "</span></div>"
    + '<div class="c5r-potd">' + use + "</div></div></div>";
}
function potBox(title, rows, note) {
  return '<div class="c5r-potbox"><div style="font-size:10.5px;font-weight:800;color:#ffd7d7;letter-spacing:-.01em">' + title + "</div>"
    + '<div style="margin-top:3px">' + rows + "</div>"
    + (note ? '<div class="ir-s" style="margin-top:5px">' + note + "</div>" : "") + "</div>";
}

function farmNums() {
  var pr = root.CH5 && typeof root.CH5.prefs === "function" ? root.CH5.prefs() : null;
  var hasExp = !pr || pr.expPass !== false;
  var saunaIn = 0, expIn = 0, saunaAll = 0, expAll = 0, i, s, saunaShop = 0, saunaPass = 0, expPass = 0;
  for (i = 0; i < PASS_SRC.length; i++) {
    s = PASS_SRC[i];
    var skipExp = (s.name.indexOf("EXP 패스") === 0 && !hasExp);
    var isShop = s.name.indexOf("코인샵") >= 0;
    saunaAll += skipExp ? 0 : s.sauna;
    expAll += skipExp ? 0 : s.exp;
    if (s.tone === "in" && !skipExp) {
      saunaIn += s.sauna; expIn += s.exp;
      if (isShop) saunaShop += s.sauna;
      else {
        saunaPass += s.sauna;
        if (s.name.indexOf("서플라이") < 0) expPass += s.exp;   /* 패스분만 — 서플라이는 따로 센다 */
      }
    }
  }
  return { pr: pr, hasExp: hasExp, saunaIn: saunaIn, expIn: expIn, saunaAll: saunaAll, expAll: expAll,
    saunaPass: saunaPass, saunaShop: saunaShop, expPass: expPass };
}
function farmRow(ctx, key, emo, name, badge, desc) {
  return '<div class="c5r-farmrow">' + icxBox(ctx, "rewards", key, emo, 24, 7)
    + '<div style="min-width:0"><div style="font-size:10.5px;font-weight:800;color:#ffd7d7">' + esc(name)
    + ' <span class="c5r-src">' + badge + "</span></div>"
    + '<div class="c5r-potd">' + desc + "</div></div></div>";
}
function farmBox(title, rows, note) {
  return '<div class="c5r-farmbox"><div style="font-size:10.5px;font-weight:800;color:#ffd7d7;letter-spacing:-.01em">' + title + "</div>"
    + '<div style="margin-top:3px">' + rows + "</div>"
    + (note ? '<div class="ir-s" style="margin-top:5px">' + note + "</div>" : "") + "</div>";
}

/* ── 🫐 블루베리 농장 30분 1회 경험치 (v140) ──────────────────────────
   사용자가 2026-12-18 보낸 공식 표(레벨 / 경험치 / 경험치 배율, 260~299)를
   DK.BLUEBERRY 로 받아 그려요. 표를 두 벌 두지 않으려고 core.js 값만 써요.
   · 지금 레벨 1회 경험치·% · 몇 장이면 1업 · 25장(무료 1 + EXP 패스 24)을 다 쓰면 어디까지
   · 6개 구간 요약 + 260~299 전체 표는 접이식
   · 예전 «270~278 구간 효율 최고 / 279 캡 주의» 는 표와 반대였다 —
     표에서는 260~269가 1장 62~72%로 가장 이득이고 285+는 0.2~2.6%까지 떨어져요. */
function berryBig(n) {
  var v = Number(n) || 0;
  return (v / 1e12).toFixed(2) + "조";
}
function berryPct(v) {
  var n = Number(v) || 0;
  return (n >= 10 ? n.toFixed(1) : n.toFixed(2)) + "%";
}
function berryRangePct(a, b) {
  var f = function (v) { return (Number(v) || 0).toFixed(1); };
  return f(a) + "~" + f(b) + "%";
}
/* 농장 카드 안에서 쓰는 한 줄 — «Lv.275 1회 = … (…%) · 6장이면 1업» */
function berryLine(lv) {
  var B = root.DK && root.DK.BLUEBERRY;
  if (!B) return "";
  var r = B.at(lv);
  if (!r) return "";
  return "<br>· <b>Lv." + r.lv + " 1회 = " + n3(r.exp) + "(" + r.pct.toFixed(3) + "%) · " + r.tickets + "장이면 1업</b>";
}
function blueberryCard(ctx) {
  var B = root.DK && root.DK.BLUEBERRY;
  if (!B) return "";
  var known = lvKnown(ctx), lv = levelOf(ctx), cur = B.at(lv), i, h = "";
  var inRange = !!cur;
  var head = '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">'
    + icxBox(ctx, "rewards", "blueberry_farm", "🫐", 24, 7)
    + '<b style="font-size:11.5px;color:#ffd7d7">블루베리 농장 · 30분 1회</b>'
    + '<span class="c5r-src">260~350 미만 · 추가 경험치·멀티킬 미적용</span></div>';

  /* 1) 지금 레벨 기준 한 줄 */
  if (!known) {
    var b260 = B.at(260);
    h += '<div style="margin-top:5px;font-size:11.5px;line-height:1.55;color:#eef1f7">'
      + '<b>Lv.260 기준</b> 1회 = <b class="mono">' + n3(b260.exp) + '</b> (' + berryBig(b260.exp) + ') = <b style="color:' + RED + '">'
      + b260.pct.toFixed(3) + '%</b> · 캐릭터를 등록하거나 레벨을 넣으면 내 레벨 기준으로 바뀌어요</div>';
  } else if (!inRange) {
    var b0 = B.at(260);
    h += '<div style="margin-top:5px;font-size:11.5px;line-height:1.55;color:#eef1f7">'
      + '지금 <b>Lv.' + lv + '</b> — <b>Lv.260부터</b> 입장해요. 260이 되면 1회 = <b class="mono">' + n3(b0.exp)
      + '</b> (' + berryBig(b0.exp) + ') = <b style="color:' + RED + '">' + b0.pct.toFixed(3) + '%</b></div>';
  } else {
    var t25 = B.withTickets(lv, B.ticketsAll);
    var mks = [5, 10, 15, 20, 25], mk = [];
    /* 1장당 배율이 낮아지는 280+ 에서는 «5장·10장»이 모두 같은 레벨이라 줄을 뺀다 */
    if (cur.tickets <= 8) {
      for (i = 0; i < mks.length; i++) {
        var tc = B.withTickets(lv, mks[i]);
        if (tc && tc.lv > lv) mk.push(mks[i] + "장 Lv." + tc.lv);
      }
    }
    h += '<div style="margin-top:5px;font-size:12.5px;line-height:1.5;font-weight:800;color:#fff">'
      + 'Lv.' + lv + ' 기준 1회 = <span class="mono">' + n3(cur.exp) + '</span> (' + berryBig(cur.exp) + ') = <b style="color:' + RED + '">'
      + cur.pct.toFixed(3) + '%</b></div>'
      + '<div class="ir-s" style="margin-top:3px;line-height:1.6">'
      + '· <b>' + cur.tickets + '장이면 1업</b> · 25장(무료 1 + EXP 패스 24)을 지금 다 쓰면 <b>Lv.' + t25.lv + ' (' + (Math.floor(t25.pct * 10) / 10).toFixed(1) + '%)</b>'
      + (mk.length ? '<br>· 같은 티켓으로 — ' + mk.join(" · ") : '')
      + (cur.beyond ? '<br>· 표는 <b>Lv.299</b>까지 — 300+는 284와 같은 2,576,257,358,400 고정' : '')
      + '</div>';
  }

  /* 2) 구간 요약 — 표의 6구간 */
  h += '<div style="margin-top:7px;border-top:1px solid rgba(255,255,255,.06);padding-top:6px">';
  for (i = 0; i < B.bands.length; i++) {
    var bd = B.bands[i], isCur = inRange && lv >= bd.lo && lv <= bd.hi;
    h += '<div style="display:flex;align-items:baseline;gap:6px;padding:1.5px 0;font-size:10px;line-height:1.45;'
      + (isCur ? "color:#fff;font-weight:800" : "color:" + DIM) + '">'
      + '<span class="mono" style="width:58px;flex:none;' + (isCur ? "color:" + RED : "color:" + DIM2) + '">' + bd.lo + "~" + bd.hi + '</span>'
      + '<span class="mono" style="width:74px;flex:none;text-align:right">' + berryRangePct(bd.pmin, bd.pmax) + '</span>'
      + '<span style="flex:1;min-width:0">' + (bd.tmin === bd.tmax ? bd.tmin + "장 = 1업" : bd.tmin + "~" + bd.tmax + "장") + '</span>'
      + (isCur ? '<span class="nowtag" style="flex:none">지금</span>' : "")
      + "</div>";
  }
  h += "</div>";

  /* 3) 260~299 전체 표 — 접이식 */
  var rows = "";
  for (i = 0; i < B.rows.length; i++) {
    var r = B.rows[i], on = inRange && r.lv === lv;
    rows += '<div style="display:flex;align-items:baseline;gap:6px;padding:2px 0;border-top:1px solid rgba(255,255,255,.04);font-size:10px;'
      + (on ? "background:rgba(239,68,68,.1);" : "") + '">'
      + '<span class="mono" style="width:34px;flex:none;color:' + (on ? RED : DIM2) + '">' + r.lv + '</span>'
      + '<span class="mono" style="flex:1;min-width:0;text-align:right;color:#e8ecf5">' + n3(r.exp) + '</span>'
      + '<span class="mono" style="width:52px;flex:none;text-align:right;color:' + (on ? RED : "#ffc2c2") + '">' + r.pct.toFixed(3) + '%</span>'
      + '</div>';
  }
  h += '<details style="margin-top:7px;border-top:1px solid rgba(255,255,255,.06);padding-top:6px">'
    + '<summary style="list-style:none;cursor:pointer;display:flex;align-items:center;gap:6px;font-size:10px;color:#ffc2c2">'
    + '<span style="font-weight:800">260~299 전체 경험치표 (40레벨)</span>'
    + '<span style="color:' + DIM2 + '">경험치 · 배율</span>'
    + '<span class="c5chev" aria-hidden="true"></span></summary>'
    + '<div style="margin-top:4px;max-height:320px;overflow:auto">' + rows + "</div></details>";

  h += '<div class="ir-s" style="margin-top:6px;line-height:1.6">'
    + '· 입장권은 챌린저스 패스 — <b>무료 1장 + EXP 패스 24장 = 최대 25장</b><br>'
    + '· 레벨업만 보면 <b>260~269가 1장 62~72%로 가장 이득</b><br>· <b>285+는 284와 같은 경험치</b>라 1장 0.2~2.6%(25장을 다 써도 64.7%)<br>'
    + '· 270~284 전용이 아니고 260부터 쓸 수 있어요</div>';

  return '<div class="c5r-farmbox" style="margin:10px 0 2px">' + head
    + '<div style="margin-top:3px">' + h + "</div></div>";
}
function passSourceDetails(ctx) {
  var f = farmNums(), i, s, rows = "";
  for (i = 0; i < PASS_SRC.length; i++) {
    s = PASS_SRC[i];
    var unbought = (s.name.indexOf("EXP 패스") === 0 && !f.hasExp);
    var zero = s.tone === "zero" || unbought;
    rows += '<div style="padding:6px 0;border-top:1px solid rgba(255,255,255,.05);' + (zero ? "opacity:.5;" : "") + '">'
      + '<div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap">'
      + '<b style="font-size:11px;letter-spacing:-.01em">' + esc(s.name) + "</b>"
      + '<span class="c5r-src">' + esc(unbought ? "미구매" : s.tag) + "</span>"
      + '<span class="mono" style="margin-left:auto;font-size:10px;color:' + RED + ';white-space:nowrap">♨️ ' + n3(s.sauna) + " · 🧪 " + n3(s.exp) + "</span></div>"
      + '<div style="font-size:9px;color:' + DIM2 + ';margin-top:2px;line-height:1.45">' + esc(s.when) + "</div></div>";
  }
  return '<details class="tlstep" style="margin-top:8px;border:0;border-top:1px solid rgba(255,255,255,.06);border-radius:0;background:transparent;padding-top:9px">'
    + '<summary style="list-style:none;cursor:pointer;display:flex;align-items:center;gap:6px;flex-wrap:wrap">'
    + '<span style="font-size:10px;letter-spacing:.12em;color:' + DIM2 + '">어디서 얼마나 들어오나 · ' + (f.hasExp ? "EXP 패스 포함" : "무료 패스 기준") + "</span>"
    + '<span style="display:inline-flex;align-items:center;gap:4px;font-size:10px;color:#ffc2c2;background:#141414;border:1px solid rgba(239,68,68,.3);border-radius:99px;padding:2px 7px;white-space:nowrap">'
    + "♨️ 패스분 " + n3(f.saunaPass) + "장" + (f.saunaShop ? " + 코인샵 " + n3(f.saunaShop) : "") + " · 🧪 " + n3(f.expIn) + "점</span>"
    + '<span class="tl-arr" style="margin-left:auto" aria-hidden="true"></span></summary>'
    + '<div style="padding-top:7px">' + rows
    + '<div class="ir-s" style="margin-top:6px">패스로 확정되는 몫은 <b>♨️ ' + n3(f.saunaPass) + '장(무료 2' + (f.hasExp ? ' + EXP 12' : '') + ') · 🧪 패스분 ' + n3(f.expPass) + '점</b>이고, 서플라이로 <b>' + n3(f.expIn - f.expPass) + '점</b>이 더 쌓이에요. '
    + "코인샵 사우나 <b>" + n3(f.saunaShop) + "장(150코인)</b>은 별도 구매라 <b>코인 계획에 따라 달라져요</b> — 사면 합계 " + n3(f.saunaIn) + "장, 사지 않으면 " + n3(f.saunaPass) + "장이에요. "
    + "전체(본섭 포함)는 ♨️ " + n3(f.saunaAll) + "장 · 🧪 " + n3(f.expAll) + "점이에요. "
    + "<b>상급 EXP 교환권은 260레벨부터</b> 쓸 수 있고, <b>VIP 사우나 1장 = 30분</b>이에요. "
    + "코인샵 30장(150코인)은 블랙 큐브·화이트 에디셔널 큐브 등 필수템을 먼저 산 뒤 남는 코인으로, VIP 사우나는 <b>282·284 병목</b>에 쓰세요.</div>"
    + '<div class="ir-s" style="margin-top:6px">' + expWeeklyNote(f) + "</div>"
    + "</div></details>";
}

/* ── 목표별 추천 장비(강화 컷) ──────────────────────────────────────── */
var GOAL_CUT = {
  emerald: {
    start: "도전자 8세트 그대로 260까지 — 17성 이하 · 에픽 2줄이면 충분해요. 아케인 장갑·칠흑·해방은 목표 밖.",
    "200": "도전자 8세트 유지 · 여명 4부위는 여유 될 때만 17성. 아케인 장갑·칠흑·해방은 목표 밖.",
    "260": "260 달성으로 목표 완료 — 해방·칠흑·아케인 장갑은 목표를 올릴 때 챙기세요."
  },
  diamond: {
    start: "도전자 8세트로 200~260을 버티고, <b>18성 아케인 장갑 1부위</b>와 <b>여명 4부위 17성</b>까지가 목표예요.",
    "200": "17~18성 · 유니크 2줄 중심 · 보조·엠블렘만 레전드리 2줄. 칠흑·22성·에테르넬은 목표 밖.",
    "260": "아케인 장갑 1부위(18성) + 여명 4부위 17성을 유지하고 275까지 올려요. 해방은 선택이에요.",
    "270": "270~274는 같은 장비로 레벨만 올려요 — 칠흑·22성 추가 투자는 목표 밖.",
    "275": "275 달성으로 목표 완료 — 해방은 원할 때만(패스 보유 시 최단, 미보유 시 2/18경)."
  },
  master: {
    start: "도전자 8부위로 버티다가 <b>아이템 버닝 10단계(방어구 22성)</b> + <b>여명 4부위</b> + 파풀마로 <b>노멀 힐데</b>를 깨는 세팅이에요. 해방·칠흑은 선택.",
    "200": "18성 아케인 3부위 · 여명 17~18성 · 레전드리 2~3줄(무기 3줄).",
    "260": "보조무기 레전드리 2줄 → 여명 4부위 17성 → 아케인 3부위(3카5아) 순서로 맞춰요.",
    "270": "3카5아 = <b>카루타 3부위 + 아케인 5부위(무기·견장·장갑·신발·망토)</b> 중 3부위 18성. 칠흑은 눈(마깃안)부터.",
    "275": "해방 준비 구간 — 무기·보조는 최소 투자만 하고 280에서 해방한 뒤 몰아서 투자해요.",
    "280": "280 + 제네시스 해방으로 목표 완료 — 해방 뒤 무기 레전드리 3줄·심연의 환생의 불꽃 순서."
  },
  gm281: {
    start: "도전자 8부위에서 시작해 <b>도전자 방어구 22성(아이템 버닝 10단계) + 여명 + 마깃안</b> + <b>하드 힐데 1인</b>이 목표예요.",
    "200": "18~19성 · 아이템 버닝 PLUS 10단계로 방어구 22성 · 무기·보조 레전드리 3줄.",
    "260": "보조무기 레전드리 2줄 → 여명 4부위 17성 → 마깃안(눈) 구매 → 도전자 22성 순서로 맞춰요.",
    "270": "도전자 22성 + 여명 <b>가엔링·데브펜</b> + 칠흑 1~2(<b>마깃안</b>·거공) · 무기 22성은 선택.",
    "275": "해방 준비 — 280·281까지 레벨을 올리고 하드 힐데 1인 격파를 준비해요.",
    "280": "281까지 올린 뒤 하드 힐데 1인 격파로 그랜드마스터 게이트를 통과하세요."
  },
  gm285: {
    start: "도전자 8부위에서 시작해 <b>도전자 22성 + 여명 + 마깃안 + 285레벨 + 하드 힐데 1인</b>이 목표예요.",
    "200": "18~19성 · 22성 1~2부위 · 무기·보조·엠블렘 레전드리 3줄.",
    "260": "보조무기 레전드리 2줄 → 여명 4부위 17성 → 마깃안(눈) 구매 → 도전자 22성 순서로 맞춰요.",
    "270": "도전자 22성 + 여명 + 마깃안(칠흑 1~2) · 아이템 버닝 PLUS 10단계 · 해방 퀘스트 선행.",
    "275": "해방 준비 — 무기·보조 최소 투자, 280을 찍고 해방한 뒤 무기 잠재에 몰아줘요.",
    "280": "280 아르테리아 심볼과 284 하이퍼 성장의 비약으로 285를 찍고, 해방 뒤 카르시온으로 넘어가요.",
    "285": "285 + 하드 힐데 1인으로 목표 완료 — 카르시온 사냥과 힐데 미션으로 이어져요."
  },
  challenger: {
    start: "도전자 8부위에서 시작해 <b>에테르넬·22성·칠흑 다수</b>, 힐데 익스트림 1인이 목표예요.",
    "200": "22성 다수 · 에테르넬 2~3부위 · 레전드리 3줄 전부.",
    "260": "보조무기 레전드리 → 여명 <b>가엔링·데브펜만</b> 17성(얼굴·귀고리는 루컨마·커포링으로 교체) → 에테르넬/22성.",
    "270": "22성 다수 + 에테르넬 2~3(카루타 대체) · 칠흑 다수 · 해방 퀘스트 선행.",
    "275": "해방 준비 — 익스트림/노멀 세렌·칼로스·카링 대비 세팅과 함께 280을 찍어요.",
    "280": "해방 후 무기 22성 3줄 · 칠흑 다수 마무리 · 285와 익스트림 힐데 1인 준비.",
    "285": "285 + 150,000점 + 힐데 익스트림 1인으로 챌린저 목표 완료."
  }
};
function goalCutBox(stage) {
  return "";
  var G = goalProf();
  var k = G.key || "gm285";
  var tb = GOAL_CUT[k] || GOAL_CUT.gm285;
  var line = tb[stage] || "";
  if (!line) return "";
  return '<div class="c5r-goalcut"><b style="color:#ffb4b4">🎯 ' + esc(G.label || "") + ' 추천 장비</b> · ' + line + "</div>";
}

/* ── 200~260 사냥터 한 칸 (수령 보상 포함) ───────────────────────────── */
function stageRow(ctx, s, idx, now, opt) {
  opt = opt || {};
  var h = '<div style="padding:10px 0;' + (idx ? LINE : "") + '">';
  h += '<div style="display:grid;grid-template-columns:19px 28px minmax(0,1fr);gap:8px">'
    + '<span class="rn" style="width:19px;height:19px;margin-top:1px">' + (idx + 1) + "</span>"
    + icxBox(ctx, "symbols", s.sym, s.emo, 28, 7)
    + '<div style="min-width:0">'
    + '<div style="display:flex;align-items:baseline;gap:6px;flex-wrap:wrap">'
    + '<span style="font-size:13px;font-weight:700;letter-spacing:-.01em">' + esc(s.region) + "</span>"
    + '<span class="rlv" style="text-align:left">' + esc(bandText(s)) + "</span>"
    + (s.min ? '<span style="font-size:9.5px;font-weight:700;padding:2px 6px;border-radius:6px;background:#171717;border:1px solid #2f2f2f;color:#fda4af;white-space:nowrap">⏱ ' + esc(s.min) + "</span>" : "")
    + (now ? '<span class="nowtag">지금</span>' : "") + "</div>"
    + '<div style="font-size:12.5px;font-weight:700;color:#eef1f7;margin-top:3px;line-height:1.35">' + mapTitle(s.main) + "</div>"
    + (s.mob ? '<div class="rlv" style="text-align:left;font-weight:500;margin-top:2px">' + esc(s.mob) + "</div>" : "")
    + (s.force ? '<div class="rlv" style="text-align:left;font-weight:500;margin-top:1px">' + esc(s.force) + "</div>" : "")
    + "";
  if (s.alts && s.alts.length) {
    h += altsBlock(s.alts, !!s.janus, null, forceNum(s.force));
  }
  if (s.memo) h += '<div class="ir-s" style="margin-top:4px">' + s.memo + "</div>";
  h += "</div></div>";
  var rews = opt.noRew ? [] : (s.rew || []);
  for (var k = 0; k < rews.length; k++) {
    var rb = rewBox(ctx, rews[k]);
    if (rb) h += '<div style="margin:8px 0 0 55px">' + rb + "</div>";
  }
  h += "</div>";
  return h;
}

/* ── 대체 사냥터 목록 — 라벨은 위 줄, 칩은 같은 폭 그리드 (v138)
   전에는 flex-wrap 이라 3개 중 1개만 다음 줄로 떨어져 어색했어요. */
function forceNum(s) {
  /* «어센틱 260» → 260 · «색깔이 옅은 가을 3 (280)» → 280(괄호 안 우선 — 맵 이름의 숫자를 집지 않게) */
  var t = String(s || "");
  var m = t.match(/\((\d+)\)/) || t.match(/(\d+)/);
  return m ? Number(m[1]) : 0;
}
function altsBlock(alts, dim, size, maxForce) {
  if (!alts || !alts.length) return "";
  var fs = size || 10;
  var cols = Math.min(3, alts.length), hasJ = false, hi;
  for (hi = 0; hi < alts.length; hi++) if (janusRec(alts[hi])) { hasJ = true; break; }
  var h = '<div style="margin-top:6px">'
    + '<div style="font-size:9.5px;color:' + DIM2 + '">대체 · 자리 없을 때'
    + (hasJ ? '<span style="margin-left:5px;font-weight:700;color:#a7f3d0">· 배치도 버튼으로 배치도 열기</span>' : '') + '</div>'
    + '<div style="display:grid;grid-template-columns:repeat(' + cols + ',minmax(0,1fr));gap:4px;margin-top:3px">';
  var over = [];
  for (var i = 0; i < alts.length; i++) {
    /* v139 (뮤즈 v138 P1) — 대체 사냥터의 ( ) 안 숫자는 어센틱 포스 요구치어요.
       지금 구간 포스보다 높은 곳은 «대체»로 적어 두면 그냥 갈 수 있는 곳처럼 읽힌다 → 아래에 포스 부족 안내를 붙여요. */
    var need = forceNum(alts[i]);
    if (maxForce && need && need > maxForce) over.push(need);
    h += mapChip(alts[i], "display:inline-flex;align-items:center;justify-content:center;width:100%;"
      + "min-height:0;height:auto;font-size:" + fs + "px;line-height:1.25;padding:4px 5px;font-weight:600;"
      + "color:#cfd6e6;text-align:center;white-space:normal;word-break:keep-all", dim);
  }
  h += "</div>";
  if (over.length && maxForce) {
    h += '<div style="font-size:9.5px;color:#fda4af;margin-top:3px;line-height:1.4">⚠️ <b>포스 부족</b> — 지금 구간 포스 <b>'
      + maxForce + '</b>보다 높은 곳(<b>' + over.join("·") + '</b>)은 그대로는 입장이 안 돼요. '
      + '어센틱 포스는 <b>일일 퀘스트·심볼</b>로 먼저 올린 뒤 가세요.</div>';
  }
  return h + "</div>";
}

/* ── v146 · 260~289 1업 소재 수 계산 ───────────────────────────────────
   · 몹 기본 경험치(나무위키·everymaple 2026-12) × 렙차 보정(본섭 공식 표) × 30분 마릿수(젠당 마릿수 × 240젠)
     × 가성비 도핑 배율
   · 도핑 배율 = 4.70 (추가 +370%) ~ 4.95 (룬 평균 +25% 포함 추가 +395%)
     = 챌섭 1.5배(+50%) + 3배 경쿠(+200%) + 추경 50%(+50%) + 익골(+10%) + VIP 경험(+15%)
       + 하이퍼스탯(+10%) + 쓸심(+35%)  [아티팩트는 챌섭 미적용이라 제외]
   · 일반 월드(gw)는 챌린저스 비기너 1.5배(+50%)를 뺀 4.20~4.45배로 계산
   · 필요 경험치는 core.js DK.expNeed(260~289 실측 표) */
var GRAN_DOPE_LO = 4.70, GRAN_DOPE_HI = 4.95, GRAN_SPAWN_PER_30M = 240;
function granDiffMul(lv, mobLv) {
  var d = lv - mobLv;
  if (d >= -1 && d <= 1) return 1.20;
  if ((d >= 2 && d <= 4) || (d <= -2 && d >= -4)) return 1.10;
  if ((d >= 5 && d <= 9) || (d <= -5 && d >= -9)) return 1.05;
  if (d === 10 || d === -10) return 1.00;
  if (d >= 11 && d <= 20) return (99 - Math.floor((d - 11) / 2)) / 100;
  if (d >= 21 && d <= 39) return (110 - d) / 100;
  if (d >= 40) return 0.70;
  if (d <= -11 && d >= -20) return (110 + d) / 100;
  if (d <= -21 && d >= -35) return (70 + (d + 21) * 4) / 100;
  if (d <= -36 && d >= -39) return 0.10;
  return 0.10;
}
/* 캐릭터 어센틱포스 합 — Open API symbols 의 authentic · grand · prime force 합 (없으면 null) */
function granAuthForce(ctx) {
  var d = null;
  try { d = dataOf(ctx) || null; } catch (e) { d = null; }
  var sy = d && d.symbols;
  if (!sy) return null;
  var keys = ["authentic", "grand", "prime"], tot = 0, has = false, i, j, arr;
  for (i = 0; i < keys.length; i++) {
    arr = sy[keys[i]] || [];
    for (j = 0; j < arr.length; j++) {
      var f = Number((arr[j] || {}).force);
      if (isFinite(f) && f > 0) { tot += f; has = true; }
    }
  }
  if (!has) return null;
  /* 챌린저스 월드는 버닝 BEYOND(+100 어센틱포스)가 상시 적용돼요 — 심볼 force 합에 더해요 */
  if (String(d.world || "").indexOf("챌린저스") >= 0) tot += 100;
  return tot;
}
/* v146 — Lv.270~284 구간은 캐릭터 어센틱포스로 들어갈 수 있는 후보(main+alts, c5_janus_imgs 보유 맵) 중
   구간 평균 «몹 경험치 × 렙차 보정 × 젠당 마릿수» 가 가장 높은 맵을 main 으로 올려요.
   · 포스를 모르면 기본 main 그대로 · 260~269(하이퍼 버닝 MAX)와 285+ 는 그대로 둬요 */
function granPickMain(ctx, g) {
  if (!g || g.lo < 270 || g.lo > 284) return g;
  var force = granAuthForce(ctx);
  if (force === null) return g;
  var parse = function (x) { return String(x).replace(/\s*\(\s*\d+\s*\)\s*$/, ""); };
  var baseMain = parse(g.main);
  var sameN = [baseMain], lowN = [], i, n;
  var pushU = function (arr, x) { if (x && arr.indexOf(x) < 0) arr.push(x); };
  for (i = 0; i < (g.alts || []).length; i++) pushU(sameN, parse(g.alts[i]));
  for (i = 0; i < (g.low || []).length; i++) pushU(lowN, parse(g.low[i]));
  var scoreOf = function (nm) {
    var m = GRAN_MAPS[nm]; if (!m || m.force > force) return null;
    var sc = 0, cnt = 0;
    for (var lv = g.lo; lv <= Math.min(g.hi, 289); lv++) { sc += m.exp * granDiffMul(lv, m.lv) * m.spawn; cnt++; }
    return cnt ? sc / cnt : 0;
  };
  var bestOf = function (arr) {
    var bn = null, bs = -1;
    for (var j = 0; j < arr.length; j++) {
      var sc = scoreOf(arr[j]);
      if (sc !== null && sc > bs + 1e-6) { bs = sc; bn = arr[j]; }
    }
    return bn;
  };
  /* v147 — 포스가 충분하면 «밴드의 몹 레벨» 동급(alts)만 써요. 기본 main 이 들어갈 수 있으면 그대로 유지.
     포스가 부족해 동급 후보가 하나도 안 들어가면, 포스가 맞는 하위 후보(low)에서 고릅니다. */
  var mainName = null, sameFeasible = false;
  if (scoreOf(baseMain) !== null) { mainName = baseMain; sameFeasible = true; }
  else {
    mainName = bestOf(sameN);
    if (mainName) sameFeasible = true;
    else mainName = bestOf(lowN);
  }
  if (!mainName) return g;
  var pool = sameFeasible ? sameN : lowN;
  var altNames = [], altSc = {};
  for (i = 0; i < pool.length; i++) {
    n = pool[i]; if (n === mainName) continue;
    var sc = scoreOf(n); if (sc === null) continue;
    altNames.push(n); altSc[n] = sc;
  }
  if (!sameFeasible) altNames.sort(function (a, b) { return altSc[b] - altSc[a]; });
  altNames = altNames.slice(0, 3);
  var bm = GRAN_MAPS[mainName] || {};
  var out = {};
  for (var k in g) if (Object.prototype.hasOwnProperty.call(g, k)) out[k] = g[k];
  out.main = mainName;
  if (bm.lv) { out.mobLv = bm.lv; out.mobExp = bm.exp; out.spawn = bm.spawn; out.mob = "몹 Lv." + bm.lv; out.force = "어센틱 " + bm.force; }
  var na = [];
  for (i = 0; i < altNames.length; i++) {
    var mm = GRAN_MAPS[altNames[i]];
    na.push(altNames[i] + (mm ? " (" + mm.force + ")" : ""));
  }
  out.alts = na;
  out._picked = true;
  out._forceOk = true;   /* v147: 내 어센틱 포스로 들어갈 수 있는 후보만 골랐어요 — «포스 부족» 경고 끔 */
  return out;
}
function granExpOne(g, lv, gw) {
  var need = (root.DK && root.DK.expNeed) ? root.DK.expNeed(lv) : 0;
  if (!need || !g.mobExp || !g.spawn) return null;
  var kills = g.spawn * GRAN_SPAWN_PER_30M;
  var perKill = g.mobExp * granDiffMul(lv, g.mobLv || 261);
  var mlo = GRAN_DOPE_LO - (gw ? 0.5 : 0), mhi = GRAN_DOPE_HI - (gw ? 0.5 : 0);
  var eLo = perKill * kills * mlo, eHi = perKill * kills * mhi;
  return { pctLo: eLo / need * 100, pctHi: eHi / need * 100, jaeLo: need / eHi, jaeHi: need / eLo };
}
function granExpRange(g, gw) {
  var hi = Math.min(g.hi, 289), out = null;
  for (var lv = g.lo; lv <= hi; lv++) {
    var e = granExpOne(g, lv, gw); if (!e) return null;
    if (!out) out = { pctLo: e.pctLo, pctHi: e.pctHi, jaeLo: e.jaeLo, jaeHi: e.jaeHi };
    else {
      if (e.pctLo < out.pctLo) out.pctLo = e.pctLo;
      if (e.pctHi > out.pctHi) out.pctHi = e.pctHi;
      if (e.jaeLo < out.jaeLo) out.jaeLo = e.jaeLo;
      if (e.jaeHi > out.jaeHi) out.jaeHi = e.jaeHi;
    }
  }
  return out;
}
/* v173 — 「1업 약 N~M소재」와 괄호 「(1소재당 약 X~Y%)」를 각각 만들어 NOW 카드·미니 카드에서 나눠 쓰게 했다 */
function granJaeFmt(e) {
  var a = Math.round(e.jaeLo), b = Math.round(e.jaeHi);
  return "1업 약 " + (a === b ? a : a + "~" + b) + "소재";
}
function granPctFmt(e) {
  var p1 = (e.pctLo < 1 || Math.round(e.pctLo * 10) === Math.round(e.pctHi * 10)) ? 2 : 1;
  return e.pctLo.toFixed(p1) + "~" + e.pctHi.toFixed(p1) + "%";
}
function granExpFmt(e, tag) {
  return (tag || "") + granJaeFmt(e) + " (1소재당 약 " + granPctFmt(e) + ")";
}
/* lv 가 구간 안이면 그 레벨 기준, 아니면 구간 전체 범위 */
function granExpText(g, lv, gw) {
  var top = Math.min(g.hi, 289), e = null, tag = "";
  if (lv && lv >= g.lo && lv <= top) {
    e = granExpOne(g, lv, gw);
    if (e) tag = "Lv." + lv + " 기준 ";
  }
  if (!e) e = granExpRange(g, gw);
  return e ? granExpFmt(e, tag) : (g.min || "");
}

/* ── v168 · 현재 레벨 ±1레벨 사냥터 전부를 젠(마릿수) 높은 순으로 ──────
   · maplebuild.kr/janus 전 맵(260~304 · 운영자 추천 빌드 유무무관)을 GRAN_MAPS 에서 모아
     |몹 레벨 − 내 레벨| ≤ 1 인 맵을 젠(마릿수) 내림차순 → 몹 경험치 → 몹 레벨 → 이름 순으로 돌려준다.
   · 포스가 확인되면( granAuthForce ) 들어갈 수 없는 맵에는 «포스 부족» 배지를, 배치도가 없는 맵에는
     «배치도 없음» 칩을 붙인다. 배치도가 있는 맵은 mapTitle 로 «배치도» 팝업 버튼이 된다. */
/* ══ v192 — 지역 입장 최소 레벨 게이트 ══
 *  사용자 지적(2026-12-22): 「299라 울티마플러스지역 못 가는데 울티마플러스 사냥터를 추천해줌」.
 *  지금은 Lv.299 의 ±1레벨 목록에 몹 Lv.300 울티마 폴리스 맵이 들어와 NOW 1순위·미니 카드로 추천됐어요.
 *  지역 입장 최소 레벨보다 캐릭터 레벨이 낮으면 그 지역 사냥터는 NOW 본문 카드 · 대체 사냥터 미니 카드 ·
 *  경험치 효율 사냥 1소재(eeHunt) 같은 추천 후보에서 통째로 뺍니다.
 *   · 세르니움 260(불타는 세르니움 포함) · 호텔 아르크스 265 · 오디움 270 · 도원경 275 · 아르테리아 280 ·
 *     카르시온 285 · 탈라하트 290 · 기어드락 295 · 울티마 폴리스 300
 *   · 표에 없는 지역은 그 지역 맵의 가장 낮은 몹 레벨을 입장 최소 레벨로 봐요(보수적).
 *   · 레벨을 모르면(lv <= 0) 게이트를 걸지 않아요. */
var C5_REGION_MINLV = { '세르니움': 260, '불타는 세르니움': 260, '호텔 아르크스': 265, '오디움': 270, '도원경': 275,
  '아르테리아': 280, '카르시온': 285, '탈라하트': 290, '기어드락': 295, '울티마 폴리스': 300 };
function regionMinLv(reg) {
  var k = String(reg || '');
  if (C5_REGION_MINLV[k] != null) return C5_REGION_MINLV[k];
  var mn = 0, nm;
  for (nm in GRAN_MAPS) {
    if (!Object.prototype.hasOwnProperty.call(GRAN_MAPS, nm)) continue;
    if (GRAN_MAPS[nm] && GRAN_MAPS[nm].reg === k) { if (!mn || GRAN_MAPS[nm].lv < mn) mn = GRAN_MAPS[nm].lv; }
  }
  return mn;
}
function regionOpenAt(reg, lv) {
  if (!(lv > 0)) return true;
  var mn = regionMinLv(reg);
  return !(mn > 0) || lv >= mn;
}
function granLevelList(lv) {
  var out = [], k, m;
  for (k in GRAN_MAPS) {
    if (!Object.prototype.hasOwnProperty.call(GRAN_MAPS, k)) continue;
    m = GRAN_MAPS[k];
    if (Math.abs(m.lv - lv) <= 1 && regionOpenAt(m.reg, lv)) out.push({ name: k, m: m });
  }
  out.sort(function (a, b) {
    return (b.m.spawn - a.m.spawn) || (b.m.exp - a.m.exp) || (b.m.lv - a.m.lv)
      || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
  });
  return out;
}
function granRecListHtml(ctx, lv, gw) {
  ensureRoadStyle();   /* v245 — CSS 누락 방지: 이 함수만 불려도 #c5road-style 주입 */
  var all = granLevelList(lv), list = [], force = granAuthForce(ctx), h = "", i, r, m, e, lack, have;
  /* v173 — 사용자 지시 «야누스배치없는사냥터는 추천하지마»: 야누스 배치도(janusRec)가 있는 사냥터만 추천해요.
     배치도가 없는 곳은 본문 카드·가로 스크롤 미니 카드 모두에서 빼고, 개수(N곳)도 걸러진 목록 기준이에요. */
  for (i = 0; i < all.length; i++) if (janusRec(all[i].name)) list.push(all[i]);
  if (!all.length) return '<div class="c5r-rec-none">Lv.' + lv + " ±1레벨 사냥터 정보가 아직 없어요 — 지금 공개된 최고 레벨 사냥터는 몹 Lv.304 (울티마 폴리스)예요.</div>";
  if (!list.length) return '<div class="c5r-rec-none">Lv.' + lv + " ±1레벨 사냥터 " + all.length + "곳에는 야누스 배치도가 없어 추천에서 뺐어요 — 배치도가 있는 사냥터만 추천해요.</div>";
  var st = stageOf(lv);
  /* v169 — 지금 카드: 1위 사냥터 1곳만 크게(본문 카드) + 나머지는 가로 스크롤 미니 카드.
     선정: ① 포스 충족 ② 야누스 배치도 있음 ③ 젠(마릿수) → 경험치 큰 순
           ④ 파운틴 없이 3야누스만 가능한 맵(배치도 메타 f 없음) 우선 ⑤ 몹 레벨 큰 순 ⑥ 이름 순
     (v170 — 동률일 때 몹 레벨보다 «파운틴 없음»을 먼저 본다) */
  function rankOf(x) {
    var mm = x.m, rc = janusRec(x.name);
    return [ (force === null || mm.force <= force) ? 1 : 0, rc ? 1 : 0, mm.spawn, (rc && !rc.f) ? 1 : 0, mm.exp, mm.lv ];
  }
  function better(a, b) {
    var A = rankOf(a), B = rankOf(b);
    for (var k = 0; k < A.length; k++) { if (A[k] !== B[k]) return A[k] > B[k]; }
    return a.name < b.name;
  }
  var mainShot = list[0];
  for (i = 1; i < list.length; i++) if (better(list[i], mainShot)) mainShot = list[i];
  /* v192 — 헤더의 몹 레벨 범위는 실제 추천 목록의 최소~최대 몹 레벨로 적어요(입장 레벨 게이트로 빠진 지역이 있으면 lv+1 까지 안 나와요) */
  var hMin = list[0].m.lv, hMax = list[0].m.lv;
  for (i = 1; i < list.length; i++) { if (list[i].m.lv < hMin) hMin = list[i].m.lv; if (list[i].m.lv > hMax) hMax = list[i].m.lv; }
  h += '<div class="c5r-rec-head"><span class="mono">NOW · Lv.' + lv + ' 기준 · 몹 Lv.' + hMin + "~" + hMax + " 사냥터 " + list.length + '곳' + (st.region ? ' · ' + esc(st.region) : '') + '</span>'
    + '<span class="c5r-rec-sort">젠(마릿수) 높은 순</span></div>'
    + '<div class="ir-s" style="margin-top:3px">몹 레벨 <b>±1</b>이면 경험치 <b>+20%</b> · 사냥터 이름을 누르면 <b>배치도</b>가 떠요</div>';

  /* ── 본문 카드 — 1위 1곳 ── */
  m = mainShot.m;
  have = !!janusRec(mainShot.name);
  lack = (force !== null && m.force > force);
  e = granExpOne({ mobExp: m.exp, spawn: m.spawn, mobLv: m.lv }, lv, gw);
  /* v173 — 1소재당 % 를 괄호로 바로 옆에: 「1업 약 77~81소재 (1소재당 약 1.2~1.3%)」 */
  var expTxt = e ? granExpFmt(e) : '';
  h += '<div class="c5r-maincard" style="display:flex;align-items:center;gap:10px;margin-top:8px;min-width:0">'
    + icxBox(ctx, "symbols", st.sym, st.emo, 42, 12)
    + '<div style="min-width:0;flex:1">'
    + '<div style="font-size:20px;font-weight:800;letter-spacing:-.03em;line-height:1.15">' + (have ? mapTitle(mainShot.name) : esc(mainShot.name)) + '</div>'
    + '<div style="font-size:11px;color:' + DIM + ';margin-top:4px">' + esc(m.reg || st.region || '')
      + ' · 몹 Lv.' + m.lv + ' · <b>' + m.spawn + '마리</b> · 어센틱 ' + m.force
      + (expTxt ? ' · ⏱ ' + esc(expTxt) : '') + '</div>'
    + '<div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:4px">'
      + (have ? '<span style="font-size:9.5px;font-weight:700;padding:2px 6px;border-radius:6px;background:#0f1a16;border:1px solid rgba(52,211,153,.35);color:#a7f3d0">🌿 ' + esc(janusTag(janusRec(mainShot.name))) + '</span>'
        : '<span class="c5r-recnone">배치도 없음</span>')
      + (lack ? '<span class="c5r-recwarn">포스 부족</span>' : '')
    + '</div></div></div>';

  /* ── 나머지 — 1줄 가로 스크롤 미니 카드 ── */
  if (list.length > 1) {
    h += '<div class="c5r-altstrip" style="display:flex;flex-wrap:nowrap;overflow-x:auto;gap:6px;margin-top:9px;-webkit-overflow-scrolling:touch;padding-bottom:3px">';
    for (i = 0; i < list.length; i++) {
      r = list[i]; if (r === mainShot) continue;
      m = r.m; have = !!janusRec(r.name); lack = (force !== null && m.force > force);
      e = granExpOne({ mobExp: m.exp, spawn: m.spawn, mobLv: m.lv }, lv, gw);
      h += '<div class="c5r-altcard" style="flex:0 0 auto;min-width:112px;max-width:168px;padding:7px 8px;border:1px solid rgba(255,255,255,.09);border-radius:9px;background:#14151a">'
        + '<div class="c5r-altname" style="font-size:11.5px;font-weight:700;line-height:1.28">'
        + (have
            ? '<button type="button" class="c5j-hit" style="font-size:11.5px;font-weight:700;line-height:1.28;color:#eef1f7"'
              + ' data-janus="' + esc(janusKey(r.name)) + '" aria-label="' + esc(r.name) + ' ' + esc(janusTag(janusRec(r.name))) + ' 보기"'
              + ' onclick="C5_JANUS.open(event,this)">' + esc(r.name) + ' <span class="c5j-ic" aria-hidden="true">🗺️</span>' + C5J_HINT + '</button>'
            : '<span style="color:#aeb6c8">' + esc(r.name) + '</span>')
        + '</div>'
        + (have ? '' : '<span class="c5r-recnone" style="margin-left:0">배치도 없음</span>')
        + '<div class="c5r-recmeta" style="margin-top:3px;font-size:10px;line-height:1.35;color:' + DIM2 + '">'
          + '몹 Lv.' + m.lv + ' · <b>' + m.spawn + '마리</b><br>어센틱 ' + m.force
          + (lack ? ' · <span class="c5r-recwarn">포스 부족</span>' : '')
          /* v173 — 미니 카드에도 「1업 약 N~M소재 (1소재당 약 X~Y%)」를 괄호째 붙여요. 좁은 카드라
             «1업 …소재»와 «(1소재당 …%)» 각각은 nowrap 으로 묶어 두 토막 사이에서만 줄이 바뀌게 했어요 */
          + (e ? '<br>⏱ <span style="white-space:nowrap">' + esc(granJaeFmt(e)) + '</span> <span style="white-space:nowrap">(1소재당 약 ' + esc(granPctFmt(e)) + ')</span>' : '')
        + '</div></div>';
    }
    h += '</div>';
  }
  return h;
}

/* ── 그란디스 사냥터 한 칸 (수령 보상 + 구간 지급 포함) ─────────────── */
function granRow(ctx, g, idx, now, opt) {
  opt = opt || {};
  g = granPickMain(ctx, g);
  var h = '<div style="padding:11px 0;' + (idx ? LINE : "") + '">'
    + '<div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap">'
    + icxBox(ctx, "symbols", g.sym, g.emo, 28, 7)
    + '<b style="font-size:12.5px;letter-spacing:-.01em">' + esc(g.region) + "</b>"
    + '<span class="rlv" style="text-align:left">' + esc(bandText(g)) + "</span>"
    + '<span class="pill lv">' + esc(g.force) + "</span>"
    /* 솔 야누스 30레벨(야누스 3개 + 파운틴) 설치 사냥 기준 맵임을 카드마다 밝힌다 (v131) */
    + (g.janus ? '<span style="font-size:9.5px;font-weight:700;padding:2px 6px;border-radius:6px;background:#0f1a16;border:1px solid rgba(52,211,153,.35);color:#a7f3d0;white-space:nowrap" title="솔 야누스 30레벨 설치 사냥 — 배치도 버튼을 누르면 최신 배치도가 떠요">🌿 3야누스</span>' : "")
    + ((g.mobExp || g.min) ? '<span style="font-size:9.5px;font-weight:700;padding:2px 6px;border-radius:6px;background:#171717;border:1px solid #2f2f2f;color:#fda4af;white-space:normal;line-height:1.5;max-width:100%">⏱ ' + esc(granExpText(g, lvKnown(ctx) ? levelOf(ctx) : 0, !!opt.gw)) + "</span>" : "")
    + (now ? '<span class="nowtag">지금</span>' : "")
    + "</div>"
    + '<div style="margin:7px 0 0 35px">'
    /* v138 — 메인 사냥터 이름 뒤에 붙던 몹 레벨 칩을 다음 줄로 내리고(이름 옆 빈 여백 제거),
       대체 사냥터 3개는 같은 폭 3칸 그리드로 놓아 «하나만 다음 줄» 이 사라지게 했다 */
    + '<div style="font-size:13px;font-weight:700;line-height:1.35">' + mapTitle(g.main) + "</div>"
    + (g.mob ? '<div class="rlv" style="text-align:left;font-weight:500;margin-top:2px">' + esc(g.mob) + "</div>" : "")
    + altsBlock(g.alts, g.janus, null, g._forceOk ? 0 : forceNum(g.force))
    /* g.memo 는 이 파일이 직접 쓴 문자열(내부 데이터)이라 그대로 넣는다 —
       esc() 로 감싸면 <b>270·272·274 사냥 블록</b> 같은 태그가 글자로 보인다(#P0 문구) */
    + '<div class="ir-s" style="margin-top:4px">' + ((opt.gw && g.gwMemo) ? g.gwMemo : g.memo)
    + (!opt.gw && g.days ? " · <b>하루 1시간 사냥 기준 " + esc(g.days) + "</b>" : "") + "</div>"
    /* v137 — 285+ 카르시온 배치도 제외 안내 */
    + (g.janusExcl ? '<div class="ir-s" style="margin-top:4px;padding:5px 8px;border:1px dashed rgba(239,68,68,.35);border-radius:7px;color:#fecaca">🗺️ <b>' + esc(g.janusExcl) + "</b> — 3야누스+파운틴 배치도는 260~284 구간에만 있어요.</div>" : "")
    + "</div>";
  if (g.grants && !opt.noRew) {
    h += '<div style="margin:7px 0 0 35px;font-size:10px;color:#aeb6c8;line-height:1.5"><b style="color:#ffd7d7">이 구간 레벨 보상</b> · ' + esc(g.grants) + "</div>";
  }
  var rews = opt.noRew ? [] : (g.rew || []);
  for (var k = 0; k < rews.length; k++) {
    var rb = rewBox(ctx, rews[k]);
    if (rb) h += '<div style="margin:8px 0 0 35px">' + rb + "</div>";
  }
  h += "</div>";
  return h;
}

/* ── 6차 전직(아케인스톤 100억) 안내 ─────────────────────────────────── */
var SIXTH_DOPE = [
  { label: "경험치 4배 쿠폰", group: "buffs", key: "경쿠3배", emo: "🎟️", note: "워밍업 챌린지 보상분" },
  { label: "VIP 부스터 1~2개", group: "rewards", key: "vip_booster", emo: "⚡", note: "워밍업 6미션 합계 40개 · 미션 달성 후 [완료하기]로 수령" },
  { label: "익스트림 골드", group: "buffs", key: "익스골드" },
  { label: "경험치 뿌리기 / MVP", group: "buffs", key: "mvp" },
  { label: "룬", group: "buffs", key: "룬", emo: "🔮" },
  { label: "D.Va 메카 가동", group: "buffs", key: "D.Va가동", emo: "🤖", note: "자폭 OFF" }
];

function sixthStepBody(ctx) {
  var known = lvKnown(ctx), body = "", i;
  body += '<div style="padding:10px 2px 2px;display:flex;align-items:flex-end;gap:11px;flex-wrap:wrap">'
    + '<div class="mono" style="font-size:31px;font-weight:800;line-height:.95;color:' + RED + ';letter-spacing:-.03em">100억</div>'
    + '<div style="min-width:0;padding-bottom:2px">'
    + '<div style="font-size:13px;font-weight:800;letter-spacing:-.02em;line-height:1.3">아케인스톤 <b style="color:' + RED + ';">1개</b>만 채우면 6차 전직 완료</div>'
    + '<div style="font-size:10px;color:' + DIM2 + ';margin-top:3px;line-height:1.45">2025년 말 완화로 <b>7개 → 1개</b> · 스토리 연출은 건너뛸 수 있어요</div>'
    + "</div></div>";
  body += '<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin:11px 0 2px">'
    + '<div style="background:#141414;border:1px solid rgba(239,68,68,.3);border-radius:9px;padding:8px 7px;text-align:center;min-width:0">'
    + '<b class="mono" style="display:block;font-size:13px;color:' + RED + ';white-space:nowrap">1개</b>'
    + '<span style="display:block;font-size:9px;color:' + DIM2 + ';margin-top:2px;line-height:1.3">아케인스톤<br>100억</span></div>'
    + '<div style="background:#141414;border:1px solid #292929;border-radius:9px;padding:8px 7px;text-align:center;min-width:0">'
    + '<b style="display:block;font-size:12px;color:#eef1f7;white-space:nowrap">리멘</b>'
    + '<span style="display:block;font-size:9px;color:' + DIM2 + ';margin-top:2px;line-height:1.3">세계가 끝나는 곳<br>1-9</span></div>'
    + '<div style="background:#141414;border:1px solid #292929;border-radius:9px;padding:8px 7px;text-align:center;min-width:0">'
    + '<b class="mono" style="display:block;font-size:13px;color:' + RED + ';white-space:nowrap">5분</b>'
    + '<span style="display:block;font-size:9px;color:' + DIM2 + ';margin-top:2px;line-height:1.3">풀도핑 기준<br>(부스터 없이 10분)</span></div>'
    + "</div>";
  var steps = [
    { n: "1", t: "받을 것 먼저 챙기기 — <b>워밍업 챌린지</b>",
      /* v138 — 출처(공식 1.2.422 워밍업 챌린지)와 수령 시점을 분리. «달성 즉시 지급» 처럼 읽히던
         문구를 공식대로 «미션 달성 후 [완료하기]로 수령» 으로 통일했다(QA P1) */
      d: "<b>총량과 받는 시점을 나눠 보세요</b> — 총량은 <b>공식 1.2.422 워밍업 챌린지</b> 기준 <b>4배 쿠폰 8장 · VIP 부스터 40개 · 심볼 600개</b>예요. <b>모든 미션 보상은 자동 지급이 아니라, 미션 달성 후 이벤트 창에서 [완료하기]를 눌러 수령</b>해요(보스 미션도 격파 후 [완료하기]). 생성·5차·250·6차는 그 단계를 밟은 직후에, 벨룸(카오스)·루시드(이지)는 격파한 뒤에 받을 수 있어 260에 한꺼번에 다 있는 게 아니에요 → <b>받은 만큼만</b> 270·272·274 블록에 쓰세요. <b>미수령분(이벤트 창에 남은 보상)은 3/17 23:59에 소멸</b>하고, <b>[완료하기]로 이미 받은 4배 쿠폰·VIP 부스터는 3/18 02:00까지 사용</b>해야 해요(대부분의 이벤트 보상 사용 마감)."
        /* v137 — 공홈 1.2.422 · 워밍업 챌린지(1437) 미션 6종·보상표를 그대로 옮겨 적는다(QA P1)
           · 참여 대상: «12/17 점검 후 생성 캐릭터»(제로는 챕터 2 완료) · 보상 수령 내역은 메이플ID 내 모든 캐릭터 공유
           · 보스 미션은 연습 모드도 인정(‘전체 페이즈 연습’ 선택 시) */
        + '<details style="margin-top:6px;border:1px solid #292929;border-radius:8px;background:#141414">'
        + '<summary style="cursor:pointer;padding:6px 8px;font-size:10.5px;font-weight:800;color:#ffd7d7;list-style:none;display:flex;align-items:center;gap:5px">📋 미션 6종 · 보상표 (공식 1.2.422)<span class="c5chev" aria-hidden="true"></span></summary>'
        + '<div style="padding:2px 8px 8px;font-size:10px;line-height:1.6;color:#aeb6c8">'
        + '<b style="color:#eef1f7">① 캐릭터 최초 생성 완료</b> — 4배 쿠폰 2 · VIP 버프(경험치) 10 · 스페셜 명예의 훈장 50 · 달콤한 정령(30일) 1<br>'
        + '<b style="color:#eef1f7">② 5차 전직 완료</b> — 4배 쿠폰 2 · 경험의 코어 젬스톤 20 · 선택 아케인심볼 교환권 500 · VIP 부스터 10<br>'
        + '<b style="color:#eef1f7">③ 250레벨 달성</b> — 4배 쿠폰 2 · VIP 부스터 10 · 이벤트 링 3종 선택권 1 + 전용 레전드리 잠재 스크롤 100% 1 + 전용 골드 큐브 50<br>'
        + '<b style="color:#eef1f7">④ 6차 전직 완료</b> — 4배 쿠폰 2 · 선택 심볼 교환권 100 · VIP 사우나 이용권 2 · 솔 에르다/솔 에르다 조각 선택권 5<br>'
        + '<b style="color:#eef1f7">⑤ 벨룸(카오스) 1인 격파</b> — VIP 부스터 20 · 카르마 검은 환생의 불꽃 50 · 유니크 엠블렘/보조무기 상자 1<br>'
        + '<b style="color:#eef1f7">⑥ 루시드(이지) 1인 격파</b> — VIP 사우나 이용권 2 · 카르마 유니크 잠재능력부여 스크롤 100% 1 · 카르마 에디셔널 에픽 잠재능력부여 스크롤 100% 1<br>'
        + '<b style="color:#ffd7d7">전미션 완료</b> — 은빛 일러스트 의뢰 티켓 1 · 난생 처음 세트 1 · 우리의 단풍나무 의자 1(영구)<br>'
        + '<span style="color:#8b93a5">· 합계: 4배 쿠폰 8 · VIP 부스터 40 · 심볼 600(아케인 500 + 선택 100) · 250 보상 이벤트 링 · 보스 미션은 연습 모드(전체 페이즈)도 인정 · 미션 달성 후 [완료하기]를 눌러 수령</span>'
        + '</div></details>' },
    { n: "2", t: "<b>Borderless</b> 선행퀘(건너뛰기) → <b>[6차] 통합된 차원</b> 수락",
      d: "그다음 소비 창에서 <b>아케인스톤을 더블클릭해 활성화</b>하세요. <b>활성화하지 않으면 사냥 경험치가 스톤에 쌓이지 않아요.</b>" },
    { n: "3", t: "리멘 <b>세계가 끝나는 곳 1-9</b>에서 100억 채우기",
      d: "세르니움은 시작 <b>어센틱포스 0</b>이라 딜이 반으로 줄어들어요 → 포스가 맞는 리멘에서 채우고 넘어가요. 대체 사냥터: <b>1-4 · 1-5</b>." },
    { n: "4", t: "완료 → <b>세르니움 입장 + 일일 퀘스트</b> + <b>솔 야누스 스킬</b> 습득",
      d: "세 여신 연출 뒤 <b>심볼 6종을 회수</b>하고, 세르니움 첫 지역 어센틱포스부터 올리며 일일 퀘스트를 시작해요. <b>[6차] 새로운 힘 완료</b>가 솔 야누스 지원 30레벨의 조건이라, 이 직후에 <b>이벤트 지원</b>으로 30레벨을 받아 두세요." }
  ];
  for (i = 0; i < steps.length; i++) {
    var st = steps[i];
    body += '<div style="display:grid;grid-template-columns:19px minmax(0,1fr);gap:8px;padding:9px 0;' + LINE + '">'
      + '<span class="rn" style="width:19px;height:19px">' + st.n + "</span>"
      + '<div style="min-width:0">'
      + '<div style="font-size:12.5px;font-weight:700;line-height:1.35;letter-spacing:-.01em">' + st.t + "</div>"
      + '<div class="ir-s" style="margin-top:3px">' + st.d + "</div></div></div>";
  }
  body += '<div style="' + LINE + ';padding:10px 0 2px">'
    + '<div style="display:flex;align-items:baseline;gap:6px;margin-bottom:6px;flex-wrap:wrap">'
    + '<span style="font-size:10.5px;font-weight:800;color:#dfe4ee">리멘에서 켜는 것</span>'
    + '<span style="font-size:9.5px;color:' + DIM2 + '">이 조합이면 100억을 5분 안쪽에 채워요</span></div>'
    + '<div style="display:flex;flex-wrap:wrap;gap:5px">';
  for (i = 0; i < SIXTH_DOPE.length; i++) {
    var d = SIXTH_DOPE[i];
    var src = d.group ? iconData(ctx, d.group, d.key) : "";
    body += '<span style="display:inline-flex;align-items:center;gap:5px;background:#141414;'
      + 'border:1px solid #292929;border-radius:14px;padding:3px 8px 3px 4px;font-size:10px;'
      + 'color:#cfd6e6;line-height:1.25;max-width:100%;box-sizing:border-box;flex-wrap:wrap;white-space:normal">'
      + '<span style="width:18px;height:18px;border-radius:6px;background:#111111;border:1px solid #272727;'
      + 'display:inline-flex;align-items:center;justify-content:center;overflow:hidden;flex:none">'
      + (d.svg ? d.svg : imgTag(src, 14, d.emo)) + "</span>" + esc(d.label)
      + (d.note ? '<span style="color:' + DIM2 + ';font-size:9px"> · ' + esc(d.note) + "</span>" : "")
      + "</span>";
  }
  body += "</div></div>";
  body += '<div class="warnline" style="margin:10px 0 6px">⚠️ <b>일일 퀘스트 · 몬스터파크 · VIP 사우나 · 상급 EXP 교환권은 아케인스톤에 쌓이지 않아요.</b> '
    + "260을 찍자마자 일일 퀘스트·몬스터파크로 달리지 말고, <b>먼저 사냥으로 100억을 채우세요.</b> "
    + "상급 EXP는 6차 전직 후 <b>270·272·274 사냥 블록</b>에, VIP 사우나는 <b>282·284 병목</b>에 쓰고 남은 4배 쿠폰·도핑도 270·272·274 블록에 몰아 써요.</div>";
  body += '<div class="ir-s" style="margin-top:6px">본섭 1.2.422에서 6차 전직 퀘스트 <b>조우 몬스터의 체력이 내려가고</b>, '
    + "길라잡이에 <b>최소화 UI 안내</b>가 추가됐어요."
    + (known ? (isNow(ctx, 260, 269) ? ' <span class="nowtag">지금 구간</span>' : "") : "") + "</div>";
  body += trow("6차 전직 완료 <b>(아케인스톤 100억)</b>",
    "활성화 필수 · 리멘 1-9 · 4배 쿠폰 + 부스터 + 익스트림 골드 + 경험치 뿌리기 + 룬 + 메카 가동 = 5분", { cls: "hot" });
  return body;
}

/* ══════════════════════════════════════════════════════════════════
   노드 1 · Lv.1 ~ 199 (생성 · 시작 준비)
   ══════════════════════════════════════════════════════════════════ */
function nodeStart(ctx) {
  var st = roadDoneState(ctx), ch = st.ch, lv = st.lv, body = "", G = goalProf();
  body += trow("챌린저스 <b>1~3 또는 4 서버</b> 선택",
    "캐릭터 생성 후 서버 변경 불가 · 리프 월드 먼저 확인<br>"
    + "· <b>챌1~3월드</b> 리프 → 스카니아·베라·루나·제니스·크로아·유니온·엘리시움·이노시스·레드·오로라·아케인·노바<br>"
    + "· <b>챌린저스4월드</b> 리프 → <b>에오스·헬리오스 전용 리프</b> · 주간 대항전만(토너먼트·승부 예측 없음 · 채널 16) · 랭킹 컷 슈퍼챌린저 1~50위 / 챌린저 51위~ (1~3월드는 1~999 / 1000위~)", { cls: "hot", done: ch });
  body += trow("<b>하이퍼 버닝 MAX(1+4)</b> 지정 — <b>명의당 1개</b>",
    "지정 대상 <b>신규 생성 캐릭터</b> 또는 <b>Lv.200~258 기존 캐릭터</b> · 직업 정한 뒤 지정 · 레벨업마다 +4<br>"
    + "· <b>하이퍼 블링크(200~260)</b>(추가 경험치 +5,000%)는 <b>신규 생성한 MAX 캐릭터</b>에게만 적용 — 기존 캐릭터에는 붙지 않아요 "
    + linkTag(EV.hyperBurning, "하이퍼 버닝 · 블링크", ""), { done: ch && lv >= 200 });
  if (ch && lv >= 200) {
    /* 이미 200을 넘긴 캐릭터 — "테라 블링크로 200을 찍고"를 완료 단계로 바꿔 보여 준다 */
    body += trow("<b>테라 블링크(1~200)</b> 200 달성 완료",
      "이미 Lv." + lv + "이라 이 단계는 끝났어요 — 지금은 <b>하이퍼 블링크(200~260)</b>(추가 경험치 +5,000%) 구간이에요.",
      { done: true });
  } else {
    body += trow("<b>테라 블링크(1~200)</b>로 200레벨까지 한 번에",
      "200 전까지는 테라 블링크(1~200), 그 뒤는 하이퍼 블링크(200~260)(추가 경험치 <b>+5,000%</b>)로 빠르게 올려요.",
      { done: false });
  }
  body += trow("이벤트 <b>4종 모두 수락</b>",
    "워밍업 · 화이트 아르크스 · 스노우 러시 · D.Va — <b>이벤트 목록에서 먼저 수락</b><br>"
    + "· <b>워밍업 챌린지</b>는 <b>2026-12-17(목) 점검 후 생성한 캐릭터</b>만 미션·보상 가능(그 전에 만든 캐릭터는 참여 불가) "
    + "<br>· 보상은 <b>미션 달성 후 [완료하기]로 수령</b> · <b>메이플ID당 1회</b> · <b>잔여 리프 0회 시 챌섭 수령 불가</b> "
    + linkTag(EV.warmup, "워밍업", "") + " " + linkTag(EV.whiteArks, "화이트 아르크스", "") + " "
    + linkTag(EV.snowRush, "스노우 러시", "") + " " + linkTag(EV.dvaSignal, "D.Va", ""), { cls: "hot", done: ch && lv >= 200 });
  body += trow("🐾 <b>루나 쁘띠 링크</b> — 본섭 펫 빌려 쓰기 (12/17~2027-03-17)",
    "본섭 [루나 쁘띠 링크] → [링크하기] → <b>같은 그룹 챌린저스 월드(1~3월드 또는 챌4)</b>에서 무료 사용<br>"
    + "· <b>월드 링크 슬롯</b>에 링크한 월드의 펫·펫장비가 그대로 적용 · 챌섭에서는 펫장비 <b>해제·교체·강화 불가</b>(본섭에서 바꾸고 [갱신하기])<br>"
    + "· 루나 셰이프 <b>외형 설정은 링크되지 않아</b> 챌섭 보유 펫으로 다시 지정 · 루나 게더링 일일 횟수는 <b>챌섭 기준</b><br>"
    + "· 링크 정보는 <b>챌섭 종료 시 초기화</b> " + linkTag(EV.luna, "루나 쁘띠 링크", ""), { done: ch && lv >= 200 });
  body += trow("🏷️ <b>닉네임·뷰티 익스프레스</b> — ~1/20 23:59 · 메포 0원",
    "· 닉네임(챌린저스) <b>메이플ID당 5회</b> · <b>10레벨 이상</b>이면 사용 · 일반 월드 캐릭으로 이름을 뽑아 챌섭 1~4월드 캐릭에 적용(에오스·헬리오스 이름도 챌섭으로 가능)<br>"
    + "· <b>1.2.422 15:28 수정</b> — 「이름 변경 후 1주일 미경과 시 이용 불가」·「생성 후 90일 지난 캐릭만 추출 가능」 두 제한이 <b>삭제</b>됐어요. 이제 이름을 바꾼 지 얼마 안 된 캐릭, 만든 지 90일이 안 된 캐릭도 바로 뽑을 수 있어요<br>"
    + "· 남은 주의 — 마을에서만 · 한 번에 이름 1개만 보유(적용해야 다시 추출) · 추출 후 <b>취소 불가</b> · 적용한 이름은 <b>1주일간 뉴네임 옥션 등록 불가</b> · 이벤트가 끝나면 미적용 이름은 삭제<br>"
    + "· 뷰티는 <b>12/17 점검 전 생성 캐릭</b>에서 뽑아 <b>12/17 점검 후 생성 + 같은 직업·같은 성별</b> 캐릭에만 적용(101레벨+) "
    + linkTag(EV.nickname, "닉네임", "") + " " + linkTag(EV.beauty, "뷰티", "") + "<br>"
    + "· <b>뉴네임 옥션</b> 12/23 10:00 ~ 1/13 23:59 (판매 등록은 1/10 23:59까지) — <b>챌린저스 월드에서도 이용할 수 있어요</b> · 그린PC에서만 · 구매는 10레벨 이상 캐릭터 / 판매는 생성 3개월·이름 변경 7일 지난 캐릭터만 · 닉네임 익스프레스로 뽑아 둔 이름은 옥션에서 사용할 수 없어요 "
    + linkTag(EV.newName, "뉴네임 옥션", ""));
  body += trow("<b>아이템 버닝 PLUS</b> 수락 → 도전자 장비",
    "받고 바로 장착 · 10단계까지 보상 " + linkTag(EV.itemBurning, "아이템 버닝 PLUS", ""), { done: ch && lv >= 200 });
  body += trow("구매한 <b>패스</b> 확인",
    "지금: <b>" + esc(G.pass || "무과금") + "</b> · 상세는 위 <b>💳 패스 가격·종료</b> " + linkTag(EV.pass, "챌린저스 패스", ""), { done: ch && (st.libPass || lv >= 260) });

  body += '<div style="margin-top:9px">' + rewBox(ctx, "생성") + "</div>";
  body += '<div class="snote">이터널 플레임 링 <b>유니크</b> 즉시 · 블랙 보조 상자 <b>노작 = 기본 장착용</b>(레전·유니크는 따로 구매·직작)<br>'
    + '블랙 보조 <b>100레벨</b> · 루타비스·파프니르 <b>150레벨</b>(기간제 15성)</div>';
  body += '<div class="warnline">⚠️ 서버·버닝 지정은 되돌릴 수 없어요. '
    + (ch && lv >= 200
      ? "아직 안 누른 이벤트가 있으면 <b>지금</b> 수락하세요."
      : "이벤트는 <b>200 찍기 전에</b> 먼저 수락하세요.")
    + "</div>";
  body += goalCutBox("start");
  return body;
}

/* ══════════════════════════════════════════════════════════════════
   노드 2~11 · Lv.200 ~ 259 아케인리버 10구간
   ══════════════════════════════════════════════════════════════════ */
function arkNode(ctx, i) {
  var s = ARK[i], lv = levelOf(ctx), ch = hasChar(ctx), now = isNow(ctx, s.lo, s.hi), body = "";
  body += stageRow(ctx, s, i, now);

  if (i === 0) {   /* Lv.200~209 */
    body += trow("⚔️ <b>아이템 버닝 PLUS 시작</b> (200+ · 명의당 1캐릭)",
      "<b>도전자 장비 8부위</b> 수령(세트 효과는 <b>7세트</b>) · 연습 모드/상위 난이도 인정<br>"
      + "· <b>도전의 문장</b> — 주간 사냥 2,000마리당 100개(주 최대 500) · 보스 처치 미션(최초 1회) 합계 <b>2,600</b> · 주간 보스 미션 <b>세렌(노멀) · 칼로스(이지) · 대적자(이지) · 힐데(노멀)</b> 1인 격파 보스당 주 50(주 최대 200 · 목요일 0시 초기화)<br>"
      + "· 부족분은 100개당 <b>1,000 메포</b>로 지난주 미획득분 구매(6,500 초과 불가 · 주간 보스 미션분은 구매 불가)", { cls: "hot", done: ch && lv >= 201 });
    body += trow("5차 전직 후 <b>[5차] 또 하나의 힘, 아케인포스</b> 완료",
      "지역별 <b>아케인심볼 장착</b>까지 확인하세요 — 대화만 끝내면 심볼이 자동으로 장착돼요.", { done: ch && roadDoneState(ctx).ark > 0 });
    body += trow("255 전까지 <b>일일 퀘스트 · 몬스터파크 7판 아껴 두기</b>",
      "255 이후 리멘에서 몰아 써서 260을 마무리해요 · 낮은 레벨에 미리 쓰면 같은 판에 얻는 양이 적어요.", { cls: "hot", done: ch && lv >= 255 });
    body += trow("<b>4배 쿠폰 · VIP 부스터</b>는 260 전까지 보관",
      "워밍업 챌린지 보상은 <b>미션 달성 후 [완료하기]로 수령</b>해요 — 생성·5차·250·6차 미션분은 그 단계를 밟은 직후에, 벨룸(카오스)·루시드(이지) 미션분은 격파 뒤에 받아요(워밍업 부스터 총 40개 · <b>미수령분은 3/17 23:59 소멸</b>, 받은 쿠폰·부스터는 <b>3/18 02:00까지 사용</b> · 워밍업은 <b>12/17 점검 후 생성 캐릭터만</b>). 하이퍼 버닝 MAX의 레벨 보상(생성·200·250 …)은 워밍업과 <b>별개 이벤트</b>이니 합쳐서 세지 마세요.<br>"
      + "260 6차 전직(아케인스톤 100억)에 필요한 <b>최소한만</b> 쓰고, 남은 쿠폰·도핑은 <b>270·272·274</b> 구간에 쓰세요.", { done: ch && lv >= 260 });
    body += trow("🔮 <b>챌린저스 아티팩트</b> — 주간 공훈 20개 + 메소샵 교환권 10개",
      "주간 미션 1개당 <b>공훈 2개</b> → 주 최대 <b>20개</b> · 아티팩트 화면의 메소샵에서 <b>도전자의 공훈 교환권 주 10개 · 개당 1,000만 메소</b>(목요일 0시 초기화). 공훈은 아티팩트 강화 재화라 <b>매주 빠짐없이</b> 챙기세요. " + linkTag(EV.artifact, "챌린저스 아티팩트", ""), { cls: "hot" });
    body += trow("⚠️ <b>티어 최대 레벨에 닿으면 명예가 사라져요</b> — 티어를 올린 뒤 강화",
      "티어별 <b>성장 가능한 최대 레벨</b>에 닿으면 초과로 얻은 <b>명예는 사라지고</b>, 다음 티어로 올라가도 <b>되돌려 주지 않아요</b> → "
      + "최대 레벨이 가까우면 <b>공훈을 남겨 두고 티어를 올린 뒤</b> 강화하세요.");
    body += '<div class="snote" style="margin-top:8px"><b>몬스터 레벨이 내 레벨 ±1이면 경험치 +20%, 2~4 차이면 +10%예요</b><br>'
      + "버닝이 높아도 <b>레벨이 맞고 한 방에 잡히는 맵</b>이 먼저예요 · 아케인포스가 모자라면 한 칸 아래에서 도세요<br>"
      + "⏱ 소요 시간은 테라 블링크(1~200) 200 → 하이퍼 버닝(1+4) · 챌섭 1.5배 · 3배 쿠폰·룬·도핑 기준<br><b>200~249</b>는 나눈 값, <b>250~259</b>는 사냥만 하면 <b>1업 25~40분</b>이에요</div>";
    body += '<div class="snote" style="margin-top:6px">🌾 <b>농장 · VIP 사우나 · 상급 EXP</b>는 200~259 구간에서 아껴 두세요<br>(상급 EXP 270·272·274 · VIP 사우나 282·284 · 크림슨 280+ · 블루베리 입장권 260~350 미만 사용)</div>';
    body += potBox("🧪 이벤트 보상 비약 — 200~209 구간",
      potRow(ctx, "potion_tendency", "🧪", "성향 성장의 비약", "하이퍼 버닝 MAX 200 보상", "200레벨을 찍으면 바로 지급돼요. 카리스마·감성·통찰력·의지·손재주·매력 중 <b>1개를 골라 크게</b> 올리세요."));
    body += goalCutBox("200");
  }

  if (i === 4) {   /* Lv.225~229 */
    body += trow("⚔️ <b>아이템 버닝 1단계</b> — <b>스우(노멀)</b> 1인 격파 (Lv.225+)",
      "도전자 장비 <b>18성 · 잠재 유니크</b> 승급 (연습 모드 1인도 인정)", { cls: "hot", done: ch && lv >= 250 });
  }

  if (i === 7) {   /* Lv.240~244 */
    body += '<div class="snote" style="margin-top:7px">240부터는 새 아케인심볼이 없어요 — 받은 <b>선택 아케인심볼 400개</b>로 기존 심볼을 올리고, <b>경험의 코어 젬스톤</b>은 코어 강화 재화라 모아 두었다가 나중에 쓰세요.</div>';
  }

  if (i === 9) {   /* Lv.250~259 */
    body += trow("⚔️ <b>아이템 버닝 2단계</b> — <b>루시드(이지)</b> 1인 격파 (Lv.250+)",
      "<b>무기 유니크 · 방어구 에픽</b> + 주문서·추옵 상승 (연습 모드 1인도 인정)", { cls: "hot", done: ch && lv >= 260 });
    body += '<div class="warnline" style="margin:6px 0">⚠️ <b>몬스터파크 입장 전, 겨울 보약(대추야자 · 몬스터파크 경험치)을 찍었는지 꼭 확인하세요!</b> '
      + '보약은 <b>입장 전에</b> 찍어야 그 판에 적용돼요 — SP는 <b>8주에 25씩, 총 200</b>이고 <b>스킬 강화 마감은 2027-02-17 23:59</b>이에요(효과는 <b>2/24 23:59</b>까지 · 8주차는 2/4~2/17, 2/11 초기화 없음 · 내 진도는 캐릭터 정보에서).<br>'
      + '· 재료(선인장·대추야자)는 <b>사냥으로 획득</b>하는 것이지 자동 지급이 아니에요 · 1주차는 <b>12/17 09:00 오픈</b>과 함께 시작해요.</div>';
    body += trow("Lv.255부터 <b>리멘 몬스터파크 + 일일 퀘스트</b>로 260 마무리",
      "몬파 <b>입장 전</b> 겨울 보약(대추야자 · 몬스터파크 경험치) + 경쿠 적용 · <b>6차 아케인스톤 100억은 일퀘·몬파 미적용</b> (260 후 사냥으로 채우기)", { cls: "hot", done: ch && lv >= 260 });
  }
  return body;
}

/* ══════════════════════════════════════════════════════════════════
   노드 12 · Lv.260 ~ 269 (세르니움 · 아르크스 · 6차 전직)
   ══════════════════════════════════════════════════════════════════ */
function node260(ctx) {
  var st = roadDoneState(ctx), ch = st.ch, lv = st.lv, body = "", li = libInfo();
  body += '<div style="margin-top:9px" class="warnline">⚠️ 260 도달 즉시 — <b>버닝 BEYOND 지정</b> → <b>6차 전직</b> → <b>솔 야누스 지원 30레벨</b> → <b>HEXA 버닝</b> → <b>심볼 일퀘</b> 순서로, 사냥보다 먼저</div>';
  body += trow("<b>버닝 BEYOND MAX 즉시 지정</b> (260~284 · 1+1)",
    "취소 불가 · <b>짝수 정렬 266→268→…→284</b> · 284 보상 비약으로 <b>→285</b> " + linkTag(EV.beyond, "버닝 BEYOND", ""), { cls: "hot", done: ch && lv >= 260 });
  body += trow("<b>제네시스 패스</b> + <b>해방 퀘스트 먼저</b>",
    "패스 <b>30,000캐시</b>(판매 3/16 23:59) · 흔적 <b>3배</b> → 최단 <b>" + li.label + "</b> 해방<br>"
    + (li.pass ? "주간 보스 <b>잡기 전에</b> 퀘스트 수락" : "패스 없음 → 흔적 <b>1배</b>(주 470) · 해방 <b>" + li.label + "</b>")
    + "<br>1.2.422 — 해방 미션(반 레온·아카이럼·매그너스) 입장 시 <b>무기·보조 외 장비 착용 제한 삭제</b>",
    { cls: "hot", done: ch && (st.libPass || st.libTraces > 0) });
  /* v235 — 공지 150613(SELECTION 쇼케이스 선물지급): 쇼케이스 기념 선물은 윈터 카운트다운의 윈터 선물 보상과 달라요 —
     솔 에르다/조각 선택권 3(각 에르다 1개 또는 조각 30개) · 상급 EXP 2,000 · 4배 쿠폰 2 · 크림슨 입장권 등 8종,
     수령 12/30 23:59 · 사용 12/31 02:00 · 메이플ID당 1회 · 워밍업 챌린지와 다른 이벤트예요. */
  body += trow("🎁 <b>SELECTION 쇼케이스 기념 선물</b> — 솔 에르다/조각 선택권 3 · 상급 EXP 2,000 · 크림슨 입장권",
    "<b>수령 12/30 23:59 · 사용 12/31 02:00</b> · 이벤트 리스트 [SELECTION 쇼케이스 기념 선물] 또는 「메이플 운영자」 NPC · 메이플ID당 1회(Green ID) · 워밍업 챌린지와 <b>다른 이벤트</b> "
    + linkTag(NOTICE_SELECTION, "쇼케이스 선물지급", "") + " " + linkTag(EV.snowfall, "사막의 함박눈", ""), { done: ch && st.hexa > 0 });
  body += trow("🌱 <b>워밍업 챌린지</b> 보상 — 4배 쿠폰·VIP 부스터·심볼",
    "<b>미션 달성 후 [완료하기]로 수령</b> · 생성·5차·250·6차 미션분은 단계 직후, 벨룸(카오스)·루시드(이지)는 격파 뒤 "
    + linkTag(EV.warmup, "워밍업 챌린지", ""), { done: ch && st.hexa > 0 });
  body += trow("🪙 <b>골드리치의 비밀금고</b> (12/17~1/20 · 260+ · 명의당 1개 메이플ID)",
    "교환권 → <b>금고 티켓 1개(응모 1회) 또는 저금통 1개 선택</b> · <b>일일 첫 응모</b>마다 저금통 1개 지급(누적·원할 때 수령)<br>"
    + "· <b>금고 응모는 황금·다이아 각 라운드 15회</b>까지 · <b>저금통 사용은 ID당 일일 3회</b>(0시 초기화) → 최고렙 사냥터 즉시 사용<br>"
    + "· 응모 보상 수령 <b>1/27 23:59</b>까지 · 저금통 <b>1/21 02:00</b>까지<br>"
    + "· <b>숨은 미션</b> — 비밀금고 UI에서 <b>금고 손잡이 100번</b> 돌리기(공식 공지 외 확인값)", { cls: "hot" });
  body += trow("🎄 <b>크리스마스를 기다리며</b> (12/17 09:00~12/30 23:59 · 보상 사용 12/31 02:00)",
    "연말 이벤트 · 받은 보상은 <b>12/31 02:00</b>까지 사용·정리하세요 " + linkTag(EV.christmas, "크리스마스를 기다리며", ""), { done: ch && lv >= 270 });
  body += trow("🏆 <b>챌린저스 길드 아레나</b> (주간 12/24~2/3 · 토너먼트 2/4~2/14 · 집결의 종 수령 3/17 23:59)",
    "주간 대항전 6회차 → 1~3월드 토너먼트·승부 예측(2/4~2/14) · 주간 정산분은 이벤트 리스트 <b>[주간 보상 받기]</b>로 <b>3/17 23:59</b>까지 수령(챌4는 주간 대항전만) · 참여 캐릭터 지정 <b>1/29 23:50</b> 마감(명의당 1캐릭) " + linkTag(EV.arena, "챌린저스 길드 아레나", ""), { done: ch && lv >= 270 });

  body += subHead("⚡ 6차 전직 · 아케인스톤 1개 · 리멘 5분", "가장 자주 놓치는 단계");
  body += sixthStepBody(ctx);

  /* v138 — 순서 교정(QA «솔야누스순서» · 투스 합의): 버닝 BEYOND 즉시 지정 → 6차 전직 →
     솔 야누스 지원 30레벨([6차] 새로운 힘 완료가 조건) → HEXA 버닝 → 심볼 일퀘.
     전에는 HEXA 버닝이 솔 야누스 지원보다 위에 있어 “6차 직후 바로 참여” 문구와 화면 순서가 달랐어요. */
  body += trow("<b>솔 야누스 지원 30레벨</b> (챌섭 전용 · 명의당 1캐릭 · 종료/리프 시 소멸) — 1.2.422 · ~2027-03-17 23:59",
    icxBox(ctx, "buffs", "솔야누스", "🕳️", 18, 6)
    + " 아이템 지급이 아니라 <b>내 솔 야누스 스킬 레벨을 30레벨로 바꿔 주는 지원</b>이에요 — <b>6차 전직([6차] 새로운 힘) 직후</b> 바로 참여하세요<br>"
    + "· <b>260+ &amp; [6차] 새로운 힘 완료</b> · <b>명의당 1캐릭 · 지정 후 변경 불가</b>(캐릭을 삭제해도 다른 캐릭으로 재참여 불가) · 솔 야누스가 <b>30레벨 미만</b>인 캐릭만 참여<br>"
    + "· <b>지원 기간 중에는 내 솔 야누스 스킬 강화 불가</b>(그랜드마스터 강화권 포함) · 챌섭 운영 기간 동안 챌섭에서만 적용<br>"
    + "· <b>월드 리프 시 지원이 복귀(회수)</b>되어 <b>원래 레벨로 복귀</b>해요 — 이벤트가 끝날 때도 같아요", { cls: "hot", done: ch && st.hexa > 0 });
  body += trow("🔥 <b>HEXA 버닝 지정</b> — 6차 직후 · 사냥 전 필수",
    "마을 <b>릴리</b> 대화 지정(계정당 1캐릭 · 변경 불가) · <b>사냥 흔적 소급 X</b>(보스만 소급) · 250개당 광산권 1장(주 4장) " + linkTag(EV.hexa, "HEXA 버닝", ""), { cls: "hot" });
  /* v128 — 티어 보상 «솔 야누스 스킬 강화권 (20레벨)» 과 1.2.422 «솔 야누스 지원 30레벨» 을 별도 줄로 분리 */
  body += trow("🎖️ <b>그랜드마스터 티어 보상</b> — <b>솔 야누스 스킬 강화권 (20레벨)</b>",
    "그랜드마스터(110,000점 + 하드 힐데 1인) 보상 · 260+ &amp; [6차] 새로운 힘 완료 · <b>솔 야누스 스킬 레벨 30</b> 캐릭은 사용 불가<br>"
    + "· 사용 전 레벨 0~29 → 결과 <b>20~30레벨</b> (0~3→20 · 22~29→30) · 위 <b>지원 30레벨</b>과 별개이며, 지원 중에는 이 강화권도 사용할 수 없어요");
  body += trow("세르니움 길 뚫기 + <b>그란디스 일퀘 · 몬파</b>",
    "심볼 6종 회수 후 일퀘 · <b>몬파 입장 전 겨울 보약(대추야자 · 몬스터파크 경험치)</b> 확인 · 주간 <b>익스트림 몬파</b> 챙기기 — <b>사냥 블록보다 먼저</b><br>"
    + "· 1.2.422부터 <b>호텔 아르크스 · 오디움 · 도원경 일퀘 어센틱심볼 30개</b> (이전보다 상향)", { cls: "hot", done: ch && st.auth > 0 });

  body += subHead("🗺️ 사냥 블록 — 6차·HEXA·심볼 일퀘 끝내고 시작", "짝수 정렬 266→268→…→284 + 비약 285 · 270·272·274에 쿠폰 집중");
  /* v131 — 260~304 사냥터는 사용자 지시대로 «솔 야누스 30레벨(3야누스) 설치 사냥»에 좋은 맵만 골랐다
     v168 — maplebuild.kr/janus 전 맵(260~304 · 카르시온·탈라하트·기어드락·울티마 폴리스 포함) 배치도를 붙였다 */
  body += '<div class="snote" style="margin-top:6px">🌿 <b>사냥터 기준 — 솔 야누스 30레벨(야누스 3개)</b>을 깔고 <b>제자리·반제자리</b>로 도는 맵을 모았어요. 야누스 3개가 모두 닿는 자리에서 서서 사냥하세요. <b>사냥터 이름(🗺️)을 누르면 최신 배치도가 그 이름 위에 떠요</b> — 260~304 전 맵 수록(운영자 추천 빌드 142곳 + 커뮤니티 1곳).</div>';
  body += '<div class="snote" style="margin-top:6px">⏱ <b>1소재 = 30분</b> 기준 — 1업 소재 수는 <b>가성비 도핑(3배 경쿠 + 추경 50% + 익골 + VIP 경험 + 챌섭 1.5배 등, 약 +370~395%)</b> · <b>3야누스 원젠컷</b>(젠당 마릿수 × 30분 240젠) · <b>렙차 보정</b>까지 넣어 레벨별로 계산했어요. 괄호는 <b>1소재당 오르는 경험치 비율</b>이에요.</div>';
  body += '<div class="snote" style="margin-top:6px"><b>200→266은 오픈 당일(12/17)</b> · 이 구간은 쿠폰·비약·사우나 <b>0</b> (예외: 260 아케인스톤 100억용 <b>4배 쿠폰 1장</b>)<br>'
    + "쿠폰·도핑은 <b>270·272·274</b> · 사우나는 패스분 2~14장(코인샵 30장 포함 최대 44장)을 <b>282·284</b>까지 보류</div>";
  body += granRow(ctx, GRAN[0], 0, isNow(ctx, GRAN[0].lo, GRAN[0].hi));
  body += granRow(ctx, GRAN[1], 1, isNow(ctx, GRAN[1].lo, GRAN[1].hi));
  body += '<div class="snote" style="margin-top:7px"><b>어센틱포스</b> 세르니움 <b>30</b> / 아르크스 <b>70</b>~<b>100</b> · 부족하면 딜 반감 → 버닝 BEYOND(+100)·보약으로 보충</div>';

  body += trow("⚔️ <b>메이린(노멀) 1인 격파</b> → 아이템 버닝 3단계",
    "<b>입장 조건</b> — <b>챌린저스 월드 캐릭터 · Lv.260+</b> · <b>챌린저스 월드 미션 또는 아이템 버닝 PLUS의 메이린 처치 미션 진행 중(미완료)만</b> (일반 월드·본섭 캐릭터는 입장 불가)<br>"
    + "보스 <b>Lv.235</b>(270→235) · HP <b>-92.4%</b> · 데스카운트 <b>5→10</b> · 주간 보스 제한 밖 · 1인 전용<br>"
    + "3단계(260 · 도전의 문장 250) <b>무기·모자 레전드리</b> + 짙은 솔 에르다 1 · 조각 15", { cls: "hot" });
  body += trow("⚔️ <b>아이템 버닝 4·5단계</b> (Lv.265+)",
    "4단계: <b>윌(노멀)</b> 1인(문장 1,000) → 신·망·장 <b>19성</b> · 5단계: <b>듄켈(노멀)</b> 1인(문장 1,750) → 모·상·하·어 <b>19성</b>", { cls: "hot", done: ch && lv >= 270 });
  body += trow("<b>길드 가입</b> (아케인포스 +30 · 노블레스)",
    "길드 아케인 +30(검마 1,720 포스용) + 보스 노블 45P 필수 " + linkTag(EV.arena, "챌린저스 길드 아레나", ""), { done: ch && lv >= 270 });
  body += trow("에픽 던전 — <b>주 최고 레벨 달성 후 입장</b> (목요일 초기화)",
    "수요일까지 최고렙 후 입장 · 270↑ 앵글러 컴퍼니 / 270↓ 하이마운틴", { cls: "hot", done: ch && lv >= 270 });

  var f = farmNums();
  body += '<div class="snote" style="margin-top:6px">♨️ <b>VIP 사우나(' + n3(f.saunaIn) + '장) · 상급 EXP(' + n3(f.expIn) + '점)는 260~269에서 아껴 두세요</b><br>(상급 EXP 270·272·274 · VIP 사우나 282·284)<br>'
    + "🫐 <b>블루베리 농장 입장권은 반대</b> — 이 구간이 <b>1장 62~72%로 가장 이득</b>(2장이면 1업)<br>260~269에 바로 돌려요" + "</div>";

  body += subHead("12/17(목)~12/23(수) · 1주차 보스", "목요일 초기화 · 경험치 쿠폰 블록과 분리");
  body += trow("1주차 <b>주간 보스 7종</b> 격파 (스·데·루·윌·더·진·듄)",
    "하드 스·데·루·윌·진·듄 + 카더스크 → 흔적 <b>1,410</b>(패스 3배) · <b>해방 퀘스트 먼저 수락 필수</b>", { cls: "hot", done: st.geomAll });

  body += potBox("🧪 이벤트 보상 비약 — 260~269 구간",
    potRow(ctx, "potion_200_269", "🧪", "성장의 비약 (200~269)", "화이트 아르크스 20회", "20회 보상은 <b>4주차에 수령</b>인데 그때는 이미 270+라 <b>이 캐릭터에는 쓸 수 없어요</b>(200~269 전용 · 사용 2/18 02시) → 269 이하 부캐·본섭용")
    + potRow(ctx, "level_200_potion", "🧪", "200레벨 달성의 비약 20개", "에메랄드 30,000점", "<b>챌섭 사용 불가</b> → 일반 월드 199↓ 유니온 SS 육성용"));
  body += '<div class="snote" style="margin-top:6px">🧭 <b>비약 사용 타이밍과 274 이후 착지 레벨은 추정이에요</b> — 버닝 BEYOND +1·하이퍼 버닝 +4 적용과 사냥 속도에 따라 한두 레벨 달라질 수 있어요.</div>';
  body += goalCutBox("260");
  return body;
}

/* ══════════════════════════════════════════════════════════════════
   노드 13 · Lv.270 ~ 274 (오디움)
   ══════════════════════════════════════════════════════════════════ */
function node270(ctx) {
  var st = roadDoneState(ctx), ch = st.ch, lv = st.lv, body = "", f = farmNums();
  for (var gi = 2; gi <= 4; gi++) body += granRow(ctx, GRAN[gi], gi - 2, isNow(ctx, GRAN[gi].lo, GRAN[gi].hi));
  body += '<div class="snote" style="margin-top:7px"><b>오디움 포스 160~200</b> · 심볼 장착 + 버닝 BEYOND(+100)·보약으로 보충 — <b>잠긴 문 뒤 실험실 4는 200</b><br>· 1.2.422 — <b>오디움 일퀘 어센틱심볼 30개</b>(호텔 아르크스·도원경 동일)</div>';
  body += '<div class="snote" style="margin-top:6px">🧭 274 이후 착지 레벨은 <b>추정</b> · 쿠폰·도핑은 <b>270·272·274</b>에 몰아쓰기</div>';
  body += farmBox("🫐 블루베리 · 상급 EXP — 270·272·274 사냥 블록",
    farmRow(ctx, "blueberry_farm", "🫐", "블루베리 농장", "260~350 미만 · 30분 · 270~274는 1회 32%대", FARMS[0].desc + berryLine(lv))
    + farmRow(ctx, "superior_exp", "🧪", "상급 EXP 교환권", "270·272·274 블록에 · " + n3(f.expIn) + "점", "260부터 사용 · <b>270·272·274 사냥 블록</b>에 몰아쓰기"),
    expWeeklyNote(f) + "<br>♨️ VIP 사우나 <b>" + n3(f.saunaIn) + "장</b>은 <b>282·284</b>까지 보류<br>"
    + "⏰ <b>12/30 23:59까지 280</b> — 크림슨 메카베리(만료 12/31 02:00)을 챌섭에서 받으려면");

  body += trow("⚔️ <b>아이템 버닝 6·7단계</b> (Lv.270+)",
    "6단계: <b>데미안(하드)</b> 1인(문장 2,500) → 신·망·장 <b>20성</b> · 7단계: <b>진 힐라(노멀)</b> 1인(문장 3,250) → 모·상·하·어 <b>20성</b>", { cls: "hot", done: ch && lv >= 275 });
  body += subHead("12/24(목)~12/30(수) · 2주차 보스 · 에픽 · 마감", "목요일 초기화 · 쿠폰 블록과 분리 · 주 1,410 + 월 1,800(패스 기준)");
  body += trow("에픽 던전 <b>앵글러 컴퍼니</b> (270+ · 주 1회)",
    "270을 달성한 주의 목~수 사이(그 주에 280을 찍으면 280 이후 악몽선경)에 입장하세요.", { done: ch && lv >= 280 });
  body += trow("<b>워밍업 챌린지</b> 주차 보상 수령 (<b>12/17~3/17 23:59</b>)",
    "주차별 미션 보상(4배 경험치 쿠폰·VIP 부스터·솔 에르다)을 3/17 23:59까지 받아요 — 미수령분은 소멸해요.<br>"
    + "· <b>2026-12-17 점검 후 생성한 캐릭터</b>만 미션·보상 대상이에요(그 전 생성 캐릭터는 미션도 보상도 없음)", { cls: "hot", done: ch && lv >= 280 });
  body += trow("2주차 <b>주간 보스 7종 + 하드 검은 마법사</b>",
    "주 <b>1,410</b> + 월간 검마 <b>1,800</b> — 겹치는 주에만 <b>3,210</b>(패스 3배 기준) · <b>12/30 23:59 전에 280</b>을 찍으면 크림슨 메카베리를 챌섭에서 받을 수 있어요.", { done: st.geomAll && st.hasBM });
  body += goalCutBox("270");
  return body;
}

/* ══════════════════════════════════════════════════════════════════
   노드 14 · Lv.275 ~ 279 (도원경)
   ══════════════════════════════════════════════════════════════════ */
function node275(ctx) {
  var st = roadDoneState(ctx), ch = st.ch, lv = st.lv, body = "", f = farmNums();
  for (var gi = 5; gi <= 7; gi++) body += granRow(ctx, GRAN[gi], gi - 5, isNow(ctx, GRAN[gi].lo, GRAN[gi].hi));
  body += '<div class="snote" style="margin-top:7px"><b>도원경 포스 300</b> · 심볼 장착 + 버닝 BEYOND(+100)·보약으로 보충 · <b>도원경 일퀘 심볼 30개</b>(1.2.422)</div>';
  body += '<div class="snote" style="margin-top:6px">♨️ 사우나 <b>' + n3(f.saunaIn) + '장</b>은 <b>282·284</b>까지 보류 · 12/30 23:59 280이 급하면 일부만 앞당기기</div>';
  body += '<div class="snote" style="margin-top:6px">🧭 275 착지 · 279→280 비약 트리거는 <b>추정</b></div>';
  body += trow("⚔️ <b>아이템 버닝 8·9단계</b> (Lv.275+)",
    "8단계: <b>가디언 엔젤 슬라임(가엔슬) 카오스</b> 1인(문장 4,000) → 신·망·장 <b>21성</b> · 9단계: <b>더스크(카오스)</b> 1인(문장 5,000) → 모·상·하·어 <b>21성</b>", { cls: "hot", done: ch && lv >= 280 });
  body += potBox("🧪 이벤트 보상 비약 — 275~279 구간",
    potRow(ctx, "potion_200_279", "🧪", "성장의 비약 (200~279)", "출석 40회", "출석 40회(약 6주차) 수령 — 그때 280+면 <b>사용 불가</b>(200~279 전용 · 사용 2/18 02시) → <b>279 이하 부캐·본섭용</b>. 280 직전에 받는 경우에만 279에서 사용(추정)"));
  body += goalCutBox("275");
  return body;
}

/* ══════════════════════════════════════════════════════════════════
   노드 15 · Lv.280 ~ 284 (아르테리아 · 해방)
   ══════════════════════════════════════════════════════════════════ */
function node280(ctx) {
  var st = roadDoneState(ctx), ch = st.ch, lv = st.lv, body = "", f = farmNums(), li = libInfo(), G = goalProf();
  for (var gi = 8; gi <= 10; gi++) body += granRow(ctx, GRAN[gi], gi - 8, isNow(ctx, GRAN[gi].lo, GRAN[gi].hi));
  body += '<div class="snote" style="margin-top:7px"><b>아르테리아 포스 400 → 카르시온 430</b> · 심볼 장착 + 보약으로 보충</div>';
  body += farmBox("🍒 크림슨 + ♨️ 사우나 282·284 몰아쓰기 (280~284)",
    farmRow(ctx, "mecha_berry_farm", "🍒", "크림슨 메카베리 농장", "수령 12/30 23:59 · 만료 12/31 02:00", FARMS[1].desc)
    + farmRow(ctx, "blueberry_farm", "🫐", "블루베리 농장", "280~284 1회 5~7% · 285+는 2.59% 이하", FARMS[0].desc + berryLine(lv) + "<br>· <b>285를 넘기고 쓰면 손해</b> — 284와 같은 경험치라 285부터 필요 경험치만 2배씩 떠요")
    + farmRow(ctx, "vip_sauna", "♨️", "VIP 사우나 이용권", "패스분 282·284 · 코인샵분은 코인 여유 시", "챌섭 패스분 <b>" + n3(f.saunaPass) + "장 = " + Math.round(f.saunaPass / 2) + "시간</b> · 코인샵 30장까지 사면 <b>" + n3(f.saunaIn) + "장 = " + Math.round(f.saunaIn / 2) + "시간</b> · 1장 30분 · 경험치 <b>약 2.2배</b>")
    + farmRow(ctx, "superior_exp", "🧪", "상급 EXP 교환권", "남은 만큼", "챌섭 <b>" + n3(f.expIn) + "점</b> · 280+에서 남은 만큼"),
    "🍒 <b>크림슨 메카베리</b> — 수령 마감 <b>12/30 23:59</b> · <b>12/31 02:00</b> 만료<br>"
    + "♨️ <b>VIP 사우나 패스분 " + n3(f.saunaPass) + "장</b> — <b>282·284 병목</b>에 · 코인샵 30장은 코인 계획 뒤 남는 만큼<br>"
    + "⚠️ 슈퍼챌린저 랭킹 마감 전 <b>사우나 2배속 제한</b>(챌1~3 999등 · 챌4 50등)");
  body += '<div style="margin-top:6px">' + winterNote() + "</div>";
  body += '<div class="snote" style="margin-top:6px">🧭 284→285 비약 트리거·착지 레벨은 <b>추정</b></div>';
  body += passSourceDetails(ctx);
  body += trow("🍒 <b>크림슨</b> 수령 캐릭터",
    "12/30 23:59 280 실패 → <b>본섭 캐릭</b>으로 수령", { cls: "hot", done: ch && lv >= 285 });

  body += trow("⚔️ <b>아이템 버닝 10단계 (완성)</b> — <b>힐데(노멀)</b> 1인 격파 (Lv.280+)",
    "도전의 문장 <b>6,500</b> 보유 → <b>도전자 방어구 전체 22성</b> 완성 (연습 모드 인정)<br>"
    + "· 6,500 = 최초 보스 격파 최대 <b>2,600</b> + 사냥 <b>500/주</b> + 주간 보스 <b>200/주</b> — 이번 주 힐데(노멀)만 잡아도(주 +50), 못 잡고 다음 주 힐데+세렌으로 채워도(주 +100) 2주 합이 100으로 같아 도달 시점은 같아요", { cls: "hot", done: ch && lv >= 285 });
  body += subHead("12/31(목)~01/13(수) · 3~4주차 보스 · 에픽 · 해방", "목요일 초기화 · 쿠폰 블록과 분리 · 해방 목표 " + li.label);
  body += trow("에픽 던전 <b>악몽선경</b> (280+ · 주 1회)",
    "매주 <b>목~수</b> 중 가장 높은 레벨에 입장", { done: ch && lv >= 285 });
  body += trow("주간 보스 7종 + 검은 마법사 → <b>제네시스 해방</b>",
    (li.pass ? "패스(흔적 3배) → <b>최단 " + li.label + "</b> · 늦어도 1/14"
      : "패스 없음(1배) → <b>" + li.label + "</b> · 해방 전 무기·보조 최소 투자"),
    { cls: "hot", done: ch && st.libTraces >= 6500 });
  body += '<div class="snote">285 이후는 카르시온 사냥 + 힐데 미션 점수(아이템 버닝 10단계 · 하드 힐데 1인)로 이어져요. '
    + "해방 후에는 1/21 세렌 ~ 2/18 벨로나 보스 미션과 대적자 코인 보상이 이어져요(미션은 <b>파티 격파도 인정</b>)."
    + " <b>285를 먼저 찍고, 장비 추가 투자(무기 22성·에테르넬·칠흑)는 그다음</b>이에요." + "</div>";

  body += potBox("🧪 이벤트 보상 비약 — 280~284 구간",
    potRow(ctx, "potion_hyper_284", "🧪", "하이퍼 성장의 비약 (284)", "버닝 BEYOND MAX 284 보상", "이벤트 목록 → 버닝 BEYOND MAX → <b>284 달성 보상</b>. 284레벨 이상만 쓸 수 있고, <b>284→285에 필요한 경험치를 그대로 줘서 즉시 285</b>가 돼요(트리거 추정). 사용 <b>2027-03-18 02시</b>까지.")
    + potRow(ctx, "level_250_potion", "🧪", "250레벨 달성의 비약 1개", "마스터 티어 70,000점", "이벤트 목록 → 챌린저스 월드 → 티어 보상(70,000점 + 힐데 노멀 1인 격파). <b>챌린저스 월드에서는 쓸 수 없어요</b> → 일반 월드에서 250 미만 캐릭터를 250으로 올려 유니온 SSS를 만드세요."));
  body += goalCutBox("280");
  return body;
}

/* ══════════════════════════════════════════════════════════════════
   노드 16 · Lv.285+ (카르시온)
   ══════════════════════════════════════════════════════════════════ */
function node285(ctx) {
  var st = roadDoneState(ctx), ch = st.ch, lv = st.lv, body = "";
  body += granRow(ctx, GRAN[11], 0, isNow(ctx, GRAN[11].lo, GRAN[11].hi));
  /* v168 — 285+ 카르시온·탈라하트·기어드락·울티마 폴리스 밴드도 모두 보여 준다 */
  for (var gi = 12; gi < GRAN.length; gi++) body += granRow(ctx, GRAN[gi], gi - 11, isNow(ctx, GRAN[gi].lo, GRAN[gi].hi));
  body += '<div class="snote" style="margin-top:7px"><b>카르시온 430~500 · 탈라하트 630~700 · 기어드락 740~810 · 울티마 폴리스 850~920</b> · 일퀘로 어센틱심볼·포스를 올려요</div>';
  body += trow("🧗 <b>한계 수련</b> — 290+ 사냥 경험치 1.5~2.5배 (1.2.422 신규)",
    "· <b>290레벨</b>부터 · [한계 수련] 작전본부의 소동(<b>탈라하트 퀘스트 완료 필요</b>) → 한계를 넘어서는 길 퀘스트로 해금 후 통합 메뉴·단축키<br>"
    + "· <b>에리온의 동력석 1개</b>로 시작 → 7단계 · 단계가 높을수록 <b>최종 데미지 -45%~-90%</b> 대신 <b>사냥 경험치 1.5배~2.5배</b>(목표 <b>9,000마리</b>는 전 단계 동일)<br>"
    + "· 경험치 증가는 다른 경험치 효과와 <b>곱연산</b>(룬·버닝 필드 효과에는 미적용) · 엘리트·보스·부스터 몹 등 일부는 미적용<br>"
    + "· 동력석 — 290+ 사냥터 레벨 범위 몹 <b>100마리당 일 1개</b>(월드 1일 1회·당일 미수령 소멸) + <b>메포 1,000원</b>(월드당 주 50개 · 목요일 0시 초기화) · 획득일 포함 7일째 23:59 소멸<br>"
    + "· 수련 사냥터는 <b>현재 레벨의 가장 높은 사냥터</b>로 고정 · 사냥터를 벗어나도 처치 수 유지 · 단계 변경은 처치 수 유지·동력석 추가 소모 없음(5분 재변경 제한)", { cls: "hot", done: ch && lv >= 290 });
  body += trow("🏆 <b>챌린저·슈퍼챌린저</b>", "150,000점 + 힐데 <b>익스트림</b> 1인 · 챌1~3 <b>1000위~</b> / 챌4 <b>51위~</b>", { done: ch && lv >= 285 });
  body += trow("🗓️ 마감 일정", "리프 1/21 · 2/18 · 3/18 · 서플라이 3/24 · 종료 3/31 — <b>📌 마감 캘린더</b> 참고", { done: ch && lv >= 285 });
  body += goalCutBox("285");
  return body;
}

/* ── 노드 목록 ──────────────────────────────────────────────────────── */
/* 일반 월드 캐릭터 타임라인 — 사냥터·레벨 구간만.
   서버·하이퍼 버닝·아이템 버닝·챌린저스 패스·티어·서플라이·리프·챌린저스 아티팩트 같은
   챌린저스 월드 전용 STEP 은 한 줄도 넣지 않는다(사냥 탭 필터링 강화 · v122). */
function buildGwNodes(ctx) {
  var nodes = [], i, s, arkBody = "", granBody = [];
  var gwNote = '<div class="ir-s" style="line-height:1.7;margin-top:6px">🌐 일반 월드 기준이에요 — <b>유니온 공격대·점령 효과</b>와 <b>타 직업 링크(메르·에반·아란)·제로 링크</b>는 그대로 쓸 수 있고, <b>챌린저스 비기너(경험치 1.5배)</b>는 없어요.</div>';
  nodes.push({ n: 1, lo: 0, hi: 199, icon: imgTag("", 24, "🧭"),
    title: "Lv.1 ~ 199 · 시작 준비", sub: "5차 전직까지 · 테마던전·사냥·일일 콘텐츠",
    body: '<div class="ir-s" style="line-height:1.7">· <b>하이퍼 버닝 MAX</b>는 일반 월드에서도 <b>명의당 1개</b> 지정할 수 있어요.<br>· 200 전에는 사냥·테마던전·일일 콘텐츠로 올리고, 5차 전직 후 아래 사냥터를 따라가면 돼요.<br>· 이미 200 이상인 캐릭터라면 이 칸은 건너뛰세요.</div>' + gwNote });
  for (i = 0; i < ARK.length; i++) {
    s = ARK[i];
    arkBody += '<div class="c5r-arkgrp"><div class="c5r-arkhd" style="margin:10px 0 4px;padding:6px 9px;border-radius:8px;background:rgba(255,255,255,.04);font-size:11px;font-weight:800;color:#e9ebf2">'
      + esc(bandText(s) + " · " + s.region) + '</div>' + stageRow(ctx, s, i, isNow(ctx, s.lo, s.hi), { noRew: true }) + '</div>';
  }
  arkBody += '<div class="snote" style="margin-top:7px">🔮 지역별 <b>아케인심볼</b>을 장착해 포스를 맞추고, 모자라면 한 칸 아래 사냥터에서 계속 도세요. 심볼은 매일 일일 퀘스트로 올려요.</div>' + gwNote;
  nodes.push({ n: 2, lo: 200, hi: 259, icon: imgTag(iconData(ctx, "symbols", "소멸의여로"), 24, "🗺️"),
    title: "Lv.200 ~ 259 · 아케인 리버 (5차 전직)", sub: "소멸의 여로 ~ 리멘 · 사냥터·심볼", body: arkBody });
  for (i = 0; i < GRAN.length; i++) {
    s = GRAN[i];
    granBody[i] = granRow(ctx, s, 0, isNow(ctx, s.lo, s.hi), { noRew: true, gw: true })
      + '<div class="snote" style="margin-top:6px">🔮 ' + esc(s.region) + ' <b>어센틱심볼</b> 일일 퀘스트로 포스를 올리고, 부족하면 한 단계 아래 지역에서 사냥하세요.</div>';
  }
  nodes.push({ n: 3, lo: 260, hi: 269, icon: imgTag(iconData(ctx, "symbols", "세르니움"), 24, "⚡"),
    title: "Lv.260 ~ 269 · 세르니움 · 아르크스", sub: "6차 전직(아케인스톤 100억) · 어센틱심볼 일퀘", body: '<div class="snote" style="margin-top:6px">🌿 사냥터는 <b>솔 야누스 30레벨(야누스 3개 + 파운틴)</b>을 깔고 제자리·반제자리로 도는 기준이에요.</div>' + granBody[0] + granBody[1] + '<div class="snote" style="margin-top:6px">⚡ 260에서 <b>6차 전직</b>(아케인스톤 100억)을 먼저 끝내고 HEXA 코어를 열면 사냥이 빨라져요. 세르니움은 어센틱포스가 맞지 않으면 딜이 반감되니 리멘에서 100억을 채우고 넘어가세요.</div>' + gwNote });
  nodes.push({ n: 4, lo: 270, hi: 274, icon: imgTag(iconData(ctx, "symbols", "오디움"), 24, "🧪"),
    title: "Lv.270 ~ 274 · 오디움", sub: "오디움 어센틱심볼 · 일퀘", body: granBody[2] + granBody[3] + granBody[4] });
  nodes.push({ n: 5, lo: 275, hi: 279, icon: imgTag(iconData(ctx, "symbols", "도원경"), 24, "🌅"),
    title: "Lv.275 ~ 279 · 도원경", sub: "도원경 어센틱심볼 · 일퀘", body: granBody[5] + granBody[6] + granBody[7] });
  nodes.push({ n: 6, lo: 280, hi: 284, icon: imgTag(iconData(ctx, "symbols", "아르테리아"), 24, "🍒"),
    title: "Lv.280 ~ 284 · 아르테리아", sub: "아르테리아 어센틱심볼 · 일퀘", body: granBody[8] + granBody[9] + granBody[10] });
  nodes.push({ n: 7, lo: 285, hi: 999, icon: imgTag(iconData(ctx, "symbols", "카르시온"), 24, "🪸"),
    title: "Lv.285+ · 카르시온 ~ 울티마 폴리스", sub: "카르시온·탈라하트·기어드락·울티마 폴리스 어센틱심볼 · 일퀘 · 290+ 한계 수련", body: granBody.slice(11).join("")
      + '<div class="snote" style="margin-top:7px">🧗 <b>한계 수련 (290+)</b> — 290+에서 <b>[한계 수련] 작전본부의 소동</b>(탈라하트 퀘스트 완료) → <b>한계를 넘어서는 길</b>로 해금. <b>에리온의 동력석 1개</b>로 1~7단계 수련을 시작하면 현재 레벨의 가장 높은 사냥터에서 <b>최종 데미지 -45%~-90%</b> 대신 <b>사냥 경험치 1.5~2.5배</b>(목표 9,000마리 · 다른 경험치 효과와 곱연산, 룬·버닝 필드엔 미적용). 동력석은 290+ 사냥터 레벨 범위 몹 100마리당 일 1개 또는 메포 1,000원(월드당 주 50개).</div>' });
  return nodes;
}

function buildNodes(ctx) {
  var nodes = [], i, s, arkBody = "";
  nodes.push({ n: 1, lo: 0, hi: 199, icon: imgTag(iconData(ctx, "events", "tera_blink"), 24, "🚀"), title: "Lv.1 ~ 199 · 캐릭터 생성과 시작 준비",
    sub: "12/17(목) 오픈 · 서버 · 하이퍼 버닝 MAX · 테라 블링크(1~200) · 이벤트 수락 · 생성 보상", body: nodeStart(ctx) });
  for (i = 0; i < ARK.length; i++) {
    s = ARK[i];
    arkBody += '<div class="c5r-arkgrp"><div class="c5r-arkhd" style="margin:10px 0 4px;padding:6px 9px;border-radius:8px;background:rgba(255,255,255,.04);font-size:11px;font-weight:800;color:#e9ebf2">'
      + esc(bandText(s) + " · " + s.region) + '</div>' + arkNode(ctx, i) + '</div>';
  }
  nodes.push({ n: 2, lo: 200, hi: 259, icon: imgTag(iconData(ctx, "symbols", "소멸의여로"), 24, "🗺️"), title: "Lv.200 ~ 259 · 아케인 리버 (5차 전직 · 하버 MAX 1+4)",
    sub: "소멸의 여로 ~ 리멘 · 사냥터·심볼·아케인 셰이드·사우나/비약 아끼기", body: arkBody });
  nodes.push({ n: 3, lo: 260, hi: 269, icon: imgTag(iconData(ctx, "symbols", "세르니움"), 24, "⚡"), title: "Lv.260 ~ 269 · 세르니움 · 아르크스 (6차 전직)",
    sub: "버닝 BEYOND 즉시 지정 · 6차·HEXA 버닝·심볼 일퀘를 사냥 블록보다 먼저 · 제네시스 패스·해방 퀘스트 · 짝수 레벨 위주 사냥 · 1주차 주간 보스", body: node260(ctx) });
  nodes.push({ n: 4, lo: 270, hi: 274, icon: imgTag(iconData(ctx, "rewards", "blueberry_farm") || iconData(ctx, "symbols", "오디움"), 24, "🫐"), title: "Lv.270 ~ 274 · 오디움",
    sub: "270 오디움 심볼 · 270·272·274 사냥 블록에 상급 EXP·도핑 몰아쓰기 · 2주차 주간 보스 · 12/30 23:59까지 280(크림슨 수령 마감)", body: node270(ctx) });
  nodes.push({ n: 5, lo: 275, hi: 279, icon: imgTag(iconData(ctx, "symbols", "도원경"), 24, "🌅"), title: "Lv.275 ~ 279 · 도원경",
    sub: "275 도원경 심볼 · 279→280 · 성장의 비약 (200~279) · 274 이후 착지(추정)", body: node275(ctx) });
  nodes.push({ n: 6, lo: 280, hi: 284, icon: imgTag(iconData(ctx, "rewards", "mecha_berry_farm") || iconData(ctx, "symbols", "아르테리아"), 24, "🍒"), title: "Lv.280 ~ 284 · 아르테리아",
    sub: "280·284 심볼 · 크림슨 메카베리(수령 12/30 23:59 · 만료 12/31 02:00) · VIP 사우나 282·284 병목 · 284→285 비약(추정) · 제네시스 해방", body: node280(ctx) });
  nodes.push({ n: 7, lo: 285, hi: 999, icon: imgTag(iconData(ctx, "symbols", "카르시온"), 24, "🪸"), title: "Lv.285+ · 카르시온 (목표)",
    sub: "285 완료 · 힐데 게이트 · 랭킹 조건 · 서플라이 · 리프", body: node285(ctx) });
  return nodes;
}

/* ══════════════════════════════════════════════════════════════════
   v225 — 📌 마감 캘린더 단일 소스(SSOT)
   · 사냥 탭 「📌 마감 캘린더」(calendarBlock)와 상단 「📅 시즌 일정 캘린더」 모달
     (index.html calEvents → 월간 점·날짜 상세·다가오는 일정·.ics)이 모두 이 CAL 하나만 읽는다.
   · 스키마
       d/hm/plus/t   — 육성 캘린더 행(날짜·시각·+1 새벽 02:00 배지·본문 HTML)
       id            — 고유 id(모달·.ics UID)
       cat/kind      — cat: 달력 점 색·분류(deadline·open·reward·event·guild·boss·liberation·reset)
                       kind: deadline(마감) · start(시작) · period(기간) · end(종료) · check(체크) · milestone(기록) · reset(주간)
       short         — 달력 칸 라벨
       pri           — 같은 날 대표 일정 우선순위(작을수록 먼저, 기본 5, 주간 초기화 9)
       title/desc    — 모달 날짜 상세 문구(평문)
       chips         — 수령/사용(또는 강화/효과·종료/사용·판매/효과) 두 줄 칩 [{ k, d, hm }]
   · 수령 마감과 사용 마감이 따로 있는 항목은 본문에 시각을 섞지 않고 chips 두 줄 칩으로 나눈다.
   ══════════════════════════════════════════════════════════════════ */
var CAL = [
  { d: "2026-12-16", hm: "23:59", t: "윈터 카운트다운 <b>사우나 사용 마감</b>(본섭 전용)", id: "winter_sauna", cat: "deadline", kind: "deadline", short: "사우나",
    title: "윈터 카운트다운 · VIP 사우나 사용 마감",
    desc: "본섭(일반 월드)에서 윈터 카운트다운 즉시 선물(상급 EXP 4,000 · 성장의 비약 · VIP 부스터 · 사우나 이용권)을 받고, VIP 사우나는 충전한 시간까지 12/16 23:59 안에 다 사용하세요. 상급 EXP는 12/17 02:00 사용 마감이에요." },
  { d: "2026-12-17", hm: "02:00", t: "윈터 카운트다운 <b>상급 EXP 사용 마감</b>(본섭 전용)", id: "winter_exp", cat: "deadline", kind: "deadline", short: "상급 EXP",
    title: "윈터 카운트다운 · 상급 EXP 사용 마감 (02:00)",
    desc: "본섭(일반 월드)에서 받은 상급 EXP 4,000은 12/17 02:00까지 사용하세요." },
  { d: "2026-12-17", hm: "09:00", t: "<b>시즌5 오픈</b> · <b>크리스마스를 기다리며</b> 시작 ~ 12/30 23:59", id: "open_s5", cat: "open", kind: "start", short: "오픈", pri: 0,
    title: "챌린저스 시즌5 오픈 (09:00)",
    desc: "12/17(목) 03:00~09:00 정기점검 후 오픈. 시즌5 기간은 2026.12.17~2027.03.17. 챌린저스 월드에서 캐릭터를 만들고 본섭 일반 월드(에오스·헬리오스 제외)로 리프할 수 있어요. 크리스마스를 기다리며 이벤트도 이날 시작해 12/30 23:59까지 진행해요." },
  { d: "2026-12-24", hm: "", t: "<b>챌린저스 길드 아레나 주간 대항전</b> 1회차 시작(12/24~2027-02-03 · 총 6회차)", id: "guild_arena_r1", cat: "guild", kind: "period", short: "아레나",
    title: "챌린저스 길드 아레나 주간 대항전 1회차 시작",
    desc: "12/24~2027-02-03 · 총 6회차. 참여 캐릭터 지정은 1/29 23:50 마감, 토너먼트·승부 예측은 2/4 시작, 결승·시즌 종료는 2/14 23:59, 시즌·예측 보상 수령은 2/18~4/21 23:59예요." },
  /* v236 — 공식 이벤트 페이지(챌린저스 길드 아레나 점령 예측) 1회차 참여 12/26 00:00~12/30 23:00 · 결과 12/31 00:30 */
  { d: "2026-12-30", hm: "23:00", plus: true, t: "<b>챌린저스 길드 아레나 점령 예측 1회차 참여 마감</b>(이름 없는 마을 · 12/26 00:00~12/30 23:00) — 결과 12/31 00:30 발표 · 참여 경험치 3배 쿠폰(30분) 1 · 적중 시 4배 쿠폰 2", id: "arena_r1_predict", cat: "guild", kind: "deadline", short: "아레나 예측", pri: 0,
    title: "길드 아레나 점령 예측 1회차 참여 마감 (12/30 23:00)",
    desc: "공식 명칭은 1회차(이름 없는 마을). 예측 참여 기간 12/26(토) 00:00~12/30(수) 23:00 · 결과 발표 12/31(목) 00:30(매주 목요일 00:30 · 정산 00:00). 참여만 해도 경험치 3배 쿠폰(30분) 1개, 적중 시 경험치 4배 쿠폰(30분) 2개 — 쿠폰은 2027-02-28 23:59까지 사용. 2회차는 1/2~1/6 세르니움 광장.",
    chips: [{ k: "참여", d: "2026-12-30", hm: "23:00" }, { k: "발표", d: "2026-12-31", hm: "00:30" }] },
  { d: "2026-12-30", hm: "23:59", plus: true, t: "<b>크리스마스를 기다리며 종료</b>(12/17~12/30) — 트리 꾸미기·보상 수령 마감 · 소복이 쌓이는 기다림(의자)은 영구", id: "christmas", cat: "deadline", kind: "deadline", short: "크리스마스", pri: 1,
    title: "크리스마스를 기다리며 종료 (12/17~12/30)",
    desc: "트리 꾸미기와 보상 수령이 끝나요. 소복이 쌓이는 기다림(의자)은 영구 보상이에요.",
    chips: [{ k: "수령", d: "2026-12-30", hm: "23:59" }, { k: "사용", d: "2026-12-31", hm: "02:00" }] },
  { d: "2026-12-30", hm: "23:59", plus: true, t: "<b>윈터 카운트다운 윈터 선물 수령 마감</b>(12/17~12/30) — 참여 횟수만큼 조각 교환권 25개(12회)·솔 에르다 5개(5·10회)·아케인리버 의상 세트 선택권(15회) · 윈터 파워업 종료", id: "winter_gift", cat: "deadline", kind: "deadline", short: "윈터 선물", pri: 2,
    title: "윈터 카운트다운 윈터 선물 수령 마감 (12/17~12/30)",
    desc: "이벤트 리스트에서 [받기] — 참여 횟수만큼 솔 에르다 조각 교환권 25개(최대 12회) · 솔 에르다 5개(5·10회) · 아케인리버 의상 세트 선택권(15회). 윈터 파워업도 이날 종료해요.",
    chips: [{ k: "수령", d: "2026-12-30", hm: "23:59" }, { k: "사용", d: "2026-12-31", hm: "02:00" }] },
  { d: "2026-12-30", hm: "23:59", plus: true, t: "<b>크림슨 메카베리 수령 마감</b>(280~299) — 280은 이날까지 · 280~299 캐릭터로 수령", id: "crimson", cat: "reward", kind: "deadline", short: "크림슨", pri: 3,
    title: "크림슨 메카베리 수령 마감 (12/30)",
    desc: "280~299 전용. 12/30까지 280레벨을 찍었으면 챌린저스 캐릭터로 수령하고, 아니면 본섭 캐릭터로 받으세요. 받은 크림슨 베리는 사용 기한까지 쓰세요.",
    chips: [{ k: "수령", d: "2026-12-30", hm: "23:59" }, { k: "사용", d: "2026-12-31", hm: "02:00" }] },
  { d: "2026-12-30", hm: "23:59", plus: true, t: "<b>SELECTION 쇼케이스 기념 선물 수령 마감</b> — 8종(선택권 3 · 상급 EXP 2,000 · 크림슨 입장권 등)", id: "showcase_gift", cat: "reward", kind: "deadline", short: "쇼케이스 선물", pri: 4,
    title: "SELECTION 쇼케이스 기념 선물 수령 마감 (12/30)",
    desc: "이벤트 리스트 [SELECTION 쇼케이스 기념 선물] 또는 「메이플 운영자」 NPC에서 받아요 — 솔 에르다/솔 에르다 조각 선택권 3(각 에르다 1개 또는 조각 30개) · 상급 EXP 교환권 2,000 · 경험치 4배 쿠폰(30분) 2 · 크림슨 메카베리 농장 입장권 · SELECTION 훈장·데미지 스킨·포스터 · 마네킹/슬롯 확장 선택권 2. 메이플ID당 1회(Green ID만) · 받은 아이템은 사용 기한까지 써요.",
    chips: [{ k: "수령", d: "2026-12-30", hm: "23:59" }, { k: "사용", d: "2026-12-31", hm: "02:00" }] },
  /* v236 — 공지 651(부티크 기프트): 부티크 티켓 교환·사용 11/30 23:59까지 · 칭호 선택권 유효기간 30일 → 11/30 교환분 12/30 23:59 만료 */
  { d: "2026-12-30", hm: "23:59", plus: true, t: "<b>부티크 보약 칭호 선택권 유효기간 만료</b> — 11/30 23:59까지 티켓 교환분(선택권 유효기간 30일) · 신비로운/비밀을 품은 마법의 주문 중 1개", id: "boutique_title", cat: "deadline", kind: "deadline", short: "부티크 칭호", pri: 5,
    title: "부티크 보약 칭호 선택권 만료 (12/30 23:59)",
    desc: "공지 651 기준 부티크 티켓 교환·사용은 11/30 23:59까지, 부티크 칭호 선택권 유효기간은 받은 날부터 30일이에요 — 11/30에 교환한 선택권이 12/30 23:59 만료예요(공지에 12/30이 직접 적힌 건 아니라 11/30 + 30일 계산). 선택 시 2종 중 1개 — 신비로운 마법의 주문(일반 몬스터 데미지 +30% · 추가 경험치 +100% · 공/마 +30) / 비밀을 품은 마법의 주문(보스 몬스터 데미지 +30% · 방어율 무시 +30% · 공/마 +30), 옵션 적용 기간 30일.",
    chips: [{ k: "만료", d: "2026-12-30", hm: "23:59" }] },
  /* v256 — 2027-01-03(일) 스페셜 썬데이 메플 · 미라클 타임 (공식 이벤트 1454 · 00:00~23:59) */
  { d: "2027-01-03", hm: "", t: "<b>스페셜 썬데이 메플 · 미라클 타임</b>(1/3 일 · 00:00~23:59) — 잠재·에디·큐브·소울 등업 확률 2배 · 보장 횟수 1회 증가", id: "sunday_0103", cat: "event", kind: "period", short: "미라클", pri: 1,
    title: "스페셜 썬데이 메플 · 미라클 타임 (1/3 일 · 00:00~23:59)",
    desc: "잠재·에디·큐브·소울 등업 확률 2배 · 보장 횟수 1회씩 증가(골드·실버·브론즈 에디 미적용). 1/3(일) 하루 종일(00:00~23:59) 진행돼요. 공식 이벤트 1454." },
  /* v246 — 공지 150734 (12/31 04:39): 챌린저스 월드 접속 장애·서버 점검 보상 — 챌린저스 1월드 전용(2·3·4 월드 제외) */
  { d: "2027-01-06", hm: "23:59", plus: true, t: "<b>챌린저스 월드 접속 장애·서버 점검 보상 수령 마감</b>('메이플 운영자' NPC · 챌린저스 1월드) — 경험치 4배 쿠폰(30분) 4 · VIP 부스터 10 · 상급 EXP 교환권 2,000", id: "ch1_comp", cat: "reward", kind: "deadline", short: "챌섭 보상", pri: 1,
    title: "챌린저스 월드 접속 장애·서버 점검 보상 수령 마감 (1/6)",
    desc: "12/31(목) 00:30~04:00 챌린저스 월드 서버 불안정 및 점검 보상 · 수령 대상은 챌린저스 월드(챌린저스 2·3·4 월드 제외) · 빠른 이동 또는 주요 마을 「메이플 운영자」 NPC와 대화 > 「챌린저스 월드 서버 점검 보상」 · 메이플ID당 1회 수령 · 수령 기간 2026-12-31 04:37~2027-01-06 23:59 · 경험치 4배 쿠폰(30분) 4(유효 기간 7일) · VIP 부스터 10 · 상급 EXP 교환권 2,000(260레벨 이상 캐릭터만 사용) · VIP 부스터는 불꽃 몬스터 소환(제한 시간 100초).",
    chips: [{ k: "수령", d: "2027-01-06", hm: "23:59" }] },
  { d: "2027-01-08", hm: "23:59", plus: true, t: "<b>힐데 오류 사과 보상 수령 마감</b>('메이플 운영자' NPC) — 솔 에르다 5 · 솔 에르다 조각 교환권 150 · 상급 EXP 교환권 2,000", id: "hilde_sorry", cat: "deadline", kind: "deadline", short: "힐데 사과", pri: 2,
    title: "힐데 오류 사과 보상 수령 마감 (1/8)",
    desc: "빠른 이동 또는 주요 마을 「메이플 운영자」 NPC와 대화해 「용사님들께 드리는 사과의 마음」을 받아요 — 솔 에르다 5 · 솔 에르다 조각 교환권 150 · 상급 EXP 교환권 2,000. 메이플ID당 1회 · 수령은 아무 캐릭터나 가능하고, 사용은 260레벨 이상 & 6차 전직 완료 캐릭터만(상급 EXP 교환권 260+) · 솔 에르다 보유 한도 260+ 20 · 275+ 25 · 290+ 30.",
    chips: [{ k: "수령", d: "2027-01-08", hm: "23:59" }, { k: "사용", d: "2027-01-09", hm: "02:00" }] },
  { d: "2027-01-20", hm: "23:59", plus: true, t: "<b>골드리치의 비밀금고 종료</b> — 저금통 사용 마감", id: "goldrich", cat: "reward", kind: "deadline", short: "골드리치", pri: 1,
    title: "골드리치의 비밀금고 종료 (1/20)",
    desc: "골드리치의 비밀금고 이벤트가 끝나요. 저금통을 남기지 말고 사용 기한까지 다 쓰세요.",
    chips: [{ k: "종료", d: "2027-01-20", hm: "23:59" }, { k: "사용", d: "2027-01-21", hm: "02:00" }] },
  { d: "2027-01-20", hm: "23:59", t: "<b>챌린저스 닉네임(5회) · 뷰티 익스프레스</b> 종료(메포 0원 · 12/17 15:28 제한 2건 삭제)", id: "beauty_nick", cat: "deadline", kind: "end", short: "닉네임·뷰티", pri: 2,
    title: "챌린저스 닉네임(5회) · 뷰티 익스프레스 종료 (1/20)",
    desc: "챌린저스 닉네임(5회) · 뷰티 익스프레스가 1/20 23:59 종료돼요(메포 0원 · 12/17 15:28 제한 2건 삭제)." },
  { d: "2027-01-21", hm: "", t: "<b>1차 사전 리프</b> 시작 ~ 02-17 23:59", id: "leap1", cat: "event", kind: "start", short: "1차 리프", pri: 1,
    title: "1차 사전 리프 시작 (~2/17 23:59)",
    desc: "1차 사전 리프가 1/21 시작해 2/17 23:59까지 진행돼요." },
  { d: "2027-01-29", hm: "23:50", t: "<b>길드 아레나 참여 캐릭터 지정 마감</b>(명의당 1캐릭터)", id: "guild_arena_assign", cat: "guild", kind: "deadline", short: "아레나 지정",
    title: "길드 아레나 참여 캐릭터 지정 마감 (23:50)",
    desc: "길드 아레나 참여 캐릭터 지정은 1/29 23:50까지예요. 명의당 1캐릭터." },
  { d: "2027-02-04", hm: "", t: "<b>길드 아레나 토너먼트·승부 예측</b> 시작(~02-14 · 챌린저스 1~3월드 · 챌4 제외)", id: "guild_arena_tourney", cat: "guild", kind: "start", short: "아레나 토너",
    title: "길드 아레나 토너먼트·승부 예측 시작",
    desc: "2/4~2/14 · 챌린저스 1~3월드 참여(챌4 제외)." },
  { d: "2027-02-14", hm: "23:59", t: "<b>길드 아레나 결승·시즌 종료</b>", id: "guild_arena_final", cat: "guild", kind: "end", short: "아레나 결승",
    title: "길드 아레나 결승·시즌 종료 (23:59)",
    desc: "길드 아레나 결승과 시즌이 2/14 23:59 종료돼요." },
  { d: "2027-02-17", hm: "23:59", t: "<b>겨울 보약 스킬 강화 마감</b>(SP 200 · 8주) — 선인장·대추야자 재료 수집 마감", id: "winter_potion", cat: "deadline", kind: "deadline", short: "겨울 보약", pri: 1,
    title: "겨울 보약 스킬 강화 마감 (2/17)",
    desc: "재료(선인장·대추야자)로 스킬 강화(SP 200 · 8주)를 마치고, 보약 효과는 만료일까지 유지돼요.",
    chips: [{ k: "강화", d: "2027-02-17", hm: "23:59" }, { k: "효과", d: "2027-02-24", hm: "23:59" }] },
  { d: "2027-02-17", hm: "23:59", t: "<b>사막에 눈이 내리면</b> 이벤트 종료(12/17~2/17 · 재료 수집·SP 강화)", id: "desert_snow", cat: "deadline", kind: "end", short: "사막의 눈", pri: 2,
    title: "사막에 눈이 내리면 이벤트 종료 (2/17)",
    desc: "12/17~2/17 · 재료 수집·SP 강화 이벤트가 2/17 23:59 종료돼요." },
  { d: "2027-02-18", hm: "02:00", t: "<b>교역 주화·보안관 뱃지 상점</b> 구매분 사용 마감", id: "trade_badge", cat: "deadline", kind: "deadline", short: "주화·뱃지", pri: 1,
    title: "교역 주화·보안관 뱃지 상점 구매분 사용 마감 (02:00)",
    desc: "교역 주화·보안관 뱃지 상점에서 구매한 아이템은 2/18 02:00까지 사용하세요." },
  { d: "2027-02-18", hm: "", t: "<b>길드 아레나 시즌·예측 보상 수령</b> 시작(~04-21 23:59)", id: "guild_arena_reward", cat: "guild", kind: "start", short: "아레나 보상", pri: 3,
    title: "길드 아레나 시즌·예측 보상 수령 시작",
    desc: "2/18~4/21 23:59 · 길드 아레나 시즌·승부 예측 보상을 수령해요." },
  { d: "2027-02-18", hm: "", t: "<b>2차 사전 리프</b> 시작 ~ 03-17 23:59 · 벨로나", id: "leap2", cat: "event", kind: "start", short: "2차 리프", pri: 2,
    title: "2차 사전 리프 시작 (~3/17 23:59 · 벨로나)",
    desc: "2차 사전 리프가 2/18 시작해 3/17 23:59까지 진행돼요 · 벨로나." },
  { d: "2027-03-16", hm: "23:59", t: "<b>제네시스 패스 판매 종료</b> — 패스 효과는 다음 날까지", id: "genpass_sale", cat: "deadline", kind: "deadline", short: "제네시스 패스",
    title: "제네시스 패스 판매 종료 (3/16)",
    desc: "제네시스 패스 판매가 끝나고, 패스 효과는 효과 기한까지 유지돼요.",
    chips: [{ k: "판매", d: "2027-03-16", hm: "23:59" }, { k: "효과", d: "2027-03-17", hm: "23:59" }] },
  { d: "2027-03-17", hm: "23:50", t: "<b>챌린저스 패스 판매 종료</b>", id: "chpass_sale", cat: "deadline", kind: "deadline", short: "챌패 판매", pri: 4,
    title: "챌린저스 패스 판매 종료 (23:50)",
    desc: "챌린저스 패스 판매가 3/17 23:50 종료돼요." },
  { d: "2027-03-17", hm: "23:59", t: "<b>길드 아레나 집결의 종 수령 마감</b> — 주간 정산분을 이날까지 [주간 보상 받기]", id: "guild_arena_bell", cat: "guild", kind: "deadline", short: "집결의 종", pri: 6,
    title: "길드 아레나 집결의 종 수령 마감 (3/17)",
    desc: "길드 아레나 주간 정산분(집결의 종)을 이날까지 [주간 보상 받기]로 수령하세요." },
  { d: "2027-03-17", hm: "23:59", t: "<b>워밍업 챌린지 종료</b>(12/17~3/17) — <b>미수령분</b>(4배 쿠폰·부스터·솔 에르다) 소멸", id: "warmup", cat: "deadline", kind: "deadline", short: "워밍업", pri: 3,
    title: "워밍업 챌린지 종료 (12/17~3/17)",
    desc: "워밍업 챌린지가 끝나요 — 미수령분(4배 쿠폰·부스터·솔 에르다)은 소멸하고, 이미 받은 쿠폰·부스터는 사용 기한까지 써야 해요.",
    chips: [{ k: "종료", d: "2027-03-17", hm: "23:59" }, { k: "사용", d: "2027-03-18", hm: "02:00" }] },
  { d: "2027-03-17", hm: "23:59", plus: true, t: "<b>이벤트 적립 마감</b> · <b>챌린저스 직업 변경 세트</b> 사용 마감", id: "event_end", cat: "deadline", kind: "deadline", short: "종료", pri: 2,
    title: "이벤트 적립·미션 종료 (3/17 23:59)",
    desc: "이벤트 적립·미션은 3/17 23:59까지예요. 챌린저스 직업 변경 세트도 이날 사용 마감. 육성은 3/18 점검 전까지이고, 카르마 레전드리 잠재 · 큐브 · 강화권 · 심연의 환생의 불꽃은 그 전에 모두 사용하세요." },
  { d: "2027-03-18", hm: "02:00", t: "<b>특수 스킬 반지 선택권(3·4레벨)</b> · 챌린저스 패스 보상 · 대부분의 이벤트 보상 사용 마감", id: "use_0318", cat: "deadline", kind: "deadline", short: "보상 사용", pri: 5,
    title: "특수 스킬 반지 선택권 · 패스 보상 · 대부분의 이벤트 보상 사용 마감 (02:00)",
    desc: "특수 스킬 반지 선택권(3·4레벨) · 챌린저스 패스 보상 · 대부분의 이벤트 보상은 3/18 02:00까지 사용하세요." },
  { d: "2027-03-18", hm: "", t: "<b>육성 종료 · 종료 리프 시작</b>(3/18 점검 후 시작 ~ 3/31 23:59)", id: "season_end", cat: "event", kind: "milestone", short: "육성 종료", pri: 1,
    title: "육성 종료 · 종료 리프 시작 (3/18 점검 후)",
    desc: "육성이 3/18 점검 전 종료되고, 종료 리프가 3/18 점검 후 ~ 3/31 23:59 진행돼요." },
  { d: "2027-03-24", hm: "23:59", t: "<b>서플라이 수령 마감</b>(3/18 0시부터는 일반 월드 이벤트 리스트에서만)", id: "supply", cat: "reward", kind: "deadline", short: "서플라이",
    title: "챌린저스 서플라이 보상 수령 (3/18~3/24 23:59)",
    desc: "서플라이 수령은 3/24 23:59까지(일반 월드 260+ 캐릭터) — 경험치 93,600 · 조각 520 · 기운 3,120. 리프는 3/18~3/31 23:59이고, 남은 정리는 그 안에 끝내세요." },
  { d: "2027-03-25", hm: "02:00", t: "<b>티어 보상 수령 마감</b>(점검 전 · 이벤트 리스트)", id: "tier_reward", cat: "deadline", kind: "deadline", short: "티어 보상", pri: 1,
    title: "티어 보상 수령 마감 (3/25 점검 전)",
    desc: "티어 보상 수령은 점검 전 이벤트 리스트에서 받고, 수령한 보상은 사용 기한까지 쓰세요.",
    chips: [{ k: "수령", d: "2027-03-25", hm: "02:00" }, { k: "사용", d: "2027-03-31", hm: "23:59" }] },
  { d: "2027-03-25", hm: "02:00", t: "<b>제네시스 패스 보상 · 대적자 코인샵</b> 구매분 사용 마감", id: "use_0325", cat: "deadline", kind: "deadline", short: "코인샵 사용", pri: 2,
    title: "제네시스 패스 보상 · 대적자 코인샵 구매분 사용 마감 (02:00)",
    desc: "제네시스 패스 보상과 대적자 코인샵 구매분은 3/25 02:00까지 사용하세요." },
  { d: "2027-03-31", hm: "23:59", t: "<b>종료 리프 마감</b> — 티어 보상(카르마 잠재·큐브·강화권·심연 불꽃) <b>사용 마감</b>(영구 보상 제외)", id: "rift_end", cat: "deadline", kind: "deadline", short: "리프 마감",
    title: "월드 리프 마감 (23:59)",
    desc: "리프 3/18~3/31 23:59 마감. 특수반지는 3/18 02:00, 도전자 장비는 5/19 23:59까지 사용 가능해요. 티어 보상(카르마 잠재·큐브·강화권·심연 불꽃)도 이날 사용 마감(영구 보상 제외)." }
];
/* 매주 목요일 0시 주간 초기화 — 12/17 ~ 3/11 (3/18은 시즌 종료 뒤라 제외)
   · 모달(calEvents)에만 있던 일정도 같은 CAL 로 흡수해 육성 캘린더·모달·.ics 가 같은 목록을 쓴다 */
(function () {
  var cur = new Date(2026, 11, 17), endT = new Date(2027, 2, 17).getTime();
  while (cur.getTime() <= endT) {
    if (cur.getDay() === 4) {
      var y = cur.getFullYear(), mo = cur.getMonth() + 1, da = cur.getDate();
      var ds = y + "-" + (mo < 10 ? "0" + mo : mo) + "-" + (da < 10 ? "0" + da : da);
      CAL.push({
        d: ds, hm: "00:00",
        t: "<b>주간 초기화</b> — 주간 보스·코인·이벤트 주간 상한 초기화 · 레벨 범위 몬스터 10,000마리",
        id: "weekly_" + ds.replace(/-/g, ""), cat: "reset", kind: "reset", short: "주간", pri: 9,
        title: "주간 초기화 · 레벨 범위 몬스터 10,000마리",
        desc: "매주 목요일 0시 주간 보스 · 코인 · 이벤트 주간 상한 초기화. 레벨 범위 몬스터 10,000마리를 잡고 그날 코인샵 구매·강화 투입."
      });
    }
    cur.setDate(cur.getDate() + 1);
  }
})();
/* v225 — 두 줄 칩 HTML(육성 캘린더 행 · 모달 상세 공용) — 수령/강화(빨강) · 사용(노랑) · 효과(초록) · 종료/판매(회색) */
function calChipsHtml(chips) {
  if (!chips || !chips.length) return "";
  var h = '<div class="c5cal-chips">', i, c, k, tone, q, md;
  for (i = 0; i < chips.length; i++) {
    c = chips[i] || {};
    k = String(c.k || "");
    tone = (k === "수령" || k === "강화") ? "recv" : (k === "사용") ? "use" : (k === "효과") ? "fx" : "end";
    q = String(c.d || "").split("-");
    md = q.length >= 3 ? (Number(q[1]) + "/" + Number(q[2])) : String(c.d || "");
    h += '<span class="c5cal-chip ' + tone + '"><em>' + esc(k) + '</em><b>' + esc(md + (c.hm ? " " + c.hm : "")) + '</b></span>';
  }
  return h + "</div>";
}
function calKindLabel(c) {
  if (!c) return "";
  if (c.cat === "reset") return "주간";
  if (c.kind === "start") return "시작";
  if (c.kind === "period") return "기간";
  if (c.kind === "check") return "체크";
  if (c.kind === "end") return "종료";
  if (c.cat === "boss") return "보스";
  if (c.cat === "liberation") return "해방";
  if (c.cat === "guild") return "아레나";
  if (c.kind === "milestone") return "일정";
  return "";
}
/* v225 — 단일 소스 export — index.html calEvents() · calendarRow() · .ics 가 이 CAL 을 읽는다 */
root.CH5 = root.CH5 || {};
root.CH5.CAL = CAL;
root.CH5.calChipsHtml = calChipsHtml;

function calendarBlock() {
  var now = new Date(), i, rows = "";
  /* 날짜순 — 12/30 → 2/17 → 3/24 처럼 시간 흐름대로 놓는다 */
  var list = CAL.slice(0).sort(function (a, b) {
    function t(x) {
      var q = String(x.d).split("-");
      var hm = x.hm || "23:59";
      return new Date(Number(q[0]), Number(q[1]) - 1, Number(q[2]),
        Number(hm.split(":")[0]), Number(hm.split(":")[1])).getTime();
    }
    return t(a) - t(b);
  });
  for (i = 0; i < list.length; i++) {
    var c = list[i], p = c.d.split("-");
    var at = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]),
      c.hm ? Number(c.hm.split(":")[0]) : 23, c.hm ? Number(c.hm.split(":")[1]) : 59);
    var past = now > at;
    var kl = calKindLabel(c), chipsH = calChipsHtml(c.chips);
    rows += '<div style="display:grid;grid-template-columns:max-content minmax(0,1fr) auto;gap:7px;align-items:baseline;'
      + 'padding:5px 0;border-top:1px solid rgba(255,255,255,.05);' + (past ? 'opacity:.45;' : '') + '">'
      + '<span class="mono" style="font-size:10px;font-weight:800;color:' + (past ? DIM2 : RED) + ';white-space:nowrap">'
      + dateKoLabel(c.d) + (c.hm ? " " + c.hm : "") + (c.plus ? ' <span class="pill" style="font-size:8px;padding:0 4px">+1</span>' : "") + "</span>"
      + '<div style="min-width:0;font-size:10px;color:#cfd6e6;line-height:1.45">'
      + (kl ? '<span class="c5cal-kind' + (c.cat === "reset" ? " reset" : "") + '">' + kl + '</span> ' : "")
      + c.t + chipsH + "</div>"
      + (past ? '<span class="pill" style="font-size:8px;padding:1px 4px;flex:none">지남</span>' : "")
      + "</div>";
  }
  return '<details class="tlstep tip" style="margin-top:7px">'
    + '<summary><div class="tl-hd" style="padding:0;min-width:0;width:100%;align-items:flex-start">'
    + '<span style="font-size:10px;font-weight:800;letter-spacing:-.01em;color:#ffd7d7;min-width:0;line-height:1.6;display:block">📌 마감 캘린더<br>'
    + '<span style="font-weight:600;color:#b7bfd1">크림슨 수령 마감 12/30 · 보약 2/17</span><br>'
    + '<span style="font-weight:600;color:#b7bfd1">리프 시작 1/21·2/18·3/18</span><br>'
    + '<span style="font-weight:600;color:#b7bfd1">서플라이 수령 3/24 · 티어 보상 수령 3/25 점검 전 · 리프 마감 3/31</span><br>'
    + '<span style="font-weight:600;color:#b7bfd1">길드 아레나 12/24~2/14 · 집결의 종 수령 3/17</span></span>'
    + '<span class="tl-arr" aria-hidden="true" style="margin-left:auto;margin-top:2px"></span></div></summary>'
    + '<div class="tlbody" style="padding:0 0 4px;border-top:1px solid rgba(255,255,255,.06)">'
    + '<div style="padding-top:12px">' + rows
    + '<div style="display:flex;align-items:center;gap:5px;margin-top:7px;padding-top:6px;border-top:1px solid rgba(255,255,255,.05);font-size:9px;color:' + DIM2 + ';line-height:1.5">'
    + '<span class="pill" style="font-size:8px;padding:1px 4px;flex:none">+1</span>'
    + '<span>= 그날 <b style="color:#cfd6e6">다음 날 새벽 02:00</b>까지 수령·사용 (예: 12/30 +1 → 12/31 02:00)</span></div>'
    + '<div class="ir-s" style="margin-top:4px;line-height:1.6">· <b>리프 조건</b> — <b>101레벨 이상</b>(제로는 챕터 2 완료) · 시즌 중 <b>총 5캐릭터</b> · 최초에 고른 도착 월드로만(이후 변경 불가) · 도착 월드 캐릭터 51개면 불가<br>'
    + '· 창고·캐시 보관함·메이플 옥션에 맡긴 아이템, 코인·코인샵 템·전용 템·챌린저스 패스 효과는 <b>리프로 넘어가지 않아요</b></div>'
    + "</div></div></details>";
}

function roadmapBlock(ctx) {
  ensureRoadStyle();
  var G = goalProf();
  var gw = isGeneralWorld(ctx);
  var goalLv = Number(G.lv) || 285;
  /* v138 — 제목의 «Lv.1 → Lv.260» 과 화면에 보이는 «Lv.285+» STEP 이 어긋나던 문제(QA P1).
     목표보다 높은 구간의 캐릭터는 그 구간을 «지금» 으로 계속 보여 주므로(v136),
     제목·마무리 레벨도 «목표 또는 지금 구간 중 높은 쪽» 으로 맞춰요. */
  var shownTop = goalLv, shownPlus = goalLv >= 285, beyondGoal = false;
  var nodes = gw ? buildGwNodes(ctx) : buildNodes(ctx), main = [], over = [], pastBands = [], i;
  var overLo = 0, overHi = 0, pastLo = 0, pastHi = 0;
  var curLv = hasChar(ctx) ? levelOf(ctx) : (lvKnown(ctx) ? levelOf(ctx) : 0);
  /* v136 — «지금»은 한 구간에만. 노드가 같은 레벨을 덮어도 첫 구간만 지금으로 둔다 */
  var nowIdx = -1;
  for (i = 0; i < nodes.length; i++) {
    if (isNow(ctx, nodes[i].lo, nodes[i].hi)) { nowIdx = i; break; }
  }
  /* 지금 구간이 목표 밖(예: 목표 에메랄드 260 · 캐릭 Lv.286)이면 제목을 그 구간까지 늘린다 */
  if (nowIdx >= 0 && nodes[nowIdx].lo > goalLv) {
    shownTop = nodes[nowIdx].lo;
    shownPlus = nodes[nowIdx].hi >= 999;
    beyondGoal = true;
  }
  /* 목표 레벨을 이미 넘겼는가 — 넘겼으면 «지난 목표» 접힘을 만들지 않는다 */
  var goalPassed = !gw && lvKnown(ctx) && curLv > 0 && curLv >= goalLv;
  for (i = 0; i < nodes.length; i++) {
    var nd = nodes[i];
    /* 이미 지난 레벨 구간 — 본문을 지우지 않고 아래 «보기 전용» 접기로 내린다 (v136)
       (전에는 그냥 continue 해서 지난 STEP 본문을 다시 볼 수 없었어요) */
    var pastBand = lvKnown(ctx) && (nd.n === 1 ? curLv > 200 : curLv > nd.hi);
    var html = stepWrap(ctx, nd.icon, nd.n, nd.title, nd.sub, i === nowIdx, nd.body,
      (lvKnown(ctx) && levelOf(ctx) < nd.lo), pastBand);
    if (pastBand) {
      pastBands.push(html);
      if (!pastLo && !pastHi) pastLo = nd.lo;
      pastHi = nd.hi;                       /* 끝 구간은 마지막 지난 밴드의 hi */
      continue;
    }
    /* v130 — 일반 월드에는 «챌린저스 티어 목표»가 없다 → 목표로 접지 않고 레벨 구간을 그대로 보여 준다
       (전에는 에메랄드 목표(260) 캐릭터에서 「목표를 높이면 이 구간까지 안내해요»가 그대로 떴어요)
       v136 — 지금 구간도 목표 밖으로 접지 않아요. 전에는 Lv.285+ 캐릭터에게 «목표 이후 구간 — Lv.285+»
       접힘만 남아 자기 구간 본문을 볼 수 없었다 */
    if (nd.lo <= goalLv || gw || i === nowIdx) main.push(html);
    else {
      over.push(html);
      /* 접힌 첫 구간만 이름표로 — 범위의 끝(285+ = 999)이 아니라 밴드 경계를 적는다 */
      if (!overLo) { overLo = nd.lo; overHi = nd.hi; }
    }
  }
  var body = "";
  body += '<div class="ir-s" style="margin:9px 0 0;line-height:1.62"><b>Lv.' + shownTop
    + (shownPlus ? "+" : "") + '</b> 목표까지 위에서 아래 순서대로 가요<br>'
    + (beyondGoal
      ? '· 🎯 목표는 <b>' + esc(goalLabel(G)) + '</b>인데 지금 <b>Lv.' + curLv + '</b>이라, 현재 구간(<b>Lv.'
        + shownTop + (shownPlus ? "+" : "") + '</b>)까지 함께 보여 줘요.<br>'
      : '')
    + (gw
      ? '· <b>일반 월드</b> — 사냥터·레벨 구간·심볼 중심으로 담았어요.<br>· 날짜가 박힌 이벤트(크리스마스 등)는 게임 이벤트 리스트에서 확인하세요.'
      : '· 각 칸에는 사냥터 · 보상 · 농장/사우나/EXP · 비약 · 꼭 챙길 것을 담았어요.<br>'
        + '· 번호는 육성 <b>레벨 STEP 1~7</b> · 아이템 <b>일정 STEP 1~7</b>이에요<br>'
        + '· 날짜·리프·서플라이는 아래 <b>📌 마감 캘린더</b>에 모았어요')
    + (lvKnown(ctx) ? '<br>· <b>내 레벨보다 위 구간</b>은 「예정」으로 잠겨요 — 레벨이 닿으면 열려요' : '')
    + (goalPassed ? '<br>· ✅ 이미 <b>Lv.' + curLv + '</b> — 목표 <b>Lv.' + goalLv + (goalLv >= 285 ? '+' : '') + '</b> 구간이에요. 지난 목표로 접지 않고 지금 구간부터 그대로 보여 줘요.' : '')
    + '</div>';
  body += gw ? '' : todayCloseBanner();
  body += gw ? '' : basisBanner(ctx);
  body += gw ? '' : calendarBlock();
  body += stripBlock(ctx);
  /* v150 — 공지 150683 (12/20 02:36): 챌린저스 1~3월드 260레벨 이상 그란디스 지역 사냥터 개인화 필드 8명 → 10명 */
  if (!gw) {
    body += '<div class="snote" style="margin-top:8px">👥 <b>그란디스 사냥터 정원 확대(12/20)</b> — 챌스 1~3월드 260+ 개인화 필드 <b>8명 → 10명</b></div>';
  }
  /* v218 — 공지 150712 (12/26 21:56~1/8 23:59): 힐데 오류 사과 보상 — '메이플 운영자' NPC (전 월드 공통) */
  body += hildeSorryBanner();
  /* v246 — 공지 150734 (12/31 04:39~1/6 23:59): 챌린저스 월드 접속 장애·점검 보상 — 챌린저스 1월드 전용 */
  body += ch1CompBanner(ctx);
  /* v140 — 블루베리 농장 30분 1회 경험치 (지금 레벨 1회·% + 구간 요약 + 260~299 표)
     챌린저스 전용(패스 입장권)이라 일반 월드에는 그리지 않는다 */
  body += gw ? "" : blueberryCard(ctx);
  /* v136 — 지난 레벨 STEP 은 지우지 않고 «보기 전용»으로 접어 둔다 (전에는 본문을 아예 볼 수 없었어요)
     · 체크(data-ck)를 달지 않아 체크 집계 n/m 분모는 예전과 같다 */
  if (pastBands.length) {
    var pastLbl = (pastLo || pastHi) ? (((pastHi < 999) ? ("Lv." + Math.max(1, pastLo) + " ~ " + pastHi) : ("Lv." + Math.max(1, pastLo) + "+"))) : "";
    body += '<details class="tlstep" style="opacity:.8;margin-bottom:6px">'
      + '<summary><div class="tl-hd"><span class="tl-ic">🗂️</span><span class="tl-l"><span class="tl-l1">'
      + '<b class="tl-t">지난 구간 — ' + pastLbl + '</b>'
      + '<span class="pill lv">' + pastBands.length + "개</span></span>"
      + '<span class="tl-h2">지난 레벨 STEP — 눌러서 다시 보기(체크 집계 제외)</span></span>'
      + '<span class="tl-r"><span class="tl-arr" aria-hidden="true"></span></span></div></summary>'
      + '<div class="tlbody"><div class="tl-rail">' + pastBands.join("") + "</div></div></details>";
  }
  body += main.join("");
  if (over.length) {
    /* v130 — «Lv.261+» 는 목표 레벨+1 이라 260~269 구간과 걸쳤다(경계 중복).
       접혀 있는 첫 레벨 구간(예: 270~274)을 그대로 적어 밴드 경계와 맞춘다 */
    var overLbl = (overLo && overHi && overHi < 999) ? ("Lv." + overLo + " ~ " + overHi + "부터 ")
      : (overLo ? ("Lv." + overLo + "+ ") : "");
    body += '<details class="tlstep" style="opacity:.78">'
      + '<summary><div class="tl-hd"><span class="tl-ic">🚫</span><span class="tl-l"><span class="tl-l1">'
      + '<b class="tl-t">목표 이후 구간 — ' + overLbl + '(지금 목표: ' + (gw ? ("Lv." + goalLv) : esc(goalLabel(G))) + ')</b>'
      + '<span class="pill lv">접힘</span></span>'
      + '<span class="tl-h2">🎯 티어 목표를 높이면 이 구간까지 본문에 나와요 · 눌러서 펼치기</span></span>'
      + '<span class="tl-r"><span class="tl-arr" aria-hidden="true"></span></span></div></summary>'
      + '<div class="tlbody"><div class="tl-rail">' + over.join("") + '</div></div></details>';
  }
  body += '<div style="display:flex;flex-wrap:wrap;gap:6px;justify-content:flex-end;padding:11px 0 4px;'
    + 'border-top:1px solid rgba(255,255,255,.06);margin-top:12px">'
    + linkTag(EV.s5, "겨울 이벤트 · 챌린저스 시즌5", " 공식")
    + linkTag(UPD_EVENT, "1.2.422 이벤트 안내", " 공식")
    + linkTag(UPD_CONTENT, "1.2.422 컨텐츠·개선", " 공식")
    + linkTag(UPD_MECHANIC, "메카닉 리마스터", " 공식")
    + "</div>"
    + '<div class="snote">' + (gw
      ? '🌐 일반 월드 캐릭터 — 챌린저스 전용 패스·티어·서플라이는 적용되지 않아요.'
      : esc(G.pass || "패스 없음(무과금)") + (G.lib ? " · " + G.lib : "")) + "</div>";
  return section(ctx, "🗺️", "육성 루트 (Lv.1 → Lv." + shownTop + (shownPlus ? "+" : "") + ")",
    "🎯 " + (gw ? ("Lv." + shownTop + (shownPlus ? "+" : "")) : esc(goalLabel(G))) + " 기준"
      + (beyondGoal ? " · 지금 Lv." + curLv + " 구간까지 표시" : "") + " · 위에서 아래로 따라가면 돼요", body);
}


/* ══════════════════════════════════════════════════════════════════
   v187 — 🧮 경험치 효율 아코디언 (사냥 탭 맨 위 · 기존 사냥터/로드맵과 분리)
   · 표: Lv.200~300 실측(mapleroad.kr 경험치 효율 계산기 1.2.422 · 2026-12-21 갱신본)
   · 캐릭터의 /api/char 데이터(레벨 · 0차 스킬 · 하이퍼스탯 · 쓸심 · 칭호 · 정령의 펜던트 ·
     솔 야누스 · 유니온 · 아티팩트 · 링크 · 어빌리티 · 반지)에서 실제 적용 중인 추가 경험치를
     읽어 동적으로 계산해요. 미등록/미조회면 기본 Lv.260 · 챌린저스로 계산해요.
   · 1소재(30분) = 현재 레벨 ±1 추천 사냥터(기존 랭킹 그대로) × (도핑 +285% + 캐릭 추가 경험치)
   ══════════════════════════════════════════════════════════════════ */
/* 윈터 파워업(몬스터파크 +25% · 획득 경험치 +10%)은 메이플로드가 자동값에서 빼고 있어요.
   사용자 컨펌 시안·mapleroad 스크린샷 숫자에 맞춰 기본은 제외(false)예요 — true로 켜면 더해요. */
var EE_CFG = { mpWinter: false, huntWinter: false, huntDrink: true };
var EE_MP_KEYS = ["yeoro", "chewchew", "lacheln", "arcana", "morass", "esfera", "sellas", "moonbridge", "maze", "limen",
  "cernium", "arcs", "odium", "dowonkyung", "arteria", "carcion", "tallahart"];
var EE_MP_NAMES = { yeoro: "소멸의 여로", chewchew: "츄츄 아일랜드", lacheln: "레헬른", arcana: "아르카나", morass: "모라스",
  esfera: "에스페라", sellas: "셀라스", moonbridge: "문브릿지", maze: "미궁", limen: "리멘", cernium: "세르니움",
  arcs: "아르크스", odium: "오디움", dowonkyung: "도원경", arteria: "아르테리아", carcion: "카르시온", tallahart: "탈라하트" };
var EE_EPIC = [
  { key: "high", name: "하이마운틴", col: 2, lo: 260 },
  { key: "angler", name: "앵글러컴퍼니", col: 3, lo: 270 },
  { key: "nightmare", name: "악몽선경", col: 4, lo: 280 },
  { key: "aurum", name: "아우룸레기스", col: 5, lo: 290 }
];
/* 솔 야누스 레벨별 경험치 획득량(%) — 1~9: 10+2n · 10~19: 37+2n · 20~29: 67+2n · 30: 100 */
var EE_JANUS_LV = [0, 10, 12, 14, 16, 18, 20, 22, 24, 26, 37, 39, 41, 43, 45, 47, 49, 51, 53, 55, 67, 69, 71, 73, 75, 77, 79, 81, 83, 85, 100];
/* 사냥 1소재(30분) 도핑 기준 5종 — 3배 쿠폰 + 익골 + 추경 50 + VIP 경험 + 소형 경축비 */
var EE_DOPE = [
  { k: "hunt3", l: "3배 쿠폰", v: 200 },
  { k: "gold", l: "익골", v: 10 },
  { k: "exp50", l: "추경 50", v: 50 },
  { k: "vip", l: "VIP 경험", v: 15 },
  { k: "smallpot", l: "소형 경축비", v: 10 }
];
var EE_DOPE_SUM = 285;
/* 레벨(200~300) → [몬파 던전 idx, 몬파 1판 %, 에픽 하이마운틴, 앵글러컴퍼니, 악몽선경, 아우룸레기스,
   VIP 사우나 1h %, 상급 EXP 100개 %, 황금 딸기, 블루 베리, 메카 베리, 크림슨 베리] */
var EE_LV = {
  200:[0,16.3077,0,0,0,0,385.1892,0,385.0808,null,null,null],
  201:[0,14.5604,0,0,0,0,353.2601,0,357.4,null,null,null],
  202:[0,13.0004,0,0,0,0,323.8475,0,331.8819,null,null,null],
  203:[0,11.6075,0,0,0,0,297.549,0,308.4351,null,null,null],
  204:[0,10.3638,0,0,0,0,272.516,0,285.6359,null,null,null],
  205:[0,9.2534,0,0,0,0,249.4647,0,263.9523,null,null,null],
  206:[0,8.262,0,0,0,0,228.2878,0,243.9075,null,null,null],
  207:[0,7.3768,0,0,0,0,209.35,0,225.4713,null,null,null],
  208:[0,6.5864,0,0,0,0,191.4193,0,208.039,null,null,null],
  209:[0,5.8807,0,0,0,0,174.9474,0,186.2966,null,null,null],
  210:[1,17.4976,0,0,0,0,290.8273,0,166.1735,null,null,null],
  211:[1,15.7636,0,0,0,0,267.9967,0,153.9982,null,null,null],
  212:[1,14.2015,0,0,0,0,247.5051,0,142.767,null,null,null],
  213:[1,12.7941,0,0,0,0,227.9173,0,132.2994,null,null,null],
  214:[1,11.5262,0,0,0,0,209.8214,0,120.9941,null,null,null],
  215:[1,9.6052,0,0,0,0,179.0463,0,105.939,null,null,null],
  216:[1,8.8121,0,0,0,0,167.7501,0,99.76,null,null,null],
  217:[1,8.0845,0,0,0,0,157.4946,0,93.6675,null,null,null],
  218:[1,7.417,0,0,0,0,147.46,0,87.8258,null,null,null],
  219:[1,6.8046,0,0,0,0,138.3586,0,82.4095,null,null,null],
  220:[2,14.1981,0,0,0,0,168.8728,0,68.6746,null,null,null],
  221:[2,13.2692,0,0,0,0,161.3164,0,64.1819,null,null,null],
  222:[2,12.4011,0,0,0,0,153.6976,0,59.983,null,null,null],
  223:[2,11.5898,0,0,0,0,146.7357,0,56.0589,null,null,null],
  224:[2,10.8316,0,0,0,0,139.7414,0,52.3915,null,null,null],
  225:[3,13.2059,0,0,0,0,118.8952,0,43.6596,null,null,null],
  226:[3,12.342,0,0,0,0,113.4242,0,40.8034,null,null,null],
  227:[3,11.5346,0,0,0,0,107.9371,0,38.134,null,null,null],
  228:[3,10.78,0,0,0,0,102.93,0,35.6392,null,null,null],
  229:[3,10.0747,0,0,0,0,98.1077,0,33.3077,null,null,null],
  230:[4,10.689,0,0,0,0,86.7561,0,27.7564,null,null,null],
  231:[4,10.3777,0,0,0,0,85.8767,0,26.948,null,null,null],
  232:[4,10.0754,0,0,0,0,84.9809,0,26.1631,null,null,null],
  233:[4,9.782,0,0,0,0,83.9033,0,25.401,null,null,null],
  234:[4,9.497,0,0,0,0,82.9958,0,24.6612,null,null,null],
  235:[5,9.1372,0,0,0,0,70.456,0,20.551,null,null,null],
  236:[5,8.871,0,0,0,0,69.6632,0,19.9524,null,null,null],
  237:[5,8.6126,0,0,0,0,68.7275,0,19.3713,null,null,null],
  238:[5,8.3618,0,0,0,0,67.93,0,18.8071,null,null,null],
  239:[5,8.1182,0,0,0,0,67.1276,0,18.2593,null,null,null],
  240:[6,8.5183,0,0,0,0,56.9255,0,15.2161,null,null,null],
  241:[6,8.2702,0,0,0,0,57.0036,0,14.7729,null,null,null],
  242:[6,8.0293,0,0,0,0,56.2997,0,14.3426,null,null,null],
  243:[6,7.7955,0,0,0,0,55.4848,0,13.9249,null,null,null],
  244:[6,7.5684,0,0,0,0,54.7821,0,13.5193,null,null,null],
  245:[7,8.4814,0,0,0,0,46.4169,0,11.2661,null,null,null],
  246:[7,8.2344,0,0,0,0,45.812,0,10.9379,null,null,null],
  247:[7,7.9945,0,0,0,0,45.2069,0,10.6194,null,null,null],
  248:[7,7.7617,0,0,0,0,44.6038,0,10.3101,null,null,null],
  249:[7,7.5356,0,0,0,0,44.0012,0,10.0098,null,null,null],
  250:[8,7.5351,0,0,0,0,38.7615,0,8.3415,null,null,null],
  251:[8,7.3156,0,0,0,0,38.2267,0,8.0985,null,null,null],
  252:[8,7.1025,0,0,0,0,37.6929,0,7.8626,null,null,null],
  253:[8,6.8956,0,0,0,0,37.1607,0,7.6336,null,null,null],
  254:[8,6.6948,0,0,0,0,36.6318,0,7.4113,null,null,null],
  255:[9,7.1904,0,0,0,0,36.1032,0,7.1954,null,null,null],
  256:[9,6.9809,0,0,0,0,35.5798,0,6.9859,null,null,null],
  257:[9,6.7776,0,0,0,0,35.0572,0,6.7824,null,null,null],
  258:[9,6.5802,0,0,0,0,34.599,0,6.5848,null,null,null],
  259:[9,6.3885,0,0,0,0,34.0829,0,6.393,null,null,null],
  260:[10,2.1638,15.0642,0,0,0,20.0649,2.2416,null,71.0142,null,null],
  261:[10,2.1423,15.1323,0,0,0,20.1521,2.2514,null,71.3228,null,null],
  262:[10,2.1211,15.1976,0,0,0,20.2361,2.2607,null,71.62,null,null],
  263:[10,2.1001,15.2544,0,0,0,20.3184,2.2699,null,71.9113,null,null],
  264:[10,2.0793,15.342,0,0,0,20.4324,2.2827,null,72.3149,null,null],
  265:[11,1.8966,13.2783,0,0,0,17.682,1.9754,null,62.5806,null,null],
  266:[11,1.8778,13.3243,0,0,0,17.7473,1.9827,null,62.8118,null,null],
  267:[11,1.8592,13.3723,0,0,0,17.8105,1.9898,null,63.0355,null,null],
  268:[11,1.8408,13.4429,0,0,0,17.9014,1.9999,null,63.357,null,null],
  269:[11,1.8226,13.4862,0,0,0,17.961,2.0066,null,63.5682,null,null],
  270:[12,0.9759,6.8324,10.2486,0,0,9.0988,1.0165,null,32.2025,null,null],
  271:[12,0.9662,6.8635,10.2953,0,0,9.1417,1.0213,null,32.3547,null,null],
  272:[12,0.9566,6.8843,10.3265,0,0,9.169,1.0243,null,32.4513,null,null],
  273:[12,0.9472,6.904,10.356,0,0,9.1957,1.0273,null,32.5456,null,null],
  274:[12,0.9378,6.9351,10.4026,0,0,9.2361,1.0318,null,32.6886,null,null],
  275:[13,0.6736,3.8586,5.7879,0,0,5.139,0.5741,null,18.1881,null,null],
  276:[13,0.6124,3.5518,5.3277,0,0,4.7307,0.5285,null,16.743,null,null],
  277:[13,0.5567,3.2747,4.912,0,0,4.3612,0.4872,null,15.4353,null,null],
  278:[13,0.5061,3.0139,4.5209,0,0,4.0139,0.4484,null,14.2061,null,null],
  279:[13,0.4601,2.7778,4.1667,0,0,3.6995,0.4133,null,13.0932,null,null],
  280:[14,0.3186,1.5442,2.3164,3.0885,0,2.0567,0.2298,null,7.279,9.7053,15.0971],
  281:[14,0.2896,1.423,2.1346,2.8461,0,1.8952,0.2117,null,6.7075,8.9434,13.9119],
  282:[14,0.2633,1.3091,1.9637,2.6183,0,1.7436,0.1948,null,6.171,8.2281,12.7992],
  283:[14,0.2394,1.206,1.809,2.412,0,1.6063,0.1795,null,5.6852,7.5803,11.7916],
  284:[14,0.2176,1.1093,1.664,2.2187,0,1.4776,0.1651,null,5.2296,6.9727,10.8465],
  285:[15,0.1568,0.6174,0.9261,1.2348,0,0.8223,0.0919,null,2.5889,5.1738,6.0361],
  286:[15,0.1425,0.5678,0.8517,1.1355,0,0.7562,0.0845,null,2.3535,4.7583,5.5513],
  287:[15,0.1296,0.5229,0.7843,1.0458,0,0.6964,0.0778,null,2.1396,4.382,5.1123],
  288:[15,0.1178,0.4815,0.7222,0.9629,0,0.6413,0.0716,null,1.9451,4.035,4.7076],
  289:[15,0.1071,0.4427,0.6641,0.8854,0,0.5896,0.0659,null,1.7682,3.7099,4.3283],
  290:[16,0.0743,0.2463,0.3694,0.4925,0.7388,0.328,0.0366,null,0.8754,2.2359,2.4079],
  291:[16,0.0675,0.2264,0.3396,0.4528,0.6792,0.3015,0.0333,null,0.7958,2.0554,2.2135],
  292:[16,0.0614,0.2084,0.3126,0.4168,0.6252,0.2776,0.0303,null,0.7234,1.892,2.0375],
  293:[16,0.0558,0.1918,0.2877,0.3836,0.5755,0.2555,0.0275,null,0.6577,1.7414,1.8754],
  294:[16,0.0507,0.1763,0.2644,0.3526,0.5289,0.2348,0.025,null,0.5979,1.6005,1.7236],
  295:[16,0.0251,0.098,0.1471,0.1961,0.2941,0.1306,0.0124,null,0.296,0.89,0.9585],
  296:[16,0.0228,0.0902,0.1353,0.1804,0.2706,0.1202,0.0113,null,0.2691,0.819,0.882],
  297:[16,0.0208,0.083,0.1245,0.166,0.249,0.1106,0.0102,null,0.2446,0.7535,0.8115],
  298:[16,0.0189,0.0763,0.1144,0.1525,0.2288,0.1016,0.0093,null,0.2224,0.6923,0.7456],
  299:[16,0.0172,0.0702,0.1052,0.1403,0.2105,0.0934,0.0085,null,0.2022,0.6369,0.6859],
  300:[16,0.0137,0.1136,0.1704,0.2271,0.3407,0.1513,0.0169,null,0.1617,1.0311,1.1104],
};
var eeState = { mp: "base", ed: "x1" };
var eeOpen = false;

function eeIcon() {
  var I = null;
  try { I = (root.C5_ICONS && root.C5_ICONS.expeff) || null; } catch (e) { I = null; }
  if (!I) return "";
  var cur = I;
  for (var i = 0; i < arguments.length; i++) { cur = cur ? cur[arguments[i]] : null; if (!cur) return ""; }
  return (typeof cur === "string") ? cur : "";
}
function eeBuffIcon(key) {
  var src = eeIcon("buff", key);
  if (src) return src;
  var B = null; try { B = (root.C5_ICONS && root.C5_ICONS.buffs) || null; } catch (e) { B = null; }
  var map = { union: "유니온챔피언", artifact: "아티팩트", ability: "어빌리티", title: "칭호" };
  var k = map[key] || key;
  return (B && B[k] && B[k].icon) || "";
}
function eeNum(x, dp) {
  var n = Number(x);
  if (!isFinite(n)) return "0";
  var p = Math.pow(10, dp || 0);
  var s = (Math.round(n * p) / p).toFixed(dp || 0);
  if (s.indexOf(".") >= 0) s = s.replace(/0+$/, "").replace(/\.$/, "");
  return s;
}
function eeFix(x, dp) {
  var n = Number(x);
  if (!isFinite(n)) n = 0;
  var p = Math.pow(10, dp || 0);
  /* 4.7307/2 = 2.36535 같은 반올림 경계 — 부동소수 오차로 2.3653 이 되지 않게 */
  var r = Math.round(n * p + (n >= 0 ? 1e-7 : -1e-7)) / p;
  return r.toFixed(dp || 0);
}
function eeLvRow(lv) {
  var n = Math.round(Number(lv) || 0);
  if (n < 200) n = 200;
  if (n > 300) n = 300;
  return EE_LV[n] || null;
}
function eeCharInfo(ctx) {
  var d = null; try { d = dataOf(ctx) || null; } catch (e) { d = null; }
  var hasData = !!(d && Number(d.level) > 0);
  var lv = 260;
  if (hasData) { try { lv = Number(levelOf(ctx)) || Number(d.level) || 260; } catch (e2) { lv = Number(d.level) || 260; } }
  var gw = false; try { gw = hasData ? isGeneralWorld(ctx) : false; } catch (e3) { gw = false; }
  lv = Math.max(1, Math.min(350, Math.round(lv)));
  return { ctx: ctx, d: d || {}, hasData: hasData, lv: lv, gw: gw };
}
function eeSkill0(d) {
  var out = [];
  if (d && d.skill0 && d.skill0.length) {
    for (var i = 0; i < d.skill0.length; i++) out.push(d.skill0[i] || {});
    return out;
  }
  try {
    var dr = d && d.drink;
    if (dr && dr.lines && dr.lines.length) {
      for (var j = 0; j < dr.lines.length; j++) out.push(dr.lines[j] || {});
    }
  } catch (e) {}
  return out;
}
/* 현재 캐릭터에게 실제 적용 중인 추가 경험치(사냥 기준) — 칩으로 그대로 보여줘요 */
function eeBuffs(ctx, info) {
  var d = info.d || {}, lv = info.lv, gw = info.gw;
  var out = [], total = 0;
  function push(key, label, val, ik, title, em) {
    val = Number(val) || 0;
    if (!(val > 0)) return;
    out.push({ key: key, label: label, val: Math.round(val * 100) / 100, ik: ik || "", title: title || label, em: em || "" });
    total += val;
  }
  var s0 = eeSkill0(d);

  /* 1) 챌린저스 비기너 1.5배 — 챌린저스 월드 전용 상시 버프 */
  if (!gw) push("chall", "챌섭 1.5배", 50, "world", "챌린저스 월드 전용 버프(챌린저스 비기너) · 경험치 획득량 1.5배");
  /* 2) EXP 패스 — 앱에 저장된 패스 설정(per expPass) 기준 */
  try {
    var pr = (ctx && typeof ctx.prefs === "function") ? ctx.prefs() : null;
    if (!gw && pr && pr.expPass) push("expPass", "EXP 패스", 20, "pass", "챌린저스 EXP 패스 · 추가 경험치 +20% (앱 패스 설정 기준)");
  } catch (eP) {}
  /* 3) 하이퍼스탯 획득 경험치 — 현재 적용 프리셋(use_preset_no) */
  try {
    var hs = d.hyper_stat || {};
    var hno = String(hs.use_preset_no || "1");
    var hrows = hs["hyper_stat_preset_" + hno] || hs["hyper_stat_preset_" + (Number(hno) || 1)] || [];
    for (var i = 0; i < hrows.length; i++) {
      var r = hrows[i] || {};
      if (String(r.stat_type || "").indexOf("경험치") < 0) continue;
      var hm = String(r.stat_increase || "").match(/([\d.]+)\s*%/);
      var hv = hm ? parseFloat(hm[1]) : 0;
      var hl = Number(r.stat_level) || 0;
      if (hv > 0) push("hyper", "하이퍼스탯" + (hl ? " " + hl + "Lv" : ""), hv, "hyper", "하이퍼스탯 프리셋 " + hno + " · 획득 경험치 +" + hv + "%");
      break;
    }
  } catch (e1) {}
  /* 4) 쓸만한 홀리 심볼 — 5차 스킬/코어 레벨: 20 + floor(레벨/2)% (30렙 35%) */
  try {
    var holly = 0, s5 = d.skills5 || [], k;
    for (k = 0; k < s5.length; k++) if (String((s5[k] || {}).name || "").trim() === "쓸만한 홀리 심볼") holly = Math.max(holly, Number(s5[k].level) || 0);
    var vmc = (d.vmatrix || {}).character_v_core_equipment || [];
    for (k = 0; k < vmc.length; k++) if (String((vmc[k] || {}).v_core_name || "").trim() === "쓸만한 홀리 심볼") holly = Math.max(holly, Number(vmc[k].v_core_level) || 0);
    if (holly > 0) {
      var hp = 20 + Math.floor(Math.min(30, holly) / 2);
      push("holly", "쓸만한 홀리 심볼 " + holly + "Lv", hp, "holly", "쓸만한 홀리 심볼 Lv." + holly + " · 경험치 획득량 +" + hp + "%");
    }
  } catch (e2) {}
  var eq = (d.equipped_items && d.equipped_items.length) ? d.equipped_items : ((d.items && d.items.length) ? d.items : []);
  /* 5) 칭호의 추가 경험치 — 착용 칭호 설명(desc)에서 읽어요 */
  try {
    var tit = null, ti;
    for (ti = 0; ti < eq.length; ti++) if (String((eq[ti] || {}).slot || "") === "칭호") { tit = eq[ti]; break; }
    if (tit) {
      var dm = String(tit.desc || "").match(/(?:추가\s*경험치|경험치\s*획득량)\s*\+?\s*([\d.]+)\s*%/);
      if (!dm) dm = String(tit.desc || "").match(/획득\s*경험치\s*\+?\s*([\d.]+)\s*%/);
      if (dm) push("title", "칭호 " + String(tit.name || ""), parseFloat(dm[1]), "title", "착용 칭호 「" + String(tit.name || "") + "」 · 추가 경험치 +" + parseFloat(dm[1]) + "%");
    }
  } catch (e3) {}
  /* 6) 정령의 펜던트 — 착용 시 추가 경험치 +30% */
  try {
    var pd = false, pi;
    for (pi = 0; pi < eq.length; pi++) if (String((eq[pi] || {}).name || "") === "정령의 펜던트") { pd = true; break; }
    if (pd) push("pendant", "정령의 펜던트", 30, "pendant", "정령의 펜던트 착용 · 추가 경험치 +30%");
  } catch (e4) {}
  /* 7) 솔 야누스 — 6차 공용 코어(hexa·skills6) 레벨별 경험치 획득량 */
  try {
    var jl = 0, k2;
    var hx = (d.hexa && d.hexa.list) || [];
    for (k2 = 0; k2 < hx.length; k2++) if (String((hx[k2] || {}).name || "").trim() === "솔 야누스") jl = Math.max(jl, Number(hx[k2].level) || 0);
    var s6 = d.skills6 || [];
    for (k2 = 0; k2 < s6.length; k2++) if (String((s6[k2] || {}).name || "").trim() === "솔 야누스") jl = Math.max(jl, Number(s6[k2].level) || 0);
    if (jl > 0) {
      var jp = EE_JANUS_LV[Math.min(30, jl)] || 0;
      push("janus", "솔 야누스", jp, "janus", "솔 야누스 Lv." + jl + " · 경험치 획득량 +" + jp + "%");
    }
  } catch (e5) {}
  /* 8) 유니온 공격대원 · 점령 · 아티팩트 (일반 월드 — 챌섭 데이터는 비어 있어요) */
  try {
    var ur = d.union_raider || {}, u1 = 0, ut1 = [], k3, s;
    var rs = ur.union_raider_stat || [];
    for (k3 = 0; k3 < rs.length; k3++) {
      s = String(rs[k3] || "");
      if (s.indexOf("경험치") < 0) continue;
      var um = s.match(/([\d.]+)\s*%/);
      if (um) { u1 += parseFloat(um[1]); ut1.push(s); }
    }
    if (u1 > 0) push("union", "유니온 공격대원", u1, "union", ut1.join(" · "));
    var u2 = 0, ut2 = [], k4;
    var occ = (ur.union_state_stat && ur.union_state_stat.length) ? ur.union_state_stat : (ur.union_occupied_stat || []);
    for (k4 = 0; k4 < occ.length; k4++) {
      s = String(occ[k4] || "");
      if (!/획득\s*경험치|경험치\s*획득량/.test(s)) continue;
      var um2 = s.match(/([\d.]+)\s*%/);
      if (um2) { u2 += parseFloat(um2[1]); ut2.push(s); }
    }
    if (u2 > 0) push("unionOcc", "유니온 점령", u2, "union", ut2.join(" · "));
  } catch (e6) {}
  try {
    var ua = d.union_artifact || {}, aeff = ua.union_artifact_effect || [], av = 0, at = [], k5;
    for (k5 = 0; k5 < aeff.length; k5++) {
      var an = String((aeff[k5] || {}).name || "");
      if (an.indexOf("경험치") < 0) continue;
      var am = an.match(/([\d.]+)\s*%/);
      if (am) { av += parseFloat(am[1]); at.push(an); }
    }
    if (av > 0) push("artifact", "유니온 아티팩트", av, "artifact", at.join(" · "));
  } catch (e7) {}
  /* 9) 링크 스킬 — 엘프의 축복(메르세데스) 등 경험치 획득량 링크만 */
  try {
    var lks = d.links || [], k6;
    for (k6 = 0; k6 < lks.length; k6++) {
      var lk = lks[k6] || {}, lnm = String(lk.name || ""), le = String(lk.effect || "");
      if (lnm.indexOf("엘프의 축복") < 0 && lnm.indexOf("제로") < 0) continue;
      var lm = le.match(/경험치\s*획득량\s*([\d.]+)\s*%/) || le.match(/(?:추가\s*)?경험치\s*\+?\s*([\d.]+)\s*%/);
      if (lm) push("link", lnm, parseFloat(lm[1]), "", le.slice(0, 80), "🔗");
    }
  } catch (e8) {}
  /* 10) 어빌리티 — 획득 경험치 옵션 */
  try {
    var abl = (d.ability && d.ability.lines) || [], abv = 0, abt = [], k7;
    for (k7 = 0; k7 < abl.length; k7++) {
      var al = String(abl[k7] || "");
      if (!/획득\s*경험치|경험치\s*획득량/.test(al)) continue;
      var abm = al.match(/([\d.]+)\s*%/);
      if (abm) { abv += parseFloat(abm[1]); abt.push(al); }
    }
    if (abv > 0) push("ability", "어빌리티", abv, "ability", abt.join(" · "));
  } catch (e9) {}
  /* 11) 이벤트 링 — 경험치 부스트 링(+15%) · 혈맹의 반지(+10%) 착용 시 */
  try {
    var k8, nm2;
    for (k8 = 0; k8 < eq.length; k8++) {
      nm2 = String((eq[k8] || {}).name || "");
      if (nm2.indexOf("경험치 부스트 링") >= 0) push("boostring", "경험치 부스트 링", 15, "boostring", "경험치 부스트 링 착용 · 경험치 획득량 +15%");
      if (nm2.indexOf("혈맹의 반지") >= 0) push("oathring", "혈맹의 반지", 10, "oathring", "혈맹의 반지 착용 · 경험치 획득량 +10%");
    }
  } catch (e10) {}
  /* 12) 아르크스 특제 드링크의 '획득 경험치'(선인장 드링크) — 대추야자(몬스터파크)와 별개 */
  if (EE_CFG.huntDrink) {
    try {
      var k9;
      for (k9 = 0; k9 < s0.length; k9++) {
        var sk = s0[k9] || {};
        if (String(sk.name || "").indexOf("드링크") < 0) continue;
        var ef = String(sk.effect || "");
        var dkm = ef.match(/경험치\s*획득량\s*([\d.]+)\s*%/) || ef.match(/획득\s*경험치\s*([\d.]+)\s*%/);
        if (dkm) push("drink", "아르크스 특제 드링크", parseFloat(dkm[1]), "", "선인장 드링크 · 획득 경험치 +" + parseFloat(dkm[1]) + "%", "🥤");
      }
    } catch (e11) {}
  }
  /* 13) 윈터 파워업의 '획득 경험치 +10%' — EE_CFG.huntWinter 로 켜요 */
  if (EE_CFG.huntWinter) {
    try {
      for (var k10 = 0; k10 < s0.length; k10++) {
        var wk = s0[k10] || {};
        if (String(wk.name || "").indexOf("윈터 파워업") < 0) continue;
        var wm = String(wk.effect || "").match(/획득\s*경험치\s*([\d.]+)\s*%/);
        if (wm) push("winter", "윈터 파워업", parseFloat(wm[1]), "", "윈터 파워업 · 획득 경험치 +" + parseFloat(wm[1]) + "%", "❄️");
      }
    } catch (e12) {}
  }
  return { list: out, total: total, sum: Math.round(total * 100) / 100 };
}
/* 몬스터파크 · 에픽던전 이벤트 보너스 — 0차 스킬 효과 문장에서 그대로 읽어요 */
function eeEventBonus(info) {
  var d = info.d || {};
  var s0 = eeSkill0(d), items = [], total = 0, epicFlag = 0;
  for (var i = 0; i < s0.length; i++) {
    var sk = s0[i] || {};
    var nm = String(sk.name || "").trim();
    var ef = String(sk.effect || "");
    var re = /몬스터파크[^\r\n]{0,24}?경험치\s*([\d.]+)\s*%/g, m;
    while ((m = re.exec(ef))) {
      var val = parseFloat(m[1]) || 0;
      if (!(val > 0)) continue;
      if (nm.indexOf("윈터 파워업") >= 0 && !EE_CFG.mpWinter) continue;
      var dup = false;
      for (var j = 0; j < items.length; j++) if (items[j].name === nm) { dup = true; break; }
      if (dup) continue;
      items.push({ name: nm, val: val });
      total += val;
    }
    var ere = /에픽\s*던전[^\r\n]{0,30}?경험치[^\r\n]{0,10}?\+?\s*([\d.]+)\s*%/g, em;
    while ((em = ere.exec(ef))) epicFlag += parseFloat(em[1]) || 0;
  }
  return { total: total, items: items, epicFlag: epicFlag };
}
/* 사냥 1소재(30분) — 기존 추천 사냥터 랭킹(granRecListHtml)과 같은 1순위 맵을 써요 */
function eeHunt(info, extraPct) {
  var lv = info.lv, ctx = info.ctx;
  if (lv < 260) return null;
  var force = null; try { force = granAuthForce(ctx); } catch (eF) { force = null; }
  var all = [], name = "", m = null, i;
  try { all = granLevelList(lv); } catch (eL) { all = []; }
  var list = [];
  for (i = 0; i < all.length; i++) { try { if (janusRec(all[i].name)) list.push(all[i]); } catch (eJ) {} }
  if (list.length) {
    var rankOf = function (x) {
      var mm = x.m, rc = janusRec(x.name);
      return [ (force === null || mm.force <= force) ? 1 : 0, rc ? 1 : 0, mm.spawn, (rc && !rc.f) ? 1 : 0, mm.exp, mm.lv ];
    };
    var better = function (a, b) {
      var A = rankOf(a), B = rankOf(b);
      for (var k = 0; k < A.length; k++) { if (A[k] !== B[k]) return A[k] > B[k]; }
      return a.name < b.name;
    };
    var mainShot = list[0];
    for (i = 1; i < list.length; i++) if (better(list[i], mainShot)) mainShot = list[i];
    name = mainShot.name; m = mainShot.m;
  } else {
    /* 배치도 데이터가 없는 환경(테스트 등) — 구간 기본 대표 사냥터로 폴백 */
    var g = null;
    try { g = granPickMain(ctx, stageOf(lv)); } catch (eG) { g = null; }
    if (!g) return null;
    name = g.main; m = { lv: g.mobLv, exp: g.mobExp, spawn: g.spawn };
  }
  if (!m || !m.exp || !m.spawn) return null;
  var need = (root.DK && root.DK.expNeed) ? root.DK.expNeed(lv) : 0;
  if (!need) return null;
  var kills = m.spawn * 240;
  var perKill = m.exp * granDiffMul(lv, m.lv);
  var basePct = perKill * kills / need * 100;
  var mult = (100 + EE_DOPE_SUM + extraPct) / 100;
  return { name: name, mobLv: m.lv, spawn: m.spawn, basePct: basePct, mult: mult, pct: basePct * mult, extra: extraPct };
}
function eeCalc(ctx) {
  var info = eeCharInfo(ctx);
  info.ctx = ctx;
  var row = eeLvRow(info.lv);
  var buffs = eeBuffs(ctx, info);
  var mpb = eeEventBonus(info);
  var hunt = eeHunt(info, buffs.total);
  return { info: info, lv: info.lv, gw: info.gw, hasData: info.hasData, row: row, buffs: buffs, mpb: mpb, hunt: hunt };
}
function eeSegHtml(g, items, cur) {
  var h = '<div class="ee-seg" data-ee-g="' + g + '" role="tablist">';
  for (var i = 0; i < items.length; i++) {
    var on = (items[i][0] === cur);
    h += '<button type="button"' + (on ? ' class="on"' : '') + ' data-ee-v="' + items[i][0] + '" role="tab" aria-selected="' + (on ? "true" : "false") + '">' + items[i][1] + '</button>';
  }
  return h + '</div>';
}
function eeRowHtml(icSrc, name, rightHtml, wide, dim) {
  return '<div class="ee-row"><span class="ee-roic' + (wide ? ' wide' : '') + '">'
    + (icSrc ? '<img src="' + icSrc + '" alt="">' : '') + '</span>'
    + '<span class="ee-ronm' + (dim ? ' dim' : '') + '">' + name + '</span>'
    + '<span class="ee-ror">' + rightHtml + '</span></div>';
}
function eeAccordionHtml(ctx) {
  var C = eeCalc(ctx), info = C.info, lv = C.lv, gw = C.gw, row = C.row;
  if (!row) return "";
  var d = info.d || {};
  var buffs = C.buffs, mpb = C.mpb, hunt = C.hunt;
  var extra = buffs.total;
  var nm = ""; try { if (info.hasData && d.name && String(d.name) !== "수동 입력") nm = String(d.name); } catch (e0) {}
  var who = nm || "";
  var whoLbl = who ? who + "(Lv." + lv + ")" : ("Lv." + lv + " 기준");
  var lvTxt = "Lv." + lv;
  var tLv = Math.max(200, Math.min(300, lv));
  var h = "";

  /* 헤더(접힘) — Lv.276 뢰잔 · 사냥 1소재 1.69% */
  h += '<details class="eeacc" data-eeacc="1"' + (eeOpen ? ' open' : '') + '><summary aria-label="경험치 효율 펼치기·접기">'
    + '<span class="ee-accic"><img src="' + eeIcon("exp") + '" alt=""></span>'
    + '<span class="ee-acctt"><span class="ee-acct">경험치 효율</span>'
    + '<span class="ee-accs">' + lvTxt + (who ? ' ' + esc(who) : '') + ' · 사냥 1소재 <b>' + (hunt ? eeFix(hunt.pct, 2) + '%' : '—') + '</b>'
    + '<span class="ee-accs2">몬스터파크 · 에픽던전 · 사우나 · 농장 · 상급 EXP</span></span></span>'
    + '<span class="ee-arr" aria-hidden="true"></span></summary><div class="ee-body">';

  /* 1) 사냥 1소재 (30분) — 심플 한 줄 */
  var s1R = hunt ? '<span class="ee-vl">' + eeFix(hunt.pct, 2) + '%</span>' : '<span class="ee-na">Lv.260+</span>';
  h += '<section class="ee-sec">'
    + '<div class="ee-rows">' + eeRowHtml(eeIcon("exp"), "사냥 1소재 (30분)", s1R, false, false) + '</div>'
    + (hunt
      ? '<div class="ee-note">기본 <b>' + eeNum(hunt.basePct, 3) + '%</b> × <b>' + eeFix(hunt.mult, 2) + '배</b> (도핑 +285% + ' + (who ? esc(who) : lvTxt + ' 기준') + ' +' + eeNum(extra, 2) + '%) = <b>' + eeFix(hunt.pct, 2) + '%</b></div>'
      : '<div class="ee-note">사냥 1소재는 <b>Lv.260 이상</b> 추천 사냥터 기준으로 계산돼요</div>')
    + '</section>';

  /* 2) 몬스터파크 — 기본 | 일요일 | 스페셜 */
  var mpKey = EE_MP_KEYS[row[0]] || "dowonkyung";
  var mpName = EE_MP_NAMES[mpKey] || mpKey;
  var mpBase = Number(row[1]) || 0;
  var mpFlag = mpb.total;
  var mpNames = mpb.items.length ? mpb.items.map(function (x) { return esc(x.name) + " +" + eeNum(x.val, 2) + "%"; }).join(" · ") : "";
  function mpPane(v, bonus) {
    var mult = (100 + mpFlag + bonus) / 100;
    var p2 = mpBase * mult * 2, p7 = mpBase * mult * 7;
    var right = '<span class="ee-vl"><span class="ee-tri">▲</span>' + eeFix(p2, 4) + '%<span class="ee-cnt">/2회</span></span>'
      + '<span class="ee-vl"><span class="ee-tri">▲</span>' + eeFix(p7, 4) + '%<span class="ee-cnt">/7회</span></span>';
    var note;
    if (v === "base") note = '기본 <b>100%</b>' + (mpFlag > 0 ? ' + 적용 보너스 <span class="ee-ev">+' + eeNum(mpFlag, 2) + '%</span> — ' + mpNames : ' · 적용 중인 몬스터파크 경험치 보너스가 없어요');
    else if (v === "sun") note = '일요일 <span class="ee-g">150%</span>(+50%)' + (mpFlag > 0 ? ' + 적용 보너스 <span class="ee-ev">+' + eeNum(mpFlag, 2) + '%</span> — ' + mpNames : '');
    else note = '스페셜 썬데이 <span class="ee-g">400%</span>(일요일 +50%에 +250% 더)' + (mpFlag > 0 ? ' + 적용 보너스 <span class="ee-ev">+' + eeNum(mpFlag, 2) + '%</span> — ' + mpNames : '');
    return '<div class="ee-pane' + (eeState.mp === v ? ' on' : '') + '" data-ee-g="mp" data-ee-v="' + v + '">'
      + '<div class="ee-rows">' + eeRowHtml(eeIcon("mp", mpKey), esc(mpName), right, false, false) + '</div>'
      + '<div class="ee-note">' + note + '</div></div>';
  }
  h += '<section class="ee-sec"><div class="ee-sech"><span class="ee-secic"><img src="' + eeIcon("sec", "mp") + '" alt=""></span>'
    + '<span class="ee-sect">몬스터파크</span><span class="ee-secr">일일 · ' + esc(mpName) + '</span></div>'
    + eeSegHtml("mp", [["base", "기본"], ["sun", "일요일"], ["spc", "스페셜"]], eeState.mp)
    + mpPane("base", 0) + mpPane("sun", 50) + mpPane("spc", 300) + '</section>';

  /* 3) 에픽던전 — 기본 | 4배 | 8배 */
  var epicFlag = mpb.epicFlag || 0;
  function epicPane(v, m) {
    var rowsH = '';
    for (var i = 0; i < EE_EPIC.length; i++) {
      var E = EE_EPIC[i], val = Number(row[E.col]) || 0;
      var ic = eeIcon("epic", E.key);
      if (val > 0) {
        var pv = val * (m + epicFlag / 100);
        rowsH += eeRowHtml(ic, esc(E.name), '<span class="ee-vl plain">' + eeFix(pv, 4) + '%</span>', false, false);
      } else {
        rowsH += eeRowHtml(ic, esc(E.name), '<span class="ee-na dim">획득 불가</span>', false, true);
      }
    }
    return '<div class="ee-pane' + (eeState.ed === v ? ' on' : '') + '" data-ee-g="ed" data-ee-v="' + v + '"><div class="ee-rows">' + rowsH + '</div></div>';
  }
  var lockedNames = [];
  for (var e2 = 0; e2 < EE_EPIC.length; e2++) if (!(Number(row[EE_EPIC[e2].col]) > 0)) lockedNames.push(EE_EPIC[e2].name);
  h += '<section class="ee-sec"><div class="ee-sech"><span class="ee-secic"><img src="' + eeIcon("sec", "epic") + '" alt=""></span>'
    + '<span class="ee-sect">에픽던전</span><span class="ee-secr">주간 컨텐츠</span></div>'
    + eeSegHtml("ed", [["x1", "기본"], ["x4", "4배"], ["x8", "8배"]], eeState.ed)
    + epicPane("x1", 1) + epicPane("x4", 5) + epicPane("x8", 9)
    + '<div class="ee-note">기본 <b>1배</b> → 4배 <b>총 5배</b> → 8배 <b>총 9배</b> · 주간 1회 보상이에요'
    + (lv < 260 ? ' · 에픽던전은 <b>Lv.260</b>부터 입장할 수 있어요' : (lockedNames.length ? ' · ' + lockedNames.join("·") + '는 아직 레벨이 부족해 획득 불가예요' : ''))
    + (epicFlag ? ' · 이벤트 보너스 <span class="ee-ev">+' + eeNum(epicFlag, 2) + '%</span>' : '') + '</div></section>';

  /* 4) VIP 사우나 */
  var sauna = Number(row[6]) || 0;
  h += '<section class="ee-sec"><div class="ee-sech"><span class="ee-secic"><img src="' + eeIcon("sec", "sauna") + '" alt=""></span>'
    + '<span class="ee-sect">VIP 사우나</span><span class="ee-secr">잠수맵 · 1장 = 30분</span></div>'
    + '<div class="ee-rows">' + eeRowHtml(eeIcon("sec", "sauna"), "1시간당 경험치",
        '<span class="ee-vl plain">' + eeFix(sauna, 4) + '%</span><span class="ee-sub2">30분(1장) <b>' + eeFix(sauna / 2, 4) + '%</b></span>') + '</div>'
    + '<div class="ee-note">Lv.' + tLv + ' 고정 효율이에요 · 30분권 1장을 쓰면 <b>' + eeFix(sauna / 2, 4) + '%</b>가 올라요</div></section>';

  /* 5) 농장형 컨텐츠 */
  var gb = row[8], bb = row[9], mb = row[10], cb = row[11];
  function berryRow(ic, label, v, nulTxt) {
    if (v === null || v === undefined) return eeRowHtml(eeIcon("berry", ic), label, '<span class="ee-na">' + nulTxt + '</span>', false, true);
    return eeRowHtml(eeIcon("berry", ic), label, '<span class="ee-vl plain">' + eeNum(v, 4) + '%</span>', false, false);
  }
  var farmNote;
  if (lv < 260) farmNote = '황금 딸기 농장은 <b>260레벨 미만</b>에서 쓸 수 있고, 블루·메카·크림슨 베리 농장은 <b>260레벨부터</b>예요 · 추가 경험치·멀티킬 효과는 적용되지 않아요';
  else if (lv < 280) farmNote = '블루 베리는 <b>260~350 미만</b>에서 쓸 수 있고, 추가 경험치·멀티킬 효과는 적용되지 않아요 · 메카·크림슨 베리는 <b>280레벨부터</b>예요';
  else farmNote = '블루·메카·크림슨 베리를 쓸 수 있어요 · 추가 경험치·멀티킬 효과는 적용되지 않아요 · 황금 딸기 농장은 260레벨부터 최대 레벨을 넘어 사용할 수 없어요';
  h += '<section class="ee-sec"><div class="ee-sech"><span class="ee-secic"><img src="' + eeIcon("sec", "farm") + '" alt=""></span>'
    + '<span class="ee-sect">농장형 컨텐츠</span><span class="ee-secr">1회 기준</span></div>'
    + '<div class="ee-rows">'
    + berryRow("golden", "황금 딸기 농장 1회", gb, "최대 레벨 초과")
    + berryRow("blue", "블루 베리 농장 1회", bb, "사용불가")
    + berryRow("mech", "메카 베리 농장 1회", mb, "사용불가")
    + berryRow("crimson", "크림슨 베리 농장 1회", cb, "사용불가")
    + '</div><div class="ee-note">' + farmNote + '</div></section>';

  /* 6) 상급 EXP 교환권 */
  var up100 = Number(row[7]) || 0;
  var upBody;
  if (up100 > 0) {
    upBody = '<div class="ee-row"><span class="ee-roic wide"><img src="' + eeIcon("sec", "coupon") + '" alt=""></span>'
      + '<span class="ee-ronm" style="flex:1;min-width:0">'
      + '<span class="ee-duo"><span>100개당 경험치</span><span class="ee-vl plain">' + eeNum(up100, 4) + '%</span></span>'
      + '<span class="ee-duo" style="margin-top:3px"><span>1,000개당 경험치</span><span class="ee-vl plain">' + eeNum(up100 * 10, 4) + '%</span></span>'
      + '</span></div>';
  } else {
    upBody = eeRowHtml(eeIcon("sec", "coupon"), "상급 EXP 교환권", '<span class="ee-na">사용불가</span>', true, true);
  }
  h += '<section class="ee-sec"><div class="ee-sech"><span class="ee-secic"><img src="' + eeIcon("sec", "coupon") + '" alt=""></span>'
    + '<span class="ee-sect">상급 EXP 교환권</span><span class="ee-secr">260레벨 이상</span></div>'
    + '<div class="ee-rows">' + upBody + '</div>'
    + '<div class="ee-note">' + (up100 > 0 ? '260레벨부터 사용할 수 있어요' : '상급 EXP 교환권은 <b>260레벨부터</b> 사용할 수 있어요') + '</div></section>';

  /* 하단 안내 — 도핑 기준(+285%) + 현재 캐릭터 추가 경험치 */
  var chips = "";
  for (var di = 0; di < EE_DOPE.length; di++) {
    var dp = EE_DOPE[di];
    chips += '<span class="ee-chip"><span class="ci"><img src="' + eeIcon("buff", dp.k) + '" alt=""></span>' + dp.l + ' <b>+' + dp.v + '%</b></span>';
  }
  var bchips = "";
  for (var bi = 0; bi < buffs.list.length; bi++) {
    var bf = buffs.list[bi];
    var bic = eeBuffIcon(bf.ik);
    var bInner = bic ? '<img src="' + bic + '" alt="">' : (bf.em || "");
    bchips += '<span class="ee-chip" title="' + esc(bf.title) + '"><span class="ci">' + bInner + '</span>' + esc(bf.label) + ' <b>+' + eeNum(bf.val, 2) + '%</b></span>';
  }
  if (!bchips) bchips = '<span class="ee-chip"><span class="ci">📄</span>적용 중인 추가 경험치 버프가 없어요</span>';
  var totalPct = EE_DOPE_SUM + extra;
  var totalMult = (100 + totalPct) / 100;
  var mute = gw
    ? "일반 월드 — 유니온 · 아티팩트 · 링크 스킬까지 반영했어요 · 룬 경험은 따로예요"
    : "유니온·아티팩트는 챌섭 미연동이에요 · 어빌리티·링크는 경험치 옵션이 있을 때만 더해요 · 룬 경험은 따로예요";
  if (!info.hasData) mute += " · 캐릭터를 등록하면 실제 레벨·버프로 계산돼요";
  else if (!d.skill0 || !d.hyper_stat) mute += " · 저장된 캐릭터 데이터에 일부 정보가 없어 빠진 버프가 있을 수 있어요 — 새로고침하면 다시 계산돼요";
  h += '<section class="ee-sec"><div class="ee-foot">'
    + '<div class="ee-fh"><span class="bull">📌</span><b>사냥 1소재 도핑 기준</b><span class="sum">+285%</span></div>'
    + '<div class="ee-chips">' + chips + '</div>'
    + '<div class="ee-fdiv"></div>'
    + '<div class="ee-fh"><span class="bull">🍁</span><b>' + (who ? esc(who) + "(Lv." + lv + ")" : "Lv." + lv + " 기준") + ' 추가 경험치</b><span class="sum">+' + eeNum(extra, 2) + '%</span></div>'
    + '<div class="ee-chips">' + bchips + '</div>'
    + '<div class="ee-ftotal"><span>도핑 <b>+285%</b> + ' + (who ? esc(who) : lvTxt + " 기준") + ' <b>+' + eeNum(extra, 2) + '%</b> = <b>+' + eeNum(totalPct, 2) + '%</b> (' + eeFix(totalMult, 2) + '배)</span>'
    + '<span class="rt">1소재 ' + (hunt ? eeFix(hunt.pct, 2) + '%' : '—') + '</span></div>'
    + '<div class="ee-fmuted">' + mute + '</div>'
    + '</div></section>';

  h += '</div></details>';
  return h;
}
function expEffBlock(ctx) { try { return eeAccordionHtml(ctx); } catch (e) { return ""; } }
try {
  root.C5_EXP_EFF = { calc: eeCalc, buffs: eeBuffs, mp: eeEventBonus, hunt: eeHunt, table: eeLvRow,
    html: eeAccordionHtml, cfg: EE_CFG, state: eeState };
} catch (eExp) {}
(function eeBindOnce() {
  try {
    if (!root.document || !root.document.addEventListener) return;
    root.document.addEventListener("click", function (ev) {
      var t = ev && ev.target;
      var b = t && t.closest ? t.closest("button[data-ee-v]") : null;
      if (!b) return;
      var seg = b.parentNode;
      var g = (seg && seg.getAttribute) ? seg.getAttribute("data-ee-g") : "";
      var v = b.getAttribute("data-ee-v");
      if (!g || !v) return;
      if (g === "mp") eeState.mp = v; else if (g === "ed") eeState.ed = v;
      var btns = seg.querySelectorAll ? seg.querySelectorAll("button") : [];
      for (var i = 0; i < btns.length; i++) {
        var on = (btns[i] === b);
        if (btns[i].classList) btns[i].classList.toggle("on", on);
        if (btns[i].setAttribute) btns[i].setAttribute("aria-selected", on ? "true" : "false");
      }
      var acc = b.closest ? b.closest(".eeacc") : null;
      var doc = acc || root.document;
      var panes = doc.querySelectorAll ? doc.querySelectorAll('.ee-pane[data-ee-g="' + g + '"]') : [];
      for (var j = 0; j < panes.length; j++) {
        if (panes[j].classList) panes[j].classList.toggle("on", panes[j].getAttribute("data-ee-v") === v);
      }
    });
    root.document.addEventListener("toggle", function (ev) {
      var t = ev && ev.target;
      if (t && t.getAttribute && t.getAttribute("data-eeacc") === "1") eeOpen = !!t.open;
    }, true);
  } catch (eB) {}
})();

/* ══════════════════════════════════════════════════════════════════
   render
   ══════════════════════════════════════════════════════════════════ */
/* ── 일반 월드 캐릭터 분기 ───────────────────────────────────
   챌린저스 루트(도전자 장비·패스·티어·서플라이·리프)는 챌린저스 월드 전용이어요.
   일반 월드 캐릭터에는 「사냥터·레벨 구간」만 쓰고, 챌린저스 전용 항목은
   나의 캐릭터 기준이 아님을 맨 위에서 한 번에 알려요. */
function worldOf(ctx) {
  var d = dataOf(ctx) || {};
  return String(d.world || "");
}
/* 일반 월드 캐릭터인가 — 수동 입력(manualOnly)은 월드를 모르므로 챌섭 기본으로 둔다 */
function isGeneralWorld(ctx) {
  var d = dataOf(ctx) || {};
  var w = String(d.world || "");
  return !!w && w.indexOf("챌린저스") < 0 && d.manualOnly !== true;
}
function worldGuard(ctx) {
  /* v173 — 일반 월드: 챌섭 전용 항목을 나열하는 안내 박스는 그리지 않아요
     (일반 월드에서도 쓰는 사냥터·레벨 구간·심볼·도핑에 필요한 말은 해당 칸 안에 짧게 적혀 있어요) */
  return "";
}

/* ══════════════════════════════════════════════════════════════════
   v258 — 🧮 사냥 세팅 최적화 (maplescouter /ko/hunt/optimizer 규칙)
     · 하이퍼·유니온을 사냥(일반 몬스터) 피해가 최대가 되게 재분배
     · 엔진: DK.HUNT_OPT (core.js 뒤에 붙는 v258 블록) · 스타일: #c5road-style 의 .c5ho-*
   ══════════════════════════════════════════════════════════════════ */
var HO_ED = { name: null, sig: null, e: null }, HO_RES = { name: null, sig: null, r: null };
/* v268 — 요약 스냅샷(부분 데이터)과 API 전체 데이터의 캐시 혼선 방지 */
function hoStrHash(s) { s = String(s == null ? "" : s); var h = 5381, i; for (i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); }
function hoDataFp(d) {
  try {
    var o = [String((d && d.job) || ""), JSON.stringify((d && d.stats) || null), JSON.stringify((d && d.hyper_stat) || null), JSON.stringify((d && d.union_raider) || null),
      JSON.stringify((d && d.links) || null), JSON.stringify((d && d.link_presets) || null), String((d && d.link_preset_no) || 0),
      JSON.stringify((d && d.union_presets) || null), String((d && d.union_preset_no) || 0), JSON.stringify((d && d.ability_presets) || null),
      JSON.stringify((d && d.item_presets) || null), JSON.stringify((d && d.hexa_stat) || null), JSON.stringify((d && d.drink) || null)];
    return hoStrHash(o.join("~"));
  } catch (e) { return "e"; }
}
/* v267 — 섹션 중앙 화살표: 가로선 없는 무테 둥근 우향 쉐브론(아코디언/셀렉트 쉐브론을 오른쪽으로 90° 돌린 형태) */
var C5HO_ARW_R = "<svg viewBox='0 0 16 16' fill='none' stroke='currentColor' stroke-width='2.1' stroke-linecap='round' stroke-linejoin='round'><path d='M6 3.5l4.5 4.5L6 12.5'/></svg>";
function hoNum(v) { var n = Number(v); return isFinite(n) ? n : 0; }
function hoInt(v, lo, hi) { var n = Math.round(hoNum(v)); if (lo != null) n = Math.max(lo, n); if (hi != null) n = Math.min(hi, n); return n; }
/* v261 — 링크 최적화 아이콘 그리드(공용 · 사냥·보스) — maplescouter '링크 최적화' 스타일
 *   01. ~ 12. 번호 + 공식 스킬 아이콘(30px · DK.imgSrc 프록시) + 우하단 레벨 배지, 5열 컴팩트 그리드.
 *   '기존 링크' = 불러온 링크 프리셋 / '최적 링크' = 보유 링크 중 목적별 점수 상위(v262: 기존에 없는 스킬만 검빨 테두리 .chg · 순서 무관). */
var C5LK = {
  esc: function (s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); },
  src: function (L) {
    var u = (L && L.icon) || "";
    if (!u || !root.DK || !root.DK.imgSrc) return "";
    try { return root.DK.imgSrc(u); } catch (e) { return ""; }
  },
  /* v262 — 순서 무관 집합 비교: 기존 링크에 없는 스킬만 새로 넣을 링크(.chg) */
  nameSet: function (links) {
    var o = {};
    for (var i = 0; i < (links || []).length; i++) { var L = links[i]; if (L && L.name != null) o[String(L.name)] = 1; }
    return o;
  },
  has: function (set, name) { return !!(set && Object.prototype.hasOwnProperty.call(set, String(name))); },
  grid: function (links, curSet) {
    var h = "";
    for (var i = 0; i < links.length; i++) {
      var L = links[i], no = (i + 1 < 10 ? "0" : "") + (i + 1) + ".";
      var src = C5LK.src(L);
      var chg = !!(curSet && !C5LK.has(curSet, L.name));
      var tip = L.name + " Lv." + L.level + (L.effect ? " · " + L.effect : "");
      h += '<div class="c5lk-i' + (chg ? ' chg' : '') + '" title="' + C5LK.esc(tip) + '" aria-label="' + C5LK.esc(tip) + '">'
        + '<span class="c5lk-n">' + no + '</span>'
        + '<span class="c5lk-ic">'
        + (src ? '<img src="' + C5LK.esc(src) + '" alt="" loading="lazy">' : '<span class="c5lk-ph">' + C5LK.esc(String(L.name || "?").slice(0, 1)) + '</span>')
        + '<i>' + C5LK.esc(L.level) + '</i></span></div>';
    }
    return h;
  },
  /* v262 — 추천 칩: 이 캐릭터의 실제 최적 추천(opt) 12개에서 동적으로 생성(고정 12종 목록 삭제)
     기존 링크(불러온 프리셋)에 있으면 '적용 중', 없으면 '미착용'(프리셋 1~3에 없는 = 아직 안 낀 링크 · 보유 여부는 API 미제공) */
  chips: function (list, curSet) {
    var h = "";
    for (var i = 0; i < (list || []).length; i++) {
      var L = list[i], nm = (typeof L === "string") ? L : String((L && L.name) || "");
      if (!nm) continue;
      var on = C5LK.has(curSet, nm);
      var st = on ? "on" : "off";
      h += '<span class="c5lk-chip ' + st + '" data-lk-chip="' + C5LK.esc(nm) + '" data-lk-st="' + st + '">' + C5LK.esc(nm)
        + ' <b>' + (on ? "적용 중" : "미착용") + '</b></span>';
    }
    return h;
  },
  block: function (o) {
    /* o: { key:'hunt'|'boss', mode:'hunt'|'boss', d, od, cur:[links], lkNo, note } */
    var LO = root.DK && root.DK.LINK_OPT; if (!LO || !o) return "";
    var cur = o.cur || [];
    var slots = Math.max(12, Math.min(13, cur.length || 12));
    var opt = []; try { opt = LO.recommend(o.d, o.od, o.mode, slots) || []; } catch (e) { opt = []; }
    var curNames = C5LK.nameSet(cur);
    /* v265 — 보유 링크 0개면 프리셋 배지를 붙이지 않는다 */
    var noTxt = cur.length ? (o.lkNo ? ("P" + o.lkNo + " 자동") : "현재 적용") : "";
    var newN = 0; for (var q = 0; q < opt.length; q++) { if (opt[q] && !C5LK.has(curNames, opt[q].name)) newN++; }
    var h = '<div class="c5lk" data-lk-block="' + o.key + '">';
    if (!cur.length) {
      /* v266 — 보유 링크 0개(챌린저스): 큰 카드 대신 얇은 한 줄 안내 바(패딩 최소). 최적 링크·설명은 숨긴다 */
      h += '<div class="c5lk-slim" data-lk-slim="1"><span class="c5lk-bdg old">기존 링크</span><span class="c5lk-empty" data-lk-empty="cur">챌린저스 월드에서는 링크 스킬을 사용하지 않아요.</span></div>';
      h += '</div>';
      return h;
    }
    h += '<div class="c5lk-hd"><span class="c5lk-bdg old">기존 링크</span>' + (noTxt ? '<span class="c5lk-pno" data-lk-pno="cur">' + C5LK.esc(noTxt) + '</span>' : '') + '<span class="c5lk-cnt">' + cur.length + '개</span></div>';
    h += '<div class="c5lk-grid" data-lk-grid="cur" data-lk-n="' + cur.length + '">' + C5LK.grid(cur, null) + '</div>';
    /* v262 — 안내 문구: 새로 넣을 링크가 있을 때만 '검빨 테두리 = 새로 넣을 링크', 0개면 '변경 없음' */
    h += '<div class="c5lk-hd" data-lk-sep="1"><span class="c5lk-bdg new">최적 링크</span><span class="c5lk-cnt' + (newN ? '' : ' same') + '" data-lk-hint="' + (newN ? 'chg' : 'same') + '" data-lk-new="' + newN + '">' + (newN ? '검빨 테두리 = 새로 넣을 링크' : '변경 없음') + '</span></div>';
    if (opt.length) h += '<div class="c5lk-grid" data-lk-grid="opt" data-lk-n="' + opt.length + '">' + C5LK.grid(opt, curNames) + '</div>';
    else h += '<div class="c5lk-empty" data-lk-empty="opt">추천할 링크스킬이 없어요.</div>';
    /* v262 — 링크 보유 캐릭터만: 최적 추천(opt) 12개로 동적 칩 · 링크 없는 챌린저스는 칩 없음(안내문만) */
    if (opt.length) h += '<div class="c5lk-chips" data-lk-chips="1">' + C5LK.chips(opt, curNames) + '</div>';
    if (o.note) h += '<div class="c5lk-note">' + C5LK.esc(o.note) + '</div>';
    h += '</div>';
    return h;
  }
};
root.C5LK = C5LK;
function hoCtxNow(ctx) {
  var d = null; try { d = dataOf(ctx) || {}; } catch (e0) { d = {}; }
  var H = root.DK && root.DK.HUNT_OPT ? root.DK.HUNT_OPT : null;
  var od = null; try { od = root.C5_SPEC && root.C5_SPEC.optData ? root.C5_SPEC.optData() : null; } catch (e1) { od = null; }
  var P = null;
  if (H && d && d.level) { try { P = H.prep(d, od || {}); } catch (e2) { P = null; } }
  var sig = "";
  try { sig = String(d.name || "") + "|" + (Number(d.level) || 0) + "|" + (od ? String(od.hexa || "") + "|" + JSON.stringify(od.pick || null) + "|" + JSON.stringify(od.statFinal || null) + "|" + (P && P.model ? [P.model.main0, P.model.atk0, P.model.normal0].join(",") : "x") : "nood") + "|dfp=" + hoDataFp(d); } catch (e3) { sig = String(d.name || ""); }
  return { d: d, H: H, od: od, P: P, ci: H ? H.classInfo(d.job || "") : null, name: String(d.name || ""), lv: Number(d.level) || 0, sig: sig };
}
function hoEnsureEdit(C) {
  if (!C.P) return null;
  if (HO_ED.name !== C.name || HO_ED.sig !== C.sig || !HO_ED.e) {
    HO_ED = { name: C.name, sig: C.sig, e: { inp: JSON.parse(JSON.stringify(C.P.inp)) } };
  }
  return HO_ED.e.inp;
}
/* v260 — 세부 조정(입력·결과) 펼침 상태 — 캐릭터(name·sig)가 바뀌면 다시 접힘 */
var HO_OP = { name: null, sig: null, open: false };
function hoIsOpen(C) {
  if (!C) return false;
  if (HO_OP.name !== C.name || HO_OP.sig !== C.sig) { HO_OP = { name: C.name, sig: C.sig, open: false }; return false; }
  return !!HO_OP.open;
}
function hoSetOpen(C, on) { if (!C) return; HO_OP = { name: C.name, sig: C.sig, open: !!on }; }
function hoShowDetail(acc, on, C) {
  if (!acc) return;
  var d = acc.querySelector("[data-ho-detail]"); if (d) d.hidden = !on;
  /* v261 — 펼치면 상단 큰 중앙 버튼(.c5ho-top) hidden · 다시 접으면 복원 */
  var tp = acc.querySelector(".c5ho-top"); if (tp) tp.hidden = !!on;
  var b = acc.querySelector("[data-ho-more]");
  var mb = b ? b.closest(".c5ho-morebar") : null; if (mb) mb.hidden = !on;
  if (b) { b.setAttribute("aria-expanded", on ? "true" : "false"); b.textContent = "세부 조정 접기"; }
  hoSetOpen(C, on);
}
/* 현재 입력(편집본)으로 모델 동기화 */
function hoModelOf(C, inp) {
  if (!C.P || !C.P.model) return null;
  var m = C.P.model; C.H.syncModel(m, inp); return m;
}
function hoEsc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
function hoF3(v) { var n = hoNum(v); if (Math.abs(n) < 0.0005) return "0%"; return (n > 0 ? "+" : "") + n.toFixed(3) + "%"; }
function hoF2(v) { var n = hoNum(v); if (Math.abs(n) < 0.0005) return "0.00%"; return (n > 0 ? "+" : "") + n.toFixed(2) + "%"; }

/* v265 — 챌린저스처럼 유니온이 없는 캐릭터(프리셋 0 · 모든 칸 0): 9칸 그리드 대신 한 줄 안내만 */
function hoUnionNone(inp, uSrc, rowsU, res) {
  if (!inp) return false;
  for (var i = 0; i < (rowsU || []).length; i++) {
    var k = rowsU[i][0];
    if (Number((uSrc && uSrc[k]) || 0) !== 0) return false;
    if (res && res.union && res.union[k] != null && Number(res.union[k]) !== 0) return false;
  }
  return true;
}
function huntOptBody(ctx) {
  var C = hoCtxNow(ctx), H = C.H;
  if (!H) return "";
  var ci = C.ci, inp = hoEnsureEdit(C);
  var rowsH = H.hyperRows(ci), rowsU = H.unionRows(ci);
  var hSrc = inp ? inp.hyper : null, uSrc = inp ? inp.union : null;
  var res = (HO_RES.name === C.name && HO_RES.sig === C.sig) ? HO_RES.r : null;   /* v268 — name + sig 일치 시만 캐시 사용 */
  var open = hoIsOpen(C);   /* v260 — 세부 조정(입력·결과) 펼침 상태 */
  function inpCell(k, v, lo, hi) {
    return '<input class="c5ho-in" type="text" inputmode="numeric" autocomplete="off" data-ho-in="' + k + '" value="' + hoEsc(v) + '" aria-label="' + hoEsc(k) + '">';
  }
  var h = '<div class="c5ho" data-ho-root="1">';
  h += '<div class="c5ho-card" data-ho-card="1">';
  /* v260 — IMG_5120 ✨ 추천받기 카드와 같은 중앙 버튼 카드 (클릭 전엔 카드 안에 이 버튼 하나만) */
  /* v261 — 닫힘일 때만 큰 중앙 버튼 표시 · 펼치면 hidden (하단 [최적화 하기]로 재계산) */
  h += '<div class="c5ho-top"' + (open ? ' hidden' : '') + '><button type="button" class="c5ho-go" data-ho-go="1">✨ 사냥 최적화 하기</button></div>';
  if (!C.P) {
    h += '<div class="c5ho-na">캐릭터를 등록하면 현재 하이퍼·유니온이 자동으로 채워지고, 그 값으로 사냥 세팅 최적화를 계산할 수 있어요.</div>';
  }
  /* v268 — 닫힘 상태에서는 [세부 조정 · 입력값 펼치기] 버튼 제거(큰 버튼 하나만) · 펼친 상태에서만 우측 작은 [접기] */
  h += '<div class="c5ho-morebar"' + (open ? '' : ' hidden') + '><button type="button" class="c5ho-more" data-ho-more="1" aria-expanded="' + (open ? 'true' : 'false') + '" aria-controls="c5ho-detail">세부 조정 접기</button></div>';
  h += '<div class="c5ho-detail" id="c5ho-detail" data-ho-detail="1"' + (open ? '' : ' hidden') + '>';
  /* v259 — 인라인 체크박스 1줄 (☑ 하이퍼 ☑ 유니온) */
  h += '<div class="c5ho-cks">'
    + '<label class="c5ho-ck"><input type="checkbox" data-ho-tgl="hyper"' + (!inp || inp.includeHyper !== false ? ' checked' : '') + '><span>하이퍼</span></label>'
    + '<label class="c5ho-ck"><input type="checkbox" data-ho-tgl="union"' + (!inp || inp.includeUnion !== false ? ' checked' : '') + '><span>유니온</span></label>'
    + '</div>';
  /* v261 — 자동으로 불러온 프리셋 캡션 (사냥용 하이퍼 · 링크 프리셋) */
  if (inp) {
    var hpNo0 = Number(inp.hyperPresetNo) || 1, lkNo0 = Number(inp.linkPresetNo) || 0;
    h += '<div class="c5ho-pre" data-ho-pre="1"><span>불러온 프리셋</span>'
      + '<span>하이퍼 <b data-ho-pno="hyper">P' + hpNo0 + (inp.hyperPresetAuto !== false ? ' 자동' : '') + '</b></span>'
      + '<span>유니온 <b data-ho-pno="union">' + (Number(inp.unionPresetNo) ? 'P' + Number(inp.unionPresetNo) + ' 자동' : '없음') + '</b></span>'
      + '<span>링크 <b data-ho-pno="link">' + (lkNo0 ? ('P' + lkNo0 + (inp.linkPresetAuto !== false ? ' 자동' : '')) : ((inp.links && inp.links.length) ? '현재 적용' : '없음')) + '</b></span>'
      + '<span>어빌 <b data-ho-pno="ability">' + (Number(inp.abilityPresetNo) ? 'P' + Number(inp.abilityPresetNo) + ' 자동' : '없음') + '</b></span>'
      + '<span>장비 <b data-ho-pno="equip">' + (Number(inp.equipPresetNo) ? 'P' + Number(inp.equipPresetNo) + ' 자동' : '없음') + '</b></span></div>';
  }
  /* 안내 1줄 */
  var cond = (ci && ci.c && ci.c.condition) ? ci.c.condition : "추가 보정 없음";
  h += '<div class="c5ho-cond">길드노블 2종&amp;영메·쓸샾·쓸컴뱃·착용 링크 유지 + <b>' + hoEsc(cond) + '</b> 외 스킬 수치·도핑은 아래에 추가로 넣어 주세요.</div>';
  /* 입력 12칸 */
  h += '<div class="c5ho-grid">';
  if (inp) {
    h += '<label class="c5ho-f"><span>캐릭터 레벨</span>' + inpCell('level', inp.level) + '</label>';
    h += '<label class="c5ho-f"><span>전투시 크확</span>' + inpCell('crit', inp.crit) + '</label>';
    h += '<label class="c5ho-f"><span>유니온 칸수</span>' + inpCell('unionCells', inp.unionCells) + '</label>';
    h += '<label class="c5ho-f"><span>제외 하이퍼포인트</span>' + inpCell('exclude', inp.exclude) + '</label>';
    h += '<label class="c5ho-f"><span>목표 경험치 레벨</span>' + inpCell('expLv', inp.expLv) + '</label>';
    h += '<label class="c5ho-f"><span>목표 경험치 칸</span>' + inpCell('expCell', inp.expCell) + '</label>';
    h += '<label class="c5ho-f"><span>스탯창 일몹 데미지</span>' + inpCell('normalDmg', inp.normalDmg) + '</label>';
    h += '<label class="c5ho-f"><span>추가 데미지</span>' + inpCell('addDmg', inp.addDmg) + '</label>';
    h += '<label class="c5ho-f"><span>추가 주스탯</span>' + inpCell('addStat', inp.addStat) + '</label>';
    h += '<label class="c5ho-f"><span>추가 공마</span>' + inpCell('addAtk', inp.addAtk) + '</label>';
    h += '<label class="c5ho-f"><span>추가 크뎀</span>' + inpCell('addCriDmg', inp.addCriDmg) + '</label>';
    h += '<label class="c5ho-f"><span>추가 방무</span>' + inpCell('addIgnore', inp.addIgnore) + '</label>';
  }
  h += '</div>';
  /* v263 — 섹션 카드(하이퍼·유니온·링크) + 2열 그리드 + 유지(흐린 숫자)/변경(검빨 → + 증감 배지) 위계 */
  if (inp) {
    var hoRow = function (kind, key, label, curV, optV) {
      /* v266 — [기존 pill | → | 최적 pill] 3열 비포·애프터 행 (IMG_5147) */
      var has = optV != null && optV !== "";
      var chg = has && String(optV) !== String(curV);
      var same = has && !chg;
      var cls = same ? ' same' : (chg ? ' chg-row' : '');
      var dv = chg ? (Number(optV) - Number(curV)) : 0;
      var lab = hoEsc(label);
      /* v267 — 행마다 → 반복 없음: 기존 pill(1열) + 최적 pill(3열, 옵션명+숫자 대칭) 두 자식만 */
      return '<div class="c5ho-tr' + cls + '" role="row" data-ho-row="' + kind + ':' + key + '">'
        + '<div class="c5ho-pill old"><span class="c5ho-th">' + lab + '</span>'
        + '<input class="c5ho-cell" type="text" inputmode="numeric" autocomplete="off" data-ho-' + kind + '="' + key + '" value="' + hoEsc(curV) + '" aria-label="기존 ' + (kind === 'h' ? '하이퍼 ' : '유니온 ') + lab + '"></div>'
        + '<div class="c5ho-pill new"><span class="c5ho-th">' + lab + '</span>'
        + '<span class="c5ho-out' + (has ? (chg ? ' chg' : ' dim') : ' dim') + '" data-ho-o' + kind + '="' + key + '">' + (has ? hoEsc(optV) : '—') + '</span>'
        + '<span class="c5ho-dlt" data-ho-d' + kind + '="' + key + '">' + (chg ? ((dv > 0 ? '+' : '') + dv) : '') + '</span></div></div>';
    };
    var hoBaHd = '<div class="c5ho-bahd" data-ho-bahd="1"><span class="old">기존</span><span></span><span class="new">최적</span></div>';
    /* v267 — 섹션(테이블)마다 화살표 딱 1개: 기존·최적 컬럼 사이 세로 정중앙 · 바뀐 행이 있으면 연빨강 틴트 */
    var hoTbl = function (rowsHtml, anyChg) {
      return '<div class="c5ho-tbl" role="table">' + rowsHtml
        + '<span class="c5ho-tbl-ar' + (anyChg ? ' chg' : '') + '" aria-hidden="true">' + C5HO_ARW_R + '</span></div>';
    };
    h += '<div class="c5ho-secs">';
    h += '<div class="c5ho-legend" data-ho-legend="1">빨강 = 추천이 달라진 항목 · 그대로면 기본 색</div>';
    h += '<div class="c5ho-tblwrap" data-ho-wrap="hyper"' + (inp.includeHyper === false ? ' hidden' : '') + '>'
      + '<div class="c5ho-cap"><span class="c5ho-bdg old">하이퍼</span><span class="c5ho-pno" data-ho-pno="hyperTbl">P' + (Number(inp.hyperPresetNo) || 1) + ' 자동</span></div>'
      + hoBaHd;
    var rh = '', hAny = false, rwH = '';
    for (var i = 0; i < rowsH.length; i++) {
      var rk = rowsH[i][0], rl = rowsH[i][1];
      var hv = hSrc && hSrc[rk] != null ? hSrc[rk] : 0;
      var ov = res && res.hyper && res.hyper[rk] != null ? res.hyper[rk] : "";
      rwH = hoRow('h', rk, rl, hv, ov); rh += rwH; if (rwH.indexOf('chg-row') >= 0) hAny = true;
    }
    h += hoTbl(rh, hAny) + '</div>';
    var uNone = hoUnionNone(inp, uSrc, rowsU, res);
    if (uNone) {
      /* v266 — 유니온 없는 챌린저스: 큰 카드 대신 얇은 한 줄 안내 바(패딩 최소) */
      h += '<div class="c5ho-uem" data-ho-wrap="union" data-ho-uem="1"' + (inp.includeUnion === false ? ' hidden' : '') + '>챌린저스 월드에서는 유니온을 사용하지 않아요.</div>';
    } else {
      h += '<div class="c5ho-tblwrap" data-ho-wrap="union"' + (inp.includeUnion === false ? ' hidden' : '') + '>'
        + '<div class="c5ho-cap"><span class="c5ho-bdg old">유니온</span><span class="c5ho-pno" data-ho-pno="unionTbl">' + (Number(inp.unionPresetNo) ? 'P' + Number(inp.unionPresetNo) + ' 자동' : '없음') + '</span><span class="c5ho-unit">단위: 칸</span></div>'
        + hoBaHd;
      var ru = '', uAny = false, rwU = '';
      for (var j = 0; j < rowsU.length; j++) {
        var uk = rowsU[j][0], ul = rowsU[j][1];
        var uv = uSrc && uSrc[uk] != null ? uSrc[uk] : 0;
        var uo = res && res.union && res.union[uk] != null ? res.union[uk] : "";
        rwU = hoRow('u', uk, ul, uv, uo); ru += rwU; if (rwU.indexOf('chg-row') >= 0) uAny = true;
      }
      h += hoTbl(ru, uAny) + '</div>';
    }
    /* v261 — 링크 최적화: 기존 링크(자동으로 불러온 사냥 링크 프리셋) / 최적 링크(보유 링크 중 사냥 점수 상위) 5열 아이콘 그리드 + 추천 칩 */
    h += C5LK.block({ key: 'hunt', mode: 'hunt', d: C.d, od: C.od, cur: (inp.links || []), lkNo: (Number(inp.linkPresetNo) || 0),
      note: '사냥 추천은 경험치·룬·콤보킬·일몹 데미지 링크를 먼저 봐요(우리 기준 점수).' });
    h += '</div>';   /* c5ho-secs */
  }
  /* v261 — 펼친 아코디언 하단(입력칸 아래 · 결과 바로 위) 가운데 [최적화 하기] 하나 (검빨 다크 · 33px) */
  h += '<div class="c5ho-runbar"><button type="button" class="c5ho-run" data-ho-run="1">최적화 하기</button></div>';
  /* 결과 (v259 — 실행 버튼은 접힌 헤더의 [사냥 최적화 하기] 하나로 통일 · 하단 넓은 버튼 삭제) */
  var expNow = inp ? H.expGainPct(inp) : 0;
  h += '<div class="c5ho-msg" data-ho-msg="1" role="alert"></div>';
  h += '<div class="c5ho-res">'
    + '<div class="c5ho-rc"><span>최적화 효율</span><b data-ho-res="eff">' + (res ? hoF3(res.effPct) : "= 0") + '</b></div>'
    + '<div class="c5ho-rc"><span>경험치% 증가량</span><b data-ho-res="exp">' + (inp ? "= " + hoF2(expNow) : "= 0.00%") + '</b></div>'
    + '</div>';
  h += '<details class="c5ho-help"><summary>계산 기준이 궁금하면 눌러 보세요<span class="c5chev" aria-hidden="true"></span></summary>'
    + '<div class="c5ho-hb">현재 길드노블·쓸샾·쓸컴뱃·착용 링크와 직업별 상시 스킬은 그대로 두고, 하이퍼스탯과 유니온 점령 칸만 다시 나눠요. '
    + '목표 경험치 레벨·칸은 그만큼 고정으로 떼어 두고 나머지로 사냥 피해가 가장 커지는 배분을 찾아요. '
    + '사이트 서버 공식은 비공개라 피해량은 우리 환산 엔진(RECON) 기준 근사 값이에요.</div></details>';
  h += '</div>';   /* c5ho-detail */
  h += '</div>';   /* c5ho-card */
  h += '</div>';   /* c5ho */
  return h;
}

/* DOM 없이도 계산 흐름을 검증할 수 있게 순수 함수로 분리 */
function hoSolveFromState(C, inp) {
  if (!C || !C.P || !C.P.model) return null;
  var H = C.H, m = hoModelOf(C, inp);
  var r = H.optimize(inp, m);
  return r;
}
function hoReadDom(acc, baseInp, C) {
  function qv(sel, d) { var el = acc.querySelector(sel); if (!el) return d; return el.value; }
  var inp = JSON.parse(JSON.stringify(baseInp));
  inp.level = hoInt(qv('[data-ho-in="level"]', inp.level), 0, 400);
  inp.crit = hoInt(qv('[data-ho-in="crit"]', inp.crit), 0, 200);
  inp.unionCells = hoInt(qv('[data-ho-in="unionCells"]', inp.unionCells), 0, 9999);
  inp.exclude = hoInt(qv('[data-ho-in="exclude"]', inp.exclude), 0, 99999);
  inp.expLv = hoInt(qv('[data-ho-in="expLv"]', inp.expLv), 0, 15);
  inp.expCell = hoInt(qv('[data-ho-in="expCell"]', inp.expCell), 0, 40);
  inp.normalDmg = hoInt(qv('[data-ho-in="normalDmg"]', inp.normalDmg), 0, 600);
  inp.addDmg = hoInt(qv('[data-ho-in="addDmg"]', inp.addDmg), -100, 600);
  inp.addStat = hoInt(qv('[data-ho-in="addStat"]', inp.addStat), -100, 1000);
  inp.addAtk = hoInt(qv('[data-ho-in="addAtk"]', inp.addAtk), -100, 1000);
  inp.addCriDmg = hoInt(qv('[data-ho-in="addCriDmg"]', inp.addCriDmg), -100, 1000);
  inp.addIgnore = hoInt(qv('[data-ho-in="addIgnore"]', inp.addIgnore), -100, 1000);
  var rowsH = C.H.hyperRows(C.ci), rowsU = C.H.unionRows(C.ci), i;
  for (i = 0; i < rowsH.length; i++) { var k = rowsH[i][0]; inp.hyper[k] = hoInt(qv('[data-ho-h="' + k + '"]', inp.hyper[k]), 0, 15); }
  for (i = 0; i < rowsU.length; i++) { var k2 = rowsU[i][0]; inp.union[k2] = hoInt(qv('[data-ho-u="' + k2 + '"]', inp.union[k2]), 0, 40); }
  var sumU = 0; for (i = 0; i < rowsU.length; i++) sumU += inp.union[rowsU[i][0]];
  inp.union.total = sumU;
  return inp;
}
function hoRunBtn(acc, ctx) {
  var C = hoCtxNow(ctx); var H = C.H; if (!H) return;
  var baseInp = hoEnsureEdit(C); if (!baseInp) return;
  var inp = hoReadDom(acc, baseInp, C);
  HO_ED.e.inp = inp;
  var msg = acc.querySelector('[data-ho-msg]');
  var totalP = H.hyperPointsAt(inp.level);
  var curCost = 0; var ks = ["main", "sub", "sub2", "force", "criRate", "criDmg", "ignore", "dmg", "normal", "atk", "exp"];
  for (var i = 0; i < ks.length; i++) curCost += H.HYPER_PQ[Math.max(0, Math.min(15, inp.hyper[ks[i]] || 0))];
  if (curCost > totalP) {
    if (msg) msg.textContent = "그렇게 찍을 수 없습니다. 수치를 다시 확인하세요";
    setHoOut(acc, "eff", "= 0"); HO_RES = { name: C.name, sig: C.sig, r: null };
    return;
  }
  if (msg) msg.textContent = "";
  var r = hoSolveFromState(C, inp);
  if (!r) return;
  HO_RES = { name: C.name, sig: C.sig, r: r };
  var rowsH = H.hyperRows(C.ci), rowsU = H.unionRows(C.ci);
  for (var a = 0; a < rowsH.length; a++) setHoOut(acc, "oh", r.hyper[rowsH[a][0]], rowsH[a][0], acc.querySelector('[data-ho-h="' + rowsH[a][0] + '"]'));
  for (var b = 0; b < rowsU.length; b++) setHoOut(acc, "ou", r.union[rowsU[b][0]], rowsU[b][0], acc.querySelector('[data-ho-u="' + rowsU[b][0] + '"]'));
  hoSyncArw(acc);
  setHoOut(acc, "eff", hoF3(r.effPct));
}
function setHoOut(acc, kind, val, key, curEl) {
  var sel = kind === "eff" ? '[data-ho-res="eff"]' : (kind === "exp" ? '[data-ho-res="exp"]' : ('[data-ho-' + kind + '="' + key + '"]'));
  var el = acc.querySelector(sel);
  if (!el) return;
  var s = (val === "" || val == null) ? "—" : String(val);
  el.textContent = s;
  if (curEl && kind !== "eff" && kind !== "exp" && el.classList) {
    var cur = curEl.value != null ? String(curEl.value).trim() : "";
    var ch = s !== "—" && cur !== "" && s !== cur;
    el.classList.toggle("chg", ch); el.classList.toggle("dim", !ch);
    var tr = el.closest ? el.closest(".c5ho-tr") : null;
    if (tr && tr.classList) {
      var has = s !== "—";
      tr.classList.toggle("same", has && !ch);
      tr.classList.toggle("chg-row", ch);
      var badge = tr.querySelector(".c5ho-dlt");
      if (badge) {
        var dv = (has && cur !== "" && isFinite(Number(s)) && isFinite(Number(cur))) ? (Number(s) - Number(cur)) : 0;
        badge.textContent = ch ? ((dv > 0 ? "+" : "") + dv) : "";
      }
    }
  }
}
/* v267 — 섹션 화살표 1개의 틴트: 그 섹션에 바뀐 행(.chg-row)이 하나라도 있으면 연빨강 */
function hoSyncArw(acc) {
  if (!acc || !acc.querySelectorAll) return;
  var tbls = acc.querySelectorAll(".c5ho-tbl"), i;
  for (i = 0; i < tbls.length; i++) {
    var ar = tbls[i].querySelector(".c5ho-tbl-ar");
    if (ar && ar.classList) ar.classList.toggle("chg", !!tbls[i].querySelector(".c5ho-tr.chg-row"));
  }
}
function hoOnInput(t) {
  var acc = t.closest ? t.closest(".c5ho") : null; if (!acc) return;
  var C = hoCtxNow(root.CH5 && root.CH5.ctx ? root.CH5.ctx() : null);
  var H = C.H; if (!H) return;
  var baseInp = hoEnsureEdit(C); if (!baseInp) return;
  var inp = hoReadDom(acc, baseInp, C);
  HO_ED.e.inp = inp;
  setHoOut(acc, "exp", "= " + hoF2(H.expGainPct(inp)));
}
(function hoBindOnce() {
  try {
    if (!root.document || !root.document.addEventListener) return;
    if (root.__c5hoBound) return; root.__c5hoBound = true;
    root.document.addEventListener("input", function (ev) {
      var t = ev && ev.target; if (!t || !t.getAttribute) return;
      var a = t.getAttribute("data-ho-in") || t.getAttribute("data-ho-h") || t.getAttribute("data-ho-u");
      if (a) hoOnInput(t);
    });
    root.document.addEventListener("click", function (ev) {
      var t = ev && ev.target; if (!t || !t.closest) return;
      var rb = t.closest("[data-ho-run]");
      if (rb) {
        /* v261 — 펼친 아코디언 하단 [최적화 하기]: 펼침 유지한 채 다시 계산 */
        var accR = rb.closest(".c5ho");
        var cxR = root.CH5 && root.CH5.ctx ? root.CH5.ctx() : null;
        if (accR) { hoShowDetail(accR, true, hoCtxNow(cxR)); hoRunBtn(accR, cxR); }
        ev.preventDefault(); return;
      }
      var g = t.closest("[data-ho-go]");
      if (g) {
        /* v260 — 카드 가운데 [✨ 사냥 최적화 하기]: 누르면 세부 조정을 펼치고 바로 실행 */
        var acc = g.closest(".c5ho");
        var cx = root.CH5 && root.CH5.ctx ? root.CH5.ctx() : null;
        if (acc) { hoShowDetail(acc, true, hoCtxNow(cx)); hoRunBtn(acc, cx); }
        ev.preventDefault(); return;
      }
      var mb = t.closest("[data-ho-more]");
      if (mb) {
        /* v260 — 작은 [세부 조정 · 입력값 펼치기 / 접기] 토글: 계산 없이 입력·결과 영역만 여닫음 */
        var accM = mb.closest(".c5ho"); var dM = accM ? accM.querySelector("[data-ho-detail]") : null;
        hoShowDetail(accM, !(dM && !dM.hidden), hoCtxNow(root.CH5 && root.CH5.ctx ? root.CH5.ctx() : null));
        ev.preventDefault(); return;
      }
      var tg = t.closest("[data-ho-tgl]");
      if (tg) {
        var acc2 = tg.closest(".c5ho") || tg.closest(".c5ho-acc"); var k = tg.getAttribute("data-ho-tgl");
        var C = hoCtxNow(root.CH5 && root.CH5.ctx ? root.CH5.ctx() : null);
        var inp = hoEnsureEdit(C); if (!inp) return;
        var on = !!tg.checked;   /* v259 — 인라인 체크박스 네이티브 상태 */
        if (k === "hyper") inp.includeHyper = on; else inp.includeUnion = on;
        var wrap = acc2 ? acc2.querySelector('[data-ho-wrap="' + k + '"]') : null;
        if (wrap) wrap.hidden = !on;
      }
    });
  } catch (eH) {}
})();
function huntOptBlock(ctx) {
  try { ensureRoadStyle(); return hoAccordionHtml(ctx); } catch (e) { return ""; }
}
function hoAccordionHtml(ctx) {
  var body = huntOptBody(ctx);
  if (!body) return "";
  var C = hoCtxNow(ctx);
  /* v268 — 아코디언(details/summary·쉐브론) 제거 → 일반 <section> + 정적 제목 줄(클릭 접기 없음) */
  return '<section class="c5ho-acc" id="c5ho-acc" data-hoacc="1">'
    + '<div class="c5ho-hd"><span class="c5ho-ah"><span class="c5ho-ai" aria-hidden="true">🧮</span><b>사냥 세팅 최적화</b>'
    + '<span class="c5ho-as">하이퍼 · 유니온 재분배' + (C.name ? ' · ' + hoEsc(C.name) : '') + '</span></span></div>'
    + '<div class="c5ho-bd">' + body + '</div></section>';
}

function render(ctx) {
  ctx = ctx || {};
  ensureRoadStyle();   /* v245 — 사냥 탭을 그리면 항상 #c5road-style 주입 (Lv.285+ roadmapBlock 숨김과 무관) */
  /* v138 — 야누스 버튼 CSS 를 «렌더 시점»에 미리 넣어요.
     예전에는 팝업을 처음 열 때만 넣어서, 누르기 전 사냥터 이름이 브라우저 기본 버튼
     (회색 박스·파란 글씨·밑줄)으로 보이고 누른 뒤에만 모양이 바뀌었다(QA P1). */
  try { C5_JANUS.ensureCss(); } catch (e) {}
  var h = "";
  h += worldGuard(ctx);      /* 일반 월드 캐릭터 — 챌린저스 전용 루트를 그대로 쓰지 않게 */
  h += toolsBlock(ctx);      /* 1. 사냥 도구 & 도핑 체크 */
  h += expEffBlock(ctx);     /* v188 — 🧮 경험치 효율 아코디언을 사냥 도구 & 도핑 체크 아래 · 육성 로드맵 바로 위로 이동 */
  h += huntOptBlock(ctx);    /* v258 — 🧮 사냥 세팅 최적화(하이퍼·유니온) 아코디언 */
  /* v242 — Lv.285 이상이면 «육성 루트»(레벨 로드맵)를 숨겨요 (사용자: 「육성루트로 285찍으면 안뜨개하셈」).
     · NOW(현재 사냥터) · 야누스 배치도 · 경험치 효율 · 도핑/농장(toolsBlock · expEffBlock)은 그대로 보여요
     · Lv.285 미만 · 레벨 모름 → 종전 그대로 표시 */
  if (!(lvKnown(ctx) && levelOf(ctx) >= 285)) h += roadmapBlock(ctx);    /* 2. Lv.1 → 목표 하나의 순차 타임라인 */
  return h;
}

root.C5_TAB_ROAD = {
  version: "2.10.0",   /* v187: 경험치 효율 아코디언 추가 (육성 루트 위 · version 문자열은 v173 테스트 고정) */
  render: render,
  html: render,
  /* 디버그·재사용용 */
  stages: function () { return allStages(); },
  stageOf: stageOf,
  levelOf: levelOf,
  granMaps: function () { return GRAN_MAPS; },
  granLevelList: granLevelList,
  regionMinLv: regionMinLv,
  regionOpenAt: regionOpenAt,
  granRecListHtml: granRecListHtml,
  janusTag: janusTag,
  expEff: expEffBlock,
  huntOpt: huntOptBlock,
  __ho: { solve: hoSolveFromState, readDom: hoReadDom, run: hoRunBtn, expGain: function (inp) { return root.DK && root.DK.HUNT_OPT ? root.DK.HUNT_OPT.expGainPct(inp) : 0; } }
};

})(typeof window !== "undefined" ? window : this);
