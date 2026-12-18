import type { LessonExercise } from './curriculum';

export interface PartnerMessage {
  id: string;
  sender: 'partner';
  japanese: string;
  kana?: string;
  english?: string;
}

/** Opening turn of a dialogue exercise: the generated real question sentence, never a canned line. */
export function buildPartnerMessages(exercise: LessonExercise): PartnerMessage[] {
  const line = exercise.dialoguePartner;
  if (!line) return [];
  return [{ id: `partner_${line.id}`, sender: 'partner', japanese: line.jp, kana: line.reading, english: line.en }];
}
