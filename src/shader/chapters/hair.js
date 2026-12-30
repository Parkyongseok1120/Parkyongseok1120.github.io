// 표면 예제. 노멀 대신 결의 방향으로 하이라이트를 구한다. 칸의 설명은 ../example.js 에 있다.
import { D2R, fmt } from '../../lab/engine.js';
import { add, norm } from '../../lab/math3.js';
import { example } from '../example.js';
import { ball, knot } from '../mesh.js';
import vs from '../code/hair.vert?raw';
import fs from '../code/hair.frag?raw';

const HAIR = { BaseColor: [.36, .17, .1], ShineColor: [.95, .72, .5] }, METAL = { BaseColor: [.36, .39, .45], ShineColor: [.85, .9, 1] };
/** 정수리에서 아래로 빗은 공. 결의 방향은 세로로 내려가는 쪽이다. */
const HEAD = (() => { const m = ball(96, 48), w = 97; m.tan = m.pos.flatMap((_, i) => { if (i % 3) return []; const k = i / 3, a = (k % w) / 96 * 2 * Math.PI, b = Math.floor(k / w) / 48 * Math.PI; return [Math.cos(b) * Math.cos(a), Math.cos(b) * Math.sin(a), -Math.sin(b)]; }); return m; })();
/** 관을 따라 결이 난 매듭. 한 줄에 21개씩 이어진 꼭짓점의 다음 줄까지가 결의 방향이다. */
const BRAID = (() => { const m = knot(), w = 21, rows = m.pos.length / 3 / w, at = (r, j) => { const k = (r * w + j) * 3; return m.pos.slice(k, k + 3); }; m.tan = []; m.uv = [];
  for (let r = 0; r < rows; r++) for (let j = 0; j < w; j++) { const last = r === rows - 1; m.tan.push(...norm(add(at(last ? 1 : r + 1, j), at(last ? 0 : r, j), -1))); m.uv.push(j / (w - 1), r / (rows - 1) * 5); }
  return m; })();

export default example({
  id: 'hair',
  short: '결을 따라 빛나기',
  title: '결을 따라 빛나기',
  lead: `머리카락과 솔질한 금속에는 둥근 점이 아니라 긴 띠 모양의 하이라이트가 생깁니다. 노멀 대신 결의 방향을 빛과 비교하면 이 띠가 나옵니다.`,
  terms: ['T', 'H', 'along', 'side', 'Shift', 'Sharpness', 'GrainTurn', 'lane', 'shine'],
  math: ['vops'],
  pics: [['normal', '노멀로 구한 것'], ['grain', '결로 구한 것']],
  shapes: [['head', '공', HEAD], ['braid', '매듭', BRAID]],
  choices: [['turn', '결의 방향', [['0', '위아래'], ['1', '옆으로']]]],
  params: [['sharp', '날카로움', 4, 200, 1], ['shift', '어긋나는 양', 0, 1.5, .05], ['around', '빛 방향', -180, 180, 1, '°'], ['up', '빛 높이', -80, 80, 1, '°']],
  passes: [{ vs, fs }],
  uniforms: (S, k) => ({ ...S.turn === '1' ? METAL : HAIR, Sharpness: S.sharp, Shift: S.shift, StrandCount: 90, GrainTurn: +S.turn, UseNormal: k === 'normal' ? 1 : 0 }),
  view: { dist: 4.6, yaw: -52, pitch: 18 },
  state: { turn: '0', sharp: 60, shift: .5, around: 40, up: 45 },
  story: [
    { h: '노멀로 구한 하이라이트', t: `하이라이트 장에서 만든 식은 둥근 점을 만듭니다. 당구공처럼 매끈한 표면에는 맞지만, 머리카락에 쓰면 플라스틱 모자처럼 보입니다.`, to: { shape: 'head', turn: '0', sharp: 60, shift: 0, around: 40, up: 45, pic: 'normal' } },
    { h: '결과 직각인 곳 찾기', t: `머리카락 한 올은 가는 원통입니다. 가운데 방향 {{H}}가 올의 방향 {{T}}와 직각일 때 가장 밝습니다. 나란히 난 올에서 이런 자리가 옆으로 이어져서 띠가 됩니다.`, to: { shape: 'head', turn: '0', sharp: 60, shift: 0, around: 40, up: 45, pic: 'grain' } },
    { h: '띠 흩트리기', t: `실제 머리카락은 올마다 조금씩 다르게 누워 있습니다. 결마다 다른 값으로 T를 기울이면 띠의 가장자리가 들쭉날쭉해집니다.`, to: { shape: 'head', turn: '0', sharp: 60, shift: 0, around: 40, up: 45, pic: 'grain' }, then: { shift: .7 } },
    { h: '빛을 따라 움직이는 띠', t: `빛이 높으면 띠가 정수리로 올라가고 낮으면 내려옵니다. 텍스처에 그려 넣은 띠는 빛이 바뀌어도 움직이지 않습니다.`, to: { shape: 'head', turn: '0', sharp: 60, shift: .5, around: 40, up: 75, pic: 'grain' }, then: { up: 10 } },
    { h: '솔질한 금속', t: `결을 옆으로 돌리면 띠가 세로로 섭니다. 냄비나 손잡이처럼 돌려 가며 깎은 금속이 이렇게 보입니다. 코드는 같고 T의 방향만 바뀌었습니다.`, to: { shape: 'head', turn: '1', sharp: 60, shift: .3, around: 40, up: 45, pic: 'grain' } },
  ],
  why: [
    ['sqrt(1 − along²)인 이유', `길이가 1인 두 방향의 dot은 사이 각의 cos입니다. 직각일 때 커지는 값은 sin이고, sin² + cos² = 1이라서 cos을 알면 sin을 구할 수 있습니다.`],
    ['노멀이 필요 없는 이유', `가는 올은 둘레의 모든 방향으로 노멀이 있습니다. 하나를 고를 수 없으므로 올이 뻗은 방향만 씁니다. 빛을 등진 쪽을 지울 때만 물체의 노멀을 씁니다.`],
    ['두 겹으로 만들기', `실제 머리카락은 흰 띠 옆에 머리 색이 섞인 띠가 하나 더 있습니다. T를 반대쪽으로 기울여 한 번 더 구하고, 색을 곱해 더하면 됩니다.`],
  ],
  uses: [
    ['캐릭터의 머리카락', '정수리에 고리처럼 걸리는 띠를 만듭니다.'],
    ['솔질한 금속', '무기의 날이나 가전제품의 겉면에 씁니다.'],
    ['비단과 새틴', '실이 난 방향으로 길게 빛나는 옷감을 만듭니다.'],
  ],
  mistakes: [
    '결의 방향이 UV와 다릅니다. 머리카락의 UV를 결에 맞춰 세로로 펴 두지 않으면 띠가 엉뚱한 쪽으로 납니다.',
    '빛을 등진 쪽을 지우지 않습니다. 이 식은 앞뒤를 모르기 때문에 뒤통수에도 띠가 생깁니다.',
    '띠를 하나의 매끈한 선으로 둡니다. 어긋나는 양이 0이면 머리에 띠를 두른 것처럼 보입니다.',
  ],
  missions: [
    { t: '날카로움을 150 이상으로 올려 가는 띠 만들기', c: S => S.sharp >= 150 },
    { t: '매듭에서 어긋나는 양을 1 이상으로 올리기', c: S => S.shape === 'braid' && S.shift >= 1 },
    { t: '결을 옆으로 돌리고 빛의 높이 바꾸기', c: S => S.turn === '1' && Math.abs(S.up - 45) >= 20 },
  ],
  now: S => ({ Sharpness: fmt(S.sharp), Shift: fmt(S.shift, 2), GrainTurn: S.turn, StrandCount: '90' }),
  calc: S => `<div>결과 H가 이루는 각마다 하이라이트의 세기</div>${[90, 85, 80, 70, 45].map(a => `<div>${a}°: sin이 ${fmt(Math.sin(a * D2R), 3)}, ${fmt(S.sharp)}번 곱하면 <b>${fmt(Math.sin(a * D2R) ** S.sharp, 3)}</b></div>`).join('')}`,
});
