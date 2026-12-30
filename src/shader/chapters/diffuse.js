// 기초 예제. 표면이 빛을 마주 보는 정도로 밝기를 정한다. 칸의 설명은 ../example.js 에 있다.
import { fmt } from '../../lab/engine.js';
import { example, chip, behind } from '../example.js';
import { spotOf, tipOf } from '../spot.js';
import { BASE, SPOTS, shade, work } from '../works/diffuse.js';
import { ball, box, knot } from '../mesh.js';
import vs from '../code/common.vert?raw';
import fs from '../code/diffuse.frag?raw';

const KNOT = knot(); SPOTS.knot = tipOf(KNOT, [.6, .4, .7]);
const here = S => shade(work[0].vals(S));

export default example({
  id: 'diffuse',
  short: '빛 받기',
  title: '빛 받기',
  lead: `표면이 빛을 마주 볼수록 밝게 칠하면 납작해 보이던 물체에 입체감이 생깁니다.`,
  terms: ['normalWS', 'LightDir', 'dot', 'saturate', 'Ambient', 'BaseColor', 'UseLight'],
  math: ['vops'],
  pics: [['flat', '빛 없음'], ['lit', '빛 있음']],
  shapes: [['ball', '공', ball()], ['box', '상자', box()], ['knot', '매듭', KNOT]],
  params: [['around', '빛 방향', -180, 180, 1, '°'], ['up', '빛 높이', -80, 80, 1, '°'], ['ambient', '최소 밝기', 0, 1, .01]],
  passes: [{ vs, fs }],
  spots: SPOTS, work,
  hint: '그림을 누르면 그 픽셀의 색을 계산하고, 끌면 보는 방향이 바뀝니다',
  uniforms: (S, k) => ({ BaseColor: BASE, Ambient: S.ambient, UseLight: k === 'lit' ? 1 : 0 }),
  view: { dist: 5.4, yaw: -52, pitch: 18 },
  state: { ambient: 0, around: 0, up: 40 },
  story: [
    { h: '색만 칠했을 때', t: `모든 픽셀에 같은 색을 칠하면 공이 납작한 동그라미로 보입니다. 우리 눈은 밝은 곳과 어두운 곳의 차이로 모양을 알아봅니다.`, to: { shape: 'ball', ambient: 0, around: 0, up: 40, pic: 'flat' } },
    { h: '두 방향 비교하기', t: `표면이 보는 방향과 빛으로 가는 방향을 {{dot}}으로 비교합니다. 빛을 똑바로 마주 보면 1, 옆에서 받으면 0입니다. 이 숫자를 색에 곱하면 빛을 마주 보는 곳이 밝아집니다.`, to: { shape: 'ball', ambient: 0, around: 0, up: 40, pic: 'lit' }, then: { around: 80 } },
    { h: '뒤쪽은 0으로', t: `빛을 등진 쪽은 결과가 음수입니다. 빛이 물체를 0보다 어둡게 만들 수는 없으므로 {{saturate}}로 0에서 자릅니다.`, to: { shape: 'ball', ambient: 0, around: 80, pic: 'lit' }, then: { around: 150 } },
    { h: '어두운 곳 밝히기', t: `실제로는 주변에서 튕겨 온 빛이 있어서 뒤쪽도 완전히 검지 않습니다. 가장 간단한 방법은 가장 어두운 밝기인 {{Ambient}}를 정해 두는 것입니다.`, to: { shape: 'ball', ambient: 0, around: 110, up: 30, pic: 'lit' }, then: { ambient: .3 } },
    { h: '평평한 면', t: `상자는 면 하나의 노멀이 모두 같아서 면 전체가 한 밝기입니다. 빛을 돌리면 면마다 다른 때에 밝아집니다.`, to: { shape: 'box', ambient: .2, around: -20, up: 40, pic: 'lit' }, then: { around: 100 } },
  ],
  why: [
    ['비스듬하면 어두운 이유', `손전등을 비스듬히 비추면 같은 빛이 더 넓은 곳에 퍼집니다. 한 곳이 받는 양이 줄어서 어두워지고, 줄어드는 비율이 두 방향이 이루는 각의 cos입니다.`],
    ['자르지 않으면 생기는 일', `빛이 하나면 음수도 검게 보여서 티가 나지 않습니다. 빛이 둘이면 한쪽의 음수가 다른 빛의 밝기를 깎습니다.`],
    ['그림자와 다른 점', `이 계산은 표면의 방향만 봅니다. 앞에 다른 물체가 빛을 가리고 있는지는 알 수 없어서 드리운 그림자는 따로 구합니다.`],
  ],
  uses: [
    ['거의 모든 조명', '언리얼의 기본 머티리얼에도 이 계산이 들어 있습니다.'],
    ['간단한 조명', '모바일이나 작은 물체에는 이 계산만 써도 모양이 보입니다.'],
    ['다른 효과의 재료', '밝기를 단계로 끊으면 셀 셰이딩이 됩니다.'],
  ],
  mistakes: [
    '빛의 방향을 반대로 넣습니다. 밝은 쪽과 어두운 쪽이 뒤바뀝니다.',
    '한쪽은 월드 기준, 다른 쪽은 물체 기준으로 비교합니다. 물체를 돌리면 밝은 쪽이 같이 돌아갑니다.',
    '길이가 1이 아닌 방향을 넣습니다. 각도가 같아도 결과가 달라집니다.',
  ],
  missions: [
    { t: '그림에서 빛을 등진 픽셀을 눌러 dot이 음수인 것 확인하기', c: S => S.spot?.shape === S.shape && here(S)[0] < 0 },
    { t: '빛을 물체 뒤로 보내 앞쪽을 어둡게 만들기', c: S => behind(S) && S.ambient <= .3 },
    { t: '최소 밝기를 1로 올려 빛 없음과 비교하기', c: S => S.ambient >= .98 },
    { t: '빛 높이를 80°로 올려 상자의 윗면만 밝히기', c: S => S.shape === 'box' && S.up >= 78 },
  ],
  now: S => ({ Ambient: fmt(S.ambient, 2) }),
  calc: S => `${(([d, , k, c]) => chip(c, `고른 픽셀: dot ${fmt(d, 2)}, 밝기 ${fmt(k, 2)}`))(here(S))}<div>빛과 노멀이 이루는 각도에 따른 밝기</div>${[0, 45, 60, 90, 120].map(d => { const c = Math.cos(d * Math.PI / 180), l = Math.max(0, c), k = S.ambient + (1 - S.ambient) * l; return chip(BASE.map(x => x * k), `${d}°: dot ${fmt(Math.abs(c) < 1e-9 ? 0 : c, 2)}, 밝기 ${fmt(k, 2)}`); }).join('')}`,
});
