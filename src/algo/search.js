// 격자에서 길 찾기. code/astar.cpp 의 FindPath 와 같은 순서로 움직인다. 화면과 상관이 없어서 홈의 그림도 같이 쓴다.
export const WAYS = [['bfs', '너비 우선'], ['dijk', '다익스트라'], ['astar', 'A*']];
/**
 * map 은 한 칸에 한 글자. '#' 벽, '~' 늪(비용 5), '.' 땅(비용 1). see 는 칸 하나를 살펴볼 때마다 부르고, 그때 넣은 이웃과 점수를 added 로 넘긴다.
 * 돌려주는 것은 { path, seen, cost } 이고, 길이 없으면 path 가 비어 있다.
 */
export function search(map, W, start, goal, way, see) {
  const n = map.length, w = [...map].map(c => c === '#' ? 0 : c === '~' ? 5 : 1), cost = Array(n).fill(Infinity), from = Array(n).fill(-1), done = Array(n).fill(false), open = []; let order = 0, seen = 0;
  const guess = c => way === 'astar' ? Math.abs(c % W - goal % W) + Math.abs(Math.floor(c / W) - Math.floor(goal / W)) : 0;
  const less = (a, b) => a[0] - b[0] || a[1] - b[1];
  cost[start] = 0; open.push([0, 0, start]);
  while (open.length && !done[goal]) {
    let k = 0; for (let i = 1; i < open.length; i++) if (less(open[i], open[k]) < 0) k = i;
    const [[, , now]] = open.splice(k, 1); if (done[now]) continue;
    done[now] = true; seen++; const x = now % W, next = [], added = []; // 오른쪽, 아래, 왼쪽, 위
    if (x + 1 < W) next.push(now + 1); if (now + W < n) next.push(now + W); if (x > 0) next.push(now - 1); if (now >= W) next.push(now - W);
    for (const c of next) { if (!w[c]) continue; const s = way === 'bfs' ? 1 : w[c]; if (cost[now] + s >= cost[c]) continue; cost[c] = cost[now] + s; from[c] = now; open.push([cost[c] + guess(c), ++order, c]); added.push([c, cost[c] + guess(c)]); }
    see?.({ now, done, cost, from, open, seen, added });
  }
  const path = []; if (done[goal]) for (let c = goal; c !== -1; c = from[c]) path.unshift(c);
  return { path, seen, cost: path.slice(1).reduce((s, c) => s + w[c], 0) };
}
