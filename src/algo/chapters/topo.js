// 예제. 스킬 트리에서 배울 순서. 남은 조건이 0인 것부터 배운다.
import { algo, row } from '../algo.js';
import { node, link, dragger, pairs } from '../nodes.js';
import { rnd } from '../../lab/engine.js';

const NAME = ['불씨', '냉기', '화염구', '빙결', '폭발', '증기', '유성'], AT = [[1, 1.4], [1, 4.4], [3.6, 1.4], [3.6, 4.4], [6.2, .9], [6.2, 3.4], [8.6, 2.1]], BASE = '02 13 24 25 35 46 56', LOOP = '02 13 24 25 35 46 56 62', drag = dragger(AT, 'e', false);

export default algo({
  id: 'topo',
  short: '스킬 트리',
  title: '스킬 트리에서 배울 순서 정하기',
  lead: '먼저 배워야 하는 스킬을 한쪽 길로 적어 두고, 조건이 모두 풀린 것부터 차례로 배웁니다. 이 방법을 위상 정렬이라고 합니다.',
  acts: [['처음 트리', S => { S.e = BASE; }], ['서로 기다리게 하기', S => { S.e = LOOP; }]],
  state: { e: BASE },
  hint: '스킬에서 스킬로 끌면 조건을 잇거나 끊습니다',
  size: [9.8, 7],
  run(S, at) {
    const E = pairs(S.e), need = NAME.map((_, i) => E.filter(e => e[1] === i).length), q = [], out = [], cut = []; const snap = x => ({ need: [...need], q: [...q], out: [...out], cut: [...cut], ...x });
    at('count', '스킬마다 먼저 배워야 하는 것이 몇 개인지 셉니다.', snap());
    need.forEach((n, i) => { if (!n) q.push(i); }); at('ready', q.length ? `조건이 없는 ${q.map(i => NAME[i]).join(', ')}부터 배울 수 있습니다.` : '조건이 없는 스킬이 없습니다.', snap());
    while (q.length) {
      const now = q.shift(); out.push(now); at('learn', `${NAME[now]} 배우기. ${out.length}번째입니다.`, snap({ now }));
      E.forEach(([a, b], k) => { if (a !== now) return; need[b]--; cut.push(k); if (!need[b]) q.push(b); at('open', need[b] ? `${NAME[b]}에 남은 조건은 ${need[b]}개입니다.` : `${NAME[b]}의 조건이 모두 풀렸습니다. 배울 수 있는 목록에 넣습니다.`, snap({ now, to: b })); });
    }
    at('done', out.length === NAME.length ? '모든 스킬을 배울 순서가 나왔습니다.' : `${NAME.length - out.length}개를 배우지 못합니다. 서로를 기다리는 조건이 있습니다.`, snap({ end: true, bad: out.length < NAME.length }));
  },
  draw(p, f, { S }) {
    pairs(S.e).forEach(([a, b], k) => { const hot = a === f.now && b === f.to; link(p, AT[a], AT[b], { r: .6, to: true, col: hot ? 'a' : f.cut.includes(k) ? 'r' : f.bad ? 'bad' : 'muted', w: hot ? 4 : 2.5 }); });
    AT.forEach((q, i) => { const got = f.out.includes(i); node(p, q, NAME[i], { r: .6, size: .3, on: i === f.now && !f.end ? 'a' : got ? 'r' : f.q.includes(i) ? 'b' : f.bad ? 'bad' : '' }); p.text(q[0], q[1] + .88, got ? `${f.out.indexOf(i) + 1}번째` : `남은 조건 ${f.need[i]}`, { size: .26, col: got ? 'r' : 'muted', halo: true }); });
    p.text(.3, 6.35, '배운 순서', { size: .26, col: 'muted', align: 'left' }); f.out.forEach((i, k) => p.cell(1.9 + k * 1.1, 5.95, NAME[i], { w: 1.1, h: .8, on: 'r', size: .28 }));
  },
  paint(S, x, y, first) { drag(S, x, y, first); },
  calc: (S, f) => `<div class="big">${f.bad ? '끝까지 배울 수 없습니다' : `${f.out.length} / ${NAME.length}개 배움`}</div>${row('지금 배울 수 있는 것', f.q.map(i => NAME[i]).join(', ') || '없음')}${row('조건의 수', pairs(S.e).length)}`,
  story: [
    { h: '남은 조건 세기', t: '앞에서 본 한쪽 길로 된 그래프입니다. 화살표는 먼저 배울 것에서 나중에 배울 것으로 갑니다. 들어오는 화살표의 수가 남은 조건입니다.', to: { e: BASE, go: 0 }, then: { go: 'ready' }, ms: 1200 },
    { h: '조건이 없는 것부터', t: '남은 조건이 0인 스킬을 큐에 담습니다. 하나를 배우면 거기에서 나간 화살표를 지우고, 이어진 스킬의 남은 조건을 1씩 줄입니다.', to: { e: BASE, go: 'ready' }, then: { go: 'open:2' }, ms: 2800 },
    { h: '차례로 풀리기', t: '0이 된 스킬을 다시 담습니다. 큐가 빌 때까지 하면 조건을 어기지 않는 순서가 나옵니다.', to: { e: BASE, go: 'open:2' }, then: { go: 'end' }, ms: 5200 },
    { h: '서로 기다리는 조건', t: '유성을 배워야 화염구를 배울 수 있게 잘못 적었습니다. 둘이 서로를 기다려서 영영 0이 되지 않습니다. 배운 수가 모자라면 자료가 잘못된 것입니다.', to: { e: LOOP, go: 0 }, then: { go: 'end' }, ms: 3600 },
  ],
  why: [
    ['순서는 하나가 아님', '조건이 없는 스킬이 둘이면 어느 것을 먼저 배워도 됩니다. 담는 자료를 바꾸면 다른 순서가 나오지만 모두 맞습니다.'],
    ['자료를 확인하는 데 쓰기', '게임을 실행하기 전에 이 검사를 돌리면 배울 수 없는 스킬이나 깰 수 없는 퀘스트를 미리 찾습니다.'],
  ],
  uses: [['퀘스트', '앞 퀘스트를 끝내야 열리는 퀘스트의 순서를 정합니다.'], ['시스템 준비', '저장 시스템을 먼저 켜고 인벤토리를 켭니다.'], ['제작', '재료부터 만들고 완성품을 만듭니다.'], ['에셋 불러오기', '재질보다 텍스처를 먼저 불러옵니다.']],
  mistakes: ['서로 기다리는 조건을 확인하지 않습니다. 기다리다가 멈춥니다.', '조건 하나만 풀려도 배울 수 있게 합니다. 남은 수가 0인지 봅니다.', '조건을 거꾸로 적습니다. 화살표의 방향을 한 가지로 정해 둡니다.'],
  missions: [
    { t: '유성을 세 번째 안에 배우기', c: (S, f) => { const i = f.out.indexOf(6); return f.end && i >= 0 && i < 3; } },
    { t: '한 스킬에 조건 세 개를 걸고 모두 배우기', c: (S, f) => f.end && !f.bad && NAME.some((_, i) => pairs(S.e).filter(e => e[1] === i).length >= 3) },
    { t: '하나도 배울 수 없게 만들기', c: (S, f) => f.end && !f.out.length },
  ],
  quiz: [
    () => ({ q: '위상 정렬에서 가장 먼저 고를 수 있는 것은?', o: ['남은 조건이 0인 것', '이름이 가장 짧은 것', '나가는 화살표가 없는 것', '조건이 가장 많은 것'], a: 0, why: '먼저 해야 할 일이 없는 것부터 합니다.' }),
    () => ({ q: '큐가 비었는데 배우지 못한 스킬이 남았습니다. 이유는?', o: ['서로를 기다리는 조건이 있다', '큐가 너무 작다', '스킬이 너무 많다', '조건이 하나도 없다'], a: 0, why: '한 바퀴 돌아오는 조건은 남은 수가 0이 되지 않습니다.' }),
    () => ({ q: '스킬 하나를 배운 다음 할 일은?', o: ['이어진 스킬의 남은 조건을 1 줄인다', '모든 스킬의 조건을 0으로 만든다', '조건을 다시 처음부터 센다', '배운 스킬을 다시 담는다'], a: 0, why: '그 스킬을 기다리던 것만 조건이 하나 풀립니다.' }),
    () => { const a = rnd(2, 5), b = rnd(1, 4), c = rnd(1, a + b - 1); return { q: `어떤 스킬에 조건이 ${a + b}개 있습니다. 그 가운데 ${c}개를 배웠습니다. 남은 조건은?`, n: a + b - c, tol: .01, why: `${a + b} - ${c} = ${a + b - c}입니다.` }; },
    () => { const n = rnd(3, 12); return { q: `스킬 ${n}개가 한 줄로 이어져 있습니다. 배울 수 있는 순서는 모두 몇 가지일까요?`, n: 1, tol: .01, why: '앞의 것을 배워야 다음 하나가 풀리므로 한 가지뿐입니다.' }; },
  ],
});
