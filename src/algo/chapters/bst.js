// 이진 탐색 트리. 작은 것은 왼쪽, 큰 것은 오른쪽에 둔다.
import { algo, row } from '../algo.js';
import { node, link } from '../nodes.js';
import { rnd } from '../../lab/engine.js';

const SET = { even: [50, 30, 70, 20, 40, 60, 80], line: [20, 30, 40, 50, 60, 70, 80] };
const add = (T, key) => { const v = { key, l: -1, r: -1 }; T.push(v); if (T.length === 1) return; let i = 0; for (;;) { const k = key < T[i].key ? 'l' : 'r'; if (T[i][k] < 0) { T[i][k] = T.length - 1; return; } i = T[i][k]; } };
const build = kind => { const T = []; SET[kind].forEach(k => add(T, k)); return T; };
/** 왼쪽부터 놓인 순서를 가로 자리로 쓴다 */
const lay = T => { const P = []; let x = 0; const go = (i, d) => { if (i < 0) return; go(T[i].l, d + 1); P[i] = [.7 + x++ * 1.05, .7 + d * .95]; go(T[i].r, d + 1); }; if (T.length) go(0, 0); return P; };
const height = (T, i = 0) => i < 0 ? 0 : 1 + Math.max(height(T, T[i].l), height(T, T[i].r));

export default algo({
  id: 'bst',
  short: '이진 탐색 트리',
  title: '이진 탐색 트리',
  lead: '노드마다 작은 값은 왼쪽, 큰 값은 오른쪽에 둡니다. 비교할 때마다 한쪽을 통째로 버리면서 내려갑니다.',
  modes: [['find', '찾기'], ['add', '넣기']],
  choices: [['kind', '넣은 순서', [['even', '섞어서 넣음'], ['line', '작은 것부터 넣음']]]],
  params: [['key', '값', 10, 95, 5]],
  state: { kind: 'even', key: 60 },
  hint: '넣은 순서를 바꾸면 트리의 모양이 달라집니다',
  size: [8.8, 7.8],
  run(S, at) {
    const T = build(S.kind), path = []; let i = 0, c = 0; const snap = x => ({ T: T.map(v => ({ ...v })), path: [...path], c, ...x }), fd = S.mode === 'find';
    at(fd ? 'start' : 'astart', `${S.key}을 들고 뿌리에서 시작합니다.`, snap());
    while (i >= 0) {
      path.push(i); c++; const k = T[i].key; if (fd && S.key === k) return at('hit', `${k}을 찾았습니다. ${c}번 비교했습니다.`, snap({ i, end: true, ok: true }));
      const side = S.key < k ? 'l' : 'r', nx = T[i][side]; at(fd ? 'go' : 'down', `${S.key}은 ${k}보다 ${S.key < k ? '작아서 왼쪽' : S.key === k ? '작지 않아서 오른쪽' : '커서 오른쪽'}으로 갑니다.`, snap({ i, side }));
      if (nx < 0) break; i = nx;
    }
    if (fd) return at('none', `더 내려갈 곳이 없습니다. ${S.key}은 없습니다.`, snap({ end: true }));
    add(T, S.key); at('add', `빈자리에 ${S.key}을 놓습니다. 다른 노드는 옮기지 않습니다.`, snap({ i: T.length - 1, end: true, ok: true }));
  },
  draw(p, f) {
    const P = lay(f.T); f.T.forEach((v, i) => [v.l, v.r].forEach(k => { if (k < 0) return; const on = f.path.includes(i) && (f.path.includes(k) || k === f.i); link(p, P[i], P[k], { r: .44, col: on ? 'a' : 'muted', w: on ? 4 : 1.5, a: 1 }); }));
    const cut = new Set(); f.path.forEach((i, n) => { const next = f.path[n + 1] ?? (f.side && n === f.path.length - 1 ? f.T[i][f.side] : f.ok && f.path.at(-1) === i ? null : -1); if (next === null) return; const drop = i => { if (i < 0) return; cut.add(i); drop(f.T[i].l); drop(f.T[i].r); }; [f.T[i].l, f.T[i].r].filter(k => k !== next && k !== f.i).forEach(drop); });
    f.T.forEach((v, i) => { p.c.globalAlpha = cut.has(i) ? .35 : 1; node(p, P[i], v.key, { r: .44, size: .36, on: i === f.i ? (f.ok ? 'r' : 'a') : f.path.includes(i) ? 'b' : '' }); p.c.globalAlpha = 1; });
    p.text(4.4, 7.4, f.T.map((v, i) => [P[i][0], v.key]).sort((a, b) => a[0] - b[0]).map(x => x[1]).join('  '), { col: 'muted', size: .3, max: 8.4 });
  },
  calc: (S, f) => `<div class="big">비교 ${f.c}번</div>${row('노드의 수', f.T.length)}${row('트리의 높이', height(f.T))}<p>왼쪽부터 읽으면 언제나 작은 순서입니다.</p>`,
  predict: { q: '작은 값부터 차례로 넣으면 트리는 어떤 모양이 될까요?', o: ['한 줄로 길어진다', '양쪽이 고르게 갈라진다'], a: 0, why: '새 값이 언제나 가장 커서 오른쪽에만 붙습니다.', to: { mode: 'find', kind: 'even', key: 60, go: 0 } },
  story: [
    { h: '작으면 왼쪽, 크면 오른쪽', t: '뿌리와 비교해서 작으면 왼쪽, 크면 오른쪽으로 갑니다. 고른 쪽의 반대편은 볼 필요가 없습니다. 이분 탐색을 트리로 만든 것입니다.', to: { mode: 'find', kind: 'even', key: 60, go: 0 }, then: { go: 'end' }, ms: 2800 },
    { h: '넣기', t: '찾을 때와 똑같이 내려가다가 빈자리가 나오면 놓습니다. 정렬된 배열처럼 뒤를 밀지 않습니다.', to: { mode: 'add', kind: 'even', key: 65, go: 0 }, then: { go: 'end' }, ms: 3200 },
    { h: '한쪽으로 길어지면', t: '작은 값부터 넣으면 한 줄이 됩니다. 80을 찾는 데 일곱 번 비교합니다. 앞에서부터 차례로 찾는 것과 같습니다.', to: { mode: 'find', kind: 'line', key: 80, go: 0 }, then: { go: 'end' }, ms: 3600 },
    { h: '높이가 비교 횟수', t: '고르게 갈라지면 같은 80을 세 번 만에 찾습니다. 실제로 쓰는 트리는 넣을 때마다 모양을 고쳐서 높이를 낮게 지킵니다.', to: { mode: 'find', kind: 'even', key: 80, go: 0 }, then: { go: 'end' }, ms: 2400 },
  ],
  why: [
    ['스스로 균형을 맞추는 트리', '한쪽이 길어지면 노드를 돌려서 높이를 줄이는 트리가 있습니다. C++의 std::map은 대개 레드 블랙 트리로 만듭니다.'],
    ['해시 테이블과 고르기', '하나를 찾기만 하면 해시 테이블이 빠릅니다. 100보다 큰 것 가운데 가장 작은 것처럼 순서가 필요하면 트리나 정렬된 배열을 씁니다.'],
  ],
  uses: [['순서가 있는 목록', '값이 자주 들고 나는데 늘 정렬된 순서로 읽어야 할 때 씁니다.'], ['범위로 찾기', '레벨 10에서 20 사이의 몬스터를 찾습니다.'], ['공간 나누기', '왼쪽과 오른쪽 대신 공간을 둘로 나누면 충돌 검사에 씁니다.']],
  mistakes: ['이미 정렬된 자료를 균형을 맞추지 않는 트리에 차례로 넣습니다.', '노드의 값을 밖에서 바꿉니다. 왼쪽과 오른쪽의 규칙이 깨져서 있는 값을 찾지 못합니다.', '같은 값을 어느 쪽에 둘지 정하지 않습니다.'],
  missions: [
    { t: '한 번만 비교하고 찾기', c: (S, f) => f.at === 'hit' && f.c === 1 },
    { t: '트리의 높이를 8로 만들기', c: (S, f) => f.at === 'add' && height(f.T) === 8 },
    { t: '세 번만 비교하고 없다는 것 알아내기', c: (S, f) => f.at === 'none' && f.c === 3 },
  ],
  quiz: [
    () => ({ q: '이진 탐색 트리에서 어떤 노드의 왼쪽에 있는 값은?', o: ['모두 그 노드보다 작다', '바로 아래 하나만 작다', '모두 그 노드보다 크다', '정해져 있지 않다'], a: 0, why: '왼쪽으로 이어진 모든 노드가 더 작습니다.' }),
    () => ({ q: '1부터 100까지 차례로 넣은 트리의 문제는?', o: ['한 줄로 길어져 찾기가 느리다', '값을 잃어버린다', '왼쪽에만 붙는다', '값을 넣을 수 없다'], a: 0, why: '언제나 오른쪽에만 붙어서 높이가 100이 됩니다.' }),
    () => ({ q: '해시 테이블보다 트리가 알맞은 일은?', o: ['정렬된 순서로 읽기', '번호 하나로 찾기', '개수 세기', '맨 뒤에 넣기'], a: 0, why: '해시 테이블은 크기 순서를 지키지 않습니다.' }),
    () => { const h = rnd(3, 8); return { q: `빈틈없이 찬 이진 트리의 높이가 ${h}입니다. 뿌리만 있을 때의 높이가 1이라면 노드는 몇 개일까요?`, n: 2 ** h - 1, tol: .01, why: `1 + 2 + 4 + …를 ${h}층까지 더하면 ${2 ** h - 1}입니다.` }; },
    () => { const n = rnd(10, 60); return { q: `작은 값부터 ${n}개를 넣어 한 줄이 된 트리에서 가장 큰 값을 찾습니다. 몇 번 비교할까요?`, n, tol: .01, why: `맨 끝까지 내려가야 해서 ${n}번입니다.` }; },
  ],
});
