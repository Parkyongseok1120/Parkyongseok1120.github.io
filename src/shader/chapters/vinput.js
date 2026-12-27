// 버텍스 셰이더의 첫 번째. 메시의 꼭짓점에 어떤 값이 저장되어 있는지 본다. 칸의 설명은 ../example.js 에 있다.
import { fmt, pal, alpha } from '../../lab/engine.js';
import { add } from '../../lab/math3.js';
import { example } from '../example.js';
import { board, crate } from '../mesh.js';
import vs from '../code/common.vert?raw';
import fs from '../code/vinput.frag?raw';

const MESH = { board: board(), crate: crate() }, KIND = ['pos', 'uv', 'nor'], NAME = { pos: '위치', uv: 'UV', nor: '노멀' };
const get = (m, i) => ({ pos: m.pos.slice(i * 3, i * 3 + 3), uv: m.uv.slice(i * 2, i * 2 + 2), nor: m.nor.slice(i * 3, i * 3 + 3) });
const txt = v => `(${v.map(x => fmt(x, 1)).join(', ')})`;
/** 표에 보여 줄 꼭짓점. 판은 네 개 모두, 상자는 앞쪽 위 모서리에 겹쳐 있는 세 개 */
const list = S => S.shape === 'board' ? [0, 1, 2, 3].map(i => get(MESH.board, i)) : Array.from({ length: 24 }, (_, i) => get(MESH.crate, i)).filter(p => p.pos.every(x => x === 1));

export default example({
  id: 'vinput',
  short: '꼭짓점에 든 값',
  title: '꼭짓점에 든 값',
  lead: `버텍스 셰이더는 메시의 꼭짓점을 하나씩 받습니다. 꼭짓점마다 위치와 UV, 노멀 같은 숫자가 저장되어 있습니다.`,
  terms: ['VSInput', 'VSOutput', 'VSMain', 'posOS', 'normalOS', 'uv', 'posCS', 'SV_Position'],
  pics: [['out', '저장된 값을 색으로 본 것']],
  shapes: [['board', '판', MESH.board], ['crate', '상자', MESH.crate]],
  choices: [['kind', '볼 값', KIND.map(k => [k, NAME[k]])]],
  params: [],
  passes: [{ vs, fs }],
  uniforms: S => ({ Show: KIND.indexOf(S.kind) }),
  mark(O, S) {
    if (S.shape === 'board') { O.line([0, 1, 1], [0, -1, -1], alpha(pal.ink, .45), 1.5, [5, 5]); list(S).forEach((p, i) => { O.dot(p.pos, pal.a, 7); O.text(add(p.pos, [0, 0, i > 1 ? -.24 : .06]), `${i} ${txt(p[S.kind])}`, pal.ink); }); return; }
    list(S).forEach(p => { if (S.kind === 'nor') O.arrow(p.pos, add(p.pos, p.nor, .6), pal.a, 3, txt(p.nor)); }); O.dot([1, 1, 1], pal.a, 7);
    if (S.kind !== 'nor') O.text([1, 1, 1], S.kind === 'pos' ? '(1, 1, 1)' : '꼭짓점 3개', pal.ink);
  },
  view: { dist: 4.8, yaw: -32, pitch: 18 },
  play: () => null,
  state: { kind: 'pos' },
  story: [
    { h: '꼭짓점 네 개', t: `네모난 판은 꼭짓점 네 개와 삼각형 두 개로 되어 있습니다. 메시는 이 점들의 목록이고, {{VSMain}}은 목록에서 꼭짓점을 하나씩 받습니다.`, to: { shape: 'board', kind: 'pos' } },
    { h: '위치', t: `꼭짓점에는 물체의 중심에서 잰 위치 {{posOS}}가 들어 있습니다. 숫자 세 개는 X, Y, Z 방향으로 얼마나 떨어졌는지입니다. 위치가 없으면 아무것도 그릴 수 없습니다.`, to: { shape: 'crate', kind: 'pos' } },
    { h: '함께 저장된 값', t: `{{uv}}는 그림을 어디에 맞출지 적은 값입니다. 앞에서 픽셀마다 받아 쓴 uv도 원래는 꼭짓점 네 개에만 저장된 값입니다. 그 사이는 GPU가 채웠습니다.`, to: { shape: 'board', kind: 'uv' } },
    { h: '상자의 꼭짓점은 24개', t: `상자의 모서리는 여덟 군데인데 꼭짓점은 24개입니다. 한 모서리에서 만나는 세 면은 바라보는 방향이 서로 다릅니다. 노멀을 따로 저장하려고 같은 자리에 꼭짓점을 세 개 둡니다.`, to: { shape: 'crate', kind: 'nor' } },
    { h: '꼭 내보내는 값', t: `버텍스 셰이더는 {{posCS}}를 꼭 내보내야 합니다. 꼭짓점이 화면의 어디에 놓이는지 알려 주는 값입니다. 나머지는 픽셀 셰이더에서 쓸 때만 넘깁니다.`, to: { shape: 'board', kind: 'pos' } },
  ],
  why: [
    ['꼭짓점을 나눠 쓰는 방법', `판의 삼각형 두 개는 꼭짓점 두 개를 같이 씁니다. 꼭짓점 여섯 개를 저장하는 대신 네 개를 저장하고, 몇 번을 이어야 하는지 번호만 따로 적습니다. 이 번호를 인덱스라고 합니다.`],
    ['꼭짓점이 늘어나는 경우', `자리가 같아도 UV나 노멀이 다르면 꼭짓점을 나눠야 합니다. 그래서 모델링 프로그램에서 본 수보다 엔진에서 본 수가 많습니다.`],
    ['Y가 화면에서 왼쪽으로 커지는 이유', `언리얼에서는 X가 앞, Y가 오른쪽, Z가 위입니다. 지금은 물체를 앞에서 마주 보고 있어서 물체의 오른쪽이 화면의 왼쪽에 있습니다.`],
    ['버텍스 셰이더가 모르는 것', `꼭짓점 하나의 값만 들어옵니다. 옆 꼭짓점이 어디에 있는지, 어느 삼각형에 속하는지는 알 수 없습니다.`],
  ],
  uses: [
    ['모델 확인하기', '모서리가 이상하게 부드러우면 노멀이 나뉘었는지 봅니다.'],
    ['메모리 줄이기', '쓰지 않는 UV나 꼭짓점 색을 빼면 메시의 크기가 줄어듭니다.'],
    ['값 숨겨 두기', '흔들릴 정도나 이끼가 낄 정도를 꼭짓점의 색에 적어 둡니다.'],
  ],
  mistakes: [
    '메시에 없는 값을 읽습니다. UV가 없는 메시에서는 모든 꼭짓점이 0을 받습니다.',
    '모서리의 수를 꼭짓점의 수로 생각합니다. 상자는 여덟 개가 아니라 24개입니다.',
    '픽셀 셰이더에서 꼭짓점의 값을 그대로 받는다고 생각합니다. 세 꼭짓점의 값이 섞여서 들어옵니다.',
  ],
  missions: [
    { t: '판에서 UV를 골라 왼쪽 위 꼭짓점의 값 읽기', c: S => S.shape === 'board' && S.kind === 'uv' },
    { t: '상자에서 노멀을 골라 한 모서리의 방향 세 개 보기', c: S => S.shape === 'crate' && S.kind === 'nor' },
    { t: '상자에서 UV를 골라 면마다 새로 시작하는지 보기', c: S => S.shape === 'crate' && S.kind === 'uv' },
  ],
  now: () => ({}),
  calc: S => `<div>${S.shape === 'board' ? '판의 꼭짓점 4개' : '앞쪽 위 모서리에 겹친 꼭짓점 3개'}</div>${list(S).map((p, i) => `<div><b>${i}</b> 위치 ${txt(p.pos)}<br>UV ${txt(p.uv)}, 노멀 ${txt(p.nor)}</div>`).join('')}<div>모두 <b>${MESH[S.shape].pos.length / 3}개</b>, 삼각형 ${MESH[S.shape].idx.length / 3}개</div>`,
});
