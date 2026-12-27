// 기초 예제. 가로가 긴 곳에서 원이 늘어나지 않게 비율을 맞춘다. 칸의 설명은 ../example.js 에 있다.
import { fmt } from '../../lab/engine.js';
import { example } from '../example.js';
import { board, put } from '../mesh.js';
import vs from '../code/common.vert?raw';
import fs from '../code/aspect.frag?raw';

const RATIO = { wide: 16 / 9, square: 1, tall: 9 / 16 }, plate = (w, h) => put(board(), [1, w, h], [0, 0, 0]);

export default example({
  id: 'aspect',
  short: '원 비율 맞추기',
  title: '찌그러지지 않는 원',
  lead: `UV는 가로와 세로가 모두 0~1이라서, 가로가 긴 화면에 그린 원은 비율을 맞추지 않으면 타원이 됩니다.`,
  terms: ['uv', 'p', 'Ratio', 'FixRatio', 'length', 'Radius'],
  pics: [['raw', '그대로'], ['fix', '비율을 맞춘 것']],
  shapes: [['wide', '16:9', plate(1.2, .675)], ['square', '1:1', plate(1, 1)], ['tall', '9:16', plate(.675, 1.2)]],
  params: [['radius', '반지름', .05, .6, .01]],
  passes: [{ vs, fs }],
  uniforms: (S, k) => ({ Radius: S.radius, Ratio: RATIO[S.shape], FixRatio: k === 'fix' ? 1 : 0 }),
  view: { dist: 3.7, yaw: 0, pitch: 0 },
  play: () => ({ ms: 4000, lin: true, at: u => ({ radius: .3 - .25 * Math.cos(6.283 * u) }) }),
  state: { radius: .35 },
  story: [
    { h: '타원이 되는 이유', t: `가로가 긴 판에서도 {{uv}}는 왼쪽 끝이 0, 오른쪽 끝이 1입니다. 그래서 가로 0.1이 세로 0.1보다 깁니다. 같은 0.1로 재면 원이 옆으로 늘어납니다.`, to: { shape: 'wide', radius: .35, pic: 'raw' } },
    { h: '가운데를 0으로', t: `먼저 uv에서 0.5를 빼서 가운데를 (0, 0)으로 만듭니다. 이렇게 옮긴 자리를 {{p}}라고 적었습니다. 그래야 비율을 곱해도 원이 가운데에 남습니다.`, to: { shape: 'wide', radius: .35, pic: 'raw' } },
    { h: '비율 곱하기', t: `{{Ratio}}는 가로를 세로로 나눈 값입니다. 가로 값에 곱하면 가로 0.1과 세로 0.1이 화면에서 같은 길이가 됩니다.`, to: { shape: 'wide', radius: .35, pic: 'fix' } },
    { h: '세로가 긴 화면', t: `세로가 길면 비율이 1보다 작습니다. 같은 식을 그대로 쓰면 되고, 정사각형이면 1을 곱해 달라지지 않습니다.`, to: { shape: 'tall', radius: .25, pic: 'fix' } },
  ],
  why: [
    ['세로를 기준으로 두는 이유', `가로에만 곱하면 세로 길이가 1인 자로 재는 것과 같습니다. 모니터의 가로 길이가 달라져도 원의 크기가 그대로입니다.`],
    ['비율을 어디서 얻는지', `셰이더는 판의 크기를 모릅니다. 화면의 가로와 세로 픽셀 수나 위젯의 크기를 CPU에서 넘겨받아 나눕니다.`],
    ['텍스처도 마찬가지', `정사각형 그림을 가로가 긴 판에 붙이면 옆으로 늘어납니다. UV의 가로에 비율을 곱하면 늘어나는 대신 반복됩니다.`],
  ],
  uses: [
    ['화면 가장자리 어둡게', '모니터의 비율과 상관없이 둥글게 어두워집니다.'],
    ['조준점과 게이지', '크기가 바뀌는 위젯에서도 원을 유지합니다.'],
    ['화면을 덮는 전환 효과', '원이 줄어들며 장면이 바뀌는 효과에 씁니다.'],
  ],
  mistakes: [
    '0.5를 빼기 전에 비율을 곱합니다. 원이 옆으로 밀려납니다.',
    '비율을 1.78로 적어 둡니다. 다른 비율의 모니터에서 다시 찌그러집니다.',
    '세로를 가로로 나눕니다. 원이 반대쪽으로 늘어납니다.',
  ],
  missions: [
    { t: '1:1로 바꿔 두 그림이 똑같아지는지 보기', c: S => S.shape === 'square' },
    { t: '16:9에서 맞춘 원이 위아래 끝에 닿게 하기', c: S => S.shape === 'wide' && Math.abs(S.radius - .5) < .011 },
    { t: '9:16에서 맞춘 원이 양옆 끝에 닿게 하기', c: S => S.shape === 'tall' && Math.abs(S.radius - .28) < .011 },
  ],
  now: S => ({ Ratio: fmt(RATIO[S.shape], 2), Radius: fmt(S.radius, 2) }),
  calc: S => { const r = RATIO[S.shape];
    return `<div>비율 = 가로 ÷ 세로 = ${fmt(r, 2)}</div><div>판의 세로를 1로 잰 원의 크기</div><div>그대로: 가로 ${fmt(S.radius * 2 * r, 2)}, 세로 ${fmt(S.radius * 2, 2)}</div><div>맞춘 것: 가로 <b>${fmt(S.radius * 2, 2)}</b>, 세로 <b>${fmt(S.radius * 2, 2)}</b></div>`; },
});
