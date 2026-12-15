import { StudioProduct } from '../engine/studioTypes';

/**
 * Single-File Operator Configuration for YFind Digital Studio (又尋數位工作室).
 *
 * Update your real contact email and live Cloudflare Workers / Pages URLs below
 * (or pass them via Cloudflare Pages / Workers environment variables `VITE_*`):
 *   - VITE_STUDIO_EMAIL
 *   - VITE_URL_PROPLEDGER
 *   - VITE_URL_TAXDESK
 *   - VITE_URL_PUBFIGURE
 *   - VITE_URL_FIRSTPRINCIPLES
 *   - VITE_URL_LEVERLAB
 */
const ENV = (import.meta as ImportMeta & { env?: Record<string, string | undefined> }).env ?? {};

export const STUDIO_CONFIG = {
  brandZh: '又尋數位工作室',
  brandEn: 'YFind Digital Studio',
  statementDescriptor: 'YFIND DIGITAL STUDIO',
  contactEmail: ENV.VITE_STUDIO_EMAIL || 'youxunzhangjim@gmail.com',
  contactPhoneLocal: ENV.VITE_STUDIO_PHONE || '0928-726-969',
  contactPhoneIntl: '+886-928-726-969',
  contactPhoneHref: 'tel:+886928726969',
  businessHoursZh: '週一至週五 10:00–18:00（台北時間 UTC+8，Email 1–2 個工作天內回覆）',
  businessHoursEn: 'Mon–Fri 10:00–18:00 (UTC+8 Taipei; email replies within 1–2 business days)',
  businessHoursFr: 'Lun–Ven 10h–18h (UTC+8 Taipei ; réponse courriel sous 1–2 jours ouvrables)',
  businessHoursJa: '平日 10:00〜18:00（台湾時間 UTC+8・メール返信 1〜2営業日以内）',
  locationZh: '台灣 · 線上遠端跨國交付（支援台灣、北美、日本客戶）',
  locationEn: 'Taiwan · Remote Global Delivery (Taiwan, North America & Japan)',
  locationFr: 'Taïwan · Livraison à distance internationale (Taïwan, Amérique du Nord, Japon)',
  locationJa: '台湾拠点・オンライン遠隔対応（台湾・北米・日本）',
  startingFeeTwd: 3_000,
  startingFeeUsd: 95,
  paymentMethods: {
    "zh": "付款方式依確認後的報價與產品結帳頁提供；金流介接準備中",
    "en": "Payment methods follow the confirmed quote and available checkout; integration in progress",
    "fr": "Paiement selon le devis confirmé et les options disponibles ; intégration en cours",
    "ja": "確定見積と利用可能な決済画面に従います。決済連携準備中"
},
} as const;

export const STUDIO_PRODUCTS: readonly StudioProduct[] = [
  {
    id: 'propledger',
    slotCode: 'PRODUCT A',
    category: 'tax_property',
    status: 'live',
    liveUrl: ENV.VITE_URL_PROPLEDGER || 'https://twproptax.youxunzhangjim.workers.dev/',
    name: {
      zh: '不動產精算局 · DeedMetric (2026)',
      en: 'DeedMetric — Cross-Border Real Estate Tax Desk (2026)',
      fr: 'DeedMetric — Bureau Fiscal Immobilier 2026',
      ja: '不動産精算局 · DeedMetric (2026)',
    },
    tagline: {
      "zh": "五國不動產試算、逐筆公式與專業文件工作台",
      "en": "Property calculations, transparent formulas and professional document workflows",
      "fr": "Calculs immobiliers, formules détaillées et documents professionnels",
      "ja": "不動産試算・計算式・専門書類のワークスペース"
},
    summary: {
      "zh": "涵蓋台灣、加拿大、美國、日本及澳洲的不同試算模組。提供單筆與多物件分析、事務所抬頭報告、台灣土地登記文件與本機 PDF 合併；澳洲含八州／領地居民投資住宅稅費基準。每個模組明列適用範圍。",
      "en": "Property workflows for Taiwan, Canada, the US, Japan and Australia: individual and portfolio analysis, firm-branded reports, Taiwan registration documents and local PDF merging. Australia covers eight resident-investor state and territory baselines; each module states its limits.",
      "fr": "Parcours immobiliers pour Taïwan, le Canada, les États-Unis, le Japon et l’Australie : portefeuilles, rapports personnalisés et documents taïwanais avec fusion PDF locale. Huit juridictions australiennes, sous conditions indiquées.",
      "ja": "台湾・カナダ・米国・日本・豪州の試算。複数物件分析、事務所名入り報告、台湾登記書類、ローカルPDF結合に対応。豪州は全8州・準州の居住者投資住宅モデル。範囲は各画面で明示。"
},
    audience: {
      zh: '地政士／代書・房仲・會計師・律師・跨國屋主',
      en: 'Tax Advisors · CPAs · Realtors · Lawyers · Homeowners',
      fr: 'Notaires · Courtiers · CPA · Propriétaires',
      ja: '税理士・CPA・不動産仲介・オーナー',
    },
    freeTierSummary: {
      zh: '免費線上全區試算與法條公式展開',
      en: 'Free interactive calculation & formula inspection',
      fr: 'Calculs gratuits en ligne avec formules détaillées',
      ja: '無料オンライン試算・計算式確認',
    },
    paidPricingLabel: {
      zh: '屋主 NT$299 起 · 專業版 NT$490/月（US$19/月）',
      en: 'Pass NT$299 / US$9.99 · Pro NT$490 / US$19 per mo',
      fr: 'Passe US$9,99 · Pro US$19 / CA$25 par mois',
      ja: 'パス NT$299〜 · プロ版 NT$490/月（US$19/月）',
    },
    highlights: {
      zh: ['四國語言（繁中／EN／FR／日文）與即時匯率', '買賣雙方與業者雙式平帳總結算表', '專業版支援白標事務所抬頭與無浮水印 PDF'],
      en: ['4 languages (zh-TW/EN/FR/JA) + live mid-market FX', 'Double-entry party & professional net settlement', 'Pro white-label firm letterhead & clean PDF/CSV'],
      fr: ['4 langues (zh-TW/EN/FR/JA) + taux FX en direct', 'Bilan net équilibré acheteur / vendeur / intervenants', 'En-tête cabinet marque blanche et PDF sans filigrane'],
      ja: ['4言語対応（繁中・EN・FR・日本語）＋為替連動', '売買当事者・専門機関の貸借一致精算表', 'プロ版で事務所ヘッダー印字・CSV出力'],
    },
    techTags: ['React', 'TypeScript', 'Zod', 'Cloudflare Workers', '4-Lang i18n'],
  },
  {
    id: 'cross-border-tax-desk',
    slotCode: 'PRODUCT B',
    category: 'tax_property',
    status: 'live',
    liveUrl: ENV.VITE_URL_TAXDESK || 'https://twfinmap.youxunzhangjim.workers.dev/',
    name: {
      "zh": "跨國生活稅務精算室 · FiscAtlas",
      "en": "FiscAtlas · International Income Tax",
      "fr": "FiscAtlas · Fiscalité internationale des revenus",
      "ja": "FiscAtlas · 国際所得税試算"
},
    tagline: {
      "zh": "六國所得稅與生活決策，逐步輸入、公開公式",
      "en": "Income tax and life decisions across six countries, with visible formulas",
      "fr": "Fiscalité et décisions de vie dans six pays, avec formules visibles",
      "ja": "6か国の所得税・生活設計と計算過程"
},
    summary: {
      "zh": "台灣、加拿大、美國、日本、澳洲、法國各國試算與跨國比較分開操作。新增澳洲州與領地、法國 18 大區所得稅基準；提供海外所得 AMT 反推、換匯與單一目前試算保存。各國年度與未計項目在表單內說明。",
      "en": "Separate national calculators from cross-border comparison for Taiwan, Canada, the US, Japan, Australia and France. Includes Australian jurisdictions, France’s 18-region income-tax baseline, Taiwan overseas-income planning, FX and one saved current calculation. Years and exclusions are explicit.",
      "fr": "Calculs nationaux séparés des comparaisons pour Taïwan, le Canada, les États-Unis, le Japon, l’Australie et la France. Régions australiennes et 18 régions françaises, planification des revenus étrangers taïwanais, devises et un calcul sauvegardé.",
      "ja": "台湾・カナダ・米国・日本・豪州・フランスの国内試算と国際比較を分離。豪州各州・準州、フランス18地域、台湾海外所得の逆算、為替と現在の試算1件保存。年度と対象外項目を明示。"
},
    audience: {
      zh: '留學生・外派工程師・打工度假・遠端接案・跨國家庭',
      en: 'Students · Tech Expats · Working Holiday · 1099 / Freelancers',
      fr: 'Étudiants · Expatriés · PVT · Travailleurs autonomes',
      ja: '留学生・駐在員・ワーホリ・フリーランス',
    },
    freeTierSummary: {
      zh: '免費單國全情境試算與前 2 地 Offer 比較',
      en: 'Free single-country calculator & 2-city offer compare',
      fr: 'Calculs gratuits par pays et comparaison 2 villes',
      ja: '単一国試算・2都市オファー比較は無料',
    },
    paidPricingLabel: {
      zh: '2026 報稅季通行證 NT$590（US$19 / CA$25 / JP¥2,900）',
      en: '2026 Season Pass US$19 / NT$590 / CA$25 / JP¥2,900',
      fr: 'Passe Saison 2026 US$19 / CA$25 / NT$590',
      ja: '2026確定申告パス JP¥2,900 / NT$590 / US$19',
    },
    highlights: {
      "zh": [
            "所得與稅額比較・公式與假設可查看"
      ],
      "en": [
            "Income comparison with inspectable formulas and assumptions"
      ],
      "fr": [
            "Comparaison de revenus avec formules et hypothèses"
      ],
      "ja": [
            "所得比較・計算式と条件の確認"
      ]
},
    techTags: ['React', 'TypeScript', 'Live FX API', '4-Lang i18n'],
  },
  {
    id: 'pubfigure-clustercraft',
    slotCode: 'PRODUCT C',
    category: 'research_hardware',
    status: 'live',
    liveUrl: ENV.VITE_URL_PUBFIGURE || 'https://pubfigure.youxunzhangjim.workers.dev/',
    name: {
      zh: 'PubFigure & ClusterCraft（期刊統計曲線製圖＋全球超算 Slurm 工作台）',
      en: 'PubFigure & ClusterCraft (Publication Plotting, Curve Fitting & HPC Slurm)',
      fr: 'PubFigure & ClusterCraft (Graphiques scientifiques, ajustement & Slurm)',
      ja: 'PubFigure & ClusterCraft（論文統計作図・曲線フィット・HPC Slurm）',
    },
    tagline: {
      zh: '14 大期刊實寸向量圖、自訂公式擬合、Python SDK 與全球 13 座超算除錯',
      en: '14 journal vector specs, custom nonlinear fitting, Python SDK & 13 supercomputer presets',
      fr: '14 gabarits de revues, ajustement non linéaire, SDK Python & 13 supercalculateurs',
      ja: '14誌規格ベクター図・非線形フィット・Python SDK・世界13スパコン対応',
    },
    summary: {
      zh: '為生醫與理工實驗室設計的本機端工作台：支援 14 大期刊規格、12 種科學圖表、自訂公式加權非線性擬合（IC50/T1）、原始重複誤差傳播、Python 套件（pip install -e ./python）與 Node CLI，並內建國網中心 NCHC／DRAC／NERSC／TACC 超算腳本產生器、自動續跑與本機 MCP Server。',
      en: 'Browser-local workbench for STEM & biomedical labs: 14 journal presets, 12 chart types, weighted custom-formula nonlinear fitting (IC50/T1), replicate error propagation, installable Python SDK & Node CLI, plus NCHC/DRAC/NERSC/TACC Slurm script builder, sacct auditor & local MCP Server.',
      fr: 'Atelier local pour laboratoires : 14 revues, 12 types de graphiques, ajustement non linéaire, propagation d’incertitude, SDK Python & CLI Node, générateur Slurm multi-clusters et serveur MCP local.',
      ja: '14誌規格・12種プロット・加重非線形曲線フィット・誤差伝播・Python SDK/CLI・世界13スパコンSlurm生成＆sacct監査・ローカルMCPサーバーを統合。',
    },
    audience: {
      zh: '理工／生醫研究生・博士後・實驗室主持人 (PI)',
      en: 'STEM & Biomedical Researchers · PhD Students · Lab PIs',
      fr: 'Chercheurs · Doctorants · Directeurs de laboratoire',
      ja: '理工・生命科学系研究者・大学院生・研究室PI',
    },
    freeTierSummary: {
      zh: '免費單面板 SVG 繪圖、Slurm 除錯與開源 MCP',
      en: 'Free single-panel SVG, Slurm debugger & open-source MCP',
      fr: 'SVG simple panneau, débogueur Slurm et MCP gratuits',
      ja: '単パネルSVG・Slurmデバッグ・MCPは無料',
    },
    paidPricingLabel: {
      zh: '個人 Pro US$19（NT$620）· 實驗室 5 席 US$99/年',
      en: 'Researcher Pro US$19 (NT$620) · Lab 5-Seat US$99/yr',
      fr: 'Pro US$19 (CA$26) · Laboratoire 5 postes US$99/an',
      ja: '個人Pro US$19（NT$620）・研究室5席 US$99/年',
    },
    highlights: {
      zh: ['Welch t-test / ANOVA + Holm 校正與 * / ** / *** 括號', 'DRAC 2026 叢集範本與 sacct 記憶體超額診斷', '支援 Claude / Cursor 串接之本機 MCP Server'],
      en: ['Built-in Welch t-test / ANOVA + Holm & significance brackets', 'Lab sacct GPU-hour waste & RAM right-sizing audit', 'Local stdio MCP Server for Claude / Cursor / IDE agents'],
      fr: ['Tests Welch / ANOVA + parenthèses de significativité', 'Audit de gaspillage GPU/RAM sur journaux sacct', 'Serveur MCP local pour agents de code'],
      ja: ['Welch t検定・ANOVA有意差ブラケット自動描画', 'Lab sacct GPU浪費・メモリ最適化監査', 'Claude / Cursor連携ローカルMCPサーバー同梱'],
    },
    techTags: ['Vector SVG', 'Statistics Engine', 'Slurm / HPC', 'MCP Server'],
  },
  {
    id: 'firstprinciples-tech',
    slotCode: 'PRODUCT D',
    category: 'research_hardware',
    status: 'live',
    liveUrl: ENV.VITE_URL_FIRSTPRINCIPLES || 'https://firstprinciples-tech.youxunzhangjim.workers.dev/',
    name: {
      zh: 'FirstPrinciples Tech（硬科技投研與 AI／量子採購決策工作台）',
      en: 'FirstPrinciples Tech (Hard-Tech AI & Quantum Decision Desk)',
      fr: 'FirstPrinciples Tech (Bureau de décision IA & Quantique)',
      ja: 'FirstPrinciples Tech（硬科技AI・量子意思決定ワークベンチ）',
    },
    tagline: {
      zh: '共同假設下比較 AI 部署 TCO 與量子資源縮放，輸出可追溯決策備忘錄',
      en: 'Compare AI deployment TCO & quantum scaling under shared assumptions, with traceable memos',
      fr: 'Comparez le TCO IA et le dimensionnement quantique sous hypothèses partagées',
      ja: '共通前提でAI配備TCOと量子資源試算を比較し、検証可能なメモを出力',
    },
    summary: {
      zh: '面向科技分析師、企業採購與硬體工程師的本機決策工作台：在同一模型與報價假設下比較 H100/H200/B200/MI325X/TPU 容量、Roofline 與 TCO，檢視表面碼錯誤率敏感度、登錄研究證據與反證，一鍵輸出 A4 PDF／Markdown 決策備忘錄，另附合規 arXiv/USPTO 情報管線與可嵌入教學圖表。',
      en: 'Browser-local hard-tech decision desk for analysts, procurement leads and engineers: compare H100/H200/B200/MI325X/TPU capacity, Roofline and quote-based TCO, inspect quantum surface-code scaling, track reviewed evidence/counter-evidence, and export A4 PDF/Markdown memos.',
      fr: 'Bureau de décision local pour analystes et acheteurs : comparez capacité, Roofline et TCO de 5 accélérateurs, sensibilité quantique et registre de preuves avec export PDF/Markdown.',
      ja: '技術アナリスト・調達・エンジニア向けのローカル意思決定デスク。同一前提でAIチップ容量・Roofline・TCOと量子誤り訂正を比較し、証拠付きメモを出力。',
    },
    audience: {
      zh: '科技分析師／創投・企業 AI 採購決策者・顧問・硬體工程師',
      en: 'Tech Analysts / VCs · Enterprise AI Procurement · Consultants · Engineers',
      fr: 'Analystes tech · Achats IA · Consultants · Ingénieurs',
      ja: '技術アナリスト・企業AI調達・コンサルタント・エンジニア',
    },
    freeTierSummary: {
      zh: '公開版免費使用完整單案評估、證據登錄與 PDF/Markdown/CSV 匯出',
      en: 'Free public edition with full single-case assessment, evidence log & PDF/Markdown/CSV',
      fr: 'Édition publique gratuite avec évaluation complète et exports PDF/Markdown/CSV',
      ja: '公開版で単一案件の比較・証拠記録・PDF/Markdown/CSV出力を無料提供',
    },
    paidPricingLabel: {
      zh: '公開免費版（團隊協作與客製情報服務籌備中，暫不開放購買）',
      en: 'Free Public Edition (Team & custom advisory plans not yet open for purchase)',
      fr: 'Édition publique gratuite (offres équipe non encore commercialisées)',
      ja: '無料公開版（チーム版・カスタム調査は準備中・未販売）',
    },
    highlights: {
      zh: ['支援 ?embed=1 嵌入 Ghost／Substack 技術文章', 'CSV 參數掃描匯出與客製硬體預設檔', 'Python 管線強制 arXiv ≥3.5s 串行節流與草稿審查鎖'],
      en: ['Iframe-embeddable (?embed=1) for Ghost / Substack articles', 'CSV parameter sweep & custom accelerator presets', 'Compliant Python pipeline (>=3.5s arXiv throttle, draft-only)'],
      fr: ['Intégration iframe (?embed=1) pour infolettres techniques', 'Export CSV des balayages et préréglages matériels', 'Pipeline Python conforme arXiv (≥3,5 s) et mode brouillon'],
      ja: ['?embed=1 で技術ブログ・ニュースレターへ埋込可能', 'CSVパラメータ出力・ハードウェア設定比較', 'arXiv規約準拠のPython自動収集パイプライン'],
    },
    techTags: ['SVG Physics', 'Python Pipeline', 'arXiv / USPTO', 'Embeddable'],
  },
  {
    id: 'leverlab',
    slotCode: 'PRODUCT E',
    category: 'biomechanics',
    status: ENV.VITE_URL_LEVERLAB ? 'live' : 'staging',
    liveUrl: ENV.VITE_URL_LEVERLAB || '',
    name: {
      zh: 'LeverLab（徒手健身生物力學與肌腱負荷離線 PWA）',
      en: 'LeverLab (Calisthenics Biomechanics & Tendon-Safe PWA)',
      fr: 'LeverLab (Biomécanique Callisthénie PWA hors ligne)',
      ja: 'LeverLab（自重トレーニング生体力学・腱負荷PWA）',
    },
    tagline: {
      zh: 'Winter / de Leva 個別化肩關節力矩求解、Auto-Bridge 進階階梯與 ACWR 監測',
      en: 'Individualized Planche/Front Lever torque solver, Auto-Bridge ladder & ACWR log',
      fr: 'Couple d’épaule Planche/Front Lever, progression Auto-Bridge et suivi ACWR',
      ja: 'プランシェ・フロントレバー肩トルク計算・Auto-Bridge・ACWR監視',
    },
    summary: {
      zh: '專為街頭健身與體操選手打造的離線 PWA，透過身高體重或實測肢段長度計算 Planche／Front Lever 靜態肩力矩，並用 6%–10% Auto-Bridge 階梯與 12 週減量課表降低二頭肌肌腱拉傷風險。',
      en: 'Offline-capable biomechanics PWA solving individualized static shoulder torque (Winter/de Leva ratios or custom tape measurements), 6%–10% Auto-Bridge progressions, 12-week deload mesocycles, and ACWR tendon-spike alerts.',
      fr: 'PWA hors ligne calculant le couple articulaire statique personnalisé, progressions 6 %–10 % et suivi de charge tendineuse ACWR.',
      ja: '体格比率または実測値から静的重心・肩トルクを算出し、6〜10%刻みの段階的負荷と12週計画で腱障害リスクを管理するオフラインPWA。',
    },
    audience: {
      zh: '徒手街頭健身選手・體操訓練者・肌力與體能教練',
      en: 'Calisthenics Athletes · Gymnasts · Strength Coaches',
      fr: 'Athlètes callisthénie · Coachs de force',
      ja: 'キャリステニクス競技者・トレーナー',
    },
    freeTierSummary: {
      zh: '免費標準比例力矩計算、Auto-Bridge 與本機日誌',
      en: 'Free torque solver, Auto-Bridge & local session log',
      fr: 'Calculateur de couple, Auto-Bridge et journal gratuits',
      ja: '標準トルク計算・Auto-Bridge・ログ記録は無料',
    },
    paidPricingLabel: {
      zh: '運動員終身 Pro US$29（NT$950）· 教練版 US$99/年',
      en: 'Athlete Lifetime US$29 (NT$950) · Coach US$99/yr',
      fr: 'Athlète à vie US$29 (CA$39) · Coach US$99/an',
      ja: '買い切りPro US$29（NT$950）・コーチ版 US$99/年',
    },
    highlights: {
      zh: ['Winter / de Leva 人體分節力學模型與即時 SVG 骨架', '專業版支援皮尺實測四肢覆寫與 12 週課表 CSV', '免上架 App Store：手機加入主畫面即完全離線運作'],
      en: ['Winter/de Leva anthropometric model + live SVG body rig', 'Pro custom tape-measured limbs & 12-week mesocycle CSV', 'Installable offline PWA with gym-floor dark/daylight contrast'],
      fr: ['Modèle anthropométrique Winter/de Leva + schéma SVG', 'Mesures personnalisées et plan 12 semaines CSV (Pro)', 'PWA hors ligne installable sans boutique d’applications'],
      ja: ['Winter/de Leva生体モデル＋リアルタイムSVG骨格図', '実測値上書き・12週計画CSV出力（Pro）', '完全オフラインPWA・明暗切替対応'],
    },
    techTags: ['Offline PWA', 'Biomechanics', 'SVG Rig', 'ACWR'],
  },
  {
  "id": "partnerpets",
  "slotCode": "PRODUCT F",
  "category": "creative_tools",
  "status": "staging",
  "liveUrl": "",
  "name": {
    "zh": "PartnerPets",
    "en": "PartnerPets",
    "fr": "PartnerPets",
    "ja": "PartnerPets"
  },
  "tagline": {
    "zh": "雙人桌面寵物房間",
    "en": "Shared desktop pet room",
    "fr": "Animaux de bureau partagés",
    "ja": "二人で共有するデスクトップペット"
  },
  "summary": {
    "zh": "透明 Electron 桌面寵物房間，提供寵物互動、對話與配對同步；雙人連線需要另設 Socket.IO 橋接服務。",
    "en": "Transparent Electron pet room with interactions, chat and paired movement. Online pairing requires a separate Socket.IO bridge.",
    "fr": "Espace Electron transparent avec interactions, messages et synchronisation via un serveur Socket.IO.",
    "ja": "透明なElectronペットルーム。操作・チャット・同期に対応し、二人の接続にはSocket.IOサーバーが必要です。"
  },
  "audience": {
    "zh": "桌面互動・雙人陪伴",
    "en": "Desktop interaction · Shared play",
    "fr": "Bureau · Jeu partagé",
    "ja": "デスクトップ・二人の交流"
  },
  "freeTierSummary": {
    "zh": "尚未提供公開網站",
    "en": "No public website yet",
    "fr": "Site public non disponible",
    "ja": "公開サイト準備中"
  },
  "paidPricingLabel": {
    "zh": "",
    "en": "",
    "fr": "",
    "ja": ""
  },
  "highlights": {
    "zh": [
      "雙人桌面寵物房間"
    ],
    "en": [
      "Shared desktop pet room"
    ],
    "fr": [
      "Animaux de bureau partagés"
    ],
    "ja": [
      "二人で共有するデスクトップペット"
    ]
  },
  "techTags": [
    "Electron",
    "Socket.IO",
    "Desktop"
  ]
},
  {
  "id": "topomosaic",
  "slotCode": "PRODUCT G",
  "category": "creative_tools",
  "status": "staging",
  "liveUrl": "",
  "name": {
    "zh": "TopoMosaic",
    "en": "TopoMosaic",
    "fr": "TopoMosaic",
    "ja": "TopoMosaic"
  },
  "tagline": {
    "zh": "跨維度彩色邏輯拼圖",
    "en": "Multidimensional color logic puzzles",
    "fr": "Puzzles logiques multidimensionnels",
    "ja": "多次元カラー論理パズル"
  },
  "summary": {
    "zh": "在 2D、3D 與時間維度中解彩色軌跡線索，包含不同格網、邏輯提示、矛盾檢查與本機進度保存。",
    "en": "Solve ordered color-track clues in 2D, 3D and time, with multiple grids, logical hints, contradiction checks and local saves.",
    "fr": "Résolvez des indices colorés en 2D, 3D et dans le temps, avec aides logiques et sauvegarde locale.",
    "ja": "2D・3D・時間軸の色付きヒントを解くパズル。複数格子・論理ヒント・矛盾検出・ローカル保存に対応。"
  },
  "audience": {
    "zh": "邏輯解謎・空間推理",
    "en": "Logic puzzles · Spatial reasoning",
    "fr": "Logique · Raisonnement spatial",
    "ja": "論理パズル・空間推論"
  },
  "freeTierSummary": {
    "zh": "尚未提供公開網站",
    "en": "No public website yet",
    "fr": "Site public non disponible",
    "ja": "公開サイト準備中"
  },
  "paidPricingLabel": {
    "zh": "",
    "en": "",
    "fr": "",
    "ja": ""
  },
  "highlights": {
    "zh": [
      "跨維度彩色邏輯拼圖"
    ],
    "en": [
      "Multidimensional color logic puzzles"
    ],
    "fr": [
      "Puzzles logiques multidimensionnels"
    ],
    "ja": [
      "多次元カラー論理パズル"
    ]
  },
  "techTags": [
    "2D / 3D",
    "Constraint Solver",
    "Local Save"
  ]
},
{
  "id": "flavorlab",
  "slotCode": "PRODUCT H",
  "category": "creative_tools",
  "status": "live",
  "liveUrl": ENV.VITE_URL_OLFACTIER || "https://flavorlab.youxunzhangjim.workers.dev/",
  "launchLabel": {
    "zh": "免費開啟",
    "en": "Open for free",
    "fr": "Ouvrir gratuitement",
    "ja": "無料で開く"
  },
  "name": {
    "zh": "風味調韻所 · Olfactier",
    "en": "Olfactier",
    "fr": "Olfactier",
    "ja": "風味調韻所 · Olfactier"
  },
  "tagline": {
    "zh": "料理、飲品與調香的風味調和室",
    "en": "Flavor & fragrance studio for culinary, beverage and perfumery formulas",
    "fr": "Atelier d’assemblage pour cuisine, boissons et parfumerie",
    "ja": "料理・飲料・調香の風味調合アトリエ"
  },
  "summary": {
    "zh": "料理、飲品與調香三領域的瀏覽器工作台：免費探索世界風味、組裝配方、計算基本比例與成本，保存限額內的日誌與收藏。Creator Pro 進階創作與 R&D Studio 專業研發／報表已分級鎖定；資料在本機處理，暫不收款。",
    "en": "A browser workbench for food, drinks and perfumery. Explore global flavors, assemble recipes, calculate basic ratios and costs, and keep journals within Free limits. Creator Pro tools and R&D Studio research/reports are locked. Data stays local; checkout is disabled.",
    "fr": "Un atelier pour cuisine, boissons et parfums : styles du monde, recettes, proportions, coûts de base et journal dans les limites Free. Création avancée Creator Pro et R&D Studio verrouillées. Données locales ; paiement désactivé.",
    "ja": "料理・飲料・調香のブラウザ作業台。世界の風味、配合、基本比率と原価、無料枠内の日誌を利用可能。Creator ProとR&D Studioの高度機能はロック中。データはローカル処理、決済は未開始。"
  },
  "audience": {
    "zh": "料理創作・調飲・香氛配方實驗",
    "en": "Cooks · Drink makers · Fragrance experimenters",
    "fr": "Cuisine · Boissons · Création olfactive",
    "ja": "料理・ドリンク・香りの創作"
  },
  "freeTierSummary": {
    "zh": "公開 Free 免費版；進階方案已鎖定，暫不收款",
    "en": "Public Free edition; upgrades locked, checkout disabled",
    "fr": "Version Free publique ; options payantes verrouillées, paiement désactivé",
    "ja": "Free版公開中・上位プランはロック中、決済は未開始"
  },
  "paidPricingLabel": {
    "zh": "",
    "en": "",
    "fr": "",
    "ja": ""
  },
  "highlights": {
    "zh": [
      "料理 66、飲品 102、調香 56 組範本；259 項材料",
      "Free：25 庫存、5 日誌、3 自訂配方",
      "本機處理與加密備份；升級方案尚未開賣"
    ],
    "en": [
      "66 cooking, 102 drink and 56 scent templates; 259 materials",
      "Free: 25 inventory items, 5 journals, 3 custom recipes",
      "Local processing and encrypted backups; upgrades not on sale"
    ],
    "fr": [
      "66 recettes culinaires, 102 boissons, 56 études olfactives ; 259 matières",
      "Free : 25 articles, 5 notes de journal, 3 recettes personnelles",
      "Traitement local et sauvegardes chiffrées ; options non commercialisées"
    ],
    "ja": [
      "料理66・飲料102・香り56のテンプレート、259素材",
      "Free：在庫25件・日誌5件・独自レシピ3件",
      "ローカル処理と暗号化バックアップ・上位プランは未発売"
    ]
  },
  "techTags": [
    "TypeScript",
    "Vanilla JS",
    "Local Storage",
    "Single HTML"
  ]
},
{
  "id": "topological-board-game",
  "slotCode": "PRODUCT I",
  "category": "creative_tools",
  "status": "live",
  "liveUrl": "https://topoboardgame.vercel.app/",
  "steamUrl": "https://store.steampowered.com/app/4894560/Topological_Board_Game/",
  "availability": "free-to-play",
  "name": {
    "zh": "Topological Board Game",
    "en": "Topological Board Game",
    "fr": "Topological Board Game",
    "ja": "Topological Board Game"
  },
  "tagline": {
    "zh": "在不同空間中探索棋局與科學",
    "en": "Explore strategy and science across different spaces",
    "fr": "Explorez la stratégie et la science dans différents espaces",
    "ja": "さまざまな空間で戦略と科学を探る"
  },
  "summary": {
    "zh": "將西洋棋、圍棋、黑白棋、跳棋與 Hex 帶入不同晶格、維度與拓撲邊界，另提供 Life 與科學 Labs。可從網頁開始探索，或在 Steam 免費遊玩。",
    "en": "Explore chess, Go, Reversi, Jump and Hex with different lattices, dimensions and topological boundaries, alongside Life and scientific Labs. Start on the web or play free on Steam.",
    "fr": "Explorez les échecs, le go, Reversi, Jump et Hex sur différentes grilles, dimensions et frontières topologiques, ainsi que Life et les Labs scientifiques. Disponible sur le web et gratuitement sur Steam.",
    "ja": "チェス・囲碁・リバーシ・Jump・Hexを、異なる格子・次元・位相的境界で探索。Lifeと科学Labsも搭載。Web版またはSteamの無料版で遊べます。"
  },
  "audience": {
    "zh": "策略玩家・數學與科學探索",
    "en": "Strategy players · Math and science explorers",
    "fr": "Joueurs de stratégie · Exploration scientifique",
    "ja": "戦略ゲーム・数学と科学の探究"
  },
  "freeTierSummary": {
    "zh": "網頁版與 Steam 版已公開",
    "en": "Web and Steam editions available",
    "fr": "Versions web et Steam disponibles",
    "ja": "Web版・Steam版を公開中"
  },
  "paidPricingLabel": {
    "zh": "",
    "en": "",
    "fr": "",
    "ja": ""
  },
  "techTags": [
    "Topology",
    "Board Games",
    "Life & Labs"
  ],
  "highlights": {
    "zh": [
      "2D、3D、4D 與時間變體，探索格網與邊界如何改變策略",
      "經典棋類、Life 與科學 Labs 共用探索平台",
      "本機訪客對局無須帳號；線上帳號功能可另行使用"
    ],
    "en": [
      "2D, 3D, 4D and time variants: explore how grids and boundaries change strategy",
      "Classic board games, Life and scientific Labs in one exploration platform",
      "Local guest play without an account; online account features are optional"
    ],
    "fr": [
      "Variantes 2D, 3D, 4D et temporelles : explorez l’effet des grilles et des frontières sur la stratégie",
      "Jeux classiques, Life et Labs scientifiques sur une même plateforme",
      "Jeu local en mode invité sans compte ; fonctions de compte en ligne facultatives"
    ],
    "ja": [
      "2D・3D・4D・時間変種で格子や境界による戦略の変化を探究",
      "古典ボードゲーム・Life・科学Labsを一つの探索プラットフォームに",
      "ローカルのゲスト対局はアカウント不要。オンラインアカウント機能は任意"
    ]
  }
},
];
