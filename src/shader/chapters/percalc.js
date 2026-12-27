// 기초 예제. 같은 원을 버텍스 셰이더와 픽셀 셰이더에서 따로 구해 비교한다. 칸의 설명은 ../example.js 에 있다.
import { fmt, pal, alpha } from '../../lab/engine.js';
import { example } from '../example.js';
import { panel } from '../mesh.js';
import vs from '../code/percalc.vert?raw';
import fs from '../code/percalc.frag?raw';

const N = { few: 4, some: 16, many: 64 };

export default example({
  id: 'percalc',
  short: '어디서 계산할까',
  title: '어디서 계산할까',
  lead: `같은 계산도 버텍스 셰이더에 두면 꼭짓점의 수만큼, 픽셀 셰이더에 두면 픽셀의 수만큼 실행됩니다.`,
  terms: ['VSMain', 'PSMain', 'early', 'VSOutput', 'InPixel', 'Circle'],
  pics: [['vs', '버텍스에서'], ['ps', '픽셀에서']],
  shapes: [['few', '4칸', panel(4)], ['some', '16칸', panel(16)], ['many', '64칸', panel(64)]],
  params: [['radius', '반지름', .05, .5, .01]],
  checks: [['grid', '꼭짓점 보기']],
  passes: [{ vs, fs }],
  uniforms: (S, k) => ({ Radius: S.radius, InPixel: k === 'ps' ? 1 : 0 }),
  mark(O, S, k) {
    const n = N[S.shape]; if (S.grid !== 'on' || n > 16) return;
    for (let i = 0; i <= n; i++) { const p = 1 - 2 * i / n; O.line([0, p, 1], [0, p, -1], alpha(pal.ink, .3), 1); O.line([0, 1, p], [0, -1, p], alpha(pal.ink, .3), 1); }
    if (k === 'vs' && n < 16) for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) O.dot([0, 1 - 2 * i / n, 1 - 2 * j / n], Math.hypot(i / n - .5, j / n - .5) <= S.radius ? pal.a : pal.muted, 5);
  },
  view: { dist: 3.2, yaw: 0, pitch: 0 },
  play: () => ({ ms: 4000, lin: true, at: u => ({ radius: .275 - .225 * Math.cos(6.283 * u) }) }),
  state: { radius: .3, grid: 'on' },
  story: [
    { h: '계산하는 곳이 두 군데', t: `{{VSMain}}은 꼭짓점마다, {{PSMain}}은 픽셀마다 실행됩니다. 두 그림은 원을 구하는 코드가 같고, 그 코드를 둔 곳만 다릅니다.`, to: { shape: 'some', radius: .3, grid: 'on', pic: 'ps' } },
    { h: '꼭짓점 사이는 섞은 값', t: `왼쪽은 꼭짓점에서만 원의 안쪽인지 확인했습니다. 그 사이의 픽셀은 섞인 값을 받으므로 경계가 뭉개집니다.`, to: { shape: 'some', radius: .3, grid: 'on', pic: 'vs' } },
    { h: '꼭짓점이 적으면', t: `한 줄에 4칸이면 원의 안쪽에 들어오는 꼭짓점이 몇 개뿐입니다. 어떤 반지름에서는 원이 네모나 마름모로 보입니다.`, to: { shape: 'few', radius: .2, grid: 'on', pic: 'vs' }, then: { radius: .4 } },
    { h: '꼭짓점을 늘리면', t: `64칸으로 나누면 왼쪽도 원에 가까워집니다. 그 대신 꼭짓점이 4225개로 늘어납니다. 모양이 갑자기 바뀌는 계산은 픽셀에 두는 편이 낫습니다.`, to: { shape: 'many', radius: .3, grid: 'on', pic: 'vs' } },
  ],
  why: [
    ['버텍스에서 계산해도 되는 것', `천천히 바뀌는 값은 섞어도 거의 같습니다. 위치, UV, 멀리 있는 물체의 안개가 그렇습니다.`],
    ['픽셀에서 계산해야 하는 것', `원의 경계, 하이라이트, 텍스처처럼 좁은 곳에서 크게 바뀌는 값입니다. 꼭짓점 사이에 있는 변화는 섞어서 만들 수 없습니다.`],
    ['항상 버텍스가 싼 것은 아님', `멀리 있어 작게 보이는 물체는 꼭짓점이 픽셀보다 많을 수 있습니다. 이때는 버텍스에서 계산하는 편이 더 비쌉니다.`],
  ],
  uses: [
    ['버텍스로 옮겨 비용 줄이기', '화면을 크게 차지하는 바닥의 천천히 바뀌는 계산을 옮깁니다.'],
    ['풀과 나뭇잎', '흔들리는 위치는 버텍스에서만 바꿀 수 있습니다.'],
    ['뭉개진 그림 찾기', '빛이나 무늬가 삼각형 모양으로 번지면 버텍스에서 계산했는지 봅니다.'],
  ],
  mistakes: [
    '버텍스 셰이더에서 구한 값이 픽셀에서도 정확하다고 생각합니다. 꼭짓점 사이는 섞은 값입니다.',
    '버텍스 셰이더에서 정규화한 방향을 픽셀에서 그대로 씁니다. 섞이면서 짧아집니다.',
    '모든 계산을 버텍스로 옮깁니다. 꼭짓점이 많은 메시에서는 이득이 없습니다.',
  ],
  missions: [
    { t: '4칸에서 원의 안쪽에 꼭짓점을 하나만 남기기', c: S => S.shape === 'few' && S.radius < .24 },
    { t: '64칸으로 바꿔 두 그림 비교하기', c: S => S.shape === 'many' },
    { t: '16칸에서 꼭짓점 보기를 끄고 뭉개진 경계 보기', c: S => S.shape === 'some' && S.grid === 'off' },
  ],
  now: S => ({ Radius: fmt(S.radius, 2) }),
  calc: S => { const n = N[S.shape], v = (n + 1) ** 2, O = 500 * 500; let hit = 0; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) hit += Math.hypot(i / n - .5, j / n - .5) <= S.radius;
    return `<div>꼭짓점 (${n} + 1) × (${n} + 1) = <b>${v}개</b></div><div>원의 안쪽에 있는 꼭짓점 ${hit}개</div><div>판이 화면에서 500 × 500이면 픽셀 <b>${O}개</b></div><div>픽셀에서 계산하면 ${fmt(O / v, 0)}배 많이 실행됩니다.</div>`; },
});
