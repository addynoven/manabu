'use client';

import React from 'react';
import { ChevronDown, Flag } from 'lucide-react';
import type { CurriculumUnit, UnitLesson } from '../../../models/curriculum';
import { LessonRow } from './LessonRow';

interface UnitAccordionCardProps {
  unit: CurriculumUnit;
  isExpanded: boolean;
  isCurrent: boolean;
  nextLessonId: string | null;
  completedLessonIds: string[];
  passedGates: string[];
  onToggleExpand: (unitId: string, isCurrentlyExpanded: boolean) => void;
  onOpenGateModal: (unit: CurriculumUnit) => void;
  onSelectLessonNode: (lesson: UnitLesson, unit: CurriculumUnit) => void;
}

/** First lesson of every unit is open; later lessons unlock once the previous one is done. */
function isLessonUnlocked(unit: CurriculumUnit, lessonIndex: number, completedLessonIds: string[]): boolean {
  const lessons = unit.lessons;
  if (unit.number === 1 || lessonIndex === 0) return true;
  return completedLessonIds.includes(lessons[lessonIndex].id) || completedLessonIds.includes(lessons[lessonIndex - 1]?.id);
}

export function UnitAccordionCard({
  unit,
  isExpanded,
  isCurrent,
  nextLessonId,
  completedLessonIds,
  passedGates,
  onToggleExpand,
  onOpenGateModal,
  onSelectLessonNode,
}: UnitAccordionCardProps) {
  const unitLessons = unit.lessons || [];
  const doneCount = unitLessons.filter((lesson) => completedLessonIds.includes(lesson.id)).length;
  const isUnitDone = unitLessons.length > 0 && doneCount === unitLessons.length;
  const isGatePassed = passedGates.includes(unit.id);
  const progressPercent = unitLessons.length ? (doneCount / unitLessons.length) * 100 : 0;
  const isStarted = doneCount > 0;
  const isCompact = !isExpanded && !isStarted && !isCurrent;
  const panelId = `unit-panel-${unit.id}`;

  return (
    <article
      aria-label={`Unit ${unit.number}: ${unit.title}`}
      className={`relative border-l-2 pl-5 sm:pl-7 ${isCurrent ? 'border-primary-container' : isUnitDone ? 'border-success/50' : 'border-border-hairline'}`}
    >
      <span
        aria-hidden="true"
        className={`absolute -left-[5px] top-[26px] h-2 w-2 rounded-full ${
          isCurrent ? 'bg-primary-container ring-4 ring-primary-container/20' : isUnitDone ? 'bg-success' : 'bg-border-strong'
        }`}
      />
      <div className={`flex items-start gap-3 ${isCompact ? 'py-2.5' : 'py-4'}`}>
        <button
          type="button"
          aria-expanded={isExpanded}
          aria-controls={panelId}
          onClick={() => onToggleExpand(unit.id, isExpanded)}
          className="press group flex min-w-0 flex-1 items-start gap-4 text-left"
        >
          <span className="font-display w-9 shrink-0 pt-0.5 text-2xl font-semibold leading-none text-text-muted">
            {String(unit.number).padStart(2, '0')}
          </span>
          <span className="min-w-0 flex-1">
            <span className={`font-display block text-lg font-semibold leading-snug ${isCompact ? "text-text-secondary" : "text-text-primary"} group-hover:text-white`}>
              {unit.title}
              {isCurrent && (
                <span className="ml-3 align-middle font-sans text-[11px] font-medium uppercase tracking-[0.14em] text-primary">Current</span>
              )}
            </span>
            {!isCompact && <span className="font-display block text-sm text-text-muted">{unit.japaneseTitle}</span>}
            {isExpanded && <span className="mt-1 block text-sm text-text-secondary">{unit.description}</span>}
            {isCompact ? (
              <span className="mt-0.5 block text-xs text-text-muted">{unitLessons.length} lessons · not started</span>
            ) : (
              <span className="mt-3 flex items-center gap-3">
                <span className="h-1 w-28 overflow-hidden rounded-full bg-surface-elevated">
                  <span
                    className="block h-full rounded-full bg-primary-container transition-[width] duration-[240ms] ease-out"
                    style={{ width: `${progressPercent}%` }}
                  />
                </span>
                <span className="font-mono text-xs text-text-muted">
                  {doneCount}/{unitLessons.length}
                </span>
              </span>
            )}
          </span>
          <ChevronDown
            size={18}
            aria-hidden="true"
            className={`mt-1 shrink-0 text-text-muted transition-transform duration-[180ms] ${isExpanded ? 'rotate-180' : ''}`}
          />
        </button>

        {!isCompact && (
          <button
            type="button"
            onClick={() => onOpenGateModal(unit)}
            className={`press hidden shrink-0 items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium sm:flex ${
              isGatePassed
                ? 'border-success/40 text-success'
                : isUnitDone
                ? 'border-accent-gold/50 text-accent-gold'
                : 'border-border-hairline text-text-muted hover:border-border-strong hover:text-text-secondary'
            }`}
          >
            <Flag size={12} aria-hidden="true" />
            {isGatePassed ? 'Gate cleared' : 'Revision gate'}
          </button>
        )}
      </div>

      <div
        id={panelId}
        inert={!isExpanded}
        className={`grid transition-[grid-template-rows] duration-[200ms] ease-out ${isExpanded ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
      >
        <div className="overflow-hidden">
          <ul className="pb-5">
            {unitLessons.map((lesson, idx) => (
              <LessonRow
                key={lesson.id}
                lesson={lesson}
                position={idx + 1}
                isCompleted={completedLessonIds.includes(lesson.id)}
                isUnlocked={isLessonUnlocked(unit, idx, completedLessonIds)}
                isNext={lesson.id === nextLessonId}
                onOpen={() => onSelectLessonNode(lesson, unit)}
              />
            ))}
          </ul>
        </div>
      </div>
    </article>
  );
}
