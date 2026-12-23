import { EditableSectionText } from './StudioCanvas';
import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Search } from 'lucide-react';
import { STUDIO_PRODUCTS } from '../config/studioConfig';
import { filterStudioProducts, sanitizeProductUrl } from '../engine/productCatalog';
import { pick4, pickStudioLang, ProductCategory, StudioLang } from '../engine/studioTypes';

interface Props {
  lang: StudioLang;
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
    { id: 'creative_tools', zh: '創作與遊戲', en: 'Creative tools and games', fr: 'Création et jeux', ja: '創作とゲーム' },
    { id: 'biomechanics', zh: '運動力學', en: 'Biomechanics', fr: 'Biomécanique', ja: '生体力学' },
  ];

  return (
    <section id="products" className="space-y-4 scroll-mt-20">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#3D493F] pb-3">
        <div>
          <span className="font-mono-spec text-[11px] uppercase tracking-widest text-[#D9B48A] font-semibold">
            {pick4(lang, "01 · 作品", "01 · Work", "01 · Projets", "01 · 作品")}
          </span>
          <h2 className="font-studio-serif text-xl sm:text-2xl font-bold text-[#F4F0E6] mt-0.5"><EditableSectionText field="heading">
            {pick4(lang, "軟體與遊戲選集", "Selected software and games", "Logiciels et jeux", "ソフトとゲーム")}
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
              placeholder={pick4(lang, "搜尋名稱或用途", "Search by name or task", "Nom ou usage", "名前や用途で検索")}
              className="pl-8 pr-3 py-1.5 text-xs border border-[#3D493F] bg-[#1C241F] text-[#F4F0E6] w-48 sm:w-56"
            />
          </div>
        </div>
      </div>

      <p className="text-sm text-[#BEC5BB]">{pick4(lang, "軟體目前只提供免費版，暫不開放購買。", "Only free editions are available. Paid plans are closed.", "Seules les versions gratuites sont disponibles pour le moment.", "現在は無料版のみ公開しています。購入の受付は休止中です。")}</p>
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
          {pick4(lang, "找不到符合的作品。試試其他關鍵字，或改選「全部」。", "No matches. Try another word or select All.", "Aucun résultat. Essayez un autre mot ou choisissez « Tous ».", "見つかりません。別の語句で検索するか「すべて」を選んでください。")}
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
                data-purchase-status={product.availability === 'free-to-play' ? 'free' : 'unavailable'}
                className="lg:last:odd:col-span-2 p-5 sm:p-6 border-r border-b border-[#3D493F] flex flex-col justify-between gap-4 hover:bg-[#111714]/50 transition-colors"
              >
                <div className="space-y-3">
                  <p className="text-xs text-[#BEC5BB]">{pickStudioLang(lang, product.audience)}</p>
                  <div>
                    <h3 className="font-studio-serif text-lg font-bold text-[#F4F0E6] leading-snug">
                      {pickStudioLang(lang, product.name)}
                    </h3>
                    <p className="text-xs font-semibold text-[#DBC39C] mt-0.5">
                      {pickStudioLang(lang, product.tagline)}
                    </p>
                    <p className="text-sm text-[#BEC5BB] leading-relaxed mt-2">
                      {pickStudioLang(lang, product.summary)}
                    </p>
                  </div>

                  {/* Key Highlights */}
                  <ul className="space-y-1.5 pl-4 list-disc marker:text-[#DBC39C] text-[13px] text-[#F4F0E6]">
                    {highlights.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                </div>

                {/* Pricing + Launch Action Footer */}
                <div className="pt-3.5 border-t border-[#222B24] space-y-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                    <span className="text-[#BEC5BB]">{pickStudioLang(lang, product.freeTierSummary)}</span>
                    {product.availability === 'free-to-play' && <span className="text-[#D9B48A]">{pick4(lang, '免費遊玩', 'Free to play', 'Jouer gratuitement', '無料でプレイ')}</span>}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">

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
                          : steamUrl ? pick4(lang, '網頁版', 'Play in browser', 'Jouer en ligne', 'ブラウザで遊ぶ') : pick4(lang, "開啟工具", "Open tool", "Ouvrir", "ツールを開く")}
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </a>
                    ) : (
                      <button
                        type="button"
                        disabled aria-disabled="true"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#DBC39C] text-[#DBC39C] bg-[#1C241F] text-xs font-semibold cursor-not-allowed shrink-0"
                      >
                        {pick4(lang, "尚未公開", "Not yet available", "Pas encore disponible", "公開準備中")}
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
