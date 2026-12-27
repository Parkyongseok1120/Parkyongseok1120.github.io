// 5장. 같은 물체를 로컬 노멀과 월드 노멀로 나란히 칠한다. 칸의 설명은 index.js 에 있다.
import { $, D2R, TAU, fmt, clamp, dot3, pal, alpha, pick, rnd, seg, rng, segHTML, rngHTML } from '../../lab/engine.js';
import { add, scale, norm, floor } from '../../lab/math3.js';
import { Scene, camera, watch } from '../../lab/gl.js';
import { compare, compareHTML, tag } from '../../lab/compare.js';
import { box, ball, slope, world, normalMatrix, dir, point, hit, IDENTITY } from '../mesh.js';
import vs from '../code/normal.vert?raw';
import fs from '../code/normal.frag?raw';
import still from '../still/normal.webp';

const MESH = { box: box(), ball: ball(), slope: slope() };
const H = Math.SQRT1_2, L = norm([1, 0, .6]); // 빛으로 가는 방향. 월드 기준이라 물체를 돌려도 그대로이다
/** 모양을 바꿨을 때 고른 점이 놓이는 자리 */
const SPOT = { box: [[1, 0, 0], [1, 0, 0]], ball: [[H, 0, H], [H, 0, H]], slope: [[0, 0, 0], [H, 0, H]] };
const spot = S => { S.pos = SPOT[S.shape][0].slice(); S.nor = SPOT[S.shape][1].slice(); };

const v3 = (p, n = 2) => `(${p.map(x => fmt(x, n)).join(', ')})`;
const angle = (a, b) => Math.acos(clamp(dot3(a, b), -1, 1)) / D2R;
const wrap = a => ((a + 180) % 360 + 360) % 360 - 180;

/** 고른 점에서 쓰는 값 전부 */
function values(S) {
  const W = world(S.yaw, S.sx), right = normalMatrix(W), M = S.nm === 'on' ? right : W;
  const across = add([1, 0, 0], S.nor, -S.nor[0]), t = Math.hypot(...across) > .01 ? across : [0, 0, 1]; // 늘어나는 방향으로 놓인 접선
  const N = norm(dir(M, S.nor)), T = norm(dir(W, t));
  return { W, M, N, T, P: point(W, S.pos), real: norm(dir(right, S.nor)), lean: angle(N, T) > 90 ? 180 - angle(N, T) : angle(N, T) };
}

export default {
  id: 'normal',
  short: 'normalWS',
  title: 'normalWS',
  lead: `표면이 바라보는 방향을 노멀이라고 합니다. normalWS는 그 방향을 월드 기준으로 적은 값입니다.`,
  tip: '끌면 보는 방향이 바뀌고, 물체를 누르면 고른 점이 바뀝니다',
  calcName: '고른 점',
  viz: compareHTML([['os', '로컬 노멀', 'OS'], ['ws', '월드 노멀', 'WS']]),
  bar: segHTML('nm-shape', [['box', '상자'], ['ball', '공'], ['slope', '빗면']]),
  controls: `${rngHTML('nm-yaw', '회전', -180, 180, 1)}${rngHTML('nm-sx', '가로로 늘리기', 1, 2, .05)}
    <label class="check"><input type="checkbox" id="nm-on"><span>노멀 전용 행렬 쓰기</span></label>`,
  terms: ['normalOS', 'normalWS', 'NormalMatrix', 'normalize'],
  math: ['xform', 'inverse'],
  predict: {
    q: '월드 노멀을 색으로 칠한 매끈한 공을 제자리에서 돌리면 색이 바뀔까요?', o: ['바뀐다', '그대로다'], a: 1,
    why: '공은 돌려도 모양이 그대로라서 화면의 같은 자리에는 늘 같은 방향을 보는 면이 옵니다. 월드 노멀은 그 방향만 적은 값이고, 로컬 노멀의 색은 공에 붙어서 같이 돕니다.',
    to: { shape: 'ball', yaw: 0, sx: 1, nm: 'on', light: false, pic: 'ws' },
  },
  story: [
    { h: '저장된 노멀', t: `노멀은 표면이 바라보는 방향이고, 표면에 똑바로 꽂은 핀과 같습니다. {{normalOS}}는 그 방향을 물체 기준으로 적은 값입니다. X를 보는 면은 빨강, Y는 초록, Z는 파랑을 진하게 칠했습니다.`, to: { shape: 'box', yaw: 0, sx: 1, nm: 'on', light: false, pic: 'os' } },
    { h: '돌려 보기', t: `물체를 돌리면 로컬 노멀의 색은 물체에 붙어서 같이 돕니다. {{normalWS}}는 같은 방향을 월드 기준으로 적은 값입니다. 그래서 면이 지금 어디를 보는지에 따라 색이 바뀝니다.`, to: { yaw: 0, pic: 'ws' }, then: { yaw: 90 } },
    { h: '빛과 비교하려면', t: `빛의 방향은 월드 기준으로 적혀 있습니다. 상자를 돌리면 면이 빛에서 돌아서는데 normalOS의 숫자는 그대로입니다. 그래서 빛과 비교할 때는 normalWS를 씁니다.`, to: { yaw: 0, light: true, pic: 'os' }, then: { yaw: 120 } },
    { h: '한쪽으로 늘리면', t: `비스듬한 면을 가로로 2배 늘렸습니다. 노멀에도 위치와 똑같이 {{World}}를 곱하면 핀이 기울어집니다. 더 이상 표면에 똑바로 서 있지 않습니다.`, to: { shape: 'slope', yaw: 0, sx: 1, nm: 'off', light: false, pic: 'ws' }, then: { sx: 2 } },
    { h: '노멀 전용 행렬', t: `그래서 노멀에는 따로 만든 {{NormalMatrix}}를 곱합니다. 핀이 다시 표면에 똑바로 섭니다. 이 행렬은 World의 역행렬을 전치해서 만들고, 보통 엔진이 넘겨줍니다.`, to: { shape: 'slope', yaw: 0, sx: 2, nm: 'off', pic: 'ws' }, then: { nm: 'on' } },
  ],
  why: [
    ['노멀에 행렬을 따로 쓰는 이유', `노멀은 표면을 따라가는 방향이 아니라 표면에 수직인 방향입니다. 가로로 2배 늘리면 표면은 더 눕고, 노멀은 반대로 더 서야 합니다. World를 그대로 곱하면 노멀도 가로로 늘어나서 같이 누워 버립니다.`],
    ['World를 그대로 써도 되는 경우', `회전만 했거나 모든 방향을 같은 배율로 키웠다면 두 행렬로 옮긴 방향이 같습니다. 배율이 남아도 픽셀 셰이더의 normalize가 길이를 1로 맞춥니다.`],
    ['버텍스 셰이더에서 옮기는 이유', `꼭짓점은 보통 픽셀보다 적어서 행렬 곱을 적게 합니다. 삼각형 안쪽의 값은 GPU가 꼭짓점 세 개의 값을 섞어서 만들고, 섞으면 길이가 1보다 짧아지므로 픽셀 셰이더에서 다시 정규화합니다.`],
  ],
  uses: [
    ['밝기 계산', '빛의 방향과 비교해서 면이 얼마나 밝은지 구합니다.'],
    ['위를 보는 면 찾기', '언리얼에서는 노멀의 Z가 1에 가까운 면에만 눈이나 이끼를 칠합니다.'],
    ['노멀 확인', '노멀을 색으로 칠하면 뒤집힌 면이나 잘못 저장된 노멀을 눈으로 찾을 수 있습니다.'],
  ],
  mistakes: [
    'normalWS를 HLSL에 원래 있는 값이라고 생각합니다. 직접 만들어 넘긴 변수입니다.',
    '픽셀 셰이더에서 normalize를 빼먹습니다. 큰 삼각형의 가운데가 어두워집니다.',
    'N * 0.5 + 0.5를 거친 값으로 계산합니다. 눈으로 볼 때만 쓰는 값입니다.',
  ],
  missions: [
    { t: '상자를 90° 돌려 두 그림의 색이 달라지게 만들기', c: S => S.shape === 'box' && Math.abs(Math.abs(S.yaw) - 90) < 1.5 },
    { t: '공을 90° 넘게 돌려 예측과 비교하기', c: S => S.shape === 'ball' && Math.abs(S.yaw) >= 90 },
    { t: '빗면을 가로로 2배 늘리고 노멀 전용 행렬을 껐다 켜기', c: S => S.shape === 'slope' && S.sx > 1.95 && S.seen && S.nm === 'on' },
  ],
  // seen 은 늘린 빗면에서 전용 행렬을 꺼 본 적이 있는지이다
  state: { shape: 'box', yaw: 0, sx: 1, nm: 'on', light: false, seen: false, pos: SPOT.box[0].slice(), nor: SPOT.box[1].slice() },
  // pic 은 좁은 화면에서 먼저 보여 줄 그림이다
  apply(S, st) { if (st?.shape) spot(S); if (st?.pic) this.show?.(st.pic); },
  play: () => ({ ms: 6000, lin: true, at: (u, v) => ({ yaw: wrap(v.yaw + 360 * u) }) }),

  init(ch) {
    const S = ch.S, scene = new Scene(vs, fs, MESH); let view = null, focus = '';
    ch.ui = [
      seg('nm-shape', () => S.shape, x => { S.shape = x; S.seen = false; spot(S); ch.up(); }),
      rng('nm-yaw', () => Math.round(S.yaw), x => { S.yaw = x; ch.up(); }, x => x + '°'),
      rng('nm-sx', () => +S.sx.toFixed(2), x => { S.sx = x; if (x < 1.95) S.seen = false; ch.up(); }, x => fmt(x, 2) + '배'),
      () => { $('#nm-on').checked = S.nm === 'on'; },
    ];
    $('#nm-on').addEventListener('change', e => { S.nm = e.target.checked ? 'on' : 'off'; if (S.nm === 'off' && S.sx > 1.95) S.seen = true; ch.up(); });

    function draw(O, k) {
      const os = k === 'os', { W, M, N, T, P, real, lean } = values(S), R = world(S.yaw, 1), own = v => os ? dir(R, v) : v; // 로컬 그림의 축은 물체와 같이 돈다
      const dim = names => focus && !names.includes(focus) ? .22 : 1, only = (names, t) => dim(names) < 1 ? '' : t, tip = (d, l) => add(P, d, l), strong = focus ? 6 : 4;
      floor(O, 3, 1, -1);
      for (const [a, c, n] of [[[1, 0, 0], pal.xc, 'X'], [[0, 1, 0], pal.yc, 'Y'], [[0, 0, 1], pal.zc, 'Z']]) { const o = [0, 0, -1], e = add(o, own(a), 3.1); O.line(o, e, c, 2); O.text(e, n, c); }
      const el = scene.draw(O.w, O.h, S.shape, { World: W, NormalMatrix: os ? IDENTITY : M, ...camera(O) });
      if (el) O.c.drawImage(el, 0, 0, O.w, O.h);

      if (S.light) {
        O.arrow(P, tip(L, 1.7), alpha(pal.b, dim([])), 4, only([], '빛'));
        if (os && dot3(S.nor, real) < .999) { O.line(P, tip(S.nor, 1.5), alpha(pal.bad, dim([])), 3, [6, 5]); O.text(tip(S.nor, 1.5), only([], '월드로 읽은 normalOS'), pal.bad); }
      }
      if (!os && S.sx > 1.001 && S.shape !== 'box') {
        const ok = Math.abs(lean - 90) < .5; O.line(tip(T, -1.2), tip(T, 1.2), alpha(pal.ink, dim([])), 2);
        if (ok) O.path([tip(T, .22), add(tip(T, .22), N, .22), tip(N, .22)], alpha(pal.ink, dim([])), 2);
        O.text(tip(T, 1.2), only([], ok ? '수직' : `수직이 아님, ${fmt(lean, 0)}°`), ok ? pal.ok : pal.bad);
      }
      const mine = os ? ['normalOS'] : ['normalWS', 'N'], c = alpha(pal.a, dim(mine));
      O.arrow(P, tip(os ? own(S.nor) : N, 1.5), c, strong, only(mine, mine[0])); O.dot(P, c, 6);
    }
    if (watch(scene, $('.cmp'), still.src ?? still, () => ch.up())) {
      view = compare(draw, { dist: 6.6, yaw: -52, pitch: 24, pick(O, x, y) { const h = hit(O, x, y, MESH[S.shape], world(S.yaw, S.sx)); if (h) { S.pos = h.pos; S.nor = h.nor; ch.up(); } } });
    }
    ch.render = () => view?.render();
    ch.home = () => view?.home();
    ch.show = k => view?.show(k);
    ch.leave = () => scene.dispose();
    ch.now = n => n === 'normalOS' ? v3(S.nor) : n === 'normalWS' || n === 'N' ? v3(values(S).N) : '';
    ch.look = n => { focus = n; if (n) ch.show(n === 'normalOS' ? 'os' : 'ws'); view?.render(); };
    ch.calc = () => {
      const { N, lean } = values(S), color = n => n.map(x => x * .5 + .5), chip = n => `<div class="chip"><i style="background:rgb(${color(n).map(x => Math.round(x * 255))})"></i>칠한 색 ${v3(color(n))}</div>`, off = Math.abs(lean - 90) >= .5;
      return `<div>normalOS ${tag('OS')}</div><div class="big ca">${v3(S.nor)}</div>${chip(S.nor)}
        <div>normalWS ${tag('WS')}</div><div class="big ca">${v3(N)}</div>${chip(N)}
        ${S.light ? `<div>빛과 이루는 각</div><div>normalOS ${fmt(angle(S.nor, L), 0)}°, normalWS <b>${fmt(angle(N, L), 0)}°</b></div>` : ''}
        ${S.sx > 1.001 ? `<div>표면과 이루는 각 <b class="${off ? 'bad' : 'ok'}">${fmt(lean, 0)}°, ${off ? '수직이 아님' : '수직'}</b></div>` : ''}`;
    };
  },
  quiz: [
    () => ({ q: '상자를 90° 돌렸습니다. normalOS의 값은?', o: ['그대로다', '90° 돌아간 값이 된다', '0이 된다', '부호가 반대로 바뀐다'], a: 0, why: 'normalOS는 메시에 저장된 값이고 물체를 기준으로 잽니다. 물체를 돌리면 기준도 같이 돌아서 숫자가 바뀌지 않습니다.' }),
    () => ({ q: 'normalWS는 어디에서 만들까요?', o: ['버텍스 셰이더에서 계산해 넘긴다', '메시에 저장되어 있다', 'HLSL에 원래 있다', '텍스처에서 읽는다'], a: 0, why: '메시에 있는 것은 normalOS입니다. 버텍스 셰이더에서 행렬을 곱해 만들고 VSOutput에 담아 넘깁니다.' }),
    () => ({ q: '픽셀 셰이더에서 normalWS를 다시 normalize하는 이유는?', o: ['보간하면서 길이가 1보다 짧아져서', '월드 기준으로 바꾸려고', '음수를 없애려고', '색으로 보려고'], a: 0, why: '서로 다른 방향 두 개를 섞으면 가운데 값의 길이가 1보다 짧아집니다. 길이가 짧은 채로 밝기를 계산하면 어둡게 나옵니다.' }),
    () => ({ q: '한쪽으로만 늘린 물체의 노멀을 옮길 때 쓰는 행렬은?', o: ['World의 역행렬을 전치한 것', 'World', 'View와 Proj를 곱한 것', '단위행렬'], a: 0, why: 'World로 옮기면 노멀도 같이 늘어나 표면에 수직이 아니게 됩니다. 역행렬을 전치한 행렬로 옮기면 수직이 유지됩니다.' }),
    () => { const n = pick([-.8, -.6, -.4, -.2, .2, .4, .6, .8]); return { q: `노멀의 x 성분이 ${fmt(n, 1)}일 때 N * 0.5 + 0.5로 칠한 빨강 값은?`, n: n * .5 + .5, tol: .001, why: `${fmt(n, 1)} × 0.5 + 0.5 = ${fmt(n * .5 + .5, 2)}` }; },
    () => { const d = pick([0, 60, 90, 120, 180]); return { q: `normalOS가 (1, 0, 0)인 면이 있습니다. 물체를 Z축으로 ${d}° 돌리면 normalWS의 x 성분은?`, n: Math.cos(d / 360 * TAU), tol: .01, why: `X축을 보던 면이 ${d}° 돌아가므로 x 성분은 cos ${d}° = ${fmt(Math.cos(d / 360 * TAU), 2)}` }; },
    () => { const k = rnd(2, 4), l = Math.hypot(1, k); return { q: `노멀이 (0.71, 0.71)인 45° 빗면을 가로로 ${k}배 늘렸습니다. 올바른 노멀의 가로 성분은? 소수 둘째 자리까지 적습니다.`, n: 1 / l, tol: .011, why: `가로 성분을 ${k}로 나누면 (${fmt(H / k, 2)}, 0.71)이고, 길이를 1로 맞추면 (${fmt(1 / l, 2)}, ${fmt(k / l, 2)})` }; },
  ],
};
