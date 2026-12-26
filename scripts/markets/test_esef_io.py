"""Offline regression suite for European company updates."""
import json
import tempfile
import unittest
from datetime import date, timedelta
from pathlib import Path
from unittest.mock import patch

import httpx
from pydantic import ValidationError

import esef_io as io
import period_feed as feed

DAY = date(2026, 12, 26)
LEI = '7245001I22ND6ZFHX623'
ISSUER = dict(ticker='ASM.AS', identifier=LEI, unit='EUR')


def filing(year=2025, version='1'):
    return {'attributes': {'period_end': f'{year}-12-31', 'sha256':version,
            'json_url':f'/{LEI}/{year}-12-31/ESEF/NL/0/doc.json'}}


def report(year=2025, value=321):
    return {'documentInfo': {'namespaces': {'scheme': 'http://standards.iso.org/iso/17442',
            'ifrs-full': 'https://xbrl.ifrs.org/taxonomy/2025/ifrs-full'}},
            'facts': {'r': {'value': str(value), 'dimensions': {'concept': 'ifrs-full:Revenue',
            'entity':'scheme:'+LEI, 'unit':'iso4217:EUR',
            'period':f'{year}-01-01T00:00:00/{year+1}-01-01T00:00:00'}}}}


class EuropeTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.cache = Path(temp.name)
        self.calls = []
        self.sleep = patch('esef_io.time.sleep').start()
        self.addCleanup(patch.stopall)

    def client(self,*responses):
        queue = iter(responses)
        def answer(req):
            self.calls.append(req)
            self.assertEqual(req.extensions['timeout'],dict.fromkeys(['connect','read','write','pool'],60))
            result = next(queue)
            if isinstance(result,Exception):
                raise result
            if isinstance(result,int):
                return httpx.Response(result)
            return httpx.Response(200,json=result)
        return httpx.Client(transport=httpx.MockTransport(answer))

    def test_four_attempts_for_transient_failures(self):
        with self.client(httpx.ConnectError('tls'),httpx.ReadTimeout('late'),503,{'ok':True}) as c:
            self.assertTrue(json.loads(io.download(c,io.INDEX))['ok'])
        self.assertEqual(len(self.calls),4)
        self.assertEqual([c.args[0] for c in self.sleep.call_args_list],[.5,2,5,10])
        self.assertEqual(io.delay('25',2),25)
        with self.client(404) as c, self.assertRaises(httpx.HTTPStatusError):
            io.download(c,io.INDEX)
        self.assertEqual(len(self.calls),5)

    def test_valid_cache_is_rechecked_and_preserves_date(self):
        index={'data':[filing()]}
        with self.client(index,report(),index) as c:
            first=list(feed.europe(c,ISSUER,DAY,self.cache))
            status={}
            again=list(feed.europe(c,ISSUER,DAY+timedelta(1),self.cache,status))
        self.assertEqual(len(self.calls),3)
        self.assertEqual(first,again)
        self.assertEqual(again[0].filed,DAY)
        self.assertEqual(status['cache'],[date(2025,12,31)])

    def test_bad_cache_refetched_and_revision_distinct(self):
        index={'data':[filing()]}
        with self.client(index,report(),index,report(),{'data':[filing(version='2')]},report(value=99)) as c:
            list(feed.europe(c,ISSUER,DAY,self.cache))
            next(self.cache.rglob('*.gz')).write_bytes(b'bad')
            self.assertEqual(next(feed.europe(c,ISSUER,DAY,self.cache)).sales,321)
            self.assertEqual(next(feed.europe(c,ISSUER,DAY,self.cache)).sales,99)
        self.assertEqual(len(list(self.cache.rglob('*.gz'))),2)

    def test_one_year_timeout_does_not_discard_other_periods(self):
        status={}
        with self.client({'data':[filing(2025),filing(2024),filing(2023)]},report(),
                         *[httpx.ConnectTimeout('timeout') for _ in range(4)],report(2023)) as c:
            points=list(feed.europe(c,ISSUER,DAY,self.cache,status))
        self.assertEqual([p.end.year for p in points],[2025,2023])
        self.assertEqual(len(list(self.cache.rglob('*.gz'))),2)
        self.assertIn('2024-12-31 ConnectTimeout',status['skipped'])

    def test_unknown_path_and_invalid_content_never_cached(self):
        for path in ('//elsewhere/x.json',f'/{LEI}/2025-12-31/ESEF/../x.json',f'/{LEI}/2023-12-31/ESEF/NL/x.json'):
            attr=filing()['attributes']
            attr['json_url']=path
            with self.client({'data':[{'attributes':attr}]}) as c, self.assertRaises(ValueError):
                list(feed.europe(c,ISSUER,DAY,self.cache))
        with self.client({'data':[filing()]},report(value=-1)) as c:
            self.assertEqual(list(feed.europe(c,ISSUER,DAY,self.cache)),[])
        self.assertFalse(list(self.cache.rglob('*.gz')))
        with self.client({'data':'garbage'}) as c,self.assertRaises(ValidationError):
            list(feed.europe(c,ISSUER,DAY,self.cache))

    def test_keeps_existing_rows_on_failure_and_conflict(self):
        for kind in ('semi','bio'):
            (self.cache/(kind+'-pulse.js')).write_text('window.radarPulse = {};',encoding='utf8')
        with self.client({'data':[filing()]},report()) as c:
            point=next(feed.europe(c,ISSUER,DAY,self.cache))
        feed.save([point],DAY,self.cache)
        file=self.cache/'semi-pulse.js'
        before=file.read_bytes()
        feed.save([],DAY,self.cache)
        feed.save([point.model_copy(update={'sales':90})],DAY,self.cache)
        self.assertEqual(file.read_bytes(),before)

    def test_ten_targets_each_checked_once_without_asian_keys(self):
        results={}
        with self.client(*[{'data':[]} for _ in range(10)]) as c:
            self.assertEqual(list(feed.collect(c,DAY,{},region='eu',results=results,cache=self.cache)),[])
        self.assertEqual(len(results),10)
        self.assertEqual(len(self.calls),10)
        self.assertNotIn('ROG.SW',results)
        self.assertEqual(len({r.url.params['filter[entity.identifier]'] for r in self.calls}),10)
        self.assertTrue(all(item["skipped"]==["empty index"] for item in results.values()))

    def test_newer_interim_filings_are_not_treated_as_missing_years(self):
        quarter=filing(2026)
        attr=quarter["attributes"]
        attr["period_end"]="2026-09-30"
        attr["json_url"]=attr["json_url"].replace("12-31","09-30")
        index={"data":[quarter,filing()]}
        status={}
        with self.client(index,report(),index,{"data":[quarter]}) as c:
            annual=list(feed.europe(c,ISSUER,DAY,self.cache,status))
            self.assertEqual(status["latest"],date(2025,12,31))
            self.assertEqual(status["skipped"],[])
            self.assertEqual([p.end for p in annual],[date(2025,12,31)])
            dates=[r.period_end for r in io.reports(c,LEI,DAY,feed.EU_YEAR_END["IFX.DE"])]
            self.assertEqual(dates,[date(2026,9,30)])
            with self.assertRaisesRegex(io.NoAnnualReports,"no eligible annual"):
                io.reports(c,LEI,DAY)
        self.assertEqual(len(self.calls),4)
