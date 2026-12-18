'use client';

import React from 'react';
import { CheckCircle2, ChevronRight, Lock } from 'lucide-react';
import type { UnitLesson } from '../../../models/curriculum';

interface LessonRowProps {
  lesson: UnitLesson;
  position: number;
  isCompleted: boolean;
  isUnlocked: boolean;
  isNext: boolean;
  onOpen: () => void;
}

export function LessonRow({ lesson, position, isCompleted, isUnlocked, isNext, onOpen }: LessonRowProps) {
  return (
    <li>
      <button
        type="button"
        disabled={!isUnlocked}
        onClick={onOpen}
        aria-label={`Lesson ${position}: ${lesson.title}${isCompleted ? ', completed' : ''}`}
        className={`press group flex w-full items-center gap-4 rounded-md px-3 py-3 text-left disabled:cursor-not-allowed disabled:opacity-45 disabled:active:scale-100 ${
          isNext ? 'bg-primary-subtle' : 'hover:bg-surface-muted'
        }`}
      >
        <span className="font-mono w-6 shrink-0 text-right text-xs text-text-faint">{String(position).padStart(2, '0')}</span>
        <span className="min-w-0 flex-1">
          <span className="block line-clamp-2 text-sm font-medium text-text-primary">{lesson.title}</span>
          <span className="block line-clamp-1 text-sm text-text-muted">{lesson.subtitle}</span>
        </span>
        <span className="hidden shrink-0 font-mono text-xs text-text-muted sm:block">{lesson.exercises?.length || 8} drills</span>
        <span className="flex w-16 shrink-0 justify-end">
          {isCompleted ? (
            <CheckCircle2 size={18} aria-hidden="true" className="text-success" />
          ) : !isUnlocked ? (
            <Lock size={15} aria-hidden="true" className="text-text-muted" />
          ) : isNext ? (
            <span className="flex items-center gap-1 text-sm font-medium text-primary">
              Start <ChevronRight size={15} aria-hidden="true" />
            </span>
          ) : (
            <ChevronRight size={16} aria-hidden="true" className="text-text-faint transition-colors group-hover:text-text-secondary" />
          )}
        </span>
      </button>
    </li>
  );
}
