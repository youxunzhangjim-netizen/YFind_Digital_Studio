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
    zh: '基礎開發與技術顧問評估（NT$3,000 起）',
    en: 'Starter Development & Technical Advisory (from NT$3,000)',
  },
  custom_webapp: {
    baseTwd: 18_000,
    daysMin: 7,
    daysMax: 14,
    zh: '客製化品牌官網與互動式前端系統（React / TypeScript / Cloudflare Edge）',
    en: 'Custom Web Application & Storefront (React / TS / Cloudflare Edge)',
  },
  calculator_system: {
    baseTwd: 28_000,
    daysMin: 12,
    daysMax: 24,
    zh: '專業軟體解決方案（精算引擎、法定規則庫、PDF/CSV 報告）',
    en: 'Specialized Software & Quantitative Calculator Engine (PDF/CSV)',
  },
  automation_mcp: {
    baseTwd: 12_000,
    daysMin: 5,
    daysMax: 12,
    zh: '自動化工具建置（Python 爬蟲排程、API 串接、本機 MCP Server）',
    en: 'Automation Pipeline, API Integration & Local MCP Server',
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
      labelZh: inp.languageTier === 'quad_lang' ? '四國語言在地化（繁中／EN／FR／日文）' : '中英雙語介面建置',
      labelEn: inp.languageTier === 'quad_lang' ? '4-Language Localization (zh-TW/EN/FR/JA)' : 'Bilingual Interface (zh-TW/EN)',
      amountTwd: langAddonTwd,
    });
  }
  if (paymentAddonTwd > 0) {
    lineItems.push({
      id: 'payment',
      labelZh: '線上刷卡金流與授權碼驗證串接（綠界／藍新／Lemon Squeezy）',
      labelEn: 'Online Payment Gateway & License Verification Integration',
      amountTwd: paymentAddonTwd,
    });
  }
  if (urgentAddonTwd > 0) {
    lineItems.push({
      id: 'urgent',
      labelZh: '急件優先排程（+25%）',
      labelEn: 'Priority Expedited Schedule (+25%)',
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

const quoteFrench:Record<string,string>={
 'Starter Development & Technical Advisory (from NT$3,000)':'Développement initial et conseil technique (dès NT$3,000)',
 'Custom Web Application & Storefront (React / TS / Cloudflare Edge)':'Application web et vitrine sur mesure (React / TS / Cloudflare Edge)',
 'Specialized Software & Quantitative Calculator Engine (PDF/CSV)':'Logiciel métier et moteur de calcul (PDF/CSV)',
 'Automation Pipeline, API Integration & Local MCP Server':'Automatisation, intégration API et serveur MCP local',
 '4-Language Localization (zh-TW/EN/FR/JA)':'Localisation en quatre langues (zh-TW/EN/FR/JA)',
 'Bilingual Interface (zh-TW/EN)':'Interface bilingue chinois traditionnel / anglais',
 'Online Payment Gateway & License Verification Integration':'Intégration du paiement en ligne et vérification des licences',
 'Priority Expedited Schedule (+25%)':'Traitement prioritaire (+25%)',
};
export function quoteLineLabel(item:{labelZh:string;labelEn:string},lang:StudioLang):string {
 return pick4(lang,item.labelZh,item.labelEn,quoteFrench[item.labelEn]??item.labelEn,item.labelEn);
}
export function buildInquiryBriefText(inp:ProjectQuoteInput,est:ProjectQuoteEstimate,clientNotes:string,lang:StudioLang):string {
 const svc=SERVICE_BASE_TWD[inp.serviceType];
 const labels={
  'zh-TW':['專案需求單','服務項目','規模等級','語系需求','金流／授權串接','預估預算區間','預估工期','個工作天','付款方式','依正式報價確認（訂金 40%／交付尾款 60%）','補充說明','需要','不需要'],
  'zh-CN':['项目需求单','服务项目','规模等级','语言需求','支付／授权集成','预计预算区间','预计工期','个工作日','付款方式','按正式报价确认（定金 40%／交付尾款 60%）','补充说明','需要','不需要'],
  en:['Project Inquiry Brief','Service','Scope','Languages','Payment / license integration','Estimated budget','Timeline','business days','Payment','To be confirmed in the quote (40% deposit / 60% delivery)','Notes','Yes','No'],
  fr:['Demande de projet','Service','Complexité','Langues','Paiement / licences','Budget estimé','Délai','jours ouvrables','Paiement','Selon le devis confirmé (40 % à la commande / 60 % à la livraison)','Précisions','Oui','Non'],
  es:['Solicitud de proyecto','Servicio','Complejidad','Idiomas','Integración de pago / licencias','Presupuesto estimado','Plazo','días laborables','Pago','Según presupuesto confirmado (40% de anticipo / 60% a la entrega)','Notas','Sí','No'],
  ja:['プロジェクト相談','サービス','規模','言語','決済・ライセンス連携','概算予算','納期','営業日','支払','正式見積で確認（着手40%・納品60%）','備考','必要','不要'],
 }[lang];
 const tier={starter:pick4(lang,'精簡起步','Starter / MVP (1.0x)','Essentiel MVP','MVP'),standard:pick4(lang,'標準商務','Standard Business (1.45x)','Standard affaires','標準'),advanced:pick4(lang,'進階整合','Advanced Integration (2.1x)','Intégration avancée','高度統合')}[inp.complexity];
 const language={single:pick4(lang,'單一語系','Single Language','Une langue','単一言語'),bilingual:pick4(lang,'中英雙語','Bilingual Interface (zh-TW/EN)','Chinois et anglais','中国語・英語'),quad_lang:pick4(lang,'四語國際版','4-Language Localization (zh-TW/EN/FR/JA)','Quatre langues','4言語')}[inp.languageTier];
 const service=quoteLineLabel({labelZh:svc.zh,labelEn:svc.en},lang);
 const notes=clientNotes.trim().slice(0,600);
 return [
  `[${lang==='zh-TW'?'又尋數位工作室 ':lang==='zh-CN'?'又寻数位工作室 ':''}YFind Digital Studio — ${labels[0]}]`,
  `• ${labels[1]}: ${service}`,`• ${labels[2]}: ${tier}`,`• ${labels[3]}: ${language}`,
  `• ${labels[4]}: ${inp.paymentIntegration?labels[11]:labels[12]}`,
  `• ${labels[5]}: NT$${est.minTwd.toLocaleString('en-US')} – NT$${est.maxTwd.toLocaleString('en-US')} (US$${est.minUsd.toLocaleString('en-US')} – US$${est.maxUsd.toLocaleString('en-US')})`,
  `• ${labels[6]}: ${est.estimatedDaysMin}–${est.estimatedDaysMax} ${labels[7]}`,
  `• ${labels[8]}: ${labels[9]}`,
  ...(notes?[`• ${labels[10]}: ${notes}`]:[]),
 ].join('\n');
}
