export const readerKeys = {
  all: ['reader'] as const,
  dictionary: ['reader', 'dictionary'] as const,
  knownWords: (uid: string) => ['reader', 'known', uid] as const,
};
