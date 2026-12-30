"""로직 흐름도(16:9 SVG)를 public/shots/flow-*.svg 로 만든다.

글자는 나눔스퀘어 네오 윤곽선으로 넣는다. 문구를 바꾸려면 아래 D 를 고치고 다시 실행한다.
설명은 상자 폭에 맞춰 줄이 바뀌고, 줄 간격과 상자 높이는 자동으로 정해진다.
실행: python scripts/make_flow_diagrams.py   (나눔스퀘어 네오 ttf 설치와 fonttools 필요)
"""
import os
from html import escape
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

OUT = Path(__file__).resolve().parent.parent / 'public' / 'shots'
TS, DS, LS = 40, 33, 29          # 제목, 설명, 화살표 라벨 크기
PAD, LH = 30, 43                 # 상자 안쪽 여백, 설명 줄 간격
VP = 11                          # 상자 위아래에 더하는 여백
ZOOM = .93                       # 그림 전체를 줄여 가장자리에 여백을 남긴다
def rect(x, y, w, h, fill, o=1):
    return f'<rect x="{x:g}" y="{y:g}" width="{w:g}" height="{h:g}" fill="{fill}"' + (f' opacity="{o:g}"/>' if o < 1 else '/>')


def bg_mjs():
    """테스트 맵: 하늘, 지평선, 원근 격자 바닥."""
    hz, d = 300, []
    for k in range(-26, 27):  # 앞뒤로 뻗는 줄은 소실점에서 퍼진다
        d.append(f'M{800 + k * 12} {hz}L{800 + k * 330} 900')
    y, step = hz + 8, 10
    while y < 900:
        d.append(f'M0 {y:.0f}H1600')
        y, step = y + step, step * 1.42
    return f'''<defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#A9B8C8"/><stop offset="1" stop-color="#E3E8ED"/></linearGradient>
<linearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#DCE1E6"/><stop offset=".3" stop-color="#BCC3CA"/><stop offset="1" stop-color="#A4ABB3"/></linearGradient>
</defs>
<rect width="1600" height="{hz}" fill="url(#sky)"/><rect y="{hz}" width="1600" height="{900 - hz}" fill="url(#floor)"/>
<path d="{''.join(d)}" fill="none" stroke="#fff" stroke-opacity=".42" stroke-width="2"/>'''


BG_LUNA = '''<defs>
<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0A1130"/><stop offset=".5" stop-color="#0B2139"/><stop offset="1" stop-color="#10504F"/></linearGradient>
</defs>
<rect width="1600" height="900" fill="url(#bg)"/>'''
BG_AGENT = '''<defs>
<linearGradient id="bg" x1="0" y1="0" x2="1" y2=".5"><stop offset="0" stop-color="#05020F"/><stop offset=".5" stop-color="#12042F"/><stop offset="1" stop-color="#3C0A78"/></linearGradient>
<radialGradient id="g1" cx="1" cy="0" r=".8"><stop offset="0" stop-color="#8A3CFF" stop-opacity=".42"/><stop offset="1" stop-color="#8A3CFF" stop-opacity="0"/></radialGradient>
<pattern id="dot" width="32" height="32" patternUnits="userSpaceOnUse"><circle cx="16" cy="16" r="1.6" fill="#B9A8FF" fill-opacity=".3"/></pattern>
</defs>
<rect width="1600" height="900" fill="url(#bg)"/><rect width="1600" height="900" fill="url(#g1)"/><rect width="1600" height="900" fill="url(#dot)"/>'''
BG_KIT = '''<defs>
<radialGradient id="k1" cx="0" cy="0" r="1"><stop offset="0" stop-color="#1B4FD6"/><stop offset="1" stop-color="#1B4FD6" stop-opacity="0"/></radialGradient>
<radialGradient id="k2" cx="1" cy="1" r=".9"><stop offset="0" stop-color="#6A1BA8"/><stop offset="1" stop-color="#6A1BA8" stop-opacity="0"/></radialGradient>
</defs>
<rect width="1600" height="900" fill="#05070F"/><rect width="1600" height="900" fill="url(#k1)"/><rect width="1600" height="900" fill="url(#k2)"/>'''
BG_ARIADNE = '''<defs>
<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0A0A0A"/><stop offset=".45" stop-color="#101010"/><stop offset="1" stop-color="#262626"/></linearGradient>
</defs>
<rect width="1600" height="900" fill="url(#bg)"/>'''


# 상자 장식. 상자의 왼쪽 위 좌표와 크기, 종류를 받아 그림 조각을 돌려준다
def deco_bar(x, y, w, h, kind):      # 핵심 상자의 왼쪽 막대
    return rect(x, y, 8, h, T['bar']) if kind == 'm' else ''


def deco_luna(x, y, w, h, kind):     # 게임 설정창처럼 왼쪽 위 테두리만 굵다
    return '' if kind == 'd' else rect(x, y - 2, 84 if kind == 'm' else 46, 6, T['bar'])


def deco_agent(x, y, w, h, kind):    # 터미널 창의 상태 표시
    return deco_bar(x, y, w, h, kind) + ('' if kind == 'd' else rect(x + w - 24, y + 12, 12, 12, {'m': '#8FF0B4', 'x': '#FFD479'}.get(kind, '#8B5CFF')))


# 프로젝트별 색. 상세 페이지의 src/styles/theme-<이름>.css, ariadne.css 와 같은 색을 쓴다
#   box: 상자를 채우는 검정의 투명도. kind: 종류별 테두리 색, 투명도, 두께. 상자 종류는 테두리와 장식으로만 구분한다
#   frame: 묶음 테두리의 채움 투명도, 선 색, 선 투명도. shadow: 상자 뒤로 밀린 그림자
THEMES = {
    'mjs': dict(ink='#FFFFFF', sub='#CDD3DA', line='#1B2026', head='#1B2026', label='#1B2026', bar='#F2661A', box=.84, shadow=True, bg=bg_mjs(), deco=deco_bar,
                kind={'n': ('#0B0D10', .9, 2), 'm': ('#F2661A', 1, 3), 'd': ('#0B0D10', .9, 2), 'x': ('#FFFFFF', .75, 2)}, frame=(.1, '#15181C', .55)),
    'luna': dict(ink='#FFFFFF', sub='#BFDCE3', line='#6FE9F5', head='#6FE9F5', label='#FFD98C', bar='#9DF5FF', box=.7, shadow=False, bg=BG_LUNA, deco=deco_luna,
                 kind={'n': ('#3E8D9C', .9, 2), 'm': ('#6FE9F5', 1, 3), 'd': ('#FFC65A', .95, 3), 'x': ('#6FE9F5', .6, 2)}, frame=(.3, '#6FE9F5', .38)),
    'agent': dict(ink='#FFFFFF', sub='#CDC6EC', line='#A98BFF', head='#A98BFF', label='#C9BBFF', bar='#8B5CFF', box=.6, shadow=False, bg=BG_AGENT, deco=deco_agent,
                  kind={'n': ('#AD9CFF', .42, 2), 'm': ('#C9BBFF', .95, 3), 'd': ('#AD9CFF', .8, 3), 'x': ('#AD9CFF', .6, 2)}, frame=(.24, '#AD9CFF', .34)),
    'kit': dict(ink='#FFFFFF', sub='#C9D3EA', line='#8FB2FF', head='#8FB2FF', label='#BFD2FF', bar='#3F7BFF', box=.66, shadow=False, bg=BG_KIT, deco=deco_bar,
                kind={'n': ('#A9BEEF', .45, 2), 'm': ('#BFD2FF', .95, 3), 'd': ('#A9BEEF', .85, 3), 'x': ('#A9BEEF', .65, 2)}, frame=(.24, '#A9BEEF', .36)),
    'ariadne': dict(ink='#FFFFFF', sub='#C4C4C4', line='#FF1B3F', head='#FF1B3F', label='#FF7088', bar='#FF0140', box=.45, shadow=False, bg=BG_ARIADNE, deco=deco_bar,
                    kind={'n': ('#FFFFFF', .28, 2), 'm': ('#FFFFFF', .85, 3), 'd': ('#FFFFFF', .6, 3), 'x': ('#FFFFFF', .5, 2)}, frame=(.2, '#fff', .28)),
}
T = THEMES['mjs']                # 지금 그리는 그림의 색. Fig 를 만들 때 이름(flow-<프로젝트>-…)을 보고 정한다


def font(name):
    for d in ('C:/Windows/Fonts', os.environ.get('LOCALAPPDATA', '') + '/Microsoft/Windows/Fonts'):
        if os.path.exists(f'{d}/{name}'):
            f = TTFont(f'{d}/{name}')
            return f.getGlyphSet(), f.getBestCmap(), f['head'].unitsPerEm
    raise SystemExit(f'글꼴 없음: {name}')


B, R = font('NanumSquareNeo-cBd.ttf'), font('NanumSquareNeo-bRg.ttf')
num = lambda v: f'{v:.1f}'.rstrip('0').rstrip('.')


def width(f, s, size):
    return sum(f[0][f[1][ord(c)]].width for c in s) * size / f[2]


def text(f, s, size, y, fill, x, center=False):
    k = size / f[2]
    if center:
        x -= width(f, s, size) / 2
    pen = SVGPathPen(f[0], ntos=num)
    for c in s:
        g = f[0][f[1][ord(c)]]
        g.draw(TransformPen(pen, (k, 0, 0, -k, x, y)))
        x += g.width * k
    return f'<path fill="{fill}" d="{pen.getCommands()}"/>'


def wrap(s, w):
    """낱말 단위로 줄을 바꾸고, 줄 수를 유지하면서 가장 고르게 나눈다."""
    def split(limit):
        out = []
        for word in s.split():
            if out and width(R, out[-1] + ' ' + word, DS) <= limit:
                out[-1] += ' ' + word
            else:
                out.append(word)
        return out
    best = split(w)
    for t in range(int(w), int(w * .55), -8):
        c = split(t)
        if len(c) > len(best) or max(width(R, x, DS) for x in c) > w:
            break
        best = c
    return best


class Fig:
    def __init__(self, name, title):
        global T
        T = THEMES[name.split('-')[1]]
        self.name, self.title, self.n, self.under, self.back, self.front = name, title, {}, [], [], []

    def lines(self, w, title, desc, kind):
        inner = w - 2 * PAD - (24 if kind == 'd' else 0)
        if width(B, title, TS) > inner:
            print(f'제목 넘침 {self.name}: {title} ({width(B, title, TS):.0f} > {inner})')
        ls = wrap(desc, inner) if desc else []
        for l in ls:
            if width(R, l, DS) > inner:
                print(f'설명 넘침 {self.name}: {l}')
        return ls

    def height(self, ls):
        return 78 * TS / 40 + 2 * VP + (8 * TS / 40 + LH * len(ls) if ls else 0)

    def node(self, id, cx, y, w, h, title, ls, kind):
        x = cx - w / 2
        if x < 24 or x + w > 1576 or y < 20 or y + h > 880:
            print(f'화면 밖 {self.name}: {title}')
        st, so, sw = T['kind'][kind]
        dash = ' stroke-dasharray="10 8"' if kind == 'x' else ''
        style = f'fill="#000000" fill-opacity="{T["box"]}" stroke="{st}" stroke-opacity="{so}" stroke-width="{sw}"{dash}'
        if T['shadow']:
            self.under.append(rect(x + 14, y + 16, w, round(h, 1), '#1C222A', .2))
        if kind == 'd':  # 판단은 모서리를 깎은 상자
            c = 26
            self.front.append(f'<path d="M{num(x + c)} {num(y)}H{num(x + w - c)}L{num(x + w)} {num(y + c)}V{num(y + h - c)}L{num(x + w - c)} {num(y + h)}H{num(x + c)}L{num(x)} {num(y + h - c)}V{num(y + c)}z" {style}/>')
        else:
            self.front.append(f'<rect x="{num(x)}" y="{num(y)}" width="{w}" height="{num(h)}" {style}/>')
        self.front.append(T['deco'](x, round(y, 1), w, round(h, 1), kind))
        top = y + (h - self.height(ls)) / 2
        c = kind == 'd'
        tx = cx if c else x + PAD
        self.front.append(text(B, title, TS, top + VP + 52 * TS / 40, T['ink'], tx, c))
        for i, l in enumerate(ls):
            self.front.append(text(R, l, DS, top + VP + 102 * TS / 40 + LH * i, T['sub'], tx, c))
        self.n[id] = (cx, y + h / 2, w, h)

    def frame(self, id, y, h, label, x=36, w=1528):
        fo, st, so = T['frame']
        self.back.append(f'<rect x="{x}" y="{num(y)}" width="{w}" height="{num(h)}" fill="#000" fill-opacity="{str(fo).lstrip('0')}" stroke="{st}" stroke-opacity="{str(so).lstrip('0')}" stroke-width="2"/>')
        self.back.append(text(B, label, LS, y - 14, T['label'], x + 2))
        self.n[id] = (x + w / 2, y + h / 2, w, h)

    def port(self, p):
        id, side = p.split('.')
        cx, cy, w, h = self.n[id]
        return {'t': (cx, cy - h / 2), 'b': (cx, cy + h / 2), 'l': (cx - w / 2, cy), 'r': (cx + w / 2, cy)}[side], side

    def edge(self, a, b, label=None, opt=None):
        """opt: 'both' 양방향, 'loop' 왼쪽 바깥으로 돌아가는 선."""
        (p, sa), (q, sb) = self.port(a), self.port(b)
        if opt == 'loop':
            pts = [p, (28, p[1]), (28, q[1]), q]
        elif sa in 'tb' and sb in 'tb':
            m = q[1] - 26 if q[1] > p[1] else q[1] + 26
            if abs(q[1] - p[1]) < 60:
                m = (p[1] + q[1]) / 2
            pts = [p, q] if abs(p[0] - q[0]) < 1 else [p, (p[0], m), (q[0], m), q]
        elif sa in 'lr' and sb in 'lr':
            pts = [p, q]
            assert abs(p[1] - q[1]) < 1, (self.name, a, b)
        else:
            pts = [p, (q[0], p[1]) if sa in 'lr' else (p[0], q[1]), q]
        self.line(pts, opt == 'both')
        if label:
            (x, y), (x2, y2) = pts[0], pts[1]
            tw = width(B, label, LS)
            if abs(y - y2) < 1:
                cx = (x + x2) / 2 if len(pts) == 2 else x + (1 if x2 > x else -1) * (tw / 2 + 14)
                if len(pts) == 2 and abs(x - x2) < tw:
                    print(f'라벨 좁음 {self.name}: {label} {abs(x - x2):.0f}')
                self.back.append(text(B, label, LS, y - 18, T['label'], cx, True))
            else:
                self.back.append(text(B, label, LS, (y + y2) / 2 + 8, T['label'], x + 16))

    def line(self, pts, both=False):
        def head(p, q):
            dx, dy = q[0] - p[0], q[1] - p[1]
            L = abs(dx) + abs(dy)
            if L < 24:
                print(f'화살표 짧음 {self.name}: {p} {q}')
            ux, uy = dx / L, dy / L
            bx, by = q[0] - ux * 18, q[1] - uy * 18
            self.back.append(f'<path fill="{T["head"]}" d="M{num(bx - uy * 10)} {num(by + ux * 10)}L{num(bx + uy * 10)} {num(by - ux * 10)}L{num(q[0])} {num(q[1])}z"/>')
            return bx, by
        pts = list(pts)
        end = head(pts[-2], pts[-1])
        start = head(pts[1], pts[0]) if both else pts[0]
        d = 'M' + 'L'.join(f'{num(x)} {num(y)}' for x, y in [start, *pts[1:-1], end])
        self.back.append(f'<path d="{d}" fill="none" stroke="{T["line"]}" stroke-width="3"/>')

    def rows(self, rows, frames):
        """행마다 높이를 구해 세로로 고르게 놓는다. frames: (id, 라벨, 첫 행, 끝 행)."""
        rows = [[n if len(n) > 4 else (*n, '') for n in row] for row in rows]
        prep = [[(n, self.lines(n[2], n[3], n[4], n[5] if len(n) > 5 else 'n')) for n in row] for row in rows]
        hs = [max(self.height(ls) for _, ls in row) for row in prep]
        first, last = {f[2] for f in frames}, {f[3] for f in frames}
        total = sum(hs) + 68 * len(first) + 24 * len(last)
        gap = min(110, (900 - 72 - total) / max(1, len(rows) - 1))
        if gap < 44:
            print(f'세로 좁음 {self.name}: 간격 {gap:.0f}')
        y = (900 - total - gap * (len(rows) - 1)) / 2
        tops = []
        for i, (row, h) in enumerate(zip(prep, hs)):
            y += 68 if i in first else 0
            tops.append(y)
            for n, ls in row:
                self.node(n[0], n[1], y, n[2], h, n[3], ls, n[5] if len(n) > 5 else 'n')
            y += h + (24 if i in last else 0) + gap
        for id, label, a, b in frames:
            self.frame(id, tops[a] - 24, tops[b] + hs[b] - tops[a] + 48, label)

    def save(self):
        s = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" width="1600" height="900" role="img" aria-labelledby="t">',
             f'<title id="t">{escape(self.title)}</title>', T['bg'],
             f'<g transform="translate({num(800 * (1 - ZOOM))} {num(450 * (1 - ZOOM))}) scale({ZOOM})">', *self.under, *self.back, *filter(None, self.front), '</g>', '</svg>', '']
        (OUT / f'{self.name}.svg').write_text('\n'.join(s), encoding='utf-8', newline='\n')


# 이름: (설명, 행 목록, 연결, 테두리)
#   상자: (id, 가운데 x, 폭, 제목, 설명, 종류). 종류는 n 보통, m 핵심, d 판단, x 잘못된 결과나 참고
#   연결: (시작.변, 끝.변, 라벨?, 옵션?)
Y, N = '예', '아니오'
L, C, Q = 270, 800, 1330          # 세 칸 배치의 가운데 x
FL, FQ = 304, 1296                # 테두리 안 세 칸
D = {
 # ── Project MJS
 'flow-mjs-cinematic-director': ('CinematicDirector 구조와 세부 실행 위임', [
   [('a', C, 760, 'Skill / Trigger의 공통 Request', '스킬과 트리거가 같은 형식으로 재생을 요청')],
   [('b', C, 760, 'CinematicDirector', '재생 상태를 단독 소유하고 시작 및 종료를 판단', 'm')],
   [('c', 420, 700, 'SequenceDirectorService', '시퀀스를 생성하고 대상을 연결'), ('d', 1180, 700, 'ParticipantCoordinator', '참가자를 모으고 끝나면 상태를 복구')],
   [('e', 420, 700, 'InputLockSubsystem', '재생하는 동안 플레이어 입력을 잠금'), ('f', 1180, 700, 'PostActionExecutor', '자연 종료 뒤의 후속 동작을 실행')]],
   [('a.b', 'b.t'), ('b.b', 'x.t')], [('x', '세부 실행 위임', 2, 3)]),
 'flow-mjs-input-lock': ('입력 잠금 핸들 발급과 해제 판단', [
   [('a', L, 450, '잠금 요청', '이동, 시점, 게임플레이 입력 중 잠글 것을 골라 요청'), ('b', C, 450, 'int32 핸들 발급', '요청마다 새 번호를 주고 ActiveLocks에 기록', 'm'), ('c', Q, 450, '핸들로 해제 요청', '해당 기록만 ActiveLocks에서 제거')],
   [('d', C, 640, '같은 입력을 잠근 기록이 남았나', '같은 플레이어의 다른 잠금 기록을 확인', 'd')],
   [('e', 350, 560, '입력 잠금 유지', '다른 잠금이 남아 있으므로 그 입력은 풀지 않음'), ('f', 1250, 560, '입력 잠금 해제', '마지막 잠금이 사라졌을 때만 입력을 되돌림', 'm')]],
   [('a.r', 'b.l'), ('b.r', 'c.l'), ('c.b', 'd.r'), ('d.l', 'e.t', Y), ('d.b', 'f.t', N)], []),
 'flow-mjs-vfx-context': ('Profile 기본값 위에 Context 값을 덮어쓰는 VFX 실행 순서', [
   [('t', C, 640, 'ExecuteVFX', 'GameplayTag와 Context를 받아 실행')],
   [('p', 290, 500, 'Profile', 'Niagara, 부착 방식, 기본 파라미터를 정의'), ('s', C, 400, 'Niagara 스폰', '월드 위치나 컴포넌트, 소켓에 생성', 'm'), ('c', 1310, 500, 'Context', '위치, 부착 대상, 덮어쓸 값을 전달')],
   [('q', C, 640, 'Profile 기본값 적용', '정의에 적힌 파라미터를 먼저 넣음')],
   [('w', C, 640, 'Context 값으로 덮어쓰기', '나중에 적용해 호출별 값이 우선', 'm')]],
   [('t.l', 'p.t'), ('t.r', 'c.t'), ('p.r', 's.l'), ('c.l', 's.r'), ('s.b', 'q.t'), ('q.b', 'w.t'), ('c.b', 'w.r')], []),
 'flow-mjs-async-ticket': ('비동기 로드 티켓 발급과 사용', [
   [('a', L, 440, '로드 요청', '필요한 에셋 목록을 넘겨 비동기 로드를 시작'), ('b', C, 460, '로딩 서브시스템', 'FStreamableHandle을 안에서만 보관', 'm'), ('c', Q, 440, 'GUID 티켓', '요청마다 하나씩 발급하고 호출한 쪽은 티켓만 보관')],
   [('d', FL, 440, 'GetLoadStatus', '현재 상태와 진행률, 오류 내용을 조회'), ('e', C, 440, 'CancelLoad', '진행 중인 로드를 취소'), ('f', FQ, 440, 'ReleaseLoad', '핸들을 해제. 로딩 중이면 먼저 취소')]],
   [('a.r', 'b.l'), ('b.r', 'c.l'), ('c.b', 'g.t')], [('g', '티켓으로 호출', 1, 1)]),
 'flow-mjs-fmod': ('BGM 재요청 처리와 구간 효과음 핸들 정리', [
   [('a', 250, 410, 'PlayBGM', '재생할 이벤트와 볼륨을 받음'), ('b', 780, 430, '같은 BGM이 있나', '현재 이벤트와 비교', 'd'), ('c', Q, 440, '기존 BGM 유지', '일시정지를 풀고 볼륨만 변경', 'm')],
   [('d', 780, 640, '새 BGM 재생', '이전 BGM을 멈춘 뒤 새 인스턴스를 시작')],
   [('e', FL, 440, 'Begin', '효과음을 캐릭터에 붙이고 핸들을 기록'), ('f', C, 440, 'End', '같은 핸들로 재생 중인 효과음을 찾아 정지', 'm'), ('g', FQ, 440, '기록 삭제', '끝난 핸들을 지워 다음 구간과 섞이지 않게 함')]],
   [('a.r', 'b.l'), ('b.r', 'c.l', Y), ('b.b', 'd.t', N), ('e.r', 'f.l'), ('f.r', 'g.l')], [('y', 'NotifyState 구간 효과음', 2, 2)]),
 'flow-mjs-finish': ('자연 종료, 강제 중단, 교체가 FinishCinematic 하나로 모이는 흐름', [
   [('a', L, 390, '자연 종료', '시퀀스가 끝까지 재생됨'), ('b', C, 390, '강제 중단', '재생 도중에 정지를 요청'), ('c', Q, 390, '교체 요청', '다른 컷신이 이어서 시작')],
   [('f', C, 640, 'FinishCinematic()', 'bIsFinishing이 켜져 있으면 바로 반환', 'm')],
   [('g', 231, 312, 'OnFinished', '먼저 해제해 재귀 호출을 막음'), ('h', 613, 312, 'Stop()', '중단 및 교체일 때만 재생을 멈춤'), ('i', 991, 312, '참가자 알림', '컷신이 끝났다고 참가자에게 전달'), ('j', 1369, 312, 'ViewTarget', '컷신 이전 카메라로 복구')],
   [('m', L, 390, '후속 동작 없음', '중단 및 교체로 끝난 경우'), ('k', C, 370, '자연 종료인가', '끝난 이유를 확인', 'd'), ('l', Q, 390, '레벨 로드', '예약된 후속 동작을 실행', 'm')]],
   [('a.b', 'f.t'), ('b.b', 'f.t'), ('c.b', 'f.t'), ('f.b', 'g.t'), ('g.r', 'h.l'), ('h.r', 'i.l'), ('i.r', 'j.l'), ('j.b', 'k.t'), ('k.r', 'l.l', Y), ('k.l', 'm.r', N)], []),
 'flow-mjs-sequencer': ('컷신이 끝난 위치를 다음 틱에 확정하는 흐름', [
   [('a', 420, 720, '시퀀스 재생', '완료 모드를 ForceKeepState로 덮어써 재생 전 상태로 되돌아가지 않게 함', 'm'), ('b', 1220, 660, '컷신 종료', '종료 함수에서 끝난 이유를 확인')],
   [('c', C, 420, '자연 종료인가', '끝까지 재생된 경우', 'd'), ('d', Q, 440, '위치 변경 없음', '중단 및 교체는 위치를 건드리지 않음')],
   [('e', L, 450, 'FTransform 저장', '종료 시점의 위치와 회전을 보관'), ('f', C, 450, '다음 틱까지 대기', '그동안 폰은 약한 참조로 잡음'), ('g', Q, 450, 'TeleportTo', '저장한 위치로 한 번 더 확정', 'm')]],
   [('a.r', 'b.l'), ('b.b', 'c.t'), ('c.r', 'd.l', N), ('c.l', 'e.t', Y), ('e.r', 'f.l'), ('f.r', 'g.l')], []),
 'flow-mjs-vfx-lifetime': ('Persistent와 OneShot 이펙트의 등록 경로', [
   [('a', C, 760, 'ExecuteVFX', 'Definition에 적힌 수명 정책을 보고 경로를 나눔', 'm')],
   [('b', 410, 700, 'Persistent', '회피 잔상, 무기 궤적처럼 꺼야 하는 이펙트'), ('e', 1190, 700, 'OneShot', '재생하고 나면 끝나는 일회성 이펙트')],
   [('c', 410, 700, 'ActiveInstances에 등록', 'GUID 핸들을 발급하고 OnSystemFinished를 연결'), ('f', 1190, 700, '등록하지 않음', 'InvalidHandle을 반환해 맵에 죽은 포인터가 남지 않음')],
   [('d', 410, 700, '핸들로 정지', 'StopVFX는 비활성화, StopVFXImmediate는 즉시 제거', 'm'), ('g', 1190, 700, '스스로 파괴', '재생이 끝나면 사라지며 중간에 끌 수 없음')]],
   [('a.b', 'b.t'), ('a.b', 'e.t'), ('b.b', 'c.t'), ('c.b', 'd.t'), ('e.b', 'f.t'), ('f.b', 'g.t')], []),
 'flow-mjs-menu-loading': ('게임 시작 로딩과 실패 시 메뉴 유지', [
   [('a', L, 440, '게임 시작', '위젯, HUD, 컨트롤러 순서로 요청을 전달'), ('b', C, 440, '로드 목록이 있나', '미리 읽을 에셋 목록을 확인', 'd'), ('c', Q, 440, '레벨 전환', '전환이 확정되기 전에는 메뉴 위젯을 지우지 않음', 'm')],
   [('d', C, 640, '비동기 로드', '티켓을 받아 0.05초마다 상태와 진행률을 확인')],
   [('f', L, 440, '메뉴 유지', '티켓을 해제하고 메뉴 입력을 되돌림', 'm'), ('e', C, 440, '로드에 성공했나', '실패하면 오류 내용을 표시', 'd')]],
   [('a.r', 'b.l'), ('b.r', 'c.l', N), ('b.b', 'd.t', Y), ('d.b', 'e.t'), ('e.r', 'c.b', Y), ('e.l', 'f.r', N)], []),
 # ── Ariadne
 'flow-ariadne-macro': ('언리얼 매크로를 공백으로 가리고 C++ 구문을 추출하는 흐름', [
   [('p', C, 640, '엔진 프로필', '엔진 버전에 맞는 매크로 규칙을 제공')],
   [('a', L, 440, 'C++ 소스', 'UCLASS, UFUNCTION 매크로가 섞여 있음'), ('b', C, 450, '매크로 가리기', '같은 길이의 공백으로 바꿔 파싱 오류를 막음', 'm'), ('c', Q, 440, 'tree-sitter 파싱', '가린 소스를 C++ 구문 트리로 변환')],
   [('e', 420, 700, '원본 위치 유지', '글자 수가 그대로라 줄 번호와 열 번호가 실제 소스와 일치', 'm'), ('d', 1210, 680, '선언 추출', '클래스, 함수, RPC, 델리게이트를 수집')]],
   [('p.b', 'b.t'), ('a.r', 'b.l'), ('b.r', 'c.l'), ('c.b', 'd.t'), ('d.l', 'e.r')], []),
 'flow-ariadne-bp-index': ('블루프린트를 열지 않고 정보를 수집하는 흐름', [
   [('a', C, 620, '에디터에 열려 있는 BP인가', '이미 메모리에 있는지만 확인', 'd')],
   [('b', 350, 600, '그래프 노드 직접 읽기', '이미 열린 블루프린트는 노드에서 정확한 정보를 얻음'), ('c', 1250, 600, '에셋 로드 없이 읽기', 'Asset Registry 태그와 Find-in-Blueprints 검색 데이터만 사용', 'm')],
   [('d', C, 700, '연결 정보 수집', '호출, 재정의, 바인딩을 모아 호출 그래프에 넘김')]],
   [('a.l', 'b.t', Y), ('a.r', 'c.t', N), ('b.b', 'd.t'), ('c.b', 'd.t')], []),
 'flow-ariadne-fib': ('FiB 포맷에 따라 확실한 링크와 추정을 나누는 흐름', [
   [('a', C, 760, 'FiB 검색 데이터', '에셋을 열지 않고 검색 데이터만 파싱')],
   [('b', C, 560, '구버전 포맷인가', 'Lyra에서는 506개 중 463개가 해당', 'd')],
   [('c', 340, 600, '정확한 링크 사용', '데이터에 적힌 대상을 그대로 연결'), ('d', 1260, 600, '이름 매칭으로 폴백', "'추정' 라벨을 강제로 붙임", 'm')],
   [('e', C, 860, '호출 그래프', '열린 BP에서 직접 읽은 결과를 우선')]],
   [('a.b', 'b.t'), ('b.l', 'c.t', N), ('b.r', 'd.t', Y), ('c.b', 'e.t'), ('d.b', 'e.t')], []),
 'flow-ariadne-merge': ('세 출처를 같은 심볼로 합치고 신뢰도를 표시하는 흐름', [
   [('a', L, 450, 'C++ 구문', '지금 저장된 소스에서 추출'), ('b', C, 450, '리플렉션', '마지막 컴파일 때의 타입 정보'), ('c', Q, 450, '블루프린트', '호출, 재정의, 바인딩 정보')],
   [('d', C, 860, '64비트 고정 ID로 병합', '컴파일 전 코드가 반영되게 현재 소스를 우선', 'm')],
   [('e', C, 520, '정적으로 확정되나', '대상을 하나로 정할 수 있는지 확인', 'd')],
   [('f', 340, 600, '확정 연결', '출처와 함께 호출 그래프에 기록'), ('g', 1260, 600, "'추정'으로 표시", '확정하지 못한 연결도 빼지 않고 남김', 'm')]],
   [('a.b', 'd.t'), ('b.b', 'd.t'), ('c.b', 'd.t'), ('d.b', 'e.t'), ('e.l', 'f.t', Y), ('e.r', 'g.t', N)], []),
 'flow-ariadne-systems': ('클래스를 시스템에 배정하고 구조 신호를 찾는 흐름', [
   [('b', C, 640, '폴더, 메타 규칙에 맞나', '클래스마다 규칙을 차례로 확인', 'd')],
   [('c', 340, 600, '규칙의 시스템에 배정', '폴더와 메타 정보로 정해진 시스템에 넣음'), ('d', 1260, 600, '이웃 시스템에 배정', '연결이 가장 많은 이웃 시스템에 넣음', 'm')],
   [('e', FL, 440, '호출자 없는 코드', '아무 데서도 부르지 않는 함수'), ('f', C, 440, '시스템 간 순환', '서로 의존하는 시스템'), ('g', FQ, 440, '끊긴 BP 참조', '대상을 찾지 못한 블루프린트 연결')]],
   [('b.l', 'c.t', Y), ('b.r', 'd.t', N), ('c.b', 'x.t'), ('d.b', 'x.t')], [('x', '구조 신호 목록', 2, 2)]),
 'flow-ariadne-review': ('검토한 함수가 바뀌었는지 추적하는 흐름', [
   [('a', L, 450, '검토 상태 표시', '함수마다 이해 완료, 다시 볼 것, 무시 중 하나를 고름'), ('b', C, 450, '상태 기록', 'review_state.json 파일에 저장', 'm'), ('c', Q, 450, '함수 코드 변경', '사람이나 AI가 표시한 뒤에 코드를 고침')],
   [('d', C, 600, '본문 해시가 달라졌나', '공백과 주석만 바뀐 경우는 제외', 'd')],
   [('e', 340, 600, '표시한 상태 유지', '다시 검토하지 않아도 됨'), ('f', 1260, 600, "'검토 뒤 바뀜'으로 변경", '다시 봐야 할 함수로 드러남', 'm')]],
   [('a.r', 'b.l'), ('b.r', 'c.l'), ('c.b', 'd.r'), ('d.l', 'e.t', N), ('d.b', 'f.t', Y)], []),
 'flow-ariadne-pipeline': ('추출과 링크를 나눈 2단계 증분 인덱싱', [
   [('a', L, 450, '파일 저장 감지', '소스 폴더를 감시하고 잠긴 파일은 다시 읽음'), ('b', C, 450, '0.5초 디바운스', '연달아 저장된 파일 여러 개를 한 번에 묶음'), ('c', Q, 450, '파일 해시 비교', '내용이 같은 파일은 건너뜀')],
   [('f', L, 450, '2단계 전역 링크', '전체 선언을 메모리에서 합쳐 호출 대상을 연결', 'm'), ('e', C, 450, 'SQLite 캐시', '파일 해시 기준으로 저장해 다시 켜도 재사용'), ('d', Q, 450, '1단계 파일 추출', '바뀐 파일만 파싱해 선언과 호출식을 뽑음', 'm')],
   [('g', L, 450, '새 리비전 생성', '기존 그래프를 고치지 않고 불변으로 새로 만듦'), ('h', C, 450, '통째로 교체', '도중에 취소하면 이전 리비전이 그대로 남음'), ('i', Q, 450, 'UI 갱신', '바뀌지 않는 그래프라 잠금 없이 읽음')]],
   [('a.r', 'b.l'), ('b.r', 'c.l'), ('c.b', 'd.t'), ('d.l', 'e.r'), ('e.l', 'f.r'), ('f.b', 'g.t'), ('g.r', 'h.l'), ('h.r', 'i.l')], []),
 'flow-ariadne-core': ('언리얼 플러그인과 C++20 코어의 경계', [
   [('a', 424, 680, 'Slate 위젯', '코어가 준 스냅샷을 그리고 마우스 입력을 전달'), ('b', 1176, 680, 'Compat', '엔진 버전별 API 차이를 한 폴더에 모음')],
   [('c', C, 820, 'C ABI 경계', '플러그인과 코어가 통신하는 유일한 통로', 'm')],
   [('d', FL, 440, '분석', 'tree-sitter로 파싱하고 호출 그래프를 해석'), ('e', C, 440, '저장', 'SQLite를 정적 링크해 외부 설치 없이 동작'), ('f', FQ, 440, '화면 계산', '배치, 그리기 명령, 클릭 판정을 처리')]],
   [('x.b', 'c.t', None, 'both'), ('c.b', 'y.t', None, 'both')], [('x', '언리얼 플러그인', 0, 0), ('y', 'C++20 코어 (언리얼 헤더 없음, CMake 단독 테스트)', 2, 2)]),
 'flow-ariadne-diff': ('바뀐 함수의 영향을 모아 검수하는 흐름', [
   [('a', C, 760, '바뀐 함수', 'AI나 사람이 고친 함수를 변경 전과 비교해 찾음', 'm')],
   [('b', FL, 440, '호출자', '바뀐 함수를 부르는 C++ 함수'), ('c', C, 440, '깨질 수 있는 BP', '확실과 추정 두 등급으로 구분해 경고'), ('d', FQ, 440, '시스템 간 의존', '이번 변경으로 새로 생긴 의존과 순환')],
   [('e', C, 860, '변경 목록과 3D 보드', '무엇이 바뀌었고 어디까지 번졌는지 사람이 확인', 'm')]],
   [('a.b', 'x.t'), ('x.b', 'e.t')], [('x', '컴파일 전, 에셋 로드 없이 계산', 1, 1)]),
 'flow-ariadne-baseline': ('기준점과 지금 코드를 비교하고 확인을 기억하는 흐름', [
   [('a', L, 450, '기준점 고르기', '지난 실행, 마지막 컴파일, 고정한 시점, Git 커밋'), ('b', C, 450, '이전 상태 재구성', '달라진 파일만 다시 파싱해 그때의 그래프를 만듦', 'm'), ('c', Q, 450, '지금 그래프와 비교', '함수, 연결, 시스템 의존의 차이를 찾음')],
   [('d', C, 600, '확인한 뒤에 또 바뀌었나', '확인할 때의 상태와 지금을 비교', 'd')],
   [('e', 340, 600, '확인한 상태 유지', '기준점을 바꿔도 다시 묻지 않음'), ('f', 1260, 600, '확인할 항목으로 표시', '변경 목록과 상태 줄 배지에 나타남', 'm')]],
   [('a.r', 'b.l'), ('b.r', 'c.l'), ('c.b', 'd.r'), ('d.l', 'e.t', N), ('d.b', 'f.t', Y)], []),
 'flow-ariadne-board': ('3D 보드의 자리와 남은 변경을 정하는 흐름', [
   [('a', L, 450, '그래프와 변경 목록', '목록과 3D가 같은 데이터를 사용'), ('b', C, 450, '기억한 자리가 있나', '판과 블록마다 확인', 'd'), ('c', Q, 450, '있던 자리에 그대로', '클래스를 더하거나 지워도 움직이지 않음')],
   [('d', C, 760, '가장 가까운 빈 자리', '가운데부터 정수로 계산해 어느 PC에서나 같은 자리', 'm')],
   [('e', 340, 600, '확인할 변경이 남음', '블록이 색을 띠고 솟아 있음'), ('f', 1260, 600, '모두 확인함', '블록이 내려앉고 색이 빠짐', 'm')]],
   [('a.r', 'b.l'), ('b.r', 'c.l', Y), ('b.b', 'd.t', N), ('d.b', 'e.t'), ('d.b', 'f.t')], []),
 # ── Project Luna
 'flow-luna-delete-guard': ('참조 중인 에셋의 삭제를 막고 검토하는 흐름', [
   [('a', L, 440, '에셋 삭제 시도', 'Unity 에디터에서 에셋을 지우려 함'), ('b', C, 460, 'OnWillDeleteAsset', '삭제 직전에 호출되는 함수에서 먼저 막음', 'm'), ('c', Q, 440, '참조 파일 검색', '이 에셋을 쓰는 파일을 모두 찾음')],
   [('d', C, 600, '검토 창에서 확인했나', '참조하는 파일 목록을 보고 결정', 'd')],
   [('e', 340, 600, '에셋 유지', '확인하지 않으면 아무것도 지우지 않음', 'm'), ('f', 1260, 600, '에셋 삭제', '사용자가 확인한 경우에만 지움')]],
   [('a.r', 'b.l'), ('b.r', 'c.l'), ('c.b', 'd.r'), ('d.l', 'e.t', N), ('d.b', 'f.t', Y)], []),
 'flow-luna-rimlight': ('화면 편미분으로 광원 방향을 텍셀 공간으로 바꾸는 흐름', [
   [('a', L, 450, 'UV와 월드 좌표', '프래그먼트 셰이더에서 픽셀마다 받음'), ('b', C, 450, 'ddx / ddy 미분', '2×2 쿼드가 깨지지 않게 discard보다 먼저 계산'), ('c', Q, 450, '야코비안 역변환', 'UV와 월드 변화량의 2×2 행렬을 뒤집음', 'm')],
   [('f', L, 450, '림라이트 출력', '반전이나 회전에도 광원 쪽 외곽에 맺힘', 'm'), ('e', C, 450, 'EdgeAt 외곽 판정', '4방향 알파에 방향 가중치를 얹어 끊김을 막음'), ('d', Q, 450, '텍셀 광원 방향', 'WorldToTexelDir로 월드 광원을 텍셀 공간으로 변환')],
   [('g', C, 1510, 'UV 미분값에 이미 들어 있는 것', 'flipX, 음수 스케일, 아틀라스 회전. 그래서 반전 여부를 셰이더에 따로 넘기지 않음', 'x')]],
   [('a.r', 'b.l'), ('b.r', 'c.l'), ('c.b', 'd.t'), ('d.l', 'e.r'), ('e.l', 'f.r')], []),
 'flow-luna-puddle': ('반사 카메라 없이 한 패스에서 그리는 물웅덩이', [
   [('a', C, 760, '수면 UV', 'PPU 픽셀 격자에 먼저 스냅해 도트 크기를 맞춤')],
   [('b', FL, 440, '배경 반사', '레이어 텍스처를 4-tap 평균해 줄무늬 억제', 'm'), ('c', C, 440, '전경 반사', '캐릭터 등 최대 4개를 역행렬로 직접 샘플링', 'm'), ('d', FQ, 440, '빗방울 파문', '16개로 왜곡하고 반사 Y는 기준선 위로 제한', 'm')],
   [('e', C, 760, '물웅덩이 출력', '반사 카메라와 추가 렌더 타깃 없이 합성')]],
   [('a.b', 'x.t'), ('x.b', 'e.t')], [('x', 'SH_OutsidePuddle.shader, 프래그먼트 셰이더 한 패스', 1, 1)]),
 'flow-luna-nan': ('NaN이 블룸으로 번진 원인과 수정', [
   [('a', 235, 340, '음수 UV0.y', 'Offset_Y 0.33이 원인'), ('b', 612, 340, 'Power(y, 8.2)', '음수가 들어가 NaN이 됨', 'x'), ('c', 989, 340, 'HDR 블룸', 'NaN을 주변 픽셀까지 번지게 함'), ('d', 1365, 340, '깨진 화면', '흰 사각형과 검은 막대로 보임', 'x')],
   [('e', FL, 440, '음수 UV0.y', '셰이더 그래프 구조와 머티리얼 값은 그대로 둠'), ('f', C, 450, '음수를 0으로 자름', '커스텀 함수 끝에 max(y, 0.0)을 추가', 'm'), ('g', FQ, 440, '불꽃 없음으로 처리', 'NaN이 생기지 않고 에디터 테스트로 확인')]],
   [('a.r', 'b.l'), ('b.r', 'c.l'), ('c.r', 'd.l'), ('e.r', 'f.l'), ('f.r', 'g.l')], [('x', '원인', 0, 0), ('y', '수정', 1, 1)]),
 'flow-luna-dialogue': ('CSV 태그를 글자별 스타일로 풀어 정점에 적용하는 흐름', [
   [('a', L, 450, 'CSV 대사', '기획자가 <fx=reproach> 같은 태그로 감정을 지정'), ('b', C, 450, '로드 시 컴파일', '태그를 떨림, 색, 크기 등 글자별 스타일 배열로 변환', 'm'), ('c', Q, 450, '원본 정점 캐시', 'TextMeshPro가 만든 글자 정점을 보관')],
   [('f', L, 450, '정점에 적용', '떨림, 물결, 팝업이 화면에 나타남'), ('e', C, 450, '오프셋 계산', '글자 번호에 2.39996을 곱한 사인 위상으로 흩음', 'm'), ('d', Q, 450, '프레임마다 실행', '문자열을 다시 파싱하지 않고 배열만 읽음')],
   [('g', C, 1510, 'UnityEngine.Random을 쓰지 않음', '게임플레이의 전역 난수 상태를 소비하지 않고, 프레임 레이트가 달라져도 떨림 밀도가 일정', 'x')]],
   [('a.r', 'b.l'), ('b.r', 'c.l'), ('c.b', 'd.t'), ('d.l', 'e.r'), ('e.l', 'f.r')], []),
 'flow-luna-liquid': ('액체 입자를 GPU로 넘겨 도트 스타일로 그리는 흐름', [
   [('a', 260, 430, 'PourManager', '입자의 이동과 충돌을 CPU에서 계산. 다른 팀원이 만든 물리', 'x'), ('b', C, 470, 'SphLiquidRenderer', '위치, 속도, 충격을 입자당 32바이트로 GPU에 전달'), ('c', 1340, 430, 'LiquidBlobSplat', '입자의 밀도와 속도를 텍스처 한 장에 누적')],
   [('d', C, 1000, 'LiquidComposite', '윤곽, 수면, 두께를 구해 픽셀 격자와 단계 명암으로 합성', 'm')],
   [('e', FL, 440, '맥주', '올라오는 탄산과 유입 세기에 따라 쌓이는 거품'), ('f', C, 440, '과즙', '속이 비치지 않는 탁도와 과육'), ('g', FQ, 440, '진', '탄산 없이 맑고 수면만 빛을 반사')]],
   [('a.r', 'b.l'), ('b.r', 'c.l'), ('c.b', 'd.t'), ('d.b', 'x.t')], [('x', '재료별 표현', 2, 2)]),
 'flow-luna-window-rain': ('카메라가 그린 화면을 빗방울로 굴절시키는 흐름', [
   [('b', 800, 760, 'WindowRainSimulation', '빗방울이 맺히고, 합쳐지고, 흘러내리는 움직임을 계산')],
   [('c', 420, 700, '높이 텍스처', '빗방울의 두께를 가상 픽셀 격자에 기록'), ('d', 1180, 700, '물자국 텍스처', '방울이 지나간 자리를 남기고 서서히 말림')],
   [('a', 235, 350, '배경 장면', '카메라가 이미 다 그린 화면'), ('e', 800, 640, 'WindowRainComposite', '화면을 다시 읽어 방울 모양대로 배경을 굴절', 'm'), ('g', 1365, 350, '대사와 메뉴', '나중에 그려져 왜곡되지 않음')],
   [('f', 800, 900, 'WindowRainFeature', '이 합성을 후처리 뒤, UI보다 앞 단계에 넣음')]],
   [('b.b', 'c.t'), ('b.b', 'd.t'), ('c.b', 'e.t'), ('d.b', 'e.t'), ('a.r', 'e.l'), ('f.r', 'g.b'), ('f.t', 'e.b')], []),
 'flow-luna-outside': ('가로등 아래에서 바닥, 캐릭터, 그림자가 함께 반응하는 흐름', [
   [('a', L, 440, '실외 배경', '카메라가 그린 거리 장면'), ('b', C, 460, 'SH_OutsidePuddle', '배경 일부를 수면 기준으로 뒤집어 반사'), ('c', Q, 440, '빗방울 파문', '파문에 맞춰 반사 좌표를 흔듦')],
   [('d', C, 760, 'OutsideShadowLight', '캐릭터의 발 위치를 기준으로 주변 광원을 고름', 'd')],
   [('e', 420, 700, 'SH_CharacterSpriteLit', '빛이 들어오는 쪽 스프라이트 가장자리를 밝힘', 'm'), ('f', 1180, 700, 'OutsideCharacterShadow', '현재 실루엣을 광원 반대쪽 바닥에 투영', 'm')],
   [('g', C, 1000, '픽셀 안개와 Bloom', '지면 가까이에 안개를 깔고 가로등과 반사된 빛을 번지게 함')]],
   [('a.r', 'b.l'), ('b.r', 'c.l'), ('c.b', 'd.r'), ('d.b', 'e.t'), ('d.b', 'f.t'), ('e.b', 'g.t'), ('f.b', 'g.t')], []),
 'flow-luna-csv-import': ('웹 CSV를 검사한 뒤 Unity에 반영하는 흐름', [
   [('a', L, 440, '웹 공통 CSV', '웹 저장소의 shared-csv를 기준 데이터로 씀', 'm'), ('b', C, 460, '커밋 고정', '가져온 커밋과 파일별 해시를 기록'), ('c', Q, 440, '연결 ID 변환', '해시로 된 ID를 읽을 수 있는 이름으로 바꿈')],
   [('d', C, 760, '규칙이 그대로인가', '대본 순서, 선택지 참조, 웹 실행 코드의 변경을 검사', 'd')],
   [('e', L, 440, '반영 거부', '바뀐 규칙을 Unity에 먼저 맞춘 뒤 다시 실행', 'x'), ('f', C, 460, 'Unity 검사', '실제 로딩 코드로 타입과 참조를 확인'), ('g', Q, 440, 'StreamingAssets', '편집용 43개와 구조용 5개를 교체', 'm')]],
   [('a.r', 'b.l'), ('b.r', 'c.l'), ('c.b', 'd.r'), ('d.l', 'e.t', N), ('d.b', 'f.t', Y), ('f.r', 'g.l')], []),
 'flow-luna-csv-run': ('CSV를 읽어 바와 거리의 대화로 실행하는 흐름', [
   [('a', 289, 410, 'CsvDataReader', '목록 표를 먼저 읽고 나머지 표를 비동기로 읽음'), ('b', 780, 470, 'CsvContentCatalog', 'ID로 행을 이어 장면과 스텝을 조립'), ('c', 1286, 440, 'StoryCsvCompiler', '웹 명령을 Unity 실행 명령으로 변환')],
   [('d', C, 1000, 'NewDataLoadManager', '검사를 모두 통과한 뒤에만 데이터를 공개하고 완료를 알림', 'm')],
   [('e', 420, 700, 'StoryScriptRunner', '바에서는 날짜와 영업 단계에 맞는 장면을 순서대로 실행'), ('f', 1180, 700, 'WorldInteractionController', '거리와 집에서는 플레이어가 고른 대상의 대화를 실행')]],
   [('a.r', 'b.l'), ('b.r', 'c.l'), ('x.b', 'd.t'), ('d.b', 'e.t'), ('d.b', 'f.t')], [('x', '로딩', 0, 0)]),
 # ── UE 로컬 LLM 에이전트
 'flow-agent-index': ('엔진 버전에 맞는 소스 인덱스만 연결하는 흐름', [
   [('a', C, 760, '.uproject 확인', '작업 중인 프로젝트가 쓰는 엔진 버전을 읽음')],
   [('b', L, 450, '프로젝트 인덱스', '프로젝트 소스만 따로 모은 인덱스'), ('c', C, 450, '맞는 엔진 인덱스', '같은 버전의 UE 엔진 소스 인덱스를 자동으로 연결', 'm'), ('d', Q, 450, '다른 버전 인덱스', '연결하지 않아 검색 결과에 섞이지 않음', 'x')],
   [('e', C, 860, '소스 검색', '프로젝트 코드와 맞는 버전의 엔진 코드만 결과로 나옴')]],
   [('a.b', 'c.t'), ('b.b', 'e.t'), ('c.b', 'e.t')], []),
 'flow-agent-receipt': ('버전 근거로 쓰기를 허용하거나 거부하는 흐름', [
   [('a', 320, 550, '파일 읽기', '현재 내용을 모델에 전달'), ('b', 850, 400, 'Receipt 발급', '내용 해시로 만들며 30분 동안 유효', 'm'), ('c', 1344, 440, '쓰기 요청', '읽을 때 받은 Receipt를 함께 보냄')],
   [('e', 320, 550, '쓰기 거부', 'FILE_VERSION_CONFLICT 반환, 임의로 병합하지 않음'), ('d', 960, 480, '디스크 해시와 같나', '쓰기 직전에 다시 비교', 'd')],
   [('f', 960, 880, '수정 적용', '새 Receipt를 돌려주고 이전 Receipt는 다시 쓸 수 없음', 'm')]],
   [('a.r', 'b.l'), ('b.r', 'c.l'), ('c.b', 'd.r'), ('d.l', 'e.r', N), ('d.b', 'f.t', Y), ('e.t', 'a.b', '다시 읽기')], []),
 'flow-agent-bundle': ('두 파일 묶음 수정의 검증과 롤백', [
   [('a', L, 440, '파일 잠금', '최대 2개를 경로 정렬 순서로 잠가 데드락을 피함'), ('b', C, 430, '해시가 모두 맞나', '쓰기 전에 전체를 검사', 'd'), ('c', Q, 440, '요청 중단', '두 파일 모두 요청 전 내용을 유지')],
   [('d', C, 760, '파일 수정 적용', '원본 스냅샷을 기록해 두고 헤더와 소스를 함께 수정')],
   [('g', L, 440, '자동 롤백', '기록한 스냅샷으로 되돌려 한쪽만 바뀌지 않게 함', 'm'), ('e', C, 430, '모두 성공했나', '중간 실패를 확인', 'd'), ('f', Q, 440, '번들 적용 완료', '두 파일이 함께 바뀐 상태로 확정')]],
   [('a.r', 'b.l'), ('b.r', 'c.l', N), ('b.b', 'd.t', Y), ('d.b', 'e.t'), ('e.r', 'f.l', Y), ('e.l', 'g.r', N)], []),
 'flow-agent-compact': ('KV Cache를 유지하면서 필요할 때만 대화를 압축하는 흐름', [
   [('b', C, 680, '남은 컨텍스트가 부족한가', '요청마다 6,000토큰 미만인지 확인', 'd')],
   [('c', 340, 600, '앞부분 그대로 유지', '이미 보낸 내용은 고치지 않고 새 내용만 뒤에 추가', 'm'), ('d', 1260, 600, '대화 압축', '지난 대화를 줄여 이어 갈 공간을 확보')],
   [('e', C, 900, '로컬 LLM 서버', '앞부분이 이전 요청과 같으면 KV Cache를 재사용해 처리량을 줄임')]],
   [('b.l', 'c.t', N), ('b.r', 'd.t', Y), ('c.b', 'e.t'), ('d.b', 'e.t')], []),
 'flow-agent-build': ('정적 검사를 먼저 거치는 빌드 루프', [
   [('a', 300, 440, '코드 수정', '모델이 도구로 파일을 고침'), ('b', 850, 460, '정적 사전 검사', '빌드하기 전에 엔진 헤더 기준으로 검사', 'm')],
   [('d', 300, 440, 'UBT 건너뜀', '반드시 실패할 빌드라 시간을 쓰지 않음'), ('c', 850, 460, '확정 오류가 있나', '빌드해도 실패할 오류', 'd'), ('e', 1365, 370, 'UBT 빌드', '실제 빌드를 실행')],
   [('g', 300, 440, '모델에 전달', '첫 오류를 보고 다음 수정을 정함', 'm'), ('f', 1140, 820, '빌드 결과 정리', '종료 코드, 첫 오류의 파일 및 위치, 로그 끝부분, 전체 로그 경로로 나눔')]],
   [('a.r', 'b.l'), ('b.b', 'c.t'), ('c.l', 'd.r', Y), ('c.r', 'e.l', N), ('e.b', 'f.t'), ('f.l', 'g.r'), ('d.b', 'g.t'), ('g.l', 'a.l', None, 'loop')], []),
 'flow-agent-errors': ('오류 코드로 복구 방법을 고르는 흐름', [
   [('a', C, 860, '도구 실패 응답', '표준 오류 코드와 재시도 지침을 구조화된 형식으로 담음', 'm')],
   [('b', C, 640, '파일을 다시 읽어야 하나', '모델이 오류 코드와 지침으로 구분', 'd')],
   [('c', 350, 620, '인자만 보정', '파일은 그대로이므로 잘못된 인자만 고쳐 같은 도구를 다시 호출'), ('d', 1250, 620, '파일 다시 읽기', '읽은 내용이 오래됐으므로 최신 파일로 수정을 다시 계산')]],
   [('a.b', 'b.t'), ('b.l', 'c.t', N), ('b.r', 'd.t', Y)], []),
 'flow-agent-precheck': ('빌드 실패 기록에서 검사 규칙을 만들고 적용하는 흐름', [
   [('a', L, 450, '빌드 실패 51건', '과거 대화 기록의 UBT 호출 57회에서 모음'), ('b', C, 450, '재현 사례 39개', '원인별로 묶어 최소 코드로 재현'), ('c', Q, 450, '검사 규칙 8종', '엔진 헤더를 기준으로 오류를 찾는 규칙을 추가', 'm')],
   [('d', C, 640, '항상 실패하는 오류인가', '모든 엔진 버전에서 실패하는지 기준', 'd')],
   [('e', 340, 600, '빌드 건너뜀', '확정 오류만 막아 정상 빌드를 막는 오탐을 피함'), ('f', 1260, 600, '경고만 남기고 빌드', '문맥에 따라 달라지는 항목은 빌드로 확인', 'm')]],
   [('a.r', 'b.l'), ('b.r', 'c.l'), ('c.b', 'd.r'), ('d.l', 'e.t', Y), ('d.b', 'f.t', N)], []),
 'flow-agent-rank': ('검색 후보를 심볼, 제목, 경로 일치로 다시 정렬하는 흐름', [
   [('a', L, 450, '소스와 지침 색인', '기본 900토큰, 심볼은 300토큰으로 겹치게 자름'), ('b', C, 450, 'BM25 후보', '요청한 개수의 20배 이상을 먼저 뽑음'), ('c', Q, 450, '순위 재정렬', '심볼 이름, 제목, 경로가 검색어와 맞는지 점수에 반영', 'm')],
   [('d', C, 640, '하이브리드 옵션을 켰나', '검색을 요청할 때 고르는 옵션', 'd')],
   [('e', 340, 600, '심볼 후보 합치기', '이름이 비슷한 심볼을 찾아 중복 없이 합침'), ('f', 1260, 600, '모델에 전달', '기본값은 앞에서부터 6개', 'm')]],
   [('a.r', 'b.l'), ('b.r', 'c.l'), ('c.b', 'd.r'), ('d.l', 'e.t', Y), ('d.b', 'f.t', N), ('e.r', 'f.l')], []),
 'flow-agent-eval': ('모델을 부르기 전 단계와 모델의 수정을 나눠 채점하는 평가 흐름', [
   [('a', L, 450, '오류 사례 36개', '여러 파일을 함께 고치는 사례 12개 포함'), ('b', C, 450, '정답 코드 빌드', '모델 없이 사례와 빌드 환경부터 확인'), ('c', Q, 450, '정적 자동 수정', '규칙으로 고칠 수 있는 오류를 먼저 처리')],
   [('d', C, 640, 'UBT 빌드를 통과했나', 'UE 5.8에서 실제로 빌드', 'd')],
   [('e', 340, 600, '통과로 기록', '첫 시도와 재시도 뒤 통과를 나눠 셈', 'm'), ('f', 1260, 600, '모델이 수정', '빌드 오류를 받아 고치고 다시 빌드')]],
   [('a.r', 'b.l'), ('b.r', 'c.l'), ('c.b', 'd.r'), ('d.l', 'e.t', Y), ('d.b', 'f.t', N, 'both')], []),
 # ── Hermes Game Dev-Kit
 'flow-kit-delorder': ('지울 파일을 빌드가 깨지지 않는 단계로 나누는 흐름', [
   [('a', L, 450, '지울 목록', '파일, 폴더, 타입 이름을 한 번에 받음'), ('b', C, 450, '의존 관계 수집', 'include, 모듈 목록, 타입 이름으로 사용처를 찾음', 'm'), ('c', Q, 450, '목록 밖 사용처', '지우면 깨지는 코드와 에셋을 따로 알림', 'x')],
   [('d', C, 900, '함께 지울 묶음 만들기', '.h와 .cpp 쌍, 서로 include하는 파일은 한 묶음')],
   [('e', L, 450, '1단계', '남은 파일 중 아무도 쓰지 않는 묶음'), ('f', C, 450, '2단계', '1단계가 사라져 쓰는 곳이 없어진 묶음'), ('g', Q, 450, '마지막 단계', '다른 묶음이 모두 의존하던 묶음')]],
   [('a.r', 'b.l'), ('b.r', 'c.l'), ('b.b', 'd.t'), ('d.b', 'f.t'), ('e.r', 'f.l'), ('f.r', 'g.l')], []),
 'flow-kit-slow': ('v0.4.2가 느렸던 원인 두 가지와 고친 방법', [
   [('a', FL + 96, 700, '파일 전체를 매번 읽음', '같은 폴더의 에셋 조회에 81초', 'x'), ('b', FQ - 96, 700, '코드도 로그처럼 자름', '코드를 읽는 명령 19개의 출력이 모두 잘림', 'x')],
   [('c', FL + 96, 700, '헤더의 이름만 색인', '크기나 수정 시각이 바뀐 파일만 다시 읽음', 'm'), ('d', FQ - 96, 700, '로그와 본문을 구분', '로그는 첫 오류 주변만, 코드는 넉넉히 남김', 'm')],
   [('e', FL + 96, 700, '같은 조회 4.7초', 'v0.4.3에서 다시 측정'), ('f', FQ - 96, 700, '잘린 명령 1개', '대신 모델이 받는 글자 수는 약 4배')]],
   [('a.b', 'c.t'), ('b.b', 'd.t'), ('c.b', 'e.t'), ('d.b', 'f.t')], []),
 'flow-kit-answer': ('답에 적힌 줄 번호를 현재 파일과 대조하는 흐름', [
   [('a', L, 450, '모델의 최종 답', '파일과 줄 번호를 세 곳 이상 적은 답'), ('b', C, 450, '위치와 이름 수집', '줄 번호와 같은 문장에 적힌 코드 이름을 모음'), ('c', Q, 450, '현재 파일과 대조', '경로, 파일 길이, 이름이 있는 줄을 비교', 'm')],
   [('d', C, 760, '맞지 않는 위치가 있나', '근처 8줄 안에 이름이 있으면 맞는 것으로 봄', 'd')],
   [('e', 350, 620, '답 아래에 표시', '본문은 그대로 두고 틀린 위치와 이유를 덧붙임', 'm'), ('f', 1250, 620, '그대로 출력', '덧붙이는 문구 없음')]],
   [('a.r', 'b.l'), ('b.r', 'c.l'), ('c.b', 'd.r'), ('d.l', 'e.t', Y), ('d.b', 'f.t', N)], []),
 'flow-kit-edit': ('파일을 쓰기 전에 생략과 에셋 손상을 막는 흐름', [
   [('a', C, 620, '파일 쓰기 요청', '쓰기 도구, 터미널 명령, 명령줄에 적은 스크립트')],
   [('b', 420, 700, '게임 에셋과 생성 파일', '.uasset, .umap, .generated.h, 이미 있는 .prefab과 .meta'), ('c', 1180, 700, '이미 있는 소스 파일', '생략 주석이 새로 생기거나 80줄 이상이 45% 이하로 줄어듦')],
   [('d', C, 620, '하나라도 해당하나', '', 'd')],
   [('e', 350, 620, '쓰기 전에 차단', '이유를 모델에게 돌려줌', 'm'), ('f', 1250, 620, '그대로 실행', '일반 수정은 막지 않음')]],
   [('a.l', 'b.t'), ('a.r', 'c.t'), ('b.b', 'd.t'), ('c.b', 'd.t'), ('d.l', 'e.t', Y), ('d.r', 'f.t', N)], []),
 'flow-kit-plugins': ('플러그인 네 가지가 Hermes Agent의 어디에 붙는지 보여 주는 그림', [
   [('a', C, 900, 'Hermes Agent', 'NousResearch가 만든 에이전트, 수정하지 않고 그대로 사용')],
   [('b', 207, 290, 'dev-kit', '도구 실행 전후와 답변 직전에 검사', 'm'), ('c', 607, 440, 'unreal-autoindex', '언리얼 코드 검색을 연결'), ('d', 1022, 320, 'fresh-facts', '질문마다 오늘 날짜를 알림'), ('e', 1377, 320, 'calculator', '계산 도구를 추가')],
   [('f', 607, 720, 'UE 로컬 LLM 에이전트의 검색 코드', '읽기 전용으로 묶어 넣음', 'x')]],
   [('b.t', 'a.l'), ('c.t', 'a.b'), ('d.t', 'a.b'), ('e.t', 'a.r'), ('f.t', 'c.b')], []),
 'flow-kit-gate': ('커밋하기 전에 변경 내용을 검사하는 흐름', [
   [('a', L, 450, 'git commit 명령', '별칭과 변수, 옮겨 간 저장소까지 해석'), ('b', C, 450, '커밋될 변경 수집', '이 명령이 실제로 기록할 파일만 모음'), ('c', Q, 450, '항목별 검사', '충돌 표시, 비밀키, 약해진 테스트, 지운 타입, .meta', 'm')],
   [('d', C, 640, '저장소의 gate 설정', '저장소마다 따로 정함', 'd')],
   [('e', 350, 620, '알리기만 함', '결과를 모델에게 보여 주고 커밋은 진행'), ('f', 1250, 620, '커밋을 막음', '확실한 문제가 있으면 커밋 전에 중단', 'm')]],
   [('a.r', 'b.l'), ('b.r', 'c.l'), ('c.b', 'd.r'), ('d.l', 'e.t', 'warn (기본값)'), ('d.b', 'f.t', 'block')], []),
 'flow-kit-refs': ('엔진마다 다른 방법으로 에셋 참조를 찾는 흐름', [
   [('a', C, 760, '지우거나 바꿀 타입', '클래스 이름이나 스크립트 파일')],
   [('b', L, 450, 'Unreal', '.uasset과 .umap 헤더에 적힌 이름'), ('c', C, 450, 'Unity', '.meta의 GUID와 UnityEvent 메서드 이름'), ('d', Q, 450, 'Godot', 'res://와 uid:// 경로, autoload 등록')],
   [('e', C, 900, '사용 중인 에셋 목록', '코드 검색만으로는 보이지 않는 참조까지 표시', 'm')]],
   [('a.l', 'b.t'), ('a.b', 'c.t'), ('a.r', 'd.t'), ('b.b', 'e.l'), ('c.b', 'e.t'), ('d.b', 'e.r')], []),
 'flow-kit-plan': ('코드를 고치기 전에 계획을 저장소와 대조하는 흐름', [
   [('a', L, 450, '계획 작성', '단계마다 파일, 바꾸는 것, 확인 방법을 적음'), ('b', C, 450, 'plan_check', '정해진 양식을 항목별로 읽음', 'm'), ('c', Q, 450, '저장소와 대조', '파일과 이름의 존재, 인용한 줄, 삭제 순서')],
   [('d', C, 640, '맞지 않는 항목이 있나', '', 'd')],
   [('e', 350, 620, '고칠 항목을 돌려줌', '모델이 계획을 고친 뒤 다시 검사'), ('f', 1250, 620, '계획대로 진행', '코드 수정은 이 뒤에 시작', 'm')]],
   [('a.r', 'b.l'), ('b.r', 'c.l'), ('c.b', 'd.r'), ('d.l', 'e.t', Y), ('d.b', 'f.t', N)], []),
 'flow-kit-delete': ('스크립트에 숨은 폴더 삭제를 확인하는 흐름', [
   [('a', L, 450, '명령줄 속 스크립트', 'python -c, node -e, 인코딩된 PowerShell'), ('b', C, 450, '삭제 대상 해석', '코드를 읽어 지우는 경로를 찾음', 'm')  , ('c', Q, 450, '제외', '임시 폴더, 빌드 산출물, 아직 없는 폴더', 'x')],
   [('d', C, 640, '폴더를 통째로 지우나', '', 'd')],
   [('e', 350, 620, '사람에게 확인', 'rm -rf와 똑같이 실행 전에 물어봄', 'm'), ('f', 1250, 620, '그대로 실행', '파일 하나를 지울 때는 메모만 붙임')]],
   [('a.r', 'b.l'), ('b.r', 'c.l'), ('b.b', 'd.t'), ('d.l', 'e.t', Y), ('d.r', 'f.t', N)], []),
 'flow-kit-workspace': ('첫 턴에 작업 폴더의 엔진을 알려 주는 흐름', [
   [('a', C, 760, '첫 턴의 작업 폴더', '1~2단계 하위 폴더까지 프로젝트 파일을 찾음')],
   [('d', C, 640, '어떤 프로젝트인가', '', 'd')],
   [('b', 214, 350, 'Unreal', '.uproject와 엔진 버전'), ('c', 605, 350, 'Unity', '에디터 버전과 잠금 상태'), ('e', 996, 350, 'Godot', 'project.godot 위치'), ('f', 1387, 350, '일반 폴더', '엔진 도구를 쓰지 않음')],
   [('g', C, 1000, '모델에게 전달', '맞는 엔진의 도구와 검사만 쓰도록 첫 턴에 적어 줌', 'm')]],
   [('a.b', 'd.t'), ('d.l', 'b.t'), ('d.b', 'c.t'), ('d.b', 'e.t'), ('d.r', 'f.t'), ('b.b', 'g.l'), ('c.b', 'g.t'), ('e.b', 'g.t'), ('f.b', 'g.r')], []),
}


# 상자가 많은 그림은 따로 줄인다: (제목, 설명, 설명 줄 간격, 안쪽 여백, 상자 위아래 여백)
SIZE = {'flow-mjs-finish': (34, 28, 36, 24, 5), 'flow-luna-window-rain': (37, 31, 40, 28, 5)}


def sequence():
    """낙관적 동시성 제어: 모델, 서버, 사람 사이의 순서."""
    f = Fig('flow-agent-conflict', '사람이 고친 파일을 이전 Receipt로 덮어쓰지 못하게 하는 순서')
    X = {'m': 250, 's': 850, 'h': 1380}
    for x in X.values():
        f.back.append(f'<path d="M{x} 110V876" stroke="#fff" stroke-opacity=".3" stroke-width="2" stroke-dasharray="9 8"/>')
    for k, t in (('m', '모델'), ('s', '서버와 파일'), ('h', '사람')):
        f.node(k, X[k], 28, 360, 80, t, [], 'm' if k == 's' else 'n')
    rows = [('m', 's', '파일 읽기', '현재 내용을 요청'), ('s', 'm', 'Receipt A', '읽은 시점의 내용 해시'),
            ('h', 's', '에디터에서 파일 수정', '해시가 달라짐'), ('m', 's', 'Receipt A로 쓰기', '옛 내용 기준의 수정'),
            ('s', 'm', 'FILE_VERSION_CONFLICT', '쓰기를 거부하고 사람의 수정을 유지'), ('m', 's', '다시 읽고 수정 재계산', '최신 내용 기준'),
            ('s', 'm', 'Receipt B', '새 내용 해시'), ('m', 's', 'Receipt B로 쓰기', '해시가 같아 적용')]
    for i, (a, b, t, d) in enumerate(rows):
        y = 180 + i * 94
        s = 1 if X[b] > X[a] else -1
        f.line([(X[a] + 6 * s, y), (X[b] - 6 * s, y)])
        cx = (X[a] + X[b]) / 2
        f.back.append(text(B, t, 35, y - 13, '#FFB4C6' if 'CONFLICT' in t else T['ink'], cx, True))
        f.back.append(text(R, d, 29, y + 34, T['sub'], cx, True))
    f.save()


def prompt():
    """프롬프트 블록 순서를 기존 방식과 나란히 비교."""
    f = Fig('flow-agent-prompt', '매 턴 바뀌는 블록의 위치에 따른 KV Cache 재사용')
    cols = [('x', 406, 36, '기존', [('시스템 프롬프트', '이전 요청과 같음', 'n'), ('참조 문서와 작업 메모', '매 턴 내용이 바뀌는데 앞쪽에 끼어듦', 'x'), ('이전 대화', '내용은 같지만 앞이 달라져 다시 처리', 'n'), ('새 메시지', '이번 턴에 추가된 내용', 'n')],
             ('KV Cache 무효화', '바뀐 지점부터 뒤를 매번 다시 프리필', 'x')),
            ('y', 1194, 824, 'Append-Only', [('시스템 프롬프트', '이전 요청과 같음', 'n'), ('참조 및 도구 블록', '한 번 보낸 자리에 고정하고 고치지 않음', 'm'), ('이전 대화', '앞부분이 그대로라 다시 처리하지 않음', 'n'), ('새 컨텍스트', '새로 생긴 내용은 항상 맨 뒤에 추가', 'm')],
             ('KV Cache 재사용', '새로 붙은 뒷부분만 처리', 'm'))]
    for id, cx, x, label, blocks, res in cols:
        f.frame(id, 70, 574, label, x, 740)
        for i, (t, d, k) in enumerate(blocks):
            f.node(f'{id}{i}', cx, 90 + i * 136, 700, 126, t, f.lines(700, t, d, k), k)
        f.node(f'{id}r', cx, 704, 740, 150, res[0], f.lines(740, *res), res[2])
        f.edge(f'{id}.b', f'{id}r.t')
    f.save()


if __name__ == '__main__':
    for name, (title, rows, edges, frames) in D.items():
        base = TS, DS, LH, PAD, VP
        TS, DS, LH, PAD, VP = SIZE.get(name, base)
        f = Fig(name, title)
        f.rows(rows, frames)
        for e in edges:
            f.edge(*e)
        f.save()
        TS, DS, LH, PAD, VP = base
    sequence()
    prompt()
    print(len(D) + 2, '개')
