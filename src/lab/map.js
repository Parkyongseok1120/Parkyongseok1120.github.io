// 지도 화면. 장을 상자로, 장 사이의 연결을 화살표로 그린다.
const POS = {
  func: [1, 0], pytha: [0, 0], dist: [0, 1], trig: [1, 1], vbasic: [1, 2], vops: [1, 3], matrix: [1, 4], xform: [1, 5],
  basis: [0, 4], inverse: [0, 5], affine: [0, 6], cplx: [2, 3], eangle: [2, 6], quat: [2, 7], view: [1, 7], proj: [1, 8],
  diff: [3, 1], int: [3, 2], motion: [3, 3], rot: [3, 7], mesh: [3, 8],
};
// 상자 폭 NW 는 가장 긴 이름(19장)의 양옆에 여백 TX 가 똑같이 남는 크기다
const NW = 190, NH = 50, CW = 224, RH = 88, PAD = 14, TX = 14;

export function drawMap(svg, { CH, GROUPS, EDGES, byId, sel, state, pick, open }) {
  const list = CH.filter((c) => POS[c.id]), group = Object.fromEntries(GROUPS.flatMap(([g, l]) => l.map((c) => [c.id, g])));
  const W = CW * 4, H = PAD * 2 + RH * 8 + NH;
  const ctr = (id) => [CW * POS[id][0] + CW / 2, PAD + RH * POS[id][1] + NH / 2];
  const boxes = list.map((c) => { const [x, y] = ctr(c.id); return { id: c.id, x0: x - NW / 2 - 6, x1: x + NW / 2 + 6, y0: y - NH / 2 - 6, y1: y + NH / 2 + 6 }; });
  const qb = (p, c, q, t) => [0, 1].map((i) => (1 - t) ** 2 * p[i] + 2 * (1 - t) * t * c[i] + t * t * q[i]);
  // 다른 상자를 지나가지 않게 휘는 정도를 고른다
  const edge = ([f, t]) => {
    const p = ctr(f), q = ctr(t), dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L, mid = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    const hits = (c) => boxes.reduce((n, r) => n + (r.id !== f && r.id !== t && Array.from({ length: 30 }, (_, i) => qb(p, c, q, (i + .5) / 30)).some(([x, y]) => x > r.x0 && x < r.x1 && y > r.y0 && y < r.y1) ? 1 : 0), 0);
    let best = mid, bn = 99;
    for (const off of [0, 60, -60, 110, -110, 160, -160, 210, -210, 260, -260]) { const c = [mid[0] + nx * off, mid[1] + ny * off]; if (c[0] < 4 || c[0] > W - 4) continue; const n = hits(c); if (n < bn) { bn = n; best = c; } if (!n) break; }
    const cut = (o, to) => { const n = Math.hypot(to[0] - o[0], to[1] - o[1]), u = [(to[0] - o[0]) / n, (to[1] - o[1]) / n], s = Math.min(Math.abs(u[0]) > 1e-9 ? (NW / 2 + 2) / Math.abs(u[0]) : 1e9, Math.abs(u[1]) > 1e-9 ? (NH / 2 + 2) / Math.abs(u[1]) : 1e9); return [o[0] + u[0] * s, o[1] + u[1] * s]; };
    const a = cut(p, best), b = cut(q, best), n = (v) => v.map((x) => x.toFixed(1)).join(',');
    return `M${n(a)} Q${n(best)} ${n(b)}`;
  };
  const near = new Set(sel ? EDGES.filter((e) => e.includes(sel)).flat() : []);
  const kind = (e) => !sel ? '' : e[1] === sel ? 'in' : e[0] === sel ? 'out' : 'dim';
  const es = EDGES.filter((e) => byId[e[0]] && byId[e[1]]).map((e) => [kind(e), edge(e)]).sort((a, b) => 'inout'.includes(a[0] || 'x') - 'inout'.includes(b[0] || 'x'));
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.innerHTML = `<defs>${['', 'in', 'out', 'dim'].map((k) => `<marker id="ah${k}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" class="ah ${k}"/></marker>`).join('')}</defs>`
    + es.map(([k, d]) => `<path class="me ${k}" d="${d}" marker-end="url(#ah${k})"/>`).join('')
    + list.map((c) => {
      const [x, y] = ctr(c.id), s = state(c), k = c.id === sel ? 'on' : sel && !near.has(c.id) ? 'dim' : '';
      return `<g class="mn ${k}" data-id="${c.id}" tabindex="0" role="button" aria-label="${c.n}장 ${c.title}${s ? ', ' + s : ''}" transform="translate(${x - NW / 2},${y - NH / 2})"><rect width="${NW}" height="${NH}"/><text x="${TX}" y="19" class="g">${group[c.id]}</text><text x="${TX}" y="39" class="t">${c.n}장 ${c.short}</text>${s ? `<text x="${NW - TX}" y="19" class="g" text-anchor="end">${s}</text>` : ''}</g>`;
    }).join('');
  svg.querySelectorAll('.mn').forEach((g) => {
    const id = g.dataset.id;
    g.addEventListener('click', () => pick(id)); g.addEventListener('dblclick', () => open(id));
    g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(id); requestAnimationFrame(() => svg.querySelector(`[data-id="${id}"]`)?.focus()); } });
  });
}
