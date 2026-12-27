// 알고리즘 그림을 그리는 붓. 칸 하나를 1로 하는 좌표를 쓰고 y 는 아래로 커진다.
// 색의 뜻: a 지금 보는 것, b 바꾸는 것, r 끝난 것이나 찾은 것, bad 실패
import { Cv, pal, alpha, clamp, lp, smooth } from '../lab/engine.js';

export class Pad {
  constructor(el, draw) { this.cv = new Cv(el, () => draw(this)); el.style.cursor = 'default'; el.addEventListener('pointermove', () => { el.style.cursor = 'default'; }); }
  get c() { return this.cv.c; }
  fit(W, H) { const { w, h } = this.cv, m = Math.min(20, w * .035); this.s = Math.min((w - 2 * m) / W, (h - 2 * m) / H); this.ox = (w - this.s * W) / 2; this.oy = (h - this.s * H) / 2; }
  X(x) { return this.ox + x * this.s; } Y(y) { return this.oy + y * this.s; }
  at(px, py) { return [(px - this.ox) / this.s, (py - this.oy) / this.s]; }
  col(k) { return pal[k] ?? k; }
  /** 네모. on 은 색의 이름이고 없으면 비어 있는 칸처럼 그린다. */
  box(x, y, w, h, { on = '', fill, line, lw = 1.5, dash } = {}) {
    const c = this.c, X = this.X(x), Y = this.Y(y), W = w * this.s, H = h * this.s;
    c.fillStyle = fill ?? (on ? alpha(this.col(on), .3) : alpha(pal.ink, .06)); c.fillRect(X, Y, W, H);
    c.strokeStyle = line ?? (on ? this.col(on) : pal.grid2); c.lineWidth = on && !line ? Math.max(lw, 2) : lw; c.setLineDash(dash ?? []); c.strokeRect(X + .5, Y + .5, W - 1, H - 1); c.setLineDash([]);
  }
  /** 글자가 든 칸. 가로 여백을 조금 둔다. */
  cell(x, y, t, { w = 1, h = 1, gap = .05, dim, size = .4, ...o } = {}) {
    this.box(x + gap, y + gap, w - gap * 2, h - gap * 2, o);
    if (t !== '' && t !== undefined) this.text(x + w / 2, y + h / 2, t, { size, col: dim ? 'muted' : 'ink', max: w - gap * 3 });
  }
  /** 글자. size 는 칸 크기에 대한 비율이고 화면에서 11~22px 로 맞춘다. max 를 넘으면 줄인다. */
  text(x, y, t, { col = 'ink', size = .36, align = 'center', weight = 700, max = 0, halo = false } = {}) {
    const c = this.c; let px = clamp(this.s * size, 11, 22); const set = () => { c.font = `${weight} ${px}px ${pal.font}`; };
    set(); if (max) { const w = c.measureText(t).width; if (w > max * this.s) { px = Math.max(8, px * max * this.s / w); set(); } }
    c.textAlign = align; c.textBaseline = 'middle';
    if (halo) { c.lineWidth = 4; c.lineJoin = 'round'; c.strokeStyle = pal.halo; c.strokeText(t, this.X(x), this.Y(y)); }
    c.fillStyle = this.col(col); c.fillText(t, this.X(x), this.Y(y) + 1); c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  }
  line(pts, { col = 'ink', w = 2, dash, a = 1 } = {}) { const c = this.c; c.strokeStyle = alpha(this.col(col), a); c.lineWidth = w; c.lineJoin = 'round'; c.setLineDash(dash ?? []); c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(this.X(x), this.Y(y)) : c.moveTo(this.X(x), this.Y(y))); c.stroke(); c.setLineDash([]); }
  arrow(a, b, { col = 'ink', w = 2.5, dash } = {}) {
    const c = this.c, x0 = this.X(a[0]), y0 = this.Y(a[1]), x1 = this.X(b[0]), y1 = this.Y(b[1]), L = Math.hypot(x1 - x0, y1 - y0); if (L < 1) return;
    const g = Math.atan2(y1 - y0, x1 - x0), h = Math.min(12, L * .5); c.strokeStyle = c.fillStyle = this.col(col); c.lineWidth = w; c.setLineDash(dash ?? []);
    c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1 - Math.cos(g) * h * .7, y1 - Math.sin(g) * h * .7); c.stroke(); c.setLineDash([]);
    c.beginPath(); c.moveTo(x1, y1); for (const d of [-.42, .42]) c.lineTo(x1 - h * Math.cos(g + d), y1 - h * Math.sin(g + d)); c.closePath(); c.fill();
  }
  /** 칸을 가리키는 표시. 칸의 아래(dir 1)나 위(dir -1)에 이름과 화살표를 놓는다. */
  point(x, y, t, col = 'a', dir = 1) { this.arrow([x, y + .55 * dir], [x, y + .08 * dir], { col }); this.text(x, y + .8 * dir, t, { col, halo: true }); }
  dot(x, y, r = .18, { col = 'ink', ring = false, a = 1 } = {}) { const c = this.c; c.fillStyle = alpha(this.col(col), a); c.beginPath(); c.arc(this.X(x), this.Y(y), Math.max(2, r * this.s), 0, 7); c.fill(); if (ring) { c.strokeStyle = pal.halo; c.lineWidth = 2; c.stroke(); } }
  ring(x, y, r, { col = 'ink', w = 2, dash, fill } = {}) { const c = this.c; c.beginPath(); c.arc(this.X(x), this.Y(y), r * this.s, 0, 7); if (fill) { c.fillStyle = alpha(this.col(col), fill); c.fill(); } c.strokeStyle = this.col(col); c.lineWidth = w; c.setLineDash(dash ?? []); c.stroke(); c.setLineDash([]); }
}
/** 장면이 바뀌기 직전에만 움직이게 한다. 앞의 절반은 멈춰 있다. */
export const glide = t => smooth((t - .45) / .55);
export { alpha, clamp, lp, pal };
