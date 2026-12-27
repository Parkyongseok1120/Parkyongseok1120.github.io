// 코드 읽는 법. uv 하나가 메시에서 픽셀까지 가는 길을 이름으로 따라간다.
import { reading } from '../reading.js';
import { board } from '../mesh.js';
import src from '../code/rname.hlsl?raw';

export default reading({
  id: 'rname', src, part: 'struct VSInput',
  short: '값 따라가기',
  title: '이름을 따라 값이 온 곳 찾기',
  lead: `값 하나가 메시에서 화면까지 가는 동안 이름 앞의 v, o, i가 바뀝니다. 이름표를 보면 어디에서 와서 어디로 가는지 알 수 있습니다.`,
  terms: ['v', 'o', 'i', 'TEXCOORD0', 'SV_Position', 'SV_Target'],
  pics: [['out', '이 코드가 그린 그림']], mesh: board(),
  params: [['red', 'BaseColor 빨강', 0, 1, .01], ['green', 'BaseColor 초록', 0, 1, .01], ['blue', 'BaseColor 파랑', 0, 1, .01]],
  uniforms: S => ({ BaseColor: [S.red, S.green, S.blue] }),
  view: { dist: 3.1, yaw: 0, pitch: 0 }, ground: null, play: () => null,
  state: { red: .45, green: .75, blue: 1 },
  lines: [['float3 color = BaseColor * i.uv.y;', '머티리얼의 색에 세로 자리를 곱합니다. 위는 0이라 검고 아래로 갈수록 원래 색이 나옵니다.']],
  find: [['uv를 픽셀 쪽으로 넘기는 줄 누르기', 'o.uv'], ['넘어온 uv를 쓰는 줄 누르기', 'float3 color'], ['GPU가 화면 위치로 읽는 값의 줄 누르기', 'float4 posCS']],
  story: [
    { h: '메시에서 출발', t: `uv는 메시에 저장되어 있습니다. VSInput에 적힌 TEXCOORD0이라는 이름표를 보고 GPU가 이 자리에 넣어 줍니다.`, to: { hi: 'struct VSInput >> }', tok: 'uv' } },
    { h: 'v는 들어온 것', t: `{{v}}는 VSMain이 받은 묶음의 이름입니다. v.uv는 들어온 묶음에서 uv를 꺼내라는 뜻입니다. 점은 "의"라고 읽으면 됩니다.`, to: { hi: 'VSOutput VSMain ;; o.uv', tok: 'v' } },
    { h: 'o는 내보낼 것', t: `{{o}}는 내보낼 묶음입니다. 등호 왼쪽에 o가 있으면 다음 단계로 넘길 값을 채우는 줄입니다.`, to: { hi: 'VSOutput o; >> return o;', tok: 'o' } },
    { h: 'i는 넘어온 것', t: `픽셀 함수에서는 넘어온 묶음을 {{i}}로 받습니다. VSOutput의 이름표가 같아서 o.uv에 넣은 값이 i.uv로 나옵니다. 오는 동안 세 꼭짓점의 값이 섞였습니다.`, to: { hi: 'struct VSOutput >> } ;; float4 PSMain ;; float3 color', tok: 'uv' } },
    { h: 'SV_가 붙은 이름표', t: `TEXCOORD는 우리가 번호를 정해서 쓰는 칸입니다. SV_로 시작하는 이름표는 GPU가 직접 읽습니다. {{SV_Position}}은 화면의 자리이고 {{SV_Target}}은 화면의 색입니다.`, to: { hi: 'float4 posCS ;; float4 PSMain' } },
    { h: '앞에 아무것도 없으면', t: `BaseColor처럼 점도 없고 이 함수에서 만든 적도 없는 이름은 cbuffer에서 온 값입니다. 모든 픽셀에서 같은 값입니다. 대문자로 시작하게 적는 경우가 많습니다.`, to: { hi: 'float3 color', tok: 'BaseColor' }, then: { red: 1, green: .5, blue: .3 } },
  ],
  why: [
    ['v, o, i는 정해진 이름이 아님', `input, output, In, Out으로 적는 사람도 많습니다. 함수의 괄호 안에 적힌 이름을 보면 무엇으로 부르는지 알 수 있습니다.`],
    ['이름표가 다르면', `넘기는 쪽과 받는 쪽의 이름표가 다르면 값이 이어지지 않습니다. 같은 struct를 함께 쓰면 어긋날 일이 없습니다.`],
  ],
  uses: [['값의 출처 찾기', '이상한 값이 나오면 이름을 따라 처음 채운 줄까지 올라갑니다.'], ['값 하나 더 넘기기', 'VSOutput에 한 줄, VSMain에 한 줄을 더하면 픽셀에서 쓸 수 있습니다.']],
  mistakes: ['VSOutput에 이름만 더하고 VSMain에서 채우지 않습니다. 정해지지 않은 값이 넘어갑니다.', 'cbuffer의 값도 섞여서 온다고 생각합니다. 섞이는 것은 VSOutput에 넣은 값뿐입니다.'],
  now: () => ({ v: 'posOS, uv', o: 'posCS, uv', i: 'posCS, uv' }),
  calc: () => `<div>메시의 TEXCOORD0</div><div>v.uv <b>꼭짓점의 값</b></div><div>o.uv <b>넘길 값</b></div><div>i.uv <b>섞인 값</b></div><div>i.uv.y <b>그 가운데 세로</b></div>`,
});
