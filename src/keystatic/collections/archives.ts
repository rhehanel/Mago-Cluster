import { createEntryCollection } from './createCollection';

export const archives = createEntryCollection({
  label: 'archives',
  path: 'src/content/archives/*',
  contentCollection: 'posts',
  imageDirectory: 'src/assets/images/posts',
  imagePublicPath: '../../assets/images/posts/',
});
