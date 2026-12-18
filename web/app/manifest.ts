import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'Manabu — Japanese Dojo',
    short_name: 'Manabu',
    description: 'Learn Japanese kana, kanji and vocabulary with spaced repetition, offline.',
    start_url: '/?source=pwa',
    scope: '/',
    display: 'standalone',
    orientation: 'any',
    background_color: '#082630',
    theme_color: '#082630',
    categories: ['education'],
    lang: 'en',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-maskable-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
      { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [
      { name: 'Review', url: '/review', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
      { name: 'Kanji strokes', url: '/kanji', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
    ],
  };
}
