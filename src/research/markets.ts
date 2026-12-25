import {english} from './edition';
// Translate official names without collapsing distinct reporting territories.
const codes="AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS XK YE YT ZA ZM ZW".split(" ");
const en = new Intl.DisplayNames("en",{type:"region"});
const zh = new Intl.DisplayNames("zh-Hant",{type:"region"});
function key(s:string) {return s.toUpperCase().normalize("NFD").replace(/[^A-Z]/g,"").replace(/^SAINT/,"ST")}
const aliases = new Map(codes.map(c=>[key(en.of(c) ?? c),c]));
for(const [name,iso] of Object.entries({
  "Cabo Verde":"CV", "Palestinian Territories":"PS", "Korea, South":"KR", "Turkey (Türkiye)":"TR","Turkey":"TR", "Burma":"MM", Macau:"MO",
  "Hong Kong":"HK","Macau SAR China":"MO","Czech Republic":"CZ", "The Bahamas":"BS",
  "The Gambia":"GM", "Democratic Republic of the Congo":"CD","Republic of the Congo":"CG",
  "Naoero":"NR","Macao":"MO", "Curacao":"CW","French Southern and Antarctic Lands":"TF",
  "St Vincent and the Grenadines":"VC", "St Kitts and Nevis":"KN", "Trinidad and Tobago":"TT",
  "Bosnia and Herzegovina":"BA","Antigua and Barbuda":"AG","Turks and Caicos Islands":"TC",
  "Turks and Caicos Isl":"TC","Marshall Islands":"MH",
})) aliases.set(key(name),iso);
export function display(country: string) {
  if(country==="EU27")return {label:english?"EU27":"歐盟 27 國",iso:"EU27"};
  const special:Record<string,string>={XS:"塞爾維亞",XC:"休達",XL:"梅利利亞"};
  if(Object.hasOwn(special,country))return {iso:country,label:english?country:special[country]};
  const iso=/^[A-Z]{2}$/.test(country)?country:aliases.get(key(country));
  return {iso:iso ?? "", label:iso ? ((english?en:zh).of(iso) ?? country) : country};
}
