// 글과 그림을 함께 담은 장 하나. 구조 설명은 index.js 에 있다.
import { $, $$, D2R, fmt, PN, pal, alpha, rnd, Cv, View, seg, rng, segHTML, rngHTML, smooth, term } from '../engine.js';

const FSH = [[0, 0], [.6, 0], [.6, 1.2], [1.4, 1.2], [1.4, 1.8], [.6, 1.8], [.6, 2.4], [1.8, 2.4], [1.8, 3], [0, 3]];
const near = (a, b, e = 1e-6) => Math.abs(a - b) < e;
const det = S => S.a * S.d - S.b * S.c;
const inv = S => { const k = det(S); return near(k, 0) ? null : [S.d / k, -S.b / k, -S.c / k, S.a / k]; };
const mat = (m, n = 2) => `<span class="mat" style="grid-template-columns:repeat(2,auto)">${m.map(x => `<span>${fmt(x, n)}</span>`).join('')}</span>`;

export default {
  id: 'inverse',
  short: '행렬식과 역행렬',
  title: '행렬식과 역행렬',
  lead: `역행렬은 어떤 행렬이 바꿔 놓은 것을 원래대로 되돌리는 행렬입니다. 행렬식은 그 행렬이 넓이를 몇 배로 바꾸는지 나타내는 값인데, 0이면 평면이 한 줄로 눌려서 되돌릴 수 없으므로 역행렬이 있는지 확인하는 기준이 됩니다.`,
  tip: S => S.mode === 'inv' ? '진행률을 움직이면 M과 역행렬이 차례로 적용됩니다' : '두 직선이 만나는 점이 두 식을 모두 만족하는 해입니다',
  viz: `<canvas id="cv-in"></canvas>`,
  bar: segHTML('in-mode', [['inv', '되돌리기'], ['sys', '연립방정식']]),
  controls: `${rngHTML('in-a', '1열 위 a', -3, 3, .1, 'xc')}${rngHTML('in-c', '1열 아래 c', -3, 3, .1, 'xc')}${rngHTML('in-b', '2열 위 b', -3, 3, .1, 'yc')}${rngHTML('in-d', '2열 아래 d', -3, 3, .1, 'yc')}
    <div id="in-c1">${rngHTML('in-t', '진행률', 0, 2, .01)}<div class="btns" id="in-pre"><button class="btn" data-p="sc">2배 확대</button><button class="btn" data-p="sh">기울이기</button><button class="btn" data-p="ro">40° 회전</button><button class="btn" data-p="fl">한 줄로 누르기</button></div></div>
    <div id="in-c2">${rngHTML('in-e', '첫째 식의 값 e', -6, 6, .5, 'a')}${rngHTML('in-f', '둘째 식의 값 f', -6, 6, .5, 'b')}</div>`,
  story: [
    { h: '되돌리는 행렬', t: `M을 곱하면 F의 모양이 바뀌고, 이어서 역행렬 M⁻¹을 곱하면 점선으로 그린 원래 자리로 돌아옵니다. 두 행렬을 곱하면 아무것도 바꾸지 않는 단위행렬이 됩니다.`, to: { mode: 'inv', a: 1.5, b: .5, c: -.5, d: 1, t: 0 }, then: { t: 2 } },
    { h: '역행렬 계산', t: `2×2 행렬은 a와 d의 자리를 바꾸고 b와 c의 부호를 바꾼 다음 행렬식으로 나누면 역행렬이 됩니다. 넓이를 2배로 늘린 행렬이라면 되돌릴 때 절반으로 줄여야 하므로 행렬식으로 나눕니다.`, to: { a: 2, b: 1, c: 0, d: 1, t: 1 } },
    { h: '행렬식이 0인 행렬', t: `행렬식이 0이면 평면 전체가 한 직선으로 눌립니다. 서로 다른 점들이 같은 자리에 겹치기 때문에 어느 점에서 왔는지 알 수 없어서 역행렬이 없습니다.`, to: { a: 2, b: 1, c: 1, d: 1.5, t: 1 }, then: { d: .5 } },
    { h: '연립방정식', t: `<b class="ca">ax + by = e</b>와 <b class="cb">cx + dy = f</b>는 각각 직선 하나이고, 두 직선이 만나는 점이 해입니다. 행렬로 적으면 M에 (x, y)를 곱한 값이 (e, f)라서, 양쪽에 역행렬을 곱하면 해가 나옵니다.`, to: { mode: 'sys', a: 1, b: 2, c: 2, d: -1, e: 4, f: 3 } },
    { h: '평행한 두 직선', t: `두 식의 기울기가 같으면 직선이 만나지 않아 해가 없고, 두 직선이 완전히 겹치면 해가 끝없이 많습니다. 두 경우 모두 행렬식이 0입니다.`, to: { c: 1, d: 2, e: 4, f: -2 } },
    { h: '회전 행렬의 역행렬', t: `회전은 반대로 돌리면 되돌아오므로 계산이 간단합니다. 행과 열을 바꾼 전치행렬이 그대로 역행렬이라서 나눗셈이 필요 없고, §view의 뷰 행렬도 이 방법으로 구합니다.`, to: { mode: 'inv', a: Math.cos(40 * D2R), b: -Math.sin(40 * D2R), c: Math.sin(40 * D2R), d: Math.cos(40 * D2R), t: 0 }, then: { t: 2 } },
  ],
  why: [
    ['행렬식이 넓이 배율인 이유', `단위 정사각형은 1열과 2열이 만드는 평행사변형으로 바뀝니다. 그 넓이가 두 열의 외적인 ad − bc이고, 나머지 도형도 같은 배율로 바뀝니다. 3×3에서는 부피 배율입니다.`],
    ['곱한 순서의 반대', `AB는 B를 먼저, A를 나중에 적용하는 행렬이라서 되돌릴 때는 나중에 적용한 A부터 되돌립니다. 그래서 AB의 역행렬은 B⁻¹A⁻¹입니다. 크기, 회전, 이동의 순서로 만든 트랜스폼은 이동, 회전, 크기의 순서로 되돌립니다.`],
    ['식이 많을 때', `미지수가 늘어나면 역행렬을 구하지 않고 식끼리 빼서 미지수를 하나씩 없애는 가우스 소거법을 씁니다. 계산이 적고 오차도 작습니다.`],
    ['0에 가까운 행렬식', `행렬식이 아주 작으면 나누는 값이 작아서 결과가 크게 튑니다. 코드에서는 0과 정확히 비교하지 않고 절댓값이 정해 둔 작은 값보다 작은지 봅니다.`],
  ],
  uses: [
    ['월드 좌표를 로컬 좌표로', 'Local = Transform.InverseTransformPosition(World)'],
    ['뷰 행렬', '카메라 트랜스폼의 역행렬'],
    ['마우스 클릭 위치', '뷰와 투영을 곱한 행렬의 역행렬로 화면의 점을 월드로 옮김'],
    ['두 직선이 만나는 점', '2×2 역행렬 하나로 계산'],
  ],
  mistakes: [
    '스케일이 들어간 행렬에 전치행렬을 역행렬로 쓰면 크기가 맞지 않습니다. 회전만 있을 때 쓸 수 있습니다.',
    '스케일 하나를 0으로 두면 행렬식이 0이 되어 역행렬 계산이 실패합니다.',
    '여러 행렬을 되돌릴 때 곱한 순서를 그대로 쓰면 원래 자리로 돌아오지 않습니다.',
  ],
  missions: [
    { t: '행렬식을 0으로 만들기', c: S => near(det(S), 0) },
    { t: '원래 모양과 다른 행렬을 역행렬까지 재생하기', play: true, c: S => S.mode === 'inv' && S.t > 1.99 && !near(det(S), 0) && !(near(S.a, 1) && near(S.d, 1) && near(S.b, 0) && near(S.c, 0)) },
    { t: '연립방정식의 해를 (2, 1)로 만들기', c: S => { const m = S.mode === 'sys' && inv(S); return !!m && near(m[0] * S.e + m[1] * S.f, 2, .02) && near(m[2] * S.e + m[3] * S.f, 1, .02); } },
    { t: '두 직선을 완전히 겹치게 만들기', c: S => S.mode === 'sys' && near(det(S), 0) && near(S.a * S.f - S.c * S.e, 0) && near(S.b * S.f - S.d * S.e, 0) && (S.a || S.b) && (S.c || S.d) },
  ],
  state: { mode: 'inv', a: 1.5, b: .5, c: -.5, d: 1, t: 1, e: 4, f: 3 },
  // 재생 막대가 움직일 값. v 는 재생을 시작할 때의 값이고 u 는 0에서 1까지의 진행률이다
  play: S => { const n = inv(S) ? 2 : 1; return S.mode === 'inv' ? { ms: n * 1400, lin: true, at: u => ({ t: smooth(u * n) + smooth(u * n - 1) }) } : { ms: 2200, at: (u, v) => ({ e: v.e * u, f: v.f * u }) }; },
  init(ch) {
    const S = ch.S, cv = ch.cv = new Cv($('#cv-in'), () => draw()), v = new View(cv, (w, h) => [0, 0, w, h], [-6, 6, -4.2, 5]);
    const I = [1, 0, 0, 1], mix = (A, B, t) => A.map((x, i) => x + (B[i] - x) * t), ap = (M, p) => [M[0] * p[0] + M[1] * p[1], M[2] * p[0] + M[3] * p[1]];
    // 진행률 0~1 은 M 을, 1~2 는 역행렬을 적용하는 중이다. 역행렬이 없으면 1 에서 멈춘 모양을 보여 준다.
    const cur = () => { const M = [S.a, S.b, S.c, S.d], t = S.t; return t <= 1 || !inv(S) ? mix(I, M, Math.min(1, t)) : mix(M, I, t - 1); };
    const ln = (a, b, e, col, name) => {
      const L = Math.hypot(a, b); if (L < 1e-9) return;
      const p = [a * e / L / L, b * e / L / L], d = [-b / L * 30, a / L * 30]; v.line([p[0] - d[0], p[1] - d[1]], [p[0] + d[0], p[1] + d[1]], col, 3.5);
      const [x0, x1, y0, y1] = v.ext(); // 직선이 화면 오른쪽 끝에 닿는 곳에 이름을 쓴다
      let q = null; for (let x = x1 - 1.2; x > x0 && !q; x -= .1) { const y = Math.abs(b) > 1e-9 ? (e - a * x) / b : NaN; if (y > y0 + .6 && y < y1 - .6) q = [x, y]; }
      v.text(q ?? [p[0], y1 - .6], name, col, 6, -10, 13);
    };
    function draw() {
      v.fit(); v.grid();
      v.clip(() => {
        if (S.mode === 'inv') {
          const M = cur(), ex = [M[0], M[2]], ey = [M[1], M[3]], at = (i, j) => [i * ex[0] + j * ey[0], i * ex[1] + j * ey[1]];
          for (let i = -12; i <= 12; i++) { v.line(at(i, -12), at(i, 12), alpha(pal.a, .16), 1); v.line(at(-12, i), at(12, i), alpha(pal.a, .16), 1); }
          v.poly(FSH, null, pal.muted, 2, [5, 5]);
          v.poly([[0, 0], ex, [ex[0] + ey[0], ex[1] + ey[1]], ey], alpha(pal.b, .28), pal.b, 1.5);
          v.poly(FSH.map(p => ap(M, p)), alpha(pal.a, .25), pal.a, 3);
          v.arrow([0, 0], ex, pal.xc, 4); v.arrow([0, 0], ey, pal.yc, 4);
        } else {
          ln(S.a, S.b, S.e, pal.a, 'ax + by = e'); ln(S.c, S.d, S.f, pal.b, 'cx + dy = f');
          const m = inv(S); if (m) { const p = [m[0] * S.e + m[1] * S.f, m[2] * S.e + m[3] * S.f]; v.dot(p, pal.r, 10); v.text(p, `해 (${fmt(p[0], 2)}, ${fmt(p[1], 2)})`, pal.r, -16, 24, 14, 'right'); }
        }
      });
      if (S.mode === 'inv') v.label(S.t <= 1 || !inv(S) ? 'M 적용' : '이어서 역행렬 적용', pal.a);
    }
    const PRE = { sc: [2, 0, 0, 2], sh: [1, 1, 0, 1], ro: [Math.cos(40 * D2R), -Math.sin(40 * D2R), Math.sin(40 * D2R), Math.cos(40 * D2R)], fl: [2, 1, 1, .5] };
    $$('#in-pre button').forEach(b => b.addEventListener('click', () => { [S.a, S.b, S.c, S.d] = PRE[b.dataset.p]; ch.run(); }));
    ch.ui = [seg('in-mode', () => S.mode, x => { S.mode = x; ch.up(); }),
      ...['a', 'b', 'c', 'd'].map(k => rng('in-' + k, () => +S[k].toFixed(1), x => { S[k] = x; ch.up(); })),
      rng('in-t', () => +S.t.toFixed(2), x => { S.t = x; ch.up(); }), ...['e', 'f'].map(k => rng('in-' + k, () => +S[k].toFixed(1), x => { S[k] = x; ch.up(); }))];
    ch.calc = () => {
      $('#in-c1').hidden = S.mode !== 'inv'; $('#in-c2').hidden = S.mode !== 'sys';
      const k = det(S), m = inv(S), rot = near(k, 1) && near(S.a, S.d) && near(S.b, -S.c);
      const top = `<div class="mrow">M = ${mat([S.a, S.b, S.c, S.d])}</div><p class="fml">행렬식 ad − bc</p><div>${fmt(S.a, 2)} × ${PN(S.d, 2)} − ${PN(S.b, 2)} × ${PN(S.c, 2)} = <b class="${m ? 'cb' : 'bad'}">${fmt(k, 3)}</b></div>`;
      if (S.mode === 'inv') return top + (m ? `<div class="mrow">M⁻¹ = ${mat(m)}</div><div>넓이 ${fmt(Math.abs(k), 3)}배, 되돌릴 때 ${fmt(1 / Math.abs(k), 3)}배</div>${rot ? '<div><b class="ok">회전 행렬이라 전치행렬이 역행렬</b></div>' : ''}` : '<div><b class="bad">행렬식이 0이라 역행렬이 없음</b></div>');
      const same = near(S.a * S.f - S.c * S.e, 0) && near(S.b * S.f - S.d * S.e, 0);
      return `<p class="fml">(x, y) = M⁻¹(e, f)</p>` + top + (m ? `<div>x = (${fmt(S.d, 2)} × ${PN(S.e, 2)} − ${PN(S.b, 2)} × ${PN(S.f, 2)}) ÷ ${PN(k, 2)}</div><div class="big cr">(${fmt(m[0] * S.e + m[1] * S.f, 3)}, ${fmt(m[2] * S.e + m[3] * S.f, 3)})</div>` : `<div><b class="bad">${same ? '두 직선이 겹쳐 해가 끝없이 많음' : '두 직선이 평행해 해가 없음'}</b></div>`);
    };
  },
  quiz: [
    () => ({ q: '역행렬이 없는 행렬은?', o: ['행렬식이 0인 행렬', '행렬식이 음수인 행렬', '행렬식이 1인 행렬', '0이 들어 있는 행렬'], a: 0, why: '평면이 한 줄로 눌려 여러 점이 같은 자리에 겹치면 되돌릴 수 없습니다.' }),
    () => ({ q: '회전 행렬의 역행렬을 가장 간단하게 구하는 방법은?', o: ['행과 열을 바꾼다', '모든 칸의 부호를 바꾼다', '모든 칸을 행렬식으로 나눈다', '제곱한다'], a: 0, why: '각 열의 길이가 1이고 서로 수직이라서 전치행렬이 역행렬입니다.' }),
    () => ({ q: 'AB의 역행렬은?', o: ['B⁻¹A⁻¹', 'A⁻¹B⁻¹', 'AB', 'BA'], a: 0, why: '나중에 적용한 것부터 되돌려야 하므로 순서가 뒤집힙니다.' }),
    () => ({ q: '행렬식이 0인 연립방정식의 두 직선은?', o: ['평행하거나 겹친다', '항상 원점에서 만난다', '항상 수직이다', '항상 한 점에서 만난다'], a: 0, why: '기울기가 같아서 만나지 않거나 완전히 겹칩니다.' }),
    () => { const [a, b, c, d] = [rnd(1, 5), rnd(-4, 4), rnd(-4, 4), rnd(1, 5)]; return { q: `행렬의 1행이 (${a}, ${b}), 2행이 (${c}, ${d})일 때 행렬식은?`, n: a * d - b * c, tol: .001, why: `${a} × ${d} − ${PN(b, 0)} × ${PN(c, 0)} = ${a * d - b * c}` }; },
    () => { const x = rnd(-4, 4), y = rnd(-4, 4), a = rnd(1, 3), b = rnd(1, 3); return { q: `x${term(a, 'y')} = ${x + a * y}이고 ${term(b, 'x', true)} − y = ${b * x - y}일 때 x는?`, n: x, tol: .001, why: `둘째 식에서 y = ${term(b, 'x', true)}${term(y - b * x)}이고, 첫째 식에 넣으면 x = ${x}, y = ${y}입니다.` }; },
  ],
};
