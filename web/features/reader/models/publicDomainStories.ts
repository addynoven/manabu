import type { Story } from './reader.types';

/** Openings of works whose authors died long ago (Aozora Bunko, public domain). */
export const PUBLIC_DOMAIN_STORIES: Story[] = [
  {
    id: 'aozora-wagahai',
    title: '吾輩は猫である (Natsume Sōseki)',
    jlpt: 2,
    source: 'Aozora Bunko (public domain)',
    credits: ['夏目漱石'],
    sentences: [
      { jp: '吾輩は猫である。' },
      { jp: '名前はまだ無い。' },
      { jp: 'どこで生れたかとんと見当がつかぬ。' },
    ],
  },
  {
    id: 'aozora-melos',
    title: '走れメロス (Dazai Osamu)',
    jlpt: 2,
    source: 'Aozora Bunko (public domain)',
    credits: ['太宰治'],
    sentences: [
      { jp: 'メロスは激怒した。' },
      { jp: '必ず、かの邪智暴虐の王を除かなければならぬと決意した。' },
      { jp: 'メロスには政治がわからぬ。' },
    ],
  },
  {
    id: 'aozora-rashomon',
    title: '羅生門 (Akutagawa Ryūnosuke)',
    jlpt: 2,
    source: 'Aozora Bunko (public domain)',
    credits: ['芥川龍之介'],
    sentences: [
      { jp: 'ある日の暮方の事である。' },
      { jp: '一人の下人が、羅生門の下で雨やみを待っていた。' },
    ],
  },
];
