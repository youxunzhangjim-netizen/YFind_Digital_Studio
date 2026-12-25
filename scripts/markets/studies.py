"""Curated lead-sponsor matches. Compare two observed versions, never infer edits from a timestamp."""
from __future__ import annotations

import hashlib
import re
from datetime import date, timedelta
from pathlib import Path

from pydantic import BaseModel, Field, TypeAdapter

import registry


class DateValue(BaseModel):
    date: str = Field(pattern=r"^\d{4}-\d{2}(-\d{2})?$")


class Posting(BaseModel):
    date: date


class State(BaseModel):
    overallStatus: str = Field(pattern=r"^[A-Z_]+$")
    primaryCompletionDateStruct: DateValue | None = None
    lastUpdatePostDateStruct: Posting
    studyFirstPostDateStruct: Posting


class Sponsor(BaseModel):
    name: str = Field(min_length=1)


class Sponsors(BaseModel):
    leadSponsor: Sponsor


class Design(BaseModel):
    phases: list[str] = Field(default_factory=list)


class Outcome(BaseModel):
    measure: str


class Measures(BaseModel):
    primaryOutcomes: list[Outcome] = Field(default_factory=list)


class Protocol(BaseModel):
    identificationModule: registry.Identity
    sponsorCollaboratorsModule: Sponsors
    statusModule: State
    designModule: Design | None = None
    outcomesModule: Measures | None = None


class Record(BaseModel):
    protocolSection: Protocol


class Results(BaseModel):
    totalCount: int | None = Field(default=None, ge=0)
    studies: list[Record]
    nextPageToken: str | None = None


def key(s):
    return re.sub(r"[^a-z0-9]", "", s.casefold())


def snapshot(p, ticker):
    status = p.statusModule
    values = sorted({x.measure.casefold().strip() for x in (p.outcomesModule or Measures()).primaryOutcomes})
    return {"ticker": ticker, "id": p.identificationModule.nctId,
            "sponsor": p.sponsorCollaboratorsModule.leadSponsor.name,
            "phase": " / ".join((p.designModule or Design()).phases),
            "posted": str(status.lastUpdatePostDateStruct.date),
            "first": str(status.studyFirstPostDateStruct.date),
            "status": status.overallStatus,
            "completion": status.primaryCompletionDateStruct.date if status.primaryCompletionDateStruct else None,
            "measure": hashlib.sha256("\n".join(values).encode()).hexdigest() if values else None}


def compare(row, prior):
    if not prior or (prior["ticker"], prior["id"]) != (row["ticker"], row["id"]):
        return row
    if row["posted"] < prior["posted"]:
        raise ValueError("Registry record regressed")
    keys = ("status", "completion", "measure")
    if row["posted"] > prior["posted"] and any(row[k] != prior[k] for k in keys):
        row["previous"] = {k: prior[k] for k in (*keys, "posted")}
    elif row["posted"] == prior["posted"] and "previous" in prior:
        row["previous"] = prior["previous"]
    return row


def collect(client, previous):
    def version():
        return registry.Version.model_validate_json(registry.request(client, "version", {})).dataTimestamp
    stamp = version()
    end = stamp.date()
    start = end - timedelta(days=59)
    config = TypeAdapter(dict[str, list[str]]).validate_json(Path(__file__).with_name("sponsors.json").read_bytes())
    aliases = {}
    for ticker, names in config.items():
        for name in names:
            if aliases.setdefault(key(name), ticker) != ticker:
                raise ValueError("Ambiguous lead sponsor")
    baseline = {row["id"]: row for row in previous.get("rows", [])}
    by_id = {}
    names = list(dict.fromkeys(name for group in config.values() for name in group))
    for i in range(0, len(names), 12):
        expr = " OR ".join(f'AREA[LeadSponsorName]"{name}"' for name in names[i:i+12])
        params = {"query.term": f"AREA[LastUpdatePostDate]RANGE[{start},{end}] AND ({expr})",
                  "fields": "NCTId,LeadSponsorName,Phase,PrimaryCompletionDate,LastUpdatePostDate,StudyFirstPostDate,OverallStatus,PrimaryOutcomeMeasure",
                  "pageSize": 1000, "countTotal": "true"}
        seen = set()
        for _ in range(40):
            page = Results.model_validate_json(registry.request(client, "studies", params))
            if not seen:
                total = page.totalCount
            for entry in page.studies:
                p = entry.protocolSection
                code = p.identificationModule.nctId
                if code in seen or not start <= p.statusModule.lastUpdatePostDateStruct.date <= end:
                    raise ValueError("Unexpected registration")
                seen.add(code)
                ticker = aliases.get(key(p.sponsorCollaboratorsModule.leadSponsor.name))
                if ticker:
                    by_id[code] = compare(snapshot(p, ticker), baseline.get(code))
            if not page.nextPageToken:
                break
            params["pageToken"] = page.nextPageToken
        if page.nextPageToken or len(seen) != total:
            raise ValueError("Incomplete registry window")
    if not by_id or version() != stamp:
        raise ValueError("Empty or mixed registry versions")
    # Keep a bounded public baseline, prioritizing prior observations with actual edits.
    ordered = sorted(by_id.values(), key=lambda x: ("previous" in x, x["posted"], x["id"]), reverse=True)
    rows = []
    for ticker in sorted(config):
        rows.extend([x for x in ordered if x["ticker"] == ticker][:20])
    return {"asOf": str(end), "rows": rows}
