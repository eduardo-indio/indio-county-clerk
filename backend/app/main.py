from __future__ import annotations

import logging
import re
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from app.config import Settings
from app.countyrecords import CountyRecordsResolver
from app.manticore import ManticoreService
from app.postgres import PostgresService
from app.routers import countyrecords, documents, health, search

_HEALTH_ACCESS_RE = re.compile(r'"[A-Z]+ /health(?:\?[^ ]*)? HTTP/')


class HealthCheckAccessFilter(logging.Filter):
    """Suppress noisy `uvicorn.access` log entries for `/health` probes."""

    def filter(self, record: logging.LogRecord) -> bool:
        args = record.args
        if isinstance(args, tuple) and len(args) >= 3:
            path = str(args[2]).split("?", 1)[0]
            return path != "/health"
        return _HEALTH_ACCESS_RE.search(record.getMessage()) is None


def install_health_access_log_filter() -> None:
    access_logger = logging.getLogger("uvicorn.access")
    if not any(isinstance(f, HealthCheckAccessFilter) for f in access_logger.filters):
        access_logger.addFilter(HealthCheckAccessFilter())


def create_app(settings: Settings | None = None) -> FastAPI:
    cfg = settings or Settings()

    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        install_health_access_log_filter()
        manticore = ManticoreService(
            cfg.manticore_url, cfg.manticore_table, cfg.manticore_timeout_seconds
        )
        postgres = PostgresService(cfg.postgres_conninfo if cfg.postgres_configured else None)
        await postgres.open()
        cr_resolver = CountyRecordsResolver(
            cfg.countyrecords_username,
            cfg.countyrecords_password,
            timeout=cfg.countyrecords_timeout_seconds,
            cache_ttl=cfg.countyrecords_cache_ttl_seconds,
        )
        app.state.settings = cfg
        app.state.manticore = manticore
        app.state.postgres = postgres
        app.state.countyrecords = cr_resolver
        try:
            yield
        finally:
            await cr_resolver.close()
            await manticore.close()
            await postgres.close()

    async def verify_api_key(x_api_key: str | None = Header(default=None)) -> None:
        if cfg.api_key and x_api_key != cfg.api_key:
            raise HTTPException(status_code=401, detail="Invalid or missing X-API-Key")

    app = FastAPI(title=cfg.app_name, version="0.1.0", lifespan=lifespan)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=cfg.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    app.include_router(health.router)
    app.include_router(search.router, dependencies=[Depends(verify_api_key)])
    app.include_router(documents.router, dependencies=[Depends(verify_api_key)])
    app.include_router(countyrecords.router, dependencies=[Depends(verify_api_key)])
    return app


app = create_app()
