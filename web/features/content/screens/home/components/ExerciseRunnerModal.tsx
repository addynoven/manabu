'use client';

import { useEscapeToClose } from '@/core/a11y/useEscapeToClose';
import React from 'react';
import { UnitLesson, LessonExercise } from '../../../models/curriculum';
import { speakJapanese } from '../../../models/kana';
import { buildPartnerMessages } from '../../../models/dialogue';
import {
  SpeechDrillViewWeb,
  DialogueChatViewWeb,
  ScrambleExerciseViewWeb,
  MatchingPairsViewWeb,
  DictationExerciseViewWeb,
  EvaluationCardSheetWeb,
} from '../../../components';
import { X, Volume2, CheckCircle2 } from 'lucide-react';

interface ExerciseRunnerModalProps {
  activeLesson: UnitLesson | null;
  studyMode: 'comprehensive' | 'listen' | 'speak' | 'spell';
  exerciseIndex: number;
  selectedOption: string | null;
  isAnswerChecked: boolean;
  isCorrect: boolean;
  lessonCompleted: boolean;
  onClose: () => void;
  onSelectOption: (option: string) => void;
  onCheckAnswer: () => void;
  onNextExercise: () => void;
}

export function ExerciseRunnerModal({
  activeLesson,
  studyMode,
  exerciseIndex,
  selectedOption,
  isAnswerChecked,
  isCorrect,
  lessonCompleted,
  onClose,
  onSelectOption,
  onCheckAnswer,
  onNextExercise,
}: ExerciseRunnerModalProps) {
  useEscapeToClose(onClose);
  if (!activeLesson) return null;

  const currentExercise: LessonExercise | undefined = activeLesson.exercises[exerciseIndex];

  return (
    <div role="dialog" aria-modal="true" aria-label="Lesson exercises" className="fixed inset-0 z-50 bg-surface-container-lowest/85 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-surface-base border border-border-hairline rounded-2xl max-w-2xl w-full p-6 md:p-8 shadow-lift space-y-6 relative">
        <button
          onClick={onClose}
          aria-label="Close"
          className="absolute top-5 right-5 p-2 text-text-secondary hover:text-text-primary bg-surface-muted border border-border-hairline rounded-lg transition"
        >
          <X size={18} />
        </button>

        {!lessonCompleted ? (
          <>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-mono text-text-secondary pr-12">
                <span>
                  Question {exerciseIndex + 1} of {activeLesson.exercises.length}
                </span>
                <span className="capitalize text-primary font-semibold">{studyMode} Mode</span>
              </div>
              <div className="w-full bg-background-deep border border-border-hairline h-2 rounded-full overflow-hidden">
                <div
                  className="bg-primary-container h-full transition-all duration-300"
                  style={{
                    width: `${((exerciseIndex + 1) / activeLesson.exercises.length) * 100}%`,
                  }}
                />
              </div>
            </div>

            {/* Render Mode-Specific Interactive View */}
            {studyMode === 'speak' || currentExercise?.type === 'speak' ? (
              <SpeechDrillViewWeb
                prompt={`Speak in Japanese: "${currentExercise?.prompt || 'Hello'}"`}
                targetPhrase={
                  currentExercise?.character ||
                  (currentExercise?.correctAnswer && /[\u3040-\u30ff\u4e00-\u9faf]/.test(currentExercise.correctAnswer) ? currentExercise.correctAnswer : null) ||
                  'こんにちは'
                }
                englishMeaning={currentExercise?.prompt}
                onSuccess={onNextExercise}
              />
            ) : currentExercise?.type === 'match' ? (
              <MatchingPairsViewWeb
                prompt={currentExercise.prompt || 'Match each Japanese word to its English meaning'}
                pairs={
                  currentExercise.matchPairs?.map((p, pIdx) => ({
                    id: pIdx,
                    kana: p.left,
                    romaji: p.right,
                  })) || [
                    { id: 0, kana: 'こんにちは', romaji: 'Hello' },
                    { id: 1, kana: 'おはよう', romaji: 'Good morning' },
                    { id: 2, kana: 'こんばんは', romaji: 'Good evening' },
                    { id: 3, kana: 'さようなら', romaji: 'Goodbye' },
                  ]
                }
                onSuccess={onNextExercise}
              />
            ) : currentExercise?.type === 'scramble' ? (
              <ScrambleExerciseViewWeb
                prompt={currentExercise.prompt}
                wordTiles={currentExercise.wordTiles || ['ここ', 'で', '写真', 'を', '撮る']}
                correctSentence={currentExercise.correctAnswer}
                onSuccess={onNextExercise}
              />
            ) : currentExercise?.type === 'dialogue' ? (
              <DialogueChatViewWeb
                scenarioTitle={currentExercise.prompt}
                messages={buildPartnerMessages(currentExercise)}
                options={currentExercise.options}
                correctAnswer={currentExercise.correctAnswer}
                onSuccess={onNextExercise}
              />
            ) : currentExercise?.type === 'dictation' ? (
              <DictationExerciseViewWeb
                prompt={currentExercise.prompt}
                audioPhrase={currentExercise.correctAnswer}
                correctAnswer={currentExercise.correctAnswer}
                onSuccess={onNextExercise}
              />
            ) : currentExercise && (
              <div className="space-y-6 py-4">
                {(() => {
                  const areOptionsJapanese = currentExercise.options?.some((opt) =>
                    /[\u3040-\u30ff\u4e00-\u9faf]/.test(opt)
                  );

                  const topBadge = areOptionsJapanese
                    ? 'Translate to Japanese'
                    : 'Select the correct meaning';

                  const cleanPrompt = (currentExercise.prompt || '')
                    .replace(/^(pronounce|choose|select|type|write|translate):\s*/i, '')
                    .trim();

                  const mainText = areOptionsJapanese
                    ? cleanPrompt
                    : (currentExercise.character || cleanPrompt);

                  const isJapaneseMainText = /[\u3040-\u30ff\u4e00-\u9faf]/.test(mainText);

                  const romajiSubtitle = !areOptionsJapanese && currentExercise.subPrompt
                    ? currentExercise.subPrompt.split('•')[0].trim()
                    : '';

                  return (
                    <div className="text-center space-y-2">

                      <div className={`text-3xl md:text-5xl font-semibold text-text-primary tracking-wide my-2 ${isJapaneseMainText ? 'font-serif' : ''}`}>
                        {mainText}
                      </div>

                      {romajiSubtitle && (
                        <p className="text-sm font-mono text-info">{romajiSubtitle}</p>
                      )}

                      <button
                        onClick={() => speakJapanese(currentExercise.character || currentExercise.correctAnswer)}
                        className="inline-flex items-center gap-1.5 text-xs text-primary hover:text-white font-semibold px-3.5 py-1.5 bg-primary-subtle rounded-lg border border-primary-container/40 mt-2 transition shadow-sm"
                      >
                        <Volume2 size={14} /> Listen Pronunciation
                      </button>
                    </div>
                  );
                })()}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {currentExercise.options.map((opt) => {
                    const isSelected = selectedOption === opt;
                    let btnStyle = 'bg-surface-container-lowest border-border-hairline text-text-primary hover:bg-surface-elevated';
                    if (isAnswerChecked) {
                      if (opt === currentExercise.correctAnswer) {
                        btnStyle = 'bg-success-subtle border-success text-success font-bold';
                      } else if (isSelected) {
                        btnStyle = 'bg-error-container/50 border-primary text-primary font-bold';
                      }
                    } else if (isSelected) {
                      btnStyle = 'bg-primary-subtle border-primary-container text-text-primary font-bold shadow-sm';
                    }

                    return (
                      <button
                        key={opt}
                        disabled={isAnswerChecked}
                        onClick={() => onSelectOption(opt)}
                        className={`p-4 rounded-xl border text-center text-base font-semibold transition ${btnStyle}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>

                {!isAnswerChecked && (
                  <div className="pt-4 border-t border-border-hairline flex items-center justify-end">
                    <button
                      disabled={!selectedOption}
                      onClick={onCheckAnswer}
                      className="px-6 py-2.5 bg-primary-container hover:bg-primary-hover disabled:opacity-40 text-text-primary rounded-xl text-xs font-bold shadow-soft transition"
                    >
                      Check Answer
                    </button>
                  </div>
                )}

                {isAnswerChecked && (
                  <EvaluationCardSheetWeb
                    evaluation={isCorrect ? 'correct' : 'incorrect'}
                    exercise={currentExercise}
                    userAnswerText={selectedOption || ''}
                    correctAnswerText={currentExercise.correctAnswer}
                    hintText={currentExercise.explanation}
                    onContinue={onNextExercise}
                  />
                )}
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-8 space-y-6 relative">
            <button
              onClick={onClose}
              aria-label="Close"
              className="absolute -top-3 -right-2 p-2 text-text-secondary hover:text-text-primary bg-surface-muted border border-border-hairline rounded-lg transition"
              title="Exit Session"
            >
              <X size={18} />
            </button>

            <div className="w-20 h-20 rounded-2xl bg-success-subtle border-2 border-success text-success mx-auto flex items-center justify-center shadow-lift shadow-emerald-950/50">
              <CheckCircle2 size={44} />
            </div>

            <div className="space-y-2">
              <span className="px-3 py-1 rounded-full bg-accent-gold-subtle border border-accent-gold/50 text-accent-gold text-xs font-mono font-bold uppercase tracking-wider">
                +20 XP CREDITED
              </span>
              <h3 className="text-3xl font-semibold text-text-primary font-serif">{activeLesson.title} Complete!</h3>
              <p className="text-xs text-text-secondary max-w-sm mx-auto">
                All {activeLesson.exercises.length} drills cleared! Your progress has been synced to your Dojo Belt and SRS Review Queue.
              </p>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                onClick={onClose}
                aria-label="Close"
                className="w-full sm:w-auto px-8 py-3.5 bg-primary-container hover:bg-primary-hover text-text-primary rounded-xl text-xs font-bold shadow-soft shadow-red-950/50 transition flex items-center justify-center gap-2"
              >
                <X size={16} />
                <span>Exit &amp; Return to Roadmap</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
