'use client';

import { useEscapeToClose } from '@/core/a11y/useEscapeToClose';
import React from 'react';
import { UnitLesson, CurriculumUnit } from '../../../models/curriculum';
import {
  X,
  RotateCcw,
  ChevronRight,
  Headphones,
  Mic,
  PenTool,
  Rocket,
  Clock,
  Zap,
  ArrowRight,
} from 'lucide-react';

interface LessonDrawerModalProps {
  drawerLesson: { lesson: UnitLesson; unit: CurriculumUnit } | null;
  completedLessonIds: string[];
  cooldownEndTime: number | null;
  cooldownClock: string;
  onClose: () => void;
  onStartLesson: (
    lesson: UnitLesson,
    unit: CurriculumUnit,
    mode: 'comprehensive' | 'listen' | 'speak' | 'spell'
  ) => void;
  onLaunchEarlyUnlock: (lesson: UnitLesson, unit: CurriculumUnit) => void;
  onInstantBypassCooldown: () => void;
}

export function LessonDrawerModal({
  drawerLesson,
  completedLessonIds,
  cooldownEndTime,
  cooldownClock,
  onClose,
  onStartLesson,
  onLaunchEarlyUnlock,
  onInstantBypassCooldown,
}: LessonDrawerModalProps) {
  useEscapeToClose(onClose);
  if (!drawerLesson) return null;

  const isCompleted = completedLessonIds.includes(drawerLesson.lesson.id);

  return (
    <div role="dialog" aria-modal="true" aria-label="Lesson options" className="fixed inset-0 z-50 bg-surface-container-lowest/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-surface-base border border-border-hairline rounded-2xl max-w-lg w-full p-6 shadow-lift space-y-5 relative overflow-hidden">
        {/* Top Header Row */}
        <div className="flex items-start justify-between border-b border-border-hairline pb-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-text-secondary font-mono uppercase font-bold">
                Unit {drawerLesson.unit.number} • Lesson {drawerLesson.lesson.lessonNumber || 1}
              </span>
            </div>
            <h2 className="text-xl font-bold text-text-primary mt-1">{drawerLesson.lesson.title}</h2>
            <p className="text-xs text-text-secondary">{drawerLesson.lesson.subtitle}</p>

            {/* Dynamic Vocab Keywords Chips */}
            {drawerLesson.lesson.vocabKeywords && drawerLesson.lesson.vocabKeywords.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {drawerLesson.lesson.vocabKeywords.map((kw) => (
                  <span
                    key={kw}
                    className="px-2 py-0.5 rounded bg-background-deep border border-border-hairline text-[10px] text-text-soft font-serif"
                  >
                    {kw}
                  </span>
                ))}
              </div>
            )}
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 text-text-secondary hover:text-text-primary rounded-lg bg-surface-muted hover:bg-surface-elevated border border-border-hairline transition"
          >
            <X size={16} />
          </button>
        </div>

        {/* Cooldown Alert Banner */}
        {cooldownEndTime && (
          <div className="bg-accent-gold-subtle border border-accent-gold/50 rounded-xl p-4 space-y-2 text-xs">
            <div className="flex items-center justify-between text-accent-gold font-bold">
              <span className="flex items-center gap-1.5">
                <Clock size={16} /> Teuida Pacing Cooldown Active
              </span>
              <span className="font-mono text-sm">{cooldownClock}</span>
            </div>
            <p className="text-text-soft text-[11px] leading-relaxed">
              Pacing cooldown active. Wait for timer or bypass immediately by passing a 3-question revision re-test!
            </p>
            <div className="flex items-center gap-2 pt-1">
              <button
                onClick={() => onLaunchEarlyUnlock(drawerLesson.lesson, drawerLesson.unit)}
                className="px-3 py-1.5 rounded-lg bg-accent-gold text-background-deep font-bold text-xs flex items-center gap-1 shadow-sm"
              >
                <Zap size={13} /> UNLOCK EARLY (RE-TEST)
              </button>
              <button
                onClick={onInstantBypassCooldown}
                className="text-xs text-text-secondary hover:text-white underline ml-auto"
              >
                Instant Bypass
              </button>
            </div>
          </div>
        )}

        {/* Primary Main CTA Option: START LESSON / REDO LESSON (Option 1) */}
        <button
          onClick={() => onStartLesson(drawerLesson.lesson, drawerLesson.unit, 'comprehensive')}
          className="w-full p-4 rounded-xl bg-primary-container hover:bg-primary-hover text-on-primary-container press text-left transition flex items-center justify-between group shadow-soft font-semibold"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-black/15 flex items-center justify-center text-on-primary-container">
              <RotateCcw size={22} />
            </div>
            <div>
              <h3 className="text-base font-semibold tracking-wide text-on-primary-container">
                {isCompleted ? 'REDO LESSON' : 'START LESSON'}
              </h3>
              <p className="text-xs text-on-primary-container/85 font-medium">
                A balanced mix of grammar, speaking, listening &amp; spelling
              </p>
            </div>
          </div>
          <ChevronRight size={22} className="text-on-primary-container group-hover:translate-x-1 transition" />
        </button>

        {/* Review Sub-Modes Section (4 Options) */}
        <div className="space-y-2 pt-1">
          <span className="text-[10px] font-mono text-text-secondary uppercase tracking-wider block font-bold">
            PRACTICE INSTRUMENT MODES
          </span>

          {/* Mode 1: Comprehensive */}
          <button
            onClick={() => onStartLesson(drawerLesson.lesson, drawerLesson.unit, 'comprehensive')}
            className="w-full p-3 rounded-xl bg-surface-muted border border-primary-container hover:bg-surface-elevated text-left transition flex items-center justify-between group shadow-sm"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-primary-container flex items-center justify-center text-text-primary shadow-soft">
                <Rocket size={18} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-xs font-bold text-text-primary">Practice - Comprehensive</h3>
                  <span className="bg-primary-container text-text-primary text-[8px] font-bold px-1.5 py-0.2 rounded-full uppercase">
                    Recommended
                  </span>
                </div>
                <p className="text-[11px] text-text-secondary">Balanced grammar cloze, spelling &amp; SRS math</p>
              </div>
            </div>
            <ArrowRight size={15} className="text-primary group-hover:translate-x-1 transition" />
          </button>

          {/* Mode 2: Listening */}
          <button
            onClick={() => onStartLesson(drawerLesson.lesson, drawerLesson.unit, 'listen')}
            className="w-full p-3 rounded-xl bg-surface-container-lowest border border-border-hairline hover:border-info/60 hover:bg-tatami-canvas text-left transition flex items-center justify-between group"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-info-subtle border border-info/30 flex items-center justify-center text-info">
                <Headphones size={18} />
              </div>
              <div>
                <h3 className="text-xs font-bold text-text-primary">Practice - Listening</h3>
                <p className="text-[11px] text-text-secondary">Audio-first comprehension with Tokyo pitch</p>
              </div>
            </div>
            <ChevronRight size={15} className="text-text-secondary group-hover:text-white transition" />
          </button>

          {/* Mode 3: Speaking */}
          <button
            onClick={() => onStartLesson(drawerLesson.lesson, drawerLesson.unit, 'speak')}
            className="w-full p-3 rounded-xl bg-surface-container-lowest border border-border-hairline hover:border-info/60 hover:bg-tatami-canvas text-left transition flex items-center justify-between group"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-info-subtle border border-info/30 flex items-center justify-center text-info">
                <Mic size={18} />
              </div>
              <div>
                <h3 className="text-xs font-bold text-text-primary">Practice - Speaking</h3>
                <p className="text-[11px] text-text-secondary">Oral speech recognition &amp; native output drill</p>
              </div>
            </div>
            <ChevronRight size={15} className="text-text-secondary group-hover:text-white transition" />
          </button>

          {/* Mode 4: Spelling */}
          <button
            onClick={() => onStartLesson(drawerLesson.lesson, drawerLesson.unit, 'spell')}
            className="w-full p-3 rounded-xl bg-surface-container-lowest border border-border-hairline hover:border-info/60 hover:bg-tatami-canvas text-left transition flex items-center justify-between group"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-surface-muted border border-border-hairline flex items-center justify-center text-success">
                <PenTool size={18} />
              </div>
              <div>
                <h3 className="text-xs font-bold text-text-primary">Practice - Spelling</h3>
                <p className="text-[11px] text-text-secondary">Writing and active reproduction focus</p>
              </div>
            </div>
            <ChevronRight size={15} className="text-text-secondary group-hover:text-white transition" />
          </button>
        </div>
      </div>
    </div>
  );
}
