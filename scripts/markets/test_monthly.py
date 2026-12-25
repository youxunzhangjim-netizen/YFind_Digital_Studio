"""Offline regression checks against the public, aggregate-only snapshots."""
import json
import tempfile
import unittest
from pathlib import Path
from shutil import copyfile

import update


def load(kind):
    text = (update.PUBLIC / f"{kind}-history.js").read_text(encoding="utf8")
    obj = json.loads(text.split(" = ", 1)[1].strip().removesuffix(";"))
    return dict(obj, status="OK")


class Monthly(unittest.TestCase):
    def test_unchanged_live_snapshots(self):
        with tempfile.TemporaryDirectory() as temp:
            for kind in update.SOURCES:
                path = Path(temp) / f"{kind}-history.js"
                copyfile(update.PUBLIC / path.name, path)
                before = path.read_bytes()
                self.assertIn("no changes", update.publish(kind, load(kind), path.parent))
                self.assertEqual(path.read_bytes(), before)

    def test_revision_and_atomic_rejection(self):
        with tempfile.TemporaryDirectory() as temp:
            path = Path(temp) / "semi-history.js"
            copyfile(update.PUBLIC / path.name, path)
            obj = load("semi")
            first = obj["series"][min(obj["series"])]["exports"]
            first["ALL"] += 1
            first[next(k for k, v in first.items() if k != "ALL" and v)] += 1
            self.assertIn("updated", update.publish("semi", obj, path.parent))
            before = path.read_bytes()
            first["ALL"] += 1
            with self.assertRaises(ValueError):
                update.publish("semi", obj, path.parent)
            self.assertEqual(path.read_bytes(), before)

    def test_missing_month_rejected(self):
        obj = load("bio")
        del obj["series"][min(obj["series"])]
        with self.assertRaises(ValueError):
            update.check("bio", obj)

    def test_studies_are_a_subset(self):
        obj = load("bio")
        month = obj["series"][min(obj["series"])]
        month["interventional"]["ALL"] = month["all"]["ALL"] + 1
        with self.assertRaises(ValueError):
            update.check("bio", obj)

    def test_no_intra_eu_trade(self):
        obj = load("eu")
        obj["series"][max(obj["series"])]["imports"]["FR"] = 1
        with self.assertRaises(ValueError):
            update.check("eu", obj)

    def test_wrong_source_rejected(self):
        with self.assertRaises(ValueError):
            update.check("semi", load("eu"))
