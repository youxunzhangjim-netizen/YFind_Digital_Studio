import json
import tempfile
import unittest
from datetime import date
from pathlib import Path

import daily
import regulatory
import studies


class Research(unittest.TestCase):
    def test_single_period_and_cumulative_history(self):
        filing = daily.Filing(filed="2026-11-02", period="2026-09-30", form="10-Q",
                              accession="0000000001-26-000009", results=False,
                              start="2026-07-01", revenue=100)
        row = dict(form=filing.form, accn=filing.accession, start="2026-07-01", end="2026-09-30", val=15)
        ytd = dict(row, start="2026-01-01", val=54)
        def history(rows):
            tags = {"GrossProfit": {"units": {"USD": rows}},
                    "NetCashProvidedByUsedInOperatingActivities": {"units": {"USD": [ytd]}},
                    "UnconditionalPurchaseObligation": {"units": {"USD": [dict(row, start=None)]}}}
            return daily.financial_history(daily.Facts(cik=1, facts={"us-gaap": tags}), filing)

        result = history([row, ytd, dict(row, accn="wrong", val=180), dict(row, start="2026-07-02", val=99)])
        self.assertEqual((result["gross"], result["cashFlow"], result["purchases"]), (15, 54, 15))
        self.assertEqual(result["cashFlowStart"], "2026-01-01")
        self.assertNotIn("gross", history([row, dict(row, val=30)]))
        with self.assertRaises(ValueError):
            history([dict(row, val=1.5)])

    def test_trial_history_is_evidence_based(self):
        row = dict(ticker="TEST", id="NCT00000001", posted="2026-12-04", status="COMPLETED",
                   completion="2026-11", measure="abcd")
        self.assertNotIn("previous", studies.compare(row.copy(), None))
        old = dict(row, posted="2026-12-03")
        self.assertNotIn("previous", studies.compare(row.copy(), old))
        changed = studies.compare(row.copy(), dict(old, status="RECRUITING"))
        self.assertEqual(changed["previous"]["status"], "RECRUITING")
        self.assertEqual(changed, studies.compare(row.copy(), changed))
        self.assertNotIn("previous", studies.compare(row.copy(), dict(old, ticker="OTHER", status="SUSPENDED")))
        with self.assertRaises(ValueError):
            studies.compare(old, row)

    def test_month_rollover_keeps_a_single_latest_revision(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "pulse.js"
            for month, amount in [("2026-10", 40), ("2026-10", 50), ("2026-11", 60)]:
                payload = {"asOf": "2026-12-15", "rows": [{"month": month, "amount": amount}]}
                daily.publish(path, "tw", payload)
            self.assertEqual(payload["history"], {"2026-10": [{"month": "2026-10", "amount": 50}]})
            with self.assertRaises(ValueError):
                daily.publish(path, "tw", {"asOf": "2026-12-16", "rows": [{"month": "2026-10"}]})

    def test_exact_holder_and_regulator_date(self):
        row = dict(category="Human", name_of_medicine="Example",
                   marketing_authorisation_developer_applicant_holder="Amgen Europe B.V.",
                   european_commission_decision_date="01/12/2026",
                   medicine_url="https://www.ema.europa.eu/en/medicines/human/example")
        records = [row, dict(row, category="Veterinary"),
                   dict(row, marketing_authorisation_developer_applicant_holder="Amgen Europe B.V. unknown"),
                   dict(row, european_commission_decision_date="01/12/2025")]
        data = {"meta": {"timestamp": "2026-12-02T00:00:00Z", "total_records": 4}, "data": records}
        def fetch(_):
            return json.dumps(data).encode()
        result = regulatory.collect("ema", date(2026, 12, 3), fetch)
        self.assertEqual([(x["ticker"], x["date"]) for x in result["rows"]], [("AMGN", "2026-12-01")])
        data["meta"]["total_records"] = 5
        with self.assertRaises(ValueError):
            regulatory.collect("ema", date(2026, 12, 3), fetch)

    def test_fda_filters_individual_submissions(self):
        item = dict(submission_status_date="20261201", submission_type="SUPPL",
                    submission_status="AP", submission_number="001")
        app = dict(application_number="NDA123456", sponsor_name="ABBVIE",
                   submissions=[item, dict(item, submission_status_date="20200101")])
        data = {"meta": {"last_updated": "2026-12-03", "results": {"total": 1}}, "results": [app]}
        result = regulatory.collect("fda", date(2026, 12, 4), lambda _: json.dumps(data).encode())
        self.assertEqual(len(result["rows"]), 1)
        self.assertIn("SUPPL", result["rows"][0]["label"])
