from datetime import date
import json
from unittest import TestCase
import bio_profiles
import daily
import taiwan_accounts as tw


class Profiles(TestCase):
    def test_twse_matches_on_market_issuer_and_period(self):
        common={"公司代號":"2330","出表日期":"1151225","年度":"115","季別":"3"}
        income={**common,"營業收入":"0.00","營業利益（損失）":"-51.00","本期淨利（淨損）":""}
        balance={**common,"資產總計":"350","負債總計":"50","權益總計":"300"}
        def fetch(url):
            return json.dumps([] if "tpex" in url else [income if "06_L" in url else balance]).encode()
        def build():
            return tw.collect(["2330"],date(2026,12,25),fetch)["rows"][0]
        row=build()
        self.assertEqual((row["sales"],row["net"],row["operating"],row["end"]),(0,None,-51,"2026-09-30"))
        for k,v in (("資產總計","400"),("資產總計","0.1"),("季別","2"),("公司代號","9999")):
            balance[k]=v
            with self.assertRaises(ValueError):
                build()
            balance[k]=common.get(k,"350")

    def test_local_currency_not_backfilled_by_usd(self):
        f=daily.Filing(filed="2026-02-12",period="2025-12-31",form="20-F",accession="0000000001-26-000001",results=False)
        item=dict(form=f.form,end=str(f.period),accn=f.accession,start="2025-01-01",val=10)
        facts=daily.Facts(cik=1,facts={"ifrs-full":{"Revenue":{"units":{"USD":[item],"EUR":[dict(item,val=15)]}}}})
        daily.add_amounts(facts,"1",f,"bio","EUR")
        report=daily.financial_history(facts,f,"EUR")
        self.assertEqual((report["revenue"],report["unit"],report["balance"],report["basis"]),(15,"EUR",None,"ifrs-full"))
        with self.assertRaises(ValueError):
            daily.add_amounts(facts,"2",f,"bio","EUR")

    def test_reviewed_europe_pages(self):
        inputs=bio_profiles.read(bio_profiles.INPUTS)
        item=inputs["EU"]["IPN.PA"]
        r=bio_profiles.europe("IPN.PA",item)
        self.assertIsNone(r["previous"]["cash"])
        self.assertEqual(r["latest"]["flow"],693100000)
        self.assertTrue(r["links"][-1].endswith("#page=15"))
        with self.assertRaises(ValueError):
            bio_profiles.europe("IPN.PA",dict(item,months=4))
