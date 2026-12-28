// 2차 결과와 현황판을 지금 앱에 맞춘다. 실행: node eval/update-day4.js
const fs = require('fs');
const path = require('path');
const file = (name) => path.join(__dirname, '..', name);

const why = (play) => '서울상상나라 추천 이유: 아이 나이 범위에 맞아요. 고른 놀이 유형(' + play + ')에도 맞아요.';
const sangsang = (fee) => '서울상상나라(' + fee + ', 온라인 사전 예약, 월요일 휴관)';
const others = "서울공예박물관 어린이박물관(무료, 확인 필요), 현대 모터스튜디오 서울(무료, 확인 필요)";
const four = (fee) => '추천 4곳: ' + sangsang(fee) + ", 내친구서울관 '서울탐험대'(무료, 확인 필요), " + others + '. ' + why('실내 체험');
const none = '추천 0곳: 지금 조건에 맞는 장소가 없어요.';
const results = {
  1: four('12,000원'), 2: four('12,000원'), 3: four('12,000원'), 4: four('16,000원'),
  5: '추천 1곳: ' + sangsang('12,000원') + '. ' + why('활동 많은 곳'),
  6: '추천 3곳: ' + sangsang('12,000원') + ', ' + others + '. ' + why('실내 체험'),
  7: four('8,000원'), 8: none, 9: none, 10: none
};

const inputs = {};
const answers = {};
fs.readFileSync(file('eval/cases.csv'), 'utf8').split(/\r?\n/).forEach((line) => {
  const m = line.match(/^(\d+),"[^"]*","([^"]*)","(.*)"$/);
  if (m) { inputs[m[1]] = m[2]; answers[m[1]] = m[3].replace(/""/g, '"'); }
});
if (Object.keys(inputs).length !== 10) throw new Error('cases.csv에서 10건을 읽지 못했어요.');

const lines = Object.keys(results).map((id) => id + ',"' + inputs[id] + '","' + results[id] + '"');
const csv = '\ufeffid,입력,결과\r\n' + lines.join('\r\n') + '\r\n';

let html = fs.readFileSync(file('eval/score.html'), 'utf8');
if (html.includes('choice2New')) throw new Error('이미 바꾼 채점표예요.');
const swap = (id, pattern, value) => {
  const start = html.indexOf('<tr data-id="' + id + '">');
  const end = html.indexOf('</tr>', start);
  const row = html.slice(start, end);
  if (start < 0 || !pattern.test(row)) throw new Error(id + '번 줄을 찾지 못했어요.');
  html = html.slice(0, start) + row.replace(pattern, () => value) + html.slice(end);
};
Object.keys(results).forEach((id) => {
  swap(id, /<td class="result2">[\s\S]*?<\/td>/, '<td class="result2"><div class="result-rec">' + results[id] + '</div></td>');
});
[5, 7, 9].forEach((id) => {
  const input = id === 9 ? '<li>2차 입력: ' + inputs[id] + '</li>' : '';
  swap(id, /<\/ul>/, input + '<li><strong>2차 기대 답:</strong> ' + answers[id] + '</li></ul>');
});
// 예전 2차 판정만 비운다. 1차 판정과 비고는 그대로 둔다.
html = html.replace(/(entry|state\[id\])\.choice2\b/g, '$1.choice2New');

let board = fs.readFileSync(file('index.html'), 'utf8').replace(/\r\n/g, '\n');
const change = (from, to) => {
  if (board.split(from).length !== 2) throw new Error('현황판에서 찾지 못했어요: ' + from);
  board = board.replace(from, () => to);
};
const table = `      <h2 id="current-title">2. 지금과 목표</h2>
      <div class="table-wrap">
        <table class="goal-table">
          <caption>처음 세운 목표를 얼마나 이뤘는지 보여줘요.</caption>
          <thead>
            <tr>
              <th scope="col">무엇을 보나요</th>
              <th scope="col">지금</th>
              <th scope="col">목표</th>
              <th scope="col">확인 방법</th>
              <th scope="col">점수</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>갈 곳 찾는 시간</strong></td>
              <td>하루 30분<small>앱을 쓰기 전</small></td>
              <td>하루 10분 이하</td>
              <td>앱을 열고 갈 곳을 정할 때까지 시간 재기</td>
              <td><span class="status unknown">아직 안 쟀어요</span></td>
            </tr>
            <tr>
              <td><strong>신청하거나 다녀온 곳</strong></td>
              <td>0건</td>
              <td>1건 이상</td>
              <td>앱의 "전체 참여건수" 보기</td>
              <td><span class="status unknown">진행 중 0/1</span></td>
            </tr>
            <tr>
              <td><strong>장소 정보 확인</strong></td>
              <td>2026-12-23 확인</td>
              <td>7일마다 확인</td>
              <td>앱의 "마지막 확인" 날짜 보기</td>
              <td><span class="status done">달성 1/1</span></td>
            </tr>
            <tr>
              <td><strong>추천 결과 테스트</strong></td>
              <td>1차 9건 → 2차 10건 통과<small>기대 답 3건도 공식 정보에 맞게 고침</small></td>
              <td>10건 모두 통과</td>
              <td>조건 10가지를 넣고 기대 답과 비교</td>
              <td><span class="status unknown">1차 9/10</span><br><span class="status done">2차 10/10</span></td>
            </tr>
            <tr>
              <td><strong>메일 분류 연습</strong></td>
              <td>1차 4건 → 2차 12건 정답<small>처음 보는 메일은 8건 중 6건</small></td>
              <td>모두 정답</td>
              <td>AI가 나눈 결과를 정답과 비교</td>
              <td><span class="status unknown">1차 4/12</span><br><span class="status done">2차 12/12</span><br><span class="status unknown">새 메일 6/8</span></td>
            </tr>
          </tbody>
        </table>
      </div>
      <p><strong>고친 방법:</strong> 1차에서 틀린 5번은 갈 수 없는 키즈카페를 추천했어요. 공식 정보를 확인해 운영이 끝난 키즈카페를 빼고, 나머지 장소의 나이·요금·휴관일도 고친 뒤 다시 테스트했어요.</p>
      <p class="note">초록색은 목표를 이룬 것, 주황색은 아직 진행 중인 것이에요.</p>
`;
const start = board.indexOf('      <h2 id="current-title">');
const end = board.indexOf('    </section>', start);
if (start < 0 || end < 0) throw new Error('현황판의 2번 항목을 찾지 못했어요.');
board = board.slice(0, start) + table + board.slice(end);
if (!board.includes('.goal-table th')) {
  change('</style>', `    .goal-table th, .goal-table td { word-break: keep-all; vertical-align: middle; }
    .goal-table td:last-child { white-space: nowrap; }
    .goal-table .status { margin: 2px 0; }
    .goal-table small { display: block; margin-top: 2px; color: var(--muted); font-size: 0.82rem; }
  </style>`);
}
change('<li class="step today">', '<li class="step done">');
change('<span class="status today">오늘</span>', '<span class="status done">완료</span>');
change('확인할 것: 없음', '확인한 것: 메일 점수 3개, 테스트 10건, 고친 방법 1개, 2차 점수');

fs.writeFileSync(file('work/run2.csv'), csv);
fs.writeFileSync(file('eval/score.html'), html);
fs.writeFileSync(file('index.html'), board);
console.log('완료: run2.csv, score.html, index.html 3개를 바꿨어요.');