// 글과 그림을 함께 담은 장 하나. 구조 설명은 index.js 에 있다.
import { $, TAU, fmt, won, num, clamp, pal, alpha, rnd, pick, Cv, View, Orbit, dot3, cross3, seg, rng, segHTML, rngHTML } from '../engine.js';

const MATS = [['알루미늄 6061', 2.70, 4500], ['탄소강', 7.85, 1200], ['스테인리스 304', 8.00, 4000], ['ABS 플라스틱', 1.04, 3000], ['티타늄 합금', 4.43, 45000]];
function buildMesh(S) {
  const P = [], T = [], add = p => (P.push(p), P.length - 1);
  if (S.shape === 'cube') {
    const F = [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [0, 1, 0], [1, 0, 0]]];
    for (const [n, u, v] of F) { const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => add([0, 1, 2].map(i => 50 * (n[i] + a * u[i] + b * v[i])))); const top = n[2] === 1; T.push({ i: [q[0], q[1], q[2]], top }, { i: [q[0], q[2], q[3]], top }); }
  } else if (S.shape === 'sphere') {
    const Sg = S.seg, R = Math.max(2, Math.round(Sg / 2)), id = [];
    for (let i = 0; i <= R; i++) { id[i] = []; for (let j = 0; j <= Sg; j++) { const th = i / R * Math.PI, ph = j / Sg * TAU; id[i][j] = add([50 * Math.sin(th) * Math.cos(ph), 50 * Math.sin(th) * Math.sin(ph), 50 * Math.cos(th)]); } }
    for (let i = 0; i < R; i++) for (let j = 0; j < Sg; j++) { const a = id[i][j], b = id[i + 1][j], c = id[i + 1][j + 1], d = id[i][j + 1]; if (i !== R - 1) T.push({ i: [a, b, c], top: i === 0 }); if (i !== 0) T.push({ i: [a, c, d], top: false }); }
  } else {
    const Sg = S.seg, bot = [], top = [];
    for (let j = 0; j <= Sg; j++) { const ph = j / Sg * TAU; bot.push(add([50 * Math.cos(ph), 50 * Math.sin(ph), -50])); top.push(add([50 * Math.cos(ph), 50 * Math.sin(ph), 50])); }
    for (let j = 0; j < Sg; j++) T.push({ i: [bot[j], bot[j + 1], top[j + 1]] }, { i: [bot[j], top[j + 1], top[j]] });
    const ct = add([0, 0, 50]), cb = add([0, 0, -50]), rt = [], rb = [];
    for (let j = 0; j <= Sg; j++) { const ph = j / Sg * TAU; rt.push(add([50 * Math.cos(ph), 50 * Math.sin(ph), 50])); rb.push(add([50 * Math.cos(ph), 50 * Math.sin(ph), -50])); }
    for (let j = 0; j < Sg; j++) { T.push({ i: [ct, rt[j], rt[j + 1]], top: true }, { i: [cb, rb[j + 1], rb[j]] }); }
  }
  return { P, T };
}
/** 재생하는 동안에는 메시가 그대로이므로 마지막 결과를 다시 쓴다 */
let memo = {};
function meshStats(S) {
  const key = [S.shape, S.seg, S.sx, S.sy, S.sz, S.open, S.flip, S.check].join();
  return memo.key === key ? memo.st : (memo = { key, st: measure(S) }).st;
}
function measure(S) {
  const { P, T } = buildMesh(S), sc = [S.sx, S.sy, S.sz], tris = T.filter(t => !(S.open && t.top)).map(t => S.flip ? [t.i[0], t.i[2], t.i[1]] : t.i);
  const W = i => P[i].map((v, k) => v * sc[k]);
  let six = 0; for (const [a, b, c] of tris) six += dot3(W(a), cross3(W(b), W(c)));
  // 같은 위치를 하나로 보는 열쇠. toFixed 를 쓰면 -0.000 이 따로 나뉘므로 정수로 반올림한다
  const key = i => P[i].map(v => Math.round(v * 1000)).join(','), cnt = new Map(), edges = [];
  for (const t of tris) for (let k = 0; k < 3; k++) { const a = t[k], b = t[(k + 1) % 3]; const ka = S.check === 'pos' ? key(a) : a, kb = S.check === 'pos' ? key(b) : b; const e = ka < kb ? ka + '|' + kb : kb + '|' + ka; if (!cnt.has(e)) { cnt.set(e, 0); edges.push([e, a, b]); } cnt.set(e, cnt.get(e) + 1); }
  const bad = edges.filter(([e]) => cnt.get(e) !== 2);
  const theory = S.shape === 'cube' ? 1e6 : S.shape === 'sphere' ? 4 / 3 * Math.PI * 125000 : Math.PI * 2500 * 100;
  return { P, tris, W, V: six / 6, theory: theory * Math.abs(S.sx * S.sy * S.sz), bad, nEdges: edges.length };
}

export default {
  id: 'mesh',
  short: '메시 부피와 원가',
  title: '메시 부피와 원가',
  lead: `삼각형으로 닫힌 메시는 원점과 각 삼각형을 이은 사면체의 부피를 부호와 함께 더하면 전체 부피가 나옵니다. 부피에 밀도를 곱해 무게를, 무게에 단가를 곱해 재료 원가까지 구해 봅니다.`,
  tip: (S) => S.mode === '2d' ? '꼭짓점과 O를 끌어서 옮길 수 있습니다' : '끌면 회전하고, 휠로 확대합니다. 붉은 선이 열린 변입니다',
  viz: `<canvas id="cv-mesh"></canvas><canvas id="cv-mesh3" class="orbit" hidden></canvas>`,
  bar: segHTML('me-mode', [['2d', '다각형의 넓이'], ['3d', '메시의 부피']]),
  controls: `<div id="me-c1"><label class="check"><input type="checkbox" id="me-open2">변 하나 빼기</label><label class="check"><input type="checkbox" id="me-flip2">꼭짓점 순서 뒤집기</label></div>
    <div id="me-c2">${segHTML('me-shape', [['cube', '상자'], ['sphere', '구'], ['cyl', '원기둥']])}
    <div id="me-segw">${rngHTML('me-seg', '분할 수', 4, 64, 1, 'a')}</div>
    ${rngHTML('me-sx', '스케일 X', -2, 2, .1, 'xc')}${rngHTML('me-sy', '스케일 Y', -2, 2, .1, 'yc')}${rngHTML('me-sz', '스케일 Z', -2, 2, .1, 'zc')}
    <label class="check"><input type="checkbox" id="me-open">윗면 삼각형 지우기</label><label class="check"><input type="checkbox" id="me-flip">삼각형의 꼭짓점 순서 뒤집기</label>
    <p class="note">변을 세는 기준</p>${segHTML('me-check', [['pos', '꼭짓점의 위치'], ['idx', '꼭짓점 번호']])}
    <div class="in"><label>재질<select id="me-mat">${MATS.map((m, i) => `<option value="${i}">${m[0]}</option>`).join('')}</select></label><label>밀도 g/cm³<input type="number" id="me-rho" step="0.01"></label><label>단가 원/kg<input type="number" id="me-price" step="100"></label></div>
    <p class="note">단가는 연습용으로 정한 값이라 실제 시세와 다릅니다.</p></div>`,
  story: [
    { h: '삼각형으로 나누기', t: `다각형의 변마다 원점 O와 이어 삼각형을 만들고 외적의 절반으로 넓이를 구해 모두 더합니다. O가 안쪽에 있으면 모든 삼각형이 반시계 방향이라 값이 양수입니다.`, to: { mode: '2d', open2: false, flip2: false, Ox: 0, Oy: 0 } },
    { h: 'O를 바깥으로 옮기기', t: `O를 다각형 바깥으로 옮기면 시계 방향이 된 삼각형의 넓이가 <b class="bad">음수</b>로 바뀝니다. 바깥에 겹친 부분이 양수와 음수로 한 번씩 더해져 사라지므로 합계는 그대로입니다.`, to: { Ox: 0, Oy: 0 }, then: { Ox: 5.5, Oy: -4 } },
    { h: '열린 도형', t: `변 하나를 빼면 바깥 부분이 지워지지 않아서 O를 옮길 때마다 합계가 달라집니다. 계산은 오류 없이 끝나기 때문에 닫힌 도형인지 따로 검사해야 합니다.`, to: { open2: true } },
    { h: '사면체의 부피', t: `3D에서는 삼각형 ABC와 원점을 이은 사면체의 부피 A · (B × C) ÷ 6을 모두 더합니다. 한 변이 100cm인 상자는 정확히 1,000,000cm³가 나옵니다.`, to: { mode: '3d', shape: 'cube', open: false, flip: false, sx: 1, sy: 1, sz: 1, check: 'pos' } },
    { h: '구의 분할 수', t: `반지름이 50cm인 구의 부피는 523,599cm³인데 분할이 8이면 값이 훨씬 작습니다. §int의 원과 다각형처럼 평평한 면이 표면 안쪽을 지나기 때문이고, 분할을 48로 늘리면 차이가 줄어듭니다.`, to: { shape: 'sphere', seg: 8 }, then: { seg: 48 } },
    { h: '변을 세는 기준', t: `렌더링용 메시는 UV가 나뉘는 곳에서 같은 위치의 꼭짓점이 두 개로 갈라져 있습니다. 꼭짓점 번호로 변을 세면 닫힌 구도 열린 것으로 나오므로 위치가 같은 꼭짓점을 하나로 보고 세어야 합니다.`, to: { check: 'idx' } },
    { h: '무게와 원가', t: `부피에 밀도 2.7을 곱하면 알루미늄 구의 무게(g)가 나오고, 1,000으로 나눈 kg에 단가를 곱하면 원가가 됩니다. 반올림은 마지막에 한 번만 해야 오차가 쌓이지 않습니다.`, to: { check: 'pos', seg: 32 } },
  ],
  why: [
    ['6으로 나누는 이유', `A · (B × C)는 세 벡터가 만드는 평행육면체의 부피이고, 평행육면체 하나가 같은 부피의 사면체 6개로 나뉩니다.`],
    ['표면만으로 부피가 나오는 이유', `원점에서 볼 때 바깥을 향한 면은 부피를 더하고 원점을 향한 면은 뺍니다. 메시가 닫혀 있으면 메시 바깥에 겹친 부분이 모두 지워져 안쪽 부피만 남습니다.`],
    ['스케일과 부피', `스케일을 적용한 부피는 세 축의 배율을 곱한 만큼 달라집니다. 배율 하나가 음수면 메시가 뒤집혀 부피의 부호도 반대가 됩니다.`],
    ['닫힌 메시 검사', `닫힌 메시에서는 모든 변이 정확히 삼각형 2개에 속합니다. 1개에만 속한 변이 있으면 그 자리가 뚫려 있습니다.`],
  ],
  uses: [
    ['에디터 도구', `스태틱 메시를 고르면 부피, 무게, 원가를 표시`],
    ['질량 계산', `Mass = Volume * Density`],
    ['무게중심', `사면체의 중심을 부피로 비중을 둔 평균`],
    ['메시 검사', `변마다 삼각형이 2개씩 있는지 확인`],
  ],
  mistakes: [
    `부피가 음수로 나왔을 때 절댓값으로 바꾸면 뒤집힌 면이나 음수 스케일을 놓칩니다.`,
    `액터의 스케일을 빼고 계산하면 화면에 보이는 크기와 다른 부피가 나옵니다.`,
    `무게를 먼저 반올림하고 단가를 곱하면 원가의 오차가 커집니다.`,
  ],
  missions: [
    { t: `O를 다각형 바깥으로 옮겨 합계가 그대로인지 보기`, c: S => S.mode === '2d' && !S.open2 && S.outside },
    { t: `상자의 부피가 정확히 1,000,000cm³인지 보기`, c: S => S.mode === '3d' && S.shape === 'cube' && !S.open && S.V === 1e6 },
    { t: `구의 오차를 1%보다 작게 만들기`, c: S => S.mode === '3d' && S.shape === 'sphere' && !S.open && S.err > 0 && S.err < 1 },
    { t: `윗면을 지워 열린 변이 표시되는지 보기`, c: S => S.mode === '3d' && S.open && S.check === 'pos' && S.nbad > 0 },
    { t: `닫힌 상자를 꼭짓점 번호로 검사해 보기`, c: S => S.mode === '3d' && S.shape === 'cube' && !S.open && S.check === 'idx' && S.nbad > 0 },
    { t: `스케일 하나를 음수로 바꿔 부피의 부호를 뒤집기`, c: S => S.mode === '3d' && S.sx * S.sy * S.sz < 0 && S.V < 0 },
  ],
  state: { mode: '2d', poly: [[-3, -2], [2, -3], [4.5, 0], [2, 3], [-1, 4], [-4, 1]], O: [0, 0], open2: false, flip2: false, outside: false, shape: 'cube', seg: 12, sx: 1, sy: 1, sz: 1, open: false, flip: false, check: 'pos', mat: 0, rho: 2.70, price: 4500, V: 0, err: 0, nbad: 0, upto: 1 },
  // 재생 막대가 움직일 값. v 는 재생을 시작할 때의 값이고 u 는 0에서 1까지의 진행률이다
  play: S => ({ ms: S.mode === '2d' ? 3600 : 4500, lin: true, at: u => ({ upto: u }) }),
  init(ch) {
    const S = ch.S;
    // 단계에서 O를 숫자처럼 움직이게 한다
    Object.defineProperties(S, { Ox: { configurable: true, get: () => S.O[0], set: x => { S.O = [x, S.O[1]]; } }, Oy: { configurable: true, get: () => S.O[1], set: y => { S.O = [S.O[0], y]; } } });
    const cv = ch.cv = new Cv($('#cv-mesh'), () => draw());
    const v = new View(cv, (w, h) => [0, 0, w, h], [-6.2, 6.2, -5.2, 4.8]);
    const o3 = ch.o3 = new Orbit($('#cv-mesh3'), O => draw3(O), 300, true);
    cv.handles = [...S.poly.map((p, i) => ({ v, get: () => S.mode === '2d' ? S.poly[i] : null, set: (x, y) => { S.poly[i] = [clamp(x, -5.5, 5.5), clamp(y, -4.5, 4.5)]; ch.up(); } })),
    { v, get: () => S.mode === '2d' ? S.O : null, set: (x, y) => { S.O = [clamp(x, -5.8, 5.8), clamp(y, -4.8, 4.5)]; ch.up(); } }];
    const order = () => S.flip2 ? S.poly.slice().reverse() : S.poly;
    function draw() {
      v.fit(); v.grid(); const pg = order(), n = pg.length, lim = S.open2 ? n - 1 : n;
      const now = S.upto < 1 ? Math.floor(S.upto * lim) : lim; let sum = 0;
      for (let i = 0; i < now; i++) { const p = pg[i], q = pg[(i + 1) % n], a = .5 * ((p[0] - S.O[0]) * (q[1] - S.O[1]) - (p[1] - S.O[1]) * (q[0] - S.O[0])); v.poly([S.O, p, q], alpha(a >= 0 ? pal.ok : pal.bad, .2), alpha(a >= 0 ? pal.ok : pal.bad, .7), 1); const m = [(S.O[0] + p[0] + q[0]) / 3, (S.O[1] + p[1] + q[1]) / 3]; sum += a; v.text(m, (a >= 0 ? '+' : '') + fmt(a, 2), a >= 0 ? pal.ok : pal.bad, 0, 5, 12, 'center'); }
      for (let i = 0; i < lim; i++) v.arrow(pg[i], pg[(i + 1) % n], pal.a, 3);
      if (S.open2) v.line(pg[n - 1], pg[0], pal.bad, 2, [4, 5]);
      pg.forEach(p => v.dot(p, pal.a, 6)); v.dot(S.O, pal.ink, 7); v.text(S.O, 'O', pal.ink, 10, -10, 15);
      if (S.upto < 1) v.label(`삼각형 ${now}개의 합 ${fmt(sum, 2)}`, pal.ink);
    }
    function draw3(O) {
      const st = meshStats(S); S._st = st;
      for (let i = -3; i <= 3; i++) { O.line([i * 40, -120, -60], [i * 40, 120, -60], pal.grid2, 1); O.line([-120, i * 40, -60], [120, i * 40, -60], pal.grid2, 1); }
      O.axes(110);
      const segs = []; const seen = new Set();
      for (const t of st.tris) for (let k = 0; k < 3; k++) { const a = t[k], b = t[(k + 1) % 3], e = a < b ? a + '|' + b : b + '|' + a; if (seen.has(e)) continue; seen.add(e); segs.push([st.W(a), st.W(b)]); }
      if (S.upto < 1) { // 원점과 이은 사면체를 하나씩 더한다. 많으면 마지막 것들만 칠한다
        const k = Math.floor(S.upto * st.tris.length); let six = 0;
        st.tris.slice(0, k).forEach((t, i) => { const [a, b, c] = t.map(st.W), s = dot3(a, cross3(b, c)), col = s >= 0 ? pal.ok : pal.bad; six += s; if (k - i <= 400) O.poly([a, b, c], alpha(col, .3)); if (i === k - 1) for (const p of [a, b, c]) O.line([0, 0, 0], p, col, 2.5); });
        O.label(`삼각형 ${k}개의 합 ${num(six / 6, 0)}cm³`, pal.ink);
      }
      O.lines(segs, alpha(pal.a, .8), 1.2);
      O.lines(st.bad.map(([, a, b]) => [st.W(a), st.W(b)]), pal.bad, 3);
    }
    ch.ui = [seg('me-mode', () => S.mode, v => { S.mode = v; ch.up(); }), seg('me-shape', () => S.shape, v => { S.shape = v; ch.up(); }), seg('me-check', () => S.check, v => { S.check = v; ch.up(); }),
    rng('me-seg', () => Math.round(S.seg), v => { S.seg = v; ch.up(); }),
    ...['sx', 'sy', 'sz'].map(k => rng('me-' + k, () => +S[k].toFixed(1), v => { S[k] = v; ch.up(); }))];
    for (const [id, k] of [['me-open2', 'open2'], ['me-flip2', 'flip2'], ['me-open', 'open'], ['me-flip', 'flip']]) $('#' + id).addEventListener('change', e => { S[k] = e.target.checked; ch.up(); });
    $('#me-mat').addEventListener('change', e => { S.mat = +e.target.value; S.rho = MATS[S.mat][1]; S.price = MATS[S.mat][2]; ch.up(); });
    $('#me-rho').addEventListener('input', e => { const v = parseFloat(e.target.value); if (v > 0) { S.rho = v; ch.up(); } });
    $('#me-price').addEventListener('input', e => { const v = parseFloat(e.target.value); if (v >= 0) { S.price = v; ch.up(); } });
    ch.render = () => { $('#cv-mesh').hidden = S.mode !== '2d'; $('#cv-mesh3').hidden = S.mode === '2d'; if (S.mode === '2d') { if (!cv.w) cv.resize(); else cv.render(); } else { if (!o3.w) o3.resize(); else o3.render(); } };
    ch.calc = () => {
      S.seg = Math.round(S.seg);
      $('#me-c1').hidden = S.mode !== '2d'; $('#me-c2').hidden = S.mode !== '3d'; $('#me-segw').hidden = S.shape === 'cube';
      for (const [id, k] of [['me-open2', 'open2'], ['me-flip2', 'flip2'], ['me-open', 'open'], ['me-flip', 'flip']]) $('#' + id).checked = S[k];
      $('#me-mat').value = S.mat; if (document.activeElement !== $('#me-rho')) $('#me-rho').value = S.rho; if (document.activeElement !== $('#me-price')) $('#me-price').value = S.price;
      if (S.mode === '2d') {
        const pg = order(), n = pg.length, lim = S.open2 ? n - 1 : n;
        const area = O => { let s = 0; for (let i = 0; i < lim; i++) { const p = pg[i], q = pg[(i + 1) % n]; s += .5 * ((p[0] - O[0]) * (q[1] - O[1]) - (p[1] - O[1]) * (q[0] - O[0])); } return s; };
        const A = area(S.O), A0 = area([0, 0]);
        let inside = false; for (let i = 0, j = n - 1; i < n; j = i++) { const [xi, yi] = S.poly[i], [xj, yj] = S.poly[j]; if ((yi > S.O[1]) !== (yj > S.O[1]) && S.O[0] < (xj - xi) * (S.O[1] - yi) / (yj - yi) + xi) inside = !inside; } S.outside = !inside;
        return `<p class="fml">Σ (P − O) × (Q − O) ÷ 2</p><div>O (${fmt(S.O[0], 1)}, ${fmt(S.O[1], 1)}), 다각형의 ${inside ? '안쪽' : '바깥쪽'}</div><div class="big ${A >= 0 ? 'cr' : 'bad'}">${fmt(A, 3)}</div>
          <div>O가 (0, 0)일 때 ${fmt(A0, 3)}</div>${S.open2 ? '<div><b class="bad">열린 도형이라 O에 따라 값이 달라짐</b></div>' : '<div><b class="ok">O를 옮겨도 같음</b></div>'}${S.flip2 ? '<div>꼭짓점이 시계 방향이라 음수로 나옴</div>' : ''}`;
      }
      const st = meshStats(S); S.V = Math.round(st.V * 1e6) / 1e6; S.nbad = st.bad.length; S.err = (1 - Math.abs(st.V) / st.theory) * 100;
      const det = S.sx * S.sy * S.sz, closed = st.bad.length === 0, g = st.V * S.rho, kg = g / 1000, cost = kg * S.price, early = Math.round(kg * 10) / 10 * S.price;
      return `<p class="fml">Σ A · (B × C) ÷ 6</p><div>삼각형 ${num(st.tris.length, 0)}개</div><div class="big ${st.V >= 0 ? 'cr' : 'bad'}">${num(st.V, 1)}cm³</div>
        <div>이론값 ${num(st.theory, 1)}cm³, 차이 <b class="${Math.abs(S.err) < 1 ? 'ok' : 'bad'}">${fmt(S.err, 2)}%</b></div>
        <div>${closed ? '<b class="ok">모든 변이 삼각형 2개에 속함</b>' : `<b class="bad">${S.check === 'idx' && !S.open ? '닫혀 있지만 꼭짓점이 갈라져' : '메시가 열려 있어'} 맞지 않는 변 ${st.bad.length}개</b>`}</div>
        ${det !== 1 ? `<div>세 축의 배율 ${fmt(det, 3)}${det < 0 ? ', <b class="bad">부피의 부호가 뒤집힘</b>' : ''}</div>` : ''}
        ${closed && st.V > 0 ? `<p class="fml">${MATS[S.mat][0]}</p><div>무게 ${num(st.V, 1)} × ${fmt(S.rho, 2)} ÷ 1,000 = <b>${num(kg, 3)}kg</b></div><div>원가 ${num(kg, 3)} × ${num(S.price, 0)}원</div><div class="big cr">${won(cost)}원</div><div>무게를 0.1kg에서 먼저 반올림하면 ${won(early)}원</div>` : '<div><b class="bad">부피를 믿을 수 없어 원가를 계산하지 않음</b></div>'}`;
    };
  },
  quiz: [
    () => ({ q: '사면체의 부피를 구할 때 A · (B × C)를 6으로 나누는 이유는?', o: ['평행육면체가 사면체 6개로 나뉘기 때문에', '꼭짓점이 6개이기 때문에', '면이 6개이기 때문에', 'cm 단위를 쓰기 때문에'], a: 0, why: 'A · (B × C)는 세 벡터가 만드는 평행육면체의 부피입니다.' }),
    () => ({ q: '구멍이 뚫린 메시에 부피 공식을 그대로 쓰면?', o: ['오류 없이 틀린 값이 나온다', '항상 0이 나온다', '정확한 값이 나온다', '컴파일되지 않는다'], a: 0, why: '바깥에 겹친 부분이 지워지지 않아 원점의 위치에 따라 값이 달라집니다.' }),
    () => ({ q: 'UV가 나뉜 메시를 꼭짓점 번호로 검사하면?', o: ['닫혀 있어도 열린 것으로 나온다', '항상 정확하다', '열려 있어도 닫힌 것으로 나온다', '삼각형 수가 늘어난다'], a: 0, why: '위치가 같아도 번호가 다르면 변이 한 번씩만 세어집니다.' }),
    () => ({ q: '스케일이 (−1, 1, 1)인 액터의 부피를 계산하면?', o: ['부호가 반대로 나온다', '0이 나온다', '그대로 나온다', '2배로 나온다'], a: 0, why: '세 축의 배율을 곱하면 −1이라 부호가 뒤집힙니다.' }),
    () => ({ q: '원가를 계산할 때 반올림은 언제 해야 할까요?', o: ['모든 계산이 끝난 뒤 한 번', '무게를 구한 직후', '삼각형을 더할 때마다', '단위를 바꿀 때마다'], a: 0, why: '중간에 반올림하면 그 오차에 단가가 곱해져 커집니다.' }),
    () => { const a = pick([5, 10, 20, 50]), m = pick(MATS), g = a ** 3 * m[1]; return { q: `한 변이 ${a}cm이고 밀도가 ${m[1]}g/cm³인 정육면체의 무게(g)는?`, n: g, tol: g * .001, why: `${num(a ** 3, 0)}cm³ × ${m[1]} = ${num(g, 2)}g` }; },
    () => { const V = rnd(10, 90) * 1000, m = pick(MATS), c = V * m[1] / 1000 * m[2]; return { q: `부피 ${num(V, 0)}cm³, 밀도 ${m[1]}g/cm³, 단가 ${num(m[2], 0)}원/kg일 때 원가(원)는? 1원 단위로 반올림합니다.`, n: Math.round(c), tol: .5, why: `${num(V, 0)} × ${m[1]} ÷ 1,000 = ${num(V * m[1] / 1000, 3)}kg, 여기에 ${num(m[2], 0)}을 곱하면 ${won(c)}원` }; },
  ],
};
