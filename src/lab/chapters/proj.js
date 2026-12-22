// 글과 그림을 함께 담은 장 하나. 구조 설명은 index.js 에 있다.
import { $, D2R, TAU, fmt, num, clamp, pal, alpha, rnd, pick, Cv, View, seg, rng, segHTML, rngHTML, lp } from '../engine.js';

const FAR = 10000, SEE = 11; // 깊이 그래프의 먼 평면(m), 절두체 그림의 먼 평면
const tanH = S => Math.tan(S.fov * D2R / 2);
/** 32비트 실수에서 d 바로 다음 값까지의 간격 */
const ulp = d => 2 ** (Math.floor(Math.log2(Math.max(d, 1e-30))) - 23);
const depth = S => { const z = 10 ** S.lz, n = S.near, d = FAR / (FAR - n) * (1 - n / z), r = n / z; return { z, d, r, ed: ulp(d) * z * z * (FAR - n) / (FAR * n), er: ulp(r) * z * z / n }; };
const len = m => m >= 1000 ? `${fmt(m / 1000, 2)}km` : m >= 1 ? `${fmt(m, 2)}m` : m >= .01 ? `${fmt(m * 100, 2)}cm` : `${fmt(m * 1000, 3)}mm`;
/** 절두체의 네 면까지의 거리. 양수면 안쪽 */
const planes = S => { const h = S.fov * D2R / 2, y = S.yaw * D2R, f = [Math.cos(y), Math.sin(y)], P = a => [Math.cos(a), Math.sin(a)]; const l = P(y - h + Math.PI / 2), r = P(y + h - Math.PI / 2); return [['가까운 면', f, -1], ['먼 면', [-f[0], -f[1]], SEE], ['왼쪽 면', r, 0], ['오른쪽 면', l, 0]].map(([n, v, d]) => ({ n, v, d })); };
const dist = (p, q) => q.v[0] * (p[0] + 1) + q.v[1] * p[1] + q.d; // 눈은 (-1, 0)
const judge = (S, p, r) => { const D = planes(S).map(q => dist(p, q)); return D.some(x => x < -r) ? 0 : D.some(x => x < r) ? 1 : 2; };
const BALLS = [[2, -1, .5], [4.5, 2.4, .8], [6, -3.2, .7], [7.5, .6, 1], [8.6, 3.4, .5], [3, 3.6, .5], [9.4, -1.6, .6], [1.2, -3.4, .6]];

export default {
  id: 'proj',
  short: '투영과 절두체',
  title: '투영과 절두체',
  lead: `투영은 3D 공간의 점을 화면의 2D 위치로 옮기는 계산입니다. 뷰 공간의 좌표를 거리로 나누기 때문에 멀리 있는 물체가 작게 보이고, 카메라에 보이는 공간은 앞이 잘린 피라미드 모양이 되는데 이 공간을 절두체라고 합니다.`,
  tip: S => S.mode === 'side' ? '두 기둥을 끌어서 앞뒤로 옮길 수 있습니다' : S.mode === 'depth' ? '가로축은 한 칸마다 거리가 10배로 늘어납니다' : '흰 테두리의 원을 끌어서 옮길 수 있습니다',
  viz: `<canvas id="cv-pj"></canvas>`,
  bar: segHTML('pj-mode', [['side', '원근'], ['depth', '깊이 값'], ['cull', '절두체 판정']]),
  controls: `<div id="pj-c0">${rngHTML('pj-fov', '시야각', 20, 120, 1)}</div>
    <div id="pj-c1">${rngHTML('pj-d1', '파란 기둥까지', 1.5, 11, .1, 'a')}${rngHTML('pj-d2', '주황 기둥까지', 1.5, 11, .1, 'b')}</div>
    <div id="pj-c2">${rngHTML('pj-near', '가까운 면', .01, 1, .01)}${rngHTML('pj-lz', '물체까지', 0, 4, .01, 'r')}</div>
    <div id="pj-c3">${rngHTML('pj-yaw', '카메라 yaw', -60, 60, 1)}</div>`,
  story: [
    { h: '거리로 나누기', t: `카메라를 옆에서 본 모습입니다. 높이가 같은 두 기둥의 끝에서 눈까지 선을 이으면 화면 평면과 만나는 자리가 화면에 보이는 크기입니다. 거리가 2배로 멀어지면 화면에서는 절반으로 보입니다.`, to: { mode: 'side', fov: 60, d1: 3, d2: 3 }, then: { d2: 6 } },
    { h: '시야각', t: `시야각을 좁히면 화면에 들어오는 공간이 줄어 같은 물체가 크게 보입니다. 조준할 때 화면을 확대하는 기능이 이 방법을 씁니다. 화면에서의 높이는 높이 ÷ (거리 × tan(시야각 ÷ 2))입니다.`, to: { fov: 60, d1: 4, d2: 8 }, then: { fov: 28 } },
    { h: '동차 좌표', t: `행렬 곱셈은 더하고 곱하기만 해서 거리로 나누는 계산을 담을 수 없습니다. 그래서 투영 행렬은 거리를 w에 넣어 두기만 하고, 그래픽 카드가 마지막에 x, y, z를 w로 나눕니다. §affine의 w가 여기에 쓰입니다.`, to: { fov: 60, d1: 3, d2: 6 } },
    { h: '깊이 값', t: `앞뒤를 가리려고 거리도 0에서 1 사이의 깊이로 바꿔 저장합니다. <b class="ca">가까운 면이 0인 방식</b>에서는 카메라 바로 앞에서 값을 거의 다 써 버려서, 10m만 넘어도 깊이가 0.99를 넘습니다.`, to: { mode: 'depth', near: .1, lz: 0 }, then: { lz: 3 } },
    { h: '뒤집은 깊이', t: `<b class="cb">가까운 면을 1, 먼 곳을 0</b>으로 뒤집은 방식입니다. float는 0에 가까울수록 촘촘해서 먼 곳의 부족한 정밀도를 채워 줍니다. 언리얼은 이 방식에 먼 면을 무한대로 두고 씁니다.`, to: { lz: 3 }, then: { lz: 3.7 } },
    { h: '절두체 판정', t: `절두체의 면마다 안쪽을 향한 법선이 있어서 물체의 중심까지 거리를 내적으로 구합니다. 한 면에서라도 반지름보다 더 바깥이면 <b class="cm">보이지 않는 물체</b>라 그리지 않고 건너뜁니다.`, to: { mode: 'cull', fov: 60, yaw: 0 }, then: { yaw: 28 } },
  ],
  why: [
    ['투영 행렬의 숫자', `x에는 1 ÷ (화면 비율 × tan(시야각 ÷ 2)), y에는 1 ÷ tan(시야각 ÷ 2)를 곱하고 w에는 뷰 공간의 거리를 그대로 넣습니다. 이 식의 시야각은 세로 방향인데, 언리얼 카메라의 FieldOfView는 가로 방향입니다.`],
    ['Z 파이팅', `두 면의 거리 차이가 깊이 값의 간격보다 작으면 어느 쪽이 앞인지 구분하지 못해 픽셀이 번갈아 나타납니다. 가까운 면을 멀리 두거나 깊이를 뒤집으면 줄어듭니다.`],
    ['면까지의 거리', `면의 법선 n과 물체의 중심 p를 내적하고 면의 위치 d를 더하면 부호가 있는 거리가 나옵니다. §vops의 내적에서 본 방향의 길이와 같은 계산입니다.`],
    ['직교 투영', `거리로 나누지 않으면 멀리 있어도 크기가 같습니다. 2D 게임이나 태양 빛의 그림자를 그릴 때 쓰고, w는 항상 1입니다.`],
  ],
  uses: [
    ['화면 위치를 월드 방향으로', 'DeprojectScreenPositionToWorld(X, Y, Pos, Dir)'],
    ['조준 확대', 'Camera->SetFieldOfView(40.f)'],
    ['보이는 물체만 그리기', '엔진이 액터의 경계 구로 절두체를 검사'],
    ['깊이로 만드는 효과', '저장된 깊이를 거리로 되돌려 안개와 외곽선에 사용'],
  ],
  mistakes: [
    '가까운 면을 아주 작게 두면 먼 곳의 깊이 간격이 그만큼 넓어져 Z 파이팅이 생깁니다.',
    '카메라 뒤에 있는 점도 w로 나누면 화면 안의 위치처럼 나옵니다. w가 0보다 큰지 먼저 확인합니다.',
    '언리얼의 깊이 버퍼는 가까울수록 1이라서 다른 엔진의 셰이더를 옮길 때 비교 방향을 바꿔야 합니다.',
  ],
  missions: [
    { t: '주황 기둥을 파란 기둥의 절반 크기로 보이게 하기', c: S => S.mode === 'side' && Math.abs(S.d2 / S.d1 - 2) < .03 },
    { t: '시야각을 30° 아래로 좁혀 확대하기', c: S => S.mode === 'side' && S.fov < 30 },
    { t: '가까운 면이 0인 방식의 깊이 간격이 1m를 넘는 거리 찾기', c: S => S.mode === 'depth' && depth(S).ed > 1 },
    { t: '원을 끌어 절두체의 경계에 걸치게 놓기', c: S => S.mode === 'cull' && judge(S, [S.bx, S.by], .7) === 1 },
  ],
  state: { mode: 'side', fov: 60, d1: 3, d2: 6, near: .1, lz: 1, yaw: 0, bx: 6, by: 1.6 },
  // 재생 막대가 움직일 값. v 는 재생을 시작할 때의 값이고 u 는 0에서 1까지의 진행률이다
  play: S => S.mode === 'side' ? { ms: 2600, at: (u, v) => ({ d1: lp(1.5, v.d1, u), d2: lp(1.5, v.d2, u) }) }
    : S.mode === 'depth' ? { ms: 3200, at: (u, v) => ({ lz: lp(v.lz > .5 ? 0 : 4, v.lz, u) }) } : { ms: 4000, at: (u, v) => ({ yaw: v.yaw + 30 * Math.sin(TAU * u) }) },
  init(ch) {
    const S = ch.S, cv = ch.cv = new Cv($('#cv-pj'), () => draw());
    const sv = new View(cv, (w, h) => [0, 0, w, h], [-.8, 12, -4, 4]), dv = new View(cv, (w, h) => [0, 0, w, h], [-1.15, 4.15, -.13, 1.16], false), tv = new View(cv, (w, h) => [0, 0, w, h], [-1.8, 11.6, -4.8, 4.8]);
    cv.handles = [...['d1', 'd2'].map(k => ({ v: sv, snap: .1, get: () => S.mode === 'side' ? [S[k], 1] : null, set: x => { S[k] = clamp(x, 1.5, 11); ch.up(); } })),
      { v: tv, get: () => S.mode === 'cull' ? [S.bx, S.by] : null, set: (x, y) => { S.bx = clamp(x, -1, 11); S.by = clamp(y, -4.4, 4.4); ch.up(); } }];
    const T = (c, t, x, y, col, al = 'left', sz = 13) => { c.font = `700 ${sz}px ${pal.font}`; c.textAlign = al; c.lineWidth = 4; c.lineJoin = 'round'; c.strokeStyle = pal.halo; c.strokeText(t, x, y); c.fillStyle = col; c.fillText(t, x, y); c.textAlign = 'left'; };
    function side() {
      sv.fit(); sv.grid({ labels: false }); const t = tanH(S), c = cv.c;
      sv.clip(() => {
        const E = 11.4; sv.poly([[1, t], [E, E * t], [E, -E * t], [1, -t]], alpha(pal.ink, .06)); sv.line([0, 0], [E, E * t], pal.muted, 2); sv.line([0, 0], [E, -E * t], pal.muted, 2);
        for (const [d, k] of [[S.d1, 'a'], [S.d2, 'b']]) {
          sv.line([0, 0], [d, 1], alpha(pal[k], .7), 1.5, [5, 4]); sv.line([0, 0], [d, -1], alpha(pal[k], .7), 1.5, [5, 4]); sv.line([d, -1], [d, 1], pal[k], 9); sv.dot([d, 1], pal[k], 7);
          sv.text([d, -1], `${fmt(d, 1)}m`, pal[k], 0, 26, 13, 'center');
        }
        sv.line([1, -t], [1, t], pal.ink, 3); // 화면 평면
        for (const [d, k, w] of [[S.d1, 'a', 11], [S.d2, 'b', 6]].sort((x, y) => x[0] - y[0])) sv.line([1, -1 / d], [1, 1 / d], pal[k], w);
        sv.dot([0, 0], pal.ink, 8); sv.text([0, 0], '눈', pal.ink, -4, 28, 13, 'center'); sv.text([1, Math.min(t, 3.3)], '화면 평면', pal.ink, 0, -12, 13, 'center');
      });
      const W = Math.min(230, cv.w * .34), H = W * 9 / 16, X = cv.w - W - 14, Y = 14; // 화면에 보이는 모습
      c.fillStyle = pal.halo; c.fillRect(X, Y, W, H); c.save(); c.beginPath(); c.rect(X, Y, W, H); c.clip();
      for (const [d, k, x] of [[S.d1, 'a', .3], [S.d2, 'b', .7]]) { const h = H / (d * t), w = h * .28; c.fillStyle = alpha(pal[k], .3); c.fillRect(X + W * x - w / 2, Y + H / 2 - h / 2, w, h); c.strokeStyle = pal[k]; c.lineWidth = 2; c.strokeRect(X + W * x - w / 2, Y + H / 2 - h / 2, w, h); }
      c.restore(); c.strokeStyle = pal.ink; c.lineWidth = 2; c.strokeRect(X, Y, W, H); T(c, '화면에 보이는 크기', X + W, Y + H + 18, pal.muted, 'right', 12);
    }
    function deep() {
      dv.fit(); const c = cv.c, { d, r } = depth(S), n = S.near;
      for (let i = -1; i <= 4; i++) { dv.line([i, 0], [i, 1.05], pal.grid2, 1); dv.text([i, 0], ['0.1m', '1m', '10m', '100m', '1km', '10km'][i + 1], pal.muted, 0, 20, 12, 'center'); }
      for (let j = 0; j <= 4; j++) { dv.line([-1, j / 4], [4, j / 4], pal.grid2, 1); dv.text([-1, j / 4], fmt(j / 4, 2), pal.muted, -8, 4, 12, 'right'); }
      const x0 = Math.log10(n), at = f => x => f(10 ** x);
      dv.clip(() => {
        dv.curve(at(z => FAR / (FAR - n) * (1 - n / z)), pal.a, 3.5, Math.max(-1, x0), 4); dv.curve(at(z => n / z), pal.b, 3.5, Math.max(-1, x0), 4);
        dv.line([S.lz, 0], [S.lz, 1.05], pal.r, 2, [5, 4]); dv.dot([S.lz, d], pal.a, 7); dv.dot([S.lz, r], pal.b, 7);
        dv.text([S.lz, 1.05], len(10 ** S.lz), pal.r, 0, -6, 13, 'center');
        dv.text([2.6, 1], '가까운 면이 0', pal.a, 0, 24, 13, 'center'); dv.text([2.6, 0], '가까운 면이 1', pal.b, 0, -14, 13, 'center');
      });
    }
    function cull() {
      tv.fit(); tv.grid({ labels: false }); const h = S.fov * D2R / 2, y = S.yaw * D2R, at = (a, d) => [-1 + Math.cos(a) * d / Math.cos(a - y), Math.sin(a) * d / Math.cos(a - y)];
      tv.clip(() => {
        const q = [at(y - h, 1), at(y - h, SEE), at(y + h, SEE), at(y + h, 1)]; tv.poly(q, alpha(pal.ink, .07), pal.ink, 2.5); tv.line([-1, 0], q[0], pal.muted, 1.5, [4, 4]); tv.line([-1, 0], q[3], pal.muted, 1.5, [4, 4]); tv.dot([-1, 0], pal.ink, 8); tv.text([-1, 0], '눈', pal.ink, -4, 28, 13, 'center');
        const ball = (p, r, me) => { const k = judge(S, p, r), col = [pal.muted, pal.b, pal.r][k], n = 40; tv.poly(Array.from({ length: n }, (_, i) => [p[0] + r * Math.cos(i / n * TAU), p[1] + r * Math.sin(i / n * TAU)]), alpha(col, k ? .32 : .08), me ? pal.ink : col, me ? 3 : 2, k ? null : [4, 4]); };
        for (const b of BALLS) ball(b, b[2]); const p = [S.bx, S.by]; ball(p, .7, true);
        for (const pl of planes(S).slice(2)) { const D = dist(p, pl); tv.line(p, [p[0] - pl.v[0] * D, p[1] - pl.v[1] * D], alpha(pal.ink, .55), 1.5, [3, 4]); }
      });
      tv.label('위에서 본 모습');
    }
    const draw = () => S.mode === 'side' ? side() : S.mode === 'depth' ? deep() : cull();
    const M = x => x + 'm', G = x => x + '°', R = (k, f, r = 1) => rng('pj-' + k, () => +S[k].toFixed(r), x => { S[k] = x; ch.up(); }, f);
    ch.ui = [seg('pj-mode', () => S.mode, x => { S.mode = x; ch.up(); }), R('fov', G, 0), R('d1', M), R('d2', M), R('near', x => len(x), 2), R('lz', x => len(10 ** x), 2), R('yaw', G, 0)];
    ch.calc = () => {
      $('#pj-c0').hidden = S.mode === 'depth'; $('#pj-c1').hidden = S.mode !== 'side'; $('#pj-c2').hidden = S.mode !== 'depth'; $('#pj-c3').hidden = S.mode !== 'cull';
      const t = tanH(S);
      if (S.mode === 'side') {
        const row = (d, k, n) => `<div>${n} 기둥, w = ${fmt(d, 1)}</div><div>1 ÷ (${fmt(d, 1)} × ${fmt(t, 3)}) = <b class="${k}">${fmt(1 / (d * t), 3)}</b></div>`;
        return `<p class="fml">화면의 y = y ÷ (z × tan(시야각 ÷ 2))</p><div>tan ${fmt(S.fov / 2, 1)}° = ${fmt(t, 3)}</div>${row(S.d1, 'ca', '파란')}${row(S.d2, 'cb', '주황')}<div>주황이 파란 기둥의 <b class="big cr">${fmt(S.d1 / S.d2, 2)}배</b></div><div>1이면 화면의 가운데에서 위쪽 끝까지</div>`;
      }
      if (S.mode === 'depth') {
        const q = depth(S);
        return `<p class="fml">가까운 면이 0인 깊이</p><div>f ÷ (f − n) × (1 − n ÷ z) = <b class="ca">${fmt(q.d, 6)}</b></div><div>구분할 수 있는 거리 차이</div><div class="big ${q.ed > .01 ? 'bad' : 'ok'}">${len(q.ed)}</div><p class="fml">뒤집은 깊이</p><div>n ÷ z = ${len(S.near)} ÷ ${len(q.z)} = <b class="cb">${q.r < .001 ? q.r.toExponential(2) : fmt(q.r, 6)}</b></div><div>구분할 수 있는 거리 차이</div><div class="big ok">${q.er < 1e-6 ? '0.001mm보다 작음' : len(q.er)}</div><div>32비트 float로 저장하고 먼 면이 10km일 때</div>`;
      }
      const p = [S.bx, S.by], k = judge(S, p, .7), all = [...BALLS.map(b => judge(S, b, b[2])), k], bad = x => x < -.7;
      return `<p class="fml">거리 = n · p + d</p><div>흰 테두리 원의 반지름 0.7</div>${planes(S).map(q => { const D = dist(p, q); return `<div>${q.n} <b class="${bad(D) ? 'bad' : D < .7 ? 'cb' : 'ok'}">${fmt(D, 2)}</b></div>`; }).join('')}<div class="big ${['bad', 'cb', 'ok'][k]}">${['그리지 않음', '걸쳐 있어 그림', '안쪽이라 그림'][k]}</div><div>원 ${all.length}개 중 ${all.filter(Boolean).length}개를 그림</div>`;
    };
  },
  quiz: [
    () => ({ q: '원근 투영에서 멀리 있는 물체가 작게 보이는 이유는?', o: ['x와 y를 거리로 나누기 때문에', '스케일을 줄이기 때문에', '시야각이 좁아지기 때문에', '깊이 값이 커지기 때문에'], a: 0, why: '투영 행렬이 거리를 w에 넣고, 마지막에 w로 나눕니다.' }),
    () => ({ q: '시야각을 좁히면?', o: ['물체가 크게 보인다', '물체가 작게 보인다', '깊이 값이 뒤집힌다', '물체가 많이 보인다'], a: 0, why: 'tan(시야각 ÷ 2)이 작아져 나눈 결과가 커집니다.' }),
    () => ({ q: '깊이를 뒤집어 저장하면 먼 곳의 정밀도가 좋아지는 이유는?', o: ['float가 0에 가까울수록 촘촘하기 때문에', '숫자를 더 많이 저장하기 때문에', '먼 면이 가까워지기 때문에', '나눗셈이 없어지기 때문에'], a: 0, why: '원근 투영은 먼 곳의 값을 좁은 범위에 모으는데, 그 범위를 float가 촘촘한 0 근처로 옮깁니다.' }),
    () => ({ q: '반지름 r인 구를 절두체 검사에서 제외할 수 있는 경우는?', o: ['한 면까지의 거리가 −r보다 작을 때', '모든 면까지의 거리가 r보다 클 때', '중심이 절두체 밖에 있을 때', '한 면까지의 거리가 r보다 작을 때'], a: 0, why: '중심이 밖이어도 반지름만큼은 안쪽에 걸칠 수 있으므로 −r보다 더 바깥인지 봅니다.' }),
    () => { const d = rnd(2, 10), h = rnd(1, 4); return { q: `시야각이 90°일 때 높이 ${h}, 거리 ${d}인 점의 화면 y는? 화면 위쪽 끝이 1이고, 소수 둘째 자리까지 적습니다.`, n: h / d, tol: .01, why: `tan 45° = 1이므로 ${h} ÷ ${d} = ${fmt(h / d, 3)}` }; },
    () => { const n = pick([.1, .2, .5]), z = pick([1, 2, 5, 10, 20]); return { q: `가까운 면이 ${n}m이고 먼 면이 무한대인 뒤집은 깊이에서, 거리 ${z}m의 깊이 값은?`, n: n / z, tol: .0005, why: `n ÷ z = ${n} ÷ ${z} = ${num(n / z, 3)}` }; },
  ],
};
