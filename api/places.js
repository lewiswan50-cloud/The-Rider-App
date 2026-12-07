const cache = new Map();
let lastRequestAt = 0;
const REGION = { south: -1.4, north: -0.9, west: 36.7, east: 37.3 };

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  const type = String(req.query.type || '');
  const params = new URLSearchParams();
  params.set('format', 'jsonv2');
  params.set('countrycodes', 'ke');
  params.set('accept-language', 'en');
  if (type === 'search') {
    const q = String(req.query.q || '').trim();
    if (q.length < 3 || q.length > 100) return res.status(400).json({ error: 'Search text must be between 3 and 100 characters' });
    params.set('q', q + ', Ruiru, Kenya');
    params.set('viewbox', '36.7,-0.9,37.3,-1.4');
    params.set('bounded', '1');
    params.set('limit', '6');
    params.set('addressdetails', '0');
  } else if (type === 'reverse') {
    const lat = Number(req.query.lat), lon = Number(req.query.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < REGION.south || lat > REGION.north || lon < REGION.west || lon > REGION.east) {
      return res.status(400).json({ error: 'Location is outside the RuiruRide service area' });
    }
    params.set('lat', String(lat)); params.set('lon', String(lon));
    params.set('zoom', '18'); params.set('addressdetails', '0');
  } else return res.status(400).json({ error: 'Choose a supported place lookup type' });

  const cacheKey = type + ':' + params.toString();
  if (cache.has(cacheKey)) {
    res.setHeader('Cache-Control', 'public, max-age=600, s-maxage=3600, stale-while-revalidate=86400');
    return res.status(200).json(cache.get(cacheKey));
  }
  if (Date.now() - lastRequestAt < 1000) return res.status(429).json({ error: 'Please wait before searching again' });
  lastRequestAt = Date.now();
  try {
    const upstream = await fetch('https://nominatim.openstreetmap.org/' + type + '?' + params.toString(), {
      headers: { 'User-Agent': 'RuiruRide/1.0 (Ruiru-Juja guest ride booking)', Accept: 'application/json' },
      signal: AbortSignal.timeout(8000),
    });
    if (!upstream.ok) return res.status(502).json({ error: 'Place service unavailable' });
    const body = await upstream.json();
    cache.set(cacheKey, body);
    res.setHeader('Cache-Control', 'public, max-age=600, s-maxage=3600, stale-while-revalidate=86400');
    return res.status(200).json(body);
  } catch {
    return res.status(502).json({ error: 'Place service unavailable' });
  }
}

