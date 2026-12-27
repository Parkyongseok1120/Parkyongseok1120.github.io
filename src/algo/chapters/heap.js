// 힙. 배열을 나무처럼 보고, 부모가 늘 자식보다 작거나 같게 지킨다.
import { algo, slide, row } from '../algo.js';
import { rnd } from '../../lab/engine.js';

const CAP = 15, BASE = '+5+9+7+14+12+8';
const count = ops => { let n = 0; for (const o of ops.match(/\+\d+|-/g) ?? []) n = o === '-' ? Math.max(0, n - 1) : n + 1; return n; };
/** 나무에서 i 번 칸의 자리 */
const spot = i => { const d = Math.floor(Math.log2(i + 1)), k = i + 1 - 2 ** d; return [(k + .5) * 8 / 2 ** d, .6 + d * 1.25]; };
const mix = (i, j, g) => { const a = spot(i), b = spot(j); return [a[0] + (b[0] - a[0]) * g, a[1] + (b[1] - a[1]) * g]; };

export default algo({
  id: 'heap',
  short: '힙',
  title: '힙으로 가장 작은 값 꺼내기',
  lead: '모두 정렬하지 않고 가장 작은 값만 맨 앞에 둡니다. 값을 넣거나 꺼낼 때 한 줄기만 고치면 됩니다.',
  acts: [['3 넣기', S => add(S, 3), true], ['아무 값 넣기', S => add(S, rnd(1, 30)), true], ['꺼내기', S => { if (S.ops.length < 160) S.ops += '-'; }, true]],
  state: { ops: BASE },
  hint: '넣기와 꺼내기를 눌러 줄기가 바뀌는 것을 봅니다',
  size: [8.2, 6.6],
  run(S, at) {
    const A = [], out = []; let id = 0, c = 0; const snap = x => ({ A: [...A], out: [...out], c, ...x }), sw = (i, j) => { c++; [A[i], A[j]] = [A[j], A[i]]; };
    at('init', '빈 힙입니다.', snap());
    for (const o of S.ops.match(/\+\d+|-/g) ?? []) {
      if (o !== '-') {
        A.push({ id: id++, v: +o.slice(1) }); let i = A.length - 1; at('push', `${A[i].v}을 맨 뒤에 넣습니다.`, snap({ i }));
        while (i > 0 && A[i].v < A[(i - 1) >> 1].v) { const q = (i - 1) >> 1; sw(i, q); at('up', `부모인 ${A[i].v}보다 작아서 자리를 바꿉니다.`, snap({ i: q, j: i })); i = q; }
      } else if (A.length) {
        out.push(A[0].v); at('top', `맨 위의 ${A[0].v}을 꺼냅니다.`, snap({ i: 0, pop: true }));
        A[0] = A.at(-1); A.pop(); if (!A.length) { at('stop', '힙이 비었습니다.', snap()); continue; }
        at('last', `맨 뒤의 ${A[0].v}을 맨 위로 옮깁니다.`, snap({ i: 0 }));
        for (let i = 0; ;) {
          let s = i; for (const k of [i * 2 + 1, i * 2 + 2]) if (k < A.length && A[k].v < A[s].v) s = k;
          if (s === i) { at('stop', '자식이 더 작지 않습니다. 여기서 멈춥니다.', snap({ i })); break; }
          sw(i, s); at('down', `더 작은 자식인 ${A[i].v}과 자리를 바꿉니다.`, snap({ i: s, j: i })); i = s;
        }
      }
    }
  },
  draw(p, f, { next, t }) {
    for (let i = 1; i < f.A.length; i++) { const hot = (i === f.i && ((i - 1) >> 1) === f.j) || (i === f.j && ((i - 1) >> 1) === f.i); p.line([spot(i), spot((i - 1) >> 1)], { col: hot ? 'b' : 'muted', w: hot ? 4 : 1.5, a: hot ? 1 : .6 }); }
    const B = next?.A, w = 8.2 / CAP;
    for (let i = 0; i < CAP; i++) { p.box(i * w + .03, 5.35, w - .06, w - .06, { dash: i < f.A.length ? undefined : [3, 3] }); p.text(i * w + w / 2, 6.2, i, { col: 'muted', size: .2, weight: 400 }); }
    slide(f.A, B, t).forEach(([v, k, a]) => {
      const i = f.A.indexOf(v), to = B ? B.findIndex(y => y.id === v.id) : i, g = to < 0 || to === i ? 0 : (k - i) / (to - i), [x, y] = to < 0 ? spot(i) : mix(i, to, g);
      const on = i === f.i ? (f.pop ? 'r' : 'b') : i === f.j ? 'a' : ''; p.c.globalAlpha = a;
      p.ring(x, y, .4, { col: 'halo', w: 0, fill: 1 }); p.ring(x, y, .4, { col: on || 'grid2', w: on ? 3 : 1.5, fill: on ? .3 : .02 }); p.text(x, y, v.v, { size: .36 });
      p.cell(k * w, 5.32, v.v, { w, h: w, on, size: .26, gap: .03 }); p.c.globalAlpha = 1;
    });
    if (!f.A.length) p.text(4.1, 2, '비어 있음', { col: 'muted' });
  },
  calc: (S, f) => `<div class="big">${f.A.length ? `가장 작은 값 ${f.pop ? f.A[0].v : Math.min(...f.A.map(v => v.v))}` : '비어 있음'}</div>${row('들어 있는 값', `${f.A.length}개`)}${row('자리를 바꾼 횟수', f.c)}${row('꺼낸 순서', f.out.slice(-6).join(', ') || '없음')}${f.i !== undefined ? row(`${f.i}번 칸의 부모`, f.i ? `${(f.i - 1) >> 1}번 칸` : '없음') : ''}`,
  story: [
    { h: '배열이면서 나무', t: 'I번 칸의 부모는 `(I - 1) / 2`번 칸입니다. 배열 하나를 나무처럼 봅니다. 부모는 언제나 자식보다 작거나 같습니다.', to: { ops: BASE, go: 'end' } },
    { h: '넣기', t: '맨 뒤에 넣고, 부모보다 작으면 자리를 바꿉니다. 부모가 더 작거나 맨 위에 닿으면 멈춥니다.', to: { ops: BASE, go: 'end' }, then: { ops: BASE + '+3', go: 'end' }, ms: 3000 },
    { h: '꺼내기', t: '맨 위가 가장 작은 값입니다. 꺼낸 자리는 맨 뒤의 값으로 채웁니다.', to: { ops: BASE + '+3', go: 'end' }, then: { ops: BASE + '+3-', go: 'last' }, ms: 1800 },
    { h: '내려보내기', t: '올려 둔 값은 대개 커서 더 작은 자식과 자리를 바꾸며 내려갑니다. 더 작은 쪽을 고르지 않으면 부모가 자식보다 커집니다.', to: { ops: BASE + '+3-', go: 'last' }, then: { go: 'end' }, ms: 2800 },
    { h: '차례로 꺼내기', t: '계속 꺼내면 작은 값부터 나옵니다. 같은 층끼리는 순서가 없어서 배열만 보면 정렬되어 보이지 않습니다.', to: { ops: BASE + '+3-', go: 'end' }, then: { ops: BASE + '+3----', go: 'end' }, ms: 6000 },
  ],
  why: [
    ['고치는 횟수', '나무의 높이만큼만 바꿉니다. 값이 1,000개여도 높이는 10이라 많아야 아홉 번입니다.'],
    ['정렬된 배열과 비교하기', '정렬된 배열은 꺼내기는 쉽지만 넣을 때 뒤를 모두 밀어냅니다. 넣고 꺼내는 일이 섞여 있으면 힙이 알맞습니다.'],
    ['우선순위 큐', '급한 것부터 꺼내는 큐를 우선순위 큐라고 부르고, 대개 힙으로 만듭니다. C++의 priority_queue는 큰 값이 먼저 나와서 작은 값부터 꺼내려면 greater를 넣습니다.'],
  ],
  uses: [['예약된 일', '실행할 시각이 가장 빠른 것부터 꺼냅니다.'], ['길 찾기', '비용이 가장 작은 칸부터 꺼냅니다.'], ['소리 고르기', '들리지 않을 만큼 덜 중요한 소리부터 끕니다.']],
  mistakes: ['맨 위가 아닌 칸도 순서대로 놓여 있다고 생각합니다. 정해진 것은 부모와 자식 사이뿐입니다.', '넣어 둔 값을 밖에서 바꿉니다. 힙은 바뀐 것을 모르므로 순서가 깨집니다.', '비어 있는지 보지 않고 꺼냅니다.'],
  missions: [
    { t: '꺼내기를 네 번 넘게 해서 작은 순서로 나오는 것 확인하기', c: (S, f) => f.out.length >= 5 },
    { t: '넣은 값이 한 번에 두 칸 이상 올라가게 하기', c: (S, f, all) => { const i = all.indexOf(f); return f.at === 'up' && all[i - 1]?.at === 'up'; } },
    { t: '힙을 완전히 비우기', c: (S, f) => f.at === 'stop' && !f.A.length },
  ],
  quiz: [
    () => ({ q: '최소 힙에서 언제나 맞는 것은?', o: ['부모는 자식보다 작거나 같다', '왼쪽 자식이 오른쪽보다 작다', '배열이 작은 순서로 놓여 있다', '맨 뒤가 가장 크다'], a: 0, why: '부모와 자식 사이만 정해져 있고 형제끼리는 순서가 없습니다.' }),
    () => ({ q: '맨 위를 꺼낸 뒤 그 자리에 놓는 것은?', o: ['맨 뒤의 값', '왼쪽 자식', '두 번째로 작은 값', '새로 만든 0'], a: 0, why: '맨 뒤를 옮기면 배열의 가운데가 비지 않습니다. 그다음 내려보냅니다.' }),
    () => ({ q: '내려보낼 때 두 자식 가운데 바꿀 쪽은?', o: ['더 작은 쪽', '더 큰 쪽', '언제나 왼쪽', '언제나 오른쪽'], a: 0, why: '큰 쪽과 바꾸면 새 부모가 다른 자식보다 커집니다.' }),
    () => ({ q: '힙이 알맞은 일은?', o: ['가장 급한 일부터 꺼내기를 되풀이하기', '번호로 아이템 찾기', '넣은 순서대로 꺼내기', '가운데 값을 바로 읽기'], a: 0, why: '넣고 꺼내는 일이 섞여 있고, 늘 가장 작은(급한) 것만 필요할 때 씁니다.' }),
    () => { const i = rnd(3, 30); return { q: `힙 배열에서 ${i}번 칸의 부모는 몇 번 칸일까요?`, n: (i - 1) >> 1, tol: .01, why: `(${i} - 1) / 2를 정수로 나누면 ${(i - 1) >> 1}입니다.` }; },
    () => { const i = rnd(1, 20); return { q: `힙 배열에서 ${i}번 칸의 오른쪽 자식은 몇 번 칸일까요?`, n: i * 2 + 2, tol: .01, why: `${i} × 2 + 2 = ${i * 2 + 2}입니다. 왼쪽 자식은 ${i * 2 + 1}번입니다.` }; },
  ],
});
function add(S, v) { if (count(S.ops) < CAP && S.ops.length < 160) S.ops += '+' + v; }
