// 그래프 아래의 재생 막대. 시간과 버튼만 다루고, 무엇을 움직일지는 src 가 정한다.
// src: { ms() 걸리는 시간, begin() 지금 값을 기억, frame(u) 0~1 위치를 그리기, restore() 기억한 값으로 되돌리기 }
import { $, clamp } from './engine.js';

let src = null, st = 'idle', u = 0, raf = 0, last = 0;

function paint() {
  $('#pgo').textContent = st === 'run' ? '멈춤' : '재생';
  $('#pre').disabled = st === 'idle';
  const p = $('#pos'); p.value = Math.round(u * 1000); p.style.setProperty('--p', `${u * 100}%`);
}
function tick(now) {
  if (st !== 'run') return;
  u = Math.min(1, u + clamp(now - last, 0, 100) / Math.max(100, src.ms())); last = now;
  if (u === 1) st = 'done';
  src.frame(u); paint();
  if (st === 'run') raf = requestAnimationFrame(tick);
}
const run = () => { cancelAnimationFrame(raf); st = 'run'; last = performance.now(); paint(); raf = requestAnimationFrame(tick); };

export const player = {
  /** idle 재생 전, run 재생 중, pause 멈춤, done 끝까지 재생함 */
  get state() { return st; },
  get u() { return u; },
  load(s) { cancelAnimationFrame(raf); src = s; st = 'idle'; u = 0; $('#play').hidden = !s; paint(); },
  show(on) { $('#play').hidden = !on; },
  /** 처음부터 재생 */
  start() { if (!src) return; if (st === 'idle') src.begin(); u = 0; run(); },
  toggle() {
    if (!src) return;
    if (st === 'run') { cancelAnimationFrame(raf); st = 'pause'; paint(); } else if (st === 'pause') run(); else this.start();
  },
  seek(x) { if (!src) return; if (st === 'idle') src.begin(); cancelAnimationFrame(raf); u = x; st = x >= 1 ? 'done' : 'pause'; src.frame(u); paint(); },
  /** 값을 바꾸려고 막대를 만지는 순간, 움직이던 값을 잠깐 목표로 돌려 놓는다 */
  hold() { if (st !== 'idle') src.hold?.(); },
  /** 멈춘 자리를 다시 그린다. 멈춘 동안 다른 값을 바꿨을 때 쓴다. */
  again() { src?.frame(u); },
  stop(back = true) { if (st === 'idle') return; cancelAnimationFrame(raf); st = 'idle'; u = 0; if (back) src.restore(); paint(); },
};

$('#pgo').addEventListener('click', () => player.toggle());
$('#pre').addEventListener('click', () => player.start());
$('#pos').addEventListener('input', e => player.seek(e.target.value / 1000));
