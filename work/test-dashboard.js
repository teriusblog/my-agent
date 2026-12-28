const fs = require('fs');
const path = require('path');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const match = html.match(/<script>([\s\S]*)<\/script>/);
if (!match) throw new Error('script block not found');
const source = match[1];

function makeEl(id) {
  const el = {
    id,
    value: '',
    textContent: '',
    innerHTML: '',
    className: '',
    style: {},
    dataset: {},
    children: [],
    listeners: {},
    classList: { add() {}, remove() {} },
    addEventListener(event, fn) {
      (el.listeners[event] = el.listeners[event] || []).push(fn);
    },
    appendChild(child) {
      el.children.push(child);
    },
    querySelectorAll() {
      return [];
    },
    focus() {},
    reset() {
      el.value = '';
    }
  };
  return el;
}

function run(store) {
  const elements = {};
  const document = {
    getElementById(id) {
      if (!elements[id]) elements[id] = makeEl(id);
      return elements[id];
    },
    createElement() {
      return makeEl('created-' + Math.random().toString(16).slice(2));
    }
  };
  const window = {
    localStorage: {
      getItem(key) { return Object.prototype.hasOwnProperty.call(store, key) ? store[key] : null; },
      setItem(key, value) { store[key] = String(value); }
    },
    setTimeout() { return 0; },
    clearTimeout() {}
  };

  // eslint-disable-next-line no-new-func
  new Function('document', 'window', source)(document, window);
  return elements;
}

function assert(condition, message) {
  if (!condition) throw new Error('FAIL: ' + message);
  console.log('ok - ' + message);
}

const appHtml = fs.readFileSync(path.join(__dirname, '..', 'app', 'index.html'), 'utf8');
assert(appHtml === html, 'index.html과 app/index.html 내용이 같아요');

const store = {};
let els = run(store);

assert(els['kpi-total'].textContent === '0', '초기 전체 참여건수는 0');
assert(els['kpi-reserved'].textContent === '0', '초기 신청완료는 0');
assert(els['kpi-visited'].textContent === '0', '초기 다녀옴은 0');
assert(els['kpi-progress'].textContent === '0%', '초기 진행률은 0%');
assert(['신선', '보통', '갱신 필요'].includes(els['kpi-fresh'].textContent), '정보 최신성 값이 표시됨');
assert(['서울상상나라', '여기저기 서울형 키즈카페', "내친구서울관", '서울공예박물관'].every((name) => els['place-list'].innerHTML.includes(name)), '초기 조건에 4곳이 모두 추천됨');

els['in-age'].value = '5-6';
els['in-age'].listeners.change[0]();
assert(['서울상상나라', '여기저기 서울형 키즈카페', "내친구서울관", '서울공예박물관'].every((name) => els['place-list'].innerHTML.includes(name)), '5-6세로 바꿔도 4곳이 유지됨');

els['in-play'].value = '실외 활동';
els['in-play'].listeners.change[0]();
assert(els['place-list'].innerHTML.includes('맞는 장소가 없어요'), '실외 활동 조건에 빈 상태 안내가 나옴');

els['reset-btn'].listeners.click[0]();
assert(els['in-play'].value === 'all', '조건 초기화 후 놀이 유형이 전체로 돌아옴');
assert(els['place-list'].innerHTML.includes('서울상상나라'), '조건 초기화 후 추천이 다시 표시됨');

els['log-place'].value = '테스트 장소';
els['log-kind'].value = 'visit';
els['log-date'].value = '2026-12-23';
els['log-memo'].value = '테스트 메모';
els['log-form'].listeners.submit[0]({ preventDefault() {} });
assert(els['log-body'].innerHTML.includes('테스트 장소'), '방문 기록이 표에 표시됨');
assert(els['kpi-visited'].textContent === '1', '다녀옴수가 1로 갱신됨');
assert(els['kpi-total'].textContent === '1', '전체 참여건수가 1로 갱신됨');
assert(els['kpi-progress'].textContent === '100%', '진행률이 100%로 계산됨');

els['log-place'].value = '서울상상나라';
els['log-kind'].value = 'reservation';
els['log-date'].value = '2026-12-23';
els['log-memo'].value = '';
els['log-form'].listeners.submit[0]({ preventDefault() {} });
assert(els['kpi-reserved'].textContent === '1', '신청완료가 1로 갱신됨');
assert(els['kpi-total'].textContent === '2', '전체 참여건수가 2로 갱신됨');
assert(els['kpi-progress'].textContent === '50%', '진행률이 50%로 계산됨');
assert(els['place-list'].innerHTML.includes('active-amber'), '신청완료 카드의 버튼 상태가 반영됨');

const saved = JSON.parse(store['kid-place-dashboard-v1']);
assert(saved.entries.length === 2, 'localStorage에 기록 2건이 저장됨');

els = run(store);
assert(els['kpi-visited'].textContent === '1', '새로 열어도 다녀옴 기록이 유지됨');
assert(els['kpi-reserved'].textContent === '1', '새로 열어도 신청완료 기록이 유지됨');
assert(els['kpi-total'].textContent === '2', '새로 열어도 전체 참여건수가 유지됨');

console.log('\nAll dashboard checks passed.');