"""Visual Shader 의 장을 확인한다. 장을 고친 뒤에 python scripts/check_shader.py 로 실행한다.

- code/<장>.hlsl 의 VSMain 과 PSMain 이 컴파일되는지 (glslangValidator, dxc, fxc 가운데 있는 것으로)
- HLSL 에 나오는 이름과 장의 terms 가 모두 glossary.js 에 있는지
- 단계 설명이 세 문장을 넘지 않는지
- guide.js 의 코드 줄이 .hlsl 에 있고, 단계의 수와 맞는지
- 코드를 읽는 장(reading.js)의 줄마다 읽는 법이 있는지
- 먼저 볼 GameMath 장의 번호와 이름이 지금 GameMath 와 같은지
"""
import glob, os, re, shutil, subprocess, sys, tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SH, LAB = os.path.join(ROOT, "src", "shader"), os.path.join(ROOT, "src", "lab")
read = lambda *p: open(os.path.join(*p), encoding="utf-8").read()
bad = []

def compiler():
    for n in ("glslangValidator", "dxc", "fxc"):
        if shutil.which(n):
            return n, shutil.which(n)
    for n in ("dxc", "fxc"):   # Windows SDK 에 들어 있다
        found = sorted(glob.glob(rf"C:\Program Files (x86)\Windows Kits\10\bin\*\x64\{n}.exe"))
        if found:
            return n, found[-1]
    return None, None

def compile_hlsl(path):
    name, exe = compiler()
    if not exe:
        print("[shader] HLSL 컴파일러가 없어 컴파일 확인을 건너뜀")
        return
    out = os.path.join(tempfile.gettempdir(), "check_shader.bin")
    for stage, entry in (("vs", "VSMain"), ("ps", "PSMain")):
        cmd = {
            "glslangValidator": [exe, "-D", "-V", "-S", {"vs": "vert", "ps": "frag"}[stage], "-e", entry, "-o", out, path],
            "dxc": [exe, "-T", stage + "_6_0", "-E", entry, "-WX", "-Fo", out, path],
            "fxc": [exe, "/nologo", "/WX", "/T", stage + "_5_0", "/E", entry, "/Fo", out, path],
        }[name]
        r = subprocess.run(cmd, capture_output=True, text=True, errors="replace")
        if r.returncode:
            bad.append(f"{os.path.basename(path)} {entry} 컴파일 실패 ({name})\n{r.stdout}{r.stderr}")
        else:
            print(f"[shader] {os.path.basename(path)} {entry} 컴파일됨 ({name})")

terms = set(re.findall(r"^  (\w+): \{", read(SH, "glossary.js"), re.M))
guide = read(SH, "guide.js")
groups = read(LAB, "chapters", "index.js")
order = re.findall(r"'(\w+)'", "".join(re.findall(r"\['[^']+', \[([^\]]+)\]\]", groups)))
for cid, label in re.findall(r"^  (\w+): \['GameMath ([^']+)', '/visual-gamemath/#\1'\]", read(SH, "chapters", "index.js"), re.M):
    short = re.search(r"^  short: '([^']+)'", read(LAB, "chapters", cid + ".js"), re.M).group(1)
    now = f"{order.index(cid) + 1}장 {short}"
    if label != now:
        bad.append(f"MATH 의 {cid}: '{label}' 인데 지금 GameMath 는 '{now}'")

for p in sorted(glob.glob(os.path.join(SH, "chapters", "*.js"))):
    cid = os.path.basename(p)[:-3]
    if cid == "index":
        continue
    src, hlsl = read(p), os.path.join(SH, "code", cid + ".hlsl")
    compile_hlsl(hlsl)
    if not re.search(r"^  title: '", src, re.M):
        bad.append(f"{cid}: title 을 새 줄에 적어야 make_lab_titles.py 가 제목을 만든다")
    names = set(re.findall(r"\b[A-Za-z_]\w*", re.sub(r"//[^\n]*", "", read(hlsl))))
    names |= set(re.findall(r"\{\{(\w+)\}\}", src)) | set(re.findall(r"'(\w+)'", re.search(r"^  terms: \[([^\]]*)\]", src, re.M).group(1)))
    if names - terms:
        bad.append(f"{cid}: glossary.js 에 없는 이름 {sorted(names - terms)}")
    for h, t in re.findall(r"\{ h: '([^']+)', t: `([^`]*)`", src):
        n = len(re.findall(r"다\.(?=\s|$)", t))
        if n > 3:
            bad.append(f"{cid}: '{h}' 설명이 {n}문장")
    if "from '../writing.js'" in src:   # 직접 쓰는 장은 단계의 글이 힌트라서 코드 줄을 따로 두지 않는다
        print(f"[shader] {cid}: 직접 쓰는 장")
        continue
    flat = [" ".join(x.split()) for x in read(hlsl).split("\n")]
    if "from '../reading.js'" in src:
        part = re.search(r"part: '([^']+)'", src)
        shown = flat[next(i for i, x in enumerate(flat) if x.startswith(part.group(1))):] if part else flat
        own, common = re.search(r"^  lines: \[\[[^\n]*\]\],$|^  lines: \[(.*?)^  \]", src, re.M | re.S).group(0), read(SH, "reading.js").split("COMMON = [")[1].split("\n];")[0]
        say = [" ".join(x.split()) for x in re.findall(r"\['([^']+)', '", own + common)]
        for x in shown:
            if x and not re.match(r"//|[{}]", x) and not any(x.startswith(s) for s in say):
                bad.append(f"{cid}: 읽는 법이 없는 줄 '{x}'")
        keys = [k.strip() for h in re.findall(r"hi: '([^']*)'", src) for part_ in h.split(";;") for k in part_.split(">>")]
        keys = [k for k in keys if k and k != "}"] + re.findall(r"', '([^']+)'\]", re.search(r"^  find: .*$", src, re.M).group(0))
        for k in keys + re.findall(r"\['([^']+)', '", own):
            if not any(x.startswith(" ".join(k.split())) for x in shown):
                bad.append(f"{cid}: 코드에 없는 줄 '{k}'")
        print(f"[shader] {cid}: 읽는 장, 줄 {len(shown)}개")
        continue
    rows = re.search(rf"^  {cid}: \[\n(.*?)^  \],", guide, re.M | re.S)
    rows = [r for r in rows.group(1).split("\n") if r.strip()] if rows else []
    if len(rows) != len(re.findall(r"\{ h: ", src)):
        bad.append(f"{cid}: guide.js 의 줄이 {len(rows)}개인데 단계는 {len(re.findall(r'{ h: ', src))}개")
    lines = [" ".join(x.split()) for x in read(hlsl).split("\n")]
    for r in rows:
        m = re.match(r"\s*\['([^']+)',", r)
        if m and not any(x.startswith(" ".join(m.group(1).split())) for x in lines):
            bad.append(f"{cid}: guide.js 의 '{m.group(1)}' 줄이 코드에 없음")
    print(f"[shader] {cid}: 이름 {len(names)}개, 단계 {len(re.findall(r'{ h: ', src))}개")

print("\n".join(["[shader] 고칠 것"] + bad) if bad else "[shader] 모두 통과")
sys.exit(bool(bad))
