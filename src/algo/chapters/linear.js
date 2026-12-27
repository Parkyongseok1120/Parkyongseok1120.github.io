// 차례로 찾기. 앞에서부터 하나씩 본다.
import { algo, row, dice } from '../algo.js';
import { rnd } from '../../lab/engine.js';

export const values = (seed, n) => { const r = dice(seed), a = Array.from({ length: 20 }, (_, i) => i + 1); for (let i = 19; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, n); };

export default algo({
  id: 'linear',
  short: '차례로 찾기',
  title: '앞에서부터 차례로 찾기',
  lead: '가장 단순한 찾기입니다. 앞에서부터 하나씩 비교합니다. 순서가 섞여 있어도 되고, 자료가 적으면 이것으로 충분합니다.',
  modes: [['find', '값 찾기'], ['min', '가장 가까운 적']],
  params: [['v', '찾을 값', 1, 20, 1], ['n', '배열의 길이', 1, 12, 1]],
  acts: [['다시 섞기', S => { S.seed = S.seed % 97 + 1; }]],
  state: { v: 6, n: 10, seed: 4 },
  hint: '칸을 누르면 그 값을 찾습니다',
  size: [12.4, 4.6],
  run(S, at) {
    const A = values(S.seed, S.n); let c = 0;
    if (S.mode === 'find') {
      at('start', `${S.v}을 찾습니다. 0번 칸부터 봅니다.`, { A, c });
      for (let i = 0; i < S.n; i++) { c++; if (A[i] === S.v) return at('hit', `${i}번 칸에서 찾았습니다. 뒤는 보지 않습니다.`, { A, c, i, end: true, ok: true }); at('look', `${i}번 칸은 ${A[i]}이라서 다릅니다.`, { A, c, i }); }
      return at('none', `끝까지 보았지만 ${S.v}은 없습니다.`, { A, c, i: S.n, end: true });
    }
    let b = 0; at('first', `0번 적의 거리 ${A[0]}을 가장 가까운 것으로 둡니다.`, { A, c, b });
    for (let i = 1; i < S.n; i++) { c++; at('cmp', `${i}번의 ${A[i]}과 지금까지 가장 가까운 ${A[b]}을 비교합니다.`, { A, c, b, i }); if (A[i] < A[b]) { b = i; at('best', `더 가깝습니다. 가장 가까운 적을 ${i}번으로 바꿉니다.`, { A, c, b, i, hot: true }); } }
    at('done', `가장 가까운 적은 ${b}번이고 거리는 ${A[b]}입니다.`, { A, c, b, i: S.n, end: true, ok: true });
  },
  draw(p, f, { S }) {
    f.A.forEach((v, k) => { const on = S.mode === 'find' ? (k === f.i ? (f.ok ? 'r' : 'a') : '') : k === f.b ? (f.end ? 'r' : 'b') : k === f.i ? 'a' : ''; p.text(.7 + k, .9, k, { col: 'muted', size: .26, weight: 400 }); p.cell(.2 + k, 1.2, v, { on, size: .46, dim: k < f.i && !on }); });
    if (f.i < S.n && !f.end) p.point(.7 + f.i, 2.25, 'I', 'a'); if (S.mode === 'min') p.point(.7 + f.b, 2.25 + (f.b === f.i ? 1 : 0), 'Best', f.end ? 'r' : 'b');
    p.text(6.2, 4.2, `비교 ${f.c}번`, { col: 'muted', size: .36 });
  },
  paint(S, x, y, first) { const i = Math.floor(x - .2); if (first && y > 1 && y < 2.4 && i >= 0 && i < S.n) { S.mode = 'find'; S.v = values(S.seed, S.n)[i]; } },
  calc: (S, f) => `<div class="big">비교 ${f.c}번</div>${S.mode === 'find' ? row('찾을 값', S.v) + row('결과', f.end ? (f.ok ? `${f.i}번 칸` : '없음') : '찾는 중') : row('지금 가장 가까운 적', `${f.b}번, 거리 ${f.A[f.b]}`)}${row('가장 많이 비교하면', `${S.mode === 'find' ? S.n : S.n - 1}번`)}`,
  story: [
    { h: '하나씩 비교하기', t: '0번 칸부터 찾는 값과 같은지 봅니다. 같으면 바로 끝내고 뒤는 보지 않습니다.', to: { mode: 'find', v: values(4, 10)[4], n: 10, seed: 4, go: 0 }, then: { go: 'end' }, ms: 2800 },
    { h: '없을 때', t: '없다는 것을 알려면 끝까지 보아야 합니다. 길이가 열 배이면 비교도 열 배입니다.', to: { mode: 'find', v: values(4, 11)[10], n: 10, seed: 4, go: 0 }, then: { go: 'end' }, ms: 3800 },
    { h: '가장 작은 것 찾기', t: '지금까지 본 것 가운데 가장 작은 것의 번호를 `Best`에 적어 둡니다. 더 작은 것이 나올 때만 바꿉니다.', to: { mode: 'min', n: 10, seed: 4, go: 0 }, then: { go: 'end' }, ms: 5200 },
    { h: '끝까지 보아야 하는 이유', t: '가장 가까운 적은 마지막 칸에 있을 수도 있습니다. 정렬되어 있지 않으면 하나도 건너뛸 수 없습니다.', to: { mode: 'min', n: 10, seed: 4, go: 'end' } },
  ],
  why: [
    ['단순한 방법이 알맞을 때', '수십 개쯤이면 차례로 찾기가 가장 빠를 때도 많습니다. 준비할 것이 없고 메모리를 앞에서부터 읽습니다.'],
    ['거리의 제곱으로 비교하기', '어느 쪽이 가까운지만 알면 되므로 제곱근을 구하지 않습니다. 제곱끼리 비교해도 순서는 같습니다.'],
  ],
  uses: [['가까운 적 고르기', '사정거리 안의 적 가운데 거리가 가장 짧은 적을 고릅니다.'], ['빈 칸 찾기', '인벤토리에서 처음 나오는 빈 칸을 찾습니다.'], ['조건에 맞는 퀘스트', '받을 수 있는 첫 퀘스트를 찾습니다.']],
  mistakes: ['찾은 뒤에도 끝까지 돕니다.', '`Best`를 0이라는 값으로 시작합니다. 모든 거리가 0보다 커서 아무도 고르지 않습니다.', '배열이 비어 있는데 0번 칸을 읽습니다.'],
  missions: [
    { t: '한 번만 비교하고 찾기', c: (S, f) => S.mode === 'find' && f.ok && f.c === 1 },
    { t: '12칸을 모두 보고 없다는 것 알아내기', c: (S, f) => f.at === 'none' && f.c === 12 },
    { t: 'Best가 세 번 넘게 바뀌는 배열 찾기', c: (S, f, all) => f.end && all.filter(x => x.at === 'best').length > 3 },
  ],
  quiz: [
    () => ({ q: '차례로 찾기가 가장 많이 비교하는 때는?', o: ['찾는 값이 없을 때', '맨 앞에 있을 때', '배열이 정렬되어 있을 때', '값이 클 때'], a: 0, why: '없다는 것을 알려면 끝까지 봅니다.' }),
    () => ({ q: '섞여 있는 배열에서 가장 작은 값을 찾을 때 볼 칸은?', o: ['모든 칸', '절반', '첫 칸과 마지막 칸', '한 칸'], a: 0, why: '보지 않은 칸에 더 작은 값이 있을 수 있습니다.' }),
    () => ({ q: '가장 가까운 적을 고를 때 거리 대신 비교해도 되는 것은?', o: ['거리의 제곱', '적의 번호', '적의 체력', '적의 속도'], a: 0, why: '거리가 짧으면 제곱도 작아서 순서가 같습니다.' }),
    () => { const n = rnd(10, 100); return { q: `길이가 ${n}인 배열에서 가장 작은 값을 찾습니다. 비교는 몇 번일까요?`, n: n - 1, tol: .01, why: `첫 칸을 기준으로 두고 나머지 ${n - 1}칸과 비교합니다.` }; },
    () => { const n = rnd(20, 80), i = rnd(3, 19); return { q: `길이가 ${n}인 배열의 ${i}번 칸에 찾는 값이 있습니다. 차례로 찾으면 몇 번 비교할까요?`, n: i + 1, tol: .01, why: `0번부터 ${i}번까지 ${i + 1}칸을 봅니다.` }; },
  ],
});
