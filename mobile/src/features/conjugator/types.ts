export type {
  ConjugationCategory,
  ConjugationError,
  ConjugationErrorCode,
  ConjugationForm,
  ConjugationResult,
  Formality,
  IrregularType,
  VerbInfo,
  VerbType,
} from '@manabu/core';
import type { ConjugationCategory, Formality } from '@manabu/core';

export interface FormDefinition {
  id: string;
  category: ConjugationCategory;
  name: string;
  nameJa: string;
  formality: Formality;
}

export interface GodanConjugationMap {
  a: string;
  i: string;
  e: string;
  o: string;
  te: string;
  ta: string;
}
