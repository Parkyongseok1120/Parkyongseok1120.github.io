// 간단한 정렬 두 가지. 삽입 정렬과 선택 정렬.
import { algo, row, slide, dice } from '../algo.js';
import { rnd } from '../../lab/engine.js';

const make = (kind, n, seed) => {
  const a = Array.from({ length: n }, (_, i) => i + 1); if (kind === 'near') { for (let i = 1; i + 1 < n; i += 4) [a[i], a[i + 1]] = [a[i + 1], a[i]]; return a; } if (kind === 'back') return a.reverse();
  const r = dice(seed); for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a;
};

export default algo({
  id: 'sort',
  short: '간단한 정렬',
  title: '삽입 정렬과 선택 정렬',
  lead: '순서대로 놓는 가장 기본적인 두 방법입니다. 자료가 적거나 거의 정렬되어 있으면 이것으로 충분합니다.',
  modes: [['ins', '삽입 정렬'], ['sel', '선택 정렬']],
  choices: [['kind', '처음 순서', [['mix', '섞임'], ['near', '거의 정렬됨'], ['back', '거꾸로']]]],
  params: [['n', '값의 수', 3, 10, 1]],
  acts: [['다시 섞기', S => { S.kind = 'mix'; S.seed = S.seed % 97 + 1; }]],
  state: { kind: 'mix', n: 7, seed: 5 },
  hint: '처음 순서를 바꾸면 비교 횟수가 달라집니다',
  size: [10.4, 7.4],
  pace: 420,
  run(S, at) {
    const A = make(S.kind, S.n, S.seed).map(v => ({ id: v })), n = S.n; let c = 0, m = 0; const snap = x => ({ A: [...A], c, m, ...x });
    if (S.mode === 'ins') {
      at('init', '맨 앞의 하나는 이미 정렬된 것으로 봅니다.', snap({ ok: 1 }));
      for (let i = 1; i < n; i++) {
        const v = A[i]; let j = i; at('take', `${i}번 칸의 ${v.id}을 듭니다.`, snap({ ok: i, i, hold: v.id }));
        while (j > 0) { c++; if (A[j - 1].id <= v.id) { at('stop', `앞의 ${A[j - 1].id}이 더 작습니다. 여기까지 갑니다.`, snap({ ok: i, i: j, j: j - 1, hold: v.id })); break; } A[j] = A[j - 1]; A[j - 1] = v; m++; j--; at('shift', `앞의 ${A[j + 1].id}이 더 커서 한 칸 뒤로 밉니다.`, snap({ ok: i, i: j, j: j + 1, hold: v.id })); }
        at('put', `${v.id}을 ${j}번 칸에 놓습니다. 앞의 ${i + 1}개는 정렬되었습니다.`, snap({ ok: i + 1, i: j }));
      }
    } else {
      at('sinit', '남은 것 가운데 가장 작은 것을 골라 앞에 놓습니다.', snap({ ok: 0 }));
      for (let i = 0; i < n - 1; i++) {
        let s = i; for (let j = i + 1; j < n; j++) { c++; const less = A[j].id < A[s].id; if (less) s = j; at('see', less ? `${A[j].id}이 더 작습니다. 이것으로 바꾸어 듭니다.` : `${A[j].id}은 ${A[s].id}보다 큽니다.`, snap({ ok: i, i: j, s })); }
        if (s !== i) { [A[i], A[s]] = [A[s], A[i]]; m++; } at('swap', s !== i ? `가장 작은 ${A[i].id}을 ${i}번 칸과 바꿉니다.` : `${A[i].id}은 이미 제자리입니다.`, snap({ ok: i + 1, i }));
      }
    }
    at('done', `정렬이 끝났습니다. ${c}번 비교했습니다.`, snap({ ok: n, end: true }));
  },
  draw(p, f, { S, next, t }) {
    const w = 10 / S.n, B = 6.4; if (f.ok) p.box(.2, .3, w * f.ok, B - .2, { line: 'transparent' });
    slide(f.A, next?.A, t).forEach(([v, k, a]) => { const i = f.A.indexOf(v), h = .7 + v.id / S.n * 4.9, on = v.id === f.hold || (S.mode === 'sel' && i === f.s) ? 'b' : i === f.i || i === f.j ? 'a' : i < f.ok ? 'r' : '', up = v.id === f.hold ? .35 : 0; p.c.globalAlpha = a; p.box(.2 + k * w + w * .08, B - h - up, w * .84, h, { on }); p.text(.2 + k * w + w / 2, B - h - up + .35, v.id, { size: .4 }); p.c.globalAlpha = 1; });
    for (let i = 0; i < S.n; i++) p.text(.2 + (i + .5) * w, 6.8, i, { col: 'muted', size: .28, weight: 400 });
  },
  calc: (S, f, all) => `<div class="big">비교 ${f.c}번</div>${row(S.mode === 'ins' ? '뒤로 민 횟수' : '자리를 바꾼 횟수', f.m)}${row('정렬된 칸', `${f.ok} / ${S.n}`)}${row('끝까지 하면', `${all.at(-1).c}번 비교`)}${row('모든 짝의 수', S.n * (S.n - 1) / 2)}`,
  story: [
    { h: '들고 끼워 넣기', t: '삽입 정렬은 손에 든 카드를 정리하는 방법과 같습니다. 하나를 들고, 앞쪽의 큰 것을 뒤로 밀면서 들어갈 자리를 찾습니다.', to: { mode: 'ins', kind: 'mix', n: 7, seed: 5, go: 0 }, then: { go: 'put:2' }, ms: 3000 },
    { h: '앞에서부터 채워지기', t: '한 번 끝날 때마다 앞의 정렬된 부분이 한 칸 길어집니다. 마지막 칸까지 하면 끝입니다.', to: { mode: 'ins', kind: 'mix', n: 7, seed: 5, go: 'put:2' }, then: { go: 'end' }, ms: 5200 },
    { h: '거의 정렬되어 있으면', t: '밀 것이 거의 없으면 한 번만 비교하고 넘어갑니다. 비교 횟수가 값의 수와 비슷해집니다.', to: { mode: 'ins', kind: 'near', n: 10, go: 0 }, then: { go: 'end' }, ms: 5200 },
    { h: '골라서 앞에 놓기', t: '선택 정렬은 남은 것을 모두 보고 가장 작은 것을 앞과 바꿉니다. 앞에서 본 가장 작은 것 찾기를 되풀이하는 방법입니다.', to: { mode: 'sel', kind: 'mix', n: 7, seed: 5, go: 0 }, then: { go: 'swap:1' }, ms: 2800 },
    { h: '거꾸로 놓여 있으면', t: '삽입 정렬에 가장 나쁜 경우입니다. 들 때마다 맨 앞까지 밀어서 모든 짝을 비교합니다. 값이 두 배이면 네 배쯤 걸립니다.', to: { mode: 'ins', kind: 'back', n: 8, go: 0 }, then: { go: 'end' }, ms: 6000 },
  ],
  why: [
    ['같은 값의 순서', '삽입 정렬은 같은 값끼리 앞뒤를 바꾸지 않습니다. 이런 정렬을 안정 정렬이라고 합니다. 점수가 같으면 먼저 온 사람을 앞에 두는 순위표에 필요합니다.'],
    ['라이브러리 안의 삽입 정렬', '표준 라이브러리의 정렬도 구간이 작아지면 삽입 정렬로 바꾸는 경우가 많습니다. 작은 자료에서는 단순한 것이 빠릅니다.'],
  ],
  uses: [['작은 목록', '파티원 네 명처럼 몇 개뿐인 자료를 정렬합니다.'], ['매 프레임 조금씩 바뀌는 순서', '지난번 순서에서 시작하면 거의 정렬되어 있습니다.'], ['하나 끼워 넣기', '정렬된 순위표에 새 점수 하나를 넣습니다.']],
  mistakes: ['수천 개를 이 방법으로 정렬합니다. 만 개이면 비교가 수천만 번입니다.', '앞의 값이 같을 때도 밉니다. 결과는 맞지만 같은 값의 순서가 바뀝니다.', '빈 배열이나 하나뿐인 배열에서도 돌아가는지 확인하지 않습니다.'],
  missions: [
    { t: '10개를 15번 이하로 비교해서 정렬하기', c: (S, f) => S.n === 10 && f.end && f.c <= 15 },
    { t: '45번 비교하게 만들기', c: (S, f) => f.end && f.c === 45 },
    { t: '선택 정렬에서 한 번도 바꾸지 않는 칸 만들기', c: (S, f, all) => S.mode === 'sel' && f.at === 'swap' && f.m === all[all.indexOf(f) - 1].m },
  ],
  quiz: [
    () => ({ q: '삽입 정렬이 가장 빠른 때는?', o: ['거의 정렬되어 있을 때', '거꾸로 놓여 있을 때', '값이 모두 클 때', '값이 아주 많을 때'], a: 0, why: '밀 것이 없으면 한 번씩만 비교합니다.' }),
    () => ({ q: '선택 정렬에서 처음 순서를 바꾸면 비교 횟수는?', o: ['언제나 같다', '정렬되어 있으면 줄어든다', '거꾸로이면 늘어난다', '값의 크기에 비례한다'], a: 0, why: '남은 것을 언제나 모두 봅니다.' }),
    () => ({ q: '점수가 같을 때 먼저 온 순서를 지키는 정렬을 부르는 말은?', o: ['안정 정렬', '빠른 정렬', '선택 정렬', '이분 정렬'], a: 0, why: '같은 값끼리의 앞뒤가 바뀌지 않습니다.' }),
    () => { const n = rnd(5, 20); return { q: `값이 ${n}개입니다. 선택 정렬은 몇 번 비교할까요?`, n: n * (n - 1) / 2, tol: .01, why: `${n} × ${n - 1} / 2 = ${n * (n - 1) / 2}입니다.` }; },
    () => { const n = rnd(5, 50); return { q: `이미 정렬된 ${n}개를 삽입 정렬합니다. 몇 번 비교할까요?`, n: n - 1, tol: .01, why: `두 번째부터 하나에 한 번씩 ${n - 1}번입니다.` }; },
  ],
});
