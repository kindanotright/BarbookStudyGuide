import type {
  CocktailRecipe,
  CoreQuizField,
  QuizCategoryFilter,
  QuizChoice,
  QuizField,
  QuizQuestion,
} from '../types/cocktail';
import { splitIngredients } from './csvParser';

export const CORE_QUIZ_FIELDS: CoreQuizField[] = [
  'baseSpirit',
  'method',
  'glassware',
  'garnish',
];

export const FIELD_LABELS: Record<QuizField, string> = {
  baseSpirit: 'Base Spirit',
  method: 'Method',
  glassware: 'Glassware',
  garnish: 'Garnish',
  bySpec: 'Identify by Spec',
};

/**
 * Returns true if a recipe field is blank, N/A, or starts with "Not specified"
 * (including annotated blanks like "Not specified (typically coupe or Nick & Nora)").
 */
export function isFieldUnspecified(value: string | undefined | null): boolean {
  if (!value) return true;
  const normalized = value.trim().toLowerCase();
  if (!normalized) return true;
  if (
    normalized === 'n/a' ||
    normalized === 'none' ||
    normalized === '-' ||
    normalized.startsWith('not specified')
  ) {
    return true;
  }
  return false;
}

/**
 * Groups equivalent/overlapping spirit variants into canonical spirit families
 * so variants of the same spirit (e.g., "Bourbon or rye", "Rye whiskey", "Rye",
 * or "Bourbon or rum") are never used as wrong distractors for each other.
 */
export function getSpiritFamilies(spiritText: string): Set<string> {
  const text = spiritText.toLowerCase();
  const families = new Set<string>();

  if (/\b(bourbon|rye|whiskey|whisky|scotch|irish)\b/.test(text)) {
    families.add('whiskey');
  }
  if (/\b(gin|genever)\b/.test(text)) {
    families.add('gin');
  }
  if (/\b(rum|rhum|cacha[cç]a)\b/.test(text)) {
    families.add('rum');
  }
  if (/\b(cognac|brandy|armagnac|pisco|calvados)\b/.test(text)) {
    families.add('cognac');
  }
  if (/\bvodka\b/.test(text)) {
    families.add('vodka');
  }
  if (/\b(tequila|mezcal)\b/.test(text)) {
    families.add('agave');
  }
  if (/\b(amaro|campari|aperol|vermouth|chartreuse|liqueur|absinthe|sherry)\b/.test(text)) {
    families.add('liqueur');
  }

  if (families.size === 0 && text.trim()) {
    families.add(`raw:${text.trim()}`);
  }
  return families;
}

export function getPrimarySpiritFamilyLabel(spiritText: string): string {
  const families = getSpiritFamilies(spiritText);
  if (families.has('whiskey') && families.has('rum')) return 'Whiskey / Rum';
  if (families.has('whiskey')) return 'Whiskey';
  if (families.has('gin')) return 'Gin';
  if (families.has('rum')) return 'Rum';
  if (families.has('cognac')) return 'Cognac / Brandy';
  if (families.has('vodka')) return 'Vodka';
  if (families.has('agave')) return 'Agave';
  return spiritText.trim() || 'Other';
}

function getGlasswareGroups(glassText: string): Set<string> {
  const text = glassText.toLowerCase();
  const groups = new Set<string>();

  if (/\b(rocks|old fashioned|lowball|tumbler)\b/.test(text)) {
    groups.add('rocks');
  }
  if (/\b(coupe|nick\s*&\s*nora|martini|cocktail glass|chilled glass)\b/.test(text)) {
    groups.add('stemmed');
  }
  if (/\b(highball|collins)\b/.test(text)) {
    groups.add('highball');
  }
  if (/\b(mug|toddy)\b/.test(text)) {
    groups.add('mug');
  }
  if (/\b(flute)\b/.test(text)) {
    groups.add('flute');
  }
  if (/\b(hurricane|tiki)\b/.test(text)) {
    groups.add('hurricane');
  }

  if (groups.size === 0 && text.trim()) {
    groups.add(`raw:${text.trim()}`);
  }
  return groups;
}

function getGarnishGroups(garnishText: string): Set<string> {
  const text = garnishText.toLowerCase();
  const groups = new Set<string>();

  if (/\borange\b/.test(text)) groups.add('orange');
  if (/\blemon\b/.test(text)) groups.add('lemon');
  if (/\bmint\b/.test(text)) groups.add('mint');
  if (/\b(celery|olive)\b/.test(text)) groups.add('savory');
  if (/\blime\b/.test(text)) groups.add('lime');
  if (/\bcherry\b/.test(text) && !/\blemon\b/.test(text)) groups.add('cherry');
  if (/\bsalt\b/.test(text)) groups.add('salt');
  if (/\bnutmeg\b/.test(text)) groups.add('nutmeg');

  if (groups.size === 0 && text.trim()) {
    groups.add(`raw:${text.trim()}`);
  }
  return groups;
}

function setsIntersect(a: Set<string>, b: Set<string>): boolean {
  for (const item of a) {
    if (b.has(item)) return true;
  }
  return false;
}

function getSemanticGroups(field: CoreQuizField, value: string): Set<string> {
  switch (field) {
    case 'baseSpirit':
      return getSpiritFamilies(value);
    case 'glassware':
      return getGlasswareGroups(value);
    case 'garnish':
      return getGarnishGroups(value);
    case 'method':
      return new Set([value.trim().toLowerCase()]);
  }
}

export function valuesConflict(
  field: CoreQuizField,
  valueA: string,
  valueB: string
): boolean {
  if (valueA.trim().toLowerCase() === valueB.trim().toLowerCase()) {
    return true;
  }
  const groupsA = getSemanticGroups(field, valueA);
  const groupsB = getSemanticGroups(field, valueB);
  return setsIntersect(groupsA, groupsB);
}

const FALLBACK_DISTRACTORS: Record<CoreQuizField, string[]> = {
  baseSpirit: ['Tequila', 'Mezcal', 'Scotch whisky', 'Vodka', 'Gin', 'Rum', 'Cognac'],
  glassware: [
    'Martini glass',
    'Champagne flute',
    'Copper mug',
    'Hurricane glass',
    'Highball',
    'Rocks glass',
  ],
  garnish: [
    'Cocktail cherry',
    'Lime wheel',
    'Salt rim',
    'Grated nutmeg',
    'Mint bouquet',
    'Orange peel',
  ],
  method: [
    'Dry shake without ice, then shake with ice and strain',
    'Build over ice in a glass and stir gently',
    'Blend with crushed ice until smooth',
    'Stir with ice and strain',
  ],
};

export function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function getValidCoreFieldsForDrink(drink: CocktailRecipe): CoreQuizField[] {
  return CORE_QUIZ_FIELDS.filter((field) => !isFieldUnspecified(drink[field]));
}

export function getValidDrinksForFilter(
  recipes: CocktailRecipe[],
  filter: QuizCategoryFilter
): CocktailRecipe[] {
  if (filter === 'all') {
    return recipes.filter((d) => getValidCoreFieldsForDrink(d).length > 0);
  }
  if (filter === 'bySpec') {
    return recipes.filter((d) => !isFieldUnspecified(d.ingredients));
  }
  return recipes.filter((d) => !isFieldUnspecified(d[filter]));
}

function buildQuestionPrompt(field: QuizField, drink: CocktailRecipe): string {
  switch (field) {
    case 'baseSpirit':
      return `What is the base spirit in a ${drink.name}?`;
    case 'method':
      return `How is a ${drink.name} prepared?`;
    case 'glassware':
      return `Which glassware is specified for a ${drink.name}?`;
    case 'garnish':
      return `What is the garnish for a ${drink.name}?`;
    case 'bySpec':
      return `Which drink matches this ingredient spec?`;
  }
}

function buildCoreFieldChoices(
  field: CoreQuizField,
  correctValue: string,
  allRecipes: CocktailRecipe[]
): QuizChoice[] {
  const selectedValues: { label: string; isCorrect: boolean; isFallback?: boolean }[] = [
    { label: correctValue, isCorrect: true },
  ];

  // Collect all unique valid candidate values from the dataset
  const datasetCandidates = shuffleArray(
    Array.from(
      new Set(
        allRecipes
          .map((r) => r[field].trim())
          .filter((val) => !isFieldUnspecified(val))
      )
    )
  );

  // Pick up to 3 non-conflicting dataset distractors
  for (const candidate of datasetCandidates) {
    if (selectedValues.length >= 4) break;
    const conflictsWithAny = selectedValues.some((existing) =>
      valuesConflict(field, existing.label, candidate)
    );
    if (!conflictsWithAny) {
      selectedValues.push({ label: candidate, isCorrect: false, isFallback: false });
    }
  }

  // Fill with clearly distinct standard bar fallback terms only if fewer than 4 choices
  if (selectedValues.length < 4) {
    const fallbacks = shuffleArray(FALLBACK_DISTRACTORS[field]);
    for (const fallback of fallbacks) {
      if (selectedValues.length >= 4) break;
      const conflictsWithAny = selectedValues.some((existing) =>
        valuesConflict(field, existing.label, fallback)
      );
      if (!conflictsWithAny) {
        selectedValues.push({ label: fallback, isCorrect: false, isFallback: true });
      }
    }
  }

  return shuffleArray(selectedValues).map((item, idx) => ({
    id: `${field}-${idx}-${item.label.slice(0, 16)}`,
    label: item.label,
    isCorrect: item.isCorrect,
    isFallback: item.isFallback,
  }));
}

function buildBySpecChoices(
  drink: CocktailRecipe,
  allRecipes: CocktailRecipe[]
): QuizChoice[] {
  const distractors = shuffleArray(
    allRecipes.filter((r) => r.id !== drink.id && r.name.toLowerCase() !== drink.name.toLowerCase())
  ).slice(0, 3);

  const choices: QuizChoice[] = [
    { id: `spec-correct-${drink.id}`, label: drink.name, isCorrect: true },
    ...distractors.map((d, idx) => ({
      id: `spec-wrong-${idx}-${d.id}`,
      label: d.name,
      isCorrect: false,
    })),
  ];

  return shuffleArray(choices);
}

export function generateQuizRound(
  targetDrinks: CocktailRecipe[],
  allRecipes: CocktailRecipe[],
  filter: QuizCategoryFilter
): QuizQuestion[] {
  const validTargets = shuffleArray(getValidDrinksForFilter(targetDrinks, filter));
  if (validTargets.length === 0) return [];

  // Track field usage in 'all' mode so questions balance across Spirit, Method, Glassware, and Garnish
  const fieldUsage: Record<CoreQuizField, number> = {
    baseSpirit: 0,
    method: 0,
    glassware: 0,
    garnish: 0,
  };

  return validTargets.map((drink, idx) => {
    let field: QuizField;

    if (filter === 'all') {
      const validFields = getValidCoreFieldsForDrink(drink);
      // Prefer whichever valid field has been asked the fewest times so far
      const minCount = Math.min(...validFields.map((f) => fieldUsage[f]));
      const leastUsed = validFields.filter((f) => fieldUsage[f] === minCount);
      const chosen = leastUsed[Math.floor(Math.random() * leastUsed.length)];
      fieldUsage[chosen]++;
      field = chosen;
    } else {
      field = filter;
    }

    if (field === 'bySpec') {
      return {
        id: `q-${idx}-${drink.id}-bySpec`,
        drink,
        field,
        fieldLabel: FIELD_LABELS[field],
        prompt: buildQuestionPrompt(field, drink),
        specLines: splitIngredients(drink.ingredients),
        choices: buildBySpecChoices(drink, allRecipes),
        correctAnswer: drink.name,
      };
    }

    const correctAnswer = drink[field];
    return {
      id: `q-${idx}-${drink.id}-${field}`,
      drink,
      field,
      fieldLabel: FIELD_LABELS[field],
      prompt: buildQuestionPrompt(field, drink),
      choices: buildCoreFieldChoices(field, correctAnswer, allRecipes),
      correctAnswer,
    };
  });
}
