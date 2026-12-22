// 글과 그림을 함께 담은 장 하나. 구조 설명은 index.js 에 있다.
import { $, D2R, TAU, fmt, hyp, clamp, pal, alpha, pick, Orbit, seg, rng, segHTML, rngHTML, smooth } from '../engine.js';
import { scale, axisQuat, eulerQuat, turn, mul, dotQ, slerp, floor, plane } from '../math3.js';

const v3 = (p, n = 2) => `(${p.map(x => fmt(x, n)).join(', ')})`;
const axisOf = S => { const a = S.az * D2R, e = S.el * D2R; return [Math.cos(e) * Math.cos(a), Math.cos(e) * Math.sin(a), Math.sin(e)]; };
const EA = [0, 10, -90], EB = [-80, 60, 110]; // 보간의 양 끝. roll, pitch, yaw
const QA = eulerQuat(...EA), QB = eulerQuat(...EB);
const eul = t => eulerQuat(...EA.map((x, i) => x + (EB[i] - x) * t));
/** 오일러 각을 보간할 때 실제로 도는 각도의 합 */
const eulerTurn = () => { let s = 0; for (let i = 0; i < 60; i++) s += angle(eul(i / 60), eul((i + 1) / 60)); return s; };
const angle = (p, q) => 2 * Math.acos(clamp(Math.abs(dotQ(p, q)), 0, 1)) / D2R;

export default {
  id: 'quat',
  short: '사원수',
  title: '사원수',
  lead: `사원수는 3D 회전을 숫자 네 개 (x, y, z, w)로 적는 방법이고 언리얼의 FQuat이 바로 사원수입니다. §cplx에서 크기가 1인 복소수를 곱하면 평면에서 돌았듯, 크기가 1인 사원수를 곱하면 3D에서 돕니다. 짐벌락이 없고 이어 붙이거나 부드럽게 보간하기 쉬워서 엔진 안의 회전은 대부분 사원수로 저장합니다.`,
  tip: S => S.mode === 'slerp' ? '초록색이 사원수, 주황색이 오일러 각을 보간한 길입니다' : S.mode === 'mul' ? '흰색이 A × B, 주황색이 B × A입니다' : '왼쪽 위 원은 반각 θ/2를 나타냅니다',
  viz: `<canvas id="cv-qt" class="orbit"></canvas>`,
  bar: segHTML('qt-mode', [['half', '축과 반각'], ['mul', '곱하는 순서'], ['slerp', '보간']]),
  controls: `<div id="qt-c1">${rngHTML('qt-az', '축의 좌우', -180, 180, 1)}${rngHTML('qt-el', '축의 높이', -90, 90, 1)}${rngHTML('qt-ang', '돌린 각도 θ', 0, 360, 1, 'b')}</div>
    <div id="qt-c2">${rngHTML('qt-ya', 'A, Z축 회전', -180, 180, 1, 'zc')}${rngHTML('qt-pb', 'B, X축 회전', -180, 180, 1, 'xc')}</div>
    <div id="qt-c3">${rngHTML('qt-t', '진행률 t', 0, 1, .01, 'r')}<label class="check"><input type="checkbox" id="qt-neg">도착 사원수의 부호 뒤집기</label><label class="check"><input type="checkbox" id="qt-short">짧은 길로 맞추기</label></div>`,
  story: [
    { h: '숫자 네 개', t: `회전축 n과 각도 θ를 (n sin(θ/2), cos(θ/2))로 적은 것이 사원수입니다. 위쪽 Z축으로 90° 돌리는 회전은 (0, 0, 0.707, 0.707)이고, 앞의 세 숫자는 축의 방향, 마지막 w는 얼마나 돌렸는지를 나타냅니다.`, to: { mode: 'half', az: 0, el: 90, ang: 0 }, then: { ang: 90 } },
    { h: '절반의 각도', t: `물체가 한 바퀴를 도는 동안 반각은 반 바퀴만 돕니다. 360°를 돌면 물체는 처음 자세로 돌아오는데 사원수는 부호가 모두 반대인 (0, 0, 0, −1)이 됩니다. 그래서 q와 −q는 같은 회전입니다.`, to: { ang: 90 }, then: { ang: 360 } },
    { h: '벡터 돌리기', t: `벡터 v를 돌릴 때는 v의 앞에 q, 뒤에 q의 켤레 q*를 곱합니다. 양쪽에서 θ/2씩 돌리기 때문에 각도를 절반으로 넣어 둔 것입니다. 축 (1, 1, 1)로 120° 돌리면 <b class="cx">앞</b> 방향이 <b class="cy">오른쪽</b> 방향으로 갑니다.`, to: { az: 45, el: 35.264, ang: 0 }, then: { ang: 120 } },
    { h: '곱하는 순서', t: `A × B는 B를 먼저 돌리고 A를 나중에 돌린 회전입니다. 순서를 바꾼 <b class="cb">B × A</b>는 다른 자세가 됩니다. 사원수의 곱은 순서를 바꿀 수 없습니다.`, to: { mode: 'mul', ya: 0, pb: 0 }, then: { ya: 90, pb: 60 } },
    { h: '구면 보간', t: `두 자세 사이를 <b class="cr">사원수로 보간</b>하면 축 하나로 일정한 빠르기로 돕니다. <b class="cb">오일러 각</b>을 성분끼리 보간하면 세 각도가 따로 움직여서 길이 휘고 빠르기도 들쭉날쭉합니다.`, to: { mode: 'slerp', t: 0, neg: false, short: true }, then: { t: 1 } },
    { h: '먼 길로 도는 보간', t: `도착 사원수의 부호를 뒤집어도 자세는 같지만, 그대로 보간하면 반대쪽으로 멀리 돌아갑니다. 두 사원수의 내적이 음수면 한쪽의 부호를 뒤집어야 짧은 길로 가고, FQuat::Slerp는 이 처리를 해 줍니다.`, to: { neg: true, short: false, t: 0 }, then: { t: 1 } },
  ],
  why: [
    ['숫자가 네 개인 이유', `축의 방향에 숫자 세 개, 각도에 하나가 필요합니다. 크기가 1이라는 조건이 하나 있어서 실제로 자유로운 값은 세 개이고, 3D 회전에 필요한 개수와 같습니다.`],
    ['i, j, k의 규칙', `i² = j² = k² = ijk = −1이고 ij = k인데 ji = −k입니다. 곱하는 순서를 바꾸면 부호가 달라지는 규칙이 3D 회전의 순서가 중요하다는 성질과 그대로 맞습니다.`],
    ['켤레가 역회전인 이유', `q*는 축의 부호만 반대인 (−x, −y, −z, w)입니다. 축을 뒤집어 같은 각도로 돌리면 반대로 돈 것과 같으므로, 크기가 1이면 켤레가 곧 역원입니다.`],
    ['행렬과 비교하면', `회전 행렬은 숫자가 9개이고 사원수는 4개입니다. 두 회전을 이어 붙일 때는 사원수가 계산이 적고, 벡터 하나를 많이 돌릴 때는 행렬로 바꿔 두는 편이 빠릅니다.`],
  ],
  uses: [
    ['회전 이어 붙이기', 'Combined = Second * First'],
    ['벡터 돌리기', 'Quat.RotateVector(V)'],
    ['부드러운 회전', 'FQuat::Slerp(From, To, Alpha)'],
    ['애니메이션 블렌딩', '뼈마다 사원수를 보간하고 정규화'],
  ],
  mistakes: [
    'x, y, z, w를 각도로 생각하고 하나만 고치면 크기가 1이 아니게 되어 메시가 찌그러집니다.',
    '언리얼에서 A * B는 B가 먼저입니다. 행렬을 곱하는 순서와 반대라서 섞어 쓸 때 주의해야 합니다.',
    '매 프레임 회전을 곱해 나가면 반올림 오차가 쌓이므로 가끔 Normalize를 호출합니다.',
  ],
  missions: [
    { t: '회전 각도를 바꿔 w를 0으로 만들기', c: S => S.mode === 'half' && Math.round(S.ang) === 180 },
    { t: '축과 각도를 골라 앞(X)을 위(Z)로 보내기', c: S => S.mode === 'half' && turn(axisQuat(axisOf(S), S.ang), [1, 0, 0])[2] > .999 },
    { t: '두 각도 중 하나를 0°로 맞춰 A × B와 B × A를 같게 만들기', c: S => S.mode === 'mul' && angle(mul(axisQuat([0, 0, 1], S.ya), axisQuat([1, 0, 0], S.pb)), mul(axisQuat([1, 0, 0], S.pb), axisQuat([0, 0, 1], S.ya))) < .5 && (Math.abs(S.ya) > 5 || Math.abs(S.pb) > 5) },
    { t: '부호를 뒤집은 채 짧은 길로 맞추기를 켜서 길이 돌아오는지 보기', c: S => S.mode === 'slerp' && S.neg && S.short },
  ],
  state: { mode: 'half', az: 0, el: 90, ang: 90, ya: 90, pb: 60, t: .5, neg: false, short: true },
  // 재생 막대가 움직일 값. v 는 재생을 시작할 때의 값이고 u 는 0에서 1까지의 진행률이다
  play: S => S.mode === 'half' ? { ms: 2600, at: (u, v) => ({ ang: (v.ang || 360) * u }) } : S.mode === 'slerp' ? { ms: 3000, lin: true, at: u => ({ t: u }) }
    : { ms: 2800, lin: true, at: (u, v) => ({ ya: v.ya * smooth(u * 2), pb: v.pb * smooth(u * 2 - 1) }) },
  init(ch) {
    const S = ch.S, o3 = ch.o3 = new Orbit($('#cv-qt'), O => draw(O), 7, true); ch.cv = o3; o3.yaw = 70; o3.pitch = 24;
    const cur = t => slerp(QA, S.neg ? scale(QB, -1) : QB, t, !S.short), NOSE = [2, 0, 0];
    const trail = f => Array.from({ length: 49 }, (_, i) => turn(f(i / 48), NOSE));
    function half(O) { // 반각을 보여 주는 작은 원
      const c = O.c, r = Math.min(58, O.h * .17, O.w * .09), X = r + 34, Y = r + 34, h = S.ang * D2R / 2, px = X + r * Math.cos(h), py = Y - r * Math.sin(h);
      c.fillStyle = pal.halo; c.globalAlpha = .7; c.beginPath(); c.arc(X, Y, r + 8, 0, TAU); c.fill(); c.globalAlpha = 1;
      c.lineWidth = 1.5; c.strokeStyle = pal.muted; c.beginPath(); c.arc(X, Y, r, 0, TAU); c.moveTo(X - r, Y); c.lineTo(X + r, Y); c.moveTo(X, Y - r); c.lineTo(X, Y + r); c.stroke();
      c.lineWidth = 4; c.strokeStyle = pal.b; c.beginPath(); c.arc(X, Y, r, 0, -h, true); c.stroke();
      c.strokeStyle = pal.ink; c.lineWidth = 3; c.beginPath(); c.moveTo(X, Y); c.lineTo(px, Y); c.stroke(); c.strokeStyle = pal.r; c.beginPath(); c.moveTo(px, Y); c.lineTo(px, py); c.stroke();
      c.strokeStyle = pal.b; c.lineWidth = 2; c.beginPath(); c.moveTo(X, Y); c.lineTo(px, py); c.stroke(); c.fillStyle = pal.b; c.beginPath(); c.arc(px, py, 5, 0, TAU); c.fill();
      c.font = `700 13px ${pal.font}`; const T = (t, x, y, col) => { c.lineWidth = 4; c.lineJoin = 'round'; c.strokeStyle = pal.halo; c.strokeText(t, x, y); c.fillStyle = col; c.fillText(t, x, y); };
      T(`w ${fmt(Math.cos(h), 2)}`, X - 18, Y + r + 26, pal.ink); T(`θ/2 = ${fmt(S.ang / 2, 0)}°`, X + r + 14, Y - r + 12, pal.b); T(`축의 길이 ${fmt(Math.abs(Math.sin(h)), 2)}`, X + r + 14, Y - r + 31, pal.r);
    }
    function draw(O) {
      floor(O, 3, .8, -2.2);
      if (S.mode === 'half') {
        const n = axisOf(S), q = axisQuat(n, S.ang), N = Math.max(2, Math.ceil(S.ang / 4));
        O.axes(2.5); O.line(scale(n, -2.2), scale(n, 2.2), pal.r, 4); O.text(scale(n, 2.2), '축 n', pal.r);
        plane(O, p => p, pal.muted, 1.1, .08); plane(O, p => turn(q, p), pal.ink, 1.1, .3);
        O.path(Array.from({ length: N + 1 }, (_, i) => turn(axisQuat(n, S.ang * i / N), NOSE)), pal.b, 4); O.dot(turn(q, NOSE), pal.b, 7); half(O);
      } else if (S.mode === 'mul') {
        const A = axisQuat([0, 0, 1], S.ya), B = axisQuat([1, 0, 0], S.pb), AB = mul(A, B), BA = mul(B, A);
        O.axes(2.5); plane(O, p => p, pal.muted, 1.1, .06); plane(O, p => turn(BA, p), pal.b, 1.3, .2); plane(O, p => turn(AB, p), pal.ink, 1.3, .32);
        O.text(turn(BA, [1.65, 0, 0]), 'B × A', pal.b); O.text(turn(AB, [1.65, 0, 0]), 'A × B', pal.ink);
      } else {
        const q = cur(S.t);
        plane(O, p => turn(QA, p), pal.muted, 1, .1); plane(O, p => turn(QB, p), pal.muted, 1, .1);
        const E = trail(eul), Q = trail(cur); O.path(E, alpha(pal.b, .85), 3); O.path(Q, pal.r, 4);
        for (let i = 0; i <= 48; i += 4) { O.dot(E[i], pal.b, 3.5); O.dot(Q[i], pal.r, 3.5); }
        plane(O, p => turn(q, p), pal.ink, 1.1, .34); O.dot(turn(q, NOSE), pal.r, 8); O.dot(turn(eul(S.t), NOSE), pal.b, 7);
        O.text(turn(QA, NOSE), '출발', pal.muted); O.text(turn(QB, NOSE), '도착', pal.muted);
      }
    }
    const R = (k, f = x => x + '°') => rng('qt-' + k, () => k === 't' ? +S.t.toFixed(2) : Math.round(S[k]), x => { S[k] = x; ch.up(); }, f);
    ch.ui = [seg('qt-mode', () => S.mode, x => { S.mode = x; ch.up(); }), R('az'), R('el'), R('ang'), R('ya'), R('pb'), R('t', x => x)];
    for (const k of ['neg', 'short']) $('#qt-' + k).addEventListener('change', e => { S[k] = e.target.checked; ch.up(); });
    ch.render = () => { o3.w ? o3.render() : o3.resize(); };
    ch.calc = () => {
      $('#qt-c1').hidden = S.mode !== 'half'; $('#qt-c2').hidden = S.mode !== 'mul'; $('#qt-c3').hidden = S.mode !== 'slerp'; $('#qt-neg').checked = S.neg; $('#qt-short').checked = S.short;
      if (S.mode === 'half') {
        const n = axisOf(S), q = axisQuat(n, S.ang);
        return `<p class="fml">q = (n sin(θ/2), cos(θ/2))</p><div>축 n = ${v3(n, 3)}</div><div>sin ${fmt(S.ang / 2, 1)}° = ${fmt(Math.sin(S.ang * D2R / 2), 3)}, cos ${fmt(S.ang / 2, 1)}° = ${fmt(Math.cos(S.ang * D2R / 2), 3)}</div><div class="big">${v3(q, 3)}</div><p class="fml">v′ = q v q*</p><div>앞 방향 (1, 0, 0)을 돌리면 <b class="cb">${v3(turn(q, [1, 0, 0]), 3)}</b></div>`;
      }
      if (S.mode === 'mul') {
        const A = axisQuat([0, 0, 1], S.ya), B = axisQuat([1, 0, 0], S.pb), AB = mul(A, B), BA = mul(B, A), d = angle(AB, BA);
        return `<p class="fml">A × B는 B를 먼저 적용</p><div>A = ${v3(A, 3)}</div><div>B = ${v3(B, 3)}</div><div>A × B = <b>${v3(AB, 3)}</b></div><div>B × A = <b class="cb">${v3(BA, 3)}</b></div><div>두 자세의 차이</div><div class="big ${d < .5 ? 'ok' : 'bad'}">${fmt(d, 1)}°</div>`;
      }
      const d = dotQ(QA, S.neg ? scale(QB, -1) : QB), long = d < 0 && !S.short, T = angle(QA, QB), q = cur(S.t);
      return `<p class="fml">Slerp(q₀, q₁, t)</p><div>두 사원수의 내적 <b class="${d < 0 ? 'bad' : 'ok'}">${fmt(d, 3)}</b></div><div>도는 각도</div><div class="big ${long ? 'bad' : 'cr'}">${fmt(long ? 360 - T : T, 1)}°</div><div>${long ? '내적이 음수인데 부호를 맞추지 않아 먼 길로 돔' : '짧은 길로 돔'}</div><div>오일러 각으로 보간하면 <b class="cb">${fmt(eulerTurn(), 1)}°</b></div><div>지금의 q = ${v3(q)}</div><div>크기 ${fmt(hyp(...q), 3)}</div>`;
    };
  },
  quiz: [
    () => ({ q: '사원수에 각도의 절반을 넣는 이유는?', o: ['벡터의 양쪽에서 곱해 절반씩 두 번 돌리기 때문에', '메모리를 줄이기 위해', '각도가 180°를 넘지 못하기 때문에', '라디안으로 바꾸기 위해'], a: 0, why: 'v′ = q v q*에서 q와 q*가 각각 θ/2만큼 돌립니다.' }),
    () => ({ q: 'q와 −q가 나타내는 회전은?', o: ['같은 회전', '서로 반대인 회전', '축이 수직인 회전', '180° 차이 나는 회전'], a: 0, why: '네 성분의 부호를 모두 바꾸면 축과 각도의 부호가 함께 바뀌어 같은 자세가 됩니다.' }),
    () => ({ q: '언리얼에서 A * B로 만든 회전은?', o: ['B를 먼저, A를 나중에 적용', 'A를 먼저, B를 나중에 적용', '두 회전의 평균', '순서와 상관없음'], a: 0, why: 'FQuat의 곱은 오른쪽이 먼저입니다.' }),
    () => ({ q: 'Slerp에서 두 사원수의 내적이 음수일 때 해야 할 일은?', o: ['한쪽의 부호를 뒤집는다', '내적을 0으로 바꾼다', '두 사원수를 서로 바꾼다', '보간하지 않는다'], a: 0, why: '부호를 맞추지 않으면 180°보다 큰 각도로 먼 길을 돕니다.' }),
    () => { const t = pick([60, 90, 120, 180, 240]); return { q: `${t}° 회전을 나타내는 사원수의 w는? 소수 둘째 자리까지 적습니다.`, n: Math.cos(t * D2R / 2), tol: .01, why: `cos(${t}° ÷ 2) = cos ${t / 2}° = ${fmt(Math.cos(t * D2R / 2), 3)}` }; },
    () => { const t = pick([20, 30, 40, 50, 70, 80]) * 2, z = Math.sin(t * D2R / 2); return { q: `사원수가 (0, 0, ${fmt(z, 4)}, ${fmt(Math.cos(t * D2R / 2), 4)})일 때 Z축으로 돌린 각도는 몇 도일까요?`, n: t, tol: .5, why: `w = cos(θ/2)이므로 θ = 2 × acos(${fmt(Math.cos(t * D2R / 2), 4)}) = ${t}°` }; },
  ],
};
