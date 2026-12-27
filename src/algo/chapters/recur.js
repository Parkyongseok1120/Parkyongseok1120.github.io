// 재귀. 함수가 자기 자신을 부르고, 부른 것은 스택에 쌓인다.
import { algo, row } from '../algo.js';
import { rnd } from '../../lab/engine.js';

export default algo({
  id: 'recur',
  short: '재귀',
  title: '자기 자신을 부르는 함수',
  lead: '큰 문제를 똑같이 생긴 작은 문제로 줄여서 푸는 방법입니다. 부를 때마다 스택에 한 칸씩 쌓이고, 가장 작은 문제에서 돌아오기 시작합니다.',
  params: [['n', 'N', 0, 6, 1]],
  state: { n: 4 },
  hint: 'N을 바꾸면 쌓이는 칸의 수가 달라집니다',
  size: [10.6, 7.6],
  run(S, at) {
    const st = []; let deep = 0; const snap = x => ({ st: st.map(q => ({ ...q })), deep, ...x });
    const go = n => {
      st.push({ n }); deep = Math.max(deep, st.length); at('enter', `Sum(${n})을 부릅니다. 스택에 한 칸이 쌓입니다.`, snap());
      if (!n) { st.at(-1).r = 0; at('base', 'N이 0이라서 더 부르지 않고 0을 돌려줍니다.', snap()); return 0; }
      st.at(-1).wait = true; at('call', `Sum(${n - 1})의 답을 기다립니다.`, snap());
      const r = go(n - 1); st.pop(); st.at(-1).got = r; st.at(-1).wait = false; const v = n + r; st.at(-1).r = v; at('ret', `Sum(${n - 1})이 ${r}을 돌려주었습니다. ${n} + ${r} = ${v}을 돌려줍니다.`, snap()); return v;
    };
    const v = go(S.n); at('ret', `Sum(${S.n})의 답은 ${v}입니다.`, snap({ end: true, v }));
  },
  draw(p, f, { S }) {
    p.text(3.2, .4, '함수 호출 스택', { col: 'muted', size: .3 });
    for (let i = 0; i <= S.n; i++) p.box(.6, 6.6 - i * .95, 5.2, .88, { dash: [4, 4] });
    f.st.forEach((q, i) => { const y = 6.6 - i * .95, top = i === f.st.length - 1; p.box(.6, y, 5.2, .88, { on: q.r !== undefined ? 'r' : top ? 'a' : 'b' }); p.text(.9, y + .44, `Sum(${q.n})`, { align: 'left', size: .36 }); p.text(5.6, y + .44, q.r !== undefined ? `${q.r}을 돌려줌`.replace(/([2459])을/, '$1를') : q.wait ? '기다리는 중' : '', { align: 'right', size: .3, col: 'muted' }); });
    const x = 6.7; p.text(x, 1.4, '풀어 쓰면', { col: 'muted', size: .28, align: 'left' }); for (let i = 0; i <= S.n; i++) { const q = f.st.find(s => s.n === S.n - i), seen = f.deep > i; p.text(x, 2.1 + i * .7, S.n - i ? `Sum(${S.n - i}) = ${S.n - i} + ${q?.got ?? (seen && !q ? (S.n - i) * (S.n - i - 1) / 2 : `Sum(${S.n - i - 1})`)}` : 'Sum(0) = 0', { align: 'left', size: .32, col: seen ? 'ink' : 'muted', weight: seen ? 700 : 400 }); }
  },
  calc: (S, f) => `<div class="big">${f.end ? `답 ${f.v}` : `쌓인 칸 ${f.st.length}개`}</div>${row('가장 많이 쌓인 칸', `${f.deep}개`)}${row('지금 실행하는 것', `Sum(${f.st.at(-1).n})`)}`,
  story: [
    { h: '작은 문제로 줄이기', t: '4부터 0까지 더한 값은 4에 3부터 0까지 더한 값을 더한 것입니다. 같은 함수에 더 작은 수를 넣어 부릅니다.', to: { n: 4, go: 0 }, then: { go: 'call:1' }, ms: 1200 },
    { h: '부를 때마다 쌓이기', t: '부른 함수는 답이 올 때까지 기다립니다. 어디까지 했는지를 스택에 쌓아 둡니다. 앞에서 본 스택이 여기에도 쓰입니다.', to: { n: 4, go: 'call:1' }, then: { go: 'enter:5' }, ms: 3200 },
    { h: '멈추는 조건', t: 'N이 0이면 더 부르지 않고 바로 답을 냅니다. 이 줄이 없으면 끝없이 부르다가 스택이 넘쳐서 프로그램이 멈춥니다.', to: { n: 4, go: 'enter:5' }, then: { go: 'base' }, ms: 1000 },
    { h: '거꾸로 돌아오기', t: '가장 나중에 부른 것부터 답을 돌려줍니다. 받은 답에 자기 수를 더해서 다시 돌려주면 처음 부른 곳까지 돌아옵니다.', to: { n: 4, go: 'base' }, then: { go: 'end' }, ms: 3200 },
  ],
  why: [
    ['반복문으로 바꾸기', '이 덧셈은 반복문이 더 간단합니다. 재귀는 폴더나 트리처럼 자료가 자기와 똑같은 모양을 품고 있을 때 편합니다.'],
    ['쌓을 수 있는 양', '함수 호출 스택은 크기가 정해져 있습니다. 깊이가 자료의 수만큼 늘어나는 재귀는 자료가 많을 때 위험합니다.'],
  ],
  uses: [['가방 속의 가방', '가방의 무게는 안에 든 물건과 가방의 무게를 더한 것입니다.'], ['트리 돌기', '자식마다 같은 함수를 부릅니다.'], ['나누어 정렬하기', '반으로 나눈 양쪽에 같은 정렬을 부릅니다.']],
  mistakes: ['멈추는 조건을 빠뜨리거나, 거기에 닿지 않는 수를 넣습니다. N이 -1이면 0을 지나쳐 끝나지 않습니다.', '줄어들지 않은 문제로 다시 부릅니다.', '수만 단계까지 깊어질 수 있는 자료에 씁니다.'],
  missions: [
    { t: '한 칸만 쌓고 답 구하기', c: (S, f) => f.end && f.deep === 1 },
    { t: '21을 돌려받기', c: (S, f) => f.end && f.v === 21 },
    { t: '여섯 칸이 쌓인 순간 보기', c: (S, f) => f.st.length === 6 },
  ],
  quiz: [
    () => ({ q: '멈추는 조건이 없는 재귀는 어떻게 될까요?', o: ['스택이 넘쳐서 멈춘다', '0을 돌려준다', '한 번만 실행된다', '컴파일되지 않는다'], a: 0, why: '부를 때마다 쌓이기만 하고 돌아오지 않습니다.' }),
    () => ({ q: '재귀에서 가장 먼저 답을 돌려주는 것은?', o: ['가장 나중에 부른 것', '처음 부른 것', '가운데에 부른 것', '모두 동시에'], a: 0, why: '스택이라서 나중에 쌓인 것부터 나갑니다.' }),
    () => ({ q: '재귀가 가장 어울리는 자료는?', o: ['폴더 안에 폴더가 있는 구조', '숫자 하나', '길이가 정해진 짧은 배열', '켜고 끄는 값'], a: 0, why: '안에 자기와 같은 모양이 들어 있습니다.' }),
    () => { const n = rnd(5, 20); return { q: `Sum(${n})은 얼마일까요?`, n: n * (n + 1) / 2, tol: .01, why: `${n}부터 0까지 더한 값은 ${n} × ${n + 1} / 2 = ${n * (n + 1) / 2}입니다.` }; },
    () => { const n = rnd(5, 30); return { q: `Sum(${n})을 부르면 가장 많을 때 몇 칸이 쌓일까요?`, n: n + 1, tol: .01, why: `Sum(${n})부터 Sum(0)까지 ${n + 1}개입니다.` }; },
  ],
});
