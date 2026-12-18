'use client';

import { useEscapeToClose } from '@/core/a11y/useEscapeToClose';
import React from 'react';
import { Trophy } from 'lucide-react';
import { CurriculumUnit } from '../../../models/curriculum';

interface CelebrationModalProps {
  celebrationUnit: CurriculumUnit | null;
  onClose: () => void;
}

export function CelebrationModal({ celebrationUnit, onClose }: CelebrationModalProps) {
  useEscapeToClose(onClose);
  if (!celebrationUnit) return null;

  return (
    <div role="dialog" aria-modal="true" aria-label="Unit complete" className="fixed inset-0 z-50 bg-surface-container-lowest/85 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-surface-base border border-border-hairline rounded-2xl max-w-md w-full p-8 text-center space-y-5 shadow-lift">
        <div className="w-16 h-16 rounded-xl bg-accent-gold-subtle border border-accent-gold/50 text-accent-gold mx-auto flex items-center justify-center text-3xl">
          <Trophy size={28} aria-hidden="true" />
        </div>
        <div className="space-y-1">
          <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-accent-gold">
            Unit {celebrationUnit.number} Complete
          </span>
          <h2 className="text-xl font-bold text-text-primary font-serif">{celebrationUnit.title}</h2>
          <p className="text-xs text-text-secondary font-serif">{celebrationUnit.japaneseTitle}</p>
        </div>
        <p className="text-xs text-text-secondary leading-relaxed">
          Outstanding work! You have finished every lesson in this unit. Checkpoint rewards have been credited to your dojo belt.
        </p>
        <button
          onClick={onClose}
          className="w-full py-2.5 rounded-lg bg-primary-container hover:bg-primary-hover text-text-primary text-xs font-bold shadow-soft transition"
        >
          Continue Dojo Journey
        </button>
      </div>
    </div>
  );
}
