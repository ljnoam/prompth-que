import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { collectionSchema, reuseAssetSchema, roleSchema } from '../schemas/content';

const idFromFrontmatter = ({ data, entry }: { data: Record<string, unknown>; entry: string }): string =>
  typeof data.id === 'string' ? data.id : entry.replace(/\.(md|mdx)$/i, '');

const prompts = defineCollection({
  loader: glob({ pattern: '*.{md,mdx}', base: './content/prompts', generateId: idFromFrontmatter }),
  schema: reuseAssetSchema.refine((data) => data.type === 'prompt', {
    message: 'Prompt files must set type: prompt.'
  })
});

const rules = defineCollection({
  loader: glob({ pattern: '*.{md,mdx}', base: './content/rules', generateId: idFromFrontmatter }),
  schema: reuseAssetSchema.refine((data) => data.type === 'rule', {
    message: 'Rule files must set type: rule.'
  })
});

const skills = defineCollection({
  loader: glob({ pattern: '*.{md,mdx}', base: './content/skills', generateId: idFromFrontmatter }),
  schema: reuseAssetSchema.refine((data) => data.type === 'skill', {
    message: 'Skill files must set type: skill.'
  })
});

const roles = defineCollection({
  loader: glob({ pattern: '*.{md,mdx}', base: './content/roles', generateId: idFromFrontmatter }),
  schema: roleSchema
});

const catalogCollections = defineCollection({
  loader: glob({ pattern: '*.{md,mdx}', base: './content/collections', generateId: idFromFrontmatter }),
  schema: collectionSchema
});

const docs = defineCollection({
  loader: glob({ pattern: '*.md', base: './docs' })
});

export const collections = {
  prompts,
  rules,
  skills,
  roles,
  collections: catalogCollections,
  docs
};
