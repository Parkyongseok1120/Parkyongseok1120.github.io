// 글과 그림을 함께 담은 장 하나. 구조 설명은 index.js 에 있다.
import { $, $$, D2R, TAU, fmt, PN, hyp, clamp, pal, alpha, rnd, Cv, View, Orbit, dot3, cross3, seg, rng, segHTML, rngHTML, lp, swing } from '../engine.js';

export default {
  id: 'vops',
  short: '벡터의 연산',
  title: '벡터의 연산',
  lead: `두 벡터를 더하고 빼고 곱하는 계산입니다. 내적으로는 두 벡터가 이루는 각을 구하고, 외적으로는 두 벡터에 수직인 방향과 넓이를 구합니다.`,
  tip: (S) => S.op === 'cross' ? '끌면 회전하고, 휠로 확대합니다' : S.op === 'scale' ? 'a의 끝을 끌거나 k를 바꿔 봅니다' : '화살표 끝을 끌어서 옮길 수 있습니다',
  viz: `<canvas id="cv-vo"></canvas><canvas id="cv-vo3" class="orbit" hidden></canvas>`,
  bar: segHTML('vo-op', [['add', '덧셈'], ['sub', '뺄셈'], ['scale', '스칼라 곱'], ['dot', '내적'], ['cross', '외적']]),
  controls: `${rngHTML('vo-ax', 'a의 x', -5, 5, .5, 'a')}${rngHTML('vo-ay', 'a의 y', -5, 5, .5, 'a')}<div class="zrow">${rngHTML('vo-az', 'a의 z', -5, 5, .5, 'a')}</div>
    <div class="brow">${rngHTML('vo-bx', 'b의 x', -5, 5, .5, 'b')}${rngHTML('vo-by', 'b의 y', -5, 5, .5, 'b')}</div><div class="zrow">${rngHTML('vo-bz', 'b의 z', -5, 5, .5, 'b')}</div>
    <div id="vo-kw">${rngHTML('vo-k', 'k', -3, 3, .1, 'r')}</div>
    <div id="vo-fw"><label class="check"><input type="checkbox" id="vo-fov">시야 판정 보기</label><div id="vo-fdw">${rngHTML('vo-fd', '시야각', 10, 350, 5)}</div></div>`,
  story: [
    { h: '덧셈', t: `<b class="ca">a</b>가 끝나는 곳에서 <b class="cb">b</b>를 이어 그리면 <b class="cr">a + b</b>가 되고, 계산할 때는 x끼리 y끼리 더하면 됩니다. <b class="cb">b</b>를 먼저 그리고 <b class="ca">a</b>를 이어도 같은 점에 닿기 때문에 두 경로가 평행사변형을 이룹니다.`, to: { op: 'add', ax: 3, ay: 1, bx: 1, by: 2.5 } },
    { h: '뺄셈', t: `<b class="cr">a − b</b>는 <b class="cb">b</b>의 끝점에서 <b class="ca">a</b>의 끝점으로 가는 벡터입니다. §vbasic에서 두 점 사이의 방향을 구할 때 도착점에서 출발점을 뺐던 계산과 같습니다.`, to: { op: 'sub' } },
    { h: '스칼라 곱', t: `벡터에 숫자 k를 곱하면 길이가 |k|배가 됩니다. k가 양수면 방향이 그대로이고, 음수로 넘어가면 정반대를 가리킵니다.`, to: { op: 'scale', k: 1.5 }, then: { k: -1.5 } },
    { h: '내적', t: `<b class="cb">b</b>의 끝점에서 <b class="ca">a</b>를 향해 수직으로 선을 내리면 <b class="cb">b</b>가 <b class="ca">a</b> 방향으로 얼마나 뻗어 있는지 <b class="cr">길이</b>가 나오는데, 여기에 <b class="ca">a</b>의 길이를 곱한 값이 내적입니다. 두 벡터가 직각이면 0이고, <b class="cb">b</b>가 더 뒤로 넘어가면 음수로 바뀝니다.`, to: { op: 'dot', fov: false, ax: 3, ay: 1, bx: 3, by: 3.5 }, then: { bx: -2.5, by: 2 } },
    { h: '시야 판정', t: `<b class="ca">a</b>를 캐릭터가 보는 방향, <b class="cb">b</b>를 적이 있는 방향으로 두면 내적을 두 길이로 나눈 값이 cos θ입니다. 이 값이 cos(시야각 ÷ 2) 이상이면 적이 시야 안에 있는 것이라서 각도를 따로 구하지 않아도 됩니다.`, to: { op: 'dot', fov: true, fd: 90, ax: 3, ay: 1, bx: 2, by: 2.5 } },
    { h: '외적', t: `<b class="cr">a × b</b>는 <b class="ca">a</b>와 <b class="cb">b</b>에 모두 수직인 벡터이고, 길이는 두 벡터가 만드는 평행사변형의 넓이와 같습니다. 폴리곤의 법선을 구할 때 쓰고, §rot의 토크와 §mesh의 메시 부피 계산에도 나옵니다.`, to: { op: 'cross', ax: 3, ay: 1, az: 0, bx: 1, by: 2.5, bz: 0 } },
  ],
  why: [
    ['성분끼리 더하는 이유', `(3, 1)만큼 간 다음 (1, 2.5)만큼 더 가면 처음 자리에서 (4, 3.5)만큼 떨어지게 되니까, 성분끼리 더한 결과와 화살표를 이어 그린 결과가 같습니다.`],
    ['내적의 두 식이 같은 이유', `b를 a 방향과 a에 직각인 방향으로 나누면 직각인 쪽은 곱해도 0이 되고 a 방향의 |b|cos θ만 남아서, a<sub>x</sub>b<sub>x</sub> + a<sub>y</sub>b<sub>y</sub>로 계산한 값이 |a||b|cos θ와 같아집니다.`],
    ['외적의 방향', `오른손의 검지를 a, 중지를 b로 뻗으면 엄지가 a × b를 가리킵니다. 순서를 바꾸면 부호가 반대가 됩니다. 언리얼은 왼손 좌표계를 쓰기 때문에 계산식은 같아도 화면에서는 왼손으로 맞춰야 방향이 맞습니다.`],
    ['평면에서 쓰는 외적', `z가 0인 두 벡터를 외적하면 z 성분 a<sub>x</sub>b<sub>y</sub> − a<sub>y</sub>b<sub>x</sub>만 남습니다. 이 값이 양수면 b가 a의 반시계 방향에 있고, 음수면 시계 방향에 있습니다.`],
  ],
  uses: [
    ['시야각', `dot(forward, normalize(enemy - me)) > cos(FOV / 2)`],
    ['등 뒤 공격', `적의 정면과 공격 방향을 내적한 값의 부호`],
    ['조명 밝기', `max(0, dot(N, L))`],
    ['벽을 따라 미끄러지기', `v - dot(v, n) * n`],
    ['폴리곤 법선', `normalize(cross(B - A, C - A))`],
  ],
  mistakes: [
    `정규화하지 않은 벡터로 내적을 구하면 길이까지 곱해진 값이 나와서 시야 판정이 틀립니다.`,
    `외적의 순서를 바꾸면 법선이 안쪽을 향해 조명이 반대로 들어가고, 백페이스 컬링 때문에 면이 보이지 않습니다.`,
    `평행한 두 벡터의 외적은 0 벡터라서 정규화하면 0으로 나누게 됩니다.`,
  ],
  missions: [
    { t: `두 벡터를 직각으로 놓아 내적을 0으로 만들기`, c: S => S.op === 'dot' && hyp(S.ax, S.ay) > 0 && hyp(S.bx, S.by) > 0 && Math.abs(S.ax * S.bx + S.ay * S.by) < 1e-9 },
    { t: `b를 a의 뒤쪽에 놓아 내적을 음수로 만들기`, c: S => S.op === 'dot' && S.ax * S.bx + S.ay * S.by < 0 },
    { t: `시야 판정을 켜고 적을 시야 안에 넣기`, c: S => S.op === 'dot' && S.fov && hyp(S.ax, S.ay) > 0 && hyp(S.bx, S.by) > 0 && (S.ax * S.bx + S.ay * S.by) / hyp(S.ax, S.ay) / hyp(S.bx, S.by) >= Math.cos(S.fd / 2 * D2R) },
    { t: `외적에서 b를 a의 시계 방향에 놓아 z를 음수로 만들기`, c: S => S.op === 'cross' && S.ax * S.by - S.ay * S.bx < 0 },
    { t: `k를 음수로 바꿔 반대 방향 만들기`, c: S => S.op === 'scale' && S.k < 0 },
  ],
  state: { op: 'add', ax: 3, ay: 1, az: 0, bx: 1, by: 2.5, bz: 0, k: 1.5, fov: false, fd: 90 },
  // 재생 막대가 움직일 값. v 는 재생을 시작할 때의 값이고 u 는 0에서 1까지의 진행률이다
  play: S => {
    const a = [S.ax, S.ay, S.az], is3 = S.op === 'cross', to = (v, u) => is3 ? swing(a, [v.bx, v.by, v.bz], u) : S.op === 'dot' ? swing(a.slice(0, 2), [v.bx, v.by], u) : [v.bx * u, v.by * u];
    if (S.op === 'scale') return { ms: 1800, at: (u, v) => ({ k: lp(Math.abs(v.k - 1) < .01 ? 0 : 1, v.k, u) }) };
    return { ms: 2400, at: (u, v) => { const [bx, by, bz] = to(v, u); return is3 ? { bx, by, bz } : { bx, by }; } };
  },
  init(ch) {
    const S = ch.S, cv = ch.cv = new Cv($('#cv-vo'), () => draw()), v = new View(cv, (w, h) => [0, 0, w, h], [-5.6, 6.4, -4.2, 5.4]);
    const o3 = ch.o3 = new Orbit($('#cv-vo3'), O => draw3(O), 16);
    cv.handles = [{ v, get: () => S.op !== 'cross' ? [S.ax, S.ay] : null, set: (x, y) => { S.ax = clamp(x, -5, 5); S.ay = clamp(y, -5, 5); ch.up(); } },
    { v, get: () => S.op !== 'cross' && S.op !== 'scale' ? [S.bx, S.by] : null, set: (x, y) => { S.bx = clamp(x, -5, 5); S.by = clamp(y, -5, 5); ch.up(); } }];
    const add = (p, q) => [p[0] + q[0], p[1] + q[1]];
    function draw() {
      v.fit(); v.grid(); const a = [S.ax, S.ay], b = [S.bx, S.by], O = [0, 0];
      if (S.op === 'add') { const s = add(a, b); v.poly([O, a, s, b], alpha(pal.r, .08)); v.arrow(a, s, alpha(pal.b, .55), 2.5); v.arrow(b, s, alpha(pal.a, .55), 2.5); v.arrow(O, a, pal.a, 4.5, 'a'); v.arrow(O, b, pal.b, 4.5, 'b'); v.arrow(O, s, pal.r, 4.5, `a + b = (${fmt(s[0])}, ${fmt(s[1])})`); }
      else if (S.op === 'sub') { const d = [a[0] - b[0], a[1] - b[1]]; v.arrow(b, a, alpha(pal.r, .6), 2.5); v.text([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], '', pal.r, 6, -6, 12); v.arrow(O, a, pal.a, 4.5, 'a'); v.arrow(O, b, pal.b, 4.5, 'b'); v.arrow(O, d, pal.r, 4.5, `a − b = (${fmt(d[0])}, ${fmt(d[1])})`); }
      else if (S.op === 'scale') { const s = [a[0] * S.k, a[1] * S.k]; v.arrow(O, s, pal.r, 7, `ka = (${fmt(s[0], 2)}, ${fmt(s[1], 2)})`); v.arrow(O, a, pal.a, 3, 'a'); }
      else if (S.op === 'dot') {
        const la = hyp(...a), lb = hyp(...b);
        if (S.fov && la > 1e-9) { const th = Math.atan2(a[1], a[0]), h = S.fd / 2 * D2R, R = 20 * v.sx, c = v.c; c.beginPath(); c.moveTo(v.X(0), v.Y(0)); c.arc(v.X(0), v.Y(0), R, -(th + h), -(th - h)); c.closePath(); const inside = lb > 1e-9 && (a[0] * b[0] + a[1] * b[1]) / la / lb >= Math.cos(h); c.fillStyle = alpha(inside ? pal.ok : pal.muted, .18); c.fill(); }
        if (la > 1e-9) {
          const t = (a[0] * b[0] + a[1] * b[1]) / (la * la), pr = [a[0] * t, a[1] * t];
          v.line([-a[0] / la * 20, -a[1] / la * 20], [a[0] / la * 20, a[1] / la * 20], alpha(pal.a, .25), 1);
          v.line(b, pr, pal.muted, 1.5, [4, 4]); v.line(O, pr, alpha(t >= 0 ? pal.r : pal.bad, .6), 11);
          v.text(pr, `길이 ${fmt(t * la, 2)}`, t >= 0 ? pal.r : pal.bad, 8, 20, 13);
          if (lb > 1e-9) { const ta = Math.atan2(a[1], a[0]); let e = Math.atan2(b[1], b[0]); while (e - ta > Math.PI) e -= TAU; while (e - ta < -Math.PI) e += TAU; v.arc(.9, ta, e, pal.ink, 'θ'); }
        }
        v.arrow(O, a, pal.a, 3.5, S.fov ? 'a 보는 방향' : 'a'); v.arrow(O, b, pal.b, 3.5, S.fov ? 'b 적' : 'b');
      }
      v.dot(a, pal.a, 6); if (S.op !== 'scale') v.dot(b, pal.b, 6);
    }
    function draw3(O) {
      const g = []; for (let i = -6; i <= 6; i++) { g.push([[i, -6, 0], [i, 6, 0]], [[-6, i, 0], [6, i, 0]]); } O.lines(g, pal.grid, 1);
      O.line([0, 0, 0], [-6, 0, 0], alpha(pal.xc, .4), 1.5, [4, 4]); O.line([0, 0, 0], [0, -6, 0], alpha(pal.yc, .4), 1.5, [4, 4]); O.line([0, 0, 0], [0, 0, -6], alpha(pal.zc, .4), 1.5, [4, 4]);
      O.axes(6);
      const a = [S.ax, S.ay, S.az], b = [S.bx, S.by, S.bz], s = [a[0] + b[0], a[1] + b[1], a[2] + b[2]], c = cross3(a, b), L = hyp(...c), show = L > 8 ? c.map(x => x / L * 8) : c;
      O.poly([[0, 0, 0], a, s, b], alpha(pal.r, .2)); O.line(a, s, alpha(pal.b, .5), 1.5, [5, 4]); O.line(b, s, alpha(pal.a, .5), 1.5, [5, 4]);
      O.line([0, 0, 0], a, pal.a, 3.5); O.tip(a, pal.a, 'a'); O.line([0, 0, 0], b, pal.b, 3.5); O.tip(b, pal.b, 'b');
      O.line([0, 0, 0], show, pal.r, 4.5); O.tip(show, pal.r, `a × b${L > 8 ? ', 짧게 줄여 그림' : ''}`);
    }
    ch.render = () => { const is3 = S.op === 'cross'; $('#cv-vo').hidden = is3; $('#cv-vo3').hidden = !is3; if (is3) { if (!o3.w) o3.resize(); else o3.render(); } else { if (!cv.w) cv.resize(); else cv.render(); } };
    $('#vo-fov').addEventListener('change', e => { S.fov = e.target.checked; ch.up(); });
    ch.ui = [seg('vo-op', () => S.op, o => { S.op = o; ch.up(); }), ...['ax', 'ay', 'az', 'bx', 'by', 'bz'].map(k => rng('vo-' + k, () => +S[k].toFixed(2), x => { S[k] = x; ch.up(); })),
    rng('vo-k', () => +S.k.toFixed(2), k => { S.k = k; ch.up(); }), rng('vo-fd', () => Math.round(S.fd), d => { S.fd = d; ch.up(); }, d => d + '°')];
    ch.calc = () => {
      const is3 = S.op === 'cross', R = t => `<div class="big cr">${t}</div>`;
      $$('#p-ctl .zrow').forEach(e => e.hidden = !is3); $('#p-ctl .brow').hidden = S.op === 'scale'; $('#vo-kw').hidden = S.op !== 'scale'; $('#vo-fw').hidden = S.op !== 'dot'; $('#vo-fov').checked = S.fov; $('#vo-fdw').hidden = !S.fov;
      const { ax, ay, az, bx, by, bz } = S, la = hyp(ax, ay), lb = hyp(bx, by), a1 = '<span class="ca">a</span>', b1 = '<span class="cb">b</span>';
      if (S.op === 'add') return `<p class="fml">${a1} + ${b1} = (a<sub>x</sub> + b<sub>x</sub>, a<sub>y</sub> + b<sub>y</sub>)</p><div>(${fmt(ax)} + ${PN(bx)}, ${fmt(ay)} + ${PN(by)})</div>${R(`(${fmt(ax + bx)}, ${fmt(ay + by)})`)}`;
      if (S.op === 'sub') return `<p class="fml">${a1} − ${b1} = (a<sub>x</sub> − b<sub>x</sub>, a<sub>y</sub> − b<sub>y</sub>)</p><div>(${fmt(ax)} − ${PN(bx)}, ${fmt(ay)} − ${PN(by)})</div>${R(`(${fmt(ax - bx)}, ${fmt(ay - by)})`)}<div>두 끝점 사이의 거리 <b>${fmt(hyp(ax - bx, ay - by))}</b></div>`;
      if (S.op === 'scale') return `<p class="fml">k${a1} = (k a<sub>x</sub>, k a<sub>y</sub>)</p><div>${fmt(S.k, 2)} × (${fmt(ax)}, ${fmt(ay)})</div>${R(`(${fmt(S.k * ax, 2)}, ${fmt(S.k * ay, 2)})`)}<div>길이 ${fmt(la)}에서 <b>${fmt(Math.abs(S.k) * la)}</b>로 바뀜</div>`;
      if (S.op === 'dot') {
        const d = ax * bx + ay * by, cos = la && lb ? d / la / lb : NaN, th = Math.acos(clamp(cos, -1, 1)) / D2R, lim = Math.cos(S.fd / 2 * D2R);
        return `<p class="fml">${a1} · ${b1} = a<sub>x</sub>b<sub>x</sub> + a<sub>y</sub>b<sub>y</sub></p><div>${fmt(ax)} × ${PN(bx)} + ${fmt(ay)} × ${PN(by)}</div>${R(fmt(d))}
          <div>|a||b|cos θ = ${fmt(la)} × ${fmt(lb)} × ${fmt(cos)} = ${fmt(la * lb * cos)}</div>
          <div>사잇각 θ = <b>${isFinite(th) ? fmt(th, 1) + '°' : '없음'}</b>${!isFinite(th) ? '' : Math.abs(d) < 1e-9 ? ', <b>직각</b>' : d > 0 ? ', <b class="ok">앞쪽</b>' : ', <b class="bad">뒤쪽</b>'}</div>
          ${S.fov && isFinite(cos) ? `<div>cos θ ${fmt(cos)} ${cos >= lim ? '≥' : '&lt;'} cos ${S.fd / 2}° ${fmt(lim)}, ${cos >= lim ? '<b class="ok">보임</b>' : '<b class="bad">안 보임</b>'}</div>` : ''}`;
      }
      const a = [ax, ay, az], b = [bx, by, bz], c = cross3(a, b), L = hyp(...c);
      return `<p class="fml">${a1} × ${b1}</p><div>x: ${fmt(ay)} × ${PN(bz)} − ${PN(az)} × ${PN(by)} = ${fmt(c[0])}</div><div>y: ${fmt(az)} × ${PN(bx)} − ${PN(ax)} × ${PN(bz)} = ${fmt(c[1])}</div><div>z: ${fmt(ax)} × ${PN(by)} − ${PN(ay)} × ${PN(bx)} = ${fmt(c[2])}</div>
        ${R(`(${c.map(x => fmt(x)).join(', ')})`)}<div>길이, 평행사변형의 넓이 <b>${fmt(L)}</b></div><div>a와의 내적 ${fmt(dot3(c, a))}, b와의 내적 ${fmt(dot3(c, b))}이라서 둘 다와 수직</div>`;
    };
  },
  quiz: [
    () => { const a = [rnd(-4, 5), rnd(-4, 5)], b = [rnd(-4, 5), rnd(-4, 5)], d = a[0] * b[0] + a[1] * b[1]; return { q: `a = (${a.join(', ')}), b = (${b.join(', ')})일 때 a와 b의 내적은?`, n: d, tol: .001, why: `${a[0]} × ${PN(b[0], 0)} + ${PN(a[1], 0)} × ${PN(b[1], 0)} = ${d}` }; },
    () => { const a = [rnd(-4, 5), rnd(-4, 5)], b = [rnd(-4, 5), rnd(-4, 5)], z = a[0] * b[1] - a[1] * b[0]; return { q: `a = (${a.join(', ')}, 0), b = (${b.join(', ')}, 0)일 때 a × b의 z 성분은?`, n: z, tol: .001, why: `a<sub>x</sub>b<sub>y</sub> − a<sub>y</sub>b<sub>x</sub> = ${a[0]} × ${PN(b[1], 0)} − ${PN(a[1], 0)} × ${PN(b[0], 0)} = ${z}` }; },
    () => ({ q: '두 벡터의 내적이 음수일 때 사잇각은?', o: ['90°보다 크다', '정확히 90°다', '90°보다 작다', '0°다'], a: 0, why: '내적은 |a||b|cos θ이고, cos θ가 음수이면 θ가 90°보다 큽니다.' }),
    () => ({ q: 'a × b가 가리키는 방향은?', o: ['a와 b에 모두 수직인 방향', 'a와 b의 가운데 방향', 'a와 같은 방향', 'a + b와 같은 방향'], a: 0, why: '외적의 결과를 a나 b와 내적하면 0이 나옵니다.' }),
    () => ({ q: '외적 a × b의 길이가 나타내는 값은?', o: ['두 벡터가 만드는 평행사변형의 넓이', '두 끝점 사이의 거리', '내적의 제곱', '두 길이의 합'], a: 0, why: '|a × b| = |a||b|sin θ이고, 이 값의 절반이 삼각형의 넓이입니다.' }),
    () => ({ q: '적이 시야각 안에 있는지 판정하는 식은?', o: ['정규화한 두 벡터의 내적 ≥ cos(시야각 ÷ 2)', '외적의 길이 ≥ 시야각', '두 벡터의 합 ≥ 0', '내적 ≥ 시야각'], a: 0, why: '정규화한 벡터끼리 내적하면 cos θ가 바로 나옵니다. 각도가 작을수록 cos이 커지므로 부등호는 크거나 같음입니다.' }),
  ],
};
