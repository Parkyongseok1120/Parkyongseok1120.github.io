// 기초 예제. uv 로 그림의 어디를 읽을지 정한다. 칸의 설명은 ../example.js 에 있다.
import { fmt } from '../../lab/engine.js';
import { example } from '../example.js';
import { ball, board, crate } from '../mesh.js';
import vs from '../code/common.vert?raw';
import fs from '../code/texture.frag?raw';

/** 네 칸의 색과 글자가 모두 다른 그림. 뒤집히거나 돌아간 것을 바로 알아볼 수 있다. */
function picture() {
  const el = document.createElement('canvas'), c = el.getContext('2d'); el.width = el.height = 512;
  c.font = '800 150px "NanumSquare Neo", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  [['A', '#e8b04a'], ['B', '#4f9d8f'], ['C', '#5b6fc0'], ['D', '#c9647a']].forEach(([t, col], i) => {
    const x = i % 2 * 256, y = (i >> 1) * 256;
    c.fillStyle = col; c.fillRect(x, y, 256, 256); c.fillStyle = '#fff'; c.fillText(t, x + 128, y + 136);
  });
  c.strokeStyle = '#1c1830'; c.lineWidth = 16; c.strokeRect(8, 8, 496, 496);
  return el;
}

export default example({
  id: 'texture',
  short: '그림 입히기',
  title: '그림 입히기',
  lead: `픽셀마다 그림의 어디를 읽을지 정하고, 그 자리의 색을 가져와 칠합니다.`,
  terms: ['uv', 'BaseTex', 'Sample', 'LinearWrap', 'Tiling', 'Offset', 'ShowUV', 'frac'],
  pics: [['uv', '읽는 자리'], ['tex', '읽은 색']],
  shapes: [['board', '판', board()], ['crate', '상자', crate()], ['ball', '공', ball()]],
  params: [['tu', '가로 반복', .5, 6, .1, '번'], ['tv', '세로 반복', .5, 6, .1, '번'], ['off', '가로로 옮기기', 0, 1, .01]],
  passes: [{ vs, fs }],
  images: { BaseTex: picture },
  uniforms: (S, k) => ({ Tiling: [S.tu, S.tv], Offset: [S.off, 0], ShowUV: k === 'uv' ? 1 : 0 }),
  view: { dist: 4.1, yaw: -16, pitch: 9 },
  play: () => ({ ms: 4000, lin: true, at: (u, v) => ({ off: (v.off + u) % 1 }) }),
  state: { tu: 1, tv: 1, off: 0 },
  story: [
    { h: '읽을 자리 정하기', t: `{{uv}}는 그림의 어디를 읽을지 알려 주는 주소입니다. 그림의 왼쪽 위가 (0, 0), 오른쪽 아래가 (1, 1)입니다.`, to: { shape: 'board', tu: 1, tv: 1, off: 0, pic: 'uv' } },
    { h: '색 가져오기', t: `{{Sample}}은 그림에서 색을 읽는 함수입니다. 자리를 넣으면 그 자리의 색이 나옵니다. 픽셀마다 조금씩 다른 자리를 읽어서 그림 전체가 판에 옮겨집니다.`, to: { shape: 'board', tu: 1, tv: 1, off: 0, pic: 'tex' } },
    { h: '곱하면 작아짐', t: `uv에 {{Tiling}} 3을 곱하면 읽는 자리가 0부터 3까지 커집니다. 1을 넘으면 그림을 처음부터 다시 읽습니다. 그래서 그림이 3번 반복되고 한 장은 작아집니다.`, to: { shape: 'board', tu: 1, tv: 1, off: 0, pic: 'tex' }, then: { tu: 3, tv: 3 } },
    { h: '더하면 움직임', t: `uv에 {{Offset}}을 더하면 읽는 자리가 옮겨집니다. 시간에 맞춰 계속 더하면 그림이 흐르고, 오른쪽을 읽으므로 그림은 왼쪽으로 갑니다.`, to: { shape: 'board', tu: 1, tv: 1, off: 0, pic: 'tex' }, then: { off: .5 } },
    { h: '모양에 따라 달라짐', t: `자리는 메시에 저장된 값이라서 같은 그림도 메시마다 다르게 붙습니다. 공은 위와 아래 끝으로 갈수록 한 바퀴가 짧아져 그림이 좁아집니다.`, to: { shape: 'ball', tu: 4, tv: 2, off: 0, pic: 'tex' } },
  ],
  why: [
    ['반복하지 않게 하려면', `이 예제는 1을 넘으면 처음부터 다시 읽게 정해 두었습니다. 가장자리 색을 계속 쓰게 바꾸면 그림이 한 번만 나오고 바깥은 끝의 색이 이어집니다.`],
    ['멀리 있는 그림', `그림이 화면에서 작아지면 픽셀 하나가 그림의 여러 점을 덮습니다. 미리 줄여 둔 작은 그림을 읽어야 반짝거리지 않고, 이것을 밉맵이라고 합니다.`],
    ['가운데를 기준으로 키우기', `곱하기만 하면 왼쪽 위를 기준으로 커지고 작아집니다. 0.5를 먼저 빼고 곱한 다음 0.5를 더하면 가운데를 기준으로 바뀝니다.`],
  ],
  uses: [
    ['바닥과 벽', '작은 그림 하나를 반복해 넓은 면을 채웁니다.'],
    ['물과 구름', '그림을 천천히 옮겨 흐르는 것처럼 보이게 합니다.'],
    ['움직이는 스프라이트', '여러 장면을 한 그림에 모아 두고 읽는 자리를 바꿉니다.'],
  ],
  mistakes: [
    '곱하면 그림이 커진다고 생각합니다. 주소가 빨리 바뀌므로 그림은 작아집니다.',
    '정수가 아닌 수로 반복합니다. 공처럼 이어지는 모양에서는 이음매에서 그림이 끊깁니다.',
    '시간을 끝없이 더합니다. 숫자가 커지면 소수점 아래가 거칠어져 움직임이 떨립니다. frac으로 되돌립니다.',
  ],
  missions: [
    { t: '가로 4번, 세로 2번 반복시키기', c: S => Math.abs(S.tu - 4) < .06 && Math.abs(S.tv - 2) < .06 },
    { t: '반복을 0.5로 내려 그림이 커지는 것 보기', c: S => S.tu <= .55 && S.tv <= .55 },
    { t: '공에서 가로 반복을 정수가 아닌 값으로 바꾸고 돌려서 이음매 찾기', c: S => S.shape === 'ball' && Math.abs(S.tu - Math.round(S.tu)) > .15 },
  ],
  now: S => ({ Tiling: `(${fmt(S.tu, 1)}, ${fmt(S.tv, 1)})`, Offset: `(${fmt(S.off, 2)}, 0)` }),
  calc: S => { const f = x => x - Math.floor(x), row = (t, u, v) => { const x = u * S.tu + S.off, y = v * S.tv; return `<div>${t} (${fmt(u, 2)}, ${fmt(v, 2)}) → (${fmt(x, 2)}, ${fmt(y, 2)}), 그림에서 <b>(${fmt(f(x), 2)}, ${fmt(f(y), 2)})</b></div>`; };
    return `<div>uv × 반복 + 옮긴 양</div>${row('왼쪽 위', 0, 0)}${row('가운데', .5, .5)}${row('오른쪽 가까이', .9, .5)}<div>그림 한 장의 폭은 판의 ${fmt(100 / S.tu, 0)}%</div>`; },
});
