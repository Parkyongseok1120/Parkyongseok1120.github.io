// 글과 그림을 함께 담은 장 하나. 구조 설명은 index.js 에 있다.
import { $, fmt, PN, clamp, pal, alpha, rnd, pick, Cv, View, seg, rng, segHTML, rngHTML, lp, term } from '../engine.js';

export default {
  id: 'func',
  short: '함수와 그래프',
  title: '함수와 그래프',
  lead: `함수는 입력 하나를 받아 출력 하나를 돌려주는 규칙이고, 입력과 출력을 좌표평면에 찍어 모두 이은 것이 그래프입니다. 여기에 나오는 기울기와 평행 이동은 §diff의 미분과 §motion의 운동 공식에서 다시 쓰입니다.`,
  tip: '점을 끌거나 막대를 움직이면 값이 바뀝니다',
  viz: `<canvas id="cv-func"></canvas>`,
  bar: segHTML('func-mode', [['lin', '일차함수'], ['quad', '이차함수'], ['ease', '이징 곡선']]),
  controls: `<div id="func-c-lin">${rngHTML('func-a', '기울기 a', -4, 4, .5, 'yc')}${rngHTML('func-b', '절편 b', -5, 5, .5)}</div>
    <div id="func-c-quad">${rngHTML('func-qa', '모양 a', -3, 3, .25)}${rngHTML('func-h', '좌우 이동 h', -5, 5, .5)}${rngHTML('func-k', '상하 이동 k', -5, 5, .5)}</div>
    <div id="func-c-x">${rngHTML('func-x', '넣는 값 x', -5, 5, .5)}</div>
    <div id="func-c-ease">${rngHTML('func-t', '진행률 t', 0, 1, .01)}</div>`,
  story: [
    { h: '입력과 출력', t: `y = x + 1에 2를 넣으면 3이 나오고, 같은 값을 넣으면 언제나 같은 값이 나옵니다. 출력이 두 개로 갈라지는 규칙은 함수가 아니라서, 게임에서 레벨을 넣어 공격력을 얻는 표도 레벨마다 값이 하나씩만 있습니다.`, to: { mode: 'lin', a: 1, b: 1, x: 2 } },
    { h: '그래프', t: `x에 −5부터 5까지 차례로 넣으면서 나온 점 (x, y)를 모두 찍으면 선이 하나 그려집니다. 이 선 위의 한 점은 입력 하나와 그 출력을 함께 나타냅니다.`, to: { x: -5 }, then: { x: 5 } },
    { h: '기울기', t: `a를 2로 바꾸면 x가 1 늘어날 때마다 y가 2씩 늘어납니다. 그래프에서 오른쪽으로 1, 위로 a만큼 그린 두 선이 이 비율이고, 직선은 어디에서 재도 기울기가 같습니다.`, to: { a: 2, x: 1 } },
    { h: '절편', t: `b는 x가 0일 때의 y라서 직선이 세로축과 만나는 높이가 됩니다. b를 −2로 내리면 기울기는 그대로 둔 채 직선 전체가 아래로 내려갑니다.`, to: { b: -2 } },
    { h: '꼭짓점 이동', t: `y = (x − h)²에서 h를 0에서 3으로 늘리면 그래프가 오른쪽으로 갑니다. 꼭짓점은 괄호 안이 0이 되는 곳에 생기는데, x − h가 0이 되려면 x가 h여야 하기 때문입니다.`, to: { mode: 'quad', qa: 1, h: 0, k: 0, x: 0 }, then: { h: 3, x: 3 } },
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
  state: { mode: 'lin', a: 1, b: 1, qa: 1, h: 0, k: 0, x: 2, t: .5, played: false },
  // 재생 막대가 움직일 값. v 는 재생을 시작할 때의 값이고 u 는 0에서 1까지의 진행률이다
  play: S => S.mode === 'ease' ? { ms: 1600, lin: true, at: u => ({ t: u, played: u === 1 }) } : { ms: 2200, at: (u, v) => ({ x: lp(v.x > 0 ? -5 : 5, v.x, u) }) },
  init(ch) {
    const S = ch.S, cv = ch.cv = new Cv($('#cv-func'), () => draw());
    const gv = new View(cv, (w, h) => [0, 0, w, h], [-6, 6, -6, 6]);
    const ev = new View(cv, (w, h) => [0, 0, w, h * .66], [-.08, 1.08, -.22, 1.22], false);
    const f = x => S.mode === 'lin' ? S.a * x + S.b : S.qa * (x - S.h) ** 2 + S.k;
    const E = [['lerp: t', t => t, 'a'], ['easeIn: t²', t => t * t, 'xc'], ['easeOut: 1 − (1 − t)²', t => 1 - (1 - t) ** 2, 'yc'], ['smoothstep: 3t² − 2t³', t => t * t * (3 - 2 * t), 'r']];
    cv.handles = [{ v: gv, get: () => S.mode !== 'ease' ? [S.x, f(S.x)] : null, set: x => { S.x = clamp(x, -5, 5); ch.up(); } },
    { v: gv, get: () => S.mode === 'quad' ? [S.h, S.k] : null, set: (x, y) => { S.h = clamp(x, -5, 5); S.k = clamp(y, -5, 5); ch.up(); } }];
    function draw() {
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
    rng('func-x', () => S.x, v => { S.x = v; ch.up(); }), rng('func-t', () => S.t, v => { S.t = v; ch.up(); })];
    ch.calc = () => {
      $('#func-c-lin').hidden = S.mode !== 'lin'; $('#func-c-quad').hidden = S.mode !== 'quad'; $('#func-c-x').hidden = S.mode === 'ease'; $('#func-c-ease').hidden = S.mode !== 'ease';
      if (S.mode === 'lin') return `<p class="fml">y = ${S.a === 1 ? '' : S.a === -1 ? '−' : fmt(S.a)}x + ${PN(S.b)}</p><div>${fmt(S.a)} × ${PN(S.x)} + ${PN(S.b)}</div><div class="big cb">y = ${fmt(f(S.x))}</div><div>x가 1 늘어날 때 y는 ${fmt(Math.abs(S.a))}만큼 ${S.a >= 0 ? '늘어납니다' : '줄어듭니다'}</div>`;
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
