// 예제. 같은 메시를 부풀려 한 번 더 그리고 뒷면만 남겨 외곽선을 만든다. 칸의 설명은 ../example.js 에 있다.
import { fmt } from '../../lab/engine.js';
import { norm } from '../../lab/math3.js';
import { example, ink } from '../example.js';
import { box, knot, torus } from '../mesh.js';
import vsBase from '../code/common.vert?raw';
import fsBase from '../code/cel.frag?raw';
import vs from '../code/outline.vert?raw';
import fs from '../code/outline.frag?raw';

const NEAR = 5.6, BOX = box();
/** 모서리에 모인 꼭짓점의 노멀을 평균 낸 상자. 가운데가 원점이라 꼭짓점 방향이 곧 평균이다. */
const JOINED = { ...BOX, nor: Array.from({ length: BOX.pos.length / 3 }, (_, i) => norm(BOX.pos.slice(i * 3, i * 3 + 3))).flat() };

export default example({
  id: 'outline',
  short: '외곽선',
  title: '외곽선',
  lead: `물체를 조금 부풀려 한 번 더 그리고 뒷면만 남기면, 물체 밖으로 튀어나온 만큼이 외곽선으로 보입니다.`,
  terms: ['Width', 'KeepWidth', 'BaseDistance', 'outlineOS', 'OutlineColor', 'depth'],
  math: ['view'],
  pics: [['off', '외곽선 없음'], ['on', '외곽선 있음']],
  shapes: [['knot', '매듭', knot()], ['torus', '고리', torus()], ['box', '상자', BOX]],
  extra: { joined: JOINED },
  params: [['width', '두께', 0, .15, .005], ['dist', '카메라 거리', 4, 16, .1], ['yaw', '회전', -180, 180, 1, '°']],
  checks: [['keep', '멀어져도 같은 두께'], ['join', '모서리 노멀 잇기']],
  passes: [
    { vs: vsBase, fs: fsBase },
    { vs, fs, on: (S, k) => k === 'on' && S.width > 0, mesh: S => S.shape === 'box' && S.join === 'on' ? 'joined' : S.shape, cull: 'front' },
  ],
  uniforms: S => ({
    BaseColor: [.5, .78, .86], ShadowColor: [.24, .32, .58], Steps: 3, Softness: .06, HighlightSize: 0,
    OutlineColor: ink(), Width: S.width, KeepWidth: S.keep === 'on' ? 1 : 0, BaseDistance: NEAR,
  }),
  view: { dist: NEAR, yaw: -52, pitch: 22 },
  ground: -1.35,
  play: () => ({ ms: 6000, lin: true, at: (u, v) => ({ yaw: ((v.yaw + 360 * u + 180) % 360 + 360) % 360 - 180 }) }),
  state: { width: .04, dist: NEAR, keep: 'off', join: 'on' },
  story: [
    { h: '부풀려 그리기', t: `물체를 그린 다음 같은 메시를 한 번 더 그립니다. 두 번째에는 꼭짓점을 노멀 방향으로 {{Width}}만큼 밀어서 조금 크게 만듭니다.`, to: { shape: 'knot', width: 0, dist: NEAR, keep: 'off', join: 'on', yaw: 0, pic: 'on' }, then: { width: .05 } },
    { h: '뒷면만 남기기', t: `큰 쪽을 그대로 그리면 물체를 덮어 버립니다. 카메라를 보는 앞면을 빼고 그리면 물체 뒤에 있는 면만 남고, 밖으로 튀어나온 부분이 선으로 보입니다.`, to: { shape: 'torus', width: .05, pic: 'on' }, then: { yaw: 140 } },
    { h: '갈라지는 모서리', t: `상자는 모서리에서 면마다 노멀이 다릅니다. 면이 저마다 다른 쪽으로 밀려서 모서리의 선이 끊어집니다.`, to: { shape: 'box', width: .1, join: 'off', yaw: 20, pic: 'on' } },
    { h: '노멀 이어 주기', t: `모서리에 모인 노멀을 평균 낸 값을 {{outlineOS}}에 따로 저장해 두고 그 방향으로 밉니다. 밝기를 구할 때는 원래 노멀을 그대로 씁니다.`, to: { shape: 'box', width: .1, join: 'off', yaw: 20, pic: 'on' }, then: { join: 'on' } },
    { h: '거리와 두께', t: `멀어지면 선도 같이 얇아집니다. 카메라까지의 거리인 {{depth}}에 맞춰 더 부풀리면 멀리서도 같은 두께로 보입니다.`, to: { shape: 'knot', width: .05, join: 'on', dist: 13, keep: 'off', yaw: 0, pic: 'on' }, then: { keep: 'on' } },
  ],
  why: [
    ['앞면을 빼는 이유', `부풀린 메시의 앞면은 물체보다 카메라에 가깝습니다. 그대로 그리면 물체 전체가 외곽선 색으로 덮입니다. 뒷면은 물체보다 멀어서 겹치는 곳은 깊이 비교에서 지고, 튀어나온 곳만 남습니다.`],
    ['크기를 키우는 것과 다른 점', `물체의 크기를 1.05배로 키우면 원점에서 먼 곳일수록 많이 밀립니다. 손끝은 두껍고 배는 얇아지므로, 꼭짓점마다 노멀 방향으로 같은 거리를 밉니다.`],
    ['비용', `메시를 한 번 더 그리므로 버텍스 셰이더가 두 배로 실행됩니다. 픽셀 셰이더는 색 하나만 내보내서 가볍습니다.`],
  ],
  uses: [
    ['만화 느낌의 캐릭터', '셀 셰이딩과 함께 쓰고, 두께를 버텍스 색에 저장해 눈가나 손끝에서 줄입니다.'],
    ['고른 물체 표시', '주울 수 있는 물건이나 지금 고른 유닛에 색이 있는 선을 두릅니다.'],
  ],
  mistakes: [
    '앞면을 빼지 않습니다. 물체가 외곽선 색 덩어리로 보입니다.',
    '구멍이 있거나 두께가 없는 메시에 씁니다. 뒷면이 없는 곳에는 선이 생기지 않습니다.',
    '두께를 너무 키웁니다. 오목한 곳에서 부풀린 면끼리 뚫고 나옵니다.',
  ],
  missions: [
    { t: '두께를 0.12 이상으로 올려 선이 깨지는 곳 찾기', c: S => S.width >= .12 },
    { t: '상자에서 모서리 노멀 잇기를 꺼 보기', c: S => S.shape === 'box' && S.join === 'off' && S.width > .03 },
    { t: '카메라 거리를 12 이상으로 두고 같은 두께 켜기', c: S => S.dist >= 12 && S.keep === 'on' },
  ],
  now: S => ({ Width: fmt(S.width, 3), KeepWidth: S.keep === 'on' ? '1' : '0', BaseDistance: fmt(NEAR, 1), depth: `물체 가운데에서 ${fmt(S.dist, 1)}` }),
  calc: S => {
    const grow = S.width * (S.keep === 'on' ? S.dist / NEAR : 1);
    return `<div>물체 가운데에서 부풀린 거리</div><div>${S.keep === 'on' ? `${fmt(S.width, 3)} × ${fmt(S.dist, 1)} ÷ ${NEAR} = ` : ''}<b>${fmt(grow, 3)}</b></div>
      <div>화면에 보이는 두께 (거리로 나눈 값)</div><div>${fmt(grow, 3)} ÷ ${fmt(S.dist, 1)} = <b>${fmt(grow / S.dist, 4)}</b></div>`;
  },
});
