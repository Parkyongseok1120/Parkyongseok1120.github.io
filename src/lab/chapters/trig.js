// 글과 그림을 함께 담은 장 하나. 구조 설명은 index.js 에 있다.
import { $, D2R, TAU, fmt, PN, pal, alpha, pick, Cv, View, seg, rng, segHTML, rngHTML } from '../engine.js';

export default {
  id: 'trig',
  short: '삼각함수',
  title: '삼각함수',
  lead: `반지름이 1인 원 위의 점을 각도 θ만큼 돌리면 가로 좌표가 cos θ, 세로 좌표가 sin θ입니다. 회전과 왕복 운동을 계산할 때 쓰이고, §xform의 회전 행렬도 이 두 값으로 만듭니다.`,
  tip: '원 위의 점을 끌면 각도가 바뀝니다',
  viz: `<canvas id="cv-trig"></canvas>`,
  bar: segHTML('trig-mode', [['circle', '단위원'], ['tan', '탄젠트'], ['wave', '파동']]),
  controls: `<div id="trig-c1">${rngHTML('trig-th', '각도 θ', 0, 360, 1)}</div>
    <div id="trig-c2">${rngHTML('trig-A', '진폭 A', .2, 2, .1)}${rngHTML('trig-w', '각속도 ω', .5, 8, .05)}${rngHTML('trig-ph', '위상 φ', -180, 180, 5)}</div>`,
  story: [
    { h: '단위원', t: `중심이 원점이고 반지름이 1인 원에서 오른쪽 끝을 0°로 두고, 여기서 반시계 방향으로 돈 만큼을 각도 θ로 잽니다.`, to: { mode: 'circle', th: 0 } },
    { h: 'cos과 sin', t: `점에서 가로축으로 수직선을 내리면 빗변이 1인 직각삼각형이 생기는데, 밑변의 길이가 <b class="cx">cos θ</b>이고 높이가 <b class="cy">sin θ</b>입니다. θ가 90°를 넘으면 점이 왼쪽으로 가면서 cos이 음수가 됩니다.`, to: { th: 40 } },
    { h: '사인 곡선', t: `점이 한 바퀴 도는 동안 높이를 각도 순서대로 옆에 찍으면 오른쪽의 sin 곡선이 됩니다. 가로 좌표를 찍은 cos 곡선은 모양이 같고 90°만큼 앞서 있습니다.`, to: { th: 0 }, then: { th: 360 } },
    { h: '라디안', t: `라디안은 반지름이 1인 원에서 지나온 호의 길이로 각도를 재는 단위입니다. 1라디안은 약 57.3°이고, 한 바퀴는 원의 둘레와 같은 2π입니다. FMath::Sin과 FMath::Cos도 라디안을 받습니다.`, to: { th: 57.2958 } },
    { h: '제곱의 합', t: `직각삼각형의 빗변이 1이라서 §pytha의 피타고라스 정리를 쓰면 cos²θ + sin²θ가 어떤 각도에서도 1이 됩니다.`, to: { th: 30 } },
    { h: '탄젠트', t: `tan θ는 sin θ를 cos θ로 나눈 값이라서 원점과 점을 잇는 직선의 기울기와 같습니다. 직선을 늘여 x = 1인 세로선과 만나는 높이로 읽을 수 있는데, 90°에서는 두 직선이 평행해져 값이 없습니다.`, to: { mode: 'tan', th: 20 }, then: { th: 80 } },
    { h: '파동', t: `각도 자리에 시간을 넣으면 y = A sin(ωt + φ)가 되어 위아래로 흔들리는 움직임이 나옵니다. A가 흔들리는 높이, ω가 빠르기, φ가 시작하는 지점을 정합니다.`, to: { mode: 'wave', A: 1, w: Math.PI, ph: 0 } },
  ],
  why: [
    ['라디안으로 미분하면 식이 간단한 이유', `각도를 호의 길이로 재면 sin을 미분한 결과가 그대로 cos이 됩니다. 도(°)로 재면 미분할 때마다 π/180이 따라붙습니다.`],
    ['탄젠트의 주기가 180°인 이유', `반 바퀴를 돌면 점은 반대편으로 가지만 원점을 지나는 직선은 그대로라서 기울기도 같습니다.`],
    ['atan2를 따로 쓰는 이유', `atan(y / x)는 나눗셈을 먼저 하면서 x와 y의 부호가 사라져 −90°부터 90°까지만 돌려줍니다. atan2(y, x)는 두 부호를 모두 보고 네 방향을 구분합니다.`],
    ['점의 회전', `점 (x, y)를 θ만큼 돌리면 (x cos θ − y sin θ, x sin θ + y cos θ)가 됩니다. 이 식을 표로 적은 것이 §xform의 회전 행렬입니다.`],
  ],
  uses: [
    ['위아래로 떠다니는 아이템', `Z = BaseZ + A * sin(w * t)`],
    ['원형으로 도는 이동', `(r * cos(w * t), r * sin(w * t))`],
    ['포탑의 조준 각도', `atan2(dy, dx)`],
    ['경사로의 높이', `수평 거리 * tan(경사각)`],
    ['거리 d에서 카메라에 보이는 폭', `2 * d * tan(FOV / 2)`],
  ],
  mistakes: [
    `FMath::Sin(90)처럼 도(°)를 그대로 넣으면 90라디안으로 계산됩니다. FMath::DegreesToRadians로 바꿔서 넣습니다.`,
    `atan(y / x)로 방향을 구하면 왼쪽에 있는 목표를 오른쪽으로 잘못 가리키고, x가 0일 때는 0으로 나누게 됩니다.`,
    `ω를 주기로 착각하는 경우가 있는데, 주기는 2π ÷ ω입니다.`,
    `90° 근처의 tan은 값이 급격히 커지므로 방향을 다룰 때는 벡터와 atan2를 씁니다.`,
  ],
  missions: [
    { t: `θ를 90°로 맞춰 sin이 1이 되는지 보기`, c: S => S.mode === 'circle' && Math.abs(S.th - 90) < .5 },
    { t: `θ를 180°로 맞춰 cos이 −1이 되는지 보기`, c: S => S.mode === 'circle' && Math.abs(S.th - 180) < .5 },
    { t: `탄젠트에서 tan θ를 1로 만들기`, c: S => S.mode === 'tan' && Math.abs(S.th - 45) < .5 },
    { t: `탄젠트에서 θ를 85° 이상 90° 미만으로 올려 값이 커지는 모습 보기`, c: S => S.mode === 'tan' && S.th >= 85 && S.th < 90 },
    { t: `파동의 주기를 2초로 만들기`, c: S => S.mode === 'wave' && Math.abs(TAU / S.w - 2) < .03 },
    { t: `위상 φ를 바꿔 sin 곡선을 cos 곡선과 겹치게 만들기`, c: S => S.mode === 'wave' && Math.abs(S.ph - 90) < 1 },
  ],
  state: { mode: 'circle', th: 40, A: 1, w: Math.PI, ph: 0, t: 0 },
  // 재생 막대가 움직일 값. v 는 재생을 시작할 때의 값이고 u 는 0에서 1까지의 진행률이다
  play: S => S.mode === 'wave' ? { ms: 4200, lin: true, at: u => ({ t: 4.19 * u }) } : { ms: S.mode === 'tan' ? 3600 : 2600, at: (u, v) => ({ th: (v.th || 360) * u }) },
  init(ch) {
    const S = ch.S, cv = ch.cv = new Cv($('#cv-trig'), () => draw());
    const side = (w, h) => w > h * 1.15;
    const cvw = new View(cv, (w, h) => side(w, h) ? [0, 0, w * .42, h] : [0, 0, w, h * .5], [-1.45, 1.45, -1.45, 1.45]);
    const gvw = new View(cv, (w, h) => side(w, h) ? [w * .42, 0, w * .58, h] : [0, h * .5, w, h * .5], [-.2, TAU + .35, -1.45, 1.45], false);
    const wv = new View(cv, (w, h) => [0, 0, w * .8, h], [-.1, 4.2, -2.4, 2.4], false);
    const coin = new View(cv, (w, h) => [w * .8, 0, w * .2, h], [-1, 1, -2.4, 2.4], false);
    const tvw = new View(cv, (w, h) => side(w, h) ? [0, 0, w * .42, h] : [0, 0, w, h * .5], [-1.4, 1.9, -3.2, 3.2]);
    const tgv = new View(cv, (w, h) => side(w, h) ? [w * .42, 0, w * .58, h] : [0, h * .5, w, h * .5], [-.2, TAU + .35, -4, 4], false);
    const tanOf = th => { const c = Math.cos(th * D2R); return Math.abs(c) < 1e-9 ? Infinity : Math.tan(th * D2R); };
    cv.handles = [{ v: cvw, snap: 0, get: () => S.mode === 'circle' ? [Math.cos(S.th * D2R), Math.sin(S.th * D2R)] : null, set: (x, y) => { let a = Math.atan2(y, x) / D2R; if (a < 0) a += 360; S.th = Math.round(a); ch.up(); } },
      { v: tvw, snap: 0, get: () => S.mode === 'tan' ? [Math.cos(S.th * D2R), Math.sin(S.th * D2R)] : null, set: (x, y) => { let a = Math.atan2(y, x) / D2R; if (a < 0) a += 360; S.th = Math.round(a); ch.up(); } },
      { v: tvw, snap: 0, get: () => { if (S.mode !== 'tan') return null; const t = tanOf(S.th); return isFinite(t) && Math.abs(t) < 3.1 ? [1, t] : null; }, set: (x, y) => { const keep = Math.cos(S.th * D2R) < 0; let a = Math.atan(y) / D2R + (keep ? 180 : 0); if (a < 0) a += 360; S.th = Math.round(a); ch.up(); } }];
    function draw() {
      if (S.mode === 'circle') {
        const t = S.th * D2R, c = Math.cos(t), s = Math.sin(t);
        cvw.fit(); cvw.grid({ labels: false });
        cvw.poly(Array.from({ length: 97 }, (_, i) => [Math.cos(i / 96 * TAU), Math.sin(i / 96 * TAU)]), null, pal.grid2, 2);
        const cc = cvw.c; cc.strokeStyle = pal.r; cc.lineWidth = 6; cc.beginPath(); cc.arc(cvw.X(0), cvw.Y(0), cvw.sx, 0, -t, true); cc.stroke();
        cvw.poly([[0, 0], [c, 0], [c, s]], alpha(pal.a, .12));
        cvw.line([0, 0], [c, 0], pal.xc, 4); cvw.line([c, 0], [c, s], pal.yc, 4); cvw.line([0, 0], [c, s], pal.ink, 2.5);
        cvw.text([c / 2, 0], `cos ${fmt(c, 2)}`, pal.xc, -24, s >= 0 ? 20 : -10, 13); cvw.text([c, s / 2], `sin ${fmt(s, 2)}`, pal.yc, c >= 0 ? 8 : -70, 4, 13);
        cvw.label(`θ ${fmt(S.th, 1)}° = ${fmt(t, 3)} rad`, pal.r);
        cvw.dot([c, s], pal.b, 9);
        gvw.fit(); gvw.grid({ xPi: true, xl: 'θ (rad)', yl: '' });
        gvw.clip(() => { gvw.curve(Math.sin, alpha(pal.yc, .35), 2); gvw.curve(Math.cos, alpha(pal.xc, .35), 2); gvw.curve(Math.sin, pal.yc, 4, 0, t); gvw.curve(Math.cos, pal.xc, 3, 0, t, [6, 4]); gvw.dot([t, s], pal.yc, 7); gvw.dot([t, c], pal.xc, 6); gvw.text([t, s], 'sin', pal.yc); gvw.text([t, c], 'cos', pal.xc, 7, 16); });
        if (side(cv.w, cv.h)) { cv.c.setLineDash([3, 4]); cv.c.strokeStyle = alpha(pal.yc, .6); cv.c.lineWidth = 1.5; cv.c.beginPath(); cv.c.moveTo(cvw.X(c), cvw.Y(s)); cv.c.lineTo(gvw.X(t), gvw.Y(s)); cv.c.stroke(); cv.c.setLineDash([]); }
      } else if (S.mode === 'tan') {
        const t = S.th * D2R, c = Math.cos(t), s = Math.sin(t), tn = tanOf(S.th), fin = isFinite(tn) && Math.abs(c) > .012;
        tvw.fit(); const [, , ty0, ty1] = tvw.ext();
        tvw.clip(() => {
          tvw.grid({ labels: false });
          tvw.poly(Array.from({ length: 97 }, (_, i) => [Math.cos(i / 96 * TAU), Math.sin(i / 96 * TAU)]), null, pal.grid2, 2);
          tvw.line([1, ty0], [1, ty1], pal.muted, 2, [7, 5]); tvw.text([1, ty1], 'x = 1', pal.muted, 6, 20, 12);
          tvw.line([-9 * c, -9 * s], [9 * c, 9 * s], alpha(pal.ink, .25), 1.5);
          if (fin) {
            tvw.poly([[0, 0], [1, 0], [1, tn]], alpha(pal.b, .13));
            tvw.line([0, 0], [1, 0], pal.ink, 2); tvw.text([.5, 0], '1', pal.ink, -4, tn >= 0 ? 18 : -8, 13);
            tvw.line([1, 0], [1, tn], pal.b, 5); tvw.text([1, tn / 2], `tan ${fmt(tn, 2)}`, pal.b, 8, 4, 14);
            tvw.line([0, 0], [1, tn], pal.b, 2, c < 0 ? [5, 4] : null);
          }
          tvw.poly([[0, 0], [c, 0], [c, s]], alpha(pal.a, .1));
          tvw.line([0, 0], [c, 0], pal.xc, 3.5); tvw.line([c, 0], [c, s], pal.yc, 3.5); tvw.line([0, 0], [c, s], pal.ink, 2.5);
          tvw.text([c / 2, 0], `cos ${fmt(c, 2)}`, pal.xc, -26, s >= 0 ? -8 : 18, 12); tvw.text([c, s / 2], `sin ${fmt(s, 2)}`, pal.yc, c >= 0 ? -66 : 8, 4, 12);
          tvw.arc(.32, 0, t, pal.r, '', 2.5); tvw.text([.45 * Math.cos(t / 2), .45 * Math.sin(t / 2)], `${fmt(S.th, 0)}°`, pal.r, -12, 5, 12);
          tvw.dot([c, s], pal.ink, 8);
          if (fin && Math.abs(tn) < 3.1) tvw.dot([1, tn], pal.b, 9);
          const [tx0] = tvw.ext();
          if (!fin) tvw.text([tx0, ty1], '두 직선이 평행해서 tan 값이 없음', pal.bad, 8, 40, 12);
          else if (Math.abs(tn) >= 3.1) tvw.text([tx0, tn > 0 ? ty1 : ty0], `tan ${fmt(tn, 1)}, 화면 ${tn > 0 ? '위' : '아래'}쪽 바깥`, pal.b, 8, tn > 0 ? 40 : -12, 12);
        });
        tgv.fit(side(cv.w, cv.h) ? [-.2, TAU + .35, ty0, ty1] : [-.2, TAU + .35, -4, 4]); tgv.grid({ xPi: true, xl: 'θ (rad)', yl: '' });
        tgv.clip(() => {
          const [, , g0, g1] = tgv.ext(), e = .002, parts = [[0, Math.PI / 2 - e], [Math.PI / 2 + e, 1.5 * Math.PI - e], [1.5 * Math.PI + e, TAU]];
          for (const x of [Math.PI / 2, 1.5 * Math.PI]) { tgv.line([x, g0], [x, g1], alpha(pal.bad, .55), 1.5, [6, 5]); }
          tgv.text([Math.PI / 2, g1], '90°에서 끊김', pal.bad, 6, 34, 12);
          tgv.curve(Math.cos, alpha(pal.xc, .3), 2);
          for (const [a, b] of parts) { tgv.curve(Math.tan, alpha(pal.b, .32), 2, a, b); if (t > a) tgv.curve(Math.tan, pal.b, 4, a, Math.min(b, t)); }
          if (fin && tn > g0 && tn < g1) { tgv.dot([t, tn], pal.b, 7); tgv.text([t, tn], 'tan', pal.b); }
          tgv.text([TAU, Math.cos(TAU)], 'cos', pal.xc, -30, -8, 12);
        });
        if (side(cv.w, cv.h) && fin && tn > ty0 && tn < ty1) { cv.c.setLineDash([3, 4]); cv.c.strokeStyle = alpha(pal.b, .6); cv.c.lineWidth = 1.5; cv.c.beginPath(); cv.c.moveTo(tvw.X(1), tvw.Y(tn)); cv.c.lineTo(tgv.X(t), tgv.Y(tn)); cv.c.stroke(); cv.c.setLineDash([]); }
      } else {
        const g = x => S.A * Math.sin(S.w * x + S.ph * D2R);
        wv.fit(); wv.grid({ xl: 't (초)', yl: 'y' });
        wv.clip(() => { wv.curve(g, pal.a, 3.5); const T = TAU / S.w; wv.line([0, -2.25], [T, -2.25], pal.b, 3); wv.text([T / 2, -2.25], `주기 ${fmt(T, 2)}초`, pal.b, 0, -8, 13, 'center'); wv.line([S.t % 4.2, -2.4], [S.t % 4.2, 2.4], pal.muted, 1.5, [4, 4]); wv.dot([S.t % 4.2, g(S.t)], pal.b, 7); });
        coin.fit(); const y = g(S.t); coin.line([-.6, 0], [.6, 0], pal.grid2, 2, [4, 4]); coin.dot([0, y], pal.b, 18); coin.text([0, y], '아이템', pal.ink, 0, -26, 13, 'center');
      }
    }
    ch.ui = [seg('trig-mode', () => S.mode, v => { S.mode = v; ch.up(); }), rng('trig-th', () => Math.round(S.th), v => { S.th = v; ch.up(); }, v => v + '°'),
    rng('trig-A', () => S.A, v => { S.A = v; ch.up(); }), rng('trig-w', () => S.w, v => { S.w = v; ch.up(); }), rng('trig-ph', () => Math.round(S.ph), v => { S.ph = v; ch.up(); }, v => v + '°')];
    ch.calc = () => {
      $('#trig-c1').hidden = S.mode === 'wave'; $('#trig-c2').hidden = S.mode !== 'wave';
      const t = S.th * D2R, c = Math.cos(t), s = Math.sin(t);
      if (S.mode === 'tan') {
        const tn = tanOf(S.th), fin = Math.abs(c) > 1e-9, at = fin ? Math.atan(tn) / D2R : 90;
        return `<p class="fml">tan θ = sin θ ÷ cos θ</p><div>${fmt(s)} ÷ ${PN(c)}</div><div class="big cb">${fin ? fmt(tn) : '값이 없음'}</div>`
          + (fin ? `<div>180° 더 돌린 ${fmt((S.th + 180) % 360, 0)}°에서도 같은 값</div><div>atan(${fmt(tn)}) = ${fmt(at, 1)}°${Math.abs(at - (S.th > 270 ? S.th - 360 : S.th)) > .5 ? ', atan은 −90°에서 90°까지만 돌려줍니다' : ''}</div>` : '')
          + (S.th > 0 && S.th < 90 ? `<div>경사 ${fmt(S.th, 0)}°로 수평 10m를 가면 높이 ${fmt(10 * tn, 2)}m</div>` : '');
      }
      if (S.mode === 'circle') return `<p class="fml">(<span class="cx">cos θ</span>, <span class="cy">sin θ</span>)</p><div class="big">(${fmt(c)}, ${fmt(s)})</div><div>${fmt(S.th, 1)}° × π ÷ 180 = ${fmt(t, 4)} rad</div><div>cos² + sin² = ${fmt(c * c)} + ${fmt(s * s)} = ${fmt(c * c + s * s, 6)}</div><div>atan2(${fmt(s)}, ${fmt(c)}) = ${fmt(Math.atan2(s, c) / D2R, 1)}°</div>`;
      const T = TAU / S.w, y = S.A * Math.sin(S.w * S.t + S.ph * D2R);
      return `<p class="fml">y = ${fmt(S.A, 2)} sin(${fmt(S.w, 3)}t + ${fmt(S.ph * D2R, 3)})</p><div>t = ${fmt(S.t, 2)}초</div><div class="big ca">y = ${fmt(y)}</div><div>주기 2π ÷ ${fmt(S.w, 3)} = <b>${fmt(T, 3)}초</b></div>${S.ph ? `<div>위상 ${fmt(S.ph, 0)}°라서 ${fmt(Math.abs(S.ph) / 360 * T, 3)}초만큼 ${S.ph > 0 ? '앞섭니다' : '늦습니다'}</div>` : ''}`;
    };
  },
  quiz: [
    () => ({ q: '반지름 1인 원 위에서 각도 θ만큼 돈 점의 좌표는?', o: ['(cos θ, sin θ)', '(sin θ, cos θ)', '(tan θ, 1)', '(θ, sin θ)'], a: 0, why: '점에서 가로축으로 수직선을 내린 직각삼각형의 밑변이 cos θ, 높이가 sin θ입니다.' }),
    () => ({ q: 'sin²θ + cos²θ의 값은?', o: ['1', '0', 'θ', '2'], a: 0, why: '빗변이 1인 직각삼각형에 피타고라스 정리를 쓰면 나옵니다.' }),
    () => ({ q: 'FMath::Sin(90.f)의 결과가 1이 아닌 이유는?', o: ['라디안을 받는 함수에 도(°) 값을 넣어서', 'float의 정밀도가 부족해서', 'Sin이 cos을 돌려줘서', '언리얼이 왼손 좌표계를 써서'], a: 0, why: '90라디안은 약 5157°입니다. 90°는 π/2, 약 1.5708라디안입니다.' }),
    () => ({ q: '포탑에서 목표까지의 차이가 (dx, dy)일 때 조준 각도를 구하는 식은?', o: ['atan2(dy, dx)', 'atan(dy / dx)', 'asin(dy)', 'cos(dx)'], a: 0, why: 'atan2는 네 사분면을 모두 구분하고 dx = 0도 처리합니다.' }),
    () => { const th = pick([30, 45, 60, 120, 135, 150, 210, 240, 300, 330]), r = pick([1, 2, 5, 10]); return { q: `반지름 ${r}인 원 위에서 각도 ${th}°인 점의 x좌표는? (소수 둘째 자리까지)`, n: r * Math.cos(th * D2R), tol: .01, why: `x = r·cos θ = ${r} × cos ${th}° = ${fmt(r * Math.cos(th * D2R), 3)}` }; },
    () => ({ q: 'tan θ의 값이 없는 각도는?', o: ['90°', '45°', '0°', '180°'], a: 0, why: '90°에서 cos θ가 0이라 sin ÷ cos을 계산할 수 없습니다.' }),
    () => { const th = pick([10, 20, 30, 40, 45, 60]), d = pick([5, 10, 20]); return { q: `경사각 ${th}°인 오르막을 수평으로 ${d}m 가면 높이는 몇 m일까요? (소수 둘째 자리까지)`, n: d * Math.tan(th * D2R), tol: .01, why: `높이 = 수평 거리 × tan θ = ${d} × tan ${th}° = ${d} × ${fmt(Math.tan(th * D2R), 4)} = ${fmt(d * Math.tan(th * D2R), 3)}` }; },
    () => { const T = pick([.5, 1, 2, 3, 4]); return { q: `y = sin(ω·t)가 ${T}초마다 한 번 왕복할 때 ω는? (소수 둘째 자리까지)`, n: TAU / T, tol: .01, why: `주기 T = 2π/ω 이므로 ω = 2π/T = 6.2832 ÷ ${T} = ${fmt(TAU / T, 3)}` }; },
  ],
};
