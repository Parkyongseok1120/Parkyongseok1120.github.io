// 표면 예제. 비스듬히 볼수록 많이 비치게 한다. 칸의 설명은 ../example.js 에 있다.
import { D2R, fmt } from '../../lab/engine.js';
import { example } from '../example.js';
import { ball, knot, sheet } from '../mesh.js';
import vs from '../code/common.vert?raw';
import fs from '../code/mirror.frag?raw';

const BASE = [.66, .1, .14], WATER = [.06, .24, .32], SKY = [.2, .45, .85], HORIZON = [.86, .92, .98], GROUND = [.62, .5, .4];
const ratio = (deg, f0) => f0 + (1 - f0) * (1 - Math.cos(deg * D2R)) ** 5;

export default example({
  id: 'mirror',
  short: '프레넬 반사',
  title: '프레넬 반사',
  lead: `물과 유리는 똑바로 보면 속이 보이고 비스듬히 보면 주변이 비칩니다. 이 비율을 구해 물체의 색과 풍경을 섞습니다.`,
  terms: ['R', 'reflect', 'Sky', 'F0', 'fresnel', 'UseFresnel', 'V', 'pow', 'lerp'],
  math: ['vops'],
  pics: [['amount', '반사하는 비율'], ['on', '풍경을 섞은 것']],
  shapes: [['ball', '공', ball()], ['knot', '매듭', knot()], ['water', '물', sheet(40)]],
  params: [['f0', '똑바로 볼 때', 0, 1, .01], ['around', '빛 방향', -180, 180, 1, '°'], ['up', '빛 높이', -80, 80, 1, '°']],
  checks: [['same', '어디서나 같은 비율']],
  passes: [{ vs, fs }],
  uniforms: (S, k) => ({ BaseColor: S.shape === 'water' ? WATER : BASE, SkyColor: SKY, HorizonColor: HORIZON, GroundColor: GROUND, F0: S.f0, UseFresnel: S.same === 'on' ? 0 : 1, ShowAmount: k === 'amount' ? 1 : 0 }),
  view: { dist: 5.4, yaw: -52, pitch: 14 },
  state: { dist: 5.4, f0: .04, same: 'off', around: 10, up: 50 },
  story: [
    { h: '비치는 풍경 찾기', t: `{{reflect}}는 시선이 표면에서 튕겨 나가는 방향을 구합니다. 그 방향에 있는 풍경의 색을 칠하면 거울이 됩니다. 공의 위쪽에는 하늘이, 아래쪽에는 타일 바닥이 비칩니다.`, to: { dist: 5.4, shape: 'ball', f0: 1, same: 'off', around: 10, up: 50, pic: 'on' } },
    { h: '비스듬할수록 많이', t: `물이나 유리는 비스듬히 볼수록 많이 반사합니다. 이것을 프레넬이라고 부릅니다. 똑바로 보는 가운데는 4%이고, 가장자리로 갈수록 100%에 가까워집니다.`, to: { dist: 3.4, shape: 'ball', f0: .04, same: 'off', pic: 'amount' } },
    { h: '두 색 섞기', t: `구한 비율만큼 풍경의 색을 쓰고, 나머지는 물체의 색을 씁니다. 가운데에는 물체의 색이 남고 가장자리에는 풍경이 비칩니다.`, to: { dist: 3.4, shape: 'ball', f0: .04, same: 'off', pic: 'on' } },
    { h: '재질마다 다른 시작 값', t: `{{F0}}은 똑바로 볼 때 반사하는 비율입니다. 물은 0.02, 플라스틱은 0.04쯤이고 금속은 0.5를 넘습니다. 값을 올리면 가운데까지 풍경이 비칩니다.`, to: { dist: 5.4, shape: 'knot', f0: .04, same: 'off', pic: 'on' }, then: { f0: .85 } },
    { h: '물에서 확인하기', t: `그림을 끌어 카메라를 위아래로 옮겨 봅니다. 위에서 내려다보면 물의 색이 보이고, 낮은 곳에서 보면 하늘이 비칩니다.`, to: { dist: 5.4, shape: 'water', f0: .02, same: 'off', pic: 'on' } },
  ],
  why: [
    ['다섯 번 곱하는 이유', `실제 반사율을 구하는 식은 깁니다. 1에서 dot을 뺀 값을 다섯 번 곱하면 그 식과 거의 같은 곡선이 나와서 게임에서는 이 식을 씁니다. 만든 사람의 이름을 따서 슐릭 근사라고 부릅니다.`],
    ['림 라이트와의 차이', `두 식의 앞부분은 같습니다. 림 라이트는 정한 색을 더하고, 프레넬 반사는 풍경의 색으로 바꿉니다. 더하지 않고 섞어야 원래보다 밝아지지 않습니다.`],
    ['금속의 반사 색', `금속은 비치는 풍경에 금속의 색이 섞입니다. 금은 노랗게, 구리는 붉게 비칩니다. 그래서 금속은 F0을 숫자 하나가 아니라 빨강, 초록, 파랑마다 따로 정합니다.`],
  ],
  uses: [
    ['물과 유리', '발밑은 속이 보이고 먼 곳은 하늘이 비칩니다.'],
    ['자동차와 헬멧', '코팅된 표면의 가장자리에 주변이 비치게 합니다.'],
    ['젖은 바닥', '비가 오면 바닥의 반사를 올려 젖어 보이게 합니다.'],
  ],
  mistakes: [
    '반사를 더하기로 넣습니다. 가장자리가 하얗게 날아갑니다. 섞어야 합니다.',
    'reflect에 V를 그대로 넣습니다. reflect는 표면으로 들어오는 방향을 받으므로 −V를 넣습니다.',
    '프레넬 없이 어디서나 똑같이 비치게 합니다. 물이 회색 막을 씌운 것처럼 보입니다.',
  ],
  missions: [
    { t: '똑바로 볼 때의 비율을 0.9 이상으로 올려 금속처럼 만들기', c: S => S.f0 >= .9 },
    { t: '비율을 0.3쯤에 두고 어디서나 같은 비율을 켜서 차이 보기', c: S => S.same === 'on' && Math.abs(S.f0 - .3) < .06 },
    { t: '물에서 비율을 0.02로 맞추기', c: S => S.shape === 'water' && Math.abs(S.f0 - .02) < .006 && S.same === 'off' },
  ],
  now: S => ({ F0: fmt(S.f0, 2), UseFresnel: S.same === 'on' ? '0' : '1' }),
  calc: S => S.same === 'on' ? `<div>각도와 상관없이 <b>${fmt(S.f0, 2)}</b></div>` : `<div>노멀과 V가 이루는 각마다 반사하는 비율</div>${[0, 30, 60, 75, 85, 90].map(a => `<div>${a}°: ${fmt(S.f0, 2)} + ${fmt(1 - S.f0, 2)} × (1 − ${fmt(Math.cos(a * D2R), 2)})<sup>5</sup> = <b>${fmt(ratio(a, S.f0), 3)}</b></div>`).join('')}`,
});
