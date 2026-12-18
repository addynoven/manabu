'use client';

import React from 'react';
import { CurriculumUnit, UnitLesson } from '../../../models/curriculum';
import { ChevronRight, ChevronDown, Flag, CheckCircle2, Lock } from 'lucide-react';

interface UnitAccordionCardProps {
  unit: CurriculumUnit;
  isExpanded: boolean;
  completedLessonIds: string[];
  passedGates: string[];
  onToggleExpand: (unitId: string) => void;
  onOpenGateModal: (unit: CurriculumUnit) => void;
  onSelectLessonNode: (lesson: UnitLesson, unit: CurriculumUnit) => void;
}

export function UnitAccordionCard({
  unit,
  isExpanded,
  completedLessonIds,
  passedGates,
  onToggleExpand,
  onOpenGateModal,
  onSelectLessonNode,
}: UnitAccordionCardProps) {
  const unitLessons = unit.lessons || [];
  const unitDone = unitLessons.length > 0 && unitLessons.every((l: UnitLesson) => completedLessonIds.includes(l.id));
  const gatePassed = passedGates.includes(unit.id);

  return (
    <div className="bg-surface-base border border-border-hairline rounded-xl overflow-hidden shadow-sm">
      <div
        onClick={() => onToggleExpand(unit.id)}
        className="px-6 py-4 border-b border-border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-tatami-canvas/60 cursor-pointer select-none"
        style={{ borderLeftColor: unit.color || '#c74a4a', borderLeftWidth: 4 }}
      >
        <div className="flex items-center gap-3">
          <button className="text-text-secondary hover:text-white transition">
            {isExpanded ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
          </button>
          <span
            className="w-10 h-10 rounded-lg flex items-center justify-center font-bold text-base text-white shadow-sm font-serif"
            style={{ backgroundColor: unit.color || '#c74a4a' }}
          >
            {unit.icon || `#${unit.number}`}
          </span>
          <div>
            <h2 className="text-base font-bold text-text-primary flex items-center gap-2">
              Unit {unit.number}: {unit.title}
              <span className="text-xs font-serif text-text-secondary font-normal">
                ({unit.japaneseTitle})
              </span>
            </h2>
            <p className="text-xs text-text-secondary mt-0.5">{unit.description}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onOpenGateModal(unit);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 border transition ${
              gatePassed
                ? 'bg-success-subtle border-success/40 text-success'
                : unitDone
                ? 'bg-accent-gold-subtle border-accent-gold/50 text-accent-gold animate-pulse'
                : 'bg-surface-muted border-border-hairline text-text-secondary hover:text-text-primary hover:bg-surface-elevated'
            }`}
          >
            <Flag size={13} />
            <span>{gatePassed ? 'Gate Cleared' : 'Revision Gate'}</span>
          </button>
        </div>
      </div>

      {isExpanded && (
        <div className="p-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {unitLessons.map((lesson: UnitLesson, idx: number) => {
            const isCompleted = completedLessonIds.includes(lesson.id);
            const isUnlocked =
              unit.number === 1 ||
              isCompleted ||
              idx === 0 ||
              completedLessonIds.includes(unitLessons[idx - 1]?.id);

            return (
              <div
                key={lesson.id}
                onClick={() => {
                  if (isUnlocked) {
                    onSelectLessonNode(lesson, unit);
                  }
                }}
                className={`p-4 rounded-lg border transition-all cursor-pointer flex flex-col justify-between ${
                  isCompleted
                    ? 'bg-background-deep border-success/40 hover:border-success'
                    : isUnlocked
                    ? 'bg-surface-container-lowest border-border-hairline hover:border-info/60 hover:bg-tatami-canvas'
                    : 'bg-surface-container-lowest/50 border-border-subtle opacity-40 cursor-not-allowed'
                }`}
              >
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <span className="text-[10px] font-mono font-bold text-text-muted uppercase tracking-wider">
                      Lesson {idx + 1}
                    </span>
                    <h3 className="text-sm font-bold text-text-primary mt-0.5">{lesson.title}</h3>
                    <p className="text-xs text-text-secondary mt-0.5">{lesson.subtitle}</p>
                  </div>

                  {isCompleted ? (
                    <div className="w-5 h-5 rounded-full bg-success-subtle border border-success/40 flex items-center justify-center text-success shrink-0">
                      <CheckCircle2 size={13} />
                    </div>
                  ) : isUnlocked ? (
                    <span className="text-[11px] font-mono font-bold text-accent-gold bg-accent-gold-subtle border border-accent-gold/40 px-2 py-0.5 rounded">
                      +{lesson.xpReward} XP
                    </span>
                  ) : (
                    <Lock size={15} className="text-text-muted shrink-0" />
                  )}
                </div>

                <div className="flex items-center justify-between text-xs pt-2.5 border-t border-border-hairline/60">
                  <span className="text-text-muted font-mono text-[11px]">
                    {lesson.exercises?.length || 8} Drills
                  </span>
                  {isUnlocked && (
                    <span className="text-primary font-semibold text-xs flex items-center gap-1 group-hover:translate-x-0.5 transition">
                      Open Modes <ChevronRight size={13} />
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
