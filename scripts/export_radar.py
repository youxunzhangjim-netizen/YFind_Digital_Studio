"""Export one verified, read-only Radar MCP snapshot to the static research page.

Invoke with that Radar's virtual environment, --root pointing at a live evidence
directory and --project at its source checkout. No secrets, files or IDs in JS.
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from pydantic import BaseModel, Field


class History(BaseModel):
    source: str
    fetched: str
    version: str | None = None
    names: dict[str, str] = Field(default_factory=dict)
    series: dict[str, dict[str, dict[str, int | None]]] = Field(min_length=24, max_length=24)
    hashes: dict[str, str | list[str]]


def export(kind: str, project: Path, root: Path, output: Path) -> None:
    sys.path.insert(0, str(project.resolve() / "src"))
    if kind in ("semi", "eu"):
        from semidiff_radar.mcp_server.server import SemiDiffReadOnlyEngine as Engine, handle_jsonrpc_message
        credit = "EU_EUROSTAT_COMEXT" if kind == "eu" else "US_CENSUS_FT900"
    else:
        from biodiff_radar.mcp_server.server import BioDiffReadOnlyEngine as Engine, handle_jsonrpc_message
        credit = "US_CTGOV_V2"
    engine = Engine(root)

    def call(tool: str) -> dict:
        response = handle_jsonrpc_message(engine, {"jsonrpc": "2.0", "id": 1, "method": "tools/call",
                                                  "params": {"name": tool, "arguments": {"reporter":"EU27"} if tool=="get_market_trends" and kind=="eu" else {}}})
        if not response or response["result"]["isError"]:
            raise RuntimeError("MCP tool failed: " + tool)
        data = json.loads(response["result"]["content"][0]["text"])
        if data.get("status") != "OK" or data.get("publish_blocked") or data.get("demo_mode"):
            raise RuntimeError("No live publishable data for " + tool)
        return data

    gate = call("get_quality_gate_status")
    if gate.get("publish_blocked") is not False or gate.get("demo_mode") is not False:
        raise RuntimeError("Explicit production gate required")
    notices = call("get_attribution_notices")["mandatory_footer_credits"]
    history = History.model_validate(call("get_market_trends"))
    public = history.model_dump()
    public.update(kind=kind, credit=notices[credit])
    latest = max(history.series)
    if any(value.get("ALL") is None for row in history.series.values() for value in row.values()):
        raise ValueError("Missing aggregate")
    print(kind,latest,notices[credit],gate["quality_gate"]["overall_status"])
    for name, values in history.series[latest].items():
        top = sorted(((k,v) for k,v in values.items() if v is not None), key=lambda v:-v[1])[:6]
        print(name,top)
    path = output / f"{kind}-history.js"
    temp = path.with_suffix(".tmp")
    temp.write_text(("window.euHistory = " if kind == "eu" else "window.radarHistory = ") + json.dumps(public, ensure_ascii=True, separators=(",", ":"))
                    .replace("<", "\\u003c") + ";\n", encoding="utf8")
    temp.replace(path)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--kind", choices=["semi", "bio", "eu"], required=True)
    parser.add_argument("--project", type=Path, required=True)
    parser.add_argument("--root", type=Path, required=True)
    parser.add_argument("--output", type=Path, default=Path(__file__).resolve().parents[1] / "public/research")
    export(**vars(parser.parse_args()))
