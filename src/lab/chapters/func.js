// 글과 그림을 함께 담은 장 하나. 구조 설명은 index.js 에 있다.
import { $, fmt, PN, clamp, pal, alpha, rnd, pick, Cv, View, seg, rng, segHTML, rngHTML, lp, term } from '../engine.js';

const square = {
  id: 'square', t: '(a − b)² 풀기',
  eq: '(a − b)² = a² − 2ab + b²',
  note: '한 변이 a인 정사각형에서 폭이 b인 띠를 두 번 빼고, 겹친 모서리를 한 번 되돌립니다.',
  given: [['a', v => v.a], ['b', v => v.b]],
  vals: S => ({ a: S.sa, b: S.sb }), on: S => { S.mode = 'sq'; }, put: (S, v) => { S.sa = v.a; S.sb = v.b; S.cut = 0; }, fin: S => { S.cut = 3; },
  gen: () => { const [a, b] = pick([[5, 2], [7, 3], [6, 1], [8, 5], [9, 4], [6, 2.5], [4, 1.5], [7.5, 2]]); return { a, b }; },
  guess: ({ a, b }) => { const p = fmt(a * a - b * b); return { q: `(${a} − ${b})²은 ${a}² − ${b}² = ${p}보다 클까요?`, a: false, why: '띠를 두 번 빼야 하는데 모서리 b²만 뺀 값이라서 a² − b²이 더 큽니다. 두 식은 다릅니다.' }; },
  steps: ({ a, b }) => {
    const twice = '제곱이 아니라 2배를 했습니다. 같은 수를 두 번 곱합니다.', ab = a * b, r = a * a - 2 * ab;
    return [
      { say: 'a를 제곱한다', f: 'a²', put: `${a} × ${a}`, n: a * a, why: '한 변이 a인 큰 정사각형의 넓이입니다.', trap: [[2 * a, twice]] },
      { say: 'a와 b를 곱한다', f: 'ab', put: `${a} × ${b}`, n: ab, why: '길이가 a이고 폭이 b인 띠 하나의 넓이입니다.', trap: [[a + b, '더했습니다. a와 b를 곱합니다.']] },
      { say: '띠가 두 개라서 2를 곱한다', f: '2ab', put: '2 × {2}', n: 2 * ab, why: '(a − b)(a − b)를 풀면 a × (−b)가 한 번, (−b) × a가 한 번 나옵니다. 그림에서는 세로 띠와 가로 띠입니다.', trap: [[ab * ab, '제곱했습니다. 띠가 두 개이므로 2를 곱합니다.']] },
      { say: 'b를 제곱한다', f: 'b²', put: `${b} × ${b}`, n: b * b, why: '두 띠가 겹치는 모서리의 넓이입니다. (−b) × (−b)라서 부호가 양수입니다.', trap: [[2 * b, twice], [-b * b, '음수를 두 번 곱하면 양수입니다.']] },
      { say: '큰 정사각형에서 띠 두 개를 뺀다', f: 'a² − 2ab', put: '{1} − {3}', n: r, why: '겹친 모서리까지 두 번 빠져서 아직 답이 아닙니다. 이 값은 음수가 될 수도 있습니다.', trap: [[a * a + 2 * ab, '더했습니다. (a − b)²에서는 2ab를 뺍니다.'], [a * a - ab, '띠를 하나만 뺐습니다. 3번 줄의 값을 뺍니다.']] },
      { say: '두 번 뺀 모서리를 한 번 더한다', f: 'a² − 2ab + b²', put: '{5} + {4}', n: r + b * b, why: '모서리 b²은 세로 띠와 가로 띠에 모두 들어 있어서 두 번 빠졌습니다. 한 번 되돌리면 맞습니다.', trap: [[a * a + b * b, '가운데의 −2ab를 빼먹었습니다.'], [a * a - b * b, 'a² − b²을 구했습니다. 가운데의 −2ab가 빠졌고 b²의 부호도 다릅니다.'], [r - b * b, 'b²을 또 뺐습니다. 이미 두 번 뺐으므로 더합니다.']] },
    ];
  },
  end: ({ a, b }) => `검산하면 ${a} − ${b} = ${fmt(a - b)}이고, 제곱하면 ${fmt((a - b) ** 2)}입니다.`,
  goal: ({ a, b }) => (a - b) ** 2,
};
const smoothstep = {
  id: 'smooth', t: 'smoothstep에 숫자 넣기',
  eq: 'smoothstep(t) = t² × (3 − 2t)',
  given: [['진행률 t', v => v.t]],
  vals: S => ({ t: +S.t.toFixed(2) }), on: S => { S.mode = 'ease'; if (S.t < .01 || S.t > .99) S.t = .3; }, put: (S, v) => { S.t = v.t; },
  gen: () => ({ t: pick([.1, .2, .25, .3, .4, .6, .7, .75, .8, .9]) }),
  guess: ({ t }) => t === .5 ? null : { q: `결과는 ${t}보다 클까요?`, a: t > .5, why: t > .5 ? '가운데를 지나면 t보다 앞서 갑니다. 그래야 도착할 때 천천히 멈출 수 있습니다.' : '천천히 출발하므로 앞의 절반에서는 t보다 뒤에 있습니다.' },
  steps: ({ t }) => [
    { say: 't를 제곱한다', f: 't²', put: `${t} × ${t}`, n: t * t, tol: 5e-4, why: '0과 1 사이의 수는 제곱하면 더 작아집니다. 그래서 천천히 출발합니다.', trap: [[2 * t, '제곱이 아니라 2배를 했습니다. 같은 수를 두 번 곱합니다.']] },
    { say: '괄호 안의 곱셈을 먼저 한다', f: '2t', put: `2 × ${t}`, n: 2 * t, tol: 5e-4, why: '2t는 2와 t를 곱한 값입니다. 빼기보다 곱셈을 먼저 합니다.', trap: [[2 + t, '더했습니다. 2t는 2 × t입니다.'], [t * t, '제곱했습니다. 2를 곱합니다.']] },
    { say: '3에서 뺀다', f: '3 − 2t', put: '3 − {2}', n: 3 - 2 * t, tol: 5e-4, why: '괄호 안의 계산이 끝났습니다. t가 0일 때 3이고 1일 때 1입니다.', trap: [[t, '3 − 2를 먼저 계산했습니다. 곱셈 2 × t를 먼저 합니다.'], [3 + 2 * t, '더했습니다. 3에서 뺍니다.'], [2 * t - 3, '순서가 바뀌었습니다. 3에서 2번 줄의 값을 뺍니다.']] },
    { say: 't²과 곱한다', f: 't² × (3 − 2t)', put: '{1} × {3}', n: t * t * (3 - 2 * t), tol: 5e-4, why: 'easeIn의 t²에 1보다 큰 수를 곱해서 끝에서 1에 닿게 합니다.', trap: [[t * t * 3 - 2 * t, '괄호보다 앞의 곱셈을 먼저 했습니다. 괄호 안의 3 − 2t를 먼저 구합니다.'], [t * t + 3 - 2 * t, '더했습니다. 두 값을 곱합니다.'], [t * (3 - 2 * t), 't를 제곱하지 않았습니다. 1번 줄의 값을 곱합니다.']] },
  ],
  goal: ({ t }) => 3 * t ** 2 - 2 * t ** 3,
};

export default {
  id: 'func',
  short: '함수와 그래프',
  title: '함수와 그래프',
  lead: `함수는 입력 하나를 받아 출력 하나를 돌려주는 규칙이고, 입력과 출력을 좌표평면에 찍어 모두 이은 것이 그래프입니다. 여기에 나오는 기울기와 평행 이동은 §diff의 미분과 §motion의 운동 공식에서 다시 쓰입니다.`,
  tip: S => S.mode === 'sq' ? '재생하면 띠를 차례로 뺍니다' : S.mode === 'ease' ? '재생하면 네 점이 같은 시간 동안 움직입니다' : '점을 끌거나 막대를 움직이면 값이 바뀝니다',
  viz: `<canvas id="cv-func"></canvas>`,
  bar: segHTML('func-mode', [['lin', '일차함수'], ['quad', '이차함수'], ['sq', '제곱 풀기'], ['ease', '이징 곡선']]),
  controls: `<div id="func-c-lin">${rngHTML('func-a', '기울기 a', -4, 4, .5, 'yc')}${rngHTML('func-b', '절편 b', -5, 5, .5)}</div>
    <div id="func-c-quad">${rngHTML('func-qa', '모양 a', -3, 3, .25)}${rngHTML('func-h', '좌우 이동 h', -5, 5, .5)}${rngHTML('func-k', '상하 이동 k', -5, 5, .5)}</div>
    <div id="func-c-x">${rngHTML('func-x', '넣는 값 x', -5, 5, .5)}</div>
    <div id="func-c-ease">${rngHTML('func-t', '진행률 t', 0, 1, .01)}</div>
    <div id="func-c-sq">${rngHTML('func-sa', '큰 변 a', 2, 9, .5, 'a')}${rngHTML('func-sb', '뺄 길이 b', .5, 8, .5, 'b')}${rngHTML('func-cut', '순서', 0, 3, 1)}</div>`,
  story: [
    { h: '입력과 출력', t: `y = x + 1에 2를 넣으면 3이 나오고, 같은 값을 넣으면 언제나 같은 값이 나옵니다. 출력이 두 개로 갈라지는 규칙은 함수가 아니라서, 게임에서 레벨을 넣어 공격력을 얻는 표도 레벨마다 값이 하나씩만 있습니다.`, to: { mode: 'lin', a: 1, b: 1, x: 2 } },
    { h: '그래프', t: `x에 −5부터 5까지 차례로 넣으면서 나온 점 (x, y)를 모두 찍으면 선이 하나 그려집니다. 이 선 위의 한 점은 입력 하나와 그 출력을 함께 나타냅니다.`, to: { x: -5 }, then: { x: 5 } },
    { h: '기울기', t: `a를 2로 바꾸면 x가 1 늘어날 때마다 y가 2씩 늘어납니다. 그래프에서 오른쪽으로 1, 위로 a만큼 그린 두 선이 이 비율이고, 직선은 어디에서 재도 기울기가 같습니다.`, to: { a: 2, x: 1 } },
    { h: '절편', t: `b는 x가 0일 때의 y라서 직선이 세로축과 만나는 높이가 됩니다. b를 −2로 내리면 기울기는 그대로 둔 채 직선 전체가 아래로 내려갑니다.`, to: { b: -2 } },
    { h: '꼭짓점 이동', t: `y = (x − h)²에서 h를 0에서 3으로 늘리면 그래프가 오른쪽으로 갑니다. 꼭짓점은 괄호 안이 0이 되는 곳에 생기는데, x − h가 0이 되려면 x가 h여야 하기 때문입니다.`, to: { mode: 'quad', qa: 1, h: 0, k: 0, x: 0 }, then: { h: 3, x: 3 } },
    { h: '제곱 풀기', t: `(a − b)²을 풀면 a² − 2ab + b²입니다. 한 변이 a인 정사각형에서 폭이 b인 띠를 세로로 한 번, 가로로 한 번 빼면 남는 부분이 (a − b)²입니다. 이때 모서리 b²이 두 번 빠지므로 한 번 더해 줍니다.`, to: { mode: 'sq', sa: 5, sb: 2, cut: 0 }, then: { cut: 3 }, ms: 3600 },
    { h: '이징 곡선', t: `시간의 진행률 t를 넣어 위치를 얻는 함수를 이징이라고 부릅니다. 재생하면 네 점이 같은 1.6초 동안 서로 다르게 움직이는데, smoothstep은 출발할 때와 도착할 때 모두 천천히 움직입니다.`, to: { mode: 'ease', t: 0 } },
  ],
  why: [
    ['일차함수가 직선인 이유', `x가 1 늘어날 때 y가 늘어나는 양이 어디서나 a로 같아서 선이 꺾이지 않습니다.`],
    ['(x − h)²의 모양', `제곱은 0보다 작아지지 않으므로 괄호 안이 0일 때 가장 작은 값이 나옵니다. 앞에 곱하는 a가 음수면 위아래가 뒤집혀 그 점이 가장 높은 곳이 되고, |a|가 커질수록 폭이 좁아집니다.`],
    ['이징에 0부터 1까지 넣는 이유', `진행률과 결과를 모두 0에서 1 사이로 맞춰 두면 시작 값과 끝 값이 무엇이든 A + (B − A) × 결과로 바꿔 쓸 수 있습니다.`],
  ],
  uses: [
    ['거리별 데미지 감소', `damage = max - k * distance`],
    ['점프 궤적', `시간에 대한 이차함수라서 §motion에서 다시 다룹니다`],
    ['UI와 카메라 연출', `FMath::SmoothStep, FMath::InterpEaseInOut, UCurveFloat`],
    ['레벨별 경험치', `레벨을 입력으로 받는 함수나 커브 테이블`],
  ],
  mistakes: [
    `(x − 3)²을 왼쪽으로 3만큼 옮긴 그래프로 읽는 경우가 많은데, 괄호가 0이 되는 x가 3이라서 오른쪽으로 갑니다.`,
    `기울기를 x의 변화 ÷ y의 변화로 뒤집어 계산하면 역수가 나옵니다.`,
    `이징 함수에 0보다 작거나 1보다 큰 t를 넣으면 곡선이 범위를 벗어나니 먼저 clamp로 자릅니다.`,
  ],
  missions: [
    { t: `일차함수의 기울기를 음수로 바꿔 내려가는 직선 만들기`, c: S => S.mode === 'lin' && S.a < 0 },
    { t: `이차함수의 꼭짓점을 (2, −1)로 옮기기`, c: S => S.mode === 'quad' && S.h === 2 && S.k === -1 },
    { t: `이차함수의 a를 음수로 바꿔 위아래를 뒤집기`, c: S => S.mode === 'quad' && S.qa < 0 },
    { t: `이징 곡선을 재생해서 네 점의 움직임 비교하기`, play: true, c: S => S.played },
  ],
  state: { mode: 'lin', a: 1, b: 1, qa: 1, h: 0, k: 0, x: 2, t: .5, played: false, sa: 5, sb: 2, cut: 0 },
  work: [square, smoothstep],
  // 재생 막대가 움직일 값. v 는 재생을 시작할 때의 값이고 u 는 0에서 1까지의 진행률이다
  play: S => S.mode === 'sq' ? { ms: 4200, lin: true, at: u => ({ cut: 3 * u }) } : S.mode === 'ease' ? { ms: 1600, lin: true, at: u => ({ t: u, played: u === 1 }) } : { ms: 2200, at: (u, v) => ({ x: lp(v.x > 0 ? -5 : 5, v.x, u) }) },
  init(ch) {
    const S = ch.S, cv = ch.cv = new Cv($('#cv-func'), () => draw());
    const gv = new View(cv, (w, h) => [0, 0, w, h], [-6, 6, -6, 6]);
    const ev = new View(cv, (w, h) => [0, 0, w, h * .66], [-.08, 1.08, -.22, 1.22], false), qv = new View(cv, (w, h) => [0, 0, w, h], [-1, 6, -1, 6]);
    const f = x => S.mode === 'lin' ? S.a * x + S.b : S.qa * (x - S.h) ** 2 + S.k;
    const E = [['lerp: t', t => t, 'a'], ['easeIn: t²', t => t * t, 'xc'], ['easeOut: 1 − (1 − t)²', t => 1 - (1 - t) ** 2, 'yc'], ['smoothstep: 3t² − 2t³', t => t * t * (3 - 2 * t), 'r']];
    cv.handles = [{ v: gv, get: () => S.mode === 'lin' || S.mode === 'quad' ? [S.x, f(S.x)] : null, set: x => { S.x = clamp(x, -5, 5); ch.up(); } },
    { v: gv, get: () => S.mode === 'quad' ? [S.h, S.k] : null, set: (x, y) => { S.h = clamp(x, -5, 5); S.k = clamp(y, -5, 5); ch.up(); } }];
    /** 큰 정사각형에서 세로 띠, 가로 띠를 차례로 빼고 겹친 모서리를 표시한다 */
    function drawSq() {
      const a = S.sa, b = S.sb, r = a - b, hide = ch.wk?.solving && ch.wk.id === 'square', cut = hide ? [0, 0, 1, 2, 3, 3, 3][ch.wk.done.length] : S.cut, k = i => clamp(cut - i, 0, 1), area = (n, x, room = a) => hide || room / a < .28 ? n : `${n} = ${fmt(x)}`; // 좁은 칸에는 이름만 적는다
      const box = (x0, y0, x1, y1, ...c) => qv.poly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], ...c), t = (p, s, col, size = 15, dy = 5) => qv.text(p, s, col, 0, dy, size, 'center');
      qv.fit([-a * .16, a * 1.2, -a * .16, a * 1.16]);
      box(0, 0, a, a, alpha(pal.a, .22), pal.a, 3);
      if (k(0)) box(a - b * k(0), 0, a, a, alpha(pal.b, .4), pal.b, 2);
      if (k(1)) box(0, a - b * k(1), a, a, alpha(pal.b, .4), pal.b, 2);
      if (k(2) > .5) box(r, r, a, a, null, pal.r, 5);
      if (cut < .05) t([a / 2, a / 2], area('a²', a * a), pal.a, 20); else if (cut >= 1.95) t([r / 2, r / 2], hide || r / a < .45 ? '(a − b)²' : `(a − b)² = ${fmt(r * r)}`, pal.a, r / a > .5 ? 18 : r / a > .25 ? 13 : 9);
      if (k(0) > .95) t([a - b / 2, r / 2], area('ab', a * b, b), pal.b); if (k(1) > .95) t([r / 2, a - b / 2], area('ab', a * b, r), pal.b, b / a < .1 ? 11 : 15);
      if (k(2) > .5) t([a - b / 2, a - b / 2], area('b²', b * b, b), pal.r, b / a < .1 ? 11 : 15);
      qv.line([0, -a * .03], [a, -a * .03], pal.ink, 2); t([a / 2, 0], `a = ${fmt(a)}`, pal.ink, 15, 30);
      if (cut > .05) { qv.line([a * 1.03, r], [a * 1.03, a], pal.b, 3); qv.text([a * 1.03, a - b / 2], `b = ${fmt(b)}`, pal.b, 8, 5, 15); }
    }
    function draw() {
      if (S.mode === 'sq') return drawSq();
      if (S.mode !== 'ease') {
        gv.fit(); gv.grid();
        gv.clip(() => {
          gv.curve(f, pal.a, 3.5);
          const y = f(S.x);
          gv.line([S.x, 0], [S.x, y], alpha(pal.b, .7), 2, [5, 4]); gv.line([0, y], [S.x, y], alpha(pal.b, .7), 2, [5, 4]);
          if (S.mode === 'lin') { gv.line([S.x, y], [S.x + 1, y], pal.xc, 3); gv.line([S.x + 1, y], [S.x + 1, y + S.a], pal.yc, 3); gv.text([S.x + 1, y + S.a / 2], `a = ${fmt(S.a)}`, pal.yc, 8, 4, 13); gv.text([S.x + .5, y], '1', pal.xc, -4, 18, 13); gv.dot([0, S.b], pal.ink, 5); gv.text([0, S.b], `b = ${fmt(S.b)}`, pal.ink, 8, 16, 13); }
          else { gv.dot([S.h, S.k], pal.r, 7); gv.text([S.h, S.k], `꼭짓점 (${fmt(S.h)}, ${fmt(S.k)})`, pal.r, 10, S.qa >= 0 ? 20 : -10); }
          gv.dot([S.x, y], pal.b, 8); gv.text([S.x, y], `(${fmt(S.x)}, ${fmt(y)})`, pal.b, ...(S.mode === 'lin' ? [-12, S.a >= 0 ? -8 : 22, 14, 'right'] : [10, -10]));
        });
      } else {
        ev.fit(); ev.grid({ xl: 't', yl: '출력' });
        ev.clip(() => { for (const [, g, k] of E) ev.curve(g, pal[k], 3, 0, 1); ev.line([S.t, -.2], [S.t, 1.2], pal.muted, 1.5, [4, 4]); for (const [, g, k] of E) ev.dot([S.t, g(S.t)], pal[k], 6); });
        const c = cv.c, top = cv.h * .7, gap = (cv.h - top - 8) / 4, x0 = 24, x1 = cv.w - 24;
        E.forEach(([name, g, k], i) => {
          const y = top + gap * (i + .5); c.strokeStyle = pal.grid2; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke();
          c.fillStyle = pal[k]; c.beginPath(); c.arc(x0 + (x1 - x0) * g(S.t), y, 9, 0, 7); c.fill();
          c.font = `700 12px ${pal.font}`; c.fillText(name, x0, y - 10);
        });
      }
    }
    ch.ui = [seg('func-mode', () => S.mode, v => { S.mode = v; ch.up(); }),
    rng('func-a', () => S.a, v => { S.a = v; ch.up(); }), rng('func-b', () => S.b, v => { S.b = v; ch.up(); }),
    rng('func-qa', () => S.qa, v => { S.qa = v; ch.up(); }), rng('func-h', () => S.h, v => { S.h = v; ch.up(); }), rng('func-k', () => S.k, v => { S.k = v; ch.up(); }),
    rng('func-x', () => S.x, v => { S.x = v; ch.up(); }), rng('func-t', () => S.t, v => { S.t = v; ch.up(); }),
    rng('func-sa', () => S.sa, v => { S.sa = v; S.sb = Math.min(S.sb, v - .5); ch.up(); }), rng('func-sb', () => S.sb, v => { S.sb = Math.min(v, S.sa - .5); ch.up(); }), rng('func-cut', () => Math.round(S.cut), v => { S.cut = v; ch.up(); }, v => ['시작', '띠 하나', '띠 둘', '모서리'][v])];
    ch.calc = () => {
      $('#func-c-lin').hidden = S.mode !== 'lin'; $('#func-c-quad').hidden = S.mode !== 'quad'; $('#func-c-x').hidden = S.mode === 'ease' || S.mode === 'sq'; $('#func-c-sq').hidden = S.mode !== 'sq'; $('#func-c-ease').hidden = S.mode !== 'ease';
      if (S.mode === 'lin') return `<p class="fml">y = ${S.a === 1 ? '' : S.a === -1 ? '−' : fmt(S.a)}x + ${PN(S.b)}</p><div>${fmt(S.a)} × ${PN(S.x)} + ${PN(S.b)}</div><div class="big cb">y = ${fmt(f(S.x))}</div><div>x가 1 늘어날 때 y는 ${fmt(Math.abs(S.a))}만큼 ${S.a >= 0 ? '늘어납니다' : '줄어듭니다'}</div>`;
      if (S.mode === 'sq') { const a = S.sa, b = S.sb; return `<p class="fml">(a − b)² = a² − 2ab + b²</p><div>${fmt(a * a)} − ${fmt(2 * a * b)} + ${fmt(b * b)}</div><div class="big ca">${fmt((a - b) ** 2)}</div><div>(${fmt(a)} − ${fmt(b)})² = ${fmt(a - b)}²과 같습니다</div>`; }
      if (S.mode === 'quad') return `<p class="fml">y = ${fmt(S.qa)}(x − ${PN(S.h)})² + ${PN(S.k)}</p><div>괄호 ${fmt(S.x)} − ${PN(S.h)} = ${fmt(S.x - S.h)}, 제곱하면 ${fmt((S.x - S.h) ** 2)}</div><div>${fmt(S.qa)} × ${fmt((S.x - S.h) ** 2)} + ${PN(S.k)}</div><div class="big cb">y = ${fmt(f(S.x))}</div><div>꼭짓점 (${fmt(S.h)}, ${fmt(S.k)})${S.qa ? `에서 y가 가장 ${S.qa > 0 ? '작습니다' : '큽니다'}` : ''}</div>`;
      return `<p class="fml">진행률 t = ${fmt(S.t, 2)}</p>${E.map(([n, g, k]) => `<div><i class="key" style="background:var(--${k})"></i>${n} = <b>${fmt(g(S.t))}</b></div>`).join('')}`;
    };
  },
  quiz: [
    () => ({ q: 'y = (x − 3)² + 1 그래프의 꼭짓점은?', o: ['(3, 1)', '(−3, 1)', '(1, 3)', '(3, −1)'], a: 0, why: '괄호 (x − 3)이 0이 되는 x = 3에 꼭짓점이 생기고, 그때 y는 0 + 1 = 1입니다.' }),
    () => ({ q: 'y = −2x + 5에서 x가 1 늘어나면 y는?', o: ['2 줄어든다', '2 늘어난다', '5 줄어든다', '변하지 않는다'], a: 0, why: '기울기 −2는 x가 1 늘어날 때 y가 바뀌는 양이라서 2 줄어듭니다.' }),
    () => ({ q: '다음 중 함수가 아닌 것은?', o: ['같은 x를 넣었는데 y가 두 가지로 나오는 규칙', 'x가 무엇이든 y = 7인 규칙', 'y = x²', '레벨을 넣으면 필요 경험치가 나오는 표'], a: 0, why: '함수는 입력 하나에 출력이 하나여야 합니다. 늘 7이 나오는 규칙도 이 조건을 지키므로 함수입니다.' }),
    () => ({ q: 'UI 창이 천천히 출발해서 천천히 멈추게 하려면 어떤 곡선을 써야 할까요?', o: ['smoothstep (3t² − 2t³)', 'lerp (t)', 'easeIn (t²)', 'y = 2t'], a: 0, why: 'smoothstep은 t가 0일 때와 1일 때 기울기가 모두 0입니다. easeIn은 도착하는 순간이 가장 빠릅니다.' }),
    () => { const a = rnd(-4, 4) || 2, b = rnd(-6, 6), x = rnd(-5, 5); return { q: `y = ${term(a, 'x', true)}${term(b)}에서 x = ${x}일 때 y의 값은?`, n: a * x + b, tol: .001, why: `${a} × ${PN(x, 0)}${term(b)} = ${a * x + b}` }; },
    () => { const a = pick([1, 2, -1, 3]), h = rnd(-3, 3), k = rnd(-4, 4), x = rnd(-3, 4); const sq = h ? `(x ${h > 0 ? '−' : '+'} ${Math.abs(h)})²` : 'x²', v = (x - h) ** 2; return { q: `y = ${term(a, sq, true)}${term(k)}에서 x = ${x}일 때 y는?`, n: a * v + k, tol: .001, why: `${sq} = ${v}이므로 y = ${a} × ${v}${term(k)} = ${a * v + k}` }; },
  ],
};
