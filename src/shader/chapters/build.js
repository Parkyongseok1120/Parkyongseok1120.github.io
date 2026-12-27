// 생각하고 구현하는 법. 한 줄을 쓸 때마다 실행해서 확인하는 순서를 본다.
import { fmt } from '../../lab/engine.js';
import { reading } from '../reading.js';
import { ball } from '../mesh.js';
import src from '../code/build.hlsl?raw';

const f3 = x => `float3(${x}, ${x}, ${x})`;
export default reading({
  id: 'build', src, part: 'float4 PSMain',
  short: '한 줄씩 붙이기',
  title: '한 줄 쓰고 바로 확인하기',
  lead: `한꺼번에 다 쓰지 않습니다. 한 줄을 쓰고, 그 값을 화면에 꺼내 보고, 맞으면 다음 줄로 갑니다.`,
  terms: ['RimColor', 'BackColor', 'RimPower', 'Times', 'Time', 'Speed'],
  pics: [['out', '지금까지 쓴 코드의 결과']], mesh: ball(),
  choices: [['show', '여기까지만 실행', [['a', '단색'], ['b', '테두리 찾기'], ['c', '가늘게'], ['d', '줄무늬'], ['e', '더하기'], ['', '완성']]]],
  show: { a: 'BackColor', b: f3('1 - saturate(dot(N, V))'), c: f3('rim'), d: f3('band'), e: f3('glow') },
  params: [['power', 'RimPower', .5, 6, .1], ['times', 'Times', 1, 12, .5], ['speed', 'Speed', -3, 3, .1], ['time', 'Time', 0, 10, .01]],
  uniforms: S => ({ BackColor: [.05, .12, .3], RimColor: [.45, .9, 1], RimPower: S.power, Times: S.times, Time: S.time, Speed: S.speed }),
  view: { dist: 3.6, yaw: -30, pitch: 14 }, ground: null,
  play: () => ({ ms: 10000, lin: true, at: u => ({ time: 10 * u }) }),
  state: { show: 'a', power: 2, times: 4, speed: .5, time: 0 },
  lines: [
    ['float rim =', '카메라를 마주 보면 0, 옆으로 비껴 보면 1이 됩니다.'],
    ['rim = pow(rim, RimPower);', '1보다 작은 값을 여러 번 곱해서 작은 값을 더 작게 만듭니다. 테두리만 남습니다.'],
    ['float band =', '높이에 횟수를 곱하고 시간을 더한 다음, 소수가 0.5보다 크면 1로 만듭니다.'],
    ['float glow =', '테두리에 줄무늬를 약하게 더합니다. 1을 넘으면 1로 자릅니다.'],
    ['float3 color = lerp(BackColor', 'glow가 큰 곳일수록 RimColor를 많이 칠합니다.'],
  ],
  find: [['테두리를 가늘게 만드는 줄 누르기', 'rim = pow'], ['줄무늬를 약하게 더하는 줄 누르기', 'float glow']],
  missions: [{ t: '완성된 그림에서 줄무늬가 위로 올라가게 하기', c: S => S.show === '' && S.speed < 0 && S.time > .3 }],
  story: [
    { h: '단색부터 내보내기', t: `만들 것은 "테두리가 빛나고 줄무늬가 흐르는 보호막"입니다. 먼저 아무 색이나 내보내서 물체에 셰이더가 붙었는지 확인합니다. 여기서 안 나오면 계산이 아니라 연결이 문제입니다.`, to: { show: 'a', hi: 'return float4' } },
    { h: '테두리 찾기', t: `"이 픽셀은 테두리인가"에 답할 값을 씁니다. 색을 붙이기 전에 흑백으로 봅니다. 가운데가 검고 가장자리가 희면 맞습니다.`, to: { show: 'b', hi: 'float3 N >> float rim' } },
    { h: '모양 다듬기', t: `빛나는 폭이 너무 넓습니다. {{pow}}로 작은 값을 눌러서 가장자리만 남깁니다. 숫자는 코드에 적지 않고 RimPower로 빼서 막대로 맞춥니다.`, to: { show: 'c', hi: 'rim = pow', power: 1 }, then: { power: 3 } },
    { h: '줄무늬 따로 만들기', t: `줄무늬는 테두리와 상관없으니 따로 만들어 확인합니다. 움직이는 값은 Time을 0에 두고 모양부터 맞춘 다음, 시간을 움직입니다.`, to: { show: 'd', hi: 'float band', time: 0 }, then: { time: 1.5 } },
    { h: '합치기', t: `따로 확인한 두 값을 더합니다. 줄무늬가 너무 세면 테두리가 안 보이므로 0.25를 곱해 약하게 했습니다. 합친 뒤에 이상하면 원인은 이 줄에만 있습니다.`, to: { show: 'e', hi: 'float glow' } },
    { h: '마지막에 색', t: `흑백으로 맞췄으면 색은 한 줄이면 됩니다. 두 색을 glow로 섞습니다. [재생]을 누르면 줄무늬가 흐릅니다.`, to: { show: '', hi: 'float3 color', time: 0 }, then: { time: 1.5 } },
  ],
  why: [
    ['한 줄마다 확인하는 이유', `열 줄을 쓰고 실행했을 때 안 나오면 의심할 줄이 열 개입니다. 한 줄마다 확인하면 의심할 줄은 항상 방금 쓴 하나입니다.`],
    ['숫자를 이름으로 빼는 때', `모양이 나온 다음에 뺍니다. 여러 번 바꿔 본 숫자, 아티스트가 고치고 싶어 할 숫자를 머티리얼의 값으로 올립니다.`],
  ],
  uses: [['머티리얼 그래프', '노드를 하나 붙일 때마다 오른쪽 클릭으로 Start Previewing Node를 고르면 같은 방법으로 확인할 수 있습니다.'], ['함께 고치기', '단계마다 저장해 두면 어디까지 됐는지 보여 주기 쉽습니다.']],
  mistakes: ['색부터 정합니다. 색이 붙으면 값이 0.3인지 0.6인지 눈으로 구분하기 어렵습니다.', '두 효과를 동시에 고칩니다. 하나를 고정하고 다른 하나만 바꿉니다.'],
  now: S => ({ RimPower: fmt(S.power, 1), Times: fmt(S.times, 1), Time: fmt(S.time, 2), Speed: fmt(S.speed, 1) }),
  calc: S => `<div>가운데 (비껴 본 정도 0.1): 0.1의 ${fmt(S.power, 1)}제곱 = <b>${fmt(.1 ** S.power, 3)}</b></div><div>중간 (0.5): <b>${fmt(.5 ** S.power, 3)}</b></div><div>가장자리 (0.95): <b>${fmt(.95 ** S.power, 3)}</b></div>`,
});
