// 트리. 부모와 자식으로 이어진 자료를 빠짐없이 도는 방법.
import { algo, row } from '../algo.js';
import { node, link, hit } from '../nodes.js';
import { rnd } from '../../lab/engine.js';

const NAME = ['몸', '머리', '오른팔', '왼팔', '투구', '오른손', '왼손', '검'], KIDS = [[1, 2, 3], [4], [5], [6], [], [7], [], []], AT = [[4.6, .7], [2, 2.3], [4.6, 2.3], [7.2, 2.3], [2, 3.9], [4.6, 3.9], [7.2, 3.9], [4.6, 5.5]];
const depth = i => { const p = KIDS.findIndex(k => k.includes(i)); return p < 0 ? 0 : depth(p) + 1; }, size = i => 1 + KIDS[i].reduce((s, k) => s + size(k), 0);

export default algo({
  id: 'tree',
  short: '트리',
  title: '트리와 도는 순서',
  lead: '하나의 뿌리에서 자식으로 갈라지는 자료입니다. 부모는 하나뿐이고 자식은 여럿일 수 있습니다. 자식도 작은 트리라서 재귀로 돕니다.',
  modes: [['pre', '부모 먼저'], ['post', '자식 먼저']],
  state: { root: 0 },
  hint: '노드를 누르면 거기에서부터 돕니다',
  size: [9.2, 7.6],
  run(S, at) {
    const out = [], path = []; const snap = x => ({ out: [...out], path: [...path], ...x }), pre = S.mode === 'pre';
    at(pre ? 'start' : 'pstart', `${NAME[S.root]}에서 시작합니다.`, snap());
    const go = i => {
      path.push(i); if (pre) { out.push(i); at('pre', `${NAME[i]}을 봅니다.`.replace(/(머리)을/, '$1를').replace(/(투구)을/, '$1를'), snap({ now: i })); }
      for (const k of KIDS[i]) { at(pre ? 'down' : 'pdown', `${NAME[i]}의 자식인 ${NAME[k]}${/(머리|투구|팔)$/.test(NAME[k]) ? '로' : '으로'} 내려갑니다.`, snap({ now: i, to: k })); go(k); }
      if (!pre) { out.push(i); at('post', `자식을 모두 보았으니 ${NAME[i]}${/[머투]/.test(NAME[i][0]) ? '를' : '을'} 봅니다.`, snap({ now: i })); }
      path.pop();
    };
    go(S.root); at(pre ? 'start' : 'pstart', `노드 ${out.length}개를 한 번씩 보았습니다.`, snap({ end: true }));
  },
  draw(p, f) {
    KIDS.forEach((L, i) => L.forEach(k => { const hot = i === f.now && k === f.to, on = f.path.includes(i) && f.path.includes(k); link(p, AT[i], AT[k], { r: .58, col: hot || on ? 'a' : 'muted', w: hot ? 4 : on ? 3 : 1.5, a: 1 }); }));
    AT.forEach((q, i) => { node(p, q, NAME[i], { r: .58, size: .32, on: i === f.now && !f.end ? 'a' : f.out.includes(i) ? 'r' : f.path.includes(i) ? 'b' : '' }); const n = f.out.indexOf(i); if (n >= 0) p.text(q[0] + .85, q[1] - .4, n + 1, { col: 'r', size: .32, halo: true }); });
    for (let d = 0; d < 4; d++) p.text(.2, AT[[0, 1, 4, 7][d]][1], `깊이 ${d}`, { col: 'muted', size: .24, align: 'left', weight: 400 });
    p.text(4.6, 7, f.out.map(i => NAME[i]).join(', ') || '아직 본 것이 없습니다', { size: .3, col: 'muted', max: 9 });
  },
  paint(S, x, y, first) { const i = hit(AT, x, y, .75); if (first && i >= 0) S.root = i; },
  calc: (S, f) => `<div class="big">${f.out.length}개를 봄</div>${row('시작한 노드', NAME[S.root])}${row('지금 깊이', f.now === undefined ? '없음' : depth(f.now))}${row('여기서부터 노드의 수', size(S.root))}`,
  story: [
    { h: '뿌리, 부모, 자식', t: '맨 위의 노드를 뿌리라고 합니다. 선으로 이어진 위쪽이 부모, 아래쪽이 자식입니다. 캐릭터의 뼈대도 몸에서 갈라지는 트리입니다.', to: { mode: 'pre', root: 0, go: 0 } },
    { h: '부모를 먼저 보기', t: '부모를 보고, 자식마다 같은 일을 합니다. 한 자식의 아래쪽을 끝까지 본 다음에 옆 자식으로 갑니다.', to: { mode: 'pre', root: 0, go: 0 }, then: { go: 'end' }, ms: 5200 },
    { h: '자식을 먼저 보기', t: '자식을 모두 본 뒤에 부모를 봅니다. 자식의 결과를 모아야 하는 일에 씁니다. 가방의 무게나 폴더의 크기가 그렇습니다.', to: { mode: 'post', root: 0, go: 0 }, then: { go: 'end' }, ms: 5200 },
    { h: '트리 안의 트리', t: '아무 노드나 골라도 그 아래는 또 하나의 트리입니다. 오른팔을 고르면 손과 검까지 함께 다룰 수 있습니다.', to: { mode: 'pre', root: 2, go: 0 }, then: { go: 'end' }, ms: 2800 },
  ],
  why: [
    ['순서를 고르는 기준', '부모의 값이 자식에게 필요하면 부모를 먼저 봅니다. 자식의 값이 부모에게 필요하면 자식을 먼저 봅니다.'],
    ['지울 때의 순서', '부모를 먼저 지우면 자식으로 가는 길이 없어집니다. 자식부터 지웁니다.'],
  ],
  uses: [['캐릭터 뼈대', '몸이 움직이면 팔과 손이 따라갑니다.'], ['UI', '창 안에 패널이 있고 패널 안에 단추가 있습니다.'], ['행동 트리', '위에서부터 할 수 있는 행동을 고릅니다.'], ['월드', '레벨 안에 액터가 있고 액터 안에 컴포넌트가 있습니다.']],
  mistakes: ['자식이 자기 조상을 가리키게 만듭니다. 돌 때 끝나지 않습니다.', '부모를 옮기고 자식의 위치를 다시 계산하지 않습니다.', '한 노드에 부모를 둘 둡니다. 그러면 트리가 아니고, 두 번 보게 됩니다.'],
  missions: [
    { t: '노드 세 개만 보고 끝내기', c: (S, f) => f.end && f.out.length === 3 },
    { t: '몸을 맨 마지막에 보기', c: (S, f) => f.end && f.out.length === 8 && f.out.at(-1) === 0 },
    { t: '검을 가장 먼저 보기', c: (S, f) => f.end && f.out[0] === 7 },
  ],
  quiz: [
    () => ({ q: '트리에서 노드 하나가 가질 수 있는 부모의 수는?', o: ['많아야 하나', '둘', '자식의 수만큼', '제한이 없다'], a: 0, why: '뿌리는 부모가 없고 나머지는 하나씩 있습니다.' }),
    () => ({ q: '폴더마다 안에 든 파일 크기를 모두 더하려면 어떤 순서로 돌까요?', o: ['자식 먼저', '부모 먼저', '이름 순서', '아무 순서나'], a: 0, why: '안에 든 폴더의 크기를 알아야 더할 수 있습니다.' }),
    () => ({ q: '부모의 위치로 자식의 위치를 구할 때 알맞은 순서는?', o: ['부모 먼저', '자식 먼저', '깊은 것부터', '아무 순서나'], a: 0, why: '부모의 위치가 정해져야 자식을 계산합니다.' }),
    () => { const n = rnd(5, 40); return { q: `노드가 ${n}개인 트리에서 부모와 자식을 잇는 선은 몇 개일까요?`, n: n - 1, tol: .01, why: `뿌리를 뺀 노드마다 부모로 가는 선이 하나씩 있습니다.` }; },
    () => { const k = rnd(2, 4), d = rnd(2, 3), n = k ** d; return { q: `노드마다 자식이 ${k}개씩 있습니다. 뿌리의 깊이가 0일 때 깊이 ${d}에 있는 노드는 몇 개일까요?`, n, tol: .01, why: `한 층 내려갈 때마다 ${k}배가 되어 ${n}개입니다.` }; },
  ],
});
