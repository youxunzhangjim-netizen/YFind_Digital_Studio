"""Serial ESEF transport and revision-aware storage. Never cache an index or a failed report."""
from __future__ import annotations

import gzip
import hashlib
import os
import re
import time
from datetime import date, datetime, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path
from tempfile import NamedTemporaryFile

import httpx
from pydantic import BaseModel, Field

ORIGIN = "https://filings.xbrl.org"
INDEX = ORIGIN + "/api/filings"
TIMEOUT = 60.0
BACKOFF = (2, 5, 10)  # three retries after the first GET
MAX_SIZE = 40_000_000
MAX_AGE_DAYS = 1200
DEFAULT_CACHE = Path(__file__).resolve().parents[2] / ".cache" / "esef"


class NoAnnualReports(ValueError):
    """The index was reachable, but contains no eligible annual reports."""


class Filing(BaseModel):
    period_end: date
    json_url: str
    sha256: str | None = None
    processed: str | None = None

    def url(self, lei: str) -> str:
        if (not re.fullmatch("[A-Z0-9]{20}", lei)
                or not self.json_url.startswith(f"/{lei}/{self.period_end}/ESEF/")
                or not re.fullmatch(r"/[A-Za-z0-9_./-]+\.json", self.json_url)
                or ".." in self.json_url):
            raise ValueError("Untrusted ESEF report path")
        return ORIGIN + self.json_url

    def location(self, cache: Path, lei: str) -> Path:
        # The index checksum refers to the filing package, not the generated JSON.
        revision = "\n".join([self.url(lei), self.sha256 or "", self.processed or ""])
        key = hashlib.sha256(revision.encode()).hexdigest()
        return cache / lei / f"{self.period_end}-{key}.gz"


class Index(BaseModel):
    data: list[dict]


class CacheEntry(BaseModel):
    checked: date
    digest: str = Field(pattern=r"^[a-f0-9]{64}$")
    url: str


def delay(value: str | None, default: int) -> float:
    if not value:
        return default
    if value.isdigit():
        return max(default, int(value))
    try:
        retry_at = parsedate_to_datetime(value)
        return max(default, (retry_at - datetime.now(timezone.utc)).total_seconds())
    except (TypeError, ValueError, OverflowError):
        return default


def download(client: httpx.Client, url: str, params: dict | None = None) -> bytes:
    if not url.startswith(ORIGIN + "/"):
        raise ValueError("Unexpected ESEF host")
    time.sleep(0.5)
    for attempt in range(len(BACKOFF) + 1):
        try:
            with client.stream("GET", url, params=params, timeout=TIMEOUT, follow_redirects=False) as response:
                response.raise_for_status()
                raw = bytearray()
                for chunk in response.iter_bytes(chunk_size=65536):
                    if len(raw) + len(chunk) > MAX_SIZE:
                        raise ValueError("Oversize ESEF response")
                    raw.extend(chunk)
                return bytes(raw)
        except (httpx.TransportError, httpx.HTTPStatusError, httpx.DecodingError) as error:
            if attempt == len(BACKOFF):
                raise
            wait = BACKOFF[attempt]
            if isinstance(error, httpx.HTTPStatusError):
                status = error.response.status_code
                if status not in (408, 425, 429) and not 500 <= status <= 599:
                    raise
                wait = delay(error.response.headers.get("Retry-After"), wait)
                if wait > 300:  # defer a longer server-requested pause to the next scheduled run
                    raise
            print(f"ESEF {type(error).__name__}, retry {attempt+1}/{len(BACKOFF)} in {wait:.0f}s", flush=True)
            time.sleep(wait)
    raise RuntimeError("No HTTP attempts configured")


def reports(client: httpx.Client, lei: str, today: date, year_end: str = "12-31") -> list[Filing]:
    if not re.fullmatch("[A-Z0-9]{20}", lei):
        raise ValueError("Invalid ESEF identifier")
    raw = download(client, INDEX, {"filter[entity.identifier]": lei, "sort": "-period_end"})
    candidates = {}
    records = Index.model_validate_json(raw).data
    if not records:
        raise NoAnnualReports("empty index")
    for item in records:
        attr = item.get("attributes")
        if not isinstance(attr, dict) or not attr.get("json_url"):
            continue
        filing = Filing.model_validate(attr)
        # The Danish registry also includes quarters and half years. Use the period
        # in the index, not the filename, then require a full year in the facts.
        if (filing.period_end.strftime("%m-%d") == year_end
                and 0 <= (today - filing.period_end).days <= MAX_AGE_DAYS):
            candidates[filing.url(lei)] = filing
    if not candidates:
        raise NoAnnualReports("no eligible annual period")
    return sorted(candidates.values(), key=lambda f: f.period_end, reverse=True)


def read_cache(path: Path, url: str, end: date, today: date) -> tuple[bytes, date]:
    with gzip.open(path, "rb") as file:
        meta = CacheEntry.model_validate_json(file.readline(8192))
        raw = file.read(MAX_SIZE + 1)
    if (len(raw) > MAX_SIZE or meta.url != url or not end <= meta.checked <= today
            or hashlib.sha256(raw).hexdigest() != meta.digest):
        raise ValueError("Mismatched ESEF cache")
    return raw, meta.checked


def store(path: Path, url: str, checked: date, raw: bytes) -> None:
    meta = CacheEntry(url=url, checked=checked, digest=hashlib.sha256(raw).hexdigest())
    path.parent.mkdir(parents=True, exist_ok=True)
    with NamedTemporaryFile(dir=path.parent, delete=False, suffix=".tmp") as file:
        temp = Path(file.name)
    try:
        with gzip.open(temp, "wb", compresslevel=5) as output:
            output.write(meta.model_dump_json().encode() + b"\n")
            output.write(raw)
        os.replace(temp, path)
    finally:
        temp.unlink(missing_ok=True)
