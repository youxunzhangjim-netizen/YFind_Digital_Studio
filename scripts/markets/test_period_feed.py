import json
import unittest
import tempfile
from datetime import date
from pathlib import Path
from unittest.mock import patch

from daily import publish
from period_feed import korea,esef,read_jp

class PeriodTests(unittest.TestCase):
    def test_retains_past_quarters_without_daily_duplicates(self):
        with tempfile.TemporaryDirectory() as temp:
            f=Path(temp)/'semi-pulse.js'
            for day,end in [('2026-08-15','2026-06-30'),('2026-08-16','2026-06-30'),('2026-11-15','2026-09-30'),('2026-11-16','2026-09-30')]:
                publish(f,'accounts',{'asOf':day,'rows':[dict(code='2330',end=end)]})
            doc=json.loads(f.read_text().split(' = ')[1].strip()[:-1])
            history=doc['accounts']['history']
            self.assertEqual([(x['asOf'],x['rows'][0]['end']) for x in history],[('2026-08-16','2026-06-30')])

    def test_korean_income_excludes_cumulative_total(self):
        common=dict(corp_code='00164779',rcept_no='20261116001715')
        row=dict(**common,bsns_year='2026',reprt_code='11014',sj_div='IS',account_id='ifrs-full_Revenue',
                 currency='KRW',thstrm_amount='40',thstrm_add_amount='120')
        periods=[dict(**common,stock_code='000660',fs_div='CFS',sj_div=section,thstrm_dt=dt)
                 for section,dt in [('IS','2026.01.01 ~ 2026.09.30'),('BS','2026.09.30 현재')]]
        def run(stock):
            with patch('period_feed.request',side_effect=[json.dumps({'status':'000','list':data}) for data in [[row],periods]]):
                return korea(None,'',dict(ticker=stock,identifier=common['corp_code']),2026,9)
        self.assertEqual(run('000660.KS').sales,40)
        with self.assertRaises(ValueError):run('000661.KS')

    def test_europe_checks_dimensions(self):
        lei='7245001I22ND6ZFHX623'
        dims={'concept':'ifrs-full:Revenue','entity':'scheme:'+lei,'unit':'iso4217:EUR','period':'2025-01-01T00:00:00/2026-01-01T00:00:00'}
        d={'documentInfo':{'namespaces':{'scheme':'http://standards.iso.org/iso/17442','ifrs-full':'https://xbrl.ifrs.org/taxonomy/test'}},
           'facts':{'test':{'value':'123','dimensions':dims}}}
        def run():
            return esef(json.dumps(d),lei,{'unit':'EUR','ticker':'ASM.AS'},date(2025,12,31),'https://filings.xbrl.org/'+lei+'/example.json',date(2026,12,25))
        self.assertEqual(run().sales,123)
        dims['segment']='part'
        with self.assertRaises(ValueError):run()
        with self.assertRaises(ValueError):read_jp(b'', '../bad',{})
