export type SearchField =
  | "all"
  | "parties"
  | "grantors"
  | "grantees"
  | "legals"
  | "remarks"
  | "number"
  | "ocr";

export type SearchMode = "match" | "exact" | "prefix" | "contains" | "fuzzy";

export type SortOption =
  | "filed_date_desc"
  | "filed_date_asc"
  | "relevance"
  | "number_asc"
  | "number_desc"
  | "updated_desc";

export type DocumentSource = string;

export interface SearchRequest {
  query: string;
  field: SearchField;
  mode: SearchMode;
  counties: string[];
  source: DocumentSource | null;
  doc_types: string[];
  filed_date_from: string | null;
  filed_date_to: string | null;
  book: string | null;
  volume: string | null;
  page: string | null;
  number: string | null;
  sort: SortOption;
  limit: number;
  offset: number;
}

export interface SearchHit {
  manticore_id: number;
  score: number;
  source: string;
  record_uuid: string;
  county_slug: string;
  number: string;
  filed_date: string | null;
  filed_year: number | null;
  book: string;
  volume: string;
  page: string;
  doc_type: string;
  subtype: string;
  doc_category: string;
  grantors: string[];
  grantees: string[];
  grantor_count: number;
  grantee_count: number;
  legals_text: string;
  remarks_text: string;
  ocr_confidence: number;
}

export interface SearchResponse {
  total: number;
  total_relation: string;
  took_ms: number;
  limit: number;
  offset: number;
  hits: SearchHit[];
}

export interface BatchSearchRequest {
  names: string[];
  field: "parties" | "grantors" | "grantees";
  mode: SearchMode;
  counties: string[];
  filed_date_from: string | null;
  filed_date_to: string | null;
  per_name_limit: number;
}

export interface BatchSearchItem {
  name: string;
  total: number;
  hits: SearchHit[];
}

export interface BatchSearchResponse {
  took_ms: number;
  results: BatchSearchItem[];
}

export interface DocumentReferenceItem {
  position: number;
  county_slug: string;
  ref_book: string;
  ref_volume: string;
  ref_page: string;
  ref_number: string;
}

export interface DocumentDetail {
  record_uuid: string;
  source: string;
  county_slug: string;
  number: string;
  instrument_date?: string | null;
  filed_date: string | null;
  book: string;
  volume: string;
  page: string;
  doc_type: string | null;
  subtype: string | null;
  n_pages: number | null;
  grantors: string[];
  grantees: string[];
  remarks: string[];
  legals: unknown[];
  blob_uri: string | null;
  downloaded: boolean;
  ocr_text?: string | null;
  ocr_source?: string | null;
  first_seen_at: string | null;
  updated_at: string | null;
  references: DocumentReferenceItem[];
}

export interface CountySummary {
  slug: string;
  name: string;
  index_start_date: string | null;
  index_end_date: string | null;
  indexed_in_manticore: number;
}

export interface StatsResponse {
  manticore_table: string;
  manticore_documents: number;
  counties_indexed: Array<{ county_slug: string; cnt: number }>;
  doc_types: Array<{ doc_type: string; cnt: number }>;
  sources_indexed?: Array<{ source: string; cnt: number }>;
  postgres_connected: boolean;
}

export interface CountyRecordsResolveRequest {
  database: string;
  number?: string | null;
  book?: string | null;
  volume?: string | null;
  page?: string | null;
  filed_date?: string | null;
  grantors?: string[];
  grantees?: string[];
}

export interface CountyRecordsResolveResponse {
  url: string;
  database: string;
  match_type: "document" | "database";
  docno?: string | null;
  inst_no?: string | null;
  message?: string | null;
}
