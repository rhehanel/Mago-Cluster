import { createEntryCollection } from './createCollection';

export const scraps = createEntryCollection({
  label: 'Scraps',
  path: 'src/content/scraps/*',
  contentCollection: 'scraps',
  imageDirectory: 'src/assets/images/scraps',
  imagePublicPath: '../../assets/images/scraps/',
  includeContentDivision: false,
});
