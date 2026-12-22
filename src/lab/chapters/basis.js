// 글과 그림을 함께 담은 장 하나. 구조 설명은 index.js 에 있다.
import { $, D2R, fmt, PN, hyp, clamp, pal, alpha, rnd, pick, Cv, View, seg, rng, segHTML, rngHTML, smooth, term } from '../engine.js';

const det = S => S.ux * S.vy - S.uy * S.vx;
const near = (a, b, e = 1e-6) => Math.abs(a - b) < e;
/** 지금의 두 벡터를 기저로 썼을 때 점 (px, py)의 좌표 */
const coord = S => { const d = det(S); return near(d, 0) ? null : [(S.px * S.vy - S.py * S.vx) / d, (S.ux * S.py - S.uy * S.px) / d]; };
const GOAL = [4, -1];

export default {
  id: 'basis',
  short: '선형결합과 기저',
  title: '선형결합과 기저',
  lead: `벡터 여러 개에 숫자를 곱해서 더하는 계산이 선형결합이고, 그 계산만으로 공간의 모든 위치를 딱 한 가지 방법으로 나타낼 수 있는 벡터 묶음이 기저입니다. 좌표 (3, 2)도 x축의 단위벡터를 3번, y축의 단위벡터를 2번 더하라는 뜻이라서, 기저가 달라지면 같은 위치의 좌표도 달라집니다.`,
  tip: S => S.mode === 'mix' ? '두 벡터의 끝을 끌어서 옮길 수 있습니다' : '두 벡터의 끝과 점 P를 끌어서 옮길 수 있습니다',
  viz: `<canvas id="cv-ba"></canvas>`,
  bar: segHTML('ba-mode', [['mix', '선형결합'], ['chg', '기저 바꾸기']]),
  controls: `<div id="ba-c1">${rngHTML('ba-a', 'u의 배수 a', -3, 3, .1, 'xc')}${rngHTML('ba-b', 'v의 배수 b', -3, 3, .1, 'yc')}</div>
    <div id="ba-c2">${rngHTML('ba-px', 'P의 x', -6, 6, .5, 'b')}${rngHTML('ba-py', 'P의 y', -4, 4, .5, 'b')}</div>
    ${rngHTML('ba-rot', '두 벡터 돌리기', -180, 180, 1)}`,
  story: [
    { h: '선형결합', t: `<b class="cx">u</b>를 2번, <b class="cy">v</b>를 1번 더하면 주황색 점에 도착합니다. 이렇게 벡터마다 숫자를 곱해서 모두 더한 au + bv를 u와 v의 선형결합이라고 합니다.`, to: { mode: 'mix', ux: 2, uy: 0.5, vx: -0.5, vy: 1.5, a: 0, b: 0 }, then: { a: 2, b: 1 } },
    { h: '평면 채우기', t: `a와 b를 바꾸면 주황색 점이 평면 어디로든 갈 수 있습니다. 옅은 격자가 a와 b가 정수일 때 도착하는 자리이고, 평면의 모든 점은 이 격자 위나 격자 칸 사이에 있습니다.`, to: { a: -1.5, b: 1.5 }, then: { a: 1.5, b: -1 } },
    { h: '평행한 두 벡터', t: `v가 u와 같은 방향이면 아무리 섞어도 한 직선을 벗어나지 못합니다. 한 벡터를 다른 벡터의 몇 배로 쓸 수 있는 상태를 선형종속이라 하고, 이때는 평면의 기저가 될 수 없습니다.`, to: { ux: 2, uy: 1, a: 1, b: 1 }, then: { vx: -1, vy: -.5 } },
    { h: '기저와 좌표', t: `점 P는 그대로 있고 기저만 바꿔 봅니다. 가로축과 세로축으로 읽으면 (3, 3)이지만, u와 v로 읽으면 u를 2번, v를 1번 더한 자리라서 좌표가 (2, 1)입니다.`, to: { mode: 'chg', ux: 2, uy: 1, vx: -1, vy: 1, px: 3, py: 3 } },
    { h: '직교 기저', t: `두 벡터의 길이가 1이고 서로 수직이면 정규직교 기저입니다. 이때는 연립방정식을 풀지 않고 P와 u, P와 v를 내적하기만 해도 좌표가 나옵니다.`, to: { ux: 1, uy: 0, vx: 0, vy: 1, px: 3, py: 2 }, then: { rot: 30 } },
    { h: '로컬 좌표', t: `캐릭터의 앞과 오른쪽 방향도 길이가 1이고 서로 수직이라 기저로 쓸 수 있습니다. 적까지의 벡터를 두 방향과 내적하면 앞으로 몇 m, 옆으로 몇 m 떨어졌는지 바로 나옵니다.`, to: { rot: 60, px: 1, py: 3.5 } },
  ],
  why: [
    ['기저가 되는 조건', `서로 선형종속이 아니고, 개수가 공간의 차원과 같으면 됩니다. 평면에서는 평행하지 않은 벡터 2개, 3D 공간에서는 한 평면에 함께 놓이지 않는 벡터 3개가 기저입니다.`],
    ['좌표를 구하는 계산', `au + bv = P를 만족하는 a와 b를 찾는 일이라서 u와 v를 열로 적은 행렬의 역행렬을 P에 곱하면 됩니다. §inverse에서 이 계산을 다룹니다.`],
    ['내적으로 좌표가 나오는 이유', `P = au + bv의 양쪽을 u와 내적하면 a(u · u) + b(v · u)가 됩니다. 길이가 1이면 u · u가 1이고 수직이면 v · u가 0이라서 a만 남습니다.`],
    ['기저벡터의 길이', `평행하지 않으면 길이가 달라도 기저입니다. 좌표의 숫자가 그만큼 커질 뿐인데, 거리를 바로 읽으려면 길이를 1로 맞추는 편이 좋습니다.`],
  ],
  uses: [
    ['적이 앞쪽으로 얼마나 떨어졌는지', 'Dot(Enemy - Me, Forward)'],
    ['월드 방향을 로컬 방향으로', 'Transform.InverseTransformVectorNoScale(Dir)'],
    ['노멀 맵', '탄젠트, 바이탄젠트, 법선을 기저로 삼아 법선 방향을 저장'],
    ['경사면 이동', '경사면의 앞 방향과 옆 방향을 기저로 삼아 입력을 옮김'],
  ],
  mistakes: [
    '기저가 수직이 아닌데 내적으로 좌표를 구하면 다른 값이 나옵니다. 이때는 역행렬을 써야 합니다.',
    '크기가 1이 아닌 방향으로 내적하면 거리에 그 크기가 곱해져서 나옵니다.',
    '부모에 스케일이 있으면 자식의 축 길이가 1이 아닐 수 있어 방향만 필요할 때는 다시 정규화합니다.',
  ],
  missions: [
    { t: 'a와 b만 바꿔 주황색 점을 초록색 목표에 놓기', c: S => S.mode === 'mix' && !near(det(S), 0) && Math.abs(S.a * S.ux + S.b * S.vx - GOAL[0]) < .16 && Math.abs(S.a * S.uy + S.b * S.vy - GOAL[1]) < .16 },
    { t: '두 벡터를 평행하게 만들기', c: S => near(det(S), 0) },
    { t: '기저 바꾸기에서 P의 좌표를 (1, 1)로 만들기', c: S => { const q = S.mode === 'chg' && coord(S); return !!q && near(q[0], 1, .01) && near(q[1], 1, .01); } },
    { t: '원래 축과 다른 정규직교 기저 만들기', c: S => S.mode === 'chg' && near(hyp(S.ux, S.uy), 1, .01) && near(hyp(S.vx, S.vy), 1, .01) && near(S.ux * S.vx + S.uy * S.vy, 0, .01) && !near(S.ux, 1, .01) },
  ],
  state: { mode: 'mix', ux: 2, uy: .5, vx: -.5, vy: 1.5, a: 2, b: 1, px: 3, py: 3 },
  // 재생 막대가 움직일 값. v 는 재생을 시작할 때의 값이고 u 는 0에서 1까지의 진행률이다
  play: S => {
    if (S.mode === 'mix') return { ms: 2600, lin: true, at: (u, v) => ({ a: v.a * smooth(u * 2), b: v.b * smooth(u * 2 - 1) }) };
    if (!coord(S)) return null;
    return { ms: 2600, lin: true, at: (u, v) => { const [p, q] = coord({ ...S, px: v.px, py: v.py }), m = p * smooth(u * 2), n = q * smooth(u * 2 - 1); return { px: m * S.ux + n * S.vx, py: m * S.uy + n * S.vy }; } };
  },
  init(ch) {
    const S = ch.S, cv = ch.cv = new Cv($('#cv-ba'), () => draw()), v = new View(cv, (w, h) => [0, 0, w, h], [-6, 6, -4.2, 4.2]);
    // u의 각도를 바꾸면 두 벡터가 함께 돈다
    Object.setPrototypeOf(S, Object.defineProperty({}, 'rot', {
      configurable: true, get: () => Math.atan2(S.uy, S.ux) / D2R,
      set: x => { const r = (x - Math.atan2(S.uy, S.ux) / D2R) * D2R, c = Math.cos(r), s = Math.sin(r); [S.ux, S.uy, S.vx, S.vy] = [S.ux * c - S.uy * s, S.ux * s + S.uy * c, S.vx * c - S.vy * s, S.vx * s + S.vy * c]; },
    }));
    const P = () => S.mode === 'mix' ? [S.a * S.ux + S.b * S.vx, S.a * S.uy + S.b * S.vy] : [S.px, S.py];
    const lim = (x, y) => [clamp(x, -5, 5), clamp(y, -4, 4)];
    cv.handles = [
      { v, snap: .5, get: () => S.mode === 'chg' ? P() : null, set: (x, y) => { [S.px, S.py] = lim(x, y); ch.up(); } },
      { v, snap: .5, get: () => [S.ux, S.uy], set: (x, y) => { if (hyp(x, y) > .2) { [S.ux, S.uy] = lim(x, y); ch.up(); } } },
      { v, snap: .5, get: () => [S.vx, S.vy], set: (x, y) => { if (hyp(x, y) > .2) { [S.vx, S.vy] = lim(x, y); ch.up(); } } },
    ];
    function draw() {
      v.fit(); v.grid({ labels: S.mode === 'chg' });
      const u = [S.ux, S.uy], w = [S.vx, S.vy], flat = near(det(S), 0), at = (a, b) => [a * u[0] + b * w[0], a * u[1] + b * w[1]], p = P();
      v.clip(() => {
        if (flat) { const k = 20 / hyp(...u); v.line([-u[0] * k, -u[1] * k], [u[0] * k, u[1] * k], alpha(pal.bad, .55), 6); }
        else for (let i = -14; i <= 14; i++) { v.line(at(i, -14), at(i, 14), alpha(pal.yc, i ? .22 : .5), 1); v.line(at(-14, i), at(14, i), alpha(pal.xc, i ? .22 : .5), 1); }
        const q = S.mode === 'mix' ? [S.a, S.b] : coord(S);
        if (S.mode === 'mix') { v.dot(GOAL, pal.r, 9); v.text(GOAL, '목표', pal.r, 12, 5, 13); }
        if (q) { const m = at(q[0], 0); v.line([0, 0], m, alpha(pal.xc, .5), 9); v.line(m, p, alpha(pal.yc, .5), 9); }
        v.arrow([0, 0], u, pal.xc, 3.5, 'u'); v.arrow([0, 0], w, pal.yc, 3.5, 'v');
        if (S.mode === 'chg') v.line([0, 0], p, alpha(pal.ink, .5), 1.5, [5, 5]);
        v.dot(p, pal.b, 9);
        v.text(p, S.mode === 'mix' ? `(${fmt(p[0], 2)}, ${fmt(p[1], 2)})` : q ? `P, 새 좌표 (${fmt(q[0], 2)}, ${fmt(q[1], 2)})` : 'P', pal.b, 12, -12);
      });
    }
    ch.ui = [seg('ba-mode', () => S.mode, x => { S.mode = x; ch.up(); }),
      ...['a', 'b'].map(k => rng('ba-' + k, () => +S[k].toFixed(1), x => { S[k] = x; ch.up(); })),
      ...['px', 'py'].map(k => rng('ba-' + k, () => +S[k].toFixed(1), x => { S[k] = x; ch.up(); })),
      rng('ba-rot', () => Math.round(S.rot), x => { S.rot = x; ch.up(); }, x => x + '°')];
    ch.calc = () => {
      $('#ba-c1').hidden = S.mode !== 'mix'; $('#ba-c2').hidden = S.mode !== 'chg';
      const u = `(${fmt(S.ux, 2)}, ${fmt(S.uy, 2)})`, w = `(${fmt(S.vx, 2)}, ${fmt(S.vy, 2)})`, d = det(S), p = P(), dep = `<div><b class="bad">두 벡터가 평행해서 기저가 아님</b></div>`;
      if (S.mode === 'mix') return `<p class="fml">a<b class="cx">u</b> + b<b class="cy">v</b></p><div>${fmt(S.a, 2)} × ${u} + ${PN(S.b, 2)} × ${w}</div><div class="big cb">(${fmt(p[0], 2)}, ${fmt(p[1], 2)})</div>${near(d, 0) ? dep : `<div>u와 v가 만드는 칸의 넓이 ${fmt(Math.abs(d), 2)}</div>`}`;
      const q = coord(S); if (!q) return `<p class="fml">a<b class="cx">u</b> + b<b class="cy">v</b> = P</p>${dep}<div>P의 좌표를 하나로 정할 수 없음</div>`;
      const ortho = near(S.ux * S.vx + S.uy * S.vy, 0, 1e-6), unit = near(hyp(S.ux, S.uy), 1, 1e-6) && near(hyp(S.vx, S.vy), 1, 1e-6);
      return `<p class="fml">a<b class="cx">u</b> + b<b class="cy">v</b> = P</p><div>원래 좌표 (${fmt(S.px, 2)}, ${fmt(S.py, 2)})</div><div>새 좌표 (a, b)</div><div class="big cb">(${fmt(q[0], 3)}, ${fmt(q[1], 3)})</div>
        <div>P · u = ${fmt(S.px * S.ux + S.py * S.uy, 3)}, P · v = ${fmt(S.px * S.vx + S.py * S.vy, 3)}</div>
        <div>${ortho && unit ? '<b class="ok">정규직교 기저라 내적과 좌표가 같음</b>' : `길이 ${fmt(hyp(S.ux, S.uy), 2)}와 ${fmt(hyp(S.vx, S.vy), 2)}, ${ortho ? '서로 수직' : '수직이 아님'}`}</div>`;
    };
  },
  quiz: [
    () => ({ q: '평면의 기저가 될 수 있는 두 벡터는?', o: ['(1, 2)와 (3, 1)', '(1, 2)와 (2, 4)', '(1, 2)와 (−1, −2)', '(0, 0)과 (1, 2)'], a: 0, why: '나머지는 한 벡터가 다른 벡터의 몇 배이거나 영벡터라서 한 직선을 벗어나지 못합니다.' }),
    () => ({ q: '벡터의 좌표 (3, 2)가 뜻하는 것은?', o: ['첫째 기저벡터를 3번, 둘째 기저벡터를 2번 더한 것', '원점에서의 거리가 3과 2인 것', '두 기저벡터의 길이가 3과 2인 것', '기울기가 3 ÷ 2인 것'], a: 0, why: '좌표는 기저벡터에 곱할 숫자입니다. 그래서 기저가 바뀌면 숫자도 바뀝니다.' }),
    () => ({ q: '내적만으로 좌표를 구할 수 있는 기저는?', o: ['길이가 1이고 서로 수직인 기저', '길이가 1이면 모든 기저', '서로 수직이면 모든 기저', '모든 기저'], a: 0, why: '수직이면 다른 성분이 사라지고, 길이가 1이면 나눌 필요가 없습니다.' }),
    () => ({ q: '3D 공간의 기저에 필요한 벡터의 수는?', o: ['3개', '2개', '4개', '몇 개든 상관없다'], a: 0, why: '차원과 같은 개수가 필요하고, 세 벡터가 한 평면에 함께 놓이지 않아야 합니다.' }),
    () => { const a = rnd(-3, 3) || 2, b = rnd(-3, 3) || -2, u = pick([[2, 1], [1, 3], [3, -1]]), w = pick([[-1, 1], [0, 2], [1, -2]]); return { q: `u = (${u}), v = (${w})일 때 ${term(a, 'u', true)}${term(b, 'v')}의 x 성분은?`.replaceAll(',', ', '), n: a * u[0] + b * w[0], tol: .001, why: `${a} × ${PN(u[0], 0)} + ${PN(b, 0)} × ${PN(w[0], 0)} = ${a * u[0] + b * w[0]}` }; },
    () => { const x = rnd(-5, 5), y = rnd(-5, 5); return { q: `캐릭터의 앞 방향이 (0.6, 0.8)이고 적까지의 벡터가 (${x}, ${y})일 때, 적은 앞쪽으로 얼마나 떨어져 있을까요?`, n: .6 * x + .8 * y, tol: .01, why: `앞 방향과 내적하면 0.6 × ${PN(x, 0)} + 0.8 × ${PN(y, 0)} = ${fmt(.6 * x + .8 * y, 2)}` }; },
  ],
};
