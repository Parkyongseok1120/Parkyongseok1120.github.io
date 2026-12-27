// 예제. 밝기를 몇 단계로 끊어 만화처럼 칠한다. 칸의 설명은 ../example.js 에 있다.
import { fmt } from '../../lab/engine.js';
import { example, chip, behind } from '../example.js';
import { ball, knot, torus } from '../mesh.js';
import vs from '../code/common.vert?raw';
import fs from '../code/cel.frag?raw';

const BASE = [.98, .66, .42], SHADOW = [.42, .24, .5];
const mix = t => SHADOW.map((x, i) => x + (BASE[i] - x) * t);

export default example({
  id: 'cel',
  short: '셀 셰이딩',
  title: '셀 셰이딩',
  lead: `셀 셰이딩은 부드럽게 변하는 밝기를 몇 단계로 끊어 만화처럼 칠하는 방법입니다.`,
  terms: ['Steps', 'Softness', 'HighlightSize', 'floor', 'smoothstep', 'lerp'],
  math: ['vops'],
  pics: [['smooth', '부드러운 밝기'], ['cel', '셀 셰이딩']],
  shapes: [['knot', '매듭', knot()], ['ball', '공', ball()], ['torus', '고리', torus()]],
  params: [['around', '빛 방향', -180, 180, 1, '°'], ['up', '빛 높이', -80, 80, 1, '°'], ['steps', '단계 수', 2, 6, 1], ['soft', '경계 폭', .02, 1, .01], ['shine', '하이라이트', 0, .15, .005]],
  passes: [{ vs, fs }],
  uniforms: (S, k) => ({ BaseColor: BASE, ShadowColor: SHADOW, Steps: k === 'cel' ? Math.round(S.steps) : 256, Softness: S.soft, HighlightSize: k === 'cel' ? S.shine : 0 }),
  view: { dist: 5.4, yaw: -52, pitch: 18 },
  state: { steps: 3, soft: .02, shine: 0 },
  story: [
    { h: '밝기 구하기', t: `앞에서 한 것처럼 노멀과 빛의 방향을 {{dot}}으로 비교합니다. 결과가 −1~1이므로 0.5를 곱하고 0.5를 더해 0~1로 맞춥니다. 이 값이 밝기입니다.`, to: { shape: 'ball', steps: 2, soft: .02, shine: 0, around: 35, up: 40, pic: 'smooth' } },
    { h: '두 단계로 끊기', t: `밝기에 {{Steps}}를 곱하고 {{floor}}로 소수를 버립니다. 부드럽게 변하던 값이 계단처럼 몇 개만 남습니다. 두 단계면 밝은 쪽과 어두운 쪽으로 나뉩니다.`, to: { shape: 'ball', steps: 2, soft: .02, pic: 'cel' }, then: { around: -60 } },
    { h: '단계 늘리기', t: `단계를 늘리면 중간 색이 생깁니다. 어두운 쪽 색은 검정으로 두지 않고 따로 고른 색을 씁니다.`, to: { shape: 'knot', steps: 3, around: 35, pic: 'cel' } },
    { h: '경계 다듬기', t: `{{Softness}}는 단계가 바뀌는 곳에서 두 색을 섞는 폭입니다. 0에 가까우면 경계가 계단처럼 보이고, 1에 가까우면 단계가 거의 보이지 않습니다.`, to: { steps: 3, soft: .02, pic: 'cel' }, then: { soft: .35 } },
    { h: '하이라이트 자르기', t: `빛과 카메라의 가운데 방향인 {{H}}가 노멀과 가까운 곳이 반짝이는 곳입니다. {{step}}으로 기준보다 큰 곳만 남겨 또렷한 모양으로 만듭니다.`, to: { soft: .06, shine: 0, pic: 'cel' }, then: { shine: .05 } },
  ],
  why: [
    ['0.5를 곱하고 더하는 이유', `dot의 결과는 -1~1입니다. 음수를 0으로 자르면 빛을 등진 쪽이 모두 같은 값이 되어 그 안에서는 단계를 나눌 수 없습니다. 0~1로 옮기면 뒤쪽까지 단계를 나눌 수 있습니다.`],
    ['단계 수에서 1을 빼고 나누는 이유', `3단계로 끊으면 floor의 결과는 0, 1, 2입니다. 3으로 나누면 가장 밝은 값이 0.67이라서 밝은 쪽 색이 나오지 않습니다. 2로 나눠야 0, 0.5, 1이 됩니다.`],
    ['색을 정하는 다른 방법', `가로로 긴 텍스처에 단계별 색을 그려 두고 밝기로 읽는 방법도 많이 씁니다. 단계의 위치와 색을 그림으로 고칠 수 있습니다.`],
  ],
  uses: [
    ['만화 느낌의 캐릭터', '얼굴과 옷의 그림자를 한두 단계로 나눕니다.'],
    ['멀리서 구분하기', '색이 몇 개로 줄어서 작은 화면에서도 모양이 잘 보입니다.'],
    ['다른 값 끊기', '물의 깊이나 안개처럼 0~1인 값이면 같은 방법으로 층을 만듭니다.'],
  ],
  mistakes: [
    '빛의 방향을 반대로 넣습니다. 언리얼의 Directional Light가 바라보는 방향은 표면에서 빛으로 가는 방향의 반대입니다.',
    '각진 메시에 그대로 씁니다. 면마다 노멀이 하나라서 면 전체가 한 색으로 바뀝니다.',
    '경계 폭을 0으로 둡니다. 경계의 픽셀이 계단처럼 보이고 움직일 때 깜빡입니다.',
  ],
  missions: [
    { t: '단계 수를 5 이상으로 늘리기', c: S => S.steps >= 5 },
    { t: '경계 폭을 0.9 이상으로 올려 부드러운 밝기와 비교하기', c: S => S.soft >= .9 },
    { t: '빛을 물체 뒤로 보내고 하이라이트가 사라지는지 보기', c: S => S.shine > 0 && behind(S) },
  ],
  now: S => ({ Steps: fmt(S.steps, 0), Softness: fmt(S.soft, 2), HighlightSize: fmt(S.shine, 3) }),
  calc: S => { const n = Math.round(S.steps); return `<div>밝기를 ${n}단계로 끊은 색</div>${Array.from({ length: n }, (_, i) => chip(mix(i / (n - 1)), `밝기 ${fmt(i / n, 2)}부터, 섞는 비율 ${fmt(i / (n - 1), 2)}`)).join('')}`; },
});
