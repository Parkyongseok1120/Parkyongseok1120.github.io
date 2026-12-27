// 화면 예제. 다 그려진 화면을 그림 한 장으로 보고 색을 바꾼다. 칸의 설명은 ../example.js 에 있다.
import { fmt } from '../../lab/engine.js';
import { example, chip } from '../example.js';
import { board, put } from '../mesh.js';
import vs from '../code/common.vert?raw';
import fs from '../code/screenfx.frag?raw';

const EDGE = [.32, .02, .06], LUMA = [.299, .587, .114], GRASS = [92, 158, 84].map(x => x / 255);
/** 화면을 대신할 풍경 그림 */
function picture() {
  const W = 1024, H = 576, el = document.createElement('canvas'), c = el.getContext('2d'); el.width = W; el.height = H;
  const sky = c.createLinearGradient(0, 0, 0, 380); sky.addColorStop(0, '#3f7fc4'); sky.addColorStop(1, '#f3d9a8'); c.fillStyle = sky; c.fillRect(0, 0, W, H);
  c.fillStyle = '#fff1c4'; c.beginPath(); c.arc(760, 150, 46, 0, 7); c.fill();
  const hill = (col, y, a, f, p) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 8) c.lineTo(x, y + a * Math.sin(x * f + p)); c.lineTo(W, H); c.fill(); };
  hill('#7d8fb8', 330, 46, .009, 1); hill('#5d8a86', 380, 34, .012, 3.4); hill('rgb(92,158,84)', 440, 16, .008, 0);
  c.fillStyle = '#d8b98a'; c.beginPath(); c.moveTo(470, 452); c.lineTo(520, 452); c.lineTo(690, H); c.lineTo(400, H); c.fill();
  c.fillStyle = '#e9dcc6'; c.fillRect(420, 340, 150, 112); c.fillStyle = '#c4473f'; c.beginPath(); c.moveTo(398, 344); c.lineTo(495, 268); c.lineTo(592, 344); c.fill();
  c.fillStyle = '#5a3b2c'; c.fillRect(476, 392, 38, 60); c.fillStyle = '#ffd66b'; c.fillRect(436, 366, 28, 28); c.fillRect(526, 366, 28, 28);
  for (const [x, y, s] of [[180, 470, 1.25], [292, 446, .85], [790, 462, 1.1], [905, 490, 1.45]]) {
    c.fillStyle = '#5a3b2c'; c.fillRect(x - 7 * s, y - 30 * s, 14 * s, 34 * s); c.fillStyle = '#2f6b4b';
    for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(x - (54 - k * 11) * s, y - (26 + k * 34) * s); c.lineTo(x, y - (92 + k * 34) * s); c.lineTo(x + (54 - k * 11) * s, y - (26 + k * 34) * s); c.fill(); }
  }
  return el;
}
const gray = (c, k) => { const b = c.reduce((s, x, i) => s + x * LUMA[i], 0); return c.map(x => x + (b - x) * k); };

export default example({
  id: 'screenfx',
  short: '화면 전체 바꾸기',
  title: '화면 전체 바꾸기',
  lead: `다 그려진 화면도 그림 한 장이라서, 픽셀마다 읽어 색을 바꾸면 화면 전체의 느낌이 달라집니다.`,
  terms: ['SceneTex', 'brightness', 'Gray', 'away', 'edge', 'BorderStart', 'BorderStrength', 'BorderColor'],
  pics: [['raw', '원래 화면'], ['fx', '바꾼 화면']],
  shapes: [['screen', '화면', put(board(), [1, 1.6, .9], [0, 0, 0])]],
  params: [['gray', '색 빼기', 0, 1, .01], ['edge', '가장자리 세기', 0, 1, .01], ['start', '시작하는 곳', 0, .7, .01]],
  passes: [{ vs, fs }],
  images: { SceneTex: picture },
  uniforms: (S, k) => ({ BorderColor: EDGE, Gray: k === 'fx' ? S.gray : 0, BorderStart: S.start, BorderStrength: k === 'fx' ? S.edge : 0 }),
  view: { dist: 4.6, yaw: 0, pitch: 0 },
  ground: null,
  play: () => ({ ms: 3000, lin: true, at: u => ({ gray: .5 - .5 * Math.cos(2 * Math.PI * u), edge: .5 - .5 * Math.cos(2 * Math.PI * u) }) }),
  state: { gray: 0, edge: 0, start: .3 },
  story: [
    { h: '그려진 화면 읽기', t: `화면을 다 그린 다음 결과를 텍스처 {{SceneTex}}로 받습니다. 같은 자리의 색을 읽어 그대로 내보내면 원래 화면과 똑같습니다.`, to: { gray: 0, edge: 0, start: .3, pic: 'fx' } },
    { h: '색 빼기', t: `빨강, 초록, 파랑을 {{brightness}} 하나로 합쳐 세 자리에 똑같이 넣으면 흑백입니다. 눈이 초록을 가장 밝게 느껴서 초록에 큰 비율을 곱합니다.`, to: { gray: 0, edge: 0, pic: 'fx' }, then: { gray: 1 } },
    { h: '가장자리 덮기', t: `화면의 가운데에서 떨어진 거리로 덮을 곳을 정합니다. {{BorderStart}}부터 서서히 짙어지고 모서리에서 가장 짙습니다.`, to: { gray: 0, edge: 0, start: .3, pic: 'fx' }, then: { edge: .9 } },
    { h: '게임의 상태와 잇기', t: `체력이 줄어드는 만큼 두 값을 함께 올리면 위험한 상태가 화면 전체에 드러납니다. [재생]을 누르면 체력이 줄었다가 돌아오는 모습을 볼 수 있습니다.`, to: { gray: 0, edge: 0, start: .25, pic: 'fx' }, then: { gray: .7, edge: .85 } },
  ],
  why: [
    ['이 예제의 화면', `실제 게임에서는 그 프레임에 그린 화면이 들어옵니다. 여기서는 풍경 그림 한 장을 화면 대신 넣었고, 셰이더가 하는 계산은 같습니다.`],
    ['비용은 화면 크기로 정해짐', `물체가 하나도 없어도 화면의 모든 픽셀을 한 번씩 계산합니다. 해상도가 가로와 세로로 두 배면 비용은 네 배쯤 됩니다.`],
    ['다른 픽셀도 읽을 수 있음', `옆 픽셀을 함께 읽어 평균 내면 흐려지고, 차이를 구하면 윤곽선이 나옵니다. 많이 읽을수록 느려집니다.`],
  ],
  uses: [
    ['위험 표시', '체력이 낮을 때 색을 빼고 가장자리를 붉게 덮습니다.'],
    ['회상 장면', '색을 줄여 지금과 다른 시간이라는 것을 알립니다.'],
    ['색 맞추기', '맵마다 색감을 다르게 조절합니다.'],
  ],
  mistakes: [
    '빨강, 초록, 파랑을 셋으로 나눠 평균 냅니다. 파란 하늘이 눈으로 볼 때보다 밝게 나옵니다.',
    'UI까지 그린 다음에 적용합니다. 글자까지 흐려지거나 흑백이 됩니다.',
    '쓰지 않을 때도 세기 0으로 켜 둡니다. 보이지 않아도 화면 전체를 계산합니다.',
  ],
  missions: [
    { t: '완전한 흑백으로 만들기', c: S => S.gray >= .99 },
    { t: '가운데만 남기고 가장자리를 짙게 덮기', c: S => S.edge >= .9 && S.start <= .15 },
    { t: '색을 절반만 빼고 가장자리를 약하게 덮기', c: S => Math.abs(S.gray - .5) < .06 && S.edge > .1 && S.edge <= .5 },
  ],
  now: S => ({ Gray: fmt(S.gray, 2), BorderStart: fmt(S.start, 2), BorderStrength: fmt(S.edge, 2), brightness: `풀밭에서 ${fmt(gray(GRASS, 1)[0], 2)}` }),
  calc: S => { const c = gray(GRASS, S.gray), t = Math.min(1, Math.max(0, (.707 - S.start) / .35)), e = t * t * (3 - 2 * t) * S.edge, f = a => `(${a.map(x => fmt(x, 2)).join(', ')})`;
    return `<div>풀밭의 색 ${f(GRASS)}</div><div>밝기 = ${GRASS.map((x, i) => `${fmt(x, 2)} × ${LUMA[i]}`).join(' + ')} = <b>${fmt(gray(GRASS, 1)[0], 2)}</b></div>${chip(GRASS, '원래 색')}${chip(c, `색을 ${fmt(S.gray * 100, 0)}% 뺀 색`)}<div>화면의 모서리는 가운데에서 0.71만큼 떨어져 있어 <b>${fmt(e * 100, 0)}%</b> 덮입니다</div>`; },
});
