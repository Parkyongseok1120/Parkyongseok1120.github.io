// 기초 예제. 꼭짓점의 값이 섞여서 픽셀로 넘어가는 것을 보여 준다. 칸의 설명은 ../example.js 에 있다.
import { fmt, pal } from '../../lab/engine.js';
import { example, chip } from '../example.js';
import { triangle, TRI } from '../mesh.js';
import vs from '../code/vertexcolor.vert?raw';
import fs from '../code/vertexcolor.frag?raw';

export default example({
  id: 'vertexcolor',
  short: '꼭짓점 색 섞기',
  title: '꼭짓점 색 섞기',
  lead: `꼭짓점에만 넣은 값이 삼각형 안쪽의 픽셀까지 이어지는 과정을 봅니다.`,
  terms: ['VSMain', 'vertexColor', 'CornerAmount', 'VSOutput', 'i', 'OnlyRed'],
  pics: [['red', '빨강 값만'], ['rgb', '섞인 색']],
  shapes: [['triangle', '삼각형', triangle()]],
  params: [['red', '빨강 꼭짓점', 0, 1, .01], ['green', '초록 꼭짓점', 0, 1, .01], ['blue', '파랑 꼭짓점', 0, 1, .01]],
  passes: [{ vs, fs }],
  uniforms: (S, k) => ({ CornerAmount: [S.red, S.green, S.blue], OnlyRed: k === 'red' ? 1 : 0 }),
  mark: (O, S, k) => ['빨강', '초록', '파랑'].forEach((t, i) => { const v = [S.red, S.green, S.blue][i]; O.dot(TRI[i], pal.ink, 4); O.text(TRI[i], k === 'red' ? fmt(i ? 0 : v, 2) : t, pal.ink); }),
  view: { dist: 4.3, yaw: -16, pitch: 9 },
  play: () => ({ ms: 5000, lin: true, at: (u, v) => { const f = i => .5 + .5 * Math.cos(6.283 * (u - i / 3)); return { red: f(0), green: f(1), blue: f(2) }; } }),
  state: { red: 1, green: 1, blue: 1 },
  story: [
    { h: '꼭짓점마다 한 번', t: `{{VSMain}}은 꼭짓점마다 한 번 실행되고, 꼭짓점이 화면의 어디에 놓일지 정합니다. 삼각형 하나면 세 번이고, 꼭짓점마다 빨강, 초록, 파랑을 넣어 두었습니다.`, to: { red: 1, green: 1, blue: 1, pic: 'rgb' } },
    { h: '안쪽 채우기', t: `GPU는 삼각형이 덮는 픽셀을 찾고, 가까운 꼭짓점의 값을 더 많이 섞어 넣어 줍니다. 이것을 보간이라고 하고, 우리가 코드를 쓰지 않는 단계입니다.`, to: { red: 1, green: 1, blue: 1, pic: 'rgb' } },
    { h: '빨강 값만 보기', t: `빨강 값은 빨강 꼭짓점에서 1이고 마주 보는 변에서 0입니다. 그 사이에서는 거리에 맞춰 고르게 줄어듭니다.`, to: { red: 1, green: 1, blue: 1, pic: 'red' } },
    { h: '픽셀이 받는 값', t: `{{PSMain}}의 {{i}}에는 이미 섞인 값이 들어 있습니다. 빨강 꼭짓점의 값을 0으로 내리면 안쪽 픽셀의 빨강도 함께 줄어듭니다.`, to: { red: 1, green: 1, blue: 1, pic: 'rgb' }, then: { red: 0 } },
  ],
  why: [
    ['가운데가 어두운 이유', `한가운데에서는 세 값이 3분의 1씩 섞여 (0.33, 0.33, 0.33)이 됩니다. 세 성분이 같아서 회색이고, 1보다 작아서 어둡습니다.`],
    ['노멀을 다시 정규화하는 이유', `길이가 1인 두 방향을 섞으면 길이가 1보다 짧아집니다. 그래서 픽셀 셰이더에서 normalize를 다시 합니다.`],
    ['어디에서 계산할지', `꼭짓점은 보통 픽셀보다 적어서 버텍스 셰이더에서 계산하면 횟수가 줄어듭니다. 그 대신 꼭짓점 사이는 섞은 값이라서 원이나 하이라이트처럼 갑자기 바뀌는 모양은 뭉개집니다.`],
  ],
  uses: [
    ['지형과 벽에 칠하기', '꼭짓점에 칠한 색으로 이끼나 흙이 나올 곳을 정합니다.'],
    ['풀의 흔들림', '뿌리는 0, 끝은 1로 칠해 끝만 흔들리게 합니다.'],
    ['값 넘기기', 'UV와 노멀도 같은 방법으로 픽셀까지 넘어갑니다.'],
  ],
  mistakes: [
    '보간된 방향의 길이가 1이라고 생각합니다. 삼각형 안쪽에서는 짧아집니다.',
    '꼭짓점이 적은 메시에 색을 칠합니다. 꼭짓점 사이는 섞이기만 해서 작은 무늬를 그릴 수 없습니다.',
    '두 셰이더의 VSOutput을 다르게 적습니다. 자리가 맞지 않으면 값이 넘어가지 않습니다.',
  ],
  missions: [
    { t: '세 값을 모두 0으로 내려 검은 삼각형 만들기', c: S => S.red <= .02 && S.green <= .02 && S.blue <= .02 },
    { t: '꼭짓점 하나만 1로 두고 나머지는 0으로 내리기', c: S => { const a = [S.red, S.green, S.blue].sort((x, y) => x - y); return a[1] <= .02 && a[2] >= .98; } },
    { t: '세 값을 모두 0.5로 맞추고 한가운데 색 확인하기', c: S => [S.red, S.green, S.blue].every(x => Math.abs(x - .5) < .03) },
  ],
  now: S => ({ CornerAmount: `(${[S.red, S.green, S.blue].map(x => fmt(x, 2)).join(', ')})` }),
  calc: S => { const c = [S.red, S.green, S.blue], row = (t, k) => { const m = c.map((x, i) => x * k[i]); return chip(m, `${t} (${m.map(x => fmt(x, 2)).join(', ')})`); };
    return `<div>섞는 비율에 따른 색</div>${row('한가운데, 3분의 1씩', [1 / 3, 1 / 3, 1 / 3])}${row('빨강과 초록의 중간', [.5, .5, 0])}${row('초록과 파랑의 중간', [0, .5, .5])}`; },
});
