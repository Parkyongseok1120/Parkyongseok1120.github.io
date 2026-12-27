// 고정 시간 간격. 프레임이 걸린 시간을 모아 두었다가 정해진 간격만큼씩 꺼내 계산한다.
import { algo, dice, row } from '../algo.js';
import { rnd, fmt } from '../../lab/engine.js';

const r = dice(5), LIST = { f60: Array(14).fill(17), f30: Array(8).fill(33), jit: Array.from({ length: 10 }, () => Math.round(9 + r() * 34)), stop: [17, 17, 17, 300, 17, 17, 17, 17] }, MAX = 100;

export default algo({
  id: 'step',
  short: '고정 시간 간격',
  title: '고정 시간 간격으로 계산하기',
  lead: '프레임마다 걸리는 시간은 들쭉날쭉합니다. 지난 시간을 모아 두고 늘 같은 간격으로만 계산하면 컴퓨터가 달라도 결과가 같습니다.',
  modes: [['f60', '60 FPS'], ['f30', '30 FPS'], ['jit', '들쭉날쭉'], ['stop', '한 번 멈춤']],
  params: [['step', '계산 간격', 10, 50, 5, 'ms']],
  state: { mode: 'jit', step: 20 },
  hint: '계산 간격과 프레임을 바꾸면 계산 횟수가 달라집니다',
  size: [12.4, 7.6],
  pace: 360,
  run(S, at) {
    let st = 0, n = 0, time = 0, sim = 0; const F = LIST[S.mode], runs = []; const snap = x => ({ st, n, time, sim, runs: [...runs], ...x });
    at('init', `${S.step}ms마다 한 번 계산합니다.`, snap({ i: -1 }));
    F.forEach((d, i) => {
      const add = Math.min(d, MAX); st += add; time += add; let c = 0; at('add', `프레임에 ${d}ms가 걸렸습니다.${d > MAX ? ` 한도인 ${MAX}ms만 더합니다.` : ''} Stored는 ${st}ms입니다.`, snap({ i, add }));
      while (st >= S.step) { st -= S.step; n++; c++; sim += S.step; runs.push([sim, i]); at('run', `${S.step}ms만큼 계산하고 Stored에서 뺍니다. ${st}ms가 남습니다.`, snap({ i, c })); }
      at('draw', c ? `이번 프레임에는 ${c}번 계산했습니다. 화면을 그립니다.` : `모인 시간이 모자라 계산하지 않고 화면만 그립니다.`, snap({ i, c, end: i === F.length - 1 }));
    });
  },
  draw(p, f, { S }) {
    const F = LIST[S.mode], total = F.reduce((a, d) => a + Math.min(d, MAX), 0), L = 12 / total, X = t => .2 + t * L; let t0 = 0;
    p.text(.2, .5, '프레임에 걸린 시간 (ms)', { align: 'left', size: .34, col: 'muted' });
    F.forEach((d, i) => { const w = Math.min(d, MAX); p.box(X(t0) + .02, .95, w * L - .04, 1.1, { on: i === f.i ? 'a' : i < f.i ? 'b' : '', lw: 1.5 }); p.text(X(t0 + w / 2), 1.5, d, { size: .34, max: w * L - .1, col: i <= f.i ? 'ink' : 'muted' }); t0 += w; });
    p.text(.2, 2.75, `계산 (${S.step}ms마다)`, { align: 'left', size: .34, col: 'muted' });
    f.runs.forEach(([e, i]) => p.box(X(e - S.step) + .02, 3.2, S.step * L - .04, 1.1, { on: i === f.i ? 'a' : 'r', lw: 1.5 }));
    if (f.st) p.box(X(f.sim), 3.2, f.st * L, 1.1, { dash: [4, 4], line: p.col('b') });
    p.line([[X(f.time), .75], [X(f.time), 4.5]], { col: 'ink', w: 2, dash: [5, 5] });
    p.text(.2, 5.15, `Stored ${f.st}ms`, { align: 'left', size: .38 }); const G = Math.max(MAX + S.step, 120), gx = v => .2 + v / G * 12;
    p.box(.2, 5.6, 12, .85, {}); if (f.st) p.box(.2, 5.6, f.st / G * 12, .85, { on: 'b' });
    p.line([[gx(S.step), 5.4], [gx(S.step), 6.65]], { col: 'ink', w: 3 }); p.text(gx(S.step), 7.05, `${S.step}ms마다 한 번`, { size: .3, align: 'left', col: 'muted' });
  },
  calc(S, f) {
    const F = LIST[S.mode].slice(0, f.i + 1).map(d => Math.min(d, MAX)); let v = 5, y = 0; for (const d of F) { v -= 10 * d / 1000; y += v * d / 1000; } let w = 5, z = 0; for (let i = 0; i < f.n; i++) { w -= 10 * S.step / 1000; z += w * S.step / 1000; }
    return `<div class="big">계산 ${f.n}번</div>${row('지난 시간', `${f.time}ms`)}${row('계산한 시간', `${f.sim}ms`)}${row('Stored', `${f.st}ms`)}${row('Alpha', fmt(f.st / S.step, 2))}<p>초속 5m로 뛰어오른 물체의 높이는 고정 간격으로 ${fmt(z, 3)}m, 프레임 시간으로 바로 계산하면 ${fmt(y, 3)}m입니다.</p>`;
  },
  predict: { q: '프레임 시간으로 바로 점프를 계산합니다. 30 FPS와 60 FPS에서 뛰는 높이는?', o: ['조금 다르다', '똑같다'], a: 0, why: '한 번에 움직이는 시간이 달라서 오차도 달라집니다. 초속 5m, 중력 10m/s²이면 가장 높은 곳이 30 FPS는 약 1.17m, 60 FPS는 약 1.21m입니다.', to: { mode: 'f30', step: 20, go: 0 } },
  story: [
    { h: '모으고 꺼내기', t: '프레임이 걸린 시간을 `Stored`에 더합니다. `Step`보다 많이 모이면 한 번 계산하고 그만큼 뺍니다.', to: { mode: 'jit', step: 20, go: 0 }, then: { go: 'draw:2' }, ms: 3000 },
    { h: '횟수는 달라도 간격은 같게', t: '긴 프레임에서는 여러 번, 짧은 프레임에서는 한 번도 계산하지 않을 수 있습니다. 한 번에 움직이는 시간은 늘 20ms입니다.', to: { mode: 'jit', step: 20, go: 'draw:2' }, then: { go: 'end' }, ms: 6000 },
    { h: '60 FPS와 30 FPS', t: '30 FPS에서는 한 프레임에 한두 번 계산합니다. 같은 시간이 지나면 60 FPS와 계산한 횟수가 거의 같아서 결과도 맞습니다.', to: { mode: 'f30', step: 20, go: 0 }, then: { go: 'end' }, ms: 5000 },
    { h: '오래 멈췄을 때', t: '300ms가 밀리면 열다섯 번을 따라잡아야 합니다. 계산이 느려서 또 밀리면 끝없이 늘어납니다. 그래서 한 프레임에 더할 시간에 한도를 둡니다.', to: { mode: 'stop', step: 20, go: 0 }, then: { go: 'end' }, ms: 5000 },
    { h: '남은 시간으로 부드럽게', t: '`Alpha`는 다음 계산까지 얼마나 왔는지입니다. 앞의 위치와 지금 위치를 이 비율로 섞어 그리면 계산 간격이 길어도 끊겨 보이지 않습니다.', to: { mode: 'jit', step: 40, go: 0 }, then: { go: 'end' }, ms: 5000 },
  ],
  why: [
    ['프레임 시간을 바로 곱하면', '속도에 시간을 곱해 더하는 방법은 간격이 클수록 오차가 큽니다. 프레임이 느린 컴퓨터에서 점프 높이가 달라지고, 빠른 총알이 벽을 지나칩니다.'],
    ['같은 입력에 같은 결과', '간격이 같으면 같은 입력에서 같은 결과가 나옵니다. 리플레이와 클라이언트 예측은 이것에 기댑니다. 소수 계산까지 똑같은지는 따로 확인합니다.'],
    ['정수로 모으는 이유', '0.02초를 소수로 계속 더하면 조금씩 어긋납니다. 이 코드는 밀리초 정수로 모아서 어긋나지 않습니다.'],
  ],
  uses: [['물리', '유니티의 FixedUpdate가 이 방법입니다. 언리얼에서는 물리의 서브스테핑과 비동기 물리 설정이 비슷한 일을 합니다.'], ['멀티플레이', '서버와 클라이언트가 같은 간격으로 계산합니다.'], ['리플레이', '입력만 저장해도 같은 장면을 다시 만듭니다.']],
  mistakes: ['`if (Stored >= Step)`으로 한 번만 계산합니다. 느린 프레임에서 시간이 계속 밀립니다. while을 씁니다.', '계산한 뒤 `Stored = 0`으로 둡니다. 남은 시간이 버려져서 게임이 느려집니다.', '더할 시간에 한도를 두지 않습니다. 한 번 멈춘 뒤에 돌아오지 못합니다.'],
  missions: [
    { t: '한 프레임에 다섯 번 계산하게 만들기', c: (S, f) => f.c >= 5 },
    { t: '계산하지 않고 그리기만 하는 프레임 찾기', c: (S, f) => f.at === 'draw' && f.c === 0 },
    { t: '30 FPS에서 가장 적게 계산하기', c: (S, f) => S.mode === 'f30' && f.end && f.n <= 5 },
  ],
  quiz: [
    () => ({ q: '프레임이 아주 짧아서 모인 시간이 Step보다 적으면?', o: ['계산하지 않고 다음 프레임으로 넘긴다', '모자란 만큼만 계산한다', 'Step을 줄인다', '모인 시간을 버린다'], a: 0, why: '남은 시간은 Stored에 그대로 두고 다음 프레임의 시간과 합칩니다.' }),
    () => ({ q: '한 프레임에 더할 시간에 한도를 두는 이유는?', o: ['따라잡느라 더 느려지는 일을 막으려고', 'FPS를 높이려고', '메모리를 줄이려고', '간격을 바꾸려고'], a: 0, why: '계산이 밀리고, 밀려서 더 많이 계산하는 일이 되풀이되는 것을 막습니다.' }),
    () => ({ q: 'Alpha로 두 위치를 섞어 그리는 이유는?', o: ['계산 사이에도 부드럽게 보이게 하려고', '계산을 더 정확하게 하려고', '계산 횟수를 줄이려고', '서버와 맞추려고'], a: 0, why: '화면은 계산보다 자주 그려질 수 있어서 그 사이의 위치를 채웁니다.' }),
    () => ({ q: '계산한 다음 Stored를 0으로 만들면?', o: ['게임의 시간이 실제보다 느리게 간다', '더 정확해진다', '게임이 빨라진다', '차이가 없다'], a: 0, why: '남아 있던 시간이 프레임마다 버려집니다.' }),
    () => { const s = rnd(2, 5) * 5, a = rnd(0, s - 1), d = rnd(16, 60); return { q: `Step이 ${s}ms, Stored가 ${a}ms입니다. 이번 프레임에 ${d}ms가 걸리면 몇 번 계산할까요?`, n: Math.floor((a + d) / s), tol: .01, why: `${a} + ${d} = ${a + d}ms를 ${s}ms로 나누면 ${Math.floor((a + d) / s)}번이고 ${(a + d) % s}ms가 남습니다.` }; },
    () => { const s = rnd(2, 5) * 10, a = rnd(1, 9) * s / 10; return { q: `Step이 ${s}ms, Stored가 ${a}ms입니다. Alpha는?`, n: a / s, tol: .01, why: `${a} ÷ ${s} = ${fmt(a / s, 2)}입니다.` }; },
  ],
});
