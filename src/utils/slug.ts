export function toEntrySlug(id: string): string {
  return id
    .replace(/\/index$/, '')
    .replace(/\.(mdoc|md|mdx)$/, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-');
}

export function toTaxonomySlug(id: string): string {
  return id
    .replace(/\.(mdoc|md|yaml|json)$/, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-');
}

export function stripContentExtension(id: string): string {
  return id.replace(/\.(mdoc|md|mdx|yaml|json)$/, '');
}

export function extractReferenceValue(value: unknown): string {
  if (typeof value === 'string') return value;
  if (value && typeof value === 'object' && 'value' in value && typeof (value as any).value === 'string') {
    return (value as any).value;
  }
  return '';
}

export function matchesReference(value: unknown, reference: string): boolean {
  const candidate = extractReferenceValue(value);
  return Boolean(candidate && toTaxonomySlug(candidate) === toTaxonomySlug(reference));
}
