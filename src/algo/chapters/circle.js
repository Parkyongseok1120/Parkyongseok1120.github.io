// 거리와 원 충돌. 두 중심의 거리가 반지름의 합보다 짧으면 겹친다.
import { algo, row } from '../algo.js';
import { rnd } from '../../lab/engine.js';

const B = [6, 3.5], n2 = x => +x.toFixed(2);

export default algo({
  id: 'circle',
  short: '거리와 원 충돌',
  title: '거리로 원이 겹쳤는지 보기',
  lead: '두 중심 사이의 거리와 반지름의 합을 비교합니다. 가장 간단한 충돌 검사이고, 공격 범위와 줍기 범위에도 그대로 씁니다.',
  params: [['ax', 'A의 X', 0, 11, .5], ['ay', 'A의 Y', 0, 7, .5], ['ar', 'A의 반지름', .5, 3, .5], ['br', 'B의 반지름', .5, 3, .5]],
  state: { ax: 2, ay: 2, ar: 1.5, br: 2 },
  hint: '원 A를 끌어서 옮깁니다',
  size: [11.4, 7.4],
  pace: 800,
  run(S, at) {
    const dx = n2(B[0] - S.ax), dy = n2(B[1] - S.ay), d2 = n2(dx * dx + dy * dy), sum = S.ar + S.br;
    at('delta', `가로로 ${dx}, 세로로 ${dy}만큼 떨어져 있습니다.`, { dx, dy, s: 1 });
    at('square', `${dx} × ${dx} + ${dy} × ${dy} = ${d2}입니다. 거리의 제곱입니다.`, { dx, dy, d2, s: 2 });
    at('sum', `반지름의 합은 ${S.ar} + ${S.br} = ${sum}입니다.`, { dx, dy, d2, sum, s: 3 });
    const hit = d2 <= sum * sum; at('test', `${d2}이 ${sum} × ${sum} = ${n2(sum * sum)}보다 ${hit ? (d2 === sum * sum ? '크지 않습니다. 딱 닿았습니다' : '작습니다. 겹쳤습니다') : '큽니다. 떨어져 있습니다'}.`, { dx, dy, d2, sum, s: 4, hit, end: true });
  },
  draw(p, f, { S }) {
    for (let x = 0; x <= 11; x++) p.line([[x + .2, .2], [x + .2, 7.2]], { col: 'grid', w: 1 }); for (let y = 0; y <= 7; y++) p.line([[.2, y + .2], [11.2, y + .2]], { col: 'grid', w: 1 });
    const a = [S.ax + .2, S.ay + .2], b = [B[0] + .2, B[1] + .2], c = f.end ? (f.hit ? 'r' : 'bad') : 'a'; p.ring(...a, S.ar, { col: f.end ? c : 'a', w: 3, fill: .2 }); p.ring(...b, S.br, { col: f.end ? c : 'b', w: 3, fill: .2 });
    p.line([a, [b[0], a[1]]], { col: 'muted', dash: [6, 5] }); p.line([[b[0], a[1]], b], { col: 'muted', dash: [6, 5] }); if (f.dx) p.text((a[0] + b[0]) / 2, a[1] + (f.dy >= 0 ? -.35 : .35), Math.abs(f.dx), { size: .34, halo: true }); if (f.dy) p.text(b[0] + (f.dx >= 0 ? .45 : -.45), (a[1] + b[1]) / 2, Math.abs(f.dy), { size: .34, halo: true });
    if (f.s >= 2) p.line([a, b], { col: 'ink', w: 3 });
    if (f.s >= 3) { const L = Math.hypot(f.dx, f.dy) || 1, u = [f.dx / L, f.dy / L]; p.line([a, [a[0] + u[0] * S.ar, a[1] + u[1] * S.ar]], { col: 'a', w: 6 }); p.line([b, [b[0] - u[0] * S.br, b[1] - u[1] * S.br]], { col: 'b', w: 6 }); }
    p.dot(...a, .1); p.dot(...b, .1); p.text(a[0], a[1] + .4, 'A', { halo: true }); p.text(b[0], b[1] + .4, 'B', { halo: true });
  },
  paint(S, x, y) { S.ax = Math.min(11, Math.max(0, Math.round((x - .2) * 2) / 2)); S.ay = Math.min(7, Math.max(0, Math.round((y - .2) * 2) / 2)); },
  calc: (S, f) => { const d = Math.hypot(B[0] - S.ax, B[1] - S.ay); return `<div class="big">${f.end ? (f.hit ? '겹쳤습니다' : '떨어져 있습니다') : '계산 중'}</div>${row('거리의 제곱', n2(d * d))}${row('거리', d.toFixed(2))}${row('반지름의 합', S.ar + S.br)}${row('합의 제곱', n2((S.ar + S.br) ** 2))}`; },
  story: [
    { h: '가로와 세로의 차이', t: '두 중심이 가로와 세로로 얼마나 떨어져 있는지 구합니다. 두 차이는 직각삼각형의 두 변입니다.', to: { ax: 2, ay: 2, ar: 1.5, br: 2, go: 'delta' } },
    { h: '거리의 제곱', t: '피타고라스 정리로 두 차이를 제곱해서 더하면 거리의 제곱입니다. 제곱근은 구하지 않습니다.', to: { ax: 2, ay: 2, ar: 1.5, br: 2, go: 'delta' }, then: { go: 'square' }, ms: 1000 },
    { h: '반지름의 합과 비교하기', t: '두 원이 딱 닿으면 거리가 반지름의 합과 같습니다. 거리를 제곱했으므로 합도 제곱해서 비교합니다.', to: { ax: 2, ay: 2, ar: 1.5, br: 2, go: 'square' }, then: { go: 'end' }, ms: 1800 },
    { h: '가까이 가면', t: '거리가 합보다 짧아지는 순간 겹칩니다. 방향은 상관없고 거리만 봅니다.', to: { ax: 2, ay: 2, ar: 1.5, br: 2, go: 'end' }, then: { ax: 4, ay: 3, go: 'end' }, ms: 1800 },
  ],
  why: [
    ['제곱근을 빼는 이유', '둘 다 0보다 크거나 같으면 제곱해도 크고 작은 순서가 그대로입니다. 비교만 할 때는 계산 하나를 줄입니다.'],
    ['3차원에서는', '세로 차이와 같은 방법으로 높이의 차이도 제곱해서 더합니다. 원 대신 구가 됩니다.'],
  ],
  uses: [['근접 공격', '사정거리와 적의 반지름을 더한 것보다 가까우면 맞습니다.'], ['아이템 줍기', '아이템까지의 거리가 줍는 범위보다 짧은지 봅니다.'], ['먼저 거르기', '복잡한 모양을 검사하기 전에 감싸는 구끼리 먼저 봅니다.']],
  mistakes: ['거리의 제곱을 제곱하지 않은 반지름과 비교합니다.', '중심끼리의 거리만 보고 적의 크기를 더하지 않습니다. 큰 적을 가까이에서도 때리지 못합니다.', '빠른 총알을 한 프레임에 한 번만 검사합니다. 원을 뛰어넘어 지나갑니다.'],
  missions: [
    { t: '두 원을 딱 닿게 놓기', c: (S, f) => f.end && f.d2 === f.sum * f.sum },
    { t: '중심을 똑같은 곳에 놓기', c: (S, f) => f.end && !f.d2 },
    { t: '거리를 5로 만들기', c: (S, f) => f.end && f.d2 === 25 },
  ],
  quiz: [
    () => ({ q: '두 원이 겹치는 조건은?', o: ['거리가 반지름의 합 이하', '거리가 반지름의 차 이상', '두 반지름이 같음', '가로 차이가 0'], a: 0, why: '딱 닿았을 때의 거리가 반지름의 합입니다.' }),
    () => ({ q: '거리의 제곱을 구했습니다. 무엇과 비교할까요?', o: ['반지름 합의 제곱', '반지름의 합', '두 반지름의 곱', '반지름 합의 절반'], a: 0, why: '한쪽을 제곱했으면 다른 쪽도 제곱합니다.' }),
    () => ({ q: '원 충돌 검사에 필요하지 않은 것은?', o: ['두 원이 바라보는 방향', '중심의 자리', '반지름', '가로와 세로의 차이'], a: 0, why: '원은 돌려도 모양이 같습니다.' }),
    () => { const k = rnd(1, 4); return { q: `가로로 ${3 * k}, 세로로 ${4 * k} 떨어져 있습니다. 거리는 얼마일까요?`, n: 5 * k, tol: .01, why: `${9 * k * k} + ${16 * k * k} = ${25 * k * k}이고 제곱근은 ${5 * k}입니다.` }; },
    () => { const x = rnd(2, 9), y = rnd(2, 9); return { q: `가로로 ${x}, 세로로 ${y} 떨어져 있습니다. 거리의 제곱은 얼마일까요?`, n: x * x + y * y, tol: .01, why: `${x * x} + ${y * y} = ${x * x + y * y}입니다.` }; },
  ],
});
