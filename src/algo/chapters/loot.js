// 가중치 뽑기. 가중치를 이어 붙인 길이에서 한 점을 고르고, 앞에서부터 빼며 어느 칸인지 찾는다.
import { algo, dice, row } from '../algo.js';
import { rnd } from '../../lab/engine.js';

const NAME = ['일반', '희귀', '영웅', '전설'], KEY = ['w0', 'w1', 'w2', 'w3'], COL = ['muted', 'a', 'b', 'r'];
const weights = S => KEY.map(k => S[k]), sum = w => w.reduce((a, b) => a + b, 0);
const find = (w, r) => { for (let i = 0; i < w.length; i++) { if (r < w[i]) return i; r -= w[i]; } return -1; };

export default algo({
  id: 'loot',
  short: '가중치 뽑기',
  title: '가중치로 전리품 뽑기',
  lead: '가중치를 이어 붙인 긴 막대에서 한 점을 고릅니다. 가중치가 클수록 막대에서 차지하는 길이가 길어서 자주 나옵니다.',
  modes: [['one', '한 번 뽑기'], ['many', '여러 번 뽑기']],
  choices: [['times', '뽑는 횟수', [['10', '10번'], ['100', '100번'], ['1000', '1,000번']]]],
  params: [...NAME.map((t, i) => [KEY[i], t, 0, 100, 1])],
  acts: [['다시 뽑기', S => { S.seed = S.seed % 9973 + 1; S.roll = -1; }]],
  state: { w0: 60, w1: 30, w2: 9, w3: 1, times: '1000', seed: 7, roll: -1 },
  hint: '막대를 누르면 그 점을 뽑은 것으로 봅니다',
  size: [10.4, 7],
  run(S, at) {
    const w = weights(S), total = sum(w); if (!total) return at('roll', '가중치가 모두 0이라 뽑을 것이 없습니다.', { total: 0, end: true });
    const r = dice(S.seed);
    if (S.mode === 'one') {
      const roll = S.roll >= 0 ? Math.min(S.roll, total - 1) : Math.floor(r() * total); let left = roll;
      at('roll', `0부터 ${total - 1}까지에서 ${roll}이 나왔습니다.`, { total, roll, left });
      for (let i = 0; i < 4; i++) {
        if (left < w[i]) return at('hit', `${left}은 ${NAME[i]}의 ${w[i]}보다 작습니다. ${NAME[i]}입니다.`, { total, roll, left, i, end: true });
        at('minus', `${left}은 ${NAME[i]}의 ${w[i]}보다 작지 않습니다. ${w[i]}를 뺍니다.`, { total, roll, left: left - w[i], i }); left -= w[i];
      }
    } else {
      const n = +S.times, step = Math.max(1, n / 25), hit = [0, 0, 0, 0]; at('roll', `${n.toLocaleString()}번 뽑습니다.`, { total, hit: [...hit], n: 0 });
      for (let k = 1; k <= n; k++) { hit[find(w, Math.floor(r() * total))]++; if (k % step === 0) at('roll', `${k.toLocaleString()}번 뽑았습니다. 전설은 ${hit[3]}번 나왔습니다.`, { total, hit: [...hit], n: k, end: k === n }); }
    }
  },
  draw(p, f, { S }) {
    const w = weights(S); if (!f.total) return p.text(5.2, 3, '가중치가 모두 0입니다', { col: 'bad' });
    if (S.mode === 'one') {
      const L = 10 / f.total; let x = .2;
      p.text(5.2, .55, `가중치의 합 ${f.total}`, { col: 'muted', size: .32 });
      w.forEach((v, i) => { const on = f.i === i, past = f.i > i; if (v) p.box(x, 1.8, v * L, 1.3, { on: COL[i], lw: on ? 4 : 1.5 }); if (v * L > .7) { p.text(x + v * L / 2, 2.25, NAME[i], { size: .34, max: v * L - .1, col: past ? 'muted' : 'ink' }); p.text(x + v * L / 2, 2.72, v, { size: .3, max: v * L - .1, col: 'muted' }); } x += v * L; });
      const rx = .2 + (f.roll + .5) * L; p.arrow([rx, 1.15], [rx, 1.78], { col: 'ink', w: 3 }); p.text(Math.min(9.4, Math.max(1, rx)), .98, `Roll ${f.roll}`, { size: .34, halo: true });
      w.forEach((v, i) => { const y = 3.9 + (i > 1) * 1.35, X = .2 + (i % 2) * 5.1, on = f.i === i && f.end ? 'r' : f.i === i ? 'a' : ''; p.box(X, y, 4.9, 1.15, { on }); p.text(X + .25, y + .58, NAME[i], { align: 'left', size: .38 }); p.text(X + 4.65, y + .58, f.i === i ? (f.end ? `${f.left} < ${v}` : `${f.left + v} - ${v} = ${f.left}`) : v, { align: 'right', size: .34, col: f.i === i ? 'ink' : 'muted' }); });
    } else {
      const max = Math.max(...w) / f.total * 1.25, B = 6, X = i => .5 + i * 2.45, H = v => v / max * 5;
      w.forEach((v, i) => {
        const want = v / f.total, got = f.n ? f.hit[i] / f.n : 0; p.box(X(i), B - Math.min(5.6, H(got)), 2, Math.min(5.6, H(got)), { on: COL[i] === 'muted' ? 'ink' : COL[i] });
        p.line([[X(i) - .12, B - H(want)], [X(i) + 2.12, B - H(want)]], { col: 'ink', w: 2.5, dash: [6, 4] });
        p.text(X(i) + 1, B + .35, NAME[i], { size: .36 }); p.text(X(i) + 1, B + .78, `${f.hit[i].toLocaleString()}번, ${(got * 100).toFixed(1)}%`, { size: .28, col: 'muted', max: 2.35 });
      });
      p.text(10.2, .3, '점선은 정한 확률', { align: 'right', size: .28, col: 'muted' });
    }
  },
  paint(S, x, y, first) { const t = sum(weights(S)); if (S.mode === 'one' && first && y > 1 && y < 3.3 && x >= .2 && x < 10.2 && t) S.roll = Math.floor((x - .2) / 10 * t); },
  calc(S, f) {
    const w = weights(S), t = sum(w); if (!t) return '<div class="big">뽑을 것이 없음</div>';
    const p = w[3] / t; return `<div class="big">${S.mode === 'one' ? (f.end ? NAME[f.i] : `Roll ${f.left}`) : `${f.n.toLocaleString()}번 뽑음`}</div>${NAME.map((k, i) => row(k, `${(w[i] / t * 100).toFixed(1)}%`)).join('')}<p>100번 뽑아도 전설이 한 번도 나오지 않을 확률은 ${((1 - p) ** 100 * 100).toFixed(1)}%입니다.</p>`;
  },
  predict: { q: '1%인 전설을 100번 뽑습니다. 한 번도 나오지 않을 확률은?', o: ['약 37%', '약 1%'], a: 0, why: '한 번에 나오지 않을 확률 0.99를 100번 곱하면 약 0.366입니다. 세 명에 한 명쯤은 빈손입니다.', to: { mode: 'many', w0: 60, w1: 30, w2: 9, w3: 1, times: '100', seed: 7, go: 0 } },
  story: [
    { h: '이어 붙이기', t: '가중치 60, 30, 9, 1을 이어 붙이면 길이가 100입니다. 확률은 가중치를 합으로 나눈 값입니다.', to: { mode: 'one', w0: 60, w1: 30, w2: 9, w3: 1, roll: 93, go: 0 } },
    { h: '앞에서부터 빼기', t: '나온 수가 첫 칸의 가중치보다 작으면 그 칸입니다. 아니면 그만큼 빼고 다음 칸을 봅니다.', to: { mode: 'one', w0: 60, w1: 30, w2: 9, w3: 1, roll: 93, go: 0 }, then: { go: 'end' }, ms: 2800 },
    { h: '합이 100이 아니어도', t: '가중치를 바꾸어도 다른 칸을 고치지 않습니다. 합을 새로 구하면 확률이 저절로 맞습니다.', to: { mode: 'one', w0: 60, w1: 30, w2: 9, w3: 1, roll: 93, go: 'end' }, then: { w3: 21, go: 'end' }, ms: 2000 },
    { h: '많이 뽑으면', t: '1,000번 뽑으면 막대가 점선에 가까워집니다. 뽑는 횟수를 10번으로 줄이면 크게 어긋납니다.', to: { mode: 'many', w0: 60, w1: 30, w2: 9, w3: 1, times: '1000', seed: 7, go: 0 }, then: { go: 'end' }, ms: 4200 },
  ],
  why: [
    ['가중치로 적는 이유', '확률로 적으면 하나를 추가할 때마다 나머지를 모두 고쳐서 합을 100%로 맞춥니다. 가중치는 한 줄만 더하면 됩니다.'],
    ['같은 씨앗, 같은 결과', '난수의 시작 값인 씨앗을 적어 두면 같은 순서로 다시 나옵니다. 버그를 다시 확인할 때와 서버와 결과를 맞출 때 씁니다.'],
    ['천장', '운이 나쁜 사람을 위해 몇 번 안에는 꼭 나오게 정해 두는 것을 천장이라고 합니다. 뽑은 횟수를 저장하고 한도에 닿으면 확률을 1로 올립니다.'],
  ],
  uses: [['전리품과 상자', '아이템마다 가중치를 적은 표에서 뽑습니다.'], ['적 배치', '지역마다 나올 적의 비율을 정합니다.'], ['AI의 행동', '여러 공격 가운데 하나를 비율대로 고릅니다.']],
  mistakes: ['`Roll <= Weight`로 비교합니다. 0부터 세므로 첫 칸이 1만큼 길어집니다.', '난수의 범위를 합까지로 잡습니다. 합과 같은 수가 나오면 어느 칸에도 들지 않습니다. 합보다 1 작은 수까지입니다.', '클라이언트에서 뽑은 결과를 서버가 그대로 믿습니다. 서버에서 뽑습니다.'],
  missions: [
    { t: '전설이 나오는 점 누르기', c: (S, f) => S.mode === 'one' && f.end && f.i === 3 && S.w3 <= 5 },
    { t: '합이 100이 아닌데 영웅이 정확히 50%가 되게 하기', c: S => { const t = sum(weights(S)); return t > 0 && t !== 100 && S.w2 * 2 === t; } },
    { t: '1%인 전설이 100번 안에 한 번도 나오지 않는 경우 찾기', c: (S, f) => S.mode === 'many' && S.times === '100' && f.end && S.w3 > 0 && S.w3 * 100 <= f.total && f.hit?.[3] === 0 },
  ],
  quiz: [
    () => ({ q: '가중치가 5, 3, 2입니다. 새 아이템을 가중치 10으로 추가하면 앞의 것들은?', o: ['확률이 모두 절반이 된다', '확률이 그대로이다', '가중치를 모두 고쳐야 한다', '더는 나오지 않는다'], a: 0, why: '합이 10에서 20이 되어 저마다의 확률이 절반이 됩니다. 가중치는 고치지 않습니다.' }),
    () => ({ q: '가중치의 합이 100일 때 난수의 범위로 맞는 것은?', o: ['0부터 99까지', '1부터 99까지', '0부터 100까지', '0부터 101까지'], a: 0, why: '0부터 99까지는 100가지입니다. 100이 나오면 어느 칸에도 들지 않습니다.' }),
    () => ({ q: '난수의 씨앗을 저장하면?', o: ['같은 결과를 다시 만들 수 있다', '확률이 높아진다', '더 고르게 나온다', '속도가 빨라진다'], a: 0, why: '같은 씨앗에서 시작하면 같은 순서로 나옵니다.' }),
    () => ({ q: '멀티플레이에서 전리품을 뽑는 곳은?', o: ['서버', '아이템을 연 클라이언트', '모든 클라이언트가 따로', '방을 만든 사람의 화면'], a: 0, why: '클라이언트에서 뽑으면 결과를 조작할 수 있습니다.' }),
    () => { const w = [rnd(2, 12) * 5, rnd(1, 6) * 5, rnd(1, 4) * 5], t = sum(w), i = rnd(0, 2); return { q: `가중치가 ${w.join(', ')}입니다. ${i + 1}번째가 나올 확률은 몇 %일까요?`, n: w[i] / t * 100, tol: .1, why: `${w[i]} ÷ ${t} = ${(w[i] / t * 100).toFixed(1)}%입니다.` }; },
    () => { const w = [rnd(20, 60), rnd(10, 30), rnd(5, 15)], r = rnd(0, sum(w) - 1), i = find(w, r); return { q: `가중치가 ${w.join(', ')}이고 Roll이 ${r}입니다. 몇 번째가 나올까요? 첫 번째는 1입니다.`, n: i + 1, tol: .01, why: `앞에서부터 더한 값은 ${w[0]}, ${w[0] + w[1]}, ${sum(w)}입니다. ${r}은 ${i + 1}번째 칸에 듭니다.` }; },
  ],
});
