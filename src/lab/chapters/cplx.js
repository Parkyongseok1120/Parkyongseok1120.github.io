// 글과 그림을 함께 담은 장 하나. 구조 설명은 index.js 에 있다.
import { $, D2R, TAU, fmt, PN, hyp, clamp, pal, alpha, rnd, pick, Cv, View, seg, rng, segHTML, rngHTML, lp } from '../engine.js';

const cs = (a, b, n = 2) => { const p = fmt(a, n), q = fmt(Math.abs(b), n); return q === '0' ? p : `${p === '0' ? '' : p + ' '}${b < 0 ? '−' : p === '0' ? '' : '+'}${p === '0' ? '' : ' '}${q === '1' ? '' : q}i`; };
/** e^(iθ) 급수를 n 항까지 더한 자리들 */
const series = (t, n) => { let re = 1, im = 0, a = 1, b = 0; const P = [[1, 0]]; for (let k = 1; k < n; k++) { [a, b] = [-b * t / k, a * t / k]; re += a; im += b; P.push([re, im]); } return P; };

export default {
  id: 'cplx',
  short: '오일러 공식',
  title: '오일러 공식',
  lead: `복소수 a + bi를 평면의 점 (a, b)로 보면 i를 곱하는 계산이 90° 회전이 되고, 크기가 1인 복소수를 곱하면 원하는 각도만큼 돕니다. 오일러 공식 e<sup>iθ</sup> = cos θ + i sin θ는 이 회전을 지수 하나로 적은 식이라서, 각도를 더하는 계산이 지수를 더하는 계산으로 바뀝니다.`,
  tip: S => S.mode === 'mul' ? 'z의 끝을 끌어서 옮길 수 있습니다' : '원 위의 점을 끌면 각도가 바뀝니다',
  viz: `<canvas id="cv-cx"></canvas>`,
  bar: segHTML('cx-mode', [['mul', '복소수의 곱'], ['exp', '오일러 공식']]),
  controls: `<div id="cx-c1">${rngHTML('cx-zx', 'z의 실수부', -4, 4, .5, 'a')}${rngHTML('cx-zy', 'z의 허수부', -3, 3, .5, 'a')}${rngHTML('cx-r', 'w의 크기', .2, 2, .05, 'b')}</div>
    ${rngHTML('cx-th', '각도 θ', 0, 360, 1, 'b')}
    <div id="cx-c2">${rngHTML('cx-n', '더한 항의 수', 1, 20, 1, 'r')}<label class="check"><input type="checkbox" id="cx-path">급수가 도착하는 과정 보기</label></div>`,
  story: [
    { h: 'i를 곱하기', t: `3 + i는 가로축에서 3, 세로축에서 1만큼 간 점입니다. 여기에 i를 곱하면 3i + i²이고 i²이 −1이라서 −1 + 3i가 되는데, 원점을 중심으로 90° 돌린 자리와 같습니다.`, to: { mode: 'mul', zx: 3, zy: 1, r: 1, th: 0 }, then: { th: 90 } },
    { h: 'i의 제곱', t: `i를 두 번 곱하면 180° 돌아서 부호가 모두 반대인 −3 − i가 됩니다. i²이 −1이라는 약속은 90° 회전을 두 번 하면 반대 방향을 본다는 뜻입니다.`, to: { th: 90 }, then: { th: 180 } },
    { h: '복소수의 곱', t: `크기가 1.3이고 각도가 40°인 <b class="cb">w</b>를 곱하면 <b class="ca">z</b>의 크기가 1.3배가 되고 40° 더 돌아갑니다. 복소수끼리 곱하면 크기는 곱해지고 각도는 더해집니다.`, to: { zx: 2, zy: 1, r: 1, th: 0 }, then: { r: 1.3, th: 40 } },
    { h: '오일러 공식', t: `크기가 1인 복소수는 원 위의 점이라 §trig의 cos θ와 sin θ로 적을 수 있습니다. 이 점이 e<sup>iθ</sup>이고, θ를 늘리면 원을 따라 돕니다.`, to: { mode: 'exp', th: 20, n: 20, path: false, hh: 1.45 }, then: { th: 130 } },
    { h: '급수로 확인하기', t: `eˣ은 1 + x + x²/2 + x³/6처럼 끝없이 더하는 식으로 계산합니다. x에 iθ를 넣으면 항마다 i가 하나씩 더 곱해져 화살표가 90°씩 꺾이고, 항을 더할수록 원 위의 점으로 모입니다.`, to: { th: 130, path: true, hh: 3.6, n: 1 }, then: { n: 12 } },
    { h: '반 바퀴', t: `θ가 π, 즉 180°이면 점이 −1에 도착해서 e<sup>iπ</sup> = −1입니다. 양쪽에 1을 더한 e<sup>iπ</sup> + 1 = 0이 오일러 항등식입니다.`, to: { th: 130, path: false, hh: 1.45, n: 20 }, then: { th: 180 } },
  ],
  why: [
    ['각도가 더해지는 이유', `지수의 규칙에 따라 e<sup>iα</sup>와 e<sup>iβ</sup>를 곱하면 e<sup>i(α + β)</sup>입니다. 양쪽을 cos과 sin으로 풀어서 비교하면 cos(α + β) = cos α cos β − sin α sin β 같은 덧셈 공식이 그대로 나옵니다.`],
    ['회전 행렬과 같은 계산', `(x + yi)(cos θ + i sin θ)를 풀면 실수부가 x cos θ − y sin θ, 허수부가 x sin θ + y cos θ입니다. §xform의 회전 행렬을 곱한 결과와 같은데 숫자 두 개만 저장하면 됩니다.`],
    ['원을 도는 이유', `e<sup>iθ</sup>을 θ로 미분하면 자기 자신에 i를 곱한 값입니다. 움직이는 방향이 항상 현재 위치에서 90° 돌아간 방향이라서 원점까지의 거리가 변하지 않고 원을 따라갑니다.`],
    ['사원수로 이어지는 부분', `2D 회전에는 허수 단위 i 하나면 충분하지만 3D에서는 축이 세 개라 i, j, k가 필요합니다. 그래서 §quat의 사원수는 숫자 네 개로 이루어집니다.`],
  ],
  uses: [
    ['2D 방향을 돌리기', '(x*c - y*s, x*s + y*c)'],
    ['여러 회전을 이어 붙이기', 'sin과 cos을 다시 구하지 않고 복소수를 곱함'],
    ['오디오 분석', '푸리에 변환이 소리를 e^(iωt)의 합으로 나눔'],
    ['바다 표면', '주파수마다 만든 파도를 역푸리에 변환으로 더함'],
  ],
  mistakes: [
    '회전만 하려면 곱하는 복소수의 크기가 1이어야 합니다. 1이 아니면 곱할 때마다 길이가 바뀝니다.',
    'float으로 회전을 계속 곱하면 크기가 1에서 조금씩 벗어나므로 가끔 정규화해야 합니다.',
    '오일러 공식의 θ는 라디안입니다. 급수에 도 단위 값을 넣으면 전혀 다른 값이 나옵니다.',
  ],
  missions: [
    { t: 'w의 각도만 바꿔 zw를 왼쪽 가로축 위에 놓기', c: S => { const a = Math.atan2(S.zy, S.zx) + S.th * D2R; return S.mode === 'mul' && hyp(S.zx, S.zy) > .1 && Math.cos(a) < -.9995 && S.th > 0; } },
    { t: 'zw의 크기를 z의 절반으로 줄이기', c: S => S.mode === 'mul' && Math.abs(S.r - .5) < .01 },
    { t: '오일러 공식에서 e의 거듭제곱을 i로 만들기', c: S => S.mode === 'exp' && Math.round(S.th) === 90 },
    { t: '급수를 켜고 각도 180°에서 오차가 0.01보다 작아지는 항의 수 찾기', c: S => S.mode === 'exp' && S.path && Math.round(S.th) === 180 && S.err < .01 },
  ],
  state: { mode: 'mul', zx: 3, zy: 1, r: 1, th: 90, n: 20, path: false, hh: 1.45, err: 1 },
  // 재생 막대가 움직일 값. v 는 재생을 시작할 때의 값이고 u 는 0에서 1까지의 진행률이다
  play: S => S.mode === 'mul' ? { ms: 2400, at: (u, v) => ({ r: lp(1, v.r, u), th: v.th * u }) } : { ms: 3200, at: (u, v) => ({ th: (v.th || 360) * u }) },
  init(ch) {
    const S = ch.S, cv = ch.cv = new Cv($('#cv-cx'), () => draw());
    const mv = new View(cv, (w, h) => [0, 0, w, h], [-5.5, 5.5, -3.8, 3.8]), ev = new View(cv, (w, h) => [0, 0, w, h], [-1, 1, -1.45, 1.45]);
    cv.handles = [
      { v: mv, snap: .5, get: () => S.mode === 'mul' ? [S.zx, S.zy] : null, set: (x, y) => { S.zx = clamp(x, -4, 4); S.zy = clamp(y, -3, 3); ch.up(); } },
      { v: ev, get: () => S.mode === 'exp' ? [Math.cos(S.th * D2R), Math.sin(S.th * D2R)] : null, set: (x, y) => { S.th = Math.round((Math.atan2(y, x) / D2R + 360) % 360); ch.up(); } },
    ];
    const zw = () => { const c = S.r * Math.cos(S.th * D2R), s = S.r * Math.sin(S.th * D2R); return [S.zx * c - S.zy * s, S.zx * s + S.zy * c]; };
    const circ = r => Array.from({ length: 97 }, (_, i) => [r * Math.cos(i / 96 * TAU), r * Math.sin(i / 96 * TAU)]);
    function draw() {
      const t = S.th * D2R;
      if (S.mode === 'mul') {
        mv.fit(); mv.grid({ xl: '실수축', yl: '허수축' });
        const z = [S.zx, S.zy], w = [S.r * Math.cos(t), S.r * Math.sin(t)], p = zw(), a0 = Math.atan2(z[1], z[0]), L = hyp(...z);
        mv.clip(() => {
          mv.poly(circ(1), null, pal.muted, 1.5, [4, 4]); mv.poly(circ(L), null, alpha(pal.a, .35), 1.5, [4, 4]);
          if (L > .1 && S.th) { const c = mv.c, r = L * mv.sx; c.strokeStyle = pal.b; c.lineWidth = 3; c.beginPath(); c.arc(mv.X(0), mv.Y(0), r, -a0, -a0 - t, true); c.stroke(); const m = a0 + t / 2; mv.text([Math.cos(m) * (r / mv.sx + .12), Math.sin(m) * (r / mv.sx + .12)], `${fmt(S.th, 0)}°`, pal.b, Math.cos(m) < 0 ? -4 : 4, 4, 13, Math.cos(m) < 0 ? 'right' : 'left'); }
          mv.arrow([0, 0], w, pal.b, 3, 'w'); mv.arrow([0, 0], z, pal.a, 4, 'z'); mv.dot(z, pal.a, 7);
          mv.arrow([0, 0], p, pal.r, 4); mv.dot(p, pal.r, 7); mv.text(p, `zw = ${cs(...p)}`, pal.r, p[0] < 0 ? -10 : 12, p[1] < 0 ? 24 : -12, 14, p[0] < 0 ? 'right' : 'left');
        });
        return;
      }
      ev.b = [-S.hh, S.hh, -S.hh, S.hh]; ev.fit(); ev.grid({ xl: '실수축', yl: '허수축' });
      const e = [Math.cos(t), Math.sin(t)], P = series(t, Math.round(S.n));
      ev.clip(() => {
        ev.poly(circ(1), null, pal.muted, 2);
        const c = ev.c; c.strokeStyle = pal.b; c.lineWidth = 5; c.beginPath(); c.arc(ev.X(0), ev.Y(0), ev.sx, 0, -t, true); c.stroke();
        ev.line([0, 0], [e[0], 0], pal.xc, 4); ev.line([e[0], 0], e, pal.yc, 4); ev.line([0, 0], e, pal.ink, 2.5);
        if (S.path) { P.forEach((p, i) => { const q = i ? P[i - 1] : [0, 0]; hyp(p[0] - q[0], p[1] - q[1]) * ev.sx > 7 ? ev.arrow(q, p, pal.r, 3) : ev.line(q, p, pal.r, 3); }); ev.dot(P.at(-1), pal.r, 7); }
        else { ev.text([e[0] / 2, 0], `cos ${fmt(e[0], 2)}`, pal.xc, 0, e[1] >= 0 ? 22 : -10, 13, 'center'); ev.text([e[0], e[1] / 2], `sin ${fmt(e[1], 2)}`, pal.yc, e[0] >= 0 ? 10 : -10, 4, 13, e[0] >= 0 ? 'left' : 'right'); }
        ev.dot(e, pal.b, 9);
      });
      ev.label(`θ ${fmt(S.th, 0)}° = ${fmt(t, 3)} rad`, pal.b);
    }
    ch.ui = [seg('cx-mode', () => S.mode, x => { S.mode = x; ch.up(); }), rng('cx-zx', () => S.zx, x => { S.zx = x; ch.up(); }), rng('cx-zy', () => S.zy, x => { S.zy = x; ch.up(); }), rng('cx-r', () => +S.r.toFixed(2), x => { S.r = x; ch.up(); }),
      rng('cx-th', () => Math.round(S.th), x => { S.th = x; ch.up(); }, x => x + '°'), rng('cx-n', () => Math.round(S.n), x => { S.n = x; ch.up(); })];
    $('#cx-path').addEventListener('change', e => { S.path = e.target.checked; S.hh = S.path ? 3.6 : 1.45; ch.up(); });
    ch.calc = () => {
      $('#cx-c1').hidden = S.mode !== 'mul'; $('#cx-c2').hidden = S.mode !== 'exp'; $('#cx-path').checked = S.path;
      const t = S.th * D2R, c = Math.cos(t), s = Math.sin(t);
      if (S.mode === 'mul') {
        const wx = S.r * c, wy = S.r * s, p = zw();
        return `<p class="fml">zw = (ac − bd) + (ad + bc)i</p><div>z = ${cs(S.zx, S.zy)}, w = ${cs(wx, wy, 3)}</div><div>실수부 ${fmt(S.zx, 2)} × ${PN(wx, 3)} − ${PN(S.zy, 2)} × ${PN(wy, 3)}</div><div>허수부 ${fmt(S.zx, 2)} × ${PN(wy, 3)} + ${PN(S.zy, 2)} × ${PN(wx, 3)}</div><div class="big cr">${cs(...p, 3)}</div>
          <div>크기 ${fmt(hyp(S.zx, S.zy), 3)} × ${fmt(S.r, 2)} = ${fmt(hyp(...p), 3)}</div><div>각도 ${fmt(Math.atan2(S.zy, S.zx) / D2R, 1)}° + ${fmt(S.th, 0)}°</div>`;
      }
      const n = Math.round(S.n), q = series(t, n).at(-1); S.err = hyp(q[0] - c, q[1] - s);
      return `<p class="fml">e<sup>iθ</sup> = cos θ + i sin θ</p><div>θ = ${fmt(t, 4)} rad</div><div class="big cb">${cs(c, s, 3)}</div>${S.path ? `<div>항 ${n}개를 더한 값 <b class="cr">${cs(q[0], q[1], 3)}</b></div><div>원 위의 점까지 거리 <b class="${S.err < .01 ? 'ok' : 'bad'}">${fmt(S.err, 4)}</b></div>` : `<div>크기 √(cos²θ + sin²θ) = 1</div>`}`;
    };
  },
  quiz: [
    () => ({ q: '복소수에 i를 곱하면 평면에서는?', o: ['반시계 방향으로 90° 돈다', '시계 방향으로 90° 돈다', '크기가 2배가 된다', '가로축을 기준으로 뒤집힌다'], a: 0, why: '(a + bi)i = −b + ai이고, 점 (a, b)를 90° 돌린 자리가 (−b, a)입니다.' }),
    () => ({ q: 'e의 iπ 제곱은?', o: ['−1', '1', 'i', '0'], a: 0, why: 'cos π + i sin π = −1 + 0i입니다.' }),
    () => ({ q: '크기가 2이고 각도가 30°인 복소수와 크기가 3이고 각도가 45°인 복소수를 곱하면?', o: ['크기 6, 각도 75°', '크기 5, 각도 75°', '크기 6, 각도 1350°', '크기 5, 각도 15°'], a: 0, why: '크기는 곱해지고 각도는 더해집니다.' }),
    () => ({ q: '복소수를 곱해 회전만 시키려면 곱하는 복소수는?', o: ['크기가 1이어야 한다', '실수부가 1이어야 한다', '허수부가 1이어야 한다', '각도가 0이어야 한다'], a: 0, why: '크기가 1이 아니면 회전하면서 길이도 바뀝니다.' }),
    () => { const [a, b, c, d] = [rnd(-3, 4), rnd(1, 4), rnd(1, 4), rnd(-3, 3)]; return { q: `(${cs(a, b)})(${cs(c, d)})의 실수부는?`, n: a * c - b * d, tol: .001, why: `ac − bd = ${a} × ${c} − ${b} × ${PN(d, 0)} = ${a * c - b * d}` }; },
    () => { const t = pick([30, 45, 60, 120, 135, 150]); return { q: `θ가 ${t}°일 때 e<sup>iθ</sup>의 실수부는? 소수 둘째 자리까지 적습니다.`, n: Math.cos(t * D2R), tol: .01, why: `cos ${t}° = ${fmt(Math.cos(t * D2R), 3)}` }; },
  ],
};
