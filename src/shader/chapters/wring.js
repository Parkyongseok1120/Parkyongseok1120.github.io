// 직접 써 보기 2. 고리.
import { fmt } from '../../lab/engine.js';
import { writing } from '../writing.js';
import { board } from '../mesh.js';
import src from '../code/wring.hlsl?raw';

export default writing({
  id: 'wring', src, mesh: board(),
  short: '고리',
  title: '고리 직접 쓰기',
  lead: `가운데가 뚫린 고리를 만듭니다. 큰 원에서 작은 원을 빼는 생각이 필요합니다.`,
  terms: ['Radius', 'Width', 'CircleColor', 'BackColor', 'length'],
  start: `float d = length(i.uv - 0.5);\nfloat3 color = float3(d, d, d);\nreturn float4(color, 1);`,
  use: [['i.uv', 'float2', '표면의 자리'], ['Radius', 'float', '고리의 바깥 반지름'], ['Width', 'float', '고리의 두께'], ['CircleColor', 'float3', '고리의 색'], ['BackColor', 'float3', '바탕의 색']],
  params: [['radius', 'Radius', .15, .5, .01], ['width', 'Width', .02, .15, .01]],
  uniforms: S => ({ Radius: S.radius, Width: S.width, CircleColor: [.45, .95, .75], BackColor: [.1, .14, .26] }),
  tests: [{ radius: .38, width: .1 }, { radius: .28, width: .06 }],
  view: { dist: 3.1, yaw: 0, pitch: 0 }, ground: null, play: () => null, state: { radius: .38, width: .1 },
  story: [
    { h: '거리부터 보기', t: `처음 코드는 가운데에서 떨어진 거리를 흑백으로 보여 줍니다. 가운데가 0이라 검습니다. 이 값 하나로 고리를 만들 수 있습니다.` },
    { h: '질문 만들기', t: `"거리가 바깥 반지름보다 짧고, 안쪽 반지름보다 긴가"입니다. 안쪽 반지름은 Radius에서 Width를 뺀 값입니다.` },
    { h: '원 두 개', t: `step(d, Radius)는 큰 원 안에서 1입니다. 같은 방법으로 작은 원도 만듭니다. 하나씩 화면에 꺼내서 확인합니다.` },
    { h: '빼서 구멍 내기', t: `큰 원에서 작은 원을 빼면 겹친 곳이 0이 되고 고리만 1로 남습니다. 그 값으로 두 색을 섞습니다.` },
  ],
  why: [['다른 풀이', `abs(d - 가운데 반지름)이 두께의 절반보다 작은지 비교해도 같은 고리가 나옵니다. 답은 하나가 아닙니다.`]],
  uses: [['선택 표시', '고른 캐릭터의 발밑에 고리를 그립니다.'], ['재사용 대기 시간', '각도를 함께 쓰면 돌아가면서 차는 고리가 됩니다.']],
  mistakes: ['작은 원에서 큰 원을 뺍니다. 음수가 되어 고리가 보이지 않습니다.', 'i.uv의 길이를 바로 구합니다. 왼쪽 위 모서리에서 잰 거리가 됩니다.'],
  now: S => ({ Radius: fmt(S.radius, 2), Width: fmt(S.width, 2) }),
});
