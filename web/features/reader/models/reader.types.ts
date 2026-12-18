export interface DictionaryEntry {
  id: string;
  word: string;
  reading: string;
  meaning: string;
  jlpt: number;
  pos: string;
}

export interface Story {
  id: string;
  title: string;
  jlpt: number;
  source: string;
  credits: string[];
  sentences: Array<{ jp: string; en?: string }>;
}

/** A piece of a word; `ruby` is set only for kanji runs. */
export interface RubySegment {
  text: string;
  ruby?: string;
}

export interface ReaderToken {
  surface: string;
  entry: DictionaryEntry | null;
  segments: RubySegment[];
  /** True for kanji text the dictionary could not resolve. */
  isUnresolvedKanji: boolean;
}

export interface CoverageResult {
  percent: number;
  knownCount: number;
  totalCount: number;
  unknownEntries: DictionaryEntry[];
}

export type AddWordOutcome = 'added' | 'queued-offline' | 'already-saved';
