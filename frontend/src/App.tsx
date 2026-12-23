import { Database, Layers, Search } from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { fetchCounties, fetchDocumentDetail, fetchStats, searchDocuments } from "./api";
import { BatchSearchView } from "./components/BatchSearchView";
import { FilterPanel, type FilterState } from "./components/FilterPanel";
import { DocumentDrawer } from "./components/DocumentDrawer";
import { ResultsTable } from "./components/ResultsTable";
import { SearchBar } from "./components/SearchBar";
import type {
  CountySummary,
  DocumentDetail,
  SearchField,
  SearchHit,
  SearchMode,
  SearchResponse,
  SortOption,
  StatsResponse,
} from "./types";

const EMPTY_FILTERS: FilterState = {
  county: "",
  source: "",
  docType: "",
  dateFrom: "",
  dateTo: "",
  book: "",
  volume: "",
  page: "",
  number: "",
};

const PAGE_SIZE = 25;

export default function App() {
  const [tab, setTab] = useState<"search" | "batch">("search");
  const [query, setQuery] = useState("");
  const [field, setField] = useState<SearchField>("parties");
  const [mode, setMode] = useState<SearchMode>("contains");
  const [sort, setSort] = useState<SortOption>("filed_date_desc");
  const [filters, setFilters] = useState<FilterState>(EMPTY_FILTERS);
  const [showFilters, setShowFilters] = useState(true);
  const [offset, setOffset] = useState(0);

  const [counties, setCounties] = useState<CountySummary[]>([]);
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [response, setResponse] = useState<SearchResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [detail, setDetail] = useState<DocumentDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const runSearch = useCallback(
    async (nextOffset: number, nextSort: SortOption = sort) => {
      setLoading(true);
      setError(null);
      try {
        const res = await searchDocuments({
          query,
          field,
          mode,
          counties: filters.county ? [filters.county] : [],
          source: filters.source || null,
          doc_types: filters.docType.trim() ? [filters.docType.trim()] : [],
          filed_date_from: filters.dateFrom || null,
          filed_date_to: filters.dateTo || null,
          book: filters.book || null,
          volume: filters.volume || null,
          page: filters.page || null,
          number: filters.number || null,
          sort: nextSort,
          limit: PAGE_SIZE,
          offset: nextOffset,
        });
        setResponse(res);
        setOffset(nextOffset);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Search failed");
      } finally {
        setLoading(false);
      }
    },
    [query, field, mode, filters, sort]
  );

  useEffect(() => {
    void fetchCounties()
      .then(setCounties)
      .catch(() => undefined);
    void fetchStats()
      .then(setStats)
      .catch(() => undefined);
    void runSearch(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void runSearch(0);
  };

  const handleSelectHit = async (hit: SearchHit) => {
    setDetail(null);
    setDetailLoading(true);
    try {
      const full = await fetchDocumentDetail(hit.record_uuid);
      setDetail(full);
    } catch {
      setDetail({
        record_uuid: hit.record_uuid,
        source: hit.source,
        county_slug: hit.county_slug,
        number: hit.number,
        filed_date: hit.filed_date,
        book: hit.book,
        volume: hit.volume,
        page: hit.page,
        doc_type: hit.doc_type || null,
        subtype: hit.subtype || null,
        n_pages: null,
        grantors: hit.grantors,
        grantees: hit.grantees,
        remarks: hit.remarks_text ? [hit.remarks_text] : [],
        legals: hit.legals_text ? [hit.legals_text] : [],
        blob_uri: null,
        downloaded: false,
        first_seen_at: null,
        updated_at: null,
        references: [],
      });
    } finally {
      setDetailLoading(false);
    }
  };

  const docTypes = (stats?.doc_types ?? [])
    .map((d) => String(d.doc_type || ""))
    .filter(Boolean);

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white">
              <Database className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-bold text-slate-900">Indio County Clerk</h1>
              <p className="text-xs text-slate-500">Texas Grantor-Grantee Index Search</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {stats && (
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                {stats.manticore_documents.toLocaleString()} indexed docs
              </span>
            )}
            <div className="flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs font-medium">
              <button
                type="button"
                onClick={() => setTab("search")}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 ${
                  tab === "search" ? "bg-white text-indigo-700 shadow-xs" : "text-slate-600"
                }`}
              >
                <Search className="h-3.5 w-3.5" />
                Search
              </button>
              <button
                type="button"
                onClick={() => setTab("batch")}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 ${
                  tab === "batch" ? "bg-white text-indigo-700 shadow-xs" : "text-slate-600"
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                Batch
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-4 px-4 py-6 sm:px-6">
        {tab === "search" ? (
          <>
            <SearchBar
              query={query}
              field={field}
              mode={mode}
              loading={loading}
              showFilters={showFilters}
              onQueryChange={setQuery}
              onFieldChange={setField}
              onModeChange={setMode}
              onToggleFilters={() => setShowFilters((v) => !v)}
              onSubmit={handleSubmit}
            />

            {showFilters && (
              <FilterPanel
                filters={filters}
                counties={counties}
                docTypes={docTypes}
                sources={stats?.sources_indexed ?? []}
                onChange={setFilters}
                onReset={() => setFilters(EMPTY_FILTERS)}
              />
            )}

            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </div>
            )}

            <ResultsTable
              hits={response?.hits ?? []}
              total={response?.total ?? 0}
              tookMs={response?.took_ms ?? 0}
              limit={PAGE_SIZE}
              offset={offset}
              sort={sort}
              loading={loading}
              onSortChange={(nextSort) => {
                setSort(nextSort);
                void runSearch(0, nextSort);
              }}
              onPageChange={(nextOffset) => void runSearch(nextOffset)}
              onSelect={(hit) => void handleSelectHit(hit)}
            />
          </>
        ) : (
          <BatchSearchView counties={counties} onSelectHit={(hit) => void handleSelectHit(hit)} />
        )}
      </main>

      <DocumentDrawer
        detail={detail}
        loading={detailLoading}
        onClose={() => {
          setDetail(null);
          setDetailLoading(false);
        }}
      />
    </div>
  );
}
