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
    scope.append(list,el('p',t('Profiles / watchlist by listing market. A company with two listings counts once. Profiles can include sales alone.',
      '各上市市場的公開頁數／追蹤家數。跨市場掛牌只計一次，部分企業只有月營收。')));
  }
  if(!bio)scope.append(el('p',t(v.regional+' additional profiles use Japanese and Korean filings and European annual reports. Reviewed '+regional.asOf+'. These snapshots are separate from daily SEC updates.',
    '另有 '+v.regional+' 家來自日本與韓國申報、歐洲年報。這批資料於 '+regional.asOf+' 覆核，未納入每日 SEC 更新。')));
  if(bio)scope.append(el('p',t('Companies without a verified SEC or Taiwan feed stay off the public list. Coverage varies by measure.',
    '尚未接上可驗證 SEC 或台股資料的公司暫不列入公開目錄。各指標另依資料完整度顯示。')));
  return scope;
}
