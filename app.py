"""챌섭 시즌5 로드맵 & 보상 — 백엔드 (넥슨 오픈 API 프록시)

GET /api/load                 앱이 열릴 때 한 번 — 시즌 정보(가벼운 값만)
GET /api/char?name=<닉네임>    캐릭터 요약: basic · item-equipment · symbol · stat · hexa · ability
GET /api/img?url=<url>        넥슨 이미지 프록시(캐릭터 전신 · 심볼 아이콘) — open.api.nexon.com 만 허용
GET /api/price                실시간 경매장 시세 — 메이플증권(mitemprice.kr) 서버 fetch·파싱
                              (프런트 「🔄 현재 시세 불러오기」 버튼을 눌렀을 때만 호출)

★ 32차 사용자 지시(2026-12-16) — "현재 장착(사냥) 세팅 말고 보스 세팅으로만 출력":
   장비는 `item_equipment`(현재 장착)를 쓰지 않아요. 저장 프리셋 1~3 중
   메획·아획·경험치·일반몬스터 줄이 없는 쪽 → 스펙 점수 최대 쪽을 골라(items) 내려주고,
   프리셋이 하나도 없을 때만 현재 장착으로 최소 폴백해요.
   채점식은 mini-apps/dakko-spec/app.py 의 _eq_metrics·_eq_score·_farm_items·_pick_boss 포팅.

요청마다 프로세스가 새로 뜨므로 캐시는 DATA_DIR 디스크에 남겨요.

★ 36차(2026-12-16 사용자 지시 "전 직업 + 1~4차 하위 전직에서도 스킬 이미지·육성 정보가 뜨게"):
   `character/skill` 을 4차·하이퍼(액티브)까지 호출해 skill_icons 맵에 모두 담아요.
   프런트(c5_tab_dash.js)는 하위 전직명을 최종 직업으로 매핑해 c5_jobs_data.js 류 데이터를 써요.
   하이퍼 **패시브**는 자동 지급이라 카드도 호출도 넣지 않는다(사용자 지시).
"""
from concurrent.futures import ThreadPoolExecutor
import hashlib
import html as _html
import json
import threading
import math
import os
import re
import time
import urllib.parse

import requests
from requests.adapters import HTTPAdapter
from flask import Flask, jsonify, request, Response

NEXON_KEY = (
    "live_0b51a8f2e2ba66cc9929639a59e013348caf7bb39e5128c30b85e93250766a6e"
    "9fb6017f155e789f55281d7b576931b6"
)

CACHE_VER = "ch5-v18"         # v269: soul_name 정규화(…의) · cut 0 유지 · v215: 프리셋 2·3 빈 칭호 → 1번 프리셋 칭호 연동 · v198: guild_skill 에 guild_noblesse_skill 4종 패시브 합침 · v186: 칭호 만료 일시(date_option_expire·date_expire) 포함
CACHE_TTL = int(os.environ.get("CH5_CACHE_TTL", "900"))
DATA_DIR = os.environ.get("DATA_DIR") or os.getcwd()

app = Flask(__name__)
try:
    app.json.ensure_ascii = False          # 한글을 \uXXXX 로 부풀리지 않는다
except Exception:
    app.config["JSON_AS_ASCII"] = False

SESSION = requests.Session()
_adapter = HTTPAdapter(pool_connections=16, pool_maxsize=16)
SESSION.mount("https://", _adapter)

ALLOWED_IMG = ("https://open.api.nexon.com/",)


# ── 디스크 캐시 ─────────────────────────────────────────────
def _path(key):
    h = hashlib.sha1((CACHE_VER + "|" + key).encode("utf-8")).hexdigest()[:16]
    return os.path.join(DATA_DIR, "cache_" + h + ".json")


def _user_key(k):
    """앱이 보낸 넥슨 API 키(선택) — 없으면 빈 문자열."""
    k = (k or "").strip()
    # 넥슨 키는 64자리 hex — 형식이 아니면 무시한다(오타·주입 방지)
    if len(k) < 32 or len(k) > 100:
        return ""
    return k


def _cache_ns(name, key):
    """캐시 키에 사용자 키 지문을 붙인다 — 남의 캐릭터 캐시를 물려받지 않게."""
    k = _user_key(key)
    if not k:
        return name
    return "u%s|%s" % (hashlib.sha1(k.encode("utf-8")).hexdigest()[:10], name)


def _cget(key, ttl=None):
    try:
        with open(_path(key), encoding="utf-8") as f:
            obj = json.load(f)
    except Exception:
        return None
    if obj.get("v") != CACHE_VER:
        return None
    life = CACHE_TTL if ttl is None else ttl
    if time.time() - float(obj.get("ts") or 0) > life:
        return None
    return obj.get("payload")


# v263 — 최적화 5종 프리셋 자동 선택용 요약(유니온 점령 · 어빌리티 · 장비 잠재 줄 합계)
def _ps_counters(lines):
    c = {"boss": 0, "ignore": 0, "cd": 0, "atkPct": 0, "statPct": 0, "drop": 0, "meso": 0, "exp": 0, "normal": 0}
    pats = [
        (r"보스\s*몬스터[^+]*?\+\s*([\d.]+)%", "boss"),
        (r"방어율\s*무시\s*\+?\s*([\d.]+)%", "ignore"),
        (r"크리티컬\s*데미지\s*\+?\s*([\d.]+)%", "cd"),
        (r"(?:공격력|마력)\s*\+?\s*([\d.]+)%", "atkPct"),
        (r"(?:STR|DEX|INT|LUK|올스탯)\s*\+?\s*([\d.]+)%", "statPct"),
        (r"아이템\s*드롭률\s*\+?\s*([\d.]+)%", "drop"),
        (r"메소\s*획득량\s*\+?\s*([\d.]+)%", "meso"),
        (r"경험치\s*\+?\s*([\d.]+)%", "exp"),
        (r"일반\s*몬스터[^+]*?\+\s*([\d.]+)%", "normal"),
    ]
    for ln in lines:
        t = str(ln or "")
        for pat, key in pats:
            for m in re.finditer(pat, t):
                try:
                    c[key] += float(m.group(1))
                except Exception:
                    pass
    for k in c:
        c[k] = int(c[k]) if float(c[k]).is_integer() else round(c[k], 2)
    return c


def _item_preset_counters(items):
    lines = []
    for it in (items or []):
        if not isinstance(it, dict):
            continue
        for k in ("p1", "p2", "p3", "q1", "q2", "q3"):
            if it.get(k):
                lines.append(it.get(k))
    c = _ps_counters(lines)
    c["n"] = len(items or [])
    return c


def _cput(key, payload):
    p = _path(key)
    tmp = p + ".%d.tmp" % os.getpid()
    try:
        with open(tmp, "w", encoding="utf-8") as f:
            json.dump({"v": CACHE_VER, "ts": time.time(), "payload": payload},
                      f, ensure_ascii=False)
        os.replace(tmp, p)
    except Exception:
        try:
            os.remove(tmp)
        except Exception:
            pass


# ── 넥슨 오픈 API ────────────────────────────────────────────
# 35차(2026-12-16 사용자 지시 "api점검이면 점검이라고 안내 팝업도 띄우고"):
#   실패를 그냥 {} 로 삼키지 않고 **상태코드 · 에러코드**를 프런트까지 올려요.
#   프런트는 maintenance=true(또는 err_code/HTTP 503) 면 「점검 중」 팝업을 띄워요.
MAINT_CODES = ("OPENAPI00010", "OPENAPI00011")
MAINT_HTTP = (500, 502, 503, 504)
MAINT_RX = re.compile(r"점검|maintenance|service\s*unavailable", re.I)
# 예정 점검 창(KST) — 프런트도 같은 값을 /api/load 로 받아 써요.
#   · 여기는 **넥슨 오픈 API 점검** 시간이어요. 게임 정기점검(12/17 03:00~09:00)과 다르다
#     — 게임은 09:00 에 열렸지만 오픈 API 는 06:00~13:00 점검이라 그 사이 조회가 실패해요.
MAINT_WINDOWS = [
    {"date": "2026-12-17", "from": "06:00", "to": "13:00",
     "label": "12/17(목) 넥슨 오픈 API 점검 · 게임 정기점검(03:00~09:00)과 별개"},
]


def _kst_now():
    from datetime import datetime, timedelta, timezone
    return datetime.now(timezone(timedelta(hours=9)))


def _in_maint_window():
    """지금이 예정된 API 점검 시간대(한국 시간) 안인가."""
    try:
        n = _kst_now()
        ymd = n.strftime("%Y-%m-%d")
        hm = n.strftime("%H:%M")
        for w in MAINT_WINDOWS:
            if w.get("date") == ymd and str(w.get("from")) <= hm < str(w.get("to")):
                return w
    except Exception:
        return None
    return None


def _maint(meta):
    """nx() 가 남긴 실패 정보 → 프런트가 쓸 점검 여부 묶음."""
    m = meta or {}
    code = str(m.get("code") or "")
    status = int(m.get("status") or 0)
    msg = str(m.get("message") or "")
    win = _in_maint_window()
    hit = (code in MAINT_CODES) or (status in MAINT_HTTP) or bool(MAINT_RX.search(msg))
    return {
        "maintenance": bool(hit or (win and status)),
        "err_code": code,
        "status": status,
        "message": msg,
        "window": win or None,
        "windows": MAINT_WINDOWS,
    }


def nx(path, timeout=6.0, meta=None, key=None):
    """넥슨 오픈 API 호출.

    · key 가 오면 **그 사용자 키**를 쓴다(앱에서 입력한 키). 없으면 서버 기본 키.
    · 키는 어디에도 저장하지 않는다 — 요청마다 헤더로만 써요.
    """
    url = "https://open.api.nexon.com/maplestory/v1/" + path
    use_key = (key or "").strip() or NEXON_KEY
    last = None
    for attempt in range(3):
        try:
            r = SESSION.get(url, headers={"x-nxopen-api-key": use_key}, timeout=timeout)
        except Exception as e:
            last = {"status": 0, "code": "", "message": str(e)[:120]}
            time.sleep(0.2 * (attempt + 1))
            continue
        if r.status_code == 200:
            try:
                return r.json()
            except Exception:
                return {}
        code, msg = "", ""
        try:
            j = r.json() or {}
            err = j.get("error") if isinstance(j.get("error"), dict) else {}
            code = str(err.get("name") or j.get("name") or "")
            msg = str(err.get("message") or j.get("message") or "")
        except Exception:
            code, msg = "", (r.text or "")[:120]
        last = {"status": r.status_code, "code": code, "message": msg}
        if r.status_code in (429, 500, 502, 503, 504):
            time.sleep(0.3 * (attempt + 1))
            continue
        break
    if meta is not None and last:
        meta.update(last)
    return {}


def _int(v, default=0):
    try:
        return int(float(v))
    except Exception:
        return default


# ── 넥슨 API 응답을 안전하게 다루는 헬퍼 (36차) ────────────────────────
#   · 같은 필드가 어떤 응답에서는 리스트, 어떤 응답에서는 단일 객체로 와요.
#     (예: character/link-skill 의 character_owned_link_skill → dict)
#   · 그대로 for 문에 넣으면 s 가 키 문자열(str)이 되어 .get() 에서 500 이 나요.
def _dict(v):
    """dict 가 아니면 빈 dict."""
    return v if isinstance(v, dict) else {}


def _rows(v):
    """리스트/dict 어느 쪽이 와도 「dict 만 담은 리스트」로."""
    if isinstance(v, dict):
        return [v]
    if isinstance(v, list):
        return [x for x in v if isinstance(x, dict)]
    return []


def _parse_hexa_stat(src):
    """v173 — 넥슨 character/hexamatrix-stat → 헥사스탯 코어 1~4의 개방·등급·주·보조 스탯 레벨."""
    h = _dict(src)
    core_keys = ("character_hexa_stat_core", "character_hexa_stat_core_2",
                 "character_hexa_stat_core_3", "character_hexa_stat_core_4")
    cores, opened, level_sum = [], [], 0
    for no in (1, 2, 3, 4):
        main_lv = sub1 = sub2 = grade = 0
        mn = s1 = s2 = ""
        for r in _rows(h.get(core_keys[no - 1])):
            lv = _int(r.get("main_stat_level"))
            l1 = _int(r.get("sub_stat_level_1"))
            l2 = _int(r.get("sub_stat_level_2"))
            g = _int(r.get("stat_grade"))
            if lv + l1 + l2 + g > main_lv + sub1 + sub2 + grade:
                main_lv, sub1, sub2, grade = lv, l1, l2, g
                mn = str(r.get("main_stat_name") or "").strip()
                s1 = str(r.get("sub_stat_name_1") or "").strip()
                s2 = str(r.get("sub_stat_name_2") or "").strip()
        ssum = main_lv + sub1 + sub2
        is_open = grade > 0 or ssum > 0
        if is_open:
            opened.append(no)
            level_sum += ssum
        cores.append({"no": no, "open": is_open, "grade": grade,
                      "main": {"name": mn, "lv": main_lv}, "sub1": {"name": s1, "lv": sub1},
                      "sub2": {"name": s2, "lv": sub2}, "level_sum": ssum})
    return {"cores": cores, "open": opened, "open_count": len(opened), "level_sum": level_sum}


# ════════════════════════════════════════════════════════════════════════
# 보스 세팅 프리셋 채점 (dakko-spec/app.py 32차 로직 포팅)
#   · 후보는 오직 저장 프리셋(item_equipment_preset_1~3)뿐 — 현재 장착 배제
#   · 프리셋 번호 고정 없음: 메획·아획·경험치·일반몬스터 줄이 적은 쪽 →
#     스펙 점수(boss·dmg·크뎀·방무·공·주스탯) 최대 쪽. 순서가 바뀌어도 결과 동일.
# ════════════════════════════════════════════════════════════════════════
FARM_EQ_TXT = re.compile(r"메소\s*획득량|아이템\s*드롭률|경험치|일반\s*몬스터")

_PL_RULES = [
    ("boss", re.compile(r"보스 몬스터\s*(?:공격 시\s*)?데미지\s*\+?\s*([\d.]+)\s*%")),
    ("atkPct", re.compile(r"^공격력\s*\+([\d.]+)%")),
    ("atk", re.compile(r"^공격력\s*\+([\d.]+)$")),
    ("atkPct", re.compile(r"^마력\s*\+([\d.]+)%")),
    ("atk", re.compile(r"^마력\s*\+([\d.]+)$")),
    ("normal", re.compile(r"일반 몬스터\s*(?:공격 시\s*)?데미지\s*\+([\d.]+)%")),
    ("dmg", re.compile(r"^데미지\s*\+([\d.]+)%")),
    ("criDmg", re.compile(r"크리티컬 데미지\s*\+([\d.]+)%")),
    ("ignore", re.compile(r"방어율 무시\s*\+([\d.]+)%")),
    ("allPct", re.compile(r"올스탯\s*\+([\d.]+)%")),
    ("mainPct", re.compile(r"^(STR|DEX|INT|LUK)\s*\+([\d.]+)%")),
    ("mainFlat", re.compile(r"^(STR|DEX|INT|LUK)\s*\+([\d.]+)$")),
]

OPT_KEYS = ("str", "dex", "int", "luk", "max_hp", "max_mp", "attack_power", "magic_power",
            "armor", "speed", "jump", "boss_damage", "ignore_monster_armor", "all_stat",
            "damage", "equipment_level_decrease")


def _num(v):
    try:
        return float(v or 0)
    except Exception:
        return 0.0


def _opt(o):
    """0이 아닌 값만 숫자로 남긴다 (dakko-spec 과 동일)."""
    out = {}
    for k in OPT_KEYS:
        if not o:
            break
        v = o.get(k)
        if v in (None, "", "0", 0):
            continue
        try:
            out[k] = int(float(v))
        except Exception:
            continue
    return out


def _add_opts(a, b):
    out = dict(a or {})
    for k, v in (b or {}).items():
        out[k] = out.get(k, 0) + v
    return out


def _parse_line(s):
    s = (s or "").strip()
    if not s:
        return None
    for key, rx in _PL_RULES:
        m = rx.search(s)
        if m:
            return key, _num(m.group(m.lastindex))
    return None


def _pot_sum(it):
    o = {k: 0.0 for k in ("boss", "dmg", "atkPct", "atk", "ignore", "criDmg",
                          "allPct", "mainPct", "mainFlat", "normal")}
    for k in ("p1", "p2", "p3", "q1", "q2", "q3"):
        r = _parse_line(it.get(k))
        if r and r[0] in o:
            o[r[0]] += r[1]
    return o


def _eq_metrics(items):
    m = {k: 0.0 for k in ("stat", "pct", "atk", "atkPct", "boss", "dmg", "cd", "ignore")}
    for it in (items or []):
        if not it or not it.get("slot") or str(it.get("slot")).startswith("예비"):
            continue
        t = it.get("total") or {}
        p = _pot_sum(it)
        m["stat"] += (_num(t.get("str")) + _num(t.get("dex")) * 0.35
                      + _num(t.get("int")) * 0.1 + _num(t.get("luk")) * 0.1 + p["mainFlat"])
        m["atk"] += _num(t.get("attack_power"))
        m["boss"] += _num(t.get("boss_damage")) + p["boss"]
        m["dmg"] += _num(t.get("damage")) + p["dmg"]
        m["cd"] += p["criDmg"]
        m["ignore"] += _num(t.get("ignore_monster_armor")) + p["ignore"]
        m["pct"] += p["mainPct"] + p["allPct"] + _num(t.get("all_stat"))
        m["atkPct"] += p["atkPct"]
    return m


def _eq_score(m):
    return (m["stat"] + m["atk"] * 4 + m["pct"] * 40 + m["atkPct"] * 40
            + m["boss"] * 6 + m["dmg"] * 5 + m["cd"] * 22 + m["ignore"] * 4)


# v172 — 사냥용 특수 반지·보스용 시드링 구분 (char.js·spec.js 와 같은 규칙)
FARM_RING_TXT = re.compile(r"어비스\s*헌터스|헌터스\s*링")
BOSS_RING_TXT = re.compile(r"리스트레인트|컨티뉴어스|웨폰퍼프|리스크테이커|링\s*오브\s*썸|소울\s*컨트랙트|레벨퍼프|얼티메이덤|듀라빌리티")


def _ring_signals(items):
    farm = 0
    boss = 0
    for it in (items or []):
        if not it:
            continue
        nm = str(it.get("name") or "")
        if FARM_RING_TXT.search(nm):
            farm += 1
            continue
        if BOSS_RING_TXT.search(nm) or _int(it.get("srl")) > 0:
            boss += 1
    return farm, boss


def _farm_items(items):
    """세팅에 섞인 사냥 신호(메획·아획·경험치·일반몬스터 줄 + 사냥용 특수 반지) 개수."""
    n = _ring_signals(items)[0]
    for it in (items or []):
        if not it:
            continue
        for k in ("p1", "p2", "p3", "q1", "q2", "q3"):
            v = it.get(k)
            if v and FARM_EQ_TXT.search(str(v)):
                n += 1
    return n


def _boss_rings(items):
    return _ring_signals(items)[1]


def _pick_boss(cands):
    """(번호, farm줄, 보스 시드링 수, 점수, 줄수) 중 farm줄 최소 → 시드링 최대 → 점수 최대. 결정적."""
    cands = [c for c in (cands or []) if c]
    if not cands:
        return None
    best = None
    for c in cands:
        if best is None:
            best = c
            continue
        if c[1] < best[1]:
            best = c
        elif c[1] == best[1]:
            if c[2] > best[2] + 1e-9:
                best = c
            elif abs(c[2] - best[2]) <= 1e-9:
                if c[3] > best[3] + 1e-9:
                    best = c
                elif abs(c[3] - best[3]) <= 1e-9:
                    ce = c[4] if len(c) > 4 else 0
                    be = best[4] if len(best) > 4 else 0
                    if ce > be:
                        best = c
    return best


def _soul_base_name(s):
    """v269 — soul_name 을 인게임 툴팁 표기(항상 '…의')로 정규화.
    "위대한 메이린 적용" · "위대한 데미안의 소울 적용" · "강력한 루시드의 소울" → "…의"
    끝의 ' 적용' / ' 소울' 을 떼고 '의' 가 없으면 붙인다('의의' 중복 방지)."""
    v = str(s or "").strip()
    for _ in range(3):
        before = v
        v = re.sub(r"\s*적용\s*$", "", v)
        v = re.sub(r"\s*소울\s*$", "", v).strip()
        if v == before:
            break
    if not v:
        return ""
    if not v.endswith("의"):
        v += "의"
    return v


def _slim_items(raw_items):
    """채점용 슬림 아이템 — total(총옵션) · 잠재 줄(p1~q3) 포함."""
    out = []
    for it in (raw_items or []):
        base = _opt(it.get("item_base_option"))
        add = _opt(it.get("item_add_option"))
        etc = _opt(it.get("item_etc_option"))
        sf = _opt(it.get("item_starforce_option"))
        exc = _opt(it.get("item_exceptional_option"))
        total = it.get("item_total_option")
        if total:
            tot = _opt(total)
        else:
            tot = _opt(_add_opts(_add_opts(_add_opts(base, add), etc), _add_opts(sf, exc)))
        lv = (it.get("item_base_option") or {}).get("base_equipment_level") or it.get("item_level")
        row = {
            "slot": it.get("item_equipment_slot") or it.get("item_equipment_part"),
            "name": it.get("item_name") or "",
            "lv": _int(lv),
            "star": _int(it.get("starforce")),
            "pot": it.get("potential_option_grade") or "",
            "addpot": it.get("additional_potential_option_grade") or "",
            "total": tot,
            # v154 — 착용 장비 상세 툴팁(인게임 스타일)용 필드
            "icon": it.get("item_icon") or "",
            "part": it.get("item_equipment_part") or "",
            "base": base, "add": add, "etc": etc, "sfopt": sf,
            "up": _int(it.get("scroll_upgrade")),
            "upable": _int(it.get("scroll_upgradeable_count")),
            "resil": _int(it.get("scroll_resilience_count")),
            "cut": _int(it.get("cuttable_count")),
        }
        try:
            if str(it.get("golden_hammer_flag") or "") in ("1", "true", "True"):
                row["gold"] = 1
        except Exception:
            pass
        # v155 — 인게임 툴팁 색 분해용 예외 옵션·소울(노란 소울명·하단 소울 적용)
        if exc:
            row["exc"] = exc
        try:
            _soul = it.get("soul_name") or ""
            if _soul:
                row["soul"] = [_soul_base_name(_soul), it.get("soul_option") or ""]
        except Exception:
            pass
        srl = _int(it.get("special_ring_level"))
        if srl:
            row["srl"] = srl
        for k in ("potential_option_1", "potential_option_2", "potential_option_3",
                  "additional_potential_option_1", "additional_potential_option_2",
                  "additional_potential_option_3"):
            v = it.get(k)
            if v:
                row[("p" if k.startswith("potential_option") else "q") + k[-1]] = v
        out.append(row)
    return out


def _pick_boss_eq(presets):
    """프리셋 {번호: 슬림아이템} → (번호, 슬림아이템, 점수). 없으면 (0, [], 0)."""
    cands = []
    for no in sorted(presets.keys()):
        items = presets[no]
        if not items:
            continue
        cands.append((no, _farm_items(items), _boss_rings(items), _eq_score(_eq_metrics(items)), len(items)))
    best = _pick_boss(cands)
    if not best:
        return 0, [], 0.0
    return best[0], presets[best[0]], best[3]


def _android_item(android_raw):
    """v158 — 장착 안드로이드(character/android-equipment) → items 의 slot '안드로이드' 행."""
    a = _dict(android_raw)
    nm = str(a.get("android_name") or "").strip()
    if not nm:
        return None
    return {
        "slot": "안드로이드",
        "name": nm,
        "icon": a.get("android_icon") or "",
        "desc": str(a.get("android_description") or "").strip(),
    }


def _title_raw_for(eq_raw, preset_no=None):
    """v215 — 프리셋별 «실효» 칭호 원본 객체.

    2026-06-18(1.2.416) 패치: 1번 프리셋에 장착한 칭호는 2·3번 프리셋에 별도로 장착한
    칭호가 없을 경우 자동으로 적용돼요(연동). 넥슨 API 는 연동되지 않은 프리셋의
    title_presetN.title_name 을 null 로 내려줘요(예: title_preset3 null · title_preset1 에 칭호).
      · 프리셋 N: title_presetN 의 title_name 이 있으면 그것
      · 비어 있고 N!=1 이면 title_preset1 (1번 프리셋 칭호 연동)
      · preset_no 가 없으면(지금 장착) 최상위 title — API가 이미 실효 칭호를 내려줘요
      · title_preset1~3 키 자체가 없는 옛 응답이면 최상위 title 로 폴백
    """
    eq = _dict(eq_raw)
    keys = ("title_preset1", "title_preset_1", "title_preset2", "title_preset_2",
            "title_preset3", "title_preset_3")
    has_preset_keys = any(isinstance(eq.get(k), dict) for k in keys)
    if not preset_no or not has_preset_keys:
        return _dict(eq.get("title"))
    try:
        n = int(preset_no)
    except Exception:
        n = 0
    if not n:
        return _dict(eq.get("title"))

    def _pick(nn):
        for pk in ("title_preset%d" % nn, "title_preset_%d" % nn):
            v = eq.get(pk)
            if isinstance(v, dict):
                return v
        return None

    t = _pick(n)
    if not (t and str(t.get("title_name") or "").strip()):
        if n != 1:
            t1 = _pick(1)
            if t1 and str(t1.get("title_name") or "").strip():
                t = t1
    return t or {}


def _title_item(eq_raw, preset_no=None):
    """v158 — item-equipment 응답의 title 객체 → items 의 slot '칭호' 행.

    v165 — 프리셋별 칭호: title_preset{no}(또는 title_preset_{no}) 객체가 있으면 그 칭호를 쓰고,
    그 키가 아예 없을 때만 최상위 title(현재 장착 프리셋)로 폴백해요.
    v215 — 프리셋 2·3 의 title_presetN 이 비어 있으면 1번 프리셋 칭호(title_preset1)를
    연동 적용해요(1.2.416 패치: 1번 프리셋 칭호는 2·3번에 별도 칭호가 없으면 자동 적용).
    """
    t = _title_raw_for(eq_raw, preset_no)
    nm = str(t.get("title_name") or "").strip()
    if not nm:
        return None
    out = {
        "slot": "칭호",
        "name": nm,
        "icon": t.get("title_icon") or "",
        "desc": str(t.get("title_description") or "").replace("\r", "").strip(),
    }
    # v186 — 칭호 옵션 만료 일시(우선 date_option_expire, 없으면 date_expire)
    oe = t.get("date_option_expire")
    de = t.get("date_expire")
    if oe:
        out["date_option_expire"] = str(oe)
    if de:
        out["date_expire"] = str(de)
    return out


def _public_items(slim):
    """페이지로 보내는 아이템 — 판정에 쓰는 값만(잠재 줄 텍스트는 빼서 용량 절약)."""
    keep = ("slot", "name", "star", "pot", "addpot", "lv", "srl", "icon", "part",
            "base", "add", "etc", "sfopt", "total", "up", "upable", "resil", "cut", "gold",
            "p1", "p2", "p3", "q1", "q2", "q3", "exc", "soul", "desc",
            "date_option_expire", "date_expire")
    out = []
    for it in (slim or []):
        row = {k: it.get(k) for k in keep if it.get(k) not in (None, "", 0)}
        # v269 — cut(가위 사용 가능 횟수)은 0 도 의미 있는 값이라 따로 유지
        if it.get("cut") is not None and it.get("cut") != "":
            row["cut"] = it.get("cut")
        out.append(row)
    return out


# ── 캐릭터 요약 ──────────────────────────────────────────────
STAT_KEEP = {"전투력", "보스 몬스터 데미지", "방어율 무시", "크리티컬 확률",
             "크리티컬 데미지", "데미지", "최종 데미지", "공격력"}


def _skills13(s1, s2, s3):
    """v176 — 1~3차 스킬 이름·레벨·효과(순수 스탯 재구성 재료)."""
    out = []
    for g, raw in ((1, s1), (2, s2), (3, s3)):
        for r in _rows(_dict(raw).get("character_skill")):
            nm = (r.get("skill_name") or "").strip()
            if not nm:
                continue
            out.append({"grade": g, "name": nm, "level": _int(r.get("skill_level")),
                        "effect": re.sub(r"\s+", " ", str(r.get("skill_effect") or "").replace("\r", " ").replace("\n", " | ")).strip()})
    return out


def _guild_skill(basic, key=None):
    """v176 — 길드 공통 스킬(guild/id → guild/basic) + v198 — 1.2.422 패시브 노블레스 길드 스킬 4종.
    · v198: 노블레스 길드 스킬 4종(보스 킬링 머신·방어력은 숫자일 뿐·길드의 이름으로·크게 한방)이
      액티브 → 패시브로 바뀌고 공식대로 전투력·스탯에 포함돼요. guild_noblesse_skill 도 그대로 내려줘요."""
    try:
        gn = (basic.get("character_guild_name") or "").strip()
        wn = (basic.get("world_name") or "").strip()
        if not gn:
            return []
        gi = nx("guild/id?guild_name=" + urllib.parse.quote(gn) + "&world_name=" + urllib.parse.quote(wn), key=key) or {}
        gid = gi.get("oguild_id")
        if not gid:
            return []
        gb = nx("guild/basic?oguild_id=" + urllib.parse.quote(gid), key=key) or {}
        gb = _dict(gb)
        rows = list(_rows(gb.get("guild_skill"))) + list(_rows(gb.get("guild_noblesse_skill")))
        return [{"name": s.get("skill_name") or "",
                 "effect": re.sub(r"\s+", " ", str(s.get("skill_effect") or "").replace("\r", " ").replace("\n", " | ")).strip()}
                for s in rows if (s.get("skill_name") or "").strip()]
    except Exception:
        return []


def _compact(name, key=None):
    """캐릭터 요약 — 페이지가 바로 쓰는 값만. 장비는 **보스 세팅 프리셋** 기준."""
    name = (name or "").strip()
    if not name:
        return {"ok": False, "error": "닉네임을 입력해 주세요."}

    ckey = _cache_ns("char|" + name, key)
    hit = _cget(ckey)
    if isinstance(hit, dict) and hit.get("ok"):
        return hit

    meta = {}
    ocid = (nx("id?character_name=" + urllib.parse.quote(name), meta=meta, key=key) or {}).get("ocid")
    if not ocid:
        mi = _maint(meta)
        if mi["maintenance"]:
            return {"ok": False, "name": name, "maintenance": True,
                    "err_code": mi["err_code"], "status": mi["status"],
                    "window": mi["window"], "windows": mi["windows"],
                    "error": "넥슨 오픈 API 점검 중이에요. 수동입력으로 계속 볼 수 있어요."}
        return {"ok": False, "name": name, "err_code": mi["err_code"], "status": mi["status"],
                "error": "'%s' 캐릭터를 찾지 못했어요. 닉네임을 확인해 주세요." % name}

    q = "?ocid=" + ocid
    paths = {
        "basic": "character/basic" + q,
        "equip": "character/item-equipment" + q,
        # v158 — 장착 안드로이드(7×6 장비창 6열 5행 · 안드로이드 슬롯)
        "android": "character/android-equipment" + q,
        "symbol": "character/symbol-equipment" + q,
        "stat": "character/stat" + q,
        "hexa": "character/hexamatrix" + q,
        "ability": "character/ability" + q,
        # 스케줄러: date 파라미터를 붙이면 오늘 조회가 400 이 된다 — 절대 붙이지 않는다
        "sched": "scheduler/character-state?ocid=" + ocid,
        "other": "character/other-stat" + q,
        # 이벤트 보약(스페셜 드링크)은 0차(일반) 스킬로 내려온다 (#80719)
        "skill": "character/skill?ocid=" + ocid + "&character_skill_grade=0",
        # 36차 — 직업정보 탭이 타 직업(1~4차 하위 전직 포함)에서도 스킬 이미지를 그리므로
        #   4차 · 하이퍼(액티브) 스킬 아이콘까지 받아 둔다(하이퍼 패시브는 자동 지급이라 제외).
        # v176 — 1~3차 스킬 효과도 함께 내려준다(skills13 · 순수 스탯 재구성 재료)
        "skill1": "character/skill?ocid=" + ocid + "&character_skill_grade=1",
        "skill2": "character/skill?ocid=" + ocid + "&character_skill_grade=2",
        "skill3": "character/skill?ocid=" + ocid + "&character_skill_grade=3",
        "skill4": "character/skill?ocid=" + ocid + "&character_skill_grade=4",
        "skill_ha": "character/skill?ocid=" + ocid + "&character_skill_grade=hyperactive",
        "skill5": "character/skill?ocid=" + ocid + "&character_skill_grade=5",
        "skill6": "character/skill?ocid=" + ocid + "&character_skill_grade=6",
        "link": "character/link-skill" + q,
        # v173 — 육성·스펙 관련 넥슨 Open API 전부 병렬 호출 (없는 항목은 nx 가 {} 로 돌려줘요)
        "hexastat": "character/hexamatrix-stat" + q,
        "vmatrix": "character/vmatrix" + q,
        "hyper": "character/hyper-stat" + q,
        "set": "character/set-effect" + q,
        "propensity": "character/propensity" + q,
        "pet": "character/pet-equipment" + q,
        "ring": "character/ring-reserve-skill-equipment" + q,
        "union": "user/union?ocid=" + ocid,
        "union_artifact": "user/union-artifact?ocid=" + ocid,
        "union_raider": "user/union-raider?ocid=" + ocid,
    }
    data, metas = {}, {}
    with ThreadPoolExecutor(max_workers=len(paths)) as ex:
        futs = {k: ex.submit(nx, p, 6.0, metas.setdefault(k, {}), key) for k, p in paths.items()}
        for k, fut in futs.items():
            try:
                data[k] = fut.result(timeout=8) or {}
            except Exception:
                data[k] = {}

    basic = _dict(data.get("basic"))
    if not basic.get("character_name"):
        mi = _maint(metas.get("basic"))
        if mi["maintenance"]:
            return {"ok": False, "name": name, "maintenance": True,
                    "err_code": mi["err_code"], "status": mi["status"],
                    "window": mi["window"], "windows": mi["windows"],
                    "error": "넥슨 오픈 API 점검 중이에요. 수동입력으로 계속 볼 수 있어요."}
        return {"ok": False, "name": name, "err_code": mi["err_code"], "status": mi["status"],
                "error": "'%s' 정보를 넥슨 API에서 받지 못했어요. 잠시 뒤 다시 시도해 주세요." % name}

    # ── 장비: 저장 프리셋만 채점해 보스 세팅을 고른다 ──
    eq_raw = _dict(data.get("equip"))
    presets = {}
    for no in (1, 2, 3):
        raw = eq_raw.get("item_equipment_preset_%d" % no) or []
        if raw:
            presets[no] = _slim_items(raw)
    equipped_no = _int(eq_raw.get("preset_no"), 1)
    p_no, p_items, p_score = _pick_boss_eq(presets)
    fallback = False
    if not p_no:                                  # 프리셋이 아예 없을 때만 최소 폴백
        fallback = True
        p_items = _slim_items(eq_raw.get("item_equipment") or [])
        p_score = _eq_score(_eq_metrics(p_items)) if p_items else 0.0
    # v158 — 안드로이드·칭호는 채점(환산·보스 세팅)과 무관하므로 고른 뒤에 items 끝에 붙여요
    # v165 — 칭호는 프리셋마다 달라요(title_preset1~3): 각 프리셋·기본 items 에 그 프리셋의 칭호를 붙여요
    _an = None
    try:
        _an = _android_item(data.get("android"))
    except Exception:
        _an = None

    def _extras_for(no=None):
        ex2 = []
        if _an:
            ex2.append(_an)
        try:
            _tt = _title_item(eq_raw, no)
            if _tt:
                ex2.append(_tt)
        except Exception:
            pass
        return ex2

    # 기본 items — 보스 세팅으로 고른 프리셋(p_no)의 칭호 (프리셋 저장이 없으면 최상위 title)
    items = _public_items(list(p_items) + _extras_for(p_no or None))
    # v160 — 프리셋 변경 버튼용: 프리셋 1~3 각각의 전체 장비(아이콘·툴팁 필드 포함) + 지금 장착 장비
    presets_out = {}
    try:
        for _no in sorted(presets.keys()):
            if presets.get(_no):
                presets_out[str(_no)] = _public_items(list(presets[_no]) + _extras_for(_no))
    except Exception:
        presets_out = {}
    equipped_items = []
    try:
        _eq_now = _slim_items(eq_raw.get("item_equipment") or [])
        if _eq_now:
            equipped_items = _public_items(list(_eq_now) + _extras_for(None))
    except Exception:
        equipped_items = []

    # ── 심볼(아이콘 포함) ──
    symbols = {"arcane": [], "authentic": [], "grand": [], "prime": []}
    for s in _rows(_dict(data.get("symbol")).get("symbol")):
        nm = s.get("symbol_name") or ""
        short = nm.split(":")[-1].strip() if ":" in nm else nm
        rec = {"name": short, "level": _int(s.get("symbol_level")),
               "icon": s.get("symbol_icon") or "",
               # 성장 게이지(다음 레벨까지 모은 개수 / 필요 개수) — 현황판 타일 게이지
               "growth": _int(s.get("symbol_growth_count")),
               "need": _int(s.get("symbol_require_growth_count")),
               "force": _int(s.get("symbol_force"))}
        # 프라임 어센틱심볼(울티마 폴리스 · 300+)은 이름에 '어센틱'이 들어가지만
        #   시즌 미션의 '어센틱 심볼 합(6지역)'과 다른 칸이라 따로 담는다(합계 부풀림 방지).
        #   어센틱포스는 프라임도 더해지므로 포스 합에는 포함돼요.
        if nm.startswith("프라임") or "프라임" in nm:
            symbols["prime"].append(rec)
        elif nm.startswith("그랜드") or "그랜드" in nm:
            symbols["grand"].append(rec)
        elif nm.startswith("어센틱") or "어센틱" in nm:
            symbols["authentic"].append(rec)
        else:
            symbols["arcane"].append(rec)

    # ── 스탯: 전투력은 **접속(장착) 세팅 기준**이라 라벨을 따로 표기한다 ──
    stats, combat = {}, 0
    for st in _rows(_dict(data.get("stat")).get("final_stat")):
        nm = st.get("stat_name") or ""
        if nm not in STAT_KEEP:
            continue
        raw = str(st.get("stat_value", "0")).replace(",", "").replace("%", "")
        val = _num(raw)
        if nm == "전투력":
            combat = _int(raw)
        else:
            stats[nm] = round(val, 2)

    # ── 스킬 아이콘 맵 (4차 · 하이퍼 · 5차 · 6차 · 링크) + 헥사 코어별 icon 매칭 ──
    #   36차: 4차/하이퍼를 먼저 담아 「레이징 블로우」 같은 기본 이름도 아이콘이 잡히게 해요.
    #   (같은 이름이 이미 있으면 뒤 등급 값은 쓰지 않는다 — 먼저 담긴 아이콘이 이겨요)
    skill_icons = {}
    # v255 — 0차 스킬 아이콘 (아르크스 특제 드링크 등 이벤트 보약 스킬) 먼저 담아요
    for s in _rows(_dict(data.get("skill")).get("character_skill")):
        sn = (s.get("skill_name") or "").strip()
        si = (s.get("skill_icon") or "").strip()
        if sn and si and sn not in skill_icons:
            skill_icons[sn] = si
    for _gk in ("skill4", "skill_ha"):
        for s in _rows(_dict(data.get(_gk)).get("character_skill")):
            sn = (s.get("skill_name") or "").strip()
            si = (s.get("skill_icon") or "").strip()
            if sn and si and sn not in skill_icons:
                skill_icons[sn] = si
    skills5 = []
    for s in _rows(_dict(data.get("skill5")).get("character_skill")):
        sn = (s.get("skill_name") or "").strip()
        si = (s.get("skill_icon") or "").strip()
        if sn and si and sn not in skill_icons:
            skill_icons[sn] = si
        if sn:
            skills5.append({"name": sn, "level": _int(s.get("skill_level")), "icon": si})
    skills6 = []
    for s in _rows(_dict(data.get("skill6")).get("character_skill")):
        sn = (s.get("skill_name") or "").strip()
        si = (s.get("skill_icon") or "").strip()
        if sn and si and sn not in skill_icons:
            skill_icons[sn] = si
        if sn:
            skills6.append({"name": sn, "level": _int(s.get("skill_level")), "icon": si})
    lk_d = _dict(data.get("link"))
    for lk_list_key in ("character_link_skill", "character_owned_link_skill"):
        # character_owned_link_skill 은 단일 dict 로 올 때가 있다 → _rows 가 [dict] 로 감싼다
        for s in _rows(lk_d.get(lk_list_key)):
            if not isinstance(s, dict):
                continue
            sn = (s.get("skill_name") or "").strip()
            si = (s.get("skill_icon") or "").strip()
            if sn and si and sn not in skill_icons:
                skill_icons[sn] = si

    def _find_core_icon(c):
        cn = (c.get("hexa_core_name") or "").strip()
        if cn in skill_icons:
            return skill_icons[cn]
        for ls in _rows(c.get("linked_skill")):
            lid = (ls.get("hexa_skill_id") or "").strip()
            if lid in skill_icons:
                return skill_icons[lid]
        parts = [p.strip() for p in re.split(r"[/,]", cn) if p.strip()]
        for p in parts:
            if p in skill_icons:
                return skill_icons[p]
            p_vi = p + " VI"
            if p_vi in skill_icons:
                return skill_icons[p_vi]
        for sn, si in skill_icons.items():
            if cn and (cn in sn or sn in cn):
                return si
        return ""

    # v180 — character/hexamatrix 가 솔 야누스를 lv 0 으로 내려줄 때 6차 스킬(skills6) 레벨을 우선 사용
    janus_lv6 = 0
    for sk in skills6:
        if str(sk.get("name") or "").strip() == "솔 야누스":
            jl = _int(sk.get("level"))
            if jl > 0:
                janus_lv6 = min(30, jl)
                break
    cores = _rows(_dict(data.get("hexa")).get("character_hexa_core_equipment"))
    hexa_list = []
    hexa_lv_sum = 0
    for c in cores:
        cn = c.get("hexa_core_name") or ""
        ic = _find_core_icon(c)
        if cn and ic and cn not in skill_icons:
            skill_icons[cn] = ic
        clv = _int(c.get("hexa_core_level"))
        if clv == 0 and "솔 야누스" in cn and janus_lv6 > 0:
            clv = janus_lv6
        hexa_lv_sum += clv
        hexa_list.append({
            "name": cn,
            "level": clv,
            "type": c.get("hexa_core_type") or "",
            "icon": ic,
        })
    hexa = {"cores": len(cores),
            "level_sum": hexa_lv_sum,
            "list": hexa_list}

    ab = _dict(data.get("ability"))
    def _boss_ab_score(rows):
        sc = 0
        for row in rows:
            v = str(row.get("ability_value") or "")
            if "아이템 드롭" in v or "메소 획득" in v: sc -= 120
            if "보스 몬스터" in v: sc += 100
            if "패시브 스킬" in v: sc += 75
            if "재사용 대기시간" in v: sc += 75
            if "버프 스킬" in v: sc += 55
            if "상태 이상" in v: sc += 45
            if "크리티컬 확률" in v: sc += 35
            if "공격력" in v or "마력" in v: sc += 25
        return sc
    ab_best_rows = _rows(ab.get("ability_info"))
    ab_best_grade = ab.get("ability_grade") or ""
    ab_best_score = _boss_ab_score(ab_best_rows) if ab_best_rows else -9999
    for no in (1, 2, 3):
        p = _dict(ab.get("ability_preset_%d" % no))
        prows = _rows(p.get("ability_info"))
        if prows:
            ps = _boss_ab_score(prows)
            if ps > ab_best_score:
                ab_best_score = ps
                ab_best_rows = prows
                ab_best_grade = p.get("ability_preset_grade") or ab_best_grade
    ability = {
        "grade": ab_best_grade,
        "lines": [a.get("ability_value") for a in ab_best_rows
                  if a.get("ability_value")],
        # v222 — 넥슨 Open API ability_info 줄별 ability_grade 를 그대로 전달(전에는 버렸음)
        "lineGrades": [a.get("ability_grade") or "" for a in ab_best_rows
                       if a.get("ability_value")],
    }

    # ── 스케줄러(이번 주 잡은 보스 · 결정석 남은 수) ──
    scheduler = _scheduler(data.get("sched") or {})
    # ── 해방 상태(패스 자동 감지 · 무기 · 이번 주 흔적 자동 계산) ──
    liberation = _liberation(data.get("other") or {}, items, scheduler)
    # ── 이벤트 보약(스페셜 드링크) 실제 레벨 — 0차 스킬에서 파싱 ──
    drink = _drink(data.get("skill") or {})
    # ── 0차 스킬(챌린저스 버프) 이름으로 현재 티어 감지 ──
    cw_buff_tier = _cw_buff(data.get("skill") or {})
    # ── v187 — 경험치 효율 아코디언용 0차 스킬·링크 스킬 목록 (이벤트 경험치 버프 감지) ──
    skill0 = []
    for sk in _rows(_dict(data.get("skill")).get("character_skill")):
        _sn = str(sk.get("skill_name") or "").strip()
        if not _sn:
            continue
        skill0.append({"name": _sn, "level": _int(sk.get("skill_level")),
                       "effect": re.sub(r"[\r\n]+", " · ", str(sk.get("skill_effect") or "")).strip(" ·")})
    links = []
    for ls in _rows(_dict(data.get("link")).get("character_link_skill")):
        _ln = str(ls.get("skill_name") or "").strip()
        if not _ln:
            continue
        links.append({"name": _ln, "level": _int(ls.get("skill_level")), "icon": str(ls.get("skill_icon") or "").strip(),
                      "effect": re.sub(r"[\r\n]+", " · ", str(ls.get("skill_effect") or "")).strip(" · ")})
    # v262 — 캐릭터 고유 링크스킬(character_owned_link_skill) — 링크 최적화 추천에서 자기 직업 링크 제외용
    owned_links = []
    for ls in _rows(_dict(data.get("link")).get("character_owned_link_skill")):
        _ln = str(ls.get("skill_name") or "").strip()
        if not _ln:
            continue
        owned_links.append({"name": _ln, "level": _int(ls.get("skill_level")), "icon": str(ls.get("skill_icon") or "").strip(),
                            "effect": re.sub(r"[\r\n]+", " · ", str(ls.get("skill_effect") or "")).strip(" · ")})
    # v261 — 링크스킬 프리셋 1~3(character_link_skill_preset_N) + 현재 적용 링크가 어느 프리셋인지 (링크 최적화 아이콘 그리드용 · skill_icon 포함)
    link_presets = {}
    for no in (1, 2, 3):
        rows_ = []
        for ls in _rows(_dict(data.get("link")).get("character_link_skill_preset_%d" % no)):
            _ln = str(ls.get("skill_name") or "").strip()
            if not _ln:
                continue
            rows_.append({"name": _ln, "level": _int(ls.get("skill_level")), "icon": str(ls.get("skill_icon") or "").strip(),
                          "effect": re.sub(r"[\r\n]+", " · ", str(ls.get("skill_effect") or "")).strip(" · ")})
        if rows_:
            link_presets[str(no)] = rows_
    link_preset_no = 0
    _lk_sig = lambda arr: "|".join("%s:%s" % (x["name"], x["level"]) for x in arr)
    for no in (1, 2, 3):
        if link_presets.get(str(no)) and _lk_sig(link_presets[str(no)]) == _lk_sig(links):
            link_preset_no = no
            break
    # ── v173 — 육성·스펙 관련 넥슨 Open API 추가분 (빈 응답·null 은 _dict() 로 {} 처리) ──
    hexa_stat = _parse_hexa_stat(data.get("hexastat") or {})
    vmatrix = _dict(data.get("vmatrix"))
    hyper_stat = _dict(data.get("hyper"))
    set_effect = _dict(data.get("set"))
    propensity = _dict(data.get("propensity"))
    pet_equipment = _dict(data.get("pet"))
    ring_exchange = _dict(data.get("ring"))
    union_info = _dict(data.get("union"))
    union_artifact = _dict(data.get("union_artifact"))
    union_raider = _dict(data.get("union_raider"))
    # v263 — 최적화 프리셋 자동 선택용 요약: 유니온 점령(1~5+) · 어빌리티(1~3) · 장비(1~3)
    union_presets_out = {}
    try:
        for _i, _p in enumerate(union_raider.get("union_state_stat_preset") or []):
            if isinstance(_p, list):
                _lines = _p
                _no = _i + 1
            elif isinstance(_p, dict):
                _lines = _p.get("union_state_stat") or []
                _no = _int(_p.get("preset_no"), _i + 1) or (_i + 1)
            else:
                continue
            if _lines:
                union_presets_out[str(_no)] = [str(x) for x in _lines if x is not None]
    except Exception:
        pass
    union_preset_no = _int(union_raider.get("use_preset_no"), 1) or 1
    ability_presets_out = {}
    for _no in (1, 2, 3):
        _pp = _dict(ab.get("ability_preset_%d" % _no))
        _pr = [a for a in _rows(_pp.get("ability_info")) if a and a.get("ability_value")]
        if _pr:
            ability_presets_out[str(_no)] = {
                "lines": [str(a.get("ability_value")) for a in _pr],
                "grades": [str(a.get("ability_grade") or "") for a in _pr],
            }
    item_presets_out = {}
    for _no, _list in presets.items():
        if _list:
            item_presets_out[str(_no)] = _item_preset_counters(_list)

    # v186 — CP36 전투력 계산용 상위 sets·hyper (RECON 경로와 같은 원천에서 전체 임계값·하이퍼 프리셋 포함)
    top_sets = []
    for se in _rows(_dict(data.get("set")).get("set_effect")):
        full_rows = _rows(se.get("set_option_full")) or _rows(se.get("set_effect_info"))
        top_sets.append({
            "name": se.get("set_name") or "",
            "count": _int(se.get("total_set_count")),
            "full": [{"set_count": _int(e.get("set_count")), "set_option": str(e.get("set_option") or "")} for e in full_rows],
        })
    hr0 = _dict(data.get("hyper"))
    top_hyper = {"equipped_no": _int(hr0.get("use_preset_no"), 1) or 1, "presets": {}}
    for no in (1, 2, 3):
        rows_ = _rows(hr0.get("hyper_stat_preset_%d" % no))
        if rows_:
            top_hyper["presets"][str(no)] = [[r.get("stat_type") or "", _int(r.get("stat_level")), str(r.get("stat_increase") or "")] for r in rows_]

    payload = {
        "ok": True,
        "name": basic.get("character_name"),
        "world": basic.get("world_name") or "",
        "job": basic.get("character_class") or "",
        "level": _int(basic.get("character_level")),
        "exp": _num(str(basic.get("character_exp_rate") or "0").replace(",", "")),
        "image": basic.get("character_image") or "",
        "guild": basic.get("character_guild_name") or "",
        # 전투력은 접속 중(장착 프리셋) 기준 — 보스 세팅 점수와 다른 값이다
        "combat": combat,
        "combat_basis": "equipped",
        "stats": stats,
        "preset": {
            "no": p_no,
            "available": sorted(presets.keys()),
            "farm_lines": _farm_items(p_items),
            "items": len(p_items),
            "score": round(p_score, 1),
            "equipped_no": equipped_no,
            "fallback": fallback,
        },
        "items": items,
        "presets": presets_out,
        "equipped_items": equipped_items,
        "symbols": symbols,
        "hexa": hexa,
        "hexa_stat": hexa_stat,
        "vmatrix": vmatrix,
        "hyper_stat": hyper_stat,
        "set_effect": set_effect,
        "propensity": propensity,
        "pet_equipment": pet_equipment,
        "ring_exchange": ring_exchange,
        "union_info": union_info,
        "union_artifact": union_artifact,
        "union_raider": union_raider,
        "ability": ability,
        "scheduler": scheduler,
        "liberation": liberation,
        "drink": drink,
        "cw_buff_tier": cw_buff_tier,
        "skill0": skill0,
        "links": links,
        "link_presets": link_presets,
        "link_preset_no": link_preset_no,
        "owned_link": owned_links,
        "union_presets": union_presets_out,
        "union_preset_no": union_preset_no,
        "ability_presets": ability_presets_out,
        "item_presets": item_presets_out,
        "skill_icons": skill_icons,
        "skills13": _skills13(data.get("skill1"), data.get("skill2"), data.get("skill3")),
        "guild_skill": _guild_skill(basic, key),
        "skills5": skills5,
        "skills6": skills6,
        "date": (basic.get("date") or "")[:10],
    }
    _cput(ckey, payload)
    return payload


# ════════════════════════════════════════════════════════════════════════
# 스케줄러 · 해방 상태
#  · scheduler/character-state 는 date 파라미터 없이 부르면 "오늘 실시간" 값이다
#  · 어둠의 흔적 보유량은 API에 없음 → 이번 주 격파분만 자동 합산해 준다
# ════════════════════════════════════════════════════════════════════════
# 해방 퀘스트 보스의 흔적량(1인 기준) — 메애기 계산기와 같은 표
LIB_TRACES = {
    "스우": {"normal": 10, "hard": 50, "extreme": 50},
    "데미안": {"normal": 10, "hard": 50},
    "루시드": {"easy": 15, "normal": 20, "hard": 65},
    "윌": {"easy": 15, "normal": 25, "hard": 75},
    "더스크": {"normal": 20, "chaos": 65},
    "진 힐라": {"normal": 45, "hard": 90},
    "듄켈": {"normal": 25, "hard": 75},
    "검은 마법사": {"hard": 600, "extreme": 600},
}
_LIB_ALIAS = {"진힐라": "진 힐라", "가디언 엔젤 슬라임": None}


def _scheduler(sched):
    """스케줄러 응답 → 페이지가 바로 쓰는 요약. 실패하면 None."""
    if not isinstance(sched, dict) or not sched.get("character_name"):
        return None
    cleared, registered, daily = [], [], []
    registered_bosses = []            # v242 — 스케줄러에 «등록»된 주간 보스("이름|난이도") · 결정석 한도 칸의 회색 초상화용
    for b in _rows(sched.get("boss_contents")):
        nm = (b.get("content_name") or "").strip()
        diff = str(b.get("difficulty") or "").strip().lower()
        cyc = str(b.get("cycle") or "").strip()
        if not nm:
            continue
        if str(b.get("complete_flag")) == "true":
            rec = nm + "|" + diff
            if rec not in cleared:
                cleared.append(rec)
        if cyc == "bossWeekly" and str(b.get("registration_flag")) == "true":
            rec2 = nm + "|" + diff
            if rec2 not in registered_bosses:
                registered_bosses.append(rec2)
    guild_suro = None
    for c in _rows(sched.get("weekly_contents")):
        nm = (c.get("content_name") or "").strip()
        if not nm:
            continue
        if str(c.get("registration_flag")) == "true":
            registered.append(nm)
        # v237 — 이번 주 길드 지하 수로 완료 여부만 내려준다(점수 now_count 는 응답에 담지 않음).
        #  · 주간 목록에 항목이 있을 때(길드 있는 캐릭 · scheduler 200)만 값이 있고, 없으면 null → 앱은 막대를 숨긴다.
        if nm == "[길드] 지하 수로":
            guild_suro = {"done": _int(c.get("now_count")) > 0}
    for c in _rows(sched.get("daily_contents")):
        if str(c.get("registration_flag")) == "true":
            nm = (c.get("content_name") or "").strip()
            if nm:
                daily.append(nm)
    return {
        "date": (sched.get("date") or "")[:10],
        "cleared": cleared,                     # ["스우|hard", ...] 이번 주 격파
        "weekly_clears": _int(sched.get("weekly_boss_clear_count")),
        "weekly_limit": _int(sched.get("weekly_boss_clear_limit_count")),
        "registered_weekly": registered,
        "registered_bosses": registered_bosses,   # v242 — 스케줄러에 등록된 주간 보스 ["스우|extreme", ...]
        "registered_daily": daily,
        "guild_suro": guild_suro,               # v237 — {"done": bool} | None (길드 수로 항목 있을 때만)
    }


def _genesis_pass_row(other):
    """other-stat 에서 제네시스 패스(«대적자의 힘») 행을 찾는다 (v266).

    · 넥슨 Open API character/other-stat 응답은 `other_stat: [{other_stat_type, stat_info:[{stat_name, stat_value}]}]`
      구조라 «[제네시스 패스] 대적자의 힘» 글자는 보통 `other_stat_type` 에 들어 있고,
      혹시 `stat_info[].stat_name` 이나 최상위 `stat_name` 에 있어도 함께 찾아요(예전 평면 구조 호환).
    · 이 행은 제네시스 패스가 적용 중이고 아직 해방 전일 때만 API 에 내려와요(2026-06-18 Open API 패치:
      해방 완료 시 «대적자의 힘» 미조회).
    · 반환: 찾은 행의 other_stat_type 문자열(없으면 "").
    """
    for s in _rows(_dict(other).get("other_stat")):
        if not isinstance(s, dict):
            continue
        typ = str(s.get("other_stat_type") or "").strip()
        blob = typ + " " + str(s.get("stat_name") or "")
        if "대적자의 힘" in blob or "제네시스 패스" in blob:
            return typ or "[제네시스 패스] 대적자의 힘"
        for si in _rows(s.get("stat_info")):
            if not isinstance(si, dict):
                continue
            sn = str(si.get("stat_name") or "")
            if "대적자의 힘" in sn or "제네시스 패스" in sn:
                return typ or sn
    return ""


def _liberation(other, items, scheduler):
    """제네시스 패스(대적자의 힘) · 무기 해방 여부 · 이번 주 흔적 자동 합산."""
    stat = _dict(other).get("other_stat")
    _pass_row = _genesis_pass_row(other)
    has_pass = bool(_pass_row)
    weapon, sealed, done = "", None, False
    for it in _rows(items):
        nm = it.get("name") or ""
        if "제네시스" in nm:
            weapon = nm
            pot = it.get("pot") or ""
            sealed = not bool(pot)             # 잠재가 없으면 아직 봉인(미해방) 상태로 본다
            done = bool(pot)
            break
    mult = 3 if has_pass else 1
    cleared, auto = [], 0
    if scheduler:
        for rec in (scheduler.get("cleared") or []):
            try:
                nm, diff = rec.split("|", 1)
            except ValueError:
                continue
            nm = _LIB_ALIAS.get(nm, nm)
            tbl = LIB_TRACES.get(nm or "")
            if not tbl:
                continue
            base = tbl.get(diff)
            if base is None:
                continue
            got = base * mult                  # 파티 인원은 스케줄러에 없다 → 1인 가정
            auto += got
            cleared.append([nm, diff, got])
    return {
        "pass": has_pass,                     # other-stat «[제네시스 패스] 대적자의 힘» 존재 여부 (v266 중첩 stat_info 까지 확인)
        "pass_src": "other-stat" if _rows(stat) else "none",
        "pass_type": _pass_row,               # 감지한 other_stat_type (배지·디버그용)
        "weapon": weapon,
        "sealed": sealed,
        "done": done,                         # 잠재 보유 = 해방 완료로 판단
        "auto_traces": auto,                  # 이번 주 격파분(1인·패스 반영)
        "auto_basis": "이번 주 격파 × 1인 가정" + (" × 패스 3배" if has_pass else ""),
        "cleared": cleared,                   # [[보스, 난이도, 흔적], ...] 계산기 자동 체크용
    }


# ════════════════════════════════════════════════════════════════════════
# 이벤트 보약(스페셜 드링크) — character/skill (0차=일반) 파싱
#   · 겨울 '사막에 눈이 내리면' 보약은 스킬 목록에 드링크/보약 이름으로 내려온다
#   · 응답: { found, name, level, max_level, effect, lines:[{name, level, effect}] }
#   · 못 찾으면 found=False → 페이지가 날짜(주차) 기준 목표를 대신 보여준다
# ════════════════════════════════════════════════════════════════════════
DRINK_RX = re.compile(r"드링크|보약|특제\s*(?:음료|드링크)|영약")
DRINK_MAX = 6                     # 스페셜 드링크 한 줄 최대 레벨


def _drink(skill):
    out = {"found": False, "name": "", "level": 0, "max_level": DRINK_MAX,
           "effect": "", "lines": []}
    if not isinstance(skill, dict):
        return out
    rows = []
    for sk in _rows(skill.get("character_skill")):
        nm = str(sk.get("skill_name") or "").strip()
        if not nm or not DRINK_RX.search(nm):
            continue
        eff = re.sub(r"[\r\n]+", " · ", str(sk.get("skill_effect") or "")).strip(" ·")
        rows.append({"name": nm, "level": _int(sk.get("skill_level")), "effect": eff,
                     "icon": str(sk.get("skill_icon") or "").strip(),
                     "expire": str(sk.get("date_expire") or sk.get("expire") or "").strip()})
    if not rows:
        return out
    top = rows[0]
    for r in rows:                       # 레벨이 가장 높은 줄을 대표로
        if r["level"] > top["level"]:
            top = r
    return {"found": True, "name": top["name"], "level": top["level"],
            "max_level": DRINK_MAX, "effect": top["effect"], "lines": rows,
            "icon": top.get("icon", ""), "expire": top.get("expire", "")}


# ════════════════════════════════════════════════════════════════════════
# 챌린저스 월드 0차 스킬(챌린저스 버프) → 현재 티어 감지
#   · 0차 스킬 이름이 티어에 따라 «챌린저스 비기너 ~ 챌린저스 에메랄드»로 바뀌고,
#     사파이어 이상은 «챌린저스» 한 단어라 사파이어 하한(40,000점)으로만 읽혀요.
#   · 응답: { found, tier, exact, name, min_point, skill_name }
# ════════════════════════════════════════════════════════════════════════
CW_BUFF_TIERS = [
    ("비기너", "beginner", "챌린저스 비기너", 0, True),
    ("브론즈", "bronze", "챌린저스 브론즈", 5000, True),
    ("실버", "silver", "챌린저스 실버", 10000, True),
    ("골드", "gold", "챌린저스 골드", 15000, True),
    ("플래티넘", "platinum", "챌린저스 플래티넘", 20000, True),
    ("에메랄드", "emerald", "챌린저스 에메랄드", 30000, True),
]


def _cw_buff(skill):
    out = {"found": False, "tier": "", "exact": False, "name": "", "min_point": 0, "skill_name": ""}
    if not isinstance(skill, dict):
        return out
    for sk in _rows(skill.get("character_skill")):
        nm = str(sk.get("skill_name") or "").strip()
        flat = re.sub(r"\s+", "", nm)
        if "챌린저스" not in flat:
            continue
        for kw, key, label, pt, exact in CW_BUFF_TIERS:
            if kw in flat:
                return {"found": True, "tier": key, "exact": exact, "name": label,
                        "min_point": pt, "skill_name": nm}
        # «챌린저스» 한 단어 = 사파이어 이상 (사파이어·다이아·마스터·그마·챌린저·슈챌 구분 불가)
        return {"found": True, "tier": "sapphire_plus", "exact": False, "name": "챌린저스",
                "min_point": 40000, "skill_name": nm}
    return out


# ════════════════════════════════════════════════════════════════════════
# 환산 · 보스컷 페이로드 (mini-apps/dakko-spec 의 core.js 가 먹는 모양)
#   34차(2026-12-16 사용자 지시 #82426·#82442·#82451):
#     "보스메뉴에 환산 보스컷 기능 연동해서 배율 몇 프로인지 잡을 수 있는지 뜨게"
#     → 보스·해방 탭이 각 보스의 배율(%)·격파 가능 배지를 그려요.
#   · 계산은 프론트에서 한다(이 앱 폴더에 같이 넣은 core.js = 다꺼 앱과 같은 엔진).
#     그래서 백엔드는 **core.js 의 spec() 이 읽는 필드만** 골라 내려준다:
#       basic.character_class · stat.final_stat · equip(프리셋 1~3 + 장착) ·
#       ability(프리셋 1~3) · union_raider(프리셋 행) · links(프리셋 1~3) · hexa(코어 레벨)
#   · 다꺼 앱의 50KB 페이로드에서 캐시장비·코디·펫·도장 같은 스펙 무관 필드를 뺀 28KB 수준.
#   · 프리셋 번호는 고정하지 않는다 — 보스 세팅 자동 판정은 core.js 의 pickPresets 가 해요.
# ════════════════════════════════════════════════════════════════════════
SPEC_KEY_VER = "spec10"         # v215: recon.titles 프리셋 2·3 칭호 연동(title_preset1) · v209: recon.cash(캐시장비 개별 옵션·마스터라벨) · recon.champion(유니온 챔피언 휘장) · recon.ring(예비 특수 반지) · v203: RECON 도핑 포함 기준·여명 등 세트 옵션표 보완 · v202: recon.petset(펫 세트 유도)·flag 0 펫장비 · v200: recon.symbols.k · v198: guild_noblesse_skill · v195: union_raider_stat


def _spec_ability(lst):
    out = []
    for a in (lst or []):
        if not isinstance(a, dict):
            continue
        v = a.get("ability_value")
        if not v:
            continue
        out.append({"ability_grade": a.get("ability_grade") or "", "ability_value": v})
    return out


def _spec_links(lst):
    """링크 스킬 → [이름, 레벨, 효과] (core.js linkMetrics 가 읽는 모양)."""
    out = []
    for sk in (lst or []):
        if not isinstance(sk, dict):
            continue
        nm = (sk.get("skill_name") or "").strip()
        if not nm:
            continue
        out.append([nm, _int(sk.get("skill_level")), sk.get("skill_effect") or ""])
    return out


def _spec_union_rows(raw):
    """유니온 점령 프리셋 → [[줄, 줄, ...], ...] (인덱스 = preset_no-1).

    · 신형 응답: union_state_stat_preset = [{preset_no, union_state_stat:[...]}, ...]
    · 구형 응답: union_raider_preset_N = {union_raider_stat:[...]}
    · 비어 있는 칸은 앞 칸으로 메워 인덱스 조회가 빈 목록을 잡지 않게 한다(dakko 34차).
    """
    by_no = {}
    p = raw.get("union_state_stat_preset")
    if isinstance(p, list):
        for idx, row in enumerate(p, start=1):
            if isinstance(row, dict):
                no = _int(row.get("preset_no"), idx) or idx
                lst = row.get("union_state_stat") or row.get("union_raider_stat") or []
            elif isinstance(row, list):
                no, lst = idx, row
            else:
                continue
            rows = [str(x) for x in (lst or []) if x]
            if rows:
                by_no[no] = rows
    if not by_no:
        for i in range(1, 6):
            row = raw.get("union_raider_preset_%d" % i)
            if isinstance(row, dict):
                lst = row.get("union_raider_stat") or row.get("union_state_stat") or []
                rows = [str(x) for x in (lst or []) if x]
                if rows:
                    by_no[i] = rows
    if not by_no:
        cur = [str(x) for x in (raw.get("union_state_stat") or []) if x]
        return [cur] if cur else []
    top = min(20, max(by_no))
    out, last = [], []
    for i in range(1, top + 1):
        cur = by_no.get(i) or last
        last = cur
        out.append(cur)
    return out


def _flat_eff(v):
    return re.sub(r"\s+", " ", str(v or "").replace("\r", " ").replace("\n", " | ")).strip(" |")


# v202 — 펫 세트 버프 표(메이플 공식 가이드 「펫 세트 버프 스킬」): Lv.1 1종류 · Lv.2 서로 다른 2마리 · Lv.3 서로 다른 3마리(누적 공/마)
_PET_SET_TIER = {"루나 쁘띠": (8, 18, 36), "루나 드림": (7, 16, 27), "루나 스윗": (6, 14, 24), "원더 블랙": (5, 12, 21)}
_PET_SET_BASE = (3, 8, 15)
_PET_SET_EFF_RE = re.compile(r"^공격력\s*\d+\s*,\s*마력\s*\d+증가$")


def _pet_recon(pt, skills):
    """v202 — 활성 펫(pet_activate_flag 0 캐릭터 · 1 월드 공유 · 2 월드 링크)의 펫장비 옵션과 펫 세트 효과.

    넥슨 API 의 set-effect · skill(grade 0) 가 펫 세트(쁘띠 블러드 「피의 갈망」 등)를 간헐적으로 빼고
    내려요(2026-12-24 03:40 이후 뢰잔). 펫 설명에 적힌 세트 효과 이름과 같은 세트의 서로 다른 펫 수로
    세트 버프를 직접 계산해요(전직업·전캐릭터 공통, 캐릭터별 상수 없음). API 가 이미 펫 세트 스킬
    (「공격력 N, 마력 N증가」)을 내려주면 그 값을 쓰고 여기서는 비워요(이중 합산 방지)."""
    pt = _dict(pt)
    pf = _int(pt.get("pet_activate_flag"))
    pet = []
    prefix = "world_share_pet_" if pf == 1 else ("world_link_pet_" if pf == 2 else "pet_")
    if pf in (1, 2):
        key_ = "world_share_pet_equipment_preset" if pf == 1 else "world_link_pet_equipment_preset"
        for it in _rows(pt.get(key_)):
            if _int(it.get("preset_no"), 1) != 1:
                continue
            for o in _rows(it.get("item_option")):
                pet.append({"t": o.get("option_type") or "", "v": _num(o.get("option_value"))})
    else:
        for i in (1, 2, 3):
            for o in _rows(_dict(pt.get("pet_%d_equipment" % i)).get("item_option")):
                pet.append({"t": o.get("option_type") or "", "v": _num(o.get("option_value"))})
    petset = []
    if any(_PET_SET_EFF_RE.match(str(s.get("e") or "")) for s in skills):
        return pet, petset
    groups = {}
    for i in (1, 2, 3):
        nm = str(pt.get(prefix + "%d_name" % i) or "").strip()
        if not nm:
            continue
        desc = str(pt.get(prefix + "%d_description" % i) or "")
        m = re.search(r"(?:장착\s*시|장착하면)\s*([^.,\n]{1,24}?)\s*(?:세트\s*효과|스킬)", desc)
        if not m:
            continue
        eff = re.sub(r"\s+", " ", m.group(1)).strip()
        g = groups.setdefault(eff, {"names": set(), "type": str(pt.get(prefix + "%d_pet_type" % i) or "")})
        g["names"].add(nm)
    for eff, g in groups.items():
        n = max(1, min(len(g["names"]), 3))
        v = _PET_SET_TIER.get(g["type"], _PET_SET_BASE)[n - 1]
        petset.append({"n": eff, "c": len(g["names"]), "atk": v, "mag": v})
    return pet, petset


# v209 — 캐시장비(마스터라벨·코디 세트)의 개별 스탯 옵션.
#   · 개별 옵션은 character/cashitem-equipment 의 cash_item_option 에만 있고 item-equipment·set-effect 에는 없어요.
#   · 세트 효과(마스터 어밴든 · 에스페라 · 소멸의 여로 등)는 character/set-effect 가 이미 내려줘서 여기서는 안 더해요(이중 합산 금지).
#   · 마스터라벨 플러스(전투 플러스)는 character/other-stat 으로 오므로 여기서도 안 더해요(이중 합산 금지).
_CASH_STAT_TYPES = {"STR": "STR", "DEX": "DEX", "INT": "INT", "LUK": "LUK",
                    "최대 HP": "HP", "최대 MP": "MP", "공격력": "ATK", "마력": "MAG"}


def _cash_opt_active(exp):
    """캐시 옵션 유효기간(date_option_expire)이 남았으면 True. 빈 값이면 영구."""
    s = str(exp or "").strip()
    if not s:
        return True
    try:
        from datetime import datetime, timedelta, timezone
        t = datetime.fromisoformat(s.replace("Z", "+00:00"))
        if t.tzinfo is None:
            t = t.replace(tzinfo=timezone(timedelta(hours=9)))
        return t > _kst_now()
    except Exception:
        return True


def _cash_recon(c):
    """v209 — character/cashitem-equipment → 지금 착용 중인 캐시장비의 개별 스탯 옵션(경량 정규화).
    · cash_item_equipment_base = 현재 착용(코디 프리셋 적용 결과).
    · world_share_master_label_activate_flag == 1 이면 world_share_master_label_base(월드 공유 마스터라벨 슬롯)도 착용.
    · 옵션 유효기간이 지난 아이템의 옵션은 빼요(세트 효과는 set-effect 가 따로 내려줘요)."""
    c = _dict(c)
    if not c:
        return None
    flag = _int(c.get("world_share_master_label_activate_flag"))
    items = list(_rows(c.get("cash_item_equipment_base")))
    if flag == 1:
        items = items + list(_rows(c.get("world_share_master_label_base")))
    out_items, opt = [], {}
    for it in items:
        slot = str(it.get("cash_item_equipment_slot") or "").strip()
        nm = str(it.get("cash_item_name") or "").strip()
        if not nm:
            continue
        lab = str(it.get("cash_item_label") or "")
        exp = str(it.get("date_option_expire") or "")
        o = {}
        if _cash_opt_active(exp):
            for op in _rows(it.get("cash_item_option")):
                k = _CASH_STAT_TYPES.get(str(op.get("option_type") or "").strip())
                if not k:
                    continue
                v = _num(op.get("option_value"))
                if not v:
                    continue
                o[k] = o.get(k, 0) + v
                opt[k] = opt.get(k, 0) + v
        out_items.append({"slot": slot, "name": nm, "label": lab, "exp": exp[:25],
                          "opt": [[k, round(v, 2)] for k, v in o.items()]})
    return {"flag": flag, "n": len(out_items), "opt": {k: round(v, 2) for k, v in opt.items()},
            "items": out_items}


def _champion_recon(ch, name):
    """v209 — user/union-champion: 이 캐릭터가 유니온 챔피언으로 등록된 경우에만 챔피언 휘장 총 효과.
    · 공식: 「챔피언으로 등록된 캐릭터만 휘장 능력치 반영」(챌린저스 월드는 이용 불가 → API 빈 배열).
    · champion_badge_total_info 는 등급별 휘장(올스탯·HP/MP·공/마·보공·크뎀·방무)의 합산 문장."""
    ch = _dict(ch)
    champs = _rows(ch.get("union_champion"))
    who = str(name or "").strip()
    is_champ = any(str(x.get("champion_name") or "").strip() == who for x in champs)
    if not is_champ or not who:
        return {"on": False, "stats": []}
    stats = [str(t.get("stat") or "").strip() for t in _rows(ch.get("champion_badge_total_info")) if str(t.get("stat") or "").strip()]
    return {"on": True, "stats": stats}


def _ring_recon(r):
    """v209 — character/ring-reserve-skill-equipment → 예비 특수 반지(이름·레벨)."""
    r = _dict(r)
    nm = str(r.get("special_ring_reserve_name") or "").strip()
    lv = _int(r.get("special_ring_reserve_level"))
    return {"n": nm, "lv": lv if nm else 0}


def _recon_block(data, basic, guild_basic):
    """v176 — 순수 스탯 재구성(RECON) 입력 블록. core.js RECON.build 포팅이 읽는 재료만."""
    skills = []
    for g in ("skill0", "skill1", "skill2", "skill3", "skill4", "skillHa", "skill5", "skill6"):
        for s in _rows(_dict(data.get(g)).get("character_skill")):
            nm = (s.get("skill_name") or "").strip()
            if not nm:
                continue
            skills.append({"g": {"skillHa": "hyperactive"}.get(g, g.replace("skill", "")), "n": nm,
                           "l": _int(s.get("skill_level")), "e": _flat_eff(s.get("skill_effect"))})
    guild = [{"n": s.get("skill_name") or "", "e": _flat_eff(s.get("skill_effect"))}
             for s in (list(_rows(_dict(guild_basic).get("guild_skill"))) + list(_rows(_dict(guild_basic).get("guild_noblesse_skill"))))
             if (s.get("skill_name") or "").strip()]
    # v200 — 아케인/어센틱 구분(k)을 함께 내려 core.js RECON 이 포스를 재구성해요
    def _sym_kind(s_):
        nm_ = str(s_.get("symbol_name") or "")
        if "아케인" in nm_:
            return "arc"
        if ("어센틱" in nm_) or ("그랜드" in nm_) or ("프라임" in nm_):
            return "aut"
        return ""
    symbols = [{"k": _sym_kind(s), "f": _int(s.get("symbol_force")), "s": _int(s.get("symbol_str")), "d": _int(s.get("symbol_dex")),
                "i": _int(s.get("symbol_int")), "l": _int(s.get("symbol_luk")), "hp": _int(s.get("symbol_hp"))}
               for s in _rows(_dict(data.get("symbol")).get("symbol"))]
    hs = _dict(data.get("hexastat"))
    hexastat = []
    for key in ("character_hexa_stat_core", "character_hexa_stat_core_2", "character_hexa_stat_core_3", "character_hexa_stat_core_4"):
        for c in _rows(hs.get(key)):
            hexastat.append({"m": c.get("main_stat_name") or "", "ml": _int(c.get("main_stat_level")),
                             "s1": c.get("sub_stat_name_1") or "", "l1": _int(c.get("sub_stat_level_1")),
                             "s2": c.get("sub_stat_name_2") or "", "l2": _int(c.get("sub_stat_level_2"))})
    sets = []
    for se in _rows(_dict(data.get("set")).get("set_effect")):
        # v186 — CP36 세트 델타가 프리셋 9·10셋 등 현재 미적용 임계값까지 보려면 set_option_full 이 필요해요
        full_rows = _rows(se.get("set_option_full")) or _rows(se.get("set_effect_info"))
        opts = [[_int(e.get("set_count")), _flat_eff(e.get("set_option"))] for e in full_rows]
        sets.append({"n": se.get("set_name") or "", "c": _int(se.get("total_set_count")), "o": opts})
    hr = _dict(data.get("hyper"))
    hyper = {"no": _int(hr.get("use_preset_no"), 1) or 1, "p": {}}
    for no in (1, 2, 3):
        rows_ = _rows(hr.get("hyper_stat_preset_%d" % no))
        if rows_:
            hyper["p"][str(no)] = [{"t": r.get("stat_type") or "", "l": _int(r.get("stat_level")), "i": str(r.get("stat_increase") or "")} for r in rows_]
    pr = _dict(data.get("propensity"))
    propensity = {"ch": _num(pr.get("charisma_level")), "ins": _num(pr.get("insight_level")),
                  "wil": _num(pr.get("willingness_level")), "sen": _num(pr.get("sensibility_level"))}
    pet, petset = _pet_recon(_dict(data.get("pet")), skills)   # v202
    other = []
    for r in _rows(_dict(data.get("other")).get("other_stat")):
        other.append({"type": r.get("other_stat_type") or "",
                      "stats": [{"n": si.get("stat_name") or "", "v": _num(si.get("stat_value"))} for si in _rows(r.get("stat_info"))]})
    eq_raw = _dict(data.get("equip"))
    titles = {}
    for no in (1, 2, 3):
        # v215 — 비어 있는 프리셋 2·3 은 1번 프리셋 칭호 연동(title_preset1)을 반영해요
        t = _title_raw_for(eq_raw, no)
        if t and str(t.get("title_name") or "").strip():
            titles[str(no)] = {"n": t.get("title_name") or "", "d": str(t.get("title_description") or ""),
                               "exp": t.get("date_option_expire") or t.get("date_expire") or ""}
    if eq_raw.get("title"):
        t0 = _title_raw_for(eq_raw, None)
        if t0 and str(t0.get("title_name") or "").strip():
            titles["0"] = {"n": t0.get("title_name") or "", "d": str(t0.get("title_description") or ""),
                           "exp": t0.get("date_option_expire") or t0.get("date_expire") or ""}
    artifact = [e.get("name") or "" for e in _rows(_dict(data.get("artifact")).get("union_artifact_effect"))]
    cash = _cash_recon(data.get("cash"))                                  # v209
    champion = _champion_recon(data.get("champion"), basic.get("character_name"))   # v209
    ring = _ring_recon(data.get("ring"))                                  # v209
    ur = _dict(data.get("union"))
    strl = lambda v: [str(x) for x in (v or []) if x]
    def _u_presets(rows_):
        """유니온 점령 프리셋 → [[줄, ...], ...] — 신형 API 는 {preset_no, union_state_stat:[...]} 객체예요(v195)."""
        out_ = []
        for x_ in (rows_ or []):
            if isinstance(x_, list):
                out_.append(strl(x_))
            elif isinstance(x_, dict):
                out_.append(strl(x_.get("union_state_stat") or x_.get("union_raider_stat") or []))
        return out_
    return {
        "skills": skills, "guild": guild, "symbols": symbols, "hexastat": hexastat, "sets": sets, "hyper": hyper,
        "propensity": propensity, "pet": pet, "petset": petset, "other": other, "titles": titles, "artifact": artifact,
        "union": {"no": _int(ur.get("use_preset_no"), 1) or 1, "state": strl(ur.get("union_state_stat")),
                  "raider": strl(ur.get("union_raider_stat")),
                  "state_presets": _spec_union_rows(ur),
                  "raider_presets": _u_presets(ur.get("union_raider_stat_preset"))},
        "cash": cash, "champion": champion, "ring": ring,
        "ability_no": _int(_dict(data.get("ability")).get("preset_no"), 1) or 1,
        "equip_no": _int(eq_raw.get("preset_no"), 1) or 1, "title_no": 0,
    }


def _spec_payload(name, key=None):
    """환산·보스컷 계산용 페이로드 — core.js 의 spec() 이 읽는 필드만."""
    name = (name or "").strip()
    if not name:
        return {"ok": False, "error": "닉네임을 입력해 주세요."}
    ckey = _cache_ns(SPEC_KEY_VER + "|" + name, key)
    hit = _cget(ckey)
    if isinstance(hit, dict) and hit.get("ok"):
        return hit

    meta = {}
    ocid = (nx("id?character_name=" + urllib.parse.quote(name), meta=meta, key=key) or {}).get("ocid")
    if not ocid:
        mi = _maint(meta)
        if mi["maintenance"]:
            return {"ok": False, "name": name, "maintenance": True,
                    "err_code": mi["err_code"], "status": mi["status"],
                    "window": mi["window"], "windows": mi["windows"],
                    "error": "넥슨 오픈 API 점검 중이에요."}
        return {"ok": False, "name": name, "err_code": mi["err_code"], "status": mi["status"],
                "error": "'%s' 캐릭터를 찾지 못했어요. 닉네임을 확인해 주세요." % name}

    q = "?ocid=" + ocid
    paths = {
        "basic": "character/basic" + q,
        "stat": "character/stat" + q,
        "equip": "character/item-equipment" + q,
        "ability": "character/ability" + q,
        "hexa": "character/hexamatrix" + q,
        "link": "character/link-skill" + q,
        "union": "user/union-raider" + q,
        # v176 — 순수 스탯 재구성(RECON) 재료
        "skill0": "character/skill?ocid=" + ocid + "&character_skill_grade=0",
        "skill1": "character/skill?ocid=" + ocid + "&character_skill_grade=1",
        "skill2": "character/skill?ocid=" + ocid + "&character_skill_grade=2",
        "skill3": "character/skill?ocid=" + ocid + "&character_skill_grade=3",
        "skill4": "character/skill?ocid=" + ocid + "&character_skill_grade=4",
        "skillHa": "character/skill?ocid=" + ocid + "&character_skill_grade=hyperactive",
        "skill5": "character/skill?ocid=" + ocid + "&character_skill_grade=5",
        "skill6": "character/skill?ocid=" + ocid + "&character_skill_grade=6",
        "symbol": "character/symbol-equipment" + q,
        "hexastat": "character/hexamatrix-stat" + q,
        "hyper": "character/hyper-stat" + q,
        "set": "character/set-effect" + q,
        "propensity": "character/propensity" + q,
        "pet": "character/pet-equipment" + q,
        "other": "character/other-stat" + q,
        "artifact": "user/union-artifact?ocid=" + ocid,
        # v209 — 캐시장비(마스터라벨 개별 옵션) · 유니온 챔피언 휘장 · 예비 특수 반지
        "cash": "character/cashitem-equipment" + q,
        "champion": "user/union-champion?ocid=" + ocid,
        "ring": "character/ring-reserve-skill-equipment" + q,
    }
    data, metas = {}, {}
    with ThreadPoolExecutor(max_workers=len(paths)) as ex:
        futs = {k: ex.submit(nx, p, 6.0, metas.setdefault(k, {}), key) for k, p in paths.items()}
        for k, fut in futs.items():
            try:
                data[k] = fut.result(timeout=8) or {}
            except Exception:
                data[k] = {}

    basic = _dict(data.get("basic"))
    if not basic.get("character_name"):
        mi = _maint(metas.get("basic"))
        if mi["maintenance"]:
            return {"ok": False, "name": name, "maintenance": True,
                    "err_code": mi["err_code"], "status": mi["status"],
                    "window": mi["window"], "windows": mi["windows"],
                    "error": "넥슨 오픈 API 점검 중이에요. 수동입력으로 계속 볼 수 있어요."}
        return {"ok": False, "name": name, "err_code": mi["err_code"], "status": mi["status"],
                "error": "'%s' 정보를 넥슨 API에서 받지 못했어요. 잠시 뒤 다시 시도해 주세요." % name}

    # ── 장비 프리셋 1~3 + 현재 장착 ──
    eq_raw = _dict(data.get("equip"))
    presets = {}
    for no in (1, 2, 3):
        raw = eq_raw.get("item_equipment_preset_%d" % no) or []
        if raw:
            presets[str(no)] = _slim_items(raw)
    equipped_no = _int(eq_raw.get("preset_no"), 1) or 1
    equipped_items = _slim_items(eq_raw.get("item_equipment") or [])
    available = sorted(int(k) for k in presets) or [equipped_no]

    # ── 어빌리티 프리셋 1~3 ──
    ab_raw = _dict(data.get("ability"))
    ab_presets = {}
    for no in (1, 2, 3):
        rows = _spec_ability(_dict(ab_raw.get("ability_preset_%d" % no)).get("ability_info"))
        if rows:
            ab_presets["ability_preset_%d" % no] = {"ability_info": rows}
    ab_cur = _spec_ability(ab_raw.get("ability_info"))
    ab_no = _int(ab_raw.get("preset_no"), 1) or 1

    # ── 유니온 점령 프리셋 ──
    ur_raw = _dict(data.get("union"))
    ur_rows = _spec_union_rows(ur_raw)
    ur_cur = [str(x) for x in (ur_raw.get("union_state_stat") or []) if x]
    ur_no = min(max(1, _int(ur_raw.get("use_preset_no"), 1) or 1), max(1, len(ur_rows)))
    if not ur_rows and ur_cur:
        ur_rows = [ur_cur]

    # ── 링크 프리셋 1~3 (현재 장착 링크가 어느 프리셋과 같은지도 찾아요) ──
    lk_raw = _dict(data.get("link"))
    lk_presets = {}
    for no in (1, 2, 3):
        rows = _spec_links(lk_raw.get("character_link_skill_preset_%d" % no))
        if rows:
            lk_presets["preset_%d" % no] = rows
    lk_cur = _spec_links(lk_raw.get("character_link_skill"))
    lk_owned = _spec_links(_rows(lk_raw.get("character_owned_link_skill")))   # v262 — 고유 링크스킬(추천 제외용)
    lk_equipped = 0
    for no in (1, 2, 3):
        if lk_presets.get("preset_%d" % no) and lk_presets["preset_%d" % no] == lk_cur:
            lk_equipped = no
            break

    # ── 헥사 코어(이름·레벨·타입) ──
    cores = []
    for c in _rows(_dict(data.get("hexa")).get("character_hexa_core_equipment")):
        nm = (c.get("hexa_core_name") or "").strip()
        if not nm:
            continue
        cores.append({"name": nm, "lv": _int(c.get("hexa_core_level")),
                      "type": c.get("hexa_core_type") or ""})

    # v186 — CP36 전투력 계산용 상위 sets·hyper (RECON 경로와 같은 원천에서 전체 임계값·하이퍼 프리셋 포함)
    top_sets = []
    for se in _rows(_dict(data.get("set")).get("set_effect")):
        full_rows = _rows(se.get("set_option_full")) or _rows(se.get("set_effect_info"))
        top_sets.append({
            "name": se.get("set_name") or "",
            "count": _int(se.get("total_set_count")),
            "full": [{"set_count": _int(e.get("set_count")), "set_option": str(e.get("set_option") or "")} for e in full_rows],
        })
    hr0 = _dict(data.get("hyper"))
    top_hyper = {"equipped_no": _int(hr0.get("use_preset_no"), 1) or 1, "presets": {}}
    for no in (1, 2, 3):
        rows_ = _rows(hr0.get("hyper_stat_preset_%d" % no))
        if rows_:
            top_hyper["presets"][str(no)] = [[r.get("stat_type") or "", _int(r.get("stat_level")), str(r.get("stat_increase") or "")] for r in rows_]

    payload = {
        "ok": True,
        "name": basic.get("character_name"),
        "date": (basic.get("date") or "")[:10],
        "basic": {
            "character_name": basic.get("character_name"),
            "character_class": basic.get("character_class") or "",
            "character_level": _int(basic.get("character_level")),
            "world_name": basic.get("world_name") or "",
        },
        "stat": {"final_stat": [{"stat_name": s.get("stat_name"), "stat_value": s.get("stat_value")}
                                 for s in _rows(_dict(data.get("stat")).get("final_stat"))]},
        "equip": {
            "preset_no": equipped_no,
            "equipped_no": equipped_no,
            "preset_available": available,
            "item_equipment": equipped_items,
            "presets": presets,
        },
        "ability": dict({
            "grade": ab_raw.get("ability_grade") or "",
            "no": ab_no,
            "equipped_no": ab_no,
            "ability_info": ab_cur,
        }, **ab_presets),
        "union_raider": {
            "use_preset_no": ur_no,
            "equipped_no": ur_no,
            "union_state_stat": ur_cur,
            "union_state_stat_preset": ur_rows,
            # v195 — 유니온 공격대원 효과(49줄) — RECON 일반 월드가 장착 여부와 무관하게 이 값을 써요
            "union_raider_stat": [str(x) for x in (ur_raw.get("union_raider_stat") or []) if x],
        },
        "links": dict({
            "active": lk_cur,
            "equipped_no": lk_equipped,
            "owned": lk_owned,
        }, **lk_presets),
        "hexa": {"character_hexa_core_equipment": cores},
        "sets": top_sets,
        "hyper": top_hyper,
    }
    # v176 — 길드 공통 스킬(guild/id → guild/basic) + RECON 블록
    guild_basic = {}
    try:
        gn = (basic.get("character_guild_name") or "").strip()
        wn = (basic.get("world_name") or "").strip()
        if gn:
            gi = nx("guild/id?guild_name=" + urllib.parse.quote(gn) + "&world_name=" + urllib.parse.quote(wn), key=key) or {}
            gid = gi.get("oguild_id")
            if gid:
                guild_basic = nx("guild/basic?oguild_id=" + urllib.parse.quote(gid), key=key) or {}
    except Exception:
        guild_basic = {}
    try:
        payload["recon"] = _recon_block(data, basic, guild_basic)
    except Exception:
        pass
    _cput(ckey, payload)
    return payload


# ── 실시간 경매장 시세 (메이플증권 mitemprice.kr) ─────────────────
#   · 프런트의 「🔄 현재 시세 불러오기」 버튼을 눌렀을 때만 호출된다(자동 호출 없음).
#   · 1순위: https://mitemprice.kr/api.php (사이트가 쓰는 JSON — 일별 가격 이력)
#     2순위: https://mitemprice.kr/ HTML SSR 시세표(simpleItemsTable1/2 · eternalTableBody)
#   · 둘 다 실패하면 ok:false + 고정 참고 시세(fallback)를 502 로 돌려줘요.
#   · functions/api/price.js(Cloudflare Pages Function)와 같은 규칙·같은 출력 모양.
PRICE_API_URL = "https://mitemprice.kr/api.php"
PRICE_HTML_URL = "https://mitemprice.kr/"
PRICE_SOURCE = "itemprice.kr"
PRICE_SOURCE_NAME = "아이템프라이스"
PRICE_TTL = 300
PRICE_UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
            "(KHTML, like Gecko) Chrome/126.0 Safari/537.36")
PRICE_HEADERS = {
    "User-Agent": PRICE_UA,
    "Accept": "application/json, text/html;q=0.9, */*;q=0.5",
    "Accept-Language": "ko-KR,ko;q=0.9",
    "Referer": "https://mitemprice.kr/",
}
PRICE_HEADERS_HTML = dict(PRICE_HEADERS, Accept="text/html,application/xhtml+xml;q=0.9,*/*;q=0.5")
PRICE_GROUP_ORDER = ["칠흑", "여명", "시드링", "에테르넬", "조각·재화", "기타"]
PRICE_GROUP_MAP = {
    "칠흑": ("루즈 컨트롤 머신 마크", "마력이 깃든 안대", "몽환의 벨트", "거대한 공포", "고통의 근원",
           "커맨더 포스 이어링", "컴플리트 언더컨트롤", "창세의 뱃지", "블랙 하트", "미트라의 분노", "마도서",
           "근원의 속삭임", "죽음의 맹세", "불멸의 유산", "황홀한 악몽", "굶주리는 핏빛 원혼"),
    "여명": ("블랙빈 마크", "파풀라투스 마크", "도미네이터", "트와일라이트 마크", "에스텔라 이어링",
           "데이브레이크 펜던트", "가디언 엔젤 링"),
    "시드링": ("리스트레인트 링", "컨티뉴어스 링"),
    "조각·재화": ("솔 에르다 조각", "생명의 연마석", "신념의 연마석", "영롱한 달빛 포션",
              "1단계 소울 에테르", "2단계 소울 에테르", "3단계 소울 에테르", "4단계 소울 에테르"),
}
PRICE_ETERNAL_JOBS = (("나이트", "전사"), ("메이지", "마법사"), ("아처", "궁수"), ("시프", "도적"), ("파이렛", "해적"))
PRICE_SLOT_MAP = {"어깨장식": "견장"}
PRICE_SLOT_ORDER = ["모자", "상의", "하의", "견장", "장갑", "신발", "망토"]
PRICE_JOB_ORDER = ["전사", "마법사", "궁수", "도적", "해적"]

# 실패 시 내려주는 고정 참고 시세 — 2026-12-16 메이플증권 본 서버 기준 스냅샷
#   (이름, 현재 메소, 직전 메소, 분류, 에테르넬 직업 or "")
PRICE_FALLBACK_RAW = [
    ("미트라의 분노", 1500000000, 1511111111, "엠블럼", ""),
    ("마도서", 2499999999, 2560000000, "포켓", ""),
    ("루즈 컨트롤 머신 마크", 1555555555, 1400000000, "얼굴장식", ""),
    ("마력이 깃든 안대", 3424999999, 3000000000, "눈장식", ""),
    ("몽환의 벨트", 3799999989, 3600000000, "벨트", ""),
    ("거대한 공포", 3777777777, 3700000000, "반지", ""),
    ("고통의 근원", 5099999999, 4900000000, "펜던트", ""),
    ("커맨더 포스 이어링", 1298888888, 1197000000, "귀고리", ""),
    ("컴플리트 언더컨트롤", 13600000000, 14800000000, "하트", ""),
    ("창세의 뱃지", 13999999999, 14888888888, "뱃지", ""),
    ("블랙 하트", 1444299996, 1443000000, "기타", ""),
    ("파풀라투스 마크", 449999999, 377777777, "얼굴장식", ""),
    ("블랙빈 마크", 244444444, 200000000, "눈장식", ""),
    ("도미네이터", 1100000000, 1044444444, "펜던트", ""),
    ("리스트레인트 링", 3044444444, 2999999999, "반지", ""),
    ("컨티뉴어스 링", 2300000000, 2487766666, "반지", ""),
    ("솔 에르다 조각", 5218888, 5332222, "기타", ""),
    ("생명의 연마석", 499900000, 519999999, "소비", ""),
    ("신념의 연마석", 1800000000, 1811111111, "소비", ""),
    ("에테르넬 나이트헬름", 5000000, 3988888, "모자", "전사"),
    ("에테르넬 나이트아머", 9555555, 4888888, "상의", "전사"),
    ("에테르넬 나이트팬츠", 8666666, 6500000, "하의", "전사"),
    ("에테르넬 나이트숄더", 6000000, 1999999, "어깨장식", "전사"),
    ("에테르넬 나이트글러브", 439999999, 444444443, "장갑", "전사"),
    ("에테르넬 나이트슈즈", 419888888, 422222222, "신발", "전사"),
    ("에테르넬 나이트케이프", 420000000, 444444444, "망토", "전사"),
]


def _price_now_iso():
    return time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())


def _price_kst_ymd():
    return time.strftime("%Y-%m-%d", time.gmtime(time.time() + 9 * 3600))


def _price_jsround(x):
    """JS Math.round 와 같은 반올림(음수 포함 floor(x+0.5))."""
    try:
        return int(math.floor(float(x) + 0.5))
    except Exception:
        return 0


def _price_days_between(a, b):
    try:
        ta = time.mktime(time.strptime(str(a)[:10], "%Y-%m-%d"))
        tb = time.mktime(time.strptime(str(b)[:10], "%Y-%m-%d"))
        return abs(int(round((tb - ta) / 86400.0)))
    except Exception:
        return 10 ** 9


def _price_group(name):
    nm = str(name or "").strip()
    if nm.startswith("에테르넬"):
        return "에테르넬"
    for g, names in PRICE_GROUP_MAP.items():
        if nm in names:
            return g
    return "기타"


def _price_scale(meso):
    man = _price_jsround(meso / 10000.0)
    if man < 1000:
        return "만", man
    return "억", _price_jsround(meso / 1e6) / 100.0


def _price_abs_text(v, unit):
    if unit == "만":
        return "{:,}만".format(_price_jsround(v))
    return "{:.2f}억".format(_price_jsround(v * 100) / 100.0)


def _price_fmt_item(name, meso, prev_meso, date, server, category, group, extra=None):
    meso = max(0, int(meso))
    unit, val = _price_scale(meso)
    if unit == "만":
        price = int(val)
        display = "{:,}만".format(price)
    else:
        price = float(val)
        display = "{:.2f}억".format(price)
    diff = None
    diff_meso = None
    diff_pct = None
    diff_text = "-"
    direction = "flat"
    if prev_meso is not None:
        prev_meso = max(0, int(prev_meso))
        diff_meso = meso - prev_meso
        if unit == "만":
            diff = int(_price_jsround(diff_meso / 10000.0))
        else:
            diff = _price_jsround(diff_meso / 1e6) / 100.0
        if diff == 0:
            diff = 0
        if diff > 0:
            direction = "up"
            diff_text = "▲" + _price_abs_text(diff, unit)
        elif diff < 0:
            direction = "down"
            diff_text = "▼" + _price_abs_text(-diff, unit)
        else:
            direction = "flat"
            diff_text = "-"
        if prev_meso > 0:
            diff_pct = _price_jsround(diff_meso / float(prev_meso) * 1000) / 10.0
    it = {
        "name": str(name or "").strip(),
        "price": price, "unit": unit, "diff": diff,
        "server": server or "본 서버",
        "date": str(date or "")[:10],
        "group": group or _price_group(name),
        "category": category or "",
        "meso": meso,
        "prevMeso": (int(prev_meso) if prev_meso is not None else None),
        "diffMeso": diff_meso, "diffPct": diff_pct,
        "dir": direction, "display": display, "diffText": diff_text,
    }
    if extra:
        for k, v in extra.items():
            if v is not None and v != "":
                it[k] = v
    return it


def _price_sort(items):
    def key(it):
        g = it.get("group") or "기타"
        gr = PRICE_GROUP_ORDER.index(g) if g in PRICE_GROUP_ORDER else 99
        if g == "에테르넬":
            s = it.get("slot") or ""
            j = it.get("job") or ""
            sr = PRICE_SLOT_ORDER.index(s) if s in PRICE_SLOT_ORDER else 99
            jr = PRICE_JOB_ORDER.index(j) if j in PRICE_JOB_ORDER else 99
            return (gr, sr, jr)
        order = it.get("order")
        order = 999 if order is None else int(order)
        return (gr, order, -float(it.get("meso") or 0))
    return sorted(items, key=key)


def _price_norm_history(row):
    h = row.get("priceHistory") if isinstance(row, dict) else None
    if not isinstance(h, list):
        return []
    hs = [x for x in h if isinstance(x, dict) and x.get("date") and x.get("price") is not None]
    hs.sort(key=lambda x: str(x.get("date")))
    return hs


def _price_clean_rows(rows):
    out = []
    for r in rows or []:
        if not isinstance(r, dict):
            continue
        vis = 1 if r.get("is_visible") is None else int(r.get("is_visible") or 0)
        if vis == 0:
            continue
        h = _price_norm_history(r)
        if not h:
            continue
        last = h[-1]
        prev = h[-2] if len(h) >= 2 else None
        try:
            meso = int(float(last.get("price") or 0))
        except Exception:
            continue
        if meso <= 0:
            continue
        prev_meso = None
        if prev is not None:
            try:
                p = int(float(prev.get("price") or 0))
                prev_meso = p if p > 0 else None
            except Exception:
                prev_meso = None
        out.append({"row": r, "meso": meso, "prev": prev_meso, "date": str(last.get("date"))[:10]})
    return out


def _price_aggregate(name, category, variants, server_name):
    if not variants:
        return None
    cur = min(variants, key=lambda v: v["meso"])
    prevs = [v["prev"] for v in variants if v["prev"] is not None and v["prev"] > 0]
    prev_meso = min(prevs) if prevs else None
    rn = str(cur["row"].get("name") or "")
    detail = ("최저 " + (rn.split(":")[-1].strip())) if name == "미트라의 분노" else ("최저 " + rn)
    return _price_fmt_item(name, cur["meso"], prev_meso, cur["date"], server_name, category, "칠흑",
                          {"detail": detail.strip(), "order": 0 if name == "미트라의 분노" else 1})


def _price_items_from_rows(rows, server_name):
    cl = _price_clean_rows(rows)
    mitra = [x for x in cl if "미트라의 분노" in str(x["row"].get("name") or "")]
    books = [x for x in cl if "마도서" in str(x["row"].get("name") or "")]
    used = set(id(x) for x in mitra) | set(id(x) for x in books)
    items = []
    if mitra:
        a = _price_aggregate("미트라의 분노", "엠블럼", mitra, server_name)
        if a:
            items.append(a)
    if books:
        a = _price_aggregate("마도서", "포켓", books, server_name)
        if a:
            items.append(a)
    for x in cl:
        if id(x) in used:
            continue
        r = x["row"]
        nm = str(r.get("name") or "").strip()
        if not nm or nm in ("미트라의 분노", "마도서"):
            continue
        cat = str(r.get("category") or "")
        group = _price_group(nm)
        extra = {"order": _int(r.get("display_order"), 999)}
        if group == "에테르넬":
            job = ""
            for k, j in PRICE_ETERNAL_JOBS:
                if k in nm:
                    job = j
                    break
            extra["job"] = job
            extra["slot"] = PRICE_SLOT_MAP.get(cat, cat)
        items.append(_price_fmt_item(nm, x["meso"], x["prev"], x["date"], server_name, cat, group, extra))
    return items


def _price_from_api(j, fetched_at):
    if not isinstance(j, dict) or j.get("success") is False:
        return None
    rows = j.get("data")
    if not isinstance(rows, list) or not rows:
        return None
    vis = {}
    for v in (j.get("visibility") or []):
        if isinstance(v, dict):
            vis[str(v.get("server") or "")] = int(v.get("is_visible") or 0) != 0
    by_server = {}
    for r in rows:
        if not isinstance(r, dict):
            continue
        srv = str(r.get("server") or "").strip()
        if srv not in ("scania", "challengers"):
            continue
        by_server.setdefault(srv, []).append(r)

    def max_date(rs):
        d = ""
        for r in rs:
            h = _price_norm_history(r)
            if h and str(h[-1].get("date"))[:10] > d:
                d = str(h[-1].get("date"))[:10]
        return d

    scan_date = max_date(by_server.get("scania", []))
    servers = []
    out = []
    for srv, label in (("scania", "본 서버"), ("challengers", "챌린져스")):
        rs = by_server.get(srv, [])
        if not rs:
            continue
        ld = max_date(rs)
        visible = vis.get(srv, True)
        fresh = True
        if srv != "scania" and ld:
            fresh = (_price_days_between(ld, scan_date) <= 3) if scan_date else (_price_days_between(ld, _price_kst_ymd()) <= 3)
        available = bool(visible and fresh and ld)
        info = {"key": srv, "name": label, "date": ld, "available": available, "visible": visible, "fresh": fresh}
        if not available:
            if not visible:
                info["reason"] = "%s이 %s 시세를 지금 공개하지 않아요" % (PRICE_SOURCE_NAME, label)
            elif not fresh:
                info["reason"] = "%s 시세 마지막 갱신 %s — 현재 시세 아님" % (label, ld)
        servers.append(info)
        if available:
            out.extend(_price_items_from_rows(rs, label))
    if not out:
        return None
    return {
        "ok": True, "source": PRICE_SOURCE, "sourceName": PRICE_SOURCE_NAME,
        "fetchedAt": fetched_at or _price_now_iso(),
        "date": scan_date or (servers[0]["date"] if servers else ""),
        "server": "본 서버", "via": "api", "cached": False,
        "servers": servers, "items": _price_sort(out),
        "notes": ["단위: 1,000만 미만은 만, 그 이상은 억(소수 2자리)", "변동은 직전 기록 대비"],
    }


def _price_slice_by_id(html_text, ident, close_tag):
    m = re.search(r"<[^>]*\bid=[\"']%s[\"'][^>]*>" % re.escape(ident), html_text, re.I)
    if not m:
        return ""
    end = html_text.lower().find("</" + close_tag.lower() + ">", m.end())
    if end < 0:
        return ""
    start = html_text.rfind("<", 0, m.start() + 1)
    return html_text[start if start >= 0 else m.start():end + len(close_tag) + 3]


def _price_strip_tags(s):
    return re.sub(r"<[^>]*>", " ", str(s if s is not None else ""))


def _price_norm_text(s):
    return re.sub(r"\s+", " ", _price_strip_tags(s)).strip()


def _price_parse_text(t):
    s = str(t if t is not None else "").strip()
    if not s:
        return None
    unit = "만" if "만" in s else "억"
    m = re.search(r"([\d,]+(?:\.\d+)?)", s)
    if not m:
        return None
    try:
        v = float(m.group(1).replace(",", ""))
    except Exception:
        return None
    return v, unit


def _price_parse_diff(t):
    s = str(t if t is not None else "").strip()
    if not s or not re.search(r"\d", s):
        return None
    p = _price_parse_text(s)
    if not p:
        return None
    sign = 1 if "↑" in s else (-1 if "↓" in s else 0)
    if not sign:
        return None
    return p[0] * sign, p[1]


def _price_md_to_iso(mo, dd):
    kst = time.gmtime(time.time() + 9 * 3600)
    y = kst.tm_year
    now_m = kst.tm_mon
    if mo > now_m:
        y -= 1
    return "%04d-%02d-%02d" % (y, mo, dd)


def _price_parse_html(html_text, fetched_at):
    if not isinstance(html_text, str) or len(html_text) < 500:
        return None
    items = []
    seen = set()
    max_date = ""
    for tid in ("simpleItemsTable1", "simpleItemsTable2"):
        chunk = _price_slice_by_id(html_text, tid, "table")
        if not chunk:
            continue
        trs = re.findall(r"<tr[^>]*>[\s\S]*?</tr>", chunk, re.I)
        for tr in trs:
            tds = re.findall(r"<td[^>]*>([\s\S]*?)</td>", tr, re.I)
            if len(tds) < 3:
                continue
            alt = re.search(r"alt=[\"']([^\"']+)[\"']", tds[0], re.I)
            if alt:
                name = _html.unescape(alt.group(1)).strip()
            else:
                name = _price_norm_text(re.sub(r">\s*\d{1,2}/\d{1,2}\s*<", "><", tds[0])).strip()
            if not name or len(name) > 40:
                continue
            pt = _price_parse_text(_price_norm_text(tds[1]))
            if not pt:
                continue
            meso = int(_price_jsround(pt[0] * (10000 if pt[1] == "만" else 100000000)))
            if meso <= 0:
                continue
            prev_meso = None
            dt = _price_parse_diff(_price_norm_text(tds[2]))
            if dt:
                dm = int(_price_jsround(dt[0] * (10000 if dt[1] == "만" else 100000000)))
                prev_meso = max(0, meso - dm)
            dmatch = re.search(r">(\d{1,2})/(\d{1,2})<", tds[0])
            date = _price_md_to_iso(int(dmatch.group(1)), int(dmatch.group(2))) if dmatch else _price_kst_ymd()
            if date > max_date:
                max_date = date
            key = name + "|" + str(meso) + "|" + date
            if key in seen:
                continue
            seen.add(key)
            group = _price_group(name)
            extra = {}
            if group == "에테르넬":
                extra["job"] = ""
                extra["slot"] = ""
            items.append(_price_fmt_item(name, meso, prev_meso, date, "본 서버", "", group, extra))

    # 에테르넬 표 — 부위 × 직업(전사·법사·궁수·도적·해적), 값은 항상 억(소수 2자리)
    ebody = _price_slice_by_id(html_text, "eternalTableBody", "tbody")
    if ebody:
        for tr in re.findall(r"<tr[^>]*>[\s\S]*?</tr>", ebody, re.I):
            pm = re.search(r"class=[\"']eternal-item-name[\"'][^>]*>([^<]+)<", tr, re.I)
            if not pm:
                continue
            part = _html.unescape(pm.group(1)).strip()
            prices = re.findall(r"class=[\"']eternal-price[\"'][^>]*>([^<]+)<", tr, re.I)
            changes = re.findall(r"class=[\"']eternal-change-(up|down|neutral)[\"'][^>]*>([^<]*)<", tr, re.I)
            change_txts = [c[1].strip() for c in changes]
            for i, job in enumerate(PRICE_JOB_ORDER):
                if i >= len(prices):
                    break
                try:
                    pn = float(prices[i].strip().replace(",", ""))
                except Exception:
                    continue
                if pn < 0:
                    continue
                meso = int(_price_jsround(pn * 100000000))
                prev_meso = None
                ch = change_txts[i] if i < len(change_txts) else ""
                if re.search(r"\d", ch):
                    cv = re.search(r"([\d.]+)", ch)
                    if cv:
                        try:
                            cval = float(cv.group(1))
                            dm = int(_price_jsround(cval * (10000 if "만" in ch else 100000000)))
                            sign = 1 if "↑" in ch else (-1 if "↓" in ch else 0)
                            if sign:
                                prev_meso = max(0, meso - sign * dm)
                        except Exception:
                            prev_meso = None
                nm = "에테르넬 %s (%s)" % (part, job)
                key = nm + "|" + str(meso)
                if key in seen:
                    continue
                seen.add(key)
                items.append(_price_fmt_item(
                    nm, meso, prev_meso, max_date or _price_kst_ymd(), "본 서버", part, "에테르넬",
                    {"job": job, "slot": PRICE_SLOT_MAP.get(part, part)}))

    if len(items) < 5:
        return None
    d = max_date or _price_kst_ymd()
    return {
        "ok": True, "source": PRICE_SOURCE, "sourceName": PRICE_SOURCE_NAME,
        "fetchedAt": fetched_at or _price_now_iso(), "date": d,
        "server": "본 서버", "via": "html", "cached": False,
        "servers": [{"key": "scania", "name": "본 서버", "date": d, "available": True,
                     "visible": True, "fresh": True}],
        "items": _price_sort(items),
        "notes": ["HTML 시세표에서 파싱했어요", "챌린져스 시세는 HTML에 없어 본 서버만 표시해요"],
    }


def _price_fallback(error, fetched_at=None):
    items = []
    for name, meso, prev_meso, category, job in PRICE_FALLBACK_RAW:
        group = _price_group(name)
        extra = {"fallback": True}
        if group == "에테르넬":
            extra["job"] = job
            extra["slot"] = PRICE_SLOT_MAP.get(category, category)
        items.append(_price_fmt_item(name, meso, prev_meso, "2026-12-16", "본 서버", category, group, extra))
    return {
        "ok": False, "source": PRICE_SOURCE, "sourceName": PRICE_SOURCE_NAME,
        "fetchedAt": fetched_at or _price_now_iso(), "date": "2026-12-16",
        "error": error or ("%s(%s)에서 시세를 불러오지 못했어요." % (PRICE_SOURCE_NAME, PRICE_SOURCE)),
        "fallback": _price_sort(items),
        "fallbackNote": "2026-12-16 기준 고정 참고 시세예요 — 실시간 경매장 시세가 아니에요.",
    }


def _price_live(force=False):
    if not force:
        hit = _cget("price_live_v4", ttl=PRICE_TTL)
        if isinstance(hit, dict) and hit.get("ok"):
            return dict(hit, cached=True)
    import urllib.request, urllib.parse
    try:
        req = urllib.request.Request(
            "https://api.itemprice.kr/api-next/clean-ticker",
            headers={"User-Agent": PRICE_UA, "Accept": "application/json"},
        )
        with urllib.request.urlopen(req, timeout=8) as r:
            ticker = json.loads(r.read().decode("utf-8"))
    except Exception as e:
        return (None, str(e))
    rows = ticker.get("rows") if isinstance(ticker, dict) else None
    if not rows:
        return (None, "empty clean-ticker")

    def _fmt_pu(m):
        if m >= 1e8:
            return round(m / 1e8, 2), "억"
        if m >= 1e4:
            return round(m / 1e4, 1), "만"
        return m, "메소"

    def _grp(row):
        cls = str(row.get("item_class_label") or row.get("item_class") or row.get("collection_group") or "")
        nm = str(row.get("item_name") or "")
        if "에테르넬" in cls or nm.startswith("에테르넬"): return "에테르넬"
        if "아케인" in cls or nm.startswith("아케인"): return "아케인셰이드"
        if "칠흑" in cls: return "칠흑"
        if "여명" in cls: return "여명"
        if "광휘" in cls: return "광휘"
        if any(k in nm for k in ("리스트레인트", "컨티뉴어스", "웨폰퍼프", "리스크테이커")): return "시드링"
        return cls or "기타"

    def _job(row):
        j = str(row.get("job") or "")
        nm = str(row.get("item_name") or "")
        if j and j != "공용": return j
        if "나이트" in nm or "전사" in nm: return "전사"
        if "메이지" in nm or "마법사" in nm: return "마법사"
        if "아처" in nm or "궁수" in nm: return "궁수"
        if "시프" in nm or "도적" in nm: return "도적"
        if "파이렛" in nm or "해적" in nm: return "해적"
        return "공용"

    items, seen, latest_day = [], set(), ""
    for row in rows:
        nm = str(row.get("item_name") or "").strip()
        meso = int(row.get("avg_price_meso") or row.get("min_price_meso") or 0)
        if not nm or meso <= 0 or row.get("is_weapon") or nm in seen:
            continue
        seen.add(nm)
        pr, un = _fmt_pu(meso)
        day = str(row.get("captured_day_text") or "").replace(".", "-")
        if day > latest_day:
            latest_day = day
        items.append({
            "name": nm, "group": _grp(row), "job": _job(row),
            "slot": str(row.get("item_slot") or ""),
            "price": pr, "unit": un, "meso": meso,
            "diff": 0, "diffPct": None, "dir": str(row.get("direction") or "flat"), "day": day,
        })

    for ring_nm in ("리스트레인트 링", "컨티뉴어스 링"):
        try:
            su = "https://api.itemprice.kr/api-next/search?q=" + urllib.parse.quote(ring_nm) + "&limit=8"
            req2 = urllib.request.Request(su, headers={"User-Agent": PRICE_UA, "Accept": "application/json"})
            with urllib.request.urlopen(req2, timeout=6) as r2:
                sr = json.loads(r2.read().decode("utf-8"))
            pool = [x for x in (sr.get("items") or []) if int(x.get("special_ring_level") or 0) == 4 and int(x.get("price_meso") or 0) > 0]
            if not pool:
                pool = [x for x in (sr.get("items") or []) if int(x.get("price_meso") or 0) > 0]
            if pool:
                pool.sort(key=lambda x: int(x.get("price_meso") or 0))
                mid = pool[len(pool) // 2]
                meso = int(mid["price_meso"])
                pr, un = _fmt_pu(meso)
                items.append({
                    "name": ring_nm, "group": "시드링", "job": "공용", "slot": "반지",
                    "price": pr, "unit": un, "meso": meso, "diff": 0, "diffPct": None, "dir": "flat",
                    "day": str(mid.get("captured_day_text") or "").replace(".", "-"),
                })
        except Exception:
            pass

    def _valid_pot_2(it):
        s_max = int(it.get("scissors_max") or 0)
        s_rem = int(it.get("scissors_remain") or 0)
        if s_max > 0 and (s_rem / s_max) <= 0.30:
            return False
        lines = it.get("potential_lines") or []
        hits = sum(1 for ln in lines if any(k in str(ln) for k in ("STR", "DEX", "INT", "LUK", "올스탯", "HP", "크리티컬 데미지")))
        return hits >= 2

    def _add_valid_cnt(it):
        lines = it.get("additional_lines") or []
        return sum(1 for ln in lines if any(k in str(ln) for k in ("STR", "DEX", "INT", "LUK", "올스탯", "HP", "공격력", "마력", "9레벨", "크리티컬 데미지")))

    def _fetch_finished(nm):
        try:
            su = "https://api.itemprice.kr/api-next/search?q=" + urllib.parse.quote(nm) + "&limit=100"
            req_f = urllib.request.Request(su, headers={"User-Agent": PRICE_UA, "Accept": "application/json"})
            with urllib.request.urlopen(req_f, timeout=6) as rf:
                sr = json.loads(rf.read().decode("utf-8"))
            pool = [x for x in (sr.get("items") or []) if x.get("item_name") == nm and int(x.get("price_meso") or 0) > 0 and _valid_pot_2(x)]
            res_f = {}
            for key, s_lo, s_hi, pg in (("e18", 17, 19, 2), ("u18", 17, 19, 3), ("l18", 17, 19, 4), ("l22", 22, 22, 4)):
                base_p = [x for x in pool if s_lo <= int(x.get("starforce") or 0) <= s_hi and int(x.get("potential_grade") or 0) == pg]
                sub0 = sorted([int(x["price_meso"]) for x in base_p if int(x.get("additional_grade") or 0) <= 1 or _add_valid_cnt(x) == 0])
                sub_ae1 = sorted([int(x["price_meso"]) for x in base_p if int(x.get("additional_grade") or 0) == 2 and _add_valid_cnt(x) == 1])
                sub2 = sorted([int(x["price_meso"]) for x in base_p if int(x.get("additional_grade") or 0) >= 2 and _add_valid_cnt(x) >= 2])
                if sub0:
                    res_f[key] = {"meso": sub0[len(sub0) // 2], "n": len(sub0), "add": "에디 레어·0줄"}
                elif base_p:
                    sub_all = sorted([int(x["price_meso"]) for x in base_p])
                    res_f[key] = {"meso": sub_all[len(sub_all) // 2], "n": len(sub_all), "add": "에디 혼합"}
                if sub_ae1:
                    res_f[key + "_ae1"] = {"meso": sub_ae1[len(sub_ae1) // 2], "n": len(sub_ae1), "add": "에디 에픽 1줄"}
                if sub2:
                    res_f[key + "_a2"] = {"meso": sub2[len(sub2) // 2], "n": len(sub2), "add": "에디 에픽 2줄+"}
            return nm, res_f
        except Exception:
            return nm, {}

    fin_names = (
        "마력이 깃든 안대", "거대한 공포", "루즈 컨트롤 머신 마크", "커맨더 포스 이어링",
        "몽환의 벨트", "고통의 근원", "트와일라이트 마크", "에스텔라 이어링",
        "데이브레이크 펜던트", "가디언 엔젤 링",
    )
    finished = {}
    try:
        from concurrent.futures import ThreadPoolExecutor
        with ThreadPoolExecutor(max_workers=6) as ex:
            for nm_f, rf_map in ex.map(_fetch_finished, fin_names):
                if rf_map:
                    finished[nm_f] = rf_map
    except Exception:
        pass

    out = {
        "ok": True,
        "source": "itemprice.kr",
        "sourceName": "아이템프라이스",
        "server": "본 서버",
        "date": latest_day or time.strftime("%Y-%m-%d"),
        "count": len(items),
        "items": items,
        "finished": finished,
    }
    _cput("price_live_v5", out)
    return out

_PRICE_WARM_LOCK = threading.Lock()
_PRICE_WARMING = False

def _warm_price_bg():
    global _PRICE_WARMING
    if isinstance(_cget("price_live_v5", ttl=PRICE_TTL), dict):
        return
    with _PRICE_WARM_LOCK:
        if _PRICE_WARMING:
            return
        _PRICE_WARMING = True
    def _run():
        global _PRICE_WARMING
        try:
            _price_live(False)
        except Exception:
            pass
        finally:
            _PRICE_WARMING = False
    threading.Thread(target=_run, daemon=True).start()


# ════════════════════════════════════════════════════════════════════════
# v204 — 서버 DB 상태 (비밀번호 없음 · 사용자 확정 3종만 저장)
#   · GET  /api/state?name=<닉네임>  → {ok, name, state, storage:"json"}
#   · POST /api/state?name=<닉네임>  → 병합 저장(보스 누적 · 목표/패스 · 해방 흔적)
#   · 저장 대상: boss_clears · goal/passes · liberation_traces
#     (체크리스트 ch5k_prog_* · 메모 · 겨울 보약은 저장하지 않음 — 보약은 API 역산)
#   · Cloudflare Pages 쪽은 functions/api/state.js 가 같은 규칙(D1/KV)으로 처리해요.
# ════════════════════════════════════════════════════════════════════════
STATE_VERSION = 1
STATE_SEED_BOSS = {
    "뢰잔": {
        "zakum": "chaos", "magnus": "hard", "vellum": "chaos", "papulatus": "chaos",
        "lotus": "hard", "damien": "hard", "guardian-angel-slime": "chaos", "lucid": "hard",
        "will": "hard", "giant-monster-gloom": "chaos", "verus-hilla": "hard",
        "guard-captain-darknell": "hard", "meilin": "normal", "chosen-seren": "normal",
        "kalos-the-guardian": "easy", "hilde": "normal",
    },
}
_DIFF_RANK = {"easy": 1, "normal": 2, "hard": 3, "chaos": 4, "extreme": 5}
_STATE_MEM_LOCK = threading.Lock()


def _state_file(name):
    safe = hashlib.sha1(("ch5-state|" + name).encode("utf-8")).hexdigest()[:20]
    return os.path.join(DATA_DIR, "state_" + safe + ".json")


def _state_clean_name(name):
    return re.sub(r"\s+", " ", str(name or "")).strip()[:40]


def _state_empty(name):
    api = dict(STATE_SEED_BOSS.get(name) or {})
    return {
        "v": STATE_VERSION, "name": name,
        "boss_api": api, "boss_manual": {}, "boss_clears": dict(api),
        "goal": None, "passes": None, "liberation_traces": None,
        "lib_held_manual": None,
        "updated_at": "", "rev": 0,
    }


def _state_effective(st):
    """boss_api + boss_manual(수동 변경·미격파 "") → 보여 줄 boss_clears."""
    out = {}
    for k, v in (st.get("boss_api") or {}).items():
        if isinstance(k, str) and isinstance(v, str) and v:
            out[k] = v
    man = st.get("boss_manual") or {}
    for k, v in man.items():
        if not isinstance(k, str):
            continue
        if v == "":
            out[k] = ""          # 사용자가 «미격파»로 덮어쓴 tombstone — API 자동 누적이 되살리지 않는다
        elif isinstance(v, str) and v:
            out[k] = v
    return out


def _state_lib_held(v):
    """v226 — 현황판 「흔적 입력」 값(0~6500 정수) 또는 None."""
    if isinstance(v, bool) or not isinstance(v, (int, float)):
        return None
    try:
        return max(0, min(6500, int(v)))
    except Exception:
        return None


def _state_public(st):
    out = {
        "v": st.get("v") or STATE_VERSION, "name": st.get("name") or "",
        "boss_clears": _state_effective(st),
        "boss_manual": dict(st.get("boss_manual") or {}),
        "goal": st.get("goal"), "passes": st.get("passes"),
        "liberation_traces": None,
        "lib_held_manual": _state_lib_held(st.get("lib_held_manual")),
        "updated_at": st.get("updated_at") or "", "rev": int(st.get("rev") or 0),
    }
    lt = st.get("liberation_traces")
    if isinstance(lt, dict):
        base = lt.get("base_traces")
        bat = str(lt.get("base_at") or "")
        after, items = 0, []
        for e in (lt.get("clears") or []):
            if not isinstance(e, dict):
                continue
            at = str(e.get("at") or "")
            if bat and at <= bat:
                continue
            try:
                b = int(e.get("base") or 0)
            except Exception:
                b = 0
            if b > 0:
                after += b
                items.append(e)
        eff1 = min(6500, int(base or 0) + after) if isinstance(base, (int, float)) else None
        out["liberation_traces"] = {
            "base_traces": int(base) if isinstance(base, (int, float)) else None,
            "base_at": bat, "clears": list(lt.get("clears") or []),
            "after_traces": after, "effective_1x": eff1,
        }
    return out


def _state_load(name):
    p = _state_file(name)
    try:
        with open(p, encoding="utf-8") as f:
            raw = json.load(f)
        if isinstance(raw, dict):
            st = _state_empty(name)
            st.update(raw)
            return st
    except Exception:
        pass
    return _state_empty(name)


def _state_save(name, st):
    try:
        os.makedirs(DATA_DIR, exist_ok=True)
        p = _state_file(name)
        tmp = p + ".tmp"
        with open(tmp, "w", encoding="utf-8") as f:
            json.dump(st, f, ensure_ascii=False, separators=(",", ":"))
        os.replace(tmp, p)
        return True
    except Exception:
        return False


def _state_merge(name, body):
    with _STATE_MEM_LOCK:
        st = _state_load(name)
        body = body if isinstance(body, dict) else {}
        api = dict(st.get("boss_api") or {})
        man = dict(st.get("boss_manual") or {})
        changed = False

        # 1) API 스케줄러에서 한 번이라도 격파된 보스 자동 누적 (수동 미격파·수동 변경은 건드리지 않음)
        acs = body.get("api_cleared_sel")
        if isinstance(acs, dict):
            for bid, diff in acs.items():
                bid = str(bid or "")[:64]
                diff = str(diff or "").lower()[:16]
                if not bid or not diff:
                    continue
                if bid in man:
                    continue                       # 사용자가 직접 건드린 보스는 수동값 유지 ("" 포함)
                cur = api.get(bid) or ""
                if _DIFF_RANK.get(diff, 0) > _DIFF_RANK.get(cur, 0):
                    api[bid] = diff; changed = True

        # 2) 수동 입력·변경·미격파 덮어쓰기 — 누르는 즉시 DB 반영
        bs = body.get("boss_set")
        if isinstance(bs, dict):
            bid = str(bs.get("id") or "")[:64]; diff = str(bs.get("diff") or "").lower()[:16]
            if bid and diff:
                man[bid] = diff; changed = True
        bu = body.get("boss_unset")
        if isinstance(bu, str) and bu.strip():
            bid = bu.strip()[:64]
            if man.get(bid) != "":
                man[bid] = ""; changed = True
        if body.get("boss_clear_overrides") is True:
            if man:
                man = {}; changed = True
        bulk = body.get("boss_bulk")
        if isinstance(bulk, dict):
            for bid, diff in bulk.items():
                bid = str(bid or "")[:64]; diff = str(diff or "").lower()[:16]
                if bid and diff and bid not in api and bid not in man:
                    api[bid] = diff; changed = True
                    # 로컬 기존 기록은 수동값으로도 남긴다
                    man[bid] = diff

        # 3) 목표 · 패스 설정
        if "goal" in body and isinstance(body.get("goal"), str) and body.get("goal"):
            g = body.get("goal")[:32]
            if st.get("goal") != g:
                st["goal"] = g; changed = True
        if isinstance(body.get("passes"), dict):
            pp = body["passes"]
            norm_pp = {k: bool(pp.get(k)) for k in ("expPass", "premPass", "genPass", "genPlus")}
            if st.get("passes") != norm_pp:
                st["passes"] = norm_pp; changed = True

        # 3-2) v226 — 현황판 「흔적 입력」 직접 입력 보유 흔적 (계산기 liberation_traces 와 별개 필드)
        if "lib_held_manual" in body:
            raw_lh = body.get("lib_held_manual")
            nv = _state_lib_held(raw_lh) if raw_lh not in (None, "") else None
            if st.get("lib_held_manual") != nv:
                st["lib_held_manual"] = nv; changed = True

        # 4) 해방 보유 흔적 — base_traces·base_at 저장 + base_at 이후 격파만 (리셋 키+보스 id) 중복 없이 누적
        lt = st.get("liberation_traces")
        if body.get("lib_auto") is True:
            if lt is not None:
                lt = None; changed = True
        snap_base = "lib_base" in body
        if snap_base:
            try:
                bv = int(body.get("lib_base") or 0)
            except Exception:
                bv = 0
            bv = max(0, min(6500, bv))
            old_clears = list((lt or {}).get("clears") or []) if isinstance(lt, dict) else []
            lt = {"base_traces": bv, "base_at": _kst_now().isoformat(), "clears": old_clears}
            changed = True
        if lt is None and body.get("lib_clears"):
            lt = {"base_traces": None, "base_at": "", "clears": []}
        if isinstance(lt, dict) and isinstance(body.get("lib_clears"), list):
            clears = len(lt.get("clears") or []) <= 2000 and list(lt.get("clears") or [])
            seen = set((str(e.get("key")), str(e.get("boss"))) for e in clears if isinstance(e, dict))
            now_iso = lt.get("base_at") if snap_base else _kst_now().isoformat()
            for c in body.get("lib_clears")[:60]:
                if not isinstance(c, dict):
                    continue
                key = str(c.get("key") or "")[:24]
                boss = str(c.get("boss") or "")[:24]
                if not key or not boss or (key, boss) in seen:
                    continue
                try:
                    base = int(c.get("base") or 0)
                except Exception:
                    base = 0
                if base <= 0:
                    continue
                clears.append({"key": key, "boss": boss,
                               "name": str(c.get("name") or "")[:24],
                               "diff": str(c.get("diff") or "")[:16],
                               "base": base, "at": now_iso})
                seen.add((key, boss)); changed = True
            if changed or snap_base:
                lt["clears"] = clears
                st["liberation_traces"] = lt
        elif snap_base:
            st["liberation_traces"] = lt

        if body.get("lib_auto") is True and lt is None:
            st["liberation_traces"] = None
        st["boss_api"] = api
        st["boss_manual"] = man
        st["boss_clears"] = _state_effective(st)
        if changed:
            st["rev"] = int(st.get("rev") or 0) + 1
            st["updated_at"] = _kst_now().isoformat()
            _state_save(name, st)
        return _state_public(st)


@app.get("/api/state")
def api_state_get():
    name = _state_clean_name(request.args.get("name") or "")
    if not name:
        return jsonify({"ok": False, "error": "nickname_required"}), 400
    return jsonify({"ok": True, "name": name, "state": _state_public(_state_load(name)), "storage": "json"})


@app.post("/api/state")
def api_state_post():
    name = _state_clean_name(request.args.get("name") or "")
    body = request.get_json(silent=True)
    if not isinstance(body, dict):
        body = {}
    if not name:
        name = _state_clean_name(body.get("name") or "")
    if not name:
        return jsonify({"ok": False, "error": "nickname_required"}), 400
    st = _state_merge(name, body)
    return jsonify({"ok": True, "name": name, "state": st, "storage": "json"})


@app.get("/api/load")
def api_load():
    """앱이 열릴 때 한 번 — 시즌·점검 정보."""
    _warm_price_bg()
    meta = {}
    return jsonify({
        "ok": True,
        "has_key": bool(os.environ.get("NEXON_API_KEY")),
        "maintenance": _maint(meta),
        "server": "챌린저스",
        "season": "SEASON 5",
    })


@app.get("/api/char")
def api_char():
    name = (request.args.get("name") or "").strip()
    key = _user_key(request.headers.get("X-Nxopen-Api-Key") or request.args.get("key"))      # 앱에서 입력한 넥슨 키(선택)
    if request.args.get("force") == "1" and name:
        try:
            os.remove(_path(_cache_ns("char|" + name, key)))
        except Exception:
            pass
    return jsonify(_compact(name, key))


@app.get("/api/spec")
def api_spec():
    """환산·보스컷 계산용 페이로드 — 페이지가 core.js 에 그대로 먹여요."""
    name = (request.args.get("name") or "").strip()
    key = _user_key(request.headers.get("X-Nxopen-Api-Key") or request.args.get("key"))      # 앱에서 입력한 넥슨 키(선택)
    if request.args.get("force") == "1" and name:
        try:
            os.remove(_path(_cache_ns(SPEC_KEY_VER + "|" + name, key)))
        except Exception:
            pass
    return jsonify(_spec_payload(name, key))


@app.get("/api/price")
def api_price():
    """실시간 경매장 시세 — 프런트 「🔄 현재 시세 불러오기」 버튼을 눌렀을 때만 호출."""
    force = request.args.get("force") == "1" or request.args.get("refresh") == "1"
    res = _price_live(force)
    if isinstance(res, tuple):
        err = res[1]
        return jsonify(_price_fallback(
            "%s(%s) 시세를 불러오지 못했어요: %s" % (PRICE_SOURCE_NAME, PRICE_SOURCE, err or "응답 없음"))), 502
    return jsonify(res)


@app.get("/api/img")
def api_img():
    """넥슨 이미지 프록시 — 페이지는 외부 호스트를 못 부러요."""
    u = (request.args.get("url") or request.args.get("u") or "").strip()
    if not u.startswith(ALLOWED_IMG):
        return Response("bad url", status=400, mimetype="text/plain")
    key = "img|" + u
    hit = _cget(key, ttl=86400)
    if isinstance(hit, dict) and hit.get("b64"):
        import base64
        return Response(base64.b64decode(hit["b64"]), mimetype=hit.get("ct") or "image/png",
                        headers={"Cache-Control": "public, max-age=86400"})
    try:
        r = SESSION.get(u, timeout=8)
    except Exception:
        return Response("fetch failed", status=502, mimetype="text/plain")
    if r.status_code != 200 or not r.content:
        return Response("fetch failed", status=502, mimetype="text/plain")
    ct = (r.headers.get("Content-Type") or "image/png").split(";")[0]
    if len(r.content) > 150_000:          # 192KB 응답 한도 보호
        return Response("too large", status=502, mimetype="text/plain")
    import base64
    _cput(key, {"ct": ct, "b64": base64.b64encode(r.content).decode("ascii")})
    return Response(r.content, mimetype=ct,
                    headers={"Cache-Control": "public, max-age=86400"})
