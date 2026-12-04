import { collection, fields } from '@keystatic/core';
import { customBlocks } from '../components/customBlocks';
import { publishDateField, displayTimeField } from '../components/glob/TimeFields';
import { peopleField } from '../components/glob/PeopleSelectFields';
import {
  tagsField,
  mediaTypesField,
  previewModeField,
  markdocSizeField,
  createContentField,
  contentDivision,
} from '../components/glob/commonFields';
import type { ContentCollectionName } from '../contentFields';

interface EntryCollectionOptions {
  label: string;
  path: string;
  contentCollection: ContentCollectionName;
  imageDirectory: string;
  imagePublicPath: string;
  includeContentDivision?: boolean;
}

export function createEntryCollection({
  label,
  path,
  contentCollection,
  imageDirectory,
  imagePublicPath,
  includeContentDivision = true,
}: EntryCollectionOptions) {
  const baseSchema = {
    title: fields.text({ label: 'Title', validation: { isRequired: true } }),
    secondTitle: fields.text({ label: 'Second Title (Optional)' }),
    slug: fields.text({
      label: 'URL Slug (파일명/주소)',
      description: 'URL에 사용될 고유 영문 주소 (띄어쓰기 대신 하이픈(-) 사용. 예: my-test-post)',
    }),
    publishDate: publishDateField,
    displayTime: displayTimeField,
    people: peopleField,
    tags: tagsField,
    mediaTypes: mediaTypesField,
    previewMode: previewModeField,
    content: createContentField(contentCollection, imageDirectory, imagePublicPath),
    markdocSize: markdocSizeField,
  };

  return collection({
    label,
    slugField: 'slug',
    path,
    format: { contentField: 'content' },
    columns: ['title', 'publishDate'],
    schema: includeContentDivision
      ? { ...baseSchema, contentDivision, blocks: customBlocks }
      : { ...baseSchema, blocks: customBlocks },
  });
}

interface TaxonomyCollectionOptions {
  label: string;
  path: string;
  nameLabel: string;
}

export function createTaxonomyCollection({
  label,
  path,
  nameLabel,
}: TaxonomyCollectionOptions) {
  return collection({
    label,
    slugField: 'name',
    path,
    columns: ['name', 'description'],
    schema: {
      name: fields.slug({
        name: {
          label: nameLabel,
          description: 'Please use English letters only (no spaces or special characters).',
        },
      }),
      description: fields.text({ label: 'Description' }),
    },
  });
}
