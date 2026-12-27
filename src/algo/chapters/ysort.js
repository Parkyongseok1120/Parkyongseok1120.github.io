// 예제. 2D 캐릭터의 그리는 순서. 지난 프레임의 순서에 삽입 정렬을 한다.
import { algo, row } from '../algo.js';
import { alpha, pal } from '../pad.js';
import { rnd } from '../../lab/engine.js';

const N = 6, NAME = 'ABCDEF', X0 = [1.6, 2.6, 3.5, 4.5, 5.4, 6.3], Y0 = [2.4, 3.4, 2.9, 4.4, 3.8, 5], KEY = ['a', 'b', 'r', 'bad', 'muted', 'ink'], ys = S => X0.map((_, i) => S['y' + i]);
const sorted = S => { const y = ys(S), a = [...S.order].map(Number); for (let i = 1; i < N; i++) { const v = a[i]; let j = i; while (j > 0 && y[a[j - 1]] > y[v]) { a[j] = a[j - 1]; j--; } a[j] = v; } return a.join(''); };
let drag = -1;

export default algo({
  id: 'ysort',
  short: '그리는 순서',
  title: '2D에서 그리는 순서 정하기',
  lead: '뒤에 있는 캐릭터를 먼저 그리고 앞에 있는 캐릭터를 나중에 그립니다. 한 프레임 사이에는 순서가 거의 바뀌지 않아서 삽입 정렬이 알맞습니다.',
  acts: [['거꾸로 놓기', S => { S.order = [...sorted(S)].reverse().join(''); }], ['다음 프레임', S => { S.order = sorted(S); for (let i = 0; i < N; i++) S['y' + i] = Math.min(5.6, Math.max(1.8, +(S['y' + i] + (rnd(0, 6) - 3) / 10).toFixed(2))); }]],
  state: { order: '012345', ...Object.fromEntries(X0.flatMap((x, i) => [['x' + i, x], ['y' + i, Y0[i]]])) },
  hint: '캐릭터를 위아래로 끌면 순서가 바뀝니다',
  size: [12, 6.6],
  run(S, at) {
    const y = ys(S), A = [...S.order].map(Number); let m = 0, c = 0; const snap = o => ({ A: [...A], m, c, ...o });
    at('init', '지난 프레임에 그린 순서에서 시작합니다.', snap({ ok: 1 }));
    for (let i = 1; i < N; i++) {
      const v = A[i]; let j = i; while (j > 0 && (c++, y[A[j - 1]] > y[v])) { A[j] = A[j - 1]; A[j - 1] = v; j--; m++; at('shift', `${NAME[v]}가 ${NAME[A[j + 1]]}보다 뒤에 있어서 먼저 그리게 바꿉니다.`, snap({ ok: i, v })); }
      at('put', j === i ? `${NAME[v]}는 바로 앞의 ${NAME[A[i - 1]]}보다 아래에 있습니다. 그대로 둡니다.` : `${NAME[v]}의 자리는 ${j}번째입니다.`, snap({ ok: i + 1, v }));
    }
    at('done', `${m}번 옮겼습니다. 이 순서대로 그립니다.`, snap({ ok: N, end: true }));
  },
  draw(p, f, { S }) {
    p.box(.2, .9, 7.5, 5.4, { line: pal.grid2 }); p.text(.4, 1.2, '뒤', { col: 'muted', size: .28, align: 'left' }); p.text(.4, 6, '앞', { col: 'muted', size: .28, align: 'left' });
    f.A.forEach(i => {
      const x = S['x' + i], y = S['y' + i], c = p.c, col = pal[KEY[i]], hot = i === f.v; c.fillStyle = alpha(pal.ink, .16); c.beginPath(); c.ellipse(p.X(x), p.Y(y), p.s * .55, p.s * .16, 0, 0, 7); c.fill();
      const bg = pal.halo; for (const [k, a] of [[bg, 1], [col, .55]]) { c.fillStyle = alpha(k, a); c.beginPath(); c.roundRect(p.X(x - .45), p.Y(y - 1.05), p.s * .9, p.s * 1.05, p.s * .2); c.fill(); c.beginPath(); c.arc(p.X(x), p.Y(y - 1.25), p.s * .36, 0, 7); c.fill(); }
      c.strokeStyle = hot ? pal.ink : col; c.lineWidth = hot ? 3 : 1.5; c.beginPath(); c.roundRect(p.X(x - .45), p.Y(y - 1.05), p.s * .9, p.s * 1.05, p.s * .2); c.stroke(); p.text(x, y - .5, NAME[i], { size: .42 });
    });
    p.text(10, .5, '그리는 순서', { col: 'muted', size: .3 });
    f.A.forEach((i, k) => { p.text(8.5, 1.35 + k * .9, k, { col: 'muted', size: .26, weight: 400 }); p.cell(8.8, .9 + k * .9, `${NAME[i]}  Y ${S['y' + i].toFixed(1)}`, { w: 2.6, h: .88, on: i === f.v ? 'b' : k < f.ok ? 'r' : '', size: .34 }); });
  },
  paint(S, x, y, first) {
    if (first) { const o = [...sorted(S)].map(Number).reverse(); drag = o.find(i => Math.abs(S['x' + i] - x) < .5 && y < S['y' + i] + .15 && y > S['y' + i] - 1.7) ?? -1; }
    if (drag < 0) return; S.order = sorted(S); S['x' + drag] = Math.min(7.2, Math.max(.75, x)); S['y' + drag] = Math.min(6.1, Math.max(2.2, +(y + .6).toFixed(2)));
  },
  calc: (S, f) => `<div class="big">옮긴 횟수 ${f.m}번</div>${row('비교 횟수', f.c)}${row('먼저 그리는 것', NAME[f.A[0]])}${row('맨 나중에 그리는 것', NAME[f.A.at(-1)])}<p>순서: ${f.A.map(i => NAME[i]).join(' ')}</p>`,
  story: [
    { h: '나중에 그린 것이 위에', t: '화면에서는 나중에 그린 그림이 앞의 그림을 덮습니다. 발이 위에 있는 캐릭터가 더 멀리 있으므로 먼저 그려야 합니다.', to: { order: '531420', go: 0 } },
    { h: '발의 위치로 정렬하기', t: '발의 Y가 작은 것부터 놓이게 정렬합니다. 방법은 앞 장의 삽입 정렬 그대로이고, 비교하는 값만 Y로 바꾸었습니다.', to: { order: '531420', go: 0 }, then: { go: 'end' }, ms: 5200 },
    { h: '지난 순서에서 시작하기', t: '한 프레임에 조금만 움직이므로 지난 순서는 거의 맞습니다. 바뀐 한두 자리만 옮기고 끝납니다.', to: { order: '012345', ...Object.fromEntries(Y0.map((v, i) => ['y' + i, v])), go: 0 }, then: { go: 'end' }, ms: 2800 },
  ],
  why: [
    ['발을 기준으로 하는 이유', '키가 다르면 그림의 가운데는 앞뒤와 맞지 않습니다. 땅에 닿는 곳이 실제 위치입니다.'],
    ['Y가 같을 때', '같은 값의 순서를 지키는 정렬이 아니면 프레임마다 앞뒤가 바뀌어 깜빡입니다. 삽입 정렬은 같은 값을 밀지 않습니다.'],
  ],
  uses: [['위에서 보는 RPG', '캐릭터와 나무가 서로 가리는 순서를 정합니다.'], ['반투명 이펙트', '먼 것부터 그려야 색이 바르게 겹칩니다.'], ['체력 막대', '가까운 적의 막대가 위에 오게 합니다.']],
  mistakes: ['그림의 가운데 좌표로 정렬합니다.', '매 프레임 순서를 처음부터 다시 만듭니다. 지난 순서를 남겨 두면 할 일이 거의 없습니다.', 'Y가 같은 캐릭터가 깜빡이는데 원인을 그림에서 찾습니다.'],
  missions: [
    { t: '한 번도 옮기지 않고 끝나게 하기', c: (S, f) => f.end && !f.m },
    { t: '열다섯 번 옮기게 만들기', c: (S, f) => f.end && f.m === 15 },
    { t: 'A를 맨 나중에 그리게 하기', c: (S, f) => f.end && f.A.at(-1) === 0 },
  ],
  quiz: [
    () => ({ q: '화면에서 위에 보이는 그림은?', o: ['나중에 그린 그림', '먼저 그린 그림', '더 큰 그림', '더 밝은 그림'], a: 0, why: '나중에 그린 것이 앞의 것을 덮습니다.' }),
    () => ({ q: '프레임마다 순서를 정할 때 삽입 정렬이 알맞은 이유는?', o: ['지난 순서가 거의 맞아서', '값이 아주 많아서', '메모리를 많이 써서', '순서가 매번 완전히 바뀌어서'], a: 0, why: '거의 정렬된 자료에서는 옮길 것이 적습니다.' }),
    () => ({ q: '캐릭터의 앞뒤를 정할 때 쓸 좌표는?', o: ['발의 위치', '머리의 위치', '그림의 가운데', '무기의 위치'], a: 0, why: '땅에 닿는 곳이 캐릭터가 서 있는 자리입니다.' }),
    () => { const n = rnd(4, 9); return { q: `캐릭터 ${n}명의 순서가 완전히 거꾸로입니다. 삽입 정렬은 몇 번 옮길까요?`, n: n * (n - 1) / 2, tol: .01, why: `모든 짝의 수인 ${n} × ${n - 1} / 2 = ${n * (n - 1) / 2}번입니다.` }; },
    () => { const n = rnd(10, 60); return { q: `캐릭터 ${n}명의 순서가 지난 프레임과 같습니다. 비교는 몇 번일까요?`, n: n - 1, tol: .01, why: `두 번째부터 바로 앞과 한 번씩 비교합니다.` }; },
  ],
});
