// 코드 읽는 법. 셰이더 파일 하나가 어떤 묶음으로 되어 있는지 본다. 칸의 설명은 ../reading.js 에 있다.
import { fmt } from '../../lab/engine.js';
import { chip } from '../example.js';
import { reading } from '../reading.js';
import { ball } from '../mesh.js';
import src from '../code/rfile.hlsl?raw';

const rgb = S => [S.red, S.green, S.blue];
export default reading({
  id: 'rfile', src,
  short: '파일의 구조',
  title: '셰이더 파일의 네 묶음',
  lead: `셰이더 파일은 길어 보여도 받는 값, 넘기는 값, 꼭짓점 함수, 픽셀 함수로 나뉩니다. 묶음을 먼저 나누면 읽을 곳이 줄어듭니다.`,
  terms: ['cbuffer', 'struct', 'VSMain', 'PSMain', 'register'],
  pics: [['out', '이 코드가 그린 그림']], mesh: ball(),
  params: [['red', 'BaseColor 빨강', 0, 1, .01], ['green', 'BaseColor 초록', 0, 1, .01], ['blue', 'BaseColor 파랑', 0, 1, .01], ['ambient', 'Ambient', 0, 1, .01]],
  uniforms: S => ({ BaseColor: rgb(S), Ambient: S.ambient }),
  view: { dist: 3.6, yaw: -30, pitch: 18 }, ground: null, play: () => null,
  state: { red: .95, green: .55, blue: .3, ambient: .25 },
  lines: [
    ['float light = saturate(dot(N, LightDir));', '표면이 빛을 마주 보는 정도를 구해서 light에 담습니다. 0이면 어둡고 1이면 밝습니다.'],
    ['float3 color = BaseColor * lerp(Ambient, 1, light);', '물체의 색에 밝기를 곱해서 color에 담습니다. 가장 어두운 곳도 Ambient만큼은 밝습니다.'],
  ],
  find: [['물체의 색이 들어오는 줄을 찾아 누르기', 'float3 BaseColor;'], ['화면에 나갈 색을 내보내는 줄 누르기', 'return float4(color, 1);'], ['픽셀 함수가 시작되는 줄 누르기', 'float4 PSMain']],
  story: [
    { h: '네 묶음으로 나누기', t: `처음부터 끝까지 순서대로 읽지 않아도 됩니다. 빈 줄과 중괄호를 보고 네 묶음으로 먼저 나눕니다. 받는 값, 넘기는 값, 꼭짓점 함수, 픽셀 함수입니다.`, to: { hi: '' } },
    { h: '받는 값', t: `{{cbuffer}}로 시작하는 묶음은 CPU가 넣어 주는 값의 목록입니다. 계산은 없고 이름만 적혀 있습니다. 물체, 카메라, 빛, 머티리얼로 나뉘어 있습니다.`, to: { hi: 'cbuffer Object >> } ;; cbuffer Camera >> } ;; cbuffer Light >> } ;; cbuffer Material >> }' } },
    { h: '넘기는 값', t: `{{struct}}로 시작하는 묶음은 값 여러 개를 하나로 묶은 것입니다. VSInput은 메시에서 오는 값이고, VSOutput은 픽셀 함수로 넘어가는 값입니다.`, to: { hi: 'struct VSInput >> } ;; struct VSOutput >> }' } },
    { h: '꼭짓점 함수', t: `{{VSMain}}은 꼭짓점의 자리를 구합니다. 물체를 흔들거나 부풀리지 않는 셰이더에서는 거의 똑같이 생겼습니다. 그래서 처음에는 훑고 지나가도 됩니다.`, to: { hi: 'VSOutput VSMain >> }' } },
    { h: '픽셀 함수', t: `{{PSMain}}이 색을 정합니다. 어떤 효과인지 알고 싶으면 여기부터 읽습니다. 이 파일에서는 안쪽이 네 줄뿐입니다.`, to: { hi: 'float4 PSMain >> }' } },
    { h: '읽는 순서', t: `픽셀 함수의 return을 먼저 보고, 거기에 쓰인 이름을 위로 찾아 올라갑니다. 모르는 이름이 나오면 {{cbuffer}}와 {{struct}}에서 찾습니다. 이름을 누르면 같은 이름이 모두 표시됩니다.`, to: { hi: 'return float4(color, 1);', tok: 'color' } },
  ],
  why: [
    ['순서가 정해진 이유', `HLSL은 위에서 만든 이름만 아래에서 쓸 수 있습니다. 그래서 받는 값과 묶음이 위에 있고, 그것을 쓰는 함수가 아래에 있습니다.`],
    ['파일이 여러 개일 때', `긴 셰이더는 함께 쓰는 함수를 다른 파일에 두고 #include로 불러옵니다. 모르는 함수가 있으면 맨 위의 #include가 가리키는 파일을 찾습니다.`],
  ],
  uses: [['남이 쓴 코드 보기', '픽셀 함수를 먼저 찾으면 무슨 효과인지 빨리 알 수 있습니다.'], ['고칠 곳 찾기', '모양이 잘못됐으면 꼭짓점 함수, 색이 잘못됐으면 픽셀 함수를 봅니다.']],
  mistakes: ['첫 줄부터 한 줄씩 이해하려고 합니다. 받는 값은 어디에 쓰이는지 본 다음에 읽어야 뜻이 보입니다.', '함수 이름이 항상 VSMain과 PSMain이라고 생각합니다. 이름은 직접 정하는 것이라서 다를 수 있고, SV_Target이 붙은 함수가 픽셀 함수입니다.'],
  now: S => ({ BaseColor: `(${rgb(S).map(x => fmt(x, 2)).join(', ')})`, Ambient: fmt(S.ambient, 2) }),
  calc: S => `${chip(rgb(S), `BaseColor (${rgb(S).map(x => fmt(x, 2)).join(', ')})`)}<div>막대는 cbuffer Material에 들어갈 값을 바꿉니다. 코드는 그대로입니다.</div>`,
});
