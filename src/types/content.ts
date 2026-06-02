import type {
  CollectionInput,
  ContentSource,
  PromptExample,
  PromptVariable,
  ReuseAssetInput,
  RoleInput
} from '../../schemas/content';

export type { ContentSource, PromptExample, PromptVariable };

export type ReuseAssetFrontmatter = ReuseAssetInput;
export type RoleFrontmatter = RoleInput;
export type CollectionFrontmatter = CollectionInput;

export type ReuseAssetType = ReuseAssetFrontmatter['type'];
export type AssetMaturity = ReuseAssetFrontmatter['maturity'];
export type ContentFrontmatter = ReuseAssetFrontmatter | RoleFrontmatter | CollectionFrontmatter;

export interface TaxonomyEntry {
  id: string;
  label: string;
  count: number;
}

export interface CatalogItem extends ReuseAssetFrontmatter {
  contentKind: 'asset';
  body: string;
  sourcePath: string;
  slug: string;
  roleIds: string[];
  toolIds: string[];
  domainIds: string[];
  businessAreaIds: string[];
  tagIds: string[];
}

export interface CatalogRole extends RoleFrontmatter {
  contentKind: 'role';
  body: string;
  sourcePath: string;
  slug: string;
  tagIds: string[];
  relatedToolIds: string[];
  relatedBusinessAreaIds: string[];
}

export interface CatalogCollection extends CollectionFrontmatter {
  contentKind: 'collection';
  body: string;
  sourcePath: string;
  slug: string;
  roleIds: string[];
  toolIds: string[];
  domainIds: string[];
  businessAreaIds: string[];
  tagIds: string[];
}

export type CatalogContent = CatalogItem | CatalogRole | CatalogCollection;

export type ExploreItemType = ReuseAssetType | 'collection';

export interface ExploreItem {
  id: string;
  title: string;
  summary: string;
  type: ExploreItemType;
  maturity: AssetMaturity;
  version?: string;
  author?: string;
  createdAt?: string;
  updatedAt?: string;
  variables?: PromptVariable[];
  examples?: PromptExample[];
  source?: ContentSource;
  relatedItems?: string[];
  roles: string[];
  tools: string[];
  domains: string[];
  businessAreas: string[];
  tags: string[];
  body: string;
  sourcePath: string;
  slug: string;
  roleIds: string[];
  toolIds: string[];
  domainIds: string[];
  businessAreaIds: string[];
  tagIds: string[];
}
