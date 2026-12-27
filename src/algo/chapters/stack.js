// 스택과 큐. 넣는 곳은 같고 꺼내는 쪽만 다르다.
import { algo, row, slide } from '../algo.js';
import { rnd } from '../../lab/engine.js';

const CAP = 6, put = c => S => { if (S.ops.length < 60) S.ops += c; };

export default algo({
  id: 'stack',
  short: '스택과 큐',
  title: '스택과 큐',
  lead: '둘 다 맨 뒤에 넣습니다. 스택은 맨 뒤에서, 큐는 맨 앞에서 꺼냅니다. 꺼내는 쪽 하나로 나오는 순서가 거꾸로 됩니다.',
  modes: [['stack', '스택'], ['queue', '큐']],
  acts: [['넣기', put('+'), true], ['꺼내기', put('-'), true], ['비우기', S => { S.ops = ''; }]],
  state: { ops: '+++' },
  hint: '넣기와 꺼내기를 눌러 순서를 봅니다',
  size: [8.4, 5.6],
  run(S, at) {
    const st = S.mode === 'stack', A = [], out = []; let n = 0, c = 0; const snap = x => ({ A: [...A], out: [...out], c, ...x });
    at(st ? 'push' : 'in', st ? '빈 스택입니다.' : '빈 큐입니다.', snap());
    for (const o of S.ops) {
      if (o === '+') { n++; if (A.length === CAP) { at(st ? 'push' : 'in', `그림에 자리가 없어서 ${n}은 넣지 않습니다.`, snap()); continue; } A.push({ id: n }); at(st ? 'push' : 'in', `${n}을 맨 뒤에 넣습니다.`, snap({ add: A.length - 1 })); }
      else if (!A.length) at(st ? 'top' : 'front', '비어 있어서 꺼낼 것이 없습니다.', snap());
      else {
        const i = st ? A.length - 1 : 0, v = A[i].id; at(st ? 'top' : 'front', `${st ? '맨 뒤' : '맨 앞'}의 ${v}을 꺼냅니다.`, snap({ i }));
        A.splice(i, 1); out.push(v); if (!st) c += A.length; at(st ? 'cut' : 'shift', st ? '맨 뒤의 칸을 없앱니다. 다른 것은 그대로입니다.' : A.length ? `남은 ${A.length}개를 한 칸씩 당깁니다.` : '큐가 비었습니다.', snap());
      }
    }
  },
  draw(p, f, { S, next, t }) {
    p.text(1.2, .5, '맨 앞', { col: 'muted', size: .28 }); p.text(6.7, .5, '맨 뒤', { col: 'muted', size: .28 });
    for (let i = 0; i < CAP; i++) { p.box(.75 + i * 1.1, .95, 1, 1.1, { dash: [4, 4] }); p.text(1.25 + i * 1.1, 2.35, i, { col: 'muted', size: .24, weight: 400 }); }
    slide(f.A, next?.A, t).forEach(([v, k, a]) => { const i = f.A.indexOf(v); p.c.globalAlpha = a; p.cell(.7 + k * 1.1, .9, v.id, { w: 1.1, h: 1.2, on: i === f.i ? 'a' : i === f.add ? 'b' : 'r', size: .5 }); p.c.globalAlpha = 1; });
    const n = f.A.length, e = S.mode === 'stack' ? Math.max(0, n - 1) : 0; if (n) p.point(1.25 + e * 1.1, 2.55, '꺼내는 쪽', 'a');
    p.text(.75, 4.1, '꺼낸 순서', { col: 'muted', size: .28, align: 'left' }); f.out.slice(-7).forEach((v, k) => p.cell(.7 + k, 4.4, v, { size: .4 }));
  },
  calc: (S, f) => `<div class="big">${f.A.length}개</div>${row('다음에 나올 것', f.A.length ? (S.mode === 'stack' ? f.A.at(-1) : f.A[0]).id : '없음')}${row('꺼낸 순서', f.out.slice(-6).join(', ') || '없음')}${row('당긴 횟수', `${f.c}번`)}`,
  story: [
    { h: '나중에 넣은 것부터', t: '스택은 접시 쌓기와 같습니다. 1, 2, 3을 넣으면 3, 2, 1 순서로 나옵니다.', to: { mode: 'stack', ops: '', go: 0 }, then: { ops: '+++---', go: 'end' }, ms: 4200 },
    { h: '먼저 넣은 것부터', t: '큐는 줄 서기와 같습니다. 1, 2, 3을 넣으면 1, 2, 3 순서로 나옵니다.', to: { mode: 'queue', ops: '', go: 0 }, then: { ops: '+++---', go: 'end' }, ms: 4200 },
    { h: '큐는 앞이 빈다', t: '배열의 맨 앞을 꺼내면 남은 것을 모두 당깁니다. 스택은 맨 뒤만 쓰므로 당길 일이 없습니다.', to: { mode: 'queue', ops: '+++++', go: 'end' }, then: { ops: '+++++-', go: 'end' }, ms: 1600 },
    { h: '섞어서 쓰기', t: '넣고 꺼내기를 섞어도 규칙은 같습니다. 꺼낼 때 남아 있는 것 가운데 가장 나중 것이 나오는지, 가장 먼저 것이 나오는지만 봅니다.', to: { mode: 'stack', ops: '', go: 0 }, then: { ops: '++-++--', go: 'end' }, ms: 4600 },
  ],
  why: [
    ['꺼내는 곳을 하나로 정하는 이유', '가운데를 꺼낼 수 있으면 순서를 보장하지 못합니다. 할 수 있는 일을 줄여서 순서를 지킵니다.'],
    ['당기지 않는 큐', '앞에서 꺼낼 때마다 당기면 길수록 느립니다. 바로 뒤의 예제인 원형 버퍼가 이것을 고칩니다.'],
  ],
  uses: [['열린 창', '스택에 쌓고 뒤로 가기를 누르면 맨 위를 닫습니다.'], ['되돌리기', '한 일을 스택에 쌓고 마지막 일부터 취소합니다.'], ['대기열', '먼저 요청한 플레이어부터 큐에서 꺼냅니다.'], ['대사', '나올 대사를 큐에 넣고 차례로 보여 줍니다.']],
  mistakes: ['비어 있는지 보지 않고 꺼냅니다.', '순서가 중요한 대기열을 스택으로 만듭니다. 먼저 온 사람이 가장 늦게 나옵니다.', '긴 큐를 배열의 맨 앞을 지우는 방법으로 만듭니다.'],
  missions: [
    { t: '스택에서 2, 1 순서로 꺼내기', c: (S, f) => S.mode === 'stack' && f.out.slice(-2).join() === '2,1' },
    { t: '스택에서 1, 2, 3 순서로 꺼내기', c: (S, f) => S.mode === 'stack' && f.out.join().startsWith('1,2,3') },
    { t: '큐에서 열 번 넘게 당기기', c: (S, f) => S.mode === 'queue' && f.c > 10 },
  ],
  quiz: [
    () => ({ q: 'A, B, C를 차례로 넣고 두 번 꺼냈습니다. 스택에서 나온 순서는?', o: ['C, B', 'A, B', 'B, A', 'C, A'], a: 0, why: '스택은 나중에 넣은 것부터 나옵니다.' }),
    () => ({ q: 'A, B, C를 차례로 넣고 두 번 꺼냈습니다. 큐에서 나온 순서는?', o: ['A, B', 'C, B', 'B, C', 'A, C'], a: 0, why: '큐는 먼저 넣은 것부터 나옵니다.' }),
    () => ({ q: '열린 창을 뒤로 가기로 닫을 때 알맞은 것은?', o: ['스택', '큐', '정렬된 배열', '이분 탐색'], a: 0, why: '가장 나중에 연 창을 먼저 닫습니다.' }),
    () => ({ q: '매칭을 기다리는 플레이어를 담기에 알맞은 것은?', o: ['큐', '스택', '재귀', '이진수'], a: 0, why: '먼저 온 사람이 먼저 나와야 합니다.' }),
    () => { const n = rnd(4, 20); return { q: `배열로 만든 큐에 ${n}개가 있습니다. 하나를 꺼내면 몇 개를 당길까요?`, n: n - 1, tol: .01, why: `남은 ${n - 1}개를 한 칸씩 당깁니다.` }; },
    () => { const a = rnd(4, 9), b = rnd(1, a - 1); return { q: `빈 스택에 1부터 ${a}까지 차례로 넣고 ${b}개를 꺼냈습니다. 다음에 나올 수는?`, n: a - b, tol: .01, why: `${a}부터 ${b}개가 나갔으므로 맨 위는 ${a - b}입니다.` }; },
  ],
});
