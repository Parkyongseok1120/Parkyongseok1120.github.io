// 예제 하나를 장 파일의 모양으로 만든다. 예제마다 다른 것은 셰이더, 막대, 단계뿐이라서 나머지를 여기에 모았다.
import { $, pal, dot3, hyp, seg, rng, segHTML, rngHTML, fmt } from '../lab/engine.js';
import { add, floor, norm, scale } from '../lab/math3.js';
import { Scene, camera, watch } from '../lab/gl.js';
import { compare, compareHTML } from '../lab/compare.js';
import { world, normalMatrix, hit, point } from './mesh.js';
import { light, spotOf } from './spot.js';

/** 그림을 그릴 수 없는 브라우저에서 대신 보여 줄 사진. still/<id>.webp */
const STILL = import.meta.glob('./still/*.webp', { eager: true, import: 'default' });

export { light };
/** 빛이 처음 보는 방향의 반대쪽, 곧 물체 뒤에 있는지 */
export const behind = S => Math.abs(((S.around - 52 + 540) % 360) - 180) >= 120;
/** 테마의 글자색을 셰이더에 넘길 0~1 값으로 바꾼다. */
export const ink = () => pal.ink.match(/[\d.]+/g).slice(0, 3).map(x => x / 255);
/** 색 견본. c 는 0~1 세 개이다. */
export const chip = (c, t) => `<div class="chip"><i style="background:rgb(${c.map(x => Math.round(Math.min(1, Math.max(0, x)) * 255))})"></i>${t}</div>`;
/** 빛을 한 바퀴 돌리는 재생 */
export const turnLight = () => ({ ms: 6000, lin: true, at: (u, v) => ({ around: ((v.around + 360 * u + 180) % 360 + 360) % 360 - 180 }) });

/**
 * pics     [[이름, 제목]] 한 장이나 두 장
 * shapes   [[이름, 글자, 모양]] 하나뿐이면 고르는 단추가 나오지 않는다
 * extra    { 이름: 모양 } 단추에는 없고 passes 의 mesh 가 고르는 모양
 * params   [[이름, 글자, 최소, 최대, 간격, 단위]] 막대. around(빛 방향)가 있으면 그림에 빛의 위치를 표시한다
 * choices  [[이름, 글자, [[값, 글자]]]] 여럿 가운데 하나를 고르는 단추. 값은 글자로 적는다('0', '1')
 * checks   [[이름, 글자]] 켜고 끄는 칸. 값은 'on' 이나 'off'
 * passes   [{ vs, fs, on(S, 그림), mesh(S), cull, blend(S), u(S, 그림) }] 차례로 겹쳐 그린다. mesh 가 없으면 고른 모양이고, u 는 이 차례에만 쓰는 유니폼이다
 * uniforms (S, 그림) 유니폼. 행렬과 CameraPos, LightDir, ViewSize 는 따로 넣지 않아도 된다
 * images   { 이름: 캔버스를 만드는 함수 } 셰이더가 읽을 텍스처
 * mark     (O, S, 그림) 그림 위에 글자나 점을 겹쳐 그린다
 * view     { dist, yaw, pitch }, ground 는 바닥 격자의 높이나 (S, 그림) 함수. null 이면 그리지 않는다
 * pick     (S, u, v) 그림을 누른 자리의 UV 를 받아 값을 바꾼다. 납작한 판에만 쓴다. pickOn 은 고른 모양 대신 누를 모양의 이름이다
 * spots    { 모양: { pos, nor } } 픽셀을 눌러 색을 계산하는 장. 처음에 고를 자리를 모양마다 적는다. 누른 자리는 S.spot, 화면에서 읽은 색은 ch.seen, 카메라의 위치는 S.eye 에 있다. work 의 show 는 풀이를 펴 두었을 때 그릴 화살표(N, LightDir, H)이다
 * tap      (S, O, x, y) 물체가 아니라 그림의 자리를 누를 때 쓴다. 바꾼 것이 없으면 false 를 돌려준다. hint 는 그림 아래의 안내 글이다
 * state    물체는 yaw(회전), sx(가로로 늘리기), tilt(X축으로 기울이기), my(Y로 옮기기)로 놓는다
 * calc(S)  "계산 과정"에 쓸 글. now(S) 는 이름 풀이의 "지금 값" { 이름: 글자 }
 */
export function example({ id, pics, shapes, extra = {}, params, choices = [], checks = [], passes, uniforms, images = {}, mark, view: cam, ground = -1.25, calc, now, play = turnLight, pick, pickOn, spots, tap, hint, state, ...rest }) {
  const el = k => `${id}-${k}`, MESH = { ...Object.fromEntries(shapes.map(([k, , m]) => [k, m])), ...extra }, lamp = params.some(([k]) => k === 'around');
  return {
    id, ...rest,
    tip: hint ?? (pick ? '그림을 누르면 살펴볼 자리가 바뀌고, 끌면 보는 방향이 바뀝니다' : '끌면 보는 방향이 바뀌고, 휠을 굴리면 가까워집니다'),
    viz: compareHTML(pics),
    bar: shapes.length > 1 ? segHTML(el('shape'), shapes) : '',
    controls: choices.map(([k, t, list]) => `<p>${t}</p>${segHTML(el(k), list)}`).join('') + params.map(([k, t, a, b, s]) => rngHTML(el(k), t, a, b, s)).join('') + checks.map(([k, t]) => `<label class="check"><input type="checkbox" id="${el(k)}"><span>${t}</span></label>`).join(''),
    state: { shape: shapes[0][0], yaw: 0, sx: 1, tilt: 0, my: 0, around: 35, up: 40, ...state },
    play,
    apply(S, st) { if (st?.pic) this.show?.(st.pic); },
    init(ch) {
      const S = ch.S, img = Object.fromEntries(Object.entries(images).map(([k, f]) => [k, f()])), scenes = ch.scenes = passes.map(p => new Scene(p.vs, p.fs, MESH, img)); let view = null, dist = 0;
      ch.ui = [
        ...shapes.length > 1 ? [seg(el('shape'), () => S.shape, x => { S.shape = x; ch.up(); })] : [],
        ...choices.map(([k]) => seg(el(k), () => S[k], x => { S[k] = x; ch.up(); })),
        ...params.map(([k, , , , s, u = '']) => rng(el(k), () => +S[k].toFixed(3), x => { S[k] = x; ch.up(); }, x => fmt(x, s < .01 ? 3 : 2) + u)),
        ...checks.map(([k]) => () => { $('#' + el(k)).checked = S[k] === 'on'; }),
      ];
      checks.forEach(([k]) => $('#' + el(k)).addEventListener('change', e => { S[k] = e.target.checked ? 'on' : 'off'; ch.up(); }));
      /** 펴 둔 풀이에서 그릴 화살표 */
      const ways = () => ch.wk ? rest.work.find(x => x.id === ch.wk.id).show ?? ['LightDir', 'N'] : [];
      function draw(O, k) {
        const W = world(S.yaw, S.sx, S.tilt, S.my), px = Math.min(2, devicePixelRatio || 1), L = light(S.around, S.up), p = O.cam.pos, eye = [p[0], -p[1], p[2]], front = dot3(L, eye) > 0;
        const u = { World: W, NormalMatrix: normalMatrix(W), CameraPos: eye, LightDir: L, ViewSize: [Math.round(O.w * px), Math.round(O.h * px)], ...camera(O), ...uniforms(S, k) }; ch.u = u;
        const sun = () => { const e = scale(L, 2.05); O.line(scale(L, 1.6), e, pal.b, 3, [5, 5]); O.dot(e, pal.b, 7); if (!(spots && k === pics.at(-1)[0] && ways().includes('LightDir'))) O.text(e, '빛', pal.b); }; // LightDir 이라고 적은 화살표와 글자가 겹치지 않게 한다
        const g = typeof ground === 'function' ? ground(S, k) : ground; if (g !== null) floor(O, 3, 1, g);
        if (lamp && !front) sun(); // 물체 뒤에 있으면 먼저 그려서 가려지게 한다
        let out = null;
        passes.forEach((q, i) => { if (!q.on || q.on(S, k)) out = scenes[i].draw(O.w, O.h, q.mesh?.(S) ?? S.shape, q.u ? { ...u, ...q.u(S, k) } : u, { over: !!out, cull: q.cull, blend: q.blend?.(S) }) ?? out; });
        if (out) O.c.drawImage(out, 0, 0, O.w, O.h);
        if (spots) mine(O, S, k, W, out);
        if (lamp && front) sun();
        mark?.(O, S, k);
      }
      /** 고른 픽셀을 표시하고 그 색을 읽는다. 풀이를 펴 두면 두 방향의 화살표도 그린다. */
      function mine(O, S, k, W, out) {
        const p0 = O.cam.pos, eye = [p0[0], -p0[1], p0[2]], turned = k === pics.at(-1)[0] && String(S.eye) !== String(eye); if (turned) S.eye = eye;
        if (!ch.wk && S.spot?.shape !== S.shape) return;
        const { pos, nor } = spotOf(S, spots), p = O.pt(pos), h = p && hit(O, ...p, MESH[S.shape], W), near = h && hyp(...add(point(W, h.pos), pos, -1)) < .05;
        if (k === pics.at(-1)[0]) {
          const c = near && out ? scenes.at(-1).read(p[0] / O.w, p[1] / O.h) : null, was = String(ch.seen); ch.seen = c?.[3] === 255 ? c.slice(0, 3) : null;
          if (turned || String(ch.seen) !== was) ch.resync?.();
          if (near && ch.wk) {
            const L = light(S.around, S.up), way = { LightDir: [L, pal.b], N: [nor, pal.a], H: [norm(add(L, norm(add(eye, pos, -1)))), pal.ink] };
            for (const n of ways()) O.arrow(pos, add(pos, way[n][0], .75), way[n][1], 4, n);
          }
        }
        if (near) O.dot(pos, pal.r, 6);
      }
      const press = (O, x, y) => {
        if (spots) {
          const d = Math.min(2, devicePixelRatio || 1), mid = (a, size) => { const n = Math.round(size * d); return (Math.floor(a / size * n) + .5) / n * size; }; // 셰이더는 픽셀의 한가운데에서 계산한다
          const h = !ch.wk?.solving && hit(O, mid(x, O.w), mid(y, O.h), MESH[S.shape], world(S.yaw, S.sx, S.tilt, S.my)); if (!h) return;
          ch.hand(); S.spot = { shape: S.shape, ...h }; if (!ch.wk) ch.openWork((rest.work.find(x => x.id === 'pixel') ?? rest.work[0]).id); ch.up(); return;
        }
        if (tap) { if (tap(S, O, x, y) !== false) { ch.hand(); ch.up(); } return; }
        const m = MESH[pickOn ?? S.shape], h = hit(O, x, y, m, world(S.yaw, S.sx, S.tilt, S.my)); if (!h) return;
        const uv = [1, 2].map(i => +(.5 - h.pos[i] / 2 / Math.max(...m.pos.filter((_, k) => k % 3 === i))).toFixed(2)); ch.hand(); pick(S, ...uv); ch.up();
      };
      if (watch(scenes.find(s => s.error) ?? scenes.at(-1), $('.cmp'), STILL[`./still/${id}.webp`]?.src, () => ch.up())) view = compare(draw, pick || tap || spots ? { ...cam, pick: press } : cam);
      ch.render = () => { if (S.dist && S.dist !== dist) view?.dist(dist = S.dist); view?.render(); };
      ch.home = () => { dist = 0; view?.home(); };
      ch.show = k => view?.show(k); ch.look = eye => view?.look(eye);
      ch.leave = () => scenes.forEach(s => s.dispose());
      ch.now = n => now?.(S)[n] ?? '';
      ch.calc = () => calc(S);
    },
  };
}
