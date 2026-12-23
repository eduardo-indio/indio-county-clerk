from __future__ import annotations

import logging

import httpx
from fastapi import APIRouter, HTTPException, Request

from app.schemas import CountySummary, DocumentDetail, StatsResponse

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1", tags=["documents"])


@router.get("/documents/{record_uuid}", response_model=DocumentDetail)
async def get_document(record_uuid: str, request: Request) -> DocumentDetail:
    pg = request.app.state.postgres
    if pg.enabled:
        try:
            detail = await pg.get_document(record_uuid)
            if detail is not None:
                return detail
        except Exception:
            logger.exception("Postgres detail unavailable, returning search index fields")

    # Fallback to Manticore index if Postgres is disabled or document is from OCR/CHD.
    try:
        hit = await request.app.state.manticore.get_by_uuid(record_uuid)
    except httpx.HTTPError as exc:
        raise HTTPException(status_code=502, detail=f"Manticore lookup failed: {exc}") from exc
    if hit is None:
        raise HTTPException(status_code=404, detail="Document not found")
    return DocumentDetail(
        record_uuid=hit.record_uuid,
        source=hit.source,
        county_slug=hit.county_slug,
        number=hit.number,
        filed_date=hit.filed_date,
        book=hit.book,
        volume=hit.volume,
        page=hit.page,
        doc_type=hit.doc_type or None,
        subtype=hit.subtype or None,
        grantors=hit.grantors,
        grantees=hit.grantees,
        remarks=[hit.remarks_text] if hit.remarks_text else [],
        legals=[hit.legals_text] if hit.legals_text else [],
    )


@router.get("/counties", response_model=list[CountySummary])
async def list_counties(request: Request) -> list[CountySummary]:
    manticore_counts: dict[str, int] = {}
    try:
        _, counties_raw, _, _ = await request.app.state.manticore.stats()
        for row in counties_raw:
            slug = str(row.get("county_slug") or "")
            if slug:
                manticore_counts[slug] = int(row.get("cnt") or 0)
    except httpx.HTTPError:
        pass

    pg = request.app.state.postgres
    if pg.enabled:
        try:
            counties = await pg.list_counties()
            for c in counties:
                c.indexed_in_manticore = manticore_counts.get(c.slug, 0)
            counties.sort(key=lambda c: (-c.indexed_in_manticore, c.name))
            return counties
        except Exception:
            pass

    return [
        CountySummary(slug=slug, name=slug.replace("-", " ").title(), indexed_in_manticore=cnt)
        for slug, cnt in sorted(manticore_counts.items(), key=lambda x: (-x[1], x[0]))
    ]


@router.get("/stats", response_model=StatsResponse)
async def get_stats(request: Request) -> StatsResponse:
    try:
        total, counties, doc_types, sources = await request.app.state.manticore.stats()
    except httpx.HTTPError as exc:
        raise HTTPException(status_code=502, detail=f"Manticore stats failed: {exc}") from exc
    pg = request.app.state.postgres
    pg_ok = await pg.ping() if pg.enabled else False
    return StatsResponse(
        manticore_table=request.app.state.manticore.table,
        manticore_documents=total,
        counties_indexed=counties,
        doc_types=doc_types,
        sources_indexed=sources,
        postgres_connected=pg_ok,
    )
