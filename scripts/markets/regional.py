"""Build a dated public comparison from reviewed EDINET, DART, ESEF and issuer files.

Offline by design. Run with the snapshot input folder. Original archives, signed
URLs and credentials must stay outside the web root. No SEC or USD assumptions.
"""
import csv
import gzip
import hashlib
import io
import json
import sys
import zipfile
from datetime import date, datetime
from pathlib import Path

from pydantic import BaseModel, Field, TypeAdapter, model_validator


class Amounts(BaseModel):
    end: date
    sales: int = Field(gt=0, le=2**53-1, strict=True)
    cost: int = Field(ge=0, le=2**53-1, strict=True)
    inventory: int | None = Field(ge=0, le=2**53-1, strict=True)


class Filing(BaseModel):
    ticker: str
    name: str
    identifier: str
    market: str
    unit: str
    basis: str
    form: str
    scope: str = "group"
    inventoryBasis: str = "total"
    source: str
    links: list[str] = Field(min_length=1, max_length=2)
    released: date | None = None
    latest: Amounts
    previous: Amounts

    @model_validator(mode="after")
    def periods(self):
        if not 350 <= (self.latest.end-self.previous.end).days <= 380:
            raise ValueError("Unmatched periods")
        if self.released and self.latest.end > self.released:
            raise ValueError("Future statement")
        return self


def one(values):
    unique = set(values)
    if len(unique) != 1:
        raise ValueError("Missing or ambiguous value")
    return unique.pop()


def read(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


class Document(BaseModel):
    secCode: str
    edinetCode: str
    docID: str = Field(pattern=r"^S[0-9A-Z]{7}$")
    submitDateTime: datetime
    docTypeCode: str
    withdrawalStatus: str
    disclosureStatus: str


def jp_sheet(folder, item):
    with zipfile.ZipFile(folder/(item.docID+".zip")) as z:
        f = one(s for s in z.namelist() if Path(s).name.startswith("jpcrp") and s.endswith(".csv"))
        if z.getinfo(f).file_size > 32_000_000:
            raise ValueError("Oversize report")
        data = list(csv.reader(io.StringIO(z.read(f).decode("utf-16")), delimiter="\t"))
    if any(len(r) != 9 for r in data):
        raise ValueError("Malformed EDINET CSV")

    def dei(field):
        return one(r[-1] for r in data if r[0] == "jpdei_cor:"+field+"DEI")

    if (dei("SecurityCode"), dei("EDINETCode"), dei("WhetherConsolidatedFinancialStatementsArePrepared")) != (
            item.secCode, item.edinetCode, "true"):
        raise ValueError("Issuer or consolidation mismatch")
    standard = dei("AccountingStandards")
    if standard not in ("IFRS", "Japan GAAP"):
        raise ValueError("Unexpected standard")
    def field(context, *tags):
        return one(int(r[-1]) for r in data if r[0] in tags and r[2] == context and r[6] == "JPY"
                   and (r[4] == "連結" or (standard == "IFRS" and r[4] == "その他")))
    return dei, field


def japan(folder, documents, name):
    current = max(documents, key=lambda d: d.submitDateTime)
    dei, field = jp_sheet(folder, current)
    annual = current.docTypeCode == "120"
    base = "CurrentYear" if annual else "Interim"
    comp = "Prior1Year" if annual else "Prior1Interim"
    end = dei("CurrentPeriodEndDate")
    prior = dei("ComparativePeriodEndDate")
    links = [current.docID]
    inv_method = "total"
    def inventory(get, context):
        nonlocal inv_method
        if dei("AccountingStandards") == "IFRS":
            return get(context, "jpigp_cor:InventoriesCAIFRS")
        if current.secCode == "40630":
            return get(context, "jppfs_cor:Inventories")
        parts = ["WorkInProcess", "RawMaterialsAndSupplies"]
        if current.secCode != "69200":
            parts.insert(0, "MerchandiseAndFinishedGoods")
        inv_method = "components" if len(parts) == 3 else "wip-materials"
        return sum(get(context, "jppfs_cor:"+tag) for tag in parts)

    def income(context, dt, stock):
        sales = field(context, "jppfs_cor:NetSales", "jpigp_cor:RevenueIFRS", "jpigp_cor:NetSalesIFRS")
        cost = field(context, "jppfs_cor:CostOfSales", "jpigp_cor:CostOfSalesIFRS")
        profit = field(context, "jppfs_cor:GrossProfit", "jpigp_cor:GrossProfitIFRS")
        if abs(sales-cost-profit) > 1_000_000:
            raise ValueError("Japanese gross profit reconciliation")
        return Amounts(end=dt, sales=sales, cost=cost, inventory=stock)

    now = income(base+"Duration", end, inventory(field, base+"Instant"))
    if annual:
        stock = inventory(field, comp+"Instant")
    else:
        older = one(d.docID for d in documents if d.docTypeCode=="160" and d.submitDateTime.year==current.submitDateTime.year-1)
        previous = next(d for d in documents if d.docID==older)
        old_dei, old_field = jp_sheet(folder, previous)
        if (old_dei("CurrentPeriodEndDate"), previous.edinetCode, old_dei("AccountingStandards")) != (
                prior, current.edinetCode, dei("AccountingStandards")):
            raise ValueError("Prior interim mismatch")
        # EDINET used the quarter instant context for these Jun 2025 interim statements.
        context = "CurrentQuarterInstant" if prior == "2025-06-30" else "InterimInstant"
        stock = inventory(old_field, context)
        links.append(older)
    return Filing(ticker=current.secCode[:4]+".T", name=name, identifier=current.edinetCode, market="JP",
                  unit="JPY", basis=dei("AccountingStandards"), form="FY" if annual else "H1",
                  source="EDINET", released=current.submitDateTime.date(), inventoryBasis=inv_method,
                  links=["https://disclosure2dl.edinet-fsa.go.jp/searchdocument/pdf/"+doc+".pdf" for doc in links],
                  latest=now, previous=income(comp+"Duration", prior, stock))


class Line(BaseModel):
    corp_code: str
    rcept_no: str = Field(pattern=r"^\d{14}$")
    bsns_year: str
    reprt_code: str
    sj_div: str
    account_id: str
    currency: str
    thstrm_amount: str | None = None


def korea(folder, entry, name):
    code, corp = entry["stock_code"], entry["corp_code"]
    separate = code in {"058470","403870"}
    links, values = [], []
    for year in ("2026","2025"):
        file = folder/(code+"-"+year+(".ofs" if separate else "")+".json")
        response = read(file)
        rows = TypeAdapter(list[Line]).validate_python(response["list"])
        receipt = one(x.rcept_no for x in rows)
        if response["status"]!="000" or any((r.corp_code,r.bsns_year,r.reprt_code)!=(corp,year,"11014") for r in rows):
            raise ValueError("DART issuer or quarter")
        references = read(folder/(code+"-"+year+".period.json"))["list"]
        matches = [r for r in references if r["fs_div"] == ("OFS" if separate else "CFS") and
                   r["stock_code"]==code and r["corp_code"]==corp and r["rcept_no"]==receipt]
        if not matches or not any(r["thstrm_dt"].startswith(year+".09.30") for r in matches):
            raise ValueError("DART statement boundary")
        def amount(tag):
            kinds = ("BS",) if tag=="Inventories" else ("IS","CIS")
            return one(int(x.thstrm_amount) for x in rows if x.sj_div in kinds and x.currency=="KRW"
                       and (x.account_id=="ifrs-full_"+tag or
                            (tag=="Inventories" and x.account_id=="ifrs-full_InventoriesTotal"))
                       and x.thstrm_amount)
        revenue, cost = amount("Revenue"), amount("CostOfSales")
        if revenue-cost != amount("GrossProfit"):
            raise ValueError("DART gross profit reconciliation")
        values.append(Amounts(end=year+"-09-30",sales=revenue,cost=cost,inventory=amount("Inventories")))
        links.append("https://dart.fss.or.kr/dsaf001/main.do?rcpNo="+receipt)
    return Filing(ticker=code+".KS",name=name,identifier=corp,market="KR",unit="KRW",basis="K-IFRS",form="Q3",
                  scope="separate" if separate else "group",source="OpenDART",links=links,
                  released=datetime.strptime(links[0].split("=")[1][:8],"%Y%m%d").date(),
                  latest=values[0],previous=values[1])

def netherlands(base, ticker, name, lei):
    path = base / "reference_cache" / (lei+".json")
    item = read(path)
    raw = gzip.decompress(Path(str(path)+".gz").read_bytes())
    if item["entity_lei"]!=lei or hashlib.sha256(raw).hexdigest()!=item["provenance"]["raw_payload_sha256"]:
        raise ValueError("ESEF source mismatch")
    data = json.loads(raw)
    if data["documentInfo"]["namespaces"]["scheme"] != "http://standards.iso.org/iso/17442":
        raise ValueError("Unexpected ESEF identifier")
    rows = data["facts"].values()
    def period(year):
        end = str(year+1)+"-01-01T00:00:00"
        def value(tag):
            stamp = end if tag=="Inventories" else str(year)+"-01-01T00:00:00/"+end
            return one(int(float(row["value"])) for row in rows if row["dimensions"] == dict(
                concept="ifrs-full:"+tag, entity="scheme:"+lei, unit="iso4217:EUR", period=stamp))
        sales,cost = value("RevenueFromContractsWithCustomers"), value("CostOfSales")
        # ASM rounds to EUR 0.1m and BESI to EUR 1,000.
        if abs(sales-cost-value("GrossProfit")) > (100000 if ticker=="ASM.AS" else 1000):
            raise ValueError("ESEF gross profit reconciliation")
        return Amounts(end=f"{year}-12-31", sales=sales, cost=cost, inventory=value("Inventories"))
    return Filing(ticker=ticker,name=name,identifier=lei,market="EU",unit="EUR",basis="IFRS",form="FY",
                  source="ESEF",links=[item["provenance"]["endpoint_url"]],latest=period(2025),previous=period(2024))


def germany(base, ticker, name, lei):
    item = one(json.dumps(r) for r in read(base/"Audit-2026-12-25"/"Germany.json") if r["name"]==name)
    report = json.loads(item)
    end = date.fromisoformat(report["filing_date_end"])
    pdf = base / "German-reports" / (ticker.split(".")[0]+"-"+str(end.year)+".pdf")
    if hashlib.sha256(pdf.read_bytes()).hexdigest()!=report["sha256"]:
        raise ValueError("Unreviewed issuer PDF")
    # Reviewed issuer PDFs. Income and inventory on the two cited pages, EUR thousands.
    pair = {"IFX.DE": [(16353000,9744000,4149000),(14662000,8909000,4141000)],
            "WAF.DE": [(1346700,1235500,300800),(1412800,1137400,308300)]}[ticker]
    values = [Amounts(end=end.replace(year=end.year-i),sales=s*1000,cost=c*1000,inventory=v*1000)
              for i,(s,c,v) in enumerate(pair)]
    links = [report["source"]+"#page="+str(report["pdf_page_"+p]) for p in ("income","balance")]
    return Filing(ticker=ticker,name=name,identifier=lei,market="EU",unit="EUR",basis="IFRS",form="FY",
                  source="Annual report",links=links,latest=values[0],previous=values[1])


def build(base):
    folder = base / "regional-20261225"
    with (base/"Audit-2026-12-25"/"issuer-audit.csv").open(encoding="utf-8-sig",newline="") as handle:
        names={r[2]:(r[3],r[4]) for r in csv.reader(handle) if r[0]=="SemiDiff" and r[1] in ("JP","KR","EU")}
    records = [Document.model_validate(row) for part in ["index","disco","prior"]
               for row in read(folder/(part+".json")) if row["docTypeCode"] in ("120","160")]
    if any(d.withdrawalStatus!="0" or d.disclosureStatus!="0" for d in records):
        raise ValueError("Check EDINET disclosure status")
    output = []
    for ticker, (name, lei) in sorted(names.items()):
        if ticker.endswith(".T"):
            f = japan(folder,[d for d in records if d.secCode==ticker.split(".")[0]+"0"],name)
        elif ticker.endswith(".KS"):
            match, = [r for r in read(folder/"kr_index.json") if r["stock_code"]==ticker.split(".")[0]]
            f = korea(folder,match,name)
        elif ticker.endswith(".AS"):
            f = netherlands(base,ticker,name,lei)
        elif ticker.endswith(".DE"):
            f = germany(base,ticker,name,lei)
        else:
            continue
        output.append(f.model_dump(mode="json"))
    if len({r["ticker"] for r in output})!=23:
        raise ValueError("Incomplete regional release")
    return {"asOf":"2026-12-25","rows":output}


if __name__ == "__main__":
    target = Path(__file__).resolve().parents[2]/"src"/"engine"/"regional.2026-12.json"
    target.write_text(json.dumps(build(Path(sys.argv[1])),ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
