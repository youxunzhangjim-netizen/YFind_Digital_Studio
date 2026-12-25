"""TWSE / TPEx industrial issuers. Financial statements are cumulative, in NT$ thousands."""
import calendar
from datetime import date
from decimal import Decimal
from pydantic import AliasChoices, BaseModel, Field, TypeAdapter

BASES = {
    "TWSE": "https://openapi.twse.com.tw/v1/opendata/t187ap{}_L_ci",
    "TPEx": "https://www.tpex.org.tw/openapi/v1/mopsfin_t187ap{}_O_ci",
}


class Statement(BaseModel):
    issued: str = Field(validation_alias=AliasChoices("出表日期","Date"), pattern=r"^\d{7}$")
    year: int = Field(validation_alias=AliasChoices("年度","Year"), ge=100, le=200)
    quarter: int = Field(validation_alias=AliasChoices("季別","Season"), ge=1, le=4)
    code: str = Field(validation_alias=AliasChoices("公司代號","SecuritiesCompanyCode"), pattern=r"^\d{4}$")


def amount(row, key):
    value = row.get(key)
    if value in (None, "", "-", "--"):
        return None
    n = TypeAdapter(Decimal).validate_python(value)
    if not n.is_finite() or n != int(n) or abs(n) >= 2**53:
        raise ValueError("Unexpected Taiwan amount")
    return int(n)


def collect(codes, today, fetch):
    out = {}
    for market, template in BASES.items():
        for part in ("06","07"):
            for row in TypeAdapter(list[dict]).validate_json(fetch(template.format(part))):
                if row.get("公司代號",row.get("SecuritiesCompanyCode")) not in codes:
                    continue
                r = Statement.model_validate(row)
                stamp = date(int(r.issued[:3])+1911, int(r.issued[3:5]), int(r.issued[5:]))
                year, month = r.year+1911, r.quarter*3
                end = date(year, month, calendar.monthrange(year, month)[1])
                if not end <= stamp <= today:
                    raise ValueError("Invalid Taiwan statement date")
                identity = dict(code=r.code, market=market, end=str(end), issued=str(stamp))
                target = out.setdefault(r.code, identity.copy())
                if any(target[k]!=v for k,v in identity.items()):
                    raise ValueError("Mismatched Taiwan statements")
                keys = ({"sales":"營業收入","gross":"營業毛利（毛損）淨額","operating":"營業利益（損失）","net":"本期淨利（淨損）"}
                        if part=="06" else {"assets":"資產總計","liabilities":"負債總計","equity":"權益總計"})
                if target.keys() & keys.keys():
                    raise ValueError("Duplicate statement")
                target.update({k:amount(row,label) for k,label in keys.items()})
    if set(out)!=set(codes) or any("sales" not in r or "assets" not in r for r in out.values()):
        raise ValueError("Incomplete Taiwan release")
    for r in out.values():
        if all(r[k] is not None for k in ("assets","liabilities","equity")):
            if abs(r["assets"]-r["liabilities"]-r["equity"]) > 1:
                raise ValueError("Unbalanced Taiwan statement")
    return {"asOf":min(r["issued"] for r in out.values()),"rows":[out[k] for k in sorted(out)]}
