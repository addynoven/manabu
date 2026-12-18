'use client';

import { useEscapeToClose } from '@/core/a11y/useEscapeToClose';
import React from 'react';
import { CurriculumUnit } from '../../../models/curriculum';
import { Flag, X } from 'lucide-react';

interface GateCheckpointModalProps {
  gateUnit: CurriculumUnit | null;
  passedGates: string[];
  onClose: () => void;
  onPassGate: (unitId: string) => void;
}

export function GateCheckpointModal({
  gateUnit,
  passedGates,
  onClose,
  onPassGate,
}: GateCheckpointModalProps) {
  useEscapeToClose(onClose);
  if (!gateUnit) return null;

  return (
    <div role="dialog" aria-modal="true" aria-label="Revision gate" className="fixed inset-0 z-50 bg-surface-container-lowest/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-surface-base border border-border-hairline rounded-2xl max-w-md w-full p-6 shadow-lift space-y-5">
        <div className="flex items-start justify-between border-b border-border-hairline pb-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-lg bg-accent-gold-subtle border border-accent-gold/50 flex items-center justify-center text-accent-gold">
              <Flag size={22} />
            </div>
            <div>
              <h3 className="text-base font-bold text-text-primary">Unit {gateUnit.number} Checkpoint</h3>
              <p className="text-xs text-text-secondary">Cumulative Synthesis Gate Exam</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 text-text-secondary hover:text-text-primary rounded-lg bg-surface-muted border border-border-hairline"
          >
            <X size={16} />
          </button>
        </div>

        <p className="text-xs text-text-secondary leading-relaxed">
          Verify your synthesis of vocabulary, kanji, and grammar patterns introduced across Unit {gateUnit.number}. Passing with an 80% score clears the checkpoint and unlocks future content.
        </p>

        <div className="p-3.5 rounded-lg bg-background-deep border border-border-hairline flex items-center justify-between text-xs">
          <span className="text-text-secondary">Status</span>
          <span className="font-bold text-accent-gold">
            {passedGates.includes(gateUnit.id) ? 'Checkpoint Cleared' : 'Pending Verification'}
          </span>
        </div>

        <div className="flex items-center gap-2 pt-1">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 rounded-lg border border-border-hairline hover:bg-surface-muted text-xs font-semibold text-text-secondary transition"
          >
            Close
          </button>
          <button
            onClick={() => onPassGate(gateUnit.id)}
            className="flex-1 py-2.5 rounded-lg bg-primary-container hover:bg-primary-hover text-text-primary text-xs font-bold transition shadow-soft"
          >
            Pass Revision Checkpoint
          </button>
        </div>
      </div>
    </div>
  );
}
