from __future__ import annotations

import asyncio
from unittest.mock import AsyncMock

import httpx
from fastapi.testclient import TestClient

from app.config import Settings
from app.countyrecords import (
    CountyRecordsResolution,
    CountyRecordsResolver,
    database_landing_url,
    find_match,
    parse_results,
)
from app.main import create_app

SAMPLE_HFLOOK_HTML = (
    '<input type=hidden name=RH value="PRSERV|PRDOC|Instrument_No|Volume|Page|'
    'Instrument_Type|Date_Filed|Instrument_Date|Grantor|Grantee">\n'
    '<input type=hidden name="s1_1" value="F1386781|TP|D225201132|.|.|JUDGEMENT|'
    '09/15/2025|09/15/2025|SMITH JOHN|DOE JANE">\n'
    '<A HREF="/scripts/hfpage.aspx?Appl=TAR&Doctype=TP&DocNo=F1386781'
    '&TrackingNumber=&FormUser=demo">F1386781</A>\n'
)


def test_parse_results_and_find_match():
    rows = parse_results(SAMPLE_HFLOOK_HTML)
    assert len(rows) == 1
    assert rows[0].docno == "F1386781"
    assert rows[0].inst_no == "D225201132"
    assert rows[0].filed_date == "2025-09-15"
    assert rows[0].href == (
        "/scripts/hfpage.aspx?Appl=TAR&Doctype=TP&DocNo=F1386781&TrackingNumber=&FormUser=demo"
    )

    match = find_match(rows, number="D225201132", filed_date="2025-09-15")
    assert match is not None
    assert match.docno == "F1386781"

    assert find_match(rows, number="NOPE") is None


def test_resolver_falls_back_when_unconfigured():
    resolver = CountyRecordsResolver("", "")
    res = asyncio.run(resolver.resolve_record(database="TARTP", number="D225201132"))
    assert res.match_type == "database"
    assert res.url == database_landing_url("TARTP")


def test_resolver_selects_db_posts_search_and_caches():
    calls: list[tuple[str, str]] = []

    def handler(request: httpx.Request) -> httpx.Response:
        calls.append((request.method, str(request.url)))
        if request.url.path == "/scripts/hfweb.aspx":
            assert request.url.params.get("Database") == "TARTP"
            return httpx.Response(200, text="Account Status: OK")
        if request.url.path == "/scripts/hflook.aspx":
            assert request.method == "POST"
            body = request.content.decode()
            assert "database=TARTP" in body
            assert "FIELD7=D225201132" in body
            return httpx.Response(200, text=SAMPLE_HFLOOK_HTML)
        raise AssertionError(f"Unexpected request: {request.method} {request.url}")

    async def _run() -> None:
        resolver = CountyRecordsResolver("demo", "secret", min_pause=0.0)
        resolver._client = httpx.AsyncClient(
            base_url="https://www.countyrecords.com",
            transport=httpx.MockTransport(handler),
        )
        try:
            res1 = await resolver.resolve_record(
                database="TARTP", number="D225201132", filed_date="2025-09-15"
            )
            assert res1.match_type == "document"
            assert res1.docno == "F1386781"
            assert res1.url == (
                "https://www.countyrecords.com/scripts/hfpage.aspx"
                "?Appl=TAR&Doctype=TP&DocNo=F1386781&TrackingNumber=&FormUser=demo"
            )
            assert len(calls) == 2

            # Second identical lookup is served from cache (0 extra requests).
            res2 = await resolver.resolve_record(
                database="TARTP", number="D225201132", filed_date="2025-09-15"
            )
            assert res2 == res1
            assert len(calls) == 2
        finally:
            await resolver.close()

    asyncio.run(_run())


def test_resolve_endpoint_contract():
    app = create_app(Settings(api_key="", pghost=""))
    with TestClient(app) as client:
        app.state.countyrecords.resolve_record = AsyncMock(
            return_value=CountyRecordsResolution(
                url="https://www.countyrecords.com/scripts/hfpage.aspx?Appl=TAR&DocNo=F1386781",
                database="TARTP",
                match_type="document",
                docno="F1386781",
                inst_no="D225201132",
            )
        )
        resp = client.post(
            "/api/v1/countyrecords/resolve",
            json={"database": "TARTP", "number": "D225201132", "filed_date": "2025-09-15"},
        )
        assert resp.status_code == 200
        body = resp.json()
        assert body["match_type"] == "document"
        assert body["docno"] == "F1386781"
        assert body["url"].startswith("https://www.countyrecords.com/scripts/hfpage.aspx")
