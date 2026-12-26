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
  locationZh: '工作室在台灣，可遠端合作',
  locationEn: 'Based in Taiwan, available for remote work',
  locationFr: 'Basé à Taïwan, je travaille à distance.',
  locationJa: '台湾を拠点にオンラインで対応します。',
  startingFeeTwd: 3_000,
  startingFeeUsd: 95,
  paymentMethods: {
    "zh": "線上產品支援綠界科技 ECPay 新台幣單次信用卡付款（不自動續扣）；客製專案依確認後的報價單執行",
    "en": "Software licenses support one-time TWD checkout via ECPay (no auto-renewal); custom projects follow the confirmed quote",
    "fr": "Les licences logicielles prennent en charge le paiement unique en TWD via ECPay (sans renouvellement automatique) ; les projets sur mesure suivent le devis confirmé",
    "ja": "製品ライセンスはECPayによる台湾ドル単発決済（自動更新なし）に対応。受託開発は確定見積に従います"
},
} as const;

export const STUDIO_PRODUCTS: readonly StudioProduct[] = [
  {
    id: 'propledger',
    slotCode: 'PRODUCT A',
    category: 'tax_property',
    status: 'live',
    liveUrl: ENV.VITE_URL_PROPLEDGER || 'https://deedmetric.yfindstudio.com/',
    name: {
      zh: '不動產精算局 · DeedMetric',
      en: 'DeedMetric',
      fr: 'DeedMetric',
      ja: 'DeedMetric',
    },
    tagline: {
      "zh": "賣房扣掉稅費和房貸，還剩多少？",
      "en": "Taxes and fees on a home sale",
      "fr": "Frais et taxes lors d’une vente immobilière",
      "ja": "住宅売買の税金と諸費用"
},
    summary: {
      "zh": "把成交價改低 10 萬，實拿也少 10 萬嗎？試算一次，再點開各筆稅費看算式。",
      "en": "Enter a sale price to see what the buyer would pay and what the seller would keep. Open any charge to check the calculation.",
      "fr": "Saisissez le prix de vente pour estimer le total à payer par l’acheteur et le montant net pour le vendeur. Le détail de chaque calcul est disponible.",
      "ja": "売買価格を入力すると、買主の支払総額と売主の手取り額の目安がわかります。税金や費用ごとに計算式も確認できます。"
},
    audience: {
      zh: '屋主、房仲與地政士',
      en: 'Homeowners and property professionals',
      fr: 'Propriétaires et professionnels de l’immobilier',
      ja: '住宅の所有者・不動産実務者',
    },
    freeTierSummary: {
      zh: '免費試算，可查看各地適用範圍',
      en: 'Free estimates with coverage notes for each region',
      fr: 'Estimations gratuites avec les conditions propres à chaque région',
      ja: '地域ごとの試算条件を無料で確認',
    },
    paidPricingLabel: {
      zh: '屋主 NT$299 起 · 專業版 NT$490/月（US$19/月）',
      en: 'Pass NT$299 / US$9.99 · Pro NT$490 / US$19 per mo',
      fr: 'Passe US$9,99 · Pro US$19 / CA$25 par mois',
      ja: 'パス NT$299〜 · プロ版 NT$490/月（US$19/月）',
    },
    highlights: {
      zh: ['台灣、加拿大、美國、日本和澳洲各有適用的試算項目', '可切換四種語言，查詢即時匯率', '結算表列出買賣雙方和經手人的收支'],
      en: ['Coverage varies by country (Taiwan, Canada, the US, Japan and Australia)', 'Four interface languages and live exchange rates', 'The closing statement lists each party’s payments and receipts'],
      fr: ['Les calculs disponibles varient selon le pays (Taïwan, Canada, États-Unis, Japon ou Australie)', 'Interface en quatre langues et taux de change en direct', 'Le décompte détaille les sommes versées et reçues par chacun'],
      ja: ['台湾・カナダ・米国・日本・オーストラリアで試算項目が異なります', '4言語に対応し、最新の為替レートを表示', '精算表に取引関係者ごとの入出金を表示'],
    },
    techTags: ['React', 'TypeScript', 'Zod', 'Cloudflare Workers', '4-Lang i18n'],
  },
  {
    id: 'cross-border-tax-desk',
    slotCode: 'PRODUCT B',
    category: 'tax_property',
    status: 'live',
    liveUrl: ENV.VITE_URL_TAXDESK || 'https://fiscatlas.yfindstudio.com/',
    name: {
      "zh": "跨國生活稅務精算室 · FiscAtlas",
      "en": "FiscAtlas",
      "fr": "FiscAtlas",
      "ja": "FiscAtlas"
},
    tagline: {
      "zh": "兩份工作，換成台幣每月差多少？",
      "en": "Take-home pay in two cities",
      "fr": "Salaire net dans deux villes",
      "ja": "2都市の手取り額を比較"
},
    summary: {
      "zh": "拿到海外 offer，先把兩地薪資扣完稅、換成同一種幣別，再看多出來的錢夠不夠付房租。",
      "en": "For two job offers, enter each salary and location. You’ll see both estimates of take-home pay in the same currency.",
      "fr": "Vous hésitez entre deux postes ? Indiquez le salaire et la ville de chacun pour comparer les revenus nets estimés dans la même devise.",
      "ja": "転職先の候補が2つあるときは、それぞれの給与と勤務地を入力すると、手取りの見込み額を同じ通貨で比べられます。"
},
    audience: {
      zh: '海外求職者、留學生與跨國家庭',
      en: 'People working or studying abroad',
      fr: 'Personnes qui travaillent ou étudient à l’étranger',
      ja: '海外で働く人・留学生',
    },
    freeTierSummary: {
      zh: '免費試算單一國家或比較兩座城市',
      en: 'Free for one country or a comparison of two cities',
      fr: 'Calcul par pays et comparaison de deux villes gratuits',
      ja: '1か国の試算と2都市の比較は無料',
    },
    paidPricingLabel: {
      zh: '2026 報稅季通行證 NT$590（US$19 / CA$25 / JP¥2,900）',
      en: '2026 Season Pass US$19 / NT$590 / CA$25 / JP¥2,900',
      fr: 'Passe Saison 2026 US$19 / CA$25 / NT$590',
      ja: '2026確定申告パス JP¥2,900 / NT$590 / US$19',
    },
    highlights: {
      "zh": [
            "台灣、加拿大、美國、日本、澳洲、法國的試算都列出適用年度和未計入的項目"
      ],
      "en": [
            "Each calculator lists the tax year and exclusions for Taiwan, Canada, the US, Japan, Australia or France"
      ],
      "fr": [
            "Chaque calcul précise l’année fiscale et les éléments exclus pour Taïwan, le Canada, les États-Unis, le Japon, l’Australie ou la France"
      ],
      "ja": [
            "台湾・カナダ・米国・日本・オーストラリア・フランスの各試算で対象年度と対象外の項目を明示"
      ]
},
    techTags: ['React', 'TypeScript', 'Live FX API', '4-Lang i18n'],
  },
  {
    id: 'pubfigure-clustercraft',
    slotCode: 'PRODUCT C',
    category: 'research_hardware',
    status: 'live',
    liveUrl: ENV.VITE_URL_PUBFIGURE || 'https://pubfigure.yfindstudio.com/',
    name: {
      zh: 'PubFigure & ClusterCraft',
      en: 'PubFigure & ClusterCraft',
      fr: 'PubFigure & ClusterCraft',
      ja: 'PubFigure & ClusterCraft',
    },
    tagline: {
      zh: '把表格畫成期刊圖，或查 Slurm 錯誤',
      en: 'Journal figures and Slurm troubleshooting',
      fr: 'Figures scientifiques et diagnostic des tâches Slurm',
      ja: '論文の作図とSlurmジョブの診断',
    },
    summary: {
      zh: '把實驗數據貼進 PubFigure，擬合曲線後，依投稿期刊的欄寬匯出 SVG 圖檔。',
      en: 'Paste your measurements into PubFigure, fit a curve and export an SVG sized to the journal’s column width.',
      fr: 'Collez vos mesures dans PubFigure et ajustez une courbe. Le graphique s’exporte en SVG à la largeur de colonne de la revue.',
      ja: 'PubFigureに実測値を貼り付けて曲線を当てはめ、投稿先の段幅に合わせたSVGを書き出せます。',
    },
    audience: {
      zh: '理工與生醫研究人員',
      en: 'Science and engineering labs',
      fr: 'Laboratoires de recherche',
      ja: '理工系・生命科学系の研究室',
    },
    freeTierSummary: {
      zh: '免費製作單張 SVG 圖、檢查 Slurm 作業',
      en: 'Single-panel SVG figures and Slurm checks are free',
      fr: 'Graphiques SVG à un panneau et diagnostic Slurm gratuits',
      ja: '単一パネルのSVG作成とSlurmの診断は無料',
    },
    paidPricingLabel: {
      zh: '個人 Pro US$19（NT$620）· 實驗室 5 席 US$99/年',
      en: 'Researcher Pro US$19 (NT$620) · Lab 5-Seat US$99/yr',
      fr: 'Pro US$19 (CA$26) · Laboratoire 5 postes US$99/an',
      ja: '個人Pro US$19（NT$620）・研究室5席 US$99/年',
    },
    highlights: {
      zh: ['圖上可標示 Welch t 檢定或變異數分析的結果', 'ClusterCraft 可從 sacct 紀錄檢查記憶體用量', '本機 MCP 伺服器可連接 Claude 或 Cursor'],
      en: ['Mark significant differences on the plot after a Welch t-test or ANOVA', 'ClusterCraft checks memory use in Slurm’s sacct logs', 'A local MCP server connects to Claude or Cursor'],
      fr: ['Indiquez sur la figure les différences significatives après un test de Welch ou une ANOVA', 'ClusterCraft vérifie la mémoire utilisée dans les journaux sacct de Slurm', 'Le serveur MCP local se connecte à Claude ou à Cursor'],
      ja: ['Welchのt検定や分散分析の結果をグラフに表示', 'ClusterCraftでSlurmのsacctログからメモリ使用量を確認', 'ローカルのMCPサーバーからClaudeやCursorに接続'],
    },
    techTags: ['Vector SVG', 'Statistics Engine', 'Slurm / HPC', 'MCP Server'],
  },
  {
    id: 'firstprinciples-tech',
    slotCode: 'PRODUCT D',
    category: 'research_hardware',
    status: 'live',
    liveUrl: ENV.VITE_URL_FIRSTPRINCIPLES || 'https://firstprinciples.yfindstudio.com/',
    name: {
      zh: 'FirstPrinciples Tech',
      en: 'FirstPrinciples Tech',
      fr: 'FirstPrinciples Tech',
      ja: 'FirstPrinciples Tech',
    },
    tagline: {
      zh: '模型放得下嗎？換張卡要花多少？',
      en: 'AI hardware costs and quantum resource estimates',
      fr: 'Coûts du matériel d’IA et ressources de calcul quantique',
      ja: 'AI機器の費用と量子計算に必要な資源の試算',
    },
    summary: {
      zh: '拿到兩款加速卡的報價，用同一個模型比較容量和總成本，再匯出估算依據。',
      en: 'With quotes for two accelerators, compare capacity and total cost for the same AI model. The exported report includes your assumptions.',
      fr: 'À partir de deux devis, comparez la capacité et le coût total des accélérateurs pour un même modèle d’IA. Le rapport reprend vos hypothèses.',
      ja: '2種類のアクセラレータの見積額を入力し、同じAIモデルで容量と総費用を比較できます。試算の前提もレポートに残せます。',
    },
    audience: {
      zh: '硬體工程師、採購與技術分析師',
      en: 'Hardware engineers, buyers and analysts',
      fr: 'Ingénieurs, acheteurs et analystes',
      ja: 'ハードウェア設計・調達・技術調査の担当者',
    },
    freeTierSummary: {
      zh: '免費評估單一案件，記錄資料來源並匯出報告',
      en: 'Free for individual assessments, source notes and exports',
      fr: 'Évaluation d’un dossier, suivi des sources et export gratuits',
      ja: '1案件の評価、出典の記録、書き出しは無料',
    },
    paidPricingLabel: {
      zh: '公開免費版（團隊協作與客製情報服務籌備中，暫不開放購買）',
      en: 'Free Public Edition (Team & custom advisory plans not yet open for purchase)',
      fr: 'Édition publique gratuite (offres équipe non encore commercialisées)',
      ja: '無料公開版（チーム版・カスタム調査は準備中・未販売）',
    },
    highlights: {
      zh: ['互動圖表可嵌入技術文章', '調整硬體參數後，可將各組估算結果匯出成 CSV', '從 arXiv 整理的研究資料先存成草稿，供編輯審閱'],
      en: ['Embed interactive charts in an article', 'Export estimates for different hardware settings to CSV', 'Research notes from arXiv stay in draft for review'],
      fr: ['Intégrez un graphique interactif dans un article', 'Exportez en CSV les résultats de plusieurs configurations matérielles', 'Les notes issues d’arXiv restent en brouillon pour relecture'],
      ja: ['記事にインタラクティブなグラフを埋め込み', 'ハードウェア設定ごとの試算結果をCSVで出力', 'arXivの論文をまとめた記事は確認用の下書きとして保存'],
    },
    techTags: ['SVG Physics', 'Python Pipeline', 'arXiv / USPTO', 'Embeddable'],
  },
  {
    id: 'leverlab',
    slotCode: 'PRODUCT E',
    category: 'biomechanics',
    status: 'live',
    liveUrl: ENV.VITE_URL_LEVERLAB || 'https://leverlab.yfindstudio.com/',
    name: {
      zh: 'LeverLab',
      en: 'LeverLab',
      fr: 'LeverLab',
      ja: 'LeverLab',
    },
    tagline: {
      zh: '做伏地挺身時，手撐了多少重量？',
      en: 'Weight distribution and joint moments',
      fr: 'Répartition du poids et moments articulaires',
      ja: '体重のかかり方と関節モーメント',
    },
    summary: {
      zh: '保持手腳距離不變，試著把重心往前移。圖上的兩端受力會跟著變，這裡算的是靜止撐住的情況。',
      en: 'At the top of a push-up, how much weight rests on your hands? Enter your weight, the distance between your hands and feet, and your center of mass to see how the load is shared.',
      fr: 'En position de pompe, bras tendus, quel poids repose sur vos mains ? Indiquez votre poids, la distance entre vos mains et vos pieds et la position de votre centre de gravité pour voir la répartition des appuis.',
      ja: '腕立て伏せで腕を伸ばして静止したとき、手と足にはそれぞれどれだけの重さがかかるでしょうか。体重、手と足の間隔、重心の位置を入力すると、両方にかかる力がわかります。',
    },
    audience: {
      zh: '自主訓練者與運動教練',
      en: 'People who train on their own and coaches',
      fr: 'Sportifs et entraîneurs',
      ja: 'トレーニングをする人とコーチ',
    },
    freeTierSummary: {
      zh: '免費試算力矩、安排進度及記錄訓練',
      en: 'Free estimates, progressions and training log',
      fr: 'Estimations, progressions et carnet d’entraînement gratuits',
      ja: '試算、練習段階の設定、トレーニング記録は無料',
    },
    paidPricingLabel: {
      zh: '運動員終身 Pro US$29（NT$950）· 教練版 US$99/年',
      en: 'Athlete Lifetime US$29 (NT$950) · Coach US$99/yr',
      fr: 'Athlète à vie US$29 (CA$39) · Coach US$99/an',
      ja: '買い切りPro US$29（NT$950）・コーチ版 US$99/年',
    },
    highlights: {
      zh: ['移動支撐點，對照受力圖與計算過程', '調整角度，比較肩、肘或膝的靜態力矩', '加入手機主畫面後，離線也能記錄每次訓練'],
      en: ['Move a support point and check the diagram against the calculation', 'Change the angle to compare static moments at the shoulder, elbow or knee', 'Add it to your home screen to log sessions offline'],
      fr: ['Déplacez un appui et comparez le schéma au calcul', 'Faites varier l’angle pour comparer les moments statiques à l’épaule, au coude ou au genou', 'Ajoutez l’outil à l’écran d’accueil pour noter vos séances hors ligne'],
      ja: ['支える位置を変えて、図と計算過程を確認', '角度を変えて肩・肘・膝にかかる静的モーメントを比較', 'ホーム画面に追加すればオフラインでも練習を記録可能'],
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
    "zh": "兩個人一起養的桌面寵物",
    "en": "A desktop pet for two",
    "fr": "Un animal de bureau à partager à deux",
    "ja": "ふたりで楽しむデスクトップペット"
  },
  "summary": {
    "zh": "你在桌面上移動寵物，連線的朋友也看得到。兩人可以在寵物房間裡聊天。",
    "en": "Move a pet across your desktop and a friend can follow it on theirs. You can chat in the same room.",
    "fr": "Déplacez l’animal sur votre bureau et votre ami le verra bouger sur le sien. Vous pouvez discuter dans la même pièce.",
    "ja": "デスクトップでペットを動かすと、相手の画面でも同じように動きます。ペットの部屋でチャットもできます。"
  },
  "audience": {
    "zh": "想一起養寵物的朋友",
    "en": "Friends on separate computers",
    "fr": "Amis sur deux ordinateurs",
    "ja": "別々のパソコンを使う友人同士"
  },
  "freeTierSummary": {
    "zh": "尚未提供公開網站",
    "en": "No public website yet",
    "fr": "Le site n’est pas encore public",
    "ja": "ウェブサイトは未公開です"
  },
  "paidPricingLabel": {
    "zh": "",
    "en": "",
    "fr": "",
    "ja": ""
  },
  "highlights": {
    "zh": [
      "兩台電腦連線前，需另行架設 Socket.IO 伺服器"
    ],
    "en": [
      "Pairing two computers requires a separate Socket.IO server"
    ],
    "fr": [
      "La connexion entre les deux ordinateurs nécessite un serveur Socket.IO distinct"
    ],
    "ja": [
      "2台の接続には別途Socket.IOサーバーが必要です"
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
  "status": "live",
  "liveUrl": "https://topomosaic.yfindstudio.com/",
  "launchLabel": {"zh":"開始遊戲","en":"Play now","fr":"Jouer","ja":"プレイする"},
  "name": {
    "zh": "TopoMosaic",
    "en": "TopoMosaic",
    "fr": "TopoMosaic",
    "ja": "TopoMosaic"
  },
  "tagline": {
    "zh": "沿著線索填出彩色格子",
    "en": "A logic puzzle about color sequences",
    "fr": "Un casse-tête de suites de couleurs",
    "ja": "色の並びを手がかりに解くパズル"
  },
  "summary": {
    "zh": "每條路徑都標出顏色的先後順序。兩條路徑交會時，哪個顏色能同時符合兩邊的線索？",
    "en": "Each path gives you a sequence of colors. Where two paths cross, which color fits both clues?",
    "fr": "Chaque chemin indique une suite de couleurs. À l’intersection de deux chemins, quelle couleur respecte les deux indices ?",
    "ja": "線ごとに色の順番が決まっています。2本の線が交わるマスには何色が入るでしょうか。"
  },
  "audience": {
    "zh": "喜歡數織與空間推理的玩家",
    "en": "Fans of grid puzzles",
    "fr": "Amateurs de jeux de logique",
    "ja": "マス目を埋めるパズルが好きな人"
  },
  "freeTierSummary": {
    "zh": "可在瀏覽器遊玩，進度保存在此裝置",
    "en": "Play in your browser. Progress stays on this device.",
    "fr": "Jouez dans votre navigateur. La progression reste sur cet appareil.",
    "ja": "ブラウザでプレイ。進行状況はこの端末に保存されます。"
  },
  "paidPricingLabel": {
    "zh": "",
    "en": "",
    "fr": "",
    "ja": ""
  },
  "highlights": {
    "zh": [
      "平面、立體和時間關卡都有提示，也能檢查哪些格子互相矛盾"
    ],
    "en": [
      "Hints and contradiction checks work on flat grids, in 3D and across time"
    ],
    "fr": [
      "Les indices et la détection des contradictions fonctionnent en 2D, en 3D et dans les grilles temporelles"
    ],
    "ja": [
      "平面・立体・時間軸のある問題でヒントと矛盾チェックを利用可能"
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
  "liveUrl": ENV.VITE_URL_OLFACTIER || "https://olfactier.yfindstudio.com/",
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
    "ja": "Olfactier"
  },
  "tagline": {
    "zh": "用手邊的材料，挑晚餐、調飲料或配香",
    "en": "A recipe notebook for food, drinks and fragrances",
    "fr": "Un carnet de recettes pour la cuisine, les boissons et les parfums",
    "ja": "料理・飲み物・香りのレシピノート"
  },
  "summary": {
    "zh": "晚餐不知道煮什麼？選主食，看看手邊的材料能做哪一道。調飲料或配香也能記下每次試的比例。",
    "en": "Halve the syrup in a drink recipe to see how the proportions and ingredient cost change.",
    "fr": "Divisez la quantité de sirop par deux dans une boisson pour voir comment évoluent les proportions et le coût des ingrédients.",
    "ja": "ドリンクのシロップを半分にすると、材料の割合と原価がどう変わるかを確認できます。"
  },
  "audience": {
    "zh": "料理、調飲與調香愛好者",
    "en": "Cooks, bartenders and perfumers",
    "fr": "Cuisiniers, barmans et parfumeurs",
    "ja": "料理や調香を楽しむ人"
  },
  "freeTierSummary": {
    "zh": "免費探索全部風格與試算；25 項庫存、5 筆日誌、3 份自訂配方",
    "en": "Free exploration and core calculator; up to 25 pantry items, 5 logs and 3 custom recipes",
    "fr": "Exploration et calculs de base gratuits ; jusqu'à 25 stocks, 5 notes et 3 recettes",
    "ja": "全スタイルの探索と基本計算は無料（在庫25件・日誌5件・自作3件まで）"
  },
  "paidPricingLabel": {
    "zh": "Creator Pro NT$220/30天（NT$1,890/年） · R&D Studio NT$760/30天（NT$7,290/年）",
    "en": "Creator Pro NT$220/30d (NT$1,890/yr) · R&D Studio NT$760/30d (NT$7,290/yr)",
    "fr": "Creator Pro NT$220/30j (NT$1,890/an) · R&D Studio NT$760/30j (NT$7,290/an)",
    "ja": "Creator Pro NT$220/30日（NT$1,890/年）・R&D Studio NT$760/30日（NT$7,290/年）"
  },
  "highlights": {
    "zh": [
      "可從 66 份料理、102 份飲品、56 份香氛範本和 259 種材料開始調配",
      "免費版可記錄 25 項庫存、5 篇日誌和 3 份自訂配方",
      "配方在本機處理，可備份成加密檔案"
    ],
    "en": [
      "259 ingredients and templates for 66 dishes, 102 drinks and 56 fragrances",
      "Save up to 25 inventory items, 5 journal entries and 3 recipes of your own",
      "Recipes stay on your device. You can save an encrypted backup."
    ],
    "fr": [
      "259 ingrédients et des modèles pour 66 plats, 102 boissons et 56 parfums",
      "Enregistrez jusqu’à 25 articles en stock, 5 notes et 3 recettes personnelles",
      "Les recettes restent sur votre appareil. Vous pouvez en faire une sauvegarde chiffrée."
    ],
    "ja": [
      "材料259種類と、料理66件・飲み物102件・香り56件のレシピ例",
      "在庫25件、日誌5件、自作レシピ3件まで保存可能",
      "レシピは端末内で処理し、暗号化してバックアップ可能"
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
    "zh": "棋盤的邊界也能改",
    "en": "Familiar games on unusual boards",
    "fr": "Les jeux classiques sur de nouveaux plateaux",
    "ja": "盤面を変えて遊ぶ定番ボードゲーム"
  },
  "summary": {
    "zh": "把棋盤的左右兩邊接起來，原本相隔最遠的兩格就成了鄰居。試下一盤圍棋，看看邊上的棋子還有幾口氣。",
    "en": "Join the left and right edges of the board and opposite sides become neighbors. Try a game of Go and count the liberties of a stone on the edge.",
    "fr": "Reliez les bords gauche et droit du plateau pour que les cases opposées se touchent. Au go, combien de libertés a désormais une pierre près du bord ?",
    "ja": "盤の左右をつなぐと、両端のマスが隣り合います。囲碁なら、端に置いた石の呼吸点はいくつになるでしょうか。"
  },
  "audience": {
    "zh": "喜歡棋類與數學的玩家",
    "en": "Board game and math enthusiasts",
    "fr": "Amateurs de jeux de plateau et de maths",
    "ja": "ボードゲームや数学が好きな人"
  },
  "freeTierSummary": {
    "zh": "網頁版與 Steam 版皆可遊玩",
    "en": "Available on the web and Steam",
    "fr": "Sur le Web et sur Steam",
    "ja": "ブラウザとSteamでプレイ可能"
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
      "西洋棋、圍棋、黑白棋、跳棋和 Hex 都有不同棋盤可選",
      "另有 2D、3D、4D 和時間變體，以及 Life 和科學實驗室",
      "在同一台裝置上對弈不用註冊"
    ],
    "en": [
      "Choose a board for chess, Go, Reversi, Jump or Hex",
      "Try 2D, 3D, 4D and time variants, or open Life and the science labs",
      "Play on the same device without an account"
    ],
    "fr": [
      "Choisissez un plateau pour les échecs, le go, Reversi, Jump ou Hex",
      "Variantes en 2D, 3D, 4D et dans le temps, avec Life et les laboratoires scientifiques",
      "Jouez sur le même appareil sans créer de compte"
    ],
    "ja": [
      "チェス・囲碁・リバーシ・Jump・Hexの盤面を選択",
      "2D・3D・4D・時間軸のある対局に加え、Lifeと科学実験も収録",
      "同じ端末での対局はアカウント不要"
    ]
  }
},
];
