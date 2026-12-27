// 직접 써 보기 1. 세로 줄무늬. 틀은 ../writing.js 에 있고 답은 ../code/wstripe.hlsl 에 있다.
import { fmt } from '../../lab/engine.js';
import { writing } from '../writing.js';
import { board } from '../mesh.js';
import src from '../code/wstripe.hlsl?raw';

export default writing({
  id: 'wstripe', src, mesh: board(),
  short: '줄무늬',
  title: '줄무늬 직접 쓰기',
  lead: `두 색이 번갈아 나오는 세로 줄무늬를 직접 써서 목표와 맞춥니다.`,
  terms: ['Times', 'ColorA', 'ColorB', 'frac', 'step', 'lerp'],
  start: `float3 color = ColorA;\nreturn float4(color, 1);`,
  use: [['i.uv', 'float2', '표면의 자리. 가로와 세로가 0에서 1입니다'], ['Times', 'float', '줄이 반복되는 횟수. 막대로 바뀝니다'], ['ColorA', 'float3', '줄의 왼쪽 절반 색'], ['ColorB', 'float3', '줄의 오른쪽 절반 색']],
  params: [['times', 'Times', 1, 12, 1]],
  uniforms: S => ({ Times: S.times, ColorA: [.16, .3, .62], ColorB: [.98, .74, .36] }),
  tests: [{ times: 5 }, { times: 3 }],
  view: { dist: 3.1, yaw: 0, pitch: 0 }, ground: null, play: () => null, state: { times: 5 },
  story: [
    { h: '질문 만들기', t: `목표를 보고 질문을 하나 만듭니다. "이 픽셀은 한 줄의 오른쪽 절반에 있는가"입니다. 답이 1이면 ColorB, 0이면 ColorA입니다.` },
    { h: '반복 만들기', t: `한 줄 안에서의 자리가 필요합니다. 가로 자리에 횟수를 곱하고 소수만 남깁니다. 결과를 cell에 담고, 색 자리에 float3(cell, cell, cell)을 넣어 눈으로 확인합니다.` },
    { h: '둘로 나누기', t: `cell이 0.5보다 크면 1이 되게 합니다. {{step}}은 기준을 먼저, 비교할 값을 나중에 넣습니다. 이름은 mask로 합니다.` },
    { h: '색 고르기', t: `{{lerp}}에 두 색과 mask를 넣습니다. 숫자 5를 직접 적었다면 Times로 바꿉니다. 막대를 움직여도 목표와 같아야 통과입니다.` },
  ],
  why: [['if로 쓰면', `if (cell > 0.5) color = ColorB;로 써도 됩니다. 결과가 같으면 통과합니다. 나중에 경계를 부드럽게 하고 싶으면 step을 smoothstep으로 바꾸는 쪽이 쉽습니다.`], ['견주는 방법', `막대의 값을 몇 가지로 바꾸면서 두 그림의 픽셀을 하나씩 비교합니다. 거의 모든 픽셀이 같으면 통과입니다.`]],
  uses: [['바닥 표시', '횡단보도와 위험 구역의 무늬에 씁니다.'], ['진행 표시', '시간을 더하면 줄이 흘러가는 로딩 표시가 됩니다.']],
  mistakes: ['step에 넣는 순서를 바꿉니다. 두 색이 서로 뒤바뀝니다.', 'frac을 빼먹습니다. 왼쪽 끝을 지나면 모두 1보다 커서 한 색이 됩니다.'],
  now: S => ({ Times: fmt(S.times, 0) }),
});
