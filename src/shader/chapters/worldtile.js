// 예제. 메시의 UV 대신 월드 위치로 타일을 깐다. 칸의 설명은 ../example.js 에 있다.
import { fmt } from '../../lab/engine.js';
import { example } from '../example.js';
import { box } from '../mesh.js';
import vs from '../code/common.vert?raw';
import fs from '../code/worldtile.frag?raw';

export default example({
  id: 'worldtile',
  short: '월드 타일',
  title: '월드 타일',
  lead: `월드 위치로 무늬를 깔면 물체를 늘려도 타일의 크기가 그대로이고, 옆에 놓은 물체와 줄이 이어집니다.`,
  terms: ['posWS', 'uv', 'TileSize', 'UseWorld', 'abs', 'frac', 'floor', 'ColorA', 'ColorB'],
  math: ['xform'],
  pics: [['uv', 'UV 타일'], ['world', '월드 위치 타일']],
  shapes: [['box', '상자', box()]],
  params: [['sx', '가로로 늘리기', 1, 2.5, .05, '배'], ['size', '타일 크기', .25, 1, .05], ['yaw', '회전', -180, 180, 1, '°']],
  passes: [{ vs, fs }],
  uniforms: (S, k) => ({ ColorA: [.84, .8, .72], ColorB: [.5, .62, .66], TileSize: S.size, UseWorld: k === 'world' ? 1 : 0 }),
  view: { dist: 7.6, yaw: -58, pitch: 26 },
  ground: -1,
  play: () => ({ ms: 6000, lin: true, at: (u, v) => ({ yaw: ((v.yaw + 360 * u + 180) % 360 + 360) % 360 - 180 }) }),
  state: { size: .5, around: 60, up: 50 },
  story: [
    { h: '메시의 UV로 깔기', t: `{{uv}}는 메시에 저장된 값이고, 면의 한쪽 끝이 0, 반대쪽 끝이 1입니다. 상자를 가로로 늘리면 0~1도 같이 늘어나서 타일이 길쭉해집니다.`, to: { sx: 1, size: .5, yaw: 0, pic: 'uv' }, then: { sx: 2 } },
    { h: '월드 위치로 깔기', t: `{{posWS}}를 {{TileSize}}로 나눠 칸을 정합니다. 상자를 늘리면 타일이 커지지 않고 수가 늘어납니다.`, to: { sx: 1, size: .5, yaw: 0, pic: 'world' }, then: { sx: 2 } },
    { h: '면마다 다른 축', t: `위치는 X, Y, Z 세 개이고 무늬에는 두 개만 필요합니다. 노멀에 {{abs}}를 씌워 가장 큰 축을 찾고, 나머지 두 축을 씁니다.`, to: { sx: 1.5, size: .5, yaw: 0, pic: 'world' } },
    { h: '돌리면 미끄러짐', t: `월드의 칸은 제자리에 있고 상자만 돌아서 무늬가 표면에서 미끄러집니다. 움직이거나 도는 물체에는 메시의 UV를 씁니다.`, to: { sx: 1.5, yaw: 0, pic: 'world' }, then: { yaw: 60 } },
  ],
  why: [
    ['축을 고르지 않으면', `모든 면에 X와 Y만 쓰면 옆면에서는 높이가 바뀌어도 값이 그대로입니다. 그래서 옆면의 무늬가 세로로 길게 늘어진 줄이 됩니다.`],
    ['둥근 물체에서는', `이 예제처럼 축을 하나만 고르면 고른 축이 바뀌는 곳에 이음매가 보입니다. 세 축에서 모두 읽은 다음 노멀의 크기로 섞으면 부드럽게 이어지고, 텍스처를 읽는 횟수는 세 배가 됩니다.`],
    ['원점에서 아주 멀면', `월드 위치의 숫자가 커질수록 소수점 아래를 적을 자리가 줄어서 무늬가 떨립니다. 타일 크기의 배수만큼 미리 빼서 숫자를 작게 만든 다음 계산합니다.`],
  ],
  uses: [
    ['바닥과 벽', '크기가 다른 블록을 이어 붙여도 줄눈이 맞습니다.'],
    ['지형', '절벽처럼 가파른 곳에서 텍스처가 늘어나는 것을 막습니다.'],
    ['UV가 없는 메시', '코드로 만든 메시에도 무늬를 입힐 수 있습니다.'],
  ],
  mistakes: [
    '움직이는 물체에 씁니다. 무늬가 표면에서 미끄러집니다.',
    '언리얼에서 타일 크기에 1을 넣습니다. 단위가 cm라서 1cm 타일이 됩니다.',
    '타일 경계가 메시의 면과 정확히 겹치게 둡니다. 계산 오차로 두 칸의 색이 섞여 깜빡일 수 있습니다.',
  ],
  missions: [
    { t: '상자를 2배 넘게 늘려 두 그림의 타일 모양 비교하기', c: S => S.sx > 2 },
    { t: '타일 크기를 0.25로 줄이기', c: S => S.size <= .26 },
    { t: '상자를 45° 넘게 돌려 무늬가 미끄러지는지 보기', c: S => Math.abs(S.yaw) >= 45 },
  ],
  now: S => ({ TileSize: fmt(S.size, 2) }),
  calc: S => { const w = 2 * S.sx; return `<div>가로 길이 ${fmt(w, 2)}인 면</div>
    <div>UV 타일: ${fmt(2 / S.size, 1)}칸, 한 칸의 길이 <b>${fmt(S.size * S.sx, 2)}</b></div>
    <div>월드 위치 타일: ${fmt(w, 2)} ÷ ${fmt(S.size, 2)} = ${fmt(w / S.size, 1)}칸, 한 칸의 길이 <b>${fmt(S.size, 2)}</b></div>`; },
});
