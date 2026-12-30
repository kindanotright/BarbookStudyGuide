export interface CocktailRecipe {
  id: string;
  name: string;
  baseSpirit: string;
  ingredients: string;
  method: string;
  glassware: string;
  garnish: string;
}

export type AppMode = 'flashcards' | 'quiz' | 'recipes';

export type CoreQuizField = 'baseSpirit' | 'method' | 'glassware' | 'garnish';
export type QuizField = CoreQuizField | 'bySpec';
export type QuizCategoryFilter = 'all' | QuizField;

export interface QuizChoice {
  id: string;
  label: string;
  isCorrect: boolean;
  isFallback?: boolean;
}

export interface QuizQuestion {
  id: string;
  drink: CocktailRecipe;
  field: QuizField;
  fieldLabel: string;
  prompt: string;
  specLines?: string[];
  choices: QuizChoice[];
  correctAnswer: string;
}

export interface SessionStats {
  correct: number;
  total: number;
  streak: number;
  bestStreak: number;
}
