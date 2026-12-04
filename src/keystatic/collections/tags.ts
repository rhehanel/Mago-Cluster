import { createTaxonomyCollection } from './createCollection';

export const tags = createTaxonomyCollection({
  label: 'Tags',
  path: 'src/content/tags/*',
  nameLabel: 'Tag Name',
});
