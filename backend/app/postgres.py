from __future__ import annotations

import logging
from typing import Any

from psycopg.rows import dict_row
from psycopg_pool import AsyncConnectionPool
from pydantic import JsonValue

from app.schemas import CountySummary, DocumentDetail, DocumentReferenceItem

logger = logging.getLogger(__name__)


class PostgresService:
    """Read-only PostgreSQL access for full document details, references, and county metadata."""

    def __init__(self, conninfo: str | None) -> None:
        self._conninfo = conninfo
        self._pool: AsyncConnectionPool[Any] | None = None

    @property
    def enabled(self) -> bool:
        return bool(self._conninfo)

    async def open(self) -> None:
        if not self._conninfo:
            return
        pool: AsyncConnectionPool[Any] = AsyncConnectionPool(
            conninfo=self._conninfo,
            min_size=1,
            max_size=6,
            open=False,
            kwargs={"row_factory": dict_row},
        )
        await pool.open(wait=False)
        self._pool = pool

    async def close(self) -> None:
        if self._pool is not None:
            await self._pool.close()
            self._pool = None

    async def ping(self) -> bool:
        if self._pool is None:
            return False
        try:
            async with self._pool.connection(timeout=3.0) as conn, conn.cursor() as cur:
                await cur.execute("SELECT 1")
                return True
        except Exception as exc:
            logger.warning("Postgres ping failed: %r", exc)
            return False

    async def get_document(self, record_uuid: str) -> DocumentDetail | None:
        if self._pool is None:
            return None
        async with self._pool.connection(timeout=5.0) as conn, conn.cursor() as cur:
            await cur.execute(
                """
                SELECT d.uuid::text AS record_uuid,
                       'texasfile'::text AS source,
                       d.county_slug, d.number, NULL::date AS instrument_date, d.filed_date,
                       d.book, d.volume, d.page, d.doc_type, d.subtype, d.n_pages,
                       d.grantors, d.grantees, d.remarks, d.legals, d.blob_uri,
                       d.downloaded, d.first_seen_at, d.updated_at,
                       o.ocr_text, o.ocr_source
                FROM public.tf_documents d
                LEFT JOIN public.document_ocr o
                  ON o.source = 'texasfile' AND o.document_uuid = d.uuid
                WHERE d.uuid = %s::uuid
                """,
                (record_uuid,),
            )
            row = await cur.fetchone()
            ref_rows: list[dict[str, Any]] = []

            if row is not None:
                await cur.execute(
                    """
                    SELECT position, county_slug, ref_book, ref_volume, ref_page, ref_number
                    FROM public.document_references
                    WHERE source_document_uuid = %s::uuid
                    ORDER BY position ASC
                    """,
                    (record_uuid,),
                )
                ref_rows = await cur.fetchall()
            else:
                await cur.execute(
                    """
                    SELECT s.uuid::text AS record_uuid,
                           s.source,
                           s.county_slug,
                           s.instrument_number AS number,
                           s.instrument_date,
                           s.filed_date,
                           s.book, s.volume, s.page,
                           s.instrument_type AS doc_type,
                           s.subtype, s.n_pages,
                           s.grantors, s.grantees, s.remarks, s.legals,
                           s.legal_summary,
                           s.blob_uri, s.downloaded, s.first_seen_at, s.updated_at,
                           o.ocr_text, o.ocr_source
                    FROM public.source_documents s
                    LEFT JOIN public.document_ocr o
                      ON o.source = s.source AND o.document_uuid = s.uuid
                    WHERE s.uuid = %s::uuid
                    """,
                    (record_uuid,),
                )
                row = await cur.fetchone()
                if row is None:
                    return None

        refs = [
            DocumentReferenceItem(
                position=int(r["position"]),
                county_slug=str(r["county_slug"] or ""),
                ref_book=str(r["ref_book"] or ""),
                ref_volume=str(r["ref_volume"] or ""),
                ref_page=str(r["ref_page"] or ""),
                ref_number=str(r["ref_number"] or ""),
            )
            for r in ref_rows
        ]
        legals: list[JsonValue] = list(row["legals"] or [])
        if not legals and row.get("legal_summary"):
            legals = [str(row["legal_summary"])]
        return DocumentDetail(
            record_uuid=str(row["record_uuid"]),
            source=str(row["source"] or "texasfile"),
            county_slug=str(row["county_slug"] or ""),
            number=str(row["number"] or ""),
            instrument_date=row.get("instrument_date"),
            filed_date=row["filed_date"],
            book=str(row["book"] or ""),
            volume=str(row["volume"] or ""),
            page=str(row["page"] or ""),
            doc_type=row["doc_type"],
            subtype=row["subtype"],
            n_pages=row["n_pages"],
            grantors=list(row["grantors"] or []),
            grantees=list(row["grantees"] or []),
            remarks=list(row["remarks"] or []),
            legals=legals,
            blob_uri=row["blob_uri"],
            downloaded=bool(row["downloaded"]),
            ocr_text=row.get("ocr_text"),
            ocr_source=row.get("ocr_source"),
            first_seen_at=row["first_seen_at"],
            updated_at=row["updated_at"],
            references=refs,
        )

    async def list_counties(self) -> list[CountySummary]:
        if self._pool is None:
            return []
        async with self._pool.connection(timeout=5.0) as conn, conn.cursor() as cur:
            await cur.execute(
                """
                SELECT slug, name, index_start_date, index_end_date
                FROM public.tf_counties
                ORDER BY name ASC
                """
            )
            rows = await cur.fetchall()
        return [
            CountySummary(
                slug=str(r["slug"]),
                name=str(r["name"]),
                index_start_date=r["index_start_date"],
                index_end_date=r["index_end_date"],
            )
            for r in rows
        ]
