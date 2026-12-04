import { createEntryCollection } from './createCollection';

export const works = createEntryCollection({
  label: 'Works',
  path: 'src/content/works/*',
  contentCollection: 'posts',
  imageDirectory: 'src/assets/images/posts',
  imagePublicPath: '../../assets/images/posts/',
});
