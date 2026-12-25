import layoutFile from './config/siteLayout.json';
import { parseSiteLayout,isLocalEditorHost } from './engine/siteLayout';
import { StudioCanvas,EditableSectionText } from './components/StudioCanvas';
import React, { lazy, Suspense, useState, useEffect } from 'react';
import {
  ArrowUpRight,
  ArrowDownRight,
  Check,
  Copy,
  CreditCard,
  Globe,
  Mail,
  MapPin,
  Menu,
  Phone,
} from 'lucide-react';
import { STUDIO_CONFIG, STUDIO_PRODUCTS } from './config/studioConfig';
import { pick4, parseStudioLang, StudioLang } from './engine/studioTypes';
import { LearningDirectory } from './components/LearningDirectory';
import { ResearchBriefsDirectory } from './components/ResearchBriefsDirectory';
import { GameDirectory } from './components/GameDirectory';
import { ProductShowcase } from './components/ProductShowcase';
import { ServicesQuotePanel } from './components/ServicesQuotePanel';
import { LegalPoliciesSection } from './components/LegalPoliciesSection';

const LocalEditor=import.meta.env.DEV?lazy(()=>import('./editor/StudioEditor')):null;

function readInitialLang(): StudioLang {
  try {
    const q = new URLSearchParams(window.location.search).get('lang');
    return parseStudioLang(q);
  } catch (err) {
    console.warn('Language query fallback:', err);
    return 'zh-TW';
  }
}

export const App: React.FC = () => {
  const [lang, setLang] = useState<StudioLang>(() => readInitialLang());
  useEffect(()=>{document.documentElement.lang=lang;},[lang]);
  const changeLanguage=(next:StudioLang)=>{setLang(next);const url=new URL(window.location.href);url.searchParams.set('lang',next);window.history.replaceState(null,'',url);};
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [copiedPhone, setCopiedPhone] = useState(false);


  const handleCopyEmail = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(STUDIO_CONFIG.contactEmail);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 1800);
    } catch (err) {
      console.warn('Email copy fallback:', err);
    }
  };

  const handleCopyPhone = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(STUDIO_CONFIG.contactPhoneLocal);
      setCopiedPhone(true);
      setTimeout(() => setCopiedPhone(false), 1800);
    } catch (err) {
      console.warn('Phone copy fallback:', err);
    }
  };

  const featureLinks = new Map([
    ['DeedMetric', 'https://deedmetric.yfindstudio.com/'],
    ['Topological Board Game', 'https://topoboardgame.vercel.app/'],
  ]);
  const intro = (
    <section className="studio-hero">
      <div className="studio-hero-copy">
        <p className="studio-kicker">{pick4(lang, "軟體與遊戲", "Software and games", "Logiciels et jeux", "ソフトとゲーム")}</p>
        <h1 className="font-studio-serif"><EditableSectionText field="heading">{pick4(lang, "又尋數位工作室", "YFind Digital Studio", "YFind Digital Studio", "YFind Digital Studio")}</EditableSectionText></h1>
        <p className="studio-hero-description"><EditableSectionText field="body">{pick4(lang, "我在台灣寫軟體，也做遊戲。房子賣 1,500 萬，房貸剩 600 萬，交屋時真能拿到 900 萬嗎？用 DeedMetric 算算看。在 Topological Board Game 裡，棋盤的左右兩邊可以只差一步。", "I write software and make games in Taiwan. How much will you keep after selling your home, paying taxes and fees, and paying off your mortgage? Try DeedMetric. In Topological Board Game, the left and right edges of the board can be just one move apart.", "Je crée des logiciels et des jeux à Taïwan. Après la vente de votre logement, combien vous restera-t-il une fois les impôts, les frais et le prêt réglés ? Faites le calcul avec DeedMetric. Dans Topological Board Game, un seul coup peut suffire pour passer du bord gauche au bord droit.", "台湾でソフトウェアを開発し、ゲームも作っています。家を売って税金や諸費用を払い、住宅ローンを完済したら、手元にいくら残るでしょうか。DeedMetric で試算できます。Topological Board Game では、盤の左端から右端まで、たった一手で移動できることがあります。").split(/(Topological Board Game|DeedMetric|[\d,]+ [萬万])/).map((part) => {
          if (/^[\d,]+ [萬万]$/.test(part)) return <span key={part} className="whitespace-nowrap">{part}</span>;
          const href = featureLinks.get(part);
          return href ? <a key={part} href={href} target="_blank" rel="noopener noreferrer">{part}</a> : part;
        })}</EditableSectionText></p>
        <div className="studio-hero-actions"><a href="#products" className="studio-primary">{pick4(lang, "軟體作品", "Software", "Logiciels", "ソフト一覧")} <ArrowDownRight className="w-4 h-4"/></a><a href="#learn">{pick4(lang,'學習與練習','Learn and practice','Apprendre et pratiquer','学習と練習')} <ArrowDownRight className="w-4 h-4"/></a><a href="#games">{pick4(lang,'瀏覽器遊戲','Browser games','Jeux sur navigateur','ブラウザゲーム')} <ArrowDownRight className="w-4 h-4"/></a><a href="#services">{pick4(lang, "委託開發", "Request a quote", "Demander un devis", "開発の相談")} <ArrowUpRight className="w-4 h-4"/></a></div>
      </div>
      <aside className="studio-selected" aria-label="Selected products">
        <p className="studio-kicker">{pick4(lang, "線上工具", "Online tools", "Outils en ligne", "オンラインツール")}</p>
        {STUDIO_PRODUCTS.filter(p=>p.status==='live' && p.id!=='topomosaic' && p.id!=='topological-board-game').map((p,n)=><a key={p.id} href={p.liveUrl} target="_blank" rel="noreferrer" className="studio-selected-item"><span className="studio-project-index">0{n+1}</span><div><h2>{pick4(lang,p.name.zh,p.name.en,p.name.fr,p.name.ja)}</h2><p>{pick4(lang,p.tagline.zh,p.tagline.en,p.tagline.fr,p.tagline.ja)}</p></div><ArrowUpRight aria-hidden="true" className="w-5 h-5"/></a>)}
      </aside>
    </section>
  );
  const contact = (
        <section id="contact" className="border border-[#DBC39C]/40 bg-[#202D24] text-[#F4F0E6] p-6 sm:p-8 scroll-mt-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7 space-y-2">
              <span className="font-mono-spec text-[11px] uppercase tracking-widest text-[#FDE68A]">
                {pick4(lang, "04 · 聯絡", "04 · Contact", "04 · Contact", "04 · お問い合わせ")}
              </span>
              <h2 className="font-studio-serif text-xl sm:text-2xl font-bold"><EditableSectionText field="heading">
                {pick4(lang, "有個步驟每週都在重做？寫信告訴我輸入的是什麼、最後要交出什麼。", "Tell me how you do the work today and which step takes the most time.", "Expliquez-moi comment vous travaillez et quelle étape vous prend le plus de temps.", "今の作業の進め方と、いちばん時間がかかるところをお聞かせください。")}
              </EditableSectionText></h2>
              <p className="text-xs text-[#B8C4BA] leading-relaxed"><EditableSectionText field="body">
                {pick4(
                  lang,
                  STUDIO_CONFIG.businessHoursZh,
                  STUDIO_CONFIG.businessHoursEn,
                  STUDIO_CONFIG.businessHoursFr,
                  STUDIO_CONFIG.businessHoursJa
                )}
              </EditableSectionText></p>
              <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-[#B8C4BA]">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#FDE68A]" />
                  {pick4(lang, STUDIO_CONFIG.locationZh, STUDIO_CONFIG.locationEn, STUDIO_CONFIG.locationFr, STUDIO_CONFIG.locationJa)}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CreditCard className="w-3.5 h-3.5 text-[#FDE68A]" />
                  {pick4(lang, "目前只開放免費版。委託開發另行報價。", "Only free editions are available. I quote custom projects separately.", "Seules les versions gratuites sont disponibles. Développement sur devis.", "現在は無料版のみ公開中です。受託開発は個別にお見積もりします。")}
                </span>
              </div>
            </div>

            <div className="lg:col-span-5 bg-[#1C241F]/10 border border-white/20 p-4 space-y-3.5">
              <div className="space-y-2">
                <div>
                  <span className="font-mono-spec text-[10px] uppercase tracking-wider text-[#FDE68A] block">
                    {pick4(lang, "聯絡信箱", "Email", "Courriel", "メール")}
                  </span>
                  <span className="font-mono-spec text-sm sm:text-base font-bold text-white break-all">
                    {STUDIO_CONFIG.contactEmail}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <a
                    href={`mailto:${STUDIO_CONFIG.contactEmail}`}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-[#1C241F] text-[#DBC39C] text-xs font-bold hover:bg-[#222B24] transition-colors"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    {pick4(lang, "寫信", "Write an email", "Écrire", "メールを書く")}
                  </a>
                  <button
                    type="button"
                    onClick={() => void handleCopyEmail()}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 border border-white/40 text-white text-xs font-semibold hover:bg-[#1C241F]/10 cursor-pointer"
                  >
                    {copiedEmail ? <Check className="w-3.5 h-3.5 text-[#86EFAC]" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedEmail
                      ? pick4(lang, '已複製', 'Copied', 'Copié', '済')
                      : pick4(lang, '複製信箱', 'Copy', 'Copier', 'コピー')}
                  </button>
                </div>
              </div>

              <div className="pt-3 border-t border-white/20 space-y-2">
                <div>
                  <span className="font-mono-spec text-[10px] uppercase tracking-wider text-[#FDE68A] block">
                    {pick4(lang, "聯絡電話", "Phone", "Téléphone", "電話")}
                  </span>
                  <span className="font-mono-spec text-sm sm:text-base font-bold text-white tabular-nums">
                    {STUDIO_CONFIG.contactPhoneLocal}
                    <span className="ml-2 text-xs font-normal text-[#B8C4BA]">({STUDIO_CONFIG.contactPhoneIntl})</span>
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <a
                    href={STUDIO_CONFIG.contactPhoneHref}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 border border-white/60 bg-[#1C241F]/15 text-white text-xs font-semibold hover:bg-[#1C241F]/25 transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    {pick4(lang, '直接撥打電話', 'Call Studio', 'Appeler', '電話をかける')}
                  </a>
                  <button
                    type="button"
                    onClick={() => void handleCopyPhone()}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 border border-white/40 text-white text-xs font-semibold hover:bg-[#1C241F]/10 cursor-pointer"
                  >
                    {copiedPhone ? <Check className="w-3.5 h-3.5 text-[#86EFAC]" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedPhone
                      ? pick4(lang, '已複製', 'Copied', 'Copié', '済')
                      : pick4(lang, '複製電話', 'Copy', 'Copier', 'コピー')}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
  );
  const layout=parseSiteLayout(layoutFile);
  const sections={intro,contact,products:<><ProductShowcase lang={lang}/><LearningDirectory lang={lang}/><ResearchBriefsDirectory lang={lang}/><GameDirectory lang={lang}/></>,services:<ServicesQuotePanel lang={lang}/>,policies:<LegalPoliciesSection lang={lang}/>};
  const siteLinks = [
    ['#products', pick4(lang, "作品", "Work", "Projets", "作品")],
    ['#services', pick4(lang, "開發與報價", "Custom work", "Devis", "受託開発")],
    ['#policies', pick4(lang, "服務條款", "Terms", "Conditions", "利用規約")],
    ['#contact', pick4(lang, "聯絡", "Contact", "Contact", "お問い合わせ")],
  ] as const;
  const navigationLabel = pick4(lang, '工作室導覽', 'Studio navigation', 'Navigation du studio', 'スタジオのナビゲーション');
  if(LocalEditor&&isLocalEditorHost(window.location.host)&&new URLSearchParams(window.location.search).get('edit')==='1')return <Suspense fallback={<p>載入本機版面編輯器…</p>}><LocalEditor initial={layout} sections={sections}/></Suspense>;
  return (
    <div className="studio-site min-h-screen bg-[#111714] text-[#F4F0E6] flex flex-col">
      {/* Sticky Architectural Masthead */}
      <header className="sticky top-0 z-30 border-b border-[#3D493F] bg-[#1C241F]/95 backdrop-blur-xs">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <a href="#top" className="flex items-center gap-2.5 group">
            <div>
              <div className="flex items-baseline gap-2">
                <span className="font-studio-serif text-base sm:text-lg font-bold tracking-tight text-[#F4F0E6]">
                  {STUDIO_CONFIG.brandZh}
                </span>
                <span className="hidden sm:inline font-mono-spec text-[11px] text-[#BEC5BB]">
                  {STUDIO_CONFIG.brandEn}
                </span>
              </div>
            </div>
          </a>

          <div className="flex flex-wrap items-center gap-3">
            <nav aria-label={navigationLabel} className="hidden md:flex items-center gap-4 text-xs font-semibold text-[#BEC5BB]">
              {siteLinks.map(([href, label]) => <a key={href} href={href} className="hover:text-[#DBC39C]">{label}</a>)}
            </nav>

            {/* Language selector (default Traditional Chinese) */}
            <div
              className="inline-flex items-center border border-[#3D493F] bg-[#111714] font-mono-spec text-xs"
              role="group"
              aria-label="Language selector"
            >
              <span className="px-1.5 py-1 text-[#DBC39C] border-r border-[#3D493F] inline-flex items-center">
                <Globe className="w-3.5 h-3.5" />
              </span>
              {(
                [
                  { id: 'zh-TW', label: '繁中' },
                  { id: 'zh-CN', label: '简中' },
                  { id: 'en', label: 'EN' },
                  { id: 'fr', label: 'FR' },
                  { id: 'es', label: 'ES' },
                  { id: 'ja', label: '日本語' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => changeLanguage(opt.id)}
                  aria-pressed={lang === opt.id}
                  className={`px-2 py-1 cursor-pointer transition-colors ${
                    lang === opt.id
                      ? 'bg-[#DBC39C] text-[#142018] font-bold'
                      : 'text-[#BEC5BB] hover:text-[#F4F0E6]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <details
              className="studio-mobile-nav md:hidden"
              onKeyDown={(event) => {
                if (event.key !== 'Escape' || !event.currentTarget.open) return;
                event.currentTarget.open = false;
                event.currentTarget.querySelector('summary')?.focus();
              }}
            >
              <summary aria-label={navigationLabel}>
                <Menu size={16} aria-hidden="true" />
                {pick4(lang, '選單', 'Menu', 'Menu', 'メニュー')}
              </summary>
              <nav aria-label={navigationLabel}>
                {siteLinks.map(([href, label]) => (
                  <a key={href} href={href} onClick={(event) => event.currentTarget.closest('details')?.removeAttribute('open')}>
                    {label}
                  </a>
                ))}
              </nav>
            </details>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1 w-full mx-auto px-4 sm:px-6 py-8"><StudioCanvas data={layout} sections={sections}/></main>
      {import.meta.env.DEV&&isLocalEditorHost(window.location.host)&&<a className="studio-edit-link no-print" href="/?edit=1">{pick4(lang,'編輯主站版面','Edit studio layout','Modifier la mise en page','レイアウトを編集')}</a>}

      {/* Clean Statutory Footer */}
      <footer className="border-t border-[#3D493F] bg-[#1C241F] py-5 text-xs text-[#BEC5BB]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <strong className="text-[#F4F0E6]">
              © 2026 {STUDIO_CONFIG.brandZh} · {STUDIO_CONFIG.brandEn}
            </strong>
          </div>
          <div className="font-mono-spec text-[11px] flex flex-wrap items-center gap-3">
            <a href="#products" className="hover:text-[#DBC39C]">{pick4(lang, "作品", "Work", "Projets", "作品")}</a>
            <a href="https://www.threads.com/@yfind_digital_studio" rel="noopener noreferrer" target="_blank" className="hover:text-[#DBC39C]">Threads</a>
            <a href="#services" className="hover:text-[#DBC39C]">{pick4(lang, '報價試算', 'Pricing', 'Tarifs', '見積')}</a>
            <a href="#policies" className="hover:text-[#DBC39C]">{pick4(lang, '退費與隱私條款', 'Refund & Privacy', 'Conditions', '規約')}</a>
            <span className="inline-flex flex-wrap gap-x-2 gap-y-1 text-sm">{pick4(lang, "聯絡信箱", "Email", "Courriel", "メール")}<a href={`mailto:${STUDIO_CONFIG.contactEmail}`} className="underline underline-offset-4 break-all hover:text-[#DBC39C]">{STUDIO_CONFIG.contactEmail}</a></span>
            <a href={STUDIO_CONFIG.contactPhoneHref} className="hover:text-[#DBC39C] tabular-nums">{STUDIO_CONFIG.contactPhoneLocal}</a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default App;
