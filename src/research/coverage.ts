import {reviewedOn,bioReports} from '../engine/evidence';
import {regional} from '../engine/regional';
import {coverage} from '../engine/research';
import type {Pulse} from '../engine/radarPulse';
import {t,bio,el,link,href} from './edition';

export const marketLabels={US:t('US','美國'),TW:t('Taiwan','台灣'),EU:t('Europe','歐洲'),JP:t('Japan','日本'),KR:t('South Korea','韓國')};
export function coverageNote(data:Pulse){
  const v=coverage(data,bio);
  const scope=el('details','','scope-note');

  scope.append(el('summary',t(v.count+' of '+v.total+' companies have public profiles',
    '追蹤名單 '+v.total+' 家，已公開 '+v.count+' 家企業頁')));
  const overlap=v.shared?t(' · '+v.shared+' in both sources',' · 重複 '+v.shared+' 家'):'';
  scope.append(el('p',t(v.filers+' SEC filers · '+v.taiwan+' Taiwan monthly sales disclosures',
    'SEC 申報 '+v.filers+' 家 · 台股月營收 '+v.taiwan+' 家')+overlap));
  if(v.classified){
    const list=el('dl');
    for(const m of v.markets){
      const pair=el('div');
      const title=el('dt');
      if(m.shown)title.append(link(marketLabels[m.group],href('companies')+'&listing='+m.group));
      else title.textContent=marketLabels[m.group];
      pair.append(title,el('dd',m.shown+' / '+m.total));
      list.append(pair);
    }
    scope.append(list,el('p',t('Profiles / watchlist by market. Dual listings count once. Figures vary by filing.',
      '各市場的研究頁數／追蹤家數。跨市場掛牌只計一次，各項數據依申報內容而異。')));
  }
  if(v.historical)scope.append(el('p',t(v.historical+' US profiles show historical filings only. They are excluded from current comparisons.',
    '其中 '+v.historical+' 家美國企業僅供歷史查詢，不納入近期異動及同業比較。')));
  if(!bio)scope.append(el('p',t(v.regional+' additional profiles use Japanese and Korean filings and European annual reports. Reviewed '+regional.asOf+'. The revenue history can include later local filings.',
    '另有 '+v.regional+' 家來自日本與韓國申報、歐洲年報。這批資料於 '+regional.asOf+' 覆核，歷期營收另列後續取得的申報。')));
  if(bio)scope.append(el('p',t(bioReports.length+' Japanese, Korean and European statements reviewed '+reviewedOn+'. Local statements and SEC filings can cover the same issuer.',
    '日、韓、歐洲共 '+bioReports.length+' 份財報於 '+reviewedOn+' 覆核。同一家公司可能同時有當地及 SEC 申報。')));
  return scope;
}
