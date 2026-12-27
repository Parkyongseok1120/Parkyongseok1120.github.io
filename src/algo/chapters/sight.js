// 시야선. 브레젠험 방법으로 두 칸을 잇는 직선을 따라가며 벽을 만나는지 본다.
import { algo, row } from '../algo.js';
import { alpha, pal } from '../pad.js';
import { rnd } from '../../lab/engine.js';

const W = 13, H = 9, id = (x, y) => y * W + x, at0 = id(1, 6), g0 = id(11, 2);
const MAP = ['.............', '.............', '.............', '.....#.......', '.....#.......', '.....#...##..', '.........##..', '.............', '.............'].join('');
let drag = '';
/** 지나는 칸을 차례로 돌려준다. 벽을 만나면 멈춘다. */
function trace(map, a, b) {
  let x = a % W, y = Math.floor(a / W); const gx = b % W, gy = Math.floor(b / W), dx = Math.abs(gx - x), dy = Math.abs(gy - y), sx = x < gx ? 1 : -1, sy = y < gy ? 1 : -1, out = []; let e = dx - dy;
  const first = e;
  while (x !== gx || y !== gy) { const t = e * 2, was = e; let mx = false, my = false; if (t > -dy) { e -= dy; x += sx; mx = true; } if (t < dx) { e += dx; y += sy; my = true; } out.push({ c: id(x, y), e, was, mx, my }); if (map[id(x, y)] === '#') return { out, wall: true, dx, dy, first }; }
  return { out, wall: false, dx, dy, first };
}

export default algo({
  id: 'sight',
  short: '시야선',
  title: '시야선으로 보이는지 확인하기',
  lead: '적과 플레이어를 잇는 직선 위의 칸을 하나씩 따라갑니다. 벽이 있는 칸을 만나면 보이지 않습니다.',
  acts: [['벽 지우기', S => { S.map = '.'.repeat(W * H); }], ['처음 지도', S => { S.map = MAP; }]],
  state: { map: MAP, a: at0, b: g0 },
  hint: '적과 플레이어를 끌고, 칸을 눌러 벽을 세웁니다',
  size: [W + .2, H + .2],
  pace: 420,
  run(S, at) {
    const r = trace(S.map, S.a, S.b), seen = []; at('init', `가로로 ${r.dx}칸, 세로로 ${r.dy}칸 떨어져 있습니다. Error는 ${r.first}에서 시작합니다.`, { seen: [], e: r.first, r });
    for (const s of r.out) { seen.push(s.c); at(s.mx && s.my ? 'both' : s.mx ? 'x' : 'y', `Error가 ${s.was}이라서 ${s.mx && s.my ? '가로와 세로로 함께' : s.mx ? '가로로만' : '세로로만'} 한 칸 갑니다.`, { seen: [...seen], e: s.e, r }); }
    if (r.wall) at('wall', `벽을 만났습니다. 보이지 않습니다.`, { seen, e: r.out.at(-1).e, r, end: true, no: true }); else at('see', '벽을 만나지 않고 도착했습니다. 보입니다.', { seen, e: r.out.at(-1)?.e ?? 0, r, end: true });
  },
  draw(p, f, { S }) {
    const mid = c => [.6 + c % W, .6 + Math.floor(c / W)], on = new Set(f.seen), now = f.seen.at(-1);
    for (let c = 0; c < W * H; c++) { const x = .1 + c % W, y = .1 + Math.floor(c / W), wall = S.map[c] === '#'; p.box(x + .03, y + .03, .94, .94, { fill: wall ? alpha(c === now ? pal.bad : pal.ink, .75) : on.has(c) ? alpha(f.end && !f.no ? pal.r : pal.a, c === now ? .6 : .34) : alpha(pal.ink, .05), line: pal.grid2, lw: 1 }); }
    p.line([mid(S.a), mid(S.b)], { col: f.end ? (f.no ? 'bad' : 'r') : 'ink', w: 3, dash: f.end && !f.no ? undefined : [8, 6] });
    for (const [c, t, col] of [[S.a, '적', 'bad'], [S.b, '나', 'r']]) { p.dot(...mid(c), .4, { col, ring: true }); p.text(...mid(c), t, { size: .36, col: 'halo', weight: 800 }); }
  },
  paint(S, x, y, first) {
    const X = Math.floor(x - .1), Y = Math.floor(y - .1); if (X < 0 || Y < 0 || X >= W || Y >= H) { if (first) drag = ''; return; } const c = id(X, Y);
    if (first) drag = c === S.a ? 'a' : c === S.b ? 'b' : S.map[c] === '#' ? '.' : '#';
    if (drag === 'a' || drag === 'b') { if (S.map[c] !== '#' && c !== S.a && c !== S.b) S[drag] = c; } else if (drag && c !== S.a && c !== S.b) S.map = S.map.slice(0, c) + drag + S.map.slice(c + 1);
  },
  calc: (S, f) => `<div class="big">${f.end ? (f.no ? '보이지 않습니다' : '보입니다') : '따라가는 중'}</div>${row('가로 차이 DX', f.r.dx)}${row('세로 차이 DY', f.r.dy)}${row('Error', f.e)}${row('지나온 칸', f.seen.length)}`,
  story: [
    { h: '칸으로 된 직선', t: '격자에서는 직선이 지나는 칸을 골라 갑니다. 한 번에 가로로 한 칸, 세로로 한 칸, 또는 둘 다 움직입니다.', to: { map: MAP, a: at0, b: g0, go: 0 }, then: { go: 'end' }, ms: 4200 },
    { h: 'Error가 하는 일', t: '`Error`는 직선에서 얼마나 벗어났는지를 정수로 적은 값입니다. 가로로 가면 `DY`를 빼고 세로로 가면 `DX`를 더해서 직선 가까이에 머뭅니다.', to: { map: MAP, a: at0, b: g0, go: 0 }, then: { go: 3 }, ms: 1800 },
    { h: '벽을 만나면', t: '벽이 있는 칸에 들어서는 순간 끝냅니다. 그 뒤의 칸은 볼 필요가 없습니다.', to: { map: MAP, a: id(1, 4), b: id(11, 3), go: 0 }, then: { go: 'end' }, ms: 2600 },
    { h: '벽이 없으면', t: '도착할 때까지 벽이 없으면 보입니다. 가로와 세로 가운데 더 긴 쪽의 칸 수만큼 움직이면 끝납니다.', to: { map: MAP, a: id(1, 1), b: id(11, 3), go: 0 }, then: { go: 'end' }, ms: 4200 },
  ],
  why: [
    ['정수만 쓰는 이유', '브레젠험이 선을 그리려고 만든 방법입니다. 나눗셈과 소수를 쓰지 않아서 빠르고 어느 컴퓨터에서나 결과가 같습니다. 같은 결과가 꼭 필요한 멀티플레이에 좋습니다.'],
    ['모서리를 스치는 직선', '대각선으로 갈 때 벽 두 개의 모서리 사이를 지나갈 수 있습니다. 막고 싶으면 옆의 두 칸도 함께 봅니다.'],
    ['검사 줄이기', '거리와 시야각을 먼저 봅니다. 대부분의 적은 여기서 걸러져서 직선을 따라갈 일이 줄어듭니다.'],
  ],
  uses: [['적의 시야', '벽 뒤의 플레이어를 보지 못하게 합니다.'], ['전장의 안개', '보이는 칸만 밝힙니다.'], ['선 그리기', '도트 그림에서 두 점을 잇습니다.']],
  mistakes: ['거리만 보고 발견했다고 봅니다. 벽 너머에서 알아챕니다.', '모든 적이 매 프레임 확인합니다. 0.1~0.2초마다 나누어 해도 알아차리기 어렵습니다.', '자기 자신이나 대상의 충돌체에 막힙니다. 언리얼의 라인 트레이스에서는 두 액터를 빼고 검사합니다.'],
  missions: [
    { t: '벽을 더 세워서 보이지 않게 만들기', c: (S, f) => f.end && f.no && S.map.split('#').length > MAP.split('#').length },
    { t: '가로와 세로로 늘 함께 움직이는 자리 찾기', c: (S, f) => f.end && !f.no && f.r.dx === f.r.dy && f.r.dx >= 3 },
    { t: '열 칸 넘게 떨어져서 보이게 하기', c: (S, f) => f.end && !f.no && f.seen.length > 10 },
  ],
  quiz: [
    () => ({ q: '적의 시야를 확인할 때 가장 먼저 볼 것은?', o: ['거리', '벽이 막는지', '플레이어의 체력', '애니메이션'], a: 0, why: '비용이 가장 적은 검사로 먼저 거르고, 직선을 따라가는 검사는 마지막에 합니다.' }),
    () => ({ q: '이 방법이 소수를 쓰지 않아서 좋은 점은?', o: ['어느 컴퓨터에서나 지나는 칸이 같다', '벽을 뚫고 볼 수 있다', '더 멀리 볼 수 있다', '벽이 필요 없다'], a: 0, why: '소수 계산은 환경에 따라 끝자리가 달라질 수 있습니다.' }),
    () => ({ q: '벽을 만나면 바로 끝내는 이유는?', o: ['그 뒤가 어떻든 보이지 않으므로', '벽의 뒤에는 칸이 없으므로', 'Error가 0이 되므로', '벽을 부수려고'], a: 0, why: '하나라도 막히면 답이 정해집니다.' }),
    () => ({ q: '적 200명의 시야 검사가 느릴 때 알맞은 방법은?', o: ['몇 프레임에 나누어 확인한다', '벽을 없앤다', '모두 같은 결과를 쓴다', '매 프레임 두 번 확인한다'], a: 0, why: '한 프레임에 조금씩 나누면 비용이 고르게 퍼집니다.' }),
    () => { const x = rnd(3, 12), y = rnd(1, 9); return { q: `(0, 0)에서 (${x}, ${y})까지 따라갑니다. 몇 번 움직이면 도착할까요?`, n: Math.max(x, y), tol: .01, why: `가로와 세로 가운데 더 긴 ${Math.max(x, y)}번입니다. 짧은 쪽은 함께 움직입니다.` }; },
    () => { const x = rnd(3, 12), y = rnd(1, 9); return { q: `(0, 0)에서 (${x}, ${y})까지 갈 때 Error의 처음 값 DX - DY는?`, n: x - y, tol: .01, why: `${x} - ${y} = ${x - y}입니다.` }; },
  ],
});
