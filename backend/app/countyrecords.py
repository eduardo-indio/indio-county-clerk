from __future__ import annotations

import asyncio
import html
import logging
import re
import time
from dataclasses import dataclass
from urllib.parse import quote

import httpx

logger = logging.getLogger(__name__)

COUNTYRECORDS_BASE = "https://www.countyrecords.com"
CHROME_UA = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
    "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
)

SEARCH_FIELDS: tuple[str, ...] = (
    "PRSERV",
    "PRSERVB",
    "PRRMNAME",
    "PRFOLDER",
    "PRQUEUE",
    "TrackingNumber",
    "FIELD7",
    "BookType",
    "Volume",
    "SEARCHTYPEPAGE",
    "Page",
    "SEARCHTYPE11",
    "FIELD11",
    "FIELD12",
    "FIELD12B",
    "FIELD13",
    "FIELD13B",
    "CROSSNAMETYPE",
    "CROSSNAMEFIELD",
    "FIELD14",
    "FIELD15",
    "Sub_Block_Lot",
    "Sub_Block_LotB",
    "Sub_Block_LotC",
    "SEARCHTYPEABSTRACT",
    "Abstract",
    "SEARCHTYPEACRES",
    "Acres",
    "AcresB",
    "FIELD19",
    "Consideration",
    "Parcel_ID",
    "FIELD20",
    "Remarks",
    "Sec_Twn_Rnge",
    "Sec_Twn_RngeB",
    "Sec_Twn_RngeC",
    "Sec_Twn_RngeD",
    "Sec_Twn_RngeE",
    "Sec_Twn_RngeF",
    "ORDERBY",
)

DEFAULT_HEADER: tuple[str, ...] = (
    "PRSERV",
    "PRDOC",
    "Instrument_No",
    "Volume",
    "Page",
    "Instrument_Type",
    "Date_Filed",
    "Instrument_Date",
    "Grantor",
    "Grantee",
    "Brief_Legal",
    "Prior_Reference",
    "Number",
    "SubCode",
)

_DB_CODE_RE = re.compile(r"^[A-Z0-9]{4,8}$")
_WORD_RE = re.compile(r"[A-Z0-9]{2,}")
_STOP_WORDS = frozenset({"THE", "AND", "OF", "ET", "AL", "UX", "LLC", "INC", "LP", "LTD", "TRUST"})
_THRU_DATE_RE = re.compile(r"\bthru\s+(\d{1,2}/\d{1,2}/\d{4})\b", re.I)
_OPTION_RE = re.compile(r'<option[^>]*value=["\']?([A-Z0-9]{4,8})["\']?[^>]*>([^<]+)</option>')


@dataclass(frozen=True)
class CountyRecordsRow:
    docno: str
    inst_no: str
    volume: str
    page: str
    filed_date: str | None
    grantor: str
    grantee: str
    href: str | None


@dataclass(frozen=True)
class CountyRecordsResolution:
    url: str
    database: str
    match_type: str  # "document" | "database"
    docno: str | None = None
    inst_no: str | None = None
    message: str | None = None


def database_landing_url(database: str) -> str:
    return f"{COUNTYRECORDS_BASE}/scripts/hfweb.aspx?Database={quote(database, safe='')}"


def _clean(value: str | None) -> str:
    return "" if value in (".", None) else value.strip()


def _mdy(iso_date: str | None) -> str:
    if not iso_date:
        return ""
    m = re.match(r"^(\d{4})-(\d{2})-(\d{2})", iso_date.strip())
    if not m:
        return ""
    return f"{m.group(2)}/{m.group(3)}/{m.group(1)}"


def _iso_from_mdy(value: str | None) -> str | None:
    if not value:
        return None
    m = re.match(r"^(\d{1,2})/(\d{1,2})/(\d{4})", value.strip())
    if not m:
        return None
    return f"{m.group(3)}-{int(m.group(1)):02d}-{int(m.group(2)):02d}"


def _party_tokens(names: list[str]) -> set[str]:
    tokens: set[str] = set()
    for name in names:
        for word in _WORD_RE.findall(name.upper()):
            if word not in _STOP_WORDS:
                tokens.add(word)
    return tokens


def _parties_overlap(left: list[str], right: list[str]) -> bool:
    left_tokens = _party_tokens(left)
    right_tokens = _party_tokens(right)
    return bool(left_tokens and right_tokens and (left_tokens & right_tokens))


def parse_results(page: str) -> list[CountyRecordsRow]:
    """Parse halFILE hflook.aspx result rows (same format as indio-scrapers)."""
    header_m = re.search(r'name=RH value="([^"]+)"', page)
    header = header_m.group(1).split("|") if header_m else list(DEFAULT_HEADER)

    hrefs: dict[str, str] = {}
    for h in re.findall(r'HREF="(/scripts/hfpage\.aspx[^"]+)"', page, re.S | re.I):
        docno_m = re.search(r"DocNo=([^&\s]+)", h)
        if docno_m:
            hrefs[docno_m.group(1)] = html.unescape(re.sub(r"\s+", "", h))

    rows: list[CountyRecordsRow] = []
    for raw in re.findall(r'name="s1_\d+" value="([^"]*)"', page):
        vals = html.unescape(raw).split("|")
        rec = {h: (vals[i] if i < len(vals) else "") for i, h in enumerate(header)}
        docno = rec.get("PRSERV", "").strip()
        rows.append(
            CountyRecordsRow(
                docno=docno,
                inst_no=_clean(rec.get("Instrument_No")),
                volume=_clean(rec.get("Volume")),
                page=_clean(rec.get("Page")),
                filed_date=_iso_from_mdy(rec.get("Date_Filed")),
                grantor=_clean(rec.get("Grantor")),
                grantee=_clean(rec.get("Grantee")),
                href=hrefs.get(docno),
            )
        )
    return rows


def _normalize_id(value: str) -> str:
    """Normalize instrument/volume/page identifiers for lenient comparison."""
    cleaned = re.sub(r"[^A-Z0-9]", "", value.strip().upper())
    if cleaned.isdigit():
        return cleaned.lstrip("0") or "0"
    return cleaned


def parse_database_thru_dates(page: str) -> dict[str, tuple[str, str]]:
    """Extract database code -> (iso_date, mdy_str) from hfweb.aspx <select> options."""
    thru_dates: dict[str, tuple[str, str]] = {}
    for code, raw_label in _OPTION_RE.findall(page):
        label = re.sub(r"\s+", " ", html.unescape(raw_label)).strip()
        m = _THRU_DATE_RE.search(label)
        if not m:
            continue
        mdy_str = m.group(1)
        iso = _iso_from_mdy(mdy_str)
        if iso:
            thru_dates[code.upper()] = (iso, mdy_str)
    return thru_dates


def find_match(
    rows: list[CountyRecordsRow],
    *,
    number: str = "",
    volume: str = "",
    page: str = "",
    filed_date: str | None = None,
    parties: list[str] | None = None,
    allow_volume_page_fallback: bool = False,
) -> CountyRecordsRow | None:
    """Match a CountyRecords search row to our indexed record."""
    candidates = [r for r in rows if r.href]
    if not candidates:
        return None

    wanted_num = number.strip().upper()
    v_norm = _normalize_id(volume) if volume.strip() else ""
    p_norm = _normalize_id(page) if page.strip() else ""

    if wanted_num:
        exact = [r for r in candidates if r.inst_no.upper() == wanted_num]
        if not exact:
            wanted_norm = _normalize_id(wanted_num)
            exact = [r for r in candidates if _normalize_id(r.inst_no) == wanted_norm]
        if exact:
            candidates = exact
        elif allow_volume_page_fallback and (v_norm or p_norm):
            vol_page = [
                r
                for r in candidates
                if (not v_norm or _normalize_id(r.volume) == v_norm)
                and (not p_norm or _normalize_id(r.page) == p_norm)
            ]
            if not vol_page:
                return None
            # When falling back to Vol/Pg without an instrument # match, require date or party
            # corroboration if multiple candidates exist (or when available).
            if filed_date:
                by_date = [r for r in vol_page if r.filed_date == filed_date[:10]]
                if by_date:
                    vol_page = by_date
            if len(vol_page) > 1 and parties:
                by_party = [
                    r for r in vol_page if _parties_overlap(parties, [r.grantor, r.grantee])
                ]
                if by_party:
                    vol_page = by_party
            candidates = vol_page
        else:
            return None
    elif v_norm or p_norm:
        exact = [
            r
            for r in candidates
            if (not v_norm or _normalize_id(r.volume) == v_norm)
            and (not p_norm or _normalize_id(r.page) == p_norm)
        ]
        if exact:
            candidates = exact

    if len(candidates) > 1 and filed_date:
        target_date = filed_date[:10]
        candidates = [r for r in candidates if r.filed_date == target_date] or candidates

    if len(candidates) > 1 and parties:
        candidates = [
            r for r in candidates if _parties_overlap(parties, [r.grantor, r.grantee])
        ] or candidates

    return candidates[0]


def _build_search_form(
    database: str,
    *,
    doc_number: str = "",
    volume: str = "",
    page: str = "",
    name: str = "",
    file_from: str = "",
    file_to: str = "",
) -> dict[str, str]:
    form = dict.fromkeys(SEARCH_FIELDS, "")
    form.update(
        {
            "database": database,
            "FIELD7": doc_number,
            "Volume": volume,
            "Page": page,
            "CROSSNAMEFIELD": name,
            "CROSSNAMETYPE": "begin",
            "FIELD12": _mdy(file_from),
            "FIELD12B": _mdy(file_to),
            "BookType": "halCode",
            "SEARCHTYPEPAGE": "begin",
            "SEARCHTYPE11": "EXACT",
            "FIELD11": " ",
            "Sub_Block_Lot": "halCode",
            "SEARCHTYPEABSTRACT": "EXACT",
            "Abstract": "halCode",
            "SEARCHTYPEACRES": "RANGE",
            "Sec_Twn_Rnge": "halCode",
            "ORDERBY": "primetable.Date_Filed, primetable.Instrument_No, primetable.PRSERV",
            "detailsearch": "true",
        }
    )
    return form


class CountyRecordsResolver:
    """Resolves an indexed record to a direct $0 CountyRecords.com `hfpage.aspx` GET URL.

    Mirrors `indio-scrapers`' `CountyRecordsScraper.search()` protocol:
      1. `GET /scripts/hfweb.aspx?Database=<db>` to select the session database.
      2. `POST /scripts/hflook.aspx` with the halFILE search form.
    Never accesses `hfdisp.aspx` or `hfpreview.aspx` (paid endpoints).
    """

    def __init__(
        self,
        username: str,
        password: str,
        *,
        timeout: float = 30.0,
        cache_ttl: float = 3600.0,
        min_pause: float = 1.0,
    ) -> None:
        self._username = username.strip()
        self._password = password.strip()
        self._timeout = timeout
        self._cache_ttl = cache_ttl
        self._min_pause = min_pause
        self._lock = asyncio.Lock()
        self._client: httpx.AsyncClient | None = None
        self._selected_database: str | None = None
        self._db_thru_dates: dict[str, tuple[str, str]] = {}
        self._last_request_at: float = 0.0
        self._cache: dict[tuple[str, ...], tuple[float, CountyRecordsResolution]] = {}

    @property
    def enabled(self) -> bool:
        return bool(self._username and self._password)

    async def close(self) -> None:
        if self._client is not None:
            await self._client.aclose()
            self._client = None
            self._selected_database = None

    def _ensure_client(self) -> httpx.AsyncClient:
        if self._client is None:
            cookies = httpx.Cookies()
            cookies.set("User", self._username, domain="www.countyrecords.com")
            cookies.set("Password", self._password, domain="www.countyrecords.com")
            self._client = httpx.AsyncClient(
                base_url=COUNTYRECORDS_BASE,
                headers={"User-Agent": CHROME_UA},
                cookies=cookies,
                timeout=self._timeout,
                follow_redirects=True,
            )
        return self._client

    def _reset_cookies(self, client: httpx.AsyncClient) -> None:
        client.cookies.set("User", self._username, domain="www.countyrecords.com")
        client.cookies.set("Password", self._password, domain="www.countyrecords.com")

    async def _throttle(self) -> None:
        elapsed = time.monotonic() - self._last_request_at
        if elapsed < self._min_pause:
            await asyncio.sleep(self._min_pause - elapsed)
        self._last_request_at = time.monotonic()

    async def _select_database(self, client: httpx.AsyncClient, database: str) -> None:
        self._reset_cookies(client)
        await self._throttle()
        resp = await client.get("/scripts/hfweb.aspx", params={"Database": database})
        resp.raise_for_status()
        if "Invalid User ID or Password" in resp.text:
            raise RuntimeError("CountyRecords credentials rejected")
        parsed_thru = parse_database_thru_dates(resp.text)
        if parsed_thru:
            self._db_thru_dates.update(parsed_thru)
        self._selected_database = database

    async def _search_once(
        self,
        database: str,
        *,
        doc_number: str = "",
        volume: str = "",
        page: str = "",
        name: str = "",
        file_from: str = "",
        file_to: str = "",
    ) -> list[CountyRecordsRow]:
        client = self._ensure_client()
        if self._selected_database != database:
            await self._select_database(client, database)

        form = _build_search_form(
            database,
            doc_number=doc_number,
            volume=volume,
            page=page,
            name=name,
            file_from=file_from,
            file_to=file_to,
        )
        await self._throttle()
        resp = await client.post("/scripts/hflook.aspx", data=form)
        resp.raise_for_status()

        if "Invalid User" in resp.text or "No Database Selected" in resp.text:
            # Session expired or DB unselected: re-select once and retry.
            await self._select_database(client, database)
            await self._throttle()
            resp = await client.post("/scripts/hflook.aspx", data=form)
            resp.raise_for_status()

        return parse_results(resp.text)

    async def resolve_record(
        self,
        *,
        database: str,
        number: str = "",
        book: str = "",
        volume: str = "",
        page: str = "",
        filed_date: str | None = None,
        grantors: list[str] | None = None,
        grantees: list[str] | None = None,
    ) -> CountyRecordsResolution:
        db = database.strip().upper()
        if not _DB_CODE_RE.match(db):
            raise ValueError(f"Invalid CountyRecords database code: {database!r}")

        fallback_url = database_landing_url(db)
        if not self.enabled:
            return CountyRecordsResolution(
                url=fallback_url,
                database=db,
                match_type="database",
                message=(
                    "CountyRecords credentials not configured on backend; opened county search."
                ),
            )

        clean_number = number.strip()
        clean_volume = (volume or book).strip()
        clean_page = page.strip()
        clean_date = filed_date[:10] if filed_date else None
        parties = [p.strip() for p in [*(grantors or []), *(grantees or [])] if p.strip()]
        first_party = parties[0] if parties else ""

        cache_key = (db, clean_number, clean_volume, clean_page, clean_date or "", first_party)
        now = time.monotonic()
        cached = self._cache.get(cache_key)
        if cached and cached[0] > now:
            return cached[1]

        attempts: list[dict[str, str]] = []
        if clean_number and clean_date:
            attempts.append(
                {"doc_number": clean_number, "file_from": clean_date, "file_to": clean_date}
            )
        if clean_number:
            attempts.append({"doc_number": clean_number})
        if clean_volume or clean_page:
            attempts.append({"volume": clean_volume, "page": clean_page})
        if not attempts and first_party and clean_date:
            attempts.append({"name": first_party, "file_from": clean_date, "file_to": clean_date})

        if not attempts:
            return CountyRecordsResolution(
                url=fallback_url,
                database=db,
                match_type="database",
                message="No searchable document identifier; opened county search.",
            )

        async with self._lock:
            # Re-check cache after acquiring lock.
            cached = self._cache.get(cache_key)
            if cached and cached[0] > time.monotonic():
                return cached[1]

            try:
                for attempt in attempts:
                    rows = await self._search_once(db, **attempt)
                    is_vol_page_attempt = "volume" in attempt or "page" in attempt
                    match = find_match(
                        rows,
                        number=clean_number,
                        volume=clean_volume,
                        page=clean_page,
                        filed_date=clean_date,
                        parties=parties,
                        allow_volume_page_fallback=is_vol_page_attempt,
                    )
                    if match and match.href:
                        result = CountyRecordsResolution(
                            url=f"{COUNTYRECORDS_BASE}{match.href}",
                            database=db,
                            match_type="document",
                            docno=match.docno,
                            inst_no=match.inst_no or None,
                        )
                        self._cache[cache_key] = (time.monotonic() + self._cache_ttl, result)
                        return result
            except Exception as exc:
                logger.warning("CountyRecords lookup failed for %s (%s): %s", db, clean_number, exc)
                return CountyRecordsResolution(
                    url=fallback_url,
                    database=db,
                    match_type="database",
                    message=f"CountyRecords lookup unavailable ({exc}); opened county search.",
                )

        thru_info = self._db_thru_dates.get(db)
        if thru_info and clean_date and clean_date > thru_info[0]:
            fallback_msg = (
                f"CountyRecords ({db}) is indexed through {thru_info[1]}; "
                f"record filed {clean_date} is not available yet."
            )
        elif thru_info:
            fallback_msg = (
                f"No exact match found in CountyRecords ({db}, thru {thru_info[1]}); "
                "opened county search."
            )
        else:
            fallback_msg = "No exact document match on CountyRecords; opened county search."

        result = CountyRecordsResolution(
            url=fallback_url,
            database=db,
            match_type="database",
            message=fallback_msg,
        )
        self._cache[cache_key] = (time.monotonic() + min(self._cache_ttl, 300.0), result)
        return result
