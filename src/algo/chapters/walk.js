// 그래프를 빠짐없이 도는 두 방법. 꺼내는 쪽만 다르다.
import { algo, row } from '../algo.js';
import { node, link, hit } from '../nodes.js';
import { rnd } from '../../lab/engine.js';

const AT = [[1, 3.2], [2.8, 1.4], [2.8, 5], [4.8, .8], [4.8, 3], [4.8, 5.6], [6.8, 1.8], [6.8, 4.4], [8.6, 3.1]], E = [[0, 1], [0, 2], [1, 3], [1, 4], [2, 4], [2, 5], [3, 6], [4, 7], [5, 7], [6, 8], [7, 8]], N = AT.length;
export const LINKS = AT.map((_, i) => E.flatMap(([a, b]) => a === i ? [b] : b === i ? [a] : []).sort((a, b) => a - b));

export default algo({
  id: 'walk',
  short: '깊이 우선, 너비 우선',
  title: '깊이 우선과 너비 우선',
  lead: '이어진 곳을 빠짐없이 도는 두 방법입니다. 점 옆의 수는 본 순서입니다. 갈 곳을 스택에 담으면 한 길로 끝까지 가고, 큐에 담으면 가까운 곳부터 봅니다.',
  modes: [['bfs', '너비 우선 (큐)'], ['dfs', '깊이 우선 (스택)']],
  state: { start: 0 },
  hint: '점을 누르면 거기에서 시작합니다',
  size: [9.8, 8.2],
  run(S, at) {
    const deep = S.mode === 'dfs', wait = [[S.start, -1]], seen = Array(N).fill(false), out = [], from = Array(N).fill(-1), dist = Array(N).fill(-1);
    const snap = x => ({ wait: wait.map(w => w[0]), seen: [...seen], out: [...out], from: [...from], dist: [...dist], ...x });
    at('init', `갈 곳에 ${S.start}번을 담고 시작합니다.`, snap());
    while (wait.length) {
      const [now, f] = deep ? wait.pop() : wait.shift();
      if (seen[now]) { at('skip', `${now}번은 이미 본 곳이라서 넘어갑니다.`, snap({ now })); continue; }
      seen[now] = true; out.push(now); from[now] = f; dist[now] = f < 0 ? 0 : dist[f] + 1; at('take', `${deep ? '맨 뒤' : '맨 앞'}의 ${now}번을 꺼내서 봅니다.`, snap({ now }));
      const add = LINKS[now].filter(k => !seen[k]); add.forEach(k => wait.push([k, now])); if (add.length) at('add', `아직 보지 않은 이웃 ${add.join(', ')}번을 뒤에 담습니다.`, snap({ now, add }));
    }
    at('done', `${out.length}곳을 모두 보았습니다.`, snap({ end: true }));
  },
  draw(p, f, { S }) {
    E.forEach(([a, b]) => { const on = f.from[a] === b || f.from[b] === a; link(p, AT[a], AT[b], { r: .5, col: on ? 'r' : 'muted', w: on ? 4 : 1.5, a: on ? .9 : .6 }); });
    AT.forEach((q, i) => { node(p, q, i, { r: .5, size: .42, on: i === f.now && !f.end ? 'a' : f.seen[i] ? 'r' : f.wait.includes(i) ? 'b' : '' }); const n = f.out.indexOf(i); if (n >= 0) p.text(q[0] + .62, q[1] - .5, n + 1, { col: 'r', size: .34, halo: true }); });
    p.text(.2, 6.75, S.mode === 'dfs' ? '갈 곳 (맨 뒤에서 꺼냄)' : '갈 곳 (맨 앞에서 꺼냄)', { align: 'left', col: 'muted', size: .28 });
    f.wait.slice(0, 11).forEach((v, k) => p.cell(.15 + k * .86, 7.05, v, { w: .86, h: .86, on: k === (S.mode === 'dfs' ? Math.min(10, f.wait.length - 1) : 0) ? 'a' : 'b', size: .38 }));
  },
  paint(S, x, y, first) { const i = hit(AT, x, y, .7); if (first && i >= 0) S.start = i; },
  calc: (S, f) => `<div class="big">${f.out.length} / ${N}곳</div>${row('본 순서', f.out.join(', ') || '없음')}${row('담아 둔 곳', f.wait.length)}${row('지나온 길의 수', f.now === undefined || f.dist[f.now] < 0 ? '없음' : f.dist[f.now])}`,
  predict: { q: '갈 곳을 담는 자료를 큐에서 스택으로 바꾸면?', o: ['한 길로 끝까지 간다', '가까운 곳부터 본다'], a: 0, why: '방금 담은 곳을 먼저 꺼내므로 계속 앞으로 갑니다.', to: { mode: 'bfs', start: 0, go: 'add:2' } },
  story: [
    { h: '갈 곳 담아 두기', t: '한 번에 한 곳만 볼 수 있으므로 나머지는 담아 둡니다. 하나를 꺼내서 보고, 그 이웃을 다시 담습니다.', to: { mode: 'bfs', start: 0, go: 0 }, then: { go: 'add' }, ms: 1800 },
    { h: '큐에 담으면', t: '먼저 담은 곳부터 꺼냅니다. 한 번에 가는 곳을 모두 본 다음 두 번에 가는 곳을 봅니다. 그래서 처음 닿은 길이 가장 짧은 길입니다.', to: { mode: 'bfs', start: 0, go: 0 }, then: { go: 'end' }, ms: 6400 },
    { h: '스택에 담으면', t: '방금 담은 곳부터 꺼냅니다. 막힐 때까지 한 길로 가고, 막히면 남겨 둔 곳으로 돌아옵니다. 꺼내는 줄 하나만 바꾸었습니다.', to: { mode: 'dfs', start: 0, go: 0 }, then: { go: 'end' }, ms: 6400 },
    { h: '본 곳 적어 두기', t: '한 곳이 여러 이웃에게 담길 수 있습니다. 이미 본 곳이면 넘어갑니다. 이것을 빠뜨리면 같은 곳을 끝없이 돕니다.', to: { mode: 'bfs', start: 0, go: 0 }, then: { go: 'skip' }, ms: 4200 },
  ],
  why: [
    ['고르는 기준', '가장 짧은 길이나 가까운 것이 필요하면 너비 우선입니다. 갈 수 있는지만 알거나 끝까지 가 보아야 하면 깊이 우선도 됩니다.'],
    ['재귀와 깊이 우선', '재귀로 이웃을 부르면 함수 호출 스택이 담아 두는 일을 대신해서 깊이 우선이 됩니다.'],
  ],
  uses: [['이동 범위', '몇 걸음 안에 갈 수 있는 칸을 너비 우선으로 구합니다.'], ['미로 만들기', '깊이 우선으로 벽을 뚫으면 길게 굽은 미로가 됩니다.'], ['끊긴 곳 찾기', '시작 지점에서 닿지 못하는 방을 찾습니다.']],
  mistakes: ['본 곳을 적어 두지 않습니다.', '깊이 우선으로 처음 닿은 길을 가장 짧은 길로 씁니다.', '길마다 비용이 다른데 너비 우선으로 가장 싼 길을 찾습니다. 그때는 다익스트라가 필요합니다.'],
  missions: [
    { t: '너비 우선으로 8번에서 시작해 끝까지 보기', c: (S, f) => S.mode === 'bfs' && S.start === 8 && f.end },
    { t: '0번에서 시작해 다섯 번째 안에 8번 보기', c: (S, f) => S.start === 0 && f.out.indexOf(8) >= 0 && f.out.indexOf(8) < 5 },
    { t: '담아 둔 곳이 다섯 곳이 되게 하기', c: (S, f) => f.wait.length >= 5 },
  ],
  quiz: [
    () => ({ q: '너비 우선 탐색이 갈 곳을 담는 자료는?', o: ['큐', '스택', '힙', '해시 테이블'], a: 0, why: '먼저 담은 가까운 곳부터 꺼냅니다.' }),
    () => ({ q: '깊이 우선 탐색이 갈 곳을 담는 자료는?', o: ['스택', '큐', '정렬된 배열', '비트 플래그'], a: 0, why: '방금 담은 곳을 먼저 꺼내서 앞으로 갑니다.' }),
    () => ({ q: '길의 비용이 모두 같을 때 가장 짧은 길을 찾는 것은?', o: ['너비 우선', '깊이 우선', '삽입 정렬', '이분 탐색'], a: 0, why: '가까운 곳부터 보므로 처음 닿은 길이 가장 짧습니다.' }),
    () => ({ q: '이미 본 곳을 적어 두지 않으면?', o: ['돌아오는 길에서 끝나지 않는다', '먼 곳을 보지 못한다', '순서가 거꾸로 된다', '메모리를 덜 쓴다'], a: 0, why: '같은 곳을 계속 다시 담습니다.' }),
    () => { const k = rnd(2, 4), d = rnd(2, 4), n = k ** d; return { q: `가는 곳마다 새 이웃이 ${k}곳씩 있습니다. 시작에서 정확히 ${d}번 만에 닿는 곳은 몇 곳일까요?`, n, tol: .01, why: `한 번 갈 때마다 ${k}배가 되어 ${n}곳입니다.` }; },
    () => { const n = rnd(10, 200); return { q: `모두 이어진 장소 ${n}곳을 너비 우선으로 돕니다. 한 장소를 보는 일은 모두 몇 번 일어날까요?`, n, tol: .01, why: '본 곳은 넘어가므로 한 곳에 한 번씩입니다.' }; },
  ],
});
