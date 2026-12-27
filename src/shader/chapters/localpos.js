// 공간 예제. 같은 점의 로컬 위치와 월드 위치를 색으로 본다. 칸의 설명은 ../example.js 에 있다.
import { D2R, fmt, pal } from '../../lab/engine.js';
import { example, chip } from '../example.js';
import { ball, box, point, world } from '../mesh.js';
import vs from '../code/common.vert?raw';
import fs from '../code/localpos.frag?raw';

const CORNER = [1, 1, 1], at = S => point(world(S.yaw, 1, 0, S.my), CORNER), col = p => p.map(x => Math.min(1, Math.max(0, x * .5 + .5)));
const show = p => `(${p.map(x => fmt(x, 2)).join(', ')})`;

export default example({
  id: 'localpos',
  short: '로컬과 월드',
  title: '로컬과 월드',
  lead: `같은 점이라도 물체의 원점에서 재느냐, 월드의 원점에서 재느냐에 따라 숫자가 다릅니다.`,
  terms: ['posOS', 'posWS', 'World', 'mul', 'ShowWorld'],
  math: ['xform'],
  pics: [['os', '로컬 위치'], ['ws', '월드 위치']],
  shapes: [['box', '상자', box()], ['ball', '공', ball()]],
  params: [['my', 'Y로 옮기기', -1.5, 1.5, .05], ['yaw', '회전', -180, 180, 1, '°']],
  passes: [{ vs, fs }],
  uniforms: (S, k) => ({ ShowWorld: k === 'ws' ? 1 : 0 }),
  mark(O, S) {
    const c = [0, S.my, 0], p = S.shape === 'box' ? at(S) : null;
    O.line([0, 0, 0], c, pal.ink, 2, [5, 5]); O.dot([0, 0, 0], pal.ink, 6); O.text([0, 0, 0], S.my ? '월드 원점' : '두 원점', pal.ink);
    if (S.my) { O.dot(c, pal.b, 6); O.text(c, '물체 원점', pal.b); }
    if (p) { O.dot(p, pal.a, 6); O.text(p, '모서리', pal.a); }
  },
  view: { dist: 7.4, yaw: -40, pitch: 24 },
  ground: -1,
  play: () => ({ ms: 6000, lin: true, at: (u, v) => ({ yaw: ((v.yaw + 360 * u + 180) % 360 + 360) % 360 - 180 }) }),
  story: [
    { h: '위치를 색으로 보기', t: `표면의 위치인 X, Y, Z를 빨강, 초록, 파랑에 넣었습니다. 왼쪽은 물체의 중심에서, 오른쪽은 월드의 중심에서 잰 위치입니다. 지금은 두 중심이 같은 자리라서 그림도 같습니다.`, to: { shape: 'box', my: 0, yaw: 0, pic: 'os' } },
    { h: '물체를 옮기기', t: `{{posOS}}는 물체의 중심에서 잰 값이라서 물체를 옮겨도 색이 그대로입니다. {{posWS}}는 월드의 중심에서 재므로 옮긴 만큼 색이 바뀝니다. 교실에서 내 자리는 그대로인데, 교실이 다른 층으로 간 것과 같습니다.`, to: { shape: 'box', my: 0, yaw: 0, pic: 'ws' }, then: { my: 1.2 } },
    { h: '물체를 돌리기', t: `로컬 위치의 색은 표면에 붙어서 같이 돕니다. 월드 위치의 색은 제자리에 있고 물체만 그 안에서 돕니다.`, to: { shape: 'box', my: 0, yaw: 0, pic: 'ws' }, then: { yaw: 120 } },
    { h: '행렬이 하는 일', t: `행렬은 위치를 바꾸는 숫자 표입니다. {{World}}에는 물체를 얼마나 옮기고, 돌리고, 키웠는지가 들어 있습니다. 로컬 위치에 곱하면 월드 위치가 나옵니다.`, to: { shape: 'box', my: .8, yaw: 45, pic: 'ws' } },
  ],
  why: [
    ['1을 붙여 곱하는 이유', `행렬의 네 번째 열에 이동한 양이 있습니다. 위치 뒤에 1을 붙이면 이동이 더해지고, 노멀 같은 방향에는 0을 붙여 이동을 뺍니다.`],
    ['월드 다음에 오는 공간', `카메라를 원점으로 삼으면 뷰 공간이고, 거기에 원근을 넣으면 클립 공간입니다. 이 예제의 코드도 View와 Proj를 차례로 곱해 화면의 자리를 구합니다.`],
    ['픽셀에서 로컬 위치를 쓰려면', `픽셀 셰이더에는 버텍스가 넘긴 값만 들어옵니다. 로컬 위치가 필요하면 버텍스 셰이더에서 따로 넘겨야 합니다.`],
  ],
  uses: [
    ['로컬 위치', '캐릭터의 발에서 머리까지 차오르는 효과처럼 물체와 같이 움직여야 할 때 씁니다.'],
    ['월드 위치', '비에 젖은 높이처럼 맵에 맞춰야 할 때 씁니다.'],
    ['두 값 비교하기', '무늬가 미끄러지면 어느 공간의 값을 썼는지부터 봅니다.'],
  ],
  mistakes: [
    '로컬 위치와 월드 위치를 서로 빼거나 더합니다. 기준이 달라서 뜻이 없는 값이 나옵니다.',
    '물체가 원점에 있을 때만 확인합니다. 두 값이 같아서 잘못 써도 보이지 않습니다.',
    '물체를 크게 늘린 뒤에 로컬 위치로 거리를 잽니다. 로컬 값은 늘리기 전의 길이입니다.',
  ],
  missions: [
    { t: '물체를 Y로 1 넘게 옮겨 두 그림 비교하기', c: S => Math.abs(S.my) > 1 },
    { t: '제자리에서 90° 넘게 돌리기', c: S => Math.abs(S.my) < .06 && Math.abs(S.yaw) >= 90 },
    { t: '상자를 옮기고 돌린 다음 계산 과정에서 모서리의 두 위치 비교하기', c: S => S.shape === 'box' && Math.abs(S.my) > .3 && Math.abs(S.yaw) > 20 },
  ],
  now: S => ({ posOS: `모서리에서 ${show(CORNER)}`, posWS: `모서리에서 ${show(at(S))}` }),
  calc: S => { const c = Math.cos(S.yaw * D2R), s = Math.sin(S.yaw * D2R), p = at(S);
    return `<div>상자 모서리의 로컬 위치 ${show(CORNER)}</div><div>${fmt(S.yaw, 0)}° 돌리면 ${show([c - s, s + c, 1])}</div><div>Y로 ${fmt(S.my, 2)}만큼 옮기면 월드 위치 <b>${show(p)}</b></div>${chip(col(CORNER), '로컬 위치의 색')}${chip(col(p), '월드 위치의 색')}`; },
});
