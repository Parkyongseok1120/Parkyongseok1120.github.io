// 코드 읽는 법. float 뒤의 숫자와 점 표기를 본다.
import { fmt, pal } from '../../lab/engine.js';
import { chip } from '../example.js';
import { reading } from '../reading.js';
import { board } from '../mesh.js';
import src from '../code/rtype.hlsl?raw';

const BASE = [1, 1, 1], val = S => { const a = S.px, m = [S.px - .5, S.py - .5], w = [1, .6, .2], c = w.map(x => x * a); return { a, m, w, c, d: [c[0], c[1], c[2] + m[1]] }; }, list = v => `(${v.map(x => fmt(x, 2)).join(', ')})`;
export default reading({
  id: 'rtype', src, part: 'float4 PSMain',
  short: '형식과 칸 수',
  title: '이름 앞의 float은 칸 수',
  lead: `float 뒤의 숫자는 값이 몇 칸인지 알려 줍니다. 칸 수를 세면서 읽으면 무엇이 색이고 무엇이 숫자 하나인지 구분됩니다.`,
  terms: ['float', 'float2', 'float3', 'float4'],
  pics: [['out', '이 코드가 그린 그림']], mesh: board(),
  params: [['px', '고른 자리의 가로', 0, 1, .01], ['py', '고른 자리의 세로', 0, 1, .01]],
  uniforms: () => ({ BaseColor: BASE }),
  mark(O, S) { O.dot([0, 1 - 2 * S.px, 1 - 2 * S.py], pal.b, 7); },
  pick(S, u, v) { [S.px, S.py] = [u, v]; },
  view: { dist: 3.1, yaw: 0, pitch: 0 }, ground: null, play: () => null,
  state: { px: .7, py: .8 },
  lines: [
    ['float across = i.uv.x;', 'uv의 첫 칸만 꺼내서 숫자 하나로 담습니다.'],
    ['float2 middle = i.uv - 0.5;', '두 칸에서 모두 0.5를 뺍니다. 가운데가 (0, 0)이 됩니다.'],
    ['float3 warm = float3(1, 0.6, 0.2);', '숫자 세 개를 묶어서 주황색을 만듭니다.'],
    ['float3 color = warm * across;', '세 칸에 같은 숫자를 곱합니다. 왼쪽은 0이라 검고 오른쪽으로 갈수록 밝아집니다.'],
    ['color.b += middle.y;', 'color의 파랑 칸에만 세로 값을 더합니다. 위쪽은 음수라서 줄어들고 아래쪽은 늘어납니다.'],
    ['color = color * BaseColor;', '같은 칸끼리 곱합니다. 빨강은 빨강과, 초록은 초록과 곱합니다.'],
  ],
  find: [['숫자 세 개를 묶어 색을 만드는 줄 누르기', 'float3 warm'], ['한 칸만 바꾸는 줄 누르기', 'color.b']],
  missions: [{ t: '파랑이 0.5를 넘는 자리 찾기', c: S => val(S).d[2] > .5 }],
  story: [
    { h: '숫자 하나', t: `{{float}}은 숫자 하나를 담는 형식입니다. 새 이름을 만들 때 앞에 한 번만 적습니다. 앞에 형식이 없으면 이미 만든 이름을 다시 쓰는 줄입니다.`, to: { hi: 'float across' } },
    { h: '숫자 두 개', t: `{{float2}}는 두 칸짜리입니다. 두 칸인 값에서 숫자 하나를 빼면 두 칸에서 모두 뺍니다. 자리나 크기를 담을 때 많이 씁니다.`, to: { hi: 'float2 middle' } },
    { h: '숫자 세 개', t: `{{float3}}은 색이나 위치, 방향에 씁니다. 같은 이름을 괄호와 함께 쓰면 숫자를 묶어서 새 값을 만듭니다.`, to: { hi: 'float3 warm' } },
    { h: '칸 수가 다른 곱셈', t: `세 칸에 숫자 하나를 곱하면 모든 칸에 곱합니다. 세 칸끼리 곱하면 같은 칸끼리 곱합니다. 두 칸과 세 칸은 서로 곱할 수 없습니다.`, to: { hi: 'float3 color = warm ;; color = color * BaseColor;' } },
    { h: '한 칸만 고치기', t: `점 뒤에 칸의 이름을 적으면 그 칸만 읽거나 바꿉니다. 색은 r, g, b로, 자리는 x, y, z로 부르지만 순서는 같습니다.`, to: { hi: 'color.b' } },
    { h: '한 칸 더 붙이기', t: `화면에 내보내는 색은 {{float4}}, 곧 네 칸입니다. 세 칸짜리 color 뒤에 1을 붙여서 네 칸을 채웁니다. 마지막 칸은 불투명도입니다.`, to: { hi: 'return float4' } },
  ],
  why: [
    ['칸 수로 뜻 짐작하기', `한 칸이면 밝기나 마스크, 두 칸이면 uv, 세 칸이면 색이나 방향, 네 칸이면 최종 색이나 화면 위치일 때가 많습니다. float4x4는 네 줄 네 칸짜리 행렬입니다.`],
    ['half와 fixed', `half는 자릿수를 줄여 가볍게 만든 float입니다. 모바일에서 많이 쓰고, 읽을 때는 float과 같다고 생각해도 됩니다.`],
  ],
  uses: [['오류 고치기', '칸 수가 맞지 않는다는 오류가 나오면 등호 양쪽의 칸을 셉니다.'], ['필요한 값만 받기', '텍스처에서 네 칸을 읽고 .rgb로 세 칸만 꺼냅니다.']],
  mistakes: ['float3 자리에 float2를 넣습니다. 빈칸을 float3(값, 0)처럼 채워야 합니다.', '정수끼리 나눕니다. 1 / 2는 0이 되므로 1.0 / 2.0으로 적습니다.'],
  now: S => { const v = val(S); return { float: `across는 ${fmt(v.a, 2)}`, float2: `middle은 ${list(v.m)}`, float3: `color는 ${list(v.d)}` }; },
  calc: S => { const v = val(S); return `<div>across <b>${fmt(v.a, 2)}</b> (1칸)</div><div>middle <b>${list(v.m)}</b> (2칸)</div><div>warm <b>${list(v.w)}</b> (3칸)</div><div>warm * across <b>${list(v.c)}</b></div><div>파랑에 ${fmt(v.m[1], 2)}을 더하면</div>${chip(v.d, `color ${list(v.d)}`)}`; },
});
