// 기초 예제. 거리를 0과 1로 나눠 원을 그린다. 칸의 설명은 ../example.js 에 있다.
import { fmt } from '../../lab/engine.js';
import { example, chip } from '../example.js';
import { board } from '../mesh.js';
import vs from '../code/common.vert?raw';
import fs from '../code/circle.frag?raw';

const CIRCLE = [1, .74, .36], BACK = [.14, .2, .42];

export default example({
  id: 'circle',
  short: '원 그리기',
  title: '원 그리기',
  lead: `중심에서 떨어진 거리를 구하고, 반지름보다 가까운 픽셀만 칠하면 원이 됩니다.`,
  terms: ['length', 'Center', 'Radius', 'smoothstep', 'Feather', 'mask', 'lerp'],
  pics: [['dist', '거리'], ['mask', '원']],
  shapes: [['board', '판', board()]],
  params: [['radius', '반지름', .02, .7, .01], ['feather', '경계 폭', .004, .5, .002], ['cx', '가로 위치', 0, 1, .01], ['cy', '세로 위치', 0, 1, .01]],
  passes: [{ vs, fs }],
  uniforms: (S, k) => ({ CircleColor: CIRCLE, BackColor: BACK, Center: [S.cx, S.cy], Radius: S.radius, Feather: S.feather, ShowDistance: k === 'dist' ? 1 : 0 }),
  view: { dist: 4.1, yaw: -16, pitch: 9 },
  play: () => ({ ms: 4000, lin: true, at: (u, v) => ({ radius: .02 + (v.radius - .02) * Math.abs(1 - 2 * u) }) }),
  state: { radius: .3, feather: .004, cx: .5, cy: .5 },
  story: [
    { h: '중심에서 떨어진 거리', t: `{{uv}}에서 중심의 자리를 빼고 {{length}}로 길이를 구하면 중심까지의 거리가 나옵니다. 그 거리를 밝기로 보았습니다. 가운데는 0이라서 검고, 멀어질수록 밝습니다.`, to: { radius: .3, feather: .004, cx: .5, cy: .5, pic: 'dist' } },
    { h: '반지름으로 나누기', t: `원은 중심에서 같은 거리에 있는 점을 이은 것입니다. 거리가 {{Radius}}보다 가까운 픽셀만 원의 색으로 칠합니다. 반지름을 늘리면 칠하는 픽셀이 많아집니다.`, to: { radius: .15, feather: .004, pic: 'mask' }, then: { radius: .4 } },
    { h: '경계를 부드럽게', t: `앞에서 본 {{smoothstep}}으로 경계를 잇습니다. 잇는 폭이 {{Feather}}이고, 넓히면 빛이 번지는 것처럼 보입니다.`, to: { radius: .3, feather: .004, pic: 'mask' }, then: { feather: .3 } },
    { h: '숫자로 색 고르기', t: `안쪽이 1, 바깥쪽이 0인 {{mask}}가 생겼습니다. {{lerp}}에 넣으면 바깥쪽은 배경색, 안쪽은 원의 색이 됩니다.`, to: { radius: .3, feather: .1, pic: 'mask' } },
    { h: '중심 옮기기', t: `{{Center}}를 바꾸면 거리를 재는 곳이 달라져서 원이 따라 움직입니다. 원을 들어서 옮긴 것이 아니라 모든 픽셀이 거리를 다시 잰 결과입니다.`, to: { radius: .2, feather: .01, cx: .5, cy: .5, pic: 'mask' }, then: { cx: .8, cy: .3 } },
  ],
  why: [
    ['if 대신 숫자를 쓰는 이유', `0과 1로 두면 모양끼리 계산할 수 있습니다. 두 원의 값을 곱하면 겹친 곳, 큰 쪽을 고르면 합친 곳, 한쪽에서 다른 쪽을 빼면 초승달이 됩니다.`],
    ['경계 폭이 0이면 안 되는 이유', `smoothstep은 두 기준의 차이로 나눕니다. 폭이 0이면 0으로 나누게 되어 결과를 믿을 수 없습니다.`],
    ['가로가 긴 화면에서', `UV는 가로와 세로가 모두 0~1입니다. 가로가 긴 곳에 그리면 원이 옆으로 늘어난 타원이 되므로, 거리를 구하기 전에 가로 값에 가로와 세로의 비율을 곱합니다.`],
  ],
  uses: [
    ['스킬 범위 표시', '바닥에 원이나 고리를 그립니다.'],
    ['화면 가장자리 어둡게', '화면 가운데에서 멀수록 어둡게 칠합니다.'],
    ['쿨타임 표시', '거리 대신 각도를 구해 비교하면 부채꼴이 됩니다.'],
  ],
  mistakes: [
    '안쪽과 바깥쪽이 뒤집힙니다. smoothstep은 거리가 멀수록 1이라서 1에서 빼야 안쪽이 1입니다.',
    '중심을 (0, 0)으로 둡니다. UV의 (0, 0)은 왼쪽 위라서 원의 4분의 1만 보입니다.',
    '경계를 너무 또렷하게 자릅니다. 가장자리의 픽셀이 계단처럼 보입니다.',
  ],
  missions: [
    { t: '반지름을 0.5로 맞춰 원을 판의 끝에 닿게 하기', c: S => Math.abs(S.radius - .5) < .006 && Math.abs(S.cx - .5) < .02 && Math.abs(S.cy - .5) < .02 },
    { t: '경계 폭을 0.4 이상으로 넓히기', c: S => S.feather >= .4 },
    { t: '중심을 왼쪽 위 모서리로 옮겨 4분의 1만 보이게 하기', c: S => S.cx <= .02 && S.cy <= .02 },
  ],
  now: S => ({ Radius: fmt(S.radius, 2), Feather: fmt(S.feather, 3), Center: `(${fmt(S.cx, 2)}, ${fmt(S.cy, 2)})` }),
  calc: S => { const r = S.radius, e = r + S.feather;
    return `<div>거리 d에 따라 칠하는 색</div>${chip(CIRCLE, `d ≤ ${fmt(r, 2)}: 마스크 1, 원의 색`)}${chip(CIRCLE.map((x, i) => (x + BACK[i]) / 2), `d = ${fmt((r + e) / 2, 3)}: 마스크 0.5, 절반씩 섞은 색`)}${chip(BACK, `d ≥ ${fmt(e, 3)}: 마스크 0, 배경색`)}`; },
});
