import { useState, type FormEvent } from "react";
import { batchSearchDocuments } from "../api";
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
    <div className="space-y-4">
      <form
        onSubmit={handleSubmit}
        className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-800">
            Batch Name Search (up to 100 names, one per line)
          </h2>
          <div className="flex flex-wrap gap-2">
            <select
              value={field}
              onChange={(e) => setField(e.target.value as "parties" | "grantors" | "grantees")}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
            >
              <option value="parties">All Parties</option>
              <option value="grantors">Grantors</option>
              <option value="grantees">Grantees</option>
            </select>
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value as SearchMode)}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
            >
              <option value="contains">Contains</option>
              <option value="match">Match</option>
              <option value="prefix">Prefix</option>
              <option value="fuzzy">Fuzzy</option>
            </select>
            <select
              value={county}
              onChange={(e) => setCounty(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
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

        <textarea
          rows={5}
          value={rawNames}
          onChange={(e) => setRawNames(e.target.value)}
          placeholder={"ESTEBAN\nSMITH JOHN\nGARCIA MARIA"}
          className="w-full rounded-lg border border-slate-300 p-3 font-mono text-sm focus:border-indigo-500 focus:outline-none"
        />

        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          {loading ? "Running batch..." : "Run Batch Search"}
        </button>
      </form>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {result && (
        <div className="space-y-3">
          <div className="text-xs text-slate-500">
            Completed {result.results.length} lookup(s) in {result.took_ms} ms
          </div>
          {result.results.map((item) => (
            <div
              key={item.name}
              className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
            >
              <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-4 py-2.5">
                <span className="font-semibold text-slate-800">{item.name}</span>
                <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                  {item.total.toLocaleString()} hit(s)
                </span>
              </div>
              {item.hits.length > 0 && (
                <div className="divide-y divide-slate-100">
                  {item.hits.map((hit) => (
                    <button
                      key={hit.manticore_id}
                      type="button"
                      onClick={() => onSelectHit(hit)}
                      className="flex w-full items-center justify-between px-4 py-2 text-left text-xs hover:bg-indigo-50/40"
                    >
                      <span className="font-mono text-slate-600">
                        {hit.filed_date ?? "—"} · {hit.county_slug} · #{hit.number || "—"}
                      </span>
                      <span className="truncate pl-4 text-slate-700">
                        {hit.doc_type} — {hit.grantors.slice(0, 2).join(", ")}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
