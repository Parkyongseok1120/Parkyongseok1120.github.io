// 표면 예제. 빛과 카메라의 가운데 방향으로 하이라이트를 만든다. 칸의 설명은 ../example.js 에 있다.
import { D2R, fmt } from '../../lab/engine.js';
import { example, behind } from '../example.js';
import { tipOf } from '../spot.js';
import { BASE, SPOTS, shineOf, work } from '../works/highlight.js';
import { ball, box, knot } from '../mesh.js';
import vs from '../code/common.vert?raw';
import fs from '../code/highlight.frag?raw';

const KNOT = knot(); SPOTS.knot = tipOf(KNOT, [.6, .4, .7]);

export default example({
  id: 'highlight',
  short: '하이라이트',
  title: '하이라이트',
  lead: `빛이 카메라 쪽으로 튕겨 오는 곳에 밝은 점을 더하면 매끈한 표면처럼 보입니다.`,
  terms: ['N', 'V', 'H', 'shine', 'Sharpness', 'ShineStrength', 'pow', 'step'],
  math: ['vops'],
  pics: [['diff', '빛만'], ['spec', '하이라이트를 더한 것']],
  shapes: [['ball', '공', ball()], ['knot', '매듭', KNOT], ['box', '상자', box()]],
  params: [['sharp', '날카로움', 2, 256, 1], ['strength', '세기', 0, 1, .01], ['around', '빛 방향', -180, 180, 1, '°'], ['up', '빛 높이', -80, 80, 1, '°']],
  passes: [{ vs, fs }],
  spots: SPOTS, work,
  hint: '그림을 누르면 그 픽셀의 색을 계산하고, 끌면 보는 방향이 바뀝니다',
  uniforms: (S, k) => ({ BaseColor: BASE, Sharpness: S.sharp, ShineStrength: k === 'spec' ? S.strength : 0 }),
  view: { dist: 5.4, yaw: -52, pitch: 18 },
  state: { sharp: 40, strength: .8 },
  story: [
    { h: '빛이 튕겨 오는 곳', t: `숟가락을 보면 빛이 눈으로 튕겨 오는 곳만 하얗게 반짝입니다. 그 자리를 찾으려고 빛과 카메라의 가운데 방향인 {{H}}를 구합니다. 노멀이 H와 같은 곳에서 빛이 카메라로 튕겨 옵니다.`, to: { shape: 'ball', sharp: 40, strength: .8, around: 35, up: 40, pic: 'spec' } },
    { h: '여러 번 곱해 모으기', t: `노멀과 H가 얼마나 비슷한지 {{dot}}으로 구하고, {{pow}}로 여러 번 곱합니다. 1보다 조금만 작아도 금방 0에 가까워집니다. 그래서 밝은 점이 작게 모입니다.`, to: { shape: 'ball', sharp: 4, strength: .8, around: 35, up: 40, pic: 'spec' }, then: { sharp: 200 } },
    { h: '색에 더하기', t: `하이라이트는 표면의 색에 곱하지 않고 더합니다. 그래서 빨간 물체에도 빛의 색인 흰 점이 생깁니다.`, to: { shape: 'knot', sharp: 40, strength: 0, around: 35, up: 40, pic: 'spec' }, then: { strength: 1 } },
    { h: '카메라를 돌리기', t: `그림을 끌어서 보는 방향을 바꾸면 밝은 점이 따라 움직입니다. 왼쪽 그림의 밝은 면은 그대로인데, 그 식에는 카메라로 가는 방향인 {{V}}가 없기 때문입니다.`, to: { shape: 'ball', sharp: 60, strength: .9, around: 35, up: 40, pic: 'spec' } },
    { h: '빛을 등진 면', t: `빛이 옆에 있으면 빛을 등진 면에서도 노멀과 H가 비슷해질 수 있습니다. {{step}}으로 빛이 닿지 않는 곳의 하이라이트를 지웁니다.`, to: { shape: 'ball', sharp: 6, strength: 1, around: 35, up: 20, pic: 'spec' }, then: { around: -140 } },
  ],
  why: [
    ['날카로움과 밝기', `이 식에서는 날카로움을 올리면 점이 작아질 뿐 더 밝아지지 않습니다. 실제 표면은 매끈할수록 같은 빛이 좁은 곳에 모여 밝아지고, 언리얼의 Roughness는 이것까지 계산합니다.`],
    ['평평한 면에서는', `상자는 한 면의 노멀이 모두 같지만 V가 자리마다 조금씩 다릅니다. 그래서 빛과 카메라의 자리가 맞을 때만 면에 흐린 점이 나타납니다.`],
    ['금속의 하이라이트', `금속은 하이라이트에도 표면의 색이 묻습니다. 금처럼 보이게 하려면 흰색 대신 표면의 색을 곱해 더합니다.`],
  ],
  uses: [
    ['젖은 표면', '비가 오면 날카로움과 세기를 올립니다.'],
    ['재질 구분', '색이 같아도 고무와 플라스틱을 다르게 보이게 합니다.'],
    ['눈동자', '작고 밝은 점 하나로 눈에 생기를 줍니다.'],
  ],
  mistakes: [
    'V를 거꾸로 구합니다. 카메라 위치에서 표면 위치를 빼야 카메라로 가는 방향입니다.',
    '버텍스 셰이더에서 V의 길이를 1로 맞춰 넘깁니다. 큰 면에서 방향이 틀어지므로 픽셀에서 구합니다.',
    '넓은 면에 날카로움을 아주 크게 줍니다. 점이 픽셀보다 작아져 움직일 때 반짝거립니다.',
  ],
  missions: [
    { t: '밝은 점의 한가운데를 눌러 N과 H의 dot이 0.99를 넘는 것 확인하기', c: S => S.spot?.shape === S.shape && shineOf(work[0].vals(S))[0] > .99 },
    { t: '날카로움을 200 이상으로 올려 유리구슬처럼 만들기', c: S => S.shape === 'ball' && S.sharp >= 200 },
    { t: '날카로움을 8 이하, 세기를 0.3 이하로 내려 고무처럼 만들기', c: S => S.sharp <= 8 && S.strength <= .3 },
    { t: '빛을 물체 뒤로 보내 점이 가장자리로 가는 것 보기', c: S => behind(S) },
  ],
  now: S => ({ Sharpness: fmt(S.sharp, 0), ShineStrength: fmt(S.strength, 2) }),
  calc: S => `<div>노멀과 H가 이루는 각마다 하이라이트</div>${[0, 5, 10, 20, 40].map(a => `<div>${a}°: ${fmt(Math.cos(a * D2R), 3)}<sup>${fmt(S.sharp, 0)}</sup> = <b>${fmt(Math.cos(a * D2R) ** S.sharp, 3)}</b></div>`).join('')}`,
});
