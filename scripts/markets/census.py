"""Monthly US trade by partner, with independent all-country control totals."""
from __future__ import annotations

import hashlib
import os
import re
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Annotated

import httpx
from pydantic import BaseModel, Field, StringConstraints, TypeAdapter


API = "https://api.census.gov/data/timeseries/intltrade/"
FLOWS = {
    "exports": ("E_COMMODITY", "848620", "ALL_VAL_MO"),
    "imports": ("I_COMMODITY", "8542", "GEN_VAL_MO"),
    "equipmentIn": ("I_COMMODITY", "848620", "GEN_VAL_MO"),
    "chipsOut": ("E_COMMODITY", "8542", "ALL_VAL_MO"),
}
ROWS = TypeAdapter(list[list[str | None]])
Digest = Annotated[str, StringConstraints(pattern=r"^[0-9a-f]{64}$")]


class Batch(BaseModel):
    fetched: datetime
    files: dict[str, Digest] = Field(min_length=16, max_length=32)


def parse(raw: bytes, flow: str, level: str, year: int) -> dict:
    product, hs, measure = FLOWS[flow]
    expected = {"YEAR": str(year), "COMM_LVL": f"HS{len(hs)}", "SUMMARY_LVL2": level, product: hs}
    header, *rows = ROWS.validate_json(raw)
    if set(header) != {*expected, "MONTH", "CTY_CODE", "CTY_NAME", measure} or len(header) != len(set(header)):
        raise ValueError("Unexpected Census columns")
    output = {}
    for cells in rows:
        row = dict(zip(header, cells, strict=True))
        if any(row[k] != v for k, v in expected.items()) or not re.fullmatch(r"0[1-9]|1[0-2]", row["MONTH"] or ""):
            raise ValueError("Mixed scope")
        period = f'{year}-{row["MONTH"]}'
        country = row["CTY_CODE"] or ""
        if level == "HS":
            if country != "-" or row["CTY_NAME"] != "TOTAL FOR ALL COUNTRIES":
                raise ValueError("Missing world scope")
            country = "ALL"
        elif re.fullmatch(r"[1-7]XXX|0\d{3}", country):
            continue  # Census interleaves continents and economic blocs in HSCY
        elif not re.fullmatch(r"\d{4}", country) or not row["CTY_NAME"]:
            raise ValueError("Missing partner")
        cell = row[measure]
        if country in output.setdefault(period, {}):
            raise ValueError("Duplicate partner")
        if cell not in (None, "") and not re.fullmatch(r"\d{1,15}", cell):
            raise ValueError("Invalid trade value")
        output[period][country] = (row["CTY_NAME"], None if not cell else int(cell))
    return output


def assemble(folder: Path, batch: Batch) -> dict:
    series, names = {}, {}
    for label, digest in batch.files.items():
        flow, level, year = label.split("/")
        if flow not in FLOWS or level not in ("HS", "HSCY") or not re.fullmatch("20[0-9]{2}", year):
            raise ValueError("Invalid trade series")
        raw = (folder / digest).read_bytes()
        if hashlib.sha256(raw).hexdigest() != digest:
            raise ValueError("Corrupted trade evidence")
        for period, entries in parse(raw, flow, level, int(year)).items():
            target = series.setdefault(period, {}).setdefault(flow, {})
            for country, (name, value) in entries.items():
                names[country] = name
                target[country] = value
    current = batch.fetched.strftime("%Y-%m")
    latest = max(m for m in series if m < current)
    year, month = map(int, latest.split("-"))
    stop = 12 * year + month
    periods = [f"{i // 12:04}-{i % 12 + 1:02}" for i in range(stop - 24, stop)]
    for period in periods:
        for flow in FLOWS:
            validate_month(series.get(period, {}).get(flow, {}))
    return {"status": "OK", "source": API, "fetched": batch.fetched.isoformat(), "names": names,
            "series": {m: series[m] for m in periods}, "hashes": batch.files}


def validate_month(values: dict) -> None:
    total = values.get("ALL")
    if not total or len(values) < 2:
        raise ValueError("Missing world or country observations")
    known = sum(v for k, v in values.items() if k != "ALL" and v is not None)
    if known != total:
        raise ValueError("Trade partner sum differs from official world total")


def read_history(root: Path) -> dict:
    folder = root / "data" / "market"
    return assemble(folder, Batch.model_validate_json((folder / "manifest.json").read_bytes()))


def request(client: httpx.Client, flow: str, params: dict) -> bytes | None:
    for attempt in range(4):
        time.sleep(0.4 if not attempt else 4 ** attempt)
        try:
            response = client.get(API + flow + "/hs", params=params)
            if response.status_code == 204:
                return None
            if response.status_code == 200 and response.content.lstrip().startswith(b"["):
                return response.content
            if response.status_code < 500 and response.status_code != 429:
                break
        except httpx.TransportError:
            continue
    # Do not expose the keyed URL in tracebacks.
    raise RuntimeError("Census request failed. Existing snapshot preserved.")


def refresh(root: Path) -> None:
    key = os.getenv("CENSUS_API_KEY")
    if not key:
        raise ValueError("CENSUS_API_KEY missing")
    folder = root / "data" / "market"
    folder.mkdir(parents=True, exist_ok=True)
    now = datetime.now(timezone.utc)
    files = {}
    with httpx.Client(timeout=50) as client:
        for year in range(now.year - (3 if now.month <= 3 else 2), now.year + 1):
            for flow, (product, hs, measure) in FLOWS.items():
                for level in ("HSCY", "HS"):
                    params = {"get": "MONTH,CTY_CODE,CTY_NAME," + measure, product: hs, "YEAR": str(year),
                              "COMM_LVL": f"HS{len(hs)}", "SUMMARY_LVL2": level, "key": key}
                    raw = request(client, "exports" if product == "E_COMMODITY" else "imports", params)
                    if raw is None and year == now.year:
                        continue
                    if not raw:
                        raise ValueError("Missing annual trade series")
                    digest = hashlib.sha256(raw).hexdigest()
                    (folder / digest).write_bytes(raw)
                    files[f"{flow}/{level}/{year}"] = digest
                    print("Downloaded", year, flow, level, flush=True)
    batch = Batch(fetched=now, files=files)
    assemble(folder, batch)
    tmp = folder / "manifest.tmp"
    tmp.write_text(batch.model_dump_json(), encoding="utf8")
    tmp.replace(folder / "manifest.json")
