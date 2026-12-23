import { ExternalLink, X } from "lucide-react";
import { useEffect, type MouseEvent } from "react";
import {
  buildCountyRecordsPartyUrl,
  buildCountyRecordsRecordUrl,
  copyPartyNameToClipboard,
  getCountyRecordsDatabase,
  getCountyRecordsRecordHint,
  openCountyRecordsRecord,
} from "../countyrecords";
import type { DocumentDetail } from "../types";

interface DocumentDrawerProps {
  detail: DocumentDetail | null;
  loading: boolean;
  onSearchParty: (name: string) => void;
  onClose: () => void;
}

export function DocumentDrawer({ detail, loading, onSearchParty, onClose }: DocumentDrawerProps) {
  const isOpen = Boolean(detail || loading);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const crRecordUrl = detail ? buildCountyRecordsRecordUrl(detail) : null;
  const crRecordHint = detail ? getCountyRecordsRecordHint(detail) : null;
  const crDb = detail ? getCountyRecordsDatabase(detail.county_slug) : null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-night/60 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Document detail"
        className="relative z-10 flex h-full w-full max-w-2xl flex-col border-l border-line bg-paper text-ink"
      >
        <div className="dark-surface flex items-start justify-between gap-4 border-b border-night-line bg-night px-6 py-5 text-paper">
          <div>
            <p className="label scene-tag text-smoke">Instrument Record</p>
            <h2 className="mt-2 font-display text-xl font-semibold tracking-[-0.03em] text-paper sm:text-2xl">
              {detail ? (
                <>
                  {detail.county_slug.toUpperCase()}
                  <span className="mx-2 text-accent-light">/</span>
                  <span className="font-mono font-medium">#{detail.number || "N/A"}</span>
                </>
              ) : (
                "Loading record..."
              )}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close document detail"
            className="border border-night-border p-2 text-paper transition-colors hover:border-paper hover:bg-night-surface"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {detail && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-sand px-6 py-3">
            <div className="min-w-0">
              <p className="label text-mute">CountyRecords.com</p>
              <p className="mt-0.5 truncate font-mono text-xs text-graphite">
                {crRecordHint ?? "County not available on CountyRecords.com"}
              </p>
            </div>
            {crRecordUrl && (
              <a
                href={crRecordUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e: MouseEvent<HTMLAnchorElement>) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                  e.preventDefault();
                  void openCountyRecordsRecord(detail);
                }}
                className="btn btn-accent min-h-9 shrink-0 px-3.5 text-xs"
              >
                <span>Open in countyrecords.com</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            )}
          </div>
        )}

        <div className="flex-1 space-y-6 overflow-y-auto p-6 text-sm">
          {loading || !detail ? (
            <div className="py-16 text-center text-sm text-mute">Loading full record...</div>
          ) : (
            <>
              <dl className="grid grid-cols-2 gap-px border border-line bg-line sm:grid-cols-3">
                <div className="bg-stone p-3.5">
                  <dt className="field-label">Filed Date</dt>
                  <dd className="mt-1 font-mono text-sm font-medium tabular-nums text-ink">
                    {detail.filed_date ?? "—"}
                  </dd>
                </div>
                <div className="bg-stone p-3.5">
                  <dt className="field-label">Document Type</dt>
                  <dd className="mt-1 text-sm font-semibold text-ink">
                    {detail.doc_type ?? "—"}
                  </dd>
                </div>
                <div className="bg-stone p-3.5">
                  <dt className="field-label">Subtype</dt>
                  <dd className="mt-1 text-sm font-medium text-ink">
                    {detail.subtype ?? "—"}
                  </dd>
                </div>
                <div className="bg-stone p-3.5">
                  <dt className="field-label">Book / Vol / Page</dt>
                  <dd className="mt-1 font-mono text-sm tabular-nums text-ink">
                    {[detail.book, detail.volume, detail.page].filter(Boolean).join(" / ") || "—"}
                  </dd>
                </div>
                <div className="bg-stone p-3.5">
                  <dt className="field-label">Pages</dt>
                  <dd className="mt-1 font-mono text-sm font-medium tabular-nums text-ink">
                    {detail.n_pages ?? "—"}
                  </dd>
                </div>
                <div className="bg-stone p-3.5">
                  <dt className="field-label">Source</dt>
                  <dd className="mt-1 text-sm font-medium capitalize text-ink">
                    {detail.source}
                  </dd>
                </div>
              </dl>

              <div>
                <h3 className="label scene-tag mb-3 text-ink">
                  Grantors{" "}
                  <span className="font-mono tabular-nums text-mute">
                    ({detail.grantors.length})
                  </span>
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {detail.grantors.length ? (
                    detail.grantors.map((g, i) => {
                      const crPartyUrl = buildCountyRecordsPartyUrl(detail.county_slug, g);
                      return (
                        <span
                          key={`${g}-${i}`}
                          className="inline-flex items-stretch border border-accent/25 bg-accent/[0.06] text-xs font-medium text-[#641524]"
                        >
                          <button
                            type="button"
                            onClick={() => onSearchParty(g)}
                            title={`Search "${g}" in County Clerk Index`}
                            className="cursor-pointer px-2.5 py-1 text-left transition-colors hover:bg-accent hover:text-white"
                          >
                            {g}
                          </button>
                          {crPartyUrl && (
                            <a
                              href={crPartyUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={() => copyPartyNameToClipboard(g)}
                              title={`Open countyrecords.com${crDb ? ` (${crDb})` : ""} & copy "${g}"`}
                              aria-label={`Open countyrecords.com and copy ${g}`}
                              className="inline-flex items-center border-l border-accent/25 px-1.5 text-accent/80 transition-colors hover:bg-accent hover:text-white"
                            >
                              <ExternalLink className="h-3 w-3" aria-hidden="true" />
                            </a>
                          )}
                        </span>
                      );
                    })
                  ) : (
                    <span className="text-xs text-ash">None</span>
                  )}
                </div>
              </div>

              <div>
                <h3 className="label scene-tag mb-3 text-ink">
                  Grantees{" "}
                  <span className="font-mono tabular-nums text-mute">
                    ({detail.grantees.length})
                  </span>
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {detail.grantees.length ? (
                    detail.grantees.map((g, i) => {
                      const crPartyUrl = buildCountyRecordsPartyUrl(detail.county_slug, g);
                      return (
                        <span
                          key={`${g}-${i}`}
                          className="inline-flex items-stretch border border-line bg-stone text-xs font-medium text-ink"
                        >
                          <button
                            type="button"
                            onClick={() => onSearchParty(g)}
                            title={`Search "${g}" in County Clerk Index`}
                            className="cursor-pointer px-2.5 py-1 text-left transition-colors hover:bg-ink hover:text-paper"
                          >
                            {g}
                          </button>
                          {crPartyUrl && (
                            <a
                              href={crPartyUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={() => copyPartyNameToClipboard(g)}
                              title={`Open countyrecords.com${crDb ? ` (${crDb})` : ""} & copy "${g}"`}
                              aria-label={`Open countyrecords.com and copy ${g}`}
                              className="inline-flex items-center border-l border-line px-1.5 text-mute transition-colors hover:bg-ink hover:text-paper"
                            >
                              <ExternalLink className="h-3 w-3" aria-hidden="true" />
                            </a>
                          )}
                        </span>
                      );
                    })
                  ) : (
                    <span className="text-xs text-ash">None</span>
                  )}
                </div>
              </div>

              {detail.legals.length > 0 && (
                <div>
                  <h3 className="label scene-tag mb-3 text-ink">Legal Descriptions</h3>
                  <pre className="dark-surface overflow-x-auto border border-night-line bg-night p-4 font-mono text-xs leading-relaxed text-paper">
                    {JSON.stringify(detail.legals, null, 2)}
                  </pre>
                </div>
              )}

              {detail.remarks.length > 0 && (
                <div>
                  <h3 className="label scene-tag mb-3 text-ink">Remarks</h3>
                  <ol className="divide-y divide-line/70 border-y border-line">
                    {detail.remarks.map((r, i) => (
                      <li key={i} className="flex gap-4 py-2.5 text-sm text-graphite">
                        <span className="font-mono text-xs tabular-nums text-accent">
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        <span>{r}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              )}

              {detail.ocr_text && (
                <details className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <summary className="flex cursor-pointer items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-600">
                    <span>Document Text (OCR)</span>
                    {detail.ocr_source && (
                      <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-medium normal-case text-indigo-700">
                        {detail.ocr_source}
                      </span>
                    )}
                  </summary>
                  <pre className="mt-3 max-h-80 overflow-y-auto whitespace-pre-wrap rounded-md bg-white p-3 font-mono text-xs text-slate-800">
                    {detail.ocr_text}
                  </pre>
                </details>
              )}

              {detail.references.length > 0 && (
                <div>
                  <h3 className="label scene-tag mb-3 text-ink">
                    References / Chain of Title{" "}
                    <span className="font-mono tabular-nums text-mute">
                      ({detail.references.length})
                    </span>
                  </h3>
                  <div className="divide-y divide-line/70 border border-line bg-parchment">
                    {detail.references.map((ref) => (
                      <div
                        key={ref.position}
                        className="flex items-center justify-between px-4 py-2.5 text-xs"
                      >
                        <span className="font-mono font-medium tabular-nums text-ink">
                          #{ref.ref_number || "—"}
                        </span>
                        <span className="font-mono tabular-nums text-mute">
                          {[ref.ref_book, ref.ref_volume, ref.ref_page]
                            .filter(Boolean)
                            .join(" / ") || "—"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="border-t border-line pt-4 font-mono text-[11px] text-ash">
                UUID: {detail.record_uuid}
              </div>
            </>
          )}
        </div>
      </aside>
    </div>
  );
}
