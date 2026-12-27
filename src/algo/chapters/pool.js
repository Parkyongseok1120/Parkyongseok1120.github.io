// 오브젝트 풀. 총알을 미리 만들어 두고 쉬는 번호를 쌓아 두었다가 돌려 쓴다.
import { algo, row } from '../algo.js';
import { rnd } from '../../lab/engine.js';

/** ops 를 처음부터 되풀이한다. '+' 쏘기, '-' 가장 먼저 쏜 총알이 맞음 */
function replay(S, see) {
  const free = Array.from({ length: S.size }, (_, i) => S.size - 1 - i), fly = []; let made = 0, miss = 0, used = 0;
  const snap = x => ({ free: [...free], fly: [...fly], miss, used, ...x });
  see('init', `총알 ${S.size}개를 미리 만들고 번호를 모두 쌓아 둡니다.`, snap());
  for (const o of S.ops) {
    if (o === '+') {
      if (!free.length) { miss++; see('none', '쉬는 총알이 없습니다. -1을 돌려주고 쏘지 않습니다.', snap({ no: true })); continue; }
      const id = free.pop(); fly.push(id); used++; see('take', `맨 위의 ${id}번을 꺼내서 쏩니다.`, snap({ id, out: true }));
    } else if (fly.length) { const id = fly.shift(); free.push(id); see('back', `${id}번이 맞았습니다. 지우지 않고 번호를 다시 쌓습니다.`, snap({ id })); }
  }
  return { free, fly };
}
const act = o => S => { if (S.ops.length < 80 && (o === '+' || replay(S, () => { }).fly.length)) S.ops += o; };

export default algo({
  id: 'pool',
  short: '오브젝트 풀',
  title: '오브젝트 풀로 총알 돌려 쓰기',
  lead: '총알을 쏠 때마다 만들고 지우는 대신, 미리 만들어 둔 것을 켜고 끕니다. 쉬고 있는 번호만 쌓아 두면 바로 꺼내 씁니다.',
  params: [['size', '미리 만들 개수', 1, 8, 1]],
  acts: [['쏘기', act('+'), true], ['맞히기', act('-'), true], ['비우기', S => { S.ops = ''; }]],
  state: { size: 5, ops: '+++' },
  hint: '쏘기와 맞히기를 눌러 번호가 오가는 것을 봅니다',
  size: [9.4, 7],
  run: replay,
  draw(p, f, { S, next, t }) {
    p.text(1.2, .4, 'Free', { size: .36, col: 'muted' }); p.text(3, .4, 'Bullets', { size: .36, col: 'muted', align: 'left' });
    for (let i = 0; i < 8; i++) if (i < S.size) { const v = f.free[i]; p.cell(.7, 5.9 - i * .72, v ?? '', { h: .7, on: v === undefined ? '' : v === f.id && !f.out ? 'b' : 'r', dash: v === undefined ? [3, 3] : undefined, size: .38 }); }
    if (f.free.length) { const y = 6.25 - (f.free.length - 1) * .72; p.arrow([2.35, y], [1.8, y], { col: 'a' }); }
    for (let i = 0; i < S.size; i++) {
      const y = .85 + i * .72, on = f.fly.includes(i), k = f.fly.indexOf(i), len = f.fly.length;
      p.cell(3, y, i, { h: .7, on: i === f.id ? 'b' : on ? 'a' : '', dim: !on, size: .38 }); if (on) p.line([[4.2, y + .35], [9.1, y + .35]], { col: 'grid2', w: 1.5, dash: [3, 6] });
      if (on) { const x = 4.8 + (len - 1 - k) * .55 + (next ? t * .1 : 0); p.line([[Math.max(4.3, x - .5), y + .35], [x, y + .35]], { col: 'a', w: 3, a: .5 }); p.dot(Math.min(8.9, x), y + .35, .17, { col: i === f.id ? 'b' : 'a' }); } else p.text(4.35, y + .35, '쉬는 중', { align: 'left', size: .26, col: 'muted' });
    }
    if (f.no) p.text(6.6, 6.7, '쏘지 못함', { col: 'bad', size: .38 });
  },
  calc: (S, f) => `<div class="big">날아가는 총알 ${f.fly.length}개</div>${row('쉬는 총알', `${f.free.length}개`)}${row('쏜 횟수', `${f.used}번`)}${row('쏘지 못한 횟수', `${f.miss}번`)}<p>풀이 없으면 지금까지 ${f.used}번 만들었습니다. 풀은 ${S.size}번입니다.</p>`,
  story: [
    { h: '미리 만들기', t: '게임을 시작할 때 총알을 모두 만들고, 쉬는 번호를 `Free`에 쌓습니다. 이 장의 총알은 다섯 개입니다.', to: { size: 5, ops: '', go: 0 } },
    { h: '꺼내 쓰기', t: '맨 위의 번호를 꺼내서 켭니다. 앞에 쓰던 위치와 시간은 처음 값으로 되돌립니다. 빈 자리를 찾아 돌지 않으므로 몇 개를 만들어 두었든 한 번에 끝납니다.', to: { size: 5, ops: '', go: 0 }, then: { ops: '+++', go: 'end' }, ms: 2400 },
    { h: '돌려주기', t: '맞은 총알은 지우지 않고 끕니다. 번호를 다시 쌓으면 다음에 쏠 때 그 총알을 씁니다.', to: { size: 5, ops: '+++', go: 'end' }, then: { ops: '+++--+', go: 'end' }, ms: 2600 },
    { h: '모자랄 때', t: '쉬는 총알이 없으면 쏘지 않거나, 새로 만들거나, 가장 오래된 것을 가져옵니다. 어떻게 할지는 게임마다 정합니다.', to: { size: 5, ops: '+++--+', go: 'end' }, then: { ops: '+++--+++++', go: 'end' }, ms: 2600 },
  ],
  why: [
    ['만들고 지우는 비용', '액터를 만들면 메모리를 잡고 컴포넌트를 등록하고 BeginPlay를 부릅니다. 한 프레임에 수십 개를 만들면 화면이 멈칫합니다.'],
    ['몇 개를 만들어 둘지', '초당 쏘는 수에 날아가는 시간을 곱하면 한꺼번에 떠 있는 수가 나옵니다. 초당 10발이 2초씩 날아가면 20개입니다.'],
    ['언제 쓰지 않는지', '가끔 하나씩 만드는 물체에는 필요 없습니다. 미리 만든 만큼 메모리를 계속 쓰고, 되돌릴 값도 직접 챙깁니다. 재어 보고 느릴 때 씁니다.'],
  ],
  uses: [['총알과 화살', '짧게 살고 자주 생기는 물체에 씁니다.'], ['피격 숫자', '글자를 띄우는 위젯을 돌려 씁니다.'], ['소리와 이펙트', '언리얼의 나이아가라는 만들 때 풀을 쓸지 고를 수 있습니다.']],
  mistakes: ['돌려준 총알의 값을 되돌리지 않습니다. 옛 속도와 맞은 적 목록이 남습니다.', '같은 번호를 두 번 돌려줍니다. 한 총알을 두 곳에서 쓰게 됩니다.', '돌려준 총알을 다른 곳에서 계속 가리킵니다. 다시 쏜 뒤에는 다른 총알입니다.', '타이머를 끄지 않고 돌려줍니다. 다시 쏜 총알이 갑자기 사라집니다.'],
  missions: [
    { t: '쏘지 못하는 경우 만들기', c: (S, f) => f.at === 'none' },
    { t: '총알 두 개만으로 여섯 번 쏘기', c: (S, f) => S.size <= 2 && f.used >= 6 },
    { t: '같은 총알이 연달아 두 번 날아가게 하기', c: (S, f, all) => { const i = all.indexOf(f); return f.at === 'take' && all[i - 1]?.at === 'back' && all[i - 1].id === f.id; } },
  ],
  quiz: [
    () => ({ q: '오브젝트 풀을 쓰기에 가장 알맞은 것은?', o: ['초당 수십 발씩 쏘는 총알', '게임에 하나뿐인 보스', '레벨에 처음부터 놓인 건물', '한 번만 여는 설정 창'], a: 0, why: '자주 생기고 빨리 사라지는 것일수록 효과가 큽니다.' }),
    () => ({ q: '돌려받은 총알을 다시 쏘기 전에 할 일은?', o: ['값을 처음 상태로 되돌린다', '메모리에서 지운다', '번호를 새로 만든다', '아무것도 하지 않는다'], a: 0, why: '앞에 쓰던 속도와 남은 시간이 그대로 남아 있습니다.' }),
    () => ({ q: '쉬는 번호를 따로 쌓아 두는 이유는?', o: ['빈 총알을 찾아 돌지 않으려고', '총알을 정렬하려고', '총알을 더 빠르게 날리려고', '메모리를 절반으로 줄이려고'], a: 0, why: '배열을 처음부터 훑지 않고 맨 위의 번호를 바로 꺼냅니다.' }),
    () => ({ q: '같은 총알을 두 번 돌려주면 생기는 일은?', o: ['한 총알을 두 번 꺼내 쓰게 된다', '총알이 더 빨라진다', '풀이 저절로 커진다', '아무 일도 없다'], a: 0, why: '번호가 두 번 쌓여서 서로 다른 두 발이 같은 총알을 씁니다.' }),
    () => { const a = rnd(4, 20), b = rnd(2, 5); return { q: `초당 ${a}발을 쏘고 한 발은 ${b}초 동안 날아갑니다. 총알이 모자라지 않으려면 몇 개를 만들어 둘까요?`, n: a * b, tol: .01, why: `${a} × ${b} = ${a * b}개가 한꺼번에 떠 있습니다.` }; },
    () => { const s = rnd(6, 20), a = rnd(3, s), b = rnd(1, a - 1); return { q: `총알 ${s}개짜리 풀에서 ${a}발을 쏘았고 ${b}발이 돌아왔습니다. 쉬는 총알은 몇 개일까요?`, n: s - a + b, tol: .01, why: `${s} - ${a} + ${b} = ${s - a + b}입니다.` }; },
  ],
});
