// 실행 횟수. 한 번씩 보기, 둘씩 짝지어 보기, 절반씩 버리기를 비교한다.
import { algo, dice, row } from '../algo.js';
import { rnd } from '../../lab/engine.js';

const HP = [80, 0, 45, 100, 0, 30, 65, 0, 90, 15, 70, 0, 55, 100, 5, 40];
const r = dice(3), POS = Array.from({ length: 16 }, () => +(r() * 20).toFixed(1));
const TIMES = { one: n => n, pair: n => n * (n - 1) / 2, half: n => { let c = 0; for (; n > 1; n = Math.floor(n / 2)) c++; return c; } };

export default algo({
  id: 'bigo',
  short: '실행 횟수',
  title: '자료가 늘 때의 실행 횟수',
  lead: '같은 일을 하는 코드라도 자료가 늘어날 때 느려지는 정도가 다릅니다. 안쪽 줄이 몇 번 실행되는지 세어서 비교합니다.',
  modes: [['one', '한 번씩'], ['pair', '둘씩 짝지어'], ['half', '절반씩']],
  params: [['n', '자료의 수 N', 2, 16, 1]],
  state: { n: 8 },
  size: S => S.mode === 'one' ? [8.4, 5] : S.mode === 'pair' ? [S.n + 1.2, S.n + 1.2] : [S.n + 2.6, S.n * .5 + 1],
  run(S, at) {
    let c = 0, sum = 0;
    if (S.mode === 'one') {
      at('one0', `적 ${S.n}명의 체력을 한 번씩 봅니다.`, { c, sum });
      for (let i = 0; i < S.n; i++) { c++; if (HP[i] > 0) sum++; at('one', `${i}번의 체력은 ${HP[i]}입니다.${HP[i] ? '' : ' 세지 않습니다.'}`, { c, sum, i }); }
      at('oneend', `${c}번 실행했고, 살아 있는 적은 ${sum}명입니다.`, { c, sum });
    } else if (S.mode === 'pair') {
      const hit = [];
      at('pair0', `적 ${S.n}명을 둘씩 짝지어 거리를 봅니다.`, { c, sum, hit: [] });
      for (let i = 0; i < S.n; i++) for (let j = i + 1; j < S.n; j++) { c++; const near = Math.abs(POS[i] - POS[j]) < 1.5; if (near) { sum++; hit.push(i * 16 + j); } at('pair', `${i}번과 ${j}번의 거리는 ${Math.abs(POS[i] - POS[j]).toFixed(1)}입니다.${near ? ' 가깝습니다.' : ''}`, { c, sum, i, j, hit: [...hit] }); }
      at('pairend', `${c}번 실행했고, 가까운 짝은 ${sum}쌍입니다.`, { c, sum, i: S.n, hit: [...hit] });
    } else {
      const list = [S.n]; let n = S.n;
      at('half0', `후보 ${n}개에서 시작합니다.`, { c, list: [n] });
      while (n > 1) { n = Math.floor(n / 2); c++; list.push(n); at('half', `절반을 버려서 ${n}개가 남습니다.`, { c, list: [...list] }); }
      at('halfend', `${c}번 만에 한 개가 남았습니다.`, { c, list: [...list], end: true });
    }
  },
  draw(p, f, { S }) {
    if (S.mode === 'one') {
      for (let i = 0; i < S.n; i++) { const x = .2 + i % 8, y = i < 8 ? .9 : 2.9, on = f.i === i ? 'a' : i < f.c ? (HP[i] ? 'r' : '') : ''; p.cell(x, y, HP[i], { on, dim: i < f.c && !HP[i] }); p.text(x + .5, y - .2, i, { col: 'muted', size: .24, weight: 400 }); }
    } else if (S.mode === 'pair') {
      const n = S.n, x0 = 1, y0 = 1;
      for (let i = 0; i < n; i++) { p.text(x0 + i + .5, y0 - .4, i, { col: i === f.j ? 'a' : 'muted' }); p.text(x0 - .4, y0 + i + .5, i, { col: i === f.i ? 'a' : 'muted' }); }
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        if (j <= i) { p.box(x0 + j + .06, y0 + i + .06, .88, .88, { fill: 'transparent' }); continue; }
        const now = f.i === i && f.j === j, done = i < f.i || (i === f.i && j < f.j);
        p.box(x0 + j + .06, y0 + i + .06, .88, .88, now ? { on: 'a' } : done ? { on: f.hit.includes(i * 16 + j) ? 'r' : 'b', lw: 1 } : {});
      }
    } else f.list.forEach((n, k) => { const y = .5 + k * 1.5; for (let i = 0; i < S.n; i++) if (i < n) p.box(.2 + i + .06, y + .06, .88, .88, { on: k === f.list.length - 1 ? (f.end ? 'r' : 'a') : 'b' }); p.text(.2 + n + .3, y + .5, `${n}개`, { align: 'left', size: .7, col: 'muted' }); });
  },
  calc(S, f) {
    const g = TIMES[S.mode], big = S.n * 100;
    return `<div class="big">${f.c}번 실행</div>${row(`N이 ${S.n}일 때`, `${g(S.n).toLocaleString()}번`)}${row(`N이 ${S.n * 2}일 때`, `${g(S.n * 2).toLocaleString()}번`)}${row(`N이 ${big.toLocaleString()}일 때`, `${g(big).toLocaleString()}번`)}`;
  },
  predict: { q: '적이 8명이면 짝은 28쌍입니다. 16명으로 늘면 몇 쌍일까요?', o: ['120쌍', '56쌍'], a: 0, why: '16 × 15 ÷ 2 = 120입니다. 사람은 두 배인데 짝은 네 배 넘게 늘어납니다.', to: { mode: 'pair', n: 16, go: 0 } },
  story: [
    { h: '한 번씩 보기', t: '적마다 체력을 한 번 봅니다. 적이 N명이면 안쪽 줄도 N번 실행됩니다. 이것을 O(N)이라고 적습니다.', to: { mode: 'one', n: 8, go: 0 }, then: { go: 'end' }, ms: 2600 },
    { h: '둘씩 짝짓기', t: '모든 적의 짝을 비교하면 N(N - 1) / 2번 실행됩니다. N이 커지면 N × N에 비례해 늘어나서 O(N²)이라고 적습니다.', to: { mode: 'pair', n: 8, go: 0 }, then: { go: 'end' }, ms: 3600 },
    { h: '두 배로 늘리기', t: '적을 16명으로 늘리면 짝은 28쌍에서 120쌍이 됩니다. 8명일 때 괜찮던 코드가 100명일 때 느려지는 이유입니다.', to: { mode: 'pair', n: 16, go: 0 }, then: { go: 'end' }, ms: 4500 },
    { h: '절반씩 버리기', t: '한 번에 절반을 버리면 16개도 네 번이면 한 개가 됩니다. 자료가 두 배가 되어도 한 번만 늘어납니다. O(log N)이라고 적습니다.', to: { mode: 'half', n: 16, go: 0 }, then: { go: 'end' }, ms: 2600 },
  ],
  why: [
    ['작은 항을 버리는 이유', 'N(N - 1) / 2는 풀면 N² / 2 - N / 2입니다. N이 커질수록 N²이 거의 전부를 차지해서 나머지와 앞에 곱한 수는 적지 않습니다.'],
    ['빅오가 알려 주지 않는 것', '자료가 늘 때 얼마나 느려지는지는 알려 주지만 실제로 몇 밀리초인지는 알려 주지 않습니다. 자료가 적으면 O(N²)이 더 빠를 때도 있어서 시간은 프로파일러로 잽니다.'],
    ['평균과 최악', '같은 코드도 자료에 따라 횟수가 달라집니다. 해시 테이블처럼 평균은 O(1)이고 최악은 O(N)인 것이 있습니다.'],
  ],
  uses: [['적끼리 거리 재기', '모두 짝지으면 O(N²)입니다. 공간을 나누어 줄입니다.'], ['매 프레임 도는 코드', '60 FPS이면 한 프레임은 약 16.7ms입니다. 횟수가 곧 비용이 됩니다.'], ['로딩', '아이템 수천 개를 이름으로 찾을 때 방법에 따라 차이가 커집니다.']],
  mistakes: ['반복문이 하나면 O(N)이라고 생각합니다. 안에서 부르는 함수도 돌고 있으면 곱해집니다.', '빅오만 보고 고릅니다. 자료가 몇 개인지 먼저 봅니다.', '매 프레임 부르는 코드와 한 번만 부르는 코드를 똑같이 급하게 다룹니다.'],
  missions: [
    { t: '짝을 100번 넘게 비교하게 만들기', c: (S, f) => S.mode === 'pair' && f.c > 100 },
    { t: '절반씩 버려서 정확히 세 번에 끝내기', c: (S, f) => S.mode === 'half' && f.end && f.c === 3 },
    { t: '살아 있는 적이 6명인 N 찾기', c: (S, f) => S.mode === 'one' && f.at === 'oneend' && f.sum === 6 },
  ],
  quiz: [
    () => ({ q: 'O(N²)인 코드에서 N이 10배가 되면 실행 횟수는 약 몇 배일까요?', o: ['100배', '10배', '20배', '1,000배'], a: 0, why: '10 × 10 = 100입니다.' }),
    () => ({ q: '적 전체를 도는 반복문 안에서, 적 전체를 도는 함수를 부릅니다. 실행 횟수는?', o: ['N × N에 비례한다', 'N에 비례한다', 'N의 두 배이다', '늘 같다'], a: 0, why: '바깥에서 N번 돌고 그때마다 안에서 N번 돕니다.' }),
    () => ({ q: '빅오로 알 수 있는 것은?', o: ['자료가 늘 때 느려지는 정도', '한 번 실행하는 데 걸리는 밀리초', '쓰는 메모리의 바이트 수', '코드의 줄 수'], a: 0, why: '늘어나는 모양을 알려 줍니다. 실제 시간은 재어 봅니다.' }),
    () => ({ q: 'N이 커질 때 가장 천천히 늘어나는 것은?', o: ['log N', 'N', 'N log N', 'N²'], a: 0, why: 'N이 두 배가 되어도 log N은 1만 늘어납니다.' }),
    () => { const n = rnd(4, 20); return { q: `적 ${n}명을 둘씩 짝지으면 모두 몇 쌍일까요?`, n: n * (n - 1) / 2, tol: .01, why: `${n} × ${n - 1} ÷ 2 = ${n * (n - 1) / 2}입니다.` }; },
    () => { const n = rnd(2, 9), k = rnd(2, 5); return { q: `O(N²)인 코드가 적 100명에서 ${n}ms 걸렸습니다. 적이 ${k * 100}명이면 약 몇 ms일까요?`, n: n * k * k, tol: .5, why: `적이 ${k}배이므로 ${k} × ${k} = ${k * k}배, 곧 ${n * k * k}ms쯤입니다.` }; },
  ],
});
