"""나눔스퀘어 네오(가변, OFL)를 웹용 woff2 두 조각으로 줄인다.

  common: KS X 1001 한글 2,350자 + 라틴·문장부호  (모든 페이지가 받음)
  rest  : 나머지 한글 8,822자                     (그 글자가 나올 때만 받음)

쓰는 법: python scripts/subset_body_font.py [가변 TTF 경로]
경로를 생략하면 이 PC에 설치된 글꼴을 찾는다. 글꼴이 바뀔 때만 다시 돌리면 된다.
"""
import os, sys
from fontTools import subset
from fontTools.ttLib import TTFont

SRC_NAME = "NanumSquareNeo-Variable.ttf"
OUT = os.path.join(os.path.dirname(__file__), "..", "public", "fonts")

def find_src():
    if len(sys.argv) > 1:
        return sys.argv[1]
    for d in (os.path.join(os.environ.get("LOCALAPPDATA", ""), "Microsoft", "Windows", "Fonts"),
              r"C:\Windows\Fonts"):
        p = os.path.join(d, SRC_NAME)
        if os.path.exists(p):
            return p
    sys.exit(f"{SRC_NAME} 을 찾지 못했습니다. 경로를 인자로 주세요.")

def ksx1001_hangul():
    out = []
    for cp in range(0xAC00, 0xD7A4):
        try:
            b = chr(cp).encode("euc_kr")
        except UnicodeEncodeError:
            continue
        # KS X 1001의 한글 영역은 EUC-KR에서 0xB0A1~0xC8FE
        if len(b) == 2 and 0xB0 <= b[0] <= 0xC8 and b[1] >= 0xA1:
            out.append(cp)
    return out

def make(src, name, unicodes):
    opts = subset.Options()
    opts.flavor = "woff2"
    opts.layout_features = ["*"]
    opts.name_IDs = [0, 1, 2, 3, 4, 6, 13, 14]   # 저작권·라이선스 표기 유지
    opts.notdef_outline = True
    font = TTFont(src)
    s = subset.Subsetter(opts)
    s.populate(unicodes=unicodes)
    s.subset(font)
    path = os.path.join(OUT, name)
    font.flavor = "woff2"
    font.save(path)
    print(f"{name}: {len(unicodes)}자, {os.path.getsize(path)/1024:.0f} KB")

if __name__ == "__main__":
    src = find_src()
    os.makedirs(OUT, exist_ok=True)
    common_hangul = ksx1001_hangul()
    assert len(common_hangul) == 2350
    misc = (list(range(0x20, 0x7F)) + list(range(0xA0, 0x100))
            + list(range(0x2010, 0x2028)) + list(range(0x2030, 0x203C))
            + [0x20A9, 0x2122, 0x2190, 0x2191, 0x2192, 0x2193, 0x2212, 0x00D7, 0x2713, 0x25CF, 0x25A0, 0x25B6]
            + list(range(0x3000, 0x3020)) + list(range(0x3131, 0x3164)))
    make(src, "NanumSquareNeo-common.woff2", common_hangul + misc)
    rest = sorted(set(range(0xAC00, 0xD7A4)) - set(common_hangul))
    make(src, "NanumSquareNeo-rest.woff2", rest)
