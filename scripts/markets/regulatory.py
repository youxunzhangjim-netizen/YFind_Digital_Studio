"""Selected regulatory metadata, joined only by a reviewed holder name."""
from __future__ import annotations

from datetime import date, datetime, timedelta
from pathlib import Path

from pydantic import BaseModel, Field, TypeAdapter

from studies import key

EMA = "https://www.ema.europa.eu/en/documents/report/medicines-output-medicines_json-report_en.json"
FDA = "https://api.fda.gov/drug/drugsfda.json"
NAMES = TypeAdapter(dict[str, list[str]]).validate_json(Path(__file__).with_name("holders.json").read_bytes())
HOLDERS = {key(name): ticker for ticker, names in NAMES.items() for name in names}
if len(HOLDERS) != sum(map(len, NAMES.values())):
    raise ValueError("Ambiguous holder")


class Metadata(BaseModel):
    timestamp: datetime
    total_records: int


class EuropeanRecord(BaseModel):
    category: str
    name_of_medicine: str | None = None
    european_commission_decision_date: str | None = None
    marketing_authorisation_developer_applicant_holder: str | None = None
    medicine_url: str | None = None


class EMAList(BaseModel):
    data: list[EuropeanRecord]
    meta: Metadata


class Submission(BaseModel):
    submission_status_date: str | None = None
    submission_type: str
    submission_status: str
    submission_number: str


class Application(BaseModel):
    application_number: str
    sponsor_name: str
    submissions: list[Submission]


class Meta(BaseModel):
    last_updated: date
    results: dict[str, int]


class FDAList(BaseModel):
    meta: Meta
    results: list[Application]


class Event(BaseModel):
    ticker: str
    holder: str
    label: str
    date: date
    url: str = Field(pattern=r"^https://(www\.ema\.europa\.eu/en/medicines/human/|api\.fda\.gov/drug/drugsfda\.json\?)[^\s]+$")


def collect(source, today, fetch):
    start = today - timedelta(days=59)
    events = []
    if source == "ema":
        records = EMAList.model_validate_json(fetch(EMA))
        stamp = records.meta.timestamp.date()
        if len(records.data) != records.meta.total_records:
            raise ValueError("Incomplete EMA data")
        for r in records.data:
            holder = r.marketing_authorisation_developer_applicant_holder or ""
            ticker = HOLDERS.get(key(holder))
            if not ticker or r.category != "Human" or not r.european_commission_decision_date:
                continue
            when = datetime.strptime(r.european_commission_decision_date, "%d/%m/%Y").date()
            if start <= when <= min(stamp, today):
                events.append(Event(ticker=ticker, date=when, holder=holder, label=r.name_of_medicine, url=r.medicine_url))
    else:
        query = f"?search=submissions.submission_status_date:[{start:%Y%m%d}+TO+{today:%Y%m%d}]&limit=1000"
        records = FDAList.model_validate_json(fetch(FDA + query))
        stamp = records.meta.last_updated
        if len(records.results) != records.meta.results["total"]:
            raise ValueError("Incomplete FDA data")
        for app in records.results:
            ticker = HOLDERS.get(key(app.sponsor_name))
            if not ticker:
                continue
            for item in app.submissions:
                if not item.submission_status_date:
                    continue
                when = datetime.strptime(item.submission_status_date, "%Y%m%d").date()
                if start <= when <= min(stamp, today):
                    events.append(Event(ticker=ticker, date=when, holder=app.sponsor_name,
                        label=f"{app.application_number} · {item.submission_type} {item.submission_number} · {item.submission_status}",
                        url=FDA+"?search=application_number:"+app.application_number))
    if not events or stamp > today:
        raise ValueError("No verified regulatory records")
    ordered = sorted(events, key=lambda x: (x.date, x.label), reverse=True)
    return {"asOf": str(stamp), "rows": [e.model_dump(mode="json") for e in ordered]}
