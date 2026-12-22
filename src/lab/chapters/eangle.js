// 글과 그림을 함께 담은 장 하나. 구조 설명은 index.js 에 있다.
import { $, D2R, fmt, PN, hyp, pal, alpha, rnd, pick, dot3, Orbit, seg, rng, segHTML, rngHTML, smooth } from '../engine.js';
import { add, scale, axisQuat, eulerQuat, eulerAxes, turn, floor, plane, ring } from '../math3.js';

const v3 = (p, n = 2) => `(${p.map(x => fmt(x, n)).join(', ')})`;
const axisOf = S => { const a = S.az * D2R, e = S.el * D2R; return [Math.cos(e) * Math.cos(a), Math.cos(e) * Math.sin(a), Math.sin(e)]; };
/** 세 축에서 오일러 각을 구한다. FRotationMatrix 의 Rotator 와 같은 식 */
const toEuler = ([f, r, u]) => { const p = Math.atan2(f[2], hyp(f[0], f[1])); return Math.abs(f[2]) > .99999 ? [0, p / D2R, Math.atan2(-r[0], r[1]) / D2R] : [Math.atan2(-r[2], u[2]) / D2R, p / D2R, Math.atan2(f[1], f[0]) / D2R]; };

export default {
  id: 'eangle',
  short: '오일러 각',
  title: '오일러 각',
  lead: `오일러 각은 3D 회전을 세 축의 각도로 나눠 적는 방법입니다. 언리얼에서는 좌우로 도는 yaw, 위아래로 드는 pitch, 옆으로 기울이는 roll을 FRotator에 담습니다. 읽고 고치기는 쉽지만 두 축이 겹치는 자세에서 회전 방향 하나를 잃기 때문에 §quat의 사원수와 나눠서 씁니다. 이 장부터는 언리얼처럼 X가 앞, Y가 오른쪽, Z가 위인 왼손 좌표계를 씁니다.`,
  tip: '끌면 보는 방향이 바뀌고, 휠로 확대합니다',
  viz: `<canvas id="cv-ea" class="orbit"></canvas>`,
  bar: segHTML('ea-mode', [['gim', 'yaw, pitch, roll'], ['aa', '축과 각도']]),
  controls: `<div id="ea-c1">${rngHTML('ea-yaw', 'yaw 좌우', -180, 180, 1, 'zc')}${rngHTML('ea-pitch', 'pitch 위아래', -90, 90, 1, 'yc')}${rngHTML('ea-roll', 'roll 기울기', -180, 180, 1, 'xc')}</div>
    <div id="ea-c2">${rngHTML('ea-az', '축의 좌우', -180, 180, 1)}${rngHTML('ea-el', '축의 높이', -90, 90, 1)}${rngHTML('ea-ang', '돌린 각도 θ', -180, 180, 1, 'r')}</div>`,
  story: [
    { h: '세 각도', t: `<b class="cz">yaw</b>는 위쪽 축을 중심으로 좌우로 돌고, <b class="cy">pitch</b>는 머리를 위아래로 들고, <b class="cx">roll</b>은 앞쪽 축을 중심으로 기울어집니다. 언리얼에서 양수는 각각 오른쪽, 위쪽, 오른쪽 기울기입니다.`, to: { mode: 'gim', yaw: 0, pitch: 0, roll: 0 }, then: { yaw: 40, pitch: 25, roll: 20 } },
    { h: '함께 도는 축', t: `고리 세 개는 각 각도가 도는 축을 나타냅니다. yaw를 바꾸면 pitch와 roll의 고리까지 함께 돌고, pitch를 바꾸면 roll의 고리만 함께 돕니다. 계산할 때는 roll, pitch, yaw의 순서로 적용합니다.`, to: { yaw: 0, pitch: 25, roll: 0 }, then: { yaw: 90 } },
    { h: '짐벌락', t: `pitch를 90°까지 올리면 roll의 축이 위를 향해 yaw의 축과 겹칩니다. 두 각도가 같은 축을 돌게 되어 세 방향 중 하나로는 더 돌릴 수 없는데, 이 상태가 짐벌락입니다.`, to: { yaw: 0, pitch: 25, roll: 0 }, then: { pitch: 90 } },
    { h: '겹친 두 각도', t: `이 자세에서는 yaw를 40° 돌린 모습과 roll을 −40° 돌린 모습이 똑같습니다. 같은 자세를 적는 방법이 끝없이 많아져서, 각도를 읽어 다시 쓰는 코드에서 값이 갑자기 튈 수 있습니다.`, to: { pitch: 90, yaw: 0, roll: 0 }, then: { yaw: 40 } },
    { h: '축과 각도', t: `어떤 회전이든 축 하나를 정해 그 둘레로 한 번 돌리는 것으로 나타낼 수 있습니다. 세 번 나눠 돌리지 않으므로 축이 겹치는 문제가 없습니다.`, to: { mode: 'aa', az: 0, el: 90, ang: 0 }, then: { ang: 90 } },
    { h: '로드리게스 공식', t: `축 n을 중심으로 벡터를 돌리는 식입니다. 벡터에서 축과 나란한 부분은 그대로 두고, 축과 수직인 부분만 §trig의 원처럼 cos과 sin으로 돌립니다.`, to: { az: 45, el: 30, ang: 0 }, then: { ang: 130 } },
  ],
  why: [
    ['적용 순서가 중요한 이유', `3D 회전은 순서를 바꾸면 결과가 달라집니다. 같은 세 숫자라도 엔진마다 축과 순서가 달라서, 다른 도구에서 만든 각도를 가져올 때는 순서와 부호를 먼저 확인해야 합니다.`],
    ['카메라에서 pitch를 제한하는 이유', `1인칭과 3인칭 카메라는 위아래를 89° 정도로 막아 짐벌락에 가까운 자세를 피합니다. roll을 거의 쓰지 않고 yaw와 pitch만으로 충분하기 때문에 오일러 각이 잘 맞습니다.`],
    ['각도의 차이', `yaw 170°에서 −170°로 갈 때 두 값을 빼면 −340°지만 실제로는 20°만 돌면 됩니다. 빼고 나서 −180°에서 180° 사이로 맞춰야 짧은 쪽으로 돕니다.`],
    ['로드리게스 공식의 세 항', `v cos θ는 줄어든 원래 방향, (n × v) sin θ는 축과 v에 모두 수직인 방향, n(n · v)(1 − cos θ)는 축과 나란한 부분을 되살리는 항입니다.`],
  ],
  uses: [
    ['에디터의 회전 칸', 'FRotator(Pitch, Yaw, Roll)'],
    ['카메라 조작', 'AddControllerYawInput(MouseX)'],
    ['보는 방향 벡터', 'Rotator.Vector() == (CP*CY, CP*SY, SP)'],
    ['축 하나로 돌리기', 'Dir.RotateAngleAxis(AngleDeg, Axis)'],
  ],
  mistakes: [
    'FRotator의 생성자는 Pitch, Yaw, Roll의 순서입니다. X, Y, Z 순서로 넣으면 다른 자세가 됩니다.',
    '두 FRotator를 성분끼리 더해서 회전을 이어 붙이면 틀립니다. 사원수로 바꿔 곱해야 합니다.',
    '각도를 그대로 빼서 돌릴 양을 정하면 180°를 넘는 순간 반대쪽으로 크게 돕니다.',
  ],
  missions: [
    { t: 'pitch를 90°로 올려 두 고리를 겹치기', c: S => S.mode === 'gim' && Math.abs(S.pitch) > 89.5 },
    { t: 'yaw만 바꿔 앞이 오른쪽(Y)을 보게 하기', c: S => S.mode === 'gim' && Math.round(S.yaw) === 90 && Math.abs(S.pitch) < .5 && Math.abs(S.roll) < .5 },
    { t: 'pitch가 90°일 때 yaw를 바꾸고 roll로 되돌리기', c: S => S.mode === 'gim' && S.pitch > 89.5 && Math.abs(S.yaw) > 9 && Math.abs(S.yaw - S.roll) < .6 },
    { t: '축과 각도로 앞이 위(Z)를 보게 하기', c: S => S.mode === 'aa' && turn(axisQuat(axisOf(S), S.ang), [1, 0, 0])[2] > .999 },
  ],
  state: { mode: 'gim', yaw: 40, pitch: 25, roll: 20, az: 0, el: 90, ang: 90 },
  // 재생 막대가 움직일 값. v 는 재생을 시작할 때의 값이고 u 는 0에서 1까지의 진행률이다
  play: S => S.mode === 'gim' ? { ms: 3900, lin: true, at: (u, v) => ({ yaw: v.yaw * smooth(u * 3), pitch: v.pitch * smooth(u * 3 - 1), roll: v.roll * smooth(u * 3 - 2) }) } : { ms: 2400, at: (u, v) => ({ ang: (v.ang || 360) * u }) },
  init(ch) {
    const S = ch.S, o3 = ch.o3 = new Orbit($('#cv-ea'), O => draw(O), 7.4, true); ch.cv = o3; o3.yaw = 70; o3.pitch = 24;
    function draw(O) {
      floor(O, 3, .8, -2.3);
      if (S.mode === 'gim') {
        const q = eulerQuat(S.roll, S.pitch, S.yaw), y = S.yaw * D2R, pa = [-Math.sin(y), Math.cos(y), 0], fw = eulerAxes(0, S.pitch, S.yaw)[0], lock = Math.abs(S.pitch) > 84;
        [[[0, 0, 1], 2.2, lock ? 'bad' : 'zc', 'yaw 축'], [pa, 1.95, 'yc', 'pitch 축'], [fw, 1.7, lock ? 'bad' : 'xc', 'roll 축']].forEach(([n, r, k, t]) => { ring(O, n, r, pal[k], 3.5); O.line(scale(n, r), scale(n, r + .4), pal[k], 3); O.text(scale(n, r + .4), t, pal[k]); });
        plane(O, p => turn(q, p), pal.ink, 1.05, .28);
      } else {
        const n = axisOf(S), q = axisQuat(n, S.ang), nose = [1.6, 0, 0], path = [], N = Math.max(2, Math.ceil(Math.abs(S.ang) / 4));
        for (let i = 0; i <= N; i++) path.push(turn(axisQuat(n, S.ang * i / N), nose));
        O.axes(2.6); O.line(scale(n, -2.2), scale(n, 2.2), pal.r, 4); O.text(scale(n, 2.2), '축 n', pal.r);
        plane(O, p => p, pal.muted, 1.05, .08); plane(O, p => turn(q, p), pal.ink, 1.05, .3);
        O.line([0, 0, 0], nose, alpha(pal.a, .6), 2, [5, 4]); O.path(path, pal.b, 4); O.dot(nose, pal.a, 6); O.dot(path.at(-1), pal.b, 7);
        const h = scale(n, dot3(n, nose)); if (hyp(...add(nose, h, -1)) > .05) O.path([nose, h, path.at(-1)], alpha(pal.r, .7), 1.5, [4, 4]);
      }
    }
    const deg = x => x + '°', R = (k, id = k) => rng('ea-' + id, () => Math.round(S[k]), x => { S[k] = x; ch.up(); }, deg);
    ch.ui = [seg('ea-mode', () => S.mode, x => { S.mode = x; ch.up(); }), R('yaw'), R('pitch'), R('roll'), R('az'), R('el'), R('ang')];
    ch.render = () => { o3.w ? o3.render() : o3.resize(); };
    ch.calc = () => {
      $('#ea-c1').hidden = S.mode !== 'gim'; $('#ea-c2').hidden = S.mode !== 'aa';
      if (S.mode === 'gim') {
        const A = eulerAxes(S.roll, S.pitch, S.yaw), lock = Math.abs(S.pitch) > 89.5;
        return `<p class="fml">R = R<sub>yaw</sub> R<sub>pitch</sub> R<sub>roll</sub></p><div>FRotator(${fmt(S.pitch, 0)}, ${fmt(S.yaw, 0)}, ${fmt(S.roll, 0)})</div><div>앞 방향 (cos p cos y, cos p sin y, sin p)</div><div class="big">${v3(A[0], 3)}</div>
          <div>오른쪽 ${v3(A[1])}</div><div>위 ${v3(A[2])}</div><div>yaw 축과 roll 축 사이의 각도 <b class="${lock ? 'bad' : 'ok'}">${fmt(90 - Math.abs(S.pitch), 0)}°</b></div>
          ${lock ? `<div>yaw ${fmt(S.yaw, 0)}°, roll ${fmt(S.roll, 0)}°는 yaw 0°, roll ${fmt(S.pitch > 0 ? S.roll - S.yaw : S.roll + S.yaw, 0)}°와 같은 자세</div>` : ''}`;
      }
      const n = axisOf(S), q = axisQuat(n, S.ang), t = S.ang * D2R, e = toEuler([[1, 0, 0], [0, 1, 0], [0, 0, 1]].map(v => turn(q, v)));
      return `<p class="fml">v cos θ + (n × v) sin θ + n(n · v)(1 − cos θ)</p><div>축 n = ${v3(n, 3)}</div><div>cos θ = ${fmt(Math.cos(t), 3)}, sin θ = ${fmt(Math.sin(t), 3)}</div><div>앞 방향 (1, 0, 0)을 돌리면</div><div class="big cb">${v3(turn(q, [1, 0, 0]), 3)}</div><div>같은 자세의 yaw ${fmt(e[2], 1)}°, pitch ${fmt(e[1], 1)}°, roll ${fmt(e[0], 1)}°</div>`;
    };
  },
  quiz: [
    () => ({ q: '짐벌락이 생기는 자세는?', o: ['pitch가 90°일 때', 'yaw가 90°일 때', 'roll이 90°일 때', '세 각도가 모두 0°일 때'], a: 0, why: 'pitch가 90°이면 roll의 축이 yaw의 축과 겹쳐 두 각도가 같은 방향으로 돕니다.' }),
    () => ({ q: 'FRotator 생성자의 인자 순서는?', o: ['Pitch, Yaw, Roll', 'Roll, Pitch, Yaw', 'Yaw, Pitch, Roll', 'X, Y, Z'], a: 0, why: '에디터의 표시 순서(X, Y, Z가 roll, pitch, yaw)와 생성자의 순서가 달라서 헷갈리기 쉽습니다.' }),
    () => ({ q: '언리얼에서 yaw가 90°인 액터의 앞 방향은?', o: ['(0, 1, 0)', '(1, 0, 0)', '(0, 0, 1)', '(0, −1, 0)'], a: 0, why: '앞 방향은 (cos p cos y, cos p sin y, sin p)이고, yaw가 양수면 오른쪽인 +Y로 돕니다.' }),
    () => ({ q: '벡터를 축 n으로 돌릴 때 변하지 않는 부분은?', o: ['축과 나란한 부분', '축과 수직인 부분', 'x 성분', '변하지 않는 부분은 없다'], a: 0, why: '축과 수직인 부분만 원을 그리며 돌고, 축과 나란한 부분은 그대로 남습니다.' }),
    () => { const p = pick([0, 30, 45, 60, -30, -45]); return { q: `pitch가 ${p}°일 때 앞 방향의 z 성분은? 소수 둘째 자리까지 적습니다.`, n: Math.sin(p * D2R), tol: .01, why: `z 성분은 sin(pitch)이므로 sin ${PN(p, 0)}° = ${fmt(Math.sin(p * D2R), 3)}` }; },
    () => { const a = rnd(100, 175), b = -rnd(100, 175), d = b - a + 360; return { q: `yaw를 ${a}°에서 ${b}°로 바꿀 때 짧은 쪽으로 도는 각도는? 오른쪽이 양수입니다.`, n: d > 180 ? d - 360 : d, tol: .01, why: `${b} − ${a} = ${b - a}이고, 360을 더하면 ${d}°입니다.${d > 180 ? ` 180을 넘으므로 반대쪽인 ${d - 360}°가 더 짧습니다.` : ''}` }; },
  ],
};
