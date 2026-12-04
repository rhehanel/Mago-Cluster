// @ts-ignore - Astro provides this virtual module at build time.
import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

// 💡 4개 컬렉션(posts, works, archives, scraps)이 공유하는 공통 스키마
const baseSchema = ({ image }: any) => z.object({
  title: z.string(),
  secondTitle: z.string().optional(),
  publishDate: z.any(),
  displayTime: z.any().optional(),
  coverImage: image().optional(),
  tags: z.array(z.any()).optional(),
  mediaTypes: z.array(z.any()).optional(),
  previewMode: z.enum(['auto', 'video', 'image', 'text']).optional(),
  people: z.any().optional(),
  markdocSize: z.any().optional(),
  contentDivision: z.boolean().optional(),
  blocks: z.any().optional(),
});

const createContentCollection = (base: string) =>
  defineCollection({
    loader: glob({ pattern: '**/*.{md,mdoc}', base }),
    schema: baseSchema,
  });

const createTaxonomyCollection = (base: string) =>
  defineCollection({
    loader: glob({ pattern: '**/*.{md,mdoc,yaml,json}', base }),
    schema: z.object({
      name: z.string(),
      description: z.string().optional(),
    }),
  });

const people = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdoc}', base: './src/content/people' }),
  schema: z.object({
    name: z.string(),
    coverImage: z.string().optional(),
    tags: z.array(z.any()).optional(),
    markdocSize: z.any().optional(),
    blocks: z.any().optional(),
  }),
});

export const collections = {
  archives: createContentCollection('./src/content/archives'),
  people,
  posts: createContentCollection('./src/content/posts'),
  works: createContentCollection('./src/content/works'),
  scraps: createContentCollection('./src/content/scraps'),
  tags: createTaxonomyCollection('./src/content/tags'),
  mediaTypes: createTaxonomyCollection('./src/content/mediaTypes'),
};
