// 연결 리스트. 노드마다 다음 노드의 주소를 적어 둔다.
import { algo, row } from '../algo.js';
import { rnd } from '../../lab/engine.js';

const NAME = 'ABCDEF', SLOT = [3, 8, 1, 10, 5, 0], NEW = 7; // 메모리에서 놓인 자리

export default algo({
  id: 'list',
  short: '연결 리스트',
  title: '연결 리스트',
  lead: '노드마다 다음 노드가 어디에 있는지 적어 두는 자료입니다. 칸이 이어져 있지 않아도 되고, 넣거나 지울 때 다른 노드를 옮기지 않습니다.',
  modes: [['find', '찾아가기'], ['insert', '넣기'], ['remove', '지우기']],
  params: [['i', '몇 번째 노드', 0, 5, 1]],
  state: { i: 3 },
  hint: '노드를 누르면 그 노드까지 따라갑니다',
  size: [12.2, 6.2],
  run(S, at) {
    const L = [0, 1, 2, 3, 4, 5], i = S.mode === 'remove' ? Math.min(S.i, 4) : S.i; let c = 0; const snap = x => ({ L: [...L], c, p: i, ...x });
    at('head', `맨 앞의 ${NAME[0]}에서 시작합니다.`, snap({ now: 0 }));
    for (let k = 1; k <= i; k++) { c++; at('next', `${NAME[k - 1]}에 적힌 주소를 따라 ${NAME[k]}로 갑니다.`, snap({ now: k })); }
    if (S.mode === 'find') return at('found', `${c}번 따라가서 ${i}번 노드 ${NAME[i]}에 왔습니다.`, snap({ now: i, end: true }));
    if (S.mode === 'insert') {
      const nx = NAME[i + 1];
      at('link', nx ? `새 노드 X의 다음을 ${nx}로 적습니다.` : `${NAME[i]}가 마지막이라서 X의 다음은 없습니다.`, snap({ now: i, x: 1 }));
      at('join', `${NAME[i]}의 다음을 X로 바꿉니다. 다른 노드는 그대로입니다.`, snap({ now: i, x: 2, end: true, order: [...L.slice(0, i + 1), 9, ...L.slice(i + 1)] }));
    } else {
      at('old', `지울 노드는 ${NAME[i]}의 다음인 ${NAME[i + 1]}입니다.`, snap({ now: i, del: 1 }));
      at('skip', `${NAME[i]}의 다음을 ${NAME[i + 2] ? `${NAME[i + 2]}로` : '없음으로'} 바꿉니다. ${NAME[i + 1]}가 빠졌습니다.`, snap({ now: i, del: 2, end: true, order: L.filter(k => k !== i + 1) }));
    }
  },
  draw(p, f) {
    const X = k => .2 + k * 2, Y = 1.5, gone = f.del === 2 ? f.p + 1 : -1;
    const arrow = (a, b, o) => p.arrow([X(a) + 1.42, Y + .5], [X(b) + .02, Y + .5], o);
    for (let k = 0; k < 6; k++) {
      const on = k === gone ? 'bad' : k === f.now ? (f.end && f.L.length && !f.x && !f.del ? 'r' : 'a') : f.del === 1 && k === f.p + 1 ? 'bad' : '';
      p.cell(X(k), Y, NAME[k], { w: 1, on, size: .44, dim: k === gone }); p.box(X(k) + .95, Y + .05, .5, .9, { on: on === 'bad' ? '' : on }); p.dot(X(k) + 1.2, Y + .5, .08, { col: 'muted' }); p.text(X(k) + .72, Y - .28, k, { col: 'muted', size: .24, weight: 400 });
      if (k < 5 && !(f.x === 2 && k === f.p) && !(f.del === 2 && k === f.p)) arrow(k, k + 1, { col: k < f.now ? 'a' : 'muted', w: k < f.now ? 3 : 2 });
    }
    if (f.x) { const x = Math.min(X(f.p) + 1.1, 10.4); p.cell(x, 3, 'X', { on: 'b', size: .44 }); p.box(x + .95, 3.05, .5, .9, { on: 'b' }); if (f.p < 5) p.arrow([x + 1.2, 3.1], [X(f.p + 1) + .5, Y + 1.02], { col: 'b' }); if (f.x === 2) p.arrow([X(f.p) + 1.2, Y + .98], [x + .3, 2.98], { col: 'b' }); }
    if (f.del === 2 && f.p + 2 < 6) p.arrow([X(f.p) + 1.2, Y + 1.02], [X(f.p + 2) + .4, Y + 1.02], { col: 'b' });
    p.text(.2, 4.5, '메모리에 놓인 자리', { align: 'left', col: 'muted', size: .26 });
    for (let s = 0; s < 12; s++) { const k = SLOT.indexOf(s), v = s === NEW && f.x ? 'X' : k >= 0 && k !== gone ? NAME[k] : ''; p.cell(.1 + s, 4.8, v, { on: v === 'X' ? 'b' : v && k === f.now ? 'a' : '', dash: v ? undefined : [4, 4], size: .36, dim: true }); }
  },
  paint(S, x, y, first) { const k = Math.floor((x - .2) / 2); if (first && y > 1 && y < 2.8 && k >= 0 && k < 6) S.i = k; },
  calc: (S, f) => `<div class="big">${f.end ? (S.mode === 'find' ? `${NAME[f.p]}를 찾았습니다` : '연결을 바꾸었습니다') : `지금 ${NAME[f.now]}`}</div>${row('따라간 횟수', `${f.c}번`)}${row('옮긴 노드', '0개')}<p>${(f.order ?? f.L).map(k => k === 9 ? 'X' : NAME[k]).join(' → ')}</p>`,
  story: [
    { h: '다음을 적어 두기', t: '노드는 값과 다음 노드의 주소를 함께 들고 있습니다. 메모리에는 흩어져 있어도 주소를 따라가면 차례로 이어집니다.', to: { mode: 'find', i: 5, go: 0 }, then: { go: 'end' }, ms: 3200 },
    { h: '번호로 바로 못 읽기', t: '세 번째 노드를 보려면 앞에서부터 세 번 따라갑니다. 배열처럼 주소를 계산할 수 없습니다.', to: { mode: 'find', i: 3, go: 0 }, then: { go: 'end' }, ms: 2400 },
    { h: '넣기', t: '새 노드에 다음을 적고, 앞 노드의 다음을 새 노드로 바꿉니다. 뒤의 노드는 하나도 옮기지 않습니다.', to: { mode: 'insert', i: 2, go: 'next:2' }, then: { go: 'end' }, ms: 2200 },
    { h: '지우기', t: '앞 노드의 다음을 하나 건너뛰게 바꾸면 빠집니다. 그래서 지울 노드의 앞을 알아야 합니다.', to: { mode: 'remove', i: 2, go: 'next:2' }, then: { go: 'end' }, ms: 2200 },
  ],
  why: [
    ['배열이 더 빠를 때가 많은 이유', '노드가 흩어져 있으면 CPU가 다음 것을 미리 읽어 두지 못합니다. 처음부터 끝까지 도는 일은 배열이 훨씬 빠릅니다.'],
    ['순서를 바꾸면 안 되는 두 줄', '앞 노드의 다음을 먼저 바꾸면 뒤쪽 노드의 주소를 잃어버립니다. 새 노드에 먼저 적어 둡니다.'],
  ],
  uses: [['빈자리 목록', '쓰지 않는 칸끼리 이어 두고 앞에서 하나씩 꺼냅니다.'], ['최근에 쓴 순서', '쓴 것을 맨 앞으로 옮기는 일이 잦을 때 씁니다.'], ['가운데를 자주 고치는 목록', '이미 그 노드를 알고 있으면 바로 넣고 지웁니다.']],
  mistakes: ['번호로 자주 찾는 자료에 씁니다. 찾을 때마다 앞에서부터 따라갑니다.', '지운 노드의 다음을 읽습니다. 다음으로 갈 주소를 먼저 적어 두고 지웁니다.', '마지막 노드의 다음이 없다는 것을 확인하지 않습니다.'],
  missions: [
    { t: '다섯 번 따라가서 찾기', c: (S, f) => S.mode === 'find' && f.end && f.c === 5 },
    { t: '한 번도 따라가지 않고 노드 넣기', c: (S, f) => S.mode === 'insert' && f.end && !f.c },
    { t: '마지막 노드 F 지우기', c: (S, f) => S.mode === 'remove' && f.end && f.p === 4 },
  ],
  quiz: [
    () => ({ q: '연결 리스트에서 50번 노드를 읽으려면?', o: ['앞에서부터 50번 따라간다', '주소를 계산해서 바로 읽는다', '정렬한 다음 읽는다', '맨 뒤에서 읽는다'], a: 0, why: '다음 주소는 바로 앞 노드에만 적혀 있습니다.' }),
    () => ({ q: '앞 노드를 알고 있을 때 가운데에 넣으면 옮기는 노드의 수는?', o: ['0개', '1개', '뒤에 있는 만큼', '모두'], a: 0, why: '연결 두 개만 바꾸고 노드는 그대로 둡니다.' }),
    () => ({ q: '모든 적을 매 프레임 한 번씩 돌 때 대개 더 빠른 것은?', o: ['배열', '연결 리스트', '언제나 같다', '적의 이름에 따라 다르다'], a: 0, why: '이어진 칸은 CPU가 미리 읽어 두기 쉽습니다.' }),
    () => { const i = rnd(3, 40); return { q: `맨 앞이 0번입니다. ${i}번 노드까지 가려면 몇 번 따라갈까요?`, n: i, tol: .01, why: `0번에서 시작해서 한 번에 한 노드씩 갑니다.` }; },
    () => { const n = rnd(10, 90), i = rnd(0, n - 2); return { q: `원소가 ${n}개입니다. ${i}번 바로 뒤에 하나를 넣을 때, 배열이라면 몇 개를 뒤로 밀까요?`, n: n - 1 - i, tol: .01, why: `뒤에 있는 ${n} - 1 - ${i} = ${n - 1 - i}개를 밉니다. 연결 리스트는 0개입니다.` }; },
  ],
});
