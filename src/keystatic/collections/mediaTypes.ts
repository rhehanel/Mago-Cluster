import { createTaxonomyCollection } from './createCollection';

export const mediaTypes = createTaxonomyCollection({
  label: 'Media Types',
  path: 'src/content/mediaTypes/*',
  nameLabel: 'Media Type Name',
});
