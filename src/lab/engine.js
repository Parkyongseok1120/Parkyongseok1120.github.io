// Visual GameMath 그래프 엔진. 2D는 Cv + View, 3D는 Orbit 을 쓴다.
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const D2R = Math.PI / 180, TAU = Math.PI * 2;
const fmt = (v, d = 3) => { if (!isFinite(v)) return Math.abs(v) === Infinity ? '∞' : '-'; const r = +v.toFixed(d); return (Object.is(r, -0) ? 0 : r).toString(); };
const PN = (v, d = 3) => v < 0 ? `(${fmt(v, d)})` : fmt(v, d);
/** 식의 한 항. 계수가 1이면 숫자를 빼고, 0이면 항을 쓰지 않는다. */
const term = (n, s = '', first = false) => !n ? '' : (n < 0 ? first ? '−' : ' − ' : first ? '' : ' + ') + (s && Math.abs(n) === 1 ? '' : Math.abs(n)) + s;
const won = v => Math.round(v).toLocaleString('ko-KR');
const num = (v, d = 1) => (+v.toFixed(d)).toLocaleString('ko-KR', { maximumFractionDigits: d });
const hyp = (...a) => Math.hypot(...a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lp = (a, b, t) => a + (b - a) * t;
/** 천천히 출발해 천천히 멈추는 진행률. 0과 1을 벗어난 값은 잘라 낸다. */
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
/** a 의 방향에서 출발해 b 까지 도는 벡터. 한쪽의 크기가 0이거나 나란하면 b 의 길이만 키운다. */
const swing = (a, b, t) => {
  const la = hyp(...a), lb = hyp(...b), w = la && lb ? Math.acos(clamp(a.reduce((s, x, i) => s + x * b[i], 0) / la / lb, -1, 1)) : 0, s = Math.sin(w);
  return s < 1e-4 ? b.map(x => x * t) : b.map((x, i) => (Math.sin((1 - t) * w) * a[i] / la + Math.sin(t * w) * x / lb) / s * lb);
};
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const pal = { font: 'sans-serif' };
const PKEYS = ['ink', 'muted', 'grid', 'grid2', 'a', 'b', 'r', 'xc', 'yc', 'zc', 'ok', 'bad', 'halo'];
// 빌드가 rgba() 를 #fff3 같은 짧은 표기로 줄이므로, 표기를 직접 풀지 않고 브라우저가 읽은 값을 쓴다
const probe = document.createElement('canvas').getContext('2d');
const toRgb = v => { probe.fillStyle = '#000'; probe.fillStyle = v; const c = probe.fillStyle; if (!c.startsWith('#')) return c; const n = parseInt(c.slice(1), 16); return `rgb(${n >> 16},${n >> 8 & 255},${n & 255})`; };
// 그래프 색은 테마의 CSS 변수를 그대로 읽는다. 테마가 바뀔 때만 다시 읽는다.
function readPal() { const c = getComputedStyle(document.body); for (const k of PKEYS) pal[k] = toRgb(c.getPropertyValue('--' + k).trim()); pal.font = c.fontFamily; }
const alpha = (c, a) => c.startsWith('rgb(') ? c.replace('rgb(', 'rgba(').replace(')', `,${a})`) : c;
/** 브라우저에 저장하는 값. 진도는 페이지마다 key 로 나누고, 테마와 밝기는 모든 페이지가 같이 쓴다. */
const store = {
  key: 'vgm-',
  /** 저장할 수 있는 브라우저인지 */
  get ok() { try { localStorage.setItem('vgm-ok', '1'); localStorage.removeItem('vgm-ok'); return true; } catch { return false; } },
  at(k) { return (k === 'theme' || k === 'mode' ? 'vgm-' : store.key) + k; },
  get(k, d) { try { const v = localStorage.getItem(store.at(k)); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(store.at(k), JSON.stringify(v)); } catch { } },
};
const niceStep = raw => { const p = 10 ** Math.floor(Math.log10(raw)), m = raw / p; return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p; };
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// 트윈: 이야기 단계에서 값이 부드럽게 바뀌게 함
let tweenId = 0;
function tween(obj, to, ms, onStep) {
  const id = ++tweenId, from = {}; for (const k in to) from[k] = obj[k];
  if (reduce.matches || !ms) { Object.assign(obj, to); onStep(); return; }
  const t0 = performance.now();
  const step = now => {
    if (id !== tweenId) return;
    const u = Math.min(1, (now - t0) / ms), e = u < .5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2;
    for (const k in to) obj[k] = from[k] + (to[k] - from[k]) * e;
    onStep(); if (u < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
const stopTween = () => tweenId++;

// ---------- 캔버스 + 뷰 ----------
class Cv {
  constructor(el, draw) {
    this.el = el; this.c = el.getContext('2d'); this.draw = draw; this.handles = []; this.drag = null;
    el.addEventListener('pointerdown', e => {
      const [px, py] = this.pos(e); let best = null, bd = 22;
      for (const h of this.handles) { const p = h.get(); if (!p) continue; const v = h.v; const d = hyp(v.X(p[0]) - px, v.Y(p[1]) - py); if (d < bd) { bd = d; best = h; } }
      if (best) { this.drag = best; stopTween(); el.setPointerCapture(e.pointerId); e.preventDefault(); }
    });
    el.addEventListener('pointermove', e => {
      const [px, py] = this.pos(e);
      if (this.drag) { const h = this.drag; let [x, y] = h.v.inv(px, py); const s = h.snap ?? 0.5; if (s && !e.shiftKey) { x = Math.round(x / s) * s; y = Math.round(y / s) * s; } h.set(x, y); return; }
      const near = this.handles.some(h => { const p = h.get(); return p && hyp(h.v.X(p[0]) - px, h.v.Y(p[1]) - py) < 22; });
      el.style.cursor = near ? 'grab' : 'crosshair';
    });
    const end = e => { this.drag = null; if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId); };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
    new ResizeObserver(() => this.resize()).observe(el);
  }
  pos(e) { const r = this.el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  resize() { const r = this.el.getBoundingClientRect(); if (!r.width) return; const d = devicePixelRatio || 1; this.w = r.width; this.h = r.height; this.el.width = Math.round(r.width * d); this.el.height = Math.round(r.height * d); this.c.setTransform(d, 0, 0, d, 0, 0); this.render(); }
  render() { if (!this.w) return; const c = this.c; c.clearRect(0, 0, this.w, this.h); this.draw(this); }
}
class View {
  constructor(cv, rect, b, equal = true) { Object.assign(this, { cv, rect, b, equal }); }
  get c() { return this.cv.c; }
  fit(b) {
    if (b) this.b = b; const [rx, ry, rw, rh] = this.rect(this.cv.w, this.cv.h); this.r = [rx, ry, rw, rh]; const [x0, x1, y0, y1] = this.b;
    if (this.equal) { const s = Math.min(rw / (x1 - x0), rh / (y1 - y0)); this.sx = this.sy = s; this.ox = rx + (rw - s * (x1 - x0)) / 2 - s * x0; this.oy = ry + (rh + s * (y1 - y0)) / 2 + s * y0; }
    else { this.sx = rw / (x1 - x0); this.sy = rh / (y1 - y0); this.ox = rx - this.sx * x0; this.oy = ry + rh + this.sy * y0; }
    return this;
  }
  X(x) { return this.ox + x * this.sx; } Y(y) { return this.oy - y * this.sy; }
  inv(px, py) { return [(px - this.ox) / this.sx, (this.oy - py) / this.sy]; }
  ext() { const [rx, ry, rw, rh] = this.r, [a, b] = this.inv(rx, ry + rh), [c, d] = this.inv(rx + rw, ry); return [a, c, b, d]; }
  clip(fn) { const c = this.c, [rx, ry, rw, rh] = this.r; c.save(); c.beginPath(); c.rect(rx, ry, rw, rh); c.clip(); fn(); c.restore(); }
  grid({ xPi = false, labels = true, xl = 'x', yl = 'y' } = {}) {
    const c = this.c, [x0, x1, y0, y1] = this.ext(), [rx, ry, rw, rh] = this.r;
    const sx = xPi ? Math.PI / 2 : niceStep((x1 - x0) / 10), sy = niceStep((y1 - y0) / 8);
    c.lineWidth = 1;
    for (let i = Math.ceil(x0 / sx); i <= x1 / sx; i++) { c.strokeStyle = i % 5 && !xPi ? pal.grid : pal.grid2; c.beginPath(); c.moveTo(this.X(i * sx), ry); c.lineTo(this.X(i * sx), ry + rh); c.stroke(); }
    for (let j = Math.ceil(y0 / sy); j <= y1 / sy; j++) { c.strokeStyle = j % 5 ? pal.grid : pal.grid2; c.beginPath(); c.moveTo(rx, this.Y(j * sy)); c.lineTo(rx + rw, this.Y(j * sy)); c.stroke(); }
    c.strokeStyle = pal.muted; c.lineWidth = 1.5; c.beginPath();
    const ax = clamp(this.Y(0), ry, ry + rh), ay = clamp(this.X(0), rx, rx + rw);
    c.moveTo(rx, ax); c.lineTo(rx + rw, ax); c.moveTo(ay, ry); c.lineTo(ay, ry + rh); c.stroke();
    if (!labels) return;
    c.fillStyle = pal.muted; c.font = `12px ${pal.font}`;
    const pil = k => ({ 1: 'π/2', 2: 'π', 3: '3π/2', 4: '2π', 5: '5π/2', 6: '3π', 7: '7π/2', 8: '4π' })[k] ?? '';
    for (let i = Math.ceil(x0 / sx); i <= x1 / sx; i++) if (i) { const t = xPi ? pil(i) : fmt(i * sx); const tw = t ? c.measureText(t).width : 0, px = this.X(i * sx) - 6; if (t && px > rx + 2 && px + tw < rx + rw - 2) c.fillText(t, px, Math.min(ax + 14, ry + rh - 3)); }
    for (let j = Math.ceil(y0 / sy); j <= y1 / sy; j++) if (j && this.Y(j * sy) > ry + 24 && this.Y(j * sy) < ry + rh - 8) c.fillText(fmt(j * sy), clamp(ay + 5, rx + 3, rx + rw - 34), this.Y(j * sy) + 4);
    c.fillText(xl, rx + rw - c.measureText(xl).width - 6, clamp(ax - 6, ry + 14, ry + rh - 6)); c.fillText(yl, ay + 6 + c.measureText(yl).width > rx + rw - 4 ? ay - 6 - c.measureText(yl).width : ay + 6, ry + 14);
  }
  line(a, b, col, w = 2, dash) { const c = this.c; c.strokeStyle = col; c.lineWidth = w; c.setLineDash(dash || []); c.beginPath(); c.moveTo(this.X(a[0]), this.Y(a[1])); c.lineTo(this.X(b[0]), this.Y(b[1])); c.stroke(); c.setLineDash([]); }
  arrow(a, b, col, w = 3, label) {
    const c = this.c, x0 = this.X(a[0]), y0 = this.Y(a[1]), x1 = this.X(b[0]), y1 = this.Y(b[1]), L = hyp(x1 - x0, y1 - y0); if (L < 1) return;
    const g = Math.atan2(y1 - y0, x1 - x0), hd = Math.min(13, L * .45);
    c.strokeStyle = col; c.fillStyle = col; c.lineWidth = w; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1 - Math.cos(g) * hd * .6, y1 - Math.sin(g) * hd * .6); c.stroke();
    c.beginPath(); c.moveTo(x1, y1); c.lineTo(x1 - hd * Math.cos(g - .42), y1 - hd * Math.sin(g - .42)); c.lineTo(x1 - hd * Math.cos(g + .42), y1 - hd * Math.sin(g + .42)); c.closePath(); c.fill();
    if (label) this.text(b, label, col);
  }
  text(p, t, col, dx = 7, dy = -7, size = 14, align = 'left') {
    const c = this.c; c.font = `700 ${size}px ${pal.font}`; c.textAlign = align;
    const [bx, by, bw, bh] = this.r, tw = c.measureText(t).width, X = this.X(p[0]), Y = this.Y(p[1]);
    // 화면 안에 있는 점의 이름표가 가장자리에서 잘리지 않게 안쪽으로 민다
    if (X > bx - 20 && X < bx + bw + 20) { const k = align === 'center' ? tw / 2 : align === 'right' ? tw : 0; dx = clamp(X + dx, bx + 6 + k, bx + bw - tw + k - 8) - X; }
    if (Y > by - 20 && Y < by + bh + 20) dy = clamp(Y + dy, by + size + 4, by + bh - 6) - Y;
    c.lineWidth = 4; c.lineJoin = 'round'; c.strokeStyle = pal.halo; c.strokeText(t, X + dx, Y + dy);
    c.fillStyle = col; c.fillText(t, X + dx, Y + dy); c.textAlign = 'left';
  }
  dot(p, col, r = 6, ring = true) { const c = this.c; c.fillStyle = col; c.beginPath(); c.arc(this.X(p[0]), this.Y(p[1]), r, 0, 7); c.fill(); if (ring) { c.strokeStyle = pal.halo; c.lineWidth = 2; c.stroke(); } }
  poly(pts, fill, stroke, w = 2, dash) { const c = this.c; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(this.X(p[0]), this.Y(p[1])) : c.moveTo(this.X(p[0]), this.Y(p[1]))); c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = w; c.setLineDash(dash || []); c.stroke(); c.setLineDash([]); } }
  curve(f, col, w = 3, xa, xb, dash) {
    const [x0, x1] = this.ext(), a = xa ?? x0, b = xb ?? x1, n = 400, c = this.c; c.strokeStyle = col; c.lineWidth = w; c.setLineDash(dash || []); c.beginPath(); let pen = false;
    const [, , y0, y1] = this.ext(), lim = (y1 - y0) * 4;
    for (let i = 0; i <= n; i++) { const x = a + (b - a) * i / n, y = f(x); if (!isFinite(y) || Math.abs(y) > Math.abs(y0) + Math.abs(y1) + lim) { pen = false; continue; } pen ? c.lineTo(this.X(x), this.Y(y)) : c.moveTo(this.X(x), this.Y(y)); pen = true; }
    c.stroke(); c.setLineDash([]);
  }
  label(t, col = pal.muted) { const c = this.c, [rx, ry] = this.r; c.font = `700 13px ${pal.font}`; c.fillStyle = col; const ax = this.X(0); c.fillText(t, ax > rx - 4 && ax < rx + 40 ? ax + 44 : rx + 10, ry + 18); }
}
function clipRect(p, q, w, h) {
  const m = 40, dx = q[0] - p[0], dy = q[1] - p[1]; let t0 = 0, t1 = 1;
  for (const [pe, qe] of [[-dx, p[0] + m], [dx, w + m - p[0]], [-dy, p[1] + m], [dy, h + m - p[1]]]) {
    if (pe === 0) { if (qe < 0) return null; continue; }
    const t = qe / pe; if (pe < 0) { if (t > t1) return null; if (t > t0) t0 = t; } else { if (t < t0) return null; if (t < t1) t1 = t; }
  }
  return [[p[0] + dx * t0, p[1] + dy * t0], [p[0] + dx * t1, p[1] + dy * t1]];
}
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
class Orbit {
  constructor(el, draw, dist, lh = false) {
    this.lh = lh; this.el = el; this.c = el.getContext('2d'); this.draw = draw; this.yaw = -58; this.pitch = 24; this.dist = dist; this.d0 = dist;
    let drag = false, lx = 0, ly = 0;
    el.addEventListener('pointerdown', e => { drag = true; lx = e.clientX; ly = e.clientY; el.setPointerCapture(e.pointerId); el.style.cursor = 'grabbing'; });
    el.addEventListener('pointermove', e => { if (!drag) return; this.yaw -= (e.clientX - lx) * .4; this.pitch = clamp(this.pitch + (e.clientY - ly) * .4, -89, 89); lx = e.clientX; ly = e.clientY; this.render(); });
    const end = e => { drag = false; el.style.cursor = 'grab'; if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId); };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
    el.addEventListener('wheel', e => { e.preventDefault(); this.dist = clamp(this.dist * Math.exp(e.deltaY * .0015), this.d0 * .25, this.d0 * 5); this.render(); }, { passive: false });
    new ResizeObserver(() => this.resize()).observe(el);
  }
  resize() { const r = this.el.getBoundingClientRect(); if (!r.width) return; const d = devicePixelRatio || 1; this.w = r.width; this.h = r.height; this.el.width = Math.round(r.width * d); this.el.height = Math.round(r.height * d); this.c.setTransform(d, 0, 0, d, 0, 0); this.f = Math.min(this.w, this.h) * 1.15; this.render(); }
  render() {
    if (!this.w) return;
    const y = this.yaw * D2R, p = this.pitch * D2R, pos = [this.dist * Math.cos(p) * Math.cos(y), this.dist * Math.cos(p) * Math.sin(y), this.dist * Math.sin(p)];
    const n = v => { const l = hyp(...v); return v.map(c => c / l); }, fwd = n(pos.map(c => -c)), right = n(cross3(fwd, [0, 0, 1]));
    this.cam = { pos, fwd, right, up: cross3(right, fwd) };
    const c = this.c; c.clearRect(0, 0, this.w, this.h); this.draw(this);
  }
  toCam(p) { const d = [p[0] - this.cam.pos[0], (this.lh ? -p[1] : p[1]) - this.cam.pos[1], p[2] - this.cam.pos[2]]; return [dot3(d, this.cam.right), dot3(d, this.cam.up), dot3(d, this.cam.fwd)]; }
  scr(c) { return [this.w / 2 + this.f * c[0] / c[2], this.h / 2 - this.f * c[1] / c[2]]; }
  pt(p) { const c = this.toCam(p); return c[2] > .05 ? this.scr(c) : null; }
  seg(a, b) { let ca = this.toCam(a), cb = this.toCam(b); const N = .05; if (ca[2] < N && cb[2] < N) return null; if (ca[2] < N || cb[2] < N) { const t = (N - ca[2]) / (cb[2] - ca[2]), h = [ca[0] + (cb[0] - ca[0]) * t, ca[1] + (cb[1] - ca[1]) * t, N]; if (ca[2] < N) ca = h; else cb = h; } return clipRect(this.scr(ca), this.scr(cb), this.w, this.h); }
  line(a, b, col, w = 2, dash) { const s = this.seg(a, b); if (!s) return; const c = this.c; c.strokeStyle = col; c.lineWidth = w; c.setLineDash(dash || []); c.beginPath(); c.moveTo(...s[0]); c.lineTo(...s[1]); c.stroke(); c.setLineDash([]); }
  lines(segs, col, w = 1) { const c = this.c; c.strokeStyle = col; c.lineWidth = w; c.beginPath(); for (const [a, b] of segs) { const s = this.seg(a, b); if (!s) continue; c.moveTo(...s[0]); c.lineTo(...s[1]); } c.stroke(); }
  text(p, t, col) { const s = this.pt(p); if (!s || !t) return; const c = this.c; c.font = `700 14px ${pal.font}`; const x = clamp(s[0] + 8, 6, Math.max(6, this.w - c.measureText(t).width - 8)), y = clamp(s[1] - 8, 18, this.h - 8); c.lineWidth = 4; c.lineJoin = 'round'; c.strokeStyle = pal.halo; c.strokeText(t, x, y); c.fillStyle = col; c.fillText(t, x, y); }
  axes(L) { this.line([0, 0, 0], [L, 0, 0], pal.xc, 2); this.line([0, 0, 0], [0, L, 0], pal.yc, 2); this.line([0, 0, 0], [0, 0, L], pal.zc, 2); this.text([L, 0, 0], 'X', pal.xc); this.text([0, L, 0], 'Y', pal.yc); this.text([0, 0, L], 'Z', pal.zc); }
  poly(pts, fill, stroke, w = 1.5) { const s = pts.map(p => this.pt(p)); if (s.some(v => !v)) return; const c = this.c; c.beginPath(); s.forEach((v, i) => i ? c.lineTo(...v) : c.moveTo(...v)); c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = w; c.stroke(); } }
  arrow(a, b, col, w = 4, label) { this.line(a, b, col, w); const p = this.pt(a), q = this.pt(b); if (!p || !q) return; const L = hyp(q[0] - p[0], q[1] - p[1]); if (L > 4) { const g = Math.atan2(q[1] - p[1], q[0] - p[0]), h = Math.min(15, L * .5), c = this.c; c.fillStyle = col; c.beginPath(); c.moveTo(q[0] + Math.cos(g) * 4, q[1] + Math.sin(g) * 4); c.lineTo(q[0] - h * Math.cos(g - .42), q[1] - h * Math.sin(g - .42)); c.lineTo(q[0] - h * Math.cos(g + .42), q[1] - h * Math.sin(g + .42)); c.closePath(); c.fill(); } if (label) this.text(b, label, col); }
  dot(p, col, r = 6) { const s = this.pt(p); if (!s) return; const c = this.c; c.fillStyle = col; c.beginPath(); c.arc(s[0], s[1], r, 0, 7); c.fill(); c.strokeStyle = pal.halo; c.lineWidth = 2; c.stroke(); }
  label(t, col = pal.muted) { const c = this.c; c.font = `700 13px ${pal.font}`; c.fillStyle = col; c.fillText(t, 14, 24); }
  path(pts, col, w = 2, dash) { for (let i = 1; i < pts.length; i++) this.line(pts[i - 1], pts[i], col, w, dash); }
}

// UI 바인딩 도우미
function seg(id, get, set) { const bs = $$(`#${id} button`); const sync = () => bs.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === String(get())))); bs.forEach(b => b.addEventListener('click', () => { stopTween(); set(b.dataset.v); })); return sync; }
function rng(id, get, set, show) { const el = $('#' + id), o = $('#o-' + id); el.addEventListener('input', () => { stopTween(); set(parseFloat(el.value)); }); return () => { const v = get(); el.value = v; if (o) o.textContent = show ? show(v) : fmt(v, 2); }; }
const segHTML = (id, items) => `<div class="seg" id="${id}">${items.map(([v, t]) => `<button data-v="${v}" aria-pressed="false">${t}</button>`).join('')}</div>`;
const rngHTML = (id, label, min, max, step, col) => `<div class="slider"${col ? ` style="--c:var(--${col})"` : ''}><label for="${id}">${label}</label><input type="range" id="${id}" min="${min}" max="${max}" step="${step}"><output id="o-${id}"></output></div>`;
View.prototype.arc = function (r, a0, a1, col, label, w = 2) {
  const c = this.c; c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(this.X(0), this.Y(0), Math.abs(r) * this.sx, -a0, -a1, a1 > a0); c.stroke();
  if (label) { const m = (a0 + a1) / 2; this.text([Math.cos(m) * (r + .4), Math.sin(m) * (r + .4)], label, col, -5, 5, 13); }
};
Orbit.prototype.tip = function (p, col, label) { const s = this.pt(p); if (!s) return; const c = this.c; c.fillStyle = col; c.beginPath(); c.arc(s[0], s[1], 6, 0, 7); c.fill(); if (label) this.text(p, label, col); };

export {
  $, $$, D2R, TAU, fmt, PN, term, won, num, hyp, clamp, lp, smooth, swing, reduce, pal, readPal, alpha, store, niceStep, rnd, pick, shuffle, tween, stopTween, Cv, View, Orbit, dot3, cross3, seg, rng, segHTML, rngHTML,
};
