// 파이프라인 예제. 한 프레임을 만드는 일곱 단계의 결과를 차례로 본다. 셰이더 하나가 Stage 에 맞춰 단계마다 다른 값을 칠한다.
import { fmt, pal, cross3 } from '../../lab/engine.js';
import { norm, scale } from '../../lab/math3.js';
import { example, chip, light } from '../example.js';
import { ball, box, board, put, IDENTITY } from '../mesh.js';
import vs from '../code/common.vert?raw';
import fs from '../code/frame.frag?raw';

/** 단계마다 [이름, 읽는 것, 적는 것, 언리얼에서 부르는 이름] */
const STAGE = [
  ['그림자', '물체의 모양', '빛에서 잰 거리', 'Shadow Depths'], ['깊이', '물체의 모양', '카메라에서 잰 거리', 'PrePass'], ['표면 정보', '머티리얼과 텍스처', '색, 노멀, 거칠기', 'BasePass'],
  ['빛', '표면 정보, 깊이, 그림자', '빛을 받은 색', 'Lights'], ['반투명', '지금까지의 화면과 깊이', '뒤의 색과 섞은 색', 'Translucency'], ['후처리', '지금까지의 화면', '색을 맞춘 화면', 'PostProcessing'], ['UI', '글자와 그림', '모니터에 나갈 화면', 'Slate'],
];
const BALL = [.35, -.85, -.28, .72], BOX = [-.35, .85, -.45, .55]; // x, y, z, 반지름이나 반 변. 그림자도 이 값으로 구한다
const solid = (mesh, color, rough) => ({ vs, fs, mesh: () => mesh, u: S => ({ BaseColor: color, Roughness: rough, Opacity: 1, ...eye(S) }) });
/** 그림자 단계는 카메라 대신 빛의 자리에서 그린다. 멀어도 작아지지 않는 평행한 투영이다. */
function eye(S) {
  if (S.stage !== '0') return {};
  const f = scale(sun(S), -1), r = norm(cross3([0, 0, 1], f)), u = cross3(f, r), k = 1 / 2.5, rows = [scale(r, k * 9 / 16), scale(u, k), scale(f, .12)];
  return { View: [...[0, 1, 2].flatMap(c => [...rows.map(v => v[c]), 0]), 0, 0, 0, 1], Proj: IDENTITY };
}
const sun = S => light(S.sunx, S.suny);

/** 화면 전체를 한 번 더 바꾸는 후처리. 가운데는 따뜻하게, 가장자리는 어둡게 한다. */
function post(c, w, h) {
  c.globalCompositeOperation = 'soft-light'; c.fillStyle = 'rgba(255,176,96,.75)'; c.fillRect(0, 0, w, h);
  c.globalCompositeOperation = 'source-over'; const g = c.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .3, w / 2, h / 2, Math.hypot(w, h) * .56); g.addColorStop(0, 'rgba(8,10,24,0)'); g.addColorStop(1, 'rgba(8,10,24,.78)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
}
function hud(c, w, h) {
  const u = Math.max(9, Math.min(16, w / 42)), x = u * 1.6, y = h - u * 3.2;
  c.font = `700 ${u}px ${pal.font}`; c.fillStyle = '#fff'; c.fillText('HP 72 / 100', x, y - u * .7);
  c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(x, y, u * 12, u); c.fillStyle = 'rgb(236,92,82)'; c.fillRect(x, y, u * 12 * .72, u); c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.strokeRect(x, y, u * 12, u);
  c.beginPath(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { c.moveTo(w / 2 + a * u * .4, h / 2 + b * u * .4); c.lineTo(w / 2 + a * u * 1.1, h / 2 + b * u * 1.1); } c.lineWidth = 2; c.stroke();
}
function mark(O, S) {
  const c = O.c, w = O.w, h = O.h, st = +S.stage, d = O.el.width / w;
  c.save(); c.globalCompositeOperation = 'destination-over';
  if (st < 2) c.fillStyle = '#000'; else if (st === 2) c.fillStyle = 'rgb(14,16,22)'; else { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgb(96,142,204)'); g.addColorStop(1, 'rgb(206,222,236)'); c.fillStyle = g; }
  c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'source-over';
  if (st >= 5) post(c, w, h);
  if (st >= 6) hud(c, w, h);
  if (st === 2) { c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); for (const k of [1, 2]) { const x = Math.round(O.el.width * k / 3) / d; c.moveTo(x, 0); c.lineTo(x, h); } c.stroke(); const z = Math.max(12, Math.min(16, w / 40)); c.font = `700 ${z}px ${pal.font}`; ['색', '노멀', '거칠기'].forEach((t, i) => { c.lineWidth = 4; c.strokeStyle = '#000'; c.strokeText(t, w * i / 3 + 14, z + 32); c.fillStyle = '#fff'; c.fillText(t, w * i / 3 + 14, z + 32); }); }
  c.restore();
}

export default example({
  id: 'frame',
  short: '한 프레임',
  title: '한 프레임이 완성되는 순서',
  lead: `게임 화면은 한 번에 그려지지 않습니다. 여러 번 나누어 그리고, 앞에서 만든 그림을 다음 단계가 읽어서 씁니다.`,
  terms: ['BaseColor', 'Roughness', 'GBuffer', 'SV_Target0', 'SV_Target1', 'normalWS'],
  pics: [['out', '이 단계의 결과']],
  shapes: [['floor', '장면', put(board(), [1, 1, 1], [0, 0, 0])]],
  extra: { ground: ground(), ball: put(ball(), Array(3).fill(BALL[3]), BALL.slice(0, 3)), box: put(box(), Array(3).fill(BOX[3]), BOX.slice(0, 3)), glass: put(box(), [.03, .8, .62], [1.45, .1, -.38]) },
  choices: [['stage', '볼 단계', STAGE.map(([t], i) => [String(i), `${i + 1}. ${t}`])]],
  params: [['sunx', '빛의 방향', -180, 180, 1, '°'], ['suny', '빛의 높이', 20, 80, 1, '°'], ['opacity', '유리의 불투명도', 0, 1, .01]],
  passes: [
    solid('ground', [.52, .55, .5], .9), solid('ball', [.95, .5, .22], .25), solid('box', [.3, .52, .92], .6),
    { vs, fs, mesh: () => 'glass', on: S => +S.stage >= 4, blend: () => 'read', u: S => ({ BaseColor: [.62, .95, .86], Roughness: .1, Opacity: S.opacity }) },
  ],
  uniforms: S => ({ LightDir: sun(S), Stage: +S.stage, Ball: BALL, Box: BOX }),
  mark,
  view: { dist: 5.4, yaw: -22, pitch: 20 }, ground: null,
  play: () => ({ ms: 10500, lin: true, at: u => ({ stage: String(Math.min(6, Math.floor(u * 7))) }) }),
  state: { stage: '0', sunx: 60, suny: 45, opacity: .45 },
  story: [
    { h: '빛에서 본 거리', t: `빛의 자리에서 장면을 한 번 그려서 거리만 적습니다. 밝을수록 빛에 가깝습니다. 이 그림을 섀도맵이라고 하고, 나중에 어디가 그늘인지 찾을 때 씁니다.`, to: { stage: '0', sunx: 60, suny: 45, opacity: .45 }, then: { sunx: 100 } },
    { h: '깊이 먼저', t: `이제 카메라의 자리에서 거리만 적습니다. 다음 단계가 이 값과 비교해서 가려진 픽셀을 건너뜁니다.`, to: { stage: '1', sunx: 60, suny: 45 } },
    { h: '표면 정보 모으기', t: `머티리얼을 계산하는 단계입니다. 아직 빛은 없고, 색과 노멀, 거칠기를 여러 장에 나누어 적습니다. 이 그림들을 묶어 G버퍼라고 합니다.`, to: { stage: '2', sunx: 60, suny: 45 } },
    { h: '빛 계산하기', t: `적어 둔 표면 정보를 읽어서 픽셀마다 빛을 계산합니다. 섀도맵과 비교해서 빛이 닿지 않는 곳은 어둡게 둡니다. 물체를 다시 그리지 않으므로 빛이 많아도 버틸 수 있습니다.`, to: { stage: '3', sunx: 60, suny: 45 }, then: { sunx: 130 } },
    { h: '반투명 얹기', t: `유리나 연기는 뒤의 색을 알아야 섞을 수 있습니다. 그래서 불투명한 물체가 모두 끝난 다음에 그립니다.`, to: { stage: '4', sunx: 60, suny: 45, opacity: 0 }, then: { opacity: .45 } },
    { h: '화면 전체 바꾸기', t: `다 그려진 화면을 그림처럼 읽어서 색과 밝기를 맞춥니다. 이 단계를 후처리라고 합니다. 여기서는 색을 따뜻하게 하고 가장자리를 어둡게 했습니다.`, to: { stage: '5', sunx: 60, suny: 45, opacity: .45 } },
    { h: '마지막에 UI', t: `체력 바와 조준점은 맨 나중에 얹습니다. 후처리를 거치지 않아서 글자의 색이 바뀌거나 흐려지지 않습니다. 이 화면이 모니터로 나갑니다.`, to: { stage: '6', sunx: 60, suny: 45, opacity: .45 } },
  ],
  why: [
    ['디퍼드와 포워드', `표면 정보를 먼저 모으고 빛을 나중에 계산하는 방식을 디퍼드라고 합니다. 물체를 그리면서 빛까지 한 번에 계산하는 방식은 포워드입니다. 언리얼은 PC와 콘솔에서 디퍼드를 기본으로 씁니다.`],
    ['실제 엔진은 더 많음', `여기서는 큰 단계만 골랐습니다. 실제 언리얼에는 간접광, 반사, 하늘, 안개, 안티에일리어싱도 있고, 버전과 설정에 따라 순서도 조금씩 다릅니다.`],
    ['단계를 나누는 비용', `화면 크기의 그림을 여러 장 적고 다시 읽으므로 메모리가 많이 듭니다. 모바일에서 포워드를 많이 쓰는 이유입니다.`],
  ],
  uses: [
    ['프레임 살펴보기', 'RenderDoc 같은 도구로 단계마다 나온 그림을 열어 어디서 잘못됐는지 찾습니다.'],
    ['느린 단계 찾기', '빛이 느린지, 반투명이 느린지, 후처리가 느린지 시간을 나누어 봅니다.'],
    ['효과를 넣을 자리', '물체 하나의 효과는 표면 정보에서, 화면 전체의 효과는 후처리에서 만듭니다.'],
  ],
  mistakes: [
    '유리에 G버퍼를 기대합니다. 반투명은 표면 정보를 적는 단계를 지나지 않아서 데칼이나 화면 반사가 다르게 보입니다.',
    '후처리에서 물체 하나만 골라 바꾸려고 합니다. 이미 그림 한 장이라서, 골라낼 표시를 미리 적어 두어야 합니다.',
    '빛 하나를 추가하면 물체를 모두 다시 그린다고 생각합니다. 디퍼드에서는 적어 둔 표면 정보를 읽습니다. 그림자를 만드는 빛은 섀도맵을 더 그립니다.',
  ],
  missions: [
    { t: '빛을 낮춰 그림자를 길게 만들기', c: S => +S.stage >= 3 && S.suny < 28 },
    { t: '3단계에서 빛을 돌려도 그림이 그대로인지 확인하기', c: S => { if (S.stage !== '2') { S.from = null; return false; } S.from ??= S.sunx; return Math.abs(S.sunx - S.from) > 30; } },
    { t: '유리를 완전히 불투명하게 만들기', c: S => +S.stage >= 4 && S.opacity > .98 },
  ],
  now: S => ({ BaseColor: '물체마다 다름', Roughness: '공 0.25, 상자 0.6, 바닥 0.9', LightDir: `(${sun(S).map(x => fmt(x, 2)).join(', ')})` }),
  calc: S => { const st = +S.stage, [t, from, to, ue] = STAGE[st];
    return `<div class="big">${st + 1}. ${t}</div><div>읽는 것 <b>${from}</b></div><div>적는 것 <b>${to}</b></div><div>언리얼의 GPU 프로파일러에서 찾을 이름 <b>${ue}</b></div>${st === 2 ? chip([.95, .5, .22], '공의 색') + chip([.3, .52, .92], '상자의 색') : ''}${st === 0 ? '<div>보는 자리가 카메라가 아니라 빛입니다.</div>' : ''}`; },
});

/** 위를 보는 바닥. 물체들이 놓이는 높이가 z = -1 이다. */
function ground() { const s = 3.4; return { pos: [-s, -s, -1, s, -s, -1, s, s, -1, -s, s, -1], nor: [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], idx: [0, 1, 2, 0, 2, 3] }; }
