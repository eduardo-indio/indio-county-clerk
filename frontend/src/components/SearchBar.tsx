import { Search, SlidersHorizontal } from "lucide-react";
import type { FormEvent } from "react";
import type { SearchField, SearchMode } from "../types";

interface SearchBarProps {
  query: string;
  field: SearchField;
  mode: SearchMode;
  loading: boolean;
  showFilters: boolean;
  activeFilterCount?: number;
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
  activeFilterCount = 0,
  onQueryChange,
  onFieldChange,
  onModeChange,
  onToggleFilters,
  onSubmit,
}: SearchBarProps) {
  const activeMode = MODES.find((m) => m.value === mode);

  return (
    <form
      onSubmit={onSubmit}
      className="border border-line border-t-2 border-t-ink bg-parchment p-5"
    >
      <div className="flex flex-col gap-3 md:flex-row">
        <select
          aria-label="Search field"
          value={field}
          onChange={(e) => onFieldChange(e.target.value as SearchField)}
          className="cursor-pointer border border-line bg-paper px-3.5 py-2.5 text-sm font-medium text-ink transition-colors hover:border-ink focus:border-accent focus:outline-none"
        >
          {FIELDS.map((f) => (
            <option key={f.value} value={f.value}>
              {f.label}
            </option>
          ))}
        </select>

        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ash"
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Search name, legal description, or instrument number (e.g. ESTEBAN, SMITH JOHN)..."
            className="w-full border border-line bg-paper py-2.5 pl-10 pr-3.5 text-sm text-ink placeholder:text-ash transition-colors hover:border-ink focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
          />
        </div>

        <button
          type="button"
          onClick={onToggleFilters}
          aria-expanded={showFilters}
          className={`inline-flex min-h-11 items-center justify-center gap-2 border px-4 py-2.5 text-sm font-medium transition-colors ${
            showFilters
              ? "border-ink bg-ink text-paper hover:bg-graphite"
              : "border-line bg-paper text-ink hover:border-ink hover:bg-stone"
          }`}
        >
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          <span>Filters</span>
          {activeFilterCount > 0 && (
            <span
              className={`ml-0.5 inline-flex h-5 min-w-5 items-center justify-center px-1.5 font-mono text-[11px] tabular-nums ${
                showFilters ? "bg-accent-light text-night" : "bg-accent text-white"
              }`}
            >
              {activeFilterCount}
            </span>
          )}
        </button>

        <button type="submit" disabled={loading} className="btn btn-accent justify-center md:justify-between">
          <span>{loading ? "Searching..." : "Search"}</span>
          <span className="arrow" aria-hidden="true">
            →
          </span>
        </button>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="label mr-2 text-mute">Mode</span>
          {MODES.map((m) => {
            const isActive = mode === m.value;
            return (
              <button
                key={m.value}
                type="button"
                title={m.hint}
                aria-pressed={isActive}
                onClick={() => onModeChange(m.value)}
                className={`inline-flex items-center gap-1.5 border px-3 py-1 text-xs font-medium transition-colors ${
                  isActive
                    ? "border-ink bg-ink text-paper"
                    : "border-line bg-paper text-mute hover:border-ink hover:text-ink"
                }`}
              >
                {isActive && (
                  <span
                    className="inline-block h-1.5 w-1.5 rounded-full bg-accent-light"
                    aria-hidden="true"
                  />
                )}
                {m.label}
              </button>
            );
          })}
        </div>

        {activeMode && (
          <span className="font-mono text-xs text-ash">{activeMode.hint}</span>
        )}
      </div>
    </form>
  );
}
