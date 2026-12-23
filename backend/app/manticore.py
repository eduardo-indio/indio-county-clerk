from __future__ import annotations

import asyncio
import re
import time
from datetime import date
from typing import Any

import httpx

from app.schemas import (
    BatchSearchItem,
    BatchSearchRequest,
    BatchSearchResponse,
    SearchField,
    SearchHit,
    SearchRequest,
    SearchResponse,
)

_SPECIAL_CHARS = re.compile(r'([!"$()\-/<@\\^|~*])')

_FIELD_MAP: dict[SearchField, str] = {
    "all": "(parties_text,legals_text,remarks_text,number_text,ocr_text)",
    "parties": "parties_text",
    "grantors": "grantors_text",
    "grantees": "grantees_text",
    "legals": "legals_text",
    "remarks": "remarks_text",
    "number": "number_text",
    "ocr": "ocr_text",
}

_SORT_MAP: dict[str, list[dict[str, str]]] = {
    "filed_date_desc": [{"filed_date_int": "desc"}, {"_score": "desc"}],
    "filed_date_asc": [{"filed_date_int": "asc"}, {"_score": "desc"}],
    "relevance": [{"_score": "desc"}, {"filed_date_int": "desc"}],
    "number_asc": [{"number": "asc"}],
    "number_desc": [{"number": "desc"}],
    "updated_desc": [{"updated_at": "desc"}],
}


def _date_to_int(d: date) -> int:
    return d.year * 10_000 + d.month * 100 + d.day


def _int_to_date(value: Any) -> date | None:
    try:
        n = int(value)
    except (TypeError, ValueError):
        return None
    if n <= 0:
        return None
    year, rem = divmod(n, 10_000)
    month, day = divmod(rem, 100)
    try:
        return date(year, month, day)
    except ValueError:
        return None


def _escape_token(token: str) -> str:
    return _SPECIAL_CHARS.sub(r"\\\1", token)


def build_manticore_search_payload(req: SearchRequest, table: str) -> dict[str, Any]:
    """Translate `SearchRequest` into a Manticore HTTP `/search` JSON payload."""
    must: list[dict[str, Any]] = []
    options: dict[str, Any] = {"max_matches": max(1000, req.offset + req.limit)}

    raw_query = req.query.strip()
    if raw_query:
        field_expr = _FIELD_MAP[req.field]
        tokens = [t for t in raw_query.split() if t]
        if req.mode == "exact":
            escaped = _escape_token(raw_query)
            must.append({"query_string": f'@{field_expr} "{escaped}"'})
        elif req.mode == "prefix":
            expr = " ".join(f"{_escape_token(t)}*" for t in tokens)
            must.append({"query_string": f"@{field_expr} {expr}"})
        elif req.mode == "contains":
            expr = " ".join(f"*{_escape_token(t)}*" for t in tokens)
            must.append({"query_string": f"@{field_expr} {expr}"})
        elif req.mode == "fuzzy":
            # Manticore Buddy fuzzy option works with `match` on a single field or `_all`.
            target_field = "_all" if req.field == "all" else field_expr
            must.append({"match": {target_field: raw_query}})
            options["fuzzy"] = 1
        else:
            if req.field == "all":
                must.append({"match": {"_all": raw_query}})
            else:
                must.append({"match": {field_expr: raw_query}})

    if req.counties:
        cleaned_counties = [c.strip().lower() for c in req.counties if c.strip()]
        if len(cleaned_counties) == 1:
            must.append({"equals": {"county_slug": cleaned_counties[0]}})
        elif cleaned_counties:
            must.append({"in": {"county_slug": cleaned_counties}})

    if req.source:
        must.append({"equals": {"source": req.source}})

    if req.doc_types:
        cleaned_types = [t.strip() for t in req.doc_types if t.strip()]
        if len(cleaned_types) == 1:
            must.append({"equals": {"doc_type": cleaned_types[0]}})
        elif cleaned_types:
            must.append({"in": {"doc_type": cleaned_types}})

    if req.doc_category:
        must.append({"equals": {"doc_category": req.doc_category.strip()}})

    if req.filed_date_from or req.filed_date_to:
        date_range: dict[str, int] = {}
        if req.filed_date_from:
            date_range["gte"] = _date_to_int(req.filed_date_from)
        if req.filed_date_to:
            date_range["lte"] = _date_to_int(req.filed_date_to)
        must.append({"range": {"filed_date_int": date_range}})

    for attr, val in (
        ("book", req.book),
        ("volume", req.volume),
        ("page", req.page),
        ("number", req.number),
    ):
        if val and val.strip():
            must.append({"equals": {attr: val.strip()}})

    query_block: dict[str, Any] = {"match_all": {}} if not must else {"bool": {"must": must}}
    return {
        "table": table,
        "query": query_block,
        "sort": _SORT_MAP[req.sort],
        "limit": req.limit,
        "offset": req.offset,
        "options": options,
    }


def _parse_hit(raw: dict[str, Any]) -> SearchHit:
    src = raw.get("_source") or {}
    grantors = src.get("grantors")
    grantees = src.get("grantees")
    grantors_list = [str(g) for g in grantors] if isinstance(grantors, list) else []
    grantees_list = [str(g) for g in grantees] if isinstance(grantees, list) else []
    filed_year_raw = src.get("filed_year")
    filed_year = (
        int(filed_year_raw) if isinstance(filed_year_raw, int) and filed_year_raw > 0 else None
    )
    raw_conf = src.get("ocr_confidence")
    ocr_confidence = float(raw_conf) if isinstance(raw_conf, (int, float)) else 1.0
    return SearchHit(
        manticore_id=int(raw.get("_id", 0)),
        score=float(raw.get("_score", 0.0)),
        source=str(src.get("source") or "texasfile"),
        record_uuid=str(src.get("record_uuid") or ""),
        county_slug=str(src.get("county_slug") or ""),
        number=str(src.get("number") or ""),
        filed_date=_int_to_date(src.get("filed_date_int")),
        filed_year=filed_year,
        book=str(src.get("book") or ""),
        volume=str(src.get("volume") or ""),
        page=str(src.get("page") or ""),
        doc_type=str(src.get("doc_type") or ""),
        subtype=str(src.get("subtype") or ""),
        doc_category=str(src.get("doc_category") or ""),
        grantors=grantors_list,
        grantees=grantees_list,
        grantor_count=int(src.get("grantor_count") or len(grantors_list)),
        grantee_count=int(src.get("grantee_count") or len(grantees_list)),
        legals_text=str(src.get("legals_text") or ""),
        remarks_text=str(src.get("remarks_text") or ""),
        ocr_confidence=ocr_confidence,
    )


class ManticoreService:
    def __init__(self, base_url: str, table: str, timeout_seconds: float = 15.0) -> None:
        self.base_url = base_url.rstrip("/")
        self.table = table
        self._client = httpx.AsyncClient(base_url=self.base_url, timeout=timeout_seconds)

    async def close(self) -> None:
        await self._client.aclose()

    async def ping(self) -> bool:
        try:
            resp = await self._client.post(
                "/sql", params={"mode": "raw"}, data={"query": "SHOW STATUS"}, timeout=3.0
            )
            return resp.status_code == 200
        except httpx.HTTPError:
            return False

    async def search(self, req: SearchRequest) -> SearchResponse:
        started = time.perf_counter()
        payload = build_manticore_search_payload(req, self.table)
        resp = await self._client.post("/search", json=payload)
        resp.raise_for_status()
        data = resp.json()
        hits_block = data.get("hits") or {}
        raw_hits = hits_block.get("hits") or []
        took_ms = int(data.get("took", (time.perf_counter() - started) * 1000))
        return SearchResponse(
            total=int(hits_block.get("total", 0)),
            total_relation=str(hits_block.get("total_relation", "eq")),
            took_ms=took_ms,
            limit=req.limit,
            offset=req.offset,
            hits=[_parse_hit(h) for h in raw_hits],
        )

    async def batch_search(self, req: BatchSearchRequest) -> BatchSearchResponse:
        started = time.perf_counter()

        async def _one(name: str) -> BatchSearchItem:
            cleaned = name.strip()
            if not cleaned:
                return BatchSearchItem(name=name, total=0, hits=[])
            res = await self.search(
                SearchRequest(
                    query=cleaned,
                    field=req.field,
                    mode=req.mode,
                    counties=req.counties,
                    filed_date_from=req.filed_date_from,
                    filed_date_to=req.filed_date_to,
                    limit=req.per_name_limit,
                    offset=0,
                )
            )
            return BatchSearchItem(name=cleaned, total=res.total, hits=res.hits)

        sem = asyncio.Semaphore(10)

        async def _guarded(name: str) -> BatchSearchItem:
            async with sem:
                return await _one(name)

        results = await asyncio.gather(*(_guarded(n) for n in req.names))
        return BatchSearchResponse(
            took_ms=int((time.perf_counter() - started) * 1000),
            results=list(results),
        )

    async def raw_sql(self, query: str) -> list[dict[str, Any]]:
        resp = await self._client.post("/sql", params={"mode": "raw"}, data={"query": query})
        resp.raise_for_status()
        parsed = resp.json()
        if isinstance(parsed, list) and parsed:
            data = parsed[0].get("data")
            if isinstance(data, list):
                return data
        return []

    async def stats(
        self,
    ) -> tuple[int, list[dict[str, Any]], list[dict[str, Any]], list[dict[str, Any]]]:
        total_rows = await self.raw_sql(f"SELECT COUNT(*) AS cnt FROM {self.table}")
        total = int(total_rows[0].get("cnt", 0)) if total_rows else 0
        counties = await self.raw_sql(
            f"SELECT county_slug, COUNT(*) AS cnt FROM {self.table} "
            "GROUP BY county_slug ORDER BY cnt DESC LIMIT 100"
        )
        doc_types = await self.raw_sql(
            f"SELECT doc_type, COUNT(*) AS cnt FROM {self.table} "
            "GROUP BY doc_type ORDER BY cnt DESC LIMIT 50"
        )
        sources = await self.raw_sql(
            f"SELECT source, COUNT(*) AS cnt FROM {self.table} "
            "GROUP BY source ORDER BY cnt DESC LIMIT 50"
        )
        return total, counties, doc_types, sources

    async def get_by_uuid(self, record_uuid: str) -> SearchHit | None:
        resp = await self._client.post(
            "/search",
            json={
                "table": self.table,
                "query": {"equals": {"record_uuid": record_uuid}},
                "limit": 1,
            },
        )
        resp.raise_for_status()
        hits = (resp.json().get("hits") or {}).get("hits") or []
        return _parse_hit(hits[0]) if hits else None
