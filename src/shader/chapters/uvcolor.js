// 기초 예제. 픽셀 셰이더가 색 하나를 돌려주는 함수라는 것과 픽셀마다 다른 값인 uv 를 보여 준다. 칸의 설명은 ../example.js 에 있다.
import { fmt, pal } from '../../lab/engine.js';
import { example, chip } from '../example.js';
import { ball, board, crate } from '../mesh.js';
import vs from '../code/common.vert?raw';
import fs from '../code/uvcolor.frag?raw';

export default example({
  id: 'uvcolor',
  short: '색과 위치',
  title: '색과 위치',
  lead: `앞에서 크게 키워 본 칸을 실제 픽셀 크기로 되돌리고, 색을 직접 섞어 봅니다.`,
  terms: ['PSMain', 'float4', 'uv', 'Red', 'Green', 'Blue', 'UseUV'],
  pics: [['one', '색 하나'], ['uv', '위치를 색으로']],
  shapes: [['board', '판', board()], ['crate', '상자', crate()], ['ball', '공', ball()]],
  params: [['red', '빨강', 0, 1, .01], ['green', '초록', 0, 1, .01], ['blue', '파랑', 0, 1, .01]],
  passes: [{ vs, fs }],
  uniforms: (S, k) => ({ Red: S.red, Green: S.green, Blue: S.blue, UseUV: k === 'uv' ? 1 : 0 }),
  mark: (O, S, k) => { if (S.shape === 'board' && k === 'uv') for (const [y, z, t] of [[1, 1, '(0, 0)'], [-1, 1, '(1, 0)'], [1, -1, '(0, 1)'], [-1, -1, '(1, 1)']]) { O.dot([0, y, z], pal.ink, 4); O.text([0, y, z], t, pal.ink); } },
  view: { dist: 4.1, yaw: -16, pitch: 9 },
  play: () => ({ ms: 5000, lin: true, at: u => ({ red: .5 + .5 * Math.cos(u * 6.283), green: .5 + .5 * Math.cos(u * 6.283 - 2.094), blue: .5 + .5 * Math.cos(u * 6.283 + 2.094) }) }),
  state: { red: 1, green: .6, blue: .2 },
  story: [
    { h: '색 하나 돌려주기', t: `앞에서 본 칸을 실제 픽셀 크기로 줄인 판입니다. 칸이 작아서 보이지 않을 뿐, 픽셀마다 {{PSMain}}이 한 번씩 실행됩니다. 지금은 모두 같은 색을 내보냅니다.`, to: { shape: 'board', red: 1, green: .6, blue: .2, pic: 'one' } },
    { h: '색은 숫자 네 개', t: `막대로 빨강, 초록, 파랑을 섞어 봅니다. 빨강에 초록을 더하면 주황을 지나 노랑이 됩니다. 셋을 모두 1로 올리면 흰색입니다.`, to: { shape: 'board', red: 1, green: 0, blue: 0, pic: 'one' }, then: { green: 1 } },
    { h: '가로 위치를 빨강에', t: `빨강에 가로 자리인 {{uv}}.x를 곱합니다. 왼쪽 끝은 0을 곱해서 검고, 오른쪽 끝은 1을 곱해서 가장 빨갛습니다.`, to: { shape: 'board', red: 1, green: 0, blue: 0, pic: 'uv' } },
    { h: '세로 위치를 초록에', t: `초록에는 세로 자리인 uv.y를 곱합니다. 아래로 갈수록 초록이 늘어납니다. 오른쪽 아래는 빨강과 초록이 모두 1이라서 노랑입니다.`, to: { shape: 'board', red: 1, green: 0, blue: 0, pic: 'uv' }, then: { green: 1 } },
    { h: '값을 눈으로 보기', t: `이번에는 상자에 칠했습니다. 면마다 왼쪽 위에서 검게 시작하므로, 상자의 uv가 면마다 0에서 다시 시작한다는 것을 알 수 있습니다.`, to: { shape: 'crate', red: 1, green: 1, blue: 0, pic: 'uv' } },
  ],
  why: [
    ['반복문이 없는 이유', `C++로 그림을 칠하려면 모든 픽셀을 반복문으로 돕니다. 셰이더에서는 그 반복을 GPU가 맡아서 픽셀 하나에 할 일만 적습니다.`],
    ['옆 픽셀의 결과를 읽을 수 없는 이유', `GPU는 여러 픽셀을 동시에 계산합니다. 옆 픽셀이 끝났는지 알 수 없어서 다른 픽셀의 결과를 받아 쓸 수 없습니다.`],
    ['세로 방향이 다른 곳', `OpenGL은 uv.y의 0이 아래입니다. 언리얼과 DirectX는 위가 0이고, 이 페이지도 위를 0으로 맞췄습니다.`],
  ],
  uses: [
    ['값 확인', '계산 결과가 이상할 때 도중의 값을 색으로 내보내 봅니다.'],
    ['그러데이션', '체력 막대나 하늘처럼 위치에 따라 색이 바뀌는 그림을 만듭니다.'],
    ['UV 점검', '모델의 UV가 뒤집히거나 겹친 곳을 찾습니다.'],
  ],
  mistakes: [
    '색을 0~255로 적습니다. 셰이더에서는 0~1이라서 1보다 큰 값은 모두 가장 밝게 나옵니다.',
    '음수를 색으로 내보냅니다. 0으로 잘려서 검은색과 구분할 수 없습니다. 0.5를 곱하고 0.5를 더해서 봅니다.',
    '불투명도에 0을 넣습니다. 반투명 머티리얼에서는 아무것도 보이지 않습니다.',
  ],
  missions: [
    { t: '빨강, 초록, 파랑을 맞춰 판을 노란색으로 만들기', c: S => S.red >= .95 && S.green >= .95 && S.blue <= .05 },
    { t: '파랑을 1로 올리고 왼쪽 위의 색 확인하기', c: S => S.blue >= .95 },
    { t: '공으로 바꿔 위치가 어떻게 이어지는지 보기', c: S => S.shape === 'ball' },
  ],
  now: S => ({ Red: fmt(S.red, 2), Green: fmt(S.green, 2), Blue: fmt(S.blue, 2) }),
  calc: S => { const at = (u, v) => [S.red * u, S.green * v, S.blue], s = c => `(${c.map(x => fmt(x, 2)).join(', ')})`;
    return `<div>색 하나</div>${chip([S.red, S.green, S.blue], s([S.red, S.green, S.blue]))}<div>위치를 색으로</div>${[['왼쪽 위', 0, 0], ['가운데', .5, .5], ['오른쪽 아래', 1, 1]].map(([t, u, v]) => chip(at(u, v), `${t} ${s(at(u, v))}`)).join('')}`; },
});
