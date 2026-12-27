// 직접 써 보기 6. 테두리와 줄무늬를 합친 홀로그램.
import { fmt } from '../../lab/engine.js';
import { writing } from '../writing.js';
import { knot } from '../mesh.js';
import src from '../code/wholo.hlsl?raw';

export default writing({
  id: 'wholo', src, mesh: knot(),
  short: '홀로그램',
  title: '홀로그램 직접 쓰기',
  lead: `앞에서 만든 테두리와 줄무늬를 합칩니다. 순서와 이름을 스스로 정해서 처음부터 써 봅니다.`,
  terms: ['Times', 'Speed', 'Time', 'BackColor', 'RimColor', 'saturate'],
  start: `// 만들 것을 한 줄씩 적어 봅니다\n\nreturn float4(BackColor, 1);`,
  use: [['i.normalWS', 'float3', '표면이 바라보는 방향'], ['i.posWS', 'float3', '픽셀의 월드 위치. z가 높이입니다'], ['CameraPos', 'float3', '카메라의 위치'], ['Times', 'float', '줄이 반복되는 횟수'], ['Speed', 'float', '흐르는 빠르기'], ['Time', 'float', '지난 시간'], ['BackColor', 'float3', '어두운 색'], ['RimColor', 'float3', '빛나는 색']],
  params: [['times', 'Times', 1, 10, .5], ['speed', 'Speed', 0, 3, .1], ['time', 'Time', 0, 6, .01]],
  uniforms: S => ({ Times: S.times, Speed: S.speed, Time: S.time, BackColor: [.03, .08, .2], RimColor: [.45, .95, .9] }),
  tests: [{ times: 4, time: 0 }, { times: 4, speed: 1, time: .6 }, { times: 2.5, time: 0 }],
  view: { dist: 4.4, yaw: -30, pitch: 14 }, ground: null, play: () => ({ ms: 6000, lin: true, at: u => ({ time: 6 * u }) }), state: { times: 4, speed: 1, time: 0 },
  story: [
    { h: '말로 적기', t: `목표를 보고 문장을 만듭니다. "비껴 보는 면이 밝고, 높이를 따라 줄무늬가 있고, 시간이 지나면 흐른다"입니다. 주석으로 먼저 적어 두면 순서가 정해집니다.` },
    { h: '테두리', t: `N과 V를 만들고 1에서 마주 보는 정도를 뺍니다. 이번에는 pow를 쓰지 않습니다. 흑백으로 꺼내서 확인하고 다음으로 갑니다.` },
    { h: '줄무늬', t: `i.posWS.z에 Times를 곱하고, Time과 Speed를 곱한 값을 더합니다. 소수만 남긴 다음 0.5보다 크면 1로 만듭니다.` },
    { h: '합치기', t: `줄무늬에 0.3을 곱해서 테두리에 더하고 {{saturate}}로 자릅니다. 그 값으로 두 색을 섞습니다.` },
    { h: '내 것으로 바꾸기', t: `통과했으면 숫자와 색, 줄의 방향을 마음대로 바꿔 봅니다. 목표와 달라져도 괜찮습니다. [처음 코드로]를 누르면 되돌아갑니다.` },
  ],
  why: [['다음에 만들 것', `게임에서 본 효과를 하나 골라 문장으로 적고, 층을 나누고, 흑백으로 하나씩 확인하는 순서를 그대로 써 봅니다. 물체 그리기의 예제들이 재료가 됩니다.`]],
  uses: [['건물 설치 미리 보기', '놓을 수 없는 자리에서는 색만 붉게 바꿉니다.'], ['부활과 순간 이동', '줄무늬 대신 노이즈를 쓰면 사라지는 효과가 됩니다.']],
  mistakes: ['줄무늬를 0.3 없이 그대로 더합니다. 줄이 너무 밝아서 테두리가 보이지 않습니다.', 'i.posWS.y로 줄을 만듭니다. 이 페이지에서는 z가 높이라서 세로줄이 됩니다.'],
  now: S => ({ Times: fmt(S.times, 1), Speed: fmt(S.speed, 1), Time: fmt(S.time, 2) }),
});
