import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// 프로젝트와 페이지는 JSON 이고 관리자 화면(/admin/)에서 고친다. 블로그 글은 Markdown 이다.
// 칸을 더하거나 빼면 public/admin/schema.js 도 같이 고친다.
const projects = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/projects' }),
  schema: z.object({
    title: z.string(),
    summary: z.string().default(''),
    group: z.enum(['game', 'ai', 'research']),
    order: z.number().default(99),
    period: z.string().default(''),
    team: z.string().default(''),
    role: z.string().default(''),
    stack: z.string().default(''),
    status: z.string().default(''),
    awards: z.string().default(''),
    repo: z.string().default(''),
    video: z.string().default(''), // YouTube 영상 ID
    cover: z.string().default(''), // 대표 캡처
    clip: z.string().default(''), // 화면 틀에 넣을 클립
    clipPoster: z.string().default(''),
    hue: z.number().default(200), // 캡처가 없을 때 그림 자리에 쓰는 색
    work: z.array(z.object({ title: z.string(), desc: z.string().default(''), image: z.string().default('') })).default([]),
    features: z.array(z.object({
      title: z.string(),
      problem: z.string().default(''),
      choice: z.string().default(''),
      result: z.string().default(''),
      clip: z.string().default(''),
      code: z.string().default(''),
      codeLang: z.string().default(''),
      link: z.string().default(''),
    })).default([]),
    progress: z.string().default(''), // 진행 상황과 마일스톤
    verify: z.string().default(''),
    aiSplit: z.object({
      delegated: z.string().default(''),
      mine: z.string().default(''),
      checked: z.string().default(''),
    }).default({ delegated: '', mine: '', checked: '' }),
    retro: z.string().default(''),
    draft: z.boolean().default(false),
  }),
});

const pages = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/pages' }),
  schema: z.object({
    title: z.string(),
    lede: z.string().default(''),
    cover: z.string().default(''),
    portrait: z.string().default(''), // 여기부터 talk, more 는 소개 페이지에만 있다
    talkTitle: z.string().default(''),
    talk: z.array(z.object({ title: z.string().default(''), body: z.string().default(''), project: z.string().default(''), project2: z.string().default('') })).default([]),
    body: z.string().default(''),
    more: z.string().default(''),
  }),
});

const blog = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    tags: z.array(z.string()).default([]),
    summary: z.string().default(''),
    cover: z.string().optional(),
    draft: z.boolean().default(false),
  }),
});

export const collections = { projects, pages, blog };
