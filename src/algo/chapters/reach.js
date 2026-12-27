// 예제. 이동 범위. 너비 우선 탐색을 걸음 수만큼만 한다.
import { algo, row } from '../algo.js';
import { alpha, pal } from '../pad.js';
import { rnd } from '../../lab/engine.js';

const W = 11, H = 7, MAP = ['...........', '...#.......', '...#..##...', '...#...#...', '......##...', '..##.......', '...........'].join(''), START = 3 * W + 5; let drag = '';
const near = (map, c) => { const x = c % W, o = []; if (x + 1 < W) o.push(c + 1); if (c + W < W * H) o.push(c + W); if (x > 0) o.push(c - 1); if (c >= W) o.push(c - W); return o.filter(k => map[k] !== '#'); };

export default algo({
  id: 'reach',
  short: '이동 범위',
  title: '턴제 게임의 이동 범위',
  lead: '몇 걸음 안에 갈 수 있는 칸을 모두 찾습니다. 너비 우선 탐색은 가까운 칸부터 보므로, 걸음 수가 다 되면 멈추기만 하면 됩니다.',
  params: [['move', '걸음 수', 1, 8, 1]],
  acts: [['벽 지우기', S => { S.map = '.'.repeat(W * H); }], ['처음 지도', S => { S.map = MAP; }]],
  state: { map: MAP, start: START, move: 4 },
  hint: '캐릭터를 끌고, 칸을 눌러 벽을 세웁니다',
  size: [W + .2, H + .2],
  pace: 260,
  run(S, at) {
    const step = Array(W * H).fill(-1), q = [S.start]; step[S.start] = 0; let n = 0; const snap = x => ({ step: [...step], q: [...q], n, ...x });
    at('init', '서 있는 칸은 0걸음입니다.', snap());
    while (q.length) {
      const c = q.shift(); if (step[c] === S.move) { at('stop', `${S.move}걸음을 다 썼습니다. 이 칸의 이웃은 담지 않습니다.`, snap({ c })); continue; }
      const add = near(S.map, c).filter(k => step[k] < 0); add.forEach(k => { step[k] = step[c] + 1; q.push(k); n++; }); at('take', add.length ? `${step[c]}걸음인 칸의 이웃 ${add.length}칸에 ${step[c] + 1}을 적습니다.` : `${step[c]}걸음인 칸에는 새 이웃이 없습니다.`, snap({ c, add }));
    }
    at('done', `${S.move}걸음 안에 ${n}칸으로 갈 수 있습니다.`, snap({ end: true }));
  },
  draw(p, f, { S }) {
    for (let c = 0; c < W * H; c++) {
      const x = .1 + c % W, y = .1 + Math.floor(c / W), wall = S.map[c] === '#', s = f.step[c], hot = c === f.c, wait = f.q.includes(c);
      p.box(x + .03, y + .03, .94, .94, { fill: wall ? alpha(pal.ink, .75) : hot ? alpha(pal.a, .6) : wait ? alpha(pal.b, .35) : s >= 0 ? alpha(pal.r, .16 + .34 * (1 - s / (S.move + 1))) : alpha(pal.ink, .05), line: hot ? pal.a : wait ? pal.b : pal.grid2, lw: hot || wait ? 2 : 1 });
      if (s > 0) p.text(x + .5, y + .5, s, { size: .4 });
    }
    const x = .6 + S.start % W, y = .6 + Math.floor(S.start / W); p.dot(x, y, .36, { col: 'r', ring: true }); p.text(x, y, '나', { size: .34, col: 'halo', weight: 800 });
  },
  paint(S, x, y, first) {
    const X = Math.floor(x - .1), Y = Math.floor(y - .1); if (X < 0 || Y < 0 || X >= W || Y >= H) { if (first) drag = ''; return; } const c = Y * W + X; if (first) drag = c === S.start ? 'me' : S.map[c] === '#' ? '.' : '#';
    if (drag === 'me') { if (S.map[c] !== '#') S.start = c; } else if (drag && c !== S.start) S.map = S.map.slice(0, c) + drag + S.map.slice(c + 1);
  },
  calc: (S, f) => `<div class="big">${f.n}칸</div>${row('걸음 수', S.move)}${row('담아 둔 칸', f.q.length)}${row('벽이 없다면', `최대 ${2 * S.move * (S.move + 1)}칸`)}`,
  story: [
    { h: '걸음 수를 적으며 퍼지기', t: '앞 장의 너비 우선 탐색을 타일 지도에 씁니다. 이웃 칸에는 지금 칸보다 1 큰 수를 적습니다. 그 수가 거기까지 가는 걸음 수입니다.', to: { map: MAP, start: START, move: 4, go: 0 }, then: { go: 'take:5' }, ms: 2200 },
    { h: '다 쓰면 멈추기', t: '걸음을 다 쓴 칸에서는 이웃을 담지 않습니다. 담아 둔 칸이 없어지면 끝입니다.', to: { map: MAP, start: START, move: 4, go: 'take:5' }, then: { go: 'end' }, ms: 5200 },
    { h: '벽은 돌아가기', t: '직선으로 잰 거리가 아니라 실제로 걷는 걸음입니다. 벽 바로 뒤의 칸은 가까워도 돌아가야 해서 수가 큽니다.', to: { map: MAP, start: 3 * W + 2, move: 6, go: 'end' } },
    { h: '걸음 수 늘리기', t: '걸음 수가 두 배이면 갈 수 있는 칸은 네 배쯤 됩니다. 볼 칸도 그만큼 늘어납니다.', to: { map: '.'.repeat(W * H), start: START, move: 1, go: 'end' }, then: { move: 3, go: 'end' }, ms: 1800 },
  ],
  why: [
    ['거리로 고르지 않는 이유', '걸음 수 안의 칸을 거리로만 고르면 벽 너머도 갈 수 있다고 나옵니다. 길을 따라 퍼져야 막힌 곳이 빠집니다.'],
    ['땅마다 드는 걸음이 다르면', '늪이 두 걸음이라면 큐로는 가까운 순서가 깨집니다. 뒤의 길 찾기 예제에 나오는 다익스트라로 바꿉니다.'],
  ],
  uses: [['턴제 전투', '움직일 수 있는 칸을 칠해서 보여 줍니다.'], ['폭발', '벽을 돌아서 퍼지는 폭발의 범위를 정합니다.'], ['소리', '문과 복도를 따라 적에게 들리는 거리를 잽니다.'], ['물 채우기', '이어진 빈칸을 같은 색으로 채웁니다.']],
  mistakes: ['걸음 수를 적기 전에 담습니다. 같은 칸이 여러 번 담깁니다.', '아군이 서 있는 칸을 지나갈 수 있는지와 멈출 수 있는지를 하나로 봅니다.', '화면에 칠할 때마다 다시 구합니다. 움직이거나 벽이 바뀔 때만 구합니다.'],
  missions: [
    { t: '한 칸도 움직일 수 없게 막기', c: (S, f) => f.end && !f.n },
    { t: '두 걸음으로 12칸에 가기', c: (S, f) => f.end && S.move === 2 && f.n === 12 },
    { t: '벽이 있는 지도에서 60칸 넘게 가기', c: (S, f) => f.end && S.map.includes('#') && f.n > 60 },
  ],
  quiz: [
    () => ({ q: '이동 범위를 너비 우선으로 구하는 이유는?', o: ['처음 닿은 때가 가장 적은 걸음이라서', '벽을 무시할 수 있어서', '메모리를 쓰지 않아서', '한 길로 끝까지 가서'], a: 0, why: '가까운 칸부터 보므로 적힌 수가 가장 적은 걸음 수입니다.' }),
    () => ({ q: '벽 바로 뒤의 칸에 큰 수가 적히는 이유는?', o: ['돌아가는 걸음을 세어서', '벽의 두께를 더해서', '계산이 틀려서', '먼저 담겨서'], a: 0, why: '실제로 걸어가는 길의 칸 수입니다.' }),
    () => ({ q: '걸음을 다 쓴 칸에서 하는 일은?', o: ['이웃을 담지 않고 넘어간다', '처음부터 다시 찾는다', '벽을 세운다', '이웃을 두 번 담는다'], a: 0, why: '더 갈 수 없으므로 거기에서 퍼지지 않습니다.' }),
    () => { const m = rnd(2, 9); return { q: `벽이 없는 넓은 지도에서 위아래와 양옆으로 ${m}걸음까지 갑니다. 서 있는 칸을 빼고 몇 칸에 갈 수 있을까요?`, n: 2 * m * (m + 1), tol: .01, why: `4 + 8 + … + ${4 * m} = 2 × ${m} × ${m + 1} = ${2 * m * (m + 1)}칸입니다.` }; },
    () => { const x = rnd(1, 6), y = rnd(1, 6); return { q: `벽이 없는 지도에서 오른쪽으로 ${x}칸, 아래로 ${y}칸 떨어진 곳입니다. 대각선으로 갈 수 없다면 몇 걸음일까요?`, n: x + y, tol: .01, why: `${x} + ${y} = ${x + y}걸음입니다.` }; },
  ],
});
