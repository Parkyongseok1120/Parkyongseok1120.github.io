// 공간 격자. 맵을 칸으로 나누어 두고 원이 닿는 칸의 유닛만 거리를 잰다.
import { algo, dice, row } from '../algo.js';
import { alpha, pal } from '../pad.js';
import { rnd, fmt } from '../../lab/engine.js';

const W = 12, H = 9, r = dice(11), U = Array.from({ length: 70 }, () => [+(r() * (W - .4) + .2).toFixed(2), +(r() * (H - .4) + .2).toFixed(2)]);

export default algo({
  id: 'grid',
  short: '공간 격자',
  title: '공간 격자로 가까운 적 찾기',
  lead: '맵을 칸으로 나누고 유닛마다 자기 칸에 적어 둡니다. 범위 스킬은 원이 닿는 칸만 보면 되므로 멀리 있는 유닛은 거리를 재지 않습니다.',
  params: [['cell', '칸의 크기', .5, 12, .5, 'm'], ['rad', '스킬의 반지름', .5, 4, .1, 'm']],
  state: { cell: 2, rad: 1.6, x: 6.8, y: 4.6 },
  hint: '맵을 누르거나 끌면 스킬의 자리가 바뀝니다',
  size: [W + .3, H + .3],
  pace: 260,
  run(S, at) {
    const ix = v => Math.floor(v / S.cell), nx = Math.ceil(W / S.cell), ny = Math.ceil(H / S.cell), x0 = ix(S.x - S.rad), x1 = ix(S.x + S.rad), y0 = ix(S.y - S.rad), y1 = ix(S.y + S.rad), tested = [], found = [], seen = []; let look = 0;
    const box = [x0, x1, y0, y1], snap = x => ({ tested: [...tested], found: [...found], seen: [...seen], box, look, ...x });
    at('range', `원이 닿는 칸은 가로 ${x1 - x0 + 1}칸, 세로 ${y1 - y0 + 1}칸입니다.`, snap());
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const list = x < 0 || y < 0 || x >= nx || y >= ny ? [] : U.map((u, i) => ix(u[0]) === x && ix(u[1]) === y ? i : -1).filter(i => i >= 0); look++; seen.push([x, y]);
      if (!list.length) { at('skip', `(${x}, ${y}) 칸은 비어 있어서 건너뜁니다.`, snap({ at: 'skip', now: [x, y] })); continue; }
      for (const i of list) { tested.push(i); if ((U[i][0] - S.x) ** 2 + (U[i][1] - S.y) ** 2 <= S.rad ** 2) found.push(i); }
      at('test', `(${x}, ${y}) 칸의 유닛 ${list.length}개와 거리를 잽니다.`, snap({ now: [x, y] }));
    }
    at('done', `${U.length}개 가운데 ${tested.length}개만 거리를 재고 ${found.length}개를 찾았습니다.`, snap({ end: true }));
  },
  draw(p, f, { S }) {
    const X = v => .15 + v, Y = v => .15 + v, tested = new Set(f.tested), found = new Set(f.found), c = p.c;
    c.save(); c.beginPath(); c.rect(p.X(.15), p.Y(.15), W * p.s, H * p.s); c.clip();
    for (let y = f.box[2]; y <= f.box[3]; y++) for (let x = f.box[0]; x <= f.box[1]; x++) { const now = f.now?.[0] === x && f.now?.[1] === y; p.box(X(x * S.cell), Y(y * S.cell), S.cell, S.cell, { fill: alpha(now ? pal.a : pal.b, now ? .4 : .16), line: 'transparent' }); }
    for (let x = 0; x <= W; x += S.cell) p.line([[X(x), Y(0)], [X(x), Y(H)]], { col: 'grid2', w: 1 }); for (let y = 0; y <= H; y += S.cell) p.line([[X(0), Y(y)], [X(W), Y(y)]], { col: 'grid2', w: 1 });
    p.ring(X(S.x), Y(S.y), S.rad, { col: 'ink', w: 3, fill: .06 }); p.dot(X(S.x), Y(S.y), .1);
    U.forEach((u, i) => { const on = found.has(i) ? 'r' : tested.has(i) ? 'b' : ''; p.dot(X(u[0]), Y(u[1]), on === 'r' ? .2 : .15, { col: on || 'muted', ring: !!on, a: on ? 1 : .75 }); });
    c.restore(); p.box(X(0), Y(0), W, H, { fill: 'transparent', line: pal.muted });
  },
  paint(S, x, y) { S.x = +Math.min(W, Math.max(0, x - .15)).toFixed(1); S.y = +Math.min(H, Math.max(0, y - .15)).toFixed(1); },
  calc: (S, f, all) => `<div class="big">거리를 잰 유닛 ${f.tested.length}개</div>${row('찾은 유닛', `${f.found.length}개`)}${row('본 칸', `${f.look}칸`)}${row('나누지 않으면', `${U.length}개를 잼`)}<p>칸 ${fmt(S.cell, 1)}m, 끝까지 하면 ${all.at(-1).look}칸을 보고 ${all.at(-1).tested.length}개를 잽니다.</p>`,
  predict: { q: '칸을 아주 작게 나누면 언제나 더 빠를까요?', o: ['아니다. 볼 칸이 너무 많아진다', '그렇다. 작을수록 빠르다'], a: 0, why: '거리를 잴 유닛은 줄어들지만 빈 칸을 열어 보는 일이 늘어납니다.', to: { cell: .5, rad: 1.6, x: 6.8, y: 4.6, go: 0 } },
  story: [
    { h: '나누지 않을 때', t: '칸 하나가 맵 전체이면 유닛 70개와 거리를 모두 잽니다. 스킬이 100번이면 7,000번입니다.', to: { cell: 12, rad: 1.6, x: 6.8, y: 4.6, go: 0 }, then: { go: 'end' }, ms: 1600 },
    { h: '칸의 번호', t: '좌표를 칸의 크기로 나누고 내림하면 칸의 번호입니다. 원의 왼쪽 끝과 오른쪽 끝의 번호를 구하면 볼 칸의 범위가 나옵니다.', to: { cell: 2, rad: 1.6, x: 6.8, y: 4.6, go: 0 } },
    { h: '닿는 칸만 보기', t: '범위 안의 칸을 하나씩 열어서 들어 있는 유닛만 거리를 잽니다. 칸에 있어도 원 밖일 수 있어서 거리는 꼭 잽니다.', to: { cell: 2, rad: 1.6, x: 6.8, y: 4.6, go: 0 }, then: { go: 'end' }, ms: 3600 },
    { h: '칸의 크기', t: '너무 크면 재는 유닛이 늘고, 너무 작으면 여는 칸이 늘어납니다. 자주 쓰는 반지름과 비슷한 크기에서 시작해서 재어 봅니다.', to: { cell: .5, rad: 1.6, x: 6.8, y: 4.6, go: 0 }, then: { go: 'end' }, ms: 4600 },
  ],
  why: [
    ['내림을 쓰는 이유', '정수로 바꾸기만 하면 -0.5와 0.5가 모두 0번 칸이 됩니다. 내림을 하면 -0.5는 -1번 칸이라 겹치지 않습니다.'],
    ['움직이는 유닛', '유닛이 다른 칸으로 넘어가면 옮겨 적습니다. 대부분이 움직이는 게임에서는 매 프레임 비우고 다시 넣는 편이 간단하고 빠를 때가 많습니다.'],
    ['고르게 퍼져 있지 않을 때', '한곳에 몰려 있으면 그 칸만 길어집니다. 크기를 바꾸어 나누는 쿼드트리나 BVH를 씁니다.'],
  ],
  uses: [['범위 스킬', '원 안의 적만 찾습니다.'], ['무리의 움직임', '가까운 동료만 보고 서로 떨어집니다.'], ['네트워크', '플레이어 가까이에 있는 칸의 물체만 보냅니다.']],
  mistakes: ['원의 가운데가 든 칸만 봅니다. 바로 옆 칸의 적을 놓칩니다.', '칸에 들어 있으면 맞았다고 봅니다. 네모난 칸의 모서리는 원 밖입니다.', '음수 좌표에서 정수로 바꾸기만 합니다. 0번 칸이 두 배로 넓어집니다.', '유닛이 사라졌는데 칸에서 지우지 않습니다.'],
  missions: [
    { t: '유닛 5개 이하만 재고 끝내기', c: (S, f) => f.end && f.tested.length <= 5 && S.rad >= 1 },
    { t: '잰 유닛이 모두 맞은 유닛이 되게 하기', c: (S, f) => f.end && f.found.length >= 2 && f.found.length === f.tested.length },
    { t: '100칸 넘게 열게 만들기', c: (S, f) => f.look > 100 },
  ],
  quiz: [
    () => ({ q: '원의 가운데가 든 칸만 보면 생기는 문제는?', o: ['옆 칸에 있는 가까운 적을 놓친다', '적을 두 번 센다', '거리가 음수가 된다', '문제가 없다'], a: 0, why: '원이 칸의 경계를 넘으면 옆 칸도 보아야 합니다.' }),
    () => ({ q: '칸의 크기를 맵 전체로 하면?', o: ['모든 유닛의 거리를 잰다', '거리를 재지 않아도 된다', '가장 빠르다', '유닛을 찾지 못한다'], a: 0, why: '칸이 하나라서 나누지 않은 것과 같습니다.' }),
    () => ({ q: '좌표를 칸의 번호로 바꿀 때 내림을 쓰는 이유는?', o: ['음수 좌표에서도 칸이 겹치지 않게 하려고', '계산이 더 빨라서', '번호를 양수로 만들려고', '반올림 오차를 없애려고'], a: 0, why: '소수점을 버리기만 하면 -0.5와 0.5가 같은 칸에 들어갑니다.' }),
    () => ({ q: '칸 안에서 찾은 유닛의 거리를 다시 재는 이유는?', o: ['칸은 네모라 원 밖의 유닛도 들어 있어서', '칸의 번호가 틀릴 수 있어서', '유닛이 두 번 들어 있어서', '정렬하려고'], a: 0, why: '칸은 후보를 줄여 줄 뿐이고, 맞았는지는 거리로 정합니다.' }),
    () => { const c = rnd(2, 5), v = rnd(-19, 40); return { q: `칸의 크기가 ${c}m입니다. x가 ${v}m인 유닛의 가로 칸 번호는?`, n: Math.floor(v / c), tol: .01, why: `${v} ÷ ${c}를 내림하면 ${Math.floor(v / c)}입니다.` }; },
    () => { const c = rnd(2, 4), x = rnd(5, 20), r = rnd(1, 6), a = Math.floor((x - r) / c), b = Math.floor((x + r) / c); return { q: `칸의 크기가 ${c}m, 원의 가운데가 x = ${x}m, 반지름이 ${r}m입니다. 가로로 몇 칸을 볼까요?`, n: b - a + 1, tol: .01, why: `${x - r}m는 ${a}번, ${x + r}m는 ${b}번 칸이라서 ${b - a + 1}칸입니다.` }; },
  ],
});
