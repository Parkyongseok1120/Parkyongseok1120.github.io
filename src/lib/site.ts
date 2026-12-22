// 사이트 문구와 화면 값. 전부 데이터 파일에 있고 관리자 화면(/admin/)에서 고친다.
import siteData from '../data/site.json';
import homeData from '../data/home.json';
import styleData from '../data/style.json';
import { Marked } from 'marked';

export const site = siteData;
export const home = homeData;
export const style = styleData;
export const L = siteData.labels;

/** 미리보기에서 이 요소가 어느 칸의 글인지 알려 주는 표시. 관리자 화면이 이걸 보고 바로 바꿔 그린다. */
export const e = (doc: string, path: string, kind?: 'display' | 'md' | 'tags') =>
  ({ 'data-e': `${doc}:${path}`, ...(kind ? { 'data-e-kind': kind } : {}) });
/** 사진·영상 자리 표시. */
export const eImg = (doc: string, path: string) => ({ 'data-e-img': `${doc}:${path}` });

/** style.json 을 CSS 변수로. 같은 식이 public/admin/admin.js 의 styleVars 에도 있다. */
export function styleVars(s: typeof styleData) {
  return {
    '--k-display': String(s.displayScale),
    '--k-h2': String(s.h2Scale),
    '--card-title': `${s.cardTitleSize}px`,
    '--body-size': `${s.bodySize}px`,
    '--prose-size': `${s.proseSize}px`,
    '--hero-dim': String(s.heroDim),
    '--dark1': s.dark1,
    '--dark2': s.dark2,
    '--pad-max': `${s.pad}px`,
    '--max-w': `${s.maxWidth ?? 1240}px`,
    '--gap-max': `${s.gap ?? 32}px`,
    '--sec-pb-max': `${s.sectionSpace ?? 120}px`,
    '--media-ratio': s.mediaRatio ?? '16 / 9',
    '--radius': `${s.radius}px`,
  };
}

// "19~22ms" 처럼 범위를 적는 물결표가 취소선으로 바뀌지 않게, 취소선은 ~~두 개~~ 일 때만 받는다.
// public/admin/admin.js 의 미리보기도 같은 규칙을 쓴다.
const marked = new Marked({
  tokenizer: {
    del(src) {
      const m = /^~~(?=[^\s~])([\s\S]*?[^\s~])~~(?=[^~]|$)/.exec(src);
      if (!m) return undefined;
      return { type: 'del', raw: m[0], text: m[1], tokens: this.lexer.inlineTokens(m[1]) };
    },
    // `**이름(약어)**만`처럼 닫는 별표 뒤에 조사가 바로 붙어도 굵게 만든다. 나머지는 원래 규칙(false)으로 넘긴다.
    emStrong(src: string) {
      const m = /^\*\*(?=\S)([^*\n]*[^\s*])\*\*(?=[가-힣])/.exec(src);
      if (!m) return false;
      return { type: 'strong', raw: m[0], text: m[1], tokens: this.lexer.inlineTokens(m[1]) };
    },
  } as any,
});
export const md = (text: string) => marked.parse(text ?? '', { async: false }) as string;
export const mdInline = (text: string) => marked.parseInline(text ?? '', { async: false }) as string;

/** 사진이면 false, 영상이면 true */
export const isVideo = (src?: string) => !!src && /\.(mp4|webm)$/i.test(src);
