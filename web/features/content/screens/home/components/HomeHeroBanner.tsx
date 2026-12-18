'use client';

import React from 'react';
import { ArrowRight } from 'lucide-react';
import type { CurriculumUnit, UnitLesson } from '../../../models/curriculum';

export interface NextLessonTarget {
  lesson: UnitLesson;
  unit: CurriculumUnit;
  lessonPosition: number;
}

interface HomeHeroBannerProps {
  completedCount: number;
  totalCount?: number;
  nextLesson: NextLessonTarget | null;
  onContinue: (target: NextLessonTarget) => void;
}

export function HomeHeroBanner({ completedCount, totalCount = 450, nextLesson, onContinue }: HomeHeroBannerProps) {
  const completedPercent = Math.min(100, Math.round((completedCount / totalCount) * 100));

  return (
    <section aria-labelledby="home-heading" className="animate-rise pb-2 pt-4 md:pt-8">
      <p className="mb-4 flex items-center gap-3 text-xs font-medium uppercase tracking-[0.2em] text-text-muted">
        <span className="h-px w-8 bg-primary-container" /> 学習ロードマップ
      </p>
      <h1 id="home-heading" className="font-display text-4xl font-semibold leading-[1.1] tracking-tight text-text-primary md:text-6xl">
        {completedCount === 0 ? 'Begin your path' : 'Welcome back'}
      </h1>

      <div className="mt-8 flex flex-col gap-6 border-y border-border-hairline py-6 md:flex-row md:items-center md:justify-between">
        {nextLesson ? (
          <div className="min-w-0">
            <p className="text-xs font-medium uppercase tracking-[0.16em] text-text-muted">
              {completedCount === 0 ? 'Start with' : 'Continue where you left off'}
            </p>
            <p className="font-display mt-2 line-clamp-2 text-2xl font-semibold text-text-primary">{nextLesson.lesson.title}</p>
            <p className="mt-1 text-sm text-text-secondary">
              Unit {nextLesson.unit.number} · {nextLesson.unit.title} · Lesson {nextLesson.lessonPosition}
            </p>
          </div>
        ) : (
          <p className="font-display text-2xl font-semibold text-text-primary">Every lesson is complete. Review to keep it fresh.</p>
        )}

        <div className="flex shrink-0 items-center gap-6">
          <div className="min-w-[140px]">
            <p className="flex items-baseline justify-between text-sm">
              <span className="font-mono text-text-primary">
                {completedCount}
                <span className="text-text-muted"> / {totalCount}</span>
              </span>
              <span className="text-xs text-text-muted">lessons</span>
            </p>
            <div
              role="progressbar"
              aria-label="Curriculum progress"
              aria-valuemin={0}
              aria-valuemax={totalCount}
              aria-valuenow={completedCount}
              className="mt-2 h-1 overflow-hidden rounded-full bg-surface-elevated"
            >
              <div
                className="h-full rounded-full bg-primary-container transition-[width] duration-[240ms] ease-out"
                style={{ width: `${Math.max(completedPercent, completedCount > 0 ? 2 : 0)}%` }}
              />
            </div>
          </div>
          {nextLesson && (
            <button
              type="button"
              onClick={() => onContinue(nextLesson)}
              className="press group flex h-12 items-center gap-2.5 rounded-md bg-primary-container px-6 text-base font-medium text-on-primary-container shadow-soft hover:bg-primary-hover"
            >
              {completedCount === 0 ? 'Start' : 'Continue'}
              <ArrowRight size={18} aria-hidden="true" className="transition-transform duration-150 group-hover:translate-x-0.5" />
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
