from __future__ import annotations

from fastapi import APIRouter, Request

from app.schemas import HealthResponse

router = APIRouter(tags=["health"])


@router.get("/health", response_model=HealthResponse)
async def health(request: Request) -> HealthResponse:
    manticore_ok = await request.app.state.manticore.ping()
    pg = request.app.state.postgres
    pg_status = "disabled" if not pg.enabled else ("ok" if await pg.ping() else "unreachable")
    status = "ok" if manticore_ok else "degraded"
    return HealthResponse(
        status=status,
        manticore="ok" if manticore_ok else "unreachable",
        postgres=pg_status,
    )
