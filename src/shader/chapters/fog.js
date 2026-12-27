// 공간 예제. 안개의 짙기를 카메라까지의 거리와 월드의 높이로 구한다. 칸의 설명은 ../example.js 에 있다.
import { fmt } from '../../lab/engine.js';
import { example, chip } from '../example.js';
import { town } from '../mesh.js';
import vs from '../code/common.vert?raw';
import fs from '../code/fog.frag?raw';

const BASE = [.42, .34, .3], FOG = [.74, .8, .88], sat = x => Math.min(1, Math.max(0, x));
const far = (S, d) => sat((d - S.start) / Math.max(S.end - S.start, .01));

export default example({
  id: 'fog',
  short: '안개',
  title: '거리와 높이로 안개 넣기',
  lead: `안개의 짙기를 카메라에서 잰 거리로 정하느냐, 월드의 높이로 정하느냐에 따라 카메라를 움직였을 때의 모습이 다릅니다.`,
  terms: ['CameraPos', 'posWS', 'viewDistance', 'FogStart', 'FogEnd', 'FogTop', 'FogColor', 'UseHeight', 'saturate'],
  math: ['vops'],
  pics: [['far', '거리 안개'], ['low', '높이 안개']],
  shapes: [['town', '기둥', town()]],
  params: [['start', '시작 거리', 0, 14, .1], ['end', '끝 거리', 2, 18, .1], ['top', '안개의 높이', -1, 2, .05], ['dist', '카메라 거리', 6, 14, .1]],
  passes: [{ vs, fs }],
  uniforms: (S, k) => ({ BaseColor: BASE, FogColor: FOG, FogStart: S.start, FogEnd: S.end, FogTop: S.top, UseHeight: k === 'low' ? 1 : 0 }),
  view: { dist: 9, yaw: -24, pitch: 20 },
  ground: null,
  play: () => ({ ms: 5000, lin: true, at: u => ({ dist: 10 - 4 * Math.cos(2 * Math.PI * u) }) }),
  state: { start: 6, end: 13, top: 0, dist: 9, around: 50, up: 45 },
  story: [
    { h: '카메라까지의 거리', t: `{{CameraPos}}에서 픽셀의 월드 위치를 빼고 길이를 구하면 카메라까지의 거리입니다. 원을 그릴 때 거리를 잰 방법과 같습니다. 거리가 멀수록 안개의 색을 많이 섞습니다.`, to: { start: 6, end: 13, top: 0, dist: 9, pic: 'far' } },
    { h: '시작과 끝 정하기', t: `{{FogStart}}보다 가까우면 안개가 없고 {{FogEnd}}보다 멀면 모두 덮입니다. 두 거리를 가깝게 두면 벽처럼 갑자기 짙어집니다.`, to: { start: 4, end: 14, dist: 9, pic: 'far' }, then: { start: 8.5, end: 9.5 } },
    { h: '카메라가 움직이면', t: `거리는 카메라에서 재므로 카메라가 물러나면 같은 기둥도 짙어집니다. 높이로 구한 안개는 그대로입니다.`, to: { start: 6, end: 13, top: 0, dist: 7, pic: 'far' }, then: { dist: 12 } },
    { h: '높이로 정하기', t: `월드 위치의 Z가 {{FogTop}}보다 낮은 곳을 덮습니다. 맵의 어디에서 보아도 같은 높이까지 안개가 차 있습니다.`, to: { start: 6, end: 13, top: -1, dist: 9, pic: 'low' }, then: { top: .6 } },
  ],
  why: [
    ['화면의 깊이와 거리', `깊이는 카메라의 앞쪽으로만 잰 값이라서 화면의 가장자리에서는 실제 거리보다 짧습니다. 깊이로 안개를 넣으면 고개를 돌릴 때 같은 물체의 짙기가 조금 바뀝니다.`],
    ['더 자연스럽게 하려면', `이 예제는 거리에 비례해 짙어집니다. 실제 안개는 지나온 거리만큼 빛이 일정한 비율로 줄어드므로 exp(−거리 × 짙기)를 많이 씁니다.`],
    ['안개의 색', `안개의 색을 하늘의 아래쪽 색과 맞추면 먼 물체가 하늘로 자연스럽게 사라집니다. 색이 다르면 물체의 윤곽이 오히려 도드라집니다.`],
  ],
  uses: [
    ['먼 곳 가리기', '그리지 않는 먼 물체가 갑자기 나타나는 것을 가립니다.'],
    ['골짜기와 늪', '낮은 곳에만 안개를 깔아 분위기를 만듭니다.'],
    ['시선 모으기', '먼 배경을 흐리게 해서 가까운 물체가 눈에 띄게 합니다.'],
  ],
  mistakes: [
    '끝나는 거리를 시작하는 거리보다 작게 둡니다. 나누는 값이 음수가 되어 가까운 곳이 짙어집니다. 이 예제는 가장 작은 값을 0.01로 막았습니다.',
    '빛을 계산하기 전에 안개를 섞습니다. 안개까지 그늘이 져서 어두워집니다.',
    '반투명 물체에 안개를 빼먹습니다. 멀리 있는 유리만 또렷하게 보입니다.',
  ],
  missions: [
    { t: '카메라를 12 넘게 물려 두 그림 비교하기', c: S => S.dist > 12 },
    { t: '시작과 끝의 차이를 1 아래로 줄여 안개를 벽처럼 만들기', c: S => S.end - S.start > 0 && S.end - S.start <= 1.01 },
    { t: '높이 안개로 가장 높은 기둥까지 모두 덮기', c: S => S.top >= 1.9 },
  ],
  now: S => ({ FogStart: fmt(S.start, 1), FogEnd: fmt(S.end, 1), FogTop: fmt(S.top, 2), viewDistance: `월드 원점까지 ${fmt(S.dist, 1)}` }),
  calc: S => { const f = far(S, S.dist), h = sat(S.top), mix = k => BASE.map((x, i) => x + (FOG[i] - x) * k);
    return `<div>월드 원점에 있는 점, 카메라까지 ${fmt(S.dist, 1)}</div><div>거리: (${fmt(S.dist, 1)} − ${fmt(S.start, 1)}) ÷ ${fmt(Math.max(S.end - S.start, .01), 2)} → <b>${fmt(f * 100, 0)}%</b></div><div>높이: ${fmt(S.top, 2)} − 0 → <b>${fmt(h * 100, 0)}%</b></div>${chip(mix(f), '거리 안개를 섞은 색')}${chip(mix(h), '높이 안개를 섞은 색')}`; },
});
