// 이분 탐색. 경험치 표에서 레벨을 찾는다.
import { algo, josa, row } from '../algo.js';
import { rnd } from '../../lab/engine.js';

const NEED = [0, 20, 50, 90, 150, 230, 330, 450, 600, 780, 1000, 1260, 1560, 1900, 2300, 2800];
const table = S => NEED.slice(0, S.n);
/** 앞에서부터 하나씩 볼 때의 비교 횟수 */
const linear = (A, x) => { const i = A.findIndex(v => v > x); return i < 0 ? A.length : i + 1; };
/** Mid 를 구하는 계산. to 는 알고리즘이 구한 값 */
const midWork = (l, h, to) => [{
  given: [['Low', l], ['High', h]], ask: 'Mid는 몇 번 칸일까요?', to,
  steps() {
    const d = h - l, half = Math.floor(d / 2), n = l + half, odd = d % 2;
    return [
      { say: '남은 후보를 센다', f: 'High − Low', put: `${h} − ${l}`, n: d, why: 'High가 가리키는 칸은 후보에 들어가지 않습니다. 그래서 빼기만 해도 칸의 수가 나옵니다.', trap: [[d + 1, 'High가 가리키는 칸까지 셌습니다. 그 칸은 후보가 아닙니다.']] },
      { say: '절반을 구한다', f: '1번 ÷ 2', put: '{1} ÷ 2', n: half, cut: odd, why: 'C++에서 정수끼리 나누면 나머지는 없어집니다.', trap: [[d / 2, '나머지를 버리지 않았습니다. 정수끼리 나누면 소수 부분이 없어집니다.'], [half + 1, '올림을 했습니다. 정수 나눗셈은 나머지를 버립니다.']] },
      { say: 'Low에서 절반만큼 뒤로 간다', f: 'Mid = Low + 2번', put: `${l} + {2}`, n, why: '후보는 0번이 아니라 Low번 칸에서 시작합니다.', trap: [
        [l + d / 2, '나머지를 버리지 않았습니다. 정수끼리 나누면 소수 부분이 없어집니다.'], ...odd ? [[n + 1, '올림을 했습니다. 정수 나눗셈은 나머지를 버립니다.']] : [],
        [half, '절반까지만 구했습니다. Low를 더해야 칸의 번호가 됩니다.'], [d, 'High에서 Low를 빼기만 했습니다. 2로 나누고 Low를 더합니다.'], [Math.floor(h / 2), 'High만 반으로 나눴습니다. High에서 Low를 뺀 다음 나눕니다.'], [l + d, '2로 나누지 않았습니다.'] ] },
    ];
  },
}];
/** 절반을 버리고 남은 칸을 세는 계산. v 는 Mid 칸의 값 */
const cutWork = (l, h, m, v, exp, to) => [{
  given: [['Low', l], ['High', h], ['Mid', m], ['Mid 칸의 값', v], ['경험치', exp]], ask: '값을 비교해 한쪽을 버리면 후보는 몇 칸 남을까요?', to,
  steps: () => v <= exp ? [
    { say: 'Mid 다음 칸을 새 Low로 잡는다', f: 'Low = Mid + 1', put: `${m} + 1`, n: m + 1, why: josa(`${v}은 ${exp}보다 크지 않습니다. Mid 칸도 이미 봤으므로 함께 버립니다.`), trap: [[m, 'Mid 칸을 버리지 않았습니다. 이미 본 칸이라서 그다음 칸부터 남깁니다.']] },
    { say: '남은 후보를 센다', f: 'High − 새 Low', put: `${h} − {1}`, n: h - m - 1, why: 'High는 그대로이고 Low만 바뀌었습니다.', trap: [[h - m, 'Mid 칸을 버리지 않았습니다. 이미 본 칸이라서 새 Low는 Mid + 1입니다.'], [m - l, josa(`반대쪽을 버렸습니다. ${v}은 ${exp}보다 크지 않으므로 앞쪽을 버립니다.`)], [h - l, '아직 버리지 않은 칸의 수입니다.'], [m + 1, '새 Low까지만 구했습니다. High에서 빼야 칸의 수가 됩니다.']] },
  ] : [
    { say: 'Mid를 새 High로 잡고 남은 후보를 센다', f: 'Mid − Low', put: `${m} − ${l}`, n: m - l, why: josa(`${v}은 ${exp}보다 큽니다. High가 가리키는 칸은 후보가 아니므로 Mid를 그대로 High로 씁니다.`), trap: [[m - l + 1, 'Mid 칸도 셌습니다. 새 High가 가리키는 칸은 후보에 들어가지 않습니다.'], [h - m - 1, josa(`반대쪽을 버렸습니다. ${v}은 ${exp}보다 크므로 뒤쪽을 버립니다.`)], [h - m, josa(`반대쪽을 버렸습니다. ${v}은 ${exp}보다 크므로 뒤쪽을 버립니다.`)], [h - l, '아직 버리지 않은 칸의 수입니다.']] },
  ],
}];

export default algo({
  id: 'bsearch',
  short: '이분 탐색',
  title: '이분 탐색으로 레벨 찾기',
  lead: '작은 값부터 놓인 표에서 가운데를 보고, 답이 없는 절반을 버립니다. 표가 두 배로 길어져도 비교는 한 번만 늘어납니다.',
  params: [['exp', '경험치', 0, 3000, 10], ['n', '최고 레벨', 1, 16, 1]],
  state: { exp: 700, n: 16 },
  gen: () => ({ exp: rnd(0, 300) * 10, n: rnd(8, 16) }),
  size: [8.4, 6.4],
  run(S, at) {
    const A = table(S); let low = 0, high = A.length, c = 0; const log = [];
    at('init', `0번 칸부터 ${high}번 칸 앞까지 모두 후보입니다.`, { low, high, c, log: [] });
    while (low < high) {
      const mid = low + Math.floor((high - low) / 2), l = low, h = high, cut = () => cutWork(l, h, mid, A[mid], S.exp, high - low); c++; log.push(mid);
      at('mid', `후보의 가운데는 ${mid}번 칸이고 값은 ${A[mid]}입니다.`, { low, high, mid, c, log: [...log], work: midWork(low, high, mid) });
      if (A[mid] <= S.exp) { low = mid + 1; at('right', `${A[mid]}은 ${S.exp}보다 크지 않습니다. ${mid}번 칸까지 버립니다.`, { low, high, mid, c, log: [...log], work: cut() }); }
      else { high = mid; at('left', `${A[mid]}은 ${S.exp}보다 큽니다. ${mid}번 칸부터 뒤를 버립니다.`, { low, high, mid, c, log: [...log], work: cut() }); }
    }
    at('done', `레벨은 ${low}입니다. ${c}번 비교했습니다.`, { low, high, c, log: [...log], end: true });
  },
  draw(p, f, { S }) {
    const at = i => [.2 + i % 8, i < 8 ? 1.3 : 3.9];
    table(S).forEach((v, i) => {
      const [x, y] = at(i), live = i >= f.low && i < f.high, on = f.end ? (i === f.low - 1 ? 'r' : '') : i === f.mid && f.at === 'mid' ? 'a' : live ? 'b' : '', k = f.log.indexOf(i);
      p.cell(x, y, v, { on, dim: !on, size: .34 });
      p.text(x + .5, y - .18, i, { col: 'muted', size: .22, weight: 400 });
      if (k >= 0) p.text(x + .5, y + 1.2, `${k + 1}번째`, { col: 'muted', size: .22, max: .95 });
      if (i === f.mid && f.at === 'mid') p.point(x + .5, y + 1.42, 'Mid', 'a');
      if (f.end && i === f.low - 1) p.point(x + .5, y + 1.42, `레벨 ${f.low}`, 'r');
    });
    p.text(4.2, .5, f.high > f.low ? `남은 후보 ${f.high - f.low}칸` : `경험치 ${S.exp}이면 레벨 ${f.low}`, { col: f.end ? 'r' : 'b', size: .4 });
  },
  calc: (S, f) => `<div class="big">비교 ${f.c}번</div>${row('Low', f.low)}${row('High', f.high)}${row('남은 후보', f.high - f.low)}<p>앞에서부터 하나씩 보면 ${linear(table(S), S.exp)}번 비교합니다.</p>`,
  predict: { q: '칸이 16개입니다. 가운데를 보고 절반을 버리면 많아야 몇 번 비교할까요?', o: ['5번', '16번'], a: 0, why: '16, 8, 4, 2, 1로 줄어들고, 마지막 한 칸을 확인하는 비교까지 다섯 번입니다.', to: { exp: 10, n: 16, go: 0 } },
  story: [
    { h: '후보', t: '답이 있을 수 있는 칸을 `Low`와 `High` 사이로 적습니다. 처음에는 모든 칸이 후보입니다.', to: { exp: 700, n: 16, go: 0 } },
    { h: '가운데 보기', t: '후보의 가운데 칸을 봅니다. 값이 작은 순서로 놓여 있어서 이 비교 한 번으로 어느 쪽 절반이 필요 없는지 알 수 있습니다.', to: { exp: 700, n: 16, go: 0 }, then: { go: 'mid' }, ms: 900 },
    { h: '절반 버리기', t: '가운데 값이 경험치보다 크지 않으면 앞쪽을, 크면 뒤쪽을 버립니다. 버린 칸은 다시 보지 않습니다.', to: { exp: 700, n: 16, go: 'mid' }, then: { go: 'mid:3' }, ms: 3200 },
    { h: '끝나는 때', t: '후보가 없어지면 끝납니다. `Low`는 경험치보다 큰 첫 칸의 번호이고, 이 표에서는 그 번호가 레벨입니다.', to: { exp: 700, n: 16, go: 'mid:3' }, then: { go: 'end' }, ms: 3200 },
    { h: '같은 값', t: '경험치가 600과 똑같으면 레벨이 올라야 합니다. 그래서 비교에 `<=`를 씁니다. `<`로 쓰면 1만큼 더 모아야 올라갑니다.', to: { exp: 600, n: 16, go: 0 }, then: { go: 'end' }, ms: 4500 },
  ],
  why: [
    ['비교 횟수', '한 번 볼 때마다 후보가 절반이 됩니다. 칸이 1,000개이면 10번, 100만 개이면 20번이면 끝납니다.'],
    ['정렬이 먼저', '가운데 값 하나로 절반을 버리는 것은 값이 순서대로 놓여 있을 때만 맞습니다. 한 번만 찾을 자료라면 정렬하지 말고 앞에서부터 찾는 편이 빠릅니다.'],
    ['가운데를 구하는 식', '`(Low + High) / 2`는 두 수를 더할 때 int의 범위를 넘을 수 있습니다. `Low + (High - Low) / 2`는 넘지 않습니다.'],
  ],
  uses: [['레벨 계산', '모은 경험치로 지금 레벨을 찾습니다.'], ['애니메이션', '지금 시간이 어느 두 키 사이인지 찾습니다.'], ['리플레이', '시간순으로 쌓인 기록에서 원하는 시각을 찾습니다.']],
  mistakes: ['정렬하지 않은 배열에서 씁니다. 오류 없이 틀린 답이 나옵니다.', '`Low = Mid`로 적습니다. 후보가 한 칸일 때 줄어들지 않아서 끝나지 않습니다.', '없는 값을 찾을 때 Low가 배열의 크기와 같을 수 있다는 것을 잊고 그 칸을 읽습니다.'],
  missions: [
    { t: '레벨이 정확히 10이 되는 경험치 찾기', c: (S, f) => f.end && f.low === 10 },
    { t: '16칸에서 다섯 번 비교하게 만들기', c: (S, f) => S.n === 16 && f.end && f.c === 5 },
    { t: '세 번 안에 끝나는 표의 길이 찾기', c: (S, f) => S.n >= 4 && f.end && f.c <= 3 },
  ],
  quiz: [
    () => ({ q: '이분 탐색을 쓰려면 배열이 어떤 상태여야 할까요?', o: ['정렬되어 있어야 한다', '비어 있지 않아야 한다', '같은 값이 없어야 한다', '길이가 2의 거듭제곱이어야 한다'], a: 0, why: '가운데 값 하나로 절반을 버리려면 값이 순서대로 놓여 있어야 합니다.' }),
    () => ({ q: '칸의 수가 두 배로 늘어나면 비교 횟수는?', o: ['한 번 늘어난다', '두 배가 된다', '네 배가 된다', '늘지 않는다'], a: 0, why: '첫 비교에서 절반을 버리면 원래 길이로 돌아옵니다.' }),
    () => ({ q: '후보가 한 칸일 때 `Low = Mid`로 적으면?', o: ['반복문이 끝나지 않는다', '한 번 더 빨리 끝난다', '배열 밖을 읽는다', '결과가 같다'], a: 0, why: 'Mid가 Low와 같아서 Low가 그대로입니다. 그래서 `Mid + 1`을 넣습니다.' }),
    () => ({ q: '이분 탐색을 쓰기에 알맞은 것은?', o: ['시간순으로 쌓인 기록에서 어떤 시각 찾기', '순서 없이 담긴 인벤토리에서 아이템 하나 찾기', '매 프레임 섞이는 적 목록에서 이름 찾기', '칸이 세 개인 배열에서 값 찾기'], a: 0, why: '이미 정렬되어 있고 길어질 수 있는 자료에서 효과가 큽니다.' }),
    () => { const k = rnd(3, 10); return { q: `정렬된 칸이 ${2 ** k}개입니다. 후보를 한 칸으로 줄이려면 절반으로 몇 번 나누어야 할까요?`, n: k, tol: .01, why: `2를 ${k}번 곱하면 ${2 ** k}입니다.` }; },
    () => { const l = rnd(0, 6), h = l + rnd(3, 12), m = l + Math.floor((h - l) / 2); return { q: `Low가 ${l}, High가 ${h}입니다. <code>Low + (High - Low) / 2</code>로 구한 Mid는?`, n: m, tol: .01, why: `정수 나눗셈은 나머지를 버립니다. ${l} + ${h - l} / 2 = ${m}입니다.` }; },
    () => { const i = rnd(2, 13), x = NEED[i] + pickIn(i); return { q: `표가 0, 20, 50, 90, 150, 230, 330, 450, 600, 780, 1000, 1260, 1560, 1900, 2300입니다. 경험치 ${x}이면 레벨은?`, n: i + 1, tol: .01, why: `${NEED[i]}까지는 넘었고 ${NEED[i + 1]}에는 못 미쳐서 ${i + 1}레벨입니다.` }; },
  ],
});
function pickIn(i) { return rnd(0, NEED[i + 1] - NEED[i] - 1); }
