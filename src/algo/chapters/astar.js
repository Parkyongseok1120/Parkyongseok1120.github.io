// 길 찾기. 너비 우선, 다익스트라, A* 는 먼저 살펴볼 칸을 고르는 기준만 다르다.
import { algo, row } from '../algo.js';
import { search, WAYS } from '../search.js';
import { alpha, pal } from '../pad.js';
import { pick, rnd } from '../../lab/engine.js';

const W = 12, H = 9, id = (x, y) => y * W + x;
const MAP = ['............', '............', '.....#......', '.....#~~~...', '.....#~~~...', '.....#~~~...', '.....#......', '............', '............'].join('');
const MUD = ['............', '....~~~.....', '....~~~.....', '....~~~.....', '....~~~.....', '....~~~.....', '....~~~.....', '....~~~.....', '............'].join('');
const OPEN = '.'.repeat(W * H), S0 = id(2, 4), G0 = id(9, 4);
let drag = '';
const X = c => c % W, Y = c => Math.floor(c / W), xy = c => `(${X(c)}, ${Y(c)})`, NAME = Object.fromEntries(WAYS);
/** 이웃 c 를 넣을 때의 점수. g 는 지금 칸까지 온 비용, to 는 알고리즘이 구한 점수 */
function scoreWork({ mode, map, goal }, now, g, c, to) {
  const mud = map[c] === '~', step = mode === 'bfs' || !mud ? 1 : 5, dx = Math.abs(X(goal) - X(c)), dy = Math.abs(Y(goal) - Y(c)), cost = g + step, h = dx + dy, gap = (a, b) => `${Math.max(a, b)} − ${Math.min(a, b)}`;
  const wrongStep = mud ? mode === 'bfs' ? [[-4, '너비 우선 탐색은 늪도 한 칸에 1로 셉니다.']] : [[4, '늪에 들어가는 비용은 1이 아니라 5입니다.']] : [];
  return {
    name: xy(c), cell: c, to, ask: `${xy(c)} 칸의 점수는 얼마일까요?`,
    given: [['방법', NAME[mode]], ['지금 칸', xy(now)], ['지금 칸까지 온 비용', g], ['넣는 칸', `${xy(c)} ${mud ? '늪' : '땅'}`], ...mode === 'astar' ? [['도착', xy(goal)]] : []],
    steps() {
      const come = { say: '넣는 칸까지 온 비용을 구한다', f: '지금 칸의 비용 + 들어가는 비용', put: `${g} + ${step}`, n: cost, bar: '온 비용', why: mode === 'bfs' ? '너비 우선 탐색은 어느 칸이든 1로 셉니다.' : '땅에 들어가는 비용은 1이고 늪은 5입니다.', trap: [[g, '들어가는 비용을 더하지 않았습니다.'], ...wrongStep.map(([d, t]) => [cost - d, t])] };
      if (mode !== 'astar') return [come, { say: '남은 거리는 보지 않으므로 0을 더한다', f: '점수 = 1번 + 0', put: '{1} + 0', n: cost, bar: '점수', why: `${NAME[mode]} 방법에서는 온 비용이 그대로 점수가 됩니다.`, trap: [[cost + h, '남은 거리를 더했습니다. 남은 거리는 A*에서만 더합니다.'], [g, '들어가는 비용을 더하지 않았습니다.'], ...wrongStep.map(([d, t]) => [cost - d, t])] }];
      return [come,
        { say: '도착까지 가로로 몇 칸인지 센다', f: '가로 차이', put: gap(X(goal), X(c)), n: dx, why: '큰 수에서 작은 수를 뺍니다. 코드에서는 abs로 부호를 없앱니다.' },
        { say: '도착까지 세로로 몇 칸인지 센다', f: '세로 차이', put: gap(Y(goal), Y(c)), n: dy, why: '세로도 같은 방법으로 구합니다.' },
        { say: '남은 거리를 구한다', f: '2번 + 3번', put: '{2} + {3}', n: h, bar: '남은 거리', why: '네 방향으로만 걸으므로 가로 칸과 세로 칸을 모두 지나야 합니다. 벽은 생각하지 않고 어림한 값입니다.', trap: [[Math.hypot(dx, dy), '똑바로 잰 거리입니다. 네 방향으로만 걸으므로 가로와 세로를 더합니다.']] },
        { say: '온 비용과 남은 거리를 더한다', f: '점수 = 1번 + 4번', put: '{1} + {4}', n: cost + h, bar: '점수', why: '점수가 가장 작은 칸을 다음에 살펴봅니다.', trap: [
          [cost, '남은 거리를 더하지 않았습니다. 온 비용만 보면 다익스트라입니다.'], [h, '온 비용을 더하지 않았습니다.'], [g + h, '이 칸에 들어가는 비용을 더하지 않았습니다.'], ...wrongStep.map(([d, t]) => [cost + h - d, t]),
          [cost + Math.hypot(dx, dy), '남은 거리를 똑바로 쟀습니다. 네 방향으로만 걸으므로 가로와 세로를 더합니다.']] },
      ];
    },
  };
}
/** 찾은 길의 비용. to 는 알고리즘이 구한 비용 */
function sumWork(map, path, to) {
  const mud = path.slice(1).filter(c => map[c] === '~').length, n = path.length - 1, land = n - mud;
  return {
    to, ask: '이 길의 비용은 모두 얼마일까요?', given: [['지나간 땅', `${land}칸`], ['지나간 늪', `${mud}칸`]],
    steps: () => mud ? [
      { say: '땅의 비용을 구한다', f: '땅 × 1', put: `${land} × 1`, n: land, why: '들어가는 비용이라서 출발한 칸은 세지 않습니다.' },
      { say: '늪의 비용을 구한다', f: '늪 × 5', put: `${mud} × 5`, n: mud * 5 },
      { say: '두 비용을 더한다', f: '1번 + 2번', put: '{1} + {2}', n: land + mud * 5, trap: [[n, '걸은 칸의 수입니다. 늪은 한 칸에 5로 셉니다.'], [n + 1, '출발한 칸도 셌습니다. 들어가는 비용이라서 출발한 칸은 세지 않습니다.'], [mud * 5, '땅의 비용을 더하지 않았습니다.']] },
    ] : [{ say: '지나간 칸마다 1씩 더한다', f: '땅 × 1', put: `${land} × 1`, n: land, why: '들어가는 비용이라서 출발한 칸은 세지 않습니다.', trap: [[land + 1, '출발한 칸도 셌습니다. 들어가는 비용이라서 출발한 칸은 세지 않습니다.']] }],
  };
}

export default algo({
  id: 'astar',
  short: '길 찾기',
  title: '길 찾기, BFS에서 A*까지',
  lead: '세 방법은 다음에 살펴볼 칸을 고르는 기준만 다릅니다. 목적지까지 남은 거리를 더해 고르면 살펴보는 칸이 크게 줄어듭니다.',
  modes: WAYS,
  choices: [['brush', '그림을 누르면', [['#', '벽'], ['~', '늪'], ['.', '땅']]]],
  acts: [['벽 없는 지도', S => { S.map = OPEN; }], ['늪 지도', S => { S.map = MUD; }], ['처음 지도', S => { S.map = MAP; }]],
  state: { mode: 'astar', brush: '#', map: MAP, start: S0, goal: G0 },
  hint: '칸을 눌러 벽과 늪을 그리고, 출발과 도착을 끌어 옮깁니다',
  gen(S) {
    const land = [...S.map].map((k, c) => k === '.' ? c : -1).filter(c => c >= 0);
    for (let i = 0; i < 60; i++) { const start = pick(land), goal = pick(land); if (Math.abs(X(start) - X(goal)) + Math.abs(Y(start) - Y(goal)) > 4 && search(S.map, W, start, goal, 'bfs').path.length) return { start, goal }; }
    return { map: MAP, start: S0, goal: G0 }; // 벽을 많이 그려서 고를 자리가 없으면 처음 지도로 낸다
  },
  size: [W + .2, H + .2],
  pace: 130,
  run(S, at) {
    const A = { done: [], cost: Array(W * H).fill(Infinity), open: [], seen: 0, path: [] }; A.cost[S.start] = 0;
    at('start', '출발하는 칸의 비용은 0입니다.', { ...A, open: [S.start] });
    let last = A;
    const r = search(S.map, W, S.start, S.goal, S.mode, s => {
      last = { done: s.done.map((v, i) => v ? i : -1).filter(i => i >= 0), cost: [...s.cost], open: s.open.map(o => o[2]).filter(c => !s.done[c]), seen: s.seen, now: s.now, path: [] };
      const g = s.cost[s.now];
      at('visit', s.added.length ? `${xy(s.now)} 칸을 살펴보고 갈 수 있는 이웃을 넣습니다.` : `${xy(s.now)} 칸을 살펴봅니다. 새로 넣을 이웃이 없습니다.`, { ...last, work: s.added.map(([c, score]) => scoreWork(S, s.now, g, c, score)) });
    });
    last = { ...last, now: undefined };
    if (!r.path.length) return at('fail', `더 볼 칸이 없습니다. 도착할 수 없습니다.`, { ...last, end: true });
    for (let i = r.path.length - 1; i >= 0; i--) at('path', '도착한 칸에서 온 길을 거꾸로 따라갑니다.', { ...last, path: r.path.slice(i) });
    at('done', `${r.path.length - 1}칸을 걷고 비용은 ${r.cost}입니다. ${r.seen}칸을 살펴보았습니다.`, { ...last, path: r.path, sum: r.cost, end: true, work: [sumWork(S.map, r.path, r.cost)] });
  },
  draw(p, f, { S, pick: on }) {
    const done = new Set(f.done), open = new Set(f.open), max = Math.max(1, ...f.done.map(c => f.cost[c]));
    for (let c = 0; c < W * H; c++) {
      const x = .1 + c % W, y = .1 + Math.floor(c / W), k = S.map[c];
      const fill = k === '#' ? alpha(pal.ink, .72) : c === f.now ? alpha(pal.a, .85) : done.has(c) ? alpha(pal.a, .16 + .34 * f.cost[c] / max) : open.has(c) ? alpha(pal.b, .38) : alpha(pal.ink, .05);
      p.box(x + .03, y + .03, .94, .94, { fill, line: open.has(c) ? pal.b : pal.grid2, lw: open.has(c) ? 2 : 1 });
      if (k === '~') for (const d of [.3, .52, .74]) p.line([[x + .15, y + d], [x + .38, y + d - .08], [x + .62, y + d + .08], [x + .85, y + d]], { col: 'ink', w: 1.2, a: .4 });
      if (k !== '#' && isFinite(f.cost[c]) && c !== S.start && c !== S.goal) p.text(x + .5, y + .52, f.cost[c], { size: .34, max: .8, halo: k === '~' });
    }
    if (f.path.length > 1) p.line(f.path.map(c => [.6 + c % W, .6 + Math.floor(c / W)]), { col: 'r', w: 6 });
    if (on?.cell !== undefined) p.box(.1 + X(on.cell), .1 + Y(on.cell), 1, 1, { fill: 'transparent', line: pal.ink, lw: 3 });
    for (const [c, t, col] of [[S.start, '출발', 'r'], [S.goal, '도착', 'b']]) { p.box(.16 + c % W, .16 + Math.floor(c / W), .88, .88, { fill: pal[col], line: pal.halo, lw: 2 }); p.text(.6 + c % W, .6 + Math.floor(c / W), t, { size: .32, max: .84, col: 'halo', weight: 800 }); }
  },
  paint(S, x, y, first) {
    const cx = Math.floor(x - .1), cy = Math.floor(y - .1); if (cx < 0 || cy < 0 || cx >= W || cy >= H) { if (first) drag = ''; return; } const c = id(cx, cy);
    if (first) drag = c === S.start ? 'start' : c === S.goal ? 'goal' : S.map[c] === S.brush ? '.' : S.brush;
    if (drag === 'start' || drag === 'goal') { if (S.map[c] !== '#' && c !== S.start && c !== S.goal) S[drag] = c; }
    else if (drag && c !== S.start && c !== S.goal) S.map = S.map.slice(0, c) + drag + S.map.slice(c + 1);
  },
  calc(S, f) {
    const all = WAYS.map(([k, t]) => [t, search(S.map, W, S.start, S.goal, k), k === S.mode]);
    return `<div class="big">살펴본 칸 ${f.seen}</div><table class="cmpw"><tr><th></th><th>살펴본 칸</th><th>걸은 칸</th><th>비용</th></tr>${all.map(([t, r, on]) => `<tr${on ? ' class="on"' : ''}><th>${t}</th><td>${r.seen}</td><td>${r.path.length ? r.path.length - 1 : '없음'}</td><td>${r.path.length ? r.cost : '없음'}</td></tr>`).join('')}</table>`;
  },
  predict: { q: '벽이 없는 지도입니다. 도착지의 방향을 아는 A*는 다익스트라보다 살펴보는 칸이 얼마나 적을까요?', o: ['10분의 1쯤', '절반쯤'], a: 0, why: '다익스트라는 사방으로 퍼지고 A*는 도착지 쪽 칸부터 봅니다. 벽이 없으면 거의 곧장 갑니다.', to: { mode: 'astar', map: OPEN, start: S0, goal: G0, go: 0 } },
  story: [
    { h: '너비 우선 탐색', t: '출발한 칸에서 가까운 칸부터 차례로 봅니다. 물결처럼 사방으로 퍼지고, 걷는 칸 수가 가장 적은 길을 찾습니다. 줄여서 BFS라고 부릅니다.', to: { mode: 'bfs', map: MAP, start: S0, goal: G0, go: 0 }, then: { go: 'end' }, ms: 6500 },
    { h: '늪을 모르는 길', t: '너비 우선 탐색은 칸마다 비용이 같다고 봅니다. 한 칸에 5가 드는 늪도 그대로 지나갑니다.', to: { mode: 'bfs', map: MUD, start: S0, goal: G0, go: 0 }, then: { go: 'end' }, ms: 5200 },
    { h: '다익스트라', t: '지금까지 든 비용이 가장 작은 칸부터 봅니다. 늪을 돌아가는 길이 더 길어도 비용이 적으면 그쪽을 고릅니다.', to: { mode: 'dijk', map: MUD, start: S0, goal: G0, go: 0 }, then: { go: 'end' }, ms: 5200 },
    { h: 'A*', t: '지금까지 든 비용에 도착지까지 남은 거리를 더해서 고릅니다. 도착지 쪽 칸을 먼저 보므로 살펴보는 칸이 줄어듭니다. 찾은 길의 비용은 다익스트라와 같습니다.', to: { mode: 'astar', map: MAP, start: S0, goal: G0, go: 0 }, then: { go: 'end' }, ms: 5200 },
    { h: '막힌 길', t: '갈 수 없는 곳이면 닿을 수 있는 칸을 모두 본 뒤에야 끝납니다. A*도 이때는 빠르지 않습니다. 게임에서는 살펴볼 칸의 수에 한도를 둡니다.', to: { mode: 'astar', map: OPEN.split('').map((c, i) => { const x = i % W, y = Math.floor(i / W); return Math.max(Math.abs(x - 9), Math.abs(y - 4)) === 1 ? '#' : c; }).join(''), start: S0, goal: G0, go: 0 }, then: { go: 'end' }, ms: 6500 },
  ],
  why: [
    ['점수 한 줄의 차이', '코드에서 `Guess`가 0이면 다익스트라, 칸마다 비용을 1로 보면 너비 우선 탐색이 됩니다. 나머지는 모두 같습니다.'],
    ['남은 거리를 크게 어림하면', '실제로 남은 비용보다 크게 어림하면 더 빨리 끝나지만 가장 싼 길이 아닐 수 있습니다. 네 방향으로만 걷는 격자에서는 가로 칸과 세로 칸의 차이를 더한 값이 넘치지 않습니다.'],
    ['늪이 있어도 한 칸에 1', '남은 거리는 가장 싼 칸의 비용인 1로 셉니다. 늪의 비용으로 세면 실제보다 커질 수 있습니다.'],
  ],
  uses: [['적의 이동', '내비게이션 메시의 다각형을 칸처럼 다룹니다.'], ['전략 게임의 이동 범위', '비용이 이동력 안에 드는 칸을 다익스트라로 모읍니다.'], ['퍼즐과 던전 만들기', '너비 우선 탐색으로 출구까지 이어지는지 확인합니다.']],
  mistakes: ['비용이 다른 칸이 있는데 너비 우선 탐색을 씁니다. 짧지만 비싼 길이 나옵니다.', '모든 적이 매 프레임 길을 다시 찾습니다. 목적지가 크게 움직였을 때나 몇 프레임에 나누어 찾습니다.', '대각선으로 걸을 수 있는데 가로와 세로를 더한 거리를 씁니다. 실제보다 커서 가장 싼 길을 놓칠 수 있습니다.'],
  missions: [
    { t: 'A*로 8칸만 살펴보고 도착하기', c: (S, f) => S.mode === 'astar' && f.end && f.path.length > 1 && f.seen <= 8 },
    { t: '다익스트라와 BFS의 비용이 10 넘게 차이 나는 지도 만들기', c: (S, f) => { if (!f.end) return false; const a = search(S.map, W, S.start, S.goal, 'bfs'), b = search(S.map, W, S.start, S.goal, 'dijk'); return b.path.length > 0 && a.cost - b.cost > 10; } },
    { t: '벽을 그려서 도착할 수 없게 만들기', c: (S, f) => f.at === 'fail' },
  ],
  quiz: [
    () => ({ q: 'A*가 다음 칸을 고르는 기준은?', o: ['지금까지의 비용 + 남은 거리의 어림', '남은 거리의 어림만', '지금까지의 비용만', '가장 나중에 넣은 칸'], a: 0, why: '지금까지의 비용만 보면 다익스트라입니다. 남은 거리만 보면 빠르지만 가장 싼 길이 아닐 수 있습니다.' }),
    () => ({ q: '늪과 땅의 비용이 다를 때 가장 싼 길을 찾지 못할 수 있는 것은?', o: ['너비 우선 탐색', '다익스트라', '남은 거리를 넘치지 않게 어림한 A*', '모두 찾는다'], a: 0, why: '너비 우선 탐색은 모든 칸의 비용이 같을 때만 가장 싼 길을 찾습니다.' }),
    () => ({ q: '남은 거리의 어림을 늘 0으로 두면 A*는 무엇과 같을까요?', o: ['다익스트라', '너비 우선 탐색', '깊이 우선 탐색', '이분 탐색'], a: 0, why: '지금까지의 비용만으로 고르게 됩니다.' }),
    () => ({ q: '턴제 게임에서 이동력 6으로 갈 수 있는 칸을 모두 표시하려면?', o: ['다익스트라로 비용이 6 이하인 칸을 모은다', 'A*를 한 번 실행한다', '가로와 세로가 6칸 안이면 표시한다', '정렬한다'], a: 0, why: '도착지가 하나가 아니라서 A*는 맞지 않습니다. 비용이 6을 넘으면 멈추면 됩니다.' }),
    () => { const a = [rnd(0, 5), rnd(0, 5)], b = [rnd(6, 15), rnd(6, 12)]; return { q: `네 방향으로만 걷습니다. (${a})에서 (${b})까지 가로와 세로를 더한 거리는?`, n: b[0] - a[0] + b[1] - a[1], tol: .01, why: `${b[0] - a[0]} + ${b[1] - a[1]} = ${b[0] - a[0] + b[1] - a[1]}입니다.` }; },
    () => { const g = rnd(3, 20), h = rnd(2, 15); return { q: `어떤 칸까지 온 비용이 ${g}이고, 남은 거리의 어림이 ${h}입니다. A*에서 이 칸의 점수는?`, n: g + h, tol: .01, why: `${g} + ${h} = ${g + h}입니다. 점수가 작은 칸부터 봅니다.` }; },
  ],
});
