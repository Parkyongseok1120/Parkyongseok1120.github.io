// 코드 읽는 법의 마무리. 처음 보는 셰이더 하나를 혼자 읽고 문제를 푼다.
import { fmt, pick } from '../../lab/engine.js';
import { reading } from '../reading.js';
import { knot } from '../mesh.js';
import src from '../code/rfull.hlsl?raw';

export default reading({
  id: 'rfull', src,
  short: '혼자 읽어 보기',
  title: '처음 보는 셰이더 읽기',
  lead: `설명이 없는 셰이더 하나를 앞에서 배운 순서로 읽습니다. 그림을 가리고 먼저 읽어 보면 더 좋습니다.`,
  terms: ['Times', 'Speed', 'Time', 'RimPower', 'smoothstep', 'frac'],
  pics: [['out', '이 코드가 그린 그림']], mesh: knot(),
  choices: [['show', '화면에 볼 값', [['', 'color'], ['glow', 'glow'], ['scan', 'scan'], ['rim', 'rim']]]],
  show: { glow: 'float3(glow, glow, glow)', scan: 'float3(scan, scan, scan)', rim: 'float3(rim, rim, rim)' },
  params: [['times', 'Times', 1, 16, .5], ['speed', 'Speed', 0, 3, .1], ['time', 'Time', 0, 10, .01], ['power', 'RimPower', .5, 6, .1]],
  uniforms: S => ({ ColorA: [.03, .1, .24], ColorB: [.4, .95, 1], Times: S.times, Speed: S.speed, Time: S.time, RimPower: S.power }),
  view: { dist: 4.4, yaw: -30, pitch: 14 }, ground: null,
  play: () => ({ ms: 10000, lin: true, at: u => ({ time: 10 * u }) }),
  state: { times: 7, speed: 1, time: 0, power: 1.8 },
  lines: [
    ['float Lines(float height)', '높이를 넣으면 숫자 하나를 돌려주는 함수입니다.'],
    ['float cell = frac(height * Times - Time * Speed);', '높이에 횟수를 곱하고 지난 시간만큼 뺀 다음 소수만 남깁니다. 0에서 1까지 오르는 일이 반복됩니다.'],
    ['return smoothstep(0.3, 0.7, cell);', '0.3보다 작으면 0, 0.7보다 크면 1이고 그 사이는 부드럽게 이어집니다.'],
    ['float rim =', '옆으로 비껴 보는 면일수록 큰 값입니다.'],
    ['float scan = Lines(i.posWS.z) * 0.35;', '월드에서 잰 높이로 줄무늬를 만들고 0.35를 곱해 약하게 합니다.'],
    ['float glow = saturate(rim + scan);', '테두리와 줄무늬를 더하고 1을 넘지 않게 자릅니다.'],
    ['float3 color = lerp(ColorA, ColorB, glow);', 'glow가 큰 곳일수록 ColorB가 많이 보입니다.'],
  ],
  find: [['줄무늬가 움직이게 하는 줄 누르기', 'float cell'], ['두 효과를 합치는 줄 누르기', 'float glow']],
  missions: [{ t: '줄무늬를 가장 넓게 만들고 움직임 멈추기', c: S => S.times <= 1.5 && S.speed === 0 }],
  story: [
    { h: '묶음 나누기', t: `받는 값, struct 두 개, VSMain, 직접 만든 함수 Lines, PSMain이 있습니다. VSMain은 앞에서 본 것과 같으니 지나갑니다. 받는 값에 Time과 Speed가 있으니 움직이는 효과일 것입니다.`, to: { hi: 'cbuffer Material >> } ;; float Lines ;; float4 PSMain', show: '' } },
    { h: 'return에서 올라가기', t: `color는 두 색을 glow로 섞은 것입니다. glow는 rim과 scan을 더한 것입니다. 이제 rim과 scan만 알면 됩니다.`, to: { hi: 'float glow >> return float4', tok: 'glow', show: 'glow' } },
    { h: '아는 것부터', t: `rim은 앞에서 본 테두리 식과 같습니다. 남은 것은 scan 하나입니다. Lines라는 함수에 높이를 넣고 있습니다.`, to: { hi: 'float rim ;; float scan', show: 'scan' } },
    { h: '함수 안으로', t: `{{frac}}은 소수만 남기는 함수라서 높이마다 0에서 1이 반복됩니다. 여기서 시간을 빼므로 무늬가 위로 올라갑니다. [재생]을 눌러 방향이 맞는지 확인합니다.`, to: { hi: 'float Lines >> }', tok: 'Time', show: '', time: 0 }, then: { time: 1.5 } },
    { h: '말로 정리하기', t: `"테두리가 빛나고, 가로줄이 위로 올라가는 홀로그램"입니다. 이 문장이 나왔으면 다 읽은 것입니다. 이제 문제로 확인합니다.`, to: { hi: '', show: '' } },
  ],
  why: [
    ['처음 볼 때의 순서', `묶음 나누기, 받는 값 훑기, return 찾기, 이름 따라 올라가기, 중간 값 꺼내 보기, 한 문장으로 정리하기입니다. 어떤 셰이더든 같은 순서로 읽습니다.`],
    ['시간을 빼면 위로 가는 이유', `무늬가 있던 높이를 h라고 하면 h * Times - Time * Speed가 같은 값이 되는 자리를 따라갑니다. 시간이 커지면 h도 커져야 같은 값이 되므로 위로 올라갑니다.`],
  ],
  uses: [['홀로그램과 스캔 효과', '지도, 투명한 아군 표시, 설치할 건물의 미리 보기에 씁니다.'], ['코드 리뷰', '바뀐 줄이 어떤 이름을 거쳐 화면까지 가는지 설명할 수 있습니다.']],
  mistakes: ['움직이는 효과를 멈춘 그림만 보고 읽습니다. Time이 있으면 시간을 움직여 봅니다.', '숫자 0.35의 뜻을 몰라서 멈춥니다. 다른 숫자로 바꿔 보면 무엇을 정하는지 바로 보입니다.'],
  now: S => ({ Times: fmt(S.times, 1), Speed: fmt(S.speed, 1), Time: fmt(S.time, 2), RimPower: fmt(S.power, 1) }),
  calc: S => { const c = 1 * S.times - S.time * S.speed, f = c - Math.floor(c); return `<div>높이가 1인 픽셀에서</div><div>1 × ${fmt(S.times, 1)} − ${fmt(S.time, 2)} × ${fmt(S.speed, 1)} = <b>${fmt(c, 2)}</b></div><div>소수만 남기면 <b>${fmt(f, 2)}</b></div><div>${f < .3 ? '0.3보다 작아서 줄이 없는 곳입니다.' : f > .7 ? '0.7보다 커서 줄이 있는 곳입니다.' : '0.3과 0.7 사이라서 줄의 가장자리입니다.'}</div>`; },
  quiz: [
    () => ({ q: '처음 보는 셰이더에서 효과가 무엇인지 빨리 알려면 어디부터 읽는 것이 좋을까요?', o: ['픽셀 함수의 return', '첫 번째 cbuffer', 'VSMain의 첫 줄', 'struct VSInput'], a: 0, why: '결과에서 시작해 필요한 이름만 거꾸로 찾아가면 읽을 줄이 줄어듭니다.' }),
    () => ({ q: 'color *= 0.5;를 바르게 읽은 것은?', o: ['color에 0.5를 곱해서 다시 color에 담는다', 'color를 0.5로 바꾼다', 'color가 0.5인지 비교한다', 'color에 0.5를 더한다'], a: 0, why: '*=는 곱한 다음 다시 담는다는 뜻입니다.' }),
    () => ({ q: 'float3 a = b > 0.5 ? c : d;에서 b가 0.2이면 a에는 무엇이 들어갈까요?', o: ['d', 'c', '0.2', '0.5'], a: 0, why: '0.2는 0.5보다 크지 않으므로 거짓이고, 콜론 오른쪽의 d가 들어갑니다.' }),
    () => ({ q: 'PSMain 안에 Glow라는 이름이 나오는데 이 함수에서 만든 적이 없고 앞에 점도 없습니다. 어디를 봐야 할까요?', o: ['cbuffer', 'struct VSInput', 'VSMain', 'SV_Target'], a: 0, why: 'CPU가 넣어 준 값일 때가 많습니다. cbuffer에서 이름을 찾습니다.' }),
    () => ({ q: 'saturate(dot(N, normalize(L)))에서 가장 먼저 계산되는 것은?', o: ['normalize(L)', 'dot', 'saturate', 'N'], a: 0, why: '괄호가 겹치면 가장 안쪽부터 계산합니다.' }),
    () => ({ q: '등호 왼쪽이 o.uv인 줄은 무엇을 하는 줄일까요?', o: ['다음 단계로 넘길 값을 채운다', '메시에서 값을 읽는다', '화면에 색을 쓴다', '두 값이 같은지 비교한다'], a: 0, why: 'o는 내보낼 묶음입니다. 여기에 담은 값이 픽셀 함수의 i로 들어옵니다.' }),
    () => { const [a, b, c] = pick([[.5, .8, .1], [.4, .5, .3], [.25, 2, .2]]), r = +(a * b + c).toFixed(3); return { q: `front가 ${a}, Strength가 ${b}, Ambient가 ${c}일 때 front * Strength + Ambient는 얼마일까요?`, n: r, tol: .005, why: `곱하기를 먼저 합니다. ${a} × ${b} = ${+(a * b).toFixed(3)}, 여기에 ${c}을 더하면 ${r}` }; },
    () => { const [e, w] = pick([[.3, .15], [.5, .2], [.2, .25]]), r = +(e + w).toFixed(2); return { q: `float edge = ${e}; 다음 줄이 edge += ${w}; 입니다. edge는 얼마가 될까요?`, n: r, tol: .005, why: `${e}에 ${w}을 더해서 다시 담으므로 ${r}` }; },
  ],
});
