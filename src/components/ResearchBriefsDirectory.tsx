import { ArrowUpRight } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { STUDIO_CONFIG } from '../config/studioConfig';
import { pick4, type StudioLang } from '../engine/studioTypes';

const ENV = (import.meta as ImportMeta & { env?: Record<string, string | undefined> }).env ?? {};

interface ResearchBriefItem {
  id: string;
  zh: string;
  title: string;
  previewPath: string;
  subscribeUrl: string;
  cadence: { zh: string; en: string; fr: string; ja: string };
  summary: { zh: string; en: string; fr: string; ja: string };
  sources: string;
}

const RESEARCH_BRIEFS: readonly ResearchBriefItem[] = [
  {
    id: 'biotech-diff-radar',
    zh: '生技臨床與 SEC 差異雷達',
    title: 'Biotech Diff Radar',
    previewPath: '/research/biotech-diff-radar.html',
    subscribeUrl:
      ENV.VITE_URL_BIOTECH_SUBSCRIBE ||
      `mailto:${STUDIO_CONFIG.contactEmail}?subject=${encodeURIComponent('[訂閱試閱] Biotech Diff Radar 週報')}`,
    cadence: {
      zh: '24 個月 · 研究登錄',
      en: '24 months · Study registrations',
      fr: '24 mois · Études enregistrées',
      ja: '24か月・研究登録',
    },
    summary: {
      zh: '按研究地點比較各地每月新公開的登錄，切換介入性研究，查閱企業揭露的歷史案例。',
      en: 'Compare monthly first postings by study location, filter interventional studies and review historical disclosures.',
      fr: 'Comparez les nouvelles études par pays, filtrez les études interventionnelles et consultez les déclarations passées.',
      ja: '研究実施地別の新規公開件数を比較し、介入研究や過去の企業開示を確認できます。',
    },
    sources: 'ClinicalTrials.gov v2 · SEC EDGAR · openFDA · Federal Register',
  },
  {
    id: 'semidiff-radar',
    zh: '半導體供應鏈與庫存雷達',
    title: 'SemiDiff Radar',
    previewPath: '/research/semidiff-radar.html',
    subscribeUrl:
      ENV.VITE_URL_SEMIDIFF_SUBSCRIBE ||
      `mailto:${STUDIO_CONFIG.contactEmail}?subject=${encodeURIComponent('[訂閱試閱] SemiDiff Radar 週報')}`,
    cadence: {
      zh: '24 個月 · 美國與歐盟',
      en: '24 months · US and EU trade',
      fr: '24 mois · États-Unis et UE',
      ja: '24か月・米国とEUの貿易',
    },
    summary: {
      zh: '美國和歐盟的晶片與製造設備賣到哪裡、從哪裡進口？按貿易夥伴查看金額、占比與增減幅度。',
      en: 'Trace US and EU trade in chips and manufacturing equipment. Compare imports, exports and shares by partner.',
      fr: 'Suivez les flux de puces et de machines aux États-Unis et dans l’UE. Comparez les montants et les parts par partenaire.',
      ja: '米国とEUの半導体製造装置・集積回路の輸出入額やシェアを相手別に比較できます。',
    },
    sources: 'U.S. Census · Eurostat Comext · SEC EDGAR',
  },
];

export function ResearchBriefsDirectory({ lang }: { lang: StudioLang }) {
  const section = useRef<HTMLElement>(null);
  useEffect(() => {
    if (location.hash === '#research') section.current?.scrollIntoView();
  }, []);

  return (
    <section id="research" ref={section} aria-labelledby="research-heading" className="mt-14 scroll-mt-24">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <h2 id="research-heading" className="font-studio-serif text-2xl text-[#F4F0E6]">
          {pick4(
            lang,
            '各國產業走勢與研究週報',
            'Research radars and weekly briefs',
            'Veilles sectorielles et synthèses hebdomadaires',
            '産業リサーチレーダーと週次レポート'
          )}
        </h2>
        <p className="text-xs text-[#BEC5BB]">
          {pick4(
            lang,
            '公開官方資料整理與編輯覆核草稿，非投資或醫療建議。',
            'Public data for research. No investment or medical advice.',
            'Notes de veille issues de sources publiques à titre informatif, sans conseil financier ni médical.',
            '公的開示資料に基づく調査用メモであり、投資助言や医療助言ではありません。'
          )}
        </p>
      </div>

      <ul className="mt-4 grid grid-cols-1 gap-x-10 md:grid-cols-2">
        {RESEARCH_BRIEFS.map((item) => {
          const isExternalSub = item.subscribeUrl.startsWith('https://');
          return (
            <li key={item.id} className="border-t border-[#3D493F] py-5 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <p className="font-mono-spec text-[11px] uppercase tracking-wider text-[#D9B48A]">
                  {pick4(lang, item.cadence.zh, item.cadence.en, item.cadence.fr, item.cadence.ja)}
                </p>
                <h3 className="font-studio-serif text-lg text-[#F4F0E6] flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                  {lang.startsWith('zh') && <span>{pick4(lang, item.zh, item.title, item.title, item.title)}</span>}
                  <span lang="en" className={lang.startsWith('zh') ? 'text-sm text-[#BEC5BB]' : ''}>
                    {item.title}
                  </span>
                </h3>
                <p className="text-sm leading-relaxed text-[#BEC5BB]">
                  {pick4(lang, item.summary.zh, item.summary.en, item.summary.fr, item.summary.ja)}
                </p>
                <p className="font-mono-spec text-[11px] text-[#BEC5BB]">{item.sources}</p>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href={item.previewPath}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#DBC39C] text-[#142018] text-xs font-semibold hover:bg-[#E8D8BC] transition-colors"
                >
                  {pick4(lang, '查看各國走勢', 'Compare markets', 'Comparer les marchés', '国別の推移を見る')}
                  <ArrowUpRight size={14} aria-hidden="true" />
                </a>
                <a
                  href={item.subscribeUrl}
                  target={isExternalSub ? '_blank' : undefined}
                  rel={isExternalSub ? 'noopener noreferrer' : undefined}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#3D493F] text-[#F4F0E6] text-xs font-semibold hover:border-[#DBC39C] hover:text-[#DBC39C] transition-colors"
                >
                  {pick4(lang, '訂閱 / 索取試閱', 'Subscribe or request sample', 'S’abonner / demander un essai', '購読・サンプル請求')}
                  <ArrowUpRight size={14} aria-hidden="true" />
                </a>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
