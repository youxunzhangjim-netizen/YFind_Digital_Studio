import { useEffect, useRef } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { GAMES, PREVIOUS_TOOLS } from '../config/games';
import { pick4, type StudioLang } from '../engine/studioTypes';

export function GameDirectory({lang}: {lang: StudioLang}) {
  const section = useRef<HTMLElement>(null);
  useEffect(() => {
    // The initial hash can arrive before React has mounted the catalog.
    if (location.hash === '#games') section.current?.scrollIntoView();
  }, []);

  return (
    <section id="games" ref={section} aria-labelledby="games-title" className="mt-14 scroll-mt-24">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <h2 id="games-title" className="font-studio-serif text-2xl text-[#F4F0E6]">
          {pick4(lang, '瀏覽器遊戲', 'Browser games', 'Jeux sur navigateur', 'ブラウザゲーム')}
        </h2>
        <a className="inline-flex items-center gap-2 py-2 text-sm text-[#DBC39C] underline underline-offset-4 hover:text-[#F4F0E6]"
           href="https://press.yfindstudio.com/" target="_blank" rel="noopener noreferrer">
          {pick4(lang, '遊戲介紹與媒體包', 'Game press kits', 'Dossiers de presse des jeux', 'ゲームのプレスキット')}
          <ArrowUpRight size={15} aria-hidden="true" />
        </a>
      </div>
      <ul className="mt-4 grid grid-cols-1 gap-x-12 md:grid-cols-2">
        {GAMES.map(({host, title, zh}) => (
          <li key={host} className="border-t border-[#3D493F]">
            <a href={'https://' + host + '.yfindstudio.com/'} target="_blank" rel="noopener noreferrer"
               className="flex min-h-14 items-center justify-between gap-4 py-2 text-[#F4F0E6] hover:text-[#DBC39C]">
              <span className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                {lang.startsWith('zh') && <span className="font-studio-serif">{pick4(lang, zh, title, title, title)}</span>}
                <span lang="en" className={lang.startsWith('zh') ? 'text-sm text-[#BEC5BB]' : 'font-studio-serif'}>{title}</span>
              </span>
              <ArrowUpRight size={16} className="shrink-0 text-[#D9B48A]" aria-hidden="true" />
            </a>
          </li>
        ))}
      </ul>
      <details className="mt-4 border-t border-[#3D493F] text-sm text-[#BEC5BB]">
        <summary className="cursor-pointer py-4 text-[#DBC39C]">
          {pick4(lang, '找回舊站的存檔與資料', 'Previous site links and local saves', 'Anciens sites et sauvegardes locales', '旧サイトと保存データ')}
        </summary>
        <p>{pick4(lang, '換網址前的資料仍在原來的瀏覽器。請用同一台裝置和瀏覽器開啟舊站，清除資料前先備份。', 'Use the same browser and device to open your previous site. Back up your data before clearing the browser.', 'Ouvrez l’ancien site dans le même navigateur sur le même appareil. Sauvegardez vos données avant de les effacer.', '以前と同じ端末とブラウザで旧サイトを開いてください。データを消去する前にバックアップしてください。')}</p>
        {[PREVIOUS_TOOLS, GAMES].map(group => (
          <ul key={group[0].worker} className="mt-2 flex flex-wrap gap-x-5">
            {group.map(({worker,title}) => (
              <li key={worker}>
                <a href={'https://' + worker + '.youxunzhangjim.workers.dev/'} target="_blank" rel="noopener noreferrer"
                   className="inline-block py-3 underline underline-offset-4 hover:text-[#F4F0E6]">{title}</a>
              </li>
            ))}
          </ul>
        ))}
      </details>
    </section>
  );
}
