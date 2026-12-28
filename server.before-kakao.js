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

const server = http.createServer((req, res) => {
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

  sendJson(res, 404, { error: 'not found' });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log('앱 주소: http://localhost:' + PORT);
  console.log('저장 파일: ' + DATA_FILE);
  if (process.platform === 'win32' && !process.env.NO_OPEN) exec('start "" http://localhost:' + PORT);
});