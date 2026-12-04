import { getCollection } from 'astro:content';
import { stripContentExtension, toEntrySlug, toTaxonomySlug } from './slug';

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

const ROUTE_COLLECTIONS = [
  'posts',
  'works',
  'archives',
  'scraps',
  'people',
  'tags',
  'mediaTypes',
] as const;

let internalRouteTitlesPromise: Promise<Map<string, string>> | null = null;

async function getInternalRouteTitleMap(): Promise<Map<string, string>> {
  if (!internalRouteTitlesPromise) {
    internalRouteTitlesPromise = (async () => {
      const map = new Map<string, string>([
        ['/', 'Home'],
        ['/sitemap', 'Index'],
      ]);

      const results = await Promise.all(
        ROUTE_COLLECTIONS.map(async (col) => ({
          col,
          entries: await getCollection(col),
        }))
      );

      for (const { col, entries } of results) {
        const isTaxonomy = col === 'people' || col === 'tags' || col === 'mediaTypes';
        for (const entry of entries as any[]) {
          const title = (entry.data?.title || entry.data?.name || '').trim();
          if (!title) continue;

          const slug = isTaxonomy ? toTaxonomySlug(entry.id) : toEntrySlug(entry.id);
          const rawBase = stripContentExtension(entry.id).toLowerCase();
          if (slug) map.set(`/${col}/${slug}`.toLowerCase(), title);
          if (rawBase) map.set(`/${col}/${rawBase}`.toLowerCase(), title);
        }
      }

      return map;
    })();
  }

  return internalRouteTitlesPromise;
}

const externalTitleCache = new Map<string, Promise<string>>();

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&#(\d+);/g, (_, dec) => {
      const code = Number(dec);
      return Number.isFinite(code) ? String.fromCodePoint(code) : _;
    })
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : _;
    })
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&apos;|&#039;/gi, "'");
}

function isBlockedOrGenericTitle(title: string): boolean {
  return /^(just a moment|attention required|access denied|403 forbidden|404 not found|security check|youtube)$/i.test(
    title.trim()
  );
}

function extractHtmlTitle(html: string): string {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const rawTitle = titleMatch?.[1]
    ? decodeHtmlEntities(titleMatch[1]).replace(/\s+/g, ' ').trim()
    : '';
  if (rawTitle && !isBlockedOrGenericTitle(rawTitle)) {
    return rawTitle;
  }

  const metaMatch =
    html.match(/<meta[^>]+(?:property|name)=["'](?:og:title|twitter:title)["'][^>]+content=["']([\s\S]*?)["']/i) ||
    html.match(/<meta[^>]+content=["']([\s\S]*?)["'][^>]+(?:property|name)=["'](?:og:title|twitter:title)["']/i);

  const metaTitle = metaMatch?.[1]
    ? decodeHtmlEntities(metaMatch[1]).replace(/\s+/g, ' ').trim()
    : '';
  return metaTitle && !isBlockedOrGenericTitle(metaTitle) ? metaTitle : '';
}

async function readHeadChunk(response: Response, maxBytes = 524288): Promise<string> {
  const reader = response.body?.getReader();
  if (!reader) {
    return (await response.text()).slice(0, maxBytes);
  }

  const decoder = new TextDecoder('utf-8', { fatal: false });
  let html = '';
  let received = 0;

  try {
    while (received < maxBytes) {
      const { done, value } = await reader.read();
      if (done || !value) break;
      received += value.byteLength;
      html += decoder.decode(value, { stream: true });
      if (/<\/title>/i.test(html) || /<\/head>/i.test(html)) {
        break;
      }
    }
    html += decoder.decode();
  } finally {
    reader.cancel().catch(() => {});
  }

  return html;
}

function formatFallbackUrlLabel(urlStr: string): string {
  try {
    const parsed = new URL(urlStr);
    const host = parsed.hostname.replace(/^www\./, '');
    const decodedPath = decodeURIComponent(parsed.pathname).replace(/\/+$/, '');
    return decodedPath && decodedPath !== '/' ? `${host}${decodedPath}` : host;
  } catch {
    return urlStr;
  }
}

async function fetchExternalPageTitle(urlStr: string): Promise<string> {
  if (/^https?:\/\/(?:www\.|m\.)?(?:youtube\.com|youtu\.be)\//i.test(urlStr)) {
    try {
      const oembedRes = await fetch(
        `https://www.youtube.com/oembed?url=${encodeURIComponent(urlStr)}&format=json`,
        { signal: AbortSignal.timeout(3000) }
      );
      if (oembedRes.ok) {
        const data = (await oembedRes.json()) as { title?: string };
        if (data?.title?.trim()) return data.title.trim();
      }
    } catch {}
  }

  try {
    const res = await fetch(urlStr, {
      redirect: 'follow',
      signal: AbortSignal.timeout(7000),
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; MagoClusterBot/1.0)',
        Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.8',
      },
    });
    if (!res.ok) return '';
    const contentType = res.headers.get('content-type') || '';
    if (contentType && !contentType.includes('html') && !contentType.includes('xml')) {
      return '';
    }
    const headHtml = await readHeadChunk(res);
    return extractHtmlTitle(headHtml);
  } catch {
    return '';
  }
}

export async function resolveLinkTooltipTitle(
  linkUrl: string,
  explicitTitle?: unknown
): Promise<string> {
  if (!linkUrl) return '';

  const customTitle = extractNestedString(explicitTitle).trim();
  if (customTitle) return customTitle;

  const trimmed = linkUrl.trim();
  if (!trimmed) return '';

  if (trimmed.startsWith('/')) {
    const cleanPath = (trimmed.split(/[?#]/)[0] || '/').replace(/\/+$/, '') || '/';
    const titleMap = await getInternalRouteTitleMap();
    const matched = titleMap.get(cleanPath.toLowerCase());
    if (matched) return matched;

    try {
      return decodeURIComponent(cleanPath);
    } catch {
      return cleanPath;
    }
  }

  if (trimmed.startsWith('mailto:')) {
    return trimmed.slice('mailto:'.length);
  }

  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    let pending = externalTitleCache.get(trimmed);
    if (!pending) {
      pending = fetchExternalPageTitle(trimmed);
      externalTitleCache.set(trimmed, pending);
    }
    const fetchedTitle = await pending;
    if (fetchedTitle) return fetchedTitle;
  }

  return formatFallbackUrlLabel(trimmed);
}
