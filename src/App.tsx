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
  const [preselectedNote, setPreselectedNote] = useState('');
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [copiedPhone, setCopiedPhone] = useState(false);


  const handleInquireProduct = (productName: string): void => {
    setPreselectedNote(
      pick4(
        lang,
        `對產品「${productName}」有興趣，想預約上線通知或討論客製化整合需求。`,
        `Interested in "${productName}" — requesting launch access or custom integration.`,
        `Intéressé par « ${productName} » — demande d’accès ou d’intégration.`,
        `「${productName}」の公開案内またはカスタム導入について相談希望。`
      )
    );
    const el = document.getElementById('services');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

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

  const intro = (
    <section className="studio-hero">
      <div className="studio-hero-copy">
        <p className="studio-kicker">YFIND DIGITAL STUDIO · {pick4(lang,'獨立軟體工作室','Independent software studio','Studio logiciel indépendant','独立ソフトウェアスタジオ')}</p>
        <h1 className="font-studio-serif"><EditableSectionText field="heading">{pick4(lang,'讓複雜的事，\n有清楚的做法。','Clarity for\ncomplex work.','De la clarté\npour vos projets.','複雑な仕事に、\n明確なかたちを。')}</EditableSectionText></h1>
        <p className="studio-hero-description"><EditableSectionText field="body">{pick4(lang,'從財稅決策、科學研究到風味創作，我們將專業知識做成實用軟體。為獨立工作者與專業團隊，設計值得長期使用的工具。','From tax decisions and scientific research to flavor creation, we turn specialist knowledge into practical software for independent professionals and teams.','De la fiscalité à la recherche et à la création culinaire, nous transformons les connaissances spécialisées en logiciels utiles aux indépendants et aux équipes.','税務判断、科学研究、風味の創作。専門知識を、個人とチームが長く使える実用的なソフトウェアにします。')}</EditableSectionText></p>
        <div className="studio-hero-actions"><a href="#products" className="studio-primary">{pick4(lang,'探索作品','Explore the work','Découvrir les projets','作品を見る')} <ArrowDownRight className="w-4 h-4"/></a><a href="#services">{pick4(lang,'討論你的專案','Discuss your project','Parlons de votre projet','プロジェクトの相談')} <ArrowUpRight className="w-4 h-4"/></a></div>
      </div>
      <aside className="studio-selected" aria-label="Selected products">
        <p className="studio-kicker">{pick4(lang,'精選作品 · 已公開','Selected work · Live','Sélection · En ligne','公開中の作品')}</p>
        {STUDIO_PRODUCTS.filter(p=>p.status==='live').map((p,n)=><a key={p.id} href={p.liveUrl} target="_blank" rel="noreferrer" className="studio-selected-item"><span className="studio-project-index">0{n+1}</span><div><h2>{pick4(lang,p.name.zh,p.name.en,p.name.fr,p.name.ja)}</h2><p>{pick4(lang,p.tagline.zh,p.tagline.en,p.tagline.fr,p.tagline.ja)}</p></div><ArrowUpRight aria-hidden="true" className="w-5 h-5"/></a>)}
        <div className="studio-principles"><span>{pick4(lang,'清楚的計算','Visible calculations','Calculs transparents','計算過程を明確に')}</span><span>{pick4(lang,'有目的的介面','Purposeful interfaces','Interfaces réfléchies','目的に沿う画面')}</span><span>{pick4(lang,'持續維護','Ongoing care','Suivi dans la durée','継続的な改善')}</span></div>
      </aside>
    </section>
  );
  const contact = (
        <section id="contact" className="border border-[#DBC39C]/40 bg-[#202D24] text-[#F4F0E6] p-6 sm:p-8 scroll-mt-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7 space-y-2">
              <span className="font-mono-spec text-[11px] uppercase tracking-widest text-[#FDE68A]">
                {pick4(lang, '04 · 聯絡又尋數位工作室', '04 · Contact YFind Digital Studio', '04 · Contacter YFind Digital Studio', '04 · お問い合わせ')}
              </span>
              <h2 className="font-studio-serif text-xl sm:text-2xl font-bold"><EditableSectionText field="heading">
                {pick4(
                  lang,
                  '有客製化網頁、精算軟體、自動化腳本或企業授權需求？',
                  'Need a custom web app, quantitative tool, automation pipeline, or team license?',
                  'Besoin d’une application sur mesure, d’automatisation ou d’une licence d’équipe ?',
                  'カスタムWeb開発・専門ツール・自動化・法人ライセンスのご相談はこちら'
                )}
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
                  {pick4(lang, '軟體暫不開放購買；客製服務另行報價', 'Software purchases unavailable; custom work quoted separately', 'Achat logiciel indisponible ; prestations sur devis', 'ソフトウェアは購入停止中・受託は個別見積')}
                </span>
              </div>
            </div>

            <div className="lg:col-span-5 bg-[#1C241F]/10 border border-white/20 p-4 space-y-3.5">
              <div className="space-y-2">
                <div>
                  <span className="font-mono-spec text-[10px] uppercase tracking-wider text-[#FDE68A] block">
                    {pick4(lang, '客服聯絡 Email', 'Customer service email', 'Courriel du service client', 'カスタマーサポートメール')}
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
                    {pick4(lang, '立即寫信聯絡', 'Send Email', 'Envoyer un courriel', 'メールを送る')}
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
                    {pick4(lang, '客服與專案聯絡電話', 'Direct Phone (Taiwan UTC+8)', 'Téléphone direct (Taïwan)', 'お問い合わせ電話（台湾）')}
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
  const sections={intro,contact,products:<ProductShowcase lang={lang} onInquireProduct={handleInquireProduct}/>,services:<ServicesQuotePanel lang={lang} preselectedNote={preselectedNote}/>,policies:<LegalPoliciesSection lang={lang}/>};
  const siteLinks = [
    ['#products', pick4(lang, '旗下產品', 'Products', 'Produits', '製品一覧')],
    ['#services', pick4(lang, '服務與報價', 'Services & Pricing', 'Services & Devis', 'サービス・見積')],
    ['#policies', pick4(lang, '付款與條款', 'Policies', 'Conditions', '規約・返金')],
    ['#contact', pick4(lang, '聯絡我們', 'Contact', 'Contact', 'お問い合わせ')],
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
              <p className="text-[11px] text-[#BEC5BB] leading-none mt-0.5">
                {pick4(
                  lang,
                  '客製化網頁系統・軟體解決方案・自動化工具建置',
                  'Custom Web Systems · Software Solutions · Automation Tools',
                  'Systèmes web · Logiciels métiers · Outils d’automatisation',
                  'カスタムWeb開発・専門ソフトウェア・自動化ツール'
                )}
              </p>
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
            <span className="ml-2">
              {pick4(
                lang,
                '客製化網頁與系統開發 · 軟體解決方案 · 自動化工具建置',
                'Custom Web Systems · Software Solutions · Automation Tooling',
                'Systèmes web · Solutions logicielles · Automatisation',
                'カスタムWeb開発・ソフトウェアソリューション・自動化ツール'
              )}
            </span>
          </div>
          <div className="font-mono-spec text-[11px] flex flex-wrap items-center gap-3">
            <a href="#products" className="hover:text-[#DBC39C]">{pick4(lang, '旗下產品', 'Products', 'Produits', '製品')}</a>
            <a href="#services" className="hover:text-[#DBC39C]">{pick4(lang, '報價試算', 'Pricing', 'Tarifs', '見積')}</a>
            <a href="#policies" className="hover:text-[#DBC39C]">{pick4(lang, '退費與隱私條款', 'Refund & Privacy', 'Conditions', '規約')}</a>
            <span className="inline-flex flex-wrap gap-x-2 gap-y-1 text-sm">{pick4(lang, '客服聯絡 Email', 'Customer service email', 'Courriel du service client', 'カスタマーサポートメール')}<a href={`mailto:${STUDIO_CONFIG.contactEmail}`} className="underline underline-offset-4 break-all hover:text-[#DBC39C]">{STUDIO_CONFIG.contactEmail}</a></span>
            <a href={STUDIO_CONFIG.contactPhoneHref} className="hover:text-[#DBC39C] tabular-nums">{STUDIO_CONFIG.contactPhoneLocal}</a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default App;
