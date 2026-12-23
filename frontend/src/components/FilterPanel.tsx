import type { CountySummary, DocumentSource } from "../types";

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
  docTypes: string[];
  sources: Array<{ source: string; cnt: number }>;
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
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Filters</h2>
        <button
          type="button"
          onClick={onReset}
          className="text-xs font-medium text-indigo-600 hover:text-indigo-800"
        >
          Reset all
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="flex flex-col gap-1 text-xs font-medium text-slate-600">
          County
          <select
            value={filters.county}
            onChange={(e) => update("county", e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm text-slate-800"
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

        <label className="flex flex-col gap-1 text-xs font-medium text-slate-600">
          Document Type
          <input
            list="doc-type-options"
            value={filters.docType}
            onChange={(e) => update("docType", e.target.value)}
            placeholder="e.g. DEED, ASSIGNMENT"
            className="rounded-lg border border-slate-300 px-2.5 py-2 text-sm text-slate-800"
          />
          <datalist id="doc-type-options">
            {docTypes.map((dt) => (
              <option key={dt} value={dt} />
            ))}
          </datalist>
        </label>

        <label className="flex flex-col gap-1 text-xs font-medium text-slate-600">
          Filed From
          <input
            type="date"
            value={filters.dateFrom}
            onChange={(e) => update("dateFrom", e.target.value)}
            className="rounded-lg border border-slate-300 px-2.5 py-2 text-sm text-slate-800"
          />
        </label>

        <label className="flex flex-col gap-1 text-xs font-medium text-slate-600">
          Filed To
          <input
            type="date"
            value={filters.dateTo}
            onChange={(e) => update("dateTo", e.target.value)}
            className="rounded-lg border border-slate-300 px-2.5 py-2 text-sm text-slate-800"
          />
        </label>

        <label className="flex flex-col gap-1 text-xs font-medium text-slate-600">
          Source
          <select
            value={filters.source}
            onChange={(e) => update("source", e.target.value as DocumentSource | "")}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm text-slate-800"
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

        <label className="flex flex-col gap-1 text-xs font-medium text-slate-600">
          Instrument # (exact)
          <input
            type="text"
            value={filters.number}
            onChange={(e) => update("number", e.target.value)}
            placeholder="e.g. 1972-0042"
            className="rounded-lg border border-slate-300 px-2.5 py-2 text-sm text-slate-800"
          />
        </label>

        <div className="grid grid-cols-3 gap-2 sm:col-span-2">
          <label className="flex flex-col gap-1 text-xs font-medium text-slate-600">
            Book
            <input
              type="text"
              value={filters.book}
              onChange={(e) => update("book", e.target.value)}
              className="rounded-lg border border-slate-300 px-2.5 py-2 text-sm text-slate-800"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs font-medium text-slate-600">
            Volume
            <input
              type="text"
              value={filters.volume}
              onChange={(e) => update("volume", e.target.value)}
              className="rounded-lg border border-slate-300 px-2.5 py-2 text-sm text-slate-800"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs font-medium text-slate-600">
            Page
            <input
              type="text"
              value={filters.page}
              onChange={(e) => update("page", e.target.value)}
              className="rounded-lg border border-slate-300 px-2.5 py-2 text-sm text-slate-800"
            />
          </label>
        </div>
      </div>
    </div>
  );
}
