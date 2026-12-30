import { useMemo, useState } from 'react';
import { Bookmark, Search } from 'lucide-react';
import type { CocktailRecipe } from '../types/cocktail';
import { splitIngredients } from '../utils/csvParser';
import { getPrimarySpiritFamilyLabel, isFieldUnspecified } from '../utils/quizEngine';

interface RecipeSheetViewProps {
  recipes: CocktailRecipe[];
  missedIds: Set<string>;
  datasetLabel: string;
  onToggleMissed: (drinkId: string) => void;
  onPracticeFlashcards: (onlyMissed: boolean) => void;
}

export function RecipeSheetView({
  recipes,
  missedIds,
  datasetLabel,
  onToggleMissed,
  onPracticeFlashcards,
}: RecipeSheetViewProps) {
  const [search, setSearch] = useState('');
  const [spiritFilter, setSpiritFilter] = useState<string>('All');

  const spiritFamilies = useMemo(() => {
    const labels = Array.from(
      new Set(recipes.map((r) => getPrimarySpiritFamilyLabel(r.baseSpirit)))
    ).sort();
    return ['All', ...(missedIds.size > 0 ? ['Missed'] : []), ...labels];
  }, [recipes, missedIds.size]);

  const filteredRecipes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return recipes.filter((r) => {
      if (spiritFilter === 'Missed' && !missedIds.has(r.id)) return false;
      if (
        spiritFilter !== 'All' &&
        spiritFilter !== 'Missed' &&
        getPrimarySpiritFamilyLabel(r.baseSpirit) !== spiritFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        r.name.toLowerCase().includes(q) ||
        r.baseSpirit.toLowerCase().includes(q) ||
        r.ingredients.toLowerCase().includes(q) ||
        r.glassware.toLowerCase().includes(q) ||
        r.garnish.toLowerCase().includes(q)
      );
    });
  }, [recipes, search, spiritFilter, missedIds]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#525E70]">
            Active Recipe List · {datasetLabel} · {recipes.length} recipes
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-[#11161F]">
            Recipe Spec Sheet
          </h1>
        </div>

        <div className="flex items-center gap-2">
          {missedIds.size > 0 && (
            <button
              type="button"
              onClick={() => onPracticeFlashcards(true)}
              className="px-4 py-2 min-h-[40px] text-xs font-semibold text-white bg-[#134E4A] hover:bg-[#0F3F3C] rounded-lg transition-colors whitespace-nowrap"
            >
              Drill Missed ({missedIds.size})
            </button>
          )}
        </div>
      </div>

      {/* Search & Spirit Family Filter */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-[#8B95A5] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by drink, spirit, or ingredient..."
            className="w-full pl-10 pr-4 py-2.5 min-h-[42px] text-sm bg-white border border-[#D8DFE8] rounded-lg text-[#11161F] placeholder:text-[#8B95A5] focus:outline-none focus:border-[#134E4A] focus:ring-1 focus:ring-[#134E4A]"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#EDF0F5] rounded-lg overflow-x-auto">
          {spiritFamilies.map((fam) => {
            const active = spiritFilter === fam;
            return (
              <button
                key={fam}
                type="button"
                onClick={() => setSpiritFilter(fam)}
                className={`px-3 py-1.5 min-h-[34px] text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white text-[#11161F] shadow-xs font-semibold'
                    : 'text-[#525E70] hover:text-[#11161F]'
                }`}
              >
                {fam}
              </button>
            );
          })}
        </div>
      </div>

      {/* Recipe Ledger */}
      <div className="bg-white border border-[#E2E6EC] rounded-xl divide-y divide-[#E8ECF1]">
        {filteredRecipes.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#525E70]">
            No recipes match your current filter.
          </div>
        ) : (
          filteredRecipes.map((recipe) => {
            const isMissed = missedIds.has(recipe.id);
            const lines = splitIngredients(recipe.ingredients);

            return (
              <article key={recipe.id} className="p-5 sm:p-6">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                      <h2 className="font-display text-xl font-semibold text-[#11161F]">
                        {recipe.name}
                      </h2>
                      <span className="text-xs font-medium text-[#134E4A]">
                        {recipe.baseSpirit}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onToggleMissed(recipe.id)}
                    aria-pressed={isMissed}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                      isMissed
                        ? 'bg-rose-50 border-rose-200 text-rose-800 hover:bg-rose-100'
                        : 'bg-white border-[#E2E6EC] text-[#525E70] hover:text-[#11161F] hover:border-[#C5CEDB]'
                    }`}
                  >
                    <Bookmark
                      className={`w-3.5 h-3.5 ${isMissed ? 'fill-rose-700 text-rose-700' : ''}`}
                    />
                    <span>{isMissed ? 'In Review Queue' : 'Flag to Review'}</span>
                  </button>
                </div>

                <div className="mt-4 grid grid-cols-1 md:grid-cols-12 gap-4 text-sm">
                  <div className="md:col-span-5">
                    <p className="text-xs font-semibold text-[#525E70] mb-1">
                      Ingredients
                    </p>
                    <ul className="space-y-1 text-[#11161F]">
                      {lines.map((line, i) => (
                        <li key={i} className="leading-snug flex items-start gap-2">
                          <span aria-hidden="true" className="text-[#8B95A5]">
                            &ndash;
                          </span>
                          <span>{line}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="md:col-span-3">
                    <p className="text-xs font-semibold text-[#525E70] mb-1">
                      Method
                    </p>
                    <p
                      className={`leading-snug ${
                        isFieldUnspecified(recipe.method)
                          ? 'text-[#8B95A5] italic'
                          : 'text-[#11161F]'
                      }`}
                    >
                      {recipe.method || 'Not specified'}
                    </p>
                  </div>

                  <div className="md:col-span-2">
                    <p className="text-xs font-semibold text-[#525E70] mb-1">
                      Glassware
                    </p>
                    <p
                      className={`leading-snug ${
                        isFieldUnspecified(recipe.glassware)
                          ? 'text-[#8B95A5] italic'
                          : 'text-[#11161F]'
                      }`}
                    >
                      {recipe.glassware || 'Not specified'}
                    </p>
                  </div>

                  <div className="md:col-span-2">
                    <p className="text-xs font-semibold text-[#525E70] mb-1">
                      Garnish
                    </p>
                    <p
                      className={`leading-snug ${
                        isFieldUnspecified(recipe.garnish)
                          ? 'text-[#8B95A5] italic'
                          : 'text-[#11161F]'
                      }`}
                    >
                      {recipe.garnish || 'Not specified'}
                    </p>
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
