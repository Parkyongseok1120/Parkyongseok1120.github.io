// 예제. 사분 트리. 붐비는 곳만 네 칸으로 나눈다.
import { algo, row, dice } from '../algo.js';
import { alpha, pal } from '../pad.js';
import { rnd } from '../../lab/engine.js';

const SIZE = 8, DEEP = 4, n1 = x => +x.toFixed(2);
const points = (seed, n) => { const r = dice(seed), c = [[2, 2.2], [6.2, 5.6]], o = []; for (let i = 0; i < n; i++) { const k = i % 3; if (k === 2) o.push([n1(r() * 7.8 + .1), n1(r() * 7.8 + .1)]); else o.push([n1(Math.min(7.9, Math.max(.1, c[k][0] + (r() + r() - 1) * 1.6))), n1(Math.min(7.9, Math.max(.1, c[k][1] + (r() + r() - 1) * 1.6)))]); } return o; };
const which = (q, [x, y]) => +(x >= q.x + q.s / 2) + 2 * +(y >= q.y + q.s / 2);
function add(q, i, P, lim, d, log) {
  if (q.kids) return add(q.kids[which(q, P[i])], i, P, lim, d + 1, log);
  q.p.push(i); if (q.p.length <= lim || d === DEEP) return log?.('put', q);
  const h = q.s / 2, L = q.p; q.kids = [0, 1, 2, 3].map(k => ({ x: q.x + (k & 1) * h, y: q.y + (k >> 1) * h, s: h, p: [] })); q.p = []; L.forEach(j => add(q.kids[which(q, P[j])], j, P, lim, d + 1)); log?.('split', q);
}
const copy = q => ({ ...q, p: [...q.p], kids: q.kids?.map(copy) }), leaves = q => q.kids ? q.kids.flatMap(leaves) : [q];

export default algo({
  id: 'quad',
  short: '사분 트리',
  title: '사분 트리로 붐비는 곳만 나누기',
  lead: '칸에 유닛이 많아지면 그 칸만 네 개로 나눕니다. 빈 곳은 크게, 붐비는 곳은 잘게 나뉘어서 몰려 있어도 잘 찾습니다.',
  modes: [['find', '찾기'], ['build', '나누기']],
  params: [['lim', '한 칸의 최대 수', 1, 8, 1], ['n', '유닛의 수', 4, 40, 1], ['r', '찾는 반지름', .4, 3, .2]],
  acts: [['다시 놓기', S => { S.seed = S.seed % 97 + 1; }]],
  state: { lim: 4, n: 30, r: 1, seed: 7, x: 2.4, y: 2.6 },
  hint: '그림을 누르거나 끌면 찾는 자리가 바뀝니다',
  size: [8.4, 8.4],
  pace: 300,
  run(S, at) {
    const P = points(S.seed, S.n), root = { x: 0, y: 0, s: SIZE, p: [] };
    if (S.mode === 'build') {
      at('init', '전체를 한 칸으로 시작합니다.', { P, T: copy(root), m: 0 });
      P.forEach((_, i) => add(root, i, P, S.lim, 0, (t, q) => at(t, t === 'put' ? `유닛 ${i + 1}번을 넣습니다. 이 칸에는 ${q.p.length}개입니다.` : `한 칸에 ${S.lim}개를 넘었습니다. 네 칸으로 나누어 다시 넣습니다.`, { P, T: copy(root), m: i + 1, box: [q.x, q.y, q.s], split: t === 'split' })));
      return at('built', `칸 ${leaves(root).length}개로 나뉘었습니다.`, { P, T: copy(root), m: S.n, end: true });
    }
    P.forEach((_, i) => add(root, i, P, S.lim, 0)); const T = copy(root), hit = [], seen = [], skip = []; let c = 0; const snap = x => ({ P, T, m: S.n, hit: [...hit], seen: [...seen], skip: [...skip], c, ...x });
    at('begin', '맨 위의 칸부터 원에 닿는지 봅니다.', snap());
    const go = q => {
      const dx = Math.max(q.x - S.x, 0, S.x - q.x - q.s), dy = Math.max(q.y - S.y, 0, S.y - q.y - q.s), box = [q.x, q.y, q.s];
      if (dx * dx + dy * dy > S.r * S.r) { skip.push(box); return at('skip', `이 칸은 원에 닿지 않습니다. 안의 유닛은 보지 않습니다.`, snap({ box })); }
      if (q.kids) { at('into', '원에 닿는 칸이라서 안의 네 칸을 봅니다.', snap({ box })); return q.kids.forEach(go); }
      let n = 0; for (const i of q.p) { c++; seen.push(i); if ((P[i][0] - S.x) ** 2 + (P[i][1] - S.y) ** 2 <= S.r * S.r) { hit.push(i); n++; } } at('check', q.p.length ? `이 칸의 유닛 ${q.p.length}개와 거리를 재서 ${n}개를 찾았습니다.` : '이 칸은 비어 있습니다.', snap({ box }));
    };
    go(root); at('found', `${S.n}개 가운데 ${c}개만 재서 ${hit.length}개를 찾았습니다.`, snap({ end: true }));
  },
  draw(p, f, { S }) {
    const o = .2; (f.skip ?? []).forEach(([x, y, s]) => { p.c.fillStyle = alpha(pal.ink, .1); p.c.fillRect(p.X(x + o), p.Y(y + o), s * p.s, s * p.s); });
    leaves(f.T).forEach(q => p.box(q.x + o, q.y + o, q.s, q.s, { fill: 'transparent', line: pal.muted, lw: 1 })); if (f.box) p.box(f.box[0] + o, f.box[1] + o, f.box[2], f.box[2], { on: f.split || f.at === 'skip' ? 'b' : 'a', fill: alpha(f.split || f.at === 'skip' ? pal.b : pal.a, .16), lw: 3 });
    f.P.slice(0, f.m).forEach(([x, y], i) => p.dot(x + o, y + o, .1, { col: f.hit?.includes(i) ? 'r' : f.seen?.includes(i) ? 'b' : S.mode === 'build' && i === f.m - 1 && !f.end ? 'b' : 'muted', ring: f.hit?.includes(i) }));
    if (S.mode === 'find') { p.ring(S.x + o, S.y + o, S.r, { col: 'ink', w: 3 }); p.dot(S.x + o, S.y + o, .06); }
  },
  paint(S, x, y) { S.mode = 'find'; S.x = Math.min(8, Math.max(0, n1(x - .2))); S.y = Math.min(8, Math.max(0, n1(y - .2))); },
  calc: (S, f) => `<div class="big">${S.mode === 'find' ? `거리를 잰 유닛 ${f.c}개` : `칸 ${leaves(f.T).length}개`}</div>${S.mode === 'find' ? row('찾은 유닛', `${f.hit.length}개`) + row('건너뛴 칸', `${f.skip.length}개`) + row('나누지 않으면', `${S.n}개를 잼`) : row('넣은 유닛', `${f.m}개`)}${row('나뉜 칸', leaves(f.T).length)}${row('가장 작은 칸의 크기', Math.min(...leaves(f.T).map(q => q.s)))}`,
  story: [
    { h: '격자의 약점', t: '앞의 공간 격자는 칸의 크기가 모두 같습니다. 한곳에 몰리면 그 칸에 유닛이 가득하고, 나머지 칸은 비어 있습니다.', to: { mode: 'build', lim: 4, n: 30, seed: 7, go: 0 }, then: { go: 4 }, ms: 1800 },
    { h: '넘치면 나누기', t: '한 칸에 네 개를 넘으면 그 칸만 네 칸으로 나눕니다. 나뉜 칸이 자식이 되어 트리가 됩니다.', to: { mode: 'build', lim: 4, n: 30, seed: 7, go: 4 }, then: { go: 'end' }, ms: 6400 },
    { h: '닿지 않는 칸 건너뛰기', t: '찾을 때는 뿌리에서 내려갑니다. 원에 닿지 않는 칸은 그 안에 몇 개가 있든 통째로 넘어갑니다.', to: { mode: 'find', lim: 4, n: 30, r: 1, seed: 7, x: 2.4, y: 2.6, go: 0 }, then: { go: 'end' }, ms: 5200 },
    { h: '한 칸의 최대 수 정하기', t: '너무 작으면 칸이 많아져 내려가는 일이 늘고, 너무 크면 재는 유닛이 늘어납니다. 여러 값으로 재 보고 정합니다.', to: { mode: 'find', lim: 8, n: 30, r: 1, seed: 7, x: 2.4, y: 2.6, go: 'end' }, then: { lim: 1, go: 'end' }, ms: 1800 },
  ],
  why: [
    ['깊이를 막아 두는 이유', '유닛 여러 개가 똑같은 자리에 있으면 아무리 나누어도 갈라지지 않습니다. 정해 둔 깊이에서 멈춥니다.'],
    ['격자와 고르기', '고르게 퍼져 있고 자주 움직이면 격자가 간단하고 빠릅니다. 몰려 있거나 맵이 아주 넓으면 사분 트리가 알맞습니다. 3차원에서는 여덟 칸으로 나누는 팔분 트리를 씁니다.'],
  ],
  uses: [['넓은 월드', '빈 곳이 많은 지형에서 물체를 찾습니다.'], ['보이는 것 고르기', '화면에 닿지 않는 칸은 통째로 그리지 않습니다.'], ['지형의 자세함', '가까운 곳은 잘게, 먼 곳은 크게 나누어 그립니다.']],
  mistakes: ['나눈 다음 부모에 남은 유닛을 자식에게 옮기지 않습니다.', '유닛이 움직였는데 트리를 고치지 않습니다. 옛 자리에서 찾습니다.', '깊이를 막지 않습니다. 같은 자리의 유닛 때문에 끝없이 나눕니다.'],
  missions: [
    { t: '유닛 30개에서 5개 이하만 재고 하나 이상 찾기', c: (S, f) => S.mode === 'find' && S.n >= 30 && f.end && f.c <= 5 && f.hit.length > 0 },
    { t: '칸을 40개 넘게 나누기', c: (S, f) => f.end && leaves(f.T).length > 40 },
    { t: '잰 유닛이 모두 원 안에 있게 하기', c: (S, f) => S.mode === 'find' && f.end && f.c >= 3 && f.c === f.hit.length },
  ],
  quiz: [
    () => ({ q: '사분 트리가 격자보다 나은 때는?', o: ['유닛이 한곳에 몰려 있을 때', '유닛이 고르게 퍼져 있을 때', '유닛이 하나뿐일 때', '맵이 아주 작을 때'], a: 0, why: '붐비는 곳만 잘게 나누기 때문입니다.' }),
    () => ({ q: '찾는 원에 닿지 않는 칸은 어떻게 할까요?', o: ['안을 보지 않고 넘어간다', '안의 유닛을 모두 잰다', '네 칸으로 나눈다', '트리에서 지운다'], a: 0, why: '칸이 닿지 않으면 그 안의 유닛도 닿지 않습니다.' }),
    () => ({ q: '나누는 깊이에 제한을 두는 이유는?', o: ['같은 자리의 유닛은 나누어도 갈라지지 않아서', '색이 모자라서', '원이 커져서', '정렬이 풀려서'], a: 0, why: '제한이 없으면 끝없이 나눕니다.' }),
    () => { const d = rnd(1, 5); return { q: `전체 칸을 빠짐없이 ${d}번 나누면 가장 작은 칸은 몇 개일까요?`, n: 4 ** d, tol: .01, why: `한 번 나눌 때마다 네 배가 되어 ${4 ** d}개입니다.` }; },
    () => { const s = [32, 64, 128][rnd(0, 2)], d = rnd(1, 4); return { q: `한 변이 ${s}m인 맵을 깊이 ${d}까지 나누었습니다. 가장 작은 칸의 한 변은 몇 m일까요?`, n: s / 2 ** d, tol: .01, why: `나눌 때마다 절반이 되어 ${s / 2 ** d}m입니다.` }; },
  ],
});
