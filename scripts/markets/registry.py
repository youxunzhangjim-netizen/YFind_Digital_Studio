"""Aggregate public registrations by first posting month and reported location."""
from __future__ import annotations

import calendar
import hashlib
import time
from datetime import date, datetime, timezone
from pathlib import Path
from typing import Annotated, Literal

import httpx
from pydantic import BaseModel, Field, StringConstraints


API = "https://clinicaltrials.gov/api/v2/"
Digest = Annotated[str, StringConstraints(pattern=r"^[a-f0-9]{64}$")]


EU27 = frozenset("""Austria|Belgium|Bulgaria|Croatia|Cyprus|Czechia|Denmark|Estonia|Finland|France|Germany|Greece|Hungary|Ireland|Italy|Latvia|Lithuania|Luxembourg|Malta|Netherlands|Poland|Portugal|Romania|Slovakia|Slovenia|Spain|Sweden""".split("|"))


class Version(BaseModel):
    dataTimestamp: datetime


class Location(BaseModel):
    country: str | None = None


class Sites(BaseModel):
    locations: list[Location] = Field(default_factory=list)


class Identity(BaseModel):
    nctId: str = Field(pattern=r"^NCT[0-9]{8}$")


class Posting(BaseModel):
    date: date


class Status(BaseModel):
    studyFirstPostDateStruct: Posting


class Design(BaseModel):
    studyType: Literal["INTERVENTIONAL", "OBSERVATIONAL", "EXPANDED_ACCESS"]


class Protocol(BaseModel):
    identificationModule: Identity
    statusModule: Status
    designModule: Design | None = None
    contactsLocationsModule: Sites | None = None


class Study(BaseModel):
    protocolSection: Protocol


class Page(BaseModel):
    totalCount: int | None = Field(default=None, ge=0, strict=True)
    studies: list[Study]
    nextPageToken: str | None = None


class Batch(BaseModel):
    source_version: datetime
    fetched: datetime
    pages: dict[str, list[Digest]]


def months_before(day: date) -> list[str]:
    end = day.year * 12 + day.month - 1
    return [f"{m // 12:04}-{m % 12 + 1:02}" for m in range(end - 24, end)]


def count_month(period: str, pages: list[Page]) -> dict[str, dict[str, int]]:
    if not pages or pages[-1].nextPageToken or any(not pg.nextPageToken for pg in pages[:-1]):
        raise ValueError("Incomplete pagination")
    counts = {"all": {"ALL": 0}, "interventional": {"ALL": 0}}
    seen = set()
    for page in pages:
        if page.totalCount is not None and page.totalCount != pages[0].totalCount:
            raise ValueError("Registration count changed during collection")
        for row in page.studies:
            study = row.protocolSection
            code = study.identificationModule.nctId
            if code in seen or study.statusModule.studyFirstPostDateStruct.date.isoformat()[:7] != period:
                raise ValueError("Duplicate or out-of-period record")
            seen.add(code)
            countries = {s.country.strip() for s in (study.contactsLocationsModule or Sites()).locations
                         if s.country and s.country.strip()}
            if countries & (EU27 | {"Czech Republic"}):
                countries.add("EU27")
            for kind, values in counts.items():
                if kind == "interventional" and (not study.designModule or study.designModule.studyType != "INTERVENTIONAL"):
                    continue
                values["ALL"] += 1
                for country in countries:
                    if country == "ALL":
                        raise ValueError("Invalid country")
                    values[country] = values.get(country, 0) + 1
    if len(seen) != pages[0].totalCount or not seen:
        raise ValueError("Incomplete registry month")
    return counts


def read_history(root: Path) -> dict:
    folder = root / "data" / "market"
    batch = Batch.model_validate_json((folder / "manifest.json").read_bytes())
    periods = months_before(batch.source_version.date())
    if sorted(batch.pages) != periods:
        raise ValueError("History must contain the last 24 closed months")
    series = {}
    for period in periods:
        pages = []
        for digest in batch.pages[period]:
            raw = (folder / digest).read_bytes()
            if hashlib.sha256(raw).hexdigest() != digest:
                raise ValueError("Registration snapshot checksum mismatch")
            pages.append(Page.model_validate_json(raw))
        series[period] = count_month(period, pages)
    return {"status": "OK", "source": API + "studies", "fetched": batch.fetched.isoformat(),
            "version": batch.source_version.isoformat(), "series": series, "hashes": batch.pages}


def request(client: httpx.Client, endpoint: str, params: dict) -> bytes:
    for attempt in range(4):
        time.sleep(0.65 if not attempt else 4 ** attempt)
        try:
            response = client.get(API + endpoint, params=params)
            if response.status_code == 429 or response.status_code >= 500:
                continue
            response.raise_for_status()
            return response.content
        except httpx.TransportError:
            continue
    raise RuntimeError("ClinicalTrials.gov unavailable. Existing snapshot preserved.")


def refresh(root: Path) -> None:
    folder = root / "data" / "market"
    folder.mkdir(parents=True, exist_ok=True)
    with httpx.Client(timeout=45) as client:
        version = Version.model_validate_json(request(client, "version", {})).dataTimestamp
        stamp = version.strftime("%Y%m%d%H%M%S")
        pages = {}
        for period in reversed(months_before(version.date())):
            checkpoint = folder / f"{stamp}-{period}.json"
            if checkpoint.exists():
                saved = Batch.model_validate_json(checkpoint.read_bytes())
                if saved.source_version == version and all((folder / h).is_file() and
                        hashlib.sha256((folder / h).read_bytes()).hexdigest() == h for h in saved.pages[period]):
                    pages[period] = saved.pages[period]
                    continue
            last = calendar.monthrange(*map(int, period.split("-")))[1]
            params = {"query.term": f"AREA[StudyFirstPostDate]RANGE[{period}-01, {period}-{last}]",
                      "fields": "NCTId,StudyFirstPostDate,LocationCountry,StudyType",
                      "pageSize": 1000, "countTotal": "true"}
            pages[period] = []
            records = []
            for _ in range(100):
                raw = request(client, "studies", params)
                page = Page.model_validate_json(raw)
                digest = hashlib.sha256(raw).hexdigest()
                (folder / digest).write_bytes(raw)
                pages[period].append(digest)
                records.append(page)
                if not page.nextPageToken:
                    break
                params["pageToken"] = page.nextPageToken
            count_month(period, records)
            checkpoint.write_text(Batch(source_version=version, fetched=datetime.now(timezone.utc),
                                        pages={period: pages[period]}).model_dump_json(), encoding="utf8")
            print("Validated", period, flush=True)
        if Version.model_validate_json(request(client, "version", {})).dataTimestamp != version:
            raise RuntimeError("Registry version changed. Refresh again.")
        batch = Batch(source_version=version, fetched=datetime.now(timezone.utc), pages=pages)
        tmp = folder / "manifest.tmp"
        tmp.write_text(batch.model_dump_json(), encoding="utf8")
        tmp.replace(folder / "manifest.json")
