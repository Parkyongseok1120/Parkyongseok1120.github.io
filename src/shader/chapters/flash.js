// 기초 예제. 맞은 뒤에 지난 시간으로 색을 섞는 비율을 정한다. 칸의 설명은 ../example.js 에 있다.
import { fmt } from '../../lab/engine.js';
import { example, chip } from '../example.js';
import { ball, box, knot } from '../mesh.js';
import vs from '../code/common.vert?raw';
import fs from '../code/flash.frag?raw';

const BASE = [.3, .5, .78], FLASH = [1, .95, .85];
const amount = (S, t = S.time) => Math.min(1, Math.max(0, 1 - t / S.length)) * S.strength;

export default example({
  id: 'flash',
  short: '번쩍임',
  title: '맞았을 때 번쩍임',
  lead: `맞은 순간에 밝은 색을 덮고, 시간이 지나는 만큼 원래 색으로 되돌립니다.`,
  terms: ['HitTime', 'Duration', 'Strength', 'FlashColor', 'saturate', 'lerp'],
  pics: [['off', '맞지 않음'], ['on', '맞았을 때']],
  shapes: [['knot', '매듭', knot()], ['ball', '공', ball()], ['box', '상자', box()]],
  params: [['time', '지난 시간', 0, 1, .01, '초'], ['length', '이어지는 시간', .05, 1, .01, '초'], ['strength', '세기', 0, 1, .01]],
  passes: [{ vs, fs }],
  uniforms: (S, k) => ({ BaseColor: BASE, FlashColor: FLASH, HitTime: S.time, Duration: S.length, Strength: k === 'on' ? S.strength : 0 }),
  view: { dist: 5.4, yaw: -52, pitch: 18 },
  play: () => ({ ms: 1000, lin: true, at: u => ({ time: u }) }),
  state: { time: 0, length: .3, strength: 1, around: 40, up: 45 },
  story: [
    { h: '두 색 섞기', t: `{{lerp}}는 두 색을 비율에 맞춰 섞습니다. 비율이 0이면 원래 색, 1이면 번쩍임 색입니다.`, to: { shape: 'knot', time: 0, length: .3, strength: 0, pic: 'on' }, then: { strength: 1 } },
    { h: '시간으로 비율 만들기', t: `{{HitTime}}을 이어지는 시간으로 나누고 1에서 뺍니다. 맞은 순간에는 1이고, 시간이 지나면서 0까지 줄어듭니다.`, to: { shape: 'knot', time: 0, length: .6, strength: 1, pic: 'on' }, then: { time: .5 } },
    { h: '0에서 멈추기', t: `시간이 더 지나면 비율이 음수가 됩니다. {{saturate}}로 0에서 자르지 않으면 원래 색보다 어두운 이상한 색이 나옵니다.`, to: { time: .3, length: .3, strength: 1, pic: 'on' }, then: { time: 1 } },
    { h: '느낌 고치기', t: `{{Duration}}을 줄이면 짧고 날카롭게, 늘리면 서서히 돌아옵니다. [재생]을 누르면 1초 동안의 변화를 실제 빠르기로 볼 수 있습니다.`, to: { time: .1, length: .15, strength: .8, pic: 'on' }, then: { length: .8 } },
  ],
  why: [
    ['시간을 셰이더에 넘기는 이유', `셰이더는 앞 프레임의 결과를 기억하지 못합니다. 얼마나 지났는지는 게임 코드가 재서 프레임마다 넘겨야 합니다.`],
    ['점점 빨리 사라지게 하려면', `지금은 비율이 일정한 빠르기로 줄어듭니다. 비율을 한 번 더 곱하면 처음에 빨리 줄고 끝에서 천천히 사라집니다.`],
    ['색을 더하는 방법', `섞는 대신 더하면 원래 무늬가 남은 채로 밝아집니다. 이미 밝은 물체에서는 차이가 작아서 잘 보이지 않습니다.`],
  ],
  uses: [
    ['피격 표시', '적이 맞았다는 것을 바로 알립니다.'],
    ['상호작용 표시', '주울 수 있는 물건을 잠깐 밝게 합니다.'],
    ['무적 시간', '같은 값을 반복해 깜빡이게 합니다.'],
  ],
  mistakes: [
    '비율을 자르지 않습니다. 시간이 지날수록 색이 계속 어두워집니다.',
    '여러 캐릭터가 머티리얼 인스턴스 하나를 함께 씁니다. 한 명만 맞아도 모두 번쩍입니다.',
    '너무 자주, 너무 밝게 번쩍입니다. 눈이 피로하고, 빛에 민감한 사람에게는 위험할 수 있습니다. 세기를 줄이는 설정을 둡니다.',
  ],
  missions: [
    { t: '이어지는 시간의 절반이 지난 때로 맞추기', c: S => Math.abs(S.time / S.length - .5) < .06 },
    { t: '이어지는 시간을 0.1초로 줄이고 재생하기', c: S => S.length <= .105 && S.time > .3, play: true },
    { t: '세기를 0.3 아래로 내려 은은하게 만들기', c: S => S.strength > 0 && S.strength <= .3 && S.time < S.length },
  ],
  now: S => ({ HitTime: `${fmt(S.time, 2)}초`, Duration: `${fmt(S.length, 2)}초`, Strength: fmt(S.strength, 2), flash: fmt(amount(S), 2) }),
  calc: S => { const m = k => BASE.map((x, i) => x + (FLASH[i] - x) * k);
    return `<div>1 − ${fmt(S.time, 2)} ÷ ${fmt(S.length, 2)} = ${fmt(1 - S.time / S.length, 2)}</div><div>0~1로 자르고 세기 ${fmt(S.strength, 2)}를 곱하면 <b>${fmt(amount(S), 2)}</b></div>${chip(m(amount(S)), '지금 색(빛을 가장 많이 받는 곳)')}${chip(m(amount(S, 0)), '맞은 순간의 색')}`; },
});
