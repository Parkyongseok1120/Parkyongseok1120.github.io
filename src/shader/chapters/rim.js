// 예제. 옆으로 누운 면을 밝혀 테두리를 만든다. 칸의 설명은 ../example.js 에 있다.
import { D2R, fmt } from '../../lab/engine.js';
import { example, behind } from '../example.js';
import { tipOf } from '../spot.js';
import { BASE, SPOTS, TINT, rimOf, work } from '../works/rim.js';
import { ball, box, knot } from '../mesh.js';
import vs from '../code/common.vert?raw';
import fs from '../code/rim.frag?raw';

const rim = (deg, p) => (1 - Math.cos(deg * D2R)) ** p;
const KNOT = knot(); SPOTS.knot = tipOf(KNOT, [.6, .4, .7]);

export default example({
  id: 'rim',
  short: '림 라이트',
  title: '림 라이트',
  lead: `림 라이트는 카메라에서 볼 때 옆으로 누운 면을 밝혀 물체의 테두리를 드러내는 방법입니다.`,
  terms: ['V', 'RimPower', 'RimStrength', 'RimColor', 'LitSideOnly', 'pow', 'saturate'],
  math: ['vops'],
  pics: [['mask', '테두리 값'], ['on', '색을 더한 것']],
  shapes: [['ball', '공', ball()], ['knot', '매듭', KNOT], ['box', '상자', box()]],
  params: [['power', '날카로움', 1, 8, .1], ['strength', '세기', 0, 2, .05], ['around', '빛 방향', -180, 180, 1, '°'], ['up', '빛 높이', -80, 80, 1, '°']],
  checks: [['lit', '빛을 받는 쪽만']],
  passes: [{ vs, fs }],
  spots: SPOTS, work,
  hint: '그림을 누르면 그 픽셀의 색을 계산하고, 끌면 보는 방향이 바뀝니다',
  uniforms: (S, k) => ({ RimPower: S.power, LitSideOnly: S.lit === 'on' ? 1 : 0, ...k === 'on' ? { BaseColor: BASE, RimColor: TINT, RimStrength: S.strength } : { BaseColor: [0, 0, 0], RimColor: [1, 1, 1], RimStrength: 1 } }),
  view: { dist: 5.4, yaw: -52, pitch: 18 },
  state: { power: 3, strength: 1, lit: 'off' },
  story: [
    { h: '카메라와 비교하기', t: `{{V}}는 표면에서 카메라로 가는 방향입니다. 노멀과 V를 {{dot}}으로 비교하면 카메라를 똑바로 보는 곳은 1, 옆으로 누운 곳은 0에 가깝습니다.`, to: { shape: 'ball', power: 1, strength: 1, lit: 'off', around: 35, up: 40, pic: 'mask' } },
    { h: '뒤집어서 테두리로', t: `1에서 빼면 가장자리가 밝아집니다. {{pow}}로 여러 번 곱하면 1에 가까운 값만 남아서 테두리가 얇아집니다.`, to: { shape: 'ball', power: 1, pic: 'mask' }, then: { power: 4 } },
    { h: '색 더하기', t: `이 값에 {{RimColor}}를 곱해 원래 색에 더합니다. 물체의 모양을 따라 테두리가 생깁니다.`, to: { shape: 'knot', power: 3, strength: 0, pic: 'on' }, then: { strength: 1.2 } },
    { h: '빛을 받는 쪽만', t: `빛의 밝기를 한 번 더 곱하면 빛을 받는 쪽에만 테두리가 남습니다. 뒤에서 비추는 빛처럼 보입니다.`, to: { shape: 'knot', lit: 'on', strength: 1.6, around: 35, pic: 'on' }, then: { around: -128 } },
    { h: '평평한 면에서는', t: `상자는 한 면 안에서 노멀이 모두 같습니다. 그래서 테두리가 생기지 않고 면 전체가 비슷하게 밝아집니다.`, to: { shape: 'box', lit: 'off', power: 2, strength: 1, around: 35, pic: 'on' } },
  ],
  why: [
    ['카메라를 돌리면 테두리도 움직이는 이유', `V는 카메라의 위치로 구합니다. 물체가 가만히 있어도 카메라가 움직이면 옆으로 누운 면이 바뀌어서 테두리의 자리도 바뀝니다.`],
    ['프레넬과의 관계', `물이나 유리는 비스듬히 볼수록 반사가 강해지고, 이것을 프레넬이라고 부릅니다. 림 라이트는 같은 모양의 식을 색을 더하는 데 씁니다. 언리얼의 Fresnel 노드도 이 식입니다.`],
    ['날카로움을 정하는 기준', `1이면 물체의 가운데까지 색이 번지고, 5를 넘으면 가장자리의 몇 픽셀에만 남습니다. 멀리서 보는 물체는 작은 값을 써야 테두리가 보입니다.`],
  ],
  uses: [
    ['배경과 떼어 놓기', '어두운 배경에서 캐릭터의 윤곽이 묻히지 않게 합니다.'],
    ['맞은 순간 표시', '세기를 짧게 올렸다가 내려서 맞은 것을 알립니다.'],
    ['보호막과 홀로그램', '가운데는 비우고 가장자리만 빛나게 합니다.'],
  ],
  mistakes: [
    'saturate를 빼먹습니다. 노멀을 보간한 곳에서 dot이 음수가 되면 1보다 큰 값이 나옵니다.',
    '바닥처럼 넓고 평평한 면에 씁니다. 멀리 있는 바닥 전체가 밝아집니다.',
    'V의 방향을 반대로 구합니다. dot이 음수가 되어 물체 전체가 밝아집니다.',
  ],
  missions: [
    { t: '가장자리를 눌러 rim이 0.5를 넘는 픽셀 찾기', c: S => S.spot?.shape === S.shape && rimOf(work[0].vals(S)) > .5 },
    { t: '날카로움을 6 이상으로 올려 얇은 테두리 만들기', c: S => S.power >= 6 },
    { t: '빛을 받는 쪽만 켜고 빛을 물체 뒤로 보내기', c: S => S.lit === 'on' && behind(S) },
    { t: '상자에서 세기를 1.5 이상으로 올려 보기', c: S => S.shape === 'box' && S.strength >= 1.5 },
  ],
  now: S => ({ RimPower: fmt(S.power, 1), RimStrength: fmt(S.strength, 2), LitSideOnly: S.lit === 'on' ? '1' : '0' }),
  calc: S => `<div>노멀과 V가 이루는 각마다 테두리 값</div>${[0, 45, 60, 75, 90].map(a => `<div>${a}°: (1 − ${fmt(Math.cos(a * D2R), 2)})<sup>${fmt(S.power, 1)}</sup> = <b>${fmt(rim(a, S.power), 3)}</b></div>`).join('')}`,
});
