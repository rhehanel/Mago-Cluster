export type PreviewMode = 'auto' | 'video' | 'image' | 'text';
export type ResolvedPreviewType = 'video' | 'image' | 'text' | 'none';

export interface ResolvedPreview {
  mode: ResolvedPreviewType;
  video: any;
  images: any[];
  excerpt: string;
}

export function extractFirstVideo(data: any, body?: string) {
  const blocks = data?.blocks || [];
  for (const block of blocks) {
    if (!block?.value) continue;
    if (block.discriminant === 'video') {
      return block.value;
    }
  }

  if (body) {
    const videoTagMatch = body.match(/<video[^>]*src=["'](.*?)["']/i);
    if (videoTagMatch?.[1]) {
      return { url: videoTagMatch[1], isDirectFile: true };
    }

    const iframeMatch = body.match(/<iframe[^>]*src=["'](.*?)["']/i);
    if (iframeMatch?.[1]) {
      return { url: iframeMatch[1], isEmbed: true };
    }

    const videoUrlMatch = body.match(/(https?:\/\/[\S]+\.(?:mp4|webm|ogv))/i);
    if (videoUrlMatch?.[1]) {
      return { url: videoUrlMatch[1], isDirectFile: true };
    }
  }

  return null;
}

export function extractAllImages(data: any, body?: string): any[] {
  const images: any[] = [];
  const seen = new Set<string>();

  const pushImage = (img: any) => {
    if (!img) return;
    const key = typeof img === 'string' ? img : img?.src;
    if (key) {
      if (seen.has(key)) return;
      seen.add(key);
    }
    images.push(img);
  };

  if (data?.coverImage) {
    pushImage(data.coverImage);
  }

  const blocks = data?.blocks || [];
  for (const block of blocks) {
    if (!block?.value) continue;
    if (block.discriminant === 'image' && block.value.image) {
      pushImage(block.value.image);
    } else if (
      (block.discriminant === 'rowImages' || block.discriminant === 'columnImages') &&
      Array.isArray(block.value.images)
    ) {
      for (const item of block.value.images) {
        if (item?.image) pushImage(item.image);
      }
    }
  }

  if (body) {
    for (const match of body.matchAll(/!\[.*?\]\((.*?)\)/g)) {
      if (match[1]) pushImage(match[1]);
    }
    for (const match of body.matchAll(/<img[^>]*src=["'](.*?)["']/gi)) {
      if (match[1]) pushImage(match[1]);
    }
  }

  return images;
}

export function extractFirstImage(data: any, body?: string) {
  return extractAllImages(data, body)[0] ?? null;
}

function cleanTextForExcerpt(raw: string): string {
  const plainText = raw
    .replace(/<[^>]*>?/gm, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/[#*_[\]>]/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return plainText.length > 300 ? plainText.substring(0, 300) + '...' : plainText;
}

export function extractExcerpt(body?: string, data?: any): string {
  if (body && body.trim().length > 0) {
    const cleaned = cleanTextForExcerpt(body);
    if (cleaned) return cleaned;
  }

  const blocks = data?.blocks || [];
  for (const block of blocks) {
    if (
      (block?.discriminant === 'textBlock' || block?.discriminant === 'text') &&
      block?.value
    ) {
      const raw =
        typeof block.value.content === 'string'
          ? block.value.content
          : block.value.content?.value || '';
      const cleaned = cleanTextForExcerpt(raw);
      if (cleaned) return cleaned;
    }
  }

  return '';
}

export function resolvePreview(data: any, body?: string): ResolvedPreview {
  const requested: PreviewMode = data?.previewMode || 'auto';
  const video = extractFirstVideo(data, body);
  const images = extractAllImages(data, body);
  const excerpt = extractExcerpt(body, data);

  if (requested === 'video') {
    return {
      mode: video ? 'video' : 'none',
      video,
      images: [],
      excerpt: '',
    };
  }

  if (requested === 'image') {
    return {
      mode: images.length > 0 ? 'image' : 'none',
      video: null,
      images,
      excerpt: '',
    };
  }

  if (requested === 'text') {
    return {
      mode: excerpt ? 'text' : 'none',
      video: null,
      images: [],
      excerpt,
    };
  }

  // Unset ('auto'): Video -> Image -> Text
  if (video) {
    return { mode: 'video', video, images: [], excerpt: '' };
  }
  if (images.length > 0) {
    return { mode: 'image', video: null, images, excerpt: '' };
  }
  if (excerpt) {
    return { mode: 'text', video: null, images: [], excerpt };
  }
  return { mode: 'none', video: null, images: [], excerpt: '' };
}
