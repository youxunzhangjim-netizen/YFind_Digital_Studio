import {pick4,type StudioLang} from './studioTypes';
import { z } from 'zod';

/**
 * Pure, framework-agnostic Project Quote & Scope Estimator
 * for YFind Digital Studio (又尋數位工作室).
 * Baseline advisory & starter development starts at NT$3,000.
 * Zero React or DOM imports.
 */
export const ProjectQuoteInputSchema = z.object({
  serviceType: z
    .enum(['advisory_starter', 'custom_webapp', 'calculator_system', 'automation_mcp'])
    .default('advisory_starter'),
  complexity: z.enum(['starter', 'standard', 'advanced']).default('starter'),
  languageTier: z.enum(['single', 'bilingual', 'quad_lang']).default('single'),
  paymentIntegration: z.boolean().default(false),
  urgentDelivery: z.boolean().default(false),
  usdToTwdRate: z.number().min(20).max(50).default(32.5),
});

export type ProjectQuoteInput = z.infer<typeof ProjectQuoteInputSchema>;

export interface ProjectQuoteEstimate {
  minTwd: number;
  maxTwd: number;
  minUsd: number;
  maxUsd: number;
  deposit40MinTwd: number;
  delivery60MinTwd: number;
  estimatedDaysMin: number;
  estimatedDaysMax: number;
  lineItems: Array<{
    id: string;
    labelZh: string;
    labelEn: string;
    amountTwd: number;
  }>;
}

const SERVICE_BASE_TWD: Record<
  ProjectQuoteInput['serviceType'],
  { baseTwd: number; daysMin: number; daysMax: number; zh: string; en: string }
> = {
  advisory_starter: {
    baseTwd: 3_000,
    daysMin: 2,
    daysMax: 5,
    zh: '技術諮詢與小型開發（NT$3,000 起）',
    en: 'Technical advice and small projects (from NT$3,000)',
  },
  custom_webapp: {
    baseTwd: 18_000,
    daysMin: 7,
    daysMax: 14,
    zh: '網站與網頁應用程式（React、TypeScript、Cloudflare Edge）',
    en: 'Websites and web apps (React, TypeScript, Cloudflare Edge)',
  },
  calculator_system: {
    baseTwd: 28_000,
    daysMin: 12,
    daysMax: 24,
    zh: '專用試算工具（法規與公式、PDF／CSV 報表）',
    en: 'Custom calculator with rules and PDF or CSV reports',
  },
  automation_mcp: {
    baseTwd: 12_000,
    daysMin: 5,
    daysMax: 12,
    zh: '資料自動擷取、API 串接與本機 MCP 伺服器',
    en: 'Scheduled data collection, API integration and a local MCP server',
  },
};

const COMPLEXITY_ADDON_TWD: Record<ProjectQuoteInput['complexity'], { mult: number; extraDays: number }> = {
  starter: { mult: 1.0, extraDays: 0 },
  standard: { mult: 1.45, extraDays: 5 },
  advanced: { mult: 2.1, extraDays: 12 },
};

const LANG_ADDON_TWD: Record<ProjectQuoteInput['languageTier'], number> = {
  single: 0,
  bilingual: 4_500,
  quad_lang: 9_000,
};

export function calculateProjectQuote(raw: Partial<ProjectQuoteInput>): ProjectQuoteEstimate {
  const inp = ProjectQuoteInputSchema.parse(raw);
  const svc = SERVICE_BASE_TWD[inp.serviceType];
  const comp = COMPLEXITY_ADDON_TWD[inp.complexity];

  const coreTwd = Math.round((svc.baseTwd * comp.mult) / 500) * 500;
  const langAddonTwd = LANG_ADDON_TWD[inp.languageTier];
  const paymentAddonTwd = inp.paymentIntegration ? 6_000 : 0;

  const subtotalTwd = coreTwd + langAddonTwd + paymentAddonTwd;
  const urgentAddonTwd = inp.urgentDelivery ? Math.round((subtotalTwd * 0.25) / 500) * 500 : 0;

  const minTwd = Math.max(3_000, subtotalTwd + urgentAddonTwd);
  const maxTwd = Math.round((minTwd * 1.35) / 500) * 500;

  const lineItems: ProjectQuoteEstimate['lineItems'] = [
    {
      id: 'core',
      labelZh: svc.zh,
      labelEn: svc.en,
      amountTwd: coreTwd,
    },
  ];
  if (langAddonTwd > 0) {
    lineItems.push({
      id: 'i18n',
      labelZh: inp.languageTier === 'quad_lang' ? '四語介面（繁中、英文、法文、日文）' : '中英雙語介面',
      labelEn: inp.languageTier === 'quad_lang' ? 'Four languages (Traditional Chinese, English, French and Japanese)' : 'Traditional Chinese and English',
      amountTwd: langAddonTwd,
    });
  }
  if (paymentAddonTwd > 0) {
    lineItems.push({
      id: 'payment',
      labelZh: '刷卡與授權碼驗證（綠界、藍新或 Lemon Squeezy）',
      labelEn: 'Card payments and license key checks',
      amountTwd: paymentAddonTwd,
    });
  }
  if (urgentAddonTwd > 0) {
    lineItems.push({
      id: 'urgent',
      labelZh: '優先排程（+25%）',
      labelEn: 'Rush delivery (+25%)',
      amountTwd: urgentAddonTwd,
    });
  }

  const estimatedDaysMin = Math.max(1, Math.round((svc.daysMin + comp.extraDays) * (inp.urgentDelivery ? 0.65 : 1)));
  const estimatedDaysMax = Math.max(
    estimatedDaysMin + 1,
    Math.round((svc.daysMax + comp.extraDays) * (inp.urgentDelivery ? 0.7 : 1))
  );

  return {
    minTwd,
    maxTwd,
    minUsd: Math.round(minTwd / inp.usdToTwdRate),
    maxUsd: Math.round(maxTwd / inp.usdToTwdRate),
    deposit40MinTwd: Math.round(minTwd * 0.4),
    delivery60MinTwd: minTwd - Math.round(minTwd * 0.4),
    estimatedDaysMin,
    estimatedDaysMax,
    lineItems,
  };
}

const quoteTranslations: Record<string, { fr: string; ja: string }> = {
  'Technical advice and small projects (from NT$3,000)': {
    fr: 'Conseil et petits travaux de développement (dès NT$3,000)',
    ja: '技術相談・小規模開発（NT$3,000〜）',
  },
  'Websites and web apps (React, TypeScript, Cloudflare Edge)': {
    fr: 'Sites et applications web (React, TypeScript, Cloudflare Edge)',
    ja: 'ウェブサイト・ウェブアプリ（React、TypeScript、Cloudflare Edge）',
  },
  'Custom calculator with rules and PDF or CSV reports': {
    fr: 'Outil de calcul sur mesure avec règles et rapports PDF ou CSV',
    ja: '計算ツール（法令・計算式の設定、PDF・CSV出力）',
  },
  'Scheduled data collection, API integration and a local MCP server': {
    fr: 'Collecte planifiée, intégration d’API et serveur MCP local',
    ja: 'データの定期収集、API連携、ローカルMCPサーバー',
  },
  'Four languages (Traditional Chinese, English, French and Japanese)': {
    fr: 'Quatre langues (chinois traditionnel, anglais, français et japonais)',
    ja: '4言語（繁体字中国語、英語、フランス語、日本語）',
  },
  'Traditional Chinese and English': {
    fr: 'Chinois traditionnel et anglais',
    ja: '繁体字中国語と英語',
  },
  'Card payments and license key checks': {
    fr: 'Paiement par carte et vérification des clés de licence',
    ja: 'カード決済とライセンスキー認証',
  },
  'Rush delivery (+25%)': {
    fr: 'Livraison prioritaire (+25 %)',
    ja: 'お急ぎ対応（+25%）',
  },
};
export function quoteLineLabel(item:{labelZh:string;labelEn:string},lang:StudioLang):string {
 const copy = quoteTranslations[item.labelEn];
 return pick4(lang,item.labelZh,item.labelEn,copy?.fr ?? item.labelEn,copy?.ja ?? item.labelEn);
}
export function buildInquiryBriefText(inp:ProjectQuoteInput,est:ProjectQuoteEstimate,clientNotes:string,lang:StudioLang):string {
 const svc=SERVICE_BASE_TWD[inp.serviceType];
 const labels={
  'zh-TW':['專案詢價','服務項目','開發規模','介面語言','刷卡與授權碼驗證','預估費用','預估工期','個工作天','付款方式','依正式報價確認（訂金 40%，驗收後付 60%）','補充說明','需要','不需要'],
  'zh-CN':['项目需求单','服务项目','规模等级','语言需求','支付／授权集成','预计预算区间','预计工期','个工作日','付款方式','按正式报价确认（定金 40%／交付尾款 60%）','补充说明','需要','不需要'],
  en:['Project inquiry','Service','Scope','Languages','Card payments and license key checks','Estimated cost','Estimated time','business days','Payment','Subject to the final quote (40% deposit, 60% on delivery)','Notes','Yes','No'],
  fr:['Demande de projet','Prestation','Ampleur du projet','Langues','Paiement par carte et vérification des licences','Coût estimé','Délai','jours ouvrés','Paiement','Selon le devis définitif (40 % à la commande, 60 % à la livraison)','Précisions','Oui','Non'],
  es:['Solicitud de proyecto','Servicio','Complejidad','Idiomas','Integración de pago / licencias','Presupuesto estimado','Plazo','días laborables','Pago','Según presupuesto confirmado (40% de anticipo / 60% a la entrega)','Notas','Sí','No'],
  ja:['見積もりのお願い','依頼内容','開発規模','画面の言語','カード決済とライセンスキー認証','概算費用','所要日数','営業日','お支払い','正式なお見積もりで確認（着手時に40%、検収後に60%）','備考','必要','不要'],
 }[lang];
 const tier={starter:pick4(lang,'基本功能 (1.0x)','Essentials (1.0x)','Fonctions de base (1.0x)','基本機能 (1.0x)'),standard:pick4(lang,'標準功能 (1.45x)','Standard (1.45x)','Standard (1.45x)','標準機能 (1.45x)'),advanced:pick4(lang,'進階整合 (2.1x)','Advanced integration (2.1x)','Intégration avancée (2.1x)','高度な連携 (2.1x)')}[inp.complexity];
 const language={single:pick4(lang,'單一語言（繁中或英文）','One language','Une langue','1言語'),bilingual:pick4(lang,'中英雙語介面','Traditional Chinese and English','Chinois traditionnel et anglais','繁体字中国語と英語'),quad_lang:pick4(lang,'四語介面（繁中、英文、法文、日文）','Four languages (Traditional Chinese, English, French and Japanese)','Quatre langues (chinois traditionnel, anglais, français et japonais)','4言語（繁体字中国語、英語、フランス語、日本語）')}[inp.languageTier];
 const service=quoteLineLabel({labelZh:svc.zh,labelEn:svc.en},lang);
 const notes=clientNotes.trim().slice(0,600);
 return [
  `[${lang==='zh-TW'?'又尋數位工作室 ':lang==='zh-CN'?'又寻数位工作室 ':''}YFind Digital Studio — ${labels[0]}]`,
  pick4(lang,
    '你好，想請你看看以下需求，確認費用和交期是否可行。謝謝！',
    'Hello, could you review the details below and let me know whether the estimated price and timing look right? Thank you.',
    'Bonjour, pourriez-vous me confirmer le prix et le délai pour le projet décrit ci-dessous ? Merci.',
    'こんにちは。以下の内容で、費用と納期をご確認いただけますか。よろしくお願いします。'
  ),
  '',
  `• ${labels[1]}: ${service}`,`• ${labels[2]}: ${tier}`,`• ${labels[3]}: ${language}`,
  `• ${labels[4]}: ${inp.paymentIntegration?labels[11]:labels[12]}`,
  `• ${labels[5]}: NT$${est.minTwd.toLocaleString('en-US')} – NT$${est.maxTwd.toLocaleString('en-US')} (US$${est.minUsd.toLocaleString('en-US')} – US$${est.maxUsd.toLocaleString('en-US')})`,
  `• ${labels[6]}: ${est.estimatedDaysMin}–${est.estimatedDaysMax} ${labels[7]}`,
  `• ${labels[8]}: ${labels[9]}`,
  ...(notes?[`• ${labels[10]}: ${notes}`]:[]),
 ].join('\n');
}
