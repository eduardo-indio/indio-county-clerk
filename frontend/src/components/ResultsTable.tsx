import { ArrowUpDown, ChevronLeft, ChevronRight } from "lucide-react";
import type { SearchHit, SortOption } from "../types";

interface ResultsTableProps {
  hits: SearchHit[];
  total: number;
  tookMs: number;
  limit: number;
  offset: number;
  sort: SortOption;
  loading: boolean;
  onSortChange: (sort: SortOption) => void;
  onPageChange: (nextOffset: number) => void;
  onSelect: (hit: SearchHit) => void;
}

const SORTS: Array<{ value: SortOption; label: string }> = [
  { value: "filed_date_desc", label: "Newest filed" },
  { value: "filed_date_asc", label: "Oldest filed" },
  { value: "relevance", label: "Relevance" },
  { value: "number_asc", label: "Instrument # (A-Z)" },
  { value: "number_desc", label: "Instrument # (Z-A)" },
  { value: "updated_desc", label: "Recently synced" },
];

function PartyList({ names, tone }: { names: string[]; tone: "indigo" | "emerald" }) {
  if (!names.length) return <span className="text-xs text-slate-400">—</span>;
  const visible = names.slice(0, 3);
  const extra = names.length - visible.length;
  const cls =
    tone === "indigo"
      ? "bg-indigo-50 text-indigo-800 border-indigo-200"
      : "bg-emerald-50 text-emerald-800 border-emerald-200";
  return (
    <div className="flex flex-wrap gap-1">
      {visible.map((name, idx) => (
        <span
          key={`${name}-${idx}`}
          className={`inline-block rounded border px-1.5 py-0.5 text-xs font-medium ${cls}`}
        >
          {name}
        </span>
      ))}
      {extra > 0 && (
        <span className="inline-block rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-600">
          +{extra} more
        </span>
      )}
    </div>
  );
}

export function ResultsTable({
  hits,
  total,
  tookMs,
  limit,
  offset,
  sort,
  loading,
  onSortChange,
  onPageChange,
  onSelect,
}: ResultsTableProps) {
  const from = total === 0 ? 0 : offset + 1;
  const to = Math.min(offset + hits.length, total);

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-3">
        <div className="text-sm text-slate-600">
          Showing <span className="font-semibold text-slate-900">{from}–{to}</span> of{" "}
          <span className="font-semibold text-slate-900">{total.toLocaleString()}</span> results
          <span className="ml-2 text-xs text-slate-400">({tookMs} ms)</span>
        </div>

        <div className="flex items-center gap-2">
          <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
          <select
            aria-label="Sort results"
            value={sort}
            onChange={(e) => onSortChange(e.target.value as SortOption)}
            className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700"
          >
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
          <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">Filed</th>
              <th className="px-4 py-3">County / Inst #</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Grantors</th>
              <th className="px-4 py-3">Grantees</th>
              <th className="px-4 py-3">Book / Vol / Pg</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading && hits.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-slate-400">
                  Searching Manticore...
                </td>
              </tr>
            ) : hits.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-slate-400">
                  No documents matched your query.
                </td>
              </tr>
            ) : (
              hits.map((hit) => (
                <tr
                  key={hit.manticore_id}
                  onClick={() => onSelect(hit)}
                  className="cursor-pointer transition hover:bg-indigo-50/40"
                >
                  <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-slate-700">
                    {hit.filed_date ?? "—"}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <div className="font-medium capitalize text-slate-900">{hit.county_slug}</div>
                    <div className="font-mono text-xs text-slate-500">{hit.number || "—"}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-800">{hit.doc_type || "—"}</div>
                    {hit.subtype && (
                      <div className="text-xs text-slate-500">{hit.subtype}</div>
                    )}
                  </td>
                  <td className="max-w-xs px-4 py-3">
                    <PartyList names={hit.grantors} tone="indigo" />
                  </td>
                  <td className="max-w-xs px-4 py-3">
                    <PartyList names={hit.grantees} tone="emerald" />
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-slate-600">
                    {[hit.book, hit.volume, hit.page].filter(Boolean).join(" / ") || "—"}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-4 py-3">
        <button
          type="button"
          disabled={offset === 0 || loading}
          onClick={() => onPageChange(Math.max(0, offset - limit))}
          className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          Previous
        </button>
        <span className="text-xs text-slate-500">
          Page {Math.floor(offset / limit) + 1} of {Math.max(1, Math.ceil(total / limit))}
        </span>
        <button
          type="button"
          disabled={offset + limit >= total || loading}
          onClick={() => onPageChange(offset + limit)}
          className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40"
        >
          Next
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
