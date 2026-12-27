// 글과 그림을 함께 담은 장 하나. 구조 설명은 index.js 에 있다.
import { $, D2R, fmt, hyp, clamp, pal, alpha, pick, Cv, View, seg, rng, segHTML, rngHTML, smooth } from '../engine.js';

const sq = x => fmt(x * x, 2), corner = (v, o, s) => v.poly([[o[0], o[1]], [o[0] + s, o[1]], [o[0] + s, o[1] + s], [o[0], o[1] + s]], null, pal.ink, 1.5);
const verdict = d => Math.abs(d) < .05 ? '직각' : d > 0 ? '90°보다 넓음' : '90°보다 좁음';

export default {
  id: 'pytha',
  short: '피타고라스 정리',
  title: '피타고라스 정리',
  lead: `직각삼각형에서 두 변의 길이를 알면 나머지 한 변의 길이를 구할 수 있습니다. 게임에서는 가로와 세로로 떨어진 양으로 거리를 구할 때 씁니다.`,
  tip: '변의 끝에 있는 점을 끌면 길이가 바뀝니다',
  viz: `<canvas id="cv-pt"></canvas>`,
  bar: segHTML('pt-mode', [['square', '정사각형'], ['move', '조각 옮기기'], ['check', '직각 확인']]),
  controls: `<div id="pt-c1">${segHTML('pt-find', [['c', '빗변 c'], ['a', '변 a'], ['b', '변 b']])}</div>
    ${rngHTML('pt-a', '변 a', .5, 5, .5, 'xc')}${rngHTML('pt-b', '변 b', .5, 5, .5, 'yc')}
    <div id="pt-c2">${rngHTML('pt-s', '옮긴 정도', 0, 1, .01)}</div><div id="pt-c3">${rngHTML('pt-ang', '사이의 각도', 20, 160, 1)}</div>`,
  story: [
    { h: '직각삼각형', t: `한 각이 90°인 삼각형입니다. 직각을 사이에 둔 두 변을 a와 b, 직각의 맞은편에 있는 가장 긴 변을 <b class="ca">빗변</b> c라고 부릅니다.`, to: { mode: 'square', find: 'c', a: 4, b: 3 } },
    { h: '정사각형의 넓이', t: `세 변에 정사각형을 하나씩 붙입니다. 작은 두 정사각형의 넓이 16과 9를 더하면 큰 정사각형의 넓이 25와 같습니다. 식으로 적으면 a² + b² = c²입니다.`, to: { mode: 'square', find: 'c', a: 4, b: 3 } },
    { h: '조각을 옮기면', t: `큰 사각형 안에 같은 삼각형 네 개를 놓으면 가운데에 c²이 남습니다. 삼각형을 옮기면 빈 자리가 a²과 b²으로 바뀝니다. 큰 사각형과 삼각형은 그대로이므로 남은 넓이도 같습니다.`, to: { mode: 'move', a: 4, b: 3, s: 0 }, then: { s: 1 } },
    { h: '제곱근', t: `c²이 25라면 c는 제곱해서 25가 되는 수입니다. 이 수를 √25로 적고 제곱근이라고 부릅니다. 그래서 빗변은 c = √(a² + b²)이고, 지금은 5입니다.`, to: { mode: 'square', find: 'c', a: 4, b: 3 } },
    { h: '짧은 변 구하기', t: `빗변과 한 변을 알 때는 빼면 됩니다. b² = c² − a²이므로 b = √(c² − a²)입니다. 길이가 5인 사다리를 벽에서 4만큼 떨어뜨려 세우면 높이 3에 닿습니다.`, to: { mode: 'square', find: 'b', a: 4, b: 3 } },
    { h: '직각인지 확인하기', t: `각도가 90°일 때만 두 값이 같습니다. 각도를 좁히면 c²이 더 작아지고, 넓히면 더 커집니다. 그래서 세 변의 길이만 재도 직각인지 알 수 있습니다.`, to: { mode: 'check', a: 4, b: 3, ang: 90 }, then: { ang: 130 } },
  ],
  why: [
    ['왜 넓이로 생각할까', `길이끼리는 a + b = c가 되지 않습니다. 3과 4를 더하면 7이지만 빗변은 5입니다. 제곱한 값, 즉 넓이로 바꿔야 더한 값이 맞습니다.`],
    ['3, 4, 5를 자주 보는 이유', `세 변이 모두 정수로 떨어지는 가장 작은 직각삼각형입니다. 똑같이 늘린 6, 8, 10과 30, 40, 50도 직각삼각형입니다.`],
    ['직각이 아닐 때', `두 변 사이의 각도를 θ라고 하면 c² = a² + b² − 2ab cos θ입니다. 90°에서는 cos θ가 0이라 뒤의 항이 사라지고 피타고라스 정리만 남습니다. cos은 §trig에서 다룹니다.`],
  ],
  uses: [
    ['두 물체 사이의 거리', `가로로 떨어진 양과 세로로 떨어진 양이 a와 b입니다. §dist에서 이어서 다룹니다.`],
    ['벡터의 크기', `√(x² + y²)`],
    ['경사로의 길이', `√(가로² + 높이²)`],
    ['원 위의 점', `x를 알 때 y = √(r² − x²)`],
  ],
  mistakes: [
    `a + b를 빗변으로 씁니다. 두 변을 따라 돌아가는 길이라서 빗변보다 언제나 깁니다.`,
    `제곱근을 빼먹습니다. a² + b²은 빗변이 아니라 빗변의 제곱입니다.`,
    `짧은 변을 구할 때도 더합니다. 빗변을 알고 있으면 빗변의 제곱에서 빼야 합니다.`,
    `직각이 아닌 삼각형에 그대로 씁니다. 두 변이 90°로 만날 때만 맞습니다.`,
  ],
  missions: [
    { t: `a와 b를 같게 만들어 빗변이 한 변의 약 1.41배인지 보기`, c: S => S.mode === 'square' && S.a === S.b },
    { t: `빗변의 길이를 6 이상으로 만들기`, c: S => S.mode === 'square' && hyp(S.a, S.b) >= 6 },
    { t: `조각을 끝까지 옮겨 a²과 b²을 만들기`, c: S => S.mode === 'move' && S.s > .99 },
    { t: `직각 확인에서 c²을 a² + b²보다 작게 만들기`, c: S => S.mode === 'check' && S.ang < 88 },
  ],
  state: { mode: 'square', find: 'c', a: 4, b: 3, s: 0, ang: 90 },
  // 재생 막대가 움직일 값. v 는 재생을 시작할 때의 값이고 u 는 0에서 1까지의 진행률이다
  play: S => S.mode === 'move' ? { ms: 4200, lin: true, at: u => ({ s: u }) }
    : S.mode === 'check' ? { ms: 4200, at: u => ({ ang: Math.round(30 + 120 * u) }) }
      : { ms: 2600, lin: true, at: (u, v) => ({ a: Math.max(.5, v.a * smooth(u * 2)), b: Math.max(.5, v.b * smooth(u * 2 - 1)) }) },
  init(ch) {
    const S = ch.S, cv = ch.cv = new Cv($('#cv-pt'), () => draw()), all = (w, h) => [0, 0, w, h];
    const v = new View(cv, all, [-5.8, 10.8, -5.8, 10.8]), m = new View(cv, all, [-1, 8, -1, 8]), k = new View(cv, all, [-5.6, 6.4, -4, 5.8]);
    const half = x => clamp(Math.round(x * 2) / 2, .5, 5);
    cv.handles = [
      { v, get: () => S.mode === 'square' ? [S.a, 0] : null, set: x => { S.a = half(x); ch.up(); } },
      { v, get: () => S.mode === 'square' ? [0, S.b] : null, set: (x, y) => { S.b = half(y); ch.up(); } },
      { v: k, snap: 0, get: () => S.mode === 'check' ? [S.b * Math.cos(S.ang * D2R), S.b * Math.sin(S.ang * D2R)] : null, set: (x, y) => { S.ang = clamp(Math.round(Math.atan2(y, x) / D2R), 20, 160); ch.up(); } },
    ];
    function draw() {
      const { a, b } = S, c = hyp(a, b);
      if (S.mode === 'square') {
        v.fit(); v.grid({ labels: false });
        v.poly([[0, 0], [a, 0], [a, -a], [0, -a]], alpha(pal.xc, .2), pal.xc, 2); v.poly([[0, 0], [-b, 0], [-b, b], [0, b]], alpha(pal.yc, .2), pal.yc, 2); v.poly([[a, 0], [a + b, a], [b, a + b], [0, b]], alpha(pal.a, .2), pal.a, 2);
        v.poly([[0, 0], [a, 0], [0, b]], alpha(pal.ink, .14)); corner(v, [0, 0], Math.min(.4, a / 3, b / 3));
        v.line([0, 0], [a, 0], pal.xc, 5); v.line([0, 0], [0, b], pal.yc, 5); v.line([a, 0], [0, b], pal.a, 5);
        const t = (p, s, col, size = 16) => v.text(p, s, col, 0, 6, size, 'center');
        t([a / 2, -a / 2], `a² = ${sq(a)}`, pal.xc); t([-b / 2, b / 2], `b² = ${sq(b)}`, pal.yc); t([(a + b) / 2, (a + b) / 2], `c² = ${sq(c)}`, pal.a);
        v.text([a / 2, 0], `a ${fmt(a, 2)}`, pal.xc, 0, -8, 13, 'center'); v.text([0, b / 2], `b ${fmt(b, 2)}`, pal.yc, 8, 4, 13);
        v.dot([a, 0], pal.xc, 7); v.dot([0, b], pal.yc, 7);
      } else if (S.mode === 'move') {
        const n = a + b, u = i => smooth(S.s * 3 - i), up = a >= b ? 1 : 2, T = [
          [[0, 0], [a, 0], [0, b], [0, 0]], [[n, n], [n, a], [b, n], [-b * u(0), -a * u(0)]],
          [[n, 0], [a, 0], [n, a], [0, b * u(up)]], [[0, n], [b, n], [0, b], [a * u(3 - up), 0]]]; // 앞의 삼각형과 겹치지 않는 쪽을 먼저 옮긴다
        m.fit([-.7, n + .7, -.7, n + .7]);
        m.poly([[0, 0], [n, 0], [n, n], [0, n]], alpha(pal.a, .16), pal.ink, 2);
        T.forEach(([p, q, r, d]) => m.poly([p, q, r].map(x => [x[0] + d[0], x[1] + d[1]]), pal.muted, pal.ink, 1.5));
        const t = (p, s, col) => m.text(p, s, col, 0, 6, 18, 'center');
        if (S.s < .02) t([n / 2, n / 2], `c² = ${sq(c)}`, pal.a);
        if (S.s > .98) { t([a / 2, b + a / 2], `a² = ${sq(a)}`, pal.xc); t([a + b / 2, b / 2], `b² = ${sq(b)}`, pal.yc); }
      } else {
        const th = S.ang * D2R, B = [b * Math.cos(th), b * Math.sin(th)], c2 = a * a + b * b - 2 * a * b * Math.cos(th), L = 10.4 / (a + b) ** 2;
        k.fit(); k.grid({ labels: false });
        k.poly([[0, 0], [a, 0], B], alpha(pal.ink, .12)); k.line([0, 0], [a, 0], pal.xc, 5); k.line([0, 0], B, pal.yc, 5); k.line([a, 0], B, pal.a, 5);
        if (S.ang === 90) corner(k, [0, 0], .35); else k.arc(.7, 0, th, pal.ink, `${S.ang}°`);
        k.text([a / 2, 0], `a ${fmt(a, 2)}`, pal.xc, 0, 18, 13, 'center'); k.text([B[0] / 2, B[1] / 2], `b ${fmt(b, 2)}`, pal.yc, -10, -6, 13, 'right'); k.text([(a + B[0]) / 2, B[1] / 2], `c ${fmt(Math.sqrt(c2), 2)}`, pal.a, 10, -6, 13);
        [[a * a, pal.xc, 0, -1.5], [b * b, pal.yc, a * a, -1.5], [c2, pal.a, 0, -2.7]].forEach(([w, col, x, y]) => k.poly([[-5 + x * L, y], [-5 + (x + w) * L, y], [-5 + (x + w) * L, y - .55], [-5 + x * L, y - .55]], col));
        k.text([-5, -1.5], `a² + b² = ${fmt(a * a + b * b, 2)}`, pal.ink, 0, -6, 13); k.text([-5, -2.7], `c² = ${fmt(c2, 2)}`, pal.ink, 0, -6, 13);
        k.dot(B, pal.yc, 7);
      }
    }
    ch.ui = [seg('pt-mode', () => S.mode, x => { S.mode = x; ch.up(); }), seg('pt-find', () => S.find, x => { S.find = x; ch.up(); }),
      rng('pt-a', () => S.a, x => { S.a = x; ch.up(); }), rng('pt-b', () => S.b, x => { S.b = x; ch.up(); }), rng('pt-s', () => S.s, x => { S.s = x; ch.up(); }, x => Math.round(x * 100) + '%'), rng('pt-ang', () => S.ang, x => { S.ang = x; ch.up(); }, x => x + '°')];
    ch.calc = () => {
      const { a, b } = S, c = hyp(a, b), A = fmt(a, 2), B = fmt(b, 2), C = fmt(c, 3);
      $('#pt-c1').hidden = S.mode !== 'square'; $('#pt-c2').hidden = S.mode !== 'move'; $('#pt-c3').hidden = S.mode !== 'check';
      if (S.mode === 'square') {
        if (S.find === 'c') return `<p class="fml">c = √(a² + b²)</p><div>√(${A}² + ${B}²) = √(${sq(a)} + ${sq(b)}) = √${fmt(c * c, 2)}</div><div class="big ca">${C}</div>`;
        const [x, y, n, col] = S.find === 'a' ? [b, a, 'b', 'cx'] : [a, b, 'a', 'cy'];
        return `<p class="fml">${S.find} = √(c² − ${n}²)</p><div>√(${C}² − ${fmt(x, 2)}²) = √(${fmt(c * c, 2)} − ${sq(x)}) = √${sq(y)}</div><div class="big ${col}">${fmt(y, 2)}</div>`;
      }
      if (S.mode === 'move') return `<div>큰 사각형 (${A} + ${B})² = <b>${fmt((a + b) ** 2, 2)}</b></div><div>삼각형 네 개 4 × ${A} × ${B} ÷ 2 = <b>${fmt(2 * a * b, 2)}</b></div><div>남은 넓이 ${fmt((a + b) ** 2, 2)} − ${fmt(2 * a * b, 2)} = <b class="ca">${fmt(c * c, 2)}</b></div><div>a² + b² = ${sq(a)} + ${sq(b)} = <b>${fmt(c * c, 2)}</b></div>`;
      const c2 = c * c - 2 * a * b * Math.cos(S.ang * D2R), d = c2 - c * c;
      return `<div>a² + b² = ${sq(a)} + ${sq(b)} = <b>${fmt(c * c, 2)}</b></div><div>c² = ${fmt(Math.sqrt(c2), 3)}² = <b class="ca">${fmt(c2, 2)}</b></div><div class="big">${verdict(d)}</div>`;
    };
  },
  quiz: [
    () => { const [a, b, c] = pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15]]); return { q: `직각을 사이에 둔 두 변이 ${a}, ${b}인 직각삼각형의 빗변은?`, n: c, tol: .01, why: `√(${a}² + ${b}²) = √${c * c} = ${c}` }; },
    () => { const [a, b, c] = pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [12, 16, 20]]); return { q: `빗변이 ${c}이고 한 변이 ${a}인 직각삼각형의 나머지 변은?`, n: b, tol: .01, why: `√(${c}² − ${a}²) = √(${c * c} − ${a * a}) = √${b * b} = ${b}` }; },
    () => { const a = pick([1, 2, 3, 5]); return { q: `가로와 세로가 모두 ${a}인 정사각형의 대각선 길이는? (소수 둘째 자리까지)`, n: a * Math.SQRT2, tol: .01, why: `√(${a}² + ${a}²) = √${2 * a * a} ≈ ${fmt(a * Math.SQRT2, 3)}` }; },
    () => ({ q: '세 변이 5, 6, 8인 삼각형에서 가장 긴 변의 맞은편 각도는?', o: ['90°보다 넓다', '정확히 90°이다', '90°보다 좁다', '세 변만으로는 알 수 없다'], a: 0, why: '5² + 6² = 61이고 8² = 64입니다. c²이 더 크면 각도가 90°보다 넓습니다.' }),
    () => ({ q: '직각삼각형의 빗변은 어느 변일까요?', o: ['직각의 맞은편에 있는 변', '바닥에 놓인 변', '직각에 붙은 두 변 가운데 긴 변', '세로로 선 변'], a: 0, why: '빗변은 직각의 맞은편에 있고 세 변 가운데 가장 깁니다. 삼각형을 돌려도 바뀌지 않습니다.' }),
    () => ({ q: 'a² + b²을 계산한 값은 무엇일까요?', o: ['빗변의 제곱', '빗변의 길이', '삼각형의 넓이', '세 변의 합'], a: 0, why: '빗변의 길이는 이 값의 제곱근입니다.' }),
  ],
};
