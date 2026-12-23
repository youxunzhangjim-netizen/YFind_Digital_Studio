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
}

export const ServicesQuotePanel: React.FC<Props> = ({ lang }) => {
  const [input, setInput] = useState<Omit<ProjectQuoteInput, 'usdToTwdRate'>>({
    serviceType: 'advisory_starter',
    complexity: 'starter',
    languageTier: 'single',
    paymentIntegration: false,
    urgentDelivery: false,
  });
  const [clientNotes, setClientNotes] = useState('');
  const [copiedBrief, setCopiedBrief] = useState(false);



  const estimate = useMemo(() => calculateProjectQuote(input), [input]);
  const briefText = useMemo(
    () => buildInquiryBriefText({ ...input, usdToTwdRate: 32.5 }, estimate, clientNotes, lang),
    [input, estimate, clientNotes, lang]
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
      title: pick4(lang, "技術諮詢與網站開發", "Technical advice and web development", "Conseil et développement web", "技術相談とウェブ開発"),
      rate: pick4(lang, "諮詢 NT$3,000 起，網站 NT$18,000 起", "Consulting from NT$3,000 · Websites from NT$18,000", "Conseil dès 3 000 NT$ · Site dès 18 000 NT$", "相談 NT$3,000〜、サイト制作 NT$18,000〜"),
      desc: pick4(lang, "可以帶著現有網站來討論要改哪裡。不管是公司官網、產品頁或內部看報表的頁面，都可以先談需要哪些功能。", "Bring your current site if you have one. We can look at what needs fixing or plan a new product page, company site or internal dashboard.", "Si vous avez déjà un site, regardons ce qui vous gêne. Je peux aussi réaliser une page produit, un site vitrine ou un tableau de bord interne.", "今あるサイトの改修から、会社案内、商品ページ、社内の集計画面の新規制作までご相談いただけます。"),
    },
    {
      icon: Globe2,
      code: '02',
      title: pick4(lang, '試算工具與報表', 'Calculators and reports', 'Outils de calcul et rapports', '計算ツールとレポート'),
      rate: pick4(lang, 'NT$28,000 起 · US$860', 'From NT$28,000 · US$860', 'Dès NT$28,000 · US$860', 'NT$28,000〜 · US$860'),
      desc: pick4(lang, "如果每次都得複製同一份試算表、重填公式，我可以把它做成網頁。計算在瀏覽器裡完成，報表可加上公司抬頭，匯出 PDF 或 CSV。", "If you keep copying the same spreadsheet, I can turn it into a web calculator. It runs in the browser and can export a PDF or CSV with your company name.", "Si vous recopiez toujours le même tableur, je peux en faire un calculateur en ligne. Les calculs se font dans le navigateur. Les rapports PDF ou CSV peuvent porter le nom de votre entreprise.", "毎回同じ表をコピーして計算しているなら、ブラウザで使える計算ツールにできます。社名入りのPDFやCSVも出力できます。"),
    },
    {
      icon: Workflow,
      code: '03',
      title: pick4(lang, '資料整理與流程自動化', 'Data processing and automation', 'Traitement de données et automatisation', 'データ整理と作業の自動化'),
      rate: pick4(lang, 'NT$12,000 起 · US$370', 'From NT$12,000 · US$370', 'Dès NT$12,000 · US$370', 'NT$12,000〜 · US$370'),
      desc: pick4(lang, "每週要從幾個網站下載資料再合併成一張表？我可以依照各站的使用規定排程更新，也能串接付款通知，在確認收款後寄出授權碼。", "If you spend Fridays merging downloads into a report, I can schedule that work within each source’s usage limits. I can also set up license emails that go out after payment is confirmed.", "Vous rassemblez chaque semaine des données de plusieurs sites ? Je peux automatiser ce rapport dans le respect des règles de chaque source, ou programmer l’envoi des clés de licence après confirmation du paiement.", "複数のサイトから毎週データを集めて一つの表にする作業を、各サイトの利用条件に沿って自動化できます。入金確認後にライセンスキーを送る仕組みも作れます。"),
    },
  ];

  return (
    <section id="services" className="space-y-5 scroll-mt-20">
      <div className="border-b border-[#3D493F] pb-3">
        <span className="font-mono-spec text-[11px] uppercase tracking-widest text-[#D9B48A] font-semibold">
          {pick4(lang, '02 · 服務與費用', '02 · Services and prices', '02 · Services et tarifs', '02 · サービスと料金')}
        </span>
        <h2 className="font-studio-serif text-xl sm:text-2xl font-bold text-[#F4F0E6] mt-0.5"><EditableSectionText field="heading">
          {pick4(
            lang,
            '你想做什麼？',
            'What would you like to build?',
            'Quel est votre projet ?',
            'どんなものを作りたいですか？'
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
              {pick4(lang, '先估費用和工期（NT$3,000 起）', 'Estimate cost and timing (from NT$3,000)', 'Estimer le coût et le délai (dès NT$3,000)', '費用と日数の目安（NT$3,000〜）')}
            </h3>
            <span className="font-mono-spec text-[10.5px] text-[#BEC5BB]">TWD / USD</span>
          </div>

          <div>
            <label htmlFor="svc-type" className="block text-xs font-medium text-[#BEC5BB] mb-1">
              {pick4(lang, '服務項目', 'Service', 'Prestation', 'ご希望のサービス')}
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
                {pick4(lang, '技術諮詢與小型開發（NT$3,000 起）', 'Technical advice and small projects (from NT$3,000)', 'Conseil et petits travaux de développement (dès NT$3,000)', '技術相談・小規模開発（NT$3,000〜）')}
              </option>
              <option value="custom_webapp">
                {pick4(lang, '網站與網頁應用程式（NT$18,000 起）', 'Websites and web apps (from NT$18,000)', 'Sites et applications web (dès NT$18,000)', 'ウェブサイト・ウェブアプリ（NT$18,000〜）')}
              </option>
              <option value="calculator_system">
                {pick4(lang, '專用軟體與試算工具（NT$28,000 起）', 'Custom software and calculators (from NT$28,000)', 'Logiciels métier et outils de calcul (dès NT$28,000)', '業務ソフト・計算ツール（NT$28,000〜）')}
              </option>
              <option value="automation_mcp">
                {pick4(lang, '流程自動化、API 或 MCP 串接（NT$12,000 起）', 'Automation, APIs and MCP servers (from NT$12,000)', 'Automatisation, API et serveurs MCP (dès NT$12,000)', '自動化・API連携・MCPサーバー（NT$12,000〜）')}
              </option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="svc-comp" className="block text-xs font-medium text-[#BEC5BB] mb-1">
                {pick4(lang, '開發規模', 'Project scope', 'Ampleur du projet', '開発規模')}
              </label>
              <select
                id="svc-comp"
                value={input.complexity}
                onChange={(e) =>
                  setInput({ ...input, complexity: e.target.value as ProjectQuoteInput['complexity'] })
                }
                className="w-full border border-[#3D493F] bg-[#111714] px-2.5 py-2 text-xs"
              >
                <option value="starter">{pick4(lang, '基本功能 (1.0x)', 'Essentials (1.0x)', 'Fonctions de base (1.0x)', '基本機能 (1.0x)')}</option>
                <option value="standard">{pick4(lang, '標準功能 (1.45x)', 'Standard (1.45x)', 'Standard (1.45x)', '標準機能 (1.45x)')}</option>
                <option value="advanced">{pick4(lang, '進階整合 (2.1x)', 'Advanced integration (2.1x)', 'Intégration avancée (2.1x)', '高度な連携 (2.1x)')}</option>
              </select>
            </div>
            <div>
              <label htmlFor="svc-lang" className="block text-xs font-medium text-[#BEC5BB] mb-1">
                {pick4(lang, '介面語言', 'Interface languages', 'Langues de l’interface', '画面の言語')}
              </label>
              <select
                id="svc-lang"
                value={input.languageTier}
                onChange={(e) =>
                  setInput({ ...input, languageTier: e.target.value as ProjectQuoteInput['languageTier'] })
                }
                className="w-full border border-[#3D493F] bg-[#111714] px-2.5 py-2 text-xs"
              >
                <option value="single">{pick4(lang, '單一語言（繁中或英文）', 'One language', 'Une langue', '1言語')}</option>
                <option value="bilingual">{pick4(lang, '中英雙語 (+NT$4,500)', 'Chinese and English (+NT$4,500)', 'Chinois et anglais (+NT$4,500)', '中英・日英の2言語 (+NT$4,500)')}</option>
                <option value="quad_lang">{pick4(lang, '中英法日四語 (+NT$9,000)', 'Four languages (+NT$9,000)', 'Quatre langues (+NT$9,000)', '日中英仏の4言語 (+NT$9,000)')}</option>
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
                '串接線上刷卡與授權碼驗證（+NT$6,000）',
                'Add card payments and license key checks (+NT$6,000)',
                'Ajouter le paiement par carte et la vérification des clés de licence (+NT$6,000)',
                'カード決済とライセンスキー認証を追加（+NT$6,000）'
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
                '優先排程（工期約縮短 30%，費用 +25%）',
                'Rush delivery (about 30% less time, +25% fee)',
                'Délai réduit d’environ 30 % (+25 % sur le prix)',
                'お急ぎの場合（期間を約30%短縮、料金は+25%）'
              )}
            </label>
          </div>

          <div>
            <label htmlFor="svc-notes" className="block text-xs font-medium text-[#BEC5BB] mb-1">
              {pick4(lang, '需求或參考網站（選填，會放進詢價信）', 'Project details (optional, included in the email)', 'Décrivez votre projet (facultatif, inclus dans le courriel)', 'ご相談内容（任意、メールに記載されます）')}
            </label>
            <textarea
              id="svc-notes"
              rows={2}
              value={clientNotes}
              onChange={(e) => setClientNotes(e.target.value)}
              placeholder={pick4(lang, '想做一個房屋稅費試算頁，讓客戶算完就能刷卡付款。', 'I’d like a property tax calculator where clients can pay by card after seeing the result.', 'Je voudrais un simulateur de taxes immobilières qui permette de payer par carte après le calcul.', '不動産の税額を試算した後、そのままカードで支払えるページを作りたいです。')}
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
                  {pick4(lang, '預估費用 (NT$)', 'Estimated cost (NT$)', 'Coût estimé (NT$)', '概算費用 (NT$)')}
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
                  {pick4(lang, '預估工期與付款', 'Timing and payment', 'Délai et paiement', '日数とお支払い')}
                </span>
                <span className="font-studio-serif text-xl sm:text-2xl font-bold text-[#F4F0E6] block mt-0.5">
                  {estimate.estimatedDaysMin}–{estimate.estimatedDaysMax} {pick4(lang, '工作天', 'business days', 'jours ouvrés', '営業日')}
                </span>
                <span className="text-[11px] text-[#BEC5BB] block">
                  {pick4(
                    lang,
                    `訂金 40%（NT$${estimate.deposit40MinTwd.toLocaleString('en-US')}）· 驗收後付 60%`,
                    `40% deposit (NT$${estimate.deposit40MinTwd.toLocaleString('en-US')}) · 60% delivery`,
                    `40 % à la commande · 60 % à la livraison`,
                    `着手時に40%・検収後に60%`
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
                  '這是初步估算。開工前，我們會和你書面確認工作範圍、交期和正式報價。若有維護費也會先列明。能否刷卡或匯款，請以正式報價為準。',
                  'This is an estimate. Before work starts, we’ll agree on the scope, delivery date and price in writing. The quote will list any maintenance fees and confirm whether you can pay by card or bank transfer.',
                  'Il s’agit d’une estimation. Avant de commencer, nous confirmerons par écrit les travaux prévus, le délai et le prix. Le devis précisera les éventuels frais de maintenance et les moyens de paiement disponibles, par carte ou virement.',
                  'ここでの金額は目安です。着手前に作業範囲、納期、正式な金額を書面で確認します。保守費用がかかる場合は見積書に明記します。カード決済や銀行振込の可否も見積書でご確認ください。'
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
              {pick4(lang, '開啟詢價信草稿', 'Open email draft', 'Préparer le courriel', '見積もり依頼のメールを作成')}
            </a>
            <button
              type="button"
              onClick={() => void copyBrief()}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 border border-[#DBC39C] bg-[#1C241F] text-[#DBC39C] text-xs font-semibold hover:bg-[#2D392F] cursor-pointer"
            >
              {copiedBrief ? <Check className="w-4 h-4 text-[#AED2B6]" /> : <Copy className="w-4 h-4" />}
              {copiedBrief
                ? pick4(lang, '已複製詢價內容', 'Inquiry copied', 'Demande copiée', 'コピーしました')
                : pick4(lang, '複製詢價內容', 'Copy inquiry', 'Copier la demande', '依頼内容をコピー')}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
