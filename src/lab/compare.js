// 비교 화면. 같은 물체를 두 그림에 나란히 그린다. 보는 방향은 둘이 같이 움직이고, 칸이 좁으면 하나씩 바꿔 가며 보여 준다.
import { $$, Orbit } from './engine.js';

/** 공간 이름표. 색은 글자색 그대로 쓴다. */
export const tag = s => s ? `<i class="sp">${s}</i>` : '';

/** pics 는 [[이름, 제목, 공간]] 이다. 공간은 없어도 된다. 좁은 화면에서는 마지막 그림을 먼저 보여 준다. */
export const compareHTML = pics => `<div class="cmp" data-on="${pics.at(-1)[0]}"><div class="seg cmpt">${pics.map(([k, t, s]) => `<button data-pic="${k}">${t} ${tag(s)}</button>`).join('')}</div>${pics.map(([k, t, s]) => `<figure data-p="${k}"><canvas role="img" aria-label="${t}"></canvas><figcaption>${t} ${tag(s)}</figcaption></figure>`).join('')}</div>`;

/** 그림마다 Orbit 을 만들어 묶는다. draw(O, 이름) 이 한 장을 그리고, pick(O, x, y) 은 끌지 않고 눌렀을 때 부른다. */
export function compare(draw, { dist, yaw, pitch, pick }) {
  const root = document.querySelector('.cmp');
  const list = $$('.cmp figure').map(f => {
    const el = f.querySelector('canvas'), O = new Orbit(el, () => draw(O, f.dataset.p), dist, true); let down = null;
    Object.assign(O, { yaw, pitch, one: O.render });
    el.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
    el.addEventListener('pointerup', e => {
      if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 5) { const r = el.getBoundingClientRect(); pick?.(O, e.clientX - r.left, e.clientY - r.top); }
      down = null;
    });
    return O;
  });
  // 한쪽을 돌리면 다른 쪽도 같은 방향에서 본다
  for (const O of list) O.render = () => list.forEach(P => { Object.assign(P, { yaw: O.yaw, pitch: O.pitch, dist: O.dist }); P.one(); });
  const show = k => { root.dataset.on = k; root.querySelectorAll('[data-pic]').forEach(b => b.setAttribute('aria-pressed', b.dataset.pic === k)); $$('.cmp figure').forEach(f => f.classList.toggle('on', f.dataset.p === k)); };
  root.querySelectorAll('[data-pic]').forEach(b => b.addEventListener('click', () => show(b.dataset.pic)));
  show(root.dataset.on);
  return {
    show,
    render() { list.forEach(O => { O.w ? O.one() : O.resize(); }); },
    /** 카메라 거리를 바꾼다. 휠로 바꾼 거리는 다음에 다시 부를 때까지 남는다. */
    dist(d) { list.forEach(O => { O.dist = d; }); },
    /** 카메라를 eye 로 옮긴다. eye 는 셰이더의 CameraPos 와 같은 좌표이다. */
    look(eye) { const d = Math.hypot(...eye), deg = 180 / Math.PI; list.forEach(O => Object.assign(O, { dist: d, pitch: Math.asin(eye[2] / d) * deg, yaw: Math.atan2(-eye[1], eye[0]) * deg })); },
    home() { list.forEach(O => Object.assign(O, { yaw, pitch, dist })); },
  };
}
