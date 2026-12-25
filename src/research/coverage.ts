import {coverage} from '../engine/research';
import type {Pulse} from '../engine/radarPulse';
import {t,bio,el} from './edition';

export function coverageNote(data:Pulse){
  const v=coverage(data,bio);
  const scope=el('details','','scope-note');
  const labels={US:t('US','美國'),TW:t('Taiwan','台灣'),EU:t('Europe','歐洲'),JP:t('Japan','日本'),KR:t('South Korea','韓國')};
  scope.append(el('summary',t(v.count+' of '+v.total+' companies have public profiles',
    '追蹤名單 '+v.total+' 家，已公開 '+v.count+' 家企業頁')));
  const overlap=v.shared?t(' · '+v.shared+' in both sources',' · 重複 '+v.shared+' 家'):'';
  scope.append(el('p',t(v.filers+' SEC filers · '+v.taiwan+' Taiwan monthly sales disclosures',
    'SEC 申報 '+v.filers+' 家 · 台股月營收 '+v.taiwan+' 家')+overlap));
  if(v.classified){
    const list=el('dl');
    for(const m of v.markets){
      const pair=el('div');
      pair.append(el('dt',labels[m.group]),el('dd',m.shown+' / '+m.total));
      list.append(pair);
    }
    scope.append(list,el('p',t('Profiles / watchlist by listing market. A company with two listings counts once. Profiles can include sales alone.',
      '各上市市場的公開頁數／追蹤家數。跨市場掛牌只計一次，部分企業只有月營收。')));
  }
  scope.append(el('p',t('Companies without a verified SEC or Taiwan feed stay off the public list. Coverage varies by measure.',
    '尚未接上可驗證 SEC 或台股資料的公司暫不列入公開目錄。各指標另依資料完整度顯示。')));
  return scope;
}
