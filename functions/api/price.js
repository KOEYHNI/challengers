// Cloudflare Pages Function: /api/price
// 아이템프라이스(itemprice.kr) 실제 거래 완료 시세(clean-ticker + 시드링)를 파싱해 반환한다.

const CACHE_TTL = 300;
const TICKER_URL = 'https://api.itemprice.kr/api-next/clean-ticker';
const SEARCH_URL = 'https://api.itemprice.kr/api-next/search';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36';

function jsonRes(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': `public, max-age=${status === 200 ? CACHE_TTL : 15}`,
      'access-control-allow-origin': '*',
    },
  });
}

function fmtPriceUnit(meso) {
  const m = Number(meso) || 0;
  if (m >= 1e8) return { price: Math.round((m / 1e8) * 100) / 100, unit: '억' };
  if (m >= 1e4) return { price: Math.round((m / 1e4) * 10) / 10, unit: '만' };
  return { price: m, unit: '메소' };
}

function mapGroup(row) {
  const cls = String(row.item_class_label || row.item_class || row.collection_group || '');
  const nm = String(row.item_name || '');
  if (cls.includes('에테르넬') || nm.startsWith('에테르넬')) return '에테르넬';
  if (cls.includes('아케인') || nm.startsWith('아케인')) return '아케인셰이드';
  if (cls.includes('칠흑')) return '칠흑';
  if (cls.includes('여명')) return '여명';
  if (cls.includes('광휘')) return '광휘';
  if (/리스트레인트|컨티뉴어스|웨폰퍼프|리스크테이커/.test(nm)) return '시드링';
  return cls || '기타';
}

function mapJobTag(row) {
  const j = String(row.job || '');
  const nm = String(row.item_name || '');
  if (j && j !== '공용') return j;
  if (/나이트|전사/.test(nm)) return '전사';
  if (/메이지|마법사/.test(nm)) return '마법사';
  if (/아처|궁수/.test(nm)) return '궁수';
  if (/시프|도적/.test(nm)) return '도적';
  if (/파이렛|해적/.test(nm)) return '해적';
  return '공용';
}

async function fetchJson(url, ms = 7500) {
  const ctrl = new AbortController();
  const id = setTimeout(() => ctrl.abort(), ms);
  try {
    const res = await fetch(url, {
      headers: { 'user-agent': UA, accept: 'application/json' },
      signal: ctrl.signal,
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(id);
  }
}

export async function onRequestGet({ request }) {
  const cache = caches.default;
  const cacheKey = new Request(new URL(request.url).toString(), { method: 'GET' });
  const hit = await cache.match(cacheKey);
  if (hit) {
    const h = new Headers(hit.headers);
    h.set('x-c5-cache', 'hit');
    return new Response(hit.body, { status: hit.status, headers: h });
  }

  const [ticker, ror4, cont4] = await Promise.all([
    fetchJson(TICKER_URL, 8000),
    fetchJson(`${SEARCH_URL}?q=${encodeURIComponent('리스트레인트 링')}&limit=8`, 6000),
    fetchJson(`${SEARCH_URL}?q=${encodeURIComponent('컨티뉴어스 링')}&limit=8`, 6000),
  ]);

  if (!ticker || !Array.isArray(ticker.rows) || !ticker.rows.length) {
    return jsonRes({ ok: false, error: '아이템프라이스(itemprice.kr) 시세를 불러오지 못했어요.' }, 502);
  }

  const items = [];
  const seen = new Set();
  let latestDay = '';

  for (const r of ticker.rows) {
    const name = String(r.item_name || '').trim();
    const meso = Number(r.avg_price_meso || r.min_price_meso || 0);
    if (!name || meso <= 0 || r.is_weapon) continue;
    if (seen.has(name)) continue;
    seen.add(name);
    const pu = fmtPriceUnit(meso);
    const day = String(r.captured_day_text || '').replace(/\./g, '-');
    if (day > latestDay) latestDay = day;
    items.push({
      name,
      group: mapGroup(r),
      job: mapJobTag(r),
      slot: String(r.item_slot || ''),
      price: pu.price,
      unit: pu.unit,
      meso,
      diff: 0,
      diffPct: null,
      dir: String(r.direction || 'flat'),
      day,
    });
  }

  // 시드링 4레벨 (리스트레인트 링 Lv.4, 컨티뉴어스 링 Lv.4) 실거래가 추가
  for (const [ringName, resObj] of [['리스트레인트 링', ror4], ['컨티뉴어스 링', cont4]]) {
    const list = (resObj && Array.isArray(resObj.items)) ? resObj.items : [];
    const lv4 = list.filter((it) => Number(it.special_ring_level) === 4 && Number(it.price_meso) > 0);
    const pool = lv4.length ? lv4 : list.filter((it) => Number(it.price_meso) > 0);
    if (pool.length) {
      pool.sort((a, b) => Number(a.price_meso) - Number(b.price_meso));
      const mid = pool[Math.floor(pool.length / 2)];
      const meso = Number(mid.price_meso);
      const pu = fmtPriceUnit(meso);
      items.push({
        name: ringName,
        group: '시드링',
        job: '공용',
        slot: '반지',
        price: pu.price,
        unit: pu.unit,
        meso,
        diff: 0,
        diffPct: null,
        dir: 'flat',
        day: String(mid.captured_day_text || '').replace(/\./g, '-'),
      });
    }
  }

  const out = {
    ok: true,
    source: 'itemprice.kr',
    sourceName: '아이템프라이스',
    server: '본 서버',
    date: latestDay || new Date().toISOString().slice(0, 10),
    count: items.length,
    items,
  };
  const res = jsonRes(out, 200);
  try { await cache.put(cacheKey, res.clone()); } catch {}
  return res;
}
