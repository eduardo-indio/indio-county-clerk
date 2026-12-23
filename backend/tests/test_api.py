from __future__ import annotations

import logging
from datetime import date
from unittest.mock import AsyncMock

from fastapi.testclient import TestClient

from app.config import Settings
from app.main import HealthCheckAccessFilter, create_app, install_health_access_log_filter
from app.manticore import build_manticore_search_payload
from app.schemas import (
    BatchSearchItem,
    BatchSearchResponse,
    DocumentDetail,
    SearchHit,
    SearchRequest,
    SearchResponse,
)


def _sample_hit() -> SearchHit:
    return SearchHit(
        manticore_id=123456,
        score=1.5,
        source="texasfile",
        record_uuid="00000000-0000-0000-0000-000000000001",
        county_slug="dawson",
        number="1972-0042",
        filed_date=date(1972, 4, 15),
        filed_year=1972,
        book="OPR",
        volume="12",
        page="345",
        doc_type="DEED",
        subtype="WARRANTY DEED",
        doc_category="",
        grantors=["ESTEBAN GARCIA", "MARIA GARCIA"],
        grantees=["SMITH JOHN"],
        grantor_count=2,
        grantee_count=1,
        legals_text="SEC 12 BLK 34",
        remarks_text="MINERAL RESERVATION",
        ocr_confidence=1.0,
    )


def test_build_manticore_payload_modes_filters_and_sort():
    contains_req = SearchRequest(
        query="ESTEBAN",
        field="grantors",
        mode="contains",
        counties=["dawson"],
        filed_date_from=date(1970, 1, 1),
        filed_date_to=date(1985, 12, 31),
        sort="filed_date_asc",
        limit=10,
    )
    payload = build_manticore_search_payload(contains_req, "clerk_documents")
    assert payload["table"] == "clerk_documents"
    assert payload["sort"] == [{"filed_date_int": "asc"}, {"_score": "desc"}]
    must = payload["query"]["bool"]["must"]
    assert {"query_string": "@grantors_text *ESTEBAN*"} in must
    assert {"equals": {"county_slug": "dawson"}} in must
    assert {"range": {"filed_date_int": {"gte": 19700101, "lte": 19851231}}} in must

    fuzzy_req = SearchRequest(query="ESTEVAN", field="grantors", mode="fuzzy")
    fuzzy_payload = build_manticore_search_payload(fuzzy_req, "clerk_documents")
    assert fuzzy_payload["options"]["fuzzy"] == 1
    assert {"match": {"grantors_text": "ESTEVAN"}} in fuzzy_payload["query"]["bool"]["must"]

    ocr_req = SearchRequest(query="MINERAL", field="ocr", mode="contains", source="neumo")
    ocr_payload = build_manticore_search_payload(ocr_req, "clerk_documents")
    ocr_must = ocr_payload["query"]["bool"]["must"]
    assert {"query_string": "@ocr_text *MINERAL*"} in ocr_must
    assert {"equals": {"source": "neumo"}} in ocr_must


def test_search_batch_detail_and_optional_api_key():
    app = create_app(Settings(api_key="secret-123", pghost=""))
    with TestClient(app) as client:
        app.state.manticore.ping = AsyncMock(return_value=True)
        app.state.manticore.search = AsyncMock(
            return_value=SearchResponse(
                total=1,
                total_relation="eq",
                took_ms=4,
                limit=25,
                offset=0,
                hits=[_sample_hit()],
            )
        )
        app.state.manticore.batch_search = AsyncMock(
            return_value=BatchSearchResponse(
                took_ms=8,
                results=[BatchSearchItem(name="ESTEBAN", total=1, hits=[_sample_hit()])],
            )
        )
        app.state.manticore.get_by_uuid = AsyncMock(return_value=_sample_hit())
        app.state.manticore.stats = AsyncMock(
            return_value=(
                27748,
                [{"county_slug": "dawson", "cnt": 27748}],
                [{"doc_type": "DEED", "cnt": 2872}],
                [
                    {"source": "texasfile", "cnt": 27000},
                    {"source": "neumo", "cnt": 748},
                ],
            )
        )

        # Health does not require API key
        health = client.get("/health")
        assert health.status_code == 200
        assert health.json()["status"] == "ok"

        # Protected endpoints enforce X-API-Key when configured
        assert client.post("/api/v1/search", json={"query": "ESTEBAN"}).status_code == 401

        headers = {"X-API-Key": "secret-123"}
        res = client.post(
            "/api/v1/search", json={"query": "ESTEBAN", "field": "grantors"}, headers=headers
        )
        assert res.status_code == 200
        assert res.json()["hits"][0]["grantors"] == ["ESTEBAN GARCIA", "MARIA GARCIA"]

        batch = client.post("/api/v1/search/batch", json={"names": ["ESTEBAN"]}, headers=headers)
        assert batch.status_code == 200
        assert batch.json()["results"][0]["total"] == 1

        detail = client.get(
            "/api/v1/documents/00000000-0000-0000-0000-000000000001", headers=headers
        )
        assert detail.status_code == 200
        parsed = DocumentDetail.model_validate(detail.json())
        assert parsed.county_slug == "dawson"

        stats = client.get("/api/v1/stats", headers=headers)
        assert stats.status_code == 200
        assert stats.json()["manticore_documents"] == 27748
        assert stats.json()["sources_indexed"][1]["source"] == "neumo"


def test_health_access_log_filter():
    log_filter = HealthCheckAccessFilter()

    def _record(path: str, method: str = "GET", status: int = 200) -> logging.LogRecord:
        return logging.LogRecord(
            name="uvicorn.access",
            level=logging.INFO,
            pathname=__file__,
            lineno=1,
            msg='%s - "%s %s HTTP/%s" %d',
            args=("127.0.0.1:12345", method, path, "1.1", status),
            exc_info=None,
        )

    assert log_filter.filter(_record("/health")) is False
    assert log_filter.filter(_record("/health?verbose=1")) is False
    assert log_filter.filter(_record("/health", method="HEAD")) is False
    assert log_filter.filter(_record("/healthz")) is True
    assert log_filter.filter(_record("/api/v1/search", method="POST", status=502)) is True
    assert log_filter.filter(_record("/api/v1/stats")) is True

    # Fallback when message is already formatted without tuple args
    formatted_health = logging.LogRecord(
        name="uvicorn.access",
        level=logging.INFO,
        pathname=__file__,
        lineno=1,
        msg='127.0.0.1:44634 - "GET /health HTTP/1.1" 200 OK',
        args=(),
        exc_info=None,
    )
    assert log_filter.filter(formatted_health) is False

    # Installing twice does not duplicate the filter
    access_logger = logging.getLogger("uvicorn.access")
    install_health_access_log_filter()
    install_health_access_log_filter()
    matching = [f for f in access_logger.filters if isinstance(f, HealthCheckAccessFilter)]
    assert len(matching) == 1
