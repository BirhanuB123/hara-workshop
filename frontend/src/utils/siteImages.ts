/**
 * Site images live in the database (table site_images, files on Cloudinary).
 * At start-up we fetch one small map { "<original static path>": "<cloudinary url>" } and `img()` swaps any
 * built-in path for its URL. A path with no entry is returned unchanged, so the site keeps working with the
 * files in /public until they are migrated (and when the API is unreachable).
 */
import { resolveBaseUrl } from './apiBase';

type ImageMap = Record<string, string>;
const CACHE_KEY = 'hara_site_images_v1';
let map: ImageMap = {};
let reverse: Record<string, string> = {};

const valid = (v: unknown): v is ImageMap =>
  !!v && typeof v === 'object' && !Array.isArray(v) && Object.values(v as object).every((u) => typeof u === 'string');

/** Swap a built-in image path for its database URL (or return it unchanged). */
export const img = (path: string): string => map[path] ?? path;

/** Deep-replace every string value that is a known image path (used for the bundled catalog data). */
export function withSiteImages<T>(data: T): T {
  if (typeof data === 'string') return img(data) as unknown as T;
  if (Array.isArray(data)) return data.map(withSiteImages) as unknown as T;
  if (data && typeof data === 'object') {
    return Object.fromEntries(Object.entries(data as object).map(([k, v]) => [k, withSiteImages(v)])) as T;
  }
  return data;
}

async function fetchMap(baseUrl: string, timeoutMs: number): Promise<ImageMap | null> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`${baseUrl}/site-images/`, { signal: ctrl.signal, headers: { Accept: 'application/json' } });
    if (!res.ok) return null;
    const json: unknown = await res.json();
    return valid(json) ? json : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Call once before the app renders. With a cached map from a previous visit it returns immediately and
 * refreshes in the background; the first visit waits up to `timeoutMs` for the API.
 */
export async function loadSiteImages(opts: { baseUrl?: string; timeoutMs?: number } = {}): Promise<void> {
  const baseUrl = opts.baseUrl ?? resolveBaseUrl();
  let cached: ImageMap | null = null;
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(CACHE_KEY) : null;
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    if (valid(parsed)) cached = parsed;
  } catch { /* ignore */ }

  const refresh = fetchMap(baseUrl, opts.timeoutMs ?? 2500).then((fresh) => {
    if (fresh) { try { localStorage.setItem(CACHE_KEY, JSON.stringify(fresh)); } catch { /* ignore */ } }
    return fresh;
  });
  if (cached) { map = cached; void refresh; }
  else map = (await refresh) ?? {};
  reverse = Object.fromEntries(Object.entries(map).map(([path, url]) => [url, path]));
}

/**
 * Safety net: if a database image URL fails to load (CDN hiccup, half-finished migration), retry once with the
 * original built-in file. Call once at start-up.
 */
export function installImageFallback(): void {
  if (typeof window === 'undefined') return;
  window.addEventListener('error', (e) => {
    const el = e.target as HTMLImageElement | null;
    if (!el || el.tagName !== 'IMG' || el.dataset.siteFallback) return;
    const original = reverse[el.currentSrc || el.src];
    if (original) { el.dataset.siteFallback = '1'; el.src = original; }
  }, true);
}
