// 직접 써 보기 4. 테두리 빛.
import { fmt } from '../../lab/engine.js';
import { writing } from '../writing.js';
import { knot } from '../mesh.js';
import src from '../code/wrim.hlsl?raw';

export default writing({
  id: 'wrim', src, mesh: knot(),
  short: '테두리 빛',
  title: '테두리 빛 직접 쓰기',
  lead: `카메라를 비껴 보는 면을 찾아 빛을 더합니다. 자리 대신 방향을 비교하는 연습입니다.`,
  terms: ['CameraPos', 'RimColor', 'RimPower', 'normalize', 'dot'],
  start: `float3 N = normalize(i.normalWS);\nfloat3 color = N * 0.5 + 0.5;\nreturn float4(color, 1);`,
  use: [['i.normalWS', 'float3', '표면이 바라보는 방향'], ['i.posWS', 'float3', '픽셀의 월드 위치'], ['CameraPos', 'float3', '카메라의 위치'], ['BaseColor', 'float3', '물체의 색'], ['RimColor', 'float3', '더할 빛의 색'], ['RimPower', 'float', '테두리를 가늘게 하는 정도']],
  params: [['power', 'RimPower', .5, 6, .1]],
  uniforms: S => ({ BaseColor: [.16, .14, .3], RimColor: [1, .6, .25], RimPower: S.power }),
  tests: [{ power: 2.5 }, { power: 1.2 }],
  view: { dist: 4.4, yaw: -30, pitch: 14 }, ground: null, play: () => null, state: { power: 2.5 },
  story: [
    { h: '필요한 값 두 개', t: `"이 면은 카메라를 비껴 보는가"를 알려면 면의 방향과 카메라의 방향이 필요합니다. 면의 방향 N은 처음 코드에 있습니다.` },
    { h: '카메라 방향', t: `카메라의 위치에서 픽셀의 위치를 빼면 카메라 쪽 방향이 됩니다. {{normalize}}로 길이를 1로 맞추고 V라는 이름으로 담습니다.` },
    { h: '마주 보는 정도', t: `{{dot}}으로 N과 V를 비교하면 마주 볼수록 1입니다. 우리는 반대가 필요하므로 1에서 뺍니다. 흑백으로 꺼내서 가장자리가 흰지 봅니다.` },
    { h: '다듬고 더하기', t: `{{pow}}에 RimPower를 넣어 가늘게 만듭니다. 이번에는 섞지 않고 더합니다. BaseColor에 RimColor와 rim을 곱한 값을 더하면 끝입니다.` },
  ],
  why: [['saturate를 넣는 이유', `물체의 뒤쪽처럼 dot이 음수인 곳에서는 1에서 뺀 값이 1보다 커집니다. pow를 거치면 더 커지므로 먼저 0과 1 사이로 자릅니다.`]],
  uses: [['캐릭터 강조', '어두운 배경에서 몸의 윤곽이 보이게 합니다.'], ['상호작용 표시', '주울 수 있는 물건의 테두리를 빛나게 합니다.']],
  mistakes: ['V를 픽셀에서 카메라가 아니라 카메라에서 픽셀로 가는 방향으로 만듭니다. 가운데가 빛나고 테두리가 어두워집니다.', 'normalize를 빼먹습니다. 카메라가 멀수록 값이 커집니다.'],
  now: S => ({ RimPower: fmt(S.power, 1) }),
});
