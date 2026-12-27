// 퀵 정렬. 기준보다 작은 값을 앞으로 모으고, 나뉜 양쪽에서 되풀이한다.
import { algo, dice, slide, row } from '../algo.js';
import { rnd } from '../../lab/engine.js';

const SEED = 4;
function data(S) {
  const v = Array.from({ length: S.n }, (_, i) => i + 1), r = dice(S.seed);
  if (S.kind === 'mix') for (let i = v.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [v[i], v[j]] = [v[j], v[i]]; }
  return v.map((x, i) => ({ id: i, v: x }));
}

export default algo({
  id: 'quick',
  short: '퀵 정렬',
  title: '퀵 정렬로 나누어 정렬하기',
  lead: '값 하나를 기준으로 골라 작은 값과 큰 값으로 나눕니다. 나뉜 양쪽에서 같은 일을 되풀이하면 모두 정렬됩니다.',
  choices: [['pivot', '기준으로 고를 칸', [['mid', '가운데'], ['last', '마지막']]], ['kind', '처음 순서', [['mix', '섞임'], ['up', '이미 정렬됨']]]],
  params: [['n', '값의 수', 4, 16, 1]],
  acts: [['다시 섞기', S => { S.seed = S.seed % 97 + 1; S.kind = 'mix'; }]],
  state: { pivot: 'mid', kind: 'mix', n: 10, seed: SEED },
  size: S => [Math.max(8, S.n) + .4, 7.4],
  pace: 420,
  run(S, at) {
    const A = data(S), done = []; let c = 0, m = 0, deep = 0;
    const snap = x => ({ A: [...A], done: [...done], c, m, deep, ...x }), sw = (i, j) => { if (i !== j) m++; [A[i], A[j]] = [A[j], A[i]]; };
    (function sort(first, last, d) {
      if (first > last) return; deep = Math.max(deep, d);
      if (first === last) { done.push(A[first].id); return at('end', `한 개뿐이라 이미 제자리입니다.`, snap({ first, last })); }
      at('start', `${first}번 칸부터 ${last}번 칸까지 정렬합니다.`, snap({ first, last }));
      sw(S.pivot === 'mid' ? (first + last) >> 1 : last, last); const pv = A[last]; let s = first;
      at('pivot', `${pv.v}을 기준으로 골라 맨 뒤에 둡니다.`, snap({ first, last, pv: pv.id, s }));
      for (let i = first; i < last; i++) {
        c++; const less = A[i].v < pv.v; at('compare', `${A[i].v}은 기준 ${pv.v}보다 ${less ? '작습니다.' : '작지 않습니다. 그대로 둡니다.'}`, snap({ first, last, pv: pv.id, s, i }));
        if (less) { const v = A[i].v, same = s === i; sw(s++, i); at('swap', same ? `${v}은 이미 앞에 있습니다.` : `${v}을 ${s - 1}번 칸으로 보냅니다.`, snap({ first, last, pv: pv.id, s, i })); }
      }
      sw(s, last); done.push(pv.id); at('place', `기준 ${pv.v}의 자리가 ${s}번 칸으로 정해졌습니다.`, snap({ first, last, s }));
      sort(first, s - 1, d + 1); sort(s + 1, last, d + 1);
    })(0, S.n - 1, 1);
    at('end', `정렬이 끝났습니다. ${c}번 비교했습니다.`, snap({ end: true }));
  },
  draw(p, f, { S, next, t }) {
    const W = Math.max(8, S.n) + .4, x0 = (W - S.n) / 2, base = 6.3, h = v => .6 + v / S.n * 5;
    if (!f.end) { p.box(x0 + f.first, .1, f.last - f.first + 1, base - .1, { fill: undefined, line: p.col('grid2'), dash: [5, 5] }); }
    slide(f.A, next?.A, t).sort((a, b) => (a[0].id === f.pv) - (b[0].id === f.pv)).forEach(([v, k]) => {
      const i = f.A.indexOf(v), inside = f.end || (i >= f.first && i <= f.last), on = f.done.includes(v.id) ? 'r' : v.id === f.pv ? 'b' : i === f.i ? 'a' : '';
      p.c.globalAlpha = inside || on === 'r' ? 1 : .4; p.box(x0 + k + .08, base - h(v.v), .84, h(v.v), { on }); p.text(x0 + k + .5, base - h(v.v) + .32, v.v, { size: .4, max: .8 }); p.c.globalAlpha = 1;
    });
    for (let i = 0; i < S.n; i++) p.text(x0 + i + .5, base + .25, i, { col: 'muted', size: .22, weight: 400 });
    if (f.s !== undefined && f.at !== 'place') { p.line([[x0 + f.s, .3], [x0 + f.s, base + .1]], { col: 'b', w: 2.5, dash: [6, 4] }); p.text(x0 + f.s, base + .75, 'Small', { col: 'b', size: .34, halo: true }); }
  },
  calc: (S, f, all) => `<div class="big">비교 ${f.c}번</div>${row('자리를 바꾼 횟수', f.m)}${row('나눈 깊이', f.deep)}${row('자리가 정해진 값', `${f.done.length} / ${S.n}`)}<p>끝까지 하면 ${all.at(-1).c}번 비교합니다. 모든 짝을 비교하면 ${S.n * (S.n - 1) / 2}번입니다.</p>`,
  predict: { q: '이미 정렬된 배열입니다. 마지막 값을 기준으로 고르면 비교 횟수는?', o: ['더 늘어난다', '더 줄어든다'], a: 0, why: '기준이 늘 가장 큰 값이라 한쪽으로만 나뉩니다. 한 번에 한 개씩만 정해져서 모든 짝을 비교합니다.', to: { pivot: 'last', kind: 'up', n: 10, seed: SEED, go: 0 } },
  story: [
    { h: '기준 고르기', t: '값 하나를 기준으로 고르고 맨 뒤로 보내 둡니다. 여기서는 가운데 칸을 고릅니다.', to: { pivot: 'mid', kind: 'mix', n: 10, seed: SEED, go: 0 }, then: { go: 'pivot' }, ms: 1000 },
    { h: '둘로 나누기', t: '앞에서부터 보면서 기준보다 작은 값을 `Small` 칸으로 보냅니다. `Small`의 왼쪽에는 작은 값만 모입니다.', to: { pivot: 'mid', kind: 'mix', n: 10, seed: SEED, go: 'pivot' }, then: { go: 'place' }, ms: 6500 },
    { h: '기준의 자리', t: '기준을 `Small` 칸에 놓습니다. 왼쪽은 모두 작고 오른쪽은 모두 크므로 이 값은 다시 움직이지 않습니다.', to: { pivot: 'mid', kind: 'mix', n: 10, seed: SEED, go: 'place' } },
    { h: '양쪽에서 되풀이하기', t: '왼쪽과 오른쪽에서 같은 일을 합니다. 한 개만 남으면 끝입니다.', to: { pivot: 'mid', kind: 'mix', n: 10, seed: SEED, go: 'place' }, then: { go: 'end' }, ms: 8000 },
    { h: '나쁜 기준', t: '이미 정렬된 배열에서 마지막 값을 고르면 한쪽이 늘 비어 있습니다. 10개를 45번 비교합니다. 가운데를 고르면 훨씬 적습니다.', to: { pivot: 'last', kind: 'up', n: 10, seed: SEED, go: 0 }, then: { go: 'end' }, ms: 6500 },
  ],
  why: [
    ['얼마나 빠른가', '기준이 가운데쯤이면 나눌 때마다 길이가 절반이 됩니다. 깊이는 log N, 깊이마다 N번쯤 비교해서 O(N log N)입니다.'],
    ['가장 나쁠 때', '한쪽으로만 나뉘면 O(N²)이고 함수도 N번 겹쳐 부릅니다. 실제 라이브러리는 깊어지면 힙 정렬로 바꾸어 막습니다.'],
    ['같은 값의 순서', '퀵 정렬은 같은 값끼리의 처음 순서를 지켜 주지 않습니다. 지켜야 하면 안정 정렬을 씁니다. 언리얼에서는 StableSort입니다.'],
  ],
  uses: [['순위표', '점수가 높은 순서로 놓습니다.'], ['가까운 적부터', '거리를 구해 두고 짧은 순서로 놓습니다.'], ['투명한 물체', '먼 것부터 그리려고 깊이로 정렬합니다.']],
  mistakes: ['비교 함수에 `<=`를 씁니다. 같은 값일 때 참을 돌려주면 정렬이 망가집니다. `<`를 씁니다.', '가장 큰 값 하나만 필요한데 전체를 정렬합니다. 한 번 훑으면 됩니다.', '비교할 때마다 거리를 다시 구합니다. 먼저 구해서 적어 두고 비교합니다.'],
  missions: [
    { t: '10개를 21번 이하로 비교해서 정렬하기', c: (S, f) => S.n === 10 && f.end && f.c <= 21 },
    { t: '16개를 120번 비교하게 만들기', c: (S, f) => S.n === 16 && f.end && f.c === 120 },
    { t: '나눈 깊이를 4 이하로 끝내기', c: (S, f) => S.n >= 8 && f.end && f.deep <= 4 },
  ],
  quiz: [
    () => ({ q: '한 번 나눈 뒤에 자리가 완전히 정해지는 것은?', o: ['기준 값', '가장 작은 값', '첫 번째 칸의 값', '모든 값'], a: 0, why: '왼쪽은 모두 작고 오른쪽은 모두 크거나 같아서 기준은 다시 움직이지 않습니다.' }),
    () => ({ q: '마지막 값을 기준으로 할 때 가장 느린 자료는?', o: ['이미 정렬된 자료', '고르게 섞인 자료', '값이 두 개뿐인 자료', '값이 한 개인 자료'], a: 0, why: '늘 가장 큰 값이 기준이 되어 한쪽으로만 나뉩니다.' }),
    () => ({ q: '정렬에 넘기는 비교 함수로 맞는 것은?', o: ['A가 앞이면 참, 같으면 거짓', 'A가 앞이거나 같으면 참', '언제나 참', '같을 때만 참'], a: 0, why: '같은 값에 참을 돌려주면 A가 B의 앞이면서 B도 A의 앞이 됩니다.' }),
    () => ({ q: '점수가 같으면 원래 순서를 지켜야 합니다. 알맞은 것은?', o: ['안정 정렬을 쓴다', '퀵 정렬을 두 번 한다', '비교 함수에서 같으면 참을 돌려준다', '정렬한 뒤 뒤집는다'], a: 0, why: '안정 정렬은 같은 값끼리의 순서를 바꾸지 않습니다.' }),
    () => { const n = rnd(5, 14); return { q: `이미 정렬된 ${n}개를 마지막 값을 기준으로 정렬하면 모두 몇 번 비교할까요?`, n: n * (n - 1) / 2, tol: .01, why: `${n - 1}번, ${n - 2}번, … 1번을 더해서 ${n * (n - 1) / 2}번입니다.` }; },
    () => { const n = rnd(6, 20); return { q: `값이 ${n}개입니다. 처음 한 번 나눌 때 기준과 몇 번 비교할까요?`, n: n - 1, tol: .01, why: `기준을 뺀 ${n - 1}개를 한 번씩 비교합니다.` }; },
  ],
});
