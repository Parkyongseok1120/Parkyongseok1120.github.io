// 프로젝트별 테마. 상세 페이지(ProjectPage)와 다음 프로젝트 띠(NextProject)가 같이 쓴다.
// 여기에 없는 프로젝트는 기본 모습으로 나온다. 스타일은 src/styles/theme-<이름>.css
import titles from '../data/display-titles.generated.json';
import type { Project } from './content';

const THEMES: Record<string, string> = { joe: 'joe', mjs: 'mjs', luna: 'luna', 'ue-local-llm-agent': 'agent' };
export const themeOf = (id: string) => THEMES[id] ?? '';

// Project MJS 는 로고처럼 제목을 두 줄로 쌓는다(두 줄로 그린 그림이 있을 때만)
export function heroTitleOf(p: Project) {
  const two = p.data.title.replace(' ', '\n');
  return themeOf(p.id) === 'mjs' && `Light|${two}` in titles ? two : p.data.title;
}
