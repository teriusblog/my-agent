// 앱 디자인을 바꾼다. 실행: node work/apply-design.js
const fs = require('fs');
const path = require('path');
const app = path.join(__dirname, '..', 'app', 'index.html');
const backup = path.join(__dirname, '..', 'app', 'index.before-design.html');

const style = `<style id="theme">
  :root {
    --bg: #f6f3ec; --card: #ffffff; --ink: #1c2230; --muted: #636978; --line: #ebe6da;
    --accent: #2563eb; --accent-soft: #e6eeff; --teal: #0b7a5b; --teal-soft: #dcf5ec;
    --green: #0b7a5b; --green-soft: #dcf5ec; --neutral-soft: #f2eee4;
    --shadow: 0 6px 22px rgba(64, 52, 24, 0.07);
  }
  body {
    line-height: 1.6; word-break: keep-all;
    background: radial-gradient(900px 480px at 0 0, #ffe9d2, transparent 70%), radial-gradient(900px 480px at 100% 0, #dde8ff, transparent 70%), var(--bg);
    background-repeat: no-repeat;
  }
  .page { max-width: 1160px; padding-top: 36px; }
  header { background: none; border: 0; box-shadow: none; padding: 0 4px; margin-bottom: 22px; }
  .eyebrow { color: var(--accent); letter-spacing: 0; font-size: 0.9rem; }
  h1 { font-size: clamp(1.65rem, 3.6vw, 2.4rem); letter-spacing: -0.04em; line-height: 1.25; }
  .lead { margin-top: 6px; }
  .fresh { background: var(--card); border: 0; box-shadow: var(--shadow); font-weight: 700; }
  h2 { font-size: 1.2rem; letter-spacing: -0.025em; }
  h2 small { letter-spacing: 0; }
  .layout { grid-template-columns: 290px minmax(0, 1fr); gap: 20px; }
  .content { display: flex; flex-direction: column; gap: 20px; min-width: 0; }
  .panel, .content > section { margin: 0; padding: 24px; border: 1px solid var(--line); border-radius: 26px; box-shadow: var(--shadow); }
  .content > section:nth-of-type(1) { padding: 0; border: 0; background: none; box-shadow: none; }
  .content > section:nth-of-type(2) { order: -1; }
  #kpi-sub { padding: 5px 13px; border-radius: 999px; background: var(--neutral-soft); font-weight: 700; }
  .summary-grid { position: relative; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; margin: 0; padding-bottom: 30px; }
  .kpi { padding: 0; border: 0; background: none; box-shadow: none; text-align: center; }
  .kpi { display: flex; flex-direction: column-reverse; justify-content: flex-end; }
  .kpi:last-child, .kpi .sub { display: none; }
  .kpi .label { font-size: 0.88rem; font-weight: 700; }
  .kpi .value, .kpi.progress .value { margin: 0; font-size: clamp(1.9rem, 5vw, 2.7rem); letter-spacing: -0.05em; line-height: 1.25; }
  #kpi-reserved { color: var(--accent); }
  #kpi-visited { color: var(--teal); }
  .progress-track { position: absolute; left: 0; right: 0; bottom: 0; height: 12px; margin: 0; }
  .progress-fill { background: linear-gradient(90deg, #4f8ff7, #2fc3a4); }
  .filter-line { margin: 0 0 14px; padding: 0; background: none; color: var(--muted); }
  .quick { display: flex; flex-wrap: wrap; gap: 8px; margin: 0 0 16px; }
  .quick[hidden] { display: none; }
  .quick button { min-height: 44px; padding: 0 18px; border: 1px solid var(--line); border-radius: 18px; background: var(--card); color: var(--ink); font-weight: 700; font-size: 0.92rem; }
  .quick button[aria-pressed="true"] { border-color: var(--accent); background: var(--accent); color: #fff; box-shadow: 0 6px 16px rgba(37, 99, 235, 0.28); }
  .quick-empty { margin: 0; padding: 26px; border-radius: 26px; background: var(--card); text-align: center; color: var(--muted); }
  #place-list { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px; }
  #place-list > :only-child { grid-column: 1 / -1; }
  .place, .place.top { padding: 14px 20px 20px; border: 1px solid var(--line); border-radius: 26px; box-shadow: var(--shadow); }
  .place[hidden] { display: none; }
  .place-photo { width: calc(100% + 12px); max-width: none; height: 200px; margin: 0 -6px 4px; border-radius: 18px; }
  .place-head h3 { font-size: 1.2rem; letter-spacing: -0.03em; }
  .place-facts strong { font-size: 1.1rem; }
  .badge { padding: 4px 11px; border: 0; font-size: 0.78rem; }
  .place-more { padding: 10px 14px; border: 0; border-radius: 14px; background: #faf8f2; }
  .place-actions .btn { flex: 1; min-height: 44px; }
  .btn, .btn.small, .choice { border-radius: 14px; }
  .btn.primary:hover { background: #1d4fc4; }
  select, input[type="text"], input[type="date"], .review-line input { border-radius: 14px; }
  .panel .inline-actions .btn { flex: 1 1 100%; }
  .content > section > details { padding: 0; border: 0; background: none; }
  .review { border-radius: 18px; }
  .log-table-wrap { position: relative; }
  th, td { border: 0; border-bottom: 1px solid var(--line); padding: 13px 12px; }
  thead th { background: none; color: var(--muted); }
  tbody tr:nth-child(even) { background: none; }
  select:focus-visible, input:focus-visible, button:focus-visible, summary:focus-visible { outline: 3px solid rgba(37, 99, 235, 0.5); outline-offset: 2px; }
  @media (max-width: 1000px) { #place-list { grid-template-columns: 1fr; } }
  @media (max-width: 860px) {
    .layout { display: flex; flex-direction: column; align-items: stretch; }
    .content { display: contents; }
    .content > section { order: 2; }
    .panel { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
    .panel > * { margin: 0 !important; }
    .panel > :not(.field) { grid-column: 1 / -1; }
  }
  @media (max-width: 620px) {
    .page { padding: 24px 14px 40px; }
    .panel, .content > section { padding: 20px 18px; border-radius: 24px; }
    .kpi .label { font-size: 0.78rem; }
    .panel select { padding: 10px 6px; font-size: 0.82rem; }
    .quick button { padding: 0 14px; font-size: 0.86rem; }
  }
</style>`;

const script = `<script id="quick-filter">
(function () {
  var list = document.getElementById('place-list');
  var tests = [
    ['전체', function () { return true; }],
    ['무료', function (card) { return card.querySelector('.place-facts strong').textContent.trim() === '무료'; }],
    ['예약 필요', function (card) { return card.textContent.indexOf('사전 예약') >= 0; }],
    ['다녀온 곳', function (card) { return !!card.querySelector('[data-action="visited"][aria-pressed="true"]'); }]
  ];
  var current = 0;
  var bar = document.createElement('div');
  var empty = document.createElement('p');
  bar.className = 'quick';
  bar.setAttribute('role', 'group');
  bar.setAttribute('aria-label', '추천 장소 골라 보기');
  empty.className = 'quick-empty';
  empty.textContent = '여기에 해당하는 곳이 아직 없어요.';
  tests.forEach(function (test, index) {
    var button = document.createElement('button');
    button.type = 'button';
    button.addEventListener('click', function () { current = index; update(); });
    bar.appendChild(button);
  });
  list.before(bar);
  list.after(empty);

  function update() {
    var cards = Array.prototype.slice.call(list.querySelectorAll('.place'));
    tests.forEach(function (test, index) {
      bar.children[index].textContent = test[0] + ' ' + cards.filter(test[1]).length;
      bar.children[index].setAttribute('aria-pressed', String(index === current));
    });
    cards.forEach(function (card) { card.hidden = !tests[current][1](card); });
    bar.hidden = !cards.length;
    empty.hidden = !cards.length || cards.some(function (card) { return !card.hidden; });
  }

  new MutationObserver(update).observe(list, { childList: true });
  update();
})();
</script>`;

const before = fs.readFileSync(app, 'utf8');
if (before.includes('id="quick-filter"')) throw new Error('이미 바꾼 디자인이에요.');
const start = before.indexOf('<style id="theme">');
const end = before.indexOf('</style>', start);
if (start < 0 || before.split('</body>').length !== 2) throw new Error('바꿀 곳을 찾지 못했어요.');
let after = before.slice(0, start) + style + before.slice(end + '</style>'.length);
after = after.replace('</body>', () => script + '\n</body>');
fs.writeFileSync(backup, before);
fs.writeFileSync(app, after);
console.log('완료: 디자인을 바꿨어요. 예전 화면은 app/index.before-design.html에 있어요.');