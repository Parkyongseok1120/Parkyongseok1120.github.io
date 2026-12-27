"""리틱체로 쓴 큰 제목을 SVG 윤곽선(그림)으로 만든다.

리틱체의 라이선스는 이미지 제작에 쓰는 것은 허용하고 글꼴 파일의 수정·가공·재배포는
금지한다. 그래서 글꼴 파일을 사이트에 올리지 않고, 제목 글자만 그림으로 바꿔 싣는다.

어떤 문구를 그릴지는 내용 파일에서 직접 읽는다(따로 목록을 관리하지 않는다).
  src/data/site.json            name, nav 의 게임 수학 이름
  src/data/home.json            hero.title, hero.titleNarrow, intro.title, learning/gamemath/shader/algo.title
  src/data/site.json            labels.closing
  src/content/pages/*.json      title
  src/content/projects/*.json   title (큰 제목은 Light, 카드 이동 버튼은 Regular)
출력: src/data/display-titles.generated.json   (열쇠는 "굵기|문구")

npm run dev / npm run build 가 알아서 돌린다. 리틱체(REATIC-*.ttf)가 설치돼 있지 않은
곳(예: GitHub의 빌드 서버)에서는 아무것도 하지 않고, 그림이 없는 제목은 본문 글꼴로 나온다.
"""
import glob, json, os, sys
try:
    from fontTools.ttLib import TTFont
    from fontTools.pens.svgPathPen import SVGPathPen
    from fontTools.pens.transformPen import TransformPen
    from fontTools.pens.boundsPen import BoundsPen
except ImportError:
    print("[display-titles] fonttools 가 없어 건너뜀 (pip install fonttools)")
    sys.exit(0)

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
FONT_DIRS = (os.path.join(os.environ.get("LOCALAPPDATA", ""), "Microsoft", "Windows", "Fonts"),
             r"C:\Windows\Fonts")
SPACE_SCALE = 0.45   # 정방형 글꼴이라 낱말 사이가 너무 벌어져서 줄인다
_fonts = {}

def load(style):
    if style not in _fonts:
        _fonts[style] = None
        for d in FONT_DIRS:
            p = os.path.join(d, f"REATIC-{style}.ttf")
            if os.path.exists(p):
                _fonts[style] = TTFont(p)
                break
    return _fonts[style]

def line_path(font, text, space=None):
    """한 줄의 윤곽선. lo/hi 는 이 줄이 실제로 차지하는 위아래 범위다.
    g, j, p, q, y 같은 글자는 글꼴이 알려 주는 높이(-120) 아래로 내려가므로 그만큼 상자를 늘려야 잘리지 않는다."""
    cmap, glyphs, hmtx = font.getBestCmap(), font.getGlyphSet(), font["hmtx"]
    lo, hi = font["hhea"].descent, font["hhea"].ascent
    x, parts = 0, []
    for ch in text:
        name = cmap.get(ord(ch))
        if name is None:
            return None          # 리틱체에 없는 글자가 있으면 이 제목은 본문 글꼴로 둔다
        adv = hmtx[name][0]
        if ch == " ":
            x += round(adv * (SPACE_SCALE if space is None else space))
            continue
        pen = SVGPathPen(glyphs, ntos=lambda v: str(int(round(v))))
        glyphs[name].draw(TransformPen(pen, (1, 0, 0, -1, x, 0)))
        parts.append(pen.getCommands())
        bp = BoundsPen(glyphs)
        glyphs[name].draw(bp)
        if bp.bounds:
            lo, hi = min(lo, int(bp.bounds[1])), max(hi, int(bp.bounds[3]))
        x += adv
    return {"d": "".join(parts), "w": x, "lo": lo, "hi": hi}

def read(path):
    try:
        return json.load(open(path, encoding="utf-8"))
    except (OSError, ValueError):
        return {}

def learning_titles(home):
    """메인의 Visual Learning 칸에 쓰는 이름 넷."""
    return [home.get(k, {}).get("title", "").strip() for k in ("learning", "gamemath", "shader", "algo")]

def learning_menu(site):
    """맨 위 메뉴에서 리틱체로 쓰는 이름(Visual Learning)."""
    return [n.get("label", "").strip() for n in site.get("nav", []) if n.get("href") == "/#learning"]

def wanted():
    out = []   # (style, text)
    site = read(os.path.join(ROOT, "src", "data", "site.json"))
    home = read(os.path.join(ROOT, "src", "data", "home.json"))
    out.append(("Regular", site.get("name", "")))
    out.append(("Light", site.get("labels", {}).get("closing", "")))
    hero = home.get("hero", {})
    out += [("Light", hero.get("title", "")), ("Light", hero.get("titleNarrow", ""))]
    out.append(("Regular", home.get("intro", {}).get("title", "")))
    out += [("Regular", t) for t in learning_titles(home)]
    out += [("Regular", t) for t in learning_menu(site)]
    for d in ("pages", "projects"):
        for p in sorted(glob.glob(os.path.join(ROOT, "src", "content", d, "*.json"))):
            title = read(p).get("title", "")
            out.append(("Light", title))
            if os.path.basename(p) == "mjs.json":   # 로고처럼 두 줄로 쌓은 제목도 만든다
                out.append(("Light", title.strip().replace(" ", "\n", 1)))
    # 첫 화면 카드 안의 프로젝트 이동 버튼(작은 글자라 Regular)
    for p in sorted(glob.glob(os.path.join(ROOT, "src", "content", "projects", "*.json"))):
        out.append(("Regular", read(p).get("title", "")))
    return [(s, t.strip()) for s, t in out if t and t.strip()]

if __name__ == "__main__":
    result = {}
    # 영문 두 낱말인 학습 페이지 제목은 줄이면 한 낱말로 읽혀서 글꼴의 띄어쓰기 폭을 그대로 쓴다
    wide = learning_titles(read(os.path.join(ROOT, "src", "data", "home.json")))
    wide += learning_menu(read(os.path.join(ROOT, "src", "data", "site.json")))
    for style, text in wanted():
        font = load(style)
        if font is None:
            print(f"[display-titles] REATIC-{style}.ttf 가 없어 건너뜀")
            sys.exit(0)
        lines = [line_path(font, t.strip(), 1 if text in wide else None) for t in text.split("\n") if t.strip()]
        if any(l is None for l in lines):
            print(f"[display-titles] 리틱체에 없는 글자가 있어 본문 글꼴로 둠: {text!r}")
            continue
        result[f"{style}|{text}"] = {"ascent": font["hhea"].ascent, "descent": font["hhea"].descent, "lines": lines}
    dst = os.path.join(ROOT, "src", "data", "display-titles.generated.json")
    new = json.dumps(result, ensure_ascii=False, separators=(",", ":"), sort_keys=True)
    old = open(dst, encoding="utf-8").read() if os.path.exists(dst) else ""
    if new != old:
        open(dst, "w", encoding="utf-8", newline="\n").write(new)
        print(f"[display-titles] 제목 {len(result)}개 다시 그림 ({len(new)/1024:.1f} KB)")
