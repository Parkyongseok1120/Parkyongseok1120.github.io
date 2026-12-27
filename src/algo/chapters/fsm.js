// 상태 머신. 플레이어와의 거리만 보고 적의 상태를 바꾼다. 들어가는 거리와 나오는 거리를 다르게 두는 이유을 본다.
import { algo, row } from '../algo.js';
import { rnd } from '../../lab/engine.js';

const SEE = 6, HIT = 2, T = 40, NAME = { idle: '대기', chase: '추적', attack: '공격' }, COL = { idle: 'muted', chase: 'b', attack: 'bad' };
const WAY = { near: i => i < 20 ? 10 - i * .45 : 1.45 + (i - 20) * .45, edge: i => 6 + (i < 3 ? 1.2 - i * .4 : i % 4 < 2 ? -.4 : .5) };
const next = (s, d, lose) => s === 'idle' ? (d < SEE ? ['chase', 'see'] : [s, 'stay']) : s === 'chase' ? (d < HIT ? ['attack', 'near'] : d > lose ? ['idle', 'lose'] : [s, 'stay']) : d > HIT ? ['chase', 'far'] : [s, 'stay'];

export default algo({
  id: 'fsm',
  short: '상태 머신',
  title: '상태 머신으로 적 움직이기',
  lead: '적은 한 번에 한 가지 상태에만 있습니다. 지금 상태에서 갈 수 있는 곳만 정해 두면 복잡한 행동도 하나씩 따라갈 수 있습니다.',
  modes: [['near', '다가왔다 멀어지기'], ['edge', '경계에서 서성이기']],
  params: [['lose', '포기하는 거리', 6, 11, .5, 'm']],
  state: { lose: 8 },
  hint: '포기하는 거리를 바꾸면 상태가 바뀌는 횟수가 달라집니다',
  size: [11, 8.6],
  pace: 220,
  run(S, at) {
    let s = 'idle', c = 0; const log = [];
    for (let i = 0; i <= T; i++) {
      const d = +WAY[S.mode](i).toFixed(2), [n, tag] = next(s, d, S.lose), old = s; if (n !== s) c++; s = n; log.push(s);
      at(tag, tag === 'stay' ? `거리 ${d.toFixed(1)}m, ${NAME[s]} 상태를 이어 갑니다.` : `거리 ${d.toFixed(1)}m, ${NAME[old]}에서 ${NAME[s]}${s === 'idle' ? '로' : '으로'} 바뀝니다.`, { s, old, d, c, tag, log: [...log] });
    }
  },
  draw(p, f, { S, next: nx, t }) {
    const P = { idle: [1.7, 1.6], chase: [5.5, 1.6], attack: [9.3, 1.6] }, arc = (a, b, y, tag, txt) => { const x0 = P[a][0] + (P[b][0] > P[a][0] ? 1 : -1) * .85, x1 = P[b][0] - (P[b][0] > P[a][0] ? 1 : -1) * .85, on = f.tag === tag; p.arrow([x0, y], [x1, y], { col: on ? 'a' : 'muted', w: on ? 5 : 2 }); p.text((x0 + x1) / 2, y + (y < 1.6 ? -.32 : .36), txt, { size: .3, col: on ? 'a' : 'muted' }); };
    arc('idle', 'chase', 1.2, 'see', `${SEE}m 안`); arc('chase', 'idle', 2, 'lose', `${S.lose}m 밖`); arc('chase', 'attack', 1.2, 'near', `${HIT}m 안`); arc('attack', 'chase', 2, 'far', `${HIT}m 밖`);
    for (const k in P) { const on = f.s === k; p.ring(...P[k], .8, { col: on ? 'a' : 'grid2', w: on ? 4 : 2, fill: on ? .28 : .04 }); p.text(...P[k], NAME[k], { size: .4, col: on ? 'ink' : 'muted' }); }
    const X = d => 1 + d * .86, y = 4.7, d = nx ? f.d + (nx.d - f.d) * t : f.d;
    p.line([[X(0), y], [X(11.2), y]], { col: 'grid2', w: 3 });
    for (const [r, col, txt, dy] of [[HIT, 'bad', `${HIT}m`, .45], [SEE, 'b', `쫓기 ${SEE}m`, S.lose - SEE < 1.6 ? .95 : .45], [S.lose, 'muted', `포기 ${S.lose}m`, .45]]) { p.line([[X(r), y - .35], [X(r), y + .15]], { col, w: 2.5 }); p.text(X(r), y + dy, txt, { size: .28, col }); }
    p.dot(X(0), y, .3, { col: COL[f.s] === 'muted' ? 'ink' : COL[f.s], ring: true }); p.text(X(0), y - .6, '적', { size: .32 }); p.dot(X(d), y, .26, { col: 'r', ring: true }); p.text(X(d), y - .6, '플레이어', { size: .32, col: 'r', halo: true });
    const w = 10 / (T + 1); p.text(.5, 6.15, '지나온 상태', { align: 'left', size: .28, col: 'muted' });
    f.log.forEach((s, i) => { const h = { idle: .35, chase: .8, attack: 1.25 }[s]; p.box(.5 + i * w, 8 - h, w * .86, h, { on: s === 'idle' ? '' : COL[s], lw: 1 }); });
    p.line([[.5, 8.05], [10.5, 8.05]], { col: 'grid2', w: 1.5 });
  },
  calc: (S, f, all) => `<div class="big">${NAME[f.s]}</div>${row('거리', `${f.d.toFixed(1)}m`)}${row('바뀐 횟수', `${f.c}번`)}${row('끝까지 바뀐 횟수', `${all.at(-1).c}번`)}`,
  predict: { q: '플레이어가 6m 근처에서 왔다 갔다 합니다. 쫓기 시작하는 거리와 포기하는 거리가 모두 6m이면?', o: ['상태가 계속 바뀐다', '한 번만 바뀐다'], a: 0, why: '6m를 넘나들 때마다 대기와 추적을 오갑니다. 포기하는 거리를 넉넉히 두면 멈춥니다.', to: { mode: 'edge', lose: 6, go: 0 } },
  story: [
    { h: '한 번에 한 상태', t: '적은 대기, 추적, 공격 가운데 하나입니다. 화살표는 그 상태에서 갈 수 있는 곳과 조건입니다.', to: { mode: 'near', lose: 8, go: 0 } },
    { h: '다가올 때', t: '6m 안으로 들어오면 쫓고 2m 안이면 공격합니다. 대기에서 바로 공격으로 가는 화살표는 없습니다.', to: { mode: 'near', lose: 8, go: 0 }, then: { go: 'near' }, ms: 3400 },
    { h: '멀어질 때', t: '공격하던 적은 2m를 벗어나면 다시 쫓고, 8m를 벗어나면 포기합니다.', to: { mode: 'near', lose: 8, go: 'near' }, then: { go: 'end' }, ms: 4200 },
    { h: '떨리는 경계', t: '쫓는 거리와 포기하는 거리가 같으면 경계에서 상태가 계속 바뀝니다. 애니메이션도 그때마다 끊깁니다.', to: { mode: 'edge', lose: 6, go: 0 }, then: { go: 'end' }, ms: 5200 },
    { h: '거리를 다르게 두기', t: '포기하는 거리를 8m로 늘리면 한 번 쫓기 시작한 뒤 바뀌지 않습니다. 들어가는 조건과 나오는 조건을 다르게 두는 것을 히스테리시스라고 부릅니다.', to: { mode: 'edge', lose: 8, go: 0 }, then: { go: 'end' }, ms: 5200 },
  ],
  why: [
    ['bool 여러 개로 만들면', '추적 중, 공격 중을 bool로 두면 둘 다 참인 경우가 생깁니다. 상태 하나로 두면 그런 경우가 아예 없습니다.'],
    ['들어갈 때와 나갈 때', '애니메이션을 틀고 끄는 일은 상태가 바뀌는 순간에 한 번만 합니다. 상태를 바꾸는 함수를 하나로 모으면 빠뜨리지 않습니다.'],
    ['상태가 많아지면', '상태가 늘면 화살표가 급하게 늘어납니다. 그때는 상태를 묶어 층을 나누거나 비헤이비어 트리를 씁니다.'],
  ],
  uses: [['적 AI', '대기, 추적, 공격, 복귀를 나눕니다.'], ['애니메이션', '걷기, 뛰기, 점프를 오가는 조건을 정합니다.'], ['게임 진행', '준비, 진행, 결과 화면을 나눕니다.']],
  mistakes: ['쫓는 거리와 포기하는 거리를 똑같이 둡니다. 경계에서 떨립니다.', '아무 상태에서나 바로 다른 상태로 바꿉니다. 갈 수 있는 곳을 지금 상태에서 정합니다.', '나갈 때 할 일을 잊습니다. 공격 상태에서 켠 무기 판정이 꺼지지 않고 남습니다.'],
  missions: [
    { t: '서성이는 플레이어에게 상태가 한 번만 바뀌게 하기', c: (S, f, all) => S.mode === 'edge' && all.at(-1) === f && f.c === 1 },
    { t: '상태가 열 번 넘게 바뀌게 만들기', c: (S, f) => f.c > 10 },
    { t: '플레이어가 멀어져도 끝까지 포기하지 않게 하기', c: (S, f, all) => S.mode === 'near' && all.at(-1) === f && f.s === 'chase' },
  ],
  quiz: [
    () => ({ q: '쫓기 시작하는 거리보다 포기하는 거리를 크게 두는 이유는?', o: ['경계에서 상태가 계속 바뀌는 것을 막으려고', '적이 더 빨리 달리게 하려고', '메모리를 줄이려고', '공격 범위를 넓히려고'], a: 0, why: '두 거리 사이에서는 지금 상태를 이어 가므로 떨리지 않습니다.' }),
    () => ({ q: '추적 상태에 들어갈 때 달리기 애니메이션을 트는 알맞은 때는?', o: ['상태가 바뀌는 순간 한 번', '추적 중인 매 프레임', '대기 상태인 매 프레임', '공격이 끝난 뒤'], a: 0, why: '매 프레임 틀면 애니메이션이 계속 처음부터 시작합니다.' }),
    () => ({ q: '상태를 enum 하나로 두면 좋은 점은?', o: ['두 상태가 함께 참인 경우가 없다', '실행이 병렬로 된다', '상태가 저절로 저장된다', '조건이 필요 없다'], a: 0, why: '값이 하나라서 언제나 한 상태에만 있습니다.' }),
    () => ({ q: '이 장의 적이 대기 상태일 때 플레이어가 갑자기 1m 앞에 나타났습니다. 다음 상태는?', o: ['추적', '공격', '대기', '정해지지 않는다'], a: 0, why: '대기에서 갈 수 있는 곳은 추적뿐입니다. 공격은 그다음 계산에서 시작합니다.' }),
    () => { const n = rnd(3, 8); return { q: `상태가 ${n}개이고 모든 상태에서 다른 모든 상태로 갈 수 있습니다. 화살표는 몇 개일까요?`, n: n * (n - 1), tol: .01, why: `상태마다 ${n - 1}개씩 나가므로 ${n} × ${n - 1} = ${n * (n - 1)}개입니다.` }; },
    () => { const n = rnd(2, 7); return { q: `켜고 끄는 bool ${n}개로 상태를 나타내면 나올 수 있는 조합은 몇 가지일까요?`, n: 2 ** n, tol: .01, why: `2를 ${n}번 곱해서 ${2 ** n}가지입니다. 이 가운데 대부분은 있어서는 안 되는 조합입니다.` }; },
  ],
});
