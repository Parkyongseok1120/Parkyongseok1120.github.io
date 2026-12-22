// 글과 그림을 함께 담은 장 하나. 구조 설명은 index.js 에 있다.
import { $, fmt, PN, clamp, pal, alpha, rnd, Cv, View, seg, rng, segHTML, rngHTML, lp, term } from '../engine.js';

const FN3 = {
  sq: { n: 'x²', f: x => x * x, d: x => 2 * x, b: [-3, 3] },
  sin: { n: 'sin x', f: Math.sin, d: Math.cos, b: [-.5, 7] },
  cub: { n: 'x³ − 3x', f: x => x ** 3 - 3 * x, d: x => 3 * x * x - 3, b: [-2.5, 2.5] },
  ss: { n: 'smoothstep', f: x => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); }, d: x => x < 0 || x > 1 ? 0 : 6 * x * (1 - x), b: [-.25, 1.25] },
};
const yr = (f, a, b) => { let lo = Infinity, hi = -Infinity; for (let i = 0; i <= 200; i++) { const y = f(a + (b - a) * i / 200); lo = Math.min(lo, y); hi = Math.max(hi, y); } const p = (hi - lo) * .15 || 1; return [lo - p, hi + p]; };

export default {
  id: 'diff',
  short: '미분',
  title: '미분',
  lead: `미분은 값이 지금 이 순간 얼마나 빠르게 변하는지 구하는 계산입니다. §func에서는 직선의 기울기만 구했는데, 곡선은 위치마다 기울기가 달라서 그 점에 닿는 접선의 기울기로 나타냅니다.`,
  tip: '위 그래프의 점을 끌면 아래에 기울기가 그려집니다',
  viz: `<canvas id="cv-diff"></canvas>`,
  bar: segHTML('diff-fn', Object.entries(FN3).map(([k, v]) => [k, v.n])),
  controls: `${rngHTML('diff-x', '위치 x', -3, 7, .01)}${rngHTML('diff-h', '간격 h', -3, .301, .001, 'b')}`,
  story: [
    { h: '평균 변화율', t: `y = x² 위에서 x가 1인 점과 3인 점을 <b class="cb">직선</b>으로 이으면 기울기가 (9 − 1) ÷ 2 = 4입니다. 두 점 사이에서 y가 평균 얼마나 빨리 늘었는지 나타내는 값입니다.`, to: { fn: 'sq', x: 1, lh: Math.log10(2) } },
    { h: '접선', t: `두 점의 간격 h를 2에서 0.01까지 줄이면 주황색 직선이 점점 돌아가 <b class="cr">접선</b>과 겹칩니다. 이때의 기울기를 그 점의 미분값이라 부르고 f′(x)로 적습니다.`, to: { lh: Math.log10(2) }, then: { lh: -2 } },
    { h: '제곱 함수의 미분', t: `x²에서 두 점을 이은 직선의 기울기를 계산하면 2x + h로 정리됩니다. h를 0에 가깝게 보내면 2x만 남아서, x가 1일 때의 미분값은 2입니다.`, to: { lh: -2 } },
    { h: '기울기가 0인 곳', t: `x³ − 3x는 x가 −1일 때 꼭대기, 1일 때 바닥입니다. 두 곳 모두 접선이 수평이라 아래 그래프 f′이 0을 지나고, 최댓값이나 최솟값을 찾을 때 이 자리를 먼저 확인합니다.`, to: { fn: 'cub', x: -1, lh: -2 }, then: { x: 1 } },
    { h: 'sin의 미분', t: `sin x를 따라가면서 기울기를 기록하면 아래에 cos x가 그려집니다. 출발점에서는 기울기가 1이고 꼭대기에서는 0인데, 같은 x에서 cos 값과 같습니다.`, to: { fn: 'sin', x: 0, lh: -2 }, then: { x: 6.28 } },
    { h: 'smoothstep의 미분', t: `§func에서 본 smoothstep을 미분하면 6x(1 − x)이고 x가 0과 1일 때 모두 0입니다. 출발할 때와 도착할 때 속도가 0이라서 움직임이 갑자기 시작하거나 끊기지 않습니다.`, to: { fn: 'ss', x: 0, lh: -2 }, then: { x: 1 } },
  ],
  why: [
    ['h를 0으로 두지 않는 이유', `h가 정확히 0이면 두 점이 같아져 0 ÷ 0이 됩니다. 0에 한없이 가까워질 때 기울기가 다가가는 값을 미분값으로 정합니다.`],
    ['자주 쓰는 미분', `xⁿ은 n xⁿ⁻¹, sin x는 cos x, cos x는 −sin x가 되고 상수는 0이 됩니다. 더해진 식은 항마다 따로 미분해서 더합니다.`],
    ['위치, 속도, 가속도', `위치를 시간으로 미분하면 속도이고, 속도를 한 번 더 미분하면 가속도입니다. §motion에서는 이 관계를 거꾸로 써서 가속도에서 위치를 구합니다.`],
  ],
  uses: [
    ['프레임 사이의 속도', `(position - prevPosition) / dt`],
    ['지형의 법선', `높이 함수를 x와 y로 각각 미분한 기울기`],
    ['셰이더의 밉맵 선택', `ddx(uv), ddy(uv)`],
    ['커브의 접선', `FRichCurve의 도착 접선과 출발 접선`],
  ],
  mistakes: [
    `수치 미분에서 h를 너무 작게 잡으면 거의 같은 두 수를 빼면서 유효 숫자가 사라집니다. float에서는 0.001에서 0.01 정도가 무난합니다.`,
    `미분값이 0인 곳을 무조건 최댓값으로 보면 안 됩니다. 바닥이거나 잠깐 평평해지는 곳일 수도 있습니다.`,
    `프레임마다 속도를 (현재 − 이전) ÷ dt로 구하면 dt가 작을수록 위치의 떨림이 크게 나타나므로 값을 부드럽게 다듬어 씁니다.`,
  ],
  missions: [
    { t: `간격 h를 0.01 이하로 줄여 두 직선을 겹치기`, c: S => 10 ** S.lh <= .0101 },
    { t: `x³ − 3x에서 접선이 수평인 곳 찾기`, c: S => S.fn === 'cub' && Math.abs(FN3.cub.d(S.x)) < .06 },
    { t: `sin x에서 기울기가 1인 곳 찾기`, c: S => S.fn === 'sin' && Math.cos(S.x) > .995 },
    { t: `smoothstep의 양 끝에서 기울기가 0인지 보기`, c: S => S.fn === 'ss' && (Math.abs(S.x) < .02 || Math.abs(S.x - 1) < .02) },
  ],
  state: { fn: 'sq', x: 1, lh: Math.log10(2) },
  // 재생 막대가 움직일 값. v 는 재생을 시작할 때의 값이고 u 는 0에서 1까지의 진행률이다
  play: S => { const [a, b] = FN3[S.fn].b; return { ms: 2800, at: (u, v) => ({ x: lp(v.x - a > (b - a) / 3 ? a : b, v.x, u) }) }; },
  init(ch) {
    const S = ch.S, cv = ch.cv = new Cv($('#cv-diff'), () => draw());
    const top = new View(cv, (w, h) => [0, 0, w, h * .62], [-3, 3, -1, 9], false), bot = new View(cv, (w, h) => [0, h * .62, w, h * .38], [-3, 3, -1, 1], false);
    cv.handles = [{ v: top, snap: .05, get: () => [S.x, FN3[S.fn].f(S.x)], set: x => { const [a, b] = FN3[S.fn].b; S.x = clamp(x, a, b); ch.up(); } }];
    function draw() {
      const F = FN3[S.fn], [a, b] = F.b, h = 10 ** S.lh, x = S.x, y = F.f(x), m = F.d(x), x2 = x + h, ms = (F.f(x2) - y) / h;
      top.fit([a, b, ...yr(F.f, a, b)]); top.grid(); top.label(`f(x) = ${F.n}`);
      top.clip(() => {
        top.curve(F.f, pal.a, 3.5);
        top.line([x - 10, y - 10 * m], [x + 10, y + 10 * m], pal.r, 2.5);
        top.line([x - 10, y - 10 * ms], [x + 10, y + 10 * ms], pal.b, 2, [7, 5]);
        top.line([x, y], [x2, y], alpha(pal.ink, .5), 1.5, [3, 3]); top.line([x2, y], [x2, F.f(x2)], alpha(pal.ink, .5), 1.5, [3, 3]);
        top.dot([x2, F.f(x2)], pal.b, 6); top.dot([x, y], pal.ink, 8);
        top.text([x, y], `기울기 ${fmt(m, 3)}`, pal.r, 10, 22, 13);
      });
      bot.fit([a, b, ...yr(F.d, a, b)]); bot.grid(); bot.label('f′(x)', pal.r);
      bot.clip(() => { bot.curve(F.d, alpha(pal.r, .3), 2); bot.curve(F.d, pal.r, 3.5, a, x); bot.dot([x, m], pal.r, 7); });
      const c = cv.c; c.strokeStyle = pal.grid2; c.lineWidth = 1; c.beginPath(); c.moveTo(0, cv.h * .62); c.lineTo(cv.w, cv.h * .62); c.stroke();
    }
    ch.ui = [seg('diff-fn', () => S.fn, v => { S.fn = v; const [a, b] = FN3[v].b; S.x = clamp(S.x, a, b); ch.up(); }),
    rng('diff-x', () => +S.x.toFixed(2), v => { const [a, b] = FN3[S.fn].b; S.x = clamp(v, a, b); ch.up(); }),
    rng('diff-h', () => +S.lh.toFixed(3), v => { S.lh = v; ch.up(); }, v => fmt(10 ** v, v > -1 ? 2 : 4))];
    ch.calc = () => {
      const F = FN3[S.fn], [a, b] = F.b, h = 10 ** S.lh, x = S.x = clamp(S.x, a, b), y = F.f(x), y2 = F.f(x + h), ms = (y2 - y) / h, m = F.d(x);
      $('#diff-x').min = a; $('#diff-x').max = b;
      return `<p class="fml">(f(x + h) − f(x)) ÷ h</p><div>(${fmt(y2, 4)} − ${PN(y, 4)}) ÷ ${fmt(h, 4)}</div><div class="big cb">${fmt(ms, 4)}</div>
        <div>접선의 기울기 f′(${fmt(x, 2)})</div><div class="big cr">${fmt(m, 4)}</div><div>차이 ${fmt(Math.abs(ms - m), 5)}</div>
        ${S.fn === 'sq' ? `<div>2x + h = ${fmt(2 * x + h, 4)}</div>` : S.fn === 'sin' ? `<div>cos ${fmt(x, 2)} = ${fmt(Math.cos(x), 4)}</div>` : S.fn === 'cub' ? `<div>3x² − 3 = ${fmt(m, 4)}</div>` : `<div>6x(1 − x) = ${fmt(m, 4)}</div>`}`;
    };
  },
  quiz: [
    () => ({ q: 'f′(x)가 그래프에서 나타내는 값은?', o: ['그 점에서 접선의 기울기', '그래프 아래의 넓이', '그 점의 높이', '그래프의 최댓값'], a: 0, why: '두 점의 간격을 0에 가깝게 줄였을 때 두 점을 이은 직선의 기울기입니다.' }),
    () => ({ q: 'f′(x)가 0인 곳에서 확인할 것은?', o: ['꼭대기나 바닥인지', '그래프가 끊기는지', '함숫값이 0인지', '넓이가 0인지'], a: 0, why: '접선이 수평이라 늘다가 줄거나 줄다가 늘어나는 곳일 수 있습니다.' }),
    () => ({ q: '위치를 시간으로 미분한 값은?', o: ['속도', '가속도', '이동 거리', '운동량'], a: 0, why: '위치가 변하는 빠르기가 속도이고, 속도가 변하는 빠르기가 가속도입니다.' }),
    () => ({ q: 'float으로 수치 미분을 할 때 h를 1e-12처럼 아주 작게 잡으면?', o: ['반올림 오차 때문에 결과가 부정확해진다', '항상 더 정확해진다', '결과가 언제나 정확하다', '달라지는 것이 없다'], a: 0, why: '거의 같은 두 수를 빼면 남는 유효 숫자가 거의 없습니다.' }),
    () => { const a = rnd(1, 4), b = rnd(-5, 5), x = rnd(-3, 3); return { q: `f(x) = ${term(a, 'x²', true)}${term(b, 'x')}일 때 f′(${x})의 값은?`, n: 2 * a * x + b, tol: .001, why: `f′(x) = ${2 * a}x${term(b)}이므로 ${2 * a} × ${PN(x, 0)}${term(b)} = ${2 * a * x + b}` }; },
    () => { const x = rnd(-3, 3) || 2; return { q: `f(x) = x³일 때 x = ${x}에서의 기울기는?`, n: 3 * x * x, tol: .001, why: `x³을 미분하면 3x²이므로 3 × ${x * x} = ${3 * x * x}` }; },
  ],
};
