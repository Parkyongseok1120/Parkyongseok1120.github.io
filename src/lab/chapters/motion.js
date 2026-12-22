// 글과 그림을 함께 담은 장 하나. 구조 설명은 index.js 에 있다.
import { $, D2R, TAU, fmt, clamp, pal, rnd, pick, Cv, View, seg, rng, segHTML, rngHTML } from '../engine.js';

const DTS = [1 / 240, 1 / 120, 1 / 60, 1 / 30, 1 / 15, 1 / 10, 1 / 5];
const dtName = i => `1/${Math.round(1 / DTS[i])}초`;
function simProj(v0, ang, g, dt, method) {
  let x = 0, y = 0, vx = v0 * Math.cos(ang * D2R), vy = v0 * Math.sin(ang * D2R); const pts = [[0, 0]]; let land = null;
  for (let i = 0; i < 20000; i++) {
    const px = x, py = y;
    if (method === 'euler') { x += vx * dt; y += vy * dt; vy -= g * dt; } else { vy -= g * dt; x += vx * dt; y += vy * dt; }
    if (y < 0) { const t = py / (py - y); land = px + (x - px) * t; pts.push([land, 0]); break; }
    pts.push([x, y]);
  }
  return { pts, land };
}
function springExact(k, c, t) {
  const w0 = Math.sqrt(k), z = c / (2 * w0);
  if (z < 1 - 1e-6) { const wd = w0 * Math.sqrt(1 - z * z); return Math.exp(-z * w0 * t) * (Math.cos(wd * t) + z * w0 / wd * Math.sin(wd * t)); }
  if (z <= 1 + 1e-6) return (1 + w0 * t) * Math.exp(-w0 * t);
  const s = Math.sqrt(z * z - 1), r1 = -w0 * (z - s), r2 = -w0 * (z + s); return (r2 * Math.exp(r1 * t) - r1 * Math.exp(r2 * t)) / (r2 - r1);
}
function simSpring(k, c, dt, method, T = 10) {
  let x = 1, v = 0; const pts = [[0, 1]];
  for (let t = dt; t <= T + 1e-9; t += dt) { const a = -k * x - c * v; if (method === 'euler') { x += v * dt; v += a * dt; } else { v += a * dt; x += v * dt; } pts.push([t, x]); if (Math.abs(x) > 1e6) break; }
  return { pts, E: .5 * v * v + .5 * k * x * x, E0: .5 * k };
}

export default {
  id: 'motion',
  short: '운동과 시뮬레이션',
  title: '운동과 시뮬레이션',
  lead: `힘을 질량으로 나누면 가속도가 나오고, 가속도를 시간으로 적분하면 속도, 속도를 한 번 더 적분하면 위치가 됩니다. 게임은 이 적분을 짧은 시간 간격 dt로 나눠 매번 조금씩 더합니다.`,
  tip: (S) => S.mode === 'proj' ? '점선이 정확한 궤적이고, 주황색 점이 시뮬레이션입니다' : '점선이 정확한 움직임이고, 주황색 선이 시뮬레이션입니다',
  viz: `<canvas id="cv-motion"></canvas>`,
  bar: segHTML('mo-mode', [['proj', '포물선 운동'], ['spring', '스프링']]),
  controls: `${segHTML('mo-m', [['exact', '정확한 해'], ['euler', '오일러'], ['semi', '반암시적 오일러']])}
    ${rngHTML('mo-dt', '시간 간격 dt', 0, 6, 1, 'b')}
    <div id="mo-c1">${rngHTML('mo-v', '초속 m/s', 5, 40, 1, 'r')}${rngHTML('mo-ang', '발사각', 5, 85, 1, 'r')}${rngHTML('mo-g', '중력 m/s²', 1, 25, .1)}</div>
    <div id="mo-c2">${rngHTML('mo-k', '탄성 k', 1, 40, 1)}${rngHTML('mo-c', '감쇠 c', 0, 2, .05)}</div>`,
  story: [
    { h: '포물선', t: `초속 20m로 40° 위를 향해 던진 공에는 아래로 당기는 중력만 작용합니다. 가속도가 일정하면 높이가 시간의 이차함수가 되어 궤적이 포물선을 그립니다.`, to: { mode: 'proj', m: 'exact', v0: 20, ang: 40, g: 9.81, di: 2 } },
    { h: '오일러 방법', t: `게임에서는 충돌과 입력이 끼어들어 궤적을 미리 구할 수 없으므로 1/60초마다 위치에 속도 × dt를, 속도에 가속도 × dt를 더합니다. 현재 속도로 위치를 먼저 옮기는 이 방법이 오일러 방법입니다.`, to: { m: 'euler', di: 2 } },
    { h: '큰 시간 간격', t: `dt를 1/10초로 늘리면 점 사이가 벌어지고 착지점도 어긋납니다. 프레임 시간을 그대로 dt로 쓰면 컴퓨터가 느릴수록 결과가 달라지는 이유입니다.`, to: { di: 5 } },
    { h: '반암시적 오일러', t: `속도를 먼저 바꾸고 바뀐 속도로 위치를 옮기는 방법입니다. 포물선에서는 오차의 방향만 반대가 되지만, 스프링처럼 왔다 갔다 하는 움직임에서는 차이가 크게 벌어집니다.`, to: { m: 'semi' } },
    { h: '불어나는 스프링', t: `스프링은 늘어난 만큼 되돌아가려는 힘 −kx를 받습니다. 오일러 방법에 dt를 1/10초로 두면 한 번 왕복할 때마다 에너지가 늘어 흔들림이 끝없이 커집니다.`, to: { mode: 'spring', m: 'euler', k: 20, c: 0, di: 5 } },
    { h: '안정된 스프링', t: `같은 dt에서 속도와 위치를 바꾸는 순서만 뒤집어도 흔들림의 폭이 유지됩니다. 그래서 게임 물리에서는 대부분 반암시적 오일러를 씁니다.`, to: { m: 'semi' } },
  ],
  why: [
    ['사거리와 최고 높이', `위로 가는 속도 v sin θ가 중력 때문에 0이 될 때까지 걸리는 시간으로 최고 높이를 구합니다. 사거리는 v² sin 2θ ÷ g라서 45°일 때 가장 멀리 갑니다.`],
    ['오일러 방법의 오차', `구간이 시작할 때의 속도로 dt 내내 움직인다고 보기 때문에 §int의 왼쪽 직사각형과 같은 오차가 생깁니다.`],
    ['고정 시간 간격', `물리를 항상 같은 dt로 계산하고, 프레임이 길어지면 여러 번 나눠 계산합니다. 언리얼에서는 서브스테핑이 이 역할을 합니다.`],
  ],
  uses: [
    ['수류탄의 예상 궤적', `UGameplayStatics::PredictProjectilePath`],
    ['캐릭터 점프 높이', `JumpZVelocity * JumpZVelocity / (2 * g)`],
    ['카메라 스프링 암과 반동', `스프링 힘 -k * x - c * v`],
    ['네트워크 예측', `서버와 클라이언트가 같은 dt와 같은 순서로 계산`],
  ],
  mistakes: [
    `물리를 프레임 시간 그대로 계산하면 프레임 수에 따라 점프 높이와 사거리가 달라집니다.`,
    `스프링이나 공전처럼 되풀이되는 움직임에 오일러 방법을 쓰면 에너지가 계속 늘어납니다.`,
    `속도에 가속도를 더할 때 dt를 곱하지 않으면 빠른 컴퓨터에서 더 빨리 떨어집니다.`,
  ],
  missions: [
    { t: `정확한 해에서 사거리가 가장 긴 발사각 찾기`, c: S => S.mode === 'proj' && S.ang === 45 },
    { t: `오일러 방법으로 사거리 오차를 3% 이상 만들기`, c: S => S.mode === 'proj' && S.m === 'euler' && S.err >= 3 },
    { t: `오일러 방법으로 스프링의 에너지를 2배 이상 키우기`, c: S => S.mode === 'spring' && S.m === 'euler' && S.eRatio >= 2 },
    { t: `dt를 1/15초 이상으로 두고 반암시적 오일러로 에너지를 1.2배 아래로 유지하기`, c: S => S.mode === 'spring' && S.m === 'semi' && S.di >= 4 && S.eRatio <= 1.2 },
  ],
  state: { mode: 'proj', m: 'exact', di: 2, v0: 20, ang: 40, g: 9.81, k: 20, c: 0, err: 0, eRatio: 1, ball: -1 },
  // 재생 막대가 움직일 값. v 는 재생을 시작할 때의 값이고 u 는 0에서 1까지의 진행률이다
  play: S => { const T = S.mode === 'proj' ? 2 * S.v0 * Math.sin(S.ang * D2R) / S.g : 10; return { ms: Math.min(10, T) * 1000, lin: true, at: u => ({ ball: T * u }) }; }, // 실제 시간과 같은 빠르기
  init(ch) {
    const S = ch.S, cv = ch.cv = new Cv($('#cv-motion'), () => draw());
    const pv = new View(cv, (w, h) => [0, 0, w, h], [0, 40, 0, 15]);
    const sv = new View(cv, (w, h) => [0, 0, w, h], [0, 10, -2.4, 2.4], false);
    function draw() {
      if (S.mode === 'proj') {
        const R = S.v0 ** 2 * Math.sin(2 * S.ang * D2R) / S.g, H = (S.v0 * Math.sin(S.ang * D2R)) ** 2 / (2 * S.g);
        const sim = S.m !== 'exact' ? simProj(S.v0, S.ang, S.g, DTS[S.di], S.m) : null;
        const W = Math.max(R, sim?.land || 0) * 1.12 + 1, Hh = H * 1.35 + 1;
        const need = W * 1.04 * cv.h / cv.w; pv.fit([-W * .04, W, ...(need > Hh * 1.16 ? [-need * .14, need * .86] : [-Hh * .16, Hh])]); pv.grid({ xl: '거리 (m)', yl: '높이 (m)' });
        pv.clip(() => {
          const vx = S.v0 * Math.cos(S.ang * D2R), vy = S.v0 * Math.sin(S.ang * D2R);
          pv.curve(x => x / vx * vy - .5 * S.g * (x / vx) ** 2, pal.a, 2.5, 0, R, [7, 5]);
          pv.dot([R, 0], pal.a, 6); pv.text([R, 0], `정확한 해 ${fmt(R, 2)}m`, pal.a, -60, 36, 13);
          if (sim) { const step = Math.max(1, Math.floor(sim.pts.length / 160)); sim.pts.forEach((p, i) => { if (i % step === 0) pv.dot(p, pal.b, 3.2, false); }); pv.dot([sim.land, 0], pal.b, 7); pv.text([sim.land, 0], `시뮬레이션 ${fmt(sim.land, 2)}m`, pal.b, -60, 54, 13); }
          pv.arrow([0, 0], [vx * .25, vy * .25], pal.r, 3, 'v');
          if (S.ball >= 0) { const t = S.ball, x = vx * t, y = vy * t - .5 * S.g * t * t; if (sim) pv.dot(sim.pts[Math.min(sim.pts.length - 1, Math.round(t / DTS[S.di]))], pal.b, 9); if (y > -1e-6) pv.dot([x, y], pal.r, 10); pv.label(`${fmt(t, 2)}초`, pal.r); }
        });
      } else {
        sv.fit(); sv.grid({ xl: '시간 t (초)', yl: '위치 x' });
        sv.clip(() => {
          sv.curve(t => springExact(S.k, S.c, t), pal.a, 2.5, 0, 10, [7, 5]);
          if (S.m !== 'exact') { const r = simSpring(S.k, S.c, DTS[S.di], S.m); const c = sv.c; c.strokeStyle = pal.b; c.lineWidth = 3; c.beginPath(); r.pts.forEach((p, i) => { const y = clamp(p[1], -50, 50); i ? c.lineTo(sv.X(p[0]), sv.Y(y)) : c.moveTo(sv.X(p[0]), sv.Y(y)); }); c.stroke(); if (S.ball >= 0) sv.dot(r.pts[Math.min(r.pts.length - 1, Math.round(S.ball / DTS[S.di]))], pal.b, 9); }
          if (S.ball >= 0) { sv.dot([S.ball, springExact(S.k, S.c, S.ball)], pal.r, 10); sv.label(`${fmt(S.ball, 1)}초`, pal.r); }
        });
      }
    }
    ch.ui = [seg('mo-mode', () => S.mode, v => { S.mode = v; ch.up(); }), seg('mo-m', () => S.m, v => { S.m = v; ch.up(); }),
    rng('mo-dt', () => Math.round(S.di), v => { S.di = v; ch.up(); }, v => dtName(Math.round(v))),
    rng('mo-v', () => Math.round(S.v0), v => { S.v0 = v; ch.up(); }), rng('mo-ang', () => Math.round(S.ang), v => { S.ang = v; ch.up(); }, v => v + '°'), rng('mo-g', () => +S.g.toFixed(2), v => { S.g = v; ch.up(); }),
    rng('mo-k', () => Math.round(S.k), v => { S.k = v; ch.up(); }), rng('mo-c', () => +S.c.toFixed(2), v => { S.c = v; ch.up(); })];
    ch.calc = () => {
      S.di = Math.round(S.di); S.ang = Math.round(S.ang); S.v0 = Math.round(S.v0);
      $('#mo-c1').hidden = S.mode !== 'proj'; $('#mo-c2').hidden = S.mode !== 'spring';
      const dt = DTS[S.di];
      if (S.mode === 'proj') {
        const R = S.v0 ** 2 * Math.sin(2 * S.ang * D2R) / S.g, H = (S.v0 * Math.sin(S.ang * D2R)) ** 2 / (2 * S.g), T = 2 * S.v0 * Math.sin(S.ang * D2R) / S.g;
        const sim = S.m !== 'exact' ? simProj(S.v0, S.ang, S.g, dt, S.m) : null; S.err = sim ? Math.abs(sim.land - R) / R * 100 : 0;
        return `<p class="fml">사거리 v² sin 2θ ÷ g</p><div>${S.v0}² × sin ${2 * S.ang}° ÷ ${fmt(S.g, 2)}</div><div class="big ca">${fmt(R, 2)}m</div>
          <div>최고 높이 (v sin θ)² ÷ 2g = <b>${fmt(H, 2)}m</b></div><div>날아가는 시간 ${fmt(T, 2)}초</div>
          ${sim ? `<div>시뮬레이션 ${sim.pts.length - 1}번 계산, 착지 <b class="cb">${fmt(sim.land, 2)}m</b></div><div>오차 <b class="${S.err < 1 ? 'ok' : 'bad'}">${fmt(S.err, 2)}%</b></div>` : ''}`;
      }
      const w0 = Math.sqrt(S.k), r = S.m !== 'exact' ? simSpring(S.k, S.c, dt, S.m) : null; S.eRatio = r ? r.E / r.E0 : 1;
      return `<p class="fml">F = −kx − cv</p><div>질량이 1kg이면 한 번 왕복하는 시간은 2π ÷ √k</div><div>2π ÷ √${fmt(S.k, 0)} = <b>${fmt(TAU / w0, 3)}초</b></div>
        ${r ? `<div>10초 뒤의 에너지</div><div class="big ${S.eRatio > 1.2 ? 'bad' : 'ok'}">${S.eRatio > 1e6 ? '처음의 100만 배 이상' : `처음의 ${fmt(S.eRatio, 3)}배`}</div>` : ''}`;
    };
  },
  quiz: [
    () => ({ q: '같은 힘을 받을 때 질량이 2배가 되면 가속도는?', o: ['절반이 된다', '2배가 된다', '4배가 된다', '그대로다'], a: 0, why: '가속도는 힘 ÷ 질량입니다.' }),
    () => ({ q: '반암시적 오일러가 계산하는 순서는?', o: ['속도를 바꾸고, 바뀐 속도로 위치를 옮긴다', '위치를 옮기고, 그다음 속도를 바꾼다', '위치와 속도의 평균을 낸다', '가속도만 바꾼다'], a: 0, why: '바뀐 속도로 위치를 옮기면 되풀이되는 움직임에서 에너지가 크게 늘지 않습니다.' }),
    () => ({ q: '프레임 수에 따라 점프 높이가 달라지는 문제를 해결하는 방법은?', o: ['물리를 고정된 시간 간격으로 계산한다', '점프 힘을 프레임 수로 나눈다', 'dt를 곱하지 않는다', '중력을 끈다'], a: 0, why: '시간 간격과 계산 순서가 같으면 프레임 수가 달라도 결과가 같습니다.' }),
    () => ({ q: '공기 저항이 없을 때 같은 속력으로 가장 멀리 가는 발사각은?', o: ['45°', '30°', '60°', '90°'], a: 0, why: '사거리가 sin 2θ에 비례하고, 2θ가 90°일 때 가장 큽니다.' }),
    () => { const v = rnd(10, 30), th = pick([15, 30, 45, 60, 75]), R = v * v * Math.sin(2 * th * D2R) / 9.81; return { q: `초속 ${v}m, 발사각 ${th}°, 중력 9.81m/s²일 때 사거리(m)는? 1% 차이까지 맞습니다.`, n: R, tol: R * .01, why: `${v * v} × sin ${2 * th}° ÷ 9.81 = ${fmt(R, 2)}` }; },
    () => { const v = rnd(10, 30), th = pick([30, 45, 60, 90]), H = (v * Math.sin(th * D2R)) ** 2 / (2 * 9.81); return { q: `초속 ${v}m, 발사각 ${th}°, 중력 9.81m/s²일 때 최고 높이(m)는? 1% 차이까지 맞습니다.`, n: H, tol: H * .01, why: `${fmt(v * Math.sin(th * D2R), 2)}² ÷ 19.62 = ${fmt(H, 2)}` }; },
  ],
};
