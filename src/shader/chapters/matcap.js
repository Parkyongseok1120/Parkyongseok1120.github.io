// 표면 예제. 공을 그린 그림 한 장에서 노멀의 방향에 맞는 색을 읽는다. 칸의 설명은 ../example.js 에 있다.
import { fmt, pal } from '../../lab/engine.js';
import { example } from '../example.js';
import { ball, box, knot } from '../mesh.js';
import vs from '../code/common.vert?raw';
import fs from '../code/matcap.frag?raw';

const N = 512, blank = () => { const el = document.createElement('canvas'); el.width = el.height = N; return [el, el.getContext('2d')]; };
/** list 는 [자리, 색] 이다. at 은 [x0, y0, x1, y1] 이나 [x, y, 반지름] 이고 모두 0~1 로 적는다. */
function wash(c, at, list) {
  const [a, b, d, e] = at.map(x => x * N), g = at.length === 4 ? c.createLinearGradient(a, b, d, e) : c.createRadialGradient(a, b, 0, a, b, d);
  list.forEach(([t, col]) => g.addColorStop(t, col)); c.fillStyle = g; c.fillRect(0, 0, N, N);
}
// 공의 바깥도 이어지는 색으로 채워서 테두리에 엉뚱한 색이 섞이지 않게 한다
const DRAW = {
  MetalTex() {
    const [el, c] = blank();
    wash(c, [.42, 0, .58, 1], [[0, '#f2f6fb'], [.2, '#c3cfdc'], [.4, '#7d8b9c'], [.5, '#20242e'], [.6, '#3a3431'], [.76, '#a08468'], [1, '#efd2ab']]);
    wash(c, [.34, .2, .24], [[0, 'rgba(255,255,255,1)'], [.35, 'rgba(255,255,255,.75)'], [1, 'rgba(255,255,255,0)']]);
    return el;
  },
  ClayTex() {
    const [el, c] = blank();
    wash(c, [.36, .28, .86], [[0, '#eaa582'], [.35, '#cf7d5b'], [.7, '#8c4634'], [1, '#4c2422']]);
    wash(c, [.8, .86, .42], [[0, 'rgba(120,110,190,.55)'], [1, 'rgba(120,110,190,0)']]);
    return el;
  },
  GlazeTex() {
    const [el, c] = blank();
    wash(c, [.4, .34, .8], [[0, '#d8efe6'], [.45, '#8fc9b8'], [.8, '#3f8078'], [1, '#1d4a4c']]);
    c.fillStyle = 'rgba(255,255,255,.92)'; c.save(); c.translate(.33 * N, .27 * N); c.rotate(-.5); // 창문이 비친 자국
    for (const [x, y] of [[-46, -40], [4, -40], [-46, 6], [4, 6]]) c.fillRect(x, y, 42, 38);
    c.restore();
    wash(c, [.68, .84, .26], [[0, 'rgba(255,255,255,.4)'], [1, 'rgba(255,255,255,0)']]);
    return el;
  },
};
const KEEP = {}, TEX = ['MetalTex', 'ClayTex', 'GlazeTex'], pic = k => KEEP[k] ??= DRAW[k]();

export default example({
  id: 'matcap',
  short: '맷캡',
  title: '맷캡',
  lead: `맷캡은 공 하나를 그린 그림에서 색을 읽어 칠하는 방법입니다. 빛을 계산하지 않아도 금속이나 도자기처럼 보입니다.`,
  terms: ['MatcapTex', 'nVS', 'lean', 'place', 'UseView', 'View', 'Sample', 'LinearClamp'],
  math: ['view'],
  pics: [['place', '읽는 자리'], ['on', '읽은 색']],
  shapes: [['knot', '매듭', knot()], ['ball', '공', ball()], ['box', '상자', box()]],
  choices: [['tex', '그림', [['0', '금속'], ['1', '점토'], ['2', '도자기']]]],
  params: [['yaw', '회전', -180, 180, 1, '°']],
  checks: [['world', '월드 노멀로 읽기']],
  passes: [{ vs, fs }],
  images: Object.fromEntries(TEX.map(k => [k, () => pic(k)])),
  uniforms: (S, k) => ({ Pick: +S.tex, UseView: S.world === 'on' ? 0 : 1, ShowPlace: k === 'place' ? 1 : 0 }),
  /** 색을 읽는 그림을 구석에 보여 준다. */
  mark(O, S, k) {
    if (k !== 'on') return;
    const s = Math.min(96, O.w * .26), x = O.w - s - 12, y = O.h - s - 12;
    O.c.drawImage(pic(TEX[+S.tex]), x, y, s, s); O.c.strokeStyle = pal.ink; O.c.lineWidth = 1; O.c.strokeRect(x, y, s, s); O.c.beginPath(); O.c.arc(x + s / 2, y + s / 2, s / 2, 0, 7); O.c.stroke();
  },
  view: { dist: 5.4, yaw: -52, pitch: 18 },
  play: () => ({ ms: 6000, lin: true, at: (u, v) => ({ yaw: ((v.yaw + 360 * u + 180) % 360 + 360) % 360 - 180 }) }),
  state: { tex: '0', world: 'off' },
  story: [
    { h: '공 하나에 모든 방향', t: `공을 정면에서 보면 카메라를 향한 모든 방향이 한 장에 들어 있습니다. 오른쪽 구석의 작은 그림이 금속 공을 그린 것입니다. 물체의 픽셀마다 이 그림에서 같은 방향을 찾아 색을 읽습니다.`, to: { shape: 'ball', tex: '0', yaw: 0, world: 'off', pic: 'on' } },
    { h: '카메라 기준의 방향', t: `노멀에 {{View}}를 곱하면 카메라에서 본 방향이 됩니다. x는 오른쪽, y는 위쪽으로 기울어진 정도입니다. 왼쪽 그림에서 빨강은 오른쪽, 초록은 아래쪽을 뜻합니다.`, to: { shape: 'knot', tex: '0', yaw: 0, world: 'off', pic: 'place' } },
    { h: '그림의 자리로 바꾸기', t: `방향은 −1부터 1까지이고 그림의 자리는 0부터 1까지입니다. 절반으로 줄이고 0.5를 더하면 맞습니다. 정면을 보는 픽셀은 그림의 한가운데를 읽습니다.`, to: { shape: 'knot', tex: '0', yaw: 0, world: 'off', pic: 'on' } },
    { h: '그림만 바꾸기', t: `코드는 그대로 두고 그림을 도자기로 바꾸었습니다. 하이라이트와 그늘, 색이 모두 그림에 들어 있어서 재질이 통째로 바뀝니다.`, to: { shape: 'knot', tex: '2', yaw: 0, world: 'off', pic: 'on' } },
    { h: '돌려도 그대로인 빛', t: `물체를 돌려도 밝은 곳은 늘 화면의 같은 쪽에 있습니다. 카메라에 붙은 조명으로 비추는 것과 같습니다. 방 안의 전등처럼 자리가 정해진 빛은 나타낼 수 없습니다.`, to: { shape: 'knot', tex: '0', yaw: 0, world: 'off', pic: 'on' }, then: { yaw: 120 } },
  ],
  why: [
    ['맷캡이라는 이름', `재질(material)을 담아 온다(capture)는 말을 줄인 것입니다. 색, 빛, 반사를 공 그림 한 장에 담아 둡니다.`],
    ['비용이 적은 이유', `빛이 몇 개이든 텍스처를 한 번 읽으면 끝납니다. 빛 계산이 부담스러운 모바일 게임이나, 조각 프로그램의 미리 보기에서 많이 씁니다.`],
    ['월드 노멀로 읽으면', `물체의 앞쪽(X)에서 볼 때만 맞습니다. 그림을 끌어 카메라를 옆으로 돌리면 밝은 곳이 따라오지 않고 한쪽에 남습니다.`],
  ],
  uses: [
    ['아이템 보기 화면', '물건 하나만 보여 주는 화면에서 재질을 돋보이게 합니다.'],
    ['스타일이 정해진 캐릭터', '화가가 그린 명암을 그대로 입힙니다.'],
    ['금속 장식', '그림에 빛과 어둠을 번갈아 그려 두면 값싼 금속이 됩니다.'],
  ],
  mistakes: [
    '맵의 조명이 바뀌는 곳에 씁니다. 어두운 동굴에 들어가도 혼자 밝습니다.',
    '넓고 평평한 물체에 씁니다. 상자의 한 면은 노멀이 모두 같아서 색 하나로 칠해집니다.',
    'y를 뒤집지 않습니다. 그림은 아래로 갈수록 v가 커지므로 위아래가 바뀌어 빛이 밑에서 비춥니다.',
  ],
  missions: [
    { t: '세 그림을 바꿔 보고 점토 고르기', c: S => S.tex === '1' },
    { t: '상자로 바꾸고 30° 넘게 돌려 면마다 색이 하나인지 보기', c: S => S.shape === 'box' && Math.abs(S.yaw) >= 30 },
    { t: '월드 노멀로 읽기를 켜고 그림을 끌어 보기', c: S => S.world === 'on' },
  ],
  now: S => ({ UseView: S.world === 'on' ? '0' : '1' }),
  calc: () => `<div>카메라에서 본 방향마다 읽는 자리</div>${[['정면', 0, 0], ['오른쪽 끝', 1, 0], ['왼쪽 끝', -1, 0], ['위쪽 끝', 0, 1], ['오른쪽 위', .5, .5]].map(([t, x, y]) => `<div>${t} (${fmt(x)}, ${fmt(y)}): (0.5 + ${fmt(x)} × 0.5, 0.5 − ${fmt(y)} × 0.5) = <b>(${fmt(.5 + x / 2, 2)}, ${fmt(.5 - y / 2, 2)})</b></div>`).join('').replace(/([+−×]) ([-−]\d[\d.]*)/g, '$1 ($2)')}`,
});
