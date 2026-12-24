import OpenCC from 'opencc-js/t2cn';
import es from '../locales/es.json';
export const STUDIO_LANGUAGES=['zh-TW','zh-CN','en','fr','es','ja'] as const;
export type StudioLang = typeof STUDIO_LANGUAGES[number];
const simplify=OpenCC.Converter({from:'tw',to:'cn'});
export function parseStudioLang(raw:string|null):StudioLang {
  return STUDIO_LANGUAGES.includes(raw as StudioLang)?raw as StudioLang:'zh-TW';
}
export function simplifiedCopy(text:string):string{return simplify(text.replaceAll('軟體', '软件'));}
export function spanishCopy(en:string):string {
  const dictionary:Record<string,string>=es;
  if(Object.hasOwn(dictionary,en))return dictionary[en];
  const patterns:readonly [RegExp,(m:RegExpMatchArray)=>string][]=[
    [/^View All (\d+) Projects$/,m=>`Ver los ${m[1]} proyectos`],
    [/^All Projects \((\d+)\)$/,m=>`Todos (${m[1]})`],
    [/^(\d+) products \((\d+) live now\)$/,m=>`${m[1]} productos (${m[2]} en línea)`],
    [/^Interested in "(.*)" — requesting launch access or custom integration\.$/,m=>`Me interesa «${m[1]}»: solicito información sobre el lanzamiento o una integración a medida.`],
    [/^\[Project Inquiry\] (.*) — Est\. NT\$(.*)\+$/,m=>`[Consulta de proyecto] ${m[1]} — Est. NT$${m[2]}+`],
    [/^40% deposit \(NT\$(.*)\) · 60% delivery$/,m=>`Anticipo del 40% (NT$${m[1]}) · 60% a la entrega`],
  ];
  for(const [pattern,render] of patterns){const match=en.match(pattern);if(match)return render(match);}
  return en;
}
export interface MultiLangCopy {zh:string;en:string;fr:string;ja:string;}
export function pickStudioLang(lang:StudioLang,copy:MultiLangCopy):string {
  return pick4(lang,copy.zh,copy.en,copy.fr,copy.ja);
}
/** Existing four-language callers share the added Simplified Chinese and Spanish catalogs. */
export function pick4(lang:StudioLang,zh:string,en:string,fr:string,ja:string):string {
  if(lang==='zh-TW')return zh;
  if(lang==='zh-CN')return simplifiedCopy(zh);
  if(lang==='fr')return fr;
  if(lang==='ja')return ja;
  if(lang==='es')return spanishCopy(en);
  return en;
}
export type ProductCategory = 'all' | 'tax_property' | 'research_hardware' | 'biomechanics' | 'creative_tools';

export interface StudioProduct {
  id: string;
  slotCode: string;
  category: Exclude<ProductCategory, 'all'>;
  status: 'live' | 'staging';
  liveUrl: string;
  launchLabel?: MultiLangCopy;
  steamUrl?: string;
  availability?: 'free-to-play';
  name: MultiLangCopy;
  tagline: MultiLangCopy;
  summary: MultiLangCopy;
  audience: MultiLangCopy;
  freeTierSummary: MultiLangCopy;
  paidPricingLabel: MultiLangCopy;
  highlights: {
    zh: readonly string[];
    en: readonly string[];
    fr: readonly string[];
    ja: readonly string[];
  };
  techTags: readonly string[];
}
