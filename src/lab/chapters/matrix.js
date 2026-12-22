// 글과 그림을 함께 담은 장 하나. 구조 설명은 index.js 에 있다.
import { $, $$, fmt, PN, rnd, seg, rng, segHTML, rngHTML } from '../engine.js';


const isI = M => M.every((r, i) => r.every((v, j) => v === (i === j ? 1 : 0)));
const mmul = (A, B) => A.map(r => B[0].map((_, j) => r.reduce((s, v, k) => s + v * B[k][j], 0)));
const MPRE = { basic: [[[1, 2], [3, 4]], [[5, 6], [7, 8]]], n3: [[[1, 2, 0], [0, 1, 3], [2, 0, 1]], [[1, 0, 2], [3, 1, 0], [0, 2, 1]]] };

export default {
  id: 'matrix',
  short: '행렬의 기본',
  title: '행렬의 기본',
  lead: `행렬은 숫자를 행과 열에 맞춰 놓은 표입니다. 더할 때는 같은 자리끼리 더하고, 곱할 때는 앞 행렬의 행과 뒤 행렬의 열을 내적해서 한 칸씩 채웁니다. 이 곱셈으로 §xform에서 회전과 크기 변환을 합칩니다.`,
  tip: '결과 칸을 누르면 그 칸의 계산 과정이 나옵니다',
  viz: `<div class="mats" id="mats"></div>`,
  bar: segHTML('mx-op', [['add', 'A + B'], ['sub', 'A − B'], ['scale', 'kA'], ['mul', 'A × B'], ['rmul', 'B × A']]) + segHTML('mx-n', [['2', '2×2'], ['3', '3×3']]),
  controls: `<p class="note">표에 있는 숫자는 직접 고칠 수 있습니다.</p><div id="mx-kw">${rngHTML('mx-k', 'k', -3, 3, .5, 'r')}</div>
    <div class="btns"><button class="btn" id="mx-rand">무작위 숫자</button><button class="btn" id="mx-id">B를 단위행렬로</button><button class="btn" id="mx-reset">처음 숫자로</button></div>`,
  story: [
    { h: '행과 열', t: `2×2 행렬은 가로줄인 행이 2개, 세로줄인 열이 2개입니다. 덧셈은 같은 자리에 있는 숫자끼리 더하기 때문에 크기가 같은 행렬끼리만 할 수 있습니다.`, to: { op: 'add', n: '2', pre: 'basic', sel: '0,1' } },
    { h: '스칼라 곱', t: `행렬에 숫자 k를 곱하면 모든 칸에 k가 곱해집니다. §vops에서 벡터에 숫자를 곱했을 때와 같은 규칙입니다.`, to: { op: 'scale', k: 2, sel: '1,1' } },
    { h: '행렬 곱', t: `A × B의 2행 1열은 A의 2행 (3, 4)와 B의 1열 (5, 7)을 내적한 값이라서 3 × 5 + 4 × 7 = 43입니다. 나머지 칸도 같은 방법으로 채웁니다.`, to: { op: 'mul', sel: '1,0' } },
    { h: '곱하는 순서', t: `B × A는 B의 행과 A의 열을 내적하므로 A × B와 값이 달라집니다. §xform에서 크기, 회전, 이동을 곱하는 순서가 중요한 것도 이 때문입니다.`, to: { op: 'rmul', sel: '1,0' } },
    { h: '단위행렬', t: `대각선만 1이고 나머지가 0인 행렬을 단위행렬 I라고 부릅니다. A에 I를 곱하면 A가 그대로 나와서 숫자의 1과 같은 일을 합니다.`, to: { op: 'mul', pre: 'ident', sel: '0,0' } },
    { h: '더 큰 행렬', t: `3×3에서는 행과 열을 내적할 때 더하는 항이 3개로 늘어납니다. 이동을 포함한 2D 변환과 3D 회전, §rot의 관성 텐서가 3×3 행렬입니다.`, to: { op: 'mul', n: '3', pre: 'n3', sel: '2,1' } },
  ],
  why: [
    ['행과 열을 내적하는 이유', `A × B를 벡터에 곱하면 B가 먼저 벡터를 바꾸고 그 결과를 A가 다시 바꿉니다. 두 번에 나눠 하던 계산을 한 번으로 합쳐 보면 각 칸이 A의 행과 B의 열을 내적한 값으로 정리됩니다.`],
    ['곱할 수 있는 크기', `m×n 행렬과 n×p 행렬을 곱하면 m×p 행렬이 됩니다. 앞의 열 개수와 뒤의 행 개수가 같아야 내적할 숫자의 개수가 맞습니다.`],
    ['행 벡터와 열 벡터', `교과서는 벡터를 세로로 세워 행렬 오른쪽에 곱하고, 언리얼의 FMatrix는 벡터를 가로로 눕혀 왼쪽에 곱합니다. 그래서 언리얼에서는 먼저 적용할 행렬을 왼쪽에 써서 S * R * T로 곱합니다.`],
  ],
  uses: [
    ['월드, 뷰, 투영을 한 번에 적용', `세 행렬을 미리 곱해 두고 꼭짓점마다 한 번만 곱함`],
    ['부모와 자식의 트랜스폼', `ChildWorld = ChildLocal * ParentWorld`],
    ['셰이더에서 정점 변환', `mul(float4(Position, 1), WorldViewProj)`],
  ],
  mistakes: [
    `A × B와 B × A가 같다고 보고 순서를 바꾸면 물체가 엉뚱한 곳으로 갑니다.`,
    `같은 자리끼리 곱하는 계산은 행렬 곱이 아니라 성분별 곱이라고 따로 부릅니다.`,
    `다른 엔진의 코드를 옮길 때 벡터를 행렬의 어느 쪽에 곱하는지 확인하지 않으면 곱하는 순서가 뒤집힙니다.`,
  ],
  missions: [
    { t: `행렬 곱에서 결과 칸을 눌러 계산 과정 보기`, c: S => S.clicked && (S.op === 'mul' || S.op === 'rmul') },
    { t: `단위행렬이 아닌 B로 A × B와 B × A를 같게 만들기`, c: S => (S.op === 'mul' || S.op === 'rmul') && !isI(S.B) && JSON.stringify(mmul(S.A, S.B)) === JSON.stringify(mmul(S.B, S.A)) },
    { t: `3×3으로 바꿔 결과 칸을 눌러 보기`, c: S => S.n === '3' && (S.op === 'mul' || S.op === 'rmul') && S.clicked },
    { t: `k를 −1로 두어 모든 칸의 부호 뒤집기`, c: S => S.op === 'scale' && S.k === -1 },
  ],
  state: { op: 'add', n: '2', A: [[1, 2], [3, 4]], B: [[5, 6], [7, 8]], k: 2, sel: '0,1', clicked: false },
  apply(S, st) {
    if (st.pre === 'basic') { S.A = MPRE.basic[0].map(r => r.slice()); S.B = MPRE.basic[1].map(r => r.slice()); }
    if (st.pre === 'n3') { S.A = MPRE.n3[0].map(r => r.slice()); S.B = MPRE.n3[1].map(r => r.slice()); }
    if (st.pre === 'ident') S.B = S.B.map((r, i) => r.map((_, j) => i === j ? 1 : 0));
    S.dirty = true;
  },
  // 재생 막대가 움직일 값. v 는 재생을 시작할 때의 값이고 u 는 0에서 1까지의 진행률이다
  play: S => { const n = S.A.length, N = n * n; return { ms: N * 800, lin: true, at: u => { const k = Math.min(N - 1, Math.floor(u * N)); return { sel: `${Math.floor(k / n)},${k % n}` }; } }; },
  init(ch) {
    const S = ch.S; let built = '';
    const fit = n => { const f = (M, base) => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => M[i]?.[j] ?? base(i, j))); S.A = f(S.A, (i, j) => i * n + j + 1); S.B = f(S.B, (i, j) => i === j ? 1 : 0); };
    const result = () => { const { A, B, k, op } = S; if (op === 'add') return A.map((r, i) => r.map((v, j) => v + B[i][j])); if (op === 'sub') return A.map((r, i) => r.map((v, j) => v - B[i][j])); if (op === 'scale') return A.map(r => r.map(v => k * v)); return op === 'mul' ? mmul(A, B) : mmul(B, A); };
    const matHTML = (name, M, edit) => `<span class="mname">${name}</span><div class="mat" style="grid-template-columns:repeat(${M.length},auto)">${M.map((r, i) => r.map((v, j) => edit ? `<input type="number" step="1" id="m${name}-${i}-${j}" data-m="${name}" data-i="${i}" data-j="${j}" value="${fmt(v)}" aria-label="${name} ${i + 1}행 ${j + 1}열">` : `<button class="cell" data-i="${i}" data-j="${j}" aria-label="결과 ${i + 1}행 ${j + 1}열">${fmt(v)}</button>`).join('')).join('')}</div>`;
    function build() {
      const { op } = S, C = result(), L = op === 'rmul' ? ['B', S.B] : ['A', S.A], R = op === 'rmul' ? ['A', S.A] : ['B', S.B], sym = { add: '+', sub: '−', mul: '×', rmul: '×' }[op];
      $('#mats').innerHTML = op === 'scale' ? `<span class="op">${fmt(S.k)}</span>${matHTML('A', S.A, true)}<span class="op">=</span>${matHTML('C', C, false)}` : `${matHTML(L[0], L[1], true)}<span class="op">${sym}</span>${matHTML(R[0], R[1], true)}<span class="op">=</span>${matHTML('C', C, false)}`;
      $$('#mats input').forEach(el => el.addEventListener('input', () => { const x = parseFloat(el.value); if (!isFinite(x)) return; S[el.dataset.m][+el.dataset.i][+el.dataset.j] = x; ch.up(); }));
      $$('#mats .cell').forEach(el => { const pick2 = () => { S.sel = `${el.dataset.i},${el.dataset.j}`; S.clicked = true; ch.up(); }; el.addEventListener('click', pick2); el.addEventListener('focus', pick2); });
    }
    ch.render = () => {
      const key = S.op + S.n + (S.op === 'scale' ? S.k : '');
      if (key !== built || S.dirty) { build(); built = key; S.dirty = false; }
      const C = result(); $$('#mats .cell').forEach(el => el.textContent = fmt(C[+el.dataset.i][+el.dataset.j]));
      $$('#mats input').forEach(el => { if (document.activeElement !== el) el.value = fmt(S[el.dataset.m][+el.dataset.i][+el.dataset.j]); });
      const [i, j] = S.sel.split(',').map(Number), n = S.A.length; $$('#mats .hl, #mats .sel').forEach(e => e.classList.remove('hl', 'sel'));
      $(`#mats .cell[data-i="${i}"][data-j="${j}"]`)?.classList.add('sel');
      const Ln = S.op === 'rmul' ? 'B' : 'A', Rn = S.op === 'rmul' ? 'A' : 'B';
      if (S.op === 'mul' || S.op === 'rmul') for (let k = 0; k < n; k++) { $(`#m${Ln}-${i}-${k}`)?.classList.add('hl'); $(`#m${Rn}-${k}-${j}`)?.classList.add('hl'); }
      else { $(`#mA-${i}-${j}`)?.classList.add('hl'); if (S.op !== 'scale') $(`#mB-${i}-${j}`)?.classList.add('hl'); }
    };
    $('#mx-rand').addEventListener('click', () => { const r = () => rnd(-4, 4); S.A = S.A.map(row => row.map(r)); S.B = S.B.map(row => row.map(r)); S.dirty = true; ch.up(); });
    $('#mx-id').addEventListener('click', () => { S.B = S.B.map((row, i) => row.map((_, j) => i === j ? 1 : 0)); S.dirty = true; ch.up(); });
    $('#mx-reset').addEventListener('click', () => { const p = S.n === '3' ? MPRE.n3 : MPRE.basic; S.A = p[0].map(r => r.slice()); S.B = p[1].map(r => r.slice()); S.dirty = true; ch.up(); });
    ch.ui = [seg('mx-op', () => S.op, o => { S.op = o; ch.up(); }), seg('mx-n', () => S.n, n => { if (n !== S.n) { S.n = n; fit(+n); S.sel = '0,0'; S.dirty = true; } ch.up(); }), rng('mx-k', () => S.k, k => { S.k = k; ch.up(); })];
    ch.calc = () => {
      if (S.A.length !== +S.n) fit(+S.n);
      $('#mx-kw').hidden = S.op !== 'scale';
      const [i, j] = S.sel.split(',').map(Number), C = result(), Ln = S.op === 'rmul' ? 'B' : 'A', Rn = S.op === 'rmul' ? 'A' : 'B', Lm = S[Ln], Rm = S[Rn], at = `<sub>${i + 1}${j + 1}</sub>`, R = `<div class="big cr">${fmt(C[i][j])}</div>`;
      if (S.op === 'mul' || S.op === 'rmul') {
        const same = JSON.stringify(mmul(S.A, S.B)) === JSON.stringify(mmul(S.B, S.A));
        return `<p class="fml">C${at} = ${Ln}의 ${i + 1}행과 ${Rn}의 ${j + 1}열의 내적</p><div>${Lm[i].map((x, k) => `${PN(x)} × ${PN(Rm[k][j])}`).join(' + ')}</div>${R}<div>A × B와 B × A의 결과가 ${same ? '<b class="ok">같습니다</b>' : '<b class="bad">다릅니다</b>'}</div>`;
      }
      if (S.op === 'scale') return `<p class="fml">C${at} = k × A${at}</p><div>${fmt(S.k)} × ${PN(S.A[i][j])}</div>${R}`;
      const s = S.op === 'add' ? '+' : '−';
      return `<p class="fml">C${at} = A${at} ${s} B${at}</p><div>${fmt(S.A[i][j])} ${s} ${PN(S.B[i][j])}</div>${R}`;
    };
  },
  quiz: [
    () => { const r = () => rnd(-3, 4), A = [[r(), r()], [r(), r()]], B = [[r(), r()], [r(), r()]], i = rnd(0, 1), j = rnd(0, 1), v = A[i][0] * B[0][j] + A[i][1] * B[1][j], m = M => `<span class="mat" style="grid-template-columns:repeat(2,auto)">${M.flat().map(x => `<span>${x}</span>`).join('')}</span>`; return { q: `<span class="mrow">A ${m(A)} B ${m(B)}</span>A × B의 ${i + 1}행 ${j + 1}열은?`, n: v, tol: .001, why: `A의 ${i + 1}행과 B의 ${j + 1}열을 내적하면 ${A[i][0]} × ${PN(B[0][j], 0)} + ${PN(A[i][1], 0)} × ${PN(B[1][j], 0)} = ${v}` }; },
    () => ({ q: '2×3 행렬에 3×4 행렬을 곱한 결과의 크기는?', o: ['2×4', '3×3', '4×2', '곱할 수 없다'], a: 0, why: '가운데의 3이 서로 같으므로 곱할 수 있고, 바깥쪽 숫자가 남아 2×4가 됩니다.' }),
    () => ({ q: 'A × B와 B × A의 관계로 맞는 것은?', o: ['대부분 값이 다르다', '항상 같다', '항상 부호만 반대다', 'B × A는 계산할 수 없다'], a: 0, why: '행렬 곱은 순서를 바꾸면 결과가 달라집니다.' }),
    () => ({ q: '2×3 행렬과 3×2 행렬을 더하면?', o: ['더할 수 없다', '2×2가 된다', '3×3이 된다', '2×3이 된다'], a: 0, why: '덧셈은 같은 자리끼리 하기 때문에 크기가 같아야 합니다.' }),
    () => ({ q: 'A에 단위행렬 I를 곱한 결과는?', o: ['A', 'I', '모든 칸이 0인 행렬', 'A의 행과 열을 바꾼 행렬'], a: 0, why: '단위행렬은 곱해도 값을 바꾸지 않습니다.' }),
    () => { const k = rnd(-3, 3) || 2, a = rnd(-5, 5); return { q: `k = ${k}이고 A의 1행 1열이 ${a}일 때 kA의 1행 1열은?`, n: k * a, tol: .001, why: `${k} × ${PN(a, 0)} = ${k * a}` }; },
  ],
};
