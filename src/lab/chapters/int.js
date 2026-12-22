// 글과 그림을 함께 담은 장 하나. 구조 설명은 index.js 에 있다.
import { $, TAU, fmt, clamp, pal, alpha, rnd, Cv, View, seg, rng, segHTML, rngHTML, lp } from '../engine.js';

const FN4 = {
  vs: { n: '1 + sin x', f: x => 1 + Math.sin(x), F: x => x - Math.cos(x), b: [0, 7] },
  sq: { n: 'x²', f: x => x * x, F: x => x ** 3 / 3, b: [0, 3.2] },
  rt: { n: '√x', f: x => Math.sqrt(Math.max(0, x)), F: x => 2 / 3 * Math.max(0, x) ** 1.5, b: [0, 6.5] },
};
const riemann = (f, a, b, n, m) => { const dx = (b - a) / n; let s = 0; for (let i = 0; i < n; i++) { const x = a + i * dx; s += m === 'left' ? f(x) : m === 'mid' ? f(x + dx / 2) : (f(x) + f(x + dx)) / 2; } return s * dx; };
const yr = (f, a, b) => { let lo = Infinity, hi = -Infinity; for (let i = 0; i <= 200; i++) { const y = f(a + (b - a) * i / 200); lo = Math.min(lo, y); hi = Math.max(hi, y); } const p = (hi - lo) * .15 || 1; return [lo - p, hi + p]; };

export default {
  id: 'int',
  short: '적분',
  title: '적분',
  lead: `적분은 얇게 나눈 조각을 모두 더해 전체 양을 구하는 계산입니다. 그래프에서는 곡선 아래의 넓이이고, 속도를 시간으로 적분하면 움직인 거리가 나옵니다. §mesh에서 메시의 부피를 구하는 방법도 같습니다.`,
  tip: (S) => S.mode === 'area' ? '구간의 양 끝 a와 b를 끌어서 옮길 수 있습니다' : '붉은 부분이 다각형에서 빠진 넓이입니다',
  viz: `<canvas id="cv-int"></canvas>`,
  bar: segHTML('int-mode', [['area', '곡선 아래 넓이'], ['circle', '원과 다각형']]),
  controls: `<div id="int-c1">${segHTML('int-fn', Object.entries(FN4).map(([k, v]) => [k, v.n]))}${segHTML('int-m', [['left', '왼쪽 높이'], ['mid', '가운데 높이'], ['trap', '사다리꼴']])}
    ${rngHTML('int-n', '조각 수 n', 1, 100, 1, 'b')}${rngHTML('int-a', '시작 a', 0, 6, .1)}${rngHTML('int-b', '끝 b', .1, 7, .1)}</div>
    <div id="int-c2">${rngHTML('int-k', '꼭짓점 수 n', 3, 96, 1, 'a')}</div>`,
  story: [
    { h: '넓이와 거리', t: `곡선을 자동차의 속도 1 + sin t로 보면 0초부터 6초까지 움직인 거리가 곡선 아래의 넓이입니다. 속도가 3이고 2초 동안 갔을 때 3 × 2 = 6으로 계산하는 것처럼, 먼저 직사각형 4개로 어림해 봅니다.`, to: { mode: 'area', fn: 'vs', m: 'left', n: 4, a: 0, b: 6 } },
    { h: '조각 늘리기', t: `직사각형을 4개에서 60개로 늘리면 윗변과 곡선 사이의 틈이 줄어 정확한 값에 가까워집니다. 조각을 한없이 얇게 나눴을 때 다가가는 값이 적분입니다.`, to: { n: 4 }, then: { n: 60 } },
    { h: '사다리꼴', t: `조각의 윗변을 곡선의 양 끝에 맞춰 기울이면 6개로도 오차가 크게 줄어듭니다. 넘치는 쪽과 모자란 쪽이 서로 지워지기 때문입니다.`, to: { m: 'trap', n: 6 } },
    { h: '미분과 적분', t: `아래 그래프 F(x)는 a부터 x까지 쌓인 넓이입니다. F가 늘어나는 빠르기는 그 위치의 높이 f(x)와 같아서, F를 미분하면 다시 f가 나옵니다.`, to: { m: 'mid', n: 40 } },
    { h: '원과 다각형', t: `원 안에 정육각형을 그리면 넓이가 원보다 작습니다. 꼭짓점을 48개까지 늘리면 차이가 1%보다 작아지지만, 변이 항상 원의 안쪽을 지나므로 원보다 커지지는 않습니다.`, to: { mode: 'circle', k: 6 }, then: { k: 48 } },
    { h: '메시로 이어지는 오차', t: `3D에서 구를 삼각형으로 만들 때도 면이 표면의 안쪽을 지나서 부피가 이론값보다 작습니다. §mesh에서 이 차이를 숫자로 확인합니다.`, to: { k: 12 } },
  ],
  why: [
    ['오차가 줄어드는 속도', `왼쪽 높이로 계산하면 조각을 2배로 늘렸을 때 오차가 절반이 되고, 가운데 높이나 사다리꼴은 4분의 1이 됩니다.`],
    ['정확한 값을 구하는 방법', `미분해서 f가 되는 함수 F를 찾으면 F(b) − F(a)로 바로 계산합니다. x²이라면 F는 x³ ÷ 3입니다.`],
    ['프레임마다 하는 적분', `Position += Velocity * DeltaTime은 매 프레임의 속도를 높이로, 프레임 시간을 폭으로 하는 직사각형을 하나씩 더하는 계산입니다.`],
  ],
  uses: [
    ['프레임마다 위치 갱신', `Position += Velocity * DeltaTime`],
    ['지속 피해의 총량', `초당 피해량을 시간으로 적분`],
    ['메시의 부피와 무게중심', `삼각형마다 만든 사면체를 모두 더함`],
    ['조명 계산', `여러 방향에서 뽑은 빛의 평균`],
  ],
  mistakes: [
    `조각 수만 늘리면 충분하다고 보기 쉽지만, 같은 조각 수에서도 계산 방법에 따라 오차가 크게 달라집니다.`,
    `프레임 시간이 길어지면 조각이 두꺼워져 이동 거리의 오차도 커집니다.`,
    `초당 값에 DeltaTime을 곱하지 않으면 프레임 수에 따라 총량이 달라집니다.`,
  ],
  missions: [
    { t: `왼쪽 높이로 오차를 1%보다 작게 만들기`, c: S => S.mode === 'area' && S.m === 'left' && S.err < 1 },
    { t: `사다리꼴로 오차를 0.1%보다 작게 만들기`, c: S => S.mode === 'area' && S.m === 'trap' && S.err < .1 },
    { t: `다각형의 오차가 1%보다 작아지는 가장 작은 n 찾기`, c: S => S.mode === 'circle' && S.k === 26 },
    { t: `함수를 √x로 바꿔 넓이 구하기`, c: S => S.mode === 'area' && S.fn === 'rt' },
  ],
  state: { mode: 'area', fn: 'vs', m: 'left', n: 4, a: 0, b: 6, k: 6, err: 100 },
  // 재생 막대가 움직일 값. v 는 재생을 시작할 때의 값이고 u 는 0에서 1까지의 진행률이다
  play: S => S.mode === 'area' ? { ms: 2800, at: (u, v) => ({ n: Math.round(lp(v.n > 2 ? 1 : 30, v.n, u)) }) } : { ms: 2800, at: (u, v) => ({ k: Math.round(lp(v.k > 4 ? 3 : 40, v.k, u)) }) },
  init(ch) {
    const S = ch.S, cv = ch.cv = new Cv($('#cv-int'), () => draw());
    const top = new View(cv, (w, h) => [0, 0, w, h * .64], [0, 7, -.3, 2.3], false), bot = new View(cv, (w, h) => [0, h * .64, w, h * .36], [0, 7, 0, 1], false);
    const cir = new View(cv, (w, h) => [0, 0, w, h], [-1.15, 1.15, -1.15, 1.15]);
    cv.handles = [{ v: top, snap: .1, get: () => S.mode === 'area' ? [S.a, 0] : null, set: x => { S.a = clamp(x, FN4[S.fn].b[0], S.b - .1); ch.up(); } },
    { v: top, snap: .1, get: () => S.mode === 'area' ? [S.b, 0] : null, set: x => { S.b = clamp(x, S.a + .1, FN4[S.fn].b[1]); ch.up(); } }];
    function draw() {
      if (S.mode === 'area') {
        const F = FN4[S.fn], [d0, d1] = F.b, n = Math.round(S.n), dx = (S.b - S.a) / n;
        top.fit([d0 - .1, d1, ...yr(F.f, d0, d1).map((v, i) => i ? v : Math.min(v, -.2))]); top.grid({ xl: 'x' }); top.label(`f(x) = ${F.n}`);
        top.clip(() => {
          for (let i = 0; i < n; i++) {
            const x = S.a + i * dx; let pts;
            if (S.m === 'trap') pts = [[x, 0], [x, F.f(x)], [x + dx, F.f(x + dx)], [x + dx, 0]];
            else { const hgt = S.m === 'left' ? F.f(x) : F.f(x + dx / 2); pts = [[x, 0], [x, hgt], [x + dx, hgt], [x + dx, 0]]; }
            top.poly(pts, alpha(pal.b, .22), alpha(pal.b, .8), 1);
          }
          top.curve(F.f, pal.a, 3.5);
          top.line([S.a, 0], [S.a, F.f(S.a)], pal.ink, 2); top.line([S.b, 0], [S.b, F.f(S.b)], pal.ink, 2);
          top.dot([S.a, 0], pal.ink, 7); top.dot([S.b, 0], pal.ink, 7); top.text([S.a, 0], 'a', pal.ink, -4, 20); top.text([S.b, 0], 'b', pal.ink, -4, 20);
        });
        const G = x => F.F(x) - F.F(S.a);
        bot.fit([d0 - .1, d1, ...yr(G, d0, d1)]); bot.grid(); bot.label('F(x), a부터 쌓인 넓이', pal.r);
        bot.clip(() => { bot.curve(G, alpha(pal.r, .25), 2); bot.curve(G, pal.r, 3.5, S.a, S.b); bot.dot([S.b, G(S.b)], pal.r, 7); bot.text([S.b, G(S.b)], fmt(G(S.b), 3), pal.r); });
      } else {
        const k = Math.round(S.k); cir.fit(); cir.grid({ labels: false });
        cir.poly(Array.from({ length: 120 }, (_, i) => [Math.cos(i / 120 * TAU), Math.sin(i / 120 * TAU)]), alpha(pal.bad, .12), pal.bad, 2);
        const pg = Array.from({ length: k }, (_, i) => [Math.cos(i / k * TAU), Math.sin(i / k * TAU)]);
        pg.forEach((p, i) => cir.line([0, 0], p, alpha(pal.a, .35), 1));
        cir.poly(pg, alpha(pal.a, .25), pal.a, 2.5);
        cir.text([0, -1.15], '', pal.bad, 0, 0, 13, 'center');
      }
    }
    ch.ui = [seg('int-mode', () => S.mode, v => { S.mode = v; ch.up(); }), seg('int-fn', () => S.fn, v => { S.fn = v; const [a, b] = FN4[v].b; S.a = clamp(S.a, a, b - .5); S.b = clamp(S.b, S.a + .1, b); ch.up(); }), seg('int-m', () => S.m, v => { S.m = v; ch.up(); }),
    rng('int-n', () => Math.round(S.n), v => { S.n = v; ch.up(); }), rng('int-a', () => +S.a.toFixed(1), v => { S.a = Math.min(v, S.b - .1); ch.up(); }), rng('int-b', () => +S.b.toFixed(1), v => { S.b = Math.max(v, S.a + .1); ch.up(); }),
    rng('int-k', () => Math.round(S.k), v => { S.k = v; ch.up(); })];
    ch.calc = () => {
      $('#int-c1').hidden = S.mode !== 'area'; $('#int-c2').hidden = S.mode !== 'circle';
      if (S.mode === 'area') {
        const F = FN4[S.fn], n = Math.round(S.n), ex = F.F(S.b) - F.F(S.a), er = m => Math.abs(riemann(F.f, S.a, S.b, n, m) - ex) / Math.abs(ex) * 100, ap = riemann(F.f, S.a, S.b, n, S.m); S.err = er(S.m);
        return `<p class="fml">조각 폭 (b − a) ÷ n</p><div>(${fmt(S.b, 2)} − ${fmt(S.a, 2)}) ÷ ${n} = ${fmt((S.b - S.a) / n, 4)}</div><div>조각 ${n}개의 합</div><div class="big cb">${fmt(ap, 4)}</div>
          <div>정확한 값 F(b) − F(a) = <b class="cr">${fmt(ex, 4)}</b></div><div>오차 <b class="${S.err < 1 ? 'ok' : 'bad'}">${fmt(S.err, 3)}%</b></div>
          <div>왼쪽 ${fmt(er('left'), 3)}%, 가운데 ${fmt(er('mid'), 3)}%, 사다리꼴 ${fmt(er('trap'), 3)}%</div>`;
      }
      const k = Math.round(S.k), A = k / 2 * Math.sin(TAU / k), e = (1 - A / Math.PI) * 100;
      return `<p class="fml">n ÷ 2 × r² × sin(2π ÷ n)</p><div>${k} ÷ 2 × sin ${fmt(TAU / k, 4)}, r은 1</div><div class="big ca">${fmt(A, 5)}</div><div>원의 넓이 π = ${fmt(Math.PI, 5)}</div><div>빠진 넓이 <b class="${e < 1 ? 'ok' : 'bad'}">${fmt(e, 3)}%</b></div>`;
    };
  },
  quiz: [
    () => ({ q: '적분이 그래프에서 나타내는 값은?', o: ['곡선 아래의 넓이', '접선의 기울기', '곡선의 최댓값', '가로축과 만나는 점'], a: 0, why: '얇은 조각의 넓이를 모두 더한 값입니다.' }),
    () => ({ q: 'Position += Velocity * DeltaTime과 같은 계산은?', o: ['직사각형 하나의 넓이를 더하기', '접선의 기울기 구하기', '사다리꼴의 넓이를 빼기', '최댓값 찾기'], a: 0, why: '프레임 시간을 폭으로, 그 프레임의 속도를 높이로 하는 직사각형입니다.' }),
    () => ({ q: '원 안에 그린 정다각형의 넓이는 원과 비교하면?', o: ['항상 작다', '항상 크다', '항상 같다', '꼭짓점이 홀수일 때만 크다'], a: 0, why: '꼭짓점은 원 위에 있고 변은 원의 안쪽을 지납니다.' }),
    () => ({ q: '조각 수가 같을 때 대체로 오차가 가장 큰 방법은?', o: ['왼쪽 높이', '가운데 높이', '사다리꼴', '세 방법이 모두 같다'], a: 0, why: '가운데 높이와 사다리꼴은 넘치는 넓이와 모자란 넓이가 서로 지워집니다.' }),
    () => { const a = rnd(1, 5), T = rnd(2, 6); return { q: `속도가 ${a === 1 ? '' : a}t m/s일 때 0초부터 ${T}초까지 움직인 거리(m)는?`, n: a * T * T / 2, tol: .01, why: `그래프 아래가 삼각형이므로 ${T} × ${a * T} ÷ 2 = ${a * T * T / 2}m` }; },
    () => { const b = rnd(2, 6); return { q: `x²을 0부터 ${b}까지 적분한 값은? 소수 둘째 자리까지 적습니다.`, n: b ** 3 / 3, tol: .01, why: `x³ ÷ 3에 ${b}을 넣으면 ${b ** 3} ÷ 3 = ${fmt(b ** 3 / 3, 3)}` }; },
  ],
};
