// 프로젝트별 테마. 상세 페이지(ProjectPage)와 다음 프로젝트 띠(NextProject)가 같이 쓴다.
// 여기에 없는 프로젝트는 기본 모습으로 나온다. 스타일은 src/styles/theme-<이름>.css
import titles from '../data/display-titles.generated.json';
import type { Project } from './content';
import { colorOf, dress, statusTags } from '../../public/admin/dress.js';

export { colorOf, statusTags };

const THEMES: Record<string, string> = { joe: 'joe', mjs: 'mjs', luna: 'luna', 'ue-local-llm-agent': 'agent', 'hermes-game-dev-kit': 'kit' };
export const themeOf = (id: string) => THEMES[id] ?? '';

// Project MJS 는 로고처럼 제목을 두 줄로 쌓는다(두 줄로 그린 그림이 있을 때만)
export function heroTitleOf(p: Project) {
  const two = p.data.title.replace(' ', '\n');
  return themeOf(p.id) === 'mjs' && `Light|${two}` in titles ? two : p.data.title;
}

// ── 공통 페이지(메인, 프로젝트, AI, 블로그, 소개) ──
// 프로젝트마다 색 이름표를 하나씩 정해 두고 어디서나 같은 색으로 나타낸다. 색은 src/styles/shell.css 의 [data-p]

/** 글 안에 나오는 프로젝트의 색 이름표. 없으면 빈 글자 */
export const colorIn = (text: string, projects: Project[]) =>
  colorOf(projects.find((p) => text.includes(p.data.title))?.id ?? '');

// 표 안의 프로젝트 이름은 리틱체 그림으로 바꾼다. 그림이 없으면 글자 그대로 둔다
const mark = (t: string) => {
  const m = (titles as any)[`Regular|${t}`];
  return m?.lines?.length === 1
    ? `<span class="sr-only">${t}</span><svg viewBox="0 ${-m.ascent} ${m.lines[0].w} ${m.ascent - m.descent}" aria-hidden="true"><path d="${m.lines[0].d}"/></svg>`
    : t;
};

/** 본문(HTML)을 공통 페이지 모양으로. 자세한 규칙은 public/admin/dress.js */
export const dressBody = (html: string, projects: Project[]): string =>
  dress(html, projects.map((p) => ({ id: p.id, title: p.data.title })), mark);
