import { createEntryCollection } from './createCollection';

export const posts = createEntryCollection({
  label: 'Posts',
  path: 'src/content/posts/*',
  contentCollection: 'posts',
  imageDirectory: 'src/assets/images/posts',
  imagePublicPath: '../../assets/images/posts/',
});
