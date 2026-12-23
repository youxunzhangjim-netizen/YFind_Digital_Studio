import { ArrowUpRight } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { pick4, type StudioLang } from '../engine/studioTypes';
import { STUDY } from '../config/games';

export function LearningDirectory({lang}: {lang: StudioLang}) {
  const section = useRef<HTMLElement>(null);
  useEffect(() => {
    if (location.hash === '#learn') section.current?.scrollIntoView();
  }, []);
  return (
    <section id="learn" ref={section} aria-labelledby="learn-heading" className="mt-14 scroll-mt-24">
      <h2 className="font-studio-serif text-2xl text-[#F4F0E6]" id="learn-heading">
        {pick4(lang, '學習與練習', 'Learn and practice', 'Apprendre et pratiquer', '学習と練習')}
      </h2>
      <ul className="mt-4 grid grid-cols-1 gap-x-10 md:grid-cols-3">
        {STUDY.map(({ host, title, zh, topic }) => (
          <li className="border-t border-[#3D493F]" key={host}>
            <a href={'https://' + host + '.yfindstudio.com/'} target="_blank" rel="noopener noreferrer"
               className="block py-5 text-[#F4F0E6] hover:text-[#DBC39C]">
              <span className="font-studio-serif flex justify-between items-center gap-3 text-lg">
                {lang.startsWith('zh') ? pick4(lang, zh, title, title, title) : title}
                <ArrowUpRight aria-hidden="true" className="shrink-0 text-[#D9B48A]" size={16} />
              </span>
              <span className="mt-2 block text-sm leading-relaxed text-[#BEC5BB]">
                {pick4(lang, topic.zh, topic.en, topic.fr, topic.ja)}
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
