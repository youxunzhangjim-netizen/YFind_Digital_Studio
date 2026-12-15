import { EditableSectionText } from './StudioCanvas';
import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Check, Clock, Search } from 'lucide-react';
import { STUDIO_PRODUCTS } from '../config/studioConfig';
import { filterStudioProducts, sanitizeProductUrl } from '../engine/productCatalog';
import { pick4, pickStudioLang, ProductCategory, StudioLang } from '../engine/studioTypes';

interface Props {
  lang: StudioLang;
  onInquireProduct: (productName: string) => void;
}

export const ProductShowcase: React.FC<Props> = ({ lang }) => {
  const [category, setCategory] = useState<ProductCategory>('all');
  const [query, setQuery] = useState('');

  const visibleProducts = useMemo(
    () => filterStudioProducts(STUDIO_PRODUCTS, category, query),
    [category, query]
  );

  const categories: ReadonlyArray<{ id: ProductCategory; zh: string; en: string; fr: string; ja: string }> = [
    { id: 'all', zh: `全部作品 (${STUDIO_PRODUCTS.length})`, en: `All Projects (${STUDIO_PRODUCTS.length})`, fr: `Tous (${STUDIO_PRODUCTS.length})`, ja: `すべて (${STUDIO_PRODUCTS.length})` },
    { id: 'tax_property', zh: '跨國財稅與不動產', en: 'Tax & Real Estate', fr: 'Fiscalité & Immobilier', ja: '税務・不動産' },
    { id: 'research_hardware', zh: '科研繪圖與硬體工程', en: 'Research & Hardware', fr: 'Recherche & Matériel', ja: '研究作図・ハードウェア' },
    { id: 'creative_tools', zh: '互動與創意工具', en: 'Creative & Interactive', fr: 'Création et interaction', ja: '創作・インタラクティブ' },
    { id: 'biomechanics', zh: '運動力學 PWA', en: 'Biomechanics PWA', fr: 'Biomécanique PWA', ja: '生体力学 PWA' },
  ];

  return (
    <section id="products" className="space-y-4 scroll-mt-20">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#3D493F] pb-3">
        <div>
          <span className="font-mono-spec text-[11px] uppercase tracking-widest text-[#D9B48A] font-semibold">
            {pick4(lang, '01 · 旗下產品與作品集', '01 · Software Catalog & Portfolio', '01 · Produits et Portfolio', '01 · 開発プロダクト・実績')}
          </span>
          <h2 className="font-studio-serif text-xl sm:text-2xl font-bold text-[#F4F0E6] mt-0.5"><EditableSectionText field="heading">
            {pick4(
              lang,
              '自主研發的專業網路工具與商用軟體',
              'Production Web Tools & Commercial Software Suite',
              'Logiciels professionnels et outils web en production',
              '自社開発のプロ向けWebツール・商用ソフトウェア'
            )}
          </EditableSectionText></h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#BEC5BB] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              aria-label={pick4(lang, '搜尋產品或技術關鍵字', 'Filter products', 'Rechercher un produit', '製品を検索')}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={pick4(lang, '搜尋產品／關鍵字…', 'Search tools…', 'Filtrer…', 'キーワード検索…')}
              className="pl-8 pr-3 py-1.5 text-xs border border-[#3D493F] bg-[#1C241F] text-[#F4F0E6] w-48 sm:w-56"
            />
          </div>
        </div>
      </div>

      {/* Category Filter Strip */}
      <div className="flex flex-wrap items-center gap-1.5 text-xs font-mono-spec">
        {categories.map((c) => {
          const active = category === c.id;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategory(c.id)}
              className={`px-3 py-1.5 border cursor-pointer transition-colors ${
                active
                  ? 'border-[#DBC39C] bg-[#DBC39C] text-[#142018] font-semibold'
                  : 'border-[#3D493F] bg-[#1C241F] text-[#BEC5BB] hover:border-[#DBC39C] hover:text-[#F4F0E6]'
              }`}
            >
              {pick4(lang, c.zh, c.en, c.fr, c.ja)}
            </button>
          );
        })}
      </div>

      {/* Architectural Hairline Product Grid */}
      {visibleProducts.length === 0 ? (
        <div className="p-8 border border-[#3D493F] bg-[#1C241F] text-center text-xs text-[#BEC5BB]">
          {pick4(lang, '找不到符合條件的產品，請清除篩選條件。', 'No matching products. Clear filter to view all tools.', 'Aucun produit trouvé.', '該当する製品がありません。')}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 border-t border-l border-[#3D493F] bg-[#1C241F]">
          {visibleProducts.map((product) => {
            const safeUrl = sanitizeProductUrl(product.liveUrl);
            const steamUrl = sanitizeProductUrl(product.steamUrl ?? '');
            const isLive = product.status === 'live' && safeUrl !== null;
            const highlights = product.highlights.zh.map((zh,i)=>pick4(lang,zh,product.highlights.en[i]??'',product.highlights.fr[i]??'',product.highlights.ja[i]??''));

            return (
              <article
                key={product.id}
                data-product-id={product.id}
                className="lg:last:odd:col-span-2 p-5 sm:p-6 border-r border-b border-[#3D493F] flex flex-col justify-between gap-4 hover:bg-[#111714]/50 transition-colors"
              >
                <div className="space-y-3">
                  {/* Top Meta Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-mono-spec text-[11px]">
                      <span className="px-1.5 py-0.5 border border-[#3D493F] bg-[#222B24] text-[#F4F0E6] font-semibold">
                        {product.slotCode}
                      </span>
                      {isLive ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 border border-[#AED2B6]/35 bg-[#24372B] text-[#AED2B6] font-bold">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#AED2B6]" />
                          {pick4(lang, 'LIVE 線上運作中', 'LIVE ONLINE', 'EN LIGNE', '公開中 LIVE')}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 border border-[#D9B48A]/35 bg-[#332C22] text-[#E3BD8E] font-semibold">
                          <Clock className="w-3 h-3" />
                          {pick4(lang, '作品展示・尚未上線', 'PROJECT / NOT LIVE', 'BIENTÔT EN LIGNE', '公開準備中')}
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-[#BEC5BB]">{pickStudioLang(lang, product.audience)}</span>
                  </div>

                  {/* Product Title & Summary */}
                  <div>
                    <h3 className="font-studio-serif text-lg font-bold text-[#F4F0E6] leading-snug">
                      {pickStudioLang(lang, product.name)}
                    </h3>
                    <p className="text-xs font-semibold text-[#DBC39C] mt-0.5">
                      {pickStudioLang(lang, product.tagline)}
                    </p>
                    <p className="text-xs text-[#BEC5BB] leading-relaxed mt-2">
                      {pickStudioLang(lang, product.summary)}
                    </p>
                  </div>

                  {/* Key Highlights */}
                  <ul className="space-y-1 text-xs text-[#F4F0E6]">
                    {highlights.map((line) => (
                      <li key={line} className="flex items-start gap-1.5">
                        <Check className="w-3.5 h-3.5 text-[#DBC39C] shrink-0 mt-0.5" />
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Pricing + Launch Action Footer */}
                <div className="pt-3.5 border-t border-[#222B24] space-y-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                    <span className="text-[#BEC5BB]">{pickStudioLang(lang, product.freeTierSummary)}</span>
                    <span data-purchase-status={product.availability === 'free-to-play' ? 'free' : 'unavailable'} className="font-mono-spec font-bold text-[#D9B48A] tabular-nums">
                      {product.availability === 'free-to-play'
                        ? pick4(lang, '免費遊玩', 'Free to play', 'Jouer gratuitement', '無料でプレイ')
                        : pick4(lang, '暫不開放購買', 'Not open for purchase', 'Achat indisponible pour le moment', '現在は購入できません')}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1 font-mono-spec text-[10px] text-[#BEC5BB]">
                      {product.techTags.map((tag) => (
                        <span key={tag} className="px-1.5 py-0.5 bg-[#111714] border border-[#3D493F]">
                          {tag}
                        </span>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                    {steamUrl && (
                      <a href={steamUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#DBC39C] text-[#DBC39C] text-xs font-semibold hover:bg-[#222B24] transition-colors">
                        {pick4(lang, '前往 Steam', 'View on Steam', 'Voir sur Steam', 'Steamで見る')}
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </a>
                    )}
                    {isLive && safeUrl ? (
                      <a
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#DBC39C] text-[#142018] text-xs font-semibold hover:bg-[#E8D8BC] transition-colors shrink-0"
                      >
                        {product.launchLabel
                          ? pickStudioLang(lang, product.launchLabel)
                          : pick4(lang, '前往線上試用', 'Open Live App', 'Ouvrir l’outil', 'オンラインで開く')}
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </a>
                    ) : (
                      <button
                        type="button"
                        disabled aria-disabled="true"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#DBC39C] text-[#DBC39C] bg-[#1C241F] text-xs font-semibold cursor-not-allowed shrink-0"
                      >
                        {pick4(lang, '暫不開放購買', 'Not open for purchase', 'Achat indisponible pour le moment', '現在は購入できません')}
                      </button>
                    )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
