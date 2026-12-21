# 포트폴리오 사이트

Astro로 만든 정적 사이트. 설계는 `../DESIGN.md`.

## 띄우기

```
npm install
npm run dev
```

- 사이트: http://localhost:4321/
- 관리자 화면: http://localhost:4321/admin/

## 내용 고치기

관리자 화면(`/admin/`)에서 고친다. 왼쪽이 미리보기, 오른쪽이 고치는 칸이다.

- 칸을 고치면 미리보기에 바로 보인다. 저장은 오른쪽 위 버튼이나 Ctrl+S.
- 미리보기에서 글자나 사진 자리를 누르면 오른쪽의 그 칸으로 간다("편집"일 때). 다른 페이지로 가려면 "이동"을 고르거나 왼쪽 위 목록에서 문서를 고른다.
- 사진이 들어가는 자리는 미리보기에 하늘색 점선과 "사진 자리"로 표시된다.
- 글씨 크기·색·여백은 문서 목록의 "글씨 크기·색·여백"에서 고친다.
- 블로그 글은 `/admin/posts/`(Sveltia CMS)에서 쓴다.

저장되는 곳은 어디서 열었느냐에 따라 다르다.

| 여는 곳 | 로그인 | 저장하면 |
|---|---|---|
| `npm run dev` 로 띄운 localhost | 없음 | 이 PC의 파일이 바뀐다. 공개하려면 git push |
| 배포된 사이트의 `/admin/` | GitHub 토큰 | 저장소에 커밋되고 1~2분 뒤 사이트에 반영 |

토큰은 GitHub → Settings → Developer settings → Fine-grained tokens 에서 이 저장소 하나, Contents: Read and write 로 만든다.

## 파일이 있는 곳

| 무엇 | 어디 |
|---|---|
| 첫 화면 문구·사진 | `src/data/home.json` |
| 이름, 메뉴, 연락처, 공통 이름표 | `src/data/site.json` |
| 글씨 크기·색·여백 | `src/data/style.json` |
| 프로젝트·AI·블로그·소개 페이지의 제목과 본문 | `src/content/pages/*.json` |
| 프로젝트 | `src/content/projects/*.json` |
| 블로그 글 | `src/content/blog/*.md` |
| 사진·클립 | `public/shots/` |
| 관리자 화면 | `public/admin/` (칸 목록은 `schema.js`) |

칸을 새로 만들려면 세 곳을 같이 고친다: 데이터 파일(또는 `src/content.config.ts`), 그 값을 화면에 그리는 `.astro` 파일(`e()`·`eImg()` 표시 포함), `public/admin/schema.js`.

## 글꼴

- 본문: 나눔스퀘어 네오(SIL 오픈 폰트 라이선스). `public/fonts/`에 필요한 글자만 추린 파일이 있다. 다시 만들려면 `python scripts/subset_body_font.py`.
- 큰 제목: 리틱체. 라이선스가 이미지 제작은 허용하고 글꼴 파일 재배포는 금지해서, 글꼴 파일을 싣지 않고 제목 글자를 그림(SVG)으로 바꿔 싣는다.
  - 그림은 `src/data/display-titles.generated.json`. `npm run dev`, `npm run build`, 로컬 관리자 화면의 저장이 `scripts/make_display_titles.py`를 돌려 다시 만든다(Python과 `pip install fonttools`, 리틱체 설치 필요).
  - 배포본 관리자 화면에서 큰 제목을 바꾸면, 저장할 때 이 PC에 설치된 리틱체를 연결할지 묻는다. 연결하면 브라우저가 그림을 만들어 같이 올린다. 글꼴 파일은 올라가지 않는다.
  - 리틱체가 없는 곳에서 바꾼 제목은 본문 글꼴로 나온다.
  - 두 생성기가 같은 결과를 내는지는 `node scripts/check_titles_js.mjs`로 확인한다.

## 관리자 화면이 쓰는 라이브러리

`public/admin/vendor/`에 복사해 둔 것: marked 18.4.2(MIT), opentype.js 2.0.2(MIT). 올리려면 `npm install` 뒤 `node_modules`에서 다시 복사한다(`marked/lib/marked.esm.js`, `opentype.js/dist/opentype.min.mjs`).

## 배포

`.github/workflows/deploy.yml`이 main에 올라온 커밋을 GitHub Pages에 올린다.

`src/data/site.json`의 `noindex`가 켜져 있는 동안은 검색에 나오지 않는다(관리자 화면 → 사이트 공통 → 기본).
