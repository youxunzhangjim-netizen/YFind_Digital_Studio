import json
import tempfile
import unittest
from datetime import date
from pathlib import Path
from unittest.mock import patch

from pydantic import ValidationError

import daily


def submission():
    return {"cik": 123, "name": "Testing", "tickers": ["ABC"], "filings": {"recent": {
        "accessionNumber": [f"0000000123-26-00000{i}" for i in range(5)],
        "form": ["10-Q", "8-K", "10-K", "6-K/A", "4"],
        "filingDate": ["2026-11-02","2026-12-24","2026-09-29","2026-12-25","2026-11-01"],
        "reportDate": ["2026-09-30","2026-12-22","2026-08-01","",""],
        "items": ["","2.02,9.01","","",""]}}}


class Daily(unittest.TestCase):
    def test_log_uses_current_registry_window_only(self):
        data = {"windows": [{"all": {"ALL": 3343}}, {"all": {"ALL": 3355}}]}
        self.assertEqual(daily.record_count("trials", data), 3343)
        self.assertEqual(daily.record_count("sec", {"rows": [1, 2]}), 2)

    def test_submission_days_and_items(self):
        cutoff = date(2026,12,24)
        obj = submission()
        _,rows = daily.extract(json.dumps(obj).encode(),"0000000123","ABC",cutoff)
        self.assertEqual([r.form for r in rows],["10-Q","8-K"])
        self.assertTrue(rows[1].results)
        self.assertEqual(rows[0].period,date(2026,9,30))
        with self.assertRaises(ValueError):
            daily.extract(json.dumps(obj).encode(),"0000000123","B",cutoff)
        obj["filings"]["recent"]["items"].pop()
        with self.assertRaises(ValidationError):
            daily.extract(json.dumps(obj).encode(),"0000000123","ABC",cutoff)

    def test_never_backfill_quarter_with_ytd_or_unrelated_accession(self):
        _, rows = daily.extract(json.dumps(submission()).encode(),"123","ABC",date(2026,12,24))
        f = rows[0]
        quarter = {"form":f.form, "accn":f.accession,"start":"2026-07-01","end":"2026-09-30","val":12}
        amounts = [quarter, dict(quarter,start="2026-01-01",val=90),dict(quarter,accn="other",val=10)]
        def facts():
            return daily.Facts(cik=123,facts={"us-gaap":{"Revenues":{"units":{"USD":amounts}},
                "InventoryNet":{"units":{"USD":[dict(quarter,start=None,val=29)]}}}})
        daily.add_amounts(facts(),"123",f,"semi")
        self.assertEqual((f.revenue,f.balance),(12,29))
        amounts.append(dict(quarter,val=13))
        fresh = f.model_copy(update={"start":None,"revenue":None,"balance":None})
        daily.add_amounts(facts(),"123",fresh,"bio")
        self.assertIsNone(fresh.revenue)
        self.assertIsNone(fresh.balance)

    def test_month_rollover_and_atomic_snapshot(self):
        self.assertEqual(daily.month_start(date(2027,1,2),2),date(2026,11,1))
        with tempfile.TemporaryDirectory() as work:
            path = Path(work)/"pulse.js"
            data={"asOf":"2026-12-22","rows":[{"filed":"2026-11-11","accession":"a"}]}
            daily.publish(path,"sec",data)
            daily.publish(path,"trials",{"asOf":"2026-12-20"})
            before=path.read_bytes()
            with self.assertRaises(ValueError):
                daily.publish(path,"sec",{"asOf":"2026-12-23","rows":[]})
            with self.assertRaises(ValueError):
                daily.publish(path,"trials",{"asOf":"2026-12-19"})
            self.assertEqual(path.read_bytes(),before)

    def test_registrations_and_empty_window(self):
        empty=json.dumps({"totalCount":0,"studies":[]}).encode()
        with patch.object(daily.registry,"request",return_value=empty):
            self.assertEqual(daily.trial_window(None,date(2026,12,2))["daily"],[0,0])
        record={"protocolSection":{"identificationModule":{"nctId":"NCT11100001"},
                 "statusModule":{"studyFirstPostDateStruct":{"date":"2026-12-03"}}}}
        payload=json.dumps({"totalCount":1,"studies":[record]}).encode()
        with patch.object(daily.registry,"request",return_value=payload):
            self.assertEqual(daily.trial_window(None,date(2026,12,3))["daily"],[0,0,1])
            with self.assertRaises(ValueError):
                daily.trial_window(None,date(2026,12,2))

    def test_revenue_period_and_missing_issuer(self):
        self.assertEqual(daily.roc_date("11511"),date(2026,11,1))
        with self.assertRaises(ValueError):
            daily.tw_data("semi",date(2026,12,20),lambda _:b"[]")
        company={"公司代號":"2330","公司名稱":"A","出表日期":"1151217","資料年月":"11511",
                 "營業收入-當月營收":"200","營業收入-上月營收":"150","營業收入-去年當月營收":"100"}
        def fetch(url):
            return json.dumps([company] if url==daily.MARKETS["TWSE"] else []).encode()
        with patch.object(daily.WATCH.semi,"tw",["2330"]):
            result = daily.tw_data("semi",date(2026,12,24),fetch)
            self.assertEqual(result["rows"][0]["amount"],200)
            self.assertEqual(result["asOf"],"2026-12-17")
            company["資料年月"]="11512"
            with self.assertRaises(ValueError):
                daily.tw_data("semi",date(2026,12,24),fetch)
