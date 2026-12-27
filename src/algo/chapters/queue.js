// 예제. 원형 버퍼로 만든 큐. Head 와 Count 만 움직인다.
import { algo, row } from '../algo.js';
import { rnd } from '../../lab/engine.js';

const CAP = 6, TAU = Math.PI * 2;
const put = c => S => { if (S.ops.length < 60) S.ops += c; };
const fill = n => '+'.repeat(n);

export default algo({
  id: 'queue',
  short: '원형 버퍼',
  title: '원형 버퍼로 만드는 큐',
  lead: '배열로 만든 큐는 꺼낼 때마다 남은 것을 당깁니다. 배열의 끝과 처음을 이어서 쓰면 하나도 옮기지 않습니다.',
  acts: [['넣기', put('+'), true], ['꺼내기', put('-'), true], ['비우기', S => { S.ops = ''; }]],
  state: { ops: fill(3) },
  hint: '넣기와 꺼내기를 눌러 순서를 봅니다',
  size: [9, 6.4],
  run(S, at) {
    const A = Array(CAP).fill(null); let head = 0, count = 0, n = 0; const out = [];
    const snap = x => ({ A: [...A], head, count, out: [...out], ...x });
    at('init', '칸이 여섯 개인 빈 큐입니다.', snap());
    for (const o of S.ops) {
      if (o === '+') {
        n++;
        if (count === CAP) at('full', `가득 차서 ${n}을 넣지 못합니다.`, snap({ no: true }));
        else { const i = (head + count) % CAP; A[i] = n; count++; at('push', `${n}을 ${i}번 칸에 넣습니다.`, snap({ i, add: true })); }
      } else if (!count) at('empty', '비어 있어서 꺼낼 것이 없습니다.', snap({ no: true }));
      else { const i = head, v = A[i]; A[i] = null; head = (head + 1) % CAP; count--; out.push(v); at('pop', `${i}번 칸에서 ${v}을 꺼내고 Head를 ${head}번으로 옮깁니다.`, snap({ i })); }
    }
  },
  draw(p, f) {
    {
      const at = (i, r = 1.75) => { const g = -TAU / 4 + i / CAP * TAU; return [3.2 + r * Math.cos(g), 3.1 + r * Math.sin(g)]; };
      p.ring(3.2, 3.1, 1.75, { col: 'grid2', w: 2 });
      for (let i = 0; i < CAP; i++) {
        const [x, y] = at(i), v = f.A[i], [nx, ny] = at(i, .95);
        p.c.fillStyle = 'rgba(0,0,0,0)'; p.cell(x - .5, y - .5, v ?? '', { on: i === f.i ? (f.add ? 'b' : 'a') : v ? 'r' : '', gap: .04, size: .44, dash: v ? undefined : [4, 4] });
        p.text(nx, ny, i, { col: 'muted', size: .24, weight: 400 });
      }
      const [hx, hy] = at(f.head, 2.95), [tx, ty] = at(f.head, 2.4); p.arrow([hx, hy], [tx, ty], { col: 'a' }); const [lx, ly] = at(f.head, 3.0); p.text(lx + (lx > 3.3 ? .1 : lx < 3.1 ? -.1 : .75), ly, 'Head', { col: 'a', align: lx < 3.1 ? 'right' : lx > 3.3 ? 'left' : 'center', halo: true, size: .32 });
    }
    p.text(8.2, .5, '꺼낸 순서', { col: 'muted', size: .28 });
    f.out.slice(-5).forEach((v, k, a) => p.cell(7.75, .8 + k * .95, v, { h: .9, w: .9, on: k === a.length - 1 && !f.add && !f.no ? 'a' : '', size: .4 }));
  },
  calc: (S, f) => `<div class="big">${f.count} / ${CAP}칸</div>${row('Head', f.head)}${row('다음에 넣을 칸', f.count === CAP ? '없음' : (f.head + f.count) % CAP)}${row('꺼낸 순서', f.out.slice(-6).join(', ') || '없음')}`,
  story: [
    { h: '당기지 않는 큐', t: '앞에서 본 큐는 꺼낼 때마다 남은 것을 당겼습니다. 여기에서는 당기지 않고, 다음에 꺼낼 칸이 어디인지만 `Head`에 적어 둡니다.', to: { ops: fill(3), go: 0 }, then: { ops: '+++---', go: 'end' }, ms: 3600 },
    { h: 'Head와 Count', t: '원소를 옮기지 않고 `Head`만 다음 칸으로 넘깁니다. 넣을 자리는 `Head`에서 `Count`만큼 뒤의 칸입니다.', to: { ops: '+++---', go: 'end' }, then: { ops: '+++---+++', go: 'end' }, ms: 2200 },
    { h: '처음 칸으로 돌아가기', t: '마지막 칸을 지나면 0번 칸으로 돌아옵니다. 칸의 수로 나눈 나머지를 쓰면 됩니다. 비워진 칸을 다시 씁니다.', to: { ops: '+++---+++', go: 'end' }, then: { ops: '+++---+++++', go: 'end' }, ms: 1800 },
    { h: '가득 찼을 때', t: '칸이 모두 차면 더 넣지 못합니다. 버릴지, 가장 오래된 것을 덮을지, 칸을 늘릴지를 정해 둡니다.', to: { ops: '+++---+++++', go: 'end' }, then: { ops: '+++---+++++++', go: 'end' }, ms: 1800 },
  ],
  why: [
    ['원형으로 잇는 이유', '배열의 앞에서 꺼내고 나머지를 당기면 꺼낼 때마다 모두 옮깁니다. 원형 버퍼는 번호 하나만 바꾸어서 길이와 상관없이 같은 시간이 걸립니다.'],
    ['Count를 따로 두는 이유', '시작과 끝의 번호만 적으면 둘이 같을 때 비었는지 가득 찼는지 알 수 없습니다. 개수를 적어 두면 헷갈리지 않습니다.'],
    ['나눗셈 줄이기', '칸의 수가 2의 거듭제곱이면 나머지 대신 `& (Capacity - 1)`을 쓸 수 있습니다. 언리얼의 TRingBuffer도 크기를 2의 거듭제곱으로 잡습니다.'],
  ],
  uses: [['입력 모으기', '누른 순서대로 쌓아 두고 받을 수 있을 때 꺼냅니다.'], ['최근 기록', '최근 몇 초의 위치를 칸 수만큼만 남깁니다.'], ['너비 우선 탐색', '다음에 볼 칸을 큐에 넣습니다.']],
  mistakes: ['가득 찼는지 보지 않고 넣습니다. 아직 꺼내지 않은 값을 덮어씁니다.', '비어 있을 때 꺼냅니다. 남아 있던 옛 값이 나옵니다.', '배열의 0번을 지우는 방법으로 큐를 만듭니다. 길어질수록 느려집니다.'],
  missions: [
    { t: 'Head가 4번 칸일 때 큐를 가득 채우기', c: (S, f) => f.head === 4 && f.count === CAP },
    { t: '큐에서 다섯 번 꺼내고 비우기', c: (S, f) => f.out.length >= 5 && !f.count },
    { t: 'Head를 한 바퀴 돌려 0번 칸으로 되돌리기', c: (S, f) => f.at === 'pop' && !f.head },
  ],
  quiz: [
    () => ({ q: 'Head가 마지막 칸일 때 하나를 꺼내면 Head는?', o: ['0번 칸으로 간다', '배열 밖으로 나간다', '그대로 있다', '가운데로 간다'], a: 0, why: '칸의 수로 나눈 나머지라서 처음으로 돌아옵니다.' }),
    () => ({ q: '원형 버퍼가 가득 찼을 때 최근 기록만 남기려면?', o: ['가장 오래된 것을 덮는다', '새 기록을 버린다', '모두 지운다', '정렬한다'], a: 0, why: '오래된 칸을 다시 쓰면 언제나 최근 것만 남습니다.' }),
    () => ({ q: '원형 버퍼에서 꺼낼 때 움직이는 것은?', o: ['Head 번호', '남은 원소 모두', '배열의 시작 주소', '배열의 크기'], a: 0, why: '원소는 그대로 두고 Head와 Count만 바꿉니다.' }),
    () => { const c = rnd(5, 12), h = rnd(2, c - 1), n = rnd(2, c - 1); return { q: `칸이 ${c}개인 원형 버퍼에서 Head가 ${h}, Count가 ${n}입니다. 다음에 넣을 칸의 번호는?`, n: (h + n) % c, tol: .01, why: `(${h} + ${n}) % ${c} = ${(h + n) % c}입니다.` }; },
    () => { const a = rnd(4, 9), b = rnd(1, a - 1); return { q: `빈 큐에 ${a}개를 넣고 ${b}개를 꺼낸 다음 2개를 넣었습니다. 몇 개가 들어 있을까요?`, n: a - b + 2, tol: .01, why: `${a} - ${b} + 2 = ${a - b + 2}입니다.` }; },
  ],
});
