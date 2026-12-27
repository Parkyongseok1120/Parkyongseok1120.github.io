// 4장. 같은 점을 네 공간에서 잰다. 왼쪽은 밖에서 본 월드, 오른쪽은 카메라에 찍힌 화면이다. 칸의 설명은 index.js 에 있다.
import { $, fmt, pal, alpha, pick, rnd, seg, rng, segHTML, rngHTML } from '../../lab/engine.js';
import { add, norm, floor } from '../../lab/math3.js';
import { Scene, camera, watch } from '../../lab/gl.js';
import { compare, compareHTML, tag } from '../../lab/compare.js';
import { box, world, dir, point, hit } from '../mesh.js';
import vs from '../code/space.vert?raw';
import fs from '../code/space.frag?raw';
import still from '../still/space.webp';

const MESH = { box: box() }, ASPECT = 16 / 9, UP = 1.5; // UP 은 카메라의 높이
/** 공간마다 [이름, 변수, 단추에 쓸 글자] */
const SPACE = { os: ['OS', 'posOS', '로컬'], ws: ['WS', 'posWS', '월드'], vs: ['VS', 'posVS', '뷰'], cs: ['CS', 'posCS', '클립'] };
const START = { my: 0, yaw: 0, cy: 0, away: 6 };

const list = p => `(${p.map(x => fmt(x, 2)).join(', ')})`;
/** 카메라는 +X 를 보고 서 있다. 가로 시야각이 90°라서 클립의 x 는 뷰의 x 와 같고, y 에는 화면 비율을 곱한다. */
const eye = S => [-S.away, S.cy, UP];
function values(S) {
  const W = world(S.yaw, 1, 0, S.my), ws = point(W, S.pos), e = eye(S), vs = [ws[1] - e[1], ws[2] - e[2], ws[0] - e[0]], cs = [vs[0], vs[1] * ASPECT, vs[2]];
  const n = dir(W, S.nor);
  return { W, os: S.pos, ws, vs, cs, screen: [cs[0] / cs[2], cs[1] / cs[2]], n: norm(S.dw === 'on' ? add(n, [0, S.my, 0]) : n) };
}
const inside = v => Math.abs(v.cs[0]) <= v.cs[2] && Math.abs(v.cs[1]) <= v.cs[2];

export default {
  id: 'space',
  short: '로컬에서 클립까지',
  title: '위치가 지나가는 공간',
  lead: `같은 점이라도 어디에서 재느냐에 따라 숫자가 다릅니다. 셰이더는 행렬을 곱해서 재는 곳을 바꿉니다.`,
  tip: '끌면 월드를 보는 방향이 바뀌고, 상자를 누르면 고른 점이 바뀝니다',
  calcName: '고른 점의 위치',
  viz: compareHTML([['out', '월드'], ['cam', '카메라 화면']]),
  bar: segHTML('sp-space', Object.entries(SPACE).map(([k, v]) => [k, v[2]])),
  controls: `${rngHTML('sp-my', '물체를 Y로 옮기기', -3, 3, .1)}${rngHTML('sp-yaw', '물체 회전', -180, 180, 1)}${rngHTML('sp-cy', '카메라를 Y로 옮기기', -3, 3, .1)}${rngHTML('sp-away', '카메라 거리', 4, 9, .1)}
    <label class="check"><input type="checkbox" id="sp-dw"><span>방향에 1 붙이기</span></label>`,
  terms: ['posOS', 'posWS', 'posVS', 'posCS', 'World', 'View', 'Proj', 'DirW'],
  math: ['xform', 'affine', 'view', 'proj'],
  predict: {
    q: '물체를 오른쪽으로 옮기면 {{posOS}}와 {{posWS}} 가운데 어느 값이 바뀔까요?', o: ['posOS', 'posWS'], a: 1,
    why: 'posWS는 월드의 원점에서 잰 값이라서 물체가 옮겨 간 만큼 바뀝니다. posOS는 물체의 원점에서 재고, 그 원점도 같이 옮겨 가므로 그대로입니다.',
    to: { sp: 'ws', my: 0, yaw: 0, cy: 0, away: 6, dw: 'off', pic: 'out' },
  },
  story: [
    { h: '로컬', t: `{{posOS}}는 물체의 중심에서 잰 위치입니다. 물체를 옮기면 중심도 같이 가므로 숫자가 그대로입니다.`, to: { sp: 'os', my: 0, yaw: 0, cy: 0, away: 6, dw: 'off', pic: 'out' }, then: { my: 2 } },
    { h: '월드', t: `{{posWS}}는 맵의 중심에서 잰 위치입니다. 로컬 위치에 {{World}}를 곱해서 구합니다. 물체를 옮기면 숫자가 바뀝니다.`, to: { sp: 'ws', my: 0, pic: 'out' }, then: { my: 2 } },
    { h: '뷰', t: `{{posVS}}는 카메라에서 잰 위치입니다. 카메라의 오른쪽이 X, 위가 Y, 앞쪽이 Z입니다. 물체가 가만히 있어도 카메라를 옮기면 숫자가 바뀝니다.`, to: { sp: 'vs', my: 0, cy: 0, pic: 'out' }, then: { cy: -2 } },
    { h: '클립', t: `{{posCS}}는 화면 안에 들어오는지 확인하는 위치입니다. 이때 네 번째 숫자인 w와 비교합니다. x와 y가 모두 −w와 w 사이면 화면 안입니다.`, to: { sp: 'cs', cy: 0, my: 0, away: 4, pic: 'cam' }, then: { my: 3 } },
    { h: 'w로 나누기', t: `w는 카메라에서 앞쪽으로 떨어진 거리입니다. GPU가 x와 y를 w로 나누어 화면의 자리를 정합니다. 멀수록 큰 수로 나누므로 물체가 작게 보입니다.`, to: { sp: 'cs', my: 1, cy: 0, away: 4, pic: 'cam' }, then: { away: 9 } },
    { h: '위치는 1, 방향은 0', t: `행렬을 곱할 때 위치 뒤에는 1, 방향 뒤에는 0을 붙입니다. 북쪽이라는 방향은 내가 어디로 옮겨 가도 같습니다. 0을 붙이면 옮긴 양이 더해지지 않아서 방향이 그대로입니다.`, to: { sp: 'ws', my: 2, cy: 0, away: 6, dw: 'on', arrow: true, pic: 'out' }, then: { dw: 'off' } },
  ],
  why: [
    ['공간을 여러 개 쓰는 이유', `하는 일마다 편한 기준이 다릅니다. 모델은 물체 기준으로 만들고, 빛과 물체의 거리는 월드에서 비교하고, 화면에 넣을지는 카메라 기준으로 정합니다.`],
    ['곱하는 순서', `mul(행렬, 벡터)에서는 오른쪽에 있는 것부터 적용됩니다. 그래서 World, View, Proj 순서로 옮기려면 mul(Proj, mul(View, mul(World, 위치)))로 씁니다.`],
    ['숫자에 z가 빠진 이유', `클립의 z는 어느 물체가 앞에 있는지 가릴 때 씁니다. 화면의 가로세로 자리와는 상관이 없어서 계산 과정에는 x, y, w만 적었습니다.`],
    ['이 그림의 카메라', `가로 시야각이 90°이고 화면 비율이 16:9입니다. 그래서 클립의 x는 뷰의 x와 같고, y는 뷰의 y에 1.78을 곱한 값입니다. 시야각을 바꾸면 곱하는 수도 바뀝니다.`],
  ],
  uses: [
    ['로컬', '캐릭터의 발에서 머리까지 차오르는 효과처럼 물체에 붙어 움직이는 무늬에 씁니다.'],
    ['월드', '빛 계산, 높이 안개, 이어지는 바닥 타일에 씁니다.'],
    ['뷰', '카메라에서 떨어진 깊이로 물가의 거품이나 부드러운 파티클을 만들 때 씁니다.'],
    ['클립', '화면 밖의 삼각형을 버리고, 화면의 자리를 구할 때 씁니다.'],
  ],
  mistakes: [
    '곱하는 순서를 바꿉니다. mul(행렬, 벡터)에서는 오른쪽부터 적용됩니다.',
    '다른 공간의 값끼리 빼거나 비교합니다. 이름 끝의 두 글자가 같은지 먼저 봅니다.',
    '방향에도 1을 붙입니다. 물체가 원점에 있으면 맞게 보여서 늦게 발견합니다.',
  ],
  missions: [
    { t: '물체를 1 넘게 옮겨 월드 값은 바뀌고 로컬 값은 그대로인 것 확인하기', c: S => S.sp === 'ws' && Math.abs(S.my) > 1 && S.dw === 'off' },
    { t: '물체는 처음 자리에 두고 카메라만 옮겨 뷰 값 바꾸기', c: S => S.sp === 'vs' && Math.abs(S.my) < .05 && Math.abs(S.yaw) < .5 && (Math.abs(S.cy) > .5 || Math.abs(S.away - 6) > .5) },
    { t: '고른 점을 화면 밖으로 내보내기', c: S => !inside(values(S)) },
    { t: '물체를 1 넘게 옮긴 다음 방향에 1을 붙여 색이 바뀌는지 보기', c: S => S.dw === 'on' && Math.abs(S.my) > 1 },
  ],
  state: { sp: 'os', ...START, dw: 'off', arrow: false, pos: [-1, .5, .5], nor: [-1, 0, 0] },
  apply(S, st) { if (st?.pic) this.show?.(st.pic); },
  play: () => ({ ms: 5000, lin: true, at: (u, v) => ({ my: v.my + (v.my > 1 ? -2 : 2) * Math.sin(Math.PI * u) }) }),

  init(ch) {
    const S = ch.S, scene = new Scene(vs, fs, MESH); let view = null;
    ch.ui = [
      seg('sp-space', () => S.sp, x => { S.sp = x; S.arrow = false; ch.up(); }),
      rng('sp-my', () => +S.my.toFixed(2), x => { S.my = x; ch.up(); }, x => fmt(x, 1)),
      rng('sp-yaw', () => Math.round(S.yaw), x => { S.yaw = x; ch.up(); }, x => x + '°'),
      rng('sp-cy', () => +S.cy.toFixed(2), x => { S.cy = x; ch.up(); }, x => fmt(x, 1)),
      rng('sp-away', () => +S.away.toFixed(2), x => { S.away = x; ch.up(); }, x => fmt(x, 1)),
      () => { $('#sp-dw').checked = S.dw === 'on'; },
    ];
    $('#sp-dw').addEventListener('change', e => { S.dw = e.target.checked ? 'on' : 'off'; S.arrow = true; ch.up(); });
    const matrices = v => ({ World: v.W, DirW: S.dw === 'on' ? 1 : 0 });

    /** 원점 o 에 세 축을 그리고, 축을 하나씩 따라가 고른 점까지 간다. steps 는 [방향, 길이, 색, 축 이름] 이다. */
    function ruler(O, o, long, steps, t) {
      let p = o;
      for (const [d, , c, n] of steps) { const e = add(o, d, long); O.line(o, e, c, 1.5); O.text(e, n, c); }
      for (const [d, l, c] of steps) { const q = add(p, d, l); O.line(p, q, c, 5); p = q; }
      O.dot(o, pal.ink, 6); note(O, t, O.w / 2, O.h - 18, pal.ink, 'center');
    }
    function note({ c }, t, x, y, col, align = 'left') { c.font = `700 14px ${pal.font}`; c.textAlign = align; c.lineWidth = 4; c.lineJoin = 'round'; c.strokeStyle = pal.halo; c.strokeText(t, x, y); c.fillStyle = col; c.fillText(t, x, y); c.textAlign = 'left'; }
    function outside(O) {
      O.cam.pos = add(O.cam.pos, [-2.4, 0, 0]); // 물체와 카메라의 가운데를 본다
      const v = values(S), e = eye(S), P = v.ws, C = [pal.xc, pal.yc, pal.zc], own = d => dir(v.W, d), far = Math.max(1.6, S.sp === 'cs' ? v.cs[2] : 0);
      floor(O, 4, 1, -1);
      const corner = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => add(e, [far, a * far, b * far / ASPECT])), strong = S.sp === 'vs' || S.sp === 'cs', col = strong ? pal.b : pal.muted;
      for (const c of corner) O.line(e, c, alpha(col, .7), 1.5);
      O.path([...corner, corner[0]], col, 2);
      const el = scene.draw(O.w, O.h, 'box', { ...matrices(v), ...camera(O) });
      if (el) O.c.drawImage(el, 0, 0, O.w, O.h);
      O.dot(e, pal.b, 7); O.text(add(e, [0, 0, -.45]), '카메라', pal.b);
      const unit = i => [0, 1, 2].map(j => +(i === j)), bad = S.dw === 'on' && S.my !== 0;
      if (S.arrow) { O.arrow(P, add(P, v.n, 1.6), bad ? pal.bad : pal.a, 5); note(O, S.dw === 'on' ? '1을 붙여 옮긴 방향' : '0을 붙여 옮긴 방향', O.w / 2, O.h - 18, bad ? pal.bad : pal.ink, 'center'); }
      else if (S.sp === 'os') ruler(O, [0, S.my, 0], 1.9, [0, 1, 2].map(i => [own(unit(i)), v.os[i], C[i], 'XYZ'[i]]), '물체의 원점에서 잽니다');
      else if (S.sp === 'ws') ruler(O, [0, 0, 0], 1.9, [0, 1, 2].map(i => [unit(i), v.ws[i], C[i], 'XYZ'[i]]), '월드의 원점에서 잽니다');
      else if (S.sp === 'vs') ruler(O, e, 1.6, [[unit(0), v.vs[2], C[2], 'Z'], [unit(1), v.vs[0], C[0], 'X'], [unit(2), v.vs[1], C[1], 'Y']], '카메라에서 잽니다');
      else { O.line(e, P, pal.a, 3, [6, 5]); note(O, '네모 안에 있으면 화면에 나옵니다', O.w / 2, O.h - 18, pal.ink, 'center'); }
      O.dot(P, pal.a, 6);
    }
    function screen(O) {
      const v = values(S), e = eye(S), w = Math.min(O.w - 16, (O.h - 60) * ASPECT), h = w / ASPECT, x0 = (O.w - w) / 2, y0 = (O.h - h) / 2, c = O.c;
      Object.assign(O, { f: w / 2, cam: { pos: [e[0], -e[1], e[2]], right: [0, -1, 0], up: [0, 0, 1], fwd: [1, 0, 0] } }); // y 를 뒤집어 그리므로 오른쪽이 −y 이다
      c.save(); c.beginPath(); c.rect(x0, y0, w, h); c.clip();
      floor(O, 4, 1, -1);
      const el = scene.draw(w, h, 'box', { ...matrices(v), ...camera({ cam: O.cam, lh: true, f: w / 2, w, h }) });
      if (el) c.drawImage(el, x0, y0, w, h);
      c.restore();
      const line = (a, b, col, k) => { c.strokeStyle = col; c.lineWidth = k; c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); };
      const text = (...a) => note(O, ...a);
      if (S.sp === 'cs') {
        line([x0, y0 + h / 2], [x0 + w, y0 + h / 2], alpha(pal.xc, .7), 2); line([x0 + w / 2, y0], [x0 + w / 2, y0 + h], alpha(pal.yc, .7), 2);
        text('−1', x0 + 6, y0 + h / 2 - 7, pal.xc); text('1', x0 + w - 6, y0 + h / 2 - 7, pal.xc, 'right'); text('1', x0 + w / 2 + 7, y0 + 18, pal.yc); text('−1', x0 + w / 2 + 7, y0 + h - 8, pal.yc);
      }
      c.strokeStyle = pal.ink; c.lineWidth = 2; c.strokeRect(x0, y0, w, h);
      if (inside(v)) { O.dot(v.ws, pal.a, 6); if (S.sp === 'cs') O.text(v.ws, list(v.screen), pal.a); } else text('고른 점이 화면 밖에 있습니다', O.w / 2, y0 + h + 22, pal.bad, 'center');
    }
    if (watch(scene, $('.cmp'), still.src ?? still, () => ch.up())) {
      view = compare((O, k) => k === 'cam' ? screen(O) : outside(O), { dist: 13, yaw: -158, pitch: 36, pick(O, x, y) { const h = hit(O, x, y, MESH.box, world(S.yaw, 1, 0, S.my)); if (h) { S.pos = h.pos; S.nor = h.nor; ch.up(); } } });
    }
    ch.render = () => view?.render();
    ch.home = () => view?.home();
    ch.show = k => view?.show(k);
    ch.leave = () => scene.dispose();
    const text = (v, k) => k === 'cs' ? `x ${fmt(v.cs[0], 2)}, y ${fmt(v.cs[1], 2)}, w ${fmt(v.cs[2], 2)}` : list(v[k]);
    ch.now = n => { const k = Object.keys(SPACE).find(k => SPACE[k][1] === n); return k ? text(values(S), k) : n === 'DirW' ? (S.dw === 'on' ? '1' : '0') : ''; };
    ch.calc = () => {
      const v = values(S), first = values({ ...S, ...START }), same = k => text(v, k) === text(first, k);
      return Object.entries(SPACE).map(([k, [t, n, name]]) => `<div>${name} {{${n}}} ${tag(t)}</div><div class="big${k === S.sp ? ' ca' : ''}">${text(v, k)}</div><div>${same(k) ? '처음 자리와 같음' : '<b>처음 자리와 다름</b>'}</div>`).join('')
        + `<div>화면의 자리</div><div>x ÷ w = ${fmt(v.screen[0], 2)}, y ÷ w = ${fmt(v.screen[1], 2)}. <b class="${inside(v) ? 'ok' : 'bad'}">${inside(v) ? '화면 안' : '화면 밖'}</b></div>`;
    };
  },
  quiz: [
    () => ({ q: '물체를 옮겨도 바뀌지 않는 값은?', o: ['posOS', 'posWS', 'posVS', 'posCS'], a: 0, why: 'posOS는 물체의 원점에서 잽니다. 물체를 옮기면 원점도 같이 움직여서 숫자가 그대로입니다.' }),
    () => ({ q: '물체는 그대로 두고 카메라만 옮겼습니다. 바뀌는 값은?', o: ['posVS와 posCS', 'posWS와 posVS', 'posOS와 posWS', '네 값 모두'], a: 0, why: '카메라를 기준으로 재는 것은 뷰부터입니다. 클립은 뷰 위치에 Proj를 곱한 값이라 같이 바뀝니다.' }),
    () => ({ q: 'mul(Proj, mul(View, mul(World, 위치)))에서 가장 먼저 적용되는 행렬은?', o: ['World', 'View', 'Proj', '셋이 동시에'], a: 0, why: '안쪽 괄호부터 계산하므로 World, View, Proj 순서로 적용됩니다.' }),
    () => ({ q: '방향에 World를 곱할 때 네 번째 값으로 0을 넣는 이유는?', o: ['이동이 더해지지 않게 하려고', '회전을 빼려고', '길이를 1로 맞추려고', '화면 밖의 값을 버리려고'], a: 0, why: '이동은 행렬의 네 번째 열에 있고 네 번째 값과 곱해집니다. 0을 넣으면 이동이 사라지고 회전과 크기만 남습니다.' }),
    () => { const [x, w] = [rnd(1, 6), rnd(2, 5)], ok = x <= w; return { q: `클립 위치의 x가 ${x}, y가 0, w가 ${w}입니다. 이 점은 가로로 화면 안에 있을까요?`, o: ['화면 안에 있다', '화면 밖에 있다'], a: ok ? 0 : 1, why: `x가 −w(−${w})보다 크거나 같고 w(${w})보다 작거나 같으면 화면 안입니다. 이 점의 x는 ${x}이므로 화면 ${ok ? '안' : '밖'}입니다.` }; },
    () => { const [a, b] = [pick([-3, -2, 2, 3, 4]), pick([.5, 1, 1.5])]; return { q: `로컬 위치의 y가 ${fmt(b, 1)}인 점이 있습니다. 돌리지 않은 물체를 Y로 ${a}만큼 옮기면 월드 위치의 y는?`, n: a + b, tol: .001, why: `${fmt(b, 1)} + (${a}) = ${fmt(a + b, 1)}` }; },
    () => { const [p, c] = [rnd(-3, 3), pick([-2, -1, 1, 2])]; return { q: `카메라가 월드의 X 방향을 똑바로 보고 있고 Y 위치는 ${c}입니다. 월드 위치의 y가 ${p}인 점은 뷰 공간의 x가 얼마일까요?`, n: p - c, tol: .001, why: `X 방향을 보면 월드의 Y가 카메라의 오른쪽입니다. ${p} − (${c}) = ${p - c}` }; },
    () => { const [x, w] = [pick([1, 2, 3, -1, -2]), pick([4, 5, 8])]; return { q: `클립 위치의 x가 ${x}, w가 ${w}입니다. 화면의 가로 자리는? 왼쪽 끝이 −1, 오른쪽 끝이 1입니다.`, n: x / w, tol: .006, why: `GPU가 w로 나눕니다. ${x} ÷ ${w} = ${fmt(x / w, 3)}` }; },
  ],
};
