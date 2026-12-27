// 그래프. 무엇과 무엇이 이어져 있는지를 적는다.
import { algo, row } from '../algo.js';
import { node, link, dragger, pairs, hit } from '../nodes.js';
import { rnd } from '../../lab/engine.js';

const NAME = ['마을', '숲', '동굴', '성', '항구', '탑'], AT = [[1.1, 3.4], [2.6, 1.2], [4.9, .9], [5.5, 3.3], [2.8, 5.5], [5.2, 5.7]], BASE = '01 04 12 13 34 35', drag = dragger(AT, 'e', true);
const build = S => { const L = AT.map(() => []); pairs(S.e).forEach(([a, b]) => { L[a].push(b); if (S.mode === 'both') L[b].push(a); }); return L; };

export default algo({
  id: 'graph',
  short: '그래프',
  title: '그래프로 이어진 곳 적기',
  lead: '점과 점이 이어진 관계를 적는 자료입니다. 트리와 달리 뿌리가 없고, 여러 길로 이어지거나 한 바퀴 돌아올 수 있습니다.',
  modes: [['both', '오가는 길'], ['one', '한쪽 길']],
  acts: [['처음 지도', S => { S.e = BASE; }], ['길 모두 지우기', S => { S.e = ''; }]],
  state: { e: BASE, at: 0 },
  hint: '장소에서 장소로 끌면 길을 잇거나 끊습니다',
  size: [11.8, 6.8],
  run(S, at) {
    const L = AT.map(() => []), done = []; const snap = x => ({ L: L.map(a => [...a]), done: done.map(d => [...d]), ...x });
    at('init', `장소 ${AT.length}곳마다 빈 목록을 만듭니다.`, snap());
    for (const [a, b] of pairs(S.e)) {
      L[a].push(b); if (S.mode === 'one') done.push([a, b]); at('a', `${NAME[a]}의 목록에 ${NAME[b]}을 적습니다.`.replace(/(동굴|마을|숲|성|탑|항구)을/, (m, w) => w + (w === '항구' ? '를' : '을')), snap({ hot: [a, b] }));
      if (S.mode === 'both') { L[b].push(a); done.push([a, b]); at('b', `오가는 길이라서 ${NAME[b]}의 목록에도 적습니다.`, snap({ hot: [b, a] })); }
    }
    const n = L[S.at]; at('next', n.length ? `${NAME[S.at]}에서 바로 갈 수 있는 곳은 ${n.map(i => NAME[i]).join(', ')}입니다.` : `${NAME[S.at]}에서 바로 갈 수 있는 곳이 없습니다.`, snap({ end: true }));
  },
  draw(p, f, { S }) {
    pairs(S.e).forEach(([a, b]) => { const on = f.done.some(d => d[0] === a && d[1] === b), hot = f.hot && ((f.hot[0] === a && f.hot[1] === b) || (f.hot[0] === b && f.hot[1] === a)), out = f.end && (a === S.at || (S.mode === 'both' && b === S.at)); link(p, AT[a], AT[b], { r: .62, to: S.mode === 'one', col: hot ? 'b' : out ? 'r' : on ? 'ink' : 'muted', w: hot || out ? 4 : 2, a: on || hot ? .9 : .35 }); });
    AT.forEach((q, i) => node(p, q, NAME[i], { r: .62, size: .3, on: f.end ? (i === S.at ? 'a' : f.L[S.at].includes(i) ? 'r' : '') : f.hot?.[0] === i ? 'b' : '' }));
    AT.forEach((_, i) => { const y = .3 + i * 1.05; p.cell(6.9, y, NAME[i], { w: 1.3, h: .95, size: .3, on: f.end ? (i === S.at ? 'a' : '') : f.hot?.[0] === i ? 'b' : '' }); f.L[i].slice(0, 5).forEach((k, n) => p.cell(8.4 + n * .68, y + .1, NAME[k], { w: .68, h: .75, size: .24, on: f.end && i === S.at ? 'r' : f.hot?.[0] === i && f.hot[1] === k ? 'b' : '' })); });
  },
  paint(S, x, y, first) { if (first && x > 6.9) { const i = Math.floor((y - .3) / 1.05); if (i >= 0 && i < 6) S.at = i; return; } drag(S, x, y, first, i => { S.at = i; }); },
  calc: (S, f) => `<div class="big">${NAME[S.at]}에서 ${build(S)[S.at].length}곳</div>${row('장소', `${AT.length}곳`)}${row('길', `${pairs(S.e).length}개`)}${row('목록에 적힌 수', f.L.reduce((s, a) => s + a.length, 0))}`,
  story: [
    { h: '점과 선', t: '장소를 점, 길을 선으로 그립니다. 선의 길이나 점의 자리는 뜻이 없고, 무엇과 무엇이 이어져 있는지만 봅니다.', to: { mode: 'both', e: BASE, at: 0, go: 0 } },
    { h: '이웃 목록으로 적기', t: '점마다 바로 갈 수 있는 곳을 목록으로 적습니다. 오가는 길은 양쪽 목록에 한 번씩 적습니다.', to: { mode: 'both', e: BASE, at: 0, go: 0 }, then: { go: 'b:6' }, ms: 5200 },
    { h: '이웃 읽기', t: '숲에서 갈 수 있는 곳을 알려면 숲의 목록만 봅니다. 다른 장소는 보지 않아도 됩니다.', to: { mode: 'both', e: BASE, at: 1, go: 'end' } },
    { h: '한쪽으로만 가는 길', t: '뛰어내리는 절벽처럼 돌아올 수 없는 길은 출발하는 쪽에만 적습니다. 항구에서 나가는 길이 없어졌습니다.', to: { mode: 'one', e: BASE, at: 4, go: 'end' } },
    { h: '트리와 다른 점', t: '숲에서 성을 지나 항구와 마을을 거치면 다시 숲입니다. 이렇게 돌아오는 길이 있어서, 다닐 때는 이미 본 곳을 적어 두어야 합니다.', to: { mode: 'both', e: BASE, at: 3, go: 'end' } },
  ],
  why: [
    ['표로 적는 방법', '점마다 모든 점과 이어졌는지를 표로 적을 수도 있습니다. 바로 확인할 수 있지만 점이 1,000개이면 칸이 백만 개입니다. 이어진 곳이 적으면 목록이 알맞습니다.'],
    ['격자도 그래프', '타일 지도는 칸마다 위아래와 양옆으로 이어진 그래프입니다. 이웃을 좌표로 계산할 수 있어서 목록을 따로 적지 않습니다.'],
  ],
  uses: [['월드맵', '지역과 지역을 잇는 길을 적습니다.'], ['내비게이션 메시', '맞닿은 다각형끼리 이어 두고 길을 찾습니다.'], ['스킬 트리', '먼저 배워야 하는 스킬을 한쪽 길로 적습니다.'], ['대화', '고른 대답에 따라 다음 대사로 이어집니다.']],
  mistakes: ['오가는 길인데 한쪽에만 적습니다. 갈 수는 있는데 돌아오지 못합니다.', '점을 지우면서 다른 점의 목록에 남은 번호를 지우지 않습니다.', '돌아오는 길이 있는데 트리처럼 재귀로 돕니다. 끝나지 않습니다.'],
  missions: [
    { t: '한 곳에서 네 곳으로 바로 갈 수 있게 하기', c: (S, f) => f.end && f.L.some(a => a.length >= 4) },
    { t: '어디로도 갈 수 없는 곳 만들고 고르기', c: (S, f) => f.end && !f.L[S.at].length },
    { t: '길을 여덟 개로 만들기', c: (S, f) => f.end && pairs(S.e).length === 8 },
  ],
  quiz: [
    () => ({ q: '그래프에는 있고 트리에는 없을 수 있는 것은?', o: ['한 바퀴 돌아오는 길', '점', '선', '이웃'], a: 0, why: '트리는 두 점을 잇는 길이 하나뿐이라서 돌아오지 않습니다.' }),
    () => ({ q: '돌아올 수 없는 절벽을 적는 방법은?', o: ['출발하는 쪽의 목록에만 적는다', '양쪽 목록에 적는다', '어디에도 적지 않는다', '도착하는 쪽에만 적는다'], a: 0, why: '목록은 거기에서 나가는 길을 적은 것입니다.' }),
    () => ({ q: '점은 많고 이어진 곳은 적은 지도에 알맞은 방법은?', o: ['이웃 목록', '모든 짝을 적은 표', '스택', '정렬된 배열'], a: 0, why: '이어진 만큼만 메모리를 씁니다.' }),
    () => { const n = rnd(5, 40); return { q: `오가는 길이 ${n}개입니다. 모든 이웃 목록에 적힌 수를 더하면?`, n: n * 2, tol: .01, why: '길마다 양쪽에 한 번씩 적습니다.' }; },
    () => { const n = rnd(4, 12); return { q: `장소 ${n}곳이 서로 모두 바로 이어져 있습니다. 오가는 길은 몇 개일까요?`, n: n * (n - 1) / 2, tol: .01, why: `${n} × ${n - 1} / 2 = ${n * (n - 1) / 2}개입니다.` }; },
  ],
});
