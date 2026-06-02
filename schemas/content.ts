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

export const variableSchema = z
  .object({
    name: z.string().regex(/^[a-z][a-z0-9_]*$/, 'variable name must be snake_case'),
    label: z.string().min(1),
    type: z.enum(['text', 'textarea', 'select', 'number']).default('text'),
    default: z.string().optional(),
    options: z.array(z.string()).optional(),
    description: z.string().optional(),
    required: z.boolean().default(false)
  })
  .refine((value) => value.type !== 'select' || Boolean(value.options && value.options.length > 0), {
    message: 'select variables must define options'
  });

export const exampleSchema = z.object({
  label: z.string().min(1),
  values: z.record(z.string())
});

export const sourceSchema = z
  .object({
    type: z.enum(['internal', 'external']).default('internal'),
    url: z.string().url().optional(),
    fetchAtBuild: z.boolean().default(false),
    repo: z.string().optional(),
    maintainer: z.string().optional()
  })
  .refine((source) => source.type === 'internal' || Boolean(source.url), {
    message: 'external source requires url'
  });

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
  variables: z.array(variableSchema).optional(),
  examples: z.array(exampleSchema).optional(),
  source: sourceSchema.optional(),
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
export type PromptVariable = z.infer<typeof variableSchema>;
export type PromptExample = z.infer<typeof exampleSchema>;
export type ContentSource = z.infer<typeof sourceSchema>;
