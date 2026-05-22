import { parseDocument } from 'yaml';
import { collectionSchema, reuseAssetSchema, roleSchema } from '../../schemas/content';
import type {
  CatalogCollection,
  CatalogContent,
  CatalogItem,
  CatalogRole,
  ExploreItem,
  TaxonomyEntry
} from '../types/content';

interface RawContentFile {
  sourcePath: string;
  markdown: string;
}

interface ParsedMarkdown {
  frontmatter: unknown;
  body: string;
}

type TaxonomyField =
  | 'roles'
  | 'tools'
  | 'domains'
  | 'businessAreas'
  | 'tags'
  | 'relatedTools'
  | 'relatedBusinessAreas';

const markdownModules = import.meta.glob<string>('../../content/**/*.{md,mdx}', {
  eager: true,
  import: 'default',
  query: '?raw'
});

const frontmatterPattern = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/;

export const toKebabId = (value: string): string =>
  value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const getSlugFromPath = (sourcePath: string): string => {
  const filename = sourcePath.split(/[\\/]/).pop() ?? sourcePath;
  return filename.replace(/\.(md|mdx)$/i, '');
};

const parseMarkdownFile = ({ sourcePath, markdown }: RawContentFile): ParsedMarkdown => {
  const match = frontmatterPattern.exec(markdown);

  if (!match) {
    throw new Error(`${sourcePath}: missing YAML frontmatter block.`);
  }

  const document = parseDocument(match[1]);

  if (document.errors.length > 0) {
    const details = document.errors.map((error) => error.message).join('; ');
    throw new Error(`${sourcePath}: invalid YAML frontmatter. ${details}`);
  }

  return {
    frontmatter: document.toJSON(),
    body: markdown.slice(match[0].length).trim()
  };
};

const normalizeValues = (values: string[]): string[] => values.map(toKebabId).filter(Boolean);

const createTaxonomyEntries = (contents: CatalogContent[], fields: TaxonomyField[]): TaxonomyEntry[] => {
  const entries = new Map<string, TaxonomyEntry>();

  for (const content of contents) {
    for (const field of fields) {
      const values = content[field as keyof CatalogContent];

      if (!Array.isArray(values)) {
        continue;
      }

      for (const label of values) {
        if (typeof label !== 'string') {
          continue;
        }

        const id = toKebabId(label);
        const existing = entries.get(id);

        if (existing) {
          existing.count += 1;
        } else {
          entries.set(id, { id, label, count: 1 });
        }
      }
    }
  }

  return [...entries.values()].sort((first, second) => first.label.localeCompare(second.label));
};

const rawFiles: RawContentFile[] = Object.entries(markdownModules).map(([sourcePath, markdown]) => ({
  sourcePath,
  markdown
}));

const assets = rawFiles.flatMap((file): CatalogItem[] => {
  if (!file.sourcePath.includes('/prompts/') && !file.sourcePath.includes('/rules/') && !file.sourcePath.includes('/skills/')) {
    return [];
  }

  const parsed = parseMarkdownFile(file);
  const result = reuseAssetSchema.safeParse(parsed.frontmatter);

  if (!result.success) {
    throw new Error(`${file.sourcePath}: ${result.error.issues.map((issue) => issue.message).join('; ')}`);
  }

  return [
    {
      ...result.data,
      contentKind: 'asset',
      body: parsed.body,
      sourcePath: file.sourcePath,
      slug: getSlugFromPath(file.sourcePath),
      roleIds: normalizeValues(result.data.roles),
      toolIds: normalizeValues(result.data.tools),
      domainIds: normalizeValues(result.data.domains),
      businessAreaIds: normalizeValues(result.data.businessAreas),
      tagIds: normalizeValues(result.data.tags)
    }
  ];
});

const roles = rawFiles.flatMap((file): CatalogRole[] => {
  if (!file.sourcePath.includes('/roles/')) {
    return [];
  }

  const parsed = parseMarkdownFile(file);
  const result = roleSchema.safeParse(parsed.frontmatter);

  if (!result.success) {
    throw new Error(`${file.sourcePath}: ${result.error.issues.map((issue) => issue.message).join('; ')}`);
  }

  return [
    {
      ...result.data,
      contentKind: 'role',
      body: parsed.body,
      sourcePath: file.sourcePath,
      slug: getSlugFromPath(file.sourcePath),
      tagIds: normalizeValues(result.data.tags),
      relatedToolIds: normalizeValues(result.data.relatedTools),
      relatedBusinessAreaIds: normalizeValues(result.data.relatedBusinessAreas)
    }
  ];
});

const collections = rawFiles.flatMap((file): CatalogCollection[] => {
  if (!file.sourcePath.includes('/collections/')) {
    return [];
  }

  const parsed = parseMarkdownFile(file);
  const result = collectionSchema.safeParse(parsed.frontmatter);

  if (!result.success) {
    throw new Error(`${file.sourcePath}: ${result.error.issues.map((issue) => issue.message).join('; ')}`);
  }

  return [
    {
      ...result.data,
      contentKind: 'collection',
      body: parsed.body,
      sourcePath: file.sourcePath,
      slug: getSlugFromPath(file.sourcePath),
      roleIds: normalizeValues(result.data.roles),
      toolIds: normalizeValues(result.data.tools),
      domainIds: normalizeValues(result.data.domains),
      businessAreaIds: normalizeValues(result.data.businessAreas),
      tagIds: normalizeValues(result.data.tags)
    }
  ];
});

const allContent: CatalogContent[] = [...assets, ...roles, ...collections];
const itemById = new Map(assets.map((item) => [item.id, item]));
const roleById = new Map(roles.map((role) => [role.id, role]));
const collectionById = new Map(collections.map((collection) => [collection.id, collection]));
const contentById = new Map(allContent.map((content) => [content.id, content]));

const exploreItems: ExploreItem[] = [
  ...assets.map((item): ExploreItem => ({ ...item })),
  ...collections.map(
    (collection): ExploreItem => ({
      ...collection,
      type: 'collection'
    })
  )
];

const exploreItemById = new Map(exploreItems.map((item) => [item.id, item]));

export const getAllItems = (): CatalogItem[] => [...assets];

export const getAllExploreItems = (): ExploreItem[] => [...exploreItems];

export const getItemById = (id: string): CatalogItem | undefined => itemById.get(toKebabId(id));

export const getExploreItemById = (id: string): ExploreItem | undefined => exploreItemById.get(toKebabId(id));

export const getItemsByType = (type: CatalogItem['type']): CatalogItem[] =>
  assets.filter((item) => item.type === type);

export const getAllRoles = (): CatalogRole[] => [...roles];

export const getRoleById = (id: string): CatalogRole | undefined => roleById.get(toKebabId(id));

export const getAllTools = (): TaxonomyEntry[] => createTaxonomyEntries(allContent, ['tools', 'relatedTools']);

export const getAllBusinessAreas = (): TaxonomyEntry[] =>
  createTaxonomyEntries(allContent, ['businessAreas', 'relatedBusinessAreas']);

export const getAllDomains = (): TaxonomyEntry[] => createTaxonomyEntries(allContent, ['domains']);

export const getAllTags = (): TaxonomyEntry[] => createTaxonomyEntries(allContent, ['tags']);

export const getCollections = (): CatalogCollection[] => [...collections];

export const getCollectionById = (id: string): CatalogCollection | undefined => collectionById.get(toKebabId(id));

export const getCollectionItems = (collectionId: string): CatalogItem[] => {
  const collection = collectionById.get(toKebabId(collectionId));

  if (!collection) {
    return [];
  }

  return collection.items.flatMap((itemId) => {
    const item = itemById.get(itemId);
    return item ? [item] : [];
  });
};

export const getExploreItemsForRole = (roleId: string): ExploreItem[] => {
  const normalizedRoleId = toKebabId(roleId);
  return exploreItems.filter((item) => item.roleIds.includes(normalizedRoleId));
};

export const getExploreItemsForTool = (toolId: string): ExploreItem[] => {
  const normalizedToolId = toKebabId(toolId);
  return exploreItems.filter((item) => item.toolIds.includes(normalizedToolId));
};

export const getExploreItemsForBusinessArea = (areaId: string): ExploreItem[] => {
  const normalizedAreaId = toKebabId(areaId);
  return exploreItems.filter((item) => item.businessAreaIds.includes(normalizedAreaId));
};

export const getCollectionsForRole = (roleId: string): CatalogCollection[] => {
  const normalizedRoleId = toKebabId(roleId);
  return collections.filter((collection) => collection.roleIds.includes(normalizedRoleId));
};

export const getItemsForRole = (roleId: string): CatalogItem[] => {
  const normalizedRoleId = toKebabId(roleId);
  return assets.filter((item) => item.roleIds.includes(normalizedRoleId));
};

export const getItemsForTool = (toolId: string): CatalogItem[] => {
  const normalizedToolId = toKebabId(toolId);
  return assets.filter((item) => item.toolIds.includes(normalizedToolId));
};

export const getItemsForBusinessArea = (areaId: string): CatalogItem[] => {
  const normalizedAreaId = toKebabId(areaId);
  return assets.filter((item) => item.businessAreaIds.includes(normalizedAreaId));
};

export const getRelatedItems = (itemId: string): CatalogContent[] => {
  const item = itemById.get(toKebabId(itemId));

  if (!item) {
    return [];
  }

  return item.relatedItems.flatMap((relatedItemId) => {
    const relatedItem = contentById.get(relatedItemId);
    return relatedItem ? [relatedItem] : [];
  });
};
