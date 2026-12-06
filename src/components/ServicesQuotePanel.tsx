import { EditableSectionText } from './StudioCanvas';
import React, { useMemo, useState } from 'react';
import { Calculator, Check, Code2, Copy, Cpu, Globe2, Mail, Workflow } from 'lucide-react';
import { STUDIO_CONFIG } from '../config/studioConfig';
import {
  buildInquiryBriefText,
  quoteLineLabel,
  calculateProjectQuote,
  ProjectQuoteInput,
} from '../engine/quoteEstimator';
import { pick4, StudioLang } from '../engine/studioTypes';

interface Props {
  lang: StudioLang;
  preselectedNote: string;
}

export const ServicesQuotePanel: React.FC<Props> = ({ lang, preselectedNote }) => {
  const [input, setInput] = useState<Omit<ProjectQuoteInput, 'usdToTwdRate'>>({
    serviceType: 'advisory_starter',
    complexity: 'starter',
    languageTier: 'single',
    paymentIntegration: false,
    urgentDelivery: false,
  });
  const [clientNotes, setClientNotes] = useState('');
  const [copiedBrief, setCopiedBrief] = useState(false);

  const effectiveNotes = clientNotes || preselectedNote;

  const estimate = useMemo(() => calculateProjectQuote(input), [input]);
  const briefText = useMemo(
    () => buildInquiryBriefText({ ...input, usdToTwdRate: 32.5 }, estimate, effectiveNotes, lang),
    [input, estimate, effectiveNotes, lang]
  );

  const mailtoHref = useMemo(() => {
    const subject = encodeURIComponent(
      pick4(
        lang,
        `[專案洽詢] ${STUDIO_CONFIG.brandZh} — 預算試算 NT$${estimate.minTwd.toLocaleString('en-US')}+`,
        `[Project Inquiry] ${STUDIO_CONFIG.brandEn} — Est. NT$${estimate.minTwd.toLocaleString('en-US')}+`,
        `[Demande de devis] ${STUDIO_CONFIG.brandEn}`,
        `[開発相談] ${STUDIO_CONFIG.brandEn}`
      )
    );
    const body = encodeURIComponent(briefText);
    return `mailto:${STUDIO_CONFIG.contactEmail}?subject=${subject}&body=${body}`;
  }, [lang, estimate.minTwd, briefText]);

  const copyBrief = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(briefText);
      setCopiedBrief(true);
      setTimeout(() => setCopiedBrief(false), 2000);
    } catch (err) {
      console.warn('Clipboard copy fallback:', err);
    }
  };

  const pillars = [
    {
      icon: Code2,
      code: '01',
      title: pick4(lang, '客製化網頁與系統開發', 'Custom Web & System Engineering', 'Développement web sur mesure', 'カスタムWeb・システム開発'),
      rate: pick4(lang,'起','From','À partir de','最低料金')+' NT$3,000 · US$95',
      desc: pick4(
        lang,
        '以 React、TypeScript 與 Cloudflare Edge 建置高速響應式官網、產品陳列頁、內部儀表板與無伺服器靜態系統，零昂貴主機月租。',
        'Fast, zero-bloat web apps, product storefronts, and client dashboards built with React, TypeScript, and Cloudflare Pages/Workers.',
        'Applications web rapides et vitrines sur mesure (React, TypeScript, Cloudflare Pages/Workers) sans frais serveur lourds.',
        'React・TypeScript・Cloudflare Edgeによる高速Webアプリ・自社サービスサイト構築。'
      ),
    },
    {
      icon: Globe2,
      code: '02',
      title: pick4(lang, '專業軟體與精算解決方案', 'Domain Software & Calculation Engines', 'Solutions logicielles et moteurs de calcul', '専門ソフトウェア・試算エンジン構築'),
      rate: pick4(lang,'起','From','À partir de','最低料金')+' NT$28,000 · US$860',
      desc: pick4(
        lang,
        '擅長將複雜法規、財務稅務、統計繪圖與工程公式封裝成 100% 瀏覽器端執行的精算工具，附完整自動化測試、多語系切換與白標 PDF／CSV 報表。',
        'Turn complex tax rules, financial ledgers, statistical plots, or engineering models into verified client-side software with unit tests and PDF/CSV reports.',
        'Transformation de règles fiscales, financières ou scientifiques complexes en logiciels fiables avec tests automatisés et exports PDF/CSV.',
        '税務・財務・統計・工学ロジックをユニットテスト完備のブラウザ完結型ソフトウェアへ実装。'
      ),
    },
    {
      icon: Workflow,
      code: '03',
      title: pick4(lang, '自動化工具與工作流建置', 'Automation Tools & Agent Workflows', 'Outils d’automatisation et workflows', '自動化ツール・ワークフロー構築'),
      rate: pick4(lang,'起','From','À partir de','最低料金')+' NT$12,000 · US$370',
      desc: pick4(
        lang,
        '建置 Python 資料整理與合規 API 排程管線、金流與授權碼自動發放 Worker、以及可串接 Claude／Cursor 的本機 MCP Server 工具。',
        'Python ingestion pipelines, compliant API automation, Lemon Squeezy / payment verification Workers, and local MCP Servers for coding agents.',
        'Pipelines Python, automatisation API conforme, Workers de validation de licences et serveurs MCP locaux.',
        'Pythonデータ収集管線、決済・ライセンス検証Worker、ローカルMCPサーバー構築。'
      ),
    },
  ];

  return (
    <section id="services" className="space-y-5 scroll-mt-20">
      <div className="border-b border-[#3D493F] pb-3">
        <span className="font-mono-spec text-[11px] uppercase tracking-widest text-[#D9B48A] font-semibold">
          {pick4(lang, '02 · 服務項目與透明報價', '02 · Services & Transparent Pricing', '02 · Services et Tarification', '02 · 提供サービス・料金目安')}
        </span>
        <h2 className="font-studio-serif text-xl sm:text-2xl font-bold text-[#F4F0E6] mt-0.5"><EditableSectionText field="heading">
          {pick4(
            lang,
            '客製開發服務與即時專案預算試算',
            'Custom Engineering Services & Scope Estimator',
            'Services sur mesure et estimateur de budget',
            '受託開発サービス・オンライン見積り試算'
          )}
        </EditableSectionText></h2>
      </div>

      {/* 3 Service Pillars (Hairline Grid) */}
      <div className="grid grid-cols-1 md:grid-cols-3 border-t border-l border-[#3D493F] bg-[#1C241F]">
        {pillars.map((p) => {
          const Icon = p.icon;
          return (
            <div key={p.code} className="p-5 border-r border-b border-[#3D493F] space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-mono-spec text-[11px] font-bold text-[#DBC39C]">
                  <Icon className="w-4 h-4" />
                  SERVICE {p.code}
                </span>
                <span className="font-mono-spec text-[11px] font-semibold text-[#D9B48A] tabular-nums">
                  {p.rate}
                </span>
              </div>
              <h3 className="font-studio-serif text-base font-bold text-[#F4F0E6]">{p.title}</h3>
              <p className="text-xs text-[#BEC5BB] leading-relaxed">{p.desc}</p>
            </div>
          );
        })}
      </div>

      {/* Interactive Scope & Quote Estimator */}
      <div className="grid grid-cols-1 lg:grid-cols-12 border border-[#3D493F] bg-[#1C241F]">
        <div className="lg:col-span-6 p-5 border-b lg:border-b-0 lg:border-r border-[#3D493F] space-y-4">
          <div className="flex items-center justify-between border-b border-[#222B24] pb-2.5">
            <h3 className="text-sm font-bold text-[#F4F0E6] inline-flex items-center gap-1.5">
              <Calculator className="w-4 h-4 text-[#DBC39C]" />
              {pick4(lang, '互動式專案報價試算（基礎服務 NT$3,000 起）', 'Interactive Scope Estimator (From NT$3,000)', 'Estimateur interactif (Dès NT$3,000)', 'インタラクティブ見積試算（NT$3,000〜）')}
            </h3>
            <span className="font-mono-spec text-[10.5px] text-[#BEC5BB]">TWD / USD</span>
          </div>

          <div>
            <label htmlFor="svc-type" className="block text-xs font-medium text-[#BEC5BB] mb-1">
              {pick4(lang, '服務類型', 'Service Category', 'Type de service', 'サービス種別')}
            </label>
            <select
              id="svc-type"
              value={input.serviceType}
              onChange={(e) =>
                setInput({ ...input, serviceType: e.target.value as ProjectQuoteInput['serviceType'] })
              }
              className="w-full border border-[#3D493F] bg-[#111714] px-3 py-2 text-xs text-[#F4F0E6]"
            >
              <option value="advisory_starter">
                {pick4(lang, '基礎開發與技術顧問評估（NT$3,000 起）', 'Starter Dev & Technical Advisory (from NT$3,000)', 'Conseil & dev de base (dès NT$3,000)', '基礎開発・技術顧問（NT$3,000〜）')}
              </option>
              <option value="custom_webapp">
                {pick4(lang, '客製化網頁與產品官網開發（NT$18,000 起）', 'Custom Web App & Storefront (from NT$18,000)', 'Site web et vitrine sur mesure (dès NT$18,000)', 'カスタムWeb・公式サイト開発（NT$18,000〜）')}
              </option>
              <option value="calculator_system">
                {pick4(lang, '專業軟體解決方案／精算系統（NT$28,000 起）', 'Specialized Calculator / Software System (from NT$28,000)', 'Logiciel métier / calculateur (dès NT$28,000)', '専門ソフトウェア・試算エンジン（NT$28,000〜）')}
              </option>
              <option value="automation_mcp">
                {pick4(lang, '自動化工具／API 管線／MCP Server（NT$12,000 起）', 'Automation Pipeline / API / MCP Server (from NT$12,000)', 'Automatisation / API / MCP (dès NT$12,000)', '自動化ツール・API・MCP開発（NT$12,000〜）')}
              </option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="svc-comp" className="block text-xs font-medium text-[#BEC5BB] mb-1">
                {pick4(lang, '專案規模與複雜度', 'Scope Complexity', 'Complexité', '規模・複雑度')}
              </label>
              <select
                id="svc-comp"
                value={input.complexity}
                onChange={(e) =>
                  setInput({ ...input, complexity: e.target.value as ProjectQuoteInput['complexity'] })
                }
                className="w-full border border-[#3D493F] bg-[#111714] px-2.5 py-2 text-xs"
              >
                <option value="starter">{pick4(lang, '精簡起步 MVP (1.0x)', 'Starter / MVP (1.0x)', 'Essentiel MVP', 'MVP 最小構成')}</option>
                <option value="standard">{pick4(lang, '標準商務版 (1.45x)', 'Standard Business (1.45x)', 'Standard Affaires', '標準ビジネス版')}</option>
                <option value="advanced">{pick4(lang, '進階客製整合 (2.1x)', 'Advanced Integration (2.1x)', 'Avancé', '高度カスタム統合')}</option>
              </select>
            </div>
            <div>
              <label htmlFor="svc-lang" className="block text-xs font-medium text-[#BEC5BB] mb-1">
                {pick4(lang, '語系支援需求', 'Language Support', 'Langues', '多言語対応')}
              </label>
              <select
                id="svc-lang"
                value={input.languageTier}
                onChange={(e) =>
                  setInput({ ...input, languageTier: e.target.value as ProjectQuoteInput['languageTier'] })
                }
                className="w-full border border-[#3D493F] bg-[#111714] px-2.5 py-2 text-xs"
              >
                <option value="single">{pick4(lang, '單一語系（繁中或英文）', 'Single Language', 'Une langue', '単一言語')}</option>
                <option value="bilingual">{pick4(lang, '中英雙語 (+NT$4,500)', 'Bilingual zh/EN (+NT$4,500)', 'Bilingue (+NT$4,500)', '日英/中英 2言語')}</option>
                <option value="quad_lang">{pick4(lang, '四語國際版 (+NT$9,000)', '4-Language (+NT$9,000)', '4 langues (+NT$9,000)', '4言語対応 (+NT$9,000)')}</option>
              </select>
            </div>
          </div>

          <div className="space-y-2 text-xs pt-1">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={input.paymentIntegration}
                onChange={(e) => setInput({ ...input, paymentIntegration: e.target.checked })}
                className="accent-[#DBC39C]"
              />
              {pick4(
                lang,
                '加購：線上刷卡金流／授權碼驗證串接（+NT$6,000）',
                'Add-on: Online payment gateway & license key verification (+NT$6,000)',
                'Option : Paiement en ligne et gestion de licences (+NT$6,000)',
                '追加：オンライン決済・ライセンス検証連携（+NT$6,000）'
              )}
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={input.urgentDelivery}
                onChange={(e) => setInput({ ...input, urgentDelivery: e.target.checked })}
                className="accent-[#DBC39C]"
              />
              {pick4(
                lang,
                '急件優先排程（縮短工期約 30%，費用 +25%）',
                'Priority expedited delivery (~30% faster turnaround, +25%)',
                'Livraison prioritaire accélérée (+25 %)',
                '特急優先スケジュール（+25%）'
              )}
            </label>
          </div>

          <div>
            <label htmlFor="svc-notes" className="block text-xs font-medium text-[#BEC5BB] mb-1">
              {pick4(lang, '簡述您的專案想法或參考產品（選填，直接帶入詢價信）', 'Brief project notes (optional, included in email draft)', 'Description rapide du besoin (facultatif)', 'ご相談内容のメモ（任意・メールに自動反映）')}
            </label>
            <textarea
              id="svc-notes"
              rows={2}
              value={effectiveNotes}
              onChange={(e) => setClientNotes(e.target.value)}
              placeholder={pick4(lang, '例如：想建置類似不動產精算局的試算頁，並串接線上刷卡…', 'e.g. Need an interactive calculator + Stripe/Lemon Squeezy checkout…', 'Ex. Calculateur interactif avec paiement en ligne…', '例：計算ツール付きサイトと決済連携を作りたい…')}
              className="w-full border border-[#3D493F] bg-[#111714] px-3 py-2 text-xs"
            />
          </div>
        </div>

        {/* Estimate Verdict & Action */}
        <div className="lg:col-span-6 p-5 bg-[#111714]/60 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono-spec tabular-nums">
              <div className="p-4 border border-[#DBC39C]/45 bg-[#2D392F]">
                <span className="text-[10px] uppercase tracking-wider text-[#DBC39C] block">
                  {pick4(lang, '預估專案報價區間 (NT$)', 'Estimated Quote Range (NT$)', 'Fourchette estimée (NT$)', '概算見積レンジ (NT$)')}
                </span>
                <span className="font-studio-serif text-xl sm:text-2xl font-bold text-[#F4F0E6] block mt-0.5">
                  NT${estimate.minTwd.toLocaleString('en-US')} – {estimate.maxTwd.toLocaleString('en-US')}
                </span>
                <span className="text-[11px] text-[#BEC5BB] block">
                  ≈ US${estimate.minUsd.toLocaleString('en-US')} – US${estimate.maxUsd.toLocaleString('en-US')}
                </span>
              </div>
              <div className="p-4 border border-[#3D493F] bg-[#1C241F]">
                <span className="text-[10px] uppercase tracking-wider text-[#BEC5BB] block">
                  {pick4(lang, '預估工期與分期付款', 'Timeline & Milestones', 'Délai et paiement', '想定工期・支払区分')}
                </span>
                <span className="font-studio-serif text-xl sm:text-2xl font-bold text-[#F4F0E6] block mt-0.5">
                  {estimate.estimatedDaysMin}–{estimate.estimatedDaysMax} {pick4(lang, '工作天', 'days', 'jours', '営業日')}
                </span>
                <span className="text-[11px] text-[#BEC5BB] block">
                  {pick4(
                    lang,
                    `訂金 40% (NT$${estimate.deposit40MinTwd.toLocaleString('en-US')}) · 驗收 60%`,
                    `40% deposit (NT$${estimate.deposit40MinTwd.toLocaleString('en-US')}) · 60% delivery`,
                    `Acompte 40 % · Solde livraison 60 %`,
                    `着手金40%・検収後60%`
                  )}
                </span>
              </div>
            </div>

            <div className="border border-[#3D493F] bg-[#1C241F] divide-y divide-[#222B24] text-xs font-mono-spec tabular-nums">
              {estimate.lineItems.map((item) => (
                <div key={item.id} className="px-3.5 py-2 flex items-center justify-between gap-2">
                  <span className="font-sans text-[#F4F0E6]">{quoteLineLabel(item,lang)}</span>
                  <span className="font-semibold text-[#DBC39C] whitespace-nowrap">
                    NT${item.amountTwd.toLocaleString('en-US')}
                  </span>
                </div>
              ))}
            </div>

            <div className="p-3 border border-[#3D493F] bg-[#1C241F] text-[11.5px] text-[#BEC5BB] flex items-start gap-2">
              <Cpu className="w-4 h-4 text-[#D9B48A] shrink-0 mt-0.5" />
              <span>
                {pick4(
                  lang,
                  '實際報價依需求規格書確認為準；付款支援線上刷卡或銀行匯款，開工前書面確認範圍與交付時程，無隱藏維護費。',
                  'Final quote confirmed in writing after scope review. Payable via online credit card or bank transfer with no hidden maintenance fees.',
                  'Devis définitif confirmé par écrit après cadrage. Paiement par carte en ligne ou virement bancaire.',
                  '正式見積は要件確認後に書面提示します。オンラインカード決済・銀行振込に対応。'
                )}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <a
              href={mailtoHref}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-[#DBC39C] text-[#142018] text-xs font-semibold hover:bg-[#E8D8BC] transition-colors"
            >
              <Mail className="w-4 h-4" />
              {pick4(lang, '帶入報價單寄信洽詢', 'Email This Quote Brief', 'Envoyer cette demande par courriel', '見積内容でメール相談')}
            </a>
            <button
              type="button"
              onClick={() => void copyBrief()}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 border border-[#DBC39C] bg-[#1C241F] text-[#DBC39C] text-xs font-semibold hover:bg-[#2D392F] cursor-pointer"
            >
              {copiedBrief ? <Check className="w-4 h-4 text-[#AED2B6]" /> : <Copy className="w-4 h-4" />}
              {copiedBrief
                ? pick4(lang, '已複製需求單', 'Brief Copied', 'Copié', 'コピー済')
                : pick4(lang, '複製需求單文字', 'Copy Brief', 'Copier', 'テキストコピー')}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
