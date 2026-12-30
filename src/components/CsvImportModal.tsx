import { useEffect, useRef, useState } from 'react';
import { Download, RotateCcw, Upload, X } from 'lucide-react';
import type { CocktailRecipe } from '../types/cocktail';
import { parseCocktailCsv, serializeRecipesToCsv } from '../utils/csvParser';

interface CsvImportModalProps {
  isOpen: boolean;
  isCustomDataset: boolean;
  currentRecipes: CocktailRecipe[];
  datasetLabel: string;
  onClose: () => void;
  onApplyCsv: (csvText: string, fileName: string, recipes: CocktailRecipe[]) => void;
  onRestoreDefault: () => void;
}

export function CsvImportModal({
  isOpen,
  isCustomDataset,
  currentRecipes,
  datasetLabel,
  onClose,
  onApplyCsv,
  onRestoreDefault,
}: CsvImportModalProps) {
  const [rawText, setRawText] = useState('');
  const [pendingFileName, setPendingFileName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPendingFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      setRawText(content);
      const parsed = parseCocktailCsv(content);
      setError(parsed.error ?? null);
    };
    reader.readAsText(file);
  };

  const handleImportSubmit = () => {
    const parsed = parseCocktailCsv(rawText);
    if (parsed.error) {
      setError(parsed.error);
      return;
    }
    onApplyCsv(rawText, pendingFileName || 'Custom recipes', parsed.recipes);
    setRawText('');
    setPendingFileName('');
    setError(null);
    onClose();
  };

  const handleDownloadCurrent = () => {
    const csv = serializeRecipesToCsv(currentRecipes);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = datasetLabel.endsWith('.csv') ? datasetLabel : 'cocktail_recipes.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const previewResult = rawText.trim() ? parseCocktailCsv(rawText) : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#11161F]/45"
      role="dialog"
      aria-modal="true"
      aria-labelledby="csv-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white border border-[#E2E6EC] rounded-xl w-full max-w-xl p-6 sm:p-7 shadow-xl animate-reveal">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E8ECF1]">
          <div>
            <h2
              id="csv-modal-title"
              className="font-display text-xl font-semibold text-[#11161F]"
            >
              Manage Recipe CSV
            </h2>
            <p className="mt-1 text-xs text-[#525E70]">
              Current list: {datasetLabel} · {currentRecipes.length} recipes
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 text-[#525E70] hover:text-[#11161F] rounded-lg hover:bg-[#F1F4F8] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="py-5 space-y-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] text-xs font-semibold text-[#11161F] bg-[#F1F4F8] hover:bg-[#E5EAF0] rounded-lg transition-colors whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" />
              Choose CSV File
            </button>

            <button
              type="button"
              onClick={handleDownloadCurrent}
              className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] text-xs font-medium text-[#525E70] hover:text-[#11161F] border border-[#E2E6EC] rounded-lg transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Download Active CSV
            </button>

            {isCustomDataset && (
              <button
                type="button"
                onClick={() => {
                  onRestoreDefault();
                  setRawText('');
                  setError(null);
                  onClose();
                }}
                className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] text-xs font-medium text-rose-800 hover:bg-rose-50 rounded-lg transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Restore Default 12
              </button>
            )}
          </div>

          <div>
            <label
              htmlFor="csv-paste-input"
              className="block text-xs font-semibold text-[#525E70] mb-1.5"
            >
              Or paste CSV text (columns: Drink Name, Base Spirit, Ingredients, Method, Glassware, Garnish)
            </label>
            <textarea
              id="csv-paste-input"
              rows={7}
              value={rawText}
              onChange={(e) => {
                setRawText(e.target.value);
                setPendingFileName('');
                setError(null);
              }}
              placeholder="Paste your CSV rows here, starting with the header line..."
              className="w-full p-3 text-xs font-mono bg-[#FAFBFD] border border-[#D8DFE8] rounded-lg text-[#11161F] placeholder:text-[#98A2B3] focus:outline-none focus:border-[#134E4A] focus:ring-1 focus:ring-[#134E4A]"
            />
          </div>

          {error && (
            <p className="text-xs font-medium text-rose-700" role="alert">
              {error}
            </p>
          )}

          {!error && previewResult && !previewResult.error && (
            <p className="text-xs font-medium text-emerald-800">
              Ready to load {previewResult.recipes.length} recipe
              {previewResult.recipes.length === 1 ? '' : 's'}
              {pendingFileName ? ` from ${pendingFileName}` : ''}.
            </p>
          )}
        </div>

        <div className="pt-4 border-t border-[#E8ECF1] flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 min-h-[40px] text-xs font-semibold text-[#525E70] hover:text-[#11161F] rounded-lg transition-colors whitespace-nowrap"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!rawText.trim() || Boolean(previewResult?.error)}
            onClick={handleImportSubmit}
            className="px-5 py-2 min-h-[40px] text-xs font-semibold text-white bg-[#134E4A] hover:bg-[#0F3F3C] disabled:opacity-40 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap"
          >
            Load Recipes
          </button>
        </div>
      </div>
    </div>
  );
}
