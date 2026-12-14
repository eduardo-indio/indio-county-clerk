from __future__ import annotations

import httpx
from fastapi import APIRouter, HTTPException, Request

from app.schemas import (
    BatchSearchRequest,
    BatchSearchResponse,
    SearchRequest,
    SearchResponse,
)

router = APIRouter(prefix="/api/v1/search", tags=["search"])


@router.post("", response_model=SearchResponse)
async def search_documents(body: SearchRequest, request: Request) -> SearchResponse:
    try:
        return await request.app.state.manticore.search(body)
    except httpx.HTTPError as exc:
        raise HTTPException(status_code=502, detail=f"Manticore search failed: {exc}") from exc


@router.post("/batch", response_model=BatchSearchResponse)
async def batch_search_documents(body: BatchSearchRequest, request: Request) -> BatchSearchResponse:
    try:
        return await request.app.state.manticore.batch_search(body)
    except httpx.HTTPError as exc:
        raise HTTPException(
            status_code=502, detail=f"Manticore batch search failed: {exc}"
        ) from exc
