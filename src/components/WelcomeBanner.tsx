import { ArrowRight, X } from 'lucide-react';

interface WelcomeBannerProps {
  recipeCount: number;
  onStartFlashcards: () => void;
  onStartQuiz: () => void;
  onBrowseRecipes: () => void;
  onDismiss: () => void;
}

export function WelcomeBanner({
  recipeCount,
  onStartFlashcards,
  onStartQuiz,
  onBrowseRecipes,
  onDismiss,
}: WelcomeBannerProps) {
  return (
    <section
      aria-labelledby="welcome-heading"
      className="mb-8 bg-white border border-[#E2E6EC] rounded-xl p-6 sm:p-8 animate-reveal"
    >
      <div className="flex items-start justify-between gap-4 pb-6 border-b border-[#E8ECF1]">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-[#134E4A]">
            Getting Started · {recipeCount} recipes ready
          </p>
          <h1
            id="welcome-heading"
            className="mt-1.5 font-display text-2xl sm:text-3xl font-semibold text-[#11161F] tracking-tight text-balance"
          >
            Welcome to Barbook
          </h1>
          <p className="mt-2 text-sm sm:text-[15px] text-[#525E70] leading-relaxed">
            A focused study deck for memorizing mixed drink recipes straight from your own CSV list—everything runs locally in your browser with no account required.
          </p>
        </div>

        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss welcome message"
          className="p-2 -mr-1 -mt-1 text-[#525E70] hover:text-[#11161F] hover:bg-[#F1F4F8] rounded-lg transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134E4A]"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="py-6 grid grid-cols-1 md:grid-cols-3 gap-6 border-b border-[#E8ECF1]">
        <div>
          <h2 className="text-sm font-semibold text-[#11161F]">
            1. Flashcards
          </h2>
          <p className="mt-1 text-xs sm:text-[13px] text-[#525E70] leading-relaxed">
            Start with just the drink name, reveal the full ingredients and build specs, and mark whether you got it or need another pass.
          </p>
        </div>

        <div className="md:border-l md:border-[#E8ECF1] md:pl-6">
          <h2 className="text-sm font-semibold text-[#11161F]">
            2. Multiple-Choice Quiz
          </h2>
          <p className="mt-1 text-xs sm:text-[13px] text-[#525E70] leading-relaxed">
            Test base spirits, methods, glassware, garnish, or full specs with instant feedback—unspecified fields are skipped automatically.
          </p>
        </div>

        <div className="md:border-l md:border-[#E8ECF1] md:pl-6">
          <h2 className="text-sm font-semibold text-[#11161F]">
            3. Missed Review &amp; Custom Lists
          </h2>
          <p className="mt-1 text-xs sm:text-[13px] text-[#525E70] leading-relaxed">
            Drinks you miss are saved in your review queue so you can drill them next, and you can swap in your own CSV recipe file anytime.
          </p>
        </div>
      </div>

      <div className="pt-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onStartFlashcards}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] text-sm font-semibold text-white bg-[#134E4A] hover:bg-[#0F3F3C] rounded-lg transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134E4A] focus-visible:ring-offset-2"
          >
            <span>Start with Flashcards</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onStartQuiz}
            className="inline-flex items-center justify-center px-4 py-2.5 min-h-[44px] text-sm font-semibold text-[#11161F] bg-[#F1F4F8] hover:bg-[#E5EAF0] rounded-lg transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134E4A]"
          >
            Try Multiple Choice
          </button>

          <button
            type="button"
            onClick={onBrowseRecipes}
            className="px-2 py-2 text-sm font-medium text-[#525E70] hover:text-[#11161F] transition-colors whitespace-nowrap"
          >
            Browse all {recipeCount} recipes
          </button>
        </div>

        <button
          type="button"
          onClick={onDismiss}
          className="text-xs font-medium text-[#525E70] hover:text-[#11161F] transition-colors whitespace-nowrap"
        >
          Dismiss
        </button>
      </div>
    </section>
  );
}
