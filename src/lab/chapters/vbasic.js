// 글과 그림을 함께 담은 장 하나. 구조 설명은 index.js 에 있다.
import { $, D2R, fmt, PN, hyp, clamp, pal, alpha, rnd, pick, Cv, View, seg, rng, segHTML, rngHTML, smooth } from '../engine.js';

// "점과 벡터" 그림에 나오는 세 곳. 집에서 잰 자리로 적는다
const PLACE = { home: ['집', 0, 0], school: ['학교', -2, 0], store: ['편의점', 3, 2] };
/** 작은 건물 그림. 바닥 가운데가 (x, y) 화소에 온다 */
function icon(c, k, x, y) {
  const box = (a, b, w, h, col) => { c.fillStyle = col; c.fillRect(x + a, y + b, w, h); }, w = k === 'school' ? 38 : 26, h = k === 'home' ? 16 : 20;
  box(-w / 2, -h, w, h, pal.ink);
  if (k === 'home') { c.beginPath(); c.moveTo(x - 18, y - h); c.lineTo(x, y - h - 13); c.lineTo(x + 18, y - h); c.closePath(); c.fill(); }
  if (k === 'school') { box(-1, -h - 16, 2, 16, pal.ink); box(1, -h - 16, 11, 7, pal.r); for (const a of [-14, 7]) box(a, -h + 5, 7, 6, pal.halo); }
  if (k === 'store') { box(-16, -h - 4, 32, 8, pal.b); box(-9, -h + 8, 8, 6, pal.halo); }
  box(k === 'store' ? 3 : -3, -9, 6, 9, pal.halo);
}

export default {
  id: 'vbasic',
  short: '벡터의 기본',
  title: '벡터의 기본',
  lead: `벡터는 크기와 방향을 함께 나타내는 값입니다. 속도와 힘, 이동량, 바라보는 방향처럼 얼마나와 어느 쪽이 모두 필요한 값을 (x, y)나 (x, y, z)로 적습니다.`,
  tip: S => S.mode === 'origin' ? '원점을 끌어서 옮길 수 있습니다' : '화살표 끝과 점을 끌어 옮길 수 있고, Shift를 누르면 눈금에 붙지 않습니다',
  viz: `<canvas id="cv-vb"></canvas>`,
  bar: segHTML('vb-mode', [['vec', '벡터 하나'], ['origin', '점과 벡터'], ['pts', '두 점 사이']]),
  controls: `<div id="vb-c1">${rngHTML('vb-x', 'x 성분', -6, 6, .5, 'xc')}${rngHTML('vb-y', 'y 성분', -6, 6, .5, 'yc')}${rngHTML('vb-r', '크기 r', 0, 8, .1)}${rngHTML('vb-th', '방향 θ', -180, 180, 1)}</div>
    <div id="vb-c2">${rngHTML('vb-sp', '속도 (칸/초)', .5, 6, .5)}</div>
    <div id="vb-c3"><p class="note">원점으로 잡을 곳</p>${segHTML('vb-org', Object.entries(PLACE).map(([k, p]) => [k, p[0]]))}</div>`,
  story: [
    { h: '성분', t: `v = (3, 2)는 오른쪽으로 3, 위로 2만큼 가는 벡터입니다. 점선으로 그린 두 길이를 x 성분과 y 성분이라 부르고, 성분이 같으면 어디에서 시작하든 같은 벡터입니다.`, to: { mode: 'vec', x: 3, y: 2 } },
    { h: '점과 벡터', t: `집을 원점 (0, 0)으로 잡으면 <b class="cb">편의점의 위치</b>는 (3, 2)입니다. 원점을 학교로 옮기면 재는 곳이 달라져서 편의점의 좌표가 (5, 2)로 바뀝니다. 집에서 편의점까지 <b class="ca">걸어간 양</b>은 그대로라서 벡터는 계속 (3, 2)입니다.`, to: { mode: 'origin', ox: 0, oy: 0 }, then: { ox: -2 }, ms: 2200 },
    { h: '크기', t: `두 성분은 서로 직각이라서 벡터가 직각삼각형의 빗변이 됩니다. 그래서 §pytha의 식으로 √(x² + y²)를 계산하면 크기가 나오고, (3, 4)로 바꾸면 5가 됩니다.`, to: { mode: 'vec', x: 3, y: 2 }, then: { x: 3, y: 4 } },
    { h: '정규화', t: `벡터를 자기 크기로 나누면 방향은 그대로이고 길이가 1인 <b class="cr">단위벡터</b>가 됩니다. v를 어디로 옮겨도 단위벡터의 끝은 반지름이 1인 원 위에 있습니다.`, to: { x: -4, y: 3 } },
    { h: '크기와 각도', t: `크기 r과 각도 θ를 알면 (r cos θ, r sin θ)로 성분을 구합니다. 크기가 5이고 각도가 60°이면 (2.5, 4.33)인데, §trig의 원 위의 점에 r을 곱한 결과입니다.`, to: { x: 2.5, y: 4.33 } },
    { h: '두 점 사이의 벡터', t: `A에서 B로 가는 벡터는 도착점에서 출발점을 뺀 B − A입니다. 이 벡터의 크기가 두 점 사이의 거리입니다.`, to: { mode: 'pts', ax: -4, ay: -2, bx: 3, by: 2.5, sp: 2 } },
    { h: '추적 이동', t: `B − A를 정규화한 방향에 속도와 시간을 곱하면 이번 프레임에 움직일 양이 나옵니다. 초록 점은 1초마다 도착하는 자리라서 속도를 올리면 간격이 벌어집니다.`, to: { sp: 1 }, then: { sp: 4 } },
  ],
  why: [
    ['점과 벡터', `(3, 2)를 점으로 읽으면 위치이고, 벡터로 읽으면 이동량입니다. 숫자는 같아도 뜻이 달라서 원점을 옮기면 점의 좌표만 바뀝니다. 벡터는 도착점에서 출발점을 뺀 값이라, 두 점의 좌표가 같이 바뀌면 빼면서 사라집니다. §affine에서 이 차이를 다룹니다.`],
    ['단위벡터를 따로 쓰는 이유', `총알이 날아갈 방향처럼 크기가 필요 없는 값은 길이를 1로 맞춰 둡니다. 여기에 속력을 곱하면 원하는 크기의 속도가 바로 나옵니다.`],
    ['3차원의 크기', `밑면에서 구한 √(x² + y²)와 높이 z가 다시 직각이라서 √(x² + y² + z²)가 됩니다.`],
  ],
  uses: [
    ['적이 플레이어를 쫓아감', `pos += normalize(target - pos) * speed * dt`],
    ['공격 사거리', `length(target - pos) < range`],
    ['총알의 속도', `direction * speed`],
  ],
  mistakes: [
    `A에서 B로 가는 방향을 A − B로 쓰면 정반대로 움직입니다.`,
    `길이가 0인 벡터를 정규화하면 0으로 나누게 됩니다. 언리얼의 GetSafeNormal은 이때 0 벡터를 돌려줍니다.`,
    `거리의 크고 작음만 비교할 때는 제곱근이 필요 없습니다. SizeSquared끼리 비교하면 계산이 줄어듭니다.`,
    `대각선 입력 (1, 1)을 그대로 쓰면 길이가 약 1.41이라 대각선으로 움직일 때만 빨라집니다.`,
  ],
  missions: [
    { t: `벡터의 크기를 5로 만들기`, c: S => S.mode === 'vec' && Math.abs(hyp(S.x, S.y) - 5) < 1e-6 },
    { t: `왼쪽 아래를 가리키게 만들기`, c: S => S.mode === 'vec' && S.x < 0 && S.y < 0 },
    { t: `점과 벡터에서 원점을 편의점으로 옮겨 편의점의 좌표를 (0, 0)으로 만들기`, c: S => S.mode === 'origin' && S.ox === 3 && S.oy === 2 },
    { t: `방향을 90°로 만들기`, c: S => S.mode === 'vec' && hyp(S.x, S.y) > 0 && Math.abs(Math.atan2(S.y, S.x) / D2R - 90) < .5 },
    { t: `적이 1초 안에 도착하게 만들기`, c: S => S.mode === 'pts' && hyp(S.bx - S.ax, S.by - S.ay) > 0 && hyp(S.bx - S.ax, S.by - S.ay) / S.sp <= 1 },
  ],
  state: { mode: 'vec', x: 3, y: 2, ax: -4, ay: -2, bx: 3, by: 2.5, sp: 2, go: -1, ox: 0, oy: 0 },
  // 재생 막대가 움직일 값. v 는 재생을 시작할 때의 값이고 u 는 0에서 1까지의 진행률이다
  play: S => {
    if (S.mode === 'vec') return { ms: 2400, lin: true, at: (u, v) => ({ x: v.x * smooth(u * 2), y: v.y * smooth(u * 2 - 1) }) };
    if (S.mode === 'origin') return { ms: 4200, lin: true, at: u => ({ ox: -2 * (smooth(u * 2.4) - smooth(u * 2.4 - 1.4)), oy: 0 }) }; // 학교에 갔다가 집으로 돌아온다
    const L = hyp(S.bx - S.ax, S.by - S.ay); return L > 1e-9 ? { ms: clamp(L / S.sp, .3, 12) * 1000, lin: true, at: u => ({ go: u }) } : null;
  },
  init(ch) {
    const S = ch.S, cv = ch.cv = new Cv($('#cv-vb'), () => draw()), v = new View(cv, (w, h) => [0, 0, w, h], [-6, 6, -6, 6]);
    cv.handles = [{ v, get: () => S.mode === 'vec' ? [S.x, S.y] : null, set: (x, y) => { S.x = clamp(x, -7, 7); S.y = clamp(y, -7, 7); ch.up(); } },
    { v, get: () => S.mode === 'pts' ? [S.ax, S.ay] : null, set: (x, y) => { S.ax = clamp(x, -7, 7); S.ay = clamp(y, -7, 7); ch.up(); } },
    { v, get: () => S.mode === 'pts' ? [S.bx, S.by] : null, set: (x, y) => { S.bx = clamp(x, -7, 7); S.by = clamp(y, -7, 7); ch.up(); } },
    { v, get: () => S.mode === 'origin' ? [S.ox, S.oy] : null, set: (x, y) => { S.ox = clamp(x, -3, 4); S.oy = clamp(y, -1, 3); ch.up(); } }];
    const at = k => [PLACE[k][1] - S.ox, PLACE[k][2] - S.oy], minus = x => fmt(x, 1).replace('-', '−'), pt = p => `(${minus(p[0])}, ${minus(p[1])})`;
    /** 세 곳과 화살표는 제자리에 두고 원점과 눈금만 옮긴다 */
    function drawOrigin() {
      const O = [S.ox, S.oy], B = PLACE.store.slice(1), b = [-3.1, 4.5, -1.6, 3.6], g = S.ox <= B[0] ? 1 : -1;
      v.fit([b[0] - O[0], b[1] - O[0], b[2] - O[1], b[3] - O[1]]); v.grid({ labels: false }); v.fit(b);
      const [x0, x1, y0, y1] = v.ext(); v.line([x0, O[1]], [x1, O[1]], alpha(pal.ink, .45), 2); v.line([O[0], y0], [O[0], y1], alpha(pal.ink, .45), 2);
      for (let i = Math.ceil(x0 - O[0]); i <= x1 - O[0]; i++) if (i) v.text([O[0] + i, O[1]], minus(i), pal.muted, 0, 15, 12, 'center');
      for (let j = 1; j <= y1 - O[1]; j++) v.text([O[0], O[1] + j], String(j), pal.muted, -8, 4, 12, 'right');
      v.line(O, [B[0], O[1]], pal.xc, 3, [7, 5]); v.line([B[0], O[1]], B, pal.yc, 3, [7, 5]);
      const q = at('store'); if (Math.abs(q[0]) > .6) v.text([B[0] - g * .1, O[1]], `가로 ${fmt(q[0], 1)}`, pal.xc, 0, -9, 14, g > 0 ? 'right' : 'left'); if (Math.abs(q[1]) > .4) v.text([B[0], (O[1] + B[1]) / 2], `세로 ${fmt(q[1], 1)}`, pal.yc, 9, 5, 14);
      const e = 8 / v.sx / hyp(...B); v.arrow([0, 0], [B[0] * (1 - e), B[1] * (1 - e)], pal.a, 5); v.text([1.5, 1], '걸어간 양 (3, 2)', pal.a, -14, -12, 15, 'right');
      for (const k in PLACE) {
        const p = PLACE[k].slice(1), up = k === 'store'; icon(v.c, k, v.X(p[0]) - (k === 'home' ? 24 : 0), v.Y(p[1]) - 10); v.dot(p, up ? pal.b : pal.ink, 6);
        v.text(p, `${PLACE[k][0]} ${pt(at(k))}`, up ? pal.b : pal.ink, 0, up ? -46 : 36, 15, 'center');
      }
      v.dot(O, pal.r, 9); v.text(O, '원점', pal.r, 0, O[1] ? 24 : 56, 14, 'center');
    }
    function draw() {
      if (S.mode === 'origin') return drawOrigin();
      v.fit([-6, 6, -6, 6]); v.grid();
      if (S.mode === 'vec') {
        const { x, y } = S, r = hyp(x, y), th = Math.atan2(y, x), c = v.c;
        c.setLineDash([3, 5]); c.strokeStyle = pal.muted; c.lineWidth = 1.2; c.beginPath(); c.arc(v.X(0), v.Y(0), v.sx, 0, 7); c.stroke(); c.setLineDash([]);
        v.text([x >= 0 ? -.72 : .72, y >= 0 ? -.72 : .72], '크기 1', pal.muted, x >= 0 ? -4 : 4, y >= 0 ? 14 : -4, 12, x >= 0 ? 'right' : 'left');
        v.line([0, 0], [x, 0], pal.xc, 3, [7, 5]); v.line([x, 0], [x, y], pal.yc, 3, [7, 5]);
        v.text([x / 2, 0], `x = ${fmt(x, 2)}`, pal.xc, -22, y >= 0 ? 20 : -10, 13); v.text([x, y / 2], `y = ${fmt(y, 2)}`, pal.yc, x >= 0 ? 8 : -64, 4, 13);
        if (r > 1e-9) { v.arc(Math.min(1.1, r * .4), 0, th, pal.ink, 'θ'); v.arrow([0, 0], [x, y], pal.a, 4, `v = (${fmt(x, 2)}, ${fmt(y, 2)})`); v.arrow([0, 0], [x / r, y / r], pal.r, 3); v.text([x / r, y / r], 'v̂', pal.r, 6, 18); v.dot([x, y], pal.a, 7); }
      } else {
        const A = [S.ax, S.ay], B = [S.bx, S.by], d = [B[0] - A[0], B[1] - A[1]], L = hyp(...d);
        if (L > 1e-9) {
          const u = [d[0] / L, d[1] / L];
          for (let k = 1; k * S.sp < L; k++) { const q = [A[0] + u[0] * S.sp * k, A[1] + u[1] * S.sp * k]; v.dot(q, alpha(pal.r, .7), 4, false); v.text(q, `${k}초`, pal.r, 6, 16, 12); }
          v.arrow(A, B, pal.a, 3.5); v.text([(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], `B − A = (${fmt(d[0], 2)}, ${fmt(d[1], 2)})`, pal.a, 8, -10, 13);
          v.arrow(A, [A[0] + u[0], A[1] + u[1]], pal.r, 3);
        }
        v.dot(A, pal.ink, 8); v.text(A, 'A 플레이어', pal.ink, -30, 26); v.dot(B, pal.b, 8); v.text(B, 'B 적', pal.b, 10, -10);
        if (S.go >= 0 && L > 1e-9) { const q = [A[0] + d[0] * S.go, A[1] + d[1] * S.go]; v.dot(q, pal.r, 10); v.text(q, `${fmt(S.go * L / S.sp, 1)}초`, pal.r, 14, 24, 14); }
      }
    }
    ch.ui = [seg('vb-mode', () => S.mode, m => { S.mode = m; ch.up(); }),
    rng('vb-x', () => +S.x.toFixed(2), x => { S.x = x; ch.up(); }), rng('vb-y', () => +S.y.toFixed(2), y => { S.y = y; ch.up(); }),
    rng('vb-r', () => +hyp(S.x, S.y).toFixed(1), r => { const t = Math.atan2(S.y, S.x); S.x = +(r * Math.cos(t)).toFixed(3); S.y = +(r * Math.sin(t)).toFixed(3); ch.up(); }),
    rng('vb-th', () => Math.round(Math.atan2(S.y, S.x) / D2R), t => { const r = hyp(S.x, S.y) || 1; S.x = +(r * Math.cos(t * D2R)).toFixed(3); S.y = +(r * Math.sin(t * D2R)).toFixed(3); ch.up(); }, t => t + '°'),
    rng('vb-sp', () => S.sp, s => { S.sp = s; ch.up(); }, s => s + ' /초'),
    seg('vb-org', () => Object.keys(PLACE).find(k => PLACE[k][1] === S.ox && PLACE[k][2] === S.oy), k => { [, S.ox, S.oy] = PLACE[k]; ch.up(); })];
    ch.calc = () => {
      $('#vb-c1').hidden = S.mode !== 'vec'; $('#vb-c2').hidden = S.mode !== 'pts'; $('#vb-c3').hidden = S.mode !== 'origin';
      if (S.mode === 'origin') { const a = at('home'), b = at('store'); return `<div>편의점의 위치 <b class="cb">${pt(b)}</b></div><div>집의 위치 <b>${pt(a)}</b></div><p class="fml">걸어간 양 = 편의점 − 집</p><div>(${fmt(b[0], 1)} − ${PN(a[0], 1)}, ${fmt(b[1], 1)} − ${PN(a[1], 1)})</div><div class="big ca">(3, 2)</div><div class="note">원점을 옮기면 위의 두 위치는 바뀌고, 뺀 값은 바뀌지 않습니다.</div>`; }
      if (S.mode === 'vec') {
        const { x, y } = S, r = hyp(x, y), th = Math.atan2(y, x) / D2R;
        return `<p class="fml">|v| = √(x² + y²)</p><div>√(${PN(x)}² + ${PN(y)}²) = √${fmt(x * x + y * y)}</div><div class="big ca">${fmt(r)}</div>
          <div>방향 atan2(${fmt(y)}, ${fmt(x)}) = <b>${fmt(th, 1)}°</b></div>
          <div>단위벡터 <b class="cr">${r ? `(${fmt(x / r)}, ${fmt(y / r)})` : '없음'}</b></div>`;
      }
      const d = [S.bx - S.ax, S.by - S.ay], L = hyp(...d), u = L ? [d[0] / L, d[1] / L] : [0, 0];
      return `<p class="fml">B − A</p><div>(${fmt(S.bx)} − ${PN(S.ax)}, ${fmt(S.by)} − ${PN(S.ay)}) = <b class="ca">(${fmt(d[0])}, ${fmt(d[1])})</b></div>
        <div class="big ca">거리 ${fmt(L)}</div>
        <div>방향 <b class="cr">(${fmt(u[0])}, ${fmt(u[1])})</b></div><div>속도 ${fmt(S.sp)}로 <b>${L ? fmt(L / S.sp, 2) : 0}초</b></div>
        <div>60fps 한 프레임의 이동량 (${fmt(u[0] * S.sp / 60, 4)}, ${fmt(u[1] * S.sp / 60, 4)})</div>`;
    };
  },
  quiz: [
    () => { const [a, b] = pick([[3, 4], [5, 12], [6, 8], [8, 15], [1, 2], [2, 3], [-4, 2]]); return { q: `벡터 (${a}, ${b})의 크기는? (소수 둘째 자리까지)`, n: hyp(a, b), tol: .01, why: `√(${a}² + ${b}²) = √${a * a + b * b} ≈ ${fmt(hyp(a, b), 3)}` }; },
    () => ({ q: '벡터 (3, 4)를 정규화하면?', o: ['(0.6, 0.8)', '(3, 4)', '(0.75, 1)', '(1, 1)'], a: 0, why: '크기 5로 나누면 (3 ÷ 5, 4 ÷ 5) = (0.6, 0.8)입니다.' }),
    () => ({ q: '플레이어 위치 A에서 적 위치 B로 향하는 벡터는?', o: ['B − A', 'A − B', 'A + B', 'A × B'], a: 0, why: '도착점에서 출발점을 뺍니다.' }),
    () => ({ q: '입력 (1, 1)을 그대로 이동에 쓰면 어떻게 될까요?', o: ['대각선 이동이 약 1.41배 빨라진다', '대각선으로 못 간다', '항상 멈춘다', '아무 문제 없다'], a: 0, why: '크기가 √2, 약 1.41이기 때문입니다. 정규화하거나 크기를 1로 제한합니다.' }),
    () => { const A = [rnd(-5, 2), rnd(-5, 2)], B = [rnd(-1, 6), rnd(-1, 6)]; const L = hyp(B[0] - A[0], B[1] - A[1]); return { q: `A(${A[0]}, ${A[1]})와 B(${B[0]}, ${B[1]}) 사이 거리는? (소수 둘째 자리까지)`, n: L, tol: .01, why: `B − A = (${B[0] - A[0]}, ${B[1] - A[1]}), 길이 √${(B[0] - A[0]) ** 2 + (B[1] - A[1]) ** 2} ≈ ${fmt(L, 3)}` }; },
    () => { const r = pick([2, 4, 5, 10]), th = pick([30, 60, 120, 150, 210, 300]); return { q: `크기 ${r}, 각도 ${th}°인 벡터의 y 성분은? (소수 둘째 자리까지)`, n: r * Math.sin(th * D2R), tol: .01, why: `y = r·sin θ = ${r} × sin ${th}° = ${fmt(r * Math.sin(th * D2R), 3)}` }; },
  ],
};
