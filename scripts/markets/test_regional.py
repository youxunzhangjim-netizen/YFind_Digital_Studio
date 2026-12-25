import unittest
from datetime import date
from pathlib import Path
from pydantic import ValidationError
import regional


class RegionalTests(unittest.TestCase):
    def test_unique_facts_only(self):
        self.assertEqual(regional.one([12, 12]), 12)
        for values in ([], [1, 2]):
            with self.assertRaises(ValueError):
                regional.one(values)

    def test_consistent_periods(self):
        file = Path(__file__).resolve().parents[2]/"src"/"engine"/"regional.2026-12.json"
        data = regional.read(file)
        rows = [regional.Filing.model_validate(raw) for raw in data["rows"]]
        self.assertEqual(len({r.ticker for r in rows}), 23)
        self.assertTrue(all(r.latest.end<=date.fromisoformat(data["asOf"]) for r in rows))
        item = data["rows"][0]
        with self.assertRaises(ValidationError):
            regional.Filing.model_validate(dict(item,previous=item["latest"]))
        with self.assertRaises(ValidationError):
            regional.Filing.model_validate(dict(item,released="2000-01-01"))
