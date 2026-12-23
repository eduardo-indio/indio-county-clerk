import { ExternalLink } from "lucide-react";
import { useState, type FormEvent } from "react";
import { batchSearchDocuments } from "../api";
import {
  buildCountyRecordsRecordUrl,
  getCountyRecordsRecordHint,
  openCountyRecordsRecord,
} from "../countyrecords";
import type { BatchSearchResponse, CountySummary, SearchHit, SearchMode } from "../types";

interface BatchSearchViewProps {
  counties: CountySummary[];
  apiKey?: string;
  onSelectHit: (hit: SearchHit) => void;
}

export function BatchSearchView({ counties, apiKey, onSelectHit }: BatchSearchViewProps) {
  const [rawNames, setRawNames] = useState("");
  const [county, setCounty] = useState("");
  const [mode, setMode] = useState<SearchMode>("contains");
  const [field, setField] = useState<"parties" | "grantors" | "grantees">("parties");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<BatchSearchResponse | null>(null);

  const parsedCount = rawNames
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean).length;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const names = rawNames
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    if (!names.length) return;
    setLoading(true);
    setError(null);
    try {
      const res = await batchSearchDocuments(
        {
          names: names.slice(0, 100),
          field,
          mode,
          counties: county ? [county] : [],
          filed_date_from: null,
          filed_date_to: null,
          per_name_limit: 10,
        },
        apiKey
      );
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Batch search failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <form
        onSubmit={handleSubmit}
        className="space-y-4 border border-line border-t-2 border-t-ink bg-parchment p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3.5">
          <h2 className="label scene-tag text-ink">
            Batch Name Search · Up to 100 names
          </h2>
          <div className="flex flex-wrap gap-2">
            <select
              aria-label="Batch search field"
              value={field}
              onChange={(e) => setField(e.target.value as "parties" | "grantors" | "grantees")}
              className="cursor-pointer border border-line bg-paper px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-ink focus:border-accent focus:outline-none"
            >
              <option value="parties">All Parties</option>
              <option value="grantors">Grantors</option>
              <option value="grantees">Grantees</option>
            </select>
            <select
              aria-label="Batch search mode"
              value={mode}
              onChange={(e) => setMode(e.target.value as SearchMode)}
              className="cursor-pointer border border-line bg-paper px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-ink focus:border-accent focus:outline-none"
            >
              <option value="contains">Contains</option>
              <option value="match">Match</option>
              <option value="prefix">Prefix</option>
              <option value="fuzzy">Fuzzy</option>
            </select>
            <select
              aria-label="Batch county filter"
              value={county}
              onChange={(e) => setCounty(e.target.value)}
              className="cursor-pointer border border-line bg-paper px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-ink focus:border-accent focus:outline-none"
            >
              <option value="">All counties</option>
              {counties.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <label className="block">
          <span className="field-label mb-2">Party names (one per line)</span>
          <textarea
            rows={6}
            value={rawNames}
            onChange={(e) => setRawNames(e.target.value)}
            placeholder={"ESTEBAN\nSMITH JOHN\nGARCIA MARIA"}
            className="w-full border border-line bg-paper p-3.5 font-mono text-sm text-ink placeholder:text-ash transition-colors hover:border-ink focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
          />
        </label>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <p className="font-mono text-xs tabular-nums text-mute">
            {parsedCount === 0
              ? "Enter one or more names to search"
              : `${Math.min(parsedCount, 100)} of 100 max names queued`}
          </p>
          <button type="submit" disabled={loading || parsedCount === 0} className="btn btn-accent">
            <span>{loading ? "Running batch..." : "Run Batch Search"}</span>
            <span className="arrow" aria-hidden="true">
              →
            </span>
          </button>
        </div>
      </form>

      {error && (
        <div
          role="alert"
          className="border border-danger/30 border-l-2 border-l-danger bg-danger/[0.06] px-4 py-3 text-sm text-danger"
        >
          {error}
        </div>
      )}

      {result && (
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-line pb-2">
            <span className="label scene-tag text-mute">Batch Results</span>
            <span className="font-mono text-xs tabular-nums text-mute">
              {result.results.length} lookup(s) · {result.took_ms} ms
            </span>
          </div>

          {result.results.map((item) => (
            <div key={item.name} className="border border-line bg-parchment">
              <div className="flex items-center justify-between border-b border-line bg-sand px-4 py-3">
                <span className="font-display text-base font-semibold tracking-[-0.02em] text-ink">
                  {item.name}
                </span>
                <span
                  className={`border px-2.5 py-0.5 font-mono text-xs font-medium tabular-nums ${
                    item.total > 0
                      ? "border-accent/25 bg-accent/[0.08] text-accent"
                      : "border-line bg-paper text-mute"
                  }`}
                >
                  {item.total.toLocaleString()} hit{item.total === 1 ? "" : "s"}
                </span>
              </div>

              {item.hits.length > 0 ? (
                <div className="divide-y divide-line/70">
                  {item.hits.map((hit) => {
                    const crUrl = buildCountyRecordsRecordUrl(hit);
                    const crHint = getCountyRecordsRecordHint(hit);
                    return (
                      <div
                        key={hit.manticore_id}
                        className="indio-row flex items-center justify-between gap-3 px-4 py-2 text-xs"
                      >
                        <button
                          type="button"
                          onClick={() => onSelectHit(hit)}
                          className="flex min-w-0 flex-1 items-center justify-between gap-4 py-0.5 text-left"
                        >
                          <span className="shrink-0 font-mono tabular-nums text-mute">
                            {hit.filed_date ?? "—"} ·{" "}
                            <span className="capitalize text-ink">{hit.county_slug}</span> · #
                            {hit.number || "—"}
                          </span>
                          <span className="truncate text-graphite">
                            <span className="font-medium text-ink">{hit.doc_type || "—"}</span>
                            {hit.grantors.length > 0 && (
                              <span className="text-mute">
                                {" "}
                                — {hit.grantors.slice(0, 2).join(", ")}
                              </span>
                            )}
                          </span>
                        </button>
                        <div className="flex shrink-0 items-center gap-2.5">
                          {crUrl && (
                            <a
                              href={crUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => {
                                if (
                                  e.metaKey ||
                                  e.ctrlKey ||
                                  e.shiftKey ||
                                  e.altKey ||
                                  e.button !== 0
                                ) {
                                  return;
                                }
                                e.preventDefault();
                                void openCountyRecordsRecord(hit, apiKey);
                              }}
                              title={`Open in countyrecords.com${crHint ? ` (${crHint})` : ""}`}
                              className="inline-flex items-center gap-1 border border-line bg-paper px-2 py-1 text-[11px] font-medium text-ink transition-colors hover:border-accent hover:bg-accent hover:text-white"
                            >
                              <span>CountyRecords</span>
                              <ExternalLink className="h-3 w-3" aria-hidden="true" />
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => onSelectHit(hit)}
                            aria-label="Open record detail"
                            className="row-arrow font-sans text-sm"
                          >
                            →
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="px-4 py-3 text-xs text-ash">No matching instruments.</div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
