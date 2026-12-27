// 비트 플래그. 상태 여러 개를 정수 하나에 담고 비트 연산으로 켜고 끈다.
import { algo, row } from '../algo.js';
import { rnd } from '../../lab/engine.js';

const NAME = ['기절', '침묵', '화상', '무적'], N = 8;
const bin = v => v.toString(2).padStart(N, '0'), names = v => NAME.filter((_, i) => v >> i & 1).join(', ') || '없음';
const OP = { add: ['|', '둘 가운데 하나라도 1이면 1'], remove: ['& ~', '뒤집은 뒤에 둘 다 1이면 1'], toggle: ['^', '서로 다르면 1'], any: ['&', '둘 다 1이면 1'], all: ['&', '둘 다 1이면 1'] };
const calcOf = (m, a, b) => m === 'add' ? a | b : m === 'remove' ? a & ~b & 255 : m === 'toggle' ? a ^ b : a & b;

export default algo({
  id: 'flags',
  short: '비트 플래그',
  title: '비트 플래그로 상태 겹치기',
  lead: '기절, 침묵, 화상처럼 함께 걸릴 수 있는 상태를 비트 하나씩에 맡깁니다. 정수 하나로 여러 상태를 담고 한 번에 확인합니다.',
  modes: [['add', '더하기'], ['remove', '빼기'], ['toggle', '뒤집기'], ['any', '하나라도'], ['all', '모두']],
  state: { a: 0b0100, b: 0b0011 },
  hint: '비트를 누르면 0과 1이 바뀝니다',
  size: [10.4, 6.2],
  run(S, at) {
    const [, rule] = OP[S.mode], b = S.mode === 'remove' ? ~S.b & 255 : S.b, R = calcOf(S.mode, S.a, S.b);
    at(S.mode, `비트마다 따로 계산합니다. ${rule}입니다.`, { n: 0, R });
    for (let i = 0; i < N; i++) { const x = S.a >> i & 1, y = b >> i & 1; at(S.mode, `${i}번 비트는 ${x}과 ${y}이라서 ${R >> i & 1}입니다.`, { n: i + 1, bit: i, R }); }
    at(S.mode, S.mode === 'any' ? (R ? '0이 아니므로 하나라도 켜져 있습니다.' : '0이므로 켜진 것이 없습니다.') : S.mode === 'all' ? (R === S.b ? 'Flag와 같으므로 모두 켜져 있습니다.' : 'Flag와 다르므로 꺼진 것이 있습니다.') : `켜진 상태는 ${names(R)}입니다.`, { n: N, R, end: true });
  },
  draw(p, f, { S }) {
    const rows = [['State', S.a, 1.1], [S.mode === 'remove' ? '~Flag' : 'Flag', S.mode === 'remove' ? ~S.b & 255 : S.b, 2.5], [S.mode === 'any' || S.mode === 'all' ? '&' : '결과', f.R, 4.4]];
    for (let i = 0; i < N; i++) { const x = 2.2 + (N - 1 - i); p.text(x + .5, .75, i, { col: 'muted', size: .24, weight: 400 }); if (NAME[i]) p.text(x + .5, .32, NAME[i], { size: .26, max: .96 }); }
    rows.forEach(([t, v, y], r) => {
      p.text(1.95, y + .5, t, { align: 'right', size: .34 });
      for (let i = 0; i < N; i++) { const hide = r === 2 && i >= f.n, on = v >> i & 1; p.cell(2.2 + (N - 1 - i), y, hide ? '' : on, { on: i === f.bit ? 'a' : hide || !on ? '' : r === 2 ? 'r' : 'b', dim: !on && i !== f.bit, size: .44 }); }
    });
    p.line([[.3, 3.95], [10.2, 3.95]], { col: 'muted', w: 1.5 }); p.text(.35, 3.0, OP[S.mode][0].replace(' ~', ''), { align: 'left', size: .6, col: 'a' });
    if (f.end) p.text(6.2, 5.85, S.mode === 'any' ? String(f.R !== 0) : S.mode === 'all' ? String(f.R === S.b) : names(f.R), { size: .42, col: (S.mode === 'any' && !f.R) || (S.mode === 'all' && f.R !== S.b) ? 'bad' : 'r' });
  },
  paint(S, x, y, first) { const i = N - 1 - Math.floor(x - 2.2); if (!first || i < 0 || i >= N) return; if (y > 1.1 && y < 2.1) S.a ^= 1 << i; else if (y > 2.5 && y < 3.5) S.b ^= 1 << i; },
  calc: (S, f) => `<div class="big">${f.end ? f.R : '계산 중'}</div>${row('State', `${bin(S.a)} = ${S.a}`)}${row('Flag', `${bin(S.b)} = ${S.b}`)}${f.end ? row('결과', `${bin(f.R)} = ${f.R}`) : ''}<p>State에 켜진 상태: ${names(S.a)}</p>`,
  story: [
    { h: '비트 하나에 상태 하나', t: '오른쪽 끝부터 0번 비트입니다. `1 << 2`는 2번 비트만 켠 값인 4이고, 여기서는 화상을 뜻합니다.', to: { mode: 'add', a: 4, b: 3, go: 0 } },
    { h: '더하기', t: '`|`는 둘 가운데 하나라도 1이면 1입니다. 이미 켜져 있던 화상은 그대로 두고 기절과 침묵을 켭니다.', to: { mode: 'add', a: 4, b: 3, go: 0 }, then: { go: 'end' }, ms: 3600 },
    { h: '빼기', t: '`~`로 뒤집으면 끌 비트만 0이 됩니다. 그것과 `&`를 하면 나머지는 그대로 남습니다.', to: { mode: 'remove', a: 7, b: 1, go: 0 }, then: { go: 'end' }, ms: 3600 },
    { h: '하나라도 켜져 있는지', t: '`&`를 하면 겹치는 비트만 남습니다. 0이 아니면 하나라도 켜져 있습니다. 기절이나 침묵이면 스킬을 막을 때 씁니다.', to: { mode: 'any', a: 6, b: 3, go: 0 }, then: { go: 'end' }, ms: 3600 },
    { h: '모두 켜져 있는지', t: '남은 비트가 찾던 것과 똑같으면 모두 켜져 있습니다. 여기서는 침묵만 있어서 거짓입니다.', to: { mode: 'all', a: 6, b: 3, go: 0 }, then: { go: 'end' }, ms: 3600 },
  ],
  why: [
    ['bool을 여러 개 두는 것과 비교하기', 'bool 여덟 개는 8바이트이고 비트 여덟 개는 1바이트입니다. 네트워크로 보낼 양이 줄고, 여러 상태를 비교 한 번으로 확인합니다.'],
    ['함께 걸릴 수 없는 상태', '대기, 추적, 공격처럼 하나만 될 수 있는 것은 비트 플래그가 아니라 보통의 enum으로 둡니다.'],
    ['겹쳐 걸린 횟수', '두 스킬이 함께 기절을 걸었다가 하나가 먼저 끝나면, 비트를 끄는 순간 기절이 풀립니다. 횟수가 필요하면 상태마다 개수를 셉니다.'],
  ],
  uses: [['상태 이상', '기절, 침묵, 화상을 함께 담습니다.'], ['충돌 채널', '어떤 종류와 부딪힐지 비트로 정합니다.'], ['네트워크', '켜고 끄는 값 여러 개를 1바이트에 담아 보냅니다.']],
  mistakes: ['값을 1, 2, 3, 4로 적습니다. 3은 1과 2를 함께 켠 값입니다. `1 << 0`, `1 << 1`처럼 적습니다.', '확인할 때 `State == Flag`를 씁니다. 다른 상태가 함께 켜져 있으면 거짓이 됩니다.', '`State & Flag == Flag`라고 괄호 없이 적습니다. ==이 먼저 계산됩니다.'],
  missions: [
    { t: '한 번의 더하기로 네 상태를 모두 켜기', c: (S, f) => S.mode === 'add' && f.end && (f.R & 15) === 15 && S.a !== 15 },
    { t: '빼기를 했는데 값이 바뀌지 않게 만들기', c: (S, f) => S.mode === 'remove' && f.end && S.a > 0 && S.b > 0 && f.R === S.a },
    { t: '하나라도는 참이고 모두는 거짓인 값 만들기', c: (S, f) => (S.mode === 'any' || S.mode === 'all') && f.end && (S.a & S.b) !== 0 && (S.a & S.b) !== S.b && S.a !== 6 },
  ],
  quiz: [
    () => ({ q: '상태를 켜는 코드는?', o: ['State | Flag', 'State & Flag', 'State & ~Flag', 'State ^ State'], a: 0, why: '|는 이미 켜진 비트를 그대로 두고 Flag의 비트를 켭니다.' }),
    () => ({ q: '상태를 끄는 코드는?', o: ['State & ~Flag', 'State | Flag', 'State ^ Flag', 'State - Flag'], a: 0, why: '^는 꺼져 있던 비트를 켜고, 빼기는 꺼져 있을 때 다른 비트까지 바꿉니다.' }),
    () => ({ q: '비트 플래그로 담기에 알맞지 않은 것은?', o: ['대기, 추적, 공격 가운데 하나인 상태', '기절과 침묵 같은 상태 이상', '무시할 충돌 종류', '열린 업적 목록'], a: 0, why: '한 번에 하나만 될 수 있는 값은 보통의 enum이 알맞습니다.' }),
    () => ({ q: '기절과 침묵 가운데 하나라도 걸렸는지 확인하는 코드는?', o: ['(State & (기절 | 침묵)) != 0', '(State & (기절 | 침묵)) == (기절 | 침묵)', 'State == (기절 | 침묵)', '(State | 기절) != 0'], a: 0, why: '겹치는 비트가 하나라도 있으면 0이 아닙니다. ==로 비교하면 둘 다 걸렸을 때만 참입니다.' }),
    () => { const k = rnd(3, 7); return { q: `<code>1 << ${k}</code>의 값은?`.replace('<<', '&lt;&lt;'), n: 2 ** k, tol: .01, why: `2를 ${k}번 곱한 ${2 ** k}입니다.` }; },
    () => { const a = rnd(1, 15), b = rnd(1, 15); return { q: `State가 ${a}(${a.toString(2).padStart(4, '0')}), Flag가 ${b}(${b.toString(2).padStart(4, '0')})입니다. State | Flag의 값은?`, n: a | b, tol: .01, why: `${(a | b).toString(2).padStart(4, '0')}이므로 ${a | b}입니다.` }; },
  ],
});
