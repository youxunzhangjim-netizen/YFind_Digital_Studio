"""Eurostat Comext DS-045409. Only extra-EU trade, no imputation of confidential cells."""
from __future__ import annotations

import csv
import hashlib
import io
import re
import time
from datetime import datetime, timezone
from pathlib import Path

import httpx
from pydantic import BaseModel, Field

BASE = "https://ec.europa.eu/eurostat/api/comext/dissemination/sdmx/2.1/data/DS-045409/"
URL = BASE + "M.EU27_2020..848620+8542.1+2.VALUE_IN_EUROS"
EU = set("AT BE BG HR CY CZ DK EE FI FR DE GR EL HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE".split())
MEASURES = {("848620","2"):"exports", ("848620","1"):"equipmentIn",
            ("8542","2"):"chipsOut", ("8542","1"):"imports"}


class EUFile(BaseModel):
    fetched: datetime
    digest: str = Field(pattern=r"^[0-9a-f]{64}$")


class Line(BaseModel):
    DATAFLOW: str = Field(pattern=r"^ESTAT:DS-045409\([0-9.]+\)$")
    freq: str = Field(pattern="^M$")
    reporter: str = Field(pattern="^EU27_2020$")
    partner: str = Field(pattern="^[A-Z0-9_]+$")
    product: str = Field(pattern="^(848620|8542)$")
    flow: str = Field(pattern="^[12]$")
    indicators: str = Field(pattern="^VALUE_IN_EUROS$")
    TIME_PERIOD: str = Field(pattern=r"^20\d\d-(0[1-9]|1[0-2])$")
    OBS_VALUE: str | None
    OBS_STATUS: str = ""


def parse(raw: bytes, info: EUFile) -> dict:
    if info.digest != hashlib.sha256(raw).hexdigest():
        raise ValueError("Eurostat snapshot checksum mismatch")
    rows = csv.DictReader(io.StringIO(raw.decode("utf-8-sig")))
    series = {}
    for item in rows:
        line = Line.model_validate(item)
        country = line.partner
        if country == "EXT_EU27_2020":
            country = "ALL"
        elif country in EU or country.startswith("Q") or country == "INT_EU27_2020":
            continue
        elif not re.fullmatch("[A-Z]{2}",country):
            raise ValueError("Unexpected regional aggregate")
        value = line.OBS_VALUE
        if value in (None, "", ":", "CONFIDENTIAL_C", "C") or "C" in line.OBS_STATUS.upper():
            amount = None
        elif re.fullmatch(r"[0-9]{1,15}", value):
            amount = int(value)
        else:
            raise ValueError("Unknown Comext value")
        cells = series.setdefault(line.TIME_PERIOD, {}).setdefault(MEASURES[line.product,line.flow], {})
        if country in cells:
            raise ValueError("Duplicate Eurostat row")
        cells[country] = amount
    periods = sorted(m for m in series if m < info.fetched.strftime("%Y-%m"))[-24:]
    if len(periods) != 24:
        raise ValueError("Short EU series")
    for i, period in enumerate(periods):
        if i:
            prev_year, prev_month = map(int, periods[i-1].split("-"))
            if period != f"{prev_year + prev_month // 12:04d}-{1+prev_month%12:02d}":
                raise ValueError("Nonconsecutive Comext months")
        for measure in MEASURES.values():
            check_total(series[period].get(measure, {}))
    return {"status":"OK","source":URL,"fetched":info.fetched.isoformat(),
            "series":{m:series[m] for m in periods}, "hashes":{"comext":info.digest}}


def check_total(values: dict) -> None:
    total = values.get("ALL")
    # Unallocated flows and confidential special partners belong in the official
    # denominator only. They must not be redistributed to the named countries.
    if not total or not any(v for k,v in values.items() if k != "ALL"):
        raise ValueError("Missing extra-EU control or partners")
    if sum(v for k,v in values.items() if k != "ALL" and v is not None) > total:
        raise ValueError("Extra-EU partners exceed control total")


def read_europe(root: Path) -> dict:
    folder = root / "data" / "market"
    info = EUFile.model_validate_json((folder / "europe.json").read_bytes())
    return parse((folder / info.digest).read_bytes(),info)


def refresh_europe(root: Path) -> None:
    now = datetime.now(timezone.utc)
    end = now.year*12+now.month-2
    def period(i: int) -> str:
        return f"{i//12:04d}-{i%12+1:02d}"
    with httpx.Client(timeout=90,follow_redirects=True) as client:
        for wait in (0,5,20,45):
            time.sleep(wait)
            try:
                r = client.get(URL,params={"format":"SDMX-CSV","startPeriod":period(end-28),"endPeriod":period(end)})
                if r.status_code == 200 and r.content.startswith(b"DATAFLOW,"):
                    raw = r.content
                    break
            except httpx.TransportError:
                continue
        else:
            raise RuntimeError("No valid Comext response")
    info = EUFile(fetched=now, digest=hashlib.sha256(raw).hexdigest())
    parse(raw,info)
    folder = root / "data" / "market"
    folder.mkdir(parents=True, exist_ok=True)
    (folder/info.digest).write_bytes(raw)
    tmp = folder/"europe.tmp"
    tmp.write_text(info.model_dump_json(),encoding="utf8")
    tmp.replace(folder/"europe.json")
