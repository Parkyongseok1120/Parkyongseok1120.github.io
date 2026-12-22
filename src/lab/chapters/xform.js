// 글과 그림을 함께 담은 장 하나. 구조 설명은 index.js 에 있다.
import { $, $$, D2R, fmt, PN, clamp, pal, alpha, rnd, stopTween, Cv, View, seg, rng, segHTML, rngHTML, lp, smooth } from '../engine.js';

const FSH = [[0, 0], [.6, 0], [.6, 1.2], [1.4, 1.2], [1.4, 1.8], [.6, 1.8], [.6, 2.4], [1.8, 2.4], [1.8, 3], [0, 3]];
const m3mul = (A, B) => A.map(r => [0, 1, 2].map(j => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j]));
const ap3 = (M, p, w = 1) => [M[0][0] * p[0] + M[0][1] * p[1] + M[0][2] * w, M[1][0] * p[0] + M[1][1] * p[1] + M[1][2] * w];
const m3html = M => `<span class="mat" style="grid-template-columns:repeat(3,auto)">${M.flat().map(v => `<span>${fmt(v, 2)}</span>`).join('')}</span>`;

export default {
  id: 'xform',
  short: '행렬과 벡터',
  title: '행렬과 벡터',
  lead: `행렬에 벡터를 곱하면 점이 다른 자리로 옮겨 갑니다. 2×2 행렬의 1열은 x축의 단위벡터가 옮겨 갈 자리이고 2열은 y축의 단위벡터가 옮겨 갈 자리라서, 이 두 열만 알면 나머지 점이 어디로 가는지 모두 정해집니다.`,
  tip: (S) => S.mode === 'lin' ? '두 축의 끝과 v를 끌어서 옮길 수 있습니다' : '점 p를 끌어서 옮길 수 있습니다',
  viz: `<canvas id="cv-xf"></canvas>`,
  bar: segHTML('xf-mode', [['lin', '2×2 행렬'], ['aff', '3×3 행렬']]),
  controls: `<div id="xf-c1">${rngHTML('xf-a', '1열 위 a', -3, 3, .1, 'xc')}${rngHTML('xf-c', '1열 아래 c', -3, 3, .1, 'xc')}${rngHTML('xf-b', '2열 위 b', -3, 3, .1, 'yc')}${rngHTML('xf-d', '2열 아래 d', -3, 3, .1, 'yc')}
      ${rngHTML('xf-rot', '회전 θ', -180, 180, 1)}${rngHTML('xf-t', '진행률 t', 0, 1, .01)}
      <div class="btns" id="xf-pre"><button class="btn" data-p="id">단위행렬</button><button class="btn" data-p="sc">2배 확대</button><button class="btn" data-p="sx">가로로 늘리기</button><button class="btn" data-p="sh">기울이기</button><button class="btn" data-p="fl">위아래 뒤집기</button><button class="btn" data-p="flat">한 줄로 눌리기</button></div></div>
    <div id="xf-c2">${rngHTML('xf-sx', '가로 크기', -2, 3, .1)}${rngHTML('xf-sy', '세로 크기', -2, 3, .1)}${rngHTML('xf-th', '회전 θ', -180, 180, 1)}${rngHTML('xf-tx', '가로 이동', -5, 5, .5)}${rngHTML('xf-ty', '세로 이동', -5, 5, .5)}
      <p class="note">적용 순서</p>${segHTML('xf-order', [['TRS', '크기, 회전, 이동'], ['SRT', '이동, 회전, 크기']])}</div>`,
  story: [
    { h: '행렬의 열', t: `x축의 단위벡터 (1, 0)이 옮겨 간 자리가 <b class="cx">1열</b>이고 y축의 단위벡터 (0, 1)이 옮겨 간 자리가 <b class="cy">2열</b>입니다. 두 축이 옮겨지면 격자 전체가 따라 움직입니다.`, to: { mode: 'lin', a: 1, b: 0, c: 0, d: 1, t: 1 }, then: { a: 1.2, b: -.6, c: .6, d: 1.2 } },
    { h: '행렬과 벡터의 곱', t: `v = (2, 1)은 x축으로 2칸, y축으로 1칸 간 점입니다. 변환한 뒤에도 새 x축으로 2칸, 새 y축으로 1칸 간 자리에 있어서 1열을 2번, 2열을 1번 더하면 Mv가 나옵니다.`, to: { vx: 2, vy: 1 } },
    { h: '회전 행렬', t: `θ만큼 돌리면 x축은 (cos θ, sin θ)로, y축은 (−sin θ, cos θ)로 갑니다. §trig의 원 위에서 두 점이 함께 도는 것이고, 이 두 값을 열에 적으면 회전 행렬입니다.`, to: { a: 0, b: -1, c: 1, d: 0, rot: 90 } },
    { h: '행렬식', t: `주황색 정사각형은 원래 넓이가 1인데, 변환한 뒤의 넓이가 행렬식 ad − bc입니다. 2배로 확대하면 4가 되고, 기울이면 모양만 바뀌고 넓이는 1로 남습니다.`, to: { a: 2, b: 0, c: 0, d: 2 }, then: { a: 1, b: 1, c: 0, d: 1 } },
    { h: '음수와 0', t: `행렬식이 음수가 되면 F가 거울에 비친 것처럼 뒤집힙니다. 0이 되면 평면이 한 줄로 눌려서 원래 자리로 되돌리는 행렬이 없습니다.`, to: { a: 1, b: 0, c: 0, d: -1 }, then: { a: 1, b: 2, c: .5, d: 1 } },
    { h: '이동', t: `2×2 행렬은 원점을 언제나 원점으로 보내서 이동을 나타낼 수 없습니다. 점을 (x, y, 1)로 적고 3×3 행렬의 마지막 열에 이동량을 넣으면 곱셈 한 번으로 이동까지 끝납니다.`, to: { mode: 'aff', order: 'TRS', sx: 1.5, sy: 1, th: 30, tx: 2, ty: 1 } },
    { h: '적용 순서', t: `먼저 옮긴 뒤에 돌리면 원점을 중심으로 크게 돌아서 다른 자리로 갑니다. 주황색 점선이 순서를 반대로 했을 때의 모양이고, 트랜스폼은 크기, 회전, 이동의 순서로 적용합니다.`, to: { order: 'SRT' } },
  ],
  why: [
    ['열 두 개로 충분한 이유', `점 (x, y)는 x축의 단위벡터를 x번, y축의 단위벡터를 y번 더한 자리입니다. 직선을 직선으로 보내고 원점을 그대로 두는 변환에서는 이 관계가 유지되므로 두 단위벡터가 갈 자리만 적으면 됩니다.`],
    ['Mv를 내적으로 계산하는 이유', `x × (a, c) + y × (b, d)를 성분별로 정리하면 (ax + by, cx + dy)가 됩니다. 각 성분이 M의 행과 v를 내적한 값이라서 §matrix의 곱셈과 같습니다.`],
    ['점과 방향의 마지막 값', `점은 마지막 값을 1로, 방향은 0으로 적습니다. 0이면 이동량이 곱해져도 사라져서 속도나 법선 같은 방향 벡터가 위치의 영향을 받지 않습니다. §affine에서 이어서 다룹니다.`],
    ['오른쪽 행렬부터 적용되는 이유', `T · R · S · v를 계산하면 v와 붙어 있는 S가 먼저 곱해집니다. 벡터를 왼쪽에 두는 언리얼에서는 v · S · R · T로 적고 적용 순서는 같습니다.`],
  ],
  uses: [
    ['로컬 좌표를 월드 좌표로', `World = ActorTransform.TransformPosition(Local)`],
    ['캐릭터의 앞과 오른쪽 방향', `회전 행렬의 열을 하나씩 꺼낸 값`],
    ['스프라이트의 회전과 확대', `꼭짓점마다 같은 행렬을 곱함`],
    ['음수 스케일 확인', `Determinant(M) < 0`],
  ],
  mistakes: [
    `크기, 회전, 이동의 순서를 뒤집으면 물체가 제자리에서 돌지 않고 원점 둘레를 돕니다.`,
    `방향 벡터에 이동까지 적용하면 위치에 따라 방향이 달라집니다.`,
    `가로와 세로의 크기가 다를 때 법선에 같은 행렬을 곱하면 면과 수직이 아니게 됩니다. 법선에는 역행렬의 행과 열을 바꾼 행렬을 곱합니다.`,
    `두 회전 행렬을 칸끼리 보간하면 중간에 모양이 찌그러집니다. 회전은 §quat의 사원수로 보간합니다.`,
  ],
  missions: [
    { t: `축의 끝을 끌어 행렬식을 음수로 만들기`, c: S => S.mode === 'lin' && S.t === 1 && S.a * S.d - S.b * S.c < 0 },
    { t: `행렬식을 0으로 만들어 한 줄로 누르기`, c: S => S.mode === 'lin' && S.t === 1 && Math.abs(S.a * S.d - S.b * S.c) < 1e-9 },
    { t: `회전 막대로 90° 회전 행렬 만들기`, c: S => S.mode === 'lin' && Math.abs(S.a) < 1e-6 && Math.abs(S.b + 1) < 1e-6 && Math.abs(S.c - 1) < 1e-6 && Math.abs(S.d) < 1e-6 },
    { t: `3×3 행렬에서 적용 순서를 바꿔 비교하기`, c: S => S.mode === 'aff' && S.order === 'SRT' },
  ],
  state: { mode: 'lin', a: 1.2, b: -.6, c: .6, d: 1.2, t: 1, rot: 30, vx: 2, vy: 1, sx: 1.5, sy: 1, th: 30, tx: 2, ty: 1, order: 'TRS', px: 1, py: 2 },
  // 재생 막대가 움직일 값. v 는 재생을 시작할 때의 값이고 u 는 0에서 1까지의 진행률이다
  play: S => {
    if (S.mode === 'lin') return { ms: 1800, at: u => ({ t: u }) };
    const o = S.order === 'TRS' ? [0, 1, 2] : [2, 1, 0]; // 적용하는 순서대로 하나씩 움직인다
    return { ms: 3900, lin: true, at: (u, v) => { const [s, r, t] = o.map(k => smooth(u * 3 - k)); return { sx: lp(1, v.sx, s), sy: lp(1, v.sy, s), th: v.th * r, tx: v.tx * t, ty: v.ty * t }; } };
  },
  init(ch) {
    const S = ch.S, cv = ch.cv = new Cv($('#cv-xf'), () => draw()), v = new View(cv, (w, h) => [0, 0, w, h], [-6, 6, -4.2, 5]);
    const curM = () => { const t = S.t; return [1 + (S.a - 1) * t, S.b * t, S.c * t, 1 + (S.d - 1) * t]; };
    const ap2 = (M, p) => [M[0] * p[0] + M[1] * p[1], M[2] * p[0] + M[3] * p[1]];
    const aff = () => { const c = Math.cos(S.th * D2R), s = Math.sin(S.th * D2R), Sm = [[S.sx, 0, 0], [0, S.sy, 0], [0, 0, 1]], R = [[c, -s, 0], [s, c, 0], [0, 0, 1]], T = [[1, 0, S.tx], [0, 1, S.ty], [0, 0, 1]], TRS = m3mul(T, m3mul(R, Sm)), SRT = m3mul(Sm, m3mul(R, T)); return { Sm, R, T, M: S.order === 'TRS' ? TRS : SRT, Mo: S.order === 'TRS' ? SRT : TRS }; };
    cv.handles = [{ v, snap: .1, get: () => S.mode === 'lin' ? [S.a, S.c] : null, set: (x, y) => { S.a = clamp(x, -3, 3); S.c = clamp(y, -3, 3); S.t = 1; ch.up(); } },
    { v, snap: .1, get: () => S.mode === 'lin' ? [S.b, S.d] : null, set: (x, y) => { S.b = clamp(x, -3, 3); S.d = clamp(y, -3, 3); S.t = 1; ch.up(); } },
    { v, get: () => S.mode === 'lin' ? [S.vx, S.vy] : null, set: (x, y) => { S.vx = clamp(x, -5, 5); S.vy = clamp(y, -5, 5); ch.up(); } },
    { v, get: () => S.mode === 'aff' ? [S.px, S.py] : null, set: (x, y) => { S.px = clamp(x, -5, 5); S.py = clamp(y, -5, 5); ch.up(); } }];
    function draw() {
      v.fit(); v.grid();
      v.clip(() => {
        if (S.mode === 'lin') {
          const M = curM(), R = 14;
          for (let i = -R; i <= R; i++) { v.line(ap2(M, [i, -R]), ap2(M, [i, R]), alpha(pal.a, i ? .16 : .4), 1); v.line(ap2(M, [-R, i]), ap2(M, [R, i]), alpha(pal.a, i ? .16 : .4), 1); }
          v.poly([[0, 0], ap2(M, [1, 0]), ap2(M, [1, 1]), ap2(M, [0, 1])], alpha(pal.b, .2), alpha(pal.b, .65), 1.5);
          v.poly(FSH, null, pal.muted, 1.5, [5, 4]); v.poly(FSH.map(p => ap2(M, p)), alpha(pal.a, .28), pal.a, 2);
          v.arrow([0, 0], [S.vx, S.vy], alpha(pal.ink, .45), 2.5, 'v'); const mv = ap2(M, [S.vx, S.vy]); v.arrow([0, 0], mv, pal.r, 4, `Mv = (${fmt(mv[0], 2)}, ${fmt(mv[1], 2)})`);
          v.arrow([0, 0], [M[0], M[2]], pal.xc, 4, '1열'); v.arrow([0, 0], [M[1], M[3]], pal.yc, 4, '2열');
          v.dot([S.vx, S.vy], pal.ink, 6); if (S.t === 1) { v.dot([M[0], M[2]], pal.xc, 7); v.dot([M[1], M[3]], pal.yc, 7); }
        } else {
          const { M, Mo } = aff(), p = [S.px, S.py];
          v.poly(FSH, null, pal.muted, 1.5, [5, 4]); v.text([0, 3], '처음 모양', pal.muted, -4, -8, 12);
          v.poly(FSH.map(q => ap3(Mo, q)), null, alpha(pal.b, .85), 1.5, [3, 4]); v.text(ap3(Mo, [1.8, 3]), '반대 순서', pal.b, 6, -4, 12);
          v.poly(FSH.map(q => ap3(M, q)), alpha(pal.a, .28), pal.a, 2.5);
          const o = ap3(M, [0, 0]); v.arrow(o, ap3(M, [1, 0]), pal.xc, 3.5); v.arrow(o, ap3(M, [0, 1]), pal.yc, 3.5); v.dot(o, pal.ink, 5);
          v.arrow([0, 0], [S.tx, S.ty], alpha(pal.ink, .35), 2);
          const q = ap3(M, p); v.line(p, q, alpha(pal.r, .5), 1.5, [4, 4]); v.dot(p, pal.ink, 6); v.text(p, 'p', pal.ink); v.dot(q, pal.r, 7); v.text(q, `p′ = (${fmt(q[0], 2)}, ${fmt(q[1], 2)})`, pal.r);
        }
      });
    }
    const PRE = { id: [1, 0, 0, 1], sc: [2, 0, 0, 2], sx: [2, 0, 0, 1], sh: [1, 1, 0, 1], fl: [1, 0, 0, -1], flat: [1, 2, .5, 1] };
    $$('#xf-pre button').forEach(bt => bt.addEventListener('click', () => { stopTween(); [S.a, S.b, S.c, S.d] = PRE[bt.dataset.p]; S.t = 1; ch.up(); }));
    ch.ui = [seg('xf-mode', () => S.mode, m => { S.mode = m; ch.up(); }), seg('xf-order', () => S.order, o => { S.order = o; ch.up(); }),
    ...['a', 'b', 'c', 'd'].map(k => rng('xf-' + k, () => +S[k].toFixed(2), x => { S[k] = x; S.t = 1; ch.up(); })),
    rng('xf-rot', () => Math.round(S.rot), r => { S.rot = r; const c = Math.cos(r * D2R), s = Math.sin(r * D2R); [S.a, S.b, S.c, S.d] = [c, -s, s, c].map(x => Math.abs(x) < 1e-12 ? 0 : x); S.t = 1; ch.up(); }, r => r + '°'),
    rng('xf-t', () => +S.t.toFixed(2), t => { S.t = t; ch.up(); }),
    ...['sx', 'sy', 'tx', 'ty'].map(k => rng('xf-' + k, () => +S[k].toFixed(2), x => { S[k] = x; ch.up(); })), rng('xf-th', () => Math.round(S.th), x => { S.th = x; ch.up(); }, x => x + '°')];
    ch.calc = () => {
      $('#xf-c1').hidden = S.mode !== 'lin'; $('#xf-c2').hidden = S.mode !== 'aff';
      if (S.mode === 'lin') {
        const [a, b, c, d] = curM(), x = S.vx, y = S.vy, f = n => fmt(n, 2), p = n => PN(+n.toFixed(2)), det = a * d - b * c;
        return `<div class="mrow"><b>M =</b><span class="mat" style="grid-template-columns:repeat(2,auto)"><span class="cx">${f(a)}</span><span class="cy">${f(b)}</span><span class="cx">${f(c)}</span><span class="cy">${f(d)}</span></span></div>
          <p class="fml">Mv = x × 1열 + y × 2열</p><div>${fmt(x)} × (${f(a)}, ${f(c)}) + ${PN(y)} × (${f(b)}, ${f(d)})</div><div class="big cr">(${f(a * x + b * y)}, ${f(c * x + d * y)})</div>
          <div>행렬식 ${f(a)} × ${p(d)} − ${p(b)} × ${p(c)} = <b>${fmt(det, 3)}</b></div><div>${Math.abs(det) < 1e-9 ? '<b class="bad">한 줄로 눌려서 되돌릴 수 없음</b>' : `넓이 ${fmt(Math.abs(det), 2)}배${det < 0 ? ', <b class="bad">뒤집힘</b>' : ''}`}</div>`;
      }
      const { Sm, R, T, M } = aff(), q = ap3(M, [S.px, S.py]);
      return `<p class="fml">${S.order === 'TRS' ? 'M = T · R · S' : 'M = S · R · T'}</p><div class="mrow">S ${m3html(Sm)}</div><div class="mrow">R ${m3html(R)}</div><div class="mrow">T ${m3html(T)}</div><div class="mrow"><b>M</b> ${m3html(M)}</div>
        <div>M · (${fmt(S.px)}, ${fmt(S.py)}, 1)</div><div class="big cr">(${fmt(q[0], 2)}, ${fmt(q[1], 2)}, 1)</div><div>방향 (1, 0, 0)은 이동 없이 (${fmt(M[0][0], 2)}, ${fmt(M[1][0], 2)}, 0)</div>`;
    };
  },
  quiz: [
    () => { const M = [rnd(-2, 3), rnd(-2, 3), rnd(-2, 3), rnd(-2, 3)], x = rnd(-3, 3), y = rnd(-3, 3), r = M[0] * x + M[1] * y; return { q: `<span class="mrow">M <span class="mat" style="grid-template-columns:repeat(2,auto)">${M.map(k => `<span>${k}</span>`).join('')}</span></span>v = (${x}, ${y})일 때 Mv의 x 성분은?`, n: r, tol: .001, why: `1행과 v를 내적하면 ${M[0]} × ${PN(x, 0)} + ${PN(M[1], 0)} × ${PN(y, 0)} = ${r}` }; },
    () => { const [a, b, c, d] = [rnd(-3, 4), rnd(-3, 4), rnd(-3, 4), rnd(-3, 4)]; return { q: `<span class="mrow">M <span class="mat" style="grid-template-columns:repeat(2,auto)">${[a, b, c, d].map(k => `<span>${k}</span>`).join('')}</span></span>M의 행렬식은?`, n: a * d - b * c, tol: .001, why: `ad − bc = ${a} × ${PN(d, 0)} − ${PN(b, 0)} × ${PN(c, 0)} = ${a * d - b * c}` }; },
    () => ({ q: '2×2 변환 행렬의 1열이 나타내는 것은?', o: ['x축의 단위벡터가 옮겨 간 자리', '이동한 거리', '회전한 각도', 'y축의 단위벡터가 옮겨 간 자리'], a: 0, why: 'M에 (1, 0)을 곱하면 1열이 그대로 나옵니다.' }),
    () => ({ q: '2×2 행렬로 이동을 나타낼 수 없는 이유는?', o: ['원점이 항상 원점으로 가기 때문에', '행렬식이 항상 1이기 때문에', '회전만 나타낼 수 있기 때문에', '숫자가 정수여야 하기 때문에'], a: 0, why: '(0, 0)에는 어떤 수를 곱해도 (0, 0)입니다. 그래서 (x, y, 1)로 늘려 3×3 행렬을 씁니다.' }),
    () => ({ q: '트랜스폼이 로컬 좌표를 월드 좌표로 바꿀 때 적용하는 순서는?', o: ['크기, 회전, 이동', '이동, 회전, 크기', '회전, 이동, 크기', '순서는 결과에 영향이 없다'], a: 0, why: '제자리에서 크기와 방향을 맞춘 다음에 옮깁니다.' }),
    () => ({ q: '행렬식이 음수인 변환을 거친 모양은?', o: ['거울에 비친 것처럼 뒤집힌다', '처음과 같다', '한 줄로 눌린다', '항상 커진다'], a: 0, why: '꼭짓점이 도는 방향이 반대로 바뀝니다. 한 줄로 눌리는 것은 행렬식이 0일 때입니다.' }),
    () => ({ q: '속도나 법선 같은 방향 벡터를 3×3 행렬로 변환할 때 마지막 값은?', o: ['0', '1', '−1', '벡터의 길이'], a: 0, why: '마지막 값이 0이면 이동량이 곱해져도 사라집니다.' }),
  ],
};
