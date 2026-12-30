// 글과 그림을 함께 담은 장 하나. 구조 설명은 index.js 에 있다.
import { $, TAU, fmt, PN, hyp, clamp, lp, pal, alpha, rnd, pick, Cv, View, seg, rng, segHTML, rngHTML, smooth } from '../engine.js';
import { n4 } from '../work.js';

const ring = (p, r) => Array.from({ length: 97 }, (_, i) => [p[0] + r * Math.cos(i / 96 * TAU), p[1] + r * Math.sin(i / 96 * TAU)]);
const SPEED = 600; // cm/s
const gap = S => [S.bx - S.ax, S.by - S.ay];
const near = S => { const [x, y] = gap(S); return x * x + y * y <= S.range ** 2; };

const par = x => x < 0 ? `(−${-x})` : `${x}`;
const unit = {
  id: 'unit', t: '방향의 길이를 1로 맞추기',
  note: '플레이어에서 적으로 가는 화살표를 거리로 나눕니다. 방향은 그대로이고 길이만 1이 됩니다.',
  given: [['가로 x', v => String(v.x).replace('-', '−')], ['세로 y', v => String(v.y).replace('-', '−')]],
  vals: S => { const [x, y] = gap(S); return { x: +x.toFixed(2), y: +y.toFixed(2) }; },
  on: S => { S.mode = 'two'; },
  put: (S, v) => { S.ax = v.x > 0 ? -3 : 3; S.ay = v.y > 0 ? -2 : 2; S.bx = S.ax + v.x; S.by = S.ay + v.y; },
  gen: () => { const [x, y] = pick([[4, 3], [3, 4], [-3, 4], [6, -4], [2, 5], [5, 2], [-4, -3], [1, 1], [6, 3], [-2, 3], [5, -5]]); return { x, y }; },
  guess: ({ x, y }) => { if (!x || !y) return null; const s = +(Math.abs(x) + Math.abs(y)).toFixed(2); return { q: `두 점 사이의 거리는 ${Math.abs(x)} + ${Math.abs(y)} = ${s}보다 클까요?`, a: false, why: '가로로 갔다가 세로로 가는 길보다 곧장 가는 길이 짧습니다.' }; },
  steps: ({ x, y }) => {
    const x2 = x * x, y2 = y * y, s = x2 + y2, L = Math.sqrt(s), twice = '제곱이 아니라 2배를 했습니다. 같은 수를 두 번 곱합니다.', plus = '음수를 두 번 곱하면 양수입니다.';
    const by = (v, n) => [[v / s, '제곱근을 빼먹고 나눴습니다. 거리의 제곱이 아니라 4번 줄의 거리로 나눕니다.'], [L / v, `나누는 순서가 바뀌었습니다. ${n}를 거리로 나눕니다.`], [Math.abs(v) / L, '크기는 맞습니다. 방향이 남아야 하므로 음수 부호를 그대로 둡니다.'], [v, '거리로 나누지 않았습니다.']];
    const list = [
      { say: '가로를 제곱한다', f: 'x²', put: `${par(x)} × ${par(x)}`, n: x2, why: '§pytha의 피타고라스 정리로 거리를 구합니다. 음수도 제곱하면 양수입니다.', trap: [[2 * x, twice], [-x2, plus]] },
      { say: '세로를 제곱한다', f: 'y²', put: `${par(y)} × ${par(y)}`, n: y2, trap: [[2 * y, twice], [-y2, plus]] },
      { say: '두 값을 더한다', f: 'x² + y²', put: '{1} + {2}', n: s, why: '거리의 제곱입니다. 사거리만 비교할 때는 여기서 멈춰도 됩니다.', trap: [[x2 - y2, '뺐습니다. 빗변을 구할 때는 더합니다.']] },
    ];
    if (!s) return list; // 두 점이 겹치면 방향이 없다
    return [...list,
      { say: '제곱근을 구한다', f: '거리', put: '√{3}', n: L, root: s, why: '화살표의 길이입니다. 이 값으로 나누면 길이가 1이 됩니다.', trap: [[s, '제곱근을 빼먹었습니다. 이 값은 거리의 제곱입니다.'], [s / 2, '반으로 나눴습니다. 제곱근은 제곱해서 그 값이 되는 수입니다.'], [Math.abs(x) + Math.abs(y), '가로와 세로를 그대로 더했습니다. 제곱해서 더한 값의 제곱근을 구합니다.']] },
      { say: '가로를 거리로 나눈다', f: 'x ÷ 거리', put: `${par(x)} ÷ {4}`, n: x / L, why: '모든 변을 같은 수로 나누면 삼각형의 모양이 그대로라서 방향도 그대로입니다.', trap: by(x, '가로') },
      { say: '세로를 거리로 나눈다', f: 'y ÷ 거리', put: `${par(y)} ÷ {4}`, n: y / L, why: '가로만 나누면 방향이 달라집니다. 세로도 같은 수로 나눕니다.', trap: by(y, '세로') },
    ];
  },
  end: ({ x, y }) => { const L = hyp(x, y); return L ? `길이가 1인 방향은 (${n4(x / L)}, ${n4(y / L)})입니다. 여기에 속력을 곱하면 그 방향으로 가는 속도가 됩니다.` : '두 점이 같은 자리에 있어서 거리가 0입니다. 0으로 나눌 수 없으므로 방향도 구할 수 없습니다.'; },
  goal: ({ x, y }) => y ? Math.sin(Math.atan2(y, x)) : 0,
};

export default {
  id: 'dist',
  short: '거리 구하기',
  title: '거리 구하기',
  lead: `§pytha의 식을 게임에 쓰는 장입니다. 사거리 판정, 대각선 이동, 원끼리의 충돌, 높이가 있는 거리를 같은 식으로 구합니다.`,
  tip: '점을 끌어 옮길 수 있습니다',
  viz: `<canvas id="cv-ds"></canvas>`,
  bar: segHTML('ds-mode', [['two', '사거리'], ['diag', '대각선 이동'], ['hit', '원의 충돌'], ['box', '3차원']]),
  controls: `<div id="ds-c1">${rngHTML('ds-range', '사거리', 1, 9, .5)}</div>
    <div id="ds-c2">${segHTML('ds-norm', [['off', '입력 그대로'], ['on', '크기 맞추기']])}${rngHTML('ds-dx', '가로 입력', -1, 1, .05, 'xc')}${rngHTML('ds-dy', '세로 입력', -1, 1, .05, 'yc')}</div>
    <div id="ds-c3">${rngHTML('ds-r1', '플레이어 원', .5, 3, .1)}${rngHTML('ds-r2', '적 원', .5, 3, .1)}</div>
    <div id="ds-c4">${rngHTML('ds-x', '가로 x', 0, 6, .5, 'xc')}${rngHTML('ds-y', '세로 y', 0, 6, .5, 'yc')}${rngHTML('ds-z', '높이 z', 0, 6, .5, 'zc')}</div>`,
  story: [
    { h: '두 점 사이의 거리', t: `가로로 떨어진 양과 세로로 떨어진 양이 직각삼각형의 두 변입니다. 빗변이 두 점 사이의 거리가 됩니다. 왼쪽에 있어서 차이가 음수여도 제곱하면 양수라 식은 같습니다.`, to: { mode: 'two', ax: -3, ay: -2, bx: 1, by: 1, range: 6 } },
    { h: '제곱끼리 비교', t: `거리가 사거리보다 짧은지만 알면 될 때는 제곱근을 구하지 않습니다. 거리의 제곱과 사거리의 제곱을 비교해도 결과가 같습니다. 적이 많을 때 계산이 줄어듭니다.`, to: { mode: 'two', ax: -3, ay: -2, bx: 1, by: 1, range: 6 }, then: { range: 4 } },
    { h: '대각선이 빠른 이유', t: `오른쪽과 위를 같이 누르면 입력은 (1, 1)입니다. 이 화살표의 길이는 1이 아니라 √2, 약 1.41입니다. 그대로 속도에 곱하면 대각선으로 갈 때만 1.41배 빨라집니다.`, to: { mode: 'diag', norm: 'off', dx: 1, dy: 0 }, then: { dy: 1 } },
    { h: '크기를 1로 맞추기', t: `가로와 세로를 모두 1.41로 나누면 (0.71, 0.71)이 되고 길이가 1이 됩니다. 스틱을 살짝 기울인 입력은 길이가 1보다 작으므로 나누지 않고 그대로 둡니다.`, to: { mode: 'diag', norm: 'on', dx: 1, dy: 1 } },
    { h: '원의 충돌', t: `두 원의 중심 사이의 거리가 반지름의 합보다 짧으면 겹친 것입니다. 반지름의 합에서 거리를 빼면 얼마나 겹쳤는지 나오고, 그만큼 밀어내면 떨어집니다.`, to: { mode: 'hit', ax: -2, ay: 0, bx: 3.5, by: 1.5, r1: 1.5, r2: 2 }, then: { bx: .5, by: 1 } },
    { h: '높이가 있을 때', t: `바닥에서 가로와 세로로 <b class="ca">바닥 거리</b>를 먼저 구합니다. 바닥 거리와 높이도 직각으로 만나므로 한 번 더 씁니다. 식을 합치면 √(x² + y² + z²)입니다.`, to: { mode: 'box', x: 4, y: 3, z: 0 }, then: { z: 5 } },
  ],
  why: [
    ['제곱으로 비교해도 되는 이유', `0보다 큰 두 수는 제곱해도 큰 쪽이 그대로 큽니다. 거리와 사거리는 음수가 아니므로 순서가 바뀌지 않습니다. 비교할 값도 꼭 제곱해야 합니다.`],
    ['높이를 빼고 재는 경우', `경사가 있는 지형에서 근접 공격의 사거리를 잴 때는 x와 y만 쓰기도 합니다. 계단 위의 적이 높이 때문에 사거리 밖으로 나가는 일을 막습니다. 층이 다른 적까지 맞지 않도록 높이 차이는 따로 확인합니다.`],
    ['캡슐이 많이 쓰이는 이유', `캡슐은 가운데 선분에서 같은 거리에 있는 점을 모은 모양입니다. 선분까지의 가장 짧은 거리만 구하면 원의 충돌과 같은 식으로 판정합니다.`],
  ],
  uses: [
    ['공격 사거리', `dx * dx + dy * dy <= range * range`],
    ['이동 입력', `length > 1이면 input / length`],
    ['폭발 피해', `중심에서 멀수록 피해를 줄입니다.`],
    ['가장 가까운 적 찾기', `거리의 제곱이 가장 작은 적을 고릅니다.`],
  ],
  mistakes: [
    `거리의 제곱을 사거리와 바로 비교합니다. 사거리도 제곱해야 단위가 맞습니다.`,
    `이동 입력을 언제나 길이 1로 맞춥니다. 스틱을 살짝 기울여도 최고 속도로 달리고, 입력이 (0, 0)이면 0으로 나누게 됩니다.`,
    `|dx| + |dy|를 거리로 씁니다. 대각선에 있는 적이 실제보다 멀게 나옵니다.`,
    `원의 충돌에서 한쪽 반지름만 뺍니다. 두 반지름을 더한 값과 비교합니다.`,
  ],
  missions: [
    { t: `적을 옮겨 사거리 바로 안쪽에 놓기`, c: S => S.mode === 'two' && near(S) && S.range - hyp(...gap(S)) < .6 },
    { t: `입력 그대로에서 속력을 1.4배 이상으로 만들기`, c: S => S.mode === 'diag' && S.norm === 'off' && hyp(S.dx, S.dy) >= 1.4 },
    { t: `크기를 맞춘 채 절반 속력으로 걷기`, c: S => S.mode === 'diag' && S.norm === 'on' && Math.abs(hyp(S.dx, S.dy) - .5) < .06 },
    { t: `두 원을 겹치지 않게 딱 붙이기`, c: S => S.mode === 'hit' && Math.abs(hyp(...gap(S)) - S.r1 - S.r2) < .12 },
    { t: `3차원에서 거리를 7로 만들기`, c: S => S.mode === 'box' && Math.abs(hyp(S.x, S.y, S.z) - 7) < .01 },
  ],
  state: { mode: 'two', ax: -3, ay: -2, bx: 1, by: 1, range: 6, norm: 'off', dx: 1, dy: 0, r1: 1.5, r2: 2, x: 4, y: 3, z: 5, go: -1 },
  work: [unit],
  // 재생 막대가 움직일 값. v 는 재생을 시작할 때의 값이고 u 는 0에서 1까지의 진행률이다
  play: S => S.mode === 'diag' ? { ms: 1000, lin: true, at: u => ({ go: u }) }
    : S.mode === 'box' ? { ms: 3000, lin: true, at: (u, v) => ({ x: v.x * smooth(u * 3), y: v.y * smooth(u * 3 - 1), z: v.z * smooth(u * 3 - 2) }) }
      : { ms: 3000, lin: true, at: (u, v) => { const t = 1 - Math.sin(Math.PI * u) * (S.mode === 'hit' ? .8 : -.6); return { bx: lp(v.ax, v.bx, t), by: lp(v.ay, v.by, t) }; } },
  init(ch) {
    const S = ch.S, cv = ch.cv = new Cv($('#cv-ds'), () => draw()), all = (w, h) => [0, 0, w, h];
    const v = new View(cv, all, [-6, 6, -6, 6]), d = new View(cv, all, [-1.7, 1.7, -1.6, 1.6]), q = new View(cv, all, [-1, 9.6, -1.4, 8.6]);
    const pt = () => S.mode === 'two' || S.mode === 'hit', free = () => pt() && !ch.wk?.solving, p3 = ([x, y, z]) => [x + .5 * y, z + .34 * y], lim = x => clamp(x, -7, 7);
    cv.handles = [
      { v, get: () => free() ? [S.ax, S.ay] : null, set: (x, y) => { S.ax = lim(x); S.ay = lim(y); ch.up(); } },
      { v, get: () => free() ? [S.bx, S.by] : null, set: (x, y) => { S.bx = lim(x); S.by = lim(y); ch.up(); } },
      { v: d, snap: 0, get: () => S.mode === 'diag' ? [S.dx, S.dy] : null, set: (x, y) => { S.dx = clamp(Math.round(x * 20) / 20, -1, 1); S.dy = clamp(Math.round(y * 20) / 20, -1, 1); ch.up(); } },
    ];
    /** 직각 표시가 있는 두 변과 빗변 */
    const tri = (A, B, col, name) => {
      const C = [B[0], A[1]], x = B[0] - A[0], y = B[1] - A[1], m = Math.min(.35, Math.abs(x) / 3, Math.abs(y) / 3);
      v.line(A, C, pal.xc, 3, [7, 5]); v.line(C, B, pal.yc, 3, [7, 5]); v.line(A, B, col, 4);
      if (m > .05) v.poly([C, [C[0] - m * Math.sign(x), C[1]], [C[0] - m * Math.sign(x), C[1] + m * Math.sign(y)], [C[0], C[1] + m * Math.sign(y)]], null, pal.ink, 1.5);
      if (Math.abs(x) > .3) v.text([(A[0] + C[0]) / 2, A[1]], `가로 ${fmt(x, 2)}`, pal.xc, 0, y >= 0 ? 20 : -10, 13, 'center'); if (Math.abs(y) > .3) v.text([B[0], (A[1] + B[1]) / 2], `세로 ${fmt(y, 2)}`, pal.yc, x >= 0 ? 10 : -10, 5, 13, x >= 0 ? 'left' : 'right');
      if (name) v.text([(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], name, col, x >= 0 ? -8 : 8, -10, 14, x >= 0 ? 'right' : 'left');
    };
    function draw() {
      if (pt()) {
        const A = [S.ax, S.ay], B = [S.bx, S.by], L = hyp(...gap(S)), hit = S.mode === 'hit';
        v.fit(); v.grid();
        if (!hit) {
          const on = near(S), col = on ? pal.r : pal.muted, wk = ch.wk;
          if (wk) v.poly(ring(A, 1), null, pal.muted, 2, [6, 5]); // 풀이를 펴 두면 사거리 대신 길이가 1인 원을 그린다
          else { v.poly(ring(A, S.range), alpha(col, on ? .14 : .08), col, 2); v.text([A[0], A[1] - S.range], `사거리 ${fmt(S.range, 1)}`, col, 0, -10, 13, 'center'); }
          tri(A, B, pal.a, wk?.solving && wk.done.length < 4 ? '거리' : `거리 ${fmt(L, 2)}`);
          if (wk && L > 1e-6 && (!wk.solving || wk.done.length > 5)) { const u = [A[0] + (B[0] - A[0]) / L, A[1] + (B[1] - A[1]) / L]; v.arrow(A, u, pal.r, 6); v.text(A, '길이 1', pal.r, B[0] >= A[0] ? -14 : 14, B[1] >= A[1] ? -10 : 24, 14, B[0] >= A[0] ? 'right' : 'left'); }
        } else {
          const on = L < S.r1 + S.r2, col = on ? pal.b : pal.a; v.poly(ring(A, S.r1), alpha(pal.a, .2), pal.a, 2.5); v.poly(ring(B, S.r2), alpha(pal.b, .2), pal.b, 2.5); v.line(A, B, pal.ink, 2, [6, 5]);
          if (L > 1e-6) { const u = [(B[0] - A[0]) / L, (B[1] - A[1]) / L], a = [A[0] + u[0] * S.r1, A[1] + u[1] * S.r1], b = [B[0] - u[0] * S.r2, B[1] - u[1] * S.r2]; v.line(a, b, on ? pal.r : pal.muted, 6); v.text([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], on ? `겹침 ${fmt(S.r1 + S.r2 - L, 2)}` : `떨어짐 ${fmt(L - S.r1 - S.r2, 2)}`, on ? pal.r : pal.ink, 0, -14, 14, 'center'); }
          v.label(on ? '겹침' : '겹치지 않음', col);
        }
        v.dot(A, pal.a, 8); v.dot(B, pal.b, 8); v.text(A, '플레이어', pal.a, S.bx < S.ax ? 8 : -8, 26, 14, S.bx < S.ax ? 'left' : 'right'); v.text(B, '적', pal.b, 12, -10);
      } else if (S.mode === 'diag') {
        const L = hyp(S.dx, S.dy), k = S.norm === 'on' && L > 1 ? 1 / L : 1, P = [S.dx * k, S.dy * k];
        d.fit(); d.grid({ labels: false }); d.poly(ring([0, 0], 1), null, pal.muted, 2, [6, 5]); d.text([-Math.SQRT1_2, Math.SQRT1_2], '크기 1', pal.muted, -8, -6, 13, 'right');
        d.line([0, 0], [S.dx, 0], pal.xc, 3, [7, 5]); d.line([S.dx, 0], [S.dx, S.dy], pal.yc, 3, [7, 5]);
        if (k < 1) d.line([0, 0], [S.dx, S.dy], alpha(pal.a, .4), 3); d.arrow([0, 0], P, L * k > 1.001 ? pal.b : pal.r, 5); d.dot([S.dx, S.dy], pal.a, 7);
        d.text(P, `크기 ${fmt(L * k, 2)}`, L * k > 1.001 ? pal.b : pal.r, 12, k < 1 ? 20 : 4, 15);
        if (S.go >= 0) { const g = [P[0] * S.go, P[1] * S.go]; d.dot(g, pal.ink, 9); d.text(g, `${Math.round(SPEED * L * k * S.go)}cm`, pal.ink, 12, 24, 13); }
      } else {
        const { x, y, z } = S, P = (a, b, c) => p3([a, b, c]), o = P(0, 0, 0), f = P(x, y, 0), e = P(x, y, z), thin = alpha(pal.ink, .3), F = hyp(x, y), side = P(x, 0, 0);
        q.fit(); q.poly([o, side, f, P(0, y, 0)], alpha(pal.a, .12), thin, 1.2); q.poly([P(0, 0, z), P(x, 0, z), e, P(0, y, z)], null, thin, 1.2);
        [[0, 0], [x, 0], [0, y]].forEach(([a, b]) => q.line(P(a, b, 0), P(a, b, z), thin, 1.2));
        q.poly([o, f, e], alpha(pal.b, .14)); q.line(o, side, pal.xc, 4); q.line(side, f, pal.yc, 4); q.line(f, e, pal.zc, 4); q.line(o, f, pal.a, 4); q.line(o, e, pal.b, 5);
        if (x) q.text([(o[0] + side[0]) / 2, o[1]], `x ${fmt(x, 1)}`, pal.xc, 0, 20, 14, 'center'); if (y) q.text([(side[0] + f[0]) / 2, (side[1] + f[1]) / 2], `y ${fmt(y, 1)}`, pal.yc, 10, 14, 14); if (z) q.text([f[0], (f[1] + e[1]) / 2], `z ${fmt(z, 1)}`, pal.zc, 10, 4, 14);
        if (F) q.text([f[0] * .5, f[1] * .5], `바닥 거리 ${fmt(F, 2)}`, pal.a, 14, 14, 13); if (z) q.text([e[0] * .5, e[1] * .5], `거리 ${fmt(hyp(F, z), 2)}`, pal.b, -12, -8, 15, 'right');
        q.dot(o, pal.ink, 6); q.dot(e, pal.b, 7);
      }
    }
    const R = (id, k, f) => rng(id, () => S[k], x => { S[k] = x; ch.up(); }, f);
    ch.ui = [seg('ds-mode', () => S.mode, m => { S.mode = m; ch.up(); }), seg('ds-norm', () => S.norm, m => { S.norm = m; ch.up(); }), R('ds-range', 'range'), R('ds-dx', 'dx'), R('ds-dy', 'dy'), R('ds-r1', 'r1'), R('ds-r2', 'r2'), R('ds-x', 'x'), R('ds-y', 'y'), R('ds-z', 'z')];
    ch.calc = () => {
      ['two', 'diag', 'hit', 'box'].forEach((m, i) => { $('#ds-c' + (i + 1)).hidden = S.mode !== m; });
      const [x, y] = gap(S), L = hyp(x, y);
      if (S.mode === 'two') return `<p class="fml">d² = 가로² + 세로²</p><div>${PN(x)}² + ${PN(y)}² = <b>${fmt(x * x + y * y, 2)}</b></div><div>사거리² = ${fmt(S.range, 1)}² = <b>${fmt(S.range ** 2, 2)}</b></div><div class="big ${near(S) ? 'cr' : ''}">${near(S) ? '사거리 안' : '사거리 밖'}</div><div>거리 √${fmt(x * x + y * y, 2)} = <b class="ca">${fmt(L, 3)}</b></div>`;
      if (S.mode === 'hit') return `<div>중심 거리 √(${PN(x)}² + ${PN(y)}²) = <b>${fmt(L, 3)}</b></div><div>반지름의 합 ${fmt(S.r1, 1)} + ${fmt(S.r2, 1)} = <b>${fmt(S.r1 + S.r2, 1)}</b></div><div class="big">${L < S.r1 + S.r2 ? `겹침 ${fmt(S.r1 + S.r2 - L, 3)}` : '겹치지 않음'}</div>`;
      if (S.mode === 'diag') { const l = hyp(S.dx, S.dy), k = S.norm === 'on' && l > 1 ? 1 / l : 1; return `<div>입력의 크기 √(${PN(S.dx)}² + ${PN(S.dy)}²) = <b>${fmt(l, 3)}</b></div>${S.norm === 'on' ? `<div>${l > 1 ? `나눈 입력 <b class="cr">(${fmt(S.dx * k, 2)}, ${fmt(S.dy * k, 2)})</b>` : '1을 넘지 않아 그대로 둠'}</div>` : ''}<div>속력 ${SPEED} × ${fmt(l * k, 3)}</div><div class="big">${fmt(SPEED * l * k, 0)}cm/s</div>`; }
      const F = hyp(S.x, S.y); return `<div>바닥 거리 √(${fmt(S.x)}² + ${fmt(S.y)}²) = <b class="ca">${fmt(F, 3)}</b></div><div>거리 √(${fmt(F, 3)}² + ${fmt(S.z)}²)</div><div class="big">${fmt(hyp(F, S.z), 3)}</div><div>한 번에 √(${fmt(S.x ** 2)} + ${fmt(S.y ** 2)} + ${fmt(S.z ** 2)})</div>`;
    };
  },
  quiz: [
    () => { const [a, b, c] = pick([[3, 4, 5], [6, 8, 10], [5, 12, 13]]), x = rnd(-4, 4), y = rnd(-4, 4); return { q: `플레이어가 (${x}, ${y}), 적이 (${x - a}, ${y + b})에 있습니다. 거리는?`, n: c, tol: .01, why: `가로 −${a}, 세로 ${b}이므로 √(${a * a} + ${b * b}) = ${c}` }; },
    () => { const dx = rnd(2, 9), dy = rnd(2, 9), r = rnd(4, 11), on = dx * dx + dy * dy <= r * r; return { q: `가로로 ${dx}, 세로로 ${dy}만큼 떨어진 적이 사거리 ${r} 안에 있을까요?`, o: on ? ['안에 있다', '밖에 있다'] : ['밖에 있다', '안에 있다'], a: 0, why: `${dx}² + ${dy}² = ${dx * dx + dy * dy}이고 ${r}² = ${r * r}입니다.` }; },
    () => ({ q: '거리의 제곱 dx² + dy²으로 사거리 R을 판정하는 식은?', o: ['dx² + dy² ≤ R²', 'dx² + dy² ≤ R', 'dx² + dy² ≤ √R', 'dx² + dy² ≤ 2R'], a: 0, why: '왼쪽이 거리의 제곱이므로 오른쪽도 제곱합니다.' }),
    () => { const s = pick([300, 400, 500, 600]); return { q: `최고 속력이 ${s}cm/s인 캐릭터에 입력 (1, 1)을 그대로 곱하면 속력은? (정수로 반올림)`, n: Math.round(s * Math.SQRT2), tol: 1, why: `${s} × √2 ≈ ${fmt(s * Math.SQRT2, 1)}` }; },
    () => { const [x, y, z, d] = pick([[1, 2, 2, 3], [2, 3, 6, 7], [2, 4, 4, 6], [4, 4, 7, 9]]); return { q: `가로 ${x}, 세로 ${y}, 높이 ${z}만큼 떨어진 두 점 사이의 거리는?`, n: d, tol: .01, why: `√(${x * x} + ${y * y} + ${z * z}) = √${d * d} = ${d}` }; },
    () => { const a = pick([30, 40, 50]), b = pick([30, 45, 60]), d = pick([60, 70, 80, 100, 120]); return a + b > d ? { q: `반지름이 ${a}, ${b}인 두 원의 중심이 ${d}만큼 떨어져 있습니다. 얼마나 겹쳤을까요?`, n: a + b - d, tol: .01, why: `${a} + ${b} − ${d} = ${a + b - d}` } : { q: `반지름이 ${a}, ${b}인 두 원의 중심이 ${d}만큼 떨어져 있습니다. 두 원 사이의 틈은?`, n: d - a - b, tol: .01, why: `${d} − (${a} + ${b}) = ${d - a - b}` }; },
    () => ({ q: '이동 입력을 언제나 길이 1로 맞추면 생기는 문제는?', o: ['스틱을 살짝 기울여도 최고 속력으로 움직인다', '대각선이 더 빨라진다', '뒤로 갈 수 없다', '속력이 0이 된다'], a: 0, why: '길이가 1보다 클 때만 나눠야 천천히 걷는 입력이 남습니다.' }),
  ],
};
