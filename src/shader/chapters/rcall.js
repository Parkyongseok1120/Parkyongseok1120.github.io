// 코드 읽는 법. 함수의 첫 줄과 부르는 줄을 맞춰 읽는다.
import { fmt } from '../../lab/engine.js';
import { reading } from '../reading.js';
import { board } from '../mesh.js';
import src from '../code/rcall.hlsl?raw';

export default reading({
  id: 'rcall', src, part: 'float Circle',
  short: '함수 읽기',
  title: '함수에 넣는 값과 나오는 값',
  lead: `함수는 값을 넣으면 정해진 계산을 해서 값을 돌려줍니다. 첫 줄만 봐도 무엇을 넣고 무엇이 나오는지 알 수 있습니다.`,
  terms: ['Circle', 'length', 'step', 'max', 'lerp', 'return'],
  pics: [['out', '이 코드가 그린 그림']], mesh: board(),
  choices: [['show', '화면에 볼 값', [['', '결과'], ['left', 'left'], ['right', 'right'], ['both', 'both']]]],
  show: { left: 'float3(left, left, left)', right: 'float3(right, right, right)', both: 'float3(both, both, both)' },
  params: [['radius', 'Radius', .05, .45, .01]],
  uniforms: S => ({ Radius: S.radius, CircleColor: [1, .62, .3], BackColor: [.12, .18, .36] }),
  view: { dist: 3.1, yaw: 0, pitch: 0 }, ground: null, play: () => null,
  state: { radius: .17 },
  lines: [
    ['float Circle(float2 p, float2 center, float radius)', 'Circle은 자리, 중심, 반지름을 받아서 숫자 하나를 돌려주는 함수입니다.'],
    ['float d = length(p - center);', '중심에서 떨어진 거리를 구합니다.'],
    ['return step(d, radius);', '거리가 반지름보다 짧으면 1, 길면 0을 돌려줍니다.'],
    ['float left = Circle(', 'i.uv를 p에, (0.3, 0.5)를 center에, Radius를 radius에 넣고 결과를 left에 담습니다.'],
    ['float right = Circle(', '중심만 (0.7, 0.5)로 바꿔서 같은 계산을 한 번 더 합니다.'],
    ['float both = max(left, right);', '둘 가운데 큰 값을 고릅니다. 한쪽이라도 1이면 1입니다.'],
    ['float3 color = lerp(BackColor, CircleColor, both);', 'both가 0이면 바탕색, 1이면 원의 색을 고릅니다.'],
  ],
  find: [['함수가 결과를 돌려주는 줄 누르기', 'return step'], ['오른쪽 원을 만드는 줄 누르기', 'float right']],
  missions: [{ t: '두 원이 서로 닿게 만들기', c: S => S.radius >= .2 }],
  story: [
    { h: '첫 줄 읽기', t: `맨 앞의 float은 돌려주는 값의 형식입니다. 그다음이 함수의 이름이고, 괄호 안이 넣어야 하는 값입니다. 여기서는 자리와 중심, 반지름을 넣으면 숫자 하나가 나옵니다.`, to: { hi: 'float Circle(', show: '' } },
    { h: '부르는 줄', t: `이름 뒤에 괄호가 있으면 함수를 부르는 것입니다. 넣은 값은 이름이 아니라 순서로 들어갑니다. 첫 번째 i.uv는 p에, 두 번째는 center에 들어갑니다.`, to: { hi: 'float Circle( ;; float left', show: 'left' } },
    { h: '안에서 하는 일', t: `함수 안의 p, center, radius는 넣은 값의 다른 이름입니다. 함수 밖에서는 쓸 수 없습니다. {{return}}을 만나면 그 값을 돌려주고 끝납니다.`, to: { hi: 'float d = length ;; return step', show: 'left' } },
    { h: '다시 쓰기', t: `중심만 바꿔서 한 번 더 부르면 원이 하나 더 생깁니다. 거리를 재는 코드를 두 번 적지 않아도 됩니다.`, to: { hi: 'float right', show: 'right' } },
    { h: '이미 있는 함수', t: `{{max}}와 {{lerp}}는 HLSL에 원래 있는 함수입니다. 파일 안에서 만든 곳을 찾을 수 없으면 원래 있는 함수일 때가 많습니다. 이름을 검색하면 넣는 값의 순서가 나옵니다.`, to: { hi: 'float both ;; float3 color', show: '' }, then: { radius: .24 } },
  ],
  why: [
    ['넣는 순서가 중요한 이유', `step(d, radius)와 step(radius, d)는 반대 결과가 나옵니다. 모르는 함수를 읽을 때는 이름보다 넣는 값의 순서를 먼저 확인합니다.`],
    ['out이 붙은 값', `괄호 안에 out이 붙은 값은 넣는 것이 아니라 받는 것입니다. 함수 하나로 결과를 여러 개 받을 때 씁니다.`],
  ],
  uses: [['이름으로 짐작하기', '함수 이름이 Circle이나 Noise이면 안을 읽지 않고 먼저 지나가도 됩니다.'], ['긴 코드 줄이기', '같은 계산이 두 번 나오면 함수로 뺍니다.']],
  mistakes: ['함수 안의 이름과 밖의 이름이 같아야 한다고 생각합니다. 순서만 맞으면 됩니다.', 'lerp의 세 번째 값에 색을 넣으려고 합니다. 섞는 비율이 들어갈 자리입니다.'],
  now: S => ({ Circle: `반지름 ${fmt(S.radius, 2)}` }),
  calc: S => `<div>left는 중심 (0.3, 0.5), 반지름 <b>${fmt(S.radius, 2)}</b></div><div>right는 중심 (0.7, 0.5), 반지름 <b>${fmt(S.radius, 2)}</b></div><div>두 중심의 거리 0.4가 반지름의 두 배보다 ${S.radius * 2 >= .4 ? '짧아서 원이 겹칩니다' : '길어서 원이 떨어져 있습니다'}.</div>`,
});
