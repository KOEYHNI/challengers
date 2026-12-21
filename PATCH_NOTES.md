## v188 (2026-12-22 KST · 전직업 47종 6차 강화 순서 전수 교정 — maplescouter 실측 12조합 · 헥사스탯 코어 · 비용표 · 타직업 1~6순위·툴팁 연동)

- **🔥 47직업 6차 강화 순서 최신화 (`c5_jobs_hexa.js` 재작성)** — `v185`에서 히어로(`c5_hero.js` `hexaScouter`)만 뢰잔 실측으로 올라갔고 나머지 47직업은 2026-12-16 수동 수집본(레벨 0 기준 · 헥사스탯 코어 없음 · 8조합 · 비용표 없음)이던 것을, **47직업 대표 캐릭터 × maplescouter `/ko/hexa` 12조합**(조각/기운 × 현재 강화/초기화 후/강코 30렙 × 일반 보스/카링) 실측으로 전부 교체했어요(48직업 키 유지 · 히어로는 `C5_HERO.hexaScouter` 와 같은 객체).
  - **v185 스키마 통일**: `cores`(객체 `{i,n,t,icon,url,tb,id}` · 13~14개) · `cur`(현재 코어 레벨 · 헥사스탯 0~20) · `orders` 12조합(`reset`/`30` 키 포함 · `+`/`d`/`g` 플래그) · `tables`(master · reinforce · skill12 · skill3 · common2 · common3 · hexastat) · `character`·`source`·`capturedAt: 2026-12-22`.
  - **헥사스탯 코어 31직업**: `헥사스탯2/3/4 떡작 (주보크)` · `헥사스탯3 떡작 (주공크)`(아델) · `헥사스탯4 떡작`(카데나) 등 사이트 표기 그대로(`t: X` · `tb: hexastat` · 0→20 레벨 = 조각 674 · 기운 15) · 나이트워커·다크나이트·데몬슬레이어·데몬어벤져·듀얼블레이더·라라·레테·루미너스·바이퍼·배틀메이지·보우마스터·블래스터·비숍·소울마스터·신궁·아델·아란·아크메이지(불,독)·아크메이지(썬,콜)·에반·엔젤릭버스터·윈드브레이커·제논·카데나·카이저·카인·캐논슈터·캡틴·키네시스·패스파인더·팬텀.
  - **비용표 연결**: 마스터리→`master` · 강화→`reinforce` · 공용→`common2`(솔 헥카테)/`common3` · 헥사스탯→`hexastat` · 스킬 코어→아이콘 `_12.png`(3rd 스킬 코어)만 `skill3`, 나머지 `skill12`(스킬 코어 오리진·어센트) — 아델 실측(마에스트로·아인하이트 `skill12` / 에테르 뤼페 `skill3`)과 히어로(레이지 익스플로젼 `skill3`) 일치.
  - **대표 캐릭터**: 다꺼(렌) · 나로로렐(나이트로드) · 꺼먼망토(나이트워커) · 세곡굳건(다크나이트) · 덤쿠리(데몬슬레이어) · 둠사신(데몬어벤져) · 에포낭(듀얼블레이더) · 양이나(라라) · 관짝레테(레테) · 희동쌤(루미너스) · 귤린(메르세데스) · 팡이요출격(메카닉) · 밍하11(미하일) · 감건김(바이퍼) · 밤빛아린(배틀메이지) · 걔보우(보우마스터) · 블쑤연(블래스터) · 콩콩단1594(비숍) · 하이퍼섀도o(섀도어) · 단소삼인마(소울마스터) · 슈챌후입대(스트라이커) · wefdsghl(신궁) · 쵸코릴리(아델) · 아란하는인기(아란) · 수호후닝(아크) · 고현솔(아크메이지 불,독) · 상주갈껴(아크메이지 썬,콜) · 용력시위(에반) · 토마토가수(엔젤릭버스터) · 99다은(와일드헌터) · 윈vs올레기(윈드브레이커) · 엘슘코겜(은월) · 즐솔(일리움) · 끄므늑(제논) · 파르두두두(제로) · 버중땐(카데나) · 카이저지상1(카이저) · 뿌뿌묘(카인) · 래마루님(칼리) · 다인(캐논슈터) · 여쇄릴(캡틴) · 뿌로도(키네시스) · 뒹팔라(팔라딘) · 누구우(패스파인더) · 거이니팬텀(팬텀) · 땡하(플레임위자드) · AnyIove(호영).
- **🔥 타직업 「지금 강화해야 할 6차 코어」 1~6순위 · 기운순|조각순 · 아코디언 · 툴팁 (`c5_tab_dash.js`)** — 직업 탭 맨 위 카드(`#c5d-six-job`)를 히어로와 같은 `sixthInner` 렌더로 바꿨어요(환산주스탯 12조합 · `cur` 시작 레벨 · 비용표 연결 · 내 코어 레벨 비교 · `기운순/조각순` 알약 토글 · 1~6순위 타일). 아래 `전체 6차 강화 순서` 아코디언(`#c5hxj-wrap`)과 토글이 양방향 동기화되고, 타일을 누르면 검은 플로팅 툴팁(`#c5hx-tip` — 코어명 · 레벨 구간 · 이번 단계 기운/조각 · 현재 강화 대비 누적)이 떠요. 기존 「다음에 올릴 6차 코어 · 강화 순서」 카드는 `#c5d-six-old`로 그대로 유지.
  - `hxParse` — `+` 플래그도 2레벨 이상 상승으로 인식(`fl.indexOf("p") >= 0 || fl.indexOf("+") >= 0`). `jobHexaX` — 객체 cores · `cur` · `tables` 그대로 연결(옛 배열 cores 폴백 포함). `hxIcon` — `https://` 절대 아이콘 URL(헥사스탯 넥슨 아이콘) 지원. `hexaGlobalIcon` — 객체 cores 대응.
  - **렌(다꺼) 확인**: 기운순 1순위 창룡파천검 : 만참(내 17 → 19) · 2순위 매화검 본초 : 선참 VI(내 24 → 28) · 3순위 매화검 절기 : 섬무(내 3 → 4) · 4순위 창룡파천검 : 일매낙화 천비인적(내 8 → 9) · 5순위 창룡파천검 : 승천(내 9 → 18) · 6순위 화중군자 VI(내 9 → 19) · 아코디언 33단계 · 툴팁 창룡파천검 : 만참 17→19 레벨(기운 6 · 조각 232). 조각순 1순위 창룡파천검 : 만참(17 → 18 · 기운 3 · 조각 112).
- **🧭 육성 탭 순서 (Steering 1)** — `경험치 효율` 아코디언(`details.eeacc`)을 탭 맨 위에서 **`🧭 사냥 도구 & 도핑 체크` 아래 · `🗺️ 육성 로드맵` 바로 위**로 옮겼어요(`render`: worldGuard → toolsBlock → expEffBlock → roadmapBlock). `browser/v188-live-m390-road-eeacc-pos.png`로 390×844 실측.
- **ⓘ 배경 제거 (Steering 2)** — `.c5t-cap-i` 의 흰색 원형 배경(`background:#ffffff;border-radius:999px;color:#0c0c0c`)을 제거해 `background:transparent;color:#98a0b3;border:0` — 배경 없이 `ⓘ` 글자만. `.c5t-btn .c5t-info`·`.c5t-btn.is-sel .c5t-info` 도 `background:transparent` 유지(이중 배경 없음).
- **검증**: 신규 `tests/c5/v188_test.py` PASS · 기존 회귀 v142~v187 전부 0 FAIL · `render_test.py` report 168 / fail 0 / jserrors 0 · `dom_test.py` 실패 0 · `link_test.py` OK 35 / FAIL 0. (v184 «76단계» → 64단계 · v187 아코디언 위치·render 순서 문구를 v188 기준으로 갱신)
- **배포**: KOEYHNI/challengers `main` `3e2b6dc`→`48fa2b9` 푸시 → `https://c5s.pages.dev/?v=188` (`?v=188` 26곳 · `?v=187` 0곳) · 미니앱 `8b74d7c7-4bd3-4383-a0eb-ce5e006b07c7` 업데이트(API 정상 · **저장값 11개 유지** · 페이지+79파일).
- **라이브 검증(390×844 · Playwright · JS 오류 0 · 문서 sw 390 = cw 390)** (`work_v188/live188.json`):
  - `다꺼`(렌) 직업 탭 — 기운순 1~6순위 창룡파천검 : 만참(내 17 → 19) · 매화검 본초 : 선참 VI(24 → 28) · 매화검 절기 : 섬무(3 → 4) · 창룡파천검 : 일매낙화 천비인적(8 → 9) · 창룡파천검 : 승천(9 → 18) · 화중군자 VI(9 → 19) / 조각순 17 → 18 · 아코디언 33단계(타일 66개) · 타일 탭 툴팁 `창룡파천검 : 만참 · 17→19 레벨 · 기운 6개, 조각 232개 · 현재 강화 대비(누적) 6 · 232`(left 8 · right 166 · top 273 · bottom 433 · 바깥 클릭 닫힘) · 스크린샷 `browser/v188-live-m390-dakko-hexa.png` · `v188-live-m390-dakko-hexa-piece.png` · `v188-live-m390-hexa-tooltip.png`.
  - 타직업 — `버중땐`(카데나) 기운순 1순위 서먼 커팅 시미터 VI/… · 64단계 / 조각순 전환 확인 · `희동쌤`(루미너스) 1순위 헥사스탯4 떡작(0 → 20) · 72단계 · 스크린샷 `browser/v188-live-m390-job-other.png`.
  - 육성 탭 — 사냥 도구 & 도핑 체크(top 147) → 경험치 효율 아코디언(top 976) → 육성 루트(top 1060) 순서 · `.c5t-cap-i` computed `background rgba(0,0,0,0)` · `color rgb(152,160,179)` · `border-radius 0px` · 스크린샷 `browser/v188-live-m390-road-eeacc-pos.png`.

## v187 (2026-12-21 KST · 육성 탭 「경험치 효율」 아코디언 — 뢰잔 Lv.276 · 다꺼 Lv.293 실시간 계산 · 0% 오차)

- **🧮 육성 탭 맨 위 「경험치 효율」 아코디언 (`c5_tab_road.js` `EE_LV`·`eeBuffs`·`eeEventBonus`·`eeHunt`·`eeAccordionHtml` · `index.html` `.ee*` CSS · `c5_icons.js` `C5_ICONS.expeff`)** — 사용자 컨펌 시안(`work_exp_preview/`) 그대로 **기존 `사냥 도구 & 도핑 체크` · `추천 사냥터(야누스 배치도)` · `육성 로드맵` 위에 별도 아코디언**으로 추가했어요(기본 접힘 · 눌러서 펼침 · `details`/`summary`). `자세히 보기`·`계산기 바로가기` 버튼은 넣지 않았어요.
  - **순서 고정**: ① 사냥 1소재 (30분) → ② 몬스터파크(`기본 | 일요일 | 스페셜`) → ③ 에픽던전(`기본 | 4배 | 8배`) → ④ VIP 사우나 → ⑤ 농장형 컨텐츠(황금 딸기 · 블루 · 메카 · 크림슨 베리) → ⑥ 상급 EXP 교환권 → 하단 안내 박스(도핑 기준 +285% · 캐릭터 추가 경험치 내역).
  - **1번 사냥 1소재 심플 한 줄**: 사냥터 상세 카드(지역·몹 Lv·어센틱·야누스) 없이 `사냥 1소재 (30분)` — **1.69%** 한 줄만 표시하고, 아래에 `기본 0.264% × 6.40배 (도핑 +285% + 뢰잔 +255%)` 한 줄만 붙였어요. 계산은 기존 추천 사냥터 랭킹(`granRecListHtml`)과 같은 1순위 맵(뢰잔 `빛이 약한 여름 4`) · 30분 마릿수 = 젠×240 · 몹 경험치 × 렙차 보정(`granDiffMul`) ÷ `DK.expNeed(lv)`로 뽑아요.
  - **레벨 200~300 실측 표 `EE_LV`**(mapleroad.kr 경험치 효율 계산기 1.2.422 · 2026-12-21 갱신본 · 레벨별 `/lib/exp_calculator` 101레벨 수집): 몬파 던전 17종(여로~탈라하트 · 200/210/220/225/230/235/240/245/250/255/260/265/270/275/280/285/290 전환) · 에픽던전 4종(하이마운틴 260·앵글러컴퍼니 270·악몽선경 280·아우룸레기스 290 미만은 `획득 불가`) · VIP 사우나 1h/30분 · 농장 4종(황금 딸기는 260 미만 · 블루 260+ · 메카·크림슨 280+ · 미사용 레벨은 `사용불가`/`최대 레벨 초과`) · 상급 EXP 100개/1,000개(260 미만 `사용불가`).
  - **탭 전환**: 몬스터파크 `기본=100% · 일요일=150%(+50%) · 스페셜=400%(+300%)` × `(100+이벤트 보너스)%` × 2회/7회, 에픽던전 `기본 1배 · 4배 총 5배 · 8배 총 9배`. JS 위임 클릭으로 `.on` 전환(선택 상태 유지 · 아코디언 열림 상태 `toggle` 캡처로 유지).
  - **인게임 아이콘 전부 포함**: `c5_icons.js` 끝에 `C5_ICONS.expeff`(exp · 섹션 5종 · 몬파 17종 · 에픽 4종 · 베리 4종 · 도핑 5종 · 캐릭터 버프 14종)를 data URI로 번들(파일 추가 0 → 미니앱 80파일 한도 유지).
  - **캐릭터별 실시간 계산 (`app.py` · `functions/api/char.js` 에 `skill0`·`links` 추가)**: `/api/char`에서 0차 스킬(이벤트 스킬)·적용 링크 스킬·하이퍼스탯(현재 프리셋)·5차/코어 `쓸만한 홀리 심볼`(20+⌊레벨/2⌋, 30렙 35%)·착용 칭호 `추가 경험치 +N%`·`정령의 펜던트`(+30%)·`솔 야누스`(레벨별 10~100% 테이블)·유니온 공격대원/점령·유니온 아티팩트(일반 월드)·`엘프의 축복` 링크·어빌리티·경험치 부스트 링/혈맹의 반지·선인장 드링크 `획득 경험치`를 읽어요.
    - **몬스터파크 이벤트 보너스**: 0차 스킬 효과 문장에서 `몬스터파크 … 경험치 N%`를 파싱 → 뢰잔·다꺼 모두 `아르크스 특제 드링크 +30% · 러스티의 증기 엔진 +30% = +60%`(메이플로드 자동값 `flag_monster_park 60`과 동일 · **뢰잔 기본 1.9597%/2회 · 6.8589%/7회** · 일요일 2.5721%/9.0023% · 스페셜 5.6341%/19.7193%). 메이플로드가 자동값에서 빼고 있는 **윈터 파워업(몬스터파크 +25% · 획득 경험치 +10%)은 같은 기준으로 기본 제외**하고 `EE_CFG.mpWinter/huntWinter` 스위치로 바로 켤 수 있게 해 두었어요.
  - **실측 0% 오차**: 뢰잔(Lv.276 · 히어로 · 챌린저스 · EXP 패스) 하이퍼스탯 15Lv +10% · 쓸심 30Lv +35% · 칭호 `쑥쑥 새싹` +10% · 정령의 펜던트 +30% · 솔 야누스 +100% · 챌섭 1.5배 +50% · EXP 패스 +20% = **추가 +255%**, 도핑 +285% → **+540%(6.40배) · 1소재 1.69%**. 에픽던전 3.5518·5.3277 / 17.7590·26.6385 / 31.9662·47.9493, 사우나 4.7307·2.3654, 블루 베리 16.743, 상급 EXP 0.5285·5.285.
    - 다꺼(Lv.293 · 렌 · 엘리시움 일반 월드) 하이퍼스탯(2번 프리셋) +10% · 쓸심 +35% · 정령의 펜던트 +30% · 솔 야누스 +100% · 유니온 공격대원 +12% · 유니온 점령 +10% · 유니온 아티팩트 +4% · 엘프의 축복 +15% = **추가 +216%** → 도핑 포함 **+501%(6.01배)**. 몬파 탈라하트 0.1786·0.6250 / 0.2344·0.8203 / 0.5134·1.7968, 에픽던전 4종 0.1918·0.2877·0.3836·0.5755(4배 0.9590·1.4385·1.9180·2.8775 · 8배 1.7262·2.5893·3.4524·5.1795), 사우나 0.2555·0.1278, 블루·메카·크림슨 0.6577·1.7414·1.8754, 상급 EXP 0.0275·0.275.
  - **미등록·수동 레벨**: 캐릭터가 없으면 **기본 Lv.260 · 챌린저스 기준**(챌섭 1.5배 +50%만 적용 · 몬파 보너스 없음 → 4.3276%/2회 · 15.1466%/7회), 수동 레벨(Lv.276)이면 그 레벨·챌린저스 기준으로 동작해요. **하단 안내 박스**에 도핑 5종(+285%)과 현재 캐릭터 실제 추가 경험치 칩·합계·배수와 미적용 항목(챌섭 유니온·아티팩트 미연동 등)을 그대로 적었어요.
- **검증**: 신규 `tests/c5/v187_test.py` PASS · 기존 회귀 v142~v186 전부 0 FAIL · `render_test.py` report 168 / fail 0 / jserrors 0 · `dom_test.py` 실패 0 · `link_test.py` OK 35 / FAIL 0.
- **배포**: KOEYHNI/challengers `main` · `https://c5s.pages.dev/?v=187` · 미니앱 `8b74d7c7-4bd3-4383-a0eb-ce5e006b07c7`(저장값 유지) · 라이브 390×844 스크린샷 `browser/v187-live-m390-*.png`.

## v186 (2026-12-21 KST · 다꺼 렌 전투력·환산·헥사 교정 · 월드별 공식 아이콘 · 칭호 만료 일시 · 일반 월드 힐데 완전 숨김 · 스타포스·잠재 불가 부위 구분)

- **🧮 `다꺼`(`렌`) 전투력·환산·헥사 교정 (`core.js` · `app.py` · `functions/api/spec.js`)** — `IMG_4864` maplescouter 실측 **전투력 5억 4,932만 2,470 · 환산 99,357 · 헥사환산 93,024** 기준.
  - 원인: `/api/spec` 상위에 **`sets`·`hyper`가 빠져** CP36이 하이퍼 2번 프리셋과 칠흑 9·10셋 델타를 못 읽었고(4억 9,240만), `recon.sets`도 `set_option_full`이 아닌 현재 적용분만 담겨 있었어요. `app.py`·`functions/api/spec.js`에 상위 `sets`(전체 임계값)·`hyper`(프리셋 1~3)를 추가하고 `core.js` CP33/CP36이 `recon.hyper`·`recon.sets`({n,c,o})만 있어도 읽도록 보강했어요.
  - `CLASS_COEF_RECON['렌'] 1.0662 → 1.057631`, `HEXA_CLS_K_RECON['렌'] 0.980 → 1.00725`, `렌` RECON 전투력 잔차 보정 `0.982005274`(장착 프리셋과 다를 때만). 결과 **환산 99,357(오차 0.000%) · 헥사 93,025(+0.001%) · 전투력 5억 4,932만 2,470(오차 0%)**. 뢰잔·버중땐·끄므늑·걔보우·희동쌤 등 타 직업 앵커는 변화 0.
- **🌐 월드별 실제 월드 아이콘 (`c5_tab_dash.js` `WORLD_ICON_DATA`·`worldIconSrc` · `assets/world-*.png`)** — `IMG_4863` `다꺼`(`엘리시움@매화`) 옆에 챌린저스 로고가 나오던 하드코딩을 제거했어요.
  - 메이플 전 월드(스카니아·베라·루나·제니스·크로아·유니온·엘리시움·이노시스·레드·오로라·아케인·노바·에오스·핼리오스·리부트·리부트2)의 공식 월드 아이콘을 `assets/world-*.png`(예: `world-elysium.png`)에 저장하고, 미니앱 80파일 한도 때문에 같은 원본을 `c5_tab_dash.js`에 데이터 URI로 번들했어요. `챌린저스(1~4)`만 `assets/challengers-logo.png`를 써요. 미확인 월드는 로고를 대신 쓰지 않고 아이콘을 비워 둬요.
- **⏳ 칭호 옵션 만료 일시 (`app.py` `_title_item` · `functions/api/char.js` `titleItem` · `c5_gh_nexon.js` `titleItem` · `c5_tab_dash.js` `eqTitleExpireText`)** — `IMG_4866`·`IMG_4867` «이거칭호기간도출력가능?» «이렇게» «위치도저기» «월드내사용저런건넣지말고» «모든칭호에다적용».
  - 넥슨 `item-equipment`의 `title`·`title_preset1~3`에서 **`date_option_expire` 우선 / `date_expire` 폴백**을 추출해 `items`·`presets` 모든 칭호 행에 포함하고, 장비 상세 모달(`eqTooltipHtml`)의 **제목 바로 아래(아이콘 위)** 에 `2026년 12월 26일 17시 30분까지 사용가능` 형식으로 표시해요. 지난 날짜는 `옵션 적용 기간 만료`로 표시하고, `월드 내 나의 캐릭터 간 이동만 가능` 문구는 넣지 않아요. 캐시도 `CACHE_VER ch5-v14` · `/__ch5_cache/v9/char`로 올렸어요.
- **🙈 일반 월드 힐데 완전 숨김 + 결정석 12/12 벨로나 (`c5_tab_dash.js` `WEEKLY_CRYSTAL` · `c5_tab_rest.js`)** — `IMG_4868` «일반월드시» «힐데부분은이상하게나오는데» «아예안나오게해».
  - `다꺼`의 12/12 결정석에서 12번째 **`벨로나`**가 `WEEKLY_CRYSTAL`에 빠져 빈 `✓` 1칸으로 보였어요. `"벨로나": 1`을 추가해 아이콘 12개·`12/12`·`(1인 기준 · 12마리 · 다 잡았을 때)`·총 약 **35.4억 메소**(벨로나 이지 3억 9,600만 포함)로 바로잡았어요.
  - 일반 월드(`generalWorld === true`)에서는 현황판·전 탭 렌더에 힐데 문구·초상화·`+1`칸·구분자·게이트 체크가 0건이에요. `C5_CALC` 미로딩 폴백 문구에도 힐데 이름이 새지 않게 막았어요.
- **⭐ 스타포스·잠재 불가 부위 구분 (`c5_calc.js` `priceCanStarforceName`·`priceCanPotentialName`·`priceSpecOptions`·`buildEventUpgradeUnits`·`isFilteredByJobOrEquip`)** — `IMG_4869` «미분은 스타포스강화가안되는데» «창뱃도임» «보조무기는 아스트라 보조무기는 가능이야» «아스트라아니여도방패류도되는거있을거임» «그런거잘체크해서 로직변경해라».
  - **스타포스 불가** 부위인 엠블렘(`미트라의 분노` 등)·뱃지(`창세의 뱃지`)·포켓(`저주받은 마도서`)·일반 보조무기는 **`0성` 고정 · 강화비 `sfEok 0`**으로 계산하고 `18성`/`22성` 문구가 붙지 않아요. 뱃지·포켓은 잠재도 불가라 잠재 옵션 후보를 만들지 않아요. **아스트라 보조무기·실제 방패류(데이모스/피어리스/터미너스/루인 포스 실드 등)·듀얼블레이드 블레이드**는 18·22성과 스타포스 비용을 그대로 계산하고, 샤타포스 직작 후보에도 포함해요.
  - 이미 레전드리 `미트라의 분노`를 착용 중이면 같은 엠블렘의 `0성 유니크 2줄` 등 하위·동급 잠재와 스타포스 0 차이는 `isFilteredByJobOrEquip`에서 제외돼요.
- **검증**: 신규 `tests/c5/v186_test.py` **56 PASS · 0 FAIL** · 기존 회귀 v142~v185 전부 0 FAIL · `render_test.py` report 168 / fail 0 / jserrors 0 · `dom_test.py` 실패 0 · `link_test.py` OK 35 / FAIL 0.
- **배포**: KOEYHNI/challengers `main` `7a8d04b`→`54ae9bc` 푸시 → `https://c5s.pages.dev/?v=186` (`?v=186` 26곳 · `?v=185` 0곳 · `core.js?v=186` 에 `1.057631`·`1.00725`·`0.982005274` · `c5_tab_dash.js?v=186` 에 `WORLD_ICON_DATA`·`벨로나`·`c5d-eqt-expire` · `assets/world-elysium.png` 200) · 미니앱 `8b74d7c7-4bd3-4383-a0eb-ce5e006b07c7` 업데이트(백엔드 `GET api/load` 200 · `api/char` `date_option_expire` 반환 · `api/spec` 상위 `sets`·`hyper` 반환 · **저장값 11개 유지** · 페이지+79파일).
- **라이브 검증(390×844 · Playwright · JS 오류 0 · 문서 sw 390 = cw 390)** (`work_v186/live186.json`):
  - `다꺼` 현황판 — 엘리시움 실제 월드 아이콘(data URI · `alt="엘리시움"` · 챌린저스 로고 아님) · 전투력 **5억 4,932만** · 환산 **99,357**(추정) · 헥사 **93,025**(추정) · 일반 월드 힐데 문구 0건 · 스크린샷 `browser/v186-live-m390-dakko-top.png`.
  - 주간 결정석 — 12칸 모두 portrait(빈 `✓` 0칸) · `12/12` · `총 약 35.4억 메소 (1인 기준 · 12마리 · 다 잡았을 때)` · `data-crytot="3538800000"` · 스크린샷 `browser/v186-live-m390-crystal-12.png`.
  - 칭호 모달 — `MYSTERY SPELL` 제목 바로 아래(아이콘 위) `2026년 12월 26일 17시 30분까지 사용가능` · `월드 내 나의 캐릭터 간 이동만 가능` 문구 없음 · 스크린샷 `browser/v186-live-m390-title-expire.png`.
  - 아이템 탭 — 추천 45개 전체 펼침에도 `미트라` 0건(착용 레전드리 엠블렘의 하위 잠재 제외) · 일반 월드 힐데 0건 · 스크린샷 `browser/v186-live-m390-item-mitra-absent.png` (라이브 시세 스냅샷 150줄에 아스트라가 없어 아스트라 행은 픽스처 검증으로 확인 — 아스트라·실드·블레이드 18/22성 허용, 샤타 직작 후보 포함).

## v185 (2026-12-21 KST · 히어로 6차 강화 순서 뢰잔 실측 최신화 · 타일 탭 플로팅 툴팁 · 헥사스탯3 떡작 (주보크) 0→20 비용)

- **🔥 히어로 6차 강화 순서 최신화 (`c5_hero.js` `C5_HERO.hexaScouter`)** — 사용자 지시 «다른직업군 헥사순서도 점검해틀리면바꿔» → «히어로먼저 적용해 빠르개».
  - 기존 `2026-12-16` 스냅샷(다른 캐릭터 `히어로댤렘`, 헥사스탯1 떡작, 74단계)을 **`뢰잔` 최신 실측**(`https://maplescouter.com/ko/hexa?name=뢰잔&preset=00000`, 2026-12-21)으로 교체했어요. 12조합(조각·기운 × 현재 강화·초기화 후·강코 30렙 × 일반 보스·카링) 전부 1:1로 옮겼어요.
  - **기운 기준(현 강화 · 일반 보스)** 65단계: `레이징 블로우 VI 9→18` → `헥사스탯3 떡작 (주보크)` → `레이징 블로우 VI 18→19` → `오라 블레이드 VI 1→7` → `레이지 업라이징 VI 7→9` → `스피릿 칼리버 1→4` → `인사이징 7→9` → `블리츠 실드 VI 0→1` …
  - **조각 기준(현 강화 · 일반 보스)** 161단계: `오라 블레이드 VI 1→2` → `레이지 업라이징 VI 7→9(+)` → `오라 블레이드 VI 2→3` → `레이징 블로우 VI 9→14` → `인사이징 7→8` → `레이징 블로우 VI 14→15` … → `레이지 익스플로젼 1→2` → `블리츠 실드 VI 0→1` …
  - `hexaScouter.cur`(현재 코어 레벨: 레이징 블로우 9 · 레이지 업라이징 7 · 오라 1 · 인사이징 7 · 헥사스탯3 0 등) 추가 → `hxSteps` 가 `reset`(초기화 후) 조합도 고르고, `hxCosts` 가 현재 강화·강코 30렙이면 `X.cur`에서 시작해요.
  - 헥사스탯 코어를 `헥사스탯1 떡작` → **`헥사스탯3 떡작 (주보크)`**(maplescouter 실측 표기 그대로 · 무엇을 찍는지 포함)로 바꾸고, `tables.hexastat`(0→20 = 기운 15 · 조각 674)을 넣어 **`헥사스탯3 0→20 레벨`**의 실제 기운·조각 비용이 나와요. `coreLabel` 이 괄호 표기를 지우지 않게 고쳤어요.
  - `heroSixthInner` 1~6순위가 dim(흐림) 우선으로 순서를 바꾸던 버그를 고쳐 **환산주스탯 순서 그대로** 골라요. 뢰잔 **기운순 1순위 `레이징 블로우 VI (내 9 → 18)` — 이번 단계 기운 21 · 조각 560(누적 동일)**, 2순위 `헥사스탯3 떡작 (주보크) (0 → 20)` — 기운 15 · 조각 674(누적 기운 36 · 조각 1,234), **조각순 1순위 `오라 블레이드 VI (내 1 → 2)`** — 기운 1 · 조각 15.
- **🖤 타일 탭 플로팅 툴팁 (`c5_tab_dash.js` `hxTipData`·`hxTipHTML`·`hxTipShow`·`hxTipHide`·CSS)** — `IMG_4861`·`IMG_4862` «툴팁도되야한다» «헥사스텟은 뭐찍는지저렇게나와야함».
  - 타일을 탭하면 검은 팝오버(`#c5hx-tip` · `.c5hx-tip`, `position:fixed`, `z-index:9999`, `max-width:min(300px,calc(100vw - 16px))`)가 떠요: ① 코어명 ② 레벨 구간(`9→18 레벨` · `헥사스탯3 0→20 레벨`) ③ 이번 단계 `기운 N개, 조각 M개 필요` ④ `현재 강화 대비(누적)` 기운·조각.
  - 390px 모바일 기준 좌우 8px 클램핑(화면 밖으로 안 나감) · 타일 위 공간이 없으면 아래로 · 바깥 영역 클릭/닫기(✕)/같은 타일 재탭 시 닫힘. 히어로·타직업 아코디언 모두 같은 툴팁을 써요.
  - `hxSelBox` 의 잘못된 `조각·기운 대신 메소로 강화하는 코어` 문구를 없애고 `기운·조각 비용 정보가 없어요` 로 바꿨어요. 타직업(`C5_JOBS_HEXA`)에도 `hexaTbFor` 로 유형별 비용표(`master`·`reinforce`·`skill12`/`skill3`·`common2`/`common3`)를 연결해 기운·조각과 누적 비용이 계산돼요. `C5HX_TIP`·`C5HX_TIPDATA`·`C5HX_TIPAT` 테스트용 노출.
- **검증**: 신규 `tests/c5/v185_test.py` **58 PASS · 0 FAIL** · v142~v184 전부 0 FAIL · `render_test.py` report 168 / fail 0 / jserrors 0 · `dom_test.py` 실패 0 · `link_test.py` OK 35 / FAIL 0. (v173 «헥사스탯 열린 캐릭 met» 기대값은 v185 헥사스탯3 0→20 기준으로, v184 «74단계» 는 65단계로 갱신했어요)
- **배포**: KOEYHNI/challengers `main` `dea672a`→`e180c1e` 푸시 → `https://c5s.pages.dev/?v=185` (`?v=185` 26곳 · `?v=184` 0곳 · `c5_hero.js?v=185` 에 `헥사스탯3 떡작 (주보크)` · `c5_tab_dash.js?v=185` 에 `C5HX_TIPAT` 포함) · 미니앱 `8b74d7c7-4bd3-4383-a0eb-ce5e006b07c7` 업데이트(백엔드 `GET api/load` 200 · **저장값 11개 유지**).
- **라이브 검증(390×844 · Playwright · JS 오류 0 · 문서 sw 390 = cw 390)** (`work_v185/live185.json`):
  - 히어로 `뢰잔` — 기운순 1~6순위 `레이징 블로우 VI`(내 10 → 18 · 라이브 API 가 22:40 캡처 뒤 Lv.10 으로 올라 표시) · `헥사스탯3 떡작 (주보크)`(0 → 20) · `오라 블레이드 VI/퓨리어스 엣지`(내 1 → 7) · `레이지 업라이징 VI`(7 → 9) · `스피릿 칼리버`(1 → 4) · `인사이징 VI/파이널 어택 VI/발할라 VI`(7 → 9), 조각순 클릭 시 1순위 `오라 블레이드 VI/퓨리어스 엣지`(내 1 → 2), 아코디언 기운 65단계 · 스크린샷 `browser/v185-live-m390-hero-hexa.png` · `browser/v185-live-m390-hero-hexa-piece.png`.
  - 타일 탭 툴팁 `#c5hx-tip` — `헥사스탯3 떡작 (주보크)` / `헥사스탯3 0→20 레벨` / `기운 15개, 조각 674개 필요` / `현재 강화 대비(누적) 기운 36개, 조각 1,234개 필요` (fixed · z 9999 · rgb(10,10,11) · 178×160) · 390 뷰포트 안(left 20 · right 198 · top 273 · bottom 433), 오른쪽 끝 6열 타일은 right 382 로 클램핑 · 바깥 클릭·✕·재탭 모두 닫힘 · 스크린샷 `browser/v185-live-m390-hexa-tooltip.png`.

## v184 (2026-12-21 KST · 카데나 RECON 계수 교정 · 6차 코어 기운순/조각순 알약 토글 · 상단 검색 줄 36px·탭 44px 간격 균형)

- **🧮 카데나 RECON 계수 교정 (`core.js` `CLASS_COEF_RECON['카데나']` · `HEXA_CLS_K_RECON['카데나']`)**: 사용자가 비교한 `버중땐`(카데나 · Lv.280 · 챌린저스)의 `maplescouter` 380 실측과 앱 수치가 어긋나 «ㅇㅇ» 로 0%대 교정에 동의했어요.
  - v183 계수 `CLASS_COEF_RECON['카데나'] 1.0398` · `HEXA_CLS_K_RECON['카데나'] 1.165` 는 브리프 작성 시점(`전투력 165,878,631`)에서 환산 59,198(+3.44%) · 헥사환산 48,202(+4.65%)(maplescouter 57,227 · 46,059)로 높았어요.
  - 작업 중 `버중땐` API가 갱신돼 **22:10 현재 전투력 182,902,756**(hyper 3 · equip 2)이었고, 같은 시점 `maplescouter` 380 실측은 **환산 59,357 · 헥사환산 47,857**, v183 앱은 **60,566(+2.04%) · 49,315(+3.05%)** 였어요. 라이브 검증이 가능한 현재 짝(API 스펙 픽스처 `tests/c5/v184_beojungttaen_spec.json`)에 맞췄어요.
  - 변경: `CLASS_COEF_RECON['카데나'] 1.0398 → 1.0190` · `HEXA_CLS_K_RECON['카데나'] 1.165 → 1.221`. 버중땐 계산 **환산 59,354**(−0.005%) · **헥사환산 47,854**(−0.006%) · 헥사컷 47,551 · 보스300 59,893 · 헥사300 48,305 · reconOn True · 표시 전투력 182,902,756.
  - 스탯창 경로(`CLASS_COEF` · `HEXA_CLS_K`)와 타 직업 RECON 계수 · `NONHERO_FIT_R` · `HEXA_CLS_K_LOW_RECON` 은 그대로예요. 타 직업 148표본·앵커 뢰잔(43,794 · 35,400 · 헥사컷 35,176 · 44,345 · 35,803) · 끄므늑(34,679 · 26,039 · 26,039 · 34,984 · 26,394) · 걔보우(59,045 · 46,518) · 다꺼(100,162 · 93,978) · 희동쌤(30,856 · 22,823) 은 v183 대비 **변화 0** 이에요.
  - 152표본(RECON-on) 통계: 일반 sd **4.60%** · rms 4.60% · ±10% 97.4% · 최대 11.52% / 헥사 sd **6.11%** · rms 6.16% · ±10% 92.8% · 최대 31.29% / 보스300 sd 4.55% · 최대 11.53% / 헥사300 sd 5.93% · 최대 29.28% (v183 4.58 / 6.10 / 4.53 / 5.91 에서 0.02%p 내외 변동).
  - 기존 카데나 표본 4명 잔차(v184): RetroC 74,067 · 63,330(−3.53% · −5.69%) · 람쥐레퀴엠 52,717 · 44,228(+0.40% · +2.52%) · 바붕 130,104 · 131,404(−6.40% · −5.46%) · 붐백 135,520 · 136,873(−0.25% · +0.75%). 버중땐 기준 교정이라 기존 4표본 평균은 약 −2.5%(v183 −0.45%)로 내려갔어요.
- **💊 `🔥 지금 강화해야 할 6차 코어` 기운순/조각순 알약 세그먼트 토글 (`c5_tab_dash.js` `sixEffSeg` · `heroSixthInner` · `renderJobGeneric` · `hxBind` · `hxRepaint` · CSS)** — `IMG_4859` «기운기준 조각기준선택할수있게바꿔줘» · `IMG_4860` «이거 아래처럼» · «기운순/조각순».
  - 우측 상단 정적 배지 `솔 에르다 기운 기준` 을 `기운순` / `조각순` 알약 세그먼트(`.c5e-segwrap` + `.c5e-sg` 와 같은 검빨 캡슐 트랙·빨간 알약·글자 정중앙 · 총 높이 24px · `#app .c5d-sixseg .c5e-sg` 로 20px 덮어쓰기)로 교체했어요. 기본값은 기존 규칙대로 솔 에르다 기운(`eff:"M"`, `effSet` 없음)이고, 누르면 `eff:"M"/"P"` · `effSet:true` · `sel:-1` 로 저장돼요.
  - 타직업(C5_JOBS_HEXA) `① 다음에 올릴 6차 코어 · 강화 순서` 카드(`#c5d-six-job`)에도 같은 토글을 붙였어요. `hxBind` 스코프 판정에 `#c5d-six-job` 을 넣고, `hxRepaint("job")` 은 `renderJob(_lastJobCtx)` 로 ① 카드를 다시 그리며 펼쳐 둔 `details.c5hxj-fold` 열림 상태를 그대로 되살려요.
  - 양방향 동기화: 히어로(뢰잔) `지금 강화해야 할 6차 코어` ↔ `6차 강화 순서 추천` 아코디언(`hxState("hero")`). 기운순 1~6순위(헥사스탯 1·레이지 업라이징·레이징 블로우·오라 블레이드·스피릿 칼리버·인사이징) → 조각순 클릭 시 1~6순위·안내 문구(솔 에르다 조각을 아끼는) · 아코디언 기준(74단계) 모두 함께 바뀌고, 아코디언에서 되돌리면 상단 토글·순위도 복귀해요. 타직업(버중땐 · 카데나)도 ① 카드 ↔ `6차 강화 순서 추천 (카데나)`(76단계 · `hxState("job")`) 양방향 동기화예요.
- **📏 상단 탭 44px 복귀 + 검색창·검색 버튼·수정 버튼 36px 슬림 (`index.html`)** — «메뉴버튼 높이줄인거 줄이지말고 키우는거로정렬해보자» · «검객창이랑검색수정버튼 아이콘높이도줄이자».
  - `@media(max-width:460px)` `html body .tab{min-height:36px}` → **`html body .tab{min-height:44px}`** (탭 6개 62.3×44px · `padding:8px 2px` · `align-items:center` · 활성 밑줄 `border-bottom` 2px `var(--acc)` · `.tabs{margin:1px auto 0}` 유지).
  - `.search{display:flex;align-items:center;...}` · `.go,.mbtn,.apibtn{min-height:36px;height:36px;padding-top:0;padding-bottom:0}` · `.nick{min-height:36px;height:36px;font-size:16px;padding:0 8px;line-height:1.2}` · 모바일 `#go,#mbtn{min-width:44px;min-height:36px}`. 검색 버튼·수정 버튼 svg 는 flex 정중앙(중심 y 67 = 버튼 중심 67).
  - 로컬 390×844 실측(`work_v184/local184.json`): 검색 줄 36px(검색창·검색·수정 모두 36px) · 탭 44px · 탭 글씨 위 98.84 / 아래 113.84 / 밑줄 위 128 · 검색창 하단(85)↔글씨 위 **13.84px** ≈ 글씨 아래↔밑줄 위 **14.16px** (차이 **0.31px** ≤ 1px) · 헤더 바닥 131.
- **검증**: 신규 `tests/c5/v184_test.py` **69 PASS · 0 FAIL** · v142~v183 전부 0 FAIL · `render_test.py` report 168 / fail 0 / jserrors 0 · `dom_test.py` 실패 0 · `link_test.py` OK 35 / FAIL 0.
- **배포**: KOEYHNI/challengers `main` `c48348f`→`f508c53` 푸시 → `https://c5s.pages.dev/?v=184` (`?v=184` 26곳 · `?v=183` 0곳 · `core.js?v=184` 에 `'카데나': 1.0190` · `'카데나': 1.221` · `c5_tab_dash.js?v=184` 에 `sixEffSeg` · `기운순` · `조각순` 포함) · 미니앱 `8b74d7c7-4bd3-4383-a0eb-ce5e006b07c7` 업데이트(백엔드 `GET api/load` 200 · **저장값 11개 유지**).
- **라이브 검증(390×844 · Playwright · JS 오류 0 · 문서 sw 390 = cw 390)** (`work_v184/live184.json`):
  - 히어로 `뢰잔` — 43,794 · 35,400 유지 · 6차 코어 알약 토글 `기운순`/`조각순` 106×24px(버튼 20px) · 기본 기운순 1~6순위(레이지 업라이징·레이징 블로우·오라 블레이드·스피릿 칼리버·인사이징·블리츠 실드) → 조각순 클릭 시 1~6순위·안내 문구·아코디언(74→184단계 · eff=P) 함께 변경 → 아코디언에서 기운 되돌리면 상단 토글·순위 복귀(아코디언 열림 유지) · 상단 탭 6개 44px · 검색창/검색 버튼/수정 버튼 36px · 검색창 하단(85)↔글씨 위(98.84) 13.84px ≈ 글씨 아래(113.84)↔밑줄 위(128) 14.16px(차이 0.31px) · 스크린샷 `browser/v184-live-m390-top.png` · `browser/v184-live-m390-job-hexa.png` · `browser/v184-live-m390-job-hexa-piece.png`.
  - `버중땐` — 라이브 API가 작업 중 Lv.280 86.32%→86.87% · hyper 2 · ability 2 · equip 1 로 바뀌어(자동 보스 P2 기준 전투력 1억 2,807만) 상단 **환산 53,849(추정) · 헥사 43,416(추정)** · 타직업 직업 탭 토글 `기운순`/`조각순` → 조각순에서 아코디언 eff=P(76→155단계) 동기화 · 스크린샷 `browser/v184-live-m390-beojungttaen.png`. 같은 22:10 스냅샷(`전투력 182,902,756`)에서의 maplescouter 59,357 · 47,857 일치는 픽스처 검증 **59,354 · 47,854**(−0.005% · −0.006%)이고, maplescouter 페이지는 22:30 현재에도 86.324% 스냅샷을 캐시 표시 중이에요.

## v183 (2026-12-21 KST · 상단 탭 위아래 간격 균형 — 탭 높이 36px · 검색창↔글씨 ≈ 글씨↔밑줄 ≈ 10px)

- **📏 상단 탭 위아래 간격 균형 (`index.html` `.tab` · `.tabs`)**: `IMG_4856` «메뉴현황판 글씨 밑에 밑줄이랑 위에 검색창이랑 간격 안 맞아 보이지 않아?» «고쳐 그냥».
  - 원인: 모바일 `html body .tab{min-height:44px}` 로 탭이 44px 이 되어, 글씨가 세로 가운데여도 검색창 하단↔글씨 위 **12.84px** 보다 글씨 아래↔빨간 밑줄 위 **14.16px** 이 1.32px 더 넓어 글씨가 위로 떠 보였어요.
  - `@media(max-width:460px)` 44px 묶음에서 `html body .tab` 을 분리해 `html body .tab{min-height:36px}` 로 낮추고(터치 44px 는 `.qchip`·`.c5d-calgo`·`.c5d-sun-go` 등 그대로), `.tabs` 윗여백을 `margin:1px auto 0` 로 1px 띄웠어요. `.tab{min-height:36px;padding-top:8px;padding-bottom:8px}` · `align-items:center` · 활성 밑줄 `.tab.on{border-bottom-color:var(--acc)}`(2px `border-bottom`) 는 그대로예요.
  - 로컬 390×844 실측: 탭 6개 각 62.3×**36px** · 검색창 하단 89 → 글씨 위 **98.84**(간격 **9.84px**) · 글씨 아래 **113.84** → 밑줄 위 **124**(간격 **10.16px**) · 두 간격 차이 **0.32px**(v182 12.84 vs 14.16 · 차이 1.32px).
- **검증**: 신규 `tests/c5/v183_test.py` **36 PASS · 0 FAIL** · v142~v182 전부 0 FAIL(v154 81 · v155 108 · v156 61 · v157 122 · v158 76 · v159 68 · v160 50 · v161 40 · v162 46 · v163 37 · v164 57 · v165 61 · v166 66 · v167 42 · v168 79 · v169 80 · v170 67 · v171 45 · v172 56 · v173 75 · v174 111 · v175 68 · v176 61 · v177 36 · v178 71 · v179 69 · v180 64 · v181 67 · v182 32 PASS) · `render_test.py` report 168 / fail 0 / jserrors 0 · `dom_test.py` 실패 0 · `link_test.py` OK 35 / FAIL 0.
- **배포**: KOEYHNI/challengers `main` `b083999`→`ae85f92` 푸시 → `https://c5s.pages.dev/?v=183` (`?v=183` 26곳 · `?v=182` 0곳 · `html body .tab{min-height:36px}` · `.tabs{...margin:1px auto 0}` 포함) · 미니앱 `8b74d7c7-4bd3-4383-a0eb-ce5e006b07c7` 업데이트(백엔드 `GET api/load` 200 · 351ms · **저장값 11개 유지** · 페이지+79개 파일).
- **라이브 검증(390×844 · Playwright · JS 오류 0 · 문서 sw 390 = cw 390)** (`work_v183/live183.json`): 상단 탭 6개 각 **62.3×36px** · `align-items:center` · padding `8px 2px` · `min-height:36px` · 검색창 하단(**89**) → 글씨 위(**98.84**) 간격 **9.84px** · 글씨 아래(**113.84**) → 빨간 밑줄 위(**124**) 간격 **10.16px** · 두 간격 차이 **0.31px**(v182 12.84 vs 14.16 · 1.32px) · 활성 밑줄 `border-bottom` 2px `rgb(218,39,39)` y 124–126(헤더 바닥 127) · `::after` none · `보스·해방` 탭 클릭 후에도 같은 위치에서 밑줄 이동 · 스크린샷 `browser/v183-live-m390-top.png`.

## v182 (2026-12-21 KST · 상단 탭 CSS v180 원복 — 밑줄 올리기(::after)·글씨 하단 정렬 모두 제거)

- **📏 상단 탭 바 v180 원래 CSS 로 완전 원복 (`index.html` `.tab` · `.tab.on`)**: 사용자 결정 «그냥 원래대로 돌리자».
  - v181 에서 추가한 `.tab.on::after`(top `calc(50% + 9px)` · 2px · `var(--acc)`) 올라간 밑줄 · `.tab{position:relative}` · `.tab.on{border-bottom-color:transparent}` 를 제거했어요.
  - v182 시안에서 시도한 `align-items:flex-end` · `padding:8px 2px 5px` 하단 정렬도 넣지 않았어요.
  - 최종은 v180 그대로: `.tab{flex:1 1 0;min-width:0;display:flex;align-items:center;justify-content:center; ... border-bottom:2px solid transparent; ... padding:9px 2px}` 세로 가운데 정렬 · `.tab.on{color:#fff;font-weight:800;border-bottom-color:var(--acc);background:transparent;box-shadow:none}` 헤더 바닥 2px 빨간 밑줄 · `@media(max-width:370px){.tab{font-size:12px;padding:9px 1px}}` · `.tab{min-height:36px;padding-top:8px;padding-bottom:8px}` · 44px 터치 영역(`html body .tab{min-height:44px}`) 유지. `index.html` 은 v180(`5ffc187` 시점)과 버전 문자열(`?v=180`→`?v=182`) 밖에 차이가 없어요.
  - 390×844 실측: 탭 6개 각 **62.3×44px** · 글씨 세로 가운데(textTop **101.84** · textBottom **116.84**) · 활성 밑줄은 헤더 바닥 `border-bottom` 2px `rgb(218,39,39)` y **131–133**(topbar 하단 134) · 글씨 아래→밑줄 위 간격 **14.16px** · `::after` content none — v180/v181 이전과 동일.
- **검증**: 신규 `tests/c5/v182_test.py` **32 PASS · 0 FAIL** · v142~v181 전부 0 FAIL · `render_test.py` report 168 / fail 0 / jserrors 0 · `dom_test.py` 실패 0 · `link_test.py` OK 35 / FAIL 0.
- **배포**: KOEYHNI/challengers `main` `b7c01e1`→`ca83478` 푸시 → `https://c5s.pages.dev/?v=182` (`?v=182` 26곳 · `?v=181`/`?v=180` 0곳 · `.tab.on::after` 0건 · `.tab{...align-items:center...}` 포함) · 미니앱 `8b74d7c7-4bd3-4383-a0eb-ce5e006b07c7` 업데이트(백엔드 `GET api/load` 200 · 283ms · **저장값 11개 유지**).
- **라이브 검증(390×844 · Playwright · JS 오류 0 · 문서 sw 390 = cw 390)** (`work_v182/live182.json`): 상단 탭 6개 각 **62.3×44px** · `align-items:center` · padding `8px 2px` · `position:static` · 글씨 세로 가운데(textTop **101.84** · textBottom **116.84**) · 활성 밑줄은 헤더 바닥 `border-bottom` 2px `rgb(218,39,39)` y **131–133**(topbar 하단 134) · 글씨 아래→밑줄 위 간격 **14.16px** · `::after` content none · `보스·해방` 탭 클릭 후에도 같은 위치에서 빨간 밑줄 이동 확인 · 스크린샷 `browser/v182-live-m390-top.png`.

## v181 (2026-12-21 KST · 전직업 RECON 통합(재적합 계수) · 제논 저스펙 RECON 보존 · 상단 탭 메뉴 밑줄 간격 바짝)

- **🧮 전직업 RECON 통합 (`core.js` · 근거 `/workspace/work_recon2/core_recon_alljob.js`)**: `state.data.recon` 이 있으면 레테를 빼고 전 직업 RECON-on(`if (state.data && state.data.recon && cls !== '레테') `) 으로 계산해요. v180 의 히어로 전용 제한을 풀고, 149표본(아침 감사 상태 정렬) + 끄므늑 · 걔보우 = 151표본 · 46직업으로 다시 적합한 RECON 전용 계수를 써요.
  - **재적합 계수 (RECON 경로 전용 · 스탯창 경로와 분리)**: `NONHERO_FIT_R` (데미지 · 보스뎀 · 시드링 로그항 + 저스펙 제논 항) · `CLASS_COEF_RECON` (49키 = 48직업 + 듀얼 별칭; 히어로 1.1622 · 레테 0.7342 유지) · `HEXA_CLS_K_RECON` (48키; 히어로 1.011 고정) · `HEXA_CLS_K_LOW_RECON['제논'] = 1.34744` · `nonHeroBoss300MultR` (서버 · 헥사 4갈래 ln(d300/d380) 1차). 기존 `CLASS_COEF` · `NONHERO_FIT` · `NONHERO_LOW` · `HEXA_CLS_K` · `HEXA_CLS_K_LOW` · `nonHeroBoss300Mult` 는 스탯창 경로 그대로 남아요.
  - **엔진 보강**: 스탯창에서 무기상수 동적 역산(`_kw` 1.0~2.0, 밖이면 1.44 폴백 · 데몬어벤져 0.3785) · 마법사(INT)는 `마력` · `magTotal` 에 `magPct` 반영 · 제논(3스탯 목록 · 컨버전 스타포스 10성당 +7 최대 100성) · 데몬어벤져(HP 환산 주스탯 `pureHP=90·lv+554` · 컨버전 스타포스 구간 보정 최대 410성) · 스탯 문장 정규식 보강(ACTIVE_HINT `'MP '` 제거 · 방어율 무시 이중집계 분리 · 최종뎀 `의` 접두 가드 · `그란디스 여신의 축복` 카이저 전용) . 고친 정규식으로 히어로 컴뱃 마스터리 방무 이중집계가 사라져 RECON이 v179와 같은 43,794로 복원돼요.
  - **제논 저스펙(끄므늑) RECON 보존 (`xenLowR` · `state._xenLow` · `hexaCut` · `c5_spec.js`)**: RECON 전직업 전환으로 끄므늑도 `reconOn=True` 가 되면서 v180 에서 맞춘 보스컷 요구치가 `RECON_REQ_FIX`(뢰잔용)로 바뀌어 17타일이 −5~−162%p 틀어지는 회귀를 막았어요. RECON 제논 저스펙(`dx < −1.6`)은 `state._xenLow` 를 켜 `XENON_LOW_CUT_FIX` 를 우선(`bossCutRows` 는 `xReq` 우선 · `c5_spec.js` `EXTRA_CUTS` 도 `xenReq` 우선)하고, `hexaCut` 는 cutK 를 빼고 표시 헥사 그대로(26,039) · `XENON_LOW_B300H` 적용(헥사300 26,394). 결과 끄므늑: 일반 **34,679**(사이트 34,682 −0.01%) · 헥사 **26,039**(26,041 −0.01%) · 헥사컷 **26,039** · 보스300 **34,984**(34,942 +0.12%) · 헥사300 **26,394**(26,365 +0.11%) · `IMG_4850` 보이는 17타일 17/17(최대 오차 **0.08%p**, 하드 스우 757.01% · 노말 더스크 1000% 이상 제외).
  - **v180 보존**: `hexaCoreRows` 의 솔 야누스 lv0 → 6차 스킬 레벨 보정을 되살리고(패치안에 빠져 있던 것 복원) `solJanusSkillLv` · `janusOverrideApplied` · 히어로 `×0.996930` · `RECON_FIT` 그대로. `window.__SPEC_DBG` 디버그 전역은 뺐어요.
  - **검증**: 하이브리드 149 + 앵커 3 = **152표본 RECON-on** 일반 sd **4.58%** · rms 4.59% · ±10% 97.4% · 최대 11.52%(제로를또하냐) · 헥사 sd **6.10%** · ±10% 92.8% · 최대 31.29%(잡초참외) · 보스300 sd 4.53% · 최대 11.53% · 헥사300 sd 5.91% · 최대 29.28%(v180 같은 152표본 일반 sd 5.11% · 최대 13.9% · 헥사 sd 6.64% · 최대 32.9% 대비 개선). `work/conv_audit_1..9` 149표본(recon 없음 · 스탯창 경로)은 v180과 동일: 일반 rms 5.06%(±10% 95.3% · −10.9~+13.9%) · 헥사 rms 6.61% · 헥사/일반 rms 3.20%. 앵커: 뢰잔 **43,794 · 35,400 · 헥사컷 35,176 · 44,345 · 35,803** 유지 · 걔보우 59,045/46,518(사이트 62,549/49,567 −5.6/−6.2%) · 다꺼 100,162/93,978(99,357/93,024 +0.8/+1.0%) · 희동쌤 30,856/22,823(32,257/22,704 −4.3/+0.5%).
- **📏 상단 탭 메뉴 글자 ↔ 빨간 밑줄 간격 바짝 (`index.html` `.tab` · `.tab.on::after`, `IMG_4855` «메뉴버튼 밑줄이랑 좀더붙혀 너무띄어있음»)**: 44px 터치 영역(`html body .tab{min-height:44px}`)은 그대로 두고, 활성 밑줄을 `border-bottom` 대신 `position:absolute` `::after`(`top:calc(50% + 9px);height:2px;left:0;right:0;background:var(--acc)`)로 글자 바로 아래에 붙였어요. `.tab{position:relative}` 추가 · `.tab.on{border-bottom-color:transparent}`. 390px 실측 글자 아래→밑줄 위 간격이 14.16px → 약 **2.2px** 로 줄고, 탭 높이 44px · 6개 탭 가로 정렬 · 버튼 폭은 그대로예요.
- **검증**: 신규 `tests/c5/v181_test.py` PASS · 0 FAIL · v142~v180 · `render_test.py` · `dom_test.py` · `link_test.py` 전부 0 FAIL.
- **배포**: KOEYHNI/challengers `main` `5ffc187`→`6d1485c` 푸시 → `https://c5s.pages.dev/?v=181` (`?v=181` 26곳 · `?v=180` 0곳 · `core.js?v=181` 에 `CLASS_COEF_RECON`·`xenLowR` 포함 · `__SPEC_DBG` 0건) · 미니앱 `8b74d7c7-4bd3-4383-a0eb-ce5e006b07c7` 업데이트(백엔드 `GET api/load` 200 · 261ms · **저장값 11개 유지**).
- **라이브 검증(390×844 · Playwright · JS 오류 0 · 문서 sw 390 = cw 390)** (`work_recon2/live181.json`):
  - 상단 탭 — 6개 탭 각 62.3×**44px**(`min-height:44px` 그대로) · 활성 밑줄 `::after` `top:30px` · **2px** · `rgb(218,39,39)` · 글자 아래→밑줄 위 간격 **2.16px**(v180 14.16px) · 스크린샷 `browser/v181-live-m390-raejan-top.png` · `browser/v181-live-m390-kk-boss.png`(보스·해방 탭 활성 밑줄 포함).
  - 끄므늑 — 라이브 `/api/spec` 로 reconOn **true** · xenLow **true** · 환산 **34,679** · 헥사 **26,039** · 헥사컷 26,039 · 보스300 34,984 · 헥사300 **26,394** · 보이는 타일 17장(24.13% ~ 757.01%, 하드 스우 26,394 기준 757.01% · IMG_4850 과 최대 0.08%p) · 스크린샷 `browser/v181-live-m390-kk-boss.png`.
  - 뢰잔 — 43,794 · 35,400 · 헥사컷 35,176 · 44,345 · 35,803 · 20타일 유지(15.78% ~ 977.81%) · 스크린샷 `browser/v181-live-m390-raejan-boss.png`.
  - 희동쌤(루미너스) — 라이브 30,450 · 22,523 · 보스300 30,797 · 헥사300 22,800 · 타일 23장(최대 854.46%) — 스냅샷(30,856/22,823)과 소폭 다른 건 현재 장비/상태 차이 · 스크린샷 `browser/v181-live-m390-hwidong-top.png` · `browser/v181-live-m390-hwidong-boss.png`.
  - 걔보우(보우마스터) — 라이브 59,045 · 46,518 · 보스300 58,808 · 헥사300 46,330 · 타일 17장 · 스크린샷 `browser/v181-live-m390-gyaebow-top.png` · `browser/v181-live-m390-gyaebow-boss.png`.

## v180 (2026-12-21 KST · 전직업 RECON 히어로 전용 복원 · 솔 야누스 헥사 레벨 보정 · 제논 저스펙(끄므늑) 환산·헥사·보스컷 교정 · 보스·해방 탭 보스컷 배율 상단 이동 · 이번 주 스케줄러 잡은 보스 기본 접힘 아코디언)

- **🧮 RECON 은 히어로 전용으로 복원 (`core.js` `spec()`)** — `v176` RECON(순수 스탯 재구성)은 `뢰잔`(히어로) 실측으로만 캘리브레이션돼 있어요. `recon` 블록이 있는 새 `/api/spec` 30명에서 RECON-on 평균 −12.61%(sd 17.94%)로 벗어났던 것을, `state.data.recon && cls === '히어로'` 일 때만 켜도록 바꿔 비히어로는 149표본 검증 경로(character/stat 스탯창)로 되돌렸어요. `RECON_FIT` · `RECON_REQ_FIX` · `CLASS_FD_REF` 는 `reconOn`(히어로)에서만 적용돼요. 비히어로 fresh 35명 RECON-off 기준으로 복원.
- **🌙 솔 야누스 헥사 코어 레벨 보정 (`core.js` `solJanusSkillLv` · `janusOverrideApplied` · `hexaMultOf` · `hexaCoreRows` · `functions/api/char.js` · `app.py`)** — 넥슨 `character/hexamatrix` 가 `솔 야누스`를 `lv 0`으로 내려주는 경우(149표본 중 90명·뢰잔·끄므늑) 6차 스킬(`skills6` · `/api/spec` `recon.skills` grade 6)의 `솔 야누스` 레벨을 우선 사용해요. 계산은 `core.js` 가 하므로 `/api/spec` 페이로드(hexamatrix lv0 그대로)는 그대로 두고, `/api/char` `hexa.list`·`level_sum` 은 `char.js`·`app.py` 에서 보정해 캐시를 갱신했어요(`CACHE_PATH` `/v7/char`→`/v8/char` · `CACHE_VER` `ch5-v12`→`ch5-v13`). 히어로는 보정이 적용된 경우 손실 감소분(0.246%p)을 `×0.996930` 으로 되돌려 `뢰잔` 헥사환산 **35,400** · 헥사컷 **35,176** · 헥사300 **35,803** · 일반 **43,794** · 보스300 **44,345** 를 그대로 유지해요(보정 없는 옛 페이로드는 1.00502 그대로 → `v159` 뢰잔 43,621/34,844 불변).
- **🎯 `NONHERO_FIT` 저스펙(dx < −1.6) dx² 외삽 교정 (`core.js` `NONHERO_FIT` · `NONHERO_LOW` · `nonHeroFitMult`)** — dx < −1.6 에서 dx² 항 증가분의 40%를 덜어(`dxq2 = 2.56 + 0.6·(dx²−2.56)`) 저스펙 41표본으로 다시 맞춘 1·2차 보정(`d1 −0.0870`, `d2 0.1564`)을 더했어요. `dx ≥ −1.6`(고스펙 108표본)은 종전과 같고, 149표본 `work/conv_audit_1..9` 재검증: **일반 rms 5.06%**(평균 +0.06% · ±10% 95.3% · −10.9%~+13.9%) · 헥사 rms **6.61%** · 헥사/일반 rms **3.20%**(±5% 96.6%).
- **🔧 제논 저스펙(`끄므늑`) 환산 · 부분헥사 · 보스300 · 보스컷 교정 (`core.js` `XENON_LOW_FIT` · `HEXA_CLS_K_LOW` · `XENON_LOW_B300H` · `XENON_LOW_CUT_FIX` · `xenLow` · `c5_spec.js` `xenReq`)** — 제논 표본 4명이 모두 dx ≥ −1.09 라 저스펙 외삽이 과대였어요(끄므늑 dx −1.9933). `dx < −1.6` 제논에만 저스펙 기울기 `XENON_LOW_FIT 0.315607` · 부분헥사(코어 합 100 미만) 직업 배율 `HEXA_CLS_K_LOW['제논'] 1.308457` · 보스300 헥사 배율 `XENON_LOW_B300H 1.004544` 를 적용했어요. `maplescouter` 실측 대비: 일반 **34,682** · 헥사 **26,041** · 적용 헥사컷 **26,041** · 보스300 **34,967** · 헥사300 **26,365** (모두 반올림 단위 일치). `IMG_4850` 17개 타일은 `XENON_LOW_CUT_FIX`(17보스 요구 헥사환산 + `EXTRA_CUTS` 힐데 노멀 20,767·하드 40,599)로 표시 배율 17/17 일치(최대 오차 0.15%p · 보이는 타일 정확히 17장 — 노말 더스크는 1000% 이상 제외). `state._xenLow` 는 스탯창 경로 제논 저스펙에서만 켜져 다른 직업·고스펙 제논·149표본은 그대로예요.
- **⚖️ `보스·해방` 탭 — `보스컷 배율`(`보스컷 기준표`) 블록을 `목표 보스 루트` 위로 (`c5_tab_rest.js` `renderBoss`)**: 이번 주 스케줄러 → **보스컷 배율** → 목표 보스 루트 → 주차별 보스 일정 순서.
- **📁 `이번 주 스케줄러` 잡은 보스 목록 기본 접힘 아코디언 (`c5_tab_rest.js` `schedBody` · `toggleDetails` 4번째 cls · `.c5r-sched-acc` CSS)**: `IMG_4854` 기준 `12 / 12` + 초록 게이지 바까지 그대로 보이고, 게이지 바 바로 아래 «잡은 보스 N종 · 자동 판정 · 클리어 입력» 헤더를 누르면 보스 목록이 펼쳐지는 `<details class="c5r-acc c5r-sched-acc">`(기본 접힘 · 펼치기/닫기 표시)로 바꿨어요.
- **검증**: 신규 `tests/c5/v180_test.py` **64 PASS · 0 FAIL** · v142~v179 전부 0 FAIL(?v=180 26곳 · PATCH_NOTES 맨 위 갱신 · 구버전 캐시 버전 기대값 갱신) · `render_test.py` report 168 / fail 0 / jserrors 0 · `dom_test.py` 실패 0 · `link_test.py` 35/0.
- **배포**: KOEYHNI/challengers `main` `217f810`→`0c998e0`→`dd7d502` 푸시 → `https://c5s.pages.dev/?v=180` (`?v=180` 26곳 · `?v=179` 0곳 · `core.js?v=180` 에 `solJanusSkillLv`·`NONHERO_LOW`·`XENON_LOW_CUT_FIX` 포함) · 미니앱 `8b74d7c7-4bd3-4383-a0eb-ce5e006b07c7` 업데이트(백엔드 `api/load` 200 · **저장값 11개 유지**).
- **라이브 검증(390×844 · Playwright · JS 오류 0 · 문서 sw 390 = cw 390)** (`work_v180/live180.json`):
  - 끄므늑 — 보스 탭 섹션 순서 `이번 주 스케줄러`(y 573) → **`보스컷 배율`(y 713)** → `목표 보스 루트`(y 1292) → `주차별 보스 일정`(y 2318) · 보스컷 카드 17장(24.13% · 39.72% · 46.92% · 69.85% · 89.66% · 74.58% · 121.4% · 170.2% · 178.6% · 204.2% · 248.2% · 199.8% · 294.9% · 135.1% · 412.0% · 566.8% · 757.2% — IMG_4850 과 0.01~0.02%p 차) · 라이브 `/api/spec?name=끄므늑` payload 로 일반 **34,682** · 헥사 **26,041** · 헥사300 **26,365** · 스크린샷 `browser/v180-live-m390-boss-kk-cut.png` · `browser/v180-live-m390-boss-kk-route.png`.
  - 뢰잔 — **`보스컷 배율`(y 924) → `목표 보스 루트`(y 1602)** · 20타일 유지(15.78% · 18.76% · 25.88% · 35.20% · 42.77% · 70.16% · 82.18% · 116.0% · 145.8% · 135.3% · 203.9% · 284.7% · 305.4% · 349.2% · 428.2% · 341.0% · 508.7% · 239.0% · 710.8% · 977.8%) · 라이브 `/api/spec?name=뢰잔` payload 로 43,794 · 35,400 · 35,176 · 44,345 · 35,803 · 스크린샷 `browser/v180-live-m390-boss-raejan-cut.png`.
  - 이번 주 스케줄러(뢰잔) — `12 / 12` + 초록 게이지 바(하단 698 · 높이 8) 아래 `잡은 보스 13종 · 자동 판정 · 클리어 입력` 아코디언 **닫힘 46px**(`<details class="c5r-acc c5r-sched-acc">` · open=false) → 헤더 클릭 **715.2px**(open=true · 13줄 표시) → 재클릭 46px(open=false) · 스크린샷 `browser/v180-live-m390-boss-raejan-sched-closed.png` · `browser/v180-live-m390-boss-raejan-sched-open.png` · `/api/char?name=끄므늑` `hexa.list` 솔 야누스 level 30(level_sum 55) 확인. · v142~v179 전부 0 FAIL(?v=180 26곳 · PATCH_NOTES 맨 위 갱신 · 구버전 캐시 버전 기대값 갱신) · `render_test.py` report 168 / fail 0 / jserrors 0 · `dom_test.py` 실패 0 · `link_test.py` 35/0.

## v179 (2026-12-21 KST · 세부 스펙 효율 저장·초기화 버튼 삭제 · 헤더 클립보드 복사 아이콘(SVG) · ? 도움말 팝오버 · 표 초슬림(헤더 29px · 입력 행 30px))

- **🗑️ 세부 스펙 효율 `저장`·`초기화` 버튼 삭제 (`c5_calc.js` `renderSpecEffHtml`·`paintSpecEff`·CSS)**: 사용자 지시 «저장초기화버튼삭제해 없어도된다».
  - `.c5e-sv`(저장/초기화 묶음) CSS·마크업과 `data-c5e="save"`·`data-c5e="reset"` 핸들러를 지웠어요.
  - 수치 입력(`data-c5e-k`)은 입력 즉시 재계산 + 즉시 자동 저장(`speffPersist(true)` → `c5c_speff_v1@닉`)돼요. 안내도 «수치를 바꾸면 오른쪽 값이 바로 다시 계산되고 자동으로 저장돼요»로 바꿨어요.
- **📋 헤더 맨 왼쪽 클립보드 복사 아이콘 버튼 (`c5_calc.js` `.c5e-cp` · `data-c5e="copy"` · 플로피 디스켓 SVG · `speffCopyText`/`speffCopy`/`speffCopyFallback`)**: 사용자 지시 «저장버튼은 저렇게아이콘만» · «클립보드저장버튼임».
  - 세부 표 헤더 첫 칸(항목 이름 열 위)에 26×24px 슬림 아이콘 버튼(`#app .c5e-cp{min-height:0;height:24px}`) — 플로피 디스켓 SVG(stroke currentColor) 1개. `저장`·`초기화` 텍스트는 없어요.
  - 누르면 `항목 / 수치 / 최종뎀%` 헤더 + 세부 13행(`항목명 / 수치 / 결과값` — 단위가 주스탯·환산이면 그 단위명)을 `navigator.clipboard.writeText`로 복사하고, 없으면 textarea + `execCommand("copy")` fallback, 그래도 안 되면 iOS WKWebView용 contentEditable + Range 선택 + `execCommand("copy")` fallback으로 복사해요. 성공하면 버튼이 1.2초 빨갛게(`.c5e-cp.done`) 바뀌고 안내에 «복사했어요»가 떠요.
- **❓ 스펙 효율 `?` 도움말 버튼·다크 팝오버 (`.c5e-q` · `.c5e-pop` · `setHelp`)**: 사용자 지적 «스펙효율물음표버튼 툴팁안나옴» · 참고 사진 `IMG_4848`.
  - `<i class="c5e-q" title="…">`(모바일에서 탭해도 툴팁이 안 뜸) → `<button type="button" class="c5e-q" data-c5e-help="1" aria-label="스펙 효율 도움말" aria-expanded="false">?</button>` 로 바꾸고 `#app .c5e-q{min-height:0;height:15px;width:15px;min-width:0;padding:0;margin:0;line-height:1}` 로 모바일 44px 규칙을 덮어써 15×15px을 유지해요.
  - 탭하면 카드 안 `?` 아래 왼쪽 정렬 다크 팝오버(`.c5e-pop` — `position:absolute;left:6px;top:28px;max-width:calc(100% - 12px)` · 검빨 테두리 `rgba(239,68,68,.5)` · `#141414`)에 **«스펙 구성 수치별 효율 비교 기능입니다.»** 가 떠요. `?`를 다시 탭하거나 바깥을 탭하면 닫혀요(`aria-expanded`·`.on` 동기화, 빈 상태 렌더에도 포함).
- **📐 세부 표 초슬림 — 390px 모바일 (`.c5e-tbl th/td` · `.c5e-inp` · `.c5e-unit` · `#app .c5e-unit`)**: 사용자 지시 «너무높아저부분» · «높이조절도해» · 참고 사진 `IMG_4847`.
  - 원인: `index.html` 모바일 규칙 `#app button,#app select,#app summary{min-height:44px}` 가 `.c5e-unit` 셀렉트를 44px로 키워 헤더 행이 52px로 높았어요.
  - `#app .c5e-unit{min-height:0;height:24px;padding:0 4px 0 6px;font-size:10.5px;line-height:1}` · `.c5e-tbl th{padding:2px 3px;line-height:1.2}` · `.c5e-tbl td{padding:2px 3px}` · `.c5e-inp{height:25px;border-radius:6px}` · `.c5e-unit{height:24px;border-radius:6px}` → **헤더 행 29px**(24+패딩 4+테두리 1) · **입력 행 30px**(25+4+1) · 셀렉트 24px · 복사 버튼 26×24px.
- **검증**: 신규 `tests/c5/v179_test.py` **69 PASS · 0 FAIL** · v142~v178 전부 0 FAIL(?v=179 26곳 · v142/v143 합쇼체 검사에서 사용자 지정 문구 «스펙 구성 수치별 효율 비교 기능입니다.» 예외 · v174 저장/초기화 기대값을 복사 아이콘으로 갱신 · v176 컴팩트 CSS 기대값 갱신 · v178 notes 검색 범위 갱신) · `render_test.py` report 168 / fail 0 / jserrors 0 · `dom_test.py` 실패 0 · `link_test.py` 35/0.
- **배포**: KOEYHNI/challengers `main` `2ecb673`→`52a72fe`→`38f2c3d` 푸시 → `https://c5s.pages.dev/?v=179` (`?v=179` 26곳 · `?v=178` 0곳 · `c5_calc.js?v=179` 에 `.c5e-cp`·`#app .c5e-unit`·`__c5eDocBound` 포함) · 미니앱 `8b74d7c7-4bd3-4383-a0eb-ce5e006b07c7` 업데이트(백엔드 `api/load` 200 · **저장값 11개 유지**).
- **라이브 검증(390×844 · Playwright · JS 오류 0 · 문서 sw 390 = cw 390)**:
  - `browser/v179-live-m390-speff-detail.png` — 세부 표: `thead` 332×**29px** · `th` padding `2px 3px` · `.c5e-unit` 80×**24px**(padding `0 4px 0 6px`) · `.c5e-cp` 26×**24px** · `.c5e-inp` 158×**25px** · 13행 모두 **30px** · 저장/초기화 텍스트·`data-c5e=save/reset` 0 · 카드 350×583.3px.
  - `browser/v179-live-m390-speff-tooltip.png` — `?` 버튼 15×15px(BUTTON · aria-label «스펙 효율 도움말») → 팝오버 표시(197.5×32.1px · `?` 아래 · 카드 왼쪽 정렬 · 뷰포트 안 · bg `rgb(20,20,20)` · border `rgba(239,68,68,0.5)` · «스펙 구성 수치별 효율 비교 기능입니다.») · 바깥 탭·`?` 재탭 둘 다 닫힘(`hidden:true` · aria-expanded=false). 재마운트 뒤 바깥 탭이 닫히지 않던 문제는 `setHelp` 가 현재 DOM(`document.querySelector`)에서 팝오버를 찾도록 고쳐 해결.
  - `browser/v179-live-m390-speff-copied.png` — 복사 아이콘 탭 → 클립보드 14줄(`항목 / 수치 / 최종뎀%` + 13행, 예: `보총뎀 / 40 / 10.335%`) · 안내 «복사했어요» · 버튼 `.c5e-cp.done` 빨강(`rgb(239,68,68)`) → 1.4초 뒤 클래스 해제.
  - 자동 저장 — 첫 입력 40→45 변경 즉시 `10.335%`→`11.636%` · `localStorage` `c5c_speff_v1@닉` `vals:{boss:45}` 저장 · 새로고침 후 값 45·`11.636%`·세부 탭 유지. `work_v179/live179.json`.

## v178 (2026-12-21 KST · 스펙 효율 알약 토글 글자 정중앙 정렬(높이 20px · 한글 baseline 보정 · 총 높이 24px 유지) · 뮤즈 17:31 점검 유효 P1 3건 + 취소 시 검색창 복원)

- **📐 아이템 탭 「스펙 효율」 알약 토글(`주요 스펙 효율` / `세부 스펙 효율`) 글자 정중앙 정렬 (`c5_calc.js` `.c5e-sg` · `#app .c5e-sg` · `.c5e-segwrap` CSS)**: 사용자 지시 «글자가 알약 안에서 가로·세로 정중앙에 딱 맞도록» 반영.
  - **`.c5e-sg` · `#app .c5e-sg`**: `display:inline-flex;align-items:center;justify-content:center;text-align:center` · `height:20px` · `padding:0 10px;padding-top:1px` · `line-height:1` · `font-size:11.5px;font-weight:800` · `min-height:0;margin:0;box-sizing:border-box` — `#app button{min-height:44px}` 모바일 규칙은 그대로 덮어써요(`#app .c5e-sg`).
  - **한글 baseline 보정**: Pretendard 한글 글자 잉크가 line box 위쪽으로 ~1px 치우쳐 있어(CSS만 중앙 정렬하면 글자 중심이 버튼 중심보다 1.0px 위) `padding-top:1px` 을 더해 세로를 맞췄어요.
  - **`.c5e-segwrap`**: `padding:2px`→`1px` · `gap:2px` · `align-items:center` — 버튼 20px + 패딩 1+1 + 테두리 1+1 = **총 높이 24px 유지**(v177 초슬림 23.8px 과 같은 수준).
  - **결과(390×844 라이브 실측 · DPR 4 픽셀 분석)**: 알약 컨테이너 178×24px · 버튼 2개 86×20px · 글자 잉크 65.5×10.5px — **좌우 10.25/10.25px · 상하 4.75/4.75px · 중심 오차 dx 0.0 / dy 0.0px** (v177: 상 2.75 / 하 4.8px, dy −1.03px). 카드 높이 305.5px · 헤더 24px · 접기 28×24px · 주요↔세부 토글 정상(세부 pane block · 주요 none → 복귀 시 타일 8개).
- **🩹 뮤즈 17:31 점검보고 유효 P1 3건 + 취소 시 검색창 복원 (v178 묶음 반영)**:
  - **P1-1 (`1주차` vs `0주차 × 500 = 0` 불일치 · `c5_calc.js` 계산기 `paintCw`)**: 목표 레벨이 비어 있거나(` 초기화`) Lv.260 미만이면 계산은 `wkWeeks = 0` 인데 셀렉트(`data-k="weeks"` · `.c5cw-wksel`)는 저장된 `1주차` 를 그대로 보여 어긋났어요. `wkLvOk = level >= 260` 기준으로 `wkShown = wkLvOk ? wkSel : 0` 로 표시를 0주차에 맞추고, 그 상태에서는 셀렉트 `disabled` + 안내 `목표 레벨이 비어 있어(Lv.260 미만) 주간 미션은 0주차 · +0점으로 계산해요 — Lv.260 이상을 넣으면 고른 주차 점수가 반영돼요` 를 붙였어요. 저장된 `st.weeks` 는 그대로라 Lv.260을 넣으면 고른 주차가 다시 반영돼요.
  - **P1-3a (`보스 완료 13/등록 3` 분수 오해 · `c5_calc.js` `crystalLabels` · `c5_tab_dash.js` `bossBlock`·칩 툴팁·오늘의 코멘트)**: `registered_weekly` 는 보스가 아니라 주간 콘텐츠(에픽 던전·수로·익몬 등)이므로 `보스 완료 13 · 주간 콘텐츠 등록 3` 처럼 라벨을 분리했어요(`boss`/`bossShort`, `bossLine`, 카드 헤더 툴팁 `「보스 완료 · 주간 콘텐츠 등록」`, 상단 칩 title `보스 완료 N · 주간 콘텐츠 등록 M`, 진단 코멘트).
  - **P1-3b (탈라하트 `3,326/581` 이상치 · `c5_tab_dash.js` `diagCharFeedback` 심볼 코멘트)**: `symTile` 과 같은 보정 `if (n > 0 && g >= n && !full) g = 0` 을 오늘의 코멘트 심볼 집계에도 넣었어요(다꺼 탈라하트 3,326/581 → 0/581 — «가장 가까운 심볼» 에서 빠지고 «가장 낮은 Lv.7 심볼: 탈라하트 0/581» 로만 남아요). 만렙 심볼(`full`)과 보정으로 0이 된 심볼은 «다음 레벨이 가장 가까운 심볼» 후보에서 빼요.
  - **P1-4 (직업 탭 PC 휠 걸림 · `c5_tab_dash.js` `.c5d-chipw-scroll` · `.c5d-diag-list`)**: 두 스크롤 상자의 `overscroll-behavior:contain` 을 제거해 데스크톱 마우스 휠이 목록 끝에서 페이지로 이어지게 했어요(모바일 `@media` 규칙·높이 198/200px 유지).
  - **P1-2 부수 소견 (일반 월드 모달 `취소` 시 `#nick` 복원 · `index.html` `cancelSetupRestore`)**: 취소하면 `#nick` 입력칸을 «기존 등록 닉네임»으로, 미등록이면 빈 값으로 되돌려요 — 전에는 미등록일 때 시도했던 닉네임(`p.nickValue`)이 남아 등록된 것처럼 보였어요.
- **검증**: 신규 `tests/c5/v178_test.py` **71 PASS · 0 FAIL**(알약 CSS·렌더 스모크·P1-1 주차 동기화·P1-3a 라벨·P1-3b 탈라하트·P1-4 PC 휠·P1-2 닉네임 복원) · v142~v177 전부 0 FAIL(?v=178 26곳 동기화 · PATCH_NOTES 맨 위 · notes 범위 갱신 · v174/v175 라벨 · v177 알약 CSS · v159 diag-list CSS) · `render_test.py` 168/0/0 · `dom_test.py` 실패 0 · `link_test.py` 35/0.
- **배포**: KOEYHNI/challengers `main` `a34b1c8`→`a9e9044` 푸시 → `https://c5s.pages.dev/?v=178` (`?v=178` 26곳 · `?v=177` 0곳 · `c5_calc.js?v=178` 에 v178 주석·`#app .c5e-sg` 포함) · 미니앱 `8b74d7c7-4bd3-4383-a0eb-ce5e006b07c7` 업데이트(백엔드 `api/load` 200 · 220ms · **저장값 11개 유지**).
- **라이브 검증(390×844 · Playwright · JS 오류 0 · 문서 sw 390 = cw 390 · 타일 8개)**: `browser/v178-live-m390-item-speff.png` (`work_v178/live178.json`) — 알약 178×24px · 버튼 86×20px · 잉크 좌우 10.25/10.25 · 상하 4.75/4.75px · dx/dy 0.0 · 현황판 `.c5d-diag-list` overscroll-behavior `auto` · 뢰잔 현황판 `보스 완료 13 · 주간 콘텐츠 등록 10` 표시.

## v177 (2026-12-21 KST · 아이템 탭 스펙 효율 알약 토글 초슬림화(총 높이 24px 이하) · 모바일 44px 터치 규칙 덮어쓰기)

- **📐 아이템 탭 「스펙 효율」 알약 토글(`주요 스펙 효율` / `세부 스펙 효율`) 초슬림화 (`c5_calc.js` `.c5e-seg*` · `.c5e-fold` CSS)**: 사용자 지시 «주요스펙효율도 높이줄이라니깐 알약부분» · «너무크다고» 반영. 390px 모바일에서 `index.html` `@media(max-width:640px),(pointer:coarse){#app button{min-height:44px}}` 가 `.c5e-sg` 와 `.c5e-fold` 를 44px 로 늘려 알약이 50px·카드 헤더가 44px 로 보이던 것이 원인이었어요.
  - **`.c5e-sg`**: `padding:4px 12px`→`2px 10px` · `font-size:11.5px` · `line-height:1.2`(16.675→13.8px) · `min-height:0;height:auto;margin:0;box-sizing:border-box` · `#app .c5e-sg{min-height:0;height:auto;padding:2px 10px;line-height:1.2}` 로 `#app button{min-height:44px}` 덮어쓰기.
  - **`.c5e-segwrap` / `.c5e-seg` / `.c5e-body`**: 알약 컨테이너 `padding:2px`·`align-items:center`·`box-sizing:border-box` 유지, `.c5e-seg` `margin:0 0 6px`→`0 0 4px`·`line-height:0`·`min-height:0`, `.c5e-body` `margin-top:4px`→`2px` — 타이틀·알약·타일 사이 여백을 붙였어요.
  - **`.c5e-fold`(접기 ⌃)**: `#app .c5e-fold{min-height:0;height:24px}` 로 44px 규칙을 덮어써 카드 헤더 44→24px.
  - **결과(390px 실측)**: 알약 컨테이너 `.c5e-segwrap` **50→23.8px** · 버튼 `.c5e-sg` **44→17.8px**(86×17.8 · padding 2px 10px · line-height 13.8px) · 카드 헤더 `.c5e-hd` **44→24px** · 스펙 효율 카드 **355.5→305.3px** · 타이틀 아래→알약 위 4.2px · 알약 아래→첫 타일 위 4px.
- **검증**: 신규 `tests/c5/v177_test.py` **35 PASS · 0 FAIL** · v142~v176 전부 0 FAIL(?v=177 26곳 동기화 · 기존 테스트 PATCH_NOTES 최상단·notes 범위 갱신) · `render_test.py` report 168 / fail 0 / jserrors 0 · `dom_test.py` 실패 0 · `link_test.py` 35/0.
- **배포**: KOEYHNI/challengers `main` `d7b227d`→`39f03ed` 푸시 → `https://c5s.pages.dev/?v=177` (`?v=177` 26곳 · `c5_calc.js?v=177` 에 `#app .c5e-sg{min-height:0;height:auto;padding:2px 10px;line-height:1.2}` 포함) · 미니앱 `8b74d7c7-4bd3-4383-a0eb-ce5e006b07c7` 업데이트(백엔드 `app.py` `api/load` 200 · 281ms · **저장값 11개 유지**).
- **라이브 검증(390×844 · Playwright · JS 오류 0 · 문서 sw 390 = cw 390 · 타일 8개)**: `browser/v177-live-m390-item-speff.png` (`work_v177/live177.json`) — `.c5e-segwrap` 180×23.8px · `.c5e-sg` 2개 86×17.8px(`주요 스펙 효율` / `세부 스펙 효율`) · 헤더 24px · 접기 28×24px · 주요↔세부 토글 정상(세부 pane block · 주요 none → 복귀 시 타일 8개).

## v176 (2026-12-21 KST · 순수 스탯 재구성(깡스탯) 엔진 · 보스컷 오차 교정(IMG_4842 20타일 0.01%p 일치) · 전투력 자동 검산 · 스펙 효율 카드 컴팩트화)

- **🧮 환산·헥사환산을 character/stat(인게임 버프가 섞인 스탯창) 대신 «순수 스탯 재구성(깡스탯)» 으로 계산 (`core.js` `RECON` · `spec()` · `statVal()` · `c5_spec.js` `calc`)**:
  - **`item_total_option.all_stat` 은 고정 스탯이 아니라 «올스탯 +N%»** — `work_v173/recon3.py` 와 JS `RECON` 모두 `allPct` 로 합산해요. 이 버그로 5명 전원에게 `+57~74%p` 부족하던 잔차가 사라졌어요(뢰잔 P2 % 435 · %미적용 17890 · DEX % 114/%미적용 60 이 maplescouter `/ko/manual/input` 값과 정확히 일치).
  - **깡스탯 재료**: 장착 프리셋(장비 추옵·잠재·익셉셔널·세트) · 어빌리티 · 하이퍼스탯 · 칭호 · 1~6차·하이퍼 액티브 스킬 패시브(AP 투자 % · 최종데미지 곱연산, 콤보 카운터 등 조건부 제외) · 심볼 · 헥사스탯(주력/부가 테이블) · other-stat(제네시스 패스 · 챌린저스 아티팩트) · 성향 · 펫장비 · 길드 공통 스킬(노하우 Ⅰ~Ⅵ) · 월드 분기(챌섭: 티어별 챌린저스 버프·버닝 BEYOND MAX·아티팩트 / 일반: 유니온 점령·공대원 카드·아티팩트·링크 상시) 로 기본/%/%미적용 스탯·공격력·보공·데미지·방무(곱연산 1−Π(1−x), 방어율 무시 스킬 보정 0.882)·크확·크뎀·최종데미지(곱연산)를 직접 계산해요.
  - **깡스탯 스탯공격력** = (4·주 + 부)/100 × 공격력 × 1.44 × (1+데미지) × (1+최종뎀) — 인게임 스탯창 공식(오차 0.01% 수준)으로 `saRaw` 도 깡스탯에서 뽑아요. `d.recon` 이 없는 옛 캐시·정적 페이지·제논·데몬어벤져는 종전 character/stat 경로 그대로예요.
  - **전투력 자동 검산 (`cpCheck`)**: 장착 프리셋 깡스탯 Φ = (4·주+부)×공격력×(100+데미지+보공)×(135+크뎀) 를 넥슨 API `character/stat` 스탯창 Φ 와 대조 — 0.60~1.08 이면 정상(버프가 섞인 몫), 벗어나면 `ok:false` → 노트에 `재구성한 깡스탯과 API 스탯창이 크게 달라요 — 전투력 검산을 확인해 주세요` 표시. 뢰잔 2026-12-21 17:06 실측: API 전투력 62,877,811 · 깡스탯 기준 예상 54,704,426(Φ 비 0.870) · API 스탯공격력 74,976,692 = 깡스탯 28,356,806 의 2.644배(버프) → ok=true.
- **🎯 뢰잔(히어로 · Lv.276) maplescouter 실측 일치 (2026-12-21 17:06:23 /ko/result)**:
  - 환산 **43,794** · 헥사환산 **35,400** · 보스300 **44,345** · 헥사300 **35,803** — 넷 다 exact(헥사컷 적용값 35,176 = 표시 헥사 × 0.993672, maplescouter 도 표시 35,400 과 보스컷 계산 적용 35,176 을 구분).
  - **IMG_4842 20타일 배율 전부 0.01%p 일치**: 스우ext 15.78% · 힐데ext 18.76% · 대적자n 25.88% · 칼로스n 35.20% · 힐데hard 42.77% · 카링easy 70.16% · 세렌hard 82.18% · 대적자easy 116.0% · 칼로스easy 145.8% · 검마hard 135.3% · 세렌n 203.9% · 힐데n 284.7% · 진힐라hard 305.4% · 듄켈hard 349.2% · 더스크chaos 428.2% · 가엔슬chaos 341.0% · 윌hard 508.7% · 루시드hard 239.0% · 진힐라n 710.8% · 데미안hard 977.8% (라벨도 불가능/입장 불가능/파티격 가능/솔플 가능/솔플 여유컷 20/20 일치). recon 경로에서만 `RECON_REQ_FIX`(보스별 요구 헥사 ±0.02%) 가 적용돼요.
  - 뢰잔 P1 깡스탯: STR 44,482(%409) · DEX 5,182 · ATK 4,628 · 데미지 69 · 보공 281 · 크뎀 82.4 · 방무 97.257% · 최종뎀 37.5% (스탯창 44,659/5,285/4,997/69/291/90.4/97.72/235.22 와 버프 몫만큼 차이).
- **🖥️ 서버 페이로드 확장**: `/api/spec`·`app.py _spec_payload` 에 `recon` 블록(1~6차·하이퍼·액티브 스킬 효과 113개 · 길드 공통 스킬 15개 · 심볼 · 헥사스탯 · 세트 · 하이퍼스탯 3프리셋 · 성향 · 펫장비 · other-stat · 칭호 1~3+장착 · 유니온 아티팩트 · 유니온 점령/공대원 프리셋) 추가 · `/api/char`·`app.py _compact` 에 `skills13`(1~3차 스킬 이름·레벨·효과)·`guild_skill`(guild/id → guild/basic) 추가 · `slimItems` 에 `exc`(익셉셔널). 캐시 갱신 — `CACHE_PATH` `/v6/char`→`/v7/char` · `CACHE_VER` `ch5-v11`→`ch5-v12` · `SPEC_KEY_VER` `spec1`→`spec2` · `/__ch5_cache/v3/spec`→`/v4/spec`.
- **📐 아이템 탭 「스펙 효율」 카드 컴팩트화 (`c5_calc.js` `.c5e*` CSS · `c5_tab_rest.js` 스펙 효율 섹션)**: 사용자 지시(IMG_4845 «블럭들 높이좀줄여» «주요스펙효율저부분도» «너무커다») — 카드 패딩 12→7/8px · 제목 15→13.5px · 접기 버튼 32×30→28×24 · 토글 여백 10→6px·버튼 7/14→4/12px · 타일 패딩 9/10/12→5/8/7px · 게이지 30→24px · 배지 30→24px · 세부 표 행 패딩 5→3px · 입력 30→25px.
- **검증**: 신규 `tests/c5/v176_test.py` PASS · v142~v175 전부 0 FAIL(캐시 버전·?v=176 26곳·PATCH_NOTES 맨 위 갱신) · `render_test.py` 168/0/0 · `dom_test.py` 0 · `link_test.py` 35/0.
- **배포**: KOEYHNI/challengers `main` 푸시 → `https://c5s.pages.dev/?v=176` · 미니앱 `8b74d7c7-4bd3-4383-a0eb-ce5e006b07c7` 업데이트(저장값 11개 유지).
- **라이브 검증(390×844)**: `browser/v176-live-m390-boss-raejan.png` · `browser/v176-live-m390-dash-raejan.png` · `browser/v176-live-m390-item-speff.png`.

## v175 (2026-12-21 KST · 현황판 결정석 한도 12+1 힐데 칸·+1 배지 · 힐데 황금 메소 주머니 합산(노멀 2억·하드 4.5억·익스트림 7.5억) · 일반 월드 12칸 유지)

- **⚔️ 현황판 「결정석 한도」 카드 — 챌린저스 12+1(힐데 칸 · +1 배지) (`c5_tab_dash.js` `bossBlock` · `HILDE_MESO` · `mesoShort` · CSS)**: 사용자 지시 «힐데 12+1로 표시하고 힐데 아이콘도 넣어줘» · «한줄로 띄워» 반영. 챌린저스 월드(`!c.generalWorld`)에서 시즌 보스 힐데가 주간 결정석 12칸 한도 밖(+1)임을 카드에 그대로 보여 줘요.
  - **상단 숫자 `12/12` 옆 `+1` 배지** (`.c5d-pbv-h`): 격파 시 빨간 `+1`, 미격파 시 회색 `+0`. 툴팁에 `시즌 보스 힐데 노멀 격파 — 주간 12칸 한도 밖(+1) · 결정석 대신 황금 메소 주머니 2억`.
  - **아이콘 줄 `.c5d-pips.plus` — 12칸 + `+` 구분자 + 힐데 1칸(총 12+1)**: 격파 시 힐데 초상화(`bossPortrait(B, "힐데")`) + `.c5d-hilde.on`, 미격파 시 점선 빈 슬롯(`.c5d-hilde.off`) · `data-hilde="normal|hard|extreme|0"`. 390px에서도 두 줄로 꺾이지 않고 **한 줄**(`grid-template-columns:repeat(12,minmax(0,1fr)) 7px minmax(0,1fr)` · `gap:2px` · 슬롯 약 23.6×24px).
  - **총액 박스 `.c5d-crytot` — 힐데 황금 메소 주머니 합산**: 1.2.422 패치 기준 힐데는 강렬한 힘의 결정(결정석) 대신 **황금 메소 주머니(개당 1,000만 메소)** 를 주며, 인벤 실측 1인 획득 메소는 **노멀 2억 · 하드 4.5억 · 익스트림 7.5억** (`HILDE_MESO`). 격파하면 그 난이도의 주머니를 합산해 `💰 주간 보스 **총 약 9.4억 메소** (1인 기준 · 12+1마리 · 힐데 주머니 2억 포함)` + `· 힐데는 결정석 없음 — 황금 메소 주머니(노멀)로 합산했어요` — 뢰잔(노멀) 737,870,000 + 200,000,000 = **937,870,000(9.4억)** · 하드 **1,187,870,000(11.9억)** · 익스트림 **1,487,870,000(14.9억)**. 미격파면 기존 `💰 주간 보스 총 약 7.4억 메소 (1인 기준 · 12마리 · 다 잡았을 때)` + `· 힐데는 결정석 없음 (황금 메소 주머니 별도 — 노멀 2억 · 하드 4.5억 · 익스트림 7.5억)`.
  - **`gapNote`**: 힐데를 한도 밖(+1)으로 분리해 초과 수에서 빼고, 격파 시 `· 힐데는 주간 12칸 한도 외(+1)라 「보스 완료」와 힐데 칸에 세요`로 표기해요. 검은 마법사처럼 다른 결정석 없는 격파만 `N마리는 결정석 없는 격파(월간 보스 등)라 「보스 완료」에만 세요`로 남아요.
  - **일반 월드(걔보우·다꺼)는 기존 12칸 그대로** — `+1` 배지·`+` 구분자·힐데 칸 없음 · `💰 주간 결정석 총 약 12.3억 메소 (1인 기준 · 12마리 · 다 잡았을 때)`.
- **검증**: 신규 `tests/c5/v175_test.py` **68 PASS · 0 FAIL** (12+1 `+1`/`+0` 배지 · 힐데 칸 초상화/점선 · 14칸 한 줄 그리드 · 뢰잔 937,870,000(9.4억) · 하드 11.9억 · 익스트림 14.9억 · 미격파 7.4억 · gapNote · 일반 월드 12칸 · 빈 스케줄러 · 6탭 스모크) · v142~v174 전부 0 FAIL(?v=175 26곳 동기화 · v171~v174 PATCH_NOTES 최상단 기대값 갱신 · v174 뢰잔 총액 937,870,000 기대값 갱신) · `render_test.py` report 168 / fail 0 / jserrors 0 · `dom_test.py` 실패 0 · `link_test.py` 35/0.
- **배포**: KOEYHNI/challengers `main` `6df0894`→`6a1b6b4` 푸시 → 라이브 `https://c5s.pages.dev/?v=175` (`?v=175` 26곳 · `?v=174` 0곳 · `c5_tab_dash.js?v=175` `HILDE_MESO`·`c5d-pips.plus`·`c5d-pip.c5d-hilde.off`·`c5d-crynote` 포함) · 미니앱 `8b74d7c7-4bd3-4383-a0eb-ce5e006b07c7` 업데이트(백엔드 `app.py` 1파일 · `GET api/load` 200 · 326ms · **저장값 11개 유지**).
- **라이브 검증(390×844 · Playwright · JS 오류 0 · 문서 sw 390 = cw 390 · 카드 폭 340)**: `browser/v175-live-m390-dash-raejan-crystal.png` · `browser/v175-live-m390-dash-gyaebow-crystal.png` (`work/v175/live175.json`).
  - 뢰잔 — 상단 `12/12` + 빨간 `+1` 배지(`rgba(239,68,68,.18)`), 아이콘 줄 `.c5d-pips.plus` **한 줄**(칸 14개 = 결정석 12 + `+` 구분자 7px + 힐데 1 · 각 23.6×24px · top 255.8 하나 · 넘침 0 · `grid-template-columns` 13칸+7px · gap 2px), 힐데 칸 `img alt="힐데"` · `data-hilde="normal"`, `💰 주간 보스 총 약 9.4억 메소 (1인 기준 · 12+1마리 · 힐데 주머니 2억 포함)` · `· 힐데는 결정석 없음 — 황금 메소 주머니(노멀)로 합산했어요` · gapNote `힐데는 주간 12칸 한도 외(+1)라 「보스 완료」와 힐데 칸에 세요`.
  - 걔보우(일반 월드) — 기존 12칸 그대로(칸 12개 · 25.6×24px · `+1` 배지·힐데 칸 0 · 본문에 힐데 0) · `💰 주간 결정석 총 약 12.3억 메소 (1인 기준 · 12마리 · 다 잡았을 때)`.

## v174 (2026-12-21 KST · 아이템 탭 스펙 효율(주요 8·세부 13) · 결정석 한도 주간 총액 · 일반 월드 일자별 루트 숨김 · 힐데·메이린 제외 · 상위 보스 출력 확인 · ring-reserve-skill-equipment 교체)

- **📐 아이템 탭 「스펙 효율」 — 주요 8 · 세부 13 (`core.js` `specEfficiency` · `c5_calc.js` `renderSpecEffHtml`·`paintSpecEff` · `c5_spec.js` `C5_SPEC.eff` · `c5_tab_rest.js` `renderItem`)**: 사용자 지시(IMG_4838·IMG_4839 «추천받기 블록 밑에» · «육각형은 하지마» · «스펙 효율만 일단 붙여» · «테마는 검빨») 반영. 「시세 스냅샷 기준 스펙업 추천」 섹션 **(추천받기) 바로 아래**에 **검빨 테마**(다크 블랙 `#0d0d0d` + 레드 `#ef4444`/`#dc2626`) 「스펙 효율」 카드를 넣었어요(접기/펼치기 ⌃/⌄ · 일반 월드·챌린저스 공통).
  - **계산은 기존 환산 엔진(core.js)** — `spec()`·`convExpAt` 곡선(스탯·공격력)과 `CONV_B_MULT`(보공·크뎀·최종뎀·방무)를 그대로 써요. `최종뎀% = (환산 비율)^2.4248 − 1`(spec() 의 dps = 2.007 × 환산^2.4248 식) · `주스탯` = 같은 효과를 내는 주스탯 증가량 · `환산` = 환산 증가량. 방무는 현재 방무에 곱연산으로 추가한 계수 비 × `CONV_B_MULT`.
  - **① 주요 스펙 효율 (2열 × 4줄 · 게이지 바 + 원형 숫자 배지 8개)**: `보공 40%당 공마%`(뢰잔 8.2) · `보공 45%당 공마%`(9.2) · `추가방무 40%당 공마%`(4.3 · 현재 방무에 곱연산 +40%, 보스 방어율 380) · `착용방무 40%당 공마%`(10.6 · 방무 +40%p 합연산, 100% 상한) · `9렙당2 등가주스탯%`(0.14 · 레벨×2/9 만큼의 주스탯) · `크뎀 3%당 주스탯%`(1.5) · `공마 1당 주스탯`(9.96) · `올스탯 1%당 주스탯`(455.95). 마법사는 `공마%`→`마력%`·`공격력`→`마력`, 제논은 `주스탯/부스탯`, 데벤져는 `HP/STR` 로 라벨이 바뀌어요.
  - **② 세부 스펙 효율 (3열 표 — 저장/초기화 | 수치 | 단위 최종뎀%·주스탯·환산)**: 13행 `보총뎀 40 · 공격력 30 · 공격력% 12 · 크뎀 8 · 방무(300) 40 · 방무(380) 40 · STR 30 · STR% 12 · %미반영 STR 200 · DEX 30 · DEX% 12 · %미반영 DEX 200 · 올스탯% 9`. 수치 칸 `<input>` 을 바꾸면 오른쪽 값이 그 행만 즉시 재계산돼요(`input` 이벤트 → `refreshRow`, 포커스 유지). 단위를 바꾸면 같은 효과를 최종뎀%·주스탯(콤마)·환산(콤마)으로 다시 표시. `저장` 은 수치를 캐릭터별 `c5c_speff_v1@닉` 에 남기고, `초기화` 는 기본값·최종뎀%로 되돌려요.
  - 뢰잔 실측: 보총뎀 40 → **10.572%** · 공격력 30 → 0.834% · 공격력% 12 → 15.509% · 크뎀 8 → 5.082% · 방무(300) 40 → 4.199% · 방무(380) 40 → 5.454% · STR 30 → 0.084% · STR% 12 → 15.063% · %미반영 STR 200 → 0.558% · DEX 30 → 0.021% · DEX% 12 → 0.433% · %미반영 DEX 200 → 0.14% · 올스탯% 9 → 11.587%.
- **💰 현황판 「결정석 한도」 카드 — 주간 결정석 총액 (`c5_tab_dash.js` `bossBlock` · `c5_calc.js` `crystalTotalOf` · `C5.crystals.totalOf`/`byName`)**: 사용자 지시(IMG_4840 «결정석한도부분에 다잡으면 결정석얼마인지도나오게해줘») 반영. 결정석 12칸 아래에 `💰 주간 결정석 **총 약 12.3억 메소** (1인 기준 · 12마리 · 다 잡았을 때)` 박스가 붙어요. 카드에 표시된 주간 주간결정석 보스 목록(최대 12칸)을 솔플 1인 판매가로 합산 — 걔보우 **1,226,040,000(12.3억 · 12마리)** · 뢰잔 **737,870,000(7.4억 · 12마리)**. 가격표는 `c5_calc.js` `CRYSTAL_WEEKLY`(2026-10-22 조정가 · 12-20 기준 동일)를 그대로 써요 — 카링·칼로스·세렌·대적자·림보·발드릭스·유피테르·벨로나·찬란한 흉성 전 난이도 채워져 있음을 테스트로 확인했어요. 월간 보스 검은 마법사는 주간 12칸 합계에서 제외.
  - 같은 김에 `WEEKLY_CRYSTAL` 에서 **듄켈**을 주간 결정석 보스로 넣고 **검은 마법사(월간)** 를 주간 12칸에서 뺐어요(전에는 듄켈이 빠지고 검은 마법사가 들어가 12칸 집계가 어긋났어요).
- **🌐 일반 월드 — 아이템 탭 일자별 아이템 루트 숨김 (`c5_tab_rest.js` `renderItem`)**: 사용자 지시 «일반원드캐릭은 일자별아이템루트도필요없자나» 반영. 일반 월드 캐릭터는 인트로·기준·순서·원칙·「🎯 일자별 아이템 루트」 STEP 타임라인을 그리지 않아요 — 시세 스냅샷 기준 스펙업 추천·스펙 효율·이벤트 공지·메카닉 리마스터 안내만 남아요. 챌린저스 캐릭터는 종전 그대로.
- **🚫 일반 월드 — 힐데 3종 · 메이린 제외 (`c5_spec.js` `calc`·`cutOf` · `c5_tab_rest.js` `specTableBody`·`linkBody` · `c5_tab_dash.js`)**: 사용자 지시 «일반월드는 힐데안나와야해» · «메이린도» 반영. 일반 월드에서는 `EXTRA_CUTS`(힐데 노멀·하드·익스트림)를 계산에 넣지 않고 `cutOf`·보스컷 표·현황판 2×2 `보스컷` 칩(`nextBoss`)에서도 빠져요. 보스·해방 탭의 「메이린 재오픈」·「시즌 보스 힐데 격파 이벤트」 링크와 아이템 탭의 1.2.422 메이린 안내줄도 일반 월드에서는 숨겨요. 챌린저스(뢰잔)는 힐데 3종(노멀 22849 · 하드 44712 · 익스트림 58573)과 링크가 그대로예요.
- **⚔️ 일반 월드 고스펙 상위 보스 출력 확인 (`core.js` `BOSSES` · `c5_tab_rest.js` `CUT_ORDER`·`specTableBody`)**: 사용자 지시 «일반월드는 환산높으면 상위보스들도나와야함». `BOSSES` 59종 · `CUT_ORDER` 상위 31종을 전수 점검해 누락 0 이에요. 일반 월드 다꺼(엘리시움 렌 Lv.293 · 환산 102,998 · 헥사 96,236 · 픽스처 `v174_dakko_spec.json`)로 보스컷 표 25장 확인 — 익스트림 카링 16.43% · 익스트림 칼로스 28.15% · 하드 발드릭스 32.73% · 하드 벨로나 39.76% · 하드 림보 49.09% · 하드 흉성 51.56% · 노말 발드릭스 73.43% · 하드 카링 76.13% · 익스트림 세렌 77.86% · 노말 림보 97.71% · 카오스 칼로스 115.7% · 노말 벨로나 134.6% · 노말 카링 224.5% · 노말 흉성 234.2% · 노말 유피테르 20.55% · 익스트림 검은 마법사 69.89% 등 전부 정상 출력(15% 미만인 익스트림 발드릭스 2.57% · 익스트림 림보 5.18% · 하드 유피테르 4.86% 는 계산만 되고 15~1000% 필터로 표에서 빠짐). 현황판 2×2 보스컷은 `칼로스 카오스`.
- **🔁 넥슨 Open API `ring-reserve-skill-equipment` 교체 (`functions/api/char.js` · `app.py`)**: v173 에서 400(`OPENAPI00004`)을 돌려주던 `character/ring-exchange-skill-equipment` 를 실제로 200 을 주는 **`character/ring-reserve-skill-equipment`** 로 바꿨어요(뢰잔·다꺼 ocid 실호출 200 확인). 캐시 무효화 — `CACHE_PATH` `/__ch5_cache/v5/char`→`/v6/char` · `CACHE_VER` `ch5-v10`→`ch5-v11`. payload 필드 이름 `ring_exchange` 는 그대로예요.
- **검증**: 신규 `tests/c5/v174_test.py` **111 PASS · 0 FAIL** (스펙 효율 엔진·UI·아이템 탭 위치·일반 월드 힐데/메이린 제외·결정석 총액·상위 보스·ring-reserve) · v142~v173 전부 0 FAIL(?v=174 26곳 · 노말→노멀 CUT_ORDER 정규화 · v158·v160·v165·v173 캐시 버전 기대값 갱신 · v173 일반 월드 아이템 기대값 갱신) · `render_test.py` report 168 / fail 0 / jserrors 0 · `dom_test.py` 실패 0 · `link_test.py` 35/0.
- **배포**: KOEYHNI/challengers `main` `7cfdaeb`→`11430ce` 푸시 → 라이브 `https://c5s.pages.dev/?v=174` (`?v=174` 26곳 · `?v=173` 0곳 · `c5_calc.js?v=174` 스펙 효율 코드 7곳) · `/api/char?name=뢰잔` `ring_exchange` 에 `special_ring_reserve_*` 키 정상 응답(200 · `ring-reserve-skill-equipment`) · 미니앱 `8b74d7c7-4bd3-4383-a0eb-ce5e006b07c7` 업데이트(페이지+79파일 · 백엔드 1파일 · `GET api/load` 200 301ms · **저장값 11개 유지**).
- **라이브 검증(390×844 · Playwright · JS 오류 0 · 문서 sw 390 = cw 390 · 카드 폭 340 · 타일 155×2열 · 라벨 잘림 0 · 배지 넘침 0)**: `browser/v174-live-m390-item-raejan-main.png` · `browser/v174-live-m390-item-raejan-detail.png` · `browser/v174-live-m390-item-gyaebow-main.png` · `browser/v174-live-m390-item-gyaebow-detail.png` · `browser/v174-live-m390-dash-gyaebow-crystal.png` (`work/v174/live174.json`).
  - 뢰잔 아이템 — 추천받기 아래 「스펙 효율」 주요 8타일(보공 40%당 공마% 10.6 · 보공 45% 12 · 추가방무 4.6 · 착용방무 11.6 · 9렙당2 0.14 · 크뎀 3% 2 · 공마 1당 9.16 · 올스탯 1%당 460) · 세부 13행(표 318px · 입력 142px · 보총뎀 40 → 10.109% · 공격력% 12 → 11.425% · 크뎀 8 → 4.868% · 방무(380) 40 → 4.395% · 올스탯% 9 → 8.574%) · 입력 45 → 11.382% 즉시 · 단위 주스탯 5,497 · 환산 2,164 · 저장 → 새로고침 뒤 세부 탭·값 45 유지 · 초기화 40/10.109% · 접기 본문 display none.
  - 걔보우(일반 월드) — 아이템 탭: 시세 추천 → 스펙 효율(7.8 · 8.8 · 6.7 · 17 · 0.13 · 1.3 · 7.25 · 513) → 이벤트·공지 (일자별 아이템 루트 0 · 메이린 0 · 힐데 0) · 현황판 결정석 한도 카드 `💰 주간 결정석 총 약 12.3억 메소 (1인 기준 · 12마리 · 다 잡았을 때)` · 보스·해방 탭 힐데 0 · 메이린 0 (보스컷 카드 17장).

## v173 (2026-12-21 KST · 육성 탭 NOW 추천에 1소재당 % 괄호 병기 · 야누스 배치도 있는 사냥터만 추천 · 6차 강화 기본 기준 기운 · hexa_stat 등 10개 필드 · 일반 월드 모드로 보기 · 일반 월드 챌섭 전용 UI 숨김)

- **⏱ 육성 NOW 카드 — 「1업 약 N~M소재 (1소재당 약 X~Y%)」 (`c5_tab_road.js` `granRecListHtml` · `granJaeFmt` · `granPctFmt` · `granExpFmt`)**: 사용자 지시 «1소재당 몇퍼차는지도표기해» · «약 77~80소재이옆에괄호로1소재당 몇퍼» 반영.
  - **본문 카드**: `1업 약 77~81소재` 바로 옆에 괄호로 `(1소재당 약 1.2~1.3%)`를 붙였어요(뢰잔 Lv.276 `빛이 약한 여름 4` · `⏱ 1업 약 77~81소재 (1소재당 약 1.2~1.3%)`). 소수점은 기존 `granExpFmt` 규칙(`p1 = (pctLo < 1 || Math.round(pctLo*10) === Math.round(pctHi*10)) ? 2 : 1`) 그대로예요 — 1% 미만이거나 한 자리 반올림이 같으면 소수 둘째 자리, 아니면 첫째 자리(예: Lv.285 `잔잔한 해안가 1` `1업 약 425~447소재 (1소재당 약 0.22~0.24%)` · `최상층 통로 2` `1업 약 483~509소재 (1소재당 약 0.20~0.21%)`).
  - **가로 스크롤 미니 카드 12장**: 메타 아래 `⏱ 1업 약 76~80소재 (1소재당 약 1.26~1.32%)` 형태로 같은 괄호 표기를 넣었어요. 좁은 폭(최대 168px)에서 잘리지 않게 `1업 …소재`와 `(1소재당 …%)`를 각각 `white-space:nowrap`으로 묶어 두 토막 사이에서만 줄이 바뀌게 했어요.
  - `granExpFmt`를 `granJaeFmt`+`granPctFmt`로 나눠 기존 사냥 시간 칩 출력은 그대로예요.
- **🧭 NOW 추천 — 야누스 배치도 있는 사냥터만 (`c5_tab_road.js` `granRecListHtml`)**: 사용자 지시 «야누스배치없는사냥터는 추천하지마» 반영. `janusRec(x.name)`이 있는 사냥터만 남겨 본문 카드·가로 스크롤 미니 카드 모두에서 `배치도 없음` 맵을 뺐어요. 상단 개수도 걸러진 목록 기준이에요 — 뢰잔 Lv.276 `15곳 → 13곳`(`색깔이 옅은 가을 2` · `빛이 약한 여름 3` 제외) · Lv.285 `14곳 → 11곳`. ±1레벨 사냥터가 없으면 기존 안내(Lv.306+), 사냥터는 있지만 배치도 있는 곳이 0곳일 때만 «±1레벨 사냥터 N곳에는 야누스 배치도가 없어 추천에서 뺐어요 — 배치도가 있는 사냥터만 추천해요» 안내가 나와요.
- **검증(1차 — 1소재당 %·야누스 필터)**: `tests/c5/v173_test.py` 44 PASS(1차) → 최종 **75 PASS · 0 FAIL** · v142~v172 전부 0 FAIL(?v=173 26곳 동기화 · 기대값 동기화: v158 · v160 · v165 · v168 · v169 · v170 · v171 · v172) · `render_test.py` report 168 / fail 0 / jserrors 0 · `dom_test.py` 실패 0 · `link_test.py` 35/0.
- **배포**: KOEYHNI/challengers `main` `67c26e8`→`b005253`(1차) → `e5d312e`(6차 기운·hexa_stat 10필드·팝업·일반 월드 정리) → `6affa2f`(시즌 배지 숨김) → `d0f9e1a`(paint 뒤 paintDday 재호출) 푸시 → 라이브 `https://c5s.pages.dev/?v=173` (`?v=173` 26곳 · `?v=172` 0곳 · `일반 월드 모드로 보기` 3곳 · `isGwD` 3곳 · `/api/char` 새 필드 10개 응답 확인 — 뢰잔/걔보우 `hexa_stat.open [1,2]` · `ring_exchange {}`(Open API 400)) · 미니앱 `8b74d7c7-4bd3-4383-a0eb-ce5e006b07c7` 업데이트(페이지+79파일 · 백엔드 1파일 · `GET api/load` 200 225ms · **저장값 11개 유지**).
- **라이브 검증 1차(390×844 · 육성 1소재당 %)**: `browser/v173-live-m390-yuksung-gyaebow-now.png` · `browser/v173-live-m390-yuksung-raejan-now.png` · `browser/v173-live-m390-yuksung-raejan.png`.
  - 걔보우 Lv.285: `NOW · Lv.285 기준 · 몹 Lv.284~286 사냥터 11곳 · 카르시온` · 본문 `잔잔한 해안가 1` `⏱ 1업 약 472~500소재 (1소재당 약 0.20~0.21%)` · 미니 카드 10장 모두 1소재당 %(`잔잔한 해안가 2` `⏱ 1업 약 472~500소재 (1소재당 약 0.20~0.21%)` · `거대 산호 군락 2` `478~506소재 (0.20~0.21%)`) · 「배치도 없음」 0.
  - 뢰잔 Lv.276: `NOW · Lv.276 기준 · 몹 Lv.275~277 사냥터 13곳 · 도원경` · 본문 `빛이 약한 여름 4` `⏱ 1업 약 77~81소재 (1소재당 약 1.2~1.3%)` · 미니 카드 12장(`색깔이 옅은 가을 3` `⏱ 1업 약 76~80소재 (1소재당 약 1.26~1.32%)`) · 가을 2·여름 3 제외 · 미니 카드 실측 168×102 · nowrap 조각 최대 114px(내부 폭 152px)로 잘림 0.

- **🔥 6차 강화 순서 기본 기준 — 솔 에르다 기운 (`c5_tab_dash.js` `hxState` · `hx` 클릭 위임 · `index.html` `CH5.devGet` 선연결)**: 사용자 지시 «히어로+보우마스터 있는데 지금 이거 업데이트해야할게 있어?» → «6차 강화 순서 기준 기운으로 기본» 반영. 「지금 강화해야 할 6차 코어」(히어로 탭)·「6차 강화 순서 추천」(직업 탭)의 `무엇을 아낄까` 기본이 **솔 에르다 기운(M)** 이에요. 예전 저장값 `ch5_hx` 에 `eff:"P"` 만 남아 있고 `effSet`(직접 고른 기록)이 없으면 기운으로 읽어요 — 직접 `솔 에르다 조각`을 누른 경우(`effSet:true`)만 조각 기준을 유지하고, 초기화(↻)하면 기운/`effSet:false`로 돌아가요.
  - 부팅 순서 버그도 고쳤어요: `CH5.devGet/devSet/devDel` 이 `boot()` 첫 렌더보다 뒤에 붙어 있어 첫 렌더의 `hxState` 가 저장값(쿠키 `ch5d_ch5_hx`)을 못 읽고 기본값으로 굳었어요 → `CH5` 객체에 저장소 함수를 먼저 넣어 **저장된 기준이 새로고침 뒤에도 유지**돼요.
- **🧩 헥사스탯 열림 판별 + `/api/char` 10개 필드 (`functions/api/char.js` · `app.py` · `c5_tab_dash.js`)**: 넥슨 Open API `character/hexamatrix-stat`(→`hexa_stat`, `cores[].no/open/grade/main/sub1/sub2/level_sum`)을 추가하고, 이미 열린 헥사스탯 N 은 6차 코어 추천/진행 판별(`myCoreLv` · `hxHexaStatOpen` · `hxHexaStatNo` · `diagCharFeedback`)에서 완료로 봐 「1~6순위」에서 빼요(뢰잔 hexa_stat 1·2번 열림 → `c5hx-t X met` · 「→ Lv.1 헥사스탯 1」 제외).
  - 함께 추가한 `/api/char` 필드 10개(둘 다 백엔드 · 빈 응답/null 은 `{}` 안전): `hexa_stat`(위 정규화) · `vmatrix`(character/vmatrix) · `hyper_stat`(character/hyper-stat) · `set_effect`(character/set-effect) · `propensity`(character/propensity) · `pet_equipment`(character/pet-equipment) · `ring_exchange`(character/ring-exchange-skill-equipment) · `union_info`(user/union) · `union_artifact`(user/union-artifact) · `union_raider`(user/union-raider). ※ `ring-exchange-skill-equipment` 는 현재 Open API 가 400(`OPENAPI00004`)을 돌려줘 `{}` 로 들어와요(서비스 종료 추정 — 후속 `character/ring-reserve-skill-equipment` 사용 여부는 별도 확인).
  - 캐시 버전 갱신: `functions/api/char.js` `CACHE_PATH` `/__ch5_cache/v4/char`→`/v5/char` · `app.py` `CACHE_VER` `ch5-v9`→`ch5-v10`.
- **🌐 일반 월드 등록 팝업 — 「일반 월드 모드로 보기」 (`index.html` `openSetupModal` 일반 월드 분기)**: 사용자 지시 «저팝업창에선 뭐뭐못쓴다안내하면되고». 안내를 두 줄로 정리했어요 — 못 쓰는 것: 챌린저스 시즌5 전용(티어 · 목표 티어 · 패스 4종 · 챌섭 점수 · 서플라이/리프) / 쓸 수 있는 것: 스펙 · 장비 · 환산 · 보스컷 · 아이템 추천 · 육성 · 직업 · 주간 보스. 버튼은 `[취소]` `[일반 월드 모드로 보기]` 이고, 누르면 수동 레벨·직업 설정창 없이 API 레벨·직업 그대로 **일반 월드 모드**로 바로 열려요(`data-gw-ok="1"` → `manualOpen=false` · `setupRestore=null` · 등록 유지).
- **🕌 일반 월드 — 챌섭 전용 UI 숨김 (`c5_tab_dash.js` · `c5_tab_road.js` · `c5_tab_rest.js`)**: 사용자 지시 «못쓰거나 필요없는건 안나오게하면되지않을까 일반캐릭입렫하면» 반영. 일반 월드(걔보우 · 엘리시움)에서 챌섭 시즌5 전용 블록을 아예 그리지 않아요.
  - **현황판**: 브론즈~슈챌 티어 뱃지·사다리(`tierStrip`)·`일반 월드 · 챌린저스 미참여` 칩·챌린저스 티어 점수 카드(`tierBlock`)·시점별 STEP(`stepsSection`)·오늘의 코멘트의 `시즌5 · N일차` 표기·상단 헤더 `시즌5 · N일차` 배지(`paintDday`) 숨김. 해방을 마친 캐릭터의 제네시스 해방 카드도 숨김(미해방이면 유지). 유지: 7×6 장비·프리셋·전투력/보스컷/환산/헥사 칩·환산 기준 안내·오늘의 코멘트·심볼·주간 결정석·용어 풀이.
  - **육성**: 상단 `일반 월드 전용 안내`(worldGuard) 박스 제거 · 루트 소개 문구 짧게. 유지: NOW 추천 사냥터(1소재당 % 포함)·사냥 도구/도핑·레벨 구간·심볼.
  - **보스·해방**: `보스 조합 참고 (챌린저스 티어별)` 섹션·안내 숨김 · 인트로 「스케줄러 → 주차별 보스 → 해방 계산기」. 유지: 스케줄러·보스컷 배율·주차별 보스 일정·해방 일정 계산기·공지.
  - **티어·계산**: 챌린저스 티어 현황판·계산기·기준표 대신 한 줄 안내(`일반 월드 캐릭터 — 티어·점수 계산기는 챌린저스 월드 전용 · 보스컷은 보스·해방 탭, 스펙업 추천은 아이템 탭`).
  - **아이템**: 상단 안내·`🌐 일반 월드에서 해당 없음 — 챌린저스 전용 N` 접이식 목록·코인샵/티어/패스 보상 줄 숨김 · Day 1·순서·원칙·1.2.422 메이린 안내 짧게 정리. 유지: 시세 스냅샷 기준 스펙업 추천(옥션 시세 기준)·일자별 아이템 루트(레벨·장비 기준)·이벤트 공지.
  - **직업**: 그대로(6차 추천·강화 순서·코강·링크·극딜).
- **검증**: 신규 `tests/c5/v173_test.py` **75 PASS · 0 FAIL** (1소재당 %·야누스 필터·기운 기본/저장값 마이그레이션·hexa_stat·10개 필드·팝업·일반 월드 6탭) · v142~v172 전부 0 FAIL · `render_test.py` report 168 / fail 0 / jserrors 0 · `dom_test.py` 실패 0 · `link_test.py` 35/0 (기대값 동기화: v158·v160·v165 캐시 버전 · v158 buildPayload 인자 · v171 일반 월드 모달 버튼).

- **라이브 검증 2차(390×844 · Playwright · 일반 월드 걔보우 · JS 오류 0 · 문서 sw 390 = cw 390)**: `browser/v173-live-m390-gw-popup.png` · `browser/v173-live-m390-gw-dash.png` · `browser/v173-live-m390-gw-dash-diag.png` · `browser/v173-live-m390-gw-yuksung.png` · `browser/v173-live-m390-gw-boss.png` · `browser/v173-live-m390-gw-tier.png` · `browser/v173-live-m390-gw-item.png` · `browser/v173-live-m390-gw-job.png` · `browser/v173-live-m390-gw-dash2.png` (`work/v173/live173_gw.json` · `live173_gw2.json`).
  - 팝업: `일반 월드 캐릭터예요 — 아래 챌린저스 시즌5 전용 기능은 쓸 수 없어요 · 티어 · 목표 티어 · 패스 4종 · 챌섭 점수 · 서플라이/리프` + `그 외 스펙 · 장비 · 환산 · 보스컷 · 아이템 추천 · 육성 · 직업 · 주간 보스 기능은 그대로 써요` + 버튼 `취소` / `일반 월드 모드로 보기`(`data-gw-ok="1"`). 클릭 후 `setup_hidden true · manualOpen false · manualOnly false · Lv.285 · 엘리시움` — 수동 레벨·직업 설정창 없이 바로 일반 월드 모드.
  - 6탭 텍스트: 현황판 `textlen 1761`(티어 뱃지·시즌 점수 카드·STEP·`클리어 보스 입력`·`시즌5 ·` 0건 · 7×6 장비·전투력/보스컷/환산/헥사·오늘의 코멘트·심볼·결정석 유지) · 육성 4101(`일반 월드 전용 안내` 0 · NOW `Lv.285 11곳 · 잔잔한 해안가 1 ⏱ 1업 약 472~500소재 (1소재당 약 0.20~0.21%)`) · 보스·해방 5945(`보스 조합 참고` 0 · `스케줄러 → 주차별 보스 → 해방 계산기 순서`) · 티어·계산 110(한 줄 안내 `일반 월드 · 챌린저스 티어·점수 계산기는 챌린저스 월드 전용이라 표시하지 않아요` + 보스컷·스펙업 안내) · 아이템 3441(`일반 월드에서 해당 없음` 0 · `시세 스냅샷 기준 스펙업 추천`·`일반 월드 — 옥션 시세 기준 추천`·`일자별 아이템 루트` 유지) · 직업 4494(`다음에 올릴 6차 코어`·`추천 강화 순서`·`6차 강화 순서 추천`).
  - 헤더 시즌 배지: 걔보우 `시즌5 · 5일차` `display:none`(0×0) · 뢰잔 `시즌5 · 5일차` 표시(73×22).

## v172 (2026-12-21 KST · 보스컷 IMG_4829 20타일 1:1 (maplescouter 판정 밴드·LV/S/F/N 배지·입장 불가능·고정 순서·적용 헥사환산·적용중인 보스 시간 : 20분) · 걔보우 보스 세팅 P2 자동 선택 · 에테르넬 아처후드=상의 · 일반 월드 아이템 추천)

- **⚔️ 보스컷 20타일 1:1 교정 (`core.js` `cutBandOf`·`bossCutRows`, `c5_spec.js` `verdict`·`gateOf`·`cutBadge`·`rows`·`sBadgeOf`, `index.html` `BOSS_GATE_FIX`, `c5_tab_rest.js` `specTableBody`·`routeBody`)**: 사용자 스크린샷 `IMG_4829`(maplescouter 뢰잔 보스컷 · «환산꺼야이게» · «보스컷수정해»)를 1:1 대조해 바로잡았어요.
  - **판정 밴드 — maplescouter 색·문구 그대로**: ≥250% 솔플 여유컷(빨강) · 200~250% 솔플 여유컷(초록) · 150~200% 솔플 가능(초록) · 110~150% 솔플 가능(주황) · 90~110% 솔플 최소컷(주황) · 6인 25~90% 파티격 가능(파랑) · 15~25% 파티 최소컷(보라) · 그 아래 불가능(회색) · 3인 파랑 ≥36%·보라 ≥30% · 2인 파랑 ≥55%·보라 ≥45% · 1인(힐데)은 파티 없음.
  - **입장 불가능 — 입장 레벨만 막고 포스는 막지 않음**: 상태 라벨을 «Lv.280 필요»·«아케인포스 1320 필요» 같은 게이트 문구가 덮던 것을 maplescouter 처럼 **입장 레벨 미만만 «입장 불가능»(회색)** 으로 두고, 포스 부족은 **F 배지 + 배율 반영**만 해요(하드 검은 마법사 132.2% 는 입장 가능 · F). `BOSS_GATE_FIX` 에 공식 입장 레벨 추가(세렌 260 · 칼로스 265 · 대적자 270 · 카링 275 · 벨로나/흉성 280 · 익스트림 검은 마법사 275 · 보스 레벨 280).
  - **배지 LV · S · F · N**: 좌상단 빨간 배지 **LV**(레벨로 인한 데미지 손실) · **S**(해당 지역 어센틱 심볼이 최고 레벨 11 아님 — 세렌·칼로스·대적자·카링·림보·발드릭스·유피테르·벨로나·흉성) · **F**(포스로 인한 데미지 손실) 세로 스택, 우상단 노란 배지 **N**(보스 배율 변경 — 힐데 3종 · `nBadge: true`). 뢰잔 20타일 배지가 스크린과 전부 일치해요(예: 노말 대적자 LV·S·F 불가능 25.29% · 이지 대적자 S 솔플 가능 113.4% · 하드 세렌 LV·S 파티격 가능 80.30% · 노말 힐데 N 솔플 여유컷 278.2%).
  - **고정 순서 · 15%~1000% 범위 · 적용 헥사환산 · 보스 시간**: 보스·해방 탭 보스컷 표를 maplescouter «내 기준보기» 처럼 **15% ≤ 배율 < 1000%** 구간만 **53타일 고정 순서**(익스트림 발드릭스 → … → 노멀 데미안)로 그리고, 카드 위 숫자를 요구 헥사환산 대신 **레벨·포스 반영 적용 헥사환산**(보스380 방어율은 헥사환산 · 300 방어율은 헥사300에 반영 배율^(1/2.4248))으로 바꿨어요. 각주에 **적용중인 보스 시간 : 20분** · LV/S/F/N 범례를 넣었어요. 뢰잔 픽스처에서 20타일 순서·배율·판정·배지가 IMG_4829 와 1:1 이에요(자체 엔진 헥사환산 기준이라 적자리 점수 숫자는 maplescouter 표시값과 0.6~5% 차이가 있어요 — 배율 %는 0.01% 이내 일치).
  - **현황판 2×2 `보스컷` 칩**: 다음 컷·최고 컷 계산은 그대로(뢰잔 「보스컷 대적자 이지」 유지) — 포스 게이트로 막던 보스가 후보에 들어와도 최고 컷은 이지 대적자예요.
- **🏹 걔보우 보스 세팅 자동 선택 P2 (`functions/api/char.js` · `functions/api/spec.js` · `app.py` · `core.js` `pickPresets`)**: 사용자 지시 «걔보우» — 사냥 세팅 P1(어비스 헌터스 링 + 칭호)이 점수만 높아 자동 선택되던 것을 고쳤어요. **사냥용 특수 반지(어비스 헌터스 링)는 사냥 신호(farm +1)** 로 세고, **보스용 시드링(리스트레인트·컨티뉴어스·웨폰퍼프·리스크테이커·링 오브 썸·소울 컨트랙트 + srl > 0)** 이 든 프리셋을 보스 세팅으로 우선해요(잠재 사냥 줄 최소 → 보스 시드링 최대 → 점수 최대 → 줄 수 최대). 걔보우는 P1·P3 사냥 신호 1 vs **P2(컨티뉴어스 링 Lv.4 + 예비 리스트레인트 링 Lv.3) 사냥 0 · 시드링 2 → P2 자동 선택**. 4개 백엔드/엔진에 같은 규칙을 넣었어요.
- **🪖 에테르넬 아처후드 = 궁수 상의 (`c5_calc.js` `priceEternalSlot` · `itemSlotKey` · `renderEternalTableHtml`)**: 사용자 정정 «아처후드는 모자가 아니라 상의임». 부위 정규식을 **모자 `/헬름|햇|반다나|모자/` · 상의 `/아머|로브|후드|셔츠|코트|상의/`** 로 고치고, 아이템프라이스 `item_slot` 이 아처후드를 모자로·어깨장식을 «어깨장식»으로 주는 문제 때문에 **에테르넬은 이름으로 먼저 분류**(어깨장식 → 견장)하게 했어요. 5직업×7부위 **에테르넬 35종 전수 1:1** 확인 — 아처후드 상의/궁수 · 아처햇 모자/궁수, 35칸 모두 채워져요. 같은 칸 여러 종 두 줄 표시 함수는 남겨 두고 각주는 두 종 이상일 때만 붙여요.
- **🌐 일반 월드 아이템 추천 (`c5_calc.js` `renderPriceAdviceHtml` · `priceAllRoleLabel`, `c5_tab_rest.js` renderItem 안내)**: 사용자 지시 «일반월드캐릭터여도 아이템추천받게해줘». 일반 월드(다꺼·걔보우)에서 «구매 순서·코인 계획은 챌린저스 월드 전용이라 표시하지 않아요»로 추천 목록을 통째로 막던 것을 풀었어요. 이제 일반 월드도 **실제 착용 장비·옥션 시세 기준 전체 아이템(칠흑·여명·에테르넬·아케인·시드링) 억당 효율 추천**과 «전체 N개 보기»를 그대로 받아요 — 챌린저스 전용 구매 순서·코인 계획·무료 시드링 안내만 빼요.
- **검증**: 신규 `tests/c5/v172_test.py` 56 PASS · 0 FAIL (20타일 1:1 · 걔보우 P2 · 에테르넬 35종 · 일반 월드 추천) · v142~v171 전부 0 FAIL(?v=172 26곳 동기화 · 기대값 동기화: v152·v159·v171) · `render_test.py` report 168 / fail 0 / jserrors 0 · `dom_test.py` 실패 0 · `link_test.py` 35/0.
- **배포**: KOEYHNI/challengers `main` `c44cecc`→`216c713` 푸시 → 라이브 `https://c5s.pages.dev/?v=172` (`?v=172` 26곳 · `?v=171` 0곳 · c5_*.js `?v=172`) · `/api/char?name=걔보우` `preset.no 2` (P2 컨티뉴어스+리스트레인트) · 미니앱 `8b74d7c7-4bd3-4383-a0eb-ce5e006b07c7` 업데이트(페이지+79파일 · 백엔드 1파일 · `GET api/load` 200 490ms · **저장값 11개 유지**).
- **라이브 검증(390×844 · Playwright · JS 오류 0 · 가로 넘침 0 = sw 390)**: `browser/v172-live-m390-dash.png` · `browser/v172-live-m390-boss-cut.png` · `browser/v172-live-m390-gyaebow-dash.png` · `browser/v172-live-m390-gyaebow-item.png`.
  - 뢰잔 보스·해방: 보스컷 기준표 20장이 고정 순서대로 렌더 — 예 `카링|normal 파티 최소컷 17.23% LV,S,F` · `스우|extreme 불가능 26.91% LV` · `힐데|extreme 입장 불가능 31.99% LV,N` · `대적자|normal 파티격 가능 44.13% LV,S,F` · `칼로스|normal 파티격 가능 60.03% LV,S,F` · `힐데|hard 입장 불가능 72.93% LV,N` · `대적자|easy 솔플 가능 197.9% S` · `칼로스|easy 솔플 여유컷 248.7% S` · `검은 마법사|hard 솔플 여유컷 230.7% LV,F` · `힐데|normal 솔플 여유컷 485.5% N` · `더스크|chaos 솔플 여유컷 730.3%` — 옛 게이트 문구(`Lv.280 필요`·`아케인포스 1320 필요`) 0건 · 각주 `적용중인 보스 시간 : 20분`·LV/S/F/N 범례 표시. (현재 뢰잔은 오전 픽스처보다 스펙이 올라 환산 54,882 · 헥사 43,839 기준으로 배율이 바뀌어요 — 픽스처 기준 20타일 1:1 은 `v172_test.py` 가 검증.)
  - 현황판 2×2 칩: 뢰잔 `전투력 7,942만 · 보스컷 카링 이지 · 환산 54,882 (추정) · 헥사 43,839 (추정)` — 자동 선택 보스 세팅은 P2(현재 장착 P2). 걔보우 `전투력 1억 5,193만 · 보스컷 카링 이지 · 환산 54,930 (추정) · 헥사 43,336 (추정)` — `DK.pickPresets()` `eq:2` (P2 컨티뉴어스+리스트레인트) 자동 선택 확인.
  - 걔보우 아이템 탭(일반 월드): `✨ 추천받기` → `🎯 추천 아이템 · 전체 아이템 · 직작·완작 포함 · 억당 효율순` + `🌐 일반 월드 — … 칠흑·여명·에테르넬·아케인·시드링 모두 그대로 추천해요` · 첫 줄 `18성 루즈 컨트롤 머신 마크 … 칠흑 26.89억 · 억당 +57.6` · `전체 329개 보기` · 시드링 `리스트레인트 링 Lv.4 30.56억 / 컨티뉴어스 링 Lv.4 25억`. 옛 차단 안내 없음.

## v171 (2026-12-21 KST · 뮤즈 10:19 점검보고 P1 4건 수정 — 미등록 초기화 새로고침 유지 · 해방 완료 캐릭터 일정 숨김 · 등록 취소 안내 · 에테르넬 두 종 표시 · 하단 시즌 문구 3줄)

- **🧮 미등록(손님) 초기화 새로고침 유지 (`c5_calc.js` `guestKey` · `_read` · `_write`)**: 뮤즈 12-21 P1 «티어 초기화 후 새로고침 불일치» 수정. 미등록 상태에서는 `_write` 가 세션 메모리에만 저장해서 새로고침하면 초기화(0점)가 사라지고 계산기가 기본 프리셋 Lv.285·118,900점으로 되살아났어요(티어 현황 0/110,000·현황판 —/110,000과 충돌). 이제 캐릭터가 없을 때만 쓰는 **손님 전용 키 `@__guest`** 에 저장·복원해요 — 캐릭터 공용 키(`c5c_cw_v1`)는 그대로 읽지 않아 다른 캐릭터 값이 스며들지 않아요. 등록 캐릭터 저장 경로는 종전 그대로.
- **🔓 해방 완료 캐릭터 — 보스·해방 탭 시뮬레이션 일정 숨김 (`c5_tab_rest.js` `weeksBody` · `renderBoss`)**: 뮤즈 P1 «해방 완료 캐릭터에게도 해방 예상 1/1 표시» 수정. `liberation.done` 캐릭터(다꺼 · 제네시스 무기 잠재 보유)에게는 ② 해방 예상 날짜·주차별 보스 일정 카드 대신 「이 캐릭터는 이미 해방을 마쳤어요 — 제네시스 무기 해방 완료(흔적 6,500)예요 · 새 캐릭터 일정은 아래 해방 일정 계산기에서」 안내만 보여요. 섹션 부제도 `해방 완료 · 새 캐릭터 일정은 아래 계산기` / `해방 완료 — 새 캐릭터 계산 시 열기` 로 바뀌고, 해방 전 캐릭터·기존 렌더는 그대로예요.
- **📝 등록 설정 모달 취소 안내 (`index.html` `openSetupModal`)**: 뮤즈 P1 «등록 직후 설정 창에서 취소하면 등록이 되돌아감» 대응. 동작(취소=등록 원복)은 의도된 사양 그대로 두고, 새 캐릭터 등록 모달(챌린저스·일반 월드 모두)의 버튼 위에 `취소하면 <닉네임> 등록이 취소돼요 — 등록을 유지하려면 <설정 적용하고 등록/설정 적용하고 시작/레벨 · 직업 설정 열기>를 눌러 주세요` 안내를 넣었어요. 목표·패스만 바꾸는 설정 모달(닉네임 없음)에는 나오지 않아요.
- **🪖 에테르넬 시세표 — 같은 칸 여러 종 모두 표시 (`c5_calc.js` `renderEternalTableHtml` · CSS `.c5p-etl`)**: 뮤즈 P1 «궁수 모자 아처후드·아처햇이 한 칸에 묶여 외 1건» 수정. 같은 부위×직업 칸에 두 종 이상이면 최저가 + `외 1` 대신 **종별로 이름과 가격을 두 줄**로 보여 줘요 — 예: 궁수 모자 `아처후드 0.07 ▼` · `아처햇 0.1`(실시간 `에테르넬 아처후드 650만` · `에테르넬 아처햇 997.8만`). 각 줄 색은 직전 대비 등락 클래스, 툴팁은 종전처럼 전체 종 가격·등락을 적고, 시세표 각주도 «종별로 이름·가격을 함께 표시해요»로 바꿨어요.
- **✂️ 하단 시즌 문구 3줄 분리 (`index.html` footer)**: `챌린저스 시즌5 SELECTION` / `육성: 2026.12.17 ~ 2027.03.18 점검 전` / `이벤트 적립 마감: 2027.03.17 23:59` 로 나눴어요. («더보기 (6)» → «전체 6개 보기» 는 v139 반영돼 있어 그대로.)
- **검증**: 신규 `tests/c5/v171_test.py` 45 PASS · 0 FAIL · v142~v170 0 FAIL(?v=171 26곳 동기화 · v168~v170 notes 검색 범위 갱신) · `render_test.py` 168/0/0 · `dom_test.py` 실패 0 · `link_test.py` 35/0.
- **배포**: KOEYHNI/challengers `main` `8154a0c`→`b80f152` 푸시 → 라이브 `https://c5s.pages.dev/?v=171` (`?v=171` 26곳 · `?v=170` 0곳 · index.html·c5_calc.js·c5_tab_rest.js v171 반영) · 미니앱 `8b74d7c7-4bd3-4383-a0eb-ce5e006b07c7` 업데이트(저장값 11개 유지).
- **라이브 검증(390×844 · Playwright · JS 오류 0 · 문서 가로 넘침 0 = sw 390)**: 6탭 스크린샷 `browser/v171-live-m390-tab1.png`~`tab6.png`. 뢰잔(챌린저스·해방 전): 보스·해방 탭 `해방 예상` 유지·`이미 해방을 마쳤어요` 없음. 다꺼(해방 완료): 보스·해방 탭 `해방 예상` 없음·`이미 해방을 마쳤어요`·`제네시스 무기 해방 완료(흔적 6,500)`·주차별 부제 `해방 완료 · 새 캐릭터 일정은 아래 계산기`·계산기 부제 `해방 완료 — 새 캐릭터 계산 시 열기` (`browser/v171-live-m390-boss-dakko.png` · `v171-live-m390-boss-dakko-done.png` · `v171-live-m390-boss-dakko-calc.png`). 미등록: 티어·계산 초기화 직후 0점 → 새로고침 뒤에도 0점·Lv.0·cleared·`초기화됨` (`v171-live-m390-guest-reset-before-reload.png` · `v171-live-m390-guest-reset-after-reload.png`). 다꺼 등록 모달(일반 월드): `취소하면 다꺼 등록이 취소돼요 — 등록을 유지하려면 레벨 · 직업 설정 열기를 눌러 주세요.` (`v171-live-m390-register-modal.png`). 아이템 탭 에테르넬 궁수 모자: `아처후드 0.06 ▼` · `아처햇 0.1` 두 줄(외 1 없음 · 각주 `종별로 이름·가격을 함께 표시해요`) (`v171-live-m390-eternal.png`). 하단 시즌 문구 3줄(`챌린저스 시즌5 SELECTION` / `육성: 2026.12.17 ~ 2027.03.18 점검 전` / `이벤트 적립 마감: 2027.03.17 23:59`).

## v170 (2026-12-21 KST · 전 탭 텍스트 축약·줄바꿈 정리 · 육성 NOW 1위 파운틴 없음 우선)

- **✂️ 전 탭 텍스트 축약·줄바꿈 (`index.html` · `c5_tab_dash.js` · `c5_tab_road.js` · `c5_tab_rest.js` · `c5_calc.js` · `c5_hero.js` · `c5_jobs_*.js`)**: 길게 붙던 안내·설명 문구를 짧은 `~아요` 해요체로 줄이고 의미 단위로 `<br>`를 넣었어요. 고유명사·수치·스킬명·보스명·게임 데이터는 그대로예요.
  - **현황판**: 랭킹 안내를 `1~3월드 슈챌 1~999위 · 챌린저 1,000위~ / 4월드 슈챌 1~50위 · 챌린저 51위~`로 줄이고, 보스 입력 빈 안내(`체크한 보스 없음 — 클리어한 보스를 찍으면 점수가 정확해져요`), 환산 장비 안내(`전투력은 보스 세팅 기준(접속 장비가 보스 세팅이면 API 그대로)`, `기준: 실제 장비 + 어빌·유니온·링크·심볼·6차 (미리보기와 달라요)`), 해방 카드·심볼 만렙 예상(`가장 늦는 심볼은 … 만렙(137일) · 하루 30개 기준`), 등록 취소 안내, 보약 공식 사양·9주차 여유분·260 전 복약 안내(`260 전에는 선인장부터 … 재료: 레벨 범위 몹 2,000마리마다 → 선인장 5 + 대추야자 5`)를 줄이고 줄바꿈했어요. 일반 월드 STEP 안내·직업정보 각주·프리셋 팝오버 안내·직업 탭 메카닉 리마스터 안내도 짧게 다듬었어요. 6차 코어 추천 안내는 2~3줄로 끊었어요.
  - **육성**: NOW 안내(`몹 레벨 ±1이면 경험치 +20% · 사냥터 이름을 누르면 배치도가 떠요`), 타일 안내(`사용법·타이밍·공식 링크`), 대체 사냥터 안내, 블루베리 농장 하단 안내(레벨별 이득 2줄 분리), 육성 루트 인트로 4줄·정원 확대 공지(`챌스 1~3월드 260+ 개인화 필드 8명 → 10명`), 지난 레벨 STEP 라벨(`지난 레벨 STEP — 눌러서 다시 보기(체크 집계 제외)`), 1.2.422 반영 각주, D.Va 설명, 도원경·아르테니아 등 구간 메모와 사우나·상급 EXP 구간 설명, 구간별 소요 일수 메모를 축약·줄바꿈했어요.
  - **보스·해방**: 부제(`스케줄러 → 그랜드마스터 루트 → 주차별 보스 → 해방 계산기 순서`), 프리셋 기준 안내, 스케줄러 요약(`이번 주 보스 완료 13 / 등록 10종 — 결정석 칸(12/12)과 다른 숫자 · 스케줄러 기준`), 자동 흔적 줄, 보스 루트 안내(`아래 루트는 목표를 채우는 최소 보스 조합 … 회색 행 = 이 루트에서 안 잡는 보스`), 아이템 버닝 안내, 보스컷 표 각주, 패스 기준 일정 안내, 저레벨 경고를 짧게 나눴어요.
  - **티어·계산**: 티어 계산기 게이트·코인 안내(`· 게이지 %는 버림 · 🔒 = 점수는 찼지만 힐데 게이트 미통과(99%에서 멈춤)`), 다음 티어·게이트 경고, 해방 계산기 두 기준 안내(`계산기 패스 ≠ 설정 패스 — 계산기 … · 설정 …`), 초기화·빠른 설정 안내를 줄이고 줄바꿈했어요.
  - **아이템**: 일자별 아이템 루트 범례(배지·취소선·택1 집계 1칸·STEP 번호)를 3줄로 압축하고, 1.2.422 해방 미션 안내를 짧게 적었어요.
  - **직업**: 히어로·직업 팁 라벨 `1분 준극딜(챌섭 기준)` → `준극딜(챌섭) —`으로 줄이고(c5_jobs_data 15 · p2 13 · p3 19곳), 극딜/준극딜/평딜 설명 템플릿 문장을 짧게 정리했어요. 히어로 어빌리티·전용 젬스톤 안내도 축약했어요.
- **🧭 육성 NOW 1위 선정 — 파운틴 없음 우선 (`c5_tab_road.js` `granRecListHtml` `rankOf`)**: `±1레벨` 사냥터의 젠(마릿수)이 같을 때 **파운틴 없이 3야누스만 도는 맵(`f` 없음)**을 경험치·몹 레벨보다 먼저 보도록 순서를 `[포스 충족, 배치도 있음, 젠, 파운틴 없음, 경험치, 몹 레벨]`로 바꿨어요. 뢰잔 Lv.276 기준 본문 카드가 `색깔이 옅은 가을 3`(39마리 · 파운틴) → **`빛이 약한 여름 4`**(몹 Lv.276 · 39마리 · 어센틱 260 · ⏱ 1업 약 77~81소재 · 🌿 3야누스)로 바뀌고, 나머지 14곳은 가로 스크롤 미니 카드 그대로예요.
- **검증**: 신규 `tests/c5/v170_test.py` · v142~v169 전부 0 FAIL(버전 `?v=170` 26곳 · 기대값 동기화: v143·v144·v145·v148·v150·v151·v153·v159·v160·v168·v169) · `render_test.py` report 168 · fail 0 · jserrors 0 · `dom_test.py` 실패 0 · `link_test.py` 35/0. 로컬 390×844 프리뷰: 6탭 가로 넘침 0 · JS 오류 0.
- **배포**: KOEYHNI/challengers `main` `3ba6a2c`→`8bcadf3` 푸시 → 라이브 `https://c5s.pages.dev/?v=170` (`?v=170` 26곳 · `?v=169` 0곳 · c5_tab_road.js 2.9.0 · core.js `NONHERO_FIT` 200) · 미니앱 `8b74d7c7-4bd3-4383-a0eb-ce5e006b07c7` 업데이트(페이지+79파일 · 백엔드 1파일 · `GET api/load` 200·402ms · **저장값 11개 유지**).
- **라이브 검증(390×844 · 뢰잔 · JS 오류 0 · 가로 넘침 0)**: 6탭(현황판·육성·보스·해방·티어·계산·아이템·직업) 스크린샷 `browser/v170-live-top-390.png` · `browser/v170-live-yuksung-390.png` · `browser/v170-live-boss-390.png` · `browser/v170-live-tier-390.png` · `browser/v170-live-item-390.png` · `browser/v170-live-job-390.png` · `scrollWidth 390`. 현황판 랭킹 2줄(`1~3월드 슈챌 1~999위 · 챌린저 1,000위~ / 4월드 슈챌 1~50위 · 챌린저 51위~`) · 보스 입력 안내(`체크한 보스 13종 · 보스 미션 +38,600점`, `클리어한 보스를 찍으면 레벨·주간 미션 점수까지 자동 계산돼요`) · 육성 NOW 헤더 `NOW · Lv.276 기준 · 몹 Lv.275~277 사냥터 15곳 · 도원경` · 본문 카드 **`빛이 약한 여름 4`**(몹 Lv.276 · 39마리 · 어센틱 260 · ⏱ 1업 약 77~81소재 · 🌿 3야누스 — 파운틴 없음) · 미니 카드 첫 장 `색깔이 옅은 가을 2`·`색깔이 옅은 가을 3`(배치도) · 보스·해방 부제 `스케줄러 → 그랜드마스터 루트 → 주차별 보스 → 해방 계산기 순서` · 스케줄러 `이번 주 보스 완료 13 / 등록 10종 — 결정석 칸(12/12)과 다른 숫자 · 스케줄러 기준` · 직업 탭 `환산주스탯 기준 솔 에르다 조각을 아끼는 1~6순위` 4줄 안내.

## v169 (2026-12-21 KST · 전직업 149표본 환산·헥사 통합 교정 · IMG_4826 20보스컷 1:1 재보정 · 비히어로 보스300 동적 배율 · 육성 탭 NOW 카드 레이아웃)

- **🧮 비히어로 46직업 환산 통합 보정 (`core.js` `NONHERO_FIT`·`nonHeroFitMult`·`dopeComp`·`class_coef_extra.js` `CLASS_COEF_EXTRA`·`CLASS_COEF_FIT`)**: maplescouter 실측 149표본(48직업 · 히어로·레테 제외)으로 7특성 회귀를 적합해 비히어로 환산을 전면 재보정했어요. 히어로·레테는 종전 경로 그대로(1).
  - `배율 = exp(0.3397·ln(방무380/0.94) − 0.2021·dxC + 0.0224·dxC² − 0.1628·챌린저스 − 0.2444·저코어 − 0.3352·ln(1+최종뎀/100) + 0.2579·ln(최공/1만))` (방무380 = max(1e-4, 1−3.8·(1−IED/100)) · dxC = ln(스공곡선/1e6)−5.4 · 저코어 = max(0,100−코어합)/100 · 최공 = max(공격력, 마력)).
  - 사이트 환산에는 도핑(보공 +50·크뎀 +30·공격력 +20)이 빠져 있어 앱이 도핑 켠 상태로 계산하는 몫(`dopeComp`)을 되돌렸어요.
  - `CLASS_COEF_EXTRA` 비히어로 46직업 전면 재산출(예: 아크메이지(불,독) 0.9379→1.6386 · 비숍 0.9621→1.5887 · 렌 1.1626→1.5437 · 보우마스터 1.1348→1.1887) · `CLASS_COEF_FIT` stale 정리(46직업 n·잔차 범위·rms·표본명). 듀얼블레이더 키 누락(기본계수 0.72로 떨어지던 3표본) 수정.
  - **149표본 380 일반 잔차**: rms 13.87% → **5.16%** · 중앙 +2.57% → **+0.31%** · ±5% 이내 38.9% → **66.4%** · ±10% 이내 63.8% → **96.0%** · 최대 +60.5% → **+13.7%**(최소 −11.6%). 380 헥사 rms 14.33% → **6.30%**(±10% 90.6%).
- **💠 헥사 모델 (`core.js` `HEXA_CLS_K`·`hexaMultOf`)**: 전역 손실식 `HEXA_LOSS_W/Q` 와 히어로 경로는 그대로 두고, 비히어로 26직업 `HEXA_CLS_K` 를 부분코어 표본(84캐릭)으로 축소갱신(n0=2 — 호영 0.880→1.011 · 카데나 0.877→0.999 · 제로 0.880→0.993 · 칼리 0.933→0.998 · 키네시스 1.055 유지). 비히어로 미개방 코어(m = 12−코어 수)마다 추가 손실 `max(0, 0.035−0.008m)`(m=1 +2.7% · 2 +1.9% · 3 +1.1% · 5+ 0). 헥사/일반 비율 잔차 rms 4.79% → **4.56%** · ±5% 88.1% → **92.9%**.
- **⚔️ 보스컷 20타일 1:1 재보정 (`core.js` `BOSSES`·`bossLvMult`·`bossForceMult`·`bossCutRows`, `c5_spec.js` `EXTRA_CUTS`, `c5_tab_rest.js`)**: 사용자 스크린샷 `IMG_4826`(2026-12-21 04:20 · 뢰잔 Lv.276 · 어센틱 330 · 헥사 34,844) + maplescouter `/ko/boss-data` 반감 실측으로 20타일을 앱 보스 아이콘과 1:1 대조해 바로잡았어요.
  - **타일 매핑 교정(아이콘 대조)**: v154가 N+S 박스 타일 3곳을 세렌 trio로 오인했는데 실제로는 **힐데 trio**였어요 — t2 익스트림 힐데 18.33% · t5 하드 힐데 41.79% · t12 노말 힐데 278.2%. 세렌은 t7 하드 세렌 80.30% · t11 노말 세렌 199.2%(갈색머리 노란눈 = 선택받은 세렌 아이콘), 힐데는 회색머리 노란눈. 이지/노말 칼로스·대적자도 아이콘 기준으로 바로잡음(이지 카링 68.56% = 분홍머리 소녀 · 이지 칼로스 142.5% · 이지 대적자 113.4% · 노말 칼로스 34.40% · 노말 대적자 25.29%).
  - **req 교정(20타일 전부 0.00~0.01% 일치)**: 하드 세렌 48,856→**37,074**(40.46%→80.30%) · 노말 세렌 23,000→**26,224** · 이지 카링 29,458→**39,571** · 이지 칼로스 33,309→**30,109** · 이지 대적자 33,400→**33,083** · 노말 칼로스 47,500→**46,810** · 노말 대적자 51,700→**51,186** · 하드 검은 마법사 27,000→**27,530** · 하드 듄켈 20,190→**19,798** · 익스트림 스우 64,000→**62,901** · 하드 카링 26,742→**107,692** · 노말 카링 41,593→**68,947**(v152 maplescouter 실측 복원 — 이지 카링 39,571 < 노말 카링 68,947 < 하드 카링 107,692 < 익스트림 카링 202,668 순서 정상화) · 익스트림 세렌 67,900→**106,699** · 힐데 22,849 / 44,712 / 58,573(종전 23,600/46,600/60,500은 타일 표시환산 E를 분자로 쓴 역산 오류). 나머지 보스는 34,844 축으로 ×0.99347 일괄 환산.
  - **레벨 계수 정확값**: d≤−5 의 2.5%p 올림 제거(d=−9: 78%→**77.5%** — maplescouter 레벨 포스 반감 −58.67%·−48.33% 와 정확 일치).
  - **아케인포스 부족 반감**: 보유<요구(m<1)이면 사이트는 기준 100% 대비 m — `ratio = m/1.5 → m`(하드 검은마법사 1270/1320: 0.9333×0.5333=49.78% → 0.9333×0.80=**74.67%**, 익스트림 검은마법사 275/276 Lv.280 → 61.2%).
  - **보스 레벨 버그 수정**: `patchBossGateLv` 가 `b.lv` 를 입장 레벨로 덮어써서 레벨 반감이 틀리던 보스(익스트림 스우 285→190 · 하드 검은마법사 275→255 등)를 `b.bossLv`(원래 보스 몬스터 레벨)로 계산하게 고쳤어요. LV 뱃지 툴팁·보스 상세 팝업 레벨 표시도 `bossLv`.
- **📐 비히어로 보스300/헥사300 동적 배율 (`core.js` `nonHeroBoss300Mult`)**: 고정 ×1.012579 / ×1.011371 제거 — 서버(일반/챌린저스)와 방무계수 비 dd = (1−3.0(1−IED))/(1−3.8(1−IED)) 로 계산: 일반 `exp(−0.00383−0.00655·ln dd)`(일반380) · `exp(−0.00380−0.00964·ln dd)`(헥사380), 챌린저스 `exp(0.00676+0.16238·ln dd)` · `exp(0.00575+0.24076·ln dd)`. 149표본 300/380 비율 잔차 rms 일반 **0.24%** · 헥사 **0.35%**. 히어로는 종전 `heroBoss300Mult` 유지.
- **🛠 특수직업·프리셋**: 제논 `mainStatPair` = STR+DEX+LUK 합산·`eqMetrics` 3스탯 합산(스탯공격력 4·(STR+DEX+LUK)/100 실측 검증) · 데몬어벤져 API HP 500,000 상한이면 스탯공격력에서 유효 HP 역산 · `CLASS_STAT` 누락 은월·아크·듀얼블레이더 추가 · `pickPresets` 가 부품별 선택 대신 조합 전체(최대 81조합)를 `presetRatio` 로 평가해 최댓값 선택.
- **🧭 육성 탭 NOW 카드 레이아웃 (`c5_tab_road.js` `granRecListHtml`)**: v167처럼 1위 사냥터 1곳만 큰 본문 카드(심볼 아이콘 42px · 큰 제목 + [배치도] · 지역·몹 Lv·마릿수·어센틱·⏱ 1업 소재 수 · 3야누스 배지)로, 나머지 ±1레벨 사냥터는 **1줄 가로 스크롤 미니 카드**(이름·몹 Lv·마릿수·어센틱·「배치도 없음」, 탭하면 배치도 팝업). 1위 선정: 포스 충족 → 배치도 있음 → 젠 많은 순 → 경험치 → 몹 레벨 → 동급이면 **파운틴 없이 3야누스만 가능한 맵(f 없음)** 우선. 헤더에 지역 표시.
- **검증**: 신규 `tests/c5/v169_test.py` · v142~v168 전부 0 FAIL(v168·v167·v154·v159·v160~v162 기대값 갱신) · `render_test.py` 168/0/0 · `dom_test.py` 실패 0 · `link_test.py` 35/0.
- **배포**: KOEYHNI/challengers `main` `d49e5b5`→`6fddd66` 푸시 → 라이브 `https://c5s.pages.dev/?v=169` (`?v=169` 26곳 · `?v=168` 0곳 · c5_tab_road.js 2.8.0 · c5r-maincard/c5r-altstrip · core.js NONHERO_FIT/nonHeroBoss300Mult 200) · 미니앱 `8b74d7c7-4bd3-4383-a0eb-ce5e006b07c7` 업데이트(페이지+79파일 · 백엔드 1파일 · `GET api/load` 200·353ms · 저장값 11개 유지).
- **라이브 검증(390×844 · 뢰잔 · JS 오류 0 · 가로 넘침 0)**: 현재 API 기준 뢰잔 — 환산 46,352 · 헥사 37,025 · 보스300 46,888 · 헥사300 37,424 (히어로 경로 유지). 보스컷 20타일이 실측과 같은 비율(하드 세렌 93.03% · 익스트림 스우 17.87% · 익스트림 힐데 21.24% · 하드 힐데 48.42% · 노말 힐데 322.3% · 이지 카링 79.43% · 이지 칼로스 165.1% · 노말 세렌 230.8% · 하드 검은 마법사 153.2% · 하드 듄켈 395.4% 등 — 현재 헥사 37,025 기준으로 20타일 모두 요구값 그대로 반영). 육성 탭 NOW: 「NOW · Lv.276 기준 · 몹 Lv.275~277 사냥터 15곳 · 도원경」 — 본문 카드 1곳 `색깔이 옅은 가을 3`(배치도 버튼 · 도원경 · 몹 Lv.277 · 39마리 · 어센틱 280 · ⏱ 1업 약 76~80소재 · 🌿 3야누스 + 파운틴 배치도) + 가로 스크롤 미니 카드 14장(strip clientWidth 336 / scrollWidth 2,318 · flex-wrap nowrap · overflow-x auto · 세로 리스트 0), 미니 카드(색깔이 옅은 가을 4) 탭 → 배치도 팝업 370×318 정상. 대표 캐릭터 렌 `다꺼`(Lv.293 · 엘리시움): 환산 102,998 · 헥사 96,236 · 보스300 102,566 · 헥사300 95,819 (maplescouter 실측 99,357 대비 +3.7% 이내). 스크린샷 `browser/v169-live-top-390.png` · `browser/v169-live-yuksung-now-390.png` · `browser/v169-live-popup-390.png` · `browser/v169-live-boss-390.png` · `browser/v169-live-rep-390.png`.

## v168 (2026-12-21 KST · maplebuild.kr/janus 전 맵 배치도 최신화(260~304 · 285+ 포함) · 육성 탭 추천맵 「내 레벨 ±1레벨 · 젠 높은 순」 개편)

- **🗺️ 야누스 배치도 전 맵 최신화 (`c5_janus_imgs.js` · `c5_janus_imgs2.js` · `c5_janus_imgs3.js`, `c5_tab_road.js` `C5_JANUS`)**: 사용자 지시 «매일업데이트때 야누스배치출처사이트 이미지다최신화하고» · «모든맵다추가해놔» · «285이후맵도추가해놔» · «저기있는모든맵».
  - **출처 재수집(2026-12-21)**: `https://maplebuild.kr/api/janus` (143맵 · ts 1797404…~) + `https://maplebuild.kr/js/data/maps.js?v=5`(전 사냥터 432곳 중 Lv.260+ 리멘 제외 **192곳** — 이름·몹 레벨·마릿수(젠)·몹 경험치·어센틱포스·지역). 운영자 추천 빌드가 있는 **142곳** 전부를 최신 맵 그림 + 히든포탈 + 3누스/파운틴 범위 + 직접 사냥 구역으로 다시 그렸어요(가로 720px · JPEG q78) + 기존 커뮤니티 빌드 1곳(잠긴 문 뒤 실험실 2 · `cm:1`) = **143곳**.
  - **285+ 최초 수록**: 카르시온 13 · 탈라하트 10 · 기어드락 16 · 울티마 폴리스 18 = **285~304 구간 57곳**(전 33곳 → 143곳). 12/19 이후 새로 생긴 도원경 9곳도 포함(도원경 17곳).
  - **파일 분할**: 이미지 143개(약 10.8MB base64)가 파일당 5MB(5120KB) 한도를 넘어 **3개 파일**(`c5_janus_imgs.js` 53곳 3.62MB · `c5_janus_imgs2.js` 47곳 3.60MB · `c5_janus_imgs3.js` 43곳 3.61MB + `C5_JANUS_META` date 2026-12-21 · count 143)로 나눠 묶었어요. `index.html` 로드 3줄 추가 · 앱 폴더 84개 파일(CLI 80/80 · 총 18MB < 30MB).
  - **배치도 팝업 개선**: 운영자 빌드마다 파운틴 유무가 달라(파운틴 60곳 · 없음 83곳) 제목·부제·범례·팁을 실제 `j`/`f`/`z` 개수에 맞춰 바꿨어요 — 「3야누스 + 파운틴 배치도」/「3야누스 배치도」, 「파운틴 없음」, 직접 사냥 구역이 없으면 해당 범례를 숨김. 커뮤니티 빌드는 «커뮤니티 빌드 배치도» + 안내 한 줄. 운영자 빌드가 없는 50곳은 점선 「배치도 없음」 칩으로 남겨요.
- **🧭 육성 탭 추천맵 개편 (`c5_tab_road.js` `granLevelList` · `granRecListHtml` · `GRAN_MAPS` · `GRAN`)**: 사용자 지시 «추천맵은 젠높은순으로 해당레벨+-1사냥터다출력하고».
  - `GRAN_MAPS` 34 → **192곳 전체**(Lv.260~304 · `{ lv, exp, spawn, force, reg }`). 새 밴드 **285~289 카르시온 / 290~294 탈라하트 / 295~299 기어드락 / 300~304 울티마 폴리스 / 305+** (285+ 배치도 제외 안내 삭제 · 로드맵 285+ 노드에 5밴드 모두 표시).
  - NOW 카드: **몹 레벨이 내 레벨 ±1인 사냥터 전부**를 **젠(마릿수) 높은 순**(동률: 몹 경험치 → 몹 레벨 → 이름)으로 출력. 각 행 [번호 · 사냥터 이름(배치도 버튼) · 몹 Lv · 마릿수 · 어센틱포스 · 지역 · ⏱ 1업 소재 수], 포스가 모자라면 「포스 부족」 배지, 배치도가 없으면 「배치도 없음」.
  - 예: 뢰잔 Lv.276 → 몹 Lv.275~277 **15곳** — 색깔이 옅은 가을 2~5 · 빛이 약한 여름 2~5 · 생기가 돌아오는 봄 2~5(39마리) → 가을 1 · 여름 1 · 봄 1(34마리). Lv.286 → 카르시온 9곳, Lv.300 → 울티마 폴리스 포함 17곳.
  - 200~259(아케인 리버)는 종전 main·alts 카드 그대로.
- **검증**: 신규 `tests/c5/v168_test.py` · v142~v167 0 FAIL(`?v=168` 26곳 · v158 3파일 로드) · `render_test.py` 168/0/0 · `dom_test.py` 실패 0 · `link_test.py` 35/0.
- **배포**: KOEYHNI/challengers `main` `936cad6`→`8973554` · 미니앱 `8b74d7c7-4bd3-4383-a0eb-ce5e006b07c7` 업데이트(페이지+79파일 · 백엔드 1파일 · api/load 200·409ms · 11 저장값 유지) · 라이브 `https://c5s.pages.dev/?v=168` (`?v=168` 26곳 · `?v=167` 0곳 · 배치도 3파일 200 · C5_JANUS_IMGS 143 · C5_JANUS_META date 2026-12-21 · GRAN_MAPS 192) 확인.
- **라이브 검증(390×844 뢰잔)**: 육성 탭 NOW `Lv.276 기준 · 몹 Lv.275~277 사냥터 15곳 · 젠(마릿수) 높은 순` — 가을 2~5·여름 2~5·봄 2~5(39마리) → 가을 1·여름 1·봄 1(34마리), 각 행 배치도 버튼/「배치도 없음」 칩(가을 2·여름 3)·1업 소재 수 · 빛이 약한 여름 5 팝업(도원경 · Lv.276 · 39마리 · 3야누스 + 파운틴 · img 720px) · 카르시온 잔잔한 해안가 2 팝업(이미지 720×290 · 범례 3종) · 가로 넘침 0 · JS 오류 0 · 스크린샷 `browser/v168-live-yuksung-now-390.png`·`browser/v168-live-popup-dowon-390.png`·`browser/v168-live-popup-carcion-390.png`.

## v167 (2026-12-21 KST · 히어로 환산·헥사환산·보스300/380 전면 재보정 — maplescouter /ko/info 실측 10캐릭 대조 · 방무·프리셋·미개방 코어 반영)

- **🎯 히어로 환산 보정 교체 (`core.js` `HERO_FIT` · `heroFitFactor` · `heroBoss300Mult`, 구 `heroConvCal` 제거)**: 사용자 지시 «전직업 환산수치오차수정해» → «일단히어로먼저우런처리해» · 기준 «maplescouter.com/ko/info?name=뢰잔».
  - **원인**: 종전 v147/v154 의 `heroConvCal` 은 뢰잔 1캐릭(43,165 · 34,913)에만 맞춘 구간선형 앵커였어요(dx<-1.6 구간만 0.83~0.94 할인, 나머지 1.0). 같은 엔진이 ① 스탯공격력에 없는 **보스 몬스터 데미지(보총뎀)** ② **방어율 무시** ③ 프리셋 배율(pf)의 지수를 과소반영(pf^0.4763)해서, 챌섭 히어로 실측과 **−17.50%~+17.60%** 로 벌어졌어요(예: 디어마이팡이 +17.60% · 쫑몹 −17.50% · 냥아치또리 +13.02%).
  - **실측 대조**: `maplescouter.com/ko/info`(실시간 = `/ko/result preset=00000`)로 챌린저스 히어로 10캐릭(뢰잔 · 타락파워독스 · 마스터 · 직진 · 냥아치또리 · 키티키링 · 히이보라 · 시츄 · 디어마이팡이 · 쫑몹)의 보스380 일반/헥사 · 보스300 일반/헥사를 각각 1:1 수집(`tests/c5/v167_hero_samples.json`, 2026-12-21 03:34~03:50). 뢰잔 `/ko/info?name=뢰잔` 실측 = 보스380 일반 **43,372** · 헥사 **35,073** (보스300 43,918 · 35,472, `/ko/result`).
  - **전 구간 공통 보정식(히어로 전용 · 다른 직업은 1)**: `환산 = 기존엔진 × exp(b0 + pf·ln(pf) + dm·ln(보총뎀/600) + de·ln(방무계수380/0.94))`
    · `b0 -0.14572705` · `pf 0.75328905` · `dm -0.09039977` · `de 1.92354121`
    · 보총뎀 = 100 + 데미지 + 보스 몬스터 데미지(%) · 방무계수380 = max(0, 1 − 3.8·(1 − 방무)).
    · 10캐릭 로그최소제곱 · LOO 교차검증 rms 1.97%.
  - **보스300·헥사300**: 고정배율(×1.012579 / ×1.011371 — 뢰잔 1캐릭에서 딴 값) 대신 방무로 계산: `비 = (방무계수300 ÷ 방무계수380)^β`, β = 25.545·IED − 24.381(일반) / 25.893·IED − 24.761(헥사), 0.35~1.15 로 클램프. 실측 10캐릭 보스300/380 비율 오차 ≤0.13%.
  - **헥사 배율**: `hexaMultOf` 에서 히어로는 미개방 코어(m = 12 − 코어 수)마다 손실 **+0.010** 추가(`HERO_FIT.extraMiss`) — 실측 헥사/일반 비가 m=2 에서 +2% 안팎 높던 것 보정. (종전 `*1.00502` 유지)
  - **실측 결과(보정 후 · 10캐릭)**:
    | 캐릭 | 380 일반 | 380 헥사 | 300 일반 | 300 헥사 | (종전 380 일반/헥사) |
    |---|---|---|---|---|---|
    | 뢰잔 | 43,621 (+0.57%) | 34,844 (−0.65%) | 44,111 (+0.44%) | 35,200 (−0.77%) | +0.78% / +0.81% |
    | 타락파워독스 | 87,435 (+0.22%) | 73,238 (+0.45%) | 88,315 (+0.32%) | 73,940 (+0.56%) | −1.79% / +0.79% |
    | 마스터 | 80,524 (+0.85%) | 67,234 (+0.94%) | 81,230 (+0.80%) | 67,798 (+0.93%) | −3.84% / −1.43% |
    | 직진 | 71,933 (+0.26%) | 59,229 (−0.43%) | 72,600 (+0.36%) | 59,754 (−0.36%) | +8.79% / +9.35% |
    | 냥아치또리 | 68,902 (+0.65%) | 57,714 (+0.19%) | 69,434 (+0.59%) | 58,142 (+0.13%) | +13.02% / +15.20% |
    | 키티키링 | 69,405 (−1.95%) | 59,040 (−1.03%) | 70,046 (−1.94%) | 59,561 (−1.05%) | +12.51% / +13.56% |
    | 히이보라 | 65,974 (−1.42%) | 55,037 (−1.74%) | 66,586 (−1.44%) | 55,525 (−1.76%) | +12.83% / +13.82% |
    | 시츄 | 68,504 (+0.38%) | 56,790 (+0.23%) | 69,121 (+0.37%) | 57,279 (+0.22%) | +14.57% / +17.17% |
    | 디어마이팡이 | 64,548 (+1.88%) | 54,012 (+1.53%) | 65,189 (+1.85%) | 54,523 (+1.50%) | +17.60% / +20.00% |
    | 쫑몹 | 54,863 (−1.39%) | 45,931 (−0.77%) | 55,479 (−1.28%) | 46,416 (−0.68%) | −17.50% / −15.98% |
    → **RMS: 380 일반 1.14% · 380 헥사 0.94% · 300 일반 1.12% · 300 헥사 0.94%** (종전 최대 ±17.6% → 최대 ±1.95%).
  - 다른 직업(렌·아란·아델·보우마스터 등)은 `heroFitFactor` 가 1 을 돌려 수식·값 변화 0 — 이번에는 히어로만 반영했어요. 전직업 4트랙 대조는 이어서 진행 예정.
- **배포**: KOEYHNI/challengers `main` `7ec14c0`→`b3c34ed` · 미니앱 `8b74d7c7-4bd3-4383-a0eb-ce5e006b07c7` 업데이트(페이지+77파일 · 백엔드 1파일 · api/load 200·358ms · 11 저장값 유지) · 라이브 `https://c5s.pages.dev/?v=167` (`?v=167` 24곳 · `?v=166` 0곳 · core.js HERO_FIT 6회) 확인. 뮤즈 점검은 이번 v167 에서 미실시.
- **검증**: 신규 `tests/c5/v167_test.py` · 기존 v142~v166 0 FAIL(`?v=167` 24곳 동기화 · v154 픽스처 43,328/34,610 · 300 43,815/34,963 · cutBadge 하드 세렌 40.46% · 노말 카링 33.3% · 이지 칼로스 109.7% · v159 코멘트 수치 · v160~v162 칩 43,621/34,844 · 프리셋 1 37,949/30,313) · `render_test.py` 168/0/0 · `dom_test.py` 실패 0 · `link_test.py` 35/0.

## v166 (2026-12-21 KST · 장비 툴팁 별 5·5·5 정리 — 한 줄 15개·두 줄째 가운데 정렬 · 줄 전용 nowrap 행 · 빈 별 어두운 회색 · 스타포스 최대 별 수 표 점검)

- **⭐ 장비 툴팁 스타포스 별 정리 (`c5_tab_dash.js` `eqStarsHtml` · CSS `.c5d-eqt-stars`/`.c5d-eqt-srow`/`.c5d-eqt-sg`)**: 사용자 지시 «별들도정리좀해»(`IMG_4823` maplescouter 플라즈마 하트) → «요런식»(`IMG_4824` meaegi.com Lv.130 플라즈마 하트 18/20성) 확정.
  - 별을 **5개씩 한 묶음, 묶음 사이 8px**(기존 5px)으로 벌리고, **한 줄 최대 15개(5·5·5)**, 둘째 줄은 나머지(최대 15개)를 5개씩 묶어 **줄 전체 가운데 정렬**해요. 총 개수는 최대 별 수와 정확히 같아요.
  - 줄마다 전용 `span.c5d-eqt-srow`(`display:inline-flex;justify-content:center;white-space:nowrap;height:18px`)로 감싸고 별 한 칸 폭을 **12.4px 고정**(`.c5d-eqt-srow .st-on,.c5d-eqt-srow .st-off`)해 글꼴이 다른 iOS·데스크톱에서도 같은 간격이에요. 15개 폭 = 15×12.4 + 2×8 = **202px** 로 툴팁 내용 폭 278px(308 − 패딩 28 − 테두리 2) 안에 76px 여유 → **13+5 같은 자동 줄바꿈이 생기지 않아요**.
  - 빈 별 `.st-off` 색을 `#7c8597` → **`#4b5563`**(IMG_4824 처럼 어두운 회색 윤곽선)으로 바꿨어요. 채운 별 `#facc15`·`<br>` 두 줄 구조·5개 묶음 spacer(`i.c5d-eqt-sg`)는 그대로예요.
  - 예: 플라즈마 하트 Lv.130 18성(최대 20성) = 1줄 `★★★★★ ★★★★★ ★★★★★` / 2줄 `★★★☆☆` (15+5) · 도전자의 브로드세이버 18성(최대 18성) = 15+3 · 30성 = 15+15.
- **📏 스타포스 최대 별 수 표 점검 (`c5_tab_dash.js` `eqMaxStar`)**: 메이플 인게임 공식(**2025-03-20 스타포스 30성 확장** — Lv.138+ 최대 30성, 공식 가이드·나무위키 일치)과 대조해 그대로 확인했어요. ≤Lv.94 5성 · 95~107 8성 · 108~117 10성 · 118~127 15성 · **128~137 20성**(Lv.130 플라즈마 하트·Lv.135 블랙빈 마크 → 20성) · **138+ 30성** · 도전자의 장비 18성(20성 도달 시 20성) · 데스티니 무기 25성 · 아케인셰이드 블레이드 26성 · 이벤트 링·시드링·뱃지·훈장·포켓·엠블렘·방패 외 보조무기 0. `eqMaxStar` 변경 없음.
- **검증**: 신규 `tests/c5/v166_test.py` · 기존 테스트 v142~v165 0 FAIL(`?v=166` 동기화 · v155 빈 별 색 기대값 #4b5563) · `render_test.py` · `dom_test.py` · `link_test.py` 통과. 로컬 390×844 실측: 플라즈마 하트 툴팁 별 1줄 15개(폭 201.9px · 중심 195 = 카드 중심 195) / 2줄 5개(3 채움+2 빈 별 · 중심 195) · 도전자의 브로드세이버 1줄 15 / 2줄 3 · 30성 0성 15+15 · 묶음 간격 8px.
- **배포·라이브 검증**: GitHub `KOEYHNI/challengers` `main` `d52433b`→**`23f1a9c`** 푸시 → `https://c5s.pages.dev/?v=166`(스크립트 24곳 `?v=166` · `?v=165` 0곳 · 서빙 `c5_tab_dash.js?v=166`에 `.c5d-eqt-srow`·`width:12.4px`·`.c5d-eqt-sg{display:inline-block;width:8px;flex:0 0 8px}`·`.c5d-eqt-stars .st-off{color:#4b5563}` 포함 · 옛 `width:5px`·`#7c8597` 0) · 미니앱 `8b74d7c7-4bd3-4383-a0eb-ce5e006b07c7` 업데이트(페이지+77파일·백엔드 1파일·`GET api/load` 200·389ms·**저장값 11개 유지**·새 seen `pi3TXx0vTQ4Og685eAGsHx_ZAwB_ypERSqLw2w82W6Bk`). 라이브 390×844 뢰잔 실측: 플라즈마 하트(+10) 툴팁 카드 308px(중심 195) · 별 1줄 **15개**(★15 · 폭 **201.9px** x 94.1~295.9 · 중심 **195** · 묶음 간격 **8px** 2곳) / 2줄 **5개**(★3☆2 = `★★★☆☆` · 폭 62px · 중심 **195**) · 별 한 칸 12.4px · 빈 별 `rgb(75,85,99)` · 도전자의 브로드세이버(+9) 1줄 ★15 / 2줄 ★3(빈 별 0 · 중심 195) · 아케인셰이드 나이트글러브(+8) 1줄 ★15 / 2줄 ★3☆12(15개 · 중심 195) · `/api/char?name=뢰잔` 플라즈마 하트 Lv.130 18성 · 가로 넘침 0(`scrollW 390`) · JS 오류 0. 스크린샷 `/workspace/browser/v166-live-tooltip-390.png` · `v166-live-weapon-390.png` · `v166-live-glove-390.png` · `v166-live-top-390.png`(로컬 `browser/v166-local-heart18_20.png`·`v166-local-weapon18.png`).
- **검증 상세**: 신규 `tests/c5/v166_test.py` **66 PASS · 0 FAIL** · 기존 테스트 v142~v165 0 FAIL(`?v=166` 동기화 · v165 61 · v164 57 · v157 122 · v155 108 · v156 61 · v154 81 · v158 76 · v159 68 · v160 50 · v161 40 · v162 46 · v163 37 · v143~v153 0 FAIL · v165_test 의 PATCH_NOTES «맨 위» 기대는 v166 아래 유지로 조정) · `render_test.py` report 168·fail 0·jserrors 0 · `dom_test.py` 실패 0 · `link_test.py` OK 35·FAIL 0. (기존부터 통과하지 않던 `spec_test.py`·`manual_test.py`·`v141`·`track1_v137` 낡은 기대값은 그대로예요.)

## v165 (2026-12-21 KST · 우측 2×2 칩(전투력·보스컷 / 환산·헥사)을 뢰잔·히어로 / Lv.276 블록에 세로 정렬 · 장비 툴팁 우측 상단 ✕ 제거 · 프리셋별 칭호(title_preset1~3))

- **🧍 우측 2×2 스탯 칩을 뢰잔 블록에 세로 정렬 (`c5_tab_dash.js` `.c5d-eqprof` · `.c5d-eqp-chips`)**: 사용자 지시 «전투력블럭 뢰잔이랑 정렬맞추고» — `.c5d-eqprof` `align-items:center` → **`align-items:end`**, `padding-bottom:10px` → **`18px`**, `.c5d-eqp-chips`에 `align-self:end;margin-bottom:-7.9px`(칩 블록 38.8px − 뢰잔 본문 23px = 15.8 ÷ 2 = 7.9px)를 더해 배지가 아닌 `뢰잔`·`히어로` / `Lv.276` 블록의 세로 중앙에 맞췄어요. 1행 `전투력·보스컷`(상단 182.1 ~ 200.0)이 `히어로` 줄(190~199.5)에, 2행 `환산·헥사`(203.0 ~ 220.9)가 `Lv.276` 줄(202.5~213)에 붙어 수평이 맞고, 칩 블록 중심 201.5 = 뢰잔 블록 중심 201.5(차 0)예요. 칩 100×17.9px·203px 폭·9.5px·순서·레드 틴트는 그대로예요.
- **✂️ 장비 툴팁 우측 상단 ✕ 닫기 버튼 제거 (`c5_tab_dash.js` `.c5d-eqt-x` · `eqTipOpen`)**: 사용자 지시 «툴팁 오른쪽모서리엑스자없애» — 장비 툴팁 팝업(`.c5d-eqtcard`)의 우측 상단 모서리 `✕` 버튼과 `.c5d-eqt-x` CSS를 뺐어요. 하단 `닫기` 버튼(`.c5d-eqt-closebtn`)·배경 탭(`ev.target === ov`)·Esc 키 닫기는 그대로 동작해요.
- **🏷️ 프리셋별 칭호 반영 (`app.py` `_title_item` · `_compact`, `functions/api/char.js` `titleItem` · `buildPayload`)**: 사용자 지시 «프리셋 칭호 1,2다른데 똑같이뜨는데» — 넥슨 Open API `character/item-equipment`의 `title_preset1`·`title_preset2`·`title_preset3`(실제 필드명, `title_preset_1` 형태도 허용)을 읽어 프리셋마다 그 칭호를 붙여요. 키가 아예 없을 때만 최상위 `title`로 폴백하고, 칭호가 없는 프리셋(`title_name` null)은 칭호 행이 없어요. 기본 `items`엔 보스 세팅으로 고른 프리셋의 칭호, `presets["1"~"3"]`엔 각 프리셋의 칭호, `equipped_items`엔 최상위 `title`(현재 장착)이 들어가요. 캐시 버전 `CACHE_VER` `ch5-v8` → **`ch5-v9`**, `CACHE_PATH` `/__ch5_cache/v3/char` → **`/__ch5_cache/v4/char`**. 라이브 뢰잔 실측: 프리셋 1 `쑥쑥 새싹` · 프리셋 2 `챌린저스 월드의 도전자` · 프리셋 3 칭호 없음 · 지금 장착 `쑥쑥 새싹` · 기본 items(보스 세팅 P2) `챌린저스 월드의 도전자`.
- **배포·라이브 검증**: GitHub `KOEYHNI/challengers` `main` `5d56a69`→`f80d126` 푸시 → `https://c5s.pages.dev/?v=165`(스크립트 24곳 `?v=165` · `?v=164` 0곳 · `c5_tab_dash.js?v=165`에 `.c5d-eqprof{...align-items:end;margin-bottom:10px;padding-bottom:18px;` 포함 · `justify-self:end;align-self:end;margin-bottom:-7.9px}` 포함 · `c5d-eqt-x` 0건 · `class="c5d-eqt-closebtn"` 유지 · 62.7%·standalone +26px 유지) · 미니앱 `8b74d7c7-4bd3-4383-a0eb-ce5e006b07c7` 업데이트(페이지+77파일·백엔드 1파일·`GET api/load` 200·333ms·저장값 11개 유지 · 백엔드 `GET api/char?name=뢰잔` 200·953ms). 라이브 390×844 뢰잔 실측: 배지 163~182 · 뢰잔 본문 190~213(23px) · 칩 블록 **182.1~220.9**(203×38.8px · 칩 4개 각 **100×17.9px**) · 1행 전투력·보스컷 182.1~200.0(하단=히어로 하단 199.5 +0.5px) · 2행 환산·헥사 203.0~220.9(상단=Lv.276 줄 상단 202.5 +0.5px) · 칩 블록 중심 **201.5 = 뢰잔 블록 중심 201.5**(차 0) · 칩 상단=배지 하단 +0.1px · 칩 하단→구분선 10.1px · 툴팁 `.c5d-eqt-x` 0개·✕ 없음·우측 상단(카드 right-12, top+12)=`.c5d-eqtcard`·하단 닫기·배경 탭·Esc 닫기 모두 OK · `/api/char?name=뢰잔`(Cloudflare·미니앱 백엔드 동일) 프리셋 1 `쑥쑥 새싹`(KGICLAOC)·2 `챌린저스 월드의 도전자`(KGICKHPB)·3 없음·items(보스 P2) `챌린저스 월드의 도전자`·equipped_items `쑥쑥 새싹` · 라이브 UI 프리셋 팝오버 1→칭호 칸 aria-label `쑥쑥 새싹 상세 보기` · 2→`챌린저스 월드의 도전자 상세 보기` · 3→빈칸 · 0→`쑥쑥 새싹` · 자동→`챌린저스 월드의 도전자` · 가로 넘침 0(`scrollW 390`) · JS 오류 0. 스크린샷 `/workspace/browser/v165-live-top-390.png` · `v165-live-tooltip-390.png` · `v165-live-preset1-390.png` · `v165-live-preset2-390.png`(로컬 `browser/v165-local-top-390.png`·`v165-local-tooltip-390.png`).
- **검증**: 신규 `tests/c5/v165_test.py` 61 PASS · 기존 테스트 v142~v164 0 FAIL(`?v=165`·v165 CSS·툴팁·캐시 버전 동기화 · v158 76 · v159 68 · v160 50 · v161 40 · v162 46 · v163 37 · v164 57) · `render_test.py`(report 168 · fail 0 · jserrors 0) · `dom_test.py`(실패 0) · `link_test.py` 35/0 통과.

## v164 (2026-12-21 KST · 7×6 장비 아이콘 10% 추가 축소 69.7%→62.7% · 좌측 프로필 배지 단독 / 뢰잔 옆에 히어로·Lv.276 (47.79%) 스택 · 배지 9.5px)

- **🛡️ 7×6 장비창 슬롯 내부 장비 아이콘 10% 추가 축소 (`c5_tab_dash.js` `.c5d-eqslot img`)**: 사용자 지시 «장비아이콘좀더줄려10퍼» — 슬롯 블록(`.c5d-eqslot` 44×44px · 7열 `repeat(7,minmax(0,1fr))` gap 4px · `aspect-ratio:1/1` · 테두리·등급 배경·★/Lv 코너)은 **그대로 두고**, 슬롯 안 아이콘 크기만 `width/height:69.7%` → **`62.7%`**(69.7 × 0.9 = 62.73, 10% 추가 축소 · 내용 폭 42px 기준 약 26.3px)로 조정했어요.
- **🧍 좌측 프로필 재배치 (`c5_tab_dash.js` `eqProfileHtml` · `.c5d-eqp-main`/`.c5d-eqp-side`)**: 사용자 지시 «히어로가 뢰잔옆이라고그리고» → «레벨도뢰잔옆인데» — 1줄 `[챌린저스@우주]` 배지 단독(구분점 `·` 제거), 2줄은 왼쪽 `뢰잔`(20px) 옆에 오른쪽 2줄 스택(윗줄 `히어로` 9.5px / 아랫줄 `Lv.276 (47.79%)` 10px·9.5px `white-space:nowrap`)로 묶었어요. `뢰잔` 오른쪽 `gap:6px` · 스택 `gap:3px` · `align-items:center`, 레벨 폰트를 11px→10px·10.5px→9.5px로 조정해 좌측 127px 안에 한 줄로 들어가요.
- **🏷️ 배지 폰트 9.5px (`c5_tab_dash.js` `.c5d-eqp-badge`)**: 사용자 지시 «챌린저스 우주부분도폰트 환산폰트사이즈랑똑같이바꾸고» — 배지 폰트 `8px` → **`9.5px`**(우측 알약 칩 환산·헥사와 같은 크기), 패딩 `2px 5px 2px 3px` → `3px 6px 3px 4px`, 로고 아이콘 10px → 11px.
- **📏 상단 바 헤더 줄·검색창 줄 간격 (`index.html` `.search`)**: 사용자 지시 «검색창이랑 새로고침버튼부분 간격좀 띄우자» — 헤더 줄(`챌린저스 가이드` + 📅·🔄 버튼)과 바로 아래 검색창 줄(`뢰잔` 입력 + 검색·연필) 사이 `.search` `margin-top`을 `2px` → **`7px`**(+5px)로 띄웠어요.
- **배포·라이브 검증**: GitHub `KOEYHNI/challengers` `main` `24b3ec9`→`407b2f4`→`857d363`(EQUIPMENT INVENTORY 라벨 검버 레드) 푸시 → `https://c5s.pages.dev/?v=164`(스크립트 24곳 `?v=164` · `?v=163` 0곳 · `c5_tab_dash.js?v=164`에 `.c5d-eqslot img{width:62.7%;height:62.7%` 포함·69.7% 0·배지 `font-size:9.5px;font-weight:800;line-height:1.1` 포함 · 서빙 HTML에 `.search{display:flex;gap:4px;margin-top:7px;min-width:0}` 포함·`margin-top:2px` 0 · standalone `safe-area-inset-top,0px) + 26px` 1곳) · 미니앱 `8b74d7c7-4bd3-4383-a0eb-ce5e006b07c7` 업데이트(페이지+77파일·백엔드 1파일·`GET api/load` 200·379ms·저장값 11개 유지). 라이브 390×844 뢰잔 실측: 7×6 슬롯 27개 모두 **44×44px**(변화 0), 슬롯 안 장비 아이콘 27개 모두 **26.3×26.3px**(= 내용 폭 42px × 62.7% · v163 29.3px의 90%) · 좌측 프로필 1줄 배지 **80.3×19px**(9.5px · 패딩 3px 6px 3px 4px · 아이콘 11px) / 2줄 뢰잔 20px 옆에 히어로 9.5px 위 · Lv.276 (47.79%) 10px·9.5px nowrap 아래 스택(gap 6px · side gap 3px · 오른쪽 끝 147.1px ≤ 152px · 2줄 깨짐 0 · 좌우 세로 중심 188.0 일치) · 헤더 줄↔검색창 줄 간격 **7px**(`margin-top 7px`) · 가로 넘침 0(`scrollW 390`) · EQUIPMENT INVENTORY 라벨 `rgb(248,113,113)`(#f87171 · 8.5px, 서빙 JS에 옛 초록 `#a3c76d` 0) · JS 오류 0. 스크린샷 `/workspace/browser/v164-live-top-390.png`(로컬 `browser/v164-local-top-390.png`·`v164-local-view-390.png`).
- **🔴 EQUIPMENT INVENTORY 라벨 검버 레드 (`c5_tab_dash.js` `.c5d-eqbox-h`)**: 사용자 지시 «EQUIPMENT INVENTORY 이부분도 빨갛게해» — 7×6 장비창 헤더 라벨 `EQUIPMENT INVENTORY` 글자색을 초록 `#a3c76d` → **`#f87171`**(검버 레드 톤)로 바꿨어요.
- **검증**: 신규 `tests/c5/v164_test.py` · 기존 테스트(v142~v163 기대값 `?v=164`·프로필 v164 기대값 동기화) 0 FAIL · `render_test.py` · `dom_test.py` 통과.
## v163 (2026-12-21 KST · 7×6 장비창 슬롯 블록 그대로 · 장비 아이콘 15% 축소 82%→69.7% · 홈 화면 웹앱 상단 바 +26px)

- **🛡️ 7×6 장비창 슬롯 내부 장비 아이콘 15% 축소 (`c5_tab_dash.js` `.c5d-eqslot img`)**: 사용자 지시 «장비이미지조금만줄여 블럭크기는그대로두고15퍼만줄여볼래?» — 슬롯 블록(`.c5d-eqslot` 7열 `aspect-ratio:1/1` · 실측 약 44×44px · 테두리·등급 배경·★/Lv 코너 배지)은 **그대로 두고**, 슬롯 안 장비 아이콘 렌더링 크기만 `width/height:82%` → **`69.7%`**(82 × 0.85 = 69.7, 정확히 15% 축소)로 줄여 슬롯 안 여백이 여유롭게 보이도록 조정했어요.
- **📱 홈 화면 웹앱(standalone) 상단 바 더 내림 (`index.html` `@media (display-mode:standalone)` `.topbar`)**: 사용자 지시 «헤더도 좀내려야함 블러약간생김» — `padding-top`을 `calc(env(safe-area-inset-top,0px) + 18px)` → **`+ 26px`**(+8px 추가)로 늘려 iOS 상단 시스템 블러 영역을 완전히 벗어나게 했어요.
- **검증**: 신규 `tests/c5/v163_test.py` · 기존 테스트(v142~v162 기대값 `?v=163` 조정) 0 FAIL · `render_test.py` · `dom_test.py` 통과.
- **배포·라이브 검증**: GitHub `KOEYHNI/challengers` `main` `f415be5`→`bf878a5` 푸시 → `https://c5s.pages.dev/?v=163`(스크립트 24곳 `?v=163` · `?v=162` 0곳 · `c5_tab_dash.js?v=163`에 `.c5d-eqslot img{width:69.7%;height:69.7%` 포함·82% 0 · 서빙 HTML에 `safe-area-inset-top,0px) + 26px` 포함·+18px 0) · 미니앱 `8b74d7c7-4bd3-4383-a0eb-ce5e006b07c7` 업데이트(페이지+77파일·백엔드 1파일·`GET api/load` 200·274ms·저장값 11개 유지). 라이브 390×844 뢰잔 실측: 7×6 슬롯 27개 모두 **44×44px**(v162와 동일, `wMin/wMax 44`), 슬롯 안 장비 아이콘 27개 모두 **29.3×29.3px**(= 42px 내용 폭 × 69.7% · 기존 82%의 34.4px × 0.85, 정확히 15% 축소) · 가로 넘침 0(`scrollW 390`) · JS 오류 0 · 프로필 3줄(뢰잔 20px · gap 8px) 유지. 스크린샷 `/workspace/browser/v163-live-top-390.png`(로컬 `browser/v163-local-top-390.png`·`v163-local-view-390.png`).
## v162 (2026-12-21 KST · 좌측 프로필 3줄 재배치 — 배지·히어로 한 줄 / 뢰잔 20px / Lv.276 (47.79%) · 줄 간격 8px)

- **🧍 좌측 프로필 3줄 재배치 (`c5_tab_dash.js` `eqProfileHtml` · `.c5d-eqp-top`/`.c5d-eqp-dot`/`.c5d-eqp-job`/`.c5d-eqp-lvline`/`.c5d-eqp-exp`)**: 사용자 지시 «히어로는 레벨위로올리고레벨퍼센트는 레벨옆으로 가야지 그리고 뢰잔 상하자간더키우고 폰트2px더키워» — 1줄 **`[챌린저스@우주] · 히어로`**(배지 + 직업 한 줄 `inline-flex;align-items:center;gap:4px`), 2줄 **`뢰잔` 20px**(18px → +2px), 3줄 **`Lv.276 (47.79%)`**(레벨 옆에 레벨 퍼센트 `baseline` 나란히 · Lv 11px 800 · EXP% 10.5px 700). 좌측 줄 사이 `gap`을 5px → **8px**로 늘려 뢰잔 위아래 간격을 키웠고, v161의 `.c5d-eqp-nameline`·`.c5d-eqp-sub`는 제거했어요.
- **📐 우측 2×2 알약 칩은 v161 그대로**: `width:203px`(칸당 100×18px) · 1행 전투력·보스컷 / 2행 환산(추정)·헥사(추정) · `.c5d-eqprof{align-items:center}`으로 좌측 3줄 블록과 세로 중앙 정렬을 맞춰요.
- **검증**: 신규 `tests/c5/v162_test.py` · 기존 테스트(v154~v161 기대값 v162 조정) 0 FAIL · `render_test.py`(168/0) · `dom_test.py`(실패 0) 통과.
- **배포·라이브 검증**: GitHub `KOEYHNI/challengers` `main` `77d0913`→`6261e90` 푸시 → `https://c5s.pages.dev/?v=162`(스크립트 24곳 `?v=162` · `?v=161` 0곳 · `c5_tab_dash.js?v=162`에 `font-size:20px`·`gap:8px`·`c5d-eqp-top`·`c5d-eqp-lvline` 포함 확인) · 미니앱 `8b74d7c7-4bd3-4383-a0eb-ce5e006b07c7` 업데이트(페이지+77파일·백엔드 1파일·저장값 11개 유지·`GET api/load` 200·262ms). 라이브 390×844 뢰잔 실측: 1줄 `챌린저스@우주` 배지(70.5×16) + `·` + `히어로`(9.5px) 한 줄(y 158~174) · 2줄 `뢰잔` **20px**(높이 21, y 182~203) · 3줄 `Lv.276`(11px) + `(47.79%)`(10.5px) baseline 나란히(y 211~222.5) · 줄 간격 **8px/8px**(row-gap 8px) · 좌측 블록 세로 중심 190.3 = 칩 블록 중심 190.3(차 0) · 우측 칩 4개 각 **100×17.9**(x 162~262 / 265~365, 전투력 7,940만·보스컷 대적자 이지 / 환산 43,712 (추정)·헥사 35,356 (추정)) · 가로 넘침 0(`scrollW 390`) · JS 오류 0. 스크린샷 `/workspace/browser/v162-live-top-390.png`(로컬 `browser/v162-local-top-390.png`·`v162-local-view-390.png`).

## v161 (2026-12-21 KST · 알약 칩 좌우 너비 축소(100×18px · 우측 정렬) · 칩 순서 전투력·보스컷 / 환산·헥사)

- **📏 우측 2×2 알약 칩 가로폭 축소 (`c5_tab_dash.js` `.c5d-eqp-chips`)**: 사용자 지시 «알약버튼 좌우좀더졸여도되지않나» — `width:100%`(각 117px)로 늘어나던 2×2 그리드를 `width:203px;max-width:100%;margin-left:auto;justify-self:end`(2열 `minmax(0,1fr)` + gap 3px → 칸당 **100px 고정**, 좁은 화면은 `max-width:100%`로 비례 축소)로 바꿔 우측 정렬했어요. 4칸 모두 **100×18px** 동일, 가장 긴 `환산 43,712 (추정)`(글자 폭 약 78px)도 1줄로 잘리지 않고 들어가요. 레드 틴트·`(추정)` 꼬리표·9.5px 폰트·`padding 2px 5px`·`radius 99px`는 그대로예요.
- **🔀 알약 칩 순서 변경 (`c5_tab_dash.js` `eqProfileHtml`)**: 사용자 지시 «환산헥환을 밑에두고 보스컷을 위로올려» — 1행 **전투력 · 보스컷**, 2행 **환산 (추정) · 헥사 (추정)** 순서로 렌더해요.
- **📱 홈 화면 웹앱 상단 바 더 내림 (`index.html` `@media (display-mode:standalone)` `.topbar`)**: 사용자 지시 «상단바 블러처리된다 더내려» — `padding-top`을 `calc(env(safe-area-inset-top,0px) + 10px)` → **`+ 18px`**(+8px)로 늘려 iOS 상단 시스템 블러(다이나믹 아일랜드) 아래로 헤더가 완전히 내려와요.
- **🧍 좌측 프로필 3줄 재배치 (`c5_tab_dash.js` `eqProfileHtml` · `.c5d-eqp-nameline`/`.c5d-eqp-lv`)**: 사용자 지시 «레벨을 뢰잔옆에붙여도되지않냐 간격안되냐?» → «뢰잔밑부분에맞춰서» → «그러고 뢰잔 글씨크기를좀키워» — 1줄 `[챌린저스@우주]` 배지, 2줄 **`뢰잔`(18px) + `Lv.276`(10.5px) 한 줄 `align-items:baseline` 밑선 맞춤**, 3줄 **`히어로 · 47.77%`**(직업·경험치%만, Lv·괄호 제거).
- **검증**: 신규 `tests/c5/v161_test.py`(36 PASS) · 기존 테스트(v154~v160 기대값 v161 조정) 0 FAIL · `render_test.py`(168/0) · `dom_test.py`(실패 0) 통과.
- **배포·라이브 검증**: GitHub `KOEYHNI/challengers` `main` `56957ed`→`31276fd` 푸시 → `https://c5s.pages.dev/?v=161`(스크립트 24곳 `?v=161` · `?v=160` 0곳) · 미니앱 `8b74d7c7-4bd3-4383-a0eb-ce5e006b07c7` 업데이트(페이지+77파일·백엔드 1파일·저장값 11개 유지·`GET api/load` 200). 라이브 390×844 뢰잔 실측: 칩 4개 각 **100×17.9(=18px)** · 우측 끝 365px 정렬(x 162~262 / 265~365) · 1행 `전투력 7,940만`·`보스컷 대적자 이지` / 2행 `환산 43,712 (추정)`·`헥사 35,356 (추정)`(글자 폭 최대 78.4px < 내용 폭 88px, 잘림 0) · 좌측 `뢰잔` 18px + `Lv.276` 10.5px `align-items:baseline` 한 줄 · `히어로 · 47.79%` · standalone CSS `+ 18px` 확인(`+10px` 0곳) · 가로 넘침 0 · JS 오류 0. 스크린샷 `/workspace/browser/v161-live-top-390.png`.

## v160 (2026-12-21 KST · 기본 화면 7×6 장비창 고정 · 초슬림 프로필(챌린저스@우주+알약 칩) · 프리셋 변경 버튼·팝오버 · 상단 바 컴팩트 · 랭킹 `<br>` 수정)

- **🛡️ 현황판 기본 화면 = 7×6 EQUIPMENT INVENTORY 고정 (`c5_tab_dash.js` `charCard`·`eqViewHtml`)**: 사용자 지시 «이창으로ui바꾸자 장비보기버튼안눌러도걍 저렇게나오게이제» — 「착용 장비」/「장비 닫기」 토글 버튼·`eqToggle`·`c5d-eqview hidden`·알약 배지 줄(`c5d-eqv-chips`)을 제거하고, 처음 진입할 때부터 7×6 장비창(가운데 캐릭터 박스 포함)이 기본으로 나와요. 장비 데이터가 없는 수동입력·미리보기에서만 예전 컴팩트 뷰(`.c5d-who`)를 써요. 아래 티어표·클리어 보스 입력·목표/패스·오늘의 코멘트·등록 취소는 그대로.
- **🧾 7×6 위 초슬림 프로필 (IMG_4814/4817/4818 스타일 · 좌우 배치)**: 좌측 `[logo 챌린저스@우주]` 배지 + `뢰잔`(16px 900) + `히어로 · Lv.276 (47.69%)`(8px), 우측은 같은 크기 알약 칩 4개(9.5px, padding 2px 5px, radius 99px, #141414/#262626, 환산·보스컷만 레드 틴트 #ffc2c2) — 2×2 칼각 그리드(전투력 8,753만 · 환산 43,712 / 헥사 35,356 · 보스컷 대적자 이지)로 높이 18px·좌우 시작/끝 정렬. 부연 문구(`· 보스 세팅 기준`, `엔진 추정`, `추정`, `· 입장 가능`, `보스 세팅 자동(P2)`), `세팅` 행, `6차 코어`·`결정석` 칩 제거. 프로필 높이 57px(구분선 포함)·아래 10px 여백+구분선으로 장비창과 분리.
- **🔀 캐릭터 박스 하단 프리셋 변경 버튼 `보스(P2) ⌄`**: `#c5dEqPsBtn`·`c5d-eqpsw` — 슬림(11px, padding 3px 7px 3px 9px, rgba(16,17,20,.82), 1px rgba(255,255,255,.16), radius 6px). 누르면 `장비 프리셋 변경` 팝오버(`#c5dEqPsPop`) — 자동 · 프리셋 1 · 프리셋 2(보스) · 프리셋 3 · 지금 장착(P1), 현재 항목 ✓. 고르면 `C5_SPEC.setSel(v)` → `window.__c5Paint`·`window.__c5PresetHint` 훅으로 재계산·재렌더해 7×6 장비창·툴팁·전투력·환산·헥사·보스컷·오늘의 코멘트가 그 프리셋 기준으로 즉시 바뀌어요(뢰잔 프리셋 1: 어비스 헌터스 링·정령의 펜던트·카오스 벨룸 킬러로 교체, 8,753만→6,637만, 43,712→40,577, 35,356→32,820, 대적자 이지→카링 이지). 사냥 줄이 있으면 라벨 `프리셋 N(사냥)`.
- **🗂️ 프리셋별 장비 목록 (`app.py` `_compact` · `functions/api/char.js` `buildPayload`)**: `/api/char` 응답에 `presets`(프리셋 1~3 각각 아이콘·툴팁 필드 포함 전체 장비 + 안드로이드·칭호)와 `equipped_items`(지금 장착) 추가. `app.py` `CACHE_VER` ch5-v7→ch5-v8 · `char.js` `CACHE_PATH` `/__ch5_cache/v2/char`→v3.
- **📐 상단 바 컴팩트 (`index.html`)**: 기본 안내·프리셋 힌트는 숨김(`.shint.hide{display:none}` · 초기 `class="shint hide"` · `HINT_ALERT_RE`에 걸리는 에러·중요 알림·수동 레벨 배지·등록 취소 확인만 한 줄 표시). 헤더 36px 아이콘(calbtn·goref), 검색칸·버튼 40px, 탭 36px, hero/hhead/search 패딩 축소(상단 바 177→129px).
- **🧩 `<br>` 문자 노출 수정**: 랭킹 안내 `esc(RANK_NOTE)`가 `<br>`를 글자로 보여 주던 것 → `RANK_NOTE` 직접 렌더(제목 title은 공백 치환). 전체 소스 esc() 내부 `<br>` 리터럴 0건.
- **ℹ️ 챗아티팩트 API 확인 결과**: 넥슨 `user/union`·`user/union-artifact` 모두 뢰잔(챌린저스)은 `union_artifact_level:null`·`union_artifact_effect:[]`(일반 월드 다꺼는 51 반환) → 챌린저스 월드 미지원이라 프로필에 넣지 않았어요.
- **검증**: 신규 `tests/c5/v160_test.py` · 기존 테스트(v154~v159 기대값 v160 조정) 0 FAIL · `render_test.py` · `dom_test.py` 통과.
- **배포·라이브 검증**: GitHub `KOEYHNI/challengers` `main` `351c8e0` 푸시 → `https://c5s.pages.dev/?v=160`(스크립트 24곳 `?v=160`, `?v=159` 0곳) · `curl /api/char?name=뢰잔` 응답 `presets` 3개(프리셋 1:26·2:27·3:26개)·`equipped_items` 26개 확인(프리셋 1 반지1 어비스 헌터스 링·펜던트 정령의 펜던트·훈장 카오스 벨룸 킬러). 라이브 390×844 실검증: 프리셋 버튼 `보스(P2)` 72×19px · 알약 칩 4칸 각 117×18px(전투력 7,940만 · 환산 43,712 (추정) · 헥사 35,356 (추정) · 보스컷 대적자 이지) · 상단 바 129px · 힌트 숨김(`shint hide`) · `<br>` 글자 노출 없음 · JS 오류 0. 팝오버 5개 옵션(자동·프리셋 1~3·지금 장착) → 프리셋 1 선택 시 배지 `프리셋 1`, 전투력 6,021만 · 환산 40,577 · 헥사 32,820 · 보스컷 카링 이지, 7×6 장비창에 정령의 펜던트·카오스 벨룸 킬러·어비스 헌터스 링 반영 확인 후 자동(P2)으로 복원. 스크린샷 `/workspace/browser/v160-live-top-390.png`·`v160-live-preset-pop-390.png`·`v160-live-after-p1-390.png`.

## v159 (2026-12-21 KST · 「오늘의 코멘트」 캐릭터 API 맞춤 피드백 · 3칸 높이 유지 + 4개 이상 스크롤 안내 · 7×6 무보엠 아래 빈 박스 제거 · pull-to-refresh 둔감·내부 스크롤 예외 · 앱 문구 짧게·줄바꿈)

- **🧩 「오늘의 코멘트」 캐릭터 API 맞춤 피드백 (`c5_tab_dash.js` `diagCharFeedback`)**:
  - 기존 일정·할 일 코멘트(크림슨 메카베리 마감, 주간 목표 레벨, 주간 보스, 심볼, 보약 등)에 더해 `/api/char`·`/api/spec`의 실제 기록으로 이 캐릭터에게 맞는 참고 코멘트를 생성해 목록에 함께 띄워요.
  - 추옵 낮은 부위(주스탯 추가옵션 < 레벨×0.6, 예: 도미네이터 펜던트 40·블랙빈 마크 55) · 잠재 보강(윗잠 유니크·2줄 부위, 에디 레어 부위) · 비어 있는 장비 슬롯 · 스타포스 다음 1성 효율 1순위(`C5_SPEC.gearPlan`) · 6차 HEXA 코어 다음 1레벨 효율 1순위(`C5_SPEC.hexaPlan`, 0Lv 코어) · 심볼(다음 레벨이 가장 가까운 심볼·가장 낮은 레벨 심볼) · 어빌리티(보스전에 안 붙는 줄) · 환산/보스컷 기준 아직 안 잡은 도전 가능 보스 + 다음 컷까지 남은 헥사환산.
  - 문구는 해요체(`~아요/~해요`)로 통일, `richM`이 `<b>`와 함께 `<br>`도 허용해 **한 항목 안을 짧은 줄로 나눠** 표시해요. 데이터가 없거나 수동입력이면 그 항목만 건너뛰어요.
- **📜 「오늘의 코멘트」 3칸 높이 유지 + 4개 이상일 때만 `▾ 아래로 스크롤해서 더 보기`**:
  - `.c5d-diag-list{max-height:200px}`(3칸 높이)는 그대로 두고, 목록을 `.c5d-diag-wrap`으로 감싼 뒤 **항목이 4개 이상(3칸 초과)일 때만** 아이템 탭과 같은 `.c5d-diag-fade`(`▾ 아래로 스크롤해서 더 보기`)를 붙여요.
  - `index.html` `__c5ScrollHints`의 `syncDiagFade`가 실제 넘침 여부와 맨 아래 도달(`.at-end` → opacity 0)을 맞춰요 — 3개 이하(스크롤 없음)면 안내 문구가 아예 없어요.
- **🗑️ 7×6 장비창 — 무기·보조무기·엠블렘 아래 빈 슬롯 박스 3개 제거 (`c5_tab_dash.js` `eqGridHtml`)**:
  - 사용자 지시 «무보엠밑에사각형빈칸처럼두지말고 그냥빼» — 3~5열 6행의 장식용 빈 `.c5d-eqempty` 박스 3개를 렌더링하지 않아요. 행 높이는 다른 6행 슬롯(포켓 아이템·예비 특수 반지·칭호·뱃지)이 그대로 잡아 레이아웃이 유지돼요.
- **↕️ pull-to-refresh(당겨서 새로고침) 둔감·내부 스크롤 예외 (`index.html` `__c5PullToRefresh`)**:
  - 사용자 지시 «윗스크롤 새로고침판정이 너무 잘 돼» — 페이지가 맨 위(`getY() === 0`)일 때만 허용하고, `touchstart` 대상부터 `body` 직전까지 조상을 올라가며 `overflow-y: auto/scroll` 이고 `scrollHeight > clientHeight + 2` 인 내부 스크롤 박스(오늘의 코멘트 목록·아이템 목록·칩 줄·모달 등) 안에서 시작하면 pull-to-refresh를 꺼요.
  - 임계값: 배지 시작 `dy <= 14` → **`dy <= 45`** · 새로고침 발동 `dy >= 72` → **`dy >= 150`** · 가로/대각선 취소 `dx > dy * 0.8` → **`dx > dy * 0.55`**. 이동·회전은 `dy - 45` 기준으로 비례해요.
- **✂️ 문구 짧게 · 줄바꿈 (사용자 지시 «모든 텍스트 짧고 간결하게 바꾸고 줄바꿈도 다 해라»)**:
  - 「오늘의 코멘트」 전 항목(기존 일정·할 일 + 새 맞춤 피드백)을 짧은 해요체로 다듬고 핵심/수치/액션 줄을 `<br>`로 분리했어요.
  - 현황판(환산에 쓴 장비·등록 취소·해방 흔적·랭킹 안내·직업 시퀀스 메모) · 보스·해방(보스컷 배율·패스 기준 일정) · 육성(사냥터 경험치·VIP 사우나/상급 EXP·링크 안내) · 아이템(시세표 안내) · 계산기(해방 흔적 합계·패스 안내)의 대표 안내·팁 문구를 짧게 줄이고 의미 단위로 줄을 나눴어요.
- **검증**: 신규 `tests/c5/v159_test.py` · 기존 테스트(v142~v158 포함) 0 FAIL · `render_test.py` 168/0 · `dom_test.py` 실패 0.
- **배포·라이브 검증**: `KOEYHNI/challengers` `main` `f95629c`→`abb99a4`(+`898a885` 코멘트 제목·설명 인라인 `<b>` CSS 수정) · 미니앱 `8b74d7c7-4bd3-4383-a0eb-ce5e006b07c7` 업데이트 · 라이브 `https://c5s.pages.dev/?v=159` 390×844 뢰잔 — 오늘의 코멘트 「오늘 참고할 일 10개」(기존 3 + 맞춤 7: 추옵·잠재·스타포스 1순위·6차 코어 1순위·심볼·어빌리티·환산 기준 미격파 보스) · `.c5d-diag-list` 340×200(`max-height:200px` 유지 · scrollHeight 750 · clientHeight 200) · `.c5d-diag-fade` 340×26 `opacity 1` 「▾ 아래로 스크롤해서 더 보기」 · 목록 맨 아래로 스크롤(scrollTop 550) → `.at-end` `opacity 0` · 가로 넘침 0(scrollW 390) · JS 오류 0. 7×6 장비창 `.c5d-eqview` 340×513 · 그리드 326×284 · 슬롯 27개 · 빈 박스(`c5d-eqempty`) 0개 · 6행은 1·2·6·7열만(3~5열 빈 공간) · `장비 닫기` 정상. pull-to-refresh — v159_test 동작 시뮬레이션: dy 40 미표시 · dy 60 on(shift 5px·51deg) · dy 149 미발동 · dy 150 ready→놓으면 reload 1회 · 대각선 dx 131 취소 · 내부 스크롤 박스(scrollTop 0·80)·페이지 getY() 3 비활성. 테스트 `v159_test.py` 68 PASS · `v158` 79 · `v157` 122 · `v156` 61 · `v155` 108 · `v154` 81 · `v142~v153` 0 FAIL · `render_test.py` 168/0 · `dom_test.py` 실패 0. 스크린샷 `browser/v159-live-comment-390.png` · `v159-live-comment-scrollend-390.png` · `v159-live-gear7x6-390.png` · `v159-live-dashboard-390.png`. 뮤즈 점검 없음.

## v158 (2026-12-21 KST · 「착용 장비」 → 인게임 최신 7×6 EQUIPMENT INVENTORY 전환 · 안드로이드·칭호 연동 · SKILLRING · 툴팁 스탯 글씨 흰색·올스탯 % · 까만 반투명 툴팁 · 앱 전체 블랙/다크 차콜 톤 · 육성 배치도 알약 클릭 수정)

- **🛡️ 현황판 「착용 장비」 → 인게임 최신 7×6 EQUIPMENT INVENTORY 전환 (`c5_tab_dash.js` `eqViewHtml`·`eqGridHtml`·`eqGridModel`·`eqToggle`)**:
  - 기본(초기) 화면은 v157 그대로(좌측 캐릭터 박스 + `착용 장비` 버튼, 우측 이름·배지·모든 문구). `착용 장비`를 누르면 **위쪽 캐릭터+스탯 영역(`.c5d-who`)이 인게임 7×6 장비창 뷰(`.c5d-eqview`)로 전환**되고 기존 스탯 배지·문구·티어표·클리어 보스 입력·목표/패스·등록 취소는 7×6 장비창 아래에 그대로 남아요. `장비 닫기` 버튼·`Esc`·바깥 탭으로 기본 컴팩트 뷰로 돌아와요(아코디언 `.c5d-eqacc` 제거).
  - 7×6 배치: 1열 `반지4→반지3→반지2→반지1`·`벨트`·`포켓 아이템` / 2열 `얼굴장식`·`눈장식`·`귀고리`·`펜던트`·`펜던트2`·`예비 특수 반지`(**`SKILLRING`** 라벨 뱃지) / 3~5열 1~4행 **가운데 3×4 캐릭터 박스**(`scale(2)` 확대·몸통 밀도 중심 정렬·하단 `보스 세팅(P2)` 기준 배지) / 3~5열 5행 `무기`·`보조무기`·`엠블렘` · 3~5열 6행 빈칸 3개 / 6열 `모자`·`상의`·`하의`·`어깨장식`·`안드로이드`·`칭호` / 7열 `망토`·`장갑`·`신발`·`훈장`·`기계 심장`·`뱃지`.
  - 모든 슬롯(27칸) 클릭 시 v157 입체 툴팁 모달 연결 — `SKILLRING`(예비 특수 반지)·`안드로이드`·`칭호` 포함.
- **🤖 백엔드 안드로이드·칭호 연동 (`app.py`·`functions/api/char.js`)**:
  - `character/android-equipment`의 `android_name`·`android_icon`·`android_description`을 `items`에 `slot: '안드로이드'`로, `item-equipment`의 `title`(`title_name`·`title_icon`·`title_description`)을 `slot: '칭호'`로 추가(채점·환산에는 미포함). `desc` 필드 추가(툴팁 설명 블록). `app.py` `CACHE_VER` `ch5-v6`→`ch5-v7`.
  - 안드로이드·칭호 툴팁은 스타포스·잠재·주문서 없이 **이름·부위 알약·설명**만 표시.
- **🎨 툴팁 스탯 색·올스탯 % (사용자 지적 `IMG_4809`)**:
  - 스탯명(`.k`)·합계 숫자(`+159` 등)를 하늘색(`#67e8f9`/`#38bdf8`) → **선명한 흰색(`#f8fafc`/`#ffffff`)**으로 통일. 괄호 안 `+스타포스` 노랑·`+주문서` 보라·`+추옵` 연두만 유지.
  - 올스탯 단위: 추가옵션 `add.all_stat > 0`이면 `%`(`올스탯 +6% (0% +6%)`), 추가옵션 없이 base·etc에만 있는 고정 올스탯은 숫자만(`+N`).
- **⚫ 까만 반투명 툴팁 + 앱 전체 블랙/다크 차콜 톤**:
  - `.c5d-eqtcard` 배경 `linear-gradient(180deg,rgba(22,24,29,.84) 0%,rgba(12,13,17,.86) 50%,rgba(8,9,12,.88) 100%)` + `backdrop-filter:blur(8px)`.
  - `index.html`·`c5_tab_dash.js`·`c5_tab_rest.js`·`c5_calc.js`·`c5_tab_road.js`의 남색/푸른빛 배경·테두리 색을 무채색 블랙·다크 차콜로 치환(등급 색·레드 포인트·그린 등 의미 있는 강조 색은 유지). 7×6 장비창·캐릭터 박스도 남색 없는 블랙/차콜 그라데이션.
- **🗺️ 육성 탭 사냥터 `[배치도]` 알약 클릭 수정 (`c5_tab_road.js` `mapTitle`)**:
  - `C5J_HINT`(`배치도` 알약)가 `</button>` 바깥에 붙어 알약만 누르면 반응이 없던 버그 → 버튼 안쪽으로 옮겨 사냥터 이름·알약 어디를 눌러도 `C5_JANUS.open`이 열림.
- **검증**: 신규 `tests/c5/v158_test.py` · 기존 테스트(v154~v157 포함) 0 FAIL · `render_test.py` 168/0 · `dom_test.py` 실패 0.
- **배포·라이브 검증**: `KOEYHNI/challengers` `main` `a40e7a7`→`58fa6c1` · 미니앱 `8b74d7c7-4bd3-4383-a0eb-ce5e006b07c7` 업데이트 · 라이브 `https://c5s.pages.dev/?v=158` 390×844 뢰잔 — 기본 화면 `.c5d-who` 표시 · `.c5d-eqview` hidden · `착용 장비` aria-expanded=false · 가로 넘침 0(scrollW 390) · JS 오류 0. `착용 장비` 클릭 → `.c5d-eqview` 340×513(7×6 그리드 326×284 · 칸 44×44 · 27칸 채움 + 빈칸 3개 · 가운데 3×4 아바타 박스 137×188 `grid-column:3/6;grid-row:1/5` · `scale(2)` `matrix(2,…)` · `data-c5ava 8,-15` · 배지 `보스 세팅(P2)` · SKILLRING 6px 라벨 · 반지4→3→2→1 · 안드로이드 `코하루로이드` 6열5행 · 칭호 `쑥쑥 새싹` 6열6행) · 아래 스탯 배지·티어표·클리어 보스 입력 유지 · `장비 닫기`로 기본 복귀. 툴팁 — 컨티뉴어스 링 Lv.4 308×356 · 도전자의 브로드세이버 308×629(`올스탯 +5% (0% +5%)` · 스탯명 `rgb(248,250,252)` · 합계 `rgb(255,255,255)` · 배경 `rgba(22,24,29,.84)→rgba(12,13,17,.86)→rgba(8,9,12,.88)` + `blur(8px)`) · 코하루로이드 308×379(알약 안드로이드 · 설명 · 별/잠재/주문서 0) · 쑥쑥 새싹 308×367(알약 칭호 · 설명 · 별/잠재/주문서 0). 육성 탭 `빛이 약한 여름 5` [배치도] 알약 부모=`BUTTON.c5j-hit.c5j-title` · 알약 클릭으로 `3야누스 + 파운틴 배치도` 팝업(`c5j-pop c5j-below` 370×300) 열림 확인. body `rgb(7,7,9)` · 카드 `rgb(22,22,22)` · 남색 배경 0건(육성 hexa 유형 M/R 의미색 제외). 테스트 `v158_test.py` 79 PASS · `v157` 122 · `v156` 61 · `v155` 108 · `v154` 81 · `render_test.py` 168/0 · `dom_test.py` 실패 0. 스크린샷 `browser/v158-live-dashboard-390.png` · `v158-live-gear7x6-390.png` · `v158-live-skillring-tip-390.png` · `v158-live-android-tip-390.png` · `v158-live-title-tip-390.png` · `v158-live-weapon-tip-390.png` · `v158-live-janus-pill-390.png` · `v158-live-dashboard-full-390.png`. 뮤즈 점검 없음.

## v157 (2026-12-21 KST · 엠블렘(미트라) 잠재·에디 복원 · 인게임 툴팁 색·분해 순서·반투명 배경 · 도전자 장비 최대 별 수)

- **📜 엠블렘(미트라의 분노 : 전사) 잠재능력·에디셔널 잠재능력 복원 (`c5_tab_dash.js` `eqNoPotItem`·`eqNoScrollItem`, v155 `eqNoEnhanceItem` 분리)**:
  - v155~v156에서 `eqNoEnhanceItem(it)`이 `엠블렘`을 스타포스·주문서 강화 불가 부위에 묶어 두어 `eqPotBlockHtml`이 엠블렘의 잠재능력·에디셔널 잠재능력 블록을 통째로 숨겼어요(사용자 지적 «미트라에잠재안나옴»·«툴팁»).
  - **잠재능력/에디셔널 잠재능력 불가 (`eqNoPotItem`)**: `뱃지`·`훈장`·`포켓 아이템`·시드링/특수반지(`srl > 0`)만. **엠블렘·보조무기는 절대 제외하지 않아요** — 실제 잠재 줄(`p1~p3`·`q1~q3`)이 있으면 그대로 출력해요.
  - **주문서 강화 불가 (`eqNoScrollItem`)**: `뱃지`·`훈장`·`포켓 아이템`·`엠블렘`·시드링/특수반지(`srl > 0`) 또는 `up === 0 && upable === 0 && resil === 0`일 때 숨겨요.
  - **스타포스 불가 (`eqMaxStar === 0`)**: `뱃지`·`훈장`·`포켓 아이템`·`엠블렘`·시드링/특수반지(`srl > 0`)·방패 외 보조무기 (기존 유지) + v157 이벤트 링·도전자 장비 규칙 추가.
  - `eqNoEnhanceItem`은 없애고 `eqNoPotItem`·`eqNoScrollItem`을 `window.C5_TAB_DASH`에 노출했어요.
- **🎨 인게임 사진(`camera-8dd51743feff…` 도전자의 브로드세이버)과 툴팁 맞춤 (`c5_tab_dash.js` `eqStatBreakHtml`·`eqMaxStar`·CSS)**:
  - **스탯 괄호 분해 순서**: v156 `(기본 → 추가 → 주문서 → 스타포스)` → 인게임과 같은 **기본 → 스타포스 → 주문서 → 추가옵션 → 예외** 순서로 바꿨어요(예: `공격력 +503 (205 +135 +81 +82)`).
  - **옵션 글씨색**: 강화(스타포스·주문서·추가옵션)가 하나라도 붙어 기본 스탯보다 오른 줄은 스탯명 `#67e8f9`·합계 `#38bdf8` 하늘색, 순수 기본 스탯만 있는 줄(`.pb`, 예: `몬스터 방어율 무시 +10%`)은 항목명·합계 모두 `#f1f5f9` 흰색. 괄호 분해 색은 기본 `#f1f5f9` 흰 · 스타포스 `#facc15` 노랑 · 주문서 `#a78bfa` 보라 · 추가옵션 `#4ade80` 연두.
  - **배경톤**: v156 짙은 검정·네이비(`rgba(58,68,84,.96)`→`rgba(22,26,35,.98)`) → 인게임처럼 푸른빛이 도는 **반투명 다크 슬레이트 그레이** `rgba(58,69,82,.88)` → `rgba(38,45,54,.88)` → `rgba(30,36,44,.88)` + `backdrop-filter: blur(8px)`(뒤 장비창이 은은하게 비쳐요).
  - **도전자 장비 최대 별 수**: `name`이 `도전자의 `로 시작하면 `star >= 20 ? 20 : Math.max(star, 18)` — 인게임처럼 빈 별 12개를 붙이지 않아요(18성 = 15+3, 19성 = 19, 20성 = 20).
  - **이벤트 링 스타포스 불가**: `어웨이크 링`·`글로리온 링 : 슈프림`·`테네브리스 원정대 반지`는 인게임에서 스타포스 강화가 없어 `eqMaxStar` 0(빈 별 줄 없음). 뢰잔 기준 어웨이크 링·글로리온 링 : 슈프림의 15개 빈 별이 사라져요.
- **✅ 뢰잔 착용 장비 24개 전수 대조** — 반지1 `리스트레인트 링 Lv.4`(별·주문서·잠재 없음) · 엠블렘 `미트라의 분노 : 전사`(별·주문서 없음 · 잠재 레전드리 3줄·에디 에픽 3줄) · 보조무기 `버츄스 메달`(별·주문서 없음 · 잠재 레전드리 3줄·에디 에픽 3줄) · `크리스탈 웬투스 뱃지`·`핑크빛 성배`·훈장 `챌린저스 월드의 도전자`(별·주문서·잠재 없음) · `어웨이크 링`(별 없음·주문서 3회·잠재 3·에디 3) · `글로리온 링 : 슈프림`(별·주문서 없음·잠재 3·에디 3) · `도전자의 브로드세이버`(18성 15+3·주문서 9회·잠재 3·에디 2) · `도전자의 모자/상의/하의/어깨장식`(19성)·`도전자의 망토/신발`(20성) · `블랙빈 마크`·`플라즈마 하트`(Lv.130~135 최대 20성: 18+2 빈 별) · `아케인셰이드 나이트글러브`(18+12) 등.
- **검증**: 신규 `tests/c5/v157_test.py` · `v154`~`v156` 테스트 v157 기대값 갱신 · `render_test.py` 168/0 · `dom_test.py` 실패 0 · 이전 버전 테스트 확인.
- **배포·라이브 검증**: `KOEYHNI/challengers` `main` `995abaf`→`cee307b` · 미니앱 `8b74d7c7-4bd3-4383-a0eb-ce5e006b07c7` 업데이트(파일 77 · 백엔드 1 · 저장값 유지) · 라이브 `https://c5s.pages.dev/?v=157` 390×844 뢰잔 — 미트라의 분노 : 전사 툴팁 308×553(별 0 · 주문서 없음 · 잠재능력 : 레전드리 [L] 3줄 · 에디셔널 잠재능력 : 에픽 [E] 3줄) · 도전자의 브로드세이버 툴팁 308×629(별 15+3=18 채움·빈 별 0 · 카드 배경 `rgba(58,69,82,.88)→rgba(30,36,44,.88)` + `blur(8px)` 반투명 · 강화 줄 하늘색 `rgb(103,232,249)`/`rgb(56,189,248)` · 몬스터 방어율 무시 흰색 `rgb(241,245,249)` · 공격력 `(205 +135 +81 +82)` = 흰·노랑·보라·연두) · 어웨이크 링(별 0 · 주문서 3회 · 잠재 3/에디 3) · 글로리온 링 : 슈프림(별 0 · 주문서 없음 · 잠재 3/에디 3) · 버츄스 메달(별 0 · 주문서 없음 · 잠재 3/에디 3) · 크리스탈 웬투스 뱃지·리스트레인트 링 Lv.4·핑크빛 성배(별·주문서·잠재 0) · 가로 넘침 0 · JS 오류 0. 인게임 사진(`camera-8dd51743feff…`) 나란히 비교 `browser/v157-live-vs-ingame.png` · 스크린샷 `browser/v157-live-*.png` (dashboard · gear-accordion · mitra-tip · weapon-tip · medal-tip). 뮤즈 점검은 보내지 않음.

## v156 (2026-12-21 KST · 착용 장비 티어표 위 아코디언 복원 · 그리드 15% 축소(294px·54px 칸) · 보스 타일 15% 축소 + 6열 꽉 채움)

- **🛡️ 현황판 「착용 장비」 — v155 화면 위 5×6 모달 제거 → 티어표(브론즈~슈챌) 위 아코디언 복원 (`c5_tab_dash.js` `eqAccordionHtml`·`eqToggle`·`eqPick`)**:
  - 캐릭터 이미지 아래 `착용 장비` 버튼(`data-eqacc-btn` · `aria-expanded` · `aria-controls="c5dEqAcc"`)을 누르면 티어표 위로 `5×6` 장비창 아코디언(`.c5d-eqacc`, 기본 `hidden`)이 펼쳐져요. 버튼을 다시 누르면 접히고, 접으면 열린 툴팁도 함께 닫아요.
  - 크기는 사용자 지시대로 25% 축소(v155 256px·47px 칸)에서 한 단계 키워 **v154 대비 약 15% 축소** — 그리드 가로 **294px**(5열 × 54px · 간격 6px, 390px 화면), 가운데 정렬, `★`/`Lv` 코너 뱃지 8px, 등급 테두리 색(레전드리 초록·유니크 노랑·에픽 보라·레어 파랑)과 30칸(빈 칸 6개) 구성은 그대로 유지했어요.
  - v155의 화면 위 장비창 모달(`.c5d-eqov`·`.c5d-eqm-*`·`eqOpen`·`eqClose`·`eqModalHtml`)은 없앴어요.
- **📜 인게임 입체 장비 툴팁 — 화면 위 팝업 모달 유지 (`c5_tab_dash.js` `eqTipOpen`·`eqTipClose`·`eqTooltipHtml`)**:
  - 아코디언 그리드에서 장비를 탭하면 그리드 아래 인라인이 아니라 화면 위 **인게임 스타일 장비 툴팁 모달**(`.c5d-eqtov` + `.c5d-eqtcard`, 308px · 입체 그라데이션 · `max-height:84vh` 스크롤)이 떠요. 바깥 탭 · `✕` · `닫기` · `Esc`로 닫혀요.
  - 별 5개 묶음·두 줄 30성, 소울명, `(등급 아이템)` 등급색, 등급 테두리 아이콘 박스, 부위 알약 뱃지, 요구 레벨, 색 분해 스탯, 주문서 강화, 잠재·에디셔널 블록, 없는 섹션 생략(뱃지·훈장·포켓·엠블렘·시드링) 등 v155 개선 사항은 모두 유지했어요.
- **👑 보스 타일 그리드 — 15% 축소 + 한 줄 6열 꽉 채움 (`c5_tab_rest.js` `.c5r-scgrid`·`.c5r-sccard`·`.c5r-scimg`, `c5_calc.js` `.c5cw-bgrid`·`.c5cw-btile`·`.c5cw-bimg`, `index.html` `#c5bossm`)**:
  - `보스·해방` 목표 보스 루트 · `티어·계산` 목표 보스 미션 · 현황판 「클리어 보스 입력」 팝업 세 곳 모두 `grid-template-columns:repeat(6,minmax(0,1fr))` · 간격 `5px 4px` · 타일 `width:100%` · 이미지 `width:100%;aspect-ratio:1/1`로 통일해 **좌우 빈 여백 없이 카드/모달 가로폭을 꽉 채워요**(390px 기준 타일 약 50~52px · 이미지 약 43px, v155 45px/38px·5열 고정 대비 15% 축소 비율).
  - 이름 9px · 난이도/상태 7px · pill 7.5px · 요구/배율 9px·8.5px · ✓ 20px · 점 5px · 잠금 뱃지 7px, LV/F 좌상단 · ✓ 우상단 칼각 정렬은 유지.
- **검증**: 신규 `tests/c5/v156_test.py` · `v155_test.py`·`v154_test.py` 아코디언 복원·15%·6열 반영 · `render_test.py`·`dom_test.py`·이전 버전 테스트 확인.
- **배포·라이브 검증**: `KOEYHNI/challengers` `main` `9d4c024`→`3b291ec`(직전 `731186c`) · 미니앱 `8b74d7c7-4bd3-4383-a0eb-ce5e006b07c7` 업데이트(77파일 · 백엔드 1 · 저장값 유지) · 라이브 `https://c5s.pages.dev/?v=156` 390×844 뢰잔 — 착용 장비 아코디언 340×400(그리드 294×354 · 54×54칸 5열 · gap 6px · 30칸/24칸 채움 · ★/Lv 8px · 티어표 위 · 펼침/접힘 토글) · 도전자의 브로드세이버 툴팁 모달 308×629(입체 그라데이션 · 별 18+12=30 · 잠재[L]/에디[U]) · 크리스탈 웬투스 뱃지 툴팁(별·잠재·주문서 0) · 보스·해방 목표 루트 6열 49px 타일·43px 이미지·행 높이 116·잘림 0 · 티어·계산 목표 미션 6열 48.3px 타일·42px 이미지·잘림 0 · 클리어 보스 입력 팝업 6열 52.3px 타일·44px 이미지 · 가로 넘침 0 · JS 오류 0. 스크린샷 `browser/v156-live-*.png` (dashboard · gear-accordion · gear-tip · gear-tip-badge · boss-route · tier-calc · boss-modal).

## v155 (2026-12-20 KST · 현황판 착용 장비 5×6 모달 + 인게임 장비 툴팁 모달(IMG_4794) · 보스 타일 그리드 통일·25% 축소 · 아바타 밀도 중심 정렬)

- **🛡️ 현황판 「착용 장비」 — 티어표 위 아코디언 제거 → 화면 위 5×6 장비창 모달 (`c5_tab_dash.js` `eqOpen`·`eqClose`·`eqModalHtml`·`eqGridHtml`·`eqPick`)**:
  - 캐릭터 이미지 아래 `착용 장비` 버튼을 누르면 육성 탭 「배치도」처럼 **화면 위 모달**(`.c5d-eqov` 다크 오버레이 + `.c5d-eqm-box` 가운데 박스 + `✕` 닫기)이 떠요. 바깥 탭·`✕`·`Esc` 로 닫아요.
  - 그리드는 390px 화면 기준 **약 25% 축소** — 가로 256px(5열 × ≈47px 칸, 간격 5px) 가운데 정렬, 좌상단 ★스타포스/Lv 배지도 7.5px 로 줄여 겹치지 않게 다듬었어요.
  - 장비를 탭하면 그 위에 **인게임 장비 툴팁 모달**(`.c5d-eqtov` + `.c5d-eqtcard`, 308px · 빨간 1.5px 테두리 · `max-height:84vh` 스크롤 · `✕`·바깥 탭·`닫기`·`Esc`)이 떠요. 다른 장비를 탭하면 이전 툴팁을 닫고 새로 열어요.
- **📜 인게임 장비 툴팁 — 메이플 실제 클라이언트 느낌의 입체 툴팁 (`c5_tab_dash.js` `eqTooltipHtml`·`eqStarsHtml`·`eqStatBreakHtml`·`eqMaxStar`·`eqPartPills`, `app.py` `_slim_items`·`_public_items`, `functions/api/char.js` `slimItems`·`publicItems`)**:
  - **입체 창 프레임**: 반투명 다크 네이비 그라데이션(`linear-gradient(180deg, rgba(58,68,84,.96) 0%, rgba(28,33,43,.98) 28%, rgba(22,26,35,.98) 100%)`) + `border:1px solid rgba(255,255,255,.18)` + `box-shadow: inset 0 1px 0 rgba(255,255,255,.22), 0 16px 40px rgba(0,0,0,.7)` — 메이플 인게임 UI 특유의 상단 반사광·깊이감(등급 색은 아이콘 테두리·잠재/등급 표시에 유지).
  - **은빛 베벨 아이콘 박스**: `linear-gradient(145deg,#b8c0cc 0%,#7d8594 52%,#59606e 100%)` + 대각선 반사광(`:before`) + 안쪽 베벨(`inset 0 1px 2px rgba(255,255,255,.6), inset 0 -2px 4px rgba(0,0,0,.45)`) · 등급 테두리(레전드리 초록 · 유니크 노랑·`#eab308` · 에픽 보라 · 레어 파랑 · 노멀 회색).
  - **글씨색(IMG_4805 기준)**: 아이템명 `#ffffff` · 가위 사용 잔여 횟수 `#fb923c`(이름 아래 가운데) · 스탯 항목명 `#f8fafc` · 합계 `#38bdf8` · 분해(기본 `#e2e8f0` / 추옵 `#4ade80` / 주문서 `#a78bfa` / 스타포스 `#facc15`) · 잠재 헤더 등급색(레전드리 `#4ade80` · 유니크 `#facc15` · 에픽 `#c084fc` · 레어 `#60a5fa`) · 잠재 줄 `#f1f5f9` + 앞 네모 불릿 `▪`(등급색) · `(OO 아이템)` 등급색.
  - **부위 알약 뱃지**: 아이콘 우측에 `장신구 · 눈장식` / `무기 · 장검` 같은 알약(`.c5d-eqt-pill`), 그 아래 `요구 레벨  Lv. 160` 줄, 그 아래 점선 구분선.
  - **잠재능력 헤더**: `[L] 잠재능력 : 레전드리` / `[E] 에디셔널 잠재능력 : 에픽` 형식(에디셔널은 자기 등급 색) · 3줄씩 · 하단 점선 아래 소울 적용 줄(노랑).
  - **별**: 5개씩 한 묶음 간격, 한 줄 최대 15개(5+5+5) · 최대 2줄 30성 가운데 정렬 — 채운 별 금색 ★, 빈 별 회색 ☆. **스타포스 최대 별 수**는 2025-03-20 패치 기준 레벨 표(94↓ 5성 · 95~107 8성 · 108~117 10성 · 118~127 15성 · 128~137 20성 · 138↑ 30성 · 아케인셰이드 블레이드 26성 · 데스티니 무기 25성)와 `sfm` 필드.
  - **해당 없는 아이템은 그 섹션 자체를 그리지 않아요**: 스타포스 불가(뱃지·훈장·포켓 아이템·엠블렘·시드링/특수반지 `srl>0`·방패가 아닌 보조무기·`sfm===0`)는 채운 별·빈 별 줄 자체가 없음 · 잠재 줄이 없으면 `잠재능력`·`에디셔널 잠재능력` 블록과 그 위 점선도 없음(에디만 없으면 에디만 생략) · 주문서 강화가 0회·잔여 0·복구 0이거나 강화 불가 슬롯이면 `주문서 강화` 줄도 생략.
  - 백엔드 → 페이지: `exc`(예외 옵션) · `soul`(`soul_name`의 `의 소울`을 뗀 이름 + `soul_option`) 추가.
- **👑 보스 타일 그리드 통일 · 약 25% 축소 (`c5_tab_rest.js` `.c5r-scgrid`·`.c5r-sccard`, `c5_calc.js` `.c5cw-bgrid`·`.c5cw-btile`, `index.html` `#c5bossm`)**:
  - `보스·해방` 탭 「목표 보스 루트」 · `티어·계산` 탭 「목표 보스 미션」 · 현황판 「클리어 보스 입력」 팝업의 보스 이미지 타일을 **모두 같은 크기**로 통일 — 타일 45px(기존 60~63px 대비 ≈25% ↓) · 5열(간격 4px, 241px 가운데 정렬) · 이미지 38×38px · 패딩 3px 2px 5px · 같은 카드 테두리·모서리 · 이름 8.5px · 난이도/상태 7~8px.
  - 좌상단 `LV`/`F` 뱃지와 우상단 `✓ 완료` 뱃지가 겹치지 않게 분리(기존 완료 뱃지가 좌상단에서 F 와 겹침). 난이도 뱃지 6.5px·최대폭 고정으로 `EXTREME` 도 잘리지 않게.
  - 이름 영역 높이 고정(`c5r-scnm` 19.5px 두 줄 · `c5cw-bnm` 10px 한 줄) · `메이린` 입장 Lv 추가 줄 제거 · 미선택/미격파 타일도 난이도·배율 자리(`&nbsp;`/빈 `.c5cw-bdif`)를 비워 **1·2줄 차이 없이 행마다 칼각 정렬**.
  - `.c5c button` 의 공용 패딩(`5px 9px`)이 계산기 보스 타일을 부풀리던 것 → `.c5c button.c5cw-btile{padding:3px 2px 5px}` 로 덮어써 팝업·본문이 같은 크기.
- **🧭 아바타 가운데 정렬 — 밀도(알파 가중) 중심 (`c5_tab_dash.js` `avaFitOf`)**:
  - 뢰잔의 긴 검(왼쪽 아래로 뻗음) 때문에 불투명 bbox 중심(`129.5, 175.5`)을 기준으로 하면 머리·몸통 본체가 박스 오른쪽으로 쏠려 보였어요(`IMG_4804`). 이제 **불투명 픽셀의 알파 가중 중심**(뢰잔 `141.5, 167.2`)을 기준으로 정중앙에 맞춰요. 캔버스 읽기가 안 되면 기존 bbox 중심으로 되돌아가요.
- **검증**: 신규 `tests/c5/v155_test.py` 109 PASS · `render_test.py` 168/0 · `dom_test.py` 실패 0 · `v142`~`v154`·`v149`·`v152` 갱신 · `track1_v136/v137`·`track2_test`·`track2_v138`·`link_test` 35/0 통과.
- **배포·라이브 검증**: `KOEYHNI/challengers` `main` `1d038e9` (직전 `089f2de`) · 미니앱 `8b74d7c7-4bd3-4383-a0eb-ce5e006b07c7` 업데이트(77파일 · 백엔드 1 · 저장값 유지) · 라이브 `https://c5s.pages.dev/?v=155` 390×844 뢰잔 — `착용 장비` 모달 300×390 가운데(그리드 256×308 · 47×47칸 30칸·24칸 채움) · 도전자의 브로드세이버 툴팁 308×629(입체 그라데이션 `rgba(58,68,84,.96)→rgba(22,26,35,.98)` · border `rgba(255,255,255,.18)` · inset 하이라이트 · 은빛 베벨 아이콘 `rgb(184,192,204)→rgb(89,96,110)` + 레전드리 초록 글로우 · 별 18+12=30 · `무기·두손검` 알약 · `요구 레벨 Lv. 160` · `잠재능력 : 레전드리`/`에디셔널 잠재능력 : 유니크` ▪ 불릿) · 크리스탈 웬투스 뱃지 툴팁(별·잠재·주문서 줄 0개) · 아바타 `data-c5ava 7,-14`(밀도 중심, 박스 132×132 정가운데) · 보스 루트 타일 45px·이미지 38px·행 높이 108 통일·텍스트 잘림 0 · 계산기 타일 45px·높이 74 통일·잘림 0 · 클리어 보스 팝업 타일 45px·38px · 가로 넘침 0 · JS 오류 0. 스크린샷 `browser/v155-live-*.png` (dashboard · gear-modal · gear-tip · gear-tip-badge · boss-route · tier-calc · boss-modal).

## v154 (2026-12-20 KST · 48직업 극딜·준극딜·평딜 사이클 전면 개편(인벤 글 + 메이플의 정석 챌섭 기준) · 보스컷 레벨·포스 배율·LV/F 뱃지·보스 상세 팝업 · 착용 장비 5×6 아코디언·상세 툴팁 · 환산/헥사환산/전투력 P2 보정 · 헤더·웹앱 여백·타일 정렬)

- **⚔️ 48직업 극딜·준극딜·평딜 사이클 전수 개편 (`c5_jobs_data.js`·`c5_jobs_p2.js`·`c5_jobs_p3.js` `cycles`, `c5_tab_dash.js` `burstCycleCard`, `c5_skill_icons.js`)**:
  - 출처: 인벤 「전 직업 극딜, 준극딜, 평딜 방법 모음」(https://m.inven.co.kr/board/maple/5974/7574251) + 메이플의 정석 maplejs.kr 「챌린저스 월드」 토글 기준(2026-12-20). 48직업 전수 · 누락 0.
  - 직업마다 `cycles` 추가 — ① 극딜 시퀀스(챌섭: 소울 컨트랙트 제외 · 엔젤릭버스터만 직업 자체 소울 컨트랙트 유지 · 리스트레인트 링에 「실버 티어 보상 수령 후 적용 가능」) ② 오리진 ON(6분) ③ 오리진 OFF(2분) ④ 준극딜 사이클(챌섭 기준 · 본섭 기준 차이 한 줄) ⑤ 평딜 사이클(주력기 + 60초 미만 짧쿨기 · 제로는 알파/베타 콤보) + 준극딜 시퀀스·보조 시퀀스·스킬 메모(조작·쿨·특이사항·등급) + 인벤 원문 안내(연무장 표본·평타 제외·순서 뒤섞임·고쿨뚝).
  - 히어로 탭 하드코딩(`BURST_GROUPS`)을 버리고 데이터 기반 카드로 통일. 새로 등장한 스킬 106종은 넥슨 오픈 API 정적 아이콘(32×32 PNG → data URI)으로 `c5_skill_icons.js` 에 추가(스킬 아이콘 누락 0).
- **⚔️ 보스컷 레벨·포스 배율 + LV/F 뱃지 + 보스 상세 팝업 (`core.js` `bossLvMult`·`bossForceMult`·`bossCutMult`·`bossCutRows`·`BOSSES`, `c5_spec.js` `cutOptsNow`·`cutBadge`·`rows`, `c5_tab_rest.js` `bossDetailHtml`·`onBossInfoClick`)**:
  - maplescouter 보스컷처럼 레벨 배율(120% 최대 · +1 112% · −1 105.84% · −5~−40 은 2.5%p씩)과 아케인(최대 150%)/어센틱(최대 125%) 포스 배율을 `(내 헥사환산 ÷ 요구)^2.4248` 에 곱해요. 보유 포스를 모르면 포스 배율은 건너뛰고, 레벨·포스 정보가 없으면 풀 배율이에요.
  - `BOSSES` 요구 헥사환산을 뢰잔 실측(2026-12-20 22:06 · Lv.276 · 어센틱 330 · 헥사 34,913)에 다시 맞췄어요 — 하드 세렌 48,856(41.32%) · 노말 세렌 23,000(275.1%) · 이지 칼로스 33,309(112.1%) · 이지 카링 29,458(140.9%) · 노말 카링 41,593(34.01%) · 카오스 더스크 19,439(413.8%) · 하드 윌 18,104(491.6%) · 하드 루시드 24,722(231.0%) · 하드 데미안 13,827(944.9%) 등 12종 앵커 최대 오차 0.2% 이내. 저티어 보스 레벨을 실제 값(카오스 루타비스·파풀라투스·벨룸·매그너스 190 · 자쿰 180 · 노말 가엔슬 220 · 카오스 가엔슬 250)으로 정리해 잘못된 LV 뱃지를 없앴어요.
  - 보스 타일 왼쪽 위에 빨간 `LV`(레벨 반감)·`F`(포스 반감) 뱃지. 타일을 누르면 보스 상세 팝업 — 난이도·이름·인원수·결정석 가격·보스/유저 레벨·포스와 배율·「최종뎀 X.XX% 반감 받는 중」/풀 배율·헥사환산 배율(보스컷)·판정·요구/내 헥사환산·여유·남은 환산.
- **🛡️ 현황판 「착용 장비」 아코디언 (`c5_tab_dash.js` `eqAccordionHtml`·`eqTooltipHtml`·`eqToggle`·`eqPick`, `app.py` `_slim_items`·`_public_items`, `functions/api/char.js` `slimItems`·`publicItems`)**:
  - 캐릭터 이미지 바로 아래에 사냥터 배치도와 같은 Lucide 클릭 포인터 아이콘의 `착용 장비` 버튼. 누르면 티어표(브론즈~슈챌) 위 아코디언으로 보스 세팅(P2) 기준 5×6 장비창 그리드를 보여줘요 — 잠재 등급 테두리 색(레전드리 초록 · 유니크 노랑 · 에픽 보라 · 레어 파랑), 좌상단 `★스타포스` 또는 시드링 `LvN`.
  - 장비를 누르면 바로 아래에 인게임 상세 툴팁 — 별, 이름(+강화), 가위 사용 잔여 횟수, 아이콘·`REQ LEV`·부위, 기본/추가/주문서/스타포스 색 분해 스탯, `주문서 강화 N회 (잔여 N회, 복구 가능 N회)`, 잠재능력·에디셔널 잠재능력 3줄.
  - 백엔드가 `icon`·`part`·`base`·`add`·`etc`·`sfopt`·`total`·`up`·`upable`·`resil`·`cut`·`gold`·잠재 줄(`p1~q3`)을 내려 줘요.
- **📐 환산·헥사환산·전투력 보정 (`core.js` `HERO_CAL_*`·`boss300`·`spec`)**:
  - 뢰잔 실시간 실측(2026-12-20 22:06 · maplescouter)에 맞춰 히어로 저구간 보정 재앵커 — 일반 환산 43,165 · 헥사 34,913 · 보스300 43,708 / 35,310 (기존 44,444 / 35,768 → 오차 0 수준). 내히로(F2)·다꺼(dx ≥ −1.6) 앵커는 그대로예요.
  - 전투력은 환산에 쓴 보스 세팅(P2)이 지금 접속 장비와 다르면 P2 기준 계산값(뢰잔 78,488,062)을, 같으면 넥슨 API 전투력을 그대로 표시해요.
- **📱 헤더·여백·타일 정렬 (`index.html`, `c5_tab_dash.js`)**:
  - 상단 `시즌5 · N일차` 뱃지를 `챌린저스 가이드` 제목 바로 오른쪽에 세로 중앙 정렬(`.htitle`).
  - 홈 화면 웹앱(standalone) `.topbar` 에 `safe-area + 10px` — 상태바·다이나믹 아일랜드 블러에 헤더가 걸리지 않게.
  - 육성 「사냥 도구 & 도핑 체크」 온오프 타일 5종 정렬 — 아이콘·라벨(2줄 고정 높이·수직 중앙)·ON/OFF 뱃지를 같은 수평선에 맞췄어요.
  - 현황판 아바타 이미지 `crossorigin="anonymous"` — 외부 이미지 캔버스 알파 bbox 중심 보정이 실제로 적용되게.
- **검증**: 신규 `tests/c5/v154_test.py` 0 FAIL · `render_test.py` 168/0 · `dom_test.py` 실패 0 · `v142`~`v145`·`v148`~`v153`·`track1_v136/v137`·`track2_test`·`track2_v138`·`link_test` 35/0 통과.
- **배포·라이브 검증**: `KOEYHNI/challengers` `main` `4cbc05d`→`66db82d`→`1713686`→`c785e89` (직전 `6d018fb`) · 미니앱 `8b74d7c7-4bd3-4383-a0eb-ce5e006b07c7` 업데이트(77파일 · 백엔드 1 · 저장값 유지) · 라이브 `https://c5s.pages.dev/?v=154` 390×844 뢰잔 — 전투력 7848만(보스 세팅 기준)·환산 43,165·헥사 34,913·헤더 `시즌5 · 4일차` 제목 옆 정렬(가운데 y 33)·아바타 중심 보정(data-c5ava 16,−20)·착용 장비 5×6 그리드(30칸 · Lv4 시드링 · ★ · 등급색)·데이브레이크 펜던트 툴팁(가위 10회·REQ LEV 140·색 분해 스탯·주문서 6회·잠재 유니크 3줄·에디 레어 3줄)·LV/F 뱃지·진 힐라 하드 팝업(결정석 1억 메소·아케인 900/1220 130%·최종뎀 13.33% 반감 F·294.9%)·히어로 극딜 순서·평딜 사이클·사냥 도구 타일 5종 수평 정렬(ico y439·nm y468·st y498)·가로 넘침 0·JS 오류 0. 스크린샷 `browser/v154-live-*-390.png`(dashboard · gear-grid · gear-tip2 · boss-badges · boss-popup · job-hero-cycle · road-tiles).

## v153 (2026-12-20 KST · 홈 화면 웹앱 상단 빈 여백 제거 · 「진행도」 문구·죽은 진행바 UI 전수 제거)

- **홈 화면 웹앱 상단 여백 제거 (`index.html` `.topbar`)**: 사용자 지시 «웹앱부분 진행도빼니깐 여백이많이남아 진행도있었던부분만큼위로올려». v145에서 상단 «N / N» 체크 표시 줄을 뺀 뒤 홈 화면 웹앱(`display-mode:standalone`)에서 상태바와 «챌린저스 가이드» 제목 사이에 `@media (display-mode:standalone){.topbar{padding-top:calc(env(safe-area-inset-top,0px) + 32px)}}` 만큼(+32px) 빈 여백이 남아 있던 것을 없앴어요. 이제 홈 화면 웹앱에서도 `env(safe-area-inset-top)` 만큼만 띄워요 — 제목 줄·검색칸·탭이 32px 위로 올라가요. 일반 브라우저·미니앱 화면은 그대로예요.
- **「진행도」 문구 전수 제거 (사용자 지시 «앱안에 진행도란내용들어간건 빼고글다수정»)**: 앱 소스(.js/.html/.py/.json)에서 «진행도» 단어가 들어간 화면 문구·툴팁·주석을 모두 «체크 집계»·«현황»·«강화 정도»로 다듬었어요(해요체 유지).
  - 현황판 섹션 제목 «📊 내 진행도» → «📊 내 현황» (`c5_tab_dash.js` `progressSection`).
  - 현황판 빈 상태 «레벨·보스·심볼·해방 진행도를 내 기록으로 보여 줘요» → «레벨·보스·심볼·해방 현황을 내 기록으로 보여 줘요», 심볼 빈 상태 «…진행도와 만렙까지 걸리는 날을 보여줘요» → «…까지 얼마나 왔는지와 만렙까지 걸리는 날을 보여줘요» (`c5_tab_dash.js` `phCard`·`symBlock`).
  - 육성 «지난 구간» 접힘 안내 «이미 지나온 레벨 STEP — 눌러서 본문 다시 보기(체크·진행도에는 넣지 않아요)» → «(체크 집계에는 넣지 않아요)» (`c5_tab_road.js` `roadmapBlock`).
  - 아이템 택1 안내 «두 줄이지만 진행도는 1칸으로 세요» → «두 줄이지만 체크 집계는 1칸으로 세요», 택1 칩 툴팁 «진행도에서 두 줄이 아니라 1칸으로 세요» → «체크 집계에서 두 줄이 아니라 1칸으로 세요» (`c5_tab_rest.js`).
  - 직업(히어로) 안내 «개인 스펙·강화 진행도에 따라…» → «개인 스펙·강화 정도에 따라…» (`c5_hero.js`).
  - `index.html` 의 상단 체크 표시 잔재 CSS(`.track`·`.fill`·`.plabel`) 제거, 상단 체크 표시 툴팁 문구 «진행도 N/N» → «체크 N/N». 섹션 머리의 체크 개수(N / M)·`CH5.progress` 집계는 체크 기능에 쓰여 그대로 둬요.
- **검증**: 신규 `tests/c5/v153_test.py` 0 FAIL · `render_test.py` 168/0 · `dom_test.py` 실패 0 · `v142`~`v145`·`v148`~`v152`·`track1_v136/v137`·`track2_test`·`track2_v138`·`link_test` 35/0 통과. `?v=153` 24곳 · 미니앱=레포 동기화. 라이브 `https://c5s.pages.dev/?v=153` 390×844 뢰잔 확인 — 현황판 «📊 내 현황», 육성 «체크 집계에는 넣지 않아요», 아이템 «체크 집계는 1칸으로 세요», 앱 소스 «진행도» 0건, standalone 상단 여백 +32px 제거, 가로 넘침 0, JS 오류 0. 스크린샷 `browser/v153-live-dash-390.png`·`v153-live-road-390.png`·`v153-live-item-390.png`. 뮤즈 점검은 보내지 않음.
- **배포**: `KOEYHNI/challengers` `main` `f9467b6` → `324c663` · 미니앱 `8b74d7c7-4bd3-4383-a0eb-ce5e006b07c7` 업데이트(77파일 · 백엔드 1 · 저장값 유지). 라이브 `https://c5s.pages.dev/?v=153` 390×844 뢰잔(Lv.276, 환산 50,812 · 헥사 40,893) 확인 — 6개 탭 DOM·속성 «진행도» 0건 · 현황판 H3 «📊 내 현황» · 육성 «이미 지나온 레벨 STEP — 눌러서 본문 다시 보기(체크 집계에는 넣지 않아요)» · 아이템 «여명 완작/직작은 택1 — 두 줄이지만 체크 집계는 1칸으로 세요» · 가로 넘침 0 · JS 오류 0 · standalone 상단 여백 규칙 제거(이전 +32px → 0px, 제목 줄 top 37→5px) · 스크린샷 `browser/v153-live-dash-390.png`·`v153-live-dash-mynaecs-390.png`·`v153-live-road-390.png`·`v153-live-road-seam-390.png`·`v153-live-item-390.png`. 뮤즈 점검은 보내지 않음.

## v152 (2026-12-20 KST · 추천 아이템 전면 개편 · 보스컷 배율 정상화 · 클리어 보스 입력 ↔ 보스·해방 탭 · 계산기 주간 미션 주차·현재 레벨 디폴트)

- **🎯 추천 아이템 전면 개편 (`c5_calc.js` `priceSpecOptions`·`buildPriceUnits`·`priceItemUnits`·`equippedSlotBaseGain`·`equippedSlotLabel`·`isFilteredByJobOrEquip`·`sfGoalCap`)**: 사용자 지시 «뢰잔기준으로2개추천이말안더ㅣ지않아?»·«22성에테나 직작들 다넣어여지»·«목표에맞는거만출력되는게아니라 그냥전체아이템기준으로 직작이랑 완작구매 다포함시켜 그중에서효율순».
  - 목표 티어 컷 필터(`cap.chilheuk`·`cap.eternal`·`cap.dawn`·`cap.star`)와 구매 순서 묶음 정렬(`buyStepRank`)·같은 이름/부위 1줄 추리기를 없앴어요. 시세표의 전체 장비(에테르넬·아케인셰이드·여명·칠흑·광휘·기타·시드링)를 **직작(노작+스타포스·잠재 기댓값)과 완작 구매(실거래 중앙값×1.1) 둘 다** 후보로 넣고, 18성·22성(21~27%)·에디 단계를 모두 남겨 **순수 억당 효율 내림차순**으로 보여 줘요. 현재 장착보다 스펙이 오르는 후보만(같은 아이템도 18→22성·유니크→레전드리는 포함), 구세트(앱솔·카루타)·부위 불명 무기·재화·다른 직업 전용은 제외예요. 머리 문구 `전체 아이템 · 직작·완작 포함 · 억당 효율순`, 행 태그 `직작`/`완작 구매`/`시세`.
  - **보조무기 중복 수정**: 이미 레전드리 보조무기(뢰잔 `버츄스 메달`)를 착용 중이면 시세표 밖 `레전드리 보조무기` 줄을 다시 추천하지 않아요. `curEquippedList` 가 `pot`(실 API 필드)도 읽게 보완.
  - **시드링 교체 버그 수정**: 반지 추천이 반지 4칸 중 시드링(`컨티뉴어스 링`)을 교체 대상으로 잡지 않고 **가장 약한 일반 반지**(`어웨이크 링`·`글로리온 링 : 슈프림` 등 이벤트 링)를 교체 대상으로 잡아요(`isSeedRingName`·`eqSlotNorm`). 보유 시드링은 추천에서 제외.
  - 뢰잔 실측(라이브 시세·환산): 후보 370개 · 상위 18성 커포링/아케인 직작 · 22성 에테르넬 · 22성 칠흑/여명 · 완작 구매(마깃안·거공·가엔링 등) 포함 · `거대한 공포` 교체 대상 `어웨이크 링` · `레전드리 보조무기`·`컨티뉴어스` 줄 없음.
- **⚔️ 보스컷 배율 정상화 (`core.js` `BOSSES`·`bossCutRows`·`bossCutRatio`, `c5_spec.js`)**: 사용자 지시 «보스컷배율도이상함».
  - `state.bosses` 의 `req` 를 maplescouter.com 실측(2026-12-20 · 뢰잔·다꺼, 보스380)에서 역산한 **솔플 100%(20분 최소컷) 요구 헥사환산**으로 전면 교정(예: 하드 스우 756→12,480 · 하드 세렌 10,726→37,400 · 이지 칼로스 6,579→30,550 · 익스트림 검은마법사 95,000 · 노말 스우 3,530 · 하드 데미안 14,060). 파티 모형 호환용 예전 상대 요구치는 `preq` 로 보존해 `partyCalc`·`reqParty` 는 그대로예요(파티 보스컷·job_cuts_extra 유지).
  - 배율을 선형 `hv/req`(하드 스우 5,017% 같은 과대값)에서 maplescouter 와 같은 DPS 비율 **`(내 헥사환산 ÷ 요구 헥사환산)^2.4248`** 로 바꿨어요(`BOSS_CUT_EXP = 2.4248` · 판정 밴드 200%↑ 여유컷 · 100~199% 가능 · 90~99% 최소컷 · 파티). 뢰잔 헥사 37,829: 하드 스우 1,472% · 하드 세렌 102.8% 솔플 가능 · 이지 칼로스 167.9% 솔플 가능 · 이지 카링 90.0% 최소컷.
  - 힐데 시즌 보스 컷을 테섭 추정(30,000/46,000/63,000)에서 환산주스탯 기준(노멀 23,600 · 하드 46,600 · 익스트림 60,500)으로 교체. `NAME_ALIAS` 에 **`"시즌 보스 힐데": "힐데"`**·`노말/하드 찬란한 흉성` 추가 → «잡은 보스» 목록(API 이름 `시즌 보스 힐데|normal`)과 보스 미션 카드(찬란한 흉성·힐데) 모두 배율 뱃지가 표시돼요. `c5_spec` 힐데 Extra 컷도 같은 지수(`cutRatioOf`) 사용.
- **현황판 «⚔️ 클리어 보스 입력» ↔ 보스·해방 탭 연동 (`c5_tab_rest.js` `effectiveClearSel`·`clearedListMerged`·`clearIdxMerged`, `c5_calc.js` `_realCwState`·`_cwBoardState`)**: 사용자 지시 «잡은보스 수동입력하면 보스탭에서는 왜이부분 클리어했다 했는데도 클리어처리안되어있냐». 보스 미션 21종 최종 선택(`bossSelEffective` = API 스케줄러 ∪ 클리어 보스 입력, 미격파 `""` 덮어쓰기 포함)을 `routeBody` 미션 카드의 ✓ 완료(`is-clr`·`c5r-scdone`)와 «잡은 보스 N종» 목록이 같이 봐요. 수동 체크 즉시 목록·카드에 반영되고, 미격파로 내리면 목록·✓ 완료가 함께 빠져요(API 이름 색인 `n:이름` 도 함께 정리). 계산기 기본값(`_realCwState`)·현황판 판정(`_cwBoardState`)도 같은 최종 선택 하나로 통일.
- **🏆 티어·계산 탭 계산기 동기화 (`c5_calc.js` `challengersCalc`·`_cwEffective`·`paintCw`, `c5_tab_rest.js` `cwCalc`·`boardBody`)**: 사용자 지시 «두갸점수도다름»·«목표레벨도현재레벨디폴트값»·«주간미션포인트는 계산기에 추가가안되어있는거같음»·«몇주차인지 셀렉트박스 넣어야할듯».
  - `challengersCalc` 가 `weeks`(주간 미션 참여 주차)를 받아 `weeks × 500점`(Lv.260+ · 최대 13주)을 총점·티어 게이지에 합산해요(`weekly:{weeks,point}`). 안 주면 0(직접 호출 호환 · 현황판은 기존처럼 별도 합산).
  - 계산기 상태 `c5c_cw_v1` 에 **주간 미션 참여 주차 셀렉트박스**(0주차~13주차 · `N주차 · +N00점` · 현재 주차 `(현재)`)를 추가했어요. 디폴트는 현재 진행 주차(12/20 = **1주차 · +500점**). 「획득 포인트 출처」에 `주간 미션 N주차 × 500` 줄, 티어 현황판 점수 구성에 `주간 미션` 칸 추가.
  - **현재 레벨 디폴트**: 저장된 목표 레벨이 캐릭터 현재 레벨보다 낮거나 예전 저장값(`lvManual`·`weeks` 없음 · cleared 아님 = v151 이하 Lv.274·보스 14종 잔존)이면 현재 캐릭터 기준으로 되돌려요. 계산기 안에서 직접 바꾼 레벨(`lvManual`)만 그대로 유지하고, 빠른 설정은 `lvManual` 로 저장해요. 뢰잔(Lv.276): 목표 레벨 276 · 1주차 · 총 50,300 = 티어 현황판 50,300 (다이아몬드) 일치. 0주차 → 49,800 · 챌린저 프리셋 153,900(153,400+500).
- **검증**: 신규 `tests/c5/v152_test.py` 0 FAIL · `render_test.py` 168/0 · `dom_test.py` 실패 0 · `v142`~`v145`·`v148`~`v151`·`track1_v136/v137`·`track2_test`·`track2_v138` 갱신 통과 · `spec_test` 힐데/배율 기대값 v152 기준(기존 12건 베이스라인 실패 중 1건 해소) · `link_test` 35/0. `?v=152` 24곳 · 미니앱=레포 동기화.
- **배포**: `KOEYHNI/challengers` `main` `ba6dc44` → `6f59c33` → `4bcdfd9`(저티어 보스 배율 상한 `10,000%+`) · 미니앱 `8b74d7c7-4bd3-4383-a0eb-ce5e006b07c7` 업데이트. 라이브 `https://c5s.pages.dev/?v=152` 390×844 뢰잔(Lv.276, 환산 47,372 · 헥사 37,829) 확인 — **④ 티어·계산**: 티어 현황판 다이아몬드 50,300(레벨 11,200 · 보스 38,600 · 주간 미션 500) · 목표 레벨 276 · `주간 미션 참여` 셀렉트 14개 옵션 `1주차 · +500점 (현재)` 선택 · 획득 포인트 출처 `주간 미션 1주차 × 500 → 500` · 지금 계산값 50,300점 · 가로 넘침 0. **③ 보스·해방**: 잡은 보스 13종 목록 `매그너스 10,000%+`·`스우 하드 1,472%`·`데미안 하드 1,102%`·`가엔슬 카오스 398.9%`·`힐데 노멀 314.0%`(환산주스탯 기준) · 루트 카드 `힐데 노멀 314.0%`·`찬란한 흉성 노멀 23.95%`·`세렌 하드 102.8% 솔플 가능`·`칼로스 이지 167.9%` · 홈 「⚔️ 클리어 보스 입력」에서 `칼로스 노멀` 체크 → 목록 `잡은 보스 14종`에 칼로스 추가·루트 카드 `✓ 완료` 표시 · JS 오류 0. **① 아이템**: 머리 `🎯 추천 아이템 전체 아이템 · 직작·완작 포함 · 억당 효율순` · `전체 370개 보기` → 370개 억당 효율 내림차순(32.5→1.6) · 상위 `18성 커포링 직작`·`18성 아케인 직작`·`마깃안 완작 구매` · `22성 에테르넬`·`22성 칠흑/여명` 포함 · `거대한 공포` 교체 대상 `어웨이크 링` · `레전드리 보조무기`·`컨티뉴어스` 줄 없음 · 가로 넘침 0. 스크린샷 `browser/v152-live-dash-390.png`·`v152-live-tier-board-390.png`·`v152-live-tier-calc-390.png`·`v152-live-tier-result-390.png`·`v152-live-boss-390.png`·`v152-live-boss-list-390.png`·`v152-live-boss-manual-list-390.png`·`v152-live-boss-manual-card-390.png`·`v152-live-boss-card-done-390.png`·`v152-live-item-390.png`·`v152-live-item-full-390.png`. 뮤즈 점검은 보내지 않음.

## v151 (2026-12-20 KST · 티어 사다리 수동 고정 제거 — 현재 티어는 클리어 보스 입력 + 레벨 점수 + 주간 미션 풀참 점수 하나로)

- **티어 사다리 표시 전용 (`c5_tab_dash.js` `tierStrip`, `index.html` CSS·클릭 핸들러)**: 사용자 지시 «저거 눌러서 활성화하게하지말고». `.c5d-tb` 에서 `data-c5dtier`·`role="button"`·`tabindex`·`aria-pressed`·클릭 핸들러를 없애고 순수 표시용 사다리로 바꿨어요. 상단 «티어를 …로 고정했어요 — 게임 화면의 실제 티어가 계산과 다를 때만 쓰세요» 배너도 나오지 않아요.
- **수동 티어 고정값 완전 제거 (`tierManualNo`, `setTierManual`, `tierManPurge`, `compute`)**: 예전 버전이 저장한 `ch5_tier_man`(쿠키·localStorage)은 읽지 않고 첫 렌더에서 지워요. `setTierManual` 은 호환용으로 남겨 두고 항상 0을 돌려요. `manualTier`·`tierFixedDown`·`tierLifted` 표시는 쓰지 않아요. 상단 배너·«자동으로» 칩·«지금은 직접 고른 티어…»·«지금 다이아몬드 → 마스터까지»·«같은 아이콘을 다시 누르거나…»·«아이콘을 누르면 내 실제 티어로 고정»·«지금은 계산으로 매긴 티어» 안내를 모두 뺐어요(`· 랭킹 — …` 안내만 유지).
- **현재 티어 = 계산 점수 하나로 (`c5_tab_dash.js` `compute`, `index.html` `scoreInfo`, `c5_tab_rest.js` `boardBody`·`ladderBody`)**: 사용자 지시 «밑에클리어보스입력한거로반영되게해라». «⚔️ 클리어 보스 입력»에서 체크한 보스(API 격파 ∪ 직접 입력) + 레벨 점수 + 주간 미션 풀참 누적 합산 점수 기준 티어만 써요. 티어 사다리 «현재» 배지·컬러 활성(`on`/`cur`)·티어 카드·4탭 `티어 현황판`·`오늘의 코멘트` 목표 티어 판정이 모두 같은 점수 하나를 봐요. «현재» 배지와 컬러 활성은 100% 일치해요.
- **0차 스킬 버프 덮어쓰기·안내 제거 (`c5_tab_dash.js` `buffTierView`·`buffTierBadge`·`buffTierLine`, `c5_tab_rest.js`)**: `cw_buff_tier`(0차 스킬)가 계산 티어보다 높아도 현재 티어를 덮어쓰지 않고, «스킬 감지» 배지·«0차 스킬 자동 적용» 안내·«사파이어 위 티어는 직접 고정» 문구도 표시하지 않아요. 백엔드 파싱·스냅샷 필드는 그대로예요.
- **문구 통일 «깬 보스» → «클리어한 보스» (`c5_tab_dash.js`, `index.html`)**: «클리어한 보스를 찍으면 레벨 점수 · 주간 미션 풀참 점수까지 합쳐서 자동으로 계산돼요»·«아직 체크한 보스가 없어요 — 클리어한 보스를 찍으면 정확한 점수가 계산돼요»·팝업 제목 «클리어한 보스 미션»·«클리어한 난이도를 고르면» 등. 새 안내 문구를 중복으로 더하지 않았어요(이미 있던 문구를 다듬음).
- **테스트**: 신규 `tests/c5/v151_test.py` 0 FAIL. `v142`·`v143`·`v144`·`v145`·`v148`·`v149`·`v150`·`track1_v136`·`track1_v137`·`track1_v138`·`render_test`(168/0)·`dom_test`(실패 0) 갱신 통과. 수동 티어·0차 스킬 버프 기대값은 v151 기준(수동 무시·버프 덮어쓰기 없음)으로 정리했어요.
- **배포**: `KOEYHNI/challengers` `main` `a2a8206` → `724f865` · 미니앱 `8b74d7c7-4bd3-4383-a0eb-ce5e006b07c7` 업데이트 · 라이브 `https://c5s.pages.dev/?v=151` 라이브 390×844 뢰잔(Lv.276) 확인 — 사다리 «다이아`현재`» cur 1개·on 6개, 상단 고정 배너·data-c5dtier 0·«자동으로» 칩 0, «체크한 보스 13종 · 보스 미션 +38,600점» · «클리어한 보스를 찍으면 레벨 점수 · 주간 미션 풀참 점수까지 합쳐서 자동으로 계산돼요» · «· 랭킹 — …»만 표시, 티어 카드 «현재 다이아몬드 · 다음 마스터까지 19,700점»(50,300/110,000) · 가로 넘침 0 · JS 오류 0 · 스크린샷 `browser/v151-live-dash-390.png`. 뮤즈 점검은 보내지 않음(사용자 지시 수정).

## v150 (2026-12-20 10:15 KST · 12/20 공지 150683 그란디스 사냥터 정원 8명 → 10명 반영 + 아이템 «최소 비용 세팅» 칩 모바일 겹침 수정 + 일상 점검)

- **그란디스 사냥터 정원 확대 (`c5_tab_road.js` `roadmapBlock`)**: 12/20 02:36 공지 150683 — 챌린저스 1~3월드 260레벨 이상 그란디스 지역 사냥터 **개인화 필드 이용 가능 인원이 8명 → 10명**으로 확대됐어요. 육성 탭 상단(레벨 STEP 스트립 아래 · 블루베리 농장 카드 위)에 챌린저스 월드 캐릭터에만 한 줄 안내(`👥 그란디스 사냥터 정원 확대(12/20) — … 8명 → 10명까지 들어갈 수 있어요.`)를 추가했어요. 일반 월드 캐릭터에는 표시하지 않아요.
- **아이템 «🎯 최소 비용 세팅» 칩 글자 겹침 수정 (`c5_tab_rest.js` `.c5i-guide .ch`)**: 모바일 390px에서 `완작 구매`·`직작·교불` 칩(보조무기·여명 4부위 등)의 굵은 글자와 본문이 겹쳐 보이던 문제를 `display:inline-flex` → `inline-block;vertical-align:top`으로 고쳤어요. 라이브 v149 390px에서 «또는 노작+직작, 하나만»·«여명 4부위 … 하나만»이 겹치던 것을 확인 → 수정 후 칩 12개 텍스트 넘침 0.
- **일상 점검 (2026-12-20 10:00)**:
  - 공지 150682 «(완료) 12/20(일) 스페셜 썬데이 메이플 혜택 일부 지역 미적용 오류 안내» — 울티마 폴리스 «사냥 솔 에르다 2배» 01:37경 수정 완료 · 300레벨 이상 캐릭터 사과 보상 솔 에르다 3개(12/20 02:18~12/26 23:59, 월드당 1회). 300+ 전용이라 앱에는 넣지 않았어요(썬데이 카드 혜택은 오류 수정 후 그대로 유효).
  - 클라이언트 변경 없음(최신 1.2.422 · 12/18 마이너(2)) · 테스트월드 변경 없음(최신 12/15) · Open API 공지 변경 없음(최신 12/16).
  - 인벤 2304 게시판 12/19~20 신규 글은 앱 수치·루트에 영향 없음.
  - ☀️ 12/20 썬데이 메이플: 공홈 이벤트 1450 의 배너 이미지가 저장본(`assets/sunday-maple.png`)과 동일(md5 일치) · 혜택 6종·날짜(2026-12-20)·코멘트 그대로 유효.
  - `api.itemprice.kr` 12/20 실거래 중앙값: 파풀라투스 마크 유닉 18성 22.22억 vs 마력이 깃든 안대 유닉 18성 63.39억 · 가엔링 18억 · 데브펜 17억 · 트왈마 15.56억 · 에스텔라 18억 · 루컨마 44.83억 · 커포링 73.33억 · 몽벨 98.44억 · 고근 79.39억 · 거공 레전 18성 118.5억 — «🎯 최종 템 세팅» 갈래 역전 없음(파풀마 가성비 대체·여명 4부위 유지).
  - `maplescouter.com` 계수·보스컷 변경 신호 없음.
- **검증**: `render_test.py` 168/0 · `dom_test.py` 실패 0 · 신규 `tests/c5/v150_test.py` 통과 · `v142`·`v143`·`v144`·`v145`·`v148`·`v149` 갱신 통과. `?v=150` 24곳. 로컬 390×844: 육성 안내 문구(폭 340 · 넘침 없음 · 접힘 밖) · 아이템 칩 12개 `inline-block`·텍스트 넘침 0 · JS 오류 0.
- **배포**: `KOEYHNI/challengers` `main` `2c67234` → `acabda8` · 미니앱 `8b74d7c7-4bd3-4383-a0eb-ce5e006b07c7` 업데이트. 라이브 `https://c5s.pages.dev/?v=150` 확인. 뮤즈 점검은 보내지 않음(일상 반영).

## v149 (2026-12-20 KST · ⚔️ 클리어 보스 입력 팝업 컴팩트 — 계산기 타일 크기 5열 그리드 · 상태바 safe-area 여백 · API 클리어 기록 자동 체크)

- **팝업 크기·모바일 여백 (`index.html` `#c5bossm` CSS)**: 사용자 지적 «창크기너무커» · «크기는 계산기크기만하게하라구». `#c5bossm` 세로 여백을 `max(24px, env(safe-area-inset-top) + 16px)` / `max(24px, env(safe-area-inset-bottom) + 16px)`로 잡아 아이폰 상태바·노치에 제목·✕가 가리지 않게 했어요. `.c5bm-box`는 `max-width:390px` · `max-height:min(84dvh,710px)` · `display:flex; flex-direction:column; overflow:hidden`로 줄이고, 상단 헤더(제목·✕)와 하단 완료 버튼은 고정, 가운데 `.c5bm-grid`만 스크롤해요(스크롤 위치 보존 · 툴팁 `scrollTop` 보정). 390×844 실측: 팝업 366×685(위 80px · 아래 79px 여백), 상단 상태바 영역 침범 0.
- **한 줄에 보스 5개 (`index.html` `#c5bossm .c5cw-bgrid`)**: 사용자 지시 «한줄에보스5개정도». 팝업 안에서만 5열(`repeat(5,minmax(0,1fr))`)로 바꾸고 타일 간격 5px · 라벨 8.5px · 난이도 뱃지 7.5px · 타일 간격 1px로 아담하게 다듬었어요. 390px 폭 타일 63px(계산기 «목표 보스 미션» 타일과 같은 크기)·5줄(21보스)이 한눈에 들어와요. `티어·계산` 탭 본문의 4열 그리드(`c5_calc.js`)는 손대지 않았어요.
- **API 클리어 기록 자동 체크 (`c5_tab_dash.js`, `index.html`)**: 사용자 지시 «클리어기록이있는건 불러와봐». 이번 주 API 스케줄러(`scheduler.cleared`)에서 확인된 보스는 팝업을 열면 빈칸이 아니라 ✓ 체크된 상태로 보여요. `bossSelOverrides` · `bossSelEffective`를 추가해 API 기록을 기본값으로 쓰고, 사용자가 직접 바꾼 보스(다른 난이도 · «미격파»)만 수동값이 API보다 우선해요 — «미격파»는 저장 맵에 `""`로 남겨 API 기본값을 영구히 덮어쓰고, `전체 초기화`는 수동 기록을 지워 API 기록 기본 상태로 돌아가요. 점수·현황판 요약·팝업 요약은 모두 최종 선택(API ∪ 수동 덮어쓰기, 보스별 하나)으로 계산해 중복 합산이 없어요.
- **하단 안내 문구**: «· 이번 주 API에서 클리어 기록이 확인된 보스는 미리 체크해 두었어요 · 1인 격파한 보스만 남기거나 추가해 주세요» — 왜 체크되어 있는지와 1인 격파 기준을 한 줄로 안내해요.
- **실제 API 보스 이름 정규화 보강 (`c5_tab_dash.js` `apiBossSel`, `index.html` `cwBossNameNorm`)**: 라이브 스케줄러가 `가디언 엔젤 슬라임|chaos` · `선택받은 세렌|normal` · `시즌 보스 힐데|normal`처럼 공백·접두어를 붙여 내려보내도 각각 가엔슬 · 세렌 · 힐데로 매칭되도록 `시즌보스힐데 → 힐데`를 추가했어요.
- **검증**: `render_test.py` 168/0 · `dom_test.py` 실패 0 · 신규 `tests/c5/v149_test.py` 통과 · `v142`·`v143`·`v144`·`v145`·`v148` 갱신 통과. `?v=149` 24곳 · 앱 폴더 81개 이하. 로컬 390×844 터치 렌더: 5열 · 5줄 한눈에 · 팝업 상하 여백 80/79px · API 5종 체크 · 요약 «체크한 보스 5종 · 보스 미션 +18,900점».
- **배포**: `KOEYHNI/challengers` `main` `b9789fe` → `b687ef2` · 미니앱 `8b74d7c7-4bd3-4383-a0eb-ce5e006b07c7` 업데이트. 라이브 `https://c5s.pages.dev/?v=149` 뢰잔(Lv.276) 조회: API 13종(매그너스·벨룸·파풀라투스·스우·데미안·가엔슬·루시드·윌·더스크·진 힐라·듄켈·세렌·힐데) 미리 체크 · 요약 «체크한 보스 13종 · 보스 미션 +38,600점» · 5열 5줄 한눈에(타일 63px) · 팝업 366×685(위 80 · 아래 79px) · JS 오류 0. 스크린샷 `browser/v149-live-bossmodal-390.png` · `browser/v149-live-dash-390.png`. 뮤즈 점검은 보내지 않음.

## v148 (2026-12-20 KST · 현황판 «내 점수» 입력칸 폐지 → «⚔️ 클리어 보스 입력» 팝업(보스 타일 찍기) + 총점 = 레벨 + 주간 미션 풀참 누적 + 보스 미션(API ∪ 클리어 입력))

- **«내 점수» 직접 입력칸 제거 (`c5_tab_dash.js` `tierStrip`·`bossInputHtml`)**: 티어 사다리 아래 숫자 입력칸(적용·초기화)을 뺐어요(사용자 지시 「수동입력버튼을 보스찍는거로하자 점수빼고」). 같은 자리에 검버 배너 모양의 **`⚔️ 클리어 보스 입력`** 버튼을 두고, 체크한 보스가 있으면 작은 `초기화` 버튼과 `· 체크한 보스 N종 · 보스 미션 +X점` 요약을 옆에 붙여요. 아래 줄: 체크 전 `· 아직 체크한 보스가 없어요 — 깬 보스를 찍으면 정확한 점수가 계산돼요` · `· 깬 보스를 찍으면 레벨 점수 · 주간 미션 풀참 점수까지 합쳐서 자동으로 계산돼요`.
- **`⚔️ 클리어 보스 입력` 팝업 (`index.html` `#c5bossm`)**: 4열 보스 타일 그리드 — 티어·계산 탭 «목표 보스 미션»과 **같은 함수**(`C5_CALC.challengers.gridHtml` = `cwBossGridHtml`, `c5_calc.js`에서 공용으로 뽑음)를 써서 목록·이미지·✓·난이도 뱃지·팝오버 툴팁(미격파 + 단계별 누적 점수 + 입장 Lv.)·입장 레벨 잠금이 똑같아요. 타일을 누르면 난이도 팝오버가 열리고, 난이도를 고르면 그 이하 난이도가 자동으로 함께 체크돼요(1인 격파 기준). 찍는 순간 캐릭터별 키 `ch5_boss_sel`에 자동 저장돼요(`PC_KEYS` 추가 → `devGet/devSet`, 캐릭터 이름으로 격리 — `unreg`·캐릭터 전환 시 섞이지 않음). `완료`·`✕`·바깥 터치·Esc 는 저장 상태를 그대로 둔 채 닫기만 하고, 팝업 안 `전체 초기화`로 모두 지울 수 있어요. 수동입력 모달(`#macc`, `✏️ 레벨 · 목표 · 패스 설정`)에도 같은 팝업을 여는 버튼과 요약을 넣었어요.
- **점수·티어 계산 연동**: 총점 = **레벨 점수 + 주간 미션 풀참 누적(현재 주차까지 주 500점 — 12/20은 1주차 500, Lv.260+만) + 보스 점수(API 스케줄러 격파 ∪ 클리어 보스 입력, 보스별 높은 난이도 하나)**. 현황판 `compute()`와 `CH5.score()`가 같은 합으로 계산하고, 티어 카드 큰 점수·게이지·`레벨 점수 / 주간 미션 N주 풀참 / 보스 점수(클리어 입력 N종 포함)` 줄·다음 티어까지 남은 점수·`오늘의 코멘트` 목표 티어 예상(남은 점수·필요 주수·`깬 보스를 찍으면 정확한 점수가 계산돼요` 안내)이 그대로 반영돼요. 보스를 하나도 찍지 않아도 레벨 + 주간 미션으로 정상 계산돼요.
- **계산기와는 단방향 분리**: 계산기(`c5c_cw_v1`)의 목표 보스 선택을 바꿔도 클리어 보스 입력·현황판에는 반영되지 않아요. 반대로 클리어 보스 입력은 계산기의 **기본 초기 선택**으로만 들어가요(계산기 미조작 상태 `_realCwState`·초기화 직후 `reset`) — 계산기 초기화는 `cleared:true`를 유지하고 클리어 보스 입력이 있으면 그 보스만 기본값으로 남겨요.
- **큰 «자동으로» 버튼 제거**: 티어 사다리 아래 알약 버튼(`.c5d-tierauto`)과 중복 문장을 빼고, 수동 티어 고정 안내 문장 안에 작은 인라인 `자동으로` 칩(`.c5d-manchip-in`, `data-c5dtier="0"`)만 남겼어요.
- **기존 회귀 테스트 갱신**: `v142`·`v143`·`v144`·`v145`(대체된 문구·입력칸 기대값을 v148로), `track1`·`track1_v134/v136/v137/v138`(주간 미션 500 포함·입력칸 폐지), `spec_test`(입력칸 기대값).
- **검증**: `render_test.py` 168/0 · `dom_test.py` 실패 0 · 신규 `v148_test.py` 통과 · `v142`·`v143`·`v144`·`v145`·`track1_v136/v137/v138`·`track2_v138`·`track3_v138`·`v139` 통과. `?v=148` 24곳 · 앱 폴더 파일 81개 이하.
- **배포**: `KOEYHNI/challengers` `main` `20fff70` · 미니앱 `8b74d7c7-4bd3-4383-a0eb-ce5e006b07c7` 업데이트. 라이브 `https://c5s.pages.dev/` 뢰잔 조회로 현황판·팝업 스크린샷 확인. 뮤즈 점검은 보내지 않음.

## v147 (2026-12-19 KST · 환산·헥사환산 오차 0 보정(뢰잔 41,743 · 33,185) + 270~284 대체 사냥터 동급 몹 레벨만·포스 부족 폴백 + 야누스 배치도 15맵 추가)

- **환산 오차 보정 — 히어로 저스펙 보정 `heroConvCal` (`core.js`)**: `뢰잔`(Lv.274 · 챌섭 히어로, 스탯창 스공 5,739만 · 최종뎀 202.5% → dx -2.043)이 maplescouter 실측 **41,743** 대비 앱 **50,254**로 +20.4% 높았어요. `dx < -1.6` 구간의 히어로 환산에 `d = -1.6 − dx` 구간별 선형 보정을 넣었어요 — `d1 0.44322 → f1 0.830640`, `d2 1.58282 → f2 0.943871`, `d ≥ d2`는 f2 고정, `dx ≥ -1.6`은 1.0 그대로(다꺼 등 다른 직업·고스펙 무영향). **뢰잔 50,254 → 41,743**.
- **헥사환산 미개방 코어 손실 재피팅 (`hexaMultOf`)**: v137의 `(12 − 코어 수) × 0.045` 일괄값을 2차식 `p(m) = 0.0092035·m² − 0.01342·m`(m = 12 − 코어 수, m≤1은 0)으로 교체했어요 — 앵커 2점 `뢰잔`(9개 · m=3 → 0.04257) · `내히로`(5개 · m=7 → 0.35701). **뢰잔 헥사 35,306 → 33,185**. `HEXA_CLS_K['렌']` 0.959 → 0.9295로 다꺼 헥사 앵커를 **90,289**(96,809 × 0.93265)에 맞췄어요.
- **앵커 검증**: 12-16 다꺼 픽스처 **96,809 / 90,289** (환산 0.00% · 헥사 0.00%) · 뢰잔 19:51 페이로드 **41,743 / 33,185** (실측 0.00% / 0.00%) · 내히로 v137 입력(dx -3.18282 · 5코어) 역산 **17,512 / 8,808** (실측 17,512 / 8,808).
- **270~284 대체 사냥터 — 같은 몹 레벨만 (`c5_tab_road.js` `GRAN` · `granPickMain`)**: 캐릭터 어센틱포스(심볼 force 합 + 챌섭 버닝 BEYOND +100)로 밴드의 동급 사냥터에 들어갈 수 있으면 **동급 사냥터만 대체로** 보여 줘요 — Lv.274 잠긴 문 뒤 실험실 3 메인의 대체는 **잠긴 문 뒤 실험실 4 (200) · 잠긴 문 뒤 실험실 2 (200)**(점령당한 골목 4·성문으로 가는 길 5 제거). 밴드별 동급 대체: 270~271 점령당한 골목 3·2·1 · 272~273 실험실 4·2 · 275~276 빛이 약한 여름 4·2 · 277~278·279 참혹한 흔적의 겨울 1 · 280~281·282~283 최하층 통로 1 · 284 최상층 통로 4·1. 포스가 부족해 동급에 하나도 못 들어가면 `low` 목록에서 포스가 맞는 하위 사냥터를 main/alts로 골라요(270~271 성문 4·5 / 272~274 볕 드는 실험실 1·점령당한 골목 4·성문 5 / 275~276 생기가 돌아오는 봄 1·실험실 4·2 / 277~279 여름 5·4·2 / 280~283 동쪽·서쪽 외곽지역 / 284 최하층 통로 4·2). 내 포스로 들어가는 후보만 골랐을 때는 «포스 부족» 경고를 끄도록 `_forceOk`를 붙였어요.
- **야누스 배치도 15맵 추가 (`c5_janus_imgs.js`, 18 → 33맵 · 2.29MB)**: maplebuild.kr/janus 운영자 빌드 API(12/19 ts)로 동급 대체·폴백 맵 15개의 배치도를 같은 양식(맵+히든포탈+3누스/파운틴 범위+직접 사냥 구역+워터마크, 720px JPEG q78)으로 생성해 추가 — 점령당한 골목 1·2·3 / 잠긴 문 뒤 실험실 2(커뮤니티 빌드 «야누스점프후설치» · 39/39) · 1 / 성문으로 가는 길 4 / 볕 드는 실험실 1 / 빛이 약한 여름 2 / 참혹한 흔적의 겨울 1 / 생기가 돌아오는 봄 1 / 최하층 통로 1·4 / 최상층 통로 1 / 서쪽·동쪽 외곽지역. 모든 동급 대체·폴백 칩에 `배치도` 버튼이 떠요.
- **검증**: `render_test.py` 168/0 · `dom_test.py` 실패 0 · `spec_test.py` 환산 구간 통과(`?v=147` 24곳). 로컬 렌더: 뢰잔(Lv.274 · 포스 250) `NOW · Lv.274 · 오디움` → **잠긴 문 뒤 실험실 3 · 몹 Lv.274 · 어센틱 200**, 대체 **잠긴 문 뒤 실험실 4 (200) · 잠긴 문 뒤 실험실 2 (200)** 둘 다 배치도 버튼; 포스 190(부족) → 점령당한 골목 4(160) main + 성문 5·볕 드는 실험실 1 대체(경고 없음).
- **배포**: `KOEYHNI/challengers` `main` `1b3bb32` · 미니앱 `8b74d7c7-4bd3-4383-a0eb-ce5e006b07c7` 업데이트. 뮤즈 점검은 보내지 않음(수치 보정·사냥터 목록 수정).

## v146 (2026-12-19 KST · 육성 탭 270~284 사냥터 2레벨 단위 분리 + 1업 소재 수 전면 재계산(가성비 도핑·1소재당 %) · 어센틱포스 맞춤 메인 · 야누스 배치도 최신본 · 결정석 한도 주간 보스만 · 배치도 「배치도」 알약 버튼)

- **Lv.270~284 사냥터 2레벨 단위 분리 (`c5_tab_road.js` `GRAN`, `GRAN_MAPS`)**: 버닝 BEYOND(1+1) 2레벨 단위로 `270~271 / 272~273 / 274` · `275~276 / 277~278 / 279` · `280~281 / 282~283 / 284` 로 잘랐어요(260~269 하이퍼 버닝 MAX 구간은 그대로). 모든 main·alts 는 `c5_janus_imgs.js` 보유 사냥터만 써서 이름을 누르면 배치도가 떠요(최하층 통로 6 등 배치도 없는 맵 제거). 구간별 기본 main: 270~271 점령당한 골목 4 · 272~273·274 잠긴 문 뒤 실험실 3 · 275~276 빛이 약한 여름 5 · 277~278·279 참혹한 흔적의 겨울 2 · 280~281·282~283 최하층 통로 2 · 284 최상층 통로 2.
- **어센틱포스 맞춤 메인 (`granAuthForce`, `granPickMain`)**: Open API 심볼의 `force` 합(+챌섭 버닝 BEYOND +100)으로 들어갈 수 있는 후보(main+alts) 중 구간 평균 «몹 경험치 × 렙차 보정 × 젠당 마릿수» 가 가장 높은 맵을 main 으로 올려요. 뢰잔(오디움 포스 150+100=250)은 Lv.274 에서 **잠긴 문 뒤 실험실 3 (몹 Lv.274)** 이 메인 — 기존처럼 Lv.271 몹이 뜨지 않아요. 포스가 160이면 점령당한 골목 4, 130이면 성문으로 가는 길 5, 도원경 280이면 가을 3, 260이면 여름 5, 아르테리아 360이면 최하층 통로 2로 내려가요.
- **1업 소재 수 전면 재계산 (가성비 도핑 4.70~4.95배)**: 몹 기본 경험치(Lv.261 1,750,290 · 269 2,174,274 · 271 2,481,337 · 274 2,582,906 · 276 2,939,616 · 277 2,981,010 · 278 3,017,988 · 282 3,524,768 · 284 3,614,278 · 286 4,110,304) × 렙차 보정(±1 120% · ±2~4 110% · ±5~9 105% · ±10 100% …) × 30분 마릿수(젠당 34·38·39·40 × 240젠) × **가성비 도핑 4.70~4.95배**(챌섭 1.5배 +50% · 3배 경쿠 +200% · 추경 50% +50% · 익골 +10% · VIP 경험 +15% · 하이퍼스탯 +10% · 쓸심 +35% = +370%, 룬 평균 포함 +395% — **아티팩트 제외**) ÷ `DK.expNeed` 로 계산해요. 일반 월드는 1.5배를 뺀 4.20~4.45배. 표시는 캐릭터 레벨 기준 `Lv.274 기준 1업 약 39~41소재 (1소재당 약 2.4~2.5%)`, 미조회면 구간 범위.
  - 변경 전 → 후: 260~265 `1업 3~4소재` → `1업 약 20~32소재 (1소재당 약 3.2~4.9%)` · 266~269 `1업 5~6소재` → `20~23소재 (4.3~4.9%)` · 270~271 `1업 7~8소재` → `39~42소재 (2.4~2.5%)` · 272~273 `39~44소재 (2.3~2.6%)` · 274 `39~41소재 (2.4~2.5%)` · 275~276 `14~18소재` → `70~81소재 (1.2~1.4%)` · 277~278 `82~95소재 (1.1~1.2%)` · 279 `99~105소재 (0.96~1.01%)` · 280~281 `30~36소재` → `183~194소재 (0.52~0.55%)` · 282~283 `203~235소재 (0.43~0.49%)` · 284 `239~252소재 (0.40~0.42%)` · 285+ `70~90소재+` → `425~714소재 (0.14~0.24%)`.
  - 2220행 `⏱ 1소재 = 30분` 안내에서 «버닝 BEYOND 1+1 포함»을 빼고 **«가성비 도핑(3배 경쿠 + 추경 50% + 익골 + VIP 경험 + 챌섭 1.5배 등, 약 +370~395%) · 3야누스+파운틴 원젠컷 · 렙차 보정»** 기준이라고 명시했어요.
- **사냥 도핑 추천 칩**: 챌섭 미적용 **아티팩트** 칩을 상시 칸에서 제거하고, V매트릭스 특수 코어 **룬의 경험**(룬 발동 시 20초 경험치 +50%) 칩을 추가.
- **배치도 버튼 안내 (`mapTitle`, `mapChip`, `altsBlock`)**: 메인 사냥터 이름 옆과 대체 사냥터 버튼 안에 인라인 SVG(마우스 포인터 클릭, Lucide mouse-pointer-click) + **`배치도`** 작은 알약을 넣었어요. «대체 · 자리 없을 때» 줄에도 배치도 버튼 안내를 붙였어요.
- **야누스 배치도 최신본 (`c5_janus_imgs.js`)**: 원본 `maplebuild.kr/janus` 「운영자 추천」 좌표(`/api/janus`)가 바뀌어 18개 맵을 같은 방식(맵+히든포탈+3누스/파운틴 범위+직접 사냥 구역+워터마크, 가로 720px JPEG q78)으로 다시 그려 1개 파일(1.10MB)에 묶었어요(기준일 2026-12-19).
- **결정석 한도 — 주간 보스만 (`c5_tab_dash.js` `isWeeklyCrystalBoss`)**: 스케줄러 `cleared` 에 일간 보스(반 레온·아카이럼 등)와 시즌 보스 힐데가 섞여 들어와 결정석 칸 4·5번에 아이콘 없는 일간 보스가 뜨고 진 힐라·듄켈이 밀리던 문제를 고쳤어요. 주간 결정석을 쓰는 보스(매그너스 하드 · 파풀라투스 카오스 · 벨룸 카오스 · 스우 · 데미안 · 루시드 · 윌 · 더스크 · 진 힐라 · 듄켈 · 가엔슬 · 세렌 · 칼로스 · 카링 · 검은 마법사 · 림보 · 발드릭스 · 대적자 · 찬란한 흉성 등)만 칸·목록에 세요.
- **보스 아이콘 누락 보강 (`c5_icons.js`)**: 힐라 · 카웅 · 피에르 · 반반 · 블러디 퀸 · 핑크빈 · 시그너스 · 반 레온 · 아카이럼 · 혼테일 초상화를 maplestory.io(KMS 389)에서 46×47 PNG로 받아 추가(보 bosses 25→35종).
- **검증**: `render_test.py` 168/0 · `dom_test.py` 실패 0 · `v145`·`v144`·`v143`·`v142`·`v141`·`v139`·`track1~3_v138` 통과 · `track3_v135/v136`(옛 min 기대값 갱신) 통과. `?v=146` 24곳. 라이브 `https://c5s.pages.dev` 뢰잔(Lv.274 · 오디움 포스 250) «잠긴 문 뒤 실험실 3 · 몹 Lv.274 · 어센틱 200 · Lv.274 기준 1업 약 39~41소재 (1소재당 약 2.4~2.5%)» 390×844 스크린샷 확인.
- **배포**: `KOEYHNI/challengers` `main` (v146 커밋) · 미니앱 `8b74d7c7-4bd3-4383-a0eb-ce5e006b07c7` 업데이트. 뮤즈 점검은 보내지 않음(수치·사냥터 분기·이미지 갱신).

## v145 (2026-12-19 KST · 목표 티어 «시즌 내 어려움» 계산 오류 수정 → 목표 레벨 예상일 «예상 1/9(토)» 기준 · 상단 진행도 제거 · 뒤로가기 제거/탑 아이콘 중앙 · 체크박스 정사각형 · 캐릭터 이미지 중앙)

- **점수를 넣어도 «시즌 내 어려움»이 뜨던 계산 오류 (`c5_tab_dash.js` `etaGoalTierTxt`)**: 61차(v144)까지는 목표까지 남은 점수에서 목표 레벨까지의 레벨 미션(`lvRest`)만 빼고 그 나머지를 «주간 미션 주 500»으로만 나눠(`weeks = Math.ceil(afterLv / 500)`) 40주가 넘으면 무조건 «시즌 내 어려움»으로 적었어요 — 50,000점을 넣어도 `+60,000점 (Lv.285까지 +14,500) · 주간 미션 주 500 → 91주 · 시즌 내 어려움`이 됐어요(사용자 지적 «점수입력해도 시즌내불가라는데»). 이제 ① 목표 레벨까지 남은 레벨 미션 ② 목표 레벨 예상일까지의 주간 출석 ③ 보스 미션으로 더 필요한 점수(`bossNeed = max(0, 남은 점수 − 레벨 미션 − 주간 출석)`)로 나눠 계산해요.
- **예상은 목표 레벨이 찍히는 날짜로 (사용자 지시 «예상을 해당레벨이찍히는날짜로해그럼»)**: `bossNeed > 0`이면 상태(`v`)는 «Lv.285» 카드와 같은 `etaGoalLv` 예상 날짜 — **`예상 1/9(토)`** · 설명(`m`)은 **`Lv.285 예상일(1/9(토)) 기준 · 남은 +60,000점 (레벨 +14,500 · 주간 출석 +1,500) · 보스 +44,000점 필요 · 하드 힐데 격파 필요`**(50,000 입력), 35,000 입력 → `예상 1/9(토)` · `Lv.285 예상일(1/9(토)) 기준 · 남은 +75,000점 (레벨 +14,500 · 주간 출석 +1,500) · 보스 +59,000점 필요 · 하드 힐데 격파 필요`. 목표 레벨을 이미 찍었으면 상태 **`보스 +N점`** · `남은 +N점 (주간 출석 +M) · 보스 +N점 필요`. 정상 구간에서는 «시즌 내 어려움»을 띄우지 않아요.
- **주간 출석은 목표 레벨 예상일까지 (`weeklyResetsUntil`)**: 예상일까지 주간 초기화(목요일) 수 × 500 — 12/19 기준 1/9(토)까지 12/24 · 12/31 · 1/7 = 3주 × 500 = **주간 출석 +1,500점**. 목표 레벨을 이미 찍었으면 남은 시즌 전체(`seasonRemainWeeks` × 500 — 12/19 기준 12주 · 6,000점). 레벨 + 주간 출석만으로 채워지는 `bossNeed === 0` 구간은 예전처럼 주간 초기화 날짜(95,000 → `12/24(목)`, `주간 미션 주 500 → 1주`) / `1주 내`(100,000 → `남은 +10,000점 (Lv.285 +10,000) · 레벨 미션으로 채워요`) 그대로예요.
- **진짜 불가능할 때만 «시즌 내 어려움»**: 시즌5 보스 미션 총 풀 159,700점(`C5_CALC.challengers.calc().max.boss`)에서 이미 잡은 몫(API 보스 점수 또는 내 점수 − 레벨 점수)을 뺀 잔여 보스 점수까지 더해 `내 점수 + 레벨 미션 + 주간 출석 + 잔여 보스 점수 < 목표`일 때만 `시즌 내 어려움 · … 남은 보스 미션 최대 +N점이라 부족해요`로 적어요.
- **상단 «진행도 N / N» · 빨간 진행도 바 제거 (사용자 지시 «위에진행도표시는없애버려») (`index.html`)**: 헤더 맨 위 `.prow`의 `#ptext`(진행도 글자)·`#ptrack`/`#pfill`(빨간 바)을 DOM에서 빼고 `.pwrap` 패딩을 0으로 정리해 빈 줄이 높이 0이에요. «수동 N» 칩·«↩ 되돌리기» 버튼은 필요할 때만 이 줄에 나타나요(`:has` 로 그때만 padding-top 4px). `paintProgress()`는 `#ptext` 등이 없으면 조용히 넘어가요.
- **뒤로가기 플로팅 버튼 제거 · 탑(↑) 버튼만 · 아이콘 정중앙 (사용자 지시 «뒤로가기버튼도없애탑버튼만남겨» · «탑버튼아이콘 정렬») (`index.html`)**: `#uxBackBtn`(←) 생성·클릭 핸들러·CSS를 빼고 `#uxTopBtn`(↑) 하나만 오른쪽 아래(44×44 · right 10 · bottom 12 + safe-area)에 둬요. 아이콘은 `viewBox 24×24` 정가운데에 오도록 좌우·상하 대칭(`M12 19V5` · `M5 12l7-7 7 7` → x·y 5~19 중심 12,12)으로 다시 그리고 버튼에 `display:flex;align-items:center;justify-content:center;line-height:1` · svg `display:block;margin:0` 을 줬어요(옛 화살표 y 9~20은 아래로 2.5칸 치우침).
- **체크박스가 세로로 길쭉하던 문제 (`index.html`, `c5_tab_rest.js`)**: 모바일 터치 규칙 `min-height:44px` 목록에 `.c5r-chk` 가 들어가 24×44px 세로 사각형이 됐어요(사용자 캡처). 목록에서 빼고 `html body .c5r-chk{width:22px;height:22px;min-width:0;min-height:0;align-self:center;justify-self:center;flex:none}` 로 정사각형 고정, 기본 CSS도 22×22(`left:6.5px;top:2.5px;width:5px;height:10px` 체크 표시 — `.chk` 22px과 동일), `.c5r-row` 첫 칸 22px.
- **캐릭터 이미지 가운데 정렬 (사용자 지시 «캐릭이미지도가운데정렬안된다») (`c5_tab_dash.js`, `index.html`)**: CSS는 이미 flex 중앙인데 넥슨 캐릭터 PNG(300×300) 안에서 캐릭터가 치우쳐 그려져 있어요(뢰잔: 불투명 픽셀 bbox 중심 129.5, 175.5 vs 캔버스 150, 150 → 왼쪽 −20.5 · 아래 +25.5px). `avaFitOf`가 알파 bbox를 재고(같은 src 한 번 캐시) `centerAvaImg`가 그 중심이 `.c5d-ava` 중심에 오도록 `translate(calc(-50% + 16.43px), calc(-50% − 20.44px)) scale(1.85)` 로 보정해요. 아바타 `img onload` + `paintBody`의 `centerAva()`에서 실행, canvas를 못 읽으면 기존 정렬 그대로.
- **검증**: `?v=145` 24곳 · 신규 `tests/c5/v145_test.py` 79/0 · `v144_test.py`(50,000 기대값 갱신) 55/0 · `render_test.py` 168/0 · `dom_test.py` 실패 0 · `v139_test.py`·`track1~3_v138_test.py`·`track1_v136/v137_test.py` 통과. 로컬 390×844(터치) Playwright 실측: 상단 `.pwrap` 높이 0(진행도 없음), 플로팅 `uxTopBtn` 하나(44×44 right 380 · svg 중앙 358,810 · 아이콘 픽셀 중심 67,67 / 버튼 중심 66,66 @3x), 아바타 실루엣 중심 196,199 / 박스 중심 198,199.5 @3x, 목표 티어 카드 `예상 1/9(토)`(넘침 없음), 아이템 탭 체크박스 85개 전부 22×22 · 체크 표시 `::after` left 6.5 top 2.5. 스크린샷 `scratch/shots/v145_02_top_390.png` · `v145_03_avatar_390.png` · `v145_04_topbtn_390.png` · `v145_06_etacard_50000.png` · `v145_12_item_checks_390.png` · `v145_13_item_checked_390.png`, 라이브 `browser/v145-live-*.png`.
- **배포**: `KOEYHNI/challengers` `main` `c2c32bd` · 미니앱 `8b74d7c7-4bd3-4383-a0eb-ce5e006b07c7` 업데이트. 뮤즈 점검은 보내지 않음(계산 수정·UI 지시 반영).

## v144 (2026-12-19 KST · 내 점수 미입력 시 «점수 입력 필요 · 점수를 입력해 줘야 계산이 돼요» + 입력 후 정상 계산)

- **오늘의 코멘트 목표 티어 카드가 미입력 상태에서 잘못된 예측을 하던 문제 (`c5_tab_dash.js`)**: 넥슨 Open API로는 챌린저스 점수·보스 1인 격파 점수를 받을 수 없는데, 내 점수를 직접 넣지 않은 캐릭터(뢰잔 Lv.274 · 0차 스킬 에메랄드)에 레벨 점수만으로 `그랜드마스터 · 시즌 내 어려움 · +100,000점 (Lv.285까지 +14,500) · 주간 미션 주 500 → 171주 · 하드 힐데 격파 필요`라고 예측했어요. 이제 수동 점수(`c.pointsManual`)가 없으면 남은 점수·주수·가능/어려움을 계산하지 않고 상태를 **`점수 입력 필요`**, 설명을 **`점수를 입력해 줘야 계산이 돼요 · 목표 그랜드마스터 110,000점 · 하드 힐데 1인 격파 · 0차 스킬 확인 티어 챌린저스 에메랄드`**로 적어요. 점수를 직접 넣으면(50,000 → `+60,000점 · 주간 미션 주 500 → 91주 · 시즌 내 어려움`, 100,000 → `1주 내`) 예전처럼 정상 계산해요. 0차 스킬/직접 고른 티어가 목표 이상이면 미입력이어도 `완료`로 표시해요(완료 문구에 점수는 수동 입력이 있을 때만 붙여요).
- **점수 진행도 게이지·«다음 티어까지 N점» 미입력 상태 정리 (`c5_tab_dash.js`)**: 미입력이면 티어 카드의 큰 점수가 레벨 점수(9,200)를 «내 점수»처럼 보여 `9,200 /110,000 8.4%`와 `다음 사파이어까지 30,800점`을 띄웠어요 → 게이지를 `— /110,000 —`(0%)로 두고 `점수 입력 필요 — 점수를 입력해 줘야 남은 점수와 티어 진행도를 계산할 수 있어요`를 적어요(0차 스킬 `현재 에메랄드 · 0차 스킬 자동 적용`은 유지, 레벨·보스 점수는 `점수 입력 전 참고값`으로 표기). 수동 티어 고정 힌트의 `→ 다음 티어까지 N점`도 내 점수를 넣었을 때만 계산해요. 점수를 입력하면 `50,000 /110,000 45.5% · 현재 다이아몬드 · 다음 마스터 까지 20,000점`으로 돌아와요.
- **검증**: `?v=144` 24곳 · 신규 `tests/c5/v144_test.py` 54/0 · `render_test.py` 168/0 · `dom_test.py` 실패 0 · `v143_test.py`·`v139_test.py`·`track1_v136/v137/v138_test.py`·`track2_v138_test.py`·`track3_v138_test.py` 통과. 로컬·라이브 390×844(터치)에서 뢰잔 미입력 → `점수 입력 필요`·게이지 `—`, 50,000 입력 → 정상 계산 스크린샷 확인.

## v143 (2026-12-19 KST · 모바일 티어 사다리 11개 한 줄·«현재» 배지·«자동으로» 알약 복구 + 현황판 내 점수 입력칸 + 플로팅 겹침·탭4 구분자)

- **티어 사다리 11개가 오른쪽으로 잘리던 문제 (`index.html`, `c5_tab_dash.js`)**: 모바일 터치 타깃 규칙 `html body [data-c5dtier]{min-width:44px}` 이 11칸 각각에 최소 폭 44px을 강제해 11×44=484px → 카드(약 340px)를 넘어 뒤 두 개(챌린저·슈챌)가 화면 밖으로 밀렸어요. `[data-c5dtier]` 에서 최소 폭을 빼고(높이 44px는 유지) 460px 이하에서 사다리 칸은 `flex:1 1 0;min-width:0`, 아이콘 25px, 이름 8.5px로 맞춰 **390px에서 11개 전부가 한 줄**에 들어가요(실측 칸 폭 30px · 마지막 칸 right 365 ≤ 뷰포트 390, `.c5d-tiers` scrollWidth 340 = 컨테이너 폭, document.scrollWidth 390).
- **«현재 · 고정» 배지가 두 줄 타원으로 찌그러짐 (`c5_tab_dash.js`)**: 30px 칸 안에 5글자가 들어가며 줄바꿈됐어요 → 보이는 글자는 `현재`(8px · nowrap · padding 1px 4px, 실측 23×13px)로 줄이고 «현재 · 고정»은 title 툴팁과 빨간 채움(.man)으로 남겼어요.
- **«자동으로» 버튼이 동그란 원처럼 보이던 문제 (`c5_tab_dash.js`)**: 안내 문장 안에 인라인으로 두니 `inline-flex` + `min-height:44px` 가 좁은 폭에서 50×44px 원형이 됐어요 → 안내줄 아래 자기 줄 `.c5d-tierauto` 의 알약 버튼(가로 padding 18px · 높이 44px, 실측 78×44px)으로 옮겼어요.
- **우측 하단 «목표·패스 변경» 이 플로팅(← ↑)과 겹치던 문제 (`c5_tab_dash.js`)**: 목표·패스 줄에 `.c5d-prefbar` 를 주고 모바일에서 `padding-right:60px` 로 플로팅 버튼 열을 비웠어요(실측 버튼 right 305 < 플로팅 left 336).
- **내 점수 입력칸을 현황판 캐릭터 카드로 (`c5_tab_dash.js`, `index.html`)**: 점수가 자동으로 안 잡혀 직접 넣어야 하는데 입력칸이 «내 진행도» 티어 카드 맨 아래(첫 화면 밖)에 있었어요 → 0차 스킬 티어·«현재» 배지 바로 아래, 안내줄 위로 옮겼어요. `내 점수` 입력칸 + `적용` + (직접 입력 중이면) `초기화` 버튼, `기준 42,000 (12/19 입력) + 이후 레벨 +0 + 이후 보스 +0 = 42,000점` 줄까지 첫 화면에 바로 보여요. 아래 티어 카드에는 기준·증가분 한 줄만 남기고 입력칸은 한 개(#c5ptin)만 둬요. 입력한 점수는 티어 자동 계산에 반영되고(0차 스킬로 확인된 티어보다 낮으면 «계산 점수 기준은 X» 안내가 함께 떠요), 값이 없으면 기존처럼 레벨·보스 계산 점수 + 0차 스킬 자동 티어를 써요. 일반 월드에는 그리지 않아요.
- **탭4 티어 계산기 요약 줄 구분자 (`c5_calc.js`)**: `총 10,000 포인트로 실버 티어 달성 가능` 과 `다음 골드…` 두 줄 사이를 `<br>· ` 로 이어, 글자만 복사해도 `달성 가능 · 다음 …` 으로 구분되게 했어요.
- **버전·검증**: `?v=143` 24곳 · 신규 `tests/c5/v143_test.py` · `render_test.py` 168/0 · `dom_test.py` 실패 0 · `v142_test.py`·`track1~3_v138_test.py`·`track1_v136/v137_test.py`·`v139_test.py` 통과. 로컬 390×844(터치) 브라우저 실측: 사다리 11칸 한 줄 · 가로 넘침 없음, 배지 23×13px, «자동으로» 알약 78×44px, 점수칸·적용·초기화가 카드 안 한 줄(y 582~626)이고 플로팅(336~380 × 736~832)과 겹치지 않아요. 점수 50,000 입력 → 현재 다이아몬드 전환, `초기화` → 자동 계산 복귀 확인.

## v142 (2026-12-19 KST · 문구 전면 해요체 개편 + 0차 스킬 티어 자동 적용 + 티어 배지 한 줄 복구)

- **문구 전면 개편 — 해요체 통일 (`index.html`, `app.py`, `c5_tab_dash.js`, `c5_tab_road.js`, `c5_tab_rest.js`, `c5_calc.js`, `c5_goal.js`, `c5_hero.js`, `c5_spec.js`, `core.js`, `c5_jobs_data.js`, `c5_jobs_p2.js`, `c5_jobs_p3.js`, `c5_gh_nexon.js`)**: 사용자 화면에 나오는 문장형 안내·코멘트·툴팁·팁·빈 상태 문구를 딱딱한 `~습니다 / ~입니다` 합쇼체와 `~한다 / ~된다` 평서형에서 자연스러운 해요체(`~아요 / ~어요 / ~예요`)로 통일했어요. 버튼 라벨·표 항목·짧은 배지 같은 명사형 UI 라벨은 그대로 두었어요. 48직업 팁·극딜 시퀀스 설명 895문장을 포함해 합쇼체 0건이고, 어색한 `«…»` 인용은 사용자 노출 문자열에서 `「…」`로 바꿨어요. 직업 탭의 `실전 팁` 라벨은 `직업 팁`으로 줄였어요.
- **현재 티어 = 0차 스킬에서 확인되는 티어까지 자동 적용 (`app.py`, `functions/api/char.js`, `c5_tab_dash.js`, `c5_tab_rest.js`, `index.html`)**: 넥슨 Open API 0차 스킬(`character/skill?character_skill_grade=0`) 이름에서 `챌린저스 비기너 ~ 챌린저스 에메랄드`(정확한 티어)와 `챌린저스`(사파이어 이상 40,000점 하한)를 읽어 `cw_buff_tier`로 내려줘요. 전에는 이 값을 배지로만 보여주고 계산 티어를 그대로 썼는데, 이제 직접 고른 티어(`tierManual`)가 없으면 **확인 티어가 계산 점수 티어보다 높을 때 현재 티어에 자동 적용**해요. 사파이어 이상은 사파이어까지만 자동 적용하고 그 위는 직접 고르게 안내하며, 계산 티어가 더 높으면 계산 티어를 유지해요. 현황판(tab1) 카드·티어 사다리·`내 현재 티어`(tab4) 카드와 사다리에 같은 기준이 적용돼요.
- **티어 배지 한 줄 복구 (`c5_tab_dash.js`)**: v123의 모바일 5열 접기(`flex:0 0 calc(20% - 3px)`)가 11개 배지를 5+5+1 세 줄로 감았어요. `flex-wrap:nowrap` + `flex:1 1 0` 한 줄로 되돌리고, 420px 이하에서만 이름 글자를 조금 줄여(9px) 11개가 한 줄에 들어가게 했어요. 터치 타깃 44px는 유지했어요.
- **버전·검증**: `?v=142` 24곳 · 신규 `tests/c5/v142_test.py`(해요체 0건·«» 0건·백엔드 파서·tab1/tab4 자동 적용·한 줄 CSS·버전·6탭 렌더) · `render_test.py` 168/0 · `dom_test.py` 실패 0 · `track1_v137_test.py`·`track2_v138_test.py`·`track3_v138_test.py`·`v139_test.py` 통과(옛 기대 문구는 해요체에 맞게 정리). 390px 화면과 같은 카드 폭(342px)에서 배지 11개가 한 줄(같은 top·가로 넘침 없음)로 나오는 것을 원격 브라우저 DOM 실측으로 확인했어요.

## v141 (2026-12-18 10:20 KST · 12/20 스페셜 썬데이 메이플 배너·혜택 반영 + 프라임 어센틱심볼 칸 분리)

- **☀️ 스페셜 썬데이 메이플(12/20) 반영 (`c5_tab_dash.js`, `assets/sunday-maple.png`)**: 공홈 이벤트 1450의 공식 배너 이미지를 `assets/sunday-maple.png`로 넣고(미니앱·레포 동일 파일 876×2339 PNG) `SUNDAY_MAPLE`을 실물 배너 내용으로 갱신했습니다 — ① 트레져 헌터 경험치 3배 & 등장 확률 2배 ② 트레져 헌터 보물 발견 15회(하루 최대) ③ 룬 기본 지속시간 +50%(룬 퍼시스턴스 중복·기본 지속시간 곱적용) ④ 룬 경험치 버프 +100%(기본 룬 300%·축복의 룬 400%) ⑤ 콤보킬 경험치 +300%(콤보킬 어드밴티지 중복) ⑥ 사냥으로 얻는 솔 에르다 2배(사냥 외 제외). 금·토·일 현황판 `오늘의 코멘트` **최상단**에 뜨고, 챌섭 추천은 «소재·경쿠·VIP 부스터를 12/20에 몰아 쓰기 / 트레져 헌터 15회는 룬·콤보킬이 겹치는 260~269 사냥에 / 솔 에르다 2배는 사냥 한정(보스·아이템 제외)이라 일요일 사냥으로 6차 재료까지» 3줄입니다.
- **썬데이 카드가 아예 안 뜨던 숨은 버그(P0) (`c5_tab_dash.js`)**: 이미지 `src`를 `assetUrl(...)`로 감쌌는데 이 앱에는 `assetUrl` 함수가 없어(전 호출 1곳뿐) `ReferenceError` → `try/catch`가 통째로 삼켜 카드가 빈 문자열로 사라졌습니다. 지난주까지 `SUNDAY_MAPLE`이 비어 있어 드러나지 않던 자리입니다 — `assets/sunday-maple.png` 상대경로를 그대로 쓰도록 고쳤습니다.
- **배너 표시·원문 링크 (`c5_tab_dash.js`)**: 세로 포스터(876×2339)를 `max-height:160px` + `object-fit:contain`으로 넣으면 60px 폭으로 찌그러져 보여서 `height:190px` + `cover`(상단 기준)로 바꿔 로고·기간 줄이 폭에 맞게 보이도록 했습니다. 또 `SUNDAY_MAPLE.url`은 값만 있고 화면에 전혀 쓰이지 않아 공식 공지를 열 수 없었습니다 → 배너를 누르면 공식 이벤트로 열리고 카드 아래에 «공식 이벤트 원문 →» 링크를 붙였습니다.
- **프라임 어센틱심볼이 어센틱 미션 합계를 부풀리던 문제 (`app.py`, `c5_gh_nexon.js`, `functions/api/char.js`, `c5_spec.js`)**: 12/17 Open API에 추가된 `프라임 어센틱심볼 : 울티마 폴리스`(300+, 최대 11레벨)는 이름에 «어센틱»이 들어가 기존 분류로는 **어센틱 심볼 합(6지역 /66)**에 섞여 11레벨이 통째로 더해졌습니다. `prime` 칸으로 따로 담아 시즌 미션 합계에서는 빼고, **어센틱포스 합에는 그대로 더합니다**(심볼 포스는 프라임도 적용). 300+ 캐릭터를 조회해도 «어센틱 심볼 20 /66»처럼 6지역만 셉니다.
- **Open API 12/17 신규 필드 실서버 교차검증**: 라이브 `/api/char`로 챌섭 캐릭터(히어로 266)를 조회해 아케인 6종·어센틱 2종·포스·헥사코어가 그대로 파싱되는 것을 확인했습니다(오류 0). HEXA 스탯 IV·월드 링크 펫 슬롯·루나 셰이프·어센틱 스펙트럼·챌린저스 아티팩트 능력치·유니온 아티팩트 프리셋은 앱이 읽지 않는 필드라(챌섭 목표 285 · 대부분 300+ 전용) 파싱 오류나 누락이 없습니다. 아티팩트는 이미 «환산에 미포함»으로 화면에 고지하고 있습니다.
- **블루베리 260~269 «1.5배 상향» 속보 교차검증 — 표 유지 (`core.js`)**: 12/17 인벤 속보가 «260~269가 동렙몹 475,200 → 712,800배(1.5배)»라고 했지만, 실제 라이브 실측(다른 사용자 12/17 «지금 260~269는 대략 70%»)과 메이플로드·정심심 계산기(12/17 갱신)가 모두 **1장 71.014%(260) / 62.581%(265)** 로 v140 표와 일치합니다. 47%대 수치는 패치 전 값입니다 → v140 표를 그대로 둡니다.
- **시세·환산 계수 확인**: `api.itemprice.kr` 12/18 스냅샷(마깃안 37.33억 · 거공 40억 · 고근 52.4억 · 루컨마 16.25억 · 몽벨 38.5억 · 가엔링 442.2만 · 데브펜 850만 · 아케인 장갑 139.1만)에서 `🎯 최종 템 세팅`의 가성비 갈래(마깃안/파풀마·가엔링/거공·데브펜/고근)가 뒤집힐 만한 역전은 없었습니다(표는 가격을 하드코딩하지 않고 라이브 시세표를 씁니다). `maplescouter.com` 직업 계수·보스컷 표는 변경 없음.
- **버전·검증**: `?v=141` 24곳 · 신규 `tests/c5/v141_test.py`(썬데이 데이터 6혜택·카드 렌더·이미지 경로·원문 링크·날짜 게이트·prime 칸·버전·6탭 렌더·JS 에러 0).

## v140 (2026-12-18 04:10 KST · 블루베리 농장 30분 1회 경험치표(260~299) 전면 반영)
- **표 데이터 이식 · 필요 경험치 역산 (`core.js`)**: 사용자가 보낸 공식 표(레벨 / 경험치 / 경험치 배율, 260~299)를 `DK.BLUEBERRY`로 그대로 넣었습니다. 표의 «배율»이 그 레벨 레벨업 필요 경험치 대비 %라서, 표값 ÷ 배율로 필요 경험치를 역산하면 260 = **1,731,920,000,000** 에서 ×1.01(261~264) · ×1.30(265) · ×1.01(266~269) · ×2.22(270) · ×1.01(271~274) · ×2.02(275) · ×1.10(276~279) · ×2.02(280) · ×1.10(281~284) · ×2.02(285) · ×1.10(286~289) · ×2.02(290) · ×1.10(291~294) · ×2.02(295) · ×1.10(296~299) 로 떨어집니다. 이 필요 경험치로 배율을 다시 계산하면 **40레벨 전부 표와 ±0.0005%p 안에서 일치**해(표 소수 셋째 자리 반올림 오차) 역산이 맞는다는 것을 검산으로 고정했습니다. 285부터는 경험치가 284와 같은 **2,576,257,358,400** 으로 고정(입장은 350 미만까지)입니다.
- **`EXP_TABLE` 충돌 정리 (`core.js`)**: 기존 1.242 곡선(290 앵커)은 260에서 실제보다 **3.9배**, 270에서 **1.4배** 낮아 260~279에서 «블루베리 1회 = 270%»처럼 배율이 크게 틀렸습니다(290만 보면 2.945e14 vs 2.9431e14 = 0.07% 차이). `EXP_TABLE`의 **260~300을 위 실측값으로 교체**하고 200~259는 기존 곡선을 그대로 둡니다(300은 표 범위 밖이라 «5레벨마다 ×2.02» 주기로 외삽했다는 것을 주석에 남김). `expNeed`·`levelSim`·`huntExpPerHour`가 자동으로 새 표를 씁니다.
- **육성 탭 카드 (`c5_tab_road.js`)**: 육성 루트 타임라인 맨 위(레벨 칩 아래)에 **🫐 블루베리 농장 · 30분 1회** 카드를 새로 넣었습니다 — ① 지금 레벨 기준 **1회 경험치·배율**(예: Lv.271 → 1,768,697,013,600 = 32.355%) ② **N장이면 1업** 과 **25장(무료 1 + EXP 패스 24)을 지금 다 쓰면 Lv.X (Y%)** ③ 같은 티켓 5·10·15·20·25장 도달 레벨 ④ 표 그대로의 **6구간 요약**(260~264 71.0~72.3% · 265~269 62.6~63.6% · 270~274 32.2~32.7% · 275~279 13.1~18.2% · 280~284 5.2~7.3% · 285~299 0.2~2.6%) ⑤ **260~299 전체 40레벨 표**는 접이식(지금 레벨 강조). 260 미만은 «260부터 입장 · 260이 되면 71.014%», 레벨 미등록은 «Lv.260 기준 + 등록하면 내 레벨로» 안내. 일반 월드에는 그리지 않습니다(패스 입장권 = 챌섭 전용).
- **«270~278 구간 효율 최고 / 279 캡 주의» 정정 (`c5_tab_road.js`, `c5_tab_dash.js`, `c5_tab_rest.js`, `index.html`)**: 표와 **반대**였습니다 — 배율은 260~269가 1장 62~72%로 가장 높고(2장=1업), 279에 캡이 있는 게 아니라 **285부터 284와 같은 경험치**라 1장이 2.59%→0.20%로 떨어집니다(285에서 25장을 다 써도 64.7%, 1업도 안 됨). 현황판 STEP 2 항목을 «260부터 · 260~269는 62~72%(2장이면 1업) · 270~274 32%대 · 285+ 2.59% 이하»로, 목표 게이트도 270 → **260**으로 내렸습니다(에메랄드 목표에서 항목이 사라지던 문제). 아이템 탭 줄·EXP 구간 카드(260~269 / 270~278)·농장 카드·260 노드 안내(«블루베리 입장권은 반대로 이 구간이 가장 이득»)·index.html 폴백 문구까지 같은 숫자로 통일했습니다.
- **버전·검증**: `?v=140` 24곳 · `PATCH_NOTES` v140 · 신규 `tests/c5/v140_test.py`(표 40레벨 전수·역산 일치·티켓 시뮬·카드/문구·일반 월드 제외·버전·파일 수). 앱 폴더 파일 수 80개 유지(새 파일 없음).

## v139 (2026-12-18 03:20 KST · 뮤즈 v138 P0 해방 과거 날짜 + P1 분모·② 기준·보약·워밍업·포스·직업 중복 통합)
- **해방 예상일 과거 날짜(P0) (`c5_calc.js`)**: `liberationCalc`의 계산 시작일을 «오늘»보다 앞서지 않게 당겼습니다. 저장된 시작일이 지난 날(12/17 등)이면 그 날짜에 첫 주 적립이 붙어 «예상 해방 12/17(목)»처럼 이미 지난 날짜가 결과로 나왔습니다 — 이제 시작일·남은 일수·주 수를 모두 오늘 기준으로 세고, 완료 상태의 해방일도 오늘(또는 뒤)입니다. 또 보유 흔적이 «지금 단계부터 끝까지»보다 많으면(예: 단계 진 힐라 1,000 · 흔적 1,950) 남은 흔적 0 = «이번 단계 완료»로 계산되던 경로를 막아, 실제 진행 단계로 되돌려 잔여 4,550을 그대로 셉니다.
- **현황판 게이지 분모 = 지금 목표 (`c5_tab_dash.js`)**: 맨 위 점수 게이지가 목표와 무관하게 늘 `/150,000`(챌린저)로 고정돼, 목표 그랜드마스터(110,000)인데도 «10,200 /150,000»으로 읽혔습니다. 분모·눈금·퍼센트를 `goalInfo().pt`로 맞추고 «목표 그랜드마스터 110,000점 기준 · 최고 티어 챌린저는 150,000점»을 함께 적습니다(목표가 챌린저면 150,000 그대로). 옛 v134 테스트의 «/150,000 대시보드» 기대값은 이 변경으로 대체됩니다.
- **미등록 ② 라벨·계산기 ①② 정리 (`c5_calc.js`, `c5_tab_rest.js`)**: 닉네임을 등록하지 않았거나 수동 입력만 한 상태에서도 보스 탭 ② 줄이 «현재 캐릭터 기준»이라 적혀, 주간 보스 최고 난이도로 만든 참고값이 내 기록처럼 읽혔습니다 → 미등록이면 «② 가정 기준(미등록 시 참고값)». 계산기 안의 «①/②»는 주차 카드의 ①(패스 기준)·②(해방 날짜)와 뜻이 겹쳐 번호를 떼고 «계산기 설정 기준 / 설정 패스 기준»으로만 적으며, 미등록 캐릭터는 «가정 기준 일정»으로 표기합니다. `libNoChar` 단일 판정(닉네임·manualOnly·found).
- **보약 계획값·8주차 14일·우선순위 (`c5_tab_dash.js`)**: 게임 기록이 없는데 «지금까지 보스 데미지 4»처럼 계획값을 실제 기록처럼 적던 표기를 «계획상»으로 바꿨고, 8주차만 13일을 더해 «2/4~2/17(14일)»로 보이던 주차 범위를 7일(2/4~2/10)로 바로잡고 «9주차(2/11~2/17)는 놓친 주를 메우는 여유분»을 명시했습니다. 주차 계획(SP_BLOCKS)과 달랐던 완료 우선순위 문구를 «보스 데미지4 → 방어율 무시4 → 보스 데미지6 → 방어율 무시6 → 공격력·마력5 → 올스탯3 → 경험치2»로 일치시켰습니다.
- **워밍업 소멸 vs 사용 기한 (`c5_tab_road.js`)**: «미수령분 3/17 23:59 소멸»만 적혀 있어 이미 받은 4배 쿠폰·VIP 부스터의 사용 기한이 같은 날로 오해됐습니다 → 미수령분은 3/17 23:59, 받은 보상은 3/18 02:00까지 사용으로 나눠 적었습니다(마감 캘린더 포함).
- **280 일정 vs 크림슨 마감·대체 사냥터 포스 (`c5_tab_road.js`)**: 280 구간 예상 시점을 «2~4주차»로 적어 크림슨 수령 마감(12/30 23:59) 뒤 주차까지 포함되던 것을 «280은 12/30 23:59까지(크림슨 수령 마감) — 2주차 안»으로 고치고 카드 메모에 «못 넘으면 본섭 수령»을 붙였습니다. 대체 사냥터의 ( ) 안 포스가 지금 구간 포스보다 높으면 «포스 부족 — 일일 퀘스트·심볼로 먼저» 안내를 추가했습니다(예: Lv.275 구간 260 기준 280·300).
- **직업 ①·② 중복 (`c5_tab_dash.js`, `c5_jobs_p3.js`)**: v138이 레테·섀도어 두 직업만 손으로 고쳤는데, 전수 확인 결과 8개 직업(블래스터·배틀메이지·제논·아델·칼리·아크·라라·호영)이 ① 트라이노드와 ② 5차 스킬 코어에 같은 스킬을 함께 갖고 있었습니다 → 그리는 곳에서 두 목록에 같이 있으면 ②만 보이도록 걸러 데이터는 그대로 두었습니다. 레테 아즈라스 10단계 문구를 «②에서 따로 누르지 않음»으로 통일했습니다.
- **아이템 탭 문구 (`c5_calc.js`, `c5_tab_rest.js`)**: 추천 목록 «더보기 (+N개) · N개 중 N개 표시»를 «전체 N개 보기»로 바꾸고 한 번에 전부 보이게 했으며, 에테르넬 구매 줄을 «모자·상의·하의 중 2~3부위»로 명확히 했습니다. `?v=139` 24곳 갱신.

## v138 (2026-12-18 01:55 KST · 뮤즈 v137 합의 P0/P1 통합 + 야누스 버튼·아이템 상단 UI 개편)
- **티어 자동 전환(P0)·로딩 플레이스홀더·보약 공식·직업명·STEP 3 정렬 (`index.html`, `c5_tab_dash.js`)**: 현황판 `자동으로` 전환 시 이중 이벤트/고스트 클릭으로 브론즈 고정이 재저장되는 경로를 차단(`ev.__c5TierPicked`·`TIER_MAN_REL` 1.2초 디바운스·`tierManClear` 쿠키/IDB/로컬스토리지 완전 삭제)하고, `수동 ✕` 칩을 사다리 아래 `자동으로` 버튼으로 옮겼습니다. 초기 로딩 시 `—` 플레이스홀더와 안내 배너를 구분하고, 수동 점수 동일 값 재적용 시 기존 `(M/D 입력)` 기준일을 보존합니다. 겨울 보약 SP 표기를 공식 1.2.422(`주 50개·드링크별 200·합 400`)로 통일하고, `jobFinal()`로 직업명을 정규화했으며, STEP 3 날짜를 `3~5주차 해방 & 280+ (12/31~1/20)`으로 정렬했습니다(`?v=138` 24곳).
- **티어 계산 초기화(P0)·수동 환산 분기(P0)·패스/목표/해방/아이템 UI 압축 (`c5_calc.js`, `c5_goal.js`, `c5_tab_rest.js`, `c5_spec.js`)**: 초기화 시 `touched:true, cleared:true`로 0점 완전 초기화가 유지되도록 수정했고, 닉네임 없는 수동 입력에서는 환산 무한 로딩 대신 즉시 안내 문구로 분기 + `C5_SPEC.ensure` 12초 워치독을 적용했습니다. 계산기 패스 기본 OFF 및 `libPassOn`/`libPassSet` 분리, 목표 재열람/하향 시 분모·라벨 일치화, 하드코딩 해방 날짜 제거 및 주간 7종 `1,410` 검산 표기, 아이템 STEP 레벨 게이트 및 `노멀` 통일을 반영했습니다. 또한 사용자 요청으로 상단 시세 기준 안내를 1줄로 압축하고 `구매 순서` 아래 긴 보조무기·코인 설명 블록을 기본 접힌 아코디언(`구매·코인 기준 상세 보기`)으로 정리했습니다.
- **야누스 배치도 버튼·팝업 위치·사냥터 레이아웃·워밍업·순서·직업 코어 (`c5_tab_road.js`, `c5_jobs_data.js`, `c5_jobs_p3.js`, `c5_jobs_hexa.js`)**: `C5_JANUS.ensureCss()`를 `render()` 시작 시 미리 주입해 누르기 전 UA 버튼(회색 박스·파란 글씨·밑줄) 현상을 제거하고, `.c5j-title`을 무밑줄·흰색(`#eef1f7`)·`min-height:0`으로 고정했습니다. 팝업은 `env(safe-area-inset-*)` 기반 상단 상태바 클램프(`minTop=max(56, safeTop+12)`) 및 안전영역 스크롤·색 스와치 범례를 적용했습니다. 대체 사냥터를 3칸 균등 그리드로 정렬하고 사냥 시간에서 `(총 …소재)` 괄호를 제거했으며, 워밍업 `[완료하기]` 수령 통일·260 순서(`버닝 BEYOND 즉시 → 6차 → 솔 야누스 30 → HEXA 버닝`)·레테/섀도어 중복 코어 및 `써든레이드 VI` 표기 통일을 완료했습니다.

## v137 (2026-12-18 01:12 KST · 뮤즈 v136 합의 P0/P1 통합 + 0차 버프 티어 감지 + 저스펙 환산 보정)
- **초기화 전 프리셋 차단(P0)·수동 티어 양방향/힐데·등록 취소·집계·접근성 (`index.html`, `c5_tab_dash.js`, `core.js`)**: API 조회/복원 완료 전 계산기 티어 빠른 설정 및 저장(`c5c_cw_v1`)을 차단(`calcInitReady`·`guardCalcMount`)했고, `D()` 재진입 가드(`_D_IN`)로 `refineLib` 순환 호출을 차단했습니다. 수동 티어 하향 고정(`tierFixedDown`) 및 «지금은 직접 고른 티어로 표시» 분리, 마스터 고정 시 `잠김`·`힐데 대기` 동시 표기 제거, 150,000점 경계(`>=`) `힐데 미격파` 통일, 일반 월드 조회 시 수동 점수·티어 보관 표시, 등록 모달 [취소] 복원(`setupPrevName`), 카드 단위 출처(`수동 Lv + API`·`API`), 캘린더 모달 `Tab`/`Shift+Tab` 포커스 트랩을 적용했습니다. `core.js` 에픽 던전 일일+주간 이중 합산을 주 1회(일할)로 정정했습니다(`?v=137` 24곳).
- **0차 버프 스킬 기반 티어 감지 (`app.py`, `c5_tab_dash.js`, `index.html`)**: 넥슨 Open API 0차 스킬에서 `챌린저스 비기너~에메랄드`(정확) 및 `챌린저스`(사파이어 이상 40,000+)를 파싱(`cw_buff_tier`)해 수동 고정 없을 때 티어 카드에 `스킬 감지` 배지와 하한 안내를 표시합니다.
- **저스펙 환산·헥사환산 곡선 보정 (`core.js`)**: 스공 4,470만 이상(고스펙) 식은 그대로 두고 4,470만 미만 저스펙 구간을 연속 곡선으로 보정하며, API 6차 코어 12개 미만(갓 260 등)의 미개방 코어 기본 손실을 반영해 `내히로`(전투력 1,382만) 환산이 29,755/25,596 → 18,553/10,111 수준으로 현실화되었습니다.
- **패스·날짜·장비추천·직업순서 정정 (`c5_calc.js`, `c5_goal.js`, `c5_jobs_data.js`, `c5_jobs_p3.js`)**: 월드 무관 Lv.255 미만 및 일반 월드 기본 제네시스 패스 OFF(`libPassForChar`), 해방 시작일 시즌5 클램프(`libClampStart`, `2026년 2월 17일` 오류 제거), 티어 계산기 자동 기준 라벨 유지(`cwBasisText`), 일반 월드/미착용 시 도전자 장비 고정 추천 제거, 듀얼블레이더·섀도어·메카닉·레테 시퀀스/강화순서 모순을 일치화했습니다.
- **일반 월드 아이템 탭·여명 택1·야누스 팝업·공식 1.2.422 정합 (`c5_tab_rest.js`, `c5_tab_road.js`)**: 일반 월드에서 칠흑 구매 4줄을 해당 없음 접이식(`disabled`)으로 내리고 시세표 구분 안내를 추가했습니다. 여명 택1 배지를 `택1 · 기본`/`택1 · 대안`으로 분리하고 시세표 제목을 `실거래 시세표`로 통일했습니다. 야누스 배치도 팝업을 데스크톱 `540~660px`로 확대했고, 카르시온(285+)에 `285+ 구간 제외` 안내, 육성 주차 요일(`12/17(목)`), 워밍업 6미션·부스터 총 40개, 솔 야누스 30레벨 지원 조건을 보완했습니다.

## v136 (2026-12-18 00:10 KST · 뮤즈 v134 합의 기반 P0/P1 통합 수정)
- **티어 빠른 설정 P0 검증·수동 티어·딥링크·직업·접근성 (`index.html`, `c5_tab_dash.js`)**: 티어 빠른 설정 버튼이 현황판 계산 점수(`CH5.score()`·`ch5_point_man`)를 덮지 않고 새로고침 후에도 유지됨을 회귀 테스트로 고정했습니다. 수동 티어 고정 시 `(자동 계산: …)` 라벨에 실제 점수 기준 자동 계산 티어만 표기하고, 150,000점+하드 힐데 미격파 시 `힐데 대기`로 코멘트 모순을 해소했습니다. API 등록(캐릭터 변경) 시 이전 수동 레벨을 자동 해제하고, 새 탭 `#tab-N` 딥링크 진입 및 12초 환산 워치독, 미등록/직업 미선택 스펙업 STR 기본 기준 안내를 추가했습니다. `generalCore2` 영문 노출 제거, `솔 헤카테` ② 순서↔75단계 표 일치화(`hoUnified()`), 수동 티어 `현재 · 고정` 표시, `오늘 챙길 일` 개수=카드 수 일치, `시즌5 · 1일차` 통일, 시즌 캘린더 ESC 포커스 복원 및 44×44 터치 타깃을 적용했습니다(`?v=136` 24곳 갱신).
- **해방 동기화·입장 불가 보스·아이템 탭 (`c5_calc.js`, `c5_goal.js`, `index.html`)**: 계산기 패스 토글 시 ② 현재 캐릭터 기준 줄(`patchCharEtaNote`·`syncCharEtaLine`)이 즉시 재렌더되도록 연결했고, `libEtaView`·`index.html libEta` 주차 계산을 `ceil(days/7)`로 통일했습니다. 입장 레벨 미달 보스는 타일 ✓·점수에서 제외하되 선택은 기억해 목표 레벨 상향 시 복귀하도록 고쳤고, 일반 월드 아이템 탭에 `일반 월드 해당 없음` 칩 및 상자/완작/교환 가능 여부 안내를 명확히 분리했습니다.
- **PLUS 카드·워밍업·육성 STEP (`c5_tab_rest.js`, `c5_tab_road.js`)**: 투스 합의대로 `'PLUS 5주 01/21~02/17'` 카드 제목을 `'6~9주차 · PLUS'`로 고쳤고, 워밍업 챌린지 `'수락 전엔 처치 수가 안 잡힙니다'` 문구를 `'이벤트 목록에서 먼저 수락'`으로 수정했습니다. 아이템/육성 탭 `'지금'` 배지가 1단계에만 뜨도록 하고(`이번 주` 칩 구분), 지난 STEP을 `'지난 구간'` 접이식으로 열어 보기 전용 접근을 지원하며 Lv.285+에서 현재 구간이 목표 밖이어도 숨기지 않도록 고쳤습니다.

## v135 (2026-12-17 23:46 KST · 260~284 야누스 배치도 팝업 & 챌섭 실전 사냥터·소재 단위 개편)
- **3야누스+파운틴 배치도 팝오버 (`c5_janus_imgs.js`, `c5_tab_road.js`, `index.html`)**: 285 찍기 전 구간(세르니움 260 ~ 아르테리아 284) 추천·대체 사냥터 18곳의 `maplebuild.kr/janus` 운영자 추천 3야누스+파운틴 배치도를 `c5_janus_imgs.js`(1.09MB, 1개 파일)에 담아, 사냥도구 NOW 카드·육성 로드맵의 메인·대체 사냥터 이름을 누르면 이름 **바로 위쪽**에 팝업 카드(꼬리표·원본 보기 링크·바깥 탭/✕/ESC 닫기)로 뜨도록 추가했습니다. (`최하층 통로 6`은 사이트 빌드 미등록으로 점선 안내, `색깔이 옅은 가을 4`는 동일 포스 `색깔이 옅은 가을 3`으로 교체, 285+ 카르시온 제외)
- **챌섭 실전 사냥터(자리 남는 맵 우선) & 소재(30분) 단위 (`c5_tab_road.js`)**: 챌섭에서 꽉 차는 인기 1티어 사냥터(`해변 암석 지대 3`, `낭만이 저무는 자동차 극장 3`, `잠긴 문 뒤 실험실 4`, `빛이 약한 여름 4`, `최하층 통로 6`)는 `대체 · 자리 없을 때`로 내리고, 자리 잡기 쉬운 3야누스 맵(`왕립 도서관 제1구역`, `종착지 없는 횡단열차 6`, `점령당한 골목 4`, `빛이 약한 여름 5`, `최하층 통로 2`)을 메인으로 올렸습니다. 260~285+ 구간 예상 사냥 시간도 `1소재=30분` 기준 1업/구간 돌파 시간(`1업 3~4소재` 등)으로 현실에 맞게 교정했습니다(`?v=135` 24곳 일괄 갱신).

## v134 (2026-12-17 23:02 KST · 뮤즈 v133 합의 기반 P0/P1 통합 수정)
- **해방 날짜 단일 출처 & 주차 카드·공식 1.2.422 정합 (`c5_calc.js`, `c5_tab_rest.js`, `c5_tab_road.js`)**: `C5_CALC.liberation.dateInfo()`·`weekOf()` 단일 출처로 계산기·상단 요약·주차 카드 해방일을 통일하고 `12/17 이미 Lv.260 도달 및 전원 격파 가정 시` 라벨을 명시했습니다(Lv.210 미만도 참고 시뮬레이션으로 유지 합의, 계산기 `EXTREME 스우 +50` 공식 사양 유지 합의). 3주차 카드 본문의 `패스 없음 → 2/18` 혼선 제거, `PLUS 5주(01/21~02/17)`·`마감(02/18~03/17)` 날짜·벨로나 칩 일치화, 세렌(01/21)·칼로스(01/28) PLUS 개방일 vs 티어 보스 미션 구분, 레벨 배지 단조화(역행 제거), 4주차 검마 제외 시 `1/14(패스 ×3 전제)` 반영. 워밍업 챌린지 3조건·챌린저스4 `에오스·헬리오스 전용 리프`·`테라 블링크(1~200)/하이퍼 블링크(200~260)`·일반 월드 참고표/아이템 탭 문구를 통일했습니다.
- **시세 검색·본섭 링크 추천·참고표 (`c5_calc.js`)**: 공백 구분 다중 단어 AND 매칭으로 `블랙 보조무기 상자 노작` 0건을 해소했고, 일반 월드 캐릭터 링크 추천 역방향 문구와 보스 컷 `현재 환산 기준 참고 판정` 배지 범례를 일치시켰습니다.
- **수동입력·일반월드 패스 표기·직업 가이드 (`index.html`, `c5_tab_dash.js`, `c5_jobs_data.js`, `c5_jobs_p2.js`)**: 점수 쉼표·음수(-5,000→0점)·초과(999,999→150,000점) 클램프 및 안내/대시보드/코멘트 동기화, 수동 티어 선택 역전·힐데 게이트 문구 제거, 빈 레벨 1문장 안내, 등록 취소 4초 만료 복구 및 유지 범위 명시, 일반 월드 Lv.255+ 제네시스 패스 라벨(`패스 해당없음 ×1` 모순 제거) 반영, 듀얼블레이더 ①②③ 키다운·중복 정리, 어빌리티 `내 기록 없음` 칸 실렌더, `솔 헤카테` 공용 코어 표기 및 48직업 어센트(오리진 6·12분 vs 쿨마다 4·8·12분) 설명 일괄 정정(`?v=134` 23곳 갱신).

## v133 (2026-12-17 22:15 KST · 뮤즈 v131 합의 기반 P0/P1 통합 수정)
- **주차 카드 ×1 해방 모순(P0) & 날짜·칩·공식 1.2.422 정정 (`c5_tab_rest.js`, `c5_tab_road.js`)**: 제네시스 패스 OFF(×1) 일반 월드일 때 4주차(`해방 전`, 누적 최대 3,080 < 6,500)·5주차(`해방 전 스펙업`)·10~13주차(`해방 주간` 이정표)를 계산기 예상 해방일과 일치시켰습니다. 6~9주차(`01/21~02/17`)·10~13주차(`02/18~03/17`) 날짜 1일 오차를 고치고, 세렌·칼로스 칩(해방 흔적 미적립 안내 포함)과 구간별 레벨 배지를 반영했습니다. `명의당 1개`, STEP 1 괄호 정리, 하이퍼 블링크(신규 생성 MAX)·워밍업 챌린지(12/17 점검 후 생성) 조건, 패스 2종 분리 표기를 반영했습니다(`1주차 '이번 주'`/`2주차 '다음'`은 시즌 달력 기준 의도된 라벨로 유지 합의).
- **일반 월드 해방 계산기 기준 분리·보스 참고표·검마 표기 (`c5_calc.js`, `c5_goal.js`)**: 일반 월드 Lv.255 미만 캐릭터는 챌섭 설정(`ON ×3`)과 분리해 `×1` 및 `Lv.255+ 구매 가능`으로 통일했고, 보스 참고표 안내를 `이 캐릭터의 달성 여부는 표시하지 않으며, 아래 점수는 참고 수치입니다`로, 검마 체크를 `월간 확보`로 수정했습니다.
- **등록 모달 취소 100% 복원·UI 2건·리프 월드 정정 (`index.html`, `c5_tab_dash.js`)**: 모달 `[취소]` 시 `state`·쿠키·`localStorage`·배너를 스냅샷에서 완전 복원하도록 수정했고, 결정석 시세표 밖 안내 줄바꿈·스노우 러시 부스터 `ON` 초록 배지·`본섭 엘리시움 연동` → `에오스·헬리오스·챌린저스 제외 일반 월드 리프` 정정(`?v=133` 18곳 갱신)까지 반영했습니다.

## v132 (2026-12-17 21:45 KST · 250~259 소요 시간 실측값 교정)
- **250~259 소요 시간 교정(`c5_tab_road.js`)**: `고통의 미궁 → 리멘` 칸의 `⏱ 5~8분`(200~260 전체를 뭉뚱그린 값)을 실제 체감 **1업 25~40분**으로 고치고, 메모에 `250~259는 사냥만 하면 1업 25~40분`을 명시했습니다. 200~209 구간 안내도 `200~260 전체 40~50분` → `200~249` 기준 + `250~259는 1업 25~40분`으로 분리했습니다(`?v=132` 18곳 갱신).

## v131 (2026-12-17 21:25 KST · 뮤즈 v130 점검보고 P1/공식 대조 통합 수정 + 솔 야누스 30렙 사냥터)

### 1. 등록 취소·해시 동기화·직업 무결과·수동 문구/API 분리·유니온 1.2.422 정정 (트랙 1)
- **등록 취소(`index.html`, `c5_tab_dash.js`)**: 현황판 캐릭터 카드에 `[등록 취소]` 버튼 추가 및 `unregisterChar()`·`clearCharPointer()`(쿠키 tombstone `name_at=현재시각`)·`forgetCharSnapshot()`으로 쿠키·IndexedDB·`localStorage`·메모리를 일괄 초기화해 새로고침 후에도 수동 입력 상태로 유지되도록 수정(`?v=131` 18곳 갱신).
- **URL 해시 동기화(`index.html`)**: `switchTab`·`popstate`·`hashchange`를 `applyTab()`·`writeHash()` 단일 경로로 통합해 `#tab-N` 직접 진입, 뒤로가기/앞으로가기, 모달 닫기 시 보이는 탭과 `location.hash` 일치화.
- **직업 무결과 검색(`c5_tab_dash.js`)**: 직업 검색 0건 시 `#c5d-jbody`를 접고 `#c5d-jempty` 안내 표시.
- **수동 저장 문구 & API 기준 분리(`index.html`, `c5_tab_dash.js`)**: 일반 월드 수동 저장 요약에서 챌섭 패스·목표 제거, 수동 레벨과 API 레벨이 다를 때 EXP 칩·심볼 블록에 `API Lv.N 기준` 분리 표기.
- **미참여 통일 & 유니온 정정(`c5_tab_dash.js`)**: 일반 월드 미참여 표기 `미참여 — 티어/점수 해당 없음` 통일·티어 카드 제목 `시즌 점수` 정리, 챌섭 유니온·링크를 `본섭 미연동 · 챌린저스 월드 내 캐릭터끼리만 적용`으로 정정.

### 2. 일반 월드 제네시스 패스 1.2.422 반영·해방 가정 문구·일반 월드 가드 (트랙 2)
- **일반 월드 제네시스 패스(`c5_calc.js`)**: 공식 `1.2.422`(update/819)에 월드 제한이 없음을 반영해 일반 월드 강제 `해당없음 ×1` 잠금을 해제하고 캐릭터/계산기 패스 ON/OFF(`×3` / `×1`) 그대로 계산 및 Lv.255+ 구매 조건 안내 표기.
- **해방 계산기 가정 문구(`c5_calc.js`)**: 예상 해방일 결과 옆 및 주차 표 위에 `260 도달 및 전원 격파 가정 시` 명시.
- **일반 월드 잔존 가드(`c5_calc.js`, `c5_goal.js`)**: `C5.gwGuardView()` 및 `C5_GOAL.notParticipatingLabel` 단일 출처로 일반 월드 뷰 내 티어 기준표·코인샵·힐데 게이트 잔존 차단 및 `미참여 — 티어/점수 해당 없음` 통일.

### 3. 주차 카드·공식 1.2.422 문구 정정·메카닉 순서·솔 야누스 30 사냥터 (트랙 3)
- **주차 카드 일반 월드 잔존 제거(`c5_tab_rest.js`)**: 일반 월드 전용 `6~9주차`·`10~13주차` 카드 신설(`PLUS`·`힐데 게이트`·`3주차 해방`·세렌/힐데 보스 칩 제거, 제네시스 패스 ON/OFF 배율 일치), 티어 기준표·STEP5/6 코인샵·힐데 게이트 제목 제거.
- **공식 1.2.422 문구 정정(`c5_tab_road.js`, `c5_tab_rest.js`)**: 일반 월드 하이퍼 버닝 MAX(ID당 1개)·제네시스 패스·PLUS(Lv.255+)·워밍업 챌린지(12/17 점검 후 생성) 참여 가능으로 정정, 챌섭 유니온·링크 `본섭 미연동 · 챌섭 캐릭터끼리만 적용` 통일.
- **메카닉 순서 일치(`c5_jobs_p3.js`)**: `remasterNote`에 `버스터 스테이션` 강화 순서 10번째(메탈아머 전탄발사 다음) 명시해 `hexaOrder`와 일치화.
- **260+ 솔 야누스 30레벨(3야누스+파운틴) 사냥터(`c5_tab_road.js`)**: 세르니움(`해변 암석 지대 3`)·아르크스(`낭만이 저무는 자동차 극장 3`)·오디움(`잠긴 문 뒤 실험실 4`)·도원경(`빛이 약한 여름 4`)·아르테리아(`최하층 통로 6`)·카르시온(`잔잔한 해안가 2`) 등 3야누스+파운틴 제자리·반제자리 사냥터로 전면 교체 및 `🌿 3야누스+파운틴` 배지 추가.

## v130 (2026-12-17 20:42 KST · 뮤즈 v129 점검보고 P1/텍스트 통합 수정)

### 1. 수동 직업·레벨 적용 멈춤 100배 이상 개선 · 일반 월드 빈 카드 · Lv.1 게이트 (트랙 1)
- **수동입력 `[적용]` 멈춤 해소(`index.html`)**: `paint()` 1회당 `document.cookie` 236,324회 반복 접근(실측 32.4초) 원인을 규명하고 `DEV.snapCookies`/`beginMemo`/`endMemo`를 도입해 `paint()` 당 쿠키 읽기 1회(적용 170~268ms, 재페인트 33~55ms)로 개선(`?v=130` 18곳 갱신).
- **일반 월드 빈 목표 카드 제거(`c5_tab_dash.js`)**: `etaBlock()` 일반 월드 분기에서 «챌린저스 목표 —» 숫자 카드를 제거하고 전폭 한 줄 안내로 정리.
- **수동 Lv.1 게이트·결정석 문구 분리(`c5_tab_dash.js`)**: `nbGate()` 추가로 API 레벨이 아닌 화면 레벨(`c.lv`)로 보스컷 입장 가능/잠금(`🔒 Lv.190 필요`)을 판정, 머리 칩 «결정석 0/12» 및 보스 카드 «결정석 한도»·«보스 완료 M/등록 K» 분리.

### 2. 시드링 시세 일치 · 결정석 계산기 안내 · 결정석 0/12 구분 (트랙 2)
- **시세표·추천 시드링 일치(`c5_calc.js`)**: 리스트레인트·컨티뉴어스 링 4레벨 중복 행을 최신 기준일 1줄로 통합(합친 다른 집계는 툴팁), 시세표 상단 «완작(강화·작 완료품)» 한정 안내 및 시드링 실거래가 표기 정비.
- **결정석 수익 계산기 안내줄(`c5_calc.js`)**: «결정석 계산기»/«결정석수익계산기» 검색 시 시세표 밖 안내줄로 ③ 보스·해방 탭·이번 주 스케줄러·고가 결정석 TOP 6·결정석 N/12 칩 위치 안내.
- **결정석 판매 칸 vs 등록 보스 분리(`c5_calc.js`, `c5_tab_rest.js`, `index.html`)**: `C5.crystals.bossView` 신설로 12칸 한도와 등록 보스 완료 수를 별도 표기.

### 3. 주차별 기준 분리 · 육성 구간 경계 · 크림슨/일반월드 · 메카닉 코어 (트랙 3)
- **주차별 기준 분리(`c5_tab_rest.js`)**: 챌섭/일반 월드 주차별 보스 일정 제목을 ① 패스/현재 기준과 ② 해방 날짜 블록으로 분리하고 8개 주차 카드에 `패스 ×3`/`흔적 ×1` 이름표 및 Lv.260 미만 경고 추가.
- **육성 구간 경계·일반 월드(`c5_tab_road.js`, `c5_tab_rest.js`)**: 목표 이후 구간을 밴드 경계(`Lv.270~274부터`)로 맞추고 일반 월드는 티어 목표 접힘 해제, 일반 월드 STEP3·4 크림슨 농장 본문 유지 및 STEP5·6 `PLUS`/`챌린저 전용` 문구 제거.
- **메카닉 13코어 & 표기(`c5_jobs_p3.js`)**: 6차 HEXA 13코어(인팬트리 VI·전탄발사 포함)와 5차 스킬 코어 4개(`버스터 스테이션`은 공홈 1.2.422 기준 6차 대역 `35141503~05`로 제외)·198단계 표 정리.

## v129 (2026-12-17 19:29 KST · 뮤즈 v128 점검보고 P0/P1 통합 수정)

### 1. 구간 완료 해제·되돌리기 P0 수정 · 보스 입장 레벨 · 메카닉 아이콘 (트랙 1)
- **구간 완료 해제/되돌리기 복구(`index.html`)**: 문서 캡처 단계에 `ckPreSnapshot`/`ckPreTake`와 하위 스냅샷(`ckStepKids`)을 등록해 모듈의 선행 저장 갱신과 충돌하지 않고 `armUndo(id, was, kids)`·`doUndo()`가 머리+하위 항목을 함께 복구하도록 수정(`?v=129` 18곳 갱신).
- **보스컷 입장 레벨 표 전수 교정(`index.html`, `c5_tab_dash.js`)**: `BOSS_GATE_FIX`에 `노말·하드·익스트림 스우`/`노말·하드 데미안` `Lv.190` 및 `루시드(220)·윌(235)·더스크(245)·진 힐라(250)·검은 마법사 하드(255)` 추가(보스 몬스터 레벨 210이 입장 게이트로 남던 결함 제거). `bossCutLabel`/`bossCutHtml`로 «스펙 충족»과 «입장 가능/Lv.N 필요» 분리 표기.
- **메카닉 아이콘 3종 & 코어 칸 안내(`c5_skill_icons.js`, `c5_tab_dash.js`)**: `벙커 쉘`·`개틀링 샷`·`어드밴스드 개틀링 샷` 32×32 실제 아이콘 추가 및 `메소 익스플로전/익스플로젼` 표기 별칭 통일, 6차 스킬 코어 칸(총 6칸 중 4칸 해금)과 장착 코어 개수 구분 및 «타일을 누르면» 용어 분리.

### 2. 입장 Lv.190 표기 · 시세 별칭 · 결정석 0/12 · 해방 두 기준 분리 (트랙 2)
- **입장 Lv.190 표기 및 용어 분리(`c5_calc.js`)**: `enterLvKr()` 한국어 보스명 입장 레벨 매핑 추가, 스우·데미안 팝오버에 «노멀·하드 모두 입장 Lv.190 — 보스 레벨 210과 다르게 본다» 명시, «미달성»을 «미선택»/«미격파»로 분리.
- **시세표 복합 별칭(`c5_calc.js`)**: `블랙 보조무기 상자`에 `노작·블랙보조노작·블랙보조상자` 별칭 추가 및 시세표 밖 안내줄(«노작(클린) 시세 기준», «크림슨 메카베리(이벤트 보상)») 신설로 0건 해소.
- **결정석 분모 & 해방 두 기준(`c5_calc.js`)**: `C5.crystals` 신설로 캐릭터 칩·육성·index 문구의 `0/0`을 `0/12 · 12칸 남음`으로 통일(12/12 소진 유지), 해방 계산기에서 `① 챌린저스 패스 기준(×3)`과 `② 현재 캐릭터 기준` 날짜를 이름표+이유와 함께 분리 표기.

### 3. 구간 해제 영속 · 예정 구간 잠금 · 일반 월드 목표 분리 · 메카닉 코어 (트랙 3)
- **구간 해제 공용·스코프 동시 기록(`c5_tab_rest.js`)**: 머리 체크 변경 시 공용·스코프 키를 같은 값으로 함께 쓰고 이벤트 전파를 유지해 `index.html` 되돌리기와 연동 및 새로고침 후 `0/4` 유지.
- **예정 구간(`soon`) 내부 항목 잠금(`c5_tab_rest.js`)**: `soon` 행을 `disabled` + `data-c5r-skip="1"`로 잠가 전역 진행도에서 제외하고 `syncCounters()` 자동 체크 차단(해당 주차 도래 시 자동 해제).
- **일반 월드 목표 루트·코인·힐데 게이트 제거(`c5_tab_rest.js`)**: 일반 월드에서 «지금 목표»/코인 칩/코인 합계/힐데 게이트를 숨기고 «보스 조합 참고 (챌린저스 티어별)»로 전환, 주차 카드 상단에 «챌린저스 패스 기준 일정» vs «현재 캐릭터 기준 일정» 구분 블록 추가.
- **메카닉 코어 개수 명시(`c5_jobs_p3.js`)**: 공식 1.2.422 대조 기준(6차 HEXA 13개·5차 강화 코어 6개·스킬 코어 4개)을 `remasterNote`에 명시하고 `메소 익스플로젼` 표기 통일.

## v128 (2026-12-17 18:50 KST · 뮤즈 v127 점검보고 P1 통합 수정 · 단독 새로고침 P0 0건 확인)

### 1. 수동배너 영속 · 일반 월드 일정 · 듀블 검색 · 아이콘 복구 (트랙 1)
- **수동입력 배너 닫기 새로고침 유지(`index.html`)**: `_MN_BANNER_OFF`를 캐릭터별 키(`ch5_mnb@<토큰>`)로 `sessionStorage` + `localStorage`에 저장해 새로고침 후에도 닫힘 유지(레벨·캐릭터 변경 시 재표시).
- **일반 월드/저레벨 일정(`c5_tab_dash.js`)**: Lv.255 미만은 `etaBlock` 날짜 대신 `Lv.255 해금` 표기, `libBlock` `done` 전 항상 `예상` 접두, 오늘 챙길 일 주간 보스 입장 레벨 게이트 적용 및 일반 월드 `패스 해당없음 ×1` 통일.
- **직업 별칭 검색 & 아이콘(`c5_tab_dash.js`, `c5_skill_icons.js`)**: `C5_JOB_ALIAS` 자동 동기화로 `듀블`/`나로`/`패파`/`섀도` 등 별칭 검색 지원, `살생유택`·`메탈아머 파운드리` 32×32 실제 아이콘 추가 및 `?v=128` 일괄 갱신.

### 2. 일반 월드 해방 강제 ×1 · 시세표 별칭 검색 (트랙 2)
- **일반 월드 해방 ×1 강제(`c5_calc.js`)**: `libPassAllowed()` 신설로 온보딩/저장 패스가 켜져 있어도 일반 월드는 1배 강제(`12/31` 오표기 제거, 패스 토글 잠금 + `패스 해당없음 ×1`), 상단 `① 현재 선택 기준` / `② 전체 하드 기준 참고` 분리 및 일반 월드 `×3` 비표기.
- **시세표 별칭(`c5_calc.js`)**: `시드링` 그룹 검색 및 `결정석`·`테라` 시세표 밖 안내줄 추가로 0건 해소.

### 3. 구간 해제 영속 저장 · 솔 야누스 지원 30 · 공식 표기 · 아이템 일반 월드 (트랙 3)
- **구간 완료 해제 즉시 반영·영속(`c5_tab_rest.js`)**: `setCk()`가 공용 키와 캐릭터 스코프 키(`ch5_ck_<토큰>__<id>`)를 함께 갱신·삭제해 해제 직후 진행도 즉시 반영 및 새로고침 후 완료 복원 방지.
- **공식 대조 보완(`c5_tab_rest.js`, `c5_tab_road.js`)**: `솔 야누스 지원 30레벨 (챌섭 전용 · 명의당 1캐릭 · 종료/리프 시 소멸)`과 `솔 야누스 스킬 강화권 (20레벨)` 별도 줄 분리, 메이린 입장 조건(챌섭·Lv.260+·미션 진행 중만) 명확화, 종료 리프 `3/18 점검 후 시작 ~ 3/31 23:59` 통일, 티어 하단 중복 보상 문구 정리, 일반 월드·에메랄드 여명 모순 제거.
- **메카닉 개틀링 샷 확인(`c5_jobs_p3.js`)**: 공홈 1.2.422(`update/817`) 대조 결과 `개틀링 샷`·`어드밴스드 개틀링 샷`은 삭제되지 않고 유지되어 V코어 6종 유지 및 안내 보완.

## v127 (2026-12-17 18:13 KST · 뮤즈 v126 점검보고 P1 통합 수정)

### 1. 일반 월드 현황판 · 수동배너 닫기 · 아수라 아이콘 · 어센트 안내 (트랙 1)
- **일반 월드 현황판 시즌 점수 제거(`c5_tab_dash.js`)**: `tierBlock`이 일반 월드(`c.generalWorld === true`)에서 `0 / 150,000` 점수 카드·바·레벨/보스 점수 칸을 그리지 않고 조기 반환하도록 수정(`"일반 월드 — 시즌 점수 없음 (티어 목표와 주간 예상 점수는 표시하지 않습니다.)"`). 해방 카드 `"이번 주 예상"` → `"이번 주 예상 흔적"`으로 명칭 명확화.
- **수동입력 배너 닫기(`index.html`)**: 헤더 `#shint`에 `44×44` 닫기 버튼(`#shintx`) 추가, 닫은 레벨 기억(`_MN_BANNER_OFF`)으로 다른 탭 잔존 방지(`switchTab`은 실제 탭 변경 시에만 정리).
- **스킬 아이콘 복구(`c5_skill_icons.js`)**: 256×256 빈 자리표시로 남아 있던 듀얼블레이더 `아수라 VI`·미하일 `샤이닝 크로스-어썰트 VI`·레테 `오버로드 : 이터널 게이즈` 아이콘을 실제 32×32 불투명 아이콘으로 교체(자리표시 0건).
- **어센트 안내 & CSS(`c5_tab_dash.js`, `index.html`)**: 어센트(240초) 운용 문구 통일(`6분 오리진 극딜에 맞춰 홀드 / 쿨마다 4·8·12분 / ③ 2분 극딜 제외`), `.c5d-tb`·`.mchip2` 44px 터치 타깃 복구 및 `?v=127` 일괄 갱신.

### 2. 해방 패스 OFF 라벨·계산 일치 · 근거 안내 (트랙 2)
- **해방 상단 라벨·값 동기화(`c5_calc.js`)**: `syncLibTopTexts()`가 패스 OFF/ON 여부에 따라 주간 7종·검은 마법사·합계 3줄 라벨을 `패스 OFF ×1` / `패스 ON ×3`으로 실시간 일치시키고, 하단 조건 줄(`현재 선택 기준` + `전원 하드 기준 참고`)을 분리.
- **현황판↔계산기 기준 안내(`c5_calc.js`)**: `libBasisNote()`(`C5._libBasisNote()`)로 현황판(캐릭터 실제 기록) vs 계산기(시뮬 설정) 차이 및 패스 불일치 시 안내 추가.

### 3. 섀도어 렌 스킬 혼입 제거 · 구간 해제 · 공식 표기 · 48직업 어센트 (트랙 3)
- **섀도어 1분 준극 수정(`c5_jobs_data.js`)**: `1분 준극 시퀀스`·`miniBurst`에 혼입된 렌 스킬(`분쇄 : 멸`·`절개 : 멸`)을 제거하고 `써든레이드 VI · 절개 · 암살 VI · 메소 익스플로젼 VI`로 교체(48직업 전수 스캔 혼입 0건).
- **구간 완료 체크 해제·진행도 즉시 반영(`c5_tab_rest.js`)**: `onDocChange`에 헤더 체크 해제 분기 추가(하위 체크 해제·`done` 제거·택1 기본 갈래 복귀) 및 `paintTopProgress()`(`CH5.progress()`) 즉시 호출.
- **공식 표기 & 어센트 48직업(`c5_tab_rest.js`, `c5_tab_road.js`, `c5_jobs_*.js`)**: `솔 야누스 스킬 강화권 (20레벨)` 공식 명칭 정정, `패스 ×3 (3/17 23:59까지)`·`~2027-03-17 23:59` 시각 명시, 48직업 어센트 설명 통일.

## v126 (2026-12-17 17:37 KST · 뮤즈 v125 점검보고 P0 0건·P1 11건 통합 수정)

### 1. 프리셋 P2/P3 · 환산 기준 구분 · 배너·수동입력·CSS (트랙 1 & 경계)
- **프리셋 P2/P3 문구 및 동일 장비 판정(`index.html`, `c5_tab_dash.js`)**: `specPresetLabel()`·등록 성공 힌트·`presetTag()` 3곳을 `C5_SPEC.sel()` → `spec().eq` 기준으로 통일해 P2/P3 선택 시에도 `P1 기준` 고정 표기를 제거. `presetSameGear()`로 프리셋 장비 지문이 P1과 같을 때 `"보스 세팅 P2 기준으로 정리했어요. P1과 장비가 같아 환산은 동일합니다."` 안내 출력.
- **환산 기준 구분(`index.html`, `c5_tab_dash.js`, `c5_calc.js`)**: 등록/수동 모달·현황판 카드에 `실제 장착 장비 + 내실 반영` vs `목표·대표 장비 미리보기` 기준 차이를 명시하고, 아이템 탭 상승분 라벨을 `장비 환산 +N (추정)`으로 개칭해 캐릭터 총 환산과 혼동되지 않도록 개선.
- **수동입력·배너 격리·CSS**: `paintBody()` 시 `syncManualUI(true)` 동기화(`_MN_WARN` 보존), `setErr()`/`state.errTab`로 오류 배너를 발생 탭에만 표시하고 탭 전환·조회·취소 시 초기화. `#go`/`#mbtn`/`#mjob` 44px 터치 타깃·작은 글자 하한(10~11px)·플로팅 하단 여백(`84px`) 보완 및 `?v=126` 일괄 갱신.

### 2. 해방 패스 조건 라벨 · 메이린 Lv.260 (트랙 2 & 경계)
- **해방 합계 라벨(`c5_calc.js`, `c5_tab_rest.js`)**: 상단 합계에 `주간+월간 합계 (패스 ON ×3 기준)` 및 `패스 ON ×3 기준(주간 1,410 / 검마 1,800 / 합계 3,210) · 패스 없음(주간 470 / 검마 600 / 합계 1,070)` 조건 병기.
- **메이린 Lv.260(`c5_calc.js`, `c5_goal.js`, `c5_tab_rest.js`)**: 보스 탭 타일, 티어 루트 예시, 목표 루트 카드(`scgrid`) 및 `master~challenger` 플랜에 `입장 Lv.260` + 챌린저스/아이템 버닝 조건 상시 표기.

### 3. 일반 월드 필터 · 체크 일치 · 마스터 루트 · 직업 주기 (트랙 3 & 경계)
- **일반 월드 필터(`c5_tab_road.js`, `c5_tab_rest.js`)**: 육성 탭 Lv.200 미만 카드·노드의 `테라 블링크` 제거(`사냥·테마던전으로 200까지`), 아이템 탭 일반 월드 STEP 머리말(`GW_STEP_HEAD`)·챌섭 전용 줄 접이식 분리, 보스 탭 해방 최단 `1/1` 날짜 제거.
- **구간 완료 체크 & 마스터 루트(`c5_tab_rest.js`)**: `stepOn`이 저장된 `i_stepN` 단독 플래그가 아닌 하위 전체 완료(`allDone`)에서만 파생되도록 수정(0/4와 체크 불일치 해소). 일반 월드 목표보다 낮은 루트를 `"마스터 루트 (목표보다 낮은 단계) — 현재 캐릭터 달성 여부는 별도로 확인하세요."`로 표기해 `"이미 달성"` 오표시 제거.
- **직업 극딜 주기(`c5_jobs_data.js`, `c5_jobs_p2.js`, `c5_tab_dash.js`)**: 섀도어 `연막탄` 150초(2.5분) 주기라 2분 극딜마다 돌지 않음을 명시, `c5_jobs_p2.js` 14직업 어센트 `(220초)` → `(240초)` 정정 및 공통 안내문의 어센트 4분(4·8·12분) 쿨 설명 보완.

## v125 (2026-12-17 17:03 KST · 뮤즈 v124 점검보고 3트랙 통합 수정)

### 1. 등록 유지 · 6차 코어/링크 · P2 라벨 · CSS (트랙 1)
- **등록 캐릭터 새로고침 유지(`index.html`)**: `setActiveChar()`로 쿠키(`name_at` 시각 포함)·IndexedDB·`localStorage(ch5c_active_v1)` 3곳에 동기 기록하고, `savedCharName()`이 가장 최신 시각의 이름을 우선 해석하도록 수정(등록 취소 경로 통일).
- **6차 코어/링크/루미너스 팁(`c5_tab_dash.js`, `c5_hero.js`)**: `hexaOrder` 라벨을 `추천 순서 N단계`로 통일하고 코어 개수와 단계 수 차이 설명 추가. 보스 링크 11/12 문구 단일화, 히어로 전용 링크 팁(루미너스 퍼미에이트·방무)을 타 직업에 노출하지 않도록 격리.
- **프리셋 P2 & CSS & 캐시**: `specPresetLabel()`이 계산 전에도 `c5_spec.sel()` 기준 `P2 기준` 동적 표기, 상단 버튼·푸터 44px 터치 타깃 및 8.5~9.5px 글자 상향, 캐시 `?v=125` 일괄 갱신.

### 2. 티어 계산기 독립 · 해방 HARD · 메이린/가엔슬 조건 (트랙 2 & 경계)
- **티어 계산기 독립(`c5_calc.js`, `c5_tab_rest.js`)**: `C5._cwBoardState(ctx)` 신설로 4번 탭 `boardBody()`/`ladderBody()`(내 현재 티어·사다리)가 계산기 프리셋·시뮬에 영향받지 않고 캐릭터 기록만 표시. 초기화 버튼을 "내 캐릭터 기록(현황판) 그대로" 복귀로 동작·설명 일치. 힐데 게이트 부족 사유 분리 및 `hsel` hoisting 버그 수정.
- **해방 계산기 & 입장 조건(`c5_calc.js`, `c5_goal.js`)**: 검은 마법사 `HARD 검은 마법사 1인 · +1,800`으로 라벨/수치 일치, 미격파 시 상단 합계(`syncLibTopTexts`) 즉시 갱신. 메이린(`Lv.260 필요 · 챌린저스/아이템 버닝 조건 · 코인 300 · +1,000점`)·가엔슬(`Lv.190`) 입장 조건 보완.

### 3. 마크업 수정 · 일반 월드 · 체크 승계 · 아이템 · 직업 (트랙 3)
- **`c5r-row` 마크업 수정(`c5_tab_rest.js:2590`)**: 닫히지 않은 `class="c5r-row` 따옴표를 닫아 `data-c5r-skip`/`data-c5r-pick`/`data-c5r-pickdef`가 실제 속성으로 동작(여명 택1 동시 완료 해소, 전역 진행도 `[data-c5r-skip]` 제외 실동작).
- **일반 월드 & 체크 승계(`c5_tab_road.js`, `c5_tab_rest.js`)**: 육성 탭 테라 블링크 카드 일반 월드 분기, 미래 레벨 구간 완료 잠금(`done = stored && !future`), 아이템 탭 Day 1 일반 월드 안내 카드·코인샵 접이식 분리. 아이템 머리 문구 `구매 순서 → 억당 효율` 일치.
- **직업(`c5_jobs_data.js`, `c5_jobs_p3.js`)**: 섀도어 `연막탄` 바인드 표기 제거(`바인드 — 에르다 노바`, 공식 4차 크피증/피감 설치기), 카인 오리진(선오리진)→극딜→바인드 순서 정렬.

## v124 (2026-12-17 16:30 KST · 뮤즈 v123 점검보고 3트랙 통합 수정)

### 1. 상태 오염 · 일반 월드 · 해방 날짜 · 메이린 · 환산/프리셋 (트랙 1 & 경계)
- **캐릭터 상태 오염 차단**: `isDerivedMirrorId()`로 자동 구간완료 체크 승계 차단, `migrateChecksTo`에 `ch5_ck_owner` 가드, `progress()`에서 `[data-c5r-skip]` 즉시 제외로 분모 변동(6/106 등) 차단. 이름 변경 시 `C5_SPEC.clear()`로 이전 캐릭터 환산 승계 차단, 등록 취소 시 이전 스펙·체크 복원.
- **일반 월드 가드**: 현황판 해방 패스 강제 OFF(`c.lib.pass=false`), 예상 카드 2칸 단순화(목표 Lv.285·그랜드마스터·주간 미션 셀 제거), "제네시스 패스 적용" 미표시.
- **해방 날짜 단일화**: `libEta()`가 설정 패스와 계산기 패스가 다르면 설정 패스로 재계산, 예상 카드 날짜를 `libEta().endDate`로 통일.
- **환산·프리셋 & 메이린 & 수동입력**: `specPresetLabel()`으로 실제 적용 프리셋 동적 표기, 미리보기 환산 구분 안내, `BOSS_GATE_FIX` + `CW_BOSS_LV` 메이린 입장 Lv.260(보스 Lv.235) 적용, 푸터 공식 링크 라벨 일치, 수동입력 `trim()`·Enter 문구·오류 토스트 충돌 정리, 제논 주스탯 3스탯 표기 통일. 캐시 `v=124`.

### 2. 일반 월드 코인/티어 · 해방 합계 · 여명 갈래 · 티어 배지 (트랙 2)
- **일반 월드 완전 차단**: 티어 계산기(`paintCw`)·시세 구매 추천·아이템 코인샵/티어/패스 줄 비활성화 및 일반 월드 안내로 교체.
- **해방 합계/날짜 일치**: 상단 합계 `주간 7종 1,410 / 검은 마법사 1,800 / 합계 3,210(패스 ON ×3)` 계산값 출력, 하드코딩 날짜 제거.
- **아이템·티어 P1**: 여명 기본 갈래 = 완작 구매(직작 생략) 및 동적 칩, 샤타/미라클 후보 없음 토글 아래 1줄 통합, 블랙 보조 노작 안내 구매 순서 아래 이동, 구간 완료 `allDone` 즉시 반영(저장은 사용자 조작 시) + `data-c5r-skip`, 티어 빈 레벨 기준·게이트 사유·입장 불가 Lv 배지·`placeholder="260~295"` 수정.

### 3. 48직업 극딜 잔여 · 닉네임 익스프레스 15:28 · 1.2.422 신규 (트랙 3)
- **1분 준극 장쿨 제거**: 9직업 13개 장쿨 스킬(캡틴 파이렛 플래그 120초 등) `miniBurst`에서 제거 + 팁 명시, 아란 바인드 제목 명확화. 섀도어 `무스펠 하임` 본인 3차 돌진기 유지, 메카닉 `remasterNote` 외 삭제 스킬 0건.
- **육성 1.2.422 반영**: 닉네임 익스프레스 **15:28 공홈 수정분**(1주일/90일 제한 삭제) 반영, 솔 야누스 지원(30레벨 미만)·루나 쁘띠 링크·**한계 수련(290+)** 신규 추가.

## v123 (2026-12-17 15:40 KST · 뮤즈 v122 점검보고 3트랙 통합 수정)

### 1. 캐릭터 격리 · 일반 월드 · 현황판 · 수동입력 · CSS (트랙 1)
- **새 캐릭터 설정 승계 차단**: 온보딩 공용 값을 기기의 첫 캐릭터에만 사용, 새 캐릭터는 패스 4종 OFF·기본 목표(gm285)로 등록 모달 표시. API가 잡은 대적자의 힘은 자동 ON 대신 안내로만 표시.
- **체크 격리**: `ch5_ck_owner` 도입 — 다른 탭이 공용 키에 쓴 체크를 현재 캐릭터 스코프로 접어 보존하고, 캐릭터 전환 시 승계 차단. 수동입력 초안·취소 시 스펙도 전환 시 복원/초기화.
- **일반 월드 누수 차단**: 현황판 티어 사다리·시즌 일정 카드 숨김, 설정·수동입력 모달에서 패스·목표 티어 제거.
- **현황판 P1**: 보스컷 실제 값/`계산 전`, `· 기준일` 표기, 심볼 헤더 아케인/그랜드 구분, 계산기 저장값 `pass`가 설정을 덮지 않게, 흔적 배율 통일(익스트림 검은 마법사 1,800), 해방 수치 `libEta` 단일화.
- **수동입력**: 소수 힌트 문구·동작 일치, 저장 후 경고/미저장 문구 정리.
- **공식·CSS**: 푸터 `update/818`·`817` 추가, 티어 사다리 44px(모바일 2줄), 플로팅 44px, 작은 회색 글자 11~12px. 캐시 `v=123`.

### 2. 해방 독립 · 대적자 게이트 · 코인 총량 · 시세표 · 아이템 (트랙 2 & 경계)
- **해방 계산기 캐릭터 독립**: 주인 없는 옛 키 승계 차단(스코프 키 우선, 공용 키는 `__owner` 일치 시에만), 미등록 시 미저장.
- **티어 계산기**: `최초의 대적자`(입장 Lv.270) 게이트 추가, 게이트 막힘 시 다음 티어가 잠긴 티어를 건너뛰지 않고 막힌 티어를 안내, 중간 난이도 ✓·단계 표기, 하한 클램프(260)·휠 스크롤 차단·placeholder `260~295` 잘림 수정.
- **코인 총량 단일화**: 일반 코인 획득 `81,100 = 레벨+보스 46,200 + 주간·시즌 미션 최대 34,900`, 상급 코인 `250`(620은 전 보스 이론값)으로 통일(`87,000`/`121,900` 제거). 일반 월드 코인샵 잠금.
- **시세표·주차·아이템 P1**: `"여명"` 4부위 별칭·`"블랙 보조"` 시세표 밖 안내줄 추가, `5주차(01/14~01/20)` 빈 구간 보강, 여명 택1 기본 갈래(직작)·구간 완료가 선택/구매금지 줄 미체크·진행도 분모 100% 도달 가능·샤타/미라클 방향 문구·추천 4~5순위 보강.

### 3. 48직업 극딜 · 육성 로드맵 (트랙 3)
- **② 마지막 `1분 준극딜` 단계 48직업 전수 제거**: 방금 쓴 스킬 재시전 구조 해소, 핵심 안내는 실전 팁 마지막 항목으로 이동.
- **①↔② 이중 시전·2분 복제·장쿨 혼입 제거**: ② 중복 단계(소울 컨트랙트 14직업 등 21곳) 제거, ① 공용 시퀀스 29직업 병합·제로 2분 쉐도우 레인 제거, ④ 아크/에반 120초 스킬 제거(48직업 miniBurst 90초+ 0건).
- **바인드·스킬 보강**: 바인드 단계 누락 11직업 보강, 48직업 `바인드 — ` 통일, 제로 `keySkills.bind` 리미트 브레이크 정정, 호영 `선기 : 극대 분신난무` 추가.
- **육성 로드맵**: 일반 월드 Lv.280~284 `<b>` 이스케이프 및 챌섭 문구 누수 차단(`테라·하이퍼 블링크` 공식 명칭 유지).

## v122 (2026-12-17 15:00 KST · 뮤즈 v121 점검보고 3트랙 통합 수정)

### 1. API 새로고침 보호 · 보스 입장 레벨 · 수동입력 · CSS (트랙 1 & 경계)
- **API 새로고침 보호**: `query()`에서 `seedCharPrefs` 호출을 새 캐릭터 등록 경로로만 제한해, API 새로고침이 수동 레벨·패스·목표를 덮어쓰지 않도록 차단. `parseManualLv()`로 정수 1~300만 인정.
- **보스 입장 레벨 공식화**: `BOSS_GATE_FIX`에 `노말·하드·카오스 듄켈(255)`·`카오스 가엔슬(190)` 추가, 몬스터 레벨(`b.bossLv`)과 입장 레벨(`b.gateLv`) 분리.
- **수동입력 모달**: 빈 레벨 안내, 소수 입력(`260.5`) 저장 차단 및 닫기/새로고침 시 복원, ✕·바탕·Esc 닫기 통일 및 미저장 변경 폐기 안내.
- **극딜·링크·코어·하이퍼스탯·UI**: ③ 2분 극딜 칩에서 `1분 준극딜` 제외, 링크 대체 후보에서 기존 목록 중복 제거, 코어 개수 `'N개 코어'` 표기 통일, 하이퍼스탯 전체 스펙 연동 및 챌린저스 아티팩트 분리, 44px 터치 타깃·가로 스크롤 힌트·보조 글자 명암 개선. 캐시 버전 `v=122`.

### 2. 해방 계산기 · 티어 계산기 입장 레벨 · 코인 · 시세표 (트랙 2)
- **해방 계산기 상태 오염 차단**: `__owner` 캐릭터 스코프 검증 및 `Lv.200 미만` 가드로 신규/저레벨 캐릭터에 이전 보유 흔적(1,950)·날짜가 승계되지 않도록 차단.
- **미격파/보유 분리**: `clearedDiff` 분리로 「미격파」 선택 시 주간 계획만 0으로 두고 이미 격파한 보유 흔적은 유지. 자동 보유 식 두 줄 분리 및 최대값 표기.
- **티어 계산기 입장 레벨**: 목표 레벨에서 입장 불가 보스를 점수·코인 합산에서 제외, 힐데 게이트에도 입장 레벨 조건(`Lv.270/280/285`) 반영.
- **코인·시세표·샤타포스**: 에메랄드 루트 상급 코인 0 안내 및 일반 코인 부족 경고, 에테르넬 `35칸 · 매물 149건` 분리, 시세 검색 `[data-nm]` 집계, 샤타포스·미라클 무후보 사유 실제 조건별 표시.

### 3. 육성 수치 · 일반 월드 · 공식 추가 · 48직업 극딜 (트랙 3)
- **일반 월드 육성 필터**: `buildGwNodes()`로 일반 월드 캐릭터는 사냥터·레벨·심볼만 노출(챌섭 전용 STEP·캘린더·배너 숨김).
- **상급 EXP·사우나·부스터·비약**: 상급 EXP 무료(`95,800`) vs EXP 패스(`101,800`, 패스분 `8,200` + 서플라이 `93,600`) 분리, 사우나 패스(2~14장)와 코인샵(30장) 분리, 4배·부스터 총량/수령 시점 분리, `200~269/279` 비약 수령 시점 사용 불가 정정.
- **아이템 탭 & 공식 추가**: 구간 완료 체크↔하위 진행도 양방향 동기화, 여명 완작/직작 택1, 마깃안 힐데 게이트(2/19~) 통일, 길드 아레나(12/24~3/17)·크리스마스(~12/31)·티어 보상 기한 분리, 메카닉 1.2.422 안내.
- **48직업 극딜**: ①② 이중 시전 문구 215건·설명 32건 정리, 아크 1분 준극에서 120초 스킬 제거.

## v121 (2026-12-17 14:15 KST · 뮤즈 v120 점검보고 3트랙 통합 수정)

### 1. 상태 격리 · 일반 월드 · 수동입력 · UI (트랙 1 & 경계)
- **새로고침 시 캐릭터 복귀 해결**: 활성 캐릭터 포인터를 `savedCharName()`(`ch5d_name` 우선)으로 통일, 최근 6명 스냅샷 목록(`ch5c_chars_v2`) 추가 및 캐릭터 간 패스·목표·체크 승계 차단.
- **일반 월드 필터 정합**: 일반 월드 캐릭터에서 보약 SP 카드 숨김·진행도 분모(`r_pot_*`) 제외, 육성 도핑 `챌섭 1.5배` OFF, 아이템 탭 상단 일반 월드 전용 안내 배너 추가.
- **시드링 문구·수동입력 모달**: 46직업 `"시드링 미보유 — 보유하면 ①에 넣어"` 모순 문구 제거 후 표준 문구 통일, `Esc` 닫기 동기화, 음수 입력 경고 후 차단, `Enter` 레벨만 적용, `레벨 해제` 범위 명시, 제네시스 PLUS 자동 동반.
- **UI·문구·오류 보정**: 시즌 일정 카드 시각 비교 동적 표기(`시즌5 진행 중 — 다음 일정은 12/24(목) 주간 초기화`), 보약 카드 `기록 없음` 형식, D.Va 아이콘 `xmlns` 복구, 터치 타깃 44px·가로 넘침 보완, 결정석 `weekly_limit || 12` 폴백, 보스컷 입장 레벨 공식값(`자쿰 90·파풀 135·매그 175·가엔슬 190`) 반영, 미래 STEP 체크 해제 허용.

### 2. 해방 · 티어 루트 · 샤타포스 · 시세표 (트랙 2)
- **해방 계산기**: `「미격파 0」` 무반응 수정(`diffSet: true`), 캐릭터별 스코프 격리 및 `c5_tab_dash` 연동 통일, 옛 `held` 부활 제거, 날짜 5개 탭 단일 출처화.
- **티어 루트 입장 레벨 & 계산기**: 공식 입장 레벨 표(`CW_BOSS_LV` — 듄켈 255·가엔슬 190·힐데 270/280/285 등) 반영 및 대체 재계산, 게이트 첫 막힌 티어 순차 안내, 잠긴 게이지 99%, `"목표 티어 루트"` 표기, 새로고침 상태 유지.
- **샤타포스·미라클·Lv.200 미만·시세표**: 목표별 상한 필터(`sfGoalCap`, 에메랄드~그마 18성 / 챌린저 22성·에테르넬), 등록 캐릭터 미라클 오분기 수정, Lv.200 미만 환산·억당 효율 숨김, 시세표 검색창 표 밖 분리 및 0건 안내, 보조무기 스펙 문구 통일.

### 3. 보약 기간 · 48직업 극딜 · 공식 대조 (트랙 3)
- **보약 기간 모순 해소**: 8주 200SP 공식 마감(`2027-02-17 23:59` · 효과 `2/24` · 8주차 `2/4~2/17`)으로 `1/17` 오표기 전면 정정.
- **48직업 극딜 정리**: ① 시퀀스 시드링 포함·② 별도 시드링 단계 없음 구조 유지, 48직업 `1분 준극` 3곳 목록 100% 통일, ①② 이중 시전 문구 정리(240개 단계).
- **아이템·코인·공식 대조**: 마깃안·거공 시점 힐데 게이트(2/19~)로 통일, 여명 완작/직작 분기, 체크 분모 변동 방지(`data-c5r-auto`), 코인 총량·택1·미공개 제외 명시, 챌섭 1.5배 `[챌린저스 비기너]` 정정, 챌린저스 4월드 구분·도착지·랭킹 분리, 골드리치 일일 첫 응모·저금통 일 3회 정정, 에픽 던전 4배 근거 없는 문구 제거, 블루베리/메카베리 범위 정정, 도전자 장비 마감 `5/26`, 카르마 마감 4종 분리, `솔 야누스 20~30레벨` 정정.
- 캐시 버전 `v=121`.

## v120 (2026-12-17 13:30 KST · 48직업 ① 시퀀스 시드링 재포함 · ② 시드링 단독 단계 제거)

### 1. 전 직업 ① 극딜 시퀀스에 시드링 재포함
- **① 시퀀스 시드링 복원**: 48직업 `sequences`(①)의 6분·2분 시퀀스에 시드링(`리스트레인트 링`)을 다시 포함했습니다. v119에서 제거된 `링 액티베이션`·`리스트레인트 링`을 `sequence` 레거시 목록과 함께 복원했고, 1분 준극 시퀀스에는 넣지 않습니다.
- **② burst 시드링 단독 단계 제거**: 48직업 `burst`(②)에서 `① 시드링 15초 — 바인드·오리진을 그 안에`(모험가 15직업)·`리스트레인트 링 (시드링 · 20초)`(시그너스·영웅 등)·`리스트레인트 링 (시드링)` 단계를 빼고 단계 번호를 1부터 다시 이어 붙였습니다. ① 시퀀스 발동으로 시드링이 이미 함께 켜진다는 전제로 설명 문구도 정리했습니다(히어로·아크메이지 불독/썬콜·윈드브레이커·메르세데스·팬텀·은월·소울마스터·레테 등).
- **아델·레테·메카닉 확인**: 아델은 ① 시퀀스에 리스트레인트 링을 추가하고 시퀀스 단계 설명을 유지, 레테는 시드링 단독 단계를 빼고 아즈라스 안내를 10단계로 수정, 메카닉은 ① 시퀀스에 리스트레인트 링을 복원했습니다.

### 2. 트랙 1 안내문 일치
- **①·② 안내문 수정**: `c5_tab_dash.js`의 극딜 순서 안내문과 히어로 카드 문구를 "① 시퀀스에 시드링(링 액티베이션)이 포함되어 1키로 함께 발동하고, 오리진·어센트 등 6차 스킬은 ②·③에서 이어서 사용"하는 취지로 고쳤습니다.
- 캐시 버전 `v=120`.

# 챌린저스 가이드 패치노트

## v119 (2026-12-17 13:15 KST · 뮤즈 v118 점검보고 + 스타포스 효율 + API 점검시간 수정)

### 1. API 점검 시간 팝업 & 캐릭터 상태 격리 · 진행도 수정
- **API 점검 시간 수정**: `2026-12-17` Open API 점검 창을 게임 정기점검(`03:00~09:00`)과 구분해 실제 Open API 점검 시간(`06:00~13:00`)으로 6개 파일 일괄 교정. 서버 `d.windows` 동기화 로직 정리.
- **캐릭터 정체성 혼합 방지**: 닉네임 조회 실패 시 입력칸·본문·메모가 엇갈리던 문제 차단(실패 시 이전 캐릭터로 복귀, 조회 중 `.loadb` 배너 및 전환 잠금). 수동 직업 선택이 API 캐릭터 카드를 덮어쓰지 않고 별도 칩으로만 표시.
- **수동입력 직업 유실 & 진행도**: 패스/목표 변경 시 선택 중이던 직업(`maccDraft.job`) 유지 및 새로고침 보존. 클릭 1회=+1 고정, 지난 마감 STEP이 완료(`done`)로 집계되던 오류 수정(`past`), 20초 `↩ 되돌리기` 신설.

### 2. 스타포스 직작 효율 · 해방 계산기 · 티어 계산기 · 목표 갈래 수정
- **21→22성 환산 과대 계산 수정**: `21→22성` 직작 시 18→22성 상승분(`2,050`)을 그대로 쓰던 버그를 성 구간별 차등 합산(`sfStarRangeGain`)으로 수정. 이미 18성 이상 착용 중인 동일 아이템(예: 21성 마깃안)은 새 완작 구매 후보에서 제외해 중복 추천 해소.
- **해방 흔적 단일 출처화**: 보유 흔적 선반영(4주/미격파 검마 1,800) 제거, 주 가정 경과 주 수 상한, 매월 1일 검마 반영 및 패스 종료 후 배율(`1배`) 정상화.
- **목표·아이템 갈래 & 티어 계산기**: 마스터 목표 `Lv.282` 통일, 여명 완작 vs 직작(`buycraft`) 분리, 마깃안(그마 18성 유닉)·거공(칠흑 4셋 조건)·파풀마(선택) 충돌 정리. 티어 계산기 툴팁 재클릭 해제 방지·별칭 검색(마깃안·가엔링 등)·에테르넬 150종 복원.

### 3. 육성·아이템 탭 `1.2.422` 최신화 · 직업 극딜 시퀀스 · 모바일 CSS
- **전 직업 ①/② 재발동 충돌 해소**: 48직업 `sequences`(①)에서 시드링·6차 스킬 코어 215건을 분리하고, ②의 시드링 단계를 재발동이 아닌 `① 시드링 15초 — 바인드·오리진을 그 안에` 안내로 통일. 레테 ①↔② 일치, 메카닉 `봄버 타임` 단계 및 `1.2.422` 6차 코어 표 최신화(`hexaStale` 해제).
- **육성·아이템 탭 최신화**: 패스 6종(주간 성장·아티팩트 패스 추가), 리프 조건, 길드 아레나 5건 캘린더, VIP 사우나 최대 44장(무료 32장), 링크 11/12 대체 후보, 일반 월드 안내 배너, 모바일 터치 타깃 44px 및 가로 넘침 제거.

## v118 (2026-12-17 09:38 KST · 본섭 1.2.422 반영)

### 1. 본섭 1.2.422 업데이트 & 공식 직링크 반영
- **공식 직링크 전면 교체**: 기존 목록 URL을 공홈 본섭 `update/819`·`818`·`817`, 공지 `150611`·`150613`, 이벤트 상세 `1449`~`1410`(23종) 직링크로 교체했습니다.
- **메카닉 리마스터 (`1.2.422`) 반영**: 신규 스킬(`인센디어리 샷`, `벙커 쉘`, `플랭커 : B-27`, `메카 엔지니어링`, `로봇 팩토리 : RM1 리트로핏`, `풀 스로틀`, `프론트라인 포트리스`), 삭제 스킬(`RM7`, `메탈아머 : 탱크`, `매시브 파이어 : SPLASH`, `마그네틱 필드`, `워머신 : 타이탄`, `로켓 펀치`, `로봇 트랜지션 : CB-P1`), 5·6차 코강 및 극딜·준극딜 시퀀스를 본섭 기준으로 최신화했습니다.
- **본섭 패치 변경점**: 노멀 메이린 하향(`Lv.270→235`, `HP -92.4%`, `데스카운트 5→10`), 제네시스 해방 미션(반 레온·아카이럼·매그너스) 무기/보조 외 장비 제한 삭제, 아르크스·오디움·도원경 일퀘 심볼 30개, 크리스마스를 기다리며(`12/17~12/30`), 워밍업 챌린지 종료일(`~2027-03-17`), 골드리치 비밀금고 히든미션(금고 손잡이 100회)을 반영했습니다.

### 2. P0 버그 수정 (해방 계산기 · 상태 격리 · 시드링 · 상급 코인)
- **해방 계산기 연도·날짜·12월 검마 수정**: `<input type=date>` 부분 입력(`0002`/`1902년`) 방어 및 파서 보강, 화면·요약·아이템 탭 해방일 단일 소스(`libResult`) 통일, 자동 보유 계산에 12월 검은 마법사(1,800) 포함 및 일정 이중 계산 차단, 수동/자동 모드 전환 시 값 소실 방지.
- **캐릭터 상태 격리 · 수동입력 · 진행도**: 직업만 수동선택 시 `Lv.—`로 깨지던 버그 수정, 캐릭터 전환 시 체크·패스·목표 승계 차단, 진행도 분모 고정, 수동입력 `적용`/`완료`/`Enter`/선행 `0` 지원 및 `메카닉/메커닉` 중복 제거.
- **시드링 · 여명/보조 · 상급 코인**: 실버 1만점 무료 특수반지 선택권 반영(22억 구매 필수 모순 제거), 여명·보조 완작 vs 직작 이중 지출 구분 명확화, 상급 코인 수학 문구(`1~4순위 170개 / 잔여 450개 = 불꽃 300 + 사우나 150`) 교정.

### 3. P1 · UI/UX · 텍스트 정리
- **전 직업 극딜 시드링 통합**: 6분·2분 극딜 시퀀스 내부로 리스트레인트 링을 통합하고 별도 스텝을 정리했습니다.
- **티어 계산기 & 시세표**: 레벨 입력 즉시 반영(280ms 디바운스), 팝업 `Esc` 닫기, 사다리 티어명·쉼표·소수 절삭 안내, 시세표 검색·결측 범례·1순위 보조무기 행 고정, `api.itemprice.kr` 최신 시세(마깃안 18성 유닉 1건 표본 주의 포함) 재검증.
- **문구 · 캘린더 · 모바일 여백**: 티어 보상 문단, 육성/아이템 상단 안내, 보약 5줄 요약(`09:00 오픈 후 사냥 획득`), 크림슨 마감(`12/30 23:59` · 만료 `12/31 02:00` 및 STEP 2 이동), STEP 3 기간(`12/31~1/20`), 마감 캘린더 `+1` 범례·지난 마감 `마감` 칩·주차 칩 이동, 잔여 `"한도 소진"`·`"결정석 수익 계산기"` 문구 제거, `v=118` 캐시 버전 및 모바일 터치 타깃 보완.
