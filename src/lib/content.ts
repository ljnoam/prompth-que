import { getCollection as getAstroCollection } from 'astro:content';
import { getExternalCachedBody } from './external';
import type {
  CatalogCollection,
  CatalogContent,
  CatalogItem,
  CatalogRole,
  ContentSource,
  ExploreItem,
  TaxonomyEntry
} from '../types/content';

type TaxonomyField =
  | 'roles'
  | 'tools'
  | 'domains'
  | 'businessAreas'
  | 'tags'
  | 'relatedTools'
  | 'relatedBusinessAreas';

type ContentEntry = Awaited<ReturnType<typeof getAstroCollection>>[number];

const assetCollectionNames = ['prompts', 'rules', 'skills'] as const;

export const toKebabId = (value: string): string =>
  value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const normalizeValues = (values: string[]): string[] => values.map(toKebabId).filter(Boolean);

const createSourcePath = (collection: string, id: string): string => `content/${collection}/${id}.md`;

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

const assetEntries = (
  await Promise.all(assetCollectionNames.map((collectionName) => getAstroCollection(collectionName)))
).flat();
const roleEntries = await getAstroCollection('roles');
const collectionEntries = await getAstroCollection('collections');

const entryByContentId = new Map<string, ContentEntry>();

const resolveBody = (id: string, source: ContentSource | undefined, fallback: string): string => {
  if (source?.type === 'external' && source.fetchAtBuild) {
    const cached = getExternalCachedBody(id);
    if (cached) return cached;
  }
  return fallback;
};

const assets = assetEntries.map((entry): CatalogItem => {
  entryByContentId.set(entry.data.id, entry);

  return {
    ...entry.data,
    contentKind: 'asset',
    body: resolveBody(entry.data.id, entry.data.source, entry.body ?? ''),
    sourcePath: createSourcePath(entry.collection, entry.id),
    slug: entry.id,
    roleIds: normalizeValues(entry.data.roles),
    toolIds: normalizeValues(entry.data.tools),
    domainIds: normalizeValues(entry.data.domains),
    businessAreaIds: normalizeValues(entry.data.businessAreas),
    tagIds: normalizeValues(entry.data.tags)
  };
});

const roles = roleEntries.map((entry): CatalogRole => {
  entryByContentId.set(entry.data.id, entry);

  return {
    ...entry.data,
    contentKind: 'role',
    body: entry.body ?? '',
    sourcePath: createSourcePath(entry.collection, entry.id),
    slug: entry.id,
    tagIds: normalizeValues(entry.data.tags),
    relatedToolIds: normalizeValues(entry.data.relatedTools),
    relatedBusinessAreaIds: normalizeValues(entry.data.relatedBusinessAreas)
  };
});

const catalogCollections = collectionEntries.map((entry): CatalogCollection => {
  entryByContentId.set(entry.data.id, entry);

  return {
    ...entry.data,
    contentKind: 'collection',
    body: entry.body ?? '',
    sourcePath: createSourcePath(entry.collection, entry.id),
    slug: entry.id,
    roleIds: normalizeValues(entry.data.roles),
    toolIds: normalizeValues(entry.data.tools),
    domainIds: normalizeValues(entry.data.domains),
    businessAreaIds: normalizeValues(entry.data.businessAreas),
    tagIds: normalizeValues(entry.data.tags)
  };
});

const allContent: CatalogContent[] = [...assets, ...roles, ...catalogCollections];
const itemById = new Map(assets.map((item) => [item.id, item]));
const roleById = new Map(roles.map((role) => [role.id, role]));
const collectionById = new Map(catalogCollections.map((collection) => [collection.id, collection]));
const contentById = new Map(allContent.map((content) => [content.id, content]));

const exploreItems: ExploreItem[] = [
  ...assets.map((item): ExploreItem => ({ ...item })),
  ...catalogCollections.map(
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

export const getExploreEntryById = (id: string): ContentEntry | undefined => entryByContentId.get(toKebabId(id));

export const getItemsByType = (type: CatalogItem['type']): CatalogItem[] => assets.filter((item) => item.type === type);

export const getAllRoles = (): CatalogRole[] => [...roles];

export const getRoleById = (id: string): CatalogRole | undefined => roleById.get(toKebabId(id));

export const getAllTools = (): TaxonomyEntry[] => createTaxonomyEntries(allContent, ['tools', 'relatedTools']);

export const getAllBusinessAreas = (): TaxonomyEntry[] =>
  createTaxonomyEntries(allContent, ['businessAreas', 'relatedBusinessAreas']);

export const getAllDomains = (): TaxonomyEntry[] => createTaxonomyEntries(allContent, ['domains']);

export const getAllTags = (): TaxonomyEntry[] => createTaxonomyEntries(allContent, ['tags']);

export const getCollections = (): CatalogCollection[] => [...catalogCollections];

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
  return catalogCollections.filter((collection) => collection.roleIds.includes(normalizedRoleId));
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
