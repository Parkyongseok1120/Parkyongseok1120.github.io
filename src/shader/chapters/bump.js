// 표면 예제. 노멀맵으로 픽셀마다 방향을 바꾼다. 칸의 설명은 ../example.js 에 있다.
import { fmt } from '../../lab/engine.js';
import { norm } from '../../lab/math3.js';
import { example, chip } from '../example.js';
import { board, crate, tangents } from '../mesh.js';
import vs from '../code/bump.vert?raw';
import fs from '../code/bump.frag?raw';

const COLS = 3, ROWS = 6, EDGE = .035, DEEP = .022;
/** 벽돌의 높이. u 와 v 는 0~1 이고 끝과 끝이 이어진다. */
function height(u, v) {
  const r = Math.floor(v * ROWS), x = u * COLS + (r & 1) * .5, a = (x - Math.floor(x)) / COLS, b = v - r / ROWS;
  const e = Math.min(1, Math.max(0, (Math.min(a, 1 / COLS - a, b, 1 / ROWS - b) - .006) / EDGE));
  return DEEP * e * e * (3 - 2 * e);
}
/** 높이의 기울기를 색으로 바꾼 노멀맵. 빨강은 가로, 초록은 아래쪽(언리얼과 같은 DirectX 방식) */
function picture() {
  const n = 512, el = document.createElement('canvas'), c = el.getContext('2d'); el.width = el.height = n;
  const im = c.createImageData(n, n), w = x => (x + 1) % 1, s = 1 / n;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const u = (i + .5) * s, v = (j + .5) * s, N = norm([(height(w(u - s), v) - height(w(u + s), v)) / (2 * s), (height(u, w(v - s)) - height(u, w(v + s))) / (2 * s), 1]);
    im.data.set([...N.map(x => Math.round((x * .5 + .5) * 255)), 255], (j * n + i) * 4);
  }
  c.putImageData(im, 0, 0);
  return el;
}

export default example({
  id: 'bump',
  short: '노멀맵',
  title: '노멀맵',
  lead: `표면이 보는 방향을 그림에 적어 두고 픽셀마다 읽으면, 평평한 판도 깎아 놓은 것처럼 보입니다.`,
  terms: ['NormalTex', 'bump', 'T', 'B', 'N', 'cross', 'bumped', 'BumpStrength', 'FlipGreen'],
  math: ['vops'],
  pics: [['off', '노멀맵 없음'], ['on', '노멀맵 있음']],
  shapes: [['board', '판', tangents(board())], ['crate', '상자', tangents(crate())]],
  params: [['bump', '요철의 세기', 0, 2, .05], ['around', '빛 방향', -180, 180, 1, '°'], ['up', '빛 높이', -80, 80, 1, '°'], ['yaw', '회전', -180, 180, 1, '°']],
  checks: [['flip', '초록 뒤집기']],
  passes: [{ vs, fs }],
  images: { NormalTex: picture },
  uniforms: (S, k) => ({ BaseColor: [.82, .5, .38], BumpStrength: k === 'on' ? S.bump : 0, FlipGreen: S.flip === 'on' ? 1 : 0 }),
  view: { dist: 4.4, yaw: -22, pitch: 12 },
  state: { bump: 1, flip: 'off', around: 50, up: 40 },
  story: [
    { h: '방향을 색으로 저장', t: `그림의 픽셀에는 숫자 세 개가 들어가므로 색 대신 방향의 X, Y, Z를 적을 수 있습니다. 이런 그림이 노멀맵입니다. 색은 0~1이고 방향은 −1~1이라서 2를 곱하고 1을 뺍니다.`, to: { shape: 'board', bump: 0, flip: 'off', around: 50, up: 40, yaw: 0, pic: 'on' }, then: { bump: 1 } },
    { h: '빛을 돌려 보기', t: `판은 그대로 평평하고 밝기를 구할 때 쓰는 방향만 다릅니다. 빛을 돌리면 벽돌의 밝은 모서리가 빛 쪽으로 옮겨 가서 튀어나온 것처럼 보입니다.`, to: { shape: 'board', bump: 1, flip: 'off', around: 60, up: 20, yaw: 0, pic: 'on' }, then: { around: -60 } },
    { h: '표면을 기준으로 적기', t: `그림에 적힌 방향은 표면의 가로 {{T}}, 세로 {{B}}, 바깥쪽 {{N}}을 기준으로 잰 값입니다. 세 방향에 하나씩 곱해 더하면 어느 쪽을 보는 면에도 같은 그림을 쓸 수 있습니다.`, to: { shape: 'crate', bump: 1, flip: 'off', around: 40, up: 45, yaw: 0, pic: 'on' }, then: { yaw: 70 } },
    { h: '초록이 반대일 때', t: `그림을 만든 프로그램에 따라 초록의 위아래가 반대입니다. 빛이 위에서 오는데 벽돌의 아래쪽 모서리가 밝으면 {{FlipGreen}}을 켜서 뒤집습니다.`, to: { shape: 'board', bump: 1, flip: 'on', around: 0, up: 60, yaw: 0, pic: 'on' }, then: { flip: 'off' } },
    { h: '윤곽선은 그대로', t: `옆에서 보면 모서리가 곧은 직선입니다. 빛의 계산만 바꾼 것이라 실제 모양은 달라지지 않습니다.`, to: { shape: 'board', bump: 1.5, flip: 'off', around: -15, up: 40, yaw: 0, pic: 'on' }, then: { yaw: -55 } },
  ],
  why: [
    ['그림이 푸르게 보이는 이유', `평평한 곳의 방향은 (0, 0, 1)이고 색으로 바꾸면 (0.5, 0.5, 1)입니다. 표면의 대부분이 바깥쪽을 보므로 전체가 푸른색입니다.`],
    ['세 번째 방향을 곱해서 만드는 이유', `N과 T에 모두 직각인 방향은 외적으로 구할 수 있어서 메시에 T만 저장합니다. 좌우를 뒤집어 붙인 UV에서는 B가 반대로 나오므로 부호를 하나 더 저장합니다. 이 예제의 메시에는 뒤집힌 곳이 없어서 뺐습니다.`],
    ['실제로 깎으려면', `윤곽선까지 바꾸려면 꼭짓점을 움직여야 합니다. 멀리 있는 물체는 노멀맵만으로도 차이가 거의 보이지 않습니다.`],
  ],
  uses: [
    ['벽돌과 타일', '삼각형 두 개로 줄눈과 모서리를 보입니다.'],
    ['캐릭터의 옷', '주름과 바느질 자국을 그림으로 넣습니다.'],
    ['물결', '노멀맵 두 장을 다른 방향으로 흘려 잔물결을 만듭니다.'],
  ],
  mistakes: [
    '노멀맵의 sRGB를 켜 둡니다. 읽을 때 값이 어두워져 평평한 곳도 기울어집니다.',
    '두 노멀맵을 색끼리 평균 냅니다. 서로 지워져 요철이 약해집니다.',
    '빛의 방향을 색 텍스처에 그려 둡니다. 물체를 돌려도 그늘이 따라오지 않아 어색합니다.',
  ],
  missions: [
    { t: '빛을 아래(높이 −40° 이하)에서 비춰 보기', c: S => S.up <= -40 && S.bump > .5 },
    { t: '초록을 뒤집어 튀어나온 벽돌이 파여 보이는지 확인하기', c: S => S.flip === 'on' && S.bump >= .8 },
    { t: '판을 60° 넘게 돌려 옆 모서리가 평평한지 보기', c: S => S.shape === 'board' && Math.abs(S.yaw) >= 60 },
  ],
  now: S => ({ BumpStrength: fmt(S.bump, 2), FlipGreen: S.flip === 'on' ? '1' : '0' }),
  calc: S => { const c = [.75, .5, .933], d = c.map(x => x * 2 - 1), e = norm([d[0] * S.bump, d[1] * S.bump, d[2]]), f = a => `(${a.map(x => fmt(x, 2)).join(', ')})`;
    return `<div>벽돌의 오른쪽 모서리에 적힌 색</div>${chip(c, f(c))}<div>× 2 − 1 = ${f(d)}</div><div>세기를 곱하고 길이를 1로 맞추면 <b>${f(e)}</b></div><div>표면의 바깥쪽에서 ${fmt(Math.acos(Math.min(1, e[2])) * 180 / Math.PI, 1)}° 기운 방향</div>`; },
});
