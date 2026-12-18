'use client';

import React from 'react';
import type { CurriculumUnit, UnitLesson } from '../../../models/curriculum';
import { PHASE_TABS } from './PhaseTabSelector';
import { UnitAccordionCard } from './UnitAccordionCard';

interface UnitPathListProps {
  units: CurriculumUnit[];
  selectedPhase: string;
  nextUnitId: string | null;
  nextLessonId: string | null;
  expandedUnits: Record<string, boolean>;
  completedLessonIds: string[];
  passedGates: string[];
  onToggleExpand: (unitId: string, isCurrentlyExpanded: boolean) => void;
  onOpenGateModal: (unit: CurriculumUnit) => void;
  onSelectLessonNode: (lesson: UnitLesson, unit: CurriculumUnit) => void;
}

const LEVEL_GROUPS = PHASE_TABS.filter((tab) => tab.range);

/** Units grouped under calm level headers; each group shows how much of it is done. */
export function UnitPathList({ units, selectedPhase, expandedUnits, nextUnitId, ...cardProps }: UnitPathListProps) {
  const visibleGroups = LEVEL_GROUPS.filter((group) => selectedPhase === 'all' || selectedPhase === group.id);
  let staggerIndex = 0;

  return (
    <div className="space-y-14">
      {visibleGroups.map((group) => {
        const [first, last] = group.range!;
        const groupUnits = units.filter((unit) => unit.number >= first && unit.number <= last);
        if (groupUnits.length === 0) return null;
        const groupLessons = groupUnits.flatMap((unit) => unit.lessons || []);
        const doneCount = groupLessons.filter((lesson) => cardProps.completedLessonIds.includes(lesson.id)).length;

        return (
          <section key={group.id} aria-labelledby={`level-${group.id}`}>
            <header className="mb-2 flex items-baseline justify-between gap-4 border-b border-border-hairline pb-3">
              <div className="flex items-baseline gap-3">
                <h2 id={`level-${group.id}`} className="font-display text-2xl font-semibold text-text-primary">{group.label}</h2>
                <span className="text-xs font-medium uppercase tracking-[0.14em] text-text-muted">{group.jlpt}</span>
              </div>
              <span className="font-mono text-xs text-text-muted">
                {doneCount}/{groupLessons.length} lessons
              </span>
            </header>
            <div>
              {groupUnits.map((unit) => (
                <div key={unit.id} className="animate-rise" style={{ animationDelay: `${Math.min(staggerIndex++, 8) * 30}ms` }}>
                  <UnitAccordionCard
                    unit={unit}
                    isCurrent={unit.id === nextUnitId}
                    isExpanded={expandedUnits[unit.id] ?? unit.id === nextUnitId}
                    {...cardProps}
                  />
                </div>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
