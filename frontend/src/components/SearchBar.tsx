import { Search, SlidersHorizontal } from "lucide-react";
import type { FormEvent } from "react";
import type { SearchField, SearchMode } from "../types";

interface SearchBarProps {
  query: string;
  field: SearchField;
  mode: SearchMode;
  loading: boolean;
  showFilters: boolean;
  onQueryChange: (value: string) => void;
  onFieldChange: (value: SearchField) => void;
  onModeChange: (value: SearchMode) => void;
  onToggleFilters: () => void;
  onSubmit: (e: FormEvent) => void;
}

const FIELDS: Array<{ value: SearchField; label: string }> = [
  { value: "parties", label: "All Parties" },
  { value: "grantors", label: "Grantors" },
  { value: "grantees", label: "Grantees" },
  { value: "legals", label: "Legal Desc." },
  { value: "number", label: "Instrument #" },
  { value: "remarks", label: "Remarks" },
  { value: "ocr", label: "Document Text (OCR)" },
  { value: "all", label: "All Fields" },
];

const MODES: Array<{ value: SearchMode; label: string; hint: string }> = [
  { value: "match", label: "Match", hint: "Full-text word match" },
  { value: "contains", label: "Contains", hint: "Substring (*term*)" },
  { value: "prefix", label: "Prefix", hint: "Starts with (term*)" },
  { value: "exact", label: "Exact", hint: "Exact phrase" },
  { value: "fuzzy", label: "Fuzzy", hint: "Tolerates typos" },
];

export function SearchBar({
  query,
  field,
  mode,
  loading,
  showFilters,
  onQueryChange,
  onFieldChange,
  onModeChange,
  onToggleFilters,
  onSubmit,
}: SearchBarProps) {
  return (
    <form onSubmit={onSubmit} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-col gap-3 md:flex-row">
        <select
          aria-label="Search field"
          value={field}
          onChange={(e) => onFieldChange(e.target.value as SearchField)}
          className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
        >
          {FIELDS.map((f) => (
            <option key={f.value} value={f.value}>
              {f.label}
            </option>
          ))}
        </select>

        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Search name, legal description, or instrument number (e.g. ESTEBAN, SMITH JOHN)..."
            className="w-full rounded-lg border border-slate-300 py-2.5 pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
        </div>

        <button
          type="button"
          onClick={onToggleFilters}
          className={`inline-flex items-center justify-center gap-2 rounded-lg border px-3.5 py-2.5 text-sm font-medium transition ${
            showFilters
              ? "border-indigo-300 bg-indigo-50 text-indigo-700"
              : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
          }`}
        >
          <SlidersHorizontal className="h-4 w-4" />
          Filters
        </button>

        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
        >
          {loading ? "Searching..." : "Search"}
        </button>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium uppercase tracking-wide text-slate-500">Mode:</span>
        {MODES.map((m) => (
          <button
            key={m.value}
            type="button"
            title={m.hint}
            onClick={() => onModeChange(m.value)}
            className={`rounded-full px-3 py-1 text-xs font-medium transition ${
              mode === m.value
                ? "bg-indigo-600 text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>
    </form>
  );
}
