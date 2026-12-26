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
  lead: `픽셀 셰이더는 픽셀마다 한 번 실행되고, 그 픽셀에 칠할 색 하나를 돌려줍니다.`,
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
    { h: '색 하나 돌려주기', t: `{{PSMain}}은 픽셀마다 한 번 실행되고 색 하나를 돌려줍니다. 모든 픽셀이 같은 값을 돌려주면 판 전체가 한 색이 됩니다.`, to: { shape: 'board', red: 1, green: .6, blue: .2, pic: 'one' } },
    { h: '색은 숫자 네 개', t: `돌려주는 값은 {{float4}}이고 빨강, 초록, 파랑, 불투명도 순서입니다. 0이면 그 색이 없고 1이면 가장 밝습니다.`, to: { shape: 'board', red: 1, green: 0, blue: 0, pic: 'one' }, then: { green: 1 } },
    { h: '가로 위치를 빨강에', t: `{{uv}}는 픽셀마다 다른 값이고, 판의 왼쪽 위가 (0, 0), 오른쪽 아래가 (1, 1)입니다. 가로 값인 uv.x를 빨강에 넣으면 오른쪽으로 갈수록 빨개집니다.`, to: { shape: 'board', red: 1, green: 0, blue: 0, pic: 'uv' } },
    { h: '세로 위치를 초록에', t: `세로 값인 uv.y를 초록에 넣으면 아래로 갈수록 초록이 늘어납니다. 오른쪽 아래는 빨강과 초록이 모두 1이라서 노란색입니다.`, to: { shape: 'board', red: 1, green: 0, blue: 0, pic: 'uv' }, then: { green: 1 } },
    { h: '값을 눈으로 보기', t: `셰이더에서는 값을 출력해서 읽기 어려우므로 색으로 내보내 확인합니다. 상자로 바꾸면 면마다 0~1이 새로 시작하는 것이 보입니다.`, to: { shape: 'crate', red: 1, green: 1, blue: 0, pic: 'uv' } },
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
