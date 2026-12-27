// 장 목록. 장 하나는 chapters/<id>.js 파일 하나이고, 순서와 묶음은 여기서 정한다.
//
// 장 파일의 칸
//   short, title, lead   목록에 쓰는 이름, 화면 제목, 장 소개
//   viz, bar, controls   그래프 캔버스, 위쪽 단추, 값 조절 막대 (HTML)
//   story                단계. h 제목, t 설명, to 이 단계의 값, then 이어서 움직일 값
//   why, uses, mistakes  "더 보기"에 들어가는 글
//   missions             직접 해 보기. t 글, c(S) 끝났는지 판단하는 함수
//   state                처음 값. init(ch) 은 ch.cv 나 ch.o3, ch.ui, ch.calc 를 채운다
//   quiz                 문제를 만드는 함수들. 객관식 {q, o, a, why}, 주관식 {q, n, tol, why}. 서술식은 ../essay.js 에 있다
// 글 안의 §id 는 "4장"처럼 그 장의 번호로 바뀐다.
const mods = import.meta.glob(['./*.js', '!./index.js'], { eager: true, import: 'default' });
const get = (id) => mods[`./${id}.js`];

export const GROUPS = [
  ['기초', ['func', 'pytha', 'dist', 'trig']],
  ['벡터와 행렬', ['vbasic', 'vops', 'matrix', 'xform']],
  ['선형대수', ['basis', 'inverse', 'affine']],
  ['회전', ['cplx', 'eangle', 'quat']],
  ['카메라', ['view', 'proj']],
  ['미적분', ['diff', 'int']],
  ['물리', ['motion', 'rot']],
  ['프로젝트', ['mesh']],
].map(([name, ids]) => [name, ids.map(get).filter(Boolean)]).filter(([, list]) => list.length);
export const CH = GROUPS.flatMap(([, list]) => list);

/** 장 사이의 연결. [먼저 볼 장, 이어지는 장, 이어지는 내용] */
export const EDGES = [
  ['func', 'trig', '각도를 넣는 함수가 sin과 cos'],
  ['func', 'diff', '직선의 기울기에서 곡선의 순간 기울기로'],
  ['func', 'motion', '포물선은 시간에 대한 이차함수'],
  ['pytha', 'dist', '가로와 세로의 차이로 거리 구하기'],
  ['pytha', 'trig', '빗변이 1인 직각삼각형의 두 변이 cos과 sin'],
  ['dist', 'vbasic', '두 점 사이의 거리는 벡터의 크기'],
  ['trig', 'vbasic', '크기와 각도를 성분으로 바꾸기'],
  ['trig', 'vops', '내적의 cos θ와 외적의 sin θ'],
  ['trig', 'xform', '회전 행렬의 성분이 cos과 sin'],
  ['trig', 'cplx', '크기가 1인 복소수는 cos θ + i sin θ'],
  ['trig', 'diff', 'sin을 미분하면 cos'],
  ['vbasic', 'vops', '성분끼리 계산하는 연산'],
  ['vbasic', 'motion', '위치, 속도, 힘은 모두 벡터'],
  ['vops', 'matrix', '행렬 곱의 한 칸은 행과 열의 내적'],
  ['vops', 'basis', '벡터 두 개를 늘이고 더하기'],
  ['vops', 'view', '외적으로 카메라의 세 축 만들기'],
  ['vops', 'rot', '토크는 r과 F의 외적'],
  ['vops', 'mesh', '사면체의 부피와 면의 법선'],
  ['matrix', 'xform', '행렬에 벡터를 곱하면 공간이 변환됨'],
  ['matrix', 'inverse', '곱해서 단위행렬이 되는 행렬 찾기'],
  ['matrix', 'rot', '관성 텐서는 3×3 행렬'],
  ['xform', 'affine', '이동까지 행렬 하나에 담기'],
  ['xform', 'eangle', '축마다 만든 회전 행렬을 이어 곱하기'],
  ['xform', 'mesh', '스케일의 행렬식이 부피 배율'],
  ['basis', 'inverse', '기저 두 개가 겹치면 행렬식이 0'],
  ['basis', 'view', '카메라의 세 축을 기저로 삼아 좌표 구하기'],
  ['inverse', 'view', '카메라 행렬의 역행렬이 뷰 행렬'],
  ['affine', 'view', 'w로 점과 방향을 구분하기'],
  ['affine', 'proj', 'w로 나누는 동차 좌표'],
  ['cplx', 'quat', '회전을 곱셈으로 나타내기'],
  ['eangle', 'quat', '짐벌락이 없는 회전 표현'],
  ['eangle', 'view', '카메라의 회전에서 보는 방향 구하기'],
  ['view', 'proj', '뷰 공간의 점을 화면으로 옮기기'],
  ['diff', 'int', '서로 되돌리는 계산'],
  ['diff', 'motion', '위치를 미분하면 속도, 속도를 미분하면 가속도'],
  ['int', 'motion', '속도를 더해 위치 구하기'],
  ['int', 'rot', '질량을 나눠 더해 무게중심과 관성 구하기'],
  ['int', 'mesh', '사면체를 더해 부피 구하기'],
  ['quat', 'rot', '각속도로 회전을 갱신하기'],
  ['motion', 'rot', '힘과 가속도에서 토크와 각가속도로'],
  ['rot', 'mesh', '메시의 무게중심과 관성'],
];
