// 기초 예제. 숫자를 묶어 색을 만들고 다시 하나씩 꺼낸다. 칸의 설명은 ../example.js 에 있다.
import { fmt, pal } from '../../lab/engine.js';
import { example, chip } from '../example.js';
import { board } from '../mesh.js';
import vs from '../code/common.vert?raw';
import fs from '../code/channel.frag?raw';

const src = S => [S.cx, S.cy, 1 - S.cx], CODE = ['source.rrr', 'source.ggg', 'source.bbb', 'source.bgr'];
const out = S => { const c = src(S); return [[c[0], c[0], c[0]], [c[1], c[1], c[1]], [c[2], c[2], c[2]], [c[2], c[1], c[0]]][+S.pick]; }, show = c => `(${c.map(x => fmt(x, 2)).join(', ')})`;

export default example({
  id: 'channel',
  short: '성분 꺼내기',
  title: '성분 꺼내기',
  lead: `float3은 숫자 세 개를 묶은 것이고, 점 뒤에 글자를 적어 원하는 것만 꺼냅니다.`,
  terms: ['float3', 'source', 'Pick', 'rrr', 'ggg', 'bbb', 'bgr', 'xyz', 'rgb'],
  pics: [['all', '원래 색'], ['pick', '꺼낸 것']],
  shapes: [['board', '판', board()]],
  choices: [['pick', '꺼낼 것', [['0', '빨강'], ['1', '초록'], ['2', '파랑'], ['3', '순서 바꾸기']]]],
  params: [['cx', '가로 자리', 0, 1, .01], ['cy', '세로 자리', 0, 1, .01]],
  passes: [{ vs, fs }],
  uniforms: (S, k) => ({ Pick: k === 'pick' ? +S.pick : 4 }),
  mark(O, S, k) { const p = [0, 1 - 2 * S.cx, 1 - 2 * S.cy]; O.dot(p, pal.a, 7); O.text(p, k === 'all' ? '여기의 값' : '', pal.ink); },
  pick(S, u, v) { [S.cx, S.cy] = [u, v]; },
  view: { dist: 3.2, yaw: 0, pitch: 0 },
  play: () => ({ ms: 4000, lin: true, at: (u, v) => ({ cx: .5 + .45 * Math.sin(6.283 * u), cy: v.cy }) }),
  state: { pick: '0', cx: .8, cy: .3 },
  story: [
    { h: '묶어서 만들기', t: `{{float3}}은 숫자 세 개를 담는 묶음입니다. 색으로 쓰면 빨강, 초록, 파랑입니다. 여기에는 가로 자리, 세로 자리, 1에서 가로를 뺀 값을 넣었습니다.`, to: { pick: '3', cx: .8, cy: .3, pic: 'all' } },
    { h: '하나만 꺼내기', t: `묶음 뒤에 점을 찍고 r을 적으면 첫 번째 숫자만 나옵니다. {{rrr}}은 그 숫자를 세 자리에 똑같이 넣는다는 뜻입니다. 세 자리가 같은 색은 회색으로 보입니다.`, to: { pick: '0', pic: 'pick' } },
    { h: '성분마다 다른 그림', t: `초록만 꺼내면 아래로 갈수록 밝고, 파랑만 꺼내면 왼쪽이 밝습니다. 색 하나에 서로 다른 흑백 그림 세 장이 들어 있습니다.`, to: { pick: '1', pic: 'pick' }, then: { pick: '2' } },
    { h: '순서 바꾸기', t: `글자의 순서를 바꿔 적으면 바뀐 순서로 나옵니다. {{bgr}}은 빨강과 파랑을 맞바꾼 색입니다.`, to: { pick: '3', pic: 'pick' } },
    { h: '이름이 두 벌', t: `x, y, z와 r, g, b는 같은 자리를 가리킵니다. 위치에는 {{xyz}}, 색에는 {{rgb}}를 적어 무엇인지 알아보기 쉽게 합니다.`, to: { pick: '0', cx: .3, cy: .7, pic: 'pick' } },
  ],
  why: [
    ['개수가 맞아야 하는 이유', `float3에는 숫자가 정확히 세 개 들어가야 합니다. 두 개짜리인 uv와 숫자 하나를 이어 float3(uv, 0)처럼 만들 수도 있습니다.`],
    ['색에 자료를 담는 이유', `텍스처는 색 네 개를 저장합니다. 거칠기, 금속, 그림자처럼 숫자 하나씩인 자료를 성분마다 넣으면 텍스처 한 장으로 끝납니다.`],
    ['앞에서부터 계산하는 묶음', `float3끼리 더하거나 곱하면 같은 자리끼리 계산합니다. 첫 번째는 첫 번째끼리, 두 번째는 두 번째끼리입니다.`],
  ],
  uses: [
    ['마스크 텍스처', '텍스처 한 장의 R, G, B에 서로 다른 마스크를 넣고 하나씩 꺼내 씁니다.'],
    ['값 확인', '섞여서 알아보기 어려운 색을 성분마다 나눠 봅니다.'],
    ['방향 꺼내기', '노멀의 z만 꺼내 위를 보는 면을 찾습니다.'],
  ],
  mistakes: [
    '숫자 하나를 색이 들어갈 자리에 넣고 빨강으로 나오기를 기대합니다. 세 자리에 똑같이 들어가 회색이 됩니다.',
    'float2에 z를 적습니다. 없는 자리라서 컴파일되지 않습니다.',
    '한 번에 x와 g를 섞어 적습니다. xyzw와 rgba는 함께 쓸 수 없습니다.',
  ],
  missions: [
    { t: '파랑만 꺼내 왼쪽이 밝은지 보기', c: S => S.pick === '2' },
    { t: '원래 색이 (0.5, 0.5, 0.5)가 되는 자리 찾기', c: S => Math.abs(S.cx - .5) < .02 && Math.abs(S.cy - .5) < .02 },
    { t: '순서를 바꿔도 색이 그대로인 자리 찾기', c: S => S.pick === '3' && Math.abs(S.cx - .5) < .02 },
  ],
  now: S => ({ source: show(src(S)), Pick: CODE[+S.pick] }),
  calc: S => `<div>파란 점의 자리 (${fmt(S.cx, 2)}, ${fmt(S.cy, 2)})</div>${chip(src(S), `source ${show(src(S))}`)}<div>${CODE[+S.pick]}</div>${chip(out(S), show(out(S)))}`,
});
