import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Shuffle,
  X,
} from 'lucide-react';
import type {
  CocktailRecipe,
  QuizCategoryFilter,
  QuizChoice,
  QuizQuestion,
} from '../types/cocktail';
import { splitIngredients } from '../utils/csvParser';
import { isFieldUnspecified } from '../utils/quizEngine';

interface QuizEngineViewProps {
  questions: QuizQuestion[];
  activeFilter: QuizCategoryFilter;
  totalPoolCount: number;
  isReviewMode: boolean;
  totalMissedCount: number;
  onChangeFilter: (filter: QuizCategoryFilter) => void;
  onAnswer: (question: QuizQuestion, isCorrect: boolean) => void;
  onReviewMissed: () => void;
  onReviewMissedAsFlashcards: () => void;
  onRestartRound: () => void;
}

interface QuizAnswerRecord {
  question: QuizQuestion;
  selectedLabel: string;
  isCorrect: boolean;
}

const FILTER_OPTIONS: { id: QuizCategoryFilter; label: string }[] = [
  { id: 'all', label: 'All Fields' },
  { id: 'baseSpirit', label: 'Base Spirit' },
  { id: 'method', label: 'Method' },
  { id: 'glassware', label: 'Glassware' },
  { id: 'garnish', label: 'Garnish' },
  { id: 'bySpec', label: 'By Spec' },
];

export function QuizEngineView({
  questions,
  activeFilter,
  totalPoolCount,
  isReviewMode,
  totalMissedCount,
  onChangeFilter,
  onAnswer,
  onReviewMissed,
  onReviewMissedAsFlashcards,
  onRestartRound,
}: QuizEngineViewProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState<QuizChoice | null>(null);
  const [showFullSpec, setShowFullSpec] = useState(false);
  const [records, setRecords] = useState<QuizAnswerRecord[]>([]);

  const isComplete = questions.length > 0 && currentIndex >= questions.length;
  const currentQuestion = !isComplete ? questions[currentIndex] : null;
  const skippedCount = Math.max(0, totalPoolCount - questions.length);

  const handleSelectChoice = (choice: QuizChoice) => {
    if (!currentQuestion || selectedChoice) return;
    setSelectedChoice(choice);
    onAnswer(currentQuestion, choice.isCorrect);
    setRecords((prev) => [
      ...prev,
      {
        question: currentQuestion,
        selectedLabel: choice.label,
        isCorrect: choice.isCorrect,
      },
    ]);
  };

  const handleNext = () => {
    if (!selectedChoice) return;
    setCurrentIndex((prev) => prev + 1);
    setSelectedChoice(null);
    setShowFullSpec(false);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (document.querySelector('[role="dialog"]')) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (isComplete || !currentQuestion) return;

      if (!selectedChoice) {
        const idx = Number(e.key) - 1;
        if (idx >= 0 && idx < currentQuestion.choices.length) {
          e.preventDefault();
          handleSelectChoice(currentQuestion.choices[idx]);
        }
      } else if (e.key === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        handleNext();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const renderCategoryBar = () => (
    <div className="flex items-center gap-1 p-1 bg-[#EDF0F5] rounded-lg overflow-x-auto">
      {FILTER_OPTIONS.map((opt) => {
        const active = activeFilter === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChangeFilter(opt.id)}
            className={`px-3 py-2 min-h-[36px] text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134E4A] ${
              active
                ? 'bg-white text-[#11161F] shadow-xs font-semibold'
                : 'text-[#525E70] hover:text-[#11161F]'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );

  if (questions.length === 0) {
    return (
      <div className="space-y-4">
        {renderCategoryBar()}
        <div className="bg-white border border-[#E2E6EC] rounded-xl p-8 text-center">
          <h2 className="font-display text-2xl font-semibold text-[#11161F]">
            No eligible questions for this filter
          </h2>
          <p className="mt-2 text-sm text-[#525E70] max-w-md mx-auto">
            All drinks in the current set have this field marked as &ldquo;Not specified&rdquo; and were skipped automatically.
          </p>
          <button
            type="button"
            onClick={() => onChangeFilter('all')}
            className="mt-6 inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] text-sm font-semibold text-white bg-[#134E4A] hover:bg-[#0F3F3C] rounded-lg transition-colors whitespace-nowrap"
          >
            Switch to All Fields
          </button>
        </div>
      </div>
    );
  }

  if (isComplete) {
    const correctCount = records.filter((r) => r.isCorrect).length;
    const missedRecords = records.filter((r) => !r.isCorrect);
    const accuracy = Math.round((correctCount / records.length) * 100);

    return (
      <div className="space-y-4">
        {renderCategoryBar()}
        <div className="bg-white border border-[#E2E6EC] rounded-xl p-6 sm:p-8 animate-reveal">
          <div className="flex flex-wrap items-baseline justify-between gap-4 pb-6 border-b border-[#E8ECF1]">
            <div>
              <p className="text-xs font-medium text-[#525E70]">
                {isReviewMode ? 'Missed Drinks Quiz' : 'Multiple-Choice Quiz'} · Complete
              </p>
              <h2 className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-[#11161F]">
                {missedRecords.length === 0
                  ? 'Perfect round — every spec nailed'
                  : `${correctCount} of ${records.length} correct`}
              </h2>
            </div>
            <div className="font-mono-tabular text-2xl font-semibold text-[#134E4A]">
              {accuracy}%
            </div>
          </div>

          {missedRecords.length > 0 ? (
            <div className="py-6 border-b border-[#E8ECF1]">
              <p className="text-sm font-semibold text-[#11161F] mb-3">
                Missed in this round ({missedRecords.length})
              </p>
              <ul className="divide-y divide-[#E8ECF1]">
                {missedRecords.map((rec, i) => (
                  <li key={`${rec.question.id}-${i}`} className="py-3.5 space-y-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="font-display text-base font-semibold text-[#11161F]">
                        {rec.question.drink.name}
                      </span>
                      <span className="text-xs text-[#525E70]">
                        {rec.question.fieldLabel}
                      </span>
                    </div>
                    <p className="text-sm text-emerald-800">
                      <span className="font-semibold">Correct:</span>{' '}
                      {rec.question.correctAnswer}
                    </p>
                    <p className="text-xs text-rose-700">
                      You chose: {rec.selectedLabel}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="py-6 text-sm text-[#525E70] border-b border-[#E8ECF1]">
              Zero misses this round. Try another category filter or reshuffle for a fresh mix of questions.
            </p>
          )}

          <div className="pt-6 flex flex-wrap items-center gap-3">
            {totalMissedCount > 0 && (
              <button
                type="button"
                onClick={onReviewMissed}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] text-sm font-semibold text-white bg-[#134E4A] hover:bg-[#0F3F3C] rounded-lg transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4" />
                Review Missed Drinks ({totalMissedCount})
              </button>
            )}
            {totalMissedCount > 0 && (
              <button
                type="button"
                onClick={onReviewMissedAsFlashcards}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-sm font-semibold text-[#11161F] bg-[#F1F4F8] hover:bg-[#E5EAF0] rounded-lg transition-colors whitespace-nowrap"
              >
                Study Missed as Flashcards
              </button>
            )}
            <button
              type="button"
              onClick={onRestartRound}
              className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] text-sm font-semibold rounded-lg transition-colors whitespace-nowrap ${
                totalMissedCount > 0
                  ? 'text-[#525E70] hover:text-[#11161F] hover:bg-[#F1F4F8]'
                  : 'text-white bg-[#134E4A] hover:bg-[#0F3F3C]'
              }`}
            >
              <Shuffle className="w-4 h-4" />
              New Shuffled Round
            </button>
          </div>
        </div>
      </div>
    );
  }

  const progressPercent = ((currentIndex + (selectedChoice ? 1 : 0)) / questions.length) * 100;
  const drinkForSpec: CocktailRecipe = currentQuestion!.drink;

  return (
    <div className="space-y-4">
      {renderCategoryBar()}

      {/* Progress Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#525E70]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono-tabular font-medium text-[#11161F]">
            Question {currentIndex + 1} / {questions.length}
          </span>
          <span aria-hidden="true">·</span>
          <span>{currentQuestion!.fieldLabel}</span>
          {skippedCount > 0 && activeFilter !== 'all' && (
            <>
              <span aria-hidden="true">·</span>
              <span>{skippedCount} unspecified skipped</span>
            </>
          )}
        </div>
        <button
          type="button"
          onClick={onRestartRound}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#525E70] hover:text-[#11161F] transition-colors whitespace-nowrap"
        >
          <Shuffle className="w-3.5 h-3.5" />
          New Round
        </button>
      </div>

      <div className="h-1 w-full bg-[#E5EAF0] rounded-full overflow-hidden">
        <div
          className="h-full bg-[#134E4A] transition-transform duration-200 origin-left"
          style={{ transform: `scaleX(${Math.max(0.04, progressPercent / 100)})` }}
        />
      </div>

      {/* Question Card */}
      <div className="bg-white border border-[#E2E6EC] rounded-xl p-6 sm:p-8">
        <p className="text-xs font-medium text-[#525E70]">
          {isReviewMode ? 'Missed Review' : 'Multiple Choice'} · {currentQuestion!.fieldLabel}
        </p>

        <h2 className="mt-2 font-display text-2xl sm:text-3xl font-semibold text-[#11161F] leading-snug text-balance">
          {currentQuestion!.prompt}
        </h2>

        {currentQuestion!.specLines && currentQuestion!.specLines.length > 0 && (
          <ul className="mt-5 pt-4 border-t border-[#E8ECF1] space-y-1.5 text-[15px] text-[#11161F]">
            {currentQuestion!.specLines.map((line, i) => (
              <li key={i} className="flex items-start gap-2.5 leading-snug">
                <span aria-hidden="true" className="text-[#8B95A5] select-none">
                  &ndash;
                </span>
                <span>{line}</span>
              </li>
            ))}
          </ul>
        )}

        {/* Answer Options */}
        <div className="mt-6 space-y-2.5">
          {currentQuestion!.choices.map((choice, idx) => {
            const isSelected = selectedChoice?.id === choice.id;
            const hasAnswered = selectedChoice !== null;

            let buttonStyle =
              'bg-white border-[#D8DFE8] text-[#11161F] hover:border-[#134E4A] hover:bg-[#F7F9FB]';
            let statusBadge: { text: string; icon: 'check' | 'x' } | null = null;

            if (hasAnswered) {
              if (choice.isCorrect) {
                buttonStyle =
                  'bg-emerald-50 border-emerald-600 text-emerald-950 font-medium';
                statusBadge = {
                  text: isSelected ? 'Correct' : 'Correct answer',
                  icon: 'check',
                };
              } else if (isSelected) {
                buttonStyle = 'bg-rose-50 border-rose-600 text-rose-950 font-medium';
                statusBadge = { text: 'Incorrect', icon: 'x' };
              } else {
                buttonStyle = 'bg-[#FAFBFD] border-[#E8ECF1] text-[#8B95A5]';
              }
            }

            return (
              <button
                key={choice.id}
                type="button"
                disabled={hasAnswered}
                onClick={() => handleSelectChoice(choice)}
                className={`w-full text-left px-4 py-3.5 min-h-[54px] border rounded-lg transition-colors duration-150 flex items-center justify-between gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134E4A] ${buttonStyle}`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <span
                    className={`font-mono-tabular text-xs font-semibold pt-0.5 shrink-0 ${
                      hasAnswered && !choice.isCorrect && !isSelected
                        ? 'text-[#A0AAB8]'
                        : 'text-[#525E70]'
                    }`}
                  >
                    {idx + 1}.
                  </span>
                  <span className="text-[15px] leading-snug">{choice.label}</span>
                </div>

                {statusBadge && (
                  <span
                    className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
                      statusBadge.icon === 'check'
                        ? 'text-emerald-800'
                        : 'text-rose-800'
                    }`}
                  >
                    {statusBadge.icon === 'check' ? (
                      <Check className="w-4 h-4" />
                    ) : (
                      <X className="w-4 h-4" />
                    )}
                    <span>{statusBadge.text}</span>
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Post-Answer Feedback & Next Bar */}
        {selectedChoice && (
          <div className="mt-6 pt-5 border-t border-[#E8ECF1] animate-reveal">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm">
                {selectedChoice.isCorrect ? (
                  <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-800">
                    <Check className="w-4 h-4" />
                    Correct — {drinkForSpec.name}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 font-semibold text-rose-800">
                    <X className="w-4 h-4" />
                    Added {drinkForSpec.name} to Missed Drinks
                  </span>
                )}
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setShowFullSpec((v) => !v)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#525E70] hover:text-[#11161F] transition-colors whitespace-nowrap"
                >
                  {showFullSpec ? 'Hide full spec' : 'Full spec'}
                  {showFullSpec ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleNext}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] text-sm font-semibold text-white bg-[#134E4A] hover:bg-[#0F3F3C] rounded-lg transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134E4A] focus-visible:ring-offset-2"
                >
                  <span>
                    {currentIndex + 1 >= questions.length
                      ? 'See Round Summary'
                      : 'Next Question'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {showFullSpec && (
              <dl className="mt-4 pt-4 border-t border-[#E8ECF1] grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-xs animate-reveal">
                <div>
                  <dt className="font-semibold text-[#525E70]">Base Spirit</dt>
                  <dd className="mt-0.5 text-[#11161F]">{drinkForSpec.baseSpirit}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-[#525E70]">Glassware</dt>
                  <dd
                    className={`mt-0.5 ${
                      isFieldUnspecified(drinkForSpec.glassware)
                        ? 'text-[#8B95A5] italic'
                        : 'text-[#11161F]'
                    }`}
                  >
                    {drinkForSpec.glassware || 'Not specified'}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="font-semibold text-[#525E70]">Ingredients</dt>
                  <dd className="mt-0.5 text-[#11161F] leading-relaxed">
                    {splitIngredients(drinkForSpec.ingredients).join(' · ')}
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold text-[#525E70]">Method</dt>
                  <dd
                    className={`mt-0.5 ${
                      isFieldUnspecified(drinkForSpec.method)
                        ? 'text-[#8B95A5] italic'
                        : 'text-[#11161F]'
                    }`}
                  >
                    {drinkForSpec.method || 'Not specified'}
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold text-[#525E70]">Garnish</dt>
                  <dd
                    className={`mt-0.5 ${
                      isFieldUnspecified(drinkForSpec.garnish)
                        ? 'text-[#8B95A5] italic'
                        : 'text-[#11161F]'
                    }`}
                  >
                    {drinkForSpec.garnish || 'Not specified'}
                  </dd>
                </div>
              </dl>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
