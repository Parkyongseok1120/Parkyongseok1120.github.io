"""Ariadne 키 아트를 화면에서 움직일 수 있는 조각으로 나눈다.

public/shots/ariadne-figure.webp   인물만 남긴 투명 배경 그림(실은 지우고, 팔 위를 지나던 자리는 옆 무늬로 메운다)
src/data/ariadne-art.json          붉은 실의 중심선(원본 1920x1080 좌표)과 리틱체 부제의 윤곽선
실행: python scripts/make_ariadne_art.py   (numpy, pillow, fonttools 와 리틱체 설치 필요)
"""
import json
import re
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

SHOTS = Path(__file__).resolve().parent.parent / 'public' / 'shots'
SRC = SHOTS / 'ariadne-title-en-mp9z.webp'
CROP = (0, 300, 920, 1080)          # 인물이 들어가는 범위

rgb = np.asarray(Image.open(SRC).convert('RGB')).astype(np.int16)
H, W = rgb.shape[:2]
r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
redness = np.clip((r - np.maximum(g, b)) / 180, 0, 1)


def trace(p, d, stop, step=4, half=13):
    """실을 따라가며 단면의 빨강 무게중심을 모은다."""
    pts = [np.array(p, float)]
    p, d = np.array(p, float), np.array(d, float)
    t = np.arange(-half, half + .1, .5)
    while True:
        q = p + d * step
        n = np.array([-d[1], d[0]])
        s = q[None] + n[None] * t[:, None]
        xi, yi = np.rint(s[:, 0]).astype(int), np.rint(s[:, 1]).astype(int)
        ok = (xi >= 0) & (xi < W) & (yi >= 0) & (yi < H)
        w = np.where(ok, redness[np.clip(yi, 0, H - 1), np.clip(xi, 0, W - 1)], 0)
        if w.sum() < 14 or stop(q):
            return pts
        q = q + n * (w * t).sum() / w.sum()
        nd = q - p
        d = d * .6 + nd / np.linalg.norm(nd) * .4
        d /= np.linalg.norm(d)
        p = q
        pts.append(q)


upper = trace((3, 664), (1, .05), lambda q: q[1] > 662 and q[0] > 700)
lower = trace((856, 772), (-.2, .98), lambda q: q[1] > 1073)
pts = np.array(upper + lower)


def smooth(pts, every):
    """점을 고르게 솎아 매끈한 3차 곡선으로 잇는다(Catmull-Rom)."""
    seg = np.r_[0, np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))]
    n = round(seg[-1] / every)
    at = np.linspace(0, seg[-1], n + 1)
    k = np.array([[np.interp(a, seg, pts[:, i]) for i in (0, 1)] for a in at])
    k[0] = k[0] + (k[0] - k[1]) * .4        # 화면 왼쪽 밖에서 시작한다
    k[-1] = k[-1] + (k[-1] - k[-2]) * .25   # 화면 아래 밖에서 끝난다
    e = np.vstack([2 * k[0] - k[1], k, 2 * k[-1] - k[-2]])
    out = [f'M{k[0][0]:.1f} {k[0][1]:.1f}']
    for i in range(1, len(e) - 2):
        c1, c2 = e[i] + (e[i + 1] - e[i - 1]) / 6, e[i + 1] - (e[i + 2] - e[i]) / 6
        out.append('C' + ' '.join(f'{v:.1f}' for v in (*c1, *c2, *e[i + 1])))
    return ''.join(out)


path = smooth(pts, 58)

# ── 인물의 투명도: 바깥 바탕(밝기 6~45의 무채색)과 이어진 곳을 지운다
lum = rgb.max(axis=2)
grow = lambda m, n: np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(n))) > 0
red = grow(redness > .12, 5)
plain = (lum >= 6) & (lum <= 46) & (redness < .12)
seedable = plain | red
out = np.zeros((H, W), bool)
out[300, 20:560] = seedable[300, 20:560]
out[330:1080, 1000] = True
out[705, 5:30] = seedable[705, 5:30]
out[640, 360:400] = seedable[640, 360:400]      # 팔과 기둥 사이
while True:                          # 바탕에서 이어지는 곳을 넓혀 간다(실은 지나가게 둔다)
    nxt = out.copy()
    nxt[1:] |= out[:-1]; nxt[:-1] |= out[1:]; nxt[:, 1:] |= out[:, :-1]; nxt[:, :-1] |= out[:, 1:]
    nxt &= seedable
    if (nxt == out).all():
        break
    out = nxt

# 팔 위의 실 자리: 같은 높이의 왼쪽과 오른쪽 무늬를 뒤집어 가져와 메운다
grey, alpha = rgb.max(axis=2).astype(float), (~out).astype(float)
for y in range(470, 612):
    xs = np.nonzero(red[y, 225:470])[0] + 225
    if not len(xs):
        continue
    x0, x1 = xs[0] - 1, xs[-1] + 1
    for x in range(x0 + 1, x1):
        t = np.clip(((x - x0) / (x1 - x0) - .5) * 4 + .5, 0, 1)
        for m in (grey, alpha):
            m[y, x] = m[y, 2 * x0 - x] * (1 - t) + m[y, 2 * x1 - x] * t
alpha = alpha > .5
a = Image.fromarray((alpha * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(3)).filter(ImageFilter.GaussianBlur(.6))
img = Image.merge('LA', (Image.fromarray(np.clip(grey, 0, 255).astype(np.uint8)), a)).convert('RGBA').crop(CROP)
img.save(SHOTS / 'ariadne-figure.webp', quality=86, method=6, alpha_quality=90)
print(img.size, (SHOTS / 'ariadne-figure.webp').stat().st_size)

# ── 키 아트에 적힌 부제. 리틱체 파일은 싣지 않고 윤곽선만 쓴다
import make_display_titles as titles  # noqa: E402
from make_display_titles import line_path, load  # noqa: E402

titles.SPACE_SCALE = .95             # 작은 글자라 큰 제목보다 낱말 사이를 넓게 둔다



def thin(d, tol=3.5):
    """잘게 꺾인 윤곽선을 작은 글자에 맞게 줄인다. 글자 높이 1000 에서 tol 만큼까지만 어긋난다."""
    out = []
    for sub in re.findall(r'M[^M]*', d):
        pts, x, y = [], 0, 0
        for c, nums in re.findall(r'([MLHV])([-\d. ,]*)', sub):
            v = [float(n) for n in re.findall(r'-?[\d.]+', nums)]
            for i in range(0, len(v), 1 if c in 'HV' else 2):
                x, y = (v[i], y) if c == 'H' else (x, v[i]) if c == 'V' else (v[i], v[i + 1])
                pts.append((x, y))
        assert not re.search(r'[QCST]', sub), '곡선 명령이 있으면 줄일 수 없음'
        P = np.array(pts)
        keep = np.zeros(len(P), bool); keep[[0, -1]] = True
        far = int(np.argmax(((P - P[0]) ** 2).sum(1))); keep[far] = True
        todo = [(0, far), (far, len(P) - 1)]
        while todo:
            i, j = todo.pop()
            if j - i < 2:
                continue
            a, v = P[i], P[j] - P[i]
            n = np.hypot(*v) or 1
            dist = np.abs(v[0] * (P[i + 1:j, 1] - a[1]) - v[1] * (P[i + 1:j, 0] - a[0])) / n
            m = int(np.argmax(dist))
            if dist[m] > tol:
                m += i + 1; keep[m] = True; todo += [(i, m), (m, j)]
        q = np.rint(P[keep]).astype(int)
        rel = ''.join(f'{dx} {dy} '.replace(' -', '-') for dx, dy in np.diff(q, axis=0))
        out.append(f'M{q[0][0]} {q[0][1]}l{rel.strip()}z')
    return ''.join(out)


font = load('Light')
tagline = [line_path(font, t) for t in ('Code Flow, Impact Diff and', 'Architecture Map for Game Engines')]
for t in tagline:
    t['d'] = thin(t['d'])
(SHOTS.parent.parent / 'src' / 'data' / 'ariadne-art.json').write_text(
    json.dumps({'thread': path, 'tagline': tagline, 'ascent': font['hhea'].ascent, 'descent': font['hhea'].descent}, ensure_ascii=False) + '\n',
    encoding='utf-8', newline='\n')
