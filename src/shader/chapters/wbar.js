// 직접 써 보기 3. 체력 바.
import { fmt } from '../../lab/engine.js';
import { writing } from '../writing.js';
import { board, put } from '../mesh.js';
import src from '../code/wbar.hlsl?raw';

export default writing({
  id: 'wbar', src, mesh: put(board(), [1, 1.25, .28], [0, 0, 0]),
  short: '체력 바',
  title: '체력 바 직접 쓰기',
  lead: `체력이 남은 만큼만 색을 채우고, 30%보다 적으면 다른 색으로 바꿉니다.`,
  terms: ['Ratio', 'ColorA', 'ColorB', 'BackColor'],
  start: `float3 color = BackColor;\nreturn float4(color, 1);`,
  use: [['i.uv', 'float2', '바의 자리. 왼쪽 끝이 0, 오른쪽 끝이 1입니다'], ['Ratio', 'float', '남은 체력. 0에서 1입니다'], ['ColorA', 'float3', '평소의 색'], ['ColorB', 'float3', '체력이 0.3보다 적을 때의 색'], ['BackColor', 'float3', '빈 곳의 색']],
  params: [['ratio', 'Ratio', 0, 1, .01]],
  uniforms: S => ({ Ratio: S.ratio, ColorA: [.36, .82, .45], ColorB: [.94, .32, .28], BackColor: [.14, .15, .2] }),
  tests: [{ ratio: .7 }, { ratio: .2 }, { ratio: .45 }],
  view: { dist: 3.4, yaw: 0, pitch: 0 }, ground: null, play: () => ({ ms: 4000, lin: true, at: u => ({ ratio: 1 - u }) }), state: { ratio: .7 },
  story: [
    { h: '질문이 두 개', t: `"이 픽셀은 채워진 쪽인가"와 "체력이 30%보다 적은가"입니다. 첫 번째는 픽셀마다 답이 다르고, 두 번째는 모든 픽셀의 답이 같습니다.` },
    { h: '채울 곳 찾기', t: `가로 자리가 Ratio보다 작으면 채웁니다. step(i.uv.x, Ratio)를 쓰면 채울 곳이 1이 됩니다. 막대를 움직여 확인합니다.` },
    { h: '색 바꾸기', t: `채울 색을 먼저 정합니다. 물음표와 콜론을 쓰면 한 줄입니다. Ratio가 0.3보다 작으면 ColorB, 아니면 ColorA입니다.` },
    { h: '합치기', t: `빈 곳의 색과 채울 색을 첫 번째 답으로 섞습니다. 막대를 0.3 앞뒤로 움직여서 색이 바뀌는지 봅니다.` },
  ],
  why: [['UI에서 셰이더를 쓰는 이유', `이미지를 여러 장 겹치지 않고 숫자 하나만 넘기면 됩니다. 깎인 만큼 천천히 따라오는 흰 막대도 값 하나를 더 받아 같은 방법으로 만듭니다.`]],
  uses: [['체력과 기력', '값 하나로 길이와 색을 모두 정합니다.'], ['시전 막대', 'Ratio에 지난 시간의 비율을 넣습니다.']],
  mistakes: ['색을 바꾸는 조건에 i.uv.x를 씁니다. 바의 왼쪽만 빨갛게 됩니다.', 'Ratio에 72처럼 0에서 1이 아닌 값을 넣습니다. 전체 체력으로 나눈 값을 넣어야 합니다.'],
  now: S => ({ Ratio: fmt(S.ratio, 2) }),
});
