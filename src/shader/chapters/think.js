// 생각하고 구현하는 법. 만들고 싶은 그림을 픽셀에게 물어볼 질문으로 바꾼다.
import { fmt, pal } from '../../lab/engine.js';
import { reading } from '../reading.js';
import { board } from '../mesh.js';
import src from '../code/think.hlsl?raw';

const f3 = x => `float3(${x}, ${x}, ${x})`, val = S => { const s = S.px + S.py, c = s * S.times - Math.floor(s * S.times), m = Math.max(Math.abs(S.px - .5), Math.abs(S.py - .5)); return { s, c, m, a: c >= .5 ? 1 : 0, b: m >= .5 - S.width ? 1 : 0 }; };
export default reading({
  id: 'think', src, part: 'float4 PSMain',
  short: '그림을 질문으로',
  title: '그림을 질문으로 바꾸기',
  lead: `셰이더는 픽셀 하나의 색만 정합니다. 그래서 "무엇을 그릴까"를 "이 픽셀은 어디에 속하는가"라는 질문으로 바꿔야 코드가 됩니다.`,
  terms: ['Times', 'Width', 'ColorA', 'ColorB', 'BorderColor', 'stripe', 'border'],
  pics: [['out', '이 코드가 그린 그림']], mesh: board(),
  choices: [['show', '화면에 볼 값', [['', '완성'], ['a', '바탕색'], ['slant', 'slant'], ['cell', 'cell'], ['stripe', 'stripe'], ['border', 'border']]]],
  show: { a: 'ColorA', slant: f3('slant * 0.5'), cell: f3('cell'), stripe: f3('stripe'), border: f3('border') },
  params: [['times', 'Times', 1, 8, .5], ['width', 'Width', 0, .2, .01], ['px', '고른 자리의 가로', 0, 1, .01], ['py', '고른 자리의 세로', 0, 1, .01]],
  uniforms: S => ({ ColorA: [.98, .78, .16], ColorB: [.1, .1, .12], BorderColor: [.95, .95, .92], Times: S.times, Width: S.width }),
  mark(O, S) { O.path([[0, -1, -1], [0, 1, -1], [0, 1, 1], [0, -1, 1], [0, -1, -1]], pal.muted, 1.5); O.dot([0, 1 - 2 * S.px, 1 - 2 * S.py], pal.a, 7); }, pick(S, u, v) { [S.px, S.py] = [u, v]; },
  view: { dist: 3.1, yaw: 0, pitch: 0 }, ground: null, play: () => null,
  state: { times: 3, width: .06, px: .4, py: .35 },
  lines: [
    ['float slant =', '가로와 세로를 더합니다. 비스듬한 줄을 따라가면 이 값이 같습니다.'],
    ['float cell =', '횟수를 곱하고 소수만 남겨서 0에서 1이 반복되게 합니다.'],
    ['float stripe =', '한 칸의 뒤쪽 절반이면 1입니다. 첫 번째 질문의 답입니다.'],
    ['float2 away =', '가운데에서 가로와 세로로 얼마나 떨어졌는지 구합니다.'],
    ['float most =', '둘 가운데 큰 쪽을 고릅니다. 네 변에 가까울수록 0.5가 됩니다.'],
    ['float border =', '변에서 Width보다 가까우면 1입니다. 두 번째 질문의 답입니다.'],
    ['float3 color = lerp(ColorA', '빗금 안이면 ColorB, 아니면 ColorA를 고릅니다.'],
    ['color = lerp(color, BorderColor, border);', '테두리 안이면 지금까지의 색을 덮고 BorderColor를 칠합니다.'],
  ],
  find: [['테두리인지 답하는 줄 누르기', 'float border'], ['빗금을 비스듬하게 만드는 줄 누르기', 'float slant']],
  missions: [{ t: '빗금 안이면서 테두리는 아닌 자리 고르기', c: S => { const v = val(S); return v.a === 1 && v.b === 0; } }],
  story: [
    { h: '말로 적기', t: `코드보다 문장을 먼저 씁니다. "노란 바탕에 검은 빗금이 있고, 흰 테두리를 두른 표지판"입니다. 명사가 세 개이니 만들 것도 세 개입니다.`, to: { hi: '', show: '' } },
    { h: '쉬운 것부터 놓기', t: `바탕은 모든 픽셀이 같은 색이라 질문이 필요 없습니다. 맨 아래에 놓을 것부터 정하고 그 위에 하나씩 올립니다.`, to: { hi: 'float3 color = lerp(ColorA', show: 'a' } },
    { h: '질문으로 바꾸기', t: `빗금을 그린다고 생각하지 않고 "이 픽셀은 빗금 안에 있는가"라고 묻습니다. 답은 1이나 0입니다. 흰 곳이 "예"라고 답한 픽셀입니다.`, to: { hi: '// 질문 1 >> float stripe', show: 'stripe' } },
    { h: '필요한 값 찾기', t: `빗금인지 알려면 자리를 알아야 하므로 uv가 필요합니다. 비스듬한 줄 위에서는 가로와 세로를 더한 값이 같습니다. 화면에 꺼내 보면 대각선으로 밝아집니다.`, to: { hi: 'float slant', show: 'slant' } },
    { h: '아는 방법 붙이기', t: `반복은 frac, 둘로 나누기는 step입니다. 앞에서 배운 두 줄을 그대로 붙입니다. 새로 생각할 것은 slant 하나였습니다.`, to: { hi: 'float cell >> float stripe', show: 'cell' }, then: { show: 'stripe' } },
    { h: '두 번째 질문', t: `테두리도 같은 순서로 풉니다. "변에서 얼마나 가까운가"를 재고 폭과 비교합니다. 첫 번째 질문과 섞지 않고 따로 확인합니다.`, to: { hi: '// 질문 2 >> float border', show: 'border', width: .06 }, then: { width: .12 } },
    { h: '답을 색으로', t: `1과 0으로 된 답이 모이면 {{lerp}}로 색을 고릅니다. 나중에 섞은 것이 위에 올라오므로 테두리를 마지막에 둡니다.`, to: { hi: '// 답을 색으로 >> color = lerp', show: '', width: .06 } },
  ],
  why: [
    ['붓으로 그리는 것과 다른 점', `그림판에서는 어디에 칠할지 정하고 붓을 움직입니다. 셰이더는 반대로 모든 픽셀이 자기 자리를 들고 "나는 무슨 색인가"를 묻습니다.`],
    ['질문이 안 떠오를 때', `값을 먼저 늘어놓아 봅니다. 자리(uv), 방향(노멀), 거리(깊이), 시간 가운데 무엇이 바뀔 때 색도 바뀌는지 찾으면 질문이 됩니다.`],
  ],
  uses: [['참고 그림 보고 만들기', '화면을 캡처해 놓고 층을 나누어 이름을 붙입니다.'], ['기획자와 이야기하기', '"어디가, 언제, 얼마나"를 물으면 필요한 값이 정해집니다.']],
  mistakes: ['처음부터 완성된 식을 찾으려고 합니다. 층마다 답이 1과 0으로 나오는지 먼저 확인합니다.', '바탕, 빗금, 테두리를 한 줄에 씁니다. 하나가 잘못되면 어디가 문제인지 알 수 없습니다.'],
  now: S => ({ Times: fmt(S.times, 1), Width: fmt(S.width, 2), stripe: String(val(S).a), border: String(val(S).b) }),
  calc: S => { const v = val(S); return `<div>고른 자리 (${fmt(S.px, 2)}, ${fmt(S.py, 2)})</div><div>slant = <b>${fmt(v.s, 2)}</b></div><div>cell = <b>${fmt(v.c, 2)}</b></div><div>빗금 안인가 <b>${v.a ? '예 (1)' : '아니요 (0)'}</b></div><div>테두리 안인가 <b>${v.b ? '예 (1)' : '아니요 (0)'}</b></div>`; },
});
