import Fuse, { type FuseResultMatch, type IFuseOptions } from 'fuse.js';
import { getAllExploreItems } from './content';
import type { ExploreItem } from '../types/content';

export interface SearchResult {
  item: ExploreItem;
  score?: number;
  matches?: readonly FuseResultMatch[];
}

export const searchOptions: IFuseOptions<ExploreItem> = {
  includeMatches: true,
  includeScore: true,
  threshold: 0.35,
  ignoreLocation: true,
  keys: [
    { name: 'title', weight: 3 },
    { name: 'summary', weight: 2 },
    { name: 'tags', weight: 1.6 },
    { name: 'roles', weight: 1.4 },
    { name: 'tools', weight: 1.4 },
    { name: 'domains', weight: 1 },
    { name: 'businessAreas', weight: 1 },
    { name: 'body', weight: 0.8 }
  ]
};

export const createSearchIndex = (items: ExploreItem[] = getAllExploreItems()): Fuse<ExploreItem> =>
  new Fuse(items, searchOptions);

export const searchItems = (query: string, items: ExploreItem[] = getAllExploreItems()): SearchResult[] => {
  const normalizedQuery = query.trim();

  if (!normalizedQuery) {
    return items.map((item) => ({ item }));
  }

  return createSearchIndex(items)
    .search(normalizedQuery)
    .map((result) => ({
      item: result.item,
      score: result.score,
      matches: result.matches
    }));
};
