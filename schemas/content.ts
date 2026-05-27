import { z } from 'zod';

export const kebabCaseIdSchema = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'IDs must be unique kebab-case strings.');

export const semverSchema = z
  .string()
  .regex(
    /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/,
    'Version must be a valid semver string.'
  );

export const dateStringSchema = z.preprocess(
  (value) => (value instanceof Date ? value.toISOString() : value),
  z.string().datetime({ offset: true })
);

export const maturitySchema = z.enum(['draft', 'reviewed', 'validated', 'deprecated']);

export const reuseAssetSchema = z.object({
  id: kebabCaseIdSchema,
  type: z.enum(['prompt', 'rule', 'skill']),
  title: z.string().min(3),
  summary: z.string().min(10),
  roles: z.array(z.string().min(1)),
  tools: z.array(z.string().min(1)),
  domains: z.array(z.string().min(1)),
  businessAreas: z.array(z.string().min(1)),
  tags: z.array(z.string().min(1)),
  maturity: maturitySchema,
  author: z.string().min(1),
  version: semverSchema,
  createdAt: dateStringSchema,
  updatedAt: dateStringSchema,
  visibility: z.enum(['internal', 'restricted']),
  relatedItems: z.array(kebabCaseIdSchema).optional().default([])
});

export const roleSchema = z.object({
  id: kebabCaseIdSchema,
  title: z.string().min(3),
  summary: z.string().min(10),
  tags: z.array(z.string().min(1)),
  relatedTools: z.array(z.string().min(1)),
  relatedBusinessAreas: z.array(z.string().min(1))
});

export const collectionSchema = z.object({
  id: kebabCaseIdSchema,
  title: z.string().min(3),
  summary: z.string().min(10),
  roles: z.array(z.string().min(1)),
  tools: z.array(z.string().min(1)),
  domains: z.array(z.string().min(1)),
  businessAreas: z.array(z.string().min(1)),
  tags: z.array(z.string().min(1)),
  items: z.array(kebabCaseIdSchema),
  maturity: maturitySchema
});

export type ReuseAssetInput = z.infer<typeof reuseAssetSchema>;
export type RoleInput = z.infer<typeof roleSchema>;
export type CollectionInput = z.infer<typeof collectionSchema>;
