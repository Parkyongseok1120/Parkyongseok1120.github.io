// 글과 그림을 함께 담은 장 하나. 구조 설명은 index.js 에 있다.
import { $, D2R, fmt, PN, hyp, pal, alpha, rnd, pick, dot3, cross3, Orbit, seg, rng, segHTML, rngHTML, TAU } from '../engine.js';
import { add, scale, norm, eulerAxes, floor, box } from '../math3.js';

const v3 = (p, n = 2) => `(${p.map(x => fmt(x, n)).join(', ')})`;
const BOX = [2.2, 1.6, .5], HERO = [0, 0, .9], PIVOT = [0, 0, 1.4], UP = [0, 0, 1];
const THINGS = [[HERO, [.3, .3, .9], 'a'], [BOX, [.5, .5, .5], 'b'], [[1.6, -2.1, .35], [.35, .35, .35], 'yc']];
/** 카메라의 위치와 세 축(앞, 오른쪽, 위). 축을 정할 수 없으면 bad 가 참이다. */
const camera = S => {
  if (S.mode === 'look') {
    const C = [S.cx, S.cy, S.cz], F = norm(add(HERO, C, -1)), side = cross3(UP, F), bad = hyp(...side) < .02, R = bad ? [0, 1, 0] : norm(side);
    return { C, F, R, U: cross3(F, R), bad };
  }
  if (S.mode === 'arm') { const [F, R, U] = eulerAxes(0, S.ap, S.ay); return { C: add(PIVOT, F, -S.len), F, R, U }; }
  const [F, R, U] = eulerAxes(0, S.pitch, S.yaw); return { C: [S.cx, S.cy, S.cz], F, R, U };
};
const toView = (c, p) => { const d = add(p, c.C, -1); return [dot3(d, c.F), dot3(d, c.R), dot3(d, c.U)]; };

export default {
  id: 'view',
  short: '카메라와 뷰 행렬',
  title: '카메라와 뷰 행렬',
  lead: `화면을 그리려면 월드의 모든 점을 카메라에서 본 좌표로 바꿔야 합니다. 카메라의 위치를 원점으로, 카메라의 앞과 오른쪽과 위를 세 축으로 삼은 공간이 뷰 공간이고, 월드 좌표를 뷰 공간으로 옮기는 행렬이 뷰 행렬입니다.`,
  tip: '왼쪽 위 작은 화면이 카메라에 보이는 모습입니다',
  viz: `<canvas id="cv-vw" class="orbit"></canvas>`,
  bar: segHTML('vw-mode', [['free', '뷰 공간'], ['look', '목표 바라보기'], ['arm', '3인칭']]),
  controls: `<div id="vw-c1">${rngHTML('vw-cx', '위치 X', -6, 4, .1, 'xc')}${rngHTML('vw-cy', '위치 Y', -5, 5, .1, 'yc')}${rngHTML('vw-cz', '위치 Z', .2, 6, .1, 'zc')}</div>
    <div id="vw-c2">${rngHTML('vw-yaw', 'yaw', -180, 180, 1)}${rngHTML('vw-pitch', 'pitch', -89, 89, 1)}</div>
    <div id="vw-c3">${rngHTML('vw-ay', 'yaw', -180, 180, 1)}${rngHTML('vw-ap', 'pitch', -85, 30, 1)}${rngHTML('vw-len', '떨어진 거리', 1, 6, .1)}</div>`,
  story: [
    { h: '카메라의 세 축', t: `카메라도 위치와 회전을 가진 물체입니다. 앞을 향한 <b class="cx">F</b>, 오른쪽을 향한 <b class="cy">R</b>, 위를 향한 <b class="cz">U</b>는 서로 수직이고 길이가 1이라서 §basis에서 본 정규직교 기저입니다.`, to: { mode: 'free', cx: -4.5, cy: -1, cz: 1.6, yaw: 0, pitch: 0 }, then: { yaw: 25, pitch: -5 } },
    { h: '뷰 공간의 좌표', t: `카메라에서 <b class="cb">상자</b>까지의 벡터를 F, R, U와 각각 내적하면 앞으로 얼마, 오른쪽으로 얼마, 위로 얼마 떨어졌는지 나옵니다. 이 세 숫자가 뷰 공간의 좌표입니다.`, to: { yaw: 10, pitch: 0 } },
    { h: '뷰 행렬', t: `카메라를 오른쪽으로 돌리면 화면 속 물체는 왼쪽으로 갑니다. 카메라를 월드에 놓는 트랜스폼을 거꾸로 적용하는 것이라서 뷰 행렬은 카메라 트랜스폼의 역행렬입니다.`, to: { yaw: 0, pitch: 0 }, then: { yaw: 40 } },
    { h: '목표 바라보기', t: `카메라에서 목표까지의 벡터를 정규화하면 F가 됩니다. 월드의 위쪽과 F를 외적해 R을 구하고, F와 R을 외적하면 U가 나옵니다. 카메라를 옮겨도 캐릭터가 항상 화면 가운데에 있습니다.`, to: { mode: 'look', cx: -4, cy: -2, cz: 1.5 }, then: { cx: -2.5, cy: 3.5, cz: 3 } },
    { h: '바로 위에서 볼 때', t: `목표의 바로 위로 올라가면 F가 월드의 위쪽과 나란해져 외적이 0이 됩니다. 오른쪽 방향을 정할 수 없어서, 코드에서는 이런 경우를 따로 검사해 다른 축을 위쪽으로 씁니다.`, to: { cx: -2.5, cy: 0, cz: 4 }, then: { cx: 0, cy: 0, cz: 5 } },
    { h: '3인칭 카메라', t: `캐릭터의 머리 근처를 기준점으로 정하고 카메라의 앞 방향 반대쪽으로 일정한 거리만큼 물러나면 됩니다. yaw와 pitch를 바꾸면 기준점 둘레를 도는데, 언리얼의 스프링 암이 이 계산을 합니다.`, to: { mode: 'arm', ay: 20, ap: -15, len: 4 }, then: { ay: -60, ap: -35 } },
  ],
  why: [
    ['역행렬을 간단히 구하는 이유', `카메라 트랜스폼에는 스케일이 없고 회전과 이동만 있습니다. §inverse에서 본 것처럼 회전은 행과 열을 바꾸면 되돌려지고, 이동은 −C를 세 축과 내적한 값이 됩니다.`],
    ['위치를 먼저 빼는 이유', `월드 좌표에 회전만 되돌리면 월드의 원점을 중심으로 돌아갑니다. 카메라의 위치를 빼서 카메라를 원점으로 옮긴 다음에 회전을 되돌려야 합니다.`],
    ['축의 순서', `이 장은 X를 앞으로 두고 계산하지만 언리얼도 렌더링할 때는 X를 오른쪽, Y를 위, Z를 앞으로 바꿉니다. 셰이더에서 뷰 공간의 깊이를 읽을 때 Z를 쓰는 까닭입니다.`],
    ['트랜스폼을 이어 붙이는 순서', `메시의 꼭짓점은 로컬 좌표에서 월드로, 월드에서 뷰로, 뷰에서 화면으로 옮겨집니다. 세 행렬을 미리 곱해 두면 꼭짓점마다 한 번만 곱하면 됩니다.`],
  ],
  uses: [
    ['목표를 바라보는 회전', 'UKismetMathLibrary::FindLookAtRotation(Start, Target)'],
    ['뷰 행렬', 'FLookFromMatrix(Eye, Dir, Up)'],
    ['3인칭 카메라', 'USpringArmComponent::TargetArmLength'],
    ['화면에 표시 붙이기', 'PlayerController->ProjectWorldLocationToScreen(World, Screen)'],
  ],
  mistakes: [
    '외적의 순서를 바꾸면 오른쪽과 왼쪽이 뒤집혀 화면이 좌우로 뒤바뀝니다.',
    '목표와 카메라의 위치가 같으면 벡터의 크기가 0이라 정규화할 수 없습니다.',
    '카메라의 위치를 빼지 않고 회전만 되돌리면 카메라가 월드 원점에서 멀수록 화면이 크게 틀어집니다.',
  ],
  missions: [
    { t: '뷰 공간에서 상자를 화면 가운데에 놓기', c: S => { const p = S.mode === 'free' && toView(camera(S), BOX); return !!p && p[0] > .5 && hyp(p[1], p[2]) / p[0] < .035; } },
    { t: '상자를 카메라의 뒤쪽으로 보내기', c: S => S.mode === 'free' && toView(camera(S), BOX)[0] < -.3 },
    { t: '목표의 바로 위로 올라가 오른쪽 방향을 잃어 보기', c: S => S.mode === 'look' && !!camera(S).bad },
    { t: '3인칭 카메라를 45° 위에서 내려다보게 놓기', c: S => S.mode === 'arm' && Math.abs(S.ap + 45) < 1.5 },
  ],
  state: { mode: 'free', cx: -4.5, cy: -1, cz: 1.6, yaw: 25, pitch: -5, ay: 20, ap: -15, len: 4 },
  // 재생 막대가 움직일 값. v 는 재생을 시작할 때의 값이고 u 는 0에서 1까지의 진행률이다
  play: S => {
    if (S.mode === 'free') return { ms: 4000, at: (u, v) => ({ yaw: v.yaw + 40 * Math.sin(TAU * u) }) };
    if (S.mode === 'arm') return { ms: 5000, at: (u, v) => ({ ay: ((v.ay + 360 * u + 180) % 360 + 360) % 360 - 180 }) };
    return { ms: 5000, at: (u, v) => { const x = v.cx - HERO[0], y = v.cy - HERO[1], c = Math.cos(TAU * u), s = Math.sin(TAU * u); return { cx: HERO[0] + x * c - y * s, cy: HERO[1] + x * s + y * c }; } };
  },
  init(ch) {
    const S = ch.S, o3 = ch.o3 = new Orbit($('#cv-vw'), O => draw(O), 13, true); ch.cv = o3; o3.yaw = 118; o3.pitch = 28;
    function mini(O, cam) { // 카메라에 보이는 화면. 같은 물체를 뷰 공간으로 옮겨 거리로 나눠 그린다
      const c = O.c, W = Math.min(250, O.w * .42), H = W * 9 / 16, X0 = 14, Y0 = 14, f = W / 2, N = .1, col = k => pal[k];
      c.save(); c.beginPath(); c.rect(X0, Y0, W, H); c.clip(); c.fillStyle = pal.halo; c.fillRect(X0, Y0, W, H);
      const line = (a, b, k, w) => {
        let p = toView(cam, a), q = toView(cam, b); if (p[0] < N && q[0] < N) return;
        if (p[0] < N || q[0] < N) { const t = (N - p[0]) / (q[0] - p[0]), m = p.map((x, i) => x + (q[i] - x) * t); if (p[0] < N) p = m; else q = m; }
        c.strokeStyle = k; c.lineWidth = w; c.beginPath(); c.moveTo(X0 + W / 2 + p[1] / p[0] * f, Y0 + H / 2 - p[2] / p[0] * f); c.lineTo(X0 + W / 2 + q[1] / q[0] * f, Y0 + H / 2 - q[2] / q[0] * f); c.stroke();
      };
      const R = { line: (a, b, k, w) => line(a, b, k, Math.min(w, 2)), lines: (L, k) => L.forEach(([a, b]) => line(a, b, k, 2)), poly() { } };
      if (!cam.bad) { floor(R, 5, 1); for (const [p, h, k] of THINGS) box(R, p, h, col(k)); }
      c.strokeStyle = alpha(pal.ink, .35); c.lineWidth = 1; c.beginPath(); c.moveTo(X0 + W / 2, Y0); c.lineTo(X0 + W / 2, Y0 + H); c.moveTo(X0, Y0 + H / 2); c.lineTo(X0 + W, Y0 + H / 2); c.stroke();
      if (cam.bad) { c.fillStyle = pal.bad; c.font = `700 13px ${pal.font}`; c.textAlign = 'center'; c.fillText('오른쪽을 정할 수 없음', X0 + W / 2, Y0 + H / 2 - 8); c.textAlign = 'left'; }
      c.restore(); c.strokeStyle = pal.ink; c.lineWidth = 2; c.strokeRect(X0, Y0, W, H);
    }
    function draw(O) {
      const cam = camera(S), { C, F, R, U } = cam, at = (x, y, z) => add(add(add(C, F, x), R, y), U, z);
      floor(O, 5, 1); O.axes(1.2);
      for (const [p, h, k] of THINGS) box(O, p, h, pal[k], 2, .14);
      const d = 1.1, w = d * .8, hh = w * 9 / 16, q = [at(d, -w, hh), at(d, w, hh), at(d, w, -hh), at(d, -w, -hh)];
      O.poly(q, alpha(pal.ink, .1)); O.lines([...q.map(p => [C, p]), ...q.map((p, i) => [p, q[(i + 1) % 4]])], alpha(pal.ink, .75), 1.5);
      if (S.mode === 'free') {
        const p = toView(cam, BOX), a = at(p[0], 0, 0), b = at(p[0], p[1], 0);
        O.line(C, BOX, alpha(pal.b, .7), 2, [5, 5]); O.line(C, a, alpha(pal.xc, .8), 3); O.line(a, b, alpha(pal.yc, .8), 3); O.line(b, BOX, alpha(pal.zc, .8), 3); O.dot(BOX, pal.b, 6);
      } else if (S.mode === 'look') { O.line(C, HERO, alpha(pal.xc, .7), 2, [5, 5]); O.line(C, add(C, UP, 1.6), alpha(pal.muted, .9), 2, [3, 4]); O.dot(HERO, pal.a, 6); }
      else { O.line(PIVOT, C, pal.b, 3); O.dot(PIVOT, pal.b, 7); O.text(PIVOT, '기준점', pal.b); }
      O.arrow(C, at(1.5, 0, 0), pal.xc, 4, 'F'); if (!cam.bad) { O.arrow(C, at(0, 1.1, 0), pal.yc, 4, 'R'); O.arrow(C, at(0, 0, 1.1), pal.zc, 4, 'U'); }
      O.dot(C, pal.ink, 6); mini(O, cam);
    }
    const N = k => rng('vw-' + k, () => +S[k].toFixed(1), x => { S[k] = x; ch.up(); }), G = k => rng('vw-' + k, () => Math.round(S[k]), x => { S[k] = x; ch.up(); }, x => x + '°');
    ch.ui = [seg('vw-mode', () => S.mode, x => { S.mode = x; ch.up(); }), N('cx'), N('cy'), N('cz'), G('yaw'), G('pitch'), G('ay'), G('ap'), rng('vw-len', () => +S.len.toFixed(1), x => { S.len = x; ch.up(); }, x => x + 'm')];
    ch.render = () => { o3.w ? o3.render() : o3.resize(); };
    ch.calc = () => {
      $('#vw-c1').hidden = S.mode === 'arm'; $('#vw-c2').hidden = S.mode !== 'free'; $('#vw-c3').hidden = S.mode !== 'arm';
      const cam = camera(S), { C, F, R, U } = cam, axes = `<div><b class="cx">F</b> = ${v3(F)}</div><div><b class="cy">R</b> = ${v3(R)}</div><div><b class="cz">U</b> = ${v3(U)}</div>`;
      if (S.mode === 'free') {
        const d = add(BOX, C, -1), p = toView(cam, BOX);
        return `<p class="fml">P − C를 F, R, U와 각각 내적</p><div>카메라에서 상자까지 ${v3(d)}</div>${axes}<div class="big cb">${v3(p)}</div><div>앞으로 ${fmt(p[0], 2)}m, 오른쪽으로 ${fmt(p[1], 2)}m, 위로 ${fmt(p[2], 2)}m</div>${p[0] <= 0 ? '<div><b class="bad">카메라 뒤에 있어 화면에 나오지 않음</b></div>' : ''}<div>뷰 행렬의 이동량, −C를 F, R, U와 내적</div><div>${v3([-dot3(C, F), -dot3(C, R), -dot3(C, U)])}</div>`;
      }
      if (S.mode === 'look') return `<p class="fml">F = 목표 − 카메라를 정규화</p><p class="fml">R = 위쪽 × F, U = F × R</p>${cam.bad ? `<div>F = ${v3(F)}</div><div>위쪽 × F의 크기 0</div><div class="big bad">R을 정할 수 없음</div>` : `${axes}<div>위쪽 × F의 크기 <b>${fmt(hyp(...cross3(UP, F)), 3)}</b></div>`}<div>카메라에서 목표까지 ${fmt(hyp(...add(HERO, C, -1)), 2)}m</div>`;
      return `<p class="fml">카메라 = 기준점 − F × 거리</p>${axes}<div>${v3(PIVOT, 1)} − ${fmt(S.len, 1)} × ${v3(F)}</div><div class="big cb">${v3(C)}</div><div>pitch가 음수면 카메라가 위에서 내려다봄</div>`;
    };
  },
  quiz: [
    () => ({ q: '뷰 행렬은 무엇의 역행렬일까요?', o: ['카메라의 트랜스폼', '투영 행렬', '물체의 트랜스폼', '화면 크기를 담은 행렬'], a: 0, why: '카메라를 월드에 놓는 변환을 거꾸로 적용하면 카메라가 원점에 놓인 좌표가 됩니다.' }),
    () => ({ q: '카메라를 오른쪽으로 옮기면 화면 속 물체는?', o: ['왼쪽으로 간다', '오른쪽으로 간다', '커진다', '그대로 있다'], a: 0, why: '카메라의 움직임을 모든 물체에 반대로 적용하기 때문입니다.' }),
    () => ({ q: '목표를 바라보는 카메라의 오른쪽 방향을 언리얼 축에서 구하는 식은?', o: ['위쪽 × 앞', '앞 × 위쪽', '앞 + 위쪽', '앞 · 위쪽'], a: 0, why: '왼손 좌표계에서 Z × X = Y이므로 위쪽과 앞을 이 순서로 외적하면 오른쪽이 나옵니다.' }),
    () => ({ q: '목표의 바로 위에서 내려다볼 때 생기는 문제는?', o: ['위쪽과 앞이 나란해 외적이 0이 된다', '거리가 음수가 된다', '시야각이 0이 된다', '행렬식이 음수가 된다'], a: 0, why: '외적의 크기가 0이면 정규화할 수 없으므로 다른 축을 위쪽으로 써야 합니다.' }),
    () => { const x = rnd(-6, 6), y = rnd(-6, 6), cx = rnd(-4, 4); return { q: `카메라가 (${cx}, 0, 0)에서 +X를 보고 있고 물체가 (${x + 10}, ${y}, 0)에 있을 때, 물체는 앞으로 몇 m 떨어져 있을까요?`, n: x + 10 - cx, tol: .001, why: `P − C의 x 성분이므로 ${x + 10} − ${PN(cx, 0)} = ${x + 10 - cx}` }; },
    () => { const L = pick([200, 300, 400]), p = pick([30, 45, 60]); return { q: `기준점에서 ${L}cm 떨어진 3인칭 카메라의 pitch가 −${p}°일 때, 카메라는 기준점보다 몇 cm 높을까요? 1cm 차이까지 맞습니다.`, n: L * Math.sin(p * D2R), tol: 1, why: `F의 z 성분이 sin(−${p}°)이고 반대쪽으로 물러나므로 ${L} × sin ${p}° = ${fmt(L * Math.sin(p * D2R), 1)}` }; },
  ],
};
