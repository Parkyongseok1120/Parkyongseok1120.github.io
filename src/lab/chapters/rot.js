// 글과 그림을 함께 담은 장 하나. 구조 설명은 index.js 에 있다.
import { $, fmt, PN, num, hyp, clamp, pal, alpha, rnd, Cv, View, Orbit, seg, rng, segHTML, rngHTML, D2R, TAU } from '../engine.js';
import { axisQuat, turn } from '../math3.js';

function comOf(ms) { const M = ms.reduce((s, q) => s + q.m, 0); return [ms.reduce((s, q) => s + q.m * q.p[0], 0) / M, ms.reduce((s, q) => s + q.m * q.p[1], 0) / M]; }
function boxI(S) { const m = S.mm; return [m * (S.h ** 2 + S.d ** 2) / 12, m * (S.w ** 2 + S.d ** 2) / 12, m * (S.w ** 2 + S.h ** 2) / 12]; }

export default {
  id: 'rot',
  short: '무게중심과 관성',
  title: '무게중심과 관성',
  lead: `무게중심은 질량이 큰 쪽에 비중을 두고 구한 평균 위치이고, 관성 모멘트는 물체를 돌리기 어려운 정도입니다. §motion에서 힘이 가속도를 만들었던 것처럼, 회전에서는 토크를 관성 모멘트로 나눈 값이 각가속도가 됩니다.`,
  tip: (S) => S.mode === 'pts' ? '질량과 회전축을 끌어서 옮길 수 있습니다' : '끌면 회전하고, 휠로 확대합니다',
  viz: `<canvas id="cv-rot"></canvas><canvas id="cv-rot3" class="orbit" hidden></canvas>`,
  bar: segHTML('rot-mode', [['pts', '질량 네 개'], ['box', '상자']]),
  controls: `<div id="rot-c1">${segHTML('rot-sel', [['0', 'A'], ['1', 'B'], ['2', 'C'], ['3', 'D']])}${rngHTML('rot-m', '질량', .5, 5, .5, 'b')}</div>
    <div id="rot-c2">${rngHTML('rot-w', 'X 길이 m', .1, 3, .1, 'xc')}${rngHTML('rot-h', 'Y 길이 m', .1, 3, .1, 'yc')}${rngHTML('rot-d', 'Z 길이 m', .1, 3, .1, 'zc')}${rngHTML('rot-mm', '질량', 1, 100, 1)}</div>`,
  story: [
    { h: '무게중심', t: `1kg짜리 질량이 네 개 있을 때 <b class="cr">무게중심</b>은 네 위치의 평균입니다. 이 점을 받치면 어느 쪽으로도 기울지 않습니다.`, to: { mode: 'pts', sel: 0 } },
    { h: '질량의 비중', t: `A를 5kg으로 늘리면 무게중심이 A 쪽으로 옮겨 갑니다. 위치마다 질량을 곱해서 더한 뒤 전체 질량으로 나누기 때문에 무거운 쪽이 더 많이 반영됩니다.`, to: { m0: 1 }, then: { m0: 5 } },
    { h: '관성 모멘트', t: `회전축에서 질량까지의 거리 r을 제곱하고 질량을 곱해서 모두 더하면 관성 모멘트 I가 됩니다. 거리가 2배로 멀어지면 돌리는 데 드는 토크가 4배로 늘어납니다.`, to: { pvcm: 1 } },
    { h: '평행축 정리', t: `회전축을 무게중심에서 d만큼 옮기면 I가 Md²만큼 커집니다. 더해지는 값이 0보다 작을 수 없으므로 무게중심을 지나는 축이 가장 돌리기 쉽습니다.`, to: { pvx: 3, pvy: -3 } },
    { h: '3D 물체의 관성', t: `길이가 2m인 막대는 긴 축을 중심으로 돌리기는 쉽지만 옆으로 눕혀 돌리기는 어렵습니다. 축마다 값이 달라서 3×3 행렬인 관성 텐서로 나타냅니다.`, to: { mode: 'box', w: 2, h: .2, d: .2, mm: 10 } },
  ],
  why: [
    ['r을 제곱하는 이유', `회전축에서 멀수록 같은 각속도에서 더 빨리 움직여야 하고, 같은 힘이 만드는 토크도 거리에 비례합니다. 거리가 두 번 곱해져 r²이 됩니다.`],
    ['관성 텐서의 대각선', `축에 맞춰 놓은 상자처럼 대칭인 물체는 대각선에만 값이 있습니다. 질량이 한쪽으로 치우치면 나머지 칸에도 값이 생겨 회전하면서 축이 흔들립니다.`],
    ['단위 바꾸기', `언리얼은 길이가 cm라서 관성의 단위가 kg·cm²입니다. 1m²이 10,000cm²이므로 kg·m²로 구한 값에 10,000을 곱해야 같은 값이 됩니다.`],
  ],
  uses: [
    ['차량의 전복 방지', `무게중심을 낮춤, Center Of Mass Offset`],
    ['무기의 무게감', `손잡이에서 먼 곳이 무거울수록 천천히 휘두름`],
    ['회전하는 문과 레버', `AngularAcceleration = Torque / Inertia`],
    ['물리 바디 확인', `UPrimitiveComponent::GetInertiaTensor`],
  ],
  mistakes: [
    `질량을 곱하지 않고 위치만 평균 내면 무거운 쪽이 반영되지 않습니다.`,
    `관성 모멘트에서 거리의 제곱을 빼먹으면 먼 질량의 영향이 작게 나옵니다.`,
    `메시의 피벗을 무게중심으로 보고 힘을 주면 물체가 예상하지 못한 방향으로 돕니다.`,
  ],
  missions: [
    { t: `질량 하나를 5kg으로 늘려 무게중심이 옮겨 가는지 보기`, c: S => S.mode === 'pts' && S.ms.some(p => p.m >= 5) },
    { t: `회전축을 무게중심에 맞춰 I를 가장 작게 만들기`, c: S => S.mode === 'pts' && S.dcm < .3 },
    { t: `회전축을 무게중심에서 3m 이상 떨어뜨리기`, c: S => S.mode === 'pts' && S.dcm >= 3 },
    { t: `상자의 가장 긴 변을 가장 짧은 변의 5배 이상으로 만들기`, c: S => S.mode === 'box' && Math.max(S.w, S.h, S.d) >= 5 * Math.min(S.w, S.h, S.d) },
  ],
  state: { mode: 'pts', ms: [{ p: [-3, 1], m: 1 }, { p: [2, 2.5], m: 1 }, { p: [3, -2], m: 1 }, { p: [-1.5, -3], m: 1 }], sel: 0, pv: [0, 0], w: 1, h: .6, d: .4, mm: 10, dcm: 0, spin: 0, sax: 0 },
  apply(S, st) { if (st.pvcm) S.pv = comOf(S.ms).map(v => +v.toFixed(2)); },
  // 재생 막대가 움직일 값. v 는 재생을 시작할 때의 값이고 u 는 0에서 1까지의 진행률이다
  play: S => {
    if (S.mode === 'pts') { // 토크 10 N·m 로 5초 동안 돌린다. 너무 빨라지면 여섯 바퀴에서 끝낸다
      const al = 10 / Math.max(1e-6, S.ms.reduce((s, q) => s + q.m * ((q.p[0] - S.pv[0]) ** 2 + (q.p[1] - S.pv[1]) ** 2), 0)), T = Math.min(5, Math.sqrt(12 * TAU / al));
      return { ms: T * 1000, lin: true, at: u => ({ spin: .5 * al * (T * u) ** 2 }) };
    }
    const I = boxI(S), mn = Math.min(...I); // 세 축을 같은 토크로 2초씩 돌린다
    return { ms: 6000, lin: true, at: u => { const k = Math.min(2, Math.floor(u * 3)); return { sax: k, spin: 3 * Math.PI * mn / I[k] * (u * 3 - k) ** 2 }; } };
  },
  init(ch) {
    const S = ch.S;
    // 단계에서 A의 질량과 회전축을 숫자처럼 움직이게 한다
    Object.defineProperties(S, { m0: { configurable: true, get: () => S.ms[0].m, set: x => { S.ms[0].m = x; } }, pvx: { configurable: true, get: () => S.pv[0], set: x => { S.pv = [x, S.pv[1]]; } }, pvy: { configurable: true, get: () => S.pv[1], set: y => { S.pv = [S.pv[0], y]; } } });
    const cv = ch.cv = new Cv($('#cv-rot'), () => draw());
    const v = new View(cv, (w, h) => [0, 0, w, h], [-6, 6, -4.6, 4.6]);
    const o3 = ch.o3 = new Orbit($('#cv-rot3'), O => draw3(O), 7, true);
    /** 재생하는 동안 회전축 둘레로 돌아간 자리. k 가 -1이면 거꾸로 돌려 원래 자리를 구한다 */
    const at = (p, k = 1) => { const c = Math.cos(S.spin), s = Math.sin(S.spin) * k, x = p[0] - S.pv[0], y = p[1] - S.pv[1]; return [S.pv[0] + x * c - y * s, S.pv[1] + x * s + y * c]; };
    cv.handles = [...S.ms.map((q, i) => ({ v, get: () => S.mode === 'pts' ? at(q.p) : null, set: (x, y) => { [x, y] = at([x, y], -1); q.p = [clamp(x, -5.5, 5.5), clamp(y, -4.4, 4.4)]; S.sel = i; ch.up(); } })),
    { v, get: () => S.mode === 'pts' ? S.pv : null, set: (x, y) => { S.pv = [clamp(x, -5.5, 5.5), clamp(y, -4.4, 4.4)]; ch.up(); } }];
    function draw() {
      v.fit(); v.grid(); const cm = at(comOf(S.ms)), ms = S.ms.map(q => ({ p: at(q.p), m: q.m }));
      ms.forEach((q, i) => { v.line(S.pv, q.p, alpha(pal.muted, .6), 1.5, [4, 4]); const r = hyp(q.p[0] - S.pv[0], q.p[1] - S.pv[1]); v.text([q.p[0] * .62 + S.pv[0] * .38, q.p[1] * .62 + S.pv[1] * .38], `r ${fmt(r, 2)}`, pal.muted, 4, -4, 12); });
      ms.forEach((q, i) => { v.dot(q.p, i === S.sel ? pal.b : pal.a, 6 + q.m * 3); v.text(q.p, `${'ABCD'[i]} ${fmt(q.m, 1)}kg`, i === S.sel ? pal.b : pal.a, 12 + q.m * 2, -8, 13); });
      const c = v.c, X = v.X(cm[0]), Y = v.Y(cm[1]); c.strokeStyle = pal.r; c.lineWidth = 3; c.beginPath(); c.arc(X, Y, 10, 0, 7); c.moveTo(X - 14, Y); c.lineTo(X + 14, Y); c.moveTo(X, Y - 14); c.lineTo(X, Y + 14); c.stroke(); v.text(cm, '무게중심', pal.r, 14, 22, 13);
      const PX = v.X(S.pv[0]), PY = v.Y(S.pv[1]); c.strokeStyle = pal.ink; c.lineWidth = 3; c.beginPath(); c.moveTo(PX - 9, PY); c.lineTo(PX + 9, PY); c.moveTo(PX, PY - 9); c.lineTo(PX, PY + 9); c.stroke(); v.text(S.pv, '회전축', pal.ink, 10, -10, 13);
    }
    function draw3(O) {
      const s = 1.5 / Math.max(S.w, S.h, S.d), a = S.w * s, b = S.h * s, d = S.d * s;
      for (let i = -3; i <= 3; i++) { O.line([i, -3, 0], [i, 3, 0], pal.grid, 1); O.line([-3, i, 0], [3, i, 0], pal.grid, 1); }
      const P = [-1, 1].flatMap(x => [-1, 1].flatMap(y => [-1, 1].map(z => turn(axisQuat([0, 1, 2].map(k => +(k === S.sax)), S.spin / D2R), [x * a, y * b, z * d]))));
      const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]].map(([i, j]) => [P[i], P[j]]);
      O.poly([P[0], P[2], P[6], P[4]], alpha(pal.a, .12)); O.lines(E, pal.a, 2.5);
      const I = boxI(S), mn = Math.min(...I), L = 2.3;
      [['X', [1, 0, 0], 'xc'], ['Y', [0, 1, 0], 'yc'], ['Z', [0, 0, 1], 'zc']].forEach(([n, u, k], i) => { const e = I[i] === mn; O.line(u.map(x => -x * L), u.map(x => x * L), pal[k], e ? 5 : 2, e ? null : [6, 4]); O.text(u.map(x => x * L), `${n}축 ${fmt(I[i], 3)}${e ? ', 가장 돌리기 쉬움' : ''}`, pal[k]); });
    }
    ch.ui = [seg('rot-mode', () => S.mode, v => { S.mode = v; $('#cv-rot').hidden = v !== 'pts'; $('#cv-rot3').hidden = v === 'pts'; v === 'pts' ? cv.resize() : o3.resize(); ch.up(); }),
    seg('rot-sel', () => S.sel, v => { S.sel = +v; ch.up(); }), rng('rot-m', () => S.ms[S.sel].m, v => { S.ms[S.sel].m = v; ch.up(); }, v => v + 'kg'),
    rng('rot-w', () => +S.w.toFixed(1), v => { S.w = v; ch.up(); }), rng('rot-h', () => +S.h.toFixed(1), v => { S.h = v; ch.up(); }), rng('rot-d', () => +S.d.toFixed(1), v => { S.d = v; ch.up(); }), rng('rot-mm', () => Math.round(S.mm), v => { S.mm = v; ch.up(); }, v => v + 'kg')];
        ch.render = () => { $('#cv-rot').hidden = S.mode !== 'pts'; $('#cv-rot3').hidden = S.mode === 'pts'; if (S.mode === 'pts') cv.render(); else { if (!o3.w) o3.resize(); else o3.render(); } };
    ch.calc = () => {
      $('#rot-c1').hidden = S.mode !== 'pts'; $('#rot-c2').hidden = S.mode !== 'box';
      if (S.mode === 'pts') {
        const M = S.ms.reduce((s, q) => s + q.m, 0), cm = comOf(S.ms), I2 = c => S.ms.reduce((s, q) => s + q.m * ((q.p[0] - c[0]) ** 2 + (q.p[1] - c[1]) ** 2), 0), Ip = I2(S.pv), Ic = I2(cm), d = hyp(S.pv[0] - cm[0], S.pv[1] - cm[1]); S.dcm = d;
        return `<p class="fml">무게중심 Σmp ÷ Σm</p><div>전체 질량 ${fmt(M, 1)}kg</div><div class="big cr">(${fmt(cm[0], 2)}, ${fmt(cm[1], 2)})</div>
          <p class="fml">관성 모멘트 I = Σmr²</p><div>${S.ms.map(q => `${fmt(q.m, 1)} × ${fmt((q.p[0] - S.pv[0]) ** 2 + (q.p[1] - S.pv[1]) ** 2, 2)}`).join(' + ')}</div><div class="big">${fmt(Ip, 2)} kg·m²</div>
          <div>무게중심을 지나는 축 ${fmt(Ic, 2)}, d = ${fmt(d, 2)}</div><div>${fmt(Ic, 2)} + ${fmt(M, 1)} × ${fmt(d * d, 2)} = ${fmt(Ic + M * d * d, 2)}</div>
          <div>토크 10 N·m를 주면 각가속도 <b>${fmt(10 / Ip, 3)} rad/s²</b></div>`;
      }
      const I = boxI(S);
      return `<p class="fml">I<sub>x</sub> = m(Y² + Z²) ÷ 12</p><div>${fmt(S.mm, 0)} × (${fmt(S.h * S.h, 2)} + ${fmt(S.d * S.d, 2)}) ÷ 12 = ${fmt(I[0], 3)}</div>
        <div class="mrow"><span class="mat" style="grid-template-columns:repeat(3,auto)">${[I[0], 0, 0, 0, I[1], 0, 0, 0, I[2]].map(v => `<span>${fmt(v, 3)}</span>`).join('')}</span> kg·m²</div>
        <div>언리얼 단위 (${I.map(x => num(x * 1e4, 0)).join(', ')}) kg·cm²</div><div>가장 돌리기 쉬운 축 <b class="cr">${'XYZ'[I.indexOf(Math.min(...I))]}</b></div>`;
    };
  },
  quiz: [
    () => ({ q: '질량이 서로 다른 점들의 무게중심을 구하는 식은?', o: ['Σ(질량 × 위치) ÷ Σ질량', 'Σ위치 ÷ 개수', 'Σ(질량 × 위치²)', '가장 무거운 점의 위치'], a: 0, why: '질량을 비중으로 삼은 평균입니다.' }),
    () => ({ q: '질량이 회전축에서 2배 멀어지면 관성 모멘트는?', o: ['4배가 된다', '2배가 된다', '그대로다', '절반이 된다'], a: 0, why: '거리의 제곱에 비례합니다.' }),
    () => ({ q: '평행축 정리에 따르면 가장 돌리기 쉬운 회전축은?', o: ['무게중심을 지나는 축', '가장 먼 질량을 지나는 축', '가장 무거운 질량을 지나는 축', '모든 축이 같다'], a: 0, why: '무게중심에서 멀어진 만큼 Md²이 더해지므로 d가 0일 때 가장 작습니다.' }),
    () => ({ q: 'kg·m²로 구한 관성을 kg·cm²로 바꾸려면?', o: ['10,000을 곱한다', '100을 곱한다', '100으로 나눈다', '그대로 쓴다'], a: 0, why: '1m²은 100cm × 100cm = 10,000cm²입니다.' }),
    () => { const m1 = rnd(1, 5), m2 = rnd(1, 5), x1 = rnd(-5, 0), x2 = rnd(1, 6), c = (m1 * x1 + m2 * x2) / (m1 + m2); return { q: `x = ${x1}에 ${m1}kg, x = ${x2}에 ${m2}kg이 있을 때 무게중심의 x는? 소수 둘째 자리까지 적습니다.`, n: c, tol: .01, why: `(${m1} × ${PN(x1, 0)} + ${m2} × ${x2}) ÷ ${m1 + m2} = ${fmt(c, 3)}` }; },
    () => { const m = rnd(1, 8), r = rnd(1, 5); return { q: `${m}kg의 질량이 회전축에서 ${r}m 떨어져 있을 때 관성 모멘트(kg·m²)는?`, n: m * r * r, tol: .001, why: `${m} × ${r * r} = ${m * r * r}` }; },
  ],
};
