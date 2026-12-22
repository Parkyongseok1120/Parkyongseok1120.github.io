// 테마 목록. 색은 themes.css 에 있다. sw 는 고르는 칸에 보여 줄 견본 색(바탕, 벡터 a, b, 결과)이다.
export const THEMES = [
  { id: 'portfolio', name: '포트폴리오', sw: { dark: ['#2b1668', '#86b6ff', '#ffb067', '#62e6c3'], light: ['#e3e0fb', '#1d4ed0', '#9c4308', '#006650'] } },
  { id: 'note', name: '모눈 노트', sw: { dark: ['#17223a', '#8db4ff', '#ffad70', '#63dcbc'], light: ['#ffffff', '#1a3fc4', '#b8420b', '#00705a'] } },
  { id: 'editor', name: '엔진 에디터', sw: { dark: ['#1e2024', '#7db2ff', '#ffa95c', '#4fdcae'], light: ['#dfe2e6', '#1a56ad', '#97440a', '#0a6650'] } },
  { id: 'blueprint', name: '청사진', sw: { dark: ['#0b2f6b', '#a9d0ff', '#ffcb85', '#8df0d2'], light: ['#dce7fa', '#1452b8', '#a6480c', '#006b58'] } },
  { id: 'pixel', name: '픽셀 게임', sw: { dark: ['#242a52', '#7fc4ff', '#ffa963', '#7ff0a0'], light: ['#fff6dc', '#1b52b5', '#a3450a', '#0b6a35'] } },
];

// 화면이 그려지기 전에 실행하는 부분. 고른 적이 없으면 시스템의 밝기 설정을 따른다.
export const BOOT = `(function(){var d=document.documentElement,g=function(k){try{return JSON.parse(localStorage.getItem('vgm-'+k))}catch(e){return null}},t=g('theme'),m=g('mode');d.dataset.theme=${JSON.stringify(THEMES.map((t) => t.id))}.indexOf(t)<0?'portfolio':t;d.dataset.mode=m==='light'||m==='dark'?m:matchMedia('(prefers-color-scheme: light)').matches?'light':'dark'})()`;
