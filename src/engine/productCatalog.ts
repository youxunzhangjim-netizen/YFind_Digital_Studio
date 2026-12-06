import { z } from 'zod';
import { StudioProduct, STUDIO_LANGUAGES, pickStudioLang } from './studioTypes';

const SafeHttpUrlSchema = z
  .string()
  .trim()
  .refine((v) => v === '' || /^https?:\/\/[a-zA-Z0-9.-]+/.test(v), {
    message: 'Product URL must start with https:// or http://',
  });

export function sanitizeProductUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  const parsed = SafeHttpUrlSchema.safeParse(trimmed);
  if (!parsed.success) return null;
  try {
    const u = new URL(trimmed);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
    return u.toString();
  } catch {
    return null;
  }
}

export function filterStudioProducts(
  products: readonly StudioProduct[],
  category: 'all' | StudioProduct['category'],
  searchQuery: string
): StudioProduct[] {
  const q = searchQuery.trim().toLowerCase();
  return products.filter((p) => {
    if (category !== 'all' && p.category !== category) return false;
    if (!q) return true;
    const haystack=[...STUDIO_LANGUAGES.flatMap(lang=>[p.name,p.tagline,p.summary].map(copy=>pickStudioLang(lang,copy))),...p.techTags].join(' ').toLowerCase();
    return haystack.includes(q);
  });
}

export function countLiveProducts(products: readonly StudioProduct[]): number {
  return products.filter((p) => p.status === 'live' && sanitizeProductUrl(p.liveUrl) !== null).length;
}
