"""학습 페이지 셋(GameMath, Shader, Game Algorithm)의 제목을 리틱체 윤곽선(SVG)으로 만든다.

글꼴 파일은 배포할 수 없어서(make_display_titles.py 참고) 제목 글자만 그림으로 바꿔 싣는다.
장 파일(src/{lab,shader,algo}/chapters/*.js)에 적힌 title 과 단계 제목 h 를 읽고, 장마다 파일 하나로 나눠 쓴다.
출력: 장 폴더 옆의 titles/<장 id>.json, 여러 화면이 함께 쓰는 글자는 _.json
리틱체가 설치돼 있지 않은 곳에서는 아무것도 하지 않는다.
"""
import glob, json, os, re, sys
sys.dont_write_bytecode = True   # scripts/__pycache__ 를 만들지 않는다
import make_display_titles as m

SRC = os.path.join(m.ROOT, "src")
FIXED = {   # 폴더: [(글자, 띄어쓰기 폭)]
    "lab": [("Visual GameMath", 1.0), ("시험", .45)],
    "algo": [("Visual Game Algorithm", 1.0), ("먼저 예측하기", .45)],
    "shader": [("Visual Shader", 1.0), ("먼저 예측하기", .45)],
}

def draw(font, text, space):
    m.SPACE_SCALE = space
    return m.line_path(font, text)

if __name__ == "__main__":
    font = m.load("Regular")
    if font is None:
        print("[lab-titles] REATIC-Regular.ttf 가 없어 건너뜀")
        sys.exit(0)
    jobs = {(d, "_"): items for d, items in FIXED.items()}
    for p in sorted(p for d in FIXED for p in glob.glob(os.path.join(SRC, d, "chapters", "*.js"))):
        cid = os.path.basename(p)[:-3]
        if cid == "index":
            continue
        src = open(p, encoding="utf-8").read()
        texts = re.findall(r"^  title: '([^']+)'", src, re.M) + re.findall(r"\{ h: '([^']+)'", src)
        jobs[os.path.basename(os.path.dirname(os.path.dirname(p))), cid] = [(t, .45) for t in dict.fromkeys(texts)]
    size = n = 0
    for (d, cid), items in jobs.items():
        out = {}
        for text, space in items:
            g = draw(font, text, space)
            if g is None:
                print(f"[lab-titles] 리틱체에 없는 글자가 있어 본문 글꼴로 둠: {text!r}")
                continue
            out[text] = g
        dst = os.path.join(SRC, d, "titles", f"{cid}.json")
        new = json.dumps(out, ensure_ascii=False, separators=(",", ":"), sort_keys=True)
        size += len(new)
        old = open(dst, encoding="utf-8").read() if os.path.exists(dst) else ""
        if new != old:
            os.makedirs(os.path.dirname(dst), exist_ok=True)
            open(dst, "w", encoding="utf-8", newline="\n").write(new)
            n += 1
    if n:
        print(f"[lab-titles] 장 {n}개의 제목을 다시 그림 (전체 {size/1024:.0f} KB)")
