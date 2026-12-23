from __future__ import annotations

from datetime import date, datetime
from typing import Annotated, Literal

from pydantic import BaseModel, Field, JsonValue

SearchField = Literal[
    "all", "parties", "grantors", "grantees", "legals", "remarks", "number", "ocr"
]
SearchMode = Literal["match", "exact", "prefix", "contains", "fuzzy"]
SortOption = Literal[
    "filed_date_desc",
    "filed_date_asc",
    "relevance",
    "number_asc",
    "number_desc",
    "updated_desc",
]
DocumentSource = Annotated[str, Field(pattern=r"^[a-z0-9_]+$")]


class SearchRequest(BaseModel):
    query: str = ""
    field: SearchField = "parties"
    mode: SearchMode = "match"
    counties: list[str] = Field(default_factory=list)
    source: DocumentSource | None = None
    doc_types: list[str] = Field(default_factory=list)
    doc_category: str | None = None
    filed_date_from: date | None = None
    filed_date_to: date | None = None
    book: str | None = None
    volume: str | None = None
    page: str | None = None
    number: str | None = None
    sort: SortOption = "filed_date_desc"
    limit: int = Field(default=25, ge=1, le=200)
    offset: int = Field(default=0, ge=0, le=50_000)


class SearchHit(BaseModel):
    manticore_id: int
    score: float
    source: str
    record_uuid: str
    county_slug: str
    number: str
    filed_date: date | None
    filed_year: int | None
    book: str
    volume: str
    page: str
    doc_type: str
    subtype: str
    doc_category: str
    grantors: list[str]
    grantees: list[str]
    grantor_count: int
    grantee_count: int
    legals_text: str
    remarks_text: str
    ocr_confidence: float


class SearchResponse(BaseModel):
    total: int
    total_relation: str
    took_ms: int
    limit: int
    offset: int
    hits: list[SearchHit]


class BatchSearchRequest(BaseModel):
    names: list[str] = Field(min_length=1, max_length=100)
    field: Literal["parties", "grantors", "grantees"] = "parties"
    mode: SearchMode = "match"
    counties: list[str] = Field(default_factory=list)
    filed_date_from: date | None = None
    filed_date_to: date | None = None
    per_name_limit: int = Field(default=10, ge=1, le=50)


class BatchSearchItem(BaseModel):
    name: str
    total: int
    hits: list[SearchHit]


class BatchSearchResponse(BaseModel):
    took_ms: int
    results: list[BatchSearchItem]


class DocumentReferenceItem(BaseModel):
    position: int
    county_slug: str
    ref_book: str
    ref_volume: str
    ref_page: str
    ref_number: str


class DocumentDetail(BaseModel):
    record_uuid: str
    source: str = "texasfile"
    county_slug: str
    number: str
    instrument_date: date | None = None
    filed_date: date | None = None
    book: str = ""
    volume: str = ""
    page: str = ""
    doc_type: str | None = None
    subtype: str | None = None
    n_pages: int | None = None
    grantors: list[str] = Field(default_factory=list)
    grantees: list[str] = Field(default_factory=list)
    remarks: list[str] = Field(default_factory=list)
    legals: list[JsonValue] = Field(default_factory=list)
    blob_uri: str | None = None
    downloaded: bool = False
    ocr_text: str | None = None
    ocr_source: str | None = None
    first_seen_at: datetime | None = None
    updated_at: datetime | None = None
    references: list[DocumentReferenceItem] = Field(default_factory=list)


class CountySummary(BaseModel):
    slug: str
    name: str
    index_start_date: date | None = None
    index_end_date: date | None = None
    indexed_in_manticore: int = 0


class StatsResponse(BaseModel):
    manticore_table: str
    manticore_documents: int
    counties_indexed: list[dict[str, JsonValue]]
    doc_types: list[dict[str, JsonValue]]
    sources_indexed: list[dict[str, JsonValue]] = Field(default_factory=list)
    postgres_connected: bool


class HealthResponse(BaseModel):
    status: Literal["ok", "degraded"]
    manticore: str
    postgres: str


class CountyRecordsResolveRequest(BaseModel):
    database: str = Field(min_length=4, max_length=8)
    number: str | None = None
    book: str | None = None
    volume: str | None = None
    page: str | None = None
    filed_date: date | None = None
    grantors: list[str] = Field(default_factory=list)
    grantees: list[str] = Field(default_factory=list)


class CountyRecordsResolveResponse(BaseModel):
    url: str
    database: str
    match_type: Literal["document", "database"]
    docno: str | None = None
    inst_no: str | None = None
    message: str | None = None
