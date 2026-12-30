import { useEffect, useState } from 'react';
import { Check, Eye, RotateCcw, Shuffle } from 'lucide-react';
import type { CocktailRecipe } from '../types/cocktail';
import { splitIngredients } from '../utils/csvParser';
import { isFieldUnspecified } from '../utils/quizEngine';

interface FlashcardDeckProps {
  deck: CocktailRecipe[];
  isReviewMode: boolean;
  totalMissedCount: number;
  onGrade: (drink: CocktailRecipe, knewIt: boolean) => void;
  onReviewMissed: () => void;
  onRestartFullDeck: () => void;
}

interface RoundOutcome {
  drink: CocktailRecipe;
  knewIt: boolean;
}

export function FlashcardDeck({
  deck,
  isReviewMode,
  totalMissedCount,
  onGrade,
  onReviewMissed,
  onRestartFullDeck,
}: FlashcardDeckProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isRevealed, setIsRevealed] = useState(false);
  const [outcomes, setOutcomes] = useState<RoundOutcome[]>([]);
  const [gradingState, setGradingState] = useState<'got-it' | 'review-again' | null>(null);

  const isComplete = deck.length > 0 && currentIndex >= deck.length;
  const currentDrink = !isComplete ? deck[currentIndex] : null;

  const handleGrade = (knewIt: boolean) => {
    if (!currentDrink || gradingState) return;

    setGradingState(knewIt ? 'got-it' : 'review-again');
    onGrade(currentDrink, knewIt);

    window.setTimeout(() => {
      setOutcomes((prev) => [...prev, { drink: currentDrink, knewIt }]);
      setCurrentIndex((prev) => prev + 1);
      setIsRevealed(false);
      setGradingState(null);
    }, 180);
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
      if (isComplete || !currentDrink) return;

      if (!isRevealed && (e.code === 'Space' || e.key === 'Enter')) {
        e.preventDefault();
        setIsRevealed(true);
        return;
      }

      if (isRevealed) {
        if (e.key === '1' || e.key === 'ArrowLeft') {
          e.preventDefault();
          handleGrade(false);
        } else if (e.key === '2' || e.key === 'ArrowRight') {
          e.preventDefault();
          handleGrade(true);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (deck.length === 0) {
    return (
      <div className="bg-white border border-[#E2E6EC] rounded-xl p-8 text-center">
        <h2 className="font-display text-2xl font-semibold text-[#11161F]">
          No drinks queued
        </h2>
        <p className="mt-2 text-sm text-[#525E70]">
          There are no drinks in this study set right now.
        </p>
        <button
          type="button"
          onClick={onRestartFullDeck}
          className="mt-6 inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] text-sm font-semibold text-white bg-[#134E4A] hover:bg-[#0F3F3C] rounded-lg transition-colors whitespace-nowrap"
        >
          <Shuffle className="w-4 h-4" />
          Study Full Deck
        </button>
      </div>
    );
  }

  if (isComplete) {
    const roundCorrect = outcomes.filter((o) => o.knewIt).length;
    const roundMissed = outcomes.filter((o) => !o.knewIt);
    const accuracy = Math.round((roundCorrect / outcomes.length) * 100);

    return (
      <div className="bg-white border border-[#E2E6EC] rounded-xl p-6 sm:p-8 animate-reveal">
        <div className="flex flex-wrap items-baseline justify-between gap-4 pb-6 border-b border-[#E8ECF1]">
          <div>
            <p className="text-xs font-medium text-[#525E70]">
              {isReviewMode ? 'Missed Drinks Review' : 'Flashcard Round'} · Complete
            </p>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-[#11161F]">
              {roundMissed.length === 0
                ? 'Clean sweep across the deck'
                : `${roundCorrect} of ${outcomes.length} recalled`}
            </h2>
          </div>
          <div className="font-mono-tabular text-2xl font-semibold text-[#134E4A]">
            {accuracy}%
          </div>
        </div>

        {roundMissed.length > 0 ? (
          <div className="py-6 border-b border-[#E8ECF1]">
            <p className="text-sm font-semibold text-[#11161F] mb-3">
              Flagged for review ({roundMissed.length})
            </p>
            <ul className="divide-y divide-[#E8ECF1]">
              {roundMissed.map(({ drink }) => (
                <li
                  key={drink.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1"
                >
                  <span className="font-display text-base font-semibold text-[#11161F]">
                    {drink.name}
                  </span>
                  <span className="text-xs text-[#525E70]">
                    {drink.baseSpirit}
                    {!isFieldUnspecified(drink.glassware) && ` · ${drink.glassware}`}
                    {!isFieldUnspecified(drink.garnish) && ` · ${drink.garnish}`}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="py-6 text-sm text-[#525E70] border-b border-[#E8ECF1]">
            Every recipe in this round was marked as known. Shuffle again to reinforce recall or switch to Multiple Choice to test individual specs.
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
          <button
            type="button"
            onClick={onRestartFullDeck}
            className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] text-sm font-semibold rounded-lg transition-colors whitespace-nowrap ${
              totalMissedCount > 0
                ? 'text-[#11161F] bg-[#F1F4F8] hover:bg-[#E5EAF0]'
                : 'text-white bg-[#134E4A] hover:bg-[#0F3F3C]'
            }`}
          >
            <Shuffle className="w-4 h-4" />
            New Shuffled Round
          </button>
        </div>
      </div>
    );
  }

  const ingredientLines = splitIngredients(currentDrink!.ingredients);
  const progressPercent = ((currentIndex + (isRevealed ? 0.5 : 0)) / deck.length) * 100;

  return (
    <div className="space-y-4">
      {/* Progress Track */}
      <div className="flex items-center justify-between text-xs text-[#525E70]">
        <div className="flex items-center gap-2">
          <span className="font-mono-tabular font-medium text-[#11161F]">
            Card {currentIndex + 1} / {deck.length}
          </span>
          <span aria-hidden="true">·</span>
          <span>{isReviewMode ? 'Missed Drinks Review' : 'Active Recall'}</span>
        </div>
        <button
          type="button"
          onClick={onRestartFullDeck}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#525E70] hover:text-[#11161F] transition-colors whitespace-nowrap"
        >
          <Shuffle className="w-3.5 h-3.5" />
          Reshuffle
        </button>
      </div>

      <div className="h-1 w-full bg-[#E5EAF0] rounded-full overflow-hidden">
        <div
          className="h-full bg-[#134E4A] transition-transform duration-200 origin-left"
          style={{ transform: `scaleX(${Math.max(0.04, progressPercent / 100)})` }}
        />
      </div>

      {/* Main Flashcard Surface */}
      <div
        className={`bg-white border rounded-xl transition-colors duration-150 ${
          gradingState === 'got-it'
            ? 'border-emerald-500 bg-emerald-50/40'
            : gradingState === 'review-again'
              ? 'border-rose-500 bg-rose-50/40'
              : 'border-[#E2E6EC]'
        }`}
      >
        {!isRevealed ? (
          <div
            role="button"
            tabIndex={0}
            onClick={() => setIsRevealed(true)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setIsRevealed(true);
              }
            }}
            className="p-8 sm:p-12 min-h-[340px] flex flex-col items-center justify-center text-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134E4A] focus-visible:ring-inset rounded-xl"
          >
            <p className="text-xs font-medium text-[#525E70] mb-4">
              Recall base spirit, ingredients, method, glassware, and garnish
            </p>
            <h2 className="font-display text-4xl sm:text-5xl font-semibold text-[#11161F] tracking-tight text-balance">
              {currentDrink!.name}
            </h2>
            <div className="mt-10">
              <span className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] text-sm font-semibold text-white bg-[#134E4A] hover:bg-[#0F3F3C] rounded-lg transition-colors">
                <Eye className="w-4 h-4" />
                Reveal Full Spec
              </span>
            </div>
          </div>
        ) : (
          <div className="p-6 sm:p-8 animate-reveal">
            <div className="pb-5 border-b border-[#E8ECF1] flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#11161F]">
                {currentDrink!.name}
              </h2>
              <span className="text-sm font-medium text-[#134E4A]">
                {currentDrink!.baseSpirit}
              </span>
            </div>

            <dl className="divide-y divide-[#E8ECF1]">
              <div className="py-4 grid grid-cols-1 sm:grid-cols-[120px_1fr] gap-1 sm:gap-4">
                <dt className="text-xs font-semibold text-[#525E70] sm:pt-0.5">
                  Base Spirit
                </dt>
                <dd className="text-[15px] font-medium text-[#11161F]">
                  {currentDrink!.baseSpirit || 'Not specified'}
                </dd>
              </div>

              <div className="py-4 grid grid-cols-1 sm:grid-cols-[120px_1fr] gap-1 sm:gap-4">
                <dt className="text-xs font-semibold text-[#525E70] sm:pt-0.5">
                  Ingredients
                </dt>
                <dd className="text-[15px] text-[#11161F]">
                  <ul className="space-y-1.5">
                    {ingredientLines.map((line, i) => (
                      <li key={i} className="leading-snug flex items-start gap-2.5">
                        <span
                          aria-hidden="true"
                          className="text-[#8B95A5] select-none leading-snug"
                        >
                          &ndash;
                        </span>
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </dd>
              </div>

              <div className="py-4 grid grid-cols-1 sm:grid-cols-[120px_1fr] gap-1 sm:gap-4">
                <dt className="text-xs font-semibold text-[#525E70] sm:pt-0.5">
                  Method
                </dt>
                <dd
                  className={`text-[15px] leading-relaxed ${
                    isFieldUnspecified(currentDrink!.method)
                      ? 'text-[#8B95A5] italic'
                      : 'text-[#11161F]'
                  }`}
                >
                  {currentDrink!.method || 'Not specified'}
                </dd>
              </div>

              <div className="py-4 grid grid-cols-1 sm:grid-cols-[120px_1fr] gap-1 sm:gap-4">
                <dt className="text-xs font-semibold text-[#525E70] sm:pt-0.5">
                  Glassware
                </dt>
                <dd
                  className={`text-[15px] ${
                    isFieldUnspecified(currentDrink!.glassware)
                      ? 'text-[#8B95A5] italic'
                      : 'text-[#11161F]'
                  }`}
                >
                  {currentDrink!.glassware || 'Not specified'}
                </dd>
              </div>

              <div className="py-4 grid grid-cols-1 sm:grid-cols-[120px_1fr] gap-1 sm:gap-4">
                <dt className="text-xs font-semibold text-[#525E70] sm:pt-0.5">
                  Garnish
                </dt>
                <dd
                  className={`text-[15px] ${
                    isFieldUnspecified(currentDrink!.garnish)
                      ? 'text-[#8B95A5] italic'
                      : 'text-[#11161F]'
                  }`}
                >
                  {currentDrink!.garnish || 'Not specified'}
                </dd>
              </div>
            </dl>

            {/* Self-Grading Buttons */}
            <div className="pt-6 mt-2 border-t border-[#E8ECF1] grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={gradingState !== null}
                onClick={() => handleGrade(false)}
                className="flex items-center justify-center gap-2 px-4 py-3 min-h-[48px] text-sm font-semibold text-rose-800 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600"
              >
                <RotateCcw className="w-4 h-4 shrink-0" />
                <span>Review again</span>
              </button>
              <button
                type="button"
                disabled={gradingState !== null}
                onClick={() => handleGrade(true)}
                className="flex items-center justify-center gap-2 px-4 py-3 min-h-[48px] text-sm font-semibold text-emerald-900 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 rounded-lg transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
              >
                <Check className="w-4 h-4 shrink-0" />
                <span>Got it</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
