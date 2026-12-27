// 코드 읽는 법. 등호, 부등호, 물음표처럼 자주 나오는 기호를 본다.
import { fmt } from '../../lab/engine.js';
import { reading } from '../reading.js';
import { board } from '../mesh.js';
import src from '../code/rsym.hlsl?raw';

export default reading({
  id: 'rsym', src, part: 'float4 PSMain',
  short: '기호 읽기',
  title: '자주 나오는 기호',
  lead: `등호, 부등호, 물음표 같은 기호의 뜻을 알면 처음 보는 줄도 소리 내어 읽을 수 있습니다.`,
  terms: ['Width', 'ColorA', 'ColorB', 'bool', 'if'],
  pics: [['out', '이 코드가 그린 그림']], mesh: board(),
  params: [['width', 'Width', 0, .9, .01]],
  uniforms: S => ({ Width: S.width, ColorA: [.98, .7, .3], ColorB: [.2, .3, .55] }),
  view: { dist: 3.1, yaw: 0, pitch: 0 }, ground: null, play: () => null,
  state: { width: .3 },
  lines: [
    ['float x = i.uv.x;', 'i의 uv에서 가로를 꺼내 x에 담습니다.'],
    ['float edge = Width;', 'Width의 값을 edge에 담습니다.'],
    ['edge += 0.1;', 'edge에 0.1을 더해서 다시 edge에 담습니다. edge = edge + 0.1과 같습니다.'],
    ['bool inside = x < edge;', 'x가 edge보다 작으면 참, 아니면 거짓을 inside에 담습니다.'],
    ['float3 color = inside ? ColorA : ColorB;', 'inside가 참이면 ColorA, 거짓이면 ColorB를 color에 담습니다.'],
    ['if (i.uv.y > 0.5 && inside)', '아래쪽 절반이면서 inside가 참일 때만 다음 중괄호 안을 실행합니다.'],
    ['color *= 0.5;', 'color에 0.5를 곱해서 다시 color에 담습니다. 절반만큼 어두워집니다.'],
  ],
  find: [['둘 가운데 하나를 고르는 줄 누르기', 'float3 color = inside'], ['어둡게 만드는 줄 누르기', 'color *= 0.5;']],
  missions: [{ t: '주황색이 화면의 절반을 덮게 Width 맞추기', c: S => Math.abs(S.width - .4) < .015 }],
  story: [
    { h: '등호는 담기', t: `등호는 같다는 뜻이 아닙니다. 오른쪽을 먼저 계산해서 왼쪽 이름에 담으라는 뜻입니다. 줄 끝의 세미콜론은 문장의 마침표입니다.`, to: { hi: 'float x = i.uv.x; ;; float edge = Width;', width: .3 } },
    { h: '더해서 다시 담기', t: `+=는 왼쪽 값에 오른쪽을 더해서 다시 왼쪽에 담습니다. -=, *=, /=도 같은 방법으로 읽습니다.`, to: { hi: 'edge += 0.1;', width: .3 }, then: { width: .6 } },
    { h: '비교의 결과', t: `부등호는 참이나 거짓을 만듭니다. 이런 값을 담는 형식이 {{bool}}입니다. 같은지 물어볼 때는 등호를 두 번 써서 ==로 적습니다.`, to: { hi: 'bool inside = x < edge;', width: .3 } },
    { h: '물음표와 콜론', t: `물음표 앞이 참이면 콜론 왼쪽, 거짓이면 콜론 오른쪽입니다. 이 줄은 "안쪽이면 ColorA, 아니면 ColorB"라고 읽습니다.`, to: { hi: 'float3 color = inside', width: .3 } },
    { h: '조건이 맞을 때만', t: `{{if}}는 괄호 안이 참일 때만 중괄호 안을 실행합니다. &&는 그리고, ||는 또는, 앞에 붙은 느낌표는 반대입니다. 그래서 아래쪽의 주황색만 어두워집니다.`, to: { hi: 'if (i.uv.y >> }', width: .3 } },
  ],
  why: [
    ['중괄호가 하는 일', `중괄호는 여러 줄을 한 묶음으로 만듭니다. if 뒤에 한 줄만 있으면 중괄호를 빼기도 합니다. 그때는 바로 다음 한 줄만 조건에 걸립니다.`],
    ['비교를 step으로 쓰는 경우', `셰이더에서는 x < edge 대신 step(x, edge)를 많이 씁니다. 참과 거짓 대신 1과 0이 나와서 바로 곱하거나 섞을 수 있습니다.`],
  ],
  uses: [['색 고르기', '물음표와 콜론으로 두 색 가운데 하나를 고릅니다.'], ['일부만 바꾸기', 'if로 체력이 낮을 때만 붉게 만드는 식으로 씁니다.']],
  mistakes: ['if 안에서 등호를 하나만 씁니다. 비교가 아니라 담기가 되어 뜻이 달라집니다.', 'color *= 0.5를 color가 0.5가 된다고 읽습니다. 원래 색에 0.5를 곱한 것입니다.'],
  now: S => ({ Width: fmt(S.width, 2) }),
  calc: S => `<div>edge = ${fmt(S.width, 2)} + 0.1 = <b>${fmt(S.width + .1, 2)}</b></div><div>가로 자리가 ${fmt(S.width + .1, 2)}보다 작은 픽셀에서 inside가 참입니다.</div>`,
});
