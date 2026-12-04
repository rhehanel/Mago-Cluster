import { getCollection } from 'astro:content';
import { extractReferenceValue } from './slug';

export type ContentCollectionKey = 'posts' | 'works' | 'archives' | 'scraps';

export async function getAllArchiveEntries() {
  const [posts, works, archives, scraps] = await Promise.all([
    getCollection('posts'),
    getCollection('works'),
    getCollection('archives'),
    getCollection('scraps'),
  ]);

  return [
    ...posts.map((entry) => ({ ...entry, collectionType: 'posts' as const })),
    ...works.map((entry) => ({ ...entry, collectionType: 'works' as const })),
    ...archives.map((entry) => ({ ...entry, collectionType: 'archives' as const })),
    ...scraps.map((entry) => ({ ...entry, collectionType: 'scraps' as const })),
  ];
}

export function matchesTaxonomyItems(
  items: unknown,
  baseName: string,
  displayName: string,
): boolean {
  if (!Array.isArray(items)) return false;
  const baseLower = baseName.toLowerCase();
  const nameLower = displayName.toLowerCase();

  return items.some((item) => {
    const val = extractReferenceValue(item).toLowerCase();
    return val === baseLower || val === nameLower;
  });
}
