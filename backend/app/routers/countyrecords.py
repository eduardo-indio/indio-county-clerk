from __future__ import annotations

from fastapi import APIRouter, HTTPException, Request

from app.schemas import CountyRecordsResolveRequest, CountyRecordsResolveResponse

router = APIRouter(prefix="/api/v1/countyrecords", tags=["countyrecords"])


@router.post("/resolve", response_model=CountyRecordsResolveResponse)
async def resolve_countyrecords(
    payload: CountyRecordsResolveRequest, request: Request
) -> CountyRecordsResolveResponse:
    resolver = request.app.state.countyrecords
    try:
        result = await resolver.resolve_record(
            database=payload.database,
            number=payload.number or "",
            book=payload.book or "",
            volume=payload.volume or "",
            page=payload.page or "",
            filed_date=payload.filed_date.isoformat() if payload.filed_date else None,
            grantors=payload.grantors,
            grantees=payload.grantees,
        )
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    return CountyRecordsResolveResponse(
        url=result.url,
        database=result.database,
        match_type=result.match_type,
        docno=result.docno,
        inst_no=result.inst_no,
        message=result.message,
    )
