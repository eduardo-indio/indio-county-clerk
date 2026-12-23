import type {
  BatchSearchRequest,
  BatchSearchResponse,
  CountyRecordsResolveRequest,
  CountyRecordsResolveResponse,
  CountySummary,
  DocumentDetail,
  SearchRequest,
  SearchResponse,
  StatsResponse,
} from "./types";

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? "";

function buildHeaders(apiKey?: string): HeadersInit {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (apiKey) {
    headers["X-API-Key"] = apiKey;
  }
  return headers;
}

async function handleResponse<T>(resp: Response): Promise<T> {
  if (!resp.ok) {
    const text = await resp.text();
    throw new Error(text || `HTTP ${resp.status}`);
  }
  return (await resp.json()) as T;
}

export async function searchDocuments(
  payload: SearchRequest,
  apiKey?: string
): Promise<SearchResponse> {
  const resp = await fetch(`${API_BASE}/api/v1/search`, {
    method: "POST",
    headers: buildHeaders(apiKey),
    body: JSON.stringify(payload),
  });
  return handleResponse<SearchResponse>(resp);
}

export async function batchSearchDocuments(
  payload: BatchSearchRequest,
  apiKey?: string
): Promise<BatchSearchResponse> {
  const resp = await fetch(`${API_BASE}/api/v1/search/batch`, {
    method: "POST",
    headers: buildHeaders(apiKey),
    body: JSON.stringify(payload),
  });
  return handleResponse<BatchSearchResponse>(resp);
}

export async function fetchDocumentDetail(
  recordUuid: string,
  apiKey?: string
): Promise<DocumentDetail> {
  const resp = await fetch(`${API_BASE}/api/v1/documents/${encodeURIComponent(recordUuid)}`, {
    headers: buildHeaders(apiKey),
  });
  return handleResponse<DocumentDetail>(resp);
}

export async function fetchCounties(apiKey?: string): Promise<CountySummary[]> {
  const resp = await fetch(`${API_BASE}/api/v1/counties`, {
    headers: buildHeaders(apiKey),
  });
  return handleResponse<CountySummary[]>(resp);
}

export async function fetchStats(apiKey?: string): Promise<StatsResponse> {
  const resp = await fetch(`${API_BASE}/api/v1/stats`, {
    headers: buildHeaders(apiKey),
  });
  return handleResponse<StatsResponse>(resp);
}

export async function resolveCountyRecordsUrl(
  payload: CountyRecordsResolveRequest,
  apiKey?: string
): Promise<CountyRecordsResolveResponse> {
  const resp = await fetch(`${API_BASE}/api/v1/countyrecords/resolve`, {
    method: "POST",
    headers: buildHeaders(apiKey),
    body: JSON.stringify(payload),
  });
  return handleResponse<CountyRecordsResolveResponse>(resp);
}
