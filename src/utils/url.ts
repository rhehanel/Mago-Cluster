export function extractNestedString(
  input: unknown,
  preferredPredicate?: (value: string) => boolean,
): string {
  if (!input) return '';
  if (typeof input === 'string') return input;
  if (typeof input !== 'object') return '';

  const record = input as Record<string, unknown>;
  for (const key of ['link', 'url', 'value'] as const) {
    const candidate = record[key];
    if (typeof candidate === 'string') return candidate;
  }

  for (const value of Object.values(record)) {
    const found = extractNestedString(value, preferredPredicate);
    if (!found || found.includes('native code')) continue;
    if (!preferredPredicate || preferredPredicate(found)) return found;
  }

  return '';
}

export function normalizeExternalOrRelativeLink(rawLink: string): string {
  return rawLink.startsWith('http://') || rawLink.startsWith('https://') || rawLink.startsWith('/')
    ? rawLink
    : '';
}

const isVideoUrlCandidate = (val: string) =>
  val.includes('youtube') ||
  val.includes('youtu.be') ||
  val.includes('vimeo') ||
  val.includes('drive.google.com') ||
  val.startsWith('http');

export function extractVideoUrl(input: unknown): string {
  return extractNestedString(input, isVideoUrlCandidate);
}

export function getVideoEmbedUrl(inputUrl: string): string {
  if (!inputUrl) return '';
  const cleanUrl = inputUrl.trim();

  const ytMatch = cleanUrl.match(
    /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|shorts\/))([\w-]{11})/,
  );
  if (ytMatch?.[1]) {
    return `https://www.youtube.com/embed/${ytMatch[1]}`;
  }

  const vimeoMatch = cleanUrl.match(/(?:vimeo\.com\/|player\.vimeo\.com\/video\/)(\d+)/);
  if (vimeoMatch?.[1]) {
    return `https://player.vimeo.com/video/${vimeoMatch[1]}`;
  }

  const driveMatch = cleanUrl.match(/drive\.google\.com\/file\/d\/([^\/\?]+)/);
  if (driveMatch?.[1]) {
    return `https://drive.google.com/file/d/${driveMatch[1]}/preview`;
  }
  if (cleanUrl.includes('drive.google.com') && cleanUrl.includes('/view')) {
    return cleanUrl.replace(/\/view.*$/, '/preview');
  }

  if (cleanUrl.startsWith('http://') || cleanUrl.startsWith('https://')) {
    return cleanUrl;
  }

  return '';
}
