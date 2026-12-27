// 축에 나란한 상자의 충돌. 네 방향을 하나씩 보고, 하나라도 떨어져 있으면 바로 끝낸다.
import { algo, row } from '../algo.js';
import { rnd, fmt } from '../../lab/engine.js';

const W = 12, H = 8.4, B = { x: 5, y: 3, w: 3.5, h: 2.5 };
const boxes = S => ({ A: { x0: S.ax, x1: S.ax + S.aw, y0: S.ay, y1: S.ay + S.ah }, B: { x0: B.x, x1: B.x + B.w, y0: B.y, y1: B.y + B.h } });
const over = ({ A, B }) => A.x1 > B.x0 && B.x1 > A.x0 && A.y1 > B.y0 && B.y1 > A.y0;

export default algo({
  id: 'aabb',
  short: '상자 충돌',
  title: '상자끼리 겹쳤는지 보기',
  lead: '돌아가지 않은 두 상자는 가로와 세로를 따로 봅니다. 한 방향이라도 떨어져 있으면 겹치지 않습니다.',
  params: [['ax', 'A의 왼쪽', 0, 9, .5], ['ay', 'A의 아래', 0, 6, .5], ['aw', 'A의 너비', 1, 4, .5], ['ah', 'A의 높이', 1, 4, .5]],
  state: { ax: 3, ay: 4.5, aw: 3, ah: 2.5 },
  hint: '파란 상자 A를 끌어 옮깁니다',
  size: [W + 1, H + 1],
  run(S, at) {
    const o = boxes(S), { A, B } = o, n = v => fmt(v, 1), snap = x => ({ A, ...x });
    const see = [['left', 'A의 오른쪽', A.x1, 'B의 왼쪽', B.x0, 'A가 왼쪽으로'], ['right', 'B의 오른쪽', B.x1, 'A의 왼쪽', A.x0, 'A가 오른쪽으로'], ['below', 'A의 위', A.y1, 'B의 아래', B.y0, 'A가 아래로'], ['above', 'B의 위', B.y1, 'A의 아래', A.y0, 'A가 위로']];
    for (const [tag, s, a, t, b, way] of see) { const gap = a <= b; at(tag, `${s} ${n(a)}, ${t} ${n(b)}. ${gap ? `${way} 떨어져 있습니다. 여기서 끝납니다.` : '이 방향으로는 떨어져 있지 않습니다.'}`, snap({ tag, gap, end: gap })); if (gap) return; }
    at('hit', '네 방향 모두 떨어져 있지 않습니다. 겹쳤습니다.', snap({ hit: true }));
    const l = B.x0 - A.x1, r = B.x1 - A.x0, d = B.y0 - A.y1, u = B.y1 - A.y0, x = -l < r ? l : r, y = -d < u ? d : u;
    at('x', `가로로 빠져나가는 짧은 쪽은 ${n(x)}입니다.`, snap({ hit: true, px: x })); at('y', `세로로 빠져나가는 짧은 쪽은 ${n(y)}입니다.`, snap({ hit: true, px: x, py: y }));
    const m = Math.abs(x) < Math.abs(y) ? [x, 0] : [0, y];
    at(m[0] ? 'pushx' : 'pushy', `더 짧은 ${m[0] ? '가로' : '세로'}로 ${n(m[0] || m[1])}만큼 밀어냅니다.`, { A: { x0: A.x0 + m[0], x1: A.x1 + m[0], y0: A.y0 + m[1], y1: A.y1 + m[1] }, m, px: x, py: y, hit: true, end: true });
  },
  draw(p, f, { S }) {
    const o = boxes(S), X = x => .8 + x, Y = y => .2 + H - y, rect = (b, on, x = {}) => p.box(X(b.x0), Y(b.y1), b.x1 - b.x0, b.y1 - b.y0, { on, ...x });
    for (let i = 0; i <= W; i++) p.line([[X(i), Y(0)], [X(i), Y(H)]], { col: 'grid', w: 1 }); for (let i = 0; i <= H; i++) p.line([[X(0), Y(i)], [X(W), Y(i)]], { col: 'grid', w: 1 });
    rect(o.B, 'b'); p.text(X(o.B.x1) - .35, Y(o.B.y1) + .4, 'B', { size: .5 }); if (f.m) rect(o.A, '', { fill: 'transparent', line: p.col('muted'), dash: [5, 5] });
    rect(f.A, f.end && f.gap ? 'a' : f.hit && !f.m ? 'bad' : f.m ? 'r' : 'a'); p.text(X(f.A.x0) + .35, Y(f.A.y0) - .4, 'A', { size: .5 });
    const lane = (b, on, k, col) => { p.line([[X(b.x0), Y(0) + .18 + k * .2], [X(b.x1), Y(0) + .18 + k * .2]], { col, w: on === 'x' ? 6 : 3, a: on === 'y' ? .35 : 1 }); p.line([[X(0) - .18 - k * .2, Y(b.y0)], [X(0) - .18 - k * .2, Y(b.y1)]], { col, w: on === 'y' ? 6 : 3, a: on === 'x' ? .35 : 1 }); };
    const ax = ['left', 'right', 'x'].includes(f.at) ? 'x' : ['below', 'above', 'y'].includes(f.at) ? 'y' : ''; lane(f.A, ax, 0, 'a'); lane(o.B, ax, 1, 'b');
    const cut = { left: ['x', f.A.x1, o.B.x0], right: ['x', o.B.x1, f.A.x0], below: ['y', f.A.y1, o.B.y0], above: ['y', o.B.y1, f.A.y0] }[f.tag];
    if (cut) for (const [v, col] of [[cut[1], f.tag === 'left' || f.tag === 'below' ? 'a' : 'b'], [cut[2], f.tag === 'left' || f.tag === 'below' ? 'b' : 'a']]) p.line(cut[0] === 'x' ? [[X(v), Y(0)], [X(v), Y(H)]] : [[X(0), Y(v)], [X(W), Y(v)]], { col, w: 2.5, dash: [6, 5] });
    const mid = b => [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2], [cx, cy] = mid(o.A);
    if (f.at === 'x' || f.at === 'y') p.arrow([X(cx), Y(cy)], [X(cx + f.px), Y(cy)], { col: 'ink', w: 4 }); if (f.at === 'y') p.arrow([X(cx), Y(cy)], [X(cx), Y(cy + f.py)], { col: 'ink', w: 4 });
  },
  paint(S, x, y) { const snap = v => Math.round(v * 2) / 2, c = (v, m) => Math.min(m, Math.max(0, v)); S.ax = c(snap(x - .8 - S.aw / 2), 9); S.ay = c(snap(H + .2 - y - S.ah / 2), 6); },
  calc: (S, f) => { const { A, B } = boxes(S), n = v => fmt(v, 1); return `<div class="big">${f.m ? '밀어냈습니다' : f.hit ? '겹쳤습니다' : f.gap ? '겹치지 않습니다' : '확인하는 중'}</div>${row('A의 가로', `${n(A.x0)} ~ ${n(A.x1)}`)}${row('B의 가로', `${n(B.x0)} ~ ${n(B.x1)}`)}${row('A의 세로', `${n(A.y0)} ~ ${n(A.y1)}`)}${row('B의 세로', `${n(B.y0)} ~ ${n(B.y1)}`)}${f.m ? row('이동', `(${n(f.m[0])}, ${n(f.m[1])})`) : ''}`; },
  story: [
    { h: '가로와 세로 따로 보기', t: '아래와 왼쪽의 막대는 상자를 바닥과 벽에 비춘 길이입니다. 두 막대가 가로에서도 세로에서도 겹쳐야 상자가 겹칩니다.', to: { ax: 3, ay: 4.5, aw: 3, ah: 2.5, go: 0 } },
    { h: '떨어진 방향 찾기', t: 'A의 오른쪽 끝이 B의 왼쪽 끝보다 왼쪽이면 떨어져 있습니다. 하나라도 떨어져 있으면 나머지는 보지 않습니다.', to: { ax: 1, ay: 4.5, aw: 3, ah: 2.5, go: 0 } },
    { h: '네 방향 모두 보기', t: '왼쪽, 오른쪽, 아래, 위로 떨어져 있지 않으면 겹친 것입니다. 비교 네 번이면 끝납니다.', to: { ax: 3, ay: 4.5, aw: 3, ah: 2.5, go: 0 }, then: { go: 'hit' }, ms: 3200 },
    { h: '짧은 쪽으로 밀어내기', t: '가로와 세로에서 빠져나가는 거리를 구해 더 짧은 쪽으로 옮깁니다. 바닥에 조금 파묻힌 캐릭터가 옆이 아니라 위로 올라오는 이유입니다.', to: { ax: 3, ay: 4.5, aw: 3, ah: 2.5, go: 'hit' }, then: { go: 'end' }, ms: 2600 },
  ],
  why: [
    ['AABB라는 이름', 'Axis-Aligned Bounding Box의 줄임말입니다. 물체를 감싸는, 축에 나란한 상자입니다.'],
    ['상자부터 보는 이유', '복잡한 메시끼리 비교하는 일은 비쌉니다. 상자가 겹치지 않으면 안의 물체도 겹치지 않으므로 대부분을 비교 네 번으로 걸러 냅니다.'],
    ['돌아간 상자', '상자가 돌아가면 가로와 세로만 보아서는 알 수 없습니다. 상자의 면 방향마다 같은 방법으로 떨어져 있는지 봅니다. 분리축 검사라고 부릅니다.'],
  ],
  uses: [['2D 게임의 충돌', '캐릭터와 타일을 상자로 봅니다.'], ['먼저 거르기', '물리 엔진이 자세히 볼 짝을 상자로 추립니다.'], ['화면 밖의 물체', '감싸는 상자가 보이는 범위 밖이면 그리지 않습니다.']],
  mistakes: ['`<=`와 `<`를 섞어 씁니다. 딱 닿은 상자를 어떤 곳에서는 겹쳤다고, 다른 곳에서는 아니라고 봅니다.', '빠르게 움직이는 물체를 지금 위치로만 봅니다. 한 프레임에 벽을 지나칠 수 있어서 지나온 길을 함께 봅니다.', '늘 가로로 먼저 밀어냅니다. 바닥에 서 있던 캐릭터가 옆으로 튕깁니다.'],
  missions: [
    { t: '맨 마지막 비교에서야 떨어져 있다는 것이 밝혀지게 놓기', c: (S, f) => f.at === 'above' && f.gap },
    { t: 'A가 왼쪽으로 밀려나게 놓기', c: (S, f) => !!f.m && f.m[0] < 0 },
    { t: '겹치지 않고 딱 닿게 놓기', c: S => { const o = boxes(S), { A, B } = o; return !over(o) && ((A.x1 === B.x0 || B.x1 === A.x0) && A.y1 > B.y0 && B.y1 > A.y0 || (A.y1 === B.y0 || B.y1 === A.y0) && A.x1 > B.x0 && B.x1 > A.x0); } },
  ],
  quiz: [
    () => ({ q: '두 상자가 가로로는 겹치고 세로로는 떨어져 있습니다. 두 상자는?', o: ['겹치지 않는다', '겹친다', '반만 겹친다', '더 보아야 안다'], a: 0, why: '한 방향이라도 떨어져 있으면 겹치지 않습니다.' }),
    () => ({ q: '메시끼리 자세히 비교하기 전에 상자부터 보는 이유는?', o: ['겹치지 않는 짝을 적은 비용으로 거르려고', '상자가 더 정확해서', '메시는 비교할 수 없어서', '상자는 돌아갈 수 있어서'], a: 0, why: '상자가 떨어져 있으면 안의 메시도 떨어져 있습니다.' }),
    () => ({ q: '겹친 상자를 가장 짧은 쪽으로 밀어내는 이유는?', o: ['조금만 움직여서 자연스럽기 때문에', '계산이 필요 없어서', '늘 위로 올라가서', '속도가 0이 되어서'], a: 0, why: '긴 쪽으로 밀면 물체가 갑자기 멀리 옮겨집니다.' }),
    () => ({ q: '한 프레임에 벽 두께보다 많이 움직이는 총알은?', o: ['지나온 길까지 보지 않으면 벽을 지나칠 수 있다', '상자 검사로 늘 잡힌다', '벽에서 저절로 멈춘다', '느려진다'], a: 0, why: '앞 프레임에는 벽 앞, 이번 프레임에는 벽 뒤라서 한 번도 겹치지 않습니다.' }),
    () => { const a = rnd(0, 6), w = rnd(3, 6), b = a + rnd(1, w - 1); return { q: `A의 가로는 ${a}부터 ${a + w}, B의 가로는 ${b}부터 ${b + 8}입니다. 가로로 겹친 길이는?`, n: a + w - b, tol: .01, why: `${a + w} - ${b} = ${a + w - b}입니다.` }; },
    () => { const x = rnd(1, 9), y = x === 5 ? 6 : 10 - x; return { q: `가로로 빠져나가려면 ${x}, 세로로 빠져나가려면 ${y}만큼 옮겨야 합니다. 밀어낼 거리는?`, n: Math.min(x, y), tol: .01, why: `더 짧은 ${Math.min(x, y)}입니다.` }; },
  ],
});
