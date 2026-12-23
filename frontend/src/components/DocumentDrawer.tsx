import { FileText, X } from "lucide-react";
import type { DocumentDetail } from "../types";

interface DocumentDrawerProps {
  detail: DocumentDetail | null;
  loading: boolean;
  onClose: () => void;
}

export function DocumentDrawer({ detail, loading, onClose }: DocumentDrawerProps) {
  if (!detail && !loading) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-xs">
      <div className="flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-indigo-600" />
            <h2 className="text-base font-semibold text-slate-900">
              {detail ? `${detail.county_slug.toUpperCase()} — #${detail.number || "N/A"}` : "Loading..."}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-6 text-sm">
          {loading || !detail ? (
            <div className="py-12 text-center text-slate-400">Loading full record...</div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3 rounded-lg bg-slate-50 p-4 text-xs sm:grid-cols-3">
                <div>
                  <div className="text-slate-400">Filed Date</div>
                  <div className="font-mono font-semibold text-slate-800">
                    {detail.filed_date ?? "—"}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">Document Type</div>
                  <div className="font-semibold text-slate-800">{detail.doc_type ?? "—"}</div>
                </div>
                <div>
                  <div className="text-slate-400">Subtype</div>
                  <div className="font-semibold text-slate-800">{detail.subtype ?? "—"}</div>
                </div>
                <div>
                  <div className="text-slate-400">Book / Vol / Page</div>
                  <div className="font-mono text-slate-800">
                    {[detail.book, detail.volume, detail.page].filter(Boolean).join(" / ") || "—"}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">Pages</div>
                  <div className="font-semibold text-slate-800">{detail.n_pages ?? "—"}</div>
                </div>
                <div>
                  <div className="text-slate-400">Source</div>
                  <div className="font-semibold capitalize text-slate-800">{detail.source}</div>
                </div>
              </div>

              <div>
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Grantors ({detail.grantors.length})
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {detail.grantors.length ? (
                    detail.grantors.map((g, i) => (
                      <span
                        key={`${g}-${i}`}
                        className="rounded-md border border-indigo-200 bg-indigo-50 px-2 py-1 text-xs font-medium text-indigo-900"
                      >
                        {g}
                      </span>
                    ))
                  ) : (
                    <span className="text-slate-400">None</span>
                  )}
                </div>
              </div>

              <div>
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Grantees ({detail.grantees.length})
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {detail.grantees.length ? (
                    detail.grantees.map((g, i) => (
                      <span
                        key={`${g}-${i}`}
                        className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-900"
                      >
                        {g}
                      </span>
                    ))
                  ) : (
                    <span className="text-slate-400">None</span>
                  )}
                </div>
              </div>

              {detail.legals.length > 0 && (
                <div>
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Legal Descriptions
                  </h3>
                  <pre className="overflow-x-auto rounded-lg bg-slate-900 p-3 text-xs text-slate-100">
                    {JSON.stringify(detail.legals, null, 2)}
                  </pre>
                </div>
              )}

              {detail.remarks.length > 0 && (
                <div>
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Remarks
                  </h3>
                  <ul className="list-disc space-y-1 pl-5 text-slate-700">
                    {detail.remarks.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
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
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    References / Chain of Title ({detail.references.length})
                  </h3>
                  <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                    {detail.references.map((ref) => (
                      <div key={ref.position} className="flex justify-between px-3 py-2 text-xs">
                        <span className="font-mono text-slate-700">
                          #{ref.ref_number || "—"}
                        </span>
                        <span className="font-mono text-slate-500">
                          {[ref.ref_book, ref.ref_volume, ref.ref_page].filter(Boolean).join(" / ") ||
                            "—"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="border-t border-slate-200 pt-3 font-mono text-[11px] text-slate-400">
                UUID: {detail.record_uuid}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
