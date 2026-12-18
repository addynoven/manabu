'use client';

import React from 'react';

export const PHASE_TABS = [
  { id: 'all', label: 'All units', jlpt: '', count: 30, range: undefined },
  { id: 'n5', label: 'Foundations', jlpt: 'N5', count: 10, range: [1, 10] },
  { id: 'n4', label: 'Elementary', jlpt: 'N4', count: 8, range: [11, 18] },
  { id: 'n3', label: 'Intermediate', jlpt: 'N3', count: 6, range: [19, 24] },
  { id: 'n2_n1', label: 'Advanced', jlpt: 'N2–N1', count: 6, range: [25, 30] },
] as const;

interface PhaseTabSelectorProps {
  selectedPhase: string;
  onSelectPhase: (phaseId: string) => void;
}

export function PhaseTabSelector({ selectedPhase, onSelectPhase }: PhaseTabSelectorProps) {
  return (
    <div role="group" aria-label="Filter units by level" className="custom-scrollbar -mx-4 flex gap-1 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      {PHASE_TABS.map((tab) => {
        const isSelected = selectedPhase === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            aria-pressed={isSelected}
            onClick={() => onSelectPhase(tab.id)}
            className={`press whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-medium ${
              isSelected
                ? 'bg-text-primary text-washi-text'
                : 'text-text-secondary hover:bg-surface-muted hover:text-text-primary'
            }`}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
