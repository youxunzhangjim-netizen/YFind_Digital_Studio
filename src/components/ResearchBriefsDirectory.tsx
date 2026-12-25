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
    zh: '生技財報與臨床研究',
    title: 'BioDiff Radar',
    previewPath: '/research/biotech-diff-radar.html',
    subscribeUrl:
      ENV.VITE_URL_BIOTECH_SUBSCRIBE ||
      `mailto:${STUDIO_CONFIG.contactEmail}?subject=${encodeURIComponent('[訂閱試閱] BioDiff Radar 週報')}`,
    cadence: {
      zh: '生技 · 財報與臨床登錄',
      en: 'Biotech · Financials and trials',
      fr: 'Biotech · Finances et essais',
      ja: 'バイオ・財務と臨床試験',
    },
    summary: {
      zh: '公司手上的現金，照最近的速度還能用幾個月？查完財報，再看試驗是改了招募狀態，還是把日期往後移。',
      en: 'How long would cash last at the recent rate of use? Check R&D spending, trial updates and regulatory records for each company.',
      fr: 'Comparez la trésorerie et les dépenses de R&D de chaque entreprise avec les avancées des essais et les décisions réglementaires.',
      ja: '直近の資金消費ペースで手元資金が何か月分あるかを確認し、研究開発費や臨床試験の進捗、規制当局の記録と照らし合わせます。',
    },
    sources: 'SEC EDGAR · ClinicalTrials.gov · openFDA · EMA',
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
      zh: '半導體 · 財報與貿易流向',
      en: 'Semiconductors · Financials and trade',
      fr: 'Semi-conducteurs · Finances et commerce',
      ja: '半導体・財務と貿易',
    },
    summary: {
      zh: '存貨漲得比營收快，跟去年哪一季比？點開數字查原始財報，也能看美國和歐盟的晶片賣到哪裡。',
      en: 'Where is inventory growing faster than sales? Check filings and monthly sales in Taiwan, then trace chip and equipment trade across the US and EU.',
      fr: 'Comparez les stocks et les ventes par entreprise, les revenus mensuels à Taïwan et les échanges de puces et de machines aux États-Unis et dans l’UE.',
      ja: '売上を上回るペースで在庫が増えた企業を調べ、台湾の月次売上高や米国・EUの半導体と装置の貿易動向を確認できます。',
    },
    sources: 'SEC EDGAR · TWSE · TPEx · U.S. Census · Eurostat',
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
            '企業研究與產業趨勢',
            'Company research and industry trends',
            'Entreprises et tendances sectorielles',
            '企業研究と業界動向'
          )}
        </h2>
        <p className="text-xs text-[#BEC5BB]">
          {pick4(
            lang,
            '依公開資料整理，僅供研究，不提供投資或醫療建議。',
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
                  {pick4(lang, '看這次改了什麼', 'Explore changes', 'Voir les évolutions', '最近の変化を見る')}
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
