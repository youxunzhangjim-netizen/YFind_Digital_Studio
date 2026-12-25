"""Daily public evidence. Keep official closed months separate from partial windows."""
from __future__ import annotations

import calendar
import taiwan_accounts
import json
import sys
import time
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from typing import Annotated, Literal

import httpx
from pydantic import BaseModel, Field, TypeAdapter, model_validator

import registry
import studies
import regulatory

HERE = Path(__file__).resolve().parent
PUBLIC = HERE.parents[1] / "public" / "research"
MARKETS = {
    "TWSE": "https://openapi.twse.com.tw/v1/opendata/t187ap05_L",
    "TPEx": "https://www.tpex.org.tw/openapi/v1/mopsfin_t187ap05_O",
}
SEC = "https://data.sec.gov/"
REPORTS = {"10-Q", "10-K", "20-F", "40-F"}
FORMS = REPORTS | {"8-K", "6-K"}
Code = Annotated[str, Field(pattern=r"^[A-Z0-9.]{1,14}$")]
Cik = Annotated[str, Field(pattern=r"^\d{10}$")]


class ListSpec(BaseModel):
    sec: dict[Cik, Code] = Field(min_length=1)
    tw: list[Annotated[str, Field(pattern=r"^\d{4}$")]] = Field(min_length=1)


class Watch(BaseModel):
    semi: ListSpec
    bio: ListSpec
    aliases: dict[Code, Code]
    native: dict[Cik, Literal["EUR","GBP","DKK","JPY","TWD"]]


WATCH = Watch.model_validate_json((HERE / "issuers.json").read_bytes())


def month_start(day: date, back: int = 0) -> date:
    year, month = divmod(day.year * 12 + day.month - 1 - back, 12)
    return date(year, month + 1, 1)


def get(client: httpx.Client, url: str) -> bytes:
    for delay in (0.45, 5, 20):
        time.sleep(delay)
        try:
            r = client.get(url)
            if r.status_code in (403, 429) or r.status_code >= 500:
                continue
            r.raise_for_status()
            return r.content
        except httpx.TransportError:
            continue
    raise RuntimeError("Source unavailable")


class Recent(BaseModel):
    accessionNumber: list[str]
    form: list[str]
    filingDate: list[date]
    reportDate: list[str | None]
    items: list[str | None]

    @model_validator(mode="after")
    def aligned(self):
        if not self.form or any(len(getattr(self, k)) != len(self.form) for k in type(self).model_fields):
            raise ValueError("Unaligned submission columns")
        return self


class Filings(BaseModel):
    recent: Recent


class Submission(BaseModel):
    cik: int
    name: str = Field(min_length=1, max_length=180)
    tickers: list[str]
    filings: Filings


class Fact(BaseModel):
    accn: str
    form: str
    end: date
    start: date | None = None
    val: int = Field(strict=True, ge=-(2**53 - 1), le=2**53 - 1)


class Concept(BaseModel):
    units: dict[str, list[dict]]


class Facts(BaseModel):
    cik: int
    facts: dict[str, dict[str, Concept]]


class Filing(BaseModel):
    filed: date
    period: date | None
    form: str
    accession: str = Field(pattern=r"^\d{10}-\d{2}-\d{6}$")
    results: bool
    revenue: int | None = None
    start: date | None = None
    balance: int | None = None


def extract(raw: bytes, cik: str, ticker: str, cutoff: date, months: int = 2) -> tuple[str, list[Filing]]:
    sub = Submission.model_validate_json(raw)
    symbol = WATCH.aliases.get(ticker, ticker)
    if sub.cik != int(cik) or (sub.tickers and symbol not in sub.tickers):
        raise ValueError(f"Review issuer mapping for {ticker}")
    table = sub.filings.recent
    start = month_start(cutoff, months)
    if len(table.form) >= 1000 and min(table.filingDate) >= month_start(cutoff, 2):
        raise ValueError("Truncated observation window")
    records = []
    for i, form in enumerate(table.form):
        filed = table.filingDate[i]
        if not start <= filed <= cutoff or form.removesuffix("/A") not in FORMS:
            continue
        dt = table.reportDate[i]
        records.append(Filing(filed=filed, period=date.fromisoformat(dt) if dt else None, form=form,
                              accession=table.accessionNumber[i],
                              results="2.02" in (table.items[i] or "").split(",")))
    return sub.name, records


def add_amounts(facts: Facts, cik: str, filing: Filing, kind: str, unit="USD") -> None:
    """Accept only unambiguous, exact-accession consolidated figures in one currency."""
    if facts.cik != int(cik):
        raise ValueError("Incorrect Company Facts CIK")
    if filing.form not in REPORTS or not filing.period:
        return
    limits = (75, 105) if filing.form == "10-Q" else (350, 380)
    revenue, balance = set(), set()
    for ns, keys, metric in (
        ("us-gaap", ["Revenues", "RevenueFromContractWithCustomerExcludingAssessedTax", "SalesRevenueNet"],
         "InventoryNet" if kind == "semi" else "CashAndCashEquivalentsAtCarryingValue"),
        ("ifrs-full", ["Revenue", "RevenueFromContractsWithCustomers"], "Inventories" if kind == "semi" else "CashAndCashEquivalents"),
    ):
        for key in keys + [metric]:
            concept = facts.facts.get(ns, {}).get(key)
            if not concept:
                continue
            for row in concept.units.get(unit, []):
                if row.get("accn") != filing.accession:
                    continue
                f = Fact.model_validate(row)
                if f.end != filing.period or f.form != filing.form:
                    continue
                if key == metric and f.start is None:
                    balance.add(f.val)
                if key != metric and f.start and limits[0] <= (f.end - f.start).days + 1 <= limits[1]:
                    revenue.add((f.start, f.val))
    if len(revenue) == 1:
        filing.start, filing.revenue = revenue.pop()
    if len(balance) == 1:
        filing.balance = balance.pop()


# Values remain in the filing's original currency. Cash flow is often cumulative.
# Keep its start rather than comparing three months with six or nine.
FACTS = {
    "cost": ("CostOfRevenue", "CostOfGoodsAndServicesSold", "CostOfGoodsSold", "CostOfSales"),
    "gross": ("GrossProfit",),
    "rd": ("ResearchAndDevelopmentExpense",),
    "cashFlow": ("NetCashProvidedByUsedInOperatingActivities", "CashFlowsFromUsedInOperatingActivities"),
    "capex": ("PaymentsToAcquirePropertyPlantAndEquipment", "PurchaseOfPropertyPlantAndEquipment"),
    "purchases": ("UnconditionalPurchaseObligation",),
}


def financial_history(facts, filing, unit="USD"):
    q = filing.form == "10-Q"
    out = filing.model_dump(mode="json")
    out["tags"] = {}
    if unit != "USD":
        out["unit"] = unit
    # A 20-F can be prepared under either standard. Do not infer from the form.
    bases = {ns for ns in ("us-gaap", "ifrs-full") for concept in facts.facts.get(ns, {}).values()
             if any(item.get("accn")==filing.accession and item.get("end")==str(filing.period)
                    for item in concept.units.get(unit, []))}
    if len(bases)==1:
        out["basis"] = next(iter(bases))
    elif len(bases)>1:
        out.update(start=None,revenue=None,balance=None)
        return out
    for key, tags in FACTS.items():
        values = {}
        for ns in ('us-gaap', 'ifrs-full'):
            concepts = facts.facts.get(ns, {})
            for tag in tags:
                if tag not in concepts:
                    continue
                for raw in concepts[tag].units.get(unit, []):
                    if raw.get("accn") != filing.accession:
                        continue
                    fact = Fact.model_validate(raw)
                    if fact.form != filing.form or fact.end != filing.period:
                        continue
                    if key == "purchases":
                        if fact.start is not None:
                            continue
                    else:
                        if not fact.start:
                            continue
                        days = (fact.end-fact.start).days + 1
                        cumulative = key in ("cashFlow", "capex")
                        if q and not (75 <= days <= 105 or cumulative and (160 <= days <= 200 or 245 <= days <= 295)):
                            continue
                        if not q and not 350 <= days <= 380:
                            continue
                        if not cumulative and filing.start and fact.start != filing.start:
                            continue
                    values[(fact.start, fact.val)] = tag
        if len(values) == 1:
            (start, amount), tag = values.popitem()
            out[key] = amount
            out["tags"][key] = tag
            if start:
                out[key + "Start"] = str(start)
    return out


def sec_data(kind, cutoff, fetch):
    watch = getattr(WATCH, kind)
    names, rows, history = {}, [], {}
    seen = set()
    for cik, ticker in watch.sec.items():
        name, reports = extract(fetch(SEC + f"submissions/CIK{cik}.json"), cik, ticker, cutoff, months=32)
        names[cik] = {"name": name, "ticker": ticker, "symbol": WATCH.aliases.get(ticker, ticker)}
        statements = [f for f in reports if f.form in REPORTS and f.period and f.period <= f.filed]
        if statements:
            facts = Facts.model_validate_json(fetch(SEC + f"api/xbrl/companyfacts/CIK{cik}.json"))
            for f in statements:
                add_amounts(facts, cik, f, kind)
            # Keep the SEC filing log in USD only. Profiles use original reporting
            # currency throughout the series, including the prior-year denominator.
            unit = WATCH.native.get(cik, "USD")
            series = []
            for filing in statements:
                local = filing.model_copy(update={"revenue": None, "balance": None, "start": None})
                add_amounts(facts, cik, local, kind, unit)
                series.append(financial_history(facts, local, unit))
            history[cik] = series
        for f in reports:
            if f.filed < month_start(cutoff, 2):
                continue
            if f.accession in seen:
                raise ValueError("Duplicate accession")
            seen.add(f.accession)
            rows.append(dict(cik=cik, **f.model_dump(mode="json")))
    return {"asOf": cutoff.isoformat(), "names": names, "history": history,
            "rows": sorted(rows, key=lambda r: (r["filed"], r["accession"]), reverse=True)}


class Revenue(BaseModel):
    code: str = Field(alias="公司代號")
    name: str = Field(alias="公司名稱", min_length=1, max_length=80)
    issued: str = Field(alias="出表日期", pattern=r"^\d{7}$")
    period: str = Field(alias="資料年月", pattern=r"^\d{5}$")
    current: int = Field(alias="營業收入-當月營收")
    last: int | None = Field(alias="營業收入-上月營收")
    year: int | None = Field(alias="營業收入-去年當月營收")


def roc_date(value: str) -> date:
    return date(1911 + int(value[:3]), int(value[3:5]), int(value[5:] or 1))


def tw_data(kind, today, fetch):
    codes = set(getattr(WATCH, kind).tw)
    rows = {}
    for market, url in MARKETS.items():
        for obj in TypeAdapter(list[dict]).validate_json(fetch(url)):
            if obj.get("公司代號") not in codes:
                continue
            r = Revenue.model_validate(obj)
            stamp, period = roc_date(r.issued), roc_date(r.period)
            if r.code in rows or stamp > today or period >= month_start(stamp):
                raise ValueError("Conflicting dates or duplicate revenue")
            rows[r.code] = {"market": market, "code": r.code, "name": r.name, "issued": str(stamp),
                            "month": str(period)[:7], "amount": r.current, "last": r.last, "year": r.year}
    if set(rows) != codes or len({r["month"] for r in rows.values()}) != 1:
        raise ValueError("Incomplete Taiwan reporting month")
    return {"asOf": min(r["issued"] for r in rows.values()), "rows": sorted(rows.values(), key=lambda r: -r["amount"])}


def trial_window(client, end: date):
    start = month_start(end)
    params = {"query.term": f"AREA[StudyFirstPostDate]RANGE[{start}, {end}]",
              "fields": "NCTId,StudyFirstPostDate,LocationCountry,StudyType",
              "pageSize": 1000, "countTotal": "true"}
    pages = []
    counts = [0] * end.day
    for _ in range(100):
        page = registry.Page.model_validate_json(registry.request(client, "studies", params))
        pages.append(page)
        for study in page.studies:
            posted = study.protocolSection.statusModule.studyFirstPostDateStruct.date
            if not start <= posted <= end:
                raise ValueError("Unexpected trial date")
            counts[posted.day - 1] += 1
        if not page.nextPageToken:
            break
        params["pageToken"] = page.nextPageToken
    if len(pages) == 1 and pages[0].totalCount == 0 and not pages[0].studies and not pages[0].nextPageToken:
        totals = {"all": {"ALL": 0}, "interventional": {"ALL": 0}}
    else:
        totals = registry.count_month(str(start)[:7], pages)
    return {"end": str(end), "daily": counts, **totals}


def trials(client, today):
    def version():
        return registry.Version.model_validate_json(registry.request(client, "version", {})).dataTimestamp
    timestamp = version()
    end = timestamp.date()
    if end > today:
        raise ValueError("Future registry version")
    prev = month_start(end, 1)
    then = prev.replace(day=min(end.day, calendar.monthrange(prev.year, prev.month)[1]))
    windows = [trial_window(client, stop) for stop in (end, then)]
    if version() != timestamp:
        raise ValueError("Registry changed during collection")
    return {"asOf": str(end), "windows": windows}


def publish(path, source, data):
    # Separate, atomic source refreshes retain all other dated sections on failure.
    prefix = "window.radarPulse = "
    bundle = {}
    if path.exists():
        bundle = json.loads(path.read_text(encoding="utf8").strip().removeprefix(prefix).removesuffix(";"))
    old = bundle.get(source)
    if old and (old["asOf"] > data["asOf"] or
                (source == "tw" and old["rows"][0]["month"] > data["rows"][0]["month"])):
        raise ValueError("Refusing stale evidence")
    if source == "accounts" and old:
        prior = {r["code"]:r["end"] for r in old["rows"]}
        if any(r["end"] < prior.get(r["code"], "") for r in data["rows"]):
            raise ValueError("Taiwan period moved backwards")
    if source == "sec" and old:
        first = str(month_start(date.fromisoformat(data["asOf"]), 2))
        before = {r["accession"] for r in old["rows"] if r["filed"] >= first}
        if not before.issubset({r["accession"] for r in data["rows"]}):
            raise ValueError("Missing previously published filings, review withdrawals")
    if source == "accounts" and old:
        # Save unique quarterly snapshots. A rolling exchange file is not an archive.
        batches = old.get("history", []) + [{"asOf": old["asOf"], "rows": old["rows"]}]
        current = {r["code"]: r["end"] for r in data["rows"]}
        kept = set()
        history = []
        for batch in reversed(batches):
            rows = []
            for row in batch["rows"]:
                identity = (row["code"], row["end"])
                if identity not in kept and row["end"] < current.get(row["code"], ""):
                    rows.append(row)
                    kept.add(identity)
            if rows:
                history.append({"asOf": batch["asOf"], "rows": rows})
        if history:
            data["history"] = list(reversed(history[:16]))
    if source == "tw":
        months = dict((old or {}).get("history", {}))
        if old:
            months[old["rows"][0]["month"]] = old["rows"]
        data["history"] = {m: months[m] for m in sorted(months)[-13:] if m < data["rows"][0]["month"]}
    if data == old:
        return
    bundle[source] = data
    encoded = json.dumps(bundle, ensure_ascii=False, separators=(",", ":"), allow_nan=False).replace("<", "\\u003c")
    tmp = path.with_suffix(".tmp")
    tmp.write_text(prefix + encoded + ";\n", encoding="utf8")
    tmp.replace(path)


def record_count(source, data):
    if source == "trials":
        return data["windows"][0]["all"]["ALL"]
    return len(data["rows"])


def refresh(client, now, fetch, folder=PUBLIC):
    today = now.date()
    # Run after 05 UTC. Only include closed US filing days, even on an early manual run.
    cutoff = (now - timedelta(hours=5)).date() - timedelta(days=1)
    failures = []
    for kind in ("semi", "bio"):
        for source in (["trials", "studies", "fda", "ema"] if kind == "bio" else []) + ["tw", "accounts", "sec"]:
            try:
                if source == "trials":
                    data = trials(client, today)
                elif source == "studies":
                    path = folder / "bio-pulse.js"
                    bundle = json.loads(path.read_text(encoding="utf8").strip().removeprefix("window.radarPulse = ").removesuffix(";")) if path.exists() else {}
                    data = studies.collect(client, bundle.get("studies", {}))
                elif source in ("ema", "fda"):
                    data = regulatory.collect(source, today, fetch)
                elif source == "accounts":
                    data = taiwan_accounts.collect(getattr(WATCH, kind).tw, today, fetch)
                elif source == "tw":
                    data = tw_data(kind, today, fetch)
                else:
                    data = sec_data(kind, cutoff, fetch)
                publish(folder / (kind + "-pulse.js"), source, data)
                print(kind, source, data["asOf"], record_count(source, data), flush=True)
            except Exception as exc:
                failures.append((kind, source))
                print(f"::error::{kind}/{source} {type(exc).__name__} at line {exc.__traceback__.tb_lineno}, kept last verified snapshot", flush=True)
    return failures


if __name__ == "__main__":
    with httpx.Client(timeout=45, headers={"User-Agent": "YFind Digital Studio youxunzhangjim@gmail.com"}) as client:
        with_cache = {}
        def fetch(url):
            if url in MARKETS.values() or any(url==v.format(k) for v in taiwan_accounts.BASES.values() for k in ('06','07')):
                if url not in with_cache:
                    with_cache[url] = get(client, url)
                return with_cache[url]
            return get(client, url)
        sys.exit(int(bool(refresh(client, datetime.now(timezone.utc), fetch))))
