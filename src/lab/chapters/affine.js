// 글과 그림을 함께 담은 장 하나. 구조 설명은 index.js 에 있다.
import { $, fmt, PN, hyp, clamp, pal, alpha, rnd, Cv, View, seg, rng, segHTML, rngHTML, lp, TAU } from '../engine.js';

const near = (a, b, e = 1e-6) => Math.abs(a - b) < e;
const cr = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
/** 점 P의 무게중심 좌표. 삼각형이 한 줄로 눌려 있으면 null */
const bary = S => { const A = [S.ax, S.ay], B = [S.bx, S.by], C = [S.cx, S.cy], P = [S.px, S.py], k = cr(A, B, C); return near(k, 0, 1e-9) ? null : [cr(P, B, C) / k, cr(P, C, A) / k, cr(P, A, B) / k]; };
const w3 = rows => `<table class="wt"><tbody>${rows.map(([n, p, w, note]) => `<tr><th>${n}</th><td>(${fmt(p[0], 2)}, ${fmt(p[1], 2)}, <b class="cb">${fmt(w, 2)}</b>)</td><td>${note}</td></tr>`).join('')}</tbody></table>`;

export default {
  id: 'affine',
  short: '아핀 공간',
  title: '아핀 공간',
  lead: `아핀 공간은 점과 벡터를 구분하고 원점을 따로 정하지 않는 공간입니다. 점은 위치이고 벡터는 이동량이라서 점에서 점을 빼면 벡터가 되고 점에 벡터를 더하면 다른 점이 되는데, 점끼리 더한 결과는 원점을 어디에 두었는지에 따라 달라져서 위치로서 의미가 없습니다. 게임의 월드가 바로 이런 공간입니다.`,
  tip: S => S.mode === 'bary' ? '세 꼭짓점과 P를 끌어서 옮길 수 있습니다' : '두 점과 원점 O를 끌어서 옮길 수 있습니다',
  viz: `<canvas id="cv-af"></canvas>`,
  bar: segHTML('af-mode', [['pv', '점과 벡터'], ['sum', '점의 합'], ['bary', '삼각형']]),
  controls: `<div id="af-c1">${rngHTML('af-ox', '원점의 x', -5, 5, .5)}${rngHTML('af-oy', '원점의 y', -3.5, 3.5, .5)}</div>
    <div id="af-c2">${rngHTML('af-wa', 'A의 비중', -1, 2, .05, 'a')}${rngHTML('af-wb', 'B의 비중', -1, 2, .05, 'b')}</div>
    <div id="af-c3">${rngHTML('af-px', 'P의 x', -5.5, 5.5, .1, 'r')}${rngHTML('af-py', 'P의 y', -3.9, 3.9, .1, 'r')}</div>`,
  story: [
    { h: '점과 벡터', t: `<b class="ca">A</b>와 <b class="cb">B</b>는 위치이고 화살표 v는 A에서 B로 가는 이동량입니다. B − A로 벡터를 구하고, 다시 A에 그 벡터를 더하면 B에 도착합니다.`, to: { mode: 'pv', ax: -3, ay: -1, bx: 2, by: 2, ox: 0, oy: 0 } },
    { h: '원점 옮기기', t: `원점을 옮기면 A와 B의 좌표는 바뀌지만 두 점 사이의 벡터는 그대로입니다. 벡터는 어디에서 시작하는지와 상관없이 방향과 크기만 나타내기 때문입니다.`, to: { ox: 0, oy: 0 }, then: { ox: -4, oy: -2.5 } },
    { h: '점과 벡터의 표시', t: `좌표 끝에 숫자 w를 하나 더 붙여 점은 1, 벡터는 0으로 적습니다. 점에서 점을 빼면 1 − 1이라 0이 되어 벡터가 나오고, 점에 벡터를 더하면 1 + 0이라 1이 되어 점이 나옵니다.`, to: { ox: 0, oy: 0 } },
    { h: '점끼리 더하기', t: `A와 B의 좌표를 그대로 더하면 <b class="bad">붉은 점</b>이 나오는데, 원점을 옮기면 이 점도 따라 움직입니다. w도 1 + 1이라 2가 되어 점도 벡터도 아닌 값입니다.`, to: { mode: 'sum', ax: -2, ay: 1, bx: 1.5, by: 1.5, wa: 1, wb: 1, ox: 0, oy: 0 }, then: { ox: 1, oy: 3 } },
    { h: '아핀 결합', t: `비중을 0.5씩 두면 비중의 합이 1이라 w도 1이 되고, 두 점의 가운데가 나옵니다. 비중의 합이 1인 결합을 아핀 결합이라 하고, 원점을 옮겨도 결과의 위치가 그대로입니다.`, to: { wa: .5, wb: .5, ox: 0, oy: 0 }, then: { ox: 1, oy: 3 } },
    { h: '무게중심 좌표', t: `삼각형의 세 꼭짓점에 비중을 주고 합을 1로 맞추면 평면의 모든 점을 나타낼 수 있습니다. 이 세 비중이 무게중심 좌표이고, 맞은편 작은 삼각형의 넓이를 전체 넓이로 나눈 값과 같습니다.`, to: { mode: 'bary', ax: -4, ay: -2.5, bx: 4, by: -2, cx: 0, cy: 3, px: 0, py: -.5 } },
    { h: '삼각형의 안쪽', t: `세 비중이 모두 0 이상이면 P가 삼각형 안에 있고, 하나라도 음수면 밖에 있습니다. 광선이 메시의 삼각형에 맞았는지 확인하거나 맞은 자리의 UV를 구할 때 이 계산을 씁니다.`, to: { px: 0, py: -.5 }, then: { px: 3.4, py: 1.8 } },
  ],
  why: [
    ['벡터 공간과 다른 점', `벡터 공간에는 특별한 벡터인 영벡터가 있고 모든 화살표가 거기에서 시작합니다. 아핀 공간에는 특별한 점이 없어서 원점은 좌표를 적으려고 사람이 정한 기준일 뿐입니다.`],
    ['비중의 합이 1이어야 하는 이유', `원점을 t만큼 옮기면 A와 B의 좌표에서 똑같이 t가 빠집니다. 합이 1이면 결과에서도 정확히 t가 빠지므로 같은 위치를 가리키고, 합이 2면 2t가 빠져 위치가 달라집니다.`],
    ['아핀 변환', `§xform의 3×3 행렬처럼 회전, 크기, 기울이기에 이동까지 함께 하는 변환입니다. 아핀 결합의 비중이 그대로 유지되어서 직선은 직선으로, 가운데 점은 가운데 점으로 옮겨 갑니다. 벡터는 w가 0이라 이동이 적용되지 않습니다.`],
    ['보간도 아핀 결합', `Lerp(A, B, t)는 A에 1 − t, B에 t를 곱해서 더하므로 비중의 합이 항상 1입니다. 그래서 위치끼리 보간한 결과도 위치입니다.`],
  ],
  uses: [
    ['위치와 방향을 변환하는 함수가 나뉜 이유', 'TransformPosition(P), TransformVector(V)'],
    ['맞은 자리의 UV', 'UV = a * UV0 + b * UV1 + c * UV2'],
    ['래스터라이저', '삼각형 안의 픽셀마다 무게중심 좌표로 색과 깊이를 보간'],
    ['스키닝', '뼈마다 구한 위치에 합이 1인 가중치를 곱해서 더함'],
  ],
  mistakes: [
    '방향 벡터를 TransformPosition으로 변환하면 액터의 위치가 더해져 엉뚱한 방향이 나옵니다.',
    '스키닝 가중치의 합이 1이 아니면 메시가 원점 쪽으로 끌려가거나 부풀어 오릅니다.',
    '여러 위치의 평균을 낼 때 개수로 나누지 않으면 월드 원점에서 먼 곳일수록 결과가 크게 벗어납니다.',
  ],
  missions: [
    { t: '점과 벡터에서 원점을 A에 놓아 A의 좌표를 (0, 0)으로 만들기', c: S => S.mode === 'pv' && near(S.ox, S.ax, .01) && near(S.oy, S.ay, .01) },
    { t: '비중의 합을 1로 유지하면서 A와 B를 잇는 선분 바깥의 점 만들기', c: S => S.mode === 'sum' && near(S.wa + S.wb, 1, .001) && (S.wa < -.01 || S.wb < -.01) },
    { t: '세 비중이 모두 0.33에 가까운 점 찾기', c: S => { const q = S.mode === 'bary' && bary(S); return !!q && q.every(x => Math.abs(x - 1 / 3) < .03); } },
    { t: 'P를 삼각형 바깥에 놓아 비중 하나를 음수로 만들기', c: S => { const q = S.mode === 'bary' && bary(S); return !!q && q.some(x => x < -.01); } },
  ],
  state: { mode: 'pv', ax: -3, ay: -1, bx: 2, by: 2, cx: 0, cy: 3, ox: 0, oy: 0, wa: 1, wb: 1, px: 0, py: -.5 },
  // 재생 막대가 움직일 값. v 는 재생을 시작할 때의 값이고 u 는 0에서 1까지의 진행률이다
  play: S => S.mode === 'bary' ? { ms: 2400, at: (u, v) => ({ px: lp(S.ax, v.px, u), py: lp(S.ay, v.py, u) }) }
    : { ms: 4000, at: (u, v) => ({ ox: v.ox + 1.6 * Math.sin(TAU * u), oy: v.oy + 1.2 * (1 - Math.cos(TAU * u)) * (v.oy > 1 ? -1 : 1) }) }, // 원점이 한 바퀴 돌아 제자리로 온다
  init(ch) {
    const S = ch.S, cv = ch.cv = new Cv($('#cv-af'), () => draw()), v = new View(cv, (w, h) => [0, 0, w, h], [-6, 6, -4.2, 4.2]);
    const h = (kx, ky, on = () => true, snap = .5) => ({ v, snap, get: () => on() ? [S[kx], S[ky]] : null, set: (x, y) => { S[kx] = clamp(x, -5.5, 5.5); S[ky] = clamp(y, -3.9, 3.9); ch.up(); } });
    const tri = () => S.mode === 'bary';
    cv.handles = [h('px', 'py', tri, .1), h('ax', 'ay'), h('bx', 'by'), h('cx', 'cy', tri), h('ox', 'oy', () => !tri())];
    const mixP = () => [S.ox + S.wa * (S.ax - S.ox) + S.wb * (S.bx - S.ox), S.oy + S.wa * (S.ay - S.oy) + S.wb * (S.by - S.oy)];
    const rel = p => [p[0] - S.ox, p[1] - S.oy], name = (p, t) => { const q = rel(p); return `${t} (${fmt(q[0], 2)}, ${fmt(q[1], 2)})`; };
    function draw() {
      const A = [S.ax, S.ay], B = [S.bx, S.by], C = [S.cx, S.cy], O = [S.ox, S.oy], P = [S.px, S.py];
      v.fit();
      if (tri()) {
        v.grid({ labels: false }); const q = bary(S), F = [[P, B, C, pal.a], [P, C, A, pal.b], [P, A, B, pal.r]];
        if (q) F.forEach(([x, y, z, col], i) => { v.poly([x, y, z], alpha(q[i] >= 0 ? col : pal.bad, .24), alpha(q[i] >= 0 ? col : pal.bad, .5), 1); });
        v.poly([A, B, C], null, pal.ink, 3);
        [[A, 'A', pal.a, 0], [B, 'B', pal.b, 1], [C, 'C', pal.r, 2]].forEach(([p, n, col, i]) => { v.dot(p, col, 9); v.text(p, q ? `${n} ${fmt(q[i], 2)}` : n, col, p === B ? 12 : -10, p === C ? -14 : 28); });
        v.dot(P, pal.ink, 9); v.text(P, 'P', pal.ink, 12, -10); return;
      }
      // 원점을 옮기면 축과 격자도 따라 움직인다
      v.b = [-6 - S.ox, 6 - S.ox, -4.2 - S.oy, 4.2 - S.oy]; v.fit(); v.grid(); v.b = [-6, 6, -4.2, 4.2]; v.fit();
      v.clip(() => {
        if (S.mode === 'pv') { v.arrow(A, B, pal.r, 4); v.text([(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], `v (${fmt(B[0] - A[0], 2)}, ${fmt(B[1] - A[1], 2)})`, pal.r, 12, 18, 13); }
        else {
          const M = mixP(), ok = near(S.wa + S.wb, 1, 1e-4), d = [B[0] - A[0], B[1] - A[1]], col = ok ? pal.ok : pal.bad;
          v.line([A[0] - d[0] * 9, A[1] - d[1] * 9], [B[0] + d[0] * 9, B[1] + d[1] * 9], alpha(pal.ink, .25), 1.5, [5, 5]); v.line(A, B, alpha(pal.ink, .6), 2);
          v.line(O, A, alpha(pal.a, .6), 2); v.line(O, B, alpha(pal.b, .6), 2); v.line(O, M, alpha(col, .7), 2, [6, 4]);
          v.dot(M, col, 11); v.text(M, name(M, 'P'), col, 6, 30);
        }
        v.dot(A, pal.a, 8); v.text(A, name(A, 'A'), pal.a, ...(S.mode === 'sum' ? [-10, -14, 13, 'right'] : [-20, 28, 13])); v.dot(B, pal.b, 8); v.text(B, name(B, 'B'), pal.b, 12, -10, 13);
        v.dot(O, pal.ink, 7); v.text(O, 'O', pal.ink, -20, 20);
      });
    }
    const two = (k, id) => rng('af-' + id, () => +S[k].toFixed(2), x => { S[k] = x; ch.up(); });
    ch.ui = [seg('af-mode', () => S.mode, x => { S.mode = x; ch.up(); }), two('ox', 'ox'), two('oy', 'oy'), two('wa', 'wa'), two('wb', 'wb'), two('px', 'px'), two('py', 'py')];
    ch.calc = () => {
      $('#af-c1').hidden = tri(); $('#af-c2').hidden = S.mode !== 'sum'; $('#af-c3').hidden = !tri();
      const A = rel([S.ax, S.ay]), B = rel([S.bx, S.by]);
      if (S.mode === 'pv') return `<p class="fml">B − A = v, A + v = B</p>${w3([['A', A, 1, '점'], ['B', B, 1, '점'], ['v', [B[0] - A[0], B[1] - A[1]], 0, '벡터']])}<div>두 점 사이의 거리 <b>${fmt(hyp(B[0] - A[0], B[1] - A[1]), 3)}</b></div>`;
      if (S.mode === 'sum') {
        const w = S.wa + S.wb, M = rel(mixP()), ok = near(w, 1, 1e-4);
        return `<p class="fml">P = ${fmt(S.wa, 2)}A + ${PN(S.wb, 2)}B</p>${w3([['A', A, 1, '점'], ['B', B, 1, '점'], ['P', M, w, ok ? '점' : near(w, 0, 1e-4) ? '벡터' : '의미 없음']])}<div>비중의 합 <b class="${ok ? 'ok' : 'bad'}">${fmt(w, 2)}</b></div><div>${ok ? '원점을 옮겨도 P의 위치가 그대로' : near(w, 0, 1e-4) ? '합이 0이면 점이 아니라 벡터' : '원점을 옮기면 P의 위치가 달라짐'}</div>`;
      }
      const q = bary(S); if (!q) return '<div><b class="bad">세 꼭짓점이 한 직선 위에 있어 구할 수 없음</b></div>';
      const inside = q.every(x => x >= -1e-9);
      return `<p class="fml">P = αA + βB + γC</p><div>α = <b class="ca">${fmt(q[0], 3)}</b>, β = <b class="cb">${fmt(q[1], 3)}</b>, γ = <b class="cr">${fmt(q[2], 3)}</b></div><div>세 비중의 합 ${fmt(q[0] + q[1] + q[2], 2)}</div><div class="big ${inside ? 'ok' : 'bad'}">${inside ? '삼각형 안' : '삼각형 밖'}</div><div>α는 삼각형 PBC의 넓이 ÷ 삼각형 ABC의 넓이</div>`;
    };
  },
  quiz: [
    () => ({ q: '점에서 점을 뺀 결과는?', o: ['벡터', '점', '숫자 하나', '의미 없는 값'], a: 0, why: 'w가 1 − 1 = 0이 되어 벡터입니다. 한 점에서 다른 점으로 가는 이동량입니다.' }),
    () => ({ q: '원점을 옮겨도 결과의 위치가 바뀌지 않는 계산은?', o: ['0.3A + 0.7B', 'A + B', '2A', '0.5A + 0.7B'], a: 0, why: '비중의 합이 1인 결합만 원점과 상관없이 같은 위치를 가리킵니다.' }),
    () => ({ q: '동차 좌표에서 w가 0인 값은?', o: ['방향이나 이동량을 나타내는 벡터', '위치를 나타내는 점', '크기가 0인 벡터만', '행렬식'], a: 0, why: '4×4 행렬의 이동량에 w가 곱해지므로 0이면 이동이 적용되지 않습니다.' }),
    () => ({ q: '무게중심 좌표가 (0.5, 0.7, −0.2)인 점은?', o: ['삼각형 밖에 있다', '삼각형 안에 있다', '꼭짓점 위에 있다', '변 위에 있다'], a: 0, why: '합은 1이지만 음수인 비중이 있어서 밖에 있습니다.' }),
    () => { const a = rnd(1, 8) / 10, b = rnd(1, 9 - a * 10) / 10; return { q: `무게중심 좌표의 α가 ${a}, β가 ${b}일 때 γ는?`, n: +(1 - a - b).toFixed(2), tol: .001, why: `세 비중의 합이 1이므로 1 − ${a} − ${b} = ${fmt(1 - a - b, 2)}` }; },
    () => { const a = rnd(-6, 6), b = rnd(-6, 6), t = rnd(1, 9) / 10; return { q: `A의 x가 ${a}, B의 x가 ${b}일 때 ${fmt(1 - t, 1)}A + ${t}B의 x는?`, n: +(a * (1 - t) + b * t).toFixed(3), tol: .01, why: `${fmt(1 - t, 1)} × ${PN(a, 0)} + ${t} × ${PN(b, 0)} = ${fmt(a * (1 - t) + b * t, 2)}` }; },
  ],
};
