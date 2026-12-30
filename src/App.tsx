import { useCallback, useEffect, useMemo, useState } from 'react';
import { RotateCcw, Upload, X } from 'lucide-react';
import { CsvImportModal } from './components/CsvImportModal';
import { FlashcardDeck } from './components/FlashcardDeck';
import { QuizEngineView } from './components/QuizEngineView';
import { RecipeSheetView } from './components/RecipeSheetView';
import { WelcomeBanner } from './components/WelcomeBanner';
import { DEFAULT_COCKTAIL_CSV, DEFAULT_CSV_FILENAME } from './data/defaultCsv';
import type {
  AppMode,
  CocktailRecipe,
  QuizCategoryFilter,
  QuizQuestion,
  SessionStats,
} from './types/cocktail';
import { parseCocktailCsv } from './utils/csvParser';
import { generateQuizRound, shuffleArray } from './utils/quizEngine';

const STORAGE_KEYS = {
  missedIds: 'barbook_missed_drink_ids_v1',
  customCsv: 'barbook_custom_csv_v1',
  customCsvName: 'barbook_custom_csv_name_v1',
  welcomeDismissed: 'barbook_welcome_dismissed_v1',
};

function loadWelcomeVisibility(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEYS.welcomeDismissed) !== 'true';
  } catch {
    return true;
  }
}

function loadInitialDataset(): {
  recipes: CocktailRecipe[];
  datasetLabel: string;
  isCustom: boolean;
} {
  try {
    const savedCsv = window.localStorage.getItem(STORAGE_KEYS.customCsv);
    const savedName = window.localStorage.getItem(STORAGE_KEYS.customCsvName);
    if (savedCsv) {
      const parsed = parseCocktailCsv(savedCsv);
      if (!parsed.error && parsed.recipes.length > 0) {
        return {
          recipes: parsed.recipes,
          datasetLabel: savedName || 'custom_recipes.csv',
          isCustom: true,
        };
      }
    }
  } catch {
    // Ignore storage access errors
  }

  const parsedDefault = parseCocktailCsv(DEFAULT_COCKTAIL_CSV);
  return {
    recipes: parsedDefault.recipes,
    datasetLabel: DEFAULT_CSV_FILENAME,
    isCustom: false,
  };
}

function loadInitialMissedIds(validRecipes: CocktailRecipe[]): Set<string> {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.missedIds);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return new Set();
    const validIds = new Set(validRecipes.map((r) => r.id));
    return new Set(arr.filter((id): id is string => typeof id === 'string' && validIds.has(id)));
  } catch {
    return new Set();
  }
}

export default function App() {
  const initialData = useMemo(() => loadInitialDataset(), []);

  const [recipes, setRecipes] = useState<CocktailRecipe[]>(initialData.recipes);
  const [datasetLabel, setDatasetLabel] = useState<string>(initialData.datasetLabel);
  const [isCustomDataset, setIsCustomDataset] = useState<boolean>(initialData.isCustom);

  const [mode, setMode] = useState<AppMode>('flashcards');
  const [missedIds, setMissedIds] = useState<Set<string>>(() =>
    loadInitialMissedIds(initialData.recipes)
  );
  const [stats, setStats] = useState<SessionStats>({
    correct: 0,
    total: 0,
    streak: 0,
    bestStreak: 0,
  });

  // Flashcard round state
  const [flashcardDeck, setFlashcardDeck] = useState<CocktailRecipe[]>(() =>
    shuffleArray(initialData.recipes)
  );
  const [flashcardReviewMode, setFlashcardReviewMode] = useState(false);
  const [flashcardRoundKey, setFlashcardRoundKey] = useState(0);

  // Quiz round state
  const [quizFilter, setQuizFilter] = useState<QuizCategoryFilter>('all');
  const [quizReviewMode, setQuizReviewMode] = useState(false);
  const [quizPoolCount, setQuizPoolCount] = useState<number>(initialData.recipes.length);
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>(() =>
    generateQuizRound(initialData.recipes, initialData.recipes, 'all')
  );
  const [quizRoundKey, setQuizRoundKey] = useState(0);

  // CSV Modal & First-time Welcome
  const [isCsvModalOpen, setIsCsvModalOpen] = useState(false);
  const [sessionJustReset, setSessionJustReset] = useState(false);
  const [showWelcome, setShowWelcome] = useState<boolean>(() =>
    loadWelcomeVisibility()
  );

  const dismissWelcome = useCallback(() => {
    setShowWelcome(false);
    try {
      window.localStorage.setItem(STORAGE_KEYS.welcomeDismissed, 'true');
    } catch {
      // Ignore storage write errors
    }
  }, []);

  // Persist missed drink IDs to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEYS.missedIds,
        JSON.stringify(Array.from(missedIds))
      );
    } catch {
      // Ignore storage write errors
    }
  }, [missedIds]);

  const missedRecipes = useMemo(
    () => recipes.filter((r) => missedIds.has(r.id)),
    [recipes, missedIds]
  );

  const startFlashcardRound = useCallback(
    (onlyMissed: boolean, sourceRecipes: CocktailRecipe[] = recipes) => {
      const pool = onlyMissed
        ? sourceRecipes.filter((r) => missedIds.has(r.id))
        : sourceRecipes;
      setFlashcardDeck(shuffleArray(pool));
      setFlashcardReviewMode(onlyMissed);
      setFlashcardRoundKey((k) => k + 1);
      setMode('flashcards');
    },
    [recipes, missedIds]
  );

  const startQuizRound = useCallback(
    (
      filter: QuizCategoryFilter,
      onlyMissed: boolean,
      sourceRecipes: CocktailRecipe[] = recipes
    ) => {
      const pool = onlyMissed
        ? sourceRecipes.filter((r) => missedIds.has(r.id))
        : sourceRecipes;
      setQuizFilter(filter);
      setQuizReviewMode(onlyMissed);
      setQuizPoolCount(pool.length);
      setQuizQuestions(generateQuizRound(pool, sourceRecipes, filter));
      setQuizRoundKey((k) => k + 1);
      setMode('quiz');
    },
    [recipes, missedIds]
  );

  const recordOutcome = useCallback((drink: CocktailRecipe, isCorrect: boolean) => {
    setStats((prev) => {
      const nextStreak = isCorrect ? prev.streak + 1 : 0;
      return {
        correct: prev.correct + (isCorrect ? 1 : 0),
        total: prev.total + 1,
        streak: nextStreak,
        bestStreak: Math.max(prev.bestStreak, nextStreak),
      };
    });

    setMissedIds((prev) => {
      const next = new Set(prev);
      if (isCorrect) {
        next.delete(drink.id);
      } else {
        next.add(drink.id);
      }
      return next;
    });
  }, []);

  const handleFlashcardGrade = useCallback(
    (drink: CocktailRecipe, knewIt: boolean) => {
      recordOutcome(drink, knewIt);
    },
    [recordOutcome]
  );

  const handleQuizAnswer = useCallback(
    (question: QuizQuestion, isCorrect: boolean) => {
      recordOutcome(question.drink, isCorrect);
    },
    [recordOutcome]
  );

  const handleToggleMissed = useCallback((drinkId: string) => {
    setMissedIds((prev) => {
      const next = new Set(prev);
      if (next.has(drinkId)) {
        next.delete(drinkId);
      } else {
        next.add(drinkId);
      }
      return next;
    });
  }, []);

  const handleApplyCsv = useCallback(
    (csvText: string, fileName: string, parsedRecipes: CocktailRecipe[]) => {
      try {
        window.localStorage.setItem(STORAGE_KEYS.customCsv, csvText);
        window.localStorage.setItem(STORAGE_KEYS.customCsvName, fileName);
      } catch {
        // Ignore storage write errors
      }

      setRecipes(parsedRecipes);
      setDatasetLabel(fileName);
      setIsCustomDataset(true);
      setMissedIds(new Set());
      setStats({ correct: 0, total: 0, streak: 0, bestStreak: 0 });
      setFlashcardDeck(shuffleArray(parsedRecipes));
      setFlashcardReviewMode(false);
      setFlashcardRoundKey((k) => k + 1);
      setQuizFilter('all');
      setQuizReviewMode(false);
      setQuizPoolCount(parsedRecipes.length);
      setQuizQuestions(generateQuizRound(parsedRecipes, parsedRecipes, 'all'));
      setQuizRoundKey((k) => k + 1);
    },
    []
  );

  const handleRestoreDefault = useCallback(() => {
    try {
      window.localStorage.removeItem(STORAGE_KEYS.customCsv);
      window.localStorage.removeItem(STORAGE_KEYS.customCsvName);
    } catch {
      // Ignore storage write errors
    }

    const parsedDefault = parseCocktailCsv(DEFAULT_COCKTAIL_CSV).recipes;
    setRecipes(parsedDefault);
    setDatasetLabel(DEFAULT_CSV_FILENAME);
    setIsCustomDataset(false);
    setMissedIds(new Set());
    setStats({ correct: 0, total: 0, streak: 0, bestStreak: 0 });
    setFlashcardDeck(shuffleArray(parsedDefault));
    setFlashcardReviewMode(false);
    setFlashcardRoundKey((k) => k + 1);
    setQuizFilter('all');
    setQuizReviewMode(false);
    setQuizPoolCount(parsedDefault.length);
    setQuizQuestions(generateQuizRound(parsedDefault, parsedDefault, 'all'));
    setQuizRoundKey((k) => k + 1);
  }, []);

  const handleResetSession = useCallback(() => {
    setStats({ correct: 0, total: 0, streak: 0, bestStreak: 0 });
    setMissedIds(new Set());
    setFlashcardDeck(shuffleArray(recipes));
    setFlashcardReviewMode(false);
    setFlashcardRoundKey((k) => k + 1);
    setQuizReviewMode(false);
    setQuizPoolCount(recipes.length);
    setQuizQuestions(generateQuizRound(recipes, recipes, quizFilter));
    setQuizRoundKey((k) => k + 1);
    setSessionJustReset(true);
  }, [recipes, quizFilter]);

  useEffect(() => {
    if (!sessionJustReset) return;
    const timer = window.setTimeout(() => setSessionJustReset(false), 1800);
    return () => window.clearTimeout(timer);
  }, [sessionJustReset]);

  const accuracyPct =
    stats.total > 0 ? Math.round((stats.correct / stats.total) * 100) : null;

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8FA] text-[#11161F]">
      {/* Top Bar: Clean 3-Zone Contract */}
      <header className="bg-white border-b border-[#E2E6EC]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
          <button
            type="button"
            onClick={() => setMode('flashcards')}
            className="font-display text-xl font-semibold tracking-tight text-[#11161F] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134E4A] rounded"
          >
            Barbook
          </button>

          <nav
            aria-label="Study modes"
            className="hidden sm:flex items-center gap-6 text-sm font-medium"
          >
            {(
              [
                { id: 'flashcards', label: 'Flashcards' },
                { id: 'quiz', label: 'Multiple Choice' },
                { id: 'recipes', label: `Recipes (${recipes.length})` },
              ] as const
            ).map((tab) => {
              const active = mode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setMode(tab.id)}
                  className={`py-5 border-b-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:text-[#134E4A] ${
                    active
                      ? 'border-[#134E4A] text-[#11161F] font-semibold'
                      : 'border-transparent text-[#525E70] hover:text-[#11161F]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setIsCsvModalOpen(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] text-xs font-semibold text-white bg-[#134E4A] hover:bg-[#0F3F3C] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134E4A] focus-visible:ring-offset-2"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Swap CSV</span>
            </button>
          </div>
        </div>

        {/* Mobile Mode Switcher (non-sticky, compact) */}
        <div className="sm:hidden border-t border-[#E8ECF1] px-4 py-2 bg-[#FAFBFD]">
          <div className="grid grid-cols-3 gap-1 p-1 bg-[#EDF0F5] rounded-lg">
            {(
              [
                { id: 'flashcards', label: 'Flashcards' },
                { id: 'quiz', label: 'Quiz' },
                { id: 'recipes', label: `Recipes (${recipes.length})` },
              ] as const
            ).map((tab) => {
              const active = mode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setMode(tab.id)}
                  className={`py-2 min-h-[38px] text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-white text-[#11161F] shadow-xs font-semibold'
                      : 'text-[#525E70]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-10">
        {showWelcome && (
          <WelcomeBanner
            recipeCount={recipes.length}
            onStartFlashcards={() => {
              dismissWelcome();
              setMode('flashcards');
            }}
            onStartQuiz={() => {
              dismissWelcome();
              setMode('quiz');
            }}
            onBrowseRecipes={() => {
              dismissWelcome();
              setMode('recipes');
            }}
            onDismiss={dismissWelcome}
          />
        )}

        {mode === 'recipes' ? (
          <RecipeSheetView
            recipes={recipes}
            missedIds={missedIds}
            datasetLabel={datasetLabel}
            onToggleMissed={handleToggleMissed}
            onPracticeFlashcards={(onlyMissed) => startFlashcardRound(onlyMissed)}
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
            {/* Mobile Compact Session Strip */}
            <div className="lg:hidden flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E2E6EC] text-xs text-[#525E70]">
              <div className="flex items-center gap-3">
                <span>
                  Score{' '}
                  <strong className="font-mono-tabular font-semibold text-[#11161F]">
                    {stats.correct} / {stats.total}
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Streak{' '}
                  <strong className="font-mono-tabular font-semibold text-[#11161F]">
                    {stats.streak}
                  </strong>
                </span>
              </div>

              <div className="flex items-center gap-3">
                {missedRecipes.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      mode === 'flashcards'
                        ? startFlashcardRound(true)
                        : startQuizRound(quizFilter, true)
                    }
                    className="inline-flex items-center gap-1.5 font-semibold text-[#134E4A] hover:underline whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Review Missed ({missedRecipes.length})
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleResetSession}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] font-medium text-[#525E70] hover:text-[#11161F] bg-white border border-[#E2E6EC] rounded-md transition-colors whitespace-nowrap"
                >
                  <RotateCcw className="w-3 h-3" />
                  {sessionJustReset ? 'Reset!' : 'Reset Session'}
                </button>
              </div>
            </div>

            {/* Primary Focal Stage */}
            <section className="lg:col-span-8 min-w-0">
              {mode === 'flashcards' ? (
                <FlashcardDeck
                  key={flashcardRoundKey}
                  deck={flashcardDeck}
                  isReviewMode={flashcardReviewMode}
                  totalMissedCount={missedRecipes.length}
                  onGrade={handleFlashcardGrade}
                  onReviewMissed={() => startFlashcardRound(true)}
                  onRestartFullDeck={() => startFlashcardRound(false)}
                />
              ) : (
                <QuizEngineView
                  key={quizRoundKey}
                  questions={quizQuestions}
                  activeFilter={quizFilter}
                  totalPoolCount={quizPoolCount}
                  isReviewMode={quizReviewMode}
                  totalMissedCount={missedRecipes.length}
                  onChangeFilter={(nextFilter) =>
                    startQuizRound(nextFilter, quizReviewMode)
                  }
                  onAnswer={handleQuizAnswer}
                  onReviewMissed={() => startQuizRound('all', true)}
                  onReviewMissedAsFlashcards={() => startFlashcardRound(true)}
                  onRestartRound={() => startQuizRound(quizFilter, false)}
                />
              )}
            </section>

            {/* Right Session & Missed Drinks Sidebar */}
            <aside className="lg:col-span-4 space-y-6">
              {/* Session Stats Panel */}
              <div className="bg-white border border-[#E2E6EC] rounded-xl p-5">
                <div className="flex items-baseline justify-between gap-2 pb-4 border-b border-[#E8ECF1]">
                  <h2 className="text-sm font-semibold text-[#11161F]">
                    Session Progress
                  </h2>
                  {sessionJustReset && (
                    <span className="text-xs font-medium text-emerald-700">
                      Session reset
                    </span>
                  )}
                </div>

                <dl className="pt-4 grid grid-cols-2 gap-y-4 gap-x-4">
                  <div>
                    <dt className="text-xs text-[#525E70]">Score</dt>
                    <dd className="mt-1 font-mono-tabular text-2xl font-semibold text-[#11161F]">
                      {stats.correct}
                      <span className="text-base font-normal text-[#8B95A5]">
                        /{stats.total}
                      </span>
                    </dd>
                  </div>

                  <div>
                    <dt className="text-xs text-[#525E70]">Current Streak</dt>
                    <dd className="mt-1 font-mono-tabular text-2xl font-semibold text-[#134E4A]">
                      {stats.streak}
                    </dd>
                  </div>

                  <div className="pt-3 border-t border-[#E8ECF1]">
                    <dt className="text-xs text-[#525E70]">Accuracy</dt>
                    <dd className="mt-0.5 font-mono-tabular text-sm font-semibold text-[#11161F]">
                      {accuracyPct !== null ? `${accuracyPct}%` : '—'}
                    </dd>
                  </div>

                  <div className="pt-3 border-t border-[#E8ECF1]">
                    <dt className="text-xs text-[#525E70]">Best Streak</dt>
                    <dd className="mt-0.5 font-mono-tabular text-sm font-semibold text-[#11161F]">
                      {stats.bestStreak}
                    </dd>
                  </div>
                </dl>

                <div className="pt-4 mt-4 border-t border-[#E8ECF1]">
                  <button
                    type="button"
                    onClick={handleResetSession}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] text-xs font-semibold text-[#11161F] bg-[#F1F4F8] hover:bg-[#E5EAF0] rounded-lg transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134E4A]"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{sessionJustReset ? 'Session Reset' : 'Reset Session'}</span>
                  </button>
                </div>
              </div>

              {/* Missed Drinks Queue */}
              <div className="bg-white border border-[#E2E6EC] rounded-xl p-5">
                <div className="flex items-baseline justify-between gap-2 pb-3 border-b border-[#E8ECF1]">
                  <h2 className="text-sm font-semibold text-[#11161F]">
                    Missed Drinks ({missedRecipes.length})
                  </h2>
                  {missedRecipes.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setMissedIds(new Set())}
                      className="text-xs font-medium text-[#525E70] hover:text-[#11161F] transition-colors whitespace-nowrap"
                    >
                      Clear all
                    </button>
                  )}
                </div>

                {missedRecipes.length === 0 ? (
                  <p className="pt-4 text-xs text-[#525E70] leading-relaxed">
                    Drinks you miss in Quiz mode or mark &ldquo;Review again&rdquo; in Flashcards appear here and stay saved in this browser.
                  </p>
                ) : (
                  <>
                    <ul className="divide-y divide-[#E8ECF1] mt-1 max-h-56 overflow-y-auto">
                      {missedRecipes.map((drink) => (
                        <li
                          key={drink.id}
                          className="py-2.5 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-[#11161F] truncate">
                              {drink.name}
                            </p>
                            <p className="text-xs text-[#525E70] truncate">
                              {drink.baseSpirit}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleToggleMissed(drink.id)}
                            aria-label={`Remove ${drink.name} from missed drinks`}
                            className="p-1.5 text-[#8B95A5] hover:text-[#11161F] rounded transition-colors shrink-0"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </li>
                      ))}
                    </ul>

                    <div className="pt-4 mt-2 border-t border-[#E8ECF1] space-y-2">
                      <button
                        type="button"
                        onClick={() =>
                          mode === 'flashcards'
                            ? startFlashcardRound(true)
                            : startQuizRound('all', true)
                        }
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] text-xs font-semibold text-white bg-[#134E4A] hover:bg-[#0F3F3C] rounded-lg transition-colors whitespace-nowrap"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Review Missed Drinks ({missedRecipes.length})
                      </button>
                    </div>
                  </>
                )}
              </div>

              {/* Quiet Keyboard Hint (Desktop) */}
              <div className="hidden lg:block px-1 text-xs text-[#525E70] space-y-1.5">
                <p className="font-semibold text-[#11161F]">Keyboard shortcuts</p>
                {mode === 'flashcards' ? (
                  <p>
                    <span className="font-mono-tabular text-[#11161F]">Space</span> Reveal
                    spec ·{' '}
                    <span className="font-mono-tabular text-[#11161F]">1</span> Review again ·{' '}
                    <span className="font-mono-tabular text-[#11161F]">2</span> Got it
                  </p>
                ) : (
                  <p>
                    <span className="font-mono-tabular text-[#11161F]">1–4</span> Choose
                    answer ·{' '}
                    <span className="font-mono-tabular text-[#11161F]">Enter</span> Next
                    question
                  </p>
                )}
              </div>
            </aside>
          </div>
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-[#E2E6EC] bg-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[#525E70]">
          <span>
            {datasetLabel} · {recipes.length} recipes · Saved on this device
          </span>
          <div className="flex items-center gap-4">
            {!showWelcome && (
              <button
                type="button"
                onClick={() => setShowWelcome(true)}
                className="font-medium text-[#525E70] hover:text-[#11161F] transition-colors whitespace-nowrap"
              >
                Welcome guide
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsCsvModalOpen(true)}
              className="font-medium text-[#134E4A] hover:underline whitespace-nowrap"
            >
              Load or download CSV
            </button>
          </div>
        </div>
      </footer>

      <CsvImportModal
        isOpen={isCsvModalOpen}
        isCustomDataset={isCustomDataset}
        currentRecipes={recipes}
        datasetLabel={datasetLabel}
        onClose={() => setIsCsvModalOpen(false)}
        onApplyCsv={handleApplyCsv}
        onRestoreDefault={handleRestoreDefault}
      />
    </div>
  );
}
