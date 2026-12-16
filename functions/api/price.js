/* functions/api/price.js — 실시간 경매장 시세 (메이플증권 mitemprice.kr)
 * ------------------------------------------------------------------
 *  GET /api/price
 *    → { ok:true, source:"mitemprice.kr", fetchedAt, date, server,
 *        servers:[{key,name,date,available,visible,fresh,reason?}],
 *        items:[{ name, price, unit, diff, server, date, group, category,
 *                 meso, prevMeso, diffMeso, diffPct, dir, display, diffText,
 *                 detail?, job?, slot?, order? }],
 *        notes:[...], via:"api"|"html", cached:false }
 *
 *  · 프런트의 「🔄 현재 시세 불러오기」 버튼을 눌렀을 때만 호출된다(자동 호출 없음).
 *  · 원본은 메이플증권(mitemprice.kr) —
 *      1순위: https://mitemprice.kr/api.php  (사이트가 쓰는 JSON — 167종·일별 가격)
 *      2순위: https://mitemprice.kr/ HTML SSR 시세표(제목: simpleItemsTable1/2 · eternalTableBody)
 *    둘 다 실패하면 { ok:false, error, fallback:[고정 참고 시세], fallbackNote } 를 502 로 돌려준다.
 *  · 챌린져스 시세는 사이트가 공개(visibility)하고 최신 기준일과 3일 이내일 때만 함께 싣는다.
 *    지금처럼 비노출·오래된 값이면 서버 안내(servers[].reason)만 내려주고 items 에는 넣지 않는다.
 *  · Cloudflare Cache API 로 5분 캐시(force=1 · refresh=1 로 우회) — 원본 사이트 부하를 줄인다.
 *  · 단위 규칙은 사이트 표와 같다: 1,000만 미만은 '만'(정수), 그 이상은 '억'(소수 2자리).
 */

const API_URL = "https://mitemprice.kr/api.php";
const HTML_URL = "https://mitemprice.kr/";
const SOURCE = "mitemprice.kr";
const SOURCE_NAME = "메이플증권";

const CACHE_TTL = 300;                       /* 초 — 원본 부하를 줄이는 서버 캐시 */
const CACHE_PATH = "/__ch5_cache/v1/price";
const UPSTREAM_TIMEOUT_MS = 10000;

const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/126.0 Safari/537.36";
const HEADERS_JSON = {
  "user-agent": UA,
  "accept": "application/json, text/html;q=0.9, */*;q=0.5",
  "accept-language": "ko-KR,ko;q=0.9",
  "referer": "https://mitemprice.kr/"
};
const HEADERS_HTML = Object.assign({}, HEADERS_JSON, { "accept": "text/html,application/xhtml+xml;q=0.9,*/*;q=0.5" });

const GROUP_ORDER = ["칠흑", "여명", "시드링", "에테르넬", "조각·재화", "기타"];
const GROUP_MAP = {
  "칠흑": ["루즈 컨트롤 머신 마크", "마력이 깃든 안대", "몽환의 벨트", "거대한 공포", "고통의 근원",
    "커맨더 포스 이어링", "컴플리트 언더컨트롤", "창세의 뱃지", "블랙 하트", "미트라의 분노", "마도서",
    "근원의 속삭임", "죽음의 맹세", "불멸의 유산", "황홀한 악몽", "굶주리는 핏빛 원혼"],
  "여명": ["블랙빈 마크", "파풀라투스 마크", "도미네이터", "트와일라이트 마크", "에스텔라 이어링",
    "데이브레이크 펜던트", "가디언 엔젤 링"],
  "시드링": ["리스트레인트 링", "컨티뉴어스 링"],
  "조각·재화": ["솔 에르다 조각", "생명의 연마석", "신념의 연마석", "영롱한 달빛 포션",
    "1단계 소울 에테르", "2단계 소울 에테르", "3단계 소울 에테르", "4단계 소울 에테르"]
};
const ETERNAL_JOBS = [["나이트", "전사"], ["메이지", "마법사"], ["아처", "궁수"], ["시프", "도적"], ["파이렛", "해적"]];
const SLOT_MAP = { "어깨장식": "견장" };
const SLOT_ORDER = ["모자", "상의", "하의", "견장", "장갑", "신발", "망토"];
const JOB_ORDER = ["전사", "마법사", "궁수", "도적", "해적"];

/* 실패 시 내려주는 고정 참고 시세 — 2026-12-16 메이플증권 본 서버 기준 스냅샷 */
const FALLBACK_RAW = [
  ["미트라의 분노", 1500000000, 1511111111, "엠블럼", "참고"],
  ["마도서", 2499999999, 2560000000, "포켓", "참고"],
  ["루즈 컨트롤 머신 마크", 1555555555, 1400000000, "얼굴장식", ""],
  ["마력이 깃든 안대", 3424999999, 3000000000, "눈장식", ""],
  ["몽환의 벨트", 3799999989, 3600000000, "벨트", ""],
  ["거대한 공포", 3777777777, 3700000000, "반지", ""],
  ["고통의 근원", 5099999999, 4900000000, "펜던트", ""],
  ["커맨더 포스 이어링", 1298888888, 1197000000, "귀고리", ""],
  ["컴플리트 언더컨트롤", 13600000000, 14800000000, "하트", ""],
  ["창세의 뱃지", 13999999999, 14888888888, "뱃지", ""],
  ["블랙 하트", 1444299996, 1443000000, "기타", ""],
  ["파풀라투스 마크", 449999999, 377777777, "얼굴장식", ""],
  ["블랙빈 마크", 244444444, 200000000, "눈장식", ""],
  ["도미네이터", 1100000000, 1044444444, "펜던트", ""],
  ["리스트레인트 링", 3044444444, 2999999999, "반지", ""],
  ["컨티뉴어스 링", 2300000000, 2487766666, "반지", ""],
  ["솔 에르다 조각", 5218888, 5332222, "기타", ""],
  ["생명의 연마석", 499900000, 519999999, "소비", ""],
  ["신념의 연마석", 1800000000, 1811111111, "소비", ""],
  ["에테르넬 나이트헬름", 5000000, 3988888, "모자", "전사"],
  ["에테르넬 나이트아머", 9555555, 4888888, "상의", "전사"],
  ["에테르넬 나이트팬츠", 8666666, 6500000, "하의", "전사"],
  ["에테르넬 나이트숄더", 6000000, 1999999, "숄더", "전사"],
  ["에테르넬 나이트글러브", 439999999, 444444443, "장갑", "전사"],
  ["에테르넬 나이트슈즈", 419888888, 422222222, "신발", "전사"],
  ["에테르넬 나이트케이프", 420000000, 444444444, "망토", "전사"]
];

/* ── 공통 유틸 ─────────────────────────────────────────────────────── */
function jsround(x) { return Math.floor(Number(x) + 0.5); }
function comma(n) { return String(Math.trunc(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
function nowIso() { return new Date().toISOString(); }
function kstNow() { return new Date(Date.now() + 9 * 60 * 60 * 1000); }
function kstYmd() { return kstNow().toISOString().slice(0, 10); }
function daysBetween(a, b) {
  const ta = Date.parse(String(a) + "T00:00:00Z");
  const tb = Date.parse(String(b) + "T00:00:00Z");
  if (!isFinite(ta) || !isFinite(tb)) return 1e9;
  return Math.abs(Math.floor((tb - ta) / 86400000));
}
function stripTags(s) { return String(s == null ? "" : s).replace(/<[^>]*>/g, " "); }
function unescapeHtml(s) {
  return String(s == null ? "" : s)
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, "\"").replace(/&#0*39;|&#x27;/gi, "'").replace(/&nbsp;/g, " ");
}
function normText(s) { return stripTags(s).replace(/\s+/g, " ").trim(); }

function groupOf(name) {
  const nm = String(name || "").trim();
  if (/^에테르넬/.test(nm)) return "에테르넬";
  for (const g of Object.keys(GROUP_MAP)) {
    if (GROUP_MAP[g].indexOf(nm) >= 0) return g;
  }
  return "기타";
}

/* 사이트 표와 같은 단위 규칙: 반올림한 만 값이 1,000 미만이면 '만', 아니면 '억'(소수 2자리) */
function scaleOf(meso) {
  const man = jsround(meso / 10000);
  if (man < 1000) return { unit: "만", value: man };
  return { unit: "억", value: jsround(meso / 1e6) / 100 };
}
function absText(v, unit) {
  if (unit === "만") return comma(jsround(v)) + "만";
  return (jsround(v * 100) / 100).toFixed(2) + "억";
}

function makeItem(raw) {
  const meso = Math.max(0, Math.trunc(Number(raw.meso) || 0));
  const prevMeso = (raw.prevMeso == null) ? null : Math.max(0, Math.trunc(Number(raw.prevMeso) || 0));
  const sc = scaleOf(meso);
  const price = sc.unit === "만" ? Math.trunc(sc.value) : sc.value;
  const display = sc.unit === "만" ? comma(price) + "만" : Number(price).toFixed(2) + "억";

  let diff = null, diffMeso = null, diffPct = null, diffText = "-", dir = "flat";
  if (prevMeso != null) {
    diffMeso = meso - prevMeso;
    if (sc.unit === "만") diff = jsround(diffMeso / 10000);
    else diff = jsround(diffMeso / 1e6) / 100;
    if (diff === 0) diff = 0;                       /* -0 방지 */
    if (diff > 0) { dir = "up"; diffText = "▲" + absText(diff, sc.unit); }
    else if (diff < 0) { dir = "down"; diffText = "▼" + absText(-diff, sc.unit); }
    else { dir = "flat"; diffText = "-"; }
    if (prevMeso > 0) diffPct = jsround(diffMeso / prevMeso * 1000) / 10;
  }

  const it = {
    name: String(raw.name || "").trim(),
    price: price, unit: sc.unit, diff: diff,
    server: raw.server || "본 서버",
    date: String(raw.date || "").slice(0, 10),
    group: raw.group || groupOf(raw.name),
    category: raw.category || "",
    meso: meso, prevMeso: prevMeso, diffMeso: diffMeso, diffPct: diffPct,
    dir: dir, display: display, diffText: diffText
  };
  if (raw.detail) it.detail = String(raw.detail);
  if (raw.job) it.job = raw.job;
  if (raw.slot) it.slot = raw.slot;
  if (raw.order != null) it.order = Number(raw.order) || 0;
  if (raw.fallback) it.fallback = true;
  return it;
}

function groupRank(g) {
  const i = GROUP_ORDER.indexOf(g);
  return i >= 0 ? i : 99;
}
function sortItems(items) {
  return items.slice().sort((a, b) => {
    const ga = groupRank(a.group), gb = groupRank(b.group);
    if (ga !== gb) return ga - gb;
    if (a.group === "에테르넬") {
      const sa = SLOT_ORDER.indexOf(a.slot), sb = SLOT_ORDER.indexOf(b.slot);
      if (sa !== sb) return (sa < 0 ? 99 : sa) - (sb < 0 ? 99 : sb);
      const ja = JOB_ORDER.indexOf(a.job), jb = JOB_ORDER.indexOf(b.job);
      if (ja !== jb) return (ja < 0 ? 99 : ja) - (jb < 0 ? 99 : jb);
    }
    const oa = (a.order == null ? 999 : a.order), ob = (b.order == null ? 999 : b.order);
    if (oa !== ob) return oa - ob;
    return (b.meso || 0) - (a.meso || 0);
  });
}

/* ── API(JSON) 파싱 ────────────────────────────────────────────────── */
function normHistory(row) {
  const h = row && row.priceHistory;
  if (!Array.isArray(h)) return [];
  return h.filter((x) => x && x.date && x.price != null)
    .slice()
    .sort((a, b) => String(a.date) < String(b.date) ? -1 : (String(a.date) > String(b.date) ? 1 : 0));
}

function cleanRows(rows) {
  const out = [];
  for (const r of (rows || [])) {
    if (!r || typeof r !== "object") continue;
    const vis = (r.is_visible == null) ? 1 : Number(r.is_visible);
    if (vis === 0) continue;
    const h = normHistory(r);
    if (!h.length) continue;
    const last = h[h.length - 1];
    const prev = h.length >= 2 ? h[h.length - 2] : null;
    const meso = Math.trunc(Number(last.price) || 0);
    if (meso <= 0) continue;
    const prevMeso = prev ? Math.trunc(Number(prev.price) || 0) : null;
    out.push({
      row: r, meso: meso, prev: (prevMeso != null && prevMeso > 0) ? prevMeso : null,
      date: String(last.date).slice(0, 10)
    });
  }
  return out;
}

function aggregate(name, category, variants, serverName) {
  if (!variants.length) return null;
  let cur = variants[0];
  for (const v of variants) if (v.meso < cur.meso) cur = v;
  const prevs = variants.map((v) => v.prev).filter((p) => p != null && p > 0);
  const prevMeso = prevs.length ? Math.min.apply(null, prevs) : null;
  const rn = String(cur.row.name || "");
  let detail = "";
  if (name === "미트라의 분노") detail = "최저 " + (rn.split(":").pop() || "").trim();
  else detail = "최저 " + rn;
  return makeItem({
    name: name, category: category, meso: cur.meso, prevMeso: prevMeso, date: cur.date,
    server: serverName, group: "칠흑", detail: detail.trim(), order: name === "미트라의 분노" ? 0 : 1
  });
}

function itemsFromRows(rows, serverName) {
  const cl = cleanRows(rows);
  const mitra = cl.filter((x) => String(x.row.name || "").indexOf("미트라의 분노") >= 0);
  const books = cl.filter((x) => String(x.row.name || "").indexOf("마도서") >= 0);
  const used = new Set(mitra.concat(books));
  const items = [];
  if (mitra.length) { const a = aggregate("미트라의 분노", "엠블럼", mitra, serverName); if (a) items.push(a); }
  if (books.length) { const a = aggregate("마도서", "포켓", books, serverName); if (a) items.push(a); }
  for (const x of cl) {
    if (used.has(x)) continue;
    const r = x.row;
    const nm = String(r.name || "").trim();
    if (!nm) continue;
    if (nm === "미트라의 분노" || nm === "마도서") continue;   /* 이미 묶은 항목 */
    const cat = String(r.category || "");
    const group = groupOf(nm);
    const raw = {
      name: nm, category: cat, meso: x.meso, prevMeso: x.prev, date: x.date,
      server: serverName, group: group, order: (r.display_order == null ? 999 : Number(r.display_order))
    };
    if (group === "에테르넬") {
      let job = "";
      for (const pair of ETERNAL_JOBS) if (nm.indexOf(pair[0]) >= 0) { job = pair[1]; break; }
      raw.job = job;
      raw.slot = SLOT_MAP[cat] || cat;
    }
    items.push(makeItem(raw));
  }
  return items;
}

function parseApiPayload(j, fetchedAt) {
  if (!j || typeof j !== "object" || j.success === false) return null;
  const rows = j.data;
  if (!Array.isArray(rows) || !rows.length) return null;

  const vis = {};
  for (const v of (Array.isArray(j.visibility) ? j.visibility : [])) {
    if (v && typeof v === "object") vis[String(v.server || "")] = Number(v.is_visible) !== 0;
  }
  const byServer = {};
  for (const r of rows) {
    if (!r || typeof r !== "object") continue;
    const srv = String(r.server || "").trim();
    if (srv !== "scania" && srv !== "challengers") continue;
    (byServer[srv] = byServer[srv] || []).push(r);
  }
  function maxDate(rs) {
    let d = "";
    for (const r of rs) {
      const h = normHistory(r);
      if (h.length && String(h[h.length - 1].date) > d) d = String(h[h.length - 1].date).slice(0, 10);
    }
    return d;
  }
  const scanDate = maxDate(byServer.scania || []);

  const servers = [];
  let out = [];
  for (const [srv, label] of [["scania", "본 서버"], ["challengers", "챌린져스"]]) {
    const rs = byServer[srv] || [];
    if (!rs.length) continue;
    const ld = maxDate(rs);
    const visible = Object.prototype.hasOwnProperty.call(vis, srv) ? vis[srv] : true;
    let fresh = true;
    if (srv !== "scania" && ld) {
      fresh = scanDate ? daysBetween(ld, scanDate) <= 3 : daysBetween(ld, kstYmd()) <= 3;
    }
    const available = !!(visible && fresh && ld);
    const info = { key: srv, name: label, date: ld, available: available, visible: visible, fresh: fresh };
    if (!available) {
      if (!visible) info.reason = SOURCE_NAME + "이 " + label + " 시세를 지금 공개하지 않아요";
      else if (!fresh) info.reason = label + " 시세 마지막 갱신 " + ld + " — 현재 시세 아님";
    }
    servers.push(info);
    if (available) out = out.concat(itemsFromRows(rs, label));
  }
  if (!out.length) return null;

  return {
    ok: true, source: SOURCE, sourceName: SOURCE_NAME,
    fetchedAt: fetchedAt || nowIso(),
    date: scanDate || (servers[0] && servers[0].date) || "",
    server: "본 서버", via: "api", servers: servers, items: sortItems(out),
    notes: ["단위: 1,000만 미만은 만, 그 이상은 억(소수 2자리)", "변동은 직전 기록 대비"]
  };
}

/* ── HTML(SSR 시세표) 파싱 — API 실패 시 대비 ─────────────────────────── */
function sliceById(html, ident, closeTag) {
  const re = new RegExp("<[^>]*\\bid=[\"']" + ident.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "[\"'][^>]*>", "i");
  const m = re.exec(html);
  if (!m) return "";
  const end = html.toLowerCase().indexOf("</" + closeTag.toLowerCase() + ">", m.index + m[0].length);
  if (end < 0) return "";
  const start = html.lastIndexOf("<", m.index);
  return html.slice(start >= 0 ? start : m.index, end + closeTag.length + 3);
}
function parsePriceText(t) {
  const s = String(t == null ? "" : t).trim();
  if (!s) return null;
  const unit = s.indexOf("만") >= 0 ? "만" : "억";
  const m = /([\d,]+(?:\.\d+)?)/.exec(s);
  if (!m) return null;
  const v = Number(m[1].replace(/,/g, ""));
  if (!isFinite(v)) return null;
  return { v: v, unit: unit };
}
function parseDiffText(t) {
  const s = String(t == null ? "" : t).trim();
  if (!s || !/[\d]/.test(s)) return null;
  const p = parsePriceText(s);
  if (!p) return null;
  let sign = 0;
  if (s.indexOf("↑") >= 0) sign = 1;
  else if (s.indexOf("↓") >= 0) sign = -1;
  if (!sign) return null;
  return { v: p.v * sign, unit: p.unit };
}
function mdToIso(mo, dd) {
  const k = kstNow();
  let y = k.getUTCFullYear();
  const nowM = k.getUTCMonth() + 1;
  if (mo > nowM) y -= 1;
  const p2 = (n) => (n < 10 ? "0" + n : "" + n);
  return y + "-" + p2(mo) + "-" + p2(dd);
}

function parseHtml(html, fetchedAt) {
  if (typeof html !== "string" || html.length < 500) return null;
  const items = [];
  const seen = {};
  let maxDate = "";

  for (const tid of ["simpleItemsTable1", "simpleItemsTable2"]) {
    const chunk = sliceById(html, tid, "table");
    if (!chunk) continue;
    const trs = chunk.match(/<tr[^>]*>[\s\S]*?<\/tr>/gi) || [];
    for (const tr of trs) {
      const tds = [];
      const re = /<td[^>]*>([\s\S]*?)<\/td>/gi;
      let m;
      while ((m = re.exec(tr))) tds.push(m[1]);
      if (tds.length < 3) continue;
      const altM = /alt=["']([^"']+)["']/i.exec(tds[0]);
      let name = altM ? unescapeHtml(altM[1]).trim() : normText(tds[0].replace(/>\s*\d{1,2}\/\d{1,2}\s*</g, "><")).trim();
      if (!name || name.length > 40) continue;
      const pt = parsePriceText(normText(tds[1]));
      if (!pt) continue;
      const meso = Math.trunc(jsround(pt.v * (pt.unit === "만" ? 10000 : 100000000)));
      if (meso <= 0) continue;
      let prevMeso = null;
      const dt = parseDiffText(normText(tds[2]));
      if (dt) {
        const dm = Math.trunc(jsround(dt.v * (dt.unit === "만" ? 10000 : 100000000)));
        prevMeso = Math.max(0, meso - dm);
      }
      let date = "";
      const dm = />(\d{1,2})\/(\d{1,2})</.exec(tds[0]);
      if (dm) date = mdToIso(Number(dm[1]), Number(dm[2]));
      else date = kstYmd();
      if (date > maxDate) maxDate = date;
      const key = name + "|" + meso + "|" + date;
      if (seen[key]) continue;
      seen[key] = 1;
      const group = groupOf(name);
      const raw = { name: name, category: "", meso: meso, prevMeso: prevMeso, date: date, server: "본 서버", group: group };
      if (group === "에테르넬") { raw.job = ""; raw.slot = ""; }
      items.push(makeItem(raw));
    }
  }

  /* 에테르넬 표 — 부위 × 직업(전사·법사·궁수·도적·해적), 값은 항상 억(소수 2자리) */
  const ebody = sliceById(html, "eternalTableBody", "tbody");
  if (ebody) {
    const trs = ebody.match(/<tr[^>]*>[\s\S]*?<\/tr>/gi) || [];
    for (const tr of trs) {
      const pm = /class=["']eternal-item-name["'][^>]*>([^<]+)</i.exec(tr);
      if (!pm) continue;
      const part = unescapeHtml(pm[1]).trim();
      const prices = [];
      const pre = /class=["']eternal-price["'][^>]*>([^<]+)</gi;
      let mm;
      while ((mm = pre.exec(tr))) prices.push(mm[1].trim());
      const changes = [];
      const cre = /class=["']eternal-change-(up|down|neutral)["'][^>]*>([^<]*)</gi;
      while ((mm = cre.exec(tr))) changes.push(mm[2].trim());
      for (let i = 0; i < JOB_ORDER.length && i < prices.length; i++) {
        const job = JOB_ORDER[i];
        const pn = parseFloat(prices[i].replace(/,/g, ""));
        if (!isFinite(pn) || pn < 0) continue;
        const meso = Math.trunc(jsround(pn * 100000000));
        let prevMeso = null;
        const ch = changes[i] || "";
        if (/[\d]/.test(ch)) {
          const cv = parseFloat(ch.replace(/[^\d.]/g, ""));
          if (isFinite(cv)) {
            const dm = Math.trunc(jsround(cv * (ch.indexOf("만") >= 0 ? 10000 : 100000000)));
            const sign = ch.indexOf("↑") >= 0 ? 1 : (ch.indexOf("↓") >= 0 ? -1 : 0);
            if (sign) prevMeso = Math.max(0, meso - sign * dm);
          }
        }
        const nm = "에테르넬 " + part + " (" + job + ")";
        const key = nm + "|" + meso;
        if (seen[key]) continue;
        seen[key] = 1;
        items.push(makeItem({
          name: nm, category: part, meso: meso, prevMeso: prevMeso, date: maxDate || kstYmd(),
          server: "본 서버", group: "에테르넬", job: job, slot: SLOT_MAP[part] || part
        }));
      }
    }
  }

  if (items.length < 5) return null;
  return {
    ok: true, source: SOURCE, sourceName: SOURCE_NAME,
    fetchedAt: fetchedAt || nowIso(),
    date: maxDate || kstYmd(),
    server: "본 서버", via: "html",
    servers: [{ key: "scania", name: "본 서버", date: maxDate || kstYmd(), available: true, visible: true, fresh: true }],
    items: sortItems(items),
    notes: ["HTML 시세표에서 파싱했어요", "챌린져스 시세는 HTML에 없어 본 서버만 표시합니다"]
  };
}

/* ── 실패 시 기본 참고 시세 ─────────────────────────────────────────── */
function fallbackPayload(error, fetchedAt) {
  const items = FALLBACK_RAW.map((r) => {
    const raw = {
      name: r[0], meso: r[1], prevMeso: r[2], category: r[3], server: "본 서버",
      date: "2026-12-16", group: groupOf(r[0]), fallback: true
    };
    if (raw.group === "에테르넬") {
      raw.job = r[4] || "";
      raw.slot = SLOT_MAP[r[3]] || r[3] || "";
    }
    return makeItem(raw);
  });
  return {
    ok: false, source: SOURCE, sourceName: SOURCE_NAME,
    fetchedAt: fetchedAt || nowIso(), date: "2026-12-16",
    error: error || (SOURCE_NAME + "(" + SOURCE + ")에서 시세를 불러오지 못했어요."),
    fallback: sortItems(items),
    fallbackNote: "2026-12-16 기준 고정 참고 시세입니다 — 실시간 경매장 시세가 아니에요."
  };
}

/* ── 업스트림 호출 ─────────────────────────────────────────────────── */
function timeoutSignal(ms) {
  try {
    if (typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function") {
      return AbortSignal.timeout(ms);
    }
  } catch (e) { /* fall through */ }
  try {
    const ctl = new AbortController();
    const t = setTimeout(() => { try { ctl.abort(); } catch (e2) {} }, ms);
    if (t && typeof t.unref === "function") t.unref();
    return ctl.signal;
  } catch (e) { return undefined; }
}

async function fetchUpstream() {
  const errs = [];
  const at = nowIso();

  /* 1) api.php — 사이트가 쓰는 JSON */
  try {
    const r = await fetch(API_URL, { headers: HEADERS_JSON, signal: timeoutSignal(UPSTREAM_TIMEOUT_MS) });
    if (r && r.ok) {
      const text = await r.text();
      let j = null;
      try { j = JSON.parse(text); } catch (e) { j = null; }
      const p = j ? parseApiPayload(j, at) : null;
      if (p) return p;
      errs.push("API 응답 형식이 예상과 달라요");
    } else {
      errs.push("API HTTP " + (r ? r.status : "?"));
    }
  } catch (e) {
    errs.push("API 연결 실패: " + String(e && e.message || e).slice(0, 80));
  }

  /* 2) HTML SSR 시세표 */
  try {
    const r = await fetch(HTML_URL, { headers: HEADERS_HTML, signal: timeoutSignal(UPSTREAM_TIMEOUT_MS) });
    if (r && r.ok) {
      const html = await r.text();
      const p = parseHtml(html, at);
      if (p) return p;
      errs.push("HTML에서 시세표를 찾지 못했어요");
    } else {
      errs.push("HTML HTTP " + (r ? r.status : "?"));
    }
  } catch (e) {
    errs.push("HTML 연결 실패: " + String(e && e.message || e).slice(0, 80));
  }

  return { __error: errs.join(" · ") || "업스트림 응답 없음" };
}

/* ── Cloudflare Pages Function ─────────────────────────────────────── */
export async function onRequestGet(context) {
  const { request } = context || {};
  const waitUntil = typeof context?.waitUntil === "function" ? context.waitUntil.bind(context) : null;
  const url = new URL((request && request.url) || "https://example.invalid/api/price");
  const force = url.searchParams.get("force") === "1" || url.searchParams.get("refresh") === "1";

  const json = (o, st = 200, extra = {}) => new Response(JSON.stringify(o), {
    status: st,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      ...extra
    }
  });

  let cache = null;
  let cacheReq = null;
  try { if (typeof caches !== "undefined" && caches.default) cache = caches.default; } catch (e) { cache = null; }
  if (cache) {
    try { cacheReq = new Request(new URL(url.origin + CACHE_PATH).toString(), { method: "GET" }); } catch (e) { cacheReq = null; }
  }

  if (cache && cacheReq && !force) {
    try {
      const hit = await cache.match(cacheReq);
      if (hit) {
        const t = await hit.text();
        let o = null;
        try { o = JSON.parse(t); } catch (e) { o = null; }
        if (o && o.ok) {
          o.cached = true;
          return json(o, 200, { "x-ch5-cache": "HIT" });
        }
      }
    } catch (e) { /* 캐시 조회 실패 → 원본 조회 */ }
  }

  const missTag = force ? "BYPASS" : "MISS";
  let p = null;
  try {
    p = await fetchUpstream();
  } catch (e) {
    p = { __error: String(e && e.message || e).slice(0, 120) };
  }

  if (p && p.ok) {
    p.cached = false;
    const bodyStr = JSON.stringify(p);
    if (cache && cacheReq) {
      try {
        const stored = new Response(bodyStr, {
          status: 200,
          headers: {
            "content-type": "application/json; charset=utf-8",
            "cache-control": "public, max-age=" + CACHE_TTL
          }
        });
        const putP = cache.put(cacheReq, stored).catch(() => {});
        if (waitUntil) waitUntil(putP);
        else await putP;
      } catch (e) { /* 캐시 저장 실패는 응답에 영향 없음 */ }
    }
    return json(p, 200, { "x-ch5-cache": missTag });
  }

  const fb = fallbackPayload(
    SOURCE_NAME + "(" + SOURCE + ") 시세를 불러오지 못했어요: " + ((p && p.__error) || "응답 없음"),
    nowIso()
  );
  return json(fb, 502, { "x-ch5-cache": missTag });
}
