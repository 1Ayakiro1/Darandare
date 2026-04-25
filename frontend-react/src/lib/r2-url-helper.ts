/**
 * R2 URL Helper
 * Утилита для преобразования R2 URLs в правильный формат.
 * Контракт: в БД храним полный URL или path с префиксом (blogs/, channels/, avatars/, …).
 * Голое имя файла без пути не поддерживается — объект в R2 всегда по ключу prefix/id/file.
 */

const r2PublicUrl = import.meta.env.VITE_R2_PUBLIC_URL;
const r2BucketName = import.meta.env.VITE_R2_BUCKET_NAME;

/** Allowed R2 object key prefixes for proxy and validation. Legacy channels/ supported for existing objects. */
export const ALLOWED_R2_PATH_PREFIXES = [
  'blogs/',
  'channels/',
  'avatars/',
  'covers/',
  'articles/',
  'blog-banners/',
] as const;

/**
 * Validate media URL/path before persisting to DB.
 * Allowed: empty, full http(s) URL, or path starting with ALLOWED_R2_PATH_PREFIXES (no '..').
 */
export function isValidMediaUrl(value: string | null | undefined): boolean {
  if (value == null || value.trim() === '') return true;
  const s = value.trim();
  if (s.startsWith('http://') || s.startsWith('https://')) return true;
  if (s.includes('..')) return false;
  return ALLOWED_R2_PATH_PREFIXES.some((prefix) => s.startsWith(prefix));
}

/**
 * Extract path from proxy path for validation (no rewrite). Used by Vite proxy.
 */
export function getR2ProxyPathForValidation(proxyPath: string): string | null {
  const p = proxyPath.replace(/^\/api\/r2-proxy\/?/, '').trim();
  if (!p || p.includes('..')) return null;
  if (!ALLOWED_R2_PATH_PREFIXES.some((prefix) => p.startsWith(prefix))) return null;
  return p;
}

/**
 * Returns true if the URL is a blob URL. Blob URLs are session-bound and must never be persisted.
 */
export function isBlobUrl(url: string | null | undefined): boolean {
  return typeof url === 'string' && url.startsWith('blob:');
}

/**
 * Blob URLs are origin-bound. Never persist them (another origin cannot load blob:...).
 * Use when saving cover/preview/avatar to API; returns null for blob URLs.
 */
export function stripBlobUrlForApi(url: string | null | undefined): string | null | undefined {
  if (url == null) return url;
  if (typeof url !== 'string') return url;
  if (url.startsWith('blob:') || url.startsWith('data:')) return null;
  return url;
}

/**
 * Преобразовать R2 URL или path-only ключ в полный публичный URL.
 * - Blob URLs → null.
 * - Пустая строка → null.
 * - Уже полный R2 public URL → как есть.
 * - Старый S3 endpoint URL → конвертация в public URL.
 * - Path-only (например "blogs/uuid/name.png") → prepend VITE_R2_PUBLIC_URL когда задан.
 * Иначе возвращает исходную строку (например Supabase Storage URL).
 */
export function normalizeR2Url(url: string | null | undefined): string | null {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('blob:')) return null;
  if (trimmed.startsWith('data:')) return trimmed;

  const base = r2PublicUrl ? r2PublicUrl.replace(/\/$/, '') : '';

  // Full R2 or any http(s) URL — use as-is (legacy channels/ keys stay valid in R2)
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    // Supabase Storage URLs - используем как есть
    if (trimmed.includes('supabase.co/storage/v1')) {
      return trimmed;
    }
    // R2 URLs с нашим base
    if (base && trimmed.includes(base)) return trimmed;
    // Другие http(s) URL - используем как есть
    return trimmed;
  }

  // Old R2 S3 endpoint URL → public URL (keep path as-is, including channels/)
  if (base && r2BucketName) {
    const oldR2Pattern = /https?:\/\/[^/]+\.r2\.cloudflarestorage\.com\/([^/]+)\/(.+)/;
    const match = trimmed.match(oldR2Pattern);
    if (match) {
      const bucketInUrl = match[1];
      const filePath = match[2];
      if (bucketInUrl === r2BucketName) return `${base}/${filePath}`;
    }
    if (trimmed.includes(`/${r2BucketName}/`)) {
      const pathMatch = trimmed.match(/https?:\/\/[^/]+\.r2\.cloudflarestorage\.com\/[^/]+\/(.+)/);
      if (pathMatch) return `${base}/${pathMatch[1]}`;
    }
  }

  // Path-only: must contain '/' (prefix/id/file). Bare filename is invalid — return null to avoid 404.
  if (!trimmed.startsWith('/') && !trimmed.includes('/')) return null;
  if (base && !trimmed.startsWith('http://') && !trimmed.startsWith('https://')) {
    const path = trimmed.startsWith('/') ? trimmed.slice(1) : trimmed;
    if (!ALLOWED_R2_PATH_PREFIXES.some((prefix) => path.startsWith(prefix))) return null;
    return `${base}/${path}`;
  }

  return trimmed;
}

/**
 * Проверить, является ли URL R2 URL
 */
export function isR2Url(url: string | null | undefined): boolean {
  if (!url) return false;
  return url.includes('.r2.cloudflarestorage.com') || (r2PublicUrl ? url.includes(r2PublicUrl) : false);
}

/**
 * URL для отображения R2-изображений в <img>.
 * В dev использует same-origin proxy (/api/r2-proxy/...), чтобы избежать OpaqueResponseBlocking и CORS.
 * В prod возвращает нормализованный R2 URL (нужна CORS-политика на бакете).
 */
export function getR2ImageSrc(url: string | null | undefined): string | null {
  const normalized = normalizeR2Url(url);
  if (!normalized || !r2PublicUrl) return normalized;

  const base = r2PublicUrl.replace(/\/$/, '');
  if (!normalized.startsWith(base)) return normalized;

  if (import.meta.env.DEV) {
    const path = normalized.slice(base.length).replace(/^\//, '');
    if (!path || !ALLOWED_R2_PATH_PREFIXES.some((prefix) => path.startsWith(prefix))) return null;
    return `/api/r2-proxy/${path}`;
  }
  return normalized;
}

/**
 * Path-only canonical prefix for blogs (channels was renamed to blogs). Use for blog avatars/banners.
 * If the stored value is a path starting with "channels/", returns "blogs/" + rest so R2/proxy use canonical key.
 */
function canonicalBlogPath(pathOrUrl: string | null | undefined): string | null | undefined {
  if (pathOrUrl == null || typeof pathOrUrl !== 'string') return pathOrUrl;
  const s = pathOrUrl.trim();
  if (!s || s.startsWith('http://') || s.startsWith('https://') || s.startsWith('blob:')) return pathOrUrl;
  if (s.startsWith('channels/')) return 'blogs/' + s.slice(9);
  return pathOrUrl;
}

/**
 * Same as getR2ImageSrc but for blog media: normalizes legacy "channels/" paths to "blogs/" (canonical).
 * Use for blog avatar_url and banner_url so one prefix is requested and 404s from mixed paths are avoided.
 */
export function getR2ImageSrcForBlog(url: string | null | undefined): string | null {
  return getR2ImageSrc(canonicalBlogPath(url) ?? url ?? null);
}

/**
 * Sanitize BlockNote content by removing blob/data URLs from image blocks.
 * Blob URLs are session-bound and must never be persisted to the database.
 * Returns a deep-cloned content object with blob URLs replaced by empty strings.
 */
export function sanitizeBlockNoteContent(content: any): any {
  if (content == null) return content;

  // JSON string: parse → sanitize → stringify
  if (typeof content === 'string') {
    try {
      const parsed = JSON.parse(content);
      const sanitized = sanitizeBlockNoteContent(parsed);
      return JSON.stringify(sanitized);
    } catch {
      return content;
    }
  }

  if (typeof content !== 'object') return content;

  // Handle { format, blocks } wrapper
  if (content.blocks && Array.isArray(content.blocks)) {
    return {
      ...content,
      blocks: sanitizeBlocks(content.blocks),
    };
  }

  // Handle plain blocks array
  if (Array.isArray(content)) {
    return sanitizeBlocks(content);
  }

  return content;
}

function sanitizeBlocks(blocks: any[]): any[] {
  return blocks.map((block: any) => {
    if (!block || typeof block !== 'object') return block;
    const clone = { ...block };

    // Image blocks: strip blob/data URLs from props.url
    if (clone.type === 'image' && clone.props) {
      const url = clone.props.url;
      if (typeof url === 'string' && (url.startsWith('blob:') || url.startsWith('data:'))) {
        clone.props = { ...clone.props, url: '' };
      }
    }

    // Recurse into children
    if (Array.isArray(clone.children) && clone.children.length > 0) {
      clone.children = sanitizeBlocks(clone.children);
    }

    return clone;
  });
}
