// 배열에서 지우기. 뒤를 당기는 방법과 마지막 칸으로 덮는 방법을 비교한다.
import { algo, slide, row } from '../algo.js';
import { rnd } from '../../lab/engine.js';

const NAME = 'ABCDEFGHIJKL';
const list = n => Array.from({ length: n }, (_, i) => ({ id: i }));

export default algo({
  id: 'array',
  short: '배열에서 지우기',
  title: '배열에서 지우는 두 방법',
  lead: '배열은 칸이 이어져 있어서 가운데를 지우면 빈 칸을 메워야 합니다. 순서를 지킬지에 따라 옮기는 횟수가 달라집니다.',
  modes: [['keep', '순서 지키기'], ['swap', '마지막과 바꾸기']],
  params: [['at', '지울 칸', 0, 11, 1], ['n', '배열의 길이', 2, 12, 1]],
  state: { at: 2, n: 10 },
  hint: '칸을 누르면 그 칸을 지웁니다',
  size: [6.4, 5.4],
  run(S, at) {
    const i0 = Math.min(S.at, S.n - 1), A = list(S.n); let c = 0; const last = S.n - 1, snap = x => ({ A: [...A], c, i0, ...x });
    if (S.mode === 'keep') {
      at('keep0', `${i0}번 칸의 ${NAME[i0]}를 지웁니다.`, snap());
      for (let i = i0; i < last; i++) { const v = A[i + 1]; A[i] = v; A[i + 1] = null; c++; at('move', `${i + 1}번 칸의 ${NAME[v.id]}를 ${i}번 칸으로 옮깁니다.`, snap({ to: i })); }
      A.length = last; at('pop', `마지막 칸을 없앱니다. ${c}번 옮겼고 순서는 그대로입니다.`, snap({ end: true }));
    } else {
      at('swap0', `${i0}번 칸의 ${NAME[i0]}를 지웁니다.`, snap());
      if (i0 !== last) { A[i0] = A[last]; A[last] = null; c++; at('swap', `마지막 칸의 ${NAME[last]}를 ${i0}번 칸으로 옮깁니다.`, snap({ to: i0 })); }
      A.length = last; at('cut', `마지막 칸을 없앱니다. ${c}번 옮겼습니다.${c ? ` ${NAME[last]}의 자리가 바뀌었습니다.` : ''}`, snap({ end: true }));
    }
  },
  draw(p, f, { S, next, t }) {
    const at = k => { const a = Math.floor(k), g = k - a, P = i => [.2 + i % 6, i < 6 ? 1 : 3.2], [x0, y0] = P(a), [x1, y1] = P(Math.min(11, a + 1)); return [x0 + (x1 - x0) * g, y0 + (y1 - y0) * g]; };
    const near = (i, j, g) => { const a = at(i), b = at(j); return [a[0] + (b[0] - a[0]) * g, a[1] + (b[1] - a[1]) * g]; };
    for (let i = 0; i < f.A.length; i++) { const [x, y] = at(i); p.box(x + .04, y + .04, .92, .92, { dash: [4, 4] }); p.text(x + .5, y - .2, i, { col: 'muted', size: .24, weight: 400 }); }
    const B = next?.A, all = slide(f.A, B, t);
    all.forEach(([v, k, a]) => {
      const from = f.A.indexOf(v), to = B ? B.indexOf(v) : from, moved = to >= 0 && to !== from, [x, y] = moved ? near(from, to, (k - from) / (to - from)) : at(from);
      p.c.globalAlpha = a; const on = v.id === f.i0 ? 'bad' : from === f.to || moved ? 'b' : f.end ? 'r' : '';
      p.cell(x, y, NAME[v.id], { on, gap: .1, size: .46 }); p.c.globalAlpha = 1;
    });
    p.text(3.2, 4.9, `옮긴 횟수 ${f.c}번`, { size: .36, col: 'muted' });
  },
  paint(S, x, y, first) { const i = Math.floor(x - .2) + (y > 2.6 ? 6 : 0); if (first && x > .2 && x < 6.2 && i >= 0 && i < S.n) S.at = i; },
  calc: (S, f) => { const i = Math.min(S.at, S.n - 1); return `<div class="big">옮긴 횟수 ${f.c}번</div>${row('순서 지키기', `${S.n - 1 - i}번`)}${row('마지막과 바꾸기', `${+(i !== S.n - 1)}번`)}<p>${f.A.filter(Boolean).map(v => NAME[v.id]).join(' ')}</p>`; },
  predict: { q: '칸이 10개인 배열의 맨 앞을 순서를 지키며 지웁니다. 몇 칸을 옮길까요?', o: ['9칸', '1칸'], a: 0, why: '뒤의 아홉 칸을 모두 한 칸씩 당깁니다.', to: { mode: 'keep', at: 0, n: 10, go: 0 } },
  story: [
    { h: '뒤를 당기기', t: '지운 칸의 뒤를 한 칸씩 당깁니다. 순서가 그대로 남습니다.', to: { mode: 'keep', at: 2, n: 10, go: 0 }, then: { go: 'end' }, ms: 4200 },
    { h: '앞을 지울 때', t: '맨 앞을 지우면 나머지를 모두 옮깁니다. 칸이 만 개이면 9,999번입니다.', to: { mode: 'keep', at: 0, n: 10, go: 0 }, then: { go: 'end' }, ms: 4600 },
    { h: '마지막으로 덮기', t: '순서가 필요 없으면 마지막 칸을 지운 자리로 옮깁니다. 배열이 아무리 길어도 한 번만 옮깁니다.', to: { mode: 'swap', at: 2, n: 10, go: 0 }, then: { go: 'end' }, ms: 2200 },
    { h: '바뀐 순서', t: '마지막에 있던 원소가 가운데로 왔습니다. 적이나 총알처럼 순서가 필요 없는 목록에 씁니다.', to: { mode: 'swap', at: 2, n: 10, go: 'end' } },
  ],
  why: [
    ['배열을 많이 쓰는 이유', '칸이 메모리에 이어져 있어서 번호만 알면 바로 읽고, CPU가 다음 칸을 미리 읽어 둡니다. 처음부터 끝까지 도는 일은 거의 언제나 배열이 빠릅니다.'],
    ['돌면서 지우기', '앞에서부터 돌며 지우면 당겨진 원소를 건너뜁니다. 뒤에서부터 돌면 아직 보지 않은 칸의 번호가 바뀌지 않습니다.'],
    ['가득 찼을 때', '자리가 모자라면 더 큰 자리를 새로 잡고 모두 옮깁니다. 개수를 미리 알면 Reserve로 한 번에 잡습니다.'],
  ],
  uses: [['총알 목록', '맞은 총알을 마지막과 바꾸어 지웁니다.'], ['버프 목록', '끝난 효과를 뒤에서부터 돌며 지웁니다.'], ['인벤토리', '보이는 순서를 지키려면 당기는 방법을 씁니다.']],
  mistakes: ['앞에서부터 돌면서 지운 다음 번호를 그대로 늘립니다. 바로 뒤의 원소를 보지 않고 지나갑니다.', '원소의 번호나 주소를 다른 곳에 적어 둡니다. 지우거나 늘리면 가리키는 것이 바뀝니다.', '순서가 필요한 목록에 RemoveAtSwap을 씁니다.'],
  missions: [
    { t: '순서를 지키면서 한 번도 옮기지 않고 지우기', c: (S, f) => S.mode === 'keep' && f.end && f.c === 0 },
    { t: '열한 번 옮기게 만들기', c: (S, f) => f.end && f.c === 11 },
    { t: '마지막과 바꾸어 L을 맨 앞에 놓기', c: (S, f) => S.mode === 'swap' && f.end && f.A[0].id === 11 },
  ],
  quiz: [
    () => ({ q: '배열을 돌면서 여러 개를 지울 때 알맞은 방법은?', o: ['뒤에서부터 돈다', '앞에서부터 돌고 번호를 늘린다', '지울 때마다 처음부터 다시 돈다', '가운데에서부터 돈다'], a: 0, why: '뒤에서부터 돌면 지운 칸의 앞쪽 번호가 바뀌지 않습니다.' }),
    () => ({ q: 'RemoveAtSwap을 쓰면 안 되는 목록은?', o: ['순위 순서로 놓인 목록', '살아 있는 총알 목록', '이번 프레임에 겹친 적 목록', '재생 중인 이펙트 목록'], a: 0, why: '마지막 원소가 가운데로 오면서 순위가 섞입니다.' }),
    () => ({ q: 'A B C D E에서 B를 마지막과 바꾸어 지우면?', o: ['A E C D', 'A C D E', 'E A C D', 'A D C E'], a: 0, why: '마지막의 E가 B의 자리로 옵니다.' }),
    () => ({ q: '배열에서 번호를 알 때 값을 읽는 비용은?', o: ['길이와 상관없이 같다', '길이에 비례한다', '번호가 클수록 느리다', '정렬되어 있어야 빠르다'], a: 0, why: '시작 주소에 번호 × 칸의 크기를 더하면 바로 그 칸입니다.' }),
    () => { const n = rnd(20, 200), i = rnd(0, n - 2); return { q: `칸이 ${n}개인 배열에서 ${i}번 칸을 순서를 지키며 지웁니다. 몇 칸을 옮길까요?`, n: n - 1 - i, tol: .01, why: `뒤에 있는 칸은 ${n} - 1 - ${i} = ${n - 1 - i}개입니다.` }; },
    () => { const b = pick4(), i = rnd(3, 30); return { q: `한 칸이 ${b}바이트입니다. ${i}번 칸은 배열의 시작에서 몇 바이트 떨어져 있을까요?`, n: b * i, tol: .01, why: `${b} × ${i} = ${b * i}입니다.` }; },
  ],
});
function pick4() { return [4, 8, 12, 16][rnd(0, 3)]; }
