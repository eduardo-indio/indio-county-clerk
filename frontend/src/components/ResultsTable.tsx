import { ArrowUpDown, ChevronLeft, ChevronRight, ExternalLink } from "lucide-react";
import {
  buildCountyRecordsRecordUrl,
  getCountyRecordsRecordHint,
  openCountyRecordsRecord,
} from "../countyrecords";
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
  onSearchParty: (name: string) => void;
}

const SORTS: Array<{ value: SortOption; label: string }> = [
  { value: "filed_date_desc", label: "Newest filed" },
  { value: "filed_date_asc", label: "Oldest filed" },
  { value: "relevance", label: "Relevance" },
  { value: "number_asc", label: "Instrument # (A-Z)" },
  { value: "number_desc", label: "Instrument # (Z-A)" },
  { value: "updated_desc", label: "Recently synced" },
];

function PartyList({
  names,
  tone,
  onSelectParty,
}: {
  names: string[];
  tone: "grantor" | "grantee";
  onSelectParty: (name: string) => void;
}) {
  if (!names.length) return <span className="text-xs text-ash">—</span>;
  const visible = names.slice(0, 3);
  const extra = names.length - visible.length;
  const cls =
    tone === "grantor"
      ? "border-accent/25 bg-accent/[0.06] text-[#641524] hover:border-accent hover:bg-accent hover:text-white"
      : "border-line bg-stone text-ink hover:border-ink hover:bg-ink hover:text-paper";
  return (
    <div className="flex flex-wrap gap-1">
      {visible.map((name, idx) => (
        <button
          key={`${name}-${idx}`}
          type="button"
          title={`Search "${name}"`}
          onClick={(e) => {
            e.stopPropagation();
            onSelectParty(name);
          }}
          className={`inline-block cursor-pointer border px-1.5 py-0.5 text-left text-xs font-medium leading-tight transition-colors ${cls}`}
        >
          {name}
        </button>
      ))}
      {extra > 0 && (
        <span className="inline-block border border-line bg-paper px-1.5 py-0.5 font-mono text-[11px] tabular-nums text-mute">
          +{extra}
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
  onSearchParty,
}: ResultsTableProps) {
  const from = total === 0 ? 0 : offset + 1;
  const to = Math.min(offset + hits.length, total);

  return (
    <div className="border border-line bg-parchment">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-sand px-4 py-3">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-mute">
          <span className="label scene-tag text-ink">Results</span>
          <span className="tabular-nums">
            Showing{" "}
            <span className="font-semibold text-ink">
              {from}–{to}
            </span>{" "}
            of <span className="font-semibold text-ink">{total.toLocaleString()}</span>
          </span>
          <span className="font-mono text-xs tabular-nums text-ash">({tookMs} ms)</span>
        </div>

        <div className="flex items-center gap-2">
          <ArrowUpDown className="h-3.5 w-3.5 text-mute" aria-hidden="true" />
          <select
            aria-label="Sort results"
            value={sort}
            onChange={(e) => onSortChange(e.target.value as SortOption)}
            className="cursor-pointer border border-line bg-paper px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-ink focus:border-accent focus:outline-none"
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
        <table className="min-w-full divide-y divide-line text-left text-sm">
          <thead className="bg-stone text-[11px] font-medium uppercase tracking-[0.08em] text-mute">
            <tr>
              <th className="px-4 py-3 font-medium">Filed</th>
              <th className="px-4 py-3 font-medium">County / Inst #</th>
              <th className="px-4 py-3 font-medium">Type</th>
              <th className="px-4 py-3 font-medium">Grantors</th>
              <th className="px-4 py-3 font-medium">Grantees</th>
              <th className="px-4 py-3 font-medium">Book / Vol / Pg</th>
              <th className="px-4 py-3 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line/70">
            {loading && hits.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-14 text-center text-sm text-mute">
                  Searching Manticore index...
                </td>
              </tr>
            ) : hits.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-14 text-center text-sm text-mute">
                  No documents matched your query.
                </td>
              </tr>
            ) : (
              hits.map((hit) => {
                const crUrl = buildCountyRecordsRecordUrl(hit);
                const crHint = getCountyRecordsRecordHint(hit);
                return (
                  <tr
                    key={hit.manticore_id}
                    onClick={() => onSelect(hit)}
                    className="indio-row cursor-pointer"
                  >
                    <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs tabular-nums text-graphite">
                      {hit.filed_date ?? "—"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <div className="font-medium capitalize text-ink">{hit.county_slug}</div>
                      <div className="font-mono text-xs tabular-nums text-mute">
                        {hit.number || "—"}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-medium text-ink">{hit.doc_type || "—"}</div>
                      {hit.subtype && <div className="text-xs text-mute">{hit.subtype}</div>}
                    </td>
                    <td className="max-w-xs px-4 py-3.5">
                      <PartyList
                        names={hit.grantors}
                        tone="grantor"
                        onSelectParty={onSearchParty}
                      />
                    </td>
                    <td className="max-w-xs px-4 py-3.5">
                      <PartyList
                        names={hit.grantees}
                        tone="grantee"
                        onSelectParty={onSearchParty}
                      />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs tabular-nums text-mute">
                      {[hit.book, hit.volume, hit.page].filter(Boolean).join(" / ") || "—"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2.5">
                        {crUrl && (
                          <a
                            href={crUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => {
                              e.stopPropagation();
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
                              void openCountyRecordsRecord(hit);
                            }}
                            title={`Open in countyrecords.com${crHint ? ` (${crHint})` : ""}`}
                            className="inline-flex items-center gap-1 border border-line bg-paper px-2 py-1 text-[11px] font-medium text-ink transition-colors hover:border-accent hover:bg-accent hover:text-white"
                          >
                            <span>CountyRecords</span>
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </a>
                        )}
                        <span className="row-arrow inline-block text-base" aria-hidden="true">
                          →
                        </span>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between border-t border-line bg-sand px-4 py-3">
        <button
          type="button"
          disabled={offset === 0 || loading}
          onClick={() => onPageChange(Math.max(0, offset - limit))}
          className="inline-flex items-center gap-1.5 border border-line bg-paper px-3.5 py-2 text-xs font-medium text-ink transition-colors hover:border-ink hover:bg-ink hover:text-paper disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-line disabled:hover:bg-paper disabled:hover:text-ink"
        >
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Previous
        </button>
        <span className="font-mono text-xs tabular-nums text-mute">
          Page <span className="font-medium text-ink">{Math.floor(offset / limit) + 1}</span> of{" "}
          <span className="font-medium text-ink">{Math.max(1, Math.ceil(total / limit))}</span>
        </span>
        <button
          type="button"
          disabled={offset + limit >= total || loading}
          onClick={() => onPageChange(offset + limit)}
          className="inline-flex items-center gap-1.5 border border-line bg-paper px-3.5 py-2 text-xs font-medium text-ink transition-colors hover:border-ink hover:bg-ink hover:text-paper disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-line disabled:hover:bg-paper disabled:hover:text-ink"
        >
          Next
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
