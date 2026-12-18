import {
  createEmptyCard,
  fsrs,
  generatorParameters,
  Rating,
  State,
  type Card,
  type FSRS,
  type Grade,
} from 'ts-fsrs';
import type { ReviewLogEntry, SrsCardPhase, SrsCardState, SrsGrade } from './model';

export const DEFAULT_DESIRED_RETENTION = 0.9;
/** A card with this many lapses is a leech and is suspended until the learner resets it. */
export const LEECH_LAPSE_THRESHOLD = 8;

const PHASE_BY_STATE: Record<State, SrsCardPhase> = {
  [State.New]: 'new',
  [State.Learning]: 'learning',
  [State.Review]: 'review',
  [State.Relearning]: 'relearning',
};
const STATE_BY_PHASE: Record<SrsCardPhase, State> = {
  new: State.New,
  learning: State.Learning,
  review: State.Review,
  relearning: State.Relearning,
};
const RATING_BY_GRADE: Record<SrsGrade, Grade> = {
  1: Rating.Again,
  2: Rating.Hard,
  3: Rating.Good,
  4: Rating.Easy,
};

/** Single scheduler for every platform: ts-fsrs default weights, learning steps 1m,10m and relearning 10m, no fuzz so devices agree. */
export function createScheduler(desiredRetention = DEFAULT_DESIRED_RETENTION): FSRS {
  return fsrs(
    generatorParameters({
      request_retention: desiredRetention,
      enable_fuzz: false,
      enable_short_term: true,
    }),
  );
}

function toLibraryCard(state: SrsCardState): Card {
  return {
    due: new Date(state.due),
    stability: state.stability,
    difficulty: state.difficulty,
    elapsed_days: 0,
    scheduled_days: state.scheduledDays,
    learning_steps: state.learningSteps,
    reps: state.reps,
    lapses: state.lapses,
    state: STATE_BY_PHASE[state.phase],
    last_review: state.lastReview ? new Date(state.lastReview) : undefined,
  };
}

function fromLibraryCard(card: Card): SrsCardState {
  return {
    phase: PHASE_BY_STATE[card.state],
    due: card.due.toISOString(),
    stability: card.stability,
    difficulty: card.difficulty,
    scheduledDays: card.scheduled_days,
    learningSteps: card.learning_steps,
    reps: card.reps,
    lapses: card.lapses,
    lastReview: card.last_review ? card.last_review.toISOString() : null,
  };
}

export function newCardState(now: Date): SrsCardState {
  return fromLibraryCard(createEmptyCard(now));
}

export interface ReviewOutcome {
  card: SrsCardState;
  log: Omit<ReviewLogEntry, 'id' | 'deviceId' | 'cardId'>;
}

export function reviewCard(
  state: SrsCardState,
  grade: SrsGrade,
  now: Date,
  desiredRetention = DEFAULT_DESIRED_RETENTION,
): ReviewOutcome {
  const { card, log } = createScheduler(desiredRetention).next(toLibraryCard(state), now, RATING_BY_GRADE[grade]);
  return {
    card: fromLibraryCard(card),
    log: {
      grade,
      phaseBefore: state.phase,
      scheduledDays: log.scheduled_days,
      reviewedAt: now.toISOString(),
    },
  };
}

export function isLeech(state: SrsCardState): boolean {
  return state.lapses >= LEECH_LAPSE_THRESHOLD;
}

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

export function formatInterval(milliseconds: number): string {
  if (milliseconds < HOUR_MS) return `${Math.max(1, Math.round(milliseconds / MINUTE_MS))}m`;
  if (milliseconds < DAY_MS) return `${Math.round(milliseconds / HOUR_MS)}h`;
  const days = milliseconds / DAY_MS;
  if (days < 30) return `${Math.round(days)}d`;
  if (days < 365) return `${Math.round(days / 30)}mo`;
  return `${(days / 365).toFixed(1)}y`;
}

/** Interval label per grade, shown on the four answer buttons. */
export function previewIntervals(
  state: SrsCardState,
  now: Date,
  desiredRetention = DEFAULT_DESIRED_RETENTION,
): Record<SrsGrade, string> {
  const labels = {} as Record<SrsGrade, string>;
  for (const grade of [1, 2, 3, 4] as const) {
    const next = reviewCard(state, grade, now, desiredRetention).card;
    labels[grade] = formatInterval(Date.parse(next.due) - now.getTime());
  }
  return labels;
}
