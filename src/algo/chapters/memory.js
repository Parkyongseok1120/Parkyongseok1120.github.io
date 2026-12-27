// 배열과 주소. 번호에 칸의 크기를 곱하면 그 칸이 있는 곳이 나온다.
import { algo, row } from '../algo.js';
import { rnd } from '../../lab/engine.js';

const V = [7, 3, 9, 1, 4, 8, 2, 6, 5, 0], W = 6, H = 4, T = [...'112233111233441253445556'].map(Number), BASE = 1000;

export default algo({
  id: 'memory',
  short: '배열',
  title: '배열과 번호',
  lead: '배열은 같은 크기의 칸이 메모리에 이어져 있는 자료입니다. 시작 주소와 번호만 알면 어느 칸이든 바로 읽습니다.',
  modes: [['one', '한 줄'], ['map', '지도']],
  params: [['i', '번호 Index', 0, 9, 1], ['x', '지도의 X', 0, 5, 1], ['y', '지도의 Y', 0, 3, 1]],
  state: { i: 3, x: 2, y: 1 },
  hint: '칸을 누르면 그 칸을 읽습니다',
  size: S => S.mode === 'one' ? [10.4, 4.4] : [12.2, 6.6],
  run(S, at) {
    if (S.mode === 'one') {
      at('head', `배열은 ${BASE}번지에서 시작하고 한 칸은 4바이트입니다.`, {});
      at('addr', `${BASE} + ${S.i} × 4 = ${BASE + S.i * 4}번지입니다.`, { i: S.i });
      at('read', `${BASE + S.i * 4}번지의 값은 ${V[S.i]}입니다.`, { i: S.i, end: true, v: V[S.i] });
    } else {
      const k = S.y * W + S.x;
      at('mhead', '가로 6칸, 세로 4칸인 지도를 한 줄로 이어서 저장했습니다.', {});
      at('index', `${S.y} × 6 + ${S.x} = ${k}번 칸입니다.`, { i: k });
      at('tile', `${k}번 칸의 값은 ${T[k]}입니다.`, { i: k, end: true, v: T[k] });
    }
  },
  draw(p, f, { S }) {
    const on = i => i === f.i ? (f.end ? 'r' : 'a') : '';
    if (S.mode === 'one') {
      V.forEach((v, i) => { const x = .2 + i; p.text(x + .5, .55, i, { col: i === f.i ? 'a' : 'muted', size: .3 }); p.cell(x, .9, v, { on: on(i), size: .46 }); p.text(x + .5, 2.2, BASE + i * 4, { col: i === f.i ? 'a' : 'muted', size: .24, weight: 400, max: .95 }); });
      if (f.i > 0) { p.line([[.25, 2.65], [.25, 3], [.2 + f.i, 3], [.2 + f.i, 2.65]], { col: 'a' }); p.text(.2 + f.i / 2, 3.4, `${f.i}칸, ${f.i * 4}바이트`, { col: 'a', size: .3, halo: true }); }
      return;
    }
    for (let i = 0; i < W * H; i++) {
      const x = i % W, y = Math.floor(i / W), same = f.i !== undefined && y < S.y; p.cell(3.1 + x, .6 + y, T[i], { on: on(i) || (same ? 'b' : ''), size: .4 });
      p.cell(.1 + i * .5, 5.2, T[i], { w: .5, h: .7, gap: .02, on: on(i) || (same ? 'b' : ''), size: .26 }); if (i % W === 0) p.text(.1 + i * .5 + .25, 6.2, i, { col: 'muted', size: .24, weight: 400 });
    }
    for (let x = 0; x < W; x++) p.text(3.6 + x, .3, x, { col: x === S.x ? 'a' : 'muted', size: .26 }); for (let y = 0; y < H; y++) p.text(2.8, 1.1 + y, y, { col: y === S.y ? 'a' : 'muted', size: .26 });
    if (f.i !== undefined) p.text(.1 + f.i * .5 + .25, 4.95, f.i, { col: 'a', size: .28 });
  },
  paint(S, x, y, first) { if (S.mode === 'one') { const i = Math.floor(x - .2); if (y > .8 && y < 2.4 && i >= 0 && i < 10) S.i = i; } else { const X = Math.floor(x - 3.1), Y = Math.floor(y - .6), k = Math.floor((x - .1) * 2); if (X >= 0 && X < W && Y >= 0 && Y < H) { S.x = X; S.y = Y; } else if (y > 5 && y < 6 && k >= 0 && k < 24) { S.x = k % W; S.y = Math.floor(k / W); } } },
  calc: (S, f) => `<div class="big">${f.end ? `값 ${f.v}` : '값을 읽기 전'}</div>${S.mode === 'one' ? row('번호', S.i) + row('주소', `${BASE} + ${S.i} × 4 = ${BASE + S.i * 4}`) : row('자리', `(${S.x}, ${S.y})`) + row('번호', `${S.y} × 6 + ${S.x} = ${S.y * W + S.x}`)}`,
  story: [
    { h: '이어진 칸', t: '배열은 칸이 빈틈없이 이어져 있습니다. 번호는 0부터 시작하고, 첫 칸에서 몇 칸 떨어져 있는지를 뜻합니다.', to: { mode: 'one', i: 0, go: 0 }, then: { go: 'end' }, ms: 1600 },
    { h: '주소 계산하기', t: '시작 주소에 번호 × 칸의 크기를 더하면 그 칸의 주소입니다. 앞의 칸을 하나씩 세지 않습니다.', to: { mode: 'one', i: 3, go: 0 }, then: { go: 'addr' }, ms: 1000 },
    { h: '먼 칸도 똑같이', t: '9번 칸도 곱하기 한 번과 더하기 한 번이면 됩니다. 배열이 길어도 읽는 시간은 같습니다.', to: { mode: 'one', i: 3, go: 'end' }, then: { i: 9, go: 'end' }, ms: 1400 },
    { h: '지도를 한 줄로', t: '가로와 세로가 있는 지도도 한 줄로 이어서 저장할 수 있습니다. 번호는 `Y * Width + X`입니다. 위에 있는 줄을 모두 지난 다음 X칸을 더 갑니다.', to: { mode: 'map', x: 2, y: 1, go: 0 }, then: { go: 'index' }, ms: 1200 },
  ],
  why: [
    ['0번부터 세는 이유', '번호를 시작에서 떨어진 칸 수로 보면 주소를 구할 때 1을 빼지 않아도 됩니다. 첫 칸은 0칸 떨어져 있습니다.'],
    ['도는 순서', '지도를 볼 때 Y를 바깥, X를 안쪽 반복문에 두면 메모리에 놓인 순서대로 읽습니다. CPU가 다음 칸을 미리 읽어 두어서 더 빠릅니다.'],
  ],
  uses: [['인벤토리', '몇 번째 칸인지로 아이템을 읽습니다.'], ['타일 지도', '좌표로 번호를 구해서 타일을 읽습니다.'], ['레벨 표', '레벨을 번호로 써서 필요한 경험치를 읽습니다.']],
  mistakes: ['길이가 10인 배열에서 10번 칸을 읽습니다. 마지막 번호는 9입니다.', '`X * Width + Y`처럼 순서를 바꾸어 씁니다. 정사각형이 아닌 지도에서는 엉뚱한 칸이 나옵니다.', 'X가 지도 밖인데 번호만 확인합니다. 옆 줄의 칸을 읽게 됩니다.'],
  missions: [
    { t: '1036번지에 있는 값 읽기', c: (S, f) => S.mode === 'one' && f.end && S.i === 9 },
    { t: '지도에서 13번 칸 읽기', c: (S, f) => S.mode === 'map' && f.end && f.i === 13 },
    { t: '지도의 마지막 칸 읽기', c: (S, f) => S.mode === 'map' && f.end && f.i === 23 },
  ],
  quiz: [
    () => ({ q: '길이가 8인 배열에서 마지막 칸의 번호는?', o: ['7', '8', '0', '9'], a: 0, why: '0번부터 세므로 마지막은 길이보다 1 작습니다.' }),
    () => ({ q: '배열에서 100번 칸을 읽는 시간은?', o: ['1번 칸을 읽는 시간과 같다', '1번 칸의 100배이다', '배열이 길수록 늘어난다', '값의 크기에 따라 다르다'], a: 0, why: '번호로 주소를 바로 계산하므로 어느 칸이든 같습니다.' }),
    () => ({ q: '한 줄로 저장한 지도에서 바로 아래 칸의 번호는?', o: ['지금 번호 + 가로 칸 수', '지금 번호 + 1', '지금 번호 + 세로 칸 수', '지금 번호 × 2'], a: 0, why: '한 줄을 지나면 같은 X의 아래 칸입니다.' }),
    () => { const w = rnd(5, 20), x = rnd(0, w - 1), y = rnd(1, 9); return { q: `가로가 ${w}칸인 지도에서 X가 ${x}, Y가 ${y}인 칸의 번호는?`, n: y * w + x, tol: .01, why: `${y} × ${w} + ${x} = ${y * w + x}입니다.` }; },
    () => { const b = [4, 8, 12, 16][rnd(0, 3)], i = rnd(2, 30); return { q: `배열이 2000번지에서 시작하고 한 칸이 ${b}바이트입니다. ${i}번 칸의 주소는?`, n: 2000 + b * i, tol: .01, why: `2000 + ${i} × ${b} = ${2000 + b * i}입니다.` }; },
  ],
});
