"""Refresh a single public statistics series. Keep all raw responses outside Git."""
from __future__ import annotations

import argparse
import json
import os
from datetime import datetime, timezone
from pathlib import Path
from tempfile import TemporaryDirectory

from pydantic import BaseModel, Field, StrictInt, StringConstraints
from typing import Annotated

import census
import comext
import registry


PUBLIC = Path(__file__).resolve().parents[2] / "public" / "research"
SOURCES = {
    "semi": (census.refresh, census.read_history, census.API),
    "eu": (comext.refresh_europe, comext.read_europe, comext.URL),
    "bio": (registry.refresh, registry.read_history, registry.API + "studies"),
}
Month = Annotated[str, StringConstraints(pattern=r"^20\d{2}-(0[1-9]|1[0-2])$")]
Digest = Annotated[str, StringConstraints(pattern=r"^[a-f0-9]{64}$")]
Amount = Annotated[StrictInt, Field(ge=0, le=2**53-1)]


class History(BaseModel):
    source: str
    fetched: str
    version: str | None = None
    names: dict[str, str] = Field(default_factory=dict)
    series: dict[Month, dict[str, dict[str, Amount | None]]] = Field(min_length=24, max_length=24)
    hashes: dict[str, Digest | list[Digest]] = Field(min_length=1)


def check(kind: str, data: dict) -> History:
    history = History.model_validate(data)
    if data.get("status") != "OK" or history.source != SOURCES[kind][2]:
        raise ValueError("Unexpected source or status")
    fetched = datetime.fromisoformat(history.fetched)
    if not fetched.tzinfo or max(history.series) >= fetched.strftime("%Y-%m"):
        raise ValueError("Only closed months can be published")
    prev = None
    for month in sorted(history.series):
        year, number = map(int, month.split("-"))
        if prev is not None and year * 12 + number != prev + 1:
            raise ValueError("Missing month")
        prev = year * 12 + number
        scopes = history.series[month]
        expected = {"all", "interventional"} if kind == "bio" else set(census.FLOWS)
        if set(scopes) != expected:
            raise ValueError("Incomplete coverage")
        for row in scopes.values():
            if not row.get("ALL") or len(row) < 2:
                raise ValueError("Missing observations")
            if kind == "semi":
                census.validate_month(row)
            elif kind == "eu":
                if comext.EU.intersection(row) or sum(value or 0 for k, value in row.items() if k != "ALL") > row["ALL"]:
                    raise ValueError("Invalid extra-EU coverage")
            elif not row.get("EU27") or any(v is None or v > row["ALL"] for v in row.values()):
                raise ValueError("Invalid study coverage")
        if kind == "bio" and any(v > scopes["all"].get(k, 0) for k, v in scopes["interventional"].items()):
            raise ValueError("Interventional count exceeds total")
    return history


def publish(kind: str, data: dict, folder: Path = PUBLIC) -> str:
    history = check(kind, data)
    path = folder / f"{kind}-history.js"
    prefix = "window.euHistory = " if kind == "eu" else "window.radarHistory = "
    original = path.read_text(encoding="utf8").strip()
    if not original.startswith(prefix) or not original.endswith(";"):
        raise ValueError("Invalid existing export")
    old = json.loads(original[len(prefix):-1])
    latest = max(history.series)
    if old["kind"] != kind or old["source"] != history.source or latest < max(old["series"]):
        raise ValueError("Incompatible or older export")
    if old["series"] == history.series and old["names"] == history.names:
        return f"{kind} · {latest} · no changes"
    if datetime.fromisoformat(history.fetched) < datetime.fromisoformat(old["fetched"]):
        raise ValueError("Older snapshot")
    payload = dict(history.model_dump(), kind=kind, credit=old["credit"])
    text = json.dumps(payload, ensure_ascii=True, separators=(",", ":")).replace("<", "\\u003c")
    tmp = path.with_suffix(".tmp")
    tmp.write_text(prefix + text + ";\n", encoding="utf8")
    tmp.replace(path)
    return f"{kind} · {latest} · updated 24 complete months"


def report(message: str) -> None:
    print(message)
    if summary := os.getenv("GITHUB_STEP_SUMMARY"):
        with open(summary, "a", encoding="utf8") as output:
            print("- " + message, file=output)


def main(kind: str) -> None:
    if kind == "semi" and not os.getenv("CENSUS_API_KEY", "").strip():
        print("::warning::CENSUS_API_KEY missing. US data unchanged.")
        report("US Census skipped · set repository secret CENSUS_API_KEY to enable US updates.")
        return
    fetch, read, _ = SOURCES[kind]
    try:
        with TemporaryDirectory() as temp:
            root = Path(temp)
            fetch(root)
            report(publish(kind, read(root)))
    except Exception as exc:
        # Never expose request URLs, query keys or raw registry records in runner logs.
        report(f"{kind} refresh failed ({type(exc).__name__}). Previous snapshot retained.")
        raise SystemExit(1) from None


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("kind", choices=SOURCES)
    main(parser.parse_args().kind)
