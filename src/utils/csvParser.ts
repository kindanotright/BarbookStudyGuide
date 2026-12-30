import type { CocktailRecipe } from '../types/cocktail';

const REQUIRED_HEADERS = [
  'drink name',
  'base spirit',
  'ingredients',
  'method',
  'glassware',
  'garnish',
] as const;

/**
 * RFC-4180 compliant CSV parser supporting quoted fields, embedded commas,
 * escaped quotes (""), and CRLF/LF line endings.
 */
function parseCsvRows(input: string): string[][] {
  const text = input.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentField += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentField += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        currentRow.push(currentField.trim());
        currentField = '';
      } else if (ch === '\r' && next === '\n') {
        currentRow.push(currentField.trim());
        if (currentRow.some((cell) => cell.length > 0)) {
          rows.push(currentRow);
        }
        currentRow = [];
        currentField = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        currentRow.push(currentField.trim());
        if (currentRow.some((cell) => cell.length > 0)) {
          rows.push(currentRow);
        }
        currentRow = [];
        currentField = '';
      } else {
        currentField += ch;
      }
    }
  }

  currentRow.push(currentField.trim());
  if (currentRow.some((cell) => cell.length > 0)) {
    rows.push(currentRow);
  }

  return rows;
}

function slugify(name: string, index: number): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return base ? `${base}-${index}` : `drink-${index}`;
}

export interface CsvParseResult {
  recipes: CocktailRecipe[];
  error?: string;
}

export function parseCocktailCsv(csvText: string): CsvParseResult {
  if (!csvText.trim()) {
    return { recipes: [], error: 'Please choose a CSV file or paste your recipes first.' };
  }

  const rows = parseCsvRows(csvText);
  if (rows.length < 2) {
    return {
      recipes: [],
      error: 'Include a header row and at least one drink recipe.',
    };
  }

  const headerRow = rows[0].map((h) => h.trim().toLowerCase());
  const colIndex = new Map<string, number>();
  headerRow.forEach((h, idx) => colIndex.set(h, idx));

  const missingHeaders = REQUIRED_HEADERS.filter((h) => !colIndex.has(h));
  if (missingHeaders.length > 0) {
    return {
      recipes: [],
      error: `Please include these columns in your header row: ${missingHeaders
        .map((h) =>
          h
            .split(' ')
            .map((w) => w[0].toUpperCase() + w.slice(1))
            .join(' ')
        )
        .join(', ')}.`,
    };
  }

  const recipes: CocktailRecipe[] = [];
  const seenNames = new Set<string>();

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    const getCell = (key: (typeof REQUIRED_HEADERS)[number]) => {
      const idx = colIndex.get(key);
      return idx !== undefined && idx < row.length ? row[idx].trim() : '';
    };

    const name = getCell('drink name');
    if (!name) continue;

    const normalizedName = name.toLowerCase();
    const id = seenNames.has(normalizedName)
      ? slugify(name, i)
      : name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || `drink-${i}`;
    seenNames.add(normalizedName);

    recipes.push({
      id,
      name,
      baseSpirit: getCell('base spirit'),
      ingredients: getCell('ingredients'),
      method: getCell('method'),
      glassware: getCell('glassware'),
      garnish: getCell('garnish'),
    });
  }

  if (recipes.length === 0) {
    return {
      recipes: [],
      error: 'No drink recipes with a name were found in this file.',
    };
  }

  return { recipes };
}

function escapeCsvCell(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function serializeRecipesToCsv(recipes: CocktailRecipe[]): string {
  const header = 'Drink Name,Base Spirit,Ingredients,Method,Glassware,Garnish';
  const lines = recipes.map((r) =>
    [r.name, r.baseSpirit, r.ingredients, r.method, r.glassware, r.garnish]
      .map(escapeCsvCell)
      .join(',')
  );
  return [header, ...lines].join('\n');
}

export function splitIngredients(ingredients: string): string[] {
  if (!ingredients.trim()) return [];
  if (ingredients.includes(';')) {
    return ingredients
      .split(';')
      .map((part) => part.trim())
      .filter(Boolean);
  }
  return [ingredients.trim()];
}
