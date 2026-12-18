import type { MetadataRoute } from 'next';

const SITE_URL = 'https://manabu-admin.vercel.app';
const PUBLIC_PATHS = ['', '/kana', '/kanji', '/vocab', '/academy', '/conjugator', '/privacy', '/credits'];

export default function sitemap(): MetadataRoute.Sitemap {
  return PUBLIC_PATHS.map((path) => ({ url: `${SITE_URL}${path}`, changeFrequency: 'weekly' }));
}
