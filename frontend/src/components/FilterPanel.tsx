import type { CountySummary, DocumentSource } from "../types";
import { DocTypeCombobox, type DocTypeOption } from "./DocTypeCombobox";

export interface FilterState {
  county: string;
  source: DocumentSource | "";
  docType: string;
  dateFrom: string;
  dateTo: string;
  book: string;
  volume: string;
  page: string;
  number: string;
}

interface FilterPanelProps {
  filters: FilterState;
  counties: CountySummary[];
  sources: Array<{ source: string; cnt: number }>;
  docTypes: DocTypeOption[];
  onChange: (next: FilterState) => void;
  onReset: () => void;
}

const SOURCE_LABELS: Record<string, string> = {
  texasfile: "TexasFile",
  courthousedirect: "CourthouseDirect (OCR)",
  neumo: "Neumo / PublicSearch",
  tyler: "Tyler Self-Service",
  edoc: "eDoc Technologies",
  aumentum: "Aumentum / iHarris",
  eagleweb: "Tyler EagleWeb",
  countyfusion: "CountyFusion",
  harris: "Harris County Clerk",
  valence: "Valence (Orange Hist.)",
  uslandrecords: "USLandRecords",
};

export function FilterPanel({
  filters,
  counties,
  docTypes,
  sources,
  onChange,
  onReset,
}: FilterPanelProps) {
  const update = <K extends keyof FilterState>(key: K, value: FilterState[K]) => {
    onChange({ ...filters, [key]: value });
  };

  return (
    <div className="border border-line bg-stone p-5">
      <div className="mb-5 flex items-center justify-between border-b border-line pb-3">
        <h2 className="label scene-tag text-ink">Filters</h2>
        <button
          type="button"
          onClick={onReset}
          className="label text-link text-accent hover:text-ink"
        >
          Reset all
        </button>
      </div>

      <div className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-4">
        <label className="block">
          <span className="field-label">County</span>
          <select
            value={filters.county}
            onChange={(e) => update("county", e.target.value)}
            className="field-input cursor-pointer"
          >
            <option value="">All counties</option>
            {counties.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
                {c.indexed_in_manticore > 0
                  ? ` (${c.indexed_in_manticore.toLocaleString()})`
                  : ""}
              </option>
            ))}
          </select>
        </label>

        <div className="block">
          <span className="field-label">Document Type</span>
          <DocTypeCombobox
            value={filters.docType}
            options={docTypes}
            onChange={(next) => update("docType", next)}
          />
        </div>

        <label className="block">
          <span className="field-label">Filed From</span>
          <input
            type="date"
            value={filters.dateFrom}
            onChange={(e) => update("dateFrom", e.target.value)}
            className="field-input font-mono"
          />
        </label>

        <label className="block">
          <span className="field-label">Filed To</span>
          <input
            type="date"
            value={filters.dateTo}
            onChange={(e) => update("dateTo", e.target.value)}
            className="field-input font-mono"
          />
        </label>

        <label className="block">
          <span className="field-label">Source</span>
          <select
            value={filters.source}
            onChange={(e) => update("source", e.target.value as DocumentSource | "")}
            className="field-input cursor-pointer"
          >
            <option value="">All sources</option>
            {(sources.length > 0
              ? sources
              : [
                  { source: "texasfile", cnt: 0 },
                  { source: "courthousedirect", cnt: 0 },
                ]
            ).map((item) => (
              <option key={item.source} value={item.source}>
                {SOURCE_LABELS[item.source] ?? item.source}
                {item.cnt > 0 ? ` (${item.cnt.toLocaleString()})` : ""}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="field-label">Instrument # (Exact)</span>
          <input
            type="text"
            value={filters.number}
            onChange={(e) => update("number", e.target.value)}
            placeholder="e.g. 1972-0042"
            className="field-input font-mono"
          />
        </label>

        <div className="grid grid-cols-3 gap-4 sm:col-span-2">
          <label className="block">
            <span className="field-label">Book</span>
            <input
              type="text"
              value={filters.book}
              onChange={(e) => update("book", e.target.value)}
              placeholder="—"
              className="field-input font-mono"
            />
          </label>
          <label className="block">
            <span className="field-label">Volume</span>
            <input
              type="text"
              value={filters.volume}
              onChange={(e) => update("volume", e.target.value)}
              placeholder="—"
              className="field-input font-mono"
            />
          </label>
          <label className="block">
            <span className="field-label">Page</span>
            <input
              type="text"
              value={filters.page}
              onChange={(e) => update("page", e.target.value)}
              placeholder="—"
              className="field-input font-mono"
            />
          </label>
        </div>
      </div>
    </div>
  );
}
