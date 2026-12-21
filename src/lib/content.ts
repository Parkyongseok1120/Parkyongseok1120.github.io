import { getCollection, getEntry, type CollectionEntry } from 'astro:content';

export type Project = CollectionEntry<'projects'>;
export type Post = CollectionEntry<'blog'>;

/** 공개된 프로젝트. draft 는 개발 화면에서도 빼서, 공개 범위를 정하지 않은 내용이 섞이지 않게 한다. */
export async function getProjects(group?: Project['data']['group']) {
  const all = await getCollection('projects', ({ data }) => !data.draft);
  return all
    .filter((p) => !group || p.data.group === group)
    .sort((a, b) => a.data.order - b.data.order);
}

/** 글. 초안은 개발 화면(npm run dev)에서만 보이고 빌드에서는 빠진다. */
export async function getPosts() {
  const all = await getCollection('blog', ({ data }) => import.meta.env.DEV || !data.draft);
  return all.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

/** 태그 → 주소에 쓰는 이름. C++ → cpp, Unreal Engine → unreal-engine, 한글은 그대로. */
export function tagSlug(tag: string) {
  return tag.trim().toLowerCase().replace(/\+/g, 'p').replace(/#/g, 'sharp').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '') || 'tag';
}

/** 목록 페이지(프로젝트, AI, 블로그, 소개)의 제목·설명·본문 */
export async function getPage(id: 'projects' | 'ai' | 'blog' | 'about') {
  const entry = await getEntry('pages', id);
  return entry!.data;
}

/** 프로젝트 상세 주소. AI 묶음은 /ai/ 아래, 나머지는 /projects/ 아래. */
export function projectUrl(p: Project) {
  return p.data.group === 'ai' ? `/ai/${p.id}/` : `/projects/${p.id}/`;
}

export function fmtDate(d: Date) {
  return d.toISOString().slice(0, 10).replaceAll('-', '.');
}

/** Markdown 본문의 ## 제목을 알약 메뉴용 목록으로. id 는 본문에 넣는 것과 같은 규칙으로 만든다. */
export function slug(text: string) {
  return text.trim().toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, '').replace(/\s+/g, '-');
}
export function headings(mdText: string) {
  return [...(mdText ?? '').matchAll(/^##\s+(.+)$/gm)].map((m) => ({ id: slug(m[1]), label: m[1].trim() }));
}
/** 렌더링된 HTML 의 h2 에 id 를 붙인다. */
export function withIds(html: string) {
  return html.replace(/<h2>(.*?)<\/h2>/g, (_, t) => `<h2 id="${slug(t.replace(/<[^>]+>/g, ''))}">${t}</h2>`);
}
