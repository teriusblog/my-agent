// 앱의 장소 정보와 저장된 기록을 구글 시트와 같은 모양의 CSV로 만든다. 실행: node db/build-db.js
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
// server.js의 SAVE_DIR을 바꿨다면 이 줄도 같은 폴더로 바꾸세요.
const RECORDS_FILE = path.join(ROOT, 'data', 'records.json');
const FAMILY_ID = 'family-001';

function cell(value) {
  let text = value === null || value === undefined ? '' : String(value);
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(text)) text = "'" + text;
  return /[",\r\n]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
}

function save(name, columns, rows) {
  const lines = [columns].concat(rows.map((row) => columns.map((column) => row[column])));
  fs.writeFileSync(path.join(__dirname, name + '.csv'), '\ufeff' + lines.map((line) => line.map(cell).join(',')).join('\r\n') + '\r\n');
  console.log(name + '.csv: ' + rows.length + '건');
}

function closedDays(place) {
  if (place.closedSunday) return '일';
  if (/첫째 주 월요일 휴관/.test(place.schedule)) return '첫째 주 월';
  return /월요일 휴관/.test(place.schedule) ? '월' : '';
}

const html = fs.readFileSync(path.join(ROOT, 'app', 'index.html'), 'utf8');
const found = html.match(/var PLACES = (\[[\s\S]*?\r?\n  \]);/);
if (!found) throw new Error('app/index.html에서 PLACES를 찾지 못했어요.');
const places = vm.runInNewContext(found[1]);

save('places', ['place_id', 'name', 'type', 'region', 'district', 'age_min_month', 'age_max_month', 'age_text', 'age_caution', 'tags',
  'child_fee', 'adult_fee', 'free_under_month', 'cost_text', 'schedule', 'closed_days', 'travel_extra_min',
  'source_name', 'source_url', 'source_status', 'checked_at', 'image_file', 'image_credit', 'image_license', 'image_source', 'is_active'], places.map((p) => ({
  place_id: p.id, name: p.name, type: p.type, region: p.region, district: p.district,
  age_min_month: p.ageMin, age_max_month: p.ageMax, age_text: p.ageText, age_caution: p.ageCaution, tags: p.tags.join('|'),
  child_fee: p.childFee, adult_fee: p.adultFee, free_under_month: p.freeUnder, cost_text: p.costText, schedule: p.schedule,
  closed_days: closedDays(p), travel_extra_min: p.travelExtra,
  source_name: p.sourceName, source_url: p.sourceUrl, source_status: p.sourceGrade, checked_at: p.checked,
  image_file: p.image, image_credit: p.imageCredit, image_license: p.imageLicense, image_source: p.imageSource, is_active: 'TRUE'
})));

const entries = fs.existsSync(RECORDS_FILE) ? JSON.parse(fs.readFileSync(RECORDS_FILE, 'utf8')).entries : [];
save('records', ['record_id', 'family_id', 'place_id', 'place_name', 'status', 'date', 'memo'], entries.map((e) => ({
  record_id: e.id, family_id: FAMILY_ID, place_id: e.placeId, place_name: e.placeName, status: e.kind, date: e.date, memo: e.memo
})));

const reviewed = entries.filter((e) => e.kind === 'visit' && e.review && (e.review.stars || e.review.reaction || e.review.again || e.review.text));
save('reviews', ['review_id', 'record_id', 'family_id', 'place_id', 'stars', 'child_reaction', 'revisit', 'comment', 'is_public'], reviewed.map((e) => ({
  review_id: 'review-' + e.id, record_id: e.id, family_id: FAMILY_ID, place_id: e.placeId, stars: e.review.stars,
  child_reaction: e.review.reaction, revisit: e.review.again, comment: e.review.text, is_public: 'FALSE'
})));

// 출처 두 파일은 직접 관리한다. 이미 있으면 덮어쓰지 않는다.
if (!fs.existsSync(path.join(__dirname, 'sources.csv'))) {
  save('sources', ['source_id', 'name', 'domain', 'grade'], [
    ['src-001', '서울상상나라 공식', 'seoulchildrensmuseum.org', '믿을 출처'],
    ['src-002', '서울공예박물관 공식', 'craftmuseum.seoul.go.kr', '믿을 출처'],
    ['src-003', '현대 모터스튜디오 공식', 'motorstudio.hyundai.com', '믿을 출처'],
    ['src-004', '서울시 누리집', 'news.seoul.go.kr', '믿을 출처'],
    ['src-005', '서울시 내 손안에 서울', 'mediahub.seoul.go.kr', '믿을 출처'],
    ['src-006', '이데일리', 'edaily.co.kr', '확인 필요'],
    ['src-007', '채널A', 'ichannela.com', '확인 필요'],
    ['src-008', '개인 블로그', 'taika.tistory.com', '확인 필요']
  ].map((r) => ({ source_id: r[0], name: r[1], domain: r[2], grade: r[3] })));
}
if (!fs.existsSync(path.join(__dirname, 'source_logs.csv'))) {
  save('source_logs', ['log_id', 'date', 'source_id', 'result', 'note'], [
    ['log-001', '2026-12-24', 'src-006', '확인 필요', '공식은 36개월 미만도 무료 입장. 앱에는 36개월부터 이용으로 적혀 있었음'],
    ['log-002', '2026-12-24', 'src-007', '확인 필요', '키즈카페 공식 운영 기간은 11월 15일까지. 앱에서는 계속 추천하고 있었음'],
    ['log-003', '2026-12-24', 'src-008', '확인 필요', '서울탐험대 종료일(2027-02-28)을 공식 정보에서 확인하지 못함']
  ].map((r) => ({ log_id: r[0], date: r[1], source_id: r[2], result: r[3], note: r[4] })));
}