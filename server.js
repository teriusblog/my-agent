const http = require('http');
const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');

// 저장 폴더: 바꾸고 싶으면 이 줄만 고치세요. 예: 'D:/아이랑기록'
const SAVE_DIR = path.join(__dirname, 'data');

const PORT = 5050;
const APP_FILE = path.join(__dirname, 'app', 'index.html');
const DATA_FILE = path.join(SAVE_DIR, 'records.json');

function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
}

function validEntry(entry) {
  return entry && typeof entry.id === 'string' && typeof entry.placeName === 'string' &&
    (entry.kind === 'reservation' || entry.kind === 'visit') && typeof entry.date === 'string';
}

const server = http.createServer(async (req, res) => {
  const hostOk = req.headers.host === 'localhost:' + PORT || req.headers.host === '127.0.0.1:' + PORT;
  if (!hostOk) return sendJson(res, 403, { error: 'host' });

  if (req.method === 'GET' && (req.url === '/' || req.url === '/index.html')) {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    return res.end(fs.readFileSync(APP_FILE));
  }

  const image = /^\/images\/([a-z0-9-]+\.jpg)$/.exec(req.url);
  if (image && req.method === 'GET') {
    const file = path.join(__dirname, 'app', 'images', image[1]);
    if (!fs.existsSync(file)) return sendJson(res, 404, { error: 'image' });
    res.writeHead(200, { 'Content-Type': 'image/jpeg' });
    return res.end(fs.readFileSync(file));
  }
  if (req.url === '/api/records' && req.method === 'GET') {
    if (!fs.existsSync(DATA_FILE)) return sendJson(res, 200, { entries: null });
    try {
      return sendJson(res, 200, JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')));
    } catch (error) {
      return sendJson(res, 500, { error: 'read' });
    }
  }

  if (req.url === '/api/records' && req.method === 'PUT') {
    if (!String(req.headers['content-type']).startsWith('application/json')) return sendJson(res, 415, { error: 'type' });
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > 1000000) return req.destroy();
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const data = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        if (!Array.isArray(data.entries) || !data.entries.every(validEntry)) return sendJson(res, 400, { error: 'format' });
        fs.mkdirSync(SAVE_DIR, { recursive: true });
        const text = JSON.stringify({ savedAt: new Date().toISOString(), entries: data.entries }, null, 2);
        fs.writeFileSync(DATA_FILE + '.tmp', text);
        fs.renameSync(DATA_FILE + '.tmp', DATA_FILE);
        sendJson(res, 200, { ok: true });
      } catch (error) {
        sendJson(res, 500, { error: 'write' });
      }
    });
    return;
  }

  if ((req.url.startsWith('/api/nearby') && req.method === 'GET') ||
      (req.url.startsWith('/api/drive') && req.method === 'GET')) {
    const url = new URL(req.url, 'http://localhost:' + PORT);
    const KAKAO_PROXY = 'https://k-skill-proxy.nomadamas.org';

    if (req.url.startsWith('/api/nearby')) {
      const lat = Number(url.searchParams.get('lat'));
      const lng = Number(url.searchParams.get('lng'));
      const kind = url.searchParams.get('kind');
      const validKinds = ['kidscafe', 'museum', 'park', 'library'];

      if (isNaN(lat) || isNaN(lng) || !validKinds.includes(kind) ||
          lat < 33 || lat > 39 || lng < 124 || lng > 132) {
        return sendJson(res, 400, { error: '잘못된 요청' });
      }

      const x = parseFloat(lng.toFixed(3));
      const y = parseFloat(lat.toFixed(3));

      const qMap = {
        kidscafe: '키즈카페',
        museum: '어린이박물관',
        park: '공원',
        library: '어린이도서관'
      };
      const q = qMap[kind];

      const params = new URLSearchParams();
      params.set('q', q);
      params.set('x', String(x));
      params.set('y', String(y));
      params.set('radius', '5000');
      params.set('sort', kind === 'park' ? 'accuracy' : 'distance');
      params.set('size', '15');

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10000);

      try {
        const response = await fetch(KAKAO_PROXY + '/v1/kakao-map/search/keyword?' + params.toString(),
          { signal: controller.signal }
        );
        clearTimeout(timeout);

        if (!response.ok) {
          return sendJson(res, 502, { error: '장소를 불러오지 못했어요' });
        }

        const data = await response.json();
        const categoryFilter = {
          kidscafe: ['키즈카페'],
          museum: ['박물관', '미술관'],
          park: ['공원'],
          library: ['도서관']
        };
        const allowed = categoryFilter[kind] || [];

        const places = (data.documents || [])
          .filter(doc => {
            const cat = doc.category_name || '';
            return allowed.some(k => cat.includes(k));
          })
          .map(doc => ({
            name: doc.place_name || '',
            category: doc.category_name || '',
            address: doc.road_address_name || doc.address_name || '',
            phone: doc.phone || '',
            lat: Number(doc.y),
            lng: Number(doc.x),
            distance: parseInt(doc.distance || 0, 10),
            url: doc.place_url || ''
          }));

        return sendJson(res, 200, { places });
      } catch (error) {
        return sendJson(res, 502, { error: '장소를 불러오지 못했어요' });
      }
    }

    if (req.url.startsWith('/api/drive')) {
      const fromLat = Number(url.searchParams.get('fromLat'));
      const fromLng = Number(url.searchParams.get('fromLng'));
      const toLat = Number(url.searchParams.get('toLat'));
      const toLng = Number(url.searchParams.get('toLng'));

      if (isNaN(fromLat) || isNaN(fromLng) || isNaN(toLat) || isNaN(toLng) ||
          fromLat < 33 || fromLat > 39 || fromLng < 124 || fromLng > 132 ||
          toLat < 33 || toLat > 39 || toLng < 124 || toLng > 132) {
        return sendJson(res, 400, { error: '잘못된 요청' });
      }

      const origin = parseFloat(fromLng.toFixed(3)) + ',' + parseFloat(fromLat.toFixed(3));
      const destination = parseFloat(toLng.toFixed(3)) + ',' + parseFloat(toLat.toFixed(3));

      const params = new URLSearchParams();
      params.set('origin', origin);
      params.set('destination', destination);
      params.set('priority', 'RECOMMEND');

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10000);

      try {
        const response = await fetch(KAKAO_PROXY + '/v1/kakao-mobility/directions?' + params.toString(),
          { signal: controller.signal }
        );
        clearTimeout(timeout);

        if (!response.ok) {
          return sendJson(res, 502, { error: '길찾기를 불러오지 못했어요' });
        }

        const data = await response.json();
        const summary = data.routes && data.routes[0] && data.routes[0].summary;

        if (!summary) {
          return sendJson(res, 502, { error: '길찾기를 불러오지 못했어요' });
        }

        const km = parseFloat((summary.distance / 1000).toFixed(1));
        const minutes = parseInt(Math.round(summary.duration / 60), 10);

        return sendJson(res, 200, { km, minutes });
      } catch (error) {
        return sendJson(res, 502, { error: '길찾기를 불러오지 못했어요' });
      }
    }
  }

  sendJson(res, 404, { error: 'not found' });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log('앱 주소: http://localhost:' + PORT);
  console.log('저장 파일: ' + DATA_FILE);
  if (process.platform === 'win32' && !process.env.NO_OPEN) exec('start "" http://localhost:' + PORT);
});