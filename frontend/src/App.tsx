import { ArrowUpRight } from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { fetchCounties, fetchDocumentDetail, fetchStats, searchDocuments } from "./api";
import { BatchSearchView } from "./components/BatchSearchView";
import type { DocTypeOption } from "./components/DocTypeCombobox";
import { DocumentDrawer } from "./components/DocumentDrawer";
import { FilterPanel, type FilterState } from "./components/FilterPanel";
import { IndioLogo } from "./components/IndioLogo";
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

interface SearchOverrides {
  query?: string;
  field?: SearchField;
  mode?: SearchMode;
  sort?: SortOption;
  filters?: FilterState;
}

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
    async (nextOffset: number, overrides?: SearchOverrides) => {
      const activeQuery = overrides?.query ?? query;
      const activeField = overrides?.field ?? field;
      const activeMode = overrides?.mode ?? mode;
      const activeSort = overrides?.sort ?? sort;
      const activeFilters = overrides?.filters ?? filters;

      setLoading(true);
      setError(null);
      try {
        const res = await searchDocuments({
          query: activeQuery,
          field: activeField,
          mode: activeMode,
          counties: activeFilters.county ? [activeFilters.county] : [],
          source: activeFilters.source || null,
          doc_types: activeFilters.docType.trim() ? [activeFilters.docType.trim()] : [],
          filed_date_from: activeFilters.dateFrom || null,
          filed_date_to: activeFilters.dateTo || null,
          book: activeFilters.book || null,
          volume: activeFilters.volume || null,
          page: activeFilters.page || null,
          number: activeFilters.number || null,
          sort: activeSort,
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

  const handleSearchParty = (partyName: string) => {
    const cleaned = partyName.trim();
    if (!cleaned) return;
    setTab("search");
    setQuery(cleaned);
    setField("parties");
    setDetail(null);
    setDetailLoading(false);
    void runSearch(0, { query: cleaned, field: "parties" });
    window.scrollTo({ top: 0, behavior: "smooth" });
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

  const docTypes: DocTypeOption[] = (stats?.doc_types ?? [])
    .map((d) => ({
      value: String(d.doc_type || "").trim(),
      count: typeof d.cnt === "number" ? d.cnt : undefined,
    }))
    .filter((d) => Boolean(d.value));

  const activeFilterCount = Object.values(filters).filter((v) => v.trim() !== "").length;
  const countyCount = stats?.counties_indexed.length ?? counties.length;

  return (
    <div className="flex min-h-screen flex-col bg-paper text-ink">
      <header className="dark-surface sticky top-0 z-40 border-b border-night-line bg-night text-paper">
        <a
          href="#main"
          className="sr-only z-50 bg-paper px-4 py-2 text-ink focus:not-sr-only focus:absolute focus:left-4 focus:top-4"
        >
          Skip to content
        </a>

        <div className="mx-auto flex h-16 max-w-screen-2xl items-center justify-between gap-4 px-4 sm:px-6 md:h-[72px] lg:px-10">
          <div className="flex items-center gap-4 sm:gap-5">
            <a
              href="https://indio.inc"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Indio Inc website"
              className="flex min-h-11 items-center text-paper transition-opacity hover:opacity-90"
            >
              <IndioLogo height={18} className="text-paper" />
            </a>
            <span className="hidden h-5 w-px bg-night-border sm:block" aria-hidden="true" />
            <button
              type="button"
              onClick={() => setTab("search")}
              className="label hidden text-smoke transition-colors hover:text-paper sm:inline-block"
            >
              County Clerk
            </button>
          </div>

          <nav aria-label="Workspace" className="flex items-center gap-6 sm:gap-8">
            <button
              type="button"
              onClick={() => setTab("search")}
              aria-current={tab === "search" ? "page" : undefined}
              className={`nav-link transition-colors ${
                tab === "search" ? "text-paper" : "text-smoke hover:text-paper"
              }`}
            >
              Index Search
            </button>
            <button
              type="button"
              onClick={() => setTab("batch")}
              aria-current={tab === "batch" ? "page" : undefined}
              className={`nav-link transition-colors ${
                tab === "batch" ? "text-paper" : "text-smoke hover:text-paper"
              }`}
            >
              Batch Lookup
            </button>
          </nav>

          <div className="hidden items-center gap-6 md:flex">
            {stats && (
              <div className="label flex items-center gap-2.5 text-paper">
                <span
                  className="pulse-dot inline-block h-2 w-2 rounded-full bg-accent-light"
                  aria-hidden="true"
                />
                <span className="tabular-nums">
                  {stats.manticore_documents.toLocaleString()}
                </span>
                <span className="text-smoke">docs</span>
              </div>
            )}
            <a
              href="https://indio.inc"
              target="_blank"
              rel="noopener noreferrer"
              className="nav-link hidden items-center gap-1 text-smoke transition-colors hover:text-paper lg:inline-flex"
            >
              indio.inc
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      </header>

      <main
        id="main"
        tabIndex={-1}
        className="mx-auto w-full max-w-screen-2xl flex-1 px-4 pb-16 pt-8 outline-none sm:px-6 lg:px-10 lg:pt-10"
      >
        <section className="mb-6 border-b border-line pb-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="label scene-tag text-mute">Texas Grantor–Grantee Index</p>
            <p className="label hidden text-ash sm:block">Indio Inc · Dallas, Texas</p>
          </div>

          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h1 className="font-display text-[32px] font-semibold leading-[1.02] tracking-[-0.04em] text-ink sm:text-[42px]">
                {tab === "search" ? "County Clerk Search" : "Batch Name Lookup"}
                <span className="text-accent">.</span>
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-mute sm:text-[15px]">
                {tab === "search"
                  ? "Search recorded instruments, grantors, grantees, and legal descriptions across Texas county clerk archives."
                  : "Run up to 100 party name queries in a single pass across indexed county clerk records."}
              </p>
            </div>

            {stats && (
              <dl className="flex flex-wrap items-center gap-x-8 gap-y-3 border-t border-line pt-4 lg:border-t-0 lg:pt-0">
                <div>
                  <dt className="label text-ash">Indexed Records</dt>
                  <dd className="mt-0.5 font-display text-2xl font-semibold tabular-nums tracking-[-0.03em] text-ink">
                    {stats.manticore_documents.toLocaleString()}
                  </dd>
                </div>
                <div className="border-l border-line pl-6">
                  <dt className="label text-ash">Counties</dt>
                  <dd className="mt-0.5 font-display text-2xl font-semibold tabular-nums tracking-[-0.03em] text-ink">
                    {countyCount.toLocaleString()}
                  </dd>
                </div>
                <div className="border-l border-line pl-6">
                  <dt className="label text-ash">Hydration</dt>
                  <dd className="mt-1 flex items-center gap-2 text-xs font-medium uppercase tracking-[0.06em] text-graphite">
                    <span
                      className={`inline-block h-1.5 w-1.5 rounded-full ${
                        stats.postgres_connected ? "bg-accent" : "bg-ash"
                      }`}
                      aria-hidden="true"
                    />
                    {stats.postgres_connected ? "Postgres Live" : "Manticore Only"}
                  </dd>
                </div>
              </dl>
            )}
          </div>
        </section>

        <div className="space-y-5">
          {tab === "search" ? (
            <>
              <SearchBar
                query={query}
                field={field}
                mode={mode}
                loading={loading}
                showFilters={showFilters}
                activeFilterCount={activeFilterCount}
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
                <div
                  role="alert"
                  className="border border-danger/30 border-l-2 border-l-danger bg-danger/[0.06] px-4 py-3 text-sm text-danger"
                >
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
                  void runSearch(0, { sort: nextSort });
                }}
                onPageChange={(nextOffset) => void runSearch(nextOffset)}
                onSelect={(hit) => void handleSelectHit(hit)}
                onSearchParty={handleSearchParty}
              />
            </>
          ) : (
            <BatchSearchView counties={counties} onSelectHit={(hit) => void handleSelectHit(hit)} />
          )}
        </div>
      </main>

      <footer className="dark-surface border-t border-night-line bg-night text-paper">
        <div className="mx-auto flex max-w-screen-2xl flex-col gap-6 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-10">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <a
              href="https://indio.inc"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Indio Inc"
              className="text-paper transition-opacity hover:opacity-90"
            >
              <IndioLogo height={15} className="text-paper" />
            </a>
            <span className="hidden h-4 w-px bg-night-border sm:block" aria-hidden="true" />
            <p className="label text-smoke">AI · Data · Energy · Dallas, TX</p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-sm">
            <a
              href="https://indio.inc"
              target="_blank"
              rel="noopener noreferrer"
              className="nav-link inline-flex items-center gap-1 text-paper"
            >
              indio.inc
              <ArrowUpRight className="h-3.5 w-3.5 text-accent-light" aria-hidden="true" />
            </a>
            <a
              href="https://indio.inc/careers"
              target="_blank"
              rel="noopener noreferrer"
              className="nav-link inline-flex items-center gap-1 text-smoke transition-colors hover:text-paper"
            >
              Careers
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      </footer>

      <DocumentDrawer
        detail={detail}
        loading={detailLoading}
        onSearchParty={handleSearchParty}
        onClose={() => {
          setDetail(null);
          setDetailLoading(false);
        }}
      />
    </div>
  );
}
